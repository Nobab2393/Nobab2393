// WebAudio engine: synthesized SFX, generative BGM, Bangla TTS or recordable synth "babble" voice.
import { Track } from "./lipsync";

export type VoiceMode = "tts" | "synth";
const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

const MOODS = [
  { bpm: 132, bass: [33, 33, 36, 33, 40, 33, 36, 31], lead: [69, 0, 72, 0, 76, 0, 72, 0, 69, 0, 67, 0, 64, 0, 0, 0], kick: [1, 0, 0, 0, 1, 0, 0, 1], wave: "sawtooth" as OscillatorType },
  { bpm: 144, bass: [36, 43, 36, 43, 38, 45, 38, 45], lead: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 77, 0, 81, 0, 77, 0], kick: [1, 0, 1, 0, 1, 0, 1, 1], wave: "square" as OscillatorType },
  { bpm: 112, bass: [36, 36, 41, 41, 43, 43, 41, 36], lead: [76, 0, 0, 74, 0, 72, 0, 0, 71, 0, 0, 72, 0, 74, 0, 0], kick: [1, 0, 0, 1, 0, 0, 1, 0], wave: "triangle" as OscillatorType },
  { bpm: 100, bass: [31, 0, 31, 34, 0, 36, 34, 0], lead: [67, 0, 0, 0, 70, 0, 0, 67, 0, 0, 65, 0, 0, 0, 0, 0], kick: [1, 0, 0, 0, 1, 0, 0, 0], wave: "sawtooth" as OscillatorType },
];

export class StudioAudio {
  ctx: AudioContext | null = null;
  master!: GainNode; bgm!: GainNode; sfx!: GainNode; voice!: GainNode;
  rec: MediaStreamAudioDestinationNode | null = null;
  noise!: AudioBuffer;
  mood = -1; step = 0; nextStep = 0;
  voices: SpeechSynthesisVoice[] = [];
  bnVoice: SpeechSynthesisVoice | null = null;
  msPerChar = 62;
  muted = false;

  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return this.ctx; }
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new C();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = 0.9;
    this.rec = ctx.createMediaStreamDestination();
    this.master.connect(ctx.destination); this.master.connect(this.rec);
    this.bgm = ctx.createGain(); this.bgm.gain.value = 0.16; this.bgm.connect(this.master);
    this.sfx = ctx.createGain(); this.sfx.gain.value = 0.9; this.sfx.connect(this.master);
    this.voice = ctx.createGain(); this.voice.gain.value = 0.8; this.voice.connect(this.master);
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.loadVoices();
    return ctx;
  }
  loadVoices() {
    if (typeof speechSynthesis === "undefined") return;
    const f = () => {
      this.voices = speechSynthesis.getVoices();
      this.bnVoice = this.voices.find((v) => v.lang.toLowerCase().startsWith("bn")) ?? null;
    };
    f(); speechSynthesis.onvoiceschanged = f;
  }
  hasBangla() { this.loadVoices(); return !!this.bnVoice; }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slideTo?: number, dest?: AudioNode) {
    const ctx = this.ctx!; const t = ctx.currentTime + when;
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest ?? this.sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  private noiseBurst(dur: number, vol: number, f0: number, f1: number, type: BiquadFilterType = "lowpass", when = 0, q = 1, dest?: AudioNode) {
    const ctx = this.ctx!; const t = ctx.currentTime + when;
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest ?? this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  playSfx(kind: string, vol = 1) {
    if (!this.ctx || this.muted) return;
    switch (kind) {
      case "step": this.noiseBurst(0.07, 0.5 * vol, 900, 250); this.tone(95, 0.09, "sine", 0.5 * vol, 0, 55); break;
      case "run": this.noiseBurst(0.08, 0.7 * vol, 1200, 300); this.tone(110, 0.1, "sine", 0.7 * vol, 0, 50); break;
      case "thunder": this.noiseBurst(1.8, 1.0 * vol, 500, 60, "lowpass", 0.05, 0.7); this.tone(48, 1.4, "sine", 0.7 * vol, 0, 30); break;
      case "zap": this.tone(1800, 0.35, "sawtooth", 0.35 * vol, 0, 120); this.noiseBurst(0.3, 0.5 * vol, 6000, 800, "bandpass"); break;
      case "bonk": this.tone(240, 0.16, "sine", 0.9 * vol, 0, 70); this.noiseBurst(0.05, 0.8 * vol, 3000, 800, "bandpass"); break;
      case "boing": this.tone(180, 0.5, "sine", 0.6 * vol, 0, 640); this.tone(360, 0.5, "triangle", 0.25 * vol, 0, 1280); break;
      case "whoosh": this.noiseBurst(0.35, 0.5 * vol, 400, 3500, "bandpass", 0, 1.5); break;
      case "ding": this.tone(1568, 0.5, "sine", 0.5 * vol); this.tone(2349, 0.4, "sine", 0.25 * vol); break;
      case "bell": this.tone(2093, 0.35, "sine", 0.4 * vol); this.tone(2093, 0.35, "sine", 0.4 * vol, 0.16); break;
      case "sip": this.noiseBurst(0.3, 0.35 * vol, 500, 1800, "bandpass", 0, 3); break;
      case "ahh": this.tone(300, 0.5, "triangle", 0.3 * vol, 0, 200); break;
      case "beep": this.tone(990, 0.16, "sine", 0.45 * vol); break;
      case "click": this.noiseBurst(0.025, 0.35 * vol, 4000, 2000, "highpass"); break;
      case "pop": this.tone(500, 0.1, "sine", 0.6 * vol, 0, 1200); break;
      case "tink": this.tone(2600 + Math.random() * 600, 0.14, "sine", 0.35 * vol); break;
      case "thud": this.tone(80, 0.18, "sine", 0.9 * vol, 0, 40); this.noiseBurst(0.1, 0.5 * vol, 700, 150); break;
      case "slap": this.noiseBurst(0.09, 1.0 * vol, 4000, 900, "bandpass", 0, 2); this.tone(300, 0.08, "square", 0.3 * vol, 0, 120); break;
      case "roar": this.noiseBurst(1.4, 0.6 * vol, 700, 500, "bandpass", 0, 0.8); this.tone(180, 1.2, "sawtooth", 0.15 * vol, 0, 140); break;
      case "cheer": this.noiseBurst(1.0, 0.5 * vol, 1400, 2200, "bandpass", 0, 0.7); this.tone(520, 0.7, "triangle", 0.2 * vol, 0, 800); break;
      case "sting": this.tone(NOTE(57), 0.9, "sawtooth", 0.35 * vol); this.tone(NOTE(60), 0.9, "sawtooth", 0.3 * vol); this.tone(NOTE(64), 0.9, "sawtooth", 0.3 * vol); this.noiseBurst(0.5, 0.4 * vol, 3000, 400, "bandpass"); break;
      case "wah": [0, 0.35, 0.7].forEach((w, i) => this.tone(NOTE(60 - i * 2), i === 2 ? 1.1 : 0.32, "sawtooth", 0.25 * vol, w, NOTE(58 - i * 3))); break;
      case "gasp": this.noiseBurst(0.25, 0.35 * vol, 800, 2600, "bandpass", 0, 1.5); break;
      case "notify": this.tone(1200, 0.08, "sine", 0.4 * vol); this.tone(1600, 0.12, "sine", 0.4 * vol, 0.09); break;
      case "swish": this.noiseBurst(0.22, 0.35 * vol, 2500, 600, "bandpass", 0, 1.2); break;
      default: break;
    }
  }
  setMood(m: number) { if (m !== this.mood) { this.mood = m; this.step = 0; if (this.ctx) this.nextStep = this.ctx.currentTime + 0.05; } }
  tickBgm() {
    const ctx = this.ctx; if (!ctx || this.mood < 0 || this.muted) return;
    const M = MOODS[this.mood];
    const sd = 60 / M.bpm / 4;
    while (this.nextStep < ctx.currentTime + 0.12) {
      const w = Math.max(0, this.nextStep - ctx.currentTime);
      const s = this.step % 16;
      if (s % 2 === 0) { const n = M.bass[(s / 2) % M.bass.length]; if (n) this.tone(NOTE(n), sd * 1.8, "triangle", 0.5, w, undefined, this.bgm); }
      if (s % 2 === 0 && M.kick[(s / 2) % M.kick.length]) this.tone(120, 0.12, "sine", 0.8, w, 45, this.bgm);
      if (s % 4 === 2) this.noiseBurst(0.04, 0.12, 7000, 5000, "highpass", w, 1, this.bgm);
      const l = M.lead[s]; if (l) this.tone(NOTE(l), sd * 1.4, M.wave, 0.12, w, undefined, this.bgm);
      this.step++; this.nextStep += sd;
    }
  }
  // ---------- voice ----------
  stopVoice() { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); }
  speak(text: string, dur: number, mode: VoiceMode, track: Track) {
    if (!this.ctx || this.muted) return;
    if (mode === "tts" && typeof speechSynthesis !== "undefined" && this.bnVoice) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/—/g, ", "));
      u.voice = this.bnVoice; u.lang = this.bnVoice.lang;
      const est = ([...text].length * this.msPerChar) / 1000;
      u.rate = Math.min(2, Math.max(0.85, est / dur));
      u.pitch = 0.95; u.volume = 1;
      const st = performance.now();
      u.onend = () => { const ms = (performance.now() - st) * u.rate / Math.max(1, [...text].length); this.msPerChar = this.msPerChar * 0.5 + ms * 0.5; };
      speechSynthesis.speak(u);
      return;
    }
    this.babble(track);
  }
  /** formant "voice" that follows the same viseme timeline as the lips (also capturable for recording) */
  private babble(track: Track) {
    const ctx = this.ctx!; const now = ctx.currentTime;
    const t0 = track.centers[0];
    const osc = ctx.createOscillator(); osc.type = "sawtooth";
    const vib = ctx.createOscillator(); vib.frequency.value = 5.5; const vg = ctx.createGain(); vg.gain.value = 5; vib.connect(vg); vg.connect(osc.frequency);
    const f1 = ctx.createBiquadFilter(); f1.type = "bandpass"; f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter(); f2.type = "bandpass"; f2.Q.value = 8;
    const g = ctx.createGain(); g.gain.value = 0;
    osc.connect(f1); osc.connect(f2); f1.connect(g); f2.connect(g); g.connect(this.voice);
    const end = track.centers[track.centers.length - 1] - t0 + 0.2;
    track.centers.forEach((c, i) => {
      const t = now + 0.02 + (c - t0);
      const v = track.vis[i];
      osc.frequency.setTargetAtTime(118 + (i % 5) * 7 + (i % 11 === 0 ? 18 : 0), t, 0.03);
      f1.frequency.setTargetAtTime(280 + 520 * v.o, t, 0.025);
      f2.frequency.setTargetAtTime(1300 + 700 * v.w, t, 0.025);
      g.gain.setTargetAtTime(v.o > 0.05 ? 1.1 : 0.04, t, 0.02);
    });
    osc.start(now); vib.start(now); osc.stop(now + end + 0.3); vib.stop(now + end + 0.3);
  }
  stopAll() { this.stopVoice(); this.mood = -1; }
}
