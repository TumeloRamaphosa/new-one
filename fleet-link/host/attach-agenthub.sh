#!/usr/bin/env bash
# Attach a computer that already runs agenthub (section-9, project-2571) to the fleet board.
# Nothing agenthub runs is reinstalled or reconfigured. Run as the agenthub user from this checkout:
#   FLEET_MACHINE=section-9    bash host/attach-agenthub.sh
#   FLEET_MACHINE=project-2571 bash host/attach-agenthub.sh
# Adds: ~/.local/bin/fleet-task, ~/.config/fleet/fleet.env (settings only), ~/work/AGENTS.md,
#       fleet-worker timer; on the hub also ~/vault, Syncthing and the fleet-sync timer.
# Secrets stay in ~/.config/agenthub/secrets.env. The only write there is NOTION_TOKEN, when you paste it.
set -euo pipefail
REPO_DIR=$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)
FLEET_MACHINE=${FLEET_MACHINE:-$(hostname -s)}
secrets=${AGENTHUB_SECRETS:-$HOME/.config/agenthub/secrets.env}
env_file=$HOME/.config/fleet/fleet.env
me=$(id -un)
log()  { printf '==> %s\n' "$*"; }
warn() { printf 'warning: %s\n' "$*" >&2; }
die()  { printf 'error: %s\n' "$*" >&2; exit 1; }

[[ $EUID -ne 0 ]] || die "run as the agenthub user, not root (sudo is used only for systemd units)"
command -v python3 >/dev/null || die "python3 is required"
command -v systemctl >/dev/null || die "systemd is required"
sudo -n true 2>/dev/null || die "passwordless sudo is needed to install the systemd units"

roster=$REPO_DIR/fleet/roster.json
hub=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get("hub", ""))' "$roster")
known=$(python3 -c 'import json,sys; print(" ".join(json.load(open(sys.argv[1]))["computers"]))' "$roster")
[[ " $known " == *" $FLEET_MACHINE "* ]] || die "'$FLEET_MACHINE' is not in fleet/roster.json ($known); set FLEET_MACHINE"
ROLE=worker
[[ $FLEET_MACHINE == "$hub" ]] && ROLE=hub
log "$FLEET_MACHINE joins as $ROLE (hub: $hub)"

mkdir -p "$HOME/.local/bin" "$HOME/work" "$HOME/.config/fleet" "$HOME/.fleet/logs"
ln -sfn "$REPO_DIR/bin/fleet-task" "$HOME/.local/bin/fleet-task"
[[ -f $HOME/work/AGENTS.md ]] || cp "$REPO_DIR/workspace/AGENTS.md" "$HOME/work/AGENTS.md"

runner_path="$HOME/.local/bin:$HOME/.npm-global/bin:$HOME/agenthub/bin:$PATH"
PATH=$runner_path command -v droid >/dev/null || warn "droid not found on $runner_path; worker tasks will fail until it is installed"

# The hub mirrors the Spynel workspace agenthub already runs.
spynel_ws=""
for d in "$HOME/agenthub/studio" "$HOME/studex-spynel-pilot"; do
  if [[ -d $d/.spynel ]]; then spynel_ws=$d; break; fi
done

if [[ -f $env_file ]]; then
  log "Keeping existing $env_file"
else
  log "Writing $env_file (no secrets; those stay in $secrets)"
  (
    umask 077
    {
      echo "# Fleet settings, loaded after $secrets. Keep secrets out of this file:"
      echo "# an empty KEY= here would override the agenthub value."
      echo "NOTION_DATA_SOURCE_ID=4323ef07-3992-81f9-8cac-000b8b0dcd9c"
      echo "FLEET_MACHINE=$FLEET_MACHINE"
      echo "FLEET_WORKDIR=$HOME/work"
      echo "FLEET_AUTO=medium"
      echo "FLEET_TASK_TIMEOUT=3600"
      echo "# droid (default) or claude: Claude Code through LiteLLM (needs ANTHROPIC_BASE_URL + ANTHROPIC_AUTH_TOKEN)."
      echo "FLEET_RUNNER=droid"
      echo "#FLEET_MODEL=smart"
      if [[ $ROLE == hub ]]; then
        echo "FLEET_VAULT=$HOME/vault"
        echo "FLEET_CUA=1"
        [[ -n $spynel_ws ]] && echo "FLEET_SPYNEL_WORKSPACE=$spynel_ws"
      else
        echo "FLEET_CUA=0"
      fi
    } > "$env_file"
  )
fi

if [[ $ROLE == hub ]]; then
  log "Obsidian vault at ~/vault"
  vault=$HOME/vault
  mkdir -p "$vault/Tasks"
  [[ -f $vault/Fleet.md ]] || cp "$REPO_DIR/workspace/AGENTS.md" "$vault/Fleet.md"
  if [[ ! -d $vault/.git ]]; then
    git -C "$vault" init -q
    printf '.fleet/\n.obsidian/workspace*.json\n.trash/\n.stfolder/\n' > "$vault/.gitignore"
  fi
  git -C "$vault" config receive.denyCurrentBranch updateInstead
  git -C "$vault" config user.email >/dev/null ||
    warn "vault auto-commits need a git identity: git -C ~/vault config user.name 'You'; git -C ~/vault config user.email you@example.com"
  if ! command -v syncthing >/dev/null; then
    sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq syncthing >/dev/null || warn "syncthing install failed; the vault will sync by git only"
  fi
  if systemctl list-unit-files 'syncthing@.service' >/dev/null 2>&1; then
    sudo systemctl enable --now "syncthing@$me" >/dev/null
  fi
fi

log "systemd units"
units=(fleet-worker.service fleet-worker.timer)
[[ $ROLE == hub ]] && units+=(fleet-sync.service fleet-sync.timer)
for u in "${units[@]}"; do
  sed -e "s|@USER@|$me|g" -e "s|@HOME@|$HOME|g" "$REPO_DIR/host/units/$u" | sudo tee "/etc/systemd/system/$u" >/dev/null
done
sudo systemctl daemon-reload
timers=(fleet-worker.timer)
[[ $ROLE == hub ]] && timers+=(fleet-sync.timer)
sudo systemctl enable "${timers[@]}" >/dev/null

token_set() {
  (
    set +u -a
    # shellcheck disable=SC1090
    [[ -f $secrets ]] && . "$secrets"
    # shellcheck disable=SC1090
    . "$env_file"
    [[ -n ${NOTION_TOKEN:-} ]]
  )
}
if ! token_set && [[ -t 0 ]]; then
  read -r -s -p "Paste the Notion integration token (hidden; Enter to skip): " tok; echo
  if [[ -n $tok ]]; then
    mkdir -p "$(dirname "$secrets")"
    touch "$secrets"; chmod 600 "$secrets"
    printf 'NOTION_TOKEN=%s\n' "$tok" >> "$secrets"
  fi
fi

if "$HOME/.local/bin/fleet-task" list >/dev/null 2>&1; then
  touch "$HOME/.config/fleet/enabled"
  sudo systemctl start "${timers[@]}"
  [[ $ROLE == hub ]] && "$HOME/.local/bin/fleet-task" sync >/dev/null && log "First Notion <-> vault sync done"
  log "Attached: $FLEET_MACHINE ($ROLE) is on the board; timers running: ${timers[*]}"
else
  if token_set; then
    why="NOTION_TOKEN is set but 'fleet-task list' failed (run it to see why; usually the Agent Tasks database is not shared with that integration)"
  else
    why="NOTION_TOKEN is missing: add it to $secrets (NOTION_TOKEN=ntn_...)"
  fi
  log "Installed but not enabled. $why, then re-run: bash $REPO_DIR/host/attach-agenthub.sh"
fi
tailscale status >/dev/null 2>&1 || warn "Tailscale is not logged in here; phone and Mac reach this computer only after: sudo tailscale up --ssh --operator=$me"
