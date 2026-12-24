"""Signed work receipts: a tamper-evident record of every task an agent finishes.

Each receipt says which agent did what, with which skill version, on which machine (code name
only), what it delivered, who checked it and who approved it. Receipts are chained: each one
carries the hash of the one before, so changing or deleting an old receipt breaks the chain.
When RECEIPT_SIGNING_KEY is set every receipt is also signed (HMAC-SHA256); the key stays in
the server's .env and is never written into a receipt or sent to a browser.

A receipt proves that a record has not changed since it was written. It does not prove the
work was good: that is what `checkedBy` (e.g. Sentinel) and `approvedBy` (the founder) are for.

Storage: <RECEIPTS_DIR>/<YYYY-MM-DD>.jsonl, append-only, private to the machine. Stdlib only.
Later, a daily hash of the chain can be anchored on a blockchain without exposing the receipts.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import re
import threading
import time
import uuid
from pathlib import Path

VERSION = 1
GENESIS = "0" * 64
FIELDS = ("agent", "task", "title", "skill", "skillVersion", "machine", "result",
          "evidence", "checkedBy", "approvedBy", "source", "note")
RESULTS = ("done", "blocked", "failed", "cancelled")
SAFE = re.compile(r"[^\w .,:;=()!?'@/#+-]")


def canonical(obj: dict) -> bytes:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def _clean(v, limit: int = 300):
    if isinstance(v, list):
        return [_clean(x, limit) for x in v[:20]]
    if v is None:
        return ""
    return SAFE.sub("", str(v))[:limit]


class ReceiptBook:
    def __init__(self, root: str, key: str = "") -> None:
        self.root = Path(root) if root else None
        self.key = key.encode() if key else b""
        self.lock = threading.Lock()
        self.last = GENESIS
        if self.root and self.root.exists():
            tail = self._all()[-1:]
            if tail:
                self.last = tail[0]["hash"]

    @property
    def enabled(self) -> bool:
        return self.root is not None

    @property
    def signed(self) -> bool:
        return bool(self.key)

    def _sign(self, digest: str) -> str:
        return hmac.new(self.key, digest.encode(), hashlib.sha256).hexdigest() if self.key else ""

    def issue(self, **kw) -> dict:
        """Write a new receipt and return it. Unknown fields are ignored; values are sanitised."""
        body = {k: _clean(kw.get(k), 2000 if k == "note" else 300) for k in FIELDS}
        if body["result"] not in RESULTS:
            body["result"] = "done"
        if not isinstance(body["evidence"], list):
            body["evidence"] = [body["evidence"]] if body["evidence"] else []
        with self.lock:
            rec = {"v": VERSION, "id": "rcpt_" + uuid.uuid4().hex[:20],
                   "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), **body, "prev": self.last}
            rec["hash"] = hashlib.sha256(canonical(rec)).hexdigest()
            rec["sig"] = self._sign(rec["hash"])
            if self.root:
                self.root.mkdir(parents=True, exist_ok=True)
                with open(self.root / (rec["at"][:10] + ".jsonl"), "a", encoding="utf-8") as f:
                    f.write(json.dumps(rec, ensure_ascii=False) + "\n")
            self.last = rec["hash"]
        return rec

    def _all(self) -> list[dict]:
        if not self.root or not self.root.exists():
            return []
        out = []
        for f in sorted(self.root.glob("*.jsonl")):
            out += [json.loads(x) for x in f.read_text(encoding="utf-8").splitlines() if x.strip()]
        return out

    def recent(self, limit: int = 50, agent: str = "") -> list[dict]:
        rows = [r for r in self._all() if not agent or r.get("agent") == agent]
        return list(reversed(rows))[:limit]

    def verify(self, rows: list[dict] | None = None) -> dict:
        """Check the whole chain: every hash, every link and (when a key is set) every signature."""
        rows = self._all() if rows is None else rows
        prev = GENESIS
        for i, r in enumerate(rows):
            body = {k: v for k, v in r.items() if k not in ("hash", "sig")}
            if body.get("prev") != prev:
                return {"ok": False, "count": len(rows), "brokenAt": i, "reason": "chain link broken"}
            digest = hashlib.sha256(canonical(body)).hexdigest()
            if digest != r.get("hash"):
                return {"ok": False, "count": len(rows), "brokenAt": i, "reason": "receipt changed"}
            if self.key and not hmac.compare_digest(self._sign(digest), r.get("sig", "")):
                return {"ok": False, "count": len(rows), "brokenAt": i, "reason": "bad signature"}
            prev = digest
        return {"ok": True, "count": len(rows), "head": prev, "signed": self.signed}
