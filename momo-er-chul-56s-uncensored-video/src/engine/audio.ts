// @ts-nocheck
/* eslint-disable */
import { clamp } from "./util";

const SCALE = [0, 2, 4, 7, 9];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioEngine {
  ctx: any = null; master: any = null; dest: any = null; sfxBus: any = null; musBus: any = null; voiceBus: any = null;
  enabled = true; lastN = -1; lastStep: any = {}; noiseBuf: any = null; bnVoice: any = null; speaking: any = null; timers: any[] = [];
  vo: any = null; voGain: any = null; voFilter: any = null; voOsc2: any = null; speechOK = false;

  init(existingCtx: any = null) {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = typeof window !== "undefined" ? (window.AudioContext || window.webkitAudioContext) : null;
    this.ctx = existingCtx || new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.9;
    this.dest = typeof this.ctx.createMediaStreamDestination === "function" ? this.ctx.createMediaStreamDestination() : null;
    this.master.connect(this.ctx.destination);
    if (this.dest) this.master.connect(this.dest);
    this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.master);
    this.musBus = this.ctx.createGain(); this.musBus.gain.value = 0.35; this.musBus.connect(this.master);
    this.voiceBus = this.ctx.createGain(); this.voiceBus.gain.value = 0.8; this.voiceBus.connect(this.master);
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // fallback "voice" (formant babble) driven by lip-sync amplitude
    this.vo = this.ctx.createOscillator(); this.vo.type = "sawtooth"; this.vo.frequency.value = 120;
    this.voOsc2 = this.ctx.createOscillator(); this.voOsc2.type = "square"; this.voOsc2.frequency.value = 121;
    this.voFilter = this.ctx.createBiquadFilter(); this.voFilter.type = "bandpass"; this.voFilter.frequency.value = 700; this.voFilter.Q.value = 3;
    this.voGain = this.ctx.createGain(); this.voGain.gain.value = 0;
    this.vo.connect(this.voFilter); this.voOsc2.connect(this.voFilter); this.voFilter.connect(this.voGain); this.voGain.connect(this.voiceBus);
    this.vo.start(); this.voOsc2.start();
    try {
      const pick = () => { const v = window.speechSynthesis.getVoices(); this.bnVoice = v.find((x) => /^bn/i.test(x.lang)) || v.find((x) => /bengali|bangla/i.test(x.name)) || null; };
      pick(); window.speechSynthesis.onvoiceschanged = pick;
    } catch (e) {}
  }
  setVolume(v) { if (this.master) this.master.gain.value = v; }

  // ---------- helpers
  noise(t, dur, f0, f1, gain, type = "bandpass", q = 1) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start(t); s.stop(t + dur + 0.05);
  }
  tone(t, dur, f0, f1, gain, type = "sine", bus = null) {
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(bus || this.sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }

  // ---------- sfx
  play(kind, vol = 1, at = null) {
    if (!this.ctx || !this.enabled) return;
    const t = at ?? (this.ctx.currentTime + 0.005);
    switch (kind) {
      case "punch": this.noise(t, 0.12, 1800, 300, 0.7 * vol); this.tone(t, 0.14, 160, 60, 0.9 * vol, "sine"); break;
      case "kick": this.noise(t, 0.18, 1400, 200, 0.8 * vol); this.tone(t, 0.2, 130, 45, 1.0 * vol, "sine"); break;
      case "boom": this.noise(t, 0.5, 1200, 80, 1.0 * vol, "lowpass"); this.tone(t, 0.5, 110, 30, 1.2 * vol, "sine"); this.tone(t + 0.02, 0.3, 300, 80, 0.4, "square"); break;
      case "thud": this.noise(t, 0.25, 500, 60, 0.9 * vol, "lowpass"); this.tone(t, 0.25, 90, 35, 1.0 * vol); break;
      case "door": this.noise(t, 0.35, 900, 100, 1 * vol, "lowpass"); this.tone(t, 0.3, 200, 50, 1.1 * vol, "triangle"); this.tone(t + 0.25, 0.4, 140, 90, 0.4, "sawtooth"); break;
      case "slam": this.noise(t, 0.22, 1500, 150, 0.9 * vol); this.tone(t, 0.2, 180, 70, 0.8 * vol, "triangle"); break;
      case "plate": this.tone(t, 0.12, 1800, 1500, 0.3, "triangle"); this.noise(t, 0.05, 5000, 3000, 0.3, "highpass"); break;
      case "stool": this.noise(t, 0.12, 1200, 400, 0.6 * vol); this.tone(t, 0.12, 300, 180, 0.5, "square"); this.tone(t + 0.16, 0.1, 260, 160, 0.3, "square"); break;
      case "gasp": this.noise(t, 0.28, 800, 2400, 0.35, "bandpass", 0.8); break;
      case "caw": for (let i = 0; i < 3; i++) this.tone(t + i * 0.17, 0.14, 900, 500, 0.12, "sawtooth"); break;
      case "bark": this.tone(t, 0.12, 380, 220, 0.25, "sawtooth"); this.noise(t, 0.1, 1200, 500, 0.2); this.tone(t + 0.22, 0.12, 400, 230, 0.2, "sawtooth"); break;
      case "bleep": this.tone(t, 0.42, 1000, 1000, 0.18, "sine", this.voiceBus); break;
      case "foot": this.noise(t, 0.06, 600, 150, 0.35 * vol, "lowpass"); this.tone(t, 0.06, 90, 50, 0.3 * vol); break;
      case "run": this.noise(t, 0.07, 800, 200, 0.5 * vol, "lowpass"); this.tone(t, 0.08, 110, 55, 0.4 * vol); break;
    }
  }
  steps(info, camX, T, at = null) {
    if (!info || !info.steps) return;
    for (const s of info.steps) {
      const n = Math.floor(s.cyc * 2);
      const prev = this.lastStep[s.id];
      this.lastStep[s.id] = n;
      if (prev === undefined || n === prev || Math.abs(n - prev) > 2) continue;
      const d = Math.abs(s.x - camX);
      const vol = clamp(1 - d / 1300, 0, 1);
      if (vol > 0.05 && n > prev) this.play(s.run ? "run" : "foot", vol * (s.id[0] === "E" ? 0.4 : 0.9), at);
    }
  }
  resetTracking() { this.lastN = -1; this.lastStep = {}; }

  // ---------- music: light bed, rises on action
  music(T, at = null) {
    if (!this.ctx || !this.enabled) return;
    const chase = T >= 29.5 && T < 36, fight = T >= 9 && T < 20, calm = T >= 36;
    const rate = chase ? 6 : fight ? 5 : 4; // steps per second
    const n = Math.floor(T * rate);
    if (n === this.lastN) return;
    if (this.lastN >= 0 && Math.abs(n - this.lastN) > 3) { this.lastN = n; return; }
    this.lastN = n;
    const t = at ?? (this.ctx.currentTime + 0.01);
    const bar = Math.floor(n / 8) % 4, root = [48, 53, 55, 50][bar];
    const idx = (n * 3 + Math.floor(n / 5)) % 5;
    const oct = (n % 8 === 0 ? 12 : 0) + (chase ? 12 : 0);
    const vol = fight || chase ? 0.16 : calm ? 0.09 : 0.11;
    if (n % 2 === 0 || chase) this.tone(t, 0.18, mtof(root + 12 + SCALE[idx] + oct), mtof(root + 12 + SCALE[idx] + oct) * 0.99, vol, calm ? "sine" : "triangle", this.musBus);
    if (n % 4 === 0) this.tone(t, 0.3, mtof(root - 12), mtof(root - 12) * 0.98, vol * 2, "sine", this.musBus);
    if ((chase || fight) && n % 2 === 1) this.noise2(t, 0.05, 0.05);
    if (!calm && n % 4 === 2) this.tone(t, 0.1, 180, 90, 0.08, "sine", this.musBus);
  }
  noise2(t, dur, g) { this.noise(t, dur, 7000, 6000, g, "highpass"); }

  // ---------- voice
  speakLine(line, T) {
    if (!this.ctx || !this.enabled) return;
    this.stopSpeech();
    this.speaking = line;
    const words = line.text.split(/\s+/);
    const keep = [], bl = [];
    words.forEach((w, i) => { if (w.includes("*")) bl.push(i / words.length); else keep.push(w); });
    const dur = line.t1 - line.t0 - (T - line.t0);
    for (const r of bl) this.timers.push(setTimeout(() => this.play("bleep"), Math.max(0, (r * (line.t1 - line.t0) - (T - line.t0)) * 1000)));
    if (this.bnVoice && "speechSynthesis" in window) {
      this.speechOK = true;
      try {
        const u = new SpeechSynthesisUtterance(keep.join(" "));
        u.voice = this.bnVoice; u.lang = this.bnVoice.lang;
        u.rate = clamp(keep.join(" ").length / (Math.max(1, dur) * 11), 0.8, 1.7);
        u.pitch = line.voice === "k" ? 0.75 : line.voice === "r" ? 1.0 : 0.9;
        u.volume = 1;
        window.speechSynthesis.speak(u);
      } catch (e) { this.speechOK = false; }
    } else this.speechOK = false;
  }
  stopSpeech() {
    this.timers.forEach(clearTimeout); this.timers = [];
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    this.speaking = null;
    if (this.voGain) this.voGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
  }
  /** formant babble that follows lip-sync (used when no Bangla TTS voice exists, and always for recording) */
  babble(vis, line) {
    if (!this.ctx || !this.voGain) return;
    const amp = vis && this.enabled ? clamp(vis.o, 0, 1) : 0;
    const base = line ? (line.voice === "k" ? 98 : line.voice === "r" ? 128 : 112) : 110;
    const now = this.ctx.currentTime;
    const use = !this.speechOK;
    this.voGain.gain.setTargetAtTime(use ? amp * 0.16 : 0, now, 0.02);
    if (vis) {
      this.vo.frequency.setTargetAtTime(base * (1 + 0.08 * Math.sin(now * 9)), now, 0.03);
      this.voOsc2.frequency.setTargetAtTime(base * 1.01 * (1 + 0.08 * Math.sin(now * 9)), now, 0.03);
      this.voFilter.frequency.setTargetAtTime(vis.r > 0.5 ? 450 : vis.w > 1.2 ? 2200 : 800 + vis.o * 600, now, 0.03);
    }
  }
}
