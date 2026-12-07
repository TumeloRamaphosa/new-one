# Dark Factory research hour, 2026-11-06 (10 PM SAST)

## Run conditions (read first)
- Topic: the 9 PM check-in's proposal, **Open WebUI 0.13 multi-model sub-agents + shared computer-use** (Open Terminal desktop/browser/Git beside chat). No explicit yes was on file, so it ran as proposed.
- Nothing was pulled, installed, restarted, published, sent or spent. No paid model API was used. No keys, tokens or IPs in this file.
- Mesh at ~22:07 SAST: Robuska's house (MacBook) online, load ~45–55, ~60 GiB free on Data, Model House and Ollama answered on recheck (earlier probe timed out once under load), installed qwen2.5:14b, qwen3-vl:8b, qwen3-vl:8b-8k (plus a cloud entry left untouched). little babushka (Mac mini) online, load ~3.4, ~22 GiB free on Data, Ollama up with llama3.2:3b, ornith:9b, nomic-embed-text; Model House listening but auth-gated. Hermes MacBook v0.22.5 (update available), Mini v0.22.7; OpenClaw 2026.7.1-2 both. Phone offline. Vault path exists on the MacBook.
- Local model work: MacBook was already hosting a loaded Ollama model at load ~45, so the ranking pass ran on Mini `llama3.2:3b` (~14 s, 238 tokens) from a fixed-facts sheet; raw output is ~/df-research/draft-2026-11-06.md on the Mini and /workspace/dark-factory/2026-11-06/local-draft-llama32.md on the box (see section 5).

## 1. Tonight's topic: Open WebUI 0.13 and shared computer-use

**Open WebUI v0.13.0** (released ~3 Nov 2026; blog 4 Nov)
- Turns the chat side panel into a tabbed workspace: files, terminals, artifacts, previews, voice, comments, plus Desktop and Browser tabs when Open Terminal is connected.
- **Computer use:** models drive a real Linux desktop (mouse, keyboard, clipboard, audio where available) and a shared browser, with optional step-by-step approvals. Screenshots go to whichever model you pick (local stays local; cloud leaves the box).
- **Multi-model sub-agents:** parent model can hand research/coding/review to *other* models listed in the model editor (previously same-model only). Off by default (`ENABLE_SUBAGENTS`). Limits that used to default to 20 concurrent / 20 async / 30 tool loops / 30k chars of output now default to **no limit** unless you set `SUBAGENTS_MAX_*`.
- **Git panel** in the Files tab: review diffs, stage, commit, push, PRs without leaving chat.
- **MCP Apps** in chat (sandboxed frame; every app tool call confirmed).
- **Models write their own tools** (private Python tools in Workspace) when native function calling is on; switch off per model under Tool Creation.
- Tool rounds per response raised 256 → **1,024** (`CHAT_RESPONSE_MAX_TOOL_CALL_ITERATIONS` restores 256).
- Also: side chats (`/side`, `/btw`), comment threads, notification inbox, knowledge-base file caps, Open WebUI Desktop 0.1.x (separate app, optional llama.cpp; no longer bundles Open Terminal).
- **Upgrade cautions:** database schema change (backup first; update all instances at once). Security fixes announced but advisories not yet public as of 6 Nov (same pattern called out for 0.12.4/0.12.5). Default tool mode is Full access (runs immediately) until Ask for approval is enabled. Demos used cloud models (`gpt-6.1-sol` + `gpt-6-luna` sub-agents), not local Ollama — local pixel vs 0–1000 click grids still need a system-prompt fix (same lesson as NorthCUA).

**Open Terminal** (companion; demos used v0.16.0; images through ~0.16.1)
- Default Docker image ~4 GB includes the desktop; slim/alpine do not.
- Docker = sandboxed Linux desktop shared by everyone on that connection. `pip` install on Mac/Windows = the model's tools run on the **logged-in user's real screen** — use Docker for team/agent fleets.
- Browser: Chrome mode = shared session (model can use whatever is signed in); proxy mode for previews. Chromium sandbox off by default in Docker images since ~0.15.5 so the browser can start; keep Ask for approval on and stay signed out of accounts you care about on untrusted sites.
- Per-person containers need the Enterprise "Terminals" product; multi-user mode still shares files.

**Fleet relevance for Studex / Dark Factory**
- This is the self-hosted "computer-use + multi-model orchestration" stack that matches last night's NorthCUA / Axion theme, but as a UI + runtime rather than a model.
- MacBook path: Open WebUI → Model House / Ollama as backends; Open Terminal in Docker only (never bare-metal on Robuska's house while live agents run). Parent = qwen2.5:14b or similar; sub-agents = smaller models (llama3.2:3b / Ling Tiny / TwIL once pulled).
- Mini path: possible as a second Open Terminal host only if disk stays above the pull size; not the place for the Open WebUI DB.
- Overlaps NorthCUA: both need screenshot→click coordinate discipline. Prefer one computer-use stack to test first (Open Terminal via OWUI vs NorthCUA Harness) so we do not double-spend disk.

## 2. This week's open models and agent frameworks

**Models (makers' own claims; sizes matter for our Macs):**
- **Ling-3.0-tiny** (InclusionAI / Ant Ling family): 7.9B MoE, ~1.3B active, tool calling, hybrid thinking. GGUF available: bartowski Q4_K_M **~4.92 GB**, maternion Ollama tag `maternion/ling-3.0-tiny:8b` listed **~5.3 GB**. Official MLX path still needs a custom Ollama build (PR #17643), not stable Ollama. Strong Mini/phone candidate once disk allows and toolcheck passes.
- **TwIL-8B** (webAI, 4 Nov): 8.8B from IBM Granite 4.2 8B; MATH-500 98.2, LiveCodeBench 81.6 (verbose). Q4_K_M GGUF **~4.98 GiB**. **Non-commercial license** — fine for Dark Factory research, not for product/YouTube monetization without counsel. Good MacBook math/code worker; weak on knowledge (GPQA trails peers).
- **LoCo-7B** (MuyaoYuan, ~4 Nov, MIT): 7.6B from DeepSeek-R1-Distill-Qwen-7B; shorter math/code traces claimed. BF16 ~15 GB; no GGUF listed yet — wait for a quant before pulling.
- **ERNIE 5.5 Flash Base** (Baidu, 5 Nov): 280B / 14B active, base-only. Territory and commercial limits; too big for fleets.
- **Ling-3.1-flash** (Ant Ling): ~560B / ~25B active, 1M context, UI/prototyping — server-class only (~292 GB quantized claim).
- **Kimi K3.1 Pro** weights: 2.8T / 104B active — story only.
- Still open from earlier nights (awaiting yes): NorthCUA-Nano Q4_K_M (~6.3 GB with vision), Phonon TTS, Spark-X2.6 1.7B, Axion official weights (still not out; do not touch password-locked community repro).

**Agent frameworks / runtimes:**
- **Open WebUI 0.13.0** + **Open Terminal ≥0.16** — tonight's headline (see §1).
- **OpenClaw 2026.11.1 stable** (5 Nov): safer Mac config saves, more reliable Telegram/Discord/webhook replies, update recovery, subagents keep follow-ups across model changes. We are still on **2026.7.1-2** on both Macs — propose 2026.11.1, not the 2026.11.5-beta.1 (Knowledge Scribes / Postgres / PRs-from-chat).
- **Hermes Agent v0.22.7** (3 Nov): MacBook still on 0.22.5 per 9 PM check-in; Mini already 0.22.7. Patch roll-up (web access progress, group-chat cron delivery, room notes). Propose MacBook → 0.22.7 only with yes.
- **llama.cpp v0.9.0** (OnPrem World, 4 Nov): FP8 quant, Mistral Large 4 support — relevant if we ever leave Ollama for Open WebUI Desktop's llama.cpp path.

## 3. Worth testing on our fleets (proposals, need Agent Chief Lord's yes)

1. **Spike Open WebUI 0.13 + Open Terminal Docker on the MacBook only** (not Mini first). Wire Model House / Ollama; enable sub-agents with hard `SUBAGENTS_MAX_*` caps; set Ask for approval; never use bare-metal Open Terminal on the live desktop. Goal: one scripted desktop+browser task with a local vision-capable model, compared against last night's NorthCUA coordinate stub.
2. **Multi-model sub-agent routing:** parent qwen2.5:14b → sub-agent llama3.2:3b (or Ling Tiny once pulled) for short research/review tasks; measure latency and whether tool approvals bubble correctly.
3. **Ling-3.0-tiny Q4 (~5 GB)** on MacBook first (toolcheck.py vs llama3.2:3b baseline). Mini only if free space stays well above ~5 GB plus headroom after the hourly cleanup trend (~22 GiB free at 21:37 — better than last night's ~5.6 GiB crunch).
4. **TwIL-8B Q4 (~5 GB)** on MacBook for math/code Dark Factory drafts — research/non-commercial only; do not use for monetized Shorts without a license check.
5. **OpenClaw → 2026.11.1** both Macs and **Hermes MacBook → 0.22.7**, still pending yes (carry-over).
6. **Do not** pull ERNIE / Ling-3.1-flash / Kimi / Axion community passwords. **Do not** upgrade Open WebUI on a machine that holds production agent state without a DB backup plan.

## 4. Faceless YouTube angle (drafts only, nothing published)

- **Lead Short: "Self-hosted ChatGPT just got a mouse."** Beats: (1) Open WebUI 0.13 gives models a real desktop and browser beside the chat; (2) one big local model can hand work to smaller ones as sub-agents; (3) demos used cloud models — the open question is whether *your* laptop model can click accurately; (4) security: approvals on, Docker only, advisories still pending; (5) close: "Computer use is leaving the big labs. Run it at home — carefully. Numbers are the makers' own."
- Backup Short: "An 8B math model that scores 98 on MATH-500 and fits in 5 GB" (TwIL-8B) — only if we clearly say non-commercial weights.
- Pipeline note: narration still needs the Phonon pull (pending yes); scripts stay text-only until then. Reuse last night's Axion Short draft only after 11 PM review if needed as backup B-roll topic.

## 5. Local model draft
llama3.2:3b on little babushka finished in ~14 s (238 tokens). Raw output: Mini ~/df-research/draft-2026-11-06.md (box copy: local-draft-llama32.md). MacBook was already hosting a loaded Ollama model at load ~45, so the ranking pass used the Mini.

What it got wrong, and must not be used as-is: it ranked TwIL-8B first and called the license "commercial" (the weights are **non-commercial**); it put the Open WebUI spike at #2 with only vague "performance/security" risk; the Short beats are empty marketing lines with no product facts (no desktop, no sub-agents, no Docker, no approval warning). Same lesson as earlier nights: small local models need a reviewed script, not free ranking.

Human ranking for the 11 PM build (overrides the local model):
1. **Open WebUI 0.13 + Open Terminal Docker spike on MacBook** — tonight's topic; highest learning value; needs yes, DB backup plan, approvals on.
2. **OpenClaw 2026.11.1 + Hermes MacBook → 0.22.7** — carry-over, low disk cost.
3. **Ling-3.0-tiny Q4 (~5 GB)** — now feasible on Mini with ~22 GiB free; toolcheck first on MacBook.
4. **TwIL-8B Q4** — research/non-commercial only; MacBook.
5. **NorthCUA-Nano** — carry-over; compete with OWUI for one computer-use stack, not both at once.

## 6. Handoff to the 11 PM build hour
- Review any local-model ranking/Short script against §§1–4 before using it.
- Prepare: (a) plain-text narration for the Open WebUI Short (no Markdown; numbers spoken out); (b) a one-page "OWUI 0.13 spike checklist" (backup DB, Docker Open Terminal only, enable approvals, set SUBAGENTS_MAX_*, pixel-click system prompt, Model House as backend) ready to run only after a yes; (c) optional compare note vs `northcua_coords.py` from 2026-11-05.
- Pulls (OWUI/Open Terminal, Ling Tiny, TwIL-8B, Phonon) and OpenClaw/Hermes updates only with a yes.

## Sources
- [Open WebUI v0.13.0 blog](https://openwebui.com/blog/v0-13-0-your-model-gets-a-computer)
- [Tokenstrom on Open WebUI 0.13](https://tokenstrom.com/posts/open-webui-0-13-gives-self-hosted-ai-a-mouse-a-desktop-and-a-browser/)
- [OnPrem World Open WebUI 0.13 summary](https://onpremworld.com/en/news/2026-11-open-webui-0-13-tabbed-workspace)
- [Open Terminal GitHub](https://github.com/open-webui/open-terminal)
- [Open Terminal v0.16.0 notes](https://newreleases.io/project/github/open-webui/open-terminal/release/v0.16.0)
- [Ling-3.0-tiny on Hugging Face](https://huggingface.co/inclusionAI/Ling-3.0-tiny)
- [Ling-3.0-tiny GGUF (bartowski)](https://huggingface.co/bartowski/Ling-3.0-tiny-GGUF)
- [Ling-3.0-tiny on Ollama (maternion)](https://ollama.com/maternion/ling-3.0-tiny)
- [TwIL-8B model card](https://huggingface.co/webAI-Official/TwIL-8B)
- [OpenClaw 2026.11.1](https://github.com/openclaw/openclaw/releases/tag/v2026.11.1)
- [OpenClaw 2026.11.5-beta.1](https://github.com/openclaw/openclaw/releases/tag/v2026.11.5-beta.1)
- [Hermes Agent v0.22.7](https://github.com/NousResearch/hermes-agent/releases/tag/v0.22.7)
- [ERNIE 5.5 Flash Base write-up](https://crazycoderslab.com/baidu-ernie-5-5-flash-base-280b-moe-open-weights-huggingface-2026/)
- Prior night: `/workspace/dark-factory/2026-11-05/research.md` (Axion + NorthCUA)
