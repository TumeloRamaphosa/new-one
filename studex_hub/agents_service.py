"""Simple web (and Discord) agent chat — role prompts from roster, optional Ollama replies."""
from __future__ import annotations

import threading

from . import llm
from .config import FACTORY_ROOT
from .roster import AgentInfo, load_roster

_hist_lock = threading.Lock()
_histories: dict[str, list[dict]] = {}
_roster = load_roster()

HOUSE = """You are a Studex Group agent in the home hub. Answer in short, plain sentences.
No secrets, tokens, or private client data. Lead with the answer. No markdown tables."""


def list_agents() -> list[dict]:
    return [
        {"id": a.id, "name": a.name, "role": a.role, "reports_to": a.reports_to}
        for a in _roster.values()
    ]


def _system(agent: AgentInfo) -> str:
    return f"{HOUSE}\n\nYou are {agent.name} ({agent.id}). Role: {agent.role}\nYou report to {agent.reports_to}."


def agent_ids() -> set[str]:
    return set(_roster.keys())


def chat(agent_id: str, user_text: str, speaker: str = "visitor") -> tuple[dict, int]:
    user_text = (user_text or "").strip()
    if not user_text:
        return {"error": "message required"}, 400
    agent = _roster.get(agent_id)
    if not agent:
        return {"error": "unknown agent"}, 404

    key = f"{agent_id}:{speaker}"
    with _hist_lock:
        hist = _histories.setdefault(key, [])

    messages = [{"role": "system", "content": _system(agent)}, *hist[-10:], {"role": "user", "content": user_text}]
    mode = "ollama"
    try:
        if llm.ollama_reachable():
            reply = llm.chat(messages)
        else:
            raise llm.LLMUnavailable("unreachable")
    except llm.LLMUnavailable:
        mode = "stub"
        reply = (
            f"{agent.name} here. I would answer with a local model, but Ollama is not running at the configured "
            f"endpoint. Set OLLAMA_URL and OLLAMA_MODEL, start Ollama, then try again.\n\n"
            f"You asked: {user_text[:500]}"
        )

    with _hist_lock:
        hist.append({"role": "user", "content": user_text})
        hist.append({"role": "assistant", "content": reply})
        if len(hist) > 24:
            del hist[:-24]

    return {
        "agent_id": agent_id,
        "agent_name": agent.name,
        "reply": reply,
        "mode": mode,
        "factory_linked": FACTORY_ROOT.is_dir(),
    }, 200