# Herdr design note — three runtime patterns to copy (2026-12-05)

Design only. No code changed. Source: this week's OpenClaw 2026.12.3 and OpenCode 2.4.5 release notes (vendor-reported, via AgentGid tracker).

## 1. Capability approval before a half-installed plugin loads (from OpenClaw)
- Problem for us: an agent or skill installed mid-run (box restart, dropped session) could come back with tools nobody approved.
- Herdr rule: every plugin/skill/MCP server gets a manifest of capabilities (read, write-local, network, send, spend, restart). Install state = `pending` until all capabilities are approved. A `pending` or `interrupted` install never loads.
- Maps to: our approval gate (send/spend/publish/restart need Agent Chief Lord's yes) and audit log (who approved what, when).

## 2. Model fallback on a stalled tool call, without re-running commands (from OpenClaw)
- Problem for us: slow local models (6.7 tok/s on <MODEL_HOUSE_HOST>, 11–156 s per call on a loaded MacBook) stall mid tool call.
- Herdr rule: per-call deadline (e.g. 120 s). On stall, hand the *same* turn to the next model in the fleet list (e.g. <MODEL_HOUSE_HOST> qwen3:4b → MacBook qwen2.5:14b). Tool calls already executed are recorded with an idempotency id and are never replayed; the fallback model only sees their results.
- Never fall back to a paid API without the owner's yes.

## 3. MCP reconnect with cached tool lists (from OpenCode)
- Problem for us: hosts drop on and off the tailnet (MacBook, Mac mini).
- Herdr rule: cache each MCP server's tool list with a timestamp; on a dropped connection, keep tools listed as `stale`, reconnect lazily on the next call, and fail closed (no call) if the reconnect fails. Log the drop to the audit log.

## Next step (needs his yes)
Pick which one to prototype first in the Herdr OS repo; suggestion: #2, since slow hosts are tonight's biggest pain.
