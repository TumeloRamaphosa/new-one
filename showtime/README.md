# Studex Showtime

Talk-show stage UI for **Episode 1 — Code While We Call** (sample data only). Pairs with the [call centre](../call-centre/) and [media vault](../README.md): agents appear as abstract guest panes, a terminal shows work in flight, and a **live coding** pane replays labelled sample edits during a mock call.

## Run locally

```bash
cd showtime
npm install
npm run dev
```

Open [http://localhost:3002](http://localhost:3002). The call panel links to the call centre at [http://localhost:3001](http://localhost:3001) (start it separately).

Production preview:

```bash
npm run build
npm run preview
```

## Episode 1 package

Sanitized production notes live under `content/episode-1/` (script, shotlist, straps, research). The on-stage UI reads **sample** JSON from `public/sample/` — not live production systems.

## Brand

- Background `#050503`, accent `#C5A163`
- Headlines: Archivo Black; straps and UI chrome: IBM Plex Mono
- Guest agents are geometric abstractions only (no likenesses or third-party marks)