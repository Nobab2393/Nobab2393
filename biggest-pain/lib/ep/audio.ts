/* Procedural audio: SFX, sad violin / flute score, rain bed and a cartoon "mumble" voice synced to visemes */
import type { Seg } from './lipsync';

type Ctx = AudioContext;

export type SfxName =
  | 'thunder' | 'zip' | 'clack' | 'doorBang' | 'foot' | 'heart' | 'wail' | 'tick' | 'lizard'
  | 'sigh' | 'gulp' | 'groan' | 'belt' | 'whoosh' | 'meow' | 'drip' | 'gasp' | 'tickSlow';

export type SfxEvent = { t: number; name: SfxName; vol?: number };
export type MusicNote = { t: number; dur: number; midi: number; kind: 'violin' | 'flute' | 'bass'; vol?: number };
export type Curve = [number, number][];

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioEngine {
  ctx: Ctx;
  master: GainNode;
  music: GainNode;
  sfxBus: GainNode;
  rain: GainNode;
  voice: GainNode;
  dest: MediaStreamAudioDestinationNode;
  noise: AudioBuffer;
  nodes: AudioScheduledSourceNode[] = [];

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    this.dest = c.createMediaStreamDestination();
    this.master.connect(c.destination); this.master.connect(this.dest);
    this.music = c.createGain(); this.music.gain.value = 0.5; this.music.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.master);
    this.rain = c.createGain(); this.rain.gain.value = 0; this.rain.connect(this.master);
    this.voice = c.createGain(); this.voice.gain.value = 1; this.voice.connect(this.master);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  stopAll() {
    for (const n of this.nodes) { try { n.stop(); } catch { /* already stopped */ } }
    this.nodes = [];
  }

  private src(buf: AudioBuffer | null, loop = false) {
    const s = this.ctx.createBufferSource();
    s.buffer = buf ?? this.noise; s.loop = loop;
    this.nodes.push(s);
    return s;
  }
  private osc(type: OscillatorType, f: number) {
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f;
    this.nodes.push(o);
    return o;
  }
  private gain(v: number, out: AudioNode | AudioParam) {
    const g = this.ctx.createGain(); g.gain.value = v; g.connect(out as AudioNode); return g;
  }
  private filt(type: BiquadFilterType, f: number, q: number, out: AudioNode) {
    const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(out); return b;
  }

  /** Schedule an automation curve on a gain param relative to t0 */
  curve(param: AudioParam, t0: number, pts: Curve) {
    param.cancelScheduledValues(0);
    pts.forEach(([t, v], i) => {
      if (i === 0) param.setValueAtTime(v, t0 + t);
      else param.linearRampToValueAtTime(v, t0 + t);
    });
  }

  sfx(name: SfxName, when: number, vol = 1) {
    const c = this.ctx, out = this.sfxBus;
    const burst = (dur: number, ftype: BiquadFilterType, f: number, q: number, peak: number, at = 0, att = 0.004) => {
      const g = this.gain(0, out);
      const flt = this.filt(ftype, f, q, g);
      const s = this.src(null); s.connect(flt);
      g.gain.setValueAtTime(0, when + at);
      g.gain.linearRampToValueAtTime(peak * vol, when + at + att);
      g.gain.exponentialRampToValueAtTime(0.0001, when + at + dur);
      s.start(when + at, Math.random()); s.stop(when + at + dur + 0.05);
      return flt;
    };
    const tone = (type: OscillatorType, f0: number, f1: number, dur: number, peak: number, at = 0, att = 0.005, lp = 0) => {
      const g = this.gain(0, out);
      let tail: AudioNode = g;
      if (lp) tail = this.filt('lowpass', lp, 0.7, g);
      const o = this.osc(type, f0); o.connect(tail);
      o.frequency.setValueAtTime(f0, when + at);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + at + dur);
      g.gain.setValueAtTime(0, when + at);
      g.gain.linearRampToValueAtTime(peak * vol, when + at + att);
      g.gain.exponentialRampToValueAtTime(0.0001, when + at + dur);
      o.start(when + at); o.stop(when + at + dur + 0.05);
    };
    switch (name) {
      case 'thunder': {
        const f = burst(2.6, 'lowpass', 260, 0.7, 0.9, 0, 0.12);
        f.frequency.setValueAtTime(380, when); f.frequency.exponentialRampToValueAtTime(70, when + 2.6);
        tone('sine', 50, 30, 1.8, 0.7, 0.05, 0.1);
        break;
      }
      case 'zip': { // Zzzzzt: noise swept up through a band-pass, chopped like zipper teeth
        const g = this.gain(0, out);
        const teeth = this.gain(0.5, g);
        const lfo = this.osc('square', 62); const lg = this.gain(0.5, teeth.gain); lfo.connect(lg);
        const flt = this.filt('bandpass', 900, 3, teeth);
        const s = this.src(null, true); s.connect(flt);
        flt.frequency.setValueAtTime(900, when); flt.frequency.exponentialRampToValueAtTime(5200, when + 0.62);
        lfo.frequency.setValueAtTime(48, when); lfo.frequency.linearRampToValueAtTime(95, when + 0.62);
        g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(1.1 * vol, when + 0.03);
        g.gain.setValueAtTime(1.1 * vol, when + 0.6); g.gain.linearRampToValueAtTime(0, when + 0.66);
        s.start(when); s.stop(when + 0.7); lfo.start(when); lfo.stop(when + 0.7);
        break;
      }
      case 'clack':
        burst(0.07, 'highpass', 2400, 0.8, 1.2);
        tone('sine', 220, 90, 0.14, 0.9);
        tone('square', 1700, 900, 0.03, 0.25);
        break;
      case 'doorBang':
        burst(0.22, 'lowpass', 1100, 0.7, 1.1);
        tone('sine', 110, 45, 0.3, 0.9);
        burst(0.5, 'bandpass', 700, 2, 0.25, 0.1);
        break;
      case 'foot':
        burst(0.08, 'lowpass', 520, 0.8, 0.5);
        tone('sine', 85, 50, 0.09, 0.35);
        break;
      case 'heart':
        tone('sine', 62, 38, 0.2, 1.0, 0, 0.01);
        tone('sine', 58, 36, 0.2, 0.75, 0.2, 0.01);
        break;
      case 'wail': { // distant tragic crying
        const g = this.gain(0, out);
        const lp = this.filt('lowpass', 1100, 1, g);
        const f2 = this.filt('bandpass', 900, 3, lp);
        const o = this.osc('sawtooth', 520); o.connect(f2);
        const vib = this.osc('sine', 5.5); const vg = this.gain(14, o.frequency); vib.connect(vg);
        o.frequency.setValueAtTime(560, when); o.frequency.linearRampToValueAtTime(610, when + 0.5);
        o.frequency.exponentialRampToValueAtTime(300, when + 2.4);
        g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.18 * vol, when + 0.4);
        g.gain.linearRampToValueAtTime(0.14 * vol, when + 1.6); g.gain.linearRampToValueAtTime(0, when + 2.5);
        o.start(when); o.stop(when + 2.6); vib.start(when); vib.stop(when + 2.6);
        break;
      }
      case 'tick':
        burst(0.02, 'highpass', 3200, 1, 0.55);
        tone('sine', 1400, 900, 0.03, 0.2);
        break;
      case 'tickSlow':
        burst(0.03, 'highpass', 2200, 1, 0.7);
        tone('sine', 900, 500, 0.06, 0.3);
        break;
      case 'lizard':
        for (let i = 0; i < 4; i++) { tone('square', 2900, 2200, 0.035, 0.12, i * 0.13 + (i === 3 ? 0.05 : 0), 0.003, 5000); }
        break;
      case 'sigh': {
        const f = burst(1.1, 'bandpass', 900, 0.9, 0.35, 0, 0.35);
        f.frequency.setValueAtTime(1100, when); f.frequency.exponentialRampToValueAtTime(380, when + 1.1);
        break;
      }
      case 'gasp': {
        const f = burst(0.35, 'bandpass', 700, 1, 0.55, 0, 0.12);
        f.frequency.setValueAtTime(400, when); f.frequency.exponentialRampToValueAtTime(1500, when + 0.3);
        break;
      }
      case 'gulp':
        tone('sine', 260, 110, 0.14, 0.5, 0, 0.01);
        tone('sine', 200, 90, 0.1, 0.35, 0.16, 0.01);
        break;
      case 'groan': {
        const g = this.gain(0, out);
        const lp = this.filt('lowpass', 520, 1, g);
        const o = this.osc('sawtooth', 100); o.connect(lp);
        const vib = this.osc('sine', 7); const vg = this.gain(9, o.frequency); vib.connect(vg);
        o.frequency.setValueAtTime(105, when); o.frequency.linearRampToValueAtTime(72, when + 1.4);
        g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.5 * vol, when + 0.25);
        g.gain.linearRampToValueAtTime(0.35 * vol, when + 1.0); g.gain.linearRampToValueAtTime(0, when + 1.5);
        o.start(when); o.stop(when + 1.6); vib.start(when); vib.stop(when + 1.6);
        break;
      }
      case 'belt':
        tone('triangle', 2600, 2400, 0.14, 0.3, 0, 0.002);
        tone('triangle', 3300, 3100, 0.1, 0.22, 0.02, 0.002);
        burst(0.05, 'highpass', 3000, 1, 0.3);
        break;
      case 'whoosh': {
        const f = burst(0.5, 'bandpass', 300, 1.2, 0.9, 0, 0.18);
        f.frequency.setValueAtTime(300, when); f.frequency.exponentialRampToValueAtTime(4200, when + 0.45);
        tone('sine', 900, 120, 0.25, 0.4, 0.3);
        break;
      }
      case 'meow': {
        const g = this.gain(0, out);
        const bp = this.filt('bandpass', 1300, 2.5, g);
        const o = this.osc('sawtooth', 600); o.connect(bp);
        o.frequency.setValueAtTime(560, when); o.frequency.linearRampToValueAtTime(980, when + 0.2); o.frequency.linearRampToValueAtTime(520, when + 0.6);
        g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.2 * vol, when + 0.1); g.gain.linearRampToValueAtTime(0, when + 0.65);
        o.start(when); o.stop(when + 0.7);
        break;
      }
      case 'drip':
        tone('sine', 1500, 700, 0.07, 0.25);
        break;
    }
  }

  note(n: MusicNote, t0: number) {
    const c = this.ctx, when = t0 + n.t, f = mtof(n.midi), vol = (n.vol ?? 1);
    const g = this.gain(0, this.music);
    if (n.kind === 'violin' || n.kind === 'bass') {
      const lp = this.filt('lowpass', n.kind === 'bass' ? 420 : 2200, 0.6, g);
      for (const det of [-7, 7]) {
        const o = this.osc('sawtooth', f); o.detune.value = det; o.connect(lp);
        const vib = this.osc('sine', 5.2); const vg = this.gain(0, o.detune); vib.connect(vg);
        vg.gain.setValueAtTime(0, when); vg.gain.linearRampToValueAtTime(n.kind === 'bass' ? 0 : 14, when + 0.6);
        o.start(when); o.stop(when + n.dur + 0.8); vib.start(when); vib.stop(when + n.dur + 0.8);
      }
      const peak = (n.kind === 'bass' ? 0.2 : 0.11) * vol;
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + Math.min(0.5, n.dur * 0.4));
      g.gain.setValueAtTime(peak, when + n.dur); g.gain.linearRampToValueAtTime(0, when + n.dur + 0.7);
    } else {
      const o = this.osc('sine', f); const o2 = this.osc('triangle', f * 2);
      const g2 = this.gain(0.15, g); o2.connect(g2); o.connect(g);
      const vib = this.osc('sine', 5); const vg = this.gain(7, o.frequency); vib.connect(vg);
      const br = this.src(null, true); const bf = this.filt('bandpass', f * 3, 2, this.gain(0.05, g)); br.connect(bf);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.22 * vol, when + 0.12);
      g.gain.setValueAtTime(0.2 * vol, when + n.dur); g.gain.linearRampToValueAtTime(0, when + n.dur + 0.35);
      for (const s of [o, o2, vib]) { s.start(when); s.stop(when + n.dur + 0.5); }
      br.start(when); br.stop(when + n.dur + 0.5);
    }
    void c;
  }

  rainBed() {
    const s = this.src(null, true);
    const hp = this.filt('highpass', 1400, 0.7, this.rain);
    const lp = this.filt('lowpass', 7500, 0.7, hp);
    s.connect(lp); s.start();
    const s2 = this.src(null, true);
    const lp2 = this.filt('lowpass', 500, 0.7, this.rain); s2.connect(lp2); s2.start();
  }

  /** cartoon voice synced to visemes; whisper uses noise instead of a pitched source */
  mumble(segs: Seg[], t0: number, opts: { pitch: number; whisper?: boolean; vol?: number; trem?: number }) {
    const c = this.ctx;
    const g = this.gain(0, this.voice);
    const f1 = this.filt('bandpass', 600, 5, g);
    const f2 = this.filt('bandpass', 1200, 6, g);
    let srcNode: AudioScheduledSourceNode;
    const pre = this.gain(1, f1); pre.connect(f2);
    if (opts.whisper) { const s = this.src(null, true); s.connect(pre); srcNode = s; }
    else {
      const o = this.osc('sawtooth', opts.pitch); o.connect(pre); srcNode = o;
      const vib = this.osc('sine', 5.5 + (opts.trem ?? 0) * 3); const vg = this.gain(opts.pitch * 0.015 * (1 + (opts.trem ?? 0) * 3), o.frequency); vib.connect(vg); vib.start(t0 + segs[0].t0);
      vib.stop(t0 + segs[segs.length - 1].t1 + 0.2);
      segs.forEach((s, i) => {
        const when = t0 + s.t0;
        o.frequency.setTargetAtTime(opts.pitch * (1 + 0.12 * Math.sin(i * 0.7) - 0.0008 * i), when, 0.03);
      });
    }
    const vol = (opts.vol ?? 1) * (opts.whisper ? 0.9 : 0.55);
    const F: Record<string, [number, number]> = { AA: [800, 1250], OO: [420, 800], EE: [320, 2300], XX: [550, 1000] };
    for (const s of segs) {
      const when = t0 + s.t0;
      if (s.kind === 'v') {
        const [a, b] = F[s.vowel ?? 'XX'];
        f1.frequency.setTargetAtTime(a, when, 0.02); f2.frequency.setTargetAtTime(b, when, 0.02);
        g.gain.setTargetAtTime(vol, when, 0.015);
      } else if (s.kind === 'c') {
        g.gain.setTargetAtTime(vol * 0.35, when, 0.01);
      } else {
        g.gain.setTargetAtTime(0, when, 0.015);
      }
    }
    g.gain.setTargetAtTime(0, t0 + segs[segs.length - 1].t1, 0.02);
    srcNode.start(t0 + segs[0].t0 - 0.01); srcNode.stop(t0 + segs[segs.length - 1].t1 + 0.3);
  }
}
