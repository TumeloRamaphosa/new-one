#!/usr/bin/env bash
# Mocked CLI tests: no phone, external network or real agent configuration.
set -euo pipefail
s="$(cd "$(dirname "$0")/.." && pwd)/agent-recovery.sh"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
mkdir -p "$d/bin" "$d/home/.openclaw" "$d/home/.hermes/hermes-agent"
cat > "$d/bin/openclaw" <<'EOF'
#!/usr/bin/env bash
case "$*" in
  '--version') echo mocked-1 ;;
  'config get gateway.mode') [[ -f "$HOME/mode" ]] && cat "$HOME/mode" ;;
  'config validate') [[ ! -f "$HOME/invalid" ]] ;;
  'config set gateway.mode local') printf 'local\n' > "$HOME/mode"; echo '{"gateway":{"mode":"local"}}' > "$HOME/.openclaw/openclaw.json" ;;
  'gateway run --bind loopback --port 18789') echo 'MOCK_START' ;;
  *) exit 8 ;;
esac
EOF
printf '#!/usr/bin/env bash\nexit 1\n' > "$d/bin/hermes"
printf '#!/usr/bin/env bash\nexit 0\n' > "$d/bin/curl"
chmod +x "$d/bin/"*
printf '{"gateway":{}}\n' > "$d/home/.openclaw/openclaw.json"
export PATH="$d/bin:$PATH" HOME="$d/home"
unset OPENCLAW_CONFIG_PATH HERMES_SOURCE GATEWAY_PORT OLLAMA_NATIVE_URL
check=$(bash "$s" check || true)
grep -q 'mode missing' <<<"$check"
grep -q 'virtualenv is missing' <<<"$check"
bash "$s" fix-openclaw
test "$(cat "$HOME/mode")" = local
backup=$(find "$HOME/.openclaw" -name '*.recovery.*')
grep -qx '{"gateway":{}}' "$backup"
test "$(stat -c %a "$backup")" = 600
bash "$s" start-openclaw | grep -qx MOCK_START
n=$(find "$HOME/.openclaw" -name '*.recovery.*' | wc -l)
bash "$s" fix-openclaw
test "$n" = "$(find "$HOME/.openclaw" -name '*.recovery.*' | wc -l)"
echo remote > "$HOME/mode"
if bash "$s" fix-openclaw; then exit 30; fi
test "$(cat "$HOME/mode")" = remote
touch "$HOME/invalid"
if bash "$s" fix-openclaw; then exit 31; fi
if OLLAMA_NATIVE_URL="http://localhost:11434/v1" bash "$s" check; then exit 32; fi
echo 'PASS: missing mode, backup contents/permissions, local startup, idempotence, remote/invalid refusal, Hermes error, native URL validation'
