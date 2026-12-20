import type { Project, SfxEv } from '../engine/types';

/** Procedural SFX + light music (WebAudio). Everything is scheduled from the project timeline. */
export class SfxEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  enabled = true;

  constructor(ctx?: AudioContext) {
    if (ctx) this.ctx = ctx;
  }

  private ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 2;
      const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = b;
    }
    return this.ctx;
  }

  stop() {
    if (this.master) {
      try { this.master.gain.value = 0; this.master.disconnect(); } catch { /* noop */ }
      this.master = null;
    }
  }

  start(p: Project, from: number) {
    this.stop();
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!(ctx instanceof OfflineAudioContext) && ctx.state === 'suspended') void ctx.resume();
    const master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    this.master = master;
    const now = ctx.currentTime + 0.05;
    const at = (t: number) => now + (t - from);

    // vacuum silence: mute everything except heartbeat bus
    const sfxBus = ctx.createGain();
    sfxBus.connect(master);
    for (const [a, b] of p.muteWindows ?? []) {
      if (b <= from) continue;
      sfxBus.gain.setValueAtTime(1, at(Math.max(a - 0.02, from)));
      sfxBus.gain.linearRampToValueAtTime(0, at(Math.max(a, from)) + 0.03);
      sfxBus.gain.setValueAtTime(0, at(b));
      sfxBus.gain.linearRampToValueAtTime(1, at(b) + 0.3);
    }
    for (const ev of p.sfx) {
      if (ev.t + (ev.dur ?? 1) < from) continue;
      const when = Math.max(at(ev.t), now);
      const bus = ev.type === 'heart' ? master : sfxBus;
      this.play(ctx, bus, ev, when, ev.t < from ? from - ev.t : 0);
    }
  }

  private tone(ctx: AudioContext, dest: AudioNode, o: { type?: OscillatorType; f0: number; f1?: number; t: number; dur: number; gain: number; a?: number; r?: number; vib?: number; lp?: number }) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.f0, o.t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, o.t + o.dur);
    g.gain.setValueAtTime(0.0001, o.t);
    g.gain.linearRampToValueAtTime(o.gain, o.t + (o.a ?? 0.01));
    g.gain.setValueAtTime(o.gain, o.t + Math.max(o.dur - (o.r ?? 0.1), 0.02));
    g.gain.linearRampToValueAtTime(0.0001, o.t + o.dur);
    let node: AudioNode = osc;
    if (o.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      osc.connect(f);
      node = f;
    }
    if (o.vib) {
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      l.frequency.value = 5.2;
      lg.gain.value = o.vib;
      l.connect(lg);
      lg.connect(osc.frequency);
      l.start(o.t);
      l.stop(o.t + o.dur + 0.1);
    }
    node.connect(g);
    g.connect(dest);
    osc.start(o.t);
    osc.stop(o.t + o.dur + 0.1);
  }

  private noise(ctx: AudioContext, dest: AudioNode, o: { t: number; dur: number; gain: number; type?: BiquadFilterType; f0: number; f1?: number; q?: number; a?: number }) {
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.type ?? 'lowpass';
    f.frequency.setValueAtTime(o.f0, o.t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, o.t + o.dur);
    f.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, o.t);
    g.gain.linearRampToValueAtTime(o.gain, o.t + (o.a ?? 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(o.t);
    src.stop(o.t + o.dur + 0.1);
  }

  private play(ctx: AudioContext, d: AudioNode, ev: SfxEv, w: number, skip: number) {
    const g = ev.gain ?? 1;
    const dur = Math.max(0.05, (ev.dur ?? 1) - skip);
    switch (ev.type) {
      case 'crunch':
        this.noise(ctx, d, { t: w, dur: 0.5, gain: 0.5 * g, type: 'bandpass', f0: 3000, f1: 400, q: 2 });
        this.tone(ctx, d, { type: 'square', f0: 220, f1: 60, t: w, dur: 0.4, gain: 0.25 * g, lp: 1800 });
        break;
      case 'braam':
        [55, 55.6, 82.4, 110, 164.8].forEach((f, i) =>
          this.tone(ctx, d, { type: 'sawtooth', f0: f * 1.5, f1: f, t: w, dur: dur, gain: (0.16 - i * 0.015) * g, a: 0.05, r: dur * 0.7, lp: 700 }));
        this.noise(ctx, d, { t: w, dur: 0.8, gain: 0.35 * g, f0: 200, f1: 60 });
        break;
      case 'siren':
        for (let k = 0; k < dur; k += 1.6) {
          this.tone(ctx, d, { type: 'sawtooth', f0: 520, f1: 900, t: w + k, dur: 0.8, gain: 0.05 * g, a: 0.2, r: 0.4, lp: 1400 });
          this.tone(ctx, d, { type: 'sawtooth', f0: 900, f1: 520, t: w + k + 0.8, dur: 0.8, gain: 0.05 * g, a: 0.2, r: 0.4, lp: 1400 });
        }
        break;
      case 'boom':
        this.noise(ctx, d, { t: w, dur: 1.6, gain: 0.7 * g, f0: 900, f1: 50 });
        this.tone(ctx, d, { f0: 90, f1: 30, t: w, dur: 1.2, gain: 0.7 * g, r: 0.6 });
        break;
      case 'shatter':
        for (let i = 0; i < 14; i++) this.noise(ctx, d, { t: w + i * 0.035, dur: 0.18, gain: 0.22 * g, type: 'highpass', f0: 3500 + i * 220, q: 4 });
        this.tone(ctx, d, { type: 'triangle', f0: 1800, f1: 500, t: w, dur: 0.6, gain: 0.12 * g });
        break;
      case 'violin': {
        const notes = [440, 392, 349.2, 329.6, 293.7, 329.6];
        const step = Math.max(1.6, dur / notes.length);
        notes.forEach((f, i) => {
          if (i * step > dur) return;
          this.tone(ctx, d, { type: 'sawtooth', f0: f, t: w + i * step, dur: step * 1.05, gain: 0.05 * g, a: 0.5, r: 0.6, vib: 4, lp: 2200 });
          this.tone(ctx, d, { type: 'sawtooth', f0: f / 2, t: w + i * step, dur: step * 1.05, gain: 0.04 * g, a: 0.5, r: 0.6, lp: 900 });
        });
        break;
      }
      case 'heart':
        for (let k = 0; k < dur; k += 0.92) {
          this.tone(ctx, d, { f0: 70, f1: 38, t: w + k, dur: 0.22, gain: 0.8 * g, a: 0.008, r: 0.15 });
          this.tone(ctx, d, { f0: 62, f1: 34, t: w + k + 0.24, dur: 0.2, gain: 0.55 * g, a: 0.008, r: 0.14 });
        }
        break;
      case 'wisp':
        this.noise(ctx, d, { t: w, dur: dur, gain: 0.16 * g, type: 'bandpass', f0: 1200, f1: 3600, q: 3, a: 0.6 });
        break;
      case 'choir':
        [220, 261.6, 329.6, 440].forEach((f, i) => this.tone(ctx, d, { type: 'triangle', f0: f * (i % 2 ? 1.003 : 0.997), t: w, dur: dur, gain: 0.04 * g, a: 1.5, r: 1.5, vib: 3, lp: 1500 }));
        break;
      case 'tick':
        for (let k = 0; k < dur; k += 0.5) this.tone(ctx, d, { type: 'square', f0: 1700, t: w + k, dur: 0.03, gain: 0.07 * g, a: 0.002, r: 0.02, lp: 3000 });
        break;
      case 'drone':
        [55, 55.5, 82.4].forEach((f) => this.tone(ctx, d, { type: 'sawtooth', f0: f, t: w, dur: dur, gain: 0.06 * g, a: 1.2, r: 1.2, lp: 260 }));
        break;
      case 'riser':
        this.tone(ctx, d, { type: 'sawtooth', f0: 80, f1: 900, t: w, dur: dur, gain: 0.07 * g, a: dur * 0.8, r: 0.1, lp: 1800 });
        this.noise(ctx, d, { t: w, dur: dur, gain: 0.12 * g, type: 'bandpass', f0: 400, f1: 5000, q: 2, a: dur * 0.9 });
        break;
      case 'clank':
        this.tone(ctx, d, { type: 'square', f0: 700, f1: 300, t: w, dur: 0.25, gain: 0.22 * g, lp: 2600 });
        this.noise(ctx, d, { t: w, dur: 0.3, gain: 0.35 * g, type: 'bandpass', f0: 2400, f1: 900, q: 3 });
        break;
      case 'stinger':
        this.tone(ctx, d, { type: 'sawtooth', f0: 330, f1: 220, t: w, dur: 0.8, gain: 0.14 * g, lp: 1800, r: 0.5 });
        this.noise(ctx, d, { t: w, dur: 0.5, gain: 0.25 * g, f0: 1600, f1: 200 });
        break;
      case 'whoosh':
        this.noise(ctx, d, { t: w, dur: dur, gain: 0.3 * g, type: 'bandpass', f0: 300, f1: 3000, q: 1.5, a: dur * 0.5 });
        break;
      case 'page':
        this.noise(ctx, d, { t: w, dur: 0.25, gain: 0.25 * g, type: 'highpass', f0: 2500, f1: 6000 });
        this.tone(ctx, d, { f0: 80, f1: 40, t: w + 0.3, dur: 0.3, gain: 0.5 * g });
        break;
      case 'pad':
        [110, 130.8, 164.8].forEach((f) => this.tone(ctx, d, { type: 'triangle', f0: f, t: w, dur: dur, gain: 0.035 * g, a: 2, r: 2, lp: 900 }));
        break;
      default:
        break;
    }
  }
}
