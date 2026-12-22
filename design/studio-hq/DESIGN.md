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
| CEO        | Inbox | Ready | Doing | Review | Done     | Questions      |
|  ├ Lead    |  cards tagged: PR, Issue, Linear, Jira    | Permissions    |
|  ├ Builder |                                           | Merge review   |
|  └ ...     +-------------------------------------------+  (diff)        |
|            | STUDIO FLOOR (pixel)                      |                |
|            | desks, status lamps, agents at work       |                |
+------------+--------------------+----------------------+----------------+
| VAULT (Obsidian) | SLACK FEED          | TERMINAL CHATS (Herdr)               |
+---------------------------------+----------------------------------------+
```

On a phone the same parts become tabs: Wall, Studio, Needs you, Clients, Vault, Slack, Terminals.

## Where each card comes from

| Source | Shows as | Direction | Status |
|---|---|---|---|
| `new-one` pull requests | Task in Review, links to the PR | GitHub to Paperclip | Planned |
| `new-one` issues | Task in Inbox | GitHub to Paperclip | Planned |
| AgentCraft tasks | Cards on the Task Wall, agent at a desk | Foreman to Paperclip | Planned |
| AgentCraft decisions | Needs you: question, permission, merge | Foreman to Paperclip | Planned |
| Linear (team DEV) | Task with a Linear tag, status kept in step | Two way | Planned |
| Jira | Task with a Jira tag | Two way | Planned, connector not working yet |
| Obsidian vault (Neuromancer) | Notes panel: plans, logs, agent board | Read only | Planned |
| Herdr terminal chats | Terminals panel: live agent sessions | Read only first | Planned |
| Slack | Feed panel: agent status posts and mentions | Read first, posting later on approval | Planned |

Nothing is connected by this PR. No accounts, tickets or settings are changed.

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

## Open questions

- Does Paperclip's UI allow a theme, or does it need a fork? (not checked)
- Does the Foreman's WebSocket protocol (`agentcraft/docs/protocol.md`) give everything the bridge
  needs, or does the bridge also read its state on disk?
- Which existing Studex look wins where the Droid Factory and the Ryoku mobile design differ?
  (the Ryoku mobile design was not reachable from here)
