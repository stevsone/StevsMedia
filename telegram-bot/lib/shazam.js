import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { config } from './env.js';

function convertToShazamWav(inputPath, outWavPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      config.ffmpegPath,
      [
        '-y',
        '-i',
        inputPath,
        '-vn',
        '-t',
        '12',
        '-ar',
        '16000',
        '-ac',
        '1',
        '-f',
        'wav',
        outWavPath,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] }
    );
    let stderr = '';
    child.stderr.on('data', (c) => { stderr += c.toString('utf8'); });
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch {}
      reject(new Error('Таймаут обработки аудио для Shazam.'));
    }, 25000);
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0 && fs.existsSync(outWavPath) && fs.statSync(outWavPath).size > 1024) {
        resolve(outWavPath);
      } else {
        reject(new Error(`Не удалось декодировать аудио (${stderr.slice(-160).trim() || code})`));
      }
    });
  });
}

export async function recognizeAudioFile(inputPath, lang = 'ru') {
  if (!inputPath || !fs.existsSync(inputPath)) {
    return { ok: false, error: 'Аудиофайл не найден.' };
  }
  const jobDir = path.join(config.tmpDir, `shz-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`);
  fs.mkdirSync(jobDir, { recursive: true });
  const wavPath = path.join(jobDir, 'sample.wav');
  try {
    await convertToShazamWav(inputPath, wavPath);
    const { Shazam } = await import('node-shazam');
    const shazam = new Shazam();
    const res = await shazam.recognise(wavPath, lang);
    const track = res?.track;
    if (!track || !track.title) {
      return { ok: false, error: 'Не удалось распознать трек. Попробуй записать более чистый отрывок 5–8 секунд.' };
    }
    const title = String(track.title || '').trim();
    const artist = String(track.subtitle || 'Unknown').trim();
    const cover = String(track.images?.coverarthq || track.images?.coverart || track.images?.background || '').trim();
    const albumMeta = (track.sections || [])
      .flatMap((s) => (Array.isArray(s.metadata) ? s.metadata : []))
      .find((m) => /album|альбом/i.test(String(m?.title || '')));
    const album = String(albumMeta?.text || '').trim();
    const genre = String(track.genres?.primary || '').trim();
    const shazamUrl = String(track.url || '').trim();
    return {
      ok: true,
      track: {
        id: `shz-${track.key || crypto.createHash('sha1').update(`${artist}:${title}`).digest('hex').slice(0, 10)}`,
        title,
        artist,
        album,
        genre,
        cover,
        thumb: cover,
        shazamUrl,
        source: 'shazam',
        searchQuery: `${artist} - ${title} audio`,
      },
    };
  } catch (err) {
    return { ok: false, error: err?.message || 'Ошибка распознавания Shazam.' };
  } finally {
    try { fs.rmSync(jobDir, { recursive: true, force: true }); } catch {}
  }
}

export async function recognizeAudioBuffer(buf, ext = 'webm', lang = 'ru') {
  if (!buf || !buf.length) return { ok: false, error: 'Пустой аудиопоток.' };
  if (buf.length > 15 * 1024 * 1024) {
    return { ok: false, error: 'Файл слишком большой (максимум 15 МБ для распознавания).' };
  }
  const safeExt = String(ext || 'webm').replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'webm';
  const tmpInput = path.join(config.tmpDir, `shz-in-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}.${safeExt}`);
  try {
    fs.writeFileSync(tmpInput, buf);
    return await recognizeAudioFile(tmpInput, lang);
  } finally {
    try { fs.rmSync(tmpInput, { force: true }); } catch {}
  }
}
