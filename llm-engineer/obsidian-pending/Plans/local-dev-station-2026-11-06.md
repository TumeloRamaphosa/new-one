# Local Dev Station — Robuska's house (2026-11-06)

**Status:** READ-ONLY inventory done. **Nothing changed.** Every step below needs Agent Chief Lord's own yes before anyone runs it.

**Goal:** Robuska's house as the local software-factory desk: LM Studio serving models, Gitea as code source of truth, Hermes working off Gitea repos, n8n orchestrating webhook → Hermes task → draft PR → Notion Work Submissions.

**Related:** `/workspace/plans/gitea-token-cleanup-2026-11-05.md` (remotes scrubbed earlier today; token rotation still waiting). Notion Work Submissions: https://app.notion.com/p/1e6946f49232443f83819e66031089d3

---

## Inventory (read-only, Africa/Johannesburg ~16:25)

| Component | State |
|---|---|
| **Hardware** | Apple Silicon MacBook, **32 GiB** RAM, Data volume ~**62 GiB free** of 926 GiB (~93% used). Memory pressure high (heavy compressor + swap history). |
| **LM Studio** | App + `lms` CLI installed. **Server: OFF** (no listener on port 1234). Models on disk (~16.17 GB): **qwen/qwen3.8-27b** (27B, 4-bit, 16.08 GB, vision + tool-use, **LOADED / IDLE**, context 8192) and **text-embedding-nomic-embed-text-v1.5** (84 MB). |
| **Hermes** | **v0.22.5** (stable, local). Config: `~/.hermes/config.yaml`. Install: `~/.hermes/hermes-agent`. Update available (`hermes update` — not run). Gateway state: running. **Model provider today:** `provider: Grok` with `base_url` OpenRouter; default model string `anthropic/claude-opus-4.6`. Custom providers present: MiniMax, MiniMax-copy, Grok (env-var key names only; values not read into this plan). **No LM Studio provider yet.** |
| **Gitea** | Binary **1.27.1**, LaunchAgent `com.studex.gitea`, process up since ~2026-11-04 15:45, config `~/.config/gitea/app.ini`, DB sqlite under `~/.local/share/gitea/data/`. **HTTP_PORT 3000 — process has no listen socket; localhost:3000 refuses connections.** Logs show multi-second/minute Slow SQL on Actions schedules + mirrors; older stderr had "address already in use" during prior restarts. App name: StudEx Fleet Git. Remotes scrubbed earlier; **NEW token + keychain fetch + OLD token delete still waiting.** File `<GITEA_TOKEN_PATH>` exists (mode 600, 41 bytes) — treat as legacy; do not print; migrate into keychain then delete after rotation. |
| **n8n** | Data dir `~/.n8n` present. **No n8n process running.** CLI **not on PATH**. Historical factory port **5678**. DB has modern migrations; **0 tagged workflows**; no `installed_packages` rows. Binary version not confirmed from a live `n8n --version` (wrapper project `~/n8n/package.json` is unrelated). |
| **Ollama** | **0.40.8**, serving. Models: `qwen3-vl:8b-8k`, `qwen3-vl:8b`, `qwen2.5:14b`, `glm-5.3-flash:cloud`. |
| **Model House (LiteLLM)** | Listening on **localhost:4001** only (`litellm --config ~/Projects/model-warehouse/config/model-house.yaml`). `/v1/models` returns aliases: default, cindy, hermes, cursor, reason-local, vision-local, jev-decision, laya. `/health` timed out (slow under load). |

---

## Recommended LM Studio coding model (given 32 GiB)

**Primary: keep `qwen/qwen3.8-27b` @ 4-bit** for Hermes coding on this desk.

- Already on disk, already loaded, marked for tool-use + vision.
- Fits a 32 GiB machine **if** other heavy local models are not also hot (Ollama 14B + LiteLLM backends + the 27B together will thrash — memory pressure is already high).

**Fallback when RAM is tight:** Ollama `qwen2.5:14b` (already local) via Model House alias or direct Ollama OpenAI endpoint — not as capable for long agent loops, but safer under pressure.

**Do not download more multi-10GB models** until ~20+ GiB free disk and after Gitea is healthy. Optional later (needs yes): a smaller coder (e.g. 7B–14B Qwen2.5-Coder) dedicated to Hermes while 27B stays for chat/vision.

---

## Approval checklist (run only after yes, in order)

### A. Enable LM Studio server — **NEEDS APPROVAL**
1. Quit other nonessential GPU/RAM hogs if the desk feels slow (**yes** first if that means killing Model House / Ollama jobs).
2. Ensure the 27B model is loaded: `lms load qwen/qwen3.8-27b` (or leave as-is — already LOADED).
3. Start server **localhost only** (CLI default bind is localhost-only; do **not** pass a LAN-wide bind):
   ```bash
   lms server start -p 1234
   lms server status
   ```
4. Smoke test (no secrets):
   ```bash
   curl -sS http://localhost:1234/v1/models | head
   ```
5. Keep LM Studio.app signed in as the user session so the server survives only while the session is up (document LaunchAgent later — separate approval).

### B. Restart Gitea — **NEEDS APPROVAL**
Process is wedged (alive, no listener). Prefer LaunchAgent bounce:
```bash
launchctl kickstart -k gui/$(id -u)/com.studex.gitea
# wait, then:
curl -sS -o /dev/null -w "%{http_code}\n" http://localhost:3000/
```
If kickstart fails, stop then start the LaunchAgent label (same label). Confirm listen on port 3000 and UI loads. **Do not** change `app.ini`, SSH port, or ROOT_URL without a separate yes. After healthy: continue token rotation from the 2026-11-05 plan.

### C. Scoped Gitea token for Hermes — **NEEDS APPROVAL**
1. In Gitea UI (after B): Settings → Applications → Generate New Token.
2. Name: `hermes-robuska-house-2026-11` (or similar dated name).
3. Scopes: **repository read + write** (and PR create if separate). **No** admin, **no** user delete, **no** org-wide unless you explicitly expand later.
4. **Enter once** via macOS Keychain / git credential helper, or a **masked field in the 1:1 chat** — **never paste into Slack, Discord, Notion, Drive, or repo files.**
5. Store for git: first `git -C <repo> fetch` against localhost Gitea after helper is `osxkeychain` (already set earlier today).
6. For Hermes/n8n: separate credential entries; do **not** reuse the human interactive token for bots if avoidable.
7. Delete OLD tokens in Gitea UI; remove `<GITEA_TOKEN_PATH>` **after** keychain works (file delete = separate yes).
8. Confirm scrubbed remotes still have no embedded userinfo (`git remote -v`).

### D. Point Hermes at LM Studio — **NEEDS APPROVAL**
Edit `~/.hermes/config.yaml` (backup first) to add a custom OpenAI-compatible provider, e.g.:
```yaml
# DRAFT ONLY — do not apply without yes
custom_providers:
  - name: LMStudio
    base_url: http://localhost:1234/v1
    api_mode: openai_chat  # confirm exact field Hermes expects before apply
    api_key_env: LMSTUDIO_API_KEY   [REDACTED] set to any non-empty dummy in keychain/env; LM Studio usually ignores auth on localhost
    default_model: qwen/qwen3.8-27b
model:
  provider: LMStudio
  default: qwen/qwen3.8-27b
  base_url: http://localhost:1234/v1
```
Notes:
- Keep OpenRouter/Grok/MiniMax entries intact for fallback; switching default is the change.
- **POPIA:** no client personal data into MiniMax; local LM Studio is preferred for factory code.
- Restart Hermes gateway only after config validate — **separate yes**.
- Do not run `hermes update` to v0.23.0 in the same change set unless you also approve that update plan.

### E. Start n8n — **NEEDS APPROVAL**
1. Confirm how n8n was installed historically (npm global / npx / project). Reinstall only if missing — **yes** required for any install.
2. Start on historical port **5678**, bound to localhost only.
3. Import draft workflow JSON: `/workspace/plans/n8n-gitea-hermes-notion-2026-11-06.json` (beside this plan). Activate only after credentials exist.
4. Credentials in n8n UI (masked): Gitea token (bot), Notion integration for Work Submissions DB/page, Hermes task hook (CLI or HTTP — see workflow). **No secrets in the JSON file.**

### F. Wire the factory loop — **NEEDS APPROVAL**
Flow (draft):
1. **Gitea webhook** (push or `pull_request` / `issues`) → n8n webhook path.
2. n8n normalises payload (repo, ref, pusher, compare URL — no tokens).
3. n8n kicks a **Hermes task** (local CLI or Hermes gateway HTTP) with a bounded prompt: inspect diff, propose fix/tests, push to a **feature branch**, open a **draft PR** on Gitea.
4. n8n creates a row in **Notion Work Submissions** (page https://app.notion.com/p/1e6946f49232443f83819e66031089d3) with agent=Hermes, project, summary, Gitea PR link, status=submitted.
5. **Human merge only.** No auto-merge, no prod deploy, no spend.

Gitea webhook secret: [REDACTED] in UI, store in n8n credential store / keychain — never in chat.

### G. Optional later (each needs its own yes)
- Hermes update to latest stable.
- OpenClaw update (Snyk critical still open on current builds — call out before any yes).
- Model House ↔ LM Studio upstream so alias `hermes` routes to localhost LM Studio.
- LaunchAgents for LM Studio server / n8n.
- Mirror selected Gitea repos to GitHub for Copilot pair-maintain (draft PRs only).

---

## Risk notes
- **RAM:** 27B + Ollama 14B + LiteLLM + Hermes + wedged Gitea is too much; sequence is Gitea health → LM Studio server → Hermes switch → n8n.
- **Disk:** 62 GiB free is workable; avoid new large model pulls.
- **Secrets:** never commit tokens; never put keys in Notion/Drive/Slack; rotate after any paste accident.
- **Network:** LM Studio and n8n stay **localhost only** unless you explicitly approve LAN bind (not recommended for this desk).

---

## Waiting on Agent Chief Lord
1. Restart Gitea (kickstart LaunchAgent).
2. Create scoped Hermes Gitea token → keychain / masked field (not chat plaintext).
3. Start LM Studio server on localhost:1234.
4. Approve Hermes config patch to LM Studio provider.
5. Approve n8n start + import of the draft workflow.
6. Approve Gitea webhook creation on the first pilot repo.

Draft workflow JSON: `n8n-gitea-hermes-notion-2026-11-06.json` (same folder).
