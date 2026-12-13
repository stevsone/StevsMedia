/* ============================================================================
 * StevsMedia Multi-Language Engine (Spotify-Style World Languages Menu)
 * Shared across Website (Desktop + Mobile Web), macOS/Windows App & Mini App
 * ============================================================================ */
(function initStevsMediaI18n() {
  'use strict';

  const STORAGE_KEY = 'stevsmedia-lang-v1';

  // Full Spotify-style world language catalog (alphabetical by English name)
  const LANGUAGES = [
    { code: 'af', name: 'Afrikaans', native: 'Afrikaans' },
    { code: 'ar', name: 'Arabic', native: 'العربية' },
    { code: 'az', name: 'Azerbaijani', native: 'Azərbaycanca' },
    { code: 'eu', name: 'Basque', native: 'Euskara' },
    { code: 'be', name: 'Belarusian', native: 'Беларуская' },
    { code: 'bn', name: 'Bengali', native: 'বাংলা' },
    { code: 'bs', name: 'Bosnian', native: 'Bosanski' },
    { code: 'pt-br', name: 'Brazilian Portuguese', native: 'Português do Brasil' },
    { code: 'bg', name: 'Bulgarian', native: 'Български' },
    { code: 'fr-ca', name: 'Canadian French', native: 'Français canadien' },
    { code: 'ca', name: 'Catalan', native: 'Català' },
    { code: 'zh-hk', name: 'Chinese (Traditional) Hong Kong', native: '繁體中文（香港）' },
    { code: 'hr', name: 'Croatian', native: 'Hrvatski' },
    { code: 'cs', name: 'Czech', native: 'Čeština' },
    { code: 'da', name: 'Danish', native: 'Dansk' },
    { code: 'nl', name: 'Dutch', native: 'Nederlands' },
    { code: 'en', name: 'English', native: 'English' },
    { code: 'et', name: 'Estonian', native: 'Eesti' },
    { code: 'pt-pt', name: 'European Portuguese', native: 'Português' },
    { code: 'fil', name: 'Filipino', native: 'Filipino' },
    { code: 'fi', name: 'Finnish', native: 'Suomi' },
    { code: 'fr', name: 'French', native: 'Français' },
    { code: 'gl', name: 'Galician', native: 'Galego' },
    { code: 'de', name: 'German', native: 'Deutsch' },
    { code: 'el', name: 'Greek', native: 'Ελληνικά' },
    { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી' },
    { code: 'he', name: 'Hebrew', native: 'עברית' },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
    { code: 'hu', name: 'Hungarian', native: 'Magyar' },
    { code: 'is', name: 'Icelandic', native: 'Íslenska' },
    { code: 'id', name: 'Indonesian', native: 'Indonesia' },
    { code: 'it', name: 'Italian', native: 'Italiano' },
    { code: 'ja', name: 'Japanese', native: '日本語' },
    { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
    { code: 'kk', name: 'Kazakh', native: 'Қазақша' },
    { code: 'ko', name: 'Korean', native: '한국어' },
    { code: 'es-419', name: 'Latin American Spanish', native: 'Español de Latinoamérica' },
    { code: 'lv', name: 'Latvian', native: 'Latviešu' },
    { code: 'lt', name: 'Lithuanian', native: 'Lietuvių' },
    { code: 'mk', name: 'Macedonian', native: 'Македонски' },
    { code: 'ms', name: 'Malay', native: 'Melayu' },
    { code: 'ml', name: 'Malayalam', native: 'മലയാളം' },
    { code: 'mr', name: 'Marathi', native: 'मराठी' },
    { code: 'ne', name: 'Nepali', native: 'नेपाली' },
    { code: 'nb', name: 'Norwegian', native: 'Norsk' },
    { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ' },
    { code: 'fa', name: 'Persian', native: 'فارسی' },
    { code: 'pl', name: 'Polish', native: 'Polski' },
    { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
    { code: 'ro', name: 'Romanian', native: 'Română' },
    { code: 'ru', name: 'Russian', native: 'Русский' },
    { code: 'sr', name: 'Serbian', native: 'Srpski' },
    { code: 'zh-cn', name: 'Simplified Chinese', native: '简体中文' },
    { code: 'sk', name: 'Slovak', native: 'Slovenčina' },
    { code: 'sl', name: 'Slovenian', native: 'Slovenski' },
    { code: 'es', name: 'Spanish', native: 'Español' },
    { code: 'sw', name: 'Swahili', native: 'Kiswahili' },
    { code: 'sv', name: 'Swedish', native: 'Svenska' },
    { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
    { code: 'te', name: 'Telugu', native: 'తెలుగు' },
    { code: 'th', name: 'Thai', native: 'ภาษาไทย' },
    { code: 'zh-tw', name: 'Traditional Chinese', native: '中文' },
    { code: 'tr', name: 'Turkish', native: 'Türkçe' },
    { code: 'uk', name: 'Ukrainian', native: 'Українська' },
    { code: 'ur', name: 'Urdu', native: 'اردو' },
    { code: 'uz', name: 'Uzbek', native: 'Oʻzbekcha' },
    { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt' },
    { code: 'zu', name: 'Zulu', native: 'isiZulu' }
  ];

  const VALID_CODES = new Set(LANGUAGES.map((l) => l.code));
  const LEGACY_MAP = { pt: 'pt-br', zh: 'zh-cn', no: 'nb', tl: 'fil' };
  const DICT_ALIAS = {
    'pt-br': 'pt',
    'pt-pt': 'pt',
    'es-419': 'es',
    'fr-ca': 'fr',
    'zh-cn': 'zh',
    'zh-hk': 'zh',
    'zh-tw': 'zh',
    be: 'ru',
    kk: 'ru',
    uz: 'en',
    az: 'tr',
  };

  // Canonical RU string -> [en, uk, de, fr, es, pt, it, pl, tr, ja, ko, zh]
  const LANG_ORDER = ['en', 'uk', 'de', 'fr', 'es', 'pt', 'it', 'pl', 'tr', 'ja', 'ko', 'zh'];

  const PHRASES = {
    // Topbar & Navigation
    'Главная': ['Home', 'Головна', 'Start', 'Accueil', 'Inicio', 'Início', 'Home', 'Start', 'Ana Sayfa', 'ホーム', '홈', '主页'],
    'Поиск': ['Search', 'Пошук', 'Suche', 'Rechercher', 'Buscar', 'Buscar', 'Cerca', 'Szukaj', 'Ara', '検索', '검색', '搜索'],
    'Обзор': ['Browse', 'Огляд', 'Entdecken', 'Parcourir', 'Explorar', 'Explorar', 'Esplora', 'Przeglądaj', 'Gözat', '見つける', '둘러보기', '浏览'],
    'Медиатека': ['Library', 'Медіатека', 'Bibliothek', 'Bibliothèque', 'Biblioteca', 'Biblioteca', 'Libreria', 'Biblioteka', 'Kitaplık', 'ライブラリ', '라이브러리', '音乐库'],
    'Моя медиатека': ['Your Library', 'Моя медіатека', 'Deine Bibliothek', 'Bibliothèque', 'Tu biblioteca', 'Sua Biblioteca', 'La tua libreria', 'Biblioteka', 'Kitaplığın', 'マイライブラリ', '내 라이브러리', '我的音乐库'],
    'Что хочешь включить?': ['What do you want to play?', 'Що хочеш увімкнути?', 'Was möchtest du hören?', 'Que souhaitez-vous écouter ?', '¿Qué quieres reproducir?', 'O que você quer ouvir?', 'Cosa vuoi ascoltare?', 'Czego chcesz posłuchać?', 'Ne çalmak istiyorsun?', '何を聴きたいですか？', '무엇을 재생할까요?', '想听点什么？'],
    'Скачать приложение': ['Install App', 'Завантажити додаток', 'App installieren', "Installer l'app", 'Instalar app', 'Instalar app', 'Installa app', 'Zainstaluj', 'Uygulamayı indir', 'アプリを入手', '앱 설치', '安装应用'],
    'Зарегистрироваться': ['Sign up', 'Реєстрація', 'Registrieren', "S'inscrire", 'Registrarse', 'Inscrever-se', 'Iscriviti', 'Zarejestruj się', 'Kaydol', '登録する', '가입하기', '注册'],
    'Регистрация': ['Sign up', 'Реєстрація', 'Registrieren', "S'inscrire", 'Registrarse', 'Inscrever-se', 'Iscriviti', 'Rejestracja', 'Kaydol', '新規登録', '회원가입', '注册'],
    'Войти': ['Log in', 'Увійти', 'Anmelden', 'Se connecter', 'Iniciar sesión', 'Entrar', 'Accedi', 'Zaloguj się', 'Oturum aç', 'ログイン', '로그인', '登录'],
    'Войти через Google': ['Continue with Google', 'Увійти через Google', 'Mit Google anmelden', 'Continuer avec Google', 'Continuar con Google', 'Entrar com Google', 'Accedi con Google', 'Zaloguj przez Google', 'Google ile devam et', 'Googleでログイン', 'Google로 로그인', '使用 Google 继续'],
    'Назад': ['Back', 'Назад', 'Zurück', 'Retour', 'Atrás', 'Voltar', 'Indietro', 'Wstecz', 'Geri', '戻る', '뒤로', '返回'],
    'Вперёд': ['Forward', 'Вперед', 'Vorwärts', 'Suivant', 'Adelante', 'Avançar', 'Avanti', 'Dalej', 'İleri', '進む', '앞으로', '前进'],

    // Sidebar & Guest Cards
    'Создать': ['Create', 'Створити', 'Erstellen', 'Créer', 'Crear', 'Criar', 'Crea', 'Utwórz', 'Oluştur', '作成', '만들기', '创建'],
    'Плейлисты': ['Playlists', 'Плейлисти', 'Playlists', 'Playlists', 'Playlists', 'Playlists', 'Playlist', 'Playlisty', 'Çalma listeleri', 'プレイリスト', '플레이리스트', '歌单'],
    'Исполнители': ['Artists', 'Виконавці', 'Künstler', 'Artistes', 'Artistas', 'Artistas', 'Artisti', 'Wykonawcy', 'Sanatçılar', 'アーティスト', '아티스트', '艺人'],
    'Искать в медиатеке': ['Search in Your Library', 'Шукати в медіатеці', 'In Bibliothek suchen', 'Rechercher dans la bibliothèque', 'Buscar en tu biblioteca', 'Buscar na biblioteca', 'Cerca nella libreria', 'Szukaj w bibliotece', 'Kitaplıkta ara', 'ライブラリ内を検索', '라이브러리 검색', '在音乐库中搜索'],
    'Недавние': ['Recents', 'Нещодавні', 'Zuletzt', 'Récents', 'Recientes', 'Recentes', 'Recenti', 'Ostatnie', 'Son çalınanlar', '最近', '최근', '最近'],
    'Создай свой первый плейлист': ['Create your first playlist', 'Створи свій перший плейлист', 'Erstelle deine erste Playlist', 'Créez votre première playlist', 'Crea tu primera playlist', 'Crie sua primeira playlist', 'Crea la tua prima playlist', 'Utwórz swoją pierwszą playlistę', 'İlk çalma listeni oluştur', '最初のプレイリストを作成', '첫 플레이리스트 만들기', '创建你的第一个歌单'],
    'Это совсем не сложно! Мы поможем.': ["It's easy, we'll help you.", 'Це зовсім не складно! Ми допоможемо.', 'Ganz einfach, wir helfen dir.', 'C’est simple, nous vous aidons.', 'Es fácil, te ayudaremos.', 'É fácil, nós ajudamos.', 'È facile, ti aiutiamo noi.', 'To proste, pomożemy Ci.', 'Çok kolay, sana yardımcı olacağız.', '簡単です。お手伝いします。', '간단해요. 도와드릴게요.', '很简单，我们来帮你。'],
    'Создать плейлист': ['Create playlist', 'Створити плейлист', 'Playlist erstellen', 'Créer une playlist', 'Crear playlist', 'Criar playlist', 'Crea playlist', 'Utwórz playlistę', 'Çalma listesi oluştur', 'プレイリストを作成', '플레이리스트 만들기', '创建歌单'],
    'Подпишись на любимых исполнителей': ['Follow your favorite artists', 'Підпишись на улюблених виконавців', 'Folge deinen Lieblingskünstlern', 'Suivez vos artistes préférés', 'Sigue a tus artistas favoritos', 'Siga seus artistas favoritos', 'Segui i tuoi artisti preferiti', 'Obserwuj ulubionych artystów', 'Favori sanatçılarını takip et', 'お気に入りアーティストをフォロー', '좋아하는 아티스트 팔로우', '关注你喜欢的艺人'],
    'Будешь получать «Радар новинок» и свежие релизы.': ["We'll keep you updated on new releases and Radar.", 'Отримуватимеш «Радар новинок» та свіжі релізи.', 'Erhalte den Release Radar und neue Releases.', 'Recevez le Radar des sorties et nouveautés.', 'Recibe Novedades y los nuevos lanzamientos.', 'Receba Novidades e lançamentos recentes.', 'Ricevi Release Radar e nuove uscite.', 'Otrzymuj Radar Premier i nowe wydania.', 'Yeni çıkanları ve Radarı yakala.', '最新リリースやレーダーをお届けします。', '신곡 레이더와 새 앨범 소식을 받아보세요.', '获取新歌雷达和最新发布动态。'],
    'Обзор исполнителей': ['Browse artists', 'Огляд виконавців', 'Künstler entdecken', 'Explorer les artistes', 'Explorar artistas', 'Explorar artistas', 'Esplora artisti', 'Przeglądaj artystów', 'Sanatçılara göz at', 'アーティストを見る', '아티스트 둘러보기', '浏览艺人'],
    'Конфиденциальность': ['Privacy', 'Конфіденційність', 'Datenschutz', 'Confidentialité', 'Privacidad', 'Privacidade', 'Privacy', 'Prywatność', 'Gizlilik', 'プライバシー', '개인정보', '隐私'],
    'Защита Shield': ['Shield Security', 'Захист Shield', 'Shield-Schutz', 'Sécurité Shield', 'Protección Shield', 'Segurança Shield', 'Protezione Shield', 'Ochrona Shield', 'Shield Koruması', 'Shield保護', 'Shield 보안', 'Shield 安全保护'],
    'О StevsMedia': ['About StevsMedia', 'Про StevsMedia', 'Über StevsMedia', 'À propos', 'Acerca de', 'Sobre', 'Info', 'O StevsMedia', 'Hakkında', 'StevsMediaについて', 'StevsMedia 정보', '关于 StevsMedia'],

    // Home Page & Discovery
    'Все': ['All', 'Усі', 'Alle', 'Tout', 'Todo', 'Tudo', 'Tutti', 'Wszystko', 'Tümü', 'すべて', '전체', '全部'],
    'Итоги года': ['Wrapped', 'Підсумки року', 'Jahresrückblick', 'Rétrospective', 'Resumen', 'Retrospectiva', 'Wrapped', 'Podsumowanie', 'Yıl Özeti', 'まとめ', '연말 결산', '年度总结'],
    'Музыка': ['Music', 'Музика', 'Musik', 'Musique', 'Música', 'Música', 'Musica', 'Muzyka', 'Müzik', 'ミュージック', '음악', '音乐'],
    'Радар новинок': ['Release Radar', 'Радар новинок', 'Release Radar', 'Radar des sorties', 'Radar de novedades', 'Radar de novidades', 'Release Radar', 'Radar Premier', 'Yeni Çıkanlar', 'リリースレーダー', '신곡 레이더', '新歌雷达'],
    'Открытия недели': ['Discover Weekly', 'Відкриття тижня', 'Mix der Woche', 'Découvertes', 'Descubrimiento', 'Descobertas', 'Discover Weekly', 'Odkrycia tygodnia', 'Haftalık Keşif', '今週のディスカバー', '금주의 발견', '每周发现'],
    'Ночной драйв': ['Night Drive', 'Нічний драйв', 'Night Drive', 'Night Drive', 'Night Drive', 'Night Drive', 'Night Drive', 'Nocna jazda', 'Gece Sürüşü', 'ナイトドライブ', '나이트 드라이브', '夜行驾驶'],
    'Классика 2014–2018': ['Classics 2014–2018', 'Класика 2014–2018', 'Klassiker 2014–2018', 'Classiques 2014–2018', 'Clásicos 2014–2018', 'Clássicos 2014–2018', 'Classici 2014–2018', 'Klasyka 2014–2018', 'Klasikler 2014–2018', 'クラシック 2014–2018', '클래식 2014–2018', '经典 2014–2018'],
    'Коллаборации': ['Collaborations', 'Колаборації', 'Kollaborationen', 'Collaborations', 'Colaboraciones', 'Colaborações', 'Collaborazioni', 'Współprace', 'İşbirlikleri', 'コラボ', '콜라보', '合作曲目'],
    'Только для тебя': ['Made for you', 'Тільки для тебе', 'Für dich erstellt', 'Conçu pour vous', 'Hecho para ti', 'Feito para você', 'Creato per te', 'Przygotowane dla Ciebie', 'Senin için derlendi', 'あなたへのおすすめ', '맞춤 추천', '为你推荐'],
    'Рекомендуемые станции': ['Recommended stations', 'Рекомендовані станції', 'Empfohlene Sender', 'Stations recommandées', 'Emisoras recomendadas', 'Estações recomendadas', 'Stazioni consigliate', 'Polecane stacje', 'Önerilen istasyonlar', 'おすすめステーション', '추천 스테이션', '推荐电台'],
    'Популярные треки': ['Trending songs', 'Популярні треки', 'Angesagte Songs', 'Titres du moment', 'Canciones populares', 'Músicas em alta', 'Brani di tendenza', 'Popularne utwory', 'Trend şarkılar', '人気の曲', '인기 트랙', '热门歌曲'],
    'Показать все': ['Show all', 'Показати все', 'Alle anzeigen', 'Tout afficher', 'Mostrar todo', 'Mostrar tudo', 'Mostra tutto', 'Pokaż wszystko', 'Tümünü göster', 'すべて表示', '모두 보기', '显示全部'],
    'Любимые треки': ['Liked Songs', 'Улюблені треки', 'Lieblingssongs', 'Titres likés', 'Canciones que te gustan', 'Músicas curtidas', 'Brani che ti piacciono', 'Polubione utwory', 'Beğenilen Şarkılar', 'お気に入りの曲', '좋아요 표시한 곡', '我喜欢的音乐'],
    'Плейлист Telegram': ['Telegram Playlist', 'Плейлист Telegram', 'Telegram-Playlist', 'Playlist Telegram', 'Playlist de Telegram', 'Playlist do Telegram', 'Playlist Telegram', 'Playlista Telegram', 'Telegram Çalma Listesi', 'Telegramプレイリスト', 'Telegram 플레이리스트', 'Telegram 歌单'],
    'Скачанное в Telegram': ['Telegram Playlist', 'Плейлист Telegram', 'Telegram-Playlist', 'Playlist Telegram', 'Playlist de Telegram', 'Playlist do Telegram', 'Playlist Telegram', 'Playlista Telegram', 'Telegram Çalma Listesi', 'Telegramプレイリスト', 'Telegram 플레이리스트', 'Telegram 歌单'],
    'Недавно прослушано': ['Recently played', 'Нещодавно прослухане', 'Zuletzt gehört', 'Écoutés récemment', 'Escuchado recientemente', 'Tocados recentemente', 'Ascoltati di recente', 'Ostatnio odtwarzane', 'Son dinlenenler', '最近再生した項目', '최근 재생한 항목', '最近播放'],
    'Продолжить': ['Continue', 'Продовжити', 'Weiter', 'Continuer', 'Continuar', 'Continuar', 'Continua', 'Kontynuuj', 'Devam et', '続行', '계속', '继续'],
    'Вход без пароля': ['Passwordless sign in', 'Вхід без пароля', 'Anmeldung ohne Passwort', 'Connexion sans mot de passe', 'Inicio sin contraseña', 'Entrar sem senha', 'Accesso senza password', 'Logowanie bez hasła', 'Şifresiz giriş', 'パスワードなしでログイン', '비밀번호 없이 로그인', '无密码登录'],
    'Введите 6-значный код': ['Enter 6-digit code', 'Введіть 6-значний код', '6-stelligen Code eingeben', 'Saisissez le code à 6 chiffres', 'Introduce el código de 6 dígitos', 'Digite o código de 6 dígitos', 'Inserisci il codice a 6 cifre', 'Wpisz 6-cyfrowy kod', '6 haneli kodu girin', '6桁のコードを入力', '6자리 코드 입력', '输入 6 位验证码'],
    'Без пароля — отправим 6-значный код на почту': ['No password needed — we’ll email a 6-digit code', 'Без пароля — надішлемо 6-значний код на пошту', 'Ohne Passwort — wir senden einen 6-stelligen Code', 'Sans mot de passe — code à 6 chiffres par e-mail', 'Sin contraseña — enviaremos un código de 6 dígitos', 'Sem senha — enviaremos um código de 6 dígitos', 'Senza password — invieremo un codice a 6 cifre', 'Bez hasła — wyślemy 6-cyfrowy kod na e-mail', 'Şifresiz — e-postana 6 haneli kod göndeririz', 'パスワード不要 — 6桁のコードをメール送信します', '비밀번호 없이 6자리 코드를 이메일로 보냅니다', '无需密码 — 我们将发送 6 位验证码至您的邮箱'],
    'Войти по коду на почту': ['Sign in with email code', 'Увійти за кодом на пошту', 'Mit E-Mail-Code anmelden', 'Se connecter par code e-mail', 'Iniciar sesión con código', 'Entrar com código por e-mail', 'Accedi con codice e-mail', 'Zaloguj kodem e-mail', 'E-posta kodu ile giriş yap', 'メールコードでログイン', '이메일 코드로 로그인', '使用邮箱验证码登录'],
    'Итоги Нового года': ['New Year Wrapped', 'Підсумки Нового року', 'Neujahrs-Rückblick', 'Bilan du Nouvel An', 'Resumen de Año Nuevo', 'Resumo de Ano Novo', 'Riepilogo di Capodanno', 'Podsumowanie Roku', 'Yeni Yıl Özeti', '新年まとめ', '새해 결산', '新年总结'],
    'Смотреть итоги': ['View recap', 'Дивитись підсумки', 'Rückblick ansehen', 'Voir le bilan', 'Ver resumen', 'Ver resumo', 'Guarda il riepilogo', 'Zobacz podsumowanie', 'Özeti gör', 'まとめを見る', '결산 보기', '查看总结'],

    // Now Playing & Player
    'Сейчас играет': ['Now Playing', 'Зараз грає', 'Aktueller Titel', 'Lecture en cours', 'Reproduciendo', 'Tocando agora', 'In riproduzione', 'Teraz odtwarzane', 'Şimdi çalıyor', '再生中', '지금 재생 중', '正在播放'],
    'Выбери трек': ['Choose a track', 'Вибери трек', 'Wähle einen Titel', 'Choisissez un titre', 'Elige una canción', 'Escolha uma faixa', 'Scegli un brano', 'Wybierz utwór', 'Bir parça seç', '曲を選択', '트랙 선택', '选择曲目'],
    'Здесь появятся обложка, артист и похожие треки.': ['Cover art, artist info, and similar tracks will appear here.', 'Тут з’являться обкладинка, артист та схожі треки.', 'Cover, Künstler und ähnliche Titel erscheinen hier.', 'La pochette, l’artiste et des titres similaires s’afficheront ici.', 'Aquí aparecerán la portada, el artista y temas similares.', 'Capa, artista e faixas semelhantes aparecerão aqui.', 'Qui appariranno copertina, artista e brani simili.', 'Tutaj pojawią się okładka, artysta i podobne utwory.', 'Kapak, sanatçı ve benzer parçalar burada görünecek.', 'ジャケット、アーティスト、関連曲がここに表示されます。', '앨범 아트, 아티스트 및 비슷한 트랙이 여기에 표시됩니다.', '封面、艺人和相似曲目将显示在这里。'],
    'Слушать здесь': ['Listen here', 'Слухати тут', 'Hier hören', 'Écouter ici', 'Escuchar aquí', 'Ouvir aqui', 'Ascolta qui', 'Słuchaj tutaj', 'Burada dinle', 'ここで聴く', '여기서 듣기', '在此播放'],
    'Воспроизведение на другом устройстве': ['Playing on another device', 'Відтворення на іншому пристрої', 'Wiedergabe auf anderem Gerät', 'Lecture sur un autre appareil', 'Reproduciendo en otro dispositivo', 'Tocando em outro dispositivo', 'In riproduzione su un altro dispositivo', 'Odtwarzanie na innym urządzeniu', 'Başka cihazda çalıyor', '別のデバイスで再生中', '다른 기기에서 재생 중', '正在其他设备播放'],

    // Profile Menu & Settings
    'Аккаунт': ['Account', 'Акаунт', 'Konto', 'Compte', 'Cuenta', 'Conta', 'Account', 'Konto', 'Hesap', 'アカウント', '계정', '账户'],
    'Профиль': ['Profile', 'Профіль', 'Profil', 'Profil', 'Perfil', 'Perfil', 'Profilo', 'Profil', 'Profil', 'プロフィール', '프로필', '个人资料'],
    'Приватный режим': ['Private session', 'Приватний режим', 'Private Sitzung', 'Session privée', 'Sesión privada', 'Sessão particular', 'Sessione privata', 'Sesja prywatna', 'Gizli oturum', 'プライベートセッション', '비공개 세션', '私密收听'],
    'Настройки': ['Settings', 'Налаштування', 'Einstellungen', 'Paramètres', 'Configuración', 'Configurações', 'Impostazioni', 'Ustawienia', 'Ayarlar', '設定', '설정', '设置'],
    'Обновления': ['What’s New', 'Оновлення', 'Neuigkeiten', 'Nouveautés', 'Novedades', 'Novidades', 'Novità', 'Co nowego', 'Yenilikler', '最新情報', '업데이트', '最新动态'],
    'Выйти': ['Log out', 'Вийти', 'Abmelden', 'Déconnexion', 'Cerrar sesión', 'Sair', 'Esci', 'Wyloguj', 'Çıkış yap', 'ログアウト', '로그아웃', '退出登录'],
    'Вкл': ['On', 'Увімк', 'Ein', 'Activé', 'Sí', 'Ligado', 'Attivo', 'Wł', 'Açık', 'オン', '켜짐', '开'],
    'Выкл': ['Off', 'Вимк', 'Aus', 'Désactivé', 'No', 'Desligado', 'Spento', 'Wył', 'Kapalı', 'オフ', '꺼짐', '关'],
    'STEVSMEDIA · СТУДИЯ НАСТРОЕК': ['STEVSMEDIA · SETTINGS STUDIO', 'STEVSMEDIA · СТУДІЯ НАЛАШТУВАНЬ', 'STEVSMEDIA · EINSTELLUNGEN', 'STEVSMEDIA · PARAMÈTRES', 'STEVSMEDIA · CONFIGURACIÓN', 'STEVSMEDIA · CONFIGURAÇÕES', 'STEVSMEDIA · IMPOSTAZIONI', 'STEVSMEDIA · USTAWIENIA', 'STEVSMEDIA · AYARLAR', 'STEVSMEDIA · 設定スタジオ', 'STEVSMEDIA · 설정 스튜디오', 'STEVSMEDIA · 设置中心'],
    'Поиск по настройкам…': ['Search settings…', 'Пошук у налаштуваннях…', 'Einstellungen durchsuchen…', 'Rechercher dans les paramètres…', 'Buscar en configuración…', 'Buscar configurações…', 'Cerca impostazioni…', 'Szukaj w ustawieniach…', 'Ayarlarda ara…', '設定を検索…', '설정 검색…', '搜索设置…'],
    'Язык': ['Language', 'Мова', 'Sprache', 'Langue', 'Idioma', 'Idioma', 'Lingua', 'Język', 'Dil', '言語', '언어', '语言'],
    'Язык интерфейса': ['Language', 'Мова інтерфейсу', 'Sprache', 'Langue', 'Idioma', 'Idioma', 'Lingua', 'Język', 'Dil', '言語', '언어', '界面语言'],
    'Выбери язык приложения': ['Choose language', 'Вибери мову додатку', 'Sprache wählen', 'Choisir la langue', 'Elige un idioma', 'Escolha o idioma', 'Scegli la lingua', 'Wybierz język', 'Dil seçin', '言語を選択', '언어 선택', '选择语言'],
    'Выбери язык приложения — интерфейс обновится мгновенно': ['Choose your language — updates immediately across the app', 'Вибери мову додатку — інтерфейс оновиться миттєво', 'Wähle deine Sprache — gilt sofort überall', 'Choisissez votre langue — mise à jour immédiate', 'Elige tu idioma — se aplica al instante', 'Escolha o idioma — atualizado imediatamente', 'Scegli la lingua — aggiornamento immediato', 'Wybierz język — interfejs odświeży się od razu', 'Dilini seç — arayüz anında güncellenir', '言語を選択するとすぐに反映されます', '언어를 선택하면 즉시 적용됩니다', '选择语言 — 界面将立即更新'],
    'Поиск языка…': ['Filter languages…', 'Пошук мови…', 'Sprache suchen…', 'Rechercher une langue…', 'Buscar idioma…', 'Pesquisar idioma…', 'Cerca lingua…', 'Szukaj języka…', 'Dil ara…', '言語を検索…', '언어 검색…', '搜索语言…'],
    'Аккаунт и подключение': ['Account & Connection', 'Акаунт і підключення', 'Konto & Verbindung', 'Compte et connexion', 'Cuenta y conexión', 'Conta e conexão', 'Account e connessione', 'Konto i połączenie', 'Hesap ve Bağlantı', 'アカウントと接続', '계정 및 연결', '账户与连接'],
    'Подключение': ['Connection', 'Підключення', 'Verbindung', 'Connexion', 'Conexión', 'Conexão', 'Connessione', 'Połączenie', 'Bağlantı', '接続', '연결', '连接'],
    'Подключить': ['Connect', 'Підключити', 'Verbinden', 'Connecter', 'Conectar', 'Conectar', 'Connetti', 'Połącz', 'Bağlan', '接続', '연결', '连接'],
    'Подключено': ['Connected', 'Підключено', 'Verbunden', 'Connecté', 'Conectado', 'Conectado', 'Connesso', 'Połączono', 'Bağlandı', '接続済み', '연결됨', '已连接'],
    'Не подключено': ['Not connected', 'Не підключено', 'Nicht verbunden', 'Non connecté', 'Sin conectar', 'Não conectado', 'Non connesso', 'Niepołączono', 'Bağlı değil', '未接続', '연결되지 않음', '未连接'],
    'Отключить': ['Disconnect', 'Відключити', 'Trennen', 'Déconnecter', 'Desconectar', 'Desconectar', 'Disconnetti', 'Rozłącz', 'Bağlantıyı kes', '切断', '연결 해제', '断开连接'],
    'Экосистема StevsMedia': ['StevsMedia Ecosystem', 'Екосистема StevsMedia', 'StevsMedia-Ökosystem', 'Écosystème StevsMedia', 'Ecosistema StevsMedia', 'Ecossistema StevsMedia', 'Ecosistema StevsMedia', 'Ekosystem StevsMedia', 'StevsMedia Ekosistemi', 'StevsMediaエコシステム', 'StevsMedia 에코시스템', 'StevsMedia 生态'],
    'Внешний вид и тема': ['Appearance & Theme', 'Зовнішній вигляд і тема', 'Design & Thema', 'Apparence et thème', 'Apariencia y tema', 'Aparência e tema', 'Aspetto e tema', 'Wygląd i motyw', 'Görünüm ve Tema', '外観とテーマ', '화면 및 테마', '外观与主题'],
    '3 режима интерфейса, акцентный цвет и матовое стекло': ['3 themes, accent colors, and frosted glass', '3 режими інтерфейсу, акцентний колір і матове скло', '3 Themen, Akzentfarben und Milchglas', '3 thèmes, couleurs et verre dépoli', '3 temas, color de acento y vidrio esmerilado', '3 temas, cor de destaque e vidro fosco', '3 temi, colore accento e vetro satinato', '3 motywy, kolor akcentu i matowe szkło', '3 tema, vurgu rengi ve buzlu cam', '3つのテーマ、アクセントカラー、すりガラス', '3가지 테마, 강조 색상 및 프로스트 글래스', '3 种主题、强调色与磨砂玻璃'],
    'Масштаб интерфейса': ['Display & Scale', 'Масштаб інтерфейсу', 'Anzeige & Skalierung', 'Affichage et échelle', 'Escala y pantalla', 'Escala e exibição', 'Scala e visualizzazione', 'Skala interfejsu', 'Ölçek ve Görünüm', '表示とスケール', '화면 크기', '界面缩放'],
    'Звук и воспроизведение': ['Audio & Playback', 'Звук і відтворення', 'Audio & Wiedergabe', 'Audio et lecture', 'Audio y reproducción', 'Áudio e reprodução', 'Audio e riproduzione', 'Dźwięk i odtwarzanie', 'Ses ve Oynatma', 'オーディオと再生', '오디오 및 재생', '音频与播放'],
    'Эквалайзер': ['Equalizer', 'Еквалайзер', 'Equalizer', 'Égaliseur', 'Ecualizador', 'Equalizador', 'Equalizzatore', 'Korektor (EQ)', 'Ekolayzer', 'イコライザー', '이퀄라이저', '均衡器'],
    'Приватность, профиль и активность': ['Privacy, Profile & Activity', 'Приватність, профіль і активність', 'Datenschutz & Aktivität', 'Confidentialité et activité', 'Privacidad y actividad', 'Privacidade e atividade', 'Privacy e attività', 'Prywatność i aktywność', 'Gizlilik ve Etkinlik', 'プライバシーとアクティビティ', '개인정보 및 활동', '隐私与活动'],
    'Хранилище и обновления': ['Storage & Updates', 'Сховище та оновлення', 'Speicher & Updates', 'Stockage et mises à jour', 'Almacenamiento y actualizaciones', 'Armazenamento e atualizações', 'Archiviazione e aggiornamenti', 'Pamięć i aktualizacje', 'Depolama ve Güncellemeler', 'ストレージとアップデート', '저장 공간 및 업데이트', '存储与更新'],
    'Синхронизировать': ['Sync', 'Синхронізувати', 'Synchronisieren', 'Synchroniser', 'Sincronizar', 'Sincronizar', 'Sincronizza', 'Synchronizuj', 'Senkronize et', '同期', '동기화', '同步'],
    'Экстренный выход со всех устройств': ['Emergency sign-out everywhere', 'Екстрений вихід з усіх пристроїв', 'Notfall-Abmeldung überall', 'Déconnexion d’urgence partout', 'Cierre de emergencia global', 'Saída de emergência global', 'Disconnessione di emergenza ovunque', 'Awaryjne wylogowanie wszędzie', 'Tüm cihazlardan acil çıkış', '全デバイス緊急ログアウト', '모든 기기 긴급 로그아웃', '所有设备紧急退出'],
    'Проверить обновления': ['Check for updates', 'Перевірити оновлення', 'Nach Updates suchen', 'Vérifier les mises à jour', 'Buscar actualizaciones', 'Verificar atualizações', 'Verifica aggiornamenti', 'Sprawdź aktualizacje', 'Güncellemeleri kontrol et', 'アップデート確認', '업데이트 확인', '检查更新'],
    'Очистить кеш': ['Clear cache', 'Очистити кеш', 'Cache leeren', 'Vider le cache', 'Limpiar caché', 'Limpar cache', 'Svuota cache', 'Wyczyść pamięć', 'Önbelleği temizle', 'キャッシュを削除', '캐시 지우기', '清除缓存'],
    'Контент для взрослых (Explicit)': ['Explicit content', 'Контент для дорослих (Explicit)', 'Explicit-Inhalte', 'Contenu explicite', 'Contenido explícito', 'Conteúdo explícito', 'Contenuto esplicito', 'Treści nieprzyzwoite', 'Sansürsüz içerik', '露骨な表現 (Explicit)', '성인용 콘텐츠', '露骨内容'],
    'Разрешить контент для взрослых (E)': ['Allow explicit content', 'Дозволити контент для дорослих (E)', 'Explicit-Inhalte zulassen', 'Autoriser les contenus explicites', 'Permitir contenido explícito', 'Permitir conteúdo explícito', 'Consenti contenuti espliciti', 'Zezwalaj na treści (E)', 'Sansürsüz içeriğe izin ver', '露骨なコンテンツを許可', '성인용 콘텐츠 허용', '允许露骨内容'],
    'Музыка нон-стоп': ['Autoplay', 'Музика нон-стоп', 'Autoplay', 'Lecture en continu', 'Reproducción automática', 'Reprodução automática', 'Autoplay', 'Autoodtwarzanie', 'Otomatik oynat', '自動再生', '자동 재생', '自动播放'],
    'Качество звука': ['Audio quality', 'Якість звуку', 'Audioqualität', 'Qualité sonore', 'Calidad de audio', 'Qualidade de áudio', 'Qualità audio', 'Jakość dźwięku', 'Ses kalitesi', '音質', '오디오 음질', '音质'],

    // Friends / Listening Activity
    'Активность друзей': ['Friend Activity', 'Активність друзів', 'Freunde-Aktivität', 'Activité des amis', 'Actividad de amigos', 'Atividade de amigos', 'Attività degli amici', 'Aktywność znajomych', 'Arkadaş Etkinliği', 'フレンドのアクティビティ', '친구 활동', '好友动态'],
    'История прослушивания': ['Listening Activity', 'Історія прослуховування', 'Höraktivität', 'Activité d’écoute', 'Actividad de escucha', 'Atividade de escuta', 'Attività di ascolto', 'Aktywność słuchania', 'Dinleme Etkinliği', 'リスニングアクティビティ', '청취 활동', '收听动态'],
    'Хочешь, чтобы друзья и подписчики видели, что ты сейчас слушаешь?': ['See what your friends and followers are playing right now.', 'Хочеш, щоб друзі та підписники бачили, що ти зараз слухаєш?', 'Möchtest du, dass Freunde sehen, was du gerade hörst?', 'Voulez-vous que vos amis voient ce que vous écoutez ?', '¿Quieres que tus amigos vean lo que estás escuchando?', 'Quer que seus amigos vejam o que você está ouvindo?', 'Vuoi che i tuoi amici vedano cosa stai ascoltando?', 'Chcesz, aby znajomi widzieli, czego teraz słuchasz?', 'Arkadaşlarının şu an ne dinlediğini görmesini ister misin?', '再生中の曲をフレンドに共有しますか？', '친구들에게 지금 듣는 음악을 공유할까요?', '想让好友看到你正在听什么吗？'],
    'Добавить друга по ID или e-mail': ['Add a friend by ID or e-mail', 'Додати друга за ID або e-mail', 'Freund per ID oder E-Mail hinzufügen', 'Ajouter un ami par ID ou e-mail', 'Añadir amigo por ID o correo', 'Adicionar amigo por ID ou e-mail', 'Aggiungi amico tramite ID o e-mail', 'Dodaj znajomego po ID lub e-mailu', 'ID veya e-posta ile arkadaş ekle', 'IDまたはメールでフレンド追加', 'ID 또는 이메일로 친구 추가', '通过 ID 或邮箱添加好友'],
    'Добавить': ['Add', 'Додати', 'Hinzufügen', 'Ajouter', 'Añadir', 'Adicionar', 'Aggiungi', 'Dodaj', 'Ekle', '追加', '추가', '添加'],
    'Показывать историю прослушивания друзьям': ['Share listening activity with friends', 'Показувати історію прослуховування друзям', 'Höraktivität mit Freunden teilen', 'Partager mon activité d’écoute', 'Compartir actividad de escucha', 'Compartilhar atividade de escuta', 'Condividi attività di ascolto', 'Udostępniaj aktywność słuchania', 'Dinleme etkinliğini paylaş', '再生中の曲をフレンドに公開', '친구에게 청취 활동 공유', '向好友分享收听动态'],
    'Отключить этот параметр можно в любое время в Настройках.': ['You can turn this off anytime in Settings.', 'Вимкнути цей параметр можна будь-коли в Налаштуваннях.', 'Du kannst dies jederzeit in den Einstellungen deaktivieren.', 'Vous pouvez le désactiver à tout moment dans les Paramètres.', 'Puedes desactivarlo en cualquier momento en Configuración.', 'Você pode desativar isso a qualquer momento nas Configurações.', 'Puoi disattivarlo in qualsiasi momento nelle Impostazioni.', 'Możesz to wyłączyć w dowolnym momencie w Ustawieniach.', 'Bunu istediğin zaman Ayarlar’dan kapatabilirsin.', '設定からいつでもオフにできます。', '설정에서 언제든지 끌 수 있습니다.', '可随时在设置中关闭此选项。'],

    // Themes & Misc
    'Тёмная': ['Dark', 'Темна', 'Dunkel', 'Sombre', 'Oscuro', 'Escuro', 'Scuro', 'Ciemny', 'Koyu', 'ダーク', '다크', '深色'],
    'Графит': ['Graphite', 'Графіт', 'Graphit', 'Graphite', 'Grafito', 'Grafite', 'Grafite', 'Grafit', 'Grafit', 'グラファイト', '그래파이트', '石墨灰'],
    'Светлая': ['Light', 'Світла', 'Hell', 'Clair', 'Claro', 'Claro', 'Chiaro', 'Jasny', 'Açık', 'ライト', '라이트', '浅色'],
    'Гостевой режим': ['Guest mode', 'Гостьовий режим', 'Gastmodus', 'Mode invité', 'Modo invitado', 'Modo visitante', 'Modalità ospite', 'Tryb gościa', 'Misafir modu', 'ゲストモード', '게스트 모드', '访客模式'],
    'Закрыть': ['Close', 'Закрити', 'Schließen', 'Fermer', 'Cerrar', 'Fechar', 'Chiudi', 'Zamknij', 'Kapat', '閉じる', '닫기', '关闭'],
    'Копировать': ['Copy', 'Копіювати', 'Kopieren', 'Copier', 'Copiar', 'Copiar', 'Copia', 'Kopiuj', 'Kopyala', 'コピー', '복사', '复制'],
    'Новые релизы': ['New Releases', 'Нові релізи', 'Neuerscheinungen', 'Nouvelles sorties', 'Nuevos lanzamientos', 'Novos lançamentos', 'Nuove uscite', 'Nowe wydania', 'Yeni Çıkanlar', 'ニューリリース', '최신 발매', '最新发布'],
    'Популярные альбомы и синглы': ['Popular albums and singles', 'Популярні альбоми та сингли', 'Beliebte Alben und Singles', 'Albums et singles populaires', 'Álbumes y sencillos populares', 'Álbuns e singles populares', 'Album e singoli popolari', 'Popularne albumy i single', 'Popüler albümler ve tekliler', '人気のアルバムとシングル', '인기 앨범 및 싱글', '热门专辑与单曲'],
    'Что нового': ['What’s New', 'Що нового', 'Neuigkeiten', 'Nouveautés', 'Novedades', 'Novidades', 'Novità', 'Co nowego', 'Yenilikler', '最新情報', '새로운 소식', '最新动态'],
    'Сообщество': ['Friend Activity', 'Спільнота', 'Freunde-Aktivität', 'Activité des amis', 'Actividad', 'Atividade', 'Attività', 'Znajomi', 'Arkadaşlar', 'フレンド', '친구 활동', '好友动态'],
    'Друзья и сообщество': ['Friend Activity', 'Друзі та спільнота', 'Freunde-Aktivität', 'Activité des amis', 'Actividad de amigos', 'Atividade de amigos', 'Attività degli amici', 'Aktywność znajomych', 'Arkadaş Etkinliği', 'フレンドのアクティビティ', '친구 활동', '好友与动态'],
    'Гость': ['Guest', 'Гість', 'Gast', 'Invité', 'Invitado', 'Visitante', 'Ospite', 'Gość', 'Misafir', 'ゲスト', '게스트', '访客'],
    'Войди через Google или Gmail для прослушивания': ['Sign in with Google or Gmail to listen', 'Увійди через Google або Gmail для прослуховування', 'Melde dich mit Google oder Gmail an', 'Connectez-vous avec Google ou Gmail', 'Inicia sesión con Google o Gmail', 'Entre com Google ou Gmail', 'Accedi con Google o Gmail', 'Zaloguj się przez Google lub Gmail', 'Dinlemek için Google veya Gmail ile giriş yap', 'GoogleまたはGmailでログインして再生', 'Google 또는 Gmail로 로그인하여 감상하세요', '使用 Google 或 Gmail 登录收听'],
    'Войти в аккаунт': ['Log in', 'Увійти в акаунт', 'Anmelden', 'Se connecter', 'Iniciar sesión', 'Entrar', 'Accedi', 'Zaloguj się', 'Giriş yap', 'ログイン', '로그인', '登录账户'],
    'Офлайн-кэш, проверка SHA-256 и официальные релизы': ['Offline cache, SHA-256 verification & official releases', 'Офлайн-кеш, перевірка SHA-256 та офіційні релізи', 'Offline-Cache, SHA-256-Prüfung & offizielle Releases', 'Cache hors ligne, vérification SHA-256 et versions officielles', 'Caché sin conexión, verificación SHA-256 y lanzamientos', 'Cache offline, verificação SHA-256 e lançamentos', 'Cache offline, verifica SHA-256 e rilasci ufficiali', 'Pamięć offline, weryfikacja SHA-256 i oficjalne wydania', 'Çevrimdışı önbellek, SHA-256 doğrulama ve sürümler', 'オフラインキャッシュ・SHA-256検証・公式リリース', '오프라인 캐시, SHA-256 검증 및 공식 릴리스', '离线缓存、SHA-256 校验与官方版本'],
    'Исполнитель': ['Artist', 'Виконавець', 'Künstler', 'Artiste', 'Artista', 'Artista', 'Artista', 'Wykonawca', 'Sanatçı', 'アーティスト', '아티스트', '艺人'],
    'Твоя музыка ждёт': ['Your music awaits', 'Твоя музика чекає', 'Deine Musik wartet', 'Votre musique vous attend', 'Tu música te espera', 'Sua música espera', 'La tua musica ti aspetta', 'Twoja muzyka czeka', 'Müziğin seni bekliyor', '音楽が待っています', '음악이 기다리고 있어요', '音乐正等着你'],
    'Выбери трек из медиатеки': ['Choose a track from your library', 'Вибери трек з медіатеки', 'Wähle einen Titel aus deiner Bibliothek', 'Choisissez un titre', 'Elige una canción', 'Escolha uma faixa', 'Scegli un brano', 'Wybierz utwór z biblioteki', 'Kitaplıktan bir parça seç', 'ライブラリから曲を選択', '라이브러리에서 트랙 선택', '从音乐库选择曲目']
  };

  // Build fast lookup maps per language code
  const DICT = {};
  for (const code of LANG_ORDER) DICT[code] = new Map();
  for (const [ru, arr] of Object.entries(PHRASES)) {
    LANG_ORDER.forEach((code, idx) => {
      if (arr[idx]) DICT[code].set(ru, arr[idx]);
    });
  }

  let currentLang = 'ru';
  try {
    const rawSaved = localStorage.getItem(STORAGE_KEY);
    const saved = LEGACY_MAP[rawSaved] || rawSaved;
    if (saved && VALID_CODES.has(saved)) currentLang = saved;
  } catch {}

  const textOriginals = new WeakMap();
  let observer = null;
  let applying = false;
  let rafQueued = false;

  function resolveDictCode(lang = currentLang) {
    const clean = String(lang || 'ru').trim().toLowerCase();
    const mapped = DICT_ALIAS[clean] || clean;
    if (DICT[mapped]) return mapped;
    const base = mapped.split('-')[0];
    if (DICT[base]) return base;
    return clean === 'ru' ? 'ru' : 'en';
  }

  function getLang() {
    return currentLang;
  }

  function getLanguageMeta(code = currentLang) {
    const raw = String(code || '').trim().toLowerCase();
    const clean = LEGACY_MAP[raw] || raw;
    return LANGUAGES.find((l) => l.code === clean) || LANGUAGES.find((l) => l.code === 'ru') || LANGUAGES[0];
  }

  function formatLanguageLabel(item) {
    if (!item) return 'Русский (Russian)';
    const obj = typeof item === 'string' ? getLanguageMeta(item) : item;
    if (!obj) return 'Русский (Russian)';
    if (obj.name && obj.native && obj.name.toLowerCase() !== obj.native.toLowerCase()) {
      return `${obj.native} (${obj.name})`;
    }
    return obj.native || obj.name || obj.code;
  }

  function isRtlLanguage(code = currentLang) {
    return /^(ar|he|fa|ur)/i.test(String(code || '').trim());
  }

  function translateString(raw, lang = currentLang) {
    if (!raw || typeof raw !== 'string') return raw;
    if (lang === 'ru') return raw;
    const dictCode = resolveDictCode(lang);
    const map = DICT[dictCode];
    if (!map) return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;

    const exact = map.get(trimmed);
    if (exact) {
      return raw.replace(trimmed, exact);
    }

    if (trimmed.startsWith('Только для тебя, ')) {
      const name = trimmed.slice('Только для тебя, '.length);
      const base = map.get('Только для тебя') || 'Made for you';
      return raw.replace(trimmed, `${base}, ${name}`);
    }
    if (trimmed.startsWith('Воспроизведение на другом устройстве')) {
      const rest = trimmed.slice('Воспроизведение на другом устройстве'.length);
      const base = map.get('Воспроизведение на другом устройстве') || 'Playing on another device';
      return raw.replace(trimmed, `${base}${rest}`);
    }
    if (trimmed.startsWith('Итоги Нового года ')) {
      const rest = trimmed.slice('Итоги Нового года '.length);
      const base = map.get('Итоги Нового года') || 'New Year Wrapped';
      return raw.replace(trimmed, `${base} ${rest}`);
    }
    if (trimmed.startsWith('Твой ID: ')) {
      const rest = trimmed.slice('Твой ID: '.length);
      const prefix = { en: 'Your ID: ', uk: 'Твій ID: ', de: 'Deine ID: ', fr: 'Votre ID : ', es: 'Tu ID: ', pt: 'Seu ID: ', it: 'Il tuo ID: ', pl: 'Twoje ID: ', tr: 'Kimliğin: ', ja: 'あなたのID: ', ko: '내 ID: ', zh: '你的 ID: ' }[dictCode] || 'ID: ';
      return raw.replace(trimmed, `${prefix}${rest}`);
    }
    return raw;
  }

  function translateNode(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      const parentTag = node.parentElement?.tagName;
      if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'CODE' || parentTag === 'KBD') return;
      if (node.parentElement?.closest('[data-no-i18n="true"]')) return;
      const val = node.nodeValue || '';
      if (!val.trim()) return;

      let orig = textOriginals.get(node);
      if (orig === undefined) {
        orig = val;
        textOriginals.set(node, orig);
      } else if (currentLang === 'ru' && val !== orig) {
        const wasPreviousTranslated = LANG_ORDER.some((lc) => translateString(orig, lc).trim() === val.trim());
        if (!wasPreviousTranslated) {
          orig = val;
          textOriginals.set(node, orig);
        }
      }
      const next = currentLang === 'ru' ? orig : translateString(orig, currentLang);
      if (node.nodeValue !== next) node.nodeValue = next;
      return;
    }

    if (node.nodeType !== 1) return;
    const el = node;
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.dataset?.noI18n === 'true') return;

    for (const attr of ['placeholder', 'title', 'aria-label']) {
      if (!el.hasAttribute(attr)) continue;
      const storeKey = `i18nOrig_${attr.replace('-', '_')}`;
      let orig = el.dataset[storeKey];
      const cur = el.getAttribute(attr) || '';
      if (orig === undefined) {
        orig = cur;
        el.dataset[storeKey] = orig;
      }
      const next = currentLang === 'ru' ? orig : translateString(orig, currentLang);
      if (cur !== next) el.setAttribute(attr, next);
    }

    for (let child = el.firstChild; child; child = child.nextSibling) {
      translateNode(child);
    }
  }

  function syncLanguageLabels() {
    const meta = getLanguageMeta(currentLang);
    const pillLbl = document.getElementById('sidebarLangLabel');
    if (pillLbl) pillLbl.textContent = meta.native;
    const stLbl = document.getElementById('stLangDropdownLabel');
    if (stLbl) stLbl.textContent = formatLanguageLabel(meta);
    document.documentElement.lang = currentLang;
    document.documentElement.dir = isRtlLanguage(currentLang) ? 'rtl' : 'ltr';
  }

  function applyTranslations(root = document.body) {
    if (!root || applying) return;
    applying = true;
    try {
      translateNode(root);
      syncLanguageLabels();
    } finally {
      applying = false;
    }
  }

  function setLang(code) {
    const raw = String(code || '').trim().toLowerCase();
    const mapped = LEGACY_MAP[raw] || raw;
    if (!VALID_CODES.has(mapped)) return false;
    currentLang = mapped;
    try {
      localStorage.setItem(STORAGE_KEY, mapped);
    } catch {}
    applyTranslations(document.body);
    window.dispatchEvent(new CustomEvent('stevsmedia:lang-changed', { detail: { code: mapped, meta: getLanguageMeta(mapped) } }));
    return true;
  }

  function scheduleObserverApply() {
    if (rafQueued || currentLang === 'ru') return;
    rafQueued = true;
    requestAnimationFrame(() => {
      rafQueued = false;
      applyTranslations(document.body);
    });
  }

  function startObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver((mutations) => {
      if (applying || currentLang === 'ru') return;
      for (const m of mutations) {
        if (m.type === 'childList' && m.addedNodes.length) {
          scheduleObserverApply();
          return;
        }
        if (m.type === 'characterData') {
          scheduleObserverApply();
          return;
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function escHtml(s = '') {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function buildSpotifyLangListHtml(filterText = '', activeCode = currentLang) {
    const q = String(filterText || '').trim().toLowerCase();
    const list = q
      ? LANGUAGES.filter((l) => `${l.native} ${l.name} ${l.code}`.toLowerCase().includes(q))
      : LANGUAGES;
    if (!list.length) {
      return '<div class="sp-lang-empty">Ничего не найдено</div>';
    }
    const activeNorm = String(LEGACY_MAP[activeCode] || activeCode || 'ru').toLowerCase();
    return list
      .map((l) => {
        const active = l.code === activeNorm;
        return `<button type="button" class="sp-lang-item ${active ? 'is-active' : ''}" role="option" aria-selected="${active}" data-pick-lang="${escHtml(l.code)}">
          <span class="sp-lang-check" aria-hidden="true">${active ? '✓' : ''}</span>
          <span class="sp-lang-label">${escHtml(formatLanguageLabel(l))}</span>
        </button>`;
      })
      .join('');
  }

  function renderSpotifyLangPicker(containerEl, onSelect) {
    if (!containerEl) return;
    containerEl.innerHTML = `
      <div class="sp-lang-search-wrap" data-no-i18n="true">
        <svg class="sp-lang-search-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.6-3.6"></path></svg>
        <input type="search" class="sp-lang-search" placeholder="${escHtml(translateString('Поиск языка…'))}" autocomplete="off" spellcheck="false">
      </div>
      <div class="sp-lang-scroll" role="listbox" data-no-i18n="true">${buildSpotifyLangListHtml()}</div>
    `;
    const listBox = containerEl.querySelector('.sp-lang-scroll');
    const searchInput = containerEl.querySelector('.sp-lang-search');
    const bindClicks = () => {
      listBox?.querySelectorAll('[data-pick-lang]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const next = btn.dataset.pickLang;
          if (!next) return;
          setLang(next);
          if (typeof onSelect === 'function') onSelect(next, getLanguageMeta(next));
        });
      });
    };
    bindClicks();
    searchInput?.addEventListener('input', () => {
      if (listBox) {
        listBox.innerHTML = buildSpotifyLangListHtml(searchInput.value);
        bindClicks();
      }
    });
    requestAnimationFrame(() => {
      const activeEl = listBox?.querySelector('.sp-lang-item.is-active');
      activeEl?.scrollIntoView({ block: 'center' });
    });
  }

  // Body-level Spotify Floating Language Menu (immune to stacking-context / overflow clipping!)
  let activeLangPortal = null;
  let activeLangBackdrop = null;
  let activeLangAnchor = null;

  function closeSpotifyLangMenu() {
    if (activeLangPortal) activeLangPortal.hidden = true;
    if (activeLangBackdrop) activeLangBackdrop.hidden = true;
    if (activeLangAnchor) {
      activeLangAnchor.setAttribute('aria-expanded', 'false');
      activeLangAnchor = null;
    }
  }

  function positionLangPortal(anchorEl) {
    if (!activeLangPortal || activeLangPortal.hidden) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw <= 640 || !anchorEl;

    activeLangPortal.classList.toggle('is-sheet', isMobile);
    if (activeLangBackdrop) activeLangBackdrop.hidden = !isMobile;

    if (isMobile) {
      activeLangPortal.style.left = '';
      activeLangPortal.style.top = '';
      activeLangPortal.style.right = '';
      activeLangPortal.style.bottom = '';
      activeLangPortal.style.width = '';
      activeLangPortal.style.maxHeight = '';
      return;
    }

    const rect = anchorEl.getBoundingClientRect();
    const menuW = Math.min(340, vw - 24);
    const maxMenuH = Math.min(480, vh - 32);
    const spaceBelow = vh - rect.bottom - 16;
    const spaceAbove = rect.top - 16;

    let left = rect.right - menuW;
    if (left < 12) left = Math.max(12, rect.left);
    if (left + menuW > vw - 12) left = vw - menuW - 12;

    let top;
    let availH;
    if (spaceBelow >= 280 || spaceBelow >= spaceAbove) {
      top = Math.max(12, rect.bottom + 6);
      availH = Math.min(maxMenuH, Math.max(200, vh - top - 14));
    } else {
      availH = Math.min(maxMenuH, Math.max(200, spaceAbove - 6));
      top = Math.max(12, rect.top - availH - 6);
    }

    activeLangPortal.style.left = `${Math.round(left)}px`;
    activeLangPortal.style.top = `${Math.round(top)}px`;
    activeLangPortal.style.right = 'auto';
    activeLangPortal.style.bottom = 'auto';
    activeLangPortal.style.width = `${Math.round(menuW)}px`;
    activeLangPortal.style.maxHeight = `${Math.round(availH)}px`;
  }

  function ensureLangPortal() {
    if (activeLangPortal) return activeLangPortal;
    const backdrop = document.createElement('div');
    backdrop.id = 'spLangPortalBackdrop';
    backdrop.className = 'sp-lang-portal-backdrop';
    backdrop.hidden = true;
    backdrop.addEventListener('click', closeSpotifyLangMenu);

    const menu = document.createElement('div');
    menu.id = 'spLangPortalMenu';
    menu.className = 'sp-lang-portal';
    menu.setAttribute('data-no-i18n', 'true');
    menu.hidden = true;
    menu.innerHTML = `
      <div class="sp-lang-portal-head">
        <b>${escHtml(translateString('Язык'))}</b>
        <button type="button" class="sp-lang-portal-close" aria-label="Закрыть">✕</button>
      </div>
      <div class="sp-lang-portal-host"></div>`;
    menu.querySelector('.sp-lang-portal-close')?.addEventListener('click', closeSpotifyLangMenu);

    document.body.appendChild(backdrop);
    document.body.appendChild(menu);
    activeLangBackdrop = backdrop;
    activeLangPortal = menu;

    document.addEventListener('click', (e) => {
      if (!activeLangPortal || activeLangPortal.hidden) return;
      if (activeLangPortal.contains(e.target)) return;
      if (activeLangAnchor && activeLangAnchor.contains(e.target)) return;
      closeSpotifyLangMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activeLangPortal && !activeLangPortal.hidden) {
        closeSpotifyLangMenu();
      }
    });
    window.addEventListener('resize', () => positionLangPortal(activeLangAnchor), { passive: true });
    return menu;
  }

  function openSpotifyLangMenu(anchorEl = null, onSelect = null) {
    const portal = ensureLangPortal();
    if (!portal.hidden && activeLangAnchor && anchorEl && activeLangAnchor === anchorEl) {
      closeSpotifyLangMenu();
      return;
    }
    if (activeLangAnchor && activeLangAnchor !== anchorEl) {
      activeLangAnchor.setAttribute('aria-expanded', 'false');
    }
    activeLangAnchor = anchorEl || null;
    if (activeLangAnchor) activeLangAnchor.setAttribute('aria-expanded', 'true');

    const titleEl = portal.querySelector('.sp-lang-portal-head b');
    if (titleEl) titleEl.textContent = translateString('Язык');
    const host = portal.querySelector('.sp-lang-portal-host');
    renderSpotifyLangPicker(host, (next, meta) => {
      closeSpotifyLangMenu();
      if (typeof onSelect === 'function') onSelect(next, meta);
      else if (typeof window.toast === 'function') window.toast(formatLanguageLabel(meta));
    });
    portal.hidden = false;
    positionLangPortal(anchorEl);
    setTimeout(() => {
      if (window.innerWidth > 640) host?.querySelector('.sp-lang-search')?.focus();
    }, 30);
  }

  function openLanguageModal(anchorEl = null) {
    openSpotifyLangMenu(anchorEl || document.getElementById('sidebarLangPickerBtn'));
  }

  function bindTriggers() {
    document.getElementById('sidebarLangPickerBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openSpotifyLangMenu(e.currentTarget);
    });
    syncLanguageLabels();
    startObserver();
    if (currentLang !== 'ru') {
      applyTranslations(document.body);
    }
  }

  window.StevsI18n = {
    LANGUAGES,
    getLang,
    setLang,
    getLanguageMeta,
    formatLanguageLabel,
    resolveDictCode,
    isRtlLanguage,
    renderSpotifyLangPicker,
    openSpotifyLangMenu,
    closeSpotifyLangMenu,
    t: translateString,
    translateString,
    applyTranslations,
    openLanguageModal
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindTriggers);
  } else {
    bindTriggers();
  }
})();
