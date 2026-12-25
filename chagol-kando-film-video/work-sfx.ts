// Deterministic offline rendering of the source WebAudio sound design.
// SFX, filtered ambience and the marimba bed are rendered from script.ts / film.ts.
import fs from "node:fs";
import { CUES } from "./src/engine/script";
import { SHOTS, ambAt } from "./src/engine/film";
import { TOTAL } from "./src/engine/script";

const SR = 48000;
const DURATION = Math.ceil(TOTAL * SR) / SR;
const N = Math.ceil(TOTAL * SR);
const sfx = new Float32Array(N);
const music = new Float32Array(N);
const amb = new Float32Array(N);
let seed = 0x51a7c3;
const rnd = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const noise = new Float32Array(SR * 2);
for (let i = 0; i < noise.length; i++) noise[i] = rnd() * 2 - 1;

function add(target: Float32Array, at: number, data: Float32Array, gain = 1) {
  const start = Math.round(at * SR);
  if (start >= N) return;
  const from = Math.max(0, -start);
  const to = Math.min(data.length, N - start);
  for (let i = from; i < to; i++) target[start + i] += data[i] * gain;
}

function wave(type: OscillatorType, phase: number) {
  if (type === "sine") return Math.sin(phase);
  if (type === "square") return Math.sin(phase) >= 0 ? 1 : -1;
  if (type === "sawtooth") return 2 * (phase / (Math.PI * 2) - Math.floor(phase / (Math.PI * 2) + 0.5));
  return (2 / Math.PI) * Math.asin(Math.sin(phase));
}

function tone(at: number, f: number, dur: number, type: OscillatorType = "sine", vol = 0.3, slide = 0, delay = 0, bus = sfx) {
  const t0 = at + delay;
  const len = Math.max(1, Math.ceil((dur + 0.06) * SR));
  const data = new Float32Array(len);
  let phase = 0;
  const endF = Math.max(20, f + slide);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    if (t > dur + 0.05) break;
    const k = Math.max(0, Math.min(1, t / Math.max(0.0001, dur)));
    const freq = slide ? f * Math.pow(endF / f, k) : f;
    phase += (2 * Math.PI * freq) / SR;
    let g: number;
    if (t < 0.012) g = 0.0001 * Math.pow(Math.max(0.0001, vol) / 0.0001, t / 0.012);
    else if (t <= dur) g = Math.max(0.0001, vol) * Math.pow(0.0001 / Math.max(0.0001, vol), (t - 0.012) / Math.max(0.0001, dur - 0.012));
    else g = 0;
    data[i] = wave(type, phase) * g;
  }
  add(bus, t0, data);
}

type FilterKind = "lowpass" | "highpass" | "bandpass";
function coeffs(type: FilterKind, freq: number, q: number) {
  const w0 = (2 * Math.PI * Math.max(10, Math.min(SR * 0.45, freq))) / SR;
  const c = Math.cos(w0);
  const s = Math.sin(w0);
  const alpha = s / (2 * Math.max(0.0001, q));
  let b0: number, b1: number, b2: number;
  if (type === "lowpass") [b0, b1, b2] = [(1 - c) / 2, 1 - c, (1 - c) / 2];
  else if (type === "highpass") [b0, b1, b2] = [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  else [b0, b1, b2] = [alpha, 0, -alpha];
  const a0 = 1 + alpha;
  const a1 = -2 * c;
  const a2 = 1 - alpha;
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0] as const;
}

function burst(at: number, dur: number, type: FilterKind, freq: number, vol = 0.3, delay = 0, q = 1, sweepTo = 0, bus = sfx) {
  const t0 = at + delay;
  const len = Math.max(1, Math.ceil((dur + 0.06) * SR));
  const data = new Float32Array(len);
  const noiseStart = Math.floor(rnd() * noise.length);
  let z1 = 0, z2 = 0;
  const attack = Math.min(0.02, dur / 3);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    if (t > dur + 0.05) break;
    const f = sweepTo ? freq * Math.pow(Math.max(20, sweepTo) / freq, Math.min(1, t / dur)) : freq;
    const [b0, b1, b2, a1, a2] = coeffs(type, f, q);
    const x = noise[(noiseStart + i) % noise.length];
    const y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    let g: number;
    if (t < attack) g = 0.0001 * Math.pow(Math.max(0.0001, vol) / 0.0001, t / attack);
    else if (t <= dur) g = Math.max(0.0001, vol) * Math.pow(0.0001 / Math.max(0.0001, vol), (t - attack) / Math.max(0.0001, dur - attack));
    else g = 0;
    data[i] = y * g;
  }
  add(bus, t0, data);
}

function bleat(at: number, v: number) {
  const dur = 1.1;
  const len = Math.ceil(dur * SR);
  const data = new Float32Array(len);
  let phase = 0, lfoPhase = 0, z1 = 0, z2 = 0;
  const [b0, b1, b2, a1, a2] = coeffs("bandpass", 1100, 3);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const base = t < 0.25 ? 330 + (410 - 330) * (t / 0.25) : 410 + (300 - 410) * ((t - 0.25) / 0.75);
    lfoPhase += (2 * Math.PI * 28) / SR;
    const f = Math.max(20, base + 40 * Math.sin(lfoPhase));
    phase += (2 * Math.PI * f) / SR;
    const x = wave("sawtooth", phase);
    const y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    let g: number;
    if (t < 0.06) g = 0.0001 * Math.pow(0.28 * v / 0.0001, t / 0.06);
    else g = 0.28 * v * Math.pow(0.0001 / (0.28 * v), (t - 0.06) / 0.99);
    data[i] = y * g;
  }
  add(sfx, at, data);
}

function fly(at: number, v: number) {
  const dur = 1.0;
  const data = new Float32Array(Math.ceil(dur * SR));
  const freqs = Array.from({ length: 14 }, () => 150 + rnd() * 90);
  let phase = 0, z1 = 0, z2 = 0;
  const [b0, b1, b2, a1, a2] = coeffs("bandpass", 600, 2);
  for (let i = 0; i < data.length; i++) {
    const t = i / SR;
    const f = freqs[Math.min(13, Math.floor(t / 0.07))];
    phase += (2 * Math.PI * f) / SR;
    const x = wave("sawtooth", phase);
    const y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    const g = t < 0.95 ? 0.12 * v : t < 0.96 ? 0.12 * v * (1 - (t - 0.95) / 0.01) : 0;
    data[i] = y * g;
  }
  add(sfx, at, data);
}

function sfxAt(at: number, kind: string, v = 1) {
  const T = (f: number, d: number, ty: OscillatorType = "sine", vol = 0.3, slide = 0, delay = 0) => tone(at, f, d, ty, vol, slide, delay);
  const B = (d: number, ty: FilterKind, f: number, vol = 0.3, delay = 0, q = 1, sweep = 0) => burst(at, d, ty, f, vol, delay, q, sweep);
  switch (kind) {
    case "bleat": bleat(at, v); break;
    case "shutter": B(0.04, "highpass", 3000, 0.4 * v); B(0.05, "highpass", 2400, 0.35 * v, 0.07); break;
    case "ping": T(1320, 0.25, "sine", 0.22 * v); T(1980, 0.3, "sine", 0.14 * v, 0, 0.08); break;
    case "whoosh": B(0.45, "bandpass", 400, 0.35 * v, 0, 1.2, 3000); break;
    case "thud": T(120, 0.22, "sine", 0.5 * v, -80); B(0.08, "lowpass", 400, 0.2 * v); break;
    case "step": T(95 + rnd() * 20, 0.09, "sine", 0.28 * v, -40); B(0.05, "lowpass", 900, 0.1 * v); break;
    case "tick": T(1800, 0.03, "square", 0.08 * v); break;
    case "tock": T(1300, 0.03, "square", 0.08 * v); break;
    case "jingle": [523, 659, 784, 1047].forEach((f, i) => T(f, 0.28, "square", 0.12 * v, 0, i * 0.12)); T(784, 0.5, "square", 0.12 * v, 0, 0.5); break;
    case "paper": B(0.18, "highpass", 2000, 0.2 * v, 0, 0.7); break;
    case "flip": B(0.25, "bandpass", 2500, 0.22 * v, 0, 0.8, 900); break;
    case "screw": for (let i = 0; i < 5; i++) B(0.04, "bandpass", 3200, 0.16 * v, i * 0.09, 5); break;
    case "ding": T(1568, 0.8, "sine", 0.22 * v); T(2349, 0.6, "sine", 0.08 * v); break;
    case "bell": T(880, 0.5, "triangle", 0.16 * v); T(1320, 0.4, "triangle", 0.08 * v); break;
    case "clink": T(2600, 0.25, "triangle", 0.12 * v); T(3900, 0.2, "triangle", 0.07 * v, 0, 0.04); break;
    case "fly": fly(at, v); break;
    case "gasp": B(0.3, "bandpass", 1200, 0.3 * v, 0, 1.5, 2200); break;
    case "pop": T(500, 0.08, "sine", 0.3 * v, 500); break;
    case "boing": T(200, 0.4, "sine", 0.25 * v, 500); break;
    case "sting": T(220, 0.7, "sawtooth", 0.12 * v, -60); T(165, 0.7, "sawtooth", 0.12 * v, -50); break;
    case "wah": [311, 294, 277, 262].forEach((f, i) => T(f, i === 3 ? 0.9 : 0.35, "sawtooth", 0.1 * v, i === 3 ? -40 : 0, i * 0.34)); break;
    case "cash": T(1568, 0.1, "square", 0.1 * v); T(2093, 0.4, "square", 0.1 * v, 0, 0.09); break;
    case "buzz": T(140, 0.5, "square", 0.14 * v); break;
    case "crash": B(0.5, "lowpass", 1800, 0.45 * v, 0, 0.7, 200); T(70, 0.4, "sine", 0.5 * v); break;
    case "slap": B(0.07, "bandpass", 1500, 0.4 * v, 0, 1); break;
    case "dhoom": T(70, 0.3, "sine", 0.5 * v, -30); break;
    default: throw new Error(`Unknown source SFX: ${kind}`);
  }
}

for (const cue of CUES) sfxAt(cue.t, cue.k, cue.v ?? 1);

// Ambience: source noise-loop beds, with attack/release and per-kind filters.
const points = new Set<number>([0, TOTAL]);
for (const s of SHOTS) { points.add(s.t0); points.add(s.t1); }
const breakpoints = [...points].filter((x) => x >= 0 && x <= TOTAL).sort((a, b) => a - b);
const states: { t0: number; t1: number; amb: string; music: number }[] = [];
for (let i = 0; i < breakpoints.length - 1; i++) {
  const t0 = breakpoints[i], t1 = breakpoints[i + 1];
  const a = ambAt((t0 + t1) / 2);
  const prev = states[states.length - 1];
  if (prev && prev.amb === a.amb && prev.music === a.music) prev.t1 = t1;
  else states.push({ t0, t1, amb: a.amb, music: a.music });
}
const AP: Record<string, [FilterKind, number, number, number]> = {
  market: ["bandpass", 800, 0.4, 0.22], office: ["lowpass", 260, 0.7, 0.16],
  bus: ["lowpass", 180, 1, 0.3], chai: ["bandpass", 650, 0.5, 0.16],
  studio: ["lowpass", 320, 0.7, 0.1], dark: ["lowpass", 120, 1, 0.12],
  wind: ["bandpass", 500, 0.6, 0.08],
};
for (const st of states) {
  if (st.amb === "none") continue;
  const [kind, freq, q, level] = AP[st.amb];
  const end = Math.min(TOTAL, st.t1 + 1.2);
  const startSample = Math.round(st.t0 * SR);
  const len = Math.max(1, Math.round(end * SR) - startSample);
  const data = new Float32Array(len);
  const [b0, b1, b2, a1, a2] = coeffs(kind, freq, q);
  let z1 = 0, z2 = 0;
  const target = level * 0.8;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const absolute = st.t0 + t;
    const x = noise[Math.floor(absolute * SR) % noise.length];
    const y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    const gain = absolute < st.t1
      ? target * (1 - Math.exp(-t / 0.4))
      : target * Math.exp(-(absolute - st.t1) / 0.25);
    data[i] = y * gain;
  }
  add(amb, st.t0, data);
}

// Music event schedule (104 BPM eighth-note marimba pattern).
let step = 0;
for (const st of states) {
  if (st.music < 0.005) continue;
  const spb = 60 / 104 / 2;
  let next = st.t0 + 0.1;
  while (next < st.t1) {
    const s = step % 16;
    const scale = [0, 2, 3, 7, 8, 12, 15];
    const mel = [0, -1, 2, -1, 4, 3, -1, 2, 0, -1, 5, -1, 4, 2, 3, -1];
    const m = mel[s];
    if (m >= 0) tone(next, 220 * Math.pow(2, scale[m] / 12) * 2, 0.35, "triangle", 0.2, 0, 0, music);
    if (s % 4 === 0) tone(next, (220 / 2) * Math.pow(2, [0, 0, 3, 7][Math.floor(s / 4)] / 12), 0.45, "sine", 0.35, 0, 0, music);
    if (s % 8 === 4) burst(next, 0.08, "highpass", 3500, 0.2, 0, 1, 0, music);
    next += spb;
    step++;
  }
}
// Music bus gain follows the current shot's level with the source 0.5 s smoothing.
let musicGain = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const state = states.find((s) => t >= s.t0 && t < s.t1);
  const target = state?.music ?? 0;
  musicGain += (target - musicGain) * (1 - Math.exp(-1 / (SR * 0.5)));
  music[i] *= musicGain;
}

// Source bus topology: SFX bus 0.8 and music/ambience into master 0.9.
const master = new Float32Array(N);
let peak = 0;
for (let i = 0; i < N; i++) {
  master[i] = 0.9 * (0.8 * sfx[i] + music[i] + amb[i]);
  peak = Math.max(peak, Math.abs(master[i]));
}
fs.mkdirSync("work/audio", { recursive: true });
function writeWav(file: string, data: Float32Array) {
  const bytes = 44 + data.length * 2;
  const b = Buffer.alloc(bytes);
  b.write("RIFF", 0); b.writeUInt32LE(bytes - 8, 4); b.write("WAVE", 8); b.write("fmt ", 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(data[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, b);
}
writeWav("work/audio/source-sfx-ambience-music.wav", master);
const summary = {
  sourceDuration: TOTAL,
  samples: N,
  sampleRate: SR,
  cues: CUES.length,
  cueKinds: [...new Set(CUES.map((c) => c.k))].sort(),
  states,
  peak,
  file: "work/audio/source-sfx-ambience-music.wav",
};
fs.writeFileSync("work/audio/source-sfx-summary.json", JSON.stringify(summary, null, 2));
console.log({ duration: N / SR, cues: CUES.length, states: states.length, peak, samples: N });