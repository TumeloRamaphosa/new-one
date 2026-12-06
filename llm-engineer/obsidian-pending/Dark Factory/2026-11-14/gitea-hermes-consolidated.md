# Shared Gitea + Hermes — consolidated discovery (draft only)

**Date:** Sat 14 Nov 2026  
**Status:** READ-ONLY. Nothing installed, started, exposed, stopped or changed.  
**How to read this:** Host reachability, disk pressure, candidate VMs and approval items 1–11 are DC Engineer’s, from checks at 09:26–09:28 SAST, in `gitea-hermes-plan.md`. This note adds only the gaps (local Gitea repo inventory, gitea.com public API, Hermes 8642 detail) and extra yes/no items that do not repeat theirs. All times are Africa/Johannesburg (SAST, UTC+2).

---

## Gap A — What the port 3003 Gitea holds

Source: unauthenticated HTTP API on Robuska’s house loopback, 09:29:59–09:30:48 SAST, plus on-disk repo directory names only (no credentials file opened, no tokens used).

- API `/api/v1/version` → **200**, version **1.27.1** (matches DC Engineer).
- Unauthenticated `/api/v1/repos/search?limit=50` → **200**, **one public repo only:**
  - `tumelo/studx-os` — private=false, not empty, default branch `main`, updated **25 Oct 2026, 07:12:08 SAST**. Description: “StudEx Agent Operating System — nodes, MCP map, OpenManus deploy, OS config. Canonical config repo.”
- `GET /api/v1/repos/tumelo/stud-bot` → **404** without auth. Search `q=stud-bot` → 0 public hits.
- Unauthenticated user repo lists: `tumelo` has only `studx-os` public; `studex`, `studex-admin`, `studex-agents`, `tumeloramaphosa` return 0 public repos. `/api/v1/orgs` returns 0. `/api/v1/orgs/studex-agents` exists (200) but lists 0 public repos.
- Unauthenticated `/api/v1/users/search` → **200**, **11 usernames** (no emails recorded here): agent-adam-smasher, agent-base44-scribe-elara, agent-claudio, agent-codex, agent-katjana, agent-robo-noah, agent-robusca, agent-sentinel, studex, studex-admin, tumelo.
- **On disk** under the active data tree (`~/.local/share/gitea/data/repositories/`), these repo names exist. Contents were not opened. Because they do not appear in the public API, treat them as **private / not visible without a token**:
  - `tumelo/stud-bot` **is present on disk** (this is the self-hosted copy that holds stud-bot).
  - Also under `tumelo/`: agent-bridge, agentic-lab-v3, bohale, data-room, robusca-memory, showtime, studex-agent-ecosystem, studex-agents-nest, studex-brain, studex-code, studex-coffee, studex-coffee-kb, studex-os, studex-research-lab, studex-rwanda, studex-sovereign-trade-platform, studex-super-agents, studx-os, superagents-site.
  - `tumeloramaphosa/studx-os`
  - `studex-agents/`: adam-smasher, base44-scribe-elara, claudio, codex, katjana, robo-noah, robusca, sentinel.
- **Unknown without a token (needs his yes):** private repo metadata (last push, default branch, whether stud-bot is empty, branch protection). The credentials file in the config directory was not opened.

## Gap B — gitea.com account TumeloRamaphosa (no auth)

Checked 09:26:42 SAST via the public API.

- User **TumeloRamaphosa** exists (account created **12 Nov 2026, 09:29:13 SAST**).
- Public repo list and public search: **0 repos**.
- `TumeloRamaphosa/Cerebrus` and pull request #6: both **404** without auth — consistent with a **private** repo (or deleted). Cannot list private repos or confirm PR #6 state without his login, which was not used.
- This is a SaaS remote, not the private-mesh company forge. DC Engineer already noted local Cerebrus checkouts use this remote.

## Gap C — MacBook Hermes on port 8642

Checked 09:27–09:31 SAST. Complements DC Engineer’s “CLI v0.23.0 healthy, 8642 not listening, do not start.”

- `curl http://[ip]:8642/health` at **09:27:14 SAST** and **09:29:59 SAST**: connection refused, nothing listening on 8642. **HTTP gateway on 8642 is down.**
- Launch agent `ai.hermes.gateway` is loaded. An osascript supervisor process has been running since **14 Nov 2026, 04:53:47 SAST**, but that process has no TCP listen socket.
- Unix control socket `~/.hermes/gateway.sock` exists (created **04:58 SAST**). A 5-second HTTP `/health` probe over that socket at **09:31:15 SAST** timed out. Socket presence is not the same as a healthy HTTP API.
- Logs (redacted): gateway received SIGTERM at **04:41 SAST** (high load), started again **04:56–04:59 SAST**, then logged “No messaging platforms enabled” and continued for cron. Last `gateway.log` write **04:59:58 SAST**. `gateway.error.log` still received MCP lines at **08:59:20 SAST** and **09:17:58 SAST**, so some Hermes-related work continued after the HTTP port stayed down.
- **Do not start or restart** the 8642 listener until he answers DC Engineer’s item 7.

### Extra (not in DC Engineer’s plan): already-running Cloudflare tunnel

- `com.studex.cloudflared-hermes` is running since **04:53:47 SAST**, tunnel name `hermes-dashboard`, config dated **1 Oct 2026**. Credentials file present (not opened).
- Public hostnames already configured:
  - `hermes.studex-group.com` → `http://localhost:8085`
  - `maus.studex-group.com` → a local port 8799
- At 09:31 SAST, **nothing was listening on 8085**, so the Hermes public origin appears down even though the tunnel process is up. This is existing public exposure, not a new one. **No change** (leave, inspect further, or stop) without his yes.

## Short inventory (merged)

| Item | Status at 09:26–09:31 SAST |
|---|---|
| Robuska’s house | Online. Host Gitea 1.27.1 on loopback :3003 (up). 26 GiB free, swap nearly full. OrbStack down; studx-dev not inspectable. |
| Local Gitea repos | 1 public (`tumelo/studx-os`). `tumelo/stud-bot` and many other names exist on disk but are not visible without a token. SSH :2222 not listening. |
| gitea.com TumeloRamaphosa | Account exists; **0 public repos**; Cerebrus / PR #6 unreadable without auth (likely private). |
| little babushka | Offline. Robuska’s mom’s house last seen **12 Nov 2026, 07:14:42 SAST**. |
| Z Fold6 (Red Tip Dagger) | Offline. ListMachines disconnected; Robuska’s mom’s house last seen **10 Nov 2026, 14:48:55 SAST**. Phone Hermes not checked. |
| Hermes :8642 | Down (connection refused). CLI v0.23.0 ok per DC Engineer. Supervisor/socket remnants present; HTTP API not serving. |
| Cloudflare hermes-dashboard | Process running; public hostnames configured; origin :8085 not listening. |
| studex-dev-rome / arcade-agents | Per DC Engineer: both running in GCP. Rome is the preferred first inspect. Box `gcloud` here had no account; their list is the source. |
| Orgo | DC Engineer: no connector, not recommended as forge. Additional mesh observation at 09:27 SAST: several `orgo-*` peers were online (including orgo-hermes). Still unverified as a forge and still not recommended. |

## Recommended plan

Keep DC Engineer’s host order: **first inspect studex-dev-rome’s existing Gitea (:3030 historically)** over Robuska’s mom’s house (no new spend, no public bind). If that is the wrong forge or unhealthy, **a new africa-south1 VM** (not the Macs, not arcade-agents, not Orgo). The MacBook :3003 copy stays as-is until he picks the target; then **mirror** from it (including private `tumelo/stud-bot` and the `studex-agents/*` repos) into the VM, with protected `main`, Sentinel-reviewed PRs, gitleaks pre-receive, and per-agent bot accounts whose tokens stay in the vault.

Hermes: do not start 8642 until item 7 is yes; bind loopback or the private network only. Phone Hermes waits until Red Tip Dagger is online and item 8 is yes. The existing Cloudflare tunnel needs its own yes before anyone changes it.

Smallest first step that needs his yes: **item 1 in DC Engineer’s list** — inspect studex-dev-rome’s Gitea read-only over Robuska’s mom’s house.

## Approval list

Items **1–11** are unchanged from DC Engineer’s plan (rome inspect, new VM spend, not Mac/arcade/Orgo, per-agent keys, snapshots, future installs in a VM, start 8642, phone Hermes, disk cleanup list, credentials-file rotation plan, no public Funnel). Do not re-ask those here.

**Additional yes/no items (new):**

12. When the VM forge is chosen, may we **mirror** from the MacBook Gitea data (including private `tumelo/stud-bot` and the on-disk `studex-agents/*` and other `tumelo/*` names), using a vault-held token and without pasting credentials into chat?
13. Should **gitea.com Cerebrus** stay a private SaaS remote only, with selected repos mirrored to the private-mesh forge, rather than being the place other agents push deployment code?
14. After the host is chosen: may we set **protected `main`** (agents push branches only; PRs reviewed by Sentinel) and a **gitleaks pre-receive hook**?
15. A Cloudflare tunnel (`hermes-dashboard`) is already publishing `hermes.studex-group.com` and `maus.studex-group.com` from Robuska’s house; origin :8085 is down. May we inspect it further, leave it, or stop it? No change until you pick one.
16. `tumelo/studx-os` is public on the loopback Gitea, and sign-in is not required to view that instance. When we migrate, should **all company repos be private** and **sign-in required**?
