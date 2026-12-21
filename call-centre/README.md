# Studex Call Centre (v1)

Next.js App Router front end for Studex’s AI call centre: a **client** entry (`/`) and a **team** monitoring console (`/team`). v1 streams labelled **sample data** through Server-Sent Events (SSE); production traffic will attach via an OpenClaw gateway on a private network.

## Run locally

```bash
cd call-centre
cp .env.example .env.local   # optional; mock mode needs no secrets
npm install
npm run dev
```

Default dev port is **3001** (media vault uses 3000 on the same machine).

- Client: [http://localhost:3001](http://localhost:3001)
- Team: [http://localhost:3001/team](http://localhost:3001/team)

Production build:

```bash
npm run build
npm start
```

## Architecture

```text
┌─────────────┐     SSE GET /api/stream      ┌──────────────────┐
│  Browser    │◄─────────────────────────────│  stream-broker   │
│  (team /    │     ?session_id= optional    │  (in-memory fan- │
│   client)   │                               │   out)           │
└──────┬──────┘                               └────────▲─────────┘
       │ POST /api/client-session (client start)        │
       └────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │ EventSourceAdapter │
                    └─────────┬─────────┘
              ┌───────────────┴───────────────┐
              │                               │
      MockEventSourceAdapter          OpenClawEventAdapter
      (default, replay)               (stub; OPENCLAW_EVENTS_URL)
```

- **Team view** subscribes to the full stream (no `session_id` filter).
- **Client view** subscribes with `session_id` after POPIA consent and opt-in; `POST /api/client-session` registers a sample session and schedules transcript lines.
- **Approvals** update React state only in v1 (no backend persistence).
- **Notes feed** displays sample Obsidian vault paths; no vault integration yet.

## Event contract

All SSE messages are JSON objects: `{ "type": "<kind>", "data": { ... } }`.

### Transcript (required)

```json
{
  "session_id": "string",
  "speaker": "agent | client",
  "text": "string",
  "ts": 1733952000123
}
```

Envelope: `{ "type": "transcript", "data": { ... } }`

### Agent heartbeat (required)

```json
{
  "agent_id": "string",
  "machine": "string",
  "status": "online | offline | degraded",
  "model": "string",
  "ts": 1733952000123
}
```

Envelope: `{ "type": "heartbeat", "data": { ... } }`

### Additional envelopes (v1 UI)

| `type`     | Purpose                                      |
|-----------|-----------------------------------------------|
| `call`    | Session list row (status, consent, labels)    |
| `approval`| Agent approval queue item                      |
| `note`    | Call note synced toward Obsidian               |
| `meta`    | Stream metadata (includes `is_sample` flag)    |

## Connecting OpenClaw later

1. Deploy or reach the OpenClaw events gateway over your **private network** (no credentials in this repo).
2. Set `OPENCLAW_EVENTS_URL` in the deployment environment to the gateway base URL that exposes the same JSON SSE envelopes.
3. Implement `OpenClawEventAdapter` in `src/lib/event-source-adapter.ts`: open a long-lived connection to the gateway, parse each SSE `data:` line as `StreamEnvelope`, and invoke the shared listener set (mirror `MockEventSourceAdapter.start`).
4. Map gateway-specific fields into `TranscriptEvent` and `AgentHeartbeat` at the adapter boundary so the UI stays unchanged.

Until that adapter is implemented, setting `OPENCLAW_EVENTS_URL` selects the stub adapter (logs a warning; no events).

## Brand

- Ground `#050503`, accent `#C5A163`
- Headlines: Archivo Black; labels: IBM Plex Mono
- No generated likenesses or third-party marks in UI assets

## Screenshots

See `docs/screenshots/` for client and team views at phone and desktop widths (captured for the v1 PR).