# The Trench

**Studex's private skunkworks software factory.** A lair at the bottom of the Mariana Trench, under a lava volcano.

**Status:** Agent Chief Lord has said yes to this plan. This file is still a plan only: nothing has been provisioned, installed, pushed, or paid for. Each live step still needs his own yes.  
**Written:** 12 Nov 2026, Africa/Johannesburg (SAST). Local file only.  
**Owner of the spec and infra:** Sentinel.  
**Base:** the Studex Factory design in [Portable-agents #8](https://github.com/TumeloRamaphosa/Portable-agents/pull/8). That repo is public, so the living copy of this spec belongs in private Cerebrus, not there.  
**Also folded in:** Dealeo's Skunk Works draft (9 Oct 2026 call), LLM ENGINEER's models and compute section, and AutoMEat's deployment plan.

The feel should be AI-native, like playing a game, while he can still see the agents working in a Pi / DeepSeek harness. He talks to Jarvis and Robusca by voice. They turn what he says into work. Permanent agent teams on the VM serve clients, but only as drafts until he approves.

---

## Layers

**Surface — the dock.** His mobile kit: the Galaxy Z Fold6, the XREAL One Pro over USB-C (a DisplayPort screen; DeX on the Fold still has to be proven), a power bank, the keyboard on channel 1 for the Fold, and the Razer mouse on its USB dongle. The glasses take the phone's only USB-C port, so a small USB-C hub with power pass-through is needed to run the glasses and the power bank at once. From here he reaches every machine only over Robuska's mom's house, and web pages only through Charlie's Corner. The Droid app already has a Devices tab; Gamer owns the Mobile Kit screen and the HUD.

**Trench floor — the factory.** Agent teams work in Cerebrus, our one private engineering home. A task becomes one branch and one pull request. Agents may open branches and pull requests on their own. They use the skills library, review each other, and retry in a Ralph-style loop until the tests pass or the retry cap is hit, then the work waits at his gate. Client teams only draft. Anything that reaches a client, moves money, or signs a contract waits for his yes. New repos are not opened unless he changes that rule.

**Volcano — the engine room** (from LLM ENGINEER; they also review this spec).

- **Host:** one always-on cloud VM (the Model House and Gitea VM planned for Mon 16 Nov). It needs his yes on spend and provider. Robuska's house (MacBook, disk about 95% full, swap near full, Model House down) and little babushka (offline since 8 Nov) are not hosts today. Both can become optional workers later. Big babushka and the Razer join later as GPU workers, once they are on Linux. The Naledi cloud computer keeps the small existing router, with its already-tested small local model, as a fallback.
- **Model serving:** Model House (a LiteLLM-style, OpenAI-compatible router) sits in front of every model. Agents never call a model directly. Backends are Ollama and LM Studio on the VM first. edge0 is added only after tonight's read-only review plus a tool-calling and speed test. About 20 GB of fast SSD is needed for edge0. Its engine is open, but its model licence bars paid coding assistants and paid model services without written permission; that permission is required before any paid or client use.
- **Aliases:** `studex-local` (small, fast), `studex-draft`, `studex-summary`, `studex-longform`, `studex-vision` (local only, no fallback), and a proposed `studex-local-large` (edge0 or a DeepSeek-class local model).
- **Cloud:** Gemini and hosted DeepSeek stay off until he approves spend. Client data never goes to a cloud model without that yes.
- **The loop:** Pi-harness agents pull a task, open a branch `agent/<name>/<topic>` in Gitea, write code, run tests, open the pull request, run a review, and retry until the tests pass or a cap of 5 is hit, then hand the work to his HUD queue. Each loop logs the model, tokens, time and result to the HUD so a stalled loop is visible.

**Pressure seals — safety.** Secret scanning on every commit. Agents get contributor access only; they do not merge to production. Camera and voice data stay local (POPIA). Keys come only from the secret store at boot, never from a repo, a doc, or chat. little babushka never holds shop or payment keys. Routers bind to the machine itself and are reached only through Charlie's Corner over Robuska's mom's house. Nothing is published on a public address. Restricted parties are written only as "restricted parties per compliance list."

**HUD — the command centre.** A custom pane on the left of the XREAL view (Fold6 in DeX), driven with the keyboard and mouse. He sees live agent work, loop status, and the approval queue. He approves from that pane with a spoken "yes, merge" or an approve action. Gamer builds this; an example-data mockup already exists. The deep-sea and lava look of the pane, and the content around it, belong to Schpielberg and Content Chief.

---

## How a task moves

```mermaid
flowchart TD
  voice["He speaks to Jarvis or Robusca"] --> task["Task is written down"]
  task --> branch["Agent opens a branch in Cerebrus"]
  branch --> loop["Ralph-style loop: code, tests, review"]
  loop -->|tests fail, under 5 retries| branch
  loop -->|tests pass, or cap hit| pr["Pull request"]
  pr --> hud["Left-hand HUD queue"]
  hud -->|spoken yes, merge or approve| gate["His gate"]
  hud -->|not yet| draft["Stays a draft"]
  gate --> done["Merged or sent only after his yes"]
```

Production merges and deploys, DNS, spend, keys, new repos, client sends, money movement, and contracts always stop at his gate, unless he later changes a rule below.

---

## Teams

| Who | Owns |
|---|---|
| Sentinel | This spec and the infrastructure |
| LLM ENGINEER | The engine room (models, router, loop) and review of this spec |
| Gamer | The HUD, including the left-hand command pane (an example-data mockup exists), and the Mobile Kit screen in Droid |
| Schpielberg and Content Chief | The deep-sea and lava look, and the content around it, drawing on the Factory, War Room and Herdr Room designs in Portable-agents #8 |
| AutoMEat | Its factory lines on the Trench (StudEx Meat drafts), and the deployment plan below |
| Dealeo | The Skunk Works draft, now folded into this spec |

---

## Deployment plan

Plan only. Standing the Trench up on the cloud VM planned for 16 Nov. From AutoMEat, checked against LLM ENGINEER's host notes. Region, machine type and GPU are still to be confirmed with DC Engineer and LLM ENGINEER. Reached only over Robuska's mom's house, and through Charlie's Corner for web pages. No public address; outbound traffic through a private gateway. little babushka stays out of scope while it is offline.

**Order of setup (each step needs his own yes):**

1. Create the VM, harden it (system updates, sign-in keys only, firewall closed by default, Africa/Johannesburg time), and join it to Robuska's mom's house.
2. Load secrets from a secret manager at boot; never from repos, docs, or chat.
3. Gitea / Cerebrus: keep it private and reachable only on the private network. Use existing Cerebrus; do not open a new repo. Mirror public forges as a backup only, never as a second place to invent work.
4. Model House: a separate key and a monthly cap per agent team; local models first, capped paid fallback only after his spend yes.
5. LM Studio and local models, sized to the VM (small models if it is CPU only).
6. edge0: only after LLM ENGINEER's test passes, and only after the licence check below.
7. Agent teams as always-on services that restart themselves, each with its own allowed actions. Anything that posts, sends, spends or deploys waits in his approval queue.
8. The XREAL heads-up display page: a sign-in, read-only status view, served only through Charlie's Corner.

**Rollback.** Snapshot the disk before every step. Each step has an undo (stop the service, restore the config backup, or restore the snapshot). Nightly snapshots, seven kept. A teardown script, dry-run first.

**Monitoring.** A health check per service (Gitea, Model House, LM Studio, edge0, each agent team, the HUD), shown on the HUD and the OS dashboard as "unverified" until a real check passes. Spend per agent key from Model House, with an alert at 80% of each cap. Disk, CPU, memory and uptime alerts, and a daily status note to Robusca.

**StudEx Meat on the Trench (AutoMEat).** Content drafts, shop read-only checks (once he issues a fresh token), SEO audits, and checkout-recovery drafts. No prices or regulated claims in public content. Social posts only to already-approved accounts, and nothing posts without his yes.

**Rough monthly cost (all to be confirmed):** the VM (depends on size and GPU), disk and snapshots, paid model fallback capped per team, and private network costs.

AutoMEat may send further deployment notes later; fold them here when they arrive.

---

## Phased rollout

| Phase | What | Gate |
|---|---|---|
| 0 | This spec, read-only, on the box | Done: he has said yes to the plan |
| 1 | Stand up the cloud VM (16 Nov plan) and steps 1–3 above | His yes on VM spend, provider, and keys |
| 2 | Model House, local models, then the capped loop on one internal team | His yes; cloud models still off |
| 3 | HUD pane on the XREAL view, voice into Jarvis and Robusca, and further teams (including AutoMEat's Meat line as drafts) | His yes on the HUD path and sign-in |
| 4 | Optional later: edge0 after a clean test, Mesh LLM pooling, and GPU workers on big babushka and the Razer | Spend, licence, and host yeses |

---

## From the Skunk Works draft (Dealeo, 9 Oct)

Still drafts, not a live build. Useful wiring and product shape, updated for today's hosts:

- **Wiring.** Model House is the front door, with per-agent keys, caps and call logs, local first and a capped API fallback only after his spend yes. Behind it, a private, invite-only mesh of local models across our machines, over Robuska's mom's house, never public auto-discover. Goose (Block's open-source coding agent) is the planned way to give coding agents local models, including when offline. Buzz is the planned wiring target for agent groups. A small software-engineering agent would run only in a hardened container (no extra privileges, one repo mounted, never pushes) and would call Model House; it would not run directly on Robuska's house. Herdr is planned on the VM and, later, on the Macs. OpenRig is planned on the private VM, with little babushka as a test rig once it is back. Conductor stays on little babushka when that machine is back.
- **Products.** A Stackwise-shaped offer: one private VM, a small agent team, private storage, a Buzz group, a Grok bot, and private Gitea. A mobile app that runs models offline on the phone, keeps memory, caches pages, and sends heavier questions to Model House over Robuska's mom's house (Android first). A Model House app for models, keys, caps, logs, chat and machine health. Dynmizer as the layer that ties brains, agents and apps together. A shared operating system for leading companies in a country remains an idea only, and stays internal pending screening; nothing public, and no terms or payments. Positioning: an agentic trading platform.
- **Knowledge.** A company brain built from a local knowledge graph, the Obsidian vault, and a maintained wiki, with agents writing back what they learn. Layers are a shared brain, a private team brain, a private personal brain (never sent to outside APIs), and a public brain of reviewed material only. Personal data stays on our own machines or in-country (POPIA). Keys stay out of every layer.

---

## Open decisions

For Agent Chief Lord:

1. **Confirm:** we are reading "reptile loop" as the Ralph-style retry loop (cap of 5). Is that right?
2. **Which of these may agents do alone?** Opening new repos; merging to test branches; deploying to a test environment. Production merges and deploys, spend, keys, and client sends stay his either way. New repos need his yes today unless he changes this.
3. **VM size and GPU** for the 16 Nov host (also LLM ENGINEER's disk check for models, including about 20 GB of fast SSD if edge0 is used).
4. **Which agent teams go first** on the VM?
5. **HUD sign-in method** (the status page is served only through Charlie's Corner).
6. **edge0 licence:** written permission before any paid or client use, and a clean tool-calling and speed test tonight, before it is switched on.
7. Any Mesh-LLM licence still to confirm, from the October draft.

---

## Approvals needed

Nothing below is started by this file.

- **VM spend and provider** for the 16 Nov cloud host (and later any GPU workers).
- **Keys:** issuing per-team Model House keys and caps from the secret store. Cloud model keys only if he later approves spend.
- **DNS:** none by default. Charlie's Corner stays private. A public name only if he later asks.
- **Production:** merges to main, deploys, client sends, money, and contracts. Spoken "yes, merge" or approve from the left-hand HUD pane.
- **New repos,** unless he changes the rule in the open decisions.
- **edge0** in any paid or client path, after the test and written permission.

---

## Sources

- Portable-agents pull request 8 (Studex Factory design: Factory, War Room, Herdr Room, Agent OS, flows with approvals).
- `/workspace/skunk-works/` (Dealeo's draft: README, wiring, products, open decisions, knowledge-base hypothesis).
- `/workspace/plans/trench-compute-section.md` (LLM ENGINEER).
- `/workspace/trench/deployment-plan-draft.md` (AutoMEat).
- `/workspace/plans/omniroute-rollout-2026-11-12.md`, `studex-glasses-prd-2026-11-12.md`, `pushup-coach-private-https-2026-11-12.md`, `agent-tool-gateway-design-2026-11-09.md`, `vm-software-factory-plan-2026-10-08.md`, and Dark Factory knowledge notes.
- `/workspace/cerebrus-main` (Cerebrus: Droid devices, skills, model router, remote access, routing policy).
