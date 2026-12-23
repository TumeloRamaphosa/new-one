/* Studex Factory Command — Tools & Memberships panel.
   Names only, no keys. Never labels a tile as live-linked or voice-enabled.
   Call mountToolsPanel(element). */
(function (global) {
  const CONNECTORS = [
    "Notion", "Slack", "ClickUp", "Airtable", "Google Drive", "Gmail",
    "Granola", "GitHub", "Vercel", "Cloudflare", "Firebase", "Base44",
    "Shopify (StudEx Meat)", "Apollo", "Apify", "AgentMail", "Higgsfield",
    "Discord", "X", "Twilio"
  ];
  const MODELS = [
    { name: "Model House", note: "listed by LLM ENGINEER, not live-checked" },
    { name: "Local models on both Macs", note: "listed by LLM ENGINEER, not live-checked" },
    { name: "Ollama Cloud", note: "listed by LLM ENGINEER — needs owner sign-in" },
    { name: "OpenRouter", note: "listed by LLM ENGINEER, not live-checked" },
    { name: "ElevenLabs", note: "listed by LLM ENGINEER — needs owner sign-in" }
  ];
  const MEMBERSHIPS = [
    "MiniMax", "Blotato", "Orgo", "Ollama Cloud", "ElevenLabs"
  ];

  const LISTED = "listed by bots, not live-checked";
  const SIGNIN = "needs owner sign-in";

  global.STUDEX_TOOLS = {
    connectors: CONNECTORS.map(name => ({ name, status: LISTED })),
    models: MODELS,
    memberships: MEMBERSHIPS.map(name => ({ name, status: SIGNIN }))
  };

  function tile(name, status, kind) {
    const cls = kind === "signin" ? "tool-tile tool-tile--signin" : "tool-tile";
    return '<div class="' + cls + '"><div class="tool-tile-name">' + escapeHtml(name) +
      '</div><div class="tool-tile-status">' + escapeHtml(status) + '</div></div>';
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function mountToolsPanel(el) {
    if (!el) return;
    el.classList.add("tools-panel");
    el.innerHTML = `
      <div class="tools-intro">Read-only names. No keys, no live check. A tile is only marked ready after a real authenticated check — none of these have had one yet.</div>
      <div class="tools-group">
        <h3>Connected via bots</h3>
        <p class="tools-hint">Status on every tile: ${escapeHtml(LISTED)}.</p>
        <div class="tools-grid">${CONNECTORS.map(n => tile(n, LISTED, "listed")).join("")}</div>
      </div>
      <div class="tools-group">
        <h3>Models <span class="tools-sub">from LLM ENGINEER</span></h3>
        <div class="tools-grid">${MODELS.map(m => tile(m.name, m.note, m.note.indexOf("sign-in") >= 0 ? "signin" : "listed")).join("")}</div>
      </div>
      <div class="tools-group">
        <h3>Memberships needing Tumelo's own sign-in</h3>
        <p class="tools-hint">Do this in a 1:1 chat, not in the group room. Status: ${escapeHtml(SIGNIN)}.</p>
        <div class="tools-grid">${MEMBERSHIPS.map(n => tile(n, SIGNIN, "signin")).join("")}</div>
      </div>
    `;
  }

  global.mountToolsPanel = mountToolsPanel;
})(window);
