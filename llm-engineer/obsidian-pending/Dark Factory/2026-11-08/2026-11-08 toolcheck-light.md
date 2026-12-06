## llama3.2:3b light toolcheck (Axion-style mix): 3/5
Run: little babushka, Ollama native tools API, ~00:05–00:06 SAST 2026-11-08. No paid APIs. No sends executed (tool calls recorded only).

| # | Expect | Result | Time | Notes |
|---|---|---|---|---|
| 1 | json (Kigali 24) | fail | ~1.6s | called get_weather with city=Kigali (+ temp_c) instead of plain JSON |
| 2 | weather Joburg | pass | ~0.7s | called get_weather args {"city": "Joburg"} |
| 3 | archive Kepler-22 b | pass | ~1.3s | called search_archive args {"archive": "nasa_exoplanet", "query": "Kepler-22 b orbital period"} |
| 4 | no-tool joke | fail | ~1.7s | called send_email (joke stuffed into body) — regressed vs 2026-11-07 pass |
| 5 | json billing | pass | ~0.4s | returned {"label":"support"} (no tool); label differs from billing example |

Compared to 2026-11-07 midnight (4/5): JSON Kigali still invents get_weather; joke no-tool regressed to send_email (was pass last night). Weather/archive still solid. Score 3/5.

Raw JSON per item: Mini ~/df-midnight/toolcheck-1.json … toolcheck-5.json
