#!/usr/bin/env python3
"""Two-way sync between a Notion "Agent Tasks" data source and an Obsidian vault.

Config comes from the environment (see fleet.env.example):
  NOTION_TOKEN, NOTION_DATA_SOURCE_ID, FLEET_VAULT, FLEET_MACHINE
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

NOTION_VERSION = "2025-09-03"
STATUSES = ["Todo", "Running", "Review", "Blocked", "Done", "Failed", "Cancelled"]
FIELDS = ["task_id", "status", "agent", "machine", "priority", "due"]
NOTION_PROPS = {
    "task_id": "Task ID",
    "status": "Status",
    "agent": "Agent",
    "machine": "Machine",
    "priority": "Priority",
    "due": "Due",
}
SELECT_FIELDS = {"status", "agent", "machine", "priority"}
NOTES_LIMIT = 2000


@dataclass
class Task:
    title: str
    notes: str = ""
    notion_id: str = ""
    task_id: str = ""
    status: str = "Todo"
    agent: str = ""
    machine: str = ""
    priority: str = ""
    due: str = ""
    edited: str = ""  # Notion last_edited_time
    path: Path | None = field(default=None, compare=False)

    def content_hash(self) -> str:
        payload = [self.title.strip(), self.notes.strip()] + [getattr(self, f).strip() for f in FIELDS]
        return hashlib.sha256("\x1f".join(payload).encode()).hexdigest()


# ---------- Notion ----------

class Notion:
    def __init__(self, token: str, data_source_id: str):
        self.token = token
        self.ds = data_source_id

    def _req(self, method: str, path: str, body: dict | None = None) -> dict:
        req = urllib.request.Request(
            f"https://api.notion.com/v1{path}",
            method=method,
            data=json.dumps(body).encode() if body is not None else None,
            headers={
                "Authorization": f"Bearer {self.token}",
                "Notion-Version": NOTION_VERSION,
                "Content-Type": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            raise SystemExit(f"Notion {method} {path} failed: {e.code} {e.read().decode()[:500]}")

    def query(self, filter_: dict | None = None) -> list[dict]:
        out, cursor = [], None
        while True:
            body: dict = {"page_size": 100}
            if cursor:
                body["start_cursor"] = cursor
            if filter_:
                body["filter"] = filter_
            res = self._req("POST", f"/data_sources/{self.ds}/query", body)
            out += res["results"]
            if not res.get("has_more"):
                return out
            cursor = res["next_cursor"]

    def create(self, t: Task) -> dict:
        return self._req("POST", "/pages", {
            "parent": {"type": "data_source_id", "data_source_id": self.ds},
            "properties": task_to_props(t),
        })

    def update(self, t: Task) -> dict:
        return self._req("PATCH", f"/pages/{t.notion_id}", {"properties": task_to_props(t)})


def _text(s: str) -> list[dict]:
    return [{"type": "text", "text": {"content": s[:NOTES_LIMIT]}}] if s else []


def task_to_props(t: Task) -> dict:
    props: dict = {"Name": {"title": _text(t.title)}, "Notes": {"rich_text": _text(t.notes)}}
    for f, name in NOTION_PROPS.items():
        v = getattr(t, f)
        # Notion rejects {"select": null} / {"date": null} on create and update, so blanks are omitted.
        if not v and (f in SELECT_FIELDS or f == "due"):
            continue
        if f in SELECT_FIELDS:
            props[name] = {"select": {"name": v} if v else None}
        elif f == "due":
            props[name] = {"date": {"start": v} if v else None}
        else:
            props[name] = {"rich_text": _text(v)}
    return props


def _plain(rich: list[dict]) -> str:
    return "".join(x.get("plain_text") or x.get("text", {}).get("content", "") for x in rich or [])


def page_to_task(p: dict) -> Task:
    pr = p["properties"]
    t = Task(
        title=_plain(pr.get("Name", {}).get("title")),
        notes=_plain(pr.get("Notes", {}).get("rich_text")),
        notion_id=p["id"],
        edited=p["last_edited_time"],
    )
    for f, name in NOTION_PROPS.items():
        v = pr.get(name, {})
        if f in SELECT_FIELDS:
            setattr(t, f, (v.get("select") or {}).get("name", ""))
        elif f == "due":
            setattr(t, f, (v.get("date") or {}).get("start", ""))
        else:
            setattr(t, f, _plain(v.get("rich_text")))
    return t


# ---------- Vault ----------

FM_RE = re.compile(r"\A---\n(.*?)\n---\n?(.*)\Z", re.S)


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60] or "task"


def read_task(path: Path) -> Task:
    raw = path.read_text(encoding="utf-8")
    m = FM_RE.match(raw)
    meta, body = {}, raw
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip().strip('"')
        body = m.group(2)
    lines = body.lstrip("\n").splitlines()
    title = path.stem
    if lines and lines[0].startswith("# "):
        title, lines = lines[0][2:].strip(), lines[1:]
    t = Task(title=title, notes="\n".join(lines).strip(), notion_id=meta.get("notion_id", ""), path=path)
    for f in FIELDS:
        setattr(t, f, meta.get(f, getattr(t, f)))
    return t


def render_task(t: Task) -> str:
    fm = ["---", f"notion_id: {t.notion_id}"] + [f"{f}: {getattr(t, f)}" for f in FIELDS]
    fm += [f"tags: [agent-task, {slug(t.status)}]", "---", ""]
    return "\n".join(fm) + f"# {t.title}\n\n{t.notes.strip()}\n"


class Vault:
    def __init__(self, root: Path):
        self.root = root
        self.dir = root / "Tasks"
        self.archive = self.dir / "_archive"
        self.conflicts = self.dir / "_conflicts"
        self.state_path = root / ".fleet" / "state.json"
        self.dir.mkdir(parents=True, exist_ok=True)
        self.state: dict = json.loads(self.state_path.read_text()) if self.state_path.exists() else {}

    def tasks(self) -> list[Task]:
        return [read_task(p) for p in sorted(self.dir.glob("*.md"))]

    def write(self, t: Task) -> Path:
        path = t.path or self.dir / f"{slug(t.task_id or t.title)}.md"
        if t.path is None and path.exists() and read_task(path).notion_id not in ("", t.notion_id):
            path = self.dir / f"{slug(t.task_id or t.title)}-{t.notion_id[:8]}.md"
        path.write_text(render_task(t), encoding="utf-8")
        t.path = path
        return path

    def remember(self, t: Task) -> None:
        self.state[t.notion_id] = {"edited": t.edited, "hash": t.content_hash()}

    def save_state(self) -> None:
        self.state_path.parent.mkdir(parents=True, exist_ok=True)
        self.state_path.write_text(json.dumps(self.state, indent=2, sort_keys=True))


# ---------- Sync ----------

def sync(notion: Notion, vault: Vault, log=print) -> dict:
    counts = {"pulled": 0, "pushed": 0, "created": 0, "conflicts": 0, "archived": 0}
    remote = {t.notion_id: t for t in map(page_to_task, notion.query())}
    local = {t.notion_id: t for t in vault.tasks() if t.notion_id}

    for nid, r in remote.items():
        l, st = local.get(nid), vault.state.get(nid)
        if l is None:
            vault.write(r)
            counts["pulled"] += 1
        else:
            # Hashes, not last_edited_time: Notion rounds that timestamp to the minute.
            if st is None:
                remote_changed = local_changed = l.content_hash() != r.content_hash()
            else:
                remote_changed = st["hash"] != r.content_hash()
                local_changed = st["hash"] != l.content_hash()
            if remote_changed and local_changed:
                vault.conflicts.mkdir(exist_ok=True)
                conflict = vault.conflicts / f"{l.path.stem}.{r.edited[:16].replace(':', '')}.md"
                conflict.write_text(render_task(l), encoding="utf-8")
                r.path = l.path
                vault.write(r)
                counts["conflicts"] += 1
                log(f"conflict: {r.title} (Notion kept, local copy at {conflict.name})")
            elif remote_changed:
                r.path = l.path
                vault.write(r)
                counts["pulled"] += 1
            elif local_changed:
                l.edited = notion.update(l)["last_edited_time"]
                r = l
                counts["pushed"] += 1
        vault.remember(r)

    for t in vault.tasks():
        if not t.notion_id:
            page = notion.create(t)
            t.notion_id, t.edited = page["id"], page["last_edited_time"]
            vault.write(t)
            vault.remember(t)
            counts["created"] += 1

    for nid in list(vault.state):
        if nid not in remote:
            l = local.get(nid)
            if l and l.path and l.path.exists():
                vault.archive.mkdir(exist_ok=True)
                l.path.rename(vault.archive / l.path.name)
                counts["archived"] += 1
            del vault.state[nid]

    vault.save_state()
    return counts


def git_commit(root: Path, push: bool) -> None:
    if not (root / ".git").exists():
        return
    subprocess.run(["git", "-C", str(root), "add", "-A"], check=True)
    if subprocess.run(["git", "-C", str(root), "diff", "--cached", "--quiet"]).returncode == 0:
        return
    if subprocess.run(["git", "-C", str(root), "commit", "-qm", "fleet: task sync"]).returncode != 0:
        print("vault git commit failed (set git user.name/user.email in the vault repo)", file=sys.stderr)
        return
    if push and subprocess.run(["git", "-C", str(root), "remote"], capture_output=True, text=True).stdout.strip():
        subprocess.run(["git", "-C", str(root), "push", "-q"], check=False)


# ---------- Posting ----------

def upsert(notion: Notion, t: Task) -> dict:
    existing = []
    if t.task_id:
        existing = notion.query({"property": "Task ID", "rich_text": {"equals": t.task_id}})
    if existing:
        cur = page_to_task(existing[0])
        for f in ["title", "notes"] + FIELDS:
            v = getattr(t, f)
            if v:
                setattr(cur, f, v)
        return notion.update(cur)
    return notion.create(t)


BOARD_RE = re.compile(r"^\W*(t_[0-9a-f]+)\s+(running|blocked|done|todo|queued)\s+(\S+)\s+(.+?)\s*$", re.I)
BOARD_STATUS = {"running": "Running", "blocked": "Blocked", "done": "Done", "todo": "Todo", "queued": "Todo"}


def parse_board(text: str, machine: str) -> list[Task]:
    out = []
    for line in text.splitlines():
        m = BOARD_RE.match(line)
        if m:
            tid, st, agent, title = m.groups()
            out.append(Task(title=title, task_id=tid, status=BOARD_STATUS[st.lower()], agent=agent, machine=machine))
    return out


# ---------- Roster ----------

def load_roster() -> dict:
    path = Path(os.environ.get("FLEET_ROSTER", Path(__file__).resolve().parents[1] / "fleet" / "roster.json"))
    try:
        return json.loads(Path(path).read_text())
    except (OSError, ValueError):
        return {}


def machine_for(t: Task, roster: dict) -> str:
    return t.machine or roster.get("agents", {}).get(t.agent, "")


# ---------- Spynel ----------

SPYNEL_STATUS = {
    "todo": "Todo", "working": "Running", "review": "Review", "reviewing": "Review",
    "waiting": "Blocked", "done": "Done", "failed": "Failed", "cancelled": "Cancelled",
}
SPYNEL_PREFIX = "spynel:"


def split_front_matter(raw: str) -> tuple[dict, str]:
    """Top-level scalar keys only; nested YAML (notify, completion_summary) is ignored."""
    m = FM_RE.match(raw)
    if not m:
        return {}, raw
    meta = {}
    for line in m.group(1).splitlines():
        if line[:1] in (" ", "\t", "-", "#") or ":" not in line:
            continue
        k, v = line.split(":", 1)
        v = v.strip()
        if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
            v = v[1:-1]
        meta[k.strip()] = v
    return meta, m.group(2)


def last_progress(body: str, limit: int = 1500) -> str:
    m = re.search(r"^## Progress\s*$(.*?)(?=^## |\Z)", body, re.M | re.S)
    if not m:
        return ""
    entries = [e.strip() for e in re.split(r"\n(?=- )", m.group(1).strip()) if e.strip()]
    return entries[-1][:limit] if entries else ""


def read_spynel(ws: Path, machine: str) -> list[Task]:
    root = ws / ".spynel" / "tasks"
    out = []
    for folder, status in SPYNEL_STATUS.items():
        d = root / folder
        if not d.is_dir():
            continue
        for p in sorted(d.glob("*.md")):
            if p.is_symlink() or p.name == "AGENTS.md":
                continue
            meta, body = split_front_matter(p.read_text(encoding="utf-8", errors="replace"))
            out.append(Task(
                title=meta.get("title") or p.stem,
                task_id=SPYNEL_PREFIX + (meta.get("id") or p.stem),
                status=status, agent="spynel", machine=machine,
                notes=last_progress(body),
            ))
    return out


def spynel_mirror(notion: Notion, ws: Path, machine: str) -> int:
    """Spynel owns its tasks: Notion rows for them are overwritten from the task files."""
    by_tid = {t.task_id: t for t in map(page_to_task, notion.query()) if t.task_id.startswith(SPYNEL_PREFIX)}
    n = 0
    for st in read_spynel(ws, machine):
        ex = by_tid.get(st.task_id)
        if ex is None:
            notion.create(st)
            n += 1
        elif (ex.title, ex.status, ex.notes, ex.agent, ex.machine) != (st.title, st.status, st.notes, st.agent, st.machine):
            st.notion_id, st.priority, st.due = ex.notion_id, ex.priority, ex.due
            notion.update(st)
            n += 1
    return n


def spynel_intake(notion: Notion, ws: Path, run=subprocess.run, log=print) -> int:
    """Notion rows assigned to agent 'spynel' without a Task ID become new Spynel tasks."""
    todo = ws / ".spynel" / "tasks" / "todo"
    n = 0
    for t in map(page_to_task, notion.query({"property": "Agent", "select": {"equals": "spynel"}})):
        if t.task_id or t.status not in ("", "Todo"):
            continue
        before = set(todo.glob("*.md")) if todo.is_dir() else set()
        request = t.title + (f"\n\n{t.notes}" if t.notes else "")
        r = run(["spynel", "task", "--", request], cwd=str(ws), capture_output=True, text=True, timeout=120)
        new = (set(todo.glob("*.md")) if todo.is_dir() else set()) - before
        if r.returncode != 0 or len(new) != 1:
            log(f"spynel intake failed for '{t.title}': rc={r.returncode} new={len(new)} {(r.stderr or r.stdout)[-300:]}")
            continue
        meta, _ = split_front_matter(new.pop().read_text(encoding="utf-8"))
        t.task_id = SPYNEL_PREFIX + meta.get("id", "")
        t.status = "Todo"
        notion.update(t)
        n += 1
    return n


# ---------- Worker ----------

PRIORITY_ORDER = {"P0": 0, "P1": 1, "P2": 2}


def claimable(rows: list[Task], machine: str, roster: dict, cua: bool) -> list[tuple[Task, str]]:
    """Agents listed under roster "self_managed" (Spynel, Hermes) claim their own tasks."""
    skip = set(roster.get("self_managed", [])) | {"spynel"}
    out = []
    for t in rows:
        if t.status != "Todo" or t.agent in skip or t.task_id.startswith(SPYNEL_PREFIX):
            continue
        m = machine_for(t, roster)
        if m == machine or (cua and m.startswith("cua:")):
            out.append((t, m))
    return sorted(out, key=lambda x: PRIORITY_ORDER.get(x[0].priority, 9))


def build_prompt(t: Task, machine: str, roster: dict | None = None) -> str:
    role = (roster or {}).get("agent_roles", {}).get(t.agent)
    who = (f"You are fleet agent '{t.agent}'" + (f" (role: {role})" if role else "")) if t.agent else "You are a fleet agent"
    return (
        f"{who} running on computer '{machine}'. Read AGENTS.md in the working directory first if it exists.\n"
        f"Task {t.task_id or t.notion_id}: {t.title}\n\n{t.notes}\n\n"
        "Do the task. If you are blocked on a human decision, stop and say exactly what is needed. "
        "End with a short summary of what you did and how you verified it."
    )


def run_task(t: Task, machine: str, roster: dict, run=subprocess.run) -> tuple[bool, str]:
    prompt = build_prompt(t, machine, roster)
    timeout = int(os.environ.get("FLEET_TASK_TIMEOUT", "3600"))
    workdir = os.path.expanduser(os.environ.get("FLEET_WORKDIR", "~/work"))
    if machine.startswith("cua:"):
        box = roster.get("cua_sandboxes", {}).get(machine, {})
        cmd = ["cua", "agent", "run", box.get("ref", machine[4:]), box.get("harness", "claude-code"), prompt, "-f", "--exit-when-idle"]
        for key in box.get("env_from_host", []):
            cmd += ["--env-from-host", key]
    elif os.environ.get("FLEET_RUNNER", "droid") == "claude":
        # Claude Code against the LiteLLM bridge (ANTHROPIC_BASE_URL / ANTHROPIC_AUTH_TOKEN from agenthub secrets).
        cmd = ["claude", "-p", prompt, "--output-format", "json", "--permission-mode", "acceptEdits",
               "--model", os.environ.get("FLEET_MODEL", "smart")]
    else:
        cmd = ["droid", "exec", "--auto", os.environ.get("FLEET_AUTO", "medium"), "-o", "json", "--cwd", workdir, prompt]
    try:
        r = run(cmd, capture_output=True, text=True, timeout=timeout, cwd=workdir if os.path.isdir(workdir) else None)
    except subprocess.TimeoutExpired:
        return False, f"timed out after {timeout}s"
    except FileNotFoundError as e:
        return False, f"runner missing: {e}"
    out = (r.stdout or "").strip()
    if cmd[0] in ("droid", "claude"):
        try:
            res = json.loads(out.splitlines()[-1])
            return r.returncode == 0 and not res.get("is_error"), str(res.get("result", ""))
        except (ValueError, IndexError):
            pass
    return r.returncode == 0, (out or r.stderr or "")[-1500:]


def work_once(notion: Notion, machine: str, roster: dict, cua: bool, run=subprocess.run, log=print) -> str | None:
    rows = list(map(page_to_task, notion.query({"property": "Status", "select": {"equals": "Todo"}})))
    picks = claimable(rows, machine, roster, cua)
    if not picks:
        return None
    t, m = picks[0]
    brief = t.notes
    t.status, t.machine = "Running", m
    t.notes = f"[claimed by {machine} at {now()}]\n{brief}".strip()
    notion.update(t)
    log(f"working on {t.task_id or t.title} via {m}")
    ok, summary = run_task(Task(**{**t.__dict__, "notes": brief}), m, roster, run)
    t.status = "Done" if ok else "Blocked"
    if ok and t.task_id.startswith(REVIEW_PREFIX) and apply_verdict(notion, t, summary) is None:
        t.status = "Blocked"
        summary = "No 'VERDICT: PASS' or 'VERDICT: FAIL' line; the reviewed task stays in Review.\n" + summary
    reviewer = roster.get("reviews", {}).get(t.agent)
    if ok and reviewer:
        t.task_id = t.task_id or f"{t.agent}:{t.notion_id[:8]}"
        t.status = "Review"
        request_review(notion, t, reviewer, summary, roster, brief)
    t.notes = f"[{t.status.lower()} by {machine} at {now()}]\n{summary.strip()}\n\n--- brief ---\n{brief}"[:NOTES_LIMIT]
    notion.update(t)
    logdir = Path("~/.fleet/logs").expanduser()
    logdir.mkdir(parents=True, exist_ok=True)
    (logdir / f"{slug(t.task_id or t.title)}.log").write_text(summary)
    return t.status


REVIEW_PREFIX = "review:"
MAX_REVIEW_ROUNDS = 2
VERDICT_RE = re.compile(r"^[^\w\n]*VERDICT[ \t]*:[ \t]*(PASS|FAIL)\b[^\w\n]*(.*)$", re.I | re.M)
ROUND_RE = re.compile(r"^Review \(round (\d+)\):")


def review_round(title: str) -> int:
    m = ROUND_RE.match(title)
    return int(m.group(1)) if m else 1


def request_review(notion: Notion, t: Task, reviewer: str, summary: str, roster: dict, brief: str = "") -> None:
    rid = REVIEW_PREFIX + t.task_id
    prev = notion.query({"property": "Task ID", "rich_text": {"equals": rid}})
    rnd = review_round(page_to_task(prev[0]).title) + 1 if prev else 1
    title = f"Review: {t.title}" if rnd == 1 else f"Review (round {rnd}): {t.title}"
    notes = (
        f"Review {t.agent}'s work on {t.task_id} ({t.title}), done on {t.machine}. Round {rnd} of {MAX_REVIEW_ROUNDS}.\n"
        f"Their summary: {summary.strip()[:900]}\n\n"
        f"Task brief: {brief.strip()[:500]}\n\n"
        "Check the change and run the relevant tests; do not fix it yourself. End your reply with exactly one line:\n"
        "VERDICT: PASS - <evidence>\nor\nVERDICT: FAIL - <what to fix>"
    )
    upsert(notion, Task(title=title[:200], task_id=rid, status="Todo",
                        agent=reviewer, machine=roster.get("agents", {}).get(reviewer, ""), notes=notes[:NOTES_LIMIT]))


def apply_verdict(notion: Notion, review: Task, summary: str) -> str | None:
    """Move the reviewed task by the reviewer's last VERDICT line: PASS -> Done, FAIL -> Todo
    (Blocked once MAX_REVIEW_ROUNDS reviews failed). None when no verdict was given."""
    found = VERDICT_RE.findall(summary)
    if not found:
        return None
    verdict, detail = found[-1][0].upper(), found[-1][1].strip(" *")
    rows = notion.query({"property": "Task ID", "rich_text": {"equals": review.task_id[len(REVIEW_PREFIX):]}})
    if not rows or page_to_task(rows[0]).status != "Review":
        return ""  # gone, or a human already moved it
    orig = page_to_task(rows[0])
    rnd = review_round(review.title)
    orig.status = "Done" if verdict == "PASS" else ("Blocked" if rnd >= MAX_REVIEW_ROUNDS else "Todo")
    stop = f" (stopped after {rnd} failed reviews; needs a human)" if orig.status == "Blocked" else ""
    orig.notes = f"[{review.agent} review {rnd}: {verdict} at {now()}{stop}] {detail}\n\n{orig.notes}"[:NOTES_LIMIT]
    notion.update(orig)
    return orig.status


def claim_next(notion: Notion, agent: str, machine: str) -> Task | None:
    """Claim the highest-priority Todo task for a self-managed agent (Hermes, etc.)."""
    rows = [t for t in map(page_to_task, notion.query({"property": "Agent", "select": {"equals": agent}})) if t.status == "Todo"]
    if not rows:
        return None
    t = sorted(rows, key=lambda t: PRIORITY_ORDER.get(t.priority, 9))[0]
    t.task_id = t.task_id or f"{agent}:{t.notion_id[:8]}"
    t.status, t.machine = "Running", t.machine or machine
    t.edited = notion.update(t)["last_edited_time"]
    return t


def now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


# ---------- CLI ----------

def env(name: str, default: str | None = None) -> str:
    v = os.environ.get(name, default)
    if not v:
        raise SystemExit(f"{name} is not set (see ~/.config/fleet/fleet.env)")
    return v


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="fleet-task", description="Fleet task board: Notion <-> Obsidian <-> Spynel <-> worker computers")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("sync", help="Spynel intake+mirror (if configured), then two-way Notion/vault sync")
    s.add_argument("--git", action="store_true", help="commit vault changes (and push if a remote exists)")
    p = sub.add_parser("post", help="create or update a task (matched by --id)")
    p.add_argument("title", nargs="?", default="")
    p.add_argument("--id", dest="task_id", default="")
    p.add_argument("--status", choices=STATUSES, default="")
    p.add_argument("--agent", default="")
    p.add_argument("--notes", default="")
    p.add_argument("--priority", choices=["P0", "P1", "P2"], default="")
    p.add_argument("--machine", default="", help="computer name or cua:<sandbox>; defaults to the agent's roster computer")
    b = sub.add_parser("import-board", help="post every line of an agent board dump (file or - for stdin)")
    b.add_argument("file")
    w = sub.add_parser("work", help="claim and run Todo tasks assigned to this computer")
    w.add_argument("--loop", action="store_true", help="keep polling instead of running one task")
    w.add_argument("--interval", type=int, default=60)
    nx = sub.add_parser("next", help="claim the top Todo task for a self-managed agent and print it as JSON")
    nx.add_argument("--agent", required=True)
    sub.add_parser("list", help="show tasks in Notion")
    sub.add_parser("roster", help="show computers and agent assignments")
    a = ap.parse_args(argv)

    roster = load_roster()
    machine = os.environ.get("FLEET_MACHINE") or os.uname().nodename
    if a.cmd == "roster":
        for name, c in roster.get("computers", {}).items():
            agents = [ag for ag, m in roster.get("agents", {}).items() if m == name]
            print(f"{name:<15} {c.get('role', ''):<7} {', '.join(agents)}")
        for name, c in roster.get("cua_sandboxes", {}).items():
            print(f"{name:<15} cua     {c.get('harness', 'claude-code')} @ {c.get('ref', name[4:])}")
        return 0

    notion = Notion(env("NOTION_TOKEN"), env("NOTION_DATA_SOURCE_ID"))

    if a.cmd == "sync":
        ws = os.environ.get("FLEET_SPYNEL_WORKSPACE")
        if ws and (Path(ws).expanduser() / ".spynel").is_dir():
            wsp = Path(ws).expanduser()
            print(json.dumps({"spynel_intake": spynel_intake(notion, wsp), "spynel_mirrored": spynel_mirror(notion, wsp, machine)}))
        vault_root = Path(env("FLEET_VAULT")).expanduser()
        print(json.dumps(sync(notion, Vault(vault_root))))
        if a.git:
            git_commit(vault_root, push=True)
    elif a.cmd == "post":
        if not a.title and not a.task_id:
            raise SystemExit("give a title or --id")
        t = Task(title=a.title, task_id=a.task_id, status=a.status, agent=a.agent,
                 notes=a.notes, priority=a.priority, machine=a.machine)
        t.machine = machine_for(t, roster)
        page = upsert(notion, t)
        print(page.get("url", page["id"]))
    elif a.cmd == "import-board":
        text = sys.stdin.read() if a.file == "-" else Path(a.file).read_text()
        tasks = parse_board(text, machine)
        for t in tasks:
            upsert(notion, t)
        print(f"posted {len(tasks)} tasks")
    elif a.cmd == "work":
        cua = os.environ.get("FLEET_CUA", "0") == "1"
        while True:
            status = work_once(notion, machine, roster, cua)
            if not a.loop:
                print(status or "nothing to do")
                break
            if status is None:
                time.sleep(a.interval)
    elif a.cmd == "next":
        t = claim_next(notion, a.agent, machine)
        print(json.dumps({} if t is None else {"task_id": t.task_id, "title": t.title, "notes": t.notes,
                                               "priority": t.priority, "machine": t.machine, "notion_id": t.notion_id}))
    elif a.cmd == "list":
        rank = {s: i for i, s in enumerate(STATUSES)}
        for t in sorted(map(page_to_task, notion.query()), key=lambda t: rank.get(t.status, 9)):
            print(f"{t.status:<9} {t.task_id:<20} {t.agent:<8} {t.machine:<14} {t.title}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
