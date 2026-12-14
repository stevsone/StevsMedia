import fs from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ALERT_TEMPLATE_PATH = path.resolve(__dirname, '../../supabase/email-templates/login-alert.html');
const OTP_TEMPLATE_PATH = path.resolve(__dirname, '../../supabase/email-templates/magic-link-otp.html');

function escHtml(v = '') {
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function formatRussianLoginTimestamp(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Europe/Moscow',
    }).format(date) + ' MSK';
  } catch {
    return date.toISOString();
  }
}

export function buildLoginAlertHtml({ email = '', device = 'StevsMedia', location = 'Определяется по IP', time = '' } = {}) {
  const safeTime = time || formatRussianLoginTimestamp(new Date());
  try {
    if (fs.existsSync(ALERT_TEMPLATE_PATH)) {
      const tpl = fs.readFileSync(ALERT_TEMPLATE_PATH, 'utf8');
      return tpl
        .replace(/\{\{EMAIL\}\}/g, escHtml(email))
        .replace(/\{\{DEVICE\}\}/g, escHtml(device))
        .replace(/\{\{LOCATION\}\}/g, escHtml(location))
        .replace(/\{\{TIME\}\}/g, escHtml(safeTime));
    }
  } catch {}
  return `<p><strong>Новая попытка входа в StevsMedia</strong></p><p>Устройство: ${escHtml(device)}<br>Место: ${escHtml(location)}<br>Время: ${escHtml(safeTime)}</p>`;
}

async function sendViaResend({ to, subject, html }) {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) return { ok: false, skipped: true };
  const from = String(process.env.MAIL_FROM || 'StevsMedia <onboarding@resend.dev>').trim();
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true, id: data.id || '', provider: 'resend' };
  const rawErr = String(data.message || data.error || `HTTP ${res.status}`);
  if (/only send testing emails to your own email/i.test(rawErr)) {
    return {
      ok: false,
      provider: 'resend',
      error: 'Resend в тестовом режиме (onboarding@resend.dev) отправляет письма только на почту владельца аккаунта Resend. Для отправки на любые Gmail добавь и подтверди домен в Resend (MAIL_FROM).',
      rawError: rawErr,
    };
  }
  return { ok: false, provider: 'resend', error: rawErr };
}

function sendViaImplicitTlsSmtp({ to, subject, html }) {
  const host = String(process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();
  if (!host || !user || !pass) return Promise.resolve({ ok: false, skipped: true });
  const from = String(process.env.MAIL_FROM || `StevsMedia <${user}>`).trim();

  return new Promise((resolve) => {
    const socket = tls.connect({ host, port, servername: host, rejectUnauthorized: true });
    socket.setTimeout(12000);
    let stage = 0;
    let buf = '';
    const finish = (out) => {
      try { socket.end(); } catch {}
      resolve(out);
    };
    const sendCmd = (line) => socket.write(`${line}\r\n`);
    const b64Subject = `=?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`;
    const b64Body = Buffer.from(html, 'utf8').toString('base64').replace(/.{1,76}/g, '$&\r\n');
    const mimeMsg = [
      `From: ${from}`,
      `To: ${to}`,
      `Subject: ${b64Subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      b64Body,
      '.',
    ].join('\r\n');

    socket.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      if (!buf.includes('\r\n')) return;
      const lines = buf.split('\r\n');
      buf = lines.pop() || '';
      const last = [...lines].reverse().find((l) => /^\d{3}[ -]/.test(l));
      if (!last || last[3] === '-') return;
      const code = Number(last.slice(0, 3));
      if (code >= 400) return finish({ ok: false, error: last });

      if (stage === 0 && code === 220) { stage = 1; sendCmd('EHLO stevsmedia.local'); }
      else if (stage === 1) { stage = 2; sendCmd('AUTH LOGIN'); }
      else if (stage === 2 && code === 334) { stage = 3; sendCmd(Buffer.from(user).toString('base64')); }
      else if (stage === 3 && code === 334) { stage = 4; sendCmd(Buffer.from(pass).toString('base64')); }
      else if (stage === 4 && code === 235) { stage = 5; sendCmd(`MAIL FROM:<${user}>`); }
      else if (stage === 5) { stage = 6; sendCmd(`RCPT TO:<${to}>`); }
      else if (stage === 6) { stage = 7; sendCmd('DATA'); }
      else if (stage === 7 && code === 354) { stage = 8; sendCmd(mimeMsg); }
      else if (stage === 8) { stage = 9; sendCmd('QUIT'); finish({ ok: true }); }
    });
    socket.on('timeout', () => finish({ ok: false, error: 'SMTP timeout' }));
    socket.on('error', (err) => finish({ ok: false, error: err.message }));
  });
}

export function isMailDeliveryConfigured() {
  return Boolean(
    String(process.env.RESEND_API_KEY || '').trim() ||
    (String(process.env.SMTP_HOST || '').trim() && String(process.env.SMTP_USER || '').trim() && String(process.env.SMTP_PASS || '').trim())
  );
}

export function buildOtpEmailHtml({ email = '', token = '' } = {}) {
  const safeToken = escHtml(token);
  const safeEmail = escHtml(email);
  try {
    if (fs.existsSync(OTP_TEMPLATE_PATH)) {
      const tpl = fs.readFileSync(OTP_TEMPLATE_PATH, 'utf8');
      return tpl
        .replace(/\{\{\s*\.Token\s*\}\}/g, safeToken)
        .replace(/\{\{\s*\.Email\s*\}\}/g, safeEmail);
    }
  } catch {}
  return `<p>Здравствуйте!</p><p>Чтобы войти в StevsMedia без пароля, введите этот код:</p><h2>${safeToken}</h2><p>Он действует в течение 20 мин.</p>`;
}

export async function sendOtpCodeEmail({ to, token }) {
  const cleanTo = String(to || '').trim().toLowerCase();
  const cleanTok = String(token || '').replace(/\D/g, '').slice(0, 6);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo) || cleanTok.length !== 6) {
    return { ok: false, skipped: true };
  }
  const subject = `${cleanTok} — код для входа в StevsMedia`;
  const html = buildOtpEmailHtml({ email: cleanTo, token: cleanTok });
  if (process.env.RESEND_API_KEY) {
    return sendViaResend({ to: cleanTo, subject, html });
  }
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return sendViaImplicitTlsSmtp({ to: cleanTo, subject, html });
  }
  return { ok: false, skipped: true };
}

export async function sendLoginSecurityEmail({ to, device, location, time }) {
  const cleanTo = String(to || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) return { ok: false, skipped: true };
  const subject = 'Новая попытка входа в StevsMedia';
  const html = buildLoginAlertHtml({ email: cleanTo, device, location, time });
  if (process.env.RESEND_API_KEY) {
    return sendViaResend({ to: cleanTo, subject, html });
  }
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return sendViaImplicitTlsSmtp({ to: cleanTo, subject, html });
  }
  return { ok: false, skipped: true };
}
