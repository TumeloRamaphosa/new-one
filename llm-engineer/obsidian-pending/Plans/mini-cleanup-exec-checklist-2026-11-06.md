# little babushka cleanup — one-page execution checklist
**Date:** Fri 6 Nov 2026 ~09:17 SAST · **Status:** DRAFT ONLY — run nothing until Agent Chief Lord replies with letters.
**Live cross-check:** free ~24 GiB stable (band); several overnight Tier A items already gone (see notes).

| Letter | Path / what | Approx size (live) | Risk | Exact command (DO NOT RUN until letter yes) | Verify after |
|---|---|---:|---|---|---|
| **A** | Claude VM leftovers: `~/Library/Application Support/Claude/claude-code-vm` (vm_bundles/claudevm.bundle **already missing**) | ~316 MiB (was ~11.3 GiB overnight) | CAUTION | `rm -rf "$HOME/Library/Application Support/Claude/claude-code-vm"` | `du -sh "$HOME/Library/Application Support/Claude/claude-code-vm" 2>&1`; `df -h /System/Volumes/Data` |
| **B** | Chrome `OptGuideOnDeviceModel` | **4.0 GiB** | SAFE | Quit Chrome first. `rm -rf "$HOME/Library/Application Support/Google/Chrome/OptGuideOnDeviceModel"` | path gone; `df -h` |
| **C** | Updater/ShipIt leftovers still present: `~/Library/Caches/com.anysphere.sand.ShipIt` (+ optional GoogleUpdater). **Already gone:** todesktop ShipIt, notion.id.ShipIt, notion-updater, kimi-desktop-updater | ~346 MiB (+53 MiB GoogleUpdater) | SAFE | `rm -rf "$HOME/Library/Caches/com.anysphere.sand.ShipIt" "$HOME/Library/Application Support/Google/GoogleUpdater"` | paths gone; `df -h` |
| **D** | Conda download cache `~/.miniconda3/pkgs` | **501 MiB** | SAFE | Prefer: `"$HOME/.miniconda3/bin/conda" clean -a -y` · fallback: `rm -rf "$HOME/.miniconda3/pkgs"/*` | `du -sh ~/.miniconda3/pkgs` |
| **E** | Unused Downloads: Goose.app, Grok Bot.app, Agent Orchestrator 2.app, GitHub-Copilot DMG | ~545+316+258+371 ≈ **1.5 GiB** | SAFE if unused | `rm -rf "$HOME/Downloads/Goose.app" "$HOME/Downloads/Grok Bot.app" "$HOME/Downloads/Agent Orchestrator 2.app" "$HOME/Downloads/GitHub-Copilot-darwin-arm64.dmg"` | `ls` those names fail; `df -h` |
| **F** | Notion Electron Partitions | **1.8 GiB** | CAUTION | Quit Notion first. `rm -rf "$HOME/Library/Application Support/Notion/Partitions"` | path gone or tiny; Notion still opens from cloud |
| **G** | DriveFS cache | **191 MiB** | CAUTION | Keep Drive quit. `rm -rf "$HOME/Library/Application Support/Google/DriveFS"` | path gone/small; Drive re-caches |
| **H** | Chrome Service Worker cache | **~4 KiB now** (was ~513 MiB — already cleared) | SAFE | No-op unless it regrows. If needed after Chrome quit: `rm -rf "$HOME/Library/Application Support/Google/Chrome/Default/Service Worker"/*` | `du -sh` that path |
| **I** | Ollama prune `ornith:9b` + `llama3.2:3b` (keep nomic-embed) | models dir **7.4 GiB** total | DATA | `ollama rm ornith:9b` then `ollama rm llama3.2:3b` | `ollama list`; `du -sh ~/.ollama/models` |
| **J** | Only `~/starnet/node_modules` | **899 MiB** | CAUTION | `rm -rf "$HOME/starnet/node_modules"` (do **not** touch website/frontend/docs/src) | path gone; reinstall later if needed |
| **K** | `~/.local/share/uv` cache | **593 MiB** | SAFE-ish | `rm -rf "$HOME/.local/share/uv"` | path gone; `df -h` |
| **Z** | Stop — keep headroom | — | — | (no action) | — |

**Do not touch:** OrbStack, `~/.hermes`, `~/.openclaw`, running Hermes, MacBook-Models, secrets vaults, keys/tokens/IPs.

**Recommended pack (max safe reclaim without model/project risk):** **B + C + D + E** ≈ **~6.4 GiB** (A reduced; H noop). Add **F** (~1.8) and/or **A** (~0.3) if approved. Add **I** only if those models are unused.

**Pre-flight (every letter batch):** `df -h /System/Volumes/Data` · note free GiB · quit named apps · run only approved letters · `df -h` again · report delta to Agent Chief Lord.
