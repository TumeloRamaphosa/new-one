// Phathu talking agent + per-agent threads. Talks only to this server's /api (keys stay server-side).
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: keep in memory */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
  };
  const S = Object.assign({ model: "", voice: "", rate: 1, muted: false, handsFree: false, token: "" },
                          store.get("phathu.settings", {}));
  const saveSettings = () => store.set("phathu.settings", S);
  const MAX_KEEP = 100;
  const hist = (id) => store.get("phathu.chat." + id, []);
  const saveHist = (id, h) => store.set("phathu.chat." + id, h.slice(-MAX_KEEP));

  let agents = [], current = null, status = { mode: "sample" }, busy = false;

  // ---------------------------------------------------------------- API
  async function api(path, body) {
    const headers = { "Content-Type": "application/json" };
    if (S.token) headers.Authorization = "Bearer " + S.token;
    const r = await fetch(path, body ? { method: "POST", headers, body: JSON.stringify(body) } : { headers });
    const data = await r.json().catch(() => ({}));
    if (r.status === 401) { $("token-card").hidden = false; throw new Error("Access token needed: add it in Settings."); }
    if (!r.ok) throw new Error(data.error || ("Request failed (" + r.status + ")"));
    return data;
  }

  // ---------------------------------------------------------------- status + models
  async function refreshStatus() {
    const pill = $("strap-mode");
    try {
      status = await api("/api/status");
      $("token-card").hidden = !status.tokenRequired;
      const label = status.mode === "sample" ? "sample mode" : status.ok ? status.mode + " live" : status.mode + " offline";
      pill.textContent = label;
      pill.className = "pill " + (status.mode === "sample" ? "warn" : status.ok ? "ok" : "bad");
      $("sample-banner").hidden = status.mode !== "sample";
      $("set-status").textContent = status.detail + " · default model " + status.defaultModel;
    } catch (e) {
      pill.textContent = "offline"; pill.className = "pill bad";
      $("set-status").textContent = e.message;
    }
    $("strap-model").textContent = S.model || status.defaultModel || "";
  }

  async function refreshModels() {
    try {
      const d = await api("/api/models");
      if (!S.model || !d.models.includes(S.model)) S.model = d.default;
      for (const sel of [$("talk-model"), $("set-model")]) {
        sel.replaceChildren(...d.models.map((m) => new Option(m, m, false, m === S.model)));
      }
      saveSettings();
      $("strap-model").textContent = S.model;
    } catch { /* status pill already says why */ }
  }
  function pickModel(e) { S.model = e.target.value; saveSettings(); $("talk-model").value = $("set-model").value = S.model; $("strap-model").textContent = S.model; }
  $("talk-model").addEventListener("change", pickModel);
  $("set-model").addEventListener("change", pickModel);

  // ---------------------------------------------------------------- rendering
  function bubble(m) {
    const li = document.createElement("li");
    li.className = m.role === "user" ? "user" : m.role === "error" ? "error" : "assistant";
    li.textContent = m.content;
    if (m.meta) { const s = document.createElement("span"); s.className = "meta"; s.textContent = m.meta; li.append(s); }
    return li;
  }
  function render(logId, id) {
    const log = $(logId);
    log.replaceChildren(...hist(id).map(bubble));
    log.lastElementChild?.scrollIntoView({ block: "end" });
  }

  // ---------------------------------------------------------------- chat
  async function send(agentId, text, logId, speakReply) {
    text = (text || "").trim();
    if (!text || busy) return;
    busy = true;
    const h = hist(agentId);
    h.push({ role: "user", content: text });
    saveHist(agentId, h);
    render(logId, agentId);
    const wait = bubble({ role: "assistant", content: "…" });
    wait.classList.add("pending");
    $(logId).append(wait); wait.scrollIntoView({ block: "end" });
    try {
      const d = await api("/api/chat", { agent: agentId, model: S.model,
        messages: h.filter((m) => m.role === "user" || m.role === "assistant").map(({ role, content }) => ({ role, content })) });
      const meta = (d.mode === "sample" ? "SAMPLE · " : "") + d.model + " · " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      h.push({ role: "assistant", content: d.reply, meta });
      saveHist(agentId, h);
      render(logId, agentId);
      if (speakReply) speak(d.reply);
    } catch (e) {
      wait.remove();
      $(logId).append(bubble({ role: "error", content: e.message }));
    } finally {
      busy = false;
      if (S.handsFree && !speaking()) listenHandsFree();
    }
  }

  $("talk-form").addEventListener("submit", (e) => { e.preventDefault(); const t = $("talk-input").value; $("talk-input").value = ""; send("phathu", t, "talk-log", true); });
  $("thread-form").addEventListener("submit", (e) => { e.preventDefault(); if (!current) return; const t = $("thread-input").value; $("thread-input").value = ""; send(current, t, "thread-log", false); });

  // ---------------------------------------------------------------- speech out
  const synth = window.speechSynthesis;
  const wave = $("wave");
  const speaking = () => !!(synth && synth.speaking);
  function voices() { return synth ? synth.getVoices() : []; }
  function fillVoices() {
    const vs = voices();
    const sel = $("set-voice");
    if (!vs.length) { sel.replaceChildren(new Option("Device default", "")); return; }
    if (!S.voice) { const pref = vs.find((v) => /en-ZA/i.test(v.lang)) || vs.find((v) => /en-GB/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)); if (pref) S.voice = pref.name; }
    sel.replaceChildren(new Option("Device default", ""), ...vs.map((v) => new Option(v.name + " (" + v.lang + ")", v.name, false, v.name === S.voice)));
  }
  function speak(text, force) {
    if (!synth || (S.muted && !force) || !text) return;
    synth.cancel();
    stopListening();
    const u = new SpeechSynthesisUtterance(text.replace(/\[Sample Mode\]\s*/, ""));
    const v = voices().find((x) => x.name === S.voice);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = Number(S.rate) || 1;
    u.onstart = () => wave.className = "wave speaking";
    u.onend = u.onerror = () => { wave.className = "wave"; if (S.handsFree && !busy) listenHandsFree(); };
    synth.speak(u);
  }
  if (synth) { fillVoices(); synth.addEventListener?.("voiceschanged", fillVoices); }
  else { $("btn-mute").disabled = $("btn-replay").disabled = $("btn-test-voice").disabled = true; }

  function setMute(m) { S.muted = m; saveSettings(); $("btn-mute").setAttribute("aria-pressed", String(m)); $("btn-mute").textContent = m ? "🔇" : "🔊"; if (m && synth) synth.cancel(); }
  $("btn-mute").addEventListener("click", () => setMute(!S.muted));
  $("btn-replay").addEventListener("click", () => { const last = [...hist("phathu")].reverse().find((m) => m.role === "assistant"); if (last) speak(last.content, true); });
  $("set-voice").addEventListener("change", (e) => { S.voice = e.target.value; saveSettings(); });
  $("set-rate").addEventListener("input", (e) => { S.rate = e.target.value; saveSettings(); });
  $("btn-test-voice").addEventListener("click", () => speak("Hi, I'm Phathu from the Studex Droid Factory.", true));

  // ---------------------------------------------------------------- speech in
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recMode = null; // "ptt" | "hands"
  function stopListening() { if (rec) { const r = rec; rec = null; recMode = null; try { r.abort(); } catch { /* already stopped */ } } markListening(false); }
  function markListening(on, btn) {
    wave.className = on ? "wave listening" : speaking() ? "wave speaking" : "wave";
    for (const b of [$("btn-ptt"), $("thread-mic")]) b.classList.toggle("active", on && b === btn);
  }
  function startRec(mode, onFinal, btn) {
    if (!SR) return;
    stopListening();
    if (synth) synth.cancel();
    const r = new SR();
    r.lang = navigator.language || "en-ZA";
    r.interimResults = false;
    r.continuous = mode === "hands";
    let said = "";
    r.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) said += ev.results[i][0].transcript + " ";
      if (mode === "hands" && said.trim()) { const t = said; said = ""; stopListening(); onFinal(t); }
    };
    r.onerror = (ev) => { if (ev.error === "not-allowed" || ev.error === "service-not-allowed") { $("talk-hint").textContent = "Microphone blocked. Allow it in the browser, or type instead."; S.handsFree = false; $("hands-free").checked = false; saveSettings(); } };
    r.onend = () => {
      if (rec !== r) return;          // replaced or aborted on purpose
      rec = null; recMode = null; markListening(false);
      if (mode === "ptt" && said.trim()) onFinal(said);
      else if (mode === "hands" && S.handsFree && !busy && !speaking()) setTimeout(listenHandsFree, 300);
    };
    rec = r; recMode = mode;
    try { r.start(); markListening(true, btn); } catch { rec = null; recMode = null; }
  }
  function listenHandsFree() {
    if (!S.handsFree || busy || speaking() || recMode === "hands" || $("view-talk").hidden) return;
    startRec("hands", (t) => send("phathu", t, "talk-log", true), $("btn-ptt"));
  }
  function bindPTT(btn, getTarget) {
    const down = (e) => { e.preventDefault(); if (busy) return; S.handsFree && ($("hands-free").checked = S.handsFree = false, saveSettings());
      startRec("ptt", (t) => { const [agent, log, voice] = getTarget(); send(agent, t, log, voice); }, btn); };
    const up = () => { if (recMode === "ptt" && rec) { try { rec.stop(); } catch { /* stopped */ } } };
    btn.addEventListener("pointerdown", down);
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) btn.addEventListener(ev, up);
    btn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) down(e); });
    btn.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") up(); });
  }
  if (SR) {
    bindPTT($("btn-ptt"), () => ["phathu", "talk-log", true]);
    bindPTT($("thread-mic"), () => [current, "thread-log", false]);
    $("hands-free").addEventListener("change", (e) => { S.handsFree = e.target.checked; saveSettings(); if (S.handsFree) listenHandsFree(); else stopListening(); });
  } else {
    $("btn-ptt").disabled = true; $("btn-ptt").textContent = "TYPE BELOW";
    $("thread-mic").hidden = true; $("hands-free").disabled = true;
    $("talk-hint").textContent = "Voice input isn't supported in this browser. Type below; replies are still spoken.";
  }

  // ---------------------------------------------------------------- agents
  async function refreshAgents() {
    try {
      const d = await api("/api/agents");
      agents = d.agents.filter((a) => a.id !== "phathu");
      const list = $("agent-list");
      list.replaceChildren(...agents.map((a) => {
        const li = document.createElement("li"), b = document.createElement("button");
        b.type = "button";
        const n = document.createElement("span"); n.className = "name"; n.textContent = a.name;
        const r = document.createElement("span"); r.className = "role"; r.textContent = a.role + (hist(a.id).length ? " · " + hist(a.id).length + " messages" : "");
        const s = document.createElement("span"); s.className = "badge " + a.status; s.textContent = a.status;
        b.append(n, s, r); b.addEventListener("click", () => openThread(a.id)); li.append(b); return li;
      }));
      if (current) { const a = agents.find((x) => x.id === current); if (a) { $("thread-badge").className = "badge " + a.status; $("thread-badge").textContent = a.status; } }
    } catch (e) { $("agent-list").replaceChildren(bubble({ role: "error", content: e.message })); }
  }
  function openThread(id) {
    const a = agents.find((x) => x.id === id); if (!a) return;
    current = id;
    $("thread-name").textContent = a.name; $("thread-role").textContent = a.role;
    $("thread-badge").className = "badge " + a.status; $("thread-badge").textContent = a.status;
    show("thread"); render("thread-log", id); $("thread-input").focus();
  }
  $("btn-back").addEventListener("click", () => { current = null; show("agents"); });

  // ---------------------------------------------------------------- tabs
  function show(name) {
    for (const v of ["talk", "agents", "thread", "settings"]) $("view-" + v).hidden = v !== name;
    const tab = name === "thread" ? "agents" : name;
    for (const b of document.querySelectorAll(".tabs button")) b.classList.toggle("on", b.dataset.tab === tab);
    if (name !== "talk" && recMode === "hands") stopListening();
    if (name === "talk") { render("talk-log", "phathu"); if (S.handsFree) listenHandsFree(); }
    if (name === "agents") refreshAgents();
    if (name === "settings") { const n = Object.keys(localStorage).filter((k) => k.startsWith("phathu.chat.")).length; $("hist-count").textContent = n + " conversation(s) saved on this device."; }
  }
  for (const b of document.querySelectorAll(".tabs button")) b.addEventListener("click", () => { current = null; show(b.dataset.tab); });

  // ---------------------------------------------------------------- settings
  $("btn-recheck").addEventListener("click", async () => { await refreshStatus(); await refreshModels(); });
  $("btn-save-token").addEventListener("click", async () => { S.token = $("set-token").value.trim(); saveSettings(); $("set-token").value = ""; await refreshStatus(); await refreshModels(); });
  $("btn-clear").addEventListener("click", () => {
    if (!confirm("Clear every chat on this device? This can't be undone.")) return;
    for (const k of Object.keys(localStorage)) if (k.startsWith("phathu.chat.")) store.del(k);
    show("settings"); render("talk-log", "phathu");
  });

  // ---------------------------------------------------------------- start
  $("set-rate").value = S.rate; $("hands-free").checked = !!(S.handsFree && SR); setMute(!!S.muted);
  render("talk-log", "phathu");
  refreshStatus().then(refreshModels).then(() => { if (S.handsFree && SR) listenHandsFree(); });
  setInterval(() => { if (!$("view-agents").hidden || !$("view-thread").hidden) refreshAgents(); }, 15000);
})();
