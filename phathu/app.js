// Talking agent (Phathu, or StudBot for clients) + per-agent threads. Talks only to this server's /api (keys stay server-side).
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
  // One id per device so the server can file every conversation together.
  if (!S.session) { S.session = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); }
  const urlName = new URLSearchParams(location.search).get("name");
  if (urlName) S.client = urlName.slice(0, 60);
  const MAX_KEEP = 100;
  const hist = (id) => store.get("phathu.chat." + id, []);
  const saveHist = (id, h) => store.set("phathu.chat." + id, h.slice(-MAX_KEEP));

  let TALK = "phathu", TALK_NAME = "Phathu", allAgents = [], agents = [], current = null, status = { mode: "sample" }, busy = false;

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

  function showClient(name) { $("brand-sub").textContent = String(name).toUpperCase(); $("set-client").value = S.client || ""; }
  function tel(id, text) { const el = $(id); if (el) el.textContent = text; }
  function setTalkAgent(t) {
    const changed = t.id !== TALK;
    TALK = t.id; TALK_NAME = t.name;
    document.title = t.name + " · Studex Droid Factory";
    $("brand").textContent = t.name.toUpperCase();
    $("talk-title").textContent = "Talk to " + t.name;
    $("talk-input").placeholder = "Or type to " + t.name + "…";
    if (changed) render("talk-log", TALK);
  }

  // ---------------------------------------------------------------- status + models
  async function refreshStatus() {
    const pill = $("strap-mode");
    try {
      status = await api("/api/status");
      $("token-card").hidden = !status.tokenRequired;
      if (status.talkAgent) setTalkAgent(status.talkAgent);
      $("brand-title").textContent = (status.brandTitle || "DROID FACTORY").toUpperCase();
      $("client-card").hidden = !status.demo;
      $("store-note").textContent = status.storing ? "Conversations on this app are saved by Studex so your crew can follow up." : "Conversations stay on this device only.";
      showClient(status.demo && S.client ? S.client : status.clientName || "STUDEX");
      document.querySelector('.tabs button[data-tab="agents"]').hidden = status.showCrew === false;
      const label = status.mode === "sample" ? "DEMO" : status.ok ? "LIVE" : "OFFLINE";
      pill.textContent = label;
      pill.className = "pill " + (status.mode === "sample" ? "warn" : status.ok ? "ok" : "bad");
      $("sample-banner").hidden = status.mode !== "sample";
      $("set-status").textContent = status.detail + " · default model " + status.defaultModel;
    } catch (e) {
      pill.textContent = "offline"; pill.className = "pill bad";
      $("set-status").textContent = e.message;
    }
    $("strap-model").textContent = "MODEL " + (S.model || status.defaultModel || "—");
    tel("tel-model", "MODEL " + (S.model || status.defaultModel || "—"));
  }

  async function refreshModels() {
    try {
      const d = await api("/api/models");
      if (!S.model || !d.models.includes(S.model)) S.model = d.default;
      for (const sel of [$("talk-model"), $("set-model")]) {
        sel.replaceChildren(...d.models.map((m) => new Option(m, m, false, m === S.model)));
      }
      saveSettings();
      $("strap-model").textContent = "MODEL " + S.model; tel("tel-model", "MODEL " + S.model);
    } catch { /* status pill already says why */ }
  }
  function pickModel(e) { S.model = e.target.value; saveSettings(); $("talk-model").value = $("set-model").value = S.model; $("strap-model").textContent = S.model; }
  $("talk-model").addEventListener("change", pickModel);
  $("set-model").addEventListener("change", pickModel);

  // ---------------------------------------------------------------- rendering
  function bubble(m) {
    const li = document.createElement("li");
    li.className = m.role === "user" ? "user" : m.role === "error" ? "error" : "assistant";
    if (m.role === "error") { li.textContent = m.content; return li; }
    const head = document.createElement("div"); head.className = "head";
    const ts = document.createElement("span"); ts.textContent = m.ts ? new Date(m.ts).toLocaleTimeString([], { hour12: false }) : "--:--:--";
    const tag = document.createElement("span"); tag.className = "tag"; tag.textContent = m.role === "user" ? "YOU" : "REPLY";
    const who = document.createElement("span"); who.className = "who"; who.textContent = m.role === "user" ? (S.client || "CLIENT") : (m.who || TALK_NAME);
    head.append(ts, tag, who);
    const body = document.createElement("div"); body.className = "body"; body.textContent = m.content;
    li.append(head, body);
    if (m.meta) { const s2 = document.createElement("span"); s2.className = "meta"; s2.textContent = m.meta; li.append(s2); }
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
    if (logId === "talk-log") botState("thinking");
    const h = hist(agentId);
    h.push({ role: "user", content: text, ts: Date.now() });
    saveHist(agentId, h);
    render(logId, agentId);
    const wait = bubble({ role: "assistant", content: "thinking…", ts: Date.now() });
    wait.classList.add("pending");
    $(logId).append(wait); wait.scrollIntoView({ block: "end" });
    try {
      const t0 = performance.now();
      const d = await api("/api/chat", { agent: agentId, model: S.model, session: S.session, client: S.client || "",
        messages: h.filter((m) => m.role === "user" || m.role === "assistant").map(({ role, content }) => ({ role, content })) });
      const ms = Math.round(performance.now() - t0);
      tel("tel-link", "LINK " + ms + "ms"); $("strap-link").textContent = "LINK " + ms + "ms";
      const meta = (d.mode === "sample" ? "SAMPLE · " : "") + d.model + " · " + ms + "ms";
      const who = (agents.find((x) => x.id === agentId) || {}).name || (agentId === TALK ? TALK_NAME : agentId);
      h.push({ role: "assistant", content: d.reply, meta, who, ts: Date.now() });
      saveHist(agentId, h);
      render(logId, agentId);
      if (speakReply) speak(d.reply);
    } catch (e) {
      wait.remove();
      $(logId).append(bubble({ role: "error", content: e.message }));
    } finally {
      busy = false;
      if (!speaking()) botState("idle");
      if (S.handsFree && !speaking()) listenHandsFree();
    }
  }

  $("talk-form").addEventListener("submit", (e) => { e.preventDefault(); const t = $("talk-input").value; $("talk-input").value = ""; send(TALK, t, "talk-log", true); });
  $("thread-form").addEventListener("submit", (e) => { e.preventDefault(); if (!current) return; const t = $("thread-input").value; $("thread-input").value = ""; send(current, t, "thread-log", false); });

  // ---------------------------------------------------------------- speech out
  const synth = window.speechSynthesis;
  const wave = $("wave");
  const bot = $("bot"), stage = $("stage");
  function botState(st) { bot.setAttribute("class", "bot " + st); stage.classList.toggle("engaged", st !== "idle"); tel("tel-state", "STATE " + st.toUpperCase()); }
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
    u.onstart = () => { wave.className = "wave speaking"; botState("speaking"); };
    u.onboundary = () => { bot.classList.add("word"); setTimeout(() => bot.classList.remove("word"), 110); };
    u.onend = () => { wave.className = "wave"; botState("idle"); if (S.handsFree && !busy) listenHandsFree(); };
    u.onerror = (ev) => {
      wave.className = "wave"; botState("idle");
      if (ev.error === "not-allowed") voiceHint("Tap the replay button to let the agent speak (the browser wants a tap first).");
      else if (ev.error !== "interrupted" && ev.error !== "canceled") voiceHint("Voice failed here (" + ev.error + "). Check the phone isn't on silent, or open in Chrome.");
    };
    synth.speak(u);
  }
  function voiceHint(msg) { $("talk-hint").textContent = msg; $("set-status").dataset.voice = msg; }
  if (synth) {
    fillVoices(); synth.addEventListener?.("voiceschanged", fillVoices);
    setTimeout(() => { if (!voices().length) voiceHint("This browser has no voices installed, so the agent can't speak here. Open it in Chrome to hear replies."); }, 2500);
  } else {
    voiceHint("This browser can't speak. Open this page in Chrome to hear replies.");
    $("btn-mute").disabled = $("btn-replay").disabled = $("btn-test-voice").disabled = true;
  }

  function setMute(m) { S.muted = m; saveSettings(); $("btn-mute").setAttribute("aria-pressed", String(m)); $("btn-mute").textContent = m ? "🔇" : "🔊"; if (m && synth) synth.cancel(); }
  $("btn-mute").addEventListener("click", () => setMute(!S.muted));
  $("btn-replay").addEventListener("click", () => { const last = [...hist(TALK)].reverse().find((m) => m.role === "assistant"); if (last) speak(last.content, true); });
  $("set-voice").addEventListener("change", (e) => { S.voice = e.target.value; saveSettings(); });
  $("set-rate").addEventListener("input", (e) => { S.rate = e.target.value; saveSettings(); });
  $("btn-test-voice").addEventListener("click", () => speak("Hi, I'm " + TALK_NAME + " from the Studex Droid Factory.", true));

  // ---------------------------------------------------------------- speech in
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recMode = null; // "ptt" | "hands"
  function stopListening() { if (rec) { const r = rec; rec = null; recMode = null; try { r.abort(); } catch { /* already stopped */ } } markListening(false); }
  function markListening(on, btn) {
    wave.className = on ? "wave listening" : speaking() ? "wave speaking" : "wave";
    if (!busy) botState(on ? "listening" : speaking() ? "speaking" : "idle");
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
    r.onerror = (ev) => {
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        $("talk-hint").textContent = "Microphone blocked here. Open this page in Chrome and allow the mic, or type below.";
        S.handsFree = false; $("hands-free").checked = false; saveSettings();
      }
      if (rec === r) { rec = null; recMode = null; markListening(false); }
      if (ev.error !== "no-speech" && ev.error !== "aborted" && mode === "ptt" && said.trim()) onFinal(said);
    };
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
    startRec("hands", (t) => send(TALK, t, "talk-log", true), $("btn-ptt"));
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
    bindPTT($("btn-ptt"), () => [TALK, "talk-log", true]);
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
      const me = d.agents.find((a) => a.id === TALK);
      if (me && me.image) document.querySelector(".hero").style.setProperty("--hero", `url("${me.image}")`);
      allAgents = d.agents; agents = d.agents.filter((a) => a.id !== TALK);
      const list = $("agent-list");
      list.replaceChildren(...agents.map((a) => {
        const li = document.createElement("li"), b = document.createElement("button");
        b.type = "button";
        if (a.image) { const img = document.createElement("img"); img.className = "mech"; img.src = a.image; img.alt = ""; img.loading = "lazy"; b.append(img); b.classList.add("has-mech"); }
        const n = document.createElement("span"); n.className = "name"; n.textContent = a.name;
        const r = document.createElement("span"); r.className = "role"; r.textContent = a.role + (hist(a.id).length ? " · " + hist(a.id).length + " messages" : "");
        const s = document.createElement("span"); s.className = "badge " + a.status; s.textContent = a.status;
        b.append(n, s, r); b.addEventListener("click", () => openThread(a.id)); li.append(b); return li;
      }));
      if (window.CrewViews) window.CrewViews.agentsChanged();
      if (current) { const a = agents.find((x) => x.id === current); if (a) { $("thread-badge").className = "badge " + a.status; $("thread-badge").textContent = a.status; } }
    } catch (e) { $("agent-list").replaceChildren(bubble({ role: "error", content: e.message })); }
  }
  function openThread(id) {
    if (id === TALK) { show("talk"); return; }
    const a = agents.find((x) => x.id === id); if (!a) return;
    current = id;
    $("thread-name").textContent = a.name; $("thread-role").textContent = a.role;
    $("thread-mech").hidden = !a.image; if (a.image) $("thread-mech").src = a.image;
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
    if (name === "talk") { render("talk-log", TALK); if (S.handsFree) listenHandsFree(); }
    if (name === "agents") { refreshAgents(); if (window.CrewViews) window.CrewViews.shown(); }
    if (name === "settings") { const n = Object.keys(localStorage).filter((k) => k.startsWith("phathu.chat.")).length; $("hist-count").textContent = n + " conversation(s) saved on this device."; }
  }
  for (const b of document.querySelectorAll(".tabs button")) b.addEventListener("click", () => { current = null; show(b.dataset.tab); });

  // ---------------------------------------------------------------- settings
  $("btn-save-client").addEventListener("click", () => { S.client = $("set-client").value.trim().slice(0, 60); saveSettings(); showClient(S.client || status.clientName || "STUDEX"); render("talk-log", TALK); });
  $("btn-recheck").addEventListener("click", async () => { await refreshStatus(); await refreshModels(); });
  $("btn-save-token").addEventListener("click", async () => { S.token = $("set-token").value.trim(); saveSettings(); $("set-token").value = ""; await refreshStatus(); await refreshModels(); if (window.StudexLive) window.StudexLive.restart(); });
  $("btn-clear").addEventListener("click", () => {
    if (!confirm("Clear every chat on this device? This can't be undone.")) return;
    for (const k of Object.keys(localStorage)) if (k.startsWith("phathu.chat.")) store.del(k);
    show("settings"); render("talk-log", TALK);
  });

  // ---------------------------------------------------------------- start
  $("set-rate").value = S.rate; $("hands-free").checked = !!(S.handsFree && SR); setMute(!!S.muted);
  render("talk-log", TALK);
  // One-shot chat used by the crew terminal: keeps that agent's history like its own thread does.
  async function chatOnce(agentId, text) {
    const h = hist(agentId); h.push({ role: "user", content: text, ts: Date.now() }); saveHist(agentId, h);
    const d = await api("/api/chat", { agent: agentId, model: S.model, session: S.session, client: S.client || "",
      messages: h.filter((m) => m.role === "user" || m.role === "assistant").map(({ role, content }) => ({ role, content })) });
    const who = (allAgents.find((x) => x.id === agentId) || {}).name || agentId;
    h.push({ role: "assistant", content: d.reply, who, ts: Date.now(), meta: (d.mode === "sample" ? "SAMPLE · " : "") + d.model }); saveHist(agentId, h);
    return d.reply;
  }
  if (window.CrewViews) window.CrewViews.init({
    agents: () => allAgents, open: (id) => { show("agents"); openThread(id); }, chat: chatOnce,
    mode: () => status.mode, clientName: () => S.client || status.clientName || "", store: S, save: saveSettings,
  });
  refreshStatus().then(refreshModels).then(refreshAgents).then(() => { if (window.CrewViews) window.CrewViews.modeChanged(); if (S.handsFree && SR) listenHandsFree(); });
  setInterval(() => { if (!$("view-agents").hidden || !$("view-thread").hidden) refreshAgents(); }, 15000);
})();
