import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './env.js';

const DB_PATH = path.join(config.dataDir, 'db.json');

const defaultDb = () => ({
  users: {},
  fileCache: {},
  callbacks: {},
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

export function getUser(tgId, tgUser = null) {
  const key = String(tgId);
  if (!db.users[key]) {
    db.users[key] = {
      id: key,
      firstName: tgUser?.first_name || '',
      username: tgUser?.username || '',
      createdAt: Date.now(),
      cloud: null, // { email, userId, accessToken, refreshToken, expiresAt }
      cloudFavorites: [],
      cloudPlaylists: [],
      playlists: [], // bot playlists: [{ id, name, createdAt, tracks: [...] }]
      downloads: [], // [{ title, artist, source, duration, ts, url, catalogId }]
      pending: null, // { action, payload }
    };
    scheduleSave();
  } else if (tgUser) {
    if (tgUser.first_name) db.users[key].firstName = tgUser.first_name;
    if (tgUser.username) db.users[key].username = tgUser.username;
  }
  return db.users[key];
}

export function setPending(tgId, pending) {
  const user = getUser(tgId);
  user.pending = pending || null;
  scheduleSave();
}

export function recordDownload(tgId, entry) {
  const user = getUser(tgId);
  user.downloads.unshift({
    title: String(entry.title || 'Трек'),
    artist: String(entry.artist || 'StevsMedia'),
    source: String(entry.source || 'catalog'),
    duration: Math.round(Number(entry.duration) || 0),
    url: entry.url || '',
    catalogId: entry.catalogId || '',
    ts: Date.now(),
  });
  if (user.downloads.length > 1200) {
    user.downloads = user.downloads.slice(0, 1200);
  }
  scheduleSave();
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
    fileId: track.fileId || '',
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

export function computeYearWrapped(tgId) {
  const user = getUser(tgId);
  const now = new Date();
  const year = now.getMonth() === 0 && now.getDate() === 1 ? now.getFullYear() - 1 : now.getFullYear();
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
  return {
    year,
    totalDownloads: list.length,
    totalMinutes: totalSec > 0 ? Math.max(1, Math.round(totalSec / 60)) : 0,
    topArtists,
    topTracks,
    sources: Object.fromEntries(sourceCounts.entries()),
    playlistsCount: (user.playlists?.length || 0) + (user.cloudPlaylists?.length || 0),
    cloudFavoritesCount: user.cloudFavorites?.length || 0,
  };
}
