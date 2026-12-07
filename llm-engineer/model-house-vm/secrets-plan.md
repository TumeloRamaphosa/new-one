# Secret manager plan (nothing installed yet) — 6 Dec 2026

Our situation: R0 budget, <MODEL_HOUSE_HOST> has ~7 GB free disk and ~11 GB free RAM, private mesh only, one person adding secrets, a handful of agents reading them.

| Option | Fit | Notes |
|---|---|---|
| **LiteLLM UI credentials** (in Model House's own DB) | Live now | Right place for model-provider keys (Ollama cloud, later others). Encrypted with the salt key. Gives the "page where I add keys" today. Only holds LLM provider keys; not a general vault. |
| **OpenBao** (open-source Vault fork, self-hosted, Docker) | Best "our own" option | Single small service, file storage, no Redis/Postgres, has a web UI and a KV store, tokens/policies per agent, audit log. Costs R0. Downsides: sealed after every restart (you must unseal with a key you keep offline), UI is plain, and it needs regular backup of its data and unseal key. |
| **Infisical** (self-hosted) | Too heavy for <MODEL_HOUSE_HOST> | Nicest UI, but its own docs list 4 GB RAM / 20 GB disk minimum for the app + Postgres + Redis. Would only fit on the Lenovo or a Mac, and those are not always on. |
| **GCP Secret Manager** | Good for a few break-glass secrets | Free tier is only 6 active secret versions and 10,000 reads a month; beyond that about $0.06 per version per month. Not R0 for many secrets. Needs gcloud/IAM access, so it is less simple for agents on other machines. |

## Recommendation
1. **Now:** use the LiteLLM Admin UI for all model/provider keys and per-agent virtual keys. Nothing to install.
2. **Next (when approved):** install **OpenBao** on <MODEL_HOUSE_HOST>, mesh-only (no public port), file storage on the VM disk, UI on one private port. Use it for everything else (non-LLM API keys, bot tokens). One token per agent with read-only access to its own path. About 1 GB of disk at most; I will confirm size before pulling.
3. **Break-glass copy:** keep the Model House master key, salt key and the OpenBao unseal key (3 items, inside the 6 free versions) in GCP Secret Manager or offline, so a dead VM does not lose them.
4. Skip Infisical unless we move it to bigger hardware.

Needs from Agent Chief Lord before step 2: a yes to install, and agreement where the unseal key lives.
