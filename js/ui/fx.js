// A full-window overlay canvas for things that fly between the scene and the
// panel: paper slips at night, class tokens at dawn.

export const CLASS_COLORS = { TP: '#d9a21b', FP: '#9b86c4', FN: '#d9533f', TN: '#8391b0' };

export class Fx {
  constructor(canvas, { reduced = false } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.items = [];
    this.reduced = reduced;
    this.running = false;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.dpr = dpr;
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.canvas.style.width = `${window.innerWidth}px`;
    this.canvas.style.height = `${window.innerHeight}px`;
  }

  /**
   * Fly something from a to b (client coordinates).
   * kind: 'slip' | 'TP' | 'FP' | 'FN' | 'TN'. Resolves on arrival.
   */
  fly(a, b, { kind = 'slip', delay = 0, dur = 650, arc = 0.25 } = {}) {
    return new Promise((resolve) => {
      if (this.reduced) {
        setTimeout(resolve, delay);
        return;
      }
      this.items.push({ a, b, kind, t0: performance.now() + delay, dur, arc, resolve });
      this.start();
    });
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = (now) => {
      this.draw(now);
      if (this.items.length) requestAnimationFrame(loop);
      else {
        this.running = false;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    };
    requestAnimationFrame(loop);
  }

  draw(now) {
    const g = this.ctx;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const keep = [];
    for (const it of this.items) {
      const k = (now - it.t0) / it.dur;
      if (k < 0) {
        keep.push(it);
        continue;
      }
      if (k >= 1) {
        it.resolve();
        continue;
      }
      keep.push(it);
      const e = 1 - Math.pow(1 - k, 3);
      const x = it.a.x + (it.b.x - it.a.x) * e;
      const lift = Math.sin(Math.PI * e) * Math.hypot(it.b.x - it.a.x, it.b.y - it.a.y) * it.arc;
      const y = it.a.y + (it.b.y - it.a.y) * e - lift;
      if (it.kind === 'slip') {
        g.save();
        g.translate(x, y);
        g.rotate((1 - e) * 0.6 - 0.2);
        g.fillStyle = '#f4ecd8';
        g.strokeStyle = '#c9a76a';
        g.lineWidth = 1;
        g.fillRect(-9, -6, 18, 12);
        g.strokeRect(-9, -6, 18, 12);
        g.fillStyle = '#9a8f80';
        g.fillRect(-6, -3, 12, 1.5);
        g.fillRect(-6, 0, 9, 1.5);
        g.restore();
      } else {
        drawGlyph(g, it.kind, x, y, 6);
      }
    }
    this.items = keep;
  }
}

/** Square = an alert fired; circle = no alert. Filled = attack; hollow = harmless. */
export function drawGlyph(g, cls, x, y, r) {
  g.lineWidth = 2;
  g.strokeStyle = CLASS_COLORS[cls];
  g.fillStyle = CLASS_COLORS[cls];
  const filled = cls === 'TP' || cls === 'FN';
  g.beginPath();
  if (cls === 'TP' || cls === 'FP') g.rect(x - r, y - r, r * 2, r * 2);
  else g.arc(x, y, r, 0, Math.PI * 2);
  if (filled) g.fill();
  g.stroke();
}
