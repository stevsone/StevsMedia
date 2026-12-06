import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { config } from './lib/env.js';
import {
  formatDuration,
  getCatalogTrackById,
  getCatalogTracks,
  searchCatalog,
} from './lib/catalog.js';
import {
  addTrackToUserPlaylist,
  createUserPlaylist,
  deleteUserPlaylist,
  flushDbNow,
  getCachedFileId,
  getCallbackPayload,
  getUser,
  putCallbackPayload,
  recordDownload,
  scheduleSave,
  setCachedFileId,
  setPending,
} from './lib/store.js';
import {
  detectPlatform,
  downloadAudioMp3,
  extractFirstUrl,
  inspectUrl,
  searchExternal,
} from './lib/downloader.js';
import { fetchCloudLibrary, sendEmailOtp, verifyEmailOtp } from './lib/supabase.js';
import {
  answerCallbackQuery,
  callApi,
  deleteMessage,
  editMessageText,
  escHtml,
  sendAudioFile,
  sendChatAction,
  sendMessage,
  setupBotProfile,
  verifyTelegramInitData,
} from './lib/tg.js';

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
const activeTrackDelivery = new Set(); // chatId:sig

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

// ---------------------------------------------------------------------------
// Live WebApp URL & Optional Cloudflare Quick Tunnel for instant Mini App API
// ---------------------------------------------------------------------------
let liveApiUrl = config.apiPublicUrl || '';
let tunnelChild = null;

function buildWebAppUrl(params = {}) {
  const u = new URL(config.webappUrl);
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

function startQuickTunnel() {
  return new Promise((resolve) => {
    if (liveApiUrl || !config.autoTunnel) {
      resolve(liveApiUrl);
      return;
    }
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
        ['tunnel', '--url', `http://127.0.0.1:${config.port}`, '--no-autoupdate'],
        { stdio: ['ignore', 'pipe', 'pipe'] }
      );
      tunnelChild = child;

      let candidateUrl = '';
      const onData = (chunk) => {
        const line = chunk.toString('utf8');
        const m = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
        if (m) candidateUrl = m[0];
        if (candidateUrl && /Registered tunnel connection/i.test(line)) {
          liveApiUrl = candidateUrl;
          console.log(`🚀 Live Mini App HTTPS tunnel registered -> ${liveApiUrl}`);
          void setupBotProfile(buildWebAppUrl({ tab: 'download' })).catch(() => {});
          finish(liveApiUrl);
        }
      };

      child.stdout.on('data', onData);
      child.stderr.on('data', onData);
      child.on('error', () => finish(''));
      child.on('exit', () => {
        if (tunnelChild === child) tunnelChild = null;
        finish('');
      });

      setTimeout(() => finish(liveApiUrl), 18000);
    } catch {
      finish('');
    }
  });
}

// ---------------------------------------------------------------------------
// Audio Delivery Helpers
// ---------------------------------------------------------------------------
function trackCaption(title, artist, sourceLabel) {
  return `🎵 <b>${escHtml(title)}</b> — ${escHtml(artist)}\n<i>${escHtml(sourceLabel)} · @${escHtml(config.botUsername)}</i>`;
}

function buildTrackAudioMarkup(trackPayload) {
  const tok = putCallbackPayload({ type: 'addpl_pick', track: trackPayload });
  return {
    inline_keyboard: [
      [
        { text: '➕ В плейлист', callback_data: `ap:${tok}` },
        webAppButton('⬇️ Загрузчик', { q: trackPayload.title }),
      ],
    ],
  };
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
    };

    await sendChatAction(chatId, 'upload_voice');
    const sent = await sendAudioFile(chatId, {
      fileId: cachedId || undefined,
      filePath: cachedId ? undefined : track.audioPath,
      thumbPath: cachedId ? undefined : track.coverPath,
      title: track.title,
      performer: track.artist,
      duration: track.duration,
      caption: trackCaption(track.title, track.artist, 'StevsMedia'),
      reply_markup: buildTrackAudioMarkup({ ...trackPayload, fileId: cachedId || '' }),
    });
    const newFileId = sent?.audio?.file_id;
    if (newFileId) setCachedFileId(cacheKey, newFileId);
    recordDownload(tgId, trackPayload);
    return true;
  } catch (err) {
    await sendMessage(chatId, `⚠️ Не удалось отправить «${escHtml(track.title)}»: ${escHtml(err.message)}`);
    return false;
  } finally {
    setTimeout(() => activeTrackDelivery.delete(deliveryKey), 1500);
  }
}

async function deliverExternalUrl(chatId, tgId, url, fallbackMeta = {}, statusMsgId = null) {
  const normKey = `url:${crypto.createHash('sha1').update(String(url).trim()).digest('hex')}`;
  const deliveryKey = `${chatId}:${normKey}`;
  if (activeTrackDelivery.has(deliveryKey)) return false;
  activeTrackDelivery.add(deliveryKey);

  let dl = null;
  try {
    const cachedId = getCachedFileId(normKey);
    const platform = detectPlatform(url);

    if (cachedId) {
      const trackPayload = {
        title: fallbackMeta.title || 'Трек',
        artist: fallbackMeta.artist || platform.label,
        duration: fallbackMeta.duration || 0,
        source: platform.id,
        url,
        fileId: cachedId,
      };
      await sendChatAction(chatId, 'upload_voice');
      await sendAudioFile(chatId, {
        fileId: cachedId,
        title: trackPayload.title,
        performer: trackPayload.artist,
        duration: trackPayload.duration,
        caption: trackCaption(trackPayload.title, trackPayload.artist, `${platform.label} · ⚡ кэш`),
        reply_markup: buildTrackAudioMarkup(trackPayload),
      });
      recordDownload(tgId, trackPayload);
      if (statusMsgId) await deleteMessage(chatId, statusMsgId);
      return true;
    }

    let msgId = statusMsgId;
    const dlNotice = `⏳ Скачиваю аудио с <b>${escHtml(platform.label)}</b>…\n<i>Конвертирую в MP3 + обложка</i>`;
    if (!msgId) {
      const m = await sendMessage(chatId, dlNotice);
      msgId = m?.message_id || null;
    } else {
      await editMessageText(chatId, msgId, dlNotice);
    }

    await sendChatAction(chatId, 'upload_voice');
    dl = await downloadAudioMp3(url, fallbackMeta);
    if (msgId) {
      await editMessageText(
        chatId,
        msgId,
        `📤 Отправляю MP3: <b>${escHtml(dl.title)}</b> — ${escHtml(dl.artist)}…`
      );
    }
    const trackPayload = {
      title: dl.title,
      artist: dl.artist,
      duration: dl.duration,
      source: dl.source,
      url: dl.url,
    };
    const sent = await sendAudioFile(chatId, {
      filePath: dl.mp3Path,
      thumbPath: dl.thumbPath,
      title: dl.title,
      performer: dl.artist,
      duration: dl.duration,
      caption: trackCaption(dl.title, dl.artist, dl.platformLabel),
      reply_markup: buildTrackAudioMarkup(trackPayload),
    });
    const fileId = sent?.audio?.file_id;
    if (fileId) setCachedFileId(normKey, fileId);
    recordDownload(tgId, trackPayload);
    if (msgId) await deleteMessage(chatId, msgId);
    return true;
  } catch (err) {
    const errText = `❌ Не удалось скачать аудио:\n<code>${escHtml(String(err.message || err).slice(0, 320))}</code>`;
    if (statusMsgId) await editMessageText(chatId, statusMsgId, errText);
    else await sendMessage(chatId, errText);
    return false;
  } finally {
    dl?.cleanup?.();
    setTimeout(() => activeTrackDelivery.delete(deliveryKey), 1500);
  }
}

// ---------------------------------------------------------------------------
// Search, URL Handling & Clean Downloader-First Menus
// ---------------------------------------------------------------------------
async function renderSearchResults(chatId, query, source = 'yt', editMsgId = null) {
  const cleanQ = String(query || '').trim();
  if (!cleanQ) {
    await sendMessage(
      chatId,
      '🔎 Напиши название трека или артиста (например: <code>Kordhell Murder</code>, <code>Gta QMIIR</code>, <code>BONES HDMI</code>) — или скинь ссылку с YouTube / YouTube Music / SoundCloud.'
    );
    return;
  }

  let activeSource = source;
  let items = [];

  if (activeSource === 'auto') {
    // Check StevsMedia catalog first for exact hits (e.g. Gta QMIIR / BONES), otherwise default straight to YouTube!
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
      activeSource = 'yt';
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
  if (activeSource === 'yt' || activeSource === 'sc') {
    const loadingText = `🔍 Ищу «<b>${escHtml(cleanQ)}</b>» в ${activeSource === 'sc' ? 'SoundCloud' : 'YouTube / YT Music'}…`;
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
        duration: t.duration,
        url: t.url,
        source: t.source,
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
      : activeSource === 'sc'
        ? '🟠 SoundCloud'
        : '🔴 YouTube / YT Music';

  const keyboard = [];
  keyboard.push([webAppButton('⬇️ Открыть поиск в Mini App', { tab: 'download', q: cleanQ, src: activeSource })]);

  for (const item of items) {
    const tok = putCallbackPayload({ type: 'dl_item', item });
    const dur = item.duration ? ` (${formatDuration(item.duration)})` : '';
    const label = `${item.title} — ${item.artist}${dur}`.slice(0, 58);
    keyboard.push([{ text: `⬇️ ${label}`, callback_data: `tr:${tok}` }]);
  }

  const qTok = putCallbackPayload({ type: 'search_q', query: cleanQ });
  keyboard.push([
    { text: activeSource === 'yt' ? '• 🔴 YouTube' : '🔴 YouTube', callback_data: `ss:yt:${qTok}` },
    { text: activeSource === 'sc' ? '• 🟠 SoundCloud' : '🟠 SoundCloud', callback_data: `ss:sc:${qTok}` },
    { text: activeSource === 'sm' ? '• 💎 StevsMedia' : '💎 StevsMedia', callback_data: `ss:sm:${qTok}` },
  ]);

  const text = items.length
    ? `<b>Результаты для «${escHtml(cleanQ)}»</b>\nИсточник: ${srcBadge} · нажми на трек, чтобы скачать MP3:`
    : `<b>Результаты для «${escHtml(cleanQ)}»</b>\nВ ${srcBadge} ничего не нашлось. Попробуй другой источник ниже:`;

  if (statusId) {
    await editMessageText(chatId, statusId, text, { reply_markup: { inline_keyboard: keyboard } });
  } else {
    await sendMessage(chatId, text, { reply_markup: { inline_keyboard: keyboard } });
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

    if (info.kind === 'spotify_fallback') {
      if (info.spotifyInfo?.query) {
        const q = info.spotifyInfo.query;
        const qTok = putCallbackPayload({ type: 'search_q', query: q });
        await editMessageText(
          chatId,
          msgId,
          `🎧 Ссылки <b>Spotify</b> защищены DRM, но я распознал трек:\n<b>${escHtml(q)}</b>\n\nВыбери, откуда скачать MP3:`,
          {
            reply_markup: {
              inline_keyboard: [
                [
                  { text: '🔴 Скачать с YouTube', callback_data: `ss:yt:${qTok}` },
                  { text: '🟠 SoundCloud', callback_data: `ss:sc:${qTok}` },
                ],
                [{ text: '💎 Искать в StevsMedia', callback_data: `ss:sm:${qTok}` }],
              ],
            },
          }
        );
      } else {
        await editMessageText(
          chatId,
          msgId,
          '🎧 Spotify не отдаёт аудио напрямую по ссылке. Просто напиши название трека в чат — я сразу найду и скачаю его с YouTube или SoundCloud!'
        );
      }
      return;
    }

    if (info.kind === 'track') {
      if (addToPlaylistId) {
        const res = addTrackToUserPlaylist(tgId, addToPlaylistId, {
          title: info.track.title,
          artist: info.track.artist,
          duration: info.track.duration,
          source: info.platform.id,
          url: info.track.url,
        });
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
      await deliverExternalUrl(chatId, tgId, info.track.url, info.track, msgId);
      return;
    }

    if (info.kind === 'playlist') {
      const plTok = putCallbackPayload({
        type: 'ext_playlist',
        title: info.title,
        platform: info.platform.label,
        tracks: info.tracks,
      });

      const keyboard = [
        [
          {
            text: `⬇️ Скачать первые ${Math.min(10, info.tracks.length)} треков`,
            callback_data: `pd:10:${plTok}`,
          },
        ],
      ];
      if (info.tracks.length > 10) {
        keyboard.push([
          {
            text: `⬇️ Скачать всё (${Math.min(25, info.tracks.length)} треков)`,
            callback_data: `pd:25:${plTok}`,
          },
        ]);
      }
      keyboard.push([{ text: '📂 Сохранить как плейлист в боте', callback_data: `ps:${plTok}` }]);

      for (const tr of info.tracks.slice(0, 6)) {
        const tTok = putCallbackPayload({ type: 'dl_item', item: { kind: 'url', ...tr } });
        const dur = tr.duration ? ` (${formatDuration(tr.duration)})` : '';
        keyboard.push([{ text: `🎵 ${tr.title} — ${tr.artist}${dur}`.slice(0, 58), callback_data: `tr:${tTok}` }]);
      }

      await editMessageText(
        chatId,
        msgId,
        `📂 <b>${escHtml(info.title)}</b>\nИсточник: <b>${escHtml(info.platform.label)}</b> · треков: <b>${info.tracks.length}</b>\n\nСкачай весь плейлист, сохрани его в боте или выбери трек:`,
        { reply_markup: { inline_keyboard: keyboard } }
      );
    }
  } catch (err) {
    await editMessageText(
      chatId,
      msgId,
      `❌ Не удалось обработать ссылку:\n<code>${escHtml(String(err.message || err).slice(0, 300))}</code>`
    );
  }
}

async function sendStartMenu(chatId, tgId, tgUser, editMsgId = null) {
  getUser(tgId, tgUser);

  const text = [
    `🎧 <b>StevsMedia Music Downloader</b>`,
    '',
    `• <b>Скачать по ссылке</b> — просто скинь ссылку с <b>YouTube</b>, <b>YouTube Music</b>, <b>SoundCloud</b> (трек или целый плейлист), TikTok, Bandcamp и др. → MP3 с обложкой сразу прилетит в чат.`,
    `• <b>Поиск музыки</b> — напиши название трека или артиста (например, <code>Phonk 2026</code>, <code>Gta QMIIR</code>, <code>BONES HDMI</code>) → найду на YouTube, SoundCloud и в каталоге.`,
    `• <b>Плейлисты</b> — собирай свои подборки прямо в боте и скачивай их целиком в Telegram.`,
  ].join('\n');

  const markup = {
    inline_keyboard: [
      [webAppButton('⬇️ Открыть Загрузчик & Поиск', { tab: 'download' })],
      [
        { text: '📂 Мои плейлисты', callback_data: 'menu:playlists' },
        { text: '➕ Создать плейлист', callback_data: 'menu:newpl' },
      ],
      [
        { text: '🌐 Сайт StevsMedia', url: config.platformWebUrl },
        { text: '📱 Mobile PWA', url: config.platformMobileUrl },
      ],
    ],
  };

  if (editMsgId) await editMessageText(chatId, editMsgId, text, { reply_markup: markup });
  else await sendMessage(chatId, text, { reply_markup: markup });
}

async function sendPlaylistsView(chatId, tgId, editMsgId = null) {
  const user = getUser(tgId);
  const keyboard = [];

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
    webAppButton('📱 В Mini App', { tab: 'playlists' }),
  ]);
  keyboard.push([{ text: '← Главное меню', callback_data: 'menu:start' }]);

  const lines = ['📂 <b>Мои плейлисты</b>'];
  if (user.cloud?.email) {
    lines.push(`☁️ Синхронизировано: <b>${escHtml(user.cloud.email)}</b>`);
  }
  if (!user.playlists.length && !user.cloudPlaylists.length && !user.cloudFavorites.length) {
    lines.push('\nПлейлистов пока нет. Нажми «➕ Создать плейлист» или просто скинь ссылку на плейлист YouTube / SoundCloud!');
  } else {
    lines.push('\nВыбери плейлист, чтобы добавить треки или скачать всё в чат:');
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
    await sendMessage(chatId, '⏳ Уже идёт скачивание плейлиста — дождись завершения!');
    return;
  }
  const slice = (trackList || []).slice(0, 25);
  if (!slice.length) return;
  activeBatchByChat.add(chatId);
  const prog = await sendMessage(chatId, `⬇️ Скачиваю «<b>${escHtml(title)}</b>» (0/${slice.length})…`);
  let ok = 0;
  try {
    for (let i = 0; i < slice.length; i++) {
      const tr = slice[i];
      await editMessageText(
        chatId,
        prog?.message_id,
        `⬇️ Скачиваю «<b>${escHtml(title)}</b>» (${i + 1}/${slice.length}): ${escHtml(tr.title || 'трек')}…`
      );
      const sent = tr.catalogId
        ? await deliverCatalogTrack(chatId, tgId, getCatalogTrackById(tr.catalogId))
        : await deliverExternalUrl(chatId, tgId, tr.url, tr, null);
      if (sent) ok++;
    }
    await editMessageText(
      chatId,
      prog?.message_id,
      `✅ Готово! Из «<b>${escHtml(title)}</b>» отправлено <b>${ok}/${slice.length}</b> треков.`
    );
  } finally {
    activeBatchByChat.delete(chatId);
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
          await renderSearchResults(chatId, payload.query, payload.source || 'yt');
          return;
        }
      } catch {}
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
            await renderSearchResults(chatId, decoded, 'yt');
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

      if (cmd === '/search' || cmd === '/s') {
        await renderSearchResults(chatId, arg, 'yt');
        return;
      }

      if (cmd === '/playlists' || cmd === '/pl') {
        await sendPlaylistsView(chatId, tgId);
        return;
      }

      if (cmd === '/newplaylist') {
        if (arg) {
          const pl = createUserPlaylist(tgId, arg);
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
            '📖 <b>Как пользоваться StevsMedia Downloader</b>',
            '',
            '1️⃣ <b>Скачать по ссылке</b> — просто скинь ссылку в чат:',
            '• YouTube и YouTube Music (трек, видео или целый плейлист)',
            '• SoundCloud (трек или плейлист / set)',
            '• TikTok, Bandcamp, Mixcloud, Audiomack, Instagram Reels и др.',
            '',
            '2️⃣ <b>Поиск по названию</b> — просто напиши трек или исполнителя (<code>Kordhell</code>, <code>Gta QMIIR</code>, <code>BONES</code>) → выбери результат и получи MP3.',
            '',
            '3️⃣ <b>Mini App</b> — нажми синюю кнопку <b>StevsMedia</b> внизу слева, чтобы искать и качать прямо в интерфейсе приложения.',
            '',
            '4️⃣ <b>Плейлисты</b> — /playlists и /newplaylist · синхронизация аккаунта: /login.',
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

    await renderSearchResults(chatId, text, 'auto');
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
    if (data === 'auth:start_email') {
      await answerCallbackQuery(cb.id);
      setPending(tgId, { action: 'enter_email' });
      await sendMessage(chatId, '✉️ Отправь свой <b>Gmail / e-mail</b> — пришлю 6-значный код:');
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
      } else if (item.url) {
        await answerCallbackQuery(cb.id, `Скачиваю «${item.title}»…`);
        await deliverExternalUrl(chatId, tgId, item.url, item);
      }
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
      const [, limitStr, tok] = data.split(':');
      const payload = getCallbackPayload(tok);
      if (!payload?.tracks?.length) {
        await answerCallbackQuery(cb.id, 'Плейлист устарел — скинь ссылку ещё раз.');
        return;
      }
      const maxCount = Math.min(25, Math.max(1, Number(limitStr) || 10));
      await answerCallbackQuery(cb.id, `Скачиваю ${Math.min(maxCount, payload.tracks.length)} треков…`);
      await runBatchDownload(chatId, tgId, payload.title, payload.tracks.slice(0, maxCount));
      return;
    }

    if (data.startsWith('ps:')) {
      const tok = data.slice(3);
      const payload = getCallbackPayload(tok);
      if (!payload?.tracks?.length) {
        await answerCallbackQuery(cb.id, 'Ссылка устарела.');
        return;
      }
      const pl = createUserPlaylist(tgId, payload.title || 'Плейлист', payload.tracks.slice(0, 60));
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
        await runBatchDownload(chatId, tgId, pl.name, pl.tracks.slice(0, 20));
        return;
      }
    }

    if (data.startsWith('cpl:')) {
      const key = data.slice(4);
      await answerCallbackQuery(cb.id);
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
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 512 * 1024) {
        req.destroy();
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  });
  res.end(JSON.stringify(obj));
}

function startApiServer() {
  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data',
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      });
      res.end();
      return;
    }

    const u = new URL(req.url || '/', `http://127.0.0.1:${config.port}`);

    if (u.pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        bot: config.botUsername,
        apiUrl: liveApiUrl,
        catalogCount: getCatalogTracks().length,
      });
    }

    // Live search across YouTube, SoundCloud, or StevsMedia catalog
    if (u.pathname === '/api/search' && req.method === 'GET') {
      const q = u.searchParams.get('q') || '';
      const src = u.searchParams.get('source') || 'yt';
      try {
        if (src === 'sm') {
          return sendJson(res, 200, { ok: true, source: 'sm', items: searchCatalog(q, 14) });
        }
        const items = await searchExternal(q, src === 'sc' ? 'sc' : 'yt', 10);
        return sendJson(res, 200, { ok: true, source: src === 'sc' ? 'sc' : 'yt', items });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // Inspect any YouTube / SoundCloud URL right inside Mini App!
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

    // Authenticated Mini App actions -> deliver MP3 directly to user's Telegram chat!
    const initData = req.headers['x-telegram-init-data'] || '';
    const verified = verifyTelegramInitData(initData, config.botToken);
    if (!verified) {
      return sendJson(res, 401, { ok: false, error: 'Открой приложение из чата @StevsMedia_bot.' });
    }
    const tgUser = verified.user;
    const tgId = tgUser.id;

    try {
      if (u.pathname === '/api/send-catalog' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const track = getCatalogTrackById(body.id);
        if (!track) return sendJson(res, 404, { ok: false, error: 'Трек не найден.' });
        void deliverCatalogTrack(tgId, tgId, track);
        return sendJson(res, 200, { ok: true, message: `Отправляю «${track.title}» в твой чат!` });
      }

      if (u.pathname === '/api/download-url' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const rawUrl = String(body.url || '').trim();
        if (!rawUrl) return sendJson(res, 400, { ok: false, error: 'Укажи ссылку.' });
        const meta = body.meta && typeof body.meta === 'object' ? body.meta : {};
        if (body.directTrack) {
          void deliverExternalUrl(tgId, tgId, rawUrl, meta);
        } else {
          void handleIncomingUrl(tgId, tgId, rawUrl);
        }
        return sendJson(res, 200, { ok: true, message: 'Скачиваю MP3 — трек скоро прилетит в чат!' });
      }

      if (u.pathname === '/api/download-batch' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const tracks = Array.isArray(body.tracks) ? body.tracks : [];
        if (!tracks.length) return sendJson(res, 400, { ok: false, error: 'Нет треков для скачивания.' });
        void runBatchDownload(tgId, tgId, String(body.title || 'Плейлист'), tracks);
        return sendJson(res, 200, { ok: true, message: `Начинаю скачивание ${Math.min(25, tracks.length)} треков в чат!` });
      }

      if (u.pathname === '/api/playlists' && req.method === 'GET') {
        const user = getUser(tgId, tgUser);
        return sendJson(res, 200, {
          ok: true,
          playlists: user.playlists || [],
          cloudEmail: user.cloud?.email || null,
          cloudFavorites: user.cloudFavorites || [],
          cloudPlaylists: user.cloudPlaylists || [],
        });
      }

      if (u.pathname === '/api/playlists' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const pl = createUserPlaylist(tgId, body.name, body.tracks || []);
        if (!pl) return sendJson(res, 400, { ok: false, error: 'Укажи название плейлиста.' });
        return sendJson(res, 200, { ok: true, playlist: pl });
      }

      if (u.pathname === '/api/playlists/add' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const resAdd = addTrackToUserPlaylist(tgId, body.playlistId, body.track || {});
        if (!resAdd.ok) return sendJson(res, 404, { ok: false, error: 'Плейлист не найден.' });
        return sendJson(res, 200, resAdd);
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
        const plId = u.searchParams.get('id') || '';
        const deleted = deleteUserPlaylist(tgId, plId);
        return sendJson(res, 200, { ok: deleted });
      }

      return sendJson(res, 404, { ok: false, error: 'Unknown endpoint' });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  });

  server.listen(config.port, '127.0.0.1', () => {
    console.log(`🌐 Mini App API listening on http://127.0.0.1:${config.port}`);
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

  // Start automatic Cloudflare HTTPS tunnel so Telegram Mini App gets LIVE YouTube/SoundCloud search & direct chat delivery!
  const tunnelUrl = await startQuickTunnel();
  await setupBotProfile(buildWebAppUrl({ tab: 'download' }));
  console.log(`✨ Menu button configured -> ${buildWebAppUrl({ tab: 'download' })}`);
  if (!tunnelUrl) {
    console.log('ℹ️ Running without live HTTPS tunnel (Mini App uses instant Telegram deep-link fallback).');
  }

  const shutdown = () => {
    polling = false;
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
