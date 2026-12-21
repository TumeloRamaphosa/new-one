#!/usr/bin/env python3
"""Arcade/StudEx MCP gateway — one loopback door for every agent.

Why: ~/.gemini/config/mcp_config.json already points Antigravity, Gemini and T3 Code at
http://127.0.0.1:3773/mcp, and nothing listened there. This is that door.

Speaks MCP over HTTP (JSON-RPC 2.0, POST /mcp). Read-mostly tools over the services that are
already running on this box. No shell, no file paths, no browser, no keys, no mail send.

Run:  python3 gateway.py            (127.0.0.1:3773)
Env:  ARCADE_MCP_HOST/PORT, ARCADE_MCP_TOKEN (optional bearer), ARCADE_MCP_AUDIT (jsonl path)
"""
from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HOST = os.environ.get("ARCADE_MCP_HOST", "127.0.0.1")
PORT = int(os.environ.get("ARCADE_MCP_PORT", "3773"))
TOKEN = (os.environ.get("ARCADE_MCP_TOKEN") or "").strip()
AUDIT = Path(os.environ.get("ARCADE_MCP_AUDIT", Path.home() / ".local/state/arcade-mcp/audit.jsonl"))
NAME = "arcade-mcp"
VERSION = "0.1.0"

HUB = "http://127.0.0.1:7717"
HERDR = "http://127.0.0.1:7790"
VAULT = "http://127.0.0.1:3000"
CASHCLAW = os.environ.get("ARCADE_CASHCLAW_URL", "http://[::1]:3847")  # CashClaw binds IPv6 loopback
CONSOLE = "http://127.0.0.1:7788"


def get(url: str, timeout: float = 5.0):
    req = urllib.request.Request(url, headers={"accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode() or "null")


TOOLS = {
    "hub_agents": {
        "description": "Agents joined to the ryokud hub, with state and last seen.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "run": lambda a: get(f"{HUB}/api/agents"),
    },
    "herdr_rooms": {
        "description": "The fleet as the Herdr dashboard sees it: rooms, agents, notices, stats.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "run": lambda a: get(f"{HERDR}/rooms"),
    },
    "vault_search": {
        "description": "Search the public-domain film vault (Internet Archive).",
        "inputSchema": {
            "type": "object",
            "properties": {"q": {"type": "string"}, "page": {"type": "integer", "minimum": 1}},
            "required": ["q"],
            "additionalProperties": False,
        },
        "run": lambda a: get(f"{VAULT}/api/search?q={urllib.parse.quote(a.get('q',''))}&page={int(a.get('page',1))}"),
    },
    "vault_library": {
        "description": "Films already downloaded to the vault's library.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "run": lambda a: get(f"{VAULT}/api/library"),
    },
    "cashclaw_earnings": {
        "description": "CashClaw earnings summary (real numbers, read-only).",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "run": lambda a: get(f"{CASHCLAW}/api/earnings"),
    },
    "dashboards": {
        "description": "URLs of the local dashboards a human can open.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "run": lambda a: {
            "herdr": "http://127.0.0.1:7790/",
            "console": "http://127.0.0.1:7788/",
            "vault": "http://127.0.0.1:3000/",
            "cashclaw": "http://localhost:3847/",
            "hub": "http://127.0.0.1:7717/",
            "tailnet": {
                "openclaw": "https://sr-71-lenovo-legiongo.tailf7273b.ts.net",
                "ryoku": "https://sr-71-lenovo-legiongo.tailf7273b.ts.net:7443",
                "herdr": "https://sr-71-lenovo-legiongo.tailf7273b.ts.net:9443",
            },
        },
    },
}


def audit(client: str, tool: str, args: dict, ok: bool, note: str = "") -> None:
    AUDIT.parent.mkdir(parents=True, exist_ok=True)
    with AUDIT.open("a") as fh:
        fh.write(json.dumps({"ts": int(time.time()), "client": client, "tool": tool,
                             "args": args, "ok": ok, "note": note}) + "\n")


def handle_rpc(msg: dict, client: str) -> dict:
    mid = msg.get("id")
    method = msg.get("method", "")

    def ok(result):
        return {"jsonrpc": "2.0", "id": mid, "result": result}

    def err(code, message):
        return {"jsonrpc": "2.0", "id": mid, "error": {"code": code, "message": message}}

    if method == "initialize":
        return ok({
            "protocolVersion": msg.get("params", {}).get("protocolVersion", "2025-06-18"),
            "capabilities": {"tools": {"listChanged": False}},
            "serverInfo": {"name": NAME, "version": VERSION},
        })
    if method in ("notifications/initialized", "notifications/cancelled"):
        return None  # notifications get no reply
    if method == "ping":
        return ok({})
    if method == "tools/list":
        return ok({"tools": [
            {"name": n, "description": t["description"], "inputSchema": t["inputSchema"]}
            for n, t in TOOLS.items()
        ]})
    if method == "tools/call":
        params = msg.get("params") or {}
        name = params.get("name", "")
        args = params.get("arguments") or {}
        tool = TOOLS.get(name)
        if not tool:
            return err(-32602, f"unknown tool: {name}")
        try:
            result = tool["run"](args)
            audit(client, name, args, True)
            return ok({"content": [{"type": "text", "text": json.dumps(result)[:20000]}],
                       "isError": False})
        except Exception as e:  # service down, timeout, bad JSON
            audit(client, name, args, False, str(e))
            return ok({"content": [{"type": "text", "text": f"{name} failed: {e}"}], "isError": True})
    return err(-32601, f"method not found: {method}")


class Handler(BaseHTTPRequestHandler):
    server_version = f"{NAME}/{VERSION}"

    def _send(self, code: int, body: bytes, ctype="application/json"):
        self.send_response(code)
        self.send_header("content-type", ctype)
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] in ("/health", "/"):
            return self._send(200, json.dumps({"ok": True, "server": NAME, "version": VERSION,
                                               "tools": list(TOOLS)}).encode())
        if self.path.split("?")[0] == "/mcp":
            # Streamable-HTTP clients sometimes probe with GET for SSE; we do not stream.
            return self._send(405, b'{"error":"use POST"}')
        self._send(404, b'{"error":"not found"}')

    def do_POST(self):
        if self.path.split("?")[0] != "/mcp":
            return self._send(404, b'{"error":"not found"}')
        if TOKEN:
            got = (self.headers.get("authorization") or "").replace("Bearer ", "").strip()
            if got != TOKEN:
                return self._send(401, b'{"error":"unauthorized"}')
        try:
            raw = self.rfile.read(int(self.headers.get("content-length") or 0))
            msg = json.loads(raw or b"{}")
        except Exception:
            return self._send(400, b'{"error":"bad json"}')
        client = self.headers.get("x-client-name") or self.headers.get("user-agent", "unknown")[:60]

        # batch or single
        if isinstance(msg, list):
            out = [r for r in (handle_rpc(m, client) for m in msg) if r]
            return self._send(200, json.dumps(out).encode())
        reply = handle_rpc(msg, client)
        if reply is None:
            return self._send(202, b"")
        self._send(200, json.dumps(reply).encode())

    def log_message(self, fmt, *args):
        pass


import urllib.parse  # noqa: E402  (used by the vault_search tool)

if __name__ == "__main__":
    print(f"{NAME} {VERSION} on http://{HOST}:{PORT}/mcp  (tools: {', '.join(TOOLS)})", flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
