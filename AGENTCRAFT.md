# AgentCraft on SR-71

[AgentCraft](https://github.com/blendi-remade/agentcraft) (MIT licence) is a Minecraft studio where a
lead Claude agent plans the work and worker agents code it, each in its own git worktree. Nothing
reaches your branch until you press **Merge** in the game, and the agents can never push.

This **new-one** repo does **not** vendor AgentCraft as a submodule (keeps the public checkout self-contained).
Clone upstream separately on SR-71:

```sh
git clone https://github.com/blendi-remade/agentcraft.git
cd agentcraft
# follow upstream README for Java 25, Node 22+, Minecraft Java Edition
```

## Studio HQ in the unified dashboard

Pixel dashboard design and room layout: [`design/studio-hq/`](design/studio-hq/) (mockup + `DESIGN.md`).
Open from the dashboard **Studio HQ** tab or `/design/studio-hq/mockup.html` when served via Flask.

## Claude access (SR-71 only)

Set API access on SR-71 locally. Never paste keys into this public repo or chat.

- `ANTHROPIC_API_KEY` from console.anthropic.com, or
- Amazon Bedrock / Vertex per upstream AgentCraft docs.

## Governance

Coding agents must read [`FACTORY_BRAIN.json`](FACTORY_BRAIN.json) and [`AGENTS.md`](AGENTS.md) before changing Studio HQ or game-related modules.