# StevsMedia Mobile (iPhone & Android)

Мобильное приложение **StevsMedia** в фирменном стиле *Dark Frosted Glassmorphism* с полной синхронизацией концепции и функций с macOS-версией:
- Фоновое воспроизведение аудио (`expo-audio`) + управление на экране блокировки iOS/Android
- Все встроенные треки, обложки, флагманский артист **BONES** с живым счётчиком слушателей
- Страницы релизов со всеми 5 версиями (`Original`, `Sped Up`, `Slowed`, `Super Slowed`, `Ultra Slowed`)
- Умное перемешивание (3 режима), Повтор (3 режима), Crossfade (1–12 сек), Очередь и История
- **StevsMedia Connect** (переключение между iPhone/Android, MacBook и Web)
- Плейлисты (`Montagem` + создание своих), строгое разделение лайков и плейлистов, скрытие треков
- Вход/регистрация внутри приложения, сопряжение по QR-коду с MacBook и 2FA (TOTP)
- Импорт собственных `.mp3` / аудиофайлов с телефона

---

## Как установить на iPhone и Android (себе и другу)

### Способ 1. Самый быстрый и бесплатный (через Expo Go — работает прямо сейчас на iPhone и Android)
1. Ты и твой друг ставите бесплатное приложение **Expo Go** из App Store (iPhone) или Google Play (Android).
2. На MacBook в терминале запускаешь:
   ```bash
   cd /Users/stevsone/Desktop/MusiApp/mobile
   npx expo start --tunnel
   ```
3. В терминале появится QR-код (и ссылка `exp://...`):
   - Ты сканируешь его камерой iPhone — открывается полноценное нативное приложение StevsMedia.
   - Отправляешь другу скриншот QR-кода или ссылку `exp://...` — друг открывает на своём iPhone или Android с любой точки мира!

### Способ 2. Иконка прямо на экране «Домой» iPhone без App Store и без \$99 (PWA / Web App)
1. Собирается статическая мобильная версия:
   ```bash
   cd /Users/stevsone/Desktop/MusiApp/mobile
   npx expo export --platform web
   ```
2. После публикации на **GitHub Pages** (`https://stevsone.github.io/StevsMedia/`):
   - Открываешь ссылку в **Safari** на iPhone (или Chrome на Android).
   - Нажимаешь **Поделиться** (квадрат со стрелкой вверх) → **«На экран „Домой“»**.
   - На рабочем столе появляется фирменная иконка `SM` StevsMedia — открывается на весь экран без адресной строки браузера, и другу достаточно просто скинуть ссылку!

### Способ 3. Полноценный нативный установщик `.apk` (Android) и TestFlight `.ipa` (iPhone)
Используется бесплатный облачный сборщик Expo (**EAS Build**, конфигурация уже готова в `eas.json`):
- **Android (`.apk` файл для отправки другу — бесплатно):**
  ```bash
  npx eas login
  npx eas build -p android --profile preview
  ```
  Через 5–10 минут EAS даст прямую ссылку на `.apk` — друг скачивает и устанавливает на любой Android.
- **iPhone (TestFlight — до 10 000 тестеров, или Ad-Hoc):**
  ```bash
  npx eas build -p ios --profile production
  npx eas submit -p ios
  ```
  *(Для TestFlight и официального `.ipa` Apple требует аккаунт Apple Developer Program — \$99/год. Без него на iPhone бесплатно работают Способ 1 через Expo Go и Способ 2 через Safari → На экран «Домой».)*
