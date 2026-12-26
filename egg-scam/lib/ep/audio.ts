import { LINES, Line, activeLine, buyerX } from "./story";
import { visemeAt } from "./face";
import { EV, SLAMS } from "./world";
import { WALK, STRUT } from "./motion";
import { clamp, hash } from "./util";

export type VoiceMode = "tts" | "synth" | "off";

interface Ev {
  t: number;
  run: (a: FilmAudio, at: number) => void;
}

const PITCH: Record<string, number> = { buyer: 178, sk1: 120, sk2: 94 };

export class FilmAudio {
  ctx: AudioContext;
  master: GainNode;
  voiceBus: GainNode;
  sfxBus: GainNode;
  musicBus: GainNode;
  ambBus: GainNode;
  dest: MediaStreamAudioDestinationNode;
  noise: AudioBuffer;
  voices: Record<string, { osc: OscillatorNode; g: GainNode; f1: BiquadFilterNode; f2: BiquadFilterNode }> = {};
  voiceMode: VoiceMode = "synth";
  musicOn = true;
  sfxOn = true;
  lastT = 0;
  nextBeat = 0;
  step = 0;
  events: Ev[];
  ttsVoice: SpeechSynthesisVoice | null = null;
  ttsLine = "";
  ambSrc: AudioBufferSourceNode | null = null;
  lastStep = 0;
  running = false;
  duck = 1;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp);
    comp.connect(c.destination);
    this.dest = c.createMediaStreamDestination();
    comp.connect(this.dest);
    this.voiceBus = c.createGain();
    this.sfxBus = c.createGain();
    this.musicBus = c.createGain();
    this.ambBus = c.createGain();
    this.voiceBus.gain.value = 1.0;
    this.sfxBus.gain.value = 0.85;
    this.musicBus.gain.value = 0.2;
    this.ambBus.gain.value = 0.05;
    [this.voiceBus, this.sfxBus, this.musicBus, this.ambBus].forEach((b) => b.connect(this.master));
    // noise buffer
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // synth voices (one per character, formants follow the mouth shape)
    for (const who of ["buyer", "sk1", "sk2"]) {
      const osc = c.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = PITCH[who];
      const f1 = c.createBiquadFilter();
      f1.type = "bandpass";
      f1.Q.value = 6;
      const f2 = c.createBiquadFilter();
      f2.type = "bandpass";
      f2.Q.value = 8;
      const g = c.createGain();
      g.gain.value = 0;
      const lp = c.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 3200;
      osc.connect(f1);
      osc.connect(f2);
      f1.connect(g);
      f2.connect(g);
      g.connect(lp);
      lp.connect(this.voiceBus);
      osc.start();
      this.voices[who] = { osc, g, f1, f2 };
    }
    this.events = this.buildEvents();
    this.pickVoice();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.onvoiceschanged = () => this.pickVoice();
  }

  pickVoice() {
    if (typeof speechSynthesis === "undefined") return;
    const vs = speechSynthesis.getVoices();
    this.ttsVoice = vs.find((v) => v.lang.toLowerCase().startsWith("bn")) ?? null;
  }
  hasBanglaTTS() {
    return !!this.ttsVoice;
  }

  // ───────────── primitives ─────────────
  tone(freq: number, dur: number, type: OscillatorType, gain: number, at: number, slideTo?: number, bus: AudioNode = this.sfxBus, attack = 0.005) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(bus);
    o.start(at);
    o.stop(at + dur + 0.05);
  }
  noiseBurst(dur: number, type: BiquadFilterType, f: number, gain: number, at: number, q = 1, sweepTo?: number, bus: AudioNode = this.sfxBus) {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    const fl = c.createBiquadFilter();
    fl.type = type;
    fl.frequency.setValueAtTime(f, at);
    if (sweepTo) fl.frequency.exponentialRampToValueAtTime(sweepTo, at + dur);
    fl.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(fl);
    fl.connect(g);
    g.connect(bus);
    s.start(at, Math.random() * 1.5);
    s.stop(at + dur + 0.05);
  }

  // ───────────── sound effects ─────────────
  vineBoom(at: number) {
    this.tone(120, 1.1, "sine", 1.0, at, 38);
    this.tone(60, 1.3, "sine", 0.9, at, 30);
    this.tone(240, 0.5, "sawtooth", 0.25, at, 70);
    this.noiseBurst(0.35, "lowpass", 900, 0.7, at, 0.7);
  }
  cha(at: number) {
    this.noiseBurst(0.07, "highpass", 5000, 0.3, at);
    this.tone(1568, 0.9, "sine", 0.4, at + 0.03);
    this.tone(2093, 1.1, "sine", 0.4, at + 0.13);
    this.tone(3136, 0.7, "triangle", 0.12, at + 0.13);
    this.tone(2637, 0.5, "sine", 0.18, at + 0.2);
  }
  whoosh(at: number, dur = 0.35, up = true) {
    this.noiseBurst(dur, "bandpass", up ? 300 : 3000, 0.5, at, 1.2, up ? 3200 : 300);
  }
  footstep(at: number, vol = 0.5) {
    this.noiseBurst(0.07, "lowpass", 700 + Math.random() * 300, vol * 0.6, at, 0.8);
    this.tone(110, 0.08, "sine", vol * 0.5, at, 60);
  }
  crickets(at: number, dur: number) {
    for (let k = 0; k < 4; k++) {
      const base = at + k * (dur / 4);
      for (let i = 0; i < 4; i++) {
        this.tone(4300 + k * 80, 0.045, "sine", 0.1, base + i * 0.06, undefined, this.sfxBus, 0.004);
        this.tone(4350 + k * 80, 0.045, "sine", 0.06, base + i * 0.06 + 0.02, undefined, this.sfxBus, 0.004);
      }
    }
  }
  drumRoll(at: number, dur: number) {
    const n = 30;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const tt = at + Math.pow(u, 0.8) * dur;
      this.noiseBurst(0.05, "bandpass", 1800, 0.15 + u * 0.4, tt, 0.8);
      this.tone(190, 0.05, "triangle", 0.1 + u * 0.2, tt, 140);
    }
    this.noiseBurst(0.5, "bandpass", 3000, 0.45, at + dur, 0.8);
    this.tone(70, 0.5, "sine", 0.7, at + dur, 40);
  }
  slam(at: number) {
    this.tone(150, 0.25, "sine", 0.95, at, 48);
    this.noiseBurst(0.18, "lowpass", 2400, 0.9, at, 0.7);
    this.noiseBurst(0.12, "highpass", 3000, 0.35, at + 0.01);
    // egg trays rattle
    for (let i = 0; i < 6; i++) this.noiseBurst(0.03, "bandpass", 3500 + i * 300, 0.18 * (1 - i / 7), at + 0.05 + i * 0.045, 3);
  }
  caw(at: number, pitch = 1) {
    for (let i = 0; i < 2; i++) {
      const t0 = at + i * 0.24;
      const c = this.ctx;
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(620 * pitch, t0);
      o.frequency.exponentialRampToValueAtTime(380 * pitch, t0 + 0.2);
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 1100;
      f.Q.value = 1.5;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.28, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(f);
      f.connect(g);
      g.connect(this.sfxBus);
      o.start(t0);
      o.stop(t0 + 0.26);
    }
  }
  cluck(at: number, n = 3, vol = 0.25) {
    for (let i = 0; i < n; i++) {
      const t0 = at + i * (0.09 + Math.random() * 0.05);
      this.tone(520 + Math.random() * 160, 0.07, "square", vol * 0.5, t0, 300);
      this.noiseBurst(0.05, "bandpass", 1800, vol * 0.4, t0, 3);
    }
  }
  bell(at: number) {
    this.tone(2400, 0.5, "sine", 0.22, at);
    this.tone(2410, 0.5, "sine", 0.22, at + 0.1);
    this.tone(3600, 0.3, "sine", 0.08, at);
  }
  gasp(at: number, vol = 0.4) {
    this.noiseBurst(0.5, "bandpass", 500, vol, at, 0.9, 1800);
  }
  gulp(at: number) {
    this.tone(160, 0.12, "sine", 0.5, at, 90);
    this.noiseBurst(0.1, "bandpass", 500, 0.2, at, 2);
  }
  scratch(at: number) {
    this.noiseBurst(0.32, "bandpass", 3400, 0.7, at, 4, 900);
    this.tone(900, 0.3, "sawtooth", 0.16, at, 200);
  }
  damage(at: number) {
    // "emotional damage" style sting: dive-bomb brass + hit + glass
    this.tone(330, 1.1, "sawtooth", 0.5, at, 55);
    this.tone(333, 1.1, "square", 0.25, at, 56);
    this.tone(82, 1.6, "sine", 0.9, at, 34);
    this.noiseBurst(0.6, "lowpass", 3000, 0.7, at, 0.6, 200);
    this.tone(2800, 0.5, "triangle", 0.12, at + 0.02, 1400);
    this.tone(880, 0.9, "sine", 0.14, at + 0.25, 600);
  }
  eggRattle(at: number) {
    for (let i = 0; i < 8; i++) this.noiseBurst(0.025, "bandpass", 3000 + hash(i) * 2000, 0.12, at + i * 0.06, 4);
  }

  // ───────────── event list (matches story + world) ─────────────
  buildEvents(): Ev[] {
    const E: Ev[] = [];
    const add = (t: number, run: (a: FilmAudio, at: number) => void) => E.push({ t, run });
    add(0.02, (a, at) => {
      a.vineBoom(at);
      // suspense drone under the hook
      const c = a.ctx;
      const o = c.createOscillator();
      const o2 = c.createOscillator();
      o.type = "sawtooth";
      o2.type = "sawtooth";
      o.frequency.value = 55;
      o2.frequency.value = 58.3;
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(160, at);
      f.frequency.linearRampToValueAtTime(520, at + 5.2);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(0.16, at + 1.2);
      g.gain.linearRampToValueAtTime(0.0001, at + 5.45);
      o.connect(f);
      o2.connect(f);
      f.connect(g);
      g.connect(a.sfxBus);
      o.start(at);
      o2.start(at);
      o.stop(at + 5.5);
      o2.stop(at + 5.5);
    });
    add(5.45, (a, at) => a.whoosh(at, 0.45, true));
    add(EV.cha, (a, at) => a.cha(at));
    add(8.7, (a, at) => a.bell(at));
    add(14.25, (a, at) => a.whoosh(at, 0.3, true));
    add(15.2, (a, at) => a.bell(at));
    add(17.45, (a, at) => a.whoosh(at, 0.3, false));
    add(19.7, (a, at) => a.crickets(at, 1.6));
    add(20.6, (a, at) => a.drumRoll(at, 0.95));
    add(EV.slam1, (a, at) => {
      a.slam(at);
      a.caw(at + 0.03, 1);
      a.caw(at + 0.12, 1.15);
      a.cluck(at + 0.1, 5, 0.3);
    });
    add(EV.gasp, (a, at) => a.gasp(at, 0.45));
    add(EV.slam2, (a, at) => {
      a.slam(at);
      a.cluck(at + 0.06, 4, 0.25);
    });
    add(EV.musicOff, (a, at) => a.scratch(at));
    add(27.65, (a, at) => a.gulp(at));
    add(EV.punch - 0.02, (a, at) => {
      a.damage(at);
      a.gasp(at + 0.1, 0.5);
      a.cluck(at + 0.3, 8, 0.32);
      a.caw(at + 0.5, 0.9);
    });
    add(36.35, (a, at) => {
      a.tone(2600, 0.25, "triangle", 0.18, at, 3400);
      a.noiseBurst(0.12, "highpass", 5000, 0.25, at);
    });
    add(36.62, (a, at) => a.tone(180, 0.18, "square", 0.3, at, 90)); // glasses land: ping
    return E;
  }

  // ───────────── music ─────────────
  noteHz(semi: number) {
    return 440 * Math.pow(2, (semi - 9) / 12);
  }
  musicStep(at: number, step: number, mode: "bounce" | "thug") {
    const bus = this.musicBus;
    if (mode === "bounce") {
      const bass = [0, 0, 7, 7, 9, 9, 5, 7];
      const mel = [12, 16, 19, 16, 14, 17, 21, 17, 12, 16, 19, 24, 21, 19, 17, 14];
      if (step % 2 === 0) this.tone(this.noteHz(bass[(step >> 1) % 8] - 24), 0.2, "triangle", 0.55, at, undefined, bus);
      if (step % 4 === 0) {
        this.tone(70, 0.12, "sine", 0.7, at, 40, bus);
      }
      if (step % 4 === 2) this.noiseBurst(0.08, "highpass", 5500, 0.18, at, 1, undefined, bus);
      if (step % 2 === 1) this.noiseBurst(0.03, "highpass", 8000, 0.1, at, 1, undefined, bus);
      const m = mel[step % 16];
      if (step % 16 !== 7 && step % 16 !== 15) this.tone(this.noteHz(m), 0.16, "square", 0.12, at, undefined, bus);
    } else {
      const seq = [-24, -24, -21, -26];
      if (step % 8 === 0) this.tone(this.noteHz(seq[(step >> 3) % 4]), 0.9, "sine", 0.95, at, this.noteHz(seq[(step >> 3) % 4]) * 0.6, bus);
      if (step % 4 === 2) this.noiseBurst(0.06, "highpass", 7000, 0.2, at, 1, undefined, bus);
      if (step % 8 === 4) this.noiseBurst(0.14, "bandpass", 1800, 0.35, at, 1, undefined, bus);
    }
  }

  // ───────────── transport ─────────────
  start(t: number) {
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.running = true;
    this.lastT = t;
    this.nextBeat = Math.max(t, 0);
    this.step = 0;
    this.cancelTTS();
    this.ttsLine = "";
    if (!this.ambSrc) {
      const s = this.ctx.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 420;
      f.Q.value = 0.5;
      s.connect(f);
      f.connect(this.ambBus);
      s.start();
      this.ambSrc = s;
    }
  }
  stop() {
    this.running = false;
    this.cancelTTS();
    for (const k in this.voices) this.voices[k].g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    if (this.ambSrc) {
      try {
        this.ambSrc.stop();
      } catch {
        /* already stopped */
      }
      this.ambSrc = null;
    }
  }
  cancelTTS() {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }
  seek(t: number) {
    this.lastT = t;
    this.nextBeat = t;
    this.step = 0;
    this.cancelTTS();
    this.ttsLine = "";
  }

  speakTTS(line: Line) {
    if (typeof speechSynthesis === "undefined" || !this.ttsVoice) return;
    const plain = line.text.replace(/\[\[|\]\]|\|/g, " ");
    const u = new SpeechSynthesisUtterance(plain);
    u.voice = this.ttsVoice;
    u.lang = this.ttsVoice.lang;
    const dur = line.t1 - line.t0;
    const est = plain.replace(/\s/g, "").length / 11;
    u.rate = clamp(est / dur, 0.75, 1.9);
    u.pitch = line.who === "buyer" ? 1.2 : line.who === "sk1" ? 0.8 : 0.55;
    u.volume = line.thought ? 0.55 : 1;
    speechSynthesis.speak(u);
  }

  /** called every animation frame while playing */
  update(t: number) {
    const c = this.ctx;
    const now = c.currentTime;
    if (!this.running) return;
    const prev = this.lastT;
    // ── one-shot events
    if (this.sfxOn && t - prev < 0.3) {
      for (const e of this.events) if (e.t > prev && e.t <= t) e.run(this, now + Math.max(0, e.t - t));
      // footsteps on every foot plant (buyer)
      const ph = (tt: number) => {
        const g = tt < 10 ? WALK : STRUT;
        const ref = tt < 10 ? 290 : 700;
        return ((buyerX(tt) - ref) * g.duty) / (2 * g.S);
      };
      const sp = Math.abs(buyerX(t) - buyerX(t - 0.04)) / 0.04;
      if (sp > 60 && Math.floor(ph(t) * 2) !== Math.floor(ph(prev) * 2)) this.footstep(now, 0.55);
      // rickshaw bells + hen clucks sprinkled through the market
      const sec0 = Math.floor(prev * 2);
      const sec1 = Math.floor(t * 2);
      if (sec1 !== sec0 && hash(sec1 * 1.7) > 0.86 && !(t > 27.3 && t < 35)) this.cluck(now, 2, 0.1);
      if (sec1 !== sec0 && hash(sec1 * 3.1 + 5) > 0.93 && !(t > 27.3 && t < 35)) this.bell(now);
    }
    this.lastT = t;
    // ── music (bouncy cartoon bed; dies at the punchline = awkward silence)
    const beat = 60 / 124 / 2;
    if (this.musicOn) {
      while (this.nextBeat < t + 0.12) {
        const bt = this.nextBeat;
        const at = now + (bt - t);
        if (at >= now - 0.02) {
          if (bt >= 5.45 && bt < EV.musicOff) this.musicStep(at, this.step, "bounce");
          else if (bt >= 36.4 && bt < 39.4) this.musicStep(at, this.step, "thug");
        }
        this.nextBeat += beat;
        this.step++;
      }
    } else this.nextBeat = t;
    // ambience swells down for the silence
    const silent = t > EV.musicOff && t < EV.punch;
    this.ambBus.gain.setTargetAtTime(silent ? 0.012 : 0.05, now, 0.1);
    // ── voices
    const ln = activeLine(t);
    const speakingNow = ln ? ln.who : "";
    this.duck += ((ln && !ln.thought ? 0.45 : 1) - this.duck) * 0.15;
    this.musicBus.gain.setTargetAtTime(0.2 * this.duck, now, 0.05);
    for (const who of ["buyer", "sk1", "sk2"]) {
      const v = this.voices[who];
      let target = 0;
      if (ln && ln.who === who && this.voiceMode === "synth") {
        const u = clamp((t - ln.t0) / (ln.t1 - ln.t0));
        const vis = visemeAt(ln.text, u);
        const shout = ln.vol > 1.3 ? 1.28 : 1;
        const pitch = PITCH[who] * shout * (ln.thought ? 1.05 : 1) * (1 + 0.07 * Math.sin(u * 24) + (u > 0.9 && ln.text.includes("?") ? 0.12 : 0));
        v.osc.frequency.setTargetAtTime(pitch, now, 0.02);
        const open = vis.open;
        v.f1.frequency.setTargetAtTime(280 + open * 560, now, 0.02);
        v.f2.frequency.setTargetAtTime(vis.round > 0.5 ? 820 : 1150 + (vis.width - 0.8) * 1900, now, 0.02);
        target = (0.03 + open * 0.22 * (vis.press > 0.5 ? 0.1 : 1)) * (ln.thought ? 0.5 : 1) * Math.min(1.4, ln.vol);
      }
      v.g.gain.setTargetAtTime(target, now, 0.015);
    }
    // ── browser Bangla TTS (uses the same timeline)
    if (this.voiceMode === "tts" && ln && ln.id !== this.ttsLine) {
      this.ttsLine = ln.id;
      this.speakTTS(ln);
    }
    if (!ln) this.ttsLine = "";
    void speakingNow;
    void SLAMS;
    void LINES;
  }
}
