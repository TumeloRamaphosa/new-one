import { StageController } from "./stage/stage-controller.js";
import { DEFAULT_GUEST_SEATS } from "./config/seats.js";
import {
  fetchAgents,
  fetchBridgeHealth,
  sendStageChat,
  sampleReplyFor,
} from "./bridge-client.js";

const transcriptEl = document.getElementById("transcript");
const terminalEl = document.getElementById("terminal");
const fileListEl = document.getElementById("file-list");
const editorEl = document.getElementById("editor");
const codeLogEl = document.getElementById("code-log");
const stageRoot = document.getElementById("stage-root");
const seatPickersEl = document.getElementById("seat-pickers");
const stageAgentSelect = document.getElementById("stage-agent");
const stageForm = document.getElementById("stage-form");
const stagePromptEl = document.getElementById("stage-prompt");
const modeBanner = document.getElementById("mode-banner");
const replayBtn = document.getElementById("btn-replay-sample");

let stage;
let agents = [];
let activeFileIndex = 0;
let codeFiles = [];
let sampleTimers = [];
let chatThreads = new Map();

function logTerminal(msg) {
  terminalEl.textContent += `${msg}\n`;
  terminalEl.scrollTop = terminalEl.scrollHeight;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function appendTranscript(line) {
  const li = document.createElement("li");
  li.innerHTML = `<span class="who">${escapeHtml(line.name)}</span><br>${escapeHtml(line.text)}`;
  transcriptEl.appendChild(li);
  transcriptEl.scrollTop = transcriptEl.scrollHeight;
  stage?.setSpeakingForSpeaker(line.speaker);
}

function renderFileList() {
  fileListEl.innerHTML = "";
  codeFiles.forEach((f, i) => {
    const li = document.createElement("li");
    li.textContent = f.path;
    li.classList.toggle("active", i === activeFileIndex);
    li.addEventListener("click", () => {
      activeFileIndex = i;
      renderFileList();
      editorEl.textContent = f.content ?? "";
    });
    fileListEl.appendChild(li);
  });
}

function appendCodeLog(line) {
  codeLogEl.textContent += line;
  codeLogEl.scrollTop = codeLogEl.scrollHeight;
}

function clearSampleTimers() {
  for (const t of sampleTimers) clearTimeout(t);
  sampleTimers = [];
}

function buildSeatPickers(roster) {
  seatPickersEl.innerHTML = "";
  for (const g of DEFAULT_GUEST_SEATS) {
    const wrap = document.createElement("span");
    wrap.className = "seat-pick";
    const label = document.createElement("label");
    label.textContent = `S${g.slot + 1}`;
    label.htmlFor = `pick-${g.slot}`;
    const sel = document.createElement("select");
    sel.id = `pick-${g.slot}`;
    for (const a of roster) {
      const opt = document.createElement("option");
      opt.value = a.id;
      opt.textContent = a.name;
      if (a.id === g.agentId) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener("change", () => {
      stage.swapGuestSeat(g.slot, sel.value);
      syncStageAgentSelect();
    });
    wrap.append(label, sel);
    seatPickersEl.appendChild(wrap);
  }
}

function syncStageAgentSelect() {
  const opts = [];
  opts.push({ id: "host", label: "Studex (host — routes to Cindy)" });
  for (const g of DEFAULT_GUEST_SEATS) {
    const seat = stage.seats[g.slot];
    if (seat?.agentId) {
      const a = agents.find((x) => x.id === seat.agentId);
      opts.push({ id: seat.agentId, label: a ? `${a.name}` : seat.agentId });
    }
  }
  const prev = stageAgentSelect.value;
  stageAgentSelect.innerHTML = "";
  for (const o of opts) {
    const opt = document.createElement("option");
    opt.value = o.id === "host" ? "cindy" : o.id;
    opt.textContent = o.label;
    stageAgentSelect.appendChild(opt);
  }
  if ([...stageAgentSelect.options].some((o) => o.value === prev)) {
    stageAgentSelect.value = prev;
  } else {
    stageAgentSelect.value = stage.agentIdForActive();
  }
}

function wireStageChrome() {
  stageRoot.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      stageRoot.querySelectorAll(".stage-btn[data-view]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      stage.setViewMode(btn.dataset.view);
    });
  });

  stageForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = stagePromptEl.value.trim();
    if (!text) return;
    const agentId = stageAgentSelect.value;
    const prior = chatThreads.get(agentId) || [];
    logTerminal(`[stage] → ${agentId}: ${text}`);
    stage.setSpeakingForSpeaker(agentId === "cindy" && stage.activeSlot === 0 ? "host" : agentId);
    try {
      const result = await sendStageChat(agentId, text, prior);
      const reply = result.content || "";
      const sample = result.is_sample || result.mode === "sample";
      logTerminal(`[${agentId}${sample ? " sample" : ""}] ${reply}`);
      const agent = agents.find((a) => a.id === agentId);
      appendTranscript({
        speaker: agentId,
        name: agent?.name || agentId,
        text: reply,
      });
      chatThreads.set(agentId, [
        ...prior,
        { role: "user", content: text },
        { role: "assistant", content: reply },
      ]);
    } catch (err) {
      const fallback = sampleReplyFor(agentId, text);
      logTerminal(`[sample] ${fallback}`);
      appendTranscript({ speaker: agentId, name: agentId.toUpperCase(), text: fallback });
    }
    stagePromptEl.value = "";
  });

  replayBtn.addEventListener("click", () => {
    transcriptEl.innerHTML = "";
    clearSampleTimers();
    runSampleTranscript();
  });
}

function scheduleCodeMotion() {
  const bridge = codeFiles.find((f) => f.path === "src/bridge.ts");
  const logFile = codeFiles.find((f) => f.path === "src/live-log.txt");
  if (!bridge) return;

  let pos = 0;
  const addChunk = () => {
    if (pos >= bridge.chunks.length) return;
    bridge.content += bridge.chunks[pos];
    if (activeFileIndex === codeFiles.indexOf(bridge)) {
      editorEl.textContent = bridge.content;
    }
    appendCodeLog(`[sample] +chunk ${bridge.path} (${pos + 1}/${bridge.chunks.length})\n`);
    pos += 1;
    if (pos < bridge.chunks.length) sampleTimers.push(setTimeout(addChunk, 3200));
  };
  sampleTimers.push(setTimeout(addChunk, 10000));

  if (logFile) {
    let lp = 0;
    const addLog = () => {
      if (lp >= logFile.chunks.length) return;
      logFile.content += logFile.chunks[lp];
      lp += 1;
      if (lp < logFile.chunks.length) sampleTimers.push(setTimeout(addLog, 2600));
    };
    sampleTimers.push(setTimeout(addLog, 12000));
  }
}

function runSampleTranscript(lines) {
  const scheduleLine = (index) => {
    if (index >= lines.length) {
      sampleTimers.push(
        setTimeout(() => {
          transcriptEl.innerHTML = "";
          scheduleLine(0);
        }, 12000),
      );
      return;
    }
    const line = lines[index];
    const delay = index === 0 ? 800 : Math.max(1400, line.ms - lines[index - 1].ms);
    sampleTimers.push(
      setTimeout(() => {
        appendTranscript(line);
        logTerminal(`[${line.speaker}] ${line.text}`);
        scheduleLine(index + 1);
      }, delay),
    );
  };
  scheduleLine(0);
}

async function boot() {
  logTerminal("[showtime] mech chat / droid hub boot");
  const health = await fetchBridgeHealth();
  if (health.configured && !health.is_sample_default) {
    modeBanner.textContent = `Live bridge · ${health.mode || "connected"}`;
    modeBanner.classList.add("live");
  }

  try {
    agents = await fetchAgents();
  } catch {
    agents = [];
    logTerminal("[warn] model-bridge agents unavailable — using defaults");
  }

  stage = new StageController(stageRoot, {
    onSeatFocus: (seat) => {
      if (seat?.agentId) stageAgentSelect.value = seat.agentId;
    },
  });
  stage.mount(agents);
  buildSeatPickers(agents.length ? agents : DEFAULT_GUEST_SEATS.map((g) => ({ id: g.agentId, name: g.agentId })));
  syncStageAgentSelect();
  wireStageChrome();

  const [txRes, codeRes] = await Promise.all([
    fetch("/sample/transcript.json"),
    fetch("/sample/code-session.json"),
  ]);
  const transcript = await txRes.json();
  const codeSession = await codeRes.json();

  codeFiles = codeSession.files.map((f) => ({
    path: f.path,
    chunks: f.chunks,
    content: "",
  }));
  renderFileList();
  editorEl.textContent = "/* waiting for sample agent edits */";

  scheduleCodeMotion();
  runSampleTranscript(transcript.lines || []);
}

boot().catch((e) => logTerminal(`[error] ${e.message}`));