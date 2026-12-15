/* Studex Factory Command — sea-of-code brains view.
   Uses window.STUDEX_VAULT_GRAPH when present (folders clustered as brains).
   Also accepts a raw {nodes:[{id,folder,label}], links:[{source,target}]} graph
   and clusters it on the fly, fencing private titles.
   Call mountBrainsView(element, {graph?}). Red is for the locked/alert node only.
   Folder-level render until a folder is opened. */
(function (global) {
  const FENCE = /kyc|compliance|counsel|sanction|client|lead|contact|key|secret|token|password|credential|api|private mesh/i;
  const GOLD = "#C9A84C";
  const GOLD_DIM = "#8a6f2e";
  const CREAM = "#E8DDBA";
  const CHAR = "#14110c";
  const RED = "#E85D5D";
  const MUTED = "#8a8270";
  const GLYPH = "01アイウエオカキクケコサシスセソ{}<>/=;$#STUDEX01";

  function slug(s) {
    return String(s || "root").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "root";
  }

  function isPrivateFolderName(folder, privateSet) {
    if (!folder) return false;
    if (privateSet && privateSet.has(folder)) return true;
    return FENCE.test(folder);
  }

  function clusterRaw(raw) {
    if (raw && Array.isArray(raw.folders) && raw.links && (raw.notes || raw.locked)) {
      return raw;
    }
    const nodes = (raw && raw.nodes) || [];
    const links = (raw && raw.links) || [];
    const privCounts = (raw && raw.private_folders_counts_only) || {};
    const privateSet = new Set(Object.keys(privCounts));
    const idToFolder = {};
    nodes.forEach(n => { idToFolder[n.id] = n.folder || "(root)"; });

    const publicNotes = {};
    const totals = {};
    let privateNotes = 0;
    Object.keys(privCounts).forEach(k => { privateNotes += privCounts[k] || 0; });

    nodes.forEach(n => {
      const folder = n.folder || "(root)";
      const title = n.label || n.id;
      totals[folder] = (totals[folder] || 0) + 1;
      if (isPrivateFolderName(folder, privateSet) || FENCE.test(title || "")) {
        privateNotes += 1;
        return;
      }
      const id = slug(folder);
      (publicNotes[id] || (publicNotes[id] = [])).push(title);
    });

    function clusterOf(noteId) {
      const folder = idToFolder[noteId];
      if (folder == null) return "__private__";
      const title = noteId;
      if (isPrivateFolderName(folder, privateSet) || FENCE.test(title || "")) return "__private__";
      return slug(folder);
    }

    const edgeW = {};
    links.forEach(L => {
      let a = clusterOf(L.source), b = clusterOf(L.target);
      if (a === b) return;
      if (a > b) { const t = a; a = b; b = t; }
      const k = a + "\t" + b;
      edgeW[k] = (edgeW[k] || 0) + 1;
    });

    const COMPANY = [
      [/^Auto-Meat(\s+Command)?$/i, "Studex Meat"],
      [/^(Nozi-Corp|Studex Coffee)$/i, "RoboNoir Coffee"],
      [/^Global\s*MArkets$/i, "Global Markets"],
      [/^(Dark Factory|Factory)$/i, "Dark Factory"],
      [/^Rwanda$/i, "Rwanda lock-in"],
      [/^Robusca Brain$/i, "Robusca"],
      [/^LLM Engineer$/i, "LLM ENGINEER"],
      [/^Data Cet/i, "Data Centre"]
    ];
    function mapCompany(folder) {
      for (let i = 0; i < COMPANY.length; i++) {
        if (COMPANY[i][0].test(folder || "")) return COMPANY[i][1];
      }
      return null;
    }

    const folders = Object.keys(publicNotes).map(id => {
      const titles = publicNotes[id];
      const folder = (nodes.find(n => slug(n.folder || "(root)") === id) || {}).folder || id;
      return {
        id,
        label: folder === "(root)" ? "Vault root" : folder,
        folder,
        count: totals[folder] || titles.length,
        publicCount: titles.length,
        company: mapCompany(folder),
        locked: false
      };
    }).sort((a, b) => b.publicCount - a.publicCount);

    folders.push({
      id: "__private__",
      label: "Private (" + privateNotes + " notes)",
      count: privateNotes,
      publicCount: 0,
      company: null,
      locked: true
    });

    const outLinks = Object.keys(edgeW).map(k => {
      const p = k.split("\t");
      return { source: p[0], target: p[1], weight: edgeW[k] };
    });

    return {
      demo: !nodes.length,
      totals: {
        notes: nodes.length + Object.values(privCounts).reduce((a, b) => a + b, 0),
        publicNotes: Object.values(publicNotes).reduce((a, b) => a + b.length, 0),
        links: links.length,
        folders: folders.length - 1,
        private: privateNotes
      },
      folders,
      links: outLinks,
      notes: publicNotes
    };
  }

  function layout(folders, W, H) {
    const cx = W / 2, cy = H / 2 + 6;
    const pad = 88;
    const items = folders.map(f => Object.assign({}, f));
    const priv = items.filter(f => f.locked);
    const open = items.filter(f => !f.locked);
    const max = Math.max(1, ...open.map(f => f.publicCount || f.count || 1));
    function radius(f) {
      const n = f.locked ? Math.min(f.count || 1, max) : (f.publicCount || f.count || 1);
      return 11 + 24 * Math.sqrt(n / max);
    }
    const placed = [];
    if (open[0]) {
      const hub = open[0];
      hub.x = cx; hub.y = cy; hub.r = radius(hub);
      hub.alwaysLabel = true;
      placed.push(hub);
    }
    const rest = open.slice(1);
    const rings = [
      { list: rest.slice(0, 7), r: Math.min(W, H) * 0.26 },
      { list: rest.slice(7, 20), r: Math.min(W, H) * 0.38 },
      { list: rest.slice(20), r: Math.min(W, H) * 0.48 }
    ];
    rings.forEach((ring, ri) => {
      const n = ring.list.length || 1;
      ring.list.forEach((f, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2 + (ri * 0.17);
        f.x = cx + Math.cos(a) * ring.r;
        f.y = cy + Math.sin(a) * ring.r * 0.80;
        f.r = radius(f);
        f.alwaysLabel = (f.publicCount || 0) >= 10 || !!f.company;
        placed.push(f);
      });
    });
    priv.forEach((f) => {
      f.x = pad + 36;
      f.y = H - 78;
      f.r = radius(f);
      f.alwaysLabel = true;
      placed.push(f);
    });
    for (let k = 0; k < 80; k++) {
      for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
          const a = placed[i], b = placed[j];
          let dx = b.x - a.x, dy = b.y - a.y;
          let d = Math.hypot(dx, dy) || 0.01;
          const min = a.r + b.r + 18;
          if (d < min) {
            const psh = (min - d) / 2;
            dx /= d; dy /= d;
            a.x -= dx * psh; a.y -= dy * psh;
            b.x += dx * psh; b.y += dy * psh;
          }
        }
      }
    }
    placed.forEach(f => {
      f.x = Math.max(f.r + pad, Math.min(W - f.r - pad, f.x));
      f.y = Math.max(f.r + 36, Math.min(H - f.r - 40, f.y));
    });
    return placed;
  }

  function mountBrainsView(el, opts) {
    if (!el) return { destroy: function () {} };
    opts = opts || {};
    const graph = clusterRaw(opts.graph || global.STUDEX_VAULT_GRAPH || { nodes: [], links: [] });
    el.classList.add("brains-view");
    el.innerHTML = "";
    const canvas = document.createElement("canvas");
    canvas.className = "brains-canvas";
    const hud = document.createElement("div");
    hud.className = "brains-hud";
    const panel = document.createElement("div");
    panel.className = "brains-panel";
    el.appendChild(canvas);
    el.appendChild(hud);
    el.appendChild(panel);

    const totals = graph.totals || {};
    hud.innerHTML = `
      <div class="brains-hud-title">STUDEX · BRAINS</div>
      <div class="brains-hud-sub">Obsidian vault · titles and links only · private notes hidden</div>
      <div class="brains-hud-stats">${(totals.namedNotes || (totals.notes - (totals.privateFolders || 0)) || totals.notes || 0).toLocaleString()} named notes · ${(totals.folders || 0)} folders · ${(totals.links || 0).toLocaleString()} links · ${totals.private || 0} locked (titles hidden)</div>
      <div class="brains-hud-hint">Click a folder to open its notes. The locked node has no titles.</div>
    `;

    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1;
    let folders = [];
    let hover = null, openFolder = null;
    let cols = [];
    let pulses = [];
    let t = 0;
    let running = true;

    const byId = {};
    function relayout() {
      const rect = el.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(320, Math.floor(rect.width));
      H = Math.max(360, Math.floor(rect.height));
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      folders = layout((graph.folders || []).map(f => Object.assign({}, f)), W, H);
      folders.forEach(f => { byId[f.id] = f; });
      cols = [];
      for (let i = 0; i < W / 14; i++) cols.push({ y: Math.random() * H, s: 2 + Math.random() * 4 });
    }

    function hit(x, y) {
      let best = null, bestD = 1e9;
      for (let i = 0; i < folders.length; i++) {
        const f = folders[i];
        const d = Math.hypot(f.x - x, f.y - y);
        if (d < f.r + 8 && d < bestD) { best = f; bestD = d; }
      }
      return best;
    }

    function openPanel(f) {
      openFolder = f;
      panel.classList.add("open");
      if (f.locked) {
        panel.innerHTML = `
          <button class="brains-close" type="button">close ✕</button>
          <h2>Private</h2>
          <div class="brains-tag locked">locked</div>
          <p class="brains-lock">Private (${f.count || 0} notes). Titles are not shown. Compliance, KYC, counsel, sanctions, client, lead, contact, key, secret, token, password, credential and API notes stay in this count.</p>
        `;
      } else {
        const notes = (graph.notes && graph.notes[f.id]) || [];
        const cap = notes.length;
        const list = notes.map(n => `<li>${escapeHtml(n)}</li>`).join("");
        panel.innerHTML = `
          <button class="brains-close" type="button">close ✕</button>
          <h2>${escapeHtml(f.label)}</h2>
          <div class="brains-tag">${f.company ? escapeHtml(f.company) + " · " : ""}${cap} notes</div>
          <p class="brains-hint">Titles only. Click close to return to the folder map — notes are not drawn on the sea until you open a folder.</p>
          <ol class="brains-notes">${list}</ol>
        `;
      }
      const btn = panel.querySelector(".brains-close");
      if (btn) btn.onclick = function () { panel.classList.remove("open"); openFolder = null; };
    }

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      }[c]));
    }

    function frame() {
      if (!running) return;
      t += 0.016;
      ctx.fillStyle = "rgba(12,11,9,.22)";
      ctx.fillRect(0, 0, W, H);
      ctx.font = "12px ui-monospace, Menlo, Consolas, monospace";
      cols.forEach((c, i) => {
        const ch = GLYPH[(Math.random() * GLYPH.length) | 0];
        ctx.fillStyle = Math.random() < 0.04 ? GOLD : "rgba(201,168,76,.28)";
        ctx.fillText(ch, i * 14, c.y);
        c.y += c.s;
        if (c.y > H && Math.random() > 0.97) c.y = 0;
      });

      const links = graph.links || [];
      links.forEach(L => {
        const a = byId[L.source], b = byId[L.target];
        if (!a || !b) return;
        const w = L.weight || 1;
        ctx.strokeStyle = (a.locked || b.locked) ? "rgba(232,93,93,.28)" : "rgba(201,168,76," + Math.min(0.18 + Math.log(w + 1) * 0.08, 0.55) + ")";
        ctx.lineWidth = Math.min(4, 0.6 + Math.log(w + 1));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });

      if (Math.random() < 0.08 && links.length) {
        const L = links[(Math.random() * links.length) | 0];
        const a = byId[L.source], b = byId[L.target];
        if (a && b && !a.locked && !b.locked) pulses.push({ a, b, p: 0 });
      }
      pulses = pulses.filter(p => {
        p.p += 0.02;
        const x = p.a.x + (p.b.x - p.a.x) * p.p;
        const y = p.a.y + (p.b.y - p.a.y) * p.p;
        ctx.fillStyle = GOLD;
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        return p.p < 1;
      });

      folders.forEach(f => {
        const hot = f === hover || f === openFolder;
        const r = f.r * (hot ? 1.12 : 1);
        if (f.locked) {
          ctx.strokeStyle = RED;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.fillStyle = "rgba(232,93,93,.12)";
          ctx.beginPath();
          ctx.arc(f.x, f.y, r - 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const arcs = [
            [GOLD, 1],
            [GOLD_DIM, 0.72],
            [CREAM, 0.45]
          ];
          arcs.forEach((pair, j) => {
            ctx.strokeStyle = pair[0];
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.55 + 0.4 * Math.sin(t * 2 + j + f.x);
            ctx.beginPath();
            const start = t * (j % 2 ? -1 : 1);
            ctx.arc(f.x, f.y, r * pair[1], start, start + Math.PI * 1.55);
            ctx.stroke();
            ctx.globalAlpha = 1;
          });
        }
        const showLabel = f.alwaysLabel || hot || f === openFolder;
        if (showLabel) {
          ctx.textAlign = "center";
          ctx.fillStyle = f.locked ? RED : CREAM;
          ctx.font = (hot ? "bold 12px" : "11px") + " ui-monospace, Menlo, Consolas, monospace";
          const label = f.locked ? "Private (" + (f.count || 0) + " notes)" : f.label;
          ctx.fillText(label, f.x, f.y + r + 14);
          ctx.fillStyle = f.locked ? MUTED : GOLD;
          ctx.font = "10px ui-monospace, Menlo, Consolas, monospace";
          const sub = f.locked ? "locked · titles hidden" : ((f.company ? f.company + " · " : "") + (f.publicCount || f.count) + " notes");
          ctx.fillText(sub, f.x, f.y + r + 26);
          ctx.textAlign = "left";
        }
      });

      requestAnimationFrame(frame);
    }

    function onMove(e) {
      const r = canvas.getBoundingClientRect();
      hover = hit(e.clientX - r.left, e.clientY - r.top);
      canvas.style.cursor = hover ? "pointer" : "default";
    }
    function onClick(e) {
      const r = canvas.getBoundingClientRect();
      const f = hit(e.clientX - r.left, e.clientY - r.top);
      if (f) openPanel(f);
    }

    const ro = (typeof ResizeObserver !== "undefined") ? new ResizeObserver(relayout) : null;
    if (ro) ro.observe(el);
    else window.addEventListener("resize", relayout);
    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("click", onClick);
    relayout();
    frame();

    return {
      destroy: function () {
        running = false;
        if (ro) ro.disconnect();
        else window.removeEventListener("resize", relayout);
        canvas.removeEventListener("mousemove", onMove);
        canvas.removeEventListener("click", onClick);
      }
    };
  }

  global.mountBrainsView = mountBrainsView;
  global.clusterVaultGraph = clusterRaw;
})(window);
