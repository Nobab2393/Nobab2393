import { CUES, Cue, DURATION, SfxEvent, TWIST } from "./episode";
import { rebuild, toVideo, total } from "./timeline";
import { buildVisemes } from "./motion";

const NOTE = (n: string) => {
  const m: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const k = n.length === 3 ? 1 : 0;
  const base = m[n[0]] + (n[1] === "#" ? 1 : 0);
  const oct = parseInt(n[n.length - 1]);
  void k;
  return 440 * Math.pow(2, (base + (oct - 4) * 12 - 9) / 12);
};

export function trimSilence(d: Float32Array, sr: number): Float32Array {
  const thr = 0.018;
  let a = 0,
    b = d.length - 1;
  while (a < d.length && Math.abs(d[a]) < thr) a++;
  while (b > a && Math.abs(d[b]) < thr) b--;
  a = Math.max(0, a - Math.floor(sr * 0.03));
  b = Math.min(d.length - 1, b + Math.floor(sr * 0.07));
  return d.subarray(a, b + 1);
}

/** pitch-preserving time-scale (output length = input * s) */
export function wsola(x: Float32Array, s: number, sr: number): Float32Array {
  const N = Math.round((sr * 0.034) / 2) * 2;
  const Hs = N / 2;
  const Ha = Hs / s;
  const outLen = Math.ceil(x.length * s) + N;
  const out = new Float32Array(outLen);
  const norm = new Float32Array(outLen);
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const D = Math.round(sr * 0.009);
  let prev = 0;
  let last = 0;
  for (let k = 0; ; k++) {
    const op = k * Hs;
    if (op + N > outLen) break;
    let best = Math.round(k * Ha);
    if (best + N + D >= x.length) break;
    if (k > 0) {
      const ref = prev + Hs;
      let bc = -1e30,
        bp = best;
      for (let d = -D; d <= D; d += 2) {
        const c = best + d;
        if (c < 0 || c + N > x.length || ref + N > x.length) continue;
        let sum = 0;
        for (let i = 0; i < N; i += 4) sum += x[c + i] * x[ref + i];
        if (sum > bc) {
          bc = sum;
          bp = c;
        }
      }
      best = bp;
    }
    for (let i = 0; i < N; i++) {
      out[op + i] += x[best + i] * win[i];
      norm[op + i] += win[i];
    }
    prev = best;
    last = op + N;
  }
  for (let i = 0; i < last; i++) if (norm[i] > 0.08) out[i] /= norm[i];
  return out.subarray(0, last);
}

export const STYLE: Record<string, { p: number; r: number }> = {
  soft: { p: 0.98, r: 1.16 },
  sad: { p: 0.96, r: 1.16 },
  gravel: { p: 0.86, r: 1.22 },
  punch: { p: 0.9, r: 1.26 },
};

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  musicBus!: GainNode;
  sfxBus!: GainNode;
  voiceBus!: GainNode;
  reverb!: ConvolverNode;
  revSend!: GainNode;
  analyser!: AnalyserNode;
  dest!: MediaStreamAudioDestinationNode;
  buffers = new Map<string, AudioBuffer>();
  proc = new Map<string, AudioBuffer>();
  failed = new Set<string>();
  durs: Record<string, number> = {};
  rates: Record<string, number> = {};
  noiseBuf!: AudioBuffer;
  nodes: AudioScheduledSourceNode[] = [];
  bus: GainNode[] = [];
  private data = new Uint8Array(512);
  loaded = 0;

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp);
    comp.connect(ctx.destination);
    this.dest = ctx.createMediaStreamDestination();
    comp.connect(this.dest);
    this.musicBus = ctx.createGain();
    this.sfxBus = ctx.createGain();
    this.voiceBus = ctx.createGain();
    this.musicBus.gain.value = 0.5;
    this.sfxBus.gain.value = 0.8;
    this.voiceBus.gain.value = 1.15;
    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.voiceBus.connect(this.master);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.voiceBus.connect(this.analyser);
    // reverb
    const len = ctx.sampleRate * 2.4;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = ir;
    this.revSend = ctx.createGain();
    this.revSend.gain.value = 0.5;
    this.revSend.connect(this.reverb);
    const rg = ctx.createGain();
    rg.gain.value = 0.55;
    this.reverb.connect(rg);
    rg.connect(this.master);
    // noise
    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return ctx;
  }

  async loadVoices(onProgress?: (n: number, total: number) => void) {
    const ctx = this.ensure();
    const list = CUES.filter((c) => c.text);
    let n = 0;
    await Promise.all(
      list.map(async (c) => {
        try {
          const r = await fetch(`/api/tts?text=${encodeURIComponent(c.text)}`);
          if (!r.ok) throw new Error("tts " + r.status);
          const ab = await r.arrayBuffer();
          const buf = await ctx.decodeAudioData(ab);
          this.buffers.set(c.id, buf);
        } catch {
          this.failed.add(c.id);
        }
        n++;
        this.loaded = n;
        onProgress?.(n, list.length);
      }),
    );
    this.computeFit();
  }
  private computeFit() {
    const ctx = this.ctx!;
    for (const c of CUES) {
      const slot = c.end - c.start;
      const b = this.buffers.get(c.id);
      if (!b) {
        this.durs[c.id] = slot;
        this.rates[c.id] = 1;
        continue;
      }
      const st = STYLE[c.style] ?? STYLE.soft;
      const x = trimSilence(b.getChannelData(0), b.sampleRate);
      const stretched = wsola(x, st.p / st.r, b.sampleRate);
      const nb = ctx.createBuffer(1, stretched.length, b.sampleRate);
      nb.copyToChannel(new Float32Array(stretched), 0);
      this.proc.set(c.id, nb);
      this.rates[c.id] = st.p;
      this.durs[c.id] = nb.duration / st.p + 0.06;
    }
    rebuild(CUES, this.durs, DURATION);
  }

  level() {
    if (!this.ctx) return 1;
    this.analyser.getByteTimeDomainData(this.data);
    let s = 0;
    for (let i = 0; i < this.data.length; i++) {
      const v = (this.data[i] - 128) / 128;
      s += v * v;
    }
    return Math.sqrt(s / this.data.length);
  }

  stop() {
    for (const n of this.nodes) {
      try {
        n.stop();
      } catch {
        /* already stopped */
      }
    }
    this.nodes = [];
    for (const b of this.bus) {
      try {
        b.disconnect();
      } catch {
        /* */
      }
    }
    this.bus = [];
  }

  /* ---------------- scheduling ---------------- */
  play(from: number, sfx: SfxEvent[]) {
    const ctx = this.ensure();
    if (ctx.state === "suspended") void ctx.resume();
    this.stop();
    const t0 = ctx.currentTime + 0.12 - from;
    const atV = (tv: number) => t0 + tv;
    for (const c of CUES) {
      if (c.beep && !this.proc.get(c.id)) continue;   // a censored word with a take still speaks
      const S = toVideo(c.start);
      if (S + (this.durs[c.id] ?? 1) < from) continue;
      this.voice(c, atV(S), Math.max(0, from - S));
    }
    this.music(from, atV);
    for (const e of sfx) {
      const tv = toVideo(e.t);
      if (tv < from - 0.01) continue;
      this.sfxOne(e, atV(tv));
    }
    this.rain(atV(0));
  }

  private src(buf: AudioBuffer, loop = false) {
    const s = this.ctx!.createBufferSource();
    s.buffer = buf;
    s.loop = loop;
    this.nodes.push(s);
    return s;
  }
  private osc(type: OscillatorType, f: number) {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.value = f;
    this.nodes.push(o);
    return o;
  }
  private g(v = 1) {
    const g = this.ctx!.createGain();
    g.gain.value = v;
    this.bus.push(g);
    return g;
  }
  private filt(type: BiquadFilterType, f: number, q = 1, gain = 0) {
    const b = this.ctx!.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.gain.value = gain;
    this.bus.push(b);
    return b;
  }
  private noiseBurst(when: number, dur: number, type: BiquadFilterType, f: number, q: number, vol: number, bus: AudioNode, f2?: number) {
    const ctx = this.ctx!;
    const s = this.src(this.noiseBuf);
    const fl = this.filt(type, f, q);
    if (f2) {
      fl.frequency.setValueAtTime(f, when);
      fl.frequency.exponentialRampToValueAtTime(f2, when + dur);
    }
    const g = this.g(0);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(fl);
    fl.connect(g);
    g.connect(bus);
    s.start(when, Math.random() * 1.5);
    s.stop(when + dur + 0.05);
    void ctx;
  }
  private tone(when: number, f0: number, f1: number, dur: number, vol: number, bus: AudioNode, type: OscillatorType = "sine", attack = 0.004) {
    const o = this.osc(type, f0);
    o.frequency.setValueAtTime(f0, when);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), when + dur);
    const g = this.g(0);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g);
    g.connect(bus);
    o.start(when);
    o.stop(when + dur + 0.05);
  }

  private voice(c: Cue, when: number, offset: number) {
    const ctx = this.ctx!;
    const buf = this.proc.get(c.id);
    const chain = this.g(1);
    const gravel = c.style === "gravel" || c.style === "punch";
    let head: AudioNode = chain;
    if (gravel) {
      const ws = ctx.createWaveShaper();
      const k = 6;
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) {
        const x = (i / 1023) * 2 - 1;
        curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
      }
      ws.curve = curve;
      const ls = this.filt("lowshelf", 220, 1, 7);
      const pk = this.filt("peaking", 2600, 1, 4);
      chain.connect(ws);
      ws.connect(ls);
      ls.connect(pk);
      head = pk;
      this.bus.push(chain);
    }
    const out = this.g(gravel ? 1.0 : 0.9);
    head.connect(out);
    out.connect(this.voiceBus);
    const rs = this.g(c.style === "soft" || c.style === "sad" ? 0.35 : 0.12);
    out.connect(rs);
    rs.connect(this.revSend);
    if (buf) {
      const s = this.src(buf);
      s.playbackRate.value = this.rates[c.id] ?? 1;
      const hp = this.filt("highpass", 90, 0.7);
      s.connect(hp);
      hp.connect(chain);
      s.start(when, offset * (this.rates[c.id] ?? 1));
    } else {
      this.babble(c, when, chain, gravel);
    }
  }

  private babble(c: Cue, when: number, out: AudioNode, gravel: boolean) {
    const ctx = this.ctx!;
    const tr = buildVisemes(c.lip, 0, c.end - c.start);
    const o = this.osc("sawtooth", gravel ? 95 : 150);
    const f1 = this.filt("bandpass", 600, 4);
    const f2 = this.filt("bandpass", 1500, 4);
    const g = this.g(0);
    const F: Record<string, [number, number, number]> = {
      AA: [800, 1300, 1], AO: [650, 1000, 0.8], O: [500, 900, 0.8], OO: [330, 800, 0.7], EE: [300, 2300, 0.8], E: [500, 1800, 0.9],
      MBP: [300, 1000, 0], SS: [400, 4000, 0.3], TT: [500, 1700, 0.4], KK: [500, 1500, 0.4], RR: [450, 1400, 0.5], rest: [400, 1200, 0],
    };
    o.frequency.setValueAtTime(gravel ? 95 : 150, when);
    for (const e of tr.ev) {
      const [a, b, v] = F[e.v] ?? F.rest;
      f1.frequency.setTargetAtTime(a, when + e.t0, 0.02);
      f2.frequency.setTargetAtTime(b, when + e.t0, 0.02);
      g.gain.setTargetAtTime(0.25 * v, when + e.t0, 0.02);
      o.frequency.setTargetAtTime((gravel ? 95 : 150) * (1 + 0.15 * Math.sin(e.t0 * 7)), when + e.t0, 0.03);
    }
    g.gain.setTargetAtTime(0, when + tr.dur, 0.03);
    o.connect(f1);
    o.connect(f2);
    f1.connect(g);
    f2.connect(g);
    g.connect(out);
    o.start(when);
    o.stop(when + tr.dur + 0.3);
    void ctx;
  }

  private rain(when: number) {
    const ctx = this.ctx!;
    const s = this.src(this.noiseBuf, true);
    const f = this.filt("bandpass", 3800, 0.5);
    const hp = this.filt("highpass", 1200, 0.7);
    const g = this.g(0);
    const tw = toVideo(TWIST);
    g.gain.setValueAtTime(0.05, when);
    g.gain.setValueAtTime(0.05, when + tw - 0.01);
    g.gain.linearRampToValueAtTime(0.0, when + tw + 0.02);
    g.gain.linearRampToValueAtTime(0.0, when + tw + 1.0);
    g.gain.linearRampToValueAtTime(0.022, when + tw + 2.5);
    s.connect(f);
    f.connect(hp);
    hp.connect(g);
    g.connect(this.sfxBus);
    s.start(when);
    s.stop(when + total() + 5);
    void ctx;
  }

  /* ---------------- music ---------------- */
  private piano(when: number, f: number, vol: number) {
    const bus = this.musicSad;
    const o1 = this.osc("sine", f);
    const o2 = this.osc("triangle", f * 2);
    const g = this.g(0);
    const g2 = this.g(0.25);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 3.2);
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(bus);
    const rs = this.g(0.5);
    g.connect(rs);
    rs.connect(this.revSend);
    o1.start(when);
    o2.start(when);
    o1.stop(when + 3.3);
    o2.stop(when + 3.3);
  }
  private musicSad!: GainNode;

  private music(from: number, at: (t: number) => number) {
    const twV = toVideo(TWIST);
    const ctx = this.ctx!;
    // sad piano bus cut at twist
    this.musicSad = this.g(1);
    this.musicSad.connect(this.musicBus);
    const cutT = at(twV);
    this.musicSad.gain.setValueAtTime(1, cutT - 0.001);
    this.musicSad.gain.linearRampToValueAtTime(0, cutT + 0.03);
    const chords = [
      ["A3", "C4", "E4", "A4"],
      ["F3", "A3", "C4", "F4"],
      ["C4", "E4", "G4", "C5"],
      ["G3", "B3", "D4", "G4"],
    ];
    const mel = ["E5", "C5", "D5", "A4", "C5", "B4", "G4", "A4"];
    for (let bar = 0; bar < 9; bar++) {
      const ch = chords[bar % 4];
      for (let i = 0; i < 8; i++) {
        const t = bar * 4 + i * 0.5;
        if (t >= twV || t < from - 0.2) continue;
        const idx = [0, 1, 2, 3, 2, 1, 2, 1][i];
        this.piano(at(t), NOTE(ch[idx]), 0.1 + (i === 0 ? 0.05 : 0));
      }
      const t = bar * 4 + 1.5;
      if (t < twV && t >= from - 0.2) this.piano(at(t), NOTE(mel[(bar * 2) % 8]), 0.12);
      if (t + 2 < twV && t + 2 >= from - 0.2) this.piano(at(t + 2), NOTE(mel[(bar * 2 + 1) % 8]), 0.1);
    }
    // phonk from 21.95
    const bpm = 140,
      stp = 60 / bpm / 4;
    const t0 = toVideo(21.95);
    const bus = this.musicBus;
    const kick = [0, 3, 8, 11];
    const bass: [number, number, number][] = [[0, 55, 0.55], [6, 55, 0.3], [10, 65.41, 0.4], [14, 49, 0.3]];
    const cow = [0, 3, 6, 10, 12, 15];
    const nSteps = Math.floor((total() + 0.6 - t0) / stp);
    const pad = this.g(0.045);
    pad.connect(bus);
    const padF = this.filt("lowpass", 700, 1);
    padF.connect(pad);
    for (let i = 0; i < nSteps; i++) {
      const t = t0 + i * stp;
      if (t < from - 0.1) continue;
      const w = at(t);
      const s = i % 16;
      if (kick.includes(s)) this.tone(w, 160, 42, 0.22, 0.95, bus);
      const b = bass.find((x) => x[0] === s);
      if (b) {
        const bar = Math.floor(i / 16) % 4;
        const f = b[1] * (bar === 2 ? 0.89 : bar === 3 ? 1.12 : 1);
        const ws = ctx.createWaveShaper();
        const curve = new Float32Array(512);
        for (let k = 0; k < 512; k++) curve[k] = Math.tanh(((k / 511) * 2 - 1) * 3);
        ws.curve = curve;
        const o = this.osc("sine", f);
        const g = this.g(0);
        g.gain.setValueAtTime(0.0001, w);
        g.gain.linearRampToValueAtTime(0.55, w + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, w + b[2] + 0.25);
        o.connect(ws);
        ws.connect(g);
        g.connect(bus);
        o.start(w);
        o.stop(w + b[2] + 0.3);
      }
      if (s === 4 || s === 12) {
        this.noiseBurst(w, 0.16, "bandpass", 1900, 0.8, 0.55, bus);
        this.tone(w, 220, 150, 0.1, 0.3, bus, "triangle");
      }
      const hv = s % 2 === 0 ? 0.16 : 0.09;
      this.noiseBurst(w, 0.035, "highpass", 8000, 0.7, hv + (s === 14 || s === 15 ? 0.05 : 0), bus);
      if (cow.includes(s)) {
        const base = [587, 587, 523, 587, 698, 523][cow.indexOf(s)];
        for (const m of [1, 1.4]) this.tone(w, base * m, base * m, 0.16, 0.12, bus, "square", 0.002);
      }
      if (s === 0) {
        for (const f of [220, 261.6, 329.6]) {
          const o = this.osc("sawtooth", f * (Math.floor(i / 16) % 4 === 2 ? 0.89 : 1));
          o.connect(padF);
          o.start(w);
          o.stop(w + stp * 16 + 0.05);
        }
      }
    }
  }

  /* ---------------- sfx ---------------- */
  private sfxOne(e: SfxEvent, w: number) {
    const bus = this.sfxBus;
    const v = e.v ?? 1;
    const ctx = this.ctx!;
    switch (e.n) {
      case "creak": {
        const o = this.osc("sawtooth", 200);
        const f = this.filt("bandpass", 700, 9);
        const g = this.g(0);
        const d = e.d ?? 1;
        for (let i = 0; i < 8; i++) o.frequency.linearRampToValueAtTime(150 + ((i * 53) % 90) + 60 * Math.sin(i), w + (i / 8) * d);
        g.gain.setValueAtTime(0.0001, w);
        g.gain.linearRampToValueAtTime(0.1 * v, w + 0.15);
        g.gain.linearRampToValueAtTime(0.0001, w + d);
        o.connect(f);
        f.connect(g);
        g.connect(bus);
        o.start(w);
        o.stop(w + d + 0.1);
        break;
      }
      case "thud":
      case "step":
      case "stepRun": {
        const run = e.n === "stepRun";
        this.tone(w, run ? 120 : 95, 45, 0.09, 0.55 * v, bus);
        this.noiseBurst(w, 0.05, "bandpass", run ? 700 : 450, 1, 0.25 * v, bus);
        break;
      }
      case "click":
        this.noiseBurst(w, 0.02, "bandpass", 3200, 2, 0.5 * v, bus);
        this.tone(w, 220, 90, 0.08, 0.4 * v, bus);
        break;
      case "thunder":
        this.noiseBurst(w, e.d ?? 2.5, "lowpass", 220, 0.7, 1.4 * v, bus, 60);
        break;
      case "breath":
        this.noiseBurst(w, e.d ?? 0.8, "bandpass", 1400, 0.6, 0.22 * v, bus, 900);
        break;
      case "sniff":
        this.noiseBurst(w, 0.12, "highpass", 2500, 0.8, 0.35 * v, bus);
        this.noiseBurst(w + 0.14, 0.1, "highpass", 2800, 0.8, 0.28 * v, bus);
        break;
      case "scratch": {
        this.tone(w, 900, 70, 0.4, 0.5 * v, bus, "sawtooth");
        this.noiseBurst(w, 0.45, "bandpass", 3000, 2, 0.7 * v, bus, 300);
        this.tone(w + 0.05, 1400, 200, 0.3, 0.25 * v, bus, "square");
        break;
      }
      case "meow": {
        const o = this.osc("sawtooth", 700);
        const f = this.filt("bandpass", 1600, 3);
        const g = this.g(0);
        o.frequency.setValueAtTime(600, w);
        o.frequency.linearRampToValueAtTime(1250, w + 0.12);
        o.frequency.linearRampToValueAtTime(520, w + 0.55);
        g.gain.setValueAtTime(0.0001, w);
        g.gain.linearRampToValueAtTime(0.14 * v, w + 0.05);
        g.gain.linearRampToValueAtTime(0.0001, w + 0.55);
        o.connect(f);
        f.connect(g);
        g.connect(bus);
        o.start(w);
        o.stop(w + 0.6);
        break;
      }
      case "pop":
        this.noiseBurst(w, 0.03, "bandpass", 1600 + Math.random() * 2200, 2.5, 0.4 * v, bus);
        break;
      case "whoosh":
        this.noiseBurst(w, 0.4, "bandpass", 300, 1.2, 0.5 * v, bus, 3200);
        break;
      case "ding":
        this.tone(w, 1760, 1760, 0.9, 0.3 * v, bus, "sine", 0.002);
        this.tone(w, 2637, 2637, 0.6, 0.2 * v, bus, "sine", 0.002);
        break;
      case "shing":
        this.noiseBurst(w, 0.35, "highpass", 6000, 0.8, 0.4 * v, bus);
        break;
      case "paper":
        for (let i = 0; i < 4; i++) this.noiseBurst(w + i * 0.05, 0.05, "bandpass", 3000 + i * 400, 1.2, 0.25 * v, bus);
        break;
      case "scribble":
        this.noiseBurst(w, 0.06, "bandpass", 2400 + Math.random() * 900, 2, 0.16 * v, bus);
        break;
      case "crinkle":
        for (let i = 0; i < 6; i++) this.noiseBurst(w + i * 0.025, 0.03, "bandpass", 2500 + Math.random() * 3000, 2, 0.3 * v, bus);
        break;
      case "beep":
        this.tone(w, 1000, 1000, e.d ?? 0.55, 0.3 * v, bus, "sine", 0.004);
        break;
      case "slurp":
        this.noiseBurst(w, e.d ?? 0.5, "bandpass", 1500, 4, 0.35 * v, bus, 500);
        break;
      case "gulp":
        this.tone(w, 180, 80, 0.14, 0.5 * v, bus);
        break;
      case "clink":
        this.tone(w, 3200, 3200, 0.2, 0.2 * v, bus, "sine", 0.001);
        this.tone(w, 4300, 4300, 0.12, 0.12 * v, bus, "sine", 0.001);
        break;
      case "chime":
        [523.25, 659.25, 783.99].forEach((f, i) => this.tone(w + i * 0.18, f, f, 1.6, 0.18 * v, bus, "sine", 0.004));
        break;
      case "boom":
        this.tone(w, 120, 35, 0.5, 0.7 * v, bus);
        this.noiseBurst(w, 0.6, "lowpass", 400, 0.7, 0.6 * v, bus, 80);
        for (let i = 0; i < 12; i++) this.noiseBurst(w + 0.3 + i * 0.06 + Math.random() * 0.05, 0.03, "highpass", 5000, 1, 0.18 * v, bus);
        break;
      case "pop2":
        this.tone(w, 400, 1100, 0.09, 0.4 * v, bus, "sine", 0.002);
        this.tone(w + 0.08, 1500, 1500, 0.3, 0.14 * v, bus, "sine", 0.002);
        break;
      case "bang":
        this.noiseBurst(w, 0.25, "lowpass", 500, 0.8, 0.9 * v, bus, 120);
        this.tone(w, 90, 40, 0.3, 0.7 * v, bus);
        break;
      default:
        break;
    }
    void ctx;
  }
}
