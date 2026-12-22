let drawerEl;
let backdropEl;
let activeAgentId = null;
let onChat;
let threadStore;

export function initAgentDrawer({ chatApi, getThreads }) {
  drawerEl = document.getElementById("agent-drawer");
  backdropEl = drawerEl?.querySelector(".drawer-backdrop");
  threadStore = getThreads;
  onChat = chatApi;

  backdropEl?.addEventListener("click", closeAgentDrawer);
  drawerEl?.querySelector('[data-drawer="close"]')?.addEventListener("click", closeAgentDrawer);
  drawerEl?.querySelector('[data-drawer="stop"]')?.addEventListener("click", () => {
    paintDrawerTab("Session stopped (sample).");
  });

  drawerEl?.querySelectorAll(".drawer-tabs button").forEach((btn) => {
    btn.addEventListener("click", () => {
      drawerEl.querySelectorAll(".drawer-tabs button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      paintDrawerTab(`${btn.dataset.tab} view — sample shell. Wire live session on operator device.`);
    });
  });

  drawerEl?.querySelector("#drawer-chat-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeAgentId) return;
    const input = e.target.querySelector("input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    await sendDrawerChat(text);
  });
}

export function openAgentDrawer(agentId, agents) {
  if (!drawerEl) return;
  activeAgentId = agentId;
  const ag = agents.find((a) => a.id === agentId) || { name: agentId, title: "Agent" };
  drawerEl.querySelector("#drawer-name").textContent = ag.name;
  drawerEl.querySelector("#drawer-role").textContent = ag.title || "";
  drawerEl.querySelector("#drawer-workspace").textContent = `workspace: new-one / ${agentId}`;
  drawerEl.setAttribute("aria-hidden", "false");
  drawerEl.classList.add("open");
  paintDrawerChat(agents);
}

export function closeAgentDrawer() {
  drawerEl?.classList.remove("open");
  drawerEl?.setAttribute("aria-hidden", "true");
  activeAgentId = null;
}

function paintDrawerTab(text) {
  const el = drawerEl.querySelector("#drawer-tab-body");
  if (el) el.textContent = text;
}

function paintDrawerChat(agents) {
  const log = drawerEl.querySelector("#drawer-chat-log");
  if (!log || !activeAgentId) return;
  const ag = agents.find((a) => a.id === activeAgentId);
  const thread = threadStore().get(activeAgentId) || [];
  log.innerHTML = thread
    .map((m) => {
      const who = m.role === "user" ? "You" : ag?.name || "Agent";
      const sample = m.is_sample ? " · sample" : "";
      return `<div class="msg"><div class="who">${who}${sample}</div>${escapeHtml(m.content)}</div>`;
    })
    .join("");
  log.scrollTop = log.scrollHeight;
}

async function sendDrawerChat(text) {
  const thread = threadStore().get(activeAgentId) || [];
  thread.push({ role: "user", content: text });
  threadStore().set(activeAgentId, thread);
  const agents = await onChat.loadAgents();
  paintDrawerChat(agents);
  const data = await onChat.send(activeAgentId, thread);
  thread.push({ role: "assistant", content: data.content, is_sample: data.is_sample });
  threadStore().set(activeAgentId, thread);
  paintDrawerChat(agents);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export { paintDrawerChat as refreshDrawerChat };