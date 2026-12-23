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

## Talking-agent server (Python): Phathu and StudBot

`server.py` is a second, install-free server (Python standard library only) for the talking agent. It reads the same `agents.json` and the same `MODEL_BRIDGE_*` / `OLLAMA_*` settings as the Node bridge above, and it:

- serves **Phathu**, a mobile-first talking agent (`../phathu/`), and
- routes chat for the whole crew (Cindy, Schpielberg, Sentinel, Robusca, Adam Smasher, Hermes, Jarvis, Naledi, Stud-Bot, AutoMEat, Gamer, DC Engineer, Legalize, Dealeo), each with its own brief in `agents.json`.

Model keys stay on the server. The browser only talks to `/api/*` on this server.

### Three ways to deploy it

| Profile | Settings in `.env` | Who uses it |
|---|---|---|
| Internal | `TALK_AGENT=phathu` `SHOW_CREW=true` | You: Phathu plus the whole crew |
| Client | `TALK_AGENT=studbot` `SHOW_CREW=false` `CLIENT_NAME=<client>` | One client: only StudBot, their name in the header |
| Demo | `TALK_AGENT=studbot` `SHOW_CREW=false` `DEMO_MODE=true` | Prospects: type their name in Settings, or open the link with `?name=<client>` |

Run one copy per client (its own `.env`, port and conversations folder) so clients never see each other's chats.

### Saved conversations

Every exchange is written to `CONVERSATIONS_DIR` (default `model-bridge/data/conversations/`), one file per day per device:
`<day>/<session>.jsonl`, each line with time, client name, agent, model, the user's message and the reply.
Nothing leaves the machine. `data/` is git-ignored. Leave `CONVERSATIONS_DIR` empty to turn saving off.

Read them with the admin token (never put it in the app):

```bash
curl -H "X-Admin-Token: $MODEL_BRIDGE_ADMIN_TOKEN" http://127.0.0.1:8787/api/conversations
curl -H "X-Admin-Token: $MODEL_BRIDGE_ADMIN_TOKEN" "http://127.0.0.1:8787/api/conversations?day=2026-12-22&session=<id>"
```

The app tells users their chats are saved (Settings). Tell clients too, and agree how long you keep them (POPIA).

### Speed and voice

- `qwen3` models "think" before every answer, which is what made replies slow. The bridge turns that off (`OLLAMA_THINK=false`) and caps replies at `MODEL_MAX_REPLY_TOKENS=300` so spoken answers stay short.
- Faster small models to try: `llama3.2:3b`, `gemma3:4b`, `qwen3:1.7b`. On a CPU-only box, 1–4B models are the sweet spot.
- Voice uses the browser's own speech. Inside some in-app viewers (like the Claude app preview) there are no voices or mic: open the link in Chrome. Check the phone isn't on silent.

### Backends (picked automatically)

| Order | Set this | Talks to |
|---|---|---|
| 1 | `MODEL_BRIDGE_URL` (+ `MODEL_BRIDGE_API_KEY`) | Any OpenAI-compatible bridge: LiteLLM, Model House, vLLM, OpenRouter |
| 2 | `OLLAMA_BASE_URL` (+ `OLLAMA_MODEL`, default `qwen3:4b`) | Ollama directly (`/api/chat`) |
| 3 | nothing | **Sample Mode**: canned replies, clearly labelled in the UI |

### Run it

```bash
cp model-bridge/.env.example model-bridge/.env   # fill in on this machine only, never commit
python3 model-bridge/server.py                   # http://127.0.0.1:8787
```

Open `http://127.0.0.1:8787` on the same machine.

### Local Ollama

```bash
ollama pull qwen3:4b
# in model-bridge/.env
OLLAMA_BASE_URL=http://127.0.0.1:11434
```

### LiteLLM / Model House on another machine (Tailscale)

```bash
# in model-bridge/.env
MODEL_BRIDGE_URL=http://<bridge-host>.<your-tailnet>.ts.net:4000/v1
MODEL_BRIDGE_API_KEY=<a virtual key for this app>
MODEL_BRIDGE_MODEL=studex-routine
```

Use a LiteLLM virtual key with a budget, not a master key.

### Open it on your phone

Microphone access needs HTTPS (or localhost). The easy safe way:

```bash
MODEL_BRIDGE_UI_TOKEN=<long random string>   # in .env
python3 model-bridge/server.py               # stays on 127.0.0.1
tailscale serve --bg 8787                    # https://<machine>.<tailnet>.ts.net, tailnet only
```

Open the `ts.net` link on the phone, go to **Settings → Access token**, paste the token once. It is kept on that phone only.

The server refuses to listen on anything but localhost unless `MODEL_BRIDGE_UI_TOKEN` is set. Don't use `tailscale funnel` (that makes it public).

### API

| Method | Path | Body / result |
|---|---|---|
| GET | `/api/status` | mode, ok, default model, whether a token is needed |
| GET | `/api/models` | model tags from the backend |
| GET | `/api/agents` | agents with live status: `online`, `thinking`, `offline`, `sample` |
| POST | `/api/chat` | `{agent, model?, messages:[{role, content}]}` → `{reply, model, mode}` |
| GET | `/healthz` | `ok` |

Add or change an agent by editing `agents.json` (id, name, role, system prompt).

### Tests

```bash
python3 -m unittest discover -s model-bridge/tests
```

### Verification checklist

**Desktop (Chrome or Edge)**
- [ ] With no `.env`, the strap says SAMPLE MODE and the yellow banner shows. Replies start with `[Sample Mode]`.
- [ ] With Ollama set, the strap says OLLAMA LIVE and the model list shows your pulled tags.
- [ ] Type to Phathu: the reply appears and is spoken; the waveform moves while it speaks.
- [ ] Mute stops speech; replay speaks the last reply again.
- [ ] Hold the mic button, speak, let go: your words send.
- [ ] Hands-free on: talk, pause, it sends; it listens again after Phathu finishes speaking.
- [ ] Agents tab: 14 agents with badges; open Cindy, send a message, go back.
- [ ] Reload: chats are still there. Settings → Clear history empties them.
- [ ] Stop Ollama: badges turn OFFLINE and sending shows a clear error, nothing hangs.

**Phone (Android Chrome over the Tailscale Serve link)**
- [ ] Page fits the screen; bottom tabs sit above the gesture bar.
- [ ] Without the token you get a prompt to add it in Settings; with it, everything loads.
- [ ] Mic permission prompt appears on first hold; talk and hands-free both work.
- [ ] Voice list shows phone voices; Test voice plays.
- [ ] "Add to Home screen" opens it full screen.

**iPhone Safari:** speech output works; voice input depends on the iOS version. If it is missing, the mic button changes to TYPE BELOW and typing still works.