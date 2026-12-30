import type { Runtime } from "./episode";
import { fieldFootsteps } from "./scenes/field";
import { icuFootsteps, ECG_PERIOD } from "./scenes/icu";
import { splitFootsteps } from "./scenes/split";

export interface Sfx {
  t: number;
  type: string;
  v?: number;
}

export function buildSfx(rt: Runtime): Sfx[] {
  const s: Sfx[] = [];
  const ev = rt.ev;
  s.push({ t: 0.05, type: "sting" });
  if (ev("lightning") > 0) s.push({ t: ev("lightning"), type: "thunder" });
  for (const t of fieldFootsteps(rt)) s.push({ t, type: "step", v: 0.7 });
  for (const t of icuFootsteps()) s.push({ t, type: "step", v: 0.3 });
  for (const t of splitFootsteps()) s.push({ t, type: "step", v: 0.5 });
  const th = ev("thump");
  if (th > 0) {
    for (let i = 0; i < 4; i++) s.push({ t: th + 0.03 * i, type: "thud", v: 0.8 });
    for (let t = th; t < 14.1; t += 0.5) s.push({ t, type: "revbeep" });
    s.push({ t: th - 1.9, type: "brake" });
  }
  if (ev("brick") > 0) s.push({ t: ev("brick"), type: "tap", v: 1 });
  const b = ev("bonk");
  if (b > 0) {
    s.push({ t: b, type: "slap" });
    s.push({ t: b + 0.05, type: "boing" });
    s.push({ t: b + 0.12, type: "slap", v: 0.6 });
  }
  for (let t = 15.4; t < 20; t += ECG_PERIOD) s.push({ t: t + 0.27 * ECG_PERIOD, type: "beep" });
  for (const t of [23.9, 28.4, 31.0]) s.push({ t, type: "ding" });
  s.push({ t: 24.9, type: "slapfish" });
  s.push({ t: 25.3, type: "cash" });
  const sip = ev("sip");
  if (sip > 0) for (let i = 0; i < 3; i++) s.push({ t: sip + 0.4 + i * 1.35, type: "slurp" });
  for (let t = 27.7; t < 31.2; t += 0.11 + ((t * 7) % 0.07)) s.push({ t, type: "key", v: 0.5 });
  s.push({ t: 31.6, type: "notify" });
  for (let i = 0; i < 5; i++) s.push({ t: 31.9 + i * 0.35, type: "pop", v: 0.4 });
  s.push({ t: 14.14, type: "thud", v: 0.5 });
  s.push({ t: rt.ep.duration - 3.2, type: "pop", v: 0.8 });
  if (ev("rimshot") > 0) s.push({ t: ev("rimshot"), type: "rimshot" });
  return s.filter((x) => x.t >= 0);
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  dest!: MediaStreamAudioDestinationNode;
  private session: GainNode | null = null;
  private timers: number[] = [];
  private noiseBuf!: AudioBuffer;
  voiceFile: AudioBuffer | null = null;
  private src: AudioBufferSourceNode | null = null;
  voiceOn = true;
  voiceName = "";
  rate = 1;

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.ctx.destination);
    this.master.connect(this.dest);
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  async loadVoiceFile(f: File) {
    this.init();
    const buf = await f.arrayBuffer();
    this.voiceFile = await this.ctx!.decodeAudioData(buf);
  }

  stop() {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    try {
      this.src?.stop();
    } catch {}
    this.src = null;
    if (this.session && this.ctx) {
      const s = this.session;
      s.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      setTimeout(() => s.disconnect(), 200);
    }
    this.session = null;
  }

  private osc(g: GainNode, type: OscillatorType, f0: number, f1: number, t0: number, dur: number, vol: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const e = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    e.gain.setValueAtTime(0.0001, t0);
    e.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    e.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(e).connect(g);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  private noise(g: GainNode, t0: number, dur: number, vol: number, filt: BiquadFilterType, f0: number, f1 = f0, q = 1) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = filt;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const e = c.createGain();
    e.gain.setValueAtTime(vol, t0);
    e.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(e).connect(g);
    s.start(t0, Math.random());
    s.stop(t0 + dur + 0.05);
  }

  private play(g: GainNode, x: Sfx, t0: number) {
    const v = x.v ?? 1;
    switch (x.type) {
      case "step":
        this.noise(g, t0, 0.07, 0.35 * v, "lowpass", 700, 200);
        this.osc(g, "sine", 110, 50, t0, 0.09, 0.25 * v);
        break;
      case "thud":
        this.osc(g, "sine", 90, 38, t0, 0.35, 0.7 * v);
        this.noise(g, t0, 0.18, 0.5 * v, "lowpass", 500, 120);
        break;
      case "slap":
        this.noise(g, t0, 0.1, 0.9 * v, "bandpass", 2200, 900, 1.2);
        this.osc(g, "square", 300, 90, t0, 0.08, 0.25 * v);
        break;
      case "boing":
        this.osc(g, "sine", 220, 620, t0, 0.18, 0.35);
        this.osc(g, "sine", 620, 180, t0 + 0.18, 0.3, 0.35);
        break;
      case "thunder":
        this.noise(g, t0, 0.2, 0.9, "highpass", 3000, 1500);
        this.noise(g, t0 + 0.05, 2.6, 1.0, "lowpass", 260, 60);
        this.osc(g, "sine", 60, 28, t0 + 0.1, 1.6, 0.5);
        break;
      case "sting":
        [0, 0.14, 0.28].forEach((d, i) => this.osc(g, "sawtooth", 330 * [1, 1.5, 2][i], 330 * [1, 1.5, 2][i], t0 + d, 0.16, 0.18));
        this.noise(g, t0, 0.5, 0.2, "highpass", 4000, 8000);
        break;
      case "beep":
        this.osc(g, "sine", 1000, 1000, t0, 0.11, 0.22);
        break;
      case "revbeep":
        this.osc(g, "square", 1100, 1100, t0, 0.22, 0.09);
        break;
      case "ding":
        this.osc(g, "sine", 1760, 1750, t0, 0.7, 0.16);
        this.osc(g, "sine", 2640, 2600, t0, 0.5, 0.08);
        break;
      case "brake":
        this.osc(g, "sawtooth", 1900, 700, t0, 0.9, 0.05);
        this.noise(g, t0, 0.9, 0.18, "bandpass", 3000, 1200, 3);
        break;
      case "tap":
        this.osc(g, "triangle", 260, 120, t0, 0.12, 0.5);
        break;
      case "slapfish":
        this.noise(g, t0, 0.12, 0.7, "bandpass", 900, 400, 2);
        break;
      case "cash":
        this.noise(g, t0, 0.3, 0.3, "highpass", 4000, 6000);
        break;
      case "slurp":
        this.noise(g, t0, 0.55, 0.3, "bandpass", 700, 1600, 4);
        break;
      case "key":
        this.noise(g, t0, 0.03, 0.4 * v, "highpass", 4500, 5000);
        break;
      case "notify":
        this.osc(g, "sine", 880, 880, t0, 0.15, 0.25);
        this.osc(g, "sine", 1320, 1320, t0 + 0.12, 0.3, 0.25);
        break;
      case "pop":
        this.osc(g, "sine", 500, 1000, t0, 0.09, 0.4 * v);
        break;
      case "rimshot":
        this.noise(g, t0, 0.12, 0.8, "bandpass", 1800, 1200, 1);
        this.osc(g, "sine", 160, 60, t0, 0.14, 0.7);
        this.noise(g, t0 + 0.22, 0.12, 0.8, "bandpass", 1800, 1200, 1);
        this.osc(g, "sine", 160, 60, t0 + 0.22, 0.14, 0.7);
        this.noise(g, t0 + 0.55, 0.9, 0.5, "highpass", 6000, 3000);
        break;
    }
  }

  private bed(g: GainNode, rt: Runtime, from: number, t0: number) {
    const c = this.ctx!;
    const at = (t: number) => t0 + (t - from);
    const loop = (a: number, b: number, vol: number, filt: BiquadFilterType, f: number, q = 0.7, lfo = 0) => {
      if (b < from) return;
      const s = c.createBufferSource();
      s.buffer = this.noiseBuf;
      s.loop = true;
      const bf = c.createBiquadFilter();
      bf.type = filt;
      bf.frequency.value = f;
      bf.Q.value = q;
      const e = c.createGain();
      const A = Math.max(a, from);
      e.gain.setValueAtTime(0, at(A));
      e.gain.linearRampToValueAtTime(vol, at(A) + 0.3);
      e.gain.setValueAtTime(vol, at(b) - 0.3);
      e.gain.linearRampToValueAtTime(0, at(b));
      if (lfo) {
        const l = c.createOscillator();
        const lg = c.createGain();
        l.frequency.value = lfo;
        lg.gain.value = vol * 0.5;
        l.connect(lg).connect(e.gain);
        l.start(at(A));
        l.stop(at(b));
      }
      s.connect(bf).connect(e).connect(g);
      s.start(at(A));
      s.stop(at(b) + 0.1);
    };
    for (const s of rt.ep.shots) {
      if (s.scene === "studio" || s.scene === "closeup") loop(s.start, s.end, 0.05, "bandpass", 5000, 0.5);
      if (s.scene === "icu") loop(s.start, s.end, 0.07, "bandpass", 4500, 0.4);
      if (s.scene === "split") loop(s.start, s.end, 0.1, "bandpass", 500, 0.8, 0.6);
      if (s.scene === "field") loop(s.start, s.end, 0.08, "bandpass", 900, 0.5, 0.4);
    }
    // fan hum
    const o = c.createOscillator();
    const og = c.createGain();
    o.type = "sine";
    o.frequency.value = 62;
    og.gain.value = 0.02;
    o.connect(og).connect(g);
    o.start(t0);
    o.stop(at(rt.ep.duration));
  }

  private music(g: GainNode, rt: Runtime, from: number, t0: number) {
    const bpm = 104;
    const beat = 60 / bpm;
    const bass = [55, 55, 65.4, 82.4, 55, 55, 73.4, 65.4];
    const dur = rt.ep.duration;
    const hot = (t: number) => (t > 11 && t < 14.2 ? 1.9 : t > 3 && t < 8.7 ? 1.5 : t > 33 ? 1.3 : 1);
    for (let i = 0; i * beat < dur; i++) {
      const tt = i * beat;
      if (tt < from - 0.05) continue;
      const w = t0 + (tt - from);
      const k = hot(tt);
      if (i % 2 === 0) this.osc(g, "sawtooth", bass[(i / 2) % bass.length | 0], bass[(i / 2) % bass.length | 0], w, beat * 0.9, 0.045 * k);
      this.noise(g, w + beat * 0.5, 0.05, 0.035 * k, "highpass", 7000, 7000);
      if (i % 4 === 0) {
        [220, 261.6, 329.6].forEach((f) => this.osc(g, "triangle", f, f, w, beat * 1.6, 0.018 * k));
      }
      if (i % 4 === 2) this.osc(g, "sine", 70, 40, w, 0.2, 0.08 * k);
    }
  }

  start(rt: Runtime, from: number) {
    this.init();
    const c = this.ctx!;
    if (c.state === "suspended") c.resume();
    this.stop();
    const g = c.createGain();
    g.gain.value = 1;
    g.connect(this.master);
    this.session = g;
    const t0 = c.currentTime + 0.05;
    this.music(g, rt, from, t0);
    this.bed(g, rt, from, t0);
    for (const x of buildSfx(rt)) if (x.t >= from) this.play(g, x, t0 + (x.t - from));
    if (this.voiceFile) {
      const s = c.createBufferSource();
      s.buffer = this.voiceFile;
      s.connect(g);
      s.start(t0, from);
      this.src = s;
    } else if (this.voiceOn && "speechSynthesis" in window) this.speak(rt, from);
  }

  private speak(rt: Runtime, from: number) {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices();
    const v = voices.find((x) => x.name === this.voiceName) ?? voices.find((x) => /^bn/i.test(x.lang)) ?? null;
    for (const l of rt.lines) {
      if (l.end < from) continue;
      const delay = Math.max(0, (l.start - from) * 1000);
      const id = window.setTimeout(() => {
        const u = new SpeechSynthesisUtterance(l.text.replace(/[—'"]/g, ", "));
        u.lang = "bn-BD";
        if (v) u.voice = v;
        const est = l.lip.total * 0.095;
        u.rate = Math.min(2, Math.max(0.8, (est / Math.max(0.5, l.end - l.start)) * this.rate));
        u.pitch = l.speaker === "worker" ? 1.25 : l.emotion === "angry" ? 0.9 : 1;
        synth.cancel();
        synth.speak(u);
      }, delay);
      this.timers.push(id);
    }
  }
}
