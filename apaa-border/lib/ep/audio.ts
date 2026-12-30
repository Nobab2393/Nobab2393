// Sound: procedural SFX + BGM (WebAudio), Bangla TTS when the browser has a voice,
// otherwise recordable "babble" blips that follow the exact lip-sync tokens.
import { LINE_LIST, Line, TL } from "./timeline";
import { buildSfx } from "./engine";
import { naturalDuration, vowelCount } from "./face";
import { clamp, hash } from "./util";

export type VoiceMode = "auto" | "tts" | "blips" | "off";

interface Ev {
  t: number;
  kind: "sfx" | "note" | "drum" | "blip" | "tts";
  k?: string;
  f?: number;
  d?: number;
  g?: number;
  type?: OscillatorType;
  line?: Line;
  form?: [number, number];
  pitch?: number;
}

const LOOK = 0.12;

export function genMusicDump(): Ev[] { return genMusic(); }
function genMusic(): Ev[] {
  const ev: Ev[] = [];
  const beat = 60 / 112;
  const total = TL.total + 1;
  const sec = (t: number) =>
    t < TL.studioEnd ? "news" : t < TL.icuCut ? "quirk" : t < TL.borderEnd ? "icu" : t < TL.splitStart ? "meme" : t < TL.splitEnd ? "split" : t < TL.endCard ? "close" : "end";
  const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
  const penta = [72, 74, 76, 79, 81, 84];
  for (let b = 0; b * beat < total; b++) {
    const t = b * beat;
    const s = sec(t);
    const bar = Math.floor(b / 4);
    const step = b % 4;
    if (s === "news") {
      const roots = [45, 45, 48, 43];
      const r = roots[bar % 4];
      for (let h = 0; h < 2; h++) ev.push({ t: t + h * beat * 0.5, kind: "note", f: hz(r + (h && step % 2 ? 12 : 0)), d: beat * 0.42, g: 0.1, type: "sawtooth" });
      ev.push({ t, kind: "drum", k: "hat", g: 0.05 }, { t: t + beat / 2, kind: "drum", k: "hat", g: 0.04 });
      if (step === 0) ev.push({ t, kind: "drum", k: "kick", g: 0.2 });
      if (step === 2) ev.push({ t, kind: "drum", k: "snare", g: 0.1 });
      if (step === 0) for (const m of [57, 60, 64]) ev.push({ t, kind: "note", f: hz(m), d: beat * 1.2, g: 0.035, type: "sawtooth" });
    } else if (s === "quirk") {
      const r = [48, 55, 53, 55][bar % 4];
      ev.push({ t, kind: "note", f: hz(r), d: beat * 0.3, g: 0.2, type: "triangle" });
      ev.push({ t: t + beat * 0.5, kind: "note", f: hz(r + 7), d: beat * 0.25, g: 0.14, type: "triangle" });
      for (let h = 0; h < 2; h++) {
        const m = penta[Math.floor(hash(b * 3.7 + h) * penta.length)];
        ev.push({ t: t + h * beat * 0.5, kind: "note", f: hz(m), d: beat * 0.35, g: 0.07, type: "sine" });
      }
      if (step % 2 === 0) ev.push({ t, kind: "drum", k: "kick", g: 0.14 });
      ev.push({ t: t + beat / 2, kind: "drum", k: "hat", g: 0.045 });
    } else if (s === "icu") {
      if (step === 0) ev.push({ t, kind: "note", f: 55, d: beat * 4, g: 0.12, type: "sine" }, { t, kind: "note", f: 58, d: beat * 4, g: 0.05, type: "sine" });
    } else if (s === "meme") {
      const r = [45, 45, 48, 50][bar % 4];
      ev.push({ t, kind: "note", f: hz(r), d: beat * 0.3, g: 0.16, type: "triangle" }, { t: t + beat * 0.75, kind: "note", f: hz(r + 12), d: beat * 0.2, g: 0.1, type: "triangle" });
      if (step === 1 || step === 3) ev.push({ t, kind: "drum", k: "snare", g: 0.1 });
      ev.push({ t, kind: "drum", k: "hat", g: 0.05 }, { t: t + beat / 2, kind: "drum", k: "hat", g: 0.04 });
    } else if (s === "split") {
      const chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
      const c = chords[bar % 4];
      for (let h = 0; h < 2; h++) ev.push({ t: t + h * beat * 0.5, kind: "note", f: hz(c[(b * 2 + h) % 3] + 12), d: beat * 0.4, g: 0.07, type: "triangle" });
      ev.push({ t, kind: "note", f: hz(c[0] - 24), d: beat * 0.4, g: 0.16, type: "sine" });
      if (step % 2 === 1) ev.push({ t, kind: "drum", k: "hat", g: 0.05 });
    } else if (s === "close") {
      const walk = [45, 48, 50, 52, 52, 50, 48, 43];
      ev.push({ t, kind: "note", f: hz(walk[b % 8]), d: beat * 0.8, g: 0.2, type: "triangle" });
      ev.push({ t: t + beat * 0.66, kind: "drum", k: "hat", g: 0.04 });
      if (step === 1 || step === 3) ev.push({ t, kind: "drum", k: "hat", g: 0.05 });
      if (step === 0) for (const m of [57, 60, 64, 67]) ev.push({ t: t + beat * 0.5, kind: "note", f: hz(m), d: beat * 0.6, g: 0.03, type: "sine" });
    } else if (step === 0) {
      for (const m of [50, 53, 57]) ev.push({ t, kind: "note", f: hz(m), d: beat * 3, g: 0.05, type: "sine" });
    }
  }
  return ev;
}

function genBlips(): Ev[] {
  const ev: Ev[] = [];
  const F: Record<string, [number, number]> = {
    AA: [800, 1200], E: [520, 1900], EE: [300, 2300], O: [500, 900], OO: [330, 800], OS: [480, 1400],
  };
  for (const l of LINE_LIST) {
    let n = 0;
    const toks = l.lip.toks;
    for (const tk of toks) {
      if (!tk.vowel) continue;
      n++;
      const prog = (tk.a - l.start) / (l.end - l.start);
      const base = l.spk === "host" ? 112 : 186;
      const pitch = base * (1 + 0.12 * Math.sin(n * 0.8 + (l.id.length)) - 0.16 * prog);
      ev.push({ t: tk.a, kind: "blip", d: Math.min(0.15, tk.b - tk.a + 0.02), g: 0.5, form: F[tk.v] || F.O, pitch });
    }
  }
  return ev;
}

export class AudioEngine {
  ac: AudioContext | null = null;
  master: GainNode | null = null;
  bus: GainNode | null = null;
  musicBus: GainNode | null = null;
  voiceBus: GainNode | null = null;
  dest: MediaStreamAudioDestinationNode | null = null;
  noiseBuf: AudioBuffer | null = null;
  muted = false;
  music = true;
  voiceMode: VoiceMode = "auto";
  events: Ev[] = [];
  cursor = 0;
  last = -1;
  voices: SpeechSynthesisVoice[] = [];
  blipsPlayed = 0;

  get hasBangla() {
    return this.voices.some((v) => v.lang.toLowerCase().startsWith("bn"));
  }

  init() {
    if (this.ac) {
      if (this.ac.state === "suspended") void this.ac.resume();
      return;
    }
    const AC: typeof AudioContext = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
    this.ac = new AC();
    this.master = this.ac.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ac.destination);
    this.dest = this.ac.createMediaStreamDestination();
    this.master.connect(this.dest);
    this.newBus();
    const nb = this.ac.createBuffer(1, this.ac.sampleRate * 2, this.ac.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    this.events = [
      ...buildSfx().map((e) => ({ t: e.t, kind: "sfx" as const, k: e.k, g: e.v ?? 1 })),
      ...genMusic(),
      ...genBlips(),
      ...LINE_LIST.map((l) => ({ t: l.start - 0.1, kind: "tts" as const, line: l })),
    ].sort((a, b) => a.t - b.t);
    if (typeof speechSynthesis !== "undefined") {
      const load = () => (this.voices = speechSynthesis.getVoices());
      load();
      speechSynthesis.addEventListener?.("voiceschanged", load);
    }
  }

  private newBus() {
    if (!this.ac || !this.master) return;
    if (this.bus) {
      try {
        this.bus.disconnect();
      } catch {}
    }
    this.bus = this.ac.createGain();
    this.bus.connect(this.master);
    this.musicBus = this.ac.createGain();
    this.musicBus.gain.value = this.music ? 0.8 : 0;
    this.musicBus.connect(this.bus);
    this.voiceBus = this.ac.createGain();
    this.voiceBus.gain.value = 1;
    this.voiceBus.connect(this.bus);
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
    if (m && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }
  setMusic(on: boolean) {
    this.music = on;
    if (this.musicBus) this.musicBus.gain.value = on ? 0.8 : 0;
  }

  /** stop everything scheduled (pause / seek) */
  halt() {
    this.newBus();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    this.last = -1;
  }

  getStream(): MediaStream | null {
    return this.dest ? this.dest.stream : null;
  }

  private seekCursor(t: number) {
    let lo = 0;
    let hi = this.events.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (this.events[m].t < t) lo = m + 1;
      else hi = m;
    }
    this.cursor = lo;
  }

  /** call once per frame with the current video time */
  tick(t: number, playing: boolean) {
    if (!this.ac || !playing) return;
    if (this.last < 0 || t < this.last - 0.01 || t > this.last + 0.5) {
      this.seekCursor(t);
      if (this.last >= 0) this.halt();
    }
    this.last = t;
    while (this.cursor < this.events.length && this.events[this.cursor].t < t + LOOK) {
      const e = this.events[this.cursor++];
      if (e.t < t - 0.05) continue;
      this.play(e, this.ac.currentTime + Math.max(0, e.t - t));
    }
  }

  private useTts() {
    return this.voiceMode === "tts" || (this.voiceMode === "auto" && this.hasBangla);
  }
  private useBlips() {
    return this.voiceMode === "blips" || (this.voiceMode === "auto" && !this.hasBangla);
  }

  private play(e: Ev, at: number) {
    if (!this.ac || !this.bus) return;
    if (e.kind === "sfx") this.sfx(e.k || "", at, e.g ?? 1);
    else if (e.kind === "note") this.tone(e.f || 220, at, e.d || 0.2, e.type || "sine", (e.g || 0.1), this.musicBus!);
    else if (e.kind === "drum") this.drum(e.k || "hat", at, e.g || 0.1);
    else if (e.kind === "blip") {
      if (this.useBlips() && !this.muted) this.blip(e, at);
    } else if (e.kind === "tts" && e.line) {
      if (this.useTts() && !this.muted) this.speak(e.line);
    }
  }

  private speak(line: Line) {
    if (typeof speechSynthesis === "undefined") return;
    const u = new SpeechSynthesisUtterance(line.plain);
    const v = this.voices.find((x) => x.lang.toLowerCase().startsWith("bn"));
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else u.lang = "bn-BD";
    const natural = vowelCount(line.plain) / 5.4 + (line.plain.match(/[,—।!?]/g) || []).length * 0.22;
    u.rate = clamp(natural / (line.end - line.start), 0.75, 1.9);
    u.pitch = line.spk === "host" ? 0.9 : 1.5;
    u.volume = 1;
    speechSynthesis.speak(u);
  }

  // ---------------- synth primitives ----------------
  private tone(f: number, at: number, d: number, type: OscillatorType, g: number, dest: AudioNode, slideTo?: number) {
    const ac = this.ac!;
    const o = ac.createOscillator();
    const gn = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), at + d);
    gn.gain.setValueAtTime(0.0001, at);
    gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), at + Math.min(0.01, d / 4));
    gn.gain.exponentialRampToValueAtTime(0.0001, at + d);
    o.connect(gn);
    gn.connect(dest);
    o.start(at);
    o.stop(at + d + 0.05);
  }
  private noise(at: number, d: number, g: number, ftype: BiquadFilterType, f0: number, f1?: number, dest?: AudioNode) {
    const ac = this.ac!;
    const s = ac.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const fl = ac.createBiquadFilter();
    fl.type = ftype;
    fl.frequency.setValueAtTime(f0, at);
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, at + d);
    fl.Q.value = 1.2;
    const gn = ac.createGain();
    gn.gain.setValueAtTime(g, at);
    gn.gain.exponentialRampToValueAtTime(0.0001, at + d);
    s.connect(fl);
    fl.connect(gn);
    gn.connect(dest || this.bus!);
    s.start(at, Math.random());
    s.stop(at + d + 0.05);
  }
  private drum(k: string, at: number, g: number) {
    const dest = this.musicBus!;
    if (k === "kick") this.tone(140, at, 0.16, "sine", g, dest, 45);
    else if (k === "snare") {
      this.noise(at, 0.14, g, "highpass", 1800, undefined, dest);
      this.tone(190, at, 0.09, "triangle", g * 0.6, dest);
    } else this.noise(at, 0.05, g, "highpass", 7000, undefined, dest);
  }
  private blip(e: Ev, at: number) {
    const ac = this.ac!;
    const o = ac.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(e.pitch || 120, at);
    o.frequency.linearRampToValueAtTime((e.pitch || 120) * 0.94, at + (e.d || 0.1));
    const f1 = ac.createBiquadFilter();
    f1.type = "bandpass";
    f1.frequency.value = e.form ? e.form[0] : 600;
    f1.Q.value = 5;
    const f2 = ac.createBiquadFilter();
    f2.type = "bandpass";
    f2.frequency.value = e.form ? e.form[1] : 1400;
    f2.Q.value = 6;
    const gn = ac.createGain();
    const d = e.d || 0.1;
    gn.gain.setValueAtTime(0.0001, at);
    gn.gain.exponentialRampToValueAtTime(0.5, at + 0.015);
    gn.gain.exponentialRampToValueAtTime(0.0001, at + d);
    o.connect(f1);
    o.connect(f2);
    f1.connect(gn);
    f2.connect(gn);
    gn.connect(this.voiceBus!);
    o.start(at);
    o.stop(at + d + 0.05);
  }

  private sfx(k: string, at: number, v: number) {
    const b = this.bus!;
    const g = v;
    switch (k) {
      case "news":
        for (const [i, f] of [220, 277, 330, 440].entries()) this.tone(f, at + i * 0.09, 0.5, "sawtooth", 0.07, b);
        this.noise(at, 0.7, 0.12, "bandpass", 300, 4000);
        break;
      case "ding":
        this.tone(1568, at, 0.5, "sine", 0.18, b);
        this.tone(2093, at, 0.4, "sine", 0.1, b);
        break;
      case "whoosh":
        this.noise(at, 0.32, 0.22 * g, "bandpass", 400, 3800);
        break;
      case "buzz":
        this.tone(95, at, 0.1, "square", 0.12, b);
        this.tone(190, at, 0.1, "square", 0.05, b);
        break;
      case "pop":
        this.tone(900, at, 0.09, "sine", 0.22 * g, b, 220);
        break;
      case "thunder":
        this.noise(at, 2.4, 0.5, "lowpass", 380, 60);
        this.tone(60, at, 1.4, "sine", 0.3, b, 30);
        break;
      case "zap":
        this.noise(at, 0.16, 0.3, "highpass", 3000);
        break;
      case "stab":
        for (const f of [330, 415, 494]) this.tone(f, at, 0.35, "square", 0.05, b);
        break;
      case "step":
        this.noise(at, 0.09, 0.28 * g, "lowpass", 600, 150);
        this.tone(95, at, 0.08, "sine", 0.22 * g, b, 50);
        break;
      case "whack":
        this.noise(at, 0.2, 0.7, "bandpass", 3000, 600);
        this.tone(260, at, 0.18, "square", 0.25, b, 60);
        this.tone(70, at, 0.3, "sine", 0.5, b, 35);
        break;
      case "clatter":
        for (let i = 0; i < 5; i++) this.tone(1200 + hash(i) * 1800, at + i * 0.045 + hash(i + 4) * 0.02, 0.07, "triangle", 0.12 * g, b);
        this.noise(at, 0.25, 0.1 * g, "bandpass", 2500, 900);
        break;
      case "thud":
        this.tone(90, at, 0.22, "sine", 0.5, b, 40);
        this.noise(at, 0.15, 0.3, "lowpass", 500, 100);
        break;
      case "siren":
        this.tone(660, at, 0.25, "sine", 0.12, b, 880);
        this.tone(880, at + 0.25, 0.25, "sine", 0.12, b, 660);
        break;
      case "beep":
        this.tone(1000, at, 0.12, "sine", 0.18, b);
        break;
      case "scratch":
        this.noise(at, 0.3, 0.3, "bandpass", 3000, 500);
        this.tone(400, at, 0.25, "sawtooth", 0.08, b, 120);
        break;
      case "bell":
        this.tone(1900, at, 0.5, "sine", 0.16, b);
        this.tone(2500, at, 0.4, "sine", 0.12, b);
        this.tone(1900, at + 0.14, 0.5, "sine", 0.14, b);
        break;
      case "sip":
        this.noise(at, 0.25, 0.1, "bandpass", 1400, 700);
        break;
      case "notif":
        this.tone(880, at, 0.12, "sine", 0.2, b);
        this.tone(1320, at + 0.1, 0.2, "sine", 0.2, b);
        break;
      case "rim":
        this.noise(at, 0.08, 0.35, "highpass", 2500);
        this.tone(300, at, 0.08, "square", 0.2, b, 150);
        this.noise(at + 0.18, 0.1, 0.35, "highpass", 2500);
        this.tone(160, at + 0.18, 0.2, "sine", 0.4, b, 60);
        break;
      case "trombone":
        for (const [i, f] of [392, 370, 349, 311].entries()) this.tone(f, at + i * 0.32, i === 3 ? 1.4 : 0.3, "sawtooth", 0.1, b, i === 3 ? 200 : f * 0.97);
        break;
    }
  }
}

export const audio = new AudioEngine();
void naturalDuration;
