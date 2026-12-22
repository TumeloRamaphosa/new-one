# Factory fleet integration — review build

This additive review branch preserves the Octopoda command deck and adds its first
same-origin, read-only integration health panel. It is **not** a deployed fleet.

## Reconcile the existing branches

| Branch | Existing work | Next gate |
| --- | --- | --- |
| `model-bridge` | LiteLLM + PostgreSQL + model aliases | Check installed provider model IDs, scoped virtual key and authorized inference; pin tested image |
| `feat/connect-fleet` | Loopback MCP gateway | Review authentication, URL configuration and safe audit handling before any remote use |
| `fleet-link` | Notion/Obsidian/worker synchronization | Reconcile diverged branch; verify task claims/review and one signer per identity |
| `feat/octopoda-command-deck-20261222` | Existing dashboard and snapshot reporter | Preserve style, device snapshots and local request drafts |

No branch is merged or deployed here. No private node identities, addresses, user
data or keys belong in the public repository.

## Local run (on an approved device)

From this directory, copy `fleet-status.example.json` to
`~/.config/octopoda/fleet-status.json` outside the checkout. Leave unverified
service URLs empty. Fill in only read-only routes confirmed on the installed
versions. Allowed origins: loopback HTTP(S) or tailnet HTTPS; redirects and
public destinations are rejected. If a route requires a scoped bearer token,
set its environment-variable name in `token_env` and supply the value through
the private local secret store. Do not paste keys into tickets, the dashboard,
chat or source files. Do not use the LiteLLM master key for dashboard checks.

```sh
python3 fleet-status.py
```

Open http://127.0.0.1:8791/ and choose Fleet. The gateway serves only known
static assets and the status route. It binds loopback; it does not configure
Tailscale, install services, start agents, or expose any remote-shell endpoint.
For access by other devices, first verify tailnet membership, ACLs, authorized
reverse proxy and explicit host allowlist (`OCTOPODA_FLEET_ALLOWED_HOSTS`).
Do not use Funnel or a public port. Review and approve any network changes.

The model list check can be configured to the bridge's private `/v1/models`
route with a read-scoped key and an expected alias. Advertising that alias is
**not** proof that DeepSeek inference or fallback works. The dashboard checks
each configured service independently; responding means HTTP success only.
Empty config does not create synthetic agents. Refresh runs on demand and every
30 seconds while the panel is open. Imported device snapshots remain a separate
read-only data source.

## Optional bounded inference smoke test

After approval, set `OPENAI_BASE_URL` to the private bridge ending in `/v1` and
`OPENAI_API_KEY` to an authorized scoped inference key in the local secret store.
The following command makes one minimal paid-or-local request and never executes
the result. Check its redacted receipt and the private bridge logs together.

```sh
python3 deepseek-smoke.py --allow-inference --model studex-routine
```

For the local lane, explicitly select the validated local alias. A matching
nonce proves a response, not upstream identity; do not claim DeepSeek until
the private bridge logs verify it.

## Execution contract (DeepSeek / Pi harness)

1. Resolve the approved ticket and company workspace; record repository ref and
   authorized capability scope. One controlling scheduler and lease per job.
2. On the model-bridge host, verify installed provider names and model IDs.
   Run a bounded, owner-authorized DeepSeek chat test with a scoped virtual key;
   record alias, provider/model returned, latency and cost metadata, never keys.
   Force a controlled failure in a dedicated test lane to prove local fallback.
3. The persistent harness may plan and operate in an isolated worktree with
   a test budget (max iterations/time/cost configured privately). Store dated
   checkpoints and test logs in the approved private knowledge store.
4. Paperclip assigns work and records review status; StarNet projects its own
   real station runs and events. Use supported MCP/CLI or API at installed
   versions; don't assume endpoint parity or copy credentials. Never launch
   a second runtime using the same agent identity.
5. Orca owns host enrolment, Herdr owns terminal/session evidence, Open Rig
   owns agent orchestration. Keep evidence of agent heartbeats separate from
   endpoint availability and reject stale or duplicate identity records.
6. Linear is the primary board until approved Jira mapping exists. Mirror
   with stable IDs, idempotence and a single conflict policy. A ticket closes
   only when tests and independent verification are attached.
7. Stop at the founder's typed approval for installs, network changes,
   provider spend beyond limits, deploys, merges, outbound messages or posts.

## Acceptance

- All configured endpoints tested with correct scoped authentication.
- Device and runtime heartbeat evidence with freshness, no invented counts.
- Actual DeepSeek and deliberate local fallback inference captured on an
  authorized host; no credentials or transcripts in public Git.
- Paperclip/StarNet job receipt, actual review outcome, and a ticket link.
- Test results and rollback; approval before releasing or merging.

## Test locally

```sh
python3 -m unittest -v test_fleet_status.py
node --check fleet-live.js
```

These tests use loopback fixtures, not the live factory or provider accounts.
