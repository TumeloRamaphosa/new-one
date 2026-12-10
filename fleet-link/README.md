# fleet-link

One task board for every computer and agent: Notion <-> Obsidian <-> Spynel <-> Droid / Claude Code / Hermes / Cua,
connected over Tailscale and reachable from your phone, your Mac, T3 Code and the Factory app.

```
            phone (tumelos-z-fold6)          macbook-pro-8 (desk)
         Termux: claude, ssh, ft        T3 Code, Obsidian, VS Code, Cua Spaces
         apps: T3 Code, Obsidian, Tailscale        |
                        \___________ Tailscale (tailf7273b.ts.net) ___________/
                                         |
   studex  (HUB, always on)          project-2571 (worker)      section-9 (worker)
   - Spynel orchestrator             - fleet-worker (droid)     - fleet-worker (droid)
   - fleet-sync: Notion<->vault      - T3 Code host             - T3 Code host
   - vault (git + Syncthing)         - Droid Remote Control     - Droid Remote Control
   - Ollama, code-server, T3, Cua    - Cua host                 - Cua host
                                         |
                    Notion "Agent Tasks" (under Build List) = the shared board
```

## How work moves

| You want | Do this | Who picks it up |
| --- | --- | --- |
| A task for a named agent | Notion row, Agent = `builder` (etc.), Status = Todo | The worker on that agent's computer (`fleet/roster.json`) runs `droid exec`, writes the result to Notes |
| A big, reviewed piece of work | Notion row, Agent = `spynel`, or message Spynel on Telegram/WhatsApp | Spynel plans, implements, reviews; its task files are mirrored back to Notion and the vault |
| Desktop / browser work | Notion row, Machine = `cua:dev` | Hub worker runs `cua agent run local:dev claude-code ...` |
| Hermes | Notion row, Agent = `hermes` | Hermes claims it itself (see `docs/hermes-prompt.md`) |
| Write in Obsidian | New note in `vault/Tasks/` with front matter | Synced to Notion within 2 minutes |

Status values: Todo, Running, Review, Blocked, Done, Failed, Cancelled.

## Set up, in this order

1. **studex** (hub): `git clone https://github.com/TumeloRamaphosa/new-one && cd new-one/fleet-link && sudo ROLE=hub FLEET_MACHINE=studex bash host/bootstrap.sh`, then `bash ~/fleet-link/host/finish.sh`. (Before the PR is merged, add `-b fleet-link` to the clone.)
2. **project-2571** and **section-9**: same with `ROLE=worker FLEET_MACHINE=<name>`, then `finish.sh`. Add `NOTION_TOKEN` to `~/.config/fleet/fleet.env` there too (workers read and write the board).
3. **macbook-pro-8**: `HUB_USER=<account> bash mac/setup.sh`.
4. **Phone**: install Tailscale, T3 Code, Obsidian, Syncthing-Fork, Termux, Termux:API; then `HUB_USER=<account> bash phone/termux-setup.sh`; pair the vault with `host/pair-syncthing.sh` on the hub.
5. **Hermes**: paste `docs/hermes-prompt.md` into Hermes.

`finish.sh` walks through the sign-ins that need a human: Tailscale, Droid (+ `droid computer register`), Claude Code,
T3 Connect (`t3 up --connect --lan`), Cua (`cua auth login && cua host setup`), Notion token, Spynel `/config`.
Services stay off until that script confirms Notion works.

## Notion

- Database: Agent Tasks, under Build List: https://app.notion.com/p/4323ef07399281cdbfc1cd8f115ee0ab
- Data source ID: `4323ef07-3992-81f9-8cac-000b8b0dcd9c`
- Create an internal integration at https://www.notion.so/profile/integrations, then share Build List with it (••• > Connections).

## Commands

```sh
fleet-task list                       # the board
fleet-task roster                     # computers and agents
fleet-task post "Title" --agent builder --priority P1 --notes "..."
fleet-task post --id t_20ae4187 --status Done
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
