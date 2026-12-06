# Dark Factory work shift, 2026-11-06 (00:00-03:00 SAST)

## Status: ran on Mini; MacBook too busy for qwen
Checked from ~00:01 SAST. Robuska's house (MacBook) and little babushka (Mac mini) online; phone offline. Razer and Orgo not in the machine list.
No paid APIs (MacBook `glm-5.3-flash:cloud` not touched), nothing published, sent, uploaded, pulled, installed, deleted or spent; no OrbStack, Hermes or Ollama restarts.

## Machines
- **MacBook**: Ollama 0.40.8, models qwen2.5:14b, qwen3-vl:8b, qwen3-vl:8b-8k (+ cloud tag unused). Load peaked ~180–235 around 00:04 (Finder, bird, fileproviderd, Google Drive, several Claude processes). Swap ~57.7 / 58.4 GiB used. Data free ~40–41 GiB. Ollama version endpoint answered after long waits; generate smoke skipped because load never fell well below 40 (build-hour rule). Later ~00:19 load still ~65 with Ollama timing out again.
- **Mac mini**: Ollama **0.40.14** (was stale 0.35.1 on earlier nights — now current, no restart done by this shift). Models: llama3.2:3b, ornith:9b, nomic-embed-text. Hermes v0.22.7. Disk swung ~1.4 → 5.6 GiB free (still under 10 GB). Swap heavy (~15 / 16–19 GiB). OrbStack Helper and a Chrome helper were hot at start; left untouched.
- Phone offline.

## Tests (from 11 PM build)
1. **northcua_coords.py** self_check: PASS on the box (and extended corner / left-edge miss cases). Copy already on MacBook at `~/df-screengrounding/northcua_coords.py`.
2. **short1-narration.txt / youtube-short-draft.md**: present; hand-reviewed package kept as lead (not overwritten).
3. **llama3.2:3b READY smoke** (Mini): alive in 163 s load then ~72 tok/s, but answered `YES` not `READY` (instruction miss). Warm retest may still be settling.
4. **ornith:9b READY smoke** (Mini): empty reply in 169 s at ~11 tok/s — FAIL for agent work tonight.
5. **qwen2.5:14b** (MacBook): SKIPPED — load never below ~40.
6. **qwen3-vl:8b / Phonon / NorthCUA pull**: not run (needs yes / MacBook headroom).

## Agents put to work (llama3.2:3b on Mini only)
1. **Lead Short expand** against fixed Axion/NorthCUA/Ling facts → `short1-llama-expand.txt` (195 words, 165 s, ~29 tok/s). Review in `short1-llama-expand-review.md`: keeps core beats but adds fluff, softens NorthCUA/Ling naming, and drops the password-locked-download warning. Hand-reviewed 11 PM package remains better. Nothing published.
2. **Light toolcheck (Axion-style mix)** 4/5 → `toolcheck-light.md`. New `search_archive` Kepler-22 b item passed. Fail: joke prompt called `send_email` (no-tool control).
3. **Axion Stage II recipe harvest** (README only, no weight/dataset download) → `axion-toolcheck-prompts.md` for the next toolcheck.py revision.

## Waiting on Agent Chief Lord's yes (unchanged + note)
1. Pause Drive/iCloud sync (Finder, fileproviderd, bird, Google Drive) during Dark Factory hours — MacBook stays unusable for 14B while they thrash.
2. MacBook: pull NorthCUA-Nano Q4_K_M (+ vision), screengrounding with `northcua_coords.py` vs qwen3-vl:8b.
3. Both Macs: OpenClaw to 2026.11.1 stable; MacBook Hermes to 0.22.7 (Mini already 0.22.7).
4. Mini: free disk below the chronic <10 GiB free, then Ling 3.0 Tiny only if a quant under ~5 GB exists.
5. Still open: Phonon 31M + MacBook Ollama bump if needed, Paradee, Spark-X2.6. Axion official weights: wait; do not touch the password-locked community file.
6. Note: Mini Ollama is already on 0.40.14 now — the old "stale 0.35.1 restart" ask may be moot; confirm next check-in.

## Artifacts this folder
- work-shift.md (this file)
- northcua_coords.py (copy)
- axion-toolcheck-prompts.md
- toolcheck-light.md
- short1-llama-expand.txt + short1-llama-expand-review.md
- midnight-raw-log.md

Mini home copies: `~/df-midnight/toolcheck-light-2026-11-06.md`, `~/df-midnight/short1-llama-expand-2026-11-06.txt`.
MacBook stub: `~/df-midnight/2026-11-06-shift-stub.md`.
No keys, tokens or IPs in this file.
