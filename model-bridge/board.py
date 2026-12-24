"""Hermes board connector: turns the kanban task board into live AG-UI crew events.

Reads the Hermes kanban SQLite database READ-ONLY (it never writes to the board) and polls it.
When a task changes state it publishes:

  claimed / running  -> the agent's character walks to its desk and shows the task
  blocked            -> a red NEEDS YOU card with the agent's reason
  done               -> a signed work receipt (receipts.py) and the agent goes idle

The board's exact layout isn't fixed here. On start it looks for a table with a status column
and maps common column names (status/state, assignee/profile/agent, title/name, updated_at...).
Any of them can be pinned with BOARD_TABLE and BOARD_COL_<FIELD> in model-bridge/.env.

Replay mode plays past tasks back through the same events without touching the board,
spending tokens or writing receipts, so the screens can be checked safely.

A JSON export (a list of task objects) can stand in for the database: set BOARD_DB to a .json file.
"""
from __future__ import annotations

import json
import sqlite3
import sys
import threading
import time
from pathlib import Path

CANDIDATES = {
    "id": ("id", "task_id", "uuid", "key"),
    "title": ("title", "name", "summary", "subject", "description", "prompt"),
    "status": ("status", "state", "stage", "column", "lane"),
    "assignee": ("assignee", "assigned_to", "profile", "agent", "owner", "claimed_by", "worker"),
    "updated": ("updated_at", "updated", "modified_at", "modified", "changed_at", "completed_at",
                "claimed_at", "created_at", "ts", "timestamp"),
    "reason": ("block_reason", "blocked_reason", "reason", "block_kind", "kind", "last_comment",
               "comment", "error", "result", "output"),
}

NORMAL = {
    "ready": ("ready", "todo", "to_do", "backlog", "open", "queued", "new", "pending", "triage"),
    "claimed": ("claimed", "assigned", "accepted", "dispatched"),
    "working": ("running", "in_progress", "inprogress", "doing", "active", "working", "started", "executing"),
    "done": ("done", "completed", "complete", "finished", "success", "succeeded", "closed", "resolved"),
    "blocked": ("blocked", "failed", "error", "needs_input", "needs_approval", "waiting", "stuck", "paused"),
    "archived": ("archived", "cancelled", "canceled", "deleted", "dropped"),
}
LOOKUP = {alias: norm for norm, aliases in NORMAL.items() for alias in aliases}

# What the character on screen does for each normalised board state.
SCREEN = {"ready": "idle", "claimed": "claimed", "working": "working", "done": "idle",
          "blocked": "blocked", "archived": "idle"}


def normal_status(raw) -> str:
    s = str(raw or "").strip().lower().replace(" ", "_").replace("-", "_")
    return LOOKUP.get(s, "working" if s else "ready")


class BoardSource:
    """Reads tasks as plain dicts {id, title, status, assignee, updated, reason}."""

    def __init__(self, path: str, table: str = "", columns: dict | None = None) -> None:
        self.path = Path(path).expanduser()
        self.table = table
        self.columns = dict(columns or {})
        self.mapped: dict[str, str] = {}

    @property
    def is_json(self) -> bool:
        return self.path.suffix.lower() == ".json"

    def _connect(self) -> sqlite3.Connection:
        uri = "file:" + str(self.path.resolve()) + "?mode=ro"
        con = sqlite3.connect(uri, uri=True, timeout=2)
        con.row_factory = sqlite3.Row
        return con

    def _detect(self, con: sqlite3.Connection) -> None:
        tables = [r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")]
        pick, cols = None, []
        order = ([self.table] if self.table else []) + sorted(tables, key=lambda t: (t != "tasks", t))
        for t in order:
            if t not in tables:
                continue
            c = [r[1] for r in con.execute(f'PRAGMA table_info("{t}")')]
            if any(x.lower() in CANDIDATES["status"] for x in c):
                pick, cols = t, c
                break
        if not pick:
            raise LookupError(f"no table with a status column in {self.path.name} (tables: {tables})")
        self.table = pick
        lower = {c.lower(): c for c in cols}
        self.mapped = {}
        for field, names in CANDIDATES.items():
            forced = self.columns.get(field)
            if forced and forced in cols:
                self.mapped[field] = forced
                continue
            for n in names:
                if n in lower:
                    self.mapped[field] = lower[n]
                    break
        if "id" not in self.mapped:
            self.mapped["id"] = "rowid"

    def describe(self) -> dict:
        return {"source": str(self.path.name), "table": self.table, "columns": self.mapped}

    def read(self, limit: int = 500) -> list[dict]:
        if self.is_json:
            raw = json.loads(self.path.read_text(encoding="utf-8"))
            items = raw.get("tasks", raw) if isinstance(raw, dict) else raw
            self.table, self.mapped = "json", {k: k for k in CANDIDATES}
            return [self._row(t) for t in items[:limit] if isinstance(t, dict)]
        con = self._connect()
        try:
            if not self.mapped:
                self._detect(con)
            m = self.mapped
            sel = ", ".join(f'"{c}" AS "{f}"' if c != "rowid" else f"rowid AS {f}" for f, c in m.items())
            upd = m.get("updated")
            order = f' ORDER BY "{upd}" DESC' if upd else " ORDER BY rowid DESC"
            rows = con.execute(f'SELECT {sel} FROM "{self.table}"{order} LIMIT ?', (limit,)).fetchall()
            return [self._row(dict(r)) for r in rows]
        finally:
            con.close()

    @staticmethod
    def _row(r: dict) -> dict:
        def pick(field):
            for n in (field, *CANDIDATES[field]):
                if r.get(n) not in (None, ""):
                    return r[n]
            return ""
        return {"id": str(pick("id")), "title": str(pick("title"))[:200],
                "status": normal_status(pick("status")), "rawStatus": str(pick("status")),
                "assignee": str(pick("assignee")), "updated": str(pick("updated")),
                "reason": str(pick("reason"))[:300]}


class BoardWatcher:
    def __init__(self, source: BoardSource, bus, book=None, interval: float = 10.0,
                 agent_map: dict | None = None, machine: str = "", approver: str = "") -> None:
        self.source = source
        self.bus = bus
        self.book = book
        self.interval = max(2.0, interval)
        self.agent_map = agent_map or {}
        self.machine = machine
        self.approver = approver
        self.seen: dict[str, tuple[str, str]] = {}
        self.baseline = False
        self.error = ""
        self.stop = threading.Event()
        self.thread: threading.Thread | None = None

    def agent_of(self, task: dict) -> str:
        a = task.get("assignee") or "unassigned"
        return self.agent_map.get(a, a)

    # ---- one poll: compare with what was seen and publish the differences
    def poll(self) -> int:
        try:
            tasks = self.source.read()
            self.error = ""
        except Exception as e:  # noqa: BLE001 - a busy or missing board must never crash the server
            self.error = f"{type(e).__name__}: {e}"[:200]
            return 0
        changes = 0
        for t in reversed(tasks):  # oldest first, so events come out in order
            key = (t["status"], t["assignee"])
            before = self.seen.get(t["id"])
            self.seen[t["id"]] = key
            if before == key:
                continue
            if not self.baseline:
                if t["status"] in ("claimed", "working", "blocked"):
                    self.apply(t, previous=None, fresh=False)
                continue
            self.apply(t, previous=before[0] if before else None, fresh=True)
            changes += 1
        self.baseline = True
        return changes

    def apply(self, t: dict, previous: str | None, fresh: bool = True, replay: bool = False) -> None:
        from agui import TASK_EVENT, custom  # local import keeps this module usable on its own
        agent = self.agent_of(t)
        self.bus.publish(custom(TASK_EVENT, {"id": t["id"], "agent": agent, "title": t["title"],
                                             "status": t["status"], "previous": previous or "",
                                             "replay": replay}))
        self.bus.agent(agent, SCREEN.get(t["status"], "working"),
                       task=t["title"] if t["status"] in ("claimed", "working", "blocked") else "",
                       sample=replay)
        if t["status"] == "blocked":
            self.bus.needs_you(t["id"], agent, t["title"], t["reason"] or "Agent is waiting for you")
        elif previous == "blocked" or t["status"] in ("done", "archived"):
            self.bus.clear_needs_you(t["id"])
        if t["status"] == "done" and fresh and not replay and self.book is not None and self.book.enabled:
            rec = self.book.issue(agent=agent, task=t["id"], title=t["title"], result="done",
                                  machine=self.machine, source="hermes-board",
                                  approvedBy=self.approver, note=t["reason"])
            self.bus.receipt(rec)

    # ---- replay past tasks without writing anything
    def replay(self, speed: float = 1.0, limit: int = 30) -> int:
        tasks = list(reversed(self.source.read(limit=limit)))
        for t in tasks:
            if self.stop.is_set():
                break
            path = ["claimed", "working", t["status"]] if t["status"] in ("done", "blocked") else [t["status"]]
            prev = None
            for st in path:
                self.apply({**t, "status": st}, previous=prev, fresh=False, replay=True)
                prev = st
                time.sleep(max(0.05, 1.5 / max(speed, 0.1)))
            if t["status"] == "done":
                from agui import RECEIPT, custom
                self.bus.publish(custom(RECEIPT, {"id": "replay_" + t["id"], "agent": self.agent_of(t),
                                                  "task": t["id"], "title": t["title"], "result": "done",
                                                  "replay": True, "note": "Replay only: not a real receipt"}))
        return len(tasks)

    # ---- background loop
    def start(self) -> "BoardWatcher":
        def loop():
            while not self.stop.is_set():
                self.poll()
                if self.error:
                    sys.stderr.write(f"board: {self.error}\n")
                self.stop.wait(self.interval)
        self.thread = threading.Thread(target=loop, name="board-watcher", daemon=True)
        self.thread.start()
        return self

    def status(self) -> dict:
        return {"connected": not self.error and self.baseline, "error": self.error,
                "tasks": len(self.seen), "interval": self.interval, **self.source.describe()}


def parse_map(raw: str) -> dict:
    """'deploy-ship=cindy, linux-chief=sentinel' -> {'deploy-ship': 'cindy', ...}"""
    out = {}
    for part in (raw or "").split(","):
        if "=" in part:
            k, v = part.split("=", 1)
            if k.strip() and v.strip():
                out[k.strip()] = v.strip()
    return out
