# AgentCraft on SR-71

[AgentCraft](https://github.com/blendi-remade/agentcraft) (MIT licence) is a Minecraft studio where a
lead Claude agent plans the work and worker agents code it, each in its own git worktree. Nothing
reaches your branch until you press **Merge** in the game, and the agents can never push.

It lives in this repo as a git submodule in `agentcraft/`, pinned to upstream commit `8fe3ad2`
(7 Oct 2026). Nothing from upstream is copied in, so its licence and history stay with the original.

## 1. Get the code

```sh
git clone --recurse-submodules https://github.com/TumeloRamaphosa/new-one
# or, in an existing checkout:
git submodule update --init agentcraft
```

To move to a newer AgentCraft later: `cd agentcraft && git pull origin main`, then commit the new
pointer in this repo.

## 2. What SR-71 needs

- Windows 10 or 11, macOS, or Linux
- Java 25 (JDK)
- Node 22 or newer
- git
- Minecraft: Java Edition (a paid copy)
- For real agents: Claude API access (see step 3). The simulated team needs none.

On Linux, install your distribution's Java 25 JDK or point `JAVA_HOME` at one.

## 3. Claude access, set on SR-71 only

Set this on SR-71 yourself. Never paste a key into a chat, a Notion page, or this repo.

Pick one:

- `ANTHROPIC_API_KEY` from console.anthropic.com, set as an environment variable on SR-71
  (Windows: `setx ANTHROPIC_API_KEY ...` then open a new terminal).
- Amazon Bedrock (`CLAUDE_CODE_USE_BEDROCK=1`), Google Vertex AI (`CLAUDE_CODE_USE_VERTEX=1`) or
  Microsoft Foundry (`CLAUDE_CODE_USE_FOUNDRY=1`), with that provider's normal credentials.
- For your own personal use only: your existing Claude Code login (`-UseClaudeLogin` /
  `--use-claude-login`). Upstream notes this is off by default and meant for running it yourself.

Costs: the real team bills per token. Upstream measured about $6 for three small goals with the
cheaper settings below. The `sim` backend is free.

## 4. Run it

Windows (PowerShell, from `agentcraft/`):

```powershell
tools\launch.ps1 -Backend sim                          # try it first: simulated team, no API usage
tools\launch.ps1 -Repo C:\path\to\a\copy\of\a\repo     # real agents
tools\stop.ps1
```

macOS or Linux (from `agentcraft/`):

```sh
node tools/unix.mjs launch --backend sim
node tools/unix.mjs stop --profile sim
node tools/unix.mjs launch --repo /path/to/a/copy/of/a/repo
node tools/unix.mjs stop
```

Cheaper team: add `-ForemanArgs '--model','sonnet','--effort','low','--workers','juniper,kit'`.

The first launch installs npm packages and downloads Minecraft and Fabric, so it takes a few
minutes. After that it opens in under a minute.

## 5. Point it at a copy first

For the first real run, use a fresh clone or a scratch copy of a repo, not a working checkout you
care about. AgentCraft refuses to merge while your checkout has uncommitted changes, but a copy keeps
the first test risk-free. Once you trust it, point it at the real repo.

## 6. Idea: feeding the Paperclip dashboard (not built)

This is an idea only. AgentCraft never pushes, so its merges stay local on SR-71. A small step after
each approved merge could push the branch and open a PR or issue on this repo, and the Paperclip-style
dashboard could read PRs and issues on `new-one` to show what the AgentCraft team finished. That keeps
GitHub as the glue between the game, the dashboard and the other agents. Any such push step would run
only on your approval, the same as the Merge button.
