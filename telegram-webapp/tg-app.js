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
  const INITIAL_TAB = params.get('tab') || 'search';

  const SUPABASE_URL = window.STEVSMEDIA_CONFIG?.supabaseUrl || 'https://jscitftgeeghztswzbfg.supabase.co';
  const SUPABASE_KEY = window.STEVSMEDIA_CONFIG?.supabaseAnonKey || '';

  const STORAGE_KEY = 'stevsmedia-tg-webapp-v1';
  const AUTH_KEY = 'stevsmedia-tg-auth-v1';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  function esc(s = '') {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtDur(sec) {
    const n = Math.max(0, Math.round(Number(sec) || 0));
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
    toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  // Resolve asset paths relative to /StevsMedia/tg/ -> ../assets/...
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
  let activeTab = 'search';
  let activeChip = 'all';
  let currentTrack = null;
  let pendingOtpEmail = '';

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
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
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

  async function sendCatalogTrackToChat(track) {
    haptic('medium');
    if (API_BASE && tg?.initData) {
      try {
        const res = await apiFetch('/api/send-catalog', {
          method: 'POST',
          body: JSON.stringify({ id: track.id }),
        });
        if (res?.ok) {
          showToast(res.message || `«${track.title}» отправлен в чат!`);
          return;
        }
      } catch {}
    }
    showToast(`Отправляю «${track.title}» в чат @${BOT_USERNAME}…`);
    openBotDeepLink(`dl_${track.id}`);
  }

  async function triggerExternalSearch(query, source = 'yt') {
    const cleanQ = String(query || '').trim();
    if (!cleanQ) return;
    haptic('medium');

    if (API_BASE) {
      showToast(`Ищу «${cleanQ}» в ${source === 'sc' ? 'SoundCloud' : 'YouTube'}…`);
      try {
        const res = await apiFetch(`/api/search?q=${encodeURIComponent(cleanQ)}&source=${encodeURIComponent(source)}`);
        if (res?.ok && Array.isArray(res.items)) {
          renderLiveExternalResults(res.items);
          switchTab('download');
          return;
        }
      } catch {}
    }

    // Fallback: triggers bot search immediately in Telegram chat via deep link!
    const prefix = source === 'sc' ? 'sc_' : 's_';
    const b64 = toBase64Url(cleanQ.slice(0, 44));
    showToast(`Открываю поиск в @${BOT_USERNAME}…`);
    openBotDeepLink(`${prefix}${b64}`);
  }

  async function submitDownloadUrl(rawUrl) {
    const clean = String(rawUrl || '').trim();
    if (!/^https?:\/\//i.test(clean)) {
      showToast('Вставь полную ссылку с https://');
      return;
    }
    haptic('medium');

    if (API_BASE && tg?.initData) {
      try {
        const res = await apiFetch('/api/download-url', {
          method: 'POST',
          body: JSON.stringify({ url: clean }),
        });
        if (res?.ok) {
          showToast(res.message || 'Скачиваю MP3 прямо в твой чат!');
          return;
        }
      } catch {}
    }

    try {
      await navigator.clipboard.writeText(clean);
      showToast('Ссылка скопирована — вставь её в чат @StevsMedia_bot и MP3 сразу придёт!');
    } catch {
      showToast('Отправь эту ссылку прямо в чат @StevsMedia_bot для скачивания MP3!');
    }
    if (tg?.close) {
      setTimeout(() => tg.close(), 1100);
    }
  }

  function renderLiveExternalResults(items) {
    const head = $('#tgLiveExternalHead');
    const list = $('#tgLiveExternalList');
    if (!head || !list) return;
    head.hidden = items.length === 0;
    list.innerHTML = items
      .map(
        (it) => `
      <div class="tg-track-row">
        <div class="tg-track-main">
          <div class="tg-track-cover" style="${it.thumb ? `background-image:url('${esc(it.thumb)}')` : ''}">${it.thumb ? '' : '♫'}</div>
          <div class="tg-track-meta">
            <b>${esc(it.title)}</b>
            <small>${esc(it.artist)}${it.duration ? ` · ${fmtDur(it.duration)}` : ''}</small>
          </div>
        </div>
        <div class="tg-row-actions">
          <button type="button" class="tg-icon-btn" data-dl-ext-url="${esc(it.url)}" title="Скачать MP3 в чат">⬇️</button>
        </div>
      </div>`
      )
      .join('');

    list.querySelectorAll('[data-dl-ext-url]').forEach((btn) => {
      btn.onclick = () => submitDownloadUrl(btn.dataset.dlExtUrl);
    });
  }

  function playTrack(track) {
    if (!track?.audioUrl) return;
    haptic('light');
    if (currentTrack?.id === track.id) {
      if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
      syncMiniPlayer();
      renderSearchList();
      return;
    }
    currentTrack = track;
    audio.src = track.audioUrl;
    audio.play().catch(() => showToast('Нажми Play ещё раз для запуска звука'));
    syncMiniPlayer();
    renderSearchList();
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
    renderSearchList();
    renderPlaylistsTab();
  }

  function getFilteredCatalog() {
    const q = ($('#tgSearchInput')?.value || '').trim().toLowerCase();
    let list = catalog;
    if (activeChip === 'QMIIR') {
      list = list.filter((t) => t.artist.toLowerCase().includes('qmiir'));
    } else if (activeChip === 'BONES') {
      list = list.filter((t) => t.artist.toLowerCase().includes('bones'));
    } else if (activeChip === 'radar') {
      list = [...catalog].sort((a, b) => b.year - a.year || b.plays - a.plays).slice(0, 20);
    } else if (activeChip === 'favorites') {
      const favSet = new Set(localState.favorites);
      list = list.filter((t) => favSet.has(t.id));
    }
    if (q) {
      const terms = q.split(/\s+/).filter(Boolean);
      list = list.filter((t) => {
        const hay = `${t.title} ${t.artist} ${t.album}`.toLowerCase();
        return terms.every((term) => hay.includes(term));
      });
    }
    return list.slice(0, 60);
  }

  function renderSearchList() {
    const rawQ = ($('#tgSearchInput')?.value || '').trim();
    const clearBtn = $('#tgSearchClear');
    if (clearBtn) clearBtn.hidden = !rawQ;

    const extCard = $('#tgExternalSearchCard');
    if (extCard) {
      extCard.hidden = !rawQ || /^https?:\/\//i.test(rawQ);
      const lbl = $('#tgExtQueryLabel');
      if (lbl) lbl.textContent = rawQ;
    }

    const box = $('#tgSearchList');
    if (!box) return;
    const list = getFilteredCatalog();

    if (!list.length) {
      box.innerHTML = `<div class="tg-empty">В каталоге StevsMedia совпадений нет — нажми «🔴 YouTube» или «🟠 SoundCloud» выше, чтобы скачать любой трек в чат!</div>`;
      return;
    }

    const favSet = new Set(localState.favorites);
    box.innerHTML = list
      .map((t) => {
        const playingThis = currentTrack?.id === t.id && !audio.paused;
        const isFav = favSet.has(t.id);
        return `
          <div class="tg-track-row ${playingThis ? 'is-playing' : ''}" data-tid="${esc(t.id)}">
            <button type="button" class="tg-track-main" data-play-tid="${esc(t.id)}">
              <span class="tg-track-cover" style="${t.coverUrl ? `background-image:url('${esc(t.coverUrl)}')` : ''}">${t.coverUrl ? '' : '♫'}</span>
              <span class="tg-track-meta">
                <b>${esc(t.title)}</b>
                <small>${esc(t.artist)} · ${fmtDur(t.duration)}</small>
              </span>
            </button>
            <div class="tg-row-actions">
              <button type="button" class="tg-icon-btn" data-send-tid="${esc(t.id)}" title="Скачать MP3 в Telegram-чат" aria-label="Отправить в чат">⬇️</button>
              <button type="button" class="tg-icon-btn fav ${isFav ? 'saved' : ''}" data-fav-tid="${esc(t.id)}" title="Любимые" aria-label="В любимые">${isFav ? '♥' : '♡'}</button>
            </div>
          </div>`;
      })
      .join('');

    box.querySelectorAll('[data-play-tid]').forEach((btn) => {
      btn.onclick = () => {
        const tr = catalog.find((x) => x.id === btn.dataset.playTid);
        if (tr) playTrack(tr);
      };
    });
    box.querySelectorAll('[data-send-tid]').forEach((btn) => {
      btn.onclick = () => {
        const tr = catalog.find((x) => x.id === btn.dataset.sendTid);
        if (tr) void sendCatalogTrackToChat(tr);
      };
    });
    box.querySelectorAll('[data-fav-tid]').forEach((btn) => {
      btn.onclick = () => toggleFavorite(btn.dataset.favTid);
    });
  }

  function renderPlaylistsTab() {
    const root = $('#tgPlaylistsRoot');
    if (!root) return;
    const cards = [];

    cards.push(`
      <article class="tg-pl-card">
        <div class="tg-pl-top">
          <div>
            <b>❤️ Любимые треки</b>
            <div><small>${localState.favorites.length} треков${cloudSession?.email ? ` · синхронизировано с ${esc(cloudSession.email)}` : ''}</small></div>
          </div>
          <button type="button" class="tg-small-pill" data-open-favs="1">Открыть</button>
        </div>
      </article>`);

    cards.push(`
      <article class="tg-pl-card">
        <div class="tg-pl-top">
          <div>
            <b>⚡ Радар новинок</b>
            <div><small>20 треков · обновляется каждую среду</small></div>
          </div>
          <button type="button" class="tg-small-pill" data-open-radar="1">Слушать</button>
        </div>
      </article>`);

    for (const pl of localState.playlists) {
      const count = Array.isArray(pl.trackIds) ? pl.trackIds.length : 0;
      cards.push(`
        <article class="tg-pl-card">
          <div class="tg-pl-top">
            <div>
              <b>📂 ${esc(pl.name)}</b>
              <div><small>${count} треков · Плейлист StevsMedia</small></div>
            </div>
          </div>
          <div class="tg-pl-actions">
            <button type="button" class="tg-small-pill" data-pl-play="${esc(pl.id)}">▶ Слушать</button>
            <button type="button" class="tg-small-pill" data-pl-bot="1">⬇️ В Telegram-бот</button>
            <button type="button" class="tg-small-pill" data-pl-del="${esc(pl.id)}">🗑 Удалить</button>
          </div>
        </article>`);
    }

    root.innerHTML = cards.join('');

    root.querySelector('[data-open-favs]')?.addEventListener('click', () => {
      activeChip = 'favorites';
      syncChips();
      switchTab('search');
      renderSearchList();
    });
    root.querySelector('[data-open-radar]')?.addEventListener('click', () => {
      activeChip = 'radar';
      syncChips();
      switchTab('search');
      renderSearchList();
    });
    root.querySelectorAll('[data-pl-play]').forEach((btn) => {
      btn.onclick = () => {
        const pl = localState.playlists.find((p) => p.id === btn.dataset.plPlay);
        const first = catalog.find((t) => (pl?.trackIds || []).includes(t.id));
        if (first) playTrack(first);
        else showToast('Добавь треки в этот плейлист или открой его в боте');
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

  // Supabase Gmail Auth & Cloud Sync (same backend as Mac/Windows/Web/Mobile!)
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
        localState.favorites = [...new Set([...localState.favorites, ...(remote.favorites || [])])];
        const map = new Map();
        [...localState.playlists, ...(remote.playlists || [])].forEach((p) => {
          if (p && p.id) map.set(p.id, p);
        });
        localState.playlists = [...map.values()];
        saveLocalState();
        renderSearchList();
        renderPlaylistsTab();
        renderAccountTab();
      }
    } catch {}
  }

  async function pushCloudIfSignedIn() {
    if (!cloudSession?.access_token || !cloudSession?.user_id || !SUPABASE_KEY) return;
    try {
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
          playlists: localState.playlists,
          updated_at: new Date().toISOString(),
        }),
      });
    } catch {}
  }

  function renderAccountTab() {
    const card = $('#tgAccountCard');
    if (!card) return;
    const tgName = tg?.initDataUnsafe?.user?.first_name || 'Слушатель';

    if (cloudSession?.email) {
      card.innerHTML = `
        <h3>☁️ Аккаунт StevsMedia подключён</h3>
        <p><b>${esc(cloudSession.email)}</b> · Любимых: ${localState.favorites.length} · Плейлистов: ${localState.playlists.length}</p>
        <p>Твоя медиатека синхронизируется с MacBook, Windows, сайтом и мобильным приложением.</p>
        <div class="tg-pl-actions">
          <button type="button" class="tg-primary-btn compact" id="tgSyncNowBtn">🔄 Синхронизировать</button>
          <button type="button" class="tg-secondary-btn" id="tgSignOutBtn">Выйти</button>
        </div>`;
      $('#tgSyncNowBtn')?.addEventListener('click', async () => {
        await pullCloudLibrary();
        await pushCloudIfSignedIn();
        showToast('Медиатека синхронизирована! ✅');
      });
      $('#tgSignOutBtn')?.addEventListener('click', () => {
        cloudSession = null;
        saveCloudAuth(null);
        renderAccountTab();
        showToast('Ты вышел из аккаунта');
      });
      return;
    }

    if (pendingOtpEmail) {
      card.innerHTML = `
        <h3>✉️ Введи 6-значный код</h3>
        <p>Мы отправили код на <b>${esc(pendingOtpEmail)}</b>.</p>
        <form id="tgOtpVerifyForm" class="tg-dl-form">
          <input id="tgOtpCodeInput" class="tg-auth-input" type="text" inputmode="numeric" maxlength="8" placeholder="123456" required>
          <button type="submit" class="tg-primary-btn">Подтвердить вход</button>
          <button type="button" class="tg-secondary-btn" id="tgOtpBackBtn">Изменить e-mail</button>
        </form>`;
      $('#tgOtpBackBtn')?.addEventListener('click', () => {
        pendingOtpEmail = '';
        renderAccountTab();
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
            showToast('Добро пожаловать в StevsMedia! ✅');
            renderAccountTab();
            return;
          }
        }
        showToast('Неверный или просроченный код');
      });
      return;
    }

    card.innerHTML = `
      <h3>🔐 Войти в StevsMedia, ${esc(tgName)}</h3>
      <p>Войди через свой <b>Gmail</b>, чтобы твои плейлисты и «Любимые треки» синхронизировались между Telegram, сайтом, ПК и телефоном.</p>
      <form id="tgEmailLoginForm" class="tg-dl-form">
        <input id="tgEmailInput" class="tg-auth-input" type="email" placeholder="example@gmail.com" required>
        <button type="submit" class="tg-primary-btn">Получить код на Gmail</button>
      </form>
      <button type="button" class="tg-secondary-btn" id="tgGoogleRedirectBtn">Войти через Google в браузере →</button>`;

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
        showToast('Не удалось отправить код. Проверь e-mail.');
        return;
      }
      pendingOtpEmail = email;
      showToast(`Код отправлен на ${email}`);
      renderAccountTab();
    });

    $('#tgGoogleRedirectBtn')?.addEventListener('click', () => {
      const target = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(window.location.href.split('#')[0])}`;
      if (tg?.openLink) tg.openLink(target);
      else window.open(target, '_blank', 'noopener,noreferrer');
    });
  }

  function syncChips() {
    $$('[data-chip-filter]').forEach((b) => b.classList.toggle('selected', b.dataset.chipFilter === activeChip));
  }

  function switchTab(tab) {
    const valid = ['search', 'download', 'playlists', 'account'].includes(tab) ? tab : 'search';
    activeTab = valid;
    $$('.tg-view').forEach((v) => v.classList.toggle('active', v.id === `view-${valid}`));
    $$('.tg-tab').forEach((b) => b.classList.toggle('selected', b.dataset.tab === valid));
    haptic('light');
  }

  // Event bindings
  $$('.tg-tab').forEach((btn) => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });
  $('#tgHeaderPlaylistsBtn')?.addEventListener('click', () => switchTab('playlists'));
  $('#tgOpenWrappedBanner')?.addEventListener('click', () => switchTab('account'));
  $('#tgOpenWrappedChat')?.addEventListener('click', () => openBotDeepLink('wrapped'));

  $$('[data-chip-filter]').forEach((btn) => {
    btn.onclick = () => {
      activeChip = btn.dataset.chipFilter;
      syncChips();
      renderSearchList();
    };
  });

  $('#tgSearchInput')?.addEventListener('input', (e) => {
    const val = e.currentTarget.value.trim();
    if (/^https?:\/\//i.test(val)) {
      $('#tgUrlInput').value = val;
      switchTab('download');
    } else {
      if (activeTab !== 'search') switchTab('search');
      renderSearchList();
    }
  });
  $('#tgSearchClear')?.addEventListener('click', () => {
    $('#tgSearchInput').value = '';
    renderSearchList();
    $('#tgSearchInput').focus();
  });

  $('#tgSearchYoutubeBtn')?.addEventListener('click', () => triggerExternalSearch($('#tgSearchInput')?.value, 'yt'));
  $('#tgSearchSoundcloudBtn')?.addEventListener('click', () => triggerExternalSearch($('#tgSearchInput')?.value, 'sc'));

  $('#tgDownloadForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    void submitDownloadUrl($('#tgUrlInput')?.value);
  });

  $$('[data-ext-query]').forEach((btn) => {
    btn.onclick = () => triggerExternalSearch(btn.dataset.extQuery, btn.dataset.extSrc || 'yt');
  });

  $('#tgNewPlaylistBtn')?.addEventListener('click', () => {
    const form = $('#tgCreatePlaylistForm');
    if (form) {
      form.hidden = !form.hidden;
      if (!form.hidden) $('#tgNewPlaylistName')?.focus();
    }
  });

  $('#tgCreatePlaylistForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = ($('#tgNewPlaylistName')?.value || '').trim();
    if (!name) return;
    localState.playlists.unshift({
      id: `tg-${Date.now().toString(36)}`,
      name,
      trackIds: [],
    });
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

  // Parse OAuth hash tokens if returning from Google login
  if (window.location.hash.includes('access_token=')) {
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const access_token = hashParams.get('access_token');
    const refresh_token = hashParams.get('refresh_token') || '';
    if (access_token && SUPABASE_KEY) {
      fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${access_token}` },
      })
        .then((r) => r.json())
        .then((u) => {
          if (u?.id) {
            cloudSession = { email: u.email || 'Google Account', user_id: u.id, access_token, refresh_token };
            saveCloudAuth(cloudSession);
            history.replaceState(null, '', window.location.pathname + window.location.search);
            void pullCloudLibrary();
            renderAccountTab();
            showToast('Вход через Google выполнен! ✅');
          }
        })
        .catch(() => {});
    }
  }

  // Initial render
  if (INITIAL_QUERY) {
    $('#tgSearchInput').value = INITIAL_QUERY;
  }
  if (INITIAL_TAB === 'wrapped') switchTab('account');
  else switchTab(INITIAL_TAB);

  renderSearchList();
  renderPlaylistsTab();
  renderAccountTab();
  if (cloudSession) void pullCloudLibrary();
})();
