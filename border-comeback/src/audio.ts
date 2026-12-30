import { CUES } from "./script";
import { hash } from "./util";

type Ev = [number, string, number?];
// SFX timeline — every beat has its sound; footsteps are added from the gait phase.
export const EVENTS: Ev[] = [
  [0.05, "sting"], [2.55, "whoosh", 0.6], [2.75, "ding"], [3.55, "whoosh", 0.5], [5.0, "buzz"], [5.3, "ping"], [5.8, "ping"], [6.3, "ping"], [6.8, "ping"], [7.25, "ping"],
  [8.28, "zap"], [8.34, "thunder"], [10.12, "whoosh"],
  [12.4, "skid"], [13.3, "gasp", 0.7], [14.3, "murmur", 0.8], [17.1, "whoosh", 0.3], [18.2, "whoosh", 0.8], [18.4, "slap"], [18.43, "boing"], [18.4, "crowdgasp"], [19.1, "thud"], [19.5, "poof"],
  [18.3, "siren"], [19.55, "skid", 0.7], [19.95, "door"], [20.1, "beep"], [20.9, "beep"], [21.7, "beep"],
  [22.0, "whoosh"], [24.05, "bell"], [27.3, "bell"], [26.5, "sip"], [29.2, "sip"], [32.8, "sip"], [35.6, "sip"], [35.65, "ding"], [36.3, "ping"], [36.8, "ping"],
  [37.5, "whoosh"], [43.35, "trombone"],
];
for (let i = 0; i < 26; i++) EVENTS.push([24.1 + i * 0.27 + hash(i) * 0.1, "key", 0.5]);
for (let i = 0; i < 30; i++) EVENTS.push([31.6 + i * 0.125, "key", 0.6]);
EVENTS.sort((a, b) => a[0] - b[0]);

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode; music!: GainNode; sfxBus!: GainNode;
  dest!: MediaStreamAudioDestinationNode;
  noise!: AudioBuffer;
  muted = false;
  voiceOK = false;
  private lastStep = -1;
  private blipAt = 0;

  init() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    this.music = c.createGain(); this.music.gain.value = 0.16;
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = 0.8;
    this.dest = c.createMediaStreamDestination();
    this.music.connect(this.master); this.sfxBus.connect(this.master);
    this.master.connect(c.destination); this.master.connect(this.dest);
    const len = c.sampleRate * 2; this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  setMuted(m: boolean) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.9; }

  private env(g: GainNode, t0: number, a: number, d: number, peak: number) {
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }
  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, bus: AudioNode, when = 0, attack = 0.005) {
    const c = this.ctx!, t0 = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t0 + dur);
    this.env(g, t0, attack, dur, vol); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur + attack + 0.05);
  }
  private nz(dur: number, vol: number, type: BiquadFilterType, f0: number, f1: number, when = 0, q = 1, bus?: AudioNode) {
    const c = this.ctx!, t0 = c.currentTime + when;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t0 + dur);
    const g = c.createGain(); this.env(g, t0, 0.004, dur, vol);
    s.connect(f); f.connect(g); g.connect(bus ?? this.sfxBus); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }

  sfx(name: string, v = 1) {
    if (!this.ctx) return;
    const b = this.sfxBus;
    switch (name) {
      case "step": this.nz(0.07, 0.22 * v, "lowpass", 700, 200); this.tone("sine", 110, 55, 0.09, 0.28 * v, b); break;
      case "sting": this.tone("sawtooth", 110, 110, 0.9, 0.12, b); this.tone("sawtooth", 165, 160, 0.9, 0.1, b); this.nz(0.8, 0.12, "bandpass", 300, 3000, 0, 2); break;
      case "whoosh": this.nz(0.35, 0.3 * v, "bandpass", 300, 2600, 0, 1.5); break;
      case "ding": this.tone("sine", 1318, 1318, 0.5, 0.22, b); this.tone("sine", 1976, 1976, 0.35, 0.1, b); break;
      case "ping": this.tone("sine", 1200, 1200, 0.12, 0.16, b); this.tone("sine", 1700, 1700, 0.14, 0.14, b, 0.09); break;
      case "buzz": for (let i = 0; i < 4; i++) this.tone("square", 95, 90, 0.12, 0.08, b, i * 0.2); break;
      case "zap": this.tone("sawtooth", 2400, 180, 0.3, 0.2, b); this.nz(0.25, 0.25, "highpass", 3000, 1200); break;
      case "thunder": this.nz(1.8, 0.7, "lowpass", 600, 60, 0.02); break;
      case "skid": this.nz(0.5, 0.2 * v, "bandpass", 1800, 600, 0, 3); break;
      case "gasp": this.nz(0.4, 0.14 * v, "bandpass", 900, 500, 0, 2); break;
      case "murmur": for (let i = 0; i < 4; i++) this.nz(0.5, 0.09 * v, "bandpass", 300 + i * 90, 260 + i * 70, i * 0.4, 2); break;
      case "crowdgasp": this.nz(0.7, 0.22, "bandpass", 1000, 500, 0.02, 1.5); break;
      case "slap": this.nz(0.1, 0.9, "highpass", 1500, 900); this.tone("sine", 320, 70, 0.16, 0.6, b); break;
      case "boing": this.tone("triangle", 200, 900, 0.14, 0.2, b, 0.05); this.tone("triangle", 900, 180, 0.4, 0.2, b, 0.2); break;
      case "thud": this.tone("sine", 150, 38, 0.3, 0.8, b); this.nz(0.2, 0.3, "lowpass", 500, 90); break;
      case "poof": this.nz(0.4, 0.25, "lowpass", 2000, 300); break;
      case "siren": for (let i = 0; i < 9; i++) this.tone("square", i % 2 ? 960 : 720, i % 2 ? 960 : 720, 0.3, 0.05, b, i * 0.34, 0.02); break;
      case "door": this.tone("sine", 90, 60, 0.18, 0.5, b); this.nz(0.1, 0.25, "bandpass", 900, 500); break;
      case "beep": for (let i = 0; i < 3; i++) this.tone("sine", 1000, 1000, 0.12, 0.13, b, i * 0.8 / 1); break;
      case "bell": for (let i = 0; i < 3; i++) { this.tone("sine", 2100, 2100, 0.28, 0.12, b, i * 0.16); this.tone("sine", 3100, 3100, 0.2, 0.05, b, i * 0.16); } break;
      case "sip": this.nz(0.45, 0.14, "bandpass", 500, 1400, 0, 3); this.nz(0.2, 0.1, "bandpass", 900, 500, 0.5, 3); break;
      case "key": this.nz(0.03, 0.12 * v, "highpass", 3500, 2500); break;
      case "trombone": [[233, 0], [220, 0.5], [208, 1.0], [196, 1.55]].forEach(([f, w], i) => this.tone("sawtooth", f as number, i === 3 ? 140 : f as number, i === 3 ? 1.2 : 0.42, 0.14, b, w as number, 0.03)); break;
      case "blip": this.tone("square", 180 + v * 140, 160 + v * 120, 0.05, 0.05, b); break;
      default: break;
    }
  }

  /** talk blips for on-screen characters whose lines are not narrated */
  talkBlip(t: number) {
    if (!this.ctx) return;
    const now = performance.now();
    for (const c of CUES) if (!c.tts && t >= c.t0 && t <= c.t1 && now - this.blipAt > 85) { this.blipAt = now; this.sfx("blip", c.who[0] === "apa" ? 1.6 : Math.random()); }
  }

  /** procedural score: tense news -> comic marimba -> lounge groove -> sarcastic minor */
  musicStep(t: number) {
    if (!this.ctx) return;
    const stepDur = 60 / 116 / 4;
    const n = Math.floor(t / stepDur);
    if (n === this.lastStep) return;
    if (n < this.lastStep || n > this.lastStep + 3) this.lastStep = n - 1;
    while (this.lastStep < n) { this.lastStep++; this.playStep(this.lastStep, this.lastStep * stepDur); }
  }
  resetMusic() { this.lastStep = -1; }
  private playStep(n: number, t: number) {
    const m = this.music, s = n % 16, bar = Math.floor(n / 16) % 4;
    const hz = (semi: number) => 55 * Math.pow(2, semi / 12);
    if (t < 10.2) { // tense breaking-news
      if (s % 2 === 0) this.tone("sawtooth", hz(7 + (bar === 3 ? 3 : 0)), hz(7), 0.12, 0.35, m);
      if (s === 0 || s === 8) this.tone("sawtooth", hz(19), hz(19), 0.25, 0.2, m);
      if (s % 4 === 2) this.nz(0.05, 0.25, "highpass", 6000, 5000, 0, 1, m);
      if (s === 12 && bar % 2 === 1) this.tone("square", hz(31), hz(31), 0.1, 0.12, m);
    } else if (t < 22) { // comic marimba
      const sc = [0, 3, 7, 10, 12, 10, 7, 3];
      if (t > 16.8 && t < 18.35) this.tone("triangle", hz(24 + (n % 16)), hz(24 + (n % 16)), 0.1, 0.3, m);
      else if (t < 18.4 || t > 19.3) { if (s % 2 === 0) this.tone("triangle", hz(24 + sc[(s / 2) % 8]), hz(24 + sc[(s / 2) % 8]), 0.18, 0.4, m); if (s % 8 === 0) this.tone("sine", hz(0), hz(0), 0.3, 0.45, m); }
    } else if (t < 37.6) { // lounge groove
      const bass = [0, 0, 7, 5][bar];
      if (s % 4 === 0 || s === 10) this.tone("triangle", hz(bass), hz(bass), 0.2, 0.5, m);
      if (s % 8 === 4) { for (const iv of [12, 16, 19]) this.tone("square", hz(bass + iv + 12), hz(bass + iv + 12), 0.14, 0.07, m); }
      if (s % 2 === 1) this.nz(0.04, 0.18, "highpass", 7000, 6000, 0, 1, m);
      if (s === 0 || s === 8) this.nz(0.1, 0.4, "lowpass", 200, 60, 0, 1, m);
    } else { // sarcastic minor
      if (s % 8 === 0) { this.tone("sine", hz(-2), hz(-2), 0.9, 0.6, m); this.tone("triangle", hz(10), hz(10), 0.9, 0.2, m); }
      if (s === 4 || s === 12) this.tone("triangle", hz(22 + (bar % 2) * 3), hz(22 + (bar % 2) * 3), 0.2, 0.25, m);
    }
  }

  /* ---------- Bangla voice-over (browser speech synthesis) ---------- */
  voices: SpeechSynthesisVoice[] = [];
  loadVoices() {
    if (typeof speechSynthesis === "undefined") return;
    const v = speechSynthesis.getVoices();
    if (v.length) { this.voices = v; this.voiceOK = v.some((x) => x.lang.toLowerCase().startsWith("bn")); }
  }
  speak(text: string, slot: number) {
    if (typeof speechSynthesis === "undefined" || this.muted) return;
    this.loadVoices();
    const voice = this.voices.find((x) => x.lang.toLowerCase().replace("_", "-").startsWith("bn-bd")) ?? this.voices.find((x) => x.lang.toLowerCase().startsWith("bn"));
    if (!voice) return;
    const clean = text.replace(/\*/g, "");
    const u = new SpeechSynthesisUtterance(clean);
    u.voice = voice; u.lang = voice.lang;
    const est = clean.length / 13;
    u.rate = Math.min(1.7, Math.max(0.8, est / slot)); u.pitch = 1; u.volume = 1;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  stopVoice() { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); }
}
