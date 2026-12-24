import { Phrase } from "./face";

export type SfxName =
  | "memeDrop" | "whoosh" | "step" | "thud" | "pop" | "fire" | "kick" | "snare" | "heart" | "glitch" | "violin"
  | "flute" | "door" | "bang" | "sizzle" | "ding" | "bass" | "chew" | "boing" | "gulp" | "scream" | "horn" | "stop" | "ping";

export interface SfxEvent {
  t: number;
  name: SfxName;
  v?: number; // volume
  f?: number; // pitch / param
  d?: number; // duration
}

export class AudioKit {
  ctx: AudioContext;
  master: GainNode;
  stream: MediaStreamAudioDestinationNode;
  noiseBuf: AudioBuffer;
  muted = false;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);
    this.stream = this.ctx.createMediaStreamDestination();
    this.master.connect(this.stream);
    const len = this.ctx.sampleRate * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  resume() {
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }
  setMuted(m: boolean) {
    this.muted = m;
    this.master.gain.value = m ? 0 : 0.7;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, vib = 0, delay = 0) {
    const c = this.ctx;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    if (vib) {
      const l = c.createOscillator();
      const lg = c.createGain();
      l.frequency.value = 6;
      lg.gain.value = vib;
      l.connect(lg);
      lg.connect(o.frequency);
      l.start(t0);
      l.stop(t0 + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  private noise(dur: number, freq: number, vol: number, type: BiquadFilterType = "lowpass", slideTo?: number, delay = 0) {
    const c = this.ctx;
    const t0 = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.03, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t0);
    s.stop(t0 + dur + 0.05);
  }

  play(e: SfxEvent) {
    if (this.muted) return;
    const v = e.v ?? 1;
    switch (e.name) {
      case "memeDrop":
        this.tone(160, 0.9, "sine", 0.9 * v, 28);
        this.noise(0.5, 3000, 0.25 * v, "lowpass", 200);
        this.tone(70, 1.2, "sawtooth", 0.18 * v, 30);
        break;
      case "whoosh": this.noise(e.d ?? 0.35, 400, 0.35 * v, "bandpass", 3500); break;
      case "step": this.noise(0.09, 700 + (e.f ?? 0) * 200, 0.28 * v, "lowpass"); this.tone(90, 0.08, "sine", 0.2 * v, 50); break;
      case "thud": this.tone(110, 0.25, "sine", 0.7 * v, 40); this.noise(0.18, 500, 0.3 * v); break;
      case "pop": this.tone(500, 0.12, "sine", 0.4 * v, 1100); break;
      case "fire": this.noise(e.d ?? 2.5, 2400, 0.22 * v, "highpass", 1200); this.noise(e.d ?? 2.5, 300, 0.2 * v, "lowpass", 160); break;
      case "kick": this.tone(140, 0.22, "sine", 0.8 * v, 38); break;
      case "snare": this.noise(0.14, 2200, 0.35 * v, "highpass"); this.tone(190, 0.08, "triangle", 0.25 * v); break;
      case "heart":
        this.tone(62, 0.16, "sine", 0.95 * v, 40);
        this.tone(55, 0.2, "sine", 0.7 * v, 36, 0, 0.2);
        break;
      case "glitch":
        for (let i = 0; i < 6; i++) this.tone(200 + Math.random() * 1600, 0.05, "square", 0.12 * v, undefined, 0, i * 0.045);
        this.noise(0.3, 6000, 0.14 * v, "highpass");
        break;
      case "violin": {
        const base = e.f ?? 440;
        [1, 0.89, 0.79, 0.67].forEach((m, i) => this.tone(base * m, 0.5, "sawtooth", 0.1 * v, undefined, 4, i * 0.45));
        break;
      }
      case "flute":
        [880, 988, 1175, 988, 1319, 1175].forEach((f, i) => this.tone(f, 0.14, "sine", 0.22 * v, f * 1.02, 8, i * 0.12));
        break;
      case "door": this.tone(220, 0.25, "triangle", 0.25 * v, 160); this.tone(1800, 0.5, "sine", 0.08 * v, 1700); break;
      case "bang": this.noise(0.4, 1500, 0.7 * v, "lowpass", 100); this.tone(90, 0.4, "sine", 0.8 * v, 30); break;
      case "sizzle": this.noise(e.d ?? 1.2, 5000, 0.12 * v, "highpass"); break;
      case "ding": this.tone(1400, 0.6, "sine", 0.3 * v); this.tone(2100, 0.4, "sine", 0.12 * v); break;
      case "bass": this.tone(e.f ?? 82, e.d ?? 0.3, "sawtooth", 0.2 * v, (e.f ?? 82) * 0.97); break;
      case "chew": this.noise(0.07, 900, 0.18 * v, "bandpass"); break;
      case "boing": this.tone(300, 0.35, "sine", 0.35 * v, 900, 14); break;
      case "gulp": this.tone(260, 0.16, "sine", 0.3 * v, 90); break;
      case "scream": this.tone(900, 0.7, "sawtooth", 0.18 * v, 1500, 20); this.tone(1350, 0.7, "square", 0.08 * v, 2100, 20); break;
      case "horn": this.tone(330, 0.4, "square", 0.12 * v, 320); this.tone(415, 0.4, "square", 0.1 * v, 410); break;
      case "stop": this.master.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.01); setTimeout(() => !this.muted && (this.master.gain.value = 0.7), 60); break;
      case "ping": this.tone(e.f ?? 1000, 0.1, "sine", 0.15 * v); break;
    }
  }
}

// ---------------- Bangla TTS ----------------
export function pickBanglaVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const vs = window.speechSynthesis.getVoices();
  return (
    vs.find((v) => v.lang.toLowerCase().replace("_", "-") === "bn-bd") ||
    vs.find((v) => v.lang.toLowerCase().startsWith("bn")) ||
    vs.find((v) => /bangla|bengali/i.test(v.name)) ||
    null
  );
}

export function speakPhrase(ph: Phrase, voice: SpeechSynthesisVoice | null, userRate = 1) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !voice) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(ph.text.replace(/[…—]/g, ", "));
  u.voice = voice;
  u.lang = voice.lang;
  const secs = Math.max(0.5, ph.t1 - ph.t0);
  const chars = ph.text.replace(/[\s,।!?…—'"]/g, "").length;
  const est = chars / 11; // seconds at rate 1 (rough)
  u.rate = Math.min(2, Math.max(0.8, (ph.rate ?? est / secs) * userRate));
  u.pitch = ph.pitch ?? 0.8;
  u.volume = 1;
  synth.speak(u);
}
export function stopSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
