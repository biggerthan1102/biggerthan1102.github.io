#!/usr/bin/env bash
# 本地预览（纯静态，无需构建）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
# 默认 8790；可传参覆盖，例如 ./serve.sh 3000
PORT="${1:-8790}"
cd "$ROOT"
echo "本地预览: http://127.0.0.1:${PORT}/"
echo "按 Ctrl+C 停止"
exec python3 -m http.server "$PORT" --bind 127.0.0.1