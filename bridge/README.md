# Studex model bridge

One address for every agent: `https://<bridge-host>.<tailnet>.ts.net:4000/v1` (Tailscale only).

The container listens on `127.0.0.1:4000` only. Tailscale Serve is the only way in, so LAN and public networks can't reach it and traffic is HTTPS.

## 1. On the bridge host (once)
1. Install Ollama, then `ollama pull qwen3:8b` (free local backup).
   - **Linux:** Ollama listens on 127.0.0.1, which the container can't reach. Make it listen on the Docker bridge address only:
     `sudo systemctl edit ollama` and add
     ```
     [Service]
     Environment="OLLAMA_HOST=172.17.0.1:11434"
     ```
     then `sudo systemctl restart ollama`. (Check the address with `ip -4 addr show docker0`.) This is reachable from the host and its containers, not from the network.
   - **Windows / macOS (Docker Desktop):** nothing to change; `host.docker.internal` already reaches Ollama on the host.
2. Put `docker-compose.yml`, `litellm-config.yaml` and `env.example` in one folder.
3. Copy `env.example` to `.env` and fill in the keys **on the bridge host only**.
4. `docker compose up -d`
5. Check: open `http://localhost:4000/health/liveliness`.
6. Put it on the tailnet: `tailscale serve --bg --https=4000 http://127.0.0.1:4000`

## 2. Make a key per agent and per phone
```
curl -X POST http://localhost:4000/key/generate \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" -H "Content-Type: application/json" \
  -d '{"key_alias":"phone-1","models":["studex-routine","studex-routine-local"],"max_budget":5,"budget_duration":"30d"}'
```
Type the key it returns into the phone itself, not into chat.

## 3. On each phone (Termux, Tailscale app switched on)
```
export OPENAI_BASE_URL=https://<bridge-host>.<tailnet>.ts.net:4000/v1
export OPENAI_API_KEY=<this phone's key>
export OPENAI_MODEL=studex-routine
```
Add those lines to `~/.bashrc`. Hermes, A0 Lite and any OpenAI-compatible app then use the bridge.

## Lanes
- `studex-routine`: DeepSeek V4.1 Flash on Ollama Cloud, falls back to `studex-routine-local` (qwen3:8b on the bridge host)
- `studex-client`: Claude Sonnet 5.5
- `studex-code`: Claude Opus 5.5
