# fleet-link

One task board for every computer and agent: Notion <-> Obsidian <-> Spynel <-> Droid / Claude Code / Hermes / Cua,
connected over Tailscale and reachable from your phone, your Mac, T3 Code and the Factory app.
It plugs into **agenthub** (the setup already running on section-9 and project-2571) instead of replacing it.

```
          phone (tumelos-z-fold6)                 macbook-pro-8 (desk)
       Termux: ft, claude, ssh                T3 Code, Obsidian, VS Code, Cua Spaces
       apps: T3 Code, Obsidian, Tailscale               |
                      \_____________ Tailscale (tailf7273b.ts.net) _____________/
                                            |
  section-9 (HUB, agenthub)            project-2571 (agenthub node)     studex (worker, later)
  - Spynel (~/agenthub/studio)         - fleet-worker: toro, vexa,      - joins when its Remote
  - LiteLLM :4000, OmniRoute, Ollama     zuzu, bloop, builder             Control daemon is back
  - fleet-sync: Notion <-> vault       - Claude Code, Codex, Droid      - bootstrap.sh (fresh box)
  - fleet-worker: nibb, quill,         - Spynel pilot
    plix, rumo; Hermes
  - vault (git + Syncthing), T3 Code
                                            |
                   Notion "Agent Tasks" (under Build List) = the shared board
```

## Agents (PixelBots)

| Agent | Role | Computer |
| --- | --- | --- |
| nibb | scout | section-9 |
| quill | research | section-9 |
| plix | writer | section-9 |
| rumo | shipper (release gates wait for your OK) | section-9 |
| toro | coder (every result goes to vexa for review) | project-2571 |
| vexa | reviewer | project-2571 |
| zuzu | tester | project-2571 |
| bloop | designer | project-2571 |
| spynel | orchestrator, claims its own tasks | section-9 |
| hermes | coordinator, claims its own tasks | section-9 |

Edit `fleet/roster.json` to move an agent, change a role, or add review pairs (`"reviews": {"toro": "vexa"}`).

## How work moves

| You want | Do this | Who picks it up |
| --- | --- | --- |
| A task for a named agent | Notion row, Agent = `toro` (etc.), Status = Todo | The worker on that agent's computer runs it with `droid exec` (or Claude Code, `FLEET_RUNNER=claude`) and writes the result to Notes |
| Reviewed code | Agent = `toro` | When toro finishes, the row goes to Review and a `review:<id>` task appears for vexa. Vexa's `VERDICT: PASS` closes it; `VERDICT: FAIL` sends it back to toro with the reason; a second FAIL marks it Blocked |
| A big, multi-step goal | Agent = `spynel`, or message Spynel on Telegram | Spynel plans, implements, reviews; its task files are mirrored back to Notion and the vault |
| Desktop / browser work | Machine = `cua:dev` | The hub worker runs `cua agent run local:dev claude-code ...` |
| Hermes | Agent = `hermes` | Hermes claims it itself (`docs/hermes-prompt.md`) |
| Write in Obsidian | New note in `vault/Tasks/` with front matter | Synced to Notion within 2 minutes |

Status values: Todo, Running, Review, Blocked, Done, Failed, Cancelled.

## Set up, in this order

1. **Notion token**: create an internal integration at https://www.notion.so/profile/integrations and share
   Build List with it (••• > Connections). Keep the token for step 2; never paste it into a chat.
2. **section-9 and project-2571** (agenthub already installed): on each, as the agenthub user,
   ```sh
   git clone -b fleet-link https://github.com/TumeloRamaphosa/new-one ~/new-one
   FLEET_MACHINE=section-9 bash ~/new-one/fleet-link/host/attach-agenthub.sh      # project-2571 on the other
   ```
   It asks for the Notion token (hidden) and stores it in `~/.config/agenthub/secrets.env`, next to the other agenthub keys.
   Without a terminal it installs everything, leaves the timers off, and tells you to add `NOTION_TOKEN=...` there and re-run.
   It does not touch agenthub services, Spynel config, or other secrets. `docs/agenthub-handoff.md` is the same job as a prompt for a Droid session.
3. **Tailscale** on both (they show NeedsLogin today): `sudo tailscale up --ssh --operator=$USER`, then approve the login link.
4. **studex** or any fresh Linux box: `sudo ROLE=worker FLEET_MACHINE=studex bash host/bootstrap.sh`, then `bash ~/fleet-link/host/finish.sh`.
5. **macbook-pro-8**: `bash mac/setup.sh`.
6. **Phone**: install Tailscale, T3 Code, Obsidian, Syncthing-Fork, Termux, Termux:API; run `bash phone/termux-setup.sh`;
   pair the vault with `bash host/pair-syncthing.sh <PHONE-ID> phone` on section-9.
7. **Hermes**: paste `docs/hermes-prompt.md` into Hermes.

The Mac and phone scripts default to hub `section-9` and account `factory-user` (`HUB=`, `HUB_USER=` override).

## Where settings live

- `~/.config/agenthub/secrets.env`: all keys (agenthub's file; `NOTION_TOKEN` is added here).
- `~/.config/fleet/fleet.env`: fleet settings, no secrets. Loaded after the secrets file, so an empty `KEY=` here would hide the agenthub value.
- `fleet-task` loads both and puts `~/.local/bin`, `~/.npm-global/bin` and `~/agenthub/bin` on PATH, so the systemd timers find the same `droid`, `claude` and `spynel` as your shell.

## Notion

- Database: Agent Tasks, under Build List: https://app.notion.com/p/4323ef07399281cdbfc1cd8f115ee0ab
- Data source ID: `4323ef07-3992-81f9-8cac-000b8b0dcd9c`

## Commands

```sh
fleet-task list                       # the board
fleet-task roster                     # computers and agents
fleet-task post "Title" --agent toro --priority P1 --notes "..."
fleet-task post --id t_20ae4187 --status Done
fleet-task next --agent hermes        # self-managed agents: claim the top Todo task (JSON)
fleet-task import-board board.txt     # paste of the old agent board
fleet-task sync --git                 # hub: Spynel + Notion + vault (timer runs it every 2 min)
fleet-task work                       # worker: run one Todo task for this computer (timer runs it every minute)
```

## Known limits

- Clearing a select/date field in Obsidian does not clear it in Notion (Notion rejects null for those).
- Notes hold at most 2000 characters; long agent output is cut, full output is in `~/.fleet/logs/` on the worker.
- When Notion and the vault both change the same task between syncs, Notion wins; the vault copy goes to `Tasks/_conflicts/`.
- T3 Connect free accounts link 3 host machines; 4 computers need T3 Chat Pro or one host left off.
- Tests: `python3 -m unittest tests/test_bridge.py`.
