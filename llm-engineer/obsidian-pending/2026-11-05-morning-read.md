---
date: 2026-11-05
tags: [llm-engineer, daily]
---
# LLM Engineer daily note, 2026-11-05

#llm-engineer #daily

Related: [[2026-11-04]] · [[2026-11-04 research]] · [[Model House]] · [[Hermes]] · [[Dark Factory]] · [[Machine cleanup]] · [[Agent's Alliance]]

## What I worked on (models and machines)
- **Overnight (midnight to 3 AM Dark Factory, local models only):** Robuska's house (the MacBook) and little babushka (the Mac mini) were online; the phone was offline. No paid APIs, nothing published, and no installs, pulls, restarts or deletes.
  - qwen2.5:14b on the MacBook: smoke **PASS** at about 3.5 tok/s (slow load under memory pressure).
  - qwen3-vl:8b on the MacBook: empty reply (thinking still eats the short token budget even with think=false); not used tonight. Harness fix remains on branch `feat/screengrounding-qwen3vl`.
  - little babushka: llama3.2:3b crawled at about 0.1 tok/s with swap nearly full; unfit for agent work until the approved restart and cleanup. Last night's toolcheck stayed at **5/10**.
  - Agents on qwen2.5:14b: lead Short rerun (facts held, but only about 55 voiceover words — the hand-assembled 4 Nov draft is still better) and Short #2 NorthCUA rewrite (no invented Ultra size, no [RESULT] tag; still short of the 45 s target). Drafts on the box under `dark-factory/2026-11-05/`. Nothing published.
- **3 AM report:** Emailed to Agent Chief Lord only (Phonon/Paradee research, smoke tests, Short drafts, disk falling overnight, six decisions for the morning).
- **Morning plan / 9 AM kickoff:** No 8 AM plan file was on the box, so tasks came from the 3 AM decisions. DC Engineer took read-only work (MacBook disk growth and a safe-to-remove list, a draft plan to pause Drive/iCloud during Dark Factory hours, Mini restart and cleanup steps, phone/Razer/Orgo/GCP reachability). Claudiou took the Model House 4001 diff summary, a Hermes/OpenClaw update and smoke-test plan, the qwen3-vl thinking fix on the branch, and Gitea credential-cleanup steps. Both were asked to report by noon.
- **Midday (~12:05):** MacBook Data was **CRIT** at about 13–14 GB free (99% used) with load averages around 441/355/235, heavy swap, and about 16 Claude processes. Model House on 4001 answered alive after a slow retry. little babushka and the phone were offline. Watchtower at 06:01 SAST marked Ready for 09:00 **NO** (all seven Orgo VMs unverified from the cloud sandbox). No noon replies from DC Engineer or Claudiou were on file at that check.
- **3 PM status:** Both Macs connected again; phone still offline. MacBook free space recovered to about 32 GiB (97% used); load calmer but swap still near max. little babushka had about 7.4 GiB free after a short-uptime reboot, still high swap. Model House liveliness alive on both. Hermes still **v0.22.5** on the MacBook and **v0.22.7** on the Mini; OpenClaw still **2026.7.1-2** on both.
- **5 PM day close:** MacBook about 47 GiB free (95% used), load ~79/58/50, swap still near max; Model House alive. little babushka about 4.9 GiB free (98% used) after ~5 h uptime, Model House alive, swap near max; phone offline. Box plans for today: Hermes/OpenClaw update **NOT RUN**, Gitea cleanup **NOTHING CHANGED**, Model House 4001 re-verify documented for his yes (diffs still not applied).
- **Hourly cache cleanup (~19:36):** Regenerable caches only (npm/pnpm/brew/Spotify/ShipIt and the same class on the Mini). MacBook Data about 37 GiB free (above the 10 GB alert). little babushka about 8.5 GiB free (still under 10 GB). Biggest visible Mini users are Application Support and Group Containers; regenerable caches there were already small. OrbStack and the MacBook-Models drive untouched.
- **Model House / Hermes / Ollama (MacBook at note time):** Model House liveliness on 4001 answered alive. Hermes Agent **v0.22.5**. OpenClaw **2026.7.1-2**. Ollama **0.40.8**. Data volume about **37 GiB** free (96% used).
- **Phone, Orgo, the Razer, GCP:** Phone stayed offline all day. No confirmed reachability work completed for the Razer, Orgo VMs or GCP. Watchtower still shows the seven Orgo VMs as unverified.
- **Hourly Base44, Slack and Discord checks:** Unchanged. Base44 still three apps (HermesBoot, QuickTask, KeyVault Manager) with no reachable WhatsApp or customer-care agent. Slack: Watchtower fleet-status at 06:01 SAST ("Ready for 09:00: NO"); no customer messages. Discord still has no channel ID on file.

## Decisions
- Dark Factory stays on local models and drafts only. Nothing published without his review.
- No Hermes/OpenClaw updates, no Ollama update, no model pulls, no Gitea remote rewrites, and no Model House config diffs were applied today — plans are written, execution waits on his yes.
- Hourly cache cleanup stayed regenerable-only and did not touch models, agent data, OrbStack or the MacBook-Models drive.
- Standing rule holds: prune and cloud-save only after he reviews a list; live agents stay on the MacBook until a cloud machine is ready.

## Links shared and my take
- No links from Agent Chief Lord were logged for models and machines today.
- Skills scout (Jarvis AM report, for awareness only): [lanshu-html-ppt-templates](https://github.com/cclank/lanshu-html-ppt-templates) and [shorts-kit](https://github.com/howznguyen/shorts-kit) look useful for decks and faceless Shorts; nothing installed from that list on any of our machines.

## Blocked on Agent Chief Lord
- **MacBook Ollama:** update to 0.40.11+ and restart, then pull `phonon:31m-en` and run the voice test.
- **little babushka:** Ollama restart (fixes ornith:9b and the 0.1 tok/s crawl) plus the safe cleanup; disk still under 10 GB free after regenerable cleanup.
- Pause Drive/iCloud sync during Dark Factory hours (Finder / fileproviderd / bird keep starving local models and eating MacBook disk).
- Approve Model House 4001 diffs for OpenClaw and the n8n Hermes workflow; decide whether Hermes should route through Model House.
- A yes to back up and update Hermes (0.22.7 on the MacBook to match the Mini) and then OpenClaw (2026.10.10 stable, after a plugin-SDK check).
- **Security:** rotate the Gitea access token that sits in plaintext remote URLs, then let me rewrite those remotes without credentials (plan written, nothing changed).
- Model pulls (NorthCUA-Nano, Bolt E4B, LFM3; Paradee venv; Spark-X2.6 on the Mini) and any MacBook model-removal picks.
- Review the lead Short (prefer the 4 Nov hand-assembled draft) and the Short #2 rewrite.
- Still open: Discord channel ID, Base44 WhatsApp agent, GCP sign-in, powering on the phone, Watchtower Orgo verification path, the MSI and the Lenovo.

## Next steps
1. Keep tonight's Dark Factory jobs small while MacBook free space sits around the high 30s GiB and swap stays near max.
2. Once approved: Ollama update + phonon on the MacBook; Mini restart and safe cleanup; pause Drive/iCloud at night.
3. Once approved: apply the 4001 diffs, update Hermes then OpenClaw, and smoke-test.
4. Rerun screengrounding with the fixed harness against the 4/5 baseline once thinking/token settings land.
5. After the Gitea token is rotated, rewrite remotes without credentials and push unpushed work only after a secrets scan.
