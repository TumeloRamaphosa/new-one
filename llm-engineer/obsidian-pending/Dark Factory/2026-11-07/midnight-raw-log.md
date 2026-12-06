# Midnight raw log — 2026-11-07 Dark Factory (00:00–shift)

All times Africa/Johannesburg (SAST). No keys, tokens, or IPs. Codenames only.

## 00:01 — setup
- Created /workspace/dark-factory/2026-11-07/
- Copied northcua_coords.py, short1-narration.txt, youtube-short-draft.md from 2026-11-06/
- northcua_coords self_check: PASS — pixel=(745.0,495.0) northcua=(582.03,618.75)
- Hand Short counts: short1-narration.txt 6 lines / 123 words; youtube-short-draft.md 41 lines / 696 words

## 00:01 — probe little babushka
- uptime ~15h54m; load 3.92 3.59 3.31
- Data: ~19 GiB free (228G total, 90% used)
- ollama 0.40.15; models: nomic-embed-text, llama3.2:3b, ornith:9b (no cloud tags called)
- Hermes v0.22.7; OpenClaw 2026.7.1-2
- Model House localhost:4001 → HTTP 200 (~0.37s) — up
- Nothing restarted

## 00:01 — probe Robuska's house
- up ~8d 7h; load 54.68 51.52 50.50
- Data: ~53 GiB free (926G total, 94% used)
- ollama 0.40.8; models: qwen3-vl:8b-8k, qwen3-vl:8b, qwen2.5:14b, plus one cloud entry left untouched
- Hermes v0.22.5; OpenClaw 2026.7.1-2
- Model House localhost:4001 → timeout (HTTP 000 after 5s) — down/unresponsive
- qwen2.5:14b work SKIPPED (load >> 40)
- Vault mirror SKIPPED (load high)

## 00:02 — smoke llama3.2:3b (Mini)
- Prompt: Reply with exactly one word: READY
- Output: YES (partial instruction follow)
- ~4s wall; load ~3.5s; eval 2 tok @ ~56.8 tok/s; prompt eval ~143 tok/s
- RESULT: PASS (usable; imperfect READY compliance)

## 00:02 — smoke ornith:9b (Mini)
- Same READY prompt
- Output: READY (after short think block)
- ~10s wall; load ~5.4s; eval 37 tok @ ~11.8 tok/s
- RESULT: PASS

## 00:02–00:03 — narration second pass (Mini llama3.2:3b)
- Fixed OWUI beats only; no ranking/license claims
- ~23s wall; ~288 eval tok @ ~29.3 tok/s; ~231 words
- Saved Mini ~/df-midnight/short1-narration-local-pass.txt + box copy
- Review: WORSE than hand package → keep hand as lead

## 00:03 — toolcheck light (Mini llama3.2:3b, Ollama tools API)
- 5 prompts Axion-style: 4/5
- Fail #1 JSON Kigali → invented get_weather
- Pass weather, archive, no-tool joke, JSON billing
- Joke no-tool improved vs last midnight (was send_email)

## NOT RUN (needs yes)
- qwen3-vl / Phonon / NorthCUA pull / OWUI 0.13 spike / OrbStack / Open Terminal containers / model pulls / Hermes or Ollama restarts

## End state
- No paid APIs, publishes, sends, spends, pulls, or restarts
- Artifacts under /workspace/dark-factory/2026-11-07/ and Mini ~/df-midnight/
