/* ============================================================================
 * StevsMedia Multi-Language Engine (12 Languages · Zero-Reload Live Translation)
 * Languages: RU, EN, UK, DE, FR, ES, PT, IT, PL, TR, JA, KO
 * ============================================================================ */
(function initStevsMediaI18n() {
  'use strict';

  const STORAGE_KEY = 'stevsmedia-lang-v1';

  const LANGUAGES = [
    { code: 'ru', name: 'Русский', native: 'Русский', region: 'RU' },
    { code: 'en', name: 'English', native: 'English', region: 'US / UK' },
    { code: 'uk', name: 'Ukrainian', native: 'Українська', region: 'UA' },
    { code: 'de', name: 'German', native: 'Deutsch', region: 'DE' },
    { code: 'fr', name: 'French', native: 'Français', region: 'FR' },
    { code: 'es', name: 'Spanish', native: 'Español', region: 'ES' },
    { code: 'pt', name: 'Portuguese', native: 'Português', region: 'BR / PT' },
    { code: 'it', name: 'Italian', native: 'Italiano', region: 'IT' },
    { code: 'pl', name: 'Polish', native: 'Polski', region: 'PL' },
    { code: 'tr', name: 'Turkish', native: 'Türkçe', region: 'TR' },
    { code: 'ja', name: 'Japanese', native: '日本語', region: 'JP' },
    { code: 'ko', name: 'Korean', native: '한국어', region: 'KR' }
  ];

  const VALID_CODES = new Set(LANGUAGES.map((l) => l.code));

  // Canonical RU string -> [en, uk, de, fr, es, pt, it, pl, tr, ja, ko]
  const LANG_ORDER = ['en', 'uk', 'de', 'fr', 'es', 'pt', 'it', 'pl', 'tr', 'ja', 'ko'];

  const PHRASES = {
    // Topbar & Navigation
    'Главная': ['Home', 'Головна', 'Start', 'Accueil', 'Inicio', 'Início', 'Home', 'Start', 'Ana Sayfa', 'ホーム', '홈'],
    'Поиск': ['Search', 'Пошук', 'Suche', 'Rechercher', 'Buscar', 'Buscar', 'Cerca', 'Szukaj', 'Ara', '検索', '검색'],
    'Обзор': ['Browse', 'Огляд', 'Entdecken', 'Parcourir', 'Explorar', 'Explorar', 'Esplora', 'Przeglądaj', 'Gözat', '見つける', '둘러보기'],
    'Медиатека': ['Library', 'Медіатека', 'Bibliothek', 'Bibliothèque', 'Biblioteca', 'Biblioteca', 'Libreria', 'Biblioteka', 'Kitaplık', 'ライブラリ', '라이브러리'],
    'Моя медиатека': ['Your Library', 'Моя медіатека', 'Deine Bibliothek', 'Bibliothèque', 'Tu biblioteca', 'Sua Biblioteca', 'La tua libreria', 'Biblioteka', 'Kitaplığın', 'マイライブラリ', '내 라이브러리'],
    'Что хочешь включить?': ['What do you want to play?', 'Що хочеш увімкнути?', 'Was möchtest du hören?', 'Que souhaitez-vous écouter ?', '¿Qué quieres reproducir?', 'O que você quer ouvir?', 'Cosa vuoi ascoltare?', 'Czego chcesz posłuchać?', 'Ne çalmak istiyorsun?', '何を聴きたいですか？', '무엇을 재생할까요?'],
    'Скачать приложение': ['Install App', 'Завантажити додаток', 'App installieren', "Installer l'app", 'Instalar app', 'Instalar app', 'Installa app', 'Zainstaluj', 'Uygulamayı indir', 'アプリを入手', '앱 설치'],
    'Зарегистрироваться': ['Sign up', 'Реєстрація', 'Registrieren', "S'inscrire", 'Registrarse', 'Inscrever-se', 'Iscriviti', 'Zarejestruj się', 'Kaydol', '登録する', '가입하기'],
    'Регистрация': ['Sign up', 'Реєстрація', 'Registrieren', "S'inscrire", 'Registrarse', 'Inscrever-se', 'Iscriviti', 'Rejestracja', 'Kaydol', '新規登録', '회원가입'],
    'Войти': ['Log in', 'Увійти', 'Anmelden', 'Se connecter', 'Iniciar sesión', 'Entrar', 'Accedi', 'Zaloguj się', 'Oturum aç', 'ログイン', '로그인'],
    'Войти через Google': ['Continue with Google', 'Увійти через Google', 'Mit Google anmelden', 'Continuer avec Google', 'Continuar con Google', 'Entrar com Google', 'Accedi con Google', 'Zaloguj przez Google', 'Google ile devam et', 'Googleでログイン', 'Google로 로그인'],
    'Назад': ['Back', 'Назад', 'Zurück', 'Retour', 'Atrás', 'Voltar', 'Indietro', 'Wstecz', 'Geri', '戻る', '뒤로'],
    'Вперёд': ['Forward', 'Вперед', 'Vorwärts', 'Suivant', 'Adelante', 'Avançar', 'Avanti', 'Dalej', 'İleri', '進む', '앞으로'],

    // Sidebar & Guest Cards
    'Создать': ['Create', 'Створити', 'Erstellen', 'Créer', 'Crear', 'Criar', 'Crea', 'Utwórz', 'Oluştur', '作成', '만들기'],
    'Плейлисты': ['Playlists', 'Плейлисти', 'Playlists', 'Playlists', 'Playlists', 'Playlists', 'Playlist', 'Playlisty', 'Çalma listeleri', 'プレイリスト', '플레이리스트'],
    'Исполнители': ['Artists', 'Виконавці', 'Künstler', 'Artistes', 'Artistas', 'Artistas', 'Artisti', 'Wykonawcy', 'Sanatçılar', 'アーティスト', '아티스트'],
    'Искать в медиатеке': ['Search in Your Library', 'Шукати в медіатеці', 'In Bibliothek suchen', 'Rechercher dans la bibliothèque', 'Buscar en tu biblioteca', 'Buscar na biblioteca', 'Cerca nella libreria', 'Szukaj w bibliotece', 'Kitaplıkta ara', 'ライブラリ内を検索', '라이브러리 검색'],
    'Недавние': ['Recents', 'Нещодавні', 'Zuletzt', 'Récents', 'Recientes', 'Recentes', 'Recenti', 'Ostatnie', 'Son çalınanlar', '最近', '최근'],
    'Создай свой первый плейлист': ['Create your first playlist', 'Створи свій перший плейлист', 'Erstelle deine erste Playlist', 'Créez votre première playlist', 'Crea tu primera playlist', 'Crie sua primeira playlist', 'Crea la tua prima playlist', 'Utwórz swoją pierwszą playlistę', 'İlk çalma listeni oluştur', '最初のプレイリストを作成', '첫 플레이리스트 만들기'],
    'Это совсем не сложно! Мы поможем.': ["It's easy, we'll help you.", 'Це зовсім не складно! Ми допоможемо.', 'Ganz einfach, wir helfen dir.', 'C’est simple, nous vous aidons.', 'Es fácil, te ayudaremos.', 'É fácil, nós ajudamos.', 'È facile, ti aiutiamo noi.', 'To proste, pomożemy Ci.', 'Çok kolay, sana yardımcı olacağız.', '簡単です。お手伝いします。', '간단해요. 도와드릴게요.'],
    'Создать плейлист': ['Create playlist', 'Створити плейлист', 'Playlist erstellen', 'Créer une playlist', 'Crear playlist', 'Criar playlist', 'Crea playlist', 'Utwórz playlistę', 'Çalma listesi oluştur', 'プレイリストを作成', '플레이리스트 만들기'],
    'Подпишись на любимых исполнителей': ['Follow your favorite artists', 'Підпишись на улюблених виконавців', 'Folge deinen Lieblingskünstlern', 'Suivez vos artistes préférés', 'Sigue a tus artistas favoritos', 'Siga seus artistas favoritos', 'Segui i tuoi artisti preferiti', 'Obserwuj ulubionych artystów', 'Favori sanatçılarını takip et', 'お気に入りアーティストをフォロー', '좋아하는 아티스트 팔로우'],
    'Будешь получать «Радар новинок» и свежие релизы.': ["We'll keep you updated on new releases and Radar.", 'Отримуватимеш «Радар новинок» та свіжі релізи.', 'Erhalte den Release Radar und neue Releases.', 'Recevez le Radar des sorties et nouveautés.', 'Recibe Novedades y los nuevos lanzamientos.', 'Receba Novidades e lançamentos recentes.', 'Ricevi Release Radar e nuove uscite.', 'Otrzymuj Radar Premier i nowe wydania.', 'Yeni çıkanları ve Radarı yakala.', '最新リリースやレーダーをお届けします。', '신곡 레이더와 새 앨범 소식을 받아보세요.'],
    'Обзор исполнителей': ['Browse artists', 'Огляд виконавців', 'Künstler entdecken', 'Explorer les artistes', 'Explorar artistas', 'Explorar artistas', 'Esplora artisti', 'Przeglądaj artystów', 'Sanatçılara göz at', 'アーティストを見る', '아티스트 둘러보기'],
    'Конфиденциальность': ['Privacy', 'Конфіденційність', 'Datenschutz', 'Confidentialité', 'Privacidad', 'Privacidade', 'Privacy', 'Prywatność', 'Gizlilik', 'プライバシー', '개인정보'],
    'Защита Shield': ['Shield Security', 'Захист Shield', 'Shield-Schutz', 'Sécurité Shield', 'Protección Shield', 'Segurança Shield', 'Protezione Shield', 'Ochrona Shield', 'Shield Koruması', 'Shield保護', 'Shield 보안'],
    'О StevsMedia': ['About StevsMedia', 'Про StevsMedia', 'Über StevsMedia', 'À propos', 'Acerca de', 'Sobre', 'Info', 'O StevsMedia', 'Hakkında', 'StevsMediaについて', 'StevsMedia 정보'],

    // Home Page & Discovery
    'Все': ['All', 'Усі', 'Alle', 'Tout', 'Todo', 'Tudo', 'Tutti', 'Wszystko', 'Tümü', 'すべて', '전체'],
    'Итоги года': ['Wrapped', 'Підсумки року', 'Jahresrückblick', 'Rétrospective', 'Resumen', 'Retrospectiva', 'Wrapped', 'Podsumowanie', 'Yıl Özeti', 'まとめ', '연말 결산'],
    'Музыка': ['Music', 'Музика', 'Musik', 'Musique', 'Música', 'Música', 'Musica', 'Muzyka', 'Müzik', 'ミュージック', '음악'],
    'Радар новинок': ['Release Radar', 'Радар новинок', 'Release Radar', 'Radar des sorties', 'Radar de novedades', 'Radar de novidades', 'Release Radar', 'Radar Premier', 'Yeni Çıkanlar', 'リリースレーダー', '신곡 레이더'],
    'Открытия недели': ['Discover Weekly', 'Відкриття тижня', 'Mix der Woche', 'Découvertes', 'Descubrimiento', 'Descobertas', 'Discover Weekly', 'Odkrycia tygodnia', 'Haftalık Keşif', '今週のディスカバー', '금주의 발견'],
    'Ночной драйв': ['Night Drive', 'Нічний драйв', 'Night Drive', 'Night Drive', 'Night Drive', 'Night Drive', 'Night Drive', 'Nocna jazda', 'Gece Sürüşü', 'ナイトドライブ', '나이트 드라이브'],
    'Классика 2014–2018': ['Classics 2014–2018', 'Класика 2014–2018', 'Klassiker 2014–2018', 'Classiques 2014–2018', 'Clásicos 2014–2018', 'Clássicos 2014–2018', 'Classici 2014–2018', 'Klasyka 2014–2018', 'Klasikler 2014–2018', 'クラシック 2014–2018', '클래식 2014–2018'],
    'Коллаборации': ['Collaborations', 'Колаборації', 'Kollaborationen', 'Collaborations', 'Colaboraciones', 'Colaborações', 'Collaborazioni', 'Współprace', 'İşbirlikleri', 'コラボ', '콜라보'],
    'Только для тебя': ['Made for you', 'Тільки для тебе', 'Für dich erstellt', 'Conçu pour vous', 'Hecho para ti', 'Feito para você', 'Creato per te', 'Przygotowane dla Ciebie', 'Senin için derlendi', 'あなたへのおすすめ', '맞춤 추천'],
    'Популярные треки': ['Trending songs', 'Популярні треки', 'Angesagte Songs', 'Titres du moment', 'Canciones populares', 'Músicas em alta', 'Brani di tendenza', 'Popularne utwory', 'Trend şarkılar', '人気の曲', '인기 트랙'],
    'Показать все': ['Show all', 'Показати все', 'Alle anzeigen', 'Tout afficher', 'Mostrar todo', 'Mostrar tudo', 'Mostra tutto', 'Pokaż wszystko', 'Tümünü göster', 'すべて表示', '모두 보기'],
    'Любимые треки': ['Liked Songs', 'Улюблені треки', 'Lieblingssongs', 'Titres likés', 'Canciones que te gustan', 'Músicas curtidas', 'Brani che ti piacciono', 'Polubione utwory', 'Beğenilen Şarkılar', 'お気に入りの曲', '좋아요 표시한 곡'],
    'Скачанное в Telegram': ['Telegram Downloads', 'Завантажене в Telegram', 'Telegram-Downloads', 'Téléchargements Telegram', 'Descargas de Telegram', 'Downloads do Telegram', 'Download da Telegram', 'Pobrane z Telegrama', 'Telegram İndirmeleri', 'Telegramダウンロード', 'Telegram 다운로드'],
    'Итоги Нового года': ['New Year Wrapped', 'Підсумки Нового року', 'Neujahrs-Rückblick', 'Bilan du Nouvel An', 'Resumen de Año Nuevo', 'Resumo de Ano Novo', 'Riepilogo di Capodanno', 'Podsumowanie Roku', 'Yeni Yıl Özeti', '新年まとめ', '새해 결산'],
    'Смотреть итоги': ['View recap', 'Дивитись підсумки', 'Rückblick ansehen', 'Voir le bilan', 'Ver resumen', 'Ver resumo', 'Guarda il riepilogo', 'Zobacz podsumowanie', 'Özeti gör', 'まとめを見る', '결산 보기'],

    // Now Playing & Player
    'Сейчас играет': ['Now Playing', 'Зараз грає', 'Aktueller Titel', 'Lecture en cours', 'Reproduciendo', 'Tocando agora', 'In riproduzione', 'Teraz odtwarzane', 'Şimdi çalıyor', '再生中', '지금 재생 중'],
    'Выбери трек': ['Choose a track', 'Вибери трек', 'Wähle einen Titel', 'Choisissez un titre', 'Elige una canción', 'Escolha uma faixa', 'Scegli un brano', 'Wybierz utwór', 'Bir parça seç', '曲を選択', '트랙 선택'],
    'Здесь появятся обложка, артист и похожие треки.': ['Cover art, artist info, and similar tracks will appear here.', 'Тут з’являться обкладинка, артист та схожі треки.', 'Cover, Künstler und ähnliche Titel erscheinen hier.', 'La pochette, l’artiste et des titres similaires s’afficheront ici.', 'Aquí aparecerán la portada, el artista y temas similares.', 'Capa, artista e faixas semelhantes aparecerão aqui.', 'Qui appariranno copertina, artista e brani simili.', 'Tutaj pojawią się okładka, artysta i podobne utwory.', 'Kapak, sanatçı ve benzer parçalar burada görünecek.', 'ジャケット、アーティスト、関連曲がここに表示されます。', '앨범 아트, 아티스트 및 비슷한 트랙이 여기에 표시됩니다.'],
    'Слушать здесь': ['Listen here', 'Слухати тут', 'Hier hören', 'Écouter ici', 'Escuchar aquí', 'Ouvir aqui', 'Ascolta qui', 'Słuchaj tutaj', 'Burada dinle', 'ここで聴く', '여기서 듣기'],
    'Воспроизведение на другом устройстве': ['Playing on another device', 'Відтворення на іншому пристрої', 'Wiedergabe auf anderem Gerät', 'Lecture sur un autre appareil', 'Reproduciendo en otro dispositivo', 'Tocando em outro dispositivo', 'In riproduzione su un altro dispositivo', 'Odtwarzanie na innym urządzeniu', 'Başka cihazda çalıyor', '別のデバイスで再生中', '다른 기기에서 재생 중'],

    // Profile Menu & Settings
    'Аккаунт': ['Account', 'Акаунт', 'Konto', 'Compte', 'Cuenta', 'Conta', 'Account', 'Konto', 'Hesap', 'アカウント', '계정'],
    'Профиль': ['Profile', 'Профіль', 'Profil', 'Profil', 'Perfil', 'Perfil', 'Profilo', 'Profil', 'Profil', 'プロフィール', '프로필'],
    'Приватный режим': ['Private session', 'Приватний режим', 'Private Sitzung', 'Session privée', 'Sesión privada', 'Sessão particular', 'Sessione privata', 'Sesja prywatna', 'Gizli oturum', 'プライベートセッション', '비공개 세션'],
    'Настройки': ['Settings', 'Налаштування', 'Einstellungen', 'Paramètres', 'Configuración', 'Configurações', 'Impostazioni', 'Ustawienia', 'Ayarlar', '設定', '설정'],
    'Обновления': ['What’s New', 'Оновлення', 'Neuigkeiten', 'Nouveautés', 'Novedades', 'Novidades', 'Novità', 'Co nowego', 'Yenilikler', '最新情報', '업데이트'],
    'Выйти': ['Log out', 'Вийти', 'Abmelden', 'Déconnexion', 'Cerrar sesión', 'Sair', 'Esci', 'Wyloguj', 'Çıkış yap', 'ログアウト', '로그아웃'],
    'Вкл': ['On', 'Увімк', 'Ein', 'Activé', 'Sí', 'Ligado', 'Attivo', 'Wł', 'Açık', 'オン', '켜짐'],
    'Выкл': ['Off', 'Вимк', 'Aus', 'Désactivé', 'No', 'Desligado', 'Spento', 'Wył', 'Kapalı', 'オフ', '꺼짐'],
    'STEVSMEDIA · СТУДИЯ НАСТРОЕК': ['STEVSMEDIA · SETTINGS STUDIO', 'STEVSMEDIA · СТУДІЯ НАЛАШТУВАНЬ', 'STEVSMEDIA · EINSTELLUNGEN', 'STEVSMEDIA · PARAMÈTRES', 'STEVSMEDIA · CONFIGURACIÓN', 'STEVSMEDIA · CONFIGURAÇÕES', 'STEVSMEDIA · IMPOSTAZIONI', 'STEVSMEDIA · USTAWIENIA', 'STEVSMEDIA · AYARLAR', 'STEVSMEDIA · 設定スタジオ', 'STEVSMEDIA · 설정 스튜디오'],
    'Поиск по настройкам…': ['Search settings…', 'Пошук у налаштуваннях…', 'Einstellungen durchsuchen…', 'Rechercher dans les paramètres…', 'Buscar en configuración…', 'Buscar configurações…', 'Cerca impostazioni…', 'Szukaj w ustawieniach…', 'Ayarlarda ara…', '設定を検索…', '설정 검색…'],
    'Язык интерфейса': ['Language', 'Мова інтерфейсу', 'Sprache', 'Langue', 'Idioma', 'Idioma', 'Lingua', 'Język', 'Dil', '言語', '언어'],
    'Выбери язык приложения — переводится весь интерфейс': ['Choose your app language — updates the entire interface immediately', 'Вибери мову додатку — перекладається весь інтерфейс', 'Wähle deine App-Sprache — gilt sofort überall', "Choisissez la langue de l'application", 'Elige el idioma de la aplicación', 'Escolha o idioma do aplicativo', "Scegli la lingua dell'app", 'Wybierz język aplikacji', 'Uygulama dilini seçin', 'アプリの言語を選択してください', '앱 언어를 선택하세요'],
    'Выберите язык': ['Choose a language', 'Виберіть мову', 'Sprache wählen', 'Choisir une langue', 'Elige un idioma', 'Escolha um idioma', 'Scegli una lingua', 'Wybierz język', 'Bir dil seçin', '言語を選択', '언어 선택'],
    'Аккаунт и StevsMedia Connect': ['Account & StevsMedia Connect', 'Акаунт і StevsMedia Connect', 'Konto & StevsMedia Connect', 'Compte et StevsMedia Connect', 'Cuenta y StevsMedia Connect', 'Conta e StevsMedia Connect', 'Account e StevsMedia Connect', 'Konto i StevsMedia Connect', 'Hesap ve StevsMedia Connect', 'アカウントとConnect', '계정 및 StevsMedia Connect'],
    'Единый профиль и синхронизация на всех устройствах': ['Unified profile and sync across all your devices', 'Єдиний профіль і синхронізація на всіх пристроях', 'Einheitliches Profil und Sync auf allen Geräten', 'Profil unifié et synchronisation multi-appareils', 'Perfil unificado y sincronización en todos tus dispositivos', 'Perfil unificado e sincronização em todos os dispositivos', 'Profilo unificato e sincronizzazione su tutti i dispositivi', 'Jeden profil i synchronizacja na wszystkich urządzeniach', 'Tüm cihazlarda tek profil ve senkronizasyon', 'すべてのデバイスでプロフィールを同期', '모든 기기에서 통합 프로필 동기화'],
    'Внешний вид и тема': ['Appearance & Theme', 'Зовнішній вигляд і тема', 'Design & Thema', 'Apparence et thème', 'Apariencia y tema', 'Aparência e tema', 'Aspetto e tema', 'Wygląd i motyw', 'Görünüm ve Tema', '外観とテーマ', '화면 및 테마'],
    '4 режима интерфейса, акцентный цвет и матовое стекло': ['4 themes, accent colors, and frosted glass', '4 режими інтерфейсу, акцентний колір і матове скло', '4 Themen, Akzentfarben und Milchglas', '4 thèmes, couleurs et verre dépoli', '4 temas, color de acento y vidrio esmerilado', '4 temas, cor de destaque e vidro fosco', '4 temi, colore accento e vetro satinato', '4 motywy, kolor akcentu i matowe szkło', '4 tema, vurgu rengi ve buzlu cam', '4つのテーマ、アクセントカラー、すりガラス', '4가지 테마, 강조 색상 및 프로스트 글래스'],
    'Масштаб и отображение': ['Display & Scale', 'Масштаб і відображення', 'Anzeige & Skalierung', 'Affichage et échelle', 'Escala y pantalla', 'Escala e exibição', 'Scala e visualizzazione', 'Skala i wyświetlanie', 'Ölçek ve Görünüm', '表示とスケール', '화면 크기 및 표시'],
    'Звук и воспроизведение': ['Audio & Playback', 'Звук і відтворення', 'Audio & Wiedergabe', 'Audio et lecture', 'Audio y reproducción', 'Áudio e reprodução', 'Audio e riproduzione', 'Dźwięk i odtwarzanie', 'Ses ve Oynatma', 'オーディオと再生', '오디오 및 재생'],
    'Эквалайзер': ['Equalizer', 'Еквалайзер', 'Equalizer', 'Égaliseur', 'Ecualizador', 'Equalizador', 'Equalizzatore', 'Korektor (EQ)', 'Ekolayzer', 'イコライザー', '이퀄라이저'],
    'Приватность, профиль и активность': ['Privacy, Profile & Activity', 'Приватність, профіль і активність', 'Datenschutz & Aktivität', 'Confidentialité et activité', 'Privacidad y actividad', 'Privacidade e atividade', 'Privacy e attività', 'Prywatność i aktywność', 'Gizlilik ve Etkinlik', 'プライバシーとアクティビティ', '개인정보 및 활동'],
    'Хранилище и обновления': ['Storage & Updates', 'Сховище та оновлення', 'Speicher & Updates', 'Stockage et mises à jour', 'Almacenamiento y actualizaciones', 'Armazenamento e atualizações', 'Archiviazione e aggiornamenti', 'Pamięć i aktualizacje', 'Depolama ve Güncellemeler', 'ストレージとアップデート', '저장 공간 및 업데이트'],
    'Сменить вход ↗': ['Switch account ↗', 'Змінити вхід ↗', 'Konto wechseln ↗', 'Changer de compte ↗', 'Cambiar cuenta ↗', 'Trocar conta ↗', 'Cambia account ↗', 'Zmień konto ↗', 'Hesap değiştir ↗', 'アカウント切替 ↗', '계정 전환 ↗'],
    'Привязать по коду': ['Link with code', 'Прив’язати за кодом', 'Mit Code verknüpfen', 'Lier avec le code', 'Vincular con código', 'Vincular com código', 'Collega con codice', 'Połącz kodem', 'Kodla bağla', 'コードで連携', '코드로 연결'],
    'Синхронизировать': ['Sync now', 'Синхронізувати', 'Synchronisieren', 'Synchroniser', 'Sincronizar', 'Sincronizar', 'Sincronizza', 'Synchronizuj', 'Senkronize et', '今すぐ同期', '지금 동기화'],
    'Экстренный выход со всех устройств': ['Emergency sign-out everywhere', 'Екстрений вихід з усіх пристроїв', 'Notfall-Abmeldung überall', 'Déconnexion d’urgence partout', 'Cierre de emergencia global', 'Saída de emergência global', 'Disconnessione di emergenza ovunque', 'Awaryjne wylogowanie wszędzie', 'Tüm cihazlardan acil çıkış', '全デバイス緊急ログアウト', '모든 기기 긴급 로그아웃'],
    'Проверить обновления': ['Check for updates', 'Перевірити оновлення', 'Nach Updates suchen', 'Vérifier les mises à jour', 'Buscar actualizaciones', 'Verificar atualizações', 'Verifica aggiornamenti', 'Sprawdź aktualizacje', 'Güncellemeleri kontrol et', 'アップデート確認', '업데이트 확인'],
    'Очистить кеш': ['Clear cache', 'Очистити кеш', 'Cache leeren', 'Vider le cache', 'Limpiar caché', 'Limpar cache', 'Svuota cache', 'Wyczyść pamięć', 'Önbelleği temizle', 'キャッシュを削除', '캐시 지우기'],

    // Friends / Listening Activity (Spotify Photo 5 + ID/Email)
    'Активность друзей': ['Friend Activity', 'Активність друзів', 'Freunde-Aktivität', 'Activité des amis', 'Actividad de amigos', 'Atividade de amigos', 'Attività degli amici', 'Aktywność znajomych', 'Arkadaş Etkinliği', 'フレンドのアクティビティ', '친구 활동'],
    'История прослушивания': ['Listening Activity', 'Історія прослуховування', 'Höraktivität', 'Activité d’écoute', 'Actividad de escucha', 'Atividade de escuta', 'Attività di ascolto', 'Aktywność słuchania', 'Dinleme Etkinliği', 'リスニングアクティビティ', '청취 활동'],
    'Хочешь, чтобы друзья и подписчики видели, что ты сейчас слушаешь?': ['See what your friends and followers are playing right now.', 'Хочеш, щоб друзі та підписники бачили, що ти зараз слухаєш?', 'Möchtest du, dass Freunde sehen, was du gerade hörst?', 'Voulez-vous que vos amis voient ce que vous écoutez ?', '¿Quieres que tus amigos vean lo que estás escuchando?', 'Quer que seus amigos vejam o que você está ouvindo?', 'Vuoi che i tuoi amici vedano cosa stai ascoltando?', 'Chcesz, aby znajomi widzieli, czego teraz słuchasz?', 'Arkadaşlarının şu an ne dinlediğini görmesini ister misin?', '再生中の曲をフレンドに共有しますか？', '친구들에게 지금 듣는 음악을 공유할까요?'],
    'Добавить друга по ID или e-mail': ['Add a friend by ID or e-mail', 'Додати друга за ID або e-mail', 'Freund per ID oder E-Mail hinzufügen', 'Ajouter un ami par ID ou e-mail', 'Añadir amigo por ID o correo', 'Adicionar amigo por ID ou e-mail', 'Aggiungi amico tramite ID o e-mail', 'Dodaj znajomego po ID lub e-mailu', 'ID veya e-posta ile arkadaş ekle', 'IDまたはメールでフレンド追加', 'ID 또는 이메일로 친구 추가'],
    'Добавить': ['Add', 'Додати', 'Hinzufügen', 'Ajouter', 'Añadir', 'Adicionar', 'Aggiungi', 'Dodaj', 'Ekle', '追加', '추가'],
    'Показывать историю прослушивания друзьям': ['Share listening activity with friends', 'Показувати історію прослуховування друзям', 'Höraktivität mit Freunden teilen', 'Partager mon activité d’écoute', 'Compartir actividad de escucha', 'Compartilhar atividade de escuta', 'Condividi attività di ascolto', 'Udostępniaj aktywność słuchania', 'Dinleme etkinliğini paylaş', '再生中の曲をフレンドに公開', '친구에게 청취 활동 공유'],
    'Отключить этот параметр можно в любое время в Настройках.': ['You can turn this off anytime in Settings.', 'Вимкнути цей параметр можна будь-коли в Налаштуваннях.', 'Du kannst dies jederzeit in den Einstellungen deaktivieren.', 'Vous pouvez le désactiver à tout moment dans les Paramètres.', 'Puedes desactivarlo en cualquier momento en Configuración.', 'Você pode desativar isso a qualquer momento nas Configurações.', 'Puoi disattivarlo in qualsiasi momento nelle Impostazioni.', 'Możesz to wyłączyć w dowolnym momencie w Ustawieniach.', 'Bunu istediğin zaman Ayarlar’dan kapatabilirsin.', '設定からいつでもオフにできます。', '설정에서 언제든지 끌 수 있습니다.'],

    // Guest Preview Bar
    'ПРЕДПРОСМОТР STEVSMEDIA': ['PREVIEW OF STEVSMEDIA', 'ПЕРЕДПЕРЕГЛЯД STEVSMEDIA', 'VORSCHAU VON STEVSMEDIA', 'APERÇU DE STEVSMEDIA', 'VISTA PREVIA DE STEVSMEDIA', 'PRÉVIA DO STEVSMEDIA', 'ANTEPRIMA DI STEVSMEDIA', 'PODGLĄD STEVSMEDIA', 'STEVSMEDIA ÖNİZLEMESİ', 'STEVSMEDIA プレビュー', 'STEVSMEDIA 미리보기'],
    'Зарегистрируйся бесплатно через Google или Gmail, чтобы слушать всю музыку без ограничений и переключать треки между iPhone, Android, сайтом и MacBook.': [
      'Sign up free with Google or Gmail to stream unlimited music and sync playback across iPhone, Android, Web, and MacBook.',
      'Зареєструйся безкоштовно через Google або Gmail, щоб слухати всю музику без обмежень і перемикати треки між iPhone, Android, сайтом і MacBook.',
      'Registriere dich kostenlos mit Google oder Gmail für unbegrenzte Musik auf iPhone, Android, Web und MacBook.',
      'Inscrivez-vous gratuitement avec Google ou Gmail pour écouter sans limite sur iPhone, Android, Web et MacBook.',
      'Regístrate gratis con Google o Gmail para escuchar música sin límites en iPhone, Android, Web y MacBook.',
      'Inscreva-se grátis com Google ou Gmail para ouvir sem limites no iPhone, Android, Web e MacBook.',
      'Iscriviti gratis con Google o Gmail per ascoltare musica senza limiti su iPhone, Android, Web e MacBook.',
      'Zarejestruj się za darmo przez Google lub Gmail, aby słuchać bez ograniczeń na iPhone, Android, Web i MacBook.',
      'iPhone, Android, Web ve MacBook’ta sınırsız müzik dinlemek için Google veya Gmail ile ücretsiz kaydol.',
      'GoogleまたはGmailで無料登録して、iPhone・Android・Web・MacBookで無制限に音楽を聴こう。',
      'Google 또는 Gmail로 무료 가입하고 iPhone, Android, 웹, MacBook에서 무제한으로 감상하세요.'
    ],
    'Ночная': ['Midnight', 'Нічна', 'Mitternacht', 'Minuit', 'Medianoche', 'Meia-noite', 'Mezzanotte', 'Nocny', 'Gece', 'ミッドナイト', '미드나잇'],
    'Тёмная': ['Dark', 'Темна', 'Dunkel', 'Sombre', 'Oscuro', 'Escuro', 'Scuro', 'Ciemny', 'Koyu', 'ダーク', '다크'],
    'Графит': ['Graphite', 'Графіт', 'Graphit', 'Graphite', 'Grafito', 'Grafite', 'Grafite', 'Grafit', 'Grafit', 'グラファイト', '그래파이트'],
    'Светлая': ['Light', 'Світла', 'Hell', 'Clair', 'Claro', 'Claro', 'Chiaro', 'Jasny', 'Açık', 'ライト', '라이트'],
    'Гостевой режим': ['Guest mode', 'Гостьовий режим', 'Gastmodus', 'Mode invité', 'Modo invitado', 'Modo visitante', 'Modalità ospite', 'Tryb gościa', 'Misafir modu', 'ゲストモード', '게스트 모드'],
    'Закрыть': ['Close', 'Закрити', 'Schließen', 'Fermer', 'Cerrar', 'Fechar', 'Chiudi', 'Zamknij', 'Kapat', '閉じる', '닫기'],
    'Копировать': ['Copy', 'Копіювати', 'Kopieren', 'Copier', 'Copiar', 'Copiar', 'Copia', 'Kopiuj', 'Kopyala', 'コピー', '복사'],
    'Новые релизы': ['New Releases', 'Нові релізи', 'Neuerscheinungen', 'Nouvelles sorties', 'Nuevos lanzamientos', 'Novos lançamentos', 'Nuove uscite', 'Nowe wydania', 'Yeni Çıkanlar', 'ニューリリース', '최신 발매'],
    'Популярные альбомы и синглы': ['Popular albums and singles', 'Популярні альбоми та сингли', 'Beliebte Alben und Singles', 'Albums et singles populaires', 'Álbumes y sencillos populares', 'Álbuns e singles populares', 'Album e singoli popolari', 'Popularne albumy i single', 'Popüler albümler ve tekliler', '人気のアルバムとシングル', '인기 앨범 및 싱글'],
    'Что нового': ['What’s New', 'Що нового', 'Neuigkeiten', 'Nouveautés', 'Novedades', 'Novidades', 'Novità', 'Co nowego', 'Yenilikler', '最新情報', '새로운 소식'],
    'Сообщество': ['Friend Activity', 'Спільнота', 'Freunde-Aktivität', 'Activité des amis', 'Actividad', 'Atividade', 'Attività', 'Znajomi', 'Arkadaşlar', 'フレンド', '친구 활동'],
    'Друзья и сообщество': ['Friend Activity', 'Друзі та спільнота', 'Freunde-Aktivität', 'Activité des amis', 'Actividad de amigos', 'Atividade de amigos', 'Attività degli amici', 'Aktywność znajomych', 'Arkadaş Etkinliği', 'フレンドのアクティビティ', '친구 활동'],
    'Гость': ['Guest', 'Гість', 'Gast', 'Invité', 'Invitado', 'Visitante', 'Ospite', 'Gość', 'Misafir', 'ゲスト', '게스트'],
    'Войди через Google или Gmail для прослушивания': ['Sign in with Google or Gmail to listen', 'Увійди через Google або Gmail для прослуховування', 'Melde dich mit Google oder Gmail an', 'Connectez-vous avec Google ou Gmail', 'Inicia sesión con Google o Gmail', 'Entre com Google ou Gmail', 'Accedi con Google o Gmail', 'Zaloguj się przez Google lub Gmail', 'Dinlemek için Google veya Gmail ile giriş yap', 'GoogleまたはGmailでログインして再生', 'Google 또는 Gmail로 로그인하여 감상하세요'],
    'Войти в аккаунт': ['Log in', 'Увійти в акаунт', 'Anmelden', 'Se connecter', 'Iniciar sesión', 'Entrar', 'Accedi', 'Zaloguj się', 'Giriş yap', 'ログイン', '로그인'],
    'Доступно 12 языков · сохраняется автоматически': ['12 languages available · saved automatically', 'Доступно 12 мов · зберігається автоматично', '12 Sprachen verfügbar · automatisch gespeichert', '12 langues disponibles · enregistré automatiquement', '12 idiomas disponibles · guardado automático', '12 idiomas disponíveis · salvo automaticamente', '12 lingue disponibili · salvato automaticamente', '12 języków · zapisywane automatycznie', '12 dil mevcut · otomatik kaydedilir', '12言語に対応 · 自動保存', '12개 언어 지원 · 자동 저장'],
    'Офлайн-кэш, проверка SHA-256 и официальные релизы': ['Offline cache, SHA-256 verification & official releases', 'Офлайн-кеш, перевірка SHA-256 та офіційні релізи', 'Offline-Cache, SHA-256-Prüfung & offizielle Releases', 'Cache hors ligne, vérification SHA-256 et versions officielles', 'Caché sin conexión, verificación SHA-256 y lanzamientos', 'Cache offline, verificação SHA-256 e lançamentos', 'Cache offline, verifica SHA-256 e rilasci ufficiali', 'Pamięć offline, weryfikacja SHA-256 i oficjalne wydania', 'Çevrimdışı önbellek, SHA-256 doğrulama ve sürümler', 'オフラインキャッシュ・SHA-256検証・公式リリース', '오프라인 캐시, SHA-256 검증 및 공식 릴리스'],
    'Исполнитель': ['Artist', 'Виконавець', 'Künstler', 'Artiste', 'Artista', 'Artista', 'Artista', 'Wykonawca', 'Sanatçı', 'アーティスト', '아티스트'],
    'Твоя музыка ждёт': ['Your music awaits', 'Твоя музика чекає', 'Deine Musik wartet', 'Votre musique vous attend', 'Tu música te espera', 'Sua música espera', 'La tua musica ti aspetta', 'Twoja muzyka czeka', 'Müziğin seni bekliyor', '音楽が待っています', '음악이 기다리고 있어요'],
    'Выбери трек из медиатеки': ['Choose a track from your library', 'Вибери трек з медіатеки', 'Wähle einen Titel aus deiner Bibliothek', 'Choisissez un titre', 'Elige una canción', 'Escolha uma faixa', 'Scegli un brano', 'Wybierz utwór z biblioteki', 'Kitaplıktan bir parça seç', 'ライブラリから曲を選択', '라이브러리에서 트랙 선택']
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
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_CODES.has(saved)) currentLang = saved;
  } catch {}

  const textOriginals = new WeakMap();
  let observer = null;
  let applying = false;
  let rafQueued = false;

  function getLang() {
    return currentLang;
  }

  function getLanguageMeta(code = currentLang) {
    return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
  }

  function translateString(raw, lang = currentLang) {
    if (!raw || typeof raw !== 'string') return raw;
    if (lang === 'ru' || !DICT[lang]) return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;

    const map = DICT[lang];
    const exact = map.get(trimmed);
    if (exact) {
      return raw.replace(trimmed, exact);
    }

    // Dynamic prefix patterns (e.g. "Только для тебя, Stevsone", "Воспроизведение на другом устройстве · ...")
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
      const prefix = { en: 'Your ID: ', uk: 'Твій ID: ', de: 'Deine ID: ', fr: 'Votre ID : ', es: 'Tu ID: ', pt: 'Seu ID: ', it: 'Il tuo ID: ', pl: 'Twoje ID: ', tr: 'Kimliğin: ', ja: 'あなたのID: ', ko: '내 ID: ' }[lang] || 'ID: ';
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
        // Only adopt as new canonical RU text if it wasn't produced by any of our translations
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
    const sel = document.getElementById('stLanguageSelect');
    if (sel && sel.value !== currentLang) sel.value = currentLang;
    document.documentElement.lang = currentLang;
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
    const clean = String(code || '').trim().toLowerCase();
    if (!VALID_CODES.has(clean)) return false;
    currentLang = clean;
    try {
      localStorage.setItem(STORAGE_KEY, clean);
    } catch {}
    applyTranslations(document.body);
    window.dispatchEvent(new CustomEvent('stevsmedia:lang-changed', { detail: { code: clean, meta: getLanguageMeta(clean) } }));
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

  function ensureLanguageDialog() {
    let dlg = document.getElementById('langPickerDialog');
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = 'langPickerDialog';
    dlg.className = 'glass-dialog lang-picker-dialog';
    dlg.innerHTML = `
      <div class="dialog-card lang-dialog-card">
        <button type="button" class="dialog-close" id="langDialogClose" aria-label="Закрыть">×</button>
        <p class="eyebrow">STEVSMEDIA · LANGUAGE</p>
        <h2 id="langDialogTitle">Выберите язык</h2>
        <p class="lang-dialog-sub">Выбери язык приложения — переводится весь интерфейс</p>
        <div class="lang-grid" id="langPickerGrid" data-no-i18n="true"></div>
      </div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('#langDialogClose')?.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    return dlg;
  }

  function openLanguageModal() {
    const dlg = ensureLanguageDialog();
    const grid = dlg.querySelector('#langPickerGrid');
    if (grid) {
      grid.innerHTML = LANGUAGES.map(
        (l) => `
          <button type="button" class="lang-option-card ${l.code === currentLang ? 'selected' : ''}" data-pick-lang="${l.code}">
            <b>${l.native}</b>
            <small>${l.name} · ${l.region}</small>
          </button>`
      ).join('');
      grid.querySelectorAll('[data-pick-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = btn.dataset.pickLang;
          setLang(next);
          dlg.close();
          if (typeof window.toast === 'function') {
            const meta = getLanguageMeta(next);
            window.toast(`${meta.native} (${meta.code.toUpperCase()})`);
          }
        });
      });
    }
    applyTranslations(dlg);
    if (!dlg.open) dlg.showModal();
  }

  function bindTriggers() {
    document.getElementById('sidebarLangPickerBtn')?.addEventListener('click', openLanguageModal);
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
