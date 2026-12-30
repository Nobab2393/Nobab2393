import { allSyllables, LINES } from "./script";
import { T, type Frame } from "./director";

export type VoiceMode = "auto" | "tts" | "babble" | "off";

export const SFX: [number, string][] = [
  [0.08, "boom"],
  [0.12, "bell"],
  [0.14, "flap"],
  [T.twenty, "pop"],
  [T.iphone, "sparkle"],
  [5.0, "whoosh"],
  [T.mess, "pop"],
  [T.kidney, "gasp"],
  [T.social, "sparkle"],
  [T.abdar, "pop"],
  [T.cup + 0.4, "clink"],
  [T.cup + 0.75, "sip"],
  [15.75, "clink"],
  [15.82, "whoosh"],
  [T.n10, "cash"],
  [T.n20, "cash"],
  [T.n50, "cash"],
  [T.n100, "cash"],
  [16.5, "thud"],
  [T.push, "pop"],
  [18.45, "whoosh"],
  [19.9, "skid"],
  [20.5, "click"],
  [22.45, "ding"],
  [T.lb, "pop"],
  [24.0, "whoosh"],
  [24.9, "pop"],
  [T.scan + 0.05, "beep"],
  [T.scan + 0.45, "beep"],
  [29.2, "pop"],
];

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  dest: MediaStreamAudioDestinationNode | null = null;
  mode: VoiceMode = "auto";
  muted = false;
  private prevT = -1;
  private lastBeat = -1;
  private footPrev = { l: 0, r: 0, air: 0 };
  private ttsVoice: SpeechSynthesisVoice | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private lastScribble = 0;

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.dest);
    const n = this.ctx.sampleRate * 1;
    this.noiseBuf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    if (typeof speechSynthesis !== "undefined") {
      const pick = () => {
        const v = speechSynthesis.getVoices();
        this.ttsVoice = v.find((x) => x.lang.toLowerCase().startsWith("bn")) ?? null;
      };
      pick();
      speechSynthesis.onvoiceschanged = pick;
    }
  }
  hasBanglaVoice() {
    return !!this.ttsVoice;
  }
  resume() {
    this.ctx?.resume();
  }
  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
    if (m && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }
  reset(t = 0) {
    this.prevT = t - 0.001;
    this.lastBeat = Math.floor(t * 4.0);
    this.footPrev = { l: 0, r: 0, air: 0 };
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }
  stopSpeech() {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  // ---------- primitives ----------
  private tone(freq: number, dur: number, type: OscillatorType, vol: number, when = 0, slideTo?: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    const t0 = c.currentTime + when;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  private noise(dur: number, vol: number, f0: number, f1: number, q = 1, type: BiquadFilterType = "bandpass", when = 0) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf!;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    const t0 = c.currentTime + when;
    f.frequency.setValueAtTime(f0, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t0);
    s.stop(t0 + dur + 0.05);
  }

  sfx(name: string) {
    if (!this.ctx) return;
    switch (name) {
      case "boom":
        this.tone(120, 0.9, "sine", 0.9, 0, 34);
        this.noise(0.5, 0.5, 900, 60, 0.7, "lowpass");
        break;
      case "bell":
        [880, 1320, 1760, 2217].forEach((f, i) => this.tone(f, 1.6 - i * 0.2, "sine", 0.18 / (i + 1), 0.02));
        break;
      case "flap":
        this.noise(0.3, 0.12, 3000, 800, 2, "bandpass");
        break;
      case "pop":
        this.tone(520, 0.12, "sine", 0.28, 0, 900);
        break;
      case "sparkle":
        [1568, 2093, 2637, 3136].forEach((f, i) => this.tone(f, 0.25, "triangle", 0.1, i * 0.05));
        break;
      case "whoosh":
        this.noise(0.45, 0.35, 400, 4000, 0.8, "bandpass");
        break;
      case "gasp":
        this.noise(0.28, 0.25, 1200, 2600, 1.2, "bandpass");
        break;
      case "clink":
        this.tone(2400, 0.12, "triangle", 0.15);
        this.tone(3100, 0.1, "triangle", 0.1, 0.03);
        break;
      case "sip":
        this.noise(0.35, 0.12, 900, 500, 3, "bandpass");
        break;
      case "cash":
        this.noise(0.18, 0.28, 5000, 7000, 2, "highpass");
        this.tone(1760, 0.14, "triangle", 0.12, 0.02);
        this.tone(2349, 0.2, "triangle", 0.12, 0.08);
        break;
      case "thud":
        this.tone(95, 0.25, "sine", 0.7, 0, 45);
        this.noise(0.12, 0.2, 500, 150, 0.7, "lowpass");
        break;
      case "step":
        this.tone(110, 0.1, "sine", 0.35, 0, 55);
        this.noise(0.07, 0.14, 1400, 400, 0.9, "bandpass");
        break;
      case "skid":
        this.noise(0.4, 0.3, 2200, 900, 4, "bandpass");
        break;
      case "click":
        this.tone(1800, 0.04, "square", 0.1);
        this.tone(1200, 0.05, "square", 0.08, 0.06);
        break;
      case "scribble":
        this.noise(0.05, 0.16, 3500 + Math.random() * 1500, 2000, 3, "bandpass");
        break;
      case "ding":
        [1047, 1319, 1568].forEach((f, i) => this.tone(f, 0.5, "triangle", 0.18, i * 0.09));
        break;
      case "beep":
        this.tone(1568, 0.1, "square", 0.12);
        break;
    }
  }

  private musicBeat(step: number, big: boolean) {
    // 8th-note groove at ~120 bpm in C major pentatonic: light, bouncy
    const bass = [130.8, 130.8, 196, 196, 174.6, 174.6, 196, 220];
    const arp = [523, 659, 784, 659, 587, 784, 880, 784];
    const i = step % 8;
    const v = big ? 1.5 : 1;
    if (i % 2 === 0) this.tone(bass[i], 0.22, "triangle", 0.11 * v);
    this.tone(arp[(i + (Math.floor(step / 8) % 2) * 2) % 8], 0.13, "square", 0.022 * v);
    if (i % 4 === 2) this.noise(0.05, 0.05 * v, 7000, 7000, 1, "highpass");
  }

  private babble(shape: string, dur: number, energy: number, lab: boolean) {
    const c = this.ctx!;
    const t0 = c.currentTime;
    const o = c.createOscillator();
    o.type = "sawtooth";
    const base = 128 + Math.random() * 14;
    o.frequency.setValueAtTime(base * 1.1, t0);
    o.frequency.linearRampToValueAtTime(base * (0.9 + Math.random() * 0.2), t0 + dur);
    const F: Record<string, [number, number]> = { AA: [800, 1200], OO: [400, 800], EE: [310, 2300], E: [550, 1900], O: [600, 1000] };
    const [f1, f2] = F[shape] ?? F.O;
    const b1 = c.createBiquadFilter();
    b1.type = "bandpass";
    b1.frequency.value = f1;
    b1.Q.value = 5;
    const b2 = c.createBiquadFilter();
    b2.type = "bandpass";
    b2.frequency.value = f2;
    b2.Q.value = 7;
    const g = c.createGain();
    const vol = 0.22 * energy;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + (lab ? 0.04 : 0.015));
    g.gain.linearRampToValueAtTime(vol * 0.7, t0 + dur * 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    o.connect(b1).connect(g);
    o.connect(b2).connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  private speakLine(i: number) {
    if (typeof speechSynthesis === "undefined" || !this.ttsVoice) return;
    const l = LINES[i];
    const u = new SpeechSynthesisUtterance(l.text);
    u.voice = this.ttsVoice;
    u.lang = this.ttsVoice.lang;
    const dur = l.end - l.start;
    u.rate = Math.min(2.6, Math.max(0.9, l.syllables / dur / 4.2));
    u.pitch = 1.15;
    u.volume = this.muted ? 0 : 1;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  /** call every frame while playing */
  update(t: number, f: Frame) {
    if (!this.ctx || this.ctx.state !== "running") {
      this.prevT = t;
      return;
    }
    const p = this.prevT;
    if (t < p - 0.2 || t - p > 0.5) {
      this.reset(t);
      this.prevT = t;
      return;
    }
    // SFX table
    for (const [ts, name] of SFX) if (ts > p && ts <= t) this.sfx(name);
    // marker scribble while writing
    if (t > 20.95 && t < 22.35 && t - this.lastScribble > 0.07) {
      this.lastScribble = t;
      this.sfx("scribble");
    }
    // footsteps on every plant (no steps while standing still)
    const h = f.hero;
    if (h.visible) {
      const lL = h.pose.footL.y;
      const lR = h.pose.footR.y;
      const moving = Math.abs(h.pose.footL.x + 52) + Math.abs(h.pose.footR.x - 52) > 14;
      if (h.pose.rootY < 1 && moving) {
        if (this.footPrev.l > 5 && lL <= 5) this.sfx("step");
        if (this.footPrev.r > 5 && lR <= 5) this.sfx("step");
      }
      this.footPrev = { l: lL, r: lR, air: h.pose.rootY };
    }
    // music
    const step = Math.floor(t * 4.0);
    if (step !== this.lastBeat) {
      this.lastBeat = step;
      this.musicBeat(step, (t > 16 && t < 18.5) || (t > 18.4 && t < 20));
    }
    // voice
    const mode = this.mode;
    const useTts = mode === "tts" || (mode === "auto" && this.ttsVoice);
    if (mode !== "off") {
      if (useTts) {
        LINES.forEach((l, i) => {
          if (l.start > p && l.start <= t) this.speakLine(i);
        });
      } else {
        for (const s of allSyllables()) {
          if (s.pause) continue;
          if (s.t0 > p && s.t0 <= t) {
            const line = LINES.find((l) => s.t0 >= l.start - 0.01 && s.t0 <= l.end + 0.01);
            this.babble(s.shape, Math.min(0.22, Math.max(0.05, (s.t1 - s.t0) * 1.05)), line ? line.energy : 1, s.labial);
          }
        }
      }
    }
    this.prevT = t;
  }
}
