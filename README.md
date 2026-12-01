# StevsMedia

Нативный десктопный музыкальный плеер **StevsMedia** в эстетике `Dark Obsidian Glass` для **macOS** (Apple Silicon `M1–M4` и Intel `x64` — Universal `.dmg`).

## 1. Скачать готовое приложение для Mac

Актуальный установщик `StevsMedia.dmg` всегда публикуется в разделе **GitHub Releases**:
👉 https://github.com/stevsone/StevsMedia/releases/latest

Обновлять приложение по запросу можно прямо из меню macOS **`StevsMedia → Проверить обновления…`** или в **Настройки → Обновления из GitHub**.

## 2. Локальный запуск и сборка из исходников

Требуется **Node.js 22+**:

```bash
npm ci
npm start
```

Сборка установщика `.dmg`:

```bash
npm run build:mac
```

Готовые файлы в `dist/`:
- `dist/StevsMedia-*-universal.dmg` (и `dist/StevsMedia.dmg`)
- `dist/StevsMedia-*-universal-mac.zip`
- Отдельные архитектуры: `npm run build:mac:arm64` / `npm run build:mac:x64`.

## 3. Автосборка на GitHub Actions

При каждом `push` в ветку `main` (или теге `v*`) workflow [`.github/workflows/build-mac.yml`](.github/workflows/build-mac.yml) собирает универсальный `.dmg` на `macos-latest` и обновляет **GitHub Releases → Latest**.

## 4. Первый запуск на MacBook (если появится предупреждение Gatekeeper)

Подробная памятка также лежит в файле [HOW_TO_INSTALL_MAC.txt](HOW_TO_INSTALL_MAC.txt):

1. Открой `StevsMedia.dmg` и перетащи `StevsMedia.app` в папку **Программы (`Applications`)**.
2. Для неподписанной сборки выполни один раз в Терминале:
   ```bash
   xattr -cr /Applications/StevsMedia.app
   ```
   После этого **StevsMedia** открывается как обычное приложение.
