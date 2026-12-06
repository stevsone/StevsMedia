FROM node:22-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg python3 ca-certificates curl \
  && curl -L -o /usr/local/bin/yt-dlp https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp \
  && chmod a+rx /usr/local/bin/yt-dlp \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY bones-catalog.js /app/bones-catalog.js
COPY telegram-bot/package.json telegram-bot/package-lock.json /app/telegram-bot/
WORKDIR /app/telegram-bot
RUN npm ci --omit=dev

COPY telegram-bot /app/telegram-bot

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV AUTO_TUNNEL=false
ENV YTDLP_PATH=/usr/local/bin/yt-dlp
ENV FFMPEG_PATH=/usr/bin/ffmpeg
EXPOSE 4380

CMD ["node", "index.js"]
