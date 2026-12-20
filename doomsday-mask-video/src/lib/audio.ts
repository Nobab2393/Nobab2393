import type { Project } from './anim';

export class SfxEngine {
  private ctx: AudioContext;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer;
  enabled = true;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    const len = ctx.sampleRate * 2;
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    let seed = 0x51f15eED;
    for (let i = 0; i < len; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      d[i] = (seed / 4294967296) * 2 - 1;
    }
    this.noiseBuf = b;
  }

  stop() {
    if (this.master) {
      try { this.master.gain.value = 0; this.master.disconnect(); } catch { /* noop */ }
      this.master = null;
    }
  }

  start(p: Project, from = 0) {
    this.stop();
    if (!this.enabled) return;
    const ctx = this.ctx;
    const master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
    this.master = master;
    const now = ctx.currentTime + 0.05;
    const at = (t: number) => now + Math.max(0, t - from);
    const bus = ctx.createGain();
    bus.connect(master);

    // Ambient tonal bed; all timeline events are deterministic.
    for (const [t0, dur, gain] of [[0, 27.9, 0.04], [31.4, 33.6, 0.035], [65, 23.8, 0.05]] as [number, number, number][]) {
      if (t0 + dur > from) this.drone(bus, at(t0), dur, gain);
    }

    for (const ev of p.sfx) {
      if (ev.k === 'mute') {
        bus.gain.setValueAtTime(1, at(ev.t));
        bus.gain.linearRampToValueAtTime(0, at(ev.t + 0.05));
      } else if (ev.k === 'unmute') {
        bus.gain.setValueAtTime(0, at(ev.t));
        bus.gain.linearRampToValueAtTime(1, at(ev.t + 0.3));
      } else {
        const dest = ev.k === 'heartbeat' ? master : bus;
        this.play(dest, ev.k, at(ev.t), ev.gain ?? 1);
      }
    }
  }

  private tone(dest: AudioNode, o: { type?: OscillatorType; f0: number; f1?: number; t: number; dur: number; gain: number; a?: number; r?: number; lp?: number; vib?: number }) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(Math.max(20, o.f0), o.t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), o.t + o.dur);
    g.gain.setValueAtTime(0.0001, o.t);
    g.gain.linearRampToValueAtTime(o.gain, o.t + (o.a ?? 0.01));
    g.gain.setValueAtTime(o.gain, o.t + Math.max(o.dur - (o.r ?? 0.1), 0.02));
    g.gain.linearRampToValueAtTime(0.0001, o.t + o.dur);
    let node: AudioNode = osc;
    if (o.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = o.lp;
      osc.connect(f); node = f;
    }
    if (o.vib) {
      const lfo = ctx.createOscillator(); const lg = ctx.createGain();
      lfo.frequency.value = 5.3; lg.gain.value = o.vib;
      lfo.connect(lg); lg.connect(osc.frequency); lfo.start(o.t); lfo.stop(o.t + o.dur + 0.1);
    }
    node.connect(g); g.connect(dest); osc.start(o.t); osc.stop(o.t + o.dur + 0.1);
  }

  private noise(dest: AudioNode, o: { t: number; dur: number; gain: number; f0: number; f1?: number; type?: BiquadFilterType; q?: number; a?: number }) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type ?? 'lowpass';
    f.frequency.setValueAtTime(o.f0, o.t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, o.t + o.dur);
    f.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, o.t);
    g.gain.linearRampToValueAtTime(o.gain, o.t + (o.a ?? 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.dur);
    src.connect(f); f.connect(g); g.connect(dest); src.start(o.t); src.stop(o.t + o.dur + 0.1);
  }

  private drone(dest: AudioNode, t: number, dur: number, gain: number) {
    for (const f of [55, 55.5, 82.4]) this.tone(dest, { type: 'sawtooth', f0: f, t, dur, gain, a: 1.2, r: 1.2, lp: 280 });
  }

  private heart(dest: AudioNode, t: number, gain: number) {
    for (const [dt, f, g] of [[0, 72, 0.75], [0.24, 62, 0.5]] as [number, number, number][]) {
      this.tone(dest, { f0: f, f1: 34, t: t + dt, dur: 0.24, gain: g * gain, a: 0.008, r: 0.16 });
    }
  }

  private play(dest: AudioNode, k: string, t: number, gain: number) {
    switch (k) {
      case 'crunch':
        this.noise(dest, { t, dur: 0.48, gain: 0.5 * gain, type: 'bandpass', f0: 3000, f1: 400, q: 2 });
        this.tone(dest, { type: 'square', f0: 220, f1: 60, t, dur: 0.4, gain: 0.25 * gain, lp: 1800 });
        break;
      case 'braam':
        [55, 55.6, 82.4, 110, 164.8].forEach((f, i) => this.tone(dest, { type: 'sawtooth', f0: f * 1.5, f1: f, t, dur: 2.8, gain: (0.16 - i * 0.015) * gain, a: 0.05, r: 1.8, lp: 750 }));
        this.noise(dest, { t, dur: 0.8, gain: 0.3 * gain, f0: 200, f1: 60 });
        break;
      case 'siren':
        for (let k = 0; k < 8; k += 1.6) {
          this.tone(dest, { type: 'sawtooth', f0: 520, f1: 900, t: t + k, dur: 0.8, gain: 0.05 * gain, a: 0.2, r: 0.4, lp: 1400 });
          this.tone(dest, { type: 'sawtooth', f0: 900, f1: 520, t: t + k + 0.8, dur: 0.8, gain: 0.05 * gain, a: 0.2, r: 0.4, lp: 1400 });
        }
        break;
      case 'glass':
        for (let i = 0; i < 16; i++) this.noise(dest, { t: t + i * 0.028, dur: 0.2, gain: 0.2 * gain, type: 'highpass', f0: 3400 + i * 210, q: 4 });
        this.tone(dest, { type: 'triangle', f0: 1800, f1: 500, t, dur: 0.6, gain: 0.12 * gain });
        break;
      case 'boom':
        this.noise(dest, { t, dur: 1.6, gain: 0.7 * gain, f0: 900, f1: 50 });
        this.tone(dest, { f0: 90, f1: 30, t, dur: 1.2, gain: 0.7 * gain, r: 0.6 });
        break;
      case 'whoosh':
        this.noise(dest, { t, dur: 1, gain: 0.28 * gain, type: 'bandpass', f0: 300, f1: 3200, q: 1.5, a: 0.45 });
        break;
      case 'zap':
        this.tone(dest, { type: 'sawtooth', f0: 1100, f1: 90, t, dur: 0.65, gain: 0.2 * gain, lp: 2800 });
        this.noise(dest, { t, dur: 0.35, gain: 0.25 * gain, type: 'highpass', f0: 1800 });
        break;
      case 'whisper':
        this.noise(dest, { t, dur: 3.5, gain: 0.13 * gain, type: 'bandpass', f0: 700, f1: 2600, q: 2, a: 0.8 });
        [220, 261.6, 329.6].forEach((f) => this.tone(dest, { type: 'triangle', f0: f, t, dur: 4, gain: 0.035 * gain, a: 1.1, r: 1.2, vib: 4, lp: 1500 }));
        break;
      case 'heartbeat':
        this.heart(dest, t, gain);
        break;
      case 'tick':
        this.tone(dest, { type: 'square', f0: 1750, t, dur: 0.035, gain: 0.07 * gain, a: 0.002, r: 0.02, lp: 3000 });
        break;
      default:
        break;
    }
  }
}