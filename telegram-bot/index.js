import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { config } from './lib/env.js';
import { formatRussianLoginTimestamp, isMailDeliveryConfigured, sendLoginSecurityEmail, sendOtpCodeEmail } from './lib/mailer.js';
import {
  formatDuration,
  getCatalogTrackById,
  getCatalogTracks,
  searchCatalog,
} from './lib/catalog.js';
import {
  addTrackToUserPlaylist,
  approveQrLoginSession,
  completeConnectToken,
  completeEcosystemToken,
  computeListeningChart30d,
  computeYearWrapped,
  consumeLinkCode,
  consumeQrLoginSession,
  createConnectToken,
  createLinkCode,
  createQrLoginSession,
  createUserPlaylist,
  deleteUserPlaylist,
  findUserByCloudEmail,
  findUserByCloudUserId,
  findUserDownloadedTrack,
  flushDbNow,
  getCachedFileId,
  getCallbackPayload,
  getCloudLinkedUserIds,
  getConnectToken,
  getEmailAccount,
  getPlayableAudioPath,
  getUser,
  isJunkTrackMeta,
  isNewYearRecapSeason,
  listAccountDevices,
  putCallbackPayload,
  recordAccountDevice,
  recordDownload,
  recordUserPlay,
  recordUserSearch,
  removeAccountDevice,
  removeTrackFromUserPlaylist,
  renameUserPlaylist,
  scheduleSave,
  setCachedFileId,
  setPending,
  setUserAccentColor,
  setUserLang,
  storePlayableAudioCopy,
  toggleUserMiniFavorite,
  updateUserProfile,
  upsertEmailAccount,
} from './lib/store.js';
import { BOT_LANGUAGES, getBotStrings, normalizeBotLang } from './lib/i18n-bot.js';
import {
  generatePersonalizedHomeFeed,
  generatePersonalizedRecommendations,
  getGlobalAlbum,
  getGlobalArtist,
  getGlobalCharts,
  getGlobalSimilarTracks,
  getRoyaltyFreeTrending,
  getSyncedLyrics,
  importMusicCollection,
  prefetchAudioBatch,
  proxyGlobalAudioStream,
  resolveFastAudioStream,
  searchGlobalCatalog,
  warmupMusicEngine,
} from './lib/aggregator.js';
import {
  detectPlatform,
  downloadAudioMp3,
  extractFirstUrl,
  safeInspectUrl as inspectUrl,
  normalizeSourceKey,
  searchExternal,
} from './lib/downloader.js';
import { recognizeAudioBuffer, recognizeAudioFile } from './lib/shazam.js';
import {
  fetchCloudLibrary,
  pushCloudLibrary,
  sendEmailOtp,
  signInWithPassword,
  signUpWithPassword,
  verifyEmailOtp,
} from './lib/supabase.js';
import {
  answerCallbackQuery,
  callApi,
  deleteMessage,
  downloadTelegramFile,
  editMessageText,
  escHtml,
  sendAudioFile,
  editMessageReplyMarkup,
  sendChatAction,
  sendMessage,
  sendPhotoFile,
  setupBotProfile,
  verifyTelegramInitData,
} from './lib/tg.js';

const START_BANNER_PATH = path.resolve(path.dirname(new URL(import.meta.url).pathname), 'assets', 'start-banner.png');

if (!config.botToken) {
  console.error('❌ TELEGRAM_BOT_TOKEN не задан. Скопируй telegram-bot/.env.example -> telegram-bot/.env и добавь токен.');
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Single-Instance Lock + Strict Deduplication (prevents any duplicate posts!)
// ---------------------------------------------------------------------------
const PID_FILE = path.join(config.dataDir, 'bot.pid');

function acquireSingleInstanceLock() {
  try {
    if (fs.existsSync(PID_FILE)) {
      const oldPid = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
      if (oldPid && oldPid !== process.pid) {
        try {
          process.kill(oldPid, 'SIGTERM');
        } catch {}
      }
    }
    fs.writeFileSync(PID_FILE, String(process.pid), 'utf8');
  } catch {}
}

function releaseSingleInstanceLock() {
  try {
    if (fs.existsSync(PID_FILE) && Number(fs.readFileSync(PID_FILE, 'utf8').trim()) === process.pid) {
      fs.unlinkSync(PID_FILE);
    }
  } catch {}
}

const processedUpdates = new Set();
const inFlightCallbacks = new Set();
const recentCallbacks = new Map(); // key -> timestamp
const inFlightMessages = new Set();
const recentChatCommands = new Map(); // chatId:text -> timestamp
const activeBatchByChat = new Set();
const cancelledBatchByChat = new Set();
const activeTrackDelivery = new Set(); // chatId:sig
const tgOAuthBridges = new Map(); // token -> { tgId, status, email, supabaseSession, expiresAt }
const emailOtpChallenges = new Map(); // email -> { codeHash, salt, tgId, expiresAt, attempts }

function hashOtpCode(code, salt) {
  return crypto.createHmac('sha256', salt).update(String(code)).digest();
}

function cleanupExpiredEmailOtps() {
  const now = Date.now();
  for (const [k, v] of emailOtpChallenges.entries()) {
    if (!v || v.expiresAt < now) emailOtpChallenges.delete(k);
  }
}

function cleanupExpiredOAuthBridges() {
  const now = Date.now();
  for (const [k, v] of tgOAuthBridges.entries()) {
    if (!v || v.expiresAt < now) tgOAuthBridges.delete(k);
  }
}

function markUpdateProcessed(updateId) {
  if (processedUpdates.has(updateId)) return false;
  processedUpdates.add(updateId);
  if (processedUpdates.size > 1000) {
    const first = processedUpdates.values().next().value;
    if (first !== undefined) processedUpdates.delete(first);
  }
  return true;
}

function checkCooldown(map, key, ms = 2400) {
  const now = Date.now();
  const prev = map.get(key) || 0;
  if (now - prev < ms) return false;
  map.set(key, now);
  if (map.size > 600) {
    for (const [k, ts] of map.entries()) {
      if (now - ts > 15000) map.delete(k);
    }
  }
  return true;
}

const ECO_DEVICE_TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000;
function createEcoDeviceToken(tgId, rec) {
  if (!tgId || !rec?.token || !config.botToken) return '';
  if (!rec.deviceTokenExpiresAt) {
    rec.deviceTokenExpiresAt = Date.now() + ECO_DEVICE_TOKEN_TTL_MS;
    scheduleSave();
  }
  const payload = Buffer.from(JSON.stringify({
    sub: String(tgId),
    sid: crypto.createHash('sha256').update(String(rec.token)).digest('hex').slice(0, 20),
    exp: Number(rec.deviceTokenExpiresAt),
    ver: Number(getUser(tgId).ecoTokenVersion || 0),
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', config.botToken).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyEcoDeviceToken(token) {
  const [payload, signature, extra] = String(token || '').split('.');
  if (!payload || !signature || extra || !config.botToken) return null;
  const expected = crypto.createHmac('sha256', config.botToken).update(payload).digest();
  let actual;
  try { actual = Buffer.from(signature, 'base64url'); } catch { return null; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data?.sub || Number(data.exp) <= Date.now()) return null;
    if (Number(data.ver) !== Number(getUser(data.sub).ecoTokenVersion || 0)) return null;
    return { tgId: String(data.sub) };
  } catch { return null; }
}

async function resolveEcoApiUser(req, query = null) {
  const initHeader = req.headers['x-telegram-init-data'] || '';
  if (initHeader) {
    const verified = verifyTelegramInitData(initHeader, config.botToken);
    if (!verified?.user?.id) return { error: 'Не удалось подтвердить Telegram.', status: 401 };
    const user = getUser(verified.user.id, verified.user);
    return query && ((query.tgId && String(query.tgId) !== user.id) || (query.userId && String(user.cloud?.userId || '') !== String(query.userId)))
      ? { error: 'Запрошен другой аккаунт.', status: 403 }
      : { user };
  }
  const auth = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || '';
  const device = verifyEcoDeviceToken(auth);
  if (device) {
    const user = getUser(device.tgId);
    return query && ((query.tgId && String(query.tgId) !== user.id) || (query.userId && String(user.cloud?.userId || '') !== String(query.userId)))
      ? { error: 'Запрошен другой аккаунт.', status: 403 }
      : { user };
  }
  if (auth) {
    const checkRes = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
      headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${auth}` },
    });
    if (!checkRes.ok) return { error: 'Сессия аккаунта истекла. Войди снова.', status: 401 };
    const sbUser = await checkRes.json().catch(() => null);
    if (!sbUser?.id) return { error: 'Не удалось подтвердить аккаунт.', status: 401 };
    if (query?.userId && String(query.userId) !== String(sbUser.id)) return { error: 'Запрошен другой аккаунт.', status: 403 };
    return { user: findUserByCloudUserId(sbUser.id) };
  }
  return { error: 'Подтверди аккаунт для синхронизации.', status: 401 };
}

// ---------------------------------------------------------------------------
// Live WebApp URL & Auto-Reconnecting HTTPS Tunnel (Pinggy port-443 -> Cloudflared fallback)
// ---------------------------------------------------------------------------
let liveApiUrl = config.apiPublicUrl || '';
let tunnelChild = null;
let tunnelRenewTimer = null;
let tunnelRestartTimer = null;
let tunnelWatchdogTimer = null;
let tunnelBusy = false;
let shuttingDown = false;
const AVATAR_CACHE_DIR = path.join(config.dataDir, 'avatars');
fs.mkdirSync(AVATAR_CACHE_DIR, { recursive: true });

function buildWebAppUrl(params = {}) {
  const u = new URL(config.webappUrl);
  u.searchParams.set('v', '188');
  if (liveApiUrl) u.searchParams.set('api', liveApiUrl);
  u.searchParams.set('bot', config.botUsername);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v) !== '') {
      u.searchParams.set(k, String(v));
    }
  }
  return u.href;
}

function webAppButton(text, params = {}) {
  return { text, web_app: { url: buildWebAppUrl(params) } };
}

async function verifyPublicHealth(candidateUrl) {
  for (let i = 0; i < 3; i++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4500);
      const r = await fetch(`${candidateUrl}/api/health`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
          Origin: 'https://stevsone.github.io',
        },
        signal: ctrl.signal,
      });
      clearTimeout(t);
      const ct = r.headers.get('content-type') || '';
      const acao = r.headers.get('access-control-allow-origin') || '';
      if (r.ok && ct.includes('application/json') && acao) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 900));
  }
  return false;
}

let menuSyncTimer = null;
async function syncBotProfileWithRetry(attempt = 1) {
  clearTimeout(menuSyncTimer);
  try {
    await setupBotProfile(buildWebAppUrl({ tab: 'search' }));
    console.log(`✨ Menu button configured -> ${buildWebAppUrl({ tab: 'search' })}`);
  } catch (e) {
    console.warn(`[bot] setupBotProfile attempt ${attempt} retry later:`, e.message);
    if (attempt < 6 && !shuttingDown) {
      menuSyncTimer = setTimeout(() => {
        void syncBotProfileWithRetry(attempt + 1);
      }, Math.min(25000, attempt * 4500));
      menuSyncTimer.unref?.();
    }
  }
}

async function syncAllCloudLinkedTunnelUrls() {
  if (!liveApiUrl) return;
  for (const tgId of getCloudLinkedUserIds()) {
    try {
      await syncTelegramDownloadsToCloud(tgId);
    } catch {}
  }
}

let _lastPublishedTunnelUrl = '';
let _tunnelPubInFlight = false;
function runGitPub(args, cwd) {
  return new Promise((resolve, reject) => {
    execFile(
      'git',
      args,
      {
        cwd,
        timeout: 15000,
        env: {
          ...process.env,
          GIT_TERMINAL_PROMPT: '0',
          GIT_SSH_COMMAND: 'ssh -o BatchMode=yes -o ConnectTimeout=8 -o StrictHostKeyChecking=accept-new',
        },
      },
      (err, stdout, stderr) => {
        if (err) reject(new Error(String(stderr || err.message || err).trim()));
        else resolve(String(stdout || '').trim());
      }
    );
  });
}

async function publishLiveTunnelPointer(tunnelUrl) {
  const cleanUrl = String(tunnelUrl || '').trim().replace(/\/+$/, '');
  if (!cleanUrl || !/^https:\/\//i.test(cleanUrl)) return;
  if (cleanUrl === _lastPublishedTunnelUrl || _tunnelPubInFlight) return;
  _tunnelPubInFlight = true;
  const pubDir = path.join(config.dataDir, '.tunnel-pub');
  try {
    fs.rmSync(pubDir, { recursive: true, force: true });
    fs.mkdirSync(pubDir, { recursive: true });
    const payload = {
      apiUrl: cleanUrl,
      bot: config.botUsername,
      v: '188',
      ts: Date.now(),
    };
    fs.writeFileSync(path.join(pubDir, 'live-api.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    await runGitPub(['init', '-b', 'runtime-tunnel'], pubDir);
    await runGitPub(['config', 'user.name', 'StevsMedia Bot'], pubDir);
    await runGitPub(['config', 'user.email', 'bot@stevsmedia.local'], pubDir);
    await runGitPub(['add', 'live-api.json'], pubDir);
    await runGitPub(['commit', '-m', 'chore(runtime): update live tunnel pointer'], pubDir);
    await runGitPub(['push', '--force', 'git@github.com:stevsone/StevsMedia.git', 'runtime-tunnel:runtime-tunnel'], pubDir);
    _lastPublishedTunnelUrl = cleanUrl;
    console.log(`📡 Published live tunnel pointer -> runtime-tunnel/live-api.json (${cleanUrl})`);
  } catch (err) {
    console.warn('[bot] publishLiveTunnelPointer skipped:', err.message);
  } finally {
    try { fs.rmSync(pubDir, { recursive: true, force: true }); } catch {}
    _tunnelPubInFlight = false;
  }
}

function onLiveTunnelReady() {
  void syncBotProfileWithRetry(1);
  void syncAllCloudLinkedTunnelUrls();
  void publishLiveTunnelPointer(liveApiUrl);
}

function spawnPinggyTunnel() {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (url) => {
      if (settled) return;
      settled = true;
      resolve(url || '');
    };
    try {
      const child = spawn(
        'ssh',
        [
          '-p',
          '443',
          '-o',
          'StrictHostKeyChecking=no',
          '-o',
          'BatchMode=yes',
          '-o',
          'ServerAliveInterval=25',
          '-o',
          'ServerAliveCountMax=3',
          '-o',
          'ExitOnForwardFailure=yes',
          '-R',
          `0:127.0.0.1:${config.port}`,
          'a.pinggy.io',
        ],
        { stdio: ['ignore', 'pipe', 'pipe'] }
      );
      tunnelChild = child;
      let buf = '';
      let matched = '';
      const onData = async (chunk) => {
        buf += chunk.toString('utf8');
        if (matched) return;
        const m = buf.match(/https:\/\/[a-z0-9.-]+\.(?:run\.pinggy-free\.link|free\.pinggy\.(?:link|net))/i);
        if (!m) return;
        matched = m[0];
        const ok = await verifyPublicHealth(matched);
        if (ok) {
          liveApiUrl = matched;
          console.log(`🚀 Live Mini App HTTPS tunnel (Pinggy 443) -> ${liveApiUrl}`);
          onLiveTunnelReady();
          finish(liveApiUrl);
        }
      };
      child.stdout.on('data', onData);
      child.stderr.on('data', onData);
      child.on('error', () => finish(''));
      child.on('exit', () => {
        if (tunnelChild === child) {
          tunnelChild = null;
          if (!shuttingDown && !config.apiPublicUrl) {
            clearTimeout(tunnelRestartTimer);
            tunnelRestartTimer = setTimeout(() => {
              void startQuickTunnel().catch(() => {});
            }, 3500);
          }
        }
        finish('');
      });
      setTimeout(() => finish(liveApiUrl), 20000);
    } catch {
      finish('');
    }
  });
}

function spawnCloudflaredTunnel() {
  return new Promise((resolve) => {
    if (!config.cloudflaredPath || !fs.existsSync(config.cloudflaredPath)) {
      resolve('');
      return;
    }
    let settled = false;
    const finish = (url) => {
      if (settled) return;
      settled = true;
      resolve(url || '');
    };
    try {
      const child = spawn(
        config.cloudflaredPath,
        ['tunnel', '--url', `http://127.0.0.1:${config.port}`, '--protocol', 'http2', '--no-autoupdate'],
        { stdio: ['ignore', 'pipe', 'pipe'] }
      );
      tunnelChild = child;
      let candidateUrl = '';
      let probing = false;
      const onData = async (chunk) => {
        const line = chunk.toString('utf8');
        const m = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
        if (m) candidateUrl = m[0];
        if (candidateUrl && /Registered tunnel connection/i.test(line) && !probing) {
          probing = true;
          for (let attempt = 0; attempt < 7 && !settled; attempt++) {
            const ok = await verifyPublicHealth(candidateUrl);
            if (ok) {
              liveApiUrl = candidateUrl;
              console.log(`🚀 Live Mini App HTTPS tunnel (Cloudflared HTTP/2) -> ${liveApiUrl}`);
              onLiveTunnelReady();
              finish(liveApiUrl);
              return;
            }
            await new Promise((r) => setTimeout(r, 2000));
          }
        }
      };
      child.stdout.on('data', onData);
      child.stderr.on('data', onData);
      child.on('error', () => finish(''));
      child.on('exit', () => {
        if (tunnelChild === child) {
          tunnelChild = null;
          if (!shuttingDown && !config.apiPublicUrl) {
            clearTimeout(tunnelRestartTimer);
            tunnelRestartTimer = setTimeout(() => {
              void startQuickTunnel().catch(() => {});
            }, 3500);
          }
        }
        finish('');
      });
      setTimeout(() => finish(liveApiUrl), 12000);
    } catch {
      finish('');
    }
  });
}

function spawnServeoTunnel() {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (url) => {
      if (settled) return;
      settled = true;
      resolve(url || '');
    };
    try {
      const child = spawn(
        'ssh',
        [
          '-T',
          '-p',
          '443',
          '-o',
          'StrictHostKeyChecking=no',
          '-o',
          'PubkeyAuthentication=no',
          '-o',
          'PreferredAuthentications=none,keyboard-interactive,password',
          '-o',
          'ConnectTimeout=10',
          '-o',
          'ServerAliveInterval=25',
          '-o',
          'ServerAliveCountMax=3',
          '-o',
          'ExitOnForwardFailure=yes',
          '-R',
          `80:127.0.0.1:${config.port}`,
          'serveo.net',
        ],
        { stdio: ['ignore', 'pipe', 'pipe'] }
      );
      tunnelChild = child;
      let buf = '';
      let matched = '';
      const onData = async (chunk) => {
        buf += chunk.toString('utf8');
        if (matched) return;
        const m = buf.match(/https:\/\/[a-z0-9.-]+\.(?:serveo\.net|serveousercontent\.com)/i);
        if (!m) return;
        matched = m[0];
        const ok = await verifyPublicHealth(matched);
        if (ok) {
          liveApiUrl = matched;
          console.log(`🚀 Live Mini App HTTPS tunnel (Serveo 443) -> ${liveApiUrl}`);
          onLiveTunnelReady();
          finish(liveApiUrl);
        }
      };
      child.stdout.on('data', onData);
      child.stderr.on('data', onData);
      child.on('error', () => finish(''));
      child.on('exit', () => {
        if (tunnelChild === child) {
          tunnelChild = null;
          if (!shuttingDown && !config.apiPublicUrl) {
            clearTimeout(tunnelRestartTimer);
            tunnelRestartTimer = setTimeout(() => {
              void startQuickTunnel().catch(() => {});
            }, 3500);
          }
        }
        finish('');
      });
      setTimeout(() => finish(liveApiUrl), 18000);
    } catch {
      finish('');
    }
  });
}

async function startQuickTunnel() {
  if (config.apiPublicUrl) {
    liveApiUrl = config.apiPublicUrl;
    return liveApiUrl;
  }
  if (!config.autoTunnel) return liveApiUrl;
  ensureTunnelWatchdog();
  if (tunnelBusy) return liveApiUrl;
  tunnelBusy = true;
  try {
    clearTimeout(tunnelRenewTimer);
    try { tunnelChild?.kill('SIGTERM'); } catch {}
    tunnelChild = null;
    liveApiUrl = '';

    // Primary: Serveo over TCP port 443 (~2s connect, zero blocked UDP/7844 wait on VPN hosts).
    // Set PREFER_CLOUDFLARED=1 if your host has unrestricted outbound TCP/UDP 7844.
    if (process.env.PREFER_CLOUDFLARED === '1') {
      const cfUrl = await spawnCloudflaredTunnel();
      if (cfUrl) return cfUrl;
      try { tunnelChild?.kill('SIGTERM'); } catch {}
      tunnelChild = null;
    }

    const serveoUrl = await spawnServeoTunnel();
    if (serveoUrl) return serveoUrl;

    try { tunnelChild?.kill('SIGTERM'); } catch {}
    tunnelChild = null;

    if (process.env.PREFER_CLOUDFLARED !== '1') {
      const cfUrl = await spawnCloudflaredTunnel();
      if (cfUrl) return cfUrl;
      try { tunnelChild?.kill('SIGTERM'); } catch {}
      tunnelChild = null;
    }

    // Last resort: Pinggy over port 443
    const pinggyUrl = await spawnPinggyTunnel();
    if (pinggyUrl) {
      tunnelRenewTimer = setTimeout(() => {
        if (!shuttingDown && !config.apiPublicUrl) {
          console.log('🔄 Rotating Pinggy HTTPS tunnel before 60m session expiry…');
          void startQuickTunnel().catch(() => {});
        }
      }, 52 * 60 * 1000);
      tunnelRenewTimer.unref?.();
      return pinggyUrl;
    }
    return '';
  } finally {
    tunnelBusy = false;
  }
}

// Active 90-second watchdog with 2-strike debounce: avoids killing a healthy Serveo tunnel on brief VPN blips!
let _watchdogMisses = 0;
function ensureTunnelWatchdog() {
  if (tunnelWatchdogTimer || config.apiPublicUrl || !config.autoTunnel) return;
  tunnelWatchdogTimer = setInterval(async () => {
    if (shuttingDown || tunnelBusy) return;
    if (!liveApiUrl) {
      _watchdogMisses = 0;
      console.log('🩺 Tunnel watchdog: no active URL -> reconnecting…');
      void startQuickTunnel().catch(() => {});
      return;
    }
    const ok = await verifyPublicHealth(liveApiUrl);
    if (ok) {
      _watchdogMisses = 0;
      return;
    }
    _watchdogMisses++;
    if (_watchdogMisses < 2) {
      // Confirm with one retry 8s later before rotating the URL clients are using
      await new Promise((r) => setTimeout(r, 8000));
      if (await verifyPublicHealth(liveApiUrl)) {
        _watchdogMisses = 0;
        return;
      }
    }
    _watchdogMisses = 0;
    console.log(`🩺 Tunnel watchdog: ${liveApiUrl} unreachable -> rotating tunnel…`);
    void startQuickTunnel().catch(() => {});
  }, 90 * 1000);
  tunnelWatchdogTimer.unref?.();
}

// ---------------------------------------------------------------------------
// Real-Time SSE Bus (Exclusive Playback + Instant Sync across Mini App / PC)
// ---------------------------------------------------------------------------
const sseClients = new Map(); // accountKey -> Set<{ res, sessionId, deviceId }>
const latestPlaybackClaims = new Map(); // accountKey -> last claim payload

function registerSseClient(accountKey, client) {
  const key = String(accountKey || 'default').trim().toLowerCase();
  if (!sseClients.has(key)) sseClients.set(key, new Set());
  sseClients.get(key).add(client);
  return () => {
    const set = sseClients.get(key);
    if (!set) return;
    set.delete(client);
    if (set.size === 0) sseClients.delete(key);
  };
}

function broadcastEvent(accountKey, eventName, payload, excludeSessionId = '') {
  const key = String(accountKey || 'default').trim().toLowerCase();
  const set = sseClients.get(key);
  if (!set || set.size === 0) return;
  const msg = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of set) {
    if (excludeSessionId && client.sessionId === excludeSessionId) continue;
    try {
      client.res.write(msg);
    } catch {}
  }
}

setInterval(() => {
  for (const set of sseClients.values()) {
    for (const client of set) {
      try {
        client.res.write(': ping\n\n');
      } catch {}
    }
  }
}, 25000).unref();

function getAccountKeysForUser(user) {
  const keys = [];
  if (user?.id) keys.push(`tg:${user.id}`);
  if (user?.cloud?.userId) keys.push(`sb:${user.cloud.userId}`);
  return keys;
}

function decorateDownloadItem(item, baseUrl = '') {
  if (!item) return null;
  const hasAudio = item.audioId && Boolean(getPlayableAudioPath(item.audioId));
  const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, '') : '';
  const fallbackQs = new URLSearchParams();
  if (item.id) fallbackQs.set('id', String(item.id));
  if (item.title) fallbackQs.set('title', String(item.title));
  if (item.artist) fallbackQs.set('artist', String(item.artist));
  if (item.duration) fallbackQs.set('duration', String(Math.round(Number(item.duration) || 0)));
  const streamPath = hasAudio ? `/api/audio/${item.audioId}` : `/api/music/stream?${fallbackQs.toString()}`;
  return {
    ...item,
    streamPath,
    streamUrl: cleanBase ? `${cleanBase}${streamPath}` : (item.streamUrl || ''),
  };
}

function buildMergedTelegramSaved(user, baseUrl = '') {
  if (!user) return [];
  const combined = [...(user.telegramDownloads || []), ...(user.miniFavorites || [])];
  const map = new Map();
  for (const raw of combined) {
    if (!raw || typeof raw !== 'object') continue;
    const key = raw.catalogId || raw.id || `${String(raw.artist || '').toLowerCase()}::${String(raw.title || '').toLowerCase()}`;
    if (!key) continue;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, raw);
    } else {
      map.set(key, {
        ...prev,
        ...raw,
        audioId: raw.audioId || prev.audioId || '',
        thumbUrl: raw.thumbUrl || raw.cover || prev.thumbUrl || prev.cover || '',
        cover: raw.cover || raw.thumbUrl || prev.cover || prev.thumbUrl || '',
        ts: Math.max(Number(raw.ts) || 0, Number(prev.ts) || 0) || Date.now(),
      });
    }
  }
  return [...map.values()]
    .sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0))
    .slice(0, 200)
    .map((d) => decorateDownloadItem(d, baseUrl))
    .filter(Boolean);
}

function mapTelegramBotPlaylists(user) {
  return (Array.isArray(user?.playlists) ? user.playlists : []).map((playlist) => {
    const tracks = (playlist.tracks || []).map((track) => {
      const id = track.catalogId || `telegram-bot-track:${playlist.id}:${track.id}`;
      const audioUrl = track.audioId && liveApiUrl
        ? `${liveApiUrl.replace(/\/+$/, '')}/api/audio/${encodeURIComponent(track.audioId)}`
        : track.streamUrl || '';
      return {
        ...track,
        id,
        title: track.title || 'Трек из Telegram',
        artist: track.artist || 'Telegram',
        duration: Number(track.duration) || 0,
        cover: track.thumbUrl || track.cover || '',
        thumbUrl: track.thumbUrl || track.cover || '',
        url: track.url || '',
        source: track.source || 'telegram',
        audioId: track.audioId || '',
        src: audioUrl,
        streamPath: track.audioId && getPlayableAudioPath(track.audioId) ? `/api/audio/${track.audioId}` : '',
        streamUrl: audioUrl,
        skipAutoVersions: true,
      };
    });
    return {
      id: `telegram-bot:${playlist.id}`,
      source: 'telegram-bot',
      name: playlist.name || 'Плейлист Telegram',
      subtitle: `Плейлист Telegram · ${tracks.length} треков`,
      trackIds: tracks.map((track) => track.id),
      tracks,
      trackAddedAt: {},
      createdAt: playlist.createdAt || Date.now(),
    };
  });
}

async function syncTelegramFavoriteToCloud(tgId, track, saved) {
  const user = getUser(tgId);
  const trackId = String(track?.catalogId || '');
  if (!trackId || !user.cloud?.accessToken || !user.cloud?.userId) return false;
  try {
    const remote = await fetchCloudLibrary(user.cloud);
    if (remote.session) user.cloud = remote.session;
    if (!remote.ok) return false;
    const favorites = new Set(remote.favorites || []);
    if (saved) favorites.add(trackId);
    else favorites.delete(trackId);
    const existingMeta = { ...(remote.syncMeta || {}) };
    delete existingMeta.id;
    delete existingMeta.kind;
    delete existingMeta.name;
    delete existingMeta.trackIds;
    const telegramMeta = {
      ...existingMeta,
      telegramUser: {
        id: user.id,
        username: user.username || '',
        firstName: user.firstName || '',
        displayName: user.displayName || user.firstName || '',
      },
      telegramOwnerUserId: user.cloud.userId,
      telegramDownloads: buildMergedTelegramSaved(user, liveApiUrl).slice(0, 150),
      botApiUrl: liveApiUrl || existingMeta.botApiUrl || '',
      ecoConnected: typeof user.ecoConnected === 'boolean' ? user.ecoConnected : Boolean(user.cloud?.accessToken),
      appLanguage: user.lang || existingMeta.appLanguage || 'ru',
    };
    const regularPlaylists = (remote.playlists || []).filter((playlist) => playlist?.source !== 'telegram-bot');
    const result = await pushCloudLibrary(
      user.cloud,
      [...favorites],
      [...regularPlaylists, ...mapTelegramBotPlaylists(user)],
      telegramMeta,
    );
    if (result.session) user.cloud = result.session;
    user.cloudFavorites = [...favorites];
    user.cloudPlaylists = [...regularPlaylists, ...mapTelegramBotPlaylists(user)];
    scheduleSave();
    return result.ok;
  } catch (err) {
    console.warn('[bot] syncTelegramFavoriteToCloud failed:', err.message);
    return false;
  }
}

async function syncTelegramDownloadsToCloud(tgId) {
  const user = getUser(tgId);
  if (!user.cloud?.accessToken || !user.cloud?.userId) return false;
  try {
    const remote = await fetchCloudLibrary(user.cloud);
    if (remote.session) user.cloud = remote.session;
    if (!remote.ok) return false;
    user.cloudFavorites = remote.favorites || [];
    user.cloudPlaylists = remote.playlists || [];
    const existingMeta = remote.syncMeta && typeof remote.syncMeta === 'object' ? { ...remote.syncMeta } : {};
    delete existingMeta.id;
    delete existingMeta.kind;
    delete existingMeta.name;
    delete existingMeta.trackIds;

    const mergedMeta = {
      ...existingMeta,
      telegramUser: {
        id: user.id,
        username: user.username || '',
        firstName: user.firstName || '',
        displayName: user.displayName || user.firstName || '',
      },
      telegramOwnerUserId: user.cloud.userId,
      // Sync Telegram downloads for the optional "Скачанное в Telegram" card in Home ("Только для тебя") + Mini App
      telegramDownloads: buildMergedTelegramSaved(user, liveApiUrl).slice(0, 150),
      botApiUrl: liveApiUrl || existingMeta.botApiUrl || '',
      ecoConnected: typeof user.ecoConnected === 'boolean' ? user.ecoConnected : Boolean(user.cloud?.accessToken),
      appLanguage: user.lang || existingMeta.appLanguage || 'ru',
      profileAvatar: user.avatarDataUrl || existingMeta.profileAvatar || '',
      profileDisplayName: user.displayName || existingMeta.profileDisplayName || '',
      accentColor: user.accentColor || existingMeta.accentColor || '#e11d48',
    };

    const regularPlaylists = (remote.playlists || []).filter((playlist) => playlist?.source !== 'telegram-bot');
    const pushed = await pushCloudLibrary(
      user.cloud,
      remote.favorites,
      [...regularPlaylists, ...mapTelegramBotPlaylists(user)],
      mergedMeta,
    );
    if (pushed.session) user.cloud = pushed.session;
    scheduleSave();

    for (const k of getAccountKeysForUser(user)) {
      broadcastEvent(k, 'library_updated', {
        avatarUpdated: Boolean(user.avatarDataUrl),
        ts: Date.now(),
      });
    }
    return pushed.ok;
  } catch (err) {
    console.warn('[bot] syncTelegramDownloadsToCloud failed:', err.message);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Audio Delivery Helpers (Photo 9: Clean Audio FIRST, Title + Buttons BELOW!)
// ---------------------------------------------------------------------------
function buildTrackAudioMarkup(trackPayload, lang = 'ru', highlightId = '', isFav = false) {
  const s = getBotStrings(lang);
  const targetId = highlightId || trackPayload.catalogId || trackPayload.id || '';
  const favTok = putCallbackPayload({ type: 'fav_track', track: trackPayload, highlightId: targetId });
  const tok = putCallbackPayload({ type: 'addpl_pick', track: trackPayload });
  return {
    inline_keyboard: [
      [
        { text: isFav ? s.btnFavSaved : s.btnFavAdd, callback_data: `fv:${favTok}` },
        { text: s.btnAddToPlaylist, callback_data: `ap:${tok}` },
      ],
      [
        webAppButton(s.btnOpenMiniAppTrack, { tab: 'library', view: 'downloads', highlight: targetId }),
      ],
    ],
  };
}

async function sendTrackFooterCard(chatId, tgId, trackPayload, savedItem) {
  const user = getUser(tgId);
  const label = `🎵 <b>${escHtml(trackPayload.title)}</b> — ${escHtml(trackPayload.artist)}`;
  const tid = savedItem?.id || trackPayload.catalogId || trackPayload.id || '';
  const isFav = Boolean(
    tid && (user.miniFavorites || []).some((x) => (x.catalogId || x.id) === tid || (x.title === trackPayload.title && x.artist === trackPayload.artist))
  );
  await sendMessage(chatId, label, {
    reply_markup: buildTrackAudioMarkup(trackPayload, user.lang || 'ru', savedItem?.id || '', isFav),
  });
}

function notifyUserLibraryUpdated(tgId, item = null) {
  const user = getUser(tgId);
  for (const k of getAccountKeysForUser(user)) {
    broadcastEvent(k, 'library_updated', { trackId: item?.id || '', ts: Date.now() });
  }
}

async function deliverCatalogTrack(chatId, tgId, track) {
  if (!track) {
    await sendMessage(chatId, '❌ Трек не найден в каталоге.');
    return false;
  }
  const deliveryKey = `${chatId}:cat:${track.id}`;
  if (activeTrackDelivery.has(deliveryKey)) return false;
  activeTrackDelivery.add(deliveryKey);

  try {
    const cacheKey = `cat:${track.id}`;
    const cachedId = getCachedFileId(cacheKey);
    const trackPayload = {
      title: track.title,
      artist: track.artist,
      duration: track.duration,
      source: 'stevsmedia',
      catalogId: track.id,
      url: '',
      sourceKey: cacheKey,
    };

    await sendChatAction(chatId, 'upload_voice');
    // 1. Clean audio message first (Photo 9)
    const sent = await sendAudioFile(chatId, {
      fileId: cachedId || undefined,
      filePath: cachedId ? undefined : track.audioPath,
      thumbPath: cachedId ? undefined : track.coverPath,
      title: track.title,
      performer: track.artist,
      duration: track.duration,
    });
    const newFileId = sent?.audio?.file_id;
    if (newFileId) setCachedFileId(cacheKey, newFileId);
    const saved = recordDownload(tgId, { ...trackPayload, fileId: newFileId || cachedId || '' });
    // 2. Track title + [➕ В плейлист] [🎧 Открыть Mini App] cleanly below
    await sendTrackFooterCard(chatId, tgId, { ...trackPayload, fileId: newFileId || cachedId || '' }, saved);
    notifyUserLibraryUpdated(tgId, saved);
    void syncTelegramDownloadsToCloud(tgId);
    return true;
  } catch (err) {
    await sendMessage(chatId, `⚠️ Не удалось отправить «${escHtml(track.title)}»: ${escHtml(err.message)}`);
    return false;
  } finally {
    setTimeout(() => activeTrackDelivery.delete(deliveryKey), 1500);
  }
}

async function deliverExternalUrl(chatId, tgId, urlOrSearch, fallbackMeta = {}, statusMsgId = null) {
  const canonicalUrl = fallbackMeta.originalUrl || urlOrSearch;
  const sourceKey = fallbackMeta.sourceKey || normalizeSourceKey(canonicalUrl);
  const deliveryKey = `${chatId}:${sourceKey}`;
  if (activeTrackDelivery.has(deliveryKey)) return false;
  activeTrackDelivery.add(deliveryKey);

  let dl = null;
  let msgId = statusMsgId;
  try {
    const cachedId = getCachedFileId(sourceKey);
    const platform = fallbackMeta.platformLabel
      ? { id: fallbackMeta.source || 'web', label: fallbackMeta.platformLabel }
      : detectPlatform(canonicalUrl);

    if (cachedId) {
      const possibleAudioId = crypto.createHash('sha1').update(String(sourceKey)).digest('hex').slice(0, 16);
      const audioId = getPlayableAudioPath(possibleAudioId) ? possibleAudioId : '';
      const trackPayload = {
        title: fallbackMeta.overrideTitle || fallbackMeta.title || 'Трек',
        artist: fallbackMeta.overrideArtist || fallbackMeta.artist || platform.label,
        album: fallbackMeta.album || '',
        duration: fallbackMeta.duration || 0,
        source: platform.id,
        url: canonicalUrl,
        thumbUrl: fallbackMeta.thumb || fallbackMeta.thumbUrl || '',
        fileId: cachedId,
        audioId,
        sourceKey,
      };
      await sendChatAction(chatId, 'upload_voice');
      // 1. Clean audio message first
      const sentCached = await sendAudioFile(chatId, {
        fileId: cachedId,
        title: trackPayload.title,
        performer: trackPayload.artist,
        duration: trackPayload.duration,
      });
      if (!trackPayload.duration && sentCached?.audio?.duration) {
        trackPayload.duration = Number(sentCached.audio.duration) || 0;
      }
      const saved = recordDownload(tgId, trackPayload);
      // 2. Title + action buttons cleanly below
      await sendTrackFooterCard(chatId, tgId, trackPayload, saved);
      notifyUserLibraryUpdated(tgId, saved);
      void syncTelegramDownloadsToCloud(tgId);
      if (statusMsgId) await deleteMessage(chatId, statusMsgId);
      return true;
    }

    const dlNotice = fallbackMeta.overrideTitle
      ? `⏳ Скачиваю <b>${escHtml(fallbackMeta.overrideTitle)}</b> — ${escHtml(fallbackMeta.overrideArtist || platform.label)}…\n<i>Вшиваю обложку и ID3-теги (MP3)</i>`
      : `⏳ Скачиваю аудио с <b>${escHtml(platform.label)}</b>…\n<i>Конвертирую в MP3 + обложка и ID3</i>`;
    if (!msgId) {
      const m = await sendMessage(chatId, dlNotice);
      msgId = m?.message_id || null;
    } else {
      await editMessageText(chatId, msgId, dlNotice);
    }

    await sendChatAction(chatId, 'upload_voice');
    dl = await downloadAudioMp3(urlOrSearch, fallbackMeta);
    if (msgId) {
      await editMessageText(
        chatId,
        msgId,
        `📤 Отправляю MP3: <b>${escHtml(dl.title)}</b> — ${escHtml(dl.artist)}…`
      );
    }

    const finalKey = dl.sourceKey || sourceKey;
    const audioId = storePlayableAudioCopy(finalKey, dl.mp3Path);

    const trackPayload = {
      title: dl.title,
      artist: dl.artist,
      album: dl.album || '',
      duration: dl.duration,
      source: dl.source,
      url: dl.url,
      thumbUrl: dl.thumbUrl || '',
      audioId,
      sourceKey: finalKey,
    };
    // 1. Clean audio message first (Photo 9)
    const sent = await sendAudioFile(chatId, {
      filePath: dl.mp3Path,
      thumbPath: dl.thumbPath,
      title: dl.title,
      performer: dl.artist,
      duration: dl.duration,
    });
    const fileId = sent?.audio?.file_id;
    if (!trackPayload.duration && sent?.audio?.duration) {
      trackPayload.duration = Number(sent.audio.duration) || 0;
    }
    if (fileId) {
      setCachedFileId(finalKey, fileId);
      if (sourceKey !== finalKey) setCachedFileId(sourceKey, fileId);
    }
    const saved = recordDownload(tgId, { ...trackPayload, fileId: fileId || '' });
    // 2. Title + [➕ В плейлист] [🎧 Открыть Mini App] cleanly below
    await sendTrackFooterCard(chatId, tgId, { ...trackPayload, fileId: fileId || '' }, saved);
    notifyUserLibraryUpdated(tgId, saved);
    void syncTelegramDownloadsToCloud(tgId);
    if (msgId) await deleteMessage(chatId, msgId);
    return true;
  } catch (err) {
    const errText = `❌ Не удалось скачать аудио:\n<code>${escHtml(String(err.message || err).slice(0, 320))}</code>`;
    if (msgId) await editMessageText(chatId, msgId, errText);
    else await sendMessage(chatId, errText);
    return false;
  } finally {
    dl?.cleanup?.();
    setTimeout(() => activeTrackDelivery.delete(deliveryKey), 1500);
  }
}

async function downloadTrackToMiniAppOnly(tgId, rawTrack = {}, publicBase = '') {
  const track = rawTrack && typeof rawTrack === 'object' ? rawTrack : {};
  const catId = String(track.catalogId || '').trim();
  if (catId) {
    const cat = getCatalogTrackById(catId);
    if (cat) {
      const saved = recordDownload(tgId, {
        title: cat.title,
        artist: cat.artist,
        album: cat.album || '',
        duration: cat.duration || 0,
        source: 'stevsmedia',
        catalogId: cat.id,
        url: '',
        thumbUrl: track.thumbUrl || track.cover || '',
        fileId: getCachedFileId(`cat:${cat.id}`) || '',
        sourceKey: `cat:${cat.id}`,
      });
      notifyUserLibraryUpdated(tgId, saved);
      void syncTelegramDownloadsToCloud(tgId);
      return { ok: true, alreadyCached: true, track: decorateDownloadItem(saved, publicBase) };
    }
  }

  const existing = findUserDownloadedTrack(tgId, track);
  if (existing && existing.audioId && getPlayableAudioPath(existing.audioId)) {
    const saved = recordDownload(tgId, {
      ...existing,
      title: existing.title || track.title,
      artist: existing.artist || track.artist,
      thumbUrl: existing.thumbUrl || track.thumbUrl || track.cover || track.thumb || '',
    });
    notifyUserLibraryUpdated(tgId, saved);
    void syncTelegramDownloadsToCloud(tgId);
    return { ok: true, alreadyCached: true, track: decorateDownloadItem(saved, publicBase) };
  }

  const { deliveryTarget, meta } = prepareTrackDeliveryMeta(track);
  if (!deliveryTarget) {
    throw new Error('Недостаточно данных для скачивания трека.');
  }

  let dl = null;
  try {
    dl = await downloadAudioMp3(deliveryTarget, meta);
    const finalKey = dl.sourceKey || meta.sourceKey || normalizeSourceKey(dl.url || deliveryTarget);
    const audioId = storePlayableAudioCopy(finalKey, dl.mp3Path);
    const cachedFileId = existing?.fileId || getCachedFileId(finalKey) || (meta.sourceKey ? getCachedFileId(meta.sourceKey) : '') || '';
    const saved = recordDownload(tgId, {
      title: dl.title,
      artist: dl.artist,
      album: dl.album || '',
      duration: dl.duration,
      source: dl.source,
      url: dl.url,
      thumbUrl: dl.thumbUrl || track.thumbUrl || track.cover || track.thumb || '',
      audioId,
      fileId: cachedFileId,
      sourceKey: finalKey,
    });
    notifyUserLibraryUpdated(tgId, saved);
    void syncTelegramDownloadsToCloud(tgId);
    return { ok: true, alreadyCached: false, track: decorateDownloadItem(saved, publicBase) };
  } finally {
    dl?.cleanup?.();
  }
}

async function sendTrackToChatInstant(tgId, rawTrack = {}) {
  const track = rawTrack && typeof rawTrack === 'object' ? rawTrack : {};
  const catId = String(track.catalogId || '').trim();
  if (catId) {
    const cat = getCatalogTrackById(catId);
    if (cat) {
      await deliverCatalogTrack(tgId, tgId, cat);
      return { ok: true, instant: true, message: `Отправлено в чат: «${cat.title}»!` };
    }
  }

  const existing = findUserDownloadedTrack(tgId, track);
  const canonicalUrl = track.originalUrl || track.url || existing?.url || '';
  const sourceKey =
    track.sourceKey ||
    existing?.sourceKey ||
    (canonicalUrl ? normalizeSourceKey(canonicalUrl) : '');
  const resolvedFileId =
    track.fileId ||
    existing?.fileId ||
    (sourceKey ? getCachedFileId(sourceKey) : '') ||
    '';
  const resolvedAudioId = track.audioId || existing?.audioId || '';
  const localAudioPath = resolvedAudioId ? getPlayableAudioPath(resolvedAudioId) : '';

  const deliveryKey = `instant:${tgId}:${sourceKey || resolvedAudioId || track.id || track.title || ''}`;
  if (activeTrackDelivery.has(deliveryKey)) {
    return { ok: true, instant: true, message: 'Уже отправляется в чат!' };
  }

  const mergedPayload = {
    title: track.title || existing?.title || 'Трек',
    artist: track.artist || existing?.artist || 'StevsMedia',
    album: track.album || existing?.album || '',
    duration: Number(track.duration || existing?.duration) || 0,
    source: track.source || existing?.source || 'telegram',
    url: canonicalUrl,
    thumbUrl: track.thumbUrl || track.cover || track.thumb || existing?.thumbUrl || '',
    audioId: resolvedAudioId,
    sourceKey,
  };

  // Fast Path 1: Instant Telegram file_id resend (~0.2s, zero download!)
  if (resolvedFileId) {
    activeTrackDelivery.add(deliveryKey);
    try {
      await sendChatAction(tgId, 'upload_voice');
      const sent = await sendAudioFile(tgId, {
        fileId: resolvedFileId,
        title: mergedPayload.title,
        performer: mergedPayload.artist,
        duration: mergedPayload.duration,
      });
      if (!mergedPayload.duration && sent?.audio?.duration) {
        mergedPayload.duration = Number(sent.audio.duration) || 0;
      }
      const saved = recordDownload(tgId, { ...mergedPayload, fileId: resolvedFileId });
      await sendTrackFooterCard(tgId, tgId, { ...mergedPayload, fileId: resolvedFileId }, saved);
      notifyUserLibraryUpdated(tgId, saved);
      void syncTelegramDownloadsToCloud(tgId);
      return { ok: true, instant: true, message: `✈️ Отправлено в чат: «${mergedPayload.title}»!` };
    } finally {
      setTimeout(() => activeTrackDelivery.delete(deliveryKey), 1500);
    }
  }

  // Fast Path 2: Local MP3 already downloaded in Mini App (uploads from disk in ~1s & caches file_id!)
  if (localAudioPath) {
    activeTrackDelivery.add(deliveryKey);
    try {
      await sendChatAction(tgId, 'upload_voice');
      const sent = await sendAudioFile(tgId, {
        filePath: localAudioPath,
        title: mergedPayload.title,
        performer: mergedPayload.artist,
        duration: mergedPayload.duration,
      });
      const newFileId = sent?.audio?.file_id || '';
      if (!mergedPayload.duration && sent?.audio?.duration) {
        mergedPayload.duration = Number(sent.audio.duration) || 0;
      }
      if (newFileId && sourceKey) setCachedFileId(sourceKey, newFileId);
      const saved = recordDownload(tgId, { ...mergedPayload, fileId: newFileId });
      await sendTrackFooterCard(tgId, tgId, { ...mergedPayload, fileId: newFileId }, saved);
      notifyUserLibraryUpdated(tgId, saved);
      void syncTelegramDownloadsToCloud(tgId);
      return { ok: true, instant: true, message: `✈️ Отправлено в чат: «${mergedPayload.title}»!` };
    } finally {
      setTimeout(() => activeTrackDelivery.delete(deliveryKey), 1500);
    }
  }

  // Path 3: Not yet downloaded — download MP3, save to Mini App AND deliver to chat!
  const { deliveryTarget, meta } = prepareTrackDeliveryMeta(track);
  if (!deliveryTarget) {
    throw new Error('Не удалось определить источник трека.');
  }
  void deliverExternalUrl(tgId, tgId, deliveryTarget, meta);
  return {
    ok: true,
    instant: false,
    message: `⏳ Скачиваю «${mergedPayload.title}» — скоро прилетит в чат и сохранится в Mini App!`,
  };
}

// ---------------------------------------------------------------------------
// Search, URL Handling & Clean Downloader-First Menus
// ---------------------------------------------------------------------------
function prepareTrackDeliveryMeta(tr = {}, fallbackPlatform = '') {
  const title = tr.overrideTitle || tr.title || '';
  const artist = tr.overrideArtist || tr.artist || '';
  const source = tr.source || '';
  const platformLabel =
    tr.platformLabel ||
    (source === 'spotify'
      ? 'Spotify'
      : source === 'apple_music'
        ? 'Apple Music'
        : source === 'yandex'
          ? 'Яндекс Музыка'
          : fallbackPlatform || '');
  const rawUrl = String(tr.url || '').trim();
  const resolvedSearchQuery =
    String(tr.searchQuery || '').replace(/\s+audio$/i, '').trim() ||
    (['spotify', 'apple_music', 'yandex'].includes(source) && artist && title ? `${artist} - ${title}` : '');
  const thumb = tr.thumb || tr.thumbUrl || '';
  const meta = {
    overrideTitle: title || undefined,
    overrideArtist: artist || undefined,
    artists: Array.isArray(tr.artists) ? tr.artists : undefined,
    album: tr.album || '',
    duration: Number(tr.duration) || 0,
    thumb,
    preferOriginalThumb: Boolean(tr.preferOriginalThumb || thumb),
    searchQuery: resolvedSearchQuery,
    originalUrl: tr.originalUrl || (rawUrl && /^https?:\/\//i.test(rawUrl) ? rawUrl : ''),
    source: source || undefined,
    platformLabel: platformLabel || undefined,
  };
  if (meta.originalUrl) meta.sourceKey = tr.sourceKey || normalizeSourceKey(meta.originalUrl);
  const deliveryTarget =
    meta.searchQuery && ['spotify', 'apple_music', 'yandex'].includes(source)
      ? (meta.originalUrl || `ytsearch1:${meta.searchQuery}`)
      : rawUrl || (meta.searchQuery ? `ytsearch1:${meta.searchQuery}` : '');
  return { deliveryTarget, meta };
}

async function renderSearchResults(chatId, query, source = 'sp', editMsgId = null) {
  const cleanQ = String(query || '').trim();
  if (!cleanQ) {
    await sendMessage(
      chatId,
      '🔎 Напиши название трека или артиста (например: <code>Kordhell Murder</code>, <code>Gta QMIIR</code>, <code>BONES HDMI</code>) — или скинь ссылку Spotify / YouTube / SoundCloud / Apple Music / Яндекс Музыка.'
    );
    return;
  }

  let activeSource = source === 'all' ? 'sp' : source;
  let items = [];

  if (activeSource === 'auto') {
    const smHits = searchCatalog(cleanQ, 8);
    if (smHits.length > 0) {
      activeSource = 'sm';
      items = smHits.map((t) => ({
        kind: 'catalog',
        id: t.id,
        title: t.title,
        artist: t.artist,
        duration: t.duration,
        source: 'stevsmedia',
      }));
    } else {
      activeSource = 'sp';
    }
  } else if (activeSource === 'sm') {
    items = searchCatalog(cleanQ, 8).map((t) => ({
      kind: 'catalog',
      id: t.id,
      title: t.title,
      artist: t.artist,
      duration: t.duration,
      source: 'stevsmedia',
    }));
  }

  let statusId = editMsgId;
  if (activeSource === 'sp' || activeSource === 'yt' || activeSource === 'sc') {
    const srcLabel =
      activeSource === 'sp' ? 'Spotify' : activeSource === 'sc' ? 'SoundCloud' : 'YouTube / YT Music';
    const loadingText = `🔍 Ищу «<b>${escHtml(cleanQ)}</b>» в ${srcLabel}…`;
    if (statusId) await editMessageText(chatId, statusId, loadingText);
    else {
      const m = await sendMessage(chatId, loadingText);
      statusId = m?.message_id || null;
    }
    try {
      const ext = await searchExternal(cleanQ, activeSource, 8);
      items = ext.map((t) => ({
        kind: 'url',
        id: t.id,
        title: t.title,
        artist: t.artist,
        album: t.album || '',
        duration: t.duration,
        url: t.url,
        searchQuery: t.searchQuery || '',
        thumb: t.thumb || t.thumbUrl || '',
        preferOriginalThumb: Boolean(t.preferOriginalThumb || t.thumb),
        source: t.source,
        platformLabel: t.platformLabel || '',
      }));
    } catch (err) {
      const failText = `⚠️ Поиск временно недоступен: <code>${escHtml(err.message.slice(0, 180))}</code>`;
      if (statusId) await editMessageText(chatId, statusId, failText);
      else await sendMessage(chatId, failText);
      return;
    }
  }

  const srcBadge =
    activeSource === 'sm'
      ? '💎 Каталог StevsMedia'
      : activeSource === 'sp'
        ? '🟢 Spotify (студийный поиск)'
        : activeSource === 'sc'
          ? '🟠 SoundCloud'
          : '🔴 YouTube / YT Music';

  const keyboard = [];
  keyboard.push([webAppButton('⬇️ Открыть в Mini App', { tab: 'download', q: cleanQ })]);

  for (const item of items) {
    const tok = putCallbackPayload({ type: 'dl_item', item });
    const dur = item.duration ? ` (${formatDuration(item.duration)})` : '';
    const label = `${item.title} — ${item.artist}${dur}`.slice(0, 58);
    keyboard.push([{ text: `⬇️ ${label}`, callback_data: `tr:${tok}` }]);
  }

  const text = items.length
    ? `<b>Результаты для «${escHtml(cleanQ)}»</b>\nНажми на трек, чтобы сразу скачать MP3:`
    : `<b>Результаты для «${escHtml(cleanQ)}»</b>\nНичего не нашлось. Попробуй уточнить название или просто скинь ссылку из Spotify / YouTube / SoundCloud / Apple Music / Яндекс Музыки.`;

  if (statusId) {
    await editMessageText(chatId, statusId, text, { reply_markup: { inline_keyboard: keyboard } });
  } else {
    await sendMessage(chatId, text, { reply_markup: { inline_keyboard: keyboard } });
  }
}

async function renderExternalPlaylistPage(chatId, msgId, plTok, page = 0) {
  const payload = getCallbackPayload(plTok);
  const tracks = Array.isArray(payload?.tracks) ? payload.tracks : [];
  if (!tracks.length) {
    const expired = '⏳ Срок действия списка истёк — скинь ссылку на плейлист ещё раз.';
    if (msgId) await editMessageText(chatId, msgId, expired);
    else await sendMessage(chatId, expired);
    return;
  }

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(tracks.length / pageSize));
  const curPage = Math.max(0, Math.min(totalPages - 1, Number(page) || 0));
  const start = curPage * pageSize;
  const pageTracks = tracks.slice(start, start + pageSize);

  const keyboard = [];
  for (let i = 0; i < pageTracks.length; i++) {
    const idx = start + i;
    const tr = pageTracks[i];
    const dur = tr.duration ? ` (${formatDuration(tr.duration)})` : '';
    keyboard.push([
      {
        text: `${idx + 1}. 🎵 ${tr.title} — ${tr.artist}${dur}`.slice(0, 60),
        callback_data: `pt:${idx}:${plTok}`,
      },
    ]);
  }

  if (totalPages > 1) {
    const navRow = [];
    if (curPage > 0) navRow.push({ text: '⬅️ Назад', callback_data: `pp:${curPage - 1}:${plTok}` });
    navRow.push({ text: `📄 ${curPage + 1} / ${totalPages}`, callback_data: 'noop' });
    if (curPage < totalPages - 1) navRow.push({ text: 'Далее ➡️', callback_data: `pp:${curPage + 1}:${plTok}` });
    keyboard.push(navRow);
  }

  if (tracks.length > pageSize) {
    keyboard.push([
      { text: `⬇️ Скачать стр. (${pageTracks.length})`, callback_data: `pd:page:${curPage}:${plTok}` },
      { text: `⬇️ Скачать всё (${Math.min(100, tracks.length)})`, callback_data: `pd:all:${plTok}` },
    ]);
  } else {
    keyboard.push([{ text: `⬇️ Скачать весь плейлист (${tracks.length})`, callback_data: `pd:all:${plTok}` }]);
  }

  keyboard.push([
    { text: '📂 Сохранить в боте', callback_data: `ps:${plTok}` },
    webAppButton('🎧 Весь список в Mini App', { tab: 'search', pl: plTok }),
  ]);

  const trackLines = pageTracks
    .map((tr, i) => {
      const num = start + i + 1;
      const dur = tr.duration ? ` · <i>${formatDuration(tr.duration)}</i>` : '';
      return `<b>${num}.</b> ${escHtml(tr.title)} — ${escHtml(tr.artist)}${dur}`;
    })
    .join('\n');

  const header = `📂 <b>${escHtml(payload.title || 'Плейлист')}</b>\nИсточник: <b>${escHtml(payload.platform || 'Музыка')}</b> · треков: <b>${tracks.length}</b>${totalPages > 1 ? ` · стр. <b>${curPage + 1}/${totalPages}</b>` : ''}\n\n${trackLines}\n\nНажми на трек, скачай страницу/весь список или открой всё сразу в Mini App:`;

  if (msgId) {
    await editMessageText(chatId, msgId, header, { reply_markup: { inline_keyboard: keyboard } });
  } else {
    await sendMessage(chatId, header, { reply_markup: { inline_keyboard: keyboard } });
  }
}

async function handleIncomingUrl(chatId, tgId, rawUrl, addToPlaylistId = null) {
  const platform = detectPlatform(rawUrl);
  const statusMsg = await sendMessage(
    chatId,
    `🔎 Проверяю ссылку <b>${escHtml(platform.label)}</b>…`
  );
  const msgId = statusMsg?.message_id || null;

  try {
    const info = await inspectUrl(rawUrl);

    if (info.kind === 'resolved_stream' && info.track) {
      if (addToPlaylistId) {
        const res = addTrackToUserPlaylist(tgId, addToPlaylistId, {
          title: info.track.title,
          artist: info.track.artist,
          duration: info.track.duration,
          source: info.track.source || info.platform.id,
          url: info.track.url,
          thumbUrl: info.track.thumb || '',
        });
        if (res.ok) void syncTelegramDownloadsToCloud(tgId);
        setPending(tgId, null);
        if (res.ok) {
          await editMessageText(
            chatId,
            msgId,
            `✅ Трек <b>${escHtml(info.track.title)}</b> — ${escHtml(info.track.artist)} добавлен в плейлист «<b>${escHtml(res.playlist.name)}</b>»!`
          );
        }
        return;
      }

      await editMessageText(
        chatId,
        msgId,
        `🎧 Распознал трек из <b>${escHtml(info.platform.label)}</b>:\n<b>${escHtml(info.track.title)}</b> — ${escHtml(info.track.artist)}\n<i>Ищу лучшее аудио, вшиваю оригинальную обложку и ID3…</i>`
      );
      await deliverExternalUrl(
        chatId,
        tgId,
        info.track.url || `ytsearch1:${info.track.searchQuery || `${info.track.artist} - ${info.track.title}`}`,
        {
          overrideTitle: info.track.title,
          overrideArtist: info.track.artist,
          artists: info.track.artists || [],
          album: info.track.album || '',
          duration: info.track.duration || 0,
          thumb: info.track.thumb || '',
          preferOriginalThumb: true,
          searchQuery: info.track.searchQuery || `${info.track.artist} - ${info.track.title}`,
          originalUrl: info.track.url,
          source: info.track.source || info.platform.id,
          platformLabel: info.platform.label,
          sourceKey: normalizeSourceKey(info.track.url),
        },
        msgId
      );
      return;
    }

    if (info.kind === 'spotify_fallback') {
      if (info.spotifyInfo?.query) {
        const q = info.spotifyInfo.query;
        await editMessageText(
          chatId,
          msgId,
          `🎧 Распознал трек из <b>Spotify</b>:\n<b>${escHtml(q)}</b>\n<i>Скачиваю MP3 автоматически…</i>`
        );
        await deliverExternalUrl(
          chatId,
          tgId,
          rawUrl,
          {
            overrideTitle: info.spotifyInfo.title || q,
            overrideArtist: info.spotifyInfo.artist || 'Spotify',
            searchQuery: q,
            originalUrl: rawUrl,
            source: 'spotify',
            platformLabel: 'Spotify',
            sourceKey: normalizeSourceKey(rawUrl),
          },
          msgId
        );
      } else {
        await editMessageText(
          chatId,
          msgId,
          '🎧 Не удалось извлечь метаданные Spotify (возможно, приватный плейлист). Просто напиши название трека в чат — я сразу найду и скачаю MP3!'
        );
      }
      return;
    }

    if (info.kind === 'track') {
      const tr = info.track || info.tracks?.[0] || info;
      const targetUrl = tr.url || info.url || rawUrl;
      const trackMeta = {
        ...tr,
        title: tr.title || info.title || 'Трек',
        artist: tr.artist || info.artist || info.platform?.label || platform.label,
        duration: Number(tr.duration || info.duration) || 0,
        thumb: tr.thumb || tr.thumbUrl || info.thumb || info.thumbUrl || '',
        url: targetUrl,
        source: tr.source || info.platform?.id || platform.id,
        platformLabel: info.platform?.label || platform.label,
      };
      if (addToPlaylistId) {
        const res = addTrackToUserPlaylist(tgId, addToPlaylistId, {
          title: trackMeta.title,
          artist: trackMeta.artist,
          duration: trackMeta.duration,
          source: trackMeta.source,
          url: targetUrl,
          thumbUrl: trackMeta.thumb,
        });
        if (res.ok) void syncTelegramDownloadsToCloud(tgId);
        setPending(tgId, null);
        if (res.ok) {
          await editMessageText(
            chatId,
            msgId,
            `✅ Трек <b>${escHtml(trackMeta.title)}</b> — ${escHtml(trackMeta.artist)} добавлен в плейлист «<b>${escHtml(res.playlist.name)}</b>»!`
          );
        }
        return;
      }
      await deliverExternalUrl(chatId, tgId, targetUrl, trackMeta, msgId);
      return;
    }

    if (info.kind === 'playlist') {
      const plTracks = Array.isArray(info.tracks) ? info.tracks : [];
      if (!plTracks.length) {
        throw new Error('Плейлист пустой или недоступен (возможно, приватный).');
      }
      if (plTracks.length === 1 && !addToPlaylistId) {
        const only = plTracks[0];
        const { deliveryTarget, meta } = prepareTrackDeliveryMeta(only, info.platform?.label || platform.label);
        await deliverExternalUrl(chatId, tgId, deliveryTarget, meta, msgId);
        return;
      }
      const plTok = putCallbackPayload({
        type: 'ext_playlist',
        title: info.title || `Плейлист ${info.platform?.label || platform.label}`,
        platform: info.platform?.label || platform.label,
        url: info.url || rawUrl,
        thumb: info.thumb || plTracks[0]?.thumb || '',
        tracks: plTracks,
      });
      await renderExternalPlaylistPage(chatId, msgId, plTok, 0);
      return;
    }

    throw new Error('Не удалось распознать трек или плейлист по этой ссылке.');
  } catch (err) {
    await editMessageText(
      chatId,
      msgId,
      `❌ Не удалось обработать ссылку:\n<code>${escHtml(String(err.message || err).slice(0, 300))}</code>`
    );
  }
}

async function sendLanguageMenu(chatId, tgId, editMsgId = null) {
  const user = getUser(tgId);
  const s = getBotStrings(user.lang || 'ru');
  const rows = [];
  for (let i = 0; i < BOT_LANGUAGES.length; i += 2) {
    const chunk = BOT_LANGUAGES.slice(i, i + 2).map((l) => ({
      text: `${l.flag} ${l.label}${user.lang === l.code ? ' ✓' : ''}`,
      callback_data: `setlang:${l.code}`,
    }));
    rows.push(chunk);
  }
  rows.push([{ text: '← Menu', callback_data: 'menu:start' }]);
  const opts = { reply_markup: { inline_keyboard: rows } };
  if (editMsgId) await editMessageText(chatId, editMsgId, s.langTitle, opts);
  else await sendMessage(chatId, s.langTitle, opts);
}

async function sendStartMenu(chatId, tgId, tgUser, editMsgId = null) {
  const user = getUser(tgId, tgUser);
  const s = getBotStrings(user.lang || 'ru');
  const caption = s.startCaption;
  const curLang = BOT_LANGUAGES.find((l) => l.code === (user.lang || 'ru')) || BOT_LANGUAGES[0];

  const markup = {
    inline_keyboard: [
      [webAppButton(s.btnOpenMiniApp, { tab: 'search' })],
      [
        webAppButton(s.btnLibrary, { tab: 'library' }),
        { text: s.btnShazam, callback_data: 'menu:shazam' },
      ],
      [
        { text: `${curLang.flag} ${s.btnLang}`, callback_data: 'menu:lang' },
        { text: s.btnSite, url: config.platformWebUrl },
      ],
    ],
  };

  if (editMsgId) {
    await editMessageText(chatId, editMsgId, caption, { reply_markup: markup });
    return;
  }
  if (fs.existsSync(START_BANNER_PATH)) {
    await sendPhotoFile(chatId, { filePath: START_BANNER_PATH, caption, reply_markup: markup });
  } else {
    await sendMessage(chatId, caption, { reply_markup: markup });
  }
}

async function handleMinimalChatSearch(chatId, tgId, query) {
  const cleanQ = String(query || '').trim();
  if (!cleanQ) return;
  const user = getUser(tgId);
  const s = getBotStrings(user.lang || 'ru');
  recordUserSearch(tgId, cleanQ);
  await sendMessage(chatId, s.searchResultsFor(escHtml(cleanQ)), {
    reply_markup: {
      inline_keyboard: [[webAppButton(s.btnSearchOpen, { tab: 'search', q: cleanQ })]],
    },
  });
}

async function handleIncomingShazamMedia(chatId, tgId, mediaObj, ext = 'ogg') {
  if (!mediaObj?.file_id) return;
  if (Number(mediaObj.file_size || 0) > 18 * 1024 * 1024) {
    await sendMessage(chatId, '⚠️ Файл слишком большой для распознавания. Отправь отрывок до 15 МБ (5–15 секунд достаточно).');
    return;
  }
  const statusMsg = await sendMessage(chatId, '🎙 <b>Слушаю отрывок через Shazam…</b>');
  const msgId = statusMsg?.message_id || null;
  const tmpFile = path.join(config.tmpDir, `tg-shz-${Date.now().toString(36)}.${ext}`);
  try {
    await sendChatAction(chatId, 'typing');
    await downloadTelegramFile(mediaObj.file_id, tmpFile);
    const res = await recognizeAudioFile(tmpFile, 'ru');
    if (!res.ok || !res.track) {
      await editMessageText(chatId, msgId, `❌ ${escHtml(res.error || 'Не удалось распознать трек.')}`);
      return;
    }
    const tr = res.track;
    const dlTok = putCallbackPayload({
      type: 'dl_item',
      item: {
        kind: 'url',
        url: `ytsearch1:${tr.searchQuery}`,
        title: tr.title,
        artist: tr.artist,
        album: tr.album || '',
        thumb: tr.cover || '',
        preferOriginalThumb: true,
        overrideTitle: tr.title,
        overrideArtist: tr.artist,
        source: 'shazam',
        platformLabel: 'Shazam',
      },
    });
    await editMessageText(
      chatId,
      msgId,
      `🎙 <b>Shazam распознал трек!</b>\n\n🎵 <b>${escHtml(tr.title)}</b> — ${escHtml(tr.artist)}${tr.album ? `\n💿 <i>${escHtml(tr.album)}</i>` : ''}`,
      {
        reply_markup: {
          inline_keyboard: [
            [{ text: '⬇️ Скачать MP3 в чат', callback_data: `tr:${dlTok}` }],
            [webAppButton('🎵 В Mini App', { tab: 'search', q: `${tr.artist} ${tr.title}` })],
          ],
        },
      }
    );
  } catch (err) {
    await editMessageText(chatId, msgId, `❌ Ошибка Shazam: <code>${escHtml(String(err.message || err).slice(0, 180))}</code>`);
  } finally {
    try { fs.rmSync(tmpFile, { force: true }); } catch {}
  }
}

async function sendLinkCodeMessage(chatId, tgId, tgUser) {
  const { code } = createLinkCode(tgId, tgUser);
  await sendMessage(
    chatId,
    [
      `🔗 <b>Код привязки StevsMedia:</b> <code>${code}</code>`,
      '',
      `1. Открой <b>StevsMedia</b> на ПК или в браузере`,
      `2. Перейди в <b>Настройки → Привязать Telegram</b>`,
      `3. Введи код <code>${code}</code>`,
      '',
      `<i>Код одноразовый и действует 10 минут. После привязки «Скачанное в Telegram», избранное и плейлисты будут автоматически синхронизироваться.</i>`,
    ].join('\n')
  );
}

async function sendPlaylistsView(chatId, tgId, editMsgId = null) {
  const user = getUser(tgId);
  const keyboard = [];

  if ((user.telegramDownloads || []).length > 0) {
    keyboard.push([
      {
        text: `⬇️ Скачанное в Telegram (${user.telegramDownloads.length})`,
        callback_data: 'cpl:tgdownloads',
      },
    ]);
  }
  if (user.cloud?.email && user.cloudFavorites.length > 0) {
    keyboard.push([
      {
        text: `❤️ Любимые StevsMedia (${user.cloudFavorites.length})`,
        callback_data: 'cpl:favorites',
      },
    ]);
  }
  for (const cp of (user.cloudPlaylists || []).slice(0, 8)) {
    const tok = putCallbackPayload({ type: 'cloud_pl', playlist: cp });
    keyboard.push([
      {
        text: `☁️ ${cp.name} (${(cp.trackIds || []).length} тр.)`,
        callback_data: `cpl:${tok}`,
      },
    ]);
  }

  for (const pl of (user.playlists || []).slice(0, 12)) {
    keyboard.push([
      {
        text: `📂 ${pl.name} (${pl.tracks.length} тр.)`,
        callback_data: `upl:open:${pl.id}`,
      },
    ]);
  }

  keyboard.push([
    { text: '➕ Создать плейлист', callback_data: 'menu:newpl' },
    webAppButton('📱 В Mini App', { tab: 'library' }),
  ]);
  keyboard.push([{ text: '← Главное меню', callback_data: 'menu:start' }]);

  const lines = ['📂 <b>Моя медиатека и плейлисты</b>'];
  if (user.cloud?.email) {
    lines.push(`● Синхронизировано с ПК: <b>${escHtml(user.cloud.email)}</b>`);
  }
  if (
    !(user.telegramDownloads || []).length &&
    !user.playlists.length &&
    !user.cloudPlaylists.length &&
    !user.cloudFavorites.length
  ) {
    lines.push('\nПока пусто. Скинь ссылку на трек или плейлист с YouTube, SoundCloud, Spotify или Apple Music!');
  } else {
    lines.push('\nВыбери раздел, чтобы открыть треки или скачать в чат:');
  }

  const text = lines.join('\n');
  if (editMsgId) await editMessageText(chatId, editMsgId, text, { reply_markup: { inline_keyboard: keyboard } });
  else await sendMessage(chatId, text, { reply_markup: { inline_keyboard: keyboard } });
}

async function sendUserPlaylistDetail(chatId, tgId, playlistId, editMsgId = null) {
  const user = getUser(tgId);
  const pl = user.playlists.find((p) => p.id === playlistId);
  if (!pl) {
    await sendPlaylistsView(chatId, tgId, editMsgId);
    return;
  }

  const keyboard = [];
  if (pl.tracks.length > 0) {
    keyboard.push([
      {
        text: `⬇️ Скачать весь плейлист в чат (${Math.min(20, pl.tracks.length)} тр.)`,
        callback_data: `upl:dlall:${pl.id}`,
      },
    ]);
    for (const tr of pl.tracks.slice(0, 10)) {
      const tok = putCallbackPayload({
        type: 'dl_item',
        item: tr.catalogId
          ? { kind: 'catalog', id: tr.catalogId, title: tr.title, artist: tr.artist, duration: tr.duration }
          : { kind: 'url', url: tr.url, title: tr.title, artist: tr.artist, duration: tr.duration },
      });
      keyboard.push([{ text: `🎵 ${tr.title} — ${tr.artist}`.slice(0, 58), callback_data: `tr:${tok}` }]);
    }
  }
  keyboard.push([
    { text: '➕ Добавить по ссылке', callback_data: `upl:addurl:${pl.id}` },
    { text: '🗑 Удалить', callback_data: `upl:del:${pl.id}` },
  ]);
  keyboard.push([{ text: '← Назад к плейлистам', callback_data: 'menu:playlists' }]);

  const text = [
    `📂 <b>${escHtml(pl.name)}</b>`,
    `Треков: <b>${pl.tracks.length}</b>`,
    pl.tracks.length
      ? '\nНажми на трек для отправки или скачай весь плейлист целиком:'
      : '\nПлейлист пуст. Нажми «➕ Добавить по ссылке» или кнопку «➕ В плейлист» под любым скачанным треком!',
  ].join('\n');

  if (editMsgId) await editMessageText(chatId, editMsgId, text, { reply_markup: { inline_keyboard: keyboard } });
  else await sendMessage(chatId, text, { reply_markup: { inline_keyboard: keyboard } });
}

async function syncUserCloud(chatId, tgId, silent = false) {
  const user = getUser(tgId);
  if (!user.cloud?.accessToken) {
    if (!silent) {
      await sendMessage(
        chatId,
        '🔐 Для синхронизации с платформой StevsMedia отправь свой <b>Gmail</b> через /login или войди во вкладке «StevsMedia» внутри Mini App.',
        {
          reply_markup: {
            inline_keyboard: [
              [webAppButton('🎵 Открыть StevsMedia', { tab: 'stevsmedia' })],
              [{ text: '✉️ Ввести Gmail в чате', callback_data: 'auth:start_email' }],
            ],
          },
        }
      );
    }
    return false;
  }

  const res = await fetchCloudLibrary(user.cloud);
  if (res.session) user.cloud = res.session;
  if (!res.ok) {
    if (!silent) await sendMessage(chatId, `⚠️ Ошибка синхронизации: ${escHtml(res.error)}`);
    return false;
  }
  user.cloudFavorites = res.favorites || [];
  user.cloudPlaylists = res.playlists || [];
  scheduleSave();

  if (!silent) {
    await sendMessage(
      chatId,
      `✅ <b>Синхронизация завершена!</b>\nАккаунт: <b>${escHtml(user.cloud.email)}</b>\n❤️ Любимых: <b>${user.cloudFavorites.length}</b> · ☁️ Плейлистов: <b>${user.cloudPlaylists.length}</b>`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '📂 Открыть плейлисты', callback_data: 'menu:playlists' }]],
        },
      }
    );
  }
  return true;
}

async function runBatchDownload(chatId, tgId, title, trackList) {
  if (activeBatchByChat.has(chatId)) {
    await sendMessage(chatId, '⏳ Уже идёт скачивание плейлиста — дождись завершения или нажми «Остановить»!');
    return;
  }
  const slice = (trackList || []).slice(0, 100);
  if (!slice.length) return;
  activeBatchByChat.add(chatId);
  cancelledBatchByChat.delete(chatId);
  const stopMarkup = {
    inline_keyboard: [[{ text: '⏹ Остановить скачивание', callback_data: `batch_stop:${chatId}` }]],
  };
  const prog = await sendMessage(chatId, `⬇️ Скачиваю «<b>${escHtml(title)}</b>» (0/${slice.length})…`, {
    reply_markup: stopMarkup,
  });
  let ok = 0;
  let processed = 0;
  try {
    for (let i = 0; i < slice.length; i++) {
      if (cancelledBatchByChat.has(chatId)) break;
      const tr = slice[i];
      if (i === 0 || i === slice.length - 1 || i % 2 === 0 || slice.length <= 15) {
        await editMessageText(
          chatId,
          prog?.message_id,
          `⬇️ Скачиваю «<b>${escHtml(title)}</b>» (${i + 1}/${slice.length}): ${escHtml(tr.title || 'трек')}…`,
          { reply_markup: stopMarkup }
        );
      }
      let sent = false;
      if (tr.catalogId) {
        sent = await deliverCatalogTrack(chatId, tgId, getCatalogTrackById(tr.catalogId));
      } else {
        const { deliveryTarget, meta } = prepareTrackDeliveryMeta(tr);
        if (deliveryTarget) sent = await deliverExternalUrl(chatId, tgId, deliveryTarget, meta, null);
      }
      processed++;
      if (sent) ok++;
      if (cancelledBatchByChat.has(chatId)) break;
      if (i < slice.length - 1) await new Promise((r) => setTimeout(r, 320));
    }
    const stopped = cancelledBatchByChat.has(chatId);
    await editMessageText(
      chatId,
      prog?.message_id,
      stopped
        ? `⏹ Скачивание «<b>${escHtml(title)}</b>» остановлено: отправлено <b>${ok}/${processed}</b> треков.`
        : `✅ Готово! Из «<b>${escHtml(title)}</b>» отправлено <b>${ok}/${slice.length}</b> треков.`
    );
  } finally {
    activeBatchByChat.delete(chatId);
    cancelledBatchByChat.delete(chatId);
  }
}

async function handleMessage(msg) {
  const chatId = msg.chat?.id;
  const tgId = msg.from?.id || chatId;
  const messageId = msg.message_id;
  if (!chatId || !tgId) return;

  const msgLock = `${chatId}:${messageId}`;
  if (inFlightMessages.has(msgLock)) return;
  inFlightMessages.add(msgLock);

  try {
    const user = getUser(tgId, msg.from);
    const text = String(msg.text || msg.caption || '').trim();

    if (msg.web_app_data?.data) {
      try {
        const payload = JSON.parse(msg.web_app_data.data);
        if (payload.action === 'download_catalog' && payload.id) {
          await deliverCatalogTrack(chatId, tgId, getCatalogTrackById(payload.id));
          return;
        }
        if (payload.action === 'download_url' && payload.url) {
          await handleIncomingUrl(chatId, tgId, payload.url);
          return;
        }
        if (payload.action === 'search' && payload.query) {
          await renderSearchResults(chatId, payload.query, payload.source || 'sp');
          return;
        }
      } catch {}
    }

    if (msg.voice) {
      await handleIncomingShazamMedia(chatId, tgId, msg.voice, 'ogg');
      return;
    }
    if (msg.video_note) {
      await handleIncomingShazamMedia(chatId, tgId, msg.video_note, 'mp4');
      return;
    }
    if (msg.video && !text) {
      await handleIncomingShazamMedia(chatId, tgId, msg.video, 'mp4');
      return;
    }
    if (msg.audio && !text) {
      await handleIncomingShazamMedia(chatId, tgId, msg.audio, 'mp3');
      return;
    }

    if (!text) return;

    // Prevent identical message double-trigger within 1.8s
    if (!checkCooldown(recentChatCommands, `${chatId}:${text}`, 1800)) return;

    if (text.startsWith('/')) {
      setPending(tgId, null);
      const [rawCmd, ...rest] = text.split(/\s+/);
      const cmd = rawCmd.split('@')[0].toLowerCase();
      const arg = rest.join(' ').trim();

      if (cmd === '/start') {
        if (arg.startsWith('dl_')) {
          await deliverCatalogTrack(chatId, tgId, getCatalogTrackById(arg.slice(3)));
          return;
        }
        if (arg.startsWith('yt_')) {
          const vid = arg.slice(3).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 16);
          if (vid) await handleIncomingUrl(chatId, tgId, `https://www.youtube.com/watch?v=${vid}`);
          return;
        }
        if (arg.startsWith('ypl_')) {
          const listId = arg.slice(4).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48);
          if (listId) await handleIncomingUrl(chatId, tgId, `https://www.youtube.com/playlist?list=${listId}`);
          return;
        }
        if (arg.startsWith('scu_')) {
          try {
            const scPath = Buffer.from(arg.slice(4), 'base64url').toString('utf8');
            if (scPath && !scPath.includes('..')) {
              const scUrl = scPath.startsWith('http') ? scPath : `https://soundcloud.com/${scPath.replace(/^\/+/, '')}`;
              await handleIncomingUrl(chatId, tgId, scUrl);
              return;
            }
          } catch {}
        }
        if (arg.startsWith('s_')) {
          try {
            const decoded = Buffer.from(arg.slice(2), 'base64url').toString('utf8');
            await renderSearchResults(chatId, decoded, 'sp');
            return;
          } catch {}
        }
        if (arg.startsWith('sc_')) {
          try {
            const decoded = Buffer.from(arg.slice(3), 'base64url').toString('utf8');
            await renderSearchResults(chatId, decoded, 'sc');
            return;
          } catch {}
        }
        if (arg.startsWith('u_')) {
          try {
            const rawTargetUrl = Buffer.from(arg.slice(2), 'base64url').toString('utf8');
            if (/^https?:\/\//i.test(rawTargetUrl)) {
              await handleIncomingUrl(chatId, tgId, rawTargetUrl);
              return;
            }
          } catch {}
        }
        if (arg.startsWith('connect_')) {
          const tok = arg.slice('connect_'.length).trim();
          const u = getUser(tgId, msg.from);
          const s = getBotStrings(u.lang || 'ru');
          if (tok === 'eco') {
            const tgUserObj = { id: u.id, username: u.username || '', firstName: u.firstName || '' };
            const { token: freshTok } = createConnectToken({
              tgId: u.id,
              tgUser: tgUserObj,
              tgVerified: true,
              status: 'linked',
              userId: u.cloud?.userId || '',
              email: u.cloud?.email || '',
              platform: 'telegram',
            });
            u.ecoConnected = true;
            scheduleSave();
            await syncTelegramDownloadsToCloud(tgId);
            notifyUserLibraryUpdated(tgId);
            for (const key of getAccountKeysForUser(u)) {
              broadcastEvent(key, 'ecosystem_updated', { ecoConnected: true, email: u.cloud?.email || '', ts: Date.now() });
            }
            const baseWeb = config.webappUrl.replace(/\/tg\/?.*$/, '/');
            const connectUrl = `${baseWeb}?eco_connect=${encodeURIComponent(freshTok)}${liveApiUrl ? `&api=${encodeURIComponent(liveApiUrl)}` : ''}`;
            await sendMessage(chatId, s.connectSuccess(escHtml(u.cloud?.email || 'StevsMedia')), {
              reply_markup: {
                inline_keyboard: [
                  [{ text: '🌐 Подключить сайт StevsMedia', url: connectUrl }],
                  [webAppButton(s.btnOpenMiniApp, { tab: 'profile' })],
                ],
              },
            });
            return;
          }
          const rec = completeConnectToken(tok, {
            id: u.id,
            username: u.username || '',
            firstName: u.firstName || '',
          });
          if (!rec) {
            await sendMessage(chatId, s.connectExpired);
            return;
          }
          if (rec.supabaseSession && rec.supabaseSession.accessToken && rec.supabaseSession.userId) {
            u.cloud = {
              email: String(rec.supabaseSession.email || rec.email || ''),
              userId: String(rec.supabaseSession.userId),
              accessToken: String(rec.supabaseSession.accessToken),
              refreshToken: String(rec.supabaseSession.refreshToken || ''),
              expiresAt: Number(rec.supabaseSession.expiresAt) || Math.floor(Date.now() / 1000) + 3500,
            };
          } else if (rec.userId) {
            u.cloud = {
              ...(u.cloud || {}),
              userId: String(rec.userId),
              email: String(rec.email || u.cloud?.email || ''),
            };
          }
          u.ecoConnected = true;
          scheduleSave();
          await syncTelegramDownloadsToCloud(tgId);
          notifyUserLibraryUpdated(tgId);
          for (const key of getAccountKeysForUser(u)) {
            broadcastEvent(key, 'ecosystem_updated', { ecoConnected: true, email: u.cloud?.email || '', ts: Date.now() });
          }
          await sendMessage(chatId, s.connectSuccess(escHtml(u.cloud?.email || 'StevsMedia')), {
            reply_markup: { inline_keyboard: [[webAppButton(s.btnOpenMiniApp, { tab: 'library' })]] },
          });
          return;
        }
        if (arg === 'code') {
          await sendLinkCodeMessage(chatId, tgId, msg.from);
          return;
        }
        if (arg === 'lang') {
          await sendLanguageMenu(chatId, tgId);
          return;
        }
        if (arg === 'playlists') {
          await sendPlaylistsView(chatId, tgId);
          return;
        }
        if (arg === 'login') {
          await syncUserCloud(chatId, tgId, false);
          return;
        }
        await sendStartMenu(chatId, tgId, msg.from);
        return;
      }

      if (cmd === '/lang' || cmd === '/language') {
        await sendLanguageMenu(chatId, tgId);
        return;
      }

      if (cmd === '/code' || cmd === '/link') {
        await sendLinkCodeMessage(chatId, tgId, msg.from);
        return;
      }

      if (cmd === '/search' || cmd === '/s') {
        await renderSearchResults(chatId, arg, 'sp');
        return;
      }

      if (cmd === '/playlists' || cmd === '/pl') {
        await sendPlaylistsView(chatId, tgId);
        return;
      }

      if (cmd === '/newplaylist') {
        if (arg) {
          const pl = createUserPlaylist(tgId, arg);
          void syncTelegramDownloadsToCloud(tgId);
          await sendUserPlaylistDetail(chatId, tgId, pl.id);
        } else {
          setPending(tgId, { action: 'new_playlist_name' });
          await sendMessage(chatId, '✏️ Напиши название для нового плейлиста (например: <code>Ночной Phonk</code>):');
        }
        return;
      }

      if (cmd === '/login') {
        if (arg && arg.includes('@')) {
          const res = await sendEmailOtp(arg);
          if (!res.ok) {
            await sendMessage(chatId, `❌ ${escHtml(res.error)}`);
          } else {
            setPending(tgId, { action: 'verify_otp', email: res.email });
            await sendMessage(chatId, `✉️ Код отправлен на <b>${escHtml(res.email)}</b>.\nВведи 6 цифр из письма:`);
          }
        } else {
          setPending(tgId, { action: 'enter_email' });
          await sendMessage(chatId, '✉️ Отправь свой <b>Gmail / e-mail</b> — пришлю 6-значный код для привязки StevsMedia:');
        }
        return;
      }

      if (cmd === '/sync') {
        await syncUserCloud(chatId, tgId, false);
        return;
      }

      if (cmd === '/help') {
        await sendMessage(
          chatId,
          [
            '📖 <b>Как пользоваться StevsMedia Bot</b>',
            '',
            '1️⃣ <b>Скачать по ссылке</b> — просто скинь ссылку в чат:',
            '• YouTube, YouTube Music и Shorts (трек или плейлист)',
            '• SoundCloud (трек или сет/плейлист)',
            '• Spotify и Apple Music (автоматический поиск лучшего аудио + оригинальная обложка и ID3)',
            '• TikTok, Instagram Reels, Bandcamp, Mixcloud, Vimeo, Twitch, VK, RuTube',
            '',
            '2️⃣ <b>Поиск по названию</b> — напиши трек или артиста (<code>Kordhell</code>, <code>Gta QMIIR</code>, <code>BONES</code>) → выбери результат и получи MP3.',
            '',
            '3️⃣ <b>Синхронизация с ПК и сайтом</b> — команда /code создаёт одноразовый 6-значный код. Введи его в Настройках StevsMedia, чтобы синхронизировать «Скачанное в Telegram», избранное и плейлисты.',
            '',
            '4️⃣ <b>Команды</b> — /playlists, /newplaylist, /code, /login, /sync.',
          ].join('\n')
        );
        return;
      }
    }

    if (user.pending) {
      const p = user.pending;
      if (p.action === 'new_playlist_name') {
        setPending(tgId, null);
        const pl = createUserPlaylist(tgId, text, p.initialTrack ? [p.initialTrack] : []);
        if (pl) {
          void syncTelegramDownloadsToCloud(tgId);
          await sendUserPlaylistDetail(chatId, tgId, pl.id);
        }
        return;
      }
      if (p.action === 'add_url_to_playlist' && p.playlistId) {
        const url = extractFirstUrl(text);
        if (url) {
          await handleIncomingUrl(chatId, tgId, url, p.playlistId);
          return;
        }
        setPending(tgId, null);
      }
      if (p.action === 'enter_email') {
        const res = await sendEmailOtp(text);
        if (!res.ok) {
          await sendMessage(chatId, `❌ ${escHtml(res.error)}\nПопробуй ввести e-mail ещё раз или нажми /start.`);
          return;
        }
        setPending(tgId, { action: 'verify_otp', email: res.email });
        await sendMessage(chatId, `✉️ Код отправлен на <b>${escHtml(res.email)}</b>. Отправь 6 цифр из письма:`);
        return;
      }
      if (p.action === 'verify_otp' && p.email) {
        const res = await verifyEmailOtp(p.email, text);
        if (!res.ok) {
          await sendMessage(chatId, `❌ ${escHtml(res.error)}`);
          return;
        }
        setPending(tgId, null);
        user.cloud = res.session;
        scheduleSave();
        await syncUserCloud(chatId, tgId, false);
        return;
      }
    }

    const url = extractFirstUrl(text);
    if (url) {
      await handleIncomingUrl(chatId, tgId, url);
      return;
    }

    // Minimalist Photo 7 search card -> opens StevsMedia Mini App with results!
    await handleMinimalChatSearch(chatId, tgId, text);
  } finally {
    setTimeout(() => inFlightMessages.delete(msgLock), 2000);
  }
}

async function handleCallback(cb) {
  const data = String(cb.data || '');
  const chatId = cb.message?.chat?.id;
  const msgId = cb.message?.message_id;
  const tgId = cb.from?.id || chatId;
  if (!chatId || !tgId) return;

  const cbKey = `${chatId}:${data}`;
  if (inFlightCallbacks.has(cbKey) || !checkCooldown(recentCallbacks, cbKey, 2500)) {
    await answerCallbackQuery(cb.id, '⏳ Уже выполняется…');
    return;
  }
  inFlightCallbacks.add(cbKey);

  try {
    const user = getUser(tgId, cb.from);

    if (data === 'menu:start') {
      await answerCallbackQuery(cb.id);
      await sendStartMenu(chatId, tgId, cb.from, msgId);
      return;
    }
    if (data === 'menu:playlists') {
      await answerCallbackQuery(cb.id);
      await sendPlaylistsView(chatId, tgId, msgId);
      return;
    }
    if (data === 'menu:newpl') {
      await answerCallbackQuery(cb.id);
      setPending(tgId, { action: 'new_playlist_name' });
      await sendMessage(chatId, '✏️ Напиши название для нового плейлиста:');
      return;
    }
    if (data === 'menu:code') {
      await answerCallbackQuery(cb.id, 'Код создан!');
      await sendLinkCodeMessage(chatId, tgId, cb.from);
      return;
    }
    if (data === 'menu:lang') {
      await answerCallbackQuery(cb.id);
      await sendLanguageMenu(chatId, tgId);
      return;
    }
    if (data.startsWith('setlang:')) {
      const code = normalizeBotLang(data.slice('setlang:'.length));
      setUserLang(tgId, code);
      const picked = BOT_LANGUAGES.find((l) => l.code === code) || BOT_LANGUAGES[0];
      const s = getBotStrings(code);
      await answerCallbackQuery(cb.id, `${picked.flag} ${picked.label}`);
      await sendMessage(chatId, s.langSaved(`${picked.flag} ${picked.label}`));
      await sendStartMenu(chatId, tgId, cb.from);
      return;
    }
    if (data === 'menu:shazam') {
      await answerCallbackQuery(cb.id);
      const s = getBotStrings(user.lang || 'ru');
      await sendMessage(chatId, s.shazamPrompt, {
        reply_markup: { inline_keyboard: [[webAppButton(s.btnShazam, { tab: 'search', shazam: '1' })]] },
      });
      return;
    }
    if (data === 'auth:start_email') {
      await answerCallbackQuery(cb.id);
      setPending(tgId, { action: 'enter_email' });
      await sendMessage(chatId, '✉️ Отправь свой <b>Gmail / e-mail</b> — пришлю 6-значный код:');
      return;
    }

    if (data === 'noop') {
      await answerCallbackQuery(cb.id);
      return;
    }

    if (data.startsWith('batch_stop:')) {
      cancelledBatchByChat.add(chatId);
      await answerCallbackQuery(cb.id, '⏹ Останавливаю скачивание…');
      return;
    }

    if (data.startsWith('pp:')) {
      const [, pageStr, plTok] = data.split(':');
      await answerCallbackQuery(cb.id);
      await renderExternalPlaylistPage(chatId, msgId, plTok, Number(pageStr) || 0);
      return;
    }

    if (data.startsWith('pt:')) {
      const [, idxStr, plTok] = data.split(':');
      const payload = getCallbackPayload(plTok);
      const tr = payload?.tracks?.[Number(idxStr)];
      if (!tr) {
        await answerCallbackQuery(cb.id, 'Плейлист устарел — скинь ссылку ещё раз.');
        return;
      }
      await answerCallbackQuery(cb.id, `Скачиваю «${tr.title || 'трек'}»…`);
      const { deliveryTarget, meta } = prepareTrackDeliveryMeta(tr, payload.platform);
      if (deliveryTarget) await deliverExternalUrl(chatId, tgId, deliveryTarget, meta);
      return;
    }

    if (data.startsWith('ss:')) {
      const [, src, tok] = data.split(':');
      const payload = getCallbackPayload(tok);
      if (!payload?.query) {
        await answerCallbackQuery(cb.id, 'Запрос устарел — напиши название трека заново.');
        return;
      }
      await answerCallbackQuery(cb.id, 'Ищу…');
      await renderSearchResults(chatId, payload.query, src, msgId);
      return;
    }

    if (data.startsWith('tr:')) {
      const tok = data.slice(3);
      const payload = getCallbackPayload(tok);
      if (!payload?.item) {
        await answerCallbackQuery(cb.id, 'Кнопка устарела — повтори поиск.');
        return;
      }
      const item = payload.item;
      if (item.kind === 'catalog') {
        await answerCallbackQuery(cb.id, `Отправляю «${item.title}»…`);
        await deliverCatalogTrack(chatId, tgId, getCatalogTrackById(item.id));
      } else if (item.url || item.searchQuery) {
        await answerCallbackQuery(cb.id, `Скачиваю «${item.title}»…`);
        const { deliveryTarget, meta } = prepareTrackDeliveryMeta(item);
        if (deliveryTarget) await deliverExternalUrl(chatId, tgId, deliveryTarget, meta);
      }
      return;
    }

    if (data.startsWith('fv:')) {
      const tok = data.slice(3);
      const payload = getCallbackPayload(tok);
      if (!payload?.track) {
        await answerCallbackQuery(cb.id, 'Данные устарели.');
        return;
      }
      const s = getBotStrings(user.lang || 'ru');
      const res = toggleUserMiniFavorite(tgId, payload.track);
      const accountKey = user.cloud?.userId ? `user:${user.cloud.userId}` : `tg:${tgId}`;
      broadcastEvent(`tg:${tgId}`, 'library_updated', {
        favoritesCount: (res.list || []).length,
        miniFavorites: res.list || [],
      });
      if (accountKey !== `tg:${tgId}`) {
        broadcastEvent(accountKey, 'library_updated', {
          favoritesCount: (res.list || []).length,
          miniFavorites: res.list || [],
        });
      }
      void syncTelegramFavoriteToCloud(tgId, payload.track, res.saved);
      await answerCallbackQuery(cb.id, res.saved ? s.favAddedToast : s.favRemovedToast);
      await editMessageReplyMarkup(
        chatId,
        msgId,
        buildTrackAudioMarkup(payload.track, user.lang || 'ru', payload.highlightId || '', res.saved)
      );
      return;
    }

    if (data.startsWith('ap:')) {
      const tok = data.slice(3);
      const payload = getCallbackPayload(tok);
      if (!payload?.track) {
        await answerCallbackQuery(cb.id, 'Данные устарели.');
        return;
      }
      await answerCallbackQuery(cb.id);
      const keyboard = user.playlists.slice(0, 10).map((pl) => [
        { text: `📂 ${pl.name} (${pl.tracks.length})`, callback_data: `at:${pl.id}:${tok}` },
      ]);
      keyboard.push([{ text: '➕ Создать новый плейлист с этим треком', callback_data: `an:${tok}` }]);
      await sendMessage(
        chatId,
        `Выбери плейлист для <b>${escHtml(payload.track.title)}</b> — ${escHtml(payload.track.artist)}:`,
        { reply_markup: { inline_keyboard: keyboard } }
      );
      return;
    }

    if (data.startsWith('at:')) {
      const [, plId, tok] = data.split(':');
      const payload = getCallbackPayload(tok);
      if (!payload?.track) {
        await answerCallbackQuery(cb.id, 'Устарело.');
        return;
      }
      const res = addTrackToUserPlaylist(tgId, plId, payload.track);
      if (!res.ok) {
        await answerCallbackQuery(cb.id, 'Плейлист не найден.');
        return;
      }
      broadcastEvent(`tg:${tgId}`, 'library_updated', { playlists: user.playlists || [] });
      void syncTelegramDownloadsToCloud(tgId);
      await answerCallbackQuery(
        cb.id,
        res.duplicate ? 'Трек уже есть в этом плейлисте!' : `Добавлено в «${res.playlist.name}»!`
      );
      await editMessageText(
        chatId,
        msgId,
        res.duplicate
          ? `ℹ️ «<b>${escHtml(payload.track.title)}</b>» уже в плейлисте «<b>${escHtml(res.playlist.name)}</b>».`
          : `✅ «<b>${escHtml(payload.track.title)}</b>» добавлен в плейлист «<b>${escHtml(res.playlist.name)}</b>»!`
      );
      return;
    }

    if (data.startsWith('an:')) {
      const tok = data.slice(3);
      const payload = getCallbackPayload(tok);
      await answerCallbackQuery(cb.id);
      setPending(tgId, { action: 'new_playlist_name', initialTrack: payload?.track || null });
      await sendMessage(chatId, '✏️ Напиши название для нового плейлиста:');
      return;
    }

    if (data.startsWith('pd:')) {
      const parts = data.split(':');
      const mode = parts[1];
      const tok = mode === 'page' ? parts[3] : parts[2];
      const payload = getCallbackPayload(tok);
      if (!payload?.tracks?.length) {
        await answerCallbackQuery(cb.id, 'Плейлист устарел — скинь ссылку ещё раз.');
        return;
      }
      let tracksToDl = [];
      if (mode === 'page') {
        const page = Math.max(0, Number(parts[2]) || 0);
        const pageSize = 8;
        tracksToDl = payload.tracks.slice(page * pageSize, page * pageSize + pageSize);
      } else if (mode === 'all') {
        tracksToDl = payload.tracks.slice(0, 100);
      } else {
        const maxCount = Math.min(100, Math.max(1, Number(mode) || 10));
        tracksToDl = payload.tracks.slice(0, maxCount);
      }
      await answerCallbackQuery(cb.id, `Скачиваю ${tracksToDl.length} треков…`);
      await runBatchDownload(chatId, tgId, payload.title, tracksToDl);
      return;
    }

    if (data.startsWith('ps:')) {
      const tok = data.slice(3);
      const payload = getCallbackPayload(tok);
      if (!payload?.tracks?.length) {
        await answerCallbackQuery(cb.id, 'Ссылка устарела.');
        return;
      }
      const pl = createUserPlaylist(tgId, payload.title || 'Плейлист', payload.tracks.slice(0, 150));
      broadcastEvent(`tg:${tgId}`, 'library_updated', { playlists: user.playlists || [] });
      void syncTelegramDownloadsToCloud(tgId);
      await answerCallbackQuery(cb.id, `Сохранено: ${pl.name}!`);
      await sendUserPlaylistDetail(chatId, tgId, pl.id, msgId);
      return;
    }

    if (data.startsWith('upl:')) {
      const [, act, plId] = data.split(':');
      await answerCallbackQuery(cb.id);
      if (act === 'open') {
        await sendUserPlaylistDetail(chatId, tgId, plId, msgId);
        return;
      }
      if (act === 'del') {
        deleteUserPlaylist(tgId, plId);
        broadcastEvent(`tg:${tgId}`, 'library_updated', { playlists: user.playlists || [] });
        void syncTelegramDownloadsToCloud(tgId);
        await sendPlaylistsView(chatId, tgId, msgId);
        return;
      }
      if (act === 'addurl') {
        setPending(tgId, { action: 'add_url_to_playlist', playlistId: plId });
        await sendMessage(chatId, '🔗 Скинь ссылку с YouTube, YouTube Music или SoundCloud — добавлю в плейлист:');
        return;
      }
      if (act === 'dlall') {
        const pl = user.playlists.find((p) => p.id === plId);
        if (!pl || !pl.tracks.length) return;
        await runBatchDownload(chatId, tgId, pl.name, pl.tracks.slice(0, 100));
        return;
      }
    }

    if (data.startsWith('cpl:')) {
      const key = data.slice(4);
      await answerCallbackQuery(cb.id);
      if (key === 'tgdownloads') {
        const list = (user.telegramDownloads || []).slice(0, 14);
        if (!list.length) {
          await sendMessage(chatId, '⬇️ В разделе «Скачанное в Telegram» пока нет треков.');
          return;
        }
        const keyboard = list.map((t) => {
          const tok = putCallbackPayload({
            type: 'dl_item',
            item: t.catalogId
              ? { kind: 'catalog', id: t.catalogId, title: t.title, artist: t.artist, duration: t.duration }
              : { kind: 'url', url: t.url, title: t.title, artist: t.artist, duration: t.duration },
          });
          return [{ text: `⬇️ ${t.title} — ${t.artist}`.slice(0, 58), callback_data: `tr:${tok}` }];
        });
        keyboard.push([{ text: '← Назад к медиатеке', callback_data: 'menu:playlists' }]);
        await editMessageText(
          chatId,
          msgId,
          `⬇️ <b>Скачанное в Telegram</b> (${user.telegramDownloads.length} тр.)\nНажми на трек, чтобы снова получить MP3:`,
          { reply_markup: { inline_keyboard: keyboard } }
        );
        return;
      }
      if (key === 'favorites') {
        const tracks = user.cloudFavorites.map(getCatalogTrackById).filter(Boolean);
        if (!tracks.length) {
          await sendMessage(chatId, '❤️ В облаке пока нет сохранённых треков.');
          return;
        }
        const keyboard = tracks.slice(0, 12).map((t) => {
          const tok = putCallbackPayload({
            type: 'dl_item',
            item: { kind: 'catalog', id: t.id, title: t.title, artist: t.artist, duration: t.duration },
          });
          return [{ text: `⬇️ ${t.title} — ${t.artist} (${formatDuration(t.duration)})`.slice(0, 58), callback_data: `tr:${tok}` }];
        });
        keyboard.push([{ text: '← Назад к плейлистам', callback_data: 'menu:playlists' }]);
        await editMessageText(chatId, msgId, `❤️ <b>Любимые StevsMedia</b> (${tracks.length} тр.)\nНажми на трек, чтобы получить MP3:`, {
          reply_markup: { inline_keyboard: keyboard },
        });
        return;
      }
      const payload = getCallbackPayload(key);
      if (payload?.playlist) {
        const tracks = (payload.playlist.trackIds || []).map(getCatalogTrackById).filter(Boolean);
        const keyboard = tracks.slice(0, 12).map((t) => {
          const tok = putCallbackPayload({
            type: 'dl_item',
            item: { kind: 'catalog', id: t.id, title: t.title, artist: t.artist, duration: t.duration },
          });
          return [{ text: `⬇️ ${t.title} — ${t.artist} (${formatDuration(t.duration)})`.slice(0, 58), callback_data: `tr:${tok}` }];
        });
        keyboard.push([{ text: '← Назад к плейлистам', callback_data: 'menu:playlists' }]);
        await editMessageText(chatId, msgId, `☁️ <b>${escHtml(payload.playlist.name)}</b> (${tracks.length} тр.)`, {
          reply_markup: { inline_keyboard: keyboard },
        });
      }
    }
  } finally {
    inFlightCallbacks.delete(cbKey);
  }
}

// ---------------------------------------------------------------------------
// Live HTTP API for the Telegram Mini App (verified by Telegram initData HMAC)
// ---------------------------------------------------------------------------
function stripProtoPollution(val) {
  if (!val || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map(stripProtoPollution);
  const out = {};
  for (const [k, v] of Object.entries(val)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    out[k] = stripProtoPollution(v);
  }
  return out;
}

function readJsonBody(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > maxBytes) {
        req.destroy();
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? stripProtoPollution(JSON.parse(raw)) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const rateBuckets = new Map();
function checkRateLimit(ip, bucket, maxReq, windowMs) {
  const now = Date.now();
  const key = `${bucket}:${ip}`;
  const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= maxReq) {
    rateBuckets.set(key, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(key, list);
  if (rateBuckets.size > 1500) {
    for (const [k, arr] of rateBuckets.entries()) {
      if (!arr.length || now - arr[arr.length - 1] > 300000) rateBuckets.delete(k);
    }
  }
  return true;
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function sendJson(res, status, obj) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Private-Network': 'true',
  });
  res.end(JSON.stringify(obj));
}

function serveAudioFile(req, res, audioId) {
  const filePath = getPlayableAudioPath(audioId);
  if (!filePath) {
    return sendJson(res, 404, { ok: false, error: 'Аудиофайл не найден в локальном кэше.' });
  }
  const stat = fs.statSync(filePath);
  const total = stat.size;
  const range = req.headers.range;
  const commonHeaders = {
    'Content-Type': 'audio/mpeg',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=86400',
    'Access-Control-Allow-Origin': '*',
  };

  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/i.exec(String(range).trim());
    if (m) {
      const start = m[1] ? Math.min(total - 1, Number(m[1])) : 0;
      const end = m[2] ? Math.min(total - 1, Number(m[2])) : total - 1;
      if (start <= end) {
        res.writeHead(206, {
          ...commonHeaders,
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Content-Length': end - start + 1,
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }
  }

  res.writeHead(200, {
    ...commonHeaders,
    'Content-Length': total,
  });
  fs.createReadStream(filePath).pipe(res);
}

function startApiServer() {
  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data, Authorization',
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Private-Network': 'true',
      });
      res.end();
      return;
    }

    const u = new URL(req.url || '/', `http://127.0.0.1:${config.port}`);
    const clientIp = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0].trim();
    const isMediaStreamReq = u.pathname === '/api/music/stream' || u.pathname.startsWith('/api/audio/');
    if (!checkRateLimit(clientIp, isMediaStreamReq ? 'media_stream' : 'global', isMediaStreamReq ? 360 : 180, 60000)) {
      return sendJson(res, 429, { ok: false, error: 'Слишком много запросов. Подожди минуту.' });
    }
    const reqOrigin = req.headers.host ? `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}` : `http://127.0.0.1:${config.port}`;
    const publicBase = liveApiUrl || reqOrigin;

    if (u.pathname === '/' || u.pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        bot: config.botUsername,
        apiUrl: liveApiUrl,
        catalogCount: getCatalogTracks().length,
        recapSeasonActive: isNewYearRecapSeason(),
        mailDelivery: isMailDeliveryConfigured() ? (process.env.RESEND_API_KEY ? 'resend' : 'smtp') : 'none',
        features: ['spotify', 'apple_music', 'shazam', 'sse', 'tg_connect', 'qr_login', 'password_auth', 'audio_stream', 'resend_otp', 'global_aggregator', 'audius_cc', 'synced_lyrics', 'multi_device_registry'],
      });
    }

    // Real Shazam Audio Recognition endpoint for Mini App (mic recording or file upload)
    if (u.pathname === '/api/shazam' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'shazam', 15, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много запросов Shazam. Подожди пару минут.' });
      }
      try {
        const body = await readJsonBody(req, 16 * 1024 * 1024);
        const b64 = String(body.audioBase64 || '').replace(/^data:[^;]+;base64,/i, '').trim();
        if (!b64) return sendJson(res, 400, { ok: false, error: 'Не передано аудио для распознавания.' });
        const buf = Buffer.from(b64, 'base64');
        const mime = String(body.mimeType || 'audio/webm').toLowerCase();
        const ext = mime.includes('mp4') || mime.includes('m4a')
          ? 'm4a'
          : mime.includes('ogg')
            ? 'ogg'
            : mime.includes('mpeg') || mime.includes('mp3')
              ? 'mp3'
              : mime.includes('wav')
                ? 'wav'
                : 'webm';
        const recognized = await recognizeAudioBuffer(buf, ext, 'ru');
        if (!recognized.ok) return sendJson(res, 200, recognized);
        const tr = recognized.track;
        // Also check if track exists in StevsMedia catalog for instant lossless preview
        const catHits = searchCatalog(`${tr.artist} ${tr.title}`, 3);
        const bestCat = catHits[0] || null;
        return sendJson(res, 200, {
          ok: true,
          track: {
            ...tr,
            catalogId: bestCat?.id || '',
            url: bestCat ? '' : `ytsearch1:${tr.searchQuery}`,
          },
        });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    // Playable MP3 streaming for Mini App & Desktop («Скачанное в Telegram»)
    if (u.pathname.startsWith('/api/audio/') && req.method === 'GET') {
      const audioId = u.pathname.slice('/api/audio/'.length).replace(/\.mp3$/i, '');
      return serveAudioFile(req, res, audioId);
    }

    // Real Telegram User Profile Photo Proxy (Photo 1: automatic Telegram avatar in Mini App!)
    if (u.pathname.startsWith('/api/tg-avatar/') && req.method === 'GET') {
      const rawId = u.pathname.slice('/api/tg-avatar/'.length).replace(/\.jpe?g$/i, '');
      if (!/^\d{4,16}$/.test(rawId)) {
        res.writeHead(404, { 'Access-Control-Allow-Origin': '*' });
        res.end();
        return;
      }
      const cachePath = path.join(AVATAR_CACHE_DIR, `${rawId}.jpg`);
      try {
        const fresh = fs.existsSync(cachePath) && Date.now() - fs.statSync(cachePath).mtimeMs < 12 * 3600 * 1000;
        if (!fresh) {
          const photos = await callApi('getUserProfilePhotos', { user_id: Number(rawId), limit: 1 });
          const firstSet = Array.isArray(photos?.photos) && photos.photos[0] ? photos.photos[0] : null;
          const best = firstSet ? firstSet[Math.min(1, firstSet.length - 1)] || firstSet[0] : null;
          if (best?.file_id) {
            await downloadTelegramFile(best.file_id, cachePath);
          }
        }
        if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 200) {
          const buf = fs.readFileSync(cachePath);
          res.writeHead(200, {
            'Content-Type': 'image/jpeg',
            'Content-Length': buf.length,
            'Cache-Control': 'public, max-age=3600',
            'Access-Control-Allow-Origin': '*',
          });
          res.end(buf);
          return;
        }
      } catch {}
      res.writeHead(404, { 'Access-Control-Allow-Origin': '*' });
      res.end();
      return;
    }

    // Real-time SSE channel for exclusive single-device playback & sync notifications
    if (u.pathname === '/api/events' && req.method === 'GET') {
      const accountKey = u.searchParams.get('account') || 'default';
      const sessionId = u.searchParams.get('sessionId') || '';
      const deviceId = u.searchParams.get('deviceId') || '';
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });
      res.write(`event: ready\ndata: ${JSON.stringify({ ok: true, accountKey, ts: Date.now() })}\n\n`);
      const lastClaim = latestPlaybackClaims.get(String(accountKey).trim().toLowerCase());
      if (lastClaim && lastClaim.sessionId !== sessionId && Date.now() - lastClaim.ts < 60 * 60 * 1000) {
        res.write(`event: playback_claim\ndata: ${JSON.stringify(lastClaim)}\n\n`);
      }
      const unregister = registerSseClient(accountKey, { res, sessionId, deviceId });
      req.on('close', unregister);
      return;
    }

    // Broadcast exclusive playback claim to every other device/tab on the same account
    if (u.pathname === '/api/playback-claim' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const accountKeys = Array.isArray(body.accountKeys)
          ? body.accountKeys.filter(Boolean)
          : [body.accountKey || 'default'];
        const claim = {
          sessionId: String(body.sessionId || ''),
          deviceId: String(body.deviceId || ''),
          deviceLabel: String(body.deviceLabel || 'Другое устройство').slice(0, 60),
          trackId: String(body.trackId || ''),
          title: String(body.title || '').slice(0, 120),
          artist: String(body.artist || '').slice(0, 120),
          ts: Number(body.ts) || Date.now(),
        };
        for (const key of accountKeys) {
          const norm = String(key).trim().toLowerCase();
          latestPlaybackClaims.set(norm, claim);
          broadcastEvent(norm, 'playback_claim', claim, claim.sessionId);
        }
        return sendJson(res, 200, { ok: true });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    // 1-Click Telegram Deep-Link Connect (Photo 6: Desktop/Web -> Bot -> Instant Link)
    if (u.pathname === '/api/tg-connect/start' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'tg_connect', 15, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много запросов. Подожди пару минут.' });
      }
      try {
        const body = await readJsonBody(req);
        const { token, expiresAt } = createConnectToken({
          userId: body.userId || body.supabaseSession?.userId || '',
          email: body.email || body.supabaseSession?.email || '',
          supabaseSession: body.supabaseSession || null,
        });
        return sendJson(res, 200, {
          ok: true,
          token,
          expiresAt,
          botDeepLink: `https://t.me/${config.botUsername}?start=connect_${token}`,
          apiUrl: liveApiUrl || publicBase,
        });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/tg-connect/status' && req.method === 'GET') {
      const tok = u.searchParams.get('token') || '';
      const rec = getConnectToken(tok);
      if (!rec) return sendJson(res, 200, { ok: true, status: 'expired' });
      if (rec.status !== 'linked' || !rec.tgUser?.id) {
        return sendJson(res, 200, { ok: true, status: 'pending', expiresAt: rec.expiresAt });
      }
      const user = getUser(rec.tgUser.id);
      return sendJson(res, 200, {
        ok: true,
        status: 'linked',
        telegramUser: rec.tgUser,
        apiUrl: liveApiUrl || publicBase,
        telegramDownloads: buildMergedTelegramSaved(user, publicBase),
        playlists: user.playlists || [],
      });
    }

    // Unified Ecosystem Handshake (Phone <-> Desktop App <-> Website <-> Telegram Mini App)
    if (u.pathname === '/api/ecosystem/start' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'eco_start', 25, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много запросов. Подожди минуту.' });
      }
      try {
        const body = await readJsonBody(req);
        const initHeader = req.headers['x-telegram-init-data'] || '';
        const verifiedInit = initHeader ? verifyTelegramInitData(initHeader, config.botToken) : null;
        if (initHeader && !verifiedInit) return sendJson(res, 401, { ok: false, error: 'Не удалось подтвердить Telegram.' });
        const rawAccess = String(body.accessToken || body.supabaseSession?.accessToken || body.supabaseSession?.access_token || '').trim();
        let verifiedSbUser = null;
        if (rawAccess) {
          const checkRes = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
            headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${rawAccess}` },
          });
          if (!checkRes.ok) return sendJson(res, 401, { ok: false, error: 'Сессия аккаунта истекла. Войди снова.' });
          verifiedSbUser = await checkRes.json().catch(() => null);
          if (!verifiedSbUser?.id) return sendJson(res, 401, { ok: false, error: 'Не удалось подтвердить аккаунт.' });
          const claimedUserId = String(body.userId || body.supabaseSession?.userId || '').trim();
          if (claimedUserId && claimedUserId !== String(verifiedSbUser.id)) {
            return sendJson(res, 403, { ok: false, error: 'Аккаунт не совпадает с активной сессией.' });
          }
        }
        const tgUserObj = verifiedInit?.user ? {
          id: String(verifiedInit.user.id),
          username: verifiedInit.user.username || '',
          firstName: verifiedInit.user.first_name || '',
        } : null;

        // If Telegram user already has a linked cloud session and only toggled reconnect, mark ecoConnected immediately!
        if (verifiedInit?.user?.id) {
          const existingUser = getUser(verifiedInit.user.id, verifiedInit.user);
          if (existingUser.cloud?.accessToken && existingUser.cloud?.userId && body.quickReconnect !== false) {
            existingUser.ecoConnected = true;
            scheduleSave();
            void syncTelegramDownloadsToCloud(existingUser.id).catch(() => {});
            notifyUserLibraryUpdated(existingUser.id);
          }
        }

        const { token, expiresAt } = createConnectToken({
          tgId: verifiedInit?.user?.id ? String(verifiedInit.user.id) : '',
          tgUser: tgUserObj,
          tgVerified: Boolean(verifiedInit?.user?.id),
          userId: verifiedSbUser?.id || '',
          email: verifiedSbUser?.email || '',
          platform: body.platform || '',
          deviceLabel: body.deviceLabel || '',
          supabaseSession: verifiedSbUser && rawAccess ? {
            email: verifiedSbUser.email || '',
            userId: verifiedSbUser.id,
            accessToken: rawAccess,
            refreshToken: String(body.supabaseSession?.refreshToken || body.supabaseSession?.refresh_token || ''),
            expiresAt: Number(body.supabaseSession?.expiresAt || body.supabaseSession?.expires_at) || Math.floor(Date.now() / 1000) + 3500,
          } : null,
        });
        const apiForEco = liveApiUrl || publicBase;
        const baseWeb = config.webappUrl.replace(/\/tg\/?.*$/, '/');
        return sendJson(res, 200, {
          ok: true,
          token,
          expiresAt,
          apiUrl: apiForEco,
          desktopBridgePort: 4389,
          webUrl: `${baseWeb}?eco_connect=${encodeURIComponent(token)}&api=${encodeURIComponent(apiForEco)}`,
          mobileWebUrl: `${config.platformMobileUrl}?eco_connect=${encodeURIComponent(token)}&api=${encodeURIComponent(apiForEco)}`,
          mobileDeepLink: `stevsmedia://eco-connect?token=${encodeURIComponent(token)}&api=${encodeURIComponent(apiForEco)}`,
          desktopDeepLink: `stevsmedia://eco-connect?token=${encodeURIComponent(token)}&api=${encodeURIComponent(apiForEco)}`,
          botDeepLink: `https://t.me/${config.botUsername}?start=connect_${token}`,
        });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/ecosystem/complete' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'eco_complete', 25, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много запросов.' });
      }
      try {
        const body = await readJsonBody(req);
        const token = String(body.token || '').trim();
        const rec = token ? getConnectToken(token) : null;
        if (!rec) return sendJson(res, 404, { ok: false, error: 'Ссылка подключения истекла. Создай новую.' });
        const initHeader = req.headers['x-telegram-init-data'] || '';
        const verifiedInit = initHeader ? verifyTelegramInitData(initHeader, config.botToken) : null;
        if (initHeader && !verifiedInit) return sendJson(res, 401, { ok: false, error: 'Не удалось подтвердить Telegram.' });

        let verifiedSbUser = null;
        const rawAccess = String(body.accessToken || body.supabaseSession?.accessToken || body.supabaseSession?.access_token || '').trim();
        if (rawAccess) {
          const checkRes = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
            headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${rawAccess}` },
          });
          if (!checkRes.ok) return sendJson(res, 401, { ok: false, error: 'Сессия аккаунта истекла. Войди снова.' });
          const parsed = await checkRes.json().catch(() => null);
          if (parsed?.id) verifiedSbUser = parsed;
          else return sendJson(res, 401, { ok: false, error: 'Не удалось подтвердить аккаунт.' });
        }

        const verifiedTgId = String(verifiedInit?.user?.id || '').trim();
        const recordedTgId = String(rec.tgId || rec.tgUser?.id || '').trim();
        if (verifiedTgId && recordedTgId && verifiedTgId !== recordedTgId) {
          return sendJson(res, 403, { ok: false, error: 'Telegram-аккаунт не совпадает с подключаемым.' });
        }
        if (rec.status !== 'linked' && !rec.tgVerified && !verifiedTgId) {
          return sendJson(res, 409, { ok: false, error: 'Сначала подтверди подключение в Telegram.' });
        }
        if (verifiedSbUser?.id && rec.userId && String(verifiedSbUser.id) !== String(rec.userId)) {
          return sendJson(res, 403, { ok: false, error: 'Аккаунт не совпадает с тем, который начал подключение.' });
        }
        const targetTgId = verifiedTgId || recordedTgId;
        let targetUser = targetTgId ? getUser(targetTgId, verifiedInit?.user || rec?.tgUser || null) : null;
        if (!targetUser && verifiedSbUser?.id) {
          targetUser = findUserByCloudUserId(verifiedSbUser.id);
        }
        if (!targetUser) return sendJson(res, 403, { ok: false, error: 'Подтверждённый Telegram-аккаунт не найден.' });
        if (verifiedSbUser?.id && targetUser.cloud?.userId && String(targetUser.cloud.userId) !== String(verifiedSbUser.id)) {
          return sendJson(res, 409, { ok: false, error: 'Этот Telegram уже связан с другим аккаунтом.' });
        }

        if (targetUser) {
          if (verifiedSbUser?.id && rawAccess) {
            targetUser.cloud = {
              email: String(verifiedSbUser.email || body.email || ''),
              userId: String(verifiedSbUser.id),
              accessToken: rawAccess,
              refreshToken: String(body.refreshToken || body.supabaseSession?.refreshToken || body.supabaseSession?.refresh_token || ''),
              expiresAt: Number(body.expiresAt || body.supabaseSession?.expiresAt || body.supabaseSession?.expires_at) || Math.floor(Date.now() / 1000) + 3500,
            };
          }
          targetUser.ecoConnected = true;
          scheduleSave();
          if (targetUser.cloud?.accessToken) {
            await syncUserCloud(targetUser.id, targetUser.id, true).catch(() => {});
            await syncTelegramDownloadsToCloud(targetUser.id).catch(() => {});
          }
          notifyUserLibraryUpdated(targetUser.id);
          for (const k of getAccountKeysForUser(targetUser)) {
            broadcastEvent(k, 'ecosystem_updated', {
              ecoConnected: true,
              deviceLabel: String(body.deviceLabel || ''),
              email: targetUser.cloud?.email || '',
              ts: Date.now(),
            });
          }
        }

        if (rec) {
          completeEcosystemToken(token, {
            tgUser: targetUser ? { id: targetUser.id, username: targetUser.username || '', firstName: targetUser.firstName || '' } : rec.tgUser,
            tgId: targetUser?.id || rec.tgId,
            userId: verifiedSbUser?.id || targetUser?.cloud?.userId || rec.userId,
            email: verifiedSbUser?.email || targetUser?.cloud?.email || body.email || rec.email,
            deviceLabel: body.deviceLabel || '',
            supabaseSession: targetUser?.cloud || null,
          });
        }

        return sendJson(res, 200, {
          ok: true,
          ecoConnected: true,
          linked: Boolean(targetUser?.cloud?.email || verifiedSbUser?.email),
          cloudEmail: targetUser?.cloud?.email || verifiedSbUser?.email || null,
          appLanguage: targetUser?.lang || 'ru',
          deviceToken: createEcoDeviceToken(targetUser.id, rec),
          deviceTokenExpiresAt: Number(rec.deviceTokenExpiresAt),
          telegramUser: targetUser ? { id: targetUser.id, username: targetUser.username || '', firstName: targetUser.firstName || '' } : null,
          apiUrl: liveApiUrl || publicBase,
          telegramDownloads: targetUser ? buildMergedTelegramSaved(targetUser, publicBase) : [],
          playlists: targetUser ? (targetUser.playlists || []) : [],
        });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/ecosystem/status' && req.method === 'GET') {
      const tok = String(u.searchParams.get('token') || '').trim();
      const rec = tok ? getConnectToken(tok) : null;
      if (!rec) return sendJson(res, 200, { ok: true, status: 'expired', ecoConnected: false });
      const linkedTgId = String(rec.tgId || rec.tgUser?.id || '');
      const user = linkedTgId ? getUser(linkedTgId) : (rec.userId ? findUserByCloudUserId(rec.userId) : null);
      const isLinked = rec.status === 'linked';
      return sendJson(res, 200, {
        ok: true,
        status: rec.status,
        ecoConnected: isLinked && (user ? user.ecoConnected !== false : true),
        appLanguage: user?.lang || 'ru',
        deviceToken: isLinked && user ? createEcoDeviceToken(user.id, rec) : '',
        deviceTokenExpiresAt: isLinked && user ? Number(rec.deviceTokenExpiresAt || 0) : 0,
        cloudEmail: rec.email || user?.cloud?.email || null,
        telegramUser: rec.tgUser || (user ? { id: user.id, username: user.username || '', firstName: user.firstName || '' } : null),
        deviceLabel: rec.deviceLabel || '',
        apiUrl: liveApiUrl || publicBase,
        telegramDownloads: isLinked && user ? buildMergedTelegramSaved(user, publicBase) : [],
        playlists: isLinked && user ? (user.playlists || []) : [],
      });
    }

    if (u.pathname === '/api/ecosystem/disconnect' && req.method === 'POST') {
      try {
        await readJsonBody(req);
        const resolved = await resolveEcoApiUser(req);
        if (resolved.error) return sendJson(res, resolved.status || 401, { ok: false, error: resolved.error });
        const user = resolved.user;
        if (!user) return sendJson(res, 404, { ok: false, error: 'Подключённый Telegram-аккаунт не найден.' });
        if (user) {
          user.ecoConnected = false;
          user.ecoTokenVersion = Number(user.ecoTokenVersion || 0) + 1;
          scheduleSave();
          if (user.cloud?.accessToken) {
            await syncTelegramDownloadsToCloud(user.id).catch(() => {});
          }
          for (const k of getAccountKeysForUser(user)) {
            broadcastEvent(k, 'ecosystem_updated', { ecoConnected: false, ts: Date.now() });
          }
        }
        return sendJson(res, 200, { ok: true, ecoConnected: false });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    // Complete browser OAuth -> return session immediately into Telegram Mini App WebView!
    if (u.pathname === '/api/tg-oauth/complete' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'tg_oauth_complete', 20, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много попыток.' });
      }
      try {
        cleanupExpiredOAuthBridges();
        const body = await readJsonBody(req);
        const bridge = String(body.bridge || '').trim();
        const rec = bridge ? tgOAuthBridges.get(bridge) : null;
        if (!rec || rec.expiresAt < Date.now()) {
          return sendJson(res, 400, { ok: false, error: 'Сессия входа устарела. Открой вход в Telegram заново.' });
        }
        const accessToken = String(body.accessToken || body.supabaseSession?.access_token || '').trim();
        if (!accessToken) {
          return sendJson(res, 400, { ok: false, error: 'Не передан access_token.' });
        }
        const checkRes = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
          headers: {
            apikey: config.supabaseAnonKey,
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (!checkRes.ok) {
          return sendJson(res, 401, { ok: false, error: 'Не удалось подтвердить сессию Google/Apple.' });
        }
        const sbUser = await checkRes.json().catch(() => null);
        if (!sbUser?.id) {
          return sendJson(res, 401, { ok: false, error: 'Некорректный пользователь.' });
        }
        const refreshToken = String(body.refreshToken || body.supabaseSession?.refresh_token || '');
        const expiresAt = Number(body.expiresAt || body.supabaseSession?.expires_at) || Math.floor(Date.now() / 1000) + 3500;
        const user = getUser(rec.tgId);
        user.cloud = {
          email: String(sbUser.email || ''),
          userId: String(sbUser.id),
          accessToken,
          refreshToken,
          expiresAt,
        };
        scheduleSave();
        await syncUserCloud(rec.tgId, rec.tgId, true).catch(() => {});
        await syncTelegramDownloadsToCloud(rec.tgId).catch(() => {});
        notifyUserLibraryUpdated(rec.tgId);

        const clientSession = {
          access_token: accessToken,
          refresh_token: refreshToken,
          expires_at: expiresAt,
          user: sbUser,
        };
        rec.status = 'linked';
        rec.email = String(sbUser.email || '');
        rec.supabaseSession = clientSession;

        return sendJson(res, 200, {
          ok: true,
          email: rec.email,
          botDeepLink: `https://t.me/${config.botUsername}?startapp=profile`,
        });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // Live authoritative Ecosystem Connection check for Website / Desktop / Mobile Web
    if (u.pathname === '/api/ecosystem/me' && req.method === 'GET') {
      try {
        const resolved = await resolveEcoApiUser(req);
        if (resolved.error) {
          return sendJson(res, 200, { ok: true, ecoConnected: false, linked: false });
        }
        const user = resolved.user;
        if (!user) {
          return sendJson(res, 200, { ok: true, ecoConnected: false, linked: false });
        }
        const isConnected = typeof user.ecoConnected === 'boolean' ? user.ecoConnected : Boolean(user.cloud?.userId);
        return sendJson(res, 200, {
          ok: true,
          ecoConnected: isConnected,
          linked: isConnected,
          cloudEmail: user.cloud?.email || null,
          appLanguage: user.lang || 'ru',
          telegramUser: { id: user.id, username: user.username || '', firstName: user.firstName || '' },
          apiUrl: liveApiUrl || publicBase,
          telegramDownloads: isConnected ? buildMergedTelegramSaved(user, publicBase) : [],
          playlists: isConnected ? (user.playlists || []) : [],
        });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // Passwordless 6-Digit OTP Delivery strictly via Email (Resend / SMTP — NEVER sent to Telegram bot!)
    if (u.pathname === '/api/auth/email-otp/send' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'email_otp_send', 8, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много запросов кода. Подожди пару минут.' });
      }
      try {
        cleanupExpiredEmailOtps();
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return sendJson(res, 400, { ok: false, error: 'Введи корректный адрес электронной почты (например, name@gmail.com).' });
        }
        const hasMail = isMailDeliveryConfigured();
        if (!hasMail) {
          return sendJson(res, 503, {
            ok: false,
            deliveredVia: [],
            mailConfigured: false,
            error: 'Почтовый сервис Resend ещё не подключён. Добавь RESEND_API_KEY в telegram-bot/.env.',
          });
        }

        const linkedTgUser = findUserByCloudEmail(email);
        const existingEmailAcc = getEmailAccount(email);
        const code = String(crypto.randomInt(100000, 1000000));
        const salt = crypto.randomBytes(16).toString('hex');

        const mailRes = await sendOtpCodeEmail({ to: email, token: code });
        if (!mailRes?.ok) {
          return sendJson(res, 502, {
            ok: false,
            deliveredVia: [],
            mailConfigured: true,
            error: mailRes?.error || 'Не удалось отправить письмо через Resend. Проверь API-ключ и адрес отправителя.',
          });
        }

        emailOtpChallenges.set(email, {
          codeHash: hashOtpCode(code, salt),
          salt,
          tgId: linkedTgUser?.id || '',
          expiresAt: Date.now() + 15 * 60 * 1000,
          attempts: 0,
        });

        return sendJson(res, 200, {
          ok: true,
          deliveredVia: ['email'],
          provider: mailRes.provider || (process.env.RESEND_API_KEY ? 'resend' : 'smtp'),
          mailConfigured: true,
          isRegistered: Boolean(existingEmailAcc || linkedTgUser),
        });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/auth/email-otp/verify' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'email_otp_verify', 12, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много попыток ввода кода.' });
      }
      try {
        cleanupExpiredEmailOtps();
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const code = String(body.code || '').replace(/\D/g, '').slice(0, 6);
        const rec = emailOtpChallenges.get(email);
        if (!rec || rec.expiresAt < Date.now() || code.length !== 6) {
          return sendJson(res, 400, { ok: false, error: 'Код недействителен или истёк. Запроси новый 6-значный код.' });
        }
        rec.attempts = Number(rec.attempts || 0) + 1;
        if (rec.attempts > 5) {
          emailOtpChallenges.delete(email);
          return sendJson(res, 429, { ok: false, error: 'Превышено число попыток. Запроси новый код.' });
        }
        const computed = hashOtpCode(code, rec.salt);
        if (computed.length !== rec.codeHash.length || !crypto.timingSafeEqual(computed, rec.codeHash)) {
          return sendJson(res, 400, { ok: false, error: 'Неверный 6-значный код.' });
        }
        emailOtpChallenges.delete(email);

        // Upsert verified StevsMedia email account (works for BOTH brand-new registration AND returning sign-in!)
        const linkedUser = rec.tgId ? getUser(rec.tgId) : findUserByCloudEmail(email);
        const { account, isNew } = upsertEmailAccount(email, {
          verified: true,
          lastLoginAt: Date.now(),
          displayName: linkedUser?.displayName || linkedUser?.firstName || '',
        });

        let sessionOut = null;
        if (linkedUser?.cloud?.refreshToken) {
          try {
            const rf = await fetch(`${config.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
              method: 'POST',
              headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
              body: JSON.stringify({ refresh_token: linkedUser.cloud.refreshToken }),
            });
            const rfJson = await rf.json().catch(() => null);
            if (rf.ok && rfJson?.access_token) {
              linkedUser.cloud.accessToken = rfJson.access_token;
              if (rfJson.refresh_token) linkedUser.cloud.refreshToken = rfJson.refresh_token;
              if (rfJson.expires_at) linkedUser.cloud.expiresAt = rfJson.expires_at;
              scheduleSave();
              sessionOut = rfJson;
            }
          } catch {}
        }
        if (!sessionOut && linkedUser?.cloud?.accessToken) {
          const usrCheck = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
            headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${linkedUser.cloud.accessToken}` },
          }).catch(() => null);
          const usrObj = usrCheck?.ok ? await usrCheck.json().catch(() => null) : null;
          if (usrObj?.id) {
            sessionOut = {
              access_token: linkedUser.cloud.accessToken,
              refresh_token: linkedUser.cloud.refreshToken || '',
              expires_at: Number(linkedUser.cloud.expiresAt) || Math.floor(Date.now() / 1000) + 3500,
              user: usrObj,
            };
          }
        }

        const tokenPayload = Buffer.from(
          JSON.stringify({ id: account.id, email: account.email, exp: Date.now() + 90 * 86400 * 1000 })
        ).toString('base64url');
        const tokenSig = crypto.createHmac('sha256', ECO_TOKEN_SECRET).update(`em:${tokenPayload}`).digest('base64url');
        const authToken = `smem.${tokenPayload}.${tokenSig}`;

        const resolvedUser = sessionOut?.user || {
          id: account.id,
          email: account.email,
          app_metadata: { provider: 'email' },
          user_metadata: {
            full_name: account.displayName || '',
            display_name: account.displayName || '',
            avatar_url: account.avatar || '',
          },
        };

        return sendJson(res, 200, {
          ok: true,
          isNewAccount: Boolean(isNew && !account.displayName),
          provider: 'resend_otp',
          authToken,
          session: sessionOut,
          user: resolvedUser,
        });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/auth/email-profile' && req.method === 'POST') {
      try {
        const bearer = String(req.headers.authorization || '').match(/^Bearer\s+(smem\.[^\s]+)$/i)?.[1] || '';
        const parts = bearer.split('.');
        if (parts.length !== 3 || parts[0] !== 'smem') {
          return sendJson(res, 401, { ok: false, error: 'Требуется авторизация.' });
        }
        const expectedSig = crypto.createHmac('sha256', ECO_TOKEN_SECRET).update(`em:${parts[1]}`).digest('base64url');
        if (parts[2].length !== expectedSig.length || !crypto.timingSafeEqual(Buffer.from(parts[2]), Buffer.from(expectedSig))) {
          return sendJson(res, 401, { ok: false, error: 'Недействительный токен.' });
        }
        const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        if (!payload?.email || Number(payload.exp || 0) < Date.now()) {
          return sendJson(res, 401, { ok: false, error: 'Сессия истекла.' });
        }
        const body = await readJsonBody(req);
        const { account } = upsertEmailAccount(payload.email, {
          displayName: body.displayName || body.name || '',
          avatar: typeof body.avatar === 'string' ? body.avatar : undefined,
        });
        return sendJson(res, 200, { ok: true, account });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // Playlist & Taste Migration Analyzer (Spotify / Yandex Music / Apple Music / YouTube Music / Deezer / CSV)
    if (u.pathname === '/api/import/analyze' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'import_analyze', 15, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много запросов анализа. Подожди минуту.' });
      }
      try {
        const body = await readJsonBody(req);
        const rawUrl = String(body.url || '').trim();
        const textList = String(body.textList || '').trim();
        if (!rawUrl && !textList) {
          return sendJson(res, 400, { ok: false, error: 'Вставь ссылку на плейлист или список треков.' });
        }
        const result = await importMusicCollection({
          url: rawUrl,
          textList,
          service: body.service || '',
          fallbackInspectUrl: inspectUrl,
        });
        return sendJson(res, 200, result);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message || 'Не удалось проанализировать ссылку.' });
      }
    }

    // Security Alert on New Sign-In («Новая попытка входа в StevsMedia» -> Email + Telegram!)
    if (u.pathname === '/api/auth/login-alert' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'login_alert', 12, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Too many alerts' });
      }
      try {
        const body = await readJsonBody(req);
        const bearer = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || '';
        if (!bearer) return sendJson(res, 401, { ok: false, error: 'Missing token' });
        const checkRes = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
          headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${bearer}` },
        });
        if (!checkRes.ok) return sendJson(res, 401, { ok: false, error: 'Invalid session' });
        const sbUser = await checkRes.json().catch(() => null);
        if (!sbUser?.id || !sbUser?.email) return sendJson(res, 401, { ok: false, error: 'Invalid user' });

        const device = String(body.deviceLabel || 'StevsMedia').slice(0, 80);
        const method = String(body.method || 'Код на почту').slice(0, 48);
        const locationLabel = String(body.location || body.timezone || 'Не определено').slice(0, 80);
        const timeStr = formatRussianLoginTimestamp(new Date());

        const emailRes = await sendLoginSecurityEmail({
          to: sbUser.email,
          device: `${device} (${method})`,
          location: locationLabel,
          time: timeStr,
        }).catch(() => ({ ok: false }));

        let telegramNotified = false;
        const linkedTgUser = findUserByCloudUserId(sbUser.id);
        if (linkedTgUser?.id) {
          const alertText =
            `🔐 <b>Новая попытка входа в StevsMedia</b>\n\n` +
            `<b>Аккаунт:</b> ${escHtml(sbUser.email)}\n` +
            `<b>Устройство:</b> ${escHtml(device)} (${escHtml(method)})\n` +
            `<b>Регион / часовой пояс:</b> ${escHtml(locationLabel)}\n` +
            `<b>Время:</b> ${escHtml(timeStr)}\n\n` +
            `<i>Если в аккаунт вошли вы, просто проигнорируйте это уведомление.</i>`;
          await sendMessage(linkedTgUser.id, alertText).catch(() => {});
          telegramNotified = true;
        }
        return sendJson(res, 200, { ok: true, emailSent: Boolean(emailRes?.ok), telegramNotified });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // Cross-Device QR Login (Desktop/Web QR -> Mobile/Mini App Scan -> Instant Login)
    if (u.pathname === '/api/qr-login/create' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'qr_create', 20, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много запросов QR-кода.' });
      }
      try {
        const body = await readJsonBody(req);
        const qr = createQrLoginSession({ deviceLabel: body.deviceLabel || 'StevsMedia' });
        const apiForQr = liveApiUrl || publicBase;
        const qrUrl = `${config.platformMobileUrl}?qr_login=${encodeURIComponent(qr.token)}&api=${encodeURIComponent(apiForQr)}`;
        return sendJson(res, 200, {
          ok: true,
          token: qr.token,
          shortCode: qr.shortCode,
          expiresAt: qr.expiresAt,
          qrUrl,
          apiUrl: apiForQr,
        });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/qr-login/status' && req.method === 'GET') {
      const tok = u.searchParams.get('token') || '';
      const result = consumeQrLoginSession(tok);
      if (!result) return sendJson(res, 200, { ok: true, status: 'expired' });
      return sendJson(res, 200, { ok: true, ...result });
    }

    if (u.pathname === '/api/qr-login/approve' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'qr_approve', 15, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много попыток.' });
      }
      try {
        const body = await readJsonBody(req);
        const tokenOrCode = String(body.token || body.code || '').trim();
        if (!tokenOrCode) return sendJson(res, 400, { ok: false, error: 'Не указан QR-код.' });

        // Security: verify caller possesses a real valid Supabase access_token OR verified Telegram initData with linked cloud session!
        let verifiedSession = null;
        const sbSess = body.supabaseSession;
        if (sbSess && sbSess.access_token) {
          const checkRes = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
            headers: {
              apikey: config.supabaseAnonKey,
              Authorization: `Bearer ${sbSess.access_token}`,
            },
          });
          if (checkRes.ok) {
            const sbUser = await checkRes.json().catch(() => null);
            if (sbUser?.id) {
              verifiedSession = {
                access_token: sbSess.access_token,
                refresh_token: sbSess.refresh_token || '',
                expires_at: Number(sbSess.expires_at) || Math.floor(Date.now() / 1000) + 3500,
                user: sbUser,
              };
            }
          }
        }
        if (!verifiedSession) {
          const initHeader = req.headers['x-telegram-init-data'] || '';
          const v = verifyTelegramInitData(initHeader, config.botToken);
          if (v?.user?.id) {
            const tgU = getUser(v.user.id, v.user);
            if (tgU.cloud?.accessToken && tgU.cloud?.userId) {
              verifiedSession = {
                access_token: tgU.cloud.accessToken,
                refresh_token: tgU.cloud.refreshToken || '',
                expires_at: tgU.cloud.expiresAt || Math.floor(Date.now() / 1000) + 3500,
                user: {
                  id: tgU.cloud.userId,
                  email: tgU.cloud.email || '',
                  user_metadata: {
                    full_name: tgU.displayName || tgU.firstName || '',
                    avatar_url: tgU.avatarDataUrl || '',
                  },
                },
              };
            }
          }
        }
        if (!verifiedSession) {
          return sendJson(res, 401, { ok: false, error: 'Сначала войди в аккаунт StevsMedia на этом устройстве.' });
        }
        const approved = approveQrLoginSession(tokenOrCode, verifiedSession);
        if (!approved) {
          return sendJson(res, 400, { ok: false, error: 'QR-код не найден или истёк. Обнови код на компьютере.' });
        }
        return sendJson(res, 200, { ok: true, deviceLabel: approved.deviceLabel });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // Confirm 6-digit /code from Desktop or Web StevsMedia to link Telegram <-> PC account!
    if (u.pathname === '/api/link-confirm' && req.method === 'POST') {
      if (!checkRateLimit(clientIp, 'link_code', 8, 300000)) {
        return sendJson(res, 429, { ok: false, error: 'Слишком много попыток ввода кода. Попробуй через 5 минут.' });
      }
      try {
        const body = await readJsonBody(req);
        const rec = consumeLinkCode(body.code);
        if (!rec) {
          return sendJson(res, 400, { ok: false, error: 'Код неверный или устарел. Запроси новый через /code в боте.' });
        }
        const user = getUser(rec.tgId);
        if (body.supabaseSession && body.supabaseSession.accessToken && body.supabaseSession.userId) {
          user.cloud = {
            email: String(body.supabaseSession.email || body.email || ''),
            userId: String(body.supabaseSession.userId),
            accessToken: String(body.supabaseSession.accessToken),
            refreshToken: String(body.supabaseSession.refreshToken || ''),
            expiresAt: Number(body.supabaseSession.expiresAt) || Math.floor(Date.now() / 1000) + 3500,
          };
          scheduleSave();
          await syncTelegramDownloadsToCloud(rec.tgId);
        } else if (body.userId) {
          user.cloud = {
            ...(user.cloud || {}),
            userId: String(body.userId),
            email: String(body.email || user.cloud?.email || ''),
          };
          scheduleSave();
        }

        const decoratedDownloads = buildMergedTelegramSaved(user, publicBase);
        for (const k of getAccountKeysForUser(user)) {
          broadcastEvent(k, 'library_updated', { linked: true, ts: Date.now() });
        }
        return sendJson(res, 200, {
          ok: true,
          telegramUser: {
            id: user.id,
            username: user.username || '',
            firstName: user.firstName || '',
          },
          accountKey: `tg:${user.id}`,
          accentColor: user.accentColor || '#e4e4e7',
          telegramDownloads: decoratedDownloads,
          playlists: user.playlists || [],
          wrapped: computeYearWrapped(user.id),
        });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // Desktop/Web local helper: fetch fresh Telegram downloads for an already linked Supabase userId or tgId
    if (u.pathname === '/api/linked-downloads' && req.method === 'GET') {
      const userId = u.searchParams.get('userId') || '';
      const tgIdParam = u.searchParams.get('tgId') || '';
      const resolved = await resolveEcoApiUser(req, { userId, tgId: tgIdParam });
      if (resolved.error) return sendJson(res, resolved.status || 401, { ok: false, error: resolved.error });
      const user = resolved.user;
      if (!user) {
        return sendJson(res, 200, { ok: true, linked: false, telegramDownloads: [], playlists: [] });
      }
      if (user.ecoConnected === false) {
        return sendJson(res, 200, { ok: true, linked: false, ecoConnected: false, telegramDownloads: [], playlists: [] });
      }
      return sendJson(res, 200, {
        ok: true,
        linked: true,
        telegramUser: {
          id: user.id,
          username: user.username || '',
          firstName: user.firstName || '',
        },
        accountKey: `tg:${user.id}`,
        accentColor: user.accentColor || '#e4e4e7',
        telegramDownloads: buildMergedTelegramSaved(user, publicBase),
        playlists: user.playlists || [],
        wrapped: computeYearWrapped(user.id),
      });
    }

    // Live search across Spotify, YouTube, SoundCloud, or StevsMedia catalog
    if (u.pathname === '/api/search' && req.method === 'GET') {
      const q = u.searchParams.get('q') || '';
      const src = u.searchParams.get('source') || 'sp';
      try {
        if (src === 'sm') {
          return sendJson(res, 200, { ok: true, source: 'sm', items: searchCatalog(q, 14) });
        }
        const normSrc = src === 'sc' ? 'sc' : src === 'yt' ? 'yt' : 'sp';
        const items = await searchExternal(q, normSrc, 12);
        return sendJson(res, 200, { ok: true, source: normSrc, items });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // ─── Global Music Aggregator API (100M+ copyrighted + Royalty-Free CC Audius + Synced Lyrics + Studio Stream) ───
    if (u.pathname === '/api/music/search' && req.method === 'GET') {
      const q = u.searchParams.get('q') || '';
      const limit = Math.min(30, Math.max(4, Number(u.searchParams.get('limit')) || 12));
      const tier = u.searchParams.get('tier') || 'all';
      try {
        const result = await searchGlobalCatalog(q, limit, tier);
        return sendJson(res, 200, { ok: true, ...result });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/music/free' && req.method === 'GET') {
      const limit = Math.min(40, Math.max(6, Number(u.searchParams.get('limit')) || 24));
      const genre = u.searchParams.get('genre') || '';
      try {
        const data = await getRoyaltyFreeTrending(limit, genre);
        return sendJson(res, 200, { ok: true, ...data });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/music/lyrics' && req.method === 'GET') {
      const artist = u.searchParams.get('artist') || '';
      const title = u.searchParams.get('title') || '';
      const duration = Number(u.searchParams.get('duration')) || 0;
      try {
        const lyrics = await getSyncedLyrics({ artist, title, duration });
        return sendJson(res, 200, { ok: true, ...lyrics });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // ─── Unified Multi-Device Registry (Desktop macOS/Windows + Browser + iPhone/Android + Telegram) ───
    if (u.pathname === '/api/devices/heartbeat' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const initHeader = req.headers['x-telegram-init-data'] || '';
        const verifiedInit = initHeader ? verifyTelegramInitData(initHeader, config.botToken) : null;
        const tgId = verifiedInit?.user?.id ? String(verifiedInit.user.id) : String(body.tgId || '').trim();
        const userId = String(body.userId || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const deviceId = String(body.deviceId || '').trim();
        if (!deviceId || (!userId && !email && !tgId)) {
          return sendJson(res, 400, { ok: false, error: 'Missing deviceId or account identity.' });
        }
        recordAccountDevice({
          userId,
          email,
          tgId,
          deviceId,
          label: body.label || 'Устройство StevsMedia',
          kind: body.kind || 'web',
          platform: body.platform || '',
          isPlaying: Boolean(body.isPlaying),
          trackTitle: body.trackTitle || '',
        });
        const snapshot = listAccountDevices({ userId, email, tgId });
        return sendJson(res, 200, { ok: true, ...snapshot });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/devices' && req.method === 'GET') {
      const userId = u.searchParams.get('userId') || '';
      const email = u.searchParams.get('email') || '';
      const tgId = u.searchParams.get('tgId') || '';
      if (!userId && !email && !tgId) {
        return sendJson(res, 200, { ok: true, devices: [], totalCount: 0, onlineCount: 0, telegramLinked: false });
      }
      const snapshot = listAccountDevices({ userId, email, tgId });
      return sendJson(res, 200, { ok: true, ...snapshot });
    }

    if (u.pathname === '/api/devices/remove' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const removed = removeAccountDevice({
          userId: body.userId || '',
          email: body.email || '',
          tgId: body.tgId || '',
          deviceId: body.deviceId || '',
        });
        const snapshot = listAccountDevices({
          userId: body.userId || '',
          email: body.email || '',
          tgId: body.tgId || '',
        });
        return sendJson(res, 200, { ok: true, removed, ...snapshot });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/music/charts' && req.method === 'GET') {
      const limit = Math.min(50, Math.max(5, Number(u.searchParams.get('limit')) || 20));
      try {
        const charts = await getGlobalCharts(limit);
        return sendJson(res, 200, { ok: true, ...charts });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/music/artist' && req.method === 'GET') {
      const id = u.searchParams.get('id') || '';
      const name = u.searchParams.get('name') || '';
      try {
        const profile = await getGlobalArtist({ id, name });
        if (!profile) return sendJson(res, 404, { ok: false, error: 'Исполнитель не найден в мировом каталоге.' });
        return sendJson(res, 200, { ok: true, ...profile });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/music/album' && req.method === 'GET') {
      const id = u.searchParams.get('id') || '';
      try {
        const albumData = await getGlobalAlbum(id);
        if (!albumData) return sendJson(res, 404, { ok: false, error: 'Альбом не найден.' });
        return sendJson(res, 200, { ok: true, ...albumData });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/music/prefetch' && req.method === 'GET') {
      const meta = {
        id: u.searchParams.get('id') || '',
        title: u.searchParams.get('title') || '',
        artist: u.searchParams.get('artist') || '',
        duration: Number(u.searchParams.get('duration')) || 0,
        previewUrl: u.searchParams.get('preview') || '',
      };
      void resolveFastAudioStream(meta).catch(() => {});
      return sendJson(res, 200, { ok: true, queued: true });
    }

    if (u.pathname === '/api/music/prefetch-batch' && req.method === 'POST') {
      const body = await readJsonBody(req).catch(() => ({}));
      const count = prefetchAudioBatch(body?.tracks || []);
      return sendJson(res, 200, { ok: true, queued: count });
    }

    if (u.pathname === '/api/music/recommendations' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const result = await generatePersonalizedRecommendations({
          mode: body.mode || 'weekly',
          seedArtists: Array.isArray(body.seedArtists) ? body.seedArtists : [],
          stationId: body.stationId || '',
          excludeIds: Array.isArray(body.excludeIds) ? body.excludeIds : [],
          excludeKeys: Array.isArray(body.excludeKeys) ? body.excludeKeys : [],
          limit: Number(body.limit) || (body.mode === 'radar' ? 20 : body.mode === 'station' ? 50 : 30),
        });
        return sendJson(res, 200, { ok: true, ...result });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/music/home-feed' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const feed = await generatePersonalizedHomeFeed({
          seedArtists: Array.isArray(body.seedArtists) ? body.seedArtists : [],
          searchQueries: Array.isArray(body.searchQueries) ? body.searchQueries : [],
          excludeIds: Array.isArray(body.excludeIds) ? body.excludeIds : [],
        });
        return sendJson(res, 200, { ok: true, ...feed });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/music/similar' && req.method === 'GET') {
      try {
        const result = await getGlobalSimilarTracks({
          artist: u.searchParams.get('artist') || '',
          title: u.searchParams.get('title') || '',
          id: u.searchParams.get('id') || '',
          limit: Number(u.searchParams.get('limit')) || 12,
        });
        return sendJson(res, 200, { ok: true, ...result });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    if (u.pathname === '/api/music/stream' && (req.method === 'GET' || req.method === 'HEAD')) {
      const meta = {
        id: u.searchParams.get('id') || '',
        title: u.searchParams.get('title') || '',
        artist: u.searchParams.get('artist') || '',
        duration: Number(u.searchParams.get('duration')) || 0,
        previewUrl: u.searchParams.get('preview') || '',
        fmt: u.searchParams.get('fmt') || '',
        download: u.searchParams.get('download') === '1',
      };
      return proxyGlobalAudioStream(req, res, meta);
    }

    // Inspect any Spotify / YouTube / SoundCloud / Apple Music / Yandex Music / TikTok / Reels URL right inside Mini App!
    if (u.pathname === '/api/inspect-url' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const rawUrl = String(body.url || '').trim();
        if (!rawUrl) return sendJson(res, 400, { ok: false, error: 'Вставь ссылку.' });
        const info = await inspectUrl(rawUrl);
        return sendJson(res, 200, { ok: true, info });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }

    // Load cached playlist inspection payload for deep links from Telegram chat (?pl=<tok>)
    if (u.pathname === '/api/inspect-payload' && req.method === 'GET') {
      const tok = String(u.searchParams.get('tok') || '').trim();
      const payload = tok ? getCallbackPayload(tok) : null;
      if (!payload || payload.type !== 'ext_playlist' || !Array.isArray(payload.tracks)) {
        return sendJson(res, 404, { ok: false, error: 'Список устарел — вставь ссылку в поиск.' });
      }
      return sendJson(res, 200, {
        ok: true,
        info: {
          kind: 'playlist',
          title: payload.title || 'Плейлист',
          platform: { id: payload.tracks[0]?.source || 'playlist', label: payload.platform || 'Playlist' },
          url: payload.url || '',
          thumb: payload.thumb || payload.tracks[0]?.thumb || '',
          totalCount: payload.tracks.length,
          tracks: payload.tracks,
        },
      });
    }

    // Authenticated Mini App actions -> verified by Telegram initData HMAC-SHA256
    const initData = req.headers['x-telegram-init-data'] || '';
    const verified = verifyTelegramInitData(initData, config.botToken);
    let tgUser = verified?.user || null;
    let tgId = tgUser?.id || 0;
    if (!verified) {
      // Native/PWA clients can manage the same library with the short-lived
      // ecosystem device credential, while Telegram WebApps use initData.
      const resolved = await resolveEcoApiUser(req, { tgId: u.searchParams.get('tgId') || '' });
      if (resolved.error || !resolved.user) {
        return sendJson(res, resolved.status || 401, { ok: false, error: resolved.error || 'Открой приложение из чата @StevsMedia_bot.' });
      }
      tgId = Number(resolved.user.id);
      tgUser = { id: tgId, username: resolved.user.username || '', first_name: resolved.user.firstName || '' };
    }

    try {
      if ((u.pathname === '/api/me' || u.pathname === '/api/downloads') && req.method === 'GET') {
        const user = getUser(tgId, tgUser);
        if (user.cloud?.accessToken) {
          void syncUserCloud(tgId, tgId, true).catch(() => {});
        }
        const linkedSession =
          user.cloud?.accessToken && user.cloud?.userId
            ? {
                access_token: user.cloud.accessToken,
                refresh_token: user.cloud.refreshToken || '',
                expires_at: Number(user.cloud.expiresAt) || Math.floor(Date.now() / 1000) + 3500,
                user: {
                  id: user.cloud.userId,
                  email: user.cloud.email || '',
                  user_metadata: {
                    full_name: user.displayName || user.firstName || tgUser.first_name || '',
                  },
                },
              }
            : null;
        return sendJson(res, 200, {
          ok: true,
          user: {
            id: user.id,
            firstName: user.firstName || tgUser.first_name || '',
            username: user.username || tgUser.username || '',
            displayName: user.displayName || user.firstName || tgUser.first_name || 'StevsMedia User',
            avatarDataUrl: user.avatarDataUrl || '',
            themeMode: user.themeMode === 'midnight' ? 'obsidian' : (user.themeMode || 'obsidian'),
            themePreset: user.themePreset || 'crimson',
            lang: user.lang || 'ru',
            accentColor: user.accentColor || '#e11d48',
            ecoConnected: typeof user.ecoConnected === 'boolean' ? user.ecoConnected : Boolean(user.cloud?.accessToken),
            interests: user.interests || ['Phonk', 'Slowed', 'Remix', 'Drift'],
          },
          ecoConnected: typeof user.ecoConnected === 'boolean' ? user.ecoConnected : Boolean(user.cloud?.accessToken),
          accountKeys: getAccountKeysForUser(user),
          linkedEmail: user.cloud?.email || null,
          linkedUserId: user.cloud?.userId || null,
          linkedSession,
          searchHistory: user.searchHistory || [],
          miniFavorites: (user.miniFavorites || []).map((d) => decorateDownloadItem(d, publicBase)),
          recentPlayed: (user.recentPlayed || []).map((d) => decorateDownloadItem(d, publicBase)),
          telegramDownloads: (user.telegramDownloads || [])
            .filter((d) => d && !isJunkTrackMeta(d.title, d.artist))
            .map((d) => decorateDownloadItem(d, publicBase)),
          playlists: (user.playlists || []).map((pl) => ({
            ...pl,
            tracks: (pl.tracks || []).map((t) => decorateDownloadItem(t, publicBase) || t),
          })),
          cloudFavorites: user.cloudFavorites || [],
          cloudPlaylists: user.cloudPlaylists || [],
          stats30d: computeListeningChart30d(tgId),
          wrapped: computeYearWrapped(tgId),
          recapSeasonActive: isNewYearRecapSeason(),
        });
      }

      if (u.pathname === '/api/tg-oauth/start' && req.method === 'POST') {
        cleanupExpiredOAuthBridges();
        const bridge = crypto.randomBytes(24).toString('hex');
        tgOAuthBridges.set(bridge, {
          tgId,
          status: 'pending',
          email: '',
          supabaseSession: null,
          expiresAt: Date.now() + 10 * 60 * 1000,
        });
        return sendJson(res, 200, { ok: true, bridge });
      }

      if (u.pathname === '/api/tg-oauth/poll' && req.method === 'GET') {
        cleanupExpiredOAuthBridges();
        const bridge = String(u.searchParams.get('bridge') || '').trim();
        const rec = bridge ? tgOAuthBridges.get(bridge) : null;
        if (!rec || rec.tgId !== tgId) {
          return sendJson(res, 200, { ok: true, status: 'expired' });
        }
        if (rec.status !== 'linked') {
          return sendJson(res, 200, { ok: true, status: 'pending' });
        }
        const sess = rec.supabaseSession;
        const email = rec.email;
        tgOAuthBridges.delete(bridge);
        return sendJson(res, 200, { ok: true, status: 'linked', email, supabaseSession: sess });
      }

      if (u.pathname === '/api/auth/attach-session' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const accessToken = String(body.accessToken || body.supabaseSession?.access_token || '').trim();
        if (!accessToken) {
          return sendJson(res, 400, { ok: false, error: 'Missing accessToken' });
        }
        const checkRes = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
          headers: {
            apikey: config.supabaseAnonKey,
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (!checkRes.ok) return sendJson(res, 401, { ok: false, error: 'Invalid Supabase session' });
        const sbUser = await checkRes.json().catch(() => null);
        if (!sbUser?.id) return sendJson(res, 401, { ok: false, error: 'Invalid user' });
        const user = getUser(tgId, tgUser);
        user.cloud = {
          email: String(sbUser.email || ''),
          userId: String(sbUser.id),
          accessToken,
          refreshToken: String(body.refreshToken || body.supabaseSession?.refresh_token || ''),
          expiresAt: Number(body.expiresAt || body.supabaseSession?.expires_at) || Math.floor(Date.now() / 1000) + 3500,
        };
        scheduleSave();
        await syncUserCloud(tgId, tgId, true).catch(() => {});
        await syncTelegramDownloadsToCloud(tgId).catch(() => {});
        return sendJson(res, 200, {
          ok: true,
          email: user.cloud.email,
          cloudFavorites: user.cloudFavorites,
          cloudPlaylists: user.cloudPlaylists,
        });
      }

      if (u.pathname === '/api/profile' && req.method === 'POST') {
        const body = await readJsonBody(req, 400 * 1024);
        const updated = updateUserProfile(tgId, body);
        void syncTelegramDownloadsToCloud(tgId);
        if (typeof body.lang === 'string' && updated.lang) {
          for (const key of getAccountKeysForUser(updated)) {
            broadcastEvent(key, 'ecosystem_updated', { lang: updated.lang, ts: Date.now() });
          }
        }
        return sendJson(res, 200, {
          ok: true,
          user: {
            id: updated.id,
            firstName: updated.firstName,
            username: updated.username,
            displayName: updated.displayName,
            avatarDataUrl: updated.avatarDataUrl,
            themeMode: updated.themeMode || 'obsidian',
            themePreset: updated.themePreset,
            lang: updated.lang || 'ru',
            accentColor: updated.accentColor,
            interests: updated.interests,
          },
        });
      }

      if (u.pathname === '/api/activity' && req.method === 'POST') {
        const body = await readJsonBody(req);
        if (body.type === 'search' && body.query) {
          recordUserSearch(tgId, body.query);
        } else if (body.type === 'play' && body.track) {
          recordUserPlay(tgId, body.track);
        } else if (body.type === 'fav' && body.track) {
          const favRes = toggleUserMiniFavorite(tgId, body.track);
          notifyUserLibraryUpdated(tgId);
          void syncTelegramFavoriteToCloud(tgId, body.track, favRes.saved);
          void syncTelegramDownloadsToCloud(tgId);
          return sendJson(res, 200, { ok: true, saved: favRes.saved, miniFavorites: favRes.list });
        }
        return sendJson(res, 200, { ok: true, stats30d: computeListeningChart30d(tgId) });
      }

      if (u.pathname === '/api/wrapped' && req.method === 'GET') {
        return sendJson(res, 200, { ok: true, wrapped: computeYearWrapped(tgId) });
      }

      if (u.pathname === '/api/link-code' && req.method === 'POST') {
        const { code, expiresAt } = createLinkCode(tgId, tgUser);
        return sendJson(res, 200, { ok: true, code, expiresAt });
      }

      if (u.pathname === '/api/accent' && req.method === 'POST') {
        const body = await readJsonBody(req);
        setUserAccentColor(tgId, body.accentColor);
        void syncTelegramDownloadsToCloud(tgId);
        return sendJson(res, 200, { ok: true, accentColor: getUser(tgId).accentColor });
      }

      if (u.pathname === '/api/library-add' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const track = body.track && typeof body.track === 'object' ? body.track : body;
        const item = recordDownload(tgId, {
          title: track.title || 'Трек',
          artist: track.artist || 'StevsMedia',
          album: track.album || '',
          source: track.source || 'web',
          duration: track.duration || 0,
          url: track.url || '',
          catalogId: track.catalogId || '',
          thumbUrl: track.thumb || track.thumbUrl || '',
        });
        void syncTelegramDownloadsToCloud(tgId);
        return sendJson(res, 200, { ok: true, item: decorateDownloadItem(item, publicBase) });
      }

      if (u.pathname === '/api/auth/login-password' && req.method === 'POST') {
        if (!checkRateLimit(clientIp, 'pw_login', 10, 300000)) {
          return sendJson(res, 429, { ok: false, error: 'Слишком много попыток входа. Подожди 5 минут.' });
        }
        const body = await readJsonBody(req);
        const resPw = await signInWithPassword(body.email, body.password);
        if (!resPw.ok) return sendJson(res, 400, resPw);
        const user = getUser(tgId, tgUser);
        user.cloud = resPw.session;
        scheduleSave();
        await syncUserCloud(tgId, tgId, true);
        await syncTelegramDownloadsToCloud(tgId);
        return sendJson(res, 200, {
          ok: true,
          email: user.cloud.email,
          cloudFavorites: user.cloudFavorites,
          cloudPlaylists: user.cloudPlaylists,
        });
      }

      if (u.pathname === '/api/auth/signup-password' && req.method === 'POST') {
        if (!checkRateLimit(clientIp, 'pw_signup', 6, 300000)) {
          return sendJson(res, 429, { ok: false, error: 'Слишком много попыток регистрации. Подожди 5 минут.' });
        }
        const body = await readJsonBody(req);
        const resUp = await signUpWithPassword(body.email, body.password, body.displayName || tgUser.first_name || '');
        if (!resUp.ok) return sendJson(res, 400, resUp);
        if (resUp.session) {
          const user = getUser(tgId, tgUser);
          user.cloud = resUp.session;
          scheduleSave();
          await syncUserCloud(tgId, tgId, true);
          await syncTelegramDownloadsToCloud(tgId);
        }
        return sendJson(res, 200, {
          ok: true,
          needsConfirm: Boolean(resUp.needsConfirm),
          email: resUp.session?.email || resUp.email || body.email,
        });
      }

      if (u.pathname === '/api/auth/send-otp' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const resOtp = await sendEmailOtp(body.email);
        return sendJson(res, resOtp.ok ? 200 : 400, resOtp);
      }

      if (u.pathname === '/api/auth/verify-otp' && req.method === 'POST') {
        if (!checkRateLimit(clientIp, 'otp_verify', 8, 300000)) {
          return sendJson(res, 429, { ok: false, error: 'Слишком много попыток ввода кода. Подожди 5 минут.' });
        }
        const body = await readJsonBody(req);
        const resVer = await verifyEmailOtp(body.email, body.code);
        if (!resVer.ok) return sendJson(res, 400, resVer);
        const user = getUser(tgId, tgUser);
        user.cloud = resVer.session;
        scheduleSave();
        await syncUserCloud(tgId, tgId, true);
        await syncTelegramDownloadsToCloud(tgId);
        return sendJson(res, 200, {
          ok: true,
          email: user.cloud.email,
          cloudFavorites: user.cloudFavorites,
          cloudPlaylists: user.cloudPlaylists,
        });
      }

      if (u.pathname === '/api/auth/logout' && req.method === 'POST') {
        const user = getUser(tgId, tgUser);
        user.cloud = null;
        user.cloudFavorites = [];
        user.cloudPlaylists = [];
        scheduleSave();
        return sendJson(res, 200, { ok: true });
      }

      if (u.pathname === '/api/send-catalog' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const track = getCatalogTrackById(body.id);
        if (!track) return sendJson(res, 404, { ok: false, error: 'Трек не найден.' });
        void deliverCatalogTrack(tgId, tgId, track);
        return sendJson(res, 200, { ok: true, message: `Отправляю «${track.title}» в твой чат!` });
      }

      if (u.pathname === '/api/download-miniapp' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const track = body.track && typeof body.track === 'object' ? body.track : body;
        if (!track || (!track.url && !track.catalogId && !track.searchQuery && !track.title)) {
          return sendJson(res, 400, { ok: false, error: 'Укажи трек или ссылку.' });
        }
        const result = await downloadTrackToMiniAppOnly(tgId, track, publicBase);
        return sendJson(res, 200, {
          ok: true,
          alreadyCached: Boolean(result.alreadyCached),
          track: result.track,
          message: result.alreadyCached
            ? `✓ «${result.track?.title || 'Трек'}» уже в Плейлисте Telegram`
            : `✓ «${result.track?.title || 'Трек'}» скачан в Mini App!`,
        });
      }

      if (u.pathname === '/api/send-to-chat' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const track = body.track && typeof body.track === 'object' ? body.track : body;
        if (!track || (!track.url && !track.catalogId && !track.fileId && !track.audioId && !track.id && !track.title)) {
          return sendJson(res, 400, { ok: false, error: 'Укажи трек для отправки в чат.' });
        }
        const result = await sendTrackToChatInstant(tgId, track);
        return sendJson(res, 200, result);
      }

      if (u.pathname === '/api/download-url' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const rawUrl = String(body.url || '').trim();
        if (!rawUrl) return sendJson(res, 400, { ok: false, error: 'Укажи ссылку.' });
        const meta = body.meta && typeof body.meta === 'object' ? body.meta : {};
        if (meta.searchQuery && ['spotify', 'apple_music', 'yandex'].includes(meta.source)) {
          const { deliveryTarget, meta: dMeta } = prepareTrackDeliveryMeta({ ...meta, url: rawUrl });
          void deliverExternalUrl(tgId, tgId, deliveryTarget, dMeta);
        } else if (body.directTrack) {
          void deliverExternalUrl(tgId, tgId, rawUrl, meta);
        } else {
          void handleIncomingUrl(tgId, tgId, rawUrl);
        }
        return sendJson(res, 200, { ok: true, message: 'Скачиваю MP3 — трек скоро прилетит в чат и появится в медиатеке!' });
      }

      if (u.pathname === '/api/download-batch' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const tracks = Array.isArray(body.tracks) ? body.tracks : [];
        if (!tracks.length) return sendJson(res, 400, { ok: false, error: 'Нет треков для скачивания.' });
        void runBatchDownload(tgId, tgId, String(body.title || 'Плейлист'), tracks);
        return sendJson(res, 200, { ok: true, message: `Начинаю скачивание ${Math.min(100, tracks.length)} треков в чат!` });
      }

      const serializePlaylists = (uObj) =>
        (uObj.playlists || []).map((pl) => ({
          ...pl,
          tracks: (pl.tracks || []).map((t) => decorateDownloadItem(t, publicBase) || t),
        }));

      if (u.pathname === '/api/playlists' && req.method === 'GET') {
        const user = getUser(tgId, tgUser);
        return sendJson(res, 200, {
          ok: true,
          playlists: serializePlaylists(user),
          telegramDownloads: (user.telegramDownloads || [])
            .filter((d) => d && !isJunkTrackMeta(d.title, d.artist))
            .map((d) => decorateDownloadItem(d, publicBase)),
          cloudEmail: user.cloud?.email || null,
          ecoConnected: typeof user.ecoConnected === 'boolean' ? user.ecoConnected : Boolean(user.cloud?.accessToken),
          cloudFavorites: user.cloudFavorites || [],
          cloudPlaylists: user.cloudPlaylists || [],
        });
      }

      if (u.pathname === '/api/playlists' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const pl = createUserPlaylist(tgId, body.name, body.tracks || []);
        if (!pl) return sendJson(res, 400, { ok: false, error: 'Укажи название плейлиста.' });
        const user = getUser(tgId, tgUser);
        notifyUserLibraryUpdated(tgId);
        void syncTelegramDownloadsToCloud(tgId);
        return sendJson(res, 200, { ok: true, playlist: pl, playlists: serializePlaylists(user) });
      }

      if ((u.pathname === '/api/playlists/rename' && req.method === 'POST') || (u.pathname === '/api/playlists' && req.method === 'PATCH')) {
        const body = await readJsonBody(req);
        const pl = renameUserPlaylist(tgId, body.playlistId || body.id, body.name);
        if (!pl) return sendJson(res, 404, { ok: false, error: 'Плейлист не найден или пустое название.' });
        const user = getUser(tgId, tgUser);
        notifyUserLibraryUpdated(tgId);
        void syncTelegramDownloadsToCloud(tgId);
        return sendJson(res, 200, { ok: true, playlist: pl, playlists: serializePlaylists(user) });
      }

      if (u.pathname === '/api/playlists/add' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const resAdd = addTrackToUserPlaylist(tgId, body.playlistId, body.track || {});
        if (!resAdd.ok) return sendJson(res, 404, { ok: false, error: 'Плейлист не найден.' });
        const user = getUser(tgId, tgUser);
        notifyUserLibraryUpdated(tgId);
        void syncTelegramDownloadsToCloud(tgId);
        return sendJson(res, 200, { ...resAdd, playlists: serializePlaylists(user) });
      }

      if (u.pathname === '/api/playlists/remove-track' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const resRem = removeTrackFromUserPlaylist(
          tgId,
          body.playlistId,
          body.trackId || body.id,
          Number.isInteger(body.index) ? body.index : -1
        );
        if (!resRem.ok) return sendJson(res, 404, { ok: false, error: 'Плейлист не найден.' });
        const user = getUser(tgId, tgUser);
        notifyUserLibraryUpdated(tgId);
        void syncTelegramDownloadsToCloud(tgId);
        return sendJson(res, 200, { ...resRem, playlists: serializePlaylists(user) });
      }

      if (u.pathname === '/api/playlists/send' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const user = getUser(tgId, tgUser);
        const pl = user.playlists.find((p) => p.id === body.playlistId);
        if (!pl || !pl.tracks.length) return sendJson(res, 400, { ok: false, error: 'Плейлист пуст.' });
        void runBatchDownload(tgId, tgId, pl.name, pl.tracks);
        return sendJson(res, 200, { ok: true, message: `Отправляю плейлист «${pl.name}» в чат!` });
      }

      if (u.pathname === '/api/playlists' && req.method === 'DELETE') {
        const body = await readJsonBody(req).catch(() => ({}));
        const plId = u.searchParams.get('id') || body.playlistId || body.id || '';
        const deleted = deleteUserPlaylist(tgId, plId);
        const user = getUser(tgId, tgUser);
        notifyUserLibraryUpdated(tgId);
        void syncTelegramDownloadsToCloud(tgId);
        return sendJson(res, 200, { ok: deleted, playlists: serializePlaylists(user) });
      }

      return sendJson(res, 404, { ok: false, error: 'Unknown endpoint' });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  });

  const bindHost =
    process.env.HOST ||
    (process.env.RENDER || process.env.KOYEB_APP_NAME || process.env.FLY_APP_NAME || process.env.RAILWAY_ENVIRONMENT
      ? '0.0.0.0'
      : '127.0.0.1');
  server.listen(config.port, bindHost, () => {
    console.log(`🌐 Mini App & Ecosystem API listening on http://${bindHost}:${config.port}`);
  });
  return server;
}

// ---------------------------------------------------------------------------
// Long Polling Loop (with strict update_id deduplication)
// ---------------------------------------------------------------------------
let polling = true;
let updateOffset = 0;

async function pollLoop() {
  while (polling) {
    try {
      const updates = await callApi(
        'getUpdates',
        {
          offset: updateOffset,
          timeout: 25,
          allowed_updates: ['message', 'callback_query'],
        },
        { timeoutMs: 40000 }
      );
      for (const upd of updates || []) {
        const id = Number(upd.update_id);
        updateOffset = Math.max(updateOffset, id + 1);
        if (!markUpdateProcessed(id)) continue;
        if (upd.message) {
          void handleMessage(upd.message).catch((err) =>
            console.error('[bot] message error:', err.message)
          );
        } else if (upd.callback_query) {
          void handleCallback(upd.callback_query).catch((err) =>
            console.error('[bot] callback error:', err.message)
          );
        }
      }
    } catch (err) {
      if (!polling) break;
      console.warn('[bot] poll retry:', err.message);
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
}

async function main() {
  acquireSingleInstanceLock();
  const me = await callApi('getMe');
  console.log(`🤖 StevsMedia Bot online: @${me.username} (id ${me.id})`);
  console.log(`🎵 Catalog loaded: ${getCatalogTracks().length} tracks`);
  console.log(`🔧 yt-dlp: ${config.ytdlpPath} | ffmpeg: ${config.ffmpegPath}`);

  const server = startApiServer();
  warmupMusicEngine();

  // Start automatic Cloudflare HTTPS tunnel so Telegram Mini App gets LIVE YouTube/SoundCloud search & direct chat delivery!
  const tunnelUrl = await startQuickTunnel();
  await syncBotProfileWithRetry(1);
  if (tunnelUrl) void syncAllCloudLinkedTunnelUrls();
  if (!tunnelUrl) {
    console.log('ℹ️ Running without live HTTPS tunnel (Mini App uses instant Telegram deep-link fallback).');
  }

  const shutdown = () => {
    shuttingDown = true;
    polling = false;
    clearTimeout(menuSyncTimer);
    clearTimeout(tunnelRenewTimer);
    clearTimeout(tunnelRestartTimer);
    clearInterval(tunnelWatchdogTimer);
    flushDbNow();
    releaseSingleInstanceLock();
    try {
      tunnelChild?.kill('SIGTERM');
    } catch {}
    try {
      server.close();
    } catch {}
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await pollLoop();
}

main().catch((err) => {
  releaseSingleInstanceLock();
  console.error('❌ Fatal bot error:', err);
  process.exit(1);
});
