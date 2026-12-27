// Procedural audio: curious light music bed + pop/click/whoosh/tick sound effects.
// Written against BaseAudioContext so it works live (AudioContext) and for the
// offline MP4 render (OfflineAudioContext). No copyrighted audio is used.
import { DURATION, SFX, Sfx, T } from "./script";
import { rnd } from "./util";

export interface AudioOpts {
  from: number; // video time the schedule starts at
  when: number; // audio-context time corresponding to `from`
  music: boolean;
  sfx: boolean;
  voice?: AudioBuffer | null;
}

let noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ctx: BaseAudioContext) {
  let b = noiseCache.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseCache.set(ctx, b);
  }
  return b;
}

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function env(g: GainNode, t0: number, a: number, peak: number, d: number) {
  g.gain.cancelScheduledValues(t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
}

function tone(ctx: BaseAudioContext, out: AudioNode, t0: number, f0: number, f1: number, type: OscillatorType, a: number, d: number, peak: number) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + a + d);
  env(g, t0, a, peak, d);
  o.connect(g).connect(out);
  o.start(t0);
  o.stop(t0 + a + d + 0.05);
}

function burst(ctx: BaseAudioContext, out: AudioNode, t0: number, type: BiquadFilterType, f0: number, f1: number, q: number, a: number, d: number, peak: number) {
  const s = ctx.createBufferSource();
  s.buffer = noise(ctx);
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + a + d);
  const g = ctx.createGain();
  env(g, t0, a, peak, d);
  s.connect(f).connect(g).connect(out);
  s.start(t0, Math.random());
  s.stop(t0 + a + d + 0.05);
}

function playSfx(ctx: BaseAudioContext, out: AudioNode, type: Sfx, t: number) {
  switch (type) {
    case "pop":
      tone(ctx, out, t, 720, 180, "sine", 0.004, 0.12, 0.5);
      break;
    case "click":
      burst(ctx, out, t, "highpass", 2500, 4000, 1, 0.002, 0.05, 0.55);
      tone(ctx, out, t, 1900, 1500, "square", 0.002, 0.04, 0.12);
      tone(ctx, out, t + 0.05, 140, 90, "sine", 0.004, 0.1, 0.35);
      break;
    case "whoosh":
      burst(ctx, out, t, "bandpass", 300, 2600, 0.9, 0.22, 0.34, 0.32);
      break;
    case "tick":
      tone(ctx, out, t, 1500, 1200, "triangle", 0.002, 0.045, 0.28);
      break;
    case "bulb":
      tone(ctx, out, t, 988, 988, "sine", 0.004, 0.35, 0.3);
      tone(ctx, out, t + 0.09, 1480, 1480, "sine", 0.004, 0.5, 0.26);
      tone(ctx, out, t + 0.18, 1976, 1976, "sine", 0.004, 0.6, 0.18);
      break;
    case "fail":
      tone(ctx, out, t, 420, 140, "sawtooth", 0.01, 0.5, 0.16);
      tone(ctx, out, t + 0.25, 330, 100, "sawtooth", 0.01, 0.6, 0.14);
      break;
    case "ding":
      tone(ctx, out, t, 1175, 1175, "sine", 0.003, 0.35, 0.24);
      tone(ctx, out, t, 1760, 1760, "sine", 0.003, 0.25, 0.14);
      break;
    case "swell": {
      burst(ctx, out, t - 0.8, "bandpass", 400, 6000, 0.7, 0.8, 0.3, 0.3);
      burst(ctx, out, t, "highpass", 3000, 7000, 0.8, 0.005, 1.4, 0.3);
      [60, 64, 67, 72, 76].forEach((m, i) => tone(ctx, out, t + i * 0.05, mtof(m), mtof(m), "triangle", 0.03, 1.8, 0.16));
      break;
    }
    case "sizzle":
      burst(ctx, out, t, "highpass", 5000, 5200, 0.8, 0.05, 0.9, 0.22);
      break;
    case "cloth":
      burst(ctx, out, t, "lowpass", 1800, 300, 0.7, 0.03, 0.4, 0.5);
      break;
    case "boing":
      tone(ctx, out, t, 220, 520, "sine", 0.01, 0.35, 0.3);
      tone(ctx, out, t + 0.1, 520, 260, "sine", 0.01, 0.35, 0.2);
      break;
    case "thud":
      tone(ctx, out, t, 110, 40, "sine", 0.004, 0.22, 0.6);
      break;
    case "sparkle":
      [1318, 1568, 1976, 2637].forEach((f, i) => tone(ctx, out, t + i * 0.06, f, f, "sine", 0.003, 0.3, 0.16));
      break;
    case "buzz":
      tone(ctx, out, t, 110, 100, "sawtooth", 0.02, 0.5, 0.12);
      tone(ctx, out, t, 113, 104, "square", 0.02, 0.5, 0.06);
      break;
    case "hiss":
      burst(ctx, out, t, "highpass", 3500, 6000, 0.8, 0.05, 0.8, 0.3);
      break;
    case "off":
      tone(ctx, out, t, 320, 70, "sine", 0.005, 0.4, 0.3);
      burst(ctx, out, t, "highpass", 2000, 2000, 1, 0.002, 0.04, 0.3);
      break;
    case "on":
      tone(ctx, out, t, 80, 320, "sine", 0.01, 0.4, 0.3);
      burst(ctx, out, t, "highpass", 2000, 2000, 1, 0.002, 0.04, 0.3);
      break;
    case "stamp":
      tone(ctx, out, t, 130, 50, "sine", 0.003, 0.2, 0.65);
      burst(ctx, out, t, "bandpass", 900, 500, 1, 0.002, 0.08, 0.3);
      break;
  }
}

const CHORDS = [
  [60, 64, 67, 72], // C
  [57, 60, 64, 69], // Am
  [53, 57, 60, 65], // F
  [55, 59, 62, 67], // G
];
const PATTERN = [0, 2, 1, 3, 2, 1, 3, 2];

function playMusic(ctx: BaseAudioContext, out: AudioNode, from: number, when: number) {
  const bpm = 112;
  const step = 60 / bpm / 2; // eighth notes
  const total = Math.floor(DURATION / step);
  const bus = ctx.createGain();
  bus.connect(out);
  // music level automation (low under narration, swell at the reveal)
  const lvl: [number, number][] = [
    [0, 0.5], [1.4, 0.9], [10, 0.8], [T.clothDrop - 0.2, 0.7], [T.clothOff, 1.6], [T.clothOff + 3.5, 1.0], [T.cta, 0.85], [T.endCard, 1.3], [DURATION - 0.6, 1.0], [DURATION, 0.0],
  ];
  bus.gain.setValueAtTime(0.0001, when);
  for (const [t, v] of lvl) bus.gain.linearRampToValueAtTime(Math.max(0.0001, v * 0.1), when + Math.max(0, t - from));
  for (let i = 0; i < total; i++) {
    const t = i * step;
    if (t < from) continue;
    const at = when + (t - from);
    const bar = Math.floor(i / 8) % 4;
    const chord = CHORDS[bar];
    const idx = PATTERN[i % 8];
    if (rnd(i * 1.9) > 0.14) {
      const m = chord[idx] + (i % 16 > 11 ? 12 : 0);
      // marimba-ish pluck: sine + short triangle octave
      tone(ctx, bus, at, mtof(m), mtof(m), "sine", 0.004, 0.32, 0.5);
      tone(ctx, bus, at, mtof(m + 12), mtof(m + 12), "triangle", 0.002, 0.1, 0.12);
    }
    if (i % 4 === 0) tone(ctx, bus, at, mtof(chord[0] - 24), mtof(chord[0] - 24), "triangle", 0.01, 0.38, 0.8);
    if (i % 8 === 4) tone(ctx, bus, at, mtof(chord[0] - 24 + 7), mtof(chord[0] - 24 + 7), "triangle", 0.01, 0.28, 0.5);
    if (t > 10 && i % 2 === 1) burst(ctx, bus, at, "highpass", 7000, 7000, 0.7, 0.002, 0.05, 0.1);
    if (t > T.clothOff - 0.2 && i % 8 === 0) {
      [chord[0], chord[1], chord[2]].forEach((m) => tone(ctx, bus, at, mtof(m - 12), mtof(m - 12), "sine", 0.05, 1.4, 0.35));
    }
  }
}

/** Schedule music + sfx + optional recorded voice-over. Returns the master gain. */
export function scheduleAudio(ctx: BaseAudioContext, dest: AudioNode, o: AudioOpts) {
  const master = ctx.createGain();
  master.gain.value = 1;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master.connect(comp).connect(dest);
  if (o.music) playMusic(ctx, master, o.from, o.when);
  if (o.sfx) {
    const sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.55;
    sfxBus.connect(master);
    for (const e of SFX) {
      if (e.t < o.from) continue;
      playSfx(ctx, sfxBus, e.type, o.when + (e.t - o.from));
    }
  }
  if (o.voice) {
    const s = ctx.createBufferSource();
    s.buffer = o.voice;
    const g = ctx.createGain();
    g.gain.value = 1.4;
    s.connect(g).connect(master);
    if (o.from < o.voice.duration) s.start(o.when, o.from);
  }
  return master;
}
