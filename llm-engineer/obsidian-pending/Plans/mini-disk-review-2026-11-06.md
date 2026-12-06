# little babushka (Mac mini) disk review — 2026-11-06

**Status:** REVIEW ONLY — nothing deleted.  
**Machine:** Projects-Mac-mini / Projects-Mac-mini-2 (little babushka)  
**Survey:** 08:01–08:12 Africa/Johannesburg (SAST)  
**Free space:** ~1.3 GiB (Claude still open) → **~2.3 GiB right after quit** → **~18–21 GiB** after APFS settled (purgeable released). Still volatile; do not assume 21 GiB sticks.

---

## Already done (approved this morning)

| Step | Result |
|---|---|
| Quit Claude.app | AppleScript quit hung (8s timeout ×2). SIGTERM ignored. **SIGKILL** used. Main Claude processes **DOWN**. |
| Quit Google Drive | AppleScript timed out. No main `Google Drive.app/Contents/MacOS` process afterward. **DOWN**. |
| Deletes | **None.** |

---

## Do NOT touch

| Area | Approx | Rule |
|---|---:|---|
| OrbStack / Group Containers OrbStack | ~16 GiB | Never |
| `~/.hermes` | ~10–11 GiB | Never without explicit yes + backup |
| `~/.openclaw` | — | Never |
| Running Hermes services/containers | — | Never |
| MacBook-Models / agent model trees | — | Never |
| secrets-vault / buzz-keys / studex-api-keys | — | Never |
| Keys, tokens, IPs in docs/chat | — | Never |

---

## Top reclaim candidates (measured)

Risk: **SAFE** = regenerable · **CAUTION** = local state, usually re-fetchable · **DATA** = user/project content

### Tier A — clear wins (recommended first)

| # | Path | Size | What | Risk | Note |
|---|---|---:|---|---|---|
| 1 | `~/Library/Application Support/Claude/vm_bundles/claudevm.bundle` | **11 GiB** | Claude desktop VM bundle (only child of vm_bundles) | CAUTION | Rebuilds on next Claude VM/cowork use; biggest single win |
| 2 | `~/Library/Application Support/Google/Chrome/OptGuideOnDeviceModel` | **4.0 GiB** | Chrome on-device optimization model (dated 2025.8.8.1141) | SAFE | Chrome re-downloads if needed |
| 3 | `~/Library/Caches/com.todesktop.230313mzl4w4u92.ShipIt` | **971 MiB** | Cursor/ToDesktop updater leftover | SAFE | |
| 4 | `~/Library/Application Support/Notion/Partitions` | **1.9 GiB** | Notion Electron partition cache | CAUTION | Cloud docs safe; quit Notion first |
| 5 | `~/Downloads/Goose.app` | **545 MiB** | App bundle in Downloads | SAFE if unused/installed elsewhere | |
| 6 | `~/Library/Application Support/Google/Chrome/Default/Service Worker` | **513 MiB** | Chrome service-worker cache | SAFE | Quit Chrome first |
| 7 | `~/.miniconda3/pkgs` | **501 MiB** | Conda download cache | SAFE | `conda clean` equivalent |
| 8 | `~/Downloads/GitHub-Copilot-darwin-arm64.dmg` | **371 MiB** | Old installer | SAFE | |
| 9 | `~/Library/Caches/com.anysphere.sand.ShipIt` | **349 MiB** | Anysphere/Cursor Sand updater | SAFE | |
| 10 | `~/Library/Caches/notion.id.ShipIt` | **327 MiB** | Notion updater leftover | SAFE | |
| 11 | `~/Library/Application Support/Claude/claude-code-vm` | **316 MiB** | Claude Code VM support | CAUTION | Pair with #1 |
| 12 | `~/Downloads/Grok Bot.app` | **316 MiB** | App bundle in Downloads | SAFE if duplicate | |
| 13 | `~/Library/Caches/notion-updater` | **289 MiB** | Notion updater | SAFE | |
| 14 | `~/Downloads/Agent Orchestrator 2.app` | **258 MiB** | App bundle in Downloads | SAFE if unused | |
| 15 | `~/Library/Application Support/Google/DriveFS` | **191 MiB** | Drive for Desktop cache | CAUTION | Cloud safe; Drive stays quit |
| 16 | `~/Library/Caches/kimi-desktop-updater` | **144 MiB** | Kimi updater | SAFE | |
| 17 | `~/Library/Application Support/Google/GoogleUpdater` | **53 MiB** | Google updater data | SAFE | |
| 18 | `~/Library/Caches/Google` + Claude Dawn/Graphite caches | **~40 MiB** | Small GPU/web caches | SAFE | |

**Tier A subtotal if all approved:** ~**~21–22 GiB** (11 + 4.0 + 0.97 + 1.9 + 0.55 + 0.51 + 0.50 + 0.37 + 0.35 + 0.33 + 0.32 + 0.32 + 0.29 + 0.26 + 0.19 + 0.14 + …).

Practical “safe first wave” without Notion/DriveFS/Claude-code caution: **#2 + #3 + #5–#10 + #12–#14 + #16–#18 ≈ ~8–9 GiB**, plus **#1 Claude VM 11 GiB** if approved → **~19–20 GiB**.

---

### Tier B — needs explicit pick (data / tools)

| # | Path | Size | What | Risk | Note |
|---|---|---:|---|---|---|
| B1 | `~/.ollama/models` | **7.4 GiB** | Local models | DATA | See model list below |
| B2 | `~/starnet` (= `~/StarNet`, same inode) | **6.1 GiB** | Active project (website 1.3G, frontend 1.3G, node_modules 899M, docs 530M, …) | DATA | **Not stale** — last tree activity Oct 11; only `node_modules` / build artifacts are candidates |
| B3 | `~/.local/lib/node_modules` | **3.9 GiB** | Global npm modules | CAUTION | Breaks CLIs that depend on them |
| B4 | `~/.local/share/cursor-agent` | **1.3 GiB** | cursor-agent share data | CAUTION | |
| B5 | `~/.local/share/claude` | **1.1 GiB** | Claude CLI/share data | CAUTION | Not the desktop app |
| B6 | `~/.local/node-v22.22.2-darwin-arm64` | **1.8 GiB** | Bundled Node 22 | CAUTION | Only if unused / replaced |
| B7 | `~/.local/share/goose` | **772 MiB** | Goose share | CAUTION | |
| B8 | `~/.local/share/uv` | **593 MiB** | uv cache/share | SAFE-ish | Regenerable package cache |
| B9 | `~/.local/bin` | **546 MiB** | Local binaries | CAUTION | Don’t wipe blindly |
| B10 | Chrome `Default/Extensions` + profiles | **~450 MiB+** | Extensions / Profile 1 (377M) / Profile 2 (110M) | DATA/CAUTION | Don’t wipe without yes |
| B11 | `~/Library/Application Support/Notion/notion.db` | **149 MiB** | Local Notion DB | CAUTION | Prefer leave |
| B12 | Downloads videos (mp4) | **~220 MiB** | User media | DATA | Only if backed up |
| B13 | `~/.miniconda3/envs` | **641 MiB** | Conda envs | DATA | Keep; only pkgs (#7) is SAFE |
| B14 | `~/Library/Application Support/Claude/claude-code` | **298 MiB** | Claude Code local | CAUTION | |
| B15 | Chrome SODA / language packs / component caches | **~500 MiB** | Speech/TTS/component_crx | SAFE | Optional |

#### Ollama models (`ollama list`)

| Name | Size | Modified | Suggestion |
|---|---:|---|---|
| `ornith:9b` | 5.6 GB | 7 weeks ago | Candidate remove if unused |
| `llama3.2:3b` | 2.0 GB | 7 weeks ago | Candidate remove if unused |
| `nomic-embed-text:latest` | 274 MB | 12 days ago | Keep if embeddings still used |

Removing both 7-week models frees **~7.6 GiB** (blob dedup may mean slightly less on disk; models dir is 7.4 GiB total).

#### starnet reclaim (if any)

Same folder via case-insensitive APFS (`starnet` ≡ `StarNet`, inode 349620471).  
Only consider: `node_modules` (**899 MiB**, regenerable with install) — **not** website/frontend/docs/src without explicit yes.

---

## Suggested approval menu

Reply with letters (combine OK):

- **A** — Delete Claude `vm_bundles/claudevm.bundle` + `claude-code-vm` (~11.3 GiB)  
- **B** — Delete Chrome `OptGuideOnDeviceModel` (~4.0 GiB)  
- **C** — Clear ShipIt / updater caches (Cursor, Sand, Notion, Kimi) (~1.7 GiB)  
- **D** — Clear conda `pkgs` (~501 MiB)  
- **E** — Remove unused Downloads app bundles + Copilot DMG (~1.5 GiB)  
- **F** — Clear Notion Partitions (~1.9 GiB) after quitting Notion  
- **G** — Clear DriveFS cache (~191 MiB)  
- **H** — Clear Chrome Service Worker cache (~513 MiB)  
- **I** — Prune ollama `ornith:9b` + `llama3.2:3b` (keep nomic-embed) (~7 GiB class)  
- **J** — Remove only `~/starnet/node_modules` (~899 MiB)  
- **K** — Clear `~/.local/share/uv` cache (~593 MiB)  
- **Z** — Stop here; keep the ~18 GiB headroom and decide later  

**Recommended default pack if he wants max safe reclaim without model/project risk:** **A + B + C + D + E + H** ≈ **~19 GiB**.

---

## Ops notes

- Disk was critical (~1.3 GiB) with Claude open; quitting + APFS purgeable release restored **~18–21 GiB**. Numbers bounce; report band not a single figure.
- Mini briefly **offline** mid-survey; reconnected as `Projects-Mac-mini-2.local` (same machine id). Survey completed after reconnect.
- Hourly cache routine cannot fix the structural bloat; this list is the fix path.
- Downloads has at least one credential-looking filename — do not publish Downloads; secrets not reproduced here.
- Nothing in this file contains keys, tokens, or IPs.

---

## Next step

Wait for letter approvals. **No deletes until then.**
