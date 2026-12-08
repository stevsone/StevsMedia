// Multilingual Bot Strings (RU / EN / ZH / DE / ES / FR) for @StevsMedia_bot
export const BOT_LANGUAGES = [
  { code: 'ru', flag: '🇷🇺', label: 'Русский' },
  { code: 'en', flag: '🇬🇧', label: 'English' },
  { code: 'zh', flag: '🇨🇳', label: '中文' },
  { code: 'de', flag: '🇩🇪', label: 'Deutsch' },
  { code: 'es', flag: '🇪🇸', label: 'Español' },
  { code: 'fr', flag: '🇫🇷', label: 'Français' },
];

const DICT = {
  ru: {
    startCaption:
      '<b>SM · STEVSMEDIA</b>\n' +
      '<i>Твоя личная музыкальная экосистема в Telegram.</i>\n\n' +
      '⚡ <b>Скачивание с любых площадок</b>\n' +
      'Кидай ссылку YouTube, YT Music, SoundCloud, Spotify, Apple Music, TikTok или Reels — чистый MP3 с обложкой придёт за секунды.\n\n' +
      '🎙 <b>Мгновенный Shazam</b>\n' +
      'Отправь голосовое, кружок или короткое видео прямо в чат — я узнаю трек и сразу отдам MP3.\n\n' +
      '🔎 <b>Быстрый поиск и своя медиатека</b>\n' +
      'Просто напиши название песни или артиста, собирай плейлисты и синхронизируй «Скачанное в Telegram» с MacBook, ПК, сайтом и iPhone.',
    btnOpenMiniApp: '🎧 Открыть StevsMedia Mini App',
    btnLibrary: '📁 Моя медиатека',
    btnShazam: '🎙 Поиск Shazam',
    btnLang: '🌐 Язык',
    btnSite: '🌐 Сайт StevsMedia',
    btnAddToPlaylist: '➕ В плейлист',
    btnFavAdd: '🤍 В любимые',
    btnFavSaved: '❤️ В любимых',
    favAddedToast: '❤️ Добавлено в «Любимые»!',
    favRemovedToast: '🤍 Убрано из «Любимых»',
    btnOpenMiniAppTrack: '🎧 Открыть Mini App',
    btnSearchOpen: '🎵 Открыть StevsMedia',
    searchResultsFor: (q) => `Результаты для <b>${q}</b>`,
    shazamPrompt:
      '🎙 <b>Поиск музыки (Shazam)</b>\n\nОтправь сюда голосовое сообщение, видеокружок, короткое видео или аудио-отрывок (5–15 сек) — я распознаю трек и сразу дам скачать MP3!\n\nИли запусти Shazam прямо в Mini App:',
    langTitle: '🌐 <b>Выбери язык StevsMedia Bot</b>\nЯзык применится и в боте, и в Mini App:',
    langSaved: (label) => `✅ Язык переключён: <b>${label}</b>`,
    connectSuccess: (email) =>
      `✅ <b>Telegram успешно подключён к StevsMedia!</b>\n\nАккаунт: <code>${email}</code>\nТеперь «Скачанное в Telegram», твои плейлисты и аватар синхронизируются автоматически с MacBook, ПК и сайтом.`,
    connectExpired:
      '⚠️ Ссылка подключения устарела или уже использована. Открой Настройки в StevsMedia и нажми «Подключить Telegram» ещё раз.',
  },
  en: {
    startCaption:
      '<b>SM · STEVSMEDIA</b>\n' +
      '<i>Your personal music ecosystem right inside Telegram.</i>\n\n' +
      '⚡ <b>Download from any platform</b>\n' +
      'Drop a link from YouTube, YT Music, SoundCloud, Spotify, Apple Music, TikTok or Reels — get studio-tagged MP3 with cover art in seconds.\n\n' +
      '🎙 <b>Instant Shazam</b>\n' +
      'Send a voice note, video note or short clip in chat — I will recognize the song and let you download it right away.\n\n' +
      '🔎 <b>Fast search & unified library</b>\n' +
      'Type any song or artist, build playlists, and sync "Telegram Downloads" seamlessly with macOS, Windows, Web & Mobile.',
    btnOpenMiniApp: '🎧 Open StevsMedia Mini App',
    btnLibrary: '📁 My Library',
    btnShazam: '🎙 Shazam Search',
    btnLang: '🌐 Language',
    btnSite: '🌐 StevsMedia Web',
    btnAddToPlaylist: '➕ Add to Playlist',
    btnFavAdd: '🤍 Favorite',
    btnFavSaved: '❤️ Favorited',
    favAddedToast: '❤️ Added to Favorites!',
    favRemovedToast: '🤍 Removed from Favorites',
    btnOpenMiniAppTrack: '🎧 Open Mini App',
    btnSearchOpen: '🎵 Open StevsMedia',
    searchResultsFor: (q) => `Results for <b>${q}</b>`,
    shazamPrompt:
      '🎙 <b>Music Recognition (Shazam)</b>\n\nSend a voice note, video circle, short video or audio clip (5–15s) right here — I will identify the track and send you the MP3!\n\nOr launch Shazam inside Mini App:',
    langTitle: '🌐 <b>Choose your StevsMedia Bot language</b>\nApplies to both Bot and Mini App:',
    langSaved: (label) => `✅ Language set to <b>${label}</b>`,
    connectSuccess: (email) =>
      `✅ <b>Telegram is now linked to StevsMedia!</b>\n\nAccount: <code>${email}</code>\nYour Telegram Downloads, playlists and avatar now sync automatically across Desktop & Web.`,
    connectExpired:
      '⚠️ This link has expired or was already used. Open Settings in StevsMedia and click "Connect Telegram" again.',
  },
  zh: {
    startCaption:
      '<b>SM · STEVSMEDIA</b>\n' +
      '<i>你在 Telegram 里的专属音乐生态。</i>\n\n' +
      '⚡ <b>全平台无损解析下载</b>\n' +
      '发送 YouTube、YT Music、SoundCloud、Spotify、Apple Music、TikTok 或 Reels 链接 — 秒级获取带封面与标签的 MP3。\n\n' +
      '🎙 <b>实时听歌识曲 (Shazam)</b>\n' +
      '直接发送语音、视频圆圈或短视频片段，立即识别歌曲并下载 MP3。\n\n' +
      '🔎 <b>极速搜索与跨端同步</b>\n' +
      '输入歌名或歌手即可搜索，歌单与「Telegram 下载」自动同步到 Mac、PC、网页端与手机。',
    btnOpenMiniApp: '🎧 打开 StevsMedia Mini App',
    btnLibrary: '📁 我的音乐库',
    btnShazam: '🎙 听歌识曲 Shazam',
    btnLang: '🌐 语言',
    btnSite: '🌐 StevsMedia 官网',
    btnAddToPlaylist: '➕ 加入歌单',
    btnFavAdd: '🤍 收藏',
    btnFavSaved: '❤️ 已收藏',
    favAddedToast: '❤️ 已添加到「我喜欢的音乐」！',
    favRemovedToast: '🤍 已取消收藏',
    btnOpenMiniAppTrack: '🎧 打开 Mini App',
    btnSearchOpen: '🎵 打开 StevsMedia',
    searchResultsFor: (q) => `搜索结果：<b>${q}</b>`,
    shazamPrompt:
      '🎙 <b>听歌识曲 (Shazam)</b>\n\n发送一段 5–15 秒的语音、视频圆圈或音频片段，我会立即识别歌曲并提供 MP3 下载！\n\n也可以直接在 Mini App 中打开 Shazam：',
    langTitle: '🌐 <b>选择 StevsMedia 语言</b>\n将同时应用于机器人和 Mini App：',
    langSaved: (label) => `✅ 语言已切换为 <b>${label}</b>`,
    connectSuccess: (email) =>
      `✅ <b>Telegram 已成功绑定 StevsMedia！</b>\n\n账号：<code>${email}</code>\n你的「Telegram 下载」、歌单和头像已自动同步。`,
    connectExpired: '⚠️ 绑定链接已过期。请在 StevsMedia 设置中重新点击「连接 Telegram」。',
  },
  de: {
    startCaption:
      '<b>SM · STEVSMEDIA</b>\n' +
      '<i>Dein persönliches Musik-Ökosystem direkt in Telegram.</i>\n\n' +
      '⚡ <b>Downloads von allen Plattformen</b>\n' +
      'Sende einen Link von YouTube, YT Music, SoundCloud, Spotify, Apple Music, TikTok oder Reels — sauberes MP3 mit Cover in Sekunden.\n\n' +
      '🎙 <b>Sofort-Shazam</b>\n' +
      'Sende eine Sprachnachricht, ein Video-Circle oder einen kurzen Clip — ich erkenne den Track sofort.\n\n' +
      '🔎 <b>Schnelle Suche & Sync</b>\n' +
      'Schreibe einfach Song oder Artist und synchronisiere „Telegram-Downloads“ mit Mac, PC, Web & Smartphone.',
    btnOpenMiniApp: '🎧 StevsMedia Mini App öffnen',
    btnLibrary: '📁 Meine Mediathek',
    btnShazam: '🎙 Shazam-Suche',
    btnLang: '🌐 Sprache',
    btnSite: '🌐 StevsMedia Web',
    btnAddToPlaylist: '➕ Zur Playlist',
    btnFavAdd: '🤍 Favorit',
    btnFavSaved: '❤️ Gemerkt',
    favAddedToast: '❤️ Zu Favoriten hinzugefügt!',
    favRemovedToast: '🤍 Aus Favoriten entfernt',
    btnOpenMiniAppTrack: '🎧 Mini App öffnen',
    btnSearchOpen: '🎵 StevsMedia öffnen',
    searchResultsFor: (q) => `Ergebnisse für <b>${q}</b>`,
    shazamPrompt:
      '🎙 <b>Musikerkennung (Shazam)</b>\n\nSende hier eine Sprachnachricht, Videonachricht oder einen kurzen Audio-Clip (5–15 Sek.) — ich erkenne den Song sofort!\n\nOder starte Shazam direkt in der Mini App:',
    langTitle: '🌐 <b>Sprache für StevsMedia wählen</b>\nGilt für Bot & Mini App:',
    langSaved: (label) => `✅ Sprache geändert: <b>${label}</b>`,
    connectSuccess: (email) =>
      `✅ <b>Telegram erfolgreich mit StevsMedia verbunden!</b>\n\nKonto: <code>${email}</code>\nDeine Telegram-Downloads, Playlists & dein Avatar werden automatisch synchronisiert.`,
    connectExpired:
      '⚠️ Dieser Verbindungslink ist abgelaufen. Klicke in den StevsMedia-Einstellungen erneut auf „Telegram verbinden“.',
  },
  es: {
    startCaption:
      '<b>SM · STEVSMEDIA</b>\n' +
      '<i>Tu ecosistema musical personal en Telegram.</i>\n\n' +
      '⚡ <b>Descarga desde cualquier plataforma</b>\n' +
      'Envía un enlace de YouTube, YT Music, SoundCloud, Spotify, Apple Music, TikTok o Reels — recibe MP3 limpio con portada al instante.\n\n' +
      '🎙 <b>Shazam instantáneo</b>\n' +
      'Envía una nota de voz o vídeo corto y reconoceré la canción en segundos.\n\n' +
      '🔎 <b>Búsqueda rápida y sincronización</b>\n' +
      'Escribe cualquier canción o artista y sincroniza tu biblioteca con Mac, PC, Web y móvil.',
    btnOpenMiniApp: '🎧 Abrir StevsMedia Mini App',
    btnLibrary: '📁 Mi Biblioteca',
    btnShazam: '🎙 Buscar con Shazam',
    btnLang: '🌐 Idioma',
    btnSite: '🌐 Web StevsMedia',
    btnAddToPlaylist: '➕ A playlist',
    btnFavAdd: '🤍 Favorito',
    btnFavSaved: '❤️ En favoritos',
    favAddedToast: '❤️ Añadido a Favoritos!',
    favRemovedToast: '🤍 Quitada de Favoritos',
    btnOpenMiniAppTrack: '🎧 Abrir Mini App',
    btnSearchOpen: '🎵 Abrir StevsMedia',
    searchResultsFor: (q) => `Resultados para <b>${q}</b>`,
    shazamPrompt:
      '🎙 <b>Reconocimiento musical (Shazam)</b>\n\nEnvía una nota de voz, círculo de vídeo o clip de audio (5–15s) y reconoceré el tema al instante.\n\nO abre Shazam en la Mini App:',
    langTitle: '🌐 <b>Elige el idioma de StevsMedia</b>\nSe aplica al bot y a la Mini App:',
    langSaved: (label) => `✅ Idioma actualizado: <b>${label}</b>`,
    connectSuccess: (email) =>
      `✅ <b>¡Telegram conectado a StevsMedia!</b>\n\nCuenta: <code>${email}</code>\nTus descargas, playlists y avatar ahora se sincronizan automáticamente.`,
    connectExpired:
      '⚠️ El enlace ha caducado. Vuelve a pulsar «Conectar Telegram» en Ajustes de StevsMedia.',
  },
  fr: {
    startCaption:
      '<b>SM · STEVSMEDIA</b>\n' +
      '<i>Votre écosystème musical personnel dans Telegram.</i>\n\n' +
      '⚡ <b>Téléchargement multi-plateformes</b>\n' +
      'Envoyez un lien YouTube, YT Music, SoundCloud, Spotify, Apple Music, TikTok ou Reels — recevez un MP3 propre avec pochette en quelques secondes.\n\n' +
      '🎙 <b>Shazam instantané</b>\n' +
      'Envoyez un message vocal ou une courte vidéo pour identifier le titre immédiatement.\n\n' +
      '🔎 <b>Recherche rapide et synchronisation</b>\n' +
      'Tapez un titre ou un artiste et synchronisez vos téléchargements avec Mac, PC, Web et mobile.',
    btnOpenMiniApp: '🎧 Ouvrir StevsMedia Mini App',
    btnLibrary: '📁 Ma Bibliothèque',
    btnShazam: '🎙 Recherche Shazam',
    btnLang: '🌐 Langue',
    btnSite: '🌐 Site StevsMedia',
    btnAddToPlaylist: '➕ Ajouter à la playlist',
    btnFavAdd: '🤍 Favori',
    btnFavSaved: '❤️ Aimé',
    favAddedToast: '❤️ Ajouté aux Favoris !',
    favRemovedToast: '🤍 Retiré des Favoris',
    btnOpenMiniAppTrack: '🎧 Ouvrir Mini App',
    btnSearchOpen: '🎵 Ouvrir StevsMedia',
    searchResultsFor: (q) => `Résultats pour <b>${q}</b>`,
    shazamPrompt:
      '🎙 <b>Reconnaissance musicale (Shazam)</b>\n\nEnvoyez un vocal, une note vidéo ou un extrait audio (5–15 s) pour identifier le morceau instantanément !\n\nOu lancez Shazam dans la Mini App :',
    langTitle: '🌐 <b>Choisissez la langue de StevsMedia</b>\nS’applique au bot et à la Mini App :',
    langSaved: (label) => `✅ Langue définie : <b>${label}</b>`,
    connectSuccess: (email) =>
      `✅ <b>Telegram est connecté à StevsMedia !</b>\n\nCompte : <code>${email}</code>\nVos téléchargements, playlists et avatar sont désormais synchronisés.`,
    connectExpired:
      '⚠️ Ce lien a expiré. Cliquez à nouveau sur « Connecter Telegram » dans les paramètres de StevsMedia.',
  },
};

export function normalizeBotLang(code) {
  const raw = String(code || '').toLowerCase().slice(0, 2);
  return DICT[raw] ? raw : 'ru';
}

export function getBotStrings(langCode = 'ru') {
  return DICT[normalizeBotLang(langCode)] || DICT.ru;
}
