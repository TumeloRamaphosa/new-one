const BRIDGE_BASE = import.meta.env.VITE_BRIDGE_URL || "";

export async function fetchBridgeHealth() {
  try {
    const res = await fetch(`${BRIDGE_BASE}/api/health`);
    if (!res.ok) throw new Error("health unavailable");
    return res.json();
  } catch {
    return { ok: false, is_sample_default: true, mode: "sample" };
  }
}

export async function fetchAgents() {
  const res = await fetch(`${BRIDGE_BASE}/api/agents`);
  if (!res.ok) throw new Error("agents unavailable");
  const data = await res.json();
  return data.agents || [];
}

export async function sendStageChat(agentId, userText, prior = []) {
  const messages = [...prior, { role: "user", content: userText }];
  const res = await fetch(`${BRIDGE_BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ agentId, messages }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "chat failed");
  return data;
}

export function sampleReplyFor(agentId, prompt) {
  const name = agentId.toUpperCase();
  return `[SAMPLE MODE] ${name} acknowledges the stage prompt: "${prompt.slice(0, 120)}". Wire MODEL_BRIDGE_URL or OLLAMA_BASE_URL on model-bridge for live replies.`;
}