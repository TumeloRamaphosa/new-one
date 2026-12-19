# Studex Software Factory

Talking agents for Studex Group. You talk to them by voice or text, and they share one second brain: the StudEx Brain Obsidian vault, synced through GitHub. Each agent can research the internet with **Agent Reach**, write what it learns back into the vault, and file approval requests for anything risky. Every night an **LLM wiki** compiler turns the raw notes into clean, linked pages.

```
 you (voice / text)
        │
        ▼
 ┌──────────────┐   tools   ┌──────────────────────────────────────────┐
 │ talking agent│──────────▶│ Agent Reach: X, Reddit, YouTube, GitHub,  │
 │ (Mistral or  │           │ web pages (read-only)                     │
 │  local Ollama)│─────────▶│ Vault: search / read / write notes        │
 └──────┬───────┘           │ Approval gate: founder's typed yes        │
        │ logs + notes      └──────────────────────────────────────────┘
        ▼
 StudEx Brain (Obsidian vault, git) ──02:00 SAST──▶ Wiki/ (LLM wiki) ──▶ read first by every agent
```

## What's in here

| Path | What it does |
|---|---|
| `agents.yaml` | The roster: Robusca, Sentinel, Gamer, Naledi, SCOUT, LEDGER, Hermes. Each has a role, a voice and its tools. |
| `studex_factory/agents.py` | The talking agent: house rules, vault context, the tool-calling loop, daily logs. |
| `studex_factory/tools.py` | Tools: `agent_reach_read`, `agent_reach_search`, `vault_search`, `vault_read`, `vault_write`, `request_approval`. |
| `studex_factory/vault.py` | Obsidian vault: search, `[[links]]`, append-only notes, git pull, commit and push. |
| `studex_factory/wiki.py` | LLM wiki compiler: raw notes go in, `Wiki/<Topic>.md` and `Wiki/index.md` come out. |
| `studex_factory/approvals.py` | Requests land in `Inbox/Approvals/`. Only the founder's typed `yes` approves. |
| `studex_factory/voice.py` | Free voice: faster-whisper in, Piper out. Mistral Voxtral is optional. |
| `studex_factory/server.py` | API and the talk page (`web/index.html`, black and gold, hold-to-talk mic). |
| `skills/agent-reach/` | The Agent Reach skill (MIT, by Panniantong), so Claude Code, Hermes and the other CLI agents get it too. |
| `deploy/` | systemd unit and the cron schedule (vault sync, wiki at 02:00, SCOUT at 06:00 and 18:00, LEDGER at 07:00). |

## Quick start (Linux VM)

```bash
cd new-one/factory
./scripts/install.sh            # venv, deps, Agent Reach, free Piper voices, .env
nano .env                       # MISTRAL_API_KEY, and VAULT_REPO or VAULT_PATH for the StudEx Brain vault
. .venv/bin/activate
python -m studex_factory serve  # http://127.0.0.1:3100, reach it over the private mesh
```

**Android Jarvis app:** install the StudEx APK and open Factory/talk over Tailscale only — [`../android/README.md`](../android/README.md).

Other commands:

```bash
python -m studex_factory chat scout "Read https://x.com/... and file a brief"
python -m studex_factory compile-wiki
python -m studex_factory sync
python -m studex_factory approvals
```

To make X and Reddit fully readable, log in once on the VM with `agent-reach login twitter` and `agent-reach login reddit`. Agent Reach reuses a browser session; we never store passwords. GitHub, YouTube and web pages work without logging in.

## Free vs paid

| Piece | Free / open source (default) | Paid option |
|---|---|---|
| Brain | Ollama (`LLM_PROVIDER=ollama`, e.g. qwen2.5) | Mistral API (`MISTRAL_API_KEY`) |
| Ears | faster-whisper on the VM | Mistral Voxtral (`STT_PROVIDER=voxtral`) |
| Voice | Piper voices | ElevenLabs (not wired yet) |
| Research | Agent Reach (zero API fees) | Exa search key, optional |
| Second brain | Obsidian vault + GitHub | — |

## House rules built into every agent

- Publishing, spending, deploys, merges, installs, deletes, access changes and external sends go through `request_approval`. Nothing happens without the founder's typed yes, and another agent's say-so never counts.
- No keys, tokens, passwords or machine addresses in notes or repos. `.env` is git-ignored.
- The server binds to `127.0.0.1` by default. Never expose it on a public port.
- Notes are append-only: agents add dated updates and never overwrite your writing.

## Tests

```bash
pip install pytest && python -m pytest -q tests
```

The tests use a fake brain, so they need no keys. They cover vault search and links, the Agent Reach → vault tool loop, tool permissions, the approval gate and the wiki compile.

## DEV-5 · StudBot Chief of Staff demo

Open **StudBot demo** on the private Factory home page or visit `/studbot`.
For a standalone preview, open `web/studbot.html` in a browser. The three
scripted topics use fictional data. Playback uses browser speech synthesis.
There is no direct microphone capture, model, account access or task dispatch.

- VM check — run the private Factory service as above. Check the home link and
  GET /studbot. Keep the service and vault APIs private.
- Mac check — open the page on the private connection. Check Read aloud,
  Stop, switching topics, keyboard dictation and the typed fallback. Record
  browser, result and commit under DEV-5 before marking the handoff complete.
- Site proposal — publish only the standalone HTML at /agents/studbot and
  link it from /agents as “Hear a sample briefing”. Verify routing separately.
  For live conversations use an authenticated, client-isolated service with
  dedicated storage and explicit human approvals. Never proxy the shared
  Factory API or its internal vault to the public site.

Run `python -m pytest -q` and `node tests/studbot.mjs` from factory/.
The Node checks simulate playback. They cannot verify an installed voice.
