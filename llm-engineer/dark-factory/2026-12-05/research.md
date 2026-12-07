# Dark Factory research — 2026-12-05 (22:21–22:45 SAST)

**Topic:** I found no topic approved at a 9 PM check-in tonight, so the pick is *what's new since yesterday for local agent stacks: FLUNG-8B (a language model built on flow matching), Qwen4 coming to on-device runtimes, and this week's agent-runtime safety releases*. Items already covered on 3–4 Dec (Qwen4-35B-A3B launch details, MiniCPM5, Flint 1.1, Amazon Ergo, GLM-5.4, Cloudflare Agents 0.35, ADK 2.16, Mastra, Forma) are only referenced, not repeated.
**Local model:** this run did use our mesh. I ran `house-small` (qwen3:4b-instruct-2507 Q4_K_M) on <MODEL_HOUSE_HOST>'s Ollama container, the backend behind Model House, directly in the container, so no customer key was used. Measured: 412 prompt tokens at 19.7 tok/s, 284 output tokens at **6.7 tok/s**, 28.6 s cold load, 92 s total. The MacBook, the Mac mini and the Herdr fleets are offline, so <MODEL_HOUSE_HOST> was the only host. No paid model APIs were used.
**Status:** research notes only. Nothing was published, sent or spent.

## New facts since 4 Dec (vendor- or press-reported, not independently checked)
1. **FLUNG-8B** (Black Forest Labs, weights posted ~5 Dec at black-forest-labs/flung-8b; arXiv paper submitted 3 Dec): trained from scratch with *variational flow matching* on ~1T tokens of open data, not next-token prediction. The authors say it matches open-source discrete-diffusion baselines on maths, code and instruction following, and can be distilled for **up to 13× speed-up** under parallel decoding. Per-benchmark scores aren't in the abstract. It's framed as a viable recipe, not a frontier model.
2. **Qwen4 on LiteRT-LM** (HF blog, 4 Dec): Google's on-device runtime now runs Qwen 4 with long context, vision and tool use, so memory becomes the main design limit for local apps.
3. **Ash** (HF blog, 5 Dec): compresses two π0.5 robot-policy variants to ~1.5B params for edge computers. Noted for Intech Labs drones/robotics, not for our fleets yet.
4. **ColdWeight** (community experiment, 5 Dec): large factual-QA gains from feeding retrieved evidence to an unchanged 35B model. The evaluation is small and the retrieval pipeline is proprietary, so treat it as a hint that RAG beats a model swap for factual Q&A.
5. **Agent runtimes this week** (AgentGid tracker, 4–5 Dec):
   - **OpenClaw 2026.12.3**: a plugin from an interrupted install can't load until its capabilities are approved. It falls back to a backup model when one stalls on a tool call, without rerunning commands after rate limits.
   - **OpenCode 2.4.5**: MCP tools stay available across dropped connections and reconnect on the next call. Adds a question UI and "run automation now".
   - **OpenHands 1.49.0** (multi-event automations), **Kortix 0.17.1** (per-member, per-model spend view and audit log), **Antigravity CLI 1.5.25**.
   - **MCP**: "Skills over MCP" is in public beta (reusable playbooks served over MCP), Xcode 26.3 exposes its build, test and simulator tools over MCP, and OpenAI's mcpfs project was mentioned (X news, 5 Dec).
6. Context only, not open or not for us: Tinsel Alpha (stealth model on OpenRouter/Vercel, free for now), GPT-6.3 Astra routing, GitHub Copilot Fusion router (71% Terminal-Bench 4.1 at $4.13/task, vendor-reported), and FLUX 3.1 Image.

## Local model pass (raw output in local-model-output.txt)
qwen3:4b produced a usable top-3 (Qwen4, MiniCPM5, FLUNG-8B) and a video angle. **It also made claims I'm rejecting:** a "≥100 tok/s on a 4-core CPU" pass bar (we measured 6.7 tok/s on a 4B, so that's unrealistic), "works on old CPUs / no extra memory", and a "13× faster" title. The 13× is a vendor claim about a distilled, parallel-decoded version, not something we've seen. This shows why the 4B fits drafting and tagging but needs a fact gate before anything goes out.

## Worth testing on our fleets (my ranking, corrected from the local pass)
1. **Qwen4-35B-A3B Q4** (still #1 from 4 Dec): needs Ollama ≥0.40.21 and roughly 25–35 GB RAM (estimate). It won't fit <MODEL_HOUSE_HOST> (16 GB, ~7.5 GB disk free). Target the Lenovo or the Mac mini once online and upgraded with his yes. Pass: valid tool calls on ≥11/12 approval-gate cases, ≥5 tok/s on CPU.
2. **MiniCPM5-15B-A2.5B**: the best candidate that might fit a 16 GB box at Q4 (check the GGUF size first). Pass: ≥11/12 on the approval-gate set, peak RAM under 12 GB, beats qwen3:4b's 6.7 tok/s baseline on <MODEL_HOUSE_HOST>.
3. **FLUNG-8B**: research curiosity. It needs a custom sampler (not Ollama/llama.cpp yet, as far as I can tell; check before planning), so it's paper-only for now. Pass, when testable: same quality as qwen3:4b on our 12 cases at lower latency.
4. **Runtime patterns to copy into Herdr (design only):** OpenClaw-style "approve capabilities before a half-installed plugin loads", model fallback on stalled tool calls without re-running commands, and OpenCode-style MCP reconnect with cached tool lists. All three map to our approval gate and audit rules.
5. **Baseline we now have:** <MODEL_HOUSE_HOST> house-small = 6.7 tok/s output, 19.7 tok/s prompt, ~29 s cold load. Fine for background jobs, too slow for live chat. That matches today's day-close note.

## Proposed 11 PM build (local only)
- Write the Qwen4 / MiniCPM5 test matrix (cases, metrics: tool-call validity, refusal-on-risky, tok/s, peak RAM) and a Herdr design note for the three runtime patterns above.
- Optionally rerun the 12-case approval gate on <MODEL_HOUSE_HOST>'s house-small to get today's baseline score. That reads the container only and pulls no new models; <MODEL_HOUSE_HOST>'s disk is tight, so pull nothing.

## Faceless YouTube angle (draft idea, held for review)
- **Working title:** "AI That Writes Like a Painter: The 8B Model That Isn't Predicting the Next Word".
- **Hook:** "Almost every chatbot writes one word at a time. This new open model writes the whole thing at once, then sharpens it."
- **Beats:** next-token prediction in 20 seconds → how flow matching works (the same idea behind image models like FLUX, now for text) → the claim: up to 13× faster after distillation (vendor claim, labelled) → the catch: new tooling, no Ollama yet, quality only matches diffusion LMs → what we'll test once it runs locally (numbers only from real runs).
- **Backup angle:** "We ran an AI on a $X/month server: here's the real speed". Uses our own measured 6.7 tok/s; the cost figure must come from the infra report, not guessed.
- **Rules:** vendor numbers labelled as such, nothing published without Agent Chief Lord's review.

## Sources
- aiweekly.co/alerts/black-forest-labs-posts-flung-8b-a-language-flow-model · huggingface.co/black-forest-labs/flung-8b (as reported)
- huggingface.blog (5 Dec: ColdWeight, Ash; 4 Dec: Qwen 4 in LiteRT-LM)
- agentgid.com/releases (OpenClaw 2026.12.3, OpenCode 2.4.5, OpenHands 1.49.0, Kortix 0.17.1, Antigravity CLI 1.5.25)
- github.com/ollama/ollama/releases/tag/v0.40.21 · X news stories 4–5 Dec (MCP/Xcode, Skills over MCP, Ergo, Tinsel Alpha, Copilot Fusion)

## Vault
The MacBook is offline, so this note waits in /workspace/dark-factory/2026-12-05/ for the next vault sync.
