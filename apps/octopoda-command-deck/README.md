# OCTOPODA — Studex Founder OS Command Deck

Independent spatial command deck prototype. Six separate company workspaces and 36 department rooms with isometric canvas navigation, proposed Paperclip-style hierarchy, editable browser-local task wall, external tool launchers, sample compute mesh and warehouse links.

## Run
```sh
cd apps/octopoda-command-deck
python3 -m http.server 8787 --bind 127.0.0.1
```
Open http://127.0.0.1:8787 on your machine. No dependencies, backend, authentication, live agents or real task sync are included. Do not expose this local server publicly. Sample inventory and tasks are fixtures, not telemetry. The founder OS UI is an original design.

## Integration roadmap
- Paperclip: map company, agent, issue and parent IDs. Read first; write only with authorized scoped credentials and approval.
- Hermes/OpenClaw: registered runtime identity, health and capability reporting; one signer per agent. Use explicit, authenticated adapters, not arbitrary terminal execution.
- Linear, ClickUp and Notion: read-only first; stable external IDs, deduplication and timestamps. Avoid echoing changes across tools.
- Gmail: inbox metadata and draft workflows; no sending without owner approval.
- Google Drive: per-company artifact destinations; Git remains canonical history. Store approved snapshots, release ZIPs, SDK documents and deliverables. Do not mirror credentials, live databases, private keys or client secrets.
- Mesh: private authenticated heartbeat service behind the tailnet; report timestamp and staleness. RustDesk is for authorized interactive access. Hosted browser UI does not itself reach a private mesh. Route models through an authenticated gateway, with capability/latency/availability metadata.
- Android/desktop: wrap responsive UI when secure gateway and authentication are in place. Use separate agent profiles, not one universal account.

## Review gates
Owner approval for merges, sending, deploys, purchasing and publication. Separate workspace permissions by company. Keep private configuration, Drive IDs, IPs, credentials and personal data outside public Git. Do not store bearer tokens in this frontend.

## Studex Computer v0.2
New screens: Computer (one-request draft intake with preferred brain and device), Fleet (CPU/GPU/RAM/disk/battery/agent metrics), Operator (OpenRig, Herdr, Obsidian, Orgo/ORCA, Pixel Agents, PhoneBox, FoneClaw and Hermes launchers), Factory (local intake, review status and copy/export handoff). This is a responsive web prototype with web-app manifest; native app packaging and secure multi-tenant synchronization remain future work. Browser support for installation varies. No real model calls or agent dispatch, phone actions, shell execution or live polling.

### Capture a real device reading
On the authorized computer, run the read-only Python reporter with the exact inventory name:
```sh
python3 health-report.py --name "Engineering laptop" > health.json
```
Import the JSON through Fleet Health. Device readings merge by name, newest timestamp wins. Unsupported metrics remain null. The script reads local system information, optionally uses installed psutil and NVIDIA tooling, and neither changes the system nor sends network traffic. Review the snapshot before importing. Terminal/session captures are optional, manually reviewed, browser-local and should never contain credentials, client secrets or personal data. Clear local site data to remove captures.

### Upstream research and adapter plan
PrivateLM (MIT): https://github.com/orailnoor/cross-platform-llm-client — Flutter, local mobile inference and cloud provider client. Desktop builds need validation; this app does not incorporate upstream code yet. Keep upstream notices when incorporating it, audit dependencies and key storage.
PhoneBox (MIT): https://github.com/ersinkoc/phonebox — host monitoring and paired Android dashboard. Use official releases, private Tailscale connection, read-only panel first.
Pixel Agents: https://github.com/pixel-agents-hq/pixel-agents — standalone office via Node.js 20+. Start with `npx pixel-agents --port 3100`. For tailnet access follow official Tailscale Serve guide and configure scoped ACLs. Token-free URL for observation only, never save or share the privileged query token. PhoneBox Custom HTML → Web page address; verify Android WebView and supported agent runtime/session adapters. Do not assume Antigravity ingestion is supported.
OpenRig / Herdr: local persistent coordination and terminal sessions; require authenticated private gateways, no public shell ports. Obsidian, Notion, Honcho and tenant-scoped memory require an approved data policy. FoneClaw is a potential Android action layer, not installed or connected. Require user review before sensitive device operations.
