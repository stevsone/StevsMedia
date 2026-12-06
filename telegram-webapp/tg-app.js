/* ============================================================================
 * StevsMedia Telegram Mini App — Obsidian Chrome Ecosystem Edition
 * Tabs: Поиск / Скачать · Медиатека · StevsMedia Hub
 * Exclusive Single-Device Playback (BroadcastChannel + storage + SSE)
 * Strictly Seasonal New Year Recap (Dec 1 – Dec 31)
 * ============================================================================ */
(function initStevsMediaMiniApp() {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const tg = window.Telegram?.WebApp || null;

  const STORAGE_FAVS = 'stevsmedia-tg-favs-v2';
  const STORAGE_DOWNLOADS = 'stevsmedia-tg-downloads-v2';
  const STORAGE_PLAYLISTS = 'stevsmedia-tg-playlists-v2';
  const STORAGE_ACCENT = 'stevsmedia-tg-accent-v2';
  const EXCLUSIVE_CHANNEL = 'stevsmedia-exclusive-playback-v1';
  const EXCLUSIVE_STORAGE_KEY = 'stevsmedia-exclusive-playback-claim-v1';

  const params = new URLSearchParams(location.search);
  const BOT_USERNAME = params.get('bot') || 'StevsMedia_bot';
  const API_BASE = (params.get('api') || '').replace(/\/+$/, '');
  const INIT_DATA = tg?.initData || '';
  const TAB_SESSION_ID = `tgmini-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  // Configure native Telegram WebApp chrome
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.('#09090b');
      tg.setBackgroundColor?.('#09090b');
    } catch {}
  }

  function haptic(kind = 'light') {
    try {
      tg?.HapticFeedback?.impactOccurred?.(kind);
    } catch {}
  }

  function esc(str = '') {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtDur(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return '';
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // Strictly Dec 1 (00:00) through Dec 31 (23:59:59)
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
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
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
      cover: coverPath,
      thumbUrl: coverPath,
      streamUrl: audioPath,
      source: 'stevsmedia',
      year: t.year || 2026,
      style: t.style || '',
    };
  });
  const catalogById = new Map(catalogTracks.map((t) => [t.id, t]));

  // -------------------------------------------------------------------------
  // App State
  // -------------------------------------------------------------------------
  const state = {
    apiLive: false,
    activeTab: 'download',
    searchSource: 'all',
    searchQuery: '',
    searchResults: [],
    inspected: null,
    telegramDownloads: loadJson(STORAGE_DOWNLOADS, []),
    favorites: loadJson(STORAGE_FAVS, []),
    playlists: loadJson(STORAGE_PLAYLISTS, []),
    cloudEmail: null,
    cloudFavorites: [],
    cloudPlaylists: [],
    accountKeys: ['default'],
    wrapped: null,
    accentColor: localStorage.getItem(STORAGE_ACCENT) || '#e4e4e7',
    currentTrack: null,
    foreignPlayback: false,
    lastLocalClaimAt: 0,
    activeLibDetail: null,
    activeHubKey: 'weekly',
  };

  function applyAccent(hex) {
    if (!/^#[0-9a-f]{6}$/i.test(String(hex || ''))) return;
    state.accentColor = hex.toLowerCase();
    document.documentElement.style.setProperty('--accent', state.accentColor);
    const isLight = ['#e4e4e7', '#ffffff', '#7dd3fc', '#34d399', '#fbbf24'].includes(state.accentColor);
    document.documentElement.style.setProperty('--accent-ink', isLight ? '#09090b' : '#ffffff');
    try {
      localStorage.setItem(STORAGE_ACCENT, state.accentColor);
    } catch {}
    $$('#tgAccentSwatches .tg-swatch').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.accent?.toLowerCase() === state.accentColor);
    });
  }
  applyAccent(state.accentColor);

  // -------------------------------------------------------------------------
  // API & Deep-Link Helpers
  // -------------------------------------------------------------------------
  async function apiFetch(pathname, { method = 'GET', body = null, timeoutMs = 20000 } = {}) {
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
    } catch {
      return '';
    }
  }

  function openBotDeepLink(startParam) {
    const link = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(startParam)}`;
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(link);
    } else {
      window.open(link, '_blank', 'noopener,noreferrer');
    }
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
    if (s.includes('bandcamp.com')) return { id: 'bandcamp', label: 'Bandcamp' };
    return { id: 'web', label: 'Аудио по ссылке' };
  }

  // -------------------------------------------------------------------------
  // STRICT Exclusive Playback Engine (Zero Double Sound!)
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
    try {
      exclusiveBc?.postMessage(payload);
    } catch {}
    try {
      localStorage.setItem(EXCLUSIVE_STORAGE_KEY, JSON.stringify(payload));
    } catch {}
    if (state.apiLive && API_BASE) {
      fetch(`${API_BASE}/api/playback-claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, accountKeys: state.accountKeys }),
      }).catch(() => {});
    }
  }

  function handleForeignPlaybackClaim(claim) {
    if (!claim || !claim.sessionId || claim.sessionId === TAB_SESSION_ID) return;
    if ((Number(claim.ts) || Date.now()) < state.lastLocalClaimAt - 80) return;
    const wasPlaying = !audio.paused;
    try {
      audio.pause();
    } catch {}
    state.foreignPlayback = true;
    syncMiniPlayerUi();
    if (wasPlaying) {
      toast('Воспроизведение на другом устройстве');
    }
  }

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      exclusiveBc = new BroadcastChannel(EXCLUSIVE_CHANNEL);
      exclusiveBc.onmessage = (ev) => {
        if (ev?.data?.type === 'playback_claim') handleForeignPlaybackClaim(ev.data);
      };
    }
  } catch {}

  window.addEventListener('storage', (ev) => {
    if (ev.key !== EXCLUSIVE_STORAGE_KEY || !ev.newValue) return;
    try {
      const parsed = JSON.parse(ev.newValue);
      if (parsed?.type === 'playback_claim') handleForeignPlaybackClaim(parsed);
    } catch {}
  });

  function connectSseBus() {
    if (!state.apiLive || !API_BASE) return;
    if (sseSource) {
      try { sseSource.close(); } catch {}
      sseSource = null;
    }
    try {
      const primaryKey = state.accountKeys[0] || 'default';
      const es = new EventSource(
        `${API_BASE}/api/events?account=${encodeURIComponent(primaryKey)}&sessionId=${encodeURIComponent(TAB_SESSION_ID)}`
      );
      sseSource = es;
      es.addEventListener('playback_claim', (ev) => {
        try {
          handleForeignPlaybackClaim(JSON.parse(ev.data));
        } catch {}
      });
      es.addEventListener('library_updated', () => {
        void hydrateFromServer();
      });
    } catch {}
  }

  // -------------------------------------------------------------------------
  // Floating Glass Mini-Player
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
    const cov = $('#tgMiniCover');
    cov.style.backgroundImage = tr.cover || tr.thumbUrl ? `url('${tr.cover || tr.thumbUrl}')` : '';
    $('#tgMiniPlayBtn').textContent = audio.paused ? '▶' : 'Ⅱ';
    $('#tgMiniForeignBar').hidden = !state.foreignPlayback;

    $$('.tg-track-row').forEach((row) => {
      row.classList.toggle('is-playing', row.dataset.trackId === tr.id && !audio.paused);
    });
  }

  function resolvePlayableTrack(raw) {
    if (!raw) return null;
    if (raw.catalogId && catalogById.has(raw.catalogId)) {
      return catalogById.get(raw.catalogId);
    }
    if (catalogById.has(raw.id)) {
      return catalogById.get(raw.id);
    }
    return {
      ...raw,
      streamUrl: raw.streamUrl || (raw.streamPath && API_BASE ? `${API_BASE}${raw.streamPath}` : ''),
      cover: raw.cover || raw.thumbUrl || '',
    };
  }

  function playTrack(rawTrack) {
    const tr = resolvePlayableTrack(rawTrack);
    if (!tr) return;
    haptic('light');

    if (state.currentTrack?.id === tr.id && audio.src) {
      if (audio.paused) {
        broadcastExclusiveClaim(tr);
        audio.play().catch(() => toast('Нажми Play ещё раз для запуска'));
      } else {
        audio.pause();
      }
      syncMiniPlayerUi();
      return;
    }

    if (!tr.streamUrl) {
      state.currentTrack = tr;
      syncMiniPlayerUi();
      toast('Нажми ↓, чтобы скачать MP3 в чат — затем трек станет доступен в плеере');
      return;
    }

    state.currentTrack = tr;
    state.foreignPlayback = false;
    broadcastExclusiveClaim(tr);
    audio.src = tr.streamUrl;
    audio.load();
    audio.play().catch(() => toast('Не удалось воспроизвести аудиопоток'));
    syncMiniPlayerUi();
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
    if (audio.paused) {
      broadcastExclusiveClaim(state.currentTrack);
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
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
  // Downloads, Favorites & Library Actions
  // -------------------------------------------------------------------------
  function isFav(trackId) {
    return state.favorites.includes(trackId) || state.cloudFavorites.includes(trackId);
  }

  function toggleFav(track) {
    const id = track.catalogId || track.id;
    if (!id) return;
    haptic('light');
    if (state.favorites.includes(id)) {
      state.favorites = state.favorites.filter((x) => x !== id);
      toast('Удалено из любимых');
    } else {
      state.favorites = [id, ...state.favorites];
      toast('Добавлено в любимые');
    }
    saveJson(STORAGE_FAVS, state.favorites);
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
    saveJson(STORAGE_DOWNLOADS, state.telegramDownloads);
    refreshAllViews();
  }

  async function addToLibraryOnly(track) {
    haptic('medium');
    upsertLocalDownload(track);
    if (state.apiLive && INIT_DATA) {
      try {
        await apiFetch('/api/library-add', { method: 'POST', body: { track } });
      } catch {}
    }
    toast(`«${track.title}» добавлен в медиатеку`);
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
      toast('Открываю чат для получения MP3…');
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
      if (enc && enc.length <= 60) {
        openBotDeepLink(`u_${enc}`);
      } else {
        openBotDeepLink(`s_${toBase64Url(`${track.artist} ${track.title}`).slice(0, 56)}`);
      }
      toast('Запускаю загрузку в чате @StevsMedia_bot…');
    }
  }

  // -------------------------------------------------------------------------
  // Track Row Renderer (Clean Obsidian Chrome)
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
        const sub = [t.artist || 'StevsMedia', dur].filter(Boolean).join(' · ');
        const covStyle = t.cover ? `background-image:url('${esc(t.cover)}')` : '';
        return `
          <div class="tg-track-row ${playing ? 'is-playing' : ''}" data-track-id="${esc(t.id)}">
            <button type="button" class="tg-track-main" data-play-idx>
              <span class="tg-track-cover" style="${covStyle}">${t.cover ? '' : '♪'}</span>
              <span class="tg-track-meta">
                <b>${esc(t.title)}</b>
                <small>${esc(sub)}</small>
              </span>
            </button>
            <div class="tg-row-actions">
              <button type="button" class="tg-row-btn" data-dl-btn title="Отправить MP3 в чат" aria-label="Отправить MP3 в чат">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m-4-4 4 4 4-4"></path><path d="M5 19h14"></path></svg>
              </button>
              <button type="button" class="tg-row-btn ${fav ? 'is-fav' : ''}" data-fav-btn title="В любимые" aria-label="В любимые">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="${fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9"><path d="M20.4 8.7c0 5-8.4 10-8.4 10s-8.4-5-8.4-10a4.4 4.4 0 0 1 8.4-1.8 4.4 4.4 0 0 1 8.4 1.8Z"></path></svg>
              </button>
            </div>
          </div>`;
      })
      .join('');

    const rows = $$('.tg-track-row', container);
    rows.forEach((rowEl, idx) => {
      const tr = list[idx];
      rowEl.querySelector('[data-play-idx]')?.addEventListener('click', () => playTrack(tr));
      rowEl.querySelector('[data-dl-btn]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        void sendTrackToChat(tr);
      });
      rowEl.querySelector('[data-fav-btn]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFav(tr);
      });
    });
  }

  // -------------------------------------------------------------------------
  // TAB 1: Unified Omni-Bar (URL Inspect + Live Multi-Source Search)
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

  function renderInspectedCard(info, fallbackUrl = '') {
    if (!info) {
      inspectCard.hidden = true;
      return;
    }
    inspectCard.hidden = false;

    if (info.kind === 'playlist') {
      const count = info.tracks?.length || 0;
      inspectCard.innerHTML = `
        <div class="tg-inspect-top">
          <div class="tg-inspect-cover">☰</div>
          <div class="tg-inspect-meta">
            <span class="tg-platform-badge">${esc(info.platform?.label || 'Плейлист')}</span>
            <b>${esc(info.title || 'Плейлист')}</b>
            <small>${count} треков · готов к загрузке</small>
          </div>
        </div>
        <div class="tg-inspect-actions">
          <button type="button" class="tg-primary-chrome-btn" id="tgInspDlPl">↓ В чат (${Math.min(10, count)})</button>
          <button type="button" class="tg-chrome-btn" id="tgInspSavePl">＋ В медиатеку</button>
        </div>`;

      $('#tgInspDlPl')?.addEventListener('click', async () => {
        if (state.apiLive && INIT_DATA) {
          try {
            const res = await apiFetch('/api/download-batch', {
              method: 'POST',
              body: { title: info.title, tracks: (info.tracks || []).slice(0, 10) },
            });
            toast(res.message || 'Скачиваю плейлист в чат…');
            return;
          } catch {}
        }
        openBotDeepLink(`u_${toBase64Url(fallbackUrl || info.url || '').slice(0, 60)}`);
      });
      $('#tgInspSavePl')?.addEventListener('click', async () => {
        await createPlaylistWithTracks(info.title || 'Плейлист', (info.tracks || []).slice(0, 50));
      });
      return;
    }

    const tr = info.track || {
      title: 'Аудио по ссылке',
      artist: info.platform?.label || 'Ссылка',
      url: fallbackUrl,
      source: info.platform?.id || 'web',
    };
    const artUrl = tr.thumb || tr.thumbUrl || tr.cover || '';
    const coverHtml = artUrl
      ? `<img src="${esc(artUrl)}" referrerpolicy="no-referrer" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block">`
      : '♪';
    const subParts = [tr.artist, fmtDur(tr.duration)].filter(Boolean);

    inspectCard.innerHTML = `
      <div class="tg-inspect-top">
        <div class="tg-inspect-cover">${coverHtml}</div>
        <div class="tg-inspect-meta">
          <span class="tg-platform-badge">${esc(info.platform?.label || 'Трек')}</span>
          <b>${esc(tr.title)}</b>
          <small>${esc(subParts.join(' · ') || 'MP3 + обложка и ID3')}</small>
        </div>
      </div>
      <div class="tg-inspect-actions">
        <button type="button" class="tg-primary-chrome-btn" id="tgInspSendChat">↓ В чат (MP3)</button>
        <button type="button" class="tg-chrome-btn" id="tgInspAddLib">＋ В медиатеку</button>
      </div>`;

    $('#tgInspSendChat')?.addEventListener('click', () => void sendTrackToChat(tr));
    $('#tgInspAddLib')?.addEventListener('click', () => void addToLibraryOnly(tr));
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
        if (res.info) {
          state.inspected = res.info;
          renderInspectedCard(res.info, rawUrl);
          return;
        }
      } catch (err) {
        toast(`Не удалось прочитать ссылку: ${err.message}`);
      }
    }

    // Graceful instant card when tunnel/local API is offline (triggers bot directly!)
    renderInspectedCard(
      {
        kind: 'track',
        platform,
        track: {
          id: `url-${Date.now().toString(36)}`,
          title: `Скачать с ${platform.label}`,
          artist: rawUrl.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 42),
          url: rawUrl,
          source: platform.id,
        },
      },
      rawUrl
    );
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
  async function runOmniSearch(query) {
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

    inspectCard.hidden = true;
    discoverIdle.hidden = true;
    sourcePills.hidden = false;
    searchBlock.hidden = false;

    const mySeq = ++searchSeq;
    const localHits = searchLocalCatalog(q);
    $('#tgSearchTitle').textContent = `Результаты · «${q}»`;

    if (state.searchSource === 'sm' || !state.apiLive) {
      state.searchResults = localHits;
      $('#tgSearchCount').textContent = `${localHits.length}`;
      renderTrackRows(
        $('#tgSearchList'),
        localHits,
        'В локальном каталоге не найдено. Отправь запрос в чат @StevsMedia_bot для поиска по YouTube и SoundCloud!'
      );
      if (!state.apiLive && !localHits.length) {
        $('#tgSearchList').innerHTML += `
          <button type="button" class="tg-primary-chrome-btn" id="tgFallbackBotSearch" style="margin-top:8px;width:100%">
            Найти «${esc(q)}» в чате бота (YouTube / SoundCloud)
          </button>`;
        $('#tgFallbackBotSearch')?.addEventListener('click', () => {
          openBotDeepLink(`s_${toBase64Url(q).slice(0, 56)}`);
        });
      }
      return;
    }

    // Show instant local hits first while fetching live YouTube/SoundCloud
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
      state.searchResults = combined;
      $('#tgSearchCount').textContent = `${combined.length}`;
      renderTrackRows($('#tgSearchList'), combined, 'Ничего не нашлось — попробуй другой запрос или вставь ссылку.');
    } catch {
      if (mySeq !== searchSeq) return;
      state.searchResults = localHits;
      $('#tgSearchCount').textContent = `${localHits.length}`;
      renderTrackRows($('#tgSearchList'), localHits, 'Внешний поиск временно недоступен.');
    }
  }

  let inputDebounce = null;
  omniInput.addEventListener('input', () => {
    const val = omniInput.value.trim();
    omniClear.hidden = !val;
    clearTimeout(inputDebounce);
    if (!val) {
      void runOmniSearch('');
      return;
    }
    if (isUrlString(val)) {
      void runOmniSearch(val);
      return;
    }
    inputDebounce = setTimeout(() => void runOmniSearch(val), 280);
  });

  $('#tgOmniForm').addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(inputDebounce);
    omniInput.blur();
    void runOmniSearch(omniInput.value.trim());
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
      if (txt) {
        omniInput.value = txt.trim();
        void runOmniSearch(txt.trim());
      } else {
        toast('Буфер обмена пуст');
      }
    } catch {
      omniInput.focus();
      toast('Вставь ссылку в поле поиска');
    }
  });

  $$('#tgSourcePills .tg-src-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.searchSource = btn.dataset.src || 'all';
      $$('#tgSourcePills .tg-src-chip').forEach((b) => b.classList.toggle('selected', b === btn));
      if (state.searchQuery) void runOmniSearch(state.searchQuery);
    });
  });

  $$('#tgVibeChips .tg-vibe-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      haptic('light');
      const v = chip.dataset.vibe || '';
      omniInput.value = v;
      void runOmniSearch(v);
    });
  });

  $('#tgOpenAllDownloadsBtn').addEventListener('click', () => {
    switchTab('library');
    openLibCollection('downloads');
  });

  // -------------------------------------------------------------------------
  // TAB 2: Медиатека (Скачанное в Telegram + Любимые + Плейлисты)
  // -------------------------------------------------------------------------
  async function createPlaylistWithTracks(name, tracks = []) {
    const clean = String(name || '').trim().slice(0, 64);
    if (!clean) return;
    if (state.apiLive && INIT_DATA) {
      try {
        const res = await apiFetch('/api/playlists', { method: 'POST', body: { name: clean, tracks } });
        if (res.playlist) {
          state.playlists = [res.playlist, ...state.playlists.filter((p) => p.id !== res.playlist.id)];
          saveJson(STORAGE_PLAYLISTS, state.playlists);
          refreshAllViews();
          toast(`Плейлист «${clean}» создан`);
          return;
        }
      } catch {}
    }
    const localPl = { id: `pl-${Date.now().toString(36)}`, name: clean, createdAt: Date.now(), tracks };
    state.playlists = [localPl, ...state.playlists];
    saveJson(STORAGE_PLAYLISTS, state.playlists);
    refreshAllViews();
    toast(`Плейлист «${clean}» создан`);
  }

  function getCombinedFavoriteTracks() {
    const ids = [...new Set([...state.favorites, ...state.cloudFavorites])];
    const dlById = new Map(state.telegramDownloads.map((d) => [d.id, d]));
    return ids.map((id) => catalogById.get(id) || dlById.get(id)).filter(Boolean);
  }

  function openLibCollection(kind, customPl = null) {
    state.activeLibDetail = { kind, customPl };
    const detailBlock = $('#tgLibDetailBlock');
    const listBlock = $('#tgLibPlaylistsBlock');
    const cardsBlock = $('.tg-lib-cards');
    const titleEl = $('#tgLibDetailTitle');
    const actionsEl = $('#tgLibDetailActions');
    const listEl = $('#tgLibDetailList');

    detailBlock.hidden = false;
    listBlock.hidden = true;
    if (cardsBlock) cardsBlock.hidden = true;
    actionsEl.innerHTML = '';

    if (kind === 'downloads') {
      titleEl.textContent = 'Скачанное в Telegram';
      renderTrackRows(
        listEl,
        state.telegramDownloads,
        'Пока ничего не скачано. Вставь любую ссылку в «Поиск / Скачать» — трек автоматически попадёт сюда.'
      );
      return;
    }

    if (kind === 'favorites') {
      titleEl.textContent = 'Любимые треки';
      renderTrackRows(
        listEl,
        getCombinedFavoriteTracks(),
        'Нажми ♡ рядом с любым треком — он появится здесь и синхронизируется с StevsMedia.'
      );
      return;
    }

    if (kind === 'custom' && customPl) {
      titleEl.textContent = customPl.name || 'Плейлист';
      const tracks = Array.isArray(customPl.tracks)
        ? customPl.tracks
        : (customPl.trackIds || []).map((id) => catalogById.get(id)).filter(Boolean);
      renderTrackRows(listEl, tracks, 'В этом плейлисте пока нет треков.');
      if (!customPl.isCloud && customPl.id) {
        actionsEl.innerHTML = `<button type="button" class="tg-danger-btn" id="tgDelPlBtn">Удалить</button>`;
        $('#tgDelPlBtn')?.addEventListener('click', async () => {
          state.playlists = state.playlists.filter((p) => p.id !== customPl.id);
          saveJson(STORAGE_PLAYLISTS, state.playlists);
          if (state.apiLive && INIT_DATA) {
            void apiFetch(`/api/playlists?id=${encodeURIComponent(customPl.id)}`, { method: 'DELETE' }).catch(() => {});
          }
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
    $('#tgLibPlaylistsBlock').hidden = false;
    const cardsBlock = $('.tg-lib-cards');
    if (cardsBlock) cardsBlock.hidden = false;
  }

  $('#tgOpenDownloadsPlBtn').addEventListener('click', () => openLibCollection('downloads'));
  $('#tgOpenFavoritesPlBtn').addEventListener('click', () => openLibCollection('favorites'));
  $('#tgLibDetailClose').addEventListener('click', closeLibCollection);

  function renderLibraryTab() {
    $('#tgDownloadsPlCount').textContent = `${state.telegramDownloads.length} треков · автоплейлист`;
    $('#tgFavoritesPlCount').textContent = `${getCombinedFavoriteTracks().length} треков`;
    $('#tgLibSyncSub').textContent = state.cloudEmail
      ? `● Синхронизировано: ${state.cloudEmail}`
      : 'Нажми «StevsMedia → ⚙️» для синхронизации с ПК';

    const allPls = [
      ...state.playlists.map((p) => ({ ...p, isCloud: false })),
      ...state.cloudPlaylists.map((p) => ({ ...p, isCloud: true })),
    ];
    $('#tgCustomPlCount').textContent = `${allPls.length}`;

    const plBox = $('#tgCustomPlList');
    if (!allPls.length) {
      plBox.innerHTML = '<div class="tg-empty-card">Создай свой первый плейлист кнопкой «＋ Создать» выше.</div>';
    } else {
      plBox.innerHTML = allPls
        .map((pl) => {
          const count = Array.isArray(pl.tracks) ? pl.tracks.length : (pl.trackIds || []).length;
          return `
            <div class="tg-pl-card">
              <button type="button" class="tg-pl-card-main" data-open-pl>
                <span class="tg-pl-thumb">${pl.isCloud ? '☁' : '♫'}</span>
                <span class="tg-pl-meta">
                  <b>${esc(pl.name)}</b>
                  <small>${count} треков${pl.isCloud ? ' · StevsMedia Cloud' : ''}</small>
                </span>
                <span class="tg-chevron">›</span>
              </button>
            </div>`;
        })
        .join('');
      $$('[data-open-pl]', plBox).forEach((btn, idx) => {
        btn.addEventListener('click', () => openLibCollection('custom', allPls[idx]));
      });
    }

    if (state.activeLibDetail) {
      openLibCollection(state.activeLibDetail.kind, state.activeLibDetail.customPl);
    }
  }

  // Create Playlist Sheet
  $('#tgCreatePlBtn').addEventListener('click', () => {
    $('#tgCreatePlSheet').hidden = false;
    $('#tgCreatePlInput').value = '';
    setTimeout(() => $('#tgCreatePlInput').focus(), 80);
  });
  $('#tgCreatePlClose').addEventListener('click', () => { $('#tgCreatePlSheet').hidden = true; });
  $('#tgCreatePlSheet').addEventListener('click', (e) => {
    if (e.target === $('#tgCreatePlSheet')) $('#tgCreatePlSheet').hidden = true;
  });
  $('#tgCreatePlForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#tgCreatePlInput').value.trim();
    if (!name) return;
    $('#tgCreatePlSheet').hidden = true;
    await createPlaylistWithTracks(name, []);
  });

  // -------------------------------------------------------------------------
  // TAB 3: StevsMedia Hub (Sync + ⚙️ + Dec 1–31 Recap + Swipe Collections)
  // -------------------------------------------------------------------------
  function buildHubCollections() {
    const qmiir = catalogTracks.filter((t) => /qmiir/i.test(t.artist));
    const bones = catalogTracks.filter((t) => /bones/i.test(t.artist));
    const weekly = [...bones.slice(0, 10), ...qmiir.slice(0, 10)];
    const radar = [...qmiir.slice(0, 12), ...bones.slice(10, 18)];
    const recs = [...catalogTracks.slice(0, 16)];
    return [
      {
        key: 'weekly',
        title: 'Открытия недели',
        subtitle: `${weekly.length} треков · пн 00:00`,
        cover: '../assets/weekly-discoveries-cover.jpg',
        tracks: weekly,
      },
      {
        key: 'radar',
        title: 'Радар новинок',
        subtitle: `${radar.length} треков · ср 00:00`,
        cover: '../assets/release-radar-cover.jpg',
        tracks: radar,
      },
      {
        key: 'recs',
        title: 'Рекомендации',
        subtitle: `${recs.length} треков · для тебя`,
        cover: bones[0]?.cover || '',
        tracks: recs,
      },
    ];
  }

  const hubCollections = buildHubCollections();

  function renderHubTab() {
    // Sync Status Badge
    const badge = $('#tgSyncStatusBadge');
    const synced = Boolean(state.cloudEmail);
    badge.classList.toggle('is-synced', synced);
    $('#tgSyncStatusText').textContent = synced
      ? `Синхронизировано с ПК · ${state.cloudEmail}`
      : 'Синхронизация с ПК · Настроить';

    // Seasonal New Year Card — STRICTLY Dec 1 – Dec 31 ONLY!
    const nyCard = $('#tgNewYearCard');
    const inSeason = isNewYearRecapSeason(new Date());
    nyCard.hidden = !inSeason;
    if (inSeason) {
      const yr = new Date().getFullYear();
      $('#tgNyPill').textContent = `❄ 1 — 31 ДЕКАБРЯ · ${yr}`;
      const dlCnt = state.wrapped?.totalDownloads ?? state.telegramDownloads.length;
      $('#tgNySub').textContent = dlCnt > 0
        ? `Скачано в Telegram: ${dlCnt} · главные треки, артисты и твой вайб ${yr} года.`
        : `Твои главные треки, любимые артисты и музыкальный вайб ${yr} года.`;
    }

    // Horizontal Swipe Cards
    const rail = $('#tgHubRail');
    rail.innerHTML = hubCollections
      .map(
        (c) => `
        <button type="button" class="tg-hub-card ${state.activeHubKey === c.key ? 'selected' : ''}" data-hub-key="${esc(c.key)}">
          <span class="tg-hub-card-art" style="background-image:url('${esc(c.cover)}')"></span>
          <b>${esc(c.title)}</b>
          <small>${esc(c.subtitle)}</small>
        </button>`
      )
      .join('');

    $$('[data-hub-key]', rail).forEach((btn) => {
      btn.addEventListener('click', () => {
        haptic('light');
        state.activeHubKey = btn.dataset.hubKey || 'weekly';
        renderHubTab();
      });
    });

    const selected = hubCollections.find((c) => c.key === state.activeHubKey) || hubCollections[0];
    if (selected) {
      $('#tgHubTracksBlock').hidden = false;
      $('#tgHubTracksTitle').textContent = selected.title;
      renderTrackRows($('#tgHubTracksList'), selected.tracks.slice(0, 12));
      $('#tgHubPlayAllBtn').onclick = () => {
        if (selected.tracks[0]) playTrack(selected.tracks[0]);
      };
    }
  }

  // Year Recap Modal (with smart fallback if listening history is sparse)
  function openYearRecapModal() {
    haptic('medium');
    const year = new Date().getFullYear();
    const w = state.wrapped;
    const favs = getCombinedFavoriteTracks();
    const dls = state.telegramDownloads;

    const totalDownloads = w?.totalDownloads ?? dls.length;
    const totalMinutes =
      w?.totalMinutes ||
      Math.max(12, Math.round((dls.length * 160 + favs.length * 185) / 60));

    const artistCounts = new Map();
    for (const [name, cnt] of w?.topArtists || []) artistCounts.set(name, cnt);
    if (!artistCounts.size) {
      [...dls, ...favs, ...catalogTracks.slice(0, 10)].forEach((t) => {
        const a = String(t.artist || 'StevsMedia').split(/,\s*/)[0].trim();
        if (a) artistCounts.set(a, (artistCounts.get(a) || 0) + 1);
      });
    }
    const topArtists = [...artistCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

    const topTracks =
      (w?.topTracks || []).length > 0
        ? w.topTracks.slice(0, 5)
        : [...dls, ...favs, ...catalogTracks.slice(0, 5)]
            .slice(0, 5)
            .map((t) => [`${t.title} — ${t.artist}`, 1]);

    const mainVibe =
      w?.vibe ||
      (topArtists[0]?.[0]?.toLowerCase().includes('qmiir')
        ? 'Ночной Phonk & Funk'
        : topArtists[0]?.[0]?.toLowerCase().includes('bones')
          ? 'TeamSESH Underground'
          : 'Ночной ритм');

    $('#tgRecapModalPill').textContent = `❄ ИТОГИ НОВОГО ГОДА · ${year}`;
    $('#tgRecapBody').innerHTML = `
      <div class="tg-recap-vibe">
        <small>ГЛАВНЫЙ ВАЙБ ${year}</small>
        <b>${esc(mainVibe)}</b>
      </div>
      <div class="tg-recap-grid">
        <div class="tg-recap-stat">
          <b>${totalMinutes} мин</b>
          <small>Музыкальное время</small>
        </div>
        <div class="tg-recap-stat">
          <b>${totalDownloads}</b>
          <small>Скачано в Telegram</small>
        </div>
        <div class="tg-recap-stat">
          <b>${favs.length}</b>
          <small>Любимых треков</small>
        </div>
        <div class="tg-recap-stat">
          <b>${state.playlists.length + state.cloudPlaylists.length}</b>
          <small>Плейлистов</small>
        </div>
      </div>
      <div class="tg-setting-card">
        <h3>Топ исполнители</h3>
        <div class="tg-recap-list">
          ${topArtists
            .map(([name, cnt], idx) => `<div class="tg-recap-item"><span>${idx + 1}. ${esc(name)}</span><em>${cnt}</em></div>`)
            .join('')}
        </div>
      </div>
      <div class="tg-setting-card">
        <h3>Главные треки года</h3>
        <div class="tg-recap-list">
          ${topTracks
            .map(([label], idx) => `<div class="tg-recap-item"><span>${idx + 1}. ${esc(label)}</span></div>`)
            .join('')}
        </div>
      </div>`;

    $('#tgRecapSheet').hidden = false;
  }

  $('#tgOpenRecapBtn').addEventListener('click', openYearRecapModal);
  $('#tgRecapClose').addEventListener('click', () => { $('#tgRecapSheet').hidden = true; });
  $('#tgRecapSheet').addEventListener('click', (e) => {
    if (e.target === $('#tgRecapSheet')) $('#tgRecapSheet').hidden = true;
  });

  // -------------------------------------------------------------------------
  // ⚙️ Settings Modal (6-Digit /code, Accent Swatches, Gmail Sync)
  // -------------------------------------------------------------------------
  function openSettingsSheet() {
    haptic('light');
    const signedIn = Boolean(state.cloudEmail);
    $('#tgAuthLoggedOut').hidden = signedIn;
    $('#tgAuthLoggedIn').hidden = !signedIn;
    if (signedIn) $('#tgAuthEmailDisplay').textContent = state.cloudEmail;
    $('#tgSettingsSheet').hidden = false;
  }

  $('#tgSettingsBtn').addEventListener('click', openSettingsSheet);
  $('#tgSyncStatusBadge').addEventListener('click', openSettingsSheet);
  $('#tgSettingsClose').addEventListener('click', () => { $('#tgSettingsSheet').hidden = true; });
  $('#tgSettingsSheet').addEventListener('click', (e) => {
    if (e.target === $('#tgSettingsSheet')) $('#tgSettingsSheet').hidden = true;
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
      } catch (err) {
        toast(err.message);
      }
    }
    openBotDeepLink('code');
    toast('Открываю @StevsMedia_bot для выдачи кода /code…');
  });

  $('#tgCopyCodeBtn').addEventListener('click', async () => {
    const code = $('#tgLinkCodeValue').textContent.trim();
    try {
      await navigator.clipboard.writeText(code);
      toast(`Код ${code} скопирован`);
    } catch {
      toast(`Код: ${code}`);
    }
  });

  $$('#tgAccentSwatches .tg-swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('light');
      const hex = btn.dataset.accent;
      applyAccent(hex);
      if (state.apiLive && INIT_DATA) {
        void apiFetch('/api/accent', { method: 'POST', body: { accentColor: hex } }).catch(() => {});
      }
    });
  });

  $('#tgSendOtpBtn').addEventListener('click', async () => {
    const email = $('#tgAuthEmail').value.trim();
    if (!email.includes('@')) {
      toast('Введи корректный Gmail / e-mail');
      return;
    }
    if (!state.apiLive || !INIT_DATA) {
      openBotDeepLink('login');
      return;
    }
    try {
      await apiFetch('/api/auth/send-otp', { method: 'POST', body: { email } });
      $('#tgOtpRow').hidden = false;
      toast('Код отправлен на почту!');
    } catch (err) {
      toast(err.message);
    }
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
      toast('Облако StevsMedia подключено!');
    } catch (err) {
      toast(err.message);
    }
  });

  $('#tgSignOutBtn').addEventListener('click', async () => {
    if (state.apiLive && INIT_DATA) {
      await apiFetch('/api/auth/logout', { method: 'POST', body: {} }).catch(() => {});
    }
    state.cloudEmail = null;
    state.cloudFavorites = [];
    state.cloudPlaylists = [];
    $('#tgAuthLoggedOut').hidden = false;
    $('#tgAuthLoggedIn').hidden = true;
    refreshAllViews();
    toast('Выход выполнен');
  });

  // -------------------------------------------------------------------------
  // Navigation & Global Refresh
  // -------------------------------------------------------------------------
  function switchTab(tabName) {
    const valid = ['download', 'library', 'stevsmedia'].includes(tabName) ? tabName : 'download';
    state.activeTab = valid;
    $$('.tg-view').forEach((v) => v.classList.toggle('active', v.id === `view-${valid}`));
    $$('.tg-tab').forEach((b) => b.classList.toggle('selected', b.dataset.tab === valid));
    $('#tgMain').scrollTo({ top: 0, behavior: 'instant' });
    if (valid === 'library') renderLibraryTab();
    if (valid === 'stevsmedia') renderHubTab();
  }

  $$('.tg-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      haptic('light');
      switchTab(btn.dataset.tab);
    });
  });

  function renderDiscoverIdle() {
    renderTrackRows(
      $('#tgRecentDownloadsList'),
      state.telegramDownloads.slice(0, 6),
      'Скинь ссылку на трек с YouTube, SoundCloud, Spotify или Apple Music — он появится здесь.'
    );
    $('#tgCatalogCount').textContent = `${catalogTracks.length} треков`;
    renderTrackRows($('#tgQuickCatalogList'), catalogTracks.slice(0, 10));
  }

  function refreshAllViews() {
    renderDiscoverIdle();
    renderLibraryTab();
    renderHubTab();
    syncMiniPlayerUi();
  }

  // -------------------------------------------------------------------------
  // Server Hydration (Health + Downloads + Wrapped + SSE)
  // -------------------------------------------------------------------------
  async function hydrateFromServer() {
    if (!API_BASE) {
      $('#tgConnPill').textContent = '● Telegram Ready';
      return;
    }
    try {
      const h = await apiFetch('/api/health', { timeoutMs: 3500 });
      state.apiLive = Boolean(h.ok);
      const pill = $('#tgConnPill');
      pill.textContent = '● Live API';
      pill.classList.add('is-live');

      if (INIT_DATA) {
        const me = await apiFetch('/api/me', { timeoutMs: 8000 });
        if (Array.isArray(me.telegramDownloads)) {
          state.telegramDownloads = me.telegramDownloads;
          saveJson(STORAGE_DOWNLOADS, me.telegramDownloads);
        }
        if (Array.isArray(me.playlists)) {
          state.playlists = me.playlists;
          saveJson(STORAGE_PLAYLISTS, me.playlists);
        }
        if (me.linkedEmail) state.cloudEmail = me.linkedEmail;
        if (Array.isArray(me.cloudFavorites)) state.cloudFavorites = me.cloudFavorites;
        if (Array.isArray(me.cloudPlaylists)) state.cloudPlaylists = me.cloudPlaylists;
        if (Array.isArray(me.accountKeys) && me.accountKeys.length) state.accountKeys = me.accountKeys;
        if (me.wrapped) state.wrapped = me.wrapped;
        if (me.user?.accentColor) applyAccent(me.user.accentColor);
      }
      connectSseBus();
      refreshAllViews();
    } catch {
      state.apiLive = false;
      $('#tgConnPill').textContent = '● Telegram Ready';
    }
  }

  // Expose pure date helper for automated QA verification
  window.stevsTgIsNewYearRecapSeason = isNewYearRecapSeason;

  // Initial Render + URL Query Routing
  refreshAllViews();
  const initialTab = params.get('tab');
  if (initialTab === 'playlists' || initialTab === 'library') switchTab('library');
  else if (initialTab === 'stevsmedia') switchTab('stevsmedia');

  const initialQ = params.get('q');
  if (initialQ) {
    omniInput.value = initialQ;
    void runOmniSearch(initialQ);
  }

  void hydrateFromServer();
})();
