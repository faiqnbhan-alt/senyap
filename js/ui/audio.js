// All sound is synthesised with Web Audio. Nothing is downloaded.
// The context is created on the first click, as browsers require.

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.roomNodes = null;
    this.birdTimer = null;
    this.level = 0.9;
  }

  /** Call from a user gesture. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.level;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
  }

  get ready() {
    return !!this.ctx;
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : this.level, this.ctx.currentTime, 0.05);
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  /**
   * A warm desk bell: inharmonic partials with exponential decay.
   * streak raises the pitch a semitone per correct verdict in a row (up to an octave).
   */
  bell(streak = 0, gain = 0.32) {
    if (!this.ctx) return;
    const t = this.now();
    const base = 784 * Math.pow(2, Math.min(streak, 12) / 12);
    const partials = [
      [1, 1, 1.6],
      [2.0, 0.42, 1.1],
      [2.76, 0.3, 0.8],
      [5.4, 0.12, 0.45],
      [8.93, 0.05, 0.25],
    ];
    const out = this.ctx.createGain();
    out.gain.value = gain;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200;
    out.connect(lp);
    lp.connect(this.master);
    for (const [ratio, amp, dur] of partials) {
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = base * ratio;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  /** Small crisp confirmation. */
  tick() {
    this.blip(1320, 0.05, 0.09, 'triangle');
  }

  /** Soft low tone for a wrong call. Not a buzzer. */
  thud() {
    this.blip(196, 0.16, 0.12, 'sine', 140);
  }

  /** Paper slip. */
  paper() {
    if (!this.ctx) return;
    const t = this.now();
    const src = this.noise(0.09);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3200;
    bp.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  blip(freq, dur, gain, type = 'sine', endFreq = null) {
    if (!this.ctx) return;
    const t = this.now();
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noise(seconds) {
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    return src;
  }

  /** Low room tone for the night: filtered brown noise and a faint hum. */
  roomTone(on) {
    if (!this.ctx) return;
    const t = this.now();
    if (on && !this.roomNodes) {
      const len = this.ctx.sampleRate * 4;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = last * 3.5;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 220;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.16, t + 1.5);
      const hum = this.ctx.createOscillator();
      hum.frequency.value = 55;
      const hg = this.ctx.createGain();
      hg.gain.value = 0.012;
      src.connect(lp);
      lp.connect(g);
      hum.connect(hg);
      hg.connect(g);
      g.connect(this.master);
      src.start(t);
      hum.start(t);
      this.roomNodes = { src, hum, g };
    } else if (!on && this.roomNodes) {
      const { src, hum, g } = this.roomNodes;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + 0.8);
      src.stop(t + 0.9);
      hum.stop(t + 0.9);
      this.roomNodes = null;
    }
  }

  /** Dawn birds: short frequency sweeps at irregular intervals. */
  birds(on) {
    if (!this.ctx) return;
    clearTimeout(this.birdTimer);
    this.birdTimer = null;
    if (!on) return;
    const sing = () => {
      const notes = 2 + Math.floor(Math.random() * 4);
      const base = 2600 + Math.random() * 1600;
      for (let i = 0; i < notes; i++) {
        const t = this.now() + i * (0.09 + Math.random() * 0.05);
        const o = this.ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.2), t);
        o.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * 0.3), t + 0.06);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.035, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 0.08);
        o.connect(g);
        g.connect(this.master);
        o.start(t);
        o.stop(t + 0.1);
      }
      this.birdTimer = setTimeout(sing, 500 + Math.random() * 1400);
    };
    sing();
  }

  /** Real silence: everything stops. */
  silence() {
    this.birds(false);
    this.roomTone(false);
  }
}
