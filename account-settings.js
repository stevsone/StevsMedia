/* ============================================================================
 * StevsMedia — Auth (2-Column QR + Login), Profile Page & Full Settings Suite
 * ============================================================================ */
(() => {
  'use strict';

  const PROFILE_KEY = 'stevsmedia-user-profile-v1';
  const PREFS_KEY = 'stevsmedia-app-prefs-v1';
  const ACCOUNTS_DB_KEY = 'stevsmedia-accounts-db-v1';
  const FRIENDS_KEY = 'stevsmedia-friends-v1';
  const OAUTH_CFG_KEY = 'stevsmedia-google-oauth-v1';
  const MONTHS_RU = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];
  const GOOGLE_G_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M12 5.04c1.62 0 3.07.56 4.21 1.64l3.15-3.15C17.45 1.73 14.97.7 12 .7 7.42.7 3.46 3.33 1.54 7.16l3.68 2.86C6.1 7.18 8.81 5.04 12 5.04z"/><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-1.99 3.72-4.93 3.72-8.69z"/><path fill="#FBBC05" d="M5.22 14.02A6.98 6.98 0 0 1 4.86 12c0-.7.13-1.38.36-2.02L1.54 7.12A11.3 11.3 0 0 0 .3 12c0 1.82.44 3.54 1.24 5.08l3.68-3.06z"/><path fill="#34A853" d="M12 23.3c3.24 0 5.95-1.07 7.93-2.9l-3.7-2.87c-1.07.72-2.44 1.15-4.23 1.15-3.19 0-5.9-2.14-6.78-5.04l-3.68 3.06C3.46 20.67 7.42 23.3 12 23.3z"/></svg>`;
  const APPLE_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M16.37 1.97c0 1.14-.42 2.22-1.14 3.04-.75.85-1.96 1.51-3.15 1.42-.14-1.1.4-2.26 1.1-3.02.77-.84 2.04-1.46 3.19-1.44zm3.56 15.17c-.53 1.17-.78 1.69-1.47 2.72-.96 1.44-2.31 3.24-3.98 3.25-1.49.02-1.88-.96-3.9-.95-2.02.01-2.45.97-3.94.95-1.67-.01-2.95-1.63-3.91-3.07-2.68-4.08-2.96-8.87-1.31-11.41 1.18-1.81 3.04-2.87 4.79-2.87 1.78 0 2.9.98 4.37.98 1.43 0 2.3-.98 4.36-.98 1.56 0 3.21.85 4.38 2.31-3.85 2.11-3.23 7.62.61 9.07z"/></svg>`;
  const EQ_FREQS = [60, 150, 400, 1000, 2400, 15000];
  const EQ_LABELS = ['60Hz', '150Hz', '400Hz', '1KHz', '2.4KHz', '15KHz'];
  const EQ_PRESETS = {
    flat: { label: 'Нейтральный режим', gains: [0, 0, 0, 0, 0, 0] },
    phonk: { label: 'Bass Boost (Phonk / Drift)', gains: [8, 6, 1, -1, 2, 4] },
    night: { label: 'Ночной драйв', gains: [5, 3, -1, 1, 3, 5] },
    club: { label: 'Клубный бас', gains: [7, 5, 2, 0, 3, 2] },
    vocal: { label: 'Вокал и чистота', gains: [-2, 0, 3, 5, 4, 1] },
    electronic: { label: 'Электроника', gains: [6, 4, 0, 2, 4, 6] }
  };

  const ACCENT_PRESETS = [
    { hex: '#e11d48', name: 'Рубиновый неон' },
    { hex: '#8b5cf6', name: 'Ультрафиолет' },
    { hex: '#38bdf8', name: 'Ледяной синий' },
    { hex: '#10b981', name: 'Изумруд' },
    { hex: '#f59e0b', name: 'Янтарь' },
    { hex: '#f97316', name: 'Закат' },
    { hex: '#e4e6eb', name: 'Платина' }
  ];

  const DEFAULT_PROFILE = {
    signedIn: false,
    name: '',
    email: '',
    provider: '',
    gender: '',
    birthDate: { day: '', month: '', year: '' },
    marketingOptIn: false,
    personalizationOptIn: true,
    bio: 'Midnight Drift & Phonk',
    avatar: '',
    avatarFrame: 'neon',
    bannerPreset: 'accent',
    bannerImage: ''
  };

  const AVATAR_PRESETS = [
    { id: 'sm-obsidian', label: 'SM Chrome', url: './assets/avatars/sm-obsidian.svg' },
    { id: 'neon-eclipse', label: 'Eclipse', url: './assets/avatars/neon-eclipse.svg' },
    { id: 'cyber-pulse', label: 'Pulse', url: './assets/avatars/cyber-pulse.svg' }
  ];

  const AVATAR_FRAMES = [
    { id: 'neon', label: 'Неон акцента' },
    { id: 'cyber', label: 'Кибер-кольцо' },
    { id: 'chrome', label: 'Платина' },
    { id: 'violet', label: 'Ультрафиолет' },
    { id: 'sunset', label: 'Закат' },
    { id: 'none', label: 'Без рамки' }
  ];

  const BANNER_PRESETS = [
    { id: 'accent', label: 'Неон-сияние', url: '' },
    { id: 'avatar', label: 'Из аватара', url: '' },
    { id: 'obsidian', label: 'Обсидиан', url: '' }
  ];

  const DEFAULT_PREFS = {
    language: 'ru',
    explicit: true,
    autoplaySimilar: true,
    streamQuality: 'auto',
    downloadQuality: 'high',
    autoQuality: true,
    compactLibrary: false,
    showNowPlayingOnPlay: true,
    trackNotifications: false,
    uiScale: 100,
    privateSession: false,
    profileShowRecent: true,
    profileShowFollowing: true,
    profileShowPlaylists: true,
    profileShowRecapStories: true,
    normalizeVolume: true,
    volumeLevel: 'normal',
    monoAudio: false,
    eqEnabled: false,
    eqPreset: 'flat',
    eqGains: [0, 0, 0, 0, 0, 0]
  };

  function loadJson(key, fallback) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || 'null');
      return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed } : { ...fallback };
    } catch {
      return { ...fallback };
    }
  }

  let userProfile = loadJson(PROFILE_KEY, DEFAULT_PROFILE);
  // Migrate legacy auto-signed-in demo placeholder into clean Spotify-style guest state
  if (userProfile.email === 'stevsone@stevsmedia.app' && !localStorage.getItem('stevsmedia-auth-session')) {
    userProfile = { ...DEFAULT_PROFILE };
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(userProfile)); } catch {}
  }
  let appPrefs = loadJson(PREFS_KEY, DEFAULT_PREFS);
  let accountsDb = (() => {
    try {
      const arr = JSON.parse(localStorage.getItem(ACCOUNTS_DB_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  })();
  let friendsList = (() => {
    try {
      const arr = JSON.parse(localStorage.getItem(FRIENDS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  })();
  let googleOAuthCfg = loadJson(OAUTH_CFG_KEY, { clientId: '', clientSecret: '' });
  if (!Array.isArray(appPrefs.eqGains) || appPrefs.eqGains.length !== 6) {
    appPrefs.eqGains = [0, 0, 0, 0, 0, 0];
  }
  window.stevsPrefs = appPrefs;

  function safeImageUrl(raw) {
    const str = String(raw || '').trim();
    if (!str || /["'()\\<>\r\n]/.test(str)) return '';
    if (/^\.\/[a-zA-Z0-9._/@ -]+$/.test(str)) return str;
    if (/^blob:/i.test(str)) return str;
    if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(str)) return str;
    try {
      const u = new URL(str);
      if (u.protocol === 'https:') return u.href;
    } catch {}
    return '';
  }

  function getGoogleOAuthConfig() {
    const cfg = window.STEVSMEDIA_CONFIG || {};
    return {
      clientId: (googleOAuthCfg.clientId || cfg.googleClientId || '').trim()
    };
  }

  function persistAuthDiskStore() {
    if (window.stevsmediaDesktop?.writeAuthStore) {
      window.stevsmediaDesktop.writeAuthStore({
        userProfile,
        accountsDb,
        friendsList,
        googleOAuthCfg
      }).catch(() => {});
    }
  }

  function saveAccountsDb() {
    try { localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(accountsDb)); } catch {}
    persistAuthDiskStore();
  }

  function saveFriendsList() {
    try { localStorage.setItem(FRIENDS_KEY, JSON.stringify(friendsList)); } catch {}
    persistAuthDiskStore();
  }

  function saveGoogleOAuthCfg(clientId) {
    googleOAuthCfg = { clientId: String(clientId || '').trim() };
    try { localStorage.setItem(OAUTH_CFG_KEY, JSON.stringify(googleOAuthCfg)); } catch {}
    persistAuthDiskStore();
  }

  async function hashPassword(str, existingSaltHex = null) {
    if (!crypto?.subtle) {
      throw new Error('Требуется защищённый контекст (HTTPS/Desktop) для хэширования пароля.');
    }
    const salt = existingSaltHex
      ? new Uint8Array(existingSaltHex.match(/.{2}/g).map(h => parseInt(h, 16)))
      : crypto.getRandomValues(new Uint8Array(16));
    const saltHex = [...salt].map(b => b.toString(16).padStart(2, '0')).join('');
    const keyMat = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(String(str || '')),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
      keyMat,
      256
    );
    const hashHex = [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
    return `pbkdf2:${saltHex}:${hashHex}`;
  }

  function timingSafeEqualStr(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    if (sa.length !== sb.length) return false;
    let diff = 0;
    for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    return diff === 0;
  }

  async function verifyPasswordHash(password, storedHash) {
    const stored = String(storedHash || '');
    if (!stored || stored.startsWith('plain:')) return false;
    if (stored.startsWith('pbkdf2:')) {
      const parts = stored.split(':');
      if (parts.length !== 3) return false;
      const derived = await hashPassword(password, parts[1]);
      return timingSafeEqualStr(derived, stored);
    }
    // Legacy SHA-256 fallback verification
    if (!crypto?.subtle) return false;
    const data = new TextEncoder().encode(`sm_v2:${String(password || '')}`);
    const buf = await crypto.subtle.digest('SHA-256', data);
    const legacyHex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    return timingSafeEqualStr(legacyHex, stored);
  }

  function findAccountByEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    return accountsDb.find(a => String(a.email || '').toLowerCase() === clean) || null;
  }

  function upsertAccountRecord(record) {
    const clean = String(record.email || '').trim().toLowerCase();
    if (!clean) return;
    const idx = accountsDb.findIndex(a => String(a.email || '').toLowerCase() === clean);
    const merged = {
      ...(idx >= 0 ? accountsDb[idx] : {}),
      ...record,
      email: clean,
      lastLoginAt: new Date().toISOString(),
      createdAt: (idx >= 0 && accountsDb[idx].createdAt) || record.createdAt || new Date().toISOString()
    };
    if (idx >= 0) accountsDb[idx] = merged;
    else accountsDb.unshift(merged);
    saveAccountsDb();
    return merged;
  }

  function saveProfile() {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(userProfile)); } catch {}
    if (userProfile.signedIn && userProfile.email) {
      upsertAccountRecord({
        email: userProfile.email,
        name: userProfile.name,
        bio: userProfile.bio,
        avatar: userProfile.avatar,
        provider: userProfile.provider || 'email',
        gender: userProfile.gender || '',
        birthDate: userProfile.birthDate || { day: '', month: '', year: '' },
        marketingOptIn: Boolean(userProfile.marketingOptIn),
        personalizationOptIn: userProfile.personalizationOptIn !== false
      });
    } else {
      persistAuthDiskStore();
    }
    syncProfileAvatarUI();
    syncGuestAuthUI();
  }

  function isStevsAuthenticated() {
    if (window.stevsCloudAuth?.getUser?.()?.id) return true;
    try {
      const raw = JSON.parse(localStorage.getItem('stevsmedia-auth-session') || 'null');
      if (raw?.access_token && raw?.user?.id) return true;
    } catch {}
    return Boolean(userProfile.signedIn && userProfile.email && userProfile.email !== 'stevsone@stevsmedia.app');
  }
  window.isStevsAuthenticated = isStevsAuthenticated;

  function syncGuestAuthUI() {
    const authed = isStevsAuthenticated();
    document.body.classList.toggle('auth-guest', !authed);
    const guestHdr = $('#guestHeaderActions');
    const profBtn = $('#profileButton');
    const previewBar = $('#guestPreviewBar');
    if (guestHdr) guestHdr.hidden = authed;
    if (profBtn) profBtn.hidden = !authed;
    if (previewBar) previewBar.hidden = authed;
    if (!authed) {
      window.stevsPlayerApi?.pauseLocal?.();
      const strip = $('#connectActiveStrip');
      if (strip) strip.hidden = true;
    }
    window.stevsRefreshGuestViews?.();
  }
  window.syncGuestAuthUI = syncGuestAuthUI;

  function openAuthGate(context = {}) {
    const dlg = $('#authGateDialog');
    if (!dlg) {
      openAuthModal('signup');
      return;
    }
    const track = context.track || null;
    const artistProfCover = context.artist ? window.STEVSMEDIA_ARTIST_PROFILES?.[context.artist]?.avatar : '';
    const rawCover = track?.cover || artistProfCover || './assets/weekly-discoveries-cover.jpg';
    const coverUrl = safeImageUrl(rawCover) || './assets/weekly-discoveries-cover.jpg';
    const bgEl = $('#authGateBg');
    const covEl = $('#authGateCover');
    const titleEl = $('#authGateTitle');
    const subEl = $('#authGateSub');

    if (bgEl) bgEl.style.backgroundImage = `url('${coverUrl}')`;
    if (covEl) covEl.style.backgroundImage = `url('${coverUrl}')`;

    if (titleEl) {
      if (track?.title) titleEl.textContent = `Начни слушать «${track.title}» бесплатно`;
      else if (context.action === 'connect') titleEl.textContent = 'Единый аккаунт для всех устройств';
      else if (context.action === 'favorite' || context.action === 'follow') titleEl.textContent = 'Сохраняй любимую музыку в свой аккаунт';
      else titleEl.textContent = 'Начни слушать с бесплатным аккаунтом StevsMedia';
    }
    if (subEl) {
      if (context.action === 'connect') {
        subEl.textContent = 'Войди через Google или Gmail на iPhone, Android, сайте и MacBook — управляй паузой и переключай звук с одной секунды.';
      } else if (track?.artist) {
        subEl.textContent = `Войди через Google или Gmail, чтобы слушать ${track.artist} без ограничений и переключать звук между телефоном и компьютером.`;
      } else {
        subEl.textContent = 'Войди через Google или Gmail бесплатно, чтобы слушать все треки BONES, сохранять плейлисты и синхронизировать устройства.';
      }
    }
    if (!dlg.open) dlg.showModal();
  }
  window.openAuthGate = openAuthGate;

  function requireStevsAuth(context = {}) {
    if (isStevsAuthenticated()) return true;
    window.stevsPlayerApi?.pauseLocal?.();
    openAuthGate(context);
    return false;
  }
  window.requireStevsAuth = requireStevsAuth;

  // Hydrate persistent Electron userData store at boot so accounts survive restarts & cache clears
  (async function hydrateFromElectronStore() {
    if (!window.stevsmediaDesktop?.readAuthStore) return;
    try {
      const disk = await window.stevsmediaDesktop.readAuthStore();
      if (!disk || typeof disk !== 'object') {
        persistAuthDiskStore();
        return;
      }
      if (Array.isArray(disk.accountsDb) && disk.accountsDb.length) {
        const seen = new Set(accountsDb.map(a => String(a.email || '').toLowerCase()));
        disk.accountsDb.forEach(acc => {
          const k = String(acc?.email || '').toLowerCase();
          if (k && !seen.has(k)) { accountsDb.push(acc); seen.add(k); }
        });
        try { localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(accountsDb)); } catch {}
      }
      if (Array.isArray(disk.friendsList) && disk.friendsList.length && !friendsList.length) {
        friendsList = disk.friendsList;
        try { localStorage.setItem(FRIENDS_KEY, JSON.stringify(friendsList)); } catch {}
      }
      if (disk.googleOAuthCfg?.clientId && !googleOAuthCfg.clientId) {
        googleOAuthCfg = disk.googleOAuthCfg;
        try { localStorage.setItem(OAUTH_CFG_KEY, JSON.stringify(googleOAuthCfg)); } catch {}
      }
      if (disk.userProfile && typeof disk.userProfile === 'object') {
        const localSaved = localStorage.getItem(PROFILE_KEY);
        const isLegacyDemo = disk.userProfile.email === 'stevsone@stevsmedia.app' && !localStorage.getItem('stevsmedia-auth-session');
        if (!localSaved && !isLegacyDemo && disk.userProfile.signedIn) {
          userProfile = { ...DEFAULT_PROFILE, ...disk.userProfile };
          try { localStorage.setItem(PROFILE_KEY, JSON.stringify(userProfile)); } catch {}
          syncProfileAvatarUI();
          syncGuestAuthUI();
        }
      }
    } catch {}
  })();

  function savePrefs() {
    window.stevsPrefs = appPrefs;
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(appPrefs)); } catch {}
    applyRuntimePrefs();
  }

  /* -------------------------------------------------------------------------
   * 1. RUNTIME AUDIO, ZOOM, EQ & PRIVACY APPLICATION
   * ------------------------------------------------------------------------- */
  function applyUiScale(scale) {
    const pct = Math.max(70, Math.min(130, Math.round(Number(scale) || 100)));
    appPrefs.uiScale = pct;
    document.documentElement.style.zoom = pct === 100 ? '' : `${pct}%`;
  }

  function applyAudioGraphPrefs() {
    const graph = window.stevsAudioGraph;
    if (!graph) return;
    if (Array.isArray(graph.eqFilters)) {
      graph.eqFilters.forEach((filter, idx) => {
        const gainDb = appPrefs.eqEnabled ? Math.max(-12, Math.min(12, Number(appPrefs.eqGains[idx]) || 0)) : 0;
        try {
          filter.gain.setTargetAtTime(gainDb, graph.ctx.currentTime, 0.025);
        } catch {
          filter.gain.value = gainDb;
        }
      });
    }
    if (graph.masterGain) {
      const levelMult = appPrefs.normalizeVolume
        ? ({ quiet: 0.78, normal: 1.0, loud: 1.18 }[appPrefs.volumeLevel] || 1.0)
        : 1.0;
      try {
        graph.masterGain.gain.setTargetAtTime(levelMult, graph.ctx.currentTime, 0.03);
      } catch {
        graph.masterGain.gain.value = levelMult;
      }
      try {
        graph.masterGain.channelCountMode = appPrefs.monoAudio ? 'explicit' : 'max';
        graph.masterGain.channelCount = appPrefs.monoAudio ? 1 : 2;
      } catch {}
    }
  }

  function applyRuntimePrefs() {
    applyUiScale(appPrefs.uiScale);
    applyAudioGraphPrefs();
    const badge = $('#pmPrivateBadge');
    if (badge) {
      badge.textContent = appPrefs.privateSession ? 'Вкл' : 'Выкл';
      badge.classList.toggle('active', Boolean(appPrefs.privateSession));
    }
    if (typeof libraryView !== 'undefined' && appPrefs.compactLibrary && libraryView === 'list') {
      libraryView = 'compact';
      if (typeof renderPlaylistNav === 'function') renderPlaylistNav();
    }
  }

  window.addEventListener('stevsmedia:audio-graph-ready', applyAudioGraphPrefs);

  window.addEventListener('stevsmedia:track-changed', e => {
    const track = e.detail?.track;
    if (!track) return;
    if (appPrefs.showNowPlayingOnPlay && $('#nowPlayingPanel')?.classList.contains('collapsed')) {
      if (typeof setNowPanelCollapsed === 'function') setNowPanelCollapsed(false);
    }
    if (appPrefs.trackNotifications && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(track.title, {
          body: track.artist || 'StevsMedia',
          silent: true
        });
      } catch {}
    }
  });

  // Cmd +/- zoom shortcuts
  document.addEventListener('keydown', e => {
    if (!(e.metaKey || e.ctrlKey)) return;
    if (e.key === '=' || e.key === '+') {
      e.preventDefault();
      appPrefs.uiScale = Math.min(130, (appPrefs.uiScale || 100) + 10);
      savePrefs();
      if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
      toast(`Масштаб: ${appPrefs.uiScale}%`);
    } else if (e.key === '-') {
      e.preventDefault();
      appPrefs.uiScale = Math.max(70, (appPrefs.uiScale || 100) - 10);
      savePrefs();
      if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
      toast(`Масштаб: ${appPrefs.uiScale}%`);
    } else if (e.key === '0') {
      e.preventDefault();
      appPrefs.uiScale = 100;
      savePrefs();
      if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
      toast('Масштаб сброшен: 100%');
    }
  });

  /* -------------------------------------------------------------------------
   * 2. TOP-RIGHT AVATAR & PROFILE DROPDOWN MENU (Spotify Photo 5)
   * ------------------------------------------------------------------------- */
  function getDisplayName() {
    if (userProfile.signedIn && userProfile.name && userProfile.name.trim()) {
      return userProfile.name.trim();
    }
    if (typeof cloudUser !== 'undefined' && cloudUser) {
      return cloudUser.user_metadata?.username || cloudUser.user_metadata?.display_name || cloudUser.user_metadata?.full_name || cloudUser.email?.split('@')[0] || 'StevsMedia';
    }
    return userProfile.signedIn ? 'StevsMedia' : 'Гость';
  }

  function syncProfileAvatarUI() {
    const btn = $('#profileButton');
    if (btn) {
      const name = getDisplayName();
      const safeAvatar = safeImageUrl(userProfile.avatar);
      if (userProfile.signedIn && safeAvatar) {
        btn.innerHTML = `<img src="${esc(safeAvatar)}" alt="${esc(name)}" class="avatar-img">`;
        btn.classList.add('has-photo');
      } else {
        btn.textContent = (name.slice(0, 1) || 'S').toUpperCase();
        btn.classList.remove('has-photo');
      }
      btn.title = `${name} — профиль и настройки`;
    }
    const signBtn = $('#pmSignAction');
    if (signBtn) {
      const isSigned = userProfile.signedIn || Boolean(typeof cloudUser !== 'undefined' && cloudUser);
      signBtn.innerHTML = `<span>${isSigned ? 'Выйти' : 'Войти в аккаунт'}</span>`;
      signBtn.classList.toggle('profile-menu-danger', isSigned);
    }
    const title = $('#personalizedTitle');
    if (title) {
      if (!isStevsAuthenticated()) {
        title.textContent = 'Популярные треки';
      } else {
        const name = userProfile.signedIn ? getDisplayName() : '';
        title.textContent = name ? `Только для тебя, ${name}` : 'Только для тебя';
      }
    }
  }

  function closeProfileMenu() {
    const menu = $('#profileMenu');
    const btn = $('#profileButton');
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  const profileBtn = $('#profileButton');
  const profileMenu = $('#profileMenu');
  if (profileBtn && profileMenu) {
    profileBtn.onclick = e => {
      e.stopPropagation();
      const willOpen = profileMenu.hidden;
      profileMenu.hidden = !willOpen;
      profileBtn.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) {
        const rect = profileBtn.getBoundingClientRect();
        profileMenu.style.position = 'fixed';
        profileMenu.style.top = `${Math.round(rect.bottom + 8)}px`;
        profileMenu.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;
        profileMenu.style.left = 'auto';
      }
    };
    profileMenu.addEventListener('click', e => {
      const btn = e.target.closest('[data-profile-action]');
      if (!btn) return;
      const action = btn.dataset.profileAction;
      closeProfileMenu();
      if (action === 'account') {
        openAuthModal('signin');
      } else if (action === 'profile') {
        setPage('profile');
      } else if (action === 'private') {
        appPrefs.privateSession = !appPrefs.privateSession;
        savePrefs();
        toast(appPrefs.privateSession ? 'Приватный режим включён' : 'Приватный режим выключен');
      } else if (action === 'settings') {
        setPage('settings');
      } else if (action === 'updates') {
        setPage('settings');
        setTimeout(() => window.stevsTriggerUpdateCheck?.(), 140);
      } else if (action === 'signout') {
        if (userProfile.signedIn || (typeof cloudUser !== 'undefined' && cloudUser)) {
          window.stevsPlayerApi?.pauseLocal?.();
          if (typeof storeCloudSession === 'function') storeCloudSession(null);
          try {
            localStorage.removeItem('stevsmedia-linked-tg-v1');
            localStorage.removeItem('stevsmedia-linked-tg-owner-v1');
            localStorage.removeItem('stevsmedia-telegram-downloads-v1');
            localStorage.removeItem('stevsmedia-telegram-saved-v1');
          } catch {}
          userProfile.signedIn = false;
          saveProfile();
          window.stevsMergeTelegramDownloads?.([], null);
          if ($('#page-profile')?.classList.contains('active')) renderProfilePage();
          toast('Ты вышел из аккаунта');
          openAuthModal('signin');
        } else {
          openAuthModal('signin');
        }
      }
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('#profileMenu') && !e.target.closest('#profileButton')) closeProfileMenu();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeProfileMenu();
    });
  }

  /* -------------------------------------------------------------------------
   * 3. SPOTIFY-STYLE MULTI-STEP REGISTRATION, GOOGLE OAUTH & QR AUTH (Photos 2-4)
   * ------------------------------------------------------------------------- */
  let authTab = 'signin';       // 'signin' | 'signup'
  let authStep = 0;             // 0 = entry, 'email-otp' = Gmail OTP/Link, 'google-connect' = Google picker/connect, 1 = Шаг 1 из 2, 2 = Шаг 2 из 2
  let authStatusMsg = '';
  let authBusy = false;
  let otpEmail = '';
  let otpSent = false;
  let draftSignup = {
    provider: 'email',
    email: '',
    password: '',
    name: '',
    avatar: '',
    googleId: '',
    gender: '',
    birthDay: '',
    birthMonth: '',
    birthYear: '',
    marketingOptIn: false,
    personalizationOptIn: true
  };

  function getAuthRedirectUrl() {
    if (typeof location !== 'undefined' && /^https?:/i.test(location.protocol)) {
      return `${location.origin}${location.pathname}`;
    }
    return 'https://stevsone.github.io/StevsMedia/';
  }

  function applySupabaseCloudUser(u, opts = {}) {
    const { silent = false } = opts || {};
    if (!u || !u.email) return;
    const meta = u.user_metadata || {};
    const authProvider = String(u.app_metadata?.provider || '').toLowerCase();
    const provider = authProvider === 'google' || authProvider === 'apple' ? authProvider : 'email';
    const existing = findAccountByEmail(u.email);
    const saved = upsertAccountRecord({
      ...(existing || {}),
      id: existing?.id || u.id || `acc_${Date.now().toString(36)}`,
      email: u.email.toLowerCase(),
      provider,
      name: existing?.name || meta.full_name || meta.name || meta.username || u.email.split('@')[0],
      avatar: existing?.avatar || meta.avatar_url || meta.picture || '',
      bio: existing?.bio || 'Midnight Drift & Phonk'
    });
    userProfile = {
      ...DEFAULT_PROFILE,
      ...userProfile,
      signedIn: true,
      email: saved.email,
      name: saved.name,
      provider: saved.provider,
      avatar: saved.avatar || '',
      bio: saved.bio || userProfile.bio || 'Midnight Drift & Phonk',
      gender: saved.gender || '',
      birthDate: saved.birthDate || { day: '', month: '', year: '' },
      marketingOptIn: Boolean(saved.marketingOptIn),
      personalizationOptIn: saved.personalizationOptIn !== false
    };
    saveProfile();
    $('#profileDialog')?.close();
    if ($('#page-profile')?.classList.contains('active')) renderProfilePage();
    if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
    if (!silent) {
      toast(`Добро пожаловать, ${userProfile.name}!`);
      void notifyLoginSecurityAlert(opts.method || (saved.provider === 'google' ? 'Google' : saved.provider === 'apple' ? 'Apple' : 'Код на почту'));
    }
  }
  window.applySupabaseCloudUser = applySupabaseCloudUser;

  async function notifyLoginSecurityAlert(method = 'Код на почту') {
    try {
      const sess = window.stevsCloudAuth?.getSession?.();
      if (!sess?.access_token) return;
      const apiBase = (await discoverReachableBotApiBase()) || resolveBotApiBase();
      if (!apiBase) return;
      const devLabel = window.stevsmediaDesktop
        ? (window.stevsmediaDesktop.platform === 'win32' ? 'Windows · StevsMedia' : 'macOS · StevsMedia')
        : /iPhone|iPad|Android/i.test(navigator.userAgent || '')
          ? 'Мобильный браузер · StevsMedia'
          : 'Веб-плеер · StevsMedia';
      let tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
      await fetch(`${apiBase}/api/auth/login-alert`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sess.access_token}`,
        },
        body: JSON.stringify({
          deviceLabel: devLabel,
          method,
          timezone: tz,
          location: tz || 'Автоопределение',
        }),
      }).catch(() => {});
    } catch {}
  }

  function resetDraftSignup(overrides = {}) {
    draftSignup = {
      provider: 'email',
      email: '',
      password: '',
      name: '',
      avatar: '',
      googleId: '',
      gender: '',
      birthDay: '',
      birthMonth: '',
      birthYear: '',
      marketingOptIn: false,
      personalizationOptIn: true,
      ...overrides
    };
  }

  function applySignedInAccount(acc) {
    userProfile = {
      ...DEFAULT_PROFILE,
      ...userProfile,
      signedIn: true,
      email: acc.email,
      name: acc.name || acc.email.split('@')[0],
      provider: acc.provider || 'email',
      avatar: acc.avatar ?? userProfile.avatar ?? '',
      bio: acc.bio || userProfile.bio || 'Midnight Drift & Phonk',
      gender: acc.gender || '',
      birthDate: acc.birthDate || { day: '', month: '', year: '' },
      marketingOptIn: Boolean(acc.marketingOptIn),
      personalizationOptIn: acc.personalizationOptIn !== false
    };
    saveProfile();
    $('#profileDialog')?.close();
    if ($('#page-profile')?.classList.contains('active')) renderProfilePage();
    if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
    toast(`С возвращением, ${userProfile.name}!`);
  }

  const TOTP_STORAGE_KEY = 'stevsmedia-totp-2fa-v1';
  let pendingTotpAccount = null;
  let activeQrSession = null;
  let qrPollTimer = null;

  function resolveBotApiBase() {
    try {
      const saved = localStorage.getItem('stevsmedia-tg-api-url-v1') || '';
      if (saved && /^https?:\/\//i.test(saved)) return saved.replace(/\/+$/, '');
    } catch {}
    const isLocal = Boolean(window.stevsmediaDesktop) || /^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '');
    return isLocal ? 'http://127.0.0.1:4380' : '';
  }

  async function discoverReachableBotApiBase(forceRefresh = false) {
    const candidates = [];
    const saved = resolveBotApiBase();
    if (saved && !forceRefresh) candidates.push(saved);
    if (!candidates.includes('http://127.0.0.1:4380')) candidates.push('http://127.0.0.1:4380');
    const probeOne = async (base, timeoutMs = 1600) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(`${base}/api/health`, { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.ok) {
            if (data.apiUrl && /^https:\/\//i.test(data.apiUrl)) {
              try { localStorage.setItem('stevsmedia-tg-api-url-v1', data.apiUrl.replace(/\/+$/, '')); } catch {}
            }
            return base;
          }
        }
      } catch {
        clearTimeout(timer);
      }
      return '';
    };
    for (const base of candidates) {
      const hit = await probeOne(base, 1400);
      if (hit) return hit;
    }
    if (saved && /^https:\/\//i.test(saved)) {
      try { localStorage.removeItem('stevsmedia-tg-api-url-v1'); } catch {}
    }
    // Live auto-discovery via runtime-tunnel/live-api.json (works on Web, Desktop, iPhone & Android!)
    try {
      const discUrls = [
        { url: 'https://api.github.com/repos/stevsone/StevsMedia/contents/live-api.json?ref=runtime-tunnel', headers: { Accept: 'application/vnd.github.raw' } },
        { url: `https://raw.githubusercontent.com/stevsone/StevsMedia/runtime-tunnel/live-api.json?t=${Date.now()}`, headers: {} },
      ];
      const discovered = await Promise.any(
        discUrls.map(async (src) => {
          const c = new AbortController();
          const t = setTimeout(() => c.abort(), 3000);
          try {
            const r = await fetch(src.url, { headers: src.headers, cache: 'no-store', signal: c.signal });
            if (!r.ok) throw new Error('miss');
            const j = await r.json();
            const u = String(j?.apiUrl || '').trim().replace(/\/+$/, '');
            if (!/^https:\/\//i.test(u)) throw new Error('bad');
            return u;
          } finally { clearTimeout(t); }
        })
      );
      if (discovered) {
        const hit = await probeOne(discovered, 3000);
        if (hit) {
          try { localStorage.setItem('stevsmedia-tg-api-url-v1', hit); } catch {}
          return hit;
        }
      }
    } catch {}
    return '';
  }
  window.stevsDiscoverLiveApiBase = discoverReachableBotApiBase;
  window.stevsOpenSettingsSection = (secId) => {
    if (typeof setPage === 'function') setPage('settings');
    if (typeof renderSettingsPage === 'function') renderSettingsPage();
    setTimeout(() => {
      const el = document.getElementById(secId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 140);
  };

  function getTotpConfig() {
    try {
      const raw = JSON.parse(localStorage.getItem(TOTP_STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') return raw;
    } catch {}
    return { enabled: false, secret: '', email: '', backupCodes: [] };
  }

  function saveTotpConfig(cfg) {
    try { localStorage.setItem(TOTP_STORAGE_KEY, JSON.stringify(cfg)); } catch {}
  }

  function generateRecoveryCodes(count = 6) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const codes = [];
    for (let i = 0; i < count; i++) {
      const arr = new Uint8Array(8);
      crypto.getRandomValues(arr);
      const raw = [...arr].map(b => chars[b % chars.length]).join('');
      codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
    }
    return codes;
  }

  function stopQrLoginPolling() {
    if (qrPollTimer) { clearInterval(qrPollTimer); qrPollTimer = null; }
  }

  async function ensureLiveQrLoginSession() {
    const dlg = $('#profileDialog');
    if (activeQrSession && activeQrSession.expiresAt > Date.now() + 15000) return;
    stopQrLoginPolling();
    const apiBase = (await discoverReachableBotApiBase()) || resolveBotApiBase();
    if (!apiBase) {
      activeQrSession = {
        token: '',
        shortCode: 'OFFLINE',
        qrUrl: 'https://stevsone.github.io/StevsMedia/mobile/',
        expiresAt: Date.now() + 60000,
        statusText: 'Открой StevsMedia на телефоне или войди через Google / Gmail'
      };
      const st = $('#authQrStatus');
      const sc = $('#authQrShortCode');
      if (st) st.textContent = activeQrSession.statusText;
      if (sc) sc.textContent = 'MOBILE';
      return;
    }
    try {
      const devLabel = window.stevsmediaDesktop
        ? (window.stevsmediaDesktop.platform === 'win32' ? 'Windows · StevsMedia' : 'MacBook · StevsMedia')
        : 'Веб-плеер · StevsMedia';
      const res = await fetch(`${apiBase}/api/qr-login/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceLabel: devLabel })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.token) throw new Error(data.error || `HTTP ${res.status}`);
      activeQrSession = {
        token: data.token,
        shortCode: data.shortCode || '',
        qrUrl: data.qrUrl || '',
        expiresAt: Number(data.expiresAt) || (Date.now() + 180000),
        statusText: 'Ожидаю сканирования QR-кода (действует 3 мин)…'
      };
      const frame = $('#authLiveQrFrame');
      if (frame && typeof window.stevsGenerateQrSvg === 'function') {
        frame.innerHTML = `${window.stevsGenerateQrSvg(activeQrSession.qrUrl, 184)}<span class="auth-qr-center-badge" aria-hidden="true"><img src="./assets/sm-logo.svg" alt=""></span>`;
      }
      const sc = $('#authQrShortCode');
      if (sc) sc.textContent = activeQrSession.shortCode;
      const st = $('#authQrStatus');
      if (st) st.textContent = activeQrSession.statusText;

      qrPollTimer = setInterval(async () => {
        if (!dlg?.open || !activeQrSession?.token) { stopQrLoginPolling(); return; }
        try {
          const r = await fetch(`${apiBase}/api/qr-login/status?token=${encodeURIComponent(activeQrSession.token)}`);
          const j = await r.json().catch(() => ({}));
          if (j.status === 'approved' && j.session?.access_token) {
            stopQrLoginPolling();
            activeQrSession = null;
            window.stevsCloudAuth?.storeSession?.(j.session);
            applySupabaseCloudUser(j.session.user || { email: j.session.user?.email || '', user_metadata: {} });
            void window.stevsCloudAuth?.loadLibrary?.();
            toast('✅ Вход по QR-коду выполнен!');
          } else if (j.status === 'expired') {
            stopQrLoginPolling();
            activeQrSession = null;
            const statusEl = $('#authQrStatus');
            if (statusEl) statusEl.textContent = 'QR-код истёк — переоткрой окно для нового кода.';
          }
        } catch {}
      }, 2000);
    } catch {
      const st = $('#authQrStatus');
      if (st) st.textContent = 'Войди через Google, Gmail или открой мобильное приложение';
    }
  }

  function openTotpSetupModal() {
    const dlg = $('#profileDialog');
    const box = $('#accountContent');
    if (!dlg || !box) return;
    const legacyApp = $('#appearanceSettings');
    const legacyUpd = $('#appUpdatesPanel');
    if (legacyApp) legacyApp.hidden = true;
    if (legacyUpd) legacyUpd.hidden = true;
    const eyebrow = $('#profileDialogEyebrow');
    if (eyebrow) eyebrow.hidden = true;
    dlg.classList.remove('auth-modal-wide', 'auth-modal-wizard');

    const cur = getTotpConfig();
    const accountEmail = userProfile.email || window.stevsCloudAuth?.getUser?.()?.email || 'user@stevsmedia.app';

    if (cur.enabled && cur.secret) {
      box.innerHTML = `
        <div class="st-totp-modal-card">
          <p class="eyebrow">GOOGLE AUTHENTICATOR · 2FA</p>
          <h2 style="margin:0;">Двухфакторная защита включена</h2>
          <p class="auth-sub" style="margin:0;">Твой аккаунт защищён одноразовыми 6-значными кодами Google Authenticator (RFC 6238).</p>
          ${Array.isArray(cur.backupCodes) && cur.backupCodes.length ? `
            <div>
              <p class="auth-field-label" style="margin-bottom:8px;">Резервные коды восстановления (сохрани в надёжном месте):</p>
              <div class="st-totp-recovery-grid">${cur.backupCodes.map(c => `<code>${esc(c)}</code>`).join('')}</div>
            </div>` : ''}
          <form id="stTotpDisableForm" class="auth-form" style="margin-top:8px;">
            <label class="auth-field-label" for="stTotpDisableCode">Для отключения введи текущий 6-значный код:</label>
            <input id="stTotpDisableCode" type="text" inputmode="numeric" maxlength="10" placeholder="000000" required>
            <p class="auth-status-msg" id="stTotpModalMsg" hidden></p>
            <button type="submit" class="auth-ghost-btn">Отключить 2FA</button>
          </form>
        </div>`;
      box.querySelector('#stTotpDisableForm')?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const code = ($('#stTotpDisableCode')?.value || '').trim().toUpperCase();
        const msg = $('#stTotpModalMsg');
        const ok = (await window.stevsTotp?.verify?.(cur.secret, code)) || (cur.backupCodes || []).includes(code);
        if (!ok) {
          if (msg) { msg.textContent = 'Неверный код Google Authenticator.'; msg.hidden = false; }
          return;
        }
        saveTotpConfig({ enabled: false, secret: '', email: '', backupCodes: [] });
        dlg.close();
        toast('Google Authenticator (2FA) отключён');
        if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
      });
      if (!dlg.open) dlg.showModal();
      return;
    }

    const secret = window.stevsTotp?.generateSecret?.(20) || 'JBSWY3DPEHPK3PXP';
    const otpauthUri = `otpauth://totp/StevsMedia:${encodeURIComponent(accountEmail)}?secret=${secret}&issuer=StevsMedia&algorithm=SHA1&digits=6&period=30`;
    const qrHtml = typeof window.stevsGenerateQrSvg === 'function'
      ? window.stevsGenerateQrSvg(otpauthUri, 196)
      : '';

    box.innerHTML = `
      <div class="st-totp-modal-card">
        <p class="eyebrow">GOOGLE AUTHENTICATOR · НАСТРОЙКА 2FA</p>
        <h2 style="margin:0;">Подключить Google Authenticator</h2>
        <p class="auth-sub" style="margin:0;">1. Открой <b>Google Authenticator</b> (или Apple Пароли / Authy) и отсканируй этот QR-код:</p>
        <div class="st-totp-qr-wrap">${qrHtml}</div>
        <div class="st-totp-secret-box">
          <code>${esc(secret)}</code>
          <button type="button" class="settings-pill-btn" id="stCopyTotpSecret">Копировать</button>
        </div>
        <form id="stTotpVerifyForm" class="auth-form">
          <label class="auth-field-label" for="stTotpVerifyCode">2. Введи 6-значный код из приложения для подтверждения:</label>
          <input id="stTotpVerifyCode" type="text" inputmode="numeric" maxlength="6" placeholder="000000" style="text-align:center;letter-spacing:6px;font-size:18px;font-weight:800;" required>
          <p class="auth-status-msg" id="stTotpModalMsg" hidden></p>
          <button type="submit" class="auth-primary-btn">Включить защиту 2FA</button>
        </form>
      </div>`;

    box.querySelector('#stCopyTotpSecret')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(secret); toast('Ключ 2FA скопирован'); } catch {}
    });
    box.querySelector('#stTotpVerifyForm')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const code = ($('#stTotpVerifyCode')?.value || '').replace(/\s+/g, '');
      const msg = $('#stTotpModalMsg');
      const valid = await window.stevsTotp?.verify?.(secret, code);
      if (!valid) {
        if (msg) { msg.textContent = 'Код не совпал. Убедись, что время на телефоне синхронизировано, и введи свежие 6 цифр.'; msg.hidden = false; }
        return;
      }
      const backupCodes = generateRecoveryCodes(6);
      saveTotpConfig({ enabled: true, secret, email: accountEmail, backupCodes, enabledAt: Date.now() });
      toast('✅ Google Authenticator (2FA) включён!');
      if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
      openTotpSetupModal(); // Show saved recovery codes immediately!
    });
    if (!dlg.open) dlg.showModal();
  }

  function openAuthModal(mode = 'signin') {
    authTab = mode === 'signup' ? 'signup' : 'signin';
    authStep = 0;
    authStatusMsg = '';
    authBusy = false;
    activeQrSession = null;
    resetDraftSignup();
    const dlg = $('#profileDialog');
    if (!dlg) return;
    if ($('#authGateDialog')?.open) $('#authGateDialog').close();
    dlg.addEventListener('close', stopQrLoginPolling, { once: true });
    const legacyApp = $('#appearanceSettings');
    const legacyUpd = $('#appUpdatesPanel');
    if (legacyApp) legacyApp.hidden = true;
    if (legacyUpd) legacyUpd.hidden = true;
    const eyebrow = $('#profileDialogEyebrow');
    if (eyebrow) eyebrow.hidden = true;
    dlg.classList.add('auth-modal-wide');
    renderAuthModal();
    if (!dlg.open) dlg.showModal();
  }
  window.openAuthModal = openAuthModal;
  window.stevsRefreshAuthModal = () => {
    const dlg = $('#profileDialog');
    if (!dlg?.open || !dlg.classList.contains('auth-modal-wide')) return;
    const legacyApp = $('#appearanceSettings');
    const legacyUpd = $('#appUpdatesPanel');
    if (legacyApp) legacyApp.hidden = true;
    if (legacyUpd) legacyUpd.hidden = true;
    renderAuthModal();
  };
  window.openAccountDialog = tab => {
    if (tab === 'settings') setPage('settings');
    else openAuthModal('signin');
  };

  async function startGoogleAuthFlow() {
    if (authBusy) return;
    const cloud = window.stevsCloudAuth;

    // 1. Real Supabase Google OAuth (works on Website, macOS, Windows with zero Client Secret in client!)
    if (cloud?.configured) {
      authBusy = true;
      authStatusMsg = 'Проверяем подключение Google OAuth…';
      renderAuthModal();
      try {
        const settings = await cloud.fetchSettings();
        if (settings?.external?.google) {
          if (window.stevsmediaDesktop?.startSupabaseOAuth) {
            authStatusMsg = 'Открываем Google в браузере… Выбери аккаунт и вернись в StevsMedia.';
            renderAuthModal();
            const res = await window.stevsmediaDesktop.startSupabaseOAuth({
              supabaseUrl: cloud.url,
              supabaseAnonKey: cloud.anonKey,
              provider: 'google'
            });
            authBusy = false;
            if (!res?.ok || !res.user?.email) {
              authStatusMsg = res?.error || 'Не удалось выполнить вход через Google.';
              renderAuthModal();
              return;
            }
            if (res.session) cloud.storeSession(res.session);
            applySupabaseCloudUser(res.session?.user || {
              id: res.user.id,
              email: res.user.email,
              app_metadata: { provider: 'google' },
              user_metadata: { full_name: res.user.name, avatar_url: res.user.avatar }
            });
            void cloud.loadLibrary();
            return;
          }
          // Browser Website flow -> standard OAuth redirect back to current page
          const redirectTo = getAuthRedirectUrl();
          location.href = `${cloud.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
          return;
        }
        // Google OAuth not enabled yet in Supabase -> send 6-digit code if email already entered, else focus email input
        authBusy = false;
        const preTyped = ($('#smAuthEmail')?.value || draftSignup.email || '').trim().toLowerCase();
        if (preTyped && preTyped.includes('@')) {
          void sendPasswordlessCode(preTyped);
          return;
        }
        authStep = 0;
        authStatusMsg = 'Введи свой Gmail выше — пришлём 6-значный код для входа без пароля.';
        renderAuthModal();
        setTimeout(() => $('#smAuthEmail')?.focus(), 30);
        return;
      } catch (err) {
        authBusy = false;
        authStatusMsg = err?.message || 'Ошибка соединения с сервером входа.';
        renderAuthModal();
        return;
      }
    }

    // 2. Legacy direct Desktop Google Client ID fallback
    const cfg = getGoogleOAuthConfig();
    if (cfg.clientId && window.stevsmediaDesktop?.startGoogleOAuth) {
      authBusy = true;
      authStatusMsg = 'Открываем Google в браузере… Заверши вход и вернись в StevsMedia.';
      renderAuthModal();
      try {
        const res = await window.stevsmediaDesktop.startGoogleOAuth(cfg);
        authBusy = false;
        if (!res?.ok || !res.user?.email) {
          authStatusMsg = res?.error || 'Не удалось выполнить вход через Google.';
          renderAuthModal();
          return;
        }
        const gUser = res.user;
        const existing = findAccountByEmail(gUser.email);
        if (existing) {
          const updated = upsertAccountRecord({
            ...existing,
            provider: 'google',
            googleId: gUser.googleId || existing.googleId || '',
            avatar: existing.avatar || gUser.avatar || ''
          });
          applySignedInAccount(updated);
          return;
        }
        const created = upsertAccountRecord({
          id: `acc_${Date.now().toString(36)}`,
          provider: 'google',
          email: gUser.email.toLowerCase(),
          name: gUser.name || gUser.email.split('@')[0],
          avatar: gUser.avatar || '',
          googleId: gUser.googleId || '',
          bio: 'Midnight Drift & Phonk'
        });
        applySignedInAccount(created);
      } catch (err) {
        authBusy = false;
        authStatusMsg = err?.message || 'Ошибка соединения с Google.';
        renderAuthModal();
      }
      return;
    }

    authStep = 0;
    authStatusMsg = 'Введи свой Gmail выше — пришлём 6-значный код для входа без пароля.';
    renderAuthModal();
    setTimeout(() => $('#smAuthEmail')?.focus(), 30);
  }

  async function startAppleAuthFlow() {
    if (authBusy) return;
    const cloud = window.stevsCloudAuth;
    if (!cloud?.configured) {
      authStatusMsg = 'Вход через Apple пока недоступен: подключи Supabase и включи провайдера Apple в настройках Auth.';
      renderAuthModal();
      return;
    }
    authBusy = true;
    authStatusMsg = 'Открываем безопасный вход Apple…';
    renderAuthModal();
    try {
      const settings = await cloud.fetchSettings();
      if (!settings?.external?.apple) {
        authBusy = false;
        authStatusMsg = 'Провайдер Apple не включён в Supabase Auth. Включи его и добавь Services ID и ключ Apple.';
        renderAuthModal();
        return;
      }
      if (window.stevsmediaDesktop?.startSupabaseOAuth) {
        const res = await window.stevsmediaDesktop.startSupabaseOAuth({
          supabaseUrl: cloud.url,
          supabaseAnonKey: cloud.anonKey,
          provider: 'apple'
        });
        authBusy = false;
        if (!res?.ok || !res.user?.email) {
          authStatusMsg = res?.error || 'Не удалось выполнить вход через Apple.';
          renderAuthModal();
          return;
        }
        if (res.session) cloud.storeSession(res.session);
        applySupabaseCloudUser(res.session?.user || {
          id: res.user.id,
          email: res.user.email,
          app_metadata: { provider: 'apple' },
          user_metadata: { full_name: res.user.name, avatar_url: res.user.avatar }
        });
        void cloud.loadLibrary();
        return;
      }
      location.href = `${cloud.url}/auth/v1/authorize?provider=apple&redirect_to=${encodeURIComponent(getAuthRedirectUrl())}`;
    } catch (err) {
      authBusy = false;
      authStatusMsg = err?.message || 'Ошибка соединения с Apple Auth.';
      renderAuthModal();
    }
  }

  let otpResendUntil = 0;
  let otpResendTimer = null;
  let pendingNewCloudUser = null;
  let otpDeliveryHint = '';
  let lastOtpProvider = 'resend'; // 'resend' | 'supabase'
  const EMAIL_AUTH_TOKEN_KEY = 'stevsmedia-email-auth-token-v1';

  async function sendPasswordlessCode(emailVal) {
    const clean = String(emailVal || '').trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      authStatusMsg = 'Введи корректный адрес Gmail / электронной почты.';
      renderAuthModal();
      return false;
    }
    otpEmail = clean;
    draftSignup.email = clean;
    otpDeliveryHint = '';
    authBusy = true;
    authStatusMsg = '';
    renderAuthModal();

    let resendOk = false;
    let resendErr = '';
    let resendNotConfigured = false;

    // 1. Primary: Resend Gmail-only 6-digit OTP via StevsMedia API (NEVER sends code to Telegram bot!)
    const apiBase = await discoverReachableBotApiBase();
    if (apiBase) {
      try {
        const r = await fetch(`${apiBase}/api/auth/email-otp/send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: clean }),
        });
        const j = await r.json().catch(() => null);
        if (r.ok && j?.ok && Array.isArray(j.deliveredVia) && j.deliveredVia.includes('email')) {
          resendOk = true;
          lastOtpProvider = 'resend';
        } else {
          resendNotConfigured = j?.mailConfigured === false;
          resendErr = j?.error || '';
        }
      } catch (e) {
        resendErr = e?.message || '';
      }
    }

    if (resendOk) {
      otpSent = true;
      otpResendUntil = Date.now() + 30000;
      authStep = 'email-otp';
      authBusy = false;
      otpDeliveryHint = `6-значный код отправлен на почту ${clean}. Проверь «Входящие» и папку «Спам».`;
      authStatusMsg = '';
      toast(`6-значный код отправлен на ${clean}`);
      renderAuthModal();
      return true;
    }

    // 2. Fallback: Supabase Auth Email OTP (only when Resend API is offline or not yet configured)
    if ((!apiBase || resendNotConfigured) && window.stevsCloudAuth?.configured) {
      try {
        await window.stevsCloudAuth.sendEmailOtp(clean, getAuthRedirectUrl());
        lastOtpProvider = 'supabase';
        otpSent = true;
        otpResendUntil = Date.now() + 30000;
        authStep = 'email-otp';
        authBusy = false;
        otpDeliveryHint = `6-значный код отправлен на почту ${clean}. Проверь «Входящие» и папку «Спам».`;
        authStatusMsg = '';
        toast(`Код отправлен на ${clean}`);
        renderAuthModal();
        return true;
      } catch (sbErr) {
        const msg = sbErr?.message || '';
        resendErr = resendErr || msg;
      }
    }

    authBusy = false;
    const isRate = /rate|limit|too many|429/i.test(resendErr);
    authStatusMsg = isRate
      ? 'Лимит отправки писем временно исчерпан — подожди пару минут или войди через Google.'
      : (resendErr || 'Не удалось отправить код на почту. Проверь адрес или войди через Google.');
    renderAuthModal();
    return false;
  }

  function renderAuthModal() {
    const box = $('#accountContent');
    const dlg = $('#profileDialog');
    if (!box) return;
    if (otpResendTimer) { clearInterval(otpResendTimer); otpResendTimer = null; }
    const isSigned = userProfile.signedIn || Boolean(typeof cloudUser !== 'undefined' && cloudUser);
    const isWizard = authStep === 'email-otp' || authStep === 'profile-name' || authStep === 'totp-challenge';
    dlg?.classList.toggle('auth-modal-wizard', isWizard);

    /* --- STEP: 6-DIGIT PASSWORDLESS EMAIL CODE VERIFICATION (Spotify Photo 1 & 2) --- */
    if (authStep === 'email-otp') {
      const remSec = Math.max(0, Math.ceil((otpResendUntil - Date.now()) / 1000));
      box.innerHTML = `
        <div class="auth-wizard-shell auth-otp-shell">
          <div class="auth-wizard-nav">
            <button type="button" class="auth-back-chevron" id="authOtpBack" aria-label="Назад">‹</button>
            <div class="auth-wizard-title">
              <span class="auth-step-label">Вход без пароля</span>
              <h2>Введите 6-значный код</h2>
            </div>
          </div>

          <p class="auth-otp-lead">
            Мы отправили 6-значный код для <b>${esc(otpEmail)}</b>.<br>
            ${esc(otpDeliveryHint || 'Он действует в течение 20 минут.')}
          </p>

          <form id="smOtpVerifyForm" class="auth-form">
            <div class="auth-otp-boxes" id="smOtpBoxes" role="group" aria-label="6-значный код подтверждения">
              ${[0, 1, 2, 3, 4, 5].map(i => `<input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="1" class="auth-otp-digit" data-otp-idx="${i}" autocomplete="${i === 0 ? 'one-time-code' : 'off'}" aria-label="Цифра ${i + 1}" ${authBusy ? 'disabled' : ''}>`).join('')}
            </div>

            ${authStatusMsg ? `<p class="auth-status-msg">${esc(authStatusMsg)}</p>` : ''}

            <button type="submit" class="auth-primary-btn auth-wide-btn" id="smOtpSubmitBtn" ${authBusy ? 'disabled' : ''}>
              ${authBusy ? 'Проверяем код…' : 'Войти'}
            </button>
          </form>

          <div class="auth-otp-footer">
            <button type="button" class="auth-link-btn" id="smOtpResendBtn" ${remSec > 0 || authBusy ? 'disabled' : ''}>
              ${remSec > 0 ? `Отправить код повторно через ${remSec} с` : 'Отправить код повторно'}
            </button>
          </div>
        </div>`;

      box.querySelector('#authOtpBack')?.addEventListener('click', () => {
        authStep = 0; authStatusMsg = ''; renderAuthModal();
      });

      const digits = [...box.querySelectorAll('.auth-otp-digit')];
      const getCode = () => digits.map(d => d.value.replace(/\D/g, '')).join('');
      const submitOtpCode = async (rawCode) => {
        const clean = String(rawCode || '').replace(/\D/g, '');
        if (clean.length < 6) {
          authStatusMsg = 'Введи все 6 цифр кода из письма.';
          renderAuthModal();
          return;
        }
        authBusy = true;
        authStatusMsg = '';
        renderAuthModal();
        try {
          let verifiedUser = null;
          let isNewAcc = false;
          let methodUsed = '6-значный код (Gmail)';

          const tryResendVerify = async () => {
            const apiBase = await discoverReachableBotApiBase();
            if (!apiBase) throw new Error('Сервер авторизации недоступен.');
            const r = await fetch(`${apiBase}/api/auth/email-otp/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: otpEmail, code: clean }),
            });
            const j = await r.json().catch(() => null);
            if (!r.ok || !j?.ok || !j?.user) {
              throw new Error(j?.error || 'Код не подошёл или истёк.');
            }
            if (j.authToken) {
              try { localStorage.setItem(EMAIL_AUTH_TOKEN_KEY, j.authToken); } catch {}
            }
            if (j.session?.access_token) {
              window.stevsCloudAuth?.storeSession?.(j.session);
              void window.stevsCloudAuth?.loadLibrary?.();
            }
            isNewAcc = Boolean(j.isNewAccount);
            return j.user;
          };

          if (lastOtpProvider === 'supabase' && window.stevsCloudAuth?.configured) {
            try {
              const res = await window.stevsCloudAuth.verifyEmailOtp(otpEmail, clean);
              verifiedUser = res?.user || null;
            } catch (sbErr) {
              verifiedUser = await tryResendVerify().catch(() => { throw sbErr; });
            }
          } else {
            try {
              verifiedUser = await tryResendVerify();
            } catch (reErr) {
              if (window.stevsCloudAuth?.configured) {
                const res = await window.stevsCloudAuth.verifyEmailOtp(otpEmail, clean).catch(() => null);
                if (res?.user) verifiedUser = res.user;
                else throw reErr;
              } else {
                throw reErr;
              }
            }
          }

          authBusy = false;
          authStatusMsg = '';
          const user = verifiedUser;
          const existingName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.user_metadata?.username || '';
          const existingLocal = findAccountByEmail(otpEmail);
          if ((isNewAcc || !existingName) && !existingLocal?.name) {
            pendingNewCloudUser = user || { email: otpEmail, app_metadata: { provider: 'email' }, user_metadata: {} };
            authStep = 'profile-name';
            renderAuthModal();
            return;
          }
          applySupabaseCloudUser(user || { email: otpEmail, app_metadata: { provider: 'email' }, user_metadata: {} }, { method: methodUsed });
        } catch (err) {
          authBusy = false;
          authStatusMsg = err?.message || 'Код не подошёл или истёк. Запроси новый код.';
          renderAuthModal();
        }
      };

      digits.forEach((inp, idx) => {
        inp.addEventListener('input', () => {
          const clean = inp.value.replace(/\D/g, '');
          if (clean.length > 1) {
            clean.slice(0, 6).split('').forEach((ch, j) => {
              if (digits[j]) digits[j].value = ch;
            });
            const full = getCode();
            digits[Math.min(5, full.length)]?.focus();
            if (full.length === 6) void submitOtpCode(full);
            return;
          }
          inp.value = clean;
          if (clean && idx < 5) digits[idx + 1]?.focus();
          const full = getCode();
          if (full.length === 6) void submitOtpCode(full);
        });
        inp.addEventListener('keydown', e => {
          if (e.key === 'Backspace' && !inp.value && idx > 0) {
            digits[idx - 1].value = '';
            digits[idx - 1].focus();
          } else if (e.key === 'ArrowLeft' && idx > 0) {
            digits[idx - 1].focus();
          } else if (e.key === 'ArrowRight' && idx < 5) {
            digits[idx + 1].focus();
          }
        });
        inp.addEventListener('paste', e => {
          const text = (e.clipboardData || window.clipboardData)?.getData('text') || '';
          const nums = text.replace(/\D/g, '').slice(0, 6);
          if (!nums) return;
          e.preventDefault();
          nums.split('').forEach((ch, j) => { if (digits[j]) digits[j].value = ch; });
          digits[Math.min(5, nums.length)]?.focus();
          if (nums.length === 6) void submitOtpCode(nums);
        });
      });
      setTimeout(() => digits[0]?.focus(), 30);

      box.querySelector('#smOtpVerifyForm')?.addEventListener('submit', e => {
        e.preventDefault();
        void submitOtpCode(getCode());
      });

      const resendBtn = box.querySelector('#smOtpResendBtn');
      if (remSec > 0 && resendBtn) {
        otpResendTimer = setInterval(() => {
          const left = Math.max(0, Math.ceil((otpResendUntil - Date.now()) / 1000));
          if (left <= 0) {
            clearInterval(otpResendTimer);
            otpResendTimer = null;
            resendBtn.disabled = false;
            resendBtn.textContent = 'Отправить код повторно';
          } else {
            resendBtn.textContent = `Отправить код повторно через ${left} с`;
          }
        }, 1000);
      }
      resendBtn?.addEventListener('click', () => {
        if (Date.now() < otpResendUntil || authBusy) return;
        void sendPasswordlessCode(otpEmail);
      });
      return;
    }

    /* --- STEP: OPTIONAL DISPLAY NAME FOR BRAND-NEW ACCOUNT (NO PASSWORD!) --- */
    if (authStep === 'profile-name' && pendingNewCloudUser) {
      const defName = (pendingNewCloudUser.email || otpEmail || '').split('@')[0];
      box.innerHTML = `
        <div class="auth-wizard-shell">
          <div class="auth-wizard-nav">
            <div class="auth-wizard-title">
              <span class="auth-step-label">Добро пожаловать</span>
              <h2>Как тебя называть?</h2>
            </div>
          </div>
          <p class="auth-otp-lead">Имя отобразится в твоём профиле и подборках «Только для тебя».</p>
          <form id="smNewUserNameForm" class="auth-form">
            <input id="smNewUserNameInput" type="text" maxlength="32" required placeholder="Например, StevsOne" value="${esc(defName)}">
            <button type="submit" class="auth-primary-btn auth-wide-btn">Начать слушать</button>
          </form>
        </div>`;
      setTimeout(() => $('#smNewUserNameInput')?.focus(), 30);
      box.querySelector('#smNewUserNameForm')?.addEventListener('submit', async e => {
        e.preventDefault();
        const nm = ($('#smNewUserNameInput')?.value || '').trim().slice(0, 32) || defName;
        const usr = pendingNewCloudUser;
        pendingNewCloudUser = null;
        authStep = 0;
        if (window.stevsCloudAuth?.updateUserName) {
          void window.stevsCloudAuth.updateUserName(nm).catch(() => {});
        }
        try {
          const emTok = localStorage.getItem(EMAIL_AUTH_TOKEN_KEY) || '';
          if (emTok) {
            void discoverReachableBotApiBase().then(apiBase => {
              if (!apiBase) return;
              return fetch(`${apiBase}/api/auth/email-profile`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${emTok}` },
                body: JSON.stringify({ displayName: nm }),
              });
            }).catch(() => {});
          }
        } catch {}
        applySupabaseCloudUser({
          ...usr,
          user_metadata: { ...(usr.user_metadata || {}), full_name: nm, display_name: nm },
        }, { method: 'Регистрация по коду Gmail' });
      });
      return;
    }

    /* --- STEP: GOOGLE AUTHENTICATOR (TOTP 2FA) CHALLENGE ON SIGN-IN --- */
    if (authStep === 'totp-challenge' && pendingTotpAccount) {
      box.innerHTML = `
        <div class="auth-wizard-shell">
          <div class="auth-wizard-nav">
            <button type="button" class="auth-back-chevron" id="authTotpBack" aria-label="Назад">‹</button>
            <div class="auth-wizard-title">
              <span class="auth-step-label">Двухфакторная защита · Google Authenticator</span>
              <h2>Подтверждение 2FA</h2>
            </div>
          </div>
          <p class="auth-sub" style="margin-bottom:14px;">Введи 6-значный код из приложения <b>Google Authenticator</b> (или одноразовый резервный код) для аккаунта <b>${esc(pendingTotpAccount.email || '')}</b>:</p>
          <form id="smTotpChallengeForm" class="auth-form">
            <input id="smTotpChallengeInput" type="text" inputmode="numeric" maxlength="10" autocomplete="one-time-code" placeholder="000000" style="text-align:center;letter-spacing:6px;font-size:20px;font-weight:800;" required>
            ${authStatusMsg ? `<p class="auth-status-msg">${esc(authStatusMsg)}</p>` : ''}
            <button type="submit" class="auth-primary-btn">Подтвердить и войти</button>
          </form>
        </div>`;
      box.querySelector('#authTotpBack')?.addEventListener('click', () => {
        pendingTotpAccount = null; authStep = 0; authStatusMsg = ''; renderAuthModal();
      });
      box.querySelector('#smTotpChallengeForm')?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const raw = ($('#smTotpChallengeInput')?.value || '').trim().toUpperCase();
        const cfg = getTotpConfig();
        let ok = false;
        if (cfg.secret && window.stevsTotp?.verify) {
          ok = await window.stevsTotp.verify(cfg.secret, raw);
        }
        if (!ok && Array.isArray(cfg.backupCodes) && cfg.backupCodes.includes(raw)) {
          ok = true;
          saveTotpConfig({ ...cfg, backupCodes: cfg.backupCodes.filter(c => c !== raw) });
        }
        if (!ok) {
          authStatusMsg = 'Неверный 6-значный код Google Authenticator. Проверь время на телефоне и попробуй ещё раз.';
          renderAuthModal();
          return;
        }
        const acc = pendingTotpAccount;
        pendingTotpAccount = null;
        authStep = 0;
        authStatusMsg = '';
        applySignedInAccount(acc);
      });
      return;
    }

    /* --- STEP 0: SIGNED-IN CARD OR SPOTIFY PASSWORDLESS ENTRY + LIVE QR LOGIN --- */
    const liveQr = activeQrSession;
    const qrPayload = liveQr?.qrUrl || `https://stevsone.github.io/StevsMedia/mobile/?qr_login=${encodeURIComponent(liveQr?.token || 'pending')}`;
    const qrSvg = typeof window.stevsGenerateQrSvg === 'function'
      ? window.stevsGenerateQrSvg(qrPayload, 184)
      : '';

    const providerLabel = userProfile.provider === 'google'
      ? `<span class="auth-provider-pill">${GOOGLE_G_SVG} Google Аккаунт</span>`
      : userProfile.provider === 'apple'
        ? `<span class="auth-provider-pill">${APPLE_SVG} Apple ID</span>`
        : `<span class="auth-provider-pill">StevsMedia ID</span>`;

    const leftCol = isSigned && authTab !== 'switch'
      ? `<div class="auth-signed-card">
          <img class="auth-brand-logo" src="./assets/sm-logo.svg" alt="SM">
          ${providerLabel}
          <h2>Привет, ${esc(getDisplayName())}</h2>
          <p class="auth-sub">${esc(userProfile.email || 'Профиль StevsMedia')}</p>
          <div class="auth-stats-pills">
            <span>${trackCountLabel(state.favorites.length)} в любимых</span>
            <span>${state.playlists.length} плейлистов</span>
          </div>
          <div class="auth-signed-actions">
            <button type="button" class="auth-primary-btn" id="authGoProfile">Открыть профиль</button>
            <button type="button" class="auth-ghost-btn" id="authGoSettings">Настройки</button>
            <button type="button" class="auth-link-btn" id="authSwitchAccount">Сменить аккаунт</button>
          </div>
        </div>`
      : `<div class="auth-form-col">
          <img class="auth-brand-logo" src="./assets/sm-logo.svg" alt="SM">
          <h2>${authTab === 'signup' ? 'Регистрация в StevsMedia' : 'Войти в StevsMedia'}</h2>
          <p class="auth-passwordless-sub">Без пароля — отправим 6-значный код на почту</p>

          <form id="smAuthForm" class="auth-form">
            <label class="auth-field-label" for="smAuthEmail">Электронная почта</label>
            <input id="smAuthEmail" type="email" required autocomplete="email" placeholder="name@gmail.com" value="${esc(otpEmail || draftSignup.email || '')}" ${authBusy ? 'disabled' : ''}>
            ${authStatusMsg ? `<p class="auth-status-msg">${esc(authStatusMsg)}</p>` : ''}
            <button type="submit" class="auth-primary-btn" ${authBusy ? 'disabled' : ''}>${authBusy ? 'Отправляем код…' : 'Продолжить'}</button>
          </form>

          <div class="auth-or-sep"><span>или</span></div>

          <div class="auth-oauth-stack">
            <button type="button" class="auth-oauth-btn" id="authGoogleBtn" ${authBusy ? 'disabled' : ''}>
              ${GOOGLE_G_SVG}
              <span>Продолжить с Google</span>
            </button>
            <button type="button" class="auth-oauth-btn" id="authAppleBtn" ${authBusy ? 'disabled' : ''}>
              ${APPLE_SVG}
              <span>Продолжить с Apple</span>
            </button>
          </div>

          <div class="auth-bottom-links">
            <button type="button" class="auth-link-btn" id="authOpenSettingsLink">Настройки</button>
          </div>
        </div>`;

    box.innerHTML = `
      <div class="auth-split-grid">
        <div class="auth-left">${leftCol}</div>
        <div class="auth-divider" aria-hidden="true"></div>
        <div class="auth-right">
          <div class="auth-qr-frame" id="authLiveQrFrame">
            ${qrSvg}
            <span class="auth-qr-center-badge" aria-hidden="true">
              <img src="./assets/sm-logo.svg" alt="">
            </span>
          </div>
          <h3>Чтобы войти,<br>отсканируй QR-код</h3>
          <p>Открой <b>StevsMedia</b> на телефоне и наведи камеру на код.</p>
          <span class="auth-qr-code-pill" id="authQrShortCode">${esc(liveQr?.shortCode || '••••-••••')}</span>
          <small class="auth-qr-status" id="authQrStatus">${esc(liveQr?.statusText || 'Создаю защищённую QR-сессию…')}</small>
        </div>
      </div>`;

    if (!isSigned || authTab === 'switch') {
      ensureLiveQrLoginSession();
    }

    box.querySelector('#authGoProfile')?.addEventListener('click', () => {
      $('#profileDialog')?.close();
      setPage('profile');
    });
    box.querySelector('#authGoSettings')?.addEventListener('click', () => {
      $('#profileDialog')?.close();
      setPage('settings');
    });
    box.querySelector('#authOpenSettingsLink')?.addEventListener('click', () => {
      $('#profileDialog')?.close();
      setPage('settings');
    });
    box.querySelector('#authSwitchAccount')?.addEventListener('click', () => {
      authTab = 'signin';
      authStep = 0;
      userProfile.signedIn = false;
      saveProfile();
      renderAuthModal();
    });
    box.querySelector('#authGoogleBtn')?.addEventListener('click', startGoogleAuthFlow);
    box.querySelector('#authAppleBtn')?.addEventListener('click', startAppleAuthFlow);

    box.querySelector('#smAuthForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const email = ($('#smAuthEmail')?.value || '').trim().toLowerCase();
      await sendPasswordlessCode(email);
    });
  }

  /* -------------------------------------------------------------------------
   * 3B. SPOTIFY-STYLE FRIENDS LISTENING ACTIVITY & ID/EMAIL MODAL
   * ------------------------------------------------------------------------- */
  function getMyStevsMediaId() {
    const key = 'stevsmedia-friend-id-v1';
    try {
      const existing = localStorage.getItem(key);
      if (existing && /^SM-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(existing)) return existing;
    } catch {}
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const rand = (len) => {
      const bytes = new Uint8Array(len);
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
      else for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
      let out = '';
      for (let i = 0; i < len; i++) out += chars[bytes[i] % chars.length];
      return out;
    };
    const fresh = `SM-${rand(4)}-${rand(4)}`;
    try { localStorage.setItem(key, fresh); } catch {}
    return fresh;
  }

  function renderFriendsModal() {
    const body = $('#friendsDialogBody');
    if (!body) return;
    const myId = getMyStevsMediaId();
    const sharingOn = Boolean(appPrefs.shareListeningActivity) && !appPrefs.privateSession;

    const skeletonHtml = `
      <div class="friends-activity-hero">
        <p class="friends-activity-lead">Хочешь, чтобы друзья и подписчики видели, что ты сейчас слушаешь?</p>
        <div class="friends-activity-skeleton" aria-hidden="true">
          <div class="fa-skel-row">
            <span class="fa-skel-avatar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8.5" r="3.5"></circle><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0"></path></svg><i class="fa-skel-dot online"></i></span>
            <span class="fa-skel-lines"><b style="width:74%"></b><em style="width:52%"></em><em style="width:40%"></em></span>
          </div>
          <div class="fa-skel-row">
            <span class="fa-skel-avatar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8.5" r="3.5"></circle><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0"></path></svg><i class="fa-skel-dot online"></i></span>
            <span class="fa-skel-lines"><b style="width:66%"></b><em style="width:48%"></em><em style="width:36%"></em></span>
          </div>
          <div class="fa-skel-row">
            <span class="fa-skel-avatar"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8.5" r="3.5"></circle><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0"></path></svg></span>
            <span class="fa-skel-lines"><b style="width:58%"></b><em style="width:44%"></em><em style="width:32%"></em></span>
          </div>
        </div>
        <p class="friends-activity-note">В настройках включи параметр «История прослушивания». Отключить этот параметр можно в любое время в Настройках.</p>
        <div class="friends-activity-cta-row">
          <button type="button" class="friends-settings-cta" id="friendsOpenSettingsBtn">Настройки</button>
          <label class="friends-inline-toggle" for="friendsQuickShareToggle">
            <span>${sharingOn ? 'Вкл' : 'Выкл'}</span>
            <input type="checkbox" id="friendsQuickShareToggle" ${sharingOn ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>
        </div>
      </div>`;

    const friendsHtml = friendsList.length
      ? `<div class="friends-list-section">
          <div class="friends-list-head">
            <span>Друзья</span>
            <b>${friendsList.length}</b>
          </div>
          <div class="friends-list-rows">
            ${friendsList.map(f => `
              <div class="friend-row-card">
                <span class="friend-row-avatar">${esc((f.name || '?').slice(0, 1).toUpperCase())}</span>
                <div class="friend-row-meta">
                  <b>${esc(f.name)}</b>
                  <small>${esc(f.contact || '')} · ${esc(sharingOn ? 'Активность видна' : 'Офлайн')}</small>
                </div>
                <button type="button" class="friend-share-track-btn" data-share-track-friend="${esc(f.id)}" title="Поделиться текущим треком" aria-label="Поделиться текущим треком">♫</button>
                <button type="button" class="friend-remove-btn" data-remove-friend="${esc(f.id)}" title="Удалить" aria-label="Удалить">×</button>
              </div>`).join('')}
          </div>
        </div>`
      : '';

    body.innerHTML = `
      <div class="friends-id-bar">
        <span class="friends-id-label">Твой ID: <code data-no-i18n="true">${esc(myId)}</code></span>
        <button type="button" class="settings-pill-btn" id="friendsCopyMyIdBtn">Копировать</button>
      </div>

      ${!friendsList.length || !sharingOn ? skeletonHtml : ''}

      <form class="friends-invite-form" id="friendsDirectForm">
        <span class="friends-label">Добавить друга по ID или e-mail</span>
        <div class="friends-invite-input-row">
          <input id="friendInviteInput" type="text" maxlength="64" required placeholder="SM-XXXX-XXXX или friend@gmail.com" autocomplete="off">
          <button type="submit" class="settings-pill-btn friends-send-btn">Добавить</button>
        </div>
      </form>

      ${friendsHtml}`;

    body.querySelector('#friendsCopyMyIdBtn')?.addEventListener('click', async e => {
      const btn = e.currentTarget;
      try {
        await navigator.clipboard.writeText(myId);
        btn.textContent = '✓';
        toast(`ID скопирован: ${myId}`);
        setTimeout(() => { if (btn.isConnected) btn.textContent = 'Копировать'; }, 1600);
      } catch {
        toast(myId);
      }
    });

    body.querySelector('#friendsOpenSettingsBtn')?.addEventListener('click', () => {
      $('#friendsDialog')?.close();
      if (typeof setPage === 'function') setPage('settings');
      setTimeout(() => {
        document.getElementById('st-sec-privacy')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    });

    body.querySelector('#friendsQuickShareToggle')?.addEventListener('change', e => {
      appPrefs.shareListeningActivity = Boolean(e.currentTarget.checked);
      if (appPrefs.shareListeningActivity && appPrefs.privateSession) {
        appPrefs.privateSession = false;
      }
      savePrefs();
      renderFriendsModal();
      toast(appPrefs.shareListeningActivity ? 'История прослушивания включена' : 'История прослушивания скрыта');
    });

    body.querySelector('#friendsDirectForm')?.addEventListener('submit', e => {
      e.preventDefault();
      const raw = ($('#friendInviteInput')?.value || '').trim();
      if (!raw) return;
      const isSmId = /^SM-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(raw);
      const isEmail = /^[^\s@]{1,64}@[^\s@]{1,120}\.[^\s@]{2,}$/.test(raw);
      const isHandle = /^@?[a-zA-Z0-9._-]{3,32}$/.test(raw);
      if (!isSmId && !isEmail && !isHandle) {
        toast('Введи корректный StevsMedia ID (SM-XXXX-XXXX) или e-mail.');
        return;
      }
      const normContact = isSmId ? raw.toUpperCase() : raw.toLowerCase();
      if (normContact === myId) {
        toast('Это твой собственный ID.');
        return;
      }
      if (friendsList.some(f => String(f.contact || '').toLowerCase() === normContact.toLowerCase())) {
        toast('Этот друг уже добавлен.');
        return;
      }
      const cleanName = isSmId
        ? normContact
        : isEmail
          ? normContact.split('@')[0]
          : raw.replace(/^@/, '');
      friendsList.unshift({
        id: `fr_${Date.now().toString(36)}`,
        name: cleanName.slice(0, 40),
        contact: normContact,
        status: 'Добавлен',
        invitedAt: new Date().toISOString()
      });
      saveFriendsList();
      toast(`Друг ${cleanName} добавлен!`);
      renderFriendsModal();
    });

    body.querySelectorAll('[data-share-track-friend]').forEach(btn => {
      btn.onclick = async () => {
        const snap = window.stevsPlayerApi?.getSnapshot?.();
        const tr = snap?.track;
        const msg = tr ? `Слушаю сейчас в StevsMedia: ${tr.artist} — ${tr.title}` : `Мой StevsMedia ID: ${myId}`;
        try {
          await navigator.clipboard.writeText(msg);
          toast('Трек скопирован для отправки другу!');
        } catch {
          toast(msg);
        }
      };
    });

    body.querySelectorAll('[data-remove-friend]').forEach(btn => {
      btn.onclick = () => {
        friendsList = friendsList.filter(f => f.id !== btn.dataset.removeFriend);
        saveFriendsList();
        renderFriendsModal();
      };
    });
  }

  window.openFriendsModal = () => {
    renderFriendsModal();
    const dlg = $('#friendsDialog');
    if (dlg && !dlg.open) dlg.showModal();
  };

  /* -------------------------------------------------------------------------
   * 4. FULL SPOTIFY-STYLE PROFILE PAGE (#page-profile — Photo 5)
   * ------------------------------------------------------------------------- */
  function readImageAsAvatarDataUrl(file) {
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
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function readImageAsBannerDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const w = 960;
          const h = 340;
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          const scale = Math.max(w / img.width, h / img.height);
          const sw = w / scale;
          const sh = h / scale;
          const sx = (img.width - sw) / 2;
          const sy = (img.height - sh) / 2;
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /* -------------------------------------------------------------------------
   * 4B. RECAP STORIES FOR INSTAGRAM / TELEGRAM (MONTH · 3 MONTHS · YEAR)
   * ------------------------------------------------------------------------- */
  function pluralRu(n, one, few, many) {
    const abs = Math.abs(Number(n) || 0) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (last === 1) return one;
    if (last >= 2 && last <= 4) return few;
    return many;
  }

  function getQuarterLabelRu(now = new Date()) {
    const m = now.getMonth();
    const y = now.getFullYear();
    const q = Math.floor(m / 3) + 1;
    const season = m <= 1 || m === 11 ? 'Зима' : m <= 4 ? 'Весна' : m <= 7 ? 'Лето' : 'Осень';
    return `${season} · Q${q} ${y}`;
  }

  function pickVibePersona(topGenre, totalPlays, uniqueArtists) {
    const g = String(topGenre || '').toLowerCase();
    if (/cloud|sesh|bones|dark|trap/.test(g)) return 'Ночной андеграунд';
    if (/phonk|funk|drift/.test(g)) return 'Повелитель ночного дрифта';
    if (/chill|lo.?fi|ambient/.test(g)) return 'Архитектор атмосферы';
    if (uniqueArtists >= 5) return 'Исследователь жанров';
    if (totalPlays >= 30) return 'Хранитель ритма';
    return 'Ночной слушатель';
  }

  function isYearRecapSeasonActive(now = new Date()) {
    // Strictly December 1 (00:00) through December 31 (23:59:59)
    return now.getMonth() === 11;
  }

  function getYearRecapTargetYear(now = new Date()) {
    return now.getFullYear();
  }

  function computeRecapStats() {
    const now = new Date();
    const year = getYearRecapTargetYear(now);
    const period = 'year';
    const cutoff = new Date(year, 0, 1).getTime();
    const periodTitle = `Итоги Нового года ${year}`;
    const periodShort = `Итоги · ${year}`;
    const periodBadge = `ИТОГИ НОВОГО ГОДА · ${year}`;
    const dateRangeLabel = `Весь ${year} год`;
    const themeClass = 'recap-theme-year';

    const rawLog = (window.stevsPlayLogApi?.getLog?.() || []).filter(ev => ev && ev.id && Number(ev.ts) >= cutoff);
    const trackCounts = new Map();
    const artistCounts = new Map();
    const genreCounts = new Map();
    let totalSec = 0;
    let totalPlays = 0;
    let isBaseline = false;

    const ingest = (track, weight = 1, durSec = 0) => {
      if (!track) return;
      trackCounts.set(track.id, (trackCounts.get(track.id) || 0) + weight);
      String(track.artist || 'StevsMedia').split(/,\s*/).map(s => s.trim()).filter(Boolean).forEach(a => {
        artistCounts.set(a, (artistCounts.get(a) || 0) + weight);
      });
      const style = String(track.style || 'Cloud Rap / TeamSESH').split(/[;,/|]/)[0].trim() || 'Cloud Rap';
      genreCounts.set(style, (genreCounts.get(style) || 0) + weight);
      totalSec += (durSec || Number(track.duration) || 150) * weight;
      totalPlays += weight;
    };

    for (const ev of rawLog) {
      const tr = trackById(ev.id);
      if (tr) ingest(tr, 1, Number(ev.dur) || Number(tr.duration) || 150);
    }

    // Smart baseline from existing recent plays & favorites if play log is still fresh
    if (totalPlays === 0) {
      const recentIds = safeStoredArray('stevsmedia-recently-played-v1');
      const favIds = Array.isArray(state.favorites) ? state.favorites : [];
      const mult = period === 'year' ? 3 : period === 'quarter' ? 2 : 1;
      if (recentIds.length || favIds.length) {
        isBaseline = true;
        recentIds.slice(0, 14).forEach((id, idx) => {
          const tr = trackById(id);
          if (tr) ingest(tr, Math.max(1, Math.round((idx < 3 ? 3 : idx < 7 ? 2 : 1) * mult)), Number(tr.duration) || 150);
        });
        favIds.slice(0, 12).forEach(id => {
          const tr = trackById(id);
          if (tr && !trackCounts.has(id)) ingest(tr, mult, Number(tr.duration) || 150);
        });
      }
    }

    const sortedTracks = [...trackCounts.entries()]
      .map(([id, plays]) => ({ track: trackById(id), plays }))
      .filter(x => Boolean(x.track))
      .sort((a, b) => b.plays - a.plays);

    const sortedArtists = [...artistCounts.entries()]
      .map(([name, plays]) => {
        const prof = window.STEVSMEDIA_ARTIST_PROFILES?.[name];
        const sample = sortedTracks.find(x => String(x.track.artist || '').split(/,\s*/).includes(name))?.track
          || allTracks().find(t => String(t.artist || '').split(/,\s*/).includes(name));
        return {
          name,
          plays,
          avatar: prof?.avatar || sample?.cover || '',
          verified: Boolean(prof?.verified),
          sharePct: totalPlays > 0 ? Math.min(100, Math.round((plays / totalPlays) * 100)) : 0
        };
      })
      .sort((a, b) => b.plays - a.plays);

    const topGenre = [...genreCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'Ночной ритм';
    const totalMinutes = totalSec > 0 ? Math.max(1, Math.round(totalSec / 60)) : 0;
    const uniqueTracks = sortedTracks.length;
    const uniqueArtists = sortedArtists.length;
    const vibeTitle = pickVibePersona(topGenre, totalPlays, uniqueArtists);

    return {
      period,
      year,
      periodTitle,
      periodShort,
      periodBadge,
      dateRangeLabel,
      themeClass,
      isEmpty: sortedTracks.length === 0,
      isBaseline,
      totalMinutes,
      totalPlays,
      uniqueTracks,
      uniqueArtists,
      topTrack: sortedTracks[0] || null,
      topTracks: sortedTracks.slice(0, 5),
      topArtist: sortedArtists[0] || null,
      topGenre,
      vibeTitle,
      userName: getDisplayName()
    };
  }

  let recapState = {
    open: false,
    period: 'year',
    slide: 0,
    paused: false,
    stats: null,
    timer: null
  };
  const RECAP_SLIDE_COUNT = 5;
  const RECAP_SLIDE_MS = 5600;

  function loadCanvasImageSafe(url) {
    return new Promise(resolve => {
      if (!url) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const done = val => resolve(val);
      img.onload = () => done(img);
      img.onerror = () => done(null);
      try {
        img.src = new URL(url, document.baseURI).href;
      } catch {
        done(null);
      }
    });
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  async function exportRecapStoryPng(stats) {
    if (!stats) return;
    toast('Собираю 1080×1920 PNG для сторис…');
    const W = 1080, H = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) { toast('Canvas недоступен.'); return; }

    const accent = getComputedStyle(document.documentElement).getPropertyValue('--sm-accent').trim() || '#e11d48';
    const palMap = {
      month: { c1: '#1a0a12', c2: '#090a0f', glow: accent },
      quarter: { c1: '#120e28', c2: '#080a10', glow: '#8b5cf6' },
      year: { c1: '#1c0910', c2: '#07080c', glow: accent }
    };
    const pal = palMap[stats.period] || palMap.year;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, pal.c1);
    bg.addColorStop(0.55, '#0c0d13');
    bg.addColorStop(1, pal.c2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Ambient radial glows
    const g1 = ctx.createRadialGradient(W * 0.8, H * 0.16, 40, W * 0.8, H * 0.16, 620);
    g1.addColorStop(0, `${pal.glow}66`);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(W * 0.18, H * 0.82, 40, W * 0.18, H * 0.82, 580);
    g2.addColorStop(0, `${pal.glow}38`);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 1;
    for (let x = 90; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 90; y < H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Top badge
    drawRoundedRectPath(ctx, 76, 88, 390, 58, 29);
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`SM  ·  ${stats.periodBadge}`, 110, 125);

    // Period Hero Title
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 84px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(stats.periodTitle, 76, 250);
    ctx.fillStyle = 'rgba(225,228,238,0.72)';
    ctx.font = '600 34px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`${stats.userName} · ${stats.periodShort}`, 76, 308);

    // Featured Cover Art (Top Track or Top Artist)
    const artUrl = stats.topTrack?.track?.cover || stats.topArtist?.avatar || '';
    const artImg = await loadCanvasImageSafe(artUrl);
    const artX = 76, artY = 368, artSize = 420;
    ctx.save();
    drawRoundedRectPath(ctx, artX, artY, artSize, artSize, 36);
    ctx.clip();
    if (artImg) {
      ctx.drawImage(artImg, artX, artY, artSize, artSize);
    } else {
      const ag = ctx.createLinearGradient(artX, artY, artX + artSize, artY + artSize);
      ag.addColorStop(0, pal.glow);
      ag.addColorStop(1, '#161822');
      ctx.fillStyle = ag;
      ctx.fillRect(artX, artY, artSize, artSize);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 120px -apple-system, sans-serif';
      ctx.fillText('SM', artX + 112, artY + 250);
    }
    ctx.restore();
    drawRoundedRectPath(ctx, artX, artY, artSize, artSize, 36);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Right-side Stats Stack next to Cover
    const sx = 540;
    ctx.fillStyle = pal.glow;
    ctx.font = '800 26px -apple-system, sans-serif';
    ctx.fillText('ПРОСЛУШАНО', sx, 430);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 96px -apple-system, sans-serif';
    ctx.fillText(String(stats.totalMinutes || 0), sx, 526);
    ctx.fillStyle = 'rgba(220,224,235,0.76)';
    ctx.font = '600 32px -apple-system, sans-serif';
    ctx.fillText(pluralRu(stats.totalMinutes, 'минута', 'минуты', 'минут'), sx, 570);

    ctx.fillStyle = pal.glow;
    ctx.font = '800 24px -apple-system, sans-serif';
    ctx.fillText('АРТИСТ #1', sx, 650);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 46px -apple-system, sans-serif';
    const artName = (stats.topArtist?.name || 'StevsMedia').slice(0, 18);
    ctx.fillText(artName, sx, 706);

    ctx.fillStyle = 'rgba(205,210,224,0.75)';
    ctx.font = '600 28px -apple-system, sans-serif';
    ctx.fillText(stats.vibeTitle.slice(0, 26), sx, 760);

    // Top 5 Card Box
    drawRoundedRectPath(ctx, 76, 854, W - 152, 770, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.065)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.13)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = pal.glow;
    ctx.font = '800 26px -apple-system, sans-serif';
    ctx.fillText('ТОП-5 ТРЕКОВ ПЕРИОДА', 124, 926);

    const list = stats.topTracks.slice(0, 5);
    if (list.length) {
      for (let idx = 0; idx < list.length; idx++) {
        const item = list[idx];
        const rowY = 980 + idx * 124;
        ctx.fillStyle = idx === 0 ? pal.glow : 'rgba(255,255,255,0.48)';
        ctx.font = '900 42px -apple-system, sans-serif';
        ctx.fillText(String(idx + 1), 124, rowY + 42);

        const cov = await loadCanvasImageSafe(item.track.cover || '');
        ctx.save();
        drawRoundedRectPath(ctx, 194, rowY - 12, 86, 86, 16);
        ctx.clip();
        if (cov) ctx.drawImage(cov, 194, rowY - 12, 86, 86);
        else { ctx.fillStyle = '#242733'; ctx.fillRect(194, rowY - 12, 86, 86); }
        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 36px -apple-system, sans-serif';
        const tTitle = item.track.title.length > 26 ? `${item.track.title.slice(0, 25)}…` : item.track.title;
        ctx.fillText(tTitle, 304, rowY + 28);

        ctx.fillStyle = 'rgba(202,208,224,0.72)';
        ctx.font = '600 26px -apple-system, sans-serif';
        const sub = `${item.track.artist || 'StevsMedia'} · ${item.plays} ${pluralRu(item.plays, 'раз', 'раза', 'раз')}`;
        ctx.fillText(sub.length > 36 ? `${sub.slice(0, 35)}…` : sub, 304, rowY + 66);
      }
    } else {
      ctx.fillStyle = 'rgba(220,224,235,0.72)';
      ctx.font = '600 34px -apple-system, sans-serif';
      ctx.fillText('Послушай треки — и здесь появится твой Топ-5', 124, 1080);
    }

    // Bottom Watermark Footer
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '700 28px -apple-system, sans-serif';
    ctx.fillText('STEVSMEDIA.APP', 76, 1785);
    ctx.fillStyle = pal.glow;
    ctx.font = '800 30px -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`#StevsMedia${stats.year}`, W - 76, 1785);
    ctx.textAlign = 'left';

    try {
      const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
      if (!blob) throw new Error('PNG failed');
      const fileName = `stevsmedia-story-${stats.period}-${stats.year}.png`;
      if (navigator.canShare && typeof File !== 'undefined') {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ title: `${stats.periodTitle} · StevsMedia`, files: [file] });
            toast('Карточка отправлена!');
            return;
          } catch (err) {
            if (err?.name === 'AbortError') return;
          }
        }
      }
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(dlUrl), 4000);
      toast('Картинка 1080×1920 сохранена для сторис!');
    } catch {
      toast('Не удалось сохранить PNG.');
    }
  }

  async function shareRecapSummaryText(stats) {
    if (!stats) return;
    const topList = stats.topTracks.slice(0, 3).map((x, i) => `${i + 1}. ${x.track.title} — ${x.track.artist}`).join('\n');
    const text = `🎧 ${stats.periodTitle} (${stats.periodShort}) в StevsMedia\n⏱ ${stats.totalMinutes} ${pluralRu(stats.totalMinutes, 'минута', 'минуты', 'минут')} · ${stats.totalPlays} ${pluralRu(stats.totalPlays, 'прослушивание', 'прослушивания', 'прослушиваний')}\n👑 Артист #1: ${stats.topArtist?.name || 'StevsMedia'}\n${topList ? `\n🔥 Топ треков:\n${topList}` : ''}\n\n#StevsMedia`;
    try {
      if (navigator.share) await navigator.share({ title: stats.periodTitle, text });
      else {
        await navigator.clipboard.writeText(text);
        toast('Итоги скопированы — вставляй в сторис или чат!');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') toast('Не удалось поделиться итогами.');
    }
  }

  function clearRecapTimer() {
    if (recapState.timer) {
      clearTimeout(recapState.timer);
      recapState.timer = null;
    }
  }

  function scheduleRecapAdvance() {
    clearRecapTimer();
    if (!recapState.open || recapState.paused) return;
    recapState.timer = setTimeout(() => {
      if (!recapState.open || recapState.paused) return;
      if (recapState.slide < RECAP_SLIDE_COUNT - 1) {
        recapState.slide += 1;
        renderRecapStorySlide();
      } else {
        recapState.paused = true;
        renderRecapStoryProgress();
      }
    }, RECAP_SLIDE_MS);
  }

  function renderRecapStoryProgress() {
    const bars = $('#recapProgressBars');
    if (!bars) return;
    bars.innerHTML = Array.from({ length: RECAP_SLIDE_COUNT }, (_, i) => {
      const cls = i < recapState.slide ? 'is-done' : i === recapState.slide ? (recapState.paused ? 'is-active is-paused' : 'is-active') : '';
      return `<span class="recap-prog-seg ${cls}"><i style="--slide-ms:${RECAP_SLIDE_MS}ms"></i></span>`;
    }).join('');
    const pauseBtn = $('#recapPauseBtn');
    if (pauseBtn) {
      pauseBtn.textContent = recapState.paused ? '▶' : 'Ⅱ';
      pauseBtn.title = recapState.paused ? 'Продолжить' : 'Пауза';
    }
  }

  function renderRecapStorySlide() {
    const modal = $('#recapStoryModal');
    const frame = $('#recapStoryFrame');
    const stage = $('#recapSlideStage');
    const footer = $('#recapStoryFooter');
    const bg = $('#recapStoryBg');
    if (!modal || !frame || !stage || !footer || !recapState.stats) return;
    const s = recapState.stats;
    frame.className = `recap-story-frame ${s.themeClass} slide-idx-${recapState.slide}`;

    const yearBadgeEl = $('#recapYearBadge');
    if (yearBadgeEl) yearBadgeEl.textContent = `Итоги ${s.year}`;

    const bgArt = s.topTrack?.track?.cover || s.topArtist?.avatar || '';
    if (bg) bg.style.backgroundImage = bgArt ? `url("${esc(bgArt)}")` : '';

    renderRecapStoryProgress();

    if (s.isEmpty) {
      stage.innerHTML = `
        <div class="recap-slide recap-slide-intro">
          <span class="recap-slide-kicker">${esc(s.periodBadge)}</span>
          <h2>${esc(s.periodTitle)}</h2>
          <p class="recap-slide-lead">Послушай несколько треков или добавь любимые — и твои персональные сторис-итоги появятся здесь автоматически.</p>
          <div class="recap-empty-badge">🎵 Готово к первому треку</div>
        </div>`;
      footer.innerHTML = `<button type="button" class="recap-cta-btn primary" id="recapStartListenBtn">Перейти к музыке</button>`;
      $('#recapStartListenBtn')?.addEventListener('click', () => { closeRecapStory(); setPage('home'); });
      clearRecapTimer();
      return;
    }

    const idx = recapState.slide;
    if (idx === 0) {
      stage.innerHTML = `
        <div class="recap-slide recap-slide-intro">
          <span class="recap-slide-kicker">${esc(s.periodBadge)} · ${esc(s.dateRangeLabel)}</span>
          <h2>${esc(s.periodTitle)}</h2>
          <div class="recap-big-metric">
            <strong>${esc(String(s.totalMinutes))}</strong>
            <span>${esc(pluralRu(s.totalMinutes, 'минута музыки', 'минуты музыки', 'минут музыки'))}</span>
          </div>
          <div class="recap-mini-pills">
            <span><b>${s.totalPlays}</b> ${esc(pluralRu(s.totalPlays, 'прослушивание', 'прослушивания', 'прослушиваний'))}</span>
            <span><b>${s.uniqueTracks}</b> ${esc(pluralRu(s.uniqueTracks, 'трек', 'трека', 'треков'))}</span>
          </div>
          <div class="recap-vibe-chip">✦ Твой вайб: <b>${esc(s.vibeTitle)}</b></div>
        </div>`;
      footer.innerHTML = `<span class="recap-footer-hint">Нажми справа или → для следующего слайда</span>`;
    } else if (idx === 1) {
      const top = s.topTrack;
      stage.innerHTML = `
        <div class="recap-slide recap-slide-track">
          <span class="recap-slide-kicker">ГЛАВНЫЙ ТРЕК #1 · ${esc(s.periodShort.toUpperCase())}</span>
          <div class="recap-hero-art" style="background-image:${top?.track?.cover ? `url('${esc(top.track.cover)}')` : 'none'}">
            ${top?.track?.cover ? '' : '<span>♫</span>'}
          </div>
          <h2>${esc(top?.track?.title || 'Твой хит')}</h2>
          <p class="recap-slide-artist">${esc(top?.track?.artist || 'StevsMedia')}</p>
          <span class="recap-stat-pill">Прослушано: <b>${top?.plays || 1} ${esc(pluralRu(top?.plays || 1, 'раз', 'раза', 'раз'))}</b></span>
        </div>`;
      footer.innerHTML = `<button type="button" class="recap-cta-btn primary" id="recapPlayTopTrack">▶ Включить трек</button>`;
      $('#recapPlayTopTrack')?.addEventListener('click', e => {
        e.stopPropagation();
        if (top?.track) {
          playTrack(top.track.id, s.topTracks.map(x => x.track), false, { sourceLabel: s.periodTitle });
          toast(`Играет: ${top.track.title}`);
        }
      });
    } else if (idx === 2) {
      const artTop = s.topArtist;
      stage.innerHTML = `
        <div class="recap-slide recap-slide-artist">
          <span class="recap-slide-kicker">ТВОЙ ГЛАВНЫЙ ИСПОЛНИТЕЛЬ</span>
          <div class="recap-artist-orb" style="background-image:${artTop?.avatar ? `url('${esc(artTop.avatar)}')` : 'none'}">
            ${artTop?.avatar ? '' : `<span>${esc((artTop?.name || 'S').slice(0, 1).toUpperCase())}</span>`}
          </div>
          <h2>${esc(artTop?.name || 'StevsMedia')}</h2>
          <p class="recap-slide-lead"><b>${artTop?.sharePct || 100}%</b> твоих прослушиваний за период · стиль <b>${esc(s.topGenre)}</b></p>
          <span class="recap-stat-pill">Всего прослушиваний: <b>${artTop?.plays || 1}</b></span>
        </div>`;
      footer.innerHTML = `<button type="button" class="recap-cta-btn ghost" id="recapOpenTopArtist">Открыть исполнителя ›</button>`;
      $('#recapOpenTopArtist')?.addEventListener('click', e => {
        e.stopPropagation();
        if (artTop?.name) { closeRecapStory(); openArtist(artTop.name); }
      });
    } else if (idx === 3) {
      stage.innerHTML = `
        <div class="recap-slide recap-slide-top5">
          <span class="recap-slide-kicker">ТОП-5 ТРЕКОВ · ${esc(s.periodShort.toUpperCase())}</span>
          <h2>На повторе</h2>
          <div class="recap-top5-list">
            ${s.topTracks.map((item, n) => `
              <button type="button" class="recap-top5-row" data-recap-play-id="${esc(item.track.id)}">
                <span class="recap-rank">${n + 1}</span>
                <span class="recap-top5-thumb" style="background-image:${item.track.cover ? `url('${esc(item.track.cover)}')` : 'none'}">${item.track.cover ? '' : '♫'}</span>
                <span class="recap-top5-meta">
                  <b>${esc(item.track.title)}</b>
                  <small>${esc(item.track.artist || 'StevsMedia')}</small>
                </span>
                <span class="recap-top5-plays">${item.plays}×</span>
              </button>`).join('')}
          </div>
        </div>`;
      stage.querySelectorAll('[data-recap-play-id]').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          playTrack(btn.dataset.recapPlayId, s.topTracks.map(x => x.track), false, { sourceLabel: s.periodTitle });
        });
      });
      footer.innerHTML = `<span class="recap-footer-hint">Нажми на любой трек, чтобы включить</span>`;
    } else {
      stage.innerHTML = `
        <div class="recap-slide recap-slide-poster">
          <div class="recap-poster-card">
            <div class="recap-poster-top">
              <span class="recap-poster-art" style="background-image:${bgArt ? `url('${esc(bgArt)}')` : 'none'}">${bgArt ? '' : 'SM'}</span>
              <div class="recap-poster-head">
                <small>${esc(s.periodBadge)}</small>
                <h3>${esc(s.periodTitle)}</h3>
                <span>${esc(s.userName)}</span>
              </div>
            </div>
            <div class="recap-poster-metrics">
              <div><small>Минут</small><b>${s.totalMinutes}</b></div>
              <div><small>Артист #1</small><b>${esc(s.topArtist?.name || '—')}</b></div>
            </div>
            <div class="recap-poster-list">
              ${s.topTracks.slice(0, 5).map((item, n) => `<div><span>${n + 1}</span><b>${esc(item.track.title)}</b><small>${esc(String(item.track.artist || '').split(/,\s*/)[0])}</small></div>`).join('')}
            </div>
            <div class="recap-poster-foot">
              <span>STEVSMEDIA</span>
              <span>${esc(s.vibeTitle)}</span>
            </div>
          </div>
        </div>`;
      footer.innerHTML = `
        <div class="recap-share-actions">
          <button type="button" class="recap-cta-btn primary" id="recapDownloadPngBtn">↓ Сохранить PNG 9:16</button>
          <button type="button" class="recap-cta-btn ghost" id="recapShareTextBtn">Поделиться</button>
        </div>`;
      $('#recapDownloadPngBtn')?.addEventListener('click', e => {
        e.stopPropagation();
        recapState.paused = true;
        renderRecapStoryProgress();
        clearRecapTimer();
        void exportRecapStoryPng(s);
      });
      $('#recapShareTextBtn')?.addEventListener('click', e => {
        e.stopPropagation();
        void shareRecapSummaryText(s);
      });
    }

    scheduleRecapAdvance();
  }

  function openRecapStory() {
    const modal = $('#recapStoryModal');
    if (!modal) return;
    recapState.period = 'year';
    recapState.slide = 0;
    recapState.paused = false;
    recapState.stats = computeRecapStats('year');
    recapState.open = true;
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('open'));
    renderRecapStorySlide();
  }

  function closeRecapStory() {
    const modal = $('#recapStoryModal');
    clearRecapTimer();
    recapState.open = false;
    if (!modal) return;
    modal.classList.remove('open');
    setTimeout(() => { if (!recapState.open) modal.hidden = true; }, 190);
  }

  function stepRecapSlide(delta) {
    if (!recapState.open) return;
    const next = recapState.slide + delta;
    if (next < 0) recapState.slide = 0;
    else if (next >= RECAP_SLIDE_COUNT) { closeRecapStory(); return; }
    else recapState.slide = next;
    recapState.paused = false;
    renderRecapStorySlide();
  }

  $('#recapCloseBtn')?.addEventListener('click', e => { e.stopPropagation(); closeRecapStory(); });
  $('#recapStoryBackdrop')?.addEventListener('click', closeRecapStory);
  $('#recapPrevBtn')?.addEventListener('click', e => { e.stopPropagation(); stepRecapSlide(-1); });
  $('#recapNextBtn')?.addEventListener('click', e => { e.stopPropagation(); stepRecapSlide(1); });
  $('#recapTapLeft')?.addEventListener('click', () => stepRecapSlide(-1));
  $('#recapTapRight')?.addEventListener('click', () => stepRecapSlide(1));
  $('#recapPauseBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    recapState.paused = !recapState.paused;
    renderRecapStoryProgress();
    if (recapState.paused) clearRecapTimer();
    else scheduleRecapAdvance();
  });
  document.addEventListener('keydown', e => {
    if (!recapState.open) return;
    if (e.key === 'Escape') { e.preventDefault(); closeRecapStory(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepRecapSlide(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepRecapSlide(-1); }
    else if (e.key === ' ') {
      e.preventDefault();
      recapState.paused = !recapState.paused;
      renderRecapStoryProgress();
      if (recapState.paused) clearRecapTimer();
      else scheduleRecapAdvance();
    }
  });
  window.openRecapStory = openRecapStory;
  window.isYearRecapSeasonActive = isYearRecapSeasonActive;
  window.getYearRecapTargetYear = getYearRecapTargetYear;
  window.stevsGetYearRecapStats = () => computeRecapStats('year');
  window.stevsIsRecapEnabled = () => isYearRecapSeasonActive();
  setTimeout(() => window.syncHomeRecapPillVisibility?.(), 0);
  setInterval(() => window.syncHomeRecapPillVisibility?.(), 60000);

  function buildProfileRecapSectionHtml() {
    if (!isYearRecapSeasonActive()) return '';
    const targetYear = getYearRecapTargetYear();
    const yearStats = computeRecapStats('year');
    const cov = yearStats?.topTrack?.track?.cover || yearStats?.topArtist?.avatar || '';
    const metricLine = !yearStats || yearStats.isEmpty
      ? 'Послушай треки — и здесь появятся твои итоги года'
      : `${yearStats.totalMinutes} мин · Топ артист: ${yearStats.topArtist?.name || 'StevsMedia'}`;
    return `
      <section class="profile-section profile-recap-section">
        <div class="profile-section-head profile-recap-head">
          <div class="profile-recap-title-wrap">
            <span class="profile-recap-kicker">ИТОГИ НОВОГО ГОДА</span>
            <h2>Итоги Нового года ${targetYear}</h2>
          </div>
        </div>
        <div class="recap-cards-grid recap-cards-single">
          <button type="button" class="recap-preview-card recap-theme-year recap-year-wide" data-open-recap="year">
            <div class="recap-card-bg" style="${cov ? `background-image:url('${esc(cov)}')` : ''}" aria-hidden="true"></div>
            <div class="recap-card-scrim" aria-hidden="true"></div>
            <div class="recap-card-top">
              <span class="recap-card-pill">ИТОГИ ${targetYear}</span>
              <span class="recap-story-ring" aria-hidden="true">▶</span>
            </div>
            <div class="recap-card-bottom">
              <small>ТВОЙ МУЗЫКАЛЬНЫЙ ГОД</small>
              <b>Это твой ${targetYear}</b>
              <span>${esc(metricLine)}</span>
            </div>
          </button>
        </div>
      </section>`;
  }

  function renderProfilePage() {
    const root = $('#profilePageRoot');
    if (!root) return;
    const name = getDisplayName();
    const followed = [...followedArtists()];
    const playlists = [...state.playlists];
    const recentIds = safeStoredArray('stevsmedia-recently-played-v1');
    const recentTracks = recentIds.map(trackById).filter(Boolean).slice(0, 6);
    const frameId = AVATAR_FRAMES.some(f => f.id === userProfile.avatarFrame) ? userProfile.avatarFrame : 'neon';
    const rawBanner = userProfile.bannerPreset || 'accent';
    const bannerId = (rawBanner === 'porsche' || rawBanner === 'bones') ? 'accent' : rawBanner;
    if (bannerId !== userProfile.bannerPreset) {
      userProfile.bannerPreset = bannerId;
    }
    const rawAvatar = safeImageUrl(userProfile.avatar);
    const currentAvatar = (rawAvatar.includes('weekly-discoveries-cover') || rawAvatar.includes('bones-avatar')) ? '' : rawAvatar;
    const googleMetaAvatar = safeImageUrl(
      (typeof cloudUser !== 'undefined' && cloudUser?.user_metadata)
        ? (cloudUser.user_metadata.avatar_url || cloudUser.user_metadata.picture || '')
        : ''
    );

    let bannerBgUrl = '';
    if (bannerId === 'custom' && safeImageUrl(userProfile.bannerImage)) {
      bannerBgUrl = safeImageUrl(userProfile.bannerImage);
    } else if (bannerId === 'avatar') {
      bannerBgUrl = currentAvatar || '';
    } else {
      const preset = BANNER_PRESETS.find(b => b.id === bannerId);
      bannerBgUrl = preset?.url || '';
    }

    const snap = window.stevsPlayerApi?.getSnapshot?.() || {};
    const activeTrack = snap.track || (activeTrackId ? trackById(activeTrackId) : null);
    const isNowPlaying = Boolean(snap.isPlaying || window.playbackSyncService?.remoteState?.is_playing);
    const devicesList = window.playbackSyncService?.getDevicesList?.() || [];
    const activeDev = devicesList.find(d => d.isActive) || devicesList[0];
    const onlineCount = Math.max(1, devicesList.length);
    const liveOnlineCount = devicesList.filter(d => d.isOnline).length || 1;
    const pluralizeDevices = (n) => {
      const m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return 'устройство';
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'устройства';
      return 'устройств';
    };

    // Infographic breakdown of user's saved library (Local Catalog vs Global Licensed vs Royalty-Free CC vs Telegram)
    const favTrackObjs = (state.favorites || []).map(trackById).filter(Boolean);
    const tgTracksCount = (typeof getTelegramDownloads === 'function' ? getTelegramDownloads() : []).length;
    const ccCount = favTrackObjs.filter(t => t.rightsTier === 'cc' || t.source === 'audius').length;
    const globalLicCount = favTrackObjs.filter(t => t.isGlobal && t.rightsTier !== 'cc' && t.source !== 'audius').length;
    const localFavCount = Math.max(0, favTrackObjs.length - ccCount - globalLicCount);
    const totalInfographicItems = Math.max(1, localFavCount + globalLicCount + ccCount + tgTracksCount);
    const segPct = (v) => Math.round((v / totalInfographicItems) * 100);
    const ecosystemInfographicHtml = `
      <section class="profile-infographic-grid" aria-label="Аналитика и экосистема">
        <article class="infographic-card">
          <div class="infographic-card-head">
            <div>
              <span class="infographic-kicker">Экосистема аккаунта</span>
              <h3>Подключённые устройства</h3>
            </div>
            <span class="infographic-metric">${onlineCount} ${pluralizeDevices(onlineCount)}</span>
          </div>
          <div class="infographic-device-pills">
            ${devicesList.map(d => `
              <span class="infographic-dev-chip ${d.isOnline ? 'is-online' : 'is-linked'} ${d.isActive ? 'is-active' : ''}">
                <i class="infographic-dev-dot" aria-hidden="true"></i>
                <span>${esc(d.label)}</span>
              </span>
            `).join('') || '<span class="infographic-dev-chip is-online"><i class="infographic-dev-dot"></i><span>Это устройство</span></span>'}
          </div>
          <p class="infographic-foot-note">В сети сейчас: <b>${liveOnlineCount}</b> · Синхронизированы библиотека, лайки и плеер</p>
        </article>
        <article class="infographic-card">
          <div class="infographic-card-head">
            <div>
              <span class="infographic-kicker">Состав медиатеки</span>
              <h3>Источники музыки</h3>
            </div>
            <span class="infographic-metric">${favTrackObjs.length + tgTracksCount} треков</span>
          </div>
          <div class="infographic-seg-bar" role="img" aria-label="Распределение источников медиатеки">
            ${localFavCount ? `<span class="seg-local" style="width:${Math.max(6, segPct(localFavCount))}%"></span>` : ''}
            ${globalLicCount ? `<span class="seg-global" style="width:${Math.max(6, segPct(globalLicCount))}%"></span>` : ''}
            ${ccCount ? `<span class="seg-cc" style="width:${Math.max(6, segPct(ccCount))}%"></span>` : ''}
            ${tgTracksCount ? `<span class="seg-tg" style="width:${Math.max(6, segPct(tgTracksCount))}%"></span>` : ''}
            ${!(localFavCount || globalLicCount || ccCount || tgTracksCount) ? '<span class="seg-empty" style="width:100%"></span>' : ''}
          </div>
          <div class="infographic-legend">
            <span><i class="dot-local"></i>Каталог <b>${localFavCount}</b></span>
            <span><i class="dot-global"></i>Мировой (с АП) <b>${globalLicCount}</b></span>
            <span><i class="dot-cc"></i>Без АП · CC <b>${ccCount}</b></span>
            <span><i class="dot-tg"></i>Telegram <b>${tgTracksCount}</b></span>
          </div>
        </article>
      </section>`;

    const playlistsHtml = appPrefs.profileShowPlaylists
      ? `<section class="profile-section">
          <div class="profile-section-head">
            <h2>Открытые плейлисты</h2>
            <button type="button" class="text-button" id="profileCreatePlBtn">＋ Создать</button>
          </div>
          ${playlists.length
            ? `<div class="profile-cards-grid">${playlists.map((pl, idx) => {
                const tracks = (pl.trackIds || []).map(trackById).filter(Boolean);
                const coverUrl = tracks[0]?.cover || '';
                const pal = art[idx % art.length];
                const bg = coverUrl
                  ? `background-image:url('${esc(coverUrl)}')`
                  : `background:radial-gradient(circle at 70% 25%,${pal[1]},transparent 44%),linear-gradient(145deg,${pal[0]},#101116)`;
                return `<article class="profile-media-card" data-open-pl="${esc(pl.id)}">
                  <div class="profile-media-cover" style="${bg}">
                    ${coverUrl ? '' : `<span>${pal[2]}</span>`}
                    <button type="button" class="profile-card-play" data-play-pl="${esc(pl.id)}" aria-label="Слушать ${esc(pl.name)}">${playIconSvg}</button>
                  </div>
                  <b>${esc(pl.name)}</b>
                  <small>${trackCountLabel(tracks.length)}</small>
                </article>`;
              }).join('')}</div>`
            : `<p class="empty-note">У тебя пока нет плейлистов — создай первый в медиатеке.</p>`}
        </section>`
      : '';

    const followingHtml = appPrefs.profileShowFollowing
      ? `<section class="profile-section">
          <div class="profile-section-head"><h2>Подписки</h2></div>
          ${followed.length
            ? `<div class="profile-cards-grid">${followed.map(artist => {
                const prof = window.STEVSMEDIA_ARTIST_PROFILES?.[artist];
                const sample = allTracks().find(t => String(t.artist || '').split(/,\s*/).includes(artist));
                const artImg = prof?.avatar || sample?.cover || '';
                const bg = artImg ? `background-image:url('${esc(artImg)}')` : '';
                return `<article class="profile-media-card artist-card-round" data-open-artist="${esc(artist)}">
                  <div class="profile-media-cover round" style="${bg}">${artImg ? '' : `<span>${esc(artist.slice(0, 1).toUpperCase())}</span>`}</div>
                  <b>${esc(artist)}</b>
                  <small>Исполнитель</small>
                </article>`;
              }).join('')}</div>`
            : `<p class="empty-note">Ты пока ни на кого не подписан. Открой исполнителя и нажми «Подписаться».</p>`}
        </section>`
      : '';

    const recentHtml = appPrefs.profileShowRecent && recentTracks.length
      ? `<section class="profile-section">
          <div class="profile-section-head"><h2>Недавно прослушано</h2></div>
          <div class="profile-recent-list">
            ${recentTracks.map((t, i) => row(t, i)).join('')}
          </div>
        </section>`
      : '';

    const wasEditOpen = Boolean(root.querySelector('#profileEditPanel') && !root.querySelector('#profileEditPanel').hidden);

    root.innerHTML = `
      <div class="profile-page-wrap">
        <section class="profile-hero profile-hero-v2 banner-${esc(bannerId)}">
          ${bannerBgUrl ? `<div class="profile-hero-bg" style="background-image:url('${esc(bannerBgUrl)}')" aria-hidden="true"></div>` : ''}
          <div class="profile-hero-scrim" aria-hidden="true"></div>

          <div class="profile-avatar-stage frame-${esc(frameId)}">
            <label class="profile-avatar-picker" title="Изменить фото профиля">
              <input type="file" id="profileAvatarFile" accept="image/*" hidden>
              ${currentAvatar
                ? `<img src="${esc(currentAvatar)}" alt="${esc(name)}">`
                : `<span class="profile-avatar-letter">${esc((name.slice(0, 1) || 'S').toUpperCase())}</span>`}
              <span class="profile-avatar-overlay">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
                <span>Сменить фото</span>
              </span>
            </label>
            <span class="profile-online-dot" title="В сети · StevsMedia Connect"></span>
          </div>

          <div class="profile-hero-meta">
            <div class="profile-badges-row">
              <span class="profile-kicker-pill">ПРОФИЛЬ STEVSMEDIA</span>
              ${userProfile.provider === 'google' ? `<span class="profile-provider-chip">${GOOGLE_G_SVG} Google</span>` : ''}
            </div>
            <h1 id="profileHeroName">${esc(name)}</h1>
            ${userProfile.bio ? `<p class="profile-bio-line">${esc(userProfile.bio)}</p>` : ''}
            ${userProfile.email ? `<p class="profile-handle-line">${esc(userProfile.email)}</p>` : ''}
          </div>
        </section>

        <div class="profile-bento-stats">
          <button type="button" class="profile-stat-card" id="profileStatFavs">
            <span class="profile-stat-label">Любимые треки</span>
            <b>${state.favorites.length}</b>
            <small>Открыть медиатеку ↗</small>
          </button>
          <button type="button" class="profile-stat-card" id="profileStatPlaylists">
            <span class="profile-stat-label">Плейлисты</span>
            <b>${playlists.length}</b>
            <small>Создать новый ＋</small>
          </button>
          <div class="profile-stat-card static">
            <span class="profile-stat-label">Подписки</span>
            <b>${followed.length}</b>
            <small>Исполнители</small>
          </div>
          <button type="button" class="profile-stat-card accent-card" id="profileStatConnect">
            <span class="profile-stat-label">StevsMedia Connect</span>
            <b>${onlineCount} ${pluralizeDevices(onlineCount)}</b>
            <small>${esc(activeDev?.label || 'Подключено · в сети')}</small>
          </button>
        </div>

        ${ecosystemInfographicHtml}

        <div class="profile-toolbar">
          <button type="button" class="profile-icon-btn" id="profileOpenSettingsBtn" title="Настройки" aria-label="Настройки">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"></path></svg>
          </button>
          <button type="button" class="soft-button profile-edit-pill" id="profileEditToggle">${wasEditOpen ? 'Скрыть редактор' : 'Оформить профиль'}</button>
          <button type="button" class="soft-button profile-edit-pill" id="profileAccountBtn">Аккаунт и вход</button>
        </div>

        <form class="profile-edit-panel" id="profileEditPanel" ${wasEditOpen ? '' : 'hidden'}>
          <div class="profile-edit-grid">
            <label><span>Имя профиля</span><input id="editProfileName" type="text" maxlength="28" value="${esc(name)}" required></label>
            <label><span>Подпись / статус</span><input id="editProfileBio" type="text" maxlength="60" value="${esc(userProfile.bio || '')}" placeholder="Например, Midnight Drift & Phonk"></label>
          </div>

          <div class="profile-studio-block">
            <span class="profile-studio-title">Аватар профиля</span>
            <div class="profile-avatar-presets">
              ${AVATAR_PRESETS.map(p => `
                <button type="button" class="profile-preset-thumb ${currentAvatar === p.url ? 'selected' : ''}" data-avatar-preset="${esc(p.url)}" title="${esc(p.label)}">
                  <img src="${esc(p.url)}" alt="${esc(p.label)}">
                  <span>${esc(p.label)}</span>
                </button>`).join('')}
              ${googleMetaAvatar ? `
                <button type="button" class="profile-preset-thumb ${currentAvatar === googleMetaAvatar ? 'selected' : ''}" data-avatar-preset="${esc(googleMetaAvatar)}" title="Фото Google">
                  <img src="${esc(googleMetaAvatar)}" alt="Google">
                  <span>Google</span>
                </button>` : ''}
              <label class="profile-preset-upload" title="Загрузить своё фото">
                <input type="file" id="profileAvatarFileStudio" accept="image/*" hidden>
                <i>＋</i>
                <span>Своё фото</span>
              </label>
            </div>
          </div>

          <div class="profile-studio-block">
            <span class="profile-studio-title">Рамка аватара</span>
            <div class="profile-chip-row">
              ${AVATAR_FRAMES.map(f => `<button type="button" class="profile-style-chip ${frameId === f.id ? 'selected' : ''}" data-avatar-frame="${esc(f.id)}">${esc(f.label)}</button>`).join('')}
            </div>
          </div>

          <div class="profile-studio-block">
            <span class="profile-studio-title">Фон шапки профиля</span>
            <div class="profile-chip-row">
              ${BANNER_PRESETS.map(b => `<button type="button" class="profile-style-chip ${bannerId === b.id ? 'selected' : ''}" data-banner-preset="${esc(b.id)}">${esc(b.label)}</button>`).join('')}
              <label class="profile-style-chip upload-chip">
                <input type="file" id="profileBannerFile" accept="image/*" hidden>
                <span>＋ Свой фон</span>
              </label>
            </div>
          </div>

          <div class="profile-edit-actions">
            ${currentAvatar ? '<button type="button" class="soft-button" id="clearAvatarBtn">Убрать аватар</button>' : ''}
            <button type="button" class="soft-button" id="cancelProfileEdit">Закрыть</button>
            <button type="submit" class="auth-primary-btn small">Сохранить</button>
          </div>
        </form>

        ${buildProfileRecapSectionHtml()}
        ${playlistsHtml}
        ${followingHtml}
        ${recentHtml}
      </div>`;

    const handleAvatarUpload = async e => {
      const file = e.currentTarget.files?.[0];
      if (!file) return;
      try {
        userProfile.avatar = await readImageAsAvatarDataUrl(file);
        saveProfile();
        renderProfilePage();
        toast('Фото профиля обновлено');
      } catch {
        toast('Не удалось загрузить изображение');
      }
    };
    root.querySelector('#profileAvatarFile')?.addEventListener('change', handleAvatarUpload);
    root.querySelector('#profileAvatarFileStudio')?.addEventListener('change', handleAvatarUpload);
    root.querySelector('#profileBannerFile')?.addEventListener('change', async e => {
      const file = e.currentTarget.files?.[0];
      if (!file) return;
      try {
        userProfile.bannerImage = await readImageAsBannerDataUrl(file);
        userProfile.bannerPreset = 'custom';
        saveProfile();
        renderProfilePage();
        toast('Обложка профиля обновлена');
      } catch {
        toast('Не удалось загрузить обложку');
      }
    });

    root.querySelectorAll('[data-avatar-preset]').forEach(btn => {
      btn.onclick = () => {
        userProfile.avatar = btn.dataset.avatarPreset || '';
        saveProfile();
        renderProfilePage();
        toast('Аватар обновлён');
      };
    });
    root.querySelectorAll('[data-avatar-frame]').forEach(btn => {
      btn.onclick = () => {
        userProfile.avatarFrame = btn.dataset.avatarFrame || 'neon';
        saveProfile();
        renderProfilePage();
      };
    });
    root.querySelectorAll('[data-banner-preset]').forEach(btn => {
      btn.onclick = () => {
        userProfile.bannerPreset = btn.dataset.bannerPreset || 'accent';
        saveProfile();
        renderProfilePage();
      };
    });

    root.querySelector('#profileStatFavs')?.addEventListener('click', () => setPage('library'));
    root.querySelector('#profileStatPlaylists')?.addEventListener('click', () => $('#createPlaylist')?.click());
    root.querySelector('#profileStatConnect')?.addEventListener('click', () => $('#connectButton')?.click());
    root.querySelector('#profileOpenSettingsBtn')?.addEventListener('click', () => setPage('settings'));
    root.querySelector('#profileAccountBtn')?.addEventListener('click', () => openAuthModal('signin'));
    root.querySelector('#profileEditToggle')?.addEventListener('click', () => {
      const panel = root.querySelector('#profileEditPanel');
      const btn = root.querySelector('#profileEditToggle');
      if (panel) {
        panel.hidden = !panel.hidden;
        if (btn) btn.textContent = panel.hidden ? 'Оформить профиль' : 'Скрыть редактор';
      }
    });
    root.querySelector('#cancelProfileEdit')?.addEventListener('click', () => {
      const panel = root.querySelector('#profileEditPanel');
      const btn = root.querySelector('#profileEditToggle');
      if (panel) panel.hidden = true;
      if (btn) btn.textContent = 'Оформить профиль';
    });
    root.querySelector('#clearAvatarBtn')?.addEventListener('click', () => {
      userProfile.avatar = '';
      saveProfile();
      renderProfilePage();
      toast('Фото профиля удалено');
    });
    root.querySelector('#profileEditPanel')?.addEventListener('submit', e => {
      e.preventDefault();
      const nextName = (root.querySelector('#editProfileName')?.value || '').trim();
      const nextBio = (root.querySelector('#editProfileBio')?.value || '').trim();
      if (nextName) userProfile.name = nextName;
      userProfile.bio = nextBio;
      userProfile.signedIn = true;
      saveProfile();
      const panel = root.querySelector('#profileEditPanel');
      if (panel) panel.hidden = true;
      renderProfilePage();
      toast('Профиль сохранён');
    });
    root.querySelectorAll('[data-open-recap]').forEach(btn => {
      btn.onclick = () => openRecapStory(btn.dataset.openRecap || 'year');
    });
    root.querySelector('#profileCreatePlBtn')?.addEventListener('click', () => $('#createPlaylist')?.click());
    root.querySelectorAll('[data-open-pl]').forEach(card => {
      card.onclick = e => {
        if (e.target.closest('[data-play-pl]')) return;
        openPlaylistId = card.dataset.openPl;
        setPage('playlist');
      };
    });
    root.querySelectorAll('[data-play-pl]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const pl = playlistById(btn.dataset.playPl);
        const tracks = (pl?.trackIds || []).map(trackById).filter(Boolean);
        if (tracks.length) playTrack(tracks[0].id, tracks, false, { playlistId: pl.id });
      };
    });
    root.querySelectorAll('[data-open-artist]').forEach(card => {
      card.onclick = () => openArtist(card.dataset.openArtist);
    });
    root.querySelectorAll('.profile-recent-list [data-play-track]').forEach(btn => {
      btn.onclick = () => playOrToggle(btn.dataset.playTrack, recentTracks);
    });
    root.querySelectorAll('.profile-recent-list [data-toggle-favorite]').forEach(btn => {
      btn.onclick = () => { toggleFavoriteTrack(btn.dataset.toggleFavorite); renderProfilePage(); };
    });
  }
  window.renderProfilePage = renderProfilePage;

  /* -------------------------------------------------------------------------
   * 5. FULL NEXT-LEVEL SETTINGS PAGE (#page-settings — Photos 6–11)
   * ------------------------------------------------------------------------- */
  function accentNameFor(hex) {
    const clean = String(hex || '').toLowerCase();
    const found = ACCENT_PRESETS.find(p => p.hex === clean);
    return found ? found.name : 'Свой цвет';
  }

  function renderSettingsPage() {
    const root = $('#settingsPageRoot');
    if (!root) return;
    const activeAccent = window.stevsThemeApi?.getAccent?.() || '#e11d48';
    const activeTheme = window.stevsThemeApi?.getTheme?.() || 'obsidian';
    const glassOn = window.stevsThemeApi?.getGlass?.() ?? true;
    const cf = window.stevsCrossfadeApi?.get?.() || { enabled: true, seconds: 5 };
    const scaleSteps = [70, 80, 90, 100, 110, 120, 130];
    const devicesList = window.playbackSyncService?.getDevicesList?.() || [];
    const activeDev = devicesList.find(d => d.isActive) || devicesList[0];
    const onlineDevicesCount = Math.max(1, devicesList.length);
    const stIcons = {
      account: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="8" r="4"></circle><path d="M4.5 20a7.5 7.5 0 0 1 15 0"></path></svg>',
      palette: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"></circle><circle cx="9" cy="10" r="1.2" fill="currentColor"></circle><circle cx="14.5" cy="9" r="1.2" fill="currentColor"></circle><circle cx="15.5" cy="14" r="1.2" fill="currentColor"></circle></svg>',
      scale: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="14" rx="2.5"></rect><path d="M8 21h8M12 18v3"></path></svg>',
      sound: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M11 5 6 9H3v6h3l5 4V5Z"></path><path d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.8a9 9 0 0 1 0 12.4"></path></svg>',
      eq: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 17V7M10 19V5M16 15V9M20 18V6"></path></svg>',
      library: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 5v14M10 5v14M15 6l4.5 12.5"></path></svg>',
      shield: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z"></path></svg>',
      cloud: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 3v12m-4.5-4.5L12 15l4.5-4.5M4 19h16"></path></svg>'
    };
    const miniThemeMock = (cls) => `
      <span class="tm-preview tm-ui-mock ${cls}" aria-hidden="true">
        <span class="tm-mock-side"><i></i><i></i><i></i></span>
        <span class="tm-mock-body">
          <span class="tm-mock-top"></span>
          <span class="tm-mock-cards"><i></i><i></i></span>
          <span class="tm-mock-bar"><i></i></span>
        </span>
      </span>`;

    const langs = window.StevsI18n?.LANGUAGES || [{ code: 'ru', native: 'Русский', name: 'Русский' }];
    const activeLang = window.StevsI18n?.getLang?.() || 'ru';

    root.innerHTML = `
      <div class="settings-page-wrap settings-studio-v2">
        <header class="settings-top-header">
          <div class="settings-top-titles">
            <p class="eyebrow">STEVSMEDIA · СТУДИЯ НАСТРОЕК</p>
            <h1>Настройки</h1>
          </div>
          <label class="settings-search-box">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.8-3.8"></path></svg>
            <input type="search" id="settingsSearchInput" placeholder="Поиск по настройкам…" autocomplete="off">
          </label>
        </header>

        <!-- 1. ACCOUNT, ECOSYSTEM CONNECT & SHIELD -->
        <section class="settings-card settings-card-hero" id="st-sec-account" data-st-group="account" data-settings-section="аккаунт экосистема connect устройства telegram подключение защита shield">
          <div class="settings-card-head">
            <div class="st-card-title-group">
              <span class="st-card-icon">${stIcons.account}</span>
              <div>
                <h2>Аккаунт и подключение</h2>
                <p class="st-card-sub">Профиль и синхронизация устройств</p>
              </div>
            </div>
            <span class="st-live-status-pill"><i aria-hidden="true"></i>${(() => {
              let linkedTg = null;
              try { linkedTg = JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1') || 'null'); } catch {}
              const ecoOn = localStorage.getItem('stevsmedia-eco-connected-v1') === 'true' || Boolean(linkedTg?.id);
              return ecoOn ? `Подключено · ${onlineDevicesCount} устр.` : (userProfile.signedIn ? `В сети · ${onlineDevicesCount} устр.` : 'Гостевой режим');
            })()}</span>
          </div>

          <div class="settings-row settings-account-hero-row">
            <div class="settings-account-mini">
              <span class="settings-avatar-mini">${safeImageUrl(userProfile.avatar) ? `<img src="${esc(safeImageUrl(userProfile.avatar))}" alt="">` : esc((getDisplayName().slice(0, 1) || 'S').toUpperCase())}</span>
              <div>
                <b>${esc(getDisplayName())}</b>
                <small>${esc(userProfile.signedIn ? (userProfile.email || 'Профиль StevsMedia') : 'Профиль устройства · StevsMedia Connect')}</small>
                <small class="st-connect-subline">Активное устройство: ${esc(activeDev?.label || 'Это устройство')}</small>
              </div>
            </div>
            <div class="settings-row-actions">
              <button type="button" class="settings-pill-btn" id="stOpenProfileBtn">Профиль</button>
            </div>
          </div>

          <div class="settings-row st-eco-row">
            ${(() => {
              let linked = null;
              try { linked = JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1') || 'null'); } catch {}
              const isEcoConnected = localStorage.getItem('stevsmedia-eco-connected-v1') === 'true' || Boolean(linked?.id);
              return `
                <div class="st-eco-copy">
                  <b>Подключение к Telegram-боту</b>
                  <small class="st-eco-sub">Синхронизация @StevsMedia_bot, Mini App и «Плейлист Telegram»</small>
                  <span class="st-eco-status-line ${isEcoConnected ? 'is-linked' : ''}" id="stEcoStatusPill">
                    <span class="st-eco-status-dot" aria-hidden="true"></span>
                    <span>${isEcoConnected ? `Подключено${linked?.username ? ` · @${esc(linked.username)}` : ''}` : 'Не подключено'}</span>
                  </span>
                  <small class="st-tg-link-msg" id="stTgLinkMsg" aria-live="polite"></small>
                </div>
                <div class="st-eco-controls">
                  ${
                    isEcoConnected
                      ? `<button type="button" class="st-eco-sync-icon-btn" id="stTgSyncNowBtn" title="Синхронизировать" aria-label="Синхронизировать">
                           <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
                         </button>
                         <button type="button" class="st-eco-disconnect-btn" id="stEcoDisconnectBtn">Отключить</button>`
                      : `<button type="button" class="st-eco-connect-btn" id="stEcoConnectBtn">Подключить</button>`
                  }
                </div>`;
            })()}
          </div>

          <div class="settings-row st-shield-row">
            <div class="st-shield-copy">
              ${(() => {
                const tCfg = getTotpConfig();
                return `
                  <b>Google Authenticator (2FA) <span class="st-shield-pill" id="stTotpStatusPill">${tCfg.enabled ? 'ВКЛЮЧЕНО' : 'ВЫКЛЮЧЕНО'}</span></b>
                  <small>Дополнительная защита аккаунта одноразовым 6-значным TOTP-кодом (Google Authenticator / Apple Пароли / Authy)</small>`;
              })()}
            </div>
            <div class="settings-row-actions">
              <button type="button" class="settings-pill-btn" id="stTotpSetupBtn">${getTotpConfig().enabled ? 'Управление 2FA' : 'Подключить 2FA'}</button>
            </div>
          </div>

          <div class="settings-row st-shield-row">
            <div class="st-shield-copy">
              <b>StevsMedia Shield · Активная защита v2.3.0 <span class="st-shield-pill">ЗАЩИЩЕНО</span></b>
              <small>Шифрование сессии, контроль целостности токенов и мгновенное отключение аккаунта при любой угрозе</small>
            </div>
            <div class="settings-row-actions">
              <button type="button" class="settings-pill-btn st-shield-panic-btn" id="stShieldPanicBtn" ${userProfile.signedIn ? '' : 'disabled'}>Экстренный выход со всех устройств</button>
            </div>
          </div>
        </section>

        <!-- 1B. SPOTIFY-STYLE LANGUAGE PICKER -->
        <section class="settings-card" id="st-sec-language" data-st-group="language" data-settings-section="язык language перевод русский english deutsch français español polski türkçe 日本語 한국어 українська italiano português">
          <div class="settings-row sp-lang-row">
            <div class="sp-lang-row-copy">
              <h2>Язык</h2>
              <small>Выбери язык приложения</small>
            </div>
            <button type="button" class="sp-lang-trigger" id="stLangDropdownBtn" aria-haspopup="listbox" aria-expanded="false" data-no-i18n="true">
              <span id="stLangDropdownLabel">${esc(window.StevsI18n?.formatLanguageLabel?.(activeLang) || 'Русский (Russian)')}</span>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>
            </button>
          </div>
        </section>

        <!-- 2. APPEARANCE, 3 THEMES (OBSIDIAN, GRAPHITE, FROST LIGHT), ACCENT & GLASS -->
        <section class="settings-card" id="st-sec-appearance" data-st-group="appearance" data-settings-section="внешний вид тема светлая тёмная графит цвет акцент стекло палитра">
          <div class="settings-card-head">
            <div class="st-card-title-group">
              <span class="st-card-icon">${stIcons.palette}</span>
              <div>
                <h2>Внешний вид и тема</h2>
                <p class="st-card-sub">3 режима интерфейса, акцентный цвет и матовое стекло</p>
              </div>
            </div>
            <div class="active-color-pill" id="settingsActiveColorPill" title="Текущий акцентный цвет">
              <span class="active-color-dot" id="settingsActiveColorDot" style="background:${esc(activeAccent)}"></span>
              <b id="settingsActiveColorName">${esc(accentNameFor(activeAccent))}</b>
              <code id="settingsActiveColorHex">${esc(activeAccent.toUpperCase())}</code>
            </div>
          </div>

          <div class="theme-mode-cards theme-mode-3 settings-theme-grid" role="group" aria-label="Тема оформления">
            <button type="button" class="theme-mode-card ${activeTheme === 'obsidian' ? 'selected' : ''}" data-st-theme="obsidian">
              ${miniThemeMock('tm-obsidian')}
              <span class="tm-title">Тёмная</span>
              <small class="tm-sub">Obsidian</small>
            </button>
            <button type="button" class="theme-mode-card ${activeTheme === 'graphite' ? 'selected' : ''}" data-st-theme="graphite">
              ${miniThemeMock('tm-graphite')}
              <span class="tm-title">Графит</span>
              <small class="tm-sub">Graphite</small>
            </button>
            <button type="button" class="theme-mode-card ${activeTheme === 'light' ? 'selected' : ''}" data-st-theme="light">
              ${miniThemeMock('tm-light')}
              <span class="tm-title">Светлая</span>
              <small class="tm-sub">Frost Light</small>
            </button>
          </div>

          <div class="settings-accent-row">
            <div class="accent-swatches settings-swatches" role="group" aria-label="Акцентный цвет">
              ${ACCENT_PRESETS.map(p => `
                <button type="button" class="${p.hex === activeAccent.toLowerCase() ? 'selected' : ''}" data-st-accent="${p.hex}" aria-label="${p.name}" title="${p.name} (${p.hex.toUpperCase()})">
                  <span style="background:${p.hex}"></span>
                </button>`).join('')}
              <label class="custom-color-swatch" title="Выбрать любой свой цвет">
                <input type="color" id="settingsCustomAccent" value="${esc(activeAccent)}">
                <span class="custom-color-ring">＋</span>
              </label>
            </div>
          </div>

          <label class="settings-toggle-row" for="settingsGlassToggle">
            <div>
              <b>Эффект матового стекла (Glassmorphism)</b>
              <small>Размытие и стеклянные блики на панелях, плеере и выпадающих меню</small>
            </div>
            <input type="checkbox" id="settingsGlassToggle" ${glassOn ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>
        </section>

        <!-- 3. INTERFACE SCALE -->
        <section class="settings-card" id="st-sec-scale" data-st-group="appearance" data-settings-section="масштаб размер шрифт интерфейс зум">
          <div class="st-card-title-group">
            <span class="st-card-icon">${stIcons.scale}</span>
            <div>
              <h2>Масштаб интерфейса</h2>
              <p class="st-card-sub">Подстрой плотность под экран MacBook или монитор (<kbd>⌘ -</kbd> / <kbd>⌘ +</kbd>)</p>
            </div>
          </div>
          <div class="scale-panel-box">
            <div class="scale-preset-cards">
              <button type="button" class="scale-preset-card ${appPrefs.uiScale <= 90 ? 'selected' : ''}" data-scale-preset="85">
                <div class="scale-wireframe wf-compact"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
                <span>Компактный</span>
              </button>
              <button type="button" class="scale-preset-card ${appPrefs.uiScale > 90 && appPrefs.uiScale < 110 ? 'selected' : ''}" data-scale-preset="100">
                <div class="scale-wireframe wf-default"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
                <span>По умолчанию</span>
              </button>
              <button type="button" class="scale-preset-card ${appPrefs.uiScale >= 110 ? 'selected' : ''}" data-scale-preset="115">
                <div class="scale-wireframe wf-large"><i></i><i></i><i></i><i></i><i></i><i></i></div>
                <span>Крупный</span>
              </button>
            </div>
            <div class="scale-steps-rail">
              ${scaleSteps.map(val => `
                <button type="button" class="scale-step-dot ${appPrefs.uiScale === val ? 'selected' : ''}" data-scale-val="${val}">
                  <i></i><span>${val}%</span>
                </button>`).join('')}
            </div>
            <div class="scale-reset-row">
              <button type="button" class="settings-pill-btn" id="stScaleReset">Сбросить</button>
            </div>
          </div>
        </section>

        <!-- 4. PLAYBACK & AUDIO QUALITY -->
        <section class="settings-card" id="st-sec-audio" data-st-group="audio" data-settings-section="воспроизведение звук кроссфейд плавный переход качество моно громкость">
          <div class="st-card-title-group">
            <span class="st-card-icon">${stIcons.sound}</span>
            <div>
              <h2>Воспроизведение и звук</h2>
              <p class="st-card-sub">Кроссфейд, битрейт, нормализация и каналы</p>
            </div>
          </div>

          <div class="settings-row">
            <div>
              <b>Плавный переход между треками (Crossfade)</b>
              <small>Двухканальное сведение без пауз между треками</small>
            </div>
            <div class="settings-crossfade-inline">
              <input type="range" id="stCrossfadeRange" min="1" max="12" step="1" value="${cf.seconds}">
              <span class="st-mono-val" id="stCrossfadeVal">${cf.seconds} сек.</span>
              <label class="st-switch-only">
                <input type="checkbox" id="stCrossfadeToggle" ${cf.enabled ? 'checked' : ''}>
                <span class="st-switch" aria-hidden="true"></span>
              </label>
            </div>
          </div>

          <label class="settings-toggle-row" for="stExplicitToggle">
            <div>
              <b>Контент для взрослых (Explicit)</b>
              <small>Разрешить контент для взрослых (E)</small>
            </div>
            <input type="checkbox" id="stExplicitToggle" ${appPrefs.explicit !== false ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>

          <label class="settings-toggle-row" for="stAutoplaySimilar">
            <div>
              <b>Музыка нон-стоп</b>
              <small>Никаких перерывов: включать похожие треки, когда очередь закончится</small>
            </div>
            <input type="checkbox" id="stAutoplaySimilar" ${appPrefs.autoplaySimilar ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>

          <div class="st-engine-telemetry" id="stEngineTelemetry">
            <span class="st-engine-dot" id="stEngineDot" aria-hidden="true"></span>
            <div class="st-engine-meta">
              <b id="stEngineTitle">Аудиодвижок StevsMedia</b>
              <small id="stEngineSub">Проверяем подключение и задержку…</small>
            </div>
            <span class="st-engine-ping" id="stEnginePing">— мс</span>
          </div>

          <div class="settings-row">
            <div>
              <b>Качество стриминга и локального аудио</b>
              <small>Приоритет битрейта при воспроизведении</small>
            </div>
            <select class="settings-select" id="stStreamQuality">
              <option value="auto" ${appPrefs.streamQuality === 'auto' ? 'selected' : ''}>Авто</option>
              <option value="high" ${appPrefs.streamQuality === 'high' ? 'selected' : ''}>Высокое (320 кбит/с)</option>
              <option value="lossless" ${appPrefs.streamQuality === 'lossless' ? 'selected' : ''}>Lossless (FLAC / WAV)</option>
            </select>
          </div>

          <label class="settings-toggle-row" for="stNormalizeVolume">
            <div>
              <b>Установить одну громкость для всех треков</b>
              <small>Автоматическая нормализация уровня громкости</small>
            </div>
            <input type="checkbox" id="stNormalizeVolume" ${appPrefs.normalizeVolume ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>

          <div class="settings-row">
            <div>
              <b>Уровень громкости</b>
              <small>Настрой громкость под окружение: «Тихо», «Нормально» или «Громко»</small>
            </div>
            <select class="settings-select" id="stVolumeLevel">
              <option value="quiet" ${appPrefs.volumeLevel === 'quiet' ? 'selected' : ''}>Тихо</option>
              <option value="normal" ${appPrefs.volumeLevel === 'normal' ? 'selected' : ''}>Нормально</option>
              <option value="loud" ${appPrefs.volumeLevel === 'loud' ? 'selected' : ''}>Громко</option>
            </select>
          </div>

          <label class="settings-toggle-row" for="stMonoAudio">
            <div>
              <b>Монозвук</b>
              <small>Одинаковое воспроизведение звука в левом и правом динамике</small>
            </div>
            <input type="checkbox" id="stMonoAudio" ${appPrefs.monoAudio ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>
        </section>

        <!-- 5. LIVE 6-BAND WEB AUDIO EQUALIZER -->
        <section class="settings-card" id="st-sec-eq" data-st-group="audio" data-settings-section="эквалайзер бас частоты eq звук">
          <div class="settings-card-head">
            <div class="st-card-title-group">
              <span class="st-card-icon">${stIcons.eq}</span>
              <div>
                <h2>Эквалайзер</h2>
                <p class="st-card-sub">6-полосная живая кривая Web Audio API</p>
              </div>
            </div>
            <label class="st-switch-only">
              <input type="checkbox" id="stEqToggle" ${appPrefs.eqEnabled ? 'checked' : ''}>
              <span class="st-switch" aria-hidden="true"></span>
            </label>
          </div>
          <div class="eq-studio-box ${appPrefs.eqEnabled ? '' : 'eq-disabled'}" id="stEqBox">
            <div class="eq-studio-top">
              <span class="eq-studio-label">Пресет</span>
              <select class="settings-select" id="stEqPreset">
                ${Object.entries(EQ_PRESETS).map(([key, p]) => `<option value="${key}" ${appPrefs.eqPreset === key ? 'selected' : ''}>${p.label}</option>`).join('')}
                <option value="custom" ${appPrefs.eqPreset === 'custom' ? 'selected' : ''}>Пользовательский</option>
              </select>
              <button type="button" class="settings-pill-btn" id="stEqReset">Сбросить</button>
            </div>
            <div class="eq-canvas-wrap">
              <span class="eq-db-top">+12dB</span>
              <span class="eq-db-bot">-12dB</span>
              <canvas id="stEqCanvas" width="640" height="210" aria-label="График 6-полосного эквалайзера"></canvas>
            </div>
            <div class="eq-freq-labels">
              ${EQ_LABELS.map((lbl, idx) => `<span><b>${lbl}</b><small id="stEqDb${idx}">${appPrefs.eqGains[idx] > 0 ? '+' : ''}${Math.round(appPrefs.eqGains[idx])} dB</small></span>`).join('')}
            </div>
          </div>
        </section>

        <!-- 6. MUSIC MIGRATION & TASTE IMPORT (Spotify / Yandex / Apple / YouTube / Deezer / CSV) -->
        <section class="settings-card" id="st-sec-import" data-st-group="import" data-settings-section="импорт перенос музыки вкусы spotify яндекс музыка apple youtube soundcloud плейлисты миграция csv">
          <div class="settings-card-head">
            <div class="st-card-title-group">
              <span class="st-card-icon">${stIcons.library}</span>
              <div>
                <h2>Перенос коллекции и вкусов</h2>
                <p class="st-card-sub">Перенеси любимые треки и плейлисты из Spotify, Яндекс Музыки, YouTube или CSV — с мгновенной адаптацией рекомендаций</p>
              </div>
            </div>
            <span class="st-import-ready-badge">✓ Готово · 100M+ треков</span>
          </div>

          <div class="st-import-services" id="stImportServices" role="radiogroup" aria-label="Выбор музыкального сервиса">
            <button type="button" class="st-import-svc is-selected" data-import-svc="spotify">
              <span class="st-import-dot" style="background:#1DB954"></span>
              <b>Spotify</b>
              <small>Плейлисты и Exportify CSV</small>
            </button>
            <button type="button" class="st-import-svc" data-import-svc="yandex">
              <span class="st-import-dot" style="background:#FFCC00"></span>
              <b>Яндекс Музыка</b>
              <small>«Мне нравится» и плейлисты</small>
            </button>
            <button type="button" class="st-import-svc" data-import-svc="ytmusic">
              <span class="st-import-dot" style="background:#FF0033"></span>
              <b>YouTube Music</b>
              <small>Плейлисты и лайки</small>
            </button>
            <button type="button" class="st-import-svc" data-import-svc="deezer">
              <span class="st-import-dot" style="background:#A238FF"></span>
              <b>Deezer</b>
              <small>Плейлисты и альбомы</small>
            </button>
            <button type="button" class="st-import-svc" data-import-svc="text">
              <span class="st-import-dot" style="background:#38BDF8"></span>
              <b>CSV / Список</b>
              <small>Любой сервис текстом</small>
            </button>
          </div>

          <div class="st-import-studio">
            <div class="st-import-input-row">
              <input type="url" id="stImportUrlInput" class="st-import-url-input" placeholder="Вставь ссылку на плейлист Spotify (open.spotify.com/playlist/...) или Яндекс Музыки...">
              <button type="button" class="auth-primary-btn small" id="stImportAnalyzeBtn">Найти треки</button>
            </div>
            <div class="st-import-extra-row">
              <button type="button" class="settings-pill-btn" id="stImportCsvBtn">📄 Загрузить CSV / TXT (Exportify)</button>
              <button type="button" class="settings-pill-btn" id="stImportTextToggleBtn">✎ Вставить список треков вручную</button>
              <input type="file" id="stImportCsvFile" accept=".csv,.txt,text/csv,text/plain" hidden>
            </div>
            <div class="st-import-textarea-wrap" id="stImportTextWrap" hidden>
              <textarea id="stImportTextArea" class="st-import-textarea" placeholder="По одному треку на строку (или Exportify CSV):&#10;BONES - Sodium&#10;$uicideboy$ - Paris&#10;Morgenshtern - Cadillac"></textarea>
            </div>
            <div class="st-import-helper-row">
              <small id="stImportHint">Для Spotify «Любимые треки» скопируй их в открытый плейлист (Ctrl+A → в плейлист) или загрузи Exportify CSV. Для Яндекс Музыки вставь ссылку на «Мне нравится» (music.yandex.ru/users/.../playlists/3) или любой публичный плейлист — StevsMedia перенесёт треки и сразу подстроит «Открытия недели» и «Радар новинок».</small>
            </div>
            <div class="st-import-result" id="stImportResult" hidden></div>
          </div>
        </section>

        <!-- 7. PRIVACY, DISPLAY & PROFILE VISIBILITY -->
        <section class="settings-card" id="st-sec-privacy" data-st-group="system" data-settings-section="приватность уведомления вид профиль история">
          <div class="st-card-title-group">
            <span class="st-card-icon">${stIcons.shield}</span>
            <div>
              <h2>Вид, уведомления и приватность</h2>
              <p class="st-card-sub">Контроль истории, панели «Сейчас играет» и уведомлений</p>
            </div>
          </div>

          <label class="settings-toggle-row" for="stShowNowPlaying">
            <div>
              <b>Показывать «Сейчас играет» при запуске трека</b>
              <small>Автоматически разворачивать правую панель при включении музыки</small>
            </div>
            <input type="checkbox" id="stShowNowPlaying" ${appPrefs.showNowPlayingOnPlay ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>

          <label class="settings-toggle-row" for="stTrackNotifications">
            <div>
              <b>Показывать уведомления на Mac при смене трека</b>
              <small>Системное уведомление macOS с названием нового трека</small>
            </div>
            <input type="checkbox" id="stTrackNotifications" ${appPrefs.trackNotifications ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>

          <label class="settings-toggle-row" for="stPrivateSession">
            <div>
              <b>Приватный режим</b>
              <small>Временно не записывать прослушанные треки в историю</small>
            </div>
            <input type="checkbox" id="stPrivateSession" ${appPrefs.privateSession ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>

          <label class="settings-toggle-row" for="stShareListeningActivity">
            <div>
              <b>Показывать историю прослушивания друзьям</b>
              <small>Отключить этот параметр можно в любое время в Настройках.</small>
            </div>
            <input type="checkbox" id="stShareListeningActivity" ${appPrefs.shareListeningActivity && !appPrefs.privateSession ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>

          <label class="settings-toggle-row" for="stProfilePlaylists">
            <div>
              <b>Показывать плейлисты в профиле</b>
              <small>Отображать твои плейлисты на странице профиля</small>
            </div>
            <input type="checkbox" id="stProfilePlaylists" ${appPrefs.profileShowPlaylists ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>

          <label class="settings-toggle-row" for="stProfileRecent">
            <div>
              <b>Показывать недавно прослушано в профиле</b>
              <small>Отображать последние прослушанные треки в профиле</small>
            </div>
            <input type="checkbox" id="stProfileRecent" ${appPrefs.profileShowRecent ? 'checked' : ''}>
            <span class="st-switch" aria-hidden="true"></span>
          </label>
        </section>

        <!-- 8. STORAGE -->
        <section class="settings-card" id="st-sec-storage" data-st-group="system" data-settings-section="хранилище кеш офлайн версия">
          <div class="st-card-title-group">
            <span class="st-card-icon">${stIcons.cloud}</span>
            <div>
              <h2>Хранилище</h2>
              <p class="st-card-sub">Офлайн-кэш и очистка локальных данных</p>
            </div>
          </div>

          <div class="settings-row">
            <div>
              <b>Офлайн-музыка: ${trackCountLabel(offlineTrackIds?.size || 0)}</b>
              <small>Треки, сохранённые в локальном хранилище для прослушивания без сети</small>
            </div>
            <button type="button" class="settings-pill-btn" id="stClearOfflineBtn" ${(offlineTrackIds?.size || 0) ? '' : 'disabled'}>Удалить офлайн-треки</button>
          </div>

          <div class="settings-row">
            <div>
              <b>Кеш истории и временные данные</b>
              <small>Очистить историю недавних прослушиваний и локальный кеш интерфейса</small>
            </div>
            <button type="button" class="settings-pill-btn" id="stClearCacheBtn">Очистить кеш</button>
          </div>

          <div class="settings-update-box mobile-only-updates-box">
            <div class="settings-row">
              <div>
                <b>Обновления StevsMedia</b>
                <small id="stUpdateStatusText">Текущая версия: v2.3.0 · защищено проверкой SHA-256</small>
              </div>
              <div class="settings-row-actions">
                <button type="button" class="auth-primary-btn small" id="stCheckUpdatesBtn">Проверить обновления</button>
                <button type="button" class="settings-pill-btn" id="stInstallUpdateBtn" hidden>Установить (.dmg)</button>
              </div>
            </div>
            <div class="update-progress-wrap" id="stUpdateProgressWrap" hidden>
              <div class="update-progress-track"><span id="stUpdateProgressFill"></span></div>
              <small id="stUpdateProgressLabel">0%</small>
            </div>
          </div>
        </section>
      </div>`;

    wireSettingsEvents(root);
    initEqCanvas(root);
  }
  window.renderSettingsPage = renderSettingsPage;

  function wireSettingsEvents(root) {
    root.querySelector('#settingsSearchInput')?.addEventListener('input', e => {
      const q = e.currentTarget.value.trim().toLocaleLowerCase('ru');
      root.querySelectorAll('.settings-card').forEach(card => {
        if (!q) {
          card.hidden = false;
          return;
        }
        const hay = `${card.dataset.settingsSection || ''} ${card.textContent || ''}`.toLocaleLowerCase('ru');
        card.hidden = !hay.includes(q);
      });
    });

    // Unified Spotify-style Floating Language Menu (body-portal — never clipped!)
    const langTrigger = root.querySelector('#stLangDropdownBtn');
    langTrigger?.addEventListener('click', e => {
      e.stopPropagation();
      window.StevsI18n?.openSpotifyLangMenu?.(langTrigger, (nextCode, meta) => {
        const lbl = root.querySelector('#stLangDropdownLabel');
        if (lbl) lbl.textContent = window.StevsI18n?.formatLanguageLabel?.(meta) || meta?.native || nextCode;
        toast(window.StevsI18n?.formatLanguageLabel?.(meta) || nextCode);
      });
    });

    root.querySelector('#stOpenProfileBtn')?.addEventListener('click', () => setPage('profile'));
    root.querySelector('#stShieldPanicBtn')?.addEventListener('click', async e => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Отзываю все сессии…';
      if (window.stevsShield?.panicSignOutAllDevices) {
        await window.stevsShield.panicSignOutAllDevices();
      }
    });

    // Theme & Live Accent Color
    root.querySelectorAll('[data-st-theme]').forEach(btn => {
      btn.onclick = () => {
        window.stevsThemeApi?.applyTheme(btn.dataset.stTheme, true);
        root.querySelectorAll('[data-st-theme]').forEach(b => b.classList.toggle('selected', b === btn));
        const label = btn.querySelector('.tm-title')?.textContent?.trim() || btn.textContent.trim();
        toast(`Тема: ${label}`);
      };
    });

    const updateActiveColorDisplay = hex => {
      const clean = String(hex || '#e11d48').toLowerCase();
      const dot = root.querySelector('#settingsActiveColorDot');
      const nameEl = root.querySelector('#settingsActiveColorName');
      const hexEl = root.querySelector('#settingsActiveColorHex');
      const picker = root.querySelector('#settingsCustomAccent');
      if (dot) dot.style.background = clean;
      if (nameEl) nameEl.textContent = accentNameFor(clean);
      if (hexEl) hexEl.textContent = clean.toUpperCase();
      if (picker) picker.value = clean;
      root.querySelectorAll('[data-st-accent]').forEach(b => b.classList.toggle('selected', b.dataset.stAccent === clean));
    };

    root.querySelectorAll('[data-st-accent]').forEach(btn => {
      btn.onclick = () => {
        const applied = window.stevsThemeApi?.applyAccent(btn.dataset.stAccent, true) || btn.dataset.stAccent;
        updateActiveColorDisplay(applied);
        toast(`Цвет акцента: ${btn.getAttribute('aria-label')}`);
      };
    });

    root.querySelector('#settingsCustomAccent')?.addEventListener('input', e => {
      const applied = window.stevsThemeApi?.applyAccent(e.currentTarget.value, true) || e.currentTarget.value;
      updateActiveColorDisplay(applied);
    });

    root.querySelector('#settingsGlassToggle')?.addEventListener('change', e => {
      const on = e.currentTarget.checked;
      window.stevsThemeApi?.applyGlass(on, true);
      toast(on ? 'Эффект стекла включён' : 'Эффект стекла выключен');
    });

    // UI Scale
    const setScale = val => {
      appPrefs.uiScale = Math.max(70, Math.min(130, Number(val) || 100));
      savePrefs();
      renderSettingsPage();
    };
    root.querySelectorAll('[data-scale-preset]').forEach(btn => {
      btn.onclick = () => setScale(btn.dataset.scalePreset);
    });
    root.querySelectorAll('[data-scale-val]').forEach(btn => {
      btn.onclick = () => setScale(btn.dataset.scaleVal);
    });
    root.querySelector('#stScaleReset')?.addEventListener('click', () => setScale(100));

    // Live Audio Engine Telemetry & Ping Infographic
    void (async () => {
      const dot = root.querySelector('#stEngineDot');
      const titleEl = root.querySelector('#stEngineTitle');
      const subEl = root.querySelector('#stEngineSub');
      const pingEl = root.querySelector('#stEnginePing');
      if (!titleEl || !subEl || !pingEl) return;
      const t0 = performance.now();
      const apiBase = (typeof window.stevsResolveMusicApiBase === 'function' ? await window.stevsResolveMusicApiBase() : '') || '';
      const ms = Math.max(1, Math.round(performance.now() - t0));
      if (apiBase) {
        const isEmbedded = apiBase.includes(':4381');
        if (dot) dot.classList.add('is-online');
        titleEl.textContent = isEmbedded ? 'Встроенный движок · Автономный режим' : 'Облачный поток · Полноразмерный';
        subEl.textContent = isEmbedded ? 'Opus 160 кбит/с · Без 30-сек обрывов · Работает без сервера' : 'Глобальный каталог 100M+ треков · Активный HTTPS-канал';
        pingEl.textContent = `${ms} мс`;
      } else {
        titleEl.textContent = 'Резервный режим (превью 30 сек)';
        subEl.textContent = 'Нет связи с аудиосервером — проверь интернет или открой приложение на ПК';
        pingEl.textContent = 'Офлайн';
      }
    })();

    // Crossfade
    const cfRange = root.querySelector('#stCrossfadeRange');
    const cfVal = root.querySelector('#stCrossfadeVal');
    const cfToggle = root.querySelector('#stCrossfadeToggle');
    cfRange?.addEventListener('input', e => {
      const sec = Number(e.currentTarget.value);
      if (cfVal) cfVal.textContent = `${sec} сек.`;
      window.stevsCrossfadeApi?.set({ seconds: sec });
    });
    cfToggle?.addEventListener('change', e => {
      const on = e.currentTarget.checked;
      window.stevsCrossfadeApi?.set({ enabled: on });
      toast(on ? `Плавный переход включён (${cfRange?.value || 5} сек.)` : 'Плавный переход выключен');
    });

    // Audio toggles & selects
    root.querySelector('#stExplicitToggle')?.addEventListener('change', e => {
      appPrefs.explicit = Boolean(e.currentTarget.checked);
      savePrefs();
      window.dispatchEvent(new CustomEvent('stevsmedia:prefs-changed', { detail: { explicit: appPrefs.explicit } }));
      toast(appPrefs.explicit ? 'Контент Explicit разрешён' : 'Треки с пометкой E скрываются');
    });
    root.querySelector('#stAutoplaySimilar')?.addEventListener('change', e => {
      appPrefs.autoplaySimilar = e.currentTarget.checked;
      savePrefs();
    });
    root.querySelector('#stStreamQuality')?.addEventListener('change', e => {
      appPrefs.streamQuality = e.currentTarget.value;
      savePrefs();
      toast('Качество воспроизведения обновлено');
    });
    root.querySelector('#stNormalizeVolume')?.addEventListener('change', e => {
      appPrefs.normalizeVolume = e.currentTarget.checked;
      savePrefs();
    });
    root.querySelector('#stVolumeLevel')?.addEventListener('change', e => {
      appPrefs.volumeLevel = e.currentTarget.value;
      savePrefs();
    });
    root.querySelector('#stMonoAudio')?.addEventListener('change', e => {
      appPrefs.monoAudio = e.currentTarget.checked;
      savePrefs();
      toast(appPrefs.monoAudio ? 'Монозвук включён' : 'Стереозвук включён');
    });

    // Music Migration & Full Global Collection Import (Spotify / Yandex Music / YouTube Music / Deezer / CSV)
    let selectedImportSvc = 'spotify';
    const svcNames = { spotify: 'Spotify', yandex: 'Яндекс Музыка', ytmusic: 'YouTube Music', deezer: 'Deezer', text: 'CSV / Список' };
    const importPlaceholders = {
      spotify: 'https://open.spotify.com/playlist/... или загрузи CSV из Exportify',
      yandex: 'https://music.yandex.ru/users/логин/playlists/3 («Мне нравится») или любой плейлист',
      ytmusic: 'https://music.youtube.com/playlist?list=...',
      deezer: 'https://www.deezer.com/playlist/...',
      text: 'Вставь список треков в поле ниже или загрузи CSV / TXT'
    };
    const importUrlInput = root.querySelector('#stImportUrlInput');
    const importTextWrap = root.querySelector('#stImportTextWrap');
    const importTextArea = root.querySelector('#stImportTextArea');
    const importCsvFile = root.querySelector('#stImportCsvFile');
    const importResultBox = root.querySelector('#stImportResult');

    root.querySelectorAll('[data-import-svc]').forEach(btn => {
      btn.onclick = () => {
        selectedImportSvc = btn.dataset.importSvc || 'spotify';
        root.querySelectorAll('[data-import-svc]').forEach(b => b.classList.toggle('is-selected', b === btn));
        if (importUrlInput) importUrlInput.placeholder = importPlaceholders[selectedImportSvc] || 'Вставь ссылку на плейлист…';
        if (selectedImportSvc === 'text' && importTextWrap) {
          importTextWrap.hidden = false;
          importTextArea?.focus();
        }
      };
    });

    root.querySelector('#stImportTextToggleBtn')?.addEventListener('click', () => {
      if (!importTextWrap) return;
      importTextWrap.hidden = !importTextWrap.hidden;
      if (!importTextWrap.hidden) importTextArea?.focus();
    });

    root.querySelector('#stImportCsvBtn')?.addEventListener('click', () => importCsvFile?.click());
    importCsvFile?.addEventListener('change', async (ev) => {
      const f = ev.currentTarget.files?.[0];
      if (!f) return;
      const text = await f.text().catch(() => '');
      if (importTextWrap) importTextWrap.hidden = false;
      if (importTextArea) importTextArea.value = text.slice(0, 120000);
      ev.currentTarget.value = '';
      toast(`Файл «${f.name}» загружен — нажми «Найти треки»`);
      root.querySelector('#stImportAnalyzeBtn')?.click();
    });

    const renderImportAnalysisResult = (data) => {
      if (!importResultBox) return;
      importResultBox.hidden = false;
      const topArtists = Array.isArray(data.topArtists) ? data.topArtists : [];
      const resolvedTracks = Array.isArray(data.tracks) ? data.tracks : [];
      const previewRows = resolvedTracks.slice(0, 8).map(tr => `
        <div class="st-import-preview-row">
          ${tr.cover ? `<img src="${esc(tr.cover)}" alt="" loading="lazy">` : ''}
          <b>${esc(tr.title || 'Трек')}</b>
          <small>${esc(tr.artist || '')}</small>
        </div>`).join('');
      importResultBox.innerHTML = `
        <div class="st-import-result-card">
          <div class="st-import-result-head">
            <div>
              <span class="st-import-res-badge">${esc(data.platform || svcNames[selectedImportSvc] || 'Импорт')}</span>
              <b>${esc(data.title || 'Импортированная коллекция')}</b>
              <small>Найдено и готово к прослушиванию: ${resolvedTracks.length} из ${Number(data.totalTracks) || resolvedTracks.length} треков</small>
            </div>
            <button type="button" class="auth-primary-btn small" id="stImportCommitBtn">Перенести (${resolvedTracks.length})</button>
          </div>
          ${topArtists.length ? `<div class="st-import-chips">${topArtists.slice(0, 12).map(a => `<span>${esc(a.name)}</span>`).join('')}</div>` : ''}
          <div class="st-import-dest-checks">
            <label><input type="checkbox" id="stImportToFavs" checked> Добавить все в «Любимые треки»</label>
            <label><input type="checkbox" id="stImportToPl" checked> Создать плейлист</label>
            <label><input type="checkbox" id="stImportAdaptTaste" checked> Адаптировать «Открытия недели», «Радар» и Главную</label>
          </div>
          ${previewRows ? `<div class="st-import-preview-list">${previewRows}${resolvedTracks.length > 8 ? `<div class="st-import-preview-row"><small style="margin-left:0">…и ещё ${resolvedTracks.length - 8} треков</small></div>` : ''}</div>` : ''}
        </div>`;
      importResultBox.querySelector('#stImportCommitBtn')?.addEventListener('click', async () => {
        const commitBtn = importResultBox.querySelector('#stImportCommitBtn');
        const addToFavorites = Boolean(importResultBox.querySelector('#stImportToFavs')?.checked);
        const createPlaylist = Boolean(importResultBox.querySelector('#stImportToPl')?.checked);
        const adaptTaste = Boolean(importResultBox.querySelector('#stImportAdaptTaste')?.checked);
        if (commitBtn) { commitBtn.disabled = true; commitBtn.textContent = 'Переносим…'; }
        try {
          if (typeof window.stevsImportTracksToLibrary === 'function') {
            const out = await window.stevsImportTracksToLibrary({
              tracks: resolvedTracks,
              topArtists,
              service: selectedImportSvc,
              platform: data.platform || svcNames[selectedImportSvc] || 'Импорт',
              title: data.title || `Импорт (${svcNames[selectedImportSvc] || 'Музыка'})`,
              cover: data.cover || '',
              addToFavorites,
              createPlaylist,
              adaptTaste
            });
            toast(`Перенесено ${out.importedCount} треков! ${addToFavorites ? 'Добавлено в Любимые. ' : ''}${adaptTaste ? 'Рекомендации обновлены под твой вкус!' : ''}`);
          }
          if (commitBtn) commitBtn.textContent = '✓ Перенесено в медиатеку';
        } catch (err) {
          if (commitBtn) { commitBtn.disabled = false; commitBtn.textContent = `Перенести (${resolvedTracks.length})`; }
          toast(err?.message || 'Не удалось сохранить коллекцию');
        }
      });
    };

    root.querySelector('#stImportAnalyzeBtn')?.addEventListener('click', async () => {
      const url = (importUrlInput?.value || '').trim();
      const textList = (importTextArea?.value || '').trim();
      if (!url && !textList) {
        toast('Вставь ссылку на плейлист, загрузи CSV или вставь список треков');
        importUrlInput?.focus();
        return;
      }
      if (importResultBox) {
        importResultBox.hidden = false;
        importResultBox.innerHTML = '<div class="st-import-loading">⏳ Ищем все треки в глобальном каталоге StevsMedia (это займёт пару секунд)…</div>';
      }
      try {
        // Prefer embedded local Desktop music engine first (runs on user's own IP -> works with Yandex Music in CIS without geo-block!)
        const apiBase = (typeof window.stevsResolveMusicApiBase === 'function' ? await window.stevsResolveMusicApiBase() : '') || (await discoverReachableBotApiBase());
        if (!apiBase) throw new Error('Сервис импорта временно недоступен — проверь подключение к интернету.');
        const res = await fetch(`${apiBase}/api/import/analyze`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, textList, service: selectedImportSvc })
        });
        const j = await res.json().catch(() => null);
        if (!res.ok || !j?.ok) throw new Error(j?.error || 'Не удалось разобрать плейлист.');
        renderImportAnalysisResult(j);
      } catch (err) {
        if (importResultBox) {
          importResultBox.innerHTML = `<div class="st-import-loading">⚠️ ${esc(err?.message || 'Ошибка анализа')}</div>`;
        }
      }
    });

    // Authoritative sync of Telegram Bot connection status (prevents Web <-> Mini App desync!)
    void (async () => {
      try {
        const apiBase = await discoverReachableBotApiBase();
        if (!apiBase) return;
        const headers = {};
        const sess = window.stevsCloudAuth?.getSession?.();
        const devTok = localStorage.getItem('stevsmedia-eco-device-token-v1') || '';
        if (sess?.access_token) headers.Authorization = `Bearer ${sess.access_token}`;
        if (devTok) headers['X-Eco-Device-Token'] = devTok;
        if (!headers.Authorization && !headers['X-Eco-Device-Token']) return;
        const r = await fetch(`${apiBase}/api/ecosystem/me`, { headers });
        const j = await r.json().catch(() => null);
        if (!r.ok || !j?.ok) return;
        const curLocal = localStorage.getItem('stevsmedia-eco-connected-v1') === 'true';
        if (j.ecoConnected && j.telegramUser?.id) {
          localStorage.setItem('stevsmedia-eco-connected-v1', 'true');
          localStorage.setItem('stevsmedia-linked-tg-v1', JSON.stringify(j.telegramUser));
          if (sess?.user?.id) localStorage.setItem('stevsmedia-linked-tg-owner-v1', sess.user.id);
          if (Array.isArray(j.telegramDownloads)) {
            window.stevsMergeTelegramDownloads?.(j.telegramDownloads, j.apiUrl || apiBase, j.playlists || []);
          }
          if (!curLocal) renderSettingsPage();
        } else if (j.ecoConnected === false && curLocal) {
          window.stevsDisconnectTelegramLocal?.();
          renderSettingsPage();
        }
      } catch {}
    })();

    // Privacy & Display
    root.querySelector('#stShowNowPlaying')?.addEventListener('change', e => {
      appPrefs.showNowPlayingOnPlay = e.currentTarget.checked;
      savePrefs();
    });
    root.querySelector('#stTrackNotifications')?.addEventListener('change', async e => {
      const want = e.currentTarget.checked;
      if (want && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch {}
      }
      appPrefs.trackNotifications = want;
      savePrefs();
    });
    root.querySelector('#stPrivateSession')?.addEventListener('change', e => {
      appPrefs.privateSession = e.currentTarget.checked;
      savePrefs();
      toast(appPrefs.privateSession ? 'Приватный режим включён' : 'Приватный режим выключен');
    });
    root.querySelector('#stShareListeningActivity')?.addEventListener('change', e => {
      appPrefs.shareListeningActivity = e.currentTarget.checked;
      if (appPrefs.shareListeningActivity && appPrefs.privateSession) {
        appPrefs.privateSession = false;
        const priv = root.querySelector('#stPrivateSession');
        if (priv) priv.checked = false;
      }
      savePrefs();
      toast(appPrefs.shareListeningActivity ? 'История прослушивания для друзей включена' : 'История прослушивания скрыта');
    });
    root.querySelector('#stProfilePlaylists')?.addEventListener('change', e => {
      appPrefs.profileShowPlaylists = e.currentTarget.checked;
      savePrefs();
    });
    root.querySelector('#stProfileRecent')?.addEventListener('change', e => {
      appPrefs.profileShowRecent = e.currentTarget.checked;
      savePrefs();
    });

    // Ecosystem Connect / Disconnect + Sync
    const ecoConnectBtn = root.querySelector('#stEcoConnectBtn');
    const ecoDisconnectBtn = root.querySelector('#stEcoDisconnectBtn');
    const tgSyncBtn = root.querySelector('#stTgSyncNowBtn');
    const tgMsgEl = root.querySelector('#stTgLinkMsg');

    ecoConnectBtn?.addEventListener('click', async () => {
      ecoConnectBtn.disabled = true;
      if (tgMsgEl) tgMsgEl.textContent = 'Подключаю…';
      const apiBase = await discoverReachableBotApiBase();
      if (!apiBase) {
        ecoConnectBtn.disabled = false;
        window.open('https://t.me/StevsMedia_bot?start=connect_eco', '_blank', 'noopener');
        if (tgMsgEl) tgMsgEl.textContent = 'Нажми «Запустить» в @StevsMedia_bot и перейди по кнопке подключения.';
        return;
      }
      try {
        const cloud = window.stevsCloudAuth;
        const sess = cloud?.getSession?.();
        const usr = cloud?.getUser?.() || sess?.user;
        const devLabel = window.stevsmediaDesktop
          ? (window.stevsmediaDesktop.platform === 'win32' ? 'Windows · StevsMedia' : 'MacBook · StevsMedia')
          : 'Веб-плеер · StevsMedia';
        const res = await fetch(`${apiBase}/api/ecosystem/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            platform: window.stevsmediaDesktop ? 'desktop' : 'web',
            deviceLabel: devLabel,
            lang: window.StevsI18n?.getLang?.() || 'ru',
            userId: usr?.id || '',
            email: usr?.email || userProfile.email || '',
            supabaseSession: sess?.access_token && usr?.id
              ? {
                  email: usr.email || '',
                  userId: usr.id,
                  accessToken: sess.access_token,
                  refreshToken: sess.refresh_token || '',
                  expiresAt: Number(sess.expires_at) || Math.floor(Date.now() / 1000) + 3500,
                }
              : null,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
        if (data.botDeepLink) {
          window.open(data.botDeepLink, '_blank', 'noopener');
        }
        if (tgMsgEl) tgMsgEl.textContent = 'Нажми «Запустить» в @StevsMedia_bot…';

        let attempts = 0;
        const pollTimer = setInterval(async () => {
          attempts++;
          if (attempts > 90) { clearInterval(pollTimer); return; }
          try {
            const stRes = await fetch(`${apiBase}/api/ecosystem/status?token=${encodeURIComponent(data.token)}`);
            const stData = await stRes.json().catch(() => ({}));
            if (stData.status === 'linked' || stData.status === 'connected') {
              clearInterval(pollTimer);
              try {
                localStorage.setItem('stevsmedia-eco-connected-v1', 'true');
                if (stData.deviceToken) localStorage.setItem('stevsmedia-eco-device-token-v1', stData.deviceToken);
                if (stData.telegramUser) {
                  localStorage.setItem('stevsmedia-linked-tg-v1', JSON.stringify(stData.telegramUser));
                  localStorage.setItem('stevsmedia-linked-tg-owner-v1', window.stevsCloudAuth?.getUser?.()?.id || '');
                }
                if (stData.apiUrl) localStorage.setItem('stevsmedia-tg-api-url-v1', stData.apiUrl.replace(/\/+$/, ''));
                if (Array.isArray(stData.telegramDownloads) && stData.telegramDownloads.length && localStorage.getItem('stevsmedia-telegram-saved-v1') === null) {
                  localStorage.setItem('stevsmedia-telegram-saved-v1', 'true');
                }
              } catch {}
              if (stData.appLanguage && window.StevsI18n?.getLang?.() !== stData.appLanguage) {
                window.StevsI18n?.setLang?.(stData.appLanguage);
              }
              window.stevsMergeTelegramDownloads?.(stData.telegramDownloads || [], stData.telegramUser || null);
              window.stevsMergeBotPlaylists?.(stData.playlists || []);
              window.dispatchEvent(new CustomEvent('stevsmedia:telegram-linked', { detail: stData }));
              toast('✅ Подключено');
              renderSettingsPage();
            } else if (stData.status === 'expired') {
              clearInterval(pollTimer);
            }
          } catch {}
        }, 1200);
      } catch (err) {
        if (tgMsgEl) tgMsgEl.textContent = `Открываю @StevsMedia_bot…`;
        window.open('https://t.me/StevsMedia_bot?start=connect_eco', '_blank', 'noopener');
      } finally {
        ecoConnectBtn.disabled = false;
      }
    });

    ecoDisconnectBtn?.addEventListener('click', async () => {
      const apiBase = (await discoverReachableBotApiBase()) || resolveBotApiBase();
      if (apiBase) {
        const sess = window.stevsCloudAuth?.getSession?.();
        const deviceToken = localStorage.getItem('stevsmedia-eco-device-token-v1') || '';
        const bearer = sess?.access_token || deviceToken;
        if (bearer) {
          await fetch(`${apiBase}/api/ecosystem/disconnect`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bearer}` },
            body: JSON.stringify({}),
          }).catch(() => {});
        }
      }
      if (typeof window.stevsDisconnectTelegramLocal === 'function') {
        window.stevsDisconnectTelegramLocal();
      } else {
        try {
          localStorage.removeItem('stevsmedia-eco-connected-v1');
          localStorage.removeItem('stevsmedia-eco-device-token-v1');
          localStorage.removeItem('stevsmedia-linked-tg-v1');
          localStorage.removeItem('stevsmedia-linked-tg-owner-v1');
          localStorage.removeItem('stevsmedia-telegram-downloads-v1');
          localStorage.removeItem('stevsmedia-telegram-saved-v1');
        } catch {}
        window.stevsMergeTelegramDownloads?.([], null);
      }
      toast('Отключено');
      renderSettingsPage();
    });

    tgSyncBtn?.addEventListener('click', async () => {
      if (tgMsgEl) tgMsgEl.textContent = 'Синхронизация…';
      const count = await (window.stevsPullTelegramDownloads?.() ?? Promise.resolve(-1));
      if (count >= 0) {
        if (tgMsgEl) tgMsgEl.textContent = `Синхронизировано (${count} тр.)`;
        toast(`Синхронизировано (${count} тр.)`);
      } else {
        if (tgMsgEl) tgMsgEl.textContent = 'Сервер бота недоступен.';
      }
    });

    // Real Google Authenticator (2FA TOTP) Setup & Management Modal
    root.querySelector('#stTotpSetupBtn')?.addEventListener('click', () => openTotpSetupModal());

    // Storage & Updates
    root.querySelector('#stClearOfflineBtn')?.addEventListener('click', async () => {
      const ids = [...(offlineTrackIds || [])];
      for (const id of ids) {
        const t = trackById(id);
        if (t && typeof removeTrackOffline === 'function') await removeTrackOffline(t);
      }
      renderSettingsPage();
      toast('Все офлайн-треки удалены');
    });
    root.querySelector('#stClearCacheBtn')?.addEventListener('click', () => {
      localStorage.removeItem('stevsmedia-recently-played-v1');
      if (typeof renderHomeRails === 'function') renderHomeRails();
      toast('Кеш и история очищены');
    });

    let latestReleasePayload = null;
    const checkBtn = root.querySelector('#stCheckUpdatesBtn');
    const installBtn = root.querySelector('#stInstallUpdateBtn');
    const statusText = root.querySelector('#stUpdateStatusText');

    async function runUpdateCheck() {
      if (!statusText) return;
      if (!window.stevsmediaDesktop?.checkForUpdates) {
        statusText.textContent = 'Проверка обновлений доступна в десктопном приложении macOS.';
        return;
      }
      if (checkBtn) checkBtn.disabled = true;
      statusText.textContent = 'Проверяю обновления StevsMedia…';
      try {
        const res = await window.stevsmediaDesktop.checkForUpdates();
        if (res?.hasUpdate) {
          latestReleasePayload = res;
          statusText.textContent = `Доступна новая версия v${res.latestVersion} (установлена v${res.currentVersion})`;
          if (installBtn) installBtn.hidden = false;
        } else {
          statusText.textContent = `Установлена актуальная версия v${res?.currentVersion || '2.3.0'}`;
          if (installBtn) installBtn.hidden = true;
        }
      } catch (err) {
        statusText.textContent = `Не удалось проверить обновления: ${err?.message || 'ошибка сети'}`;
      } finally {
        if (checkBtn) checkBtn.disabled = false;
      }
    }
    window.stevsTriggerUpdateCheck = runUpdateCheck;

    checkBtn?.addEventListener('click', runUpdateCheck);
    installBtn?.addEventListener('click', async () => {
      if (!latestReleasePayload || !window.stevsmediaDesktop?.downloadAndOpenUpdate) return;
      installBtn.disabled = true;
      const wrap = root.querySelector('#stUpdateProgressWrap');
      if (wrap) wrap.hidden = false;
      try {
        await window.stevsmediaDesktop.downloadAndOpenUpdate(latestReleasePayload);
      } catch (err) {
        toast(err?.message || 'Ошибка загрузки обновления');
      } finally {
        installBtn.disabled = false;
      }
    });
  }

  /* -------------------------------------------------------------------------
   * 6. INTERACTIVE 6-BAND SPLINE EQUALIZER CANVAS (Photo 10, Web Audio Live!)
   * ------------------------------------------------------------------------- */
  function initEqCanvas(root) {
    const canvas = root.querySelector('#stEqCanvas');
    const eqToggle = root.querySelector('#stEqToggle');
    const eqBox = root.querySelector('#stEqBox');
    const eqPreset = root.querySelector('#stEqPreset');
    const eqReset = root.querySelector('#stEqReset');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let draggingIdx = -1;

    function getPoints(w, h) {
      const padX = 36, padY = 24;
      const usableW = w - padX * 2;
      const usableH = h - padY * 2;
      return appPrefs.eqGains.map((g, i) => ({
        x: padX + (i / (EQ_FREQS.length - 1)) * usableW,
        y: padY + ((12 - g) / 24) * usableH
      }));
    }

    function drawEq() {
      if (!canvas.isConnected) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, canvas.clientWidth || 640);
      const h = Math.max(150, canvas.clientHeight || 210);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const accent = window.stevsThemeApi?.getAccent?.() || '#e11d48';
      const pts = getPoints(w, h);
      const midY = h / 2;

      // Subtle grid lines (adapts to Light & Dark modes)
      const isLight = document.body.dataset.themeMode === 'light';
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, midY);
      ctx.lineTo(w - 20, midY);
      ctx.stroke();

      pts.forEach(p => {
        ctx.beginPath();
        ctx.moveTo(p.x, 14);
        ctx.lineTo(p.x, h - 14);
        ctx.stroke();
      });

      // Smooth Catmull-Rom / quadratic spline path
      const traceSpline = () => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 0; i < pts.length - 1; i++) {
          const xc = (pts[i].x + pts[i + 1].x) / 2;
          const yc = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
      };

      // Glowing gradient fill under curve
      traceSpline();
      ctx.lineTo(pts[pts.length - 1].x, h - 14);
      ctx.lineTo(pts[0].x, h - 14);
      ctx.closePath();
      const fillGrad = ctx.createLinearGradient(0, 16, 0, h - 14);
      fillGrad.addColorStop(0, `${accent}70`);
      fillGrad.addColorStop(0.65, `${accent}24`);
      fillGrad.addColorStop(1, `${accent}00`);
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Bright accent spline stroke
      traceSpline();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.shadowColor = `${accent}aa`;
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Draggable white glowing control nodes
      pts.forEach((p, idx) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, draggingIdx === idx ? 7.5 : 5.8, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = accent;
        ctx.stroke();

        const lbl = root.querySelector(`#stEqDb${idx}`);
        if (lbl) {
          const val = Math.round(appPrefs.eqGains[idx]);
          lbl.textContent = `${val > 0 ? '+' : ''}${val} dB`;
        }
      });
    }

    function pointerToGain(clientY) {
      const rect = canvas.getBoundingClientRect();
      const padY = 24;
      const ratio = (clientY - rect.top - padY) / Math.max(1, rect.height - padY * 2);
      return Math.max(-12, Math.min(12, Math.round((12 - ratio * 24) * 2) / 2));
    }

    canvas.addEventListener('pointerdown', e => {
      if (!appPrefs.eqEnabled) {
        appPrefs.eqEnabled = true;
        if (eqToggle) eqToggle.checked = true;
        eqBox?.classList.remove('eq-disabled');
      }
      const rect = canvas.getBoundingClientRect();
      const pts = getPoints(rect.width, rect.height);
      const lx = e.clientX - rect.left;
      let nearest = 0, minDist = Infinity;
      pts.forEach((p, i) => {
        const d = Math.abs(p.x - lx);
        if (d < minDist) { minDist = d; nearest = i; }
      });
      draggingIdx = nearest;
      canvas.setPointerCapture?.(e.pointerId);
      appPrefs.eqGains[draggingIdx] = pointerToGain(e.clientY);
      appPrefs.eqPreset = 'custom';
      if (eqPreset) eqPreset.value = 'custom';
      savePrefs();
      drawEq();
    });

    canvas.addEventListener('pointermove', e => {
      if (draggingIdx < 0) return;
      appPrefs.eqGains[draggingIdx] = pointerToGain(e.clientY);
      appPrefs.eqPreset = 'custom';
      if (eqPreset) eqPreset.value = 'custom';
      applyAudioGraphPrefs();
      drawEq();
    });

    const stopDrag = () => {
      if (draggingIdx < 0) return;
      draggingIdx = -1;
      savePrefs();
      drawEq();
    };
    canvas.addEventListener('pointerup', stopDrag);
    canvas.addEventListener('pointercancel', stopDrag);

    eqToggle?.addEventListener('change', e => {
      appPrefs.eqEnabled = e.currentTarget.checked;
      eqBox?.classList.toggle('eq-disabled', !appPrefs.eqEnabled);
      savePrefs();
      drawEq();
      toast(appPrefs.eqEnabled ? 'Эквалайзер включён' : 'Эквалайзер выключен');
    });

    eqPreset?.addEventListener('change', e => {
      const key = e.currentTarget.value;
      appPrefs.eqPreset = key;
      if (EQ_PRESETS[key]) {
        appPrefs.eqGains = [...EQ_PRESETS[key].gains];
        appPrefs.eqEnabled = true;
        if (eqToggle) eqToggle.checked = true;
        eqBox?.classList.remove('eq-disabled');
      }
      savePrefs();
      drawEq();
    });

    eqReset?.addEventListener('click', () => {
      appPrefs.eqPreset = 'flat';
      appPrefs.eqGains = [0, 0, 0, 0, 0, 0];
      if (eqPreset) eqPreset.value = 'flat';
      savePrefs();
      drawEq();
      toast('Эквалайзер сброшен');
    });

    window.addEventListener('stevsmedia:accent-change', drawEq);
    window.addEventListener('stevsmedia:theme-change', drawEq);
    window.addEventListener('resize', drawEq);
    drawEq();
  }

  // Forward Electron update progress into Settings page bar too
  window.stevsmediaDesktop?.onUpdateProgress?.(progress => {
    const wrap = $('#stUpdateProgressWrap');
    const fill = $('#stUpdateProgressFill');
    const lbl = $('#stUpdateProgressLabel');
    if (wrap) wrap.hidden = false;
    const pct = Math.max(0, Math.min(100, Number(progress?.percent) || 0));
    if (fill) fill.style.width = `${pct}%`;
    if (lbl) lbl.textContent = `${pct}%`;
  });

  // Boot sync & Spotify-style Auth Gate + Guest Bar bindings
  $('#authGateClose')?.addEventListener('click', () => $('#authGateDialog')?.close());
  $('#authGateDialog')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.close();
  });
  $('#authGateGoogleBtn')?.addEventListener('click', () => {
    $('#authGateDialog')?.close();
    openAuthModal('signin');
    void startGoogleAuthFlow();
  });
  $('#authGateGmailBtn')?.addEventListener('click', () => {
    $('#authGateDialog')?.close();
    openAuthModal('signup');
    otpSent = false;
    authStep = 'email-otp';
    authStatusMsg = '';
    renderAuthModal();
  });
  $('#authGateSignInLink')?.addEventListener('click', () => {
    $('#authGateDialog')?.close();
    openAuthModal('signin');
  });
  $('#guestHeaderSignup')?.addEventListener('click', () => openAuthModal('signup'));
  $('#guestHeaderLogin')?.addEventListener('click', () => openAuthModal('signin'));
  $('#guestBarSignupBtn')?.addEventListener('click', () => openAuthModal('signup'));
  $('#guestBarGoogleBtn')?.addEventListener('click', () => {
    openAuthModal('signin');
    void startGoogleAuthFlow();
  });
  window.addEventListener('stevsmedia:auth-changed', () => {
    syncGuestAuthUI();
    if (isStevsAuthenticated() && $('#authGateDialog')?.open) {
      $('#authGateDialog').close();
    }
  });

  window.addEventListener('stevsmedia:profile-synced', () => {
    try {
      const fresh = JSON.parse(localStorage.getItem('stevsmedia-user-profile-v1') || '{}');
      if (fresh && typeof fresh === 'object') {
        if (fresh.avatar) userProfile.avatar = fresh.avatar;
        if (fresh.username) userProfile.username = fresh.username;
      }
    } catch {}
    syncProfileAvatarUI();
    if ($('#page-profile')?.classList.contains('active')) renderProfilePage();
  });

  async function completeIncomingEcoConnect(token, apiOverride = '') {
    if (!token) return false;
    const apiBase = String(apiOverride || (await discoverReachableBotApiBase()) || resolveBotApiBase() || '').replace(/\/+$/, '');
    if (!apiBase) return false;
    try {
      const cloud = window.stevsCloudAuth;
      const sess = cloud?.getSession?.();
      const usr = cloud?.getUser?.() || sess?.user;
      const devLabel = window.stevsmediaDesktop
        ? (window.stevsmediaDesktop.platform === 'win32' ? 'Windows · StevsMedia' : 'MacBook · StevsMedia')
        : 'Website · StevsMedia';
      const res = await fetch(`${apiBase}/api/ecosystem/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          email: usr?.email || userProfile.email || '',
          displayName: getDisplayName(),
          deviceLabel: devLabel,
          supabaseSession: sess?.access_token && usr?.id
            ? {
                email: usr.email || '',
                userId: usr.id,
                accessToken: sess.access_token,
                refreshToken: sess.refresh_token || '',
                expiresAt: Number(sess.expires_at) || Math.floor(Date.now() / 1000) + 3500,
              }
            : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        if (data?.error) toast(data.error);
        return false;
      }
      try {
        localStorage.setItem('stevsmedia-eco-connected-v1', 'true');
        if (data.deviceToken) localStorage.setItem('stevsmedia-eco-device-token-v1', data.deviceToken);
        if (data.apiUrl || apiBase) localStorage.setItem('stevsmedia-tg-api-url-v1', (data.apiUrl || apiBase).replace(/\/+$/, ''));
        if (data.telegramUser) {
          localStorage.setItem('stevsmedia-linked-tg-v1', JSON.stringify(data.telegramUser));
          localStorage.setItem('stevsmedia-linked-tg-owner-v1', usr?.id || '');
        }
        if (Array.isArray(data.telegramDownloads) && data.telegramDownloads.length && localStorage.getItem('stevsmedia-telegram-saved-v1') === null) {
          localStorage.setItem('stevsmedia-telegram-saved-v1', 'true');
        }
      } catch {}
      if (data.appLanguage && window.StevsI18n?.getLang?.() !== data.appLanguage) {
        window.StevsI18n?.setLang?.(data.appLanguage);
      }
      window.stevsMergeTelegramDownloads?.(data.telegramDownloads || [], data.telegramUser || null);
      window.stevsMergeBotPlaylists?.(data.playlists || []);
      window.dispatchEvent(new CustomEvent('stevsmedia:telegram-linked', { detail: data }));
      toast('✅ Подключено');
      if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
      return true;
    } catch {
      return false;
    }
  }

  try {
    const sp = new URLSearchParams(location.search);
    const ecoToken = sp.get('eco_connect');
    const ecoApi = sp.get('api') || '';
    const ecoLang = sp.get('eco_lang') || '';
    if (ecoLang && window.StevsI18n?.getLang?.() !== ecoLang) {
      window.StevsI18n?.setLang?.(ecoLang);
    }
    if (ecoToken) {
      try {
        sp.delete('eco_connect');
        sp.delete('api');
        const nextQs = sp.toString();
        history.replaceState(null, '', location.pathname + (nextQs ? `?${nextQs}` : '') + location.hash);
      } catch {}
      void completeIncomingEcoConnect(ecoToken, ecoApi);
    }
  } catch {}

  window.stevsmediaDesktop?.onEcoConnect?.(payload => {
    if (payload?.token) {
      void completeIncomingEcoConnect(payload.token, payload.apiBase || '');
    }
  });

  window.addEventListener('stevsmedia:ecosystem-updated', e => {
    const detail = e?.detail || {};
    if (detail.ecoConnected === false) {
      window.stevsDisconnectTelegramLocal?.();
      if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
    } else if (detail.ecoConnected === true) {
      try { localStorage.setItem('stevsmedia-eco-connected-v1', 'true'); } catch {}
      void window.stevsPullTelegramDownloads?.();
      if ($('#page-settings')?.classList.contains('active')) renderSettingsPage();
    }
    if (detail.lang && window.StevsI18n?.getLang?.() !== detail.lang) {
      window.StevsI18n?.setLang?.(detail.lang);
    }
  });

  window.addEventListener('stevsmedia:lang-changed', e => {
    const code = e?.detail?.code;
    if (!code) return;
    appPrefs.language = code;
    savePrefs();
    const apiBase = resolveBotApiBase();
    const sess = window.stevsCloudAuth?.getSession?.();
    const deviceToken = localStorage.getItem('stevsmedia-eco-device-token-v1') || '';
    const bearer = sess?.access_token || deviceToken;
    if (apiBase && bearer) {
      fetch(`${apiBase}/api/profile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bearer}` },
        body: JSON.stringify({ lang: code }),
      }).catch(() => {});
    }
  });

  window.addEventListener('stevsmedia:devices-updated', () => {
    if ($('#page-profile')?.classList.contains('active')) renderProfilePage();
  });

  applyRuntimePrefs();
  syncGuestAuthUI();
  syncProfileAvatarUI();
})();
