#!/usr/bin/env bash
# One-shot setup on a Linux VM (Debian/Ubuntu). Run from the factory folder: ./scripts/install.sh
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p logs
python3 -m venv .venv
. .venv/bin/activate
pip install -U pip
pip install -r requirements.txt
pip install -r requirements-voice.txt || echo "voice extras failed; text chat still works"
agent-reach setup || true
agent-reach skill link "$PWD/skills" || true   # keep the Agent Reach skill linked for Claude Code / Hermes too
./scripts/get-voices.sh || echo "voices download failed; the browser's own voice is the fallback"
[ -f .env ] || cp .env.example .env
echo
echo "Next: edit factory/.env (MISTRAL_API_KEY, VAULT_PATH or VAULT_REPO), then:"
echo "  . .venv/bin/activate && python -m studex_factory serve"
