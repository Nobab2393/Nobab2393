import { AEvent, audioEvents } from "./story";
import { hash } from "./math";

/** Procedural WebAudio: music, SFX tied to the picture, and lip-synced character voice blips. */
export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  music!: GainNode;
  sfx!: GainNode;
  voice!: GainNode;
  dest: MediaStreamAudioDestinationNode | null = null;
  noise!: AudioBuffer;
  last = 0;
  musicOn = true;
  sfxOn = true;
  voiceOn = true;

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    this.music = ctx.createGain();
    this.music.gain.value = 0.16;
    this.sfx = ctx.createGain();
    this.sfx.gain.value = 0.9;
    this.voice = ctx.createGain();
    this.voice.gain.value = 0.55;
    this.music.connect(this.master);
    this.sfx.connect(this.master);
    this.voice.connect(this.master);
    this.master.connect(ctx.destination);
    this.dest = ctx.createMediaStreamDestination();
    this.master.connect(this.dest);
    const len = ctx.sampleRate * 1;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  reset(t: number) {
    this.last = t;
  }

  /** schedule everything in [last, tNow+0.18) relative to audio clock */
  tick(tNow: number) {
    if (!this.ctx) return;
    const to = tNow + 0.18;
    const from = Math.max(this.last, tNow - 0.02);
    if (to <= from) return;
    const base = this.ctx.currentTime;
    for (const e of audioEvents(from, to)) {
      const at = base + Math.max(0, e.t - tNow);
      this.play(e, at);
    }
    if (this.musicOn) this.musicSteps(from, to, tNow, base);
    this.last = to;
  }

  private env(g: GainNode, at: number, a: number, peak: number, dur: number) {
    g.gain.cancelScheduledValues(at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + a);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  }
  private osc(type: OscillatorType, f0: number, f1: number, at: number, dur: number, peak: number, out: AudioNode, a = 0.005) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, at);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    this.env(g, at, a, peak, dur);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + dur + 0.05);
  }
  private nz(at: number, dur: number, peak: number, ftype: BiquadFilterType, f0: number, f1: number, out: AudioNode, q = 1) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = ftype;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, at);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), at + dur);
    const g = c.createGain();
    this.env(g, at, 0.004, peak, dur);
    s.connect(f).connect(g).connect(out);
    s.start(at, Math.random() * 0.5);
    s.stop(at + dur + 0.05);
  }

  private play(e: AEvent, at: number) {
    const v = e.v ?? 1;
    const S = this.sfx;
    if (e.kind === "blip") {
      if (!this.voiceOn) return;
      this.blip(e, at);
      return;
    }
    if (!this.sfxOn) return;
    switch (e.kind) {
      case "step":
        this.nz(at, 0.07, 0.22 * v, "lowpass", 700, 200, S);
        this.osc("sine", 120, 55, at, 0.09, 0.3 * v, S);
        break;
      case "punch":
        this.nz(at, 0.14, 0.7, "lowpass", 1800, 200, S);
        this.osc("sine", 260, 40, at, 0.2, 0.9, S);
        break;
      case "whoosh":
        this.nz(at, 0.28, 0.25 * v, "bandpass", 300, 2600, S, 2);
        break;
      case "thud":
        this.osc("sine", 110, 45, at, 0.16, 0.5 * v, S);
        break;
      case "clink":
        this.osc("sine", 2400, 2300, at, 0.18, 0.18, S);
        this.osc("sine", 3300, 3200, at + 0.02, 0.14, 0.12, S);
        break;
      case "chew":
        this.nz(at, 0.1, 0.35, "bandpass", 500, 900, S, 3);
        this.osc("sine", 180, 90, at, 0.08, 0.2, S);
        break;
      case "pull":
        this.nz(at, 0.35, 0.18, "highpass", 2000, 6000, S, 2);
        break;
      case "sting":
        this.osc("sawtooth", 520, 210, at, 0.5, 0.35, S);
        this.osc("square", 780, 300, at, 0.5, 0.15, S);
        break;
      case "clatter":
        for (let i = 0; i < 5; i++) this.osc("sine", 1800 + hash(i) * 1600, 1700 + hash(i) * 1400, at + i * 0.07 + i * i * 0.012, 0.09, 0.18, S);
        break;
      case "stool":
        this.osc("triangle", 240, 120, at, 0.1, 0.5, S);
        this.osc("triangle", 220, 110, at + 0.16, 0.08, 0.4, S);
        this.osc("triangle", 200, 100, at + 0.26, 0.06, 0.25, S);
        break;
      case "bonk":
        this.osc("sine", 420, 160, at, 0.2, 0.6, S);
        this.osc("sine", 1400, 1300, at + 0.05, 0.7, 0.18, S);
        break;
      case "woof":
        this.osc("sawtooth", 260, 140, at, 0.2, 0.3, S);
        this.osc("sawtooth", 240, 120, at + 0.3, 0.2, 0.25, S);
        break;
      case "gasp":
        this.nz(at, 0.3, 0.3, "bandpass", 900, 2400, S, 2);
        break;
      case "gulp":
        this.osc("sine", 260, 90, at, 0.14, 0.45, S);
        break;
      case "doorKick":
        this.nz(at, 0.2, 0.6, "lowpass", 1500, 150, S);
        this.osc("sine", 140, 40, at, 0.25, 0.8, S);
        break;
      case "slam":
        this.nz(at, 0.35, 0.8, "lowpass", 2500, 100, S);
        this.osc("sine", 90, 30, at, 0.45, 1, S);
        break;
      case "giggle":
        for (let i = 0; i < 5; i++) this.osc("triangle", 640 + hash(i + at) * 260, 760 + hash(i) * 200, at + i * 0.11, 0.08, 0.2, this.voice);
        break;
      case "laugh":
        for (let i = 0; i < 6; i++) {
          this.osc("sawtooth", 210 + (i % 2) * 40, 180, at + i * 0.17, 0.12, 0.16, this.voice);
          this.nz(at + i * 0.17, 0.1, 0.1, "bandpass", 900, 1200, this.voice, 2);
        }
        break;
      case "pop":
        this.osc("sine", 900, 200, at, 0.08, 0.5, S);
        break;
      case "bell":
        this.osc("sine", 2200, 2100, at, 0.5, 0.25, S);
        this.osc("sine", 2200, 2100, at + 0.18, 0.5, 0.25, S);
        break;
      case "tada":
        [523, 659, 784, 1047].forEach((f, i) => this.osc("triangle", f, f, at + i * 0.09, 0.5, 0.3, S));
        break;
    }
  }

  private blip(e: AEvent, at: number) {
    const c = this.ctx!;
    const who = e.who ?? "N";
    const base = who === "N" ? 150 : who === "C" ? 128 : 96;
    const shape = e.shape ?? "MID";
    const [f1, f2] = shape === "AA" ? [800, 1250] : shape === "OO" ? [400, 800] : shape === "EE" ? [320, 2300] : [560, 1500];
    const dur = Math.min(0.2, Math.max(0.06, (e.dur ?? 0.1) * 0.95));
    const o = c.createOscillator();
    o.type = "sawtooth";
    const pitch = base * (1 + (hash(at * 31) - 0.5) * 0.18);
    o.frequency.setValueAtTime(pitch, at);
    o.frequency.linearRampToValueAtTime(pitch * (0.92 + hash(at) * 0.12), at + dur);
    const g = c.createGain();
    this.env(g, at, 0.012, who === "N" ? 0.12 : 0.17, dur);
    for (const f of [f1, f2]) {
      const bp = c.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = f;
      bp.Q.value = 5;
      o.connect(bp).connect(g);
    }
    g.connect(this.voice);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  // ---- music: bouncy pizzicato, changes mood with the story ----
  private mood(t: number) {
    if (t < 12) return { bpm: 112, scale: [0, 2, 4, 7, 9], root: 60, bass: [0, 7, 5, 7] };
    if (t < 30) return { bpm: 122, scale: [0, 3, 5, 7, 10], root: 57, bass: [0, 0, 5, 3] };
    if (t < 36) return { bpm: 172, scale: [0, 3, 5, 7, 10], root: 62, bass: [0, 7, 0, 10] };
    if (t < 50) return { bpm: 100, scale: [0, 2, 4, 7, 9], root: 55, bass: [0, 5, 0, 7] };
    return { bpm: 92, scale: [0, 2, 4, 7, 9], root: 60, bass: [0, 5, 7, 0] };
  }
  private musicSteps(from: number, to: number, tNow: number, base: number) {
    const m = this.mood((from + to) / 2);
    const step = 60 / m.bpm / 2;
    const i0 = Math.ceil(from / step);
    for (let i = i0; i * step < to; i++) {
      const t = i * step;
      const at = base + Math.max(0, t - tNow);
      const beat = i % 8;
      const bar = Math.floor(i / 8);
      const hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
      if (beat % 2 === 0) this.osc("triangle", hz(m.root - 12 + m.bass[(bar + beat / 2) % 4 | 0]), hz(m.root - 12 + m.bass[(bar + beat / 2) % 4 | 0]), at, step * 1.6, 0.5, this.music);
      if (hash(i * 1.7 + 3) > 0.3) {
        const n = m.scale[Math.floor(hash(i * 3.1) * m.scale.length)] + (hash(i) > 0.7 ? 12 : 0);
        this.osc("square", hz(m.root + 12 + n), hz(m.root + 12 + n) * 0.995, at, step * 0.9, 0.16, this.music);
      }
      if (beat % 2 === 1) this.nz(at, 0.04, 0.18, "highpass", 6000, 6000, this.music);
    }
  }
}
