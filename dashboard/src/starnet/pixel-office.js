import { STARNET_ROOMS } from "./data.js";

const PX = 4;
const COLORS = {
  floor: "#12110e",
  floorAlt: "#0e0d0b",
  wall: "#c5a163",
  wallDim: "rgba(197,161,99,0.35)",
  label: "#f2ece0",
  agent: "#ffb020",
  agentIdle: "#58d3b7",
  desk: "#1a1814",
};

export function mountPixelOffice(canvas, { zoom = 1, onPick } = {}) {
  const ctx = canvas.getContext("2d");
  let scale = zoom;
  const rooms = STARNET_ROOMS;
  const cols = 4;
  const rows = 3;

  function resize() {
    const parent = canvas.parentElement;
    const w = parent.clientWidth;
    const h = Math.max(280, Math.min(520, parent.clientHeight || 420));
    canvas.width = w * devicePixelRatio;
    canvas.height = h * devicePixelRatio;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    draw();
  }

  function roomAt(px, py) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const tileW = (w / cols) * scale;
    const tileH = (h / rows) * scale;
    const ox = (w - tileW * cols) / 2;
    const oy = (h - tileH * rows) / 2;
    const gx = Math.floor((px - ox) / tileW);
    const gy = Math.floor((py - oy) / tileH);
    if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return null;
    return rooms.find((r) => gx >= r.x && gx < r.x + r.w && gy >= r.y && gy < r.y + r.h);
  }

  function draw() {
    const dpr = devicePixelRatio;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#050503";
    ctx.fillRect(0, 0, w, h);

    const tileW = w / cols;
    const tileH = h / rows;

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? COLORS.floor : COLORS.floorAlt;
        ctx.fillRect(x * tileW, y * tileH, tileW, tileH);
      }
    }

    for (const room of rooms) {
      const rx = room.x * tileW + 4;
      const ry = room.y * tileH + 4;
      const rw = room.w * tileW - 8;
      const rh = room.h * tileH - 8;
      ctx.strokeStyle = COLORS.wall;
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.fillStyle = COLORS.wallDim;
      ctx.fillRect(rx, ry, rw, 14);
      ctx.fillStyle = COLORS.label;
      ctx.font = `600 ${Math.max(9, PX * 2)}px "IBM Plex Mono", monospace`;
      ctx.fillText(room.name.toUpperCase(), rx + 6, ry + 11);

      drawRoomProps(ctx, room, rx, ry, rw, rh);
      room.agents.forEach((id, i) => {
        const ax = rx + 20 + i * 28;
        const ay = ry + rh - 28;
        ctx.fillStyle = COLORS.agent;
        ctx.fillRect(ax, ay, PX * 4, PX * 5);
        ctx.fillStyle = "#050503";
        ctx.fillRect(ax + PX, ay + PX, PX * 2, PX);
      });
    }

    if (rooms.find((r) => r.id === "ship")) {
      const ship = rooms.find((r) => r.id === "ship");
      const sx = ship.x * tileW + 12;
      const sy = ship.y * tileH + 22;
      ctx.font = `9px "IBM Plex Mono", monospace`;
      ctx.fillStyle = COLORS.label;
      ["#12", "#13", "#14", "#15"].forEach((pr, i) => {
        ctx.fillStyle = i === 0 ? COLORS.agent : COLORS.wallDim;
        ctx.fillRect(sx + i * 34, sy, 30, 14);
        ctx.fillStyle = "#050503";
        ctx.fillText(pr, sx + i * 34 + 4, sy + 10);
      });
      ctx.fillStyle = COLORS.wall;
      ctx.fillText("REVIEW → MAIN", sx, sy + 28);
    }
  }

  function drawRoomProps(ctx, room, rx, ry, rw, rh) {
    ctx.fillStyle = COLORS.desk;
    if (room.id === "command") {
      ctx.fillRect(rx + rw / 2 - 20, ry + rh / 2 - 8, 40, 16);
      ctx.fillStyle = COLORS.wallDim;
      ctx.fillRect(rx + 8, ry + 20, rw - 16, 24);
      ctx.font = '8px "IBM Plex Mono"';
      ctx.fillStyle = COLORS.label;
      ctx.fillText("TODO DOING REVIEW DONE", rx + 10, ry + 36);
      ctx.fillText("FACTORY BRAIN", rx + 10, ry + rh - 12);
    }
    if (room.id === "showtime") {
      for (let i = 0; i < 6; i += 1) {
        ctx.fillRect(rx + 10 + i * 14, ry + rh - 22, 10, 14);
      }
    }
  }

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const room = roomAt(e.clientX - rect.left, e.clientY - rect.top);
    if (room && onPick) {
      const agentId = room.agents[0];
      onPick({ type: "room", room, agentId });
    }
  });

  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement);
  resize();

  return {
    setZoom(z) {
      scale = z;
      draw();
    },
    redraw: draw,
    destroy() {
      ro.disconnect();
    },
  };
}