# Dark Factory midnight work shift, 2026-11-07 (~00:00 SAST)

## Status
Midnight–3am automation shift completed probe + tests + local agent work. Local models only. Nothing published, sent, spent, pulled, installed, deleted, or restarted. Phone offline (skipped). Vault stub not mirrored (Robuska's house load ~55).

## Machines
| Machine | Online | Load (1/5/15) | Data free | Ollama | Hermes | OpenClaw | Model House |
|---|---|---|---|---|---|---|---|
| little babushka (Mac mini) | yes | 3.92 / 3.59 / 3.31 | ~19 GiB | 0.40.15 — llama3.2:3b, ornith:9b, nomic-embed-text | v0.22.7 | 2026.7.1-2 | up (HTTP 200) |
| Robuska's house (MacBook) | yes | 54.68 / 51.52 / 50.50 | ~53 GiB | 0.40.8 — qwen2.5:14b, qwen3-vl:8b, qwen3-vl:8b-8k (+ cloud entry untouched) | v0.22.5 | 2026.7.1-2 | down/timeout |

## Tests
| Test | Where | Result |
|---|---|---|
| northcua_coords.py self_check | box | PASS (pixel 745,495 ↔ northcua 582.03,618.75) |
| Hand Short package present | box | OK — narration 6 lines / 123 words; draft 41 lines / 696 words |
| llama3.2:3b READY smoke | Mini | PASS (~57 tok/s; answered YES not READY) |
| ornith:9b READY smoke | Mini | PASS (~12 tok/s; answered READY) |
| qwen2.5:14b smoke | MacBook | SKIPPED — load ~55 >> 40 |
| qwen3-vl / Phonon / NorthCUA / OWUI spike | — | NOT RUN (needs yes) |

## Agents put to work
1. **Narration polish** — little babushka `llama3.2:3b` second pass against fixed OWUI beats only. Output: `short1-narration-local-pass.txt`. Review: `short1-local-pass-review.md`. **Hand package stays lead** (local longer, filler, softened facts).
2. **Light Axion toolcheck** — same model, Ollama tools API, 5 prompts → **4/5**. See `toolcheck-light.md`. Joke no-tool now passes; JSON Kigali newly fails by calling get_weather.
3. MacBook qwen2.5:14b narration preferred path was unavailable due to load.

## Waiting on Agent Chief Lord's yes (carry-forward from 11 PM build.md)
1. MacBook: Open WebUI 0.13 + Open Terminal Docker spike per `owui-013-spike-checklist.md` (backup DB first; approvals on; SUBAGENTS_MAX caps).
2. Both Macs: OpenClaw to 2026.11.1 stable; MacBook Hermes to 0.22.7.
3. MacBook then Mini: Ling-3.0-tiny Q4 (~5 GB) through toolcheck vs llama3.2:3b.
4. MacBook: TwIL-8B Q4 for research/math drafts only (non-commercial).
5. Hold NorthCUA-Nano until the OWUI spike has a written result (one computer-use stack first).
6. Still open: Phonon 31M + Ollama bump, Paradee, Spark-X2.6.

## Artifacts (/workspace/dark-factory/2026-11-07/)
- work-shift.md (this file)
- midnight-raw-log.md
- northcua_coords.py (copied; self_check ok)
- short1-narration.txt (hand lead, preserved)
- youtube-short-draft.md (hand lead, preserved)
- short1-narration-local-pass.txt (Mini expand; not lead)
- short1-local-pass-review.md
- toolcheck-light.md
- Mini home copies under ~/df-midnight/ (narration + toolcheck-*.json)

No keys, tokens or IPs in this file.
