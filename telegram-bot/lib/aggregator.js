import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { config } from './env.js';
import { resolveVerifiedAudioCandidates } from './downloader.js';

// Persistent TLS/TCP keep-alive pools remove 200-450ms handshake latency on every track & seek!
const streamHttpAgent = new http.Agent({ keepAlive: true, keepAliveMsecs: 20000, maxSockets: 32, maxFreeSockets: 12 });
const streamHttpsAgent = new https.Agent({ keepAlive: true, keepAliveMsecs: 20000, maxSockets: 32, maxFreeSockets: 12 });

const VIDEO_ID_CACHE_FILE = path.join(config.dataDir, 'yt-vid-cache.json');
const videoIdCache = new Map();
let _vidCacheSaveTimer = null;

function loadVideoIdCache() {
  try {
    if (!fs.existsSync(VIDEO_ID_CACHE_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(VIDEO_ID_CACHE_FILE, 'utf8') || '{}');
    const now = Date.now();
    for (const [k, v] of Object.entries(raw)) {
      if (v && typeof v.id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(v.id) && now < Number(v.exp || 0)) {
        videoIdCache.set(k, v);
      }
    }
  } catch {}
}
loadVideoIdCache();

function rememberVideoId(key, cand) {
  if (!key || !cand?.id || !/^[A-Za-z0-9_-]{11}$/.test(cand.id)) return;
  if (videoIdCache.size > 1800) {
    const oldest = videoIdCache.keys().next().value;
    if (oldest !== undefined) videoIdCache.delete(oldest);
  }
  videoIdCache.set(key, {
    id: cand.id,
    duration: Number(cand.duration) || 0,
    title: String(cand.title || '').slice(0, 140),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  clearTimeout(_vidCacheSaveTimer);
  _vidCacheSaveTimer = setTimeout(() => {
    try {
      const obj = {};
      const now = Date.now();
      for (const [k, v] of videoIdCache.entries()) {
        if (now < Number(v.exp || 0)) obj[k] = v;
      }
      fs.writeFileSync(VIDEO_ID_CACHE_FILE, JSON.stringify(obj), { encoding: 'utf8', mode: 0o600 });
    } catch {}
  }, 1500);
  _vidCacheSaveTimer.unref?.();
}

const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const VISIONOS_YT_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';

let cachedYtVisitorSession = null; // { visitorData, cookieHeader, exp }
let inFlightVisitorSession = null;

async function getYoutubeVisitorSession(forceRefresh = false) {
  if (!forceRefresh && cachedYtVisitorSession && Date.now() < cachedYtVisitorSession.exp) {
    return cachedYtVisitorSession;
  }
  if (inFlightVisitorSession) return inFlightVisitorSession;
  inFlightVisitorSession = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    try {
      const res = await fetch('https://www.youtube.com/sw.js_data', {
        headers: { 'User-Agent': VISIONOS_YT_UA, Cookie: 'PREF=hl=en&tz=UTC; SOCS=CAI' },
        signal: ctrl.signal,
      });
      const setCookies = typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie().map((c) => c.split(';')[0]).filter(Boolean).join('; ')
        : '';
      const txt = await res.text();
      const m = txt.match(/"(Cg[A-Za-z0-9_%-]{20,})"/);
      const visitorData = m ? m[1] : '';
      const session = {
        visitorData,
        cookieHeader: `PREF=hl=en&tz=UTC; SOCS=CAI${setCookies ? `; ${setCookies}` : ''}`,
        exp: Date.now() + 25 * 60 * 1000,
      };
      if (visitorData) cachedYtVisitorSession = session;
      return session;
    } catch {
      return { visitorData: '', cookieHeader: 'PREF=hl=en&tz=UTC; SOCS=CAI', exp: 0 };
    } finally {
      clearTimeout(timer);
      inFlightVisitorSession = null;
    }
  })();
  return inFlightVisitorSession;
}

const IOS_YT_UA =
  'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X)';

const IOS_YT_CONTEXT = {
  client: {
    clientName: 'IOS',
    clientVersion: '20.10.4',
    deviceMake: 'Apple',
    deviceModel: 'iPhone16,2',
    osName: 'iPhone',
    osVersion: '18.3.2.22D82',
    hl: 'en',
    gl: 'US',
  },
};

// Bounded TTL caches so long-running bot daemon stays lean
function makeTtlCache(maxEntries, defaultTtlMs) {
  const map = new Map();
  return {
    get(key) {
      const hit = map.get(key);
      if (!hit) return null;
      if (Date.now() > hit.exp) {
        map.delete(key);
        return null;
      }
      // Refresh LRU position
      map.delete(key);
      map.set(key, hit);
      return hit.val;
    },
    set(key, val, ttlMs = defaultTtlMs) {
      if (map.has(key)) map.delete(key);
      while (map.size >= maxEntries) {
        const oldest = map.keys().next().value;
        map.delete(oldest);
      }
      map.set(key, { val, exp: Date.now() + ttlMs });
    },
    delete(key) {
      map.delete(key);
    },
  };
}

const searchCache = makeTtlCache(250, 5 * 60 * 1000);
const chartsCache = makeTtlCache(16, 15 * 60 * 1000);
const freeMusicCache = makeTtlCache(120, 10 * 60 * 1000);
const lyricsCache = makeTtlCache(300, 24 * 60 * 60 * 1000);
const artistCache = makeTtlCache(200, 15 * 60 * 1000);
const albumCache = makeTtlCache(200, 15 * 60 * 1000);
const streamUrlCache = makeTtlCache(600, 2 * 60 * 60 * 1000);
const inFlightStreams = new Map();
let _warmupTimer = null;

export function warmupMusicEngine() {
  void getYoutubeVisitorSession(false).catch(() => {});
  if (!_warmupTimer) {
    _warmupTimer = setInterval(() => {
      void getYoutubeVisitorSession(true).catch(() => {});
    }, 20 * 60 * 1000);
    _warmupTimer.unref?.();
  }
}

export function prefetchAudioBatch(items = []) {
  const list = (Array.isArray(items) ? items : []).slice(0, 8).filter((x) => x && (x.id || x.title));
  if (!list.length) return 0;
  let idx = 0;
  const worker = async () => {
    while (idx < list.length) {
      const meta = list[idx++];
      try {
        await resolveFastAudioStream(meta, { forceRefresh: false });
      } catch {}
    }
  };
  void Promise.all([worker(), worker()]);
  return list.length;
}

async function fetchJsonWithTimeout(url, opts = {}, timeoutMs = 8500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...opts,
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'application/json',
        ...(opts.headers || {}),
      },
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseReleaseYear(dateStr = '') {
  const m = String(dateStr || '').match(/\b(19\d\d|20\d\d)\b/);
  return m ? Number(m[1]) : undefined;
}

function normalizeDeezerTrack(t, albumFallback = null) {
  if (!t || !t.id || !t.title) return null;
  const contributors = Array.isArray(t.contributors)
    ? t.contributors.map((c) => String(c?.name || '').trim()).filter(Boolean)
    : [];
  const primaryArtist = String(t.artist?.name || albumFallback?.artist?.name || contributors[0] || '').trim();
  const artistStr = contributors.length
    ? [...new Set(contributors)].join(', ')
    : primaryArtist || 'Unknown Artist';
  const albumObj = t.album || albumFallback || {};
  const albumId = albumObj?.id ? String(albumObj.id) : '';
  const albumTitle = String(albumObj?.title || t.title || '').trim();
  const cover =
    albumObj?.cover_xl ||
    albumObj?.cover_big ||
    albumObj?.cover_medium ||
    t.artist?.picture_xl ||
    t.artist?.picture_big ||
    '';
  const coverSmall = albumObj?.cover_medium || albumObj?.cover_big || cover;
  const year = parseReleaseYear(t.release_date || albumObj?.release_date || albumFallback?.release_date || '');
  return {
    id: `dz:${t.id}`,
    globalId: String(t.id),
    source: 'deezer',
    title: String(t.title || t.title_short || '').trim(),
    artist: artistStr,
    artistId: String(t.artist?.id || albumFallback?.artist?.id || ''),
    album: albumTitle,
    albumId,
    releaseTitle: albumTitle,
    releaseKey: albumId ? `dz-album:${albumId}` : `dz-track:${t.id}`,
    duration: Math.max(0, Math.round(Number(t.duration) || 0)),
    explicit: Boolean(t.explicit_lyrics || Number(t.explicit_content_lyrics) === 1),
    cover,
    coverSmall,
    previewUrl: String(t.preview || ''),
    rank: Number(t.rank) || 0,
    plays: Number(t.rank) ? Math.round(Number(t.rank) * 42) : undefined,
    year,
    rightsTier: 'licensed',
    licenseLabel: 'Каталог · с АП',
    isGlobal: true,
    skipAutoVersions: true,
  };
}

function normalizeAudiusTrack(t) {
  if (!t || !t.id || !t.title) return null;
  const rawId = String(t.id).trim();
  const artwork = t.artwork || {};
  const cover = artwork['1000x1000'] || artwork['480x480'] || artwork['150x150'] || '';
  const coverSmall = artwork['480x480'] || artwork['150x150'] || cover;
  const artistName = String(t.user?.name || t.user?.handle || 'Audius Artist').trim();
  const rawLic = String(t.license || '').trim();
  const isStrictCC = /cc|creative commons|attribution|noncommercial|public domain/i.test(rawLic);
  const licenseLabel = isStrictCC ? 'Без АП · CC' : 'Свободный каталог';
  const year = parseReleaseYear(t.release_date || t.created_at || '');
  const streamUrl = `https://api.audius.co/v1/tracks/${encodeURIComponent(rawId)}/stream?app_name=StevsMedia`;
  return {
    id: `au:${rawId}`,
    globalId: rawId,
    source: 'audius',
    title: String(t.title).trim(),
    artist: artistName,
    artistId: t.user?.id ? `au-artist:${t.user.id}` : '',
    album: String(t.genre || 'Свободная музыка · Audius').trim(),
    albumId: '',
    releaseTitle: String(t.genre || 'Свободная музыка').trim(),
    releaseKey: `au-track:${rawId}`,
    duration: Math.max(0, Math.round(Number(t.duration) || 0)),
    explicit: false,
    cover,
    coverSmall,
    previewUrl: streamUrl,
    directStreamUrl: streamUrl,
    plays: Number(t.play_count) || undefined,
    year,
    genre: String(t.genre || '').trim(),
    mood: String(t.mood || '').trim(),
    rightsTier: 'cc',
    licenseLabel,
    rawLicense: rawLic || 'Open Streaming (Audius)',
    isGlobal: true,
    skipAutoVersions: true,
  };
}

export async function searchRoyaltyFreeCatalog(query, limit = 12) {
  const cleanQ = String(query || '').trim().slice(0, 120);
  if (!cleanQ) return [];
  const lim = Math.min(25, Math.max(4, Number(limit) || 12));
  const key = `au:q:${cleanQ.toLowerCase()}:${lim}`;
  const cached = freeMusicCache.get(key);
  if (cached) return cached;
  const data = await fetchJsonWithTimeout(
    `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(cleanQ)}&limit=${lim}&app_name=StevsMedia`,
    {},
    7500
  );
  const tracks = (data?.data || [])
    .filter((t) => t && t.is_streamable !== false && !t.is_unlisted)
    .map(normalizeAudiusTrack)
    .filter(Boolean)
    .slice(0, lim);
  freeMusicCache.set(key, tracks);
  return tracks;
}

export async function getRoyaltyFreeTrending(limit = 24, genre = '') {
  const lim = Math.min(40, Math.max(6, Number(limit) || 24));
  const g = String(genre || '').trim();
  const key = `au:trend:${g.toLowerCase()}:${lim}`;
  const cached = freeMusicCache.get(key);
  if (cached) return cached;
  const qs = new URLSearchParams({ limit: String(lim), app_name: 'StevsMedia' });
  if (g) qs.set('genre', g);
  const data = await fetchJsonWithTimeout(
    `https://api.audius.co/v1/tracks/trending?${qs.toString()}`,
    {},
    8500
  );
  const tracks = (data?.data || [])
    .filter((t) => t && t.is_streamable !== false && !t.is_unlisted)
    .map(normalizeAudiusTrack)
    .filter(Boolean)
    .slice(0, lim);
  const out = { tracks, updatedAt: Date.now() };
  freeMusicCache.set(key, out);
  return out;
}

function parseLrcLines(syncedStr = '') {
  const lines = [];
  for (const rawLine of String(syncedStr || '').split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
    if (!matches.length) continue;
    const text = rawLine.replace(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g, '').trim();
    if (!text) continue;
    for (const m of matches) {
      const mins = Number(m[1]) || 0;
      const secs = Number(m[2]) || 0;
      const frac = m[3] ? Number(m[3].padEnd(3, '0')) / 1000 : 0;
      lines.push({ timeSec: Number((mins * 60 + secs + frac).toFixed(2)), text });
    }
  }
  return lines.sort((a, b) => a.timeSec - b.timeSec);
}

export async function getSyncedLyrics({ artist = '', title = '', duration = 0 } = {}) {
  const cleanTitle = String(title || '')
    .replace(/\s*[\[(](?:feat\.?|ft\.?|official|slowed|sped\s*up|super\s*slowed|ultra\s*slowed|remix|audio|video)[^\])]*[\])]/gi, '')
    .trim();
  const primaryArtist = String(artist || '').split(/,\s*/)[0].trim();
  if (!cleanTitle) return { found: false, synced: [], plain: '' };

  const key = `lrc:${primaryArtist.toLowerCase()}::${cleanTitle.toLowerCase()}`;
  const cached = lyricsCache.get(key);
  if (cached) return cached;

  let hit = null;
  if (primaryArtist) {
    const qs = new URLSearchParams({ artist_name: primaryArtist, track_name: cleanTitle });
    if (duration > 15) qs.set('duration', String(Math.round(duration)));
    hit = await fetchJsonWithTimeout(`https://lrclib.net/api/get?${qs.toString()}`, {}, 6500);
  }
  if (!hit || (!hit.syncedLyrics && !hit.plainLyrics)) {
    const q = primaryArtist ? `${primaryArtist} ${cleanTitle}` : cleanTitle;
    const list = await fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, {}, 6500);
    if (Array.isArray(list) && list.length) {
      hit = list.find((x) => x.syncedLyrics) || list.find((x) => x.plainLyrics) || null;
    }
  }

  const synced = hit?.syncedLyrics ? parseLrcLines(hit.syncedLyrics) : [];
  const plain = String(hit?.plainLyrics || '').trim();
  const result = {
    found: Boolean(synced.length || plain),
    trackName: hit?.trackName || cleanTitle,
    artistName: hit?.artistName || primaryArtist,
    instrumental: Boolean(hit?.instrumental),
    synced,
    plain,
  };
  lyricsCache.set(key, result, result.found ? 24 * 60 * 60 * 1000 : 15 * 60 * 1000);
  return result;
}

function normalizeDeezerArtist(a) {
  if (!a || !a.id || !a.name) return null;
  const fans = Math.max(0, Number(a.nb_fan) || 0);
  const avatar = a.picture_xl || a.picture_big || a.picture_medium || a.picture || '';
  return {
    id: String(a.id),
    globalId: String(a.id),
    name: String(a.name).trim(),
    avatar,
    banner: a.picture_xl || avatar,
    fans,
    monthlyListeners: fans ? Math.max(fans, Math.round(fans * 1.6)) : 0,
    albumsCount: Math.max(0, Number(a.nb_album) || 0),
    verified: true,
    isGlobal: true,
  };
}

function normalizeDeezerAlbum(al, artistOverride = null) {
  if (!al || !al.id || !al.title) return null;
  const artistName = String(al.artist?.name || artistOverride?.name || '').trim();
  const artistId = String(al.artist?.id || artistOverride?.id || '');
  const cover = al.cover_xl || al.cover_big || al.cover_medium || al.cover || '';
  const year = parseReleaseYear(al.release_date || '');
  const recType = String(al.record_type || 'album').toLowerCase();
  return {
    id: String(al.id),
    globalId: String(al.id),
    releaseKey: `dz-album:${al.id}`,
    title: String(al.title).trim(),
    artist: artistName,
    artistId,
    cover,
    year: year || undefined,
    releaseDate: String(al.release_date || ''),
    recordType: recType === 'single' ? 'single' : recType === 'ep' ? 'ep' : 'album',
    nbTracks: Math.max(0, Number(al.nb_tracks) || 0),
    explicit: Boolean(al.explicit_lyrics),
    isGlobal: true,
  };
}

async function searchItunesFallback(query, limit = 10) {
  const data = await fetchJsonWithTimeout(
    `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${Math.min(25, Math.max(8, limit))}`,
    {},
    7500
  );
  const rows = Array.isArray(data?.results) ? data.results : [];
  const tracks = [];
  const artistMap = new Map();
  const albumMap = new Map();
  for (const r of rows) {
    if (!r.trackId || !r.trackName || !r.artistName) continue;
    const cover = String(r.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb');
    const year = parseReleaseYear(r.releaseDate || '');
    const albId = String(r.collectionId || '');
    tracks.push({
      id: `it:${r.trackId}`,
      globalId: String(r.trackId),
      source: 'itunes',
      title: String(r.trackName).trim(),
      artist: String(r.artistName).trim(),
      artistId: String(r.artistId || ''),
      album: String(r.collectionName || r.trackName).trim(),
      albumId: albId,
      releaseTitle: String(r.collectionName || r.trackName).trim(),
      releaseKey: albId ? `it-album:${albId}` : `it-track:${r.trackId}`,
      duration: Math.max(0, Math.round((Number(r.trackTimeMillis) || 0) / 1000)),
      explicit: String(r.trackExplicitness || '').toLowerCase() === 'explicit',
      cover,
      coverSmall: String(r.artworkUrl100 || cover),
      previewUrl: String(r.previewUrl || ''),
      year,
      rightsTier: 'licensed',
      licenseLabel: 'Каталог · с АП',
      isGlobal: true,
      skipAutoVersions: true,
    });
    if (r.artistName && !artistMap.has(r.artistName.toLowerCase())) {
      artistMap.set(r.artistName.toLowerCase(), {
        id: String(r.artistId || r.artistName),
        globalId: String(r.artistId || ''),
        name: String(r.artistName).trim(),
        avatar: cover,
        banner: cover,
        fans: 0,
        monthlyListeners: 0,
        verified: true,
        isGlobal: true,
      });
    }
    if (albId && r.collectionName && !albumMap.has(albId)) {
      albumMap.set(albId, {
        id: albId,
        globalId: albId,
        releaseKey: `it-album:${albId}`,
        title: String(r.collectionName).trim(),
        artist: String(r.artistName).trim(),
        artistId: String(r.artistId || ''),
        cover,
        year,
        recordType: 'album',
        nbTracks: Number(r.trackCount) || 0,
        isGlobal: true,
      });
    }
  }
  return {
    query,
    source: 'itunes',
    artists: [...artistMap.values()].slice(0, 6),
    tracks: tracks.slice(0, limit),
    albums: [...albumMap.values()].slice(0, 8),
  };
}

export async function searchGlobalCatalog(query, limit = 12, tier = 'all') {
  const cleanQ = String(query || '').trim().slice(0, 120);
  const normTier = tier === 'cc' ? 'cc' : tier === 'licensed' ? 'licensed' : 'all';
  if (!cleanQ) return { query: '', source: 'deezer', tier: normTier, artists: [], tracks: [], albums: [], ccTracks: [] };
  const searchQ = normalizeTasteToken(cleanQ) || cleanQ;
  const lim = Math.min(30, Math.max(4, Number(limit) || 12));
  const cacheKey = `${searchQ.toLowerCase()}::${lim}::${normTier}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  if (normTier === 'cc') {
    const ccTracks = await searchRoyaltyFreeCatalog(searchQ, lim);
    const out = { query: cleanQ, source: 'audius', tier: 'cc', artists: [], tracks: ccTracks, albums: [], ccTracks };
    searchCache.set(cacheKey, out);
    return out;
  }

  const [trRes, artRes, albRes, ccTracks] = await Promise.all([
    fetchJsonWithTimeout(`https://api.deezer.com/search/track?q=${encodeURIComponent(searchQ)}&limit=${lim}`),
    fetchJsonWithTimeout(`https://api.deezer.com/search/artist?q=${encodeURIComponent(searchQ)}&limit=8`),
    fetchJsonWithTimeout(`https://api.deezer.com/search/album?q=${encodeURIComponent(searchQ)}&limit=8`),
    normTier === 'all' ? searchRoyaltyFreeCatalog(searchQ, Math.min(8, lim)) : Promise.resolve([]),
  ]);

  const seenTrackSig = new Set();
  const tracks = [];
  for (const raw of trRes?.data || []) {
    const t = normalizeDeezerTrack(raw);
    if (!t) continue;
    const sig = `${t.artist.toLowerCase()}::${t.title.toLowerCase()}`;
    if (seenTrackSig.has(sig)) continue;
    seenTrackSig.add(sig);
    tracks.push(t);
  }

  const artists = (artRes?.data || [])
    .map(normalizeDeezerArtist)
    .filter(Boolean)
    .sort((a, b) => {
      const ql = searchQ.toLowerCase();
      const ae = a.name.toLowerCase() === ql ? 2 : a.name.toLowerCase().startsWith(ql) ? 1 : 0;
      const be = b.name.toLowerCase() === ql ? 2 : b.name.toLowerCase().startsWith(ql) ? 1 : 0;
      return be - ae || b.fans - a.fans;
    })
    .slice(0, 6);

  const albums = (albRes?.data || [])
    .map((al) => normalizeDeezerAlbum(al))
    .filter(Boolean)
    .slice(0, 8);

  let result;
  if (tracks.length || artists.length || albums.length) {
    result = { query: cleanQ, source: 'deezer', tier: normTier, artists, tracks, albums, ccTracks: ccTracks || [] };
  } else {
    const itRes = await searchItunesFallback(cleanQ, lim);
    result = { ...itRes, tier: normTier, ccTracks: ccTracks || [] };
  }

  searchCache.set(cacheKey, result);
  return result;
}

export async function getGlobalCharts(limit = 20) {
  const lim = Math.min(50, Math.max(5, Number(limit) || 20));
  const cacheKey = `chart:${lim}`;
  const cached = chartsCache.get(cacheKey);
  if (cached) return cached;

  const data = await fetchJsonWithTimeout(`https://api.deezer.com/chart/0?limit=${lim}`, {}, 9000);
  if (!data || data.error) {
    return { tracks: [], artists: [], albums: [], updatedAt: Date.now() };
  }
  const tracks = (data.tracks?.data || []).map((t) => normalizeDeezerTrack(t)).filter(Boolean);
  const artists = (data.artists?.data || []).map(normalizeDeezerArtist).filter(Boolean);
  const albums = (data.albums?.data || []).map((al) => normalizeDeezerAlbum(al)).filter(Boolean);
  const out = { tracks, artists, albums, updatedAt: Date.now() };
  chartsCache.set(cacheKey, out);
  return out;
}

export async function getGlobalArtist({ id = '', name = '' } = {}) {
  let cleanId = String(id || '').replace(/^dz-artist:/i, '').trim();
  const cleanName = String(name || '').trim();
  if (!cleanId && !cleanName) return null;

  const cacheKey = cleanId ? `id:${cleanId}` : `name:${cleanName.toLowerCase()}`;
  const cached = artistCache.get(cacheKey);
  if (cached) return cached;

  if (!cleanId || !/^\d+$/.test(cleanId)) {
    const search = await fetchJsonWithTimeout(
      `https://api.deezer.com/search/artist?q=${encodeURIComponent(cleanName || cleanId)}&limit=6`
    );
    const list = Array.isArray(search?.data) ? search.data : [];
    const targetLow = (cleanName || cleanId).toLowerCase();
    const exact = list.find((a) => String(a?.name || '').trim().toLowerCase() === targetLow);
    const best = exact || list.sort((a, b) => (Number(b.nb_fan) || 0) - (Number(a.nb_fan) || 0))[0];
    if (!best?.id) return null;
    cleanId = String(best.id);
  }

  const [profileRaw, topRaw, albumsRaw, relatedRaw] = await Promise.all([
    fetchJsonWithTimeout(`https://api.deezer.com/artist/${cleanId}`),
    fetchJsonWithTimeout(`https://api.deezer.com/artist/${cleanId}/top?limit=30`),
    fetchJsonWithTimeout(`https://api.deezer.com/artist/${cleanId}/albums?limit=40`),
    fetchJsonWithTimeout(`https://api.deezer.com/artist/${cleanId}/related?limit=12`),
  ]);

  if (!profileRaw || profileRaw.error || !profileRaw.id) return null;
  const artist = normalizeDeezerArtist(profileRaw);
  const topTracks = (topRaw?.data || []).map((t) => normalizeDeezerTrack(t)).filter(Boolean);

  // Deduplicate albums by normalized title (keeps latest/explicit edition)
  const seenAlb = new Set();
  const albums = [];
  const sortedAlbRaw = [...(albumsRaw?.data || [])].sort((a, b) =>
    String(b.release_date || '').localeCompare(String(a.release_date || ''))
  );
  for (const al of sortedAlbRaw) {
    const norm = normalizeDeezerAlbum(al, artist);
    if (!norm) continue;
    const sig = `${norm.title.toLowerCase()}::${norm.recordType}`;
    if (seenAlb.has(sig)) continue;
    seenAlb.add(sig);
    albums.push(norm);
  }

  const related = (relatedRaw?.data || []).map(normalizeDeezerArtist).filter(Boolean).slice(0, 10);

  const payload = {
    artist,
    topTracks,
    albums,
    related,
    fetchedAt: Date.now(),
  };
  artistCache.set(`id:${cleanId}`, payload);
  if (artist?.name) artistCache.set(`name:${artist.name.toLowerCase()}`, payload);
  return payload;
}

export async function getGlobalAlbum(rawId) {
  const cleanId = String(rawId || '').replace(/^dz-album:/i, '').trim();
  if (!cleanId || !/^\d+$/.test(cleanId)) return null;

  const cached = albumCache.get(cleanId);
  if (cached) return cached;

  const raw = await fetchJsonWithTimeout(`https://api.deezer.com/album/${cleanId}`, {}, 9000);
  if (!raw || raw.error || !raw.id) return null;

  const album = normalizeDeezerAlbum(raw);
  const tracks = (raw.tracks?.data || [])
    .map((t) => normalizeDeezerTrack(t, raw))
    .filter(Boolean);

  const payload = {
    album: {
      ...album,
      label: String(raw.label || '').trim(),
      genres: (raw.genres?.data || []).map((g) => g.name).filter(Boolean),
      duration: Number(raw.duration) || tracks.reduce((s, x) => s + (x.duration || 0), 0),
      fans: Number(raw.fans) || 0,
    },
    tracks,
    fetchedAt: Date.now(),
  };
  albumCache.set(cleanId, payload);
  return payload;
}

// TIER 1: Direct Node.js VISIONOS 1.02 Innertube (~160ms, unthrottled 206 start-to-end for BOTH WebM Opus 251 & MP4 AAC 140!)
async function resolveYouTubeVisionOsAudioUrl(videoId, forceVisitorRefresh = false) {
  if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
  const session = await getYoutubeVisitorSession(forceVisitorRefresh);
  if (!session?.visitorData) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': VISIONOS_YT_UA,
        'X-Youtube-Client-Name': '101',
        'X-Youtube-Client-Version': '1.02',
        Origin: 'https://www.youtube.com',
        'X-Goog-Visitor-Id': session.visitorData,
        Cookie: session.cookieHeader,
      },
      body: JSON.stringify({
        videoId,
        context: {
          client: {
            clientName: 'VISIONOS',
            clientVersion: '1.02',
            deviceMake: 'Apple',
            deviceModel: 'RealityDevice17,1',
            userAgent: VISIONOS_YT_UA,
            osName: 'visionOS',
            osVersion: '26.5.23O471',
            hl: 'en',
            timeZone: 'UTC',
            utcOffsetMinutes: 0,
            visitorData: session.visitorData,
          },
        },
        playbackContext: {
          contentPlaybackContext: {
            html5Preference: 'HTML5_PREF_WANTS',
            signatureTimestamp: 20802,
          },
        },
        contentCheckOk: true,
        racyCheckOk: true,
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || data.playabilityStatus?.status !== 'OK') {
      if (!forceVisitorRefresh && data?.playabilityStatus?.status === 'LOGIN_REQUIRED') {
        return resolveYouTubeVisionOsAudioUrl(videoId, true);
      }
      return null;
    }
    const formats = Array.isArray(data.streamingData?.adaptiveFormats) ? data.streamingData.adaptiveFormats : [];
    const audioFormats = formats.filter(
      (f) => f && f.url && typeof f.mimeType === 'string' && f.mimeType.startsWith('audio/')
    );
    if (!audioFormats.length) return null;

    const webmFormats = audioFormats
      .filter((f) => /audio\/webm/i.test(f.mimeType))
      .sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0));
    const mp4Formats = audioFormats
      .filter((f) => /audio\/mp4/i.test(f.mimeType))
      .sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0));
    const bestWebm = webmFormats[0] || null;
    const bestMp4 = mp4Formats[0] || null;
    const best = bestWebm || bestMp4 || audioFormats.sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))[0];
    if (!best?.url) return null;

    return {
      url: best.url,
      mimeType: String(best.mimeType || 'audio/webm').split(';')[0].trim(),
      webmUrl: bestWebm?.url || '',
      webmMime: bestWebm ? String(bestWebm.mimeType).split(';')[0].trim() : 'audio/webm',
      webmLength: Number(bestWebm?.contentLength) || 0,
      mp4Url: bestMp4?.url || '',
      mp4Mime: bestMp4 ? String(bestMp4.mimeType).split(';')[0].trim() : 'audio/mp4',
      mp4Length: Number(bestMp4?.contentLength) || 0,
      contentLength: Number(best.contentLength) || 0,
      bitrate: Number(best.bitrate) || 0,
      videoId,
      ua: VISIONOS_YT_UA,
      resolvedVia: 'visionos_innertube',
      ts: Date.now(),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// TIER 2: Direct Node.js IOS Innertube player (~1.2s fallback)
async function resolveYouTubeIosAudioUrl(videoId) {
  if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': IOS_YT_UA,
        'X-YouTube-Client-Name': '5',
        'X-YouTube-Client-Version': '20.10.4',
      },
      body: JSON.stringify({
        videoId,
        context: IOS_YT_CONTEXT,
        contentCheckOk: true,
        racyCheckOk: true,
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || data.playabilityStatus?.status !== 'OK') return null;

    const formats = Array.isArray(data.streamingData?.adaptiveFormats)
      ? data.streamingData.adaptiveFormats
      : [];
    const audioFormats = formats.filter(
      (f) => f && f.url && typeof f.mimeType === 'string' && f.mimeType.startsWith('audio/')
    );
    if (!audioFormats.length) return null;

    // Collect BOTH high-bitrate Opus WebM (100% native in Electron macOS/Windows, Chrome, Firefox, Android)
    // AND AAC MP4 (100% native in Safari, iPhone/iPad PWA & iOS AVPlayer)!
    const webmFormats = audioFormats
      .filter((f) => /audio\/webm/i.test(f.mimeType))
      .sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0));
    const mp4Formats = audioFormats
      .filter((f) => /audio\/mp4/i.test(f.mimeType))
      .sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0));
    const bestWebm = webmFormats[0] || null;
    const bestMp4 = mp4Formats[0] || null;
    const best = bestWebm || bestMp4 || audioFormats.sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))[0];
    if (!best?.url) return null;

    const mimeClean = String(best.mimeType || 'audio/webm').split(';')[0].trim();
    return {
      url: best.url,
      mimeType: mimeClean || 'audio/webm',
      webmUrl: bestWebm?.url || '',
      webmMime: bestWebm ? String(bestWebm.mimeType).split(';')[0].trim() : 'audio/webm',
      webmLength: Number(bestWebm?.contentLength) || 0,
      mp4Url: bestMp4?.url || '',
      mp4Mime: bestMp4 ? String(bestMp4.mimeType).split(';')[0].trim() : 'audio/mp4',
      mp4Length: Number(bestMp4?.contentLength) || 0,
      contentLength: Number(best.contentLength) || 0,
      bitrate: Number(best.bitrate) || 0,
      videoId,
      ua: IOS_YT_UA,
      resolvedVia: 'ios_innertube',
      ts: Date.now(),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function resolveWithYtDlpUrl(sourceUrl, preferWebm = true) {
  return new Promise((resolve) => {
    const fmtExpr = preferWebm
      ? 'bestaudio[ext=webm]/bestaudio[acodec^=opus]/bestaudio[ext=m4a]/bestaudio/best'
      : 'bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio[ext=webm]/bestaudio/best';
    const args = [
      '--no-playlist',
      '--no-warnings',
      '--socket-timeout',
      '12',
      '--extractor-args',
      'youtube:player_client=visionos,web',
      '-f',
      fmtExpr,
      '-g',
      sourceUrl,
    ];
    let stdout = '';
    const extraPath = ['/Users/stevsone/.local/bin', '/opt/homebrew/bin', '/usr/local/bin', process.env.PATH || ''].filter(Boolean).join(':');
    const child = spawn(config.ytdlpPath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PATH: extraPath },
    });
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      resolve(null);
    }, 28000);
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.on('error', () => { clearTimeout(timer); resolve(null); });
    child.on('close', (code) => {
      clearTimeout(timer);
      const firstLine = stdout.split(/\r?\n/).map((s) => s.trim()).find((s) => /^https?:\/\//i.test(s));
      if (code === 0 && firstLine) {
        const mimeType = /\.mp3(\?|$)/i.test(firstLine)
          ? 'audio/mpeg'
          : /mime=audio%2Fwebm|\.webm(\?|$)/i.test(firstLine)
            ? 'audio/webm'
            : 'audio/mp4';
        resolve({
          url: firstLine,
          mimeType,
          webmUrl: mimeType === 'audio/webm' ? firstLine : '',
          webmMime: 'audio/webm',
          mp4Url: mimeType === 'audio/mp4' ? firstLine : '',
          mp4Mime: 'audio/mp4',
          contentLength: 0,
          ua: BROWSER_UA,
          resolvedVia: 'yt-dlp',
          ts: Date.now(),
        });
      } else {
        resolve(null);
      }
    });
  });
}

function streamCacheKey(meta = {}) {
  const cleanId = String(meta.id || '').trim();
  if (cleanId) return `id:${cleanId}`;
  const a = String(meta.artist || '').trim().toLowerCase();
  const t = String(meta.title || '').trim().toLowerCase();
  return `q:${a}::${t}`;
}

export async function resolveFastAudioStream(meta = {}, { forceRefresh = false } = {}) {
  // Instant 0ms direct open-streaming path for Audius Royalty-Free / CC tracks!
  const auMatch = String(meta.id || '').match(/^au:([A-Za-z0-9_-]+)$/);
  if (auMatch) {
    return {
      url: `https://api.audius.co/v1/tracks/${encodeURIComponent(auMatch[1])}/stream?app_name=StevsMedia`,
      mimeType: 'audio/mpeg',
      contentLength: 0,
      ua: BROWSER_UA,
      resolvedVia: 'audius_direct',
      ts: Date.now(),
    };
  }

  const key = streamCacheKey(meta);
  if (!forceRefresh) {
    const cached = streamUrlCache.get(key);
    if (cached?.url) return cached;
  } else {
    streamUrlCache.delete(key);
  }

  if (inFlightStreams.has(key)) {
    return inFlightStreams.get(key);
  }

  const job = (async () => {
    let title = String(meta.title || '').trim();
    let artist = String(meta.artist || '').trim();
    let duration = Math.max(0, Number(meta.duration) || 0);
    let previewUrl = String(meta.previewUrl || '').trim();

    // If only Deezer track ID was supplied (e.g. dz:123456), enrich exact title/artist/duration directly!
    const dzMatch = String(meta.id || '').match(/^dz:(\d+)$/);
    if (dzMatch && (!title || !artist || !duration)) {
      const dzTrack = await fetchJsonWithTimeout(`https://api.deezer.com/track/${dzMatch[1]}`, {}, 6500);
      if (dzTrack?.id && dzTrack.title) {
        title = title || String(dzTrack.title).trim();
        const contribs = Array.isArray(dzTrack.contributors)
          ? dzTrack.contributors.map((c) => c.name).filter(Boolean)
          : [];
        artist = artist || (contribs.length ? contribs.join(', ') : String(dzTrack.artist?.name || '').trim());
        duration = duration || Number(dzTrack.duration) || 0;
        previewUrl = previewUrl || String(dzTrack.preview || '');
      }
    }

    if (!title && !artist) {
      if (previewUrl) {
        return { url: previewUrl, mimeType: 'audio/mpeg', ua: BROWSER_UA, resolvedVia: 'preview', ts: Date.now() };
      }
      throw new Error('Не указаны название и исполнитель трека.');
    }

    // FAST PATH: Pre-warm visitor session & check persistent YouTube videoId cache in parallel (skips ~880ms search!)
    const sigKey = `${String(artist || '').split(/,\s*/)[0].trim().toLowerCase()}::${String(title || '').trim().toLowerCase()}`;
    const cachedVid = !forceRefresh ? (videoIdCache.get(key) || videoIdCache.get(sigKey)) : null;
    if (cachedVid?.id && Date.now() < Number(cachedVid.exp || 0)) {
      await getYoutubeVisitorSession(false);
      const directRes = await resolveYouTubeVisionOsAudioUrl(cachedVid.id);
      if (directRes?.url) {
        const result = { ...directRes, duration: cachedVid.duration || duration, matchedTitle: cachedVid.title };
        streamUrlCache.set(key, result);
        return result;
      }
      videoIdCache.delete(key);
      videoIdCache.delete(sigKey);
    }

    // Parallelize YouTube studio search + visitorData handshake (saves ~570ms on cold start!)
    const [candidates] = await Promise.all([
      resolveVerifiedAudioCandidates({ title, artist, duration }),
      getYoutubeVisitorSession(false),
    ]);
    const topYoutube = candidates.filter((c) => c.source === 'youtube' && c.id).slice(0, 3);

    // 1. Ultra-fast direct VISIONOS 1.02 Innertube (~160-220ms, unthrottled 206 WebM Opus & MP4 AAC start-to-end!)
    for (const cand of topYoutube) {
      const resolved = await resolveYouTubeVisionOsAudioUrl(cand.id);
      if (resolved?.url) {
        rememberVideoId(key, cand);
        rememberVideoId(sigKey, cand);
        const result = { ...resolved, duration: cand.duration || duration, matchedTitle: cand.title };
        streamUrlCache.set(key, result);
        return result;
      }
    }

    // 2. Fallback: IOS Innertube (~1.2s)
    for (const cand of topYoutube) {
      const resolved = await resolveYouTubeIosAudioUrl(cand.id);
      if (resolved?.url) {
        rememberVideoId(key, cand);
        rememberVideoId(sigKey, cand);
        const result = { ...resolved, duration: cand.duration || duration, matchedTitle: cand.title };
        streamUrlCache.set(key, result);
        return result;
      }
    }

    // 3. Fallback to yt-dlp -g on top verified candidate (YouTube or SoundCloud)
    for (const cand of candidates.slice(0, 2)) {
      const resolved = await resolveWithYtDlpUrl(cand.url);
      if (resolved?.url) {
        const result = { ...resolved, duration: cand.duration || duration, matchedTitle: cand.title };
        streamUrlCache.set(key, result);
        return result;
      }
    }

    // 4. Last-resort Deezer 30s studio preview (ONLY cached 30s so next attempt retries full track!)
    if (previewUrl && /^https?:\/\//i.test(previewUrl)) {
      const fallback = {
        url: previewUrl,
        mimeType: 'audio/mpeg',
        contentLength: 0,
        ua: BROWSER_UA,
        resolvedVia: 'deezer_preview',
        ts: Date.now(),
      };
      streamUrlCache.set(key, fallback, 30 * 1000);
      return fallback;
    }

    throw new Error(`Не удалось найти студийный аудиопоток для «${artist} — ${title}».`);
  })();

  inFlightStreams.set(key, job);
  try {
    return await job;
  } finally {
    inFlightStreams.delete(key);
  }
}

const GV_CHUNK_BYTES = 1048576; // 1 MB bounded range chunk (prevents GoogleVideo 403 on open-ended bytes=0-!)

function isGoogleVideoUrl(urlObj) {
  return /(^|\.)googlevideo\.com$/i.test(urlObj?.hostname || '');
}

function clampGoogleVideoRange(rangeHeader, totalLength = 0) {
  const m = String(rangeHeader || '').match(/^bytes=(\d+)-(\d*)$/i);
  if (!m) {
    const end = totalLength > 0 ? Math.min(GV_CHUNK_BYTES - 1, totalLength - 1) : GV_CHUNK_BYTES - 1;
    return `bytes=0-${end}`;
  }
  const start = Number(m[1]) || 0;
  const rawEnd = m[2] ? Number(m[2]) : null;
  if (rawEnd !== null && Number.isFinite(rawEnd) && rawEnd >= start && rawEnd - start < GV_CHUNK_BYTES * 2) {
    return `bytes=${start}-${rawEnd}`;
  }
  const cappedEnd = start + GV_CHUNK_BYTES - 1;
  const finalEnd = totalLength > 0 ? Math.min(cappedEnd, totalLength - 1) : cappedEnd;
  return `bytes=${start}-${Math.max(start, finalEnd)}`;
}

// Fetch full upstream audio in sequential 1MB bounded chunks (works around GoogleVideo 403 on unbounded GETs)
async function pumpChunkedUpstreamToWritable(urlStr, ua, writable, { onHeaders, isAborted }) {
  let offset = 0;
  let total = 0;
  let firstChunk = true;
  let currentUrl = urlStr;

  while (!isAborted()) {
    const end = total > 0 ? Math.min(offset + GV_CHUNK_BYTES - 1, total - 1) : offset + GV_CHUNK_BYTES - 1;
    const chunkRes = await new Promise((resolve) => {
      let parsed;
      try {
        parsed = new URL(currentUrl);
      } catch {
        return resolve({ ok: false, status: 500, retryable: false });
      }
      const client = parsed.protocol === 'http:' ? http : https;
      const agent = parsed.protocol === 'http:' ? streamHttpAgent : streamHttpsAgent;
      const reqObj = client.request(
        parsed,
        {
          method: 'GET',
          agent,
          headers: {
            'User-Agent': ua || IOS_YT_UA,
            Accept: '*/*',
            'Accept-Encoding': 'identity',
            Range: `bytes=${offset}-${end}`,
          },
          timeout: 18000,
        },
        (uRes) => {
          const st = uRes.statusCode || 500;
          if ((st === 301 || st === 302 || st === 303 || st === 307 || st === 308) && uRes.headers.location) {
            uRes.resume();
            return resolve({ redirect: new URL(uRes.headers.location, parsed).href });
          }
          if (st === 403 || st === 410) {
            uRes.resume();
            return resolve({ ok: false, status: st, retryable: true });
          }
          if (st === 416) {
            uRes.resume();
            return resolve({ ok: true, done: true, status: 200 });
          }
          if (st >= 400) {
            uRes.resume();
            return resolve({ ok: false, status: st, retryable: false });
          }
          const cr = String(uRes.headers['content-range'] || '');
          const m = cr.match(/bytes\s+(\d+)-(\d+)\/(\d+)/i);
          if (m) {
            total = Number(m[3]) || total;
          } else if (st === 200 && uRes.headers['content-length']) {
            total = Number(uRes.headers['content-length']) || total;
          }
          if (firstChunk && onHeaders) {
            onHeaders({
              contentType: uRes.headers['content-type'] || 'audio/webm',
              totalLength: total,
            });
            firstChunk = false;
          }
          let bytesRead = 0;
          uRes.on('data', (buf) => {
            if (isAborted()) {
              try { reqObj.destroy(); uRes.destroy(); } catch {}
              return;
            }
            bytesRead += buf.length;
            const okWrite = writable.write(buf);
            if (!okWrite) {
              uRes.pause();
              writable.once('drain', () => {
                if (!isAborted()) uRes.resume();
              });
            }
          });
          uRes.on('end', () => {
            resolve({ ok: true, bytesRead, done: st === 200 || (total > 0 && offset + bytesRead >= total) || bytesRead === 0 });
          });
          uRes.on('error', () => {
            resolve({ ok: false, status: 502, retryable: false });
          });
        }
      );
      reqObj.on('timeout', () => reqObj.destroy(new Error('timeout')));
      reqObj.on('error', () => resolve({ ok: false, status: 502, retryable: false }));
      reqObj.end();
    });

    if (chunkRes.redirect) {
      currentUrl = chunkRes.redirect;
      continue;
    }
    if (!chunkRes.ok) {
      return { ok: !firstChunk, status: chunkRes.status || 502, retryable: firstChunk && Boolean(chunkRes.retryable) };
    }
    offset += chunkRes.bytesRead || 0;
    if (chunkRes.done || (total > 0 && offset >= total)) {
      return { ok: true, status: 200 };
    }
  }
  return { ok: true, status: 200 };
}

function pipeUpstreamUrl(req, res, streamInfo, redirectDepth = 0) {
  return new Promise((resolve) => {
    let targetUrl;
    try {
      targetUrl = new URL(streamInfo.url);
    } catch {
      return resolve({ ok: false, status: 500 });
    }
    const isIosGv = isGoogleVideoUrl(targetUrl) && streamInfo.resolvedVia === 'ios_innertube';
    // Only IOS Innertube requires bounded 1MB chunking; VISIONOS 1.02 streams natively start-to-end!
    if (isIosGv && !req.headers.range && req.method !== 'HEAD') {
      let aborted = false;
      req.once('close', () => { aborted = true; });
      pumpChunkedUpstreamToWritable(streamInfo.url, streamInfo.ua || IOS_YT_UA, res, {
        isAborted: () => aborted || res.writableEnded || res.destroyed,
        onHeaders: ({ contentType, totalLength }) => {
          if (!res.headersSent) {
            const h = {
              'Content-Type': contentType || streamInfo.mimeType || 'audio/webm',
              'Accept-Ranges': 'bytes',
              'Cache-Control': 'public, max-age=1800',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, Content-Type',
              'X-StevsMedia-Stream-Via': streamInfo.resolvedVia || 'aggregator',
            };
            if (totalLength > 0) h['Content-Length'] = String(totalLength);
            res.writeHead(200, h);
          }
        },
      }).then((outcome) => {
        try { if (res.headersSent && !res.writableEnded) res.end(); } catch {}
        resolve(outcome);
      });
      return;
    }

    const client = targetUrl.protocol === 'http:' ? http : https;
    const agent = targetUrl.protocol === 'http:' ? streamHttpAgent : streamHttpsAgent;
    const upstreamHeaders = {
      'User-Agent': streamInfo.ua || IOS_YT_UA,
      Accept: '*/*',
      'Accept-Encoding': 'identity',
    };
    if (isIosGv) {
      upstreamHeaders.Range = clampGoogleVideoRange(req.headers.range, Number(streamInfo.contentLength) || 0);
    } else if (req.headers.range) {
      upstreamHeaders.Range = req.headers.range;
    }

    const upstreamReq = client.request(
      targetUrl,
      {
        method: req.method === 'HEAD' ? 'HEAD' : 'GET',
        agent,
        headers: upstreamHeaders,
        timeout: 18000,
      },
      (upstreamRes) => {
        const status = upstreamRes.statusCode || 500;
        if ((status === 301 || status === 302 || status === 303 || status === 307 || status === 308) && upstreamRes.headers.location && redirectDepth < 4) {
          upstreamRes.resume();
          const nextUrl = new URL(upstreamRes.headers.location, targetUrl).href;
          return resolve(pipeUpstreamUrl(req, res, { ...streamInfo, url: nextUrl }, redirectDepth + 1));
        }

        if (status === 403 || status === 410) {
          upstreamRes.resume();
          return resolve({ ok: false, status, retryable: true });
        }

        if (status >= 400) {
          upstreamRes.resume();
          return resolve({ ok: false, status, retryable: false });
        }

        const outHeaders = {
          'Content-Type': upstreamRes.headers['content-type'] || streamInfo.mimeType || 'audio/mp4',
          'Accept-Ranges': upstreamRes.headers['accept-ranges'] || 'bytes',
          'Cache-Control': 'public, max-age=1800',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, Content-Type',
          'X-StevsMedia-Stream-Via': streamInfo.resolvedVia || 'aggregator',
        };
        if (upstreamRes.headers['content-length']) {
          outHeaders['Content-Length'] = upstreamRes.headers['content-length'];
        }
        if (upstreamRes.headers['content-range']) {
          outHeaders['Content-Range'] = upstreamRes.headers['content-range'];
        }
        if (streamInfo.downloadFilename) {
          const ext = String(outHeaders['Content-Type'] || '').includes('mp4') ? 'm4a' : String(outHeaders['Content-Type'] || '').includes('mpeg') ? 'mp3' : 'webm';
          const safeName = `${streamInfo.downloadFilename}.${ext}`.replace(/["\\/\r\n<>:|?*]+/g, ' ').trim();
          outHeaders['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(safeName)}`;
        }

        if (!res.headersSent) {
          res.writeHead(status, outHeaders);
        }
        if (req.method === 'HEAD') {
          upstreamRes.resume();
          res.end();
          return resolve({ ok: true, status });
        }

        const onClientClose = () => {
          try { upstreamReq.destroy(); } catch {}
          try { upstreamRes.destroy(); } catch {}
        };
        req.once('close', onClientClose);
        upstreamRes.on('error', () => {
          req.removeListener('close', onClientClose);
          try { if (!res.writableEnded) res.end(); } catch {}
          resolve({ ok: true, status });
        });
        upstreamRes.on('end', () => {
          req.removeListener('close', onClientClose);
          resolve({ ok: true, status });
        });
        upstreamRes.pipe(res);
      }
    );

    upstreamReq.on('timeout', () => {
      upstreamReq.destroy(new Error('Upstream audio timeout'));
    });
    upstreamReq.on('error', () => {
      resolve({ ok: false, status: 502, retryable: false });
    });
    upstreamReq.end();
  });
}

function streamTranscodedMp3(req, res, sourceUrl, ua = BROWSER_UA, downloadFilename = '') {
  return new Promise((resolve) => {
    if (req.method === 'HEAD') {
      if (!res.headersSent) {
        res.writeHead(200, {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=1800',
          'Access-Control-Allow-Origin': '*',
          'X-StevsMedia-Stream-Via': 'ffmpeg_mp3',
        });
      }
      res.end();
      return resolve({ ok: true, status: 200 });
    }
    const ff = spawn(
      config.ffmpegPath,
      ['-loglevel', 'error', '-i', 'pipe:0', '-vn', '-c:a', 'libmp3lame', '-b:a', '192k', '-f', 'mp3', 'pipe:1'],
      { stdio: ['pipe', 'pipe', 'pipe'] }
    );
    let started = false;
    let aborted = false;
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    const cleanup = () => {
      aborted = true;
      try { ff.stdin.end(); } catch {}
      try { ff.kill('SIGKILL'); } catch {}
    };
    req.once('close', cleanup);
    ff.stdin.on('error', () => {});

    ff.stdout.once('data', (firstChunk) => {
      started = true;
      if (!res.headersSent) {
        const hdrs = {
          'Content-Type': 'audio/mpeg',
          'Cache-Control': 'public, max-age=1800',
          'Access-Control-Allow-Origin': '*',
          'X-StevsMedia-Stream-Via': 'ffmpeg_mp3',
        };
        if (downloadFilename) {
          const safeName = `${downloadFilename}.mp3`.replace(/["\\/\r\n<>:|?*]+/g, ' ').trim();
          hdrs['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(safeName)}`;
        }
        res.writeHead(200, hdrs);
      }
      res.write(firstChunk);
      ff.stdout.pipe(res);
    });

    ff.on('error', () => {
      req.removeListener('close', cleanup);
      finish({ ok: started, status: 502, retryable: false });
    });
    ff.on('close', (code) => {
      req.removeListener('close', cleanup);
      try { if (started && !res.writableEnded) res.end(); } catch {}
      finish({ ok: started || code === 0, status: started ? 200 : 502, retryable: !started });
    });

    pumpChunkedUpstreamToWritable(sourceUrl, ua || IOS_YT_UA, ff.stdin, {
      isAborted: () => aborted || ff.killed,
    }).then((pumpRes) => {
      try { ff.stdin.end(); } catch {}
      if (!pumpRes.ok && !started) {
        try { ff.kill('SIGKILL'); } catch {}
        finish({ ok: false, status: pumpRes.status || 502, retryable: Boolean(pumpRes.retryable) });
      }
    });
  });
}

function detectDesiredAudioFormat(req, meta = {}) {
  const explicit = String(meta.fmt || '').trim().toLowerCase();
  if (explicit === 'webm' || explicit === 'mp4' || explicit === 'mp3') return explicit;
  const ua = String(req.headers['user-agent'] || '');
  // Electron open-source Chromium does NOT ship proprietary AAC/MP4 codecs -> MUST use WebM/Opus or MP3!
  if (/Electron/i.test(ua)) return 'webm';
  // Pure Safari / iPhone / iPad / Apple CoreMedia -> native MP4 AAC!
  if (/iPhone|iPad|iPod|CFNetwork|AppleCoreMedia/i.test(ua)) return 'mp4';
  if (/Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|Android/i.test(ua)) return 'mp4';
  // Chrome, Edge, Firefox, Android Chromium -> native WebM/Opus (160kbps higher quality!)
  return 'webm';
}

function pickStreamVariantForFormat(streamInfo, wantFmt) {
  if (!streamInfo) return { info: null, needsTranscode: false };
  // Direct MP3 streams (Audius CC, SoundCloud MP3, Deezer preview) play natively EVERYWHERE!
  if (streamInfo.mimeType === 'audio/mpeg') {
    return { info: streamInfo, needsTranscode: false };
  }
  if (wantFmt === 'mp3') {
    // Prefer MP4/WebM URL cleanly when transcoding to universal MP3
    const bestSrc = streamInfo.webmUrl || streamInfo.mp4Url || streamInfo.url;
    return { info: { ...streamInfo, url: bestSrc }, needsTranscode: true };
  }
  if (wantFmt === 'webm') {
    if (streamInfo.webmUrl) {
      return {
        info: {
          ...streamInfo,
          url: streamInfo.webmUrl,
          mimeType: streamInfo.webmMime || 'audio/webm',
          contentLength: streamInfo.webmLength || streamInfo.contentLength || 0,
        },
        needsTranscode: false,
      };
    }
    if (/webm|ogg/i.test(streamInfo.mimeType || '')) {
      return { info: streamInfo, needsTranscode: false };
    }
    // Electron / WebM-only client received an AAC-only source -> transcode cleanly to universal MP3!
    return { info: streamInfo, needsTranscode: true };
  }
  // wantFmt === 'mp4' (Safari / iOS)
  if (streamInfo.mp4Url) {
    return {
      info: {
        ...streamInfo,
        url: streamInfo.mp4Url,
        mimeType: streamInfo.mp4Mime || 'audio/mp4',
        contentLength: streamInfo.mp4Length || streamInfo.contentLength || 0,
      },
      needsTranscode: false,
    };
  }
  if (/mp4|mpeg/i.test(streamInfo.mimeType || '')) {
    return { info: streamInfo, needsTranscode: false };
  }
  return { info: streamInfo, needsTranscode: true };
}

export async function proxyGlobalAudioStream(req, res, meta) {
  const wantFmt = meta.download ? 'mp3' : detectDesiredAudioFormat(req, meta);
  const dlLabel = meta.download
    ? `${String(meta.artist || 'StevsMedia').trim()} - ${String(meta.title || 'Track').trim()}`.slice(0, 110)
    : '';
  try {
    let streamInfo = await resolveFastAudioStream(meta, { forceRefresh: false });
    let picked = pickStreamVariantForFormat(streamInfo, wantFmt);
    const infoWithDl = dlLabel ? { ...picked.info, downloadFilename: dlLabel } : picked.info;
    let outcome = picked.needsTranscode
      ? await streamTranscodedMp3(req, res, picked.info.url, picked.info.ua, dlLabel)
      : await pipeUpstreamUrl(req, res, infoWithDl);

    if (!outcome.ok && outcome.retryable && !res.headersSent) {
      streamInfo = await resolveFastAudioStream(meta, { forceRefresh: true });
      picked = pickStreamVariantForFormat(streamInfo, wantFmt);
      const retryWithDl = dlLabel ? { ...picked.info, downloadFilename: dlLabel } : picked.info;
      outcome = picked.needsTranscode
        ? await streamTranscodedMp3(req, res, picked.info.url, picked.info.ua, dlLabel)
        : await pipeUpstreamUrl(req, res, retryWithDl);
    }
    if (!outcome.ok && !res.headersSent) {
      res.writeHead(outcome.status || 502, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify({ ok: false, error: 'Не удалось открыть аудиопоток.' }));
    }
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(404, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify({ ok: false, error: err?.message || 'Трек недоступен для стриминга.' }));
    }
  }
}

// ─── Real Taste-Adaptive Global Recommendation Engine (Weekly Discoveries / Release Radar / Vibe Stations) ───
const STATION_SEED_QUERIES = {
  stream: ['phonk drift', 'synthwave gaming', 'electronic bass', 'hyperpop', 'future bass'],
  running: ['workout hip hop', 'phonk gym', 'drum and bass energy', 'running beats', 'trap energy'],
  vibe: ['night drive chill', 'cloud rap', 'dark rnb', 'lofi hip hop', 'travis scott vibe'],
  workout: ['hardstyle gym', 'drift phonk', 'aggressive trap', 'metalcore workout', 'brazilian phonk'],
  chill: ['ambient chill', 'lo-fi beats', 'chillhop', 'dream pop', 'downtempo'],
};

const COLD_START_ARTISTS = ['The Weeknd', 'Travis Scott', 'BONES', 'Miyagi', 'Daft Punk', 'Kanye West'];

function trackNormSig(artist = '', title = '') {
  const a = String(artist || '').split(/,\s*/)[0].toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').trim();
  const t = String(title || '').replace(/\s*[\[(][^\])]+[\])]/g, '').toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').trim();
  return `${a}::${t}`;
}

const deezerArtistIdCache = makeTtlCache(200, 60 * 60 * 1000);
const stationRecCache = makeTtlCache(20, 30 * 60 * 1000);

async function resolveDeezerArtistIdByName(name) {
  const clean = String(name || '').trim();
  if (!clean) return null;
  const key = clean.toLowerCase();
  const hit = deezerArtistIdCache.get(key);
  if (hit) return hit;
  const data = await fetchJsonWithTimeout(`https://api.deezer.com/search/artist?q=${encodeURIComponent(clean)}&limit=4`, {}, 6000);
  const list = Array.isArray(data?.data) ? data.data : [];
  if (!list.length) return null;
  const exact = list.find((x) => String(x?.name || '').trim().toLowerCase() === key);
  const best = exact || list.sort((a, b) => (Number(b.nb_fan) || 0) - (Number(a.nb_fan) || 0))[0];
  const out = best?.id ? { id: String(best.id), name: String(best.name || clean) } : null;
  if (out) deezerArtistIdCache.set(key, out);
  return out;
}

export async function generatePersonalizedRecommendations({
  mode = 'weekly',
  seedArtists = [],
  stationId = '',
  excludeIds = [],
  excludeKeys = [],
  limit = 30,
} = {}) {
  const target = Math.min(50, Math.max(8, Number(limit) || (mode === 'radar' ? 20 : mode === 'station' ? 50 : 30)));
  const exclIdSet = new Set((Array.isArray(excludeIds) ? excludeIds : []).map((x) => String(x)));
  const exclKeySet = new Set((Array.isArray(excludeKeys) ? excludeKeys : []).map((x) => String(x).toLowerCase()));

  const cleanSeeds = [...new Set(
    (Array.isArray(seedArtists) ? seedArtists : [])
      .map((s) => String(s || '').trim())
      .filter((s) => s.length >= 2 && !/^(stevsmedia|telegram|unknown artist|локальный файл)$/i.test(s))
  )].slice(0, 6);

  const effectiveSeeds = cleanSeeds.length ? cleanSeeds : COLD_START_ARTISTS.slice(0, 4);
  const pool = [];
  const seenLocalIds = new Set();
  const seenLocalSigs = new Set();

  const ingestTrack = (raw, albumFallback = null) => {
    const tr = raw?.isGlobal ? raw : normalizeDeezerTrack(raw, albumFallback);
    if (!tr || !tr.id || !tr.title) return;
    const sig = trackNormSig(tr.artist, tr.title);
    if (exclIdSet.has(tr.id) || exclKeySet.has(sig) || seenLocalIds.has(tr.id) || seenLocalSigs.has(sig)) return;
    seenLocalIds.add(tr.id);
    seenLocalSigs.add(sig);
    pool.push(tr);
  };

  if (mode === 'station') {
    const stKey = String(stationId || 'vibe').toLowerCase();
    const cachedStation = stationRecCache.get(stKey);
    if (cachedStation?.length) {
      for (const tr of cachedStation) ingestTrack(tr);
    } else {
      const queries = STATION_SEED_QUERIES[stKey] || STATION_SEED_QUERIES.vibe;
      const [qResults, seedResolved] = await Promise.all([
        Promise.all(queries.map((q) => fetchJsonWithTimeout(`https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=14`, {}, 6500))),
        Promise.all(effectiveSeeds.slice(0, 2).map(resolveDeezerArtistIdByName)),
      ]);
      for (const r of qResults) {
        for (const item of r?.data || []) ingestTrack(item);
      }
      const radios = await Promise.all(
        seedResolved.filter(Boolean).map((a) => fetchJsonWithTimeout(`https://api.deezer.com/artist/${a.id}/radio?limit=16`, {}, 6500))
      );
      for (const r of radios) {
        for (const item of r?.data || []) ingestTrack(item);
      }
      if (pool.length < target) {
        const itResults = await Promise.all(queries.slice(0, 3).map((q) => searchItunesCatalog(q, 20).catch(() => null)));
        for (const r of itResults) {
          for (const tr of r?.tracks || []) ingestTrack(tr);
        }
      }
      if (pool.length >= 15) stationRecCache.set(stKey, [...pool]);
    }
  } else {
    // Resolve user's top taste artists on Deezer
    const resolvedArtists = (await Promise.all(effectiveSeeds.map(resolveDeezerArtistIdByName))).filter(Boolean);

    if (mode === 'radar') {
      // Release Radar: newest albums/singles from user's favorite artists + their top tracks + closest related artists!
      const perArtistJobs = resolvedArtists.slice(0, 5).map(async (art) => {
        const [albRes, topRes, relRes] = await Promise.all([
          fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/albums?limit=8`, {}, 6500),
          fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/top?limit=10`, {}, 6500),
          fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/related?limit=4`, {}, 6500),
        ]);
        const newestAlbums = [...(albRes?.data || [])]
          .sort((a, b) => String(b.release_date || '').localeCompare(String(a.release_date || '')))
          .slice(0, 2);
        const albDetails = await Promise.all(
          newestAlbums.map((al) => fetchJsonWithTimeout(`https://api.deezer.com/album/${al.id}`, {}, 6000))
        );
        for (const det of albDetails) {
          for (const tr of (det?.tracks?.data || []).slice(0, 4)) ingestTrack(tr, det);
        }
        for (const tr of topRes?.data || []) ingestTrack(tr);
        const relTops = await Promise.all(
          (relRes?.data || []).slice(0, 2).map((ra) => fetchJsonWithTimeout(`https://api.deezer.com/artist/${ra.id}/top?limit=6`, {}, 6000))
        );
        for (const rt of relTops) {
          for (const tr of rt?.data || []) ingestTrack(tr);
        }
      });
      await Promise.all(perArtistJobs);
    } else {
      // Weekly Discoveries: Artist Radio + Related Artists' Top Tracks (fresh discoveries tailored to user taste!)
      const perArtistJobs = resolvedArtists.slice(0, 5).map(async (art) => {
        const [radioRes, relRes] = await Promise.all([
          fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/radio?limit=18`, {}, 6500),
          fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/related?limit=5`, {}, 6500),
        ]);
        for (const tr of radioRes?.data || []) ingestTrack(tr);
        const relTops = await Promise.all(
          (relRes?.data || []).slice(0, 3).map((ra) => fetchJsonWithTimeout(`https://api.deezer.com/artist/${ra.id}/top?limit=8`, {}, 6000))
        );
        for (const rt of relTops) {
          for (const tr of rt?.data || []) ingestTrack(tr);
        }
      });
      await Promise.all(perArtistJobs);
    }
  }

  // If pool is still short of target (e.g. Deezer rate-limit burst or large excludeIds), top up from iTunes + Global Charts!
  if (pool.length < target) {
    const itFallback = await Promise.all(
      effectiveSeeds.slice(0, 3).map((s) => searchItunesCatalog(s, 20).catch(() => null))
    );
    for (const r of itFallback) {
      for (const tr of r?.tracks || []) ingestTrack(tr);
    }
  }
  if (pool.length < target) {
    const chart = await getGlobalCharts(40);
    for (const tr of chart?.tracks || []) ingestTrack(tr);
  }

  // Shuffle with artist-diversity cap (max 2 tracks per artist first, then fill remainder)
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const artistCounts = new Map();
  const diverse = [];
  const overflow = [];
  for (const tr of pool) {
    const primary = String(tr.artist || '').split(/,\s*/)[0].trim().toLowerCase();
    const cur = artistCounts.get(primary) || 0;
    if (cur < 2) {
      artistCounts.set(primary, cur + 1);
      diverse.push(tr);
    } else {
      overflow.push(tr);
    }
    if (diverse.length >= target) break;
  }
  const finalTracks = [...diverse, ...overflow].slice(0, target);
  return {
    mode,
    seeds: effectiveSeeds,
    tracks: finalTracks,
    generatedAt: Date.now(),
  };
}

// ─── Personalized Spotify-Style Home Feed & Similar Tracks Engine ───
const homeFeedCache = makeTtlCache(60, 15 * 60 * 1000);
const similarTracksCache = makeTtlCache(160, 30 * 60 * 1000);

const TASTE_QUERY_ALIASES = {
  'суисайдбойс': '$uicideboy$',
  'суисайд бойс': '$uicideboy$',
  'suicideboys': '$uicideboy$',
  'suicide boys': '$uicideboy$',
  'моргенштерн': 'MORGENSHTERN',
  'морген': 'MORGENSHTERN',
  'бонес': 'BONES',
  'боунс': 'BONES',
  'бонус': 'BONES',
  'мияги': 'Miyagi',
  'эндшпиль': 'Miyagi & Эндшпиль',
  'скриптонит': 'Скриптонит',
  'кизару': 'kizaru',
  'тейп': 'Big Baby Tape',
  'фараон': 'PHARAOH',
  'макан': 'MACAN',
  'викенд': 'The Weeknd',
  'тревис': 'Travis Scott',
  'тревис скотт': 'Travis Scott',
  'канье': 'Kanye West',
  'плейбой карти': 'Playboi Carti',
  'гостмейн': 'Ghostemane',
};

function normalizeTasteToken(raw = '') {
  const s = String(raw || '').trim();
  if (!s || s.length < 2) return '';
  if (/^(stevsmedia|telegram|unknown artist|локальный файл|исполнитель не указан)$/i.test(s)) return '';
  const low = s.toLowerCase();
  return TASTE_QUERY_ALIASES[low] || s;
}

async function resolveFullDeezerArtistByName(name) {
  const clean = normalizeTasteToken(name);
  if (!clean) return null;
  const key = `full:${clean.toLowerCase()}`;
  const hit = deezerArtistIdCache.get(key);
  if (hit) return hit;
  const data = await fetchJsonWithTimeout(`https://api.deezer.com/search/artist?q=${encodeURIComponent(clean)}&limit=5`, {}, 6000);
  const list = Array.isArray(data?.data) ? data.data : [];
  if (!list.length) return null;
  const low = clean.toLowerCase();
  const exact = list.find((x) => String(x?.name || '').trim().toLowerCase() === low);
  const best = exact || list.sort((a, b) => (Number(b.nb_fan) || 0) - (Number(a.nb_fan) || 0))[0];
  if (!best?.id) return null;
  const out = normalizeDeezerArtist(best);
  if (out) {
    deezerArtistIdCache.set(key, out);
    deezerArtistIdCache.set(clean.toLowerCase(), { id: out.id, name: out.name });
  }
  return out;
}

export async function generatePersonalizedHomeFeed({
  seedArtists = [],
  searchQueries = [],
  excludeIds = [],
} = {}) {
  const exclIdSet = new Set((Array.isArray(excludeIds) ? excludeIds : []).map((x) => String(x)));
  const combinedRaw = [
    ...(Array.isArray(seedArtists) ? seedArtists : []),
    ...(Array.isArray(searchQueries) ? searchQueries : []),
  ]
    .map(normalizeTasteToken)
    .filter(Boolean);

  const uniqueSeeds = [];
  const seedLowerSet = new Set();
  for (const s of combinedRaw) {
    const k = s.toLowerCase();
    if (seedLowerSet.has(k)) continue;
    seedLowerSet.add(k);
    uniqueSeeds.push(s);
    if (uniqueSeeds.length >= 8) break;
  }

  const isColdStart = uniqueSeeds.length === 0;
  const effectiveSeeds = uniqueSeeds.length ? uniqueSeeds : COLD_START_ARTISTS.slice(0, 5);
  const cacheKey = `${effectiveSeeds.map((s) => s.toLowerCase()).join('|')}::${exclIdSet.size}`;
  const cached = homeFeedCache.get(cacheKey);
  if (cached) return cached;

  // Resolve user's taste artists (both listened/followed & searched!)
  const resolvedSeeds = (await Promise.all(effectiveSeeds.slice(0, 6).map(resolveFullDeezerArtistByName))).filter(Boolean);

  const artistMap = new Map();
  const pushArtist = (a) => {
    if (!a || !a.id || !a.name) return;
    const key = String(a.name).trim().toLowerCase();
    if (!artistMap.has(key)) artistMap.set(key, a);
  };
  resolvedSeeds.forEach(pushArtist);

  const albumMap = new Map();
  const pushAlbum = (al, artistObj) => {
    if (!al || !al.id || !al.title) return;
    const norm = normalizeDeezerAlbum({
      ...al,
      artist: al.artist || (artistObj ? { id: artistObj.id, name: artistObj.name } : undefined),
    });
    if (!norm || !norm.cover) return;
    if (!albumMap.has(norm.id)) {
      albumMap.set(norm.id, { ...norm, releaseDate: String(al.release_date || '') });
    }
  };

  const trackPool = [];
  const seenTrackIds = new Set(exclIdSet);
  const seenTrackSigs = new Set();
  const pushTrack = (raw, bucket = trackPool) => {
    const tr = raw?.isGlobal ? raw : normalizeDeezerTrack(raw);
    if (!tr || !tr.id || !tr.title) return;
    const sig = trackNormSig(tr.artist, tr.title);
    if (seenTrackIds.has(tr.id) || seenTrackSigs.has(sig)) return;
    seenTrackIds.add(tr.id);
    seenTrackSigs.add(sig);
    bucket.push(tr);
  };

  const anchorTracks = [];
  const anchorArtist = resolvedSeeds[0] || null;

  await Promise.all(
    resolvedSeeds.slice(0, 5).map(async (art, idx) => {
      const [relRes, albRes, radioRes] = await Promise.all([
        fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/related?limit=5`, {}, 6000),
        fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/albums?limit=8`, {}, 6000),
        idx < 3 ? fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/radio?limit=14`, {}, 6000) : Promise.resolve(null),
      ]);
      for (const ra of (relRes?.data || []).slice(0, 4)) {
        const na = normalizeDeezerArtist(ra);
        if (na) pushArtist(na);
      }
      for (const al of albRes?.data || []) {
        pushAlbum(al, art);
      }
      for (const tr of radioRes?.data || []) {
        if (idx === 0) pushTrack(tr, anchorTracks);
        else pushTrack(tr, trackPool);
      }
    })
  );

  // Pull a couple albums from the top related artists too so "New Releases" & "Popular Albums" feel rich and alive
  const extraRelated = [...artistMap.values()].filter((a) => !resolvedSeeds.some((s) => s.id === a.id)).slice(0, 3);
  await Promise.all(
    extraRelated.map(async (art) => {
      const albRes = await fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/albums?limit=4`, {}, 5500);
      for (const al of albRes?.data || []) pushAlbum(al, art);
    })
  );

  // Fallback enrichment from Global Charts if Deezer quota throttled any call
  if (artistMap.size < 8 || albumMap.size < 8 || trackPool.length < 10) {
    const charts = await getGlobalCharts(24);
    for (const a of charts?.artists || []) pushArtist(a);
    for (const al of charts?.albums || []) {
      if (al?.id && !albumMap.has(al.id)) albumMap.set(al.id, { ...al, releaseDate: `${al.year || 2025}-01-01` });
    }
    for (const tr of charts?.tracks || []) pushTrack(tr, trackPool);
  }

  const allAlbums = [...albumMap.values()];
  const newReleases = [...allAlbums]
    .sort((a, b) => String(b.releaseDate || '').localeCompare(String(a.releaseDate || '')) || (Number(b.year) || 0) - (Number(a.year) || 0))
    .slice(0, 16);

  // Interleave popular albums across artists so one artist doesn't dominate all 16 slots
  const albByArtist = new Map();
  for (const al of allAlbums) {
    const k = String(al.artist || '').toLowerCase();
    if (!albByArtist.has(k)) albByArtist.set(k, []);
    albByArtist.get(k).push(al);
  }
  const popularAlbums = [];
  const usedPopularIds = new Set();
  for (let round = 0; round < 4 && popularAlbums.length < 16; round++) {
    for (const list of albByArtist.values()) {
      const pick = list[round];
      if (pick && !usedPopularIds.has(pick.id)) {
        usedPopularIds.add(pick.id);
        popularAlbums.push(pick);
        if (popularAlbums.length >= 16) break;
      }
    }
  }

  const artists = [...artistMap.values()].slice(0, 16);
  const listenToday = [...trackPool, ...anchorTracks.slice(8)].slice(0, 14);
  const becauseYouListened = anchorArtist && anchorTracks.length
    ? {
        anchorArtist: anchorArtist.name,
        anchorId: anchorArtist.id,
        anchorAvatar: anchorArtist.avatar || '',
        eyebrow: 'ПО МОТИВАМ ТВОИХ НЕДАВНИХ ДЕЙСТВИЙ',
        title: `Похоже на ${anchorArtist.name}`,
        tracks: anchorTracks.slice(0, 14),
      }
    : null;

  const payload = {
    personalized: !isColdStart,
    seeds: resolvedSeeds.map((a) => a.name),
    artists,
    newReleases,
    popularAlbums,
    becauseYouListened,
    listenToday,
    generatedAt: Date.now(),
  };
  if (artists.length >= 4) homeFeedCache.set(cacheKey, payload);
  return payload;
}

export async function getGlobalSimilarTracks({ artist = '', title = '', id = '', limit = 12 } = {}) {
  const primary = normalizeTasteToken(String(artist || '').split(/,\s*/)[0]);
  const cap = Math.min(30, Math.max(4, Number(limit) || 12));
  const key = `${primary.toLowerCase()}::${String(title || '').trim().toLowerCase()}::${cap}`;
  const hit = similarTracksCache.get(key);
  if (hit) return hit;

  const exclSig = trackNormSig(artist, title);
  const out = [];
  const seenIds = new Set(id ? [String(id)] : []);
  const seenSigs = new Set(exclSig ? [exclSig] : []);
  const push = (raw) => {
    const tr = raw?.isGlobal ? raw : normalizeDeezerTrack(raw);
    if (!tr || !tr.id || !tr.title) return;
    const sig = trackNormSig(tr.artist, tr.title);
    if (seenIds.has(tr.id) || seenSigs.has(sig)) return;
    seenIds.add(tr.id);
    seenSigs.add(sig);
    out.push(tr);
  };

  const resolved = primary ? await resolveFullDeezerArtistByName(primary) : null;
  if (resolved?.id) {
    const [radioRes, relRes] = await Promise.all([
      fetchJsonWithTimeout(`https://api.deezer.com/artist/${resolved.id}/radio?limit=20`, {}, 6000),
      fetchJsonWithTimeout(`https://api.deezer.com/artist/${resolved.id}/related?limit=4`, {}, 6000),
    ]);
    for (const tr of radioRes?.data || []) push(tr);
    if (out.length < cap) {
      const relTops = await Promise.all(
        (relRes?.data || []).slice(0, 3).map((ra) => fetchJsonWithTimeout(`https://api.deezer.com/artist/${ra.id}/top?limit=6`, {}, 5500))
      );
      for (const rt of relTops) {
        for (const tr of rt?.data || []) push(tr);
      }
    }
  }
  if (out.length < cap) {
    const charts = await getGlobalCharts(20);
    for (const tr of charts?.tracks || []) push(tr);
  }
  const result = {
    artist: resolved || (primary ? { name: primary } : null),
    tracks: out.slice(0, cap),
  };
  if (result.tracks.length) similarTracksCache.set(key, result);
  return result;
}

// ─── Full Spotify, Yandex Music, YouTube, Deezer & CSV/Text Collection Importer ───
async function fetchImportText(url, options = {}, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: ctrl.signal,
      headers: { 'User-Agent': BROWSER_UA, ...(options.headers || {}) },
    });
    const text = await res.text();
    return { status: res.status, ok: res.ok, text, url: res.url };
  } catch {
    return { status: 0, ok: false, text: '', url };
  } finally {
    clearTimeout(timer);
  }
}

function parseImportPlainList(rawText = '') {
  const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items = [];
  for (let i = 0; i < lines.length && items.length < 200; i++) {
    const line = lines[i];
    if (i === 0 && /track\s*name|artist\s*name|spotify\s*uri/i.test(line)) continue;
    if (line.includes(',') && (line.startsWith('"') || line.split(',').length >= 3)) {
      const cols = [];
      let cur = '';
      let inQ = false;
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === '"') { inQ = !inQ; continue; }
        if (ch === ',' && !inQ) { cols.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      cols.push(cur.trim());
      const startIdx = /^spotify:track:/i.test(cols[0] || '') ? 1 : 0;
      const title = (cols[startIdx] || '').trim();
      const artist = (cols[startIdx + 1] || '').replace(/;/g, ', ').trim();
      if (title && artist) { items.push({ title, artist }); continue; }
    }
    const cleaned = line.replace(/^\d+[\).\s-]+/, '').trim();
    const sepMatch = cleaned.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (sepMatch) items.push({ artist: sepMatch[1].trim(), title: sepMatch[2].trim() });
    else if (cleaned.length >= 2) items.push({ artist: '', title: cleaned });
  }
  return items;
}

async function resolveImportedTrackGlobal(raw) {
  const cleanTitle = String(raw.title || '')
    .replace(/\s*\((?:Official|Lyric|Audio|Music|HD|4K|Visualizer|Explicit|Clean)[^)]*\)/gi, '')
    .replace(/\s*\[(?:Official|Lyric|Audio|Music|HD|4K|Visualizer|Explicit|Clean)[^\]]*\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const primaryArtist = String(raw.artist || '').split(/,\s*/)[0].trim();
  const q = `${primaryArtist} ${cleanTitle}`.trim();
  if (!q) return null;

  const dz = await fetchJsonWithTimeout(`https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=3`, {}, 5500);
  if (dz?.data?.[0]) return normalizeDeezerTrack(dz.data[0]);

  const it = await searchItunesCatalog(q, 2);
  if (it?.tracks?.[0]) return it.tracks[0];

  const slug = `${primaryArtist.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '')}`.slice(0, 40) || Date.now().toString(36);
  return {
    id: `imp:${slug}`,
    globalId: slug,
    source: 'import',
    isGlobal: true,
    rightsTier: 'licensed',
    licenseLabel: 'Каталог · с АП',
    title: cleanTitle || raw.title,
    artist: raw.artist || 'Unknown Artist',
    album: 'Импортированная коллекция',
    releaseTitle: 'Импортированная коллекция',
    releaseKey: `imp-track:${slug}`,
    duration: Number(raw.duration) || 0,
    cover: '',
    previewUrl: '',
  };
}

export async function importMusicCollection({ url = '', textList = '', service = '', fallbackInspectUrl = null } = {}) {
  let platform = 'Импорт';
  let title = 'Импортированная коллекция';
  let cover = '';
  let rawTracks = [];
  let alreadyGlobalTracks = null;

  if (textList && String(textList).trim()) {
    rawTracks = parseImportPlainList(textList);
    if (!rawTracks.length) throw new Error('Не удалось распознать треки в списке. Формат: «Исполнитель - Трек» по строкам или CSV из Exportify.');
    platform = service === 'yandex' ? 'Яндекс Музыка' : service === 'spotify' ? 'Spotify' : 'Импорт списка';
  } else {
    const rawUrl = String(url || '').trim();
    if (!rawUrl) throw new Error('Вставь ссылку на плейлист или список треков.');
    let u;
    try {
      u = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
    } catch {
      throw new Error('Некорректная ссылка.');
    }
    const host = u.hostname.toLowerCase();

    if (host.includes('spotify.com') || host.includes('spotify.link')) {
      let finalUrl = u.href;
      if (host.includes('spotify.link')) {
        try {
          const red = await fetch(u.href, { redirect: 'follow', headers: { 'User-Agent': BROWSER_UA } });
          if (red.url) finalUrl = red.url;
        } catch {}
      }
      const m = finalUrl.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|track)\/([A-Za-z0-9]+)/i);
      if (!m) {
        if (/\/collection\/tracks/i.test(finalUrl)) {
          throw new Error('Раздел «Любимые треки» в Spotify приватный. Выдели треки (Ctrl+A → Добавить в плейлист) и вставь ссылку на плейлист, либо загрузи CSV из Exportify ниже!');
        }
        throw new Error('Вставь ссылку на публичный плейлист, альбом или трек Spotify.');
      }
      const [, kind, spId] = m;
      const emb = await fetchImportText(`https://open.spotify.com/embed/${kind}/${spId}`, {}, 10000);
      const nd = emb.text.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
      if (!nd) throw new Error('Не удалось прочитать плейлист Spotify — проверь, что он публичный.');
      const entity = JSON.parse(nd[1])?.props?.pageProps?.state?.data?.entity;
      if (!entity) throw new Error('Плейлист Spotify пуст или закрыт настройками приватности.');
      platform = 'Spotify';
      title = String(entity.name || 'Плейлист Spotify').trim();
      cover = entity.visualIdentity?.image?.[0]?.url || entity.coverArt?.sources?.[0]?.url || '';
      if (Array.isArray(entity.trackList) && entity.trackList.length) {
        rawTracks = entity.trackList
          .map((t) => ({
            title: String(t.title || '').trim(),
            artist: String(t.subtitle || '').replace(/\u00a0/g, ' ').trim(),
            duration: Math.round((Number(t.duration) || 0) / 1000),
          }))
          .filter((t) => t.title);
      } else if (kind === 'track' && entity.name) {
        rawTracks = [{
          title: String(entity.name).trim(),
          artist: (entity.artists || []).map((a) => a.name).filter(Boolean).join(', '),
          duration: Math.round((Number(entity.duration) || 0) / 1000),
        }];
      }
    } else if (host.includes('music.yandex.') || host.includes('yandex.ru/music')) {
      const ymHeaders = {
        'User-Agent': 'Yandex-Music-API',
        'X-Yandex-Music-Client': 'YandexMusicAndroid/24023621',
        Accept: 'application/json',
      };
      const userPlMatch = u.pathname.match(/\/users\/([^/]+)\/playlists\/(\d+)/i);
      const uuidPlMatch = u.pathname.match(/\/playlists\/([A-Za-z0-9._-]+)/i);
      const albumMatch = u.pathname.match(/\/album\/(\d+)/i);
      let apiUrl = '';
      if (userPlMatch) apiUrl = `https://api.music.yandex.net/users/${encodeURIComponent(userPlMatch[1])}/playlists/${encodeURIComponent(userPlMatch[2])}`;
      else if (uuidPlMatch) apiUrl = `https://api.music.yandex.net/playlist/${encodeURIComponent(uuidPlMatch[1])}`;
      else if (albumMatch) apiUrl = `https://api.music.yandex.net/albums/${encodeURIComponent(albumMatch[1])}/with-tracks`;
      if (!apiUrl) throw new Error('Вставь ссылку на плейлист, «Мне нравится» или альбом из Яндекс Музыки.');

      const resObj = await fetchImportText(apiUrl, { headers: ymHeaders }, 10000);
      if (resObj.status === 451) {
        throw new Error('Яндекс Музыка ограничила доступ для сервера (HTTP 451). Используй приложение StevsMedia на ПК (импорт идёт напрямую с твоего IP) или вставь список треков ниже!');
      }
      let parsedJson = null;
      try { parsedJson = JSON.parse(resObj.text); } catch {}
      const pl = parsedJson?.result;
      if (!pl) throw new Error('Не удалось загрузить плейлист Яндекс Музыки — включи публичный доступ к плейлисту в настройках Яндекса.');
      platform = 'Яндекс Музыка';
      title = String(pl.title || (userPlMatch?.[2] === '3' ? 'Мне нравится · Яндекс' : 'Плейлист Яндекс Музыки')).trim();
      const rawCov = pl.ogImage || pl.coverUri || pl.cover?.uri || '';
      cover = rawCov ? `https://${String(rawCov).replace(/^https?:\/\//i, '').replace(/%%$/, '400x400')}` : '';
      if (Array.isArray(pl.tracks)) {
        rawTracks = pl.tracks
          .map((item) => {
            const t = item?.track || item;
            if (!t?.title) return null;
            const artists = Array.isArray(t.artists) ? t.artists.map((a) => a.name).filter(Boolean).join(', ') : '';
            return { title: String(t.title).trim(), artist: artists, duration: Math.round((Number(t.durationMs) || 0) / 1000) };
          })
          .filter(Boolean);
      } else if (Array.isArray(pl.volumes)) {
        for (const vol of pl.volumes) {
          for (const t of Array.isArray(vol) ? vol : []) {
            if (!t?.title) continue;
            const artists = Array.isArray(t.artists) ? t.artists.map((a) => a.name).filter(Boolean).join(', ') : '';
            rawTracks.push({ title: String(t.title).trim(), artist: artists, duration: Math.round((Number(t.durationMs) || 0) / 1000) });
          }
        }
      }
    } else if (host.includes('deezer.com')) {
      const pm = u.pathname.match(/\/(playlist|album)\/(\d+)/i);
      if (pm) {
        const data = await fetchJsonWithTimeout(`https://api.deezer.com/${pm[1]}/${pm[2]}`, {}, 9000);
        if (data?.tracks?.data?.length) {
          platform = 'Deezer';
          title = String(data.title || 'Плейлист Deezer');
          cover = bestCover(data);
          rawTracks = data.tracks.data.map((t) => ({ title: t.title, artist: t.artist?.name || '', duration: Number(t.duration) || 0 }));
          alreadyGlobalTracks = data.tracks.data.map((t) => normalizeDeezerTrack(t, pm[1] === 'album' ? data : null)).filter(Boolean);
        }
      }
    } else if (typeof fallbackInspectUrl === 'function') {
      const info = await fallbackInspectUrl(rawUrl);
      platform = info.platform?.label || service || 'Музыка';
      title = info.title || info.track?.title || 'Импортированный плейлист';
      cover = info.thumb || info.track?.thumb || '';
      rawTracks = info.kind === 'playlist' ? (info.tracks || []) : info.track ? [info.track] : [];
    }
  }

  const limitedRaw = (rawTracks || []).slice(0, 150);
  if (!limitedRaw.length) {
    throw new Error('В указанной ссылке не найдено треков. Проверь, что плейлист открытый, либо импортируй списком/CSV.');
  }

  let resolvedTracks = [];
  if (Array.isArray(alreadyGlobalTracks) && alreadyGlobalTracks.length) {
    resolvedTracks = alreadyGlobalTracks.slice(0, 150);
  } else {
    for (let i = 0; i < limitedRaw.length; i += 6) {
      const batch = limitedRaw.slice(i, i + 6);
      const res = await Promise.all(batch.map(resolveImportedTrackGlobal));
      for (const t of res) if (t) resolvedTracks.push(t);
    }
  }

  const seen = new Set();
  const uniqueTracks = resolvedTracks.filter((t) => {
    if (!t?.id || seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });

  const artistCounts = new Map();
  for (const tr of uniqueTracks) {
    const primary = String(tr.artist || '').split(/[,&]/)[0].trim();
    if (primary && !/^unknown artist$/i.test(primary)) {
      artistCounts.set(primary, (artistCounts.get(primary) || 0) + 1);
    }
  }
  const topArtists = [...artistCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 16)
    .map(([name, count]) => ({ name, count }));

  return {
    ok: true,
    platform,
    title,
    cover: cover || uniqueTracks[0]?.cover || '',
    totalTracks: limitedRaw.length,
    resolvedCount: uniqueTracks.length,
    topArtists,
    tracks: uniqueTracks,
  };
}
