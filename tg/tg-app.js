/* ============================================================================
 * StevsMedia Telegram Mini App v7 — Dark Obsidian + Crimson Neon Edition
 * Tab 1: Поиск + Real Shazam + Genres + Recommendations + Trending
 * Tab 2: Медиатека (Скачанное в Telegram + Любимые + Недавние + Плейлисты + Экосистема)
 * Tab 3: Профиль (Universal Avatar Sync + Connect + Stats + Interests + Theme)
 * ============================================================================ */
(function initStevsMediaMiniAppV7() {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const tg = window.Telegram?.WebApp || null;

  const STORAGE_PREFIX = 'stevsmedia-tg-v7-';
  const EXCLUSIVE_CHANNEL = 'stevsmedia-exclusive-playback-v1';
  const EXCLUSIVE_STORAGE_KEY = 'stevsmedia-exclusive-playback-claim-v1';

  const params = new URLSearchParams(location.search);
  const BOT_USERNAME = params.get('bot') || 'StevsMedia_bot';
  const API_BASE = (params.get('api') || '').replace(/\/+$/, '');
  const INIT_DATA = tg?.initData || '';
  const TG_USER = tg?.initDataUnsafe?.user || null;
  const USER_SCOPE = TG_USER?.id ? `u${TG_USER.id}` : 'local';
  const TAB_SESSION_ID = `tgmini-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const k = (name) => `${STORAGE_PREFIX}${USER_SCOPE}-${name}`;

  if (tg) {
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.('#070709');
      tg.setBackgroundColor?.('#070709');
    } catch {}
  }

  function haptic(kind = 'light') {
    try { tg?.HapticFeedback?.impactOccurred?.(kind); } catch {}
  }

  function esc(str = '') {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtDur(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return '';
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // Strictly Dec 1 – Dec 31
  function isNewYearRecapSeason(now = new Date()) {
    return now.getMonth() === 11;
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#tgToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  // -------------------------------------------------------------------------
  // Catalog Bootstrap (BONES + QMIIR from ../bones-catalog.js)
  // -------------------------------------------------------------------------
  const rawCatalog = [
    ...(Array.isArray(window.BONES_IMPORTED_TRACKS) ? window.BONES_IMPORTED_TRACKS : []),
    ...(Array.isArray(window.STEVSMEDIA_ARTIST_CATALOGS) ? window.STEVSMEDIA_ARTIST_CATALOGS.flat() : []),
  ];

  const catalogTracks = rawCatalog.map((t) => {
    const coverPath = t.cover ? `../${String(t.cover).replace(/^\.\//, '')}` : '../assets/artists/bones-avatar.jpg';
    const audioPath = t.src
      ? `../${String(t.src).replace(/^\.\//, '')}`
      : `../assets/audio/${String(t.file || '').split('/').map(encodeURIComponent).join('/')}`;
    return {
      id: t.id,
      catalogId: t.id,
      title: t.title || 'Трек',
      artist: t.artist || 'StevsMedia',
      album: t.album || t.title || '',
      duration: Number(t.duration) || 0,
      plays: Number(t.plays) || 0,
      cover: coverPath,
      thumbUrl: coverPath,
      streamUrl: audioPath,
      source: 'stevsmedia',
      style: t.style || '',
    };
  });
  const catalogById = new Map(catalogTracks.map((t) => [t.id, t]));

  const GENRES = [
    { id: 'Phonk', icon: '⚡', query: 'Phonk' },
    { id: 'Slowed', icon: '◈', query: 'Slowed' },
    { id: 'Remix', icon: '⇄', query: 'Remix' },
    { id: 'Drift', icon: '🏎', query: 'Drift Phonk' },
    { id: 'Hip-Hop', icon: '🎧', query: 'BONES' },
    { id: 'Рок', icon: '🎸', query: 'Rock' },
    { id: 'Поп', icon: '♪', query: 'Pop' },
    { id: 'Электро', icon: '✦', query: 'Electronic' },
  ];

  const THEME_LABELS = {
    crimson: 'Crimson',
    silver: 'Silver',
    violet: 'Violet',
    cobalt: 'Cobalt',
    emerald: 'Emerald',
  };

  // -------------------------------------------------------------------------
  // Per-User Scoped State (Every user keeps their own searches, downloads, interests, avatar!)
  // -------------------------------------------------------------------------
  const state = {
    apiLive: false,
    activeTab: 'search',
    selectedGenre: 'Phonk',
    searchSource: 'all',
    searchQuery: '',
    libFilter: 'all',
    activeLibDetail: null,

    displayName: loadJson(k('profile'), {}).displayName || TG_USER?.first_name || 'StevsMedia',
    username: TG_USER?.username || 'stevsmedia',
    avatarDataUrl: loadJson(k('profile'), {}).avatarDataUrl || '',
    themePreset: loadJson(k('profile'), {}).themePreset || 'crimson',
    accentColor: loadJson(k('profile'), {}).accentColor || '#e11d48',
    interests: loadJson(k('interests'), ['Phonk', 'Slowed', 'Remix', 'Drift']),
    searchHistory: loadJson(k('searches'), []),
    telegramDownloads: loadJson(k('downloads'), []),
    miniFavorites: loadJson(k('favorites'), []),
    recentPlayed: loadJson(k('recent'), []),
    playlists: loadJson(k('playlists'), []),
    stats30d: loadJson(k('stats30d'), { totalPlays: 0, totalMinutes: 0, hours: 0, remMinutes: 0, bars: [] }),

    // Synced StevsMedia Ecosystem (read & play + download to Telegram!)
    cloudEmail: null,
    cloudFavorites: [],
    cloudPlaylists: [],
    accountKeys: [TG_USER?.id ? `tg:${TG_USER.id}` : 'default'],
    wrapped: null,

    currentTrack: null,
    foreignPlayback: false,
    lastLocalClaimAt: 0,
  };

  function persistProfileLocal() {
    saveJson(k('profile'), {
      displayName: state.displayName,
      avatarDataUrl: state.avatarDataUrl,
      themePreset: state.themePreset,
      accentColor: state.accentColor,
    });
  }

  function applyThemePreset(preset, hex = null) {
    const valid = THEME_LABELS[preset] ? preset : 'crimson';
    state.themePreset = valid;
    if (hex && /^#[0-9a-f]{6}$/i.test(hex)) state.accentColor = hex.toLowerCase();
    document.body.dataset.themePreset = valid;
    $$('#tgThemePresets .tg-theme-tile').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.preset === valid);
    });
    const nameEl = $('#tgTileThemeName');
    if (nameEl) nameEl.textContent = THEME_LABELS[valid];
    persistProfileLocal();
  }
  applyThemePreset(state.themePreset, state.accentColor);

  // -------------------------------------------------------------------------
  // API & Deep-Link Helpers
  // -------------------------------------------------------------------------
  async function apiFetch(pathname, { method = 'GET', body = null, timeoutMs = 25000 } = {}) {
    if (!API_BASE) throw new Error('offline');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const headers = {};
      if (INIT_DATA) headers['X-Telegram-Init-Data'] = INIT_DATA;
      if (body !== null) headers['Content-Type'] = 'application/json';
      const res = await fetch(`${API_BASE}${pathname}`, {
        method,
        headers,
        body: body !== null ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
      if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  function toBase64Url(str) {
    try {
      const bytes = new TextEncoder().encode(str);
      let bin = '';
      bytes.forEach((b) => { bin += String.fromCharCode(b); });
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch { return ''; }
  }

  function openBotDeepLink(startParam) {
    const link = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(startParam)}`;
    if (tg?.openTelegramLink) tg.openTelegramLink(link);
    else window.open(link, '_blank', 'noopener,noreferrer');
  }

  function detectPlatformFromUrl(url) {
    const s = String(url || '').toLowerCase();
    if (s.includes('open.spotify.com') || s.includes('spotify.link')) return { id: 'spotify', label: 'Spotify' };
    if (s.includes('music.apple.com')) return { id: 'apple_music', label: 'Apple Music' };
    if (s.includes('music.youtube.com')) return { id: 'ytmusic', label: 'YouTube Music' };
    if (s.includes('youtube.com') || s.includes('youtu.be')) return { id: 'youtube', label: 'YouTube' };
    if (s.includes('soundcloud.com')) return { id: 'soundcloud', label: 'SoundCloud' };
    if (s.includes('tiktok.com')) return { id: 'tiktok', label: 'TikTok' };
    if (s.includes('instagram.com')) return { id: 'instagram', label: 'Instagram' };
    return { id: 'web', label: 'Аудио по ссылке' };
  }

  // -------------------------------------------------------------------------
  // STRICT Single-Device Exclusive Playback
  // -------------------------------------------------------------------------
  const audio = $('#tgAudio');
  let exclusiveBc = null;
  let sseSource = null;

  function broadcastExclusiveClaim(track) {
    const now = Date.now();
    state.lastLocalClaimAt = now;
    state.foreignPlayback = false;
    $('#tgMiniForeignBar').hidden = true;
    const payload = {
      type: 'playback_claim',
      sessionId: TAB_SESSION_ID,
      deviceId: TAB_SESSION_ID,
      deviceLabel: 'Telegram Mini App',
      trackId: track?.id || state.currentTrack?.id || '',
      title: track?.title || state.currentTrack?.title || '',
      artist: track?.artist || state.currentTrack?.artist || '',
      ts: now,
    };
    try { exclusiveBc?.postMessage(payload); } catch {}
    try { localStorage.setItem(EXCLUSIVE_STORAGE_KEY, JSON.stringify(payload)); } catch {}
    if (state.apiLive && API_BASE) {
      fetch(`${API_BASE}/api/playback-claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, accountKeys: state.accountKeys }),
      }).catch(() => {});
    }
  }

  function handleForeignClaim(claim) {
    if (!claim || !claim.sessionId || claim.sessionId === TAB_SESSION_ID) return;
    if ((Number(claim.ts) || Date.now()) < state.lastLocalClaimAt - 80) return;
    const wasPlaying = !audio.paused;
    try { audio.pause(); } catch {}
    state.foreignPlayback = true;
    syncMiniPlayerUi();
    if (wasPlaying) toast('Воспроизведение на другом устройстве');
  }

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      exclusiveBc = new BroadcastChannel(EXCLUSIVE_CHANNEL);
      exclusiveBc.onmessage = (ev) => {
        if (ev?.data?.type === 'playback_claim') handleForeignClaim(ev.data);
      };
    }
  } catch {}

  window.addEventListener('storage', (ev) => {
    if (ev.key !== EXCLUSIVE_STORAGE_KEY || !ev.newValue) return;
    try {
      const p = JSON.parse(ev.newValue);
      if (p?.type === 'playback_claim') handleForeignClaim(p);
    } catch {}
  });

  function connectSseBus() {
    if (!state.apiLive || !API_BASE) return;
    if (sseSource) { try { sseSource.close(); } catch {} sseSource = null; }
    try {
      const key = state.accountKeys[0] || 'default';
      const es = new EventSource(`${API_BASE}/api/events?account=${encodeURIComponent(key)}&sessionId=${encodeURIComponent(TAB_SESSION_ID)}`);
      sseSource = es;
      es.addEventListener('playback_claim', (ev) => {
        try { handleForeignClaim(JSON.parse(ev.data)); } catch {}
      });
      es.addEventListener('library_updated', () => void hydrateFromServer());
    } catch {}
  }

  // -------------------------------------------------------------------------
  // Floating Mini-Player + Per-User Recent History & 30d Stats
  // -------------------------------------------------------------------------
  function syncMiniPlayerUi() {
    const dock = $('#tgMiniDock');
    const shell = $('#tgShell');
    const tr = state.currentTrack;
    if (!tr) {
      dock.hidden = true;
      shell.classList.remove('has-dock');
      return;
    }
    dock.hidden = false;
    shell.classList.add('has-dock');
    $('#tgMiniTitle').textContent = tr.title || 'Трек';
    $('#tgMiniArtist').textContent = tr.artist || 'StevsMedia';
    $('#tgMiniCover').style.backgroundImage = tr.cover || tr.thumbUrl ? `url('${tr.cover || tr.thumbUrl}')` : '';
    $('#tgMiniPlayBtn').textContent = audio.paused ? '▶' : 'Ⅱ';
    $('#tgMiniForeignBar').hidden = !state.foreignPlayback;
    $$('.tg-track-row').forEach((row) => {
      row.classList.toggle('is-playing', row.dataset.trackId === tr.id && !audio.paused);
    });
  }

  function resolvePlayableTrack(raw) {
    if (!raw) return null;
    if (raw.catalogId && catalogById.has(raw.catalogId)) return catalogById.get(raw.catalogId);
    if (catalogById.has(raw.id)) return catalogById.get(raw.id);
    return {
      ...raw,
      streamUrl: raw.streamUrl || (raw.streamPath && API_BASE ? `${API_BASE}${raw.streamPath}` : ''),
      cover: raw.cover || raw.thumbUrl || '',
    };
  }

  function recordPlayLocal(tr) {
    const entry = {
      id: tr.catalogId || tr.id,
      catalogId: tr.catalogId || '',
      title: tr.title,
      artist: tr.artist,
      duration: Number(tr.duration) || 150,
      cover: tr.cover || tr.thumbUrl || '',
      thumbUrl: tr.thumbUrl || tr.cover || '',
      url: tr.url || '',
      source: tr.source || 'stevsmedia',
      ts: Date.now(),
    };
    state.recentPlayed = [entry, ...state.recentPlayed.filter((x) => x.id !== entry.id)].slice(0, 60);
    saveJson(k('recent'), state.recentPlayed);

    const mins = Math.max(1, Math.round((entry.duration || 150) / 60));
    state.stats30d.totalPlays = (state.stats30d.totalPlays || 0) + 1;
    state.stats30d.totalMinutes = (state.stats30d.totalMinutes || 0) + mins;
    state.stats30d.hours = Math.floor(state.stats30d.totalMinutes / 60);
    state.stats30d.remMinutes = state.stats30d.totalMinutes % 60;
    if (!Array.isArray(state.stats30d.bars) || state.stats30d.bars.length !== 24) {
      state.stats30d.bars = new Array(24).fill(0);
    }
    state.stats30d.bars[23] = (state.stats30d.bars[23] || 0) + 1;
    saveJson(k('stats30d'), state.stats30d);

    if (state.apiLive && INIT_DATA) {
      void apiFetch('/api/activity', { method: 'POST', body: { type: 'play', track: entry } }).catch(() => {});
    }
  }

  function playTrack(rawTrack) {
    const tr = resolvePlayableTrack(rawTrack);
    if (!tr) return;
    haptic('light');

    if (state.currentTrack?.id === tr.id && audio.src) {
      if (audio.paused) {
        broadcastExclusiveClaim(tr);
        audio.play().catch(() => toast('Нажми Play ещё раз'));
      } else {
        audio.pause();
      }
      syncMiniPlayerUi();
      return;
    }

    if (!tr.streamUrl) {
      state.currentTrack = tr;
      syncMiniPlayerUi();
      toast('Нажми ↓, чтобы скачать MP3 в чат и слушать здесь');
      return;
    }

    state.currentTrack = tr;
    state.foreignPlayback = false;
    broadcastExclusiveClaim(tr);
    audio.src = tr.streamUrl;
    audio.load();
    audio.play().catch(() => toast('Не удалось воспроизвести трек'));
    recordPlayLocal(tr);
    refreshAllViews();
  }

  audio.addEventListener('play', () => {
    broadcastExclusiveClaim(state.currentTrack);
    syncMiniPlayerUi();
  });
  audio.addEventListener('pause', syncMiniPlayerUi);
  audio.addEventListener('ended', syncMiniPlayerUi);
  audio.addEventListener('timeupdate', () => {
    const dur = Number(audio.duration) || 0;
    const pct = dur > 0 ? Math.min(100, (audio.currentTime / dur) * 100) : 0;
    $('#tgMiniProgressFill').style.width = `${pct}%`;
  });

  $('#tgMiniPlayBtn').addEventListener('click', () => {
    if (!state.currentTrack) return;
    if (audio.paused) { broadcastExclusiveClaim(state.currentTrack); audio.play().catch(() => {}); }
    else audio.pause();
  });
  $('#tgMiniTakeOverBtn').addEventListener('click', () => {
    if (!state.currentTrack) return;
    broadcastExclusiveClaim(state.currentTrack);
    audio.play().catch(() => {});
  });
  $('#tgMiniSendChat').addEventListener('click', () => {
    if (state.currentTrack) void sendTrackToChat(state.currentTrack);
  });

  // -------------------------------------------------------------------------
  // Mini App Favorites & Chat MP3 Download (saved inside Mini App!)
  // -------------------------------------------------------------------------
  function isFav(trackId) {
    return state.miniFavorites.some((x) => (x.catalogId || x.id) === trackId) || state.cloudFavorites.includes(trackId);
  }

  function toggleFav(rawTrack) {
    const t = resolvePlayableTrack(rawTrack);
    const id = t?.catalogId || t?.id;
    if (!id) return;
    haptic('light');
    const exists = state.miniFavorites.some((x) => (x.catalogId || x.id) === id);
    if (exists) {
      state.miniFavorites = state.miniFavorites.filter((x) => (x.catalogId || x.id) !== id);
      toast('Удалено из любимых');
    } else {
      state.miniFavorites = [
        {
          id,
          catalogId: t.catalogId || '',
          title: t.title,
          artist: t.artist,
          duration: t.duration || 0,
          cover: t.cover || t.thumbUrl || '',
          url: t.url || '',
          source: t.source || 'stevsmedia',
          ts: Date.now(),
        },
        ...state.miniFavorites,
      ].slice(0, 300);
      toast('Добавлено в любимые');
    }
    saveJson(k('favorites'), state.miniFavorites);
    if (state.apiLive && INIT_DATA) {
      void apiFetch('/api/activity', { method: 'POST', body: { type: 'fav', track: t } }).catch(() => {});
    }
    refreshAllViews();
  }

  function upsertLocalDownload(track) {
    const item = {
      id: track.catalogId || track.id || `dl-${Date.now().toString(36)}`,
      catalogId: track.catalogId || '',
      title: track.title || 'Трек',
      artist: track.artist || 'StevsMedia',
      album: track.album || '',
      duration: Number(track.duration) || 0,
      source: track.source || 'web',
      url: track.url || '',
      thumbUrl: track.cover || track.thumbUrl || '',
      streamUrl: track.streamUrl || '',
      ts: Date.now(),
    };
    state.telegramDownloads = [
      item,
      ...state.telegramDownloads.filter((x) => x.id !== item.id && (!item.url || x.url !== item.url)),
    ].slice(0, 200);
    saveJson(k('downloads'), state.telegramDownloads);
    refreshAllViews();
  }

  async function sendTrackToChat(track) {
    haptic('medium');
    upsertLocalDownload(track);

    if (track.catalogId && catalogById.has(track.catalogId)) {
      if (state.apiLive && INIT_DATA) {
        try {
          const res = await apiFetch('/api/send-catalog', { method: 'POST', body: { id: track.catalogId } });
          toast(res.message || 'Отправляю MP3 в чат…');
          return;
        } catch {}
      }
      openBotDeepLink(`dl_${track.catalogId}`);
      toast('Отправляю MP3 в чат @StevsMedia_bot…');
      return;
    }

    if (track.url) {
      if (state.apiLive && INIT_DATA) {
        try {
          const res = await apiFetch('/api/download-url', {
            method: 'POST',
            body: { url: track.url, directTrack: true, meta: track },
          });
          toast(res.message || 'Скачиваю MP3 в чат…');
          return;
        } catch {}
      }
      const enc = toBase64Url(track.url);
      if (enc && enc.length <= 60) openBotDeepLink(`u_${enc}`);
      else openBotDeepLink(`s_${toBase64Url(`${track.artist} ${track.title}`).slice(0, 56)}`);
      toast('Запускаю загрузку MP3 в чат…');
    }
  }

  // -------------------------------------------------------------------------
  // Track Row Renderer (Exact Photo 1 Style: Cover + Title + Artist·Dur + ♡ + ↓)
  // -------------------------------------------------------------------------
  function renderTrackRows(container, list, emptyText = 'Пока пусто') {
    if (!container) return;
    if (!list || !list.length) {
      container.innerHTML = `<div class="tg-empty-card">${esc(emptyText)}</div>`;
      return;
    }
    container.innerHTML = list
      .map((raw) => {
        const t = resolvePlayableTrack(raw);
        const fav = isFav(t.catalogId || t.id);
        const playing = state.currentTrack?.id === t.id && !audio.paused;
        const dur = fmtDur(t.duration);
        const heading = t.artist && !String(t.title).toLowerCase().includes(String(t.artist).toLowerCase())
          ? `${t.artist} — ${t.title}`
          : t.title;
        const sub = [t.artist || 'StevsMedia', dur].filter(Boolean).join(' · ');
        const covStyle = t.cover ? `background-image:url('${esc(t.cover)}')` : '';
        return `
          <div class="tg-track-row ${playing ? 'is-playing' : ''}" data-track-id="${esc(t.id)}">
            <button type="button" class="tg-track-main" data-play-row>
              <span class="tg-track-cover" style="${covStyle}">${t.cover ? '' : '♪'}</span>
              <span class="tg-track-meta">
                <b>${esc(heading)}</b>
                <small>${esc(sub)}</small>
              </span>
            </button>
            <div class="tg-row-actions">
              <button type="button" class="tg-row-btn ${fav ? 'is-fav' : ''}" data-fav-btn aria-label="В любимые">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="${fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9"><path d="M20.4 8.7c0 5-8.4 10-8.4 10s-8.4-5-8.4-10a4.4 4.4 0 0 1 8.4-1.8 4.4 4.4 0 0 1 8.4 1.8Z"></path></svg>
              </button>
              <button type="button" class="tg-row-btn" data-dl-btn aria-label="Скачать MP3 в чат">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m-4-4 4 4 4-4"></path><path d="M5 19h14"></path></svg>
              </button>
            </div>
          </div>`;
      })
      .join('');

    $$('.tg-track-row', container).forEach((rowEl, idx) => {
      const tr = list[idx];
      rowEl.querySelector('[data-play-row]')?.addEventListener('click', () => playTrack(tr));
      rowEl.querySelector('[data-fav-btn]')?.addEventListener('click', (e) => { e.stopPropagation(); toggleFav(tr); });
      rowEl.querySelector('[data-dl-btn]')?.addEventListener('click', (e) => { e.stopPropagation(); void sendTrackToChat(tr); });
    });
  }

  // -------------------------------------------------------------------------
  // TAB 1: SEARCH, URL INSPECT, GENRES & RECOMMENDATIONS (Photo 1)
  // -------------------------------------------------------------------------
  const omniInput = $('#tgOmniInput');
  const omniClear = $('#tgOmniClear');
  const inspectCard = $('#tgInspectCard');
  const searchBlock = $('#tgSearchBlock');
  const discoverIdle = $('#tgDiscoverIdle');
  const sourcePills = $('#tgSourcePills');

  function isUrlString(str) {
    return /^https?:\/\/[^\s]+$/i.test(String(str || '').trim());
  }

  function saveSearchTerm(q) {
    const clean = String(q || '').trim().slice(0, 64);
    if (!clean || isUrlString(clean) || clean.length < 2) return;
    state.searchHistory = [clean, ...state.searchHistory.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 12);
    saveJson(k('searches'), state.searchHistory);
    if (state.apiLive && INIT_DATA) {
      void apiFetch('/api/activity', { method: 'POST', body: { type: 'search', query: clean } }).catch(() => {});
    }
    renderSearchHistory();
  }

  function renderSearchHistory() {
    const block = $('#tgHistoryBlock');
    const box = $('#tgHistoryChips');
    if (!state.searchHistory.length) {
      block.hidden = true;
      return;
    }
    block.hidden = false;
    box.innerHTML = state.searchHistory.map((q) => `<button type="button" class="tg-hist-chip" data-hq="${esc(q)}">${esc(q)}</button>`).join('');
    $$('[data-hq]', box).forEach((btn) => {
      btn.addEventListener('click', () => {
        omniInput.value = btn.dataset.hq;
        void runOmniSearch(btn.dataset.hq);
      });
    });
  }

  $('#tgClearHistoryBtn').addEventListener('click', () => {
    state.searchHistory = [];
    saveJson(k('searches'), []);
    renderSearchHistory();
  });

  function pluralTracks(n) {
    const num = Math.abs(Number(n) || 0);
    const mod100 = num % 100;
    const mod10 = num % 10;
    if (mod100 >= 11 && mod100 <= 14) return `${num} треков`;
    if (mod10 === 1) return `${num} трек`;
    if (mod10 >= 2 && mod10 <= 4) return `${num} трека`;
    return `${num} треков`;
  }

  function renderInspectedCard(info, fallbackUrl = '') {
    if (!info) { inspectCard.hidden = true; return; }
    inspectCard.hidden = false;
    if (info.kind === 'playlist') {
      const count = info.tracks?.length || 0;
      inspectCard.innerHTML = `
        <div class="tg-inspect-top">
          <div class="tg-inspect-cover">☰</div>
          <div class="tg-inspect-meta">
            <span class="tg-platform-badge">${esc(info.platform?.label || 'Плейлист')}</span>
            <b>${esc(info.title || 'Плейлист')}</b>
            <small>${pluralTracks(count)}</small>
          </div>
        </div>
        <div class="tg-inspect-actions">
          <button type="button" class="tg-primary-btn" id="tgInspDlPl">↓ В чат (${Math.min(10, count)})</button>
          <button type="button" class="tg-chrome-btn" id="tgInspSavePl">＋ В плейлист</button>
        </div>`;
      $('#tgInspDlPl')?.addEventListener('click', async () => {
        if (state.apiLive && INIT_DATA) {
          try {
            const res = await apiFetch('/api/download-batch', { method: 'POST', body: { title: info.title, tracks: (info.tracks || []).slice(0, 10) } });
            toast(res.message || 'Скачиваю плейлист…');
            return;
          } catch {}
        }
        openBotDeepLink(`u_${toBase64Url(fallbackUrl || info.url || '').slice(0, 60)}`);
      });
      $('#tgInspSavePl')?.addEventListener('click', () => void createPlaylistWithTracks(info.title || 'Плейлист', (info.tracks || []).slice(0, 50)));
      return;
    }

    const tr = info.track || { title: 'Аудио по ссылке', artist: info.platform?.label || 'Ссылка', url: fallbackUrl, source: info.platform?.id || 'web' };
    const artUrl = tr.thumb || tr.thumbUrl || tr.cover || '';
    const coverHtml = artUrl ? `<img src="${esc(artUrl)}" referrerpolicy="no-referrer" alt="" style="width:100%;height:100%;object-fit:cover;display:block">` : '♪';
    inspectCard.innerHTML = `
      <div class="tg-inspect-top">
        <div class="tg-inspect-cover">${coverHtml}</div>
        <div class="tg-inspect-meta">
          <span class="tg-platform-badge">${esc(info.platform?.label || 'Трек')}</span>
          <b>${esc(tr.title)}</b>
          <small>${esc([tr.artist, fmtDur(tr.duration)].filter(Boolean).join(' · ') || 'MP3 + обложка и ID3')}</small>
        </div>
      </div>
      <div class="tg-inspect-actions">
        <button type="button" class="tg-primary-btn" id="tgInspSendChat">↓ В чат (MP3)</button>
        <button type="button" class="tg-chrome-btn" id="tgInspAddLib">＋ В загрузки</button>
      </div>`;
    $('#tgInspSendChat')?.addEventListener('click', () => void sendTrackToChat(tr));
    $('#tgInspAddLib')?.addEventListener('click', () => {
      upsertLocalDownload(tr);
      toast(`«${tr.title}» сохранено в Mini App`);
    });
  }

  async function handleUrlInspect(rawUrl) {
    const platform = detectPlatformFromUrl(rawUrl);
    discoverIdle.hidden = true;
    searchBlock.hidden = true;
    sourcePills.hidden = true;
    inspectCard.hidden = false;
    inspectCard.innerHTML = `
      <div class="tg-inspect-top">
        <div class="tg-inspect-cover">◌</div>
        <div class="tg-inspect-meta">
          <span class="tg-platform-badge">${esc(platform.label)}</span>
          <b>Распознаю трек…</b>
          <small>Получаю обложку и метаданные</small>
        </div>
      </div>`;

    if (state.apiLive) {
      try {
        const res = await apiFetch('/api/inspect-url', { method: 'POST', body: { url: rawUrl }, timeoutMs: 30000 });
        if (res.info) { renderInspectedCard(res.info, rawUrl); return; }
      } catch (err) {
        toast(`Ошибка ссылки: ${err.message}`);
      }
    }
    renderInspectedCard({
      kind: 'track',
      platform,
      track: { id: `url-${Date.now().toString(36)}`, title: `Скачать с ${platform.label}`, artist: rawUrl.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 42), url: rawUrl, source: platform.id },
    }, rawUrl);
  }

  function searchLocalCatalog(q) {
    const terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return catalogTracks
      .filter((t) => {
        const hay = `${t.title} ${t.artist} ${t.album} ${t.style}`.toLowerCase();
        return terms.every((term) => hay.includes(term));
      })
      .slice(0, 20);
  }

  let searchSeq = 0;
  async function runOmniSearch(query, recordHist = false) {
    const q = String(query || '').trim();
    state.searchQuery = q;
    omniClear.hidden = !q;

    if (!q) {
      inspectCard.hidden = true;
      searchBlock.hidden = true;
      sourcePills.hidden = true;
      discoverIdle.hidden = false;
      return;
    }

    if (isUrlString(q)) {
      await handleUrlInspect(q);
      return;
    }

    if (recordHist) saveSearchTerm(q);
    inspectCard.hidden = true;
    discoverIdle.hidden = true;
    sourcePills.hidden = false;
    searchBlock.hidden = false;

    const mySeq = ++searchSeq;
    const localHits = searchLocalCatalog(q);
    $('#tgSearchTitle').textContent = `Результаты · «${q}»`;

    if (state.searchSource === 'sm' || !state.apiLive) {
      $('#tgSearchCount').textContent = `${localHits.length}`;
      renderTrackRows($('#tgSearchList'), localHits, 'Ничего не найдено в каталоге.');
      if (!state.apiLive && !localHits.length) {
        $('#tgSearchList').innerHTML += `<button type="button" class="tg-primary-btn" id="tgBotSearchFallback" style="width:100%;margin-top:8px">Найти «${esc(q)}» через бота</button>`;
        $('#tgBotSearchFallback')?.addEventListener('click', () => openBotDeepLink(`s_${toBase64Url(q).slice(0, 56)}`));
      }
      return;
    }

    if (state.searchSource === 'all' && localHits.length) {
      renderTrackRows($('#tgSearchList'), localHits);
      $('#tgSearchCount').textContent = `${localHits.length}…`;
    } else {
      $('#tgSearchList').innerHTML = '<div class="tg-empty-card">Ищу треки…</div>';
      $('#tgSearchCount').textContent = '…';
    }

    try {
      const src = state.searchSource === 'sc' ? 'sc' : 'yt';
      const res = await apiFetch(`/api/search?q=${encodeURIComponent(q)}&source=${src}`, { timeoutMs: 25000 });
      if (mySeq !== searchSeq) return;
      const extItems = (res.items || []).map((x) => ({
        id: x.id || `ext-${Math.random().toString(36).slice(2, 8)}`,
        title: x.title || 'Трек',
        artist: x.artist || (src === 'sc' ? 'SoundCloud' : 'YouTube'),
        duration: Number(x.duration) || 0,
        url: x.url || '',
        thumbUrl: x.thumb || '',
        cover: x.thumb || '',
        source: x.source || src,
      }));
      const combined = state.searchSource === 'all' ? [...localHits.slice(0, 6), ...extItems] : extItems;
      $('#tgSearchCount').textContent = `${combined.length}`;
      renderTrackRows($('#tgSearchList'), combined, 'Ничего не нашлось — попробуй другой запрос или вставь ссылку.');
    } catch {
      if (mySeq !== searchSeq) return;
      $('#tgSearchCount').textContent = `${localHits.length}`;
      renderTrackRows($('#tgSearchList'), localHits, 'Внешний поиск временно недоступен.');
    }
  }

  let debounceTimer = null;
  omniInput.addEventListener('input', () => {
    const val = omniInput.value.trim();
    omniClear.hidden = !val;
    clearTimeout(debounceTimer);
    if (!val) { void runOmniSearch(''); return; }
    if (isUrlString(val)) { void runOmniSearch(val); return; }
    debounceTimer = setTimeout(() => void runOmniSearch(val, false), 300);
  });

  $('#tgOmniForm').addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(debounceTimer);
    omniInput.blur();
    void runOmniSearch(omniInput.value.trim(), true);
  });

  omniClear.addEventListener('click', () => {
    omniInput.value = '';
    omniClear.hidden = true;
    void runOmniSearch('');
    omniInput.focus();
  });

  $('#tgPasteBtn').addEventListener('click', async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) { omniInput.value = txt.trim(); void runOmniSearch(txt.trim(), true); }
      else toast('Буфер обмена пуст');
    } catch {
      omniInput.focus();
      toast('Вставь ссылку в поле поиска');
    }
  });

  $$('#tgSourcePills .tg-src-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.searchSource = btn.dataset.src || 'all';
      $$('#tgSourcePills .tg-src-chip').forEach((b) => b.classList.toggle('selected', b === btn));
      if (state.searchQuery) void runOmniSearch(state.searchQuery, false);
    });
  });

  function renderDiscoverSections() {
    renderSearchHistory();

    // 2-Row 4-Column Genre Pills (Photo 1)
    const genreBox = $('#tgGenreGrid');
    genreBox.innerHTML = GENRES.map(
      (g) => `<button type="button" class="tg-genre-chip ${state.selectedGenre === g.id ? 'selected' : ''}" data-genre="${esc(g.id)}"><span>${g.icon}</span><span>${esc(g.id)}</span></button>`
    ).join('');
    $$('[data-genre]', genreBox).forEach((btn) => {
      btn.addEventListener('click', () => {
        haptic('light');
        const gObj = GENRES.find((x) => x.id === btn.dataset.genre);
        state.selectedGenre = btn.dataset.genre;
        renderDiscoverSections();
        if (gObj) {
          omniInput.value = gObj.query;
          void runOmniSearch(gObj.query, true);
        }
      });
    });

    // 4 Visual Recommendation Mix Cards (Photo 1)
    const recCards = [
      { id: 'phonk', title: 'Phonk Mix', cover: '../assets/weekly-discoveries-cover.jpg', query: 'QMIIR' },
      { id: 'slowed', title: 'Slowed', cover: '../assets/release-radar-cover.jpg', query: 'Slowed' },
      { id: 'remix', title: 'Remix', cover: '../assets/favorites-cover.jpg', query: 'Remix' },
      { id: 'night', title: 'Night Drive', cover: './assets/start-banner.png', query: 'BONES' },
    ];
    const recRail = $('#tgRecRail');
    recRail.innerHTML = recCards
      .map(
        (c) => `<button type="button" class="tg-rec-card" data-rec-q="${esc(c.query)}" style="background-image:url('${esc(c.cover)}')">
          <span class="tg-rec-sm">SM</span>
          <b>${esc(c.title)}</b>
        </button>`
      )
      .join('');
    $$('[data-rec-q]', recRail).forEach((btn) => {
      btn.addEventListener('click', () => {
        haptic('light');
        omniInput.value = btn.dataset.recQ;
        void runOmniSearch(btn.dataset.recQ, true);
      });
    });

    // Trending Today (Prioritizes BONES HDMI + QMIIR hits + user interests!)
    const sorted = [...catalogTracks].sort((a, b) => (b.plays || 0) - (a.plays || 0));
    const hdmi = catalogTracks.find((t) => /^hdmi$/i.test(t.title));
    const trending = [
      ...(hdmi ? [hdmi] : []),
      ...sorted.filter((t) => !hdmi || t.id !== hdmi.id).slice(0, 11),
    ];
    renderTrackRows($('#tgTrendingList'), trending);
  }

  $('#tgAllGenresBtn').addEventListener('click', () => { switchTab('profile'); });
  $('#tgAllRecsBtn').addEventListener('click', () => { omniInput.value = 'QMIIR'; void runOmniSearch('QMIIR'); });
  $('#tgAllTrendingBtn').addEventListener('click', () => { omniInput.value = 'BONES'; void runOmniSearch('BONES'); });

  // -------------------------------------------------------------------------
  // REAL SHAZAM MODAL (Mic Recording + Audio/Video File Upload -> POST /api/shazam)
  // -------------------------------------------------------------------------
  let shazamRecorder = null;
  let shazamStream = null;

  function stopShazamMic() {
    try { shazamRecorder?.stop(); } catch {}
    shazamRecorder = null;
    if (shazamStream) {
      shazamStream.getTracks().forEach((t) => t.stop());
      shazamStream = null;
    }
    $('#tgShazamStartBtn').classList.remove('is-listening');
  }

  function openShazamSheet() {
    haptic('medium');
    $('#tgShazamResult').hidden = true;
    $('#tgShazamResult').innerHTML = '';
    $('#tgShazamStatus').textContent = 'Нажми на кнопку, чтобы записать 6 секунд музыки с микрофона';
    $('#tgShazamSheet').hidden = false;
  }

  function closeShazamSheet() {
    stopShazamMic();
    $('#tgShazamSheet').hidden = true;
  }

  $('#tgShazamBtn').addEventListener('click', openShazamSheet);
  $('#tgShazamHintBtn').addEventListener('click', openShazamSheet);
  $('#tgShazamClose').addEventListener('click', closeShazamSheet);
  $('#tgShazamSheet').addEventListener('click', (e) => { if (e.target === $('#tgShazamSheet')) closeShazamSheet(); });

  async function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function submitShazamBlob(blob, mimeType) {
    $('#tgShazamStatus').textContent = 'Распознаю трек через Shazam…';
    if (!state.apiLive || !API_BASE) {
      $('#tgShazamStatus').textContent = 'Сервер Shazam недоступен в офлайн-режиме. Отправь голосовое или видео прямо в чат @StevsMedia_bot!';
      return;
    }
    try {
      const b64 = await blobToBase64(blob);
      const res = await apiFetch('/api/shazam', {
        method: 'POST',
        body: { audioBase64: b64, mimeType: mimeType || blob.type || 'audio/webm' },
        timeoutMs: 35000,
      });
      if (!res.track) {
        $('#tgShazamStatus').textContent = res.error || 'Не удалось распознать трек. Попробуй записать чуть громче.';
        return;
      }
      const tr = res.track;
      haptic('heavy');
      $('#tgShazamStatus').textContent = 'Трек найден!';
      const resBox = $('#tgShazamResult');
      resBox.hidden = false;
      const artHtml = tr.cover ? `<img src="${esc(tr.cover)}" referrerpolicy="no-referrer" alt="" style="width:100%;height:100%;object-fit:cover;display:block">` : '♪';
      resBox.innerHTML = `
        <div class="tg-inspect-card">
          <div class="tg-inspect-top">
            <div class="tg-inspect-cover">${artHtml}</div>
            <div class="tg-inspect-meta">
              <span class="tg-platform-badge">Shazam</span>
              <b>${esc(tr.title)}</b>
              <small>${esc(tr.artist)}${tr.album ? ` · ${esc(tr.album)}` : ''}</small>
            </div>
          </div>
          <div class="tg-inspect-actions">
            <button type="button" class="tg-primary-btn" id="tgShzDlBtn">↓ В чат (MP3)</button>
            <button type="button" class="tg-chrome-btn" id="tgShzPlayBtn">${tr.catalogId ? '▶ Слушать' : '🔎 Найти'}</button>
          </div>
        </div>`;
      $('#tgShzDlBtn')?.addEventListener('click', () => {
        void sendTrackToChat({
          ...tr,
          overrideTitle: tr.title,
          overrideArtist: tr.artist,
          preferOriginalThumb: true,
          platformLabel: 'Shazam',
        });
      });
      $('#tgShzPlayBtn')?.addEventListener('click', () => {
        closeShazamSheet();
        if (tr.catalogId) playTrack(tr);
        else { omniInput.value = `${tr.artist} ${tr.title}`; void runOmniSearch(`${tr.artist} ${tr.title}`, true); }
      });
    } catch (err) {
      $('#tgShazamStatus').textContent = `Ошибка Shazam: ${err.message}`;
    }
  }

  $('#tgShazamStartBtn').addEventListener('click', async () => {
    if (shazamRecorder) { stopShazamMic(); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      $('#tgShazamStatus').textContent = 'Микрофон недоступен в этом браузере. Выбери аудио/видео файл ниже или отправь голосовое в чат бота!';
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      shazamStream = stream;
      const chunks = [];
      const rec = new MediaRecorder(stream);
      shazamRecorder = rec;
      rec.ondataavailable = (ev) => { if (ev.data?.size) chunks.push(ev.data); };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        stopShazamMic();
        if (blob.size > 500) void submitShazamBlob(blob, rec.mimeType);
      };
      rec.start();
      $('#tgShazamStartBtn').classList.add('is-listening');
      $('#tgShazamStatus').textContent = 'Слушаю музыку… (6 сек)';
      setTimeout(() => { if (shazamRecorder === rec) rec.stop(); }, 6000);
    } catch {
      $('#tgShazamStatus').textContent = 'Нет доступа к микрофону. Выбери аудио/видео файл кнопкой ниже!';
    }
  });

  $('#tgShazamFileBtn').addEventListener('click', () => $('#tgShazamFileInput').click());
  $('#tgShazamFileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    void submitShazamBlob(file, file.type);
  });

  // -------------------------------------------------------------------------
  // TAB 2: МЕДИАТЕКА (Photo 2 — Downloads, Favorites, Recent, Local + Eco Playlists)
  // -------------------------------------------------------------------------
  function getCombinedMiniFavorites() {
    const map = new Map();
    state.miniFavorites.forEach((t) => map.set(t.catalogId || t.id, t));
    state.cloudFavorites.forEach((id) => {
      const cat = catalogById.get(id);
      if (cat && !map.has(cat.id)) map.set(cat.id, cat);
    });
    return [...map.values()];
  }

  function openLibCollection(kind, plObj = null) {
    state.activeLibDetail = { kind, plObj };
    $('#tgLibOverview').hidden = true;
    $('#tgLibDetailBlock').hidden = false;
    const titleEl = $('#tgLibDetailTitle');
    const actEl = $('#tgLibDetailActions');
    const listEl = $('#tgLibDetailList');
    actEl.innerHTML = '';

    if (kind === 'downloads') {
      titleEl.textContent = 'Скачанное в Telegram';
      renderTrackRows(listEl, state.telegramDownloads, 'Скачанные в Mini App треки появятся здесь.');
      return;
    }
    if (kind === 'favorites') {
      titleEl.textContent = 'Любимые треки';
      renderTrackRows(listEl, getCombinedMiniFavorites(), 'Нажми ♡ рядом с любым треком.');
      return;
    }
    if (kind === 'recent') {
      titleEl.textContent = 'Недавно прослушанные';
      renderTrackRows(listEl, state.recentPlayed, 'История прослушиваний Mini App появится здесь.');
      return;
    }
    if (kind === 'playlist' && plObj) {
      titleEl.textContent = plObj.name || 'Плейлист';
      const tracks = Array.isArray(plObj.tracks)
        ? plObj.tracks
        : (plObj.trackIds || []).map((id) => catalogById.get(id)).filter(Boolean);
      renderTrackRows(listEl, tracks, 'В этом плейлисте пока нет треков.');
      if (!plObj.isEco && plObj.id) {
        actEl.innerHTML = `<button type="button" class="tg-danger-btn" id="tgDelPlBtn">Удалить</button>`;
        $('#tgDelPlBtn')?.addEventListener('click', () => {
          state.playlists = state.playlists.filter((p) => p.id !== plObj.id);
          saveJson(k('playlists'), state.playlists);
          if (state.apiLive && INIT_DATA) void apiFetch(`/api/playlists?id=${encodeURIComponent(plObj.id)}`, { method: 'DELETE' }).catch(() => {});
          closeLibCollection();
          refreshAllViews();
          toast('Плейлист удалён');
        });
      }
    }
  }

  function closeLibCollection() {
    state.activeLibDetail = null;
    $('#tgLibDetailBlock').hidden = true;
    $('#tgLibOverview').hidden = false;
  }

  $('#tgOpenDownloadsPlBtn').addEventListener('click', () => openLibCollection('downloads'));
  $('#tgOpenFavoritesPlBtn').addEventListener('click', () => openLibCollection('favorites'));
  $('#tgOpenRecentPlBtn').addEventListener('click', () => openLibCollection('recent'));
  $('#tgLibDetailClose').addEventListener('click', closeLibCollection);

  $$('#tgLibFilterPills .tg-lib-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('light');
      state.libFilter = btn.dataset.libFilter || 'all';
      $$('#tgLibFilterPills .tg-lib-pill').forEach((b) => b.classList.toggle('selected', b === btn));
      if (state.libFilter === 'downloads') openLibCollection('downloads');
      else if (state.libFilter === 'favorites') openLibCollection('favorites');
      else {
        closeLibCollection();
        $('#tgLibFeatureCards').hidden = state.libFilter === 'playlists';
      }
    });
  });

  async function createPlaylistWithTracks(name, tracks = []) {
    const clean = String(name || '').trim().slice(0, 64);
    if (!clean) return;
    if (state.apiLive && INIT_DATA) {
      try {
        const res = await apiFetch('/api/playlists', { method: 'POST', body: { name: clean, tracks } });
        if (res.playlist) {
          state.playlists = [res.playlist, ...state.playlists.filter((p) => p.id !== res.playlist.id)];
          saveJson(k('playlists'), state.playlists);
          refreshAllViews();
          toast(`Плейлист «${clean}» создан`);
          return;
        }
      } catch {}
    }
    const localPl = { id: `pl-${Date.now().toString(36)}`, name: clean, createdAt: Date.now(), tracks };
    state.playlists = [localPl, ...state.playlists];
    saveJson(k('playlists'), state.playlists);
    refreshAllViews();
    toast(`Плейлист «${clean}» создан`);
  }

  function renderLibraryTab() {
    $('#tgDownloadsPlCount').textContent = `${pluralTracks(state.telegramDownloads.length)} · офлайн-доступ`;
    $('#tgFavoritesPlCount').textContent = pluralTracks(getCombinedMiniFavorites().length);
    $('#tgRecentPlCount').textContent = pluralTracks(state.recentPlayed.length);

    const plBox = $('#tgCustomPlList');
    if (!state.playlists.length) {
      plBox.innerHTML = `
        <div class="tg-empty-dashed">
          <span class="tg-lib-ico-box" aria-hidden="true">♫</span>
          <b>Здесь появятся твои плейлисты</b>
          <p>Создай первый плейлист, чтобы собрать любимые треки в одном месте</p>
          <button type="button" class="tg-crimson-outline-btn" id="tgEmptyCreatePlBtn">＋ Создать плейлист</button>
        </div>`;
      $('#tgEmptyCreatePlBtn')?.addEventListener('click', openCreatePlModal);
    } else {
      plBox.innerHTML = state.playlists
        .map(
          (pl) => `<div class="tg-pl-card">
            <button type="button" class="tg-pl-card-main" data-open-local-pl>
              <span class="tg-pl-thumb">♫</span>
              <span class="tg-pl-meta">
                <b>${esc(pl.name)}</b>
                <small>${pluralTracks((pl.tracks || []).length)} · Mini App</small>
              </span>
              <span class="tg-chevron">›</span>
            </button>
          </div>`
        )
        .join('');
      $$('[data-open-local-pl]', plBox).forEach((btn, idx) => {
        btn.addEventListener('click', () => openLibCollection('playlist', { ...state.playlists[idx], isEco: false }));
      });
    }

    // Synced StevsMedia Ecosystem Playlists (listen & download to Telegram!)
    const ecoSec = $('#tgEcoPlaylistsSection');
    const ecoBox = $('#tgEcoPlList');
    if (state.cloudPlaylists.length) {
      ecoSec.hidden = false;
      ecoBox.innerHTML = state.cloudPlaylists
        .map(
          (pl) => `<div class="tg-pl-card">
            <button type="button" class="tg-pl-card-main" data-open-eco-pl>
              <span class="tg-pl-thumb">☁</span>
              <span class="tg-pl-meta">
                <b>${esc(pl.name)}</b>
                <small>${pluralTracks((pl.trackIds || []).length)} · Экосистема StevsMedia</small>
              </span>
              <span class="tg-chevron">›</span>
            </button>
          </div>`
        )
        .join('');
      $$('[data-open-eco-pl]', ecoBox).forEach((btn, idx) => {
        btn.addEventListener('click', () => openLibCollection('playlist', { ...state.cloudPlaylists[idx], isEco: true }));
      });
    } else {
      ecoSec.hidden = true;
    }

    if (state.activeLibDetail) {
      openLibCollection(state.activeLibDetail.kind, state.activeLibDetail.plObj);
    }
  }

  function openCreatePlModal() {
    $('#tgCreatePlSheet').hidden = false;
    $('#tgCreatePlInput').value = '';
    setTimeout(() => $('#tgCreatePlInput').focus(), 80);
  }
  $('#tgCreatePlBtn').addEventListener('click', openCreatePlModal);
  $('#tgCreatePlClose').addEventListener('click', () => { $('#tgCreatePlSheet').hidden = true; });
  $('#tgCreatePlSheet').addEventListener('click', (e) => { if (e.target === $('#tgCreatePlSheet')) $('#tgCreatePlSheet').hidden = true; });
  $('#tgCreatePlForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#tgCreatePlInput').value.trim();
    if (!name) return;
    $('#tgCreatePlSheet').hidden = true;
    await createPlaylistWithTracks(name, []);
  });

  // -------------------------------------------------------------------------
  // TAB 3: ПРОФИЛЬ (Photos 3 & 4 — Universal Avatar Sync, Connect, Stats, Interests)
  // -------------------------------------------------------------------------
  function renderProfileTab() {
    $('#tgProfileName').textContent = state.displayName || 'StevsMedia';
    $('#tgProfileHandle').textContent = state.username ? `@${state.username}` : 'StevsMedia ID';
    const avEl = $('#tgProfileAvatar');
    if (state.avatarDataUrl) {
      avEl.style.backgroundImage = `url('${state.avatarDataUrl}')`;
      avEl.textContent = '';
    } else {
      avEl.style.backgroundImage = '';
      avEl.textContent = String(state.displayName || 'S').slice(0, 1).toUpperCase();
    }

    const synced = Boolean(state.cloudEmail);
    $('#tgProfileEcoPill').textContent = synced ? '● Экосистема' : '● Mini App';
    const stLine = $('#tgConnectStatusLine');
    stLine.textContent = synced ? `● Подключено: ${state.cloudEmail}` : '○ Не подключено · нажми для входа';
    stLine.classList.toggle('is-on', synced);
    $('#tgConnectDevicePill').textContent = synced ? 'Подключено ›' : 'ПК / Web ›';
    $('#tgTileSyncState').textContent = synced ? '● Вкл.' : 'Настроить';
    $('#tgTileDlCount').textContent = pluralTracks(state.telegramDownloads.length);

    // 4-Column Live Stats
    $('#tgStatTracks').textContent = String(state.telegramDownloads.length + getCombinedMiniFavorites().length);
    $('#tgStatPlaylists').textContent = String(state.playlists.length + state.cloudPlaylists.length);
    $('#tgStatPlays').textContent = String(state.stats30d.totalPlays || state.recentPlayed.length);
    $('#tgStatLikes').textContent = String(getCombinedMiniFavorites().length);

    // 30-Day Listening Equalizer Chart
    const mins = Number(state.stats30d.totalMinutes) || 0;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    $('#tgStatsTimeText').textContent = hrs > 0 ? `${hrs} ч ${rem} мин` : `${mins} мин`;
    const rawBars = Array.isArray(state.stats30d.bars) && state.stats30d.bars.length === 24
      ? state.stats30d.bars
      : [1, 2, 3, 2, 4, 3, 5, 4, 6, 3, 5, 7, 6, 8, 5, 9, 7, 10, 8, 9, 6, 7, 5, 4];
    const maxVal = Math.max(1, ...rawBars);
    $('#tgEqBars').innerHTML = rawBars
      .map((v) => `<i style="height:${Math.max(14, Math.round((v / maxVal) * 100))}%"></i>`)
      .join('');

    // Personal Interests Rail (Photo 4)
    const intRail = $('#tgInterestsRail');
    intRail.innerHTML = GENRES.map((g) => {
      const active = state.interests.includes(g.id);
      return `<button type="button" class="tg-int-card ${active ? 'selected' : ''}" data-int="${esc(g.id)}">
        <small>${active ? '✓ Твой' : g.icon}</small>
        <b>${esc(g.id)}</b>
      </button>`;
    }).join('');
    $$('[data-int]', intRail).forEach((btn) => {
      btn.addEventListener('click', () => {
        haptic('light');
        const id = btn.dataset.int;
        if (state.interests.includes(id)) state.interests = state.interests.filter((x) => x !== id);
        else state.interests = [...state.interests, id];
        saveJson(k('interests'), state.interests);
        if (state.apiLive && INIT_DATA) {
          void apiFetch('/api/profile', { method: 'POST', body: { interests: state.interests } }).catch(() => {});
        }
        renderProfileTab();
      });
    });

    // Seasonal New Year Card (STRICTLY Dec 1 – Dec 31)
    const nyCard = $('#tgNewYearCard');
    const inSeason = isNewYearRecapSeason(new Date());
    nyCard.hidden = !inSeason;
    if (inSeason) {
      const yr = new Date().getFullYear();
      $('#tgNyPill').textContent = `❄ 1 — 31 ДЕКАБРЯ · ${yr}`;
    }
  }

  // Avatar Upload (Resizes to 256×256 JPEG & Syncs Everywhere!)
  function resizeImageToAvatarDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const size = 256;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  $('#tgAvatarChangeBtn').addEventListener('click', () => $('#tgAvatarFileInput').click());
  $('#tgPickAvatarModalBtn').addEventListener('click', () => $('#tgAvatarFileInput').click());
  $('#tgAvatarFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const dataUrl = await resizeImageToAvatarDataUrl(file);
      state.avatarDataUrl = dataUrl;
      persistProfileLocal();
      renderProfileTab();
      if (state.apiLive && INIT_DATA) {
        await apiFetch('/api/profile', { method: 'POST', body: { avatarDataUrl: dataUrl } }).catch(() => {});
      }
      toast('Аватарка обновлена и синхронизирована!');
    } catch {
      toast('Не удалось загрузить изображение');
    }
  });

  // Settings & Connect Modal
  function openSettingsSheet() {
    haptic('light');
    $('#tgEditNameInput').value = state.displayName || '';
    const signedIn = Boolean(state.cloudEmail);
    $('#tgAuthLoggedOut').hidden = signedIn;
    $('#tgAuthLoggedIn').hidden = !signedIn;
    if (signedIn) $('#tgAuthEmailDisplay').textContent = state.cloudEmail;
    $('#tgSettingsSheet').hidden = false;
  }

  $('#tgEditProfileBtn').addEventListener('click', openSettingsSheet);
  $('#tgConnectOpenBtn').addEventListener('click', openSettingsSheet);
  $('#tgTileSync').addEventListener('click', openSettingsSheet);
  $('#tgTileTheme').addEventListener('click', openSettingsSheet);
  $('#tgTileSettings').addEventListener('click', openSettingsSheet);
  $('#tgTileDownloads').addEventListener('click', () => { switchTab('library'); openLibCollection('downloads'); });
  $('#tgSettingsClose').addEventListener('click', () => { $('#tgSettingsSheet').hidden = true; });
  $('#tgSettingsSheet').addEventListener('click', (e) => { if (e.target === $('#tgSettingsSheet')) $('#tgSettingsSheet').hidden = true; });

  $('#tgSaveProfileBtn').addEventListener('click', async () => {
    const nm = $('#tgEditNameInput').value.trim().slice(0, 40);
    if (!nm) return;
    state.displayName = nm;
    persistProfileLocal();
    renderProfileTab();
    if (state.apiLive && INIT_DATA) {
      await apiFetch('/api/profile', { method: 'POST', body: { displayName: nm } }).catch(() => {});
    }
    toast('Профиль сохранён!');
  });

  $$('#tgThemePresets .tg-theme-tile').forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('light');
      applyThemePreset(btn.dataset.preset, btn.dataset.hex);
      if (state.apiLive && INIT_DATA) {
        void apiFetch('/api/profile', { method: 'POST', body: { themePreset: btn.dataset.preset, accentColor: btn.dataset.hex } }).catch(() => {});
      }
    });
  });

  $('#tgGenCodeBtn').addEventListener('click', async () => {
    haptic('medium');
    if (state.apiLive && INIT_DATA) {
      try {
        const res = await apiFetch('/api/link-code', { method: 'POST', body: {} });
        if (res.code) {
          $('#tgLinkCodeValue').textContent = res.code;
          $('#tgCodeDisplay').hidden = false;
          toast('Код создан! Введи его в Настройках StevsMedia на ПК');
          return;
        }
      } catch (err) { toast(err.message); }
    }
    openBotDeepLink('code');
  });

  $('#tgCopyCodeBtn').addEventListener('click', async () => {
    const code = $('#tgLinkCodeValue').textContent.trim();
    try { await navigator.clipboard.writeText(code); toast(`Код ${code} скопирован`); } catch { toast(code); }
  });

  $('#tgSendOtpBtn').addEventListener('click', async () => {
    const email = $('#tgAuthEmail').value.trim();
    if (!email.includes('@')) { toast('Введи корректный Gmail'); return; }
    if (!state.apiLive || !INIT_DATA) { openBotDeepLink('login'); return; }
    try {
      await apiFetch('/api/auth/send-otp', { method: 'POST', body: { email } });
      $('#tgOtpRow').hidden = false;
      toast('Код отправлен на почту!');
    } catch (err) { toast(err.message); }
  });

  $('#tgVerifyOtpBtn').addEventListener('click', async () => {
    const email = $('#tgAuthEmail').value.trim();
    const code = $('#tgAuthOtp').value.trim();
    try {
      const res = await apiFetch('/api/auth/verify-otp', { method: 'POST', body: { email, code } });
      state.cloudEmail = res.email || email;
      state.cloudFavorites = res.cloudFavorites || [];
      state.cloudPlaylists = res.cloudPlaylists || [];
      $('#tgAuthLoggedOut').hidden = true;
      $('#tgAuthLoggedIn').hidden = false;
      $('#tgAuthEmailDisplay').textContent = state.cloudEmail;
      refreshAllViews();
      toast('Экосистема StevsMedia подключена!');
    } catch (err) { toast(err.message); }
  });

  $('#tgSignOutBtn').addEventListener('click', async () => {
    if (state.apiLive && INIT_DATA) await apiFetch('/api/auth/logout', { method: 'POST', body: {} }).catch(() => {});
    state.cloudEmail = null;
    state.cloudFavorites = [];
    state.cloudPlaylists = [];
    $('#tgAuthLoggedOut').hidden = false;
    $('#tgAuthLoggedIn').hidden = true;
    refreshAllViews();
    toast('Выход выполнен');
  });

  // Year Recap Modal
  $('#tgOpenRecapBtn').addEventListener('click', () => {
    const yr = new Date().getFullYear();
    $('#tgRecapModalPill').textContent = `❄ ИТОГИ НОВОГО ГОДА · ${yr}`;
    $('#tgRecapBody').innerHTML = `
      <div class="tg-setting-card">
        <h3>Твой музыкальный ${yr}</h3>
        <p class="tg-setting-desc">Скачано в Telegram: <b>${state.telegramDownloads.length}</b> · Любимых: <b>${getCombinedMiniFavorites().length}</b> · Прослушиваний: <b>${state.stats30d.totalPlays || state.recentPlayed.length}</b></p>
        <p class="tg-setting-desc">Твои жанры: <b>${esc(state.interests.join(', ') || 'Phonk, Slowed')}</b></p>
      </div>`;
    $('#tgRecapSheet').hidden = false;
  });
  $('#tgRecapClose').addEventListener('click', () => { $('#tgRecapSheet').hidden = true; });
  $('#tgRecapSheet').addEventListener('click', (e) => { if (e.target === $('#tgRecapSheet')) $('#tgRecapSheet').hidden = true; });

  // -------------------------------------------------------------------------
  // Navigation & Server Hydration
  // -------------------------------------------------------------------------
  function switchTab(tab) {
    const valid = ['search', 'library', 'profile'].includes(tab) ? tab : 'search';
    state.activeTab = valid;
    $$('.tg-view').forEach((v) => v.classList.toggle('active', v.id === `view-${valid}`));
    $$('.tg-tab').forEach((b) => b.classList.toggle('selected', b.dataset.tab === valid));
    $('#tgMain').scrollTo({ top: 0, behavior: 'instant' });
    if (valid === 'library') renderLibraryTab();
    if (valid === 'profile') renderProfileTab();
  }

  $$('.tg-tab').forEach((btn) => {
    btn.addEventListener('click', () => { haptic('light'); switchTab(btn.dataset.tab); });
  });

  function refreshAllViews() {
    renderDiscoverSections();
    renderLibraryTab();
    renderProfileTab();
    syncMiniPlayerUi();
  }

  async function hydrateFromServer() {
    if (!API_BASE) {
      $('#tgConnPill').textContent = '● Telegram Ready';
      return;
    }
    try {
      const h = await apiFetch('/api/health', { timeoutMs: 3500 });
      state.apiLive = Boolean(h.ok);
      const pill = $('#tgConnPill');
      pill.textContent = '● Live + Shazam';
      pill.classList.add('is-live');

      if (INIT_DATA) {
        const me = await apiFetch('/api/me', { timeoutMs: 8000 });
        if (me.user) {
          if (me.user.displayName) state.displayName = me.user.displayName;
          if (me.user.username) state.username = me.user.username;
          if (me.user.avatarDataUrl) state.avatarDataUrl = me.user.avatarDataUrl;
          if (Array.isArray(me.user.interests) && me.user.interests.length) state.interests = me.user.interests;
          if (me.user.themePreset) applyThemePreset(me.user.themePreset, me.user.accentColor);
          persistProfileLocal();
        }
        if (Array.isArray(me.searchHistory)) { state.searchHistory = me.searchHistory; saveJson(k('searches'), me.searchHistory); }
        if (Array.isArray(me.telegramDownloads)) { state.telegramDownloads = me.telegramDownloads; saveJson(k('downloads'), me.telegramDownloads); }
        if (Array.isArray(me.miniFavorites)) { state.miniFavorites = me.miniFavorites; saveJson(k('favorites'), me.miniFavorites); }
        if (Array.isArray(me.recentPlayed)) { state.recentPlayed = me.recentPlayed; saveJson(k('recent'), me.recentPlayed); }
        if (Array.isArray(me.playlists)) { state.playlists = me.playlists; saveJson(k('playlists'), me.playlists); }
        if (me.stats30d) { state.stats30d = me.stats30d; saveJson(k('stats30d'), me.stats30d); }
        if (me.linkedEmail) state.cloudEmail = me.linkedEmail;
        if (Array.isArray(me.cloudFavorites)) state.cloudFavorites = me.cloudFavorites;
        if (Array.isArray(me.cloudPlaylists)) state.cloudPlaylists = me.cloudPlaylists;
        if (Array.isArray(me.accountKeys) && me.accountKeys.length) state.accountKeys = me.accountKeys;
        if (me.wrapped) state.wrapped = me.wrapped;
      }
      connectSseBus();
      refreshAllViews();
    } catch {
      state.apiLive = false;
      $('#tgConnPill').textContent = '● Telegram Ready';
    }
  }

  window.stevsTgIsNewYearRecapSeason = isNewYearRecapSeason;

  refreshAllViews();
  const initTab = params.get('tab');
  if (initTab === 'library' || initTab === 'playlists') switchTab('library');
  else if (initTab === 'profile' || initTab === 'stevsmedia') switchTab('profile');
  if (params.get('shazam') === '1') openShazamSheet();
  const initQ = params.get('q');
  if (initQ) {
    omniInput.value = initQ;
    void runOmniSearch(initQ, false);
  }

  void hydrateFromServer();
})();
