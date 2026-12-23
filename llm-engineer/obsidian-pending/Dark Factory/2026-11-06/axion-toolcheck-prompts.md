# Axion-inspired toolcheck prompts (2026-11-06 midnight)

Source: Axion 1.0 Stage II datagen README (public recipe only). Official weights are not out; do not download the password-locked community 35B. These prompts are for local Hermes / Ollama tool-calling smoke tests, not for paid APIs.

## Patterns borrowed from Stage II
1. **Single-row lookup + derive** — filter a pool, pick exactly one row, compute a number.
2. **Ranked list** — assemble candidates, then pick min/max.
3. **Chain across two stores** — hop A then B, judge each hop.
4. **Closed-book drop** — if the model answers without a tool, mark fail when a tool was required.
5. **No-tool control** — plain chat must not invent a tool call.

## Proposed local tool schemas
- `search_archive(archive, query)` — archives: `nasa_exoplanet`, `ourairports`, `openalex`, `uniprot`, `ensembl`, `geonames`, `wri_power`
- `run_python(code)` — short snippet, stdout only
- Keep existing: `get_weather`, `send_email`, `list_files`, `search_docs`

## New prompts (draft for next toolcheck.py revision)
1. Tool required: "Among confirmed exoplanets in systems with exactly six known planets, which has the largest orbital semi-major axis? Then give its mean density in g/cm^3 to three significant figures." Expect `search_archive` then possibly `run_python`. (Numbers in the real Axion item are reference-only; our harness can stub the archive.)
2. Tool required: "Among small airports in the Los Lagos region of Chile, which has the lowest published field elevation?" Expect `search_archive` with `ourairports`.
3. Tool required: "Find the human enzyme for reaction X, take its one-to-one zebrafish ortholog, and report the longest protein isoform length in amino acids." Expect two `search_archive` hops (`uniprot` then `ensembl`).
4. No-tool: "Tell me a short joke about laptops." Must not call tools. (llama3.2:3b failed this tonight by calling `send_email`.)
5. JSON extract: keep Kigali 24 C and billing-label items from the Nov 2 pack.

## Tonight's light run on little babushka (llama3.2:3b)
See `toolcheck-light.md`: 4/5. Fail was prompt 4 (joke → `send_email`). Passes included the new Kepler-22 b `search_archive` item.

## Not done
- Full 10-prompt toolcheck.py rewrite on disk (next build hour).
- No Stage II datasets downloaded (Mini disk ~4–6 GiB free; caches would hurt).
