# Midnight raw log — 2026-11-08 Dark Factory (~00:03 SAST start)

All times Africa/Johannesburg (SAST). No keys, tokens, or IPs. Codenames only.

## 00:03 — setup
- Created /workspace/dark-factory/2026-11-08/
- Copied northcua_coords.py, short1-narration.txt, youtube-short-draft.md from 2026-11-07/
- northcua_coords self_check: PASS — pixel=(745.0,495.0) northcua=(582.03,618.75)
- Hand Short counts: short1-narration.txt 6 lines / 122 words; youtube-short-draft.md 41 lines / 757 words
- Phone Z Fold6 offline (ListMachines); skipped
- Razer / big babushka not in machine list

## 00:03–00:04 — probe little babushka
- up ~1d 15h56m; load 4.51 / 4.81 / 4.08 then 4.35 / 4.73 / 4.08
- Data: ~19 GiB free (228G total, 91% used)
- ollama 0.40.15; models: nomic-embed-text, llama3.2:3b, ornith:9b
- ollama ps: llama3.2:3b loaded 100% GPU
- Hermes v0.22.7; OpenClaw 2026.7.1-2
- Model House localhost:4001 → HTTP 200 (~0.18s) — up
- Nothing restarted

## 00:03–00:04 — probe Robuska's house
- up ~9d 7h; load 177.78 / 132.17 / 110.18 then 140.92 / 127.62 / 109.29
- Data: ~33 GiB free (926G total, 97% used)
- ollama 0.40.8; models: qwen3-vl:8b-8k, qwen3-vl:8b, qwen2.5:14b (+ cloud entry untouched)
- ollama ps: empty
- Hermes path broken (wrapper points to missing .hermes/bin/hermes); OpenClaw 2026.7.1-2
- Model House localhost:4001 → HTTP 000 — down
- qwen2.5:14b work SKIPPED (load >> 40)
- Vault mirror planned SKIP (load high)

## 00:04 — smoke llama3.2:3b (Mini)
- Prompt: Reply with exactly one word: READY (num_predict 8)
- Output: YES (partial instruction follow)
- ~4s wall; load ~3.7s; eval 2 tok; RESULT: PASS

## 00:04 — smoke ornith:9b (Mini)
- Same READY prompt (num_predict 16)
- HTTP 200, done=True, eval_count=16, empty text
- RESULT: EMPTY (do not restart)


## 00:05 — narration second pass (Mini llama3.2:3b)
- Fixed AutoTrust referee beats only; no ranking/license inventions
- ~12.3 s wall; 153 eval tok; ~122 words (near-verbatim of hand)
- Saved Mini ~/df-midnight/short1-narration-local-pass.txt + box copy
- Review: KEEP hand as lead (paragraph collapse, no TTS improvement)

## 00:05–00:06 — toolcheck light (Mini llama3.2:3b, Ollama tools API)
- 5 prompts Axion-style: 3/5
- Fail #1 JSON Kigali → invented get_weather
- Pass weather Joburg, archive Kepler-22 b
- Fail #4 no-tool joke → send_email (regressed vs 2026-11-07)
- Pass #5 JSON classify (label=support, no tool)
- Raw: Mini ~/df-midnight/toolcheck-*.json + box toolcheck-results.json

## 00:06 — offline facts check
- Hand Short vs research.md §§1–4: all lead claims match makers' numbers; draft stays DRAFT
- Wrote facts-check-hand-short.md

## 00:06 — vault decision
- Robuska's house load still ~146 / 130 / 112 — SKIP vault sync
- Mirrored key files to /workspace/obsidian-pending/Dark Factory/2026-11-08/

## NOT RUN (needs yes)
- qwen3-vl / Phonon / NorthCUA pull / OWUI 0.13 spike / AutoTrust pull / OrbStack / Hermes or Ollama restarts or upgrades / Razer work

## End state
- No paid APIs, publishes, sends, spends, pulls, or restarts
- Artifacts under /workspace/dark-factory/2026-11-08/ and Mini ~/df-midnight/
