// Studex Live: follows the server's AG-UI event stream (/api/agui/stream) and keeps the crew state.
// Uses fetch streaming instead of EventSource so the access token can travel in a header, not the URL.
// Other scripts read window.StudexLive.state() and subscribe with window.StudexLive.on(fn).
(() => {
  "use strict";
  const L = { seq: -1, state: { agents: {}, needsYou: {}, receipts: [] }, fns: [], connected: false, token: () => "", run: 0 };

  function emit(e) { for (const f of L.fns) { try { f(e, L.state); } catch (err) { console.warn("live listener", err); } } }

  function unptr(p) { return p.split("/").slice(1).map((s) => s.replace(/~1/g, "/").replace(/~0/g, "~")); }
  function patch(ops) {
    for (const op of ops || []) {
      const parts = unptr(op.path || ""); const last = parts.pop(); let obj = L.state;
      for (const k of parts) { if (obj[k] === undefined) obj[k] = {}; obj = obj[k]; }
      if (Array.isArray(obj)) {
        const i = last === "-" ? obj.length : Number(last);
        if (op.op === "add") obj.splice(i, 0, op.value); else if (op.op === "replace") obj[i] = op.value; else if (op.op === "remove") obj.splice(i, 1);
        if (obj.length > 20) obj.length = 20;
      } else if (op.op === "remove") delete obj[last]; else obj[last] = op.value;
    }
  }

  function handle(e) {
    if (e.type === "STATE_SNAPSHOT") L.state = Object.assign({ agents: {}, needsYou: {}, receipts: [] }, e.snapshot || {});
    else if (e.type === "STATE_DELTA") patch(e.delta);
    emit(e);
  }

  async function loop(run) {
    let wait = 2000;
    while (run === L.run) {
      try {
        const headers = {}; const t = L.token(); if (t) headers.Authorization = "Bearer " + t;
        const r = await fetch("/api/agui/stream" + (L.seq >= 0 ? "?since=" + L.seq : ""), { headers, cache: "no-store" });
        if (r.status === 401 || r.status === 404) { L.connected = false; emit({ type: "studex.link", connected: false, reason: r.status }); return; }
        if (!r.ok || !r.body) throw new Error("stream " + r.status);
        L.connected = true; wait = 2000; emit({ type: "studex.link", connected: true });
        const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "";
        for (;;) {
          const { value, done } = await rd.read(); if (done || run !== L.run) break;
          buf += dec.decode(value, { stream: true });
          let cut;
          while ((cut = buf.indexOf("\n\n")) >= 0) {
            const frame = buf.slice(0, cut); buf = buf.slice(cut + 2);
            let data = ""; for (const line of frame.split("\n")) {
              if (line.startsWith("id: ")) L.seq = Number(line.slice(4)) || L.seq;
              else if (line.startsWith("data: ")) data += line.slice(6);
            }
            if (data) { try { handle(JSON.parse(data)); } catch (err) { console.warn("bad live event", err); } }
          }
        }
      } catch (err) { /* network blip: retry below */ }
      if (L.connected) { L.connected = false; emit({ type: "studex.link", connected: false }); }
      await new Promise((ok) => setTimeout(ok, wait)); wait = Math.min(30000, wait * 2);
    }
  }

  window.StudexLive = {
    start(tokenFn) { L.token = tokenFn || (() => ""); L.run++; loop(L.run); },
    restart() { L.run++; L.seq = -1; loop(L.run); },
    on(fn) { L.fns.push(fn); },
    state: () => L.state,
    connected: () => L.connected,
  };
})();
