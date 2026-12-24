// Crew views: an isometric ops-floor room, the company org chart, a Herdr-style terminal, and hangar sound.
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
  // ------------------------------------------------------------------ live crew state (AG-UI stream via live.js)
  const LIVEX = () => (window.StudexLive ? window.StudexLive.state() : { agents: {}, needsYou: {}, receipts: [] });
  const liveOf = (id) => LIVEX().agents[id] || null;
  const BUSY = new Set(["claimed", "working", "talking", "blocked"]);
  // Board agents that aren't in the roster (e.g. Hermes profiles) still get a desk.
  function liveExtras() {
    const known = new Set(H.agents().map((a) => a.id));
    return Object.keys(LIVEX().agents).filter((id) => !known.has(id) && id !== "unassigned")
      .map((id) => ({ id, name: id.replace(/[-_]/g, " "), role: "Hermes board profile", status: "online", extra: true }));
  }
  function departments() {
    const ags = H.agents().concat(liveExtras());
    const byId = Object.fromEntries(ags.map((a) => [a.id, a]));
    const used = new Set();
    const out = [];
    for (const d of ORG) {
      const ids = [d.lead, ...d.members].filter((id) => byId[id]);
      if (!ids.length) continue;
      ids.forEach((id) => used.add(id));
      out.push({ ...d, lead: byId[d.lead] || null, people: ids.filter((id) => id !== d.lead).map((id) => byId[id]) });
    }
    const rest = ags.filter((a) => !used.has(a.id) && !a.extra);
    if (rest.length) out.push({ dept: "Crew", color: "#F0A51E", lead: null, people: rest });
    const extra = ags.filter((a) => a.extra);
    if (extra.length) out.push({ dept: "Hermes board", color: "#FF8A3D", lead: null, people: extra });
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

  // ------------------------------------------------------------------ the room: isometric ops floor (data-centre style)
  // Night ops floor: back walls with big displays (one shows the live mech hangar feed), server racks with teal
  // screens, amber cable runs with data pulses, department desks with monitors, agents at work or walking the floor.
  const GW = 16, GH = 12, WALL = 4.2;
  const ROOM = { cv: null, ctx: null, st: null, bots: [], t: 0, raf: 0, shake: 0, g: null, img: {}, pulses: [], cables: [], desks: [] };
  const MECH_SRC = (window.PHATHU_MECHS || ["img/hangar-mech.jpg"]);
  const ZONES = [
    { gx: 1.0, gy: 1.3 }, { gx: 12.3, gy: 1.2 }, { gx: 12.3, gy: 7.6 }, { gx: 1.0, gy: 5.2 }, { gx: 4.4, gy: 9.4 }, { gx: 8.4, gy: 9.6 }, { gx: 1.0, gy: 9.4 },
  ];
  const RACKS = [[6.0, 3.2], [7.05, 3.2], [8.1, 3.2], [9.15, 3.2], [10.2, 3.2], [7.0, 5.4], [8.05, 5.4], [9.1, 5.4]];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function geom() {
    const cw = ROOM.cv.width, TW = (2 * cw / (GW + GH)) * 0.96, TH = TW / 2;
    const ox = (cw - (GW + GH) * TW / 2) / 2 + GH * TW / 2, oy = WALL * TH + TH * 0.8;
    return { TW, TH, ox, oy, h: oy + (GW + GH) * TH / 2 + TH * 0.6 };
  }
  function P(gx, gy, z = 0) { const g = ROOM.g; return [g.ox + (gx - gy) * g.TW / 2, g.oy + (gx + gy) * g.TH / 2 - z * g.TH]; }
  function poly(c, pts, fill, stroke) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); } }
  // Map a unit square onto a plane given by origin p0 and edge points pu (u=1) and pv (v=1); draw in w×h units.
  function plane(c, p0, pu, pv, w, h, draw) {
    c.save(); c.setTransform((pu[0] - p0[0]) / w, (pu[1] - p0[1]) / w, (pv[0] - p0[0]) / h, (pv[1] - p0[1]) / h, p0[0], p0[1]);
    draw(c); c.restore();
  }
  function box(c, gx, gy, w, d, h, top, left, right, edge) {
    poly(c, [P(gx, gy + d), P(gx + w, gy + d), P(gx + w, gy + d, h), P(gx, gy + d, h)], left, edge);
    poly(c, [P(gx + w, gy), P(gx + w, gy + d), P(gx + w, gy + d, h), P(gx + w, gy, h)], right, edge);
    poly(c, [P(gx, gy, h), P(gx + w, gy, h), P(gx + w, gy + d, h), P(gx, gy + d, h)], top, edge);
  }
  // front face (the gy+d face) of a box as a drawable plane, inset by m
  const front = (gx, gy, w, d, z0, z1, m = 0.08) => [P(gx + m, gy + d, z1 - m), P(gx + w - m, gy + d, z1 - m), P(gx + m, gy + d, z0 + m)];
  const backWallX = (a, b, z0, z1) => [P(a, 0, z1), P(b, 0, z1), P(a, 0, z0)];    // wall along gy=0
  const backWallY = (a, b, z0, z1) => [P(0, a, z1), P(0, b, z1), P(0, a, z0)];    // wall along gx=0

  function screenFx(c, w, h, seed, t, kind) {
    // teal monitor content: graph lines, bars and text rows; drawn in w×h plane units
    c.fillStyle = "#06222a"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(79,224,192,.85)"; c.lineWidth = h / 70; c.beginPath();
    for (let i = 0; i <= 40; i++) { const x = i / 40 * w, y = h * (0.62 - 0.22 * Math.sin(i * 0.5 + seed + t * 0.04) * Math.cos(i * 0.17 + seed)); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    c.fillStyle = "rgba(79,224,192,.55)";
    for (let i = 0; i < 10; i++) { const bh = h * 0.18 * (0.3 + Math.abs(Math.sin(seed * 3 + i + t * 0.03))); c.fillRect(w * (0.05 + i * 0.09), h * 0.95 - bh, w * 0.05, bh); }
    c.fillStyle = "rgba(240,165,30,.8)";
    for (let i = 0; i < 4; i++) c.fillRect(w * 0.05, h * (0.08 + i * 0.07), w * (0.2 + 0.25 * ((seed * 7 + i * 13) % 10) / 10), h * 0.025);
    if (kind) { c.fillStyle = "rgba(255,42,18,.9)"; c.fillRect(w * 0.88, h * 0.06, w * 0.06, h * 0.06); }
  }
  function mechFeed(c, w, h, t, label) {
    const im = ROOM.img.mech;
    c.fillStyle = "#050505"; c.fillRect(0, 0, w, h);
    if (im && im.complete && im.naturalWidth) {
      const ar = im.naturalWidth / im.naturalHeight, dw = w, dh = w / ar, pan = (Math.sin(t * 0.004) * 0.5 + 0.5) * Math.max(0, dh - h);
      c.globalAlpha = 0.9; c.drawImage(im, 0, -pan, dw, dh); c.globalAlpha = 1;
    }
    c.fillStyle = "rgba(0,0,0,.25)"; for (let y = 0; y < h; y += h / 60) c.fillRect(0, y, w, h / 200);
    c.fillStyle = "#4FE0C0"; c.font = `700 ${h * 0.07}px "Space Mono", monospace`; c.textAlign = "left";
    c.fillText(label, w * 0.03, h * 0.1); c.textAlign = "right";
    c.fillText("ARMOUR 92%  POWER 88%  LASERS 100%", w * 0.97, h * 0.94);
    if ((t >> 5) % 2) { c.fillStyle = "#FF2A12"; c.beginPath(); c.arc(w * 0.96, h * 0.07, h * 0.025, 0, 7); c.fill(); }
  }

  function buildBots() {
    const deps = departments(); const bots = []; ROOM.desks = [];
    deps.forEach((d, i) => {
      const z = ZONES[i % ZONES.length], people = [d.lead, ...d.people].filter(Boolean);
      people.forEach((a, j) => {
        const desk = { gx: z.gx + (j % 2) * 1.6, gy: z.gy + Math.floor(j / 2) * 1.25, color: d.color, dept: j === 0 ? d.dept : "" };
        ROOM.desks.push(desk);
        const seat = { gx: desk.gx + 0.6, gy: desk.gy + 1.0 };
        bots.push({ a, color: d.color, gx: seat.gx, gy: seat.gy, seat, tx: seat.gx, ty: seat.gy, wait: rnd(2, 9), walking: false, step: 0 });
      });
    });
    ROOM.bots = bots;
    // cables: from the rack row to each zone along the grid (L-shaped), plus a trunk along the racks
    ROOM.cables = [[[5.6, 4.7], [11.2, 4.7]], [[8.6, 4.7], [8.6, 8.6], [12.0, 8.6]]];
    deps.forEach((d, i) => { const z = ZONES[i % ZONES.length]; const sx = z.gx < 8 ? 5.6 : 11.2; ROOM.cables.push([[sx, 4.7], [sx, z.gy - 0.3], [z.gx + 0.7, z.gy - 0.3]]); });
    ROOM.pulses = ROOM.cables.flatMap((p, i) => [0, 0.5].map((o) => ({ p: i, s: o + Math.random() * 0.2, v: rnd(0.002, 0.005) })));
    drawStatic();
  }
  function cableLen(path) { let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); return L; }
  function along(path, s) {
    let L = cableLen(path) * s;
    for (let i = 1; i < path.length; i++) { const [ax, ay] = path[i - 1], [bx, by] = path[i], l = Math.hypot(bx - ax, by - ay); if (L <= l) return [ax + (bx - ax) * L / l, ay + (by - ay) * L / l]; L -= l; }
    return path[path.length - 1];
  }
  function drawStatic() {
    const cv = ROOM.cv; if (!cv) return;
    const st = ROOM.st || (ROOM.st = document.createElement("canvas")); st.width = cv.width; st.height = cv.height;
    const c = st.getContext("2d"), g = ROOM.g;
    c.fillStyle = "#07090b"; c.fillRect(0, 0, st.width, st.height);
    // walls
    poly(c, [P(0, 0), P(GW, 0), P(GW, 0, WALL), P(0, 0, WALL)], "#121519");
    poly(c, [P(0, 0), P(0, GH), P(0, GH, WALL), P(0, 0, WALL)], "#0d1013");
    c.strokeStyle = "rgba(255,255,255,.04)"; c.lineWidth = 1;
    for (let x = 1; x < GW; x++) { c.beginPath(); c.moveTo(...P(x, 0)); c.lineTo(...P(x, 0, WALL)); c.stroke(); }
    for (let y = 1; y < GH; y++) { c.beginPath(); c.moveTo(...P(0, y)); c.lineTo(...P(0, y, WALL)); c.stroke(); }
    // floor
    poly(c, [P(0, 0), P(GW, 0), P(GW, GH), P(0, GH)], "#15181c");
    c.strokeStyle = "rgba(255,255,255,.035)";
    for (let x = 0; x <= GW; x++) { c.beginPath(); c.moveTo(...P(x, 0)); c.lineTo(...P(x, GH)); c.stroke(); }
    for (let y = 0; y <= GH; y++) { c.beginPath(); c.moveTo(...P(0, y)); c.lineTo(...P(GW, y)); c.stroke(); }
    // floor edges (cutaway slab)
    poly(c, [P(0, GH), P(GW, GH), P(GW, GH, -0.5), P(0, GH, -0.5)], "#0b0d10");
    poly(c, [P(GW, 0), P(GW, GH), P(GW, GH, -0.5), P(GW, 0, -0.5)], "#090b0d");
    // amber cable runs, glowing
    c.save(); c.lineCap = "round"; c.lineJoin = "round";
    for (const pass of [[g.TW * 0.16, "rgba(240,165,30,.12)", 14], [g.TW * 0.05, "#F0A51E", 8]]) {
      c.lineWidth = pass[0]; c.strokeStyle = pass[1]; c.shadowColor = "rgba(255,170,40,.9)"; c.shadowBlur = pass[2];
      for (const path of ROOM.cables) { c.beginPath(); path.forEach(([x, y], i) => i ? c.lineTo(...P(x, y, 0.01)) : c.moveTo(...P(x, y, 0.01))); c.stroke(); }
    }
    c.restore();
    // objects sorted back to front: racks, desks, big screen
    const items = [];
    RACKS.forEach(([x, y], i) => items.push({ k: x + y + 1.2, draw: () => {
      box(c, x, y, 0.95, 1.1, 2.6, "#2a2e33", "#1c2024", "#15181b", "rgba(0,0,0,.6)");
      if (i === 3) { c.save(); c.shadowColor = "#FF7a1a"; c.shadowBlur = 20; poly(c, [P(x + 0.3, y + 1.1, 2.75), P(x + 0.65, y + 1.1, 2.75), P(x + 0.65, y + 1.1, 2.6), P(x + 0.3, y + 1.1, 2.6)], "#FF8a2a"); c.restore(); }
    } }));
    ROOM.desks.forEach((d) => items.push({ k: d.gx + d.gy + 1, draw: () => {
      box(c, d.gx, d.gy, 1.3, 0.6, 0.45, "#3a3f45", "#23272c", "#1b1e22", "rgba(0,0,0,.5)");
      box(c, d.gx + 0.25, d.gy + 0.1, 0.8, 0.06, 0.95, "#111", "#0a0c0e", "#0a0c0e");     // monitor
      box(c, d.gx + 0.45, d.gy + 1.05, 0.4, 0.35, 0.3, "#2b2f34", "#1e2125", "#16191c");  // chair
    } }));
    items.push({ k: 7.4 + 8.2 + 1, draw: () => box(c, 7.4, 8.0, 2.4, 0.18, 1.9, "#1b1f23", "#0e1114", "#0e1114") });
    items.sort((a, b) => a.k - b.k).forEach((it) => it.draw());
  }
  function drawLive() {
    const c = ROOM.ctx, t = ROOM.t, g = ROOM.g;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (ROOM.shake > 0) { c.translate(rnd(-1, 1) * ROOM.shake, rnd(-1, 1) * ROOM.shake); ROOM.shake *= 0.85; if (ROOM.shake < 0.3) ROOM.shake = 0; }
    c.drawImage(ROOM.st, 0, 0);
    // wall displays: the big one is the live mech hangar feed
    plane(c, ...backWallX(4.6, 11.4, 1.0, 3.8), 320, 130, (k) => mechFeed(k, 320, 130, t, "LIVE · MECH HANGAR · " + (H.clientName() || "STUDEX").toUpperCase()));
    plane(c, ...backWallX(0.6, 4.0, 1.2, 3.4), 200, 130, (k) => screenFx(k, 200, 130, 1, t, true));
    plane(c, ...backWallX(12.0, 15.4, 1.2, 3.4), 200, 130, (k) => screenFx(k, 200, 130, 4, t));
    plane(c, ...backWallY(1.0, 4.6, 1.2, 3.4), 200, 130, (k) => screenFx(k, 200, 130, 7, t));
    plane(c, ...backWallY(6.0, 11.0, 1.2, 3.6), 260, 130, (k) => screenFx(k, 260, 130, 9, t, true));
    // rack screens and desk monitors
    RACKS.forEach(([x, y], i) => plane(c, ...front(x, y, 0.95, 1.1, 0.4, 2.4), 60, 120, (k) => {
      k.fillStyle = "#062a33"; k.fillRect(0, 0, 60, 120);
      for (let r = 0; r < 12; r++) { k.fillStyle = ((r * 7 + i * 3 + (t >> 3)) % 9) < 6 ? "rgba(79,224,192,.75)" : "rgba(79,224,192,.2)"; k.fillRect(6, 6 + r * 9.5, 48, 5); }
      if ((t + i * 11) % 50 < 25) { k.fillStyle = "#9fffe9"; k.fillRect(48, 4, 6, 3); }
    }));
    ROOM.desks.forEach((d, i) => plane(c, ...front(d.gx + 0.25, d.gy + 0.1, 0.8, 0.06, 0.45, 0.95, 0.04), 80, 50, (k) => {
      k.fillStyle = "#0a2a24"; k.fillRect(0, 0, 80, 50); k.fillStyle = d.color; k.globalAlpha = 0.85;
      for (let r = 0; r < 4; r++) k.fillRect(6, 7 + r * 10, 20 + ((r * 17 + i * 5 + (t >> 4)) % 50), 4); k.globalAlpha = 1;
    }));
    // standing display: the room's own status board
    plane(c, ...front(7.4, 8.0, 2.4, 0.18, 0.2, 1.9, 0.06), 300, 200, (k) => {
      k.fillStyle = "#061a1f"; k.fillRect(0, 0, 300, 200);
      k.fillStyle = "#FFD23F"; k.font = '400 34px "Bebas Neue", Impact, sans-serif'; k.textAlign = "left";
      k.fillText("ROOM · " + (H.clientName() || "STUDEX").toUpperCase(), 14, 40);
      k.fillStyle = "#4FE0C0"; k.font = '700 15px "Space Mono", monospace';
      const busy = ROOM.bots.filter((b) => b.walking).length;
      k.fillText("CREW " + ROOM.bots.length + "   ON THE MOVE " + busy, 14, 74);
      k.fillText("MODE " + String(H.mode() || "sample").toUpperCase(), 14, 98);
      const lx = LIVEX(), working = Object.values(lx.agents).filter((a) => BUSY.has(a.status) && a.status !== "blocked").length;
      const ny = Object.keys(lx.needsYou).length;
      k.fillText((window.StudexLive && window.StudexLive.connected() ? "LIVE" : "OFFLINE") + "  TASKS " + working, 14, 122);
      if (ny) { k.fillStyle = (t >> 4) % 2 ? "#FF2A12" : "#FFD23F"; k.fillText("NEEDS YOU " + ny, 14, 146); }
      k.fillStyle = "#F0A51E"; for (let i = 0; i < 20; i++) { const bh = 40 * Math.abs(Math.sin(i * 0.7 + t * 0.03)); k.fillRect(14 + i * 14, 186 - bh, 9, bh); }
    });
    // data pulses running along the cables
    for (const p of ROOM.pulses) {
      if (!reduced()) p.s = (p.s + p.v) % 1;
      const [x, y] = P(...along(ROOM.cables[p.p], p.s), 0.02), r = g.TW * 0.09;
      const grd = c.createRadialGradient(x, y, 0, x, y, r * 2.4); grd.addColorStop(0, "rgba(255,230,160,1)"); grd.addColorStop(0.3, "rgba(255,170,40,.7)"); grd.addColorStop(1, "rgba(255,170,40,0)");
      c.fillStyle = grd; c.beginPath(); c.arc(x, y, r * 2.4, 0, 7); c.fill();
    }
    // agents
    const spots = [[8.6, 4.9], [11.0, 6.9], [5.4, 7.4], [8.6, 7.6], [3.2, 4.6]];
    for (const b of ROOM.bots.slice().sort((p, q) => (p.gx + p.gy) - (q.gx + q.gy))) {
      const lv = liveOf(b.a.id);
      if (lv && BUSY.has(lv.status)) { b.tx = b.seat.gx; b.ty = b.seat.gy; b.wait = 3; }
      if (!reduced()) {
        const dx = b.tx - b.gx, dy = b.ty - b.gy, dist = Math.hypot(dx, dy);
        if (dist > 0.03) { b.gx += dx / dist * 0.022; b.gy += dy / dist * 0.022; b.step += 0.2; b.walking = true; }
        else { b.walking = false; if ((b.wait -= 1 / 60) <= 0) {
          if (b.gx === b.seat.gx && b.gy === b.seat.gy && Math.random() < 0.35) { const s = spots[(Math.random() * spots.length) | 0]; b.tx = s[0] + rnd(-0.4, 0.4); b.ty = s[1] + rnd(-0.3, 0.3); b.wait = rnd(2, 5); }
          else { b.tx = b.seat.gx; b.ty = b.seat.gy; b.wait = rnd(6, 16); }
        } }
        if (!b.walking && Math.hypot(b.seat.gx - b.gx, b.seat.gy - b.gy) < 0.05) { b.gx = b.seat.gx; b.gy = b.seat.gy; }
      }
      drawBot(c, b, t);
    }
    // name tags + department labels
    c.textAlign = "center";
    for (const d of ROOM.desks) if (d.dept) {
      const [x, y] = P(d.gx + 1.45, d.gy + 0.35, 1.05); c.font = `400 ${Math.round(g.TW * 0.28)}px "Bebas Neue", Impact, sans-serif`;
      const w = c.measureText(d.dept.toUpperCase()).width + 12; c.fillStyle = "rgba(0,0,0,.7)"; c.fillRect(x - w / 2, y - g.TW * 0.3, w, g.TW * 0.38);
      c.fillStyle = d.color; c.fillText(d.dept.toUpperCase(), x, y);
    }
    c.font = `700 ${Math.max(9, Math.round(g.TW * 0.16))}px "Space Mono", monospace`;
    for (const b of ROOM.bots) {
      const [x, y] = P(b.gx, b.gy, 1.45), label = b.a.name.toUpperCase(), w = c.measureText(label).width + 8;
      c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(x - w / 2, y - g.TW * 0.2, w, g.TW * 0.27); c.fillStyle = b.color; c.fillText(label, x, y);
    }
    // live speech bubbles: what each agent is doing right now (from the Hermes board / AG-UI stream)
    for (const b of ROOM.bots) {
      const lv = liveOf(b.a.id); if (!lv || !BUSY.has(lv.status)) continue;
      const blocked = lv.status === "blocked";
      const txt = blocked ? "NEEDS YOU" : (lv.status === "talking" ? "talking…" : (lv.task || lv.status)).slice(0, 26);
      const [x, y] = P(b.gx, b.gy, 2.05); const w = c.measureText(txt).width + 12, hh = g.TW * 0.3;
      c.fillStyle = blocked ? ((t >> 4) % 2 ? "#FF2A12" : "#8a1408") : "rgba(255,240,210,.95)";
      c.fillRect(x - w / 2, y - hh * 0.8, w, hh); c.beginPath(); c.moveTo(x - 4, y + hh * 0.2); c.lineTo(x + 4, y + hh * 0.2); c.lineTo(x, y + hh * 0.5); c.fill();
      c.fillStyle = blocked ? "#FFF3C0" : "#1a0f08"; c.fillText(txt, x, y);
    }
  }
  function drawBot(c, b, t) {
    const g = ROOM.g, [x, y] = P(b.gx, b.gy), s = g.TW * 0.34, seated = !b.walking && b.gx === b.seat.gx;
    const bob = b.walking ? Math.sin(b.step) * s * 0.06 : 0, sit = seated ? s * 0.25 : 0;
    c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.ellipse(x, y, s * 0.5, s * 0.22, 0, 0, 7); c.fill();
    if (!seated) { const lg = Math.sin(b.step) * s * 0.12; c.fillStyle = "#16181b"; c.fillRect(x - s * 0.22, y - s * 0.5 + lg, s * 0.16, s * 0.5 - lg); c.fillRect(x + s * 0.06, y - s * 0.5 - lg, s * 0.16, s * 0.5 + lg); }
    const by = y - s * 1.25 + sit + bob;
    c.fillStyle = b.color; c.fillRect(x - s * 0.32, by + s * 0.45, s * 0.64, s * 0.4);                 // torso
    c.fillStyle = "#1a1c1f"; c.fillRect(x - s * 0.34, by, s * 0.68, s * 0.48);                         // head
    c.fillStyle = "#C5A163"; c.fillRect(x - s * 0.34, by, s * 0.68, s * 0.09);                         // gold band
    c.fillStyle = "#FF2A12"; c.shadowColor = "#FF2A12"; c.shadowBlur = 6;
    c.fillRect(x - s * 0.2, by + s * 0.2, s * 0.1, s * 0.08); c.fillRect(x + s * 0.1, by + s * 0.2, s * 0.1, s * 0.08); c.shadowBlur = 0;
    c.fillStyle = "#8a7146"; c.fillRect(x - s * 0.02, by - s * 0.2, s * 0.04, s * 0.2);
    if ((t >> 4) % 2) { c.fillStyle = "#FF2A12"; c.fillRect(x - s * 0.04, by - s * 0.26, s * 0.08, s * 0.08); }
  }
  function initRoom() {
    ROOM.cv = $("room"); if (!ROOM.cv) return; ROOM.ctx = ROOM.cv.getContext("2d");
    const im = new Image(); im.src = MECH_SRC[0]; im.onload = () => {}; ROOM.img.mech = im;
    ROOM.cv.addEventListener("click", (e) => {
      const r = ROOM.cv.getBoundingClientRect(), sx = ROOM.cv.width / r.width, x = (e.clientX - r.left) * sx, y = (e.clientY - r.top) * sx;
      let best = null, bd = (ROOM.g.TW * 0.7) ** 2;
      for (const b of ROOM.bots) { const [bx, by] = P(b.gx, b.gy, 0.6); const d = (bx - x) ** 2 + (by - y) ** 2; if (d < bd) { bd = d; best = b; } }
      if (best && best.a.extra) { SFX.beep(660); showCrew("term"); const lv = liveOf(best.a.id) || {};
        tline("info", best.a.name.toUpperCase(), "Hermes board profile · " + (lv.status || "idle") + (lv.task ? " · " + lv.task : ""), "#FF8A3D"); return; }
      if (best) { SFX.beep(880); H.open(best.a.id); }
    });
    window.addEventListener("resize", () => { sizeRoom(); drawStatic(); });
  }
  function sizeRoom() {
    if (!ROOM.cv) return; const w = ROOM.cv.parentElement.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
    ROOM.cv.width = Math.round(w * dpr); ROOM.g = geom(); ROOM.cv.height = Math.round(ROOM.g.h); ROOM.cv.style.height = Math.round(ROOM.g.h / dpr) + "px";
  }
  function frame() {
    const cv = ROOM.cv; if (!cv || !cv.offsetParent) { ROOM.raf = 0; return; }
    ROOM.t++; drawLive();
    ROOM.raf = reduced() ? 0 : requestAnimationFrame(frame);
  }
  function startRoom() { if (!ROOM.cv) initRoom(); sizeRoom(); buildBots(); if (!ROOM.raf) ROOM.raf = requestAnimationFrame(frame); }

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
    if (window.StudexLive && window.StudexLive.connected()) { tline("info", "TTY", "live · Hermes board and crew events stream here"); return; }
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

  // ------------------------------------------------------------------ live events -> terminal, NEEDS YOU, room
  function renderNeedsYou() {
    const box = $("needs-you"); if (!box) return;
    const items = Object.values(LIVEX().needsYou || {});
    box.hidden = !items.length; box.replaceChildren();
    if (!items.length) return;
    const h = document.createElement("strong"); h.textContent = "NEEDS YOU · " + items.length; box.append(h);
    for (const n of items) {
      const b = document.createElement("button"); b.type = "button"; b.className = "ny-item";
      b.textContent = (n.agent || "agent").toUpperCase() + " · " + (n.title || "task") + (n.reason ? " — " + n.reason : "");
      b.addEventListener("click", () => { showCrew("term"); tline("warn", (n.agent || "AGENT").toUpperCase(), "waiting for you: " + (n.title || "") + (n.reason ? " · " + n.reason : ""), "#FF2A12"); });
      box.append(b);
    }
  }
  let extrasKey = "";
  function onLive(e) {
    if (!H) return;
    if (e.type === "studex.link") { startFeed(); return; }
    if (e.type === "STATE_SNAPSHOT" || e.type === "STATE_DELTA") {
      renderNeedsYou();
      const k = liveExtras().map((a) => a.id).join(",");
      if (k !== extrasKey) { extrasKey = k; if ($("crew-room") && !$("crew-room").hidden) buildBots(); if ($("crew-org") && !$("crew-org").hidden) renderOrg(); }
      return;
    }
    if (e.type !== "CUSTOM") return;
    const v = e.value || {}, who = String(v.agent || "crew").toUpperCase(), col = colorOf(v.agent);
    if (e.name === "studex.task") {
      tline(v.status === "blocked" ? "warn" : "exec", who, `${v.title || v.id} → ${v.status}${v.replay ? "  [replay]" : ""}`, col);
      if (H.store.sfx !== false) SFX.click();
    } else if (e.name === "studex.needs_you") {
      tline("warn", who, "NEEDS YOU · " + (v.title || "") + (v.reason ? " · " + v.reason : ""), "#FF2A12");
      if (H.store.sfx !== false) SFX.beep(980);
    } else if (e.name === "studex.receipt") {
      tline("info", "RCPT", `${who} · ${v.title || v.task} · ${v.replay ? "replay, not recorded" : (v.sig ? "signed " : "hashed ") + String(v.hash || "").slice(0, 10)}`, "#C5A163");
    }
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
      if (window.StudexLive) { window.StudexLive.on(onLive); window.StudexLive.start(() => H.store.token || ""); }
    },
    shown() { showCrew(H.store.crewView || "room"); },
    agentsChanged() { if (!$("crew-room").hidden) buildBots(); if (!$("crew-org").hidden) renderOrg(); renderPanes(); },
    modeChanged() { startFeed(); },
  };
})();
