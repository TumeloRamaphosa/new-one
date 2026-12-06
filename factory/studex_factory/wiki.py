"""LLM wiki (Karpathy-style) on top of the Obsidian second brain.

Raw material (agent logs, agent notes, Inbox, research clippings) is messy and append-only.
Once a night the compiler reads what changed and rewrites a small set of clean, linked wiki pages under
Wiki/: one page per topic, plus Wiki/index.md. Agents read the wiki first, raw notes second.

  raw notes  ──(compile, nightly 02:00 SAST)──▶  Wiki/<Topic>.md  +  Wiki/index.md
"""
from __future__ import annotations

import datetime as dt
import json
import re
from pathlib import Path

from . import llm
from .config import settings
from .vault import Vault, now, slugify

WIKI_DIR = "Wiki"
STATE_FILE = ".factory-wiki-state.json"
RAW_DIRS = [settings.agents_dir, settings.inbox_dir, "Research", "Daily"]

PLAN_PROMPT = """You maintain the Studex Group wiki, an Obsidian LLM wiki. Below are NEW raw notes and the list of
existing wiki pages. Decide which wiki topic pages these notes should update or create.
Return JSON only: {"topics": [{"title": "Topic Title", "sources": ["path/of/raw/note.md", ...]}]}
Prefer updating existing pages. Topics are durable things (a company, product, agent, project, decision area,
person, market), never a single day. At most 12 topics."""

PAGE_PROMPT = """Rewrite the wiki page "{title}" for the Studex Group Obsidian wiki.
Merge the CURRENT PAGE with the NEW SOURCES. Keep every fact that is still true, drop what the sources show is
outdated, never invent facts. Write in plain English for a busy founder.
Structure: a 2-3 sentence summary, then short sections (## headings). Link other topics with [[Topic]].
End with "## Sources" listing the raw notes as [[path-without-.md]].
Never include keys, tokens, passwords or machine addresses. Output markdown only, no front matter."""


def _state(vault: Vault) -> dict:
    p = vault.root / WIKI_DIR / STATE_FILE
    return json.loads(p.read_text()) if p.exists() else {"last_compile": 0}


def _save_state(vault: Vault, state: dict) -> None:
    p = vault.root / WIKI_DIR / STATE_FILE
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(state, indent=2))


def changed_raw_notes(vault: Vault, since: float) -> list[Path]:
    out = []
    for d in RAW_DIRS:
        base = vault.root / d
        if base.exists():
            out += [p for p in base.rglob("*.md") if p.stat().st_mtime > since]
    return sorted(out)


def _json_from(text: str) -> dict:
    m = re.search(r"\{.*\}", text, re.S)
    return json.loads(m.group(0)) if m else {"topics": []}


def compile_wiki(vault: Vault, chat_fn=llm.chat, max_chars: int = 24000) -> dict:
    state = _state(vault)
    changed = changed_raw_notes(vault, state["last_compile"])
    if not changed:
        return {"ok": True, "updated": [], "note": "nothing new since last compile"}

    wiki = vault.root / WIKI_DIR
    existing = sorted(p.stem for p in wiki.glob("*.md") if p.stem != "index") if wiki.exists() else []
    listing, budget = [], max_chars
    for p in changed:
        snippet = p.read_text(encoding="utf-8", errors="ignore")[:1500]
        rel = str(p.relative_to(vault.root))
        budget -= len(snippet)
        if budget < 0:
            break
        listing.append(f"### {rel}\n{snippet}")

    plan = _json_from(chat_fn([
        {"role": "system", "content": PLAN_PROMPT},
        {"role": "user", "content": f"EXISTING PAGES: {existing}\n\nNEW RAW NOTES:\n\n" + "\n\n".join(listing)},
    ])["content"] or "{}")

    updated = []
    for topic in plan.get("topics", [])[:12]:
        title = slugify(topic.get("title", ""))
        if not title:
            continue
        page = wiki / f"{title}.md"
        current = page.read_text(encoding="utf-8") if page.exists() else "(new page)"
        sources = []
        for rel in topic.get("sources", [])[:10]:
            n = vault.read(rel)
            if n:
                sources.append(f"### {rel}\n{n.body[:4000]}")
        body = chat_fn([
            {"role": "system", "content": PAGE_PROMPT.format(title=title)},
            {"role": "user", "content": f"CURRENT PAGE:\n{current}\n\nNEW SOURCES:\n\n" + "\n\n".join(sources)},
        ])["content"].strip()
        stamp = now().strftime("%Y-%m-%d %H:%M")
        page.parent.mkdir(parents=True, exist_ok=True)
        page.write_text(f"---\ntitle: {title}\ntype: wiki\nupdated: {stamp}\ncompiled_by: studex-factory\n---\n\n"
                        f"# {title}\n\n{body}\n", encoding="utf-8")
        updated.append(title)

    write_index(vault)
    state["last_compile"] = dt.datetime.now().timestamp()
    _save_state(vault, state)
    vault.commit(f"wiki: compiled {len(updated)} pages ({now():%Y-%m-%d %H:%M} SAST)")
    return {"ok": True, "updated": updated, "raw_notes_read": len(listing)}


def write_index(vault: Vault) -> Path:
    wiki = vault.root / WIKI_DIR
    wiki.mkdir(parents=True, exist_ok=True)
    lines = ["# Studex Wiki", "", "Compiled nightly from agent logs, notes and research. Start here.", ""]
    for p in sorted(wiki.glob("*.md")):
        if p.stem == "index":
            continue
        text = p.read_text(encoding="utf-8", errors="ignore")
        summary = next((l for l in text.split("\n# ", 1)[-1].splitlines()[1:] if l.strip()), "")
        lines.append(f"- [[{p.stem}]] — {summary[:140]}")
    out = wiki / "index.md"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return out
