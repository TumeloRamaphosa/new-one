# Dark Factory midnight work shift, 2026-11-08 (~00:03 SAST)

## Status
Midnight–3am automation shift completed probe + tests + local agent work. Local models only. Nothing published, sent, spent, pulled, installed, deleted, or restarted. Phone offline (skipped). Vault sync skipped (Robuska's house load ~141–146). Pending copies under `/workspace/obsidian-pending/Dark Factory/2026-11-08/`.

## Machines
| Machine | Online | Load (1/5/15) | Data free | Ollama | Hermes | OpenClaw | Model House |
|---|---|---|---|---|---|---|---|
| little babushka (Mac mini) | yes | 4.51 / 4.81 / 4.08 → 3.79 / 4.39 / 4.02 | ~19 GiB | 0.40.15 — llama3.2:3b, ornith:9b, nomic-embed-text | v0.22.7 | 2026.7.1-2 | up (HTTP 200) |
| Robuska's house (MacBook) | yes | 177.78 / 132.17 / 110.18 → 145.71 / 129.84 / 112.33 | ~33 GiB | 0.40.8 — qwen2.5:14b, qwen3-vl:8b, qwen3-vl:8b-8k (+ cloud entry untouched) | path broken | 2026.7.1-2 | down (HTTP 000) |

## Tests
| Test | Where | Result |
|---|---|---|
| northcua_coords.py self_check | box | PASS (pixel 745,495 ↔ northcua 582.03,618.75) |
| Hand Short package present | box | OK — narration 6 lines / 122 words; draft 41 lines / 757 words (AutoTrust referee lead) |
| llama3.2:3b READY smoke | Mini | PASS (~4 s; answered YES not READY) |
| ornith:9b READY smoke | Mini | EMPTY (HTTP 200, eval_count=16, empty text — FAIL; no restart) |
| qwen2.5:14b smoke | MacBook | SKIPPED — load ~141–178 >> 40 |
| Phonon / NorthCUA pull / OWUI spike / AutoTrust pull | — | NOT RUN (needs yes) |

## Agents put to work
1. **Narration polish** — little babushka `llama3.2:3b` second pass against fixed AutoTrust referee beats only. Output: `short1-narration-local-pass.txt`. Review: `short1-local-pass-review.md`. **Hand package stays lead** (near-verbatim paragraph; no better TTS cadence).
2. **Light Axion toolcheck** — same model, Ollama tools API, 5 prompts → **3/5**. See `toolcheck-light.md`. JSON Kigali still invents get_weather; joke no-tool regressed to send_email vs last night's pass.
3. **Offline facts check** — hand Short vs research.md §§1–4 → `facts-check-hand-short.md` (all lead claims OK; PLaMo language list still unchecked in backup notes).
4. MacBook qwen2.5:14b narration preferred path unavailable due to load.

## Waiting on Agent Chief Lord's yes (carry-forward from 11 PM build.md)
1. Mini: careful Ollama restart/check (reports 0.40.15; ornith still empty tokens) — only after yes.
2. MacBook: investigate load + Data free-space (~33 GiB / 97%); then Ollama upgrade 0.40.8 → 0.40.15 in a quiet window once CLI responds.
3. MacBook: pull `autotrust-jev:9b` (~11 GB) + three routing prompts + one grading prompt per `ollama-04015-autotrust-checklist.md`.
4. Razer after Linux: MiMo-V2.6 9B (6.6 GB tag) + OpenCode v2.2.6 (Ollama backend) + toolcheck vs qwen2.5:14b.
5. Phone and/or Mini: LFM3-1.7B (~1.1 GB) after licence line check (US$10M revenue cap).
6. Carry-overs: OpenClaw → 2026.11.1 both Macs; Hermes MacBook repair / → 0.22.7; Phonon TTS; Ling-3.0-tiny; TwIL-8B research-only; OWUI 0.13 + Open Terminal spike; hold NorthCUA-Nano until OWUI result written.

## Artifacts (/workspace/dark-factory/2026-11-08/)
- work-shift.md (this file)
- midnight-raw-log.md
- northcua_coords.py (copied; self_check ok)
- short1-narration.txt (hand lead, preserved)
- youtube-short-draft.md (hand lead, preserved)
- short1-narration-local-pass.txt (Mini expand; not lead)
- short1-local-pass-review.md
- toolcheck-light.md
- facts-check-hand-short.md
- narration-meta.json / toolcheck-results.json
- Mini home copies under ~/df-midnight/
- obsidian-pending mirror under /workspace/obsidian-pending/Dark Factory/2026-11-08/

No keys, tokens or IPs in this file.
