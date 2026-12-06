import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from './env.js';

let cachedTracks = null;

function parseCatalogTracks() {
  const jsPath = path.join(REPO_ROOT, 'bones-catalog.js');
  if (fs.existsSync(jsPath)) {
    const raw = fs.readFileSync(jsPath, 'utf8');
    const marker = 'window.BONES_IMPORTED_TRACKS =';
    const start = raw.indexOf(marker);
    if (start !== -1) {
      const bracketStart = raw.indexOf('[', start);
      const endMarker = raw.indexOf('\n];', bracketStart);
      if (bracketStart !== -1 && endMarker !== -1) {
        const jsonSlice = raw.slice(bracketStart, endMarker + 2);
        const list = JSON.parse(jsonSlice);
        if (Array.isArray(list)) return list;
      }
    }
  }
  const fallbackJson = path.join(REPO_ROOT, 'mobile', 'src', 'data', 'bones.json');
  if (fs.existsSync(fallbackJson)) {
    const parsed = JSON.parse(fs.readFileSync(fallbackJson, 'utf8'));
    if (Array.isArray(parsed)) return parsed;
  }
  return [];
}

export function getCatalogTracks() {
  if (cachedTracks) return cachedTracks;
  const raw = parseCatalogTracks();
  cachedTracks = raw.map((t) => {
    const relAudio = String(t.file || '').replace(/^\/+/, '');
    const audioPath = relAudio ? path.join(REPO_ROOT, 'assets', 'audio', relAudio) : '';
    const relCover = String(t.cover || '').replace(/^\.\//, '');
    const coverPath = relCover ? path.join(REPO_ROOT, relCover) : '';
    return {
      id: String(t.id || ''),
      title: String(t.title || 'Без названия'),
      artist: String(t.artist || 'StevsMedia'),
      album: String(t.album || t.releaseTitle || ''),
      year: Number(t.year) || 2024,
      duration: Math.round(Number(t.duration) || 0),
      style: String(t.style || ''),
      plays: Number(t.plays) || 0,
      audioRel: relAudio,
      audioPath: audioPath && fs.existsSync(audioPath) ? audioPath : '',
      coverRel: relCover,
      coverPath: coverPath && fs.existsSync(coverPath) ? coverPath : '',
    };
  });
  return cachedTracks;
}

export function getCatalogTrackById(id) {
  if (!id) return null;
  const target = String(id).trim();
  return getCatalogTracks().find((t) => t.id === target) || null;
}

export function searchCatalog(query, limit = 8) {
  const q = String(query || '').trim().toLowerCase();
  const list = getCatalogTracks();
  if (!q) return list.slice(0, limit);
  const terms = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const t of list) {
    const titleL = t.title.toLowerCase();
    const artistL = t.artist.toLowerCase();
    const albumL = t.album.toLowerCase();
    const hay = `${titleL} ${artistL} ${albumL} ${t.style.toLowerCase()}`;
    if (!terms.every((term) => hay.includes(term))) continue;
    let score = 0;
    if (titleL === q) score += 120;
    else if (titleL.startsWith(q)) score += 80;
    else if (titleL.includes(q)) score += 50;
    if (artistL === q) score += 90;
    else if (artistL.includes(q)) score += 40;
    if (albumL.includes(q)) score += 20;
    score += Math.min(25, Math.log10((t.plays || 1) + 1) * 3);
    scored.push({ track: t, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.track);
}

export function formatDuration(sec) {
  const n = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  const s = n % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}
