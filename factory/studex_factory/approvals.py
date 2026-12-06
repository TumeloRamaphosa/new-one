"""Approval gate. Agents never publish, spend, deploy, merge, delete or send on their own.
They file a request in the vault's Inbox/Approvals folder; only the founder's typed yes moves it on."""
from __future__ import annotations

import itertools
from pathlib import Path

from .config import settings
from .vault import Vault, now

_counter = itertools.count(1)


def _folder(vault: Vault) -> Path:
    return vault.root / settings.inbox_dir / "Approvals"


def request_approval(vault: Vault, agent: str, action: str, why: str, details: str = "") -> dict:
    stamp = now().strftime("%Y%m%d-%H%M%S")
    req_id = f"{stamp}-{agent}-{next(_counter)}"
    body = (f"**Agent:** [[{agent}]]\n**Action:** {action}\n**Why:** {why}\n\n{details}\n\n"
            f"**Status:** pending\n\nReply in the factory UI or set Status to `approved` / `declined` here.")
    path = _folder(vault) / f"{req_id}.md"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(f"---\nid: {req_id}\nstatus: pending\nagent: {agent}\n---\n\n# Approval: {action}\n\n{body}\n",
                    encoding="utf-8")
    return {"ok": True, "status": "pending", "id": req_id,
            "note": "Filed for the founder. Do not do the action until it is approved."}


def list_requests(vault: Vault, status: str | None = None) -> list[dict]:
    out = []
    folder = _folder(vault)
    if not folder.exists():
        return out
    for p in sorted(folder.glob("*.md")):
        text = p.read_text(encoding="utf-8")
        st = "pending"
        for line in text.splitlines():
            if line.startswith("status:"):
                st = line.split(":", 1)[1].strip()
                break
        if status and st != status:
            continue
        title = next((l[2:] for l in text.splitlines() if l.startswith("# ")), p.stem)
        out.append({"id": p.stem, "status": st, "title": title})
    return out


def decide(vault: Vault, req_id: str, decision: str, typed_by_founder: str) -> dict:
    """decision is 'approved' or 'declined'. typed_by_founder must be the founder's literal typed 'yes'/'no'."""
    if decision not in {"approved", "declined"}:
        return {"ok": False, "error": "decision must be approved or declined"}
    if decision == "approved" and typed_by_founder.strip().lower() != "yes":
        return {"ok": False, "error": "approval needs the founder's own typed yes"}
    p = _folder(vault) / f"{req_id}.md"
    if not p.exists():
        return {"ok": False, "error": "no such request"}
    text = p.read_text(encoding="utf-8").replace("status: pending", f"status: {decision}", 1)
    text = text.replace("**Status:** pending", f"**Status:** {decision} ({now():%Y-%m-%d %H:%M})", 1)
    p.write_text(text, encoding="utf-8")
    return {"ok": True, "id": req_id, "status": decision}
