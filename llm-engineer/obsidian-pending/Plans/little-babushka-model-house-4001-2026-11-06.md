# little babushka Model House :4001 — fix plan (2026-11-06, NOT APPLIED)

**Status:** DIAGNOSE / PLAN ONLY. No restarts, no config applies, no deletes.  
**Machine:** little babushka (Projects-Mac-mini-2).  
**Checked:** ~09:14–09:20 Africa/Johannesburg (SAST).  
**Live shell:** machine listed briefly `connected`, then became **unreachable / offline** before diagnostics could run. No process/port/log sample from this turn. Plan uses morning kickoff (~08:08) + overnight disk review.

## Known state (morning snapshot)
| Item | Value |
|---|---|
| Model House :4001 | **down** (not answering) |
| Hermes | v0.22.7 |
| Ollama | 0.40.15 |
| Free space | ~18–21 GiB after Claude quit (volatile; was critically low overnight) |
| Likely trigger | Overnight disk crisis; LiteLLM/proxy process died or never relaunched |

Primary Model House for the fleet is still Robuska's house :4001 (up but health slow). Mini copy is the always-on replica that should answer when the MacBook sleeps.

## Read-only checks to run when mini is back (needs owner approval cards)
Do not start anything. Capture only:
1. `df -h /` — confirm free space ≥ ~10 GiB before any restart attempt later.
2. `lsof -nP -iTCP:4001 -sTCP:LISTEN` — expect none while down.
3. `pgrep -fl 'litellm|uvicorn|proxy_server|model.?house'` — expect none / note orphans.
4. `launchctl list | grep -iE 'litellm|model.?house|ollama|hermes'` and `ls ~/Library/LaunchAgents | grep -iE 'litellm|model|hermes|ollama'` — find the intended supervisor.
5. `pm2 list` / `docker ps -a` filtered for litellm/model-house — rule out pm2/OrbStack copies.
6. Config parse (paths to try, first hit wins; do not print secrets):
   - `~/Projects/model-house/` or `~/model-house/` YAML
   - `~/.config/litellm/config.yaml` / `~/Library/Application Support/litellm/`
   - any LaunchAgent `ProgramArguments` that mention litellm or `--port 4001`
   - `python3 -c 'import yaml,sys; yaml.safe_load(open(path))'` → parse OK/FAIL only
7. Recent log tail (last ~80 lines, redact keys): LiteLLM stdout/stderr next to the LaunchAgent, `~/Library/Logs/`, or docker logs if containerised.
8. Upstream: `curl -s -o /dev/null -w '%{http_code}' http://[REDACTED-IP]:11434/api/tags` (Ollama) — Model House cannot serve local aliases if Ollama is down.

## Likely causes (ranked)
1. **Process never came back after disk pressure** — most likely; no keepalive or LaunchAgent KeepAlive false / crashed and stayed down.
2. **No LaunchAgent for LiteLLM on the mini** — service was started manually and died with the session/OOM.
3. **Config/path drift** — YAML points at missing models or wrong Ollama base after Ollama upgrades.
4. **Port bind failure** — something else briefly held 4001 (less likely if still down hours later).
5. **Disk still too tight for uvicorn + model warm** — free space volatile; do not restart until Tier A cleanup letters are approved (see `mini-disk-review-2026-11-06.md`).

## Fix plan (WAIT for Agent Chief Lord's yes on each step)
**A. Confirm + capture** (read-only): run the checklist above; paste process/LaunchAgent/config-path results into this file's "Live capture" section.  
**B. Disk floor:** approve enough Tier A cleanup that free space stays ≥ ~15 GiB before starting LiteLLM.  
**C. Config validate only:** parse YAML; confirm listen host is loopback (or private-mesh bind if that was intentional); confirm model aliases match what Ollama lists. Do not rewrite.  
**D. Start (separate yes):** start via the same method that was used before (prefer existing LaunchAgent `load`/`kickstart` over a one-off terminal). Target: `curl -s http://[REDACTED-IP]:4001/health/liveliness` → 200 and `/v1/models` lists expected aliases.  
**E. Smoke:** one `reason-local` (or mini-equivalent) chat completion; confirm Ollama got the upstream call.  
**F. Keepalive:** if no LaunchAgent exists, draft one (KeepAlive, RunAtLoad, log paths) for a later approval — do not install in this pass.  
**G. Rollback:** stop the process / `launchctl bootout` the agent; leave Robuska's house :4001 as the sole gateway.

## Live capture (empty — mini offline this turn)
_Fill when machine is reachable again._

| Check | Result |
|---|---|
| connected | false as of ~09:15 SAST |
| df free | (pending) |
| :4001 listen | (pending) |
| litellm procs | (pending) |
| LaunchAgent / pm2 / docker | (pending) |
| config path + parse | (pending) |
| Ollama /api/tags | (pending) |
| last log lines | (pending) |

## Do not
- Restart Hermes, OpenClaw, OrbStack, Ollama, or Model House without an explicit yes naming the action.
- Apply Robuska's house :4000→:4001 agent config diffs on the mini (different host).
- Write keys, tokens, or network addresses into chat or this plan beyond loopback service names.
