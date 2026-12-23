import { rosterFor, reportingLine } from "./starnet/divisions.js";
import { mountStudio } from "./studio/view.js";
let closeStudio;
import { createBullIntro } from "./hero/bull-scene.js";
import { STARNET_ROOMS, STARNET_TEAM, SAMPLE_ACTIVITY, MISSION_CARDS, KPI_SAMPLE } from "./starnet/data.js";
import { mountPixelOffice } from "./starnet/pixel-office.js";
import { initAgentDrawer, openAgentDrawer } from "./ui/agent-drawer.js";

const API_BASE =
  import.meta.env.BASE_URL === "/hub/" || import.meta.env.BASE_URL === "/hub"
    ? "/api/bridge"
    : "/api";

const BRAIN_API = API_BASE === "/api/bridge" ? `${API_BASE}/factory-brain` : "/api/factory-brain";
const FLEET_API = `${API_BASE}/fleet-status`;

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
let commandBull;
let starnetOffice;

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
  createBullIntro(canvas, texUrl, { reducedMotion, onIdle: dismiss });
  replay?.addEventListener("click", () => {
    introLayer.classList.remove("dismissed");
    setTimeout(dismiss, 4500);
  });
  if (reducedMotion) dismiss();
}

function teardownViews() {
  commandBull?.dispose?.();
  commandBull = null;
  starnetOffice?.destroy?.();
  starnetOffice = null;
}

function mountCommandBull() {
  const canvas = document.getElementById("command-bull-canvas");
  if (!canvas) return;
  const texUrl = `${import.meta.env.BASE_URL}media/bull-hero.jpg`;
  commandBull = createBullIntro(canvas, texUrl, { reducedMotion: true, onIdle: () => {} });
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
  try {
    const res = await fetch(`${API_BASE}/agents`);
    const data = await res.json();
    agents = data.agents || [];
  } catch {
    agents = [];
  }
  if (agents.length && !agents.find((a) => a.id === activeAgent)) {
    activeAgent = agents[0].id;
  }
  return agents;
}

async function sendChat(agentId, thread) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ agentId, messages: thread }),
  });
  return res.json();
}

function getThread(id) {
  if (!threads.has(id)) threads.set(id, []);
  return threads.get(id);
}

function agentName(id) {
  return agents.find((a) => a.id === id)?.name || id.toUpperCase();
}

function renderHome() {
  teardownViews();
  viewRoot.innerHTML = `
    <section class="command-hero" aria-label="Steel bull mech hero">
      <canvas id="command-bull-canvas"></canvas>
    </section>
    <section class="panel">
      <h2>Command Center</h2>
      <p class="muted small">All Studex surfaces in one tactical hub — StarNet separate rooms, operations KPIs, agents, showtime, brain.</p>
      <div class="grid-cards">
        <button type="button" class="card-link card-btn" data-jump="starnet"><strong>StarNet HQ</strong><span>Multi-room pixel office</span></button>
        <button type="button" class="card-link card-btn" data-jump="ops"><strong>Operations</strong><span>Missions &amp; fleet</span></button>
        <button type="button" class="card-link card-btn" data-jump="agents"><strong>Agent Network</strong><span>Roster chat</span></button>
        <button type="button" class="card-link card-btn" data-jump="showtime"><strong>Showtime</strong><span>6-seat Mech Chat</span></button>
        <button type="button" class="card-link card-btn" data-jump="brain"><strong>Factory Brain</strong><span>Rules &amp; modules</span></button>
        <button type="button" class="card-link card-btn" data-jump="callcentre"><strong>Call Centre</strong><span>Voice desk links</span></button>
      </div>
    </section>`;
  mountCommandBull();
  viewRoot.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.jump));
  });
}

function renderStarnet() {
  teardownViews();
  viewRoot.innerHTML = `
    <div class="starnet-view">
      <header class="starnet-top">
        <h2>STARNET HQ</h2>
        <div class="starnet-controls strap">
          <label>Division <select id="starnet-room"><option value="">Full floor</option></select></label>
          <button type="button" class="btn-ghost" id="zoom-out">−</button>
          <button type="button" class="btn-ghost" id="zoom-in">+</button>
          <button class="btn-ghost" id="direct">Showtime / Director’s desk</button>
          <button class="btn-ghost" id="services">Fleet status</button>
          <button class="btn-ghost" id="knowledge">Factory Brain</button>
        </div>
      </header>
      <p class="strap muted small" style="margin:0"><span id="division-status"></span><br>Paperclip · Oh My Hermes · Herdr — external sessions unverified</p>
      <div class="starnet-body">
        <aside class="starnet-team">
          <p class="strap" style="margin:0 0 0.5rem">Team</p>
          <div id="team-list"></div>
          <p class="strap" style="margin:0.75rem 0 0.35rem">Activity</p>
          <div class="starnet-activity" id="activity-feed"></div>
        </aside>
        <div class="starnet-floor"><canvas id="starnet-canvas" aria-label="Pixel office floor"></canvas></div>
      </div>
    </div>`;

  const teamList = viewRoot.querySelector("#team-list");
  const picker=viewRoot.querySelector('#starnet-room');
  for(const room of STARNET_ROOMS) picker.add(new Option(room.name,room.id));
  const roster=agents.length?agents:STARNET_TEAM;
  function selectRoom(roomId) {
    picker.value=roomId;
    const members=rosterFor(roomId,roster);
    teamList.replaceChildren();
    for(const member of members){
      const card=document.createElement('button');
      card.type='button';
      card.className='team-card';
      card.style.cssText='text-align:left;width:100%;color:inherit;cursor:pointer';
      const title=document.createElement('div');
      title.className='name';
      title.textContent=agentName(member.id);
      const detail=document.createElement('div');
      detail.className='task';
      detail.textContent=(member.title||'Sample')+' · Reports to '+reportingLine(member.id);
      card.append(title,detail);
      card.disabled=!agents.length;
      card.onclick=()=>openAgentDrawer(member.id,agents);
      teamList.append(card);
    }
    viewRoot.querySelector('#division-status').textContent=members.length+' '+(agents.length?'bridge profiles':'sample profiles')+' · Proposed reporting lines · Floor activity is sample data';
    viewRoot.querySelector('#direct').hidden=!!roomId&&roomId!=='showtime';
  }
  picker.onchange=()=>selectRoom(picker.value);
  selectRoom('');
  viewRoot.querySelector('#direct').onclick=()=>setView('studio');
  viewRoot.querySelector('#services').onclick=()=>setView('ops');
  viewRoot.querySelector('#knowledge').onclick=()=>setView('brain');
  viewRoot.querySelector('#activity-feed').innerHTML=SAMPLE_ACTIVITY.map(
    e=>`<div>Sample · ${escapeHtml(e.who)} — ${escapeHtml(e.msg)}</div>`
  ).join('');
  let zoom = 1;
  const canvas = viewRoot.querySelector("#starnet-canvas");
  starnetOffice = mountPixelOffice(canvas, {
    zoom,
    onPick: ({ room }) => selectRoom(room.id),
  });
  viewRoot.querySelector("#zoom-in").addEventListener("click", () => {
    zoom = Math.min(1.4, zoom + 0.1);
    starnetOffice.setZoom(zoom);
  });
  viewRoot.querySelector("#zoom-out").addEventListener("click", () => {
    zoom = Math.max(0.8, zoom - 0.1);
    starnetOffice.setZoom(zoom);
  });
}

async function renderOps() {
  teardownViews();
  let fleetOnline = KPI_SAMPLE.fleetOnline;
  let fleetTag = KPI_SAMPLE.fleetLabel;
  try {
    const res = await fetch(FLEET_API);
    const data = await res.json();
    fleetOnline = (data.services || []).filter((s) => s.state && s.state !== "unconfigured").length;
    fleetTag = data.is_sample ? "Sample" : "Live";
  } catch {
    /* sample */
  }

  viewRoot.innerHTML = `
    <header class="panel" style="margin-bottom:1rem">
      <h2>Operations Center</h2>
      <p class="muted small">Tactical ops board. KPI strip uses <span class="sample-tag">Sample Data</span> except fleet count from bridge when available.</p>
    </header>
    <div class="kpi-strip">
      <div class="kpi"><div class="label">Active ops</div><div class="value">${KPI_SAMPLE.activeOps}</div><span class="sample-tag">SAMPLE</span></div>
      <div class="kpi"><div class="label">Completed</div><div class="value">${KPI_SAMPLE.completed}</div><span class="sample-tag">SAMPLE</span></div>
      <div class="kpi"><div class="label">Action items</div><div class="value">${KPI_SAMPLE.actionItems}</div><span class="sample-tag">SAMPLE</span></div>
      <div class="kpi"><div class="label">Fleet online</div><div class="value">${fleetOnline}</div><span class="sample-tag">${escapeHtml(fleetTag.toUpperCase())}</span></div>
    </div>
    <section class="panel">
      <h2>Missions</h2>
      <div class="mission-grid">
        ${MISSION_CARDS.map(
          (m) => `
          <article class="mission-card">
            <div style="display:flex;justify-content:space-between;gap:0.5rem;align-items:flex-start">
              <h3>${escapeHtml(m.title)}</h3>
              <span class="status-pill ${m.status.toLowerCase()}">${m.status}</span>
            </div>
            <p class="muted small">${escapeHtml(m.note)}</p>
            <p class="strap" style="margin:0.35rem 0">Agents · ${m.agents}</p>
            <div class="progress-bar"><span style="width:${m.progress}%"></span></div>
          </article>`,
        ).join("")}
      </div>
    </section>
    <section class="panel" id="fleet-panel"><h2>Fleet integration</h2><p class="muted small">Loading…</p></section>`;

  try {
    const res = await fetch(FLEET_API);
    const data = await res.json();
    const svc = (data.services || [])
      .map(
        (s) =>
          `<tr><td>${escapeHtml(s.label || s.id)}</td><td>${escapeHtml(s.state)}</td><td>${escapeHtml(s.detail || "")}</td></tr>`,
      )
      .join("");
    document.getElementById("fleet-panel").innerHTML = `
      <h2>Fleet integration</h2>
      <p class="strap">${data.is_sample ? "SAMPLE DATA" : "LIVE"} — ${escapeHtml(data.label || "")}</p>
      <table class="dispatch-table"><thead><tr><th>Service</th><th>State</th><th>Detail</th></tr></thead><tbody>${svc}</tbody></table>`;
  } catch (e) {
    document.getElementById("fleet-panel").innerHTML = `<h2>Fleet integration</h2><p>${escapeHtml(e.message)}</p>`;
  }
}

function renderAgents() {
  teardownViews();
  const chips = agents
    .map(
      (a) =>
        `<button type="button" class="agent-chip ${a.id === activeAgent ? "active" : ""}" data-agent="${a.id}">${a.name}</button>`,
    )
    .join("");
  const ag = agents.find((a) => a.id === activeAgent);
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Agent Network</h2>
      <p class="strap">${ag ? `${ag.name} · ${ag.title}` : "Select an agent"}</p>
      <button type="button" class="btn-ghost" id="open-drawer" style="margin-bottom:0.5rem">Open drawer session</button>
      <div class="agent-list" id="agent-chips">${chips}</div>
      <div class="chat-log" id="chat-log" aria-live="polite"></div>
      <form class="chat-form" id="chat-form">
        <input name="msg" placeholder="Message ${ag?.name || "agent"}…" autocomplete="off" />
        <button type="submit">Send</button>
      </form>
    </section>`;
  paintChat();
  viewRoot.querySelector("#open-drawer")?.addEventListener("click", () => openAgentDrawer(activeAgent, agents));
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
    const data = await sendChat(activeAgent, thread);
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

function renderShowtime() {
  teardownViews();
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Showtime · 6-seat Mech Chat</h2>
      <p class="muted small">Embedded stage when served on same host; otherwise open local dev server.</p>
      <a class="btn-ghost" href="${LINKS.showtime}" target="_blank" rel="noopener" style="display:inline-block;margin-bottom:0.75rem">Open Showtime tab</a>
      <iframe title="Showtime stage" src="${LINKS.showtime}" style="width:100%;height:min(65vh,640px);border:1px solid var(--line);background:#050503"></iframe>
    </section>`;
}

function renderCallCentre() {
  teardownViews();
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Call Centre</h2>
      <p class="muted small">OpenClaw voice desk + team console — sample SSE in call-centre app.</p>
      <div class="grid-cards">
        <a class="card-link" href="${LINKS.callClient}" target="_blank" rel="noopener"><strong>Client view</strong><span>POPIA opt-in flow</span></a>
        <a class="card-link" href="${LINKS.callTeam}" target="_blank" rel="noopener"><strong>Team console</strong><span>Agent monitor</span></a>
        <button type="button" class="card-link card-btn" data-jump="starnet"><strong>Comms room</strong><span>StarNet HQ floor</span></button>
      </div>
    </section>`;
  viewRoot.querySelector("[data-jump]")?.addEventListener("click", () => setView("starnet"));
}

function renderArcade() {
  teardownViews();
  viewRoot.innerHTML = `
    <section class="panel">
      <h2>Arcade &amp; Gaming</h2>
      <p class="muted small">Studex Home arcade slots — public-safe copy only.</p>
      <div class="grid-cards">
        <div class="card-link"><strong>Arcade web build</strong><span>SAMPLE · coming soon</span></div>
        <div class="card-link"><strong>Mech hangar title</strong><span>Local Godot slot</span></div>
        <a class="card-link" href="https://github.com/TumeloRamaphosa/new-one/blob/cursor/studex-hub-showtime-callcentre-221b/gamer/studio/PLAN.md" target="_blank" rel="noopener"><strong>Studio plan</strong><span>gamer/studio/PLAN.md</span></a>
        <button type="button" class="card-link card-btn" data-jump="starnet">Open arcade room</button>
      </div>
    </section>`;
  viewRoot.querySelector("[data-jump]")?.addEventListener("click", () => setView("starnet"));
}

async function renderBrain() {
  teardownViews();
  viewRoot.innerHTML = `<section class="panel"><h2>Factory Brain</h2><p class="muted">Loading…</p></section>`;
  try {
    const res = await fetch(BRAIN_API);
    const brain = await res.json();
    const mods = (brain.modules || [])
      .map(
        (m) =>
          `<li><strong>${escapeHtml(m.id)}</strong> · ${escapeHtml(m.path)}<br><span class="muted small">${escapeHtml(m.role)}</span></li>`,
      )
      .join("");
    const decisions = (brain.decision_log || [])
      .slice()
      .reverse()
      .map((d) => `<li><span class="strap">${escapeHtml(d.date)}</span> ${escapeHtml(d.decision)}</li>`)
      .join("");
    viewRoot.innerHTML = `
      <section class="panel">
        <h2>Factory Brain</h2>
        <p class="muted small">PR #${brain.active_work?.pull_request || "12"} · read <code>AGENTS.md</code> before coding.</p>
        <h3 class="strap" style="color:var(--accent)">Modules</h3>
        <ul style="padding-left:1rem;font-size:12px;line-height:1.5">${mods}</ul>
        <h3 class="strap" style="color:var(--accent);margin-top:1rem">Decision log</h3>
        <ul style="padding-left:1rem;font-size:12px;line-height:1.5">${decisions}</ul>
      </section>`;
  } catch (e) {
    viewRoot.innerHTML = `<section class="panel"><h2>Factory Brain</h2><p>${escapeHtml(e.message)}</p></section>`;
  }
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const views = {
  studio: () => { teardownViews(); closeStudio = mountStudio(viewRoot, sendChat, BRAIN_API, LINKS.vault); },
  home: renderHome,
  starnet: renderStarnet,
  ops: () => renderOps(),
  showtime: renderShowtime,
  agents: () => loadAgents().then(renderAgents),
  callcentre: renderCallCentre,
  arcade: renderArcade,
  brain: () => renderBrain(),
  studio: () => setView("starnet"),
  phathu: () => openAgentDrawer("phathu", agents),
  tools: renderShowtime,
};

function setView(name) {
  closeStudio?.(); closeStudio = null;
  const fn = views[name] || views.home;
  Promise.resolve(fn()).then(() => {
    document.querySelectorAll("[data-view]").forEach((el) => {
      el.classList.toggle("active", el.dataset.view === name);
    });
  });
  const hash = name === "starnet" ? "" : name;
  if (location.hash.replace("#", "") !== hash) location.hash = hash;
}

function initNav() {
  document.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });
  const hash = location.hash.replace("#", "") || "home";
  setView(views[hash] ? hash : "starnet");
}

initAgentDrawer({
  getAgents: () => agents,
  getThreads: () => threads,
  chatApi: {
    loadAgents,
    send: sendChat,
  },
});

setupIntro();
refreshHealth();
loadAgents().then(() => {
  initNav();
});
