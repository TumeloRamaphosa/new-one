"""Load agent roster from factory/agents.yaml without pulling in the full factory stack."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import yaml

from .config import ROSTER_FILE


@dataclass
class AgentInfo:
    id: str
    name: str
    role: str
    reports_to: str = "Robusca"


def load_roster(path: Path | None = None) -> dict[str, AgentInfo]:
    p = path or ROSTER_FILE
    if not p.is_file():
        return {
            "gamer": AgentInfo(
                id="gamer",
                name="Gamer",
                role="Head of Studex Arcade and Linux chief.",
            )
        }
    data = yaml.safe_load(p.read_text()) or {}
    roster: dict[str, AgentInfo] = {}
    for raw in data.get("agents") or []:
        info = AgentInfo(
            id=raw["id"],
            name=raw["name"],
            role=raw.get("role", ""),
            reports_to=raw.get("reports_to", "Robusca"),
        )
        roster[info.id] = info
    return roster