# LLM ENGINEER work (scrubbed)

This folder is the LLM ENGINEER index of Model House, Dark Factory, factory-command, voice-bridge and related planning notes, pushed on 6 Dec 2026 (Africa/Johannesburg).

**This GitHub repository is public.** Everything here has been scrubbed for a public tree: no keys, tokens, passwords, private mesh or private IP addresses, cloud project ids, machine ids, or personal email addresses. Mentions of the private mesh use that phrase only. Some operational files were left out on purpose; the list of withheld items is in the push report, not in this repo.

## What's in here

| Path | What it is |
|---|---|
| `model-house-vm/` | Live Model House (LiteLLM) status on the model-hub VM, secrets-manager plan, OmniRoute evaluation, and example LiteLLM configs (keys come from environment variables, not this repo). |
| `vm-costs/` | 6 Dec 2026 Google Cloud VM cost review (read-only; no start/stop was taken). Project id redacted. |
| `dark-factory/2026-12-05/` and `dark-factory/2026-12-06/` | Dark Factory midnight/build shift notes, local-model gate eval, and a draft YouTube script. |
| `openclaw-voice/dark-factory/` | Dark Factory voice-bridge page (`index.html`, `bridge.png`) plus the local demo server and sample (mock) lead/PRD files. |
| `factory-command/` | Factory Command UI source (JS/CSS/modular HTML and design assets). The baked HTML skins and the Obsidian vault graph were withheld so private note titles do not land in a public repo. |
| `obsidian-pending/` | LLM ENGINEER daily notes, Dark Factory shift logs, and plans that were waiting to sync to the vault. |
| `model-house/` | Draft task-alias routing for Model House. |
| `model-house-4001/` | Earlier Model House / AI OS planning docs (mesh addresses redacted). |
| `model-house-mini-swe/` | Mini SWE-agent runner that talks to Model House (example env only; no real keys). |
| `hermes/Hermes-PRD.md` | Hermes product requirements (markdown only). |

## How agents should use Model House

- Call models only through Model House, with a per-agent capped virtual key. Nobody holds the master key.
- Client and lead data stays on local models. Cloud models get non-sensitive work only.
- No deploys, spend, access changes, or publishes without Agent Chief Lord's own typed yes.

## Not included

Full third-party source trees (for example the Herdr upstream repo), `node_modules` and build caches, binaries over about 5 MB, credential files, and anything that is clearly another agent's work.
