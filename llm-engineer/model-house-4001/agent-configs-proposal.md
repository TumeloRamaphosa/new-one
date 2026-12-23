# Model House :4000 -> :4001 — agent config proposal (2026-11-04, NOT APPLIED)
Scope: Robuska's house (MacBook). Found by read-only grep. Model House is live on 127.0.0.1:4001 (/health/liveliness = 200 at ~09:10 SAST).

## Findings
| File | Line | Status |
|---|---|---|
| ~/.openclaw/openclaw.json | 516 `"model-house"` provider baseUrl `http://127.0.0.1:4000/v1` | **LIVE — needs change** |
| ~/.openclaw/n8n-workflows-hermes.json | 258 `"url": "http://localhost:4000/v1/messages"` | **LIVE (n8n workflow export) — needs change + re-import in n8n** |
| ~/.hermes/config.yaml | 194 `#     base_url: "http://127.0.0.1:4000/v1"` | comment only (template example); Hermes actually uses provider auto / OpenRouter, default model anthropic/claude-opus-4.6 — Hermes does NOT route via Model House today |
| ~/.openclaw/backups/clawx-openclaw-2026.7.1-pre-migration/config/openclaw.json | backup | leave as-is |
| ~/.hermes/hermes-agent/** (docs/tests/source) | upstream code | leave as-is |
| ~/Library/LaunchAgents/*.plist | none match :4000/:4001 | nothing to do |

Note: OpenClaw's model-house provider lists ids `ornith`, `qwen-uncensored`, `reason-local`; model-house.yaml defines `reason-local`, `vision-local`, `jev-decision`, `laya`. `ornith`/`qwen-uncensored` will 404 unless added to model-house.yaml — confirm.

## Proposed diffs
```diff
--- a/.openclaw/openclaw.json
+++ b/.openclaw/openclaw.json
@@ -516 +516 @@
       "model-house": {
-        "baseUrl": "http://127.0.0.1:4000/v1",
+        "baseUrl": "http://127.0.0.1:4001/v1",
         "api": "openai-completions",
```
```diff
--- a/.openclaw/n8n-workflows-hermes.json
+++ b/.openclaw/n8n-workflows-hermes.json
@@ -258 +258 @@
-          "url": "http://localhost:4000/v1/messages",
+          "url": "http://127.0.0.1:4001/v1/messages",
```
Optional (makes Hermes actually go through Model House; changes Hermes's default brain — needs explicit decision):
```diff
--- a/.hermes/config.yaml
+++ b/.hermes/config.yaml
@@ model:
-  default: "anthropic/claude-opus-4.6"
-  provider: "auto"
-  base_url: "https://openrouter.ai/api/v1"
+  default: "reason-local"
+  provider: "custom"
+  base_url: "http://127.0.0.1:4001/v1"
```
(Alternative, lower-risk: add a `model-house` alias under the model-aliases section instead of changing the default, and use `hermes --model` per run.)

Backup first: `cp ~/.openclaw/openclaw.json ~/.openclaw/openclaw.json.bak-20261104` (same for the other files).

## Smoke test plan (Hermes through Model House)
1. `curl -s http://127.0.0.1:4001/v1/models | jq -r '.data[].id'` -> expect reason-local, vision-local, jev-decision, laya (HTTP 200). No auth header (loopback, no master key).
2. Raw completion: `curl -s http://127.0.0.1:4001/v1/chat/completions -H 'Content-Type: application/json' -d '{"model":"reason-local","messages":[{"role":"user","content":"Reply with exactly: PONG"}],"max_tokens":16}' | jq -r '.choices[0].message.content'` -> expect `PONG` (latency: local 14B, allow ~60s).
3. Hermes: `hermes chat -q "Reply with exactly: PONG" --provider custom --model reason-local` (or after the optional config change, plain `hermes chat -q ...`) -> expect PONG; confirm in Model House logs a request on :4001 for reason-local.
4. OpenClaw: after its restart (needs approval), pick model `model-house/reason-local` in one session, send "PONG" prompt; expect reply, no connection-refused.
5. Negative check: `curl -s -m 3 http://127.0.0.1:4000/v1/models` -> expect connection refused (nothing left on 4000).
Rollback: restore `.bak-20261104` copies, restart OpenClaw gateway / Hermes gateway; or temporarily start Model House on 4000 again. Hermes default unchanged unless optional diff applied.

## Re-verify 2026-11-05 ~09:10 SAST (read-only)
- openclaw.json:516 is ALREADY `http://127.0.0.1:4001/v1` — diff no longer needed (applied by someone since 2026-11-04).
- n8n-workflows-hermes.json:258 still `http://localhost:4000/v1/messages` — diff still valid.
- ~/.hermes/config.yaml drift: model block now at lines 73-75, `provider:` no longer `"auto"` (changed value); default still anthropic/claude-opus-4.6 via OpenRouter. Optional Hermes diff context needs rebasing.
