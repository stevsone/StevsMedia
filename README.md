# StevsMedia (Beta)

Нативный десктопный музыкальный плеер **StevsMedia** в эстетике `Dark Frosted Glassmorphism` для **macOS** (Apple Silicon `M1–M4` и Intel `x64` — Universal `.dmg`) и веб-браузера.

## 1. Локальный запуск (macOS)

Требуется **Node.js 22+**:

```bash
npm ci
npm run dev
```

Веб-версия: `python3 serve.py` → `http://localhost:8000`.

## 2. Локальная сборка установщика `.dmg`

```bash
npm run build:mac
```

Готовые файлы в `dist/`:
- `dist/StevsMedia-1.0.0-universal.dmg` (и копия `dist/StevsMedia.dmg`)
- `dist/StevsMedia-1.0.0-universal-mac.zip`
- Отдельные архитектуры: `npm run build:mac:arm64` / `npm run build:mac:x64`.

## 3. Выпуск релиза и автосборка `.dmg` на GitHub (в 2 команды)

```bash
git tag v1.0.0
git push origin v1.0.0
```

Workflow [`.github/workflows/build-mac.yml`](.github/workflows/build-mac.yml) соберёт универсальный `.dmg` на `macos-latest` и опубликует его в **GitHub Releases** и **Actions → Artifacts**.

## 4. Установка бета-версии на MacBook друга (обход macOS Gatekeeper)

Подробная памятка также лежит в файле [HOW_TO_INSTALL_MAC.txt](HOW_TO_INSTALL_MAC.txt):

1. Открой `StevsMedia.dmg` и перетащи `StevsMedia.app` в папку **Программы (`Applications`)**.
2. Если при первом запуске macOS напишет «Файл повреждён» или «Неизвестный разработчик», выполни в Терминале одну команду:
   ```bash
   xattr -cr /Applications/StevsMedia.app
   ```
   После этого открой **StevsMedia** как обычное приложение.
