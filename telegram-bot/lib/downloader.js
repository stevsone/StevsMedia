import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { config } from './env.js';

const MAX_TG_BYTES = 48 * 1024 * 1024; // Strictly under Telegram Bot API's 50 MB limit
const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|169\.254\.|0\.0\.0\.0|\[?::1\]?|\[?fe80:|\[?fc|\[?fd|\[?::ffff:|metadata\.google\.internal|.*\.local$|.*\.internal$)/i;

// Async concurrency-limited download queue (keeps CPU/RAM stable under load)
const MAX_CONCURRENT_DOWNLOADS = 2;
let activeDownloads = 0;
const downloadQueue = [];

function enqueueDownloadTask(fn) {
  return new Promise((resolve, reject) => {
    const run = () => {
      activeDownloads++;
      Promise.resolve()
        .then(fn)
        .then(resolve, reject)
        .finally(() => {
          activeDownloads = Math.max(0, activeDownloads - 1);
          const next = downloadQueue.shift();
          if (next) next();
        });
    };
    if (activeDownloads < MAX_CONCURRENT_DOWNLOADS) run();
    else downloadQueue.push(run);
  });
}

export function extractFirstUrl(text) {
  const s = String(text || '');
  const m = s.match(/https?:\/\/[^\s<>()]+/i);
  if (m) return m[0].replace(/[.,!?;:]+$/, '');
  const bare = s.match(/\b((?:open\.spotify\.com|spotify\.link|youtu\.be|(?:www\.|m\.|music\.)?youtube\.com|soundcloud\.com|on\.soundcloud\.com|music\.apple\.com|music\.yandex\.(?:ru|com|kz|by|uz)|(?:www\.|vm\.|vt\.)?tiktok\.com|(?:www\.)?instagram\.com)\/[^\s<>()]+)/i);
  return bare ? `https://${bare[1].replace(/[.,!?;:]+$/, '')}` : null;
}

export function validateMediaUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      return { ok: false, error: 'Поддерживаются только ссылки http:// и https://.' };
    }
    if (!u.hostname || PRIVATE_HOST_RE.test(u.hostname) || /^\d+$/.test(u.hostname)) {
      return { ok: false, error: 'Локальные и приватные адреса не поддерживаются.' };
    }
    // Strip infinite YouTube Mix/Radio (&list=RD...) so a single song link never stalls trying to parse a radio playlist
    if (/youtube\.com$/i.test(u.hostname) && u.searchParams.has('v')) {
      const listVal = u.searchParams.get('list') || '';
      if (/^RD/i.test(listVal)) {
        u.searchParams.delete('list');
        u.searchParams.delete('start_radio');
        u.searchParams.delete('index');
      }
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
  if (host.includes('open.spotify.com') || host.includes('spotify.link') || host.includes('spotify.com')) {
    return { id: 'spotify', label: 'Spotify' };
  }
  if (host.includes('music.apple.com') || host.includes('itunes.apple.com')) {
    return { id: 'apple_music', label: 'Apple Music' };
  }
  if (host.includes('music.yandex.') || host.includes('yandex.ru/music')) {
    return { id: 'yandex', label: 'Яндекс Музыка' };
  }
  if (host.includes('deezer.com')) {
    return { id: 'spotify', label: 'Spotify' };
  }
  if (host.includes('bandcamp.com')) return { id: 'bandcamp', label: 'Bandcamp' };
  if (host.includes('tiktok.com')) return { id: 'tiktok', label: 'TikTok' };
  if (host.includes('instagram.com')) return { id: 'instagram', label: 'Instagram' };
  if (host.includes('mixcloud.com')) return { id: 'mixcloud', label: 'Mixcloud' };
  if (host.includes('audiomack.com')) return { id: 'audiomack', label: 'Audiomack' };
  if (host.includes('vimeo.com')) return { id: 'vimeo', label: 'Vimeo' };
  if (host.includes('twitch.tv')) return { id: 'twitch', label: 'Twitch' };
  if (host.includes('vk.com') || host.includes('vkvideo.ru')) return { id: 'vk', label: 'VK' };
  if (host.includes('rutube.ru')) return { id: 'rutube', label: 'RuTube' };
  return { id: 'web', label: 'Аудио по ссылке' };
}

export function normalizeSourceKey(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    const host = u.hostname.toLowerCase();
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      const vid =
        u.searchParams.get('v') ||
        (host.includes('youtu.be') ? u.pathname.slice(1).split('/')[0] : '') ||
        (u.pathname.includes('/shorts/') ? u.pathname.split('/shorts/')[1]?.split('/')[0] : '');
      if (vid) return `yt:${vid}`;
    }
    if (host.includes('spotify.com')) {
      const m = u.pathname.match(/\/(track|album|playlist)\/([A-Za-z0-9]+)/);
      if (m) return `sp:${m[1]}:${m[2]}`;
    }
    if (host.includes('music.apple.com')) {
      const songId = u.searchParams.get('i') || u.pathname.split('/').filter(Boolean).pop() || '';
      if (songId) return `am:${songId}`;
    }
    if (host.includes('soundcloud.com')) {
      return `sc:${u.pathname.replace(/\/+$/, '').toLowerCase()}`;
    }
    if (host.includes('music.yandex.')) {
      return `ym:${u.pathname.replace(/\/+$/, '').toLowerCase()}`;
    }
    if (host.includes('deezer.com')) {
      const m = u.pathname.match(/\/track\/(\d+)/);
      if (m) return `dz:${m[1]}`;
    }
    return `url:${crypto.createHash('sha1').update(`${u.origin}${u.pathname}${u.search}`).digest('hex')}`;
  } catch {
    return `url:${crypto.createHash('sha1').update(String(rawUrl || '')).digest('hex')}`;
  }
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
        reject(new Error('Превышено время ожидания загрузки. Попробуй ещё раз.'));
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

function decodeHtmlEntities(s = '') {
  return String(s)
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function extractMetaTag(html, propName) {
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${propName}["'][^>]+content=["']([^"']+)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${propName}["']`, 'i');
  const m = html.match(re1) || html.match(re2);
  return m ? decodeHtmlEntities(m[1]) : '';
}

// Smart Resolver for Spotify links (oEmbed + OpenGraph HTML metadata, zero API key required!)
export async function resolveSpotifyMetadata(spotifyUrl) {
  let title = '';
  let artist = '';
  let album = '';
  let thumb = '';

  try {
    const res = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 StevsMediaBot/2.0' },
    });
    if (res.ok) {
      const data = await res.json();
      title = String(data.title || '').trim();
      artist = String(data.author_name || '').trim();
      thumb = String(data.thumbnail_url || '').trim();
    }
  } catch {}

  // Enrich with OpenGraph tags (Spotify oEmbed often omits artist name on track URLs!)
  if (!artist || !title) {
    try {
      const res = await fetch(spotifyUrl, {
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      if (res.ok) {
        const html = await res.text();
        const ogTitle = extractMetaTag(html, 'og:title');
        const ogDesc = extractMetaTag(html, 'og:description');
        const ogImg = extractMetaTag(html, 'og:image');
        if (!title && ogTitle) title = ogTitle.replace(/\s*-\s*song and lyrics by.+$/i, '').trim();
        if (!thumb && ogImg) thumb = ogImg;
        // Spotify og:description format: "Artist · Album · Song · 2024" or "Listen to X on Spotify. Artist · Song · 2024."
        if (!artist && ogDesc) {
          const cleanDesc = ogDesc.replace(/^Listen to .+? on Spotify\.\s*/i, '');
          const parts = cleanDesc.split(/\s*·\s*/).map((s) => s.trim()).filter(Boolean);
          if (parts.length >= 2) {
            artist = parts[0];
            if (!album && parts.length >= 3 && !/^(Song|Single|EP|Album|\d{4})$/i.test(parts[1])) {
              album = parts[1];
            }
          }
        }
        // Fallback from <title>: "Song Name - song and lyrics by Artist | Spotify"
        if (!artist) {
          const mTitle = html.match(/<title>([^<]+)<\/title>/i);
          if (mTitle) {
            const tStr = decodeHtmlEntities(mTitle[1]);
            const byMatch = tStr.match(/by\s+([^|]+?)\s*\|\s*Spotify/i);
            if (byMatch) artist = byMatch[1].trim();
          }
        }
        // Fallback from music:musician_description meta tag
        if (!artist) {
          const mus = extractMetaTag(html, 'music:musician_description');
          if (mus) artist = mus.trim();
        }
      }
    } catch {}
  }

  // Fallback to Spotify lightweight embed HTML (always contains artist names in JSON!)
  if (!artist) {
    try {
      const mId = spotifyUrl.match(/\/track\/([A-Za-z0-9]+)/);
      if (mId) {
        const res = await fetch(`https://open.spotify.com/embed/track/${mId[1]}`, {
          headers: { 'User-Agent': 'Mozilla/5.0 StevsMediaBot/2.0' },
        });
        if (res.ok) {
          const html = await res.text();
          const mArt = html.match(/"artists"\s*:\s*\[\s*\{[^}]*"name"\s*:\s*"([^"]+)"/i);
          if (mArt) artist = decodeHtmlEntities(mArt[1]).trim();
          if (!title) {
            const mName = html.match(/"name"\s*:\s*"([^"]+)"/i);
            if (mName) title = decodeHtmlEntities(mName[1]).trim();
          }
        }
      }
    } catch {}
  }

  const query = [artist, title].filter(Boolean).join(' - ').trim();
  if (!query) return null;
  return {
    title: title || query,
    artist: artist || 'Spotify',
    album,
    thumb,
    query: `${query} audio`,
    source: 'spotify',
    url: spotifyUrl,
  };
}

// Smart Resolver for Apple Music links (iTunes Lookup API + OpenGraph fallback, zero API key!)
export async function resolveAppleMusicMetadata(appleUrl) {
  let title = '';
  let artist = '';
  let album = '';
  let thumb = '';
  let duration = 0;

  try {
    const u = new URL(appleUrl);
    const trackId = u.searchParams.get('i') || (u.pathname.includes('/song/') ? u.pathname.split('/').filter(Boolean).pop() : '');
    if (trackId && /^\d+$/.test(trackId)) {
      const res = await fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(trackId)}`);
      if (res.ok) {
        const data = await res.json();
        const item = Array.isArray(data.results) ? data.results.find((r) => r.trackName) || data.results[0] : null;
        if (item) {
          title = String(item.trackName || item.collectionName || '').trim();
          artist = String(item.artistName || '').trim();
          album = String(item.collectionName || '').trim();
          thumb = String(item.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb');
          duration = Math.round((Number(item.trackTimeMillis) || 0) / 1000);
        }
      }
    }
  } catch {}

  if (!title || !artist) {
    try {
      const res = await fetch(appleUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36' },
      });
      if (res.ok) {
        const html = await res.text();
        const ogTitle = extractMetaTag(html, 'og:title');
        const ogImg = extractMetaTag(html, 'og:image');
        if (!thumb && ogImg) thumb = ogImg;
        if (ogTitle) {
          // Apple Music format: "Song Name by Artist on Apple Music" or "Song Name — Artist"
          const cleaned = ogTitle.replace(/\s+on Apple Music$/i, '').replace(/\s+в Apple Music$/i, '').trim();
          const byMatch = cleaned.match(/^(.+?)\s+(?:by|от|—|–|-)\s+(.+)$/i);
          if (byMatch) {
            if (!title) title = byMatch[1].trim();
            if (!artist) artist = byMatch[2].trim();
          } else if (!title) {
            title = cleaned;
          }
        }
      }
    } catch {}
  }

  const query = [artist, title].filter(Boolean).join(' - ').trim();
  if (!query) return null;
  return {
    title: title || query,
    artist: artist || 'Apple Music',
    album,
    thumb,
    duration,
    query: `${query} audio`,
    source: 'apple_music',
    url: appleUrl,
  };
}

// Smart Resolver for Spotify albums & playlists (up to 100+ tracks via Spotify Embed JSON, zero API key!)
export async function resolveSpotifyCollection(spotifyUrl) {
  const m = String(spotifyUrl || '').match(/\/(playlist|album)\/([A-Za-z0-9]+)/i);
  if (!m) return null;
  const kind = m[1].toLowerCase();
  const colId = m[2];
  const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

  let entity = null;
  try {
    const res = await fetch(`https://open.spotify.com/embed/${kind}/${colId}`, { headers: { 'User-Agent': UA } });
    if (res.ok) {
      const html = await res.text();
      const mNext = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
      if (mNext) {
        const parsed = JSON.parse(mNext[1]);
        entity = parsed?.props?.pageProps?.state?.data?.entity || null;
      }
    }
  } catch {}

  if (!entity || !Array.isArray(entity.trackList) || !entity.trackList.length) return null;

  let coverThumb = '';
  const visImages = Array.isArray(entity.visualIdentity?.image) ? entity.visualIdentity.image : [];
  if (visImages.length) coverThumb = visImages[visImages.length - 1]?.url || visImages[0]?.url || '';
  if (!coverThumb && Array.isArray(entity.coverArt?.sources) && entity.coverArt.sources.length) {
    coverThumb = entity.coverArt.sources[0]?.url || '';
  }
  if (!coverThumb) {
    try {
      const oe = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(spotifyUrl)}`, { headers: { 'User-Agent': UA } });
      if (oe.ok) {
        const od = await oe.json();
        coverThumb = String(od?.thumbnail_url || '').trim();
      }
    } catch {}
  }

  const colTitle = String(entity.name || entity.title || `Spotify ${kind === 'album' ? 'Album' : 'Playlist'}`).trim();
  const colUploader = String(
    entity.subtitle ||
      (Array.isArray(entity.authors) && entity.authors.map((a) => a.name).filter(Boolean).join(', ')) ||
      'Spotify'
  ).trim();

  const tracks = entity.trackList
    .filter((tr) => tr && tr.title)
    .map((tr, idx) => {
      const uriMatch = String(tr.uri || '').match(/spotify:track:([A-Za-z0-9]+)/i);
      const trackId = uriMatch ? uriMatch[1] : `${colId}-${idx}`;
      const trackUrl = uriMatch ? `https://open.spotify.com/track/${trackId}` : spotifyUrl;
      const artist = String(tr.subtitle || colUploader || 'Spotify').replace(/\u00a0/g, ' ').trim();
      const title = String(tr.title || '').replace(/\u00a0/g, ' ').trim();
      const duration = Math.round((Number(tr.duration) || 0) / 1000);
      return {
        id: `sp_${trackId}`,
        title,
        artist,
        album: kind === 'album' ? colTitle : '',
        duration,
        url: trackUrl,
        searchQuery: `${artist} - ${title} audio`,
        thumb: coverThumb,
        thumbUrl: coverThumb,
        source: 'spotify',
        preferOriginalThumb: Boolean(coverThumb),
      };
    });

  return {
    ok: true,
    kind: 'playlist',
    type: 'playlist',
    platform: { id: 'spotify', label: 'Spotify' },
    title: colTitle,
    uploader: colUploader,
    url: spotifyUrl,
    totalCount: tracks.length,
    thumb: coverThumb,
    thumbUrl: coverThumb,
    tracks,
  };
}

// Smart Resolver for Apple Music albums/playlists -> full tracklist via iTunes API
export async function resolveAppleMusicCollection(appleUrl) {
  try {
    const u = new URL(appleUrl);
    const isAlbum = u.pathname.includes('/album/') && !u.searchParams.get('i');
    if (!isAlbum) return null;
    const colId = u.pathname.split('/').filter(Boolean).pop() || '';
    if (!/^\d+$/.test(colId)) return null;
    const res = await fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(colId)}&entity=song&limit=200`);
    if (!res.ok) return null;
    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results : [];
    const colInfo = results.find((r) => r.wrapperType === 'collection') || results[0];
    const songItems = results.filter((r) => r.wrapperType === 'track' && r.trackName);
    if (songItems.length <= 1) return null;
    const colCover = String(colInfo?.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb');
    const colTitle = String(colInfo?.collectionName || 'Apple Music Album').trim();
    const tracks = songItems.map((it) => {
      const thumb = String(it.artworkUrl100 || colInfo?.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb');
      const title = String(it.trackName || '').trim();
      const artist = String(it.artistName || colInfo?.artistName || 'Apple Music').trim();
      return {
        id: `am_${it.trackId}`,
        title,
        artist,
        album: colTitle,
        duration: Math.round((Number(it.trackTimeMillis) || 0) / 1000),
        url: it.trackViewUrl || appleUrl,
        searchQuery: `${artist} - ${title} audio`,
        thumb,
        thumbUrl: thumb,
        source: 'apple_music',
        preferOriginalThumb: Boolean(thumb),
      };
    });
    return {
      ok: true,
      kind: 'playlist',
      type: 'playlist',
      platform: { id: 'apple_music', label: 'Apple Music' },
      title: colTitle,
      uploader: String(colInfo?.artistName || 'Apple Music').trim(),
      url: appleUrl,
      totalCount: tracks.length,
      thumb: colCover || tracks[0]?.thumb || '',
      thumbUrl: colCover || tracks[0]?.thumb || '',
      tracks,
    };
  } catch {
    return null;
  }
}

// Smart Resolver for Yandex Music (tracks, albums & playlists via API or SSR HTML fallback)
export async function resolveYandexMusicMetadata(ymUrl) {
  const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
  const u = new URL(ymUrl);
  const trackMatch = u.pathname.match(/\/track\/(\d+)/i);
  const albumMatch = u.pathname.match(/\/album\/(\d+)/i);
  const plMatch = u.pathname.match(/\/users\/([^/]+)\/playlists\/(\d+)/i);

  const fmtCover = (uri) => (uri ? `https://${String(uri).replace(/%%/g, '600x600')}` : '');
  const mapYmTrack = (tr, albumFallback = '') => {
    const title = String(tr?.title || '').trim();
    const artist = Array.isArray(tr?.artists) ? tr.artists.map((a) => a.name).filter(Boolean).join(', ') : 'Яндекс Музыка';
    const aid = tr?.albums?.[0]?.id || albumMatch?.[1] || '';
    const tid = tr?.id || '';
    const thumb = fmtCover(tr?.coverUri || tr?.ogImage);
    const url = aid && tid ? `https://music.yandex.ru/album/${aid}/track/${tid}` : ymUrl;
    return {
      id: `ym_${tid || Date.now()}`,
      title,
      artist,
      album: String(tr?.albums?.[0]?.title || albumFallback || '').trim(),
      duration: Math.round((Number(tr?.durationMs) || 0) / 1000),
      url,
      searchQuery: `${artist} - ${title} audio`,
      thumb,
      thumbUrl: thumb,
      source: 'yandex',
      preferOriginalThumb: Boolean(thumb),
    };
  };

  let geoBlocked = false;

  if (trackMatch) {
    try {
      const r = await fetch(`https://api.music.yandex.net/tracks/${trackMatch[1]}`, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'ru-RU,ru;q=0.9' },
      });
      if (r.status === 451) geoBlocked = true;
      if (r.ok) {
        const j = await r.json().catch(() => null);
        const tr = j?.result?.[0];
        if (tr?.title) {
          return { kind: 'resolved_stream', platform: { id: 'yandex', label: 'Яндекс Музыка' }, track: mapYmTrack(tr) };
        }
      }
    } catch {}
  } else if (albumMatch && !trackMatch) {
    try {
      const r = await fetch(`https://api.music.yandex.net/albums/${albumMatch[1]}/with-tracks`, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'ru-RU,ru;q=0.9' },
      });
      if (r.status === 451) geoBlocked = true;
      if (r.ok) {
        const j = await r.json().catch(() => null);
        const res = j?.result;
        const vols = Array.isArray(res?.volumes) ? res.volumes.flat() : [];
        if (vols.length) {
          const tracks = vols.map((t) => mapYmTrack(t, res?.title));
          const thumb = fmtCover(res?.coverUri);
          return {
            ok: true,
            kind: 'playlist',
            type: 'playlist',
            platform: { id: 'yandex', label: 'Яндекс Музыка' },
            title: String(res?.title || 'Альбом Яндекс Музыка').trim(),
            uploader: Array.isArray(res?.artists) ? res.artists.map((a) => a.name).join(', ') : 'Яндекс Музыка',
            url: ymUrl,
            totalCount: tracks.length,
            thumb: thumb || tracks[0]?.thumb || '',
            thumbUrl: thumb || tracks[0]?.thumb || '',
            tracks,
          };
        }
      }
    } catch {}
  } else if (plMatch) {
    try {
      const r = await fetch(`https://api.music.yandex.net/users/${encodeURIComponent(plMatch[1])}/playlists/${plMatch[2]}`, {
        headers: { 'User-Agent': UA, 'Accept-Language': 'ru-RU,ru;q=0.9' },
      });
      if (r.status === 451) geoBlocked = true;
      if (r.ok) {
        const j = await r.json().catch(() => null);
        const res = j?.result;
        const list = Array.isArray(res?.tracks) ? res.tracks.map((x) => x.track || x).filter((x) => x?.title) : [];
        if (list.length) {
          const tracks = list.map((t) => mapYmTrack(t));
          const thumb = fmtCover(res?.cover?.uri || res?.ogImage);
          return {
            ok: true,
            kind: 'playlist',
            type: 'playlist',
            platform: { id: 'yandex', label: 'Яндекс Музыка' },
            title: String(res?.title || 'Плейлист Яндекс Музыка').trim(),
            uploader: String(res?.owner?.name || res?.owner?.login || 'Яндекс Музыка').trim(),
            url: ymUrl,
            totalCount: tracks.length,
            thumb: thumb || tracks[0]?.thumb || '',
            thumbUrl: thumb || tracks[0]?.thumb || '',
            tracks,
          };
        }
      }
    } catch {}
  }

  // Fallback OpenGraph HTML metadata
  try {
    const r = await fetch(ymUrl, {
      redirect: 'follow',
      headers: { 'User-Agent': UA, 'Accept-Language': 'ru-RU,ru;q=0.9' },
    });
    if (r.ok) {
      const html = await r.text();
      const ogTitle = extractMetaTag(html, 'og:title');
      const ogImg = extractMetaTag(html, 'og:image');
      if (ogTitle && !/Яндекс\s*Музыка/i.test(ogTitle)) {
        const m = ogTitle.match(/^(.+?)\s+[—–-]\s+(.+)$/);
        const title = m ? m[2].trim() : ogTitle.trim();
        const artist = m ? m[1].trim() : 'Яндекс Музыка';
        return {
          kind: 'resolved_stream',
          platform: { id: 'yandex', label: 'Яндекс Музыка' },
          track: {
            id: normalizeSourceKey(ymUrl),
            title,
            artist,
            album: '',
            duration: 0,
            url: ymUrl,
            searchQuery: `${artist} - ${title} audio`,
            thumb: ogImg || '',
            thumbUrl: ogImg || '',
            source: 'yandex',
            preferOriginalThumb: Boolean(ogImg),
          },
        };
      }
    }
  } catch {}

  if (geoBlocked) {
    throw new Error('Яндекс Музыка ограничила доступ для IP сервера (HTTP 451). Скинь ссылку Spotify / YT Music / SoundCloud / Apple Music или просто напиши название трека!');
  }
  throw new Error('Не удалось прочитать ссылку Яндекс Музыки. Напиши название трека в чат — я найду и скачаю его со Spotify!');
}

let cachedSpotifyAppToken = { token: '', exp: 0 };
async function getSpotifyClientTokenIfConfigured() {
  const cid = process.env.SPOTIFY_CLIENT_ID || '';
  const csec = process.env.SPOTIFY_CLIENT_SECRET || '';
  if (!cid || !csec) return '';
  if (cachedSpotifyAppToken.token && Date.now() < cachedSpotifyAppToken.exp) {
    return cachedSpotifyAppToken.token;
  }
  try {
    const creds = Buffer.from(`${cid}:${csec}`).toString('base64');
    const r = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { Authorization: `Basic ${creds}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
    });
    if (!r.ok) return '';
    const d = await r.json();
    if (d?.access_token) {
      cachedSpotifyAppToken = { token: d.access_token, exp: Date.now() + Math.max(60, (d.expires_in || 3600) - 60) * 1000 };
      return d.access_token;
    }
  } catch {}
  return '';
}

// Spotify-First studio search: official Spotify API (if configured) + studio catalogs (Deezer + Apple/iTunes), avoiding YouTube video clutter
export async function searchSpotifyPriority(query, limit = 10) {
  const cleanQ = String(query || '').trim().slice(0, 120);
  if (!cleanQ) return [];

  const spToken = await getSpotifyClientTokenIfConfigured();
  if (spToken) {
    try {
      const r = await fetch(
        `https://api.spotify.com/v1/search?q=${encodeURIComponent(cleanQ)}&type=track&limit=${Math.min(20, limit)}`,
        { headers: { Authorization: `Bearer ${spToken}` } }
      );
      if (r.ok) {
        const d = await r.json();
        const items = (d?.tracks?.items || []).map((t) => {
          const title = String(t.name || '').trim();
          const artist = (t.artists || []).map((a) => a.name).filter(Boolean).join(', ') || 'Spotify';
          const thumb = t.album?.images?.[0]?.url || '';
          return {
            id: `sp_${t.id}`,
            title,
            artist,
            album: String(t.album?.name || '').trim(),
            duration: Math.round((Number(t.duration_ms) || 0) / 1000),
            url: t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`,
            searchQuery: `${artist} - ${title} audio`,
            source: 'spotify',
            platformLabel: 'Spotify',
            thumb,
            thumbUrl: thumb,
            preferOriginalThumb: Boolean(thumb),
          };
        });
        if (items.length) return items.slice(0, limit);
      }
    } catch {}
  }

  // Zero-key fast parallel lookup across studio label catalogs (Deezer + iTunes) -> clean studio metadata & covers
  const [dzRes, itRes] = await Promise.all([
    fetch(`https://api.deezer.com/search?q=${encodeURIComponent(cleanQ)}&limit=${Math.min(14, limit + 4)}`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(cleanQ)}&entity=song&limit=${Math.min(12, limit + 2)}`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const seen = new Set();
  const out = [];
  const pushStudio = (title, artist, album, duration, thumb, extUrl, idPrefix) => {
    const cleanT = String(title || '').trim();
    const cleanA = String(artist || '').trim();
    if (!cleanT || !cleanA) return;
    const sig = `${cleanA.toLowerCase()}::${cleanT.toLowerCase().replace(/\s*\((feat|ft)\.[^)]*\)/gi, '').trim()}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    out.push({
      id: `${idPrefix}_${crypto.createHash('sha1').update(sig).digest('hex').slice(0, 10)}`,
      title: cleanT,
      artist: cleanA,
      album: String(album || '').trim(),
      duration: Math.round(Number(duration) || 0),
      url: extUrl,
      searchQuery: `${cleanA} - ${cleanT} audio`,
      source: 'spotify',
      platformLabel: 'Spotify',
      thumb: thumb || '',
      thumbUrl: thumb || '',
      preferOriginalThumb: Boolean(thumb),
    });
  };

  for (const d of dzRes?.data || []) {
    pushStudio(
      d.title_short || d.title,
      d.artist?.name,
      d.album?.title,
      d.duration,
      d.album?.cover_big || d.album?.cover_medium || d.artist?.picture_big,
      d.link || `https://www.deezer.com/track/${d.id}`,
      'spdz'
    );
  }
  for (const it of itRes?.results || []) {
    pushStudio(
      it.trackName,
      it.artistName,
      it.collectionName,
      (Number(it.trackTimeMillis) || 0) / 1000,
      String(it.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb'),
      it.trackViewUrl || '',
      'spit'
    );
  }

  return out.slice(0, limit);
}

export async function searchExternal(query, source = 'sp', limit = 10) {
  const cleanQ = String(query || '').trim().slice(0, 120);
  if (!cleanQ) return [];
  if (source === 'sp' || source === 'spotify') {
    const spItems = await searchSpotifyPriority(cleanQ, limit).catch(() => []);
    if (spItems.length) return spItems;
    // Fallback to YouTube Music search if obscure/unreleased remix isn't in studio catalogs
  }
  const prefix = source === 'sc' ? `scsearch${limit}:` : `ytsearch${limit}:`;
  const baseArgs = [
    '--flat-playlist',
    '--dump-single-json',
    '--no-warnings',
    '--skip-download',
    '--socket-timeout',
    '15',
  ];
  let stdout = '';
  try {
    ({ stdout } = await runBin(config.ytdlpPath, [...baseArgs, `${prefix}${cleanQ}`], { timeoutMs: 32000 }));
  } catch (err) {
    if (source === 'yt') {
      ({ stdout } = await runBin(
        config.ytdlpPath,
        [...baseArgs, '--extractor-args', 'youtube:player_client=android,web', `${prefix}${cleanQ}`],
        { timeoutMs: 32000 }
      ));
    } else {
      throw err;
    }
  }
  const parsed = JSON.parse(stdout);
  const entries = Array.isArray(parsed.entries) ? parsed.entries : [];
  return entries
    .filter((e) => {
      if (!e || !(e.url || e.webpage_url || e.id)) return false;
      const u = String(e.webpage_url || e.url || '');
      if (/youtube\.com\/(@|channel\/|c\/|user\/)/i.test(u)) return false;
      if (e._type === 'playlist' && !e.duration && source !== 'sc') return false;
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

  // Smart resolver for Spotify (single tracks + full playlists/albums up to 100+ tracks!)
  if (platform.id === 'spotify') {
    let spUrl = check.url;
    if (/spotify\.link/i.test(spUrl)) {
      try {
        const redir = await fetch(spUrl, { redirect: 'follow' });
        if (redir?.url && /spotify\.com/i.test(redir.url)) spUrl = redir.url;
      } catch {}
    }
    if (/\/(playlist|album)\//i.test(spUrl)) {
      const col = await resolveSpotifyCollection(spUrl);
      if (col && col.tracks?.length) return col;
    }
    const resolved = await resolveSpotifyMetadata(spUrl);
    if (!resolved) {
      throw new Error('Не удалось прочитать трек или плейлист Spotify. Убедись, что ссылка публичная, или напиши название трека в чат.');
    }
    return {
      ok: true,
      kind: 'resolved_stream',
      platform,
      track: {
        id: normalizeSourceKey(spUrl),
        title: resolved.title,
        artist: resolved.artist,
        album: resolved.album || '',
        duration: 0,
        url: spUrl,
        searchQuery: resolved.query,
        thumb: resolved.thumb || '',
        thumbUrl: resolved.thumb || '',
        source: 'spotify',
        preferOriginalThumb: Boolean(resolved.thumb),
      },
    };
  }

  if (platform.id === 'apple_music') {
    const appleCol = await resolveAppleMusicCollection(check.url);
    if (appleCol && appleCol.tracks?.length) return appleCol;
    const resolved = await resolveAppleMusicMetadata(check.url);
    if (!resolved) {
      throw new Error('Не удалось прочитать трек Apple Music. Напиши название трека в чат — скачаю мгновенно.');
    }
    return {
      kind: 'resolved_stream',
      platform,
      track: {
        id: normalizeSourceKey(check.url),
        title: resolved.title,
        artist: resolved.artist,
        album: resolved.album || '',
        duration: resolved.duration || 0,
        url: check.url,
        searchQuery: resolved.query,
        thumb: resolved.thumb || '',
        thumbUrl: resolved.thumb || '',
        source: 'apple_music',
        preferOriginalThumb: Boolean(resolved.thumb),
      },
    };
  }

  if (platform.id === 'yandex') {
    return await resolveYandexMusicMetadata(check.url);
  }

  const args = [
    '--flat-playlist',
    '--dump-single-json',
    '--no-warnings',
    '--skip-download',
    '--socket-timeout',
    '15',
    '--playlist-end',
    '150',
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
        const thumb = Array.isArray(e.thumbnails) && e.thumbnails.length ? e.thumbnails[e.thumbnails.length - 1].url : '';
        return {
          id: String(e.id || crypto.createHash('sha1').update(trackUrl).digest('hex').slice(0, 12)),
          title: meta.title,
          artist: meta.artist,
          duration: Math.round(Number(e.duration) || 0),
          url: trackUrl,
          thumb,
          source: platform.id,
        };
      })
      .filter((t) => /^https?:\/\//i.test(t.url));

    if (tracks.length === 1) {
      return { kind: 'track', platform, track: tracks[0] };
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
  const thumb = parsed.thumbnail || (Array.isArray(parsed.thumbnails) && parsed.thumbnails.length ? parsed.thumbnails[parsed.thumbnails.length - 1].url : '');
  return {
    kind: 'track',
    platform,
    track: {
      id: String(parsed.id || crypto.createHash('sha1').update(check.url).digest('hex').slice(0, 12)),
      title: meta.title,
      artist: meta.artist,
      album: String(parsed.album || '').trim(),
      duration: Math.round(Number(parsed.duration) || 0),
      url: parsed.webpage_url || check.url,
      thumb,
      source: platform.id,
    },
  };
}

async function downloadRemoteImage(imageUrl, destPath) {
  const chk = validateMediaUrl(imageUrl);
  if (!chk.ok) return '';
  try {
    const res = await fetch(chk.url, { headers: { 'User-Agent': 'Mozilla/5.0 StevsMediaBot/2.0' } });
    if (!res.ok) return '';
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || buf.length > 8 * 1024 * 1024) return '';
    fs.writeFileSync(destPath, buf);
    return destPath;
  } catch {
    return '';
  }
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

async function embedId3AndCover(mp3Path, thumbPath, { title, artist, album }, jobDir) {
  const taggedPath = path.join(jobDir, 'audio_tagged.mp3');
  const args = ['-y', '-i', mp3Path];
  if (thumbPath && fs.existsSync(thumbPath)) {
    args.push('-i', thumbPath, '-map', '0:a', '-map', '1:v', '-c:a', 'copy', '-c:v', 'mjpeg', '-id3v2_version', '3', '-metadata:s:v', 'title=Album cover', '-metadata:s:v', 'comment=Cover (front)');
  } else {
    args.push('-c:a', 'copy', '-id3v2_version', '3');
  }
  if (title) args.push('-metadata', `title=${title}`);
  if (artist) args.push('-metadata', `artist=${artist}`);
  if (album) args.push('-metadata', `album=${album}`);
  args.push(taggedPath);

  try {
    await runBin(config.ffmpegPath, args, { timeoutMs: 30000 });
    if (fs.existsSync(taggedPath) && fs.statSync(taggedPath).size > 0) {
      return taggedPath;
    }
  } catch {}
  return mp3Path;
}

export function downloadAudioMp3(rawUrlOrSearch, fallbackMeta = {}) {
  return enqueueDownloadTask(async () => {
    const rawStr = String(rawUrlOrSearch || '').trim();
    const isDirectSearch = rawStr.startsWith('ytsearch') || rawStr.startsWith('scsearch');
    const needsStreamResolve =
      !isDirectSearch &&
      (/(?:open\.spotify\.com|spotify\.link|music\.apple\.com|itunes\.apple\.com|music\.yandex\.|deezer\.com)/i.test(rawStr) ||
        Boolean(fallbackMeta.searchQuery && ['spotify', 'apple_music', 'yandex'].includes(fallbackMeta.source)));

    let target = rawStr;
    if (needsStreamResolve) {
      if (!fallbackMeta.originalUrl && /^https?:\/\//i.test(rawStr)) {
        fallbackMeta = { ...fallbackMeta, originalUrl: rawStr };
      }
      if (!fallbackMeta.overrideTitle && fallbackMeta.title) fallbackMeta.overrideTitle = fallbackMeta.title;
      if (!fallbackMeta.overrideArtist && fallbackMeta.artist) fallbackMeta.overrideArtist = fallbackMeta.artist;
      if ((fallbackMeta.thumb || fallbackMeta.thumbUrl) && !fallbackMeta.preferOriginalThumb) {
        fallbackMeta.thumb = fallbackMeta.thumb || fallbackMeta.thumbUrl;
        fallbackMeta.preferOriginalThumb = true;
      }
      if (!fallbackMeta.platformLabel && fallbackMeta.source === 'spotify') {
        fallbackMeta.platformLabel = 'Spotify';
      } else if (!fallbackMeta.platformLabel && fallbackMeta.source === 'yandex') {
        fallbackMeta.platformLabel = 'Яндекс Музыка';
      } else if (!fallbackMeta.platformLabel && fallbackMeta.source === 'apple_music') {
        fallbackMeta.platformLabel = 'Apple Music';
      }
      const q =
        fallbackMeta.searchQuery ||
        `${fallbackMeta.overrideArtist || fallbackMeta.artist || ''} - ${fallbackMeta.overrideTitle || fallbackMeta.title || ''} audio`.trim();
      target = `ytsearch1:${q}`;
    } else if (!isDirectSearch) {
      const check = validateMediaUrl(target);
      if (!check.ok) throw new Error(check.error);
      target = check.url;
    }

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
      const buildArgs = (extra = []) => [
        '--no-playlist',
        '--no-warnings',
        '--socket-timeout',
        '20',
        '--retries',
        '2',
        '--ffmpeg-location',
        path.dirname(config.ffmpegPath),
        '-f',
        'bestaudio[ext=m4a]/bestaudio/best',
        '-x',
        '--audio-format',
        'mp3',
        '--audio-quality',
        '256K',
        '--add-metadata',
        '--write-thumbnail',
        '--convert-thumbnails',
        'jpg',
        '--write-info-json',
        '--max-filesize',
        '180M',
        ...extra,
        '-o',
        outTemplate,
        target,
      ];

      try {
        await runBin(config.ytdlpPath, buildArgs(), { timeoutMs: 180000 });
      } catch (firstErr) {
        const isYt = /youtube\.com|youtu\.be|^ytsearch/i.test(target);
        if (isYt) {
          try {
            await runBin(
              config.ytdlpPath,
              buildArgs(['--extractor-args', 'youtube:player_client=android,tv_embedded,ios']),
              { timeoutMs: 180000 }
            );
          } catch (secondErr) {
            // Fallback via public YouTube oEmbed metadata -> SoundCloud search if YouTube blocks direct download
            const ytMeta = /^https?:\/\//i.test(target) ? await fetchYoutubeOembedMeta(target).catch(() => null) : null;
            const qTitle = ytMeta?.title || fallbackMeta.overrideTitle || fallbackMeta.title || '';
            const qArtist = ytMeta?.artist || fallbackMeta.overrideArtist || fallbackMeta.artist || '';
            const q = `${qArtist} ${qTitle}`.trim();
            if (!q) throw secondErr;
            if (ytMeta?.title && !fallbackMeta.overrideTitle) fallbackMeta.overrideTitle = ytMeta.title;
            if (ytMeta?.artist && !fallbackMeta.overrideArtist) fallbackMeta.overrideArtist = ytMeta.artist;
            if (ytMeta?.thumbUrl && !fallbackMeta.thumb) {
              fallbackMeta.thumb = ytMeta.thumbUrl;
              fallbackMeta.preferOriginalThumb = true;
            }
            const scTarget = `scsearch1:${q}`;
            const scArgs = buildArgs();
            scArgs[scArgs.length - 1] = scTarget;
            await runBin(config.ytdlpPath, scArgs, { timeoutMs: 180000 });
          }
        } else {
          throw firstErr;
        }
      }

      const files = fs.readdirSync(jobDir);
      const mp3File = files.find((f) => f.toLowerCase().endsWith('.mp3'));
      if (!mp3File) throw new Error('Аудиофайл не был создан после скачивания.');
      let mp3Path = path.join(jobDir, mp3File);

      // Re-encode long mixes cleanly so file stays under Telegram's 50 MB Bot API cap
      if (fs.statSync(mp3Path).size > MAX_TG_BYTES) {
        const compactPath = path.join(jobDir, 'audio_compact.mp3');
        await runBin(
          config.ffmpegPath,
          ['-y', '-i', mp3Path, '-vn', '-b:a', '128k', '-ac', '2', compactPath],
          { timeoutMs: 120000 }
        );
        if (fs.existsSync(compactPath) && fs.statSync(compactPath).size <= MAX_TG_BYTES) {
          mp3Path = compactPath;
        } else {
          const compact96 = path.join(jobDir, 'audio_compact96.mp3');
          await runBin(
            config.ffmpegPath,
            ['-y', '-i', mp3Path, '-vn', '-b:a', '96k', '-ac', '2', compact96],
            { timeoutMs: 120000 }
          );
          if (fs.existsSync(compact96) && fs.statSync(compact96).size <= MAX_TG_BYTES) {
            mp3Path = compact96;
          } else {
            throw new Error('Трек слишком длинный (превышает лимит Telegram 50 МБ).');
          }
        }
      }

      const infoFile = files.find((f) => f.endsWith('.info.json'));
      let info = {};
      if (infoFile) {
        try {
          info = JSON.parse(fs.readFileSync(path.join(jobDir, infoFile), 'utf8'));
        } catch {}
      }

      // Prefer original Spotify/Apple Music cover artwork if provided, else yt-dlp thumbnail
      let rawThumbPath = '';
      if (fallbackMeta.preferOriginalThumb && fallbackMeta.thumb) {
        rawThumbPath = await downloadRemoteImage(fallbackMeta.thumb, path.join(jobDir, 'orig_cover.jpg'));
      }
      if (!rawThumbPath) {
        const rawThumbFile = files.find((f) => /\.(jpe?g|png|webp)$/i.test(f));
        if (rawThumbFile) rawThumbPath = path.join(jobDir, rawThumbFile);
      }
      const thumbPath = rawThumbPath ? await prepareTelegramThumb(rawThumbPath, jobDir) : '';

      const cleaned = cleanTrackMeta(
        fallbackMeta.overrideTitle || info.track || info.title || fallbackMeta.title,
        fallbackMeta.overrideArtist || info.artist || info.creator || info.uploader || info.channel || fallbackMeta.artist
      );
      const title = fallbackMeta.overrideTitle || cleaned.title;
      const artist = fallbackMeta.overrideArtist || cleaned.artist;
      const album = fallbackMeta.album || info.album || '';
      const duration = Math.round(Number(info.duration) || Number(fallbackMeta.duration) || 0);

      // Embed crisp ID3 tags & cover artwork into the MP3 file
      mp3Path = await embedId3AndCover(mp3Path, thumbPath, { title, artist, album }, jobDir);

      const platform = fallbackMeta.platformLabel
        ? { id: fallbackMeta.source || 'web', label: fallbackMeta.platformLabel }
        : detectPlatform(fallbackMeta.originalUrl || target);

      return {
        mp3Path,
        thumbPath,
        title,
        artist,
        album,
        duration,
        thumbUrl: (fallbackMeta.preferOriginalThumb ? fallbackMeta.thumb : '') || info.thumbnail || fallbackMeta.thumb || '',
        source: platform.id,
        platformLabel: platform.label,
        url: fallbackMeta.originalUrl || info.webpage_url || target,
        sourceKey: normalizeSourceKey(fallbackMeta.originalUrl || info.webpage_url || target),
        cleanup,
      };
    } catch (err) {
      cleanup();
      throw err;
    }
  });
}

function extractYoutubeVideoId(rawUrl = '') {
  try {
    const u = new URL(String(rawUrl));
    if (/youtu\.be$/i.test(u.hostname)) return u.pathname.replace(/^\/+/, '').split('/')[0] || '';
    const v = u.searchParams.get('v');
    if (v) return v;
    const m = u.pathname.match(/\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : '';
  } catch {
    return '';
  }
}

function extractYoutubePlaylistId(rawUrl = '') {
  try {
    const u = new URL(String(rawUrl));
    return u.searchParams.get('list') || '';
  } catch {
    return '';
  }
}

function decodeXmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

async function fetchYoutubeOembedMeta(rawUrl) {
  const vid = extractYoutubeVideoId(rawUrl);
  const canonicalUrl = vid ? `https://www.youtube.com/watch?v=${vid}` : String(rawUrl);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`, {
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data?.title) return null;
    const rawAuthor = String(data.author_name || '').replace(/\s*-\s*Topic$/i, '').trim();
    const cleaned = cleanTrackMeta(data.title, rawAuthor);
    const thumbUrl = vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : data.thumbnail_url || '';
    return {
      title: cleaned.title || data.title,
      artist: cleaned.artist || rawAuthor || 'YouTube',
      thumbUrl,
      canonicalUrl,
      videoId: vid,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYoutubePlaylistFeed(listId, cleanUrl) {
  if (!listId) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(listId)}`, {
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const xml = await res.text();
    const feedTitleMatch = xml.match(/<title>([^<]+)<\/title>/);
    const playlistTitle = feedTitleMatch ? decodeXmlEntities(feedTitleMatch[1]) : 'Плейлист YouTube';
    const entries = [];
    const entryMatches = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
    for (const block of entryMatches.slice(0, 150)) {
      const vidMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
      const tMatch = block.match(/<title>([^<]+)<\/title>/);
      const aMatch = block.match(/<author>[\s\S]*?<name>([^<]+)<\/name>/);
      if (!vidMatch || !tMatch) continue;
      const vid = vidMatch[1].trim();
      const rawTitle = decodeXmlEntities(tMatch[1].trim());
      const rawAuthor = aMatch ? decodeXmlEntities(aMatch[1].trim()).replace(/\s*-\s*Topic$/i, '') : 'YouTube';
      const cleaned = cleanTrackMeta(rawTitle, rawAuthor);
      entries.push({
        id: vid,
        title: cleaned.title || rawTitle,
        artist: cleaned.artist || rawAuthor,
        duration: 0,
        thumb: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        thumbUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        url: /music\.youtube\.com/i.test(cleanUrl)
          ? `https://music.youtube.com/watch?v=${vid}`
          : `https://www.youtube.com/watch?v=${vid}`,
        source: /music\.youtube\.com/i.test(cleanUrl) ? 'ytmusic' : 'youtube',
      });
    }
    if (!entries.length) return null;
    const isYtm = /music\.youtube\.com/i.test(cleanUrl);
    return {
      ok: true,
      kind: 'playlist',
      type: 'playlist',
      platform: { id: isYtm ? 'ytmusic' : 'youtube', label: isYtm ? 'YouTube Music' : 'YouTube' },
      title: playlistTitle,
      artist: entries[0]?.artist || 'YouTube',
      uploader: entries[0]?.artist || (isYtm ? 'YouTube Music' : 'YouTube'),
      totalCount: entries.length,
      thumb: entries[0]?.thumb || '',
      thumbUrl: entries[0]?.thumbUrl || '',
      url: cleanUrl,
      tracks: entries,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function safeInspectUrl(rawUrl) {
  const checked = validateMediaUrl(rawUrl);
  if (checked && typeof checked === 'object' && checked.ok === false) {
    throw new Error(checked.error || 'Некорректная ссылка.');
  }
  const clean = typeof checked === 'string' ? checked : checked?.url || String(rawUrl || '').trim();
  const platform = detectPlatform(clean);
  const isYt = platform.id === 'youtube' || platform.id === 'ytmusic';
  const listId = isYt ? extractYoutubePlaylistId(rawUrl) : '';
  const vid = isYt ? extractYoutubeVideoId(clean) : '';

  // For explicit playlist URLs on YouTube/YTM, reconstruct canonical playlist URL if mix wasn't stripped
  const effectiveUrl =
    isYt && listId && (!vid || /\/playlist\b/i.test(String(rawUrl)) || !/^RD/i.test(listId))
      ? `https://www.youtube.com/playlist?list=${listId}`
      : clean;

  // Fast path: single YouTube / YouTube Music tracks use oEmbed + fast iTunes duration lookup (<0.8s)
  if (isYt && vid && (!listId || /^RD/i.test(listId))) {
    const meta = await fetchYoutubeOembedMeta(clean);
    if (meta) {
      let duration = 0;
      let hiResThumb = meta.thumbUrl;
      const looksLikeMix = /\b(mix|playlist|songs|hour|hours|compilation|megamix|non[- ]?stop|type beat|mashup|1h|2h|set)\b/i.test(meta.title);
      if (!looksLikeMix) {
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 1600);
          const term = `${meta.artist} ${meta.title}`.trim();
          const ir = await fetch(
            `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&limit=3`,
            { signal: ctrl.signal }
          );
          clearTimeout(t);
          if (ir.ok) {
            const idata = await ir.json().catch(() => null);
            const origHasTag = /slow|reverb|sped|nightcore|remix/i.test(meta.title);
            const normWord = (s) => String(s || '').toLowerCase().replace(/[^a-zа-я0-9]+/gi, ' ').trim();
            const titleTokens = normWord(meta.title).split(/\s+/).filter((w) => w.length >= 3);
            const artistLow = normWord(meta.artist);
            const hit = (idata?.results || []).find((x) => {
              if (!(Number(x.trackTimeMillis) > 0)) return false;
              if (!origHasTag && /slow|reverb|sped|nightcore|remix/i.test(x.trackName || '')) return false;
              const xt = normWord(x.trackName);
              const xa = normWord(x.artistName);
              const titleMatches = titleTokens.length > 0 && titleTokens.some((tok) => xt.includes(tok));
              const artistMatches = artistLow.length >= 2 && (xa.includes(artistLow) || artistLow.includes(xa));
              return titleMatches && artistMatches;
            });
            if (hit?.trackTimeMillis) duration = Math.round(Number(hit.trackTimeMillis) / 1000);
            if (hit?.artworkUrl100) hiResThumb = hit.artworkUrl100.replace('100x100bb', '600x600bb');
          }
        } catch {}
      }
      const trackObj = {
        id: vid,
        title: meta.title,
        artist: meta.artist,
        duration,
        thumb: hiResThumb,
        thumbUrl: hiResThumb,
        url: clean,
        source: platform.id,
      };
      return {
        ok: true,
        kind: 'track',
        type: 'track',
        platform,
        title: meta.title,
        artist: meta.artist,
        uploader: meta.artist,
        album: '',
        duration,
        thumb: hiResThumb,
        thumbUrl: hiResThumb,
        url: clean,
        track: trackObj,
        tracks: [trackObj],
      };
    }
  }

  try {
    const res = await inspectUrl(effectiveUrl);
    if (res) {
      res.ok = true;
      res.platform = res.platform || platform;
      if (res.kind === 'playlist' && Array.isArray(res.tracks)) {
        res.tracks = res.tracks.map((t) => ({
          ...t,
          thumb: t.thumb || t.thumbUrl || '',
          thumbUrl: t.thumbUrl || t.thumb || '',
        }));
        res.totalCount = res.totalCount || res.tracks.length;
        res.thumb = res.thumb || res.tracks[0]?.thumb || '';
        res.thumbUrl = res.thumbUrl || res.thumb || '';
      } else if (res.kind === 'track' || res.kind === 'resolved_stream') {
        const baseTr = res.track || res.tracks?.[0] || {
          id: res.id || vid || normalizeSourceKey(clean),
          title: res.title || 'Трек',
          artist: res.artist || res.uploader || platform.label,
          album: res.album || '',
          duration: Number(res.duration) || 0,
          url: res.url || clean,
          thumb: res.thumb || res.thumbUrl || '',
          thumbUrl: res.thumbUrl || res.thumb || '',
          source: res.source || platform.id,
        };
        const normTr = {
          ...baseTr,
          url: baseTr.url || res.url || clean,
          thumb: baseTr.thumb || baseTr.thumbUrl || res.thumb || res.thumbUrl || '',
          thumbUrl: baseTr.thumbUrl || baseTr.thumb || res.thumbUrl || res.thumb || '',
          source: baseTr.source || platform.id,
        };
        res.track = normTr;
        res.tracks = [normTr];
        res.url = res.url || normTr.url;
        res.title = res.title || normTr.title;
        res.artist = res.artist || normTr.artist;
        res.thumb = normTr.thumb;
        res.thumbUrl = normTr.thumbUrl;
      }
      return res;
    }
  } catch (err) {
    if (!isYt) throw err;
  }

  // Fallback 1: Explicit YouTube playlist via RSS feed if yt-dlp flat-playlist fails
  if (isYt && listId && !/^RD/i.test(listId)) {
    const feedRes = await fetchYoutubePlaylistFeed(listId, clean);
    if (feedRes) return feedRes;
  }

  throw new Error('Не удалось распознать ссылку. Попробуй другую ссылку или введи название трека.');
}
