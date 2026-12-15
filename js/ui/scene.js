// The street at night. Each host is a window; traffic is points of light on
// the street cable and the building's riser. The sensor sits where the riser
// meets the street, drawn as a desk bell. Everything is drawn in code.

import { HOSTS, hostById, hostByIp } from '../engine/world.js';
import { isHome } from '../engine/net.js';

const NIGHT = {
  skyTop: '#0a0f22', skyBot: '#1b2347', star: '#c9cfe8', far: '#141a36', farWin: '#3a3550',
  body: '#1e2544', ledge: '#2a3258', frame: '#0c1124', street: '#10142a', curb: '#1c2140',
  cable: '#3b4370', lampOn: '#f2a33a', pole: '#2a2f4f', door: '#2b2a3c', lobby: '#f2a33a',
  sun: null,
};
const DAWN = {
  skyTop: '#f09a86', skyBot: '#f9e3a8', star: null, far: '#c98d8a', farWin: '#e9b9a0',
  body: '#8c6f7d', ledge: '#a08392', frame: '#5c4654', street: '#b88f88', curb: '#a27c7c',
  cable: '#6f5a6a', lampOn: null, pole: '#6b5262', door: '#6d5361', lobby: '#f6d58e',
  sun: '#fff0c4',
};

const LIGHT_UNTIL = { worker: 0.66, cat: 0.42, lamp: 0.18, blinds: 0.12, plant: 0.25, lobby: 1.0, lab: 1.0, it: 1.0 };

function lerp(a, b, k) {
  return a + (b - a) * k;
}
function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(c1, c2, k) {
  const a = hex(c1);
  const b = hex(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
}

export class Scene {
  constructor(canvas, { reduced = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reduced = reduced;
    this.dawn = 0;
    this.dawnFrom = 0;
    this.dawnTo = 0;
    this.dawnStart = 0;
    this.dawnDur = 1;
    this.progress = 0; // night clock 0..1
    this.travellers = [];
    this.night = null;
    this.hosts = new Map(HOSTS.map((h) => [h.id, { compromised: false, contained: false, highlight: 0, darkAt: null }]));
    this.bellRing = 0;
    this.bellT = 0;
    this.frameTimes = [];
    this.layers = null;
    this.running = false;
    this.last = 0;
    this.seed = 1;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const W = Math.max(200, Math.floor(rect.width));
    const H = Math.max(160, Math.floor(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (W === this.W && H === this.H && dpr === this.dpr) return;
    this.W = W;
    this.H = H;
    this.dpr = dpr;
    this.canvas.width = Math.floor(W * dpr);
    this.canvas.height = Math.floor(H * dpr);
    this.canvas.style.width = `${W}px`;
    this.canvas.style.height = `${H}px`;
    this.layout();
    this.layers = { night: this.renderStatic(NIGHT), dawn: this.renderStatic(DAWN) };
    // Rebuild paths for travellers in flight.
    for (const tr of this.travellers) tr.path = this.pathFor(tr.e);
    if (!this.running) this.draw(performance.now());
  }

  layout() {
    const { W, H } = this;
    const groundY = H * 0.9;
    const narrow = W < 520;
    const bw = Math.max(150, Math.min(W * (narrow ? 0.62 : 0.44), (groundY - H * 0.08) * 0.74, 380));
    const bh = bw * 1.3;
    const cx = W * (narrow ? 0.6 : 0.6);
    const bx = cx - bw / 2;
    const by = groundY - bh;
    const roof = bh * 0.06;
    const ground = bh * 0.18;
    const fh = (bh - roof - ground) / 4;
    const cw = bw / 4;
    this.L = { groundY, bw, bh, bx, by, roof, ground, fh, cw, narrow };
    const jx = bx + bw / 2;
    const jy = groundY - ground * 0.42;
    this.J = { x: jx, y: jy };
    this.P = { x: Math.max(18, W * 0.07), y: groundY - bh * 0.62 };
    this.E = { x: bx, y: groundY - ground * 0.7 };
    this.windows = new Map();
    for (const host of HOSTS) {
      const x0 = bx + host.col * cw;
      const y0 = by + roof + host.floor * fh;
      const ww = cw * 0.66;
      const wh = fh * 0.64;
      const wx = x0 + (cw - ww) / 2 + (host.col < 2 ? -cw * 0.04 : cw * 0.04);
      const wy = y0 + fh * 0.14;
      this.windows.set(host.id, { x: wx, y: wy, w: ww, h: wh, sill: wy + wh + fh * 0.1 });
    }
  }

  renderStatic(P) {
    const { W, H, dpr, L } = this;
    const c = document.createElement('canvas');
    c.width = Math.floor(W * dpr);
    c.height = Math.floor(H * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    // Sky
    const sky = g.createLinearGradient(0, 0, 0, L.groundY);
    sky.addColorStop(0, P.skyTop);
    sky.addColorStop(1, P.skyBot);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    if (P.star) {
      g.fillStyle = P.star;
      for (let i = 0; i < 70; i++) {
        const x = rnd() * W;
        const y = rnd() * L.groundY * 0.55;
        g.globalAlpha = 0.25 + rnd() * 0.6;
        g.fillRect(x, y, rnd() < 0.15 ? 2 : 1, 1);
      }
      g.globalAlpha = 1;
      // Crescent moon
      g.fillStyle = '#e9dfc4';
      g.beginPath();
      g.arc(W * 0.16, H * 0.14, 11, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = P.skyTop;
      g.beginPath();
      g.arc(W * 0.16 + 5, H * 0.14 - 3, 10, 0, Math.PI * 2);
      g.fill();
    }
    if (P.sun) {
      const sx = W * 0.86;
      const sy = L.groundY - L.bh * 0.35;
      const glow = g.createRadialGradient(sx, sy, 4, sx, sy, W * 0.4);
      glow.addColorStop(0, 'rgba(255,240,196,0.9)');
      glow.addColorStop(1, 'rgba(255,240,196,0)');
      g.fillStyle = glow;
      g.fillRect(0, 0, W, H);
      g.fillStyle = P.sun;
      g.beginPath();
      g.arc(sx, sy, Math.max(14, L.bw * 0.09), 0, Math.PI * 2);
      g.fill();
    }
    // Far skyline
    s = 11;
    g.fillStyle = P.far;
    let x = -10;
    const blocks = [];
    while (x < W) {
      const w = 30 + rnd() * 60;
      const h = L.bh * (0.25 + rnd() * 0.45);
      blocks.push([x, w, h]);
      g.fillRect(x, L.groundY - h, w, h);
      x += w + 4 + rnd() * 10;
    }
    g.fillStyle = P.farWin;
    for (const [bx, w, h] of blocks) {
      for (let yy = L.groundY - h + 8; yy < L.groundY - 10; yy += 11) {
        for (let xx = bx + 5; xx < bx + w - 6; xx += 9) if (rnd() < 0.13) g.fillRect(xx, yy, 3, 4);
      }
    }
    // Street
    g.fillStyle = P.curb;
    g.fillRect(0, L.groundY, W, 4);
    g.fillStyle = P.street;
    g.fillRect(0, L.groundY + 4, W, H - L.groundY);
    // Building body
    g.fillStyle = P.body;
    g.fillRect(L.bx, L.by, L.bw, L.bh);
    g.fillStyle = P.ledge;
    g.fillRect(L.bx - 6, L.by - 5, L.bw + 12, 8);
    for (let f = 1; f <= 4; f++) g.fillRect(L.bx - 3, L.by + L.roof + f * L.fh - 3, L.bw + 6, 4);
    // Window frames (the holes; interiors are drawn live)
    g.fillStyle = P.frame;
    for (const w of this.windows.values()) g.fillRect(w.x - 3, w.y - 3, w.w + 6, w.h + 6);
    // Door and lobby glass
    const dw = L.bw * 0.22;
    const dx = L.bx + (L.bw - dw) / 2;
    const dy = L.groundY - L.ground * 0.86;
    g.fillStyle = P.door;
    g.fillRect(dx, dy, dw, L.ground * 0.86);
    const lob = g.createLinearGradient(0, dy, 0, L.groundY);
    lob.addColorStop(0, P.lobby);
    lob.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.18;
    g.fillStyle = lob;
    g.fillRect(dx + 3, dy + 3, dw - 6, L.ground * 0.86 - 3);
    g.globalAlpha = 1;
    // Riser (the building's network cable) and floor runs
    g.strokeStyle = P.cable;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(this.J.x, this.J.y);
    g.lineTo(this.J.x, L.by + L.roof + 4);
    for (const host of HOSTS) {
      const w = this.windows.get(host.id);
      g.moveTo(this.J.x, w.sill);
      g.lineTo(w.x + w.w / 2, w.sill);
    }
    g.stroke();
    // Street cable from the pole into the building
    g.beginPath();
    g.moveTo(this.P.x, this.P.y);
    g.quadraticCurveTo((this.P.x + this.E.x) / 2, this.E.y + 26, this.E.x, this.E.y);
    g.lineTo(this.J.x, this.J.y);
    g.stroke();
    // Utility pole
    g.fillStyle = P.pole;
    g.fillRect(this.P.x - 3, this.P.y - 8, 6, L.groundY - this.P.y + 8);
    g.fillRect(this.P.x - 14, this.P.y - 4, 28, 4);
    // Street lamps
    for (const lx of [W * 0.28, Math.min(W - 18, L.bx + L.bw + 30)]) {
      g.fillStyle = P.pole;
      g.fillRect(lx - 2, L.groundY - L.bh * 0.5, 4, L.bh * 0.5);
      g.fillRect(lx - 2, L.groundY - L.bh * 0.5, 16, 3);
      if (P.lampOn) {
        const gx = lx + 12;
        const gy = L.groundY - L.bh * 0.5 + 4;
        const cone = g.createRadialGradient(gx, gy, 2, gx, gy + 40, L.bh * 0.55);
        cone.addColorStop(0, 'rgba(242,163,58,0.45)');
        cone.addColorStop(1, 'rgba(242,163,58,0)');
        g.fillStyle = cone;
        g.beginPath();
        g.moveTo(gx, gy);
        g.lineTo(gx - L.bh * 0.25, L.groundY + 6);
        g.lineTo(gx + L.bh * 0.25, L.groundY + 6);
        g.closePath();
        g.fill();
        g.fillStyle = P.lampOn;
        g.fillRect(gx - 4, gy - 1, 8, 3);
      }
    }
    return c;
  }

  /** Polyline from the event's source to its destination, through the sensor J. */
  pathFor(e) {
    const pts = [];
    const toHost = (ip, reverse) => {
      const host = hostByIp(ip);
      const w = host && this.windows.get(host.id);
      if (!w) return [];
      const seg = [
        { x: this.J.x, y: w.sill },
        { x: w.x + w.w / 2, y: w.sill },
        { x: w.x + w.w / 2, y: w.y + w.h * 0.6 },
      ];
      return reverse ? seg.reverse() : seg;
    };
    const street = () => {
      const pts2 = [];
      for (let i = 0; i <= 8; i++) {
        const k = i / 8;
        const x = (1 - k) * (1 - k) * this.P.x + 2 * (1 - k) * k * ((this.P.x + this.E.x) / 2) + k * k * this.E.x;
        const y = (1 - k) * (1 - k) * this.P.y + 2 * (1 - k) * k * (this.E.y + 26) + k * k * this.E.y;
        pts2.push({ x, y });
      }
      return pts2;
    };
    if (isHome(e.src)) pts.push(...toHost(e.src, true));
    else pts.push(...street());
    pts.push({ x: this.J.x, y: this.J.y });
    const jIndex = pts.length - 1;
    if (isHome(e.dst)) pts.push(...toHost(e.dst, false));
    else pts.push(...street().reverse());
    let total = 0;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      cum.push(total);
    }
    return { pts, cum, total, jAt: cum[jIndex] / (total || 1) };
  }

  pointAt(path, k) {
    const d = k * path.total;
    let i = 1;
    while (i < path.cum.length - 1 && path.cum[i] < d) i++;
    const a = path.pts[i - 1];
    const b = path.pts[i];
    const seg = path.cum[i] - path.cum[i - 1] || 1;
    const u = Math.min(1, Math.max(0, (d - path.cum[i - 1]) / seg));
    return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) };
  }

  /**
   * Play the night. events: sorted by t; matched: Set of event ids that alert.
   * cb.onSensor(e, matched) fires when each event passes the sensor.
   */
  playNight(events, matched, { duration = 11000, travel = 1500, onSensor, onDone } = {}) {
    this.travellers = [];
    const start = performance.now() + 300;
    const tr = this.reduced ? 250 : travel;
    for (const e of events) {
      this.travellers.push({ e, path: this.pathFor(e), t0: start + e.t * duration, dur: tr, matched: matched.has(e.id), passed: false, done: false });
    }
    this.night = { start, duration, end: start + duration + tr + 200, onSensor, onDone, finished: false };
    this.start();
  }

  /** Jump to the end of the night: every remaining event passes the sensor at once. */
  skipNight() {
    if (!this.night || this.night.finished) return;
    for (const tr of this.travellers) {
      if (!tr.passed) {
        tr.passed = true;
        this.night.onSensor?.(tr.e, tr.matched, true);
      }
      tr.done = true;
    }
    this.finishNight();
  }

  finishNight() {
    if (!this.night || this.night.finished) return;
    this.night.finished = true;
    this.progress = 1;
    this.travellers = [];
    const cb = this.night.onDone;
    this.night = null;
    cb?.();
  }

  ringBell() {
    this.bellRing = 1;
    this.bellT = performance.now();
  }

  setDawn(on, ms = 3200) {
    this.dawnFrom = this.dawn;
    this.dawnTo = on ? 1 : 0;
    this.dawnStart = performance.now();
    this.dawnDur = this.reduced ? 1 : ms;
    this.start();
  }

  /** Which hosts were compromised (uncontained attacks) and which were contained. */
  setOutcome(rows) {
    for (const s of this.hosts.values()) Object.assign(s, { compromised: false, contained: false, darkAt: null });
    for (const r of rows) {
      if (!r.event.malicious || !r.host) continue;
      const s = this.hosts.get(r.host.id);
      if (!s) continue;
      if (r.contained) s.contained = true;
      else {
        s.compromised = true;
        s.darkAt = s.darkAt == null ? r.event.t : Math.min(s.darkAt, r.event.t);
      }
    }
  }

  clearOutcome() {
    for (const s of this.hosts.values()) Object.assign(s, { compromised: false, contained: false, darkAt: null, highlight: 0 });
    this.progress = 0;
  }

  highlight(hostId, on = true) {
    const s = this.hosts.get(hostId);
    if (s) s.highlight = on ? performance.now() : 0;
    this.start();
  }

  /** Client-space centre of a host window, or of the sensor. */
  windowPoint(hostId) {
    const r = this.canvas.getBoundingClientRect();
    const w = this.windows.get(hostId);
    if (!w) return this.sensorPoint();
    return { x: r.left + w.x + w.w / 2, y: r.top + w.y + w.h / 2 };
  }

  sensorPoint() {
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + this.J.x, y: r.top + this.J.y };
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      this.frameTimes.push(now - this.last);
      if (this.frameTimes.length > 600) this.frameTimes.shift();
      this.last = now;
      this.update(now);
      this.draw(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
  }

  update(now) {
    if (this.dawnStart) {
      const k = Math.min(1, (now - this.dawnStart) / this.dawnDur);
      const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      this.dawn = lerp(this.dawnFrom, this.dawnTo, ease);
      if (k >= 1) this.dawnStart = 0;
    }
    if (this.night && !this.night.finished) {
      this.progress = Math.min(1, Math.max(0, (now - this.night.start) / this.night.duration));
      for (const tr of this.travellers) {
        if (tr.done) continue;
        const k = (now - tr.t0) / tr.dur;
        if (!tr.passed && k >= tr.path.jAt) {
          tr.passed = true;
          if (tr.matched) this.ringBell();
          this.night.onSensor?.(tr.e, tr.matched, false);
        }
        if (k >= 1) tr.done = true;
      }
      if (now >= this.night.end) this.finishNight();
    }
  }

  draw(now) {
    const g = this.ctx;
    const { dpr, W, H } = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!this.layers) return;
    g.drawImage(this.layers.night, 0, 0, W, H);
    if (this.dawn > 0) {
      g.globalAlpha = this.dawn;
      g.drawImage(this.layers.dawn, 0, 0, W, H);
      g.globalAlpha = 1;
    }
    for (const host of HOSTS) this.drawWindow(g, host, now);
    this.drawBell(g, now);
    this.drawTravellers(g, now);
    if (this.dawn > 0.3) this.drawBirds(g, now);
  }

  /** Is the room light on at this point of the night? */
  lit(host) {
    const until = LIGHT_UNTIL[host.life];
    if (until == null) return false;
    return this.progress < until;
  }

  drawWindow(g, host, now) {
    const w = this.windows.get(host.id);
    const s = this.hosts.get(host.id);
    const d = this.dawn;
    const dead = s.compromised && d > 0;
    const k = dead ? 0 : d; // compromised windows never wake up
    const lit = this.lit(host);
    // Interior
    let inner;
    if (dead) inner = mix('#0e1022', '#140d16', d);
    else inner = lit ? mix('#e8a34a', '#f6dfb4', k) : mix('#141a33', '#f0d9b0', k);
    g.fillStyle = inner;
    g.fillRect(w.x, w.y, w.w, w.h);
    if (lit && !dead && d < 0.5) {
      const glow = g.createRadialGradient(w.x + w.w / 2, w.y + w.h * 0.7, 2, w.x + w.w / 2, w.y + w.h * 0.6, w.w);
      glow.addColorStop(0, 'rgba(255,214,140,0.55)');
      glow.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = glow;
      g.fillRect(w.x, w.y, w.w, w.h);
    }
    if (!dead) this.drawLife(g, host, w, now, lit, k);
    // Glass reflection at dawn, but not in a dead window
    if (k > 0) {
      g.globalAlpha = 0.35 * k;
      g.fillStyle = '#fff5dc';
      g.beginPath();
      g.moveTo(w.x + w.w * 0.55, w.y);
      g.lineTo(w.x + w.w * 0.75, w.y);
      g.lineTo(w.x + w.w * 0.35, w.y + w.h);
      g.lineTo(w.x + w.w * 0.15, w.y + w.h);
      g.closePath();
      g.fill();
      g.globalAlpha = 1;
    }
    // Contained: a small amber tag in the morning
    if (s.contained && d > 0.6) {
      g.fillStyle = '#f2a33a';
      g.fillRect(w.x + w.w - 7, w.y + 3, 4, 4);
    }
    // Mullion
    g.fillStyle = mix('#0c1124', '#5c4654', d);
    g.fillRect(w.x + w.w / 2 - 1, w.y, 2, w.h);
    if (s.highlight) {
      const p = 0.5 + 0.5 * Math.sin((now - s.highlight) / 180);
      g.strokeStyle = `rgba(217,83,63,${0.55 + 0.45 * p})`;
      g.lineWidth = 3;
      g.strokeRect(w.x - 5, w.y - 5, w.w + 10, w.h + 10);
    }
  }

  drawLife(g, host, w, now, lit, k) {
    const ink = lit ? '#2a1c16' : mix('#0b0f20', '#6d5361', k);
    const cx = w.x + w.w / 2;
    const by = w.y + w.h;
    const tt = now / 1000;
    const motion = this.reduced ? 0 : 1;
    switch (host.life) {
      case 'fan': {
        // Server rack: amber status lights and a turning fan
        g.fillStyle = mix('#1a1f38', '#7b6670', k);
        g.fillRect(w.x + w.w * 0.12, w.y + w.h * 0.12, w.w * 0.32, w.h * 0.82);
        for (let i = 0; i < 5; i++) {
          const on = (Math.floor(tt * 3 + i * 1.7 + host.col) % 3) !== 0;
          g.fillStyle = on ? '#f2a33a' : '#5a4630';
          g.fillRect(w.x + w.w * 0.18, w.y + w.h * (0.2 + i * 0.14), 3, 2);
        }
        const fx = w.x + w.w * 0.72;
        const fy = w.y + w.h * 0.5;
        const r = Math.min(w.w, w.h) * 0.2;
        g.strokeStyle = mix('#3b4370', '#5c4654', k);
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(fx, fy, r + 2, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = mix('#59618f', '#6d5361', k);
        const a0 = tt * 9 * motion;
        for (let b = 0; b < 3; b++) {
          const a = a0 + (b * Math.PI * 2) / 3;
          g.beginPath();
          g.moveTo(fx, fy);
          g.arc(fx, fy, r, a, a + 0.7);
          g.closePath();
          g.fill();
        }
        break;
      }
      case 'reels': {
        g.strokeStyle = mix('#59618f', '#6d5361', k);
        g.lineWidth = 2;
        for (const dx of [0.3, 0.7]) {
          const rx = w.x + w.w * dx;
          const ry = w.y + w.h * 0.45;
          const r = Math.min(w.w, w.h) * 0.17;
          g.beginPath();
          g.arc(rx, ry, r, 0, Math.PI * 2);
          g.stroke();
          const a = tt * 2 * motion;
          g.beginPath();
          g.moveTo(rx, ry);
          g.lineTo(rx + Math.cos(a) * r, ry + Math.sin(a) * r);
          g.stroke();
        }
        g.fillStyle = '#f2a33a';
        g.fillRect(w.x + w.w * 0.45, w.y + w.h * 0.8, 4, 2);
        break;
      }
      case 'shelves': {
        g.fillStyle = mix('#232a4c', '#7b6670', k);
        for (let i = 0; i < 3; i++) g.fillRect(w.x + 4, w.y + w.h * (0.25 + i * 0.25), w.w - 8, 2);
        for (let i = 0; i < 7; i++) g.fillRect(w.x + 6 + i * (w.w - 14) / 7, w.y + w.h * 0.13, (w.w - 14) / 9, w.h * 0.12);
        g.fillStyle = '#f2a33a';
        g.fillRect(w.x + w.w - 9, w.y + w.h * 0.82, 3, 2);
        break;
      }
      case 'worker': {
        // Someone working late: head and shoulders, a monitor's glow, a mug
        if (!lit && k === 0) break;
        const bob = Math.sin(tt * 1.3) * 0.8 * motion;
        g.fillStyle = ink;
        g.beginPath();
        g.arc(cx - w.w * 0.12, by - w.h * 0.5 + bob, w.h * 0.12, 0, Math.PI * 2);
        g.fill();
        g.fillRect(cx - w.w * 0.3, by - w.h * 0.36 + bob, w.w * 0.36, w.h * 0.36);
        g.fillStyle = lit ? '#fbe2b0' : ink;
        g.fillRect(cx + w.w * 0.1, by - w.h * 0.55, w.w * 0.28, w.h * 0.3);
        g.fillStyle = ink;
        g.fillRect(cx + w.w * 0.22, by - w.h * 0.25, 3, w.h * 0.1);
        g.fillRect(cx - w.w * 0.42, by - w.h * 0.2, w.w * 0.08, w.h * 0.12);
        break;
      }
      case 'cat': {
        // A cat on the sill, tail swaying
        g.fillStyle = ink;
        const sx = cx + w.w * 0.08;
        const sy = by - 2;
        g.beginPath();
        g.ellipse(sx, sy - w.h * 0.12, w.w * 0.16, w.h * 0.13, 0, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.arc(sx + w.w * 0.15, sy - w.h * 0.27, w.h * 0.09, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.moveTo(sx + w.w * 0.1, sy - w.h * 0.33);
        g.lineTo(sx + w.w * 0.13, sy - w.h * 0.43);
        g.lineTo(sx + w.w * 0.17, sy - w.h * 0.34);
        g.moveTo(sx + w.w * 0.17, sy - w.h * 0.34);
        g.lineTo(sx + w.w * 0.21, sy - w.h * 0.43);
        g.lineTo(sx + w.w * 0.23, sy - w.h * 0.31);
        g.fill();
        const sway = Math.sin(tt * 1.6) * 0.5 * motion;
        g.strokeStyle = ink;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(sx - w.w * 0.14, sy - w.h * 0.08);
        g.quadraticCurveTo(sx - w.w * 0.32, sy - w.h * (0.1 + sway * 0.2), sx - w.w * 0.3 + sway * 4, sy - w.h * 0.38);
        g.stroke();
        if (lit) {
          g.fillStyle = '#ffe6a8';
          g.fillRect(w.x + 4, w.y + w.h * 0.2, 5, w.h * 0.3);
        }
        break;
      }
      case 'lamp': case 'plant': case 'blinds': case 'lobby': {
        if (host.life === 'blinds') {
          g.fillStyle = mix('#1b2140', '#c8a98e', k);
          for (let i = 0; i < 6; i++) g.fillRect(w.x, w.y + i * (w.h / 6), w.w, w.h / 14);
        }
        if (host.life === 'plant') {
          g.fillStyle = ink;
          g.fillRect(cx - w.w * 0.3, by - w.h * 0.18, w.w * 0.14, w.h * 0.18);
          for (let i = 0; i < 5; i++) {
            g.beginPath();
            g.ellipse(cx - w.w * 0.23 + (i - 2) * 4, by - w.h * 0.3 - (i % 2) * 5, 3, 7, (i - 2) * 0.4, 0, Math.PI * 2);
            g.fill();
          }
        }
        if (host.life === 'lamp' || host.life === 'lobby') {
          g.fillStyle = ink;
          g.fillRect(cx + w.w * 0.18, by - w.h * 0.42, 2, w.h * 0.42);
          g.beginPath();
          g.moveTo(cx + w.w * 0.1, by - w.h * 0.42);
          g.lineTo(cx + w.w * 0.3, by - w.h * 0.42);
          g.lineTo(cx + w.w * 0.24, by - w.h * 0.55);
          g.lineTo(cx + w.w * 0.15, by - w.h * 0.55);
          g.fill();
          if (host.life === 'lobby') {
            g.fillRect(cx - w.w * 0.4, by - w.h * 0.22, w.w * 0.4, w.h * 0.22);
          }
        }
        break;
      }
      case 'printer': {
        g.fillStyle = mix('#232a4c', '#7b6670', k);
        g.fillRect(cx - w.w * 0.28, by - w.h * 0.34, w.w * 0.56, w.h * 0.26);
        g.fillStyle = mix('#cfc6b8', '#f7efe0', k);
        g.fillRect(cx - w.w * 0.18, by - w.h * 0.44, w.w * 0.36, w.h * 0.1);
        g.fillStyle = '#f2a33a';
        g.fillRect(cx + w.w * 0.18, by - w.h * 0.28, 3, 2);
        break;
      }
      case 'lab': {
        // Malware sandbox: a bench with a sealed jar
        g.fillStyle = ink;
        g.fillRect(w.x + 4, by - w.h * 0.18, w.w - 8, 3);
        g.strokeStyle = lit ? '#2a1c16' : mix('#59618f', '#6d5361', k);
        g.lineWidth = 2;
        g.strokeRect(cx - w.w * 0.12, by - w.h * 0.55, w.w * 0.24, w.h * 0.37);
        g.fillStyle = lit ? 'rgba(242,163,58,0.7)' : '#3b4370';
        g.fillRect(cx - w.w * 0.1, by - w.h * 0.35, w.w * 0.2, w.h * 0.15);
        break;
      }
      case 'it': {
        g.fillStyle = ink;
        g.fillRect(cx - w.w * 0.32, by - w.h * 0.6, w.w * 0.4, w.h * 0.3);
        g.fillStyle = lit ? '#fbe2b0' : ink;
        g.fillRect(cx - w.w * 0.29, by - w.h * 0.57, w.w * 0.34, w.h * 0.24);
        g.fillStyle = ink;
        for (let i = 0; i < 4; i++) g.fillRect(cx + w.w * 0.16, by - w.h * (0.2 + i * 0.12), w.w * 0.2, w.h * 0.07);
        break;
      }
      case 'camera': {
        g.fillStyle = ink;
        g.fillRect(cx - w.w * 0.1, w.y + w.h * 0.2, w.w * 0.3, w.h * 0.14);
        g.fillRect(cx + w.w * 0.12, w.y + w.h * 0.1, 3, w.h * 0.12);
        g.fillStyle = '#f2a33a';
        g.fillRect(cx - w.w * 0.08, w.y + w.h * 0.24, 2, 2);
        break;
      }
      default:
        break;
    }
  }

  drawBell(g, now) {
    const { J } = this;
    const age = (now - this.bellT) / 1000;
    const ring = this.bellRing && age < 1.2 ? Math.exp(-age * 3.2) : 0;
    if (!ring) this.bellRing = 0;
    const sway = ring * Math.sin(age * 38) * 0.35 * (this.reduced ? 0 : 1);
    const r = Math.max(6, this.L.bw * 0.032);
    g.save();
    g.translate(J.x, J.y + r * 0.6);
    g.rotate(sway);
    g.fillStyle = mix('#c98a2b', '#b07a2a', this.dawn);
    g.beginPath();
    g.arc(0, -r * 0.2, r, Math.PI, 0);
    g.fill();
    g.fillRect(-r * 1.25, -r * 0.2, r * 2.5, r * 0.35);
    g.fillRect(-r * 0.14, -r * 1.5, r * 0.28, r * 0.4);
    g.restore();
    if (ring > 0.02) {
      g.strokeStyle = `rgba(242,163,58,${ring * 0.8})`;
      g.lineWidth = 1.5;
      for (let i = 1; i <= 2; i++) {
        g.beginPath();
        g.arc(J.x, J.y, r * (1.4 + i * 0.9 + (1 - ring) * 2.2), -Math.PI * 0.85, -Math.PI * 0.15);
        g.stroke();
      }
    }
  }

  drawTravellers(g, now) {
    if (!this.travellers.length) return;
    for (const tr of this.travellers) {
      const k = (now - tr.t0) / tr.dur;
      if (k < 0 || k > 1) continue;
      const p = this.pointAt(tr.path, k);
      const q = this.pointAt(tr.path, Math.max(0, k - 0.05));
      g.strokeStyle = 'rgba(255,233,194,0.35)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(q.x, q.y);
      g.lineTo(p.x, p.y);
      g.stroke();
      g.fillStyle = '#ffe9c2';
      g.beginPath();
      g.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
      g.fill();
    }
  }

  drawBirds(g, now) {
    if (this.reduced) return;
    const t = now / 1000;
    g.strokeStyle = `rgba(90,60,70,${Math.min(1, (this.dawn - 0.3) * 1.5) * 0.7})`;
    g.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const x = ((t * (18 + i * 5) + i * 140) % (this.W + 60)) - 30;
      const y = this.H * (0.18 + i * 0.06) + Math.sin(t * 2 + i) * 4;
      const flap = Math.sin(t * 9 + i * 2) * 3;
      g.beginPath();
      g.moveTo(x - 6, y - flap);
      g.quadraticCurveTo(x - 3, y - 3, x, y);
      g.quadraticCurveTo(x + 3, y - 3, x + 6, y - flap);
      g.stroke();
    }
  }

  /** Average frame time over the last n frames, for the performance check. */
  frameStats() {
    const f = this.frameTimes.slice(-240);
    if (!f.length) return null;
    const sorted = f.slice().sort((a, b) => a - b);
    const avg = f.reduce((s, x) => s + x, 0) / f.length;
    return { frames: f.length, avgMs: avg, fps: 1000 / avg, p95Ms: sorted[Math.floor(sorted.length * 0.95)] };
  }
}

export { hostById };
