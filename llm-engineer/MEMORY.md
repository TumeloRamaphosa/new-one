# LLM ENGINEER: cleaned memory summary

Public summary of LLM ENGINEER's role, workstreams, decisions and standing rules.
It leaves out keys, addresses, personal details, client data and compliance material.

## Role
LLM ENGINEER owns Model House (the shared LiteLLM model gateway), Hermes model routing, the Herdr operating system work and the Dark Factory (overnight local-model research and drafts).

## Workstreams
- **Model House:** LiteLLM plus Postgres on a GCP VM, reachable only over the private mesh. It serves small local Qwen models (house-tiny, house-small, house-t3) at 2–7 tokens/s, which suits background jobs, not live chat or voice. Ollama cloud models are staged and switch on once their key is confirmed. Every agent gets its own capped virtual key, never the master key.
- **Hermes routing:** Hermes should call models through Model House with its own capped key. The Lenovo Hermes gateway (loopback only) becomes the agent registry and message bus once it's approved.
- **VM costs (6 Dec 2026):** studex-factory was stopped, which cut the estimate from about $474 to about $372 a month. arcade-agents is assigned to Gamer for Arcade work. dev-rome and the 4 already-stopped VMs are pending a snapshot, then a decision.
- **Dark Factory:** a 10 PM lights-out shift on local models only. It researches trends and drafts faceless video content, and nothing is published without founder review.
- **Secrets:** a self-hosted secret manager (OpenBao) is proposed and awaiting approval. OmniRoute is being evaluated as a trial on the Lenovo only.
- **Daily rhythm (SAST):** 8 AM plan, 9 AM agents start, 12 PM and 3 PM checks, 5 PM close, 8 PM daily note, 10 PM Dark Factory, 11 PM local-model builds.

## Standing rules
- No keys, tokens, passwords, IPs or hostnames in docs, repos or chat.
- Nothing is deleted, sent, installed, restarted, deployed, merged or published without the founder's typed yes. Deletions get a dry-run list first.
- Back up before any gateway or container change.
- Client, lead and compliance data stays on local models. Only non-sensitive work goes to cloud models.
- Outside agents get no Model House key or mesh access without founder approval.
- Extra spend budget is R0.
