import express from "express";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { chatWithFallback, getBridgeConfig } from "./lib/bridge.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const agents = JSON.parse(readFileSync(join(__dirname, "agents.json"), "utf8"));
const agentMap = new Map(agents.map((a) => [a.id, a]));

const PORT = Number(process.env.PORT || 3003);
const app = express();
app.use(express.json({ limit: "256kb" }));
app.use(express.static(join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  const config = getBridgeConfig();
  res.json({
    ok: true,
    service: "studex-model-bridge",
    mode: config.modelBridgeUrl ? "openai_compatible" : config.ollamaBase ? "ollama" : "sample",
    configured: Boolean(config.modelBridgeUrl || config.ollamaBase),
    is_sample_default: !config.modelBridgeUrl,
  });
});

app.get("/api/agents", (_req, res) => {
  res.json({ agents: agents.map(({ id, name, title }) => ({ id, name, title })) });
});

app.post("/api/chat", async (req, res) => {
  const { agentId, messages } = req.body || {};
  const agent = agentMap.get(agentId);
  if (!agent) {
    res.status(400).json({ error: "Unknown agentId" });
    return;
  }
  if (!Array.isArray(messages)) {
    res.status(400).json({ error: "messages array required" });
    return;
  }
  const config = getBridgeConfig();
  const result = await chatWithFallback({
    config,
    agent,
    messages: messages.filter((m) => m.role === "user" || m.role === "assistant").slice(-20),
  });
  res.json(result);
});

app.listen(PORT, () => {
  console.log(`Studex model bridge http://127.0.0.1:${PORT}`);
});