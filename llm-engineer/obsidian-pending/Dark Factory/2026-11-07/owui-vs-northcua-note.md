# Compare note: Open WebUI Open Terminal vs NorthCUA (2026-11-06)
Draft for the computer-use spike decision. No installs tonight.

## Same problem
Both stacks need a model to ground screenshots into click actions. Wrong coordinate space = missed clicks.

## Coordinate spaces
- **NorthCUA Harness:** clicks on a 0–1000 normalised grid. Convert with `northcua_coords.py` (already in this folder and on the MacBook under `~/df-screengrounding/` from 2026-11-05) before scoring against pixel boxes from screengrounding.py (default 1280×800).
- **Open Terminal / OWUI demos:** pixel (or native screen) clicks. Local models still need an explicit system prompt for pixel vs normalised grids — research called this out as the same lesson as NorthCUA.

## Runtime shape
- **OWUI 0.13 + Open Terminal Docker:** UI + shared Linux desktop/browser beside chat; multi-model sub-agents; Git panel; approvals mode. ~4 GB Docker image with desktop. Fits the "self-hosted ChatGPT with a mouse" story.
- **NorthCUA-Nano:** a vision computer-use *model* (~6.3 GB Q4 with vision) you run under your own harness. No OWUI UI. Still awaiting yes to pull.

## Recommendation for first spike
Pick **one** stack first: OWUI + Open Terminal Docker on the MacBook (tonight's topic), with approvals on and SUBAGENTS_MAX caps. Hold NorthCUA-Nano pull until that spike has a written result, so we do not double-spend disk on two computer-use paths at once.

## What to measure on the OWUI spike
1. Can a local vision model (qwen3-vl:8b) complete one scripted click task with approvals?
2. Do sub-agent handoffs and approval prompts behave?
3. Latency and failure modes vs the NorthCUA coordinate stub's self_check expectations (conceptual compare only until NorthCUA is pulled).
