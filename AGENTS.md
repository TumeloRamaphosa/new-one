# Studex new-one — agent instructions

**Read [`FACTORY_BRAIN.json`](FACTORY_BRAIN.json) first.** It is the canonical map of modules, owners, active branch/PR, and the decision log.

## Hard rules

1. **One repo, one continuing PR** — Work stays in `TumeloRamaphosa/new-one` on branch `cursor/studex-hub-showtime-callcentre-221b` (PR #12) unless Tumelo explicitly directs otherwise. Do not create new repositories or parallel feature branches for app work.
2. **One chat router** — Route all agent LLM traffic through `model-bridge/` and `studex_bridge.py`. Do not add `studex_hub/llm.py` or duplicate roster/chat servers.
3. **Extend modules, don’t fork** — Use `dashboard/` as the unified shell. Add tabs/views there instead of new top-level apps.
4. **Public sanitization** — Never commit API keys, secrets, private IPs, tailnet hostnames, phone numbers, or personal emails. Do not mention Huawei, Pharmasyntez, Uvelka, Krasnodar, NtechLab, AfricaBiz, ART Engineering, or other restricted parties listed in project constraints. Keep private game production codenames out of public UI copy.
5. **Sample mode** — Label non-live data clearly as sample/demo in UI and API responses.
6. **Log decisions** — After a governance or architecture choice, append to `FACTORY_BRAIN.json` → `decision_log` and update `FACTORY_BRAIN.md` if the module table changed.

## Before you code

- Read `FACTORY_BRAIN.json` and the README platform table.
- Run tests for touched packages (`model-bridge`: `npm test`; fleet: `python3 apps/octopoda-command-deck/test_fleet_status.py`).
- Rebuild `dashboard/dist` with `npm run build:hub` when dashboard sources change (Flask `/hub` mount).

## Module owners (escalation hints)

Cindy (deployments), Schpielberg (show/media/studio), Sentinel (QA/fleet health), Gamer (arcade), LLM Engineer (bridge), Robusca (reliability), Hermes (fleet coordination).

## Factory Brain in the dashboard

Mobile hub shows live JSON from `/api/bridge/factory-brain` (Flask `/hub`) or `/api/factory-brain` (standalone dashboard server) — keep governance files in sync.