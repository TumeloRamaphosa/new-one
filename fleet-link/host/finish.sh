#!/usr/bin/env bash
# Interactive sign-ins, run as the fleet user after bootstrap.sh. Each step is skipped when already done.
set -uo pipefail
export PATH="$HOME/.local/bin:$PATH"
env_file="$HOME/.config/fleet/fleet.env"
set -a
# shellcheck disable=SC1090
. "$env_file"
set +a
machine=${FLEET_MACHINE:-$(hostname -s)}
hub=0; [[ -n ${FLEET_SPYNEL_WORKSPACE:-} && -d $HOME/fleet-hub ]] && hub=1

step() { printf '\n--- %s\n' "$*"; }
ask()  { read -r -p "$1 [Enter to continue, s to skip] " a; [[ $a != s ]]; }

step "1. Tailscale (private network between your computers and phone)"
if ! tailscale status >/dev/null 2>&1; then
  sudo tailscale up --ssh --operator="$USER" --hostname="$machine"
fi
tailscale serve --bg --https=8443 http://127.0.0.1:8080 && echo "VS Code: https://$(tailscale status --json | jq -r .Self.DNSName | sed 's/\.$//'):8443"
[[ $hub == 1 ]] && command -v ollama >/dev/null && tailscale serve --bg --tcp=11434 tcp://127.0.0.1:11434

step "2. Droid sign-in and Remote Control (lets the Factory app and agents reach this computer)"
if [[ -z ${FACTORY_API_KEY:-} ]] && ask "Sign in to Droid now (opens droid; type /login if asked, then exit)?"; then droid; fi
droid computer register -y "$machine" || echo "register failed; run: droid computer register $machine"

step "3. Claude Code sign-in"
ask "Run 'claude auth login'?" && claude auth login

step "4. T3 Code background service + T3 Connect"
t3 service install && t3 up --connect --lan

step "5. Cua: sign in and add this computer to Cua Spaces"
ask "Run 'cua auth login' and 'cua host setup'?" && { cua auth login && cua host setup; }

if [[ $hub == 1 ]]; then
  step "6. Notion token"
  if [[ -z ${NOTION_TOKEN:-} ]]; then
    read -r -s -p "Paste the Notion integration token (input hidden): " tok; echo
    sed -i "s|^NOTION_TOKEN=.*|NOTION_TOKEN=$tok|" "$env_file"
  fi
  step "7. Spynel: pick the harness and connect Telegram/WhatsApp in /config, then quit (Ctrl+C)"
  ask "Open Spynel in ~/fleet-hub now?" && (cd "$HOME/fleet-hub" && spynel)
  step "8. Vault git identity (needed for auto-commits)"
  git -C "$HOME/vault" config user.email >/dev/null || echo "Set it: git -C ~/vault config user.name 'You'; git -C ~/vault config user.email you@example.com"
fi

step "Check and enable services"
if fleet-task list >/dev/null; then
  touch "$HOME/.config/fleet/enabled"
  sudo systemctl start fleet-droid.service fleet-worker.timer
  [[ $hub == 1 ]] && sudo systemctl start fleet-spynel.service fleet-sync.timer && fleet-task sync --git
  echo "Fleet services are running on $machine."
else
  echo "fleet-task could not reach Notion; fix $env_file (NOTION_TOKEN) and re-run this script."
fi
