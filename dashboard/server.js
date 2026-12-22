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

function mountBrain(prefix) {
  app.get(`${prefix}/factory-brain`, (_req, res) => {
    try {
      const raw = readFileSync(join(__dirname, "../FACTORY_BRAIN.json"), "utf8");
      res.type("json").send(raw);
    } catch {
      res.status(404).json({ error: "FACTORY_BRAIN.json not found" });
    }
  });
  app.get(`${prefix}/fleet-status`, (_req, res) => {
    try {
      const example = JSON.parse(
        readFileSync(join(__dirname, "../apps/octopoda-command-deck/fleet-status.example.json"), "utf8"),
      );
      const labels = {
        model_bridge: "Model bridge",
        paperclip: "Paperclip",
        starnet: "StarNet",
        orca: "Orca fleet",
        herdr: "Herdr fleet",
        openrig: "Open Rig fleet",
        ryoku: "Ryoku / Hermes",
        mesh: "Device health gateway",
      };
      const services = Object.entries(example).map(([sid, cfg]) => ({
        id: sid,
        label: labels[sid] || sid,
        state: cfg?.url ? "sample_configured" : "unconfigured",
        detail: "Sample data — configure private fleet-status.json on operator device.",
        is_sample: true,
      }));
      res.json({
        is_sample: true,
        label: "Octopoda fleet panel (sample)",
        services,
        smoke_test: { state: "not_run", detail: "Operator smoke test only" },
      });
    } catch {
      res.json({ is_sample: true, services: [], smoke_test: { state: "not_run" } });
    }
  });
}

mountApi("/api");
mountBrain("/api");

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