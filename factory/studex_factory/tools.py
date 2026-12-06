"""Tools the talking agents can call mid-conversation.

- agent_reach_read / agent_reach_search: the Agent Reach skill (read-only internet: X, Reddit, YouTube,
  GitHub, web pages...). See skills/agent-reach/SKILL.md.
- vault_search / vault_read / vault_write: the StudEx Brain Obsidian vault.
- request_approval: anything that publishes, spends, deploys, merges, deletes or sends goes to the
  founder's approval inbox instead of happening.
"""
from __future__ import annotations

import json
import shlex
import subprocess
from typing import Callable

from .approvals import request_approval
from .config import settings
from .vault import Vault

REACH_CHANNELS = ["web", "github", "twitter", "youtube", "reddit", "linkedin", "bilibili", "v2ex",
                  "xiaohongshu", "instagram", "facebook", "xueqiu"]


def _run_reach(args: list[str], timeout: int = 90) -> str:
    try:
        r = subprocess.run([settings.agent_reach_bin, *args], capture_output=True, text=True, timeout=timeout)
    except FileNotFoundError:
        return json.dumps({"ok": False, "error": "agent-reach is not installed. Run: pipx install agent-reach "
                                                  "&& agent-reach setup"})
    except subprocess.TimeoutExpired:
        return json.dumps({"ok": False, "error": f"agent-reach timed out after {timeout}s"})
    out = (r.stdout or r.stderr).strip()
    return out[:12000]  # keep the context small


def agent_reach_read(url: str) -> str:
    return _run_reach(["read", url])


def agent_reach_search(channel: str, query: str, limit: int = 5) -> str:
    if channel not in REACH_CHANNELS:
        return json.dumps({"ok": False, "error": f"unknown channel {channel}; use one of {REACH_CHANNELS}"})
    return _run_reach([channel, "search", query, "--limit", str(int(limit))])


SCHEMAS: dict[str, dict] = {
    "agent_reach_read": {
        "description": "Read any link (X/Twitter post, Reddit thread, YouTube video incl. subtitles, GitHub repo/issue, "
                       "web page) as clean text. Read-only.",
        "parameters": {"type": "object", "properties": {"url": {"type": "string"}}, "required": ["url"]},
    },
    "agent_reach_search": {
        "description": "Search a platform: web, github, twitter, youtube, reddit, linkedin (jobs), bilibili, v2ex...",
        "parameters": {"type": "object", "properties": {
            "channel": {"type": "string", "enum": REACH_CHANNELS},
            "query": {"type": "string"},
            "limit": {"type": "integer", "default": 5}}, "required": ["channel", "query"]},
    },
    "vault_search": {
        "description": "Search the StudEx Brain Obsidian vault (our second brain) by keywords. "
                       "Set wiki_only=true to search just the compiled LLM wiki (Wiki/), which is the cleanest source.",
        "parameters": {"type": "object", "properties": {"query": {"type": "string"},
                                                        "limit": {"type": "integer", "default": 5},
                                                        "wiki_only": {"type": "boolean", "default": False}},
                       "required": ["query"]},
    },
    "vault_read": {
        "description": "Read one vault note by its path (from vault_search) or its exact title.",
        "parameters": {"type": "object", "properties": {"path_or_title": {"type": "string"}},
                       "required": ["path_or_title"]},
    },
    "vault_write": {
        "description": "Save findings, decisions or drafts as a note in your own folder of the vault. "
                       "Use [[Note Title]] links to connect ideas.",
        "parameters": {"type": "object", "properties": {
            "title": {"type": "string"}, "body": {"type": "string"},
            "tags": {"type": "array", "items": {"type": "string"}},
            "links": {"type": "array", "items": {"type": "string"}}}, "required": ["title", "body"]},
    },
    "request_approval": {
        "description": "Ask the founder for a typed yes before anything that publishes, spends, deploys, merges, "
                       "deletes, installs, changes access or sends an external message. Never do these directly.",
        "parameters": {"type": "object", "properties": {
            "action": {"type": "string"}, "why": {"type": "string"},
            "details": {"type": "string"}}, "required": ["action", "why"]},
    },
}


class Toolbox:
    def __init__(self, vault: Vault, agent_id: str, allowed: list[str]):
        self.vault = vault
        self.agent_id = agent_id
        self.allowed = [t for t in allowed if t in SCHEMAS]

    def schemas(self) -> list[dict]:
        return [{"type": "function", "function": {"name": n, **SCHEMAS[n]}} for n in self.allowed]

    def call(self, name: str, args: dict) -> str:
        if name not in self.allowed:
            return json.dumps({"ok": False, "error": f"{self.agent_id} may not use {name}"})
        fn: dict[str, Callable[..., str]] = {
            "agent_reach_read": lambda a: agent_reach_read(a["url"]),
            "agent_reach_search": lambda a: agent_reach_search(a["channel"], a["query"], a.get("limit", 5)),
            "vault_search": lambda a: json.dumps(self.vault.search(
                a["query"], a.get("limit", 5), folder="Wiki" if a.get("wiki_only") else None)),
            "vault_read": self._vault_read,
            "vault_write": self._vault_write,
            "request_approval": lambda a: json.dumps(request_approval(
                self.vault, self.agent_id, a["action"], a["why"], a.get("details", ""))),
        }
        try:
            return fn[name](args)
        except Exception as e:  # tool errors go back to the model, not the user
            return json.dumps({"ok": False, "error": f"{type(e).__name__}: {e}"})

    def _vault_read(self, a: dict) -> str:
        key = a["path_or_title"]
        note = self.vault.read(key) or self.vault.find(key)
        if not note:
            return json.dumps({"ok": False, "error": f"no note {shlex.quote(key)}"})
        return note.body[:8000]

    def _vault_write(self, a: dict) -> str:
        folder = f"{settings.agents_dir}/{self.agent_id}/Notes"
        p = self.vault.write_note(folder, a["title"], a["body"], a.get("tags"), self.agent_id, a.get("links"))
        return json.dumps({"ok": True, "saved": str(p.relative_to(self.vault.root))})
