"""The Obsidian second brain: read, search and write markdown notes, and sync them through GitHub."""
from __future__ import annotations

import datetime as dt
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path

SAST = dt.timezone(dt.timedelta(hours=2))
SKIP_DIRS = {".git", ".obsidian", ".trash", "node_modules"}
WIKILINK = re.compile(r"\[\[([^\]|#]+)")


def now() -> dt.datetime:
    return dt.datetime.now(SAST)


def slugify(text: str) -> str:
    text = re.sub(r"[^\w\s-]", "", text).strip()
    return re.sub(r"\s+", " ", text)[:80] or "note"


@dataclass
class Note:
    path: Path
    title: str
    body: str

    @property
    def links(self) -> list[str]:
        return sorted({m.strip() for m in WIKILINK.findall(self.body)})


class Vault:
    def __init__(self, root: Path, repo: str = "", auto_push: bool = False):
        self.root = Path(root)
        self.repo = repo
        self.auto_push = auto_push

    # ---------- sync ----------
    def _git(self, *args: str) -> subprocess.CompletedProcess:
        return subprocess.run(["git", "-C", str(self.root), *args], capture_output=True, text=True)

    def ensure(self) -> None:
        """Clone the vault if a repo is set and it isn't here yet; otherwise just make the folder."""
        if self.repo and not (self.root / ".git").exists():
            self.root.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(["git", "clone", "--depth", "50", self.repo, str(self.root)], check=True)
        self.root.mkdir(parents=True, exist_ok=True)

    def pull(self) -> str:
        if not (self.root / ".git").exists():
            return "vault is not a git checkout; nothing to pull"
        r = self._git("pull", "--rebase", "--autostash")
        return (r.stdout + r.stderr).strip()

    def commit(self, message: str) -> str:
        if not (self.root / ".git").exists():
            return "vault is not a git checkout; saved locally"
        self._git("add", "-A")
        r = self._git("commit", "-m", message)
        out = (r.stdout + r.stderr).strip()
        if self.auto_push and r.returncode == 0:
            p = self._git("push")
            out += "\n" + (p.stdout + p.stderr).strip()
        return out

    # ---------- read ----------
    def iter_notes(self):
        if not self.root.exists():
            return
        for p in self.root.rglob("*.md"):
            if any(part in SKIP_DIRS for part in p.relative_to(self.root).parts):
                continue
            yield p

    def read(self, rel: str) -> Note | None:
        p = (self.root / rel).resolve()
        if self.root.resolve() not in p.parents or not p.exists():
            return None
        return Note(p, p.stem, p.read_text(encoding="utf-8", errors="ignore"))

    def find(self, title: str) -> Note | None:
        for p in self.iter_notes():
            if p.stem.lower() == title.lower():
                return Note(p, p.stem, p.read_text(encoding="utf-8", errors="ignore"))
        return None

    def search(self, query: str, limit: int = 5, folder: str | None = None) -> list[dict]:
        """Simple keyword scoring: title hits count triple. Good enough to start; swap for embeddings later."""
        terms = [t for t in re.findall(r"\w+", query.lower()) if len(t) > 2]
        if not terms:
            return []
        base = self.root / folder if folder else self.root
        results = []
        for p in self.iter_notes():
            if folder and base not in p.parents:
                continue
            text = p.read_text(encoding="utf-8", errors="ignore")
            low, title = text.lower(), p.stem.lower()
            score = sum(low.count(t) + 3 * title.count(t) for t in terms)
            if score:
                idx = min((low.find(t) for t in terms if t in low), default=0)
                snippet = text[max(0, idx - 120): idx + 280].replace("\n", " ")
                results.append({"path": str(p.relative_to(self.root)), "title": p.stem,
                                "score": score, "snippet": snippet})
        return sorted(results, key=lambda r: -r["score"])[:limit]

    # ---------- write ----------
    def write_note(self, folder: str, title: str, body: str, tags: list[str] | None = None,
                   author: str = "factory", links: list[str] | None = None) -> Path:
        folder_path = self.root / folder
        folder_path.mkdir(parents=True, exist_ok=True)
        path = folder_path / f"{slugify(title)}.md"
        stamp = now().strftime("%Y-%m-%d %H:%M")
        tag_line = ", ".join(tags or [])
        related = "\n".join(f"- [[{l}]]" for l in (links or []))
        front = f"---\ntitle: {title}\nauthor: {author}\ncreated: {stamp}\ntags: [{tag_line}]\n---\n\n"
        text = front + body.strip() + ("\n\n## Related\n" + related if related else "") + "\n"
        if path.exists():  # never overwrite: append as a new dated section
            text = path.read_text(encoding="utf-8") + f"\n\n## Update {stamp} ({author})\n\n{body.strip()}\n"
        path.write_text(text, encoding="utf-8")
        return path

    def log(self, agent: str, agents_dir: str, line: str) -> Path:
        """Append one line to the agent's daily log: Agents/<agent>/Log/YYYY-MM-DD.md"""
        day = now().strftime("%Y-%m-%d")
        path = self.root / agents_dir / agent / "Log" / f"{day}.md"
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists():
            path.write_text(f"# {agent} — {day}\n\n", encoding="utf-8")
        with path.open("a", encoding="utf-8") as f:
            f.write(f"- {now().strftime('%H:%M')} {line.strip()}\n")
        return path
