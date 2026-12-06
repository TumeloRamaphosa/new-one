#!/usr/bin/env bash
# Launch mini-swe-agent ONLY inside a locked-down container.
# Usage:
#   ./run.sh /path/to/target/repo [--] [mini args...]
#   ./run.sh /path/to/target/repo -- --help
#   MODEL_HOUSE_KEY=... ./run.sh ~/src/myproj -t "fix the flaky test"
#
# Never run `mini` on the host. Container or coding-seats VM only.
set -euo pipefail

IMAGE="${MINI_SWE_IMAGE:-model-house-mini-swe:2.4.6}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 /path/to/target/repo [--] [mini args...]" >&2
  echo "  Mounts the target repo read-write at /work. No other host mounts. No docker.sock." >&2
  exit 2
fi

REPO_PATH="$1"
shift
# Optional -- separator
if [[ "${1:-}" == "--" ]]; then
  shift
fi

if [[ ! -d "$REPO_PATH" ]]; then
  echo "error: not a directory: $REPO_PATH" >&2
  exit 2
fi
REPO_PATH="$(cd "$REPO_PATH" && pwd)"

MODEL_NAME="${MODEL_NAME:-openai/qwen2.5:14b}"
MODEL_BASE_URL="${MODEL_BASE_URL:-http://host.docker.internal:4000/v1}"

# Network: needs reachability to Model House gateway only.
# Default bridge + host.docker.internal; document that egress should be limited to the gateway.
# Full network=none would block the LLM. Optional: DOCKER_NETWORK=host on Linux without host.docker.internal.
DOCKER_NETWORK="${DOCKER_NETWORK:-}"
NETWORK_ARGS=()
if [[ -n "$DOCKER_NETWORK" ]]; then
  NETWORK_ARGS=(--network "$DOCKER_NETWORK")
fi

# Extra env passthrough for the key (do not echo)
ENV_ARGS=(
  -e "MODEL_NAME=${MODEL_NAME}"
  -e "MODEL_BASE_URL=${MODEL_BASE_URL}"
  -e "MSWEA_COST_TRACKING=ignore_errors"
)
if [[ -n "${MODEL_HOUSE_KEY:-}" ]]; then
  ENV_ARGS+=(-e "MODEL_HOUSE_KEY=${MODEL_HOUSE_KEY}")
fi

# Memory / CPU limits (override with MINI_SWE_MEMORY / MINI_SWE_CPUS)
MEMORY="${MINI_SWE_MEMORY:-2g}"
CPUS="${MINI_SWE_CPUS:-2}"

# Build if missing
if ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
  echo "Building $IMAGE ..."
  docker build -t "$IMAGE" "$SCRIPT_DIR"
fi

# Security posture:
#  - only the target repo mounted (rw) at /work
#  - no docker socket, no other host mounts
#  - --cap-drop=ALL, no-new-privileges
#  - memory + cpu limits
#  - host.docker.internal for MacBook gateway (Docker Desktop / host-gateway)
exec docker run --rm -it \
  --name "mini-swe-$$" \
  "${NETWORK_ARGS[@]}" \
  --add-host=host.docker.internal:host-gateway \
  --cap-drop=ALL \
  --security-opt no-new-privileges:true \
  --memory="$MEMORY" \
  --cpus="$CPUS" \
  --read-only \
  --tmpfs /tmp:rw,noexec,nosuid,size=256m \
  --tmpfs /home/agent:rw,nosuid,uid=10001,gid=10001,size=128m \
  -v "${REPO_PATH}:/work:rw" \
  -w /work \
  "${ENV_ARGS[@]}" \
  "$IMAGE" \
  mini "$@"
