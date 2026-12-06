# Studex GCP VM cost review

**Date:** Sunday, 6 December 2026, Africa/Johannesburg (SAST, UTC+2)  
**Project:** <GCP_PROJECT_ID>  
**Author:** LLM ENGINEER (read-only review)  
**Scope:** Inventory, 7-day CPU, list-price estimates, and a stop/keep recommendation. **Nothing was stopped, deleted, resized or changed.**

All money figures are **list-price estimates in USD**, not the invoice. The signed-in account can see that billing is enabled, but BigQuery billing export is not set up, so actual spend was not available. Sentinel’s 5 Dec 2026 estimate of about **$474/month** is confirmed.

**Label key:** [V] verified from the GCP API or an official Cloud Billing SKU this morning. [M] measured on the VM or from Cloud Monitoring. [E] estimate or assumption.

---

## Why the bill is about $474

The 11 VMs are all on-demand E2 CPUs (no GPUs, no committed-use or spot discount). Seven are running and four have been stopped since 9 October 2026. Stopped VMs no longer pay for compute, but their boot disks still bill, and every running VM has an in-use external IPv4.

The cost is concentrated in three large machines:

| Share of the $474 list estimate [E] | VMs |
|---|---|
| About $228 (48%) | **<MODEL_HOUSE_HOST>** + **studex-coffee** (Johannesburg, must-keep / live site) |
| About $217 (46%) | **studex-dev-rome** + **studex-factory** (Iowa, both have full disks and are not practically usable) |
| About $29 (6%) | The other five running VMs, plus $5.20 of disks on the four already-stopped VMs |

Pricing method [V]: official Compute Engine SKUs, 730-hour month. E2 is billed as cores + RAM: an e2-standard-4 is $0.1340/h in us-central1 and $0.1474/h in africa-south1. Standard persistent disk is $0.04/GB-month in us-central1 and $0.05232 in Johannesburg; balanced disk is $0.10 and $0.109788 respectively. In-use external IPv4 is $0.005/h ($3.65/month) per address. Network egress, and any future snapshots, are not included.

The invoice may come in a little under $474 because of documented free tiers [V, E]: an e2-micro in us-central1 (studex-agent) is in the Always Free set (~$6.11 compute plus the first 30 GB of standard disk in that region, which covers this VM’s 30 GB disk); and the first 744 hours a month of in-use external IPv4 are $0, which waives about $3.65 for one of the seven addresses. That would put a realistic list total around **$463**. The Johannesburg standard-disk SKU also shows a first-30 GB $0 tier; if that applies, arcade-agents and studex-nexus-hub’s disks (~$1.57) would drop out too. Confirm on the bill. No other billable compute was found (no snapshots, load balancers, Cloud NAT, reservations or instance groups). The Cloud SQL and GKE APIs are not enabled; they were not turned on.

---

## Fleet table

CPU is instance/cpu/utilization from Cloud Monitoring, 29 Nov 08:49 to 6 Dec 08:49 SAST [M]. Shared-core types (e2-micro, e2-medium) can burst above 100%. “Ext. IP” is whether the VM has an access config; addresses themselves are not listed. Only **studex-coffee** holds a reserved (static) external address; the others use ephemeral addresses that disappear when the VM is stopped and therefore stop billing.

| VM | Zone | Type (vCPU / RAM) | Disk | Ext. IP | Status | 7d avg CPU | 7d peak CPU | Compute | Disk | IPv4 | Est. total/mo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| <MODEL_HOUSE_HOST> | africa-south1-a | e2-standard-4 (4 / 16 GB) | 50 GB pd-balanced | ephemeral, in use | **running** | 1.94% | 63.39% | $107.62 | $5.49 | $3.65 | **$116.76** |
| studex-dev-rome | us-central1-a | e2-standard-4 (4 / 16 GB) | 100 GB pd-balanced | ephemeral, in use | **running** | 8.11% | 12.74% | $97.84 | $10.00 | $3.65 | **$111.49** |
| studex-factory | us-central1-a | e2-standard-4 (4 / 16 GB) | 100 GB pd-standard | ephemeral, in use | **running** | 6.02% | 22.43% | $97.84 | $4.00 | $3.65 | **$105.49** |
| studex-coffee | africa-south1-a | e2-standard-2 (2 / 8 GB) | 35 GB pd-balanced | **reserved**, in use | **running** | 0.95% | 3.91% | $53.81 | $3.84 | $3.65 | **$61.30** |
| studex-nexus-hub | africa-south1-a | e2-medium (1–2 shared / 4 GB) | 20 GB pd-standard | ephemeral, in use | **running** | 4.30% | 89.15% | $26.91 | $1.05 | $3.65 | **$31.60** |
| arcade-agents | africa-south1-a | e2-medium (1–2 shared / 4 GB) | 10 GB pd-standard | ephemeral, in use | **running** | 2.74% | 65.71% | $26.91 | $0.52 | $3.65 | **$31.08** |
| studex-agent | us-central1-a | e2-micro (0.25–2 shared / 1 GB) | 30 GB pd-standard | ephemeral, in use | **running** | 14.69% | 195.02% (burst) | $6.11 | $1.20 | $3.65 | **$10.96** |
| studex-command | us-central1-a | e2-standard-2 (2 / 8 GB) | 100 GB pd-standard | ephemeral, released | stopped since 9 Oct | no data | no data | $0.00 | $4.00 | $0.00 | **$4.00** |
| dark-factory | us-central1-a | e2-medium (1–2 shared / 4 GB) | 10 GB pd-standard | ephemeral, released | stopped since 9 Oct | no data | no data | $0.00 | $0.40 | $0.00 | **$0.40** |
| global-markets-rwanda | us-central1-a | e2-medium (1–2 shared / 4 GB) | 10 GB pd-standard | ephemeral, released | stopped since 9 Oct | no data | no data | $0.00 | $0.40 | $0.00 | **$0.40** |
| studex-tattoo | us-central1-a | e2-medium (1–2 shared / 4 GB) | 10 GB pd-standard | ephemeral, released | stopped since 9 Oct | no data | no data | $0.00 | $0.40 | $0.00 | **$0.40** |
| **Fleet** | | | **475 GB** | 7 in-use, 1 reserved | 7 running, 4 stopped | | | **$417.04** | **$31.30** | **$25.55** | **$473.89** |

---

## What is on each VM, and last login

SSH was over IAP only, and only on VMs that accepted the box key. **studex-factory** and **studex-dev-rome** refused the key (publickey). Their serial consoles were read instead. wtmp on several Ubuntu images recorded only the boot, so “no login in wtmp” does not prove the machine is unused — the services below can run without an interactive login.

### <MODEL_HOUSE_HOST> — keep (required)

Up since 12 Oct 2026, 00:27 SAST (55 days). Disk 41 GB of 48 GB used, 7.1 GB free (86%). RAM about 4.7 GB of 15 GB. Load low at the sample (0.28).

Running [M]: LiteLLM **Model House** and its Postgres (up 27 hours); **Rakazo** v0.20.0 (web, API, worker, supervisor, Postgres, up 28 hours, local only); **Ollama**, **Hermes** and the darkdesk room (up 10 days); **Spynel**; **<MODEL_HOUSE_HOST>.service** and **studex-command-pilot.service**; a the private HTTPS gateway/Traefik pilot (up 2 weeks); VNC; private mesh (Robuska’s mom’s house).

Last recorded interactive login [M]: tumeloramaphosa still has a session on display :2 from **19 Nov 2026, 11:17 SAST**. Additional box and tumeloramaphosa SSH sessions were visible and idle for about two days (around 4 Dec). Must stay running.

### studex-coffee — keep (live storefront)

Up since 25 Nov 2026, 15:46 SAST (10 days; a 10-minute reboot the same afternoon). Disk 14 GB of 35 GB (41%). RAM about 1.0 GB of 7.8 GB. Load 0.00. CPU almost idle all week, which is expected for a quiet site, not proof it is unused.

Running [M]: `hermes-agent` v0.23.4, a storefront container, and Caddy on ports 80 and 443, all up 10 days. OS Login is on, and this is the only VM with a reserved external address (name: studex-coffee-web). No interactive login is recorded in wtmp since boot. Stopping it would take the coffee site down.

### studex-nexus-hub — keep (n8n)

Up since 5 Sep 2026, 00:23 SAST (92 days). Disk 15 GB of 19 GB (79%). RAM about 1.5 GB of 3.8 GB.

Running [M]: **n8n** (container up 3 months), VNC, noVNC, ttyd, private mesh. 7-day CPU peaked at 89%, so automations are actually firing. No interactive login in wtmp since boot.

### arcade-agents — needs a decision

Up since 24 Sep 2026, 07:08 SAST (73 days). Disk 7.7 GB of 9.6 GB (81%, tight). RAM only 399 MB of 3.8 GB in use.

Running [M]: the **arcade** Docker app (up 2 months) on port 3000, VNC, ttyd, private mesh. No interactive login in wtmp since boot. Average CPU is low (2.7%) but the 7-day peak was 66%, so something did use it this week. Ask Gamer / Agent Chief Lord whether Arcade still needs this VM.

### studex-agent — keep (cheap nest)

Up since 11 Sep 2026, 01:26 SAST (86 days). Disk 9.1 GB of 29 GB (32%). RAM 366 MB of 958 MB. Labelled `tier=always-free`, `purpose=agent-nest`.

Running [M]: no Docker containers. Docker engine, VNC, ttyd and private mesh are up. This is the busiest VM by CPU share (15% average, 195% burst on a shared-core micro). No interactive login in wtmp since boot. List cost $10.96, and Always Free may wipe the compute and the 30 GB disk, leaving at most the IPv4 (and even that may be the one free address). Not worth stopping for the money.

### studex-factory — safe to stop

Last started 4 Nov 2026, 22:43 SAST, after a previous stop on 15 Oct 2026, 03:40 SAST. SSH as box was refused (publickey), even though instance metadata lists both AgentLord and box keys — consistent with a full disk preventing the guest agent from installing keys.

Serial console [M]: at boot, Docker started and at least one container came up; **nexus-novnc** crash-looped (binary missing). About 12 hours later, around **5 Nov 2026, 11:07 SAST**, journald logged **“No space left on device.”** That matches the earlier report that the disk has been full since 5 Nov. CPU is still 6% average / 22% peak, likely leftover or failing processes, but nobody has been able to use the machine for a month.

Stopping saves **$101.49/month** (compute + ephemeral IP). The 100 GB disk would still cost **$4.00/month** until it is snapshotted and deleted.

### studex-dev-rome — needs a decision (strong candidate to stop)

Running without a stop since 15 Oct 2026, 03:35 SAST (52 days). Labelled `application=rome`, `purpose=development`. SSH as box was refused (publickey). Instance metadata has only an **AgentLord** SSH key — the box key was never on this VM, so this failure is expected and is not by itself a reason to stop it.

Serial console this morning [M]: Docker is running, and from 08:51 SAST on 6 Dec 2026 it is repeatedly failing to write a container log with **“no space left on device.”** CPU is a flat 8% average / 13% peak, which looks like a workload still looping, not an idle machine. We could not see which app that container is.

If he does not need the Rome dev environment right now: snapshot, then stop, and save **$101.49/month**. The 100 GB balanced disk would still cost **$10.00/month** until deleted. If he still needs Rome, the disk has to be enlarged or cleaned before the VM is usable again — that would be a later, approved change, not part of this review.

### Already stopped (since 9 Oct 2026, 13:23 SAST)

**dark-factory**, **global-markets-rwanda**, **studex-tattoo** (10 GB each, $0.40/month) and **studex-command** (100 GB, $4.00/month, labelled studbot-client-pool). They have been off for 58 days. There are **no snapshots** in the project. All four boot disks have `autoDelete=true`, so deleting the instance also deletes the disk. Snapshot first if any of this data might be needed, then delete the instance (and disk) to save **$5.20/month** in total. The saving is small; the main value is tidying, especially if studex-command’s 100 GB is empty leftover.

---

## Recommendation

### 1. Keep running

| VM | Why | Est. $/mo if left on |
|---|---|---|
| <MODEL_HOUSE_HOST> | Required: Model House, Rakazo, Spynel, Ollama, Hermes. Do not stop. | $116.76 |
| studex-nexus-hub | Production n8n; 89% CPU peak this week. | $31.60 |
| studex-coffee | Live Hermes + storefront + Caddy on 80/443, reserved IP. Idle CPU, but stopping takes the site down. | $61.30 |
| studex-agent | Agent nest, actually busy, Always Free or near-free. | $10.96 list, likely less |

These four are about **$221/month** at list (likely a little less after free tiers on studex-agent). They are not enough on their own to explain the $474, which is why the two full-disk Iowa VMs matter so much.

### 2. Safe to stop (with monthly saving)

| VM | Saving if stopped | Still billed after stop | Why it is safe |
|---|---|---|---|
| studex-factory | **$101.49**/mo | $4.00 disk | Full disk since 5 Nov, SSH broken, noVNC failing, unusable for a month. Snapshot first if the disk might hold work, then stop. |

No other running VM is clearly unused in the same way.

### 3. Needs his decision

| Item | Saving if he agrees | Note |
|---|---|---|
| Stop **studex-dev-rome** | **$101.49**/mo (disk then $10.00) | Disk is full today and we cannot log in, but a Docker workload is still running. Snapshot, then stop, only if Rome dev is not needed. |
| Stop **arcade-agents** | **$30.56**/mo (disk then $0.52) | Arcade app has been up 2 months; no recorded human login, but a 66% CPU peak this week. Confirm with Gamer. Disk is already 81% full. |
| Snapshot, then delete the four **already-stopped** VMs and their disks | **$5.20**/mo | Off since 9 Oct; no snapshots exist today. `autoDelete=true` — do not delete the instance without a snapshot if the data matters. studex-command is 100 GB and labelled for a StudBot client pool. |
| Optional later | — | Enable billing export so the next review can use invoice numbers. <MODEL_HOUSE_HOST> has only 7.1 GB free; that is a capacity issue, not a stop/start issue. |

---

## Totals

| Scenario | Estimated list $/month | vs today |
|---|---|---|
| **Current fleet (do nothing)** | **$473.89** | — |
| Stop studex-factory only (the safe stop) | **$372.40** | save **$101.49** |
| Also stop studex-dev-rome | **$270.92** | save **$202.97** |
| Also snapshot and delete the four stopped disks | **$265.72** | save **$208.17** |
| Also stop arcade-agents | **$235.16** | save **$238.73** |

All “after stopping” figures still include the leftover disks of any VM that was only stopped, not deleted. Invoice after free tiers may be about $11–13 lower than the list column in each row [E].

**No action was taken.** Stopping, snapshotting or deleting still needs Agent Chief Lord’s explicit approval.

