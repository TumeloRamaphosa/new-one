#!/usr/bin/env bash
# Run as the existing Termux user, not root. No secrets are collected.
set -euo pipefail
umask 077

ACTION=${1:-check}
CONFIG=${OPENCLAW_CONFIG_PATH:-"$HOME/.openclaw/openclaw.json"}
HERMES_SOURCE=${HERMES_SOURCE:-"$HOME/.hermes/hermes-agent"}
GATEWAY_PORT=${GATEWAY_PORT:-18789}
MODEL_URL=${OLLAMA_NATIVE_URL:-}
command_exists() { command -v "$1" >/dev/null 2>&1; }
pass() { printf 'OK %s\n' "$*"; }
warn() { printf 'CHECK %s\n' "$*"; }
die() { printf 'BLOCKED %s\n' "$*" >&2; exit 1; }

check() {
  local bad=0 code mode
  if command_exists node; then
    # Report the version only; no environment variables or tokens.
    printf 'INFO Node %s\n' "$(node -v)"
  else warn 'Node missing'; bad=1; fi
  if command_exists openclaw; then
    printf 'INFO OpenClaw %s\n' "$(openclaw --version 2>/dev/null || printf unknown)"
    mode=$(openclaw config get gateway.mode 2>/dev/null || :)
    case "$mode" in
      local|'"local"') pass 'OpenClaw mode local' ;;
      remote|'"remote"') warn 'OpenClaw mode remote (will not change automatically)' ;;
      *) warn 'OpenClaw mode missing or unreadable'; bad=1 ;;
    esac
    if openclaw config validate >/dev/null 2>&1; then pass 'OpenClaw config valid'
    else warn 'OpenClaw config failed validation'; bad=1; fi
    if command_exists curl && curl -fsS --max-time 4 "http://127.0.0.1:$GATEWAY_PORT/readyz" >/dev/null 2>&1; then
      pass 'OpenClaw local HTTP readiness'
    else warn 'OpenClaw local gateway readiness not verified'; bad=1; fi
  else warn 'OpenClaw missing'; bad=1; fi
  if command_exists hermes && hermes --version >/dev/null 2>&1; then
    pass 'Hermes CLI launches'
  else
    warn 'Hermes CLI unavailable or failing'
    if [[ -d "$HERMES_SOURCE" && ! -x "$HERMES_SOURCE/venv/bin/python" ]]; then
      warn 'Legacy Hermes source exists but Python virtualenv is missing'
    fi
    bad=1
  fi
  if [[ -n "$MODEL_URL" ]]; then
    case "$MODEL_URL" in http://*|https://*) ;; *) die 'Set OLLAMA_NATIVE_URL to an HTTP(S) native API endpoint' ;; esac
    case "$MODEL_URL" in */v1|*/v1/) die 'Use the native Ollama base URL, not /v1' ;; esac
    if command_exists curl && curl -fsS --max-time 5 "${MODEL_URL%/}/api/tags" >/dev/null 2>&1; then
      pass 'Native Ollama model catalog reachable'
    else warn 'Native Ollama catalog unavailable or requires authentication'; bad=1; fi
  fi
  return "$bad"
}

fix_openclaw() {
  command_exists openclaw || die 'OpenClaw missing'
  [[ -f "$CONFIG" ]] || die 'Existing config not found; check OPENCLAW_CONFIG_PATH and profile before changing anything'
  # Validate first. Never rewrite an invalid or remote configuration.
  openclaw config validate >/dev/null 2>&1 || die 'Config validation failed; inspect openclaw doctor before any write'
  local mode backup
  mode=$(openclaw config get gateway.mode 2>/dev/null || :)
  case "$mode" in
    remote|'"remote"') die 'Remote mode: refusing to change a remote gateway into a local one' ;;
    local|'"local"') pass 'Gateway already local'; return ;;
    ''|null|undefined) ;;
    *) die 'Unexpected gateway mode; inspect configuration manually' ;;
  esac
  backup=$(mktemp "$CONFIG.recovery.XXXXXXXX") || die 'Could not create a private backup'
  cp -p -- "$CONFIG" "$backup"
  chmod 600 "$backup"
  if ! openclaw config set gateway.mode local || ! openclaw config validate; then
    die 'Configuration repair failed; retained original private backup adjacent to config; inspect before restarting'
  fi
  pass 'Gateway mode local; private backup retained'
  printf '%s\n' 'Inspect openclaw gateway status and pgrep -af openclaw; stop only the confirmed stale gateway. Then run this script with start-openclaw.'
}

start_openclaw() {
  command_exists openclaw || die 'OpenClaw missing'
  local mode
  mode=$(openclaw config get gateway.mode 2>/dev/null || :)
  [[ "$mode" == local || "$mode" == '"local"' ]] || die 'Gateway is not configured for local mode'
  openclaw config validate >/dev/null 2>&1 || die 'Config validation failed'
  # Gateway handles listener conflicts; never kill other processes or bypass auth.
  exec openclaw gateway run --bind loopback --port "$GATEWAY_PORT"
}

case "$ACTION" in
  check) check ;;
  fix-openclaw) fix_openclaw ;;
  start-openclaw) start_openclaw ;;
  *) printf 'Usage: %s [check|fix-openclaw|start-openclaw]\n' "$0" >&2; exit 2 ;;
esac
