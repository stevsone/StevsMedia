import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { config } from './env.js';

const MAX_TG_BYTES = 48 * 1024 * 1024; // Keep cleanly under Telegram's 50 MB Bot API limit
const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|169\.254\.|0\.0\.0\.0|\[?::1\]?)/i;

export function extractFirstUrl(text) {
  const m = String(text || '').match(/https?:\/\/[^\s<>()]+/i);
  return m ? m[0].replace(/[.,!?;:]+$/, '') : null;
}

export function validateMediaUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { ok: false, error: 'Поддерживаются только ссылки http:// и https://.' };
    }
    if (!u.hostname || PRIVATE_HOST_RE.test(u.hostname)) {
      return { ok: false, error: 'Локальные и приватные адреса не поддерживаются.' };
    }
    return { ok: true, url: u.href, host: u.hostname.toLowerCase() };
  } catch {
    return { ok: false, error: 'Не удалось распознать ссылку.' };
  }
}

export function detectPlatform(url) {
  const host = String(url || '').toLowerCase();
  if (host.includes('music.youtube.com')) return { id: 'ytmusic', label: 'YouTube Music' };
  if (host.includes('youtube.com') || host.includes('youtu.be')) return { id: 'youtube', label: 'YouTube' };
  if (host.includes('soundcloud.com')) return { id: 'soundcloud', label: 'SoundCloud' };
  if (host.includes('open.spotify.com') || host.includes('spotify.link')) return { id: 'spotify', label: 'Spotify' };
  if (host.includes('bandcamp.com')) return { id: 'bandcamp', label: 'Bandcamp' };
  if (host.includes('tiktok.com')) return { id: 'tiktok', label: 'TikTok' };
  if (host.includes('instagram.com')) return { id: 'instagram', label: 'Instagram' };
  if (host.includes('mixcloud.com')) return { id: 'mixcloud', label: 'Mixcloud' };
  if (host.includes('audiomack.com')) return { id: 'audiomack', label: 'Audiomack' };
  if (host.includes('vimeo.com')) return { id: 'vimeo', label: 'Vimeo' };
  return { id: 'web', label: 'Аудио по ссылке' };
}

function runBin(binPath, args, { timeoutMs = 120000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(binPath, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        PATH: `${path.dirname(config.ffmpegPath)}:${path.dirname(config.ytdlpPath)}:${process.env.PATH || ''}`,
      },
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill('SIGKILL');
      } catch {}
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new Error('Превышено время ожидания загрузки. Попробуй ещё раз или выбери трек короче.'));
        return;
      }
      if (code !== 0) {
        const cleanErr = (stderr || stdout || `exit code ${code}`).trim().split('\n').slice(-3).join(' | ');
        reject(new Error(cleanErr));
        return;
      }
      resolve({ stdout, stderr });
    });
  });
}

function cleanTrackMeta(rawTitle, rawUploader) {
  let title = String(rawTitle || 'Audio Track').trim();
  let artist = String(rawUploader || '').replace(/\s*-\s*Topic$/i, '').trim();

  // Split "Artist - Title" if uploader is generic or missing
  const dashMatch = title.match(/^([^—–-]{2,48})\s+[—–-]\s+(.{2,})$/);
  if (dashMatch) {
    const left = dashMatch[1].trim();
    const right = dashMatch[2].trim();
    if (!artist || /official|vevo|music|records|channel|audio|lyrics|topic|sound/i.test(artist) || artist.length > 34) {
      artist = left;
      title = right;
    }
  }
  title = title
    .replace(/\s*[\[(](official\s*(music\s*)?video|official\s*audio|lyric\s*video|hd|4k|hq|mv)[\])]/gi, '')
    .trim();
  return {
    title: title || 'Без названия',
    artist: artist || 'StevsMedia',
  };
}

export async function resolveSpotifyToSearchQuery(spotifyUrl) {
  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const title = String(data.title || '').trim();
    const author = String(data.author_name || '').trim();
    const query = [author, title].filter(Boolean).join(' ').trim();
    return query ? { query, title, author, thumb: data.thumbnail_url || '' } : null;
  } catch {
    return null;
  }
}

export async function searchExternal(query, source = 'yt', limit = 8) {
  const cleanQ = String(query || '').trim().slice(0, 120);
  if (!cleanQ) return [];
  const prefix = source === 'sc' ? `scsearch${limit}:` : `ytsearch${limit}:`;
  const args = [
    '--flat-playlist',
    '--dump-single-json',
    '--no-warnings',
    '--skip-download',
    '--socket-timeout',
    '15',
    `${prefix}${cleanQ}`,
  ];
  const { stdout } = await runBin(config.ytdlpPath, args, { timeoutMs: 35000 });
  const parsed = JSON.parse(stdout);
  const entries = Array.isArray(parsed.entries) ? parsed.entries : [];
  return entries
    .filter((e) => {
      if (!e || !(e.url || e.webpage_url || e.id)) return false;
      const u = String(e.webpage_url || e.url || '');
      if (/youtube\.com\/(@|channel\/|c\/|user\/)/i.test(u)) return false;
      if (source !== 'sc' && !e.duration) return false;
      return true;
    })
    .map((e) => {
      const url =
        e.webpage_url ||
        (e.url && /^https?:\/\//i.test(e.url)
          ? e.url
          : source === 'sc'
            ? e.url
            : `https://www.youtube.com/watch?v=${e.id}`);
      const meta = cleanTrackMeta(e.title, e.artist || e.uploader || e.channel);
      return {
        id: String(e.id || crypto.createHash('sha1').update(String(url)).digest('hex').slice(0, 12)),
        title: meta.title,
        artist: meta.artist,
        duration: Math.round(Number(e.duration) || 0),
        url,
        source: source === 'sc' ? 'soundcloud' : 'youtube',
        thumb: Array.isArray(e.thumbnails) && e.thumbnails.length ? e.thumbnails[e.thumbnails.length - 1].url : '',
      };
    });
}

export async function inspectUrl(rawUrl) {
  const check = validateMediaUrl(rawUrl);
  if (!check.ok) throw new Error(check.error);
  const platform = detectPlatform(check.url);

  // Friendly smart fallback for Spotify links (uses Spotify oEmbed -> searches YT/SC!)
  if (platform.id === 'spotify') {
    const spot = await resolveSpotifyToSearchQuery(check.url);
    return {
      kind: 'spotify_fallback',
      platform,
      url: check.url,
      spotifyInfo: spot,
    };
  }

  const args = [
    '--flat-playlist',
    '--dump-single-json',
    '--no-warnings',
    '--skip-download',
    '--socket-timeout',
    '15',
    '--playlist-end',
    '40',
    check.url,
  ];
  const { stdout } = await runBin(config.ytdlpPath, args, { timeoutMs: 45000 });
  const parsed = JSON.parse(stdout);

  if (Array.isArray(parsed.entries) && parsed.entries.length > 0) {
    const tracks = parsed.entries
      .filter((e) => e && (e.url || e.webpage_url || e.id))
      .map((e) => {
        let trackUrl = e.webpage_url || e.url || '';
        if (trackUrl && !/^https?:\/\//i.test(trackUrl) && (platform.id === 'youtube' || platform.id === 'ytmusic')) {
          trackUrl = `https://www.youtube.com/watch?v=${e.id || trackUrl}`;
        }
        const meta = cleanTrackMeta(e.title, e.artist || e.uploader || e.channel || parsed.uploader);
        return {
          id: String(e.id || crypto.createHash('sha1').update(trackUrl).digest('hex').slice(0, 12)),
          title: meta.title,
          artist: meta.artist,
          duration: Math.round(Number(e.duration) || 0),
          url: trackUrl,
          source: platform.id,
        };
      })
      .filter((t) => /^https?:\/\//i.test(t.url));

    if (tracks.length === 1) {
      return {
        kind: 'track',
        platform,
        track: tracks[0],
      };
    }

    return {
      kind: 'playlist',
      platform,
      title: String(parsed.title || `Плейлист ${platform.label}`).trim(),
      uploader: String(parsed.uploader || parsed.channel || platform.label).trim(),
      url: check.url,
      totalCount: Number(parsed.playlist_count) || tracks.length,
      tracks,
    };
  }

  const meta = cleanTrackMeta(parsed.title, parsed.artist || parsed.uploader || parsed.channel);
  return {
    kind: 'track',
    platform,
    track: {
      id: String(parsed.id || crypto.createHash('sha1').update(check.url).digest('hex').slice(0, 12)),
      title: meta.title,
      artist: meta.artist,
      duration: Math.round(Number(parsed.duration) || 0),
      url: parsed.webpage_url || check.url,
      source: platform.id,
    },
  };
}

async function prepareTelegramThumb(rawThumbPath, jobDir) {
  if (!rawThumbPath || !fs.existsSync(rawThumbPath)) return '';
  const outThumb = path.join(jobDir, 'thumb_tg.jpg');
  try {
    await runBin(
      config.ffmpegPath,
      [
        '-y',
        '-i',
        rawThumbPath,
        '-vf',
        'scale=320:320:force_original_aspect_ratio=increase,crop=320:320',
        '-q:v',
        '4',
        outThumb,
      ],
      { timeoutMs: 20000 }
    );
    if (fs.existsSync(outThumb) && fs.statSync(outThumb).size <= 195 * 1024) {
      return outThumb;
    }
  } catch {}
  return '';
}

export async function downloadAudioMp3(rawUrl, fallbackMeta = {}) {
  const check = validateMediaUrl(rawUrl);
  if (!check.ok) throw new Error(check.error);

  const jobId = `job-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
  const jobDir = path.join(config.tmpDir, jobId);
  fs.mkdirSync(jobDir, { recursive: true });

  const cleanup = () => {
    try {
      fs.rmSync(jobDir, { recursive: true, force: true });
    } catch {}
  };

  try {
    const outTemplate = path.join(jobDir, 'audio.%(ext)s');
    const args = [
      '--no-playlist',
      '--no-warnings',
      '--socket-timeout',
      '20',
      '--retries',
      '2',
      '--ffmpeg-location',
      path.dirname(config.ffmpegPath),
      '-f',
      'bestaudio/best',
      '-x',
      '--audio-format',
      'mp3',
      '--audio-quality',
      '192K',
      '--add-metadata',
      '--write-thumbnail',
      '--convert-thumbnails',
      'jpg',
      '--write-info-json',
      '--max-filesize',
      '180M',
      '-o',
      outTemplate,
      check.url,
    ];

    await runBin(config.ytdlpPath, args, { timeoutMs: 180000 });

    const files = fs.readdirSync(jobDir);
    let mp3File = files.find((f) => f.toLowerCase().endsWith('.mp3'));
    if (!mp3File) {
      throw new Error('Аудиофайл не был создан после скачивания.');
    }
    let mp3Path = path.join(jobDir, mp3File);

    // Ensure under Telegram's 50 MB Bot API upload cap by re-encoding long mixes if needed
    const stat = fs.statSync(mp3Path);
    if (stat.size > MAX_TG_BYTES) {
      const compactPath = path.join(jobDir, 'audio_compact.mp3');
      await runBin(
        config.ffmpegPath,
        ['-y', '-i', mp3Path, '-vn', '-b:a', '96k', '-ac', '2', compactPath],
        { timeoutMs: 120000 }
      );
      if (fs.existsSync(compactPath) && fs.statSync(compactPath).size <= MAX_TG_BYTES) {
        mp3Path = compactPath;
      } else {
        throw new Error('Трек слишком длинный (превышает лимит Telegram 50 МБ даже в 96 kbps).');
      }
    }

    const infoFile = files.find((f) => f.endsWith('.info.json'));
    let info = {};
    if (infoFile) {
      try {
        info = JSON.parse(fs.readFileSync(path.join(jobDir, infoFile), 'utf8'));
      } catch {}
    }

    const rawThumbFile = files.find((f) => /\.(jpe?g|png|webp)$/i.test(f));
    const thumbPath = rawThumbFile ? await prepareTelegramThumb(path.join(jobDir, rawThumbFile), jobDir) : '';

    const meta = cleanTrackMeta(
      info.track || info.title || fallbackMeta.title,
      info.artist || info.creator || info.uploader || info.channel || fallbackMeta.artist
    );
    const duration = Math.round(Number(info.duration) || Number(fallbackMeta.duration) || 0);
    const platform = detectPlatform(check.url);

    return {
      mp3Path,
      thumbPath,
      title: meta.title,
      artist: meta.artist,
      duration,
      source: platform.id,
      platformLabel: platform.label,
      url: info.webpage_url || check.url,
      cleanup,
    };
  } catch (err) {
    cleanup();
    throw err;
  }
}
