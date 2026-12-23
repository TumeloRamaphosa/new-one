/**
 * OS Model Bridge — OpenAI-compatible or Ollama chat backends.
 */

const SAMPLE_LABEL = "Sample/demo mode — configure MODEL_BRIDGE_URL or OLLAMA_BASE_URL for live models.";

export function getBridgeConfig(env = process.env) {
  const modelBridgeUrl = (env.MODEL_BRIDGE_URL || "").trim().replace(/\/$/, "");
  const ollamaBase = (env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").trim().replace(/\/$/, "");
  const ollamaModel = (env.OLLAMA_MODEL || "qwen3:4b").trim();
  const bridgeModel = (env.MODEL_BRIDGE_MODEL || ollamaModel).trim();
  const apiKey = (env.MODEL_BRIDGE_API_KEY || "").trim();

  let mode = "sample";
  if (modelBridgeUrl) mode = "openai_compatible";
  else if (ollamaBase) mode = "ollama";

  return { mode, modelBridgeUrl, ollamaBase, ollamaModel, bridgeModel, apiKey };
}

export function sampleReply(agent, userText) {
  const snippet = (userText || "").slice(0, 120);
  return (
    `[${SAMPLE_LABEL}]\n\n` +
    `${agent.name} (${agent.title}): I received your message` +
    (snippet ? ` — “${snippet}${userText.length > 120 ? "…" : ""}”` : "") +
    `. Connect MODEL_BRIDGE_URL or OLLAMA_BASE_URL to get live model replies.`
  );
}

export async function chatCompletion({ config, agent, messages, fetchImpl = fetch }) {
  const system = { role: "system", content: agent.system };
  const payloadMessages = [system, ...messages];

  if (config.mode === "openai_compatible" && config.modelBridgeUrl) {
    const url = `${config.modelBridgeUrl}/v1/chat/completions`;
    const headers = { "Content-Type": "application/json" };
    if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;

    const res = await fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: config.bridgeModel,
        messages: payloadMessages,
        stream: false,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Bridge HTTP ${res.status}: ${text.slice(0, 200)}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) throw new Error("Bridge returned empty completion");
    return { content, mode: "openai_compatible", is_sample: false };
  }

  if (config.mode === "ollama" && config.ollamaBase) {
    const url = `${config.ollamaBase}/api/chat`;
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.ollamaModel,
        messages: payloadMessages,
        stream: false,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Ollama HTTP ${res.status}: ${text.slice(0, 200)}`);
    }
    const data = await res.json();
    const content = data?.message?.content;
    if (!content) throw new Error("Ollama returned empty message");
    return { content, mode: "ollama", is_sample: false };
  }

  return {
    content: sampleReply(agent, messages.filter((m) => m.role === "user").slice(-1)[0]?.content || ""),
    mode: "sample",
    is_sample: true,
  };
}

export async function chatWithFallback(opts) {
  try {
    return await chatCompletion(opts);
  } catch (err) {
    const agent = opts.agent;
    const lastUser =
      opts.messages.filter((m) => m.role === "user").slice(-1)[0]?.content || "";
    return {
      content:
        `[Bridge unreachable — falling back to sample/demo]\n\n` +
        sampleReply(agent, lastUser) +
        `\n\n(Detail: ${err.message})`,
      mode: "sample",
      is_sample: true,
      error: err.message,
    };
  }
}