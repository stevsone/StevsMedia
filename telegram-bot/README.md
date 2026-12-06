# StevsMedia Telegram Bot & Mini App

Полноценный Telegram-бот (`@StevsMedia_bot`) + Telegram Mini App, объединяющий:
- **Загрузчик в стиле `deviload`** (`yt-dlp` + `ffmpeg`): скачивание аудио MP3 с обложкой и тегами по ссылке с **YouTube**, **YouTube Music**, **SoundCloud** (отдельные треки и целые плейлисты), TikTok, Bandcamp, Mixcloud, Audiomack и 1000+ сайтов + авто-подбор треков по ссылкам Spotify.
- **Опыт в стиле `TgSoundBot`**: поиск по названию прямо в чате и внутри Telegram Mini App (`https://stevsone.github.io/StevsMedia/tg/`), моментальная отправка MP3 в чат, кнопка `StevsMedia` внизу слева, карточка **«Итоги 2026 🔥»**.
- **Плейлисты + синхронизация с StevsMedia**: создание своих плейлистов в боте, скачивание целых плейлистов в чат, вход через **Gmail / Google** (Supabase) с синхронизацией любимых треков и плейлистов между Telegram, ПК, сайтом и телефоном.

## Быстрый запуск локально

1. Скопируй `.env.example` → `.env` и вставь токен от `@BotFather`.
2. Убедись, что установлены `node >= 20`, `yt-dlp` и `ffmpeg`.
3. Запусти:
   ```bash
   cd telegram-bot
   npm start
   ```

## Деплой 24/7 (Docker / Railway / Render / VPS)

```bash
docker build -f telegram-bot/Dockerfile -t stevsmedia-tg-bot .
docker run -d --name stevsmedia-tg-bot --restart unless-stopped \
  --env-file telegram-bot/.env \
  -v $(pwd)/telegram-bot/data:/app/telegram-bot/data \
  stevsmedia-tg-bot
```
