#!/usr/bin/env bash
# Maps Model House env vars into LiteLLM / mini-swe-agent expected names.
set -euo pipefail

MODEL_NAME="${MODEL_NAME:-openai/qwen2.5:14b}"
MODEL_BASE_URL="${MODEL_BASE_URL:-http://host.docker.internal:4000/v1}"
export MSWEA_COST_TRACKING="${MSWEA_COST_TRACKING:-ignore_errors}"
export MSWEA_MODEL_NAME="${MSWEA_MODEL_NAME:-$MODEL_NAME}"
export MSWEA_MINI_CONFIG_PATH="${MSWEA_MINI_CONFIG_PATH:-/etc/mini-swe/model-house.yaml}"

# API key: MODEL_HOUSE_KEY only (runtime). Never required for --help.
if [[ -n "${MODEL_HOUSE_KEY:-}" ]]; then
  export OPENAI_API_KEY="$MODEL_HOUSE_KEY"
  # Some litellm paths also check this alias
  export OPENAI_LIKE_API_KEY="${OPENAI_LIKE_API_KEY:-$MODEL_HOUSE_KEY}"
fi

# Provider-specific base URL wiring
case "$MSWEA_MODEL_NAME" in
  ollama/*)
    # Direct Ollama: litellm expects OLLAMA_API_BASE without necessarily /v1
    export OLLAMA_API_BASE="${OLLAMA_API_BASE:-$MODEL_BASE_URL}"
    ;;
  openai/*|*)
    # OpenAI-compatible Model House gateway (LiteLLM proxy)
    export OPENAI_API_BASE="${OPENAI_API_BASE:-$MODEL_BASE_URL}"
    export OPENAI_BASE_URL="${OPENAI_BASE_URL:-$MODEL_BASE_URL}"
    ;;
esac

# If CMD is just `mini` with no args beyond help/version, run as-is.
# Otherwise prepend our config + model + api_base overrides when invoking `mini`.
if [[ $# -eq 0 ]]; then
  set -- mini --help
fi

if [[ "$1" == "mini" ]]; then
  shift
  # Always attach Model House config + explicit api_base (mini -c merges / replaces default).
  # Users can still pass extra -c / -m / -t on the docker run command after --
  exec mini \
    -c "$MSWEA_MINI_CONFIG_PATH" \
    -c "model.model_name=${MSWEA_MODEL_NAME}" \
    -c "model.model_kwargs.api_base=${MODEL_BASE_URL}" \
    -c "model.cost_tracking=ignore_errors" \
    -m "$MSWEA_MODEL_NAME" \
    "$@"
fi

exec "$@"
