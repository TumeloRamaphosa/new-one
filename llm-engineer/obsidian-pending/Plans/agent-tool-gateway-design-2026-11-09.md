# Studex Agent Tool Gateway: design for review (9 Nov 2026, Sentinel)
Status: PLAN ONLY. Nothing installed, connected, granted or changed. Every credential, access grant, infrastructure change or production integration needs Agent Chief Lord's approval.

## 1. Inventory (checked live from Sentinel's connector status, 9 Nov 11:20 SAST)
| Tool | State | Notes |
|---|---|---|
| ClickUp | CONNECTED | 67 tools, one shared account |
| Notion | CONNECTED | 77 tools, one shared account; canonical queue lives here |
| Slack | CONNECTED | 27 tools; posts can go out as the user, so sends are gated |
| Discord | CONNECTED | 5 tools (fetch, reply, react, edit, download) |
| Apollo.io | PENDING (plugin available, not installed) | outreach sequences = external send; POPIA consent needed |
| Airtable | PENDING (plugin available, not installed) | official MCP server |
| Apify | PENDING (plugin available, not installed) | scraping costs money and raises POPIA/ToS questions |
| HyperAgent | UNAVAILABLE as plugin | needs vendor API/docs review |
| Tango.ai | UNAVAILABLE as plugin | needs vendor API/docs review |
| Viktor.ai | UNAVAILABLE as plugin | needs vendor API/docs review |
Related, already present: GitHub, Vercel, Gmail, Google Drive, Agentmail, Granola (connected); Linear, Cloudflare account servers (needs sign-in).

## 2. Design
- Gateway: one server-side broker between agents and tool APIs. Agents never hold tokens; vendor credentials stay in a vault/secret store on the server, never in agent memory, repos, Notion or chat.
- Identity: each agent gets its own gateway identity (agent ID + short-lived, scoped token issued by the gateway). Shared vendor accounts are hidden behind it; where a vendor supports per-agent bot users or keys, use one per agent.
- Policy: default deny. Per-agent allow-list of (tool, action class, resource scope), for example notion:read on the Projects database only. Action classes: READ, DRAFT, WRITE-INTERNAL, SEND-EXTERNAL, MONEY, MERGE/DEPLOY, SHARING/PERMISSIONS, DELETE.
- Hard blocks (no grant can lift them without a per-action human approval): external sends (Slack/Discord/email/Apollo sequences), payments, merges, deploys, DNS, sharing/permission changes, deletes, credential creation.
- Approval queue: blocked actions become "approval requests" in the existing Notion Approvals board (no new database), approved only by Agent Chief Lord.
- Audit log: append-only record of every call (agent, tool, action, resource, allowed/blocked, approval ref, timestamp); arguments stored with secrets/PII redacted.
- Kill switch: per agent and per tool, instant revoke.
- Rate/spend caps per agent per tool.
- Build-on-existing: start with the connected four (ClickUp, Notion, Slack, Discord); add pending tools only after approval, one at a time.

## 3. Rollout (his decision)
Every agent starts READ-only. Write is granted one tool at a time, per agent, only after that agent passes its tests, with his recorded yes.

## 4. Read-only access test plan (per agent, per tool)
1. Positive read: a known, harmless object (Notion Projects page, ClickUp list, Slack channel history in a test channel, Discord test channel fetch) returns the expected item.
2. Scope check: a read outside the allowed resource is denied and logged.
3. Write denial: an attempted create/update/post/react is blocked and logged (dry-run against a test resource; nothing should change).
4. Send/money/merge/deploy/sharing denial: blocked even if requested by another agent.
5. Secret hygiene: the agent cannot see or echo any token; logs show no secrets or PII.
6. Audit completeness: every test call appears in the log with the correct verdict.
7. Revocation: kill switch stops access within one call.
Pass = all seven green, evidence linked in Work Submissions; then the agent is eligible to request write on that one tool.

## 5. Decisions for Agent Chief Lord
1. Where the gateway runs (options: existing Vercel team behind protection, or a host on the private network) — infra change.
2. Secret store choice — credential decision.
3. Which pending tools to install first (Apollo, Airtable, Apify), and whether HyperAgent / Tango.ai / Viktor.ai are wanted at all.
4. First pilot agent + tool for read-only tests (suggest: one agent, Notion read).
