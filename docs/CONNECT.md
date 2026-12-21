# Connecting everything — tailnet, public edge, and other agents

Two doors, one rule: **private by default, public only through one deliberate edge.**

## 1. What is served where (measured on sr-71, 2026-12-21)

| service | local | tailnet | published? |
|---|---|---|---|
| OpenClaw control UI | 127.0.0.1:18789 | `https://sr-71-…ts.net` (443) | tailnet only |
| ryokud hub | 127.0.0.1:7717 | `…:7443` | tailnet only |
| paperclipai | 100.92.5.95:3100 (tailnet IP) | `…:10001` | tailnet only |
| agent-zero | podman → 50080 | `…:8443` | tailnet only |
| Herdr fleet dashboard | 127.0.0.1:7790 | `…:9443` | tailnet only |
| media vault (`app.py`) | 127.0.0.1:3000 | — | not yet |
| CashClaw dashboard | `[::1]:3847` | — | not yet |
| MCP gateway | 127.0.0.1:3773 | — | not yet (clients are local) |

Free ports for the next two: **9444** (vault), **9445** (arcade), **9446** (MCP over tailnet,
token required).

```sh
tailscale serve --bg --https=9444 http://127.0.0.1:3000     # the vault, tailnet only
tailscale serve status
```

Never `tailscale funnel` for anything of ours: funnel is the public internet, and this box holds
agent keys, a payments service and an organisation layer.

## 2. The public edge — Cloudflare, not Funnel

`cloudflared` is **not installed** here and there is no tunnel config. Bringing the site to a
Cloudflare hostname needs, in this order:

1. a Cloudflare account token (API token with *Cloudflare Tunnel: Edit* for the zone) — supplied by
   the founder, never pasted into a chat; put it in `~/.cloudflared/token` mode 0600;
2. `cloudflared` binary in `~/.local/bin` (static, no root);
3. a named tunnel + a DNS route for one hostname, e.g. `vault.studexgroup.co → 127.0.0.1:3000`;
4. Cloudflare Access in front of it (email/OTP or GitHub) so the vault is not simply open;
5. only then, add the arcade hostname.

Until 1 exists, nothing public is possible from here, and that is the correct state. The tailnet
door already gives every device you own access without exposing anything.

## 3. How another agent connects — three routes, by trust level

**A. On this box (loopback).** Any agent running here uses `http://127.0.0.1:3773/mcp` with no auth.
Tools: `hub_agents`, `herdr_rooms`, `vault_search`, `vault_library`, `cashclaw_earnings`,
`dashboards`. This is what Antigravity, Gemini and T3 Code already point at.

**B. On the tailnet (another computer, a "buzz" agent).** Two pieces:

1. join the hub, so the agent is addressable and its state is visible:
   ```sh
   curl -X POST https://sr-71-lenovo-legiongo.tailf7273b.ts.net:7443/api/join \
     -H "Authorization: Bearer $RYOKU_AGENT_KEY" -H 'content-type: application/json' \
     -d '{"role":"buzz agent","host":"<machine>","model":"<model>","skills":["buzz"]}'
   ```
   Invite keys are minted here (`cd ~/ryoku && bun run invite NAME`), stored as sha256 only, and the
   raw key goes straight into the remote agent's own secret store — never into a chat, a repo or a
   prompt.
2. reach this box's tools: publish the MCP gateway on the tailnet with a token and hand the remote
   agent the URL + token through its secret store:
   ```sh
   ARCADE_MCP_TOKEN=$(openssl rand -hex 32) python3 gateway.py &
   tailscale serve --bg --https=9446 http://127.0.0.1:3773
   ```
   A tailnet-only MCP URL with a bearer token is the right shape: no DNS, no certificate to buy, no
   public surface.

**C. Off the tailnet (a client that cannot install Tailscale).** Cloudflare Access (section 2) or
nothing. Do not open a raw port, do not run Funnel "just for testing".

## 4. Agents on this box versus agents elsewhere

- **Here** (`~/.hermes/profiles/*`): already on the fleet feed — Herdr shows seven profiles plus
  eight services; the hub has `ARCADE` joined with a 4-minute heartbeat.
- **Elsewhere**: they appear the moment they join the hub. Nothing else to register — the dashboard
  polls `/rooms`, the gateway reads the hub, and both agree.
- The one thing every remote agent must be told, once, in writing: *read tools are unlimited,
  writes are queued and audited, money and mail sending are not exposed at all.*

## 5. Order of work

1. `tailscale serve --bg --https=9444 http://127.0.0.1:3000` — the vault on the tailnet (1 command).
2. bearer token on the gateway; then `--https=9446` for the MCP door.
3. Cloudflare: wait for the token, then named tunnel + Access.
4. Arcade on 9445 once a cabinet is playable.
