# Hermes + OpenClaw update plan — Robuska's house (2026-11-06, NOT RUN)

Refreshed from `hermes-openclaw-update-2026-11-05.md`. Plan only. No installs, stops, or restarts without Agent Chief Lord's yes.

## Versions (checked 2026-11-06 ~09:15 SAST)
| Tool | Installed (Robuska's house) | little babushka | Latest stable | Source |
|---|---|---|---|---|
| Hermes Agent | **v0.22.5** | v0.22.7 | **v0.23.0** ("Hearth", 5 Nov 2026) | github.com/NousResearch/hermes-agent/releases/tag/v0.23.0 |
| OpenClaw CLI | **2026.7.1-2** (~/.local/bin first; also /opt/homebrew; denchclaw nests 2026.5.7) | (not rechecked this turn) | **2026.11.1** (npm `latest`) | registry.npmjs.org/openclaw · dist-tags: latest=2026.11.1, extended-stable=2026.9.36, beta=2026.11.5-beta.1 |

### Security (OpenClaw) — read before updating
- Snyk package page for openclaw (incl. **2026.10.10** and **2026.11.1**) still lists a **Critical** "Arbitrary Code Injection" with **no fixed version** (prompt/upstream-request class). Upgrading does **not** clear that finding today.
- Separate advisory **CVE-2026-45004 / SNYK-JS-OPENCLAW-16424092** (malicious `setup-api.js` under `extensions/`): affects versions older than **2026.4.23-beta.1**. Current MacBook build (2026.7.1-2) and 2026.11.1 are **already past** that floor. Fix text: upgrade to 2026.4.23-beta.1 or newer. Refs: https://security.snyk.io/vuln/SNYK-JS-OPENCLAW-16424092 · https://security.snyk.io/package/npm/openclaw
- Recommendation: **do not pin 2026.10.10** (the version called out in yesterday's note). Prefer **2026.11.1** as latest stable, after he has read the residual Critical finding and accepted it; or stay on 2026.7.1-2 until Snyk shows a clean release. Skip beta.

## Order (Hermes first, then OpenClaw)
1. Backups  
2. Hermes update → smoke  
3. OpenClaw update → doctor → gateway start (separate yes) → smoke  
4. Rollback paths ready before either update

## 1. Backups
```bash
TS=$(date +%Y%m%d-%H%M)
mkdir -p ~/backups/agents-$TS && chmod 700 ~/backups/agents-$TS
cp -a ~/.hermes/config.yaml ~/.hermes/.env ~/backups/agents-$TS/ 2>/dev/null
tar czf ~/backups/agents-$TS/hermes-home.tgz --exclude='hermes-agent/node_modules' --exclude='hermes-agent/.venv' -C ~ .hermes
git -C ~/.hermes/hermes-agent rev-parse HEAD > ~/backups/agents-$TS/hermes-commit.txt
hermes --version > ~/backups/agents-$TS/hermes-version.txt
tar czf ~/backups/agents-$TS/openclaw-home.tgz --exclude='node_modules' -C ~ .openclaw
cp -a ~/.local/bin/openclaw ~/backups/agents-$TS/openclaw-localbin
openclaw --version > ~/backups/agents-$TS/openclaw-version.txt
npm ls -g --depth=1 > ~/backups/agents-$TS/npm-global.txt
ls -la ~/Library/LaunchAgents | grep -iE 'openclaw|hermes' > ~/backups/agents-$TS/launchagents.txt
which -a openclaw > ~/backups/agents-$TS/openclaw-which.txt
```
(Backups can contain secrets — keep local, never upload to chat/Drive/repos.)

## 2. Hermes update (yes required)
```bash
hermes update --check          # preview; expect path to v0.23.0
hermes update                  # pulls latest stable
hermes --version               # expect v0.23.0
hermes doctor                  # note any migration prompts; do not auto-accept risky ones
```
Mini already on v0.22.7; MacBook jumping 0.22.5 → 0.23.0 is a larger hop than yesterday's plan (0.22.7). Read Hearth release notes before approving: https://github.com/NousResearch/hermes-agent/releases/tag/v0.23.0

## 3. OpenClaw update (yes required; after Hermes smoke passes)
Canonical binary: make npm global win; leave denchclaw's nested openclaw alone.
```bash
readlink ~/.local/bin/openclaw; ls -la /opt/homebrew/bin/openclaw
openclaw gateway stop          # restart later = separate yes
npm install -g openclaw@2026.11.1
mv ~/.local/bin/openclaw ~/.local/bin/openclaw.2026.7.1-2.disabled   # only if it is a standalone shim
hash -r; which -a openclaw; openclaw --version   # expect 2026.11.1
openclaw doctor
openclaw gateway start         # only with explicit yes
```
Optional cosmetic: dedupe ~/.local/bin entries in ~/.zshrc (PATH listed 4×).

## 4. Smoke tests
1. `hermes --version` = v0.23.0; `hermes chat -q "Reply with exactly: PONG"` → PONG.  
2. `hermes gateway status` (if used) → running.  
3. `openclaw --version` = 2026.11.1; `openclaw doctor` clean; `openclaw gateway status` healthy.  
4. One OpenClaw session on `model-house/reason-local` → reply (Model House :4001 on Robuska's house must be up).  
5. One test on each live channel he cares about (Telegram/Discord/Slack) — only with yes to send.  
6. `curl -s -o /dev/null -w '%{http_code}\n' http://[REDACTED-IP]:4001/health/liveliness` → 200.

## 5. Rollback
**Hermes:** `cd ~/.hermes/hermes-agent && git checkout $(cat ~/backups/agents-$TS/hermes-commit.txt)` then reinstall deps per installer (or re-run installer pinned to v0.22.5); restore config.yaml/.env; restart Hermes gateway (yes).  
**OpenClaw:** `openclaw gateway stop; npm uninstall -g openclaw; mv ~/.local/bin/openclaw.2026.7.1-2.disabled ~/.local/bin/openclaw`; if config migrated, `tar xzf ~/backups/agents-$TS/openclaw-home.tgz -C ~`; `openclaw gateway start`; verify version = 2026.7.1-2.

## Waiting on Agent Chief Lord
- [ ] Read OpenClaw Snyk Critical residual + CVE-2026-45004 note; choose **2026.11.1** or **stay**.  
- [ ] Yes to backups + Hermes update to v0.23.0.  
- [ ] Yes to OpenClaw pin + gateway stop/start.  
- [ ] Yes to any channel test message.
