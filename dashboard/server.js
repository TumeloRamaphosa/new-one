import express from "express";
import { readFileSync, existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { chatWithFallback, getBridgeConfig } from "../model-bridge/lib/bridge.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const agents = JSON.parse(
  readFileSync(join(__dirname, "../model-bridge/agents.json"), "utf8"),
);
const agentMap = new Map(agents.map((a) => [a.id, a]));

const PORT = Number(process.env.PORT || process.env.DASHBOARD_PORT || 3010);
const app = express();
app.use(express.json({ limit: "256kb" }));

function mountApi(prefix) {
  app.get(`${prefix}/health`, (_req, res) => {
    const config = getBridgeConfig();
    const live = Boolean(config.modelBridgeUrl);
    res.json({
      ok: true,
      service: "studex-dashboard",
      bridge_mode: live ? "openai_compatible" : "ollama_or_sample",
      sample_mode: !live,
    });
  });

  app.get(`${prefix}/agents`, (_req, res) => {
    res.json({ agents: agents.map(({ id, name, title }) => ({ id, name, title })) });
  });

  app.post(`${prefix}/chat`, async (req, res) => {
  const { agentId, messages, model } = req.body || {};
  const agent = agentMap.get(agentId);
  if (!agent) {
    res.status(400).json({ error: "Unknown agentId" });
    return;
  }
  const config = getBridgeConfig();
  if (model && typeof model === "string") {
    config.ollamaModel = model;
    config.bridgeModel = model;
  }
  const result = await chatWithFallback({
    config,
    agent,
    messages: (messages || []).filter((m) => m.role === "user" || m.role === "assistant").slice(-24),
  });
  res.json(result);
  });
}

mountApi("/api");

const dist = join(__dirname, "dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_req, res) => {
    res.sendFile(join(dist, "index.html"));
  });
} else {
  app.get("*", (_req, res) => {
    res.status(503).send("Dashboard not built. Run: cd dashboard && npm run build");
  });
  console.warn("Run `npm run build` in dashboard/ before npm start");
}

app.listen(PORT, () => {
  console.log(`Studex Droid Factory dashboard http://127.0.0.1:${PORT}`);
});