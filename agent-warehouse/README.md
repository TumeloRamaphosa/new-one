# Studex Agent Warehouse — v0.1

Private local-first prototype and shared mobile/desktop interface. Python standard library; no dependency installation needed. Source only in Git. No product catalog, site portfolio, device IPs, inboxes, case data, keys, or artwork committed.

## Run on a dedicated machine
From this directory: `python3 server.py`. Open http://127.0.0.1:7725. Optional: `STUDEX_OLLAMA=1 python3 server.py` checks model names from the local Ollama API, no inference and no credit spend. Close/restart the app to change this flag. Run `python3 -m unittest -v test_warehouse` for regression tests.

The private delivered bundle includes the owner-supplied mech artwork and the observed connector and partial commerce snapshots; the public Git source is deliberately empty of those records. Copy those files into `private/` and `ui/mech.webp` locally; use restrictive permissions. The portal is loopback-only, no external exposure. Mobile access requires a reviewed authenticated tailnet reverse proxy with explicit ACLs, HTTPS and host/origin configuration. Do not bind the service directly to the internet or disable its host/origin validation. PhoneBox admin port 8765 must remain loopback-only. No tailnet enrollment, SSH, RustDesk or Android app installation is performed by this code.

## Read-only Antigravity MCP
Install on the same machine where Antigravity runs. Add (merge, do not replace your existing config) a new entry in your workspace's `.agents/mcp_config.json` or global Antigravity MCP config:
```json
{"mcpServers":{"studexWarehouse":{"command":"python3","args":["/ABSOLUTE/REPO/PATH/agent-warehouse/warehouse_mcp.py"]}}}
```
Use the real absolute path. The stdio server exposes warehouse_status, warehouse_tools, warehouse_sites, warehouse_case_counts. It does not expose phone control, shell execution, call contents or outbound messaging. It has been locally protocol-smoke-tested, not paired with an installed Antigravity instance. Remote Antigravity requires separately secured Streamable HTTP MCP; this is not a remote MCP server.

## Feed contract
`private/feed.json` schema studex.warehouse.v1, observed_at, tools[], sites[], devices[]. Each connector status is a point-in-time observation, not on-going auth. `private/catalog.json` is optional partial commerce data. `private/fleet.json` may be written by a trusted local adapter with schema ryoku.feed.v1; UI shows feed timestamp, not inferred live activity. API feeds are uncached. The app does not automatically connect to third-party APIs; authenticated connectors must be installed/configured on the server and update sanitized snapshots. Keep secrets in the host's secret store. Case drafts use private SQLite; back it up securely.

## Call desk
Create draft cases, view and change internal state; no real calling or messages. Chatwoot, Jitsi, Buzz, WhatsApp, AgentMail and other channel delivery are pending. Next: select a telephony/SIP provider, verify owner workspace and credentials, implement inbound signed webhooks and queue, then add approved outbound actions. No calls or emails without owner approval. No personal data in public Git.

## 10-minute Git checkpoint
Dedicated branch: feat/agent-warehouse. The supplied script pushes only already-committed, tested code from a clean dedicated worktree; no auto-staging, no force push, no merge or deployment. Review commits for secrets BEFORE committing. On host where authenticated Git already works, add a cron entry after verifying the script manually:
```
*/10 * * * * cd /ABSOLUTE/REPO/PATH && bash agent-warehouse/checkpoint.sh >> "$HOME/.studex-checkpoint.log" 2>&1
```
Use a dedicated worktree and prevent overlap (e.g. flock on Linux). Git credentials remain local. A no-change cycle creates no commit. This job is not installed in the cloud scratch environment.
