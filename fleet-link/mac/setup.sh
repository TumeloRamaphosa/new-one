#!/usr/bin/env bash
# macbook-pro-8 (your desk). Installs the client side: Tailscale, T3 Code, Obsidian, VS Code,
# Syncthing, Droid, Cua Spaces; adds SSH aliases for the fleet computers.
#   HUB_USER=<fleet account> bash mac/setup.sh
set -euo pipefail
HUB_USER=${HUB_USER:?set HUB_USER}
TAILNET=${TAILNET:-tailf7273b.ts.net}
command -v brew >/dev/null || { echo "install Homebrew first: https://brew.sh"; exit 1; }

brew install --cask tailscale t3-code obsidian visual-studio-code
brew install syncthing jq && brew services start syncthing
command -v droid >/dev/null || curl -fsSL https://app.factory.ai/cli | sh
command -v cua >/dev/null || curl -fsSL https://cua.ai/install.sh | sh   # Cua Spaces app + cua CLI (macOS 26+)

mkdir -p ~/.ssh
if ! grep -q '# fleet hosts' ~/.ssh/config 2>/dev/null; then
  {
    echo '# fleet hosts'
    for h in studex project-2571 section-9; do
      printf 'Host %s\n  HostName %s.%s\n  User %s\n' "$h" "$h" "$TAILNET" "$HUB_USER"
    done
    printf 'Host hub\n  HostName studex.%s\n  User %s\n' "$TAILNET" "$HUB_USER"
  } >> ~/.ssh/config
fi

cat <<MSG
Next on this Mac:
  1. Open Tailscale and sign in to the same tailnet.
  2. Open T3 Code > Settings > Sharing & access and sign in to T3 Connect (same account as the hosts).
  3. droid computer register macbook-pro-8      # Remote Control for this Mac
  4. Open Cua Spaces and sign in; the Linux computers appear under Computers after 'cua host setup'.
  5. VS Code: Remote-SSH to 'hub', or open https://studex.$TAILNET:8443
  6. Obsidian vault: Syncthing GUI (http://127.0.0.1:8384) > add device = hub ID, accept "vault",
     or: git clone hub:vault ~/vault
  7. Board from the terminal: ssh hub fleet-task list
MSG
