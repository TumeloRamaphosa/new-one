# Factory Brain

Human-readable companion to [`FACTORY_BRAIN.json`](FACTORY_BRAIN.json). This is the **canonical registry** for what lives in **new-one**, who owns it, and where work is allowed to happen.

## Active work

- **Branch:** `cursor/studex-hub-showtime-callcentre-221b`
- **PR:** [#12](https://github.com/TumeloRamaphosa/new-one/pull/12) — unified Droid Factory dashboard
- **Rule:** Extend existing modules on this branch. Do **not** spin up duplicate repos, duplicate chat routers, or extra feature branches unless Tumelo explicitly asks.

## Modules (summary)

| Module | Path | Owners |
|--------|------|--------|
| Dashboard · tactical ops hub | `dashboard/` | Cindy, Robusca |
| Director’s desk | `dashboard/src/studio/` | Schpielberg, Hermes, Sentinel |
| StarNet HQ (in-dashboard) | `dashboard/src/starnet/` | Schpielberg, Robusca |
| OS Model Bridge | `model-bridge/` | LLM Engineer, Hermes |
| Phathu | `phathu/` (+ dashboard tab) | Schpielberg, LLM Engineer |
| Call centre | `call-centre/` | Cindy, Hermes |
| Showtime (6-seat Mech Chat) | `showtime/` | Schpielberg, LLM Engineer |
| Fleet link | `fleet-link/` | Hermes, Sentinel |
| Factory | `factory/` | LLM Engineer, Robusca |
| Gamer / studio plan | `gamer/` | Gamer |
| Studio HQ design | `design/studio-hq/` | Schpielberg, Gamer |
| Fleet health tool | `apps/octopoda-command-deck/` | Sentinel, Cindy |
| Media vault | `app.py` | Schpielberg |

## Ledgers (private, out of git)

References only — no paths, tokens, or hostnames in the public repo:

- **Obsidian:** StudEx Brain vault; tasks mirrored via `fleet-link/`
- **Notion:** Agent Tasks board (fleet-link integration)
- **Orca:** Operator work board; Studio HQ mockup describes rooms

## Updating the brain

When you land a structural change (new module, owner change, or governance decision):

1. Edit `FACTORY_BRAIN.json` (machine-readable truth).
2. Mirror the decision in `decision_log` with date + one-line rationale.
3. Adjust this file if the module table changed.
4. Prefer a single commit on PR #12.

## Sanitization

This repository is **public**. See [`AGENTS.md`](AGENTS.md) for hard rules agents must follow before writing code.
