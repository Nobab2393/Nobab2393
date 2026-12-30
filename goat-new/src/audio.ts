/* Procedural sound: SFX, ambience, light music, voice-over (Web Speech) */
export type AmbientKind = "haat" | "office" | "tea" | "bus" | "studio" | "dark" | "none" | "phone";

class AudioEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  musicGain: GainNode | null = null;
  ambGain: GainNode | null = null;
  ambFilter: BiquadFilterNode | null = null;
  humGain: GainNode | null = null;
  noiseBuf: AudioBuffer | null = null;
  dest: MediaStreamAudioDestinationNode | null = null;
  muted = false;
  voEnabled = true;
  voice: SpeechSynthesisVoice | null = null;
  voiceFound = false;
  lastStep = new Map<string, number>();
  lastBeat = -1;
  currentVO = -1;

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(ctx.destination);
    this.dest = ctx.createMediaStreamDestination();
    this.master.connect(this.dest);
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.1;
    this.musicGain.connect(this.master);
    // noise buffer
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    this.ambFilter = ctx.createBiquadFilter();
    this.ambFilter.type = "bandpass";
    this.ambFilter.frequency.value = 800;
    this.ambFilter.Q.value = 0.6;
    this.ambGain = ctx.createGain();
    this.ambGain.gain.value = 0;
    src.connect(this.ambFilter).connect(this.ambGain).connect(this.master);
    src.start();
    const hum = ctx.createOscillator();
    hum.type = "sawtooth";
    hum.frequency.value = 58;
    const hf = ctx.createBiquadFilter();
    hf.type = "lowpass";
    hf.frequency.value = 180;
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0;
    hum.connect(hf).connect(this.humGain).connect(this.master);
    hum.start();
    this.loadVoice();
  }
  loadVoice() {
    if (typeof speechSynthesis === "undefined") return;
    const pick = () => {
      const vs = speechSynthesis.getVoices();
      const bn = vs.find((v) => /^bn/i.test(v.lang)) || vs.find((v) => /bengali|bangla/i.test(v.name));
      this.voice = bn || null;
      this.voiceFound = !!bn;
    };
    pick();
    speechSynthesis.onvoiceschanged = pick;
  }
  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
    if (m && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }
  ambient(kind: AmbientKind) {
    if (!this.ctx || !this.ambGain || !this.ambFilter || !this.humGain) return;
    const t = this.ctx.currentTime;
    const cfg: Record<AmbientKind, [number, number, number]> = {
      haat: [900, 0.16, 0.0], office: [300, 0.025, 0.05], tea: [1100, 0.1, 0.0], bus: [260, 0.1, 0.05], studio: [500, 0.03, 0.04], dark: [180, 0.01, 0.02], none: [600, 0, 0], phone: [700, 0.02, 0],
    };
    const [f, g, h] = cfg[kind];
    this.ambFilter.frequency.setTargetAtTime(f, t, 0.3);
    this.ambGain.gain.setTargetAtTime(g, t, 0.3);
    this.humGain.gain.setTargetAtTime(h, t, 0.3);
  }
  private env(g: GainNode, t: number, a: number, d: number, peak: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  private tone(type: OscillatorType, f0: number, f1: number, a: number, d: number, vol: number, delay = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d);
    const g = ctx.createGain();
    this.env(g, t, a, d, vol);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + a + d + 0.05);
  }
  private noise(dur: number, f: number, q: number, vol: number, type: BiquadFilterType = "bandpass", delay = 0, a = 0.005) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.frequency.value = f;
    flt.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t, a, dur, vol);
    s.connect(flt).connect(g).connect(this.master!);
    s.start(t, Math.random());
    s.stop(t + dur + a + 0.05);
  }
  step(key: string, idx: number, vol = 0.22) {
    if (!this.ctx) return;
    if (this.lastStep.get(key) === idx) return;
    const had = this.lastStep.has(key);
    this.lastStep.set(key, idx);
    if (!had) return;
    this.sfx("step", vol);
  }
  sfx(name: string, vol = 0.5) {
    if (!this.ctx || !this.master || this.muted) return;
    const v = vol;
    switch (name) {
      case "bleat": {
        const ctx = this.ctx;
        const t = ctx.currentTime;
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(300, t);
        o.frequency.linearRampToValueAtTime(230, t + 0.9);
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 34;
        const lg = ctx.createGain();
        lg.gain.value = 28;
        lfo.connect(lg).connect(o.frequency);
        const f1 = ctx.createBiquadFilter();
        f1.type = "bandpass";
        f1.frequency.setValueAtTime(900, t);
        f1.frequency.linearRampToValueAtTime(1500, t + 0.5);
        f1.Q.value = 4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + 0.08);
        g.gain.setValueAtTime(v, t + 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        o.connect(f1).connect(g).connect(this.master);
        o.start(t);
        lfo.start(t);
        o.stop(t + 1.2);
        lfo.stop(t + 1.2);
        break;
      }
      case "shutter": this.noise(0.04, 3500, 1, v, "highpass"); this.noise(0.05, 2500, 1, v * 0.8, "highpass", 0.07); break;
      case "ding": this.tone("sine", 1320, 1300, 0.005, 0.5, v * 0.5); this.tone("sine", 1980, 1960, 0.005, 0.35, v * 0.2); break;
      case "notif": this.tone("sine", 988, 980, 0.004, 0.18, v * 0.5); this.tone("sine", 1318, 1300, 0.004, 0.3, v * 0.5, 0.12); break;
      case "bell": this.tone("triangle", 1500, 1480, 0.004, 0.5, v * 0.35); this.tone("sine", 2260, 2240, 0.004, 0.3, v * 0.15); break;
      case "step": this.tone("sine", 120, 55, 0.003, 0.09, v); this.noise(0.04, 900, 1, v * 0.3, "lowpass"); break;
      case "thud": this.tone("sine", 90, 38, 0.004, 0.25, v * 1.3); this.noise(0.12, 300, 1, v * 0.4, "lowpass"); break;
      case "tick": this.noise(0.02, 3200, 3, v * 0.45); break;
      case "tock": this.noise(0.025, 2200, 3, v * 0.4); break;
      case "fly": for (let i = 0; i < 12; i++) this.tone("sawtooth", 170 + (i % 3) * 8, 165, 0.01, 0.12, v * 0.1, i * 0.1); break;
      case "paper": this.noise(0.3, 4000, 0.7, v * 0.4, "highpass", 0, 0.05); break;
      case "flip": this.noise(0.12, 3000, 0.6, v * 0.5, "highpass", 0, 0.01); break;
      case "screw": for (let i = 0; i < 6; i++) this.tone("square", 900 + i * 30, 700 + i * 30, 0.004, 0.05, v * 0.1, i * 0.09); break;
      case "door": this.tone("sine", 140, 50, 0.004, 0.3, v); this.noise(0.1, 500, 1, v * 0.5); break;
      case "lift": this.tone("sine", 880, 880, 0.01, 0.4, v * 0.3); break;
      case "jingle": [523, 659, 784, 1046].forEach((f, i) => this.tone("square", f, f, 0.01, 0.16, v * 0.18, i * 0.14)); break;
      case "sting": this.tone("sawtooth", 98, 92, 0.05, 0.9, v * 0.25); this.tone("sawtooth", 117, 110, 0.05, 0.9, v * 0.2); break;
      case "ooh": this.noise(0.9, 700, 2, v * 0.5, "bandpass", 0, 0.2); this.tone("sine", 260, 210, 0.2, 0.7, v * 0.1); break;
      case "gasp": this.noise(0.35, 1800, 1.5, v * 0.6, "bandpass", 0, 0.08); break;
      case "clink": this.tone("triangle", 2400, 2300, 0.002, 0.2, v * 0.25); break;
      case "whoosh": this.noise(0.4, 1200, 0.8, v * 0.5, "bandpass", 0, 0.15); break;
      case "bus": this.tone("square", 220, 220, 0.02, 0.4, v * 0.12); this.tone("square", 277, 277, 0.02, 0.4, v * 0.12); break;
      case "cha": this.tone("triangle", 1568, 1568, 0.003, 0.12, v * 0.25); this.tone("triangle", 2093, 2093, 0.003, 0.25, v * 0.25, 0.1); break;
      case "pop": this.tone("sine", 600, 1200, 0.003, 0.08, v * 0.5); break;
      case "flash": this.noise(0.08, 5000, 1, v * 0.4, "highpass"); break;
      case "cuff": this.tone("triangle", 1800, 1700, 0.002, 0.15, v * 0.3); this.tone("triangle", 2300, 2200, 0.002, 0.2, v * 0.3, 0.09); break;
      case "melt": this.tone("sine", 600, 150, 0.01, 0.7, v * 0.3); break;
      case "counter": this.tone("square", 1200, 1200, 0.002, 0.03, v * 0.08); break;
      case "unscrew": this.tone("square", 700, 900, 0.004, 0.05, v * 0.1); break;
      case "chew": this.noise(0.06, 500, 2, v * 0.25, "lowpass"); break;
      default: break;
    }
  }
  /** light comedic pizzicato music, driven by timeline time (deterministic) */
  music(g: number, on: boolean, energy: number) {
    if (!this.ctx || !this.musicGain || this.muted) return;
    const bpm = 104;
    const beat = Math.floor((g * bpm) / 60);
    if (beat === this.lastBeat) return;
    if (Math.abs(beat - this.lastBeat) > 3) {
      this.lastBeat = beat;
      return;
    }
    this.lastBeat = beat;
    this.musicGain.gain.setTargetAtTime(on ? 0.1 + energy * 0.07 : 0, this.ctx.currentTime, 0.2);
    if (!on) return;
    const scale = [0, 3, 5, 7, 10, 12, 15];
    const root = 146.8;
    const bar = Math.floor(beat / 4) % 4;
    const bass = [0, -4, -2, -5][bar];
    const f = (n: number) => root * Math.pow(2, n / 12);
    const mk = (freq: number, vol: number, dur: number, type: OscillatorType) => {
      const ctx = this.ctx!;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const gg = ctx.createGain();
      this.env(gg, t, 0.004, dur, vol);
      o.connect(gg).connect(this.musicGain!);
      o.start(t);
      o.stop(t + dur + 0.05);
    };
    if (beat % 2 === 0) mk(f(bass - 12), 0.9, 0.22, "triangle");
    const pat = [0, 2, 4, 2, 3, 5, 4, 1];
    if (energy > 0.2 || beat % 2 === 1) mk(f(scale[pat[beat % 8]] + bass + 12), 0.35, 0.14, "square");
  }
  speak(text: string, rate: number, pitch: number) {
    if (this.muted || !this.voEnabled || typeof speechSynthesis === "undefined") return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/\*/g, ""));
      u.lang = "bn-BD";
      if (this.voice) u.voice = this.voice;
      u.rate = rate;
      u.pitch = pitch;
      u.volume = 1;
      speechSynthesis.speak(u);
    } catch {
      /* ignore */
    }
  }
  cancelSpeech() {
    this.currentVO = -1;
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }
}

export const audio = new AudioEngine();
