# Combined plan: Orgo Gitea, studx-dev move, MacBook space, and backup — 14 Nov 2026
**Measured:** Sat 14 Nov ~11:15–11:19 SAST on Robuska's house.  
**Status:** READ-ONLY. Nothing was moved, deleted, installed, started (including OrbStack), flashed or backed up. Every later step needs Agent Chief Lord's own yes.  
**Also saved:** `gitea-hermes-plan.md` (appended), `studx-dev-move-plan.md`.

---

## Stop: Omarchy cannot go on this Mac

Robuska's house is an **Apple M1 Max (arm64)**, confirmed again at 11:15 SAST (`uname -m` and the CPU brand string). **Omarchy 4.0.4 is x86_64-only.** Installing that ISO over macOS on this Mac would not boot.

Do **not** wipe this Mac for Omarchy. The Omarchy ISO already on the Mac (`~/Projects/Studex-Infrastructure/Core/studex-os/iso/omarchy-4.0.4.iso`, ~3.29 GiB) can still be used later for the **x86 Razer**, and only after a verified backup and his "go flash". A Linux install on this Mac, if he still wants one later, would need a **supported Apple-silicon** path, which is a separate decision after the backup.

---

## 1. Orgo machines (shared private Gitea)

**ListMachines:** no Orgo computer is registered.  
**Connector:** SearchPlugins has no Orgo plugin; none is installed. Live CPU, RAM and free disk were **not** read (no SSH, no login, no connector).

**Peers on Robuska's mom's house** at 11:19 SAST (names, online state, OS). For machines that are online, the last-seen field is unset (usual while they are still connected).

| Peer | State | OS | Last seen |
|---|---|---|---|
| orgo-rwanda | online | linux | (connected now) |
| orgo-neledi-cmo | online | linux | (connected now) |
| orgo-solo-prenure | online | linux | (connected now) |
| orgo-hermes | online | linux | (connected now) |
| orgo-global-markets | online | linux | (connected now) |
| orgo-super-agents-command | online | linux | (connected now) |
| orgo-desktop | offline | linux | Fri 7 Aug 2026 08:58 SAST |
| orgo-desktop-vm | offline | linux | Fri 24 Jul 2026 11:30 SAST |

**Public Orgo docs** (orgo.ai pricing and docs, fetched today; not a login):

- Paid-plan computers are persistent and **not auto-suspended**; they stay up until someone stops or deletes them. A per-computer "Sleep when idle" setting also exists (Never, or 15 min–4 h).
- Published sizes: **Small** 4 GB / 0.5 vCPU / 20 GB disk; **Medium** 8 GB / 2 vCPU / 40 GB disk; **Large** 16 GB / 4 vCPU / 80 GB disk; **XL** 32 GB / 6 vCPU / 150 GB disk.
- Starter is $29/mo for one always-on Medium; a Medium add-on is $32/mo. Hourly Medium is $0.055/hr running.
- Disk persists across stop/start. Docs also describe **clones**, **snapshots/templates**, and **daily backups of running Linux/Windows computers, kept 7 days**. That is **not** the same as a nightly copy to his Google Drive (that would be a separate setup, and needs his yes).
- Hosting can publish public URLs. A shared Gitea must stay **private-only** over Robuska's mom's house, with no public URL, unless he says otherwise.

**Notes (unverified today, not live):**

- 11 Nov dark-factory note: Orgo "Neledi - CMO" had **4 GB RAM, 1 CPU, 12 GB disk free** — tight for a 20–50 GB Gitea.
- 8 Oct deployment plan: Global Markets Orgo desktop **2 CPU / 16 GB / 30 GB**, described as always-on. 30 GB is tight if the machine is already in use.
- Older internal prices (Small $14, Medium 1 vCPU $25) are **out of date** versus today's public Medium (2 vCPU, 40 GB, $32 add-on / $29 Starter).

**Verdict:** **Can't verify a named machine without a live disk and RAM check** (needs his yes to inspect over the private network, or an Orgo connector). From public sizes, a **dedicated Medium (8 GB, 40 GB disk)** fits the "about 2 GB RAM and 20–50 GB disk" need. A Small (20 GB disk) is at the floor and is a poor fit. I would **not** drop Gitea onto orgo-hermes, orgo-global-markets or orgo-neledi-cmo until their free disk is measured. Prefer a **new or cleared Medium**, private-only, with nightly Drive backups as a separate yes, plus Orgo's own 7-day daily backups as extra, not the only copy.

---

## 2. MacBook Gitea inventory (local, port 3003)

Still the host-installed 1.27.1 service, loopback only, **151 MiB** under `~/.local/share/gitea`. Repo root from path keys in app.ini (secrets not read): `~/.local/share/gitea/data/repositories`. LFS **0 B**. Attachments **0 B**. Credentials file in `~/.config/gitea/` was **not opened**.

Owners: `studex-agents` (8 small agent repos) and `tumelo` / one `tumeloramaphosa` copy.

| Repo | Size |
|---|---:|
| tumelo/robusca-memory.git | **108M** |
| tumelo/studex-brain.git | **30M** |
| tumelo/studex-os.git | 3.6M |
| tumelo/superagents-site.git | 668K |
| tumeloramaphosa/studx-os.git | 668K |
| tumelo/studex-sovereign-trade-platform.git | 464K |
| tumelo/agentic-lab-v3.git | 340K |
| tumelo/studx-os.git | 236K |
| tumelo/showtime.git | 272K |
| tumelo/studex-agent-ecosystem.git | 168K |
| tumelo/studex-agents-nest.git | 188K |
| tumelo/data-room.git | 192K |
| tumelo/agent-bridge.git, studex-code.git, studex-coffee.git, studex-research-lab.git, stud-bot.git, studex-super-agents.git, studex-rwanda.git, studex-coffee-kb.git, bohale.git | 108–152K each |
| studex-agents/{robusca,sentinel,claudio,codex,katjana,adam-smasher,base44-scribe-elara,robo-noah}.git | 144–148K each |

**Total of those repo dirs is about the 151 MiB share.** `tumelo/stud-bot.git` is present (152K) on this local Gitea. This copy is small enough to move after his yes, but it is **on the Mac host**, not in a VM, and is not the shared forge until a private Orgo (or other VM) host is chosen.

---

## 3. studx-dev / OrbStack (do not start)

OrbStack is **still down**. Starting it needs his **explicit yes**. The Mac now has only **21 GiB free**, which may make a start harder (the data image is already 39 GiB on disk; start may still want extra headroom).

| Path | Size | Notes |
|---|---:|---|
| `~/Library/Group Containers/HUAQ24HBR6.dev.orbstack` | **39 GiB** | Main OrbStack data image |
| `~/.orbstack` | 11 MiB | Config, ssh, vmconfig, vmstate. Last mtime 23 Oct 2026 |
| `~/Library/Application Support/OrbStack` | missing | |

SSH config has a host alias **`studex-dev`** (and `hermes-vm`). Config files exist; mount lists were not fully parsed. **OrbStack VMs usually see the Mac home**, so projects may already live on the Mac (`~/Projects` is 25 GiB) rather than only inside the VM disk. **What's inside studx-dev (running services, in-VM sizes) cannot be listed until OrbStack is started with his yes.**

Draft destinations (after a start-and-inventory, not before):

| Item | Size | Current place | Proposed target | Sensitivity |
|---|---:|---|---|---|
| OrbStack VM disk | 39 GiB | Group Containers | Don't copy blindly. After a consented start: export or recreate services on a dedicated Orgo Medium; leave the image as a local backup until restore-tested | Contains whatever was in the VM, including possible keys — treat as sensitive until inventoried |
| Mac projects visible via share | 25 GiB `~/Projects` | On the Mac (likely also mounted in the VM) | Gitea (code) or Orgo/little babushka for running work; Drive only for non-sensitive docs | Review per folder; client/compliance **STAY OFF CLOUD and OFF MiniMax/Kimi** |
| studx-dev services (Gitea/Hermes/etc. if any) | unknown until start | Inside VM | Recreate on the chosen Orgo VM, private-only | Keys stay out of chat |

**Can't know until OrbStack starts:** VM OS/state, running containers/services, in-VM disk use, exact share/mount list, and whether a second Gitea lives inside the VM.

---

## 4. Agent runtimes and space on Robuska's house

**Volume now:** Data **855 GiB used, 21 GiB free** of 926 GiB (98%; **under the 40 GB flag**, tighter than 26 GiB this morning). Load 17.7 / 20.2 / 33.2. Swap 24.0 of 25.6 GiB used. Uptime 6 h 32 min.

| Item | Size | In use? | Proposed home |
|---|---:|---|---|
| OpenClaw `~/.openclaw` | **24 GiB** | **Yes** — gateway process running | Stay on the Mac for now; later a private Orgo or little babushka runtime, after a backup. Don't delete. |
| LM Studio `~/.lmstudio` | **18 GiB** | Data touched 04:54 SAST today; app not confirmed in the process sample | External / MacBook-Models (models). Lost if macOS is removed. |
| Ollama `~/.ollama` (models dir same 16 GiB) | **16 GiB** | **Yes** — `ollama serve` running. `ollama list`: llama3.2:3b (2.0 GB, 5 days), qwen3-vl:8b-8k and qwen3-vl:8b (6.2 GB each, 2 weeks), qwen2.5:14b (9.0 GB, 3 weeks), glm-5.3-flash:cloud (no local size) | Models: external drive or little babushka. Keep if still used. |
| OrbStack data | **39 GiB** | Down | See section 3. Don't start without yes. |
| Hermes `~/.hermes` (install 1.0 GiB inside) | **2.4 GiB** | CLI v0.23.0; a gateway supervisor process is running (port 8642 was down earlier; not restarted) | Orgo or stay on Mac. Don't touch until he says. |
| Paperclip `~/.paperclip` | 605 MiB | mtime 28 Oct — probably idle | Drive backup or little babushka; review before any delete. |
| `~/.buzz` | 549 MiB | mtime 09:15 today | Stay; review with Buzz team before any move. |
| Library/Caches | **12 GiB** | Active (mtime now). Top: Google 2.2G, github-copilot-sdk 1.6G, Codex 1.2G, Kimi ShipIt 1.0G, Cursor/ToDesktop ShipIt 880M, plus qoder, **openmausbot-updater** 616M, Playwright, dotslash, kimi updater, sand ShipIt, Gemini, Notion, ollama 219M | **Dry-run delete candidates** only after he reviews (especially ShipIt/updater leftovers). Not moved to Orgo. |
| Library/Logs | 636 MiB | Codex 383M, OpenClaw 207M | Trim/review; not a move target. |
| `~/.openclaw.update-captures` | 2.1 GiB | — | Drive or dry-run delete after review. |
| `~/.hermes-backup` | 8 KiB | scripts only | Keep. |
| Other large home tops | Documents **51G**, Projects **25G**, Archive **18G**, Music 16G, Pictures 15G, `models-retained-…` 11G, `.minimax` 6.5G, `.nvm` 5.5G, graphify-out 5.2G, starnet 5.2G, Desktop 4.1G, `.kimi_openclaw` 3.6G, `.claude` 3.2G | Mix of user data and tools | Documents/Pictures/Music: Drive or external **after** a sensitivity pass. `.minimax` / `.kimi_openclaw`: **do not put compliance or keys in those clouds**; keep data policy. `models-retained-*`: external drive. |

**Largest `node_modules` / venv** (bounded walk; some trees may be incomplete):  
`~/.openclaw/workspace/.venv` 1.5G; `~/QwenPaw/.venv` 1.3G; `~/.local/lib/node_modules` 1.2G; `deer-flow/backend/.venv` 920M; `Projects/Studex-Infrastructure/Core/studex-wave/venv` 899M; `dograh/venv` 841M; `~/.local/studex-discord-gw/node_modules` 728M; `~/.claude/skills/gstack/node_modules` 704M; `~/.nvidia-claude/venv` 576M; Archive/studex-memory-rag `.venv` 450M; studex-langgraph-hub `.venv` 447M; `global-markets-platform/node_modules` 431M; hermes-agent `node_modules` 379M. Regenerable with install; **dry-run delete only after he confirms the project is unused**.

**Backup-named folders (depth ≤3, selected):** `Projects/Archive/studex-backups` **8.0G**; `agent-ops/backups` 1.3G; `~/Backups` 324M; `.cc-switch/backups` 110M; `.openclaw/backups` 98M; `gitea-backup-2026-11-06` 2.3M; plus many small `*.bak` config copies (Gitea, Hermes, LiteLLM, rclone, OpenClaw). Treat config backups as **sensitive**. `.env.bak-blotato-20261009` — **STAY PUT**, name only, not opened.

**MacBook-Models:** df only (contents not listed, nothing written): **953 GiB** volume, **61 GiB used, 892 GiB free**.

---

## 5. Verified full backup — sizing

| Measure | Size |
|---|---|
| Data volume used (df) | **855 GiB** |
| Data volume free | **21 GiB** |
| Home children measured, **excluding Library** (Library `du` timed out) | **~297 GiB** |
| Library/Caches (would skip in a "no caches" backup) | **12 GiB** |
| Rest of Library (Application Support, iCloud, Drive, etc.) | **Not fully measured** (du timed out). It is part of the 855 GiB used. |
| MacBook-Models free | **892 GiB** |

**Does a full backup fit next to the existing 61 GiB already on that drive?**  
A copy of the **whole 855 GiB used** would leave about **37 GiB** spare on 892 GiB free. That **can fit in raw numbers**, but the margin is tight once you allow for copy overhead, open files and a restore-test copy. I would not call it a comfortable verified-full-backup. A backup that skips caches and other agreed excludes would fit more easily, but the true "home minus caches" figure is **at least ~297 GiB plus the unmeasured rest of Library**.

No backup was started. Writing to MacBook-Models or Drive needs his yes. After a backup: **restore-test a sample** before any wipe or USB flash.

---

## 6. What is lost if macOS is removed

These live on this Mac and would be gone unless moved or backed up and restore-tested first:

- The **Grok machine link** (this computer's registered desktop connection).
- **LM Studio** and `~/.lmstudio` (~18 GiB).
- **OrbStack** and **studx-dev** (39 GiB image; VM currently down).
- **Cloudflare tunnels** on this Mac: `hermes-dashboard` and other local tunnel configs (command-centre, agents, pipeline). A "maus" hostname was **not** found in Cloudflare config filenames or a name search of the yml files; an `openmausbot-updater` cache exists. Tunnels were not changed.
- The **local Gitea on 3003** (151 MiB, host-installed).
- **Ollama on the Mac** (16 GiB models; server running).
- **iCloud and Keychain** items (and anything only in the Apple login keychain).
- Also at risk: OpenClaw and Hermes local state, Model House, Homebrew, and any Apple-silicon-only apps.

---

## 7. Suggested order (all gated on his yes)

1. **Do not wipe this Mac for Omarchy.** (Blocker above.)
2. If he still wants a shared Gitea for the Buzz group: approve a **live inspect** of one Orgo machine or a **new dedicated Medium**, private-only, then accounts/keys one at a time. Nightly Drive backup is a separate yes. No public Gitea URL.
3. Move or recreate **Gitea, Hermes and agent runtimes** off the Mac only after that host is ready.
4. **Full backup** to MacBook-Models (and documents to Drive if he agrees), then **restore-test a sample**.
5. Only then consider a USB from the Omarchy ISO — **for the x86 Razer**, not this Mac.
6. Starting OrbStack, closing public SSH on studex-dev-rome, new VMs, and any delete of caches or venvs each need their own yes.

**STAY PUT / STAY OFF CLOUD and OFF MiniMax/Kimi** (names only; contents not opened): the Gitea credentials file and app.ini backups; `~/.ssh`; `~/.cloudflared` certs and tunnel json; `.env.bak-blotato-20261009`; `rclone.conf.bak`; iCloud/Keychain; any client, POPIA, KYC or contract folders found in a later pass; keys in chat still forbidden.
