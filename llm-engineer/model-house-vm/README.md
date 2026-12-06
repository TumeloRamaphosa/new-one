# Model House (LiteLLM) on <MODEL_HOUSE_HOST> — status, 6 Dec 2026

Private only. No public ports, no firewall changes, no spend. Reached on the private mesh: **<MODEL_HOUSE_HOST>, port 4000**.

## What is live (6 Dec 2026, ~08:50 SAST)
- Model House (LiteLLM `main-stable`) now runs with the **Admin UI** at `/ui` on <MODEL_HOUSE_HOST>, port 4000, private mesh only (also `127.0.0.1` on the VM). `/ui` answers 200.
- `STORE_MODEL_IN_DB=True`: models and provider credentials added in the UI are saved in the private Postgres (`model-house-db`), not in files. Credentials in the DB are encrypted with `LITELLM_SALT_KEY` (now set in `/opt/model-house/.env`, root-only). **Never change that salt once credentials are stored**, or they become unreadable.
- UI login: username `admin`. No `MODEL_HOUSE_UI_PASSWORD` was available, so the password is still the **master key** (in `/opt/model-house/.env`). Open item: set a proper UI password (see below).
- API unchanged: the Rakazo test key still works (one prompt on `house-tiny` answered; its model list is still the 3 local models).
- Backup before changes: `/opt/model-house-backup-2026-12-06` (config, .env, db.env, rakazo key, and `db.sql` dump). Rollback = copy those back and recreate the container.
- Container was recreated (same image, same ports, same networks incl. the internal Hermes/room network). `darkdesk-stage-*`, Rakazo, Spynel and the private HTTPS gateway were not touched. Disk still ~7 GB free.

## Models
Local (via the Ollama container on the internal network):
`house-small` (qwen3 4B instruct), `house-t3` (studex-t3 4B 8k), `house-tiny` (qwen3.5 0.8B).

Ollama cloud, **already in config, inactive until the key exists** (`api_base https://ollama.com`, `api_key os.environ/OLLAMA_API_KEY`):
`cloud-default` gpt-oss:120b, `cloud-fast` gpt-oss:20b, `cloud-gemma` gemma4:31b, `cloud-deepseek-flash` deepseek-v4.1-flash, `cloud-glm-flash` glm-5.3-flash, `cloud-kimi` kimi-k3.
- Names come from Ollama's live list (`https://ollama.com/api/tags`, checked 6 Dec). For direct API calls Ollama says to use those names (not the `:cloud` form used by the local app).
- Tested in a throwaway container without a key: startup is fine, calls fail with a clean 401 from ollama.com. No spend.
- Ollama notes some cloud models need a paid plan or credits. Test one at a time after the key is in; start with `cloud-fast`.
- To activate: either (a) add the key in the UI (Models → Add Model → Ollama / Credentials), or (b) put `OLLAMA_API_KEY=...` in `/opt/model-house/.env` and recreate the container. Say "ollama cloud key" in the 1:1 and it gets done through the secure field.
- Only synthetic / non-sensitive prompts go to Ollama cloud.
- Previous config kept at `/opt/model-house/config.yaml.pre-cloud`.

## How agents connect (Rakazo, Hermes, others)
- Base URL: **<MODEL_HOUSE_HOST> on the private mesh, port 4000, path `/v1`** (OpenAI-compatible). On the VM itself: `127.0.0.1:4000/v1`. Containers on the internal Hermes/room network can use `model-house:4000/v1`.
- Auth: `Authorization: Bearer <virtual key>`. One virtual key per agent or tenant (never share the master key). Create in the UI → Virtual Keys, set allowed models, a budget (`$`), expiry and a tag/metadata (e.g. tenant name).
- Model names: use the `house-*` / `cloud-*` names above, not provider names.
- Usage: every key's requests, tokens and spend are tracked in the UI (Usage / Logs) and in Postgres; this is the base for per-customer metering.
- Existing key: `rakazo-test.key` (root-only on <MODEL_HOUSE_HOST>), tagged synthetic RoboNoir, $1 cap, 30-day expiry, 3 local models.
- Hermes: **not changed**. Pointing it at Model House needs Agent Chief Lord's `hermes model house yes` (backup first).

## Open items
1. UI password: give me one through the secure field in the 1:1 and I set `UI_PASSWORD`; until then login is `admin` + master key. After creating your own admin user in the UI, set `disable_env_credential_login: true`.
2. Ollama cloud key (above).
3. Back up `LITELLM_MASTER_KEY` and `LITELLM_SALT_KEY` in the secret manager once there is one (see `secrets-plan.md`).
4. OmniRoute: evaluated, not added (see `omniroute-eval.md`).

---
## Older notes (5 Dec, dev-rome plan, superseded)
### Model House on dev-rome (prep, 5 Dec 2026)
- Sentinel installs Ollama on studex-dev-rome, listening on the VM and the private mesh only.
- LLM ENGINEER pulls qwen2.5:3b and qwen2.5:7b (CPU only, 4 cores / 16 GB), then points Model House at it with litellm-config.yaml.
- Heavy models stay on the Lenovo; Ollama cloud later, only with an approved spend.
- Test: one prompt per model, record speed, then post in Red-DOT.
- 5 Dec 04:14: Agent Chief Lord switched to Ollama cloud API instead of installing Ollama on dev-rome. Waiting on his key via secure field in 1:1. Model names to confirm against ollama.com cloud list.
