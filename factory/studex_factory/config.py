"""Settings, read from the environment (see ../.env.example). No keys ever live in the repo."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

FACTORY_ROOT = Path(__file__).resolve().parent.parent


def _load_dotenv() -> None:
    env = FACTORY_ROOT / ".env"
    if not env.exists():
        return
    for line in env.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv()


@dataclass
class Settings:
    # Brain: Mistral (API key) with a free local Ollama fallback
    llm_provider: str = os.getenv("LLM_PROVIDER", "mistral")  # mistral | ollama
    mistral_api_key: str = os.getenv("MISTRAL_API_KEY", "")
    mistral_model: str = os.getenv("MISTRAL_MODEL", "mistral-large-latest")
    ollama_url: str = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
    ollama_model: str = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")

    # Second brain: the existing StudEx Brain Obsidian vault (a git checkout)
    vault_path: Path = Path(os.getenv("VAULT_PATH", str(FACTORY_ROOT / "vault"))).expanduser()
    vault_repo: str = os.getenv("VAULT_REPO", "")  # e.g. git@github.com:TumeloRamaphosa/<studex-brain>.git
    vault_auto_push: bool = os.getenv("VAULT_AUTO_PUSH", "false").lower() == "true"
    agents_dir: str = os.getenv("VAULT_AGENTS_DIR", "Agents")
    inbox_dir: str = os.getenv("VAULT_INBOX_DIR", "Inbox")

    # Voice: free open source by default
    stt_provider: str = os.getenv("STT_PROVIDER", "whisper")  # whisper (local) | voxtral (Mistral API)
    whisper_model: str = os.getenv("WHISPER_MODEL", "base")
    piper_bin: str = os.getenv("PIPER_BIN", "piper")
    piper_voices_dir: Path = Path(os.getenv("PIPER_VOICES_DIR", str(FACTORY_ROOT / "voices"))).expanduser()

    # Tools
    agent_reach_bin: str = os.getenv("AGENT_REACH_BIN", "agent-reach")
    max_tool_rounds: int = int(os.getenv("MAX_TOOL_ROUNDS", "4"))

    host: str = os.getenv("FACTORY_HOST", "127.0.0.1")  # private by default
    port: int = int(os.getenv("FACTORY_PORT", "3100"))
    roster_file: Path = field(default_factory=lambda: FACTORY_ROOT / "agents.yaml")


settings = Settings()
