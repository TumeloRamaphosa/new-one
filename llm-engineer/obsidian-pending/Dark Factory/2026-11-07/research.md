# Dark Factory research hour, 2026-11-07 (10 PM SAST)

## Run conditions (read first)
- Topic: no 9 PM check-in topic was on file for tonight (no 9pm note in this folder, none in memory), so this run picked a trending one: **decision models as agent referees (AutoTrust in Ollama 0.40.15) plus MiMo-V2.6 9B as a local coding-agent worker**.
- Nothing was pulled, installed, restarted, published, sent or spent. No paid model API was used. No keys, tokens or IPs in this file.
- Mesh at ~22:09 SAST: Robuska's house (MacBook) online, load ~67 (1/5/15 min 67 / 118 / 133), ~32 GiB free on Data (down from ~43 GiB at 21:42), Ollama 0.40.8, models qwen3-vl:8b-8k, qwen3-vl:8b, qwen2.5:14b (cloud entry untouched), nothing loaded. little babushka (Mac mini) online, load ~3, ~21 GiB free, Ollama **0.35.1**, only llama3.2:3b installed (ornith:9b and nomic-embed-text no longer listed). Phone offline. Razer and big babushka not on the mesh yet.
- **Local model pass failed on both Macs.** Mini llama3.2:3b loaded (CPU only, size_vram 0) but gave no answer in 180 s, and then no answer to a 5-token "Say OK" probe in 60 s, so Mini Ollama looks wedged. MacBook qwen3-vl:8b-8k gave no answer in 300 s at load ~67+. Nothing was restarted (no yes). The notes below are a human-reviewed write-up from public sources only; no local-model draft exists for tonight. Facts sheet kept on the Mini at ~/df-research/facts-2026-11-07.txt for a retry.

## 1. Tonight's topic: referees and workers

**AutoTrust decision models (in Ollama 0.40.15, 3 Nov; Apache 2.0)**
- They do not chat. You give text (or structured state) plus questions; they return choice probabilities, yes/no probabilities and 0–5 ratings in one call. New `/v1/systemone` endpoint and `ollama run autotrust-jev ... --ask/--choice`.
- Sizes: `autotrust-jev:9b` **11 GB** (text); `:27b-vl` and `:35b` (**26 GB**) read images. Note says Apple silicon support for autotrust-jev in this release.
- Publisher numbers (their own held-out set): yes/no AUROC 0.996, rating MAE 0.103 on 0–5.
- Why it matters for us: a cheap local gate between agents. Examples: route a Base44/WhatsApp message to the right agent, decide "does this need Agent Chief Lord's approval?", grade a Dark Factory draft against a checklist before the 11 PM build uses it (the job our small chat models keep failing at), flag prompt-injection in fetched pages.
- Same idea, too big for us: **Sarvam Prism** (3 Nov, Apache 2.0, LoRA on Sarvam 105B, needs ~120 GB GPU). Story only.

**MiMo-V2.6-Distill-Qwen-9B (Xiaomi; in Ollama 0.40.15; MIT)**
- 9B fine-tune of Qwen3.5-9B for code and agent work, text + image, thinking + tool use, 256K context. Ollama tags **6.6–8.7 GB**.
- Maker numbers vs Qwen3.5-9B: SWE Verified 61.1 vs 60.0, SWE Pro 44.6 vs 32.0, Terminal Bench 2.1 37.1 vs 27.0, Toolathlon 35.2 vs 25.9. Ollama ships `ollama launch hermes|openclaw|opencode --model mimo-v2.6` presets.
- Fit: the 6.6 GB tag is the natural first coding model for the **Razer's 8 GB GPU** (LM Studio / Ollama) once Linux is on it; on the MacBook only when load drops. MIT licence, so fine for product and YouTube.

**Blocker for both:** they need **Ollama ≥ 0.40.15**. MacBook is on 0.40.8, Mini on 0.35.1. Upgrading Ollama is a restart of a live service — needs a yes.

## 2. This week's open models and agent frameworks

**Models (makers' claims):**
- **LFM3-1.7B** (Liquid AI; weights public, GGUF Q4_K_M ~1.1 GB, MLX 4-bit ~1 GB, 256K context, 16 languages). LFM Open License: commercial use only under US$10M revenue. Best phone (Termux/Ollama) and Mini candidate this week.
- **PLaMo 3 Translate** (Preferred Networks, 5 Nov): 0.8B / 2B / 8B / 31B, official GGUF, 0.8B Q4 = 0.53 GiB, 53 languages, offline. PLaMo Community License (free under ¥1B revenue). Translation only — useful for multi-language Shorts subtitles; check whether Zulu/Kinyarwanda are in the 53 before relying on it.
- **Ripple-65B Preview** (Ricursive, 4 Nov, Apache 2.0): dense 65B, 1M context, agentic coding, Terminal-Bench 2.1 80.52 (theirs). Q4_K_M ~36 GiB; llama.cpp support merged 5 Nov (build from master). Not for our current machines; maybe big babushka with offload, later.
- **NVIDIA Cosmos 3 Nano** checkpoints (5 Nov, 16B, OpenMDW 1.1): world/driving sim video. Not for fleets; possible YouTube story.
- **Hy4** (Tencent): computer use across CLI and GUI apps, API only; weights promised "in the coming days".
- **Inkling 2 Small** (Thinking Machines, 594B / 17B active): weights promised next week, Apache 2.0.
- Big, story only: Kimi K3.1 Pro weights (2.8T), ERNIE-5.5-Flash-Base (280B base), Hydrogen-1.0 (753B science, MIT).
- Carry-overs still waiting for a yes: Ling-3.0-tiny Q4 (~5 GB), TwIL-8B Q4 (~5 GB, non-commercial), NorthCUA-Nano, Phonon TTS.

**Agent frameworks / runtimes:**
- **Ollama 0.40.15** (3 Nov): MiMo V2.6, AutoTrust, Kimi Code CLI in `ollama launch`, recurrent and vision GGUF models serve parallel requests, Qwen3/3.5 YaRN long context. 0.40.14 also stopped OpenAI-compatible endpoints overriding a model's packaged sampler defaults (affects Model House/LiteLLM clients that send no temperature).
- **OpenCode v2.2.6** (7 Nov): shared/pooled MCP connections, `opencode run --worktree`, archived CI sessions, stricter redirect/credential-URL permission checks. Good candidate for the Razer dev station alongside OpenHands.
- **crewAI 1.15.37** (7 Nov): spreadsheet reading via crewai-files, standalone agent project scaffolding.
- **zenagent-py 0.9.1**: minimal deterministic coding-agent loop.
- **Vercel AI SDK harness-deepagents 1.0.176** (7 Nov): workDir / project config isolation fix.
- Still pending from last night: OpenClaw 2026.11.1 (we run 2026.7.1-2), Hermes MacBook → 0.22.7, Open WebUI 0.13 spike.

## 3. Worth testing on our fleets (proposals, need Agent Chief Lord's yes)
1. **Fix the Mini's Ollama first.** It is on 0.35.1 and did not answer tonight. Proposal: restart, then upgrade to 0.40.15 in a quiet window. Without it the Mini can't run anything from this week.
2. **AutoTrust 9b (11 GB) as the Dark Factory referee** on the MacBook (32 GiB free) after Ollama → 0.40.15: test it grading last night's Short draft against the review checklist and routing three sample Base44 messages. Mini only if free space stays above ~25 GB.
3. **MiMo-V2.6 9B (6.6 GB tag)** as the first coding worker on the Razer once Linux + GPU drivers are in; MacBook only when load is low. Compare against qwen2.5:14b on toolcheck.py.
4. **LFM3-1.7B (~1.1 GB)** on the phone and Mini as the fast small chat model, replacing llama3.2:3b for drafts (check the US$10M licence line before product use).
5. **OpenCode v2.2.6** on the Razer dev station with Ollama as backend.
6. Investigate the MacBook load (~67–133) and the ~11 GiB drop in free space between 21:42 and 22:09 before any pulls.
7. Do not pull Ripple-65B, Kimi, ERNIE, Hydrogen or Cosmos.

## 4. Faceless YouTube angle (drafts only, nothing published)
- **Lead Short: "Your AI agents need a referee."** Beats: (1) chat models are bad at judging their own work; (2) a new kind of open model doesn't chat at all — it just answers "yes, no, which one, how good" with a probability; (3) you can run it at home in Ollama and put it between your agents to route jobs and catch bad output; (4) the catch: the small one still needs about 11 GB; (5) close: "Don't make your agents smarter. Give them a referee. Numbers are the makers' own."
- Backup Short: "A 9B coding agent that fits an 8 GB graphics card" (MiMo V2.6, MIT) — say clearly the scores are Xiaomi's.
- Story Short: "One model translates 53 languages in half a gigabyte, offline" (PLaMo 3 Translate) — only after checking the language list.
- Pipeline note: narration still needs a TTS pull (pending yes); text only.

## 5. Handoff to the 11 PM build hour
- No local-model draft tonight; if the build hour finds a model answering, re-run the facts sheet and review the output against §§1–4 before using it.
- Prepare: (a) plain-text narration for the referee Short (no Markdown, numbers spoken out); (b) a one-page "Ollama 0.40.15 upgrade + AutoTrust test" checklist (Mini restart/upgrade, MacBook upgrade in a quiet window, disk check, three routing prompts, one grading prompt) ready only after a yes; (c) a short Razer-day-one note: MiMo V2.6 + OpenCode 2.2.6 + LFM3-1.7B.
- All pulls, upgrades and restarts only with a yes.

## Sources
- [Ollama v0.40.15 release](https://github.com/ollama/ollama/releases/tag/v0.40.15)
- [Ollama v0.40.14 release](https://github.com/ollama/ollama/releases/tag/v0.40.14)
- [AutoTrust on Ollama](https://ollama.com/library/autotrust-jev)
- [MiMo V2.6 on Ollama](https://ollama.com/library/mimo-v2.6)
- [Week of Nov 2–8 launches (SIloadout)](https://siloadout.com/releases/week-of-2026-11-02/)
- [This Week in Local AI, 6 Nov (Toolhalla)](https://toolhalla.ai/blog/this-week-in-local-ai-2026-11-06)
- [LFM3-1.7B docs](https://docs.liquid.ai/lfm/models/lfm3-1.7b)
- [LFM3-1.7B GGUF](https://huggingface.co/LiquidAI/LFM3-1.7B-GGUF)
- [NVIDIA Cosmos 3 Nano blog](https://huggingface.co/blog/nvidia/cosmos-interactive-world-simulation)
- [crewAI 1.15.37](https://aiagentnews.io/stories/crewai-1-15-37-adds-spreadsheet-reading-and-standalone-agent-project-scaffolding)
- [Tenkai Daily 7 Nov (OpenCode 2.2.6, zenagent-py)](https://tenkai.blog/posts/2026-11-07/)
- [AI SDK harness-deepagents 1.0.176](https://github.com/vercel/ai/releases/tag/%40ai-sdk/harness-deepagents%401.0.176)
- Prior night: `/workspace/dark-factory/2026-11-06/research.md`
