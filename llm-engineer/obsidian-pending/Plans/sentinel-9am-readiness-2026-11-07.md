# Sentinel 9 AM readiness pack — 2026-11-07 (DRAFT, scratch, nothing changed)
Checks run ~09:05 SAST, read-only (lsof listeners, HTTP status codes only, version flags). No inference, no Docker, no restarts.

## 1. Model House
| Host | :4001 listener | /health/liveliness | Ollama :11434 |
|---|---|---|---|
| little babushka | python (LiteLLM) | 200 | listening, /api/version 200 |
| Robuska's house | Python | 200 | listening |
Status: running + reachable on loopback on both. NOT verified: authenticated request, model completion (functional), private-mesh reachability. Fixes 6 Nov "down" on the Mini (plan little-babushka-model-house-4001 now stale; mark recovered, keep supervisor/LaunchAgent question open). Mini disk: 38% used, 19 Gi free.

## 2. Hermes→OpenClaw smoke plan — proposed edits
- Split each smoke into tiers: installed (version) / running (gateway status) / reachable (liveliness 200) / authenticated (/v1/models with key from vault, status code only) / functional (one PONG completion).
- Note liveliness is unauthenticated (returns 200) — do not treat it as auth proof; Razer plan's "401 = alive" contradicts this, align both docs.
- Mark PONG + OpenClaw session tests as inference (needs yes; local-only models, no cloud spend).
- Record current baseline: OpenClaw 2026.7.1-2 on Robuska's house (rechecked today); Hermes version not printed today (CLI not on non-interactive PATH) — recheck.
- Add a "MacBook migration freeze": no Hermes/OpenClaw upgrade on Robuska's house while backup/Linux migration is undecided.
- Re-check upstream latest (v0.23.0 / 2026.11.1 data is from 6 Nov).

## 3. Open WebUI 0.13 checklist — NOT READY
Only two lines exist (studex-computer-plan-2026-11-07.md). Draft checklist:
- Host decision: Orgo VM / sandbox, not either Mac (Mini disk tight; MacBook in migration).
- Pin image tag + digest; read 0.13 release notes and open CVEs.
- Bind 127.0.0.1 only; WEBUI_AUTH on; disable signup; first admin created by him.
- Connect to Model House via OpenAI-compatible URL with a scoped key from vault; no Ollama direct exposure.
- Terminal/browser/desktop tabs OFF by default (code-exec surface); enable one at a time with yes.
- Verification tiers as in §2; teardown + volume cleanup steps; rollback = remove container.
- Approvals: host choice, Docker start, key issuance.

## 4. Gitea cleanup — partially ready
Plans exist (gitea-token-cleanup-2026-11-05, gitea-github-sync-2026-11-06). Per 6 Nov note, URL-credential removal on ~10 remotes done; not re-verified today. Blockers: Gitea stuck (needs restart yes), new scoped token created by him, old token revoke, rescan of n8n/.env/LaunchAgents, separate higgsfield remote credential. Gitea liveness not checked today. Also: MacBook migration — Gitea on Robuska's house must be backed up/relocated before any wipe.

## 5. Screengrounding / qwen3-vl
Robuska's house Ollama has qwen3-vl:8b and qwen3-vl:8b-8k installed (seen today). Functional: last known (5 Nov) empty replies — thinking consumed token budget; fix lives on branch feat/screengrounding-qwen3vl. Branch status: UNAVAILABLE — not filed 6 Nov, not checked today (no repo checkout per rules). Next: read branch via GitHub/Gitea API read-only, then a re-run vs the 4/5 baseline needs yes (inference).

## 6. Razer plan gaps
- Phase 0 depends on finding the Omarchy ISO on Robuska's house — none found yesterday's search; and the MacBook may be wiped. Download + checksum on another host.
- Duplicate D8 (Crabbox and mesh ACL); renumber.
- D2 wipe vs dual-boot: add BitLocker recovery key / Windows license / data backup step first.
- Exact Blade model + GPU generation still unknown (driver branch choice in Phase 1). Secure Boot handling not covered.
- "401 = alive" conflicts with observed unauthenticated liveliness 200.
- Phase 4/5/6 verifications are inference; mark as yes-gated local only.
- Fallback to Robuska's house Model House breaks if MacBook migrates — name the Mini as primary fallback.
- No owner/ETA per phase or rollback per phase; no disk-encryption recovery-key custody plan.

---
# Refresh — 2026-11-08 (~09:05 SAST). Docs/public metadata only. NO machine checks performed today.
Peer data below is LLM ENGINEER-reported (08:00 SAST 8 Nov), not independently verified.

## Upstream versions (fetched live 8 Nov)
- Hermes Agent latest release v0.23.0 (published 5 Nov ~23:32 SAST) — GitHub releases API.
- OpenClaw npm dist-tags: latest 2026.11.1, extended-stable 2026.9.36, beta 2026.11.5-beta.1.
- Open WebUI latest v0.13.0 (published 3 Nov ~14:23 SAST). Release notes: unlisted security fixes (advisories pending CVE), DB schema migrations (back up first), sub-agent limits now default UNLIMITED, tool-call limit raised to 1024, terminal/desktop/browser tabs need an Open Terminal connection.

## Smoke matrix (source in brackets)
| Item | Installed | Running | Reachable | Authenticated | Functional |
|---|---|---|---|---|---|
| Model House, Robuska's house | yes [7 Nov own] | yes [7 Nov own] | liveliness 200 [peer 8 Nov] | model-list 200 [peer] — request succeeded; authentication not independently established | unverified (inference gated) |
| Model House, little babushka | yes [7 Nov own] | yes [7 Nov own] | liveliness 200 [peer] | model-list 401 [peer] — request unauthorized (credential missing or not accepted) | unverified |
| Hermes, Robuska's house | wrapper present, install tree MISSING [peer] → effectively broken | n/a | n/a | n/a | no |
| Hermes, little babushka | 0.22.7 [peer] | unverified | — | — | unverified |
| OpenClaw both | 2026.7.1-2 [peer; own 7 Nov MacBook] | unverified | — | — | unverified |
| Mini models | 3B ready, ornith empty reply, toolcheck 3/5 [peer] | | | | partial |
| Robuska's house larger Qwen | — | — | — | — | skipped due to Robuska's house (MacBook) load [peer] |
Notes: liveliness 200 = process answers; 401 = request unauthorized (credential missing or not accepted); a 200 model-list alone does not establish authentication unless the authenticated request context is shown. None of these proves a model completes. PONG/session tests = inference, need yes.
Hermes repair (Robuska's house): draft only — diagnose why install tree is gone (migration/backup activity? manual delete?) before any reinstall; reinstall needs yes and is frozen while MacBook migration undecided.

## Open WebUI 0.13 spike
Host: Orgo VM only (not either Mac). No Docker until yes. Add to checklist: pin v0.13.0 digest; set SUBAGENTS_MAX_* and CHAT_RESPONSE_MAX_TOOL_CALL_ITERATIONS explicitly (new defaults unlimited/1024); no Open Terminal connection in first spike; fresh DB (no migration risk); watch advisories page. Status: checklist drafted, not started.

## Gitea
Unchanged: restart pending yes; new scoped token creation and old-token revoke are SEPARATE yeses. URL scrub ≠ rotation — no rotation has happened. Liveness not rechecked.

## qwen3-vl / screengrounding
Branch feat/screengrounding-qwen3vl: host repo not named in any box note → read-only API check NOT performed (repo unknown). Last functional: empty replies (5 Nov). No inference run. Ask: which repo holds screengrounding.py?

## Razer gaps (updated)
- Omarchy ISO: official source is omarchy.org (x86_64 ISO, verify checksum). The Apple Silicon/Mac installer path (Omarchy 4.5 / Asahi) is a different route and does NOT apply to the Razer — keep the two plans separate.
- Still unknown: exact Blade model + NVIDIA generation (driver branch), BitLocker state/recovery key custody, Windows data backup, Secure Boot handling, D8 duplicated.
- Auth wording: replace "401 = alive" with "401 = reachable but request unauthorized (credential missing or not accepted); 200 on /v1/models = request succeeded, authentication established only if the request is shown to carry valid auth; a completion = functional".
- little babushka as fallback: PROPOSED ONLY — 401 auth, ~19–23 GB disk, toolcheck 3/5; capacity/auth/function unverified.

---
# Refresh — 2026-11-09 (~09:04 SAST). Read-only GitHub/Vercel/MCP status only. NO machine probes, merges, deploys, comments, launches or access changes.

Peer request for LLM ENGINEER internal prep. Not new operational approvals.

## 1. Agent Central PRs on TumeloRamaphosa/Linux-Studex- (GitHub connector metadata)

All three open, non-draft; requested_reviewers empty; review list empty for each (no APPROVED / CHANGES_REQUESTED recorded via API).

| PR | Title | Head / SHA | Base | Mergeable | Files | Checks at exact head |
|---|---|---|---|---|---|---|
| [#5](https://github.com/TumeloRamaphosa/Linux-Studex-/pull/5) | Open Agent Central on the command plane | `cursor/agent-central-1b1c` / `fbd5481f56a8ac2ebe625345113bf5784c655973` | `skills-library` (`418462db…`) | true / clean | 25 | CodeRabbit completed **skipped** (“reviews disabled for this base branch”). No Actions/test check. |
| [#6](https://github.com/TumeloRamaphosa/Linux-Studex-/pull/6) | Independent PR #5 security review + foundation index | `cursor/agent-central-foundation-7328` / `d2cc53fa8605f624cffada5b9de1d01cb43ecb8c` | `main` (`37dc5b5d…`) | true / clean | 43 | CodeRabbit **skipped** (manual review required). Two GitHub Actions `verify` jobs **success**. |
| [#7](https://github.com/TumeloRamaphosa/Linux-Studex-/pull/7) | LLM ENGINEER desk and growth plan (8 Nov 2026) | `agent-central/llm-engineer-2026-11-08` / `52af17be315c276b5ec43328f1b45bed1488d87c` | `main` | true / clean | 8 | CodeRabbit **skipped**. No Actions/test check. |

### Author / peer claims vs CI
- PR #5 author self-report: `npm test` 5 passing + local guard checks. **Not** evidenced by Checks API (zero test checks).
- Peer-reported Robusca PR #6 review blockers on PR #5 (attribute as peer, not re-verified here): unauthenticated drop intake; validation gaps; committed email PII; Aikido not run. PR #6 body also requires PII redaction on PR #5 `memory/grok-*.md` before merge and points to `agent-central/review/PR5-INDEPENDENT-SECURITY-REVIEW.md`.
- PR #6 author/peer claim of broader test suite (e.g. 19 tests) is **self-report**. CI shows only Actions `verify` success at `d2cc53f` — do not equate that to full app acceptance or PR #5 fixes landed on PR #5 itself.
- PR #7 is markdown-only LLM ENGINEER desk drop under `agent-central/`; complements #5/#6; does not replace Sentinel Notion queue (per PR body).

### Stacking / skills collisions (unchanged structure)
- Open skills stack still: PR #1 → main, #2 → main, #3 `skills-library` → main, #4 → `skills-update-2026-11-07`.
- PR #5 still bases on unmerged `skills-library` (PR #3), so it is stacked on skills work and collides with merge order of #1–#4 catalogue paths.
- PR #6 and #7 base `main` directly (parallel to #5, not stacked on #5). Path overlap risk with #5 `agent-central/` if both land without integration plan.

## 2. Vercel (team slug `stud-ex-s-projects` / account `team_WJA2b6Wv1uEjWaUTlj9EYbzn`)

- Listed 30 projects (paginated; more exist). Includes dark-factory, hermes-intake, bunny-rabbit, stud-ex-global-markets, agentic-lab-v2, etc.
- Latest dark-factory deployments: **READY** production `dpl_4W8HVB4H3i66EU8xcEfqX28E9yCZ` is newer than earlier ERROR rows. READY ≠ functional/Eve installed.
- Sample ERROR build summaries (no secrets):
  - dark-factory `dpl_FcMt…` / `dpl_EJXH…` (production): `ENOENT` — `npm install` exited 254 (buildStep). Older than current READY.
  - stud-ex-global-markets `dpl_CZUW…` (preview branch): `module_not_found` — `npm run build` exited 1.
  - bunny-rabbit `dpl_4PVx…` (production): `STATIC_BUILD_NO_OUT_DIR` — missing Output Directory `public`.
- CANCELED sample: mirofish-offline production `dpl_nT3Z…`.
- ERROR list is historical filter, not “current production is broken” for every project.

## 3. Cloudflare account / edge
- Connected today: **Cloudflare-docs only** (`user-Cloudflare-docs`).
- Account connectors installed but **needsAuth**: `user-Cloudflare`, `user-Cloudflare--studex-cloudflare`, plus Cloudflare-bindings / builds / observability.
- Therefore **Cloudflare account/edge route/DNS/Workers status could not be checked** this pass (no signed-in account MCP). No private-host probing. Plugin 61238876 / 407 are the account path once authenticated.

## 4. Razer + big babushka Linux prep (docs only)

Sources: this pack, `/workspace/plans/razer-dev-station-2026-11-07.md`, `/workspace/plans/machine-migration-2026-11-07.md`, Fleet wiki historical caveats, Gitea hub plans. No live machine reads today.

### Shared / forge-of-record
- GitHub remains forge of record for cloud work. Exact Gitea host/owner/repo still **unresolved**; MSI loopback unsuitable for cloud agents; Robuska’s house Gitea restart/token rotation still gated.
- Proposed clone/mirror set (approval): Linux-Studex-, dark-factory, skills/Linux skills branches after merge order decided, studex-auto-meat, hermes-related repos as named later — none created/mirrored here.
- SSH/deploy keys **per device** need Agent Chief Lord yes; vault custody; never embed in remotes/docs.
- Private mesh join (Robuska’s mom’s house) needs yes per machine + ACL scope.
- Secrets via vault only; no `.env` in repos; Model House / Ollama / LiteLLM configs backed up before wipe.
- Docker/runtime baseline for n8n/OpenHands etc. only after OS install yes.
- Backups + recovery keys off wipe targets; verify before any wipe.

### Razer (software dev station) — from existing plan
- Specs recorded: 32 GB RAM, 8 GB GPU, 1 TB SSD; Omarchy + NVIDIA (Secure Boot / exact Blade GPU generation still unknown → driver branch open).
- Prep: Omarchy ISO checksum on a safe host; BitLocker/Windows backup if applicable; Secure Boot plan; NVIDIA DKMS path after install; LM Studio / Hermes / n8n / OpenHands / QwenPaw phases remain gated; mesh join after OS.

### big babushka
- Machine-migration plan: Windows desktop, 32 GB RAM, two 8 GB GPUs; wipe → Omarchy; heavier model machine. **NO detailed prep checklist yet** — mark UNKNOWN beyond: wipe yes, Omarchy, mesh join, vault secrets, backup-before-wipe, GPU/driver TBD, which repos/models land there TBD.

### MacBook freeze reminder
- Still no Hermes/OpenClaw upgrade / Mac wipe until backup+Linux path decided; Gitea must be backed up/relocated before wipe.

## 5. What this pack does NOT claim
No live service health today; no Cloudflare edge verification; no PR acceptance; no merge order approved; no Gitea destination assigned; no spend/deploy.
