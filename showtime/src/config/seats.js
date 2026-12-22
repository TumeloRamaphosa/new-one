/** Default six-seat Droid Hub layout (guest slots swappable via roster). */
export const HOST_SEAT = {
  slot: 0,
  key: "host",
  agentId: null,
  unit: "STUDEX",
  role: "HOST MECH",
  rig: "bull",
  status: "STANDBY",
};

export const DEFAULT_GUEST_SEATS = [
  { slot: 1, key: "cindy", agentId: "cindy", rig: "tower" },
  { slot: 2, key: "phathu", agentId: "phathu", rig: "ring" },
  { slot: 3, key: "hermes", agentId: "hermes", rig: "wing" },
  { slot: 4, key: "openclaw", agentId: "openclaw", rig: "claw" },
  { slot: 5, key: "sentinel", agentId: "sentinel", rig: "beacon" },
];

export function guestRoleOverrides() {
  return {
    cindy: "HEAD OF DEPLOYMENTS",
    phathu: "OLLAMA VOICE AGENT",
    hermes: "FLEET COORDINATOR",
    openclaw: "VOICE FRONT DESK",
    sentinel: "INFRA & SHIPPING",
  };
}