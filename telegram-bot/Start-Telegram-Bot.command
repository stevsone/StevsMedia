#!/bin/bash
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
echo "🚀 Запуск StevsMedia Telegram Bot (@StevsMedia_bot)..."
exec node index.js
