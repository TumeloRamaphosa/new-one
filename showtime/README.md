# Studex Showtime — Mech Chat / Droid Hub

Six-seat stage UI for **sample** Mech Chat episodes: **Studex** steel bull host (same art as the Droid Factory hero) plus five swappable agent mech rigs. Pairs with [call-centre](../call-centre/) and the [platform hub](../dashboard/).

## Run locally

```bash
cd showtime
npm install
npm run dev
```

Open [http://localhost:3002](http://localhost:3002). Optional live replies: run [model-bridge](../model-bridge/) on port **3003** (Vite proxies `/api`).

```bash
cd ../model-bridge && npm install && npm start
```

## Stage features

- **Seat 1 — Host:** Three.js bull mech (`public/media/bull-hero.jpg`) with parallax/breathing and amber eye glow when speaking.
- **Seats 2–6:** Default Cindy, Phathu, Hermes, OpenClaw, Sentinel — each an animated geometric armoured rig (Canvas). Swap any guest seat from `model-bridge/agents.json` via the toolbar.
- **Views:** Spotlight (active speaker) and 6-seat grid.
- **Lower third:** `UNIT // ROLE // STATUS` in IBM Plex Mono.
- **Side stack:** Live transcript, call panel (links to call-centre), agent terminal, live coding pane.
- **Send to stage:** POST `/api/chat` via proxy; labelled sample fallback when the bridge is offline.

## Build

```bash
npm run build
npm run preview
```

## Brand

- Background `#050503`, accent `#C5A163`
- Headlines: Archivo Black; straps and UI chrome: IBM Plex Mono
- Agent characters are abstract mechs only — no human likenesses or redraws of real people.

Sample transcripts: `public/sample/`. Episode notes: `content/episode-1/`.