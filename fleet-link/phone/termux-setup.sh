#!/data/data/com.termux/files/usr/bin/bash
# Android phone (unrooted), Termux from F-Droid. Install these apps first:
#   Tailscale, T3 Code, Obsidian, Syncthing-Fork, Termux:API
# Then sign the phone into the same tailnet and run:
#   bash termux-setup.sh       (HUB=section-9 and HUB_USER=factory-user by default)
set -euo pipefail
HUB=${HUB:-section-9}
HUB_USER=${HUB_USER:-factory-user}
TAILNET=${TAILNET:-tailf7273b.ts.net}
OLLAMA_MODEL=${OLLAMA_MODEL:-qwen3-coder:480b-cloud}

pkg update -y
pkg install -y git openssh python nodejs-lts jq tmux ollama termux-api
[[ -d ~/storage ]] || termux-setup-storage
npm install -g @anthropic-ai/claude-code

mkdir -p ~/.ssh
if ! grep -q '# fleet hosts' ~/.ssh/config 2>/dev/null; then
  {
    echo '# fleet hosts'
    for h in section-9 project-2571 studex; do
      printf 'Host %s\n  HostName %s.%s\n  User %s\n  ServerAliveInterval 30\n' "$h" "$h" "$TAILNET" "$HUB_USER"
    done
    printf 'Host hub\n  HostName %s.%s\n  User %s\n  ServerAliveInterval 30\n' "$HUB" "$TAILNET" "$HUB_USER"
  } >> ~/.ssh/config
fi

sed -i '/# >>> fleet >>>/,/# <<< fleet <<</d' ~/.bashrc 2>/dev/null || true
cat >> ~/.bashrc <<RC
# >>> fleet >>>
ft()        { ssh hub fleet-task \$(printf '%q ' "\$@"); }      # post/list fleet tasks
spynel()    { ssh -t hub 'cd ~/agenthub/studio 2>/dev/null || cd ~/fleet-hub; spynel'; }  # Spynel chat (TUI)
droid-hub() { ssh -t hub droid; }                                # Droid on the hub
vscode()    { termux-open-url "https://\${1:-$HUB}.$TAILNET:8443"; }  # code-server, on hosts set up by bootstrap.sh
# Claude Code through the hub LiteLLM (export LITELLM_API_KEY first), or on Ollama.
claude-litellm() { ANTHROPIC_BASE_URL="http://$HUB.$TAILNET:4000" ANTHROPIC_AUTH_TOKEN="\$LITELLM_API_KEY" ANTHROPIC_API_KEY= claude --model "\${1:-smart}"; }
claude-hub()   { ANTHROPIC_BASE_URL="http://$HUB.$TAILNET:11434" ANTHROPIC_AUTH_TOKEN=ollama ANTHROPIC_API_KEY= claude --model "\${1:-$OLLAMA_MODEL}"; }
claude-local() { pgrep -x ollama >/dev/null || (ollama serve >/dev/null 2>&1 &); sleep 2
                 ANTHROPIC_BASE_URL=http://127.0.0.1:11434 ANTHROPIC_AUTH_TOKEN=ollama ANTHROPIC_API_KEY= claude --model "\${1:-$OLLAMA_MODEL}"; }
# <<< fleet <<<
RC

cat <<MSG

Phone setup done. Open a new Termux session, then:
  ssh hub true          # accept the host key (Tailscale SSH)
  ft list               # see the board
  ft post "Try from phone" --agent builder
  spynel | droid-hub | claude-hub | vscode

Vault: in Syncthing-Fork, copy this phone's device ID, then on the hub run
  bash ~/fleet-link/host/pair-syncthing.sh <PHONE-ID> phone
Accept the "vault" folder into /storage/emulated/0/Documents/vault and open that folder in Obsidian.
Ollama cloud models need 'ollama signin' once; pick models at https://ollama.com/search?c=cloud
T3 Code app: sign in to the same T3 Connect account to see every computer's agents.
MSG
