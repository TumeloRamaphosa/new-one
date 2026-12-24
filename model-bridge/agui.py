"""AG-UI events for the Studex crew: one live stream the Droid Factory screens listen to.

AG-UI (https://docs.ag-ui.com) is an open protocol for agent <-> UI events over Server-Sent Events.
Every event is a JSON object with an upper-snake `type` and camelCase fields, sent as
`data: {...}` lines. This module provides:

  * ev(type, **fields)       build an event with a millisecond timestamp
  * sse(event, seq)          encode one event as an SSE frame
  * Bus                      thread-safe fan-out to every open stream, with a short replay
                             buffer and a shared crew state (agents, NEEDS YOU, receipts)
  * chat_run_events(...)     the AG-UI event sequence for one agent chat turn

Crew activity that AG-UI has no built-in type for travels as CUSTOM events named
`studex.*`, and the shared state is kept in sync with STATE_SNAPSHOT / STATE_DELTA
(JSON Patch), so any AG-UI client can follow along. Stdlib only.
"""
from __future__ import annotations

import copy
import json
import queue
import threading
import time
import uuid
from collections import deque

# AG-UI event types used here (subset of the protocol).
RUN_STARTED = "RUN_STARTED"
RUN_FINISHED = "RUN_FINISHED"
RUN_ERROR = "RUN_ERROR"
STEP_STARTED = "STEP_STARTED"
STEP_FINISHED = "STEP_FINISHED"
TEXT_MESSAGE_START = "TEXT_MESSAGE_START"
TEXT_MESSAGE_CONTENT = "TEXT_MESSAGE_CONTENT"
TEXT_MESSAGE_END = "TEXT_MESSAGE_END"
STATE_SNAPSHOT = "STATE_SNAPSHOT"
STATE_DELTA = "STATE_DELTA"
CUSTOM = "CUSTOM"

# Names of the Studex CUSTOM events.
AGENT_ACTIVITY = "studex.agent.activity"   # {agent, status, task?, text?}
TASK_EVENT = "studex.task"                 # {id, agent, title, status, previous?, replay?}
NEEDS_YOU = "studex.needs_you"             # {id, agent, title, reason}
RECEIPT = "studex.receipt"                 # a signed work receipt (see receipts.py)

STATUSES = ("idle", "claimed", "working", "done", "blocked", "talking", "offline")


def new_id(prefix: str = "") -> str:
    return prefix + uuid.uuid4().hex[:16]


def ev(etype: str, **fields) -> dict:
    out = {"type": etype, "timestamp": int(time.time() * 1000)}
    out.update({k: v for k, v in fields.items() if v is not None})
    return out


def custom(name: str, value: dict) -> dict:
    return ev(CUSTOM, name=name, value=value)


def sse(event: dict, seq: int | None = None) -> bytes:
    head = f"id: {seq}\n" if seq is not None else ""
    return (head + "data: " + json.dumps(event, ensure_ascii=False) + "\n\n").encode()


def _ptr(*parts: str) -> str:
    """JSON Pointer from path parts, escaping ~ and / as RFC 6901 requires."""
    return "".join("/" + str(p).replace("~", "~0").replace("/", "~1") for p in parts)


class Bus:
    """Fan-out of AG-UI events to every subscriber, plus the shared crew state.

    Slow subscribers are never allowed to block publishers: their queue is bounded and the
    oldest event is dropped when it fills (the next STATE_SNAPSHOT puts them right again).
    """

    def __init__(self, history: int = 200, queue_size: int = 500) -> None:
        self.lock = threading.Lock()
        self.subs: set[queue.Queue] = set()
        self.history: deque[tuple[int, dict]] = deque(maxlen=history)
        self.queue_size = queue_size
        self.seq = 0
        self.state: dict = {"agents": {}, "needsYou": {}, "receipts": [], "sample": False}

    # ---- subscribe
    def subscribe(self, since: int | None = None) -> tuple[queue.Queue, list[tuple[int, dict]]]:
        q: queue.Queue = queue.Queue(maxsize=self.queue_size)
        with self.lock:
            self.subs.add(q)
            backlog = [(s, e) for s, e in self.history if since is not None and s > since]
            snap = ev(STATE_SNAPSHOT, snapshot=copy.deepcopy(self.state))
            self.seq += 1
            first = (self.seq, snap)
        return q, [first] + backlog

    def unsubscribe(self, q: queue.Queue) -> None:
        with self.lock:
            self.subs.discard(q)

    # ---- publish
    def publish(self, event: dict) -> int:
        with self.lock:
            self.seq += 1
            seq = self.seq
            self.history.append((seq, event))
            subs = list(self.subs)
        for q in subs:
            try:
                q.put_nowait((seq, event))
            except queue.Full:
                try:
                    q.get_nowait()
                    q.put_nowait((seq, event))
                except (queue.Empty, queue.Full):
                    pass
        return seq

    def _delta(self, ops: list[dict]) -> None:
        if ops:
            self.publish(ev(STATE_DELTA, delta=ops))

    # ---- crew state helpers (each publishes a CUSTOM event and the matching STATE_DELTA)
    def agent(self, agent: str, status: str, task: str | None = None, text: str | None = None,
              sample: bool = False) -> None:
        status = status if status in STATUSES else "working"
        rec = {"status": status, "task": task or "", "since": int(time.time() * 1000)}
        with self.lock:
            existed = agent in self.state["agents"]
            self.state["agents"][agent] = rec
        self.publish(custom(AGENT_ACTIVITY, {"agent": agent, "status": status, "task": task or "",
                                             "text": text or "", "sample": sample}))
        self._delta([{"op": "replace" if existed else "add", "path": _ptr("agents", agent), "value": rec}])

    def needs_you(self, item_id: str, agent: str, title: str, reason: str = "") -> None:
        rec = {"id": item_id, "agent": agent, "title": title, "reason": reason,
               "since": int(time.time() * 1000)}
        with self.lock:
            existed = item_id in self.state["needsYou"]
            self.state["needsYou"][item_id] = rec
        self.publish(custom(NEEDS_YOU, rec))
        self._delta([{"op": "replace" if existed else "add", "path": _ptr("needsYou", item_id), "value": rec}])

    def clear_needs_you(self, item_id: str) -> None:
        with self.lock:
            had = self.state["needsYou"].pop(item_id, None) is not None
        if had:
            self._delta([{"op": "remove", "path": _ptr("needsYou", item_id)}])

    def receipt(self, rec: dict, keep: int = 20) -> None:
        brief = {k: rec.get(k) for k in ("id", "agent", "task", "title", "result", "approvedBy", "at", "hash")}
        with self.lock:
            self.state["receipts"] = ([brief] + self.state["receipts"])[:keep]
        self.publish(custom(RECEIPT, rec))
        self._delta([{"op": "add", "path": "/receipts/0", "value": brief}])

    def snapshot(self) -> dict:
        with self.lock:
            return copy.deepcopy(self.state)


def chunks(text: str, size: int = 24):
    """Split a reply into word-boundary pieces so screens can 'type' it out."""
    words, buf = text.split(" "), ""
    for w in words:
        nxt = (buf + " " + w) if buf else w
        if len(nxt) > size and buf:
            yield buf + " "
            buf = w
        else:
            buf = nxt
    if buf:
        yield buf


def chat_run_events(run, thread_id: str, run_id: str, agent: str):
    """Yield AG-UI events for one chat turn. `run()` returns the router's reply dict or raises."""
    yield ev(RUN_STARTED, threadId=thread_id, runId=run_id)
    yield ev(STEP_STARTED, stepName=f"{agent}:think")
    try:
        out = run()
    except Exception as e:  # noqa: BLE001 - surfaced to the UI as RUN_ERROR, never a broken stream
        yield ev(RUN_ERROR, message=str(e)[:200] or type(e).__name__, code=type(e).__name__)
        return
    yield ev(STEP_FINISHED, stepName=f"{agent}:think")
    mid = new_id("msg_")
    yield ev(TEXT_MESSAGE_START, messageId=mid, role="assistant")
    for piece in chunks(out.get("reply", "")):
        yield ev(TEXT_MESSAGE_CONTENT, messageId=mid, delta=piece)
    yield ev(TEXT_MESSAGE_END, messageId=mid)
    yield ev(RUN_FINISHED, threadId=thread_id, runId=run_id,
             result={"agent": out.get("agent"), "model": out.get("model"), "mode": out.get("mode")})
