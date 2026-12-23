# little babushka: B+C+D+E cleanup checklist (Sat 7 Nov 2026, measured ~09:05 SAST)
Status: DRAFT. No command has been run. Every line needs Agent Chief Lord's own yes, item by item.
Free space on Data at measurement: about 19 GiB (it was about 24 GiB on 6 Nov, so it moves). Swap 11.0 of 12 GiB used.

## Recovery estimate (an estimate, not a promise)
- If every item below is approved: about 4.0 + 0.5 + 1.5 = **about 6 GiB**. APFS snapshots and purgeable space may make the real gain smaller or slower to show.
- That would bring free space to about 25 GiB. **These measurements do not support the ≥22 GiB reclaim target.** Reaching it would need other letters (for example I, Ollama models at 7.4 GiB) or Claude regrowth checks.

## B: Chrome on-device model
| Field | Detail |
|---|---|
| Path | `~/Library/Application Support/Google/Chrome/OptGuideOnDeviceModel` |
| Size | 4.0 GiB |
| Depends on it | Chrome's on-device AI and optimization features. Chrome was **running** at 09:05. |
| Risk | Low to moderate. Chrome may download it again, so the space can come back. |
| Command (text only) | Quit Chrome by hand, then: `rm -rf "$HOME/Library/Application Support/Google/Chrome/OptGuideOnDeviceModel"` |
| Check afterwards | Path is gone or small, `df -h /System/Volumes/Data`, Chrome opens normally. Check again in 24 hours to see whether it re-downloaded. |

## C: Updater leftovers (revised)
| Item | Now | Decision |
|---|---|---|
| `~/Library/Caches/com.anysphere.sand.ShipIt` | **Already gone** | Nothing to do |
| `~/Library/Application Support/Google/GoogleUpdater` (54 MiB) | Present | **Removed from C.** This is installed Google update software, not a cache. Deleting it could stop Chrome and Drive from updating. Leave it, unless he asks for it on its own after reading this. |

C as of today recovers **about 0 GiB**. I recommend dropping it.

## D: Conda package cache only
| Field | Detail |
|---|---|
| Target | `~/.miniconda3/pkgs` (501 MiB). **Not** `~/.miniconda3/envs` (732 MiB, holds the `interpreter` environment, which stays). |
| Risk | Low to moderate. Environments can hard-link into `pkgs`, so the real gain may be less than 501 MiB. Future installs will re-download packages. |
| Command (text only, narrow) | `"$HOME/.miniconda3/bin/conda" clean --tarballs --index-cache -y`. Remove `--packages` unless he approves it separately. **Do not use `conda clean -a`.** |
| Check afterwards | `du -sh ~/.miniconda3/pkgs ~/.miniconda3/envs`, and `conda run -n interpreter python -V` still works. |

## E: Downloads, exact files only (he reviews each one; no folder wipe)
| # | Exact file | Size | Also in /Applications? | Risk |
|---|---|---:|---|---|
| E1 | `~/Downloads/Goose.app` | 545 MiB | Yes, `/Applications/Goose.app` | Low, likely a duplicate (version not compared) |
| E2 | `~/Downloads/Grok Bot.app` | 316 MiB | Yes, `/Applications/Grok Bot.app` | Low, likely a duplicate (version not compared) |
| E3 | `~/Downloads/Agent Orchestrator 2.app` | 258 MiB | Yes, `/Applications/Agent Orchestrator 2.app` | Low, likely a duplicate |
| E4 | `~/Downloads/GitHub-Copilot-darwin-arm64.dmg` | 371 MiB | Installer image | Low if Copilot is installed or no longer wanted |

- Command (text only), one line per item he approves, for example: `mv "$HOME/Downloads/Goose.app" ~/.Trash/`. Moving to the Trash lets him undo it before he empties the Trash. Never run `rm -rf ~/Downloads`.
- Check afterwards: the apps in /Applications still open, and `df -h` once the Trash is emptied.

## Before any approved run
1. Note free space with `df -h /System/Volumes/Data`.
2. Quit the apps involved by hand. No forced kills.
3. Run only the approved lines.
4. Run `df -h` again and report the change.

Do not touch OrbStack, `~/.hermes`, `~/.openclaw`, the model drives, or secrets.
