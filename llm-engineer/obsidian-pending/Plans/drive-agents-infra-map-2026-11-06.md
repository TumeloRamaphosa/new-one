# Drive agents + infra map — 2026-11-06

Prepared by Claudiou (infra / agent-status lead). Read-only Drive + public GitHub. No installs, clones on user machines, merges, or outbound messages. No IPs or keys in this file. Times are Africa/Johannesburg (SAST) unless noted.

Sources opened this turn:
- Drive folder [Agent Bridge Inbox](https://drive.google.com/drive/folders/1gQjogftmVTEV8WoY2qwlnEjCKVcoy2ab) (user link)
- Cloud workspace root `187TEJPigLgWHGpfwvBzFG0SsefHKmxkj` and linked Infrastructure / Receipts / Hub docs
- Public repo https://github.com/morluto/rea (Agent Reach: GitHub REST + raw README)

---

## 1) morluto/rea — what it is

| Field | Finding |
| --- | --- |
| Name | **REA — Reverse Engineer Anything** (`rea-agents` npm, homepage https://rea.tools) |
| Purpose | One MCP + CLI so agents inspect binaries, JS/Electron apps, .NET, Android, websites, GPU code objects, model artifacts, captures — locally, with evidence |
| License | MIT (+ SECURITY.md / DISCLAIMER.md) |
| Language | Mostly TypeScript (~55M chars reported); also JS, HTML, Python, Java, C++ |
| Version | package.json `6.8.0` |
| Engines | Node `^22.23.4 \|\| ^24.22.1 \|\| >=26.12.1` |
| Activity | Created 2026-04-14; last push ~2026-11-06 12:21 SAST; commits same day (CI/desktop fixes). Very large tree (`src`, `bridge`, `native`, `docs`, `tests`, plugins for Claude/Codex) |
| Stars/forks | API reports huge star/fork counts; HTML scrape showed 0/0. Treat popularity metrics as **unverified / anomalous** |
| Key deps (sample) | `@electron/asar`, `playwright-core`, `ws`, `zod` (+ many analysis bridges; Frida verification tsconfig present) |
| Security notes | Dual-use RE toolkit. Bridges use per-session capability tokens; not a sandbox. Can run/observe targets, ADB, captures, Hopper/Ghidra/IDA. Disclaimer forbids DRM bypass, cheats, unauthorized access. Official install: `npx rea-agents setup` from morluto/rea / rea.tools / npm only |
| MSI / Windows angle | Docs call out Windows paths, PE imports/certs, Windows Ghidra loopback transport, GPU/CUDA-HIP code objects — relevant if MSI is used as a **Windows GPU analysis desk**, not as command-centre core |

### Fit recommendation (command centre / RAG / wiki)

- **Do not** make REA a core Notion tab, RAG corpus source, or default agent skill.
- **Optional specialist seat** under Dark Factory / Super Agents for *authorized* analysis of owned software or malware research — preferably on MSI or an isolated worker, never on little babushka with payment keys, never mixed into general wiki ingest.
- Install/clone/setup: **drafts only; needs Agent Chief Lord's yes.** Nothing installed this turn.

---

## 2) Drive folder map — Agent Bridge Inbox

Root: **Agent Bridge Inbox** (`1gQjogftmVTEV8WoY2qwlnEjCKVcoy2ab`)  
Owner: AgentStudex cyberpunk (`<REDACTED_EMAIL>`). Created 2026-10-25. Role: **handoff drop / agent bridge**, not a full client CRM tree.

| Path | Type | Last modified (UTC→note) | Counts / notes | Notion-tab candidate |
| --- | --- | --- | --- | --- |
| `Lift off/` | empty folder | 2026-11-03 | 0 children | Staging name only |
| `New content /` | media dump | 2026-11-02 | 16 JPEGs (~1 Nov) | Content inbox, not a client |
| `New New/` | media + video | 2026-11-05–06 | ~25 screenshots + 1 mp4 ("Video from Project 2571…", modified 2026-11-06 ~10:39 SAST) | Capture inbox (WhatsApp/Chrome/PDI screenshots) |
| `Reports/` | empty | 2026-10-25 | 0 | Placeholder |
| `Research /` | empty | 2026-11-03 | 0 | Placeholder |
| `Tasks/` | empty | 2026-10-25 | 0 | Placeholder |
| `cloud-first-agent-handoff.md` | policy | 2026-11-05 | Key doc (see §3) | Infra policy page |

**Client-project vs agent-work:** This folder is **agent/ops handoff**, not per-client project trees. Real company workspace is sibling root below.

### Linked company cloud home (from handoff)

Root: https://drive.google.com/drive/folders/187TEJPigLgWHGpfwvBzFG0SsefHKmxkj

| Subfolder | ID | Role |
| --- | --- | --- |
| Agent Receipts | `1ZF5Q_UMi_HQleJ3HbfiZ0qq1T-lXKHxV` | Ops receipts (MSI cleanup, handoff copy) |
| Archived Installers | `1FVdUEHCzR9RWirs_yLGQ0z-MenD_7oKe` | Offloaded installers from MSI |
| Communications | `1Fss5EYJeC_lxttyFrGX_UAMROlBGw0a2` | Comms (not deep-listed) |
| Infrastructure | `1yNPWn74a7g8rIKEsdyPCUbSsw0fQ2wA2` | Inventories + MSI audits |
| Obsidian Backups | `1Zxg8P2CNdyW03bZaF2alit6zeYf8f09s` | Vault snapshots |
| Projects | `1QxORR6cmGPZ5Wj4Zd9pwDmyqF6-lODEt` | Empty at list time — tabs still need assignment |
| Skills | `1PygCPPI3nzSDSMR1NBdlL0v1eq6ztTnP` | Portable skills docs |
| Travel and Accommodation | `1lwpdLwxWNvtKsEUm47LAoJoWxYj8lsZY` | Non-agent |
| `cloud-skills-and-rag.md` | file | RAG/skills policy |
| `studex-agent-workspace-2026-11-04.zip` | snapshot | ~95-doc portable copy |

Other hubs referenced (not Bridge Inbox children):  
`studex-central-command` (`1nvJXZi91kzm5lywFwHngGY-iFM1GIHcM`), company-desk (`1Gi-x9Z6J0f1YaZdvYLn5xUqgruEIKlT5`), Studex Hub 2026-11 (`1Ra9PZhLq7h3hpdfKmFxotcmc6pmdoWMP`).

---

## 3) MSI sync / connection notes (no addresses)

From `cloud-first-agent-handoff.md`, `command-center-inventory.md`, `msi-storage-audit.md`, `2026-11-05-msi-cleanup-report.md`, `bazzite-deep-dive.md`:

- **Policy:** Persistent agent work should run/save on assigned cloud/other-computer workspaces. **MSI is control + interactive/GPU desk** (and gaming), not the default persistent worker. Acknowledge machine/VM, workspace, Git remote, Drive folder before work; if no remote workspace, report blocked — do not silently park work on MSI.
- **OS:** Bazzite 43 (Kinoite deck image) on MSI; Intel Core Ultra 7 + Arc GPU; ~125 GiB free after approved Steam staging cleanup (was ~14 GiB).
- **Local Gitea on MSI:** Podman `gitea/gitea:latest`, data under home `gitea/data`, published only on **local loopback**. Docs warn: do **not** point cloud agents at loopback expecting MSI Gitea. Use an assigned reachable private-mesh endpoint + scoped credentials after approval. Drive folder named "Gitea" ≠ running server.
- **Company Git remotes** for studex-factory / huly / model-warehouse / skills historically pointed at loopback on MSI — not proof of remote copies.
- **Drive plugin** works for bounded uploads; shell Google/GitHub DNS often fails on MSI; plugin rejects files >100 MiB.
- **External 2 TB USB:** APFS company data partition unmounted in audit sessions; only empty EFI view — do not format; need host/Mac export before inventory.
- **Bridge Inbox** is a possible handoff drop; polling/ack not verified.

---

## 4) Agents (name · role · machine/env · status/last activity · key files)

Status is from Drive docs (stale dates noted). Live process proof often missing (restricted sessions).

### A. Coordinators / company owners (Blueprint + Master Index, 1 Nov 2026)

| Agent | Role | Machine / env | Status / last activity | Key files / configs |
| --- | --- | --- | --- | --- |
| **Robusca** | Chief of staff / coordinator / screener | MacBook ("Robuska's house"); MiniMax orbit | Active in Meat roster (Jun); Blueprint coordinator | Company OS Blueprint Doc; wiki process specs |
| **Claudiou** | GitHub / Vercel / Cloudflare; Black Cloud Ops repo; Dark Factory plan author | Cursor/box + cloud connectors | Active this session (infra lead) | Dark Factory Launch Plan Doc; Linux-Studex- skills PR |
| **Sentinel** | Head of Dark Factory / Super Agents | Mac mini ("little babushka") intended | Drive `sentinel.md` last **2026-10-23**: **blocked** low disk on dark-factory cache-clean; nightly GCS Mac mini backup failing | `sentinel.md`; registry claim in launch plan; Dark Factory Launch Plan |
| **Hermes** (runtime + agent) | CTO / control plane; AI readiness intake; software-engineer Hermes | MacBook + Mac mini + OrbStack `studx-dev` / `hermes-openclaw` | `hermes.md` last **2026-10-23** research done; MSI inventory shows large `.hermes/` state + `hermes-gateway.service` | `.hermes/config.yaml`, `state.db`, `gateway_state.json`, `auth.json` (metadata only in inventory); `HERMES-HANDOVER.md` |
| **AutoMEat** | StudEx Meat owner agent | Meat shop stack (Shopify etc.) | Owner in Blueprint; finance/token spend unknown | Master Index Meat rows; empty stub `Agents Roster/Auto Meat.md` |
| **DC Engineer** | Gitea repo admin (with Tumelo yes) | Gitea (MSI local historically; migrate) | Role defined; creates not proven remotely | Blueprint §repo_admin |
| **LLM ENGINEER** | Model routing | Model House / LiteLLM | Midday reports in prior chat | Model House ports (MacBook / mini) in architecture.md |
| **Naledi** | CMO / content | Gemini / Buzz | Listed Active (Meat roster Jun) | Empty stub `Naledi - CMO.md` |
| **Stud-Bot Product / Delivery** | Stud-Bot company owners | TBD | Price clash unresolved | Master Index Stud-Bot |
| **Gamer** | Arcade / Gaming World Cup | TBD | Named only | Blueprint table |
| **Coffee Buzz** | Coffee company | TBD | Named only | Blueprint table |

### B. Agent's Alliance list (central-command `agents-alliance.md`, 1 Nov)

OpenClaw on ClawX · Local Hermes + bots · Odysseus · Kimi Claw · Dark Factory OpenClaw · OpenClaw Smooth Operator · DenchClaw · CashClaw · Prime Agent · DeerFlow.  
Hourly-updates / memory / daily folders are **empty placeholders** (`.gitkeep` only).

### C. Charlie OS / Meat board (AGENT-ROSTER.md, dated 2026-06-17 — stale)

Charlie, Naledi, Amara, EDDIE, RALF, GIUM, Vera, Zane, Nova + finance/growth/ops/research subagents. Treat as historical Meat org chart until refreshed.

### D. Runtimes / infra agents on MSI (config inventory 4 Nov; process liveness unverified)

| Runtime | Role | Evidence on MSI | Key unit / config paths (metadata) |
| --- | --- | --- | --- |
| Hermes gateway | Agent gateway | ~8.1 GiB; state.db ~55 MB | `hermes-gateway.service`; `.hermes/*` |
| OpenClaw gateway | Agent runtime | ~1.1 GiB; openclaw.json | `openclaw-gateway.service`; `.openclaw/openclaw.json` |
| OpenHands | Coding agent | unit present | `openhands-agent.service` |
| ZeroClaw | Runtime | unit present | `zeroclaw.service` |
| Ollama | Local models | ~25 GiB | `homebrew.ollama.service` |
| Codex / Herdr helper | CLI + herdr state script | `.codex/*`, `herdr-agent-state.sh` | hooks, sqlite logs |
| Gitea | Local git | Podman + `gitea.service` | loopback-only; migrate before cloud workers |
| Huly | Collaboration stack | volumes ~1.5 GiB | `studex-huly.service` |
| StarNet, bridge, cashclaw, command-center, dashboard, agri-os, workflow-workbench, buzz-stack | Company apps | enabled units listed | matching `studex-*.service` |
| Timers | heartbeat, maintenance, openclaw check, cache cleanup, source backup, sandbox sweep | 9 enabled timers | skills-factory timer exists but not observed enabled |

### E. Factory fleet (Dark Factory Launch Plan, ~18 Oct; Mac mini often offline for shell)

| Piece | Role | Status then |
| --- | --- | --- |
| OpenRig on Mac mini | Rig daemon | Healthy; `p2571-desktop-rig` running (~7d); `kernel` rig stopped / attention_required |
| Herdr on MacBook | Fleet seats | Running v0.9.1; **0 agents**; SSH machine entries saved |
| MacBook OpenRig | Local | State dir present; `rig` CLI not on PATH |
| Paperclip | Central command UI | MacBook port 3100 (doc claim); Drive snapshot of configs only |

### F. Empty / stub roster cards

`Agents Roster/` files (Auto Meat, Fleet Command, Groot, Kimi Claw Desktop, Mac 1, Mac Mini ClawX, Naledi, Operator, Perplexity MacMini) are **0-byte stubs** — names only.

---

## 5) Infrastructure pieces (command centre)

| Piece | Where | Notes |
| --- | --- | --- |
| Private mesh ("Robuska's mom's house") | All machines | No addresses in docs; Charlie's Corner (public front) not installed yet per company-desk |
| Machines | MacBook, Mac mini, MSI, Lenovo, OrbStack `studx-dev`, Orgo, GCP, Razer GPU, Z Fold6 | MSI = Bazzite GPU/control; Macs = Hermes/OpenClaw/Paperclip |
| Model House | LiteLLM MacBook + mini | Ports documented in architecture; mini Model House previously down after disk crisis |
| Paperclip | MacBook | Boards + Alliance; snapshot in central-command/paperclip |
| Agent OS Mission Control | Local dashboard | Collector probes Ollama, LM Studio, Model House, OpenClaw, Hermes, OpenRig, herdr, disk; Macs self-probe then copy snapshots |
| Company Gitea | MSI historically | Loopback; cloud workers must not use it until reachable private endpoint + token rotation approved |
| Drive cloud home | `187TEJ…` | Deliverables/receipts/backups; not live DB; Git for code |
| RAG / wiki plan | `cloud-skills-and-rag.md` | Obsidian nav + Git skills; Graphify proposed not built; exclude secrets/raw transcripts |
| Notion hubs | Fleet Command Wiki, Central Hub, Agent Access Setup, AI Agent Ops | Linked from Master Index — live sync not verified this turn |

---

## 6) Suggested Notion project tabs (from this pass)

1. **Infra / MSI Control Desk** — Bridge Inbox + Infrastructure receipts + cloud-first policy; owner Claudiou; link MSI machine id when registered; Gitea migration status.  
2. **Dark Factory HQ** — Sentinel + OpenRig/Herdr; Launch Plan Doc; Mac mini workspace.  
3. **StudEx Meat** — AutoMEat; Shopify; separate Drive project folder still empty under Projects/.  
4. **Stud-Bot** — product/delivery; price reconciliation.  
5. **Black Cloud Ops** — Claudiou / DC Engineer / LLM ENGINEER.  
6. **Agent Bridge / Hand-offs** — this Inbox (media + handoff md).  
7. **Skills + RAG wiki** — Skills folder + Obsidian backups (coordinator-curated only).  

Projects/ folder was empty — assign per-client Drive folders before wiring ClickUp / AgentMail / Calendar.

---

## 7) Gaps Claudiou should track next

1. Live heartbeats for Hermes/OpenClaw/OpenRig/Herdr on each machine (Mission Control collector).  
2. Reachable Gitea for cloud agents (token rotate; leave MSI loopback behind).  
3. Fill empty Agents Roster stubs or delete them.  
4. Assign Projects/ subfolders per company.  
5. Encrypted private config backup (recipient still pending) — never raw `.env` into Drive.  
6. REA: wait for explicit yes before any MSI/Windows setup.

