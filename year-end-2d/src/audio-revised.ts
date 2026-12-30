import { BEAT, BEAT0, DUR, SEGS, VIS, Seg, Vis } from './script-revised';
import { FLASH_T, SCRATCH, STEPS, THUNDER_T } from './director-revised';

// =====================================================================
//  Sound: rain bed, sad piano, record scratch, phonk beat, SFX, voice
// =====================================================================

type Ev = { t: number; k: string; a?: number; b?: number };
export const E: Ev[] = [];
const add = (t: number, k: string, a?: number, b?: number) => E.push({ t, k, a, b });

add(0.12, 'creak'); add(2.3, 'slam');
STEPS.forEach((s) => add(s.t, s.run ? 'runstep' : 'step', s.run ? 1 : 0.7));
FLASH_T.forEach((f) => add(f + 0.02, 'crack'));
THUNDER_T.forEach((f) => add(f + 0.15, 'thunder'));
[3.7, 14.7, 25.7].forEach((t) => { add(t, 'bell'); add(t + 0.22, 'bell'); });
add(6.0, 'inhale', 0.6); add(6.55, 'exhale', 0.9); add(8.6, 'sniff'); add(11.9, 'sniff'); add(13.75, 'sniff'); add(16.25, 'inhale', 0.9);
add(10.0, 'buzz'); add(20.5, 'buzz'); add(10.5, 'meow'); add(21.3, 'meow');
add(SCRATCH, 'scratch'); add(SCRATCH, 'powerdown'); add(SCRATCH + 0.03, 'hiss');
add(BEAT0, 'snap'); add(BEAT0 + 0.02, 'zap'); add(BEAT0 + 0.2, 'whoosh', 0.25); add(BEAT0 + 0.33, 'click'); add(BEAT0 + 0.45, 'click');
add(18.8, 'paper');
for (let t = 19.4; t < 21.5; t += 0.11) add(t, 'pen');
[22.12, 22.52, 22.92, 23.32].forEach((t) => add(t, 'fold'));
add(23.56, 'whoosh', 0.4);
add(25.2, 'clink'); add(25.62, 'slurp'); add(26.0, 'exhale', 0.5); add(29.15, 'clink');
add(29.36, 'hup'); add(29.85, 'bang');
for (let t = 29.55; t < 30.5; t += 0.2) add(t, 'pant');
SEGS.forEach((s) => s.words.forEach((w) => { if (w.beep) add(w.t0, 'beep', w.t1 - w.t0); }));
E.sort((a, b) => a.t - b.t);

// ---- sad piano score: Am F C G, eighth = 0.5 s
const EIGHTH = 0.5;
const CH = [
  [110, 164.8, 220, 261.6, 329.6], [87.3, 130.8, 174.6, 220, 261.6], [130.8, 196, 261.6, 329.6, 392], [98, 146.8, 196, 246.9, 293.7],
];
const PAT = [0, 2, 3, 4, 3, 2, 3, 1];
const MEL: number[][][] = [
  [[0, 659.3, 2.4], [4, 587.3, 1.6], [6, 523.3, 1.4]],
  [[0, 523.3, 2.6], [5, 440, 2]],
  [[0, 659.3, 1.8], [3, 784, 1.2], [6, 659.3, 1.8]],
  [[0, 587.3, 2.4], [4, 493.9, 2.4]],
];
const MEL_AFTER = [880, 784, 659.3];
// ---- phonk bar (16 steps) × 2 bars
const COW = [
  [[0, 587.3], [3, 587.3], [6, 523.3], [8, 587.3], [10, 698.5], [12, 587.3], [14, 523.3]],
  [[0, 587.3], [3, 587.3], [6, 466.2], [8, 587.3], [10, 523.3], [12, 466.2], [14, 440]],
];
const BASS = [[[0, 73.4], [6, 73.4], [10, 87.3]], [[0, 73.4], [6, 65.4], [10, 58.3]]];
const KICK = [0, 6, 10];

export class AudioEngine {
  ac: AudioContext | null = null;
  master!: GainNode; musicBus!: GainNode; padBus!: GainNode; sfxBus!: GainNode; voiceBus!: GainNode; rainBus!: GainNode;
  dest!: MediaStreamAudioDestinationNode; reverb!: ConvolverNode; wet!: GainNode;
  noiseBuf!: AudioBuffer;
  timer: number | null = null;
  t0 = 0; base = 0; done = 0; lastEv = 0; lastMusic = -1; lastSeg = -1;
  mode: 'synth' | 'tts' | 'off' = 'synth'; music = true;
  ttsTimers: number[] = []; sources: AudioScheduledSourceNode[] = [];
  muted = false;

  init() {
    if (this.ac) return;
    const ac = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.ac = ac;
    this.master = ac.createGain(); this.master.gain.value = 0.9;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ac.destination);
    this.dest = ac.createMediaStreamDestination(); comp.connect(this.dest);
    this.buildBuses();
    // noise
    this.noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }
  private buses: AudioNode[] = [];
  private buildBuses() {
    const ac = this.ac!;
    this.buses.forEach((b) => { try { b.disconnect(); } catch { /* */ } }); this.buses = [];
    const mk = (v: number) => { const g = ac.createGain(); g.gain.value = v; g.connect(this.master); this.buses.push(g); return g; };
    this.musicBus = mk(0.5); this.padBus = ac.createGain(); this.padBus.gain.value = 1; this.padBus.connect(this.musicBus); this.buses.push(this.padBus);
    this.sfxBus = mk(0.9); this.voiceBus = mk(1.0); this.rainBus = mk(0.5);
    const len = ac.sampleRate * 2.4; const imp = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.reverb = ac.createConvolver(); this.reverb.buffer = imp;
    this.wet = ac.createGain(); this.wet.gain.value = 0.38; this.reverb.connect(this.wet); this.wet.connect(this.padBus); this.buses.push(this.reverb, this.wet);
  }
  stream() { this.init(); return this.dest.stream; }
  hasBnVoice() { return typeof speechSynthesis !== 'undefined' && speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith('bn')); }

  private at(vt: number) { return this.t0 + (vt - this.base); }

  async play(from: number, mode: 'synth' | 'tts' | 'off', music: boolean) {
    this.init(); const ac = this.ac!;
    await ac.resume();
    this.stop();
    this.mode = mode; this.music = music;
    this.t0 = ac.currentTime + 0.12; this.base = from; this.done = from; this.lastEv = from - 0.0001; this.lastMusic = from; this.lastSeg = -1;
    this.padBus.gain.cancelScheduledValues(0); this.padBus.gain.value = from < SCRATCH ? 1 : 0;
    // continuous rain bed
    const rain = ac.createBufferSource(); rain.buffer = this.noiseBuf; rain.loop = true;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    const g = ac.createGain(); g.gain.value = 0.12; rain.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.rainBus);
    g.gain.setValueAtTime(0.12, this.t0); g.gain.setValueAtTime(0.12, this.at(Math.max(from, SCRATCH)));
    if (from < SCRATCH + 0.6) { g.gain.setValueAtTime(0.12, this.at(SCRATCH)); g.gain.linearRampToValueAtTime(0.05, this.at(BEAT0 + 0.5)); } else g.gain.value = 0.05;
    rain.start(); this.sources.push(rain);
    this.tick();
    this.timer = window.setInterval(() => this.tick(), 40);
  }
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.sources.forEach((s) => { try { s.stop(); } catch { /* */ } }); this.sources = [];
    this.ttsTimers.forEach((x) => clearTimeout(x)); this.ttsTimers = [];
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    if (this.ac) this.buildBuses();
  }
  setMuted(m: boolean) { this.muted = m; if (this.ac) this.master.gain.value = m ? 0 : 0.9; }

  private nowVideo() { return this.ac ? this.base + (this.ac.currentTime - this.t0) : 0; }
  private tick() {
    if (!this.ac) return;
    const upTo = Math.min(DUR, this.nowVideo() + 0.35);
    // SFX
    for (const e of E) {
      if (e.t <= this.lastEv) continue;
      if (e.t > upTo) break;
      if (e.t < this.base - 0.0001) continue;
      this.sfx(e);
    }
    this.lastEv = upTo;
    // music
    if (this.music) this.scheduleMusic(upTo);
    // voice
    for (const s of SEGS) {
      if (s.id <= this.lastSeg) continue;
      if (s.t0 - 0.12 > upTo) break;
      if (s.t1 < this.base) { this.lastSeg = s.id; continue; }
      this.lastSeg = s.id;
      if (this.mode === 'synth') this.synthSeg(s);
      else if (this.mode === 'tts') this.ttsSeg(s);
    }
  }

  // ---------------------------------------------------------------- helpers
  private env(g: GainNode, at: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + a); g.gain.exponentialRampToValueAtTime(0.0002, at + a + d);
  }
  private noise(at: number, dur: number, type: BiquadFilterType, f: number, q: number, peak: number, bus: AudioNode, f2?: number, atk = 0.005) {
    const ac = this.ac!; const s = ac.createBufferSource(); s.buffer = this.noiseBuf;
    const flt = ac.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, at); flt.Q.value = q;
    if (f2) flt.frequency.exponentialRampToValueAtTime(f2, at + dur);
    const g = ac.createGain(); this.env(g, at, atk, peak, dur);
    s.connect(flt); flt.connect(g); g.connect(bus); s.start(at, Math.random()); s.stop(at + dur + atk + 0.05);
  }
  private tone(at: number, f: number, dur: number, peak: number, type: OscillatorType, bus: AudioNode, f2?: number, atk = 0.004) {
    const ac = this.ac!; const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur);
    const g = ac.createGain(); this.env(g, at, atk, peak, dur); o.connect(g); g.connect(bus); o.start(at); o.stop(at + dur + atk + 0.05);
  }

  private sfx(e: Ev) {
    const ac = this.ac!; const at = Math.max(ac.currentTime, this.at(e.t)); const b = this.sfxBus;
    switch (e.k) {
      case 'step': this.noise(at, 0.09, 'lowpass', 420, 0.8, 0.5 * (e.a ?? 1), b); this.tone(at, 110, 0.09, 0.4, 'sine', b, 60); break;
      case 'runstep': this.noise(at, 0.1, 'lowpass', 900, 0.7, 0.7, b); this.tone(at, 130, 0.1, 0.5, 'sine', b, 55); this.noise(at + 0.01, 0.05, 'highpass', 3000, 1, 0.12, b); break;
      case 'creak': this.tone(at, 220, 0.6, 0.14, 'sawtooth', b, 340); this.tone(at + 0.1, 330, 0.5, 0.08, 'sawtooth', b, 250); this.noise(at, 0.6, 'bandpass', 700, 6, 0.08, b, 1200); break;
      case 'slam': this.noise(at, 0.25, 'lowpass', 600, 0.7, 0.9, b); this.tone(at, 90, 0.35, 0.9, 'sine', b, 40); this.tone(at + 0.06, 600, 0.1, 0.1, 'square', b, 300); break;
      case 'bang': this.noise(at, 0.3, 'lowpass', 900, 0.7, 1.0, b); this.tone(at, 80, 0.4, 1, 'sine', b, 35); break;
      case 'crack': this.noise(at, 0.25, 'highpass', 1800, 0.7, 0.6, b); break;
      case 'thunder': this.noise(at, 3.2, 'lowpass', 220, 0.6, 1.0, b, 60, 0.35); this.tone(at, 55, 2.4, 0.5, 'sine', b, 30, 0.3); break;
      case 'bell': this.tone(at, 2300, 0.5, 0.06, 'sine', b); this.tone(at, 3450, 0.35, 0.03, 'sine', b); break;
      case 'inhale': this.noise(at, 0.55, 'bandpass', 700, 0.9, 0.22 * (e.a ?? 1), b, 1500, 0.3); break;
      case 'exhale': this.noise(at, 0.9, 'bandpass', 1200, 0.8, 0.26 * (e.a ?? 1), b, 500, 0.08); break;
      case 'sniff': this.noise(at, 0.12, 'bandpass', 1800, 2, 0.2, b, 900); this.noise(at + 0.15, 0.1, 'bandpass', 1600, 2, 0.16, b, 800); break;
      case 'buzz': for (let i = 0; i < 4; i++) this.tone(at + i * 0.16, 150, 0.1, 0.12, 'square', b); break;
      case 'meow': this.tone(at, 620, 0.35, 0.07, 'sawtooth', b, 430, 0.06); break;
      case 'hiss': this.noise(at, 0.6, 'highpass', 4500, 0.7, 0.25, b, 3000, 0.05); break;
      case 'scratch':
        this.noise(at, 0.4, 'bandpass', 3200, 3, 0.8, b, 450, 0.01); this.tone(at, 1100, 0.4, 0.35, 'sawtooth', b, 160, 0.01);
        this.noise(at + 0.05, 0.3, 'bandpass', 2200, 4, 0.5, b, 700, 0.01); break;
      case 'powerdown': this.tone(at, 140, 0.5, 0.5, 'sine', b, 45); this.noise(at, 0.2, 'highpass', 5000, 1, 0.25, b); break;
      case 'snap': this.noise(at, 0.035, 'highpass', 2500, 1.5, 1.0, b); this.noise(at + 0.012, 0.06, 'bandpass', 3500, 3, 0.6, b); break;
      case 'zap': this.tone(at, 180, 0.3, 0.22, 'square', b, 1800); this.tone(at + 0.02, 90, 0.5, 0.6, 'sine', this.musicBus, 45); break;
      case 'whoosh': this.noise(at, e.a ?? 0.3, 'bandpass', 500, 1.2, 0.5, b, 3500, 0.06); break;
      case 'click': this.tone(at, 2000, 0.04, 0.3, 'triangle', b); this.tone(at + 0.03, 2600, 0.03, 0.2, 'triangle', b); break;
      case 'paper': this.noise(at, 0.25, 'bandpass', 4500, 0.8, 0.3, b, 2500); break;
      case 'pen': this.noise(at, 0.07, 'bandpass', 5200, 1.5, 0.1, b, 3500); break;
      case 'fold': this.noise(at, 0.12, 'bandpass', 3800, 1.2, 0.4, b, 1800); break;
      case 'clink': this.tone(at, 2500, 0.28, 0.12, 'sine', b); this.tone(at, 3300, 0.2, 0.07, 'sine', b); break;
      case 'slurp': this.noise(at, 0.45, 'bandpass', 700, 5, 0.35, b, 2000, 0.05); break;
      case 'hup': this.noise(at, 0.14, 'bandpass', 900, 1, 0.5, b, 500); break;
      case 'pant': this.noise(at, 0.12, 'bandpass', 1400, 1, 0.12, b, 700); break;
      case 'beep': { const d = e.a ?? 0.8; const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 1000; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.34, at + 0.01); g.gain.setValueAtTime(0.34, at + d - 0.02); g.gain.linearRampToValueAtTime(0.0001, at + d); o.connect(g); g.connect(this.voiceBus); o.start(at); o.stop(at + d + 0.02); break; }
    }
  }

  // ---------------------------------------------------------------- music
  private piano(at: number, f: number, dur: number, vel: number) {
    const ac = this.ac!;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vel, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0003, at + dur);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400 + vel * 3000; lp.Q.value = 0.4;
    for (const [m, v, ty] of [[1, 1, 'triangle'], [2, 0.3, 'sine'], [3, 0.1, 'sine']] as [number, number, OscillatorType][]) {
      const o = ac.createOscillator(); o.type = ty; o.frequency.value = f * m; const og = ac.createGain(); og.gain.value = v; o.connect(og); og.connect(lp); o.start(at); o.stop(at + dur + 0.05);
    }
    lp.connect(g); g.connect(this.padBus); g.connect(this.reverb);
  }
  private scheduleMusic(upTo: number) {
    const ac = this.ac!;
    const from = this.lastMusic;
    if (from < SCRATCH && upTo >= SCRATCH) {
      const a = this.at(SCRATCH);
      if (a > ac.currentTime) { this.padBus.gain.setValueAtTime(1, a); this.padBus.gain.linearRampToValueAtTime(0, a + 0.03); }
      else this.padBus.gain.value = 0;
    }
    // sad piano
    const e0 = Math.max(0, Math.ceil(from / EIGHTH));
    for (let n = e0; n * EIGHTH < Math.min(upTo, SCRATCH); n++) {
      const t = n * EIGHTH; if (t < from) continue;
      const bar = Math.floor(n / 8); const step = n % 8; const ch = CH[bar % 4];
      const vel = 0.1 + 0.05 * Math.min(1, t / 8) + (t > 12 ? 0.03 : 0);
      this.piano(Math.max(ac.currentTime, this.at(t)), ch[PAT[step]], 3, vel * (step === 0 ? 1.3 : 1));
      for (const [s, f, d] of MEL[bar % 4]) if (s === step) this.piano(Math.max(ac.currentTime, this.at(t)), t > 13 ? f * (bar % 2 ? 1 : 1) : f, d * 1.6, 0.17);
    }
    void MEL_AFTER;
    // phonk
    const step = BEAT / 4;
    if (upTo > BEAT0) {
      const s0 = Math.max(0, Math.ceil((Math.max(from, BEAT0) - BEAT0) / step - 1e-6));
      for (let n = s0; BEAT0 + n * step < upTo; n++) {
        const t = BEAT0 + n * step; if (t >= DUR) break; const bar = Math.floor(n / 16) % 2; const s = n % 16; const at = Math.max(ac.currentTime, this.at(t)); const mb = this.musicBus;
        if (KICK.includes(s) || (s === 13 && bar === 1)) { this.tone(at, 160, 0.22, 0.9, 'sine', mb, 42); this.noise(at, 0.02, 'highpass', 2000, 1, 0.3, mb); }
        if (s === 4 || s === 12) { this.noise(at, 0.17, 'bandpass', 1800, 0.8, 0.5, mb); this.noise(at, 0.09, 'highpass', 3500, 1, 0.3, mb); }
        if (s % 2 === 0) this.noise(at, 0.04, 'highpass', 8000, 1, s % 4 === 0 ? 0.18 : 0.12, mb);
        if (s === 15) this.noise(at, 0.18, 'highpass', 7000, 1, 0.12, mb);
        for (const [cs, cf] of COW[bar]) if (cs === s) { this.tone(at, cf, 0.22, 0.17, 'square', mb); this.tone(at, cf * 1.5, 0.22, 0.12, 'square', mb); }
        for (const [bs, bf] of BASS[bar]) if (bs === s) { this.tone(at, bf * 1.6, 0.5, 0.75, 'sine', mb, bf); this.tone(at, bf * 2, 0.4, 0.12, 'sawtooth', mb, bf * 2); }
      }
    }
    this.lastMusic = upTo;
  }

  // ---------------------------------------------------------------- voice
  private synthSeg(s: Seg) {
    const ac = this.ac!;
    const vis = VIS.filter((v) => v.seg === s.id && v.t1 > this.base);
    if (!vis.length) return;
    const beepWords = s.words.filter((w) => w.beep);
    const f0b = s.style === 'soft' ? 112 : s.style === 'loud' ? 98 : 118;
    const osc = ac.createOscillator(); osc.type = 'sawtooth';
    const f1 = ac.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 7;
    const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 9;
    const g2 = ac.createGain(); g2.gain.value = 0.55;
    const env = ac.createGain(); env.gain.value = 0;
    const nz = ac.createBufferSource(); nz.buffer = this.noiseBuf; nz.loop = true; const ng = ac.createGain(); ng.gain.value = s.style === 'soft' ? 0.18 : 0.06;
    osc.connect(f1); osc.connect(f2); nz.connect(f1); nz.connect(ng);
    f1.connect(env); f2.connect(g2); g2.connect(env); env.connect(this.voiceBus);
    const FM: Record<string, [number, number, number]> = { AA: [760, 1180, 1], EE: [310, 2250, 0.85], OO: [360, 820, 0.9], O: [560, 1050, 0.85], C: [420, 1500, 0.35], MB: [260, 900, 0.12], BEEP: [700, 1200, 0] };
    const level = s.style === 'soft' ? 0.4 : 0.55;
    const start = Math.max(ac.currentTime, this.at(vis[0].t0) - 0.05);
    osc.frequency.setValueAtTime(f0b, start); f1.frequency.setValueAtTime(500, start); f2.frequency.setValueAtTime(1100, start);
    env.gain.setValueAtTime(0, start);
    for (const v of vis) {
      const beep = beepWords.some((w) => v.t0 >= w.t0 - 1e-3 && v.t1 <= w.t1 + 1e-3);
      const a = this.at(v.t0); const b = this.at(v.t1);
      if (b < ac.currentTime) continue;
      if (beep) { env.gain.setTargetAtTime(0, Math.max(a, ac.currentTime), 0.01); continue; }
      const [F1, F2, amp] = FM[v.type];
      const prog = (v.t0 - s.t0) / (s.t1 - s.t0);
      const intonation = (s.style === 'soft' ? 1 - 0.1 * prog : 1 + 0.07 * Math.sin(prog * 9) - 0.1 * prog) * (1 + 0.04 * Math.sin(v.t0 * 17));
      const t_ = Math.max(a, ac.currentTime);
      osc.frequency.linearRampToValueAtTime(f0b * intonation, t_ + 0.03);
      f1.frequency.linearRampToValueAtTime(F1, t_ + 0.025); f2.frequency.linearRampToValueAtTime(F2, t_ + 0.025);
      env.gain.linearRampToValueAtTime(level * amp, t_ + 0.02);
      env.gain.linearRampToValueAtTime(level * amp * 0.8, Math.max(t_ + 0.021, b - 0.01));
    }
    const end = this.at(s.t1) + 0.25;
    env.gain.linearRampToValueAtTime(0, end);
    osc.start(start); nz.start(start); osc.stop(end + 0.1); nz.stop(end + 0.1);
    this.sources.push(osc, nz);
  }

  private ttsSeg(s: Seg) {
    if (typeof speechSynthesis === 'undefined') return;
    // chunks separated by censored words
    const chunks: { t0: number; t1: number; text: string }[] = [];
    let cur: { t0: number; t1: number; text: string } | null = null;
    for (const w of s.words) {
      if (w.pause && !cur) continue;
      if (w.beep) { if (cur) chunks.push(cur); cur = null; continue; }
      if (!cur) cur = { t0: w.t0, t1: w.t1, text: '' };
      if (!w.pause) cur.text += (cur.text ? ' ' : '') + w.spoken;
      cur.t1 = w.t1;
    }
    if (cur) chunks.push(cur);
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang.toLowerCase().startsWith('bn')) || voices.find((x) => /bengal|bangla/i.test(x.name));
    for (const c of chunks) {
      const delay = (c.t0 - this.nowVideo()) * 1000;
      if (c.t1 < this.nowVideo()) continue;
      const id = window.setTimeout(() => {
        if (!c.text.trim()) return;
        const u = new SpeechSynthesisUtterance(c.text);
        u.lang = 'bn-BD'; if (v) u.voice = v;
        const chars = c.text.replace(/\s/g, '').length;
        u.rate = Math.max(0.7, Math.min(1.6, chars / 11 / Math.max(0.5, c.t1 - c.t0)));
        u.pitch = s.style === 'loud' ? 0.8 : 1; u.volume = this.muted ? 0 : 1;
        speechSynthesis.speak(u);
      }, Math.max(0, delay));
      this.ttsTimers.push(id);
    }
  }
}

export type { Vis };
