# StudEx Media Vault

Self-hosted, **100% legal** free-movie library for Linux home servers.

Black & gold. Runs on any Linux box (built and deployed on an Orgo cloud computer).

---

## What it does

- Discovers **public-domain** feature films, shorts and documentaries from the **Internet Archive**
- Searches by title, genre, collection or era
- Shows metadata, poster, license and every downloadable format for each title
- Queues downloads in the background with live progress + speed
- Keeps a persistent local library on disk (`library/`)
- Streams files in the browser over HTTP range requests
- Deletes library items
- `yt-dlp` support for **your own** legal direct URLs
- Public-domain torrent support through `aria2c`
- Generates a `sync.sh` script to pull the whole library to a home server
- Ships Jellyfin / Plex deployment guidance
- Retries with backoff, and falls back to a **bundled offline catalog** when Archive.org rate-limits

## Legal position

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

## Quick start

```bash
git clone https://github.com/TumeloRamaphosa/new-one.git
cd new-one
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
PORT=3000 python3 app.py
```

Open: <http://localhost:3000>

### Studex Droid Factory — connected mobile dashboard

**Unified hub** (3D bull intro, agents chat, Phathu voice, deployments board, tool links):

| Surface | Path | URL | Run |
|--------|------|-----|-----|
| **Dashboard (hub)** | [`dashboard/`](dashboard/) | <http://localhost:3000/hub> | `cd dashboard && npm install && npm run build:hub` then `PORT=3000 python3 app.py` |
| **Dashboard (standalone)** | same | <http://localhost:3010> | `cd dashboard && npm run build && npm start` |
| **OS Model Bridge** | [`model-bridge/`](model-bridge/) | API via dashboard | env: `MODEL_BRIDGE_URL` / `OLLAMA_BASE_URL` (see `.env.example`) |
| **Phathu talking agent** | [`phathu/`](phathu/) | dashboard **Phathu** tab | default model `qwen3:4b` |
| **Media vault** | repo root | <http://localhost:3000> | `PORT=3000 python3 app.py` |
| **Agents call centre** | [`call-centre/`](call-centre/) | <http://localhost:3001> | `cd call-centre && npm install && npm run dev` |
| **Showtime** | [`showtime/`](showtime/) | <http://localhost:3002> | `cd showtime && npm install && npm run dev` |

Without live bridge env vars, agent and voice replies stay in **sample/demo mode** (clearly labelled).

Copied call-centre UI from [Portable-agents PR #13](https://github.com/TumeloRamaphosa/Portable-agents/pull/13). Showtime is rebuilt from sanitized Episode 1 notes in `showtime/content/episode-1/`.

## Deploy as a service (systemd)

```bash
sudo cp deploy/studex-media-vault.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now studex-media-vault
sudo systemctl status studex-media-vault
```

Logs: `journalctl -u studex-media-vault -f`

## Configuration

| Env var | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `VAULT_LIBRARY` | `./library` | Library folder, e.g. an SD card at `/media/studex-sd/Movies`. Must already exist, so an unplugged card stops the vault instead of filling the main disk |
| `VAULT_DB` | `./vault.json` | Where the metadata file is kept |

Library lives in `./library`, downloads land in `./incoming`, metadata in `./vault.json`.

---

## API

| Method | Route | Description |
|---|---|---|
| GET | `/` | Web UI |
| GET | `/api/health` | Liveness probe |
| GET | `/api/search?q=&genre=&collection=&year=` | Search Internet Archive |
| GET | `/api/collections` | List of curated collections |
| GET | `/api/item/<identifier>` | Metadata + formats for one title |
| GET | `/api/torrents` | Public-domain torrent list |
| POST | `/api/download` | Queue a download — `{"identifier":..,"format":..}` or `{"url":..}` |
| GET | `/api/jobs` | Download queue state |
| GET | `/api/library` | Local library listing |
| GET | `/api/library/stream?path=` | Range-capable file stream |
| POST | `/api/library/delete` | `{"path": "..."}` |
| GET | `/api/sync-script` | Generated `sync.sh` for a home server |

---

## Pull the library to your home server

`GET /api/sync-script` returns a ready-to-run script. It offers two paths:

1. `wget` each file directly from the vault's public URL
2. `rsync -avP user@VAULT_HOST:/srv/media-vault/library/ ~/media-vault/`

### Jellyfin / Plex

```bash
# Jellyfin — point a library at the vault's library dir over sshfs
sshfs user@VAULT_HOST:/srv/media-vault/library ~/media-vault
# then add ~/media-vault as a Jellyfin movie library

# Plex — same trick
sshfs user@VAULT_HOST:/srv/media-vault/library ~/plex-media
```

---

## Project layout

```
app.py                        Flask app — routes, downloader, library, sync generator
templates/index.html         Black & gold single-page UI
requirements.txt             Python deps
deploy/studex-media-vault.service   systemd unit (auto-restart)
deploy/deploy.sh             One-shot VM deploy script
```

## Licence

MIT

---

## Studex Software Factory

Talking agents wired to the StudEx Brain Obsidian vault, with Agent Reach research and a nightly LLM wiki. See [`factory/README.md`](factory/README.md).

## Jarvis on Android

Install the StudEx Jarvis APK (voice assistant build) from a Mac with `adb`, or sideload from [GitHub Releases](https://github.com/TumeloRamaphosa/TumeloRamaphosa/releases/tag/jarvis-v1.1.0). Steps: [`android/README.md`](android/README.md) · `./android/install-jarvis.sh`.

## Home network

One Home Assistant hub for the TVs, Apple Home, Apple TV, PS5, Bluetooth speakers and computers, with movies saved to an SD card and played through Jellyfin. Plan: [`home-network/PLAN.md`](home-network/PLAN.md).
