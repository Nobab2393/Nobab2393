// Synthesised SFX, ambience, light music (WebAudio) + Bangla narration through speechSynthesis.
export type AmbKind = "none" | "market" | "office" | "bus" | "chai" | "studio" | "dark" | "wind";

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musBus!: GainNode;
  rec: MediaStreamAudioDestinationNode | null = null;
  noise!: AudioBuffer;
  ambNodes: { src: AudioBufferSourceNode; g: GainNode; f: BiquadFilterNode } | null = null;
  ambKind: AmbKind = "none";
  muted = false;
  voice: SpeechSynthesisVoice | null = null;
  hasVoice = false;
  cps = 13.5; // calibrated Bangla chars/sec at rate 1
  musicLevel = 0;
  private step = 0;
  private nextNote = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const c = new AC();
    this.ctx = c;
    this.master = c.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(c.destination);
    this.rec = c.createMediaStreamDestination();
    this.master.connect(this.rec);
    this.sfxBus = c.createGain();
    this.sfxBus.gain.value = 0.8;
    this.sfxBus.connect(this.master);
    this.musBus = c.createGain();
    this.musBus.gain.value = 0;
    this.musBus.connect(this.master);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.pickVoice();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.onvoiceschanged = () => this.pickVoice();
    this.timer = setInterval(() => this.schedule(), 80);
  }
  pickVoice() {
    if (typeof speechSynthesis === "undefined") return;
    const vs = speechSynthesis.getVoices();
    const v = vs.find((x) => /^bn[-_]BD/i.test(x.lang)) || vs.find((x) => /^bn/i.test(x.lang)) || vs.find((x) => /bengali|bangla/i.test(x.name)) || null;
    this.voice = v;
    this.hasVoice = !!v;
  }
  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
    if (m && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  // ---------- speech
  speak(txt: string, targetDur: number, pitch = 0.9, boost = 1) {
    if (this.muted || typeof speechSynthesis === "undefined") return;
    const clean = txt.replace(/\*\*/g, "");
    const est = clean.length / this.cps;
    const rate = Math.min(1.7, Math.max(0.8, (est / Math.max(0.6, targetDur)) * boost));
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = this.voice?.lang || "bn-BD";
    if (this.voice) u.voice = this.voice;
    u.rate = rate;
    u.pitch = pitch;
    u.volume = 1;
    const st = performance.now();
    u.onend = () => {
      const dur = (performance.now() - st) / 1000;
      if (dur > 0.4 && dur < 30) {
        const c = clean.length / (dur * rate);
        this.cps = this.cps * 0.5 + c * 0.5;
      }
    };
    speechSynthesis.speak(u);
  }
  stopSpeech() {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  // ---------- primitives
  private now() {
    return this.ctx!.currentTime;
  }
  tone(f: number, dur: number, type: OscillatorType = "sine", vol = 0.3, slide = 0, delay = 0, bus?: GainNode) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    const t0 = this.now() + delay;
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(bus ?? this.sfxBus);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  burst(dur: number, type: BiquadFilterType, freq: number, vol = 0.3, delay = 0, q = 1, sweepTo = 0) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    const g = c.createGain();
    const t0 = this.now() + delay;
    f.frequency.setValueAtTime(freq, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfxBus);
    s.start(t0, Math.random());
    s.stop(t0 + dur + 0.05);
  }

  sfx(kind: string, v = 1) {
    if (!this.ctx || this.muted) return;
    const T = this.tone.bind(this);
    switch (kind) {
      case "bleat": {
        const c = this.ctx;
        const o = c.createOscillator();
        const lfo = c.createOscillator();
        const lg = c.createGain();
        const g = c.createGain();
        const f = c.createBiquadFilter();
        const t0 = this.now();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(330, t0);
        o.frequency.linearRampToValueAtTime(410, t0 + 0.25);
        o.frequency.linearRampToValueAtTime(300, t0 + 1.0);
        lfo.frequency.value = 28;
        lg.gain.value = 40;
        lfo.connect(lg);
        lg.connect(o.frequency);
        f.type = "bandpass";
        f.frequency.value = 1100;
        f.Q.value = 3;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.28 * v, t0 + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.05);
        o.connect(f);
        f.connect(g);
        g.connect(this.sfxBus);
        o.start(t0);
        lfo.start(t0);
        o.stop(t0 + 1.1);
        lfo.stop(t0 + 1.1);
        break;
      }
      case "shutter":
        this.burst(0.04, "highpass", 3000, 0.4 * v);
        this.burst(0.05, "highpass", 2400, 0.35 * v, 0.07);
        break;
      case "ping":
        T(1320, 0.25, "sine", 0.22 * v);
        T(1980, 0.3, "sine", 0.14 * v, 0, 0.08);
        break;
      case "whoosh":
        this.burst(0.45, "bandpass", 400, 0.35 * v, 0, 1.2, 3000);
        break;
      case "thud":
        T(120, 0.22, "sine", 0.5 * v, -80);
        this.burst(0.08, "lowpass", 400, 0.2 * v);
        break;
      case "step":
        T(95 + Math.random() * 20, 0.09, "sine", 0.28 * v, -40);
        this.burst(0.05, "lowpass", 900, 0.1 * v);
        break;
      case "tick":
        T(1800, 0.03, "square", 0.08 * v);
        break;
      case "tock":
        T(1300, 0.03, "square", 0.08 * v);
        break;
      case "jingle":
        [523, 659, 784, 1047].forEach((f, i) => T(f, 0.28, "square", 0.12 * v, 0, i * 0.12));
        T(784, 0.5, "square", 0.12 * v, 0, 0.5);
        break;
      case "paper":
        this.burst(0.18, "highpass", 2000, 0.2 * v, 0, 0.7);
        break;
      case "flip":
        this.burst(0.25, "bandpass", 2500, 0.22 * v, 0, 0.8, 900);
        break;
      case "screw":
        for (let i = 0; i < 5; i++) this.burst(0.04, "bandpass", 3200, 0.16 * v, i * 0.09, 5);
        break;
      case "ding":
        T(1568, 0.8, "sine", 0.22 * v);
        T(2349, 0.6, "sine", 0.08 * v);
        break;
      case "bell":
        T(880, 0.5, "triangle", 0.16 * v);
        T(1320, 0.4, "triangle", 0.08 * v);
        break;
      case "clink":
        T(2600, 0.25, "triangle", 0.12 * v);
        T(3900, 0.2, "triangle", 0.07 * v, 0, 0.04);
        break;
      case "fly": {
        const c = this.ctx;
        const o = c.createOscillator();
        const g = c.createGain();
        const f = c.createBiquadFilter();
        const t0 = this.now();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(180, t0);
        for (let i = 1; i < 14; i++) o.frequency.linearRampToValueAtTime(150 + Math.random() * 90, t0 + i * 0.07);
        f.type = "bandpass";
        f.frequency.value = 600;
        f.Q.value = 2;
        g.gain.setValueAtTime(0.12 * v, t0);
        g.gain.setValueAtTime(0.12 * v, t0 + 0.95);
        g.gain.setValueAtTime(0.0001, t0 + 0.96);
        o.connect(f);
        f.connect(g);
        g.connect(this.sfxBus);
        o.start(t0);
        o.stop(t0 + 1);
        break;
      }
      case "gasp":
        this.burst(0.3, "bandpass", 1200, 0.3 * v, 0, 1.5, 2200);
        break;
      case "pop":
        T(500, 0.08, "sine", 0.3 * v, 500);
        break;
      case "boing":
        T(200, 0.4, "sine", 0.25 * v, 500);
        break;
      case "sting":
        T(220, 0.7, "sawtooth", 0.12 * v, -60);
        T(165, 0.7, "sawtooth", 0.12 * v, -50, 0.0);
        break;
      case "wah":
        [311, 294, 277, 262].forEach((f, i) => T(f, i === 3 ? 0.9 : 0.35, "sawtooth", 0.1 * v, i === 3 ? -40 : 0, i * 0.34));
        break;
      case "cash":
        T(1568, 0.1, "square", 0.1 * v);
        T(2093, 0.4, "square", 0.1 * v, 0, 0.09);
        break;
      case "buzz":
        T(140, 0.5, "square", 0.14 * v);
        break;
      case "crash":
        this.burst(0.5, "lowpass", 1800, 0.45 * v, 0, 0.7, 200);
        T(70, 0.4, "sine", 0.5 * v);
        break;
      case "slap":
        this.burst(0.07, "bandpass", 1500, 0.4 * v, 0, 1);
        break;
      case "dhoom":
        T(70, 0.3, "sine", 0.5 * v, -30);
        break;
    }
  }

  // ---------- ambience
  setAmb(k: AmbKind) {
    if (!this.ctx || k === this.ambKind) return;
    this.ambKind = k;
    const c = this.ctx;
    const old = this.ambNodes;
    if (old) {
      old.g.gain.cancelScheduledValues(this.now());
      old.g.gain.setTargetAtTime(0, this.now(), 0.25);
      setTimeout(() => {
        try {
          old.src.stop();
        } catch {}
      }, 1200);
    }
    if (k === "none") {
      this.ambNodes = null;
      return;
    }
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    const g = c.createGain();
    const P: Record<string, [BiquadFilterType, number, number, number]> = {
      market: ["bandpass", 800, 0.4, 0.22],
      office: ["lowpass", 260, 0.7, 0.16],
      bus: ["lowpass", 180, 1, 0.3],
      chai: ["bandpass", 650, 0.5, 0.16],
      studio: ["lowpass", 320, 0.7, 0.1],
      dark: ["lowpass", 120, 1, 0.12],
      wind: ["bandpass", 500, 0.6, 0.08],
    };
    const p = P[k];
    f.type = p[0];
    f.frequency.value = p[1];
    f.Q.value = p[2];
    g.gain.value = 0;
    g.gain.setTargetAtTime(p[3] * 0.8, this.now(), 0.4);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start();
    this.ambNodes = { src, g, f };
  }
  killAmb() {
    this.setAmb("none");
  }

  // ---------- music (tiny marimba loop, ducked under the narrator)
  setMusic(level: number) {
    this.musicLevel = level;
    if (this.ctx) this.musBus.gain.setTargetAtTime(level, this.now(), 0.5);
  }
  private schedule() {
    const c = this.ctx;
    if (!c || this.muted) return;
    if (this.musicLevel < 0.005) {
      this.nextNote = c.currentTime + 0.1;
      return;
    }
    const spb = 60 / 104 / 2;
    if (this.nextNote < c.currentTime) this.nextNote = c.currentTime + 0.05;
    while (this.nextNote < c.currentTime + 0.25) {
      const s = this.step % 16;
      const scale = [0, 2, 3, 7, 8, 12, 15]; // minor-ish pentatonic flavour
      const mel = [0, -1, 2, -1, 4, 3, -1, 2, 0, -1, 5, -1, 4, 2, 3, -1];
      const m = mel[s];
      const base = 220;
      if (m >= 0) this.mt(base * Math.pow(2, scale[m] / 12) * 2, this.nextNote, 0.35, "triangle", 0.2);
      if (s % 4 === 0) this.mt(base / 2 * Math.pow(2, [0, 0, 3, 7][Math.floor(s / 4)] / 12), this.nextNote, 0.45, "sine", 0.35);
      if (s % 8 === 4) this.mb(this.nextNote);
      this.nextNote += spb;
      this.step++;
    }
  }
  private mt(f: number, t0: number, dur: number, type: OscillatorType, vol: number) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.musBus);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  private mb(t0: number) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 3500;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);
    s.connect(f);
    f.connect(g);
    g.connect(this.musBus);
    s.start(t0);
    s.stop(t0 + 0.1);
  }
  dispose() {
    if (this.timer) clearInterval(this.timer);
    this.stopSpeech();
    try {
      this.ambNodes?.src.stop();
    } catch {}
    void this.ctx?.close();
    this.ctx = null;
  }
}
