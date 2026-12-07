/* Studex Factory Command — page chrome. Load after data.js, vault-graph.js,
   brains-view.js and tools-panel.js. */
(function () {
  function asset(name) {
    const map = window.STUDEX_ASSETS || {};
    return map[name] || ("assets/" + name);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }
  const F = window.STUDEX_FACTORY;
  if (!F) { document.body.innerHTML = "<p>Missing STUDEX_FACTORY.</p>"; return; }

  const droidFile = id => "droid-" + id + ".png";

  const NAV = [
    ["command", "Command"],
    ["station", "Station"],
    ["companies", "Companies"],
    ["brains", "Brains"],
    ["agents", "Agents"],
    ["herdr", "Herdr"],
    ["approvals", "Approvals"],
    ["tools", "Tools"]
  ];

  function statusClass(s) {
    if (s === "blocked" || s === "hold") return "st st-blocked";
    if (s === "pending") return "st st-pending";
    if (s === "idle") return "st st-idle";
    return "st st-working";
  }

  function pips(brains, hold) {
    if (hold || !brains) return '<span class="hold-flag">no brains</span>';
    const keys = ["internal", "shared", "public"];
    return '<div class="brains-pips" title="Internal · Shared · Public">' +
      keys.map(k => '<i class="pip ' + (brains[k] === "ready" ? "on" : "pending") + '"></i>').join("") +
      "</div>";
  }

  function bay(c) {
    const hold = !!c.hold;
    const pending = !!c.pending;
    const cls = "bay" + (hold ? " bay--hold" : "") + (pending ? " bay--pending" : "");
    const vm = hold ? "—" : (c.vm ? esc(c.vm) + " · " + esc(c.region) : "VM pending");
    const hermes = hold || !c.hermes ? "—" : esc(c.hermes) + (c.omhLanes ? " · " + c.omhLanes + " omh lanes" : "");
    const herdr = hold ? "—" : (c.herdrPanes + " panes");
    const chk = c.checklist
      ? '<div class="check-next"><em>' + c.checklist.done + "/" + c.checklist.total + "</em> · next: " + esc(c.checklist.next) + "</div>" +
        '<div class="bar"><i style="width:' + Math.round(c.checklist.done / c.checklist.total * 100) + '%"></i></div>'
      : "";
    return `<article class="${cls}" data-id="${esc(c.id)}" ${hold ? "" : "data-open=1"}>
      <div class="bay-art">
        <img src="${asset(c.card)}" alt="${esc(c.name)} mech">
        <span class="tag">${hold ? esc(c.holdReason) : (pending ? esc(c.pending) : esc(c.status).toUpperCase())}</span>
      </div>
      <div class="bay-body">
        <div class="bay-name">${esc(c.name)}</div>
        <div class="bay-mech">${c.mech ? esc(c.mech) : (hold ? "ON HOLD — COUNSEL" : "")}</div>
        <div class="bay-blurb">${esc(c.blurb)}</div>
        <div class="bay-row"><span>VM</span><b>${vm}</b></div>
        <div class="bay-row"><span>Brains</span>${pips(c.brains, hold)}</div>
        <div class="bay-row"><span>Hermes</span><b>${hermes}</b></div>
        <div class="bay-row"><span>Herdr</span><b>${herdr}</b></div>
        ${chk}
      </div>
    </article>`;
  }

  function agents(list) {
    return list.map(a => {
      const src = asset(droidFile(a.droid || "os"));
      return `<div class="agent">
        <img src="${src}" alt="">
        <div><div class="nm">${esc(a.name)}</div><div class="role">${esc(a.role)}</div></div>
        <span class="${statusClass(a.status)}">${esc(a.status)}</span>
      </div>`;
    }).join("");
  }

  function herdrRows(filter) {
    return F.herdrPanes.filter(p => !filter || filter === "all" || p.status === filter).map(p =>
      `<tr data-st="${esc(p.status)}">
        <td>${esc(p.pane)}</td>
        <td>${esc(p.agent)}</td>
        <td>${esc(p.company)}</td>
        <td class="mono">${esc(p.command)}</td>
        <td>${esc(p.uptime)}</td>
        <td><span class="${statusClass(p.status)}">${esc(p.status)}</span></td>
      </tr>`
    ).join("");
  }

  function approvals() {
    return F.approvals.map(a =>
      `<div class="appr-card">
        <h4>${esc(a.gate)}</h4>
        <p>${esc(a.detail)}</p>
        <div class="who">${esc(a.status)} · needs ${esc(a.who)}'s yes</div>
      </div>`
    ).join("");
  }

  function stationDroids() {
    return (F.station || []).map(s =>
      `<div class="droid" style="left:${s.x}%;top:${s.y}%">
        <img src="${asset(droidFile(s.droid))}" alt="">
        <span>${esc(s.name)}</span>
      </div>`
    ).join("");
  }

  const working = F.roster.filter(a => a.status === "working").length;
  const blocked = F.herdrPanes.filter(p => p.status === "blocked").length;
  const house = F.companies.filter(c => c.house && !c.hold).length;

  const app = document.getElementById("app");
  app.innerHTML = `
    <aside class="nav">
      <div class="nav-seal"><img src="${asset("studex-seal.png")}" alt="Studex"></div>
      ${NAV.map((n, i) => `<button type="button" data-view="${n[0]}" class="${i === 0 ? "on" : ""}">${n[1]}</button>`).join("")}
      <div class="nav-foot">BIGGER<br>MARKETS<br>BRIGHTER<br>HUMANITY<i></i></div>
    </aside>
    <div class="shell">
      <header class="top">
        <div class="brand">STUDEX <span>FACTORY COMMAND</span></div>
        <span class="badge-demo">DEMO DATA</span>
        <div class="leash"><b>LEASH ON</b> · No sends, no spend, no production deploys without Tumelo's yes.</div>
      </header>
      <div class="main">
        <section class="view on" id="view-command">
          <div class="hero">
            <img src="${asset("hero-war-room.jpg")}" alt="Factory war room">
            <div class="hero-shade"></div>
            <div class="mission">
              <div class="mission-box">
                <div class="kicker">Factory floor · private preview</div>
                <h1>WHAT SHOULD WE BUILD?</h1>
                <p>House companies on the bays below. Partners stay greyed until counsel clears them. Agent counts and statuses are example data.</p>
                <div class="mission-actions">
                  <span class="btn">Plan mission</span>
                  <span class="chip">Women's breakfast · Sunday walk</span>
                  <span class="chip">Hermes + Herdr pilot</span>
                  <span class="chip">Rwanda lock-in pack</span>
                </div>
              </div>
            </div>
          </div>

          <div class="panel" id="sec-companies">
            <div class="panel-h">Company bays <span class="meta">every company is a machine · ${house} house · 3 on hold</span></div>
            <div class="bays">${F.companies.map(bay).join("")}</div>
          </div>

          <div class="split" id="sec-station">
            <div class="panel">
              <div class="panel-h">Agent station <span class="meta">little droids · war room / boardroom</span></div>
              <div class="office">
                <img class="floor" src="${asset("pixel-office.jpg")}" alt="Pixel office">
                ${stationDroids()}
              </div>
            </div>
            <div class="panel" id="sec-agents">
              <div class="panel-h">Active agents <span class="meta">${F.roster.length} listed · ${working} working · DEMO DATA</span></div>
              <div class="agent-list">${agents(F.roster)}</div>
            </div>
          </div>

          <div class="panel" id="sec-herdr">
            <div class="panel-h">
              <span>Herdr panes</span>
              <span class="filters" id="herdr-filters">
                <button type="button" class="on" data-f="all">All</button>
                <button type="button" data-f="working">Working</button>
                <button type="button" data-f="idle">Idle</button>
                <button type="button" data-f="blocked">Blocked</button>
              </span>
            </div>
            <div style="overflow:auto">
              <table class="herdr">
                <thead><tr><th>Pane</th><th>Agent</th><th>Company</th><th>Command</th><th>Uptime</th><th>Status</th></tr></thead>
                <tbody id="herdr-body">${herdrRows("all")}</tbody>
              </table>
            </div>
          </div>

          <div class="panel" id="sec-approvals">
            <div class="panel-h">Approvals &amp; leash <span class="meta">production, DNS, spend and keys need Tumelo's yes</span></div>
            <div class="appr">${approvals()}</div>
          </div>

          <div class="panel" id="sec-tools">
            <div class="panel-h">Tools &amp; memberships <span class="meta">names only · no keys · no live check</span></div>
            <div id="tools-root"></div>
          </div>

          <div class="panel">
            <div class="panel-h">Brains · real Obsidian vault <span class="meta">titles and links only · private notes locked · click a folder</span></div>
            <div class="brains-embed" id="brains-embed"></div>
          </div>

          <div class="panel">
            <div class="panel-h">Live logs <span class="meta">example stream</span></div>
            <div class="logs">${F.logs.map(l => `<div>[${esc(l.t)}] <b>${esc(l.agent)}</b> · ${esc(l.m)}</div>`).join("")}</div>
          </div>
        </section>

        <section class="view view-brains" id="view-brains">
          <div id="brains-root" class="brains-embed" style="border:0"></div>
        </section>
      </div>
      <footer class="status">
        <span>DEMO DATA</span>
        <span>AGENTS <b>${F.roster.length}</b></span>
        <span>WORKING <b>${working}</b></span>
        <span>HERDR BLOCKED <b>${blocked}</b></span>
        <span>VAULT NOTES <b>${(window.STUDEX_VAULT_GRAPH && window.STUDEX_VAULT_GRAPH.totals && window.STUDEX_VAULT_GRAPH.totals.namedNotes) ? window.STUDEX_VAULT_GRAPH.totals.namedNotes.toLocaleString() : "2,682"}</b> · PRIVATE <b>${(window.STUDEX_VAULT_GRAPH && window.STUDEX_VAULT_GRAPH.totals && window.STUDEX_VAULT_GRAPH.totals.private) ? window.STUDEX_VAULT_GRAPH.totals.private : "544"}</b> LOCKED</span>
        <span>STUDEX FACTORY COMMAND · BASE 0.1 · NOT PUBLISHED</span>
      </footer>
    </div>
    <aside class="drawer" id="drawer"></aside>
  `;

  if (window.mountToolsPanel) window.mountToolsPanel(document.getElementById("tools-root"));
  let embedCtl = window.mountBrainsView && window.mountBrainsView(document.getElementById("brains-embed"));
  let fullCtl = null;

  function showView(id) {
    const commandIds = { command: "view-command", station: "sec-station", companies: "sec-companies", agents: "sec-agents", herdr: "sec-herdr", approvals: "sec-approvals", tools: "sec-tools" };
    document.querySelectorAll(".nav button").forEach(b => b.classList.toggle("on", b.getAttribute("data-view") === id));
    if (id === "brains") {
      document.getElementById("view-command").classList.remove("on");
      document.getElementById("view-brains").classList.add("on");
      if (!fullCtl && window.mountBrainsView) {
        fullCtl = window.mountBrainsView(document.getElementById("brains-root"));
      }
    } else {
      document.getElementById("view-brains").classList.remove("on");
      document.getElementById("view-command").classList.add("on");
      const t = document.getElementById(commandIds[id] || "view-command");
      if (t && id !== "command") t.scrollIntoView({ behavior: "smooth", block: "start" });
      else window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  document.querySelectorAll(".nav button").forEach(b => {
    b.addEventListener("click", () => showView(b.getAttribute("data-view")));
  });

  document.getElementById("herdr-filters").addEventListener("click", ev => {
    const btn = ev.target.closest("button");
    if (!btn) return;
    document.querySelectorAll("#herdr-filters button").forEach(b => b.classList.toggle("on", b === btn));
    document.getElementById("herdr-body").innerHTML = herdrRows(btn.getAttribute("data-f"));
  });

  const drawer = document.getElementById("drawer");
  document.querySelectorAll(".bay[data-open]").forEach(el => {
    el.addEventListener("click", () => {
      const c = F.companies.find(x => x.id === el.getAttribute("data-id"));
      if (!c || c.hold) return;
      drawer.classList.add("open");
      const ticks = c.checklist
        ? `<p>Working file ${c.checklist.done}/${c.checklist.total}. Next open to-do: <b>${esc(c.checklist.next)}</b></p>`
        : "";
      drawer.innerHTML = `
        <button class="brains-close" type="button" id="drawer-close">close ✕</button>
        <h2>${esc(c.name)}</h2>
        <div class="bay-mech">${esc(c.mech || "")}${c.pending ? " · " + esc(c.pending) : ""}</div>
        <p>${esc(c.blurb)}</p>
        <p>VM: <b>${c.vm ? esc(c.vm) + " · " + esc(c.region) : "pending"}</b></p>
        <p>Hermes: <b>${esc(c.hermes || "—")}</b> · omh lanes: <b>${c.omhLanes}</b> · Herdr panes: <b>${c.herdrPanes}</b></p>
        <div style="margin:10px 0">${pips(c.brains, false)} <span class="meta">internal · shared · public</span></div>
        ${ticks}
        <h3 style="font-family:var(--font-d);letter-spacing:.1em;color:var(--gold);font-size:12px">AGENTS</h3>
        <div>${(c.agents || []).map(n => `<span class="chip" style="display:inline-block;margin:3px 4px 0 0">${esc(n)}</span>`).join("") || "—"}</div>
        <p class="brains-hint" style="margin-top:16px">DEMO DATA. Nothing here is a live check or an approval.</p>
      `;
      document.getElementById("drawer-close").onclick = () => drawer.classList.remove("open");
    });
  });
})();
