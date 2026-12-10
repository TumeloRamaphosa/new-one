#!/usr/bin/env bash
# Share the hub vault with another device over Syncthing (run on the hub as the fleet user).
#   bash host/pair-syncthing.sh <DEVICE-ID> <name>
# Get the phone's ID from the Syncthing-Fork app (Settings > Show device ID).
set -euo pipefail
id=${1:?device ID}; name=${2:-phone}
st() { syncthing cli "$@"; }
st show system >/dev/null || { echo "syncthing is not running: sudo systemctl enable --now syncthing@$USER"; exit 1; }
st config folders list | grep -qx fleet-vault || st config folders add --id fleet-vault --label vault --path "$HOME/vault"
st config devices list | grep -qx "$id" || st config devices add --device-id "$id" --name "$name"
st config folders fleet-vault devices list | grep -qx "$id" || st config folders fleet-vault devices add --device-id "$id"
echo "Hub device ID (add it on $name, then accept the 'vault' folder):"
st show system | jq -r .myID
