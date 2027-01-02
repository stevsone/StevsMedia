import { Platform } from 'react-native';
import { MusicTrack } from '../data/tracks';
import { discoverLiveBotApiUrl } from '../lib/supabase';
import { formatSec } from '../theme';

export type GlobalArtistSummary = {
  id: string;
  name: string;
  avatar: string;
  banner: string;
  fans: number;
  monthlyListeners: number;
  albumsCount?: number;
  verified: boolean;
  isGlobal: true;
};

export type GlobalAlbumSummary = {
  id: string;
  releaseKey: string;
  title: string;
  artist: string;
  artistId: string;
  cover: string;
  year?: number;
  recordType: 'album' | 'ep' | 'single';
  nbTracks?: number;
  explicit?: boolean;
  isGlobal: true;
  isItunesOnly?: boolean;
  seedTrack?: MusicTrack;
};

export type GlobalSearchResult = {
  query: string;
  source: string;
  tier?: 'all' | 'licensed' | 'cc';
  artists: GlobalArtistSummary[];
  tracks: MusicTrack[];
  ccTracks?: MusicTrack[];
  albums: GlobalAlbumSummary[];
};

export type GlobalChartsResult = {
  tracks: MusicTrack[];
  artists: GlobalArtistSummary[];
  albums: GlobalAlbumSummary[];
  updatedAt: number;
};

export type GlobalArtistDetail = {
  artist: GlobalArtistSummary;
  topTracks: MusicTrack[];
  albums: GlobalAlbumSummary[];
  related: GlobalArtistSummary[];
};

export type GlobalAlbumDetail = {
  album: GlobalAlbumSummary & { label?: string; duration?: number; fans?: number };
  tracks: MusicTrack[];
};

const PALETTE_COLORS = ['#1e2230', '#231c2e', '#192629', '#2a1d1f', '#1c2430', '#242228'];
function pickTrackColor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = ((h << 5) - h + id.charCodeAt(i)) | 0;
  return PALETTE_COLORS[Math.abs(h) % PALETTE_COLORS.length];
}

let cachedApiBase = '';
let inFlightApiResolve: Promise<string> | null = null;
let cachedCharts: GlobalChartsResult | null = null;
const artistDetailCache = new Map<string, GlobalArtistDetail>();
const albumDetailCache = new Map<string, GlobalAlbumDetail>();

export function getCachedGlobalApiBase(): string {
  return cachedApiBase;
}

export function resetCachedGlobalApiBase(): void {
  cachedApiBase = '';
}

export async function resolveGlobalApiBase(preferred?: string, forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedApiBase) return cachedApiBase;
  if (forceRefresh) cachedApiBase = '';
  if (inFlightApiResolve) return inFlightApiResolve;
  inFlightApiResolve = (async () => {
    // On local web QA/dev, prefer direct localhost daemon for instant zero-tunnel streaming
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      /^(127\.0\.0\.1|localhost)$/i.test(window.location?.hostname || '')
    ) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 1400);
        const r = await fetch('http://127.0.0.1:4380/api/health', { signal: ctrl.signal });
        clearTimeout(t);
        if (r.ok) {
          const d = await r.json().catch(() => null);
          if (d?.ok) {
            cachedApiBase = 'http://127.0.0.1:4380';
            return cachedApiBase;
          }
        }
      } catch {}
    }
    const found = await discoverLiveBotApiUrl(preferred).catch(() => '');
    if (found) cachedApiBase = found.replace(/\/+$/, '');
    return cachedApiBase;
  })();
  try {
    return await inFlightApiResolve;
  } finally {
    inFlightApiResolve = null;
  }
}

export function getPreferredMobileStreamFmt(): 'webm' | 'mp4' | 'mp3' {
  if (Platform.OS === 'ios') return 'mp4';
  if (Platform.OS === 'android') return 'webm';
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try {
      const ua = navigator.userAgent || '';
      const isAppleSafari =
        /iPhone|iPad|iPod/i.test(ua) ||
        (/Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|Android/i.test(ua));
      const a = document.createElement('audio');
      const canAac = Boolean(a.canPlayType('audio/mp4; codecs="mp4a.40.2"'));
      const canOpus = Boolean(a.canPlayType('audio/webm; codecs="opus"'));
      if (isAppleSafari && canAac) return 'mp4';
      if (canOpus) return 'webm';
      if (canAac) return 'mp4';
    } catch {}
  }
  return 'mp3';
}

export function buildGlobalStreamUrl(
  raw: { id?: string; title?: string; artist?: string; duration?: number; previewUrl?: string; directStreamUrl?: string },
  apiBase: string,
  fmtOverride?: 'webm' | 'mp4' | 'mp3'
): string {
  const cleanBase = String(apiBase || cachedApiBase || '').replace(/\/+$/, '');
  const fmt = fmtOverride || getPreferredMobileStreamFmt();
  if (String(raw.id || '').startsWith('au:')) {
    if (cleanBase && /^https?:\/\//i.test(cleanBase)) {
      return `${cleanBase}/api/music/stream?id=${encodeURIComponent(String(raw.id))}&fmt=mp3`;
    }
    return raw.directStreamUrl || `https://api.audius.co/v1/tracks/${encodeURIComponent(String(raw.id).slice(3))}/stream?app_name=StevsMedia`;
  }
  if (raw.directStreamUrl && /^https?:\/\//i.test(raw.directStreamUrl) && !cleanBase) {
    return raw.directStreamUrl;
  }
  if (cleanBase && /^https?:\/\//i.test(cleanBase)) {
    const qs = new URLSearchParams();
    if (raw.id && /^(dz:|it:|au:)/i.test(String(raw.id))) qs.set('id', String(raw.id));
    if (raw.title) qs.set('title', String(raw.title));
    if (raw.artist) qs.set('artist', String(raw.artist));
    if (raw.duration) qs.set('duration', String(Math.round(Number(raw.duration) || 0)));
    if (raw.previewUrl) qs.set('preview', String(raw.previewUrl));
    qs.set('fmt', fmt);
    return `${cleanBase}/api/music/stream?${qs.toString()}`;
  }
  return String(raw.previewUrl || raw.directStreamUrl || '');
}

export function rawToGlobalMusicTrack(raw: any, apiBase: string): MusicTrack | null {
  if (!raw || !raw.id || !raw.title) return null;
  const id = String(raw.id);
  const isCc = raw.rightsTier === 'cc' || raw.source === 'audius' || id.startsWith('au:');
  const dur = Math.max(0, Math.round(Number(raw.duration) || 0));
  const coverUrl = String(raw.cover || raw.coverSmall || '').trim();
  const albumTitle = String(raw.album || raw.releaseTitle || raw.title).trim();
  const albumId = String(raw.albumId || '').trim();
  const releaseKey = String(raw.releaseKey || (albumId ? `dz-album:${albumId}` : `dz-track:${id}`));
  const src = buildGlobalStreamUrl(
    {
      id,
      title: String(raw.title).trim(),
      artist: String(raw.artist || 'Unknown Artist').trim(),
      duration: dur,
      previewUrl: String(raw.previewUrl || ''),
      directStreamUrl: String(raw.directStreamUrl || ''),
    },
    apiBase
  );
  return {
    id,
    title: String(raw.title).trim(),
    artist: String(raw.artist || 'Unknown Artist').trim(),
    album: albumTitle,
    releaseTitle: albumTitle,
    releaseKey,
    versionLabel: 'Original',
    playbackRate: 1,
    source: src,
    cover: coverUrl ? { uri: coverUrl } : undefined,
    durationSec: dur,
    duration: dur ? formatSec(dur) : '--:--',
    rights: isCc ? 'CC BY 4.0' : 'Статус прав не указан',
    style: isCc ? 'Royalty-Free CC' : 'Global Catalog',
    color: pickTrackColor(id),
    year: Number(raw.year) || undefined,
    plays: Number(raw.plays) || undefined,
    explicit: Boolean(raw.explicit),
    skipAutoVersions: true,
  };
}

async function searchItunesFallback(query: string, limit = 12): Promise<GlobalSearchResult> {
  try {
    const r = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${Math.min(20, limit)}`
    );
    if (!r.ok) return { query, source: 'itunes', artists: [], tracks: [], albums: [] };
    const d = await r.json();
    const tracks: MusicTrack[] = [];
    const artistMap = new Map<string, GlobalArtistSummary>();
    const albumMap = new Map<string, GlobalAlbumSummary>();
    for (const row of d?.results || []) {
      if (!row.trackId || !row.trackName || !row.artistName) continue;
      const cover = String(row.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb');
      const year = Number(String(row.releaseDate || '').slice(0, 4)) || undefined;
      const tr = rawToGlobalMusicTrack(
        {
          id: `it:${row.trackId}`,
          title: row.trackName,
          artist: row.artistName,
          album: row.collectionName || row.trackName,
          albumId: String(row.collectionId || ''),
          releaseKey: row.collectionId ? `it-album:${row.collectionId}` : `it-track:${row.trackId}`,
          duration: Math.round((Number(row.trackTimeMillis) || 0) / 1000),
          explicit: String(row.trackExplicitness || '').toLowerCase() === 'explicit',
          cover,
          previewUrl: row.previewUrl || '',
          year,
        },
        ''
      );
      if (tr) tracks.push(tr);
      const aKey = String(row.artistName).toLowerCase();
      if (!artistMap.has(aKey)) {
        artistMap.set(aKey, {
          id: String(row.artistId || row.artistName),
          name: String(row.artistName),
          avatar: cover,
          banner: cover,
          fans: 0,
          monthlyListeners: 0,
          verified: true,
          isGlobal: true,
        });
      }
      if (row.collectionId && !albumMap.has(String(row.collectionId))) {
        albumMap.set(String(row.collectionId), {
          id: String(row.collectionId),
          releaseKey: `it-album:${row.collectionId}`,
          title: String(row.collectionName || row.trackName),
          artist: String(row.artistName),
          artistId: String(row.artistId || ''),
          cover,
          year,
          recordType: 'album',
          isGlobal: true,
          isItunesOnly: true,
          seedTrack: tr || undefined,
        });
      }
    }
    return {
      query,
      source: 'itunes',
      artists: [...artistMap.values()].slice(0, 5),
      tracks: tracks.slice(0, limit),
      albums: [...albumMap.values()].slice(0, 5),
    };
  } catch {
    return { query, source: 'offline', artists: [], tracks: [], albums: [] };
  }
}

export async function fetchAudiusDirect(query = '', limit = 14): Promise<MusicTrack[]> {
  try {
    const url = query
      ? `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(query)}&limit=${limit}&app_name=StevsMedia`
      : `https://api.audius.co/v1/tracks/trending?limit=${limit}&app_name=StevsMedia`;
    const r = await fetch(url);
    if (!r.ok) return [];
    const d = await r.json();
    return (d?.data || [])
      .filter((t: any) => t && t.id && t.title && t.is_streamable !== false)
      .map((t: any) =>
        rawToGlobalMusicTrack(
          {
            id: `au:${t.id}`,
            source: 'audius',
            title: t.title,
            artist: t.user?.name || t.user?.handle || 'Audius Artist',
            album: t.genre || 'Свободная музыка · Audius',
            duration: Number(t.duration) || 0,
            cover: t.artwork?.['480x480'] || t.artwork?.['1000x1000'] || t.artwork?.['150x150'] || '',
            directStreamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=StevsMedia`,
            plays: Number(t.play_count) || undefined,
            rightsTier: 'cc',
          },
          ''
        )
      )
      .filter(Boolean) as MusicTrack[];
  } catch {
    return [];
  }
}

export async function searchGlobalMusic(
  query: string,
  limit = 12,
  preferredApi?: string,
  tier: 'all' | 'licensed' | 'cc' = 'all'
): Promise<GlobalSearchResult> {
  const cleanQ = query.trim();
  if (!cleanQ) return { query: '', source: 'none', tier, artists: [], tracks: [], ccTracks: [], albums: [] };
  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (apiBase) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      const r = await fetch(
        `${apiBase}/api/music/search?q=${encodeURIComponent(cleanQ)}&limit=${limit}&tier=${tier}`,
        { signal: ctrl.signal }
      );
      clearTimeout(timer);
      if (r.ok) {
        const d = await r.json();
        if (d?.ok) {
          const tracks = (d.tracks || [])
            .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
            .filter(Boolean) as MusicTrack[];
          const ccTracks = (d.ccTracks || [])
            .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
            .filter(Boolean) as MusicTrack[];
          return {
            query: cleanQ,
            source: d.source || 'deezer',
            tier,
            artists: (d.artists || []) as GlobalArtistSummary[],
            tracks,
            ccTracks,
            albums: (d.albums || []) as GlobalAlbumSummary[],
          };
        }
      }
    } catch {}
  }
  if (tier === 'cc') {
    const cc = await fetchAudiusDirect(cleanQ, limit);
    return { query: cleanQ, source: 'audius', tier: 'cc', artists: [], tracks: cc, ccTracks: cc, albums: [] };
  }
  const [itRes, ccRes] = await Promise.all([
    searchItunesFallback(cleanQ, limit),
    tier === 'all' ? fetchAudiusDirect(cleanQ, 6) : Promise.resolve([]),
  ]);
  return { ...itRes, tier, ccTracks: ccRes };
}

let cachedFreeTracks: { tracks: MusicTrack[]; updatedAt: number } | null = null;
export async function fetchFreeMusic(limit = 16, preferredApi?: string): Promise<MusicTrack[]> {
  if (cachedFreeTracks && Date.now() - cachedFreeTracks.updatedAt < 10 * 60 * 1000) {
    return cachedFreeTracks.tracks;
  }
  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (apiBase) {
    try {
      const r = await fetch(`${apiBase}/api/music/free?limit=${limit}`);
      if (r.ok) {
        const d = await r.json();
        if (d?.ok && Array.isArray(d.tracks) && d.tracks.length) {
          const list = d.tracks
            .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
            .filter(Boolean) as MusicTrack[];
          cachedFreeTracks = { tracks: list, updatedAt: Date.now() };
          return list;
        }
      }
    } catch {}
  }
  const direct = await fetchAudiusDirect('', limit);
  if (direct.length) cachedFreeTracks = { tracks: direct, updatedAt: Date.now() };
  return direct;
}

export async function fetchGlobalCharts(
  limit = 16,
  preferredApi?: string
): Promise<GlobalChartsResult | null> {
  if (cachedCharts && Date.now() - cachedCharts.updatedAt < 10 * 60 * 1000) {
    return cachedCharts;
  }
  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (!apiBase) return null;
  try {
    const r = await fetch(`${apiBase}/api/music/charts?limit=${limit}`);
    if (!r.ok) return null;
    const d = await r.json();
    if (!d?.ok || !Array.isArray(d.tracks)) return null;
    const tracks = d.tracks
      .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
      .filter(Boolean) as MusicTrack[];
    cachedCharts = {
      tracks,
      artists: (d.artists || []) as GlobalArtistSummary[],
      albums: (d.albums || []) as GlobalAlbumSummary[],
      updatedAt: Date.now(),
    };
    return cachedCharts;
  } catch {
    return null;
  }
}

async function fetchItunesArtistFallback(params: { id?: string; name?: string }): Promise<GlobalArtistDetail | null> {
  try {
    const cleanName = String(params.name || '').trim();
    const numericId = /^\d+$/.test(String(params.id || '')) ? String(params.id) : '';
    let artistId = numericId;
    let artistName = cleanName;
    if (!artistId && cleanName) {
      const sr = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(cleanName)}&media=music&entity=musicArtist&limit=5`
      );
      if (sr.ok) {
        const sd = await sr.json();
        const best =
          (sd?.results || []).find((a: any) => String(a.artistName || '').toLowerCase() === cleanName.toLowerCase()) ||
          (sd?.results || [])[0];
        if (best?.artistId) {
          artistId = String(best.artistId);
          artistName = String(best.artistName || cleanName);
        }
      }
    }
    const tracksUrl = artistId
      ? `https://itunes.apple.com/lookup?id=${encodeURIComponent(artistId)}&entity=song&limit=25`
      : `https://itunes.apple.com/search?term=${encodeURIComponent(cleanName)}&media=music&entity=song&limit=25`;
    const albumsUrl = artistId
      ? `https://itunes.apple.com/lookup?id=${encodeURIComponent(artistId)}&entity=album&limit=16`
      : `https://itunes.apple.com/search?term=${encodeURIComponent(cleanName)}&media=music&entity=album&limit=16`;
    const [trRes, alRes] = await Promise.all([fetch(tracksUrl).catch(() => null), fetch(albumsUrl).catch(() => null)]);
    const trJson = trRes?.ok ? await trRes.json().catch(() => null) : null;
    const alJson = alRes?.ok ? await alRes.json().catch(() => null) : null;
    const songs = (trJson?.results || []).filter((r: any) => r.wrapperType === 'track' && r.trackId && r.trackName);
    const albs = (alJson?.results || []).filter((r: any) => r.wrapperType === 'collection' && r.collectionId && r.collectionName);
    if (!songs.length && !albs.length) return null;
    const finalName = artistName || String(songs[0]?.artistName || albs[0]?.artistName || cleanName);
    const avatar = String(albs[0]?.artworkUrl100 || songs[0]?.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb');
    const topTracks = songs
      .slice(0, 25)
      .map((row: any) =>
        rawToGlobalMusicTrack(
          {
            id: `it:${row.trackId}`,
            title: row.trackName,
            artist: row.artistName || finalName,
            album: row.collectionName || row.trackName,
            albumId: String(row.collectionId || ''),
            releaseKey: row.collectionId ? `it-album:${row.collectionId}` : `it-track:${row.trackId}`,
            duration: Math.round((Number(row.trackTimeMillis) || 0) / 1000),
            explicit: String(row.trackExplicitness || '').toLowerCase() === 'explicit',
            cover: String(row.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb'),
            previewUrl: row.previewUrl || '',
            year: Number(String(row.releaseDate || '').slice(0, 4)) || undefined,
          },
          cachedApiBase
        )
      )
      .filter(Boolean) as MusicTrack[];
    const albums: GlobalAlbumSummary[] = albs.slice(0, 16).map((a: any) => ({
      id: String(a.collectionId),
      releaseKey: `it-album:${a.collectionId}`,
      title: String(a.collectionName),
      artist: String(a.artistName || finalName),
      artistId: String(a.artistId || artistId || ''),
      cover: String(a.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb'),
      year: Number(String(a.releaseDate || '').slice(0, 4)) || undefined,
      recordType: Number(a.trackCount) >= 6 ? 'album' : 'single',
      nbTracks: Number(a.trackCount) || undefined,
      isGlobal: true,
      isItunesOnly: true,
    }));
    return {
      artist: {
        id: artistId || finalName,
        name: finalName,
        avatar,
        banner: avatar,
        fans: 0,
        monthlyListeners: 0,
        verified: true,
        isGlobal: true,
      },
      topTracks,
      albums,
      related: [],
    };
  } catch {
    return null;
  }
}

async function fetchItunesAlbumFallback(rawId: string): Promise<GlobalAlbumDetail | null> {
  try {
    const clean = String(rawId || '').replace(/^(?:dz-album:|it-album:)/, '').trim();
    if (!/^\d+$/.test(clean)) return null;
    const r = await fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(clean)}&entity=song`);
    if (!r.ok) return null;
    const d = await r.json();
    const rows = d?.results || [];
    const col = rows.find((x: any) => x.wrapperType === 'collection');
    const songs = rows.filter((x: any) => x.wrapperType === 'track' && x.trackId && x.trackName);
    if (!col && !songs.length) return null;
    const cover = String(col?.artworkUrl100 || songs[0]?.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb');
    const year = Number(String(col?.releaseDate || songs[0]?.releaseDate || '').slice(0, 4)) || undefined;
    const tracks = songs
      .map((row: any) =>
        rawToGlobalMusicTrack(
          {
            id: `it:${row.trackId}`,
            title: row.trackName,
            artist: row.artistName || col?.artistName || 'Artist',
            album: col?.collectionName || row.collectionName || row.trackName,
            albumId: clean,
            releaseKey: `it-album:${clean}`,
            duration: Math.round((Number(row.trackTimeMillis) || 0) / 1000),
            explicit: String(row.trackExplicitness || '').toLowerCase() === 'explicit',
            cover: String(row.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb') || cover,
            previewUrl: row.previewUrl || '',
            year,
          },
          cachedApiBase
        )
      )
      .filter(Boolean) as MusicTrack[];
    return {
      album: {
        id: clean,
        releaseKey: `it-album:${clean}`,
        title: String(col?.collectionName || tracks[0]?.album || 'Альбом'),
        artist: String(col?.artistName || tracks[0]?.artist || 'Artist'),
        artistId: String(col?.artistId || ''),
        cover,
        year,
        recordType: tracks.length >= 6 ? 'album' : 'single',
        nbTracks: tracks.length,
        isGlobal: true,
      },
      tracks,
    };
  } catch {
    return null;
  }
}

export async function fetchGlobalArtist(
  params: { id?: string; name?: string },
  preferredApi?: string
): Promise<GlobalArtistDetail | null> {
  const key = params.id ? `id:${params.id}` : `name:${String(params.name || '').trim().toLowerCase()}`;
  const cached = artistDetailCache.get(key);
  if (cached) return cached;

  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (apiBase) {
    try {
      const qs = new URLSearchParams();
      if (params.id) qs.set('id', params.id);
      if (params.name) qs.set('name', params.name);
      const r = await fetch(`${apiBase}/api/music/artist?${qs.toString()}`);
      if (r.ok) {
        const d = await r.json();
        if (d?.ok && d.artist) {
          const topTracks = (d.topTracks || [])
            .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
            .filter(Boolean) as MusicTrack[];
          const detail: GlobalArtistDetail = {
            artist: d.artist,
            topTracks,
            albums: d.albums || [],
            related: d.related || [],
          };
          if (d.artist.id) artistDetailCache.set(`id:${d.artist.id}`, detail);
          if (d.artist.name) artistDetailCache.set(`name:${String(d.artist.name).toLowerCase()}`, detail);
          return detail;
        }
      }
    } catch {}
  }
  const fb = await fetchItunesArtistFallback(params);
  if (fb) {
    artistDetailCache.set(key, fb);
    if (fb.artist?.name) artistDetailCache.set(`name:${fb.artist.name.toLowerCase()}`, fb);
  }
  return fb;
}

export async function fetchGlobalAlbum(
  rawId: string,
  preferredApi?: string
): Promise<GlobalAlbumDetail | null> {
  const cleanId = String(rawId || '').replace(/^(?:dz-album:|it-album:)/, '').trim();
  if (!cleanId) return null;
  const cached = albumDetailCache.get(cleanId);
  if (cached) return cached;

  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (apiBase) {
    try {
      const r = await fetch(`${apiBase}/api/music/album?id=${encodeURIComponent(cleanId)}`);
      if (r.ok) {
        const d = await r.json();
        if (d?.ok && d.album) {
          const tracks = (d.tracks || [])
            .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
            .filter(Boolean) as MusicTrack[];
          const detail: GlobalAlbumDetail = { album: d.album, tracks };
          albumDetailCache.set(cleanId, detail);
          return detail;
        }
      }
    } catch {}
  }
  const fb = await fetchItunesAlbumFallback(cleanId);
  if (fb) albumDetailCache.set(cleanId, fb);
  return fb;
}

export type ExternalImportResult = {
  ok: boolean;
  platform: string;
  title: string;
  cover: string;
  totalTracks: number;
  resolvedCount: number;
  topArtists: Array<{ name: string; count: number }>;
  tracks: MusicTrack[];
  error?: string;
};

export async function importExternalMusicCollection(
  params: { url?: string; textList?: string; service?: string },
  preferredApi?: string
): Promise<ExternalImportResult> {
  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (!apiBase) {
    return {
      ok: false,
      platform: params.service || 'Импорт',
      title: '',
      cover: '',
      totalTracks: 0,
      resolvedCount: 0,
      topArtists: [],
      tracks: [],
      error: 'Нет связи с сервером импорта. Проверь интернет и попробуй снова.',
    };
  }
  try {
    const r = await fetch(`${apiBase}/api/import/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.ok) {
      return {
        ok: false,
        platform: params.service || 'Импорт',
        title: '',
        cover: '',
        totalTracks: 0,
        resolvedCount: 0,
        topArtists: [],
        tracks: [],
        error: String(d?.error || 'Не удалось разобрать ссылку или список треков.'),
      };
    }
    const tracks = (d.tracks || [])
      .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
      .filter(Boolean) as MusicTrack[];
    return {
      ok: true,
      platform: String(d.platform || params.service || 'Импорт'),
      title: String(d.title || 'Импортированная коллекция'),
      cover: String(d.cover || ''),
      totalTracks: Number(d.totalTracks) || tracks.length,
      resolvedCount: tracks.length,
      topArtists: Array.isArray(d.topArtists) ? d.topArtists : [],
      tracks,
    };
  } catch (err: any) {
    return {
      ok: false,
      platform: params.service || 'Импорт',
      title: '',
      cover: '',
      totalTracks: 0,
      resolvedCount: 0,
      topArtists: [],
      tracks: [],
      error: String(err?.message || 'Ошибка соединения при импорте.'),
    };
  }
}

export type GlobalHomeFeedResult = {
  personalized: boolean;
  seeds: string[];
  artists: GlobalArtistSummary[];
  newReleases: GlobalAlbumSummary[];
  popularAlbums: GlobalAlbumSummary[];
  becauseYouListened: {
    anchorArtist: string;
    anchorId: string;
    anchorAvatar: string;
    eyebrow: string;
    title: string;
    tracks: MusicTrack[];
  } | null;
  listenToday: MusicTrack[];
  generatedAt: number;
};

export async function fetchGlobalHomeFeed(
  params: { seedArtists?: string[]; searchQueries?: string[]; excludeIds?: string[] },
  preferredApi?: string
): Promise<GlobalHomeFeedResult | null> {
  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (!apiBase) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 14000);
    const r = await fetch(`${apiBase}/api/music/home-feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!r.ok) return null;
    const d = await r.json().catch(() => null);
    if (!d?.ok) return null;
    const becauseTracks = (d.becauseYouListened?.tracks || [])
      .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
      .filter(Boolean) as MusicTrack[];
    const listenToday = (d.listenToday || [])
      .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
      .filter(Boolean) as MusicTrack[];
    return {
      personalized: Boolean(d.personalized),
      seeds: Array.isArray(d.seeds) ? d.seeds : [],
      artists: (d.artists || []) as GlobalArtistSummary[],
      newReleases: (d.newReleases || []) as GlobalAlbumSummary[],
      popularAlbums: (d.popularAlbums || []) as GlobalAlbumSummary[],
      becauseYouListened:
        d.becauseYouListened && becauseTracks.length
          ? { ...d.becauseYouListened, tracks: becauseTracks }
          : null,
      listenToday,
      generatedAt: Number(d.generatedAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

export async function fetchGlobalRecommendations(
  params: {
    mode: 'weekly' | 'radar' | 'station';
    seedArtists?: string[];
    stationId?: string;
    excludeIds?: string[];
    excludeKeys?: string[];
    limit?: number;
  },
  preferredApi?: string
): Promise<MusicTrack[]> {
  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (!apiBase) return [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 14000);
    const r = await fetch(`${apiBase}/api/music/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!r.ok) return [];
    const d = await r.json().catch(() => null);
    if (!d?.ok || !Array.isArray(d.tracks)) return [];
    return d.tracks
      .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
      .filter(Boolean) as MusicTrack[];
  } catch {
    return [];
  }
}

export function prefetchGlobalTrackStream(track: MusicTrack | undefined, preferredApi?: string): void {
  if (!track || track.style !== 'Global Catalog') return;
  const base = String(preferredApi || cachedApiBase || '').replace(/\/+$/, '');
  if (!base) return;
  try {
    const qs = new URLSearchParams({
      id: track.id,
      title: track.title,
      artist: track.artist,
      duration: String(Math.round(track.durationSec || 0)),
    });
    void fetch(`${base}/api/music/prefetch?${qs.toString()}`).catch(() => {});
  } catch {}
}
