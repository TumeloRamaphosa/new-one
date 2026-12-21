const SPOTS = ["host", "hermes", "openclaw"];
const spotEls = Object.fromEntries(
  SPOTS.map((id) => [id, document.querySelector(`[data-spot="${id}"]`)]),
);

const transcriptEl = document.getElementById("transcript");
const terminalEl = document.getElementById("terminal");
const liveStrap = document.getElementById("live-strap");
const fileListEl = document.getElementById("file-list");
const editorEl = document.getElementById("editor");
const codeLogEl = document.getElementById("code-log");

let activeFileIndex = 0;
let codeFiles = [];

function setActiveSpot(speaker) {
  const key = speaker === "host" ? "host" : speaker === "hermes" ? "hermes" : speaker === "openclaw" ? "openclaw" : "host";
  for (const id of SPOTS) {
    spotEls[id]?.classList.toggle("active", id === key);
  }
  const label = key === "host" ? "ON AIR · HOST" : `ON AIR · ${key.toUpperCase()}`;
  liveStrap.textContent = label;
}

function appendTranscript(line) {
  const li = document.createElement("li");
  li.innerHTML = `<span class="who">${line.name}</span><br>${escapeHtml(line.text)}`;
  transcriptEl.appendChild(li);
  transcriptEl.scrollTop = transcriptEl.scrollHeight;
  setActiveSpot(line.speaker);
}

function logTerminal(msg) {
  terminalEl.textContent += msg + "\n";
  terminalEl.scrollTop = terminalEl.scrollHeight;
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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

async function boot() {
  logTerminal("[sample] showtime boot");
  const [txRes, codeRes] = await Promise.all([
    fetch("/sample/transcript.json"),
    fetch("/sample/code-session.json"),
  ]);
  const transcript = await txRes.json();
  const codeSession = await codeRes.json();

  if (!transcript.is_sample || !codeSession.is_sample) {
    logTerminal("[warn] expected sample payloads");
  }

  codeFiles = codeSession.files.map((f) => ({
    path: f.path,
    chunks: f.chunks,
    content: "",
  }));
  renderFileList();
  editorEl.textContent = "/* waiting for sample agent edits */";

  let chunkTimers = [];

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
      if (pos < bridge.chunks.length) {
        chunkTimers.push(setTimeout(addChunk, 3200));
      }
    };
    chunkTimers.push(setTimeout(addChunk, 12000));

    if (logFile) {
      let lp = 0;
      const addLog = () => {
        if (lp >= logFile.chunks.length) return;
        logFile.content += logFile.chunks[lp];
        lp += 1;
        if (lp < logFile.chunks.length) chunkTimers.push(setTimeout(addLog, 2600));
      };
      chunkTimers.push(setTimeout(addLog, 14000));
    }
  }

  const scheduleLine = (index) => {
    if (index >= transcript.lines.length) {
      setTimeout(() => {
        transcriptEl.innerHTML = "";
        scheduleLine(0);
      }, 8000);
      return;
    }
    const line = transcript.lines[index];
    const delay = index === 0 ? 600 : Math.max(1200, line.ms - transcript.lines[index - 1].ms);
    setTimeout(() => {
      appendTranscript(line);
      const tag = line.speaker === "hermes" ? "hermes" : line.speaker === "openclaw" ? "openclaw" : "host";
      logTerminal(`[${tag}] ${line.text}`);
      scheduleLine(index + 1);
    }, delay);
  };

  setActiveSpot("host");
  scheduleCodeMotion();
  scheduleLine(0);
}

boot().catch((e) => logTerminal(`[error] ${e.message}`));