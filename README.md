# Studex home

One self-hosted **Studex home app**: **Studex Arcade** gaming hub, **talking agents**, optional **Discord**, and the **StudEx Media Vault** (legal public-domain films). Black & gold. Binds to **localhost** by default.

---

## Parts

| Part | Route | What it does |
|---|---|---|
| Home | `/` | Nav to arcade, agents, and media vault |
| Studex Arcade | `/arcade` | Game cards (ODESSUS, Arcade web, Genesis, Company Mechs, browser-play slot) |
| Agents | `/agents` | Chat with the factory roster (Gamer, Sentinel, …) via local Ollama when available |
| Media vault | `/vault` | Public-domain discovery, downloads, library, streaming (unchanged APIs) |

The full **Studex Software Factory** (vault tools, voice, nightly wiki) still lives in [`factory/`](factory/README.md).

---

## Media vault (legal position)

This is a public-domain / free-license client.

- Built-in catalog = Internet Archive public-domain & freely-licensed material only
- The torrent source is a public-domain-only tracker
- `yt-dlp` is only ever used on URLs **you** paste in, for content you have rights to

No copyrighted commercial releases are bundled, indexed, or downloaded by default.

---

## Requirements

```bash
# Debian / Ubuntu
sudo apt update
sudo apt install -y python3 python3-venv python3-pip ffmpeg curl wget aria2 yt-dlp

# Fedora / Bazzite
sudo dnf install -y python3 python3-pip ffmpeg curl wget aria2 yt-dlp
```

Optional: [Ollama](https://ollama.com) on the same machine for agent replies. Optional: `discord.py` (included in `requirements.txt`) when you enable Discord.

## Quick start

```bash
git clone https://github.com/TumeloRamaphosa/new-one.git
cd new-one
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
PORT=3000 python3 app.py
```

Open: <http://127.0.0.1:3000> (home), <http://127.0.0.1:3000/vault> (media), <http://127.0.0.1:3000/arcade>, <http://127.0.0.1:3000/agents>

No environment variables are required for a basic run. Discord stays **off** until you opt in.

## Configuration

| Env var | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `STUDEX_HOST` | `127.0.0.1` | Bind address (localhost only by default) |
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Local Ollama API base URL |
| `OLLAMA_MODEL` | `qwen2.5:7b` | Model name for agent chat |
| `OLLAMA_TIMEOUT` | `90` | Seconds to wait for Ollama |
| `DISCORD_ENABLED` | `false` | Set `true` to start the Discord bot |
| `DISCORD_BOT_TOKEN` | *(empty)* | Bot token from the Discord developer portal |
| `DISCORD_CHANNEL_ID` | *(empty)* | Channel ID for agent chat (numeric) |
| `DISCORD_DEFAULT_AGENT` | `gamer` | Agent id for Discord messages (`!agent <id> text`) |

Library lives in `./library`, downloads in `./incoming`, metadata in `./vault.json`.

### Discord (optional)

1. Create a bot in the [Discord Developer Portal](https://discord.com/developers/applications).
2. Enable **Message Content Intent** if your bot reads channel messages.
3. Invite the bot to your server with appropriate permissions.
4. Export only via environment variables (never commit tokens):

```bash
export DISCORD_ENABLED=true
export DISCORD_BOT_TOKEN="your-token"
export DISCORD_CHANNEL_ID="your-channel-id"
PORT=3000 python3 app.py
```

In the configured channel, send a message to chat with the default agent, or `!agent sentinel what repos are we tracking?`

---

## Deploy as a service (systemd)

```bash
sudo cp deploy/studex-media-vault.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now studex-media-vault
sudo systemctl status studex-media-vault
```

Logs: `journalctl -u studex-media-vault -f`

---

## API

### Hub & agents

| Method | Route | Description |
|---|---|---|
| GET | `/api/hub/status` | Ollama reachability + Discord status |
| GET | `/api/agents` | Agent roster from `factory/agents.yaml` |
| POST | `/api/agents/chat` | `{"agent_id":"gamer","message":"…"}` |
| GET | `/api/discord/status` | Discord integration state |

### Media vault (unchanged)

| Method | Route | Description |
|---|---|---|
| GET | `/vault` | Media vault web UI |
| GET | `/api/health` | Liveness probe |
| GET | `/api/search?q=&genre=&collection=&year=` | Search Internet Archive |
| GET | `/api/collections` | List of curated collections |
| GET | `/api/item/<identifier>` | Metadata + formats for one title |
| GET | `/api/torrents` | Public-domain torrent list |
| POST | `/api/download` | Queue a download |
| GET | `/api/jobs` | Download queue state |
| GET | `/api/library` | Local library listing |
| GET | `/api/library/stream?path=` | Range-capable file stream |
| POST | `/api/library/delete` | `{"path": "..."}` |
| GET | `/api/sync-script` | Generated `sync.sh` for a home server |

---

## Project layout

```
app.py                        Studex home Flask app (vault + hub + agents)
studex_hub/                   Arcade/agents/Discord helpers
templates/                    home, arcade, agents, vault UIs
factory/                      Full talking-agent factory (Obsidian vault, tools)
gamer/                        Gamer agent work notes
requirements.txt
deploy/studex-media-vault.service
```

## Licence

MIT