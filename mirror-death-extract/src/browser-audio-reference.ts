// Procedural horror sound (WebAudio) + optional Bangla TTS voices (browser speechSynthesis).
import { Line, Sfx, clamp } from "./core";
import { Timeline } from "./script";

export class AudioEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  dest: MediaStreamAudioDestinationNode | null = null;
  private sess: GainNode | null = null;
  private sources: (AudioScheduledSourceNode | { stop: () => void })[] = [];
  private noise: AudioBuffer | null = null;

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.dest);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  async resume() {
    this.init();
    if (this.ctx && this.ctx.state !== "running") await this.ctx.resume();
  }

  stream(): MediaStream | null {
    return this.dest ? this.dest.stream : null;
  }

  stop() {
    for (const s of this.sources) {
      try {
        (s as AudioScheduledSourceNode).stop();
      } catch {
        /* already stopped */
      }
    }
    this.sources = [];
    if (this.sess) {
      try {
        this.sess.gain.cancelScheduledValues(0);
        this.sess.disconnect();
      } catch {
        /* ignore */
      }
      this.sess = null;
    }
  }

  private osc(type: OscillatorType, f: number, out: AudioNode, when: number, stopAt: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, when);
    o.connect(out);
    o.start(when);
    o.stop(stopAt);
    this.sources.push(o);
    return o;
  }

  private noiseSrc(out: AudioNode, when: number, dur: number) {
    const c = this.ctx!;
    const n = c.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    n.connect(out);
    n.start(when, Math.random());
    n.stop(when + dur + 0.05);
    this.sources.push(n);
    return n;
  }

  private env(g: GainNode, when: number, peak: number, atk: number, dur: number, rel: number) {
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(peak, when + atk);
    g.gain.setValueAtTime(peak, when + Math.max(atk, dur - rel));
    g.gain.linearRampToValueAtTime(0, when + dur);
  }

  private burst(when: number, dur: number, type: BiquadFilterType, freq: number, q: number, peak: number, atk = 0.005, rel = dur * 0.7) {
    const c = this.ctx!;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    f.connect(g);
    g.connect(this.sess!);
    this.env(g, when, peak, atk, dur, rel);
    this.noiseSrc(f, when, dur);
    return f;
  }

  private playSfx(s: Sfx, when: number) {
    const c = this.ctx!;
    const out = this.sess!;
    switch (s.kind) {
      case "crack": {
        [0, 0.07, 0.13, 0.2].forEach((d, i) => this.burst(when + d, 0.05, "highpass", 1100 + i * 300, 1, 0.9));
        const g = c.createGain();
        g.connect(out);
        this.env(g, when, 0.9, 0.005, 0.4, 0.35);
        const o = this.osc("sine", 110, g, when, when + 0.45);
        o.frequency.exponentialRampToValueAtTime(38, when + 0.35);
        break;
      }
      case "stab": {
        const f = c.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 700;
        const g = c.createGain();
        f.connect(g);
        g.connect(out);
        this.env(g, when, 0.34, 0.01, 0.9, 0.8);
        const o = this.osc("sawtooth", 98, f, when, when + 0.95);
        o.frequency.exponentialRampToValueAtTime(49, when + 0.8);
        this.osc("sawtooth", 103.5, f, when, when + 0.95);
        break;
      }
      case "gulp": {
        const g = c.createGain();
        g.connect(out);
        this.env(g, when, 0.16, 0.01, 0.16, 0.12);
        const o = this.osc("sine", 240, g, when, when + 0.2);
        o.frequency.exponentialRampToValueAtTime(110, when + 0.15);
        this.burst(when, 0.05, "bandpass", 900, 2, 0.12);
        break;
      }
      case "rope": {
        const d = s.dur ?? 0.7;
        for (let i = 0; i < 6; i++) this.burst(when + (i * d) / 6, d / 6, "bandpass", 1500 + (i % 3) * 500, 0.9, 0.16, 0.01, 0.1);
        break;
      }
      case "burn": {
        const d = s.dur ?? 3;
        this.burst(when, d, "highpass", 2600, 0.6, 0.14, 0.2, 1.4);
        for (let i = 0; i < 16; i++) this.burst(when + Math.random() * d, 0.03, "highpass", 900 + Math.random() * 2000, 1, 0.35);
        break;
      }
      case "whoosh": {
        const f = this.burst(when, 0.7, "bandpass", 3200, 1.2, 0.34, 0.02, 0.6);
        f.frequency.setValueAtTime(3200, when);
        f.frequency.exponentialRampToValueAtTime(260, when + 0.6);
        break;
      }
      case "whisper": {
        const d = s.dur ?? 1.4;
        const f = this.burst(when, d, "bandpass", 3600, 1.4, 0.1, 0.1, 0.5);
        const lfo = c.createOscillator();
        lfo.frequency.value = 6;
        const lg = c.createGain();
        lg.gain.value = 900;
        lfo.connect(lg);
        lg.connect(f.frequency);
        lfo.start(when);
        lfo.stop(when + d);
        this.sources.push(lfo);
        break;
      }
      case "screech": {
        const d = s.dur ?? 1.4;
        const g = c.createGain();
        const hp = c.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 700;
        hp.connect(g);
        g.connect(out);
        this.env(g, when, 0.17, 0.03, d, d * 0.5);
        for (const [f0, f1] of [
          [1568, 2349],
          [1661, 2489],
          [784, 1175],
        ]) {
          const o = this.osc("sawtooth", f0, hp, when, when + d + 0.05);
          o.frequency.exponentialRampToValueAtTime(f1, when + d * 0.8);
          const vib = c.createOscillator();
          vib.frequency.value = 9;
          const vg = c.createGain();
          vg.gain.value = 24;
          vib.connect(vg);
          vg.connect(o.frequency);
          vib.start(when);
          vib.stop(when + d + 0.05);
          this.sources.push(vib);
        }
        break;
      }
      case "thud": {
        const g = c.createGain();
        g.connect(out);
        this.env(g, when, 0.8, 0.004, 0.35, 0.3);
        const o = this.osc("sine", 90, g, when, when + 0.4);
        o.frequency.exponentialRampToValueAtTime(30, when + 0.3);
        this.burst(when, 0.12, "lowpass", 400, 1, 0.5);
        break;
      }
      default:
        break;
    }
  }

  // Schedule the whole timeline starting from time `from` (seconds into the video)
  start(tl: Timeline, from: number, volume = 1) {
    this.init();
    this.stop();
    const c = this.ctx!;
    const t0 = c.currentTime + 0.06;
    const at = (t: number) => t0 + (t - from);
    const end = at(tl.duration) + 0.5;
    this.sess = c.createGain();
    this.sess.gain.value = volume;
    this.sess.connect(this.master!);

    // music bed: low devilish drone + dissonant pad, kept under the voices
    const bed = c.createGain();
    bed.gain.value = 0.17;
    bed.connect(this.sess);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 220;
    lp.connect(bed);
    this.osc("sawtooth", 55, lp, t0, end);
    this.osc("sawtooth", 58.3, lp, t0, end);
    const pad = c.createGain();
    pad.gain.value = 0.035;
    pad.connect(this.sess);
    this.osc("sine", 233.1, pad, t0, end);
    this.osc("sine", 220, pad, t0, end);
    const trem = c.createOscillator();
    trem.frequency.value = 0.22;
    const tg = c.createGain();
    tg.gain.value = 0.03;
    trem.connect(tg);
    tg.connect(pad.gain);
    trem.start(t0);
    trem.stop(end);
    this.sources.push(trem);

    // mute windows (audio ducks to silence, then the jump-scare lands)
    for (const [a, b] of tl.mute) {
      if (b < from) continue;
      this.sess.gain.setValueAtTime(volume, at(Math.max(from, a)) - 0.03);
      this.sess.gain.linearRampToValueAtTime(0, at(Math.max(from, a)));
      this.sess.gain.setValueAtTime(0, at(b) - 0.001);
      this.sess.gain.setValueAtTime(volume, at(b));
    }

    // ticking clock
    if (tl.ticks) {
      const [a, b] = tl.ticks;
      for (let t = Math.max(a, from); t < b; t += 0.5) {
        const g = c.createGain();
        g.connect(this.sess);
        const k = Math.round((t - a) / 0.5) % 2;
        this.env(g, at(t), 0.12, 0.002, 0.05, 0.04);
        this.osc("triangle", k ? 1250 : 1700, g, at(t), at(t) + 0.06);
      }
    }
    // heavy breathing
    if (tl.breath) {
      const [a, b] = tl.breath;
      for (let t = Math.max(a, from); t < b; t += 2.4) {
        for (const [d, f0, f1] of [
          [0, 500, 1300],
          [1.15, 1200, 450],
        ] as number[][]) {
          const f = this.burst(at(t + d), 0.95, "bandpass", f0, 0.8, 0.07, 0.4, 0.45);
          f.frequency.setValueAtTime(f0, at(t + d));
          f.frequency.linearRampToValueAtTime(f1, at(t + d) + 0.9);
        }
      }
    }
    for (const s of tl.sfx) if (s.t >= from - 0.05) this.playSfx(s, at(Math.max(s.t, from)));
  }
}

// ───────── TTS (voice-over) ─────────
export function banglaVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const vs = window.speechSynthesis.getVoices();
  return vs.find((v) => v.lang.toLowerCase().startsWith("bn")) ?? vs.find((v) => /bangla|bengali/i.test(v.name)) ?? null;
}

export class VoicePlayer {
  private timers: number[] = [];
  enabled = true;

  stop() {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers = [];
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  private speak(l: Line) {
    const v = banglaVoice();
    if (!v) return;
    const text = (l.say ?? l.text).replace(/\*/g, "").replace(/[\[\]]/g, "");
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v;
    u.lang = v.lang;
    const secs = Math.max(0.5, l.end - l.start);
    u.rate = clamp(Array.from(text).length / (secs * 13), 0.7, 1.7);
    if (l.speaker === "shayan") {
      u.pitch = 1.05;
      u.volume = 1;
    } else if (l.mood === "creep") {
      u.pitch = 0.3;
      u.volume = 0.65;
    } else if (l.mood === "whisper") {
      u.pitch = 0.5;
      u.volume = 0.75;
    } else {
      u.pitch = 0.6;
      u.volume = 1;
    }
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  start(tl: Timeline, from: number) {
    this.stop();
    if (!this.enabled || !banglaVoice()) return;
    for (const l of tl.lines) {
      if (l.end < from) continue;
      const ms = Math.max(0, (l.start - from) * 1000);
      this.timers.push(window.setTimeout(() => this.speak(l), ms));
    }
  }
}
