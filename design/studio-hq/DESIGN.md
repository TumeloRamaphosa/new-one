# Studio HQ: Paperclip and AgentCraft in one design

Draft design, not built. Mockup: [`mockup.html`](mockup.html) (open it in any browser, demo data only).

## The idea

One screen where the founder and the agents work together.

- **Paperclip** is the company engine and the main dashboard: companies, org chart, goals, tasks,
  approvals, budgets and heartbeats.
- **AgentCraft** brings the parts that make agent work easy to follow: the studio floor where you
  see who is working, the Task Wall, agents walking over with a question, and the merge review where
  nothing lands until you press **Merge**.
- Everything is reskinned in the Studex pixel look, so it reads as one product, not two tools.

## Layers

| Layer | What it does | Source |
|---|---|---|
| Paperclip server | Companies, org chart, goals, tasks, approvals, budgets, heartbeats | [paperclipai/paperclip](https://github.com/paperclipai/paperclip) (MIT) |
| AgentCraft Foreman | Lead plus workers in git worktrees, decisions, diffs, approved merges | `agentcraft/` submodule (MIT) |
| Glue: GitHub | PRs and issues on `new-one` show up as Paperclip tasks | GitHub API |
| Studio HQ UI | The single front end in this design | this folder |

The Foreman never pushes. A finished, merged task becomes a branch and a draft PR only after your
approval, and that PR is what the Paperclip task points to.

## Screen map

```
+--------------------------------------------------------------------------+
|        STUDBOT BANNER  +  STUDEX GLOBAL MARKETS LOGO (full width)          |
+--------------------------------------------------------------------------+
| COMPANY ▾  | Goal ring  | Needs you (3) | Spend today | Search  | You     |
+------------+-------------------------------------------+----------------+
| ORG CHART  | TASK WALL                                 | NEEDS YOU      |
| CEO        | Inbox | Ready | Doing | Needs Tumi | Done | Questions      |
|  ├ Lead    |  cards tagged: PR, Issue, Linear, Jira    | Permissions    |
|  ├ Builder |                                           | Merge review   |
|  └ ...     +-------------------------------------------+  (diff)        |
|            | STUDIO FLOOR (pixel)                      |                |
|            | desks, status lamps, agents at work       |                |
+------------+--------------------+----------------------+----------------+
| VAULT (Obsidian) | SLACK FEED          | TERMINAL CHATS (Herdr)               |
+---------------------------------+----------------------------------------+
```

On a phone the same parts become tabs: Chat, Wall, Missions, Studio, Needs you, Clients, Vault, Slack, Terminals.

## Where each card comes from

| Source | Shows as | Direction | Status |
|---|---|---|---|
| `new-one` pull requests | Task in Needs Tumi, links to the PR | GitHub to Paperclip | Planned |
| `new-one` issues | Task in Inbox | GitHub to Paperclip | Planned |
| AgentCraft tasks | Cards on the Task Wall, agent at a desk | Foreman to Paperclip | Planned |
| AgentCraft decisions | Needs you: question, permission, merge | Foreman to Paperclip | Planned |
| Linear (team DEV) | Task with a Linear tag, status kept in step | Two way | Planned |
| Jira | Task with a Jira tag | Two way | Planned, connector not working yet |
| Obsidian vault (Neuromancer) | Notes panel: plans, logs, agent board | Read only | Planned |
| Herdr terminal chats | Terminals panel: live agent sessions | Read only first | Planned |
| Slack | Feed panel: agent status posts and mentions | Read first, posting later on approval | Planned |

Nothing is connected by this PR. No accounts, tickets or settings are changed.

## Chat, rooms and missions

- **Chat:** you and Claude talk in the platform, one conversation per room. The Herdr terminal agents
  and the Obsidian agents working in that room are in view beside the chat.
- **Mission for the day:** you set one line per room each morning. Robusca splits it into cards and
  the room's agents pick them up.
- **Opening line:** each pixel agent says one short line in a speech bubble before it starts a job,
  for example "Hermes: picking up the Ryde invoice check".
- **Antigravity** agents join the roster as pixel builders.

## Work board, crew and rooms (from the Orca Wolf pod)

- **Board flow:** Inbox → Ready → Doing → Needs Tumi → Done. Nothing in Needs Tumi runs until
  Tumi approves it: anything that spends money, deploys, or contacts a client. AgentCraft merges
  and new-one PRs land in Needs Tumi.
- **Crew:** Robusca is chief of staff and splits each objective into at most 6 tasks. Architect and
  Critic = Claude, Builder = Codex, Researcher = Kimi, Creator and Marketer = Naledi,
  Operator = Orca, Sales and Memory = Hermes.
- **Rooms:** Factory, Call centre, Clients, Security, Ops, Brain, Fleet, Comms. Agents pick up Ready
  cards in their own room and post progress on the card.

## Client call list

The dashboard reads the Client Call List live from Notion at runtime, through a Notion connector
with read-only access. No client names or numbers are stored in this repo; the mockup shows demo
rows only. No agent calls or messages a client until the week's list is approved.

## Subscriptions (monthly plans)

| Clients | How they pay monthly | Cost |
|---|---|---|
| Card | Shopify's Subscriptions app | Free (Recharge is the paid option) |
| Crypto | Our own monthly SOL request: a fresh Solana Pay reference each month, checked by the same payment confirmer as the Ryde page | Free |
| Billing engine | [Lago](https://github.com/getlago/lago), open source, tracks plans and invoices for both | Free self-hosted |

Each client room shows its own plan status (paid, due, failed). Design only: no store or billing
system is changed by this PR.

## Client rooms

Each client or partner gets a room, like a client portal, that shows only their own work.

- **Ryde VIP client room:** their Ryde bookings, the status of each SOL payment (the page confirms
  the payment by itself), and their StudBot live in the room.
- **Crypto payments partner room:** the partner tests the payment flow on Solana devnet, with their
  Hermes agent in the room.

Real names, wallets and amounts never go in this public repo. Rooms in the mockup use demo data.

## Pixel reskin

The top of the dashboard carries the big StudBot banner with the Studex Global Markets logo
(`images/studbot-official.jpg`, the existing StudBot art, not a new logo).


The look follows the Droid Factory dashboard on the `droid-dashboard` branch:

- Background `#1A1411`, panels `#241a16`, lines `#55222e`
- Text cream `#E8DDBA`, accent amber `#F0A51E`, alert red `#A0182E`, ok green `#7FB069`
- Headings in Bebas Neue, body in Space Mono
- Pixel sprites drawn on a grid, `image-rendering: pixelated`, hard 2px borders, no rounded corners
- Status lamps: green working, amber waiting on you, red stuck, grey off shift

Paperclip's UI is React. The reskin would be a theme layer (colour and font tokens, square
components, pixel icons) kept in a fork, so upstream updates can still be pulled. How Paperclip's
theme is built has not been checked yet.

The agents in the mockup are original pixel bots. AgentCraft's own characters are not copied.

## Build order (each step waits for your yes)

1. Run Paperclip and AgentCraft side by side on SR-71, AgentCraft on a copy of a repo first.
2. GitHub glue: `new-one` PRs and issues appear as Paperclip tasks.
3. Foreman bridge: AgentCraft tasks and decisions appear in Paperclip's Needs you list.
4. Pixel theme fork of Paperclip's UI.
5. Linear DEV sync, then Jira once its connector works.
6. Vault notes, Slack feed and Herdr terminal panels, read only.
7. Client call list read live from Notion, then subscriptions (Shopify Subscriptions, monthly SOL request, Lago).

## Open questions

- Does Paperclip's UI allow a theme, or does it need a fork? (not checked)
- Does the Foreman's WebSocket protocol (`agentcraft/docs/protocol.md`) give everything the bridge
  needs, or does the bridge also read its state on disk?
- Which existing Studex look wins where the Droid Factory and the Ryoku mobile design differ?
  (the Ryoku mobile design was not reachable from here)
