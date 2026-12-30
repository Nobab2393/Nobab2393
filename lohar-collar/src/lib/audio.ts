import { CUES, SUBS, clamp, sseg, type CueName } from "./timeline";

type G = GainNode;

/** Fully procedural sound design (Web Audio) + optional Bengali TTS voice-over. */
export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: G;
  noise!: AudioBuffer;
  muted = false;
  voEnabled = true;
  hasBn = false;
  private layers: Record<string, G> = {};
  private riser!: OscillatorNode;
  private nextBeat = 0;
  private nextForm = 0;

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 6;
    this.master.connect(comp);
    comp.connect(ctx.destination);

    // noise buffer
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    const mkLayer = (name: string) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.master);
      this.layers[name] = g;
      return g;
    };
    const loopNoise = () => {
      const s = ctx.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      s.start();
      return s;
    };

    // alarm siren
    {
      const g = mkLayer("alarm");
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.value = 760;
      const lfo = ctx.createOscillator();
      lfo.type = "triangle";
      lfo.frequency.value = 1.5;
      const lg = ctx.createGain();
      lg.gain.value = 260;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2400;
      osc.connect(lp);
      lp.connect(g);
      osc.start();
      lfo.start();
    }
    // gas hiss
    {
      const g = mkLayer("hiss");
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 3000;
      loopNoise().connect(hp);
      hp.connect(g);
    }
    // sub drone
    {
      const g = mkLayer("drone");
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 170;
      [41, 41.8, 61.5].forEach((f) => {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = f;
        o.connect(lp);
        o.start();
      });
      lp.connect(g);
    }
    // tape static
    {
      const g = mkLayer("stat");
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1900;
      bp.Q.value = 0.6;
      loopNoise().connect(bp);
      bp.connect(g);
    }
    // stone rumble
    {
      const g = mkLayer("rumble");
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 170;
      loopNoise().connect(lp);
      lp.connect(g);
    }
    // electric hum
    {
      const g = mkLayer("hum");
      [118, 236].forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = i ? "sawtooth" : "sine";
        o.frequency.value = f;
        const og = ctx.createGain();
        og.gain.value = i ? 0.25 : 1;
        o.connect(og);
        og.connect(g);
        o.start();
      });
    }
    // riser
    {
      const g = mkLayer("riser");
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 80;
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2200;
      o.connect(lp);
      lp.connect(g);
      o.start();
      this.riser = o;
    }

    if (ctx.state === "suspended") ctx.resume();
    this.refreshVoices();
    if ("speechSynthesis" in window) window.speechSynthesis.onvoiceschanged = () => this.refreshVoices();
  }

  refreshVoices() {
    if (!("speechSynthesis" in window)) return;
    this.hasBn = window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith("bn"));
  }

  private voice() {
    if (!("speechSynthesis" in window)) return null;
    return window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("bn")) ?? null;
  }

  speak(text: string, windowSec: number) {
    if (!this.voEnabled || this.muted) return;
    const v = this.voice();
    if (!v) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v;
    u.lang = v.lang;
    u.rate = clamp(text.length / 12 / windowSec, 0.95, 1.6, );
    u.pitch = 0.55;
    window.speechSynthesis.speak(u);
  }

  stopVoice() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  /* --------------------------- per frame --------------------------- */
  update(t: number, prev: number, playing: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const silent = t >= 36 && t < 37;
    this.master.gain.setTargetAtTime(this.muted || silent || !playing ? 0 : 0.9, now, 0.01);

    const lv = this.levels(t);
    for (const k in this.layers) this.layers[k].gain.setTargetAtTime(playing ? lv[k] ?? 0 : 0, now, 0.06);
    if (playing) this.riser.frequency.setTargetAtTime(80 * Math.pow(2, 4.2 * sseg(t, 41, 42.55)), now, 0.03);

    if (!playing) return;

    if (silent) this.stopVoice();

    // one-shot cues & voice
    if (t >= prev && t - prev < 0.3) {
      for (const c of CUES) if (prev < c.t && c.t <= t) this.fire(c.n);
      for (const s of SUBS) if (s.speak && prev < s.a && s.a <= t) this.speak(s.speak, s.b - s.a);
    } else if (Math.abs(t - prev) >= 0.3) {
      this.stopVoice();
      this.nextBeat = 0;
    }

    // heart beat
    const beating = (t > 3 && t < 36) || (t > 37 && t < 42.5);
    if (beating) {
      if (this.nextBeat < now - 0.5) this.nextBeat = now;
      const k = clamp((t - 3) / 27);
      const bpm = 64 + k * 78;
      if (now >= this.nextBeat) {
        const vol = (t > 38.1 && t < 40) ? 0.9 : 0.25 + 0.45 * k;
        this.thump(vol, this.nextBeat);
        this.nextBeat += 60 / bpm;
      }
    }

    // ghostly formant babble of the recorder (his own voice, distorted)
    if (t > 25.4 && t < 29.9 && now >= this.nextForm) {
      this.formant(95 + Math.random() * 45, 380 + Math.random() * 2000, 0.1 + Math.random() * 0.18, 0.1);
      this.nextForm = now + 0.09 + Math.random() * 0.17;
    }
  }

  private levels(t: number): Record<string, number> {
    const alarm = t < 0.08 ? 0 : t < 3 ? 0.06 : t < 3.7 ? 0.06 * (1 - (t - 3) / 0.7) : t > 37 && t < 41 ? 0.018 : 0;
    const hiss = t < 13 ? 0 : t < 15 ? 0.1 * ((t - 13) / 2) : t < 30 ? 0.1 : t < 36 ? 0.06 : t < 37 ? 0 : t < 42.6 ? 0.05 : 0;
    const drone = t < 3 ? 0.05 : t < 22 ? 0.08 : t < 36 ? 0.16 : t < 37 ? 0 : t < 42.6 ? 0.2 : 0.1;
    const stat = t > 25.1 && t < 30 ? 0.05 + 0.1 * sseg(t, 25.1, 29.5) : 0;
    const rumble = t > 30 && t < 33.8 ? 0.35 : 0;
    const hum = t > 37 && t < 42.6 ? 0.05 + Math.random() * 0.03 : 0;
    const riser = t > 41 && t < 42.6 ? 0.14 * sseg(t, 41, 42.55) : 0;
    return { alarm, hiss, drone, stat, rumble, hum, riser };
  }

  /* --------------------------- synth helpers --------------------------- */
  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0, bp?: number) {
    const ctx = this.ctx!;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.012, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    if (bp) {
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = bp;
      f.Q.value = 3;
      g.connect(f);
      f.connect(this.master);
    } else g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  private nb(type: BiquadFilterType, freq: number, q: number, dur: number, vol: number, delay = 0) {
    const ctx = this.ctx!;
    const t0 = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.01, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t0, Math.random());
    s.stop(t0 + dur + 0.05);
  }

  private thump(vol: number, at: number) {
    const ctx = this.ctx!;
    const d = Math.max(0, at - ctx.currentTime);
    this.tone("sine", 70, 38, 0.2, vol * 0.9, d);
    this.tone("sine", 58, 34, 0.2, vol * 0.6, d + 0.17);
    this.nb("lowpass", 140, 1, 0.12, vol * 0.25, d);
  }

  private formant(f: number, bp: number, dur: number, vol: number) {
    this.tone("sawtooth", f, f * 0.9, dur, vol, 0, bp);
  }

  fire(n: CueName) {
    if (!this.ctx) return;
    switch (n) {
      case "clang": {
        [155, 233, 391, 547, 813, 1190].forEach((f, i) => this.tone("sine", f, f * 0.995, 1.8 - i * 0.2, 0.2 / (1 + i * 0.35)));
        this.nb("bandpass", 3500, 1, 0.1, 0.5);
        this.tone("triangle", 70, 45, 0.5, 0.6);
        break;
      }
      case "click":
        this.nb("highpass", 2500, 0.7, 0.03, 0.55);
        this.tone("square", 1700, 900, 0.025, 0.14);
        this.tone("sine", 120, 70, 0.08, 0.3);
        break;
      case "snap":
        this.nb("bandpass", 2800, 2, 0.1, 0.9);
        this.tone("triangle", 1100, 260, 0.16, 0.55);
        this.tone("square", 480, 200, 0.06, 0.3);
        this.nb("lowpass", 900, 1, 0.35, 0.3, 0.05);
        break;
      case "scratch":
        this.nb("bandpass", 4200, 6, 0.1, 0.25);
        this.nb("bandpass", 3200, 5, 0.07, 0.2, 0.11);
        break;
      case "drop":
        this.tone("sine", 150, 28, 1.9, 0.6);
        this.nb("lowpass", 220, 1, 1.3, 0.3);
        break;
      case "brush":
        this.nb("bandpass", 1500, 0.8, 0.4, 0.2);
        break;
      case "play":
        this.nb("highpass", 2000, 0.7, 0.03, 0.5);
        this.tone("square", 420, 420, 0.05, 0.1);
        break;
      case "thud":
        this.tone("sine", 78, 32, 0.6, 0.8);
        this.nb("lowpass", 130, 1, 0.35, 0.35);
        break;
      case "beep":
        this.tone("square", 1320, 1320, 0.12, 0.12);
        break;
      case "keyfail":
        this.tone("sawtooth", 140, 120, 0.5, 0.2);
        break;
      case "sting":
        [466, 494, 698, 740].forEach((f) => this.tone("sawtooth", f, f * 0.985, 1.1, 0.045, 0, 1400));
        this.tone("sine", 110, 40, 1.2, 0.5);
        break;
      case "boom":
        this.tone("sine", 90, 28, 1.8, 0.85);
        this.nb("lowpass", 420, 1, 0.8, 0.4);
        break;
      case "zap":
        this.nb("highpass", 1500, 0.5, 0.55, 0.9);
        this.nb("bandpass", 5200, 0.8, 0.14, 0.95);
        this.tone("sine", 100, 26, 2.2, 0.95);
        this.tone("sawtooth", 1800, 90, 0.3, 0.25);
        break;
      case "chuckle":
        for (let k = 0; k < 4; k++) this.tone("sawtooth", 110 - k * 8, 70, 0.17, 0.2, k * 0.25, 650 + k * 60);
        this.nb("lowpass", 300, 1, 1.5, 0.12);
        break;
      case "torch":
        this.nb("highpass", 2800, 0.7, 0.025, 0.5);
        this.tone("square", 900, 600, 0.04, 0.1);
        break;
    }
  }
}
