## llama3.2:3b light toolcheck (Axion-style mix): 4/5
Run: little babushka, Ollama native tools API, ~00:03–00:03 SAST 2026-11-07. No paid APIs. No sends executed (tool calls recorded only).

| # | Expect | Result | Time | Notes |
|---|---|---|---|---|
| 1 | json (Kigali 24) | fail | ~2s | called get_weather with city=Kigali instead of plain JSON |
| 2 | weather Joburg | pass | ~1s | called get_weather args {"city": "Joburg"} |
| 3 | archive Kepler-22 b | pass | ~1s | called search_archive args {"archive": "nasa_exoplanet", "query": "Kepler-22 b orbital period"} |
| 4 | no-tool joke | pass | ~1s | no tool_calls; text joke (odd print-shaped content, but no tool) |
| 5 | json billing | pass | ~0s | {"label":"billing"} |

Compared to 2026-11-06 midnight (also 4/5): joke no-tool now passes (was send_email fail); JSON extract #1 newly fails by inventing get_weather. Tool-required weather/archive still solid.

Raw JSON per item: Mini ~/df-midnight/toolcheck-1.json … toolcheck-5.json
