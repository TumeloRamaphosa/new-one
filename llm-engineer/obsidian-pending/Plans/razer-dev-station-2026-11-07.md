# Razer Dev Station: build plan (2026-11-07)
Status: PLAN ONLY. Nothing has been installed or changed. Every phase needs Agent Chief Lord's yes.
Owner: LLM ENGINEER. Role: Studex software dev station in the Dark Factory pipeline.

## 1. Goal
The Razer laptop runs Omarchy (Arch-based Linux) with:
- LM Studio (headless `llmster` + `lms` CLI) serving ornith and a Qwen coding model, all local
- n8n for automations
- membership of Robuska's mom's house (private mesh)
- Hermes Agent, OpenHands and QwenPaw, all wired into the Dark Factory pipeline

## 2. Architecture
```mermaid
flowchart LR
  subgraph Razer["Razer (Omarchy)"]
    LMS["LM Studio llmster :1234\nornith + Qwen coder"]
    N8N["n8n :5678"]
    HER["Hermes Agent"]
    OH["OpenHands (Docker) :3000/8000"]
    QP["QwenPaw console :8088"]
    HER --> LMS
    OH --> LMS
    QP --> LMS
    N8N --> HER
    N8N --> QP
  end
  subgraph Mesh["Robuska's mom's house (private mesh)"]
    MB["Robuska's house (MacBook)\nModel House :4001"]
    MINI["Little babushka (Mini)\nModel House :4001, Ollama ornith:9b"]
  end
  HER -- fallback --> MB
  HER -- fallback --> MINI
  Razer <--> Mesh
  DF["Dark Factory pipeline\n(routines, Notion Work Submissions)"] --> N8N
```

## 3. Ports (bind to localhost or mesh interface only, never public)
| Service | Port | Bind |
|---|---|---|
| LM Studio API (OpenAI-compatible) | 1234 | localhost; Docker bridge only if OpenHands needs it |
| n8n | 5678 | localhost, reached via mesh |
| OpenHands (classic 1.8 image / Agent Canvas) | 3000 / 8000 | localhost |
| QwenPaw console | 8088 | localhost |
| Model House (on the Macs) | 4001 | mesh only, auth required (401 = alive) |

## 4. Model choice (Razer specs confirmed: 32 GB RAM, 8 GB GPU, 1 TB SSD)
- **Primary:** Qwen2.5-Coder-7B-Instruct (or Qwen3-8B), Q4_K_M. About 5 GB of weights, fully on the GPU, 16-32k context.
- **Swap-in:** ornith 9B Q4. Only ONE model loaded at a time (LM Studio JIT load + idle unload / `lms unload --all` before switching). Both together will not fit in 8 GB.
- **Slow option:** 32 GB system RAM allows partial CPU offload of a bigger model (e.g. Qwen2.5-Coder-14B Q4 or Qwen3-Coder-30B-A3B Q3/Q4). Expect much lower tokens/sec; use for overnight Dark Factory jobs, not interactive work.
- OpenHands asks for >=22k context [5], so keep the 7B/8B with large context as the default.
- 1 TB SSD: budget ~100 GB for models, rest for Omarchy, containers and the `~/studex-dev` workspace.

ornith: on the Mini it's Ollama `ornith:9b`. To use it in LM Studio we need its GGUF file (copy from the Mini's Ollama store is a model-data touch, needs his yes) or the same model from the LM Studio catalogue. Decision D4.

## 5. Phases (each ends with a verification check)
### Phase 0: Prep (needs MacBook online)
- Find the Omarchy ISO + USB stick on Robuska's house; confirm the exact stick with him before flashing (wipes it).
- Verify ISO checksum against omarchy.org.
- Verify: checksum match; stick identity confirmed by him.

### Phase 1: Omarchy install + NVIDIA
- Install Omarchy with full-disk encryption (Omarchy default). The installer picks the driver by GPU: Turing+ (GTX 16/RTX 20 and newer) gets `nvidia-open-dkms`; Maxwell-Volta gets `nvidia-580xx-dkms` [6][7].
- Razer laptops are hybrid (Intel/AMD iGPU + NVIDIA). Known weak spot: video-decode glitches and login loops if DKMS didn't build for the booted kernel [6]. Fixes: install `linux-omarchy-headers`, `sudo limine-mkinitcpio`, read output for errors; set `LIBVA_DRIVER_NAME=iHD` if the iGPU drives the screen [7]. Use the DKMS package, never prebuilt `nvidia-open` [7].
- Note: Omarchy's stable mirror can lag Arch on NVIDIA packages [8].
- Verify: `nvidia-smi` shows the GPU + VRAM; `dkms status` installed for every kernel; `cat /sys/module/nvidia_drm/parameters/modeset` = Y [7]; suspend/resume test.

### Phase 2: Security baseline
- Firewall on (deny inbound), SSH key-only or off, automatic security updates, no secrets on disk except via the vault.
- Verify: listening ports list (`ss -tlnp`) shows only localhost binds.

### Phase 3: Join Robuska's mom's house
- `<mesh-cli> up` (real CLI name and auth flow are in the private runbook; no keys in this doc).
- Apply mesh ACL: Razer may reach Model House :4001 on both Macs; Macs may reach Razer n8n :5678.
- Verify: `<mesh-cli> status` lists both Macs; `curl` to Model House :4001 returns 401 (alive, auth-gated).

### Phase 4: LM Studio (headless)
- `curl -fsSL https://lmstudio.ai/install.sh | bash` (security check: read script first) [1]. Needs `libatomic` (Arch: `gcc-libs`) [9].
- `lms daemon up`; `lms get <qwen-coder>`; `lms load <model>`; `lms server start` [1][2][3].
- Optional systemd unit per LM Studio's Linux startup guide [2].
- Verify: `curl http://localhost:1234/v1/models` lists the model; one chat completion returns; `nvidia-smi` shows VRAM in use (GPU, not CPU).

### Phase 5: n8n
- Docker (preferred): `docker volume create n8n_data` then `docker run -d --name n8n -p localhost:5678:5678 -v n8n_data:/home/node/.n8n docker.n8n.io/n8nio/n8n` [10]. Arch: `sudo pacman -S docker docker-compose` then enable docker.
- Set owner account at first login; credentials stored in n8n's encrypted store only.
- Verify: UI loads at localhost:5678; a test workflow calls LM Studio `/v1/chat/completions` and returns text.

### Phase 6: Hermes Agent
- Install per NousResearch hermes-agent repo [11]; pin same 0.22.x line as the Macs (target v0.23.0 only with his yes, matching the Mac plan).
- Provider: custom OpenAI-compatible, base URL `http://localhost:1234/v1` (primary), Model House :4001 via mesh as fallback (key from vault, not in config files checked into git).
- Verify: Hermes oneshot "say ok" answers from the local model; disable LM Studio and confirm fallback to Model House works.

### Phase 7: OpenHands
- Docker with `--add-host host.docker.internal:host-gateway`, port bound to localhost [5][12].
- Linux gotcha: LM Studio binds localhost, so the container can't reach it. Enabling "Serve on Local Network" binds all-interfaces [5]; then the firewall must block 1234 from everything except the Docker bridge.
- LLM settings: model `openai/<id from /v1/models>`, base URL `http://host.docker.internal:1234/v1`, key placeholder `local-llm` [5][13].
- Mounting `/var/run/docker.sock` gives the container root-equivalent power: workspace mounts limited to a dedicated `~/studex-dev` folder.
- Verify: `docker exec -it openhands-app curl -s http://host.docker.internal:1234/v1/models` [5]; agent creates and runs a hello-world test in a scratch repo.

### Phase 8: QwenPaw
- `pip install qwenpaw` in a Python 3.11-3.13 venv (or `uv`), `qwenpaw init --defaults`, `qwenpaw app`, console at localhost:8088 [14].
- Point its model at LM Studio (supported provider) [14]. Channels: Discord/Telegram only with his yes; no WeChat/DingTalk.
- Keep its Tool Guard / File Guard / sandbox on [14].
- Verify: console chat answers via local model; a scheduled test task fires once.

### Phase 9: Dark Factory wiring
- n8n workflows: (a) Dark Factory routine webhook -> Hermes task -> result to Notion Work Submissions; (b) code task -> OpenHands; (c) research/document task -> QwenPaw.
- Daily health line for the Razer added to the 8 AM health post (GPU, model loaded, services up).
- Verify: one end-to-end dry run task lands in Work Submissions.

### Phase 10: Crabbox (crabbox.sh) - security check first
What it is: Crabbox is an MIT-licensed CLI (plus optional self-hosted coordinator) from the OpenClaw project that gives coding agents "on-demand computers": it leases a box, syncs the working tree (uncommitted changes included), runs a command, streams output and exit code back, then releases the box [15][16]. Providers include local containers (Docker/Podman), local VMs, SSH hosts, cloud and GPU clouds (84 built in) [15].
Fit in our stack:
- Agents (Hermes, OpenHands, QwenPaw) keep editing in `~/studex-dev`; heavy tests/builds go through `crabbox run --provider local-container -- <test cmd>` so they run in a throwaway container, not on the Razer host.
- n8n can call it as a step in the Dark Factory code workflow (OpenHands writes code -> Crabbox runs tests -> result to Notion).
- Same tool works from Robuska's house / Little babushka with an SSH provider pointing at the Razer, or with Orgo (listed provider) for the Orgo pilot. LM Studio is unaffected; Crabbox does not serve models.
- Native OpenClaw plugin tools exist (run, warmup, status, list, stop) [18], useful once OpenClaw is upgraded.
Install on Omarchy/Arch (no official AUR listed; use the release archive) [16][17]:
```
v=<pinned release> arch=amd64
curl -fLO https://github.com/openclaw/crabbox/releases/download/v$v/crabbox_${v}_linux_${arch}.tar.gz
curl -fLO https://github.com/openclaw/crabbox/releases/download/v$v/checksums.txt
sha256sum -c checksums.txt --ignore-missing
mkdir -p ~/.local/share/crabbox && tar -xzf crabbox_${v}_linux_${arch}.tar.gz -C ~/.local/share/crabbox
```
Needs git, openssh, rsync, curl and Docker or Podman (`pacman -S git openssh rsync curl podman`).
Security check BEFORE install (needs his yes):
- Pin a version; verify SHA-256 checksums; read the release notes and the repo's security model page.
- Start local-only: `local-container` provider, no coordinator, no cloud credentials. Cloud/GPU providers only later with his yes and spend caps.
- Only run trusted repos (Crabbox's own guidance); isolation depends on the provider.
- Remember the open critical Snyk finding on OpenClaw: do not install the OpenClaw plugin until that is resolved.
- Verify: `crabbox --version`; `crabbox doctor --provider local-container`; `crabbox run --provider local-container -- uname -a` inside a test repo, then confirm the container is cleaned up.

## 6. Security rules
- No keys, tokens or IPs in docs, repos or chat. Mesh CLI name stays in the private runbook.
- The Razer never holds Shopify or payment keys.
- Security check (source, checksum/signature, script read-through, known CVEs) before every new piece of software.
- All services bound to localhost or the mesh; nothing exposed to the internet.
- secrets-vault, buzz-keys, studex-api-keys never on the Razer's git repos or Drive.
- Agents (OpenHands, QwenPaw, Hermes) work only inside `~/studex-dev`; no access to home, SSH keys or the vault.
- Nothing deleted, sent or installed without his yes.

## 7. Decisions needing his yes
- D1. RESOLVED: 32 GB RAM, 8 GB GPU, 1 TB SSD (exact Blade model still useful for driver checks).
- D2. Flash the USB and wipe the Razer's current OS (Windows?) completely, or dual-boot?
- D3. Qwen2.5-Coder-7B vs Qwen3-8B as primary (both Q4).
- D8. Crabbox: yes to install after the security check, local-container only.
- D4. Where ornith comes from: copy the GGUF from the Mini's Ollama store (model-data touch) or download fresh.
- D5. n8n via Docker (recommended) or npm.
- D6. Hermes version: 0.22.x match or v0.23.0.
- D7. Which QwenPaw channels, if any (Discord?).
- D8. Mesh ACL: what the Razer may reach.
- D9. Go-ahead for each phase.

## 8. Sources
1. https://lmstudio.ai/docs/developer/core/headless
2. https://lmstudio.ai/docs/developer/core/headless_llmster
3. https://lmstudio.ai/docs/app/basics/lmstudio-vs-llmster-vs-lms
4. https://lmstudio.ai/blog/0.4.0
5. https://docs.openhands.dev/openhands/usage/llms/local-llms
6. https://omarchylinux.org/hardware/nvidia/
7. https://omarchylinux.org/fix/nvidia-drivers-omarchy-4/
8. https://github.com/omacom/omarchy/discussions/11905
9. https://lmstudio.ai/install.sh
10. https://docs.n8n.io/hosting/installation/docker/
11. https://github.com/NousResearch/hermes-agent
12. https://docs.openhands.dev/openhands/usage/sandboxes/docker
13. https://docs.openhands.dev/openhands/usage/agent-canvas/llm-profiles
14. https://github.com/agentscope-ai/QwenPaw/
Note: n8n and Hermes install steps follow their official docs/repo (sources 10, 11). I didn't re-check them this session, so check them again before installing.
15. https://crabbox.sh
16. https://github.com/openclaw/crabbox
17. https://pkg.go.dev/github.com/openclaw/crabbox
18. https://github.com/openclaw/crabbox/releases/tag/v0.1.0
