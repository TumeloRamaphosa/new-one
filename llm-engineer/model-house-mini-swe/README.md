# model-house-mini-swe

Run [mini-swe-agent](https://github.com/SWE-agent/mini-swe-agent) (**MIT**, Python, LiteLLM) **only inside Docker**, talking to the user **Model House** OpenAI-compatible LiteLLM proxy (on the MacBook, fronting local Ollama).

Pinned package: **`mini-swe-agent==2.4.6`**  
CLI entry point: **`mini`** (also `mini-extra`)

> **Safety rule:** never install or run `mini` / `mini-swe-agent` directly on the host workstation. Use this container, or a dedicated coding-seats VM. A human reviews every diff; nothing is auto-pushed.

---

## Architecture

```
┌─────────────────────────────┐     OpenAI-compat      ┌──────────────────────────┐
│ Docker: model-house-mini-swe│ ─────────────────────► │ Model House (LiteLLM)    │
│  mini CLI @ /work (repo)    │   host.docker.internal │ :4000/v1 on MacBook      │
│  MODEL_HOUSE_KEY (runtime)  │ ◄───────────────────── │  └─► Ollama qwen2.5:14b  │
└─────────────────────────────┘                        └──────────────────────────┘
```

Gateway is **not** assumed running yet (owner approval pending). Do not fake end-to-end calls until it is up.

---

## Model / env wiring

| Env var | Default | Role |
|---------|---------|------|
| `MODEL_NAME` | `openai/qwen2.5:14b` | LiteLLM model id (`openai/<gateway-alias>`). Override if Model House uses a different alias. |
| `MODEL_BASE_URL` | `http://host.docker.internal:4000/v1` | Model House OpenAI-compatible base URL. |
| `MODEL_HOUSE_KEY` | _(none)_ | Per-agent API key; mapped to `OPENAI_API_KEY` at runtime only. **Never bake into the image.** |
| `MSWEA_COST_TRACKING` | `ignore_errors` | Required for unknown local models (no litellm price registry entry). |

Entrypoint also sets `MSWEA_MODEL_NAME`, `OPENAI_API_BASE` / `OPENAI_BASE_URL`, and passes:

```text
mini -c /etc/mini-swe/model-house.yaml \
     -c model.model_name=$MODEL_NAME \
     -c model.model_kwargs.api_base=$MODEL_BASE_URL \
     -c model.cost_tracking=ignore_errors \
     -m $MODEL_NAME …
```

### Direct Ollama fallback (no gateway)

```bash
MODEL_NAME=ollama/qwen2.5:14b \
MODEL_BASE_URL=http://host.docker.internal:11434 \
./run.sh /path/to/repo -t "…"
```

---

## Quick start

```bash
# 1. Build
docker build -t model-house-mini-swe:2.4.6 .

# 2. Smoke (no gateway needed)
docker run --rm model-house-mini-swe:2.4.6
# or: docker run --rm model-house-mini-swe:2.4.6 mini --help

# 3. Against a real repo (after gateway + key exist)
export MODEL_HOUSE_KEY='…'   # from LLM ENGINEER
./run.sh /path/to/target/repo -t "Reproduce and fix the failing unit test"
```

`run.sh` mounts **only** the target repo at `/work` (rw), drops all caps, sets `no-new-privileges`, applies memory/CPU limits, and does **not** mount the Docker socket or any other host paths.

---

## Container security (run.sh)

| Control | Setting |
|---------|---------|
| Mounts | Single bind: `REPO → /work` (rw). No `/var/run/docker.sock`, no `$HOME`, no secrets dirs. |
| Capabilities | `--cap-drop=ALL` |
| Privileges | `--security-opt no-new-privileges:true` |
| Resources | `--memory=2g` `--cpus=2` (override `MINI_SWE_MEMORY` / `MINI_SWE_CPUS`) |
| Filesystem | `--read-only` root + tmpfs for `/tmp` and `/home/agent` |
| Network | Default bridge + `host.docker.internal:host-gateway`. **Needs egress only to the Model House gateway** (typically host `:4000`). Optionally set `DOCKER_NETWORK=…` to a custom restricted network. `network=none` would break LLM calls. |

---

## LLM ENGINEER: per-agent key / cap on the gateway

Model House is a LiteLLM proxy. For each coding agent / seat:

1. Create a dedicated virtual key (or proxy key) on the gateway — do **not** share the master key.
2. Attach a **budget / RPM / TPM cap** appropriate for that agent (and prefer the local `qwen2.5:14b` route only).
3. Alias the Ollama model if needed so clients call `openai/<alias>` (default expected here: `openai/qwen2.5:14b`; change `MODEL_NAME` if the alias differs).
4. Hand the key to the agent runner as **`MODEL_HOUSE_KEY`** (env / secret store). Rotate on seat teardown.
5. Log / rate-limit by key so a runaway agent cannot starve the host GPU.

Until the gateway is approved and running, stop after image build + `mini --help`; no live completion calls.

---

## Install reference (upstream)

From [mini-swe-agent docs](https://mini-swe-agent.com/latest/quickstart/):

```bash
pip install mini-swe-agent   # we pin ==2.4.6 inside the image
mini                         # CLI
```

Global knobs we rely on: `MSWEA_MODEL_NAME`, `MSWEA_COST_TRACKING=ignore_errors`, `MSWEA_MINI_CONFIG_PATH`, plus LiteLLM `OPENAI_API_BASE` / `api_base` for local OpenAI-compatible servers. See [local models](https://mini-swe-agent.com/latest/models/local_models/) and [global configuration](https://mini-swe-agent.com/latest/advanced/global_configuration/).

---

## Human review / no auto-push

- Default agent mode is **`confirm`** (each shell action needs Enter).
- Do not enable blanket `--yolo` on production repos without a human watching.
- Agent may edit files under `/work`; **humans review `git diff` and push**. No deploy hooks in this wrapper.

---

## What remains

1. Owner approval to run Model House gateway on the MacBook.
2. LLM ENGINEER issues a capped `MODEL_HOUSE_KEY` and confirms the model alias.
3. Live smoke: `MODEL_HOUSE_KEY=… ./run.sh /some/repo -t "reply with a one-line summary of README"` and confirm a completion returns.
4. Optional: custom Docker network that allows only host gateway port 4000.
