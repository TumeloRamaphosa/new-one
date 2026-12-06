#!/usr/bin/env bash
# Download the free Piper voices used in agents.yaml into ./voices
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p voices
BASE="https://huggingface.co/rhasspy/piper-voices/resolve/main"
voices=(
  "en/en_GB/alba/medium/en_GB-alba-medium"
  "en/en_US/ryan/medium/en_US-ryan-medium"
  "en/en_US/joe/medium/en_US-joe-medium"
  "en/en_US/amy/medium/en_US-amy-medium"
  "en/en_US/lessac/medium/en_US-lessac-medium"
  "en/en_GB/northern_english_male/medium/en_GB-northern_english_male-medium"
  "en/en_US/hfc_male/medium/en_US-hfc_male-medium"
)
for v in "${voices[@]}"; do
  name="$(basename "$v")"
  [ -f "voices/$name.onnx" ] && continue
  echo "→ $name"
  curl -fsSL "$BASE/$v.onnx" -o "voices/$name.onnx"
  curl -fsSL "$BASE/$v.onnx.json" -o "voices/$name.onnx.json"
done
echo "voices ready in ./voices"
