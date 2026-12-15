# OWUI 0.13 + Open Terminal spike checklist (READY AFTER YES ONLY)
One-page runbook for Robuska's house (MacBook). Do not execute pulls, installs, Docker creates, or DB upgrades until Agent Chief Lord says yes. No keys, tokens or IPs in this file.

## Goal
One scripted desktop + browser task with a local vision-capable model (e.g. qwen3-vl:8b), compared against last night's NorthCUA coordinate stub (`northcua_coords.py`). Prefer a single computer-use stack for the first spike — Open Terminal via Open WebUI — not both NorthCUA and OWUI at once.

## Pre-flight (before any install)
- [ ] Explicit yes from Agent Chief Lord for this MacBook-only spike.
- [ ] Backup the Open WebUI database (schema change in 0.13; update all instances together if more than one exists).
- [ ] Confirm Data volume free space well above Open Terminal Docker image (~4 GB) plus headroom for logs.
- [ ] Confirm live agents on Robuska's house will not be disrupted; OrbStack/Hermes restarts still need a separate yes.
- [ ] Decide backend: Model House and/or Ollama already on this machine (qwen2.5:14b parent; smaller sub-agent later).

## Install / upgrade (yes required)
- [ ] Upgrade or install Open WebUI to 0.13.x on MacBook only (not Mini first; Mini is not the OWUI DB host).
- [ ] Pull Open Terminal Docker image with desktop (~4 GB). Never bare-metal `pip` Open Terminal on the live logged-in desktop.
- [ ] Connect Open Terminal to OWUI; verify Desktop and Browser tabs appear.

## Hardening before first chat
- [ ] Enable Ask for approval (default Full access runs tools immediately — change this first).
- [ ] Set `ENABLE_SUBAGENTS` only when ready; set hard `SUBAGENTS_MAX_*` caps (concurrent, async, tool loops, output chars). Do not leave unlimited defaults for a first spike.
- [ ] Wire parent model = qwen2.5:14b (or similar local); sub-agent = llama3.2:3b (or Ling Tiny once pulled and toolchecked).
- [ ] Add a system prompt for pixel click coordinates (not a 0–1000 grid) — same lesson as NorthCUA / screengrounding.
- [ ] Stay signed out of sensitive accounts in the shared Chrome session; prefer proxy mode for previews when possible.
- [ ] Chromium sandbox may be off in Docker images since ~0.15.5 — keep approvals on.

## First scripted task (success = comparable result, not perfection)
- [ ] Give the parent a single desktop+browser task with a clear target (e.g. open a local page, click a labelled button, report the result).
- [ ] Record whether approvals bubbled correctly for tool and sub-agent steps.
- [ ] Record latency parent vs sub-agent handoff.
- [ ] Compare click accuracy notes to `northcua_coords.py` / screengrounding expectations (OWUI uses pixels; NorthCUA Harness uses 0–1000 — do not mix converters).

## Explicitly out of scope tonight without another yes
- Mini as Open WebUI DB host.
- Pulling Ling-3.0-tiny, TwIL-8B, NorthCUA-Nano, Phonon.
- OpenClaw → 2026.11.1 or Hermes MacBook → 0.22.7.
- Bare-metal Open Terminal on Robuska's house.
- Publishing, uploads, paid APIs, or spending.

## Rollback note
If the spike fails or advisories look bad: restore DB backup, stop the Open Terminal container, leave OrbStack/Hermes alone unless a separate yes covers a restart.
