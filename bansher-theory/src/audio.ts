// Synthesised music + SFX (WebAudio). Footsteps are scheduled on every foot plant found by the animation engine.

import type { Prepared, SfxEvent } from "./engine";

type Mode = "episode" | "test";

export class StudioAudio {
  ctx: AudioContext | null = null;
  dest: MediaStreamAudioDestinationNode | null = null;
  private run: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  musicOn = true;

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.dest = this.ctx.createMediaStreamDestination();
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
    }
    return this.ctx;
  }

  async resume() {
    await this.ensure().resume();
  }
  async pause() {
    if (this.ctx) await this.ctx.suspend();
  }

  stop() {
    if (this.run) {
      try {
        this.run.gain.cancelScheduledValues(0);
        this.run.disconnect();
      } catch {
        /* ignore */
      }
      this.run = null;
    }
  }

  /** schedule everything from episode time `from` */
  start(prep: Prepared, mode: Mode, from: number) {
    const ctx = this.ensure();
    this.stop();
    const run = ctx.createGain();
    run.gain.value = 0.9;
    run.connect(ctx.destination);
    if (this.dest) run.connect(this.dest);
    this.run = run;
    const base = ctx.currentTime + 0.08 - from;
    const at = (t: number) => base + t;

    const events: SfxEvent[] = [...prep.ep.sfx, ...prep.steps];
    for (const e of events) if (e.t >= from) this.sfx(run, e, at(e.t));
    if (mode === "episode") {
      if (this.musicOn) this.music(run, from, at);
      this.rain(run, from, at, 22.0, 31.6);
    }
  }

  // ---------------------------------------------------------------- building blocks
  private tone(out: AudioNode, type: OscillatorType, f0: number, f1: number, t: number, dur: number, vol: number, lp = 0) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node: AudioNode = o;
    if (lp) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = lp;
      o.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private burst(out: AudioNode, t: number, dur: number, vol: number, type: BiquadFilterType, f0: number, f1: number, q = 1, attack = 0.005) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  private sfx(out: AudioNode, e: SfxEvent, t: number) {
    const v = e.vol ?? 1;
    switch (e.kind) {
      case "step":
        this.burst(out, t, 0.09, 0.3 * v, "lowpass", 700, 300);
        this.tone(out, "sine", 90, 50, t, 0.09, 0.22 * v);
        break;
      case "whoosh":
        this.burst(out, t, 0.45, 0.28 * v, "bandpass", 300, 3000, 1.2, 0.2);
        break;
      case "pop":
        this.tone(out, "sine", 700, 220, t, 0.09, 0.4);
        break;
      case "thud":
        this.tone(out, "sine", 130, 38, t, 0.3, 0.7 * v);
        this.burst(out, t, 0.18, 0.25, "lowpass", 500, 200);
        break;
      case "rumble":
        this.burst(out, t, 3.1, 0.5, "lowpass", 140, 90, 0.8, 0.5);
        this.tone(out, "sine", 48, 40, t, 3.1, 0.35);
        break;
      case "gasp":
        this.burst(out, t, 0.4, 0.3, "bandpass", 900, 2200, 2, 0.25);
        break;
      case "click":
        this.tone(out, "square", 1800, 900, t, 0.03, 0.15);
        this.tone(out, "square", 1200, 600, t + 0.09, 0.03, 0.12);
        break;
      case "splat":
        this.burst(out, t, 0.22, 0.4, "lowpass", 1200, 300);
        this.tone(out, "sine", 260, 70, t, 0.2, 0.3);
        break;
      case "glitch":
        for (let i = 0; i < 9; i++) {
          this.tone(out, "square", 200 + Math.random() * 2200, 100 + Math.random() * 1500, t + i * 0.045, 0.04, 0.12, 3000);
          if (i % 3 === 0) this.burst(out, t + i * 0.045, 0.05, 0.2, "highpass", 3000, 3000);
        }
        break;
      case "riser":
        this.tone(out, "sawtooth", 60, 900, t, 3.4, 0.25, 900);
        this.burst(out, t, 3.4, 0.35, "bandpass", 200, 5000, 2, 3.2);
        break;
      case "impact":
        this.tone(out, "sine", 90, 28, t, 0.9, 0.9);
        this.burst(out, t, 0.5, 0.7, "lowpass", 3000, 200, 0.7);
        break;
      case "wheels": {
        const n = 26;
        for (let i = 0; i < n; i++) {
          const k = 1 - i / n;
          this.burst(out, t + i * 0.115, 0.1, 0.14 * (0.35 + k), "bandpass", 500, 350, 1.5);
        }
        break;
      }
      case "crack":
        this.burst(out, t, 0.12, 0.8, "highpass", 2500, 2500);
        this.tone(out, "sine", 200, 55, t + 0.02, 0.4, 0.5);
        break;
      case "ding":
        this.tone(out, "sine", 1320, 1320, t, 0.9, 0.25);
        this.tone(out, "sine", 1760, 1760, t + 0.03, 0.8, 0.18);
        break;
      default:
        break;
    }
  }

  private rain(out: AudioNode, from: number, at: (t: number) => number, t0: number, t1: number) {
    if (t1 <= from) return;
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 5200;
    f.Q.value = 0.5;
    const g = ctx.createGain();
    const st = Math.max(t0, from);
    g.gain.setValueAtTime(0.0001, at(st));
    g.gain.linearRampToValueAtTime(0.09, at(st) + 0.5);
    g.gain.setValueAtTime(0.09, at(t1 - 0.6));
    g.gain.linearRampToValueAtTime(0.0001, at(t1));
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(at(st));
    s.stop(at(t1) + 0.1);
  }

  // ---------------------------------------------------------------- music
  private music(out: AudioNode, from: number, at: (t: number) => number) {
    const A = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
    // 0 – 5 : dark crime-thriller bed (low drone + heartbeat + sparse minor plucks)
    if (from < 5) {
      const s = Math.max(0, from);
      this.tone(out, "sawtooth", A(33), A(33), at(s), 5 - s, 0.11, 160);
      for (let t = 0.2; t < 5; t += 0.75) {
        if (t < from) continue;
        this.tone(out, "sine", 70, 38, at(t), 0.22, 0.5);
        this.tone(out, "sine", 70, 38, at(t + 0.2), 0.2, 0.32);
      }
      const seq = [57, 64, 60, 64, 52, 59, 55, 59];
      for (let i = 0; i < 12; i++) {
        const t = 0.4 + i * 0.375;
        if (t < from || t > 5) continue;
        this.tone(out, "triangle", A(seq[i % seq.length]), A(seq[i % seq.length]), at(t), 0.3, 0.1, 1500);
      }
    }
    // 5 – 14.2 : build-up, ostinato speeds up and climbs
    if (from < 14.2) {
      let t = 5;
      let i = 0;
      const arp = [45, 52, 57, 60, 64, 60, 57, 52];
      while (t < 14.2) {
        const k = (t - 5) / 9.2;
        const step = 0.3 - 0.17 * k;
        if (t >= from) {
          const n = arp[i % arp.length] + (k > 0.55 ? 12 : 0) + (k > 0.85 ? 3 : 0);
          this.tone(out, "sawtooth", A(n), A(n), at(t), step * 0.95, 0.045 + 0.08 * k, 1800);
          if (i % 2 === 0) this.tone(out, "sine", 80, 40, at(t), 0.18, 0.3 + 0.35 * k);
        }
        t += step;
        i++;
      }
      if (from < 13.4) this.burst(out, at(Math.max(from, 11.5)), 2.6, 0.18, "bandpass", 300, 4000, 1.5, 2.2);
    }
    // 14.2 – 22 : total silence on purpose (only SFX)
    // 22 – 31.6 : sad violin
    if (from < 31.6) {
      const mel: [number, number, number][] = [
        [74, 0.1, 1.3],
        [77, 1.4, 0.9],
        [76, 2.3, 1.1],
        [74, 3.4, 1.3],
        [72, 4.7, 1.3],
        [70, 6.0, 1.0],
        [69, 7.0, 1.6],
        [65, 8.6, 1.2],
        [67, 9.8, 1.6],
      ];
      for (const [n, st, d] of mel) {
        const t = 22 + st;
        if (t < from - d || t > 31.6) continue;
        this.violin(out, A(n), Math.max(at(t), at(from)), Math.min(d, 31.6 - t));
      }
      for (const [n, st] of [[50, 0], [46, 3.2], [43, 6.4], [45, 9.2]] as const) {
        const t = 22 + st;
        if (t + 3 < from) continue;
        this.tone(out, "sine", A(n), A(n), at(t), 3.3, 0.12);
        this.tone(out, "sine", A(n + 7), A(n + 7), at(t), 3.3, 0.05);
      }
    }
  }

  private violin(out: AudioNode, f: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = f;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.6;
    const lg = ctx.createGain();
    lg.gain.value = f * 0.011;
    lfo.connect(lg);
    lg.connect(o.frequency);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.25);
    g.gain.setValueAtTime(0.11, t + Math.max(0.26, dur - 0.35));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(lp);
    lp.connect(g);
    g.connect(out);
    o.start(t);
    lfo.start(t);
    o.stop(t + dur + 0.05);
    lfo.stop(t + dur + 0.05);
  }
}
