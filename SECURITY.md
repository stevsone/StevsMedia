# Политика безопасности StevsMedia

## Многоуровневая защита платформы

1. **Изоляция десктопного приложения (Electron macOS & Windows)**
   - Все окна (`BrowserWindow` основного плеера и Menu Bar мини-плеера) работают с `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, `allowRunningInsecureContent: false`, `webviewTag: false`, `navigateOnDragDrop: false`.
   - Запрещены навигация (`will-navigate`) и всплывающие окна (`setWindowOpenHandler`), внешние ссылки разрешены строго по `https://`.
   - Все IPC-вызовы (`ipcMain.handle` / `ipcMain.on`) проверяют происхождение вызывающего фрейма (`isTrustedAppFrame`), блокируя обращения из сторонних контекстов.
   - Опасные системные разрешения ОС (камера, микрофон, геолокация, USB, HID, захват экрана) запрещены по умолчанию через `setPermissionRequestHandler`.
   - Локальное хранилище профиля (`stevsmedia-auth-store.json`) шифруется системным хранилищем ключей (`safeStorage`: macOS Keychain / Windows DPAPI) с правами доступа `0600`.
   - Автообновление скачивает файлы **только** с официального репозитория `https://github.com/stevsone/StevsMedia/releases/download/` по HTTPS (с проверкой каждого редиректа) и автоматически сверяет криптографическую контрольную сумму **SHA-256** по `SHA256SUMS.txt` перед открытием файла.
   - Локальный OAuth callback-сервер слушает только `127.0.0.1`, проверяет `Origin` и 256-битный одноразовый `X-StevsMedia-Nonce` (защита от CSRF), экранирует HTML и ограничивает размер тела запроса.

2. **Защита веба и интерфейса (XSS / CSP / Service Worker)**
   - Жёсткая `Content-Security-Policy` (`script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`) в `index.html`, `electron/menubar.html` и на уровне Electron-сессии полностью блокирует встроенные инъекции скриптов и `eval()`.
   - Заголовок `Referrer-Policy: no-referrer` защищает от утечки токенов и параметров URL.
   - Все пользовательские URL (аватары, обложки, ссылки релизов) проходят строгую валидацию схемы (`https://`, `./`, `blob:`, `data:image/(png|jpeg|webp|gif);base64,`) и HTML-экранирование.
   - Пароли (при локальном резервном хранении) хэшируются через `PBKDF2-SHA256` (100 000 итераций со случайной солью) и проверяются в постоянном времени. Клиентские OAuth-секреты никогда не хранятся в приложении или репозитории.
   - `service-worker.js` кэширует только `GET`-ответы `basic` своего домена и никогда не кэширует запросы с `Authorization` или `/auth/`.

3. **Защита облачной базы (Supabase RLS + Constraints)**
   - Доступ ролей `anon` и `public` полностью отозван (`REVOKE ALL`) на всех пользовательских таблицах (`user_library`, `user_devices`, `playback_state`).
   - Включён Row Level Security (`auth.uid() = user_id`) для каждого пользователя — один аккаунт физически не может прочитать или изменить данные другого.
   - На уровне PostgreSQL действуют строгие `CHECK`-ограничения на допустимые команды Connect, размеры плейлистов, длину строк и диапазоны значений (защита от DoS и мусорных инъекций).
   - Секреты Google OAuth хранятся исключительно на стороне сервера Supabase.

4. **Контроль целостности и автоматический аудит CI/CD**
   - Каждая публикация релизов (macOS `.dmg`/`.zip`, Windows `.exe`, Android `.apk`) сопровождается файлами `SHA256SUMS.txt` / `.sha256`.
   - Workflow `.github/workflows/security-audit.yml` на каждом коммите и еженедельно проверяет репозиторий на утечки секретов, опасные флаги Electron/JS, наличие CSP, синтаксис, TypeScript и уязвимости `npm audit`.

## Проверка контрольной суммы установщика

**macOS / Linux:**
```bash
shasum -a 256 StevsMedia.dmg
```

**Windows (PowerShell):**
```powershell
Get-FileHash StevsMedia-Setup.exe -Algorithm SHA256
```

Сравните полученный хэш со строкой в файле `SHA256SUMS.txt` на странице [GitHub Releases](https://github.com/stevsone/StevsMedia/releases/latest).
