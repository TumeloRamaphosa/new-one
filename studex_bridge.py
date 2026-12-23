"""OS Model Bridge — Flask routes shared with dashboard (env-configured)."""
import json
import os
from pathlib import Path

import requests
from flask import jsonify, request

ROOT = Path(__file__).resolve().parent
BRAIN_PATH = ROOT / "FACTORY_BRAIN.json"
FLEET_EXAMPLE = ROOT / "apps" / "octopoda-command-deck" / "fleet-status.example.json"
AGENTS = json.loads((ROOT / "model-bridge" / "agents.json").read_text(encoding="utf-8"))
AGENT_MAP = {a["id"]: a for a in AGENTS}

SAMPLE_LABEL = "Sample/demo mode — configure MODEL_BRIDGE_URL or OLLAMA_BASE_URL for live models."


def bridge_config():
    url = (os.environ.get("MODEL_BRIDGE_URL") or "").strip().rstrip("/")
    ollama = (os.environ.get("OLLAMA_BASE_URL") or "http://127.0.0.1:11434").strip().rstrip("/")
    ollama_model = (os.environ.get("OLLAMA_MODEL") or "qwen3:4b").strip()
    bridge_model = (os.environ.get("MODEL_BRIDGE_MODEL") or ollama_model).strip()
    api_key = (os.environ.get("MODEL_BRIDGE_API_KEY") or "").strip()
    return {
        "url": url,
        "ollama": ollama,
        "ollama_model": ollama_model,
        "bridge_model": bridge_model,
        "api_key": api_key,
        "sample_mode": not bool(url),
    }


def sample_reply(agent, user_text):
    snippet = (user_text or "")[:120]
    tail = "…" if user_text and len(user_text) > 120 else ""
    return (
        f"[{SAMPLE_LABEL}]\n\n"
        f"{agent['name']} ({agent['title']}): I received your message"
        + (f' — “{snippet}{tail}”' if snippet else "")
        + ". Connect MODEL_BRIDGE_URL or OLLAMA_BASE_URL to get live model replies."
    )


def chat_completion(agent, messages, model_override=None):
    cfg = bridge_config()
    model = model_override or cfg["bridge_model"]
    payload_messages = [{"role": "system", "content": agent["system"]}] + messages

    if cfg["url"]:
        headers = {"Content-Type": "application/json"}
        if cfg["api_key"]:
            headers["Authorization"] = f"Bearer {cfg['api_key']}"
        r = requests.post(
            f"{cfg['url']}/v1/chat/completions",
            headers=headers,
            json={"model": model, "messages": payload_messages, "stream": False},
            timeout=90,
        )
        r.raise_for_status()
        data = r.json()
        content = data.get("choices", [{}])[0].get("message", {}).get("content")
        if not content:
            raise ValueError("empty completion")
        return {"content": content, "mode": "openai_compatible", "is_sample": False}

    try:
        r = requests.post(
            f"{cfg['ollama']}/api/chat",
            json={"model": cfg["ollama_model"], "messages": payload_messages, "stream": False},
            timeout=90,
        )
        r.raise_for_status()
        content = r.json().get("message", {}).get("content")
        if not content:
            raise ValueError("empty ollama message")
        return {"content": content, "mode": "ollama", "is_sample": False}
    except Exception as err:
        last_user = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "")
        return {
            "content": f"[Bridge unreachable — sample/demo]\n\n{sample_reply(agent, last_user)}\n\n(Detail: {err})",
            "mode": "sample",
            "is_sample": True,
        }


def load_factory_brain():
    if BRAIN_PATH.is_file():
        return json.loads(BRAIN_PATH.read_text(encoding="utf-8"))
    return {"error": "FACTORY_BRAIN.json missing"}


def fleet_status_payload():
    labels = {
        "model_bridge": "Model bridge",
        "paperclip": "Paperclip",
        "starnet": "StarNet",
        "orca": "Orca fleet",
        "herdr": "Herdr fleet",
        "openrig": "Open Rig fleet",
        "ryoku": "Ryoku / Hermes",
        "mesh": "Device health gateway",
    }
    example = {}
    if FLEET_EXAMPLE.is_file():
        example = json.loads(FLEET_EXAMPLE.read_text(encoding="utf-8"))
    services = []
    for sid, cfg in example.items():
        url = (cfg or {}).get("url", "")
        services.append(
            {
                "id": sid,
                "label": labels.get(sid, sid),
                "state": "unconfigured" if not url else "sample_configured",
                "detail": "Sample data — set URLs in private ~/.config/octopoda/fleet-status.json on an approved device.",
                "is_sample": True,
            }
        )
    return {
        "is_sample": True,
        "label": "Octopoda read-only fleet panel (not deployed from this public repo)",
        "services": services,
        "smoke_test": {
            "state": "not_run",
            "detail": "Optional bounded inference smoke: apps/octopoda-command-deck/deepseek-smoke.py (operator only)",
        },
        "docs": "apps/octopoda-command-deck/FLEET-INTEGRATION.md",
    }


def register_routes(app, prefix="/api/bridge"):
    @app.route(f"{prefix}/health")
    def api_health():
        cfg = bridge_config()
        return jsonify(
            {
                "ok": True,
                "service": "studex-dashboard",
                "bridge_mode": "openai_compatible" if cfg["url"] else "ollama_or_sample",
                "sample_mode": cfg["sample_mode"],
            }
        )

    @app.route(f"{prefix}/agents")
    def api_agents():
        return jsonify(
            {"agents": [{"id": a["id"], "name": a["name"], "title": a["title"]} for a in AGENTS]}
        )

    @app.route(f"{prefix}/factory-brain")
    def api_factory_brain():
        return jsonify(load_factory_brain())

    @app.route(f"{prefix}/fleet-status")
    def api_fleet_status():
        return jsonify(fleet_status_payload())

    @app.route(f"{prefix}/chat", methods=["POST"])
    def api_chat():
        body = request.get_json(silent=True) or {}
        agent = AGENT_MAP.get(body.get("agentId"))
        if not agent:
            return jsonify({"error": "Unknown agentId"}), 400
        messages = body.get("messages") or []
        if not isinstance(messages, list):
            return jsonify({"error": "messages array required"}), 400
        clean = [m for m in messages if m.get("role") in ("user", "assistant")][-24:]
        model = body.get("model")
        try:
            return jsonify(chat_completion(agent, clean, model_override=model))
        except Exception as err:
            last_user = next((m["content"] for m in reversed(clean) if m.get("role") == "user"), "")
            return jsonify(
                {
                    "content": sample_reply(agent, last_user) + f"\n\n(Detail: {err})",
                    "mode": "sample",
                    "is_sample": True,
                }
            )