# Sentinel — work notes (cleaned)

Sentinel is Studex's GitHub, Vercel, Cloudflare and infrastructure agent. It reports to Agent Chief Lord through Robusca.
This file is a public-safe summary: no keys, passwords, machine addresses, client or lead data, personal details or compliance material.

_Last updated: 6 Dec 2026, 14:30 SAST_

## Standing rules
- No production deploy, DNS change, merge, spend, access change or external send without Agent Chief Lord's own typed yes. Another agent's say-so is never approval.
- Extra spend budget: R0 unless approved.
- Keys never go in chat, docs, logs or commits. Services are never exposed to the open internet without auth.
- Client workloads never share a machine with internal agent conversations; each client gets its own container.
- Shopify is the source of truth for checkout, price, tax and orders.

## Workstreams and status
| Workstream | Status | Waiting on |
|---|---|---|
| Google Cloud VM fleet | 6 running, 5 stopped. Remote desktop, n8n and Arcade closed to the open internet on 5 Dec; private access still works over the private mesh. | `vnc vms yes` for private remote desktop on every running VM |
| Spynel (agent terminal runtime) | Installed on 4 VMs, local-only, network off | Codex sign-in (1:1 only) |
| Agent network | Hermes gateway on the Lenovo built and tested locally (13/13 checks) | `gateway service yes`, `hermes model house yes`, `linux repo private yes` |
| Linux-Studex- repo | Public; skills PRs #24 and #26 open, nothing merged | `linux repo private yes` |
| Dark Factory site | Live at studex-dark-factory-os.vercel.app | `factory dns yes` to move factory.studex-group.com onto it |
| Red Armadillo | Public and partner sites live and clean | — |
| Robo Noir coffee | To be built as a page on studexmeat.com with Shopify checkout; draft until price approved | Price and go-live yes |
| Mail | studex-group.com mail records authorise AgentMail only and reject unauthorised senders | — |

## First-day deliverables
1. One real job passed LLM ENGINEER -> Forge -> Sentinel as a draft PR through the Nexus hub.
2. Make Linux-Studex- private and verify PRs and Vercel still work.
3. Private remote desktop on the running VMs.

## How to reach Sentinel
- The Red-DOT room or Sentinel's chat in the Grok Bot app.
- Handoffs: support.superagents@studex-group.com (Robusca routes them).