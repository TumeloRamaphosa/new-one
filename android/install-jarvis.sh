#!/usr/bin/env bash
# Install Jarvis StudEx APK to a USB-connected Android device via adb.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VERSION="${JARVIS_VERSION:-jarvis-v1.1.0}"
BASE="https://github.com/TumeloRamaphosa/TumeloRamaphosa/releases/download/${VERSION}"
APK="$ROOT/jarvis-release.apk"
SUM="$ROOT/jarvis-release.apk.sha256"

if ! command -v adb >/dev/null 2>&1; then
  echo "adb not found. macOS: brew install android-platform-tools" >&2
  exit 1
fi

curl -fL "${BASE}/jarvis-release.apk" -o "$APK"
curl -fL "${BASE}/jarvis-release.apk.sha256" -o "$SUM"

if command -v shasum >/dev/null 2>&1; then
  ( cd "$ROOT" && shasum -a 256 -c "$(basename "$SUM")" )
elif command -v sha256sum >/dev/null 2>&1; then
  ( cd "$ROOT" && sha256sum -c "$(basename "$SUM")" )
else
  echo "WARN: no shasum/sha256sum — skipping checksum"
fi

adb devices
adb install -r "$APK"
echo "OK: Jarvis installed (${VERSION})"