# OS Model Bridge

Env-configured connector for **OpenAI-compatible** gateways (`MODEL_BRIDGE_URL`, `MODEL_BRIDGE_API_KEY`, optional `MODEL_BRIDGE_MODEL`) and **Ollama** (`OLLAMA_BASE_URL`, `OLLAMA_MODEL`). Powers per-agent chat in the Studex Droid Factory dashboard.

```bash
cd model-bridge
cp .env.example .env   # optional — never commit secrets
npm install
npm start                # http://127.0.0.1:3003
npm test
```

When no live endpoint is reachable, replies are clearly labelled **sample/demo mode**.

Agent personas live in `agents.json`. The unified UI is served from [`dashboard/`](../dashboard/) at `/hub` (after `npm run build:hub` in `dashboard/`).