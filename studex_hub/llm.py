"""Chat completion via a local Ollama-compatible endpoint."""
from __future__ import annotations

import requests

from .config import OLLAMA_MODEL, OLLAMA_TIMEOUT, OLLAMA_URL


class LLMUnavailable(Exception):
    pass


def ollama_reachable() -> bool:
    try:
        r = requests.get(f"{OLLAMA_URL}/api/tags", timeout=3)
        return r.status_code == 200
    except requests.RequestException:
        return False


def chat(messages: list[dict]) -> str:
    url = f"{OLLAMA_URL}/api/chat"
    payload = {"model": OLLAMA_MODEL, "messages": messages, "stream": False}
    try:
        r = requests.post(url, json=payload, timeout=OLLAMA_TIMEOUT)
    except requests.RequestException as e:
        raise LLMUnavailable(
            f"No local model at {OLLAMA_URL}. Start Ollama or set OLLAMA_URL / OLLAMA_MODEL."
        ) from e
    if r.status_code >= 400:
        raise LLMUnavailable(f"Ollama returned {r.status_code}: {r.text[:200]}")
    msg = r.json().get("message") or {}
    content = (msg.get("content") or "").strip()
    if not content:
        raise LLMUnavailable("Ollama returned an empty reply.")
    return content