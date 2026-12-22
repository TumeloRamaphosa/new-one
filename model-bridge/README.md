# OS Model Bridge + Phathu talking agent

One small Python server (standard library only, no installs) that:

- serves **Phathu**, a mobile-first talking agent (`../phathu/`), and
- routes chat for the whole crew (Cindy, Schpielberg, Sentinel, Robusca, Adam Smasher, Hermes, Jarvis, Naledi, Stud-Bot, AutoMEat, Gamer, DC Engineer, Legalize, Dealeo), each with its own brief in `agents.json`.

Model keys stay on the server. The browser only talks to `/api/*` on this server.

## Backends (picked automatically)

| Order | Set this | Talks to |
|---|---|---|
| 1 | `MODEL_BRIDGE_URL` (+ `MODEL_BRIDGE_API_KEY`) | Any OpenAI-compatible bridge: LiteLLM, Model House, vLLM, OpenRouter |
| 2 | `OLLAMA_BASE_URL` (+ `OLLAMA_MODEL`, default `qwen3:4b`) | Ollama directly (`/api/chat`) |
| 3 | nothing | **Sample Mode**: canned replies, clearly labelled in the UI |

## Run it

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

## API

| Method | Path | Body / result |
|---|---|---|
| GET | `/api/status` | mode, ok, default model, whether a token is needed |
| GET | `/api/models` | model tags from the backend |
| GET | `/api/agents` | agents with live status: `online`, `thinking`, `offline`, `sample` |
| POST | `/api/chat` | `{agent, model?, messages:[{role, content}]}` → `{reply, model, mode}` |
| GET | `/healthz` | `ok` |

Add or change an agent by editing `agents.json` (id, name, role, system prompt).

## Tests

```bash
python3 -m unittest discover -s model-bridge/tests
```

## Verification checklist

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
