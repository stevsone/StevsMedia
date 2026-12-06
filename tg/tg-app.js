(function () {
  'use strict';

  const tg = window.Telegram?.WebApp || null;
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.('#0b0c10');
      tg.setBackgroundColor?.('#0b0c10');
    } catch {}
  }

  const params = new URLSearchParams(window.location.search);
  const BOT_USERNAME = (params.get('bot') || 'StevsMedia_bot').replace(/^@/, '');
  const API_BASE = (params.get('api') || '').replace(/\/+$/, '');
  const INITIAL_QUERY = params.get('q') || '';
  const INITIAL_TAB = params.get('tab') || 'download';
  const INITIAL_SRC = params.get('src') || 'yt';

  const SUPABASE_URL = window.STEVSMEDIA_CONFIG?.supabaseUrl || 'https://jscitftgeeghztswzbfg.supabase.co';
  const SUPABASE_KEY = window.STEVSMEDIA_CONFIG?.supabaseAnonKey || '';

  const STORAGE_KEY = 'stevsmedia-tg-webapp-v2';
  const AUTH_KEY = 'stevsmedia-tg-auth-v1';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  function esc(s = '') {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtDur(sec) {
    const n = Math.max(0, Math.round(Number(sec) || 0));
    if (!n) return '';
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  }

  function haptic(style = 'light') {
    try {
      tg?.HapticFeedback?.impactOccurred?.(style);
    } catch {}
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#tgToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function resolveAssetUrl(rel) {
    const clean = String(rel || '').trim();
    if (!clean) return '';
    if (/^https?:\/\//i.test(clean)) return clean;
    if (clean.startsWith('./assets/')) return `../${clean.slice(2)}`;
    if (clean.startsWith('assets/')) return `../${clean}`;
    return `../assets/audio/${clean.replace(/^\/+/, '')}`;
  }

  const catalog = (Array.isArray(window.BONES_IMPORTED_TRACKS) ? window.BONES_IMPORTED_TRACKS : []).map((t) => ({
    id: String(t.id || ''),
    title: String(t.title || 'Без названия'),
    artist: String(t.artist || 'StevsMedia'),
    album: String(t.album || ''),
    year: Number(t.year) || 2024,
    duration: Math.round(Number(t.duration) || 0),
    audioUrl: t.file ? resolveAssetUrl(t.file) : '',
    coverUrl: t.cover ? resolveAssetUrl(t.cover) : '',
    plays: Number(t.plays) || 0,
  }));

  function loadLocalState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
      };
    } catch {
      return { favorites: [], playlists: [] };
    }
  }

  function saveLocalState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localState));
    } catch {}
  }

  function loadCloudAuth() {
    try {
      return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null');
    } catch {
      return null;
    }
  }

  function saveCloudAuth(session) {
    try {
      if (session) localStorage.setItem(AUTH_KEY, JSON.stringify(session));
      else localStorage.removeItem(AUTH_KEY);
    } catch {}
  }

  const localState = loadLocalState();
  let cloudSession = loadCloudAuth();
  let botPlaylists = [];
  let activeTab = 'download';
  let activeSource = ['yt', 'sc', 'sm'].includes(INITIAL_SRC) ? INITIAL_SRC : 'yt';
  let activeCatFilter = 'all';
  let currentTrack = null;
  let pendingOtpEmail = '';
  let lastExternalItems = [];
  let apiOnline = false;
  let searchSeq = 0;

  const audio = $('#tgAudio');

  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function openBotDeepLink(startParam) {
    const url = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(startParam)}`;
    if (tg?.openTelegramLink) tg.openTelegramLink(url);
    else window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function apiFetch(path, options = {}) {
    if (!API_BASE) return null;
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };
    if (tg?.initData) headers['X-Telegram-Init-Data'] = tg.initData;
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    return res.json();
  }

  async function checkApiHealth() {
    const pill = $('#tgApiStatus');
    if (!API_BASE) {
      if (pill) pill.textContent = '⚡ Бот подключён';
      return;
    }
    try {
      const res = await apiFetch('/api/health');
      if (res?.ok) {
        apiOnline = true;
        if (pill) pill.textContent = '🟢 Live YT · SC';
        void loadBotPlaylists();
        return;
      }
    } catch {}
    if (pill) pill.textContent = '⚡ Чат-режим';
  }

  // -------------------------------------------------------------------------
  // Downloader & Live Search (Tab 1 — Primary Experience!)
  // -------------------------------------------------------------------------
  async function sendCatalogTrackToChat(track, btnEl = null) {
    haptic('medium');
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = '⏳…';
    }
    if (apiOnline && tg?.initData) {
      try {
        const res = await apiFetch('/api/send-catalog', {
          method: 'POST',
          body: JSON.stringify({ id: track.id }),
        });
        if (res?.ok) {
          showToast(res.message || `«${track.title}» отправлен в чат!`);
          if (btnEl) {
            btnEl.textContent = '✓ В чате';
            btnEl.classList.add('done');
          }
          return;
        }
      } catch {}
    }
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.textContent = '⬇️ MP3';
    }
    showToast(`Отправляю «${track.title}» в @${BOT_USERNAME}…`);
    openBotDeepLink(`dl_${track.id}`);
  }

  async function downloadExternalItemToChat(item, btnEl = null) {
    haptic('medium');
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = '⏳…';
    }
    if (apiOnline && tg?.initData) {
      try {
        const res = await apiFetch('/api/download-url', {
          method: 'POST',
          body: JSON.stringify({
            url: item.url,
            directTrack: true,
            meta: { title: item.title, artist: item.artist, duration: item.duration },
          }),
        });
        if (res?.ok) {
          showToast(`Скачиваю «${item.title}» — MP3 придёт в чат!`);
          if (btnEl) {
            btnEl.textContent = '✓ В чате';
            btnEl.classList.add('done');
          }
          return;
        }
      } catch {}
    }
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.textContent = '⬇️ MP3';
    }
    try {
      await navigator.clipboard.writeText(item.url);
      showToast('Ссылка скопирована — вставь в чат бота, и MP3 сразу скачается!');
    } catch {
      showToast('Отправь эту ссылку в чат @StevsMedia_bot!');
    }
  }

  async function handleLinkSubmit(rawUrl) {
    const clean = String(rawUrl || '').trim();
    if (!/^https?:\/\//i.test(clean)) {
      showToast('Вставь полную ссылку с https://');
      return;
    }
    haptic('medium');
    const preview = $('#tgLinkPreviewCard');
    const submitBtn = $('#tgUrlSubmitBtn');

    if (apiOnline) {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = '🔎 Проверяю ссылку…';
      }
      try {
        const res = await apiFetch('/api/inspect-url', {
          method: 'POST',
          body: JSON.stringify({ url: clean }),
        });
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = '⬇️ Скачать MP3 по ссылке';
        }
        if (res?.ok && res.info) {
          renderInspectedLink(res.info);
          return;
        }
        if (res?.error) {
          showToast(res.error);
          return;
        }
      } catch {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = '⬇️ Скачать MP3 по ссылке';
        }
      }
    }

    if (preview) preview.hidden = true;

    // Smart 1-tap Telegram deep-link for YouTube, YT Music & SoundCloud (works even without HTTPS tunnel!)
    try {
      const parsed = new URL(clean);
      const host = parsed.hostname.toLowerCase();
      if (host.includes('youtube.com') || host.includes('youtu.be')) {
        const listId = parsed.searchParams.get('list');
        const vid =
          parsed.searchParams.get('v') ||
          (host.includes('youtu.be') ? parsed.pathname.slice(1).split('/')[0] : '') ||
          (parsed.pathname.includes('/shorts/') ? parsed.pathname.split('/shorts/')[1]?.split('/')[0] : '');
        if (listId && !vid && listId.length <= 48) {
          showToast('Открываю скачивание плейлиста в @StevsMedia_bot…');
          openBotDeepLink(`ypl_${listId}`);
          return;
        }
        if (vid && /^[A-Za-z0-9_-]{6,16}$/.test(vid)) {
          showToast('Скачиваю MP3 с YouTube прямо в чат…');
          openBotDeepLink(`yt_${vid}`);
          return;
        }
      }
      if (host.includes('soundcloud.com')) {
        const scPath = parsed.pathname.replace(/^\/+/, '');
        const b64 = toBase64Url(scPath);
        if (scPath && b64.length <= 58) {
          showToast('Скачиваю MP3 с SoundCloud прямо в чат…');
          openBotDeepLink(`scu_${b64}`);
          return;
        }
      }
    } catch {}

    try {
      await navigator.clipboard.writeText(clean);
      showToast('Ссылка скопирована — вставь её в чат @StevsMedia_bot и MP3 сразу придёт!');
    } catch {
      showToast('Отправь эту ссылку прямо в чат @StevsMedia_bot!');
    }
    if (tg?.close) setTimeout(() => tg.close(), 900);
  }

  function renderInspectedLink(info) {
    const card = $('#tgLinkPreviewCard');
    if (!card) return;
    card.hidden = false;

    if (info.kind === 'spotify_fallback') {
      const q = info.spotifyInfo?.query || '';
      card.innerHTML = `
        <div class="tg-inspect-head">
          <small>SPOTIFY → АВТОПОИСК</small>
          <b>${esc(q || 'Ссылка Spotify')}</b>
          <span>Spotify защищён DRM — нажми ниже, чтобы найти и скачать этот трек с YouTube или SoundCloud:</span>
        </div>
        <div class="tg-inspect-actions">
          ${q ? `<button type="button" class="tg-primary-btn compact" id="tgSpotYt">🔴 Найти на YouTube</button><button type="button" class="tg-secondary-btn" id="tgSpotSc">🟠 SoundCloud</button>` : ''}
        </div>`;
      $('#tgSpotYt')?.addEventListener('click', () => {
        $('#tgOmniInput').value = q;
        activeSource = 'yt';
        syncSourceTabs();
        void runDownloadSearch(q);
      });
      $('#tgSpotSc')?.addEventListener('click', () => {
        $('#tgOmniInput').value = q;
        activeSource = 'sc';
        syncSourceTabs();
        void runDownloadSearch(q);
      });
      return;
    }

    if (info.kind === 'track' && info.track) {
      const t = info.track;
      card.innerHTML = `
        <div class="tg-inspect-head">
          <small>${esc(info.platform?.label || 'АУДИО')}</small>
          <b>${esc(t.title)}</b>
          <span>${esc(t.artist)}${t.duration ? ` · ${fmtDur(t.duration)}` : ''}</span>
        </div>
        <div class="tg-inspect-actions">
          <button type="button" class="tg-primary-btn compact" id="tgSendInspectedTrack">⬇️ Скачать MP3 в чат</button>
        </div>`;
      $('#tgSendInspectedTrack')?.addEventListener('click', (e) => {
        void downloadExternalItemToChat(t, e.currentTarget);
      });
      return;
    }

    if (info.kind === 'playlist' && Array.isArray(info.tracks)) {
      const count = info.tracks.length;
      card.innerHTML = `
        <div class="tg-inspect-head">
          <small>ПЛЕЙЛИСТ · ${esc(info.platform?.label || '')}</small>
          <b>${esc(info.title)}</b>
          <span>Найдено треков: ${count}</span>
        </div>
        <div class="tg-inspect-actions">
          <button type="button" class="tg-primary-btn compact" id="tgDlPl10">⬇️ Скачать ${Math.min(10, count)} треков</button>
          ${count > 10 ? `<button type="button" class="tg-secondary-btn" id="tgDlPlAll">⬇️ Всё (${Math.min(25, count)})</button>` : ''}
          <button type="button" class="tg-secondary-btn" id="tgSavePlBot">📂 Сохранить плейлист</button>
        </div>`;
      const triggerBatch = async (limit) => {
        if (!tg?.initData) {
          showToast('Открой Mini App из чата @StevsMedia_bot');
          return;
        }
        const res = await apiFetch('/api/download-batch', {
          method: 'POST',
          body: JSON.stringify({ title: info.title, tracks: info.tracks.slice(0, limit) }),
        });
        showToast(res?.message || 'Скачиваю плейлист в чат!');
      };
      $('#tgDlPl10')?.addEventListener('click', () => void triggerBatch(10));
      $('#tgDlPlAll')?.addEventListener('click', () => void triggerBatch(25));
      $('#tgSavePlBot')?.addEventListener('click', async () => {
        const res = await apiFetch('/api/playlists', {
          method: 'POST',
          body: JSON.stringify({ name: info.title, tracks: info.tracks.slice(0, 60) }),
        });
        if (res?.ok) {
          showToast(`Плейлист «${info.title}» сохранён!`);
          void loadBotPlaylists();
        }
      });
    }
  }

  function syncSourceTabs() {
    $$('#tgSourceTabs [data-src]').forEach((b) => {
      b.classList.toggle('selected', b.dataset.src === activeSource);
    });
  }

  async function runDownloadSearch(query) {
    const cleanQ = String(query || '').trim();
    const statusEl = $('#tgSearchResultsStatus');
    const listEl = $('#tgDownloadResults');
    if (!listEl || !statusEl) return;

    if (!cleanQ) {
      statusEl.hidden = false;
      if (activeSource === 'sm') {
        statusEl.textContent = 'Популярные треки из каталога StevsMedia (мгновенная отправка MP3):';
        renderDownloadCatalogRows(catalog.slice(0, 15));
      } else {
        statusEl.textContent = 'Введи название трека/артиста сверху или выбери быстрый тег выше — найду и скачаю в MP3!';
        listEl.innerHTML = '';
      }
      return;
    }

    if (activeSource === 'sm') {
      const terms = cleanQ.toLowerCase().split(/\s+/).filter(Boolean);
      const hits = catalog.filter((t) => terms.every((term) => `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(term)));
      statusEl.hidden = false;
      statusEl.textContent = hits.length
        ? `Каталог StevsMedia: найдено ${hits.length}`
        : `В каталоге StevsMedia совпадений нет — переключись на 🔴 YouTube или 🟠 SoundCloud!`;
      renderDownloadCatalogRows(hits.slice(0, 25));
      return;
    }

    // Live YouTube / SoundCloud Search!
    if (apiOnline) {
      const seq = ++searchSeq;
      statusEl.hidden = false;
      statusEl.textContent = `🔍 Ищу «${cleanQ}» на ${activeSource === 'sc' ? 'SoundCloud' : 'YouTube / YT Music'}…`;
      listEl.innerHTML = '';
      try {
        const res = await apiFetch(`/api/search?q=${encodeURIComponent(cleanQ)}&source=${encodeURIComponent(activeSource)}`);
        if (seq !== searchSeq) return;
        if (res?.ok && Array.isArray(res.items)) {
          lastExternalItems = res.items;
          statusEl.textContent = res.items.length
            ? `${activeSource === 'sc' ? '🟠 SoundCloud' : '🔴 YouTube / YT Music'}: найдено ${res.items.length} — жми ⬇️ MP3`
            : 'Ничего не найдено — попробуй другой запрос или источник.';
          renderDownloadExternalRows(res.items);
          return;
        }
      } catch {}
    }

    // Deep-link fallback when API tunnel is offline
    const prefix = activeSource === 'sc' ? 'sc_' : 's_';
    statusEl.hidden = false;
    statusEl.textContent = `Поиск «${cleanQ}» готов в чате @${BOT_USERNAME}:`;
    listEl.innerHTML = `
      <div class="tg-empty">
        <button type="button" class="tg-primary-btn compact" id="tgFallbackSearchBtn">
          🔍 Показать результаты «${esc(cleanQ)}» в чате
        </button>
      </div>`;
    $('#tgFallbackSearchBtn')?.addEventListener('click', () => {
      openBotDeepLink(`${prefix}${toBase64Url(cleanQ.slice(0, 44))}`);
    });
  }

  function renderDownloadExternalRows(items) {
    const listEl = $('#tgDownloadResults');
    if (!listEl) return;
    if (!items.length) {
      listEl.innerHTML = '<div class="tg-empty">По этому запросу ничего не нашлось.</div>';
      return;
    }
    listEl.innerHTML = items
      .map(
        (it, idx) => `
      <div class="tg-track-row">
        <div class="tg-track-main">
          <span class="tg-track-cover" style="${it.thumb ? `background-image:url('${esc(it.thumb)}')` : ''}">${it.thumb ? '' : '♫'}</span>
          <span class="tg-track-meta">
            <b>${esc(it.title)}</b>
            <small>${esc(it.artist)}${it.duration ? ` · ${fmtDur(it.duration)}` : ''}</small>
          </span>
        </div>
        <div class="tg-row-actions">
          <button type="button" class="tg-dl-pill-btn" data-ext-idx="${idx}">⬇️ MP3</button>
        </div>
      </div>`
      )
      .join('');

    listEl.querySelectorAll('[data-ext-idx]').forEach((btn) => {
      btn.onclick = () => {
        const it = lastExternalItems[Number(btn.dataset.extIdx)];
        if (it) void downloadExternalItemToChat(it, btn);
      };
    });
  }

  function renderDownloadCatalogRows(items) {
    const listEl = $('#tgDownloadResults');
    if (!listEl) return;
    const favSet = new Set(localState.favorites);
    listEl.innerHTML = items
      .map((t) => {
        const playingThis = currentTrack?.id === t.id && !audio.paused;
        const isFav = favSet.has(t.id);
        return `
        <div class="tg-track-row ${playingThis ? 'is-playing' : ''}">
          <button type="button" class="tg-track-main" data-play-tid="${esc(t.id)}">
            <span class="tg-track-cover" style="${t.coverUrl ? `background-image:url('${esc(t.coverUrl)}')` : ''}">${t.coverUrl ? '' : '♫'}</span>
            <span class="tg-track-meta">
              <b>${esc(t.title)}</b>
              <small>${esc(t.artist)} · ${fmtDur(t.duration)}</small>
            </span>
          </button>
          <div class="tg-row-actions">
            <button type="button" class="tg-dl-pill-btn" data-send-tid="${esc(t.id)}">⬇️ MP3</button>
            <button type="button" class="tg-icon-btn fav ${isFav ? 'saved' : ''}" data-fav-tid="${esc(t.id)}">${isFav ? '♥' : '♡'}</button>
          </div>
        </div>`;
      })
      .join('');
    wireCatalogButtons(listEl);
  }

  function wireCatalogButtons(container) {
    container.querySelectorAll('[data-play-tid]').forEach((btn) => {
      btn.onclick = () => {
        const tr = catalog.find((x) => x.id === btn.dataset.playTid);
        if (tr) playTrack(tr);
      };
    });
    container.querySelectorAll('[data-send-tid]').forEach((btn) => {
      btn.onclick = () => {
        const tr = catalog.find((x) => x.id === btn.dataset.sendTid);
        if (tr) void sendCatalogTrackToChat(tr, btn);
      };
    });
    container.querySelectorAll('[data-fav-tid]').forEach((btn) => {
      btn.onclick = () => toggleFavorite(btn.dataset.favTid);
    });
  }

  // -------------------------------------------------------------------------
  // Audio Preview Player
  // -------------------------------------------------------------------------
  function playTrack(track) {
    if (!track?.audioUrl) return;
    haptic('light');
    if (currentTrack?.id === track.id) {
      if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
      syncMiniPlayer();
      renderCatalogTab();
      return;
    }
    currentTrack = track;
    audio.src = track.audioUrl;
    audio.play().catch(() => showToast('Нажми Play ещё раз для запуска'));
    syncMiniPlayer();
    renderCatalogTab();
  }

  function syncMiniPlayer() {
    const dock = $('#tgMiniPlayer');
    if (!dock) return;
    if (!currentTrack) {
      dock.hidden = true;
      return;
    }
    dock.hidden = false;
    $('#tgMiniTitle').textContent = currentTrack.title;
    $('#tgMiniArtist').textContent = currentTrack.artist;
    $('#tgMiniCover').style.backgroundImage = currentTrack.coverUrl ? `url('${currentTrack.coverUrl}')` : 'none';
    $('#tgMiniPlayBtn').textContent = audio.paused ? '▶' : '❚❚';
  }

  audio.addEventListener('play', syncMiniPlayer);
  audio.addEventListener('pause', syncMiniPlayer);
  audio.addEventListener('timeupdate', () => {
    const pct = audio.duration > 0 ? Math.min(100, (audio.currentTime / audio.duration) * 100) : 0;
    const fill = $('#tgMiniProgressFill');
    if (fill) fill.style.width = `${pct}%`;
  });

  function toggleFavorite(trackId) {
    haptic('light');
    const idx = localState.favorites.indexOf(trackId);
    if (idx >= 0) {
      localState.favorites.splice(idx, 1);
      showToast('Удалено из любимых');
    } else {
      localState.favorites.unshift(trackId);
      showToast('Добавлено в любимые ❤️');
    }
    saveLocalState();
    void pushCloudIfSignedIn();
    renderCatalogTab();
    if (activeSource === 'sm') void runDownloadSearch($('#tgOmniInput')?.value || '');
    renderPlaylistsTab();
  }

  // -------------------------------------------------------------------------
  // Tab 2: Playlists (Synced with Bot + StevsMedia Cloud)
  // -------------------------------------------------------------------------
  async function loadBotPlaylists() {
    if (!apiOnline || !tg?.initData) return;
    try {
      const res = await apiFetch('/api/playlists');
      if (res?.ok && Array.isArray(res.playlists)) {
        botPlaylists = res.playlists;
        renderPlaylistsTab();
      }
    } catch {}
  }

  function renderPlaylistsTab() {
    const root = $('#tgPlaylistsRoot');
    if (!root) return;
    const cards = [];

    for (const pl of botPlaylists) {
      const count = Array.isArray(pl.tracks) ? pl.tracks.length : 0;
      cards.push(`
        <article class="tg-pl-card">
          <div class="tg-pl-top">
            <div>
              <b>📂 ${esc(pl.name)}</b>
              <div><small>${count} треков · Telegram-плейлист</small></div>
            </div>
          </div>
          <div class="tg-pl-actions">
            ${count ? `<button type="button" class="tg-small-pill" data-botpl-send="${esc(pl.id)}">⬇️ Скачать всё в чат</button>` : ''}
            <button type="button" class="tg-small-pill" data-botpl-del="${esc(pl.id)}">🗑 Удалить</button>
          </div>
        </article>`);
    }

    cards.push(`
      <article class="tg-pl-card">
        <div class="tg-pl-top">
          <div>
            <b>❤️ Любимые треки</b>
            <div><small>${localState.favorites.length} треков${cloudSession?.email ? ` · ${esc(cloudSession.email)}` : ''}</small></div>
          </div>
          <button type="button" class="tg-small-pill" data-open-favs="1">Открыть</button>
        </div>
      </article>`);

    for (const pl of localState.playlists) {
      const count = Array.isArray(pl.trackIds) ? pl.trackIds.length : 0;
      cards.push(`
        <article class="tg-pl-card">
          <div class="tg-pl-top">
            <div>
              <b>🎵 ${esc(pl.name)}</b>
              <div><small>${count} треков · StevsMedia</small></div>
            </div>
          </div>
          <div class="tg-pl-actions">
            <button type="button" class="tg-small-pill" data-pl-play="${esc(pl.id)}">▶ Слушать</button>
            <button type="button" class="tg-small-pill" data-pl-bot="1">📂 Открыть в боте</button>
            <button type="button" class="tg-small-pill" data-pl-del="${esc(pl.id)}">🗑 Удалить</button>
          </div>
        </article>`);
    }

    root.innerHTML = cards.join('');

    root.querySelectorAll('[data-botpl-send]').forEach((btn) => {
      btn.onclick = async () => {
        const res = await apiFetch('/api/playlists/send', {
          method: 'POST',
          body: JSON.stringify({ playlistId: btn.dataset.botplSend }),
        });
        showToast(res?.message || 'Отправляю треки в чат!');
      };
    });
    root.querySelectorAll('[data-botpl-del]').forEach((btn) => {
      btn.onclick = async () => {
        await apiFetch(`/api/playlists?id=${encodeURIComponent(btn.dataset.botplDel)}`, { method: 'DELETE' });
        void loadBotPlaylists();
        showToast('Плейлист удалён');
      };
    });
    root.querySelector('[data-open-favs]')?.addEventListener('click', () => {
      activeCatFilter = 'favorites';
      syncCatChips();
      switchTab('stevsmedia');
      renderCatalogTab();
    });
    root.querySelectorAll('[data-pl-play]').forEach((btn) => {
      btn.onclick = () => {
        const pl = localState.playlists.find((p) => p.id === btn.dataset.plPlay);
        const first = catalog.find((t) => (pl?.trackIds || []).includes(t.id));
        if (first) playTrack(first);
        else showToast('Добавь треки в этот плейлист');
      };
    });
    root.querySelectorAll('[data-pl-bot]').forEach((btn) => {
      btn.onclick = () => openBotDeepLink('playlists');
    });
    root.querySelectorAll('[data-pl-del]').forEach((btn) => {
      btn.onclick = () => {
        localState.playlists = localState.playlists.filter((p) => p.id !== btn.dataset.plDel);
        saveLocalState();
        void pushCloudIfSignedIn();
        renderPlaylistsTab();
        showToast('Плейлист удалён');
      };
    });
  }

  // -------------------------------------------------------------------------
  // Tab 3: StevsMedia Catalog + Optional Cloud Sync (Discreet)
  // -------------------------------------------------------------------------
  function syncCatChips() {
    $$('#tgCatalogChips [data-cat-filter]').forEach((b) => {
      b.classList.toggle('selected', b.dataset.catFilter === activeCatFilter);
    });
  }

  function renderCatalogTab() {
    const box = $('#tgCatalogList');
    if (!box) return;
    const countEl = $('#tgCatalogCount');
    if (countEl) countEl.textContent = `${catalog.length} треков`;

    let list = catalog;
    if (activeCatFilter === 'QMIIR') list = list.filter((t) => t.artist.toLowerCase().includes('qmiir'));
    else if (activeCatFilter === 'BONES') list = list.filter((t) => t.artist.toLowerCase().includes('bones'));
    else if (activeCatFilter === 'radar') list = [...catalog].sort((a, b) => b.year - a.year || b.plays - a.plays).slice(0, 20);
    else if (activeCatFilter === 'favorites') {
      const favSet = new Set(localState.favorites);
      list = list.filter((t) => favSet.has(t.id));
    }

    const slice = list.slice(0, 45);
    if (!slice.length) {
      box.innerHTML = '<div class="tg-empty">Список пуст — поставь ❤️ на любой трек.</div>';
      return;
    }

    const favSet = new Set(localState.favorites);
    box.innerHTML = slice
      .map((t) => {
        const playingThis = currentTrack?.id === t.id && !audio.paused;
        const isFav = favSet.has(t.id);
        return `
        <div class="tg-track-row ${playingThis ? 'is-playing' : ''}">
          <button type="button" class="tg-track-main" data-play-tid="${esc(t.id)}">
            <span class="tg-track-cover" style="${t.coverUrl ? `background-image:url('${esc(t.coverUrl)}')` : ''}">${t.coverUrl ? '' : '♫'}</span>
            <span class="tg-track-meta">
              <b>${esc(t.title)}</b>
              <small>${esc(t.artist)} · ${fmtDur(t.duration)}</small>
            </span>
          </button>
          <div class="tg-row-actions">
            <button type="button" class="tg-dl-pill-btn" data-send-tid="${esc(t.id)}">⬇️ MP3</button>
            <button type="button" class="tg-icon-btn fav ${isFav ? 'saved' : ''}" data-fav-tid="${esc(t.id)}">${isFav ? '♥' : '♡'}</button>
          </div>
        </div>`;
      })
      .join('');
    wireCatalogButtons(box);
  }

  const CLOUD_SYNC_META_ID = '__stevsmedia_sync_meta_v1__';
  let remoteSyncMetaCache = null;

  async function pullCloudLibrary() {
    if (!cloudSession?.access_token || !cloudSession?.user_id || !SUPABASE_KEY) return;
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/user_library?select=favorites,playlists&user_id=eq.${encodeURIComponent(cloudSession.user_id)}`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${cloudSession.access_token}`,
          },
        }
      );
      if (!res.ok) return;
      const rows = await res.json();
      const remote = rows?.[0];
      if (remote) {
        const rawRemotePl = Array.isArray(remote.playlists) ? remote.playlists : [];
        const meta = rawRemotePl.find((p) => p && (p.id === CLOUD_SYNC_META_ID || p.kind === '__sync_meta__')) || null;
        if (meta) remoteSyncMetaCache = meta;
        const realRemotePl = rawRemotePl.filter((p) => p && p.id !== CLOUD_SYNC_META_ID && p.kind !== '__sync_meta__');
        localState.favorites = [...new Set([...localState.favorites, ...(remote.favorites || [])])];
        const map = new Map();
        [...localState.playlists.filter((p) => p && p.id !== CLOUD_SYNC_META_ID), ...realRemotePl].forEach((p) => {
          if (p && p.id) map.set(p.id, p);
        });
        localState.playlists = [...map.values()];
        saveLocalState();
        renderCatalogTab();
        renderPlaylistsTab();
        renderAccountCard();
      }
    } catch {}
  }

  async function pushCloudIfSignedIn() {
    if (!cloudSession?.access_token || !cloudSession?.user_id || !SUPABASE_KEY) return;
    try {
      const cleanPl = localState.playlists.filter((p) => p && p.id !== CLOUD_SYNC_META_ID && p.kind !== '__sync_meta__');
      const payloadPl = remoteSyncMetaCache ? [...cleanPl, remoteSyncMetaCache] : cleanPl;
      await fetch(`${SUPABASE_URL}/rest/v1/user_library?on_conflict=user_id`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${cloudSession.access_token}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          user_id: cloudSession.user_id,
          favorites: localState.favorites,
          playlists: payloadPl,
          updated_at: new Date().toISOString(),
        }),
      });
    } catch {}
  }

  function renderAccountCard() {
    const card = $('#tgAccountCard');
    if (!card) return;

    if (cloudSession?.email) {
      card.innerHTML = `
        <h3>☁️ Синхронизация StevsMedia</h3>
        <p><b>${esc(cloudSession.email)}</b> · Любимых: ${localState.favorites.length} · Плейлистов: ${localState.playlists.length}</p>
        <div class="tg-pl-actions">
          <button type="button" class="tg-primary-btn compact" id="tgSyncNowBtn">🔄 Обновить</button>
          <button type="button" class="tg-secondary-btn" id="tgSignOutBtn">Выйти</button>
        </div>`;
      $('#tgSyncNowBtn')?.addEventListener('click', async () => {
        await pullCloudLibrary();
        await pushCloudIfSignedIn();
        showToast('Синхронизировано! ✅');
      });
      $('#tgSignOutBtn')?.addEventListener('click', () => {
        cloudSession = null;
        saveCloudAuth(null);
        renderAccountCard();
        showToast('Выход выполнен');
      });
      return;
    }

    if (pendingOtpEmail) {
      card.innerHTML = `
        <h3>✉️ Код отправлен на ${esc(pendingOtpEmail)}</h3>
        <form id="tgOtpVerifyForm" class="tg-dl-form">
          <input id="tgOtpCodeInput" class="tg-auth-input" type="text" inputmode="numeric" maxlength="8" placeholder="6 цифр из письма" required>
          <button type="submit" class="tg-primary-btn compact">Подтвердить</button>
          <button type="button" class="tg-secondary-btn" id="tgOtpBackBtn">Назад</button>
        </form>`;
      $('#tgOtpBackBtn')?.addEventListener('click', () => {
        pendingOtpEmail = '';
        renderAccountCard();
      });
      $('#tgOtpVerifyForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = ($('#tgOtpCodeInput')?.value || '').trim();
        for (const type of ['email', 'magiclink', 'signup']) {
          const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
            method: 'POST',
            headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: pendingOtpEmail, token: code, type }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.access_token && data.user?.id) {
            cloudSession = {
              email: data.user.email || pendingOtpEmail,
              user_id: data.user.id,
              access_token: data.access_token,
              refresh_token: data.refresh_token || '',
            };
            pendingOtpEmail = '';
            saveCloudAuth(cloudSession);
            await pullCloudLibrary();
            showToast('Синхронизация подключена! ✅');
            renderAccountCard();
            return;
          }
        }
        showToast('Неверный или устаревший код');
      });
      return;
    }

    card.innerHTML = `
      <h3>☁️ Синхронизация с ПК и сайтом (по желанию)</h3>
      <p>Подключи свой Gmail, чтобы плейлисты и лайки совпадали на всех устройствах StevsMedia.</p>
      <form id="tgEmailLoginForm" class="tg-dl-form">
        <input id="tgEmailInput" class="tg-auth-input" type="email" placeholder="example@gmail.com" required>
        <button type="submit" class="tg-secondary-btn">Получить код на Gmail</button>
      </form>`;

    $('#tgEmailLoginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = ($('#tgEmailInput')?.value || '').trim().toLowerCase();
      if (!email) return;
      const res = await fetch(`${SUPABASE_URL}/auth/v1/otp`, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, create_user: true }),
      });
      if (!res.ok) {
        showToast('Не удалось отправить код.');
        return;
      }
      pendingOtpEmail = email;
      showToast(`Код отправлен на ${email}`);
      renderAccountCard();
    });
  }

  // -------------------------------------------------------------------------
  // Navigation & Event Wiring
  // -------------------------------------------------------------------------
  function switchTab(tab) {
    const valid = ['download', 'playlists', 'stevsmedia'].includes(tab) ? tab : 'download';
    activeTab = valid;
    $$('.tg-view').forEach((v) => v.classList.toggle('active', v.id === `view-${valid}`));
    $$('.tg-tab').forEach((b) => b.classList.toggle('selected', b.dataset.tab === valid));
    haptic('light');
  }

  $$('.tg-tab').forEach((btn) => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  async function pasteClipboardTo(targetInput, autoSubmit = false) {
    try {
      const txt = (await navigator.clipboard.readText()).trim();
      if (!txt) {
        showToast('Буфер обмена пуст');
        return;
      }
      targetInput.value = txt;
      if (/^https?:\/\//i.test(txt)) {
        $('#tgUrlInput').value = txt;
        switchTab('download');
        if (autoSubmit) void handleLinkSubmit(txt);
      } else {
        $('#tgOmniInput').value = txt;
        $('#tgOmniClear').hidden = false;
        switchTab('download');
        void runDownloadSearch(txt);
      }
    } catch {
      showToast('Нажми на поле и выбери «Вставить»');
      targetInput.focus();
    }
  }

  $('#tgPasteBtn')?.addEventListener('click', () => void pasteClipboardTo($('#tgUrlInput'), true));
  $('#tgUrlPasteBtn')?.addEventListener('click', () => void pasteClipboardTo($('#tgUrlInput'), false));

  $('#tgOmniInput')?.addEventListener('input', (e) => {
    const val = e.currentTarget.value.trim();
    $('#tgOmniClear').hidden = !val;
    if (/^https?:\/\//i.test(val)) {
      $('#tgUrlInput').value = val;
      if (activeTab !== 'download') switchTab('download');
    } else if (activeSource === 'sm' && activeTab === 'download') {
      void runDownloadSearch(val);
    }
  });

  $('#tgOmniForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = ($('#tgOmniInput')?.value || '').trim();
    if (!val) return;
    switchTab('download');
    if (/^https?:\/\//i.test(val)) {
      $('#tgUrlInput').value = val;
      void handleLinkSubmit(val);
    } else {
      void runDownloadSearch(val);
    }
  });

  $('#tgOmniClear')?.addEventListener('click', () => {
    $('#tgOmniInput').value = '';
    $('#tgOmniClear').hidden = true;
    void runDownloadSearch('');
    $('#tgOmniInput').focus();
  });

  $('#tgUrlForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    void handleLinkSubmit($('#tgUrlInput')?.value);
  });

  $$('#tgSourceTabs [data-src]').forEach((btn) => {
    btn.onclick = () => {
      activeSource = btn.dataset.src;
      syncSourceTabs();
      void runDownloadSearch($('#tgOmniInput')?.value || '');
    };
  });

  $$('#tgQuickQueries [data-quick-q]').forEach((btn) => {
    btn.onclick = () => {
      const q = btn.dataset.quickQ || '';
      const src = btn.dataset.quickSrc || 'yt';
      $('#tgOmniInput').value = q;
      $('#tgOmniClear').hidden = false;
      activeSource = src;
      syncSourceTabs();
      void runDownloadSearch(q);
    };
  });

  $$('#tgCatalogChips [data-cat-filter]').forEach((btn) => {
    btn.onclick = () => {
      activeCatFilter = btn.dataset.catFilter;
      syncCatChips();
      renderCatalogTab();
    };
  });

  $('#tgNewPlaylistBtn')?.addEventListener('click', () => {
    const form = $('#tgCreatePlaylistForm');
    if (form) {
      form.hidden = !form.hidden;
      if (!form.hidden) $('#tgNewPlaylistName')?.focus();
    }
  });

  $('#tgCreatePlaylistForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = ($('#tgNewPlaylistName')?.value || '').trim();
    if (!name) return;
    if (apiOnline && tg?.initData) {
      const res = await apiFetch('/api/playlists', { method: 'POST', body: JSON.stringify({ name }) });
      if (res?.ok) {
        $('#tgNewPlaylistName').value = '';
        $('#tgCreatePlaylistForm').hidden = true;
        await loadBotPlaylists();
        showToast(`Плейлист «${name}» создан!`);
        return;
      }
    }
    localState.playlists.unshift({ id: `tg-${Date.now().toString(36)}`, name, trackIds: [] });
    saveLocalState();
    void pushCloudIfSignedIn();
    $('#tgNewPlaylistName').value = '';
    $('#tgCreatePlaylistForm').hidden = true;
    renderPlaylistsTab();
    showToast(`Плейлист «${name}» создан!`);
  });

  $('#tgMiniPlayBtn')?.addEventListener('click', () => {
    if (!currentTrack) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  });
  $('#tgMiniSendChat')?.addEventListener('click', () => {
    if (currentTrack) void sendCatalogTrackToChat(currentTrack);
  });

  // Boot
  syncSourceTabs();
  syncCatChips();
  switchTab(INITIAL_TAB);
  renderCatalogTab();
  renderPlaylistsTab();
  renderAccountCard();

  void checkApiHealth().then(() => {
    if (INITIAL_QUERY) {
      $('#tgOmniInput').value = INITIAL_QUERY;
      $('#tgOmniClear').hidden = false;
      void runDownloadSearch(INITIAL_QUERY);
    } else {
      void runDownloadSearch('');
    }
  });

  if (cloudSession) void pullCloudLibrary();
})();
