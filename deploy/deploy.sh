#!/usr/bin/env bash
# StudEx Media Vault - one-shot deploy to a Linux VM
set -euo pipefail

APP_DIR="${APP_DIR:-/srv/media-vault}"
PORT="${PORT:-3000}"

echo "==> Installing system packages"
if command -v apt-get >/dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y python3 python3-pip ffmpeg curl wget aria2 yt-dlp
elif command -v dnf >/dev/null 2>&1; then
  sudo dnf install -y python3 python3-pip ffmpeg curl wget aria2 yt-dlp
else
  echo "!! Unsupported package manager - install python3 ffmpeg aria2 yt-dlp manually"
fi

echo "==> Installing python deps"
sudo pip3 install --break-system-packages -r requirements.txt 2>/dev/null \
  || sudo pip3 install -r requirements.txt

echo "==> Copying app to ${APP_DIR}"
sudo mkdir -p "${APP_DIR}/templates" "${APP_DIR}/library" "${APP_DIR}/incoming"
sudo cp app.py "${APP_DIR}/app.py"
sudo cp templates/index.html "${APP_DIR}/templates/index.html"
sudo chmod +x "${APP_DIR}/app.py"

echo "==> Installing systemd unit"
sudo cp deploy/studex-media-vault.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now studex-media-vault

echo "==> Health check"
sleep 3
curl -fsS "http://127.0.0.1:${PORT}/api/health" && echo
echo "==> Done. Logs: journalctl -u studex-media-vault -f"
