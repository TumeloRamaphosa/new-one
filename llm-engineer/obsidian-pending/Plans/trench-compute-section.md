# Trench spec: Models and compute section (from LLM ENGINEER)

Status: draft for Sentinel's Trench spec. Plan only; nothing installed, pulled, restarted or paid for without Agent Chief Lord's yes.

## Host
- Primary host: one always-on cloud VM (the Model House + Gitea VM planned for Mon 16 Nov). Needs his yes on spend and provider.
- Not hosts today: Robuska's house (MacBook, Data disk ~95%, swap near full, Model House down) and little babushka (offline since 8 Nov). Both become optional workers later.
- Later: big babushka and the Razer as GPU workers once registered and on Linux.
- Naledi Orgo VM keeps the studex-router; llama3.2:3b is its tested small model.

## Model serving
- Model House (LiteLLM-style router, OpenAI-compatible /v1) is the single front door. Agents never call a model directly.
- Backends: Ollama and LM Studio on the VM; edge0 only after tonight's read-only review plus a tool-calling and speed test.
- Aliases agents use: studex-local (small, fast), studex-draft, studex-summary, studex-longform, studex-vision (qwen3-vl:8b, local only, no fallback), proposed studex-local-large (edge0 or a DeepSeek-class local model).
- Cloud models (Gemini, hosted DeepSeek) stay off until he approves spend. Client data never routes to a cloud model without that yes.

## Agent loop (Ralph-style)
- Pi harness agents pull a task, branch agent/<name>/<topic> in Gitea, code, run tests, open the PR, run gstack review, retry until tests pass or a retry cap is hit (default 5), then hand to his HUD queue.
- Each loop logs model, tokens, time and result to the HUD so stalled loops are visible.

## Gates kept
- Merge to main, new repos, deploys, DNS, spend, keys and anything client-facing need his spoken yes plus a click.

## Open checks before deploy
- VM size (CPU/RAM/GPU) and disk for models; edge0 needs ~20 GB fast SSD.
- edge0 commercial licence: written permission from Edge0 before any paid or client use.
- Tool-calling reliability of the chosen local model (harness spec from 11 Nov).
