import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { config } from './lib/env.js';
import {
  formatDuration,
  getCatalogTrackById,
  getCatalogTracks,
  searchCatalog,
} from './lib/catalog.js';
import {
  addTrackToUserPlaylist,
  computeYearWrapped,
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

const activeDownloadsByChat = new Set();

function buildWebAppUrl(params = {}) {
  const u = new URL(config.webappUrl);
  if (config.apiPublicUrl) u.searchParams.set('api', config.apiPublicUrl);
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

function trackCaption(title, artist, sourceLabel) {
  return `🎵 <b>${escHtml(title)}</b> — ${escHtml(artist)}\n<i>${escHtml(sourceLabel)} · @${escHtml(config.botUsername)}</i>`;
}

function buildTrackAudioMarkup(trackPayload) {
  const tok = putCallbackPayload({ type: 'addpl_pick', track: trackPayload });
  return {
    inline_keyboard: [
      [
        { text: '➕ В плейлист', callback_data: `ap:${tok}` },
        webAppButton('🎧 StevsMedia', { q: trackPayload.title }),
      ],
    ],
  };
}

async function deliverCatalogTrack(chatId, tgId, track) {
  if (!track) {
    await sendMessage(chatId, '❌ Трек не найден в каталоге StevsMedia.');
    return false;
  }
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
  try {
    const sent = await sendAudioFile(chatId, {
      fileId: cachedId || undefined,
      filePath: cachedId ? undefined : track.audioPath,
      thumbPath: cachedId ? undefined : track.coverPath,
      title: track.title,
      performer: track.artist,
      duration: track.duration,
      caption: trackCaption(track.title, track.artist, 'StevsMedia Catalog'),
      reply_markup: buildTrackAudioMarkup({ ...trackPayload, fileId: cachedId || '' }),
    });
    const newFileId = sent?.audio?.file_id;
    if (newFileId) {
      setCachedFileId(cacheKey, newFileId);
    }
    recordDownload(tgId, trackPayload);
    return true;
  } catch (err) {
    await sendMessage(chatId, `⚠️ Не удалось отправить «${escHtml(track.title)}»: ${escHtml(err.message)}`);
    return false;
  }
}

async function deliverExternalUrl(chatId, tgId, url, fallbackMeta = {}, statusMsgId = null) {
  const normKey = `url:${crypto.createHash('sha1').update(String(url).trim()).digest('hex')}`;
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
  if (!msgId) {
    const m = await sendMessage(
      chatId,
      `⏳ Скачиваю аудио с <b>${escHtml(platform.label)}</b>…\n<i>Конвертирую в MP3 + обложка</i>`
    );
    msgId = m?.message_id || null;
  } else {
    await editMessageText(
      chatId,
      msgId,
      `⏳ Скачиваю аудио с <b>${escHtml(platform.label)}</b>…\n<i>Конвертирую в MP3 + обложка</i>`
    );
  }

  await sendChatAction(chatId, 'upload_voice');
  let dl = null;
  try {
    dl = await downloadAudioMp3(url, fallbackMeta);
    if (msgId) {
      await editMessageText(
        chatId,
        msgId,
        `📤 Отправляю в Telegram: <b>${escHtml(dl.title)}</b> — ${escHtml(dl.artist)}…`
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
    if (msgId) await editMessageText(chatId, msgId, errText);
    else await sendMessage(chatId, errText);
    return false;
  } finally {
    dl?.cleanup?.();
  }
}

async function renderSearchResults(chatId, query, source = 'auto', editMsgId = null) {
  const cleanQ = String(query || '').trim();
  if (!cleanQ) {
    await sendMessage(chatId, '🔎 Напиши название трека или артиста (например, <code>Gta QMIIR</code> или <code>BONES HDMI</code>) либо просто пришли ссылку с YouTube / YouTube Music / SoundCloud.');
    return;
  }

  let activeSource = source;
  let items = [];

  if (activeSource === 'auto' || activeSource === 'sm') {
    const smHits = searchCatalog(cleanQ, 8);
    if (smHits.length > 0 || activeSource === 'sm') {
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
      ? '💎 StevsMedia'
      : activeSource === 'sc'
        ? '🟠 SoundCloud'
        : '🔴 YouTube / YT Music';

  const keyboard = [];

  // Open StevsMedia Mini App with search query pre-filled (just like TgSoundBot Photo 1 & 2!)
  keyboard.push([webAppButton('🎵 Открыть StevsMedia', { q: cleanQ })]);

  // Clickable track buttons to immediately download & send MP3 into chat
  for (const item of items) {
    const tok = putCallbackPayload({ type: 'dl_item', item });
    const dur = item.duration ? ` (${formatDuration(item.duration)})` : '';
    const label = `${item.title} — ${item.artist}${dur}`.slice(0, 58);
    keyboard.push([{ text: `⬇️ ${label}`, callback_data: `tr:${tok}` }]);
  }

  // Source switch bar
  const qTok = putCallbackPayload({ type: 'search_q', query: cleanQ });
  keyboard.push([
    { text: activeSource === 'sm' ? '• 💎 StevsMedia' : '💎 StevsMedia', callback_data: `ss:sm:${qTok}` },
    { text: activeSource === 'yt' ? '• 🔴 YouTube' : '🔴 YouTube', callback_data: `ss:yt:${qTok}` },
    { text: activeSource === 'sc' ? '• 🟠 SoundCloud' : '🟠 SoundCloud', callback_data: `ss:sc:${qTok}` },
  ]);

  const text = items.length
    ? `<b>Результаты для «${escHtml(cleanQ)}»</b>\nИсточник: ${srcBadge} · нажми на трек, чтобы скачать MP3 в чат:`
    : `<b>Результаты для «${escHtml(cleanQ)}»</b>\nВ разделе ${srcBadge} ничего не найдено. Переключи источник ниже:`;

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
                  { text: '🔴 Найти и скачать с YouTube', callback_data: `ss:yt:${qTok}` },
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
          '🎧 Spotify не отдаёт аудио напрямую по ссылке. Просто напиши название трека в чат — я найду и скачаю его с YouTube, SoundCloud или StevsMedia!'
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
        `📂 <b>${escHtml(info.title)}</b>\nИсточник: <b>${escHtml(info.platform.label)}</b> · треков найдено: <b>${info.tracks.length}</b>\n\nВыбери, скачать весь плейлист в чат, сохранить в свои плейлисты или выбрать отдельный трек:`,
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

async function sendStartMenu(chatId, tgId, tgUser) {
  const user = getUser(tgId, tgUser);
  const catalogCount = getCatalogTracks().length;
  const linkedLine = user.cloud?.email
    ? `✅ Аккаунт StevsMedia: <b>${escHtml(user.cloud.email)}</b> (${user.cloudFavorites.length} любимых · ${user.cloudPlaylists.length} плейлистов)`
    : '🔐 Войди через <b>Gmail / Google</b> — синхронизируй плейлисты с ПК, сайтом, iPhone и Android!';

  const text = [
    `🎧 <b>StevsMedia Bot</b> — твой музыкальный комбайн в Telegram`,
    '',
    `• <b>Скачивание по ссылке</b>: просто скинь ссылку с <b>YouTube</b>, <b>YouTube Music</b>, <b>SoundCloud</b> (трек или целый плейлист), TikTok, Bandcamp и др. — MP3 сразу придёт в чат.`,
    `• <b>Поиск музыки</b>: просто напиши название трека или артиста (например, <code>Gta QMIIR</code> или <code>BONES HDMI</code>) — ищу в каталоге StevsMedia (${catalogCount} треков), YouTube и SoundCloud.`,
    `• <b>Плейлисты + Облако</b>: создавай плейлисты прямо в боте и синхронизируй с платформой StevsMedia.`,
    '',
    linkedLine,
  ].join('\n');

  await sendMessage(chatId, text, {
    reply_markup: {
      inline_keyboard: [
        [webAppButton('🎵 Открыть StevsMedia Mini App', { tab: 'search' })],
        [
          { text: '📂 Мои плейлисты', callback_data: 'menu:playlists' },
          { text: '➕ Создать плейлист', callback_data: 'menu:newpl' },
        ],
        [
          { text: '🔥 Итоги года 2026', callback_data: 'menu:wrapped' },
          { text: user.cloud?.email ? '🔄 Синхронизировать' : '🔐 Войти через Gmail', callback_data: 'menu:login' },
        ],
        [
          { text: '🌐 Открыть сайт StevsMedia', url: config.platformWebUrl },
          { text: '📱 Mobile PWA', url: config.platformMobileUrl },
        ],
      ],
    },
  });
}

async function sendPlaylistsView(chatId, tgId, editMsgId = null) {
  const user = getUser(tgId);
  const keyboard = [];

  // Cloud favorites shortcut if synced
  if (user.cloud?.email && user.cloudFavorites.length > 0) {
    keyboard.push([
      {
        text: `❤️ Любимые StevsMedia (${user.cloudFavorites.length} · Облако)`,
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
  keyboard.push([
    {
      text: user.cloud?.email ? '🔄 Обновить из облака StevsMedia' : '🔐 Войти через Gmail для синхронизации',
      callback_data: 'menu:login',
    },
  ]);

  const lines = ['📂 <b>Твои плейлисты</b>'];
  if (user.cloud?.email) {
    lines.push(`☁️ Синхронизировано с <b>${escHtml(user.cloud.email)}</b>`);
  }
  if (!user.playlists.length && !user.cloudPlaylists.length && !user.cloudFavorites.length) {
    lines.push('\nПока нет плейлистов. Нажми «➕ Создать плейлист» или пришли ссылку на плейлист YouTube / SoundCloud!');
  } else {
    lines.push('\nВыбери плейлист, чтобы посмотреть треки, добавить новые или скачать всё в чат:');
  }

  const text = lines.join('\n');
  if (editMsgId) await editMessageText(chatId, editMsgId, text, { reply_markup: { inline_keyboard: keyboard } });
  else await sendMessage(chatId, text, { reply_markup: { inline_keyboard: keyboard } });
}

async function sendUserPlaylistDetail(chatId, tgId, playlistId, editMsgId = null) {
  const user = getUser(tgId);
  const pl = user.playlists.find((p) => p.id === playlistId);
  if (!pl) {
    await sendMessage(chatId, '❌ Плейлист не найден.');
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
      ? '\nНажми на любой трек для отправки или «⬇️ Скачать весь плейлист в чат»:'
      : '\nПлейлист пока пуст. Нажми «➕ Добавить по ссылке» или добавляй треки кнопкой «➕ В плейлист» под любым аудио!',
  ].join('\n');

  if (editMsgId) await editMessageText(chatId, editMsgId, text, { reply_markup: { inline_keyboard: keyboard } });
  else await sendMessage(chatId, text, { reply_markup: { inline_keyboard: keyboard } });
}

async function sendWrappedCard(chatId, tgId) {
  const w = computeYearWrapped(tgId);
  const topArtistsTxt = w.topArtists.length
    ? w.topArtists.map(([a, c], i) => `${i + 1}. <b>${escHtml(a)}</b> — ${c} тр.`).join('\n')
    : 'Пока мало прослушиваний — скачай пару треков!';
  const topTracksTxt = w.topTracks.length
    ? w.topTracks.map(([t, c], i) => `${i + 1}. ${escHtml(t)} (${c})`).join('\n')
    : '';

  const text = [
    `🔥 <b>Посмотрите ваши итоги ${w.year}!</b>`,
    `<i>Сезон итогов StevsMedia · 1 декабря — 1 января</i>`,
    '',
    `🎧 Скачано треков в Telegram: <b>${w.totalDownloads}</b>`,
    `⏱ Минут музыки: <b>${w.totalMinutes}</b>`,
    `📂 Плейлистов: <b>${w.playlistsCount}</b> · ❤️ Облако: <b>${w.cloudFavoritesCount}</b>`,
    '',
    `👑 <b>Топ артистов:</b>\n${topArtistsTxt}`,
    topTracksTxt ? `\n💿 <b>Топ треков:</b>\n${topTracksTxt}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  await sendMessage(chatId, text, {
    reply_markup: {
      inline_keyboard: [[webAppButton(`🔥 Открыть Итоги ${w.year} в StevsMedia`, { tab: 'wrapped' })]],
    },
  });
}

async function syncUserCloud(chatId, tgId, silent = false) {
  const user = getUser(tgId);
  if (!user.cloud?.accessToken) {
    if (!silent) {
      await sendMessage(
        chatId,
        '🔐 Чтобы синхронизировать любимые треки и плейлисты с StevsMedia (ПК / сайт / телефон), введи свой <b>Gmail</b> через /login или войди через Google в Mini App:',
        {
          reply_markup: {
            inline_keyboard: [
              [webAppButton('🔐 Войти через Google / Gmail', { tab: 'account' })],
              [{ text: '✉️ Ввести Gmail прямо в чате', callback_data: 'auth:start_email' }],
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
      `✅ <b>Синхронизация с StevsMedia завершена!</b>\nАккаунт: <b>${escHtml(user.cloud.email)}</b>\n❤️ Любимых треков: <b>${user.cloudFavorites.length}</b>\n☁️ Облачных плейлистов: <b>${user.cloudPlaylists.length}</b>`,
      {
        reply_markup: {
          inline_keyboard: [[{ text: '📂 Открыть мои плейлисты', callback_data: 'menu:playlists' }]],
        },
      }
    );
  }
  return true;
}

async function handleMessage(msg) {
  const chatId = msg.chat?.id;
  const tgId = msg.from?.id || chatId;
  if (!chatId || !tgId) return;
  const user = getUser(tgId, msg.from);
  const text = String(msg.text || msg.caption || '').trim();

  // Handle Telegram WebApp.sendData payload (if opened via KeyboardButton)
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
        await renderSearchResults(chatId, payload.query, payload.source || 'auto');
        return;
      }
    } catch {}
  }

  if (!text) return;

  // Commands
  if (text.startsWith('/')) {
    setPending(tgId, null);
    const [rawCmd, ...rest] = text.split(/\s+/);
    const cmd = rawCmd.split('@')[0].toLowerCase();
    const arg = rest.join(' ').trim();

    if (cmd === '/start') {
      // Handle deep-link start payloads from Telegram Mini App!
      if (arg.startsWith('dl_')) {
        const trackId = arg.slice(3);
        await deliverCatalogTrack(chatId, tgId, getCatalogTrackById(trackId));
        return;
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
      if (arg === 'wrapped') {
        await sendWrappedCard(chatId, tgId);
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

    if (cmd === '/search' || cmd === '/s') {
      await renderSearchResults(chatId, arg, 'auto');
      return;
    }

    if (cmd === '/playlists' || cmd === '/pl') {
      await sendPlaylistsView(chatId, tgId);
      return;
    }

    if (cmd === '/newplaylist') {
      if (arg) {
        const pl = createUserPlaylist(tgId, arg);
        await sendMessage(chatId, `✅ Плейлист «<b>${escHtml(pl.name)}</b>» создан!`);
        await sendUserPlaylistDetail(chatId, tgId, pl.id);
      } else {
        setPending(tgId, { action: 'new_playlist_name' });
        await sendMessage(chatId, '✏️ Напиши название для нового плейлиста (например: <code>Ночной Phonk</code>):');
      }
      return;
    }

    if (cmd === '/wrapped' || cmd === '/recap') {
      await sendWrappedCard(chatId, tgId);
      return;
    }

    if (cmd === '/login') {
      if (arg && arg.includes('@')) {
        const res = await sendEmailOtp(arg);
        if (!res.ok) {
          await sendMessage(chatId, `❌ ${escHtml(res.error)}`);
        } else {
          setPending(tgId, { action: 'verify_otp', email: res.email });
          await sendMessage(chatId, `✉️ Код подтверждения отправлен на <b>${escHtml(res.email)}</b>.\nВведи 6 цифр из письма:`);
        }
      } else {
        setPending(tgId, { action: 'enter_email' });
        await sendMessage(
          chatId,
          '🔐 <b>Вход в аккаунт StevsMedia</b>\n\nОтправь свой <b>Gmail / e-mail</b> в чат (придёт 6-значный код) или войди в 1 клик через Google в Mini App:',
          {
            reply_markup: {
              inline_keyboard: [[webAppButton('🔐 Войти через Google в Mini App', { tab: 'account' })]],
            },
          }
        );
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
          '📖 <b>Инструкция StevsMedia Bot</b>',
          '',
          '1️⃣ <b>Скачать по ссылке</b> — просто скинь ссылку:',
          '• YouTube и YouTube Music (трек, видео или целый плейлист)',
          '• SoundCloud (трек или плейлист / set)',
          '• TikTok, Bandcamp, Mixcloud, Audiomack, Instagram Reels и др.',
          '',
          '2️⃣ <b>Поиск по названию</b> — просто напиши в чат название трека или артиста (<code>Gta QMIIR</code>, <code>BONES</code> и т.д.).',
          '',
          '3️⃣ <b>Плейлисты</b> — /playlists и /newplaylist, добавляй треки кнопкой «➕ В плейлист» и скачивай весь плейлист в чат.',
          '',
          '4️⃣ <b>Синхронизация с StevsMedia</b> — /login и /sync связывают бот с твоим аккаунтом на Mac, Windows, сайте и телефоне.',
        ].join('\n')
      );
      return;
    }
  }

  // Pending interactive flows (creating playlist, adding link to playlist, Gmail OTP login)
  if (user.pending) {
    const p = user.pending;
    if (p.action === 'new_playlist_name') {
      setPending(tgId, null);
      const pl = createUserPlaylist(tgId, text, p.initialTrack ? [p.initialTrack] : []);
      if (pl) {
        await sendMessage(chatId, `✅ Плейлист «<b>${escHtml(pl.name)}</b>» создан${p.initialTrack ? ' и трек добавлен!' : '!'}`);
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
      await sendMessage(chatId, `✅ Вход выполнен: <b>${escHtml(res.session.email)}</b>! Синхронизирую библиотеку…`);
      await syncUserCloud(chatId, tgId, false);
      return;
    }
  }

  // Direct URL pasted in chat -> download immediately (YouTube, YT Music, SoundCloud, etc.)
  const url = extractFirstUrl(text);
  if (url) {
    await handleIncomingUrl(chatId, tgId, url);
    return;
  }

  // Otherwise treat plain message as instant music search!
  await renderSearchResults(chatId, text, 'auto');
}

async function handleCallback(cb) {
  const data = String(cb.data || '');
  const chatId = cb.message?.chat?.id;
  const msgId = cb.message?.message_id;
  const tgId = cb.from?.id || chatId;
  if (!chatId || !tgId) return;
  const user = getUser(tgId, cb.from);

  if (data === 'menu:playlists') {
    await answerCallbackQuery(cb.id);
    await sendPlaylistsView(chatId, tgId);
    return;
  }
  if (data === 'menu:newpl') {
    await answerCallbackQuery(cb.id);
    setPending(tgId, { action: 'new_playlist_name' });
    await sendMessage(chatId, '✏️ Напиши название для нового плейлиста:');
    return;
  }
  if (data === 'menu:wrapped') {
    await answerCallbackQuery(cb.id);
    await sendWrappedCard(chatId, tgId);
    return;
  }
  if (data === 'menu:login') {
    await answerCallbackQuery(cb.id);
    await syncUserCloud(chatId, tgId, false);
    return;
  }
  if (data === 'auth:start_email') {
    await answerCallbackQuery(cb.id);
    setPending(tgId, { action: 'enter_email' });
    await sendMessage(chatId, '✉️ Отправь свой <b>Gmail / e-mail</b> — пришлю 6-значный код для входа в StevsMedia:');
    return;
  }

  // Search source switch: ss:<sm|yt|sc>:<tok>
  if (data.startsWith('ss:')) {
    const [, src, tok] = data.split(':');
    const payload = getCallbackPayload(tok);
    if (!payload?.query) {
      await answerCallbackQuery(cb.id, 'Запрос устарел — отправь название трека ещё раз.');
      return;
    }
    await answerCallbackQuery(cb.id, 'Ищу…');
    await renderSearchResults(chatId, payload.query, src, msgId);
    return;
  }

  // Track download/send: tr:<tok>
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

  // Add track to playlist picker: ap:<tok>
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

  // Add track to specific playlist: at:<plId>:<tok>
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
        ? `ℹ️ «<b>${escHtml(payload.track.title)}</b>» уже есть в плейлисте «<b>${escHtml(res.playlist.name)}</b>».`
        : `✅ «<b>${escHtml(payload.track.title)}</b>» добавлен в плейлист «<b>${escHtml(res.playlist.name)}</b>»!`
    );
    return;
  }

  // Create new playlist with track: an:<tok>
  if (data.startsWith('an:')) {
    const tok = data.slice(3);
    const payload = getCallbackPayload(tok);
    await answerCallbackQuery(cb.id);
    setPending(tgId, { action: 'new_playlist_name', initialTrack: payload?.track || null });
    await sendMessage(chatId, '✏️ Напиши название для нового плейлиста:');
    return;
  }

  // External playlist batch download: pd:<limit>:<tok>
  if (data.startsWith('pd:')) {
    const [, limitStr, tok] = data.split(':');
    const payload = getCallbackPayload(tok);
    if (!payload?.tracks?.length) {
      await answerCallbackQuery(cb.id, 'Плейлист устарел — пришли ссылку ещё раз.');
      return;
    }
    if (activeDownloadsByChat.has(chatId)) {
      await answerCallbackQuery(cb.id, 'Уже идёт скачивание плейлиста — дождись завершения!', true);
      return;
    }
    const maxCount = Math.min(25, Math.max(1, Number(limitStr) || 10));
    const slice = payload.tracks.slice(0, maxCount);
    await answerCallbackQuery(cb.id, `Начинаю скачивание ${slice.length} треков…`);
    activeDownloadsByChat.add(chatId);
    const prog = await sendMessage(
      chatId,
      `⬇️ Скачиваю плейлист «<b>${escHtml(payload.title)}</b>» (0/${slice.length})…`
    );
    let ok = 0;
    try {
      for (let i = 0; i < slice.length; i++) {
        const tr = slice[i];
        await editMessageText(
          chatId,
          prog?.message_id,
          `⬇️ Скачиваю «<b>${escHtml(payload.title)}</b>» (${i + 1}/${slice.length}): ${escHtml(tr.title)}…`
        );
        const sent = await deliverExternalUrl(chatId, tgId, tr.url, tr, null);
        if (sent) ok++;
      }
      await editMessageText(
        chatId,
        prog?.message_id,
        `✅ Готово! Из плейлиста «<b>${escHtml(payload.title)}</b>» отправлено <b>${ok}/${slice.length}</b> треков.`
      );
    } finally {
      activeDownloadsByChat.delete(chatId);
    }
    return;
  }

  // Save external playlist into user's bot playlists: ps:<tok>
  if (data.startsWith('ps:')) {
    const tok = data.slice(3);
    const payload = getCallbackPayload(tok);
    if (!payload?.tracks?.length) {
      await answerCallbackQuery(cb.id, 'Ссылка устарела.');
      return;
    }
    const pl = createUserPlaylist(tgId, payload.title || 'Плейлист', payload.tracks.slice(0, 60));
    await answerCallbackQuery(cb.id, `Сохранено: ${pl.name}!`);
    await sendUserPlaylistDetail(chatId, tgId, pl.id);
    return;
  }

  // User playlist actions: upl:<open|dlall|addurl|del>:<plId>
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
      await sendMessage(chatId, '🔗 Пришли ссылку с YouTube, YouTube Music или SoundCloud — добавлю трек в этот плейлист:');
      return;
    }
    if (act === 'dlall') {
      const pl = user.playlists.find((p) => p.id === plId);
      if (!pl || !pl.tracks.length) return;
      if (activeDownloadsByChat.has(chatId)) {
        await sendMessage(chatId, '⏳ Уже идёт скачивание — подожди немного.');
        return;
      }
      activeDownloadsByChat.add(chatId);
      const list = pl.tracks.slice(0, 20);
      const prog = await sendMessage(chatId, `⬇️ Отправляю плейлист «<b>${escHtml(pl.name)}</b>» (0/${list.length})…`);
      let ok = 0;
      try {
        for (let i = 0; i < list.length; i++) {
          const tr = list[i];
          await editMessageText(chatId, prog?.message_id, `⬇️ Отправляю «<b>${escHtml(pl.name)}</b>» (${i + 1}/${list.length})…`);
          const sent = tr.catalogId
            ? await deliverCatalogTrack(chatId, tgId, getCatalogTrackById(tr.catalogId))
            : await deliverExternalUrl(chatId, tgId, tr.url, tr, null);
          if (sent) ok++;
        }
        await editMessageText(chatId, prog?.message_id, `✅ Отправлено <b>${ok}/${list.length}</b> треков из «<b>${escHtml(pl.name)}</b>».`);
      } finally {
        activeDownloadsByChat.delete(chatId);
      }
      return;
    }
  }

  // Cloud favorites or cloud playlist: cpl:favorites | cpl:<tok>
  if (data.startsWith('cpl:')) {
    const key = data.slice(4);
    await answerCallbackQuery(cb.id);
    if (key === 'favorites') {
      const tracks = user.cloudFavorites.map(getCatalogTrackById).filter(Boolean);
      if (!tracks.length) {
        await sendMessage(chatId, '❤️ В облаке пока нет сохранённых треков из каталога StevsMedia.');
        return;
      }
      const keyboard = tracks.slice(0, 12).map((t) => {
        const tok = putCallbackPayload({
          type: 'dl_item',
          item: { kind: 'catalog', id: t.id, title: t.title, artist: t.artist, duration: t.duration },
        });
        return [{ text: `⬇️ ${t.title} — ${t.artist} (${formatDuration(t.duration)})`.slice(0, 58), callback_data: `tr:${tok}` }];
      });
      await sendMessage(chatId, `❤️ <b>Любимые треки StevsMedia</b> (${tracks.length} тр.)\nНажми на трек, чтобы получить MP3 в чат:`, {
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
      await sendMessage(
        chatId,
        `☁️ <b>${escHtml(payload.playlist.name)}</b> (${tracks.length} тр.)\nНажми на трек, чтобы отправить MP3 в чат:`,
        { reply_markup: { inline_keyboard: keyboard } }
      );
    }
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
      if (raw.length > 256 * 1024) {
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
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(obj));
}

function startApiServer() {
  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      });
      res.end();
      return;
    }

    const u = new URL(req.url || '/', `http://127.0.0.1:${config.port}`);

    if (u.pathname === '/api/health') {
      return sendJson(res, 200, {
        ok: true,
        bot: config.botUsername,
        catalogCount: getCatalogTracks().length,
      });
    }

    if (u.pathname === '/api/search' && req.method === 'GET') {
      const q = u.searchParams.get('q') || '';
      const src = u.searchParams.get('source') || 'yt';
      try {
        if (src === 'sm') {
          return sendJson(res, 200, { ok: true, items: searchCatalog(q, 12) });
        }
        const items = await searchExternal(q, src === 'sc' ? 'sc' : 'yt', 10);
        return sendJson(res, 200, { ok: true, items });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message });
      }
    }

    // Authenticated Mini App actions (send MP3 directly into user's Telegram chat!)
    const initData = req.headers['x-telegram-init-data'] || '';
    const verified = verifyTelegramInitData(initData, config.botToken);
    if (!verified) {
      return sendJson(res, 401, { ok: false, error: 'Неверная подпись Telegram Mini App.' });
    }
    const tgUser = verified.user;
    const tgId = tgUser.id;

    try {
      if (u.pathname === '/api/send-catalog' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const track = getCatalogTrackById(body.id);
        if (!track) return sendJson(res, 404, { ok: false, error: 'Трек не найден.' });
        void deliverCatalogTrack(tgId, tgId, track);
        return sendJson(res, 200, { ok: true, message: `Отправляю «${track.title}» в твой чат Telegram!` });
      }

      if (u.pathname === '/api/download-url' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const rawUrl = String(body.url || '').trim();
        if (!rawUrl) return sendJson(res, 400, { ok: false, error: 'Укажи ссылку.' });
        void handleIncomingUrl(tgId, tgId, rawUrl);
        return sendJson(res, 200, { ok: true, message: 'Ссылка отправлена в бот — скачиваю MP3 в чат!' });
      }

      if (u.pathname === '/api/playlists' && req.method === 'GET') {
        const user = getUser(tgId, tgUser);
        return sendJson(res, 200, {
          ok: true,
          playlists: user.playlists || [],
          cloudEmail: user.cloud?.email || null,
          cloudFavorites: user.cloudFavorites || [],
          cloudPlaylists: user.cloudPlaylists || [],
          wrapped: computeYearWrapped(tgId),
        });
      }

      if (u.pathname === '/api/playlists' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const pl = createUserPlaylist(tgId, body.name, body.tracks || []);
        if (!pl) return sendJson(res, 400, { ok: false, error: 'Укажи название плейлиста.' });
        return sendJson(res, 200, { ok: true, playlist: pl });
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
// Long Polling Loop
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
        updateOffset = Math.max(updateOffset, Number(upd.update_id) + 1);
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
  const me = await callApi('getMe');
  console.log(`🤖 StevsMedia Bot online: @${me.username} (id ${me.id})`);
  console.log(`🎵 Catalog loaded: ${getCatalogTracks().length} tracks`);
  console.log(`🔧 yt-dlp: ${config.ytdlpPath} | ffmpeg: ${config.ffmpegPath}`);
  await setupBotProfile();
  console.log(`✨ Menu button configured -> ${config.webappUrl}`);

  const server = startApiServer();

  const shutdown = () => {
    polling = false;
    flushDbNow();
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
  console.error('❌ Fatal bot error:', err);
  process.exit(1);
});
