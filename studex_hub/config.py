"""Environment-backed settings for the Studex home app. No secrets in the repo."""
from __future__ import annotations

import os
from pathlib import Path

APP_ROOT = Path(__file__).resolve().parent.parent
FACTORY_ROOT = APP_ROOT / "factory"
ROSTER_FILE = FACTORY_ROOT / "agents.yaml"


def _truthy(name: str, default: str = "false") -> bool:
    return os.getenv(name, default).strip().lower() in ("1", "true", "yes", "on")


HOST = os.getenv("STUDEX_HOST", os.getenv("HOST_BIND", "127.0.0.1"))

# Local LLM (Ollama-compatible OpenAI chat API or native /api/chat)
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")
OLLAMA_TIMEOUT = int(os.getenv("OLLAMA_TIMEOUT", "90"))

# Discord — off unless explicitly enabled and a token is set
DISCORD_ENABLED = _truthy("DISCORD_ENABLED", "false")
DISCORD_BOT_TOKEN = os.getenv("DISCORD_BOT_TOKEN", "")
DISCORD_CHANNEL_ID = os.getenv("DISCORD_CHANNEL_ID", "")
DISCORD_DEFAULT_AGENT = os.getenv("DISCORD_DEFAULT_AGENT", "gamer")