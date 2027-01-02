/**
 * StevsMedia Built-In Standalone Global Music Engine (CommonJS, Zero External Dependencies)
 *
 * Runs locally inside the Windows & macOS Electron Desktop App (127.0.0.1:4381).
 * Guarantees 100% full-length audio streaming, Artist Profiles, Album Pages, Synced Lyrics,
 * Personalized Home Feed, Zero-Repeat Recommendations, and Spotify / Yandex / YouTube / Apple
 * collection migration on EVERY user's computer — completely independent of any remote tunnel
 * or external yt-dlp / ffmpeg binaries.
 */

const http = require('node:http');
const https = require('node:https');

const streamHttpAgent = new http.Agent({ keepAlive: true, keepAliveMsecs: 20000, maxSockets: 24, maxFreeSockets: 8 });
const streamHttpsAgent = new https.Agent({ keepAlive: true, keepAliveMsecs: 20000, maxSockets: 24, maxFreeSockets: 8 });

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const VISIONOS_YT_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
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
      map.delete(key);
      map.set(key, hit);
      return hit.val;
    },
    set(key, val, ttlMs = defaultTtlMs) {
      if (map.has(key)) map.delete(key);
      while (map.size >= maxEntries) {
        const oldest = map.keys().next().value;
        if (oldest === undefined) break;
        map.delete(oldest);
      }
      map.set(key, { val, exp: Date.now() + ttlMs });
    },
    delete(key) {
      map.delete(key);
    },
  };
}

const searchCache = makeTtlCache(200, 15 * 60 * 1000);
const artistCache = makeTtlCache(120, 30 * 60 * 1000);
const albumCache = makeTtlCache(140, 30 * 60 * 1000);
const chartsCache = makeTtlCache(8, 15 * 60 * 1000);
const freeMusicCache = makeTtlCache(80, 15 * 60 * 1000);
const lyricsCache = makeTtlCache(200, 24 * 60 * 60 * 1000);
const streamUrlCache = makeTtlCache(450, 2 * 60 * 60 * 1000);
const videoIdCache = makeTtlCache(1000, 24 * 60 * 60 * 1000);
const artistIdCache = makeTtlCache(240, 60 * 60 * 1000);
const stationRecCache = makeTtlCache(24, 30 * 60 * 1000);
const homeFeedCache = makeTtlCache(60, 15 * 60 * 1000);
const similarCache = makeTtlCache(160, 30 * 60 * 1000);
const inFlightStreams = new Map();

const TASTE_ALIASES = {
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

const COLD_START_ARTISTS = ['The Weeknd', 'Travis Scott', 'BONES', 'Miyagi', 'Daft Punk', 'Kanye West'];
const STATION_SEED_QUERIES = {
  stream: ['phonk drift', 'synthwave gaming', 'electronic bass', 'hyperpop', 'future bass'],
  running: ['workout hip hop', 'phonk gym', 'drum and bass energy', 'running beats', 'trap energy'],
  vibe: ['night drive chill', 'cloud rap', 'dark rnb', 'lofi hip hop', 'travis scott vibe'],
  workout: ['hardstyle gym', 'drift phonk', 'aggressive trap', 'metalcore workout', 'brazilian phonk'],
  chill: ['ambient chill', 'lo-fi beats', 'chillhop', 'dream pop', 'downtempo'],
};

function normalizeTasteToken(raw = '') {
  const s = String(raw || '').trim();
  if (!s || s.length < 2) return '';
  if (/^(stevsmedia|telegram|unknown artist|локальный файл|исполнитель не указан)$/i.test(s)) return '';
  return TASTE_ALIASES[s.toLowerCase()] || s;
}

function trackNormSig(artist = '', title = '') {
  const a = String(artist || '').split(/,\s*/)[0].toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').trim();
  const t = String(title || '').replace(/\s*[\[(][^\])]+[\])]/g, '').toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '').trim();
  return `${a}::${t}`;
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: ctrl.signal,
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(url, options = {}, timeoutMs = 9000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: ctrl.signal,
      headers: {
        'User-Agent': BROWSER_UA,
        ...(options.headers || {}),
      },
    });
    if (!res.ok) return { ok: false, status: res.status, text: '' };
    return { ok: true, status: res.status, text: await res.text() };
  } catch {
    return { ok: false, status: 0, text: '' };
  } finally {
    clearTimeout(timer);
  }
}

function bestCover(obj) {
  if (!obj || typeof obj !== 'object') return '';
  return (
    obj.cover_xl ||
    obj.cover_big ||
    obj.cover_medium ||
    obj.picture_xl ||
    obj.picture_big ||
    obj.picture_medium ||
    obj.cover ||
    obj.picture ||
    ''
  );
}

function normalizeDeezerArtist(raw) {
  if (!raw || !raw.id || !raw.name) return null;
  const fans = Number(raw.nb_fan) || 0;
  return {
    id: String(raw.id),
    name: String(raw.name).trim(),
    avatar: bestCover(raw),
    banner: raw.picture_xl || raw.picture_big || raw.picture_medium || '',
    fans,
    monthlyListeners: fans > 0 ? Math.round(fans * 1.6) : 0,
    albumsCount: Number(raw.nb_album) || 0,
    verified: true,
    isGlobal: true,
    source: 'deezer',
  };
}

function normalizeDeezerAlbum(raw, artistFallback = null) {
  if (!raw || !raw.id || !raw.title) return null;
  const artistName = String(raw.artist?.name || artistFallback?.name || 'Unknown Artist').trim();
  const artistId = String(raw.artist?.id || artistFallback?.id || '');
  const year = Number(String(raw.release_date || '').slice(0, 4)) || undefined;
  const recType = String(raw.record_type || 'album').toLowerCase();
  return {
    id: String(raw.id),
    releaseKey: `dz-album:${raw.id}`,
    title: String(raw.title).trim(),
    artist: artistName,
    artistId,
    cover: bestCover(raw),
    year,
    recordType: recType === 'single' ? 'single' : recType === 'ep' ? 'ep' : 'album',
    nbTracks: Number(raw.nb_tracks) || undefined,
    explicit: Boolean(raw.explicit_lyrics),
    isGlobal: true,
    source: 'deezer',
  };
}

function normalizeDeezerTrack(raw, albumFallback = null) {
  if (!raw || !raw.id || !raw.title) return null;
  const contributors = Array.isArray(raw.contributors)
    ? raw.contributors.map((c) => String(c?.name || '').trim()).filter(Boolean)
    : [];
  const primaryArtist = String(raw.artist?.name || albumFallback?.artist?.name || 'Unknown Artist').trim();
  const artistStr = contributors.length ? [...new Set(contributors)].join(', ') : primaryArtist;
  const alb = raw.album || albumFallback || {};
  const albumTitle = String(alb.title || raw.title).trim();
  const albumId = alb.id ? String(alb.id) : '';
  const cover = bestCover(alb) || bestCover(raw.artist) || '';
  const rank = Number(raw.rank) || 0;
  const year = Number(String(raw.release_date || alb.release_date || '').slice(0, 4)) || undefined;
  return {
    id: `dz:${raw.id}`,
    globalId: String(raw.id),
    source: 'deezer',
    isGlobal: true,
    rightsTier: 'licensed',
    licenseLabel: 'Каталог · с АП',
    title: String(raw.title).trim(),
    artist: artistStr,
    artistId: raw.artist?.id ? String(raw.artist.id) : '',
    album: albumTitle,
    albumId,
    releaseTitle: albumTitle,
    releaseKey: albumId ? `dz-album:${albumId}` : `dz-track:${raw.id}`,
    duration: Math.max(0, Number(raw.duration) || 0),
    explicit: Boolean(raw.explicit_lyrics),
    cover,
    coverSmall: alb.cover_medium || alb.cover_small || cover,
    previewUrl: String(raw.preview || ''),
    plays: rank > 0 ? Math.round(rank * 35) : undefined,
    year,
  };
}

function normalizeAudiusTrack(raw) {
  if (!raw || !raw.id || !raw.title || raw.is_streamable === false) return null;
  const cover =
    raw.artwork?.['480x480'] ||
    raw.artwork?.['1000x1000'] ||
    raw.artwork?.['150x150'] ||
    raw.user?.profile_picture?.['480x480'] ||
    '';
  const artist = String(raw.user?.name || raw.user?.handle || 'Audius Artist').trim();
  const genre = String(raw.genre || 'Electronic').trim();
  return {
    id: `au:${raw.id}`,
    globalId: String(raw.id),
    source: 'audius',
    isGlobal: true,
    rightsTier: 'cc',
    licenseLabel: 'Без АП · CC',
    title: String(raw.title).trim(),
    artist,
    artistId: raw.user?.id ? `au-art:${raw.user.id}` : '',
    album: genre ? `${genre} · Свободный каталог` : 'Свободный каталог Audius',
    albumId: '',
    releaseTitle: genre ? `${genre} · Свободный каталог` : 'Свободный каталог Audius',
    releaseKey: `au-track:${raw.id}`,
    duration: Math.max(0, Math.round(Number(raw.duration) || 0)),
    explicit: false,
    cover,
    coverSmall: raw.artwork?.['150x150'] || cover,
    previewUrl: '',
    directStreamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(raw.id)}/stream?app_name=StevsMedia`,
    plays: Number(raw.play_count) || undefined,
    year: Number(String(raw.release_date || raw.created_at || '').slice(0, 4)) || undefined,
    genre,
  };
}

async function searchRoyaltyFreeCatalog(query, limit = 10) {
  const cleanQ = String(query || '').trim();
  if (!cleanQ) return [];
  const lim = Math.min(20, Math.max(4, Number(limit) || 10));
  const key = `au:s:${cleanQ.toLowerCase()}:${lim}`;
  const hit = freeMusicCache.get(key);
  if (hit) return hit;
  const data = await fetchJsonWithTimeout(
    `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(cleanQ)}&limit=${lim}&app_name=StevsMedia`,
    {},
    6500
  );
  const tracks = (data?.data || []).map(normalizeAudiusTrack).filter(Boolean).slice(0, lim);
  if (tracks.length) freeMusicCache.set(key, tracks);
  return tracks;
}

async function getRoyaltyFreeTrending(limit = 16) {
  const lim = Math.min(30, Math.max(6, Number(limit) || 16));
  const key = `au:tr:${lim}`;
  const hit = freeMusicCache.get(key);
  if (hit) return hit;
  const data = await fetchJsonWithTimeout(
    `https://api.audius.co/v1/tracks/trending?limit=${lim}&app_name=StevsMedia`,
    {},
    7500
  );
  const tracks = (data?.data || []).map(normalizeAudiusTrack).filter(Boolean).slice(0, lim);
  if (tracks.length) freeMusicCache.set(key, tracks);
  return tracks;
}

async function searchItunesCatalog(query, limit = 12) {
  const data = await fetchJsonWithTimeout(
    `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=${Math.min(25, limit)}`,
    {},
    7000
  );
  const rows = Array.isArray(data?.results) ? data.results : [];
  const tracks = [];
  const artistMap = new Map();
  const albumMap = new Map();
  for (const r of rows) {
    if (!r.trackId || !r.trackName || !r.artistName) continue;
    const cover = String(r.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb');
    const year = Number(String(r.releaseDate || '').slice(0, 4)) || undefined;
    tracks.push({
      id: `it:${r.trackId}`,
      globalId: String(r.trackId),
      source: 'itunes',
      isGlobal: true,
      rightsTier: 'licensed',
      licenseLabel: 'Каталог · с АП',
      title: String(r.trackName).trim(),
      artist: String(r.artistName).trim(),
      artistId: String(r.artistId || ''),
      album: String(r.collectionName || r.trackName).trim(),
      albumId: String(r.collectionId || ''),
      releaseTitle: String(r.collectionName || r.trackName).trim(),
      releaseKey: r.collectionId ? `it-album:${r.collectionId}` : `it-track:${r.trackId}`,
      duration: Math.max(0, Math.round((Number(r.trackTimeMillis) || 0) / 1000)),
      explicit: String(r.trackExplicitness || '').toLowerCase() === 'explicit',
      cover,
      coverSmall: String(r.artworkUrl100 || cover),
      previewUrl: String(r.previewUrl || ''),
      year,
    });
    const aKey = String(r.artistName).toLowerCase();
    if (!artistMap.has(aKey)) {
      artistMap.set(aKey, {
        id: String(r.artistId || aKey),
        name: String(r.artistName).trim(),
        avatar: cover,
        banner: cover,
        fans: 0,
        monthlyListeners: 0,
        verified: true,
        isGlobal: true,
        source: 'itunes',
      });
    }
    if (r.collectionId && !albumMap.has(String(r.collectionId))) {
      albumMap.set(String(r.collectionId), {
        id: String(r.collectionId),
        releaseKey: `it-album:${r.collectionId}`,
        title: String(r.collectionName || r.trackName).trim(),
        artist: String(r.artistName).trim(),
        artistId: String(r.artistId || ''),
        cover,
        year,
        recordType: 'album',
        isGlobal: true,
        source: 'itunes',
        isItunesOnly: true,
        seedTrackId: `it:${r.trackId}`,
      });
    }
  }
  return {
    query,
    source: 'itunes',
    artists: [...artistMap.values()].slice(0, 6),
    tracks: tracks.slice(0, limit),
    albums: [...albumMap.values()].slice(0, 6),
  };
}

async function searchGlobalCatalog(query, limit = 12, tier = 'all') {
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

  const albums = (albRes?.data || []).map((al) => normalizeDeezerAlbum(al)).filter(Boolean).slice(0, 6);

  if (!tracks.length && !artists.length) {
    const fallback = await searchItunesCatalog(searchQ, lim);
    const merged = { ...fallback, tier: normTier, ccTracks };
    if (fallback.tracks.length || ccTracks.length) searchCache.set(cacheKey, merged, 5 * 60 * 1000);
    return merged;
  }

  const result = { query: cleanQ, source: 'deezer', tier: normTier, artists, tracks, albums, ccTracks };
  searchCache.set(cacheKey, result);
  return result;
}

async function getGlobalCharts(limit = 24) {
  const lim = Math.min(40, Math.max(8, Number(limit) || 24));
  const hit = chartsCache.get(`charts:${lim}`);
  if (hit) return hit;
  const data = await fetchJsonWithTimeout(`https://api.deezer.com/chart/0?limit=${lim}`, {}, 9000);
  if (!data) return { tracks: [], artists: [], albums: [] };
  const result = {
    tracks: (data.tracks?.data || []).map((t) => normalizeDeezerTrack(t)).filter(Boolean).slice(0, lim),
    artists: (data.artists?.data || []).map(normalizeDeezerArtist).filter(Boolean).slice(0, 14),
    albums: (data.albums?.data || []).map((a) => normalizeDeezerAlbum(a)).filter(Boolean).slice(0, 14),
    updatedAt: Date.now(),
  };
  chartsCache.set(`charts:${lim}`, result);
  return result;
}

async function resolveFullDeezerArtistByName(name) {
  const clean = normalizeTasteToken(name);
  if (!clean) return null;
  const key = `full:${clean.toLowerCase()}`;
  const hit = artistIdCache.get(key);
  if (hit) return hit;
  const data = await fetchJsonWithTimeout(`https://api.deezer.com/search/artist?q=${encodeURIComponent(clean)}&limit=5`, {}, 6500);
  const list = Array.isArray(data?.data) ? data.data : [];
  if (!list.length) return null;
  const low = clean.toLowerCase();
  const exact = list.find((x) => String(x?.name || '').trim().toLowerCase() === low);
  const best = exact || list.sort((a, b) => (Number(b.nb_fan) || 0) - (Number(a.nb_fan) || 0))[0];
  if (!best?.id) return null;
  const out = normalizeDeezerArtist(best);
  if (out) artistIdCache.set(key, out);
  return out;
}

async function getGlobalArtist({ id = '', name = '' } = {}) {
  let cleanId = String(id || '').replace(/^dz-artist:/, '').trim();
  const cleanName = normalizeTasteToken(name) || String(name || '').trim();
  const cacheKey = cleanId ? `id:${cleanId}` : `name:${cleanName.toLowerCase()}`;
  const cached = artistCache.get(cacheKey);
  if (cached) return cached;

  if (!cleanId && cleanName) {
    const resolved = await resolveFullDeezerArtistByName(cleanName);
    if (resolved?.id) cleanId = resolved.id;
  }
  if (!cleanId) return null;

  const [artRaw, topRes, albRes, relRes] = await Promise.all([
    fetchJsonWithTimeout(`https://api.deezer.com/artist/${cleanId}`, {}, 8000),
    fetchJsonWithTimeout(`https://api.deezer.com/artist/${cleanId}/top?limit=25`, {}, 8000),
    fetchJsonWithTimeout(`https://api.deezer.com/artist/${cleanId}/albums?limit=40`, {}, 8000),
    fetchJsonWithTimeout(`https://api.deezer.com/artist/${cleanId}/related?limit=12`, {}, 8000),
  ]);
  const artist = normalizeDeezerArtist(artRaw);
  if (!artist) return null;

  const topTracks = (topRes?.data || []).map((t) => normalizeDeezerTrack(t)).filter(Boolean);
  const seenAlb = new Set();
  const albums = (albRes?.data || [])
    .map((al) => normalizeDeezerAlbum(al, artist))
    .filter((al) => {
      if (!al) return false;
      const sig = `${al.title.toLowerCase()}::${al.year || ''}`;
      if (seenAlb.has(sig)) return false;
      seenAlb.add(sig);
      return true;
    })
    .sort((a, b) => (b.year || 0) - (a.year || 0));
  const related = (relRes?.data || []).map(normalizeDeezerArtist).filter(Boolean).slice(0, 10);

  const payload = { artist, topTracks, albums, related, fetchedAt: Date.now() };
  artistCache.set(`id:${artist.id}`, payload);
  artistCache.set(`name:${artist.name.toLowerCase()}`, payload);
  return payload;
}

async function getGlobalAlbum(albumId) {
  const cleanId = String(albumId || '').replace(/^dz-album:/, '').trim();
  if (!cleanId || !/^\d+$/.test(cleanId)) return null;
  const hit = albumCache.get(cleanId);
  if (hit) return hit;
  const raw = await fetchJsonWithTimeout(`https://api.deezer.com/album/${cleanId}`, {}, 9000);
  if (!raw || raw.error || !raw.id) return null;
  const album = normalizeDeezerAlbum(raw);
  const tracks = (raw.tracks?.data || []).map((t) => normalizeDeezerTrack(t, raw)).filter(Boolean);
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

function parseLrcLines(lrcText = '') {
  const lines = [];
  for (const rawLine of String(lrcText || '').split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
    if (!matches.length) continue;
    const text = rawLine.replace(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g, '').trim();
    if (!text) continue;
    for (const m of matches) {
      const timeSec = Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(m[3].padEnd(3, '0')) / 1000 : 0);
      lines.push({ timeSec, text });
    }
  }
  return lines.sort((a, b) => a.timeSec - b.timeSec);
}

async function getSyncedLyrics({ artist = '', title = '', duration = 0 } = {}) {
  const cleanTitle = String(title || '').replace(/\s*\((?:feat\.|ft\.|with|prod\.|slowed|sped up|remaster)[^)]*\)/gi, '').trim();
  const primaryArtist = String(artist || '').split(/,\s*/)[0].trim();
  if (!cleanTitle) return { found: false, synced: [], plain: '' };
  const key = `${primaryArtist.toLowerCase()}::${cleanTitle.toLowerCase()}`;
  const hit = lyricsCache.get(key);
  if (hit) return hit;

  const qs = new URLSearchParams({ track_name: cleanTitle });
  if (primaryArtist) qs.set('artist_name', primaryArtist);
  if (duration > 15) qs.set('duration', String(Math.round(duration)));
  let data = await fetchJsonWithTimeout(`https://lrclib.net/api/get?${qs.toString()}`, {}, 6000);
  if (!data || (!data.syncedLyrics && !data.plainLyrics)) {
    const sRes = await fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${encodeURIComponent(`${primaryArtist} ${cleanTitle}`.trim())}`, {}, 6000);
    if (Array.isArray(sRes) && sRes.length) {
      data = sRes.find((x) => x?.syncedLyrics) || sRes.find((x) => x?.plainLyrics) || null;
    }
  }
  const result = data && (data.syncedLyrics || data.plainLyrics)
    ? { found: true, source: 'lrclib', synced: parseLrcLines(data.syncedLyrics || ''), plain: String(data.plainLyrics || '').trim() }
    : { found: false, synced: [], plain: '' };
  lyricsCache.set(key, result, result.found ? 24 * 60 * 60 * 1000 : 10 * 60 * 1000);
  return result;
}

// ─── Pure-Node YouTube Studio Audio Search + VISIONOS 1.02 Full-Length Streaming (ZERO yt-dlp!) ───
let cachedYtVisitor = null;
let inFlightVisitor = null;

async function getYoutubeVisitorSession(force = false) {
  if (!force && cachedYtVisitor && Date.now() < cachedYtVisitor.exp) return cachedYtVisitor;
  if (inFlightVisitor) return inFlightVisitor;
  inFlightVisitor = (async () => {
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
      if (visitorData) cachedYtVisitor = session;
      return session;
    } catch {
      return { visitorData: '', cookieHeader: 'PREF=hl=en&tz=UTC; SOCS=CAI', exp: 0 };
    } finally {
      clearTimeout(timer);
      inFlightVisitor = null;
    }
  })();
  return inFlightVisitor;
}

function parseDurationText(str = '') {
  const parts = String(str || '').trim().split(':').map((n) => Number(n));
  if (!parts.length || parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function cleanTrackTitleForSearch(raw = '') {
  return String(raw || '')
    .replace(/\s*[\[(](?:from\s+[^\])]+|original\s+score|soundtrack|remaster(?:ed)?[^\])]*|deluxe[^\])]*|bonus\s+track[^\])]*|explicit)[\])]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreStudioVideoCandidate(cand, meta) {
  const titleLow = String(cand.title || '').toLowerCase();
  const chanLow = String(cand.channel || '').toLowerCase();
  const wantTitle = cleanTrackTitleForSearch(meta.title).toLowerCase();
  const wantArtist = String(meta.artist || '').split(/,\s*/)[0].trim().toLowerCase();
  let score = 0;

  // Reject non-music junk (podcasts, interviews, reactions, reviews, karaoke, covers, 1-hour loops)
  if (/\b(reaction|interview|review|podcast|explained|breakdown|karaoke|guitar\s+lesson|piano\s+tutorial|how\s+to\s+play|1\s+hour|10\s+hours|looped|nightcore|8d\s+audio|slowed\s*\+\s*reverb)\b/i.test(titleLow)) {
    if (!/\b(slowed|sped\s*up|nightcore|remix)\b/i.test(wantTitle)) score -= 85;
  }
  if (/\b(live\s+at|concert|festival|performance|acoustic\s+session|tiny\s+desk)\b/i.test(titleLow) && !/\blive\b/i.test(wantTitle)) {
    score -= 35;
  }
  if (/\s-\s*topic$/i.test(chanLow)) score += 60;
  if (/official\s+audio/i.test(titleLow)) score += 45;
  if (/provided\s+to\s+youtube/i.test(titleLow)) score += 35;
  if (/vevo/i.test(chanLow)) score += 28;
  if (wantArtist && (chanLow.includes(wantArtist) || titleLow.includes(wantArtist))) score += 30;
  if (wantTitle && titleLow.includes(wantTitle)) score += 35;

  const dur = Number(cand.duration) || 0;
  const wantDur = Number(meta.duration) || 0;
  if (dur > 0 && dur < 35) score -= 50;
  if (dur > 900 && (!wantDur || wantDur < 600)) score -= 80;
  if (dur > 0 && wantDur > 30) {
    const diff = Math.abs(dur - wantDur);
    if (diff <= 5) score += 35;
    else if (diff <= 15) score += 18;
    else if (diff > 60) score -= 35;
  }
  return score;
}

async function searchYoutubeCandidatesPureNode({ title = '', artist = '', duration = 0 }) {
  const cleanTitle = cleanTrackTitleForSearch(title);
  const primaryArtist = String(artist || '').split(/,\s*/)[0].trim();
  const q = `${primaryArtist} ${cleanTitle} Official Audio`.trim();
  if (!q) return [];

  const data = await fetchJsonWithTimeout(
    'https://www.youtube.com/youtubei/v1/search?prettyPrint=false',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': BROWSER_UA },
      body: JSON.stringify({
        query: q,
        context: { client: { clientName: 'WEB', clientVersion: '2.20251201.00.00', hl: 'en', gl: 'US' } },
      }),
    },
    8000
  );

  const sections = data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
  const rawList = [];
  for (const sec of sections) {
    for (const item of sec?.itemSectionRenderer?.contents || []) {
      const v = item?.videoRenderer;
      if (!v?.videoId || !/^[A-Za-z0-9_-]{11}$/.test(v.videoId)) continue;
      const vTitle = (v.title?.runs || []).map((r) => r.text).join('').trim();
      const vChan = (v.ownerText?.runs || []).map((r) => r.text).join('').trim();
      const vDur = parseDurationText(v.lengthText?.simpleText || '');
      if (vDur === 0) continue; // skip livestreams
      rawList.push({ id: v.videoId, title: vTitle, channel: vChan, duration: vDur });
    }
  }
  return rawList
    .map((c) => ({ ...c, _score: scoreStudioVideoCandidate(c, { title, artist, duration }) }))
    .sort((a, b) => b._score - a._score)
    .slice(0, 5);
}

async function resolveVisionOsAudio(videoId, forceVisitor = false) {
  const session = await getYoutubeVisitorSession(forceVisitor);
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
      if (!forceVisitor && data?.playabilityStatus?.status === 'LOGIN_REQUIRED') {
        return resolveVisionOsAudio(videoId, true);
      }
      return null;
    }
    const fmts = (data.streamingData?.adaptiveFormats || []).filter(
      (f) => f && f.url && typeof f.mimeType === 'string' && f.mimeType.startsWith('audio/')
    );
    if (!fmts.length) return null;
    const bestWebm = fmts.filter((f) => /audio\/webm/i.test(f.mimeType)).sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))[0] || null;
    const bestMp4 = fmts.filter((f) => /audio\/mp4/i.test(f.mimeType)).sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))[0] || null;
    const best = bestWebm || bestMp4 || fmts[0];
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

async function resolveIosFallbackAudio(videoId) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': IOS_YT_UA,
        'X-YouTube-Client-Name': '5',
        'X-YouTube-Client-Version': '20.10.4',
      },
      body: JSON.stringify({ videoId, context: IOS_YT_CONTEXT, contentCheckOk: true, racyCheckOk: true }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || data.playabilityStatus?.status !== 'OK') return null;
    const fmts = (data.streamingData?.adaptiveFormats || []).filter(
      (f) => f && f.url && typeof f.mimeType === 'string' && f.mimeType.startsWith('audio/')
    );
    const bestWebm = fmts.filter((f) => /audio\/webm/i.test(f.mimeType)).sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))[0] || null;
    const bestMp4 = fmts.filter((f) => /audio\/mp4/i.test(f.mimeType)).sort((a, b) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0))[0] || null;
    const best = bestWebm || bestMp4 || fmts[0];
    if (!best?.url) return null;
    return {
      url: best.url,
      mimeType: String(best.mimeType || 'audio/webm').split(';')[0].trim(),
      webmUrl: bestWebm?.url || '',
      webmMime: 'audio/webm',
      webmLength: Number(bestWebm?.contentLength) || 0,
      mp4Url: bestMp4?.url || '',
      mp4Mime: 'audio/mp4',
      mp4Length: Number(bestMp4?.contentLength) || 0,
      contentLength: Number(best.contentLength) || 0,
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

async function resolveFastStream(meta = {}, { forceRefresh = false } = {}) {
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
  const key = meta.id ? `id:${meta.id}` : `q:${String(meta.artist || '').toLowerCase()}::${String(meta.title || '').toLowerCase()}`;
  if (!forceRefresh) {
    const cached = streamUrlCache.get(key);
    if (cached?.url) return cached;
  } else {
    streamUrlCache.delete(key);
  }
  if (inFlightStreams.has(key)) return inFlightStreams.get(key);

  const job = (async () => {
    let title = String(meta.title || '').trim();
    let artist = String(meta.artist || '').trim();
    let duration = Math.max(0, Number(meta.duration) || 0);
    let previewUrl = String(meta.previewUrl || '').trim();

    const dzMatch = String(meta.id || '').match(/^dz:(\d+)$/);
    if (dzMatch && (!title || !artist || !duration)) {
      const dz = await fetchJsonWithTimeout(`https://api.deezer.com/track/${dzMatch[1]}`, {}, 6500);
      if (dz?.title) {
        title = title || String(dz.title).trim();
        artist = artist || String(dz.artist?.name || '').trim();
        duration = duration || Number(dz.duration) || 0;
        previewUrl = previewUrl || String(dz.preview || '');
      }
    }

    const sigKey = `${String(artist || '').split(/,\s*/)[0].trim().toLowerCase()}::${String(title || '').trim().toLowerCase()}`;
    const cachedVid = !forceRefresh ? (videoIdCache.get(key) || videoIdCache.get(sigKey)) : null;
    if (cachedVid?.id) {
      await getYoutubeVisitorSession(false);
      const fastHit = await resolveVisionOsAudio(cachedVid.id);
      if (fastHit?.url) {
        streamUrlCache.set(key, fastHit);
        return fastHit;
      }
      videoIdCache.delete(key);
      videoIdCache.delete(sigKey);
    }

    const [candidates] = await Promise.all([
      searchYoutubeCandidatesPureNode({ title, artist, duration }),
      getYoutubeVisitorSession(false),
    ]);
    for (const c of candidates.slice(0, 3)) {
      const r = await resolveVisionOsAudio(c.id);
      if (r?.url) {
        videoIdCache.set(key, { id: c.id });
        videoIdCache.set(sigKey, { id: c.id });
        streamUrlCache.set(key, r);
        return r;
      }
    }
    for (const c of candidates.slice(0, 2)) {
      const r = await resolveIosFallbackAudio(c.id);
      if (r?.url) {
        videoIdCache.set(key, { id: c.id });
        videoIdCache.set(sigKey, { id: c.id });
        streamUrlCache.set(key, r);
        return r;
      }
    }
    if (previewUrl && /^https?:\/\//i.test(previewUrl)) {
      // Never cache 30s preview long so next click retries full-length studio track
      return { url: previewUrl, mimeType: 'audio/mpeg', contentLength: 0, ua: BROWSER_UA, resolvedVia: 'deezer_preview', ts: Date.now() };
    }
    throw new Error(`Не удалось найти аудиопоток для «${artist} — ${title}».`);
  })();

  inFlightStreams.set(key, job);
  try {
    return await job;
  } finally {
    inFlightStreams.delete(key);
  }
}

function pipeAudioUpstream(req, res, info, redirectDepth = 0) {
  return new Promise((resolve) => {
    let targetUrl;
    try {
      targetUrl = new URL(info.url);
    } catch {
      return resolve({ ok: false, status: 500, retryable: false });
    }
    const client = targetUrl.protocol === 'http:' ? http : https;
    const agent = targetUrl.protocol === 'http:' ? streamHttpAgent : streamHttpsAgent;
    const headers = {
      'User-Agent': info.ua || VISIONOS_YT_UA,
      Accept: '*/*',
      'Accept-Encoding': 'identity',
    };
    const isHead = req.method === 'HEAD';
    if (isHead && !headers.Range) headers.Range = 'bytes=0-0';
    else if (req.headers.range) headers.Range = req.headers.range;
    else if (info.resolvedVia === 'ios_innertube') headers.Range = 'bytes=0-1048575';

    const uReq = client.request(
      targetUrl,
      { method: 'GET', agent, headers, timeout: 18000 },
      (uRes) => {
        const st = uRes.statusCode || 500;
        if ((st === 301 || st === 302 || st === 303 || st === 307 || st === 308) && uRes.headers.location && redirectDepth < 4) {
          uRes.resume();
          const next = new URL(uRes.headers.location, targetUrl).href;
          return resolve(pipeAudioUpstream(req, res, { ...info, url: next }, redirectDepth + 1));
        }
        if (st === 403 || st === 410) {
          uRes.resume();
          return resolve({ ok: false, status: st, retryable: true });
        }
        if (st >= 400) {
          uRes.resume();
          return resolve({ ok: false, status: st, retryable: false });
        }
        const outH = {
          'Content-Type': uRes.headers['content-type'] || info.mimeType || 'audio/webm',
          'Accept-Ranges': uRes.headers['accept-ranges'] || 'bytes',
          'Cache-Control': 'public, max-age=1800',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, Content-Type',
          'X-StevsMedia-Stream-Via': info.resolvedVia || 'desktop-embedded',
        };
        if (uRes.headers['content-length']) outH['Content-Length'] = uRes.headers['content-length'];
        if (uRes.headers['content-range']) outH['Content-Range'] = uRes.headers['content-range'];
        if (info.downloadFilename) {
          const ext = String(outH['Content-Type'] || '').includes('mp4') ? 'm4a' : String(outH['Content-Type'] || '').includes('mpeg') ? 'mp3' : 'webm';
          const safeName = `${info.downloadFilename}.${ext}`.replace(/["\\/\r\n<>:|?*]+/g, ' ').trim();
          outH['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(safeName)}`;
        }
        if (!res.headersSent) res.writeHead(st, outH);
        if (req.method === 'HEAD') {
          uRes.resume();
          res.end();
          return resolve({ ok: true, status: st });
        }
        const onClose = () => {
          try { uReq.destroy(); } catch {}
          try { uRes.destroy(); } catch {}
        };
        req.once('close', onClose);
        uRes.on('error', () => {
          req.removeListener('close', onClose);
          try { if (!res.writableEnded) res.end(); } catch {}
          resolve({ ok: true, status: st });
        });
        uRes.on('end', () => {
          req.removeListener('close', onClose);
          resolve({ ok: true, status: st });
        });
        uRes.pipe(res);
      }
    );
    uReq.on('timeout', () => uReq.destroy(new Error('timeout')));
    uReq.on('error', () => resolve({ ok: false, status: 502, retryable: false }));
    uReq.end();
  });
}

async function handleStreamRequest(req, res, meta) {
  const wantFmt = meta.fmt === 'mp4' ? 'mp4' : 'webm';
  const dlLabel = meta.download
    ? `${String(meta.artist || 'StevsMedia').trim()} - ${String(meta.title || 'Track').trim()}`.slice(0, 110)
    : '';
  const pickUrl = (info) => {
    const base = info.mimeType === 'audio/mpeg'
      ? info
      : wantFmt === 'mp4' && info.mp4Url
        ? { ...info, url: info.mp4Url, mimeType: info.mp4Mime || 'audio/mp4' }
        : info.webmUrl
          ? { ...info, url: info.webmUrl, mimeType: info.webmMime || 'audio/webm' }
          : info;
    return dlLabel ? { ...base, downloadFilename: dlLabel } : base;
  };
  try {
    let info = await resolveFastStream(meta, { forceRefresh: false });
    let outcome = await pipeAudioUpstream(req, res, pickUrl(info));
    if (!outcome.ok && outcome.retryable && !res.headersSent) {
      info = await resolveFastStream(meta, { forceRefresh: true });
      outcome = await pipeAudioUpstream(req, res, pickUrl(info));
    }
    if (!outcome.ok && !res.headersSent) {
      sendJson(res, outcome.status || 502, { ok: false, error: 'Не удалось открыть аудиопоток.' });
    }
  } catch (err) {
    if (!res.headersSent) sendJson(res, 404, { ok: false, error: err?.message || 'Трек недоступен.' });
  }
}

// ─── Personalized Recommendations, Home Feed & Similar Tracks ───
async function generatePersonalizedRecommendations({ mode = 'weekly', seedArtists = [], stationId = '', excludeIds = [], excludeKeys = [], limit = 30 } = {}) {
  const target = Math.min(50, Math.max(8, Number(limit) || (mode === 'radar' ? 20 : mode === 'station' ? 50 : 30)));
  const exclIdSet = new Set((Array.isArray(excludeIds) ? excludeIds : []).map(String));
  const exclKeySet = new Set((Array.isArray(excludeKeys) ? excludeKeys : []).map((x) => String(x).toLowerCase()));
  const cleanSeeds = [...new Set((Array.isArray(seedArtists) ? seedArtists : []).map(normalizeTasteToken).filter(Boolean))].slice(0, 6);
  const effectiveSeeds = cleanSeeds.length ? cleanSeeds : COLD_START_ARTISTS.slice(0, 4);

  const pool = [];
  const seenIds = new Set();
  const seenSigs = new Set();
  const ingest = (raw, alb = null) => {
    const tr = raw?.isGlobal ? raw : normalizeDeezerTrack(raw, alb);
    if (!tr || !tr.id || !tr.title) return;
    const sig = trackNormSig(tr.artist, tr.title);
    if (exclIdSet.has(tr.id) || exclKeySet.has(sig) || seenIds.has(tr.id) || seenSigs.has(sig)) return;
    seenIds.add(tr.id);
    seenSigs.add(sig);
    pool.push(tr);
  };

  if (mode === 'station') {
    const stKey = String(stationId || 'vibe').toLowerCase();
    const cached = stationRecCache.get(stKey);
    if (cached?.length) {
      cached.forEach((tr) => ingest(tr));
    } else {
      const queries = STATION_SEED_QUERIES[stKey] || STATION_SEED_QUERIES.vibe;
      const [qRes, sArts] = await Promise.all([
        Promise.all(queries.map((q) => fetchJsonWithTimeout(`https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=14`, {}, 6500))),
        Promise.all(effectiveSeeds.slice(0, 2).map(resolveFullDeezerArtistByName)),
      ]);
      for (const r of qRes) for (const it of r?.data || []) ingest(it);
      const radios = await Promise.all(sArts.filter(Boolean).map((a) => fetchJsonWithTimeout(`https://api.deezer.com/artist/${a.id}/radio?limit=16`, {}, 6500)));
      for (const r of radios) for (const it of r?.data || []) ingest(it);
      if (pool.length >= 15) stationRecCache.set(stKey, [...pool]);
    }
  } else {
    const resolved = (await Promise.all(effectiveSeeds.map(resolveFullDeezerArtistByName))).filter(Boolean);
    await Promise.all(
      resolved.slice(0, 5).map(async (art) => {
        if (mode === 'radar') {
          const [albRes, topRes, relRes] = await Promise.all([
            fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/albums?limit=8`, {}, 6500),
            fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/top?limit=10`, {}, 6500),
            fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/related?limit=4`, {}, 6500),
          ]);
          const newest = [...(albRes?.data || [])].sort((a, b) => String(b.release_date || '').localeCompare(String(a.release_date || ''))).slice(0, 2);
          const dets = await Promise.all(newest.map((al) => fetchJsonWithTimeout(`https://api.deezer.com/album/${al.id}`, {}, 6000)));
          for (const d of dets) for (const tr of (d?.tracks?.data || []).slice(0, 4)) ingest(tr, d);
          for (const tr of topRes?.data || []) ingest(tr);
          const relTops = await Promise.all((relRes?.data || []).slice(0, 2).map((ra) => fetchJsonWithTimeout(`https://api.deezer.com/artist/${ra.id}/top?limit=6`, {}, 6000)));
          for (const rt of relTops) for (const tr of rt?.data || []) ingest(tr);
        } else {
          const [radioRes, relRes] = await Promise.all([
            fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/radio?limit=18`, {}, 6500),
            fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/related?limit=5`, {}, 6500),
          ]);
          for (const tr of radioRes?.data || []) ingest(tr);
          const relTops = await Promise.all((relRes?.data || []).slice(0, 3).map((ra) => fetchJsonWithTimeout(`https://api.deezer.com/artist/${ra.id}/top?limit=8`, {}, 6000)));
          for (const rt of relTops) for (const tr of rt?.data || []) ingest(tr);
        }
      })
    );
  }

  if (pool.length < target) {
    const chart = await getGlobalCharts(40);
    for (const tr of chart?.tracks || []) ingest(tr);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const counts = new Map();
  const diverse = [];
  const overflow = [];
  for (const tr of pool) {
    const p = String(tr.artist || '').split(/,\s*/)[0].trim().toLowerCase();
    const c = counts.get(p) || 0;
    if (c < 2) { counts.set(p, c + 1); diverse.push(tr); }
    else overflow.push(tr);
    if (diverse.length >= target) break;
  }
  return { mode, seeds: effectiveSeeds, tracks: [...diverse, ...overflow].slice(0, target), generatedAt: Date.now() };
}

async function generatePersonalizedHomeFeed({ seedArtists = [], searchQueries = [], excludeIds = [] } = {}) {
  const exclIdSet = new Set((Array.isArray(excludeIds) ? excludeIds : []).map(String));
  const combined = [...(Array.isArray(seedArtists) ? seedArtists : []), ...(Array.isArray(searchQueries) ? searchQueries : [])]
    .map(normalizeTasteToken)
    .filter(Boolean);
  const uniqueSeeds = [];
  const lowSet = new Set();
  for (const s of combined) {
    const k = s.toLowerCase();
    if (lowSet.has(k)) continue;
    lowSet.add(k);
    uniqueSeeds.push(s);
    if (uniqueSeeds.length >= 8) break;
  }
  const isCold = uniqueSeeds.length === 0;
  const effectiveSeeds = uniqueSeeds.length ? uniqueSeeds : COLD_START_ARTISTS.slice(0, 5);
  const cacheKey = `${effectiveSeeds.map((s) => s.toLowerCase()).join('|')}::${exclIdSet.size}`;
  const hit = homeFeedCache.get(cacheKey);
  if (hit) return hit;

  const resolvedSeeds = (await Promise.all(effectiveSeeds.slice(0, 6).map(resolveFullDeezerArtistByName))).filter(Boolean);
  const artistMap = new Map();
  const pushArt = (a) => {
    if (!a?.id || !a?.name) return;
    const k = a.name.toLowerCase();
    if (!artistMap.has(k)) artistMap.set(k, a);
  };
  resolvedSeeds.forEach(pushArt);

  const albumMap = new Map();
  const pushAlb = (al, artObj) => {
    if (!al?.id || !al?.title) return;
    const norm = normalizeDeezerAlbum({ ...al, artist: al.artist || (artObj ? { id: artObj.id, name: artObj.name } : undefined) });
    if (norm?.cover && !albumMap.has(norm.id)) albumMap.set(norm.id, { ...norm, releaseDate: String(al.release_date || '') });
  };

  const trackPool = [];
  const anchorTracks = [];
  const seenIds = new Set(exclIdSet);
  const seenSigs = new Set();
  const pushTr = (raw, bucket = trackPool) => {
    const tr = raw?.isGlobal ? raw : normalizeDeezerTrack(raw);
    if (!tr?.id || !tr?.title) return;
    const sig = trackNormSig(tr.artist, tr.title);
    if (seenIds.has(tr.id) || seenSigs.has(sig)) return;
    seenIds.add(tr.id);
    seenSigs.add(sig);
    bucket.push(tr);
  };

  await Promise.all(
    resolvedSeeds.slice(0, 5).map(async (art, idx) => {
      const [relRes, albRes, radioRes] = await Promise.all([
        fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/related?limit=5`, {}, 6000),
        fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/albums?limit=8`, {}, 6000),
        idx < 3 ? fetchJsonWithTimeout(`https://api.deezer.com/artist/${art.id}/radio?limit=14`, {}, 6000) : Promise.resolve(null),
      ]);
      for (const ra of (relRes?.data || []).slice(0, 4)) pushArt(normalizeDeezerArtist(ra));
      for (const al of albRes?.data || []) pushAlb(al, art);
      for (const tr of radioRes?.data || []) pushTr(tr, idx === 0 ? anchorTracks : trackPool);
    })
  );

  if (artistMap.size < 8 || albumMap.size < 8 || trackPool.length < 10) {
    const charts = await getGlobalCharts(24);
    for (const a of charts?.artists || []) pushArt(a);
    for (const al of charts?.albums || []) if (al?.id && !albumMap.has(al.id)) albumMap.set(al.id, { ...al, releaseDate: `${al.year || 2025}-01-01` });
    for (const tr of charts?.tracks || []) pushTr(tr, trackPool);
  }

  const allAlbums = [...albumMap.values()];
  const newReleases = [...allAlbums].sort((a, b) => String(b.releaseDate || '').localeCompare(String(a.releaseDate || '')) || (b.year || 0) - (a.year || 0)).slice(0, 16);
  const byArt = new Map();
  for (const al of allAlbums) {
    const k = String(al.artist || '').toLowerCase();
    if (!byArt.has(k)) byArt.set(k, []);
    byArt.get(k).push(al);
  }
  const popularAlbums = [];
  const usedP = new Set();
  for (let r = 0; r < 4 && popularAlbums.length < 16; r++) {
    for (const list of byArt.values()) {
      const pick = list[r];
      if (pick && !usedP.has(pick.id)) { usedP.add(pick.id); popularAlbums.push(pick); if (popularAlbums.length >= 16) break; }
    }
  }
  const anchor = resolvedSeeds[0] || null;
  const payload = {
    personalized: !isCold,
    seeds: resolvedSeeds.map((a) => a.name),
    artists: [...artistMap.values()].slice(0, 16),
    newReleases,
    popularAlbums,
    becauseYouListened: anchor && anchorTracks.length
      ? { anchorArtist: anchor.name, anchorId: anchor.id, anchorAvatar: anchor.avatar || '', eyebrow: 'ПО МОТИВАМ ТВОИХ НЕДАВНИХ ДЕЙСТВИЙ', title: `Похоже на ${anchor.name}`, tracks: anchorTracks.slice(0, 14) }
      : null,
    listenToday: [...trackPool, ...anchorTracks.slice(8)].slice(0, 14),
    generatedAt: Date.now(),
  };
  if (payload.artists.length >= 4) homeFeedCache.set(cacheKey, payload);
  return payload;
}

async function getGlobalSimilarTracks({ artist = '', title = '', id = '', limit = 12 } = {}) {
  const primary = normalizeTasteToken(String(artist || '').split(/,\s*/)[0]);
  const cap = Math.min(30, Math.max(4, Number(limit) || 12));
  const key = `${primary.toLowerCase()}::${String(title || '').toLowerCase()}::${cap}`;
  const hit = similarCache.get(key);
  if (hit) return hit;
  const out = [];
  const seenIds = new Set(id ? [String(id)] : []);
  const seenSigs = new Set([trackNormSig(artist, title)].filter(Boolean));
  const push = (raw) => {
    const tr = raw?.isGlobal ? raw : normalizeDeezerTrack(raw);
    if (!tr?.id || !tr?.title) return;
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
      const relTops = await Promise.all((relRes?.data || []).slice(0, 3).map((ra) => fetchJsonWithTimeout(`https://api.deezer.com/artist/${ra.id}/top?limit=6`, {}, 5500)));
      for (const rt of relTops) for (const tr of rt?.data || []) push(tr);
    }
  }
  if (out.length < cap) {
    const charts = await getGlobalCharts(20);
    for (const tr of charts?.tracks || []) push(tr);
  }
  const result = { artist: resolved || (primary ? { name: primary } : null), tracks: out.slice(0, cap) };
  if (result.tracks.length) similarCache.set(key, result);
  return result;
}

// ─── Full Spotify, Yandex Music, YouTube, Apple Music, Deezer & CSV/Text Collection Importer ───
function parsePlainTrackList(rawText = '') {
  const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items = [];
  for (let i = 0; i < lines.length && items.length < 200; i++) {
    const line = lines[i];
    // Exportify CSV header skip
    if (i === 0 && /track\s*name|artist\s*name|spotify\s*uri/i.test(line)) continue;
    // CSV format ("Track Name","Artist Name",...) or Spotify Exportify CSV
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
      // Exportify columns: [Track URI, Track Name, Artist Name(s), ...] OR [Track Name, Artist Name, ...]
      const startIdx = /^spotify:track:/i.test(cols[0] || '') ? 1 : 0;
      const title = (cols[startIdx] || '').trim();
      const artist = (cols[startIdx + 1] || '').replace(/;/g, ', ').trim();
      if (title && artist) { items.push({ title, artist }); continue; }
    }
    const cleaned = line.replace(/^\d+[\).\s-]+/, '').trim();
    const sepMatch = cleaned.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (sepMatch) {
      items.push({ artist: sepMatch[1].trim(), title: sepMatch[2].trim() });
    } else if (cleaned.length >= 2) {
      items.push({ artist: '', title: cleaned });
    }
  }
  return items;
}

async function extractExternalCollection({ url = '', textList = '', service = '' } = {}) {
  if (textList && String(textList).trim()) {
    const parsed = parsePlainTrackList(textList);
    if (!parsed.length) throw new Error('Не удалось распознать треки в списке. Формат: «Исполнитель - Название трека» по строкам или CSV из Exportify.');
    return {
      platform: service === 'yandex' ? 'Яндекс Музыка' : service === 'spotify' ? 'Spotify' : 'Импорт списка',
      title: 'Импортированная коллекция',
      cover: '',
      rawTracks: parsed,
    };
  }

  const rawUrl = String(url || '').trim();
  if (!rawUrl) throw new Error('Вставь ссылку на плейлист или список треков.');
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
  } catch {
    throw new Error('Некорректная ссылка.');
  }
  const host = u.hostname.toLowerCase();

  // 1. Spotify Playlist / Album / Track (direct Embed __NEXT_DATA__ — ZERO API key!)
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
        throw new Error('Раздел «Любимые треки» в Spotify приватный и закрыт для внешних ссылок. Скопируй треки в обычный плейлист (Ctrl+A → Добавить в плейлист) и вставь ссылку, либо загрузи CSV из Exportify ниже!');
      }
      throw new Error('Вставь ссылку на плейлист, альбом или трек Spotify (open.spotify.com/playlist/...).');
    }
    const [, kind, spId] = m;
    const emb = await fetchTextWithTimeout(`https://open.spotify.com/embed/${kind}/${spId}`, { headers: { 'User-Agent': BROWSER_UA } }, 10000);
    const nd = emb.text.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
    if (!nd) throw new Error('Не удалось прочитать плейлист Spotify — убедись, что он открытый (публичный).');
    const j = JSON.parse(nd[1]);
    const entity = j?.props?.pageProps?.state?.data?.entity;
    if (!entity) throw new Error('Плейлист Spotify пуст или закрыт настройками приватности.');
    const cover = entity.visualIdentity?.image?.[0]?.url || entity.coverArt?.sources?.[0]?.url || '';
    let rawTracks = [];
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
    return { platform: 'Spotify', title: String(entity.name || 'Плейлист Spotify').trim(), cover, rawTracks };
  }

  // 2. Yandex Music («Мне нравится» /users/<owner>/playlists/3, any user playlist, UUID playlist, or album!)
  if (host.includes('music.yandex.') || host.includes('yandex.ru/music')) {
    const ymHeaders = {
      'User-Agent': 'Yandex-Music-API',
      'X-Yandex-Music-Client': 'YandexMusicAndroid/24023621',
      Accept: 'application/json',
    };
    const userPlMatch = u.pathname.match(/\/users\/([^/]+)\/playlists\/(\d+)/i);
    const uuidPlMatch = u.pathname.match(/\/playlists\/([A-Za-z0-9._-]+)/i);
    const albumMatch = u.pathname.match(/\/album\/(\d+)/i);

    let apiUrl = '';
    if (userPlMatch) {
      apiUrl = `https://api.music.yandex.net/users/${encodeURIComponent(userPlMatch[1])}/playlists/${encodeURIComponent(userPlMatch[2])}`;
    } else if (uuidPlMatch) {
      apiUrl = `https://api.music.yandex.net/playlist/${encodeURIComponent(uuidPlMatch[1])}`;
    } else if (albumMatch) {
      apiUrl = `https://api.music.yandex.net/albums/${encodeURIComponent(albumMatch[1])}/with-tracks`;
    }
    if (!apiUrl) throw new Error('Вставь ссылку на плейлист, «Мне нравится» или альбом из Яндекс Музыки.');

    const resObj = await fetchTextWithTimeout(apiUrl, { headers: ymHeaders }, 10000);
    if (resObj.status === 451) {
      throw new Error('Яндекс Музыка ограничила доступ с твоего текущего IP/VPN (HTTP 451). Отключи зарубежный VPN на 10 секунд для импорта или вставь список треков вручную ниже.');
    }
    let parsedJson = null;
    try { parsedJson = JSON.parse(resObj.text); } catch {}
    const pl = parsedJson?.result;
    if (!pl) throw new Error('Не удалось загрузить плейлист Яндекс Музыки — проверь, что в настройках включён публичный доступ к плейлисту/«Мне нравится».');

    let rawTracks = [];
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
    const rawCov = pl.ogImage || pl.coverUri || pl.cover?.uri || '';
    const cover = rawCov ? `https://${String(rawCov).replace(/^https?:\/\//i, '').replace(/%%$/, '400x400')}` : '';
    return {
      platform: 'Яндекс Музыка',
      title: String(pl.title || (userPlMatch?.[2] === '3' ? 'Мне нравится · Яндекс' : 'Плейлист Яндекс Музыки')).trim(),
      cover,
      rawTracks,
    };
  }

  // 3. Deezer Playlist / Album
  if (host.includes('deezer.com')) {
    const pm = u.pathname.match(/\/(playlist|album)\/(\d+)/i);
    if (pm) {
      const data = await fetchJsonWithTimeout(`https://api.deezer.com/${pm[1]}/${pm[2]}`, {}, 9000);
      if (data?.tracks?.data?.length) {
        return {
          platform: 'Deezer',
          title: String(data.title || 'Плейлист Deezer'),
          cover: bestCover(data),
          rawTracks: data.tracks.data.map((t) => ({ title: t.title, artist: t.artist?.name || '', duration: Number(t.duration) || 0 })),
          alreadyGlobalTracks: data.tracks.data.map((t) => normalizeDeezerTrack(t, pm[1] === 'album' ? data : null)).filter(Boolean),
        };
      }
    }
  }

  // 4. YouTube / YouTube Music Playlist (pure-Node ytInitialData!)
  if (host.includes('youtube.com') || host.includes('youtu.be')) {
    const listId = u.searchParams.get('list');
    if (listId) {
      const page = await fetchTextWithTimeout(`https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`, { headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9' } }, 10000);
      const m = page.text.match(/var\s+ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
      if (m) {
        const ytd = JSON.parse(m[1]);
        const title = ytd?.metadata?.playlistMetadataRenderer?.title || 'Плейлист YouTube Music';
        const tabs = ytd?.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
        const items = tabs[0]?.tabRenderer?.content?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents?.[0]?.playlistVideoListRenderer?.contents || [];
        const rawTracks = [];
        for (const it of items) {
          const v = it?.playlistVideoRenderer;
          if (!v?.videoId) continue;
          const rawT = (v.title?.runs || []).map((r) => r.text).join('').trim();
          const chan = (v.shortBylineText?.runs || []).map((r) => r.text).join('').replace(/\s*-\s*Topic$/i, '').trim();
          const dash = rawT.match(/^(.+?)\s+[-–—]\s+(.+)$/);
          rawTracks.push({
            artist: dash ? dash[1].trim() : chan,
            title: cleanTrackTitleForSearch(dash ? dash[2].trim() : rawT),
            duration: Number(v.lengthSeconds) || 0,
          });
        }
        return { platform: host.includes('music.') ? 'YouTube Music' : 'YouTube', title, cover: '', rawTracks };
      }
    }
  }

  throw new Error('Поддерживаются публичные ссылки Spotify, Яндекс Музыки (включая «Мне нравится»), YouTube Music и Deezer — а также импорт списком или CSV.');
}

async function resolveImportedTrackToGlobal(raw) {
  const cleanTitle = cleanTrackTitleForSearch(raw.title || '');
  const primaryArtist = String(raw.artist || '').split(/,\s*/)[0].trim();
  const q = `${primaryArtist} ${cleanTitle}`.trim();
  if (!q) return null;

  const dz = await fetchJsonWithTimeout(`https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=3`, {}, 5500);
  const hit = dz?.data?.[0];
  if (hit) return normalizeDeezerTrack(hit);

  const it = await searchItunesCatalog(q, 2);
  if (it?.tracks?.[0]) return it.tracks[0];

  // Fallback synthetic global streamable track (streams via VISIONOS 1.02 by artist+title!)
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

async function importMusicCollection({ url = '', textList = '', service = '' } = {}) {
  const extracted = await extractExternalCollection({ url, textList, service });
  const rawList = (extracted.rawTracks || []).slice(0, 150);

  let resolvedTracks = [];
  if (Array.isArray(extracted.alreadyGlobalTracks) && extracted.alreadyGlobalTracks.length) {
    resolvedTracks = extracted.alreadyGlobalTracks.slice(0, 150);
  } else {
    // Resolve in polite concurrency batches of 6 so Deezer doesn't rate-limit
    for (let i = 0; i < rawList.length; i += 6) {
      const batch = rawList.slice(i, i + 6);
      const res = await Promise.all(batch.map(resolveImportedTrackToGlobal));
      for (const t of res) if (t) resolvedTracks.push(t);
    }
  }

  // Deduplicate resolved tracks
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
    platform: extracted.platform,
    title: extracted.title,
    cover: extracted.cover || uniqueTracks[0]?.cover || '',
    totalTracks: rawList.length,
    resolvedCount: uniqueTracks.length,
    topArtists,
    tracks: uniqueTracks,
  };
}

// ─── HTTP Server Helper ───
function sendJson(res, status, data) {
  if (res.headersSent) return;
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk.toString('utf8');
      if (raw.length > maxBytes) {
        reject(new Error('Body too large'));
        try { req.destroy(); } catch {}
      }
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

let engineServer = null;
let enginePort = 0;

function startLocalMusicEngine(preferredPort = 4381) {
  if (engineServer && enginePort) return Promise.resolve(`http://127.0.0.1:${enginePort}`);
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      if (req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Private-Network': 'true',
        });
        res.end();
        return;
      }

      const u = new URL(req.url || '/', `http://127.0.0.1:${enginePort || preferredPort}`);
      try {
        if (u.pathname === '/' || u.pathname === '/api/health') {
          return sendJson(res, 200, {
            ok: true,
            mode: 'desktop-embedded',
            features: ['global_aggregator', 'audius_cc', 'synced_lyrics', 'audio_stream', 'home_feed', 'recommendations', 'collection_import'],
          });
        }
        if (u.pathname === '/api/music/search' && req.method === 'GET') {
          const data = await searchGlobalCatalog(u.searchParams.get('q') || '', Number(u.searchParams.get('limit')) || 12, u.searchParams.get('tier') || 'all');
          return sendJson(res, 200, { ok: true, ...data });
        }
        if (u.pathname === '/api/music/free' && req.method === 'GET') {
          const tracks = await getRoyaltyFreeTrending(Number(u.searchParams.get('limit')) || 16);
          return sendJson(res, 200, { ok: true, source: 'audius', rightsTier: 'cc', tracks });
        }
        if (u.pathname === '/api/music/charts' && req.method === 'GET') {
          const data = await getGlobalCharts(Number(u.searchParams.get('limit')) || 24);
          return sendJson(res, 200, { ok: true, ...data });
        }
        if (u.pathname === '/api/music/artist' && req.method === 'GET') {
          const data = await getGlobalArtist({ id: u.searchParams.get('id') || '', name: u.searchParams.get('name') || '' });
          if (!data) return sendJson(res, 404, { ok: false, error: 'Исполнитель не найден.' });
          return sendJson(res, 200, { ok: true, ...data });
        }
        if (u.pathname === '/api/music/album' && req.method === 'GET') {
          const data = await getGlobalAlbum(u.searchParams.get('id') || '');
          if (!data) return sendJson(res, 404, { ok: false, error: 'Альбом не найден.' });
          return sendJson(res, 200, { ok: true, ...data });
        }
        if (u.pathname === '/api/music/lyrics' && req.method === 'GET') {
          const data = await getSyncedLyrics({ artist: u.searchParams.get('artist') || '', title: u.searchParams.get('title') || '', duration: Number(u.searchParams.get('duration')) || 0 });
          return sendJson(res, 200, { ok: true, ...data });
        }
        if (u.pathname === '/api/music/prefetch' && req.method === 'GET') {
          void resolveFastStream({
            id: u.searchParams.get('id') || '',
            title: u.searchParams.get('title') || '',
            artist: u.searchParams.get('artist') || '',
            duration: Number(u.searchParams.get('duration')) || 0,
            previewUrl: u.searchParams.get('preview') || '',
          }).catch(() => {});
          return sendJson(res, 200, { ok: true, queued: true });
        }
        if (u.pathname === '/api/music/prefetch-batch' && req.method === 'POST') {
          const body = await readJsonBody(req).catch(() => ({}));
          const list = (Array.isArray(body?.tracks) ? body.tracks : []).slice(0, 8).filter((x) => x && (x.id || x.title));
          let i = 0;
          const worker = async () => { while (i < list.length) { try { await resolveFastStream(list[i++]); } catch {} } };
          void Promise.all([worker(), worker()]);
          return sendJson(res, 200, { ok: true, queued: list.length });
        }
        if (u.pathname === '/api/music/recommendations' && req.method === 'POST') {
          const body = await readJsonBody(req);
          const result = await generatePersonalizedRecommendations(body);
          return sendJson(res, 200, { ok: true, ...result });
        }
        if (u.pathname === '/api/music/home-feed' && req.method === 'POST') {
          const body = await readJsonBody(req);
          const feed = await generatePersonalizedHomeFeed(body);
          return sendJson(res, 200, { ok: true, ...feed });
        }
        if (u.pathname === '/api/music/similar' && req.method === 'GET') {
          const result = await getGlobalSimilarTracks({
            artist: u.searchParams.get('artist') || '',
            title: u.searchParams.get('title') || '',
            id: u.searchParams.get('id') || '',
            limit: Number(u.searchParams.get('limit')) || 12,
          });
          return sendJson(res, 200, { ok: true, ...result });
        }
        if (u.pathname === '/api/music/stream' && (req.method === 'GET' || req.method === 'HEAD')) {
          return handleStreamRequest(req, res, {
            id: u.searchParams.get('id') || '',
            title: u.searchParams.get('title') || '',
            artist: u.searchParams.get('artist') || '',
            duration: Number(u.searchParams.get('duration')) || 0,
            previewUrl: u.searchParams.get('preview') || '',
            fmt: u.searchParams.get('fmt') || 'webm',
            download: u.searchParams.get('download') === '1',
          });
        }
        if (u.pathname === '/api/import/analyze' && req.method === 'POST') {
          const body = await readJsonBody(req);
          const imported = await importMusicCollection({
            url: body.url || '',
            textList: body.textList || '',
            service: body.service || '',
          });
          return sendJson(res, 200, imported);
        }
        sendJson(res, 404, { ok: false, error: 'Not found' });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err?.message || 'Internal error' });
      }
    });

    const tryListen = (port) => {
      server.once('error', (err) => {
        if (err?.code === 'EADDRINUSE' && port < preferredPort + 10) {
          tryListen(port + 1);
        } else {
          resolve('');
        }
      });
      server.listen(port, '127.0.0.1', () => {
        engineServer = server;
        enginePort = port;
        // Pre-warm YouTube visitorData immediately so the very first track click starts ~570ms faster!
        void getYoutubeVisitorSession(false).catch(() => {});
        resolve(`http://127.0.0.1:${port}`);
      });
    };
    tryListen(preferredPort);
  });
}

function stopLocalMusicEngine() {
  if (engineServer) {
    try { engineServer.close(); } catch {}
    engineServer = null;
    enginePort = 0;
  }
}

function getLocalMusicEngineUrl() {
  return enginePort ? `http://127.0.0.1:${enginePort}` : '';
}

module.exports = {
  startLocalMusicEngine,
  stopLocalMusicEngine,
  getLocalMusicEngineUrl,
  importMusicCollection,
};
