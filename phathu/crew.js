// Crew views: a live space-hangar room, the company org chart, a Herdr-style terminal, and hangar sound.
// Everything here is drawn and synthesised in the browser: no images, no sound files.
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let H = null; // hooks from app.js: agents(), open(id), chat(id, text), mode(), clientName(), store

  // ------------------------------------------------------------------ org structure
  const ORG = [
    { dept: "Command", color: "#FFD23F", lead: "robusca", members: ["hermes", "cindy"] },
    { dept: "Front desk", color: "#4FE0C0", lead: "studbot", members: ["openclaw"] },
    { dept: "Engineering", color: "#4f8fd6", lead: "jarvis", members: ["stud-bot", "dc-engineer", "sentinel"] },
    { dept: "Growth and deals", color: "#e2566a", lead: "naledi", members: ["dealeo", "schpielberg"] },
    { dept: "Security and legal", color: "#B9A0FF", lead: "adam-smasher", members: ["legalize"] },
    { dept: "Businesses", color: "#6fbf4a", lead: "automeat", members: ["gamer"] },
  ];
  function departments() {
    const ags = H.agents();
    const byId = Object.fromEntries(ags.map((a) => [a.id, a]));
    const used = new Set();
    const out = [];
    for (const d of ORG) {
      const ids = [d.lead, ...d.members].filter((id) => byId[id]);
      if (!ids.length) continue;
      ids.forEach((id) => used.add(id));
      out.push({ ...d, lead: byId[d.lead] || null, people: ids.filter((id) => id !== d.lead).map((id) => byId[id]) });
    }
    const rest = ags.filter((a) => !used.has(a.id));
    if (rest.length) out.push({ dept: "Crew", color: "#F0A51E", lead: null, people: rest });
    return out;
  }
  const colorOf = (id) => { for (const d of departments()) if ((d.lead && d.lead.id === id) || d.people.some((p) => p.id === id)) return d.color; return "#F0A51E"; };

  function renderOrg() {
    const root = $("org"); if (!root) return;
    root.replaceChildren();
    const top = document.createElement("div"); top.className = "org-top";
    top.innerHTML = '<span class="org-badge">HUMAN</span><b></b><span class="org-role">Founder · approves anything that sends, pays or publishes</span>';
    top.querySelector("b").textContent = (H.clientName() || "Founder").toUpperCase();
    root.append(top);
    for (const d of departments()) {
      const box = document.createElement("section"); box.className = "org-dept"; box.style.setProperty("--dc", d.color);
      const h = document.createElement("h3"); h.textContent = d.dept; box.append(h);
      const card = (a, lead) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "org-card" + (lead ? " lead" : "");
        const dot = document.createElement("i"); dot.className = "dot " + (a.status || "sample");
        const n = document.createElement("b"); n.textContent = a.name;
        const r = document.createElement("span"); r.textContent = (lead ? "Lead · " : "") + a.role;
        b.append(dot, n, r); b.addEventListener("click", () => { SFX.beep(880); H.open(a.id); });
        return b;
      };
      if (d.lead) box.append(card(d.lead, true));
      const row = document.createElement("div"); row.className = "org-row";
      d.people.forEach((a) => row.append(card(a, false)));
      box.append(row); root.append(box);
    }
  }

  // ------------------------------------------------------------------ sound (Web Audio, synthesised)
  const SFX = {
    ctx: null, master: null, amb: null, timer: 0, on: false,
    ensure() {
      if (this.ctx) return this.ctx;
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = 0.8; this.master.connect(this.ctx.destination);
      return this.ctx;
    },
    sfxOn() { return H && H.store.sfx !== false; },
    noise(sec) {
      const c = this.ctx, b = c.createBuffer(1, Math.max(1, sec * c.sampleRate | 0), c.sampleRate), d = b.getChannelData(0);
      let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
      const s = c.createBufferSource(); s.buffer = b; return s;
    },
    env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); },
    click() {
      if (!this.sfxOn() || !this.ensure()) return; const c = this.ctx, t = c.currentTime;
      const o = c.createOscillator(), g = c.createGain(); o.type = "square"; o.frequency.value = 1800 + Math.random() * 900;
      this.env(g, t, 0.002, 0.05, 0.03); o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.05);
    },
    beep(f = 660) {
      if (!this.sfxOn() || !this.ensure()) return; const c = this.ctx, t = c.currentTime;
      [0, 0.09].forEach((dt, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = f * (i ? 1.5 : 1);
        this.env(g, t + dt, 0.005, 0.08, 0.12); o.connect(g).connect(this.master); o.start(t + dt); o.stop(t + dt + 0.2); });
    },
    // ---- hangar ambience: hum + air, with clanks, distant sirens and far explosions
    start() {
      if (!this.ensure()) return; const c = this.ctx; c.resume && c.resume();
      if (this.amb) return;
      const g = c.createGain(); g.gain.value = 0; g.connect(this.master);
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 220; lp.connect(g);
      const oscs = [55, 55.6, 110.3].map((f, i) => { const o = c.createOscillator(); o.type = i < 2 ? "sawtooth" : "triangle"; o.frequency.value = f; const og = c.createGain(); og.gain.value = i < 2 ? 0.09 : 0.03; o.connect(og).connect(lp); o.start(); return o; });
      const air = this.noise(4); air.loop = true; const ag = c.createGain(); ag.gain.value = 0.18; const alp = c.createBiquadFilter(); alp.type = "lowpass"; alp.frequency.value = 500; air.connect(alp).connect(ag).connect(g); air.start();
      this.amb = { g, oscs, air };
      this.setVol(); this.on = true; this.schedule();
    },
    stop() {
      if (!this.amb) return; const { g, oscs, air } = this.amb, t = this.ctx.currentTime;
      g.gain.setTargetAtTime(0, t, 0.3); setTimeout(() => { oscs.forEach((o) => o.stop()); air.stop(); g.disconnect(); }, 1500);
      this.amb = null; this.on = false; clearTimeout(this.timer);
    },
    setVol() { if (this.amb) this.amb.g.gain.setTargetAtTime(0.5 * (H.store.amb ?? 0.5), this.ctx.currentTime, 0.4); },
    schedule() {
      clearTimeout(this.timer); if (!this.on) return;
      this.timer = setTimeout(() => { const r = Math.random(); if (r < 0.5) this.clank(); else if (r < 0.8) this.siren(); else this.boom(); this.schedule(); }, 5000 + Math.random() * 12000);
    },
    out(pan) { const p = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null; const g = this.ctx.createGain(); g.gain.value = (H.store.amb ?? 0.5); if (p) { p.pan.value = pan; g.connect(p).connect(this.master); } else g.connect(this.master); return g; },
    clank() {
      const c = this.ctx, t = c.currentTime, o = this.out(Math.random() * 1.6 - 0.8);
      [220, 487, 893, 1320, 1760].forEach((f, i) => { const s = c.createOscillator(), g = c.createGain(); s.type = "sine"; s.frequency.value = f * (0.95 + Math.random() * 0.1);
        this.env(g, t, 0.002, 0.12 / (i + 1), 0.6 + Math.random() * 0.8); s.connect(g).connect(o); s.start(t); s.stop(t + 1.6); });
    },
    siren() {
      const c = this.ctx, t = c.currentTime, o = this.out(Math.random() < 0.5 ? -0.7 : 0.7);
      const s = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(); s.type = "sawtooth"; lp.type = "lowpass"; lp.frequency.value = 900;
      for (let i = 0; i < 3; i++) { s.frequency.setValueAtTime(560, t + i * 1.4); s.frequency.linearRampToValueAtTime(880, t + i * 1.4 + 0.7); s.frequency.linearRampToValueAtTime(560, t + i * 1.4 + 1.4); }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035, t + 0.6); g.gain.setValueAtTime(0.035, t + 3.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.3);
      s.connect(lp).connect(g).connect(o); s.start(t); s.stop(t + 4.4);
    },
    boom() {
      const c = this.ctx, t = c.currentTime, o = this.out(Math.random() * 1.2 - 0.6);
      const n = this.noise(3), lp = c.createBiquadFilter(), g = c.createGain(); lp.type = "lowpass"; lp.frequency.setValueAtTime(400, t); lp.frequency.exponentialRampToValueAtTime(60, t + 2.5);
      this.env(g, t, 0.01, 0.5, 2.6); n.connect(lp).connect(g).connect(o); n.start(t);
      const sub = c.createOscillator(), sg = c.createGain(); sub.frequency.setValueAtTime(70, t); sub.frequency.exponentialRampToValueAtTime(30, t + 1.2);
      this.env(sg, t, 0.01, 0.35, 1.3); sub.connect(sg).connect(o); sub.start(t); sub.stop(t + 1.5);
      ROOM.shake = 10;
    },
  };

  // ------------------------------------------------------------------ the room: an active space hangar
  const W = 240, HT = 150, FLOOR = 74;
  const ROOM = { cv: null, off: null, oc: null, bots: [], stars: [], t: 0, raf: 0, shake: 0, sparks: [], ship: null, crane: 40, craneDir: 1 };
  const DESKS = [
    { x: 40, y: 96 }, { x: 96, y: 92 }, { x: 150, y: 96 }, { x: 204, y: 92 }, { x: 70, y: 126 }, { x: 128, y: 130 }, { x: 186, y: 126 },
  ];
  const SPOTS = [{ x: 22, y: 86, label: "mech bay" }, { x: 222, y: 86, label: "mech bay" }, { x: 120, y: 80, label: "briefing" }, { x: 226, y: 138, label: "coffee" }];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function buildBots() {
    const deps = departments(); const bots = [];
    deps.forEach((d, i) => {
      const desk = DESKS[i % DESKS.length];
      [d.lead, ...d.people].filter(Boolean).forEach((a, j) => {
        const home = { x: desk.x + (j - 1) * 13, y: desk.y + 6 + (j % 2) * 4 };
        bots.push({ a, color: d.color, lift: j % 2, x: home.x, y: home.y, home, tx: home.x, ty: home.y, wait: rnd(0, 4), step: 0, face: 1 });
      });
    });
    ROOM.bots = bots;
  }
  function initRoom() {
    ROOM.cv = $("room"); if (!ROOM.cv) return;
    ROOM.off = document.createElement("canvas"); ROOM.off.width = W; ROOM.off.height = HT; ROOM.oc = ROOM.off.getContext("2d");
    ROOM.stars = Array.from({ length: 70 }, () => ({ x: rnd(0, W), y: rnd(6, 54), s: Math.random() < 0.15 ? 2 : 1, v: rnd(0.05, 0.25) }));
    ROOM.cv.addEventListener("click", (e) => {
      const r = ROOM.cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * HT;
      let best = null, bd = 14 * 14;
      for (const b of ROOM.bots) { const d = (b.x - x) ** 2 + (b.y - 6 - y) ** 2; if (d < bd) { bd = d; best = b; } }
      if (best) { SFX.beep(880); H.open(best.a.id); }
    });
    window.addEventListener("resize", sizeRoom);
  }
  function sizeRoom() { if (!ROOM.cv) return; const w = ROOM.cv.parentElement.clientWidth, dpr = Math.min(2, devicePixelRatio || 1); ROOM.cv.width = w * dpr; ROOM.cv.height = Math.round(w * HT / W) * dpr; ROOM.cv.style.height = Math.round(w * HT / W) + "px"; }
  function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h); }
  function drawMech(c, x, flip, glow) {
    // a docked bull mech silhouette, 34 px tall
    const s = flip ? -1 : 1, X = (dx) => flip ? x - dx : x + dx;
    const col = "#2a2420", edge = "#4d3e35";
    px(c, X(0) - (flip ? 22 : 0), 40, 22, 16, col); px(c, X(2) - (flip ? 18 : 0), 38, 18, 2, edge);           // torso
    px(c, X(18) - (flip ? 10 : 0), 34, 10, 8, col); px(c, X(26) - (flip ? 4 : 0), 32, 4, 3, "#8a7146");      // head + horn
    px(c, X(-2) - (flip ? 2 : 0), 32, 2, 3, "#8a7146");
    px(c, X(22) - (flip ? 3 : 0), 37, 3, 2, glow); px(c, X(26) - (flip ? 2 : 0), 37, 2, 2, glow);            // eyes
    px(c, X(2) - (flip ? 6 : 0), 56, 6, 18, col); px(c, X(14) - (flip ? 6 : 0), 56, 6, 18, col);              // legs
    px(c, X(0) - (flip ? 9 : 0), 72, 9, 3, edge); px(c, X(12) - (flip ? 9 : 0), 72, 9, 3, edge);
  }
  function drawRoom() {
    const c = ROOM.oc, t = ROOM.t;
    // back wall + window to space
    px(c, 0, 0, W, FLOOR, "#150c09");
    for (let x = 0; x < W; x += 20) px(c, x, 0, 1, FLOOR, "#22160f");
    px(c, 12, 5, W - 24, 52, "#03020a");
    for (const s of ROOM.stars) { s.x -= reduced() ? 0 : s.v; if (s.x < 12) s.x = W - 13; px(c, s.x, s.y, s.s, s.s, s.s > 1 ? "#FFE9DA" : "#8f8174"); }
    c.fillStyle = "#3b1d16"; c.beginPath(); c.arc(190, 90, 52, Math.PI * 1.08, Math.PI * 1.62); c.lineTo(190, 90); c.fill();      // planet limb
    c.fillStyle = "#A8650F"; c.fillRect(150, 44, 70, 1);
    // passing ship
    if (!ROOM.ship && Math.random() < 0.004 && !reduced()) ROOM.ship = { x: W, y: rnd(14, 40), v: rnd(0.4, 0.9) };
    if (ROOM.ship) { const sh = ROOM.ship; px(c, sh.x, sh.y, 9, 2, "#A8978A"); px(c, sh.x + 2, sh.y - 1, 4, 1, "#A8978A"); px(c, sh.x + 9, sh.y, 3, 2, "#FF2A12"); sh.x -= sh.v; if (sh.x < 4) ROOM.ship = null; }
    px(c, 12, 5, W - 24, 1, "#4d3e35"); px(c, 12, 56, W - 24, 2, "#4d3e35");
    for (let x = 12; x < W - 12; x += 38) px(c, x, 5, 2, 52, "#4d3e35");                                   // window struts
    // gantry crane
    if (!reduced()) { ROOM.crane += 0.25 * ROOM.craneDir; if (ROOM.crane > 200 || ROOM.crane < 40) ROOM.craneDir *= -1; }
    px(c, 0, 0, W, 4, "#2B221E"); px(c, ROOM.crane - 8, 2, 16, 4, "#F0A51E"); px(c, ROOM.crane, 6, 1, 18, "#8a7146"); px(c, ROOM.crane - 3, 24, 7, 3, "#FFD23F");
    // docked mechs either side, one being welded
    drawMech(c, 6, false, t % 90 < 45 ? "#FF2A12" : "#801010");
    drawMech(c, W - 6, true, "#FF2A12");
    if (!reduced() && Math.random() < 0.5) ROOM.sparks.push({ x: 30, y: 50, vx: rnd(-0.8, 0.8), vy: rnd(-1.2, -0.2), l: 18 });
    ROOM.sparks = ROOM.sparks.filter((s) => (s.l -= 1) > 0);
    for (const s of ROOM.sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.08; px(c, s.x, s.y, 1, 1, s.l > 10 ? "#FFD23F" : "#FF6a1a"); }
    if (Math.random() < 0.3) px(c, 29, 49, 3, 3, "#fff6d0");
    // floor
    px(c, 0, FLOOR, W, HT - FLOOR, "#1d1410");
    for (let y = FLOOR; y < HT; y += 10) px(c, 0, y, W, 1, "#2a1d17");
    for (let x = 0; x < W; x += 16) px(c, x, FLOOR, 1, HT - FLOOR, "#241914");
    for (let x = 0; x < W; x += 8) px(c, x, FLOOR, 4, 2, (x / 8) % 2 ? "#FFD23F" : "#1a1a1a");             // hazard stripe
    // beacons
    const on = Math.floor(t / 12) % 2; px(c, 4, FLOOR - 6, 3, 3, on ? "#F0A51E" : "#5a3a10"); px(c, W - 7, FLOOR - 6, 3, 3, on ? "#5a3a10" : "#F0A51E");
    // department consoles
    departments().forEach((d, i) => {
      const k = DESKS[i % DESKS.length];
      px(c, k.x - 14, k.y - 4, 28, 6, "#2B221E"); px(c, k.x - 14, k.y - 4, 28, 1, d.color);
      px(c, k.x - 10, k.y - 10, 8, 6, "#050503"); px(c, k.x + 2, k.y - 10, 8, 6, "#050503");
      if ((t + i * 7) % 40 < 30) { px(c, k.x - 9, k.y - 9, 6, 1, d.color); px(c, k.x + 3, k.y - 8, 5, 1, d.color); }
    });
    px(c, 220, 130, 10, 12, "#2B221E"); px(c, 222, 132, 6, 3, "#4FE0C0");                                     // coffee machine
    // bots
    for (const b of ROOM.bots.slice().sort((p, q) => p.y - q.y)) {
      if (!reduced()) {
        const dx = b.tx - b.x, dy = b.ty - b.y, dist = Math.hypot(dx, dy);
        if (dist > 0.6) { b.x += dx / dist * 0.35; b.y += dy / dist * 0.35; b.step += 0.25; b.face = dx < 0 ? -1 : 1; }
        else if ((b.wait -= 1 / 60) <= 0) {
          const go = Math.random(); const sp = SPOTS[(Math.random() * SPOTS.length) | 0];
          if (go < 0.55) { b.tx = b.home.x; b.ty = b.home.y; } else { b.tx = sp.x + rnd(-6, 6); b.ty = sp.y + rnd(-3, 3); }
          b.wait = rnd(2, 7);
        }
      }
      const leg = Math.floor(b.step) % 2, x = b.x | 0, y = b.y | 0;
      px(c, x - 3, y + 1, 7, 1, "rgba(0,0,0,.5)");
      px(c, x - 2, y - 3, 2, 4 - leg, "#1f1c16"); px(c, x + 1, y - 3, 2, 3 + leg, "#1f1c16");                 // legs
      px(c, x - 3, y - 9, 7, 6, b.color); px(c, x - 2, y - 8, 5, 1, "#050503");                                  // body
      px(c, x - 3, y - 15, 7, 6, "#1a1813"); px(c, x - 3, y - 15, 7, 1, "#C5A163");                            // head
      px(c, x - 2 + (b.face > 0 ? 1 : 0), y - 12, 1, 1, "#FF2A12"); px(c, x + 1 + (b.face > 0 ? 1 : 0), y - 12, 1, 1, "#FF2A12");
      px(c, x, y - 18, 1, 3, "#8a7146"); if ((t >> 4) % 2) px(c, x, y - 19, 1, 1, "#FF2A12");
    }
  }
  function frame() {
    const cv = ROOM.cv; if (!cv || !cv.offsetParent) { ROOM.raf = 0; return; }
    ROOM.t++; drawRoom();
    const c = cv.getContext("2d"), sx = cv.width / W, sy = cv.height / HT;
    c.imageSmoothingEnabled = false; c.save();
    if (ROOM.shake > 0) { c.translate(rnd(-1, 1) * ROOM.shake * 0.3, rnd(-1, 1) * ROOM.shake * 0.3); ROOM.shake *= 0.85; if (ROOM.shake < 0.3) ROOM.shake = 0; }
    c.drawImage(ROOM.off, 0, 0, cv.width, cv.height); c.restore();
    c.font = `700 ${Math.max(9, Math.round(sx * 2.9))}px "Space Mono", monospace`; c.textAlign = "center";
    for (const b of ROOM.bots) {
      const lx = b.x * sx, ly = (b.y - 21 - b.lift * 5) * sy; const label = b.a.name.toUpperCase();
      c.fillStyle = "rgba(0,0,0,.65)"; const w = c.measureText(label).width + 8; c.fillRect(lx - w / 2, ly - sx * 3.6, w, sx * 4.4);
      c.fillStyle = b.color; c.fillText(label, lx, ly);
    }
    if (!reduced()) ROOM.raf = requestAnimationFrame(frame); else ROOM.raf = 0;
  }
  function startRoom() { if (!ROOM.cv) initRoom(); buildBots(); sizeRoom(); if (!ROOM.raf) ROOM.raf = requestAnimationFrame(frame); }

  // ------------------------------------------------------------------ terminal (Herdr-style panes)
  const TERM = { cur: null, feed: 0, busy: false };
  function tline(kind, who, text, color) {
    const term = $("term"); if (!term) return null;
    const row = document.createElement("div"); row.className = "tl " + kind;
    const ts = document.createElement("span"); ts.className = "ts"; ts.textContent = new Date().toTimeString().slice(0, 8);
    const tag = document.createElement("span"); tag.className = "tg"; tag.textContent = kind.toUpperCase();
    const w = document.createElement("span"); w.className = "who"; w.textContent = who; if (color) w.style.color = color;
    const tx = document.createElement("span"); tx.className = "tx"; tx.textContent = text;
    row.append(ts, tag, w, tx); term.append(row);
    while (term.children.length > 200) term.firstChild.remove();
    term.scrollTop = term.scrollHeight; return tx;
  }
  function typeOut(el, text, done) {
    if (reduced()) { el.textContent = text; done && done(); return; }
    let i = 0; el.textContent = "";
    const step = () => { i = Math.min(text.length, i + 2); el.textContent = text.slice(0, i); if (i % 6 === 0) SFX.click(); $("term").scrollTop = 1e9; if (i < text.length) setTimeout(step, 16); else done && done(); };
    step();
  }
  function renderPanes() {
    const box = $("term-panes"); if (!box) return; box.replaceChildren();
    const ags = H.agents(); if (!TERM.cur && ags.length) TERM.cur = ags[0].id;
    for (const a of ags) {
      const b = document.createElement("button"); b.type = "button"; b.role = "tab"; b.textContent = a.name;
      b.setAttribute("aria-selected", String(a.id === TERM.cur)); b.style.setProperty("--dc", colorOf(a.id));
      b.addEventListener("click", () => usePane(a.id)); box.append(b);
    }
    const cur = ags.find((a) => a.id === TERM.cur);
    $("term-prompt").textContent = (cur ? cur.id : "crew") + "@factory:~$";
  }
  function usePane(id) { TERM.cur = id; SFX.beep(520); renderPanes(); const a = H.agents().find((x) => x.id === id); if (a) tline("info", a.name.toUpperCase(), "pane attached · " + a.role, colorOf(id)); $("term-input").focus(); }
  const TASKS = ["vault.write(\"daily-log.md\") +3 lines", "task.decompose() → 4 steps", "quote.draft() ok", "payments.checklist() 2 due", "health.check() all green", "inbox.triage() 7 sorted", "deploy.plan() awaiting approval", "brief.summarise() ok", "invoice.match() 5/5", "content.outline() ok"];
  function startFeed() {
    clearInterval(TERM.feed);
    if (H.mode() !== "sample") { tline("info", "TTY", "live · showing your conversations on this device"); return; }
    TERM.feed = setInterval(() => {
      if (!$("crew-term") || $("crew-term").hidden || document.hidden) return;
      const ags = H.agents(); if (!ags.length) return;
      const a = ags[(Math.random() * ags.length) | 0];
      tline(Math.random() < 0.15 ? "warn" : "exec", a.name.toUpperCase(), "> " + TASKS[(Math.random() * TASKS.length) | 0] + "  [sample]", colorOf(a.id));
      SFX.click();
    }, 3200);
  }
  async function termSubmit(e) {
    e.preventDefault();
    const inp = $("term-input"), text = inp.value.trim(); if (!text || TERM.busy) return; inp.value = "";
    tline("you", (H.clientName() || "YOU").toUpperCase(), text, "#4FE0C0");
    const [cmd, arg] = text.split(/\s+/, 2);
    if (cmd === "/help") return tline("info", "TTY", "/agents · /use <id> · /clear · /sound · or just type to the agent in this pane");
    if (cmd === "/agents") return tline("info", "TTY", H.agents().map((a) => a.id).join("  "));
    if (cmd === "/use") { const a = H.agents().find((x) => x.id === arg || x.name.toLowerCase() === String(arg).toLowerCase()); return a ? usePane(a.id) : tline("warn", "TTY", "no agent " + arg); }
    if (cmd === "/clear") { $("term").replaceChildren(); return; }
    if (cmd === "/sound") { toggleHangar(); return; }
    const a = H.agents().find((x) => x.id === TERM.cur); if (!a) return;
    TERM.busy = true; const think = tline("exec", a.name.toUpperCase(), "thinking…", colorOf(a.id));
    try { const reply = await H.chat(a.id, text); SFX.beep(740); typeOut(think, "> " + reply); }
    catch (err) { think.textContent = err.message; think.parentElement.className = "tl warn"; }
    finally { TERM.busy = false; }
  }
  function initTerm() {
    $("term-form").addEventListener("submit", termSubmit);
    $("term-input").addEventListener("keydown", (e) => { if (e.key.length === 1 || e.key === "Backspace") SFX.click(); });
    tline("info", "TTY/HERDR-01", "DROID FACTORY terminal · type /help");
    renderPanes(); startFeed();
  }

  // ------------------------------------------------------------------ wiring
  function toggleHangar() {
    if (SFX.on) SFX.stop(); else SFX.start();
    const b = $("btn-hangar"); b.setAttribute("aria-pressed", String(SFX.on)); b.textContent = SFX.on ? "Hangar sound on" : "Hangar sound off";
  }
  function showCrew(view) {
    for (const b of document.querySelectorAll(".seg button")) b.setAttribute("aria-selected", String(b.dataset.crew === view));
    for (const v of ["room", "org", "term", "bay"]) $("crew-" + v).hidden = v !== view;
    H.store.crewView = view; H.save();
    if (view === "room") startRoom();
    if (view === "org") renderOrg();
    if (view === "term") { renderPanes(); $("term").scrollTop = 1e9; }
    SFX.click();
  }
  window.CrewViews = {
    init(hooks) {
      H = hooks;
      for (const b of document.querySelectorAll(".seg button")) b.addEventListener("click", () => showCrew(b.dataset.crew));
      $("btn-hangar").addEventListener("click", toggleHangar);
      $("set-sfx").checked = H.store.sfx !== false;
      $("set-sfx").addEventListener("change", (e) => { H.store.sfx = e.target.checked; H.save(); });
      $("set-amb").value = H.store.amb ?? 0.5;
      $("set-amb").addEventListener("input", (e) => { H.store.amb = Number(e.target.value); H.save(); SFX.setVol(); });
      initTerm();
    },
    shown() { showCrew(H.store.crewView || "room"); },
    agentsChanged() { if (!$("crew-room").hidden) buildBots(); if (!$("crew-org").hidden) renderOrg(); renderPanes(); },
    modeChanged() { startFeed(); },
  };
})();
