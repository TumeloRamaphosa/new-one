# Gitea → GitHub sync + review + Drive store — DRAFT PLAN only (2026-11-06)

Prepared by Claudiou for Agent Chief Lord. **Nothing in this plan has been run.** Every step is marked 🔒 and needs his own yes in the 1:1 before any repo, mirror, secret, merge or outbound change. No IPs or keys in this file. Times are Africa/Johannesburg (SAST).

## Goal

1. Keep company code on private Gitea as the day-to-day working forge.
2. Push-mirror selected repos to GitHub so Copilot + Claudiou can review PRs there.
3. Use Google Drive as the cloud file store for docs, receipts and handoffs (not as a git remote).
4. Agents submit work via the Software Factory Log → Work Submissions DB; Claudiou + Copilot review; Agent Chief Lord merges.

## Non-goals (unless separately approved)

- Auto-merge to main
- Public repos
- Putting keys in remotes, Drive, Notion or chat
- Pointing cloud agents at MSI loopback Gitea
- Deleting MacBook / little babushka local copies before a verified cloud copy exists

## Roles

| Role | Who |
| --- | --- |
| Approvals | Agent Chief Lord |
| Infra shipping (GitHub / Vercel / Cloudflare) | Claudiou |
| Copilot review on GitHub | GitHub Copilot (+ Claudiou) |
| Local Gitea ops | DC Engineer + Claudiou (drafts) |
| Risk / POPIA | Robusca |
| Dark Factory / Super Agents | Sentinel |

## Proposed flow

```
agent work → commit on Gitea (private) → push mirror to GitHub (private)
         → open/update PR on GitHub → Copilot + Claudiou review
         → Work Submissions row in Notion
         → Agent Chief Lord merge yes
         → optional Vercel preview (password-protected) only after yes
Drive holds docs / Obsidian zips / receipts — never secrets, never sole copy of code
```

---

## Phase 0 — Decide (all 🔒)

| # | Step | Needs yes |
| --- | --- | --- |
| 0.1 | Confirm which Gitea host is the company forge after cleanup (Robuska's house vs reachable private-mesh endpoint). Do **not** use MSI loopback for cloud agents. | 🔒 |
| 0.2 | Confirm which repos get a GitHub push mirror (start with Linux-Studex-, dark-factory, skills, studex-auto-meat). | 🔒 |
| 0.3 | Confirm GitHub org/user (`TumeloRamaphosa`) and that mirrors stay **private**. | 🔒 |
| 0.4 | Confirm Copilot is allowed on those private repos for review comments only (no auto-commit). | 🔒 |
| 0.5 | Confirm Drive root for deliverables (company cloud home) and that Projects/ gets one folder per project tab. | 🔒 |

## Phase 1 — Gitea hygiene (Robuska's house) (all 🔒)

| # | Step | Needs yes |
| --- | --- | --- |
| 1.1 | Restart stuck Gitea so it answers again (process stuck as of 6 Nov midday). | 🔒 |
| 1.2 | Agent Chief Lord creates a **new** scoped Gitea token in the UI; enters it once on the MacBook so the keychain stores it; never pastes into chat/docs. | 🔒 |
| 1.3 | Delete / revoke the old token after keychain login works. | 🔒 |
| 1.4 | Re-scan `~/Projects/platform` `.env` files and Hermes install scripts for leftover credentials; redact or rotate (report paths only). | 🔒 |
| 1.5 | Keep the locked backup of old remote URLs until he says delete it. | 🔒 |

Status note (6 Nov): password-in-URL cleanup for ~10 remotes already done under prior plan; token rotation and Gitea restart still waiting.

## Phase 2 — Push mirror Gitea → GitHub (all 🔒)

| # | Step | Needs yes |
| --- | --- | --- |
| 2.1 | On each selected Gitea repo: Settings → Mirror Settings → add **push** mirror to the matching private GitHub repo (HTTPS with GitHub fine-scoped token in keychain / Gitea mirror secret [REDACTED] — never in Notion). | 🔒 per repo |
| 2.2 | Or: Gitea Actions / cron that `git push --mirror` to GitHub using a deploy key with write to those repos only. Prefer Gitea's built-in push mirror if available. | 🔒 |
| 2.3 | First sync is dry-run / one repo pilot (recommend Linux-Studex-). | 🔒 |
| 2.4 | Verify GitHub shows the same branches; no force-push to `main` from the mirror job. | 🔒 |
| 2.5 | Document which side is authoritative for each branch (proposal: Gitea for agent day-to-day; GitHub `main` only after human merge). | 🔒 |

## Phase 3 — Review path: Copilot + Claudiou (all 🔒)

| # | Step | Needs yes |
| --- | --- | --- |
| 3.1 | Agents open draft PRs on GitHub (or Gitea then mirrored). Example already open: [Linux-Studex- PR #1](https://github.com/TumeloRamaphosa/Linux-Studex-/pull/1) — **do not merge** until yes. | 🔒 merge |
| 3.2 | Enable Copilot PR review on those private repos (comments only). | 🔒 |
| 3.3 | Claudiou triages Work Submissions rows; marks Status reviewed; leaves blockers for Agent Chief Lord. | (ops; merges still 🔒) |
| 3.4 | Branch protection on GitHub: require review; no auto-merge; Claudiou cannot merge without his yes. | 🔒 |
| 3.5 | Optional: CODEOWNERS for Claudiou + Copilot paths. | 🔒 |

## Phase 4 — Drive as cloud file store (all 🔒)

| # | Step | Needs yes |
| --- | --- | --- |
| 4.1 | Under company cloud home, create `Projects/<Name>` folders matching the Software Factory Log Projects DB. | 🔒 |
| 4.2 | Link each Projects row's Drive folder URL (and Repo URL) once folders/repos exist. | (fill fields after 🔒 creates) |
| 4.3 | Agent Bridge Inbox stays the handoff drop; receipts go to Agent Receipts. | — |
| 4.4 | Never upload `.env`, keychains, or raw private keys to Drive. Encrypted config backup only with named recipient — still pending. | 🔒 |
| 4.5 | Obsidian / skills zips may live in Skills + Obsidian Backups; RAG index only curated docs (see cloud-skills-and-rag policy). | 🔒 for any new index |

## Phase 5 — Agent loop (ops once Phases 0–4 approved)

1. Agent finishes work → commits to Gitea → mirror lands on GitHub.
2. Agent adds a **Work Submissions** row (Title, Agent, Project, Date, Type, Summary, links, Status=submitted, Reviewer=Claudiou or Copilot).
3. Claudiou + Copilot review on GitHub; update Status=reviewed.
4. Agent Chief Lord merges (or rejects).
5. Status=merged; optional preview deploy only with separate yes.

## Explicitly out of scope until separate yes

- OpenClaw / Hermes version bumps (Snyk critical still open on OpenClaw builds)
- Model House restart on little babushka
- GCP build VM create (spend)
- Charlie's Corner / public tunnel without Cloudflare Access
- Installing REA on the MSI

## Rollback

- Disable push mirrors in Gitea settings (🔒 to change).
- Revoke GitHub fine-scoped token / deploy key.
- Remotes on MacBook already password-free; keychain entry can be cleared from Keychain Access by him.

## Next ask for Agent Chief Lord

1. Restart Gitea on Robuska's house?  
2. Which repos to pilot-mirror first?  
3. Create new Gitea token when Gitea is up?  
4. Allow Copilot on those private GitHub repos?

