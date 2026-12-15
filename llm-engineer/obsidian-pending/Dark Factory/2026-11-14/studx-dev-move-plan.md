# studx-dev / OrbStack move plan — 14 Nov 2026 (read-only draft)
See also the combined plan: `macbook-space-and-move-plan.md`.

**OrbStack was not started.** Starting it needs Agent Chief Lord's explicit yes. Robuska's house had **21 GiB free** at 11:15 SAST, which may hurt a start.

## On-disk size
| Path | Size |
|---|---:|
| `~/Library/Group Containers/HUAQ24HBR6.dev.orbstack` | **39 GiB** |
| `~/.orbstack` | 11 MiB (config/ssh/vmconfig; mtime 23 Oct 2026) |
| `~/Library/Application Support/OrbStack` | missing |

## Notes and config (names only)
- SSH config host alias: `studex-dev` (also `hermes-vm`).
- Herdr / dark-factory notes previously listed `studx-dev` as an OrbStack machine.
- `~/.orbstack` holds `config/docker.json`, `vmconfig.json`, `vmstate.json`. Mount details were not fully read.

## Shared folders
OrbStack VMs usually see the Mac home. `~/Projects` is **25 GiB** on the Mac and may already be the real project store. This is unconfirmed until OrbStack starts.

## Draft move table
| Item | Size | Current place | Proposed target | Sensitivity |
|---|---:|---|---|---|
| VM disk image | 39 GiB | OrbStack Group Container | Keep as local backup until a consented start + inventory; then recreate services on a dedicated Orgo Medium | Treat as sensitive until inventoried |
| Projects via possible home share | 25 GiB `~/Projects` | Mac disk | Gitea for code; Orgo or little babushka for running work; Drive only for non-sensitive docs | Client/compliance **STAY OFF CLOUD and OFF MiniMax/Kimi** |
| In-VM services | unknown | Inside studx-dev | Recreate on the chosen private Orgo VM | Keys never in chat |

## Unknown until OrbStack starts
Running services, in-VM usage, exact mounts, and whether another Gitea lives in the VM.
