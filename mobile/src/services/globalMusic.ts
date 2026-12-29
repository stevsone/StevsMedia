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

export async function resolveGlobalApiBase(preferred?: string): Promise<string> {
  if (cachedApiBase) return cachedApiBase;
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

export async function fetchGlobalArtist(
  params: { id?: string; name?: string },
  preferredApi?: string
): Promise<GlobalArtistDetail | null> {
  const key = params.id ? `id:${params.id}` : `name:${String(params.name || '').trim().toLowerCase()}`;
  const cached = artistDetailCache.get(key);
  if (cached) return cached;

  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (!apiBase) return null;
  try {
    const qs = new URLSearchParams();
    if (params.id) qs.set('id', params.id);
    if (params.name) qs.set('name', params.name);
    const r = await fetch(`${apiBase}/api/music/artist?${qs.toString()}`);
    if (!r.ok) return null;
    const d = await r.json();
    if (!d?.ok || !d.artist) return null;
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
  } catch {
    return null;
  }
}

export async function fetchGlobalAlbum(
  rawId: string,
  preferredApi?: string
): Promise<GlobalAlbumDetail | null> {
  const cleanId = String(rawId || '').replace(/^dz-album:/, '').trim();
  if (!cleanId) return null;
  const cached = albumDetailCache.get(cleanId);
  if (cached) return cached;

  const apiBase = await resolveGlobalApiBase(preferredApi);
  if (!apiBase) return null;
  try {
    const r = await fetch(`${apiBase}/api/music/album?id=${encodeURIComponent(cleanId)}`);
    if (!r.ok) return null;
    const d = await r.json();
    if (!d?.ok || !d.album) return null;
    const tracks = (d.tracks || [])
      .map((t: any) => rawToGlobalMusicTrack(t, apiBase))
      .filter(Boolean) as MusicTrack[];
    const detail: GlobalAlbumDetail = { album: d.album, tracks };
    albumDetailCache.set(cleanId, detail);
    return detail;
  } catch {
    return null;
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
