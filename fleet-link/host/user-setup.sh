#!/usr/bin/env bash
# Per-user installs. Called by bootstrap.sh as the fleet user; safe to re-run.
set -euo pipefail
: "${ROLE:?}" "${FLEET_MACHINE:?}" "${REPO_DIR:?}"
export PATH="$HOME/.local/bin:$PATH"
have() { command -v "$1" >/dev/null 2>&1; }
mkdir -p "$HOME/.local/bin" "$HOME/work" "$HOME/.config/fleet" "$HOME/.fleet/logs"

if [[ ${SKIP_INSTALLS:-0} != 1 ]]; then
  have droid  || curl -fsSL https://app.factory.ai/cli | sh
  have claude || curl -fsSL https://claude.ai/install.sh | bash
  have t3     || curl -fsSL https://t3.codes/install.sh | sh
  have uv     || curl -LsSf https://astral.sh/uv/install.sh | sh
  have cua    || uv tool install cua
  if [[ $ROLE == hub ]]; then
    have spynel || curl -LsSf https://spynel.agent-zero.ai/install.sh | sh
  fi
fi

# Install this repo where the units expect it.
if [[ $REPO_DIR != "$HOME/fleet-link" ]]; then
  rm -rf "$HOME/fleet-link.new"
  cp -r "$REPO_DIR" "$HOME/fleet-link.new"
  rm -rf "$HOME/fleet-link"
  mv "$HOME/fleet-link.new" "$HOME/fleet-link"
fi
ln -sf "$HOME/fleet-link/bin/fleet-task" "$HOME/.local/bin/fleet-task"

env_file="$HOME/.config/fleet/fleet.env"
if [[ ! -f $env_file ]]; then
  sed -e "s|^FLEET_MACHINE=.*|FLEET_MACHINE=$FLEET_MACHINE|" "$HOME/fleet-link/fleet.env.example" > "$env_file"
  [[ $ROLE == hub ]] && sed -i 's|^FLEET_CUA=0|FLEET_CUA=1|' "$env_file"
  chmod 600 "$env_file"
fi
[[ -f $HOME/work/AGENTS.md ]] || cp "$HOME/fleet-link/workspace/AGENTS.md" "$HOME/work/AGENTS.md"

# Give Droid and Claude Code the Cua computer-use tools.
if have cua; then
  have droid  && { droid mcp add cua cua mcp >/dev/null 2>&1 || true; }
  have claude && { claude mcp add --scope user cua -- cua mcp >/dev/null 2>&1 || true; }
fi

if [[ $ROLE == hub ]]; then
  vault="$HOME/vault"
  mkdir -p "$vault/Tasks"
  [[ -f $vault/Fleet.md ]] || cp "$HOME/fleet-link/workspace/AGENTS.md" "$vault/Fleet.md"
  if [[ ! -d $vault/.git ]]; then
    git -C "$vault" init -q
    printf '.fleet/\n.obsidian/workspace*.json\n.trash/\n.stfolder/\n' > "$vault/.gitignore"
  fi
  git -C "$vault" config receive.denyCurrentBranch updateInstead

  hubws="$HOME/fleet-hub"
  mkdir -p "$hubws"
  [[ -f $hubws/AGENTS.md ]] || cp "$HOME/fleet-link/workspace/AGENTS.md" "$hubws/AGENTS.md"
  if have spynel && [[ ! -f $hubws/.spynel/config.yaml ]]; then
    (cd "$hubws" && spynel init) || echo "spynel init needs a terminal; run 'cd ~/fleet-hub && spynel' once"
  fi
  cfg="$hubws/.spynel/config.yaml"
  # First 'name: ""' at two-space indent is harness.name in the stock template.
  if [[ -f $cfg ]] && grep -q '^  name: ""' "$cfg"; then
    sed -i '0,/^  name: ""/s//  name: factory-droid/' "$cfg"
  fi
fi
echo "user setup complete for $FLEET_MACHINE ($ROLE)"
