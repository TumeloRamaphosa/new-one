# mini-swe-agent — container-only runtime for Model House gateway
# Pin: mini-swe-agent==2.4.6 (MIT, https://github.com/SWE-agent/mini-swe-agent)
FROM python:3.12-slim-bookworm

LABEL org.opencontainers.image.source="https://github.com/SWE-agent/mini-swe-agent" \
      org.opencontainers.image.description="mini-swe-agent wired to Model House OpenAI-compatible gateway" \
      org.opencontainers.image.licenses="MIT"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    # Defaults; override at runtime via -e / run.sh
    MODEL_NAME=openai/qwen2.5:14b \
    MODEL_BASE_URL=http://host.docker.internal:4000/v1 \
    MSWEA_COST_TRACKING=ignore_errors \
    MSWEA_MINI_CONFIG_PATH=/etc/mini-swe/model-house.yaml \
    # Home for non-root so mini can write traj/config under /home/agent
    HOME=/home/agent \
    XDG_CONFIG_HOME=/home/agent/.config

# System deps for git-based workflows the agent commonly uses
RUN apt-get update && apt-get install -y --no-install-recommends \
      git \
      ca-certificates \
      curl \
    && rm -rf /var/lib/apt/lists/*

# Pin package version — no secrets baked in
RUN pip install --no-cache-dir "mini-swe-agent==2.4.6"

# Non-root user
RUN useradd --create-home --uid 10001 --shell /bin/bash agent \
    && mkdir -p /work /etc/mini-swe /home/agent/.config \
    && chown -R agent:agent /work /home/agent

COPY config/model-house.yaml /etc/mini-swe/model-house.yaml
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 755 /usr/local/bin/docker-entrypoint.sh \
    && chmod 644 /etc/mini-swe/model-house.yaml

WORKDIR /work
USER agent

ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
# Default: show help (safe no-network smoke). Pass task args via run.sh / docker run.
CMD ["mini", "--help"]
