import { describe, it } from "node:test";
import assert from "node:assert";
import { getBridgeConfig, sampleReply } from "../lib/bridge.js";

describe("model bridge", () => {
  it("defaults to ollama transport when no bridge URL", () => {
    const c = getBridgeConfig({});
    assert.equal(c.mode, "ollama");
    assert.equal(c.ollamaModel, "qwen3:4b");
  });

  it("prefers openai bridge URL", () => {
    const c = getBridgeConfig({ MODEL_BRIDGE_URL: "https://example.com/proxy" });
    assert.equal(c.mode, "openai_compatible");
  });

  it("sample reply is labelled", () => {
    const text = sampleReply({ name: "Cindy", title: "Deployments" }, "hello");
    assert.match(text, /Sample\/demo mode/);
    assert.match(text, /Cindy/);
  });
});