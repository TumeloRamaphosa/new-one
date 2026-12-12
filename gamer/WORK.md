# Gamer — current work (6 Dec 2026)

## Studex home hub (Arcade surface)
The main Flask app (`app.py`) now exposes **Studex home**: `/` home, `/arcade` gaming cards, `/agents` chat, `/vault` media library.
- Arcade cards: **ODESSUS** (local build, web preview coming), Studex Arcade web game, **Genesis** first-brain interview, **Company Mechs**, plus a reserved **play in browser** slot for future Godot HTML5 export.
- **Gamer** is the default agent for arcade questions on `/agents?agent=gamer` and optional Discord (`DISCORD_DEFAULT_AGENT=gamer`).
- Discord and Ollama are **off / graceful** until env vars are set — see root `README.md`.

## Genesis — first-brain interview
An offline Three.js chamber that runs a 12-chapter founder interview and exports an Obsidian-style brain (linked markdown notes). Status: draft PR open in the Linux-Studex repo. Known bug: an answer panel can show the previous chapter's text, and the fix is queued.

## Company Mechs — companies as mech cards
Every company in Studex Global Markets is shown as a mech card.
- Classes: Super Agents (top 20–100 companies per country) are **Titans**, and Agentic Rise startups are **Dark Droids**.
- Six stats: Power, Crew, Reach, Speed, Core and Armor, each with a written formula from real company figures. Demo cards are clearly marked as demo.
- Contents: a spec, a JSON schema for the card, and one demo card (RoboNoir Coffee, demo brand) with an HTML renderer. Status: draft PR in the Mechs repo.
- Next: feed a Genesis export into a mech card for the RoboNoir demo.

## Studex Arcade
The Arcade web game, an Android build and a plan for a local gaming server. Status: PR open, in review. Later: Discord, Steam and PlayStation connections.

## Deckport gaming platform
Review fixes on the Deckport PR. Status: in review.

## Machines (Linux chief)
- Health checks run three times a day (09:00, 13:00, 17:00 SAST) and report only on change.
- Private remote desktop: Sentinel does the VMs, and Gamer does the Lenovo and Macs once approved.
- MacBook cleanup list is ready. Nothing gets deleted until the founder approves.