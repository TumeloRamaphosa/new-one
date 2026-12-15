# Shared Gitea + Hermes plan (draft only)
**Date:** Sat 14 Nov 2026, checks ~09:26–09:28 SAST  
**Status:** READ-ONLY discovery. Nothing installed, started, exposed or changed.  
**Rule:** New installs go **inside a VM**, never directly on the Macs. No public exposure. Keys stay out of chat. Every change needs Agent Chief Lord's own yes.

---

## 1. Reachability (ListMachines)

| Machine | Status |
|---|---|
| Robuska's house (MacBook) | **Online** |
| little babushka (Mac mini) | **Offline** at 09:26; still offline after one retry |
| Z Fold6 | Registered, **offline**. Not reached any other way |
| Razer / big babushka / Orgo / studx-dev as a registered machine | **Not in ListMachines** → unverified from this list |

## 2. Robuska's house — measured

- **Data free: 26 GiB** (98% used) — **under the 40 GB flag**. Load 29 / 26 / 27. Swap 21.7 of 22.5 GiB. Uptime 4 h 44 min.
- **OrbStack:** `orb` is installed. The Docker socket is missing, no OrbStack process is running, and `orb list` / `orb status` were killed (exit 137). **OrbStack is down.** That also means the OrbStack `studx-dev` VM could not be checked today.
- **Gitea (local, confirmed):** a **host-installed** process (not in a VM) has been running since boot: `~/.local/bin/gitea web --config ~/.config/gitea/app.ini`.
  - Version **1.27.1** (CLI and `/api/v1/version`).
  - HTTP **[ip]:3003**, loopback only. `GET /api/v1/version` → **200** in 1.7 s. App name in config: StudEx Fleet Git.
  - Nothing is listening on 3000, 3030 or 2222 (SSH port is set to 2222 in config, but no listener).
  - Data (paths only): config `~/.config/gitea/`, share `~/.local/share/gitea/` (**151 MiB**), plus `~/.gitea/` and `~/.local/bin/data/`. Small on disk, so this may not hold a large company repo set — repo list not queried (would need a token).
  - A credentials file exists in the config directory. **It was not opened.**
- **Hermes:** the wrapper `~/.local/bin/hermes` now points at a real binary (this was broken on 7 Nov). **CLI works: v0.23.0.** Port **8642 is not listening**; curl to it fails immediately. Gateway is down. Not started. OpenClaw still 2026.7.1-2.
- **Model House 4001** was not the focus of this pass.

## 3. little babushka

Unreachable today. Last seen 8–9 Nov: about **18 GiB free** (under 40 GB), Hermes **v0.22.7**, Ollama 0.40.15. Earlier notes (not re-verified today) mentioned Gitea as a container on the Mini. **Cannot confirm.**

## 4. Host candidates (shared Gitea)

Installs must live in a **VM**. Reachable only over **Robuska's mom's house**. Per-agent accounts or deploy keys. No Funnel, no public bind.

| Candidate | What we know today | Fit |
|---|---|---|
| **studex-dev-rome** (GCP, us-central1-a) | **RUNNING**, e2-standard-4. Already authed `gcloud` list only (no login, no SSH). Factory map (unverified today): Gitea on **:3030**, auth required; disk was full on 19 Oct, 62 GB free on 21 Oct. | **Best first check.** Already a VM, no new spend if this is the company forge. Needs a yes to inspect over the private network. |
| **New small VM in africa-south1** | None exists today for Gitea. Nearby running VMs: arcade-agents (e2-medium), <MODEL_HOUSE_HOST> (e2-standard-4), studex-nexus-hub (e2-medium). | **Best if rome's Gitea is the wrong forge or unhealthy.** Clean isolation, closer to South Africa. **New spend.** |
| **arcade-agents** (GCP, africa-south1-a) | **RUNNING**, e2-medium. Documented as Arcade agents, not a forge. | Poor default. Don't colocate the company forge here unless he explicitly says so. |
| **OrbStack VM on the Mini** (`studx-dev` or new) | Mini offline; last free space ~18 GiB. A 20–50 GB disk for Gitea does not fit comfortably. Mini is often away. | **Not recommended** until disk is freed and the Mini stays up. |
| **OrbStack `studx-dev` on the MacBook** | Herdr notes name `studx-dev` as an OrbStack machine. OrbStack is **down** today. MacBook has only 26 GiB free and high load. | **Not recommended** as the shared, always-on forge. Laptop + tight disk. |
| **Orgo desktop** | Not in ListMachines; no Orgo connector installed. Agent-reported desktop counts stay **unverified**. Orgo machines are short-lived. | **Not recommended** as the source of truth. |
| **Local MacBook Gitea (current)** | Works on loopback :3003, but it is **on the host**, not in a VM, and only this machine can see loopback. | Keep as-is for now. Do not grow it on the host. Migrate into a VM once he picks a host. |
| **gitea.com** | Local Cerebrus checkouts use a **gitea.com** remote for Cerebrus under the TumeloRamaphosa account path. Robusca's "org Cerebrus" and `tumelo/stud-bot` were **not verified** (no login). | Fine as a public-or-SaaS remote if he already uses it; it is not a private-mesh company forge. |

**Recommendation:**  
1) Get his yes to **inspect** the existing Gitea on **studex-dev-rome** (private network only). If it is healthy and is the company forge, use that, add per-agent accounts or deploy keys, keep it private-only, and plan backups.  
2) If it is missing, unhealthy, or the wrong forge, ask him to approve a **new dedicated africa-south1 VM** rather than putting Gitea on the Mini, on arcade-agents, on Orgo, or directly on a Mac.

### Rough size and cost (estimates)

Shared Gitea for agent pushes: **1–2 vCPU, 2–4 GB RAM, 20–50 GB disk**, plus scheduled snapshots.

| Option | Monthly (on-demand, estimate) |
|---|---|
| Reuse studex-dev-rome | **No new VM spend** (the e2-standard-4 is already running; confirm disk headroom before use) |
| New e2-standard-2 + 50 GB pd-balanced in africa-south1 | about **$63/mo** (Robusca's listed figure) |
| New e2-small + 20–50 GB pd-balanced in africa-south1 | **cheaper; treat as an estimate only** (exact figure not priced this morning) |
| Mini / MacBook OrbStack VM | no cloud invoice, but Mini ~18 GiB and MacBook 26 GiB free; RAM and disk contention; laptop/Mini uptime |

## 5. Hermes in the automation

- MacBook **CLI is healthy (v0.23.0)**. The **gateway on 8642 is down**. Do not start it until he says yes.
- Mini last had **v0.22.7**; unverified today (offline).
- New Hermes installs, if needed, belong **in a VM**, not another copy on the Mac host.
- Draft path: keep using the MacBook CLI; start the gateway only with his yes, bound to the private network or loopback, no public exposure. Optionally standardise on a Hermes in the same VM as Gitea later.

## 6. Hermes on the Z Fold6 (Termux + Ollama)

Phone is **offline**. No attempt was made to reach it.  
Draft, for after it is online and he says yes:

1. Join **Robuska's mom's house** from Termux (existing private-network method; no new public tunnel).
2. Install or start Hermes **inside Termux**, not on the Macs.
3. Point it at **local Ollama on the phone** first; use **Model House on 4001** over the private network only if local models are not enough (Model House 401 = reachable, not end-to-end healthy).
4. No keys in chat or in a phone UI. Tokens stay in machine environment settings.

## 7. Approval questions (Agent Chief Lord's yes, one at a time)

1. May we treat **studex-dev-rome's Gitea (:3030, historically)** as the shared company forge, and inspect it read-only over Robuska's mom's house (no public bind, no new users yet)?
2. If that is the wrong forge or is unhealthy, may we **create a new africa-south1 VM** for Gitea at **e2-small** or **e2-standard-2 + 20–50 GB**, knowing the e2-standard-2 + 50 GB on-demand estimate is about **$63/mo**?
3. Confirm the company forge is **not** the loopback MacBook copy, **not** arcade-agents, and **not** an Orgo desktop, unless you say otherwise.
4. After the host is chosen: may we add **per-agent accounts or deploy keys** (you create or approve each one; no keys in chat)?
5. May we schedule **backups / snapshots** of that Gitea data?
6. Agree that **future Gitea/Hermes installs go in a VM**, and the existing MacBook host Gitea is only migrated when you pick the target?
7. May we **start the MacBook Hermes gateway on 8642** (loopback or private-network only)? This is a service start, so it needs its own yes.
8. When the Z Fold6 is online: may we set up **Hermes in Termux**, join the private network, and point it at **local Ollama** (and Model House only if you also say yes)?
9. The MacBook is at **26 GiB free** and the Mini was last at **18 GiB**. May we come back with a cleanup list before any OrbStack VM is considered on those machines?
10. A **credentials file** sits in the MacBook Gitea config directory (unread today). Do you want a rotation / move plan (still no paste into chat)?
11. No Funnel and no public exposure — please confirm that stands.


---

## 8. Read-only check of studex-dev-rome Gitea — Sat 14 Nov ~09:44 SAST
Approval used: item 1 only ("give me a gitea to give them"). No SSH, login, accounts, keys, firewall or DNS changes, no new VM, MacBook Gitea and Hermes untouched.

### A. Up / health
- GCP instance **studex-dev-rome** is **RUNNING** (e2-standard-4, us-central1-a). Confirmed with a read-only describe.
- On **Robuska's mom's house**, Robuska's house is online. **studex-dev-rome is not a peer** (37 other peers listed; no name match for rome / studex-dev / studx-dev). Other Google Cloud machines appear under names such as gcp-arcade-agents and gcp-studex-nexus-hub; this one does not.
- Unauthenticated HTTP to ports **3030, 3000 and 3003** over the private network was **not run**, because there was no peer to call.
- **Verdict on health:** the VM is up; **Gitea health and version are unverified.** It cannot yet be offered as a shared forge over the private network.

### B. Exposure
- **External IP: yes.**
- Firewall (default network; the VM has **no tags**, so network-wide rules apply). Ingress from the whole internet (`[ip]/0`):
  - `default-allow-ssh` — TCP **22** — **open to the internet**
  - `default-allow-rdp` — TCP **3389**
  - `default-allow-icmp` — ICMP
- **Port 3030 is not opened** by those public rules (`port_3030_open_to_internet: no`).
- One unauthenticated GET from the box (not on the private network) to the external address on **:3030** `/api/v1/version`: **no answer** (failed after 8 s). The address was not printed. Temporary files used for that test were deleted.
- **Risk:** the VM is reachable on the public internet on **SSH (22)**, even though Gitea :3030 did not answer from outside. This is not "private-only".

### C. Repos / orgs
- Not listed. Unauthenticated explore/search needs a reachable Gitea, which we did not have over the private network, and :3030 did not answer publicly.
- Reminder: even after a successful check, **private repos would still be invisible** without a login (not requested and not done).

### D. Disk / backups
- One boot disk, **100 GB pd-balanced**, READY, auto-delete on VM delete.
- **No resource policy / snapshot schedule** attached.
- **No snapshots** found for this disk (project snapshot list also had none matching this disk).
- **Risk:** a disk loss would have no GCP snapshot to roll back to.

### Verdict
**Do not offer studex-dev-rome as the shared forge yet.** The VM is running in **us-central1** (United States, not Africa), it is **not on Robuska's mom's house**, Gitea itself is **unverified**, there are **no snapshots**, and **SSH is open to the internet**. Gitea port 3030 does not appear to be publicly answering, which is good, but that is not enough.

### Next approvals still needed (Agent Chief Lord's yes)
1. **Join studex-dev-rome to Robuska's mom's house** (a network change), then repeat the read-only Gitea health / repo check over the private network — or, if he prefers, a later yes to another approved inspect method. SSH is still not assumed.
2. **Close public SSH (and the unused public RDP rule)** for this VM, or lock them to the private network only. Firewall change; needs its own yes.
3. **Snapshot schedule / backups** for the 100 GB disk (and later for Gitea data).
4. After Gitea is confirmed healthy and private: **per-agent accounts or deploy keys** for the Buzz auto-meat group and for Hermes (he approves each; no keys in chat).
5. Items still unanswered: new africa-south1 VM if rome cannot be used; starting the Hermes gateway; Hermes on the Z Fold6; migrating the MacBook host Gitea.


---

## 9. Orgo preference and MacBook Gitea inventory — Sat 14 Nov ~11:15–11:19 SAST
Agent Chief Lord prefers Orgo for the shared private Gitea (data on a host, nightly Drive backups, VM as a private access point). Read-only only. Full write-up: `macbook-space-and-move-plan.md`.

### Orgo verdict
Six `orgo-*` peers were **online** on Robuska's mom's house (orgo-rwanda, orgo-neledi-cmo, orgo-solo-prenure, orgo-hermes, orgo-global-markets, orgo-super-agents-command). Two were **offline**: orgo-desktop (last seen 7 Aug 2026) and orgo-desktop-vm (24 Jul 2026). No Orgo machine is in ListMachines; no Orgo connector/plugin is installed. Live CPU/RAM/free disk were not read.

Public docs: a **Medium** (8 GB, 2 vCPU, 40 GB disk) fits the 2 GB RAM / 20–50 GB disk need. A Small (20 GB disk) is tight. I cannot name an existing machine as the host without a live free-disk check. Prefer a dedicated Medium, private-only, no public URL. Orgo daily backups (7 days) are not a substitute for the nightly Drive copy he asked for.

### Local Gitea repos
Repo root `~/.local/share/gitea/data/repositories`. Total share **151 MiB**. LFS 0, attachments 0. Largest: `tumelo/robusca-memory.git` 108M, `tumelo/studex-brain.git` 30M, `tumelo/studex-os.git` 3.6M. `tumelo/stud-bot.git` is present (152K). Full table is in the combined plan.

### Omarchy on this Mac
**No.** The MacBook is an M1 Max (arm64). Omarchy 4.0.4 is x86_64-only. Do not wipe this Mac for that ISO.
