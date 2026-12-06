/* ============================================================================
 * StevsMedia Telegram Mini App v8
 * - Fullscreen-first (Telegram API 8.0 requestFullscreen + wide responsive layout)
 * - Clean Search (NO Trending, conditional Recs once user builds library)
 * - Working Shazam (live mic + file upload + chat fallback)
 * - Always-synced «Скачанное в Telegram» (live API + SSE + ?highlight= deep-link)
 * - Consolidated Profile (1 Settings button + Downloads, Playlists, QR Scanner, Lang)
 * - Direct Account Login (Email + Password & Gmail OTP — zero 6-digit codes!)
 * - 6 Languages (RU / EN / ZH / DE / ES / FR) synced with @StevsMedia_bot
 * ============================================================================ */
(function initStevsMediaMiniAppV8() {
  'use strict';

  const tg = window.Telegram?.WebApp || null;
  const qs = new URLSearchParams(location.search);

  // Fullscreen & native Telegram chrome setup (Photo 7)
  try {
    tg?.ready();
    tg?.expand();
    if (typeof tg?.requestFullscreen === 'function' && (!tg.isVersionAtLeast || tg.isVersionAtLeast('8.0'))) {
      try { tg.requestFullscreen(); } catch {}
    }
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

  // Persist live API URL whenever passed via ?api= so future opens stay live!
  const API_STORAGE_KEY = 'stevsmedia-tg-api-url-v1';
  let API_BASE = (qs.get('api') || '').replace(/\/+$/, '');
  if (API_BASE && /^https?:\/\//i.test(API_BASE)) {
    try { localStorage.setItem(API_STORAGE_KEY, API_BASE); } catch {}
  } else {
    try {
      const savedApi = localStorage.getItem(API_STORAGE_KEY) || '';
      if (savedApi && /^https?:\/\//i.test(savedApi)) API_BASE = savedApi.replace(/\/+$/, '');
    } catch {}
  }
  if (!API_BASE && /^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '')) {
    API_BASE = 'http://127.0.0.1:4380';
  }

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
      servicesHint: 'YouTube · YT Music · SoundCloud · Spotify · Apple Music · TikTok',
      shazamBtn: 'Shazam',
      srcAll: 'Все',
      results: 'Результаты',
      recentSearches: 'Недавние поиски',
      clear: 'Очистить',
      genres: 'Жанры',
      recsForYou: 'Подборки для тебя',
      tgDownloads: 'Скачанное в Telegram',
      all: 'Все ›',
      libraryTitle: 'Медиатека',
      librarySub: 'Твоя музыка, плейлисты и загрузки — в одном месте',
      pillLibrary: 'Библиотека',
      pillDownloads: '↓ Загрузки',
      pillFavorites: '♡ Избранное',
      pillPlaylists: '♫ Плейлисты',
      favTracks: 'Любимые треки',
      recentPlayed: 'Недавно прослушанные',
      myPlaylists: 'Мои плейлисты',
      createPlBtn: '＋ Создать',
      ecoPlaylists: 'Экосистема StevsMedia',
      ecoSynced: 'Синхронизировано',
      back: '‹ Назад',
      toChat: '↓ В чат',
      settings: '⚙ Настройки',
      statTracks: 'треков',
      statPlaylists: 'плейлистов',
      statPlays: 'прослушиваний',
      statLikes: 'лайков',
      accountSyncTitle: 'Аккаунт StevsMedia',
      accountSyncDesc: 'Войди по почте и паролю или через Gmail — синхронизируй плейлисты, загрузки и аватар',
      signIn: 'Войти ›',
      connected: 'Подключено ›',
      notSignedIn: '○ Не выполнен вход · нажми для входа',
      signedInPrefix: '● Подключено: ',
      tileDownloads: 'Загрузки',
      tilePlaylists: 'Плейлисты',
      tileQr: 'QR-сканер',
      tileQrSub: 'Вход на ПК',
      tileLang: 'Язык',
      statsTitle: 'Статистика прослушиваний',
      last30d: 'За 30 дней',
      statsSub: 'в музыке · твоя активность',
      yourGenres: 'Твои жанры',
      tapToPick: 'Нажми, чтобы выбрать',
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
      pickAvatar: '📷 Выбрать новую аватарку',
      authPassTab: 'Почта и пароль',
      authGmailTab: 'Код на Gmail',
      signInBtn: 'Войти',
      signUpBtn: 'Создать аккаунт',
      sendCode: 'Код',
      verifyCode: 'Войти',
      syncedAll: '● Синхронизировано с Mac, ПК, Web и iPhone',
      logout: 'Выйти',
      themeTitle: 'Оформление',
      langSection: 'Язык интерфейса и бота',
      qrScanTitle: 'Вход на ПК / сайт по QR-коду',
      confirm: 'Войти',
      newPlaylist: 'Новый плейлист',
      create: 'Создать',
      offlineAccess: 'офлайн-доступ',
      emptyPlTitle: 'Здесь появятся твои плейлисты',
      emptyPlDesc: 'Создай первый плейлист, чтобы собрать любимые треки в одном месте',
      emptyPlBtn: '＋ Создать плейлист',
    },
    en: {
      searchPlaceholder: 'Song, artist or link…',
      servicesHint: 'YouTube · YT Music · SoundCloud · Spotify · Apple Music · TikTok',
      shazamBtn: 'Shazam',
      srcAll: 'All',
      results: 'Results',
      recentSearches: 'Recent Searches',
      clear: 'Clear',
      genres: 'Genres',
      recsForYou: 'Mixes For You',
      tgDownloads: 'Telegram Downloads',
      all: 'All ›',
      libraryTitle: 'Library',
      librarySub: 'Your music, playlists and downloads — in one place',
      pillLibrary: 'Library',
      pillDownloads: '↓ Downloads',
      pillFavorites: '♡ Favorites',
      pillPlaylists: '♫ Playlists',
      favTracks: 'Liked Songs',
      recentPlayed: 'Recently Played',
      myPlaylists: 'My Playlists',
      createPlBtn: '＋ Create',
      ecoPlaylists: 'StevsMedia Ecosystem',
      ecoSynced: 'Synced',
      back: '‹ Back',
      toChat: '↓ To Chat',
      settings: '⚙ Settings',
      statTracks: 'tracks',
      statPlaylists: 'playlists',
      statPlays: 'plays',
      statLikes: 'likes',
      accountSyncTitle: 'StevsMedia Account',
      accountSyncDesc: 'Sign in with Email & Password or Gmail to sync playlists, downloads & avatar',
      signIn: 'Sign In ›',
      connected: 'Connected ›',
      notSignedIn: '○ Not signed in · tap to sign in',
      signedInPrefix: '● Connected: ',
      tileDownloads: 'Downloads',
      tilePlaylists: 'Playlists',
      tileQr: 'QR Scanner',
      tileQrSub: 'Desktop Login',
      tileLang: 'Language',
      statsTitle: 'Listening Stats',
      last30d: 'Last 30 days',
      statsSub: 'listening time · your activity',
      yourGenres: 'Your Genres',
      tapToPick: 'Tap to toggle',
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
      pickAvatar: '📷 Choose new avatar',
      authPassTab: 'Email & Password',
      authGmailTab: 'Gmail Code',
      signInBtn: 'Sign In',
      signUpBtn: 'Create Account',
      sendCode: 'Send',
      verifyCode: 'Verify',
      syncedAll: '● Synced with Mac, PC, Web & Mobile',
      logout: 'Log Out',
      themeTitle: 'Appearance',
      langSection: 'App & Bot Language',
      qrScanTitle: 'Scan QR to Sign In on PC / Web',
      confirm: 'Approve',
      newPlaylist: 'New Playlist',
      create: 'Create',
      offlineAccess: 'offline ready',
      emptyPlTitle: 'Your playlists will appear here',
      emptyPlDesc: 'Create your first playlist to collect your favorite songs',
      emptyPlBtn: '＋ Create Playlist',
    },
    zh: {
      searchPlaceholder: '搜索歌名、歌手或粘贴链接…',
      servicesHint: 'YouTube · YT Music · SoundCloud · Spotify · Apple Music · TikTok',
      shazamBtn: '听歌识曲',
      srcAll: '全部',
      results: '搜索结果',
      recentSearches: '最近搜索',
      clear: '清空',
      genres: '流派',
      recsForYou: '专属推荐',
      tgDownloads: 'Telegram 下载',
      all: '全部 ›',
      libraryTitle: '音乐库',
      librarySub: '你的音乐、歌单和下载 — 尽在一处',
      pillLibrary: '音乐库',
      pillDownloads: '↓ 下载',
      pillFavorites: '♡ 喜欢',
      pillPlaylists: '♫ 歌单',
      favTracks: '我喜欢的音乐',
      recentPlayed: '最近播放',
      myPlaylists: '我的歌单',
      createPlBtn: '＋ 新建',
      ecoPlaylists: 'StevsMedia 云端歌单',
      ecoSynced: '已同步',
      back: '‹ 返回',
      toChat: '↓ 发到聊天',
      settings: '⚙ 设置',
      statTracks: '首歌曲',
      statPlaylists: '个歌单',
      statPlays: '次播放',
      statLikes: '个喜欢',
      accountSyncTitle: 'StevsMedia 账号',
      accountSyncDesc: '使用邮箱密码或 Gmail 登录，自动同步歌单、下载和头像',
      signIn: '登录 ›',
      connected: '已连接 ›',
      notSignedIn: '○ 未登录 · 点击登录',
      signedInPrefix: '● 已连接：',
      tileDownloads: '下载',
      tilePlaylists: '歌单',
      tileQr: '扫一扫',
      tileQrSub: '登录电脑端',
      tileLang: '语言',
      statsTitle: '听歌统计',
      last30d: '近 30 天',
      statsSub: '听歌时长 · 个人活跃度',
      yourGenres: '你的音乐偏好',
      tapToPick: '点击选择',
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
      pickAvatar: '📷 更换头像',
      authPassTab: '邮箱密码',
      authGmailTab: 'Gmail 验证码',
      signInBtn: '登录',
      signUpBtn: '注册账号',
      sendCode: '发送',
      verifyCode: '登录',
      syncedAll: '● 已与 Mac / PC / 网页端同步',
      logout: '退出登录',
      themeTitle: '主题外观',
      langSection: '界面与机器人语言',
      qrScanTitle: '扫码登录电脑 / 网页端',
      confirm: '确认',
      newPlaylist: '新建歌单',
      create: '创建',
      offlineAccess: '离线可用',
      emptyPlTitle: '这里会显示你的歌单',
      emptyPlDesc: '创建你的第一个歌单来收藏喜欢的歌曲',
      emptyPlBtn: '＋ 新建歌单',
    },
    de: {
      searchPlaceholder: 'Track, Artist oder Link…',
      servicesHint: 'YouTube · YT Music · SoundCloud · Spotify · Apple Music · TikTok',
      shazamBtn: 'Shazam',
      srcAll: 'Alle',
      results: 'Ergebnisse',
      recentSearches: 'Letzte Suchen',
      clear: 'Leeren',
      genres: 'Genres',
      recsForYou: 'Mixes für dich',
      tgDownloads: 'Telegram-Downloads',
      all: 'Alle ›',
      libraryTitle: 'Mediathek',
      librarySub: 'Deine Musik, Playlists und Downloads an einem Ort',
      pillLibrary: 'Mediathek',
      pillDownloads: '↓ Downloads',
      pillFavorites: '♡ Favoriten',
      pillPlaylists: '♫ Playlists',
      favTracks: 'Lieblingssongs',
      recentPlayed: 'Zuletzt gehört',
      myPlaylists: 'Meine Playlists',
      createPlBtn: '＋ Neu',
      ecoPlaylists: 'StevsMedia Ökosystem',
      ecoSynced: 'Synchronisiert',
      back: '‹ Zurück',
      toChat: '↓ In Chat',
      settings: '⚙ Einstellungen',
      statTracks: 'Tracks',
      statPlaylists: 'Playlists',
      statPlays: 'Wiedergaben',
      statLikes: 'Likes',
      accountSyncTitle: 'StevsMedia-Konto',
      accountSyncDesc: 'Mit E-Mail & Passwort oder Gmail anmelden für automatischen Sync',
      signIn: 'Anmelden ›',
      connected: 'Verbunden ›',
      notSignedIn: '○ Nicht angemeldet · tippen zum Login',
      signedInPrefix: '● Verbunden: ',
      tileDownloads: 'Downloads',
      tilePlaylists: 'Playlists',
      tileQr: 'QR-Scanner',
      tileQrSub: 'PC-Login',
      tileLang: 'Sprache',
      statsTitle: 'Hörstatistik',
      last30d: 'Letzte 30 Tage',
      statsSub: 'Hörzeit · deine Aktivität',
      yourGenres: 'Deine Genres',
      tapToPick: 'Tippen zum Auswählen',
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
      pickAvatar: '📷 Neues Profilbild',
      authPassTab: 'E-Mail & Passwort',
      authGmailTab: 'Gmail-Code',
      signInBtn: 'Anmelden',
      signUpBtn: 'Konto erstellen',
      sendCode: 'Code',
      verifyCode: 'Login',
      syncedAll: '● Mit Mac, PC, Web & Handy synchronisiert',
      logout: 'Abmelden',
      themeTitle: 'Design',
      langSection: 'App- & Bot-Sprache',
      qrScanTitle: 'QR-Code für PC / Web scannen',
      confirm: 'Bestätigen',
      newPlaylist: 'Neue Playlist',
      create: 'Erstellen',
      offlineAccess: 'Offline-Zugriff',
      emptyPlTitle: 'Hier erscheinen deine Playlists',
      emptyPlDesc: 'Erstelle deine erste Playlist für deine Lieblingstracks',
      emptyPlBtn: '＋ Playlist erstellen',
    },
    es: {
      searchPlaceholder: 'Canción, artista o enlace…',
      servicesHint: 'YouTube · YT Music · SoundCloud · Spotify · Apple Music · TikTok',
      shazamBtn: 'Shazam',
      srcAll: 'Todo',
      results: 'Resultados',
      recentSearches: 'Búsquedas recientes',
      clear: 'Limpiar',
      genres: 'Géneros',
      recsForYou: 'Mezclas para ti',
      tgDownloads: 'Descargas en Telegram',
      all: 'Todo ›',
      libraryTitle: 'Biblioteca',
      librarySub: 'Tu música, playlists y descargas en un solo lugar',
      pillLibrary: 'Biblioteca',
      pillDownloads: '↓ Descargas',
      pillFavorites: '♡ Favoritos',
      pillPlaylists: '♫ Playlists',
      favTracks: 'Canciones favoritas',
      recentPlayed: 'Recientes',
      myPlaylists: 'Mis playlists',
      createPlBtn: '＋ Crear',
      ecoPlaylists: 'Ecosistema StevsMedia',
      ecoSynced: 'Sincronizado',
      back: '‹ Volver',
      toChat: '↓ Al chat',
      settings: '⚙ Ajustes',
      statTracks: 'pistas',
      statPlaylists: 'playlists',
      statPlays: 'reprod.',
      statLikes: 'me gusta',
      accountSyncTitle: 'Cuenta StevsMedia',
      accountSyncDesc: 'Inicia sesión con correo y contraseña o Gmail para sincronizar todo',
      signIn: 'Entrar ›',
      connected: 'Conectado ›',
      notSignedIn: '○ Sin sesión · toca para entrar',
      signedInPrefix: '● Conectado: ',
      tileDownloads: 'Descargas',
      tilePlaylists: 'Playlists',
      tileQr: 'Escáner QR',
      tileQrSub: 'Entrar en PC',
      tileLang: 'Idioma',
      statsTitle: 'Estadísticas',
      last30d: 'Últimos 30 días',
      statsSub: 'tiempo escuchando',
      yourGenres: 'Tus géneros',
      tapToPick: 'Toca para elegir',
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
      pickAvatar: '📷 Cambiar avatar',
      authPassTab: 'Correo y clave',
      authGmailTab: 'Código Gmail',
      signInBtn: 'Iniciar sesión',
      signUpBtn: 'Crear cuenta',
      sendCode: 'Enviar',
      verifyCode: 'Entrar',
      syncedAll: '● Sincronizado con Mac, PC, Web y móvil',
      logout: 'Salir',
      themeTitle: 'Tema',
      langSection: 'Idioma de la app y del bot',
      qrScanTitle: 'Escanear QR para PC / Web',
      confirm: 'Confirmar',
      newPlaylist: 'Nueva playlist',
      create: 'Crear',
      offlineAccess: 'acceso sin conexión',
      emptyPlTitle: 'Aquí aparecerán tus playlists',
      emptyPlDesc: 'Crea tu primera playlist con tus temas favoritos',
      emptyPlBtn: '＋ Crear playlist',
    },
    fr: {
      searchPlaceholder: 'Titre, artiste ou lien…',
      servicesHint: 'YouTube · YT Music · SoundCloud · Spotify · Apple Music · TikTok',
      shazamBtn: 'Shazam',
      srcAll: 'Tout',
      results: 'Résultats',
      recentSearches: 'Recherches récentes',
      clear: 'Effacer',
      genres: 'Genres',
      recsForYou: 'Mix pour vous',
      tgDownloads: 'Téléchargements Telegram',
      all: 'Tout ›',
      libraryTitle: 'Bibliothèque',
      librarySub: 'Votre musique, playlists et téléchargements au même endroit',
      pillLibrary: 'Bibliothèque',
      pillDownloads: '↓ Téléch.',
      pillFavorites: '♡ Favoris',
      pillPlaylists: '♫ Playlists',
      favTracks: 'Titres aimés',
      recentPlayed: 'Écoutés récemment',
      myPlaylists: 'Mes playlists',
      createPlBtn: '＋ Créer',
      ecoPlaylists: 'Écosystème StevsMedia',
      ecoSynced: 'Synchronisé',
      back: '‹ Retour',
      toChat: '↓ Au chat',
      settings: '⚙ Réglages',
      statTracks: 'titres',
      statPlaylists: 'playlists',
      statPlays: 'écoutes',
      statLikes: 'likes',
      accountSyncTitle: 'Compte StevsMedia',
      accountSyncDesc: 'Connectez-vous par e-mail et mot de passe ou Gmail pour tout synchroniser',
      signIn: 'Connexion ›',
      connected: 'Connecté ›',
      notSignedIn: '○ Déconnecté · toucher pour entrer',
      signedInPrefix: '● Connecté : ',
      tileDownloads: 'Téléch.',
      tilePlaylists: 'Playlists',
      tileQr: 'Scanner QR',
      tileQrSub: 'Connexion PC',
      tileLang: 'Langue',
      statsTitle: 'Statistiques',
      last30d: '30 derniers jours',
      statsSub: 'temps d’écoute',
      yourGenres: 'Vos genres',
      tapToPick: 'Toucher pour choisir',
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
      pickAvatar: '📷 Changer d’avatar',
      authPassTab: 'E-mail & mot de passe',
      authGmailTab: 'Code Gmail',
      signInBtn: 'Connexion',
      signUpBtn: 'Créer un compte',
      sendCode: 'Envoyer',
      verifyCode: 'Valider',
      syncedAll: '● Synchronisé avec Mac, PC, Web et mobile',
      logout: 'Déconnexion',
      themeTitle: 'Thème',
      langSection: 'Langue de l’app et du bot',
      qrScanTitle: 'Scanner QR pour PC / Web',
      confirm: 'Valider',
      newPlaylist: 'Nouvelle playlist',
      create: 'Créer',
      offlineAccess: 'hors ligne',
      emptyPlTitle: 'Vos playlists apparaîtront ici',
      emptyPlDesc: 'Créez votre première playlist pour rassembler vos titres préférés',
      emptyPlBtn: '＋ Créer une playlist',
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
  // Catalog Normalization (only used when searching StevsMedia catalog or resolving IDs!)
  // -------------------------------------------------------------------------
  const RAW_CATALOG = Array.isArray(window.IMPORTED_BONES_TRACKS) ? window.IMPORTED_BONES_TRACKS : [];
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
    src: resolveAssetUrl(item.src || ''),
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
    themePreset: loadJson(k('themePreset'), 'crimson'),
    accentColor: loadJson(k('accentColor'), '#e11d48'),
    interests: loadJson(k('interests'), ['Phonk', 'Slowed', 'Remix', 'Drift']),
    searchHistory: loadJson(k('searchHistory'), []),
    miniFavorites: loadJson(k('miniFavorites'), []),
    recentPlayed: loadJson(k('recentPlayed'), []),
    telegramDownloads: loadJson(k('tgDownloads'), []),
    playlists: loadJson(k('playlists'), []),
    cloudEmail: loadJson(k('cloudEmail'), null),
    cloudFavorites: [],
    cloudPlaylists: [],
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

  function applyTheme(preset, hex) {
    const cleanPreset = ['crimson', 'silver', 'violet', 'cobalt', 'emerald'].includes(preset) ? preset : 'crimson';
    state.themePreset = cleanPreset;
    if (hex && /^#[0-9a-f]{6}$/i.test(hex)) state.accentColor = hex;
    document.body.dataset.themePreset = cleanPreset;
    saveJson(k('themePreset'), cleanPreset);
    saveJson(k('accentColor'), state.accentColor);
    $$('#tgThemeGrid .tg-theme-tile').forEach((tile) => {
      tile.classList.toggle('selected', tile.dataset.preset === cleanPreset);
    });
  }
  applyTheme(state.themePreset, state.accentColor);
  applyLanguage();

  // -------------------------------------------------------------------------
  // API Client
  // -------------------------------------------------------------------------
  async function apiFetch(endpoint, { method = 'GET', body = null, timeoutMs = 28000 } = {}) {
    if (!API_BASE) throw new Error('API offline');
    const headers = { 'Content-Type': 'application/json' };
    if (INIT_DATA) headers['X-Telegram-Init-Data'] = INIT_DATA;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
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
    if (track.streamUrl) return track.streamUrl;
    if (track.streamPath && API_BASE) return `${API_BASE}${track.streamPath}`;
    if (track.audioId && API_BASE) return `${API_BASE}/api/audio/${track.audioId}`;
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
  // Download & Favorites (Per-User inside Mini App + Synced to «Скачанное в Telegram»)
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
        const srcBadge = tr.source && tr.source !== 'stevsmedia' ? ` · ${tr.source}` : '';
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
  // TAB 1: ПОИСК (Photo 1 Clean: NO Trending, Conditional Personal Recs!)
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

  function renderConditionalRecommendations() {
    const block = $('#tgRecsBlock');
    const rail = $('#tgRecRail');
    // Photo 1 request: ONLY show Recommendations once user has created playlists or saved/downloaded tracks!
    const hasPersonalCollections =
      state.playlists.length > 0 ||
      state.cloudPlaylists.length > 0 ||
      state.telegramDownloads.length >= 2 ||
      state.miniFavorites.length >= 2;
    if (!hasPersonalCollections) {
      block.hidden = true;
      return;
    }
    block.hidden = false;
    const cards = [];
    if (state.telegramDownloads.length) {
      cards.push({
        id: 'dl',
        title: t('tgDownloads'),
        cover: state.telegramDownloads.find((x) => x.thumbUrl || x.cover)?.thumbUrl || './assets/start-banner.png',
        action: () => { switchTab('library'); openLibCollection('downloads'); },
      });
    }
    if (state.miniFavorites.length) {
      cards.push({
        id: 'fav',
        title: t('favTracks'),
        cover: state.miniFavorites.find((x) => x.thumbUrl || x.cover)?.thumbUrl || '../assets/favorites-cover.jpg',
        action: () => { switchTab('library'); openLibCollection('favorites'); },
      });
    }
    for (const pl of state.playlists.slice(0, 4)) {
      cards.push({
        id: `pl-${pl.id}`,
        title: pl.name,
        cover: pl.tracks?.find((x) => x.thumbUrl || x.cover)?.thumbUrl || './assets/start-banner.png',
        action: () => { switchTab('library'); openLibCollection('playlist', { ...pl, isEco: false }); },
      });
    }
    rail.innerHTML = cards
      .map(
        (c, i) => `<button type="button" class="tg-rec-card" data-rec-idx="${i}">
          <span class="tg-rec-bg" style="background-image:url('${esc(c.cover)}')"></span>
          <span class="tg-rec-sm">SM</span>
          <b class="tg-rec-title">${esc(c.title)}</b>
        </button>`
      )
      .join('');
    $$('[data-rec-idx]', rail).forEach((btn) => {
      btn.addEventListener('click', () => cards[Number(btn.dataset.recIdx)]?.action());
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
    toast('Вставь ссылку YouTube / SoundCloud / Spotify / Apple Music / TikTok');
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
            <span class="tg-platform-badge">${esc(info.platform?.label || 'Playlist')}</span>
            <b>${esc(info.title || 'Playlist')}</b>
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
          } catch (e) { toast(e.message); return; }
        }
        openBotDeepLink(`u_${encodeBase64Url(fallbackUrl || info.url || '')}`);
      });
      $('#tgInspSavePl')?.addEventListener('click', async () => {
        await createPlaylistWithTracks(info.title || 'Playlist', (info.tracks || []).slice(0, 60));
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
    inspectCard.innerHTML = '<div class="tg-empty-card">⏳ Проверяю ссылку (YouTube / YT Music / SoundCloud / Spotify / Apple Music / TikTok)…</div>';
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
      renderTrackRows($('#tgSearchList'), smMatches, 'В каталоге StevsMedia не найдено — выбери YouTube или SoundCloud.');
      return;
    }

    if (smMatches.length && state.searchSource === 'all') {
      renderTrackRows($('#tgSearchList'), smMatches);
    } else {
      $('#tgSearchList').innerHTML = '<div class="tg-empty-card">🔎 Ищу треки на YouTube и SoundCloud…</div>';
    }

    if (!state.apiLive) {
      $('#tgSearchCount').textContent = pluralTracks(smMatches.length);
      if (!smMatches.length) {
        $('#tgSearchList').innerHTML = `
          <div class="tg-empty-card">
            <p style="margin:0 0 10px">Сервер поиска перезагружается — можно скачать мгновенно через чат бота:</p>
            <button type="button" class="tg-primary-btn" id="tgSearchBotFallback">🔎 Искать «${esc(query)}» в @${esc(BOT_USERNAME)}</button>
          </div>`;
        $('#tgSearchBotFallback')?.addEventListener('click', () => openBotDeepLink(`s_${encodeBase64Url(query.slice(0, 40))}`));
      }
      return;
    }

    try {
      const fetches = [];
      if (state.searchSource === 'all' || state.searchSource === 'yt') {
        fetches.push(apiFetch(`/api/search?q=${encodeURIComponent(query)}&source=yt`, { timeoutMs: 28000 }).catch(() => ({ items: [] })));
      }
      if (state.searchSource === 'sc') {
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
  // WORKING SHAZAM ENGINE (Mic + Audio/Video Upload + Direct Chat Fallback)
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
  // TAB 2: МЕДИАТЕКА (Photo 2 & Photo 3 — Live Synced Downloads)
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
      titleEl.textContent = plObj.name || 'Playlist';
      const tracks = plObj.isEco
        ? (plObj.trackIds || []).map((id) => CATALOG_BY_ID.get(id)).filter(Boolean)
        : (plObj.tracks || []);
      renderTrackRows(listEl, tracks, 'В этом плейлисте пока нет треков.');
      if (!plObj.isEco && tracks.length && state.apiLive && INIT_DATA) {
        sendBtn.hidden = false;
        sendBtn.onclick = async () => {
          try {
            const res = await apiFetch('/api/playlists/send', { method: 'POST', body: { playlistId: plObj.id } });
            toast(res.message || 'Отправляю плейлист в чат!');
          } catch (e) { toast(e.message); }
        };
      }
    }
    // Auto-scroll highlighted track into view (Photo 9 deep-link!)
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

  async function createPlaylistWithTracks(name, tracks = []) {
    const clean = String(name || '').trim().slice(0, 60);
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
    $('#tgDownloadsPlCount').textContent = `${pluralTracks(state.telegramDownloads.length)} · ${t('offlineAccess')}`;
    $('#tgFavoritesPlCount').textContent = pluralTracks(getCombinedMiniFavorites().length);
    $('#tgRecentPlCount').textContent = pluralTracks(state.recentPlayed.length);

    const plBox = $('#tgCustomPlList');
    if (!state.playlists.length) {
      plBox.innerHTML = `
        <div class="tg-empty-dashed">
          <span class="tg-lib-ico-box" aria-hidden="true">♫</span>
          <b>${esc(t('emptyPlTitle'))}</b>
          <p>${esc(t('emptyPlDesc'))}</p>
          <button type="button" class="tg-crimson-outline-btn" id="tgEmptyCreatePlBtn">${esc(t('emptyPlBtn'))}</button>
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
  // TAB 3: ПРОФИЛЬ (Photo 4 Simplified — 1 Settings Button + 4 Distinct Tiles)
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
    $('#tgProfileEcoPill').textContent = synced ? '● StevsMedia Cloud' : '● Mini App';
    const stLine = $('#tgConnectStatusLine');
    stLine.textContent = synced ? `${t('signedInPrefix')}${state.cloudEmail}` : t('notSignedIn');
    stLine.classList.toggle('is-on', synced);
    $('#tgConnectDevicePill').textContent = synced ? t('connected') : t('signIn');
    $('#tgTileDlCount').textContent = pluralTracks(state.telegramDownloads.length);
    $('#tgTilePlCount').textContent = `${state.playlists.length + state.cloudPlaylists.length}`;

    $('#tgStatTracks').textContent = String(state.telegramDownloads.length + getCombinedMiniFavorites().length);
    $('#tgStatPlaylists').textContent = String(state.playlists.length + state.cloudPlaylists.length);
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

    const intRail = $('#tgInterestsRail');
    intRail.innerHTML = GENRES.map((g) => {
      const active = state.interests.includes(g.id);
      return `<button type="button" class="tg-interest-card ${active ? 'selected' : ''}" data-int="${esc(g.id)}">
        <span>${g.icon}</span><b>${esc(g.label)}</b>
      </button>`;
    }).join('');
    $$('[data-int]', intRail).forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.int;
        if (state.interests.includes(id)) state.interests = state.interests.filter((x) => x !== id);
        else state.interests = [...state.interests, id].slice(0, 8);
        saveJson(k('interests'), state.interests);
        renderProfileTab();
        if (state.apiLive && INIT_DATA) {
          apiFetch('/api/profile', { method: 'POST', body: { interests: state.interests } }).catch(() => {});
        }
      });
    });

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

  // Avatar Upload & Cross-Platform Sync (256x256 JPEG)
  function triggerAvatarPick() { $('#tgAvatarInput').click(); }
  $('#tgAvatarChangeBtn').addEventListener('click', triggerAvatarPick);
  $('#tgPickAvatarFromSheet').addEventListener('click', triggerAvatarPick);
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

  // 1 Unified Settings Sheet + 4 Distinct Profile Tiles (Photo 4 Fixed!)
  function openSettingsSheet(scrollToSection = '') {
    $('#tgSettingsSheet').hidden = false;
    $('#tgNameInput').value = state.displayName || '';
    $('#tgCloudAuthMsg').textContent = '';
    if (scrollToSection) {
      setTimeout(() => {
        const target = $(scrollToSection);
        target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
  }
  function closeSettingsSheet() { $('#tgSettingsSheet').hidden = true; }

  $('#tgOpenSettingsBtn').addEventListener('click', () => openSettingsSheet());
  $('#tgConnectCardBtn').addEventListener('click', () => openSettingsSheet('#tgCloudSignedOutBox'));
  $('#tgTopLangBtn').addEventListener('click', () => openSettingsSheet('#tgLangGrid'));
  $('#tgSettingsClose').addEventListener('click', closeSettingsSheet);
  $('#tgSettingsSheet').addEventListener('click', (e) => { if (e.target === $('#tgSettingsSheet')) closeSettingsSheet(); });

  $('#tgTileDownloads').addEventListener('click', () => { switchTab('library'); openLibCollection('downloads'); });
  $('#tgTilePlaylists').addEventListener('click', () => { switchTab('library'); closeLibCollection(); });
  $('#tgTileLang').addEventListener('click', () => openSettingsSheet('#tgLangGrid'));
  $('#tgTileQrScan').addEventListener('click', openQrScanner);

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

  $$('#tgThemeGrid .tg-theme-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      applyTheme(tile.dataset.preset, tile.dataset.accent);
      if (state.apiLive && INIT_DATA) {
        apiFetch('/api/profile', {
          method: 'POST',
          body: { themePreset: tile.dataset.preset, accentColor: tile.dataset.accent },
        }).catch(() => {});
      }
      toast(`Тема: ${tile.textContent.trim()}`);
    });
  });

  $$('#tgLangGrid .tg-lang-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLanguage(btn.dataset.lang, true);
      toast(btn.textContent.trim());
    });
  });

  // Direct StevsMedia Account Login (Photo 5: Email + Password OR Gmail OTP!)
  $$('.tg-auth-tab').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const mode = tabBtn.dataset.authMode;
      $$('.tg-auth-tab').forEach((b) => b.classList.toggle('selected', b === tabBtn));
      $('#tgPasswordLoginForm').hidden = mode !== 'password';
      $('#tgOtpLoginBox').hidden = mode !== 'otp';
      $('#tgCloudAuthMsg').textContent = '';
    });
  });

  $('#tgPasswordLoginForm').addEventListener('submit', async (e) => {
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

  $('#tgPwSignupBtn').addEventListener('click', async () => {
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
  $('#tgCloudEmailForm').addEventListener('submit', async (e) => {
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

  $('#tgCloudOtpForm').addEventListener('submit', async (e) => {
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

  $('#tgCloudLogoutBtn').addEventListener('click', async () => {
    if (state.apiLive && INIT_DATA) await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    state.cloudEmail = null;
    state.cloudPlaylists = [];
    state.cloudFavorites = [];
    saveJson(k('cloudEmail'), null);
    refreshAllViews();
    toast('Выход из аккаунта выполнен');
  });

  // -------------------------------------------------------------------------
  // REAL IN-APP QR CODE SCANNER (Approve Desktop / Web Login!)
  // -------------------------------------------------------------------------
  let qrStream = null;
  let qrScanRaf = 0;

  function stopQrCamera() {
    cancelAnimationFrame(qrScanRaf);
    qrScanRaf = 0;
    try { qrStream?.getTracks().forEach((tr) => tr.stop()); } catch {}
    qrStream = null;
    const vid = $('#tgQrVideo');
    if (vid) vid.srcObject = null;
  }

  function closeQrScanner() {
    stopQrCamera();
    $('#tgQrScanSheet').hidden = true;
  }

  async function approveQrToken(rawPayload) {
    const status = $('#tgQrStatus');
    let token = String(rawPayload || '').trim();
    let targetApi = API_BASE;
    try {
      if (/^https?:\/\//i.test(token)) {
        const u = new URL(token);
        token = u.searchParams.get('qr_login') || u.searchParams.get('token') || token;
        const apiParam = u.searchParams.get('api');
        if (apiParam && /^https?:\/\//i.test(apiParam)) targetApi = apiParam.replace(/\/+$/, '');
      }
    } catch {}
    if (!token) { status.textContent = '❌ Некорректный QR-код.'; return; }
    if (!state.cloudEmail) {
      status.textContent = '⚠️ Сначала войди в аккаунт StevsMedia в Профиле, чтобы подтвердить вход на ПК.';
      return;
    }
    status.textContent = '⏳ Подтверждаю вход на ПК…';
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (INIT_DATA) headers['X-Telegram-Init-Data'] = INIT_DATA;
      const res = await fetch(`${targetApi || API_BASE}/api/qr-login/approve`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      toast(`✅ Вход на ${data.deviceLabel || 'ПК'} подтверждён!`);
      closeQrScanner();
    } catch (err) {
      status.textContent = `❌ ${err.message}`;
    }
  }

  async function openQrScanner() {
    if (typeof tg?.showScanQrPopup === 'function' && tg.isVersionAtLeast?.('6.4')) {
      try {
        tg.showScanQrPopup({ text: 'Наведи камеру на QR-код входа StevsMedia' }, (qrText) => {
          if (qrText) {
            tg.closeScanQrPopup?.();
            $('#tgQrScanSheet').hidden = false;
            void approveQrToken(qrText);
            return true;
          }
          return false;
        });
        return;
      } catch {}
    }
    $('#tgQrScanSheet').hidden = false;
    const status = $('#tgQrStatus');
    const video = $('#tgQrVideo');
    if (!navigator.mediaDevices?.getUserMedia) {
      status.textContent = 'Введи 8-значный код под QR-кодом на экране StevsMedia:';
      return;
    }
    try {
      qrStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      video.srcObject = qrStream;
      await video.play();
      if (typeof window.BarcodeDetector === 'function') {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const scanTick = async () => {
          if (!qrStream) return;
          try {
            const codes = await detector.detect(video);
            if (codes?.length && codes[0].rawValue) {
              stopQrCamera();
              await approveQrToken(codes[0].rawValue);
              return;
            }
          } catch {}
          qrScanRaf = requestAnimationFrame(scanTick);
        };
        qrScanRaf = requestAnimationFrame(scanTick);
      } else {
        status.textContent = 'Наведи камеру или введи 8-значный код под QR ниже:';
      }
    } catch {
      status.textContent = 'Нет доступа к камере — введи 8-значный код под QR ниже:';
    }
  }

  $('#tgQrScanClose').addEventListener('click', closeQrScanner);
  $('#tgQrScanSheet').addEventListener('click', (e) => { if (e.target === $('#tgQrScanSheet')) closeQrScanner(); });
  $('#tgQrManualForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $('#tgQrManualInput').value.trim();
    if (val) void approveQrToken(val);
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
      void loadServerProfile(); // Always refresh latest Telegram chat downloads (Photo 3!)
    }
  }
  $$('.tg-tabbar .tg-tab').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

  function refreshAllViews() {
    renderGenres();
    renderSearchHistory();
    renderConditionalRecommendations();
    renderQuickDownloadsOnSearch();
    renderLibraryTab();
    renderProfileTab();
    syncDockUI();
  }

  // -------------------------------------------------------------------------
  // Live Server Sync (/api/health + /api/me)
  // -------------------------------------------------------------------------
  async function loadServerProfile() {
    if (!state.apiLive || !INIT_DATA) return;
    try {
      const me = await apiFetch('/api/me');
      if (!me.ok) return;
      if (me.user) {
        if (me.user.displayName) { state.displayName = me.user.displayName; saveJson(k('displayName'), state.displayName); }
        if (me.user.username) state.username = me.user.username;
        if (me.user.avatarDataUrl) { state.avatarDataUrl = me.user.avatarDataUrl; saveJson(k('avatar'), state.avatarDataUrl); }
        if (me.user.themePreset) applyTheme(me.user.themePreset, me.user.accentColor);
        if (me.user.lang && I18N[me.user.lang]) setLanguage(me.user.lang, false);
        if (Array.isArray(me.user.interests) && me.user.interests.length) {
          state.interests = me.user.interests;
          saveJson(k('interests'), state.interests);
        }
      }
      if (Array.isArray(me.accountKeys) && me.accountKeys.length) state.accountKeys = me.accountKeys;
      if (Array.isArray(me.searchHistory)) { state.searchHistory = me.searchHistory; saveJson(k('searchHistory'), state.searchHistory); }
      if (Array.isArray(me.miniFavorites)) { state.miniFavorites = me.miniFavorites; saveJson(k('miniFavorites'), state.miniFavorites); }
      if (Array.isArray(me.recentPlayed)) { state.recentPlayed = me.recentPlayed; saveJson(k('recentPlayed'), state.recentPlayed); }
      if (Array.isArray(me.telegramDownloads)) { state.telegramDownloads = me.telegramDownloads; saveJson(k('tgDownloads'), state.telegramDownloads); }
      if (Array.isArray(me.playlists)) { state.playlists = me.playlists; saveJson(k('playlists'), state.playlists); }
      state.cloudEmail = me.linkedEmail || null;
      saveJson(k('cloudEmail'), state.cloudEmail);
      state.cloudFavorites = Array.isArray(me.cloudFavorites) ? me.cloudFavorites : [];
      state.cloudPlaylists = Array.isArray(me.cloudPlaylists) ? me.cloudPlaylists : [];
      if (me.stats30d) state.stats30d = me.stats30d;
      state.wrapped = me.wrapped || null;
      state.recapSeasonActive = Boolean(me.recapSeasonActive);
      refreshAllViews();
      connectSse();
    } catch {}
  }

  async function boot() {
    refreshAllViews();
    const pill = $('#tgConnPill');

    if (API_BASE) {
      try {
        const health = await apiFetch('/api/health', { timeoutMs: 4500 });
        if (health?.ok) {
          state.apiLive = true;
          if (health.apiUrl && /^https?:\/\//i.test(health.apiUrl) && !/^(127\.0\.0\.1|localhost)$/i.test(location.hostname || '')) {
            API_BASE = health.apiUrl.replace(/\/+$/, '');
            try { localStorage.setItem(API_STORAGE_KEY, API_BASE); } catch {}
          }
          pill.textContent = '● Live + Shazam';
          pill.classList.add('is-live');
          await loadServerProfile();
        }
      } catch {
        state.apiLive = false;
      }
    }

    if (!state.apiLive) {
      pill.textContent = '● Telegram Ready';
      pill.classList.remove('is-live');
    }

    // Refresh when returning to Mini App window (so new bot downloads show up immediately!)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.apiLive && INIT_DATA) void loadServerProfile();
    });

    // Handle deep-link URL params (?tab=library&view=downloads&highlight=... or ?tab=search&q=... or ?shazam=1)
    const initTab = qs.get('tab');
    const initView = qs.get('view');
    const initQ = qs.get('q');
    const initShazam = qs.get('shazam');
    if (initTab === 'library' || initTab === 'playlists') {
      switchTab('library');
      if (initView === 'downloads' || state.highlightTrackId) openLibCollection('downloads');
    } else if (initTab === 'profile') {
      switchTab('profile');
    }
    if (initQ) {
      switchTab('search');
      omniInput.value = initQ;
      void runOmniQuery(initQ);
    }
    if (initShazam === '1') {
      switchTab('search');
      openShazamSheet();
    }
  }

  void boot();
})();
