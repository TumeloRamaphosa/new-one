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
