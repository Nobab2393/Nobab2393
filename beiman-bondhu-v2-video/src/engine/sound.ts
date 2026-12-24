// Deterministic offline version of the supplied WebAudio score and SFX.
import type { SfxEv, MusicSec } from "./program";
type Ctx = BaseAudioContext;
type Dest = AudioNode;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
let seed = 0x51f15e;
export function resetSoundSeed(s = 0x51f15e) { seed = s >>> 0; }
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function tone(c: Ctx, d: Dest, type: OscillatorType, f0: number, f1: number, t: number, dur: number, vol: number, atk = 0.004, vib = 0) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(1, f0), t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  if (vib > 0) {
    const l = c.createOscillator();
    const lg = c.createGain();
    l.frequency.value = 6;
    lg.gain.value = vib;
    l.connect(lg);
    lg.connect(o.frequency);
    l.start(t);
    l.stop(t + dur + 0.05);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(d);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function noise(c: Ctx, d: Dest, buf: AudioBuffer, type: BiquadFilterType, f0: number, f1: number, t: number, dur: number, vol: number, q = 1, atk = 0.004) {
  const s = c.createBufferSource();
  s.buffer = buf;
  s.loop = true;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(d);
  s.start(t, rand() * 0.5);
  s.stop(t + dur + 0.03);
}

function sfx(c: Ctx, d: Dest, nz: AudioBuffer, n: string, t: number, v: number) {
  const N = (type: BiquadFilterType, a: number, b: number, dur: number, vol: number, q = 1, atk = 0.004, dt = 0) => noise(c, d, nz, type, a, b, t + dt, dur, vol * v, q, atk);
  const T = (type: OscillatorType, a: number, b: number, dur: number, vol: number, atk = 0.004, dt = 0, vib = 0) => tone(c, d, type, a, b, t + dt, dur, vol * v, atk, vib);
  switch (n) {
    case "step": T("sine", 120, 55, 0.09, 0.5); N("highpass", 2200, 1500, 0.03, 0.25); break;
    case "thud": T("sine", 80, 32, 0.3, 0.9); N("lowpass", 600, 120, 0.22, 0.5); break;
    case "whoosh": N("bandpass", 250, 2800, 0.38, 0.55, 1.2, 0.12); break;
    case "doorSlam": T("sine", 90, 30, 0.35, 1); N("lowpass", 1800, 200, 0.3, 0.9); T("square", 220, 110, 0.08, 0.2); break;
    case "caw": for (let i = 0; i < 2; i++) { T("sawtooth", 760, 420, 0.22, 0.25, 0.01, i * 0.28, 40); N("bandpass", 1200, 900, 0.22, 0.18, 4, 0.01, i * 0.28); } break;
    case "dog": for (let i = 0; i < 2; i++) { T("square", 420, 190, 0.16, 0.3, 0.01, i * 0.24); N("bandpass", 900, 500, 0.16, 0.25, 2, 0.01, i * 0.24); } break;
    case "gasp": N("bandpass", 700, 1900, 0.28, 0.6, 2, 0.1); break;
    case "sting": T("sawtooth", 659, 650, 0.6, 0.35, 0.01, 0, 8); T("sawtooth", 466, 460, 0.6, 0.3, 0.01, 0, 8); T("sawtooth", 988, 975, 0.6, 0.2, 0.01, 0, 8); break;
    case "splash": N("highpass", 3000, 1200, 0.45, 0.6, 0.7, 0.01); N("bandpass", 900, 400, 0.3, 0.4, 1); break;
    case "pant": N("bandpass", 1100, 700, 0.22, 0.45, 1.4, 0.07); N("bandpass", 1100, 700, 0.22, 0.4, 1.4, 0.07, 0.4); break;
    case "bell": T("sine", 1760, 1750, 0.9, 0.5); T("sine", 2640, 2600, 0.6, 0.25); break;
    case "ding": T("sine", 1320, 1310, 1.0, 0.5); T("sine", 1980, 1960, 0.7, 0.25); break;
    case "clink": T("sine", 2400, 2380, 0.25, 0.35); T("sine", 3200, 3150, 0.2, 0.2); break;
    case "horn": T("square", 330, 328, 0.4, 0.25, 0.02); T("square", 415, 412, 0.4, 0.22, 0.02); break;
    case "boom": T("sine", 130, 38, 1.0, 1.0); N("lowpass", 800, 90, 0.8, 0.8); break;
    case "hit": T("sine", 170, 55, 0.14, 0.9); N("bandpass", 2400, 800, 0.1, 0.6, 1.2); break;
    case "tick": N("highpass", 4000, 3000, 0.012, 0.5); break;
    case "pop": T("sine", 380, 1000, 0.09, 0.6); break;
    case "slam": T("sine", 85, 28, 0.4, 1); N("lowpass", 2500, 160, 0.35, 1); N("highpass", 3500, 1500, 0.12, 0.4); break;
    case "slap": N("bandpass", 1800, 900, 0.07, 0.7, 1.5); break;
    case "splat": N("lowpass", 1400, 200, 0.3, 0.9); T("sine", 160, 60, 0.2, 0.6); break;
    case "snap": N("highpass", 5000, 4000, 0.018, 0.9); T("sine", 1800, 1200, 0.03, 0.3); break;
    case "fire": N("bandpass", 600, 300, 1.4, 0.7, 0.6, 0.15); N("highpass", 4500, 2500, 1.2, 0.25, 0.8, 0.2); for (let i = 0; i < 10; i++) N("highpass", 5000, 4000, 0.015, 0.5, 1, 0.002, i * 0.11 + rand() * 0.05); break;
    case "record": N("bandpass", 3200, 300, 0.4, 0.9, 1.5, 0.01); T("sawtooth", 500, 60, 0.4, 0.3); break;
    case "heart": T("sine", 62, 40, 0.2, 1.0, 0.006); break;
    case "scream": T("sawtooth", 700, 1300, 0.9, 0.3, 0.05, 0, 55); N("bandpass", 1600, 2200, 0.9, 0.25, 3, 0.05); break;
    case "ants": for (let i = 0; i < 16; i++) N("highpass", 5500, 4500, 0.01, 0.35, 1, 0.002, i * 0.045 + rand() * 0.03); break;
    case "violin": T("sawtooth", 523, 392, 1.5, 0.35, 0.12, 0, 10); T("sawtooth", 523.5, 392.5, 1.5, 0.25, 0.12, 0, 10); T("sawtooth", 392, 311, 1.2, 0.2, 0.2, 0.9, 9); break;
    case "burp": T("sawtooth", 95, 52, 0.55, 0.7, 0.03, 0, 26); N("lowpass", 500, 150, 0.5, 0.4); break;
    case "slide": N("bandpass", 600, 1800, 0.4, 0.3, 1, 0.1); break;
    case "vein": T("sine", 180, 1300, 0.22, 0.45); break;
    case "chair": N("lowpass", 700, 300, 0.45, 0.55, 1, 0.05); T("square", 90, 60, 0.3, 0.2); break;
    case "rattle": for (let i = 0; i < 9; i++) T("square", 2200 + i * 90, 1800, 0.04, 0.25, 0.002, i * 0.045); break;
    case "troll": [880, 988, 784, 988, 1175, 1047].forEach((f, i) => T("sine", f, f * 0.98, 0.17, 0.4, 0.01, i * 0.15, 8)); break;
    case "blender": T("sawtooth", 150, 260, 0.7, 0.35, 0.05); N("bandpass", 900, 2400, 0.7, 0.4, 2, 0.05); break;
    default: break;
  }
}

function music(c: Ctx, d: Dest, nz: AudioBuffer, kind: string, from: number, t0: number, t1: number, base: number, vol: number) {
  const A = (t: number) => base + (t - from);
  const s = Math.max(t0, from);
  const kick = (t: number, v = 1) => tone(c, d, "sine", 130, 42, A(t), 0.18, 0.9 * vol * v);
  const snare = (t: number) => noise(c, d, nz, "bandpass", 2200, 1500, A(t), 0.14, 0.5 * vol, 1);
  const hat = (t: number, v = 1) => noise(c, d, nz, "highpass", 7000, 6500, A(t), 0.04, 0.25 * vol * v, 1);
  if (kind === "drama") {
    const beat = 60 / 112;
    const first = Math.ceil((s - t0) / beat) * beat + t0;
    const bass = [55, 55, 65.4, 49, 55, 55, 73.4, 61.7];
    let i = 0;
    for (let t = first; t < t1; t += beat, i++) {
      kick(t);
      if (i % 2 === 1) snare(t);
      hat(t + beat / 2, 0.8);
      tone(c, d, "sawtooth", bass[i % 8], bass[i % 8] * 0.99, A(t), beat * 0.9, 0.26 * vol, 0.01);
      if (i % 8 === 0) tone(c, d, "sawtooth", 220 + (i % 16), 440, A(t), beat * 4, 0.05 * vol, 0.4);
    }
  } else if (kind === "drone") {
    const dur = t1 - s;
    tone(c, d, "sawtooth", 55, 54, A(s), dur, 0.16 * vol, 0.8, 1.5);
    tone(c, d, "sawtooth", 82.4, 81, A(s), dur, 0.1 * vol, 1.2, 2);
    tone(c, d, "sine", 41.2, 41, A(s), dur, 0.3 * vol, 0.8);
  } else if (kind === "groove") {
    const beat = 60 / 100;
    const first = Math.ceil((s - t0) / beat) * beat + t0;
    const bass = [98, 98, 130.8, 98, 87.3, 87.3, 110, 130.8];
    let i = 0;
    for (let t = first; t < t1; t += beat, i++) {
      if (i % 2 === 0) kick(t, 0.8);
      else snare(t);
      hat(t, 0.9);
      hat(t + beat / 2, 0.6);
      tone(c, d, "square", bass[i % 8], bass[i % 8], A(t), beat * 0.5, 0.17 * vol, 0.01);
      if (i % 4 === 3) tone(c, d, "triangle", 523, 523, A(t + beat / 2), beat * 0.4, 0.14 * vol, 0.01);
    }
  } else if (kind === "sad") {
    const dur = t1 - s;
    [[261.6, 0], [311, 0.8], [392, 0.4]].forEach(([f, off]) => tone(c, d, "sawtooth", f, f * 0.99, A(s + off), Math.max(0.5, dur - off), 0.1 * vol, 0.6, 5));
  }
}

export { sfx, music };
