const RIG_COLORS = {
  tower: { stroke: "#c5a163", core: "#ffb020", fill: "#141411" },
  ring: { stroke: "#c5a163", core: "#7ec8e3", fill: "#10121a" },
  wing: { stroke: "#c5a163", core: "#58d3b7", fill: "#0c1210" },
  claw: { stroke: "#c5a163", core: "#ec8b7f", fill: "#140e0e" },
  beacon: { stroke: "#c5a163", core: "#d6ad74", fill: "#12100c" },
};

export class DroidRig {
  constructor(canvas, variant = "tower") {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.variant = variant;
    this.speaking = false;
    this.level = 0;
    this.t0 = performance.now();
    this.raf = 0;
    this._loop = this._loop.bind(this);
    this.resize();
    this.raf = requestAnimationFrame(this._loop);
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || 120;
    const h = this.canvas.clientHeight || 120;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
  }

  setSpeaking(on, level = 0.6) {
    this.speaking = on;
    this.level = level;
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this._ro.disconnect();
  }

  _loop(now) {
    this.raf = requestAnimationFrame(this._loop);
    const t = (now - this.t0) / 1000;
    const breathe = Math.sin(t * 1.8) * 0.04;
    const hover = Math.sin(t * 2.2) * 3;
    const pulse = 0.45 + Math.sin(t * (this.speaking ? 10 : 3)) * 0.35;
    const ring = this.speaking ? 0.35 + this.level * 0.65 + Math.sin(t * 14) * 0.15 : 0;

    const ctx = this.ctx;
    const { w, h } = this;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2 + hover);
    ctx.scale(1 + breathe, 1 + breathe);

    const pal = RIG_COLORS[this.variant] || RIG_COLORS.tower;

    if (ring > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.42 + ring * 12, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(197, 161, 99, ${0.25 + ring * 0.5})`;
      ctx.lineWidth = 2 + ring * 4;
      ctx.stroke();
    }

    ctx.fillStyle = pal.fill;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 2;

    if (this.variant === "tower") {
      ctx.beginPath();
      ctx.rect(-w * 0.22, -h * 0.32, w * 0.44, h * 0.64);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.core;
      ctx.globalAlpha = pulse;
      ctx.fillRect(-w * 0.1, -h * 0.08, w * 0.2, h * 0.12);
      ctx.globalAlpha = 1;
    } else if (this.variant === "ring") {
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.28, h * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -h * 0.02, w * 0.18 + pulse * 0.05, 0, Math.PI * 2);
      ctx.strokeStyle = pal.core;
      ctx.stroke();
    } else if (this.variant === "wing") {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.34);
      ctx.lineTo(-w * 0.32, h * 0.28);
      ctx.lineTo(w * 0.32, h * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.core;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(0, h * 0.05, w * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (this.variant === "claw") {
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * w * 0.08, -h * 0.2);
        ctx.lineTo(i * w * 0.22 + Math.sin(t * 3 + i) * 4, h * 0.3);
        ctx.lineWidth = 3;
        ctx.strokeStyle = pal.stroke;
        ctx.stroke();
      }
      ctx.fillStyle = pal.core;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(0, -h * 0.05, w * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.34);
      ctx.lineTo(w * 0.26, 0);
      ctx.lineTo(0, h * 0.34);
      ctx.lineTo(-w * 0.26, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.core;
      ctx.globalAlpha = pulse;
      ctx.fillRect(-w * 0.05, -h * 0.22, w * 0.1, h * 0.44);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}