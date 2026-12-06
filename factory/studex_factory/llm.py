"""The brain. Mistral's chat API (OpenAI-style tool calling), or a free local Ollama model."""
from __future__ import annotations

import httpx

from .config import settings


class LLMError(RuntimeError):
    pass


def chat(messages: list[dict], tools: list[dict] | None = None) -> dict:
    """Returns one assistant message: {"role": "assistant", "content": str, "tool_calls": [...]?}"""
    if settings.llm_provider == "ollama":
        url = f"{settings.ollama_url}/api/chat"
        payload = {"model": settings.ollama_model, "messages": messages, "stream": False}
        if tools:
            payload["tools"] = tools
        r = httpx.post(url, json=payload, timeout=120)
        if r.status_code >= 400:
            raise LLMError(f"ollama {r.status_code}: {r.text[:300]}")
        msg = r.json()["message"]
        # Ollama returns arguments as a dict; normalise to the OpenAI shape
        for i, call in enumerate(msg.get("tool_calls") or []):
            call.setdefault("id", f"call_{i}")
            fn = call["function"]
            if not isinstance(fn.get("arguments"), str):
                import json
                fn["arguments"] = json.dumps(fn.get("arguments") or {})
        return msg

    if not settings.mistral_api_key:
        raise LLMError("MISTRAL_API_KEY is not set (put it in factory/.env) or set LLM_PROVIDER=ollama")
    payload = {"model": settings.mistral_model, "messages": messages, "temperature": 0.4}
    if tools:
        payload["tools"] = tools
        payload["tool_choice"] = "auto"
    r = httpx.post("https://api.mistral.ai/v1/chat/completions", json=payload, timeout=120,
                   headers={"Authorization": f"Bearer {settings.mistral_api_key}"})
    if r.status_code >= 400:
        raise LLMError(f"mistral {r.status_code}: {r.text[:300]}")
    return r.json()["choices"][0]["message"]
