/* ============================================================================
 * StevsMedia Telegram Mini App v9
 * - Automatic real Telegram Account Avatar (TG_USER.photo_url + /api/tg-avatar/:id) + custom override
 * - Clean Profile (NO Playlists tile/stat, NO QR scanner, NO "Your Genres" clutter)
 * - Smart API auto-discovery (URL ?api -> cached -> localhost fallback for Desktop Telegram)
 * - Fullscreen-first (Telegram API 8.0 requestFullscreen + wide responsive layout)
 * - Working Shazam, Live YouTube/SoundCloud/Spotify/Apple Music search & 6 languages
 * ============================================================================ */
(function initStevsMediaMiniAppV9() {
  'use strict';

  const tg = window.Telegram?.WebApp || null;
  const qs = new URLSearchParams(location.search);

  // Normal launch (let user toggle fullscreen manually; wide responsive CSS still adapts smoothly!)
  try {
    tg?.ready();
    tg?.expand();
    tg?.setHeaderColor?.('#070709');
    tg?.setBackgroundColor?.('#070709');
    const syncSafeTop = () => {
      const topInset =
        (Number(tg?.contentSafeAreaInset?.top) || 0) +
        (Number(tg?.safeAreaInset?.top) || 0);
      if (topInset > 0) {
        document.documentElement.style.setProperty('--tg-fs-top', `${Math.min(topInset, 96)}px`);
      }
    };
    syncSafeTop();
    tg?.onEvent?.('safeAreaChanged', syncSafeTop);
    tg?.onEvent?.('contentSafeAreaChanged', syncSafeTop);
    tg?.onEvent?.('fullscreenChanged', syncSafeTop);
  } catch {}

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const BOT_USERNAME = (qs.get('bot') || 'StevsMedia_bot').replace(/^@/, '');
  const INIT_DATA = tg?.initData || '';
  const TG_USER = tg?.initDataUnsafe?.user || null;
  const USER_SCOPE = TG_USER?.id ? `tg_${TG_USER.id}` : 'guest';

  const API_STORAGE_KEY = 'stevsmedia-tg-api-url-v1';
  const paramApi = (qs.get('api') || '').replace(/\/+$/, '');
  let cachedApi = '';
  try { cachedApi = (localStorage.getItem(API_STORAGE_KEY) || '').replace(/\/+$/, ''); } catch {}
  let API_BASE = paramApi && /^https?:\/\//i.test(paramApi) ? paramApi : cachedApi;

  const STORAGE_PREFIX = `stevsmedia-tg-v8-${USER_SCOPE}`;
  const EXCLUSIVE_CHANNEL = 'stevsmedia-exclusive-playback-v1';
  const EXCLUSIVE_STORAGE_KEY = 'stevsmedia-exclusive-playback-claim-v1';
  const SESSION_ID = `tgmini-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const k = (name) => `${STORAGE_PREFIX}-${name}`;
  const loadJson = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  };
  const saveJson = (key, val) => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  };

  // -------------------------------------------------------------------------
  // 6-Language Dictionary (RU / EN / ZH / DE / ES / FR)
  // -------------------------------------------------------------------------
  const LANG_META = {
    ru: { short: 'RU', native: 'Русский' },
    en: { short: 'EN', native: 'English' },
    zh: { short: 'ZH', native: '中文' },
    de: { short: 'DE', native: 'Deutsch' },
    es: { short: 'ES', native: 'Español' },
    fr: { short: 'FR', native: 'Français' },
  };

  const I18N = {
    ru: {
      searchPlaceholder: 'Трек, артист или ссылка…',
      servicesHint: 'Spotify · YouTube · SoundCloud · Apple · Яндекс',
      shazamBtn: 'Shazam',
      srcAll: 'Все',
      results: 'Результаты',
      recentSearches: 'Недавние поиски',
      clear: 'Очистить',
      genres: 'Жанры',
      tgDownloads: 'Скачанное в Telegram',
      all: 'Все ›',
      libraryTitle: 'Медиатека',
      librarySub: 'Твоя музыка и загрузки в Telegram — в одном месте',
      pillLibrary: 'Библиотека',
      pillDownloads: '↓ Загрузки',
      pillFavorites: '♡ Избранное',
      favTracks: 'Любимые треки',
      recentPlayed: 'Недавно прослушанные',
      ecoPlaylists: 'Экосистема StevsMedia',
      ecoSynced: 'Синхронизировано',
      back: '‹ Назад',
      toChat: '↓ В чат',
      settings: '⚙ Настройки',
      statTracks: 'треков',
      statPlays: 'прослушиваний',
      statLikes: 'лайков',
      accountSyncTitle: 'Аккаунт StevsMedia',
      accountSyncDesc: 'Войди через Gmail или Google / Apple — синхронизируй загрузки и плейлисты',
      signIn: 'Войти ›',
      connected: 'Подключено ›',
      notSignedIn: '○ Не выполнен вход · нажми для входа',
      signedInPrefix: '● Подключено: ',
      tileDownloads: 'Загрузки',
      tileLang: 'Язык',
      statsTitle: 'Статистика прослушиваний',
      last30d: 'За 30 дней',
      statsSub: 'в музыке · твоя активность',
      tabSearch: 'Поиск',
      tabLibrary: 'Медиатека',
      tabProfile: 'Профиль',
      shazamTitle: 'Поиск музыки (Shazam)',
      shazamIdle: 'Нажми на кнопку, чтобы распознать песню через микрофон (7 сек)',
      shazamUpload: '📁 Загрузить аудио / видео файл',
      shazamChatTip: 'Совет: также можно отправить голосовое или кружок прямо в чат @StevsMedia_bot',
      settingsTitle: 'Настройки и профиль',
      profileData: 'Данные профиля',
      save: 'Сохранить',
      pickAvatar: '📷 Своя аватарка',
      resetTgAvatar: '↺ Из Telegram',
      authPassTab: 'Почта и пароль',
      authGmailTab: 'Код на Gmail',
      signInBtn: 'Получить код и войти',
      signUpBtn: 'Создать аккаунт',
      sendCode: 'Код',
      verifyCode: 'Войти',
      syncedAll: '● Синхронизировано с Mac, ПК, Web и iPhone',
      logout: 'Выйти',
      themeTitle: 'Внешний вид и тема',
      themeObsidian: 'Тёмная',
      themeGraphite: 'Графит',
      themeLight: 'Светлая',
      authSubtitleSettings: 'Gmail, Google или Apple',
      openAuthBtn: 'Войти',
      authModalTitle: 'Вход в StevsMedia',
      authModalSub: 'Введи Gmail — код придёт на почту, вход завершится прямо здесь внутри Telegram (без перехода в браузер).',
      verifyBtn: 'Подтвердить',
      authOr: 'или',
      langSection: 'Язык интерфейса и бота',
      offlineAccess: 'офлайн-доступ',
    },
    en: {
      searchPlaceholder: 'Song, artist or link…',
      servicesHint: 'Spotify · YouTube · SoundCloud · Apple · Яндекс',
      shazamBtn: 'Shazam',
      srcAll: 'All',
      results: 'Results',
      recentSearches: 'Recent Searches',
      clear: 'Clear',
      genres: 'Genres',
      tgDownloads: 'Telegram Downloads',
      all: 'All ›',
      libraryTitle: 'Library',
      librarySub: 'Your music & Telegram downloads — in one place',
      pillLibrary: 'Library',
      pillDownloads: '↓ Downloads',
      pillFavorites: '♡ Favorites',
      favTracks: 'Liked Songs',
      recentPlayed: 'Recently Played',
      ecoPlaylists: 'StevsMedia Ecosystem',
      ecoSynced: 'Synced',
      back: '‹ Back',
      toChat: '↓ To Chat',
      settings: '⚙ Settings',
      statTracks: 'tracks',
      statPlays: 'plays',
      statLikes: 'likes',
      accountSyncTitle: 'StevsMedia Account',
      accountSyncDesc: 'Sign in via Gmail, Google or Apple — sync downloads & playlists',
      signIn: 'Sign In ›',
      connected: 'Connected ›',
      notSignedIn: '○ Not signed in · tap to sign in',
      signedInPrefix: '● Connected: ',
      tileDownloads: 'Downloads',
      tileLang: 'Language',
      statsTitle: 'Listening Stats',
      last30d: 'Last 30 days',
      statsSub: 'listening time · your activity',
      tabSearch: 'Search',
      tabLibrary: 'Library',
      tabProfile: 'Profile',
      shazamTitle: 'Music Recognition (Shazam)',
      shazamIdle: 'Tap the orb to identify a playing song via microphone (7s)',
      shazamUpload: '📁 Upload audio / video file',
      shazamChatTip: 'Tip: you can also send a voice or video note directly in @StevsMedia_bot chat',
      settingsTitle: 'Settings & Profile',
      profileData: 'Profile',
      save: 'Save',
      pickAvatar: '📷 Custom avatar',
      resetTgAvatar: '↺ Telegram photo',
      authPassTab: 'Email & Password',
      authGmailTab: 'Gmail Code',
      signInBtn: 'Sign In',
      signUpBtn: 'Create Account',
      sendCode: 'Send',
      verifyCode: 'Verify',
      syncedAll: '● Synced with Mac, PC, Web & Mobile',
      logout: 'Log Out',
      themeTitle: 'Appearance & Theme',
      themeObsidian: 'Dark',
      themeGraphite: 'Graphite',
      themeLight: 'Light',
      authSubtitleSettings: 'Gmail, Google or Apple',
      openAuthBtn: 'Sign In',
      authModalTitle: 'Sign in to StevsMedia',
      authModalSub: 'Enter your Gmail — we will send a one-time code to sync Telegram Downloads, playlists, and favorites.',
      verifyBtn: 'Confirm',
      authOr: 'or',
      langSection: 'App & Bot Language',
      offlineAccess: 'offline ready',
    },
    zh: {
      searchPlaceholder: '搜索歌名、歌手或粘贴链接…',
      servicesHint: 'Spotify · YouTube · SoundCloud · Apple · Яндекс',
      shazamBtn: '听歌识曲',
      srcAll: '全部',
      results: '搜索结果',
      recentSearches: '最近搜索',
      clear: '清空',
      genres: '流派',
      tgDownloads: 'Telegram 下载',
      all: '全部 ›',
      libraryTitle: '音乐库',
      librarySub: '你的音乐与 Telegram 下载 — 尽在一处',
      pillLibrary: '音乐库',
      pillDownloads: '↓ 下载',
      pillFavorites: '♡ 喜欢',
      favTracks: '我喜欢的音乐',
      recentPlayed: '最近播放',
      ecoPlaylists: 'StevsMedia 云端歌单',
      ecoSynced: '已同步',
      back: '‹ 返回',
      toChat: '↓ 发到聊天',
      settings: '⚙ 设置',
      statTracks: '首歌曲',
      statPlays: '次播放',
      statLikes: '个喜欢',
      accountSyncTitle: 'StevsMedia 账号',
      accountSyncDesc: '通过 Gmail、Google 或 Apple 登录，自动同步下载与歌单',
      signIn: '登录 ›',
      connected: '已连接 ›',
      notSignedIn: '○ 未登录 · 点击登录',
      signedInPrefix: '● 已连接：',
      tileDownloads: '下载',
      tileLang: '语言',
      statsTitle: '听歌统计',
      last30d: '近 30 天',
      statsSub: '听歌时长 · 个人活跃度',
      tabSearch: '搜索',
      tabLibrary: '音乐库',
      tabProfile: '我的',
      shazamTitle: '听歌识曲 (Shazam)',
      shazamIdle: '点击按钮通过麦克风识别正在播放的歌曲（7秒）',
      shazamUpload: '📁 上传音频 / 视频片段',
      shazamChatTip: '提示：也可以直接在 @StevsMedia_bot 聊天中发送语音或视频',
      settingsTitle: '设置与个人资料',
      profileData: '个人资料',
      save: '保存',
      pickAvatar: '📷 自定义头像',
      resetTgAvatar: '↺ 使用 Telegram 头像',
      authPassTab: '邮箱密码',
      authGmailTab: 'Gmail 验证码',
      signInBtn: '登录',
      signUpBtn: '注册账号',
      sendCode: '发送',
      verifyCode: '登录',
      syncedAll: '● 已与 Mac / PC / 网页端同步',
      logout: '退出登录',
      themeTitle: '外观与主题',
      themeObsidian: '深色',
      themeGraphite: '石墨灰',
      themeLight: '浅色',
      authSubtitleSettings: 'Gmail、Google 或 Apple',
      openAuthBtn: '登录',
      authModalTitle: '登录 StevsMedia',
      authModalSub: '输入 Gmail 接收一次性验证码，同步 Telegram 下载与歌单。',
      verifyBtn: '确认',
      authOr: '或',
      langSection: '界面与机器人语言',
      offlineAccess: '离线可用',
    },
    de: {
      searchPlaceholder: 'Track, Artist oder Link…',
      servicesHint: 'Spotify · YouTube · SoundCloud · Apple · Яндекс',
      shazamBtn: 'Shazam',
      srcAll: 'Alle',
      results: 'Ergebnisse',
      recentSearches: 'Letzte Suchen',
      clear: 'Leeren',
      genres: 'Genres',
      tgDownloads: 'Telegram-Downloads',
      all: 'Alle ›',
      libraryTitle: 'Mediathek',
      librarySub: 'Deine Musik & Telegram-Downloads an einem Ort',
      pillLibrary: 'Mediathek',
      pillDownloads: '↓ Downloads',
      pillFavorites: '♡ Favoriten',
      favTracks: 'Lieblingssongs',
      recentPlayed: 'Zuletzt gehört',
      ecoPlaylists: 'StevsMedia Ökosystem',
      ecoSynced: 'Synchronisiert',
      back: '‹ Zurück',
      toChat: '↓ In Chat',
      settings: '⚙ Einstellungen',
      statTracks: 'Tracks',
      statPlays: 'Wiedergaben',
      statLikes: 'Likes',
      accountSyncTitle: 'StevsMedia-Konto',
      accountSyncDesc: 'Per Gmail, Google oder Apple anmelden für automatischen Sync',
      signIn: 'Anmelden ›',
      connected: 'Verbunden ›',
      notSignedIn: '○ Nicht angemeldet · tippen zum Login',
      signedInPrefix: '● Verbunden: ',
      tileDownloads: 'Downloads',
      tileLang: 'Sprache',
      statsTitle: 'Hörstatistik',
      last30d: 'Letzte 30 Tage',
      statsSub: 'Hörzeit · deine Aktivität',
      tabSearch: 'Suche',
      tabLibrary: 'Mediathek',
      tabProfile: 'Profil',
      shazamTitle: 'Musikerkennung (Shazam)',
      shazamIdle: 'Tippe auf den Kreis, um Musik per Mikrofon zu erkennen (7 Sek.)',
      shazamUpload: '📁 Audio / Video hochladen',
      shazamChatTip: 'Tipp: Du kannst auch einfach eine Sprachnachricht an @StevsMedia_bot senden',
      settingsTitle: 'Einstellungen & Profil',
      profileData: 'Profildaten',
      save: 'Speichern',
      pickAvatar: '📷 Eigenes Bild',
      resetTgAvatar: '↺ Telegram-Foto',
      authPassTab: 'E-Mail & Passwort',
      authGmailTab: 'Gmail-Code',
      signInBtn: 'Anmelden',
      signUpBtn: 'Konto erstellen',
      sendCode: 'Code',
      verifyCode: 'Login',
      syncedAll: '● Mit Mac, PC, Web & Handy synchronisiert',
      logout: 'Abmelden',
      themeTitle: 'Design & Thema',
      themeObsidian: 'Dunkel',
      themeGraphite: 'Graphit',
      themeLight: 'Hell',
      authSubtitleSettings: 'Gmail, Google oder Apple',
      openAuthBtn: 'Anmelden',
      authModalTitle: 'Bei StevsMedia anmelden',
      authModalSub: 'Gib deine Gmail ein — wir senden einen Einmalcode für deinen Sync.',
      verifyBtn: 'Bestätigen',
      authOr: 'oder',
      langSection: 'App- & Bot-Sprache',
      offlineAccess: 'Offline-Zugriff',
    },
    es: {
      searchPlaceholder: 'Canción, artista o enlace…',
      servicesHint: 'Spotify · YouTube · SoundCloud · Apple · Яндекс',
      shazamBtn: 'Shazam',
      srcAll: 'Todo',
      results: 'Resultados',
      recentSearches: 'Búsquedas recientes',
      clear: 'Limpiar',
      genres: 'Géneros',
      tgDownloads: 'Descargas en Telegram',
      all: 'Todo ›',
      libraryTitle: 'Biblioteca',
      librarySub: 'Tu música y descargas en Telegram en un solo lugar',
      pillLibrary: 'Biblioteca',
      pillDownloads: '↓ Descargas',
      pillFavorites: '♡ Favoritos',
      favTracks: 'Canciones favoritas',
      recentPlayed: 'Recientes',
      ecoPlaylists: 'Ecosistema StevsMedia',
      ecoSynced: 'Sincronizado',
      back: '‹ Volver',
      toChat: '↓ Al chat',
      settings: '⚙ Ajustes',
      statTracks: 'pistas',
      statPlays: 'reprod.',
      statLikes: 'me gusta',
      accountSyncTitle: 'Cuenta StevsMedia',
      accountSyncDesc: 'Inicia sesión con Gmail, Google o Apple para sincronizar todo',
      signIn: 'Entrar ›',
      connected: 'Conectado ›',
      notSignedIn: '○ Sin sesión · toca para entrar',
      signedInPrefix: '● Conectado: ',
      tileDownloads: 'Descargas',
      tileLang: 'Idioma',
      statsTitle: 'Estadísticas',
      last30d: 'Últimos 30 días',
      statsSub: 'tiempo escuchando',
      tabSearch: 'Buscar',
      tabLibrary: 'Biblioteca',
      tabProfile: 'Perfil',
      shazamTitle: 'Reconocer música (Shazam)',
      shazamIdle: 'Toca el botón para reconocer la canción con el micrófono (7s)',
      shazamUpload: '📁 Subir audio o vídeo',
      shazamChatTip: 'Consejo: también puedes enviar una nota de voz al chat de @StevsMedia_bot',
      settingsTitle: 'Ajustes y perfil',
      profileData: 'Datos del perfil',
      save: 'Guardar',
      pickAvatar: '📷 Tu foto',
      resetTgAvatar: '↺ Foto Telegram',
      authPassTab: 'Correo y clave',
      authGmailTab: 'Código Gmail',
      signInBtn: 'Iniciar sesión',
      signUpBtn: 'Crear cuenta',
      sendCode: 'Enviar',
      verifyCode: 'Entrar',
      syncedAll: '● Sincronizado con Mac, PC, Web y móvil',
      logout: 'Salir',
      themeTitle: 'Apariencia y tema',
      themeObsidian: 'Oscuro',
      themeGraphite: 'Grafito',
      themeLight: 'Claro',
      authSubtitleSettings: 'Gmail, Google o Apple',
      openAuthBtn: 'Entrar',
      authModalTitle: 'Entrar en StevsMedia',
      authModalSub: 'Introduce tu Gmail y te enviaremos un código único para sincronizar todo.',
      verifyBtn: 'Confirmar',
      authOr: 'o',
      langSection: 'Idioma de la app y del bot',
      offlineAccess: 'acceso sin conexión',
    },
    fr: {
      searchPlaceholder: 'Titre, artiste ou lien…',
      servicesHint: 'Spotify · YouTube · SoundCloud · Apple · Яндекс',
      shazamBtn: 'Shazam',
      srcAll: 'Tout',
      results: 'Résultats',
      recentSearches: 'Recherches récentes',
      clear: 'Effacer',
      genres: 'Genres',
      tgDownloads: 'Téléchargements Telegram',
      all: 'Tout ›',
      libraryTitle: 'Bibliothèque',
      librarySub: 'Votre musique et vos téléchargements au même endroit',
      pillLibrary: 'Bibliothèque',
      pillDownloads: '↓ Téléch.',
      pillFavorites: '♡ Favoris',
      favTracks: 'Titres aimés',
      recentPlayed: 'Écoutés récemment',
      ecoPlaylists: 'Écosystème StevsMedia',
      ecoSynced: 'Synchronisé',
      back: '‹ Retour',
      toChat: '↓ Au chat',
      settings: '⚙ Réglages',
      statTracks: 'titres',
      statPlays: 'écoutes',
      statLikes: 'likes',
      accountSyncTitle: 'Compte StevsMedia',
      accountSyncDesc: 'Connectez-vous via Gmail, Google ou Apple pour tout synchroniser',
      signIn: 'Connexion ›',
      connected: 'Connecté ›',
      notSignedIn: '○ Déconnecté · toucher pour entrer',
      signedInPrefix: '● Connecté : ',
      tileDownloads: 'Téléch.',
      tileLang: 'Langue',
      statsTitle: 'Statistiques',
      last30d: '30 derniers jours',
      statsSub: 'temps d’écoute',
      tabSearch: 'Recherche',
      tabLibrary: 'Bibliothèque',
      tabProfile: 'Profil',
      shazamTitle: 'Reconnaissance (Shazam)',
      shazamIdle: 'Appuyez pour identifier la chanson via le micro (7s)',
      shazamUpload: '📁 Importer un fichier audio / vidéo',
      shazamChatTip: 'Astuce : vous pouvez aussi envoyer un vocal dans le chat @StevsMedia_bot',
      settingsTitle: 'Réglages et profil',
      profileData: 'Profil',
      save: 'Enregistrer',
      pickAvatar: '📷 Photo perso',
      resetTgAvatar: '↺ Photo Telegram',
      authPassTab: 'E-mail & mot de passe',
      authGmailTab: 'Code Gmail',
      signInBtn: 'Connexion',
      signUpBtn: 'Créer un compte',
      sendCode: 'Envoyer',
      verifyCode: 'Valider',
      syncedAll: '● Synchronisé avec Mac, PC, Web et mobile',
      logout: 'Déconnexion',
      themeTitle: 'Apparence et thème',
      themeObsidian: 'Sombre',
      themeGraphite: 'Graphite',
      themeLight: 'Clair',
      authSubtitleSettings: 'Gmail, Google ou Apple',
      openAuthBtn: 'Connexion',
      authModalTitle: 'Connexion à StevsMedia',
      authModalSub: 'Entrez votre Gmail — nous enverrons un code unique pour tout synchroniser.',
      verifyBtn: 'Confirmer',
      authOr: 'ou',
      langSection: 'Langue de l’app et du bot',
      offlineAccess: 'hors ligne',
    },
  };

  function t(key) {
    const dict = I18N[state.lang] || I18N.ru;
    return dict[key] || I18N.ru[key] || key;
  }

  function pluralTracks(n) {
    const num = Math.abs(Number(n) || 0);
    if (state.lang !== 'ru') return `${num} ${t('statTracks')}`;
    const mod100 = num % 100;
    const mod10 = num % 10;
    if (mod100 >= 11 && mod100 <= 14) return `${num} треков`;
    if (mod10 === 1) return `${num} трек`;
    if (mod10 >= 2 && mod10 <= 4) return `${num} трека`;
    return `${num} треков`;
  }

  // -------------------------------------------------------------------------
  // Catalog Normalization
  // -------------------------------------------------------------------------
  const RAW_CATALOG = Array.isArray(window.BONES_IMPORTED_TRACKS)
    ? window.BONES_IMPORTED_TRACKS
    : Array.isArray(window.IMPORTED_BONES_TRACKS)
    ? window.IMPORTED_BONES_TRACKS
    : [];
  function resolveAssetUrl(relPath) {
    if (!relPath) return '';
    if (/^(https?:|data:|blob:)/i.test(relPath)) return relPath;
    return `../${String(relPath).replace(/^\.\//, '')}`;
  }
  const CATALOG = RAW_CATALOG.map((item) => ({
    id: item.id,
    catalogId: item.id,
    title: item.title || 'Track',
    artist: item.artist || 'StevsMedia',
    album: item.album || '',
    duration: Number(item.duration) || 0,
    cover: resolveAssetUrl(item.cover || ''),
    src: resolveAssetUrl(item.src || (item.file ? `./assets/audio/${String(item.file).replace(/^\/+/, '')}` : '')),
    source: 'stevsmedia',
  }));
  const CATALOG_BY_ID = new Map(CATALOG.map((tr) => [tr.id, tr]));

  const GENRES = [
    { id: 'Phonk', label: 'Phonk', icon: '⚡', query: 'Phonk' },
    { id: 'Slowed', label: 'Slowed', icon: '◈', query: 'Slowed Reverb' },
    { id: 'Remix', label: 'Remix', icon: '⇄', query: 'Remix Phonk' },
    { id: 'Drift', label: 'Drift', icon: '🏎', query: 'Drift Phonk' },
    { id: 'Hip-Hop', label: 'Hip-Hop', icon: '🎧', query: 'Hip-Hop BONES' },
    { id: 'Рок', label: 'Рок', icon: '🎸', query: 'Rock' },
    { id: 'Поп', label: 'Поп', icon: '♪', query: 'Pop Hits' },
    { id: 'Электро', label: 'Электро', icon: '✦', query: 'Electronic Wave' },
  ];

  // -------------------------------------------------------------------------
  // Per-User Reactive State
  // -------------------------------------------------------------------------
  const state = {
    apiLive: false,
    shazamActive: false,
    activeTab: 'search',
    searchSource: 'all',
    activeGenre: 'Phonk',
    libFilter: 'all',
    activeLibDetail: null,
    highlightTrackId: qs.get('highlight') || '',
    lang: loadJson(k('lang'), (TG_USER?.language_code || 'ru').slice(0, 2)),
    displayName: loadJson(k('displayName'), TG_USER?.first_name || TG_USER?.username || 'StevsMedia'),
    username: TG_USER?.username || '',
    avatarDataUrl: loadJson(k('avatar'), ''),
    tgPhotoUrl: TG_USER?.photo_url || '',
    themeMode: (loadJson(k('themeMode'), 'obsidian') === 'midnight' ? 'obsidian' : loadJson(k('themeMode'), 'obsidian')),
    themePreset: loadJson(k('themePreset'), 'crimson'),
    accentColor: loadJson(k('accentColor'), '#e11d48'),
    searchHistory: loadJson(k('searchHistory'), []),
    miniFavorites: loadJson(k('miniFavorites'), []),
    recentPlayed: loadJson(k('recentPlayed'), []),
    telegramDownloads: loadJson(k('tgDownloads'), []),
    cloudEmail: loadJson(k('cloudEmail'), null),
    cloudFavorites: [],
    cloudPlaylists: [],
    botPlaylists: loadJson(k('botPlaylists'), []),
    cloudBotApiUrl: loadJson(k('cloudBotApiUrl'), ''),
    supabaseSession: loadJson(k('sbSession'), null),
    authModalMode: 'signin',
    accountKeys: TG_USER?.id ? [`tg:${TG_USER.id}`] : ['default'],
    stats30d: { totalPlays: 0, totalMinutes: 0, hours: 0, remMinutes: 0, bars: new Array(24).fill(0) },
    wrapped: null,
    recapSeasonActive: new Date().getMonth() === 11,
    playingTrack: null,
    queue: [],
    queueIdx: -1,
    lastLocalClaimAt: 0,
    sse: null,
    bc: null,
  };
  if (!I18N[state.lang]) state.lang = 'ru';

  const esc = (s = '') =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fmtDur(sec) {
    const s = Math.round(Number(sec) || 0);
    if (!s) return '';
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#tgToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function applyLanguage() {
    document.documentElement.lang = state.lang;
    const meta = LANG_META[state.lang] || LANG_META.ru;
    const topBtn = $('#tgTopLangBtn');
    if (topBtn) topBtn.textContent = meta.short;
    const tileVal = $('#tgTileLangVal');
    if (tileVal) tileVal.textContent = meta.native;
    const input = $('#tgOmniInput');
    if (input) input.placeholder = t('searchPlaceholder');
    const modalEmail = $('#tgModalEmail');
    if (modalEmail) modalEmail.placeholder = state.lang === 'ru' ? 'Введите Gmail' : 'Enter Gmail';
    const modalOtp = $('#tgModalOtpCode');
    if (modalOtp) modalOtp.placeholder = state.lang === 'ru' ? 'Введите код из письма' : 'Enter code from email';
    const shzStatus = $('#tgShazamStatus');
    if (shzStatus && !state.shazamActive) shzStatus.textContent = t('shazamIdle');
    $$('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key) el.textContent = t(key);
    });
    $$('#tgLangGrid .tg-lang-pill').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.lang === state.lang);
    });
  }

  function setLanguage(code, syncRemote = true) {
    const clean = I18N[code] ? code : 'ru';
    state.lang = clean;
    saveJson(k('lang'), clean);
    applyLanguage();
    refreshAllViews();
    if (syncRemote && state.apiLive && INIT_DATA) {
      void apiFetch('/api/profile', { method: 'POST', body: { lang: clean } }).catch(() => {});
    }
  }

  function parseHexMini(hex) {
    const m = /^#([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return { r: 225, g: 29, b: 72 };
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function relLumMini({ r, g, b }) {
    const ch = [r, g, b].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  const PRESET_HEX_MAP = {
    crimson: '#e11d48',
    violet: '#8b5cf6',
    cobalt: '#38bdf8',
    emerald: '#10b981',
    amber: '#f59e0b',
    orange: '#f97316',
    silver: '#e4e6eb',
    platinum: '#e4e6eb',
  };

  function applyTheme(preset, hex, modeOverride) {
    const cleanPreset = PRESET_HEX_MAP[preset] ? preset : 'crimson';
    const rawHex = /^#[0-9a-f]{6}$/i.test(String(hex || '')) ? String(hex).toLowerCase() : PRESET_HEX_MAP[cleanPreset];
    const requestedMode = modeOverride !== undefined ? modeOverride : state.themeMode;
    const cleanMode = ['obsidian', 'graphite', 'light'].includes(requestedMode) ? requestedMode : 'obsidian';
    state.themeMode = cleanMode;
    state.themePreset = cleanPreset;
    state.accentColor = rawHex;

    let uiHex = rawHex;
    let rgb = parseHexMini(rawHex);
    const lum = relLumMini(rgb);
    let ink = lum > 0.42 ? '#09090b' : '#ffffff';

    if (cleanMode === 'light') {
      if (lum > 0.56) {
        uiHex = '#334155';
        rgb = { r: 51, g: 65, b: 85 };
        ink = '#ffffff';
      } else {
        const sat = Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b);
        if (lum > 0.28 && sat > 30) {
          const factor = 0.72;
          rgb = { r: Math.round(rgb.r * factor), g: Math.round(rgb.g * factor), b: Math.round(rgb.b * factor) };
          uiHex = `#${[rgb.r, rgb.g, rgb.b].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
          ink = '#ffffff';
        }
      }
    }

    document.body.dataset.themeMode = cleanMode;
    document.documentElement.dataset.themeMode = cleanMode;
    document.body.dataset.themePreset = cleanPreset;
    document.documentElement.style.colorScheme = cleanMode === 'light' ? 'light' : 'dark';
    const rootStyle = document.documentElement.style;
    const bodyStyle = document.body.style;
    [rootStyle, bodyStyle].forEach((st) => {
      st.setProperty('--accent', uiHex);
      st.setProperty('--accent-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
      st.setProperty('--accent-ink', ink);
    });

    const chromeHex = cleanMode === 'light' ? '#F4F5F7' : cleanMode === 'graphite' ? '#12141a' : '#070709';
    try {
      tg?.setHeaderColor?.(chromeHex);
      tg?.setBackgroundColor?.(chromeHex);
      const metaTheme = $('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute('content', chromeHex);
    } catch {}

    saveJson(k('themeMode'), cleanMode);
    saveJson(k('themePreset'), cleanPreset);
    saveJson(k('accentColor'), rawHex);

    $$('#tgThemeModeGrid .tg-mode-card').forEach((card) => {
      card.classList.toggle('selected', card.dataset.themeMode === cleanMode);
    });
    $$('#tgThemeGrid [data-preset]').forEach((tile) => {
      tile.classList.toggle('selected', tile.dataset.preset === cleanPreset);
    });
  }
  applyTheme(state.themePreset, state.accentColor, state.themeMode);
  applyLanguage();

  // -------------------------------------------------------------------------
  // API Client & Smart Live Endpoint Discovery
  // -------------------------------------------------------------------------
  async function apiFetch(endpoint, { method = 'GET', body = null, timeoutMs = 28000, base = API_BASE } = {}) {
    if (!base) throw new Error('API offline');
    const headers = { 'Content-Type': 'application/json' };
    if (INIT_DATA) headers['X-Telegram-Init-Data'] = INIT_DATA;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(`${base}${endpoint}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  function openBotDeepLink(startParam) {
    const url = `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(startParam)}`;
    if (tg?.openTelegramLink) tg.openTelegramLink(url);
    else window.open(url, '_blank', 'noopener');
  }

  function encodeBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // -------------------------------------------------------------------------
  // Exclusive Single-Device Playback
  // -------------------------------------------------------------------------
  const audioEl = $('#tgAudio');

  function getPlayableSrc(track) {
    if (!track) return '';
    if (track.src) return track.src;
    if (track.catalogId && CATALOG_BY_ID.has(track.catalogId)) return CATALOG_BY_ID.get(track.catalogId).src;
    if (track.audioId && API_BASE) return `${API_BASE}/api/audio/${track.audioId}`;
    if (track.streamUrl) return track.streamUrl;
    if (track.streamPath && API_BASE) return `${API_BASE}${track.streamPath}`;
    return '';
  }

  function handleForeignClaim(claim) {
    if (!claim || !claim.sessionId || claim.sessionId === SESSION_ID) return;
    if ((Number(claim.ts) || Date.now()) < state.lastLocalClaimAt - 80) return;
    const wasPlaying = !audioEl.paused;
    audioEl.pause();
    syncDockUI();
    const note = $('#tgExclusiveNote');
    const txt = $('#tgExclusiveText');
    if (note && txt) {
      txt.textContent = `Воспроизведение · ${claim.deviceLabel || 'Другое устройство'}`;
      note.hidden = false;
    }
    if (wasPlaying) toast('Пауза: играет на другом устройстве');
  }

  function broadcastExclusiveClaim(track) {
    const now = Date.now();
    state.lastLocalClaimAt = now;
    const note = $('#tgExclusiveNote');
    if (note) note.hidden = true;
    const claim = {
      type: 'playback_claim',
      sessionId: SESSION_ID,
      deviceId: `tgmini-${USER_SCOPE}`,
      deviceLabel: 'Telegram Mini App',
      trackId: track?.catalogId || track?.id || '',
      title: track?.title || '',
      artist: track?.artist || '',
      ts: now,
    };
    try { state.bc?.postMessage(claim); } catch {}
    try { localStorage.setItem(EXCLUSIVE_STORAGE_KEY, JSON.stringify(claim)); } catch {}
    if (state.apiLive && API_BASE) {
      fetch(`${API_BASE}/api/playback-claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...claim, accountKeys: state.accountKeys }),
      }).catch(() => {});
    }
  }

  try {
    if (typeof BroadcastChannel !== 'undefined') {
      state.bc = new BroadcastChannel(EXCLUSIVE_CHANNEL);
      state.bc.onmessage = (ev) => {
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

  function connectSse() {
    if (!state.apiLive || !API_BASE) return;
    if (state.sse) { try { state.sse.close(); } catch {} state.sse = null; }
    try {
      const key = state.accountKeys[0] || 'default';
      const es = new EventSource(`${API_BASE}/api/events?account=${encodeURIComponent(key)}&sessionId=${encodeURIComponent(SESSION_ID)}`);
      state.sse = es;
      es.addEventListener('playback_claim', (ev) => {
        try { handleForeignClaim(JSON.parse(ev.data)); } catch {}
      });
      es.addEventListener('library_updated', () => { void loadServerProfile(); });
      es.onerror = () => { try { es.close(); } catch {} if (state.sse === es) state.sse = null; };
    } catch {}
  }

  function recordLocalPlay(track) {
    const item = {
      id: track.catalogId || track.id || `tr-${Date.now()}`,
      catalogId: track.catalogId || '',
      title: track.title || 'Track',
      artist: track.artist || 'StevsMedia',
      duration: Number(track.duration) || 150,
      cover: track.cover || track.thumbUrl || track.thumb || '',
      thumbUrl: track.thumbUrl || track.cover || track.thumb || '',
      url: track.url || '',
      source: track.source || 'stevsmedia',
      audioId: track.audioId || '',
      streamUrl: track.streamUrl || '',
      ts: Date.now(),
    };
    state.recentPlayed = [item, ...state.recentPlayed.filter((x) => x.id !== item.id)].slice(0, 60);
    saveJson(k('recentPlayed'), state.recentPlayed);
    state.stats30d.totalPlays = (Number(state.stats30d.totalPlays) || 0) + 1;
    state.stats30d.totalMinutes = (Number(state.stats30d.totalMinutes) || 0) + Math.max(1, Math.round(item.duration / 60));
    state.stats30d.bars[23] = (state.stats30d.bars[23] || 0) + 1;
    if (state.apiLive && INIT_DATA) {
      apiFetch('/api/activity', { method: 'POST', body: { type: 'play', track: item } })
        .then((res) => { if (res?.stats30d) { state.stats30d = res.stats30d; renderProfileTab(); } })
        .catch(() => {});
    }
    renderLibraryTab();
    renderProfileTab();
  }

  function playTrack(track, queue = null) {
    if (!track) return;
    const src = getPlayableSrc(track);
    if (!src) {
      void downloadTrackToTelegram(track);
      return;
    }
    const tid = track.catalogId || track.id;
    if (state.playingTrack && (state.playingTrack.catalogId || state.playingTrack.id) === tid && audioEl.src) {
      if (audioEl.paused) {
        broadcastExclusiveClaim(track);
        audioEl.play().catch(() => {});
      } else {
        audioEl.pause();
      }
      syncDockUI();
      return;
    }
    if (Array.isArray(queue) && queue.length) {
      state.queue = queue;
      state.queueIdx = queue.findIndex((x) => (x.catalogId || x.id) === tid);
    } else {
      state.queue = [track];
      state.queueIdx = 0;
    }
    state.playingTrack = track;
    audioEl.src = src;
    broadcastExclusiveClaim(track);
    audioEl.play().catch(() => toast('Нажми ▶ чтобы начать воспроизведение'));
    recordLocalPlay(track);
    syncDockUI();
    highlightPlayingRows();
  }

  function syncDockUI() {
    const dock = $('#tgMiniDock');
    const shell = $('#tgShell');
    const tr = state.playingTrack;
    if (!tr) {
      dock.hidden = true;
      shell.classList.remove('has-dock');
      return;
    }
    dock.hidden = false;
    shell.classList.add('has-dock');
    $('#tgDockTitle').textContent = tr.title || 'Track';
    $('#tgDockArtist').textContent = tr.artist || 'StevsMedia';
    const cov = $('#tgDockCover');
    const img = tr.cover || tr.thumbUrl || tr.thumb || '';
    if (img) {
      cov.style.backgroundImage = `url('${img}')`;
      cov.textContent = '';
    } else {
      cov.style.backgroundImage = '';
      cov.textContent = '♫';
    }
    $('#tgDockPlayBtn').textContent = audioEl.paused ? '▶' : '❚❚';
  }

  function highlightPlayingRows() {
    const curId = state.playingTrack ? (state.playingTrack.catalogId || state.playingTrack.id) : '';
    $$('.tg-track-row').forEach((row) => {
      row.classList.toggle('is-playing', Boolean(curId && row.dataset.tid === curId && !audioEl.paused));
    });
  }

  audioEl.addEventListener('play', () => { syncDockUI(); highlightPlayingRows(); });
  audioEl.addEventListener('pause', () => { syncDockUI(); highlightPlayingRows(); });
  audioEl.addEventListener('timeupdate', () => {
    const pct = audioEl.duration ? Math.min(100, (audioEl.currentTime / audioEl.duration) * 100) : 0;
    const fill = $('#tgDockProgressFill');
    if (fill) fill.style.width = `${pct}%`;
  });
  audioEl.addEventListener('ended', () => {
    if (state.queue.length > 1 && state.queueIdx >= 0 && state.queueIdx + 1 < state.queue.length) {
      const next = state.queue[state.queueIdx + 1];
      if (getPlayableSrc(next)) { playTrack(next, state.queue); return; }
    }
    syncDockUI();
    highlightPlayingRows();
  });

  $('#tgDockPlayBtn').addEventListener('click', () => {
    if (!state.playingTrack) return;
    if (audioEl.paused) {
      broadcastExclusiveClaim(state.playingTrack);
      audioEl.play().catch(() => {});
    } else {
      audioEl.pause();
    }
  });
  $('#tgDockDlBtn').addEventListener('click', () => {
    if (state.playingTrack) void downloadTrackToTelegram(state.playingTrack);
  });
  $('#tgExclusiveResumeBtn').addEventListener('click', () => {
    if (!state.playingTrack) return;
    broadcastExclusiveClaim(state.playingTrack);
    audioEl.play().catch(() => {});
  });

  // -------------------------------------------------------------------------
  // Downloads & Favorites
  // -------------------------------------------------------------------------
  function isMiniFavorite(tid) {
    return state.miniFavorites.some((x) => (x.catalogId || x.id) === tid);
  }

  function toggleFavorite(track) {
    const tid = String(track.catalogId || track.id || '');
    if (!tid) return;
    const exists = isMiniFavorite(tid);
    if (exists) {
      state.miniFavorites = state.miniFavorites.filter((x) => (x.catalogId || x.id) !== tid);
      toast('Убрано из любимых');
    } else {
      const item = {
        id: tid,
        catalogId: track.catalogId || '',
        title: track.title || 'Track',
        artist: track.artist || 'StevsMedia',
        duration: Number(track.duration) || 0,
        cover: track.cover || track.thumbUrl || track.thumb || '',
        thumbUrl: track.thumbUrl || track.cover || track.thumb || '',
        url: track.url || '',
        source: track.source || 'stevsmedia',
        audioId: track.audioId || '',
        streamUrl: track.streamUrl || '',
        ts: Date.now(),
      };
      state.miniFavorites = [item, ...state.miniFavorites].slice(0, 300);
      toast(`♡ ${track.title}`);
    }
    saveJson(k('miniFavorites'), state.miniFavorites);
    if (state.apiLive && INIT_DATA) {
      apiFetch('/api/activity', { method: 'POST', body: { type: 'fav', track } }).catch(() => {});
    }
    refreshAllViews();
  }

  async function downloadTrackToTelegram(track) {
    if (!track) return;
    const localItem = {
      id: track.catalogId || track.id || `tg-${Date.now().toString(36)}`,
      catalogId: track.catalogId || '',
      title: track.title || 'Track',
      artist: track.artist || 'StevsMedia',
      duration: Number(track.duration) || 0,
      cover: track.cover || track.thumbUrl || track.thumb || '',
      thumbUrl: track.thumbUrl || track.cover || track.thumb || '',
      url: track.url || '',
      source: track.source || 'web',
      audioId: track.audioId || '',
      streamUrl: track.streamUrl || '',
      ts: Date.now(),
    };
    state.telegramDownloads = [
      localItem,
      ...state.telegramDownloads.filter((x) => (x.catalogId || x.id) !== (localItem.catalogId || localItem.id)),
    ].slice(0, 200);
    saveJson(k('tgDownloads'), state.telegramDownloads);
    refreshAllViews();

    if (state.apiLive && INIT_DATA) {
      try {
        if (track.catalogId && CATALOG_BY_ID.has(track.catalogId)) {
          const res = await apiFetch('/api/send-catalog', { method: 'POST', body: { id: track.catalogId } });
          toast(res.message || `Отправляю «${track.title}» в чат!`);
        } else if (track.url) {
          const res = await apiFetch('/api/download-url', {
            method: 'POST',
            body: { url: track.url, directTrack: true, meta: track },
          });
          toast(res.message || `Скачиваю «${track.title}» в чат!`);
        }
        setTimeout(() => void loadServerProfile(), 3500);
        return;
      } catch (err) {
        toast(`Ошибка: ${err.message}`);
        return;
      }
    }

    if (track.catalogId) {
      toast('Отправляю трек через @StevsMedia_bot…');
      openBotDeepLink(`t_${track.catalogId}`);
    } else if (track.source === 'spotify' && track.artist && track.title) {
      openBotDeepLink(`s_${encodeBase64Url(`${track.artist} ${track.title}`.slice(0, 40))}`);
    } else if (track.url) {
      const mYt = track.url.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
      if (mYt) { openBotDeepLink(`yt_${mYt[1]}`); return; }
      const enc = encodeBase64Url(track.url);
      if (enc.length <= 60) { openBotDeepLink(`u_${enc}`); return; }
      openBotDeepLink(`s_${encodeBase64Url(`${track.artist} ${track.title}`.slice(0, 40))}`);
    }
  }

  // -------------------------------------------------------------------------
  // Track Row Renderer
  // -------------------------------------------------------------------------
  function renderTrackRows(container, tracks, emptyText = 'Ничего не найдено.') {
    if (!container) return;
    if (!tracks || !tracks.length) {
      container.innerHTML = `<div class="tg-empty-card">${esc(emptyText)}</div>`;
      return;
    }
    const curId = state.playingTrack ? (state.playingTrack.catalogId || state.playingTrack.id) : '';
    const hiId = state.highlightTrackId || '';
    container.innerHTML = tracks
      .map((tr, idx) => {
        const tid = String(tr.catalogId || tr.id || idx);
        const cov = tr.cover || tr.thumbUrl || tr.thumb || '';
        const dur = fmtDur(tr.duration);
        const fav = isMiniFavorite(tid);
        const playing = Boolean(curId && curId === tid && !audioEl.paused);
        const isHi = Boolean(hiId && hiId === tid);
        const srcLabelMap = {
          spotify: 'Spotify',
          yandex: 'Яндекс',
          soundcloud: 'SoundCloud',
          youtube: 'YouTube',
          ytmusic: 'YT Music',
          apple_music: 'Apple Music',
        };
        const srcBadge = tr.source && tr.source !== 'stevsmedia' ? ` · ${srcLabelMap[tr.source] || tr.source}` : '';
        return `
          <div class="tg-track-row ${playing ? 'is-playing' : ''} ${isHi ? 'is-highlighted' : ''}" data-tid="${esc(tid)}">
            <button type="button" class="tg-track-main" data-play-idx="${idx}">
              <span class="tg-track-cover" style="${cov ? `background-image:url('${esc(cov)}')` : ''}">${cov ? '' : '♫'}</span>
              <span class="tg-track-meta">
                <b>${esc(tr.title)}</b>
                <small>${esc(tr.artist || 'StevsMedia')}${dur ? ` · ${dur}` : ''}${esc(srcBadge)}</small>
              </span>
            </button>
            <div class="tg-row-actions">
              <button type="button" class="tg-row-btn ${fav ? 'is-fav' : ''}" data-fav-idx="${idx}" aria-label="Favorite">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="${fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M12 20.5s-7-4.35-9.2-8.4C1.2 9.1 3.1 5.5 6.8 5.5c2.1 0 3.7 1.1 5.2 2.8 1.5-1.7 3.1-2.8 5.2-2.8 3.7 0 5.6 3.6 4 6.6-2.2 4.05-9.2 8.4-9.2 8.4Z"></path></svg>
              </button>
              <button type="button" class="tg-row-btn" data-dl-idx="${idx}" aria-label="Download MP3">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"></path></svg>
              </button>
            </div>
          </div>`;
      })
      .join('');

    $$('[data-play-idx]', container).forEach((btn) => {
      btn.addEventListener('click', () => playTrack(tracks[Number(btn.dataset.playIdx)], tracks));
    });
    $$('[data-fav-idx]', container).forEach((btn) => {
      btn.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(tracks[Number(btn.dataset.favIdx)]); });
    });
    $$('[data-dl-idx]', container).forEach((btn) => {
      btn.addEventListener('click', (e) => { e.stopPropagation(); void downloadTrackToTelegram(tracks[Number(btn.dataset.dlIdx)]); });
    });
  }

  // -------------------------------------------------------------------------
  // TAB 1: ПОИСК
  // -------------------------------------------------------------------------
  function renderGenres() {
    const grid = $('#tgGenreGrid');
    grid.innerHTML = GENRES.map(
      (g) => `<button type="button" class="tg-genre-chip ${state.activeGenre === g.id ? 'selected' : ''}" data-genre="${esc(g.id)}">
        <span aria-hidden="true">${g.icon}</span><span>${esc(g.label)}</span>
      </button>`
    ).join('');
    $$('.tg-genre-chip', grid).forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = GENRES.find((x) => x.id === btn.dataset.genre);
        if (!g) return;
        state.activeGenre = g.id;
        renderGenres();
        $('#tgOmniInput').value = g.query;
        void runOmniQuery(g.query);
      });
    });
  }

  function renderQuickDownloadsOnSearch() {
    const block = $('#tgQuickDownloadsBlock');
    const list = $('#tgQuickDownloadsList');
    if (!state.telegramDownloads.length) {
      block.hidden = true;
      return;
    }
    block.hidden = false;
    renderTrackRows(list, state.telegramDownloads.slice(0, 5), '');
  }

  $('#tgJumpToLibBtn').addEventListener('click', () => {
    switchTab('library');
    openLibCollection('downloads');
  });

  function renderSearchHistory() {
    const block = $('#tgHistoryBlock');
    const box = $('#tgHistoryChips');
    if (!state.searchHistory.length) { block.hidden = true; return; }
    block.hidden = false;
    box.innerHTML = state.searchHistory
      .slice(0, 10)
      .map((q) => `<button type="button" class="tg-hist-chip" data-hq="${esc(q)}">⌕ ${esc(q)}</button>`)
      .join('');
    $$('.tg-hist-chip', box).forEach((btn) => {
      btn.addEventListener('click', () => {
        $('#tgOmniInput').value = btn.dataset.hq;
        void runOmniQuery(btn.dataset.hq);
      });
    });
  }

  $('#tgClearHistoryBtn').addEventListener('click', () => {
    state.searchHistory = [];
    saveJson(k('searchHistory'), []);
    renderSearchHistory();
  });

  function recordSearchLocal(query) {
    const clean = String(query || '').trim().slice(0, 80);
    if (!clean || /^https?:\/\//i.test(clean)) return;
    state.searchHistory = [clean, ...state.searchHistory.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 16);
    saveJson(k('searchHistory'), state.searchHistory);
    renderSearchHistory();
    if (state.apiLive && INIT_DATA) {
      apiFetch('/api/activity', { method: 'POST', body: { type: 'search', query: clean } }).catch(() => {});
    }
  }

  const omniInput = $('#tgOmniInput');
  const omniClear = $('#tgOmniClear');
  const inspectCard = $('#tgInspectCard');
  const searchBlock = $('#tgSearchBlock');
  const discoverIdle = $('#tgDiscoverIdle');
  const sourcePills = $('#tgSourcePills');
  let searchDebounce = null;
  let searchReqSeq = 0;

  function resetSearchIdle() {
    inspectCard.hidden = true;
    searchBlock.hidden = true;
    sourcePills.hidden = true;
    discoverIdle.hidden = false;
    omniClear.hidden = true;
  }

  omniClear.addEventListener('click', () => {
    omniInput.value = '';
    resetSearchIdle();
    omniInput.focus();
  });

  $('#tgPasteBtn').addEventListener('click', async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        omniInput.value = clip.trim();
        void runOmniQuery(clip.trim());
        return;
      }
    } catch {}
    omniInput.focus();
    toast('Вставь ссылку Spotify / YouTube / SoundCloud / Apple Music / Яндекс Музыка');
  });

  $$('#tgSourcePills .tg-src-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.searchSource = btn.dataset.src || 'all';
      $$('#tgSourcePills .tg-src-chip').forEach((b) => b.classList.toggle('selected', b === btn));
      const val = omniInput.value.trim();
      if (val && !/^https?:\/\//i.test(val)) void runTextSearch(val);
    });
  });

  function renderInspectedCard(info, fallbackUrl = '') {
    if (!info) { inspectCard.hidden = true; return; }
    inspectCard.hidden = false;
    if (info.kind === 'playlist') {
      const count = info.tracks?.length || 0;
      inspectCard.innerHTML = `
        <div class="tg-inspect-top">
          <div class="tg-inspect-cover">☰</div>
          <div class="tg-inspect-meta">
            <span class="tg-platform-badge">${esc(info.platform?.label || 'Collection')}</span>
            <b>${esc(info.title || 'Collection')}</b>
            <small>${pluralTracks(count)}</small>
          </div>
        </div>
        <button type="button" class="tg-primary-btn tg-full-btn" id="tgInspDlPl">↓ Скачать в чат (${Math.min(10, count)})</button>`;
      $('#tgInspDlPl')?.addEventListener('click', async () => {
        if (state.apiLive && INIT_DATA) {
          try {
            const res = await apiFetch('/api/download-batch', { method: 'POST', body: { title: info.title, tracks: (info.tracks || []).slice(0, 10) } });
            toast(res.message || 'Скачиваю треки…');
            return;
          } catch (e) { toast(e.message); return; }
        }
        openBotDeepLink(`u_${encodeBase64Url(fallbackUrl || info.url || '')}`);
      });
      return;
    }

    const tr = info.track || {};
    inspectCard.innerHTML = `
      <div class="tg-inspect-top">
        <div class="tg-inspect-cover" style="${tr.thumb ? `background:center/cover url('${esc(tr.thumb)}')` : ''}">${tr.thumb ? '' : '♫'}</div>
        <div class="tg-inspect-meta">
          <span class="tg-platform-badge">${esc(info.platform?.label || 'Track')}</span>
          <b>${esc(tr.title || 'Track')}</b>
          <small>${esc(tr.artist || '')}${tr.duration ? ` · ${fmtDur(tr.duration)}` : ''}</small>
        </div>
      </div>
      <div class="tg-inspect-actions">
        <button type="button" class="tg-primary-btn" id="tgInspDlTr">↓ Скачать MP3 в чат</button>
        <button type="button" class="tg-chrome-btn" id="tgInspFavTr">♡ В избранное</button>
      </div>`;
    $('#tgInspDlTr')?.addEventListener('click', () => void downloadTrackToTelegram(tr));
    $('#tgInspFavTr')?.addEventListener('click', () => toggleFavorite(tr));
  }

  async function runLinkInspect(rawUrl) {
    discoverIdle.hidden = true;
    searchBlock.hidden = true;
    sourcePills.hidden = true;
    inspectCard.hidden = false;
    inspectCard.innerHTML = '<div class="tg-empty-card">⏳ Проверяю ссылку (Spotify / YouTube / SoundCloud / Apple Music / Яндекс Музыка)…</div>';
    if (state.apiLive) {
      try {
        const res = await apiFetch('/api/inspect-url', { method: 'POST', body: { url: rawUrl }, timeoutMs: 32000 });
        if (res.ok && res.info) {
          renderInspectedCard(res.info, rawUrl);
          return;
        }
      } catch (err) {
        inspectCard.innerHTML = `<div class="tg-empty-card">❌ ${esc(err.message)}</div>`;
        return;
      }
    }
    inspectCard.innerHTML = `
      <div class="tg-inspect-top">
        <div class="tg-inspect-cover">🔗</div>
        <div class="tg-inspect-meta">
          <span class="tg-platform-badge">Ссылка</span>
          <b>Скачать через @${esc(BOT_USERNAME)}</b>
          <small>${esc(rawUrl.slice(0, 64))}</small>
        </div>
      </div>
      <button type="button" class="tg-primary-btn tg-full-btn" id="tgFallbackLinkBtn">↓ Скачать MP3 в чат</button>`;
    $('#tgFallbackLinkBtn')?.addEventListener('click', () => {
      const mYt = rawUrl.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
      if (mYt) { openBotDeepLink(`yt_${mYt[1]}`); return; }
      const enc = encodeBase64Url(rawUrl);
      if (enc.length <= 60) openBotDeepLink(`u_${enc}`);
      else toast('Отправь эту ссылку прямо в чат @StevsMedia_bot!');
    });
  }

  function searchLocalCatalog(query) {
    const q = query.toLowerCase();
    return CATALOG.filter((tr) => `${tr.title} ${tr.artist} ${tr.album}`.toLowerCase().includes(q)).slice(0, 14);
  }

  async function runTextSearch(query) {
    const mySeq = ++searchReqSeq;
    discoverIdle.hidden = true;
    inspectCard.hidden = true;
    sourcePills.hidden = false;
    searchBlock.hidden = false;
    $('#tgSearchTitle').textContent = `${t('results')}: «${query}»`;
    $('#tgSearchCount').textContent = '…';
    recordSearchLocal(query);

    const smMatches = searchLocalCatalog(query);
    if (state.searchSource === 'sm') {
      $('#tgSearchCount').textContent = pluralTracks(smMatches.length);
      renderTrackRows($('#tgSearchList'), smMatches, 'В каталоге StevsMedia не найдено — выбери Spotify, YouTube или SoundCloud.');
      return;
    }

    const searchStageLabel =
      state.searchSource === 'sp'
        ? 'Spotify'
        : state.searchSource === 'sc'
          ? 'SoundCloud'
          : state.searchSource === 'yt'
            ? 'YouTube'
            : 'Spotify и каталоге StevsMedia';
    if (smMatches.length && state.searchSource === 'all') {
      renderTrackRows($('#tgSearchList'), smMatches);
    } else {
      $('#tgSearchList').innerHTML = `<div class="tg-empty-card">🔎 Ищу треки в ${searchStageLabel}…</div>`;
    }

    if (!state.apiLive) {
      $('#tgSearchCount').textContent = pluralTracks(smMatches.length);
      if (!smMatches.length) {
        $('#tgSearchList').innerHTML = `
          <div class="tg-empty-card">
            <p style="margin:0 0 10px">Сервер поиска подключается — можно скачать мгновенно через чат бота:</p>
            <button type="button" class="tg-primary-btn" id="tgSearchBotFallback">🔎 Искать «${esc(query)}» в @${esc(BOT_USERNAME)}</button>
          </div>`;
        $('#tgSearchBotFallback')?.addEventListener('click', () => openBotDeepLink(`s_${encodeBase64Url(query.slice(0, 40))}`));
      }
      return;
    }

    try {
      const fetches = [];
      if (state.searchSource === 'all' || state.searchSource === 'sp') {
        fetches.push(apiFetch(`/api/search?q=${encodeURIComponent(query)}&source=sp`, { timeoutMs: 28000 }).catch(() => ({ items: [] })));
      } else if (state.searchSource === 'yt') {
        fetches.push(apiFetch(`/api/search?q=${encodeURIComponent(query)}&source=yt`, { timeoutMs: 28000 }).catch(() => ({ items: [] })));
      } else if (state.searchSource === 'sc') {
        fetches.push(apiFetch(`/api/search?q=${encodeURIComponent(query)}&source=sc`, { timeoutMs: 28000 }).catch(() => ({ items: [] })));
      }
      const results = await Promise.all(fetches);
      if (mySeq !== searchReqSeq) return;
      const extItems = results.flatMap((r) => (Array.isArray(r?.items) ? r.items : []));
      const combined = state.searchSource === 'all' ? [...extItems, ...smMatches] : extItems;
      const seen = new Set();
      const dedup = combined.filter((x) => {
        const key = x.url || x.catalogId || `${x.title}:${x.artist}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      $('#tgSearchCount').textContent = pluralTracks(dedup.length);
      renderTrackRows($('#tgSearchList'), dedup, 'Ничего не найдено. Попробуй другое название или вставь ссылку.');
    } catch (err) {
      if (mySeq !== searchReqSeq) return;
      $('#tgSearchCount').textContent = pluralTracks(smMatches.length);
      if (!smMatches.length) {
        $('#tgSearchList').innerHTML = `<div class="tg-empty-card">⚠️ ${esc(err.message)}</div>`;
      }
    }
  }

  async function runOmniQuery(raw) {
    const val = String(raw || '').trim();
    omniClear.hidden = !val;
    if (!val) { resetSearchIdle(); return; }
    if (/^https?:\/\//i.test(val)) {
      await runLinkInspect(val);
    } else {
      await runTextSearch(val);
    }
  }

  $('#tgOmniForm').addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(searchDebounce);
    void runOmniQuery(omniInput.value);
  });
  omniInput.addEventListener('input', () => {
    const v = omniInput.value.trim();
    omniClear.hidden = !v;
    clearTimeout(searchDebounce);
    if (!v) { resetSearchIdle(); return; }
    if (/^https?:\/\//i.test(v)) {
      void runLinkInspect(v);
      return;
    }
    searchDebounce = setTimeout(() => void runTextSearch(v), 500);
  });

  // -------------------------------------------------------------------------
  // SHAZAM ENGINE
  // -------------------------------------------------------------------------
  let shazamRecorder = null;
  let shazamStream = null;
  let shazamStopTimer = null;

  function stopShazamMic() {
    clearTimeout(shazamStopTimer);
    state.shazamActive = false;
    $('#tgShazamOrb')?.classList.remove('listening');
    try { if (shazamRecorder && shazamRecorder.state !== 'inactive') shazamRecorder.stop(); } catch {}
    try { shazamStream?.getTracks().forEach((tr) => tr.stop()); } catch {}
    shazamStream = null;
  }

  function openShazamSheet() {
    $('#tgShazamSheet').hidden = false;
    $('#tgShazamResult').hidden = true;
    $('#tgShazamStatus').textContent = state.apiLive
      ? t('shazamIdle')
      : 'Сервер Shazam подключается — выбери аудиофайл или отправь голосовое/кружок в @StevsMedia_bot';
  }
  function closeShazamSheet() {
    stopShazamMic();
    $('#tgShazamSheet').hidden = true;
  }
  $('#tgShazamBtn').addEventListener('click', openShazamSheet);
  $('#tgShazamHintBtn').addEventListener('click', openShazamSheet);
  $('#tgShazamClose').addEventListener('click', closeShazamSheet);
  $('#tgShazamSheet').addEventListener('click', (e) => { if (e.target === $('#tgShazamSheet')) closeShazamSheet(); });

  function renderShazamResult(tr) {
    const box = $('#tgShazamResult');
    box.hidden = false;
    box.innerHTML = `
      <div class="tg-inspect-card" style="margin-top:12px">
        <div class="tg-inspect-top">
          <div class="tg-inspect-cover" style="${tr.cover ? `background:center/cover url('${esc(tr.cover)}')` : ''}">${tr.cover ? '' : '🎙'}</div>
          <div class="tg-inspect-meta">
            <span class="tg-platform-badge">Shazam Match</span>
            <b>${esc(tr.title)}</b>
            <small>${esc(tr.artist)}${tr.album ? ` · ${esc(tr.album)}` : ''}</small>
          </div>
        </div>
        <div class="tg-inspect-actions">
          <button type="button" class="tg-primary-btn" id="tgShzDlBtn">↓ Скачать MP3 в чат</button>
          <button type="button" class="tg-chrome-btn" id="tgShzSearchBtn">🔎 Найти ещё</button>
        </div>
      </div>`;
    $('#tgShzDlBtn')?.addEventListener('click', () => {
      void downloadTrackToTelegram({
        title: tr.title,
        artist: tr.artist,
        album: tr.album || '',
        thumb: tr.cover || '',
        preferOriginalThumb: true,
        overrideTitle: tr.title,
        overrideArtist: tr.artist,
        catalogId: tr.catalogId || '',
        url: tr.url || `ytsearch1:${tr.artist} ${tr.title} audio`,
        source: 'shazam',
        platformLabel: 'Shazam',
      });
    });
    $('#tgShzSearchBtn')?.addEventListener('click', () => {
      closeShazamSheet();
      switchTab('search');
      omniInput.value = `${tr.artist} ${tr.title}`;
      void runTextSearch(`${tr.artist} ${tr.title}`);
    });
  }

  async function submitAudioToShazam(blob, mimeType) {
    const statusEl = $('#tgShazamStatus');
    if (!state.apiLive || !API_BASE) {
      statusEl.textContent = 'Нет соединения с Shazam API. Отправь голосовое или кружок прямо в чат @StevsMedia_bot — там Shazam работает мгновенно!';
      return;
    }
    statusEl.textContent = '⏳ Распознаю трек через Shazam…';
    try {
      const b64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Ошибка чтения аудио'));
        reader.readAsDataURL(blob);
      });
      const res = await apiFetch('/api/shazam', {
        method: 'POST',
        body: { audioBase64: b64, mimeType: mimeType || blob.type || 'audio/webm' },
        timeoutMs: 35000,
      });
      if (!res.ok || !res.track) {
        statusEl.textContent = `❌ ${res.error || 'Трек не распознан. Поднеси телефон ближе к звуку и попробуй ещё раз.'}`;
        return;
      }
      statusEl.textContent = `✅ Найдено: ${res.track.title} — ${res.track.artist}`;
      renderShazamResult(res.track);
    } catch (err) {
      statusEl.textContent = `❌ Ошибка Shazam: ${err.message}`;
    }
  }

  $('#tgShazamOrb').addEventListener('click', async () => {
    if (state.shazamActive) { stopShazamMic(); return; }
    const statusEl = $('#tgShazamStatus');
    $('#tgShazamResult').hidden = true;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      statusEl.textContent = 'Микрофон недоступен в этом окне — загрузи аудиофайл ниже или отправь голосовое/кружок в @StevsMedia_bot!';
      return;
    }
    try {
      shazamStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const pickedMime = candidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
      const chunks = [];
      shazamRecorder = pickedMime ? new MediaRecorder(shazamStream, { mimeType: pickedMime }) : new MediaRecorder(shazamStream);
      shazamRecorder.ondataavailable = (ev) => { if (ev.data?.size > 0) chunks.push(ev.data); };
      shazamRecorder.onstop = () => {
        const mime = shazamRecorder?.mimeType || pickedMime || 'audio/webm';
        const blob = new Blob(chunks, { type: mime });
        if (blob.size > 1500) void submitAudioToShazam(blob, mime);
        else statusEl.textContent = 'Запись слишком короткая — попробуй ещё раз (5–7 сек).';
      };
      state.shazamActive = true;
      $('#tgShazamOrb').classList.add('listening');
      statusEl.textContent = '🎙 Слушаю музыку… (7 сек, нажми ещё раз чтобы распознать раньше)';
      shazamRecorder.start();
      shazamStopTimer = setTimeout(() => stopShazamMic(), 7000);
    } catch {
      statusEl.textContent = 'Нет доступа к микрофону в Telegram WebView — загрузи аудиофайл ниже или отправь голосовое прямо в чат @StevsMedia_bot!';
    }
  });

  $('#tgShazamFileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 14 * 1024 * 1024) { toast('Файл до 14 МБ'); return; }
    void submitAudioToShazam(file, file.type || 'audio/mpeg');
  });

  // -------------------------------------------------------------------------
  // TAB 2: МЕДИАТЕКА (Downloads, Favorites, Recent + Synced Ecosystem Playlists)
  // -------------------------------------------------------------------------
  function getCombinedMiniFavorites() {
    const map = new Map();
    for (const item of state.miniFavorites) {
      map.set(item.catalogId || item.id, item);
    }
    return [...map.values()];
  }

  function openLibCollection(kind, plObj = null) {
    state.activeLibDetail = { kind, plObj };
    $('#tgLibOverview').hidden = true;
    $('#tgLibDetail').hidden = false;
    const titleEl = $('#tgLibDetailTitle');
    const listEl = $('#tgLibDetailList');
    const sendBtn = $('#tgLibDetailSendAll');
    sendBtn.hidden = true;

    if (kind === 'downloads') {
      titleEl.textContent = t('tgDownloads');
      renderTrackRows(listEl, state.telegramDownloads, 'Скачай любой трек через Поиск или скинь ссылку в чат бота — он сразу появится здесь.');
    } else if (kind === 'favorites') {
      titleEl.textContent = t('favTracks');
      renderTrackRows(listEl, getCombinedMiniFavorites(), 'Нажми ♡ на любом треке, чтобы сохранить его в любимые.');
    } else if (kind === 'recent') {
      titleEl.textContent = t('recentPlayed');
      renderTrackRows(listEl, state.recentPlayed, 'История прослушиваний появится здесь.');
    } else if (kind === 'playlist' && plObj) {
      titleEl.textContent = plObj.name || 'StevsMedia';
      const tracks = (plObj.trackIds || []).map((id) => CATALOG_BY_ID.get(id)).filter(Boolean);
      renderTrackRows(listEl, tracks, 'В этом плейлисте пока нет треков.');
    }
    if (state.highlightTrackId) {
      setTimeout(() => {
        const hiEl = listEl.querySelector('.is-highlighted');
        hiEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    }
  }

  function closeLibCollection() {
    state.activeLibDetail = null;
    state.highlightTrackId = '';
    $('#tgLibDetail').hidden = true;
    $('#tgLibOverview').hidden = false;
  }

  $('#tgLibBackBtn').addEventListener('click', closeLibCollection);
  $('#tgOpenDownloadsBtn').addEventListener('click', () => openLibCollection('downloads'));
  $('#tgOpenFavoritesBtn').addEventListener('click', () => openLibCollection('favorites'));
  $('#tgOpenRecentBtn').addEventListener('click', () => openLibCollection('recent'));

  $$('#tgLibFilterPills .tg-lib-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.libFilter = btn.dataset.libFilter || 'all';
      $$('#tgLibFilterPills .tg-lib-pill').forEach((b) => b.classList.toggle('selected', b === btn));
      if (state.libFilter === 'downloads') openLibCollection('downloads');
      else if (state.libFilter === 'favorites') openLibCollection('favorites');
      else closeLibCollection();
    });
  });

  function renderLibraryTab() {
    $('#tgDownloadsPlCount').textContent = `${pluralTracks(state.telegramDownloads.length)} · ${t('offlineAccess')}`;
    $('#tgFavoritesPlCount').textContent = pluralTracks(getCombinedMiniFavorites().length);
    $('#tgRecentPlCount').textContent = pluralTracks(state.recentPlayed.length);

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
                <small>${pluralTracks((pl.trackIds || []).length)} · StevsMedia</small>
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

  // -------------------------------------------------------------------------
  // TAB 3: ПРОФИЛЬ (Auto Telegram Avatar + Custom Override, NO Playlists/QR/Genres!)
  // -------------------------------------------------------------------------
  function resolveProfileAvatarUrl() {
    if (state.avatarDataUrl) return state.avatarDataUrl;
    if (state.tgPhotoUrl && /^https?:\/\//i.test(state.tgPhotoUrl)) return state.tgPhotoUrl;
    if (state.apiLive && API_BASE && TG_USER?.id) return `${API_BASE}/api/tg-avatar/${TG_USER.id}`;
    return '';
  }

  function renderProfileTab() {
    $('#tgProfileName').textContent = state.displayName || 'StevsMedia';
    $('#tgProfileHandle').textContent = state.username ? `@${state.username}` : 'StevsMedia ID';

    const avEl = $('#tgProfileAvatar');
    const initial = String(state.displayName || 'S').slice(0, 1).toUpperCase();
    const avatarSrc = resolveProfileAvatarUrl();
    if (avatarSrc) {
      avEl.style.backgroundImage = '';
      avEl.innerHTML = `<img src="${esc(avatarSrc)}" alt="">`;
      const img = avEl.querySelector('img');
      if (img) {
        img.onerror = () => {
          // If tgPhotoUrl expired, fall back to live bot /api/tg-avatar proxy, else initial letter!
          if (!state.avatarDataUrl && state.apiLive && API_BASE && TG_USER?.id && !img.dataset.triedProxy) {
            img.dataset.triedProxy = '1';
            img.src = `${API_BASE}/api/tg-avatar/${TG_USER.id}`;
          } else {
            avEl.textContent = initial;
          }
        };
      }
    } else {
      avEl.style.backgroundImage = '';
      avEl.textContent = initial;
    }

    const synced = Boolean(state.cloudEmail);
    $('#tgProfileEcoPill').textContent = synced ? '● StevsMedia Cloud' : '● Mini App';
    const stLine = $('#tgConnectStatusLine');
    stLine.textContent = synced ? `${t('signedInPrefix')}${state.cloudEmail}` : t('notSignedIn');
    stLine.classList.toggle('is-on', synced);
    $('#tgConnectDevicePill').textContent = synced ? t('connected') : t('signIn');
    $('#tgTileDlCount').textContent = pluralTracks(state.telegramDownloads.length);

    $('#tgStatTracks').textContent = String(state.telegramDownloads.length + getCombinedMiniFavorites().length);
    $('#tgStatPlays').textContent = String(state.stats30d.totalPlays || state.recentPlayed.length);
    $('#tgStatLikes').textContent = String(getCombinedMiniFavorites().length);

    const mins = Number(state.stats30d.totalMinutes) || 0;
    const hrs = Math.floor(mins / 60);
    $('#tgChartHours').textContent = hrs > 0 ? `${hrs} ч ${mins % 60} мин` : `${mins} мин`;
    const bars = Array.isArray(state.stats30d.bars) && state.stats30d.bars.length === 24 ? state.stats30d.bars : new Array(24).fill(0);
    const maxVal = Math.max(1, ...bars);
    $('#tgEqBars').innerHTML = bars
      .map((v) => {
        const pct = Math.max(12, Math.round((v / maxVal) * 100));
        return `<span class="tg-eq-bar" style="height:${pct}%"></span>`;
      })
      .join('');

    const recapCard = $('#tgRecapCard');
    if (state.recapSeasonActive && state.wrapped) {
      recapCard.hidden = false;
      $('#tgRecapTitle').textContent = `Итоги Нового года ${state.wrapped.year || new Date().getFullYear()}`;
      $('#tgRecapMetrics').innerHTML = `
        <div class="tg-recap-stat"><b>${state.wrapped.totalTracks || 0}</b><small>${t('statTracks')}</small></div>
        <div class="tg-recap-stat"><b>${state.wrapped.totalMinutes || 0}</b><small>мин</small></div>
        <div class="tg-recap-stat"><b>${esc(state.wrapped.topArtists?.[0]?.name || '—')}</b><small>топ артист</small></div>`;
    } else {
      recapCard.hidden = true;
    }

    $('#tgCloudSignedOutBox').hidden = synced;
    $('#tgCloudSignedInBox').hidden = !synced;
    if (synced) $('#tgCloudLinkedEmail').textContent = state.cloudEmail;
    $('#tgNameInput').value = state.displayName || '';
  }

  // Avatar Upload & Reset Back to Telegram Profile Photo
  function triggerAvatarPick() { $('#tgAvatarInput').click(); }
  $('#tgAvatarChangeBtn').addEventListener('click', triggerAvatarPick);
  $('#tgPickAvatarFromSheet').addEventListener('click', triggerAvatarPick);
  $('#tgResetTgAvatarBtn').addEventListener('click', async () => {
    state.avatarDataUrl = '';
    saveJson(k('avatar'), '');
    renderProfileTab();
    toast('Аватар синхронизирован с фото Telegram');
    if (state.apiLive && INIT_DATA) {
      apiFetch('/api/profile', { method: 'POST', body: { avatarDataUrl: '' } }).catch(() => {});
    }
  });

  $('#tgAvatarInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = async () => {
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        state.avatarDataUrl = dataUrl;
        saveJson(k('avatar'), dataUrl);
        renderProfileTab();
        toast('Аватар обновлён и синхронизируется!');
        if (state.apiLive && INIT_DATA) {
          await apiFetch('/api/profile', { method: 'POST', body: { avatarDataUrl: dataUrl } });
        }
      } catch (err) {
        toast(`Ошибка аватара: ${err.message}`);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.src = objUrl;
  });

  // Settings Sheet + 2 Clean Quick Tiles
  function openSettingsSheet(scrollToSection = '') {
    $('#tgSettingsSheet').hidden = false;
    $('#tgNameInput').value = state.displayName || '';
    $('#tgCloudAuthMsg').textContent = '';
    if (scrollToSection) {
      setTimeout(() => $(scrollToSection)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    }
  }
  function closeSettingsSheet() { $('#tgSettingsSheet').hidden = true; }

  $('#tgOpenSettingsBtn').addEventListener('click', () => openSettingsSheet());
  $('#tgConnectCardBtn').addEventListener('click', () => openAuthModal('signin'));
  $('#tgTopLangBtn').addEventListener('click', () => openSettingsSheet('#tgLangGrid'));
  $('#tgSettingsClose').addEventListener('click', closeSettingsSheet);
  $('#tgSettingsSheet').addEventListener('click', (e) => { if (e.target === $('#tgSettingsSheet')) closeSettingsSheet(); });

  $('#tgTileDownloads').addEventListener('click', () => { switchTab('library'); openLibCollection('downloads'); });
  $('#tgTileLang').addEventListener('click', () => openSettingsSheet('#tgLangGrid'));

  $('#tgProfileNameForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nm = $('#tgNameInput').value.trim().slice(0, 48);
    if (!nm) return;
    state.displayName = nm;
    saveJson(k('displayName'), nm);
    renderProfileTab();
    toast('Имя сохранено!');
    if (state.apiLive && INIT_DATA) {
      apiFetch('/api/profile', { method: 'POST', body: { displayName: nm } }).catch(() => {});
    }
  });

  $$('#tgThemeModeGrid .tg-mode-card').forEach((card) => {
    card.addEventListener('click', () => {
      const nextMode = card.dataset.themeMode || 'obsidian';
      applyTheme(state.themePreset, state.accentColor, nextMode);
      if (state.apiLive && INIT_DATA) {
        apiFetch('/api/profile', {
          method: 'POST',
          body: { themeMode: nextMode },
        }).catch(() => {});
      }
      const lbl = card.querySelector('.tg-mode-title')?.textContent?.trim() || nextMode;
      toast(`Тема: ${lbl}`);
    });
  });

  $$('#tgThemeGrid [data-preset]').forEach((tile) => {
    tile.addEventListener('click', () => {
      applyTheme(tile.dataset.preset, tile.dataset.accent, state.themeMode);
      if (state.apiLive && INIT_DATA) {
        apiFetch('/api/profile', {
          method: 'POST',
          body: { themePreset: tile.dataset.preset, accentColor: tile.dataset.accent },
        }).catch(() => {});
      }
      toast(`Цвет: ${tile.getAttribute('aria-label') || tile.dataset.preset}`);
    });
  });

  $$('#tgLangGrid .tg-lang-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLanguage(btn.dataset.lang, true);
      toast(btn.textContent.trim());
    });
  });

  // Direct StevsMedia Account Login (Email + Password OR Gmail OTP)
  $$('.tg-auth-tab[data-auth-mode]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const mode = tabBtn.dataset.authMode;
      $$('.tg-auth-tab[data-auth-mode]').forEach((b) => b.classList.toggle('selected', b === tabBtn));
      if ($('#tgPasswordLoginForm')) $('#tgPasswordLoginForm').hidden = mode !== 'password';
      if ($('#tgOtpLoginBox')) $('#tgOtpLoginBox').hidden = mode !== 'otp';
      if ($('#tgCloudAuthMsg')) $('#tgCloudAuthMsg').textContent = '';
    });
  });

  $('#tgPasswordLoginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#tgPwEmailInput').value.trim();
    const password = $('#tgPwPassInput').value;
    const msg = $('#tgCloudAuthMsg');
    if (!state.apiLive || !INIT_DATA) {
      msg.textContent = 'Открой Mini App через @StevsMedia_bot для входа в облако.';
      return;
    }
    msg.textContent = 'Выполняю вход…';
    try {
      const res = await apiFetch('/api/auth/login-password', { method: 'POST', body: { email, password } });
      if (res.ok) {
        state.cloudEmail = res.email || email;
        saveJson(k('cloudEmail'), state.cloudEmail);
        msg.textContent = '';
        $('#tgPwPassInput').value = '';
        await loadServerProfile();
        toast('✅ Аккаунт StevsMedia подключён!');
      }
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
    }
  });

  $('#tgPwSignupBtn')?.addEventListener('click', async () => {
    const email = $('#tgPwEmailInput').value.trim();
    const password = $('#tgPwPassInput').value;
    const msg = $('#tgCloudAuthMsg');
    if (!email || !email.includes('@')) { msg.textContent = 'Введи корректный e-mail.'; return; }
    if (password.length < 6) { msg.textContent = 'Пароль минимум 6 символов.'; return; }
    if (!state.apiLive || !INIT_DATA) { msg.textContent = 'Открой Mini App из Telegram.'; return; }
    msg.textContent = 'Создаю аккаунт…';
    try {
      const res = await apiFetch('/api/auth/signup-password', {
        method: 'POST',
        body: { email, password, displayName: state.displayName },
      });
      if (res.needsConfirm) {
        msg.textContent = `✉️ Проверь почту ${email} — перейди по ссылке подтверждения, затем нажми «Войти».`;
      } else {
        state.cloudEmail = res.email || email;
        saveJson(k('cloudEmail'), state.cloudEmail);
        msg.textContent = '';
        await loadServerProfile();
        toast('✅ Аккаунт создан и синхронизирован!');
      }
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
    }
  });

  let pendingOtpEmail = '';
  $('#tgCloudEmailForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#tgCloudEmailInput').value.trim();
    const msg = $('#tgCloudAuthMsg');
    if (!email) return;
    if (!state.apiLive || !INIT_DATA) { openBotDeepLink('login'); return; }
    msg.textContent = 'Отправляю код на почту…';
    try {
      await apiFetch('/api/auth/send-otp', { method: 'POST', body: { email } });
      pendingOtpEmail = email;
      $('#tgCloudOtpForm').hidden = false;
      msg.textContent = `✉️ Код отправлен на ${email}. Введи 6 цифр:`;
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
    }
  });

  $('#tgCloudOtpForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = $('#tgCloudOtpInput').value.trim();
    const msg = $('#tgCloudAuthMsg');
    if (!code || !pendingOtpEmail) return;
    msg.textContent = 'Проверяю код…';
    try {
      const res = await apiFetch('/api/auth/verify-otp', { method: 'POST', body: { email: pendingOtpEmail, code } });
      state.cloudEmail = res.email || pendingOtpEmail;
      saveJson(k('cloudEmail'), state.cloudEmail);
      $('#tgCloudOtpForm').hidden = true;
      msg.textContent = '';
      await loadServerProfile();
      toast('✅ Аккаунт StevsMedia синхронизирован!');
    } catch (err) {
      msg.textContent = `❌ ${err.message}`;
    }
  });

  $('#tgCloudLogoutBtn')?.addEventListener('click', async () => {
    if (state.apiLive && INIT_DATA) await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    state.cloudEmail = null;
    state.cloudPlaylists = [];
    state.cloudFavorites = [];
    saveJson(k('cloudEmail'), null);
    refreshAllViews();
    toast('Выход из аккаунта выполнен');
  });

  // -------------------------------------------------------------------------
  // Tab Navigation
  // -------------------------------------------------------------------------
  function switchTab(tab) {
    const clean = ['search', 'library', 'profile'].includes(tab) ? tab : 'search';
    state.activeTab = clean;
    $$('.tg-view').forEach((v) => v.classList.toggle('active', v.id === `view-${clean}`));
    $$('.tg-tabbar .tg-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === clean));
    if (clean === 'library' && state.apiLive && INIT_DATA) {
      void loadServerProfile();
    }
  }
  $$('.tg-tabbar .tg-tab').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

  function refreshAllViews() {
    renderGenres();
    renderSearchHistory();
    renderQuickDownloadsOnSearch();
    renderLibraryTab();
    renderProfileTab();
    syncDockUI();
  }

  // -------------------------------------------------------------------------
  // Live Server Discovery & Sync
  // -------------------------------------------------------------------------
  let _attachedClientSession = false;
  async function loadServerProfile() {
    if (!state.apiLive || !INIT_DATA) return;
    try {
      const me = await apiFetch('/api/me');
      if (!me.ok) return;
      if (me.user) {
        if (me.user.displayName) { state.displayName = me.user.displayName; saveJson(k('displayName'), state.displayName); }
        if (me.user.username) state.username = me.user.username;
        if (typeof me.user.avatarDataUrl === 'string') {
          state.avatarDataUrl = me.user.avatarDataUrl;
          saveJson(k('avatar'), state.avatarDataUrl);
        }
        if (me.user.themeMode || me.user.themePreset) {
          applyTheme(me.user.themePreset || state.themePreset, me.user.accentColor || state.accentColor, me.user.themeMode || state.themeMode);
        }
        if (me.user.lang && I18N[me.user.lang]) setLanguage(me.user.lang, false);
      }
      if (Array.isArray(me.accountKeys) && me.accountKeys.length) state.accountKeys = me.accountKeys;
      if (Array.isArray(me.searchHistory)) { state.searchHistory = me.searchHistory; saveJson(k('searchHistory'), state.searchHistory); }
      if (Array.isArray(me.miniFavorites)) { state.miniFavorites = me.miniFavorites; saveJson(k('miniFavorites'), state.miniFavorites); }
      if (Array.isArray(me.recentPlayed)) { state.recentPlayed = me.recentPlayed; saveJson(k('recentPlayed'), state.recentPlayed); }
      if (Array.isArray(me.telegramDownloads)) { state.telegramDownloads = me.telegramDownloads; saveJson(k('tgDownloads'), state.telegramDownloads); }

      if (me.linkedSession?.access_token && me.linkedSession?.user?.id) {
        state.supabaseSession = me.linkedSession;
        saveJson(k('sbSession'), state.supabaseSession);
      }
      if (me.linkedEmail) {
        state.cloudEmail = me.linkedEmail;
        saveJson(k('cloudEmail'), state.cloudEmail);
      } else if (state.supabaseSession?.access_token && state.supabaseSession?.user?.email) {
        state.cloudEmail = state.supabaseSession.user.email;
        saveJson(k('cloudEmail'), state.cloudEmail);
        if (!_attachedClientSession) {
          _attachedClientSession = true;
          void apiFetch('/api/auth/attach-session', {
            method: 'POST',
            body: {
              accessToken: state.supabaseSession.access_token,
              refreshToken: state.supabaseSession.refresh_token || '',
              expiresAt: state.supabaseSession.expires_at || 0,
            },
          })
            .then(() => pullSupabaseCloudLibrary())
            .catch(() => {});
        }
      }

      state.cloudFavorites = Array.isArray(me.cloudFavorites) ? me.cloudFavorites : [];
      state.cloudPlaylists = Array.isArray(me.cloudPlaylists) ? me.cloudPlaylists : [];
      if (me.stats30d) state.stats30d = me.stats30d;
      state.wrapped = me.wrapped || null;
      state.recapSeasonActive = Boolean(me.recapSeasonActive);
      refreshAllViews();
      connectSse();
    } catch {}
  }

  async function probeLiveApi() {
    let liveStorageUrl = '';
    try { liveStorageUrl = localStorage.getItem(API_STORAGE_KEY) || ''; } catch {}
    const candidates = [
      ...new Set(
        [paramApi, cachedApi, state.cloudBotApiUrl, liveStorageUrl, 'http://127.0.0.1:4380', 'http://localhost:4380']
          .filter((u) => u && /^https?:\/\//i.test(u))
      ),
    ];
    if (!candidates.length) return false;
    try {
      const winner = await Promise.any(
        candidates.map(async (candidate) => {
          const health = await apiFetch('/api/health', { timeoutMs: 2600, base: candidate });
          if (!health?.ok) throw new Error('unhealthy');
          return { candidate, health };
        })
      );
      API_BASE = winner.candidate;
      const bestToSave =
        winner.health.apiUrl && /^https:\/\//i.test(winner.health.apiUrl)
          ? winner.health.apiUrl.replace(/\/+$/, '')
          : winner.candidate;
      try { localStorage.setItem(API_STORAGE_KEY, bestToSave); } catch {}
      return true;
    } catch {
      return false;
    }
  }

  async function boot() {
    refreshAllViews();
    const pill = $('#tgConnPill');

    state.apiLive = await probeLiveApi();
    if (state.apiLive) {
      pill.textContent = '● Live + Shazam';
      pill.classList.add('is-live');
      renderProfileTab(); // Immediately load real Telegram avatar via /api/tg-avatar/:id if needed!
      await loadServerProfile();
    } else {
      pill.textContent = '● Telegram Ready';
      pill.classList.remove('is-live');
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.apiLive && INIT_DATA) void loadServerProfile();
    });

    const initTab = qs.get('tab');
    const initView = qs.get('view');
    const initQ = qs.get('q');
    const initSrc = qs.get('src');
    const initPl = qs.get('pl');
    const initShazam = qs.get('shazam');
    if (initSrc && ['all', 'sp', 'yt', 'sc', 'sm'].includes(initSrc)) {
      state.searchSource = initSrc;
      $$('#tgSourcePills .tg-src-chip').forEach((b) => b.classList.toggle('selected', b.dataset.src === initSrc));
    }
    if (initTab === 'library' || initTab === 'playlists') {
      switchTab('library');
      if (initView === 'downloads' || state.highlightTrackId) openLibCollection('downloads');
    } else if (initTab === 'profile') {
      switchTab('profile');
    }
    if (initPl) {
      switchTab('search');
      if (discoverIdle) discoverIdle.hidden = true;
      if (searchBlock) searchBlock.hidden = true;
      if (inspectCard) {
        inspectCard.hidden = false;
        inspectCard.innerHTML = '<div class="tg-empty-card">⏳ Загружаю весь плейлист…</div>';
      }
      apiFetch(`/api/inspect-payload?tok=${encodeURIComponent(initPl)}`, { timeoutMs: 18000 })
        .then((res) => {
          if (res?.info) renderInspectedCard(res.info);
        })
        .catch((err) => {
          if (inspectCard) {
            inspectCard.innerHTML = `<div class="tg-empty-card">⏳ ${esc(err?.message || 'Список устарел — вставь ссылку в поиск.')}</div>`;
          }
        });
    } else if (initQ) {
      switchTab('search');
      omniInput.value = initQ;
      void runOmniQuery(initQ);
    }
    if (initShazam === '1') {
      switchTab('search');
      openShazamSheet();
    }
  }

  // -------------------------------------------------------------------------
  // V11 Enhancements: Auth Modal ("Плашка"), Resolved URL Playlist + Track Cards,
  // TgSound-Style Green ✓ Checkmarks, Bot Playlists ("11") & Live Supabase Sync
  // -------------------------------------------------------------------------
  const SB_URL = 'https://jscitftgeeghztswzbfg.supabase.co';
  const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzY2l0ZnRnZWVnaHp0c3d6YmZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxODE4NTYsImV4cCI6MjExMTc1Nzg1Nn0.4zvAJSSV2kJP70h4ATjUKsz3fabVGNSyb-yoY-V-4HM';
  const SVG_GREEN_CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  const SVG_DL_CHAT = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/></svg>';

  function normTrackSig(tr) {
    return `${String(tr?.artist || '').toLowerCase().trim()}::${String(tr?.title || '').toLowerCase().trim()}`;
  }

  function isTrackDownloadedV11(tr) {
    if (!tr) return false;
    const cid = tr.catalogId || '';
    const tid = tr.id || '';
    const url = tr.url ? String(tr.url).replace(/[?&]si=[^&]+/g, '').trim() : '';
    const sig = normTrackSig(tr);
    return (state.telegramDownloads || []).some((d) => {
      if (cid && (d.catalogId === cid || d.id === cid)) return true;
      if (tid && (d.id === tid || d.catalogId === tid)) return true;
      if (url && d.url && String(d.url).replace(/[?&]si=[^&]+/g, '').trim() === url) return true;
      return sig !== '::' && normTrackSig(d) === sig;
    });
  }

  function markTrackDownloadedOptimistic(tr) {
    if (!tr || isTrackDownloadedV11(tr)) return;
    const item = {
      id: tr.id || `tg-${Date.now().toString(36)}`,
      catalogId: tr.catalogId || '',
      title: tr.title || 'Трек',
      artist: tr.artist || 'StevsMedia',
      duration: Number(tr.duration) || 0,
      thumbUrl: tr.cover || tr.thumbUrl || tr.thumb || '',
      cover: tr.cover || tr.thumbUrl || tr.thumb || '',
      url: tr.url || '',
      source: tr.source || 'telegram',
      ts: Date.now(),
    };
    state.telegramDownloads = [item, ...(state.telegramDownloads || [])].slice(0, 200);
    saveJson(k('tgDownloads'), state.telegramDownloads);
  }

  const _origRenderTrackRows = renderTrackRows;
  renderTrackRows = function (container, tracks, emptyText = 'Ничего не найдено.') {
    _origRenderTrackRows(container, tracks, emptyText);
    if (!container || !Array.isArray(tracks) || !tracks.length) return;
    const rows = container.querySelectorAll('.tg-track-row');
    rows.forEach((row, idx) => {
      const tr = tracks[idx];
      if (!tr) return;
      const dlBtn = row.querySelector('[data-dl-idx], .tg-row-dl-btn');
      if (!dlBtn) return;
      const done = isTrackDownloadedV11(tr);
      row.classList.toggle('is-downloaded', done);
      dlBtn.classList.toggle('is-downloaded', done);
      if (done) {
        dlBtn.innerHTML = SVG_GREEN_CHECK;
        dlBtn.title = 'Отправлено в Telegram (нажми для повтора)';
      } else if (!dlBtn.innerHTML.trim()) {
        dlBtn.innerHTML = SVG_DL_CHAT;
      }
    });
  };

  const _origDownloadTrackToTelegram = downloadTrackToTelegram;
  downloadTrackToTelegram = async function (track) {
    const res = await _origDownloadTrackToTelegram(track);
    if (track) {
      markTrackDownloadedOptimistic(track);
      document.querySelectorAll('.tg-track-row').forEach((row) => {
        const titleEl = row.querySelector('b');
        if (titleEl && titleEl.textContent === (track.title || '')) {
          row.classList.add('is-downloaded');
          const dlBtn = row.querySelector('[data-dl-idx], .tg-row-dl-btn');
          if (dlBtn) {
            dlBtn.classList.add('is-downloaded');
            dlBtn.innerHTML = SVG_GREEN_CHECK;
          }
        }
      });
      renderLibraryTab();
      renderProfileTab();
    }
    return res;
  };

  function normalizeInspectedTrack(item, platformId = 'youtube') {
    const cover = item?.thumb || item?.thumbUrl || item?.cover || '';
    const tid = item?.id || `url-${Math.random().toString(36).slice(2, 9)}`;
    return {
      id: tid,
      catalogId: '',
      title: item?.title || 'Трек',
      artist: item?.artist || item?.uploader || 'StevsMedia',
      album: item?.album || '',
      duration: Number(item?.duration) || 0,
      cover,
      thumbUrl: cover,
      preferOriginalThumb: Boolean(item?.preferOriginalThumb || cover),
      searchQuery: item?.searchQuery || '',
      platformLabel: item?.platformLabel || '',
      url: item?.url || '',
      source: item?.source || platformId || 'youtube',
    };
  }

  async function clientYoutubeOembedFallback(rawUrl) {
    if (!/(youtube\.com|youtu\.be|music\.youtube\.com)/i.test(rawUrl)) return null;
    try {
      const u = new URL(rawUrl);
      const vid = /youtu\.be$/i.test(u.hostname)
        ? u.pathname.replace(/^\/+/, '').split('/')[0]
        : u.searchParams.get('v') || '';
      if (!vid) return null;
      const canonical = `https://www.youtube.com/watch?v=${vid}`;
      const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(canonical)}&format=json`);
      if (!r.ok) return null;
      const d = await r.json().catch(() => null);
      if (!d?.title) return null;
      const cleanArtist = String(d.author_name || 'YouTube').replace(/\s*-\s*Topic$/i, '').trim();
      const thumb = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
      const isYtm = /music\.youtube\.com/i.test(rawUrl);
      const tr = {
        id: vid,
        title: d.title,
        artist: cleanArtist,
        duration: 0,
        thumb,
        thumbUrl: thumb,
        url: rawUrl,
        source: isYtm ? 'ytmusic' : 'youtube',
      };
      return {
        kind: 'track',
        platform: { id: isYtm ? 'ytmusic' : 'youtube', label: isYtm ? 'YouTube Music' : 'YouTube' },
        title: d.title,
        artist: cleanArtist,
        uploader: cleanArtist,
        duration: 0,
        thumb,
        thumbUrl: thumb,
        url: rawUrl,
        tracks: [tr],
      };
    } catch {
      return null;
    }
  }

  const _origRenderInspectedCard = renderInspectedCard;
  renderInspectedCard = function (info, fallbackUrl = '') {
    const card = $('#tgInspectCard');
    if (!card) return _origRenderInspectedCard(info, fallbackUrl);
    if (!info) {
      card.hidden = true;
      card.innerHTML = '';
      return;
    }
    const targetUrl = info.url || fallbackUrl || '';
    const isPlaylist =
      info.kind === 'playlist' || info.type === 'playlist' || (Array.isArray(info.tracks) && info.tracks.length > 1);
    const platformId = info.platform?.id || 'youtube';
    const rawTracks =
      Array.isArray(info.tracks) && info.tracks.length
        ? info.tracks
        : [
            {
              id: info.id || `url-${Date.now().toString(36)}`,
              title: info.title || 'Трек по ссылке',
              artist: info.artist || info.uploader || info.platform?.label || 'Telegram',
              duration: info.duration || 0,
              thumb: info.thumb || info.thumbUrl || '',
              url: targetUrl,
              source: platformId,
            },
          ];
    const normTracks = rawTracks.map((tr) => normalizeInspectedTrack(tr, platformId));
    const singleTrack = normTracks[0];
    const coverImg = info.thumb || info.thumbUrl || singleTrack?.cover || '';
    const badgeLabel = info.platform?.label || (isPlaylist ? 'Плейлист' : 'Трек');
    const title = info.title || singleTrack?.title || 'Трек по ссылке';
    const subText = isPlaylist
      ? `${info.uploader || badgeLabel} · ${pluralTracks(info.totalCount || normTracks.length)}`
      : `${info.artist || info.uploader || badgeLabel}${singleTrack?.duration ? ` · ${fmtDur(singleTrack.duration)}` : ''}`;

    const isFavSingle = singleTrack && isMiniFavorite(singleTrack.catalogId || singleTrack.id);
    const isDoneSingle = singleTrack && isTrackDownloadedV11(singleTrack);

    card.hidden = false;
    card.innerHTML = `
      <div class="tg-inspect-top">
        <div class="tg-inspect-cover">
          ${coverImg ? `<img src="${esc(coverImg)}" alt="">` : '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'}
        </div>
        <div class="tg-inspect-meta">
          <span class="tg-platform-badge">${esc(badgeLabel)}</span>
          <b>${esc(title)}</b>
          <small>${esc(subText)}</small>
        </div>
      </div>
      <div class="tg-inspect-actions">
        ${
          isPlaylist
            ? `
          <button type="button" class="tg-primary-cta" id="tgInspectBatchBtn">↓ Скачать (${Math.min(100, normTracks.length)})</button>
          <button type="button" class="tg-soft-btn" id="tgInspectSavePlBtn">+ В медиатеку</button>
        `
            : `
          <button type="button" class="tg-primary-cta" id="tgInspectDlOneBtn">${isDoneSingle ? '✓ Отправлено · Ещё раз' : '↓ Скачать MP3 в чат'}</button>
          <button type="button" class="tg-soft-btn ${isFavSingle ? 'is-fav' : ''}" id="tgInspectFavBtn">${isFavSingle ? '♥ В любимых' : '♡ В любимые'}</button>
        `
        }
      </div>
      ${
        isPlaylist
          ? `<div class="tg-inspect-tracks-wrap"><div class="tg-inspect-tracks-scroll" id="tgInspectTracksScroll"></div></div>`
          : ''
      }
    `;

    if (isPlaylist) {
      const listHost = card.querySelector('#tgInspectTracksScroll');
      if (listHost) renderTrackRows(listHost, normTracks);
      const batchBtn = card.querySelector('#tgInspectBatchBtn');
      if (batchBtn) {
        batchBtn.onclick = async () => {
          batchBtn.disabled = true;
          try {
            if (state.apiLive) {
              const r = await apiFetch('/api/download-batch', {
                method: 'POST',
                body: { title, tracks: normTracks.slice(0, 100) },
              });
              toast(r?.message || (r?.ok ? '⏳ Плейлист отправляется в чат!' : 'Ошибка отправки'));
            } else {
              openBotDeepLink(`u_${encodeBase64Url(targetUrl)}`);
            }
          } catch (err) {
            toast(err?.message || 'Ошибка скачивания');
          } finally {
            batchBtn.disabled = false;
          }
        };
      }
      const savePlBtn = card.querySelector('#tgInspectSavePlBtn');
      if (savePlBtn) {
        savePlBtn.onclick = async () => {
          if (!state.apiLive) {
            openBotDeepLink(`u_${encodeBase64Url(targetUrl)}`);
            return;
          }
          savePlBtn.disabled = true;
          try {
            const r = await apiFetch('/api/playlists', {
              method: 'POST',
              body: { name: title.slice(0, 50), tracks: normTracks.slice(0, 150) },
            });
            if (r?.playlists) {
              state.botPlaylists = r.playlists;
              saveJson(k('botPlaylists'), state.botPlaylists);
              renderLibraryTab();
              toast(`✅ Плейлист «${title.slice(0, 24)}» сохранён!`);
            }
          } catch (err) {
            toast(err?.message || 'Не удалось сохранить плейлист');
          } finally {
            savePlBtn.disabled = false;
          }
        };
      }
    } else if (singleTrack) {
      const dlOne = card.querySelector('#tgInspectDlOneBtn');
      if (dlOne) {
        dlOne.onclick = async () => {
          dlOne.disabled = true;
          dlOne.textContent = '⏳ Скачиваю…';
          try {
            await downloadTrackToTelegram(singleTrack);
            dlOne.textContent = '✓ Отправлено в чат';
          } catch {
            dlOne.textContent = '↓ Скачать MP3 в чат';
          } finally {
            dlOne.disabled = false;
          }
        };
      }
      const favBtn = card.querySelector('#tgInspectFavBtn');
      if (favBtn) {
        favBtn.onclick = () => {
          toggleFavorite(singleTrack);
          const nowFav = isMiniFavorite(singleTrack.catalogId || singleTrack.id);
          favBtn.classList.toggle('is-fav', nowFav);
          favBtn.textContent = nowFav ? '♥ В любимых' : '♡ В любимые';
        };
      }
    }
  };

  runLinkInspect = async function (rawUrl) {
    const cleanUrl = String(rawUrl || '').trim();
    if (!cleanUrl) return;
    if ($('#tgDiscoverIdle')) $('#tgDiscoverIdle').hidden = true;
    if ($('#tgSearchBlock')) $('#tgSearchBlock').hidden = true;

    const card = $('#tgInspectCard');
    if (card) {
      card.hidden = false;
      card.innerHTML = `<div class="tg-empty-card">⏳ Определяю трек или плейлист…</div>`;
    }

    if (!state.apiLive) {
      const ok = await probeLiveApi();
      state.apiLive = ok;
      if (ok && $('#tgConnPill')) {
        $('#tgConnPill').textContent = '● Live + Shazam';
        $('#tgConnPill').classList.add('is-live');
      }
    }
    let inspectErr = '';
    if (state.apiLive) {
      try {
        const res = await apiFetch('/api/inspect-url', { method: 'POST', body: { url: cleanUrl }, timeoutMs: 32000 });
        if (res?.info) {
          renderInspectedCard(res.info, cleanUrl);
          return;
        }
      } catch (err) {
        inspectErr = err?.message || '';
      }
    }

    const fb = await clientYoutubeOembedFallback(cleanUrl);
    if (fb) {
      renderInspectedCard(fb, cleanUrl);
      return;
    }

    if (inspectErr && card) {
      card.hidden = false;
      card.innerHTML = `<div class="tg-empty-card">⚠️ ${esc(inspectErr)}</div>`;
      return;
    }

    renderInspectedCard(
      {
        kind: 'track',
        platform: { id: 'web', label: 'Ссылка' },
        title: 'Скачать через @StevsMedia_bot',
        artist: cleanUrl,
        url: cleanUrl,
      },
      cleanUrl
    );
  };

  const _origRenderLibraryTab = renderLibraryTab;
  renderLibraryTab = function () {
    _origRenderLibraryTab();
    const sec = $('#tgEcoPlaylistsSection');
    const list = $('#tgEcoPlList');
    if (!sec || !list) return;
    if (state.libFilter !== 'all') return;

    const botPls = Array.isArray(state.botPlaylists) ? state.botPlaylists : [];
    const cloudPls = Array.isArray(state.cloudPlaylists) ? state.cloudPlaylists : [];
    if (!botPls.length && !cloudPls.length) {
      sec.hidden = true;
      return;
    }

    sec.hidden = false;
    list.innerHTML = '';

    botPls.forEach((pl) => {
      const tracks = Array.isArray(pl.tracks) ? pl.tracks : [];
      const firstCover = tracks.find((x) => x.thumbUrl || x.cover)?.thumbUrl || tracks.find((x) => x.cover)?.cover || '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tg-pl-card';
      btn.innerHTML = `
        <span class="tg-pl-thumb" style="${firstCover ? `background-image:url('${esc(firstCover)}');background-size:cover;background-position:center;` : ''}">${firstCover ? '' : '♫'}</span>
        <span class="tg-pl-meta">
          <b>${esc(pl.name || 'Плейлист')}</b>
          <small>${esc(pluralTracks(tracks.length))}</small>
        </span>
        <span class="tg-pl-pill-badge">Telegram</span>
      `;
      btn.onclick = () => {
        const mapped = tracks.map((x) => ({
          id: x.id || x.catalogId || x.audioId || `bpl-${Math.random().toString(36).slice(2, 8)}`,
          catalogId: x.catalogId || '',
          title: x.title || 'Трек',
          artist: x.artist || 'StevsMedia',
          duration: Number(x.duration) || 0,
          cover: x.thumbUrl || x.cover || '',
          thumbUrl: x.thumbUrl || x.cover || '',
          url: x.url || '',
          source: x.source || 'telegram',
          audioId: x.audioId || '',
        }));
        openLibCollection('bot_playlist', { id: pl.id, name: pl.name, tracks: mapped });
      };
      list.appendChild(btn);
    });

    cloudPls.forEach((cp) => {
      const tracks = (cp.trackIds || []).map((id) => CATALOG_BY_ID.get(id)).filter(Boolean);
      const cover = tracks.find((t) => t.cover)?.cover || '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tg-pl-card';
      btn.innerHTML = `
        <span class="tg-pl-thumb" style="${cover ? `background-image:url('${esc(cover)}');background-size:cover;background-position:center;` : ''}">${cover ? '' : '☁️'}</span>
        <span class="tg-pl-meta">
          <b>${esc(cp.name || 'Плейлист')}</b>
          <small>${esc(pluralTracks(tracks.length))}</small>
        </span>
        <span class="tg-chevron">›</span>
      `;
      btn.onclick = () => openLibCollection('cloud_playlist', { ...cp, tracks });
      list.appendChild(btn);
    });
  };

  const _origOpenLibCollection = openLibCollection;
  openLibCollection = function (kind, plObj = null) {
    if (kind === 'bot_playlist' && plObj) {
      state.activeLibDetail = { kind, plObj };
      const ov = $('#tgLibOverview');
      const det = $('#tgLibDetail');
      if (ov) ov.hidden = true;
      if (det) det.hidden = false;
      if ($('#tgLibDetailTitle')) $('#tgLibDetailTitle').textContent = plObj.name || 'Плейлист';
      const sendAllBtn = $('#tgLibDetailSendAll');
      if (sendAllBtn) {
        sendAllBtn.hidden = !(plObj.tracks || []).length;
        sendAllBtn.onclick = async () => {
          if (!state.apiLive) {
            toast('Дождись подключения live-бота');
            return;
          }
          sendAllBtn.disabled = true;
          try {
            await apiFetch('/api/playlists/send', { method: 'POST', body: { playlistId: plObj.id } });
            toast('⏳ Отправляю плейлист в чат Telegram!');
          } catch {
            toast('Не удалось отправить плейлист');
          } finally {
            sendAllBtn.disabled = false;
          }
        };
      }
      renderTrackRows($('#tgLibDetailList'), plObj.tracks || [], 'Плейлист пока пуст.');
      return;
    }
    return _origOpenLibCollection(kind, plObj);
  };

  async function pullSupabaseCloudLibrary() {
    const sess = state.supabaseSession;
    if (!sess?.access_token || !sess?.user?.id) return false;
    try {
      const r = await fetch(
        `${SB_URL}/rest/v1/user_library?user_id=eq.${encodeURIComponent(sess.user.id)}&select=data,updated_at`,
        { headers: { apikey: SB_ANON, Authorization: `Bearer ${sess.access_token}` } }
      );
      if (!r.ok) return false;
      const rows = await r.json().catch(() => []);
      const row = Array.isArray(rows) ? rows[0] : null;
      const data = row?.data;
      if (!data) return false;
      if (Array.isArray(data.favorites)) state.cloudFavorites = data.favorites;
      const playlists = Array.isArray(data.playlists) ? data.playlists : [];
      const meta = playlists.find((p) => p?.id === '__sync_meta__' || p?.kind === '__sync_meta__');
      state.cloudPlaylists = playlists.filter((p) => p?.id !== '__sync_meta__' && p?.kind !== '__sync_meta__');
      if (meta?.botApiUrl && /^https?:\/\//i.test(meta.botApiUrl)) {
        state.cloudBotApiUrl = meta.botApiUrl.replace(/\/+$/, '');
        saveJson(k('cloudBotApiUrl'), state.cloudBotApiUrl);
        if (!state.apiLive) {
          void probeLiveApi().then((ok) => {
            if (ok) {
              state.apiLive = true;
              if ($('#tgConnPill')) {
                $('#tgConnPill').textContent = '● Live + Shazam';
                $('#tgConnPill').classList.add('is-live');
              }
              void loadServerProfile();
            }
          });
        }
      }
      if (Array.isArray(meta?.telegramDownloads) && meta.telegramDownloads.length) {
        const mergedMap = new Map();
        [...meta.telegramDownloads, ...(state.telegramDownloads || [])].forEach((d) => {
          const key = d?.catalogId || d?.id;
          if (key && !mergedMap.has(key)) mergedMap.set(key, d);
        });
        state.telegramDownloads = [...mergedMap.values()].slice(0, 200);
        saveJson(k('tgDownloads'), state.telegramDownloads);
      }
      refreshAllViews();
      return true;
    } catch {
      return false;
    }
  }

  function renderAuthModalState() {
    const loggedIn = Boolean(state.cloudEmail || state.supabaseSession?.user?.email);
    const outBox = $('#tgModalLoggedOutBody');
    const inBox = $('#tgModalLinkedBody');
    if (outBox) outBox.hidden = loggedIn;
    if (inBox) inBox.hidden = !loggedIn;
    if (loggedIn && $('#tgModalLinkedEmail')) {
      $('#tgModalLinkedEmail').textContent = state.cloudEmail || state.supabaseSession?.user?.email || '';
    }
    const transferBtn = $('#tgTransferToBotBtn');
    if (transferBtn) {
      transferBtn.hidden = Boolean(!loggedIn || INIT_DATA);
    }
    if ($('#tgCloudSignedOutBox')) $('#tgCloudSignedOutBox').hidden = loggedIn;
    if ($('#tgCloudSignedInBox')) $('#tgCloudSignedInBox').hidden = !loggedIn;
    if (loggedIn && $('#tgCloudLinkedEmail')) {
      $('#tgCloudLinkedEmail').textContent = state.cloudEmail || state.supabaseSession?.user?.email || '';
    }
    const statusEl = $('#tgModalAuthStatus');
    if (statusEl && state.authStep !== 'otp' && !oauthBridgePollTimer) statusEl.textContent = '';

    const emailForm = $('#tgModalAuthForm');
    const otpBox = $('#tgModalOtpBox');
    const sentNote = $('#tgModalSentToNote');
    const onOtp = state.authStep === 'otp' && Boolean(state.authPendingEmail);
    if (emailForm) emailForm.hidden = onOtp;
    if (otpBox) otpBox.hidden = !onOtp;
    if (sentNote && onOtp) {
      sentNote.textContent =
        state.lang === 'ru' ? `Код отправлен на ${state.authPendingEmail}` : `Code sent to ${state.authPendingEmail}`;
    }
  }

  function openAuthModal() {
    const modal = $('#tgAuthModal');
    if (!modal) return;
    closeSettingsSheet();
    state.authStep = 'email';
    renderAuthModalState();
    modal.hidden = false;
    setTimeout(() => $('#tgModalEmail')?.focus(), 40);
  }

  function closeAuthModal() {
    if (oauthBridgePollTimer) {
      clearInterval(oauthBridgePollTimer);
      oauthBridgePollTimer = null;
    }
    const modal = $('#tgAuthModal');
    if (modal) modal.hidden = true;
  }

  let oauthBridgePollTimer = null;
  function stopOAuthBridgePoll() {
    if (oauthBridgePollTimer) {
      clearInterval(oauthBridgePollTimer);
      oauthBridgePollTimer = null;
    }
  }

  function startOAuthBridgePoll(bridge) {
    stopOAuthBridgePoll();
    const statusEl = $('#tgModalAuthStatus');
    let tries = 0;
    oauthBridgePollTimer = setInterval(async () => {
      tries += 1;
      if (tries > 150 || !state.apiLive || !INIT_DATA) {
        stopOAuthBridgePoll();
        return;
      }
      try {
        const res = await apiFetch(`/api/tg-oauth/poll?bridge=${encodeURIComponent(bridge)}`, { timeoutMs: 4000 });
        if (res?.status === 'linked' && res.supabaseSession?.access_token) {
          stopOAuthBridgePoll();
          state.supabaseSession = res.supabaseSession;
          state.cloudEmail = res.email || res.supabaseSession.user?.email || '';
          saveJson(k('sbSession'), state.supabaseSession);
          saveJson(k('cloudEmail'), state.cloudEmail);
          await loadServerProfile();
          await pullSupabaseCloudLibrary();
          renderAuthModalState();
          refreshAllViews();
          closeAuthModal();
          toast(`✅ Вход выполнен в Telegram: ${state.cloudEmail}`);
        } else if (res?.status === 'expired') {
          stopOAuthBridgePoll();
          if (statusEl) statusEl.textContent = 'Время ожидания истекло — введи Gmail выше или нажми ещё раз.';
        }
      } catch {}
    }, 1200);
  }

  async function startOAuthProvider(provider) {
    const statusEl = $('#tgModalAuthStatus');
    let redirectUrl = `${location.origin}${location.pathname}`;
    if (INIT_DATA && state.apiLive) {
      try {
        if (statusEl) statusEl.textContent = 'Подготавливаю быстрый возврат в Telegram…';
        const st = await apiFetch('/api/tg-oauth/start', { method: 'POST', timeoutMs: 5000 });
        if (st?.bridge) {
          const u = new URL(redirectUrl);
          u.searchParams.set('oauth_bridge', st.bridge);
          if (API_BASE) u.searchParams.set('api', API_BASE);
          if (BOT_USERNAME) u.searchParams.set('bot', BOT_USERNAME);
          redirectUrl = u.toString();
          startOAuthBridgePoll(st.bridge);
          if (statusEl) statusEl.textContent = 'Подтверди вход в окне — аккаунт сам подключится прямо в Telegram…';
        }
      } catch {}
    } else if (tg?.initData) {
      if (statusEl) statusEl.textContent = 'Совет: вход по Gmail-коду сверху завершается сразу внутри Telegram!';
    }
    const url = `${SB_URL}/auth/v1/authorize?provider=${encodeURIComponent(provider)}&redirect_to=${encodeURIComponent(redirectUrl)}`;
    if (tg?.openLink) {
      tg.openLink(url);
      toast(provider === 'google' ? 'Подтверди Google — мы вернём тебя в Telegram…' : 'Подтверди Apple — мы вернём тебя в Telegram…');
    } else {
      location.href = url;
    }
  }

  async function consumeMiniSupabaseHash() {
    const rawHash = (location.hash || '').replace(/^#/, '');
    if (!rawHash.includes('access_token=')) return;
    const hp = new URLSearchParams(rawHash);
    const accessToken = hp.get('access_token');
    if (!accessToken) return;
    const curQs = new URLSearchParams(location.search || '');
    const oauthBridge = curQs.get('oauth_bridge') || '';
    const bridgeApi = (curQs.get('api') || paramApi || cachedApi || state.cloudBotApiUrl || 'http://127.0.0.1:4380').replace(/\/+$/, '');
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    try {
      const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_ANON, Authorization: `Bearer ${accessToken}` } });
      if (!r.ok) return;
      const user = await r.json().catch(() => null);
      if (!user?.email) return;
      state.supabaseSession = { access_token: accessToken, refresh_token: hp.get('refresh_token') || '', user };
      state.cloudEmail = user.email;
      saveJson(k('sbSession'), state.supabaseSession);
      saveJson(k('cloudEmail'), state.cloudEmail);
      await pullSupabaseCloudLibrary();
      refreshAllViews();

      // If this OAuth flow was started inside Telegram Mini App, attach to Telegram ID & bounce user straight back into Telegram!
      if (oauthBridge) {
        const targetApi = (state.cloudBotApiUrl || bridgeApi || '').replace(/\/+$/, '');
        if (targetApi) {
          try {
            const bridgeRes = await fetch(`${targetApi}/api/tg-oauth/complete`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                bridge: oauthBridge,
                accessToken,
                refreshToken: hp.get('refresh_token') || '',
                expiresAt: Math.floor(Date.now() / 1000) + (Number(hp.get('expires_in')) || 3500),
              }),
            });
            const bridgeJson = await bridgeRes.json().catch(() => ({}));
            if (bridgeJson?.ok) {
              toast(`✅ ${user.email} подключён к Telegram! Возвращаю в бот…`);
              const tgResolve = `tg://resolve?domain=${encodeURIComponent(BOT_USERNAME)}&startapp=profile`;
              setTimeout(() => {
                try { location.href = tgResolve; } catch {}
              }, 350);
              return;
            }
          } catch {}
        }
      }

      toast(`✅ Вход выполнен: ${user.email}`);
    } catch {}
  }

  function bindAuthModalAndSettingsEnhancements() {
    const cardBtn = $('#tgConnectCardBtn');
    if (cardBtn) cardBtn.onclick = () => openAuthModal();
    const closeBtn = $('#tgAuthModalClose');
    if (closeBtn) closeBtn.onclick = closeAuthModal;
    $('#tgAuthModal')?.addEventListener('click', (e) => {
      if (e.target?.id === 'tgAuthModal') closeAuthModal();
    });

    $('#tgOAuthGoogleBtn')?.addEventListener('click', () => startOAuthProvider('google'));
    $('#tgOAuthAppleBtn')?.addEventListener('click', () => startOAuthProvider('apple'));

    async function sendEmailOtpCode(rawEmail) {
      const email = String(rawEmail || '').trim().toLowerCase();
      const statusEl = $('#tgModalAuthStatus');
      const submitBtn = $('#tgModalAuthSubmit');
      const resendBtn = $('#tgModalResendOtpBtn');
      if (!email || !email.includes('@') || !email.includes('.')) {
        if (statusEl) statusEl.textContent = 'Введи корректный Gmail / e-mail.';
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      if (resendBtn) resendBtn.disabled = true;
      if (statusEl) statusEl.textContent = 'Отправляю код на почту…';
      try {
        if (state.apiLive && INIT_DATA) {
          await apiFetch('/api/auth/send-otp', { method: 'POST', body: { email } });
        } else {
          const r = await fetch(`${SB_URL}/auth/v1/otp`, {
            method: 'POST',
            headers: { apikey: SB_ANON, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, create_user: true }),
          });
          if (!r.ok) {
            const errJ = await r.json().catch(() => ({}));
            throw new Error(errJ?.msg || errJ?.error_description || 'Не удалось отправить код на почту');
          }
        }
        state.authPendingEmail = email;
        state.authStep = 'otp';
        renderAuthModalState();
        if (statusEl) statusEl.textContent = `✉️ Введи 6-значный код из письма на ${email}`;
        setTimeout(() => $('#tgModalOtpCode')?.focus(), 40);
      } catch (err) {
        if (statusEl) statusEl.textContent = err?.message || 'Ошибка отправки кода.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (resendBtn) resendBtn.disabled = false;
      }
    }

    $('#tgModalAuthForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      void sendEmailOtpCode($('#tgModalEmail')?.value);
    });

    $('#tgModalChangeEmailBtn')?.addEventListener('click', () => {
      state.authStep = 'email';
      renderAuthModalState();
      if ($('#tgModalAuthStatus')) $('#tgModalAuthStatus').textContent = '';
      setTimeout(() => $('#tgModalEmail')?.focus(), 40);
    });

    $('#tgModalResendOtpBtn')?.addEventListener('click', () => {
      void sendEmailOtpCode(state.authPendingEmail || $('#tgModalEmail')?.value);
    });

    const verifyOtp = async () => {
      const code = String($('#tgModalOtpCode')?.value || '').replace(/\s+/g, '').trim();
      const email = state.authPendingEmail || String($('#tgModalEmail')?.value || '').trim().toLowerCase();
      const statusEl = $('#tgModalAuthStatus');
      const verifyBtn = $('#tgModalVerifyOtpBtn');
      if (!email || code.length < 6) {
        if (statusEl) statusEl.textContent = 'Введи 6-значный код из письма.';
        return;
      }
      if (verifyBtn) verifyBtn.disabled = true;
      if (statusEl) statusEl.textContent = 'Проверяю код…';
      try {
        if (state.apiLive && INIT_DATA) {
          const res = await apiFetch('/api/auth/verify-otp', { method: 'POST', body: { email, code } });
          state.cloudEmail = res?.email || email;
          state.cloudFavorites = res?.cloudFavorites || [];
          state.cloudPlaylists = res?.cloudPlaylists || [];
        } else {
          const r = await fetch(`${SB_URL}/auth/v1/verify`, {
            method: 'POST',
            headers: { apikey: SB_ANON, 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, token: code, type: 'email' }),
          });
          const sbJson = await r.json().catch(() => ({}));
          if (!r.ok || !sbJson?.access_token) throw new Error(sbJson?.msg || 'Код не подошёл');
          state.supabaseSession = sbJson;
          state.cloudEmail = sbJson.user?.email || email;
          saveJson(k('sbSession'), state.supabaseSession);
          await pullSupabaseCloudLibrary();
        }
        state.authStep = 'email';
        state.authPendingEmail = '';
        saveJson(k('cloudEmail'), state.cloudEmail);
        if (state.apiLive) await loadServerProfile();
        renderAuthModalState();
        refreshAllViews();
        closeAuthModal();
        toast(`✅ Аккаунт подключён: ${state.cloudEmail}`);
      } catch (err) {
        if (statusEl) statusEl.textContent = err?.message || 'Неверный или просроченный код.';
      } finally {
        if (verifyBtn) verifyBtn.disabled = false;
      }
    };

    $('#tgModalVerifyOtpBtn')?.addEventListener('click', () => {
      void verifyOtp();
    });
    $('#tgModalOtpCode')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void verifyOtp();
      }
    });

    const handleLogout = async () => {
      if (state.apiLive && INIT_DATA) await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      state.cloudEmail = null;
      state.supabaseSession = null;
      state.cloudFavorites = [];
      state.cloudPlaylists = [];
      saveJson(k('cloudEmail'), null);
      saveJson(k('sbSession'), null);
      renderAuthModalState();
      refreshAllViews();
      closeAuthModal();
      toast('Выход выполнен');
    };
    $('#tgModalLogoutBtn')?.addEventListener('click', handleLogout);
    $('#tgTransferToBotBtn')?.addEventListener('click', async () => {
      if (!state.supabaseSession?.access_token) return;
      const apiBase = (API_BASE || state.cloudBotApiUrl || 'http://127.0.0.1:4380').replace(/\/+$/, '');
      try {
        const res = await fetch(`${apiBase}/api/tg-connect/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: state.supabaseSession.user?.id || '',
            email: state.cloudEmail || state.supabaseSession.user?.email || '',
            supabaseSession: {
              email: state.cloudEmail || state.supabaseSession.user?.email || '',
              userId: state.supabaseSession.user?.id || '',
              accessToken: state.supabaseSession.access_token,
              refreshToken: state.supabaseSession.refresh_token || '',
              expiresAt: state.supabaseSession.expires_at || Math.floor(Date.now() / 1000) + 3500,
            },
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (data?.botDeepLink) {
          location.href = data.botDeepLink;
          return;
        }
      } catch {}
      openBotDeepLink('login');
    });
    const oldLogout = $('#tgCloudLogoutBtn');
    if (oldLogout) oldLogout.onclick = handleLogout;

    const openSettingsAuthBtn = $('#tgSettingsOpenAuthBtn');
    if (openSettingsAuthBtn) {
      openSettingsAuthBtn.onclick = () => {
        closeSettingsSheet();
        openAuthModal('signin');
      };
    }

    // Inside Telegram Mini App WebView, never kick users out to an external browser for OAuth;
    // keep inline Gmail OTP + Email/Password forms inside the modal instead.
    const inTgWebView = Boolean(
      INIT_DATA ||
      TG_USER?.id ||
      (window.Telegram?.WebApp?.platform && window.Telegram.WebApp.platform !== 'unknown') ||
      /(?:tgWebAppData|tgWebAppPlatform)=/i.test(`${location.search}${location.hash}`)
    );
    const syncAuthModalTabsAndPlatform = (preferredTab) => {
      const extBlock = $('#tgOAuthExternalBlock');
      if (extBlock) extBlock.hidden = inTgWebView;
      const tab = preferredTab || ($('#tgModalPasswordForm') && !$('#tgModalPasswordForm').hidden ? 'password' : 'otp');
      const otpTabBtn = $('#tgAuthTabOtpBtn');
      const passTabBtn = $('#tgAuthTabPassBtn');
      const otpForm = $('#tgModalAuthForm');
      const passForm = $('#tgModalPasswordForm');
      const otpBox = $('#tgModalOtpBox');
      const subEl = $('#tgModalAuthSub');
      if (otpTabBtn) {
        otpTabBtn.classList.toggle('is-active', tab === 'otp');
        otpTabBtn.setAttribute('aria-selected', tab === 'otp' ? 'true' : 'false');
      }
      if (passTabBtn) {
        passTabBtn.classList.toggle('is-active', tab === 'password');
        passTabBtn.setAttribute('aria-selected', tab === 'password' ? 'true' : 'false');
      }
      if (tab === 'password') {
        if (otpForm) otpForm.hidden = true;
        if (otpBox) otpBox.hidden = true;
        if (passForm) passForm.hidden = false;
        const passEmail = $('#tgModalPassEmail');
        const otpEmail = $('#tgModalEmail');
        if (passEmail && !passEmail.value && (otpEmail?.value || state.cloudEmail)) {
          passEmail.value = String(otpEmail?.value || state.cloudEmail || '').trim();
        }
        if (subEl) {
          subEl.textContent = 'Войди по почте и паролю StevsMedia — музыка и Telegram-загрузки синхронизируются внутри приложения.';
        }
      } else {
        if (passForm) passForm.hidden = true;
        if (otpForm && (!otpBox || otpBox.hidden)) otpForm.hidden = false;
        if (subEl) {
          subEl.textContent = inTgWebView
            ? 'Введи Gmail — код придёт на почту, вход завершится прямо здесь внутри Telegram.'
            : 'Введи Gmail — код придёт на почту, или войди по паролю прямо здесь.';
        }
      }
    };

    const _origRenderAuthModalState = renderAuthModalState;
    renderAuthModalState = function () {
      _origRenderAuthModalState();
      syncAuthModalTabsAndPlatform();
    };
    const _origOpenAuthModal = openAuthModal;
    openAuthModal = function (...args) {
      _origOpenAuthModal(...args);
      syncAuthModalTabsAndPlatform('otp');
    };
    syncAuthModalTabsAndPlatform('otp');

    $('#tgAuthTabOtpBtn')?.addEventListener('click', () => {
      if ($('#tgModalAuthStatus')) $('#tgModalAuthStatus').textContent = '';
      syncAuthModalTabsAndPlatform('otp');
    });
    $('#tgAuthTabPassBtn')?.addEventListener('click', () => {
      if ($('#tgModalAuthStatus')) $('#tgModalAuthStatus').textContent = '';
      syncAuthModalTabsAndPlatform('password');
      setTimeout(() => ($('#tgModalPassEmail')?.value ? $('#tgModalPassInput') : $('#tgModalPassEmail'))?.focus(), 30);
    });

    $('#tgModalPasswordForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = String($('#tgModalPassEmail')?.value || '').trim().toLowerCase();
      const password = String($('#tgModalPassInput')?.value || '');
      const statusEl = $('#tgModalAuthStatus');
      const submitBtn = $('#tgModalPassSubmit');
      if (!email || password.length < 6) {
        if (statusEl) statusEl.textContent = 'Введи почту и пароль (минимум 6 символов)';
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      if (statusEl) statusEl.textContent = 'Выполняем вход…';
      try {
        const res = await fetch(`${SB_URL}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: SB_ANON },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.access_token || !data?.user) {
          const msg = data?.msg || data?.error_description || data?.error || 'Неверная почта или пароль';
          if (statusEl) statusEl.textContent = msg;
          return;
        }
        const expiresAt = Math.floor(Date.now() / 1000) + Number(data.expires_in || 3500);
        state.supabaseSession = {
          access_token: data.access_token,
          refresh_token: data.refresh_token || '',
          user: data.user,
          expires_at: expiresAt,
        };
        state.cloudEmail = String(data.user.email || email).trim().toLowerCase();
        saveJson(k('sbSession'), state.supabaseSession);
        saveJson(k('cloudEmail'), state.cloudEmail);

        if (statusEl) statusEl.textContent = 'Синхронизация медиатеки и подключений…';
        await pullSupabaseCloudLibrary();

        const live = await probeLiveApi();
        if (live) {
          state.apiLive = true;
          if ($('#tgConnPill')) {
            $('#tgConnPill').textContent = '● Live + Shazam';
            $('#tgConnPill').classList.add('is-live');
          }
          connectSse();
        }
        if (state.apiLive && INIT_DATA) {
          await apiFetch('/api/auth/attach-session', {
            method: 'POST',
            body: {
              supabaseSession: {
                email: state.cloudEmail,
                userId: data.user.id || '',
                accessToken: data.access_token,
                refreshToken: data.refresh_token || '',
                expiresAt,
              },
            },
          }).catch(() => {});
        }
        if (state.apiLive) await loadServerProfile();
        renderAuthModalState();
        refreshAllViews();
        closeAuthModal();
        toast(`Вход выполнен: ${state.cloudEmail}`);
      } catch (err) {
        if (statusEl) statusEl.textContent = String(err?.message || 'Ошибка входа');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  const _origLoadServerProfile = loadServerProfile;
  loadServerProfile = async function () {
    const res = await _origLoadServerProfile();
    if (state.apiLive) {
      try {
        const me = await apiFetch('/api/me');
        if (Array.isArray(me?.playlists)) {
          state.botPlaylists = me.playlists;
          saveJson(k('botPlaylists'), state.botPlaylists);
        }
        if (Array.isArray(me?.telegramDownloads)) {
          state.telegramDownloads = me.telegramDownloads;
          saveJson(k('tgDownloads'), state.telegramDownloads);
        }
        if (Array.isArray(me?.miniFavorites)) {
          state.miniFavorites = me.miniFavorites;
          saveJson(k('miniFavorites'), state.miniFavorites);
        }
        if (Array.isArray(me?.recentPlayed)) {
          state.recentPlayed = me.recentPlayed;
          saveJson(k('recentPlayed'), state.recentPlayed);
        }
        refreshAllViews();
      } catch {}
    }
    return res;
  };

  const _origConnectSse = connectSse;
  connectSse = function () {
    _origConnectSse();
    if (state.sse && !state.sse.__v11Bound) {
      state.sse.__v11Bound = true;
      state.sse.addEventListener('library_updated', () => {
        void loadServerProfile();
      });
    }
  };

  function resetViewportHorizontalScroll() {
    try {
      document.documentElement.scrollLeft = 0;
      document.body.scrollLeft = 0;
      if ($('#tgShell')) $('#tgShell').scrollLeft = 0;
      if ($('#tgMain')) $('#tgMain').scrollLeft = 0;
    } catch {}
  }

  const _origSwitchTab = switchTab;
  switchTab = function (tab) {
    const r = _origSwitchTab(tab);
    resetViewportHorizontalScroll();
    return r;
  };

  let _attachedCloudUid = '';
  async function ensureSessionAttachedToBot() {
    const token = state.supabaseSession?.access_token;
    const uid = state.supabaseSession?.user?.id || '';
    if (!token || !state.apiLive || !INIT_DATA) return;
    if (uid && _attachedCloudUid === uid) return;
    try {
      await apiFetch('/api/auth/attach-session', {
        method: 'POST',
        body: {
          supabaseSession: {
            email: state.cloudEmail || state.supabaseSession?.user?.email || '',
            userId: uid,
            accessToken: token,
            refreshToken: state.supabaseSession?.refresh_token || '',
            expiresAt: state.supabaseSession?.expires_at || Math.floor(Date.now() / 1000) + 3500,
          },
        },
      });
      if (uid) _attachedCloudUid = uid;
    } catch {}
  }

  async function onLiveTunnelConnected() {
    state.apiLive = true;
    if ($('#tgConnPill')) {
      $('#tgConnPill').textContent = '● Live + Shazam';
      $('#tgConnPill').classList.add('is-live');
    }
    await ensureSessionAttachedToBot();
    await loadServerProfile();
    connectSse();
  }

  async function bootV11() {
    await consumeMiniSupabaseHash();
    await boot();
    bindAuthModalAndSettingsEnhancements();
    resetViewportHorizontalScroll();
    await pullSupabaseCloudLibrary();
    if (!state.apiLive) {
      const okNow = await probeLiveApi();
      if (okNow) await onLiveTunnelConnected();
    } else {
      await ensureSessionAttachedToBot();
    }
    setInterval(() => {
      if (!state.apiLive) {
        void probeLiveApi().then((ok) => {
          if (ok) void onLiveTunnelConnected();
        });
      }
    }, 12000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        void pullSupabaseCloudLibrary().then((hasCloud) => {
          if (!state.apiLive) {
            void probeLiveApi().then((ok) => {
              if (ok) void onLiveTunnelConnected();
            });
          } else {
            void loadServerProfile();
            if (hasCloud) renderAuthModalState();
          }
        });
      }
    });
  }

  void bootV11();
})();
