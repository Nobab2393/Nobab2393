import type { Mood, Sfx, Speaker } from "./anim";
import { clamp } from "./anim";

const PITCH: Record<Speaker, number> = {
  doom: 0.55, peter: 1.35, strange: 1.05, tony: 0.9, narrator: 0.85,
};
const RATE: Record<Speaker, number> = {
  doom: 0.86, peter: 1.12, strange: 0.96, tony: 0.98, narrator: 0.94,
};

export class AudioEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  fx: GainNode | null = null;
  music: GainNode | null = null;
  voiceBus: GainNode | null = null;
  muted = false;
  private noise: AudioBuffer | null = null;
  private bedStop: (() => void) | null = null;
  private mood: Mood = "none";
  voiceName: string | null = null;
  hasBangla = false;
  private utter: SpeechSynthesisUtterance | null = null;
  private curLine = -1;

  init() {
    if (this.ctx) return;
    const C = window.AudioContext || (window as any).webkitSpeechRecognition;
    const ctx: AudioContext = new (C as typeof AudioContext)();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(ctx.destination);
    this.fx = ctx.createGain();
    this.fx.gain.value = 0.75;
    this.fx.connect(this.master);
    this.music = ctx.createGain();
    this.music.gain.value = 0.34;
    this.music.connect(this.master);
    this.voiceBus = ctx.createGain();
    this.voiceBus.gain.value = 1;
    this.voiceBus.connect(this.master);
    // noise buffer
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    this.pickVoice();
  }

  resume() { this.ctx?.resume(); }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(m ? 0 : 0.9, this.ctx.currentTime + 0.12);
    }
    if (m) this.stopVoice();
  }

  private pickVoice() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const load = () => {
      const vs = window.speechSynthesis.getVoices();
      const bn = vs.find((v) => /^bn/i.test(v.lang)) || vs.find((v) => /bengali/i.test(v.name));
      if (bn) { this.voiceName = bn.name; this.hasBangla = true; }
      else {
        const hi = vs.find((v) => /^hi/i.test(v.lang)) || vs.find((v) => /^en-IN/i.test(v.lang));
        this.voiceName = hi ? hi.name : (vs[0]?.name ?? null);
        this.hasBangla = false;
      }
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }

  // ───────── VO ─────────
  /** লাইন বদলালে ডাকো; who/text null = চুপ */
  setLine(idx: number, who: Speaker | null, text = "", dur = 3) {
    if (idx === this.curLine) return;
    this.curLine = idx;
    this.stopVoice();
    if (who === null) return;
    const clean = text.replace(/\[\[|\]\]/g, "");
    if (this.hasBangla && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(clean);
      u.pitch = PITCH[who];
      u.rate = clamp((clean.length / Math.max(1.2, dur)) / 13, 0.72, 1.5) * RATE[who];
      u.volume = 1;
      if (this.voiceName) {
        const v = window.speechSynthesis.getVoices().find((x) => x.name === this.voiceName);
        if (v) u.voice = v;
      }
      this.utter = u;
      window.speechSynthesis.speak(u);
    } else {
      this.murmur(clean, dur, PITCH[who]);
    }
  }

  stopVoice() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    this.utter = null;
  }

  /** বাংলা TTS না থাকলে: ফর্ম্যান্ট-মারমার (কথার ছন্দ, পিচ আলাদা) */
  private murmur(text: string, dur: number, pitch: number) {
    const ctx = this.ctx;
    if (!ctx || !this.voiceBus || !this.noise) return;
    const syllables = Math.max(2, Math.round(text.length / 4));
    const step = clamp(dur / syllables, 0.07, 0.18);
    const base = 120 * pitch;
    for (let i = 0; i < syllables; i++) {
      const t = ctx.currentTime + i * step;
      if (t > ctx.currentTime + dur) break;
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      const f0 = base * (i % 3 === 0 ? 1.08 : i % 3 === 1 ? 0.94 : 1);
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f0 * 0.92, t + step * 0.9);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + step * 0.95);
      const f1 = ctx.createBiquadFilter();
      f1.type = "bandpass";
      f1.frequency.value = 420 + (i % 4) * 190;
      f1.Q.value = 5;
      const f2 = ctx.createBiquadFilter();
      f2.type = "bandpass";
      f2.frequency.value = 1500 + (i % 3) * 420;
      f2.Q.value = 6;
      const mix = ctx.createGain();
      mix.gain.value = 0.6;
      o.connect(f1).connect(g);
      o.connect(f2).connect(mix).connect(g);
      g.connect(this.voiceBus);
      o.start(t);
      o.stop(t + step + 0.02);
    }
  }

  // ───────── SFX ─────────
  sfx(k: Sfx) {
    const ctx = this.ctx, fx = this.fx;
    if (!ctx || !fx || !this.noise) return;
    const now = ctx.currentTime;
    const N = (d = 0.3, type: BiquadFilterType = "bandpass", f = 1200, q = 1, gain = 0.5) => {
      const s = ctx.createBufferSource();
      s.buffer = this.noise!;
      s.loop = true;
      const b = ctx.createBiquadFilter();
      b.type = type; b.frequency.value = f; b.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(gain, now + Math.min(0.02, d * 0.3));
      g.gain.exponentialRampToValueAtTime(0.001, now + d);
      s.connect(b).connect(g).connect(fx);
      s.start(now); s.stop(now + d + 0.05);
      return { s, b, g };
    };
    const T = (f0: number, f1: number, d: number, type: OscillatorType = "sine", gain = 0.4) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, now);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + d);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, now + d);
      o.connect(g).connect(fx);
      o.start(now); o.stop(now + d + 0.02);
    };
    switch (k) {
      case "tick": N(0.035, "highpass", 2600, 1, 0.5); T(1800, 900, 0.04, "square", 0.06); break;
      case "clank": T(320, 240, 0.32, "square", 0.16); T(517, 400, 0.22, "triangle", 0.1); N(0.12, "bandpass", 2400, 2, 0.3); break;
      case "crunch": N(0.3, "lowpass", 900, 0.7, 0.7); T(120, 50, 0.25, "sawtooth", 0.2); break;
      case "braam":
        T(58, 44, 2.2, "sawtooth", 0.3); T(87, 62, 2.0, "sawtooth", 0.2); T(29, 24, 2.4, "sine", 0.4);
        break;
      case "boom": T(110, 32, 0.9, "sine", 0.55); N(0.7, "lowpass", 500, 0.6, 0.45); break;
      case "siren": {
        const o = ctx.createOscillator(); o.type = "sawtooth";
        o.frequency.setValueAtTime(420, now);
        for (let i = 0; i < 3; i++) {
          o.frequency.linearRampToValueAtTime(760, now + 0.45 + i * 0.9);
          o.frequency.linearRampToValueAtTime(420, now + 0.9 + i * 0.9);
        }
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(0.1, now + 0.2);
        g.gain.linearRampToValueAtTime(0.0, now + 2.8);
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400;
        o.connect(lp).connect(g).connect(fx); o.start(now); o.stop(now + 3);
        break;
      }
      case "glass": N(0.5, "highpass", 3200, 0.8, 0.32); T(2600, 1400, 0.18, "triangle", 0.07); break;
      case "heartbeat": T(64, 44, 0.28, "sine", 0.6); setTimeout(() => { if (ctx.state === "running") T(58, 40, 0.3, "sine", 0.42); }, 230); break;
      case "whisper": N(1.4, "bandpass", 900, 0.9, 0.16); break;
      case "zap": T(1400, 120, 0.2, "sawtooth", 0.22); N(0.18, "highpass", 2600, 1, 0.22); break;
      case "whoosh": {
        const n = N(0.8, "bandpass", 700, 1.2, 0.3);
        if (n) n.b.frequency.exponentialRampToValueAtTime(4200, now + 0.7);
        break;
      }
      case "mute": if (this.music && this.ctx) this.music.gain.linearRampToValueAtTime(0.0, now + 0.06); break;
      case "unmute": if (this.music && this.ctx) this.music.gain.linearRampToValueAtTime(0.34, now + 0.5); break;
    }
  }

  // ───────── ব্যাকগ্রাউন্ড মিউজিক ─────────
  setMood(m: Mood) {
    if (m === this.mood && this.bedStop) return;
    this.mood = m;
    this.bedStop?.();
    this.bedStop = null;
    const ctx = this.ctx, bus = this.music;
    if (!ctx || !bus) return;
    if (m === "none") { bus.gain.value = 0.34; return; }
    const now = ctx.currentTime;
    const nodes: { stop: () => void }[] = [];
    const osc = (f: number, type: OscillatorType, g0: number, lp = 900) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(g0, now + 1.2);
      const f2 = ctx.createBiquadFilter(); f2.type = "lowpass"; f2.frequency.value = lp;
      o.connect(f2).connect(g).connect(bus); o.start(now);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12 + Math.random() * 0.1;
      const lg = ctx.createGain(); lg.gain.value = lp * 0.35;
      lfo.connect(lg).connect(f2.frequency); lfo.start(now);
      nodes.push({ stop: () => { o.stop(now + 0.5); lfo.stop(now + 0.5); } });
      return o;
    };
    if (m === "dark") { osc(55, "sawtooth", 0.22, 420); osc(82.5, "sine", 0.16, 600); osc(110, "triangle", 0.1, 500); }
    if (m === "tragic") { osc(146.8, "triangle", 0.16, 1200); osc(220, "sine", 0.1, 1400); osc(174.6, "sine", 0.08, 1000); }
    if (m === "cyber") { osc(65.4, "sawtooth", 0.2, 700); osc(130.8, "square", 0.05, 1600); }
    if (m === "tense") { osc(49, "sawtooth", 0.24, 380); osc(73.4, "triangle", 0.12, 600); }
    // pulse (tick bed)
    const pulse = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(); o.type = "square";
      const f = m === "cyber" ? 220 : m === "tense" ? 165 : 98;
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.09);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.12);
      o.connect(g).connect(bus); o.start(t); o.stop(t + 0.14);
    }, 500);
    this.bedStop = () => { window.clearInterval(pulse); nodes.forEach((n) => n.stop()); };
  }
}

export const audio = new AudioEngine();
