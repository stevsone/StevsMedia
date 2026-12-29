import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './env.js';

const DB_PATH = path.join(config.dataDir, 'db.json');
const AUDIO_STORE_DIR = path.join(config.dataDir, 'audio');
const MAX_AUDIO_STORE_BYTES = 350 * 1024 * 1024; // 350 MB LRU cap for playable Telegram downloads

fs.mkdirSync(AUDIO_STORE_DIR, { recursive: true });

// AES-256-GCM at-rest encryption for user auth sessions & refresh tokens in db.json
const VAULT_KEY = crypto.scryptSync(
  String(config.botToken || process.env.TELEGRAM_BOT_TOKEN || 'stevsmedia-local-vault-seed'),
  'stevsmedia-db-vault-v1',
  32
);

function encryptSecret(plain) {
  const str = String(plain || '');
  if (!str || str.startsWith('enc:v1:')) return str;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', VAULT_KEY, iv);
  const ct = Buffer.concat([cipher.update(str, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('base64')}:${tag.toString('base64')}:${ct.toString('base64')}`;
}

function decryptSecret(val) {
  const str = String(val || '');
  if (!str.startsWith('enc:v1:')) return str;
  const parts = str.split(':');
  if (parts.length !== 5) return '';
  try {
    const iv = Buffer.from(parts[2], 'base64');
    const tag = Buffer.from(parts[3], 'base64');
    const ct = Buffer.from(parts[4], 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', VAULT_KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

function transformSecretsInDb(snapshot, fn) {
  if (!snapshot || typeof snapshot !== 'object') return snapshot;
  const clone = JSON.parse(JSON.stringify(snapshot));
  for (const u of Object.values(clone.users || {})) {
    if (u?.cloud) {
      if (u.cloud.accessToken) u.cloud.accessToken = fn(u.cloud.accessToken);
      if (u.cloud.refreshToken) u.cloud.refreshToken = fn(u.cloud.refreshToken);
    }
  }
  for (const rec of Object.values(clone.connectTokens || {})) {
    if (rec?.supabaseSession) {
      if (rec.supabaseSession.accessToken) rec.supabaseSession.accessToken = fn(rec.supabaseSession.accessToken);
      if (rec.supabaseSession.refreshToken) rec.supabaseSession.refreshToken = fn(rec.supabaseSession.refreshToken);
    }
  }
  for (const qr of Object.values(clone.qrLogins || {})) {
    if (qr?.session) {
      if (qr.session.access_token) qr.session.access_token = fn(qr.session.access_token);
      if (qr.session.refresh_token) qr.session.refresh_token = fn(qr.session.refresh_token);
    }
  }
  for (const acc of Object.values(clone.emailAccounts || {})) {
    if (acc?.sessionToken) acc.sessionToken = fn(acc.sessionToken);
  }
  return clone;
}

const defaultDb = () => ({
  users: {},
  fileCache: {},
  callbacks: {},
  linkCodes: {},
  connectTokens: {},
  qrLogins: {},
  emailAccounts: {},
  devices: {},
});

let db = loadDb();
let saveTimer = null;

function loadDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const parsed = transformSecretsInDb(JSON.parse(fs.readFileSync(DB_PATH, 'utf8')), decryptSecret);
      return {
        users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
        fileCache: parsed.fileCache && typeof parsed.fileCache === 'object' ? parsed.fileCache : {},
        callbacks: parsed.callbacks && typeof parsed.callbacks === 'object' ? parsed.callbacks : {},
        linkCodes: parsed.linkCodes && typeof parsed.linkCodes === 'object' ? parsed.linkCodes : {},
        connectTokens: parsed.connectTokens && typeof parsed.connectTokens === 'object' ? parsed.connectTokens : {},
        qrLogins: parsed.qrLogins && typeof parsed.qrLogins === 'object' ? parsed.qrLogins : {},
        emailAccounts: parsed.emailAccounts && typeof parsed.emailAccounts === 'object' ? parsed.emailAccounts : {},
        devices: parsed.devices && typeof parsed.devices === 'object' ? parsed.devices : {},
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
    const sealed = transformSecretsInDb(db, encryptSecret);
    fs.writeFileSync(tmp, JSON.stringify(sealed, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, DB_PATH);
    try { fs.chmodSync(DB_PATH, 0o600); } catch {}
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
  for (const [tok, rec] of Object.entries(db.connectTokens || {})) {
    if (!rec || Number(rec.expiresAt || 0) < now) delete db.connectTokens[tok];
  }
  for (const [tok, rec] of Object.entries(db.qrLogins || {})) {
    if (!rec || Number(rec.expiresAt || 0) < now) delete db.qrLogins[tok];
  }
}

export function getUser(tgId, tgUser = null) {
  const key = String(tgId);
  if (!db.users[key]) {
    db.users[key] = {
      id: key,
      firstName: tgUser?.first_name || '',
      username: tgUser?.username || '',
      displayName: tgUser?.first_name || tgUser?.username || 'StevsMedia User',
      avatarDataUrl: '',
      themePreset: 'crimson',
      lang: 'ru',
      createdAt: Date.now(),
      accentColor: '#e11d48',
      interests: ['Phonk', 'Slowed', 'Remix', 'Drift'],
      searchHistory: [],
      miniFavorites: [],
      recentPlayed: [],
      playHistory: [],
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
    if (!Array.isArray(u.interests)) u.interests = ['Phonk', 'Slowed', 'Remix', 'Drift'];
    if (!Array.isArray(u.searchHistory)) u.searchHistory = [];
    if (!Array.isArray(u.miniFavorites)) u.miniFavorites = [];
    if (!Array.isArray(u.recentPlayed)) u.recentPlayed = [];
    if (!Array.isArray(u.playHistory)) u.playHistory = [];
    if (!u.themePreset) u.themePreset = 'crimson';
    if (!u.themeMode || u.themeMode === 'midnight') u.themeMode = 'obsidian';
    if (!u.lang) u.lang = 'ru';
    if (typeof u.ecoConnected !== 'boolean') u.ecoConnected = Boolean(u.cloud?.accessToken);
    if (!u.accentColor) u.accentColor = '#e11d48';
    if (typeof u.avatarDataUrl !== 'string') u.avatarDataUrl = '';
    if (!u.displayName) u.displayName = u.firstName || u.username || 'StevsMedia User';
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

export function updateUserProfile(tgId, patch = {}) {
  const user = getUser(tgId);
  if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
    user.displayName = patch.displayName.trim().slice(0, 48);
  }
  if (typeof patch.avatarDataUrl === 'string') {
    const raw = patch.avatarDataUrl.trim();
    if (!raw || (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(raw) && raw.length <= 260 * 1024)) {
      user.avatarDataUrl = raw;
    }
  }
  if (Array.isArray(patch.interests)) {
    user.interests = [...new Set(patch.interests.map((x) => String(x || '').trim().slice(0, 24)).filter(Boolean))].slice(0, 10);
  }
  if (typeof patch.themeMode === 'string' && ['obsidian', 'graphite', 'light'].includes(patch.themeMode)) {
    user.themeMode = patch.themeMode;
  }
  if (typeof patch.themePreset === 'string' && ['crimson', 'silver', 'violet', 'cobalt', 'emerald', 'amber', 'orange', 'platinum'].includes(patch.themePreset)) {
    user.themePreset = patch.themePreset;
  }
  if (typeof patch.accentColor === 'string' && /^#[0-9a-f]{6}$/i.test(patch.accentColor)) {
    user.accentColor = patch.accentColor.toLowerCase();
  }
  if (typeof patch.lang === 'string') {
    const cleanLang = patch.lang.trim().toLowerCase();
    if (/^[a-z]{2}(?:-[a-z0-9]{2,4})?$/.test(cleanLang)) {
      user.lang = cleanLang;
    }
  }
  if (typeof patch.ecoConnected === 'boolean') {
    user.ecoConnected = patch.ecoConnected;
  }
  scheduleSave();
  return user;
}

export function setUserLang(tgId, lang) {
  const clean = String(lang || 'ru').trim().toLowerCase();
  if (!/^[a-z]{2}(?:-[a-z0-9]{2,4})?$/.test(clean)) return 'ru';
  const user = getUser(tgId);
  user.lang = clean;
  scheduleSave();
  return clean;
}

// 1-Click Deep-Link & Ecosystem Handshake Tokens (Desktop/Web/Mobile/Telegram)
export function createConnectToken(payload = {}) {
  pruneExpiredLinkCodes();
  const token = crypto.randomBytes(16).toString('hex');
  const expiresAt = Date.now() + 10 * 60 * 1000;
  db.connectTokens[token] = {
    token,
    tgId: payload.tgId ? String(payload.tgId) : '',
    tgVerified: Boolean(payload.tgVerified),
    userId: String(payload.userId || ''),
    email: String(payload.email || ''),
    platform: String(payload.platform || ''),
    deviceLabel: String(payload.deviceLabel || ''),
    supabaseSession: payload.supabaseSession || null,
    status: payload.status === 'linked' ? 'linked' : 'pending',
    tgUser: payload.tgUser || null,
    createdAt: Date.now(),
    expiresAt,
  };
  scheduleSave();
  return { token, expiresAt };
}

export function completeEcosystemToken(token, patch = {}) {
  const rec = getConnectToken(token);
  if (!rec) return null;
  rec.status = 'linked';
  if (patch.tgUser) rec.tgUser = patch.tgUser;
  if (patch.tgId) rec.tgId = String(patch.tgId);
  if (patch.userId) rec.userId = String(patch.userId);
  if (patch.email) rec.email = String(patch.email);
  if (patch.deviceLabel) rec.deviceLabel = String(patch.deviceLabel);
  if (patch.supabaseSession) rec.supabaseSession = patch.supabaseSession;
  rec.linkedAt = Date.now();
  scheduleSave();
  return rec;
}

export function getConnectToken(token) {
  pruneExpiredLinkCodes();
  const clean = String(token || '').replace(/[^a-f0-9]/gi, '');
  if (!clean) return null;
  const rec = db.connectTokens[clean];
  if (!rec || Number(rec.expiresAt || 0) < Date.now()) {
    delete db.connectTokens[clean];
    return null;
  }
  return rec;
}

export function completeConnectToken(token, tgUser) {
  const rec = getConnectToken(token);
  if (!rec || rec.status !== 'pending') return null;
  rec.status = 'linked';
  rec.tgUser = tgUser;
  if (tgUser?.id) rec.tgId = String(tgUser.id);
  rec.tgVerified = true;
  rec.linkedAt = Date.now();
  scheduleSave();
  return rec;
}

// Real Cross-Device QR Login Sessions (180s expiry, single-use!)
export function createQrLoginSession(meta = {}) {
  pruneExpiredLinkCodes();
  const token = crypto.randomBytes(16).toString('hex');
  const shortCode = `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const expiresAt = Date.now() + 3 * 60 * 1000;
  db.qrLogins[token] = {
    token,
    shortCode,
    deviceLabel: String(meta.deviceLabel || 'StevsMedia Desktop').slice(0, 64),
    status: 'pending',
    session: null,
    createdAt: Date.now(),
    expiresAt,
  };
  scheduleSave();
  return { token, shortCode, expiresAt };
}

export function findQrLoginByTokenOrCode(tokenOrCode) {
  pruneExpiredLinkCodes();
  const raw = String(tokenOrCode || '').trim();
  if (!raw) return null;
  if (db.qrLogins[raw]) return db.qrLogins[raw];
  const norm = raw.toUpperCase().replace(/[^A-F0-9]/g, '');
  if (norm.length === 8) {
    const formatted = `${norm.slice(0, 4)}-${norm.slice(4)}`;
    for (const rec of Object.values(db.qrLogins)) {
      if (rec && rec.shortCode === formatted) return rec;
    }
  }
  return null;
}

export function approveQrLoginSession(tokenOrCode, sessionPayload) {
  const rec = findQrLoginByTokenOrCode(tokenOrCode);
  if (!rec || rec.status !== 'pending' || Number(rec.expiresAt || 0) < Date.now()) return null;
  rec.status = 'approved';
  rec.session = sessionPayload;
  rec.approvedAt = Date.now();
  scheduleSave();
  return rec;
}

export function consumeQrLoginSession(token) {
  const rec = findQrLoginByTokenOrCode(token);
  if (!rec) return null;
  if (rec.status !== 'approved' || !rec.session) return { status: rec.status, expiresAt: rec.expiresAt };
  const payload = { status: 'approved', session: rec.session };
  // Single-use: wipe session immediately after desktop consumes it (anti-replay!)
  delete db.qrLogins[rec.token];
  scheduleSave();
  return payload;
}

export function recordUserSearch(tgId, query) {
  const clean = String(query || '').trim().slice(0, 80);
  if (!clean || /^https?:\/\//i.test(clean)) return;
  const user = getUser(tgId);
  user.searchHistory = [clean, ...(user.searchHistory || []).filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 20);
  scheduleSave();
}

export function recordUserPlay(tgId, track) {
  if (!track || !track.title) return;
  const user = getUser(tgId);
  const item = {
    id: String(track.catalogId || track.id || `tr-${Date.now().toString(36)}`),
    catalogId: track.catalogId || '',
    title: String(track.title || 'Трек').slice(0, 120),
    artist: String(track.artist || 'StevsMedia').slice(0, 120),
    duration: Math.round(Number(track.duration) || 160),
    cover: track.cover || track.thumbUrl || '',
    thumbUrl: track.thumbUrl || track.cover || '',
    url: track.url || '',
    source: track.source || 'stevsmedia',
    audioId: track.audioId || '',
    ts: Date.now(),
  };
  user.recentPlayed = [item, ...(user.recentPlayed || []).filter((x) => x.id !== item.id)].slice(0, 60);
  user.playHistory.unshift({ id: item.id, artist: item.artist, dur: item.duration, ts: item.ts });
  if (user.playHistory.length > 1500) user.playHistory = user.playHistory.slice(0, 1500);
  scheduleSave();
}

export function toggleUserMiniFavorite(tgId, track) {
  const user = getUser(tgId);
  const tid = String(track.catalogId || track.id || '');
  if (!tid) return { saved: false, list: user.miniFavorites };
  const exists = user.miniFavorites.some((x) => (x.catalogId || x.id) === tid);
  if (exists) {
    user.miniFavorites = user.miniFavorites.filter((x) => (x.catalogId || x.id) !== tid);
    scheduleSave();
    return { saved: false, list: user.miniFavorites };
  }
  const item = {
    id: tid,
    catalogId: track.catalogId || '',
    title: String(track.title || 'Трек').slice(0, 120),
    artist: String(track.artist || 'StevsMedia').slice(0, 120),
    duration: Math.round(Number(track.duration) || 0),
    cover: track.cover || track.thumbUrl || '',
    thumbUrl: track.thumbUrl || track.cover || '',
    url: track.url || '',
    source: track.source || 'stevsmedia',
    audioId: track.audioId || '',
    ts: Date.now(),
  };
  user.miniFavorites = [item, ...user.miniFavorites].slice(0, 300);
  scheduleSave();
  return { saved: true, list: user.miniFavorites };
}

export function computeListeningChart30d(tgId) {
  const user = getUser(tgId);
  const now = Date.now();
  const cutoff = now - 30 * 86400000;
  const recentPlays = (user.playHistory || []).filter((p) => Number(p.ts) >= cutoff);
  const recentDls = (user.downloads || []).filter((d) => Number(d.ts) >= cutoff);
  const buckets = new Array(24).fill(0);
  const bucketSpan = (30 * 86400000) / 24;
  let totalSec = 0;

  const events = recentPlays.length ? recentPlays : recentDls.map((d) => ({ ts: d.ts, dur: d.duration || 160 }));
  for (const ev of events) {
    totalSec += Number(ev.dur) || 150;
    const idx = Math.max(0, Math.min(23, Math.floor((Number(ev.ts) - cutoff) / bucketSpan)));
    buckets[idx] += 1;
  }
  const totalMinutes = Math.round(totalSec / 60);
  return {
    totalPlays: recentPlays.length + recentDls.length,
    totalMinutes,
    hours: Math.floor(totalMinutes / 60),
    remMinutes: totalMinutes % 60,
    bars: buckets,
  };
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

export function findUserByCloudEmail(email) {
  const target = String(email || '').trim().toLowerCase();
  if (!target) return null;
  for (const user of Object.values(db.users || {})) {
    if (user?.cloud?.email && String(user.cloud.email).trim().toLowerCase() === target) {
      return user;
    }
  }
  return null;
}

export function getEmailAccount(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  if (!db.emailAccounts || typeof db.emailAccounts !== 'object') db.emailAccounts = {};
  return db.emailAccounts[clean] || null;
}

export function upsertEmailAccount(email, patch = {}) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return { account: null, isNew: false };
  if (!db.emailAccounts || typeof db.emailAccounts !== 'object') db.emailAccounts = {};
  const existing = db.emailAccounts[clean];
  const now = Date.now();
  if (!existing) {
    const id = `em_${crypto.createHash('sha1').update(clean).digest('hex').slice(0, 16)}`;
    const account = {
      id,
      email: clean,
      displayName: String(patch.displayName || '').trim().slice(0, 48),
      avatar: String(patch.avatar || '').trim(),
      verified: Boolean(patch.verified !== false),
      createdAt: now,
      lastLoginAt: now,
      updatedAt: now,
    };
    db.emailAccounts[clean] = account;
    scheduleSave();
    return { account, isNew: true };
  }
  if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
    existing.displayName = patch.displayName.trim().slice(0, 48);
  }
  if (typeof patch.avatar === 'string') {
    existing.avatar = patch.avatar.trim();
  }
  if (patch.verified) existing.verified = true;
  if (patch.lastLoginAt) existing.lastLoginAt = Number(patch.lastLoginAt) || now;
  existing.updatedAt = now;
  scheduleSave();
  return { account: existing, isNew: false };
}

export function getCloudLinkedUserIds() {
  return Object.values(db.users || {})
    .filter((u) => u?.id && u?.cloud?.accessToken && u?.cloud?.userId)
    .map((u) => u.id);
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

export function isJunkTrackMeta(title = '', artist = '') {
  const t = String(title || '').trim();
  const a = String(artist || '').trim();
  if (!t) return true;
  if (/^скачать через @?stevsmedia/i.test(t) || /^скачать музык/i.test(t) || /^аудио по ссылке$/i.test(t)) return true;
  if (/^аудио$/i.test(t) && /^https?:\/\//i.test(a)) return true;
  return false;
}

export function findUserDownloadedTrack(tgId, hint = {}) {
  const user = getUser(tgId);
  const list = Array.isArray(user.telegramDownloads) ? user.telegramDownloads : [];
  const hId = String(hint.id || '').trim();
  const hCat = String(hint.catalogId || '').trim();
  const hAudio = String(hint.audioId || '').trim();
  const hKey = String(hint.sourceKey || '').trim();
  const normUrl = (u) => String(u || '').replace(/[?&]si=[^&]+/gi, '').trim().toLowerCase();
  const hUrl = normUrl(hint.url);
  const hSig = `${String(hint.artist || '').trim().toLowerCase()}::${String(hint.title || '').trim().toLowerCase()}`;

  return (
    list.find((d) => {
      if (!d) return false;
      if (hCat && (d.catalogId === hCat || d.id === hCat)) return true;
      if (hId && (d.id === hId || d.catalogId === hId)) return true;
      if (hAudio && d.audioId === hAudio) return true;
      if (hKey && d.sourceKey && d.sourceKey === hKey) return true;
      if (hUrl && d.url && normUrl(d.url) === hUrl) return true;
      if (hSig !== '::' && `${String(d.artist || '').trim().toLowerCase()}::${String(d.title || '').trim().toLowerCase()}` === hSig) {
        return true;
      }
      return false;
    }) || null
  );
}

export function recordDownload(tgId, entry) {
  const user = getUser(tgId);
  const now = Date.now();
  const titleStr = String(entry.title || 'Трек').trim();
  const artistStr = String(entry.artist || 'StevsMedia').trim();
  if (isJunkTrackMeta(titleStr, artistStr)) {
    return null;
  }

  const trackId =
    entry.catalogId ||
    `tg-${crypto.createHash('sha1').update(String(entry.sourceKey || entry.url || `${titleStr}:${artistStr}`)).digest('hex').slice(0, 12)}`;

  const existing = (user.telegramDownloads || []).find(
    (x) =>
      x &&
      (x.id === trackId ||
        (entry.catalogId && x.catalogId === entry.catalogId) ||
        (entry.sourceKey && x.sourceKey === entry.sourceKey) ||
        (entry.url && x.url === entry.url))
  );

  const item = {
    id: existing?.id || trackId,
    title: titleStr,
    artist: artistStr,
    album: String(entry.album || existing?.album || ''),
    source: String(entry.source || existing?.source || 'catalog'),
    duration: Math.round(Number(entry.duration) || Number(existing?.duration) || 0),
    url: entry.url || existing?.url || '',
    catalogId: entry.catalogId || existing?.catalogId || '',
    thumbUrl: entry.thumbUrl || existing?.thumbUrl || '',
    fileId: entry.fileId || existing?.fileId || '',
    audioId: entry.audioId || existing?.audioId || '',
    sourceKey: entry.sourceKey || existing?.sourceKey || '',
    ts: now,
  };

  user.downloads.unshift(item);
  if (user.downloads.length > 1500) {
    user.downloads = user.downloads.slice(0, 1500);
  }

  // Upsert into auto-playlist «Плейлист Telegram» (newest first, zero duplicates, no junk)
  user.telegramDownloads = [
    item,
    ...(user.telegramDownloads || []).filter(
      (x) =>
        x &&
        !isJunkTrackMeta(x.title, x.artist) &&
        x.id !== item.id &&
        (!item.url || x.url !== item.url) &&
        (!item.sourceKey || x.sourceKey !== item.sourceKey)
    ),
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

export function renameUserPlaylist(tgId, playlistId, newName) {
  const user = getUser(tgId);
  const pl = user.playlists.find((p) => p.id === playlistId);
  const clean = String(newName || '').trim().slice(0, 64);
  if (!pl || !clean) return null;
  pl.name = clean;
  scheduleSave();
  return pl;
}

export function removeTrackFromUserPlaylist(tgId, playlistId, trackId, index = -1) {
  const user = getUser(tgId);
  const pl = user.playlists.find((p) => p.id === playlistId);
  if (!pl) return { ok: false, reason: 'not_found' };
  const target = String(trackId || '').trim();
  const before = (pl.tracks || []).length;
  if (target) {
    pl.tracks = (pl.tracks || []).filter(
      (t) => String(t.id || '') !== target && String(t.catalogId || '') !== target
    );
  }
  if (pl.tracks.length === before && Number.isInteger(index) && index >= 0 && index < (pl.tracks || []).length) {
    pl.tracks.splice(index, 1);
  }
  if (pl.tracks.length !== before) {
    scheduleSave();
    return { ok: true, removed: true, playlist: pl };
  }
  return { ok: true, removed: false, playlist: pl };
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

// ─── Unified Multi-Device Registry (Desktop macOS/Windows + Browser + iPhone/Android + Telegram) ───
const DEVICE_ONLINE_MS = 5 * 60 * 1000;      // 5 minutes = actively online (survives iOS sleep & background browser throttling)
const DEVICE_RETENTION_MS = 14 * 86400 * 1000; // 14 days = connected devices on this account

function resolveAccountIdentityGroup({ userId = '', email = '', tgId = '' } = {}) {
  const keys = new Set();
  const cleanUid = String(userId || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanTg = String(tgId || '').trim();
  let linkedTgUser = null;

  if (cleanUid) keys.add(`sb:${cleanUid}`);
  if (cleanEmail) keys.add(`em:${cleanEmail}`);
  if (cleanTg) keys.add(`tg:${cleanTg}`);

  // Expand linked identities across db.users so Browser, Mac App, iPhone, and Telegram always merge into ONE account group!
  for (const u of Object.values(db.users || {})) {
    if (!u || !u.id) continue;
    const uTg = String(u.id);
    const uUid = String(u.cloud?.userId || '').trim();
    const uEmail = String(u.cloud?.email || '').trim().toLowerCase();
    const matches =
      (cleanTg && uTg === cleanTg) ||
      (cleanUid && uUid && uUid === cleanUid) ||
      (cleanEmail && uEmail && uEmail === cleanEmail);
    if (matches) {
      linkedTgUser = u;
      keys.add(`tg:${uTg}`);
      if (uUid) keys.add(`sb:${uUid}`);
      if (uEmail) keys.add(`em:${uEmail}`);
    }
  }

  return { keys: [...keys], linkedTgUser };
}

export function recordAccountDevice({
  userId = '',
  email = '',
  tgId = '',
  deviceId = '',
  label = '',
  kind = 'web',
  platform = '',
  isPlaying = false,
  trackTitle = '',
} = {}) {
  const cleanDevId = String(deviceId || '').trim().slice(0, 96);
  if (!cleanDevId) return null;
  const { keys } = resolveAccountIdentityGroup({ userId, email, tgId });
  if (!keys.length) return null;
  if (!db.devices || typeof db.devices !== 'object') db.devices = {};

  const now = Date.now();
  const entry = {
    deviceId: cleanDevId,
    label: String(label || 'Устройство StevsMedia').trim().slice(0, 80),
    kind: String(kind || 'web').trim().slice(0, 24),
    platform: String(platform || '').trim().slice(0, 40),
    isPlaying: Boolean(isPlaying),
    trackTitle: String(trackTitle || '').trim().slice(0, 100),
    lastSeenAt: now,
  };

  for (const k of keys) {
    if (!db.devices[k] || typeof db.devices[k] !== 'object') db.devices[k] = {};
    const prev = db.devices[k][cleanDevId];
    db.devices[k][cleanDevId] = {
      ...entry,
      firstSeenAt: prev?.firstSeenAt || now,
    };
  }
  scheduleSave();
  return entry;
}

export function removeAccountDevice({ userId = '', email = '', tgId = '', deviceId = '' } = {}) {
  const cleanDevId = String(deviceId || '').trim();
  if (!cleanDevId || !db.devices) return false;
  const { keys } = resolveAccountIdentityGroup({ userId, email, tgId });
  let removed = false;
  for (const k of keys) {
    if (db.devices[k] && db.devices[k][cleanDevId]) {
      delete db.devices[k][cleanDevId];
      removed = true;
    }
  }
  if (removed) scheduleSave();
  return removed;
}

export function listAccountDevices({ userId = '', email = '', tgId = '' } = {}) {
  const { keys, linkedTgUser } = resolveAccountIdentityGroup({ userId, email, tgId });
  const now = Date.now();
  const cutoff = now - DEVICE_RETENTION_MS;
  const merged = new Map();

  for (const k of keys) {
    const bucket = db.devices?.[k];
    if (!bucket || typeof bucket !== 'object') continue;
    for (const [devId, rec] of Object.entries(bucket)) {
      if (!rec || Number(rec.lastSeenAt || 0) < cutoff) continue;
      const prev = merged.get(devId);
      if (!prev || Number(rec.lastSeenAt || 0) > Number(prev.lastSeenAt || 0)) {
        merged.set(devId, {
          deviceId: devId,
          label: rec.label || 'Устройство StevsMedia',
          kind: rec.kind || 'web',
          platform: rec.platform || '',
          isPlaying: Boolean(rec.isPlaying),
          trackTitle: rec.trackTitle || '',
          lastSeenAt: Number(rec.lastSeenAt) || now,
          online: now - Number(rec.lastSeenAt || 0) <= DEVICE_ONLINE_MS,
        });
      }
    }
  }

  // Always reflect linked Telegram (@StevsMedia_bot / Mini App) as a connected ecosystem device!
  if (linkedTgUser && linkedTgUser.ecoConnected !== false) {
    const tgMiniId = `tgmini-${linkedTgUser.id}`;
    const hasTgMini = [...merged.keys()].some((id) => id === tgMiniId || id.startsWith(`tg-${linkedTgUser.id}`));
    if (!hasTgMini) {
      const handle = linkedTgUser.username ? `@${linkedTgUser.username}` : '@StevsMedia_bot';
      merged.set(`tg-${linkedTgUser.id}`, {
        deviceId: `tg-${linkedTgUser.id}`,
        label: `Telegram · ${handle}`,
        kind: 'telegram',
        platform: 'telegram',
        isPlaying: false,
        trackTitle: '',
        lastSeenAt: now,
        online: true,
        isTelegramBot: true,
      });
    }
  }

  const list = [...merged.values()].sort((a, b) => {
    if (a.online !== b.online) return a.online ? -1 : 1;
    return Number(b.lastSeenAt || 0) - Number(a.lastSeenAt || 0);
  });
  return {
    devices: list,
    totalCount: list.length,
    onlineCount: list.filter((d) => d.online).length,
    telegramLinked: Boolean(linkedTgUser && linkedTgUser.ecoConnected !== false),
  };
}
