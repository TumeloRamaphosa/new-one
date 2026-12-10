# Handoff: attach section-9 and project-2571 to the fleet board

Paste everything below the line into the Droid session that manages agenthub on section-9 and project-2571.

---

Attach section-9 and project-2571 to the fleet task board using fleet-link. fleet-link adds a Notion board
("Agent Tasks"), an Obsidian vault on the hub, and systemd timers that run board tasks with the agents already
installed. It must sit next to agenthub, not change it.

## Context

- Repo: https://github.com/TumeloRamaphosa/new-one, branch `fleet-link`, folder `fleet-link/`. Read `fleet-link/README.md` and `fleet-link/fleet/roster.json` first.
- Hub: `section-9`. Worker: `project-2571`. Roster (PixelBots): nibb, quill, plix, rumo, spynel, hermes on section-9; toro, vexa, zuzu, bloop, builder on project-2571. Toro's finished work goes to vexa for review.
- `host/attach-agenthub.sh` does the install. Run as the agenthub user (not root); it needs passwordless sudo only for the units. It:
  - links `~/.local/bin/fleet-task` to the checkout and writes `~/.config/fleet/fleet.env` (settings only, no secrets)
  - installs and enables `fleet-worker.timer` (both) and `fleet-sync.timer` (section-9), plus `~/vault` and Syncthing on section-9
  - on section-9, points the board's Spynel mirror at `~/agenthub/studio` (board rows with Agent = spynel become Spynel tasks there)
  - starts the timers only after `fleet-task list` can reach Notion
- `fleet-task` loads `~/.config/agenthub/secrets.env`, then `~/.config/fleet/fleet.env`. The only new secret is `NOTION_TOKEN`, which goes into the agenthub secrets file.

## Constraints

- Do not change agenthub: no edits under `~/agenthub`, to Spynel config, to existing services, or to existing keys.
- Do not run `host/bootstrap.sh` or install `fleet-spynel.service` / `fleet-droid.service` here; agenthub already runs Spynel and Remote Control.
- Never print, cat, grep or echo secret values. Check that a key exists with `grep -c '^NOTION_TOKEN=' ~/.config/agenthub/secrets.env`.
- You cannot type the Notion token. I add it myself (step 3).
- If the same step fails twice, stop and report both errors.

## Steps, on each computer (section-9 first)

1. Preflight, read-only: `id -un; hostname; python3 --version; git --version; sudo -n true && echo sudo-ok; command -v droid claude spynel; ls ~/.config/agenthub/secrets.env`
2. Install:
   ```sh
   [ -d ~/new-one ] && git -C ~/new-one pull --ff-only || git clone -b fleet-link https://github.com/TumeloRamaphosa/new-one ~/new-one
   FLEET_MACHINE=<section-9|project-2571> bash ~/new-one/fleet-link/host/attach-agenthub.sh </dev/null
   ```
   If the clone says the branch does not exist, stop and tell me (it is not pushed yet).
   Expected without a token: `Installed but not enabled. NOTION_TOKEN is missing ...`
3. Ask me to add the token on that computer, in a terminal (T3 Code, `droid computer ssh`, or SSH), with:
   ```sh
   read -rsp 'Notion token: ' t && printf 'NOTION_TOKEN=%s\n' "$t" >> ~/.config/agenthub/secrets.env && unset t
   ```
   Wait until I confirm, then re-run the attach command from step 2. Expected: `Attached: <name> (<role>) is on the board`.
4. Verify:
   ```sh
   systemctl list-timers 'fleet-*' --no-pager
   ~/.local/bin/fleet-task roster
   ~/.local/bin/fleet-task list | head -20
   ```
   On section-9 also: `ls ~/vault/Tasks | head` (task notes appear after the first sync) and `journalctl -u fleet-sync.service -n 20 --no-pager`.
5. Smoke tests (each must reach the stated status within about 3 minutes; check with `fleet-task list | grep smoke:`):
   - section-9: `fleet-task post --id smoke:nibb --agent nibb --priority P2 "Say hello from nibb" --notes "Reply with hostname and date. Change nothing."` -> Done.
   - project-2571: `fleet-task post --id smoke:toro --agent toro --priority P2 "Report the Python version" --notes "Run python3 --version. Change nothing."`
     -> smoke:toro goes to Review and `review:smoke:toro` appears for vexa; after vexa's run, review:smoke:toro is Done
     and smoke:toro is Done (notes start with `[vexa review 1: PASS`) or back in Todo with vexa's reason.
   - Worker logs: `journalctl -u fleet-worker.service -n 30 --no-pager` and `ls ~/.fleet/logs`.
6. Optional, only if I approve: log in to Tailscale (`sudo tailscale up --ssh --operator=$USER`) and send me the approval link.

## Report

For each computer, one line per step: ok or the exact error. Include the `fleet-task list` lines for the smoke tasks,
the timer list, and anything you skipped and why. Do not include secret values.
