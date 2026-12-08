import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './env.js';

const API_BASE = () => `https://api.telegram.org/bot${config.botToken}`;

export function escHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function callApi(method, payload = {}, { timeoutMs = 45000, retry429 = 2 } = {}) {
  for (let attempt = 0; attempt <= retry429; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`${API_BASE()}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({ ok: false, description: `HTTP ${res.status}` }));
      if (!data.ok) {
        const waitSec = Number(data?.parameters?.retry_after || 0);
        if ((res.status === 429 || waitSec > 0) && attempt < retry429) {
          const delayMs = Math.min(16000, Math.max(1000, (waitSec || 2) * 1000 + 250));
          await new Promise((r) => setTimeout(r, delayMs));
          continue;
        }
        throw new Error(`Telegram ${method}: ${data.description || res.status}`);
      }
      return data.result;
    } finally {
      clearTimeout(timer);
    }
  }
}

export async function sendMessage(chatId, text, extra = {}) {
  return callApi('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...extra,
  });
}

export async function editMessageText(chatId, messageId, text, extra = {}) {
  return callApi('editMessageText', {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...extra,
  }).catch(() => null);
}

export async function editMessageReplyMarkup(chatId, messageId, reply_markup) {
  return callApi('editMessageReplyMarkup', {
    chat_id: chatId,
    message_id: messageId,
    reply_markup,
  }).catch(() => null);
}

export async function deleteMessage(chatId, messageId) {
  return callApi('deleteMessage', { chat_id: chatId, message_id: messageId }).catch(() => null);
}

export async function answerCallbackQuery(callbackQueryId, text = '', showAlert = false) {
  return callApi('answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    text: String(text || '').slice(0, 190),
    show_alert: Boolean(showAlert),
  }).catch(() => null);
}

export async function sendChatAction(chatId, action = 'upload_voice') {
  return callApi('sendChatAction', { chat_id: chatId, action }).catch(() => null);
}

export async function sendPhotoFile(chatId, { filePath, caption = '', reply_markup } = {}) {
  if (!filePath || !fs.existsSync(filePath)) {
    return sendMessage(chatId, caption, { reply_markup });
  }
  const form = new FormData();
  form.append('chat_id', String(chatId));
  if (caption) {
    form.append('caption', caption);
    form.append('parse_mode', 'HTML');
  }
  if (reply_markup) {
    form.append('reply_markup', JSON.stringify(reply_markup));
  }
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase() === '.jpg' ? 'image/jpeg' : 'image/png';
  form.append('photo', new Blob([buf], { type: ext }), path.basename(filePath));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(`${API_BASE()}/sendPhoto`, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({ ok: false, description: `HTTP ${res.status}` }));
    if (!data.ok) {
      throw new Error(`Telegram sendPhoto: ${data.description || res.status}`);
    }
    return data.result;
  } finally {
    clearTimeout(timer);
  }
}

export async function downloadTelegramFile(fileId, destPath) {
  const info = await callApi('getFile', { file_id: fileId });
  if (!info?.file_path) throw new Error('Не удалось получить путь к файлу Telegram.');
  const url = `https://api.telegram.org/file/bot${config.botToken}/${info.file_path}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Ошибка загрузки файла Telegram (HTTP ${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
  return { destPath, filePath: info.file_path };
}

function safeAudioFilename(artist, title) {
  const clean = `${artist || 'StevsMedia'} - ${title || 'Track'}`
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return `${clean || 'StevsMedia-Track'}.mp3`;
}

export async function sendAudioFile(chatId, opts) {
  const {
    fileId,
    filePath,
    thumbPath,
    title = 'Track',
    performer = 'StevsMedia',
    duration = 0,
    caption = '',
    reply_markup,
  } = opts;

  if (fileId) {
    return callApi(
      'sendAudio',
      {
        chat_id: chatId,
        audio: fileId,
        title: String(title).slice(0, 120),
        performer: String(performer).slice(0, 120),
        duration: duration > 0 ? Math.round(duration) : undefined,
        caption,
        parse_mode: 'HTML',
        reply_markup,
      },
      { timeoutMs: 45000 }
    );
  }

  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error('Локальный аудиофайл не найден для отправки.');
  }

  const form = new FormData();
  form.append('chat_id', String(chatId));
  form.append('title', String(title).slice(0, 120));
  form.append('performer', String(performer).slice(0, 120));
  if (duration > 0) form.append('duration', String(Math.round(duration)));
  if (caption) {
    form.append('caption', caption);
    form.append('parse_mode', 'HTML');
  }
  if (reply_markup) {
    form.append('reply_markup', JSON.stringify(reply_markup));
  }

  const mp3Buf = fs.readFileSync(filePath);
  const fileName = safeAudioFilename(performer, title);
  form.append('audio', new Blob([mp3Buf], { type: 'audio/mpeg' }), fileName);

  if (thumbPath && fs.existsSync(thumbPath)) {
    const thumbBuf = fs.readFileSync(thumbPath);
    if (thumbBuf.length <= 198 * 1024) {
      const ext = path.extname(thumbPath).toLowerCase() === '.png' ? 'image/png' : 'image/jpeg';
      form.append('thumbnail', new Blob([thumbBuf], { type: ext }), 'cover.jpg');
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 180000);
  try {
    const res = await fetch(`${API_BASE()}/sendAudio`, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({ ok: false, description: `HTTP ${res.status}` }));
    if (!data.ok) {
      throw new Error(`Telegram sendAudio: ${data.description || res.status}`);
    }
    return data.result;
  } finally {
    clearTimeout(timer);
  }
}

export async function setupBotProfile(menuWebAppUrl = config.webappUrl) {
  await callApi('setMyCommands', {
    commands: [
      { command: 'start', description: 'Главное меню и загрузчик музыки' },
      { command: 'search', description: 'Поиск музыки (YouTube / SoundCloud / StevsMedia)' },
      { command: 'playlists', description: 'Мои плейлисты и скачанное' },
      { command: 'code', description: 'Код для привязки ПК / веб-версии StevsMedia' },
      { command: 'newplaylist', description: 'Создать новый плейлист' },
      { command: 'login', description: 'Связать аккаунт StevsMedia (Gmail)' },
      { command: 'sync', description: 'Синхронизировать с StevsMedia' },
      { command: 'help', description: 'Инструкция по скачиванию' },
    ],
  });

  // Sets the bottom-left blue Menu Button inside Telegram chat
  if (/^https:\/\//i.test(menuWebAppUrl)) {
    await callApi('setChatMenuButton', {
      menu_button: {
        type: 'web_app',
        text: 'StevsMedia',
        web_app: { url: menuWebAppUrl },
      },
    });
  }
}

// Official Telegram WebApp HMAC-SHA256 verification
export function verifyTelegramInitData(initDataRaw, botToken = config.botToken) {
  if (!initDataRaw || !botToken) return null;
  try {
    const params = new URLSearchParams(initDataRaw);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');
    const dataCheckString = [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');
    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const expected = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
    if (!crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(hash, 'hex'))) {
      return null;
    }
    const authDate = Number(params.get('auth_date') || 0);
    if (authDate && Math.abs(Date.now() / 1000 - authDate) > 86400 * 3) {
      return null;
    }
    const userJson = params.get('user');
    const user = userJson ? JSON.parse(userJson) : null;
    return user && user.id ? { user, authDate } : null;
  } catch {
    return null;
  }
}
