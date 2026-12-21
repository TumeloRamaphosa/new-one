# Studex mobile agent recovery — Orca worktree handoff

Target: owner-controlled Samsung Z Fold6 + Pixel 3 XL, then the private Studio/Warehouse mesh.
Repository: TumeloRamaphosa/new-one, base feature branch feat/agent-warehouse.
Run separate worktrees, approvals enabled; no bypass flags. Each worker reports actual machine, status, evidence, tests and next blockers. Do not copy private device data, API keys, raw logs, email, customer cases or model credentials into Git. No merges, deployments, messages, external calls or purchases without owner approval.

## Team lanes (parallel where safe)
1. **Mobile models (Pi/OpenCode)**: Run `studex_phone_models.py --health` inside the actual Termux session. List the existing Ollama endpoint, select a listed tool-capable coding model, configure both clients with --apply. Confirm installed versions and one owner-approved read-only coding prompt. If OpenCode's native binary cannot start on Android, run it on the existing desktop/VM through the private mesh; consider a reviewed Termux community package or existing proot only if necessary. Do not force-install unsupported binaries.
2. **Hermes repair**: Verify current backup completion and free space. Inspect the actual Hermes source and launcher, especially missing venv/bin/python. Confirm the checkout version and Termux installation requirements. Rebuild only the missing environment after backing up the profile; install the checked-out project's Android dependencies. Do not replace or erase memory, skills, config, sessions, or working source. Check `hermes --version`, then configure the same approved Ollama model through Hermes' supported CLI. Report errors without credentials.
3. **OpenClaw recovery**: Verify backups of state, config and plugins, confirm no active database holder; use official read-only status/inspection where supported. Investigate the reported unsafe SQLite staging ancestry and maintenance lock. Do not chmod Android's parent app directory, delete SQLite, WAL, SHM, lock files, or bypass recovery guards. Only repair using supported version-specific recovery with backups and owner review. Verify gateway.mode=local, gateway health, TUI pairing and actual model response after recovery. Do not run competing gateway or doctor processes.
4. **Model mesh and Warehouse**: Verify local Ollama on both phones or a healthy private desktop endpoint; use HTTPS with authentication on the bridge, tailnet ACLs, secrets outside Git. Check model catalog and a single approved smoke test. Link only sanitized device/model/agent status to the existing warehouse feed. Never expose raw Ollama, PhoneBox admin, OpenClaw, RustDesk or other agent control ports to the public internet.
5. **QA captain**: Run `python3 -m unittest -v test_phone_models` and review diffs, secrets, backup evidence and health checks. Check the 10-minute host-side checkpoint script; do not commit private output. Report honestly if remote access or test evidence is absent. Push tested source only to isolated feature branch, no merges.

## Run phone configuration
Requires Python and the already running Ollama endpoint.
- `python3 studex_phone_models.py --health` (read-only)
- `python3 studex_phone_models.py` (list local model IDs; no config write)
- For official cloud, first set OLLAMA_API_KEY in this shell using hidden input: `read -rs -p "Ollama API key: " OLLAMA_API_KEY; echo; export OLLAMA_API_KEY` then `python3 studex_phone_models.py --cloud`.
- For a private HTTPS model bridge use `--endpoint https://YOUR-VERIFIED-HOST/v1`, plus `--bridge-key-env STUDEX_BRIDGE_KEY` if required.
- Select exact listed ID, add `--apply --model MODEL_ID`. Script detects OpenCode 1/2 from --version; if it is not installed, install validated platform-specific build first, or explicitly select --opencode-major.
- Pi: `pi --provider studex-ollama --model MODEL_ID`; or select via /model.
- OpenCode: `OPENCODE_CONFIG="$HOME/.config/studex-model-client/opencode.json" opencode`; choose studex-ollama/model if project settings override. For OpenCode v2, use standalone mode when needed so the client-shell environment (cloud/bridge credential) applies to that process: `OPENCODE_CONFIG="$HOME/.config/studex-model-client/opencode.json" opencode --standalone`.
- For Pi use the current official Termux package: `npm install -g --ignore-scripts @earendil-works/pi-coding-agent` only if not already installed, after checking Node version (22.19+), disk space and backup. Do not blindly upgrade all installed Termux packages.
- Start in a non-sensitive scratch folder, with permission gates on. A catalog request is not proof inference/tool calls work. Choose a tool-capable model and confirm with a single manual prompt (cloud may use credits).

## References
- https://docs.pi.dev/latest/termux
- https://docs.pi.dev/latest/models
- https://opencode.ai/docs/models/
- https://docs.ollama.com/quickstart
- https://github.com/stablyai/orca/blob/main/skill-guides/orchestration.md
- https://docs.openclaw.ai/cli/doctor/sqlite-maintenance
