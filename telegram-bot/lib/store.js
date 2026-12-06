import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './env.js';

const DB_PATH = path.join(config.dataDir, 'db.json');
const AUDIO_STORE_DIR = path.join(config.dataDir, 'audio');
const MAX_AUDIO_STORE_BYTES = 350 * 1024 * 1024; // 350 MB LRU cap for playable Telegram downloads

fs.mkdirSync(AUDIO_STORE_DIR, { recursive: true });

const defaultDb = () => ({
  users: {},
  fileCache: {},
  callbacks: {},
  linkCodes: {},
});

let db = loadDb();
let saveTimer = null;

function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
      return {
        users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
        fileCache: parsed.fileCache && typeof parsed.fileCache === 'object' ? parsed.fileCache : {},
        callbacks: parsed.callbacks && typeof parsed.callbacks === 'object' ? parsed.callbacks : {},
        linkCodes: parsed.linkCodes && typeof parsed.linkCodes === 'object' ? parsed.linkCodes : {},
      };
    }
  } catch (err) {
    console.warn('[store] Failed to read db.json, starting fresh:', err.message);
  }
  return defaultDb();
}

export function flushDbNow() {
  try {
    pruneOldCallbacks();
    pruneExpiredLinkCodes();
    const tmp = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmp, DB_PATH);
  } catch (err) {
    console.error('[store] Failed to save db.json:', err.message);
  }
}

export function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushDbNow();
  }, 400);
}

function pruneOldCallbacks() {
  const entries = Object.entries(db.callbacks);
  if (entries.length <= 2500) return;
  entries.sort((a, b) => (b[1]?.ts || 0) - (a[1]?.ts || 0));
  db.callbacks = Object.fromEntries(entries.slice(0, 1800));
}

function pruneExpiredLinkCodes() {
  const now = Date.now();
  for (const [code, rec] of Object.entries(db.linkCodes || {})) {
    if (!rec || Number(rec.expiresAt || 0) < now) delete db.linkCodes[code];
  }
}

export function getUser(tgId, tgUser = null) {
  const key = String(tgId);
  if (!db.users[key]) {
    db.users[key] = {
      id: key,
      firstName: tgUser?.first_name || '',
      username: tgUser?.username || '',
      createdAt: Date.now(),
      accentColor: '#e4e4e7',
      cloud: null, // { email, userId, accessToken, refreshToken, expiresAt }
      cloudFavorites: [],
      cloudPlaylists: [],
      followedArtists: [],
      playlists: [], // bot playlists: [{ id, name, createdAt, tracks: [...] }]
      telegramDownloads: [], // auto-playlist «Скачанное в Telegram»
      downloads: [], // full history for Year Recap
      pending: null,
    };
    scheduleSave();
  } else {
    const u = db.users[key];
    if (!Array.isArray(u.telegramDownloads)) u.telegramDownloads = [];
    if (!Array.isArray(u.followedArtists)) u.followedArtists = [];
    if (!u.accentColor) u.accentColor = '#e4e4e7';
    if (tgUser) {
      if (tgUser.first_name) u.firstName = tgUser.first_name;
      if (tgUser.username) u.username = tgUser.username;
    }
  }
  return db.users[key];
}

export function setPending(tgId, pending) {
  const user = getUser(tgId);
  user.pending = pending || null;
  scheduleSave();
}

export function setUserAccentColor(tgId, hex) {
  if (!/^#[0-9a-f]{6}$/i.test(String(hex || ''))) return;
  const user = getUser(tgId);
  user.accentColor = String(hex).toLowerCase();
  scheduleSave();
}

export function findUserByCloudUserId(cloudUserId) {
  const target = String(cloudUserId || '').trim();
  if (!target) return null;
  for (const user of Object.values(db.users || {})) {
    if (user?.cloud?.userId && String(user.cloud.userId) === target) {
      return user;
    }
  }
  return null;
}

// Persist an MP3 copy in data/audio/ with LRU pruning so Mini App & Desktop can stream it!
export function storePlayableAudioCopy(sourceKey, mp3Path) {
  if (!sourceKey || !mp3Path || !fs.existsSync(mp3Path)) return '';
  try {
    const safeId = crypto.createHash('sha1').update(String(sourceKey)).digest('hex').slice(0, 16);
    const dest = path.join(AUDIO_STORE_DIR, `${safeId}.mp3`);
    if (!fs.existsSync(dest)) {
      fs.copyFileSync(mp3Path, dest);
      pruneAudioStoreLru();
    } else {
      const now = new Date();
      try { fs.utimesSync(dest, now, now); } catch {}
    }
    return safeId;
  } catch {
    return '';
  }
}

export function getPlayableAudioPath(audioId) {
  const clean = String(audioId || '').replace(/[^a-f0-9]/gi, '');
  if (!clean || clean.length < 8) return '';
  const p = path.join(AUDIO_STORE_DIR, `${clean}.mp3`);
  return fs.existsSync(p) ? p : '';
}

function pruneAudioStoreLru() {
  try {
    const files = fs
      .readdirSync(AUDIO_STORE_DIR)
      .filter((f) => f.endsWith('.mp3'))
      .map((f) => {
        const full = path.join(AUDIO_STORE_DIR, f);
        const st = fs.statSync(full);
        return { full, size: st.size, mtime: st.mtimeMs };
      })
      .sort((a, b) => a.mtime - b.mtime);

    let total = files.reduce((s, f) => s + f.size, 0);
    for (const f of files) {
      if (total <= MAX_AUDIO_STORE_BYTES) break;
      try {
        fs.unlinkSync(f.full);
        total -= f.size;
      } catch {}
    }
  } catch {}
}

export function recordDownload(tgId, entry) {
  const user = getUser(tgId);
  const now = Date.now();
  const trackId =
    entry.catalogId ||
    `tg-${crypto.createHash('sha1').update(String(entry.sourceKey || entry.url || `${entry.title}:${entry.artist}`)).digest('hex').slice(0, 12)}`;

  const item = {
    id: trackId,
    title: String(entry.title || 'Трек'),
    artist: String(entry.artist || 'StevsMedia'),
    album: String(entry.album || ''),
    source: String(entry.source || 'catalog'),
    duration: Math.round(Number(entry.duration) || 0),
    url: entry.url || '',
    catalogId: entry.catalogId || '',
    thumbUrl: entry.thumbUrl || '',
    fileId: entry.fileId || '',
    audioId: entry.audioId || '',
    ts: now,
  };

  user.downloads.unshift(item);
  if (user.downloads.length > 1500) {
    user.downloads = user.downloads.slice(0, 1500);
  }

  // Upsert into auto-playlist «Скачанное в Telegram» (newest first, zero duplicates)
  user.telegramDownloads = [
    item,
    ...(user.telegramDownloads || []).filter((x) => x.id !== item.id && (!item.url || x.url !== item.url)),
  ].slice(0, 200);

  scheduleSave();
  return item;
}

// 1-time 6-digit link code (/code) for linking Telegram <-> Desktop/Web StevsMedia
export function createLinkCode(tgId, tgUser = null) {
  const user = getUser(tgId, tgUser);
  pruneExpiredLinkCodes();
  // Remove any previous unused code for this user
  for (const [k, v] of Object.entries(db.linkCodes)) {
    if (String(v?.tgId) === String(user.id)) delete db.linkCodes[k];
  }
  let code = '';
  for (let i = 0; i < 20; i++) {
    const candidate = String(crypto.randomInt(100000, 999999));
    if (!db.linkCodes[candidate]) {
      code = candidate;
      break;
    }
  }
  const expiresAt = Date.now() + 10 * 60 * 1000;
  db.linkCodes[code] = {
    tgId: user.id,
    username: user.username || '',
    firstName: user.firstName || '',
    expiresAt,
  };
  scheduleSave();
  return { code, expiresAt };
}

export function consumeLinkCode(rawCode) {
  pruneExpiredLinkCodes();
  const clean = String(rawCode || '').replace(/\D+/g, '');
  if (clean.length !== 6) return null;
  const rec = db.linkCodes[clean];
  if (!rec || Number(rec.expiresAt || 0) < Date.now()) {
    delete db.linkCodes[clean];
    return null;
  }
  delete db.linkCodes[clean];
  scheduleSave();
  return rec;
}

export function createUserPlaylist(tgId, name, initialTracks = []) {
  const user = getUser(tgId);
  const cleanName = String(name || '').trim().slice(0, 64);
  if (!cleanName) return null;
  const pl = {
    id: crypto.randomBytes(5).toString('hex'),
    name: cleanName,
    createdAt: Date.now(),
    tracks: Array.isArray(initialTracks) ? initialTracks.slice(0, 100) : [],
  };
  user.playlists.unshift(pl);
  scheduleSave();
  return pl;
}

export function addTrackToUserPlaylist(tgId, playlistId, track) {
  const user = getUser(tgId);
  const pl = user.playlists.find((p) => p.id === playlistId);
  if (!pl) return { ok: false, reason: 'not_found' };
  const sig = track.catalogId || track.url || `${track.title}::${track.artist}`;
  const exists = pl.tracks.some((t) => (t.catalogId || t.url || `${t.title}::${t.artist}`) === sig);
  if (exists) return { ok: true, duplicate: true, playlist: pl };
  pl.tracks.push({
    id: crypto.randomBytes(4).toString('hex'),
    title: String(track.title || 'Трек'),
    artist: String(track.artist || 'Unknown'),
    duration: Math.round(Number(track.duration) || 0),
    source: String(track.source || 'url'),
    url: track.url || '',
    catalogId: track.catalogId || '',
    thumbUrl: track.thumbUrl || '',
    fileId: track.fileId || '',
    audioId: track.audioId || '',
  });
  scheduleSave();
  return { ok: true, duplicate: false, playlist: pl };
}

export function deleteUserPlaylist(tgId, playlistId) {
  const user = getUser(tgId);
  const before = user.playlists.length;
  user.playlists = user.playlists.filter((p) => p.id !== playlistId);
  if (user.playlists.length !== before) {
    scheduleSave();
    return true;
  }
  return false;
}

export function getCachedFileId(cacheKey) {
  return db.fileCache[String(cacheKey)] || null;
}

export function setCachedFileId(cacheKey, fileId) {
  if (!cacheKey || !fileId) return;
  db.fileCache[String(cacheKey)] = String(fileId);
  scheduleSave();
}

export function putCallbackPayload(payload) {
  const token = crypto.randomBytes(5).toString('hex');
  db.callbacks[token] = { ...payload, ts: Date.now() };
  scheduleSave();
  return token;
}

export function getCallbackPayload(token) {
  return db.callbacks[String(token)] || null;
}

export function isNewYearRecapSeason(now = new Date()) {
  // Strictly December 1 (00:00) through December 31 (23:59:59)
  return now.getMonth() === 11;
}

export function computeYearWrapped(tgId) {
  const user = getUser(tgId);
  const now = new Date();
  const year = now.getFullYear();
  const startOfYear = new Date(year, 0, 1).getTime();
  const list = (user.downloads || []).filter((d) => Number(d.ts) >= startOfYear);
  const artistCounts = new Map();
  const trackCounts = new Map();
  const sourceCounts = new Map();
  let totalSec = 0;

  for (const d of list) {
    totalSec += Number(d.duration) || 150;
    const primaryArtist = String(d.artist || 'StevsMedia').split(/,\s*/)[0].trim() || 'StevsMedia';
    artistCounts.set(primaryArtist, (artistCounts.get(primaryArtist) || 0) + 1);
    const tKey = `${d.title} — ${primaryArtist}`;
    trackCounts.set(tKey, (trackCounts.get(tKey) || 0) + 1);
    sourceCounts.set(d.source || 'catalog', (sourceCounts.get(d.source || 'catalog') || 0) + 1);
  }

  const topArtists = [...artistCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topTracks = [...trackCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const vibe = topArtists[0]?.[0]?.toLowerCase().includes('qmiir')
    ? 'Ночной Phonk & Funk'
    : topArtists[0]?.[0]?.toLowerCase().includes('bones')
      ? 'TeamSESH Underground'
      : 'Ночной ритм';

  return {
    year,
    seasonActive: isNewYearRecapSeason(now),
    totalDownloads: list.length,
    totalMinutes: totalSec > 0 ? Math.max(1, Math.round(totalSec / 60)) : 0,
    topArtists,
    topTracks,
    sources: Object.fromEntries(sourceCounts.entries()),
    vibe,
    playlistsCount: (user.playlists?.length || 0) + (user.cloudPlaylists?.length || 0),
    cloudFavoritesCount: user.cloudFavorites?.length || 0,
  };
}
