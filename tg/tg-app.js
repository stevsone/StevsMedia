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
  // Keep the six bundled dictionaries; the shared language picker provides the full locale list.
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
      servicesHint: 'Автоопределение: Spotify · YouTube · SoundCloud · Apple · Яндекс',
      shazamBtn: 'Shazam',
      srcAll: 'Все',
      results: 'Результаты',
      recentSearches: 'Недавние поиски',
      clear: 'Очистить',
      genres: 'Жанры',
      tgDownloads: 'Плейлист Telegram',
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

  const EXTRA_I18N = {
    ru: {
      ecoTitle: 'Подключение',
      ecoConnectBtn: 'Подключить',
      ecoConnectedBtn: 'Подключено',
      ecoDisconnectBtn: 'Отключить',
      ecoStatusOff: 'Не подключено',
      ecoStatusOn: 'Подключено',
      langRowTitle: 'Язык',
      langRowSub: 'Выбери язык приложения',
      langSection: 'Язык',
      langSearchPlaceholder: 'Поиск языка…',
      playbackTitle: 'Воспроизведение и контент',
      explicitTitle: 'Контент для взрослых (Explicit)',
      explicitSub: 'Разрешить треки с пометкой E',
      autoplayTitle: 'Музыка нон-стоп',
      autoplaySub: 'Включать похожие треки после завершения очереди',
      settingsTitle: 'Настройки',
      ecoPlaylists: 'Плейлисты',
      ecoSynced: 'Telegram и StevsMedia',
      createPlBtn: '＋ Создать',
      pillPlaylists: 'Плейлисты',
      offlineDownload: '↓ Скачать',
      offlineSaved: '✓ Офлайн',
    },
    en: {
      ecoTitle: 'Connection',
      ecoConnectBtn: 'Connect',
      ecoConnectedBtn: 'Connected',
      ecoDisconnectBtn: 'Disconnect',
      ecoStatusOff: 'Not connected',
      ecoStatusOn: 'Connected',
      langRowTitle: 'Language',
      langRowSub: 'Choose app language',
      langSection: 'Language',
      langSearchPlaceholder: 'Filter languages…',
      playbackTitle: 'Playback & Content',
      explicitTitle: 'Explicit Content',
      explicitSub: 'Allow tracks marked E (Explicit)',
      autoplayTitle: 'Autoplay',
      autoplaySub: 'Keep playing similar tracks when your queue ends',
      settingsTitle: 'Settings',
      ecoPlaylists: 'Playlists',
      ecoSynced: 'Telegram & StevsMedia',
      createPlBtn: '＋ Create',
      pillPlaylists: 'Playlists',
      offlineDownload: '↓ Download',
      offlineSaved: '✓ Offline',
    },
    zh: {
      ecoTitle: '连接',
      ecoConnectBtn: '连接',
      ecoConnectedBtn: '已连接',
      ecoDisconnectBtn: '断开',
      ecoStatusOff: '未连接',
      ecoStatusOn: '已连接',
      langRowTitle: '语言',
      langRowSub: '选择应用语言',
      langSection: '语言',
      langSearchPlaceholder: '搜索语言…',
      playbackTitle: '播放与内容',
      explicitTitle: '露骨内容 (Explicit)',
      explicitSub: '允许标记为 E 的曲目',
      autoplayTitle: '自动连播',
      autoplaySub: '播放结束后自动推荐相似曲目',
      settingsTitle: '设置',
      ecoPlaylists: '歌单',
      ecoSynced: 'Telegram 与 StevsMedia',
      createPlBtn: '＋ 创建',
      pillPlaylists: '歌单',
      offlineDownload: '↓ 下载',
      offlineSaved: '✓ 已离线',
    },
    de: {
      ecoTitle: 'Verbindung',
      ecoConnectBtn: 'Verbinden',
      ecoConnectedBtn: 'Verbunden',
      ecoDisconnectBtn: 'Trennen',
      ecoStatusOff: 'Nicht verbunden',
      ecoStatusOn: 'Verbunden',
      langRowTitle: 'Sprache',
      langRowSub: 'App-Sprache wählen',
      langSection: 'Sprache',
      langSearchPlaceholder: 'Sprache suchen…',
      playbackTitle: 'Wiedergabe & Inhalt',
      explicitTitle: 'Explicit-Inhalte',
      explicitSub: 'Titel mit E-Markierung erlauben',
      autoplayTitle: 'Autoplay',
      autoplaySub: 'Ähnliche Titel nach der Warteschlange abspielen',
      settingsTitle: 'Einstellungen',
      ecoPlaylists: 'Playlists',
      ecoSynced: 'Telegram & StevsMedia',
      createPlBtn: '＋ Erstellen',
      pillPlaylists: 'Playlists',
      offlineDownload: '↓ Laden',
      offlineSaved: '✓ Offline',
    },
    es: {
      ecoTitle: 'Conexión',
      ecoConnectBtn: 'Conectar',
      ecoConnectedBtn: 'Conectado',
      ecoDisconnectBtn: 'Desconectar',
      ecoStatusOff: 'Sin conectar',
      ecoStatusOn: 'Conectado',
      langRowTitle: 'Idioma',
      langRowSub: 'Elige el idioma de la app',
      langSection: 'Idioma',
      langSearchPlaceholder: 'Buscar idioma…',
      playbackTitle: 'Reproducción y contenido',
      explicitTitle: 'Contenido explícito',
      explicitSub: 'Permitir canciones con etiqueta E',
      autoplayTitle: 'Reproducción automática',
      autoplaySub: 'Seguir reproduciendo temas similares',
      settingsTitle: 'Ajustes',
      ecoPlaylists: 'Playlists',
      ecoSynced: 'Telegram y StevsMedia',
      createPlBtn: '＋ Crear',
      pillPlaylists: 'Playlists',
      offlineDownload: '↓ Descargar',
      offlineSaved: '✓ Sin conexión',
    },
    fr: {
      ecoTitle: 'Connexion',
      ecoConnectBtn: 'Connecter',
      ecoConnectedBtn: 'Connecté',
      ecoDisconnectBtn: 'Déconnecter',
      ecoStatusOff: 'Non connecté',
      ecoStatusOn: 'Connecté',
      langRowTitle: 'Langue',
      langRowSub: 'Choisir la langue de l’app',
      langSection: 'Langue',
      langSearchPlaceholder: 'Rechercher une langue…',
      playbackTitle: 'Lecture et contenu',
      explicitTitle: 'Contenu explicite',
      explicitSub: 'Autoriser les titres marqués E',
      autoplayTitle: 'Lecture en continu',
      autoplaySub: 'Lire des titres similaires après la file',
      settingsTitle: 'Réglages',
      ecoPlaylists: 'Playlists',
      ecoSynced: 'Telegram et StevsMedia',
      createPlBtn: '＋ Créer',
      pillPlaylists: 'Playlists',
      offlineDownload: '↓ Télécharger',
      offlineSaved: '✓ Hors ligne',
    },
  };

  function resolveMiniDictCode(code) {
    if (window.StevsI18n?.resolveDictCode) return window.StevsI18n.resolveDictCode(code);
    const clean = String(code || 'ru').toLowerCase().split('-')[0];
    return I18N[clean] ? clean : 'en';
  }

  function formatMiniLangLabel(code) {
    if (window.StevsI18n?.formatLanguageLabel) return window.StevsI18n.formatLanguageLabel(code);
    const meta = LANG_META[code] || LANG_META.ru;
    return meta.native;
  }

  function t(key) {
    const code = resolveMiniDictCode(state?.lang || 'ru');
    const extra = EXTRA_I18N[code] || EXTRA_I18N.en;
    if (extra && extra[key]) return extra[key];
    const dict = I18N[code] || I18N.ru;
    return dict[key] || EXTRA_I18N.ru[key] || I18N.ru[key] || key;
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
    lang: loadJson(k('lang'), (TG_USER?.language_code || 'ru').toLowerCase()),
    displayName: loadJson(k('displayName'), TG_USER?.first_name || TG_USER?.username || 'StevsMedia'),
    username: TG_USER?.username || '',
    avatarDataUrl: loadJson(k('avatar'), ''),
    tgPhotoUrl: TG_USER?.photo_url || '',
    themeMode: (loadJson(k('themeMode'), 'obsidian') === 'midnight' ? 'obsidian' : loadJson(k('themeMode'), 'obsidian')),
    themePreset: loadJson(k('themePreset'), 'crimson'),
    accentColor: loadJson(k('accentColor'), '#e11d48'),
    explicitEnabled: loadJson(k('explicitEnabled'), true) !== false,
    autoplaySimilar: loadJson(k('autoplaySimilar'), true) !== false,
    ecoConnected: Boolean(loadJson(k('ecoConnected'), false)),
    searchHistory: loadJson(k('searchHistory'), []),
    miniFavorites: loadJson(k('miniFavorites'), []),
    recentPlayed: loadJson(k('recentPlayed'), []),
    telegramDownloads: (loadJson(k('tgDownloads'), []) || []).filter((d) => {
      const t = String(d?.title || '').trim();
      const a = String(d?.artist || '').trim();
      if (!t) return false;
      if (/^скачать через @?stevsmedia/i.test(t) || /^скачать музык/i.test(t) || /^аудио по ссылке$/i.test(t)) return false;
      if (/^аудио$/i.test(t) && /^https?:\/\//i.test(a)) return false;
      return true;
    }),
    offlineTrackIds: loadJson(k('offlineIds'), []),
    cloudEmail: loadJson(k('cloudEmail'), null),
    cloudFavorites: [],
    cloudPlaylists: [],
    botPlaylists: loadJson(k('botPlaylists'), []),
    cloudBotApiUrl: loadJson(k('cloudBotApiUrl'), ''),
    supabaseSession: loadJson(k('sbSession'), null),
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
  if (!state.lang || (window.StevsI18n?.getLanguageMeta && !window.StevsI18n.getLanguageMeta(state.lang))) {
    state.lang = 'ru';
  }

  const esc = (s = '') =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fmtDur(sec) {
    const s = Math.round(Number(sec) || 0);
    if (!s || s < 0) return '';
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function fmtChatDur(sec) {
    const s = Math.round(Number(sec) || 0);
    if (!s || s < 0) return '';
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function cleanDisplayTitle(rawTitle, fallbackArtist = '') {
    const tStr = String(rawTitle || '').trim();
    if (!tStr || /^скачать через @?stevsmedia/i.test(tStr) || /^скачать музык/i.test(tStr)) {
      return fallbackArtist && !/^https?:\/\//i.test(fallbackArtist) ? fallbackArtist : 'Аудио';
    }
    return tStr;
  }

  const SVG_CHAT_PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.4v13.2a1 1 0 0 0 1.52.85l10.2-6.6a1 1 0 0 0 0-1.7L9.52 4.55A1 1 0 0 0 8 5.4Z"></path></svg>';
  const SVG_CHAT_PAUSE = '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"></rect><rect x="13.5" y="5" width="4" height="14" rx="1.2"></rect></svg>';
  const SVG_SEND_CHAT = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4 20-7Z"/></svg>';
  const SVG_MINI_SPIN = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';

  function isJunkMiniTrack(tr) {
    if (!tr || typeof tr !== 'object') return true;
    const title = String(tr.title || '').trim();
    const artist = String(tr.artist || '').trim();
    if (!title) return true;
    if (/^скачать через @?stevsmedia/i.test(title) || /^скачать музык/i.test(title) || /^аудио по ссылке$/i.test(title)) return true;
    if (/^аудио$/i.test(title) && /^https?:\/\//i.test(artist)) return true;
    return false;
  }
  saveJson(k('tgDownloads'), state.telegramDownloads);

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
    const isRtl = window.StevsI18n?.isRtlLanguage?.(state.lang);
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    const meta = window.StevsI18n?.getLanguageMeta?.(state.lang) || LANG_META[state.lang] || { code: 'ru', native: 'Русский', english: 'Russian' };
    const topBtn = $('#tgTopLangBtn');
    if (topBtn) topBtn.textContent = String(meta.code || state.lang).toUpperCase().slice(0, 5);
    const tileVal = $('#tgTileLangVal');
    if (tileVal) tileVal.textContent = meta.native || formatMiniLangLabel(state.lang);
    const setLangVal = $('#tgSettingsLangVal');
    if (setLangVal) setLangVal.textContent = formatMiniLangLabel(state.lang);
    const langSearchInp = $('#tgLangSearchInput');
    if (langSearchInp) langSearchInp.placeholder = t('langSearchPlaceholder');
    const input = $('#tgOmniInput');
    if (input) input.placeholder = t('searchPlaceholder');
    const shzStatus = $('#tgShazamStatus');
    if (shzStatus && !state.shazamActive) shzStatus.textContent = t('shazamIdle');
    $$('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (key) el.textContent = t(key);
    });
    const expEl = $('#tgExplicitToggle');
    if (expEl) expEl.checked = Boolean(state.explicitEnabled);
    const autoEl = $('#tgAutoplayToggle');
    if (autoEl) autoEl.checked = Boolean(state.autoplaySimilar);
  }

  function setLanguage(code, syncRemote = true) {
    const clean = String(code || 'ru').trim().toLowerCase() || 'ru';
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
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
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

  let _tgPreferredFmt = '';
  function getPreferredTgStreamFmt() {
    if (_tgPreferredFmt) return _tgPreferredFmt;
    try {
      const ua = navigator.userAgent || '';
      const isAppleSafari = /iPhone|iPad|iPod/i.test(ua) || (/Safari/i.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox|Android/i.test(ua));
      const canOpus = Boolean(audioEl?.canPlayType?.('audio/webm; codecs="opus"'));
      const canAac = Boolean(audioEl?.canPlayType?.('audio/mp4; codecs="mp4a.40.2"'));
      if (isAppleSafari && canAac) { _tgPreferredFmt = 'mp4'; return 'mp4'; }
      if (canOpus) { _tgPreferredFmt = 'webm'; return 'webm'; }
      if (canAac) { _tgPreferredFmt = 'mp4'; return 'mp4'; }
    } catch {}
    _tgPreferredFmt = 'mp3';
    return 'mp3';
  }

  function buildTgGlobalStreamUrl(track, fmtOverride = '') {
    if (!track || !API_BASE) return '';
    const fmt = fmtOverride || getPreferredTgStreamFmt();
    const qs = new URLSearchParams();
    if (track.id && /^(dz:|it:|au:)/i.test(String(track.id))) qs.set('id', String(track.id));
    if (track.title) qs.set('title', String(track.title));
    if (track.artist) qs.set('artist', String(track.artist));
    if (track.duration) qs.set('duration', String(Math.round(Number(track.duration) || 0)));
    if (track.previewUrl) qs.set('preview', String(track.previewUrl));
    qs.set('fmt', String(track.id || '').startsWith('au:') ? 'mp3' : fmt);
    return `${API_BASE}/api/music/stream?${qs.toString()}`;
  }

  function getPlayableSrc(track) {
    if (!track) return '';
    if (track.audioId && API_BASE) return `${API_BASE}/api/audio/${track.audioId}`;
    if (track.streamUrl) {
      if (track.streamUrl.includes('/api/music/stream') && !/[?&]fmt=/.test(track.streamUrl)) {
        return `${track.streamUrl}&fmt=${getPreferredTgStreamFmt()}`;
      }
      return track.streamUrl;
    }
    if (track.streamPath && API_BASE) {
      const full = `${API_BASE}${track.streamPath}`;
      if (full.includes('/api/music/stream') && !/[?&]fmt=/.test(full)) {
        return `${full}&fmt=${getPreferredTgStreamFmt()}`;
      }
      return full;
    }
    const candidateSrc = track.src || (track.catalogId && CATALOG_BY_ID.has(track.catalogId) ? CATALOG_BY_ID.get(track.catalogId).src : '');
    if (candidateSrc && !/\/assets\/audio\//i.test(candidateSrc)) return candidateSrc;
    if (API_BASE && (track.title || track.artist)) {
      return buildTgGlobalStreamUrl(track);
    }
    return candidateSrc || '';
  }

  audioEl?.addEventListener('error', () => {
    const tr = state.playingTrack;
    if (!tr || !API_BASE) return;
    const stage = Number(audioEl.dataset.tgRetryStage || 0);
    if (stage < 1 && (tr.title || tr.artist)) {
      audioEl.dataset.tgRetryStage = '1';
      const fallbackUrl = buildTgGlobalStreamUrl(tr, getPreferredTgStreamFmt());
      if (fallbackUrl && fallbackUrl !== audioEl.currentSrc) {
        audioEl.src = fallbackUrl;
        audioEl.play().catch(() => {});
        return;
      }
    }
    if (stage < 2 && (tr.title || tr.artist)) {
      audioEl.dataset.tgRetryStage = '2';
      const mp3Url = buildTgGlobalStreamUrl(tr, 'mp3');
      if (mp3Url && mp3Url !== audioEl.currentSrc) {
        audioEl.src = mp3Url;
        audioEl.play().catch(() => {});
      }
    }
  });
  audioEl?.addEventListener('loadedmetadata', () => {
    delete audioEl.dataset.tgRetryStage;
  });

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

  let _reconnectTimer = null;
  function scheduleLiveReconnect(delayMs = 2500) {
    if (_reconnectTimer) return;
    _reconnectTimer = setTimeout(async () => {
      _reconnectTimer = null;
      const ok = await probeLiveApi();
      if (ok) {
        if (typeof onLiveTunnelConnected === 'function') await onLiveTunnelConnected();
      } else {
        state.apiLive = false;
        const pill = $('#tgConnPill');
        if (pill) {
          pill.textContent = '● Telegram Ready';
          pill.classList.remove('is-live');
        }
      }
    }, delayMs);
  }

  function connectSse() {
    if (!state.apiLive || !API_BASE) return;
    // Register Telegram Mini App into the unified cross-device registry so Browser, MacBook & iPhone see it live!
    try {
      const tgUid = TG_USER?.id ? String(TG_USER.id) : '';
      if (tgUid || state.cloudEmail) {
        apiFetch('/api/devices/heartbeat', {
          method: 'POST',
          body: {
            tgId: tgUid,
            email: state.cloudEmail || '',
            deviceId: `tgmini-${USER_SCOPE}`,
            label: `Telegram · ${TG_USER?.username ? `@${TG_USER.username}` : 'Mini App'}`,
            kind: 'telegram',
            platform: 'telegram',
            isPlaying: Boolean(state.playingTrack && !audioEl.paused),
            trackTitle: state.playingTrack?.title || '',
          },
        }).catch(() => {});
      }
    } catch {}
    if (state.sse) { try { state.sse.close(); } catch {} state.sse = null; }
    try {
      const key = state.accountKeys[0] || 'default';
      const es = new EventSource(`${API_BASE}/api/events?account=${encodeURIComponent(key)}&sessionId=${encodeURIComponent(SESSION_ID)}`);
      state.sse = es;
      es.addEventListener('playback_claim', (ev) => {
        try { handleForeignClaim(JSON.parse(ev.data)); } catch {}
      });
      es.addEventListener('library_updated', () => { void loadServerProfile(); });
      es.addEventListener('ecosystem_updated', (ev) => {
        try {
          const p = JSON.parse(ev.data || '{}');
          if (typeof p.ecoConnected === 'boolean') {
            state.ecoConnected = p.ecoConnected;
            saveJson(k('ecoConnected'), state.ecoConnected);
            if (!p.ecoConnected) {
              state.cloudEmail = null;
              saveJson(k('cloudEmail'), null);
            }
            if (typeof syncEcosystemSettingsUI === 'function') syncEcosystemSettingsUI();
            renderProfileTab();
          }
          if (p.lang && p.lang !== state.lang) {
            setLanguage(p.lang, false);
          }
          if (p.ecoConnected) void loadServerProfile();
        } catch {}
      });
      es.onerror = () => {
        try { es.close(); } catch {}
        if (state.sse === es) state.sse = null;
        scheduleLiveReconnect(3000);
      };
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

  function getOfflineCacheSet() {
    return new Set(Array.isArray(state.offlineTrackIds) ? state.offlineTrackIds : []);
  }

  let _activeOfflineObjUrl = '';
  async function playTrack(track, queue = null) {
    if (!track) return;
    if (track.explicit && !state.explicitEnabled) {
      toast('Трек скрыт настройкой «Контент для взрослых (Explicit)»');
      return;
    }
    const src = getPlayableSrc(track);
    if (!src) {
      const saved = await downloadTrackToMiniApp(track);
      if (saved && getPlayableSrc(saved)) {
        void playTrack(saved, [saved]);
      }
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
    let resolvedSrc = src;
    if ('caches' in window) {
      try {
        const cache = await caches.open('stevsmedia-tg-offline-v1');
        const hit = await cache.match(src);
        if (hit) {
          const blob = await hit.blob();
          if (_activeOfflineObjUrl) {
            try { URL.revokeObjectURL(_activeOfflineObjUrl); } catch {}
          }
          _activeOfflineObjUrl = URL.createObjectURL(blob);
          resolvedSrc = _activeOfflineObjUrl;
        }
      } catch {}
    }
    delete audioEl.dataset.tgRetryStage;
    audioEl.src = resolvedSrc;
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
      const active = Boolean(curId && row.dataset.tid === curId && !audioEl.paused);
      row.classList.toggle('is-playing', active);
      const overlay = row.querySelector('.tg-chat-play-overlay');
      if (overlay) overlay.innerHTML = active ? SVG_CHAT_PAUSE : SVG_CHAT_PLAY;
    });
  }

  audioEl.addEventListener('loadedmetadata', () => {
    const dur = Math.round(Number(audioEl.duration) || 0);
    const cur = state.playingTrack;
    if (!cur || !dur || (Number(cur.duration) || 0) > 0) return;
    cur.duration = dur;
    const cid = cur.catalogId || cur.id;
    let touched = false;
    (state.telegramDownloads || []).forEach((d) => {
      if ((d.catalogId || d.id) === cid && !(Number(d.duration) > 0)) { d.duration = dur; touched = true; }
    });
    if (touched) {
      saveJson(k('tgDownloads'), state.telegramDownloads);
      if (state.activeTab === 'library' && state.activeLibDetail) renderLibraryTab();
    }
  });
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
    if (state.autoplaySimilar) {
      const curTid = state.playingTrack ? (state.playingTrack.catalogId || state.playingTrack.id) : '';
      const pool = [...(state.telegramDownloads || []), ...CATALOG].filter(
        (x) => (x.catalogId || x.id) !== curTid && getPlayableSrc(x) && (!x.explicit || state.explicitEnabled)
      );
      if (pool.length) {
        const pick = pool[Math.floor(Math.random() * Math.min(pool.length, 24))];
        playTrack(pick, [pick]);
        return;
      }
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

  async function upsertMiniDownloadLocal(item) {
    if (!item || isJunkMiniTrack(item)) return;
    const norm = {
      id: item.id || item.catalogId || `tg-${Date.now().toString(36)}`,
      catalogId: item.catalogId || '',
      title: String(item.title || '').trim(),
      artist: String(item.artist || 'StevsMedia').trim(),
      album: item.album || '',
      duration: Number(item.duration) || 0,
      cover: item.cover || item.thumbUrl || item.thumb || '',
      thumbUrl: item.thumbUrl || item.cover || item.thumb || '',
      url: item.url || '',
      source: item.source || 'telegram',
      audioId: item.audioId || '',
      fileId: item.fileId || '',
      streamUrl: item.streamUrl || '',
      sourceKey: item.sourceKey || '',
      ts: Number(item.ts) || Date.now(),
    };
    const key = norm.catalogId || norm.id;
    state.telegramDownloads = [
      norm,
      ...(state.telegramDownloads || []).filter((x) => {
        if (isJunkMiniTrack(x)) return false;
        const xk = x.catalogId || x.id;
        if (key && xk === key) return false;
        if (norm.url && x.url && x.url === norm.url) return false;
        return true;
      }),
    ].slice(0, 200);
    saveJson(k('tgDownloads'), state.telegramDownloads);
    refreshAllViews();
  }

  async function downloadTrackToMiniApp(track, triggerBtn = null) {
    if (!track) return null;
    if (!state.apiLive) {
      const ok = await probeLiveApi();
      if (ok) await onLiveTunnelConnected();
    }
    const prevHtml = triggerBtn ? triggerBtn.innerHTML : '';
    if (triggerBtn) {
      triggerBtn.classList.add('is-loading');
      triggerBtn.innerHTML = SVG_MINI_SPIN;
    }
    try {
      if (state.apiLive && INIT_DATA) {
        toast(`⏳ Скачиваю «${track.title || 'трек'}» в Mini App…`);
        const res = await apiFetch('/api/download-miniapp', {
          method: 'POST',
          body: { track },
          timeoutMs: 95000,
        });
        if (res?.track) {
          await upsertMiniDownloadLocal(res.track);
        } else {
          void loadServerProfile();
        }
        toast(res?.message || `✓ «${track.title || 'Трек'}» в Плейлисте Telegram — нажми на трек для отправки в чат!`);
        return res?.track || track;
      }
      // Offline fallback: open bot deep link
      await downloadTrackToTelegram(track);
      return null;
    } catch (err) {
      toast(`❌ ${err?.message || 'Ошибка скачивания'}`);
      if (triggerBtn && prevHtml) triggerBtn.innerHTML = prevHtml;
      return null;
    } finally {
      if (triggerBtn) triggerBtn.classList.remove('is-loading');
    }
  }

  async function sendTrackToChatInstant(track, rowEl = null) {
    if (!track) return false;
    if (rowEl) {
      rowEl.classList.add('is-sending-chat');
      setTimeout(() => rowEl.classList.remove('is-sending-chat'), 700);
    }
    if (!state.apiLive) {
      const ok = await probeLiveApi();
      if (ok) await onLiveTunnelConnected();
    }
    if (state.apiLive && INIT_DATA) {
      try {
        const res = await apiFetch('/api/send-to-chat', {
          method: 'POST',
          body: { track },
          timeoutMs: 45000,
        });
        toast(res?.message || `✈️ Отправлено в чат: «${track.title || 'Трек'}»!`);
        if (!res?.instant) {
          setTimeout(() => void loadServerProfile(), 4000);
        }
        return true;
      } catch (err) {
        toast(`❌ ${err?.message || 'Не удалось отправить в чат'}`);
        return false;
      }
    }
    await downloadTrackToTelegram(track);
    return true;
  }

  async function downloadTrackToTelegram(track) {
    if (!track) return;
    const rawTitle = String(track.title || '').trim();
    if (!isJunkMiniTrack({ title: rawTitle, artist: track.artist })) {
      await upsertMiniDownloadLocal({
        id: track.catalogId || track.id || `tg-${Date.now().toString(36)}`,
        catalogId: track.catalogId || '',
        title: rawTitle,
        artist: track.artist || 'StevsMedia',
        duration: Number(track.duration) || 0,
        cover: track.cover || track.thumbUrl || track.thumb || '',
        thumbUrl: track.thumbUrl || track.cover || track.thumb || '',
        url: track.url || '',
        source: track.source || 'web',
        audioId: track.audioId || '',
        fileId: track.fileId || '',
        streamUrl: track.streamUrl || '',
        ts: Date.now(),
      });
    }

    if (!state.apiLive) {
      const ok = await probeLiveApi();
      if (ok) await onLiveTunnelConnected();
    }

    if (state.apiLive && INIT_DATA) {
      try {
        const res = await apiFetch('/api/send-to-chat', {
          method: 'POST',
          body: { track },
          timeoutMs: 45000,
        });
        toast(res.message || `✈️ Отправляю «${track.title}» в чат!`);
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
  function renderTrackRows(container, tracks, emptyText = 'Ничего не найдено.', opts = {}) {
    if (!container) return;
    const visibleTracks = (Array.isArray(tracks) ? tracks : []).filter((tr) => state.explicitEnabled || !tr?.explicit);
    if (!visibleTracks.length) {
      container.innerHTML = `<div class="tg-empty-card">${esc(emptyText)}</div>`;
      return;
    }
    const curId = state.playingTrack ? (state.playingTrack.catalogId || state.playingTrack.id) : '';
    const hiId = state.highlightTrackId || '';
    const offlineSet = getOfflineCacheSet();
    const srcLabelMap = {
      spotify: 'Spotify',
      yandex: 'Яндекс',
      soundcloud: 'SoundCloud',
      youtube: 'YouTube',
      ytmusic: 'YT Music',
      apple_music: 'Apple Music',
      telegram: 'Telegram',
      shazam: 'Shazam',
    };
    const isDl = (tr) => {
      const tid = String(tr?.catalogId || tr?.id || '');
      const key = `${String(tr?.title || '').toLowerCase()}__${String(tr?.artist || '').toLowerCase()}`;
      return (state.telegramDownloads || []).some(
        (d) => (tid && (d.catalogId === tid || d.id === tid)) || `${String(d.title || '').toLowerCase()}__${String(d.artist || '').toLowerCase()}` === key
      );
    };

    container.innerHTML = visibleTracks
      .map((tr, idx) => {
        const tid = String(tr.catalogId || tr.id || idx);
        const cov = tr.cover || tr.thumbUrl || tr.thumb || '';
        const dur = fmtDur(tr.duration);
        const chatDur = fmtChatDur(tr.duration);
        const fav = isMiniFavorite(tid);
        const playing = Boolean(curId && curId === tid && !audioEl.paused);
        const isHi = Boolean(hiId && hiId === tid);
        const downloaded = isDl(tr);
        const isOffline = offlineSet.has(tid);
        const isChatCard = Boolean(opts.telegramCard);
        const displayTitle = cleanDisplayTitle(tr.title, tr.artist);
        const displayArtist = String(tr.artist || 'StevsMedia').trim();

        if (isChatCard) {
          const chatSub = chatDur ? `${displayArtist} · ${chatDur}` : displayArtist;
          return `
            <div class="tg-track-row is-tg-chat ${playing ? 'is-playing' : ''} ${isHi ? 'is-highlighted' : ''}" data-tid="${esc(tid)}">
              <button type="button" class="tg-track-cover-btn" data-play-idx="${idx}" title="Слушать в Mini App" aria-label="Слушать">
                <span class="tg-chat-circle-cover" style="${cov ? `background-image:url('${esc(cov)}')` : ''}">
                  <span class="tg-chat-play-overlay" aria-hidden="true">${playing ? SVG_CHAT_PAUSE : SVG_CHAT_PLAY}</span>
                </span>
              </button>
              <button type="button" class="tg-track-body-btn tg-chat-main" data-chat-send-idx="${idx}" title="Нажми — мгновенно отправить в чат Telegram">
                <span class="tg-track-meta tg-chat-meta">
                  <b>${esc(displayTitle)}</b>
                  <span class="tg-chat-subline">
                    <small>${esc(chatSub)}</small>
                    ${isOffline ? '<span class="tg-chat-offline-dot" title="Доступно офлайн" aria-label="Офлайн">●</span>' : ''}
                  </span>
                </span>
              </button>
              <div class="tg-row-actions tg-chat-actions">
                <button type="button" class="tg-row-btn tg-chat-act-btn is-send-chat" data-chat-send-idx="${idx}" title="Отправить в чат Telegram" aria-label="Отправить в чат">${SVG_SEND_CHAT}</button>
                <button type="button" class="tg-row-btn tg-chat-act-btn ${fav ? 'is-fav' : ''}" data-fav-idx="${idx}" aria-label="Favorite">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="${fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M12 20.5s-7-4.35-9.2-8.4C1.2 9.1 3.1 5.5 6.8 5.5c2.1 0 3.7 1.1 5.2 2.8 1.5-1.7 3.1-2.8 5.2-2.8 3.7 0 5.6 3.6 4 6.6-2.2 4.05-9.2 8.4-9.2 8.4Z"></path></svg>
                </button>
                ${
                  opts.playlistId
                    ? `<button type="button" class="tg-row-btn tg-chat-act-btn is-remove" data-rm-pl-idx="${idx}" title="Убрать из плейлиста" aria-label="Убрать из плейлиста">✕</button>`
                    : `<button type="button" class="tg-row-btn tg-chat-act-btn is-pl-add" data-add-pl-idx="${idx}" title="Добавить в плейлист" aria-label="Добавить в плейлист">＋</button>`
                }
              </div>
            </div>`;
        }

        const rawSrc = tr.platformLabel || srcLabelMap[tr.source] || (tr.source && tr.source !== 'stevsmedia' ? tr.source : '');
        const subText = `${displayArtist}${dur ? ` · ${dur}` : ''}`;
        return `
          <div class="tg-track-row ${playing ? 'is-playing' : ''} ${downloaded ? 'is-downloaded' : ''} ${isHi ? 'is-highlighted' : ''}" data-tid="${esc(tid)}">
            <button type="button" class="tg-track-cover-btn is-square" data-play-idx="${idx}" title="Слушать в Mini App" aria-label="Слушать">
              <span class="tg-track-cover" style="${cov ? `background-image:url('${esc(cov)}')` : ''}">
                ${cov ? '' : '♫'}
              </span>
            </button>
            <button type="button" class="tg-track-body-btn" data-chat-send-idx="${idx}" title="Нажми — мгновенно отправить в чат Telegram">
              <span class="tg-track-meta">
                <b>${esc(displayTitle)}</b>
                <span class="tg-track-sub-row">
                  <small>${esc(subText)}</small>
                  ${rawSrc ? `<span class="tg-track-source-pill">${esc(rawSrc)}</span>` : ''}
                  ${isOffline ? `<span class="tg-track-source-pill is-offline">✓ Офлайн</span>` : ''}
                </span>
              </span>
            </button>
            <div class="tg-row-actions">
              ${
                opts.playlistId
                  ? `<button type="button" class="tg-row-btn is-remove" data-rm-pl-idx="${idx}" title="Убрать из плейлиста" aria-label="Убрать из плейлиста">✕</button>`
                  : `<button type="button" class="tg-row-btn is-pl-add" data-add-pl-idx="${idx}" title="Добавить в плейлист" aria-label="Добавить в плейлист">＋</button>`
              }
              <button type="button" class="tg-row-btn ${fav ? 'is-fav' : ''}" data-fav-idx="${idx}" aria-label="Favorite">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="${fav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M12 20.5s-7-4.35-9.2-8.4C1.2 9.1 3.1 5.5 6.8 5.5c2.1 0 3.7 1.1 5.2 2.8 1.5-1.7 3.1-2.8 5.2-2.8 3.7 0 5.6 3.6 4 6.6-2.2 4.05-9.2 8.4-9.2 8.4Z"></path></svg>
              </button>
              <button type="button" class="tg-row-btn ${downloaded ? 'is-downloaded' : ''}" data-dl-idx="${idx}" aria-label="Download into Mini App" title="${downloaded ? 'Скачано в Mini App (нажми на трек — отправить в чат)' : 'Скачать в Mini App'}">
                ${
                  downloaded
                    ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#1ed760" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>'
                    : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"></path></svg>'
                }
              </button>
            </div>
          </div>`;
      })
      .join('');

    $$('[data-play-idx]', container).forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        void playTrack(visibleTracks[Number(btn.dataset.playIdx)], visibleTracks);
      });
    });
    $$('[data-chat-send-idx]', container).forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const rowEl = btn.closest('.tg-track-row');
        void sendTrackToChatInstant(visibleTracks[Number(btn.dataset.chatSendIdx)], rowEl);
      });
    });
    $$('[data-fav-idx]', container).forEach((btn) => {
      btn.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(visibleTracks[Number(btn.dataset.favIdx)]); });
    });
    $$('[data-dl-idx]', container).forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tr = visibleTracks[Number(btn.dataset.dlIdx)];
        if (isDl(tr)) {
          void sendTrackToChatInstant(tr, btn.closest('.tg-track-row'));
        } else {
          void downloadTrackToMiniApp(tr, btn);
        }
      });
    });
    $$('[data-add-pl-idx]', container).forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof openAddToPlaylistModal === 'function') openAddToPlaylistModal(visibleTracks[Number(btn.dataset.addPlIdx)]);
      });
    });
    if (opts.playlistId) {
      $$('[data-rm-pl-idx]', container).forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (typeof removeTrackFromPlaylistByIndex === 'function') {
            void removeTrackFromPlaylistByIndex(opts.playlistId, visibleTracks[Number(btn.dataset.rmPlIdx)], Number(btn.dataset.rmPlIdx));
          }
        });
      });
    }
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
    renderTrackRows(list, state.telegramDownloads.slice(0, 5), '', { telegramCard: true });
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
  let searchDebounce = null;
  let searchReqSeq = 0;

  function extractAnyMediaUrl(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    const full = str.match(/https?:\/\/[^\s"'<>]+/i);
    if (full) return full[0].replace(/[),.;]+$/, '');
    const bare = str.match(/\b((?:open\.spotify\.com|spotify\.link|youtu\.be|(?:www\.|m\.|music\.)?youtube\.com|soundcloud\.com|on\.soundcloud\.com|music\.apple\.com|music\.yandex\.(?:ru|com|kz|by|uz)|(?:www\.|vm\.|vt\.)?tiktok\.com|(?:www\.)?instagram\.com)\/[^\s"'<>]+)/i);
    if (bare) return `https://${bare[1].replace(/[),.;]+$/, '')}`;
    return '';
  }

  function resetSearchIdle() {
    inspectCard.hidden = true;
    searchBlock.hidden = true;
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
    toast('Вставь любую ссылку — Spotify, YouTube, YouTube Music, SoundCloud, Apple или Яндекс Музыка');
  });

  function renderInspectedCard(info, fallbackUrl = '') {
    if (!info) { inspectCard.hidden = true; return; }
    inspectCard.hidden = false;
    if (info.kind === 'playlist') {
      const tracks = Array.isArray(info.tracks) ? info.tracks : [];
      const count = tracks.length;
      const thumb = info.thumb || tracks[0]?.thumb || tracks[0]?.thumbUrl || '';
      inspectCard.innerHTML = `
        <div class="tg-inspect-top">
          <div class="tg-inspect-cover" style="${thumb ? `background:center/cover url('${esc(thumb)}')` : ''}">${thumb ? '' : '☰'}</div>
          <div class="tg-inspect-meta">
            <span class="tg-platform-badge">${esc(info.platform?.label || 'Плейлист')}</span>
            <b>${esc(info.title || 'Плейлист')}</b>
            <small>${pluralTracks(count)} · нажми на трек ниже или скачай всё</small>
          </div>
        </div>
        <div class="tg-inspect-actions">
          <button type="button" class="tg-primary-btn" id="tgInspDlPl">↓ Скачать в чат (${Math.min(30, count)})</button>
          <button type="button" class="tg-chrome-btn" id="tgInspSavePl">＋ В плейлисты</button>
        </div>`;
      $('#tgInspDlPl')?.addEventListener('click', async () => {
        if (state.apiLive && INIT_DATA) {
          try {
            const res = await apiFetch('/api/download-batch', { method: 'POST', body: { title: info.title, tracks: tracks.slice(0, 30) } });
            toast(res.message || 'Скачиваю плейлист в чат…');
            return;
          } catch (e) { toast(e.message); return; }
        }
        openBotDeepLink(`u_${encodeBase64Url(fallbackUrl || info.url || '')}`);
      });
      $('#tgInspSavePl')?.addEventListener('click', async () => {
        if (!state.apiLive || !INIT_DATA) { toast('Подключи Telegram-бота для сохранения плейлиста'); return; }
        try {
          const created = await apiFetch('/api/playlists', { method: 'POST', body: { name: String(info.title || 'Импорт').slice(0, 48) } });
          const plId = created?.playlist?.id;
          if (plId) {
            for (const tr of tracks.slice(0, 50)) {
              await apiFetch(`/api/playlists/${encodeURIComponent(plId)}/tracks`, { method: 'POST', body: { track: tr } }).catch(() => {});
            }
            await loadServerProfile();
            toast(`Плейлист «${info.title || 'Импорт'}» сохранён (${Math.min(50, count)} тр.)!`);
          }
        } catch (e) { toast(e.message || 'Не удалось сохранить плейлист'); }
      });
      if (tracks.length) {
        searchBlock.hidden = false;
        $('#tgSearchTitle').textContent = info.title || 'Треки плейлиста';
        $('#tgSearchCount').textContent = pluralTracks(count);
        renderTrackRows($('#tgSearchList'), tracks, 'В этом плейлисте пока нет доступных треков.');
      }
      return;
    }

    const tr = info.track || {};
    inspectCard.innerHTML = `
      <div class="tg-inspect-top">
        <div class="tg-inspect-cover" style="${tr.thumb ? `background:center/cover url('${esc(tr.thumb)}')` : ''}">${tr.thumb ? '' : '♫'}</div>
        <div class="tg-inspect-meta">
          <span class="tg-platform-badge">${esc(info.platform?.label || 'Трек')}</span>
          <b>${esc(tr.title || 'Трек')}</b>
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
    inspectCard.hidden = false;
    inspectCard.innerHTML = '<div class="tg-empty-card">⏳ Автоопределение ссылки (Spotify / YouTube / SoundCloud / Apple Music / Яндекс Музыка)…</div>';
    if (!state.apiLive) {
      const recovered = await probeLiveApi();
      if (recovered) await onLiveTunnelConnected();
    }
    if (state.apiLive) {
      try {
        const res = await apiFetch('/api/inspect-url', { method: 'POST', body: { url: rawUrl }, timeoutMs: 36000 });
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
    searchBlock.hidden = false;
    $('#tgSearchTitle').textContent = `${t('results')}: «${query}»`;
    $('#tgSearchCount').textContent = '…';
    recordSearchLocal(query);

    const smMatches = searchLocalCatalog(query);
    if (smMatches.length) {
      renderTrackRows($('#tgSearchList'), smMatches);
    } else {
      $('#tgSearchList').innerHTML = `<div class="tg-empty-card">🔎 Ищу треки…</div>`;
    }

    if (!state.apiLive) {
      const recovered = await probeLiveApi();
      if (recovered) await onLiveTunnelConnected();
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
      // Primary: Unified Global Aggregator API (100M+ studio copyrighted + Audius Royalty-Free CC tracks!)
      const gRes = await apiFetch(`/api/music/search?q=${encodeURIComponent(query)}&limit=14&tier=all`, { timeoutMs: 14000 }).catch(() => null);
      if (mySeq !== searchReqSeq) return;
      const mappedGlobal = [];
      const pushGlobal = (t, isCc = false) => {
        if (!t || !t.title) return;
        const streamUrl = API_BASE
          ? `${API_BASE}/api/music/stream?id=${encodeURIComponent(t.id)}&title=${encodeURIComponent(t.title)}&artist=${encodeURIComponent(t.artist || '')}&duration=${Math.round(Number(t.duration) || 0)}${t.previewUrl ? `&preview=${encodeURIComponent(t.previewUrl)}` : ''}&fmt=${isCc ? 'mp3' : getPreferredTgStreamFmt()}`
          : (t.directStreamUrl || t.previewUrl || '');
        mappedGlobal.push({
          id: t.id,
          title: t.title,
          artist: t.artist || 'StevsMedia',
          album: t.album || t.releaseTitle || '',
          duration: Number(t.duration) || 0,
          explicit: Boolean(t.explicit),
          cover: t.coverSmall || t.cover || '',
          thumbUrl: t.coverSmall || t.cover || '',
          streamUrl,
          url: t.directStreamUrl || `https://open.spotify.com/search/${encodeURIComponent(`${t.artist || ''} ${t.title}`)}`,
          searchQuery: `${t.artist || ''} - ${t.title}`,
          source: isCc ? 'audius' : (t.source || 'spotify'),
          platformLabel: t.licenseLabel || (isCc ? 'Без АП · CC' : 'Каталог · с АП'),
          rightsTier: t.rightsTier || (isCc ? 'cc' : 'licensed'),
          preferOriginalThumb: Boolean(t.cover),
        });
      };
      if (gRes?.ok) {
        (gRes.tracks || []).forEach((t) => pushGlobal(t, false));
        (gRes.ccTracks || []).slice(0, 4).forEach((t) => pushGlobal(t, true));
      }

      let extItems = mappedGlobal;
      if (extItems.length < 3) {
        const res = await apiFetch(`/api/search?q=${encodeURIComponent(query)}&source=sp`, { timeoutMs: 22000 }).catch(() => ({ items: [] }));
        if (mySeq !== searchReqSeq) return;
        extItems = [...extItems, ...(Array.isArray(res?.items) ? res.items : [])];
      }
      if (extItems.length < 3) {
        const ytRes = await apiFetch(`/api/search?q=${encodeURIComponent(query)}&source=yt`, { timeoutMs: 20000 }).catch(() => ({ items: [] }));
        if (mySeq !== searchReqSeq) return;
        extItems = [...extItems, ...(Array.isArray(ytRes?.items) ? ytRes.items : [])];
      }
      const combined = [...extItems, ...smMatches];
      const seen = new Set();
      const dedup = combined.filter((x) => {
        const key = x.id || x.catalogId || `${String(x.artist || '').toLowerCase()}::${String(x.title || '').toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      $('#tgSearchCount').textContent = pluralTracks(dedup.length);
      renderTrackRows($('#tgSearchList'), dedup, 'Ничего не найдено. Попробуй другое название или вставь любую ссылку.');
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
    const detectedUrl = extractAnyMediaUrl(val);
    if (detectedUrl) {
      await runLinkInspect(detectedUrl);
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

  function hydrateMiniPlaylistTrack(item, idx = 0) {
    if (!item) return null;
    if (typeof item === 'string') {
      const cat = CATALOG_BY_ID.get(item);
      if (cat) return cat;
      const dl = (state.telegramDownloads || []).find((d) => (d.catalogId || d.id) === item);
      return dl || null;
    }
    const cid = item.catalogId || '';
    const cat = cid ? CATALOG_BY_ID.get(cid) : null;
    const cov = item.thumbUrl || item.cover || item.thumb || cat?.cover || '';
    return {
      ...cat,
      ...item,
      id: item.id || cid || item.audioId || `pl-tr-${idx}`,
      catalogId: cid,
      title: item.title || cat?.title || 'Трек',
      artist: item.artist || cat?.artist || 'StevsMedia',
      duration: Number(item.duration) || cat?.duration || 0,
      cover: cov,
      thumbUrl: cov,
      src: item.src || cat?.src || '',
      audioId: item.audioId || '',
      streamUrl: item.streamUrl || '',
      url: item.url || cat?.url || '',
      source: item.source || (item.audioId ? 'telegram' : 'stevsmedia'),
    };
  }

  function getMergedUserPlaylists() {
    const out = [];
    const seen = new Set();
    const pushPl = (raw, origin) => {
      if (!raw || raw.id === '__sync_meta__' || raw.kind === '__sync_meta__') return;
      const pid = String(raw.id || '').trim();
      const normName = String(raw.name || '').trim().toLowerCase();
      if (pid && seen.has(`id:${pid}`)) return;
      if (normName && seen.has(`name:${normName}`)) return;
      if (pid) seen.add(`id:${pid}`);
      if (normName) seen.add(`name:${normName}`);
      const rawItems = Array.isArray(raw.tracks) && raw.tracks.length
        ? raw.tracks
        : Array.isArray(raw.trackIds)
        ? raw.trackIds
        : [];
      const tracks = rawItems.map((it, i) => hydrateMiniPlaylistTrack(it, i)).filter(Boolean);
      out.push({
        id: pid,
        name: raw.name || 'Плейлист',
        tracks,
        isBot: origin === 'bot' || (Array.isArray(raw.tracks) && !Array.isArray(raw.trackIds)),
        origin,
        updatedAt: Number(raw.updatedAt || raw.updated_at || 0),
      });
    };
    (state.botPlaylists || []).forEach((p) => pushPl(p, 'bot'));
    (state.cloudPlaylists || []).forEach((p) => pushPl(p, 'cloud'));
    return out;
  }

  function isCollectionOffline(tracks) {
    const offlineSet = getOfflineCacheSet();
    const playable = (tracks || []).filter((tr) => getPlayableSrc(tr));
    if (!playable.length) return false;
    return playable.every((tr) => offlineSet.has(String(tr.catalogId || tr.id)));
  }

  async function toggleCollectionOfflineMini(tracks, titleLabel = '') {
    const list = (Array.isArray(tracks) ? tracks : []).filter((tr) => getPlayableSrc(tr));
    if (!list.length) {
      toast('Нет готовых аудиофайлов — сначала скачай трек в чат.');
      return;
    }
    const offSet = getOfflineCacheSet();
    const currentlyCached = isCollectionOffline(list);
    if (currentlyCached) {
      if ('caches' in window) {
        try {
          const cache = await caches.open('stevsmedia-tg-offline-v1');
          for (const tr of list) {
            const src = getPlayableSrc(tr);
            if (src) await cache.delete(src).catch(() => {});
          }
        } catch {}
      }
      list.forEach((tr) => offSet.delete(String(tr.catalogId || tr.id)));
      state.offlineTrackIds = [...offSet];
      saveJson(k('offlineIds'), state.offlineTrackIds);
      toast(`🗑 Офлайн-кэш «${titleLabel || 'Плейлист'}» удалён`);
      refreshAllViews();
      return;
    }
    toast(`⏳ Сохраняю «${titleLabel || 'Плейлист'}» офлайн…`);
    let savedCount = 0;
    let cache = null;
    if ('caches' in window) {
      try { cache = await caches.open('stevsmedia-tg-offline-v1'); } catch {}
    }
    for (const tr of list) {
      const src = getPlayableSrc(tr);
      const tid = String(tr.catalogId || tr.id);
      if (!src) continue;
      try {
        if (!cache) throw new Error('Offline cache is unavailable');
        await cache.add(src);
        offSet.add(tid);
        savedCount += 1;
      } catch {}
    }
    state.offlineTrackIds = [...offSet];
    saveJson(k('offlineIds'), state.offlineTrackIds);
    const failedCount = list.length - savedCount;
    toast(savedCount
      ? `✅ Сохранено офлайн (${savedCount})${failedCount ? ` · не удалось: ${failedCount}` : ''}`
      : 'Не удалось сохранить офлайн. Проверь подключение и повтори попытку.');
    refreshAllViews();
  }

  function openLibCollection(kind, plObj = null) {
    let resolvedPl = plObj;
    if ((kind === 'playlist' || kind === 'bot_playlist' || kind === 'cloud_playlist') && plObj?.id) {
      const fresh = getMergedUserPlaylists().find((p) => p.id === plObj.id);
      if (fresh) resolvedPl = fresh;
    }
    state.activeLibDetail = { kind, plObj: resolvedPl };
    $('#tgLibOverview').hidden = true;
    $('#tgLibDetail').hidden = false;
    const titleEl = $('#tgLibDetailTitle');
    const listEl = $('#tgLibDetailList');
    const sendBtn = $('#tgLibDetailSendAll');
    const offBtn = $('#tgLibDetailOfflineBtn');
    const renameBtn = $('#tgLibDetailRenameBtn');
    const deleteBtn = $('#tgLibDetailDeleteBtn');
    sendBtn.hidden = true;
    if (renameBtn) renameBtn.hidden = true;
    if (deleteBtn) deleteBtn.hidden = true;

    let activeTracks = [];
    let isEditablePl = false;

    if (kind === 'downloads') {
      titleEl.textContent = t('tgDownloads');
      activeTracks = state.telegramDownloads || [];
      renderTrackRows(listEl, activeTracks, 'Скачай любой трек через Поиск или скинь ссылку в чат бота — он сразу появится здесь.', { telegramCard: true });
    } else if (kind === 'favorites') {
      titleEl.textContent = t('favTracks');
      activeTracks = getCombinedMiniFavorites();
      if (!activeTracks.length) {
        closeLibCollection();
        return;
      }
      renderTrackRows(listEl, activeTracks, 'Нажми ♡ на любом треке, чтобы сохранить его в любимые.');
    } else if (kind === 'recent') {
      titleEl.textContent = t('recentPlayed');
      activeTracks = state.recentPlayed || [];
      renderTrackRows(listEl, activeTracks, 'История прослушиваний появится здесь.');
    } else if (resolvedPl) {
      isEditablePl = true;
      titleEl.textContent = resolvedPl.name || 'Плейлист';
      activeTracks = Array.isArray(resolvedPl.tracks) && resolvedPl.tracks.length
        ? resolvedPl.tracks
        : (resolvedPl.trackIds || []).map((id) => CATALOG_BY_ID.get(id)).filter(Boolean);
      renderTrackRows(listEl, activeTracks, 'В этом плейлисте пока нет треков.', { playlistId: resolvedPl.id });
      if (sendBtn && resolvedPl.isBot) {
        sendBtn.hidden = !activeTracks.length;
        sendBtn.onclick = async () => {
          if (!state.apiLive) { toast('Дождись подключения live-бота'); return; }
          sendBtn.disabled = true;
          try {
            await apiFetch('/api/playlists/send', { method: 'POST', body: { playlistId: resolvedPl.id } });
            toast('⏳ Отправляю плейлист в чат Telegram!');
          } catch { toast('Не удалось отправить плейлист'); }
          finally { sendBtn.disabled = false; }
        };
      }
      if (renameBtn && resolvedPl.id) {
        renameBtn.hidden = false;
        renameBtn.onclick = () => {
          if (typeof openPlEditorModal === 'function') openPlEditorModal('rename', resolvedPl);
        };
      }
      if (deleteBtn && resolvedPl.id) {
        deleteBtn.hidden = false;
        deleteBtn.onclick = () => {
          if (typeof deleteMiniPlaylist === 'function') void deleteMiniPlaylist(resolvedPl);
        };
      }
    }

    const hintEl = $('#tgLibDetailHint');
    if (hintEl) hintEl.hidden = !activeTracks.length;

    if (offBtn) {
      offBtn.hidden = !isEditablePl && kind !== 'downloads' && kind !== 'favorites' && kind !== 'recent';
      const cached = isCollectionOffline(activeTracks);
      offBtn.classList.toggle('is-cached', cached);
      offBtn.textContent = cached ? t('offlineSaved') : t('offlineDownload');
      offBtn.onclick = () => void toggleCollectionOfflineMini(activeTracks, titleEl.textContent);
    }

    if (state.highlightTrackId) {
      setTimeout(() => {
        const hiEl = listEl.querySelector('.is-highlighted');
        hiEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    }
  }

  function syncLibFilterPillsUI() {
    $$('#tgLibFilterPills .tg-lib-pill').forEach((b) => {
      b.classList.toggle('selected', (b.dataset.libFilter || 'all') === state.libFilter);
    });
    const cardsGrid = $('#tgLibCardsGrid');
    if (cardsGrid) {
      cardsGrid.hidden = state.libFilter === 'playlists';
    }
  }

  function closeLibCollection() {
    state.activeLibDetail = null;
    state.highlightTrackId = '';
    if (state.libFilter === 'downloads' || state.libFilter === 'favorites') {
      state.libFilter = 'all';
    }
    $('#tgLibDetail').hidden = true;
    $('#tgLibOverview').hidden = false;
    syncLibFilterPillsUI();
  }

  $('#tgLibBackBtn').addEventListener('click', closeLibCollection);
  $('#tgOpenDownloadsBtn').addEventListener('click', () => {
    state.libFilter = 'downloads';
    syncLibFilterPillsUI();
    openLibCollection('downloads');
  });
  $('#tgOpenFavoritesBtn').addEventListener('click', () => {
    state.libFilter = 'favorites';
    syncLibFilterPillsUI();
    openLibCollection('favorites');
  });
  $('#tgOpenRecentBtn').addEventListener('click', () => openLibCollection('recent'));

  $$('#tgLibFilterPills .tg-lib-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.libFilter = btn.dataset.libFilter || 'all';
      syncLibFilterPillsUI();
      if (state.libFilter === 'downloads') openLibCollection('downloads');
      else if (state.libFilter === 'favorites') openLibCollection('favorites');
      else if (state.libFilter === 'playlists') {
        state.activeLibDetail = null;
        $('#tgLibDetail').hidden = true;
        $('#tgLibOverview').hidden = false;
        syncLibFilterPillsUI();
      } else {
        closeLibCollection();
      }
    });
  });

  function renderLibraryTab() {
    const favList = getCombinedMiniFavorites();
    const hasFavs = favList.length > 0;
    const favBtn = $('#tgOpenFavoritesBtn');
    const favPill = $('#tgLibFavPill');
    if (favBtn) favBtn.hidden = !hasFavs;
    if (favPill) favPill.hidden = !hasFavs;
    if (!hasFavs && state.activeLibDetail?.kind === 'favorites') closeLibCollection();
    syncLibFilterPillsUI();

    $('#tgDownloadsPlCount').textContent = `${pluralTracks(state.telegramDownloads.length)} · ${t('offlineAccess')}`;
    $('#tgFavoritesPlCount').textContent = pluralTracks(favList.length);
    $('#tgRecentPlCount').textContent = pluralTracks(state.recentPlayed.length);

    const playlists = getMergedUserPlaylists();
    const ecoSec = $('#tgEcoPlaylistsSection');
    const ecoBox = $('#tgEcoPlList');
    if (ecoSec && ecoBox) {
      ecoSec.hidden = false;
      if (!playlists.length) {
        ecoBox.innerHTML = `<div class="tg-empty-dashed"><b>Пока нет плейлистов</b><p>Создай свой плейлист здесь или в боте — он синхронизируется со всеми устройствами.</p></div>`;
      } else {
        ecoBox.innerHTML = playlists
          .map((pl) => {
            const firstCover = pl.tracks.find((x) => x.thumbUrl || x.cover)?.thumbUrl || pl.tracks.find((x) => x.cover)?.cover || '';
            return `<div class="tg-pl-card">
              <button type="button" class="tg-pl-card-main" data-open-pl-id="${esc(pl.id)}">
                <span class="tg-pl-thumb" style="${firstCover ? `background-image:url('${esc(firstCover)}');background-size:cover;background-position:center;` : ''}">${firstCover ? '' : '♫'}</span>
                <span class="tg-pl-meta">
                  <b>${esc(pl.name)}</b>
                  <small>${esc(pluralTracks(pl.tracks.length))}</small>
                </span>
                <span class="tg-pl-pill-badge">${pl.isBot ? 'Telegram' : 'StevsMedia'}</span>
                <span class="tg-chevron">›</span>
              </button>
            </div>`;
          })
          .join('');
        $$('[data-open-pl-id]', ecoBox).forEach((btn) => {
          btn.addEventListener('click', () => {
            const pl = playlists.find((p) => p.id === btn.dataset.openPlId);
            if (pl) openLibCollection('playlist', pl);
          });
        });
      }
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

    const synced = Boolean(state.ecoConnected);
    const pillEl = $('#tgProfileEcoPill');
    if (pillEl) pillEl.textContent = synced ? `● ${t('ecoStatusOn')}` : '● Mini App';
    const stLine = $('#tgConnectStatusLine');
    if (stLine) {
      stLine.textContent = synced
        ? (state.cloudEmail ? `${t('ecoStatusOn')} · ${state.cloudEmail}` : t('ecoStatusOn'))
        : t('ecoStatusOff');
      stLine.classList.toggle('is-on', synced);
    }
    const connectCardBtn = $('#tgConnectCardBtn');
    if (connectCardBtn) {
      connectCardBtn.hidden = synced;
      connectCardBtn.textContent = t('ecoConnectBtn');
    }
    const profileDiscBtn = $('#tgProfileEcoDisconnectBtn');
    if (profileDiscBtn) profileDiscBtn.hidden = !synced;
    if (typeof syncEcosystemSettingsUI === 'function') syncEcosystemSettingsUI();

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

    if ($('#tgNameInput')) $('#tgNameInput').value = state.displayName || '';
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

  // Settings Sheet + 2 Clean Quick Tiles + Spotify Language Menu
  function syncEcosystemSettingsUI() {
    const connected = Boolean(state.ecoConnected);
    const titleEl = $('#tgSettingsEcoStatusTitle');
    const connectBtn = $('#tgSettingsEcoConnectBtn');
    const discBtn = $('#tgSettingsEcoDisconnectBtn');
    if (titleEl) {
      titleEl.textContent = connected
        ? (state.cloudEmail ? `${t('ecoStatusOn')} · ${state.cloudEmail}` : t('ecoStatusOn'))
        : t('ecoStatusOff');
      titleEl.classList.toggle('is-on', connected);
    }
    if (connectBtn) {
      connectBtn.hidden = connected;
      connectBtn.textContent = t('ecoConnectBtn');
    }
    if (discBtn) discBtn.hidden = !connected;
  }

  function renderLangSheetList(filterQuery = '') {
    const box = $('#tgLangList');
    if (!box) return;
    const langs = Array.isArray(window.StevsI18n?.LANGUAGES)
      ? window.StevsI18n.LANGUAGES
      : [
          { code: 'ru', native: 'Русский', name: 'Russian' },
          { code: 'en', native: 'English', name: 'English' },
          { code: 'zh-cn', native: '简体中文', name: 'Simplified Chinese' },
          { code: 'de', native: 'Deutsch', name: 'German' },
          { code: 'es', native: 'Español', name: 'Spanish' },
          { code: 'fr', native: 'Français', name: 'French' },
        ];
    const q = String(filterQuery || '').trim().toLowerCase();
    const filtered = q
      ? langs.filter((l) => `${l.native} ${l.name || l.english || l.code} ${l.code}`.toLowerCase().includes(q))
      : langs;
    if (!filtered.length) {
      box.innerHTML = '<div class="tg-empty-card">Ничего не найдено</div>';
      return;
    }
    const activeNorm = String(window.StevsI18n?.getLanguageMeta?.(state.lang)?.code || state.lang || 'ru').toLowerCase();
    box.innerHTML = filtered
      .map((l) => {
        const active = activeNorm === String(l.code).toLowerCase();
        const englishName = l.name || l.english || l.code;
        const lbl = l.native.toLowerCase() === englishName.toLowerCase() ? l.native : `${l.native} (${englishName})`;
        return `<button type="button" class="tg-sp-lang-opt ${active ? 'is-active' : ''}" role="option" aria-selected="${active}" data-lang-pick="${esc(l.code)}">
          <span class="tg-sp-lang-check" aria-hidden="true">${active ? '✓' : ''}</span>
          <span class="tg-sp-lang-label">${esc(lbl)}</span>
        </button>`;
      })
      .join('');
    $$('[data-lang-pick]', box).forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.langPick;
        setLanguage(code, true);
        closeLangSheet();
        toast(formatMiniLangLabel(code));
      });
    });
  }

  function openLangSheet() {
    const sheet = $('#tgLangSheet');
    if (!sheet) return;
    const inp = $('#tgLangSearchInput');
    if (inp) {
      inp.value = '';
      inp.placeholder = t('langSearchPlaceholder');
    }
    renderLangSheetList('');
    sheet.hidden = false;
    requestAnimationFrame(() => {
      const activeEl = $('#tgLangList')?.querySelector('.tg-sp-lang-opt.is-active');
      activeEl?.scrollIntoView({ block: 'center' });
    });
  }
  function closeLangSheet() {
    const sheet = $('#tgLangSheet');
    if (sheet) sheet.hidden = true;
  }

  $('#tgLangSheetClose')?.addEventListener('click', closeLangSheet);
  $('#tgLangSheet')?.addEventListener('click', (e) => { if (e.target === $('#tgLangSheet')) closeLangSheet(); });
  $('#tgLangSearchInput')?.addEventListener('input', (e) => renderLangSheetList(e.target.value));

  function openSettingsSheet(scrollToSection = '') {
    syncEcosystemSettingsUI();
    applyLanguage();
    $('#tgSettingsSheet').hidden = false;
    $('#tgNameInput').value = state.displayName || '';
    if (scrollToSection) {
      setTimeout(() => $(scrollToSection)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    }
  }
  function closeSettingsSheet() { $('#tgSettingsSheet').hidden = true; }

  $('#tgOpenSettingsBtn').addEventListener('click', () => openSettingsSheet());
  $('#tgTopLangBtn').addEventListener('click', openLangSheet);
  $('#tgSettingsClose').addEventListener('click', closeSettingsSheet);
  $('#tgSettingsSheet').addEventListener('click', (e) => { if (e.target === $('#tgSettingsSheet')) closeSettingsSheet(); });

  $('#tgTileDownloads').addEventListener('click', () => { switchTab('library'); openLibCollection('downloads'); });
  $('#tgTileLang').addEventListener('click', openLangSheet);
  $('#tgSettingsLangBtn')?.addEventListener('click', openLangSheet);

  $('#tgExplicitToggle')?.addEventListener('change', (e) => {
    state.explicitEnabled = Boolean(e.target.checked);
    saveJson(k('explicitEnabled'), state.explicitEnabled);
    refreshAllViews();
    if (state.apiLive && INIT_DATA) {
      apiFetch('/api/profile', { method: 'POST', body: { explicitEnabled: state.explicitEnabled } }).catch(() => {});
    }
  });

  $('#tgAutoplayToggle')?.addEventListener('change', (e) => {
    state.autoplaySimilar = Boolean(e.target.checked);
    saveJson(k('autoplaySimilar'), state.autoplaySimilar);
    if (state.apiLive && INIT_DATA) {
      apiFetch('/api/profile', { method: 'POST', body: { autoplaySimilar: state.autoplaySimilar } }).catch(() => {});
    }
  });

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
        if (me.user.lang) setLanguage(me.user.lang, false);
      }
      const serverEco = typeof me.ecoConnected === 'boolean'
        ? me.ecoConnected
        : (typeof me.user?.ecoConnected === 'boolean' ? me.user.ecoConnected : null);
      if (serverEco !== null) {
        state.ecoConnected = serverEco;
        saveJson(k('ecoConnected'), state.ecoConnected);
      }
      if (Array.isArray(me.accountKeys) && me.accountKeys.length) state.accountKeys = me.accountKeys;
      if (Array.isArray(me.searchHistory)) { state.searchHistory = me.searchHistory; saveJson(k('searchHistory'), state.searchHistory); }
      if (Array.isArray(me.miniFavorites)) { state.miniFavorites = me.miniFavorites; saveJson(k('miniFavorites'), state.miniFavorites); }
      if (Array.isArray(me.recentPlayed)) { state.recentPlayed = me.recentPlayed; saveJson(k('recentPlayed'), state.recentPlayed); }
      if (Array.isArray(me.telegramDownloads)) {
        state.telegramDownloads = me.telegramDownloads.filter((d) => !isJunkMiniTrack(d));
        saveJson(k('tgDownloads'), state.telegramDownloads);
      }
      if (Array.isArray(me.playlists)) {
        state.botPlaylists = me.playlists;
        saveJson(k('botPlaylists'), state.botPlaylists);
      }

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
      if (!state.sse) connectSse();
    } catch (err) {
      if (!/HTTP 401|HTTP 403/i.test(String(err?.message || ''))) {
        state.apiLive = false;
        scheduleLiveReconnect(2000);
      }
    }
  }

  async function fetchLiveDiscoveryUrl() {
    const sources = [
      {
        url: 'https://api.github.com/repos/stevsone/StevsMedia/contents/live-api.json?ref=runtime-tunnel',
        headers: { Accept: 'application/vnd.github.raw' },
      },
      {
        url: `https://raw.githubusercontent.com/stevsone/StevsMedia/runtime-tunnel/live-api.json?t=${Date.now()}`,
        headers: {},
      },
    ];
    try {
      return await Promise.any(
        sources.map(async (src) => {
          const ctrl = new AbortController();
          const tmr = setTimeout(() => ctrl.abort(), 3200);
          try {
            const r = await fetch(src.url, { headers: src.headers, cache: 'no-store', signal: ctrl.signal });
            if (!r.ok) throw new Error('discovery miss');
            const j = await r.json();
            const candidate = String(j?.apiUrl || '').trim().replace(/\/+$/, '');
            if (!/^https:\/\//i.test(candidate)) throw new Error('invalid apiUrl');
            return candidate;
          } finally {
            clearTimeout(tmr);
          }
        })
      );
    } catch {
      return '';
    }
  }

  async function probeLiveApi() {
    let liveStorageUrl = '';
    try { liveStorageUrl = localStorage.getItem(API_STORAGE_KEY) || ''; } catch {}
    const candidates = [
      ...new Set(
        [API_BASE, paramApi, cachedApi, state.cloudBotApiUrl, liveStorageUrl, 'http://127.0.0.1:4380', 'http://localhost:4380']
          .filter((u) => u && /^https?:\/\//i.test(u))
      ),
    ];

    const checkOne = async (candidate, timeoutMs = 2400) => {
      const health = await apiFetch('/api/health', { timeoutMs, base: candidate });
      if (!health?.ok) throw new Error('unhealthy');
      return { candidate, health };
    };

    if (candidates.length) {
      try {
        const winner = await Promise.any(candidates.map((c) => checkOne(c, 2400)));
        API_BASE = winner.candidate;
        const bestToSave =
          winner.health.apiUrl && /^https:\/\//i.test(winner.health.apiUrl)
            ? winner.health.apiUrl.replace(/\/+$/, '')
            : winner.candidate;
        try { localStorage.setItem(API_STORAGE_KEY, bestToSave); } catch {}
        return true;
      } catch {}
    }

    // Fallback: auto-discover fresh rotated tunnel URL from runtime-tunnel/live-api.json
    const discovered = await fetchLiveDiscoveryUrl();
    if (discovered) {
      try {
        const winner = await checkOne(discovered, 3500);
        API_BASE = winner.candidate;
        try { localStorage.setItem(API_STORAGE_KEY, winner.candidate); } catch {}
        return true;
      } catch {}
    }
    return false;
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
    const initPl = qs.get('pl');
    const initShazam = qs.get('shazam');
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
  // V182 Enhancements: Resolved URL Checkmarks, Ecosystem Connect/Disconnect,
  // Playlist CRUD Modals, Spotify Lang Plashka & Fixed Supabase Sync
  // -------------------------------------------------------------------------
  const SB_URL = 'https://jscitftgeeghztswzbfg.supabase.co';
  const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzY2l0ZnRnZWVnaHp0c3d6YmZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxODE4NTYsImV4cCI6MjExMTc1Nzg1Nn0.4zvAJSSV2kJP70h4ATjUKsz3fabVGNSyb-yoY-V-4HM';
  const SVG_GREEN_CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#1ed760" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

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
    const rawTitle = String(tr.title || '').trim();
    if (!rawTitle || /^скачать через @?stevsmedia/i.test(rawTitle) || /^аудио по ссылке$/i.test(rawTitle)) return;
    const item = {
      id: tr.id || `tg-${Date.now().toString(36)}`,
      catalogId: tr.catalogId || '',
      title: rawTitle,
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
      <div class="tg-inspect-top" id="tgInspectHeaderRow" style="${isPlaylist ? '' : 'cursor:pointer'}" title="${isPlaylist ? '' : 'Нажми — мгновенно отправить в чат Telegram'}">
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
          <button type="button" class="tg-primary-cta" id="tgInspectDlMiniBtn">${isDoneSingle ? '✓ В Mini App' : '↓ В Mini App'}</button>
          <button type="button" class="tg-soft-btn" id="tgInspectChatBtn">✈ В чат</button>
          <button type="button" class="tg-soft-btn ${isFavSingle ? 'is-fav' : ''}" id="tgInspectFavBtn">${isFavSingle ? '♥' : '♡'}</button>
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
      const headRow = card.querySelector('#tgInspectHeaderRow');
      if (headRow) {
        headRow.onclick = () => void sendTrackToChatInstant(singleTrack, card);
      }
      const dlMini = card.querySelector('#tgInspectDlMiniBtn');
      if (dlMini) {
        dlMini.onclick = async () => {
          dlMini.disabled = true;
          dlMini.textContent = '⏳ Скачиваю…';
          try {
            const saved = await downloadTrackToMiniApp(singleTrack);
            if (saved) Object.assign(singleTrack, saved);
            dlMini.textContent = '✓ В Mini App';
          } catch {
            dlMini.textContent = '↓ В Mini App';
          } finally {
            dlMini.disabled = false;
          }
        };
      }
      const chatBtn = card.querySelector('#tgInspectChatBtn');
      if (chatBtn) {
        chatBtn.onclick = async () => {
          chatBtn.disabled = true;
          chatBtn.textContent = '⏳…';
          try {
            await sendTrackToChatInstant(singleTrack, card);
            chatBtn.textContent = '✓ В чате';
            setTimeout(() => { chatBtn.textContent = '✈ В чат'; }, 2400);
          } finally {
            chatBtn.disabled = false;
          }
        };
      }
      const favBtn = card.querySelector('#tgInspectFavBtn');
      if (favBtn) {
        favBtn.onclick = () => {
          toggleFavorite(singleTrack);
          const nowFav = isMiniFavorite(singleTrack.catalogId || singleTrack.id);
          favBtn.classList.toggle('is-fav', nowFav);
          favBtn.textContent = nowFav ? '♥' : '♡';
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
        title: 'Аудио по ссылке',
        artist: cleanUrl.replace(/^https?:\/\/(?:www\.)?/i, '').slice(0, 48),
        url: cleanUrl,
      },
      cleanUrl
    );
  };

  // -------------------------------------------------------------------------
  // Supabase Cloud Library Pull (columns: favorites, playlists, updated_at)
  // -------------------------------------------------------------------------
  async function pullSupabaseCloudLibrary() {
    const sess = state.supabaseSession;
    if (!sess?.access_token || !sess?.user?.id) return false;
    try {
      const r = await fetch(
        `${SB_URL}/rest/v1/user_library?user_id=eq.${encodeURIComponent(sess.user.id)}&select=favorites,playlists,updated_at`,
        { headers: { apikey: SB_ANON, Authorization: `Bearer ${sess.access_token}` } }
      );
      if (!r.ok) return false;
      const rows = await r.json().catch(() => []);
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row) return false;
      if (Array.isArray(row.favorites)) state.cloudFavorites = row.favorites;
      const playlists = Array.isArray(row.playlists) ? row.playlists : [];
      const meta = playlists.find((p) => p?.id === '__stevsmedia_sync_meta_v1__' || p?.id === '__sync_meta__' || p?.kind === '__sync_meta__');
      state.cloudPlaylists = playlists.filter((p) => p?.id !== '__stevsmedia_sync_meta_v1__' && p?.id !== '__sync_meta__' && p?.kind !== '__sync_meta__');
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
      if (typeof meta?.ecoConnected === 'boolean') {
        state.ecoConnected = meta.ecoConnected;
        saveJson(k('ecoConnected'), state.ecoConnected);
      }
      if (meta?.appLanguage && meta.appLanguage !== state.lang) {
        setLanguage(meta.appLanguage, false);
      }
      if (Array.isArray(meta?.telegramDownloads) && meta.telegramDownloads.length) {
        const mergedMap = new Map();
        [...meta.telegramDownloads, ...(state.telegramDownloads || [])].forEach((d) => {
          if (isJunkMiniTrack(d)) return;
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

  // -------------------------------------------------------------------------
  // Playlist CRUD Modals (Create / Rename / Delete / Add & Remove Tracks)
  // -------------------------------------------------------------------------
  let plEditorMode = 'create';
  let plEditorTargetId = '';
  let plEditorPendingTrack = null;

  function openPlEditorModal(mode = 'create', plObj = null, pendingTrack = null) {
    plEditorMode = mode;
    plEditorTargetId = plObj?.id || '';
    plEditorPendingTrack = pendingTrack || null;
    const modal = $('#tgPlEditorModal');
    const titleEl = $('#tgPlEditorTitle');
    const inp = $('#tgPlEditorInput');
    if (!modal || !inp) return;
    if (titleEl) {
      titleEl.textContent = mode === 'rename' ? 'Переименовать плейлист' : 'Новый плейлист';
    }
    inp.value = mode === 'rename' ? (plObj?.name || '') : '';
    modal.hidden = false;
    setTimeout(() => inp.focus(), 50);
  }

  function closePlEditorModal() {
    const modal = $('#tgPlEditorModal');
    if (modal) modal.hidden = true;
    plEditorPendingTrack = null;
  }

  async function savePlaylistEditorSubmit(nameRaw) {
    const name = String(nameRaw || '').trim().slice(0, 64);
    if (!name) return;
    if (plEditorMode === 'rename' && plEditorTargetId) {
      if (state.apiLive && INIT_DATA) {
        try {
          const r = await apiFetch('/api/playlists/rename', { method: 'POST', body: { playlistId: plEditorTargetId, name } });
          if (Array.isArray(r?.playlists)) state.botPlaylists = r.playlists;
        } catch {}
      }
      state.botPlaylists = (state.botPlaylists || []).map((p) => (p.id === plEditorTargetId ? { ...p, name } : p));
      state.cloudPlaylists = (state.cloudPlaylists || []).map((p) => (p.id === plEditorTargetId ? { ...p, name } : p));
      saveJson(k('botPlaylists'), state.botPlaylists);
      closePlEditorModal();
      refreshAllViews();
      toast(`✅ Плейлист переименован: «${name}»`);
      return;
    }

    const pendingTr = plEditorPendingTrack;
    let created = null;
    if (state.apiLive && INIT_DATA) {
      try {
        const r = await apiFetch('/api/playlists', {
          method: 'POST',
          body: { name, tracks: pendingTr ? [pendingTr] : [] },
        });
        if (Array.isArray(r?.playlists)) {
          state.botPlaylists = r.playlists;
          created = r.playlist || state.botPlaylists[0];
        }
      } catch {}
    }
    if (!created) {
      created = {
        id: `pl-${Date.now().toString(36)}`,
        name,
        tracks: pendingTr ? [pendingTr] : [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      state.botPlaylists = [created, ...(state.botPlaylists || [])];
    }
    saveJson(k('botPlaylists'), state.botPlaylists);
    closePlEditorModal();
    refreshAllViews();
    toast(pendingTr ? `✅ Создан «${name}» и добавлен трек` : `✅ Плейлист «${name}» создан`);
  }

  async function addTrackToPlaylistMini(playlistId, track) {
    if (!playlistId || !track) return;
    const item = {
      id: track.id || track.catalogId || `tr-${Date.now().toString(36)}`,
      catalogId: track.catalogId || '',
      title: track.title || 'Трек',
      artist: track.artist || 'StevsMedia',
      duration: Number(track.duration) || 0,
      thumbUrl: track.cover || track.thumbUrl || track.thumb || '',
      cover: track.cover || track.thumbUrl || track.thumb || '',
      audioId: track.audioId || '',
      streamUrl: track.streamUrl || '',
      url: track.url || '',
      source: track.source || 'stevsmedia',
    };
    if (state.apiLive && INIT_DATA) {
      try {
        const r = await apiFetch('/api/playlists/add', { method: 'POST', body: { playlistId, track: item } });
        if (Array.isArray(r?.playlists)) state.botPlaylists = r.playlists;
      } catch {}
    } else {
      state.botPlaylists = (state.botPlaylists || []).map((p) => {
        if (p.id !== playlistId) return p;
        const tracks = Array.isArray(p.tracks) ? [...p.tracks] : [];
        if (!tracks.some((x) => (x.catalogId || x.id) === (item.catalogId || item.id))) tracks.push(item);
        return { ...p, tracks, updatedAt: Date.now() };
      });
    }
    saveJson(k('botPlaylists'), state.botPlaylists);
    refreshAllViews();
    toast(`✅ Добавлено в плейлист`);
  }

  async function removeTrackFromPlaylistByIndex(playlistId, track, idx) {
    if (!playlistId) return;
    const tid = track?.catalogId || track?.id || '';
    if (state.apiLive && INIT_DATA) {
      try {
        const r = await apiFetch('/api/playlists/remove-track', { method: 'POST', body: { playlistId, trackId: tid, index: idx } });
        if (Array.isArray(r?.playlists)) state.botPlaylists = r.playlists;
      } catch {}
    }
    state.botPlaylists = (state.botPlaylists || []).map((p) => {
      if (p.id !== playlistId) return p;
      const arr = Array.isArray(p.tracks) ? [...p.tracks] : [];
      const rmIdx = arr.findIndex((x, i) => (tid && (x.catalogId || x.id) === tid) || i === idx);
      if (rmIdx >= 0) arr.splice(rmIdx, 1);
      return { ...p, tracks: arr, updatedAt: Date.now() };
    });
    saveJson(k('botPlaylists'), state.botPlaylists);
    refreshAllViews();
    toast('Трек удалён из плейлиста');
  }

  async function deleteMiniPlaylist(plObj) {
    if (!plObj?.id) return;
    const msg = `Удалить плейлист «${plObj.name || 'Плейлист'}»?`;
    const confirmed = await new Promise((resolve) => {
      if (tg?.showConfirm) {
        try { tg.showConfirm(msg, (ok) => resolve(Boolean(ok))); return; } catch {}
      }
      resolve(window.confirm(msg));
    });
    if (!confirmed) return;
    if (state.apiLive && INIT_DATA) {
      try {
        const r = await apiFetch('/api/playlists', { method: 'DELETE', body: { playlistId: plObj.id } });
        if (Array.isArray(r?.playlists)) state.botPlaylists = r.playlists;
      } catch {}
    }
    state.botPlaylists = (state.botPlaylists || []).filter((p) => p.id !== plObj.id);
    state.cloudPlaylists = (state.cloudPlaylists || []).filter((p) => p.id !== plEditorTargetId && p.id !== plObj.id);
    saveJson(k('botPlaylists'), state.botPlaylists);
    closeLibCollection();
    refreshAllViews();
    toast(`🗑 Плейлист «${plObj.name || 'Плейлист'}» удалён`);
  }

  let pickPlPendingTrack = null;
  function openAddToPlaylistModal(track) {
    pickPlPendingTrack = track;
    const modal = $('#tgPickPlModal');
    const listEl = $('#tgPickPlList');
    if (!modal || !listEl) return;
    const pls = getMergedUserPlaylists();
    listEl.innerHTML = pls.length
      ? pls.map((p) => `
          <button type="button" class="tg-pick-pl-row" data-pick-pl-id="${esc(p.id)}">
            <b>${esc(p.name)}</b>
            <small>${esc(pluralTracks(p.tracks.length))}</small>
          </button>`).join('')
      : '<div class="tg-empty-card">Нет плейлистов — нажми кнопку сверху, чтобы создать первый.</div>';
    $$('[data-pick-pl-id]', listEl).forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.pickPlId;
        const tr = pickPlPendingTrack;
        modal.hidden = true;
        void addTrackToPlaylistMini(pid, tr);
      });
    });
    modal.hidden = false;
  }

  // -------------------------------------------------------------------------
  // Ecosystem Connect / Disconnect (Phone & Desktop Presence Bridge)
  // -------------------------------------------------------------------------
  let ecoPollTimer = null;
  function stopEcosystemPoll() {
    if (ecoPollTimer) { clearInterval(ecoPollTimer); ecoPollTimer = null; }
  }

  function startEcosystemPoll(token) {
    stopEcosystemPoll();
    let tries = 0;
    ecoPollTimer = setInterval(async () => {
      tries += 1;
      if (tries > 80 || !state.apiLive || !token) {
        stopEcosystemPoll();
        return;
      }
      try {
        const st = await apiFetch(`/api/ecosystem/status?token=${encodeURIComponent(token)}`, { timeoutMs: 3500 });
        if (st?.status === 'linked' || st?.status === 'connected') {
          stopEcosystemPoll();
          state.ecoConnected = true;
          saveJson(k('ecoConnected'), true);
          await loadServerProfile();
          refreshAllViews();
          toast('✅ Экосистема StevsMedia подключена!');
        } else if (st?.status === 'expired') {
          stopEcosystemPoll();
        }
      } catch {}
    }, 1500);
  }

  async function probeDesktopBridge(port = 4389) {
    const ctrl = new AbortController();
    const tmr = setTimeout(() => ctrl.abort(), 800);
    try {
      const r = await fetch(`http://127.0.0.1:${port}/ping`, { signal: ctrl.signal });
      if (!r.ok) return false;
      const d = await r.json().catch(() => null);
      return Boolean(d?.ok && d?.app === 'StevsMedia');
    } catch {
      return false;
    } finally {
      clearTimeout(tmr);
    }
  }

  async function connectToEcosystem() {
    if (state.ecoConnected) {
      toast('✓ Подключено');
      return;
    }
    if (!state.apiLive) state.apiLive = await probeLiveApi();
    if (!state.apiLive || !INIT_DATA) {
      openBotDeepLink('connect_eco');
      toast('Открой подключение в @StevsMedia_bot');
      return;
    }
    const platRaw = String(tg?.platform || navigator.platform || 'web').toLowerCase();
    const isPhone = /ios|android|iphone|ipad|ipod/.test(platRaw) || (navigator.maxTouchPoints > 1 && window.innerWidth <= 1024);
    try {
      toast('Подключаю…');
      const startRes = await apiFetch('/api/ecosystem/start', {
        method: 'POST',
        body: { platform: platRaw, lang: state.lang },
        timeoutMs: 8000,
      });
      if (!startRes?.token) throw new Error('Не удалось создать токен подключения');
      startEcosystemPoll(startRes.token);

      if (!isPhone) {
        const port = Number(startRes.desktopBridgePort) || 4389;
        const desktopRunning = await probeDesktopBridge(port);
        if (desktopRunning) {
          const bridgeRes = await fetch(`http://127.0.0.1:${port}/eco-connect`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: startRes.token, apiBase: API_BASE, tgUser: TG_USER || null }),
          }).then((r) => r.json()).catch(() => null);
          if (bridgeRes?.ok) {
            toast('Подключаю к приложению…');
            for (let i = 0; i < 6; i++) {
              await new Promise((r) => setTimeout(r, 450));
              const st = await apiFetch(`/api/ecosystem/status?token=${encodeURIComponent(startRes.token)}`, { timeoutMs: 2500 }).catch(() => null);
              if (st?.status === 'linked' || st?.status === 'connected') {
                stopEcosystemPoll();
                state.ecoConnected = true;
                saveJson(k('ecoConnected'), true);
                await loadServerProfile();
                refreshAllViews();
                toast('✅ Подключено');
                return;
              }
            }
            return;
          }
        }
      }
      const targetWebUrl = startRes.webUrl || `https://stevsone.github.io/StevsMedia/?eco_connect=${encodeURIComponent(startRes.token)}&api=${encodeURIComponent(API_BASE)}`;
      if (tg?.openLink) tg.openLink(targetWebUrl);
      else window.open(targetWebUrl, '_blank', 'noopener');
      toast('Открываю сайт StevsMedia…');
    } catch (err) {
      toast(`❌ ${err?.message || 'Ошибка подключения'}`);
    }
  }

  async function disconnectFromEcosystem() {
    stopEcosystemPoll();
    state.ecoConnected = false;
    state.cloudEmail = null;
    state.cloudFavorites = [];
    state.cloudPlaylists = [];
    saveJson(k('ecoConnected'), false);
    saveJson(k('cloudEmail'), null);
    if (state.apiLive && INIT_DATA) {
      await apiFetch('/api/ecosystem/disconnect', { method: 'POST' }).catch(() => {});
    }
    refreshAllViews();
    toast('Отключено от экосистемы StevsMedia');
  }

  function bindV182ModalsAndEcosystem() {
    $('#tgConnectCardBtn')?.addEventListener('click', () => void connectToEcosystem());
    $('#tgSettingsEcoConnectBtn')?.addEventListener('click', () => void connectToEcosystem());
    $('#tgProfileEcoDisconnectBtn')?.addEventListener('click', () => void disconnectFromEcosystem());
    $('#tgSettingsEcoDisconnectBtn')?.addEventListener('click', () => void disconnectFromEcosystem());

    $('#tgCreatePlaylistBtn')?.addEventListener('click', () => openPlEditorModal('create'));
    $('#tgPlEditorClose')?.addEventListener('click', closePlEditorModal);
    $('#tgPlEditorCancel')?.addEventListener('click', closePlEditorModal);
    $('#tgPlEditorModal')?.addEventListener('click', (e) => { if (e.target === $('#tgPlEditorModal')) closePlEditorModal(); });
    $('#tgPlEditorForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      void savePlaylistEditorSubmit($('#tgPlEditorInput')?.value);
    });

    $('#tgPickPlClose')?.addEventListener('click', () => { if ($('#tgPickPlModal')) $('#tgPickPlModal').hidden = true; });
    $('#tgPickPlModal')?.addEventListener('click', (e) => { if (e.target === $('#tgPickPlModal')) e.target.hidden = true; });
    $('#tgPickPlCreateBtn')?.addEventListener('click', () => {
      const tr = pickPlPendingTrack;
      if ($('#tgPickPlModal')) $('#tgPickPlModal').hidden = true;
      openPlEditorModal('create', null, tr);
    });
  }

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

  async function bootV182() {
    applyLanguage();
    // Pull fresh cloudBotApiUrl & ecoConnected from Supabase first if session already cached
    await pullSupabaseCloudLibrary().catch(() => false);
    await boot();
    bindV182ModalsAndEcosystem();
    resetViewportHorizontalScroll();
    if (!state.apiLive) {
      const okNow = await probeLiveApi();
      if (okNow) await onLiveTunnelConnected();
    } else {
      await ensureSessionAttachedToBot();
      await loadServerProfile();
    }
    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (!state.apiLive) {
        void probeLiveApi().then((ok) => {
          if (ok) void onLiveTunnelConnected();
        });
      } else if (INIT_DATA) {
        void loadServerProfile();
      }
    }, 10000);
    window.addEventListener('focus', () => {
      if (state.apiLive && INIT_DATA) void loadServerProfile();
      else void probeLiveApi().then((ok) => { if (ok) void onLiveTunnelConnected(); });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        void pullSupabaseCloudLibrary().then(() => {
          if (!state.apiLive) {
            void probeLiveApi().then((ok) => {
              if (ok) void onLiveTunnelConnected();
            });
          } else {
            void loadServerProfile();
          }
        });
      }
    });
  }

  void bootV182();
})();
