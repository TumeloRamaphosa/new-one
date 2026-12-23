/* Studex Factory Command — roster, companies, approvals, palette.
   Classic script (no ES module). Sets window.STUDEX_FACTORY.
   All statuses, counts, uptimes and checklist ticks are DEMO DATA. */
(function (global) {
  const palette = {
    bg: "#0c0b09",
    charcoal: "#14110c",
    charcoal2: "#1d1913",
    charcoal3: "#2a2520",
    gold: "#C9A84C",
    goldDim: "#8a6f2e",
    cream: "#E8DDBA",
    red: "#E85D5D",
    ink: "#E8DDBA",
    muted: "#8a8270",
    line: "rgba(201,168,76,.22)"
  };

  const roster = [
    { id: "robusca", name: "Robusca - Chief Of Staff", role: "Coordinator, partner file", group: "command", droid: "robusca", company: "hq", status: "working" },
    { id: "llm", name: "LLM ENGINEER", role: "Models / Model House · Hermes + Herdr pilot owner", group: "command", droid: "llm", company: "hq", status: "working" },
    { id: "gamer", name: "Gamer", role: "Arcade, VMs, front end", group: "command", droid: "gamer", company: "arcade", status: "working" },
    { id: "dealeo", name: "Dealeo the dealmaker", role: "Offers, routing", group: "command", droid: "dealeo", company: "gm", status: "working" },
    { id: "nozi", name: "Nozi-Corp-Coffee", role: "RoboNoir blends, calendar", group: "command", droid: "nozi", company: "coffee", status: "working" },
    { id: "sentinel", name: "Sentinel", role: "Repos, deploys, Drive, secure access", group: "command", droid: "sentinel", company: "hq", status: "working" },
    { id: "adam", name: "Adam Smasher", role: "OS orchestrator", group: "command", droid: "adam", company: "hq", status: "idle" },
    { id: "os", name: "Operating System", role: "Agent OS", group: "command", droid: "os", company: "hq", status: "working" },
    { id: "dceng", name: "DC Engineer", role: "Data centre / compute", group: "ops", droid: "dceng", company: "dc", status: "working" },
    { id: "content", name: "Content Chief", role: "Social", group: "ops", droid: "content", company: "bot", status: "idle" },
    { id: "partner-desk", name: "Partner desk", role: "Partner desk (on hold)", group: "ops", droid: "os", company: null, status: "idle" },
    { id: "coffee-scanner", name: "Coffee Scanner", role: "Coffee desk", group: "coffee", droid: "nozi", company: "coffee", status: "working" },
    { id: "coffee-logger", name: "Coffee Logger", role: "Coffee desk", group: "coffee", droid: "nozi", company: "coffee", status: "idle" },
    { id: "coffee-executor", name: "Coffee Executor", role: "Coffee desk", group: "coffee", droid: "nozi", company: "coffee", status: "working" },
    { id: "coffee-equity", name: "Coffee Equity", role: "Coffee desk", group: "coffee", droid: "nozi", company: "coffee", status: "idle" },
    { id: "studbot", name: "Stud-Bot Product", role: "Stud-Bot product", group: "ops", droid: "studbot", company: "bot", status: "working" },
    { id: "cao", name: "Cloud Agent Orchestrator", role: "Cloud agents", group: "ops", droid: "sentinel", company: "dc", status: "idle" },
    { id: "forge", name: "Forge - gstack Engineering Reviewer", role: "Engineering review", group: "ops", droid: "forge", company: "hq", status: "working" },
    { id: "clieny", name: "Clieny Relationship Chief", role: "Relationships", group: "ops", droid: "dealeo", company: "gm", status: "idle" },
    { id: "worldcup", name: "World-Cup!", role: "Events", group: "ops", droid: "gamer", company: "arcade", status: "idle" },
    { id: "meaty", name: "Meaty / AutoMEat", role: "Studex Meat", group: "ops", droid: "meaty", company: "meat", status: "working" },
    { id: "hermes", name: "Hermes", role: "Runtime agent", group: "runtime", droid: "hermes", company: "hq", status: "working" },
    { id: "herdr", name: "Herdr", role: "Runtime agent", group: "runtime", droid: "herdr", company: "hq", status: "working" },
    { id: "omh", name: "oh-my-hermes lanes", role: "Runtime lanes", group: "runtime", droid: "hermes", company: "hq", status: "idle" },
    { id: "openclaw", name: "OpenClaw", role: "Runtime agent", group: "runtime", droid: "openclaw", company: "hq", status: "working" }
  ];

  const companies = [
    {
      id: "hq", name: "Studex HQ", mech: "ROBUSCA REX", code: "hq",
      vm: "stx-cli-hq", region: "africa-south1", status: "working",
      house: true, card: "mech-hq.jpg", progress: 68,
      brains: { internal: "ready", shared: "ready", public: "ready" },
      hermes: "Hermes · HQ", omhLanes: 4, herdrPanes: 6,
      checklist: { done: 5, total: 8, next: "Drop brains view into the command bay" },
      blurb: "Holding company · orchestration",
      agents: ["Robusca - Chief Of Staff", "Sentinel", "LLM ENGINEER", "Adam Smasher", "Operating System", "Forge - gstack Engineering Reviewer"]
    },
    {
      id: "gm", name: "Studex Global Markets", mech: "BULL RUN 01", code: "gm",
      vm: "stx-cli-gm", region: "africa-south1", status: "working",
      house: true, card: "mech-gm.jpg", progress: 54,
      brains: { internal: "ready", shared: "ready", public: "ready" },
      hermes: "Hermes · Global Markets", omhLanes: 3, herdrPanes: 4,
      checklist: { done: 3, total: 6, next: "Refresh the offer pack for the week" },
      blurb: "Trade, deals, cross-border",
      agents: ["Dealeo the dealmaker", "Clieny Relationship Chief", "Hermes"]
    },
    {
      id: "meat", name: "Studex Meat", mech: "CLEAVER 03", code: "meat",
      vm: "stx-cli-meat", region: "africa-south1", status: "working",
      house: true, card: "mech-meat.jpg", progress: 61,
      brains: { internal: "ready", shared: "ready", public: "ready" },
      hermes: "Hermes · Meat", omhLanes: 3, herdrPanes: 5,
      checklist: { done: 4, total: 7, next: "Sunday smash-burger brief for Kroonendal" },
      blurb: "Wagyu, boxes, egg smash burgers",
      agents: ["Meaty / AutoMEat", "Robusca - Chief Of Staff", "Content Chief"]
    },
    {
      id: "coffee", name: "RoboNoir Coffee", mech: "NOIR 04", code: "noir",
      vm: "stx-cli-noir", region: "africa-south1", status: "working",
      house: true, card: "mech-coffee.jpg", progress: 47,
      brains: { internal: "ready", shared: "ready", public: "ready" },
      hermes: "Hermes · RoboNoir", omhLanes: 2, herdrPanes: 4,
      checklist: { done: 2, total: 5, next: "Three-company blend stock list" },
      blurb: "Blends, office drops, calendar",
      agents: ["Nozi-Corp-Coffee", "Coffee Scanner", "Coffee Logger", "Coffee Executor", "Coffee Equity"]
    },
    {
      id: "arcade", name: "Studex Arcade", mech: "GLITCH 05", code: "arcade",
      vm: "stx-cli-arcade", region: "africa-south1", status: "working",
      house: true, card: "mech-arcade.jpg", progress: 42,
      brains: { internal: "ready", shared: "ready", public: "ready" },
      hermes: "Hermes · Arcade", omhLanes: 2, herdrPanes: 3,
      checklist: { done: 2, total: 6, next: "Skin pass on the factory command base" },
      blurb: "Leagues, learning sessions, play",
      agents: ["Gamer", "World-Cup!"]
    },
    {
      id: "dc", name: "Data Centre", mech: "BASTION 02", code: "dc",
      vm: "stx-cli-dc", region: "africa-south1", status: "working",
      house: true, card: "mech-dc.jpg", progress: 51,
      brains: { internal: "ready", shared: "ready", public: "ready" },
      hermes: "Hermes · Data Centre", omhLanes: 2, herdrPanes: 3,
      checklist: { done: 3, total: 5, next: "Pilot VM slot for Hermes + Herdr" },
      blurb: "Compute, Model House path",
      agents: ["DC Engineer", "Cloud Agent Orchestrator", "LLM ENGINEER"]
    },
    {
      id: "bot", name: "Stud-Bot", mech: "STUD-BOT", code: "bot",
      vm: "stx-cli-bot", region: "africa-south1", status: "idle",
      house: true, card: "mech-bot.jpg", progress: 36,
      brains: { internal: "ready", shared: "ready", public: "ready" },
      hermes: "Hermes · Stud-Bot", omhLanes: 2, herdrPanes: 2,
      checklist: { done: 2, total: 6, next: "Private preview of the command centre" },
      blurb: "Agent OS, product, loyalty",
      agents: ["Stud-Bot Product", "Hermes", "Operating System"]
    },
    {
      id: "kron", name: "Kroonendal 1713", mech: "KRONE 07", code: "kron",
      vm: null, region: "africa-south1", status: "pending",
      house: true, card: "mech-kron.jpg", progress: 18, pending: "consent pending",
      brains: { internal: "pending", shared: "pending", public: "pending" },
      hermes: null, omhLanes: 0, herdrPanes: 0,
      checklist: { done: 0, total: 3, next: "Wait on logo and naming consent" },
      blurb: "Venue, breakfast, walks · 140 Hout Bay Main Rd",
      agents: []
    },
    {
      id: "p1", name: "Partner slot 1", mech: null, code: "p1",
      vm: null, region: null, status: "hold", hold: true, holdReason: "on hold – counsel",
      house: false, card: "mech-art.jpg", progress: 0,
      brains: null, hermes: null, omhLanes: 0, herdrPanes: 0,
      checklist: null, blurb: "Partner slot only", agents: []
    },
    {
      id: "p2", name: "Partner slot 2", mech: null, code: "p2",
      vm: null, region: null, status: "hold", hold: true, holdReason: "on hold – counsel",
      house: false, card: "mech-abz.jpg", progress: 0,
      brains: null, hermes: null, omhLanes: 0, herdrPanes: 0,
      checklist: null, blurb: "Partner slot only", agents: []
    },
    {
      id: "p3", name: "Partner slot 3", mech: null, code: "p3",
      vm: null, region: null, status: "hold", hold: true, holdReason: "on hold – counsel",
      house: false, card: "mech-uv.jpg", progress: 0,
      brains: null, hermes: null, omhLanes: 0, herdrPanes: 0,
      checklist: null, blurb: "Partner slot only", agents: []
    }
  ];

  const herdrPanes = [
    { pane: "p01", agent: "Robusca - Chief Of Staff", company: "Studex HQ", command: "herdr run —lane partner-file", uptime: "2h14m", status: "working" },
    { pane: "p02", agent: "LLM ENGINEER", company: "Studex HQ", command: "herdr run —lane model-house", uptime: "3h02m", status: "working" },
    { pane: "p03", agent: "Sentinel", company: "Studex HQ", command: "herdr run —lane factory-command", uptime: "1h41m", status: "working" },
    { pane: "p04", agent: "Gamer", company: "Studex Arcade", command: "herdr run —lane factory-skin", uptime: "0h22m", status: "idle" },
    { pane: "p05", agent: "Dealeo the dealmaker", company: "Studex Global Markets", command: "herdr run —lane offer-pack", uptime: "4h11m", status: "working" },
    { pane: "p06", agent: "Nozi-Corp-Coffee", company: "RoboNoir Coffee", command: "herdr run —lane blends-cal", uptime: "1h08m", status: "working" },
    { pane: "p07", agent: "Meaty / AutoMEat", company: "Studex Meat", command: "herdr run —lane sunday-brief", uptime: "0h55m", status: "working" },
    { pane: "p08", agent: "Hermes", company: "Studex HQ", command: "hermes lane —omh hq-1", uptime: "5h20m", status: "working" },
    { pane: "p09", agent: "oh-my-hermes lanes", company: "Studex Meat", command: "omh lane —meat-2", uptime: "0h40m", status: "idle" },
    { pane: "p10", agent: "Herdr", company: "Studex HQ", command: "herdr watch —checklist", uptime: "5h20m", status: "working" },
    { pane: "p11", agent: "OpenClaw", company: "Stud-Bot", command: "openclaw run —preview", uptime: "0h18m", status: "idle" },
    { pane: "p12", agent: "DC Engineer", company: "Data Centre", command: "herdr run —lane pilot-vm", uptime: "2h33m", status: "working" },
    { pane: "p13", agent: "Forge - gstack Engineering Reviewer", company: "Studex HQ", command: "herdr run —lane review", uptime: "0h47m", status: "working" },
    { pane: "p14", agent: "Coffee Executor", company: "RoboNoir Coffee", command: "herdr run —lane office-drop", uptime: "0h12m", status: "blocked" },
    { pane: "p15", agent: "Stud-Bot Product", company: "Stud-Bot", command: "herdr run —lane landing", uptime: "1h16m", status: "idle" },
    { pane: "p16", agent: "Cloud Agent Orchestrator", company: "Data Centre", command: "herdr run —lane cloud-agents", uptime: "0h05m", status: "idle" }
  ];

  const approvals = [
    { id: "prod", gate: "Production deploy", detail: "No production deploys without Tumelo's yes.", status: "waiting", who: "Tumelo" },
    { id: "dns", gate: "DNS change", detail: "No DNS or domain cuts without Tumelo's yes.", status: "waiting", who: "Tumelo" },
    { id: "spend", gate: "Spend", detail: "No spend, no paid ads, no subscriptions without Tumelo's yes.", status: "waiting", who: "Tumelo" },
    { id: "keys", gate: "Keys / credentials", detail: "No new keys, tokens or secrets without Tumelo's yes.", status: "waiting", who: "Tumelo" },
    { id: "preview", gate: "Factory Command private preview", detail: "Base page ready for Gamer's skin. Publish stays off until you say so.", status: "review", who: "Tumelo" }
  ];

  const logs = [
    { t: "07:02", agent: "sentinel", m: "Fenced Obsidian vault graph loaded (titles and links only)." },
    { t: "07:01", agent: "llm", m: "Model list received — names only, no keys." },
    { t: "07:00", agent: "robusca", m: "Counsel fence on: KYC, compliance, client and keys stay locked." },
    { t: "06:58", agent: "gamer", m: "Factory skin waiting on this base." },
    { t: "06:54", agent: "system", m: "DEMO DATA — agent statuses and counts are examples." }
  ];

  global.STUDEX_FACTORY = {
    demo: true,
    title: "Studex Factory Command",
    version: "base-0.1",
    palette,
    leash: "LEASH ON · No sends, no spend, no production deploys without Tumelo's yes. Every action is logged for review.",
    roster,
    companies,
    herdrPanes,
    approvals,
    logs,
    station: [
      { droid: "robusca", name: "Robusca", x: 68, y: 38, room: "boardroom" },
      { droid: "dealeo", name: "Dealeo", x: 82, y: 42, room: "boardroom" },
      { droid: "nozi", name: "Nozi", x: 75, y: 58, room: "boardroom" },
      { droid: "llm", name: "LLM ENGINEER", x: 22, y: 22, room: "warroom" },
      { droid: "sentinel", name: "Sentinel", x: 40, y: 22, room: "warroom" },
      { droid: "openclaw", name: "OpenClaw", x: 20, y: 62, room: "warroom" },
      { droid: "hermes", name: "Hermes", x: 38, y: 62, room: "warroom" },
      { droid: "gamer", name: "Gamer", x: 48, y: 42, room: "hall" },
      { droid: "forge", name: "Forge", x: 12, y: 48, room: "warroom" },
      { droid: "meaty", name: "Meaty", x: 32, y: 78, room: "warroom" },
      { droid: "herdr", name: "Herdr", x: 58, y: 28, room: "hall" },
      { droid: "adam", name: "Adam Smasher", x: 8, y: 28, room: "warroom" }
    ]
  };
})(window);
