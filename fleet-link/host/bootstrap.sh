#!/usr/bin/env bash
# Set up a fresh Linux computer for the fleet (computers already running agenthub use attach-agenthub.sh).
# Run from a checkout of fleet-link:
#   sudo ROLE=worker FLEET_MACHINE=studex bash host/bootstrap.sh
#   sudo ROLE=hub    FLEET_MACHINE=<name> bash host/bootstrap.sh   # only for a hub without agenthub
# Optional: FLEET_USER (default: the sudo caller), TS_AUTHKEY (non-interactive Tailscale join),
#           OLLAMA=1 to install Ollama on a worker.
set -euo pipefail

ROLE=${ROLE:-worker}
FLEET_USER=${FLEET_USER:-${SUDO_USER:-fleet}}
FLEET_MACHINE=${FLEET_MACHINE:-$(hostname -s)}
REPO_DIR=$(cd "$(dirname "$(readlink -f "$0")")/.." && pwd)

log() { printf '\n==> %s\n' "$*"; }
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

[[ $EUID -eq 0 ]] || die "run with sudo"
[[ $ROLE == hub || $ROLE == worker ]] || die "ROLE must be hub or worker"
# T3 Code and the headless Chrome it uses refuse to run as root.
[[ $FLEET_USER != root ]] || die "set FLEET_USER to a normal account (T3 Code will not run as root)"
{ command -v systemctl >/dev/null && [[ -d /run/systemd/system ]]; } || die "systemd is required"

log "Packages"
if command -v apt-get >/dev/null; then
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq git curl jq python3 tmux unzip ca-certificates syncthing
elif command -v dnf >/dev/null; then
  dnf install -y -q git curl jq python3 tmux unzip ca-certificates
  dnf install -y -q epel-release >/dev/null 2>&1 || true
  dnf install -y -q syncthing || echo "syncthing not available from dnf repos; install it manually on the hub"
else
  die "need apt-get or dnf"
fi

log "User $FLEET_USER"
id "$FLEET_USER" >/dev/null 2>&1 || useradd -m -s /bin/bash "$FLEET_USER"
HOME_DIR=$(getent passwd "$FLEET_USER" | cut -d: -f6)
loginctl enable-linger "$FLEET_USER"

log "Tailscale"
command -v tailscale >/dev/null || curl -fsSL https://tailscale.com/install.sh | sh
systemctl enable --now tailscaled
if tailscale status >/dev/null 2>&1; then
  tailscale set --operator="$FLEET_USER" --ssh
elif [[ -n ${TS_AUTHKEY:-} ]]; then
  tailscale up --ssh --operator="$FLEET_USER" --hostname="$FLEET_MACHINE" --authkey="$TS_AUTHKEY"
else
  echo "Tailscale not joined yet; host/finish.sh will run: sudo tailscale up --ssh --operator=$FLEET_USER --hostname=$FLEET_MACHINE"
fi

if [[ $ROLE == hub || ${OLLAMA:-0} == 1 ]]; then
  log "Ollama"
  command -v ollama >/dev/null || curl -fsSL https://ollama.com/install.sh | sh
fi

log "code-server (VS Code in the browser, localhost only; exposed over Tailscale by finish.sh)"
command -v code-server >/dev/null || curl -fsSL https://code-server.dev/install.sh | sh
cs_cfg="$HOME_DIR/.config/code-server/config.yaml"
if [[ ! -f $cs_cfg ]]; then
  install -d -o "$FLEET_USER" -g "$FLEET_USER" "$(dirname "$cs_cfg")"
  printf 'bind-addr: 127.0.0.1:8080\nauth: password\npassword: %s\ncert: false\n' \
    "$(python3 -c 'import secrets; print(secrets.token_urlsafe(18))')" > "$cs_cfg"
  chown "$FLEET_USER:" "$cs_cfg"; chmod 600 "$cs_cfg"
fi
systemctl enable --now "code-server@$FLEET_USER"

log "User-level tools"
sudo -u "$FLEET_USER" -H env ROLE="$ROLE" FLEET_MACHINE="$FLEET_MACHINE" REPO_DIR="$REPO_DIR" \
  bash "$REPO_DIR/host/user-setup.sh"

log "Fleet services"
units=(fleet-worker.service fleet-worker.timer fleet-droid.service)
[[ $ROLE == hub ]] && units+=(fleet-sync.service fleet-sync.timer fleet-spynel.service)
for u in "${units[@]}"; do
  sed -e "s|@USER@|$FLEET_USER|g" -e "s|@HOME@|$HOME_DIR|g" "$REPO_DIR/host/units/$u" > "/etc/systemd/system/$u"
done
systemctl daemon-reload
systemctl enable fleet-worker.timer fleet-droid.service
if [[ $ROLE == hub ]]; then
  systemctl enable fleet-sync.timer fleet-spynel.service
  systemctl list-unit-files 'syncthing@.service' >/dev/null 2>&1 && systemctl enable --now "syncthing@$FLEET_USER"
fi
# Units are gated on ~/.config/fleet/enabled, which finish.sh creates after sign-in.

log "Done. Next, as $FLEET_USER:  bash $HOME_DIR/fleet-link/host/finish.sh"
