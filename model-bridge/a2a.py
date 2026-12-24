"""A2A (Agent2Agent) for the Studex crew: every agent gets a card and a JSON-RPC endpoint.

A2A (https://a2a-protocol.org) lets independent agents find each other and hand work over in one
standard shape. This module implements the parts the crew needs, following protocol v0.3:

  GET  /.well-known/agent-card.json           the hub's card: one skill per agent it can reach
  GET  /a2a/<agent>/.well-known/agent-card.json  one agent's own card
  POST /a2a            JSON-RPC 2.0, routed by params.metadata.agent (default: the talk agent)
  POST /a2a/<agent>    JSON-RPC 2.0 straight to that agent
       methods: message/send, tasks/get, tasks/cancel

Off unless A2A_ENABLED=true. Every JSON-RPC call needs `Authorization: Bearer <A2A_TOKEN>`;
without a token set, the endpoints refuse all calls (cards stay readable so peers can discover).
Replies run synchronously through the same router as chat, so the model bridge, budgets and
agent briefs all apply. Each completed A2A task gets a work receipt when receipts are on.

call_remote() is the outbound side: send a message to another A2A agent (a partner crew).
"""
from __future__ import annotations

import hmac
import json
import threading
import time
import urllib.request
import uuid
from collections import OrderedDict

PROTOCOL = "0.3.0"

PARSE_ERROR = -32700
INVALID_REQUEST = -32600
METHOD_NOT_FOUND = -32601
INVALID_PARAMS = -32602
INTERNAL_ERROR = -32603
TASK_NOT_FOUND = -32001
TASK_NOT_CANCELABLE = -32002
UNSUPPORTED = -32004


def _now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def text_of(message: dict) -> str:
    parts = (message or {}).get("parts") or []
    return "\n".join(str(p.get("text", "")) for p in parts if isinstance(p, dict) and p.get("kind", "text") == "text").strip()


def agent_message(text: str, context_id: str, task_id: str) -> dict:
    return {"kind": "message", "role": "agent", "messageId": "msg_" + uuid.uuid4().hex[:16],
            "parts": [{"kind": "text", "text": text}], "contextId": context_id, "taskId": task_id}


class A2AService:
    def __init__(self, router, base_url: str, token: str = "", enabled: bool = False,
                 visible=None, bus=None, book=None, org: str = "Studex Group", max_tasks: int = 500) -> None:
        self.router = router
        self.base_url = base_url.rstrip("/")
        self.token = token
        self.enabled = enabled
        self.visible = visible or (lambda aid: True)
        self.bus = bus
        self.book = book
        self.org = org
        self.tasks: "OrderedDict[str, dict]" = OrderedDict()
        self.contexts: dict[str, list[dict]] = {}
        self.max_tasks = max_tasks
        self.lock = threading.Lock()

    # ---- cards
    def _skill(self, a: dict) -> dict:
        return {"id": a["id"], "name": a["name"], "description": a.get("role") or a["name"],
                "tags": ["studex", a["id"]], "inputModes": ["text/plain"], "outputModes": ["text/plain"]}

    def _card(self, name: str, desc: str, url: str, skills: list[dict]) -> dict:
        return {"protocolVersion": PROTOCOL, "name": name, "description": desc, "url": url,
                "preferredTransport": "JSONRPC", "version": "1.0.0",
                "provider": {"organization": self.org, "url": "https://www.studex-group.com"},
                "capabilities": {"streaming": False, "pushNotifications": False,
                                 "stateTransitionHistory": False},
                "defaultInputModes": ["text/plain"], "defaultOutputModes": ["text/plain"],
                "securitySchemes": {"bearer": {"type": "http", "scheme": "bearer"}},
                "security": [{"bearer": []}], "skills": skills}

    def hub_card(self) -> dict:
        agents = [self.router.agents[a] for a in self.router.order if self.visible(a)]
        return self._card(f"{self.org} crew", "Studex agents reachable over A2A. Pick one with "
                          "params.metadata.agent, or call /a2a/<agent> directly.",
                          self.base_url + "/a2a", [self._skill(a) for a in agents])

    def agent_card(self, aid: str) -> dict | None:
        a = self.router.agents.get(aid)
        if not a or not self.visible(aid):
            return None
        return self._card(a["name"], a.get("role") or a["name"], f"{self.base_url}/a2a/{aid}", [self._skill(a)])

    # ---- auth
    def authorised(self, header: str) -> bool:
        return bool(self.enabled and self.token and hmac.compare_digest(header or "", "Bearer " + self.token))

    # ---- JSON-RPC
    @staticmethod
    def error(rid, code: int, message: str) -> dict:
        return {"jsonrpc": "2.0", "id": rid, "error": {"code": code, "message": message}}

    def handle(self, payload, agent_path: str = "") -> dict:
        if not isinstance(payload, dict) or payload.get("jsonrpc") != "2.0" or "method" not in payload:
            return self.error(payload.get("id") if isinstance(payload, dict) else None,
                              INVALID_REQUEST, "not a JSON-RPC 2.0 request")
        rid, method, params = payload.get("id"), payload["method"], payload.get("params") or {}
        if not isinstance(params, dict):
            return self.error(rid, INVALID_PARAMS, "params must be an object")
        try:
            if method == "message/send":
                return {"jsonrpc": "2.0", "id": rid, "result": self.send(params, agent_path)}
            if method == "tasks/get":
                t = self.tasks.get(str(params.get("id", "")))
                if not t:
                    return self.error(rid, TASK_NOT_FOUND, "task not found")
                return {"jsonrpc": "2.0", "id": rid, "result": t}
            if method == "tasks/cancel":
                t = self.tasks.get(str(params.get("id", "")))
                if not t:
                    return self.error(rid, TASK_NOT_FOUND, "task not found")
                return self.error(rid, TASK_NOT_CANCELABLE, "task already finished")
            if method in ("message/stream", "tasks/resubscribe") or method.startswith("tasks/pushNotificationConfig"):
                return self.error(rid, UNSUPPORTED, f"{method} is not supported by this agent")
            return self.error(rid, METHOD_NOT_FOUND, f"unknown method {method}")
        except KeyError:
            return self.error(rid, INVALID_PARAMS, "unknown agent")
        except ValueError as e:
            return self.error(rid, INVALID_PARAMS, str(e))
        except Exception as e:  # noqa: BLE001
            return self.error(rid, INTERNAL_ERROR, f"{type(e).__name__}: {str(e)[:160]}")

    def send(self, params: dict, agent_path: str = "") -> dict:
        msg = params.get("message")
        if not isinstance(msg, dict) or msg.get("role") != "user":
            raise ValueError("params.message must be a user message")
        text = text_of(msg)
        if not text:
            raise ValueError("the message has no text part")
        meta = params.get("metadata") or msg.get("metadata") or {}
        aid = agent_path or str(meta.get("agent") or self.router.cfg.talk_agent)
        if aid not in self.router.agents or not self.visible(aid):
            raise KeyError(aid)
        ctx = str(msg.get("contextId") or "ctx_" + uuid.uuid4().hex[:16])[:64]
        tid = "task_" + uuid.uuid4().hex[:16]
        with self.lock:
            history = self.contexts.setdefault(ctx, [])
            history.append({"role": "user", "content": text[:4000]})
            convo = list(history[-20:])
        if self.bus:
            self.bus.agent(aid, "talking", task="A2A request")
        try:
            out = self.router.chat(aid, convo, None, str(meta.get("client") or ""))
        finally:
            if self.bus:
                self.bus.agent(aid, "idle")
        with self.lock:
            history.append({"role": "assistant", "content": out["reply"]})
            del history[:-40]
        reply = agent_message(out["reply"], ctx, tid)
        user = {**msg, "contextId": ctx, "taskId": tid, "kind": "message"}
        task = {"kind": "task", "id": tid, "contextId": ctx,
                "status": {"state": "completed", "timestamp": _now()},
                "history": [user, reply],
                "artifacts": [{"artifactId": "art_" + uuid.uuid4().hex[:12], "name": "reply",
                               "parts": [{"kind": "text", "text": out["reply"]}]}],
                "metadata": {"agent": aid, "model": out.get("model"), "mode": out.get("mode")}}
        with self.lock:
            self.tasks[tid] = task
            while len(self.tasks) > self.max_tasks:
                self.tasks.popitem(last=False)
        if self.book is not None and self.book.enabled:
            rec = self.book.issue(agent=aid, task=tid, title=text[:120], result="done", source="a2a",
                                  note=f"model {out.get('model')} ({out.get('mode')})")
            if self.bus:
                self.bus.receipt(rec)
        return task


def call_remote(url: str, text: str, token: str = "", context_id: str = "", agent: str = "",
                timeout: int = 60) -> dict:
    """Send one message to another A2A agent and return its Task or Message result."""
    body = {"jsonrpc": "2.0", "id": uuid.uuid4().hex[:8], "method": "message/send",
            "params": {"message": {"kind": "message", "role": "user", "messageId": "msg_" + uuid.uuid4().hex[:16],
                                   "parts": [{"kind": "text", "text": text}],
                                   **({"contextId": context_id} if context_id else {})},
                       **({"metadata": {"agent": agent}} if agent else {})}}
    headers = {"Content-Type": "application/json", **({"Authorization": "Bearer " + token} if token else {})}
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = json.loads(r.read() or b"{}")
    if "error" in data:
        raise RuntimeError(f"A2A error {data['error'].get('code')}: {data['error'].get('message')}")
    return data.get("result", {})
