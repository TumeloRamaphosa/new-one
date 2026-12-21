# Mobile agent recovery (Samsung and Pixel)

This is an opt-in companion to `termux-setup.sh`, for the existing unrooted
Termux installation. It does not reinstall packages, erase memories, rotate
identities, change the default model, or configure public listeners.

## 1. Read-only preflight (on each phone)

Connect the official Android Tailscale app to the same tailnet and open Termux.
Use a trusted SSH key for remote access, never a pasted private key.

```sh
bash fleet-link/phone/agent-recovery.sh check
```

A nonzero result means at least one required local check failed. Keep the original
output locally, and report statuses without secrets. The HTTP readiness check
is not a full WebSocket handshake or agent turn.

## 2. OpenClaw

The observed failure indicated a missing `gateway.mode` and a rejected client ID.
A stale or mismatched gateway is a hypothesis, not proven by the screenshot.
Start with the explicit local-mode repair:

```sh
bash fleet-link/phone/agent-recovery.sh fix-openclaw
openclaw gateway status
pgrep -af openclaw
```

Stop only the verified old local gateway under the same account/profile, using
`openclaw gateway stop` if supported. Then use separate Termux sessions:

```sh
bash fleet-link/phone/agent-recovery.sh start-openclaw
# In a second session:
openclaw tui
```

If still rejected, verify the installed CLI path/version and the actual gateway
version; do not run multiple gateways on the same port. A security-patch warning
must be resolved with the installed Termux Node package before exposing services.
Official reference: https://docs.openclaw.ai/gateway/troubleshooting/gateway-service-and-process

## 3. Hermes

The existing Hermes launcher points to a missing Python executable in the
legacy source checkout. First check that the checkout and Python exist:

```sh
command -v hermes
python --version
test -f ~/.hermes/hermes-agent/pyproject.toml && echo source-present
test -x ~/.hermes/hermes-agent/venv/bin/python && echo venv-present
```

The current upstream Android package documentation warns the Termux builds are
unreliable. Do not uninstall the legacy checkout or overwrite its data with an
untested installer. If it cannot be repaired against its pinned dependency set,
use Hermes on the existing private hub over SSH until the Android package is
verified. Preserve the original agent identity and keep just one active signer.
Official reference: https://hermes-agent.nousresearch.com/docs/getting-started/termux

## 4. Model bridge / Buzz / fleet

Supply a private, reachable native Ollama endpoint, never a public unauthenticated
listener. The optional catalog check does not send your API key.

```sh
OLLAMA_NATIVE_URL=http://<private-model-host>:11434 bash fleet-link/phone/agent-recovery.sh check
```

After the gateway handshake works, configure and test a discovered local model in
OpenClaw using native Ollama (no /v1 suffix). Other clients can use the authenticated
OpenAI-compatible Model House endpoint; the existing repository documents the
hub LiteLLM service on port 4000. Test each endpoint before changing agent defaults.
Keep cloud Ollama API keys in the host's secret store and never commit them.
A successful model response is not proof of Buzz authentication: test the approved
room and existing signing identity separately. No automatic outbound agents,
purchases, posts, or production restarts.

Suggested n8n/cron health checks: HTTP readiness, model catalog, authenticated
minimal inference on a longer schedule, agent heartbeats, and alert on repeated
failures. Use observation-only checks first; avoid blind restart loops.
