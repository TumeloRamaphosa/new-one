/** Sample StarNet HQ data — public-safe, no live credentials. */

export const STARNET_TEAM = [
  { id: "cindy", status: "Working", task: "Droid Factory deploy lane", timer: "00:38:12", actions: 1 },
  { id: "phathu", status: "Working", task: "Voice desk sample loop", timer: "00:12:04", actions: 0 },
  { id: "hermes", status: "Idle", task: "Fleet board sync", timer: "00:00:00", actions: 1 },
  { id: "openclaw", status: "Working", task: "Call centre mock line", timer: "01:05:33", actions: 2 },
  { id: "sentinel", status: "Working", task: "PR bay review queue", timer: "00:22:41", actions: 1 },
  { id: "schpielberg", status: "Idle", task: "Showtime six-seat staging", timer: "00:00:00", actions: 0 },
  { id: "gamer", status: "Idle", task: "Arcade build slot", timer: "00:00:00", actions: 0 },
  { id: "robusca", status: "Working", task: "Priority stack for Tumi", timer: "00:15:09", actions: 1 },
];

export const STARNET_ROOMS = [
  {
    id: "command",
    name: "Command & Brain",
    x: 0,
    y: 0,
    w: 2,
    h: 1,
    agents: ["robusca"],
    props: ["bull-desk", "kanban", "brain-terminal"],
  },
  {
    id: "factory",
    name: "Droid Factory",
    x: 2,
    y: 0,
    w: 2,
    h: 1,
    agents: ["cindy"],
    props: ["build-tables"],
  },
  {
    id: "comms",
    name: "Comms & Call Centre",
    x: 0,
    y: 1,
    w: 2,
    h: 1,
    agents: ["openclaw", "phathu"],
    props: ["voice-desks"],
  },
  {
    id: "showtime",
    name: "Showtime Stage",
    x: 2,
    y: 1,
    w: 2,
    h: 1,
    agents: ["schpielberg"],
    props: ["six-seats"],
  },
  {
    id: "arcade",
    name: "Arcade & Gaming",
    x: 0,
    y: 2,
    w: 2,
    h: 1,
    agents: ["gamer"],
    props: ["arcade-cabs"],
  },
  {
    id: "ship",
    name: "Ship & PR Bay",
    x: 2,
    y: 2,
    w: 2,
    h: 1,
    agents: ["sentinel", "hermes"],
    props: ["pr-wall", "conveyor"],
  },
];

export const SAMPLE_ACTIVITY = [
  { t: "23:01", who: "Cindy", msg: "Marked sample-deploy-01 ACTIVE (demo)." },
  { t: "23:02", who: "Hermes", msg: "Fleet status JSON loaded — sample mode." },
  { t: "23:04", who: "Sentinel", msg: "PR #12 checks green on latest push." },
  { t: "23:06", who: "OpenClaw", msg: "Client hold queue — mock session A." },
  { t: "23:08", who: "Phathu", msg: "Voice bridge idle — Ollama optional." },
];

export const MISSION_CARDS = [
  {
    id: "m-pr12",
    title: "Unified hub consolidation",
    status: "ACTIVE",
    agents: 6,
    progress: 72,
    note: "Sample data — PR #12 on new-one",
  },
  {
    id: "m-starnet",
    title: "StarNet HQ pixel floor",
    status: "ACTIVE",
    agents: 4,
    progress: 55,
    note: "Multi-room office in dashboard",
  },
  {
    id: "m-showtime",
    title: "Mech Chat six-seat stage",
    status: "COMPLETED",
    agents: 3,
    progress: 100,
    note: "showtime/ build verified",
  },
  {
    id: "m-fleet",
    title: "Octopoda fleet panel",
    status: "PLANNING",
    agents: 2,
    progress: 28,
    note: "Operator-only live URLs",
  },
];

export const KPI_SAMPLE = {
  activeOps: 4,
  completed: 12,
  actionItems: 3,
  fleetOnline: 0,
  fleetLabel: "Sample",
};