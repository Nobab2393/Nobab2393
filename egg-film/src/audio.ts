// Fully synthesized soundtrack: bouncy cartoon bed (cuts dead before the punchline), SFX tied to the picture,
// footsteps on every foot plant, and a formant "character voice" driven by the same visemes as the lip sync.
import { hash } from "./util";
import { VIS } from "./visemes";
import { BY_ID } from "./defs";
import type { Story } from "./story";
import type { Line } from "./char";

type Ev = { t: number; k: string; v?: number; d?: number; line?: Line; who?: string };

export function buildEvents(story: Story): Ev[] {
  const ev: Ev[] = story.audio.map((a) => ({ ...a }));
  // footsteps: one per foot plant of the hero (from the gait tables)
  for (const tl of story.front) {
    if (tl.id === "student" || tl.id === "rakib_hook" || !tl._steps) continue;
    for (const s of tl._steps) ev.push({ t: s.t, k: s.run ? "step_run" : "step", v: s.vol });
  }
  for (const l of story.lines) ev.push({ t: l.t0, k: "voice", line: l, who: l.who === "hook" ? "rakib" : l.who });
  // music grid
  for (const m of story.audio.filter((a) => a.k === "music")) {
    const bpm = 112;
    const beat = 60 / bpm;
    const prog = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]];
    const pent = [72, 74, 76, 79, 81, 84, 79, 76];
    for (let b = 0; b * beat < (m.d ?? 0); b++) {
      const t = m.t + b * beat;
      const bar = Math.floor(b / 4) % 4;
      const ch = prog[bar];
      ev.push({ t, k: "kick", v: b % 4 === 0 || b % 4 === 2 ? 1 : 0.55 });
      ev.push({ t: t + beat / 2, k: "hat", v: 0.5 });
      ev.push({ t: t + beat, k: "hat", v: 0.0 });
      if (b % 4 === 1 || b % 4 === 3) ev.push({ t, k: "clap", v: 0.6 });
      ev.push({ t, k: "bass", v: ch[0] - 12 });
      ev.push({ t: t + beat * 0.5, k: "bass", v: ch[0] - 12 + (b % 2 ? 7 : 0) });
      for (let q = 0; q < 2; q++) {
        const r = hash(b * 7 + q * 3 + 1);
        if (r > 0.3) {
          const n = pent[Math.floor(hash(b * 11 + q) * pent.length)] + (bar === 1 ? -3 : 0);
          ev.push({ t: t + q * beat * 0.5 + (r > 0.8 ? beat * 0.25 : 0), k: "pluck", v: n });
        }
      }
      if (b % 4 === 0) for (const n of ch) ev.push({ t, k: "pad", v: n + 12, d: beat * 3.6 });
    }
  }
  return ev.sort((a, b) => a.t - b.t);
}

const mtof = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export type VoiceMode = "synth" | "tts" | "off";

export class AudioEngine {
  ctx: AudioContext;
  master: GainNode;
  dest: MediaStreamAudioDestinationNode;
  noise: AudioBuffer;
  shaper: WaveShaperNode;
  bus!: GainNode;
  musicBus!: GainNode;
  voiceBus!: GainNode;
  events: Ev[] = [];
  idx = 0;
  a0 = 0;
  tStart = 0;
  timer: ReturnType<typeof setInterval> | null = null;
  voiceMode: VoiceMode = "synth";
  musicOn = true;
  sfxOn = true;
  ttsTimers: ReturnType<typeof setTimeout>[] = [];
  running = false;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    this.dest = this.ctx.createMediaStreamDestination();
    comp.connect(this.dest);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.shaper = this.ctx.createWaveShaper();
    const c = new Float32Array(512);
    for (let i = 0; i < 512; i++) c[i] = Math.tanh(((i / 511) * 2 - 1) * 3);
    this.shaper.curve = c;
    this.fresh();
  }

  private fresh() {
    this.bus = this.ctx.createGain();
    this.bus.connect(this.master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.musicOn ? 0.5 : 0;
    this.musicBus.connect(this.bus);
    this.voiceBus = this.ctx.createGain();
    this.voiceBus.gain.value = this.voiceMode === "synth" ? 1 : 0;
    this.voiceBus.connect(this.bus);
  }

  async resume() {
    if (this.ctx.state !== "running") await this.ctx.resume();
  }

  start(story: Story, tFrom: number) {
    this.stop();
    this.events = buildEvents(story);
    this.idx = this.events.findIndex((e) => e.t >= tFrom - 0.001);
    if (this.idx < 0) this.idx = this.events.length;
    this.tStart = tFrom;
    this.a0 = this.ctx.currentTime + 0.06;
    this.running = true;
    // events whose bed started before tFrom (ambience / music beds already running)
    for (const e of this.events) {
      if ((e.k === "ambience" || e.k === "roomtone") && e.t < tFrom && e.t + (e.d ?? 0) > tFrom) this.play({ ...e, t: tFrom, d: e.t + (e.d ?? 0) - tFrom }, this.a0);
    }
    this.timer = setInterval(() => this.tick(), 30);
    this.tick();
  }

  stop() {
    this.running = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.ttsTimers.forEach(clearTimeout);
    this.ttsTimers = [];
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    try {
      this.bus.gain.cancelScheduledValues(0);
      this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015);
      const old = this.bus;
      setTimeout(() => old.disconnect(), 200);
    } catch {
      /* ignore */
    }
    this.fresh();
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    this.musicBus.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.05);
  }
  setVoice(m: VoiceMode) {
    this.voiceMode = m;
    this.voiceBus.gain.setTargetAtTime(m === "synth" ? 1 : 0, this.ctx.currentTime, 0.05);
  }

  private tick() {
    if (!this.running) return;
    const now = this.ctx.currentTime;
    const tNow = this.tStart + (now - this.a0);
    const horizon = tNow + 0.3;
    while (this.idx < this.events.length && this.events[this.idx].t <= horizon) {
      const e = this.events[this.idx++];
      const at = this.a0 + (e.t - this.tStart);
      try {
        this.play(e, Math.max(at, now));
      } catch {
        /* never let one bad cue break the show */
      }
    }
  }

  // ------------------------------------------------------------ synth helpers
  private env(g: GainNode, at: number, a: number, peak: number, dur: number) {
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + a);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  }
  private tone(at: number, type: OscillatorType, f0: number, f1: number, dur: number, peak: number, dst: AudioNode, a = 0.004) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, at);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    this.env(g, at, a, peak, dur);
    o.connect(g).connect(dst);
    o.start(at);
    o.stop(at + dur + 0.05);
  }
  private nz(at: number, dur: number, type: BiquadFilterType, f0: number, f1: number, peak: number, dst: AudioNode, q = 1, a = 0.004) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, at);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    const g = this.ctx.createGain();
    this.env(g, at, a, peak, dur);
    s.connect(f).connect(g).connect(dst);
    s.start(at, Math.random());
    s.stop(at + dur + 0.05);
  }

  private play(e: Ev, at: number) {
    const o = this.bus;
    const sfx = this.sfxOn;
    const v = e.v ?? 1;
    switch (e.k) {
      case "kick":
        this.tone(at, "sine", 130, 42, 0.16, 0.7 * v, this.musicBus);
        break;
      case "hat":
        if (v > 0) this.nz(at, 0.05, "highpass", 7500, 7500, 0.12 * v, this.musicBus);
        break;
      case "clap":
        this.nz(at, 0.1, "bandpass", 1800, 1500, 0.3 * v, this.musicBus, 1.2);
        break;
      case "bass":
        this.tone(at, "triangle", mtof(e.v ?? 48), mtof(e.v ?? 48), 0.3, 0.55, this.musicBus);
        break;
      case "pluck":
        this.tone(at, "sine", mtof(e.v ?? 72), mtof(e.v ?? 72), 0.28, 0.28, this.musicBus);
        this.tone(at, "triangle", mtof((e.v ?? 72) + 12), mtof((e.v ?? 72) + 12), 0.12, 0.08, this.musicBus);
        break;
      case "pad":
        this.tone(at, "triangle", mtof(e.v ?? 60), mtof(e.v ?? 60), e.d ?? 1.5, 0.08, this.musicBus, 0.05);
        break;
      case "voice":
        if (e.line) this.voice(e.line, e.who ?? "rakib", at);
        break;
      case "step":
      case "step_run": {
        if (!sfx) break;
        const run = e.k === "step_run";
        const r = Math.random();
        this.nz(at, 0.07, "lowpass", 700 + r * 300, 300, (run ? 0.42 : 0.26) * (0.6 + (e.v ?? 0.5)), o, 0.8);
        this.tone(at, "sine", 110 + r * 30, 55, 0.08, run ? 0.35 : 0.2, o);
        break;
      }
      case "boom":
        if (!sfx) break;
        this.tone(at, "sine", 160, 36, 0.9, 1.0 * v, o);
        this.tone(at, "square", 90, 30, 0.5, 0.35 * v, this.shapeBus(o));
        this.nz(at, 0.35, "lowpass", 1200, 150, 0.6 * v, o);
        break;
      case "whoosh":
        if (!sfx) break;
        this.nz(at, 0.4, "bandpass", 350, 3400, 0.5 * v, o, 1.4, 0.12);
        break;
      case "bell":
        if (!sfx) break;
        for (let i = 0; i < 2; i++) {
          this.tone(at + i * 0.16, "sine", 2600, 2580, 0.4, 0.22 * v, o);
          this.tone(at + i * 0.16, "sine", 3900, 3880, 0.3, 0.12 * v, o);
        }
        break;
      case "jump":
        if (!sfx) break;
        this.tone(at, "sine", 220, 640, 0.2, 0.4, o);
        this.nz(at, 0.2, "bandpass", 500, 1600, 0.2, o);
        break;
      case "land":
        if (!sfx) break;
        this.tone(at, "sine", 130, 45, 0.22, 0.8, o);
        this.nz(at, 0.18, "lowpass", 900, 200, 0.5, o);
        break;
      case "chaching":
        if (!sfx) break;
        for (const [f, d] of [[1318, 0.9], [1760, 0.8], [2637, 0.7], [3520, 0.4]] as const) this.tone(at, "sine", f, f, d, 0.22, o);
        for (let i = 0; i < 6; i++) this.nz(at + 0.05 + i * 0.045, 0.05, "highpass", 5200 + i * 300, 5200, 0.22, o);
        this.tone(at + 0.02, "triangle", 880, 1760, 0.12, 0.25, o);
        break;
      case "skid":
        if (!sfx) break;
        this.nz(at, 0.4, "bandpass", 2200, 700, 0.38, o, 3);
        break;
      case "crickets": {
        if (!sfx) break;
        const d = e.d ?? 2;
        for (let c = 0; c < 2; c++) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = 4300 + c * 260;
          g.gain.value = 0;
          osc.connect(g).connect(o);
          for (let b = 0; b * 0.42 + c * 0.17 < d; b++) {
            for (let p = 0; p < 3; p++) {
              const tt = at + b * 0.42 + c * 0.17 + p * 0.045;
              g.gain.setValueAtTime(0.0001, tt);
              g.gain.linearRampToValueAtTime(0.1, tt + 0.012);
              g.gain.linearRampToValueAtTime(0.0001, tt + 0.03);
            }
          }
          osc.start(at);
          osc.stop(at + d + 0.1);
        }
        break;
      }
      case "drumroll": {
        if (!sfx) break;
        const d = e.d ?? 2.2;
        let tt = 0;
        while (tt < d) {
          const u = tt / d;
          this.nz(at + tt, 0.07, "bandpass", 2200, 1800, 0.1 + 0.55 * u * u, o, 0.9);
          tt += 0.14 - 0.1 * u;
        }
        this.tone(at, "sine", 80, 90, d, 0.3, o, d * 0.8);
        break;
      }
      case "slam":
        if (!sfx) break;
        this.tone(at, "sine", 150, 40, 0.5, 1.0, o);
        this.nz(at, 0.2, "bandpass", 900, 500, 0.9, o, 0.7);
        for (let i = 0; i < 7; i++) this.nz(at + 0.04 + i * 0.045, 0.03, "highpass", 3000, 3000, 0.25 * (1 - i / 8), o);
        break;
      case "birds":
        if (!sfx) break;
        for (let i = 0; i < 16; i++) this.nz(at + i * 0.035 + Math.random() * 0.02, 0.07, "highpass", 1800, 1800, 0.2, o);
        for (let i = 0; i < 3; i++) this.tone(at + 0.08 + i * 0.22, "sawtooth", 720, 380, 0.16, 0.09, this.lowpassBus(o, 1800));
        break;
      case "gasp":
        if (!sfx) break;
        this.nz(at, 0.4, "bandpass", 700, 1900, 0.32, o, 1.5, 0.12);
        break;
      case "hiss":
        if (!sfx) break;
        this.nz(at, 0.5, "highpass", 4200, 4200, 0.22, o);
        break;
      case "eggcrack":
        if (!sfx) break;
        this.nz(at, 0.05, "highpass", 1800, 1800, 0.6, o);
        this.tone(at, "sine", 240, 80, 0.16, 0.35, o);
        this.nz(at + 0.04, 0.2, "lowpass", 1100, 300, 0.4, o);
        break;
      case "cluck":
        if (!sfx) break;
        for (let i = 0; i < 3; i++) this.tone(at + i * 0.13, "sawtooth", 620 - i * 60, 380, 0.09, 0.12, this.lowpassBus(o, 1600));
        break;
      case "sting": {
        if (!sfx) break;
        // original dark "thug-life" sting: tritone minor stab + sad slide
        const lp = this.lowpassBus(o, 900);
        for (const f of [110, 155.6, 220]) this.tone(at, "sawtooth", f, f * 0.985, 1.5, 0.22, lp, 0.01);
        this.tone(at + 0.05, "sawtooth", 440, 311, 0.9, 0.12, this.lowpassBus(o, 1500), 0.02);
        this.tone(at, "sine", 55, 40, 1.2, 0.6, o);
        break;
      }
      case "ambience": {
        if (!sfx) break;
        const d = e.d ?? 10;
        const s = this.ctx.createBufferSource();
        s.buffer = this.noise;
        s.loop = true;
        const f = this.ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 650;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(0.1, at + 0.5);
        for (let q = 0; q < d / 0.8; q++) g.gain.linearRampToValueAtTime(0.07 + 0.05 * hash(q), at + 0.5 + q * 0.8);
        g.gain.setValueAtTime(0.1, at + d - 0.05);
        g.gain.linearRampToValueAtTime(0.0001, at + d);
        s.connect(f).connect(g).connect(o);
        s.start(at, 0.3);
        s.stop(at + d + 0.1);
        break;
      }
      case "roomtone": {
        const d = e.d ?? 10;
        const s = this.ctx.createBufferSource();
        s.buffer = this.noise;
        s.loop = true;
        const f = this.ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = 220;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(0.035, at + 0.6);
        g.gain.setValueAtTime(0.035, at + d - 0.1);
        g.gain.linearRampToValueAtTime(0.0001, at + d);
        s.connect(f).connect(g).connect(o);
        s.start(at);
        s.stop(at + d + 0.1);
        // the music dies like a tape stop
        this.tone(at - 0.02, "sawtooth", 330, 30, 0.55, 0.16, this.lowpassBus(o, 1200));
        this.tone(at, "sine", 60, 40, 0.3, 0.25, o);
        break;
      }
    }
    // voice ducks the bed
    if (e.k === "voice" && e.line) {
      const g = this.musicBus.gain;
      g.setTargetAtTime(this.musicOn ? 0.22 : 0, at, 0.04);
      g.setTargetAtTime(this.musicOn ? 0.5 : 0, at + e.line.dur + 0.1, 0.12);
    }
  }

  private shapeBus(dst: AudioNode) {
    const g = this.ctx.createGain();
    g.connect(this.shaper);
    this.shaper.connect(dst);
    return g;
  }
  private lowpassBus(dst: AudioNode, f: number) {
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = f;
    lp.connect(dst);
    return lp;
  }

  // ------------------------------------------------------------ voices
  private voice(line: Line, who: string, at: number) {
    const def = BY_ID[who] ?? BY_ID.rakib;
    const toks = line.toks;
    if (!toks.length) return;
    const ctx = this.ctx;
    const shout = line.style === "shout";
    const calm = line.style === "calm";
    const thought = line.style === "thought";
    const f0 = def.voice.f0 * (shout ? 1.28 : calm ? 0.94 : 1) * (thought ? 1.05 : 1);
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const vg = ctx.createGain();
    vg.gain.value = f0 * 0.012;
    vib.connect(vg).connect(osc.frequency);
    const f1 = ctx.createBiquadFilter();
    const f2 = ctx.createBiquadFilter();
    f1.type = f2.type = "bandpass";
    f1.Q.value = 5;
    f2.Q.value = 7;
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 1;
    g2.gain.value = 0.6;
    const out = ctx.createGain();
    out.gain.value = 0;
    osc.connect(f1).connect(g1).connect(out);
    osc.connect(f2).connect(g2).connect(out);
    // breath / consonant noise
    const ns = ctx.createBufferSource();
    ns.buffer = this.noise;
    ns.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = "bandpass";
    nf.frequency.value = 2600;
    const ng = ctx.createGain();
    ng.gain.value = shout ? 0.2 : 0.09;
    ns.connect(nf).connect(ng).connect(out);
    let dst: AudioNode = this.voiceBus;
    if (thought) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2600;
      const dl = ctx.createDelay(0.3);
      dl.delayTime.value = 0.11;
      const fb = ctx.createGain();
      fb.gain.value = 0.4;
      dl.connect(fb).connect(dl);
      out.connect(lp);
      lp.connect(this.voiceBus);
      lp.connect(dl);
      dl.connect(this.voiceBus);
      dst = lp;
    }
    if (!thought) out.connect(dst);
    const peak = (shout ? 0.5 : calm ? 0.26 : 0.36) * (thought ? 0.8 : 1);
    const fsc = def.voice.fs;
    const end = at + line.dur;
    const q = /[?]/.test(line.text);
    osc.frequency.setValueAtTime(f0, at);
    for (const t of toks) {
      const a = at + t.t0;
      const b = at + t.t1;
      const sh = VIS[t.v];
      const u = t.t0 / line.dur;
      // intonation: slight declination, stress per word, question rise
      const pitch = f0 * (1 - 0.1 * u + 0.05 * Math.sin(t.word * 1.7) + (q && u > 0.75 ? (u - 0.75) * 1.4 : 0) + (shout ? 0.04 * Math.sin(t.word * 3) : 0));
      osc.frequency.setTargetAtTime(pitch, a, 0.03);
      f1.frequency.setTargetAtTime(sh.fmt[0] * fsc, a, 0.025);
      f2.frequency.setTargetAtTime(sh.fmt[1] * fsc, a, 0.025);
      const lvl = t.v === "rest" ? 0 : t.v === "M" ? 0.15 : t.vowel ? 1 : 0.4;
      out.gain.setTargetAtTime(lvl * peak, a, 0.014);
      ng.gain.setTargetAtTime(t.vowel ? (shout ? 0.15 : 0.05) : t.v === "S" ? 0.5 : 0.1, a, 0.01);
      void b;
    }
    out.gain.setTargetAtTime(0, end, 0.03);
    osc.start(at);
    vib.start(at);
    ns.start(at);
    for (const n of [osc, vib, ns]) n.stop(end + 0.3);
    // optional real Bangla voice (browser TTS)
    if (this.voiceMode === "tts" && typeof speechSynthesis !== "undefined") {
      const delay = Math.max(0, (at - this.ctx.currentTime) * 1000);
      const id = setTimeout(() => {
        if (!this.running) return;
        const u = new SpeechSynthesisUtterance(line.spoken.replace(/[…]/g, "..."));
        const vs = speechSynthesis.getVoices();
        const bn = vs.find((x) => x.lang.toLowerCase().startsWith("bn")) ?? vs.find((x) => x.lang.toLowerCase().startsWith("hi"));
        if (bn) u.voice = bn;
        u.lang = bn?.lang ?? "bn-BD";
        u.pitch = clampN(def.voice.tts * (shout ? 1.15 : 1), 0.1, 2);
        u.rate = clampN(def.voice.rate * (shout ? 1.15 : calm ? 0.95 : 1.05) * (line.dur < 1.4 ? 1.1 : 1), 0.6, 2);
        u.volume = thought ? 0.6 : 1;
        speechSynthesis.speak(u);
        setTimeout(() => {
          if (speechSynthesis.speaking) speechSynthesis.cancel();
        }, line.dur * 1000 + 700);
      }, delay);
      this.ttsTimers.push(id);
    }
  }
}
const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function hasBanglaVoice(): boolean {
  if (typeof speechSynthesis === "undefined") return false;
  return speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith("bn"));
}
