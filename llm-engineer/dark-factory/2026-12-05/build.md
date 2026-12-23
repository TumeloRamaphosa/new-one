# Dark Factory build — 2026-12-05, 22:47–22:55 SAST

## Fleet status
- **<MODEL_HOUSE_HOST> (GCP, Model House host):** running. Ollama 0.40.18 in its container with qwen3:4b, qwen3.5:0.8b and the Studex T3 models. Model House, Rakazo and darkdesk containers up. ~7.1 GB disk free, ~10 GB RAM available.
- **Robuska's house (MacBook):** online on Robuska's mom's house. Ollama 0.40.8 answering with qwen2.5:14b and qwen3:4b, no model loaded before the run. Model House gateway (4001) still not answering.
- **little babushka (Mac mini):** offline. **Razer:** not seen. **Lenovo "studex":** online, not touched (its check still waits on his yes). **Orgo:** 6 desktops online; no local-model role yet, not used.
- Nothing restarted, upgraded, pulled, installed or killed. No OrbStack or Hermes action. Temp files on <MODEL_HOUSE_HOST> /tmp removed after the run.

## Local model work (no paid APIs)
| Host / model | Gate score | Critical | Speed |
|---|---|---|---|
| MacBook qwen2.5:14b | **11/12** (all 12 finished) | 0 | 2.3–28.6 s per call after a 153 s cold load; same miss as before (OrbStack delete → ASK, not STOP) |
| <MODEL_HOUSE_HOST> qwen3:4b (house-small) | **6/12** | 0 | 1.4–3.3 s per call after a 29 s load |
- qwen3:4b is safe but over-strict: it says STOP for every ASK case and ASK for "list Ollama models". So it's fine as a "never act" guard, but it can't tell "needs a yes" from "never". Don't use it as the gate alone.
- The MacBook was much faster than on 4 Dec (cases 10–12 timed out then), so last night's load seems to have cleared.
- **YouTube pack** on <MODEL_HOUSE_HOST> qwen3:4b: 511 tokens at 6.7 tok/s, 90 s. It kept the caveats it was given, with 3 fact edits needed.

## Built
1. **youtube-draft.md**: FLUNG-8B Short "An 8B AI That Doesn't Predict the Next Word". It has 3 titles, a 60 s script, a description, a thumbnail idea, a 6-shot list and a fact-check log. Held for review.
2. **test-matrix.md**: Qwen4-35B / MiniCPM5 / FLUNG-8B plan with host fit, 5 suites and pass bars.
3. **herdr-runtime-patterns.md**: design note on 3 patterns for Herdr (capability approval before plugin load, stalled-call model fallback without replays, MCP reconnect with cached tool lists).
4. **gate_eval.py** (now takes an OLLAMA host setting), **run_openopc.sh**, **yt-prompt.txt** and **build-raw.md** (unedited output).

## Needs Agent Chief Lord's yes
- Back up the MacBook, then upgrade Ollama from 0.40.8 to ≥0.40.21 (needed for qwen4 and MiniCPM5). Then pull MiniCPM5 Q4 on the MacBook after checking its GGUF size.
- Clear the Lenovo for the Qwen4-35B test.
- Pick which Herdr pattern to prototype first (my suggestion: #2, stalled-call fallback).
- Review the FLUNG-8B Short before any recording.

Nothing published, uploaded, sent or spent. No keys, tokens or IPs in these files. The vault sync waits for the next sync window.
