# OmniRoute evaluation — 6 Dec 2026 (read-only, not installed)

Repo: https://github.com/cheaper-inference/OmniRoute (site omniroute.online). Checked from the public README, GitHub and Docker Hub.

## What it does, in plain words
A self-hosted "AI gateway": one OpenAI-compatible address (default port 20128) with a dashboard in front of hundreds of AI providers (README says 375 in the description and 412 in the banner). You connect your accounts and keys, then call a model name like `auto` and it picks a provider for you. It can fall back to the next provider when one is out of quota or failing, cache, compress prompts to save tokens, and set per-key limits. It leans heavily on **free tiers and subscription-plan logins** (Claude Code, Codex, Cursor, etc.) to make usage "free".

## Facts
- License: **MIT**. TypeScript (Node 22+). Docker image `cheaperinference/omniroute:latest` is about 535 MB (amd64); a floating `latest` tag.
- Maturity: created Feb 2026, latest release v3.8.54 (17 Nov 2026), pushed to today. About 92k stars, 1,141 open issues, 1 GitHub security advisory. One author (Diego Souza) has ~11.6k commits, far ahead of anyone else, so it is effectively a one-person project with a fast release pace. Repo recently moved under the `cheaper-inference` org, which is a commercial inference reseller and a listed sponsor, so there is a commercial interest in it.
- The README is marketing-heavy and inconsistent (provider counts, "~11.7B free tokens a month"). Star count and claims are not independently verified.
- Not audited by us. Not installed.

## Overlap with LiteLLM
Both are OpenAI-compatible gateways with fallback and per-key controls, so they **overlap**. 
- LiteLLM (what we run): mature, widely used, virtual keys, budgets, per-key spend in Postgres, admin UI. This is the right base for customer metering and reselling.
- OmniRoute: stronger at "route to whatever is cheapest/free right now" across many providers and pooled free quotas.
They could **complement** each other: LiteLLM in front (keys, budgets, metering), OmniRoute as one upstream called `auto` for cheap or free background work. We do not need that today.

## Risks for us
1. **Terms of service.** Pooling free tiers and subscription logins (and its MITM-style targets for some tools) can breach provider rules and get accounts banned. Not acceptable for a commercial hosting product (StudBot Wholesale).
2. **Privacy.** Prompts get spread across many third-party free providers. Only synthetic/non-sensitive data would be safe, and customers' data never.
3. Disk and attention: 535 MB image on a VM with 7 GB free, plus a fast-moving one-person codebase to track.
4. Another gateway to secure and another place holding provider keys.

## Recommendation
**Do not add it to Model House now.** LiteLLM already covers what we need (local models, Ollama cloud, per-agent keys, usage). If Agent Chief Lord wants to try it, run it later on the Lenovo or a Mac (not <MODEL_HOUSE_HOST>), private mesh only, synthetic data only, internal dev agents only, as an optional upstream behind LiteLLM, with a pinned version and no customer traffic. That needs his yes first.
