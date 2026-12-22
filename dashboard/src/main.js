import { createBullIntro } from "./hero/bull-scene.js";

const API_BASE =
  import.meta.env.BASE_URL === "/hub/" || import.meta.env.BASE_URL === "/hub"
    ? "/api/bridge"
    : "/api";

const BRAIN_API = API_BASE === "/api/bridge" ? `${API_BASE}/factory-brain` : "/api/factory-brain";
const FLEET_API = `${API_BASE}/fleet-status`;
const STUDIO_MOCKUP = `${import.meta.env.BASE_URL || "/"}../design/studio-hq/mockup.html`.replace(
  "//",
  "/",
);

const viewRoot = document.getElementById("view-root");
const introLayer = document.getElementById("intro-layer");
const modePill = document.getElementById("global-mode-pill");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const LINKS = {
  vault: window.location.origin.includes("3010") ? "http://localhost:3000/" : "/",
  callClient: "http://localhost:3001/",
  callTeam: "http://localhost:3001/team",
  showtime: "http://localhost:3002/",
};

let agents = [];
let activeAgent = "cindy";
const threads = new Map();

let bull;
function setupIntro() {
  const skip = document.getElementById("btn-skip-intro");
  const replay = document.getElementById("btn-replay-intro");
  const canvas = document.getElementById("bull-canvas");
  const dismiss = () => {
    introLayer.classList.add("dismissed");
    introLayer.setAttribute("aria-hidden", "true");
    replay?.classList.remove("hidden");
  };
  skip?.addEventListener("click", dismiss);
  const texUrl = `${import.meta.env.BASE_URL}media/bull-hero.jpg`;
  bull = createBullIntro(canvas, texUrl, {
    reducedMotion,
    onIdle: dismiss,
  });
  replay?.addEventListener("click", () => {
    introLayer.classList.remove("dismissed");
    bull?.replay();
    setTimeout(dismiss, 4500);
  });
  if (reducedMotion) dismiss();
}

async function refreshHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    if (data.sample_mode) {
      modePill.textContent = "Sample data mode";
      modePill.classList.remove("live");
    } else {
      modePill.textContent = "Live bridge";
      modePill.classList.add("live");
    }
  } catch {
    modePill.textContent = "Sample data mode";
  }
}

async function loadAgents() {
  const res = await fetch(`${API_BASE}/agents`);
  const data = await res.json();
  agents = data.agents || [];
  if (agents.length && !agents.find((a) => a.id === activeAgent)) {
    activeAgent = agents[0].id;
  }
}

function renderHome() {
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Command centre</h2>
      <p style="color:var(--muted);font-size:12px;margin:0 0 1rem">One thumb-friendly hub for agents, voice, media, calls, and showtime.</p>
      <div class="grid-cards">
        <a class="card-link" href="#agents"><strong>Agents</strong><span>Cindy + full Studex roster chat</span></a>
        <a class="card-link" href="#phathu"><strong>Phathu</strong><span>Push-to-talk talking agent</span></a>
        <a class="card-link" href="#ops"><strong>Deployments</strong><span>Cindy &amp; Sentinel dispatch board</span></a>
        <a class="card-link" href="#brain"><strong>Factory Brain</strong><span>Modules, rules, decision log</span></a>
        <a class="card-link" href="#studio"><strong>Studio HQ</strong><span>Pixel dashboard design</span></a>
        <a class="card-link" href="#arcade"><strong>Arcade</strong><span>Game studio plan</span></a>
        <a class="card-link" href="#tools"><strong>Tools</strong><span>Vault, call centre, Showtime</span></a>
      </div>
    </section>`;
}

function getThread(id) {
  if (!threads.has(id)) threads.set(id, []);
  return threads.get(id);
}

function renderAgents() {
  const chips = agents
    .map(
      (a) =>
        `<button type="button" class="agent-chip ${a.id === activeAgent ? "active" : ""}" data-agent="${a.id}">${a.name}</button>`,
    )
    .join("");
  const ag = agents.find((a) => a.id === activeAgent);
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Command &amp; agents</h2>
      <p class="strap" style="margin:0 0 0.75rem">${ag ? `${ag.name} · ${ag.title}` : "Select an agent"}</p>
      <div class="agent-list" id="agent-chips">${chips}</div>
      <div class="chat-log" id="chat-log" aria-live="polite"></div>
      <form class="chat-form" id="chat-form">
        <input name="msg" placeholder="Message ${ag?.name || "agent"}…" autocomplete="off" />
        <button type="submit">Send</button>
      </form>
    </section>`;
  paintChat();
  viewRoot.querySelectorAll(".agent-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeAgent = btn.dataset.agent;
      renderAgents();
    });
  });
  viewRoot.querySelector("#chat-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = e.target.msg;
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    const thread = getThread(activeAgent);
    thread.push({ role: "user", content: text });
    paintChat();
    const res = await fetch(`${API_BASE}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentId: activeAgent, messages: thread }),
    });
    const data = await res.json();
    thread.push({ role: "assistant", content: data.content, is_sample: data.is_sample });
    paintChat();
  });
}

function paintChat() {
  const log = document.getElementById("chat-log");
  if (!log) return;
  const ag = agents.find((a) => a.id === activeAgent);
  const thread = getThread(activeAgent);
  log.innerHTML = thread
    .map((m) => {
      const who = m.role === "user" ? "You" : ag?.name || "Agent";
      const sample = m.is_sample ? " · sample" : "";
      return `<div class="msg"><div class="who">${who}${sample}</div>${escapeHtml(m.content)}</div>`;
    })
    .join("");
  log.scrollTop = log.scrollHeight;
}

function renderPhathu() {
  const defaultModel = "qwen3:4b";
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Phathu talking agent</h2>
      <p style="font-size:12px;color:var(--muted)">Push-to-talk (Web Speech API) with text fallback. Replies use browser TTS unless muted.</p>
      <label class="strap">Model
        <select id="phathu-model" style="margin-left:0.5rem;background:var(--ground);color:var(--ink);border:1px solid var(--line)">
          <option value="${defaultModel}">${defaultModel}</option>
          <option value="llama3.2:3b">llama3.2:3b</option>
          <option value="gemma3:4b">gemma3:4b</option>
        </select>
      </label>
      <div class="phathu-wave" id="phathu-wave">${"<span></span>".repeat(12)}</div>
      <div class="chat-log" id="phathu-log"></div>
      <div style="display:flex;gap:0.35rem;flex-wrap:wrap;margin-top:0.5rem">
        <button type="button" class="btn-ghost" id="ptt">Hold to talk</button>
        <button type="button" class="btn-ghost" id="phathu-mute">Mute TTS</button>
        <button type="button" class="btn-ghost" id="phathu-replay">Replay last</button>
      </div>
      <form class="chat-form" id="phathu-text" style="margin-top:0.5rem">
        <input placeholder="Type if mic unavailable…" />
        <button type="submit">Send</button>
      </form>
    </section>`;
  const wave = document.getElementById("phathu-wave");
  const log = document.getElementById("phathu-log");
  let muted = false;
  let lastUtterance = "";
  const phathuAgent = {
    id: "phathu",
    name: "Phathu",
    title: "Talking agent",
    system:
      "You are Phathu, a concise Studex talking agent. Replies must be short (1-3 sentences) for speech. Label sample mode when applicable.",
  };

  async function speakReply(text) {
    lastUtterance = text;
    log.innerHTML += `<div class="msg"><div class="who">Phathu</div>${escapeHtml(text)}</div>`;
    if (muted || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text.replace(/\[.*?\]/g, ""));
    window.speechSynthesis.speak(u);
  }

  async function sendText(text) {
    wave.classList.add("active");
    const res = await fetch(`${API_BASE}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agentId: "phathu",
        model: document.getElementById("phathu-model").value,
        messages: [
          { role: "user", content: text },
        ],
      }),
    });
    const data = await res.json();
    wave.classList.remove("active");
    await speakReply(data.content);
  }

  document.getElementById("phathu-mute").addEventListener("click", () => {
    muted = !muted;
  });
  document.getElementById("phathu-replay").addEventListener("click", () => {
    if (lastUtterance && window.speechSynthesis) {
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(lastUtterance));
    }
  });

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const ptt = document.getElementById("ptt");
  if (SpeechRecognition) {
    const rec = new SpeechRecognition();
    rec.lang = "en-ZA";
    rec.interimResults = false;
    const start = () => {
      wave.classList.add("active");
      rec.start();
    };
    const stop = () => rec.stop();
    ptt.addEventListener("mousedown", start);
    ptt.addEventListener("touchstart", (e) => {
      e.preventDefault();
      start();
    });
    ptt.addEventListener("mouseup", stop);
    ptt.addEventListener("touchend", stop);
    rec.onresult = (ev) => {
      const text = ev.results[0][0].transcript;
      sendText(text);
    };
    rec.onerror = () => wave.classList.remove("active");
  } else {
    ptt.textContent = "Mic not supported — use text";
    ptt.disabled = true;
  }

  document.getElementById("phathu-text").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = e.target.querySelector("input").value.trim();
    if (v) sendText(v);
    e.target.reset();
  });
}

async function renderOps() {
  const rows = [
    ["sample-deploy-01", "Cindy", "Staging", "Sample data — awaiting live bridge"],
    ["sample-deploy-02", "Sentinel", "Review", "Security checklist queued"],
    ["sample-patch-03", "Cindy", "Rollback ready", "Demo row only"],
  ];
  let fleetHtml = "<p style='color:var(--muted);font-size:12px'>Loading fleet health…</p>";
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Deployments / dispatch</h2>
      <p style="font-size:12px;color:var(--muted)">Cindy (deployments) + Sentinel (watch). Fleet panel folded from Octopoda integration (PR #14).</p>
      <table class="dispatch-table">
        <thead><tr><th>ID</th><th>Owner</th><th>Status</th><th>Notes</th></tr></thead>
        <tbody>
          ${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join("")}
        </tbody>
      </table>
    </section>
    <section class="panel" id="fleet-panel">
      <h2>Fleet integration health</h2>
      ${fleetHtml}
    </section>`;
  try {
    const res = await fetch(FLEET_API);
    const data = await res.json();
    const svc = (data.services || [])
      .map(
        (s) =>
          `<tr><td>${escapeHtml(s.label || s.id)}</td><td>${escapeHtml(s.state)}</td><td>${escapeHtml(s.detail || "")}</td></tr>`,
      )
      .join("");
    const smoke = data.smoke_test || data.smoke;
    document.getElementById("fleet-panel").innerHTML = `
      <h2>Fleet integration health</h2>
      <p class="strap" style="margin:0 0 0.5rem">${data.is_sample ? "SAMPLE DATA" : "LIVE"} — ${escapeHtml(data.label || "")}</p>
      <table class="dispatch-table"><thead><tr><th>Service</th><th>State</th><th>Detail</th></tr></thead><tbody>${svc}</tbody></table>
      <p style="font-size:11px;color:var(--muted);margin-top:0.75rem">Smoke: ${escapeHtml(smoke?.state || "—")} — ${escapeHtml(smoke?.detail || "")}</p>`;
  } catch (e) {
    document.getElementById("fleet-panel").innerHTML = `<h2>Fleet integration health</h2><p>${escapeHtml(e.message)}</p>`;
  }
}

async function renderBrain() {
  viewRoot.innerHTML = `<section class="panel"><h2>Factory Brain</h2><p style="color:var(--muted)">Loading…</p></section>`;
  try {
    const res = await fetch(BRAIN_API);
    const brain = await res.json();
    const mods = (brain.modules || [])
      .map(
        (m) =>
          `<li><strong>${escapeHtml(m.id)}</strong> · ${escapeHtml(m.path)}<br><span style="color:var(--muted);font-size:11px">${escapeHtml(m.role)} — ${escapeHtml((m.owners || []).join(", "))}</span></li>`,
      )
      .join("");
    const decisions = (brain.decision_log || [])
      .slice()
      .reverse()
      .map(
        (d) =>
          `<li><span class="strap">${escapeHtml(d.date)}</span> ${escapeHtml(d.decision)}</li>`,
      )
      .join("");
    const rules = (brain.sanitization?.forbidden_in_git || [])
      .map((r) => `<li>${escapeHtml(r)}</li>`)
      .join("");
    viewRoot.innerHTML = `
      <section class="panel">
        <h2>Factory Brain</h2>
        <p style="font-size:12px;color:var(--muted)">Read <code>AGENTS.md</code> + <code>FACTORY_BRAIN.json</code> before coding. PR #${brain.active_work?.pull_request || "12"} on branch <code>${escapeHtml(brain.active_work?.branch || "")}</code>.</p>
        <p class="strap">${escapeHtml(brain.active_work?.policy || "")}</p>
        <h3 class="strap" style="color:var(--accent);margin:1rem 0 0.5rem">Active modules</h3>
        <ul style="padding-left:1rem;font-size:12px;line-height:1.5">${mods}</ul>
        <h3 class="strap" style="color:var(--accent);margin:1rem 0 0.5rem">Sanitization</h3>
        <ul style="padding-left:1rem;font-size:12px">${rules}</ul>
        <h3 class="strap" style="color:var(--accent);margin:1rem 0 0.5rem">Decision log</h3>
        <ul style="padding-left:1rem;font-size:12px;line-height:1.5">${decisions}</ul>
      </section>`;
  } catch (e) {
    viewRoot.innerHTML = `<section class="panel"><h2>Factory Brain</h2><p>${escapeHtml(e.message)}</p></section>`;
  }
}

function renderStudio() {
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Studio HQ</h2>
      <p style="font-size:12px;color:var(--muted)">Paperclip + AgentCraft pixel dashboard (design from PR #13). Sample mockup — read <code>AGENTCRAFT.md</code> for SR-71 setup (external clone, no submodule).</p>
      <a class="btn-ghost" style="display:inline-block;margin-bottom:0.75rem" href="${window.location.origin}/design/studio-hq/mockup.html" target="_blank" rel="noopener">Open full mockup</a>
      <iframe title="Studio HQ mockup" src="${window.location.origin}/design/studio-hq/mockup.html" style="width:100%;height:min(60vh,520px);border:1px solid var(--line);background:#050503"></iframe>
    </section>`;
}

function renderArcade() {
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Studex Arcade</h2>
      <p style="font-size:12px;color:var(--muted)">Folded from Studex Home hub + game studio plan. Talk to <a href="#agents" style="color:var(--accent)">Gamer</a> for updates.</p>
      <div class="grid-cards">
        <div class="card-link"><strong>Mech hangar title</strong><span>Godot multiplayer — local build slot (private codename not shown in public hub)</span><span class="strap" style="display:block;margin-top:0.5rem">SAMPLE · coming soon</span></div>
        <div class="card-link"><strong>Studex Arcade web</strong><span>Browser arcade build</span><span class="strap" style="display:block;margin-top:0.5rem">SAMPLE · coming soon</span></div>
        <a class="card-link" href="https://github.com/TumeloRamaphosa/new-one/blob/cursor/studex-hub-showtime-callcentre-221b/gamer/studio/PLAN.md" target="_blank" rel="noopener"><strong>Studio plan</strong><span>gamer/studio/PLAN.md</span></a>
      </div>
    </section>`;
}

function renderTools() {
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Connected tools</h2>
      <div class="grid-cards">
        <a class="card-link" href="${LINKS.vault}" target="_blank" rel="noopener"><strong>Media vault</strong><span>Public-domain library</span></a>
        <a class="card-link" href="${LINKS.callClient}" target="_blank" rel="noopener"><strong>Call centre</strong><span>24/7 client view</span></a>
        <a class="card-link" href="${LINKS.callTeam}" target="_blank" rel="noopener"><strong>Team console</strong><span>Agent call monitor</span></a>
        <a class="card-link" href="${LINKS.showtime}" target="_blank" rel="noopener"><strong>Showtime</strong><span>Live stage + coding pane</span></a>
      </div>
    </section>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const views = {
  home: renderHome,
  agents: () => loadAgents().then(renderAgents),
  phathu: renderPhathu,
  ops: () => renderOps(),
  brain: () => renderBrain(),
  studio: renderStudio,
  arcade: renderArcade,
  tools: renderTools,
};

function setView(name) {
  const fn = views[name] || views.home;
  fn();
  document.querySelectorAll("[data-view]").forEach((el) => {
    el.classList.toggle("active", el.dataset.view === name);
  });
  location.hash = name === "home" ? "" : name;
}

function initNav() {
  document.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });
  const hash = location.hash.replace("#", "") || "home";
  setView(views[hash] ? hash : "home");
}

setupIntro();
refreshHealth();
loadAgents();
initNav();