/* eslint-disable @typescript-eslint/no-explicit-any */
// WebAudio: synthesized SFX + light background music + browser TTS for the narrator and the 2 dialogue lines
type OscT = OscillatorType;

export class AV {
  ctx: AudioContext | null = null;
  master!: GainNode; musicG!: GainNode; sfxG!: GainNode; dest!: MediaStreamAudioDestinationNode;
  noiseBuf!: AudioBuffer;
  muted = false; voiceOn = true; musicOn = true;
  mood: string | null = null; nextT = 0; stepI = 0;
  voice: SpeechSynthesisVoice | null = null;
  hasVoice = false;

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    const c: AudioContext = new AC();
    this.ctx = c;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    this.musicG = c.createGain(); this.musicG.gain.value = 0.16;
    this.sfxG = c.createGain(); this.sfxG.gain.value = 0.55;
    this.musicG.connect(this.master); this.sfxG.connect(this.master);
    this.master.connect(c.destination);
    this.dest = c.createMediaStreamDestination(); this.master.connect(this.dest);
    const len = c.sampleRate * 2; this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const pick = () => {
      const vs = window.speechSynthesis?.getVoices() ?? [];
      this.voice = vs.find((v) => v.lang.toLowerCase().replace("_", "-").startsWith("bn")) ?? null;
      this.hasVoice = !!this.voice;
    };
    pick();
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = pick;
  }
  setMuted(m: boolean) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.9; if (m) this.cancelSpeech(); }
  now() { return this.ctx ? this.ctx.currentTime : 0; }

  // ---- primitives ----
  osc(type: OscT, f: number, at: number, dur: number, vol: number, f2?: number, dst?: AudioNode, vib = 0) {
    const c = this.ctx!; const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.02, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    if (vib) { const l = c.createOscillator(); const lg = c.createGain(); l.frequency.value = 6; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(at); l.stop(at + dur + 0.05); }
    o.connect(g); g.connect(dst ?? this.sfxG); o.start(at); o.stop(at + dur + 0.05);
  }
  noise(at: number, dur: number, vol: number, type: BiquadFilterType, f: number, f2?: number, q = 1, dst?: AudioNode) {
    const c = this.ctx!; const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, at); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, at + dur); fl.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.03, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(fl); fl.connect(g); g.connect(dst ?? this.sfxG); s.start(at); s.stop(at + dur + 0.05);
  }

  // ---- footsteps (called on every foot plant) ----
  step() {
    if (!this.ctx || this.muted) return; const t = this.now();
    this.noise(t, 0.08, 0.35, "lowpass", 700, 200); this.osc("sine", 110, t, 0.09, 0.4, 60);
  }
  sfx(name: string) {
    if (!this.ctx || this.muted) return;
    const t = this.now() + 0.01;
    const o = (ty: OscT, f: number, a: number, d: number, v: number, f2?: number, vib = 0) => this.osc(ty, f, t + a, d, v, f2, undefined, vib);
    const n = (a: number, d: number, v: number, ty: BiquadFilterType, f: number, f2?: number, q = 1) => this.noise(t + a, d, v, ty, f, f2, q);
    switch (name) {
      case "violin": for (const f of [196, 233.1, 294]) { o("sawtooth", f, 0, 2.4, 0.07, undefined, 3); o("sawtooth", f * 1.006, 0, 2.4, 0.05, undefined, 3); } o("sawtooth", 98, 0, 2.6, 0.1); break;
      case "bleat": { for (const [f, v] of [[260, 0.2], [520, 0.1], [780, 0.07]]) o("sawtooth", f, 0, 0.9, v, f * 0.82, 14); n(0, 0.9, 0.2, "bandpass", 1100, 700, 4); break; }
      case "goatLaugh": for (let i = 0; i < 6; i++) { o("sawtooth", 420, i * 0.18, 0.14, 0.14, 300, 20); n(i * 0.18, 0.12, 0.1, "bandpass", 1300, 900, 3); } break;
      case "flash": n(0, 0.12, 0.5, "highpass", 3000); o("sine", 3500, 0, 0.3, 0.1, 6000); break;
      case "camera": n(0, 0.03, 0.5, "highpass", 4000); n(0.05, 0.04, 0.4, "bandpass", 2500); break;
      case "cup": o("sine", 1800, 0, 0.12, 0.3, 1400); o("sine", 2400, 0.09, 0.1, 0.2); n(0, 0.05, 0.3, "highpass", 3000); o("sine", 1700, 0.28, 0.08, 0.15); break;
      case "cashreg": o("sine", 1500, 0, 0.35, 0.25); o("sine", 2300, 0.08, 0.5, 0.22); for (let i = 0; i < 6; i++) n(i * 0.025, 0.02, 0.3, "highpass", 3500); break;
      case "glass": n(0, 0.35, 0.5, "highpass", 4000, 2500); for (let i = 0; i < 6; i++) o("sine", 2500 + Math.random() * 3000, 0.04 + i * 0.07, 0.12, 0.12); break;
      case "murmur": for (let i = 0; i < 7; i++) n(i * 0.35, 0.5, 0.1, "bandpass", 500 + i * 80, 400 + i * 50, 2); break;
      case "typing": for (let i = 0; i < 22; i++) n(i * 0.09 + Math.random() * 0.03, 0.02, 0.22, "highpass", 2500); break;
      case "bus": n(0, 3.8, 0.12, "lowpass", 220, 260, 2); o("sawtooth", 60, 0, 3.8, 0.05); break;
      case "boing": o("sine", 300, 0, 0.35, 0.3, 700, 8); break;
      case "buzz": o("square", 140, 0, 0.18, 0.18, undefined, 30); o("square", 150, 0.22, 0.18, 0.18, undefined, 30); break;
      case "spit": n(0, 0.45, 0.45, "bandpass", 900, 2500, 1.5); break;
      case "flatline": o("sine", 1000, 0, 2.2, 0.16); break;
      case "alarm": for (let i = 0; i < 6; i++) { o("square", i % 2 ? 660 : 880, i * 0.25, 0.24, 0.1); } break;
      case "thunder": n(0, 2.4, 0.7, "lowpass", 600, 80); n(0, 0.2, 0.5, "highpass", 2000); break;
      case "static": n(0, 0.9, 0.2, "highpass", 1500); o("sine", 60, 0, 0.8, 0.2); break;
      case "pop": o("sine", 800, 0, 0.1, 0.3, 200); break;
      case "brake": o("sawtooth", 2200, 0, 1.4, 0.07, 700); n(0, 1.4, 0.25, "bandpass", 3000, 1200, 6); o("sine", 70, 1.1, 0.3, 0.4, 40); break;
      case "page": n(0, 0.25, 0.3, "bandpass", 3000, 1000, 1); break;
      case "pat": o("sine", 140, 0, 0.1, 0.3, 80); o("sine", 140, 0.3, 0.1, 0.3, 80); break;
      case "wind": n(0, 3.5, 0.18, "bandpass", 400, 900, 1); break;
      case "clang": for (const f of [620, 1130, 1700, 2380]) o("sine", f, 0, 0.9, 0.16); n(0, 0.05, 0.5, "highpass", 2000); break;
      case "door": o("sawtooth", 120, 0, 0.9, 0.08, 220, 10); n(0, 0.9, 0.06, "bandpass", 900, 1800, 5); o("sine", 80, 1.0, 0.2, 0.4, 45); break;
      case "thud": o("sine", 90, 0, 0.15, 0.4, 45); break;
      case "tick": o("sine", 1700, 0, 0.04, 0.4); break;
      case "clock": o("square", 900, 0, 0.03, 0.2); break;
      case "whistle": { const mel = [880, 988, 1175, 988, 880, 784, 880, 1047, 880, 784]; mel.forEach((f, i) => o("sine", f, i * 0.45, 0.4, 0.14, f * 1.02, 8)); break; }
      case "balloon": n(0, 0.9, 0.35, "highpass", 3000, 800); o("sawtooth", 1200, 0, 0.8, 0.05, 300); break;
      case "trombone": [[196, 0], [185, 0.5], [175, 1.0]].forEach(([f, a], i) => { o("sawtooth", f, a, 0.45, 0.2, f * (i === 2 ? 0.7 : 0.98), 5); o("square", f * 2, a, 0.45, 0.05); }); break;
      case "cuff": o("sine", 2800, 0, 0.05, 0.3); o("sine", 3300, 0.1, 0.05, 0.3); n(0, 0.06, 0.3, "highpass", 4000); break;
      case "ping": o("sine", 1800, 0, 0.4, 0.2); break;
    }
  }

  // ---- music ----
  setMood(m: string | null) { if (m !== this.mood) { this.mood = m; this.stepI = 0; if (this.ctx) this.nextT = this.now() + 0.05; } }
  musicTick() {
    if (!this.ctx || !this.mood || !this.musicOn || this.muted) return;
    const c = this.ctx;
    while (this.nextT < c.currentTime + 0.3) { const d = this.step8(this.mood, this.stepI, Math.max(this.nextT, c.currentTime)); this.nextT += d; this.stepI++; }
  }
  private step8(mood: string, i: number, t: number): number {
    const m = this.musicG;
    const bass = (f: number, d = 0.2, v = 0.35, ty: OscT = "triangle") => this.osc(ty, f, t, d, v, undefined, m);
    const kick = () => this.osc("sine", 140, t, 0.16, 0.6, 45, m);
    const hat = (v = 0.1) => this.noise(t, 0.04, v, "highpass", 7000, undefined, 1, m);
    const R = 55;
    const hz = (s: number, o = 1) => R * o * Math.pow(2, s / 12);
    switch (mood) {
      case "funk": { const dur = 60 / 112 / 2; const b = [0, 0, 7, 0, 5, 0, 3, 5][i % 8]; bass(hz(b, 2), dur * 0.9); if (i % 4 === 0) kick(); hat(i % 2 ? 0.08 : 0.04); const mel = [12, -1, 15, 12, -1, 10, 12, -1][i % 8]; if (mel >= 0) this.osc("square", hz(mel, 8), t, dur * 0.7, 0.08, undefined, m); return dur; }
      case "tense": { const dur = 60 / 120 / 2; bass(hz([0, 0, 1, 0][i % 4], 2), dur, 0.4, "sawtooth"); if (i % 4 === 0) { kick(); } if (i % 2) hat(0.06); if (i % 8 === 4) this.osc("sawtooth", hz(12 + (i % 16), 4), t, dur * 3, 0.05, undefined, m); return dur; }
      case "dread": { const dur = 0.5; if (i % 4 === 0) this.osc("sawtooth", hz(-12, 2), t, 2, 0.25, undefined, m, 2); if (i % 2) this.osc("sine", 1500, t, 0.03, 0.05, undefined, m); return dur; }
      case "suspense": { const dur = 0.43; if (i % 4 === 0) for (const s of [0, 3, 7]) this.osc("sawtooth", hz(s + 12, 2), t, 1.6, 0.06, undefined, m, 3); if (i % 8 === 6) kick(); return dur; }
      case "drama": { const dur = 60 / 76 / 2; if (i % 8 === 0) for (const s of [0, 3, 7]) this.osc("sawtooth", hz(s + 12, 2), t, dur * 7, 0.05, undefined, m, 2); if (i % 4 === 0) kick(); bass(hz(0, 1), dur * 1.5, 0.35, "sine"); return dur; }
      case "sad": { const dur = 60 / 60 / 2; const nn = [0, 3, 7, 3, 5, 3, 2, 3][i % 8]; this.osc("sine", hz(nn, 4), t, dur * 1.8, 0.2, undefined, m); if (i % 8 === 0) bass(hz(-12, 2), dur * 8, 0.3, "sine"); return dur; }
      case "sneaky": { const dur = 60 / 100 / 2; const nn = [0, -1, 3, -1, 5, 3, -1, 1][i % 8]; if (nn >= 0) this.osc("triangle", hz(nn, 4), t, dur * 0.5, 0.35, undefined, m); if (i % 4 === 2) hat(0.05); return dur; }
      case "comic": { const dur = 60 / 128 / 2; if (i % 2 === 0) bass(hz([0, 7, 5, 7][(i / 2) % 4], 2), dur * 1.4, 0.4); else for (const s of [4, 7]) this.osc("square", hz(s, 8), t, dur * 0.5, 0.04, undefined, m); if (i % 4 === 0) kick(); return dur; }
    }
    return 0.25;
  }

  // ---- speech ----
  cancelSpeech() { try { window.speechSynthesis?.cancel(); } catch { /* ignore */ } }
  speak(text: string, who: "narrator" | "ifat" | "matiur", dur: number) {
    if (!this.voiceOn || this.muted || !window.speechSynthesis) return;
    const clean = text.replace(/\*/g, "");
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = "bn-BD"; if (this.voice) u.voice = this.voice; else return;
    const est = clean.length / 12.5; // seconds at rate 1
    u.rate = Math.min(1.9, Math.max(0.85, est / Math.max(0.5, dur)));
    u.pitch = who === "ifat" ? 1.4 : who === "matiur" ? 0.55 : 0.75;
    u.volume = 1;
    try { window.speechSynthesis.speak(u); } catch { /* ignore */ }
  }
}
export const av = new AV();
