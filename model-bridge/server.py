#!/usr/bin/env python3
"""Studex OS Model Bridge connector + per-agent chat router.

Serves the Phathu talking agent (../phathu) and a small JSON API:

  GET  /api/status            which backend is live: "bridge", "ollama" or "sample"
  GET  /api/models            model tags the backend offers
  GET  /api/agents            the Studex agents with role, status badge and last activity
  POST /api/chat              {"agent", "messages": [{"role","content"}...], "model"?}
                              -> {"reply", "agent", "model", "mode"}

Backends, first configured wins:
  1. MODEL_BRIDGE_URL (+ MODEL_BRIDGE_API_KEY): any OpenAI-compatible bridge (LiteLLM, Model House)
  2. OLLAMA_BASE_URL (+ OLLAMA_MODEL, default qwen3:4b): Ollama's own /api/chat
  3. neither: Sample Mode. Replies are canned and labelled as samples.

Keys stay on the server: the browser never sees MODEL_BRIDGE_API_KEY. Stdlib only.
Binds 127.0.0.1; publish it with Tailscale Serve rather than on a LAN or public port.
"""
from __future__ import annotations

import argparse
import json
import mimetypes
import os
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
WEB = Path(os.environ.get("PHATHU_WEB_DIR", str(HERE.parent / "phathu"))).resolve()
AGENTS_FILE = HERE / "agents.json"

MAX_MESSAGES = 40
MAX_CHARS = 4000
TIMEOUT = int(os.environ.get("MODEL_BRIDGE_TIMEOUT", "90"))


def load_env_file(path: Path) -> None:
    """Read KEY=VALUE lines into os.environ without overriding values already set."""
    if not path.is_file():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


class Config:
    def __init__(self, env=None) -> None:
        e = os.environ if env is None else env
        self.bridge_url = e.get("MODEL_BRIDGE_URL", "").rstrip("/")
        self.bridge_key = e.get("MODEL_BRIDGE_API_KEY", "")
        self.bridge_model = e.get("MODEL_BRIDGE_MODEL", "studex-routine")
        self.ollama_url = e.get("OLLAMA_BASE_URL", "").rstrip("/")
        self.ollama_model = e.get("OLLAMA_MODEL", "qwen3:4b")
        self.ui_token = e.get("MODEL_BRIDGE_UI_TOKEN", "")

    @property
    def mode(self) -> str:
        if self.bridge_url:
            return "bridge"
        if self.ollama_url:
            return "ollama"
        return "sample"

    @property
    def default_model(self) -> str:
        return {"bridge": self.bridge_model, "ollama": self.ollama_model}.get(self.mode, "sample")


def http_json(url: str, body: dict | None = None, headers: dict | None = None, timeout: int = TIMEOUT) -> dict:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", **(headers or {})})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read() or b"{}")


class Router:
    """Per-agent chat routing: one system prompt per agent, one backend for all."""

    def __init__(self, cfg: Config, agents: list[dict], fetch=http_json) -> None:
        self.cfg = cfg
        self.agents = {a["id"]: a for a in agents}
        self.order = [a["id"] for a in agents]
        self.fetch = fetch
        self.lock = threading.Lock()
        self.activity: dict[str, dict] = {}
        self.health = {"ok": None, "checked": 0.0, "detail": ""}

    # ---- backend
    def models(self) -> list[str]:
        c = self.cfg
        try:
            if c.mode == "bridge":
                d = self.fetch(c.bridge_url + "/models", headers=self._auth(), timeout=10)
                names = [m.get("id") for m in d.get("data", []) if m.get("id")]
            elif c.mode == "ollama":
                d = self.fetch(c.ollama_url + "/api/tags", timeout=10)
                names = [m.get("name") for m in d.get("models", []) if m.get("name")]
            else:
                return ["sample"]
        except Exception:  # noqa: BLE001 - an unreachable backend still lists its default
            names = []
        if c.default_model not in names:
            names.insert(0, c.default_model)
        return names

    def check(self, force: bool = False) -> dict:
        now = time.time()
        if not force and now - self.health["checked"] < 20:
            return self.health
        c = self.cfg
        ok, detail = None, "Sample Mode: no model bridge configured"
        if c.mode != "sample":
            try:
                if c.mode == "bridge":
                    self.fetch(c.bridge_url + "/models", headers=self._auth(), timeout=6)
                else:
                    self.fetch(c.ollama_url + "/api/tags", timeout=6)
                ok, detail = True, f"{c.mode} reachable"
            except Exception as e:  # noqa: BLE001
                ok, detail = False, f"{c.mode} unreachable: {type(e).__name__}"
        self.health = {"ok": ok, "checked": now, "detail": detail}
        return self.health

    def _auth(self) -> dict:
        return {"Authorization": "Bearer " + self.cfg.bridge_key} if self.cfg.bridge_key else {}

    # ---- agents
    def agent_list(self) -> list[dict]:
        h = self.check()
        out = []
        for aid in self.order:
            a = self.agents[aid]
            act = self.activity.get(aid, {})
            if h["ok"] is None:
                status = "sample"
            elif not h["ok"]:
                status = "offline"
            elif act.get("busy"):
                status = "thinking"
            else:
                status = "online"
            out.append({"id": aid, "name": a["name"], "role": a["role"], "status": status,
                        "last": act.get("last", 0), "lastModel": act.get("model", "")})
        return out

    def _set(self, aid: str, **kw) -> None:
        with self.lock:
            self.activity.setdefault(aid, {}).update(kw)

    # ---- chat
    def chat(self, aid: str, messages: list[dict], model: str | None = None) -> dict:
        if aid not in self.agents:
            raise KeyError(aid)
        clean = []
        for m in messages[-MAX_MESSAGES:]:
            role = m.get("role")
            text = str(m.get("content", ""))[:MAX_CHARS].strip()
            if role in ("user", "assistant") and text:
                clean.append({"role": role, "content": text})
        if not clean or clean[-1]["role"] != "user":
            raise ValueError("the last message must be from the user")
        agent = self.agents[aid]
        msgs = [{"role": "system", "content": agent["system"]}] + clean
        c = self.cfg
        use = (model or "").strip() or c.default_model
        self._set(aid, busy=True)
        try:
            if c.mode == "bridge":
                d = self.fetch(c.bridge_url + "/chat/completions", headers=self._auth(),
                               body={"model": use, "messages": msgs, "user": f"studex:{aid}"})
                reply = ((d.get("choices") or [{}])[0].get("message") or {}).get("content", "")
            elif c.mode == "ollama":
                d = self.fetch(c.ollama_url + "/api/chat",
                               body={"model": use, "messages": msgs, "stream": False})
                reply = (d.get("message") or {}).get("content", "")
            else:
                use = "sample"
                reply = sample_reply(agent, clean[-1]["content"])
        finally:
            self._set(aid, busy=False, last=time.time(), model=use)
        reply = strip_think(reply)
        if not reply:
            raise RuntimeError("the model returned an empty reply")
        return {"reply": reply, "agent": aid, "model": use, "mode": c.mode}


def strip_think(text: str) -> str:
    """Drop a <think>...</think> block some reasoning models (e.g. qwen3) put before the answer."""
    t = (text or "").strip()
    if t.startswith("<think>") and "</think>" in t:
        t = t.split("</think>", 1)[1].strip()
    return t


def sample_reply(agent: dict, said: str) -> str:
    return (f"[Sample Mode] {agent['name']} here, {agent['role']}. "
            f"I heard: \u201c{said[:140]}\u201d. No model bridge is connected yet, so this is a sample reply. "
            "Set MODEL_BRIDGE_URL or OLLAMA_BASE_URL in model-bridge/.env and restart to talk to a real model.")


def make_handler(router: Router):
    cfg = router.cfg

    class H(BaseHTTPRequestHandler):
        server_version = "StudexModelBridge/1"

        def log_message(self, fmt, *args):  # quieter log, no request bodies
            sys.stderr.write("%s %s\n" % (self.command, self.path.split("?")[0]))

        def _send(self, code: int, body: bytes, ctype: str) -> None:
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Permissions-Policy", "microphone=(self)")
            self.end_headers()
            self.wfile.write(body)

        def _json(self, code: int, obj) -> None:
            self._send(code, json.dumps(obj).encode(), "application/json")

        def _authed(self) -> bool:
            if not cfg.ui_token:
                return True
            got = self.headers.get("Authorization", "")
            return got == "Bearer " + cfg.ui_token

        def do_GET(self):
            path = urllib.parse.urlparse(self.path).path
            if path.startswith("/api/"):
                if not self._authed():
                    return self._json(401, {"error": "access token required"})
                if path == "/api/status":
                    h = router.check(force=True)
                    return self._json(200, {"mode": cfg.mode, "ok": h["ok"], "detail": h["detail"],
                                            "defaultModel": cfg.default_model, "tokenRequired": bool(cfg.ui_token)})
                if path == "/api/models":
                    return self._json(200, {"models": router.models(), "default": cfg.default_model})
                if path == "/api/agents":
                    return self._json(200, {"agents": router.agent_list(), "mode": cfg.mode})
                return self._json(404, {"error": "not found"})
            if path == "/healthz":
                return self._json(200, {"ok": True, "tokenRequired": bool(cfg.ui_token)})
            return self._static(path)

        def do_POST(self):
            path = urllib.parse.urlparse(self.path).path
            if path != "/api/chat":
                return self._json(404, {"error": "not found"})
            if not self._authed():
                return self._json(401, {"error": "access token required"})
            try:
                n = int(self.headers.get("Content-Length", "0"))
                if n > 200_000:
                    return self._json(413, {"error": "message too large"})
                data = json.loads(self.rfile.read(n) or b"{}")
                return self._json(200, router.chat(str(data.get("agent", "")), list(data.get("messages") or []),
                                                   data.get("model")))
            except KeyError:
                return self._json(404, {"error": "unknown agent"})
            except ValueError as e:
                return self._json(400, {"error": str(e)})
            except (urllib.error.URLError, TimeoutError, OSError) as e:
                return self._json(502, {"error": f"model backend unreachable ({type(e).__name__})"})
            except Exception as e:  # noqa: BLE001
                return self._json(502, {"error": str(e)[:200]})

        def _static(self, path: str):
            rel = urllib.parse.unquote(path).lstrip("/") or "index.html"
            if rel.endswith("/"):
                rel += "index.html"
            f = (WEB / rel).resolve()
            if not str(f).startswith(str(WEB) + os.sep) or not f.is_file():
                return self._send(404, b"not found", "text/plain")
            ctype = mimetypes.guess_type(f.name)[0] or "application/octet-stream"
            if f.suffix == ".webmanifest":
                ctype = "application/manifest+json"
            return self._send(200, f.read_bytes(), ctype)

    return H


def load_agents() -> list[dict]:
    return json.loads(AGENTS_FILE.read_text())["agents"]


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    ap.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8787")))
    ap.add_argument("--env", default=str(HERE / ".env"), help="env file to read (default model-bridge/.env)")
    a = ap.parse_args(argv)
    load_env_file(Path(a.env))
    cfg = Config()
    if a.host not in ("127.0.0.1", "localhost", "::1") and not cfg.ui_token:
        print("refusing to listen beyond localhost without MODEL_BRIDGE_UI_TOKEN set", file=sys.stderr)
        return 2
    router = Router(cfg, load_agents())
    srv = ThreadingHTTPServer((a.host, a.port), make_handler(router))
    print(f"Phathu + model bridge on http://{a.host}:{a.port}  mode={cfg.mode}  model={cfg.default_model}")
    srv.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
