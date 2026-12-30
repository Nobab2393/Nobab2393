// ───────── SOUND: cartoon formant voice (follows the mouth), optional Bangla TTS, music, SFX, crowd ─────────
import { clamp, mulberry32 } from './util';

type Who = 'me' | 'doc' | 'friend';
const FORM: Record<string, [number, number]> = {
  AA: [800, 1250], EE: [310, 2350], OO: [330, 820], O: [520, 940], E: [560, 1900],
  TD: [420, 1700], CH: [320, 2600], K: [460, 1300], FV: [380, 1600], MBP: [300, 900], X: [500, 1000],
};

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  voiceGain!: GainNode;
  musicGain!: GainNode;
  sfxGain!: GainNode;
  osc!: OscillatorNode;
  f1!: BiquadFilterNode;
  f2!: BiquadFilterNode;
  vg!: GainNode;
  noiseBuf!: AudioBuffer;
  noiseSrc!: AudioBufferSourceNode;
  noiseGain!: GainNode;
  noiseF!: BiquadFilterNode;
  dest: MediaStreamAudioDestinationNode | null = null;
  muted = false;
  useTTS = false;
  ttsVoice: SpeechSynthesisVoice | null = null;
  ttsSpeaking = false;
  musicOn = false;
  nextNote = 0;
  step = 0;
  timer: number | null = null;
  rnd = mulberry32(5);
  pitchPhase = 0;

  async init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(c.destination);
    this.dest = c.createMediaStreamDestination();
    this.master.connect(this.dest);
    this.voiceGain = c.createGain(); this.voiceGain.gain.value = 0.9; this.voiceGain.connect(this.master);
    this.musicGain = c.createGain(); this.musicGain.gain.value = 0.0; this.musicGain.connect(this.master);
    this.sfxGain = c.createGain(); this.sfxGain.gain.value = 0.9; this.sfxGain.connect(this.master);
    // noise bed
    const len = c.sampleRate * 2;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // formant voice: saw → two band-pass formants → gain
    this.osc = c.createOscillator();
    this.osc.type = 'sawtooth';
    this.osc.frequency.value = 120;
    this.f1 = c.createBiquadFilter(); this.f1.type = 'bandpass'; this.f1.Q.value = 5;
    this.f2 = c.createBiquadFilter(); this.f2.type = 'bandpass'; this.f2.Q.value = 7;
    this.vg = c.createGain(); this.vg.gain.value = 0;
    const g1 = c.createGain(); g1.gain.value = 1.0;
    const g2 = c.createGain(); g2.gain.value = 0.55;
    this.osc.connect(this.f1); this.osc.connect(this.f2);
    this.f1.connect(g1); this.f2.connect(g2);
    g1.connect(this.vg); g2.connect(this.vg);
    this.noiseSrc = c.createBufferSource(); this.noiseSrc.buffer = this.noiseBuf; this.noiseSrc.loop = true;
    this.noiseF = c.createBiquadFilter(); this.noiseF.type = 'bandpass'; this.noiseF.frequency.value = 3500; this.noiseF.Q.value = 1.2;
    this.noiseGain = c.createGain(); this.noiseGain.gain.value = 0;
    this.noiseSrc.connect(this.noiseF); this.noiseF.connect(this.noiseGain); this.noiseGain.connect(this.vg);
    this.vg.connect(this.voiceGain);
    this.osc.start(); this.noiseSrc.start();
    this.pickVoice();
  }

  pickVoice() {
    if (!('speechSynthesis' in window)) return;
    const pick = () => {
      const vs = window.speechSynthesis.getVoices();
      this.ttsVoice = vs.find((v) => /^bn/i.test(v.lang)) || vs.find((v) => /bengali|bangla/i.test(v.name)) || null;
    };
    pick();
    window.speechSynthesis.onvoiceschanged = pick;
  }
  get hasBanglaVoice() {
    return !!this.ttsVoice;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx!.currentTime, 0.02);
    if (m && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  // ── voice frame: called every frame with the current mouth state
  voice(v: string, open: number, who: Who, speaking: boolean, loud = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const f = FORM[v] || FORM.X;
    const base = who === 'doc' ? 92 : who === 'friend' ? 168 : 124;
    this.pitchPhase += 0.016;
    const contour = 1 + Math.sin(this.pitchPhase * 5.2) * 0.07 + Math.sin(this.pitchPhase * 1.7) * 0.05;
    const timbre = who === 'doc' ? 0.88 : who === 'friend' ? 1.18 : 1;
    this.osc.frequency.setTargetAtTime(base * contour * (1 + (loud - 1) * 0.1), t, 0.03);
    this.f1.frequency.setTargetAtTime(f[0] * timbre, t, 0.03);
    this.f2.frequency.setTargetAtTime(f[1] * timbre, t, 0.03);
    const useBabble = !(this.useTTS && this.ttsVoice);
    const closed = v === 'MBP' || v === 'X';
    const amp = speaking && useBabble ? clamp(open, 0, 1.2) * (closed ? 0.1 : 1) * 0.085 * loud : 0;
    this.vg.gain.setTargetAtTime(amp, t, 0.02);
    const fric = v === 'CH' || v === 'FV' || v === 'TD' || v === 'K';
    this.noiseGain.gain.setTargetAtTime(speaking && useBabble && fric ? 0.12 : 0, t, 0.015);
    this.noiseF.frequency.setTargetAtTime(v === 'CH' ? 6000 : v === 'K' ? 2000 : 3500, t, 0.02);
  }

  speak(text: string, who: Who, durHint: number, syll: number) {
    if (!this.useTTS || !this.ttsVoice || this.muted || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text.replace(/[*|]/g, ''));
    u.voice = this.ttsVoice;
    u.lang = this.ttsVoice.lang;
    const natural = syll / 5.4; // ≈ syllables/sec at rate 1
    u.rate = clamp(natural / durHint, 0.85, 1.7);
    u.pitch = who === 'doc' ? 0.7 : who === 'friend' ? 1.35 : 1;
    u.onstart = () => (this.ttsSpeaking = true);
    u.onend = () => (this.ttsSpeaking = false);
    u.onerror = () => (this.ttsSpeaking = false);
    window.speechSynthesis.speak(u);
  }
  stopSpeech() {
    this.ttsSpeaking = false;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  // ── building blocks
  private noise(dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = 'bandpass', at = 0, out?: AudioNode, freqEnd?: number) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, c.currentTime + at);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, c.currentTime + at + dur);
    f.Q.value = q;
    const g = c.createGain();
    const t = c.currentTime + at;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.02, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out || this.sfxGain);
    s.start(t, Math.random(), dur + 0.05);
  }
  private tone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', at = 0, endFreq?: number, out?: AudioNode) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    const t = c.currentTime + at;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out || this.sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  }

  sfx(name: string, k = 1) {
    if (!this.ctx) return;
    switch (name) {
      case 'step': this.noise(0.06, 180 + Math.random() * 60, 0.8, 0.22 * k, 'lowpass'); this.tone(70, 0.07, 0.12 * k, 'sine', 0, 45); break;
      case 'creak': this.tone(300, 0.7, 0.05, 'sawtooth', 0, 520); this.tone(310, 0.7, 0.04, 'square', 0.02, 410); break;
      case 'slam': this.noise(0.3, 140, 0.7, 0.7, 'lowpass'); this.tone(90, 0.3, 0.5, 'sine', 0, 40); this.noise(0.1, 2400, 2, 0.2); break;
      case 'grab': this.noise(0.1, 900, 1.5, 0.25); this.tone(180, 0.14, 0.18, 'triangle', 0, 120); break;
      case 'thud': this.noise(0.35, 120, 0.7, 0.9, 'lowpass'); this.tone(80, 0.35, 0.6, 'sine', 0, 32); break;
      case 'whoosh': this.noise(0.4, 400, 0.8, 0.28, 'bandpass', 0, undefined, 2400); break;
      case 'whistle': this.tone(2600, 0.5, 0.12, 'sine', 0, 2900); this.tone(2650, 0.5, 0.08, 'sine', 0.02, 2800); break;
      case 'pop': this.tone(500, 0.1, 0.2, 'sine', 0, 900); break;
      case 'glass': this.tone(1800, 0.3, 0.05, 'sine'); this.tone(2700, 0.2, 0.03, 'sine'); break;
      case 'zing': this.tone(900, 0.18, 0.12, 'square', 0, 300); break;
      case 'cricket': for (let i = 0; i < 6; i++) this.tone(4200, 0.05, 0.03, 'sine', i * 0.09); break;
      case 'gasp': this.noise(0.5, 900, 0.7, 0.35 * k, 'bandpass', 0, undefined, 1900); this.tone(300, 0.45, 0.04, 'sawtooth', 0, 440); break;
      case 'rimshot': {
        this.tone(150, 0.12, 0.5, 'sine', 0, 70); this.noise(0.14, 2600, 1, 0.5, 'highpass', 0.0);
        this.tone(190, 0.1, 0.45, 'sine', 0.28, 90); this.noise(0.12, 2800, 1, 0.45, 'highpass', 0.28);
        this.noise(0.9, 7000, 0.6, 0.5, 'highpass', 0.56); this.tone(120, 0.3, 0.5, 'sine', 0.56, 60);
        break;
      }
      case 'applause': this.applause(2.6 * k, 0.5); break;
      case 'clap': this.applause(1.2, 0.35); break;
      case 'laugh': this.laugh(k); break;
      case 'chuckle': this.laugh(0.45); break;
    }
  }

  applause(dur: number, gain: number) {
    const c = this.ctx!;
    const t0 = c.currentTime;
    for (let i = 0; i < Math.floor(dur * 36); i++) {
      const at = Math.random() * dur;
      const env = Math.sin((at / dur) * Math.PI) ** 0.6;
      this.noise(0.03 + Math.random() * 0.03, 1800 + Math.random() * 3000, 1.2, gain * 0.18 * env, 'bandpass', at);
    }
    void t0;
  }
  /** crowd laugh track: many voices with random pitch, "ha-ha-ha" rhythm, swelling */
  laugh(k: number) {
    const dur = 1.1 + k * 2.4;
    const voices = Math.floor(5 + k * 9);
    for (let v = 0; v < voices; v++) {
      const start = Math.random() * 0.45;
      const base = 190 + Math.random() * 260;
      const rate = 4.2 + Math.random() * 1.8;
      const n = Math.floor((dur - start) * rate);
      for (let i = 0; i < n; i++) {
        const at = start + i / rate;
        const env = Math.sin((at / dur) * Math.PI) ** 0.7;
        const f = base * (1 - i * 0.012);
        this.tone(f, 0.11, 0.028 * k * env + 0.004, 'sawtooth', at, f * 0.8, this.formantOut());
      }
    }
    this.noise(dur, 1200, 0.5, 0.08 * k, 'bandpass', 0.1);
  }
  private fOut: BiquadFilterNode | null = null;
  private formantOut() {
    if (this.fOut) return this.fOut;
    const c = this.ctx!;
    const f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.9;
    f.connect(this.sfxGain);
    this.fOut = f;
    return f;
  }

  // ── music: warm swing loop under the show
  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.nextNote = this.ctx.currentTime + 0.1;
    this.step = 0;
    const tick = () => {
      if (!this.ctx || !this.musicOn) return;
      while (this.nextNote < this.ctx.currentTime + 0.35) {
        this.playStep(this.step, this.nextNote);
        this.nextNote += 60 / 104 / 2; // 8th-note swing grid
        this.step++;
      }
    };
    this.timer = window.setInterval(tick, 80);
    tick();
  }
  stopMusic() {
    this.musicOn = false;
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
  }
  setMusic(level: number) {
    if (this.ctx) this.musicGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.25);
  }
  private playStep(s: number, at: number) {
    const c = this.ctx!;
    const bar = Math.floor(s / 8) % 4;
    const roots = [146.83, 98.0, 130.81, 110.0];
    const chords = [[349.2, 440, 523.3], [349.2, 392, 493.9], [329.6, 392, 493.9], [329.6, 392, 554.4]];
    const i = s % 8;
    const swing = i % 2 === 1 ? 0.06 : 0;
    const t = at + swing;
    const mk = (freq: number, dur: number, g: number, type: OscillatorType) => {
      const o = c.createOscillator(); o.type = type; o.frequency.value = freq;
      const gg = c.createGain();
      gg.gain.setValueAtTime(0.0001, t);
      gg.gain.exponentialRampToValueAtTime(g, t + 0.015);
      gg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gg); gg.connect(this.musicGain);
      o.start(t); o.stop(t + dur + 0.05);
    };
    if (i % 2 === 0) mk(roots[bar] * (i === 4 ? 1.5 : 1), 0.32, 0.5, 'triangle'); // walking bass
    if (i === 3 || i === 7) for (const f of chords[bar]) mk(f, 0.25, 0.1, 'sine'); // chord stabs
    if (i % 2 === 0) { // brush hat
      const sN = c.createBufferSource(); sN.buffer = this.noiseBuf;
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(i % 4 === 0 ? 0.12 : 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      sN.connect(f); f.connect(g); g.connect(this.musicGain);
      sN.start(t, Math.random(), 0.1);
    }
  }
}
