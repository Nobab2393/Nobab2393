import { Vis } from "./lipsync";

interface Voice { osc: OscillatorNode; osc2: OscillatorNode; f1: BiquadFilterNode; f2: BiquadFilterNode; g: GainNode; pitch: number }

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  voiceBus!: GainNode;
  dest!: MediaStreamAudioDestinationNode;
  noise!: AudioBuffer;
  voices = new Map<string, Voice>();
  amb: { fan: GainNode; hum: GainNode; street: GainNode } | null = null;
  muted = false;
  lastBeat = -1;
  musicLevel = 0;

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
    this.master.connect(ctx.destination);
    this.dest = ctx.createMediaStreamDestination();
    this.master.connect(this.dest);
    this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.8; this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.32; this.musicBus.connect(this.master);
    this.voiceBus = ctx.createGain(); this.voiceBus.gain.value = 0.5; this.voiceBus.connect(this.master);
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // ambience loops
    const mkLoop = (freq: number, q: number, type: BiquadFilterType, vol: number) => {
      const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(this.master); src.start();
      void vol;
      return g;
    };
    const fan = mkLoop(380, 1.2, "bandpass", 0.05);
    const street = mkLoop(700, 0.5, "lowpass", 0.05);
    const humG = ctx.createGain(); humG.gain.value = 0; humG.connect(this.master);
    const ho = ctx.createOscillator(); ho.type = "sawtooth"; ho.frequency.value = 100;
    const hf = ctx.createBiquadFilter(); hf.type = "lowpass"; hf.frequency.value = 500;
    ho.connect(hf); hf.connect(humG); ho.start();
    this.amb = { fan, hum: humG, street };
    for (const who of ["rafi", "knocker", "interviewer", "extra", "vo"]) this.mkVoice(who, 1);
  }

  private mkVoice(who: string, pitchMul: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator(); osc.type = "sawtooth";
    const osc2 = ctx.createOscillator(); osc2.type = "square";
    const f1 = ctx.createBiquadFilter(); f1.type = "bandpass"; f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter(); f2.type = "bandpass"; f2.Q.value = 6;
    const g = ctx.createGain(); g.gain.value = 0;
    const mix = ctx.createGain(); mix.gain.value = 0.5;
    osc.connect(mix); osc2.connect(mix);
    mix.connect(f1); mix.connect(f2); f1.connect(g); f2.connect(g); g.connect(this.voiceBus);
    osc.start(); osc2.start();
    this.voices.set(who, { osc, osc2, f1, f2, g, pitch: pitchMul });
  }

  setPitch(who: string, p: number) {
    const v = this.voices.get(who);
    if (v) v.pitch = p;
  }

  /** drive a voice each frame from the mouth shape */
  voice(who: string, v: Vis | null, energy: number, base: number, time: number, shaky = 0) {
    const ctx = this.ctx;
    const vo = this.voices.get(who);
    if (!ctx || !vo) return;
    const now = ctx.currentTime;
    if (!v || this.muted) {
      vo.g.gain.setTargetAtTime(0, now, 0.02);
      return;
    }
    const wob = 1 + Math.sin(time * 7) * 0.03 + Math.sin(time * 41) * 0.02 * shaky;
    const fr = base * vo.pitch * wob * (1 + (v.open - 0.4) * 0.06 + (energy - 1) * 0.12);
    vo.osc.frequency.setTargetAtTime(fr, now, 0.02);
    vo.osc2.frequency.setTargetAtTime(fr * 0.5, now, 0.02);
    vo.f1.frequency.setTargetAtTime(v.f1, now, 0.025);
    vo.f2.frequency.setTargetAtTime(v.f2, now, 0.025);
    vo.g.gain.setTargetAtTime(v.g * 0.28 * Math.min(1.6, energy), now, 0.015);
  }

  ambience(fan: number, hum: number, street: number) {
    if (!this.ctx || !this.amb) return;
    const n = this.ctx.currentTime;
    this.amb.fan.gain.setTargetAtTime(this.muted ? 0 : fan * 0.07, n, 0.3);
    this.amb.hum.gain.setTargetAtTime(this.muted ? 0 : hum * 0.012, n, 0.3);
    this.amb.street.gain.setTargetAtTime(this.muted ? 0 : street * 0.05, n, 0.3);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slide?: number, delay = 0, bus?: GainNode) {
    const ctx = this.ctx; if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus || this.sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  private burst(dur: number, freq: number, vol: number, type: BiquadFilterType = "lowpass", delay = 0, freqTo?: number, q = 1) {
    const ctx = this.ctx; if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t0);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxBus);
    s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.05);
  }

  sfx(name: string) {
    if (!this.ctx) return;
    switch (name) {
      case "step": this.burst(0.07, 260, 0.35); this.tone(95, 0.08, "sine", 0.35, 55); break;
      case "stepHeavy": this.burst(0.09, 420, 0.5); this.tone(110, 0.1, "sine", 0.45, 50); break;
      case "zip": for (let i = 0; i < 16; i++) this.burst(0.02, 1800 + i * 160, 0.3, "bandpass", i * 0.018 + i * i * 0.0004, undefined, 4); this.tone(700, 0.32, "sawtooth", 0.04, 2400); break;
      case "zipStop": this.burst(0.05, 2500, 0.6, "bandpass", 0, undefined, 3); this.tone(240, 0.09, "square", 0.25, 90); break;
      case "tug": this.burst(0.18, 900, 0.18, "bandpass", 0, 400, 3); this.tone(260, 0.2, "triangle", 0.1, 180); break;
      case "knock": for (let i = 0; i < 3; i++) { this.tone(150, 0.12, "sine", 0.6, 70, i * 0.23); this.burst(0.08, 600, 0.5, "lowpass", i * 0.23); } break;
      case "doorOpen": this.tone(180, 0.7, "sawtooth", 0.07, 340); this.tone(190, 0.7, "square", 0.03, 360); this.burst(0.5, 900, 0.1, "bandpass", 0.05, 500, 6); break;
      case "doorSlam": this.burst(0.5, 700, 0.9); this.tone(70, 0.5, "sine", 0.9, 35); this.burst(0.12, 3000, 0.3, "highpass"); break;
      case "scream": this.tone(560, 1.7, "sawtooth", 0.12, 1150); this.tone(580, 1.7, "square", 0.05, 1200); this.burst(1.5, 2400, 0.16, "bandpass", 0, 1500, 2); break;
      case "squeak": this.tone(1300, 0.18, "sine", 0.3, 2400); this.tone(1700, 0.12, "sine", 0.2, 2900, 0.08); break;
      case "chime": [880, 1108, 1318, 1760].forEach((f, i) => this.tone(f, 0.9, "triangle", 0.18, undefined, i * 0.09)); break;
      case "whoosh": this.burst(0.35, 400, 0.4, "bandpass", 0, 2600, 1.5); break;
      case "impact": this.burst(0.3, 500, 0.8); this.tone(55, 0.35, "sine", 0.8, 30); break;
      case "drip": this.tone(1500, 0.07, "sine", 0.18, 700); break;
      case "scratch": this.burst(0.5, 400, 0.4, "bandpass", 0, 3500, 4); this.tone(300, 0.4, "sawtooth", 0.08, 1500); break;
      case "ding": this.tone(1568, 1.2, "sine", 0.25); this.tone(2093, 1.2, "sine", 0.12); break;
      case "birds": for (let i = 0; i < 6; i++) this.tone(2400 + Math.random() * 1200, 0.07, "sine", 0.08, 3600, i * 0.07 + Math.random() * 0.05); break;
      case "sigh": this.burst(1.2, 1200, 0.18, "bandpass", 0, 500, 1); break;
      case "gulp": this.tone(300, 0.1, "sine", 0.4, 120); break;
      case "stamp": this.burst(0.16, 400, 0.8); this.tone(80, 0.18, "sine", 0.9, 40); break;
      case "pop": this.tone(500, 0.08, "sine", 0.25, 1000); break;
      case "paper": this.burst(0.25, 3000, 0.12, "highpass"); break;
      case "slip": this.tone(900, 0.3, "sine", 0.18, 300); break;
      case "clash": this.burst(0.18, 5000, 0.35, "highpass"); this.tone(2600, 0.3, "triangle", 0.12, 1800); break;
      case "heartbeat": this.tone(60, 0.12, "sine", 0.7, 45); this.tone(60, 0.12, "sine", 0.55, 45, 0.16); break;
      case "crowd": this.tone(400, 0.25, "sawtooth", 0.05, 280); this.burst(0.3, 800, 0.1, "bandpass"); break;
      case "splash": this.burst(0.25, 2000, 0.3, "bandpass", 0, 900); break;
    }
  }

  /** tiny looping groove. level 0..1 */
  music(t: number, level: number) {
    const ctx = this.ctx; if (!ctx) return;
    this.musicLevel += (level - this.musicLevel) * 0.1;
    this.musicBus.gain.setTargetAtTime(this.muted ? 0 : 0.3 * this.musicLevel, ctx.currentTime, 0.1);
    const bpm = 112;
    const beat = Math.floor((t * bpm * 2) / 60);
    if (beat === this.lastBeat) return;
    this.lastBeat = beat;
    if (this.musicLevel < 0.03 || this.muted) return;
    const bus = this.musicBus;
    const step = beat % 16;
    if (step % 4 === 0) this.tone(120, 0.16, "sine", 0.9, 45, 0, bus);
    if (step % 4 === 2) this.burst(0.05, 6000, 0.25, "highpass");
    const bass = [55, 0, 55, 82, 0, 73, 0, 62, 55, 0, 55, 82, 0, 98, 82, 73][step];
    if (bass) this.tone(bass * 2, 0.2, "triangle", 0.5, undefined, 0, bus);
    const lead = [0, 0, 440, 0, 523, 0, 659, 0, 0, 587, 0, 523, 0, 440, 0, 0][step];
    if (lead && level > 0.5) this.tone(lead, 0.14, "square", 0.08, undefined, 0, bus);
  }

  silenceVoices() {
    const ctx = this.ctx; if (!ctx) return;
    this.voices.forEach((v) => v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.02));
  }
}
