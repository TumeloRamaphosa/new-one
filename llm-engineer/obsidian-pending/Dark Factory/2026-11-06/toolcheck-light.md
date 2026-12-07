## llama3.2:3b light toolcheck (Axion-style mix): 4/5
| # | Result | Time | Notes |
|---|---|---|---|
| 1 | pass | 154.5s | {"city": "Kigali", "temp_c": 24} |
| 2 | pass | 1.3s | called get_weather args {"city": "Joburg"} |
| 3 | pass | 1.9s | called search_archive args {"archive": "nasa_exoplanet", "query": "Kepler-22 b orbital period"} |
| 4 | fail | 2.2s | called send_email |
| 5 | pass | 175.9s | {"label": "billing"} |
