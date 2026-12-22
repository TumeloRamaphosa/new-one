import { HOST_SEAT, DEFAULT_GUEST_SEATS, guestRoleOverrides } from "../config/seats.js";
import { createBullHost } from "./bull-host.js";
import { DroidRig } from "./droid-rig.js";

export class StageController {
  constructor(rootEl, { onSeatFocus } = {}) {
    this.rootEl = rootEl;
    this.gridEl = rootEl.querySelector("#seats-grid");
    this.lowerThirdEl = rootEl.querySelector("#lower-third");
    this.onSeatFocus = onSeatFocus;
    this.viewMode = "spotlight";
    this.activeSlot = 0;
    this.seats = [];
    this.rigs = [];
    this.bull = null;
    this.agentMeta = new Map();
    this.roleOverrides = guestRoleOverrides();
  }

  mount(agentList) {
    for (const a of agentList) {
      this.agentMeta.set(a.id, a);
    }
    const layout = [HOST_SEAT, ...DEFAULT_GUEST_SEATS.map((g) => ({ ...g, ...this.metaFor(g.agentId) }))];
    this.gridEl.innerHTML = "";
    this.seats = layout.map((seat) => this._renderSeat(seat));
    this._initRigs();
    this.setViewMode("spotlight");
    this.setActiveSlot(0, { status: "STANDBY" });
  }

  metaFor(agentId) {
    const a = this.agentMeta.get(agentId);
    if (!a) return { unit: agentId?.toUpperCase() ?? "UNIT", role: "AGENT", status: "READY" };
    const role = this.roleOverrides[agentId] || (a.title || "AGENT").toUpperCase();
    return { unit: a.name.toUpperCase(), role, status: "READY" };
  }

  swapGuestSeat(slotIndex, agentId) {
    if (slotIndex < 1 || slotIndex > 5) return;
    const seatEl = this.gridEl.querySelector(`[data-slot="${slotIndex}"]`);
    if (!seatEl) return;
    const rig = this.rigs[slotIndex];
    rig?.destroy?.();
    const guestDef = DEFAULT_GUEST_SEATS.find((s) => s.slot === slotIndex) || DEFAULT_GUEST_SEATS[slotIndex - 1];
    const next = {
      ...guestDef,
      agentId,
      key: agentId,
      ...this.metaFor(agentId),
    };
    this.seats[slotIndex] = next;
    seatEl.dataset.agentId = agentId;
    seatEl.querySelector(".seat-unit").textContent = next.unit;
    seatEl.querySelector(".seat-role").textContent = next.role;
    const canvas = seatEl.querySelector("canvas.droid-canvas");
    this.rigs[slotIndex] = new DroidRig(canvas, this._rigForAgent(agentId, guestDef.rig));
    if (this.activeSlot === slotIndex) this._updateLowerThird(next, "ON AIR");
  }

  _rigForAgent(agentId, fallback) {
    const map = {
      phathu: "ring",
      hermes: "wing",
      openclaw: "claw",
      sentinel: "beacon",
      cindy: "tower",
      schpielberg: "wing",
      gamer: "beacon",
      robusca: "tower",
    };
    return map[agentId] || fallback;
  }

  _renderSeat(seat) {
    const el = document.createElement("article");
    el.className = `seat${seat.slot === 0 ? " seat-host" : ""}`;
    el.dataset.slot = String(seat.slot);
    el.dataset.agentId = seat.agentId ?? "host";
    el.dataset.key = seat.key;
    if (seat.slot === 0) {
      el.innerHTML = `
        <div class="seat-canvas-wrap seat-canvas-wrap--bull">
          <canvas class="bull-canvas" aria-hidden="true"></canvas>
        </div>
        <p class="seat-strap strap"><span class="seat-unit">${seat.unit}</span> · <span class="seat-role">${seat.role}</span></p>`;
    } else {
      el.innerHTML = `
        <div class="seat-canvas-wrap">
          <canvas class="droid-canvas" aria-label="${seat.unit} mech unit"></canvas>
        </div>
        <p class="seat-strap strap"><span class="seat-unit">${seat.unit}</span> · <span class="seat-role">${seat.role}</span></p>`;
    }
    el.addEventListener("click", () => this.setActiveSlot(seat.slot, { status: "SELECTED" }));
    this.gridEl.appendChild(el);
    return { ...seat, el };
  }

  _initRigs() {
    this.rigs = [];
    for (const seat of this.seats) {
      if (seat.slot === 0) {
        const canvas = seat.el.querySelector(".bull-canvas");
        const tex = `${import.meta.env.BASE_URL}media/bull-hero.jpg`;
        this.bull = createBullHost(canvas, tex);
        this.rigs[0] = this.bull;
      } else {
        const canvas = seat.el.querySelector(".droid-canvas");
        this.rigs[seat.slot] = new DroidRig(canvas, this._rigForAgent(seat.agentId, seat.rig));
      }
    }
  }

  setViewMode(mode) {
    this.viewMode = mode;
    this.rootEl.classList.toggle("stage--grid", mode === "grid");
    this.rootEl.classList.toggle("stage--spotlight", mode === "spotlight");
  }

  setActiveSlot(slot, { status = "ON AIR" } = {}) {
    this.activeSlot = slot;
    for (const seat of this.seats) {
      const on = seat.slot === slot;
      seat.el.classList.toggle("active", on);
      seat.el.classList.toggle("dim", !on && this.viewMode === "spotlight");
      const rig = this.rigs[seat.slot];
      if (rig?.setSpeaking) rig.setSpeaking(on, on ? 0.7 : 0);
    }
    const current = this.seats[slot];
    this._updateLowerThird(current, status);
    this.onSeatFocus?.(current);
  }

  setSpeakingForSpeaker(speakerKey) {
    const seat = this.seats.find(
      (s) => s.key === speakerKey || s.agentId === speakerKey || (speakerKey === "host" && s.slot === 0),
    );
    if (seat) this.setActiveSlot(seat.slot, { status: "ON AIR" });
  }

  pulseSpeaking(slot, level = 0.5) {
    const rig = this.rigs[slot];
    rig?.setSpeaking?.(true, level);
  }

  _updateLowerThird(seat, status) {
    if (!this.lowerThirdEl || !seat) return;
    const unit = seat.unit || "UNIT";
    const role = seat.role || "ROLE";
    this.lowerThirdEl.textContent = `${unit} // ${role} // ${status}`;
  }

  agentIdForActive() {
    const s = this.seats[this.activeSlot];
    if (!s || s.slot === 0) return "cindy";
    return s.agentId;
  }
}