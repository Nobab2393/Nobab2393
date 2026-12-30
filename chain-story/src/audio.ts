import { CUES, HEART_T, LINES, DURATION, T_FREEZE } from "./story";
import { Line } from "./lipsync";

/**
 * Procedural sound: sad violin, drone, pizzicato tension, zip + clack, the
 * pin-drop silence, heartbeat, wail, moans, fly, lizard, flute, rain, steps…
 * Everything is scheduled on the AudioContext clock (sample accurate) from the
 * same cue list that drives the picture. The Bangla voice-over uses the
 * browser's speech synthesis (timed from the same line table as the lip-sync).
 */

type Src = AudioScheduledSourceNode;
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class FilmAudio {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private bed!: GainNode; // music + rain + reverb (ducked in the silence beat)
  private sfx!: GainNode;
  private reverbIn!: GainNode;
  private noiseBuf!: AudioBuffer;
  private nodes: Src[] = [];
  private base = 0;
  private startVideoT = 0;
  muted = false;
  voiceOn = true;
  private spoken = new Set<string>();
  private dest: MediaStreamAudioDestinationNode | null = null;
  playing = false;

  init() {
    if (this.ctx) return;
    const AC = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext) as typeof AudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(ctx.destination);
    this.dest = ctx.createMediaStreamDestination();
    comp.connect(this.dest);
    this.bed = ctx.createGain();
    this.bed.connect(this.master);
    this.sfx = ctx.createGain();
    this.sfx.connect(this.master);
    // reverb
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.4);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    conv.buffer = ir;
    this.reverbIn = ctx.createGain();
    this.reverbIn.gain.value = 1;
    const rOut = ctx.createGain();
    rOut.gain.value = 0.45;
    this.reverbIn.connect(conv);
    conv.connect(rOut);
    rOut.connect(this.bed);
    // noise buffer (4 s, loopable)
    const nb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
  }

  stream(): MediaStream | null {
    return this.dest ? this.dest.stream : null;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02);
    if (m && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  /** current film time according to the audio clock */
  time(): number {
    if (!this.ctx) return 0;
    return Math.max(0, this.startVideoT + (this.ctx.currentTime - this.base - this.startVideoT));
  }
  clock(): number {
    if (!this.ctx) return 0;
    return this.ctx.currentTime - this.base;
  }

  hasBanglaVoice(): boolean {
    if (typeof speechSynthesis === "undefined") return false;
    return speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith("bn"));
  }

  stopAll() {
    for (const n of this.nodes) {
      try {
        n.stop();
      } catch {
        /* already stopped */
      }
    }
    this.nodes = [];
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    this.spoken.clear();
  }

  /** (Re)schedule the whole soundtrack starting at video time t0 */
  async start(t0: number) {
    this.init();
    const ctx = this.ctx!;
    if (ctx.state === "suspended") await ctx.resume();
    this.stopAll();
    this.startVideoT = t0;
    this.base = ctx.currentTime + 0.06 - t0;
    this.playing = true;
    this.scheduleAll(t0);
    for (const l of LINES) if (l.t1 <= t0) this.spoken.add(l.id);
  }

  async pause() {
    this.playing = false;
    if (this.ctx) await this.ctx.suspend();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.pause();
  }
  async resume() {
    this.playing = true;
    if (this.ctx) await this.ctx.resume();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.resume();
  }
  stop() {
    this.playing = false;
    this.stopAll();
  }

  /** call every frame: triggers the voice-over lines on time */
  tick(t: number) {
    if (!this.playing || !this.voiceOn || this.muted) return;
    if (typeof speechSynthesis === "undefined") return;
    for (const l of LINES) {
      if (this.spoken.has(l.id)) continue;
      if (t >= l.t0 && t < l.t1 - 0.3) {
        this.spoken.add(l.id);
        this.speak(l);
      }
    }
  }

  private speak(l: Line) {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(l.text.replace(/^\.\.\./, "").replace(/—/g, ", "));
      const voices = speechSynthesis.getVoices();
      const v = voices.find((x) => x.lang.toLowerCase().startsWith("bn")) ?? null;
      if (v) {
        u.voice = v;
        u.lang = v.lang;
      } else u.lang = "bn-BD";
      const dur = l.t1 - l.t0;
      u.rate = Math.min(1.65, Math.max(0.8, l.text.length / (dur * 11.5)));
      u.pitch = l.pitch;
      u.volume = Math.min(1, l.volume);
      speechSynthesis.speak(u);
    } catch {
      /* voice unavailable – subtitles + lip-sync still carry the story */
    }
  }

  /* ------------------------------ scheduling helpers ------------------------------ */
  private at(T: number) {
    return this.base + T;
  }
  private reg<N extends Src>(n: N): N {
    this.nodes.push(n);
    return n;
  }
  private env(g: GainNode, T: number, a: number, dur: number, r: number, peak: number) {
    const t = this.at(T);
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur - r));
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.02);
  }
  private tone(type: OscillatorType, f: number, T: number, dur: number, peak: number, o: { a?: number; r?: number; lp?: number; dest?: AudioNode; send?: number; vib?: number; f2?: number; detune?: number; q?: number } = {}) {
    const ctx = this.ctx!;
    const osc = this.reg(ctx.createOscillator());
    osc.type = type;
    osc.frequency.setValueAtTime(f, this.at(T));
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, this.at(T + dur));
    if (o.detune) osc.detune.value = o.detune;
    const g = ctx.createGain();
    this.env(g, T, o.a ?? 0.01, dur, o.r ?? 0.05, peak);
    let node: AudioNode = osc;
    if (o.lp) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = o.lp;
      lp.Q.value = o.q ?? 0.7;
      osc.connect(lp);
      node = lp;
    }
    node.connect(g);
    if (o.vib) {
      const lfo = this.reg(ctx.createOscillator());
      lfo.frequency.value = 5.3;
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0, this.at(T));
      lg.gain.linearRampToValueAtTime(o.vib, this.at(T + Math.min(0.6, dur * 0.5)));
      lfo.connect(lg);
      lg.connect(osc.detune);
      lfo.start(this.at(T));
      lfo.stop(this.at(T + dur + 0.1));
    }
    g.connect(o.dest ?? this.sfx);
    if (o.send) {
      const s = ctx.createGain();
      s.gain.value = o.send;
      g.connect(s);
      s.connect(this.reverbIn);
    }
    osc.start(this.at(T));
    osc.stop(this.at(T + dur + 0.1));
  }
  private noise(T: number, dur: number, peak: number, o: { type?: BiquadFilterType; f?: number; f2?: number; q?: number; a?: number; r?: number; dest?: AudioNode; loop?: boolean; send?: number } = {}) {
    const ctx = this.ctx!;
    const src = this.reg(ctx.createBufferSource());
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.type ?? "bandpass";
    f.frequency.setValueAtTime(o.f ?? 1000, this.at(T));
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, this.at(T + dur));
    f.Q.value = o.q ?? 1;
    const g = ctx.createGain();
    this.env(g, T, o.a ?? 0.005, dur, o.r ?? 0.04, peak);
    src.connect(f);
    f.connect(g);
    g.connect(o.dest ?? this.sfx);
    if (o.send) {
      const s = ctx.createGain();
      s.gain.value = o.send;
      g.connect(s);
      s.connect(this.reverbIn);
    }
    src.start(this.at(T), Math.random() * 3);
    src.stop(this.at(T + dur + 0.1));
  }

  private violin(midi: number, T: number, dur: number, peak = 0.07) {
    const f = mtof(midi);
    for (const d of [-7, 7]) this.tone("sawtooth", f, T, dur, peak, { a: 0.35, r: 0.5, lp: 2000, dest: this.bed, send: 0.7, vib: 14, detune: d, q: 1.2 });
  }
  private flute(midi: number, T: number, dur: number, peak = 0.1) {
    const f = mtof(midi);
    this.tone("sine", f, T, dur, peak, { a: 0.12, r: 0.35, dest: this.bed, send: 0.9, vib: 12 });
    this.tone("sine", f * 2, T, dur, peak * 0.22, { a: 0.14, r: 0.35, dest: this.bed, send: 0.9 });
    this.noise(T, dur, peak * 0.22, { type: "bandpass", f: f * 3.2, q: 3, a: 0.1, r: 0.3, dest: this.bed });
  }
  private vowel(type: OscillatorType, f0: number, f1: number, T: number, dur: number, peak: number, f1a: number, f2a: number, trem = 0) {
    const ctx = this.ctx!;
    const osc = this.reg(ctx.createOscillator());
    osc.type = type;
    osc.frequency.setValueAtTime(f0, this.at(T));
    osc.frequency.linearRampToValueAtTime(f1, this.at(T + dur));
    const g = ctx.createGain();
    this.env(g, T, dur * 0.25, dur, dur * 0.4, peak);
    for (const fa of [f1a, f2a]) {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = fa;
      bp.Q.value = 5;
      const gg = ctx.createGain();
      gg.gain.value = fa === f1a ? 1 : 0.6;
      osc.connect(bp);
      bp.connect(gg);
      gg.connect(g);
    }
    if (trem) {
      const lfo = this.reg(ctx.createOscillator());
      lfo.frequency.value = trem;
      const lg = ctx.createGain();
      lg.gain.value = peak * 0.4;
      lfo.connect(lg);
      lg.connect(g.gain);
      lfo.start(this.at(T));
      lfo.stop(this.at(T + dur + 0.1));
    }
    const vib = this.reg(ctx.createOscillator());
    vib.frequency.value = 5.5;
    const vg = ctx.createGain();
    vg.gain.value = f0 * 0.02;
    vib.connect(vg);
    vg.connect(osc.frequency);
    vib.start(this.at(T));
    vib.stop(this.at(T + dur + 0.1));
    g.connect(this.sfx);
    const s = ctx.createGain();
    s.gain.value = 0.5;
    g.connect(s);
    s.connect(this.reverbIn);
    osc.start(this.at(T));
    osc.stop(this.at(T + dur + 0.1));
  }

  private scheduleAll(t0: number) {
    const ctx = this.ctx!;
    const ok = (T: number) => T >= t0 - 0.001;

    // ---- the pin-drop silence: music/rain/ambience duck to nothing ----
    {
      const g = this.bed.gain;
      const a = (T: number) => this.at(T);
      g.cancelScheduledValues(0);
      const v0 = t0 > T_FREEZE && t0 < 16.5 ? 0.0001 : 1;
      g.setValueAtTime(v0, ctx.currentTime);
      if (t0 < T_FREEZE) {
        g.setValueAtTime(1, a(T_FREEZE - 0.06));
        g.linearRampToValueAtTime(0.0001, a(T_FREEZE));
      }
      if (t0 < 16.5) {
        g.setValueAtTime(0.0001, a(Math.max(T_FREEZE, t0)));
        g.setValueAtTime(0.0001, a(16.5));
        g.linearRampToValueAtTime(1, a(17.3));
      }
    }

    // ---- ambience: rain bed + fan hum (never stop) ----
    this.noise(Math.max(0, t0), DURATION - t0, 0.05, { type: "bandpass", f: 3600, q: 0.6, a: 0.5, r: 0.5, dest: this.bed });
    this.noise(Math.max(0, t0), DURATION - t0, 0.03, { type: "lowpass", f: 900, a: 0.5, r: 0.5, dest: this.bed });
    this.tone("sine", 96, Math.max(0, t0), DURATION - t0, 0.018, { a: 0.5, r: 0.5, dest: this.bed });

    // ---- sad violin (0 – 11) ----
    const vn: [number, number, number][] = [
      [0.2, 1.6, 69], [1.9, 0.8, 72], [2.7, 0.8, 70], [3.5, 1.3, 69],
      [5.0, 1.6, 74], [6.7, 0.8, 72], [7.5, 0.8, 70], [8.3, 1.2, 69], [9.6, 0.8, 67], [10.4, 0.5, 65],
    ];
    for (const [T, d, m] of vn) if (ok(T)) this.violin(m, T, d);
    // cello drone
    if (t0 < 10.9) this.tone("triangle", 73.4, Math.max(0, t0), 10.9 - Math.max(0, t0), 0.07, { a: 1.2, r: 0.4, dest: this.bed, send: 0.4, lp: 400 });

    // ---- twist: record scratch, then rising pizzicato tension ----
    let T = 11.45;
    let n = 0;
    const pent = [0, 2, 4, 7, 9];
    let gap = 0.21;
    while (T < 14.95) {
      if (ok(T)) {
        const m = 60 + pent[n % 5] + 12 * Math.floor(n / 5) * 0.5 + Math.floor(n / 3);
        this.tone("triangle", mtof(m), T, 0.11, 0.07, { a: 0.004, r: 0.09, dest: this.bed, send: 0.15 });
      }
      T += gap;
      gap = Math.max(0.11, gap - 0.005);
      n++;
    }

    // ---- cue-driven effects ----
    for (const c of CUES) {
      if (!ok(c.t)) continue;
      const t = c.t;
      switch (c.type) {
        case "sigh":
          this.noise(t, 0.95, 0.07, { type: "lowpass", f: 1500, f2: 400, a: 0.3, r: 0.5 });
          break;
        case "whoosh":
          this.noise(t, 0.12, 0.2, { type: "bandpass", f: 400, f2: 5000, q: 0.8, a: 0.02, r: 0.05 });
          break;
        case "scratch":
          this.noise(t, 0.28, 0.2, { type: "bandpass", f: 4200, f2: 500, q: 4, a: 0.005, r: 0.1 });
          this.tone("sawtooth", 900, t, 0.25, 0.08, { f2: 120, lp: 3000, a: 0.005, r: 0.05 });
          break;
        case "door":
          this.noise(t, 0.2, 0.3, { type: "bandpass", f: 700, f2: 250, q: 0.7, a: 0.004, r: 0.1 });
          this.tone("sine", 160, t, 0.2, 0.3, { f2: 60, a: 0.004, r: 0.12 });
          break;
        case "doorHit":
          this.tone("sine", 95, t, 0.45, 0.6, { f2: 38, a: 0.003, r: 0.3 });
          this.noise(t, 0.35, 0.35, { type: "lowpass", f: 1400, f2: 200, a: 0.003, r: 0.2 });
          this.tone("square", 1100, t, 0.06, 0.05, { f2: 700, a: 0.002, r: 0.04 });
          break;
        case "step": {
          const f = 90 + (c.v ?? 0) * 7;
          this.noise(t, 0.09, 0.2, { type: "lowpass", f: 700, q: 0.8, a: 0.002, r: 0.06 });
          this.tone("sine", f + 40, t, 0.1, 0.28, { f2: f * 0.6, a: 0.002, r: 0.07 });
          this.noise(t, 0.05, 0.05, { type: "highpass", f: 3500, a: 0.001, r: 0.03 });
          break;
        }
        case "belt":
          for (const [f, d] of [[3100, 0], [4300, 0.04], [5200, 0.09]] as const) this.tone("sine", f, t + d, 0.22, 0.07, { a: 0.002, r: 0.2 });
          this.tone("square", 1500, t, 0.03, 0.06, { a: 0.001, r: 0.02 });
          break;
        case "grab":
          this.noise(t, 0.15, 0.06, { type: "bandpass", f: 1800, q: 1, a: 0.04, r: 0.08 });
          break;
        case "zip": {
          // Zzzzzt: a train of rapid ratchet clicks that speed up + rising buzz
          const dur = 0.35;
          let k = 0;
          let tt = t;
          let gp = 0.026;
          while (tt < t + dur) {
            this.noise(tt, 0.012, 0.14, { type: "highpass", f: 3800 + k * 90, a: 0.001, r: 0.008 });
            tt += gp;
            gp = Math.max(0.011, gp * 0.95);
            k++;
          }
          this.tone("sawtooth", 600, t, dur, 0.05, { f2: 3600, a: 0.01, r: 0.02, lp: 6000 });
          break;
        }
        case "clack":
          this.noise(t, 0.05, 0.5, { type: "bandpass", f: 2200, q: 2, a: 0.001, r: 0.03 });
          this.tone("square", 340, t, 0.09, 0.2, { f2: 90, a: 0.001, r: 0.06 });
          this.tone("sine", 70, t, 0.25, 0.4, { f2: 40, a: 0.002, r: 0.15 });
          break;
        case "tik":
          this.tone("sine", 2100, t, 0.03, 0.13, { f2: 1500, a: 0.001, r: 0.02 });
          this.tone("sine", 2500, t + 0.045, 0.03, 0.09, { f2: 1800, a: 0.001, r: 0.02 });
          break;
        case "wail":
          // distant tragic cry – two formant filters, gliding down with vibrato
          this.vowel("sawtooth", 520, 330, t, 1.8, 0.05, 700, 1350, 0);
          this.vowel("sawtooth", 600, 380, t + 1.7, 1.2, 0.03, 650, 1250, 0);
          break;
        case "gulp":
          this.tone("sine", 220, t, 0.16, 0.2, { f2: 80, a: 0.01, r: 0.08 });
          this.noise(t, 0.12, 0.05, { type: "lowpass", f: 600, a: 0.01, r: 0.05 });
          break;
        case "moan":
          this.vowel("sawtooth", 200, 125, t, 0.9 * (c.v ?? 1), 0.07 * (c.v ?? 1), 460, 960, 7);
          break;
        case "sob":
          for (const d of [0, 0.3]) this.noise(t + d, 0.22, 0.07, { type: "bandpass", f: 1400, f2: 700, q: 1.2, a: 0.06, r: 0.1 });
          break;
        case "pop":
          this.tone("sine", 620, t, 0.12, 0.14, { f2: 1300, a: 0.003, r: 0.06 });
          break;
      }
    }

    // ---- heartbeat (lub-dub) + rising dread drone ----
    for (const h of HEART_T) {
      if (!ok(h)) continue;
      this.tone("sine", 62, h, 0.16, 0.5, { f2: 38, a: 0.004, r: 0.11 });
      this.tone("sine", 70, h + 0.2, 0.14, 0.34, { f2: 42, a: 0.004, r: 0.1 });
    }
    if (t0 < 25.2) {
      const s0 = Math.max(16.6, t0);
      this.tone("sawtooth", 55, s0, 25.2 - s0, 0.06, { a: 1.5, r: 1.2, lp: 220, dest: this.bed, send: 0.3 });
      this.tone("sine", 1760, s0, 25.2 - s0, 0.006, { a: 2, r: 1, dest: this.bed });
    }

    // ---- fly buzz: loud on the orbit, soft on the nose, flies off ----
    if (t0 < 23.6) {
      const f0 = Math.max(18, t0);
      const ctxn = ctx;
      const osc = this.reg(ctxn.createOscillator());
      osc.type = "sawtooth";
      osc.frequency.value = 190;
      const am = this.reg(ctxn.createOscillator());
      am.frequency.value = 24;
      const amg = ctxn.createGain();
      amg.gain.value = 0.5;
      const bp = ctxn.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 950;
      bp.Q.value = 2;
      const g = ctxn.createGain();
      g.gain.value = 0;
      const level = (T: number, v: number) => g.gain.linearRampToValueAtTime(v, this.at(T));
      g.gain.setValueAtTime(0, this.at(f0));
      for (const [T2, v] of [[18.4, 0.04], [19.5, 0.07], [20.5, 0.05], [21.3, 0.09], [21.75, 0.02], [22.4, 0.02], [22.8, 0.08], [23.6, 0]] as const) if (T2 > f0) level(T2, v);
      const gm = ctxn.createGain();
      gm.gain.value = 0.5;
      am.connect(amg);
      amg.connect(gm.gain);
      osc.connect(bp);
      bp.connect(gm);
      gm.connect(g);
      g.connect(this.sfx);
      osc.start(this.at(f0));
      am.start(this.at(f0));
      osc.stop(this.at(23.7));
      am.stop(this.at(23.7));
    }

    // ---- tragic bansuri (flute) for the ending ----
    const fl: [number, number, number][] = [
      [25.0, 1.5, 74], [26.6, 0.5, 77], [27.2, 0.5, 76], [27.8, 1.3, 74], [29.2, 0.7, 72], [29.95, 0.8, 74],
    ];
    for (const [T3, d, m] of fl) if (ok(T3)) this.flute(m, T3, d, 0.075);
  }
}
