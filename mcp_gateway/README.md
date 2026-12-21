# mcp_gateway — one loopback door for every agent

Antigravity, Gemini and T3 Code are already pointed at `http://127.0.0.1:3773/mcp` in
`~/.gemini/config/mcp_config.json`. This is the server that answers.

Stdlib only (no venv, no deps). MCP over HTTP: JSON-RPC 2.0 `POST /mcp`.

```sh
python3 gateway.py                     # 127.0.0.1:3773
curl -s 127.0.0.1:3773/health          # {"ok": true, "tools": [...]}
```

## Tools

| tool | reads | writes |
|---|---|---|
| `hub_agents` | ryokud hub `:7717 /api/agents` | — |
| `herdr_rooms` | fleet dashboard `:7790 /rooms` | — |
| `vault_search` | media vault `:3000 /api/search` | — |
| `vault_library` | `:3000 /api/library` | — |
| `cashclaw_earnings` | CashClaw `[::1]:3847 /api/earnings` | — |
| `dashboards` | URL map for a human to open | — |

Deliberately absent: shell, file paths, browser control, provider keys, `mail_send`. A client that
gets prompt-injected through this door can read state and nothing else.

## Config

| env | default | meaning |
|---|---|---|
| `ARCADE_MCP_HOST` | `127.0.0.1` | bind address. Loopback on purpose. |
| `ARCADE_MCP_PORT` | `3773` | the port the clients already expect |
| `ARCADE_MCP_TOKEN` | empty | if set, every POST needs `Authorization: Bearer <token>` |
| `ARCADE_MCP_AUDIT` | `~/.local/state/arcade-mcp/audit.jsonl` | one line per call |

CashClaw binds IPv6 loopback (`[::1]:3847`), which is why the default URL is `http://[::1]:3847`
and not `127.0.0.1`. Override with `ARCADE_CASHCLAW_URL`.

## Verified

```
GET  /health                     200, six tools listed
POST initialize                  protocolVersion 2025-06-18, serverInfo arcade-mcp/0.1.0
POST tools/list                  six tools
POST tools/call hub_agents       {"ok": true, "agents": []}
POST tools/call herdr_rooms      rooms: HERMES CREW + SERVICES, 15 agents
POST tools/call vault_search     {"numFound": 685, ...}  (q=nosferatu)
POST tools/call vault_library    {"count": 0, ...}
POST tools/call cashclaw_earnings real earnings JSON, all zero today
```

## Adding a tool

Add one entry to `TOOLS` with `description`, `inputSchema` and `run(args)`; it appears in
`tools/list` on the next start. Keep it read-only unless the write is queued (never delivered) or
audited, and never expose a path or a shell.

## Next (see ../../docs/CONNECT.md)

- bearer token + tailnet bind before any off-box client uses it
- `kanban_*` against the parasol console (`:7788`) once its API is pinned
- `mail_list/read/draft` via himalaya, drafts only
