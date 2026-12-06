import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const libDir = path.dirname(fileURLToPath(import.meta.url));
export const BOT_DIR = path.resolve(libDir, '..');
export const REPO_ROOT = path.resolve(BOT_DIR, '..');

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env) || !process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadDotEnv(path.join(BOT_DIR, '.env'));

function resolveBinary(preferred, fallbackName) {
  if (preferred && fs.existsSync(preferred)) return preferred;
  const localCandidate = path.join(process.env.HOME || '', '.local', 'bin', fallbackName);
  if (fs.existsSync(localCandidate)) return localCandidate;
  return preferred || fallbackName;
}

export const config = {
  botToken: String(process.env.TELEGRAM_BOT_TOKEN || '').trim(),
  botUsername: String(process.env.TELEGRAM_BOT_USERNAME || 'StevsMedia_bot').replace(/^@/, '').trim(),
  webappUrl: String(process.env.WEBAPP_URL || 'https://stevsone.github.io/StevsMedia/tg/').trim(),
  platformWebUrl: String(process.env.PLATFORM_WEB_URL || 'https://stevsone.github.io/StevsMedia/').trim(),
  platformMobileUrl: String(process.env.PLATFORM_MOBILE_URL || 'https://stevsone.github.io/StevsMedia/mobile/').trim(),
  supabaseUrl: String(process.env.SUPABASE_URL || 'https://jscitftgeeghztswzbfg.supabase.co').replace(/\/+$/, ''),
  supabaseAnonKey: String(
    process.env.SUPABASE_ANON_KEY ||
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzY2l0ZnRnZWVnaHp0c3d6YmZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxODE4NTYsImV4cCI6MjExMTc1Nzg1Nn0.4zvAJSSV2kJP70h4ATjUKsz3fabVGNSyb-yoY-V-4HM'
  ).trim(),
  ytdlpPath: resolveBinary(process.env.YTDLP_PATH, 'yt-dlp'),
  ffmpegPath: resolveBinary(process.env.FFMPEG_PATH, 'ffmpeg'),
  cloudflaredPath: resolveBinary(process.env.CLOUDFLARED_PATH, 'cloudflared'),
  autoTunnel: String(process.env.AUTO_TUNNEL || 'true').toLowerCase() !== 'false',
  port: Math.max(1024, Number(process.env.PORT || 4380) || 4380),
  apiPublicUrl: String(process.env.API_PUBLIC_URL || '').replace(/\/+$/, ''),
  dataDir: path.join(BOT_DIR, 'data'),
  tmpDir: path.join(BOT_DIR, 'tmp'),
};

fs.mkdirSync(config.dataDir, { recursive: true });
fs.mkdirSync(config.tmpDir, { recursive: true });
