#!/bin/bash
set -e
if [ -z "$1" ]; then
  echo "Usage: bash deploy.sh user@server [port]"
  exit 1
fi
PORT="${2:-80}"
cd "$(dirname "$0")"
rsync -az --delete --exclude bin --exclude obj --exclude .playwright-mcp ./ "$1:curves-game/"
ssh "$1" "cd curves-game && PORT=$PORT docker compose up -d --build"
echo "Ready: http://${1#*@}:$PORT"
