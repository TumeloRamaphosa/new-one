# Midnight raw log 2026-11-06 SAST

- 00:01 machines listed: MacBook + Mini connected; phone offline.
- 00:01 northcua_coords self_check ok on box.
- 00:01 MacBook: load ~163, swap ~57.7/58.4 GiB, Ollama/Model House 5s timeouts; Finder/bird/Drive/fileproviderd hot; llama-server present.
- 00:01 Mini: load ~9.6, disk briefly ~1.4 GiB then recovered to ~5+; Ollama 0.40.14; Model House timeout; OrbStack Helper + Chrome helper hot; Hermes 0.22.7; llama-server ~6 GB RSS.
- 00:03 Nov 6 folder created; coords recheck ok.
- 00:05 Mini llama3.2:3b smoke: YES (not READY), 163 s, ~72 tok/s eval.
- 00:06 MacBook Ollama version ok after wait; tags list ok; load still ~179–234.
- 00:08 Mini ornith:9b smoke: empty response, 169 s, ~11 tok/s — fail.
- 00:12 Mini llama expand Short: 195 words / 165 s / ~29 tok/s — review flags fluff + missing safety beat.
- 00:12–00:17 Mini light toolcheck 4/5 (fail joke→send_email); Axion Stage II README fetched for prompt pack.
- 00:12 MacBook load gate 57.8 → skip qwen.
- 00:19 MacBook still load ~65, Ollama version timeout; stub written to ~/df-midnight/.
- 00:19 Mini df-midnight copies written; disk ~5.6 GiB free.
- No pulls, restarts, publishes, sends, spends.
