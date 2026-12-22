"""Web and Discord agent chat — delegates to the single OS Model Bridge."""
from __future__ import annotations

import json
import threading
from pathlib import Path

from .config import FACTORY_ROOT

ROOT = Path(__file__).resolve().parent.parent
AGENTS_FILE = ROOT / "model-bridge" / "agents.json"

_hist_lock = threading.Lock()
_histories: dict[str, list[dict]] = {}
_agent_map: dict[str, dict] | None = None


def _load_agents() -> dict[str, dict]:
    global _agent_map
    if _agent_map is not None:
        return _agent_map
    data = json.loads(AGENTS_FILE.read_text(encoding="utf-8"))
    if isinstance(data, dict):
        items = data.get("agents", [])
    else:
        items = data
    _agent_map = {a["id"]: a for a in items}
    return _agent_map


def list_agents() -> list[dict]:
    agents = _load_agents()
    return [
        {
            "id": a["id"],
            "name": a["name"],
            "role": a.get("title") or a.get("role", ""),
            "reports_to": a.get("reports_to", "Robusca"),
        }
        for a in agents.values()
    ]


def agent_ids() -> set[str]:
    return set(_load_agents().keys())


def chat(agent_id: str, user_text: str, speaker: str = "visitor") -> tuple[dict, int]:
    from studex_bridge import chat_completion, get_bridge_config

    user_text = (user_text or "").strip()
    if not user_text:
        return {"error": "message required"}, 400
    agents = _load_agents()
    agent_raw = agents.get(agent_id)
    if not agent_raw:
        return {"error": "unknown agent"}, 404

    agent = {
        "name": agent_raw["name"],
        "title": agent_raw.get("title") or agent_raw.get("role", ""),
        "system": agent_raw.get("system", ""),
    }

    key = f"{agent_id}:{speaker}"
    with _hist_lock:
        hist = _histories.setdefault(key, [])

    messages = [*hist[-10:], {"role": "user", "content": user_text}]
    try:
        result = chat_completion(config=get_bridge_config(), agent=agent, messages=messages)
        reply = result["content"]
        mode = result.get("mode", "sample")
        is_sample = result.get("is_sample", True)
    except Exception as err:
        reply = f"[Sample/demo] {agent['name']} could not reach the bridge. ({err})"
        mode = "sample"
        is_sample = True

    with _hist_lock:
        hist.append({"role": "user", "content": user_text})
        hist.append({"role": "assistant", "content": reply})
        if len(hist) > 24:
            del hist[:-24]

    return {
        "agent_id": agent_id,
        "agent_name": agent["name"],
        "reply": reply,
        "mode": mode,
        "is_sample": is_sample,
        "factory_linked": FACTORY_ROOT.is_dir(),
    }, 200