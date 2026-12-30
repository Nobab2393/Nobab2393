// Fully synthesized sound design (WebAudio). All events are scheduled on the AudioContext clock,
// which is ALSO the animation clock, so picture and sound can never drift apart.
import { hash } from './anim';
import { filmFootsteps } from '../scenes/Film';

let noiseBuf: AudioBuffer | null = null;
const noiseBuffer = (ctx: AudioContext) => {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noiseBuf = b;
  return b;
};

interface OscOpts { to?: number; attack?: number; release?: number; lp?: number; vib?: number; vibDepth?: number }
function tone(ctx: AudioContext, dest: AudioNode, type: OscillatorType, f: number, t0: number, dur: number, g: number, o: OscOpts = {}) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
  const gain = ctx.createGain();
  const a = o.attack ?? 0.01, r = o.release ?? 0.08;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(g, t0 + a);
  gain.gain.setValueAtTime(g, Math.max(t0 + a, t0 + dur - r));
  gain.gain.linearRampToValueAtTime(0.0001, t0 + dur);
  let node: AudioNode = osc;
  if (o.lp) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp;
    osc.connect(lp); node = lp;
  }
  node.connect(gain); gain.connect(dest);
  if (o.vib) {
    const l = ctx.createOscillator(); l.frequency.value = o.vib;
    const lg = ctx.createGain(); lg.gain.value = o.vibDepth ?? 4;
    l.connect(lg); lg.connect(osc.frequency); l.start(t0); l.stop(t0 + dur + 0.1);
  }
  osc.start(t0); osc.stop(t0 + dur + 0.1);
}

function noise(ctx: AudioContext, dest: AudioNode, t0: number, dur: number, g: number, type: BiquadFilterType, f: number, o: { to?: number; q?: number; attack?: number } = {}) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx); src.loop = true;
  const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, t0); flt.Q.value = o.q ?? 0.8;
  if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(g, t0 + (o.attack ?? 0.005));
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt); flt.connect(gain); gain.connect(dest);
  src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
}

const kick = (ctx: AudioContext, d: AudioNode, t: number, g = 0.7) => { tone(ctx, d, 'sine', 130, t, 0.22, g, { to: 42, attack: 0.002, release: 0.18 }); noise(ctx, d, t, 0.03, g * 0.3, 'lowpass', 900); };
const heart = (ctx: AudioContext, d: AudioNode, t: number, g = 0.8) => {
  tone(ctx, d, 'sine', 70, t, 0.16, g, { to: 38, attack: 0.004, release: 0.14 });
  tone(ctx, d, 'sine', 62, t + 0.19, 0.18, g * 0.75, { to: 34, attack: 0.004, release: 0.16 });
};
const step = (ctx: AudioContext, d: AudioNode, t: number, g = 0.5) => { tone(ctx, d, 'sine', 110, t, 0.09, g, { to: 55, attack: 0.002 }); noise(ctx, d, t, 0.06, g * 0.35, 'bandpass', 1200, { q: 1.2 }); };
const whoosh = (ctx: AudioContext, d: AudioNode, t: number, dur: number, g = 0.25, up = true) => noise(ctx, d, t, dur, g, 'bandpass', up ? 300 : 2400, { to: up ? 2800 : 250, q: 1.4, attack: dur * 0.5 });
const thud = (ctx: AudioContext, d: AudioNode, t: number, g = 0.7) => { tone(ctx, d, 'sine', 95, t, 0.25, g, { to: 36, attack: 0.003 }); noise(ctx, d, t, 0.12, g * 0.4, 'lowpass', 600); };

export interface AudioHandle { ctx: AudioContext; master: GainNode; T0: number }

export function makeAudio(): AudioHandle {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp); comp.connect(ctx.destination);
  return { ctx, master, T0: 0 };
}

// ───────────── FILM (30 s) ─────────────
export function scheduleFilm(h: AudioHandle, T0: number) {
  const { ctx } = h;
  const at = (s: number) => T0 + s;
  const music = ctx.createGain(); music.gain.value = 0.5; music.connect(h.master);
  const sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(h.master);

  // 0–4 HOOK: creepy suspense drone + ticking
  [55, 55.8, 82.4].forEach((f, i) => tone(ctx, music, 'sawtooth', f, at(0), 4.1, 0.05 + i * 0.01, { lp: 220, attack: 1.8, release: 0.4, vib: 0.3, vibDepth: 1.5 }));
  tone(ctx, music, 'sine', 330, at(0.4), 3.5, 0.015, { to: 349, attack: 2.2, release: 0.5, vib: 5, vibDepth: 6 });
  for (let t = 0.3; t < 3.7; t += 0.55) noise(ctx, sfx, at(t), 0.03, 0.12, 'highpass', 5000);
  heart(ctx, sfx, at(1.1), 0.5); heart(ctx, sfx, at(2.2), 0.6); heart(ctx, sfx, at(3.3), 0.7);
  whoosh(ctx, sfx, at(3.6), 0.5, 0.3);

  // 4–6.4 glowing chili: sizzle + crackle, drums start slow
  noise(ctx, sfx, at(4), 2.4, 0.06, 'highpass', 4500, { attack: 0.5 });
  for (let i = 0; i < 18; i++) noise(ctx, sfx, at(4.1 + hash(i) * 2.2), 0.03, 0.1, 'bandpass', 2500 + hash(i + 3) * 3000);
  tone(ctx, music, 'sawtooth', 49, at(4), 8, 0.05, { lp: 160, attack: 0.5, release: 1 });
  let t = 4.1, iv = 0.78, n = 0;
  while (t < 11.9) {
    kick(ctx, music, at(t), 0.5 + Math.min(0.35, n * 0.02));
    if (n % 2 === 1 && iv < 0.5) noise(ctx, music, at(t + iv / 2), 0.07, 0.18, 'highpass', 2500);
    t += iv; iv = Math.max(0.16, iv * 0.92); n++;
  }

  // 6.6 door creak + latch, then footsteps on every real foot plant
  tone(ctx, sfx, 'sawtooth', 180, at(6.6), 0.7, 0.07, { to: 320, lp: 900, attack: 0.1, release: 0.25, vib: 14, vibDepth: 18 });
  thud(ctx, sfx, at(7.3), 0.35);
  filmFootsteps().forEach((s, i) => step(ctx, sfx, at(s), 0.28 + (i % 2) * 0.05));
  tone(ctx, sfx, 'sine', 420, at(10.0), 0.14, 0.18, { to: 160 }); // nervous gulp
  noise(ctx, sfx, at(11.0), 0.03, 0.12, 'bandpass', 3000);

  // 11.9 BITE + slow-mo chew
  noise(ctx, sfx, at(11.9), 0.12, 0.6, 'bandpass', 1800, { q: 1.5 });
  thud(ctx, sfx, at(11.9), 0.8);
  [12.2, 12.65, 13.1].forEach((s) => noise(ctx, sfx, at(s), 0.2, 0.3, 'bandpass', 700, { q: 1.2 }));
  tone(ctx, music, 'sawtooth', 70, at(12), 2.6, 0.12, { to: 30, lp: 300, attack: 0.1, release: 0.3 });
  tone(ctx, music, 'sawtooth', 90, at(12.3), 2.3, 0.07, { to: 620, lp: 1400, attack: 1.8, release: 0.1 });
  noise(ctx, sfx, at(12.8), 1.8, 0.16, 'highpass', 3000, { attack: 0.9 }); // steam hiss
  tone(ctx, sfx, 'sine', 300, at(13.2), 1.4, 0.07, { to: 760, attack: 0.5, release: 0.4, vib: 6, vibDepth: 22 }); // soul "oooh"

  // 14.6 FREEZE — everything stops; ring, then only a heartbeat
  tone(ctx, sfx, 'sine', 3100, at(14.6), 0.8, 0.04, { attack: 0.01, release: 0.7 });
  for (let s = 14.75, k = 0; s < 19.9; s += 0.86, k++) heart(ctx, sfx, at(s), Math.min(1.1, 0.55 + k * 0.1));

  // 19.9 shatter
  noise(ctx, sfx, at(19.88), 0.7, 0.5, 'highpass', 2500, { to: 7000 });
  for (let i = 0; i < 14; i++) tone(ctx, sfx, 'sine', 2400 + hash(i) * 3600, at(19.9 + i * 0.025), 0.16, 0.05, { attack: 0.002 });

  // 20.1 phone buzz
  [20.1, 20.4, 20.7].forEach((s) => tone(ctx, sfx, 'square', 150, at(s), 0.2, 0.05, { lp: 700, vib: 40, vibDepth: 40 }));

  // 20.2+ sad violin (D minor), then the meme boom
  const vio: [number, number, number][] = [[440, 20.2, 1.35], [349.2, 21.5, 1.3], [392, 22.75, 1.1], [329.6, 23.8, 1.45], [293.7, 25.2, 1.2]];
  vio.forEach(([f, s, d]) => {
    tone(ctx, music, 'sawtooth', f, at(s), d, 0.07, { lp: 2400, attack: 0.25, release: 0.4, vib: 5.5, vibDepth: f * 0.012 });
    tone(ctx, music, 'sawtooth', f / 2, at(s), d, 0.03, { lp: 700, attack: 0.3, release: 0.4 });
  });
  tone(ctx, sfx, 'sine', 880, at(22.3), 0.35, 0.05, { to: 440 }); // heart cracks
  thud(ctx, sfx, at(26.45), 1.0);
  tone(ctx, sfx, 'sine', 160, at(26.45), 0.9, 0.7, { to: 34, attack: 0.002, release: 0.6 });
  noise(ctx, sfx, at(26.45), 0.5, 0.5, 'lowpass', 2200, { to: 200 });
  tone(ctx, sfx, 'triangle', 620, at(26.5), 0.7, 0.06, { to: 560 });

  // 27.0 water gulps
  [26.95, 27.25, 27.5].forEach((s) => tone(ctx, sfx, 'sine', 330, at(s), 0.13, 0.22, { to: 120 }));
  // 29.1 sad trombone for 💀
  [[233, 29.1, 0.32], [220, 29.45, 0.32], [208, 29.8, 0.28]].forEach(([f, s, d]) => tone(ctx, sfx, 'sawtooth', f, at(s), d + 0.15, 0.09, { to: f * 0.93, lp: 900, attack: 0.04, vib: 6, vibDepth: 6 }));
  tone(ctx, sfx, 'sine', 1568, at(29.12), 0.5, 0.04, { attack: 0.003 });
}

// ───────────── MOVEMENT + WORLD TEST (10 s) ─────────────
export function scheduleTest(h: AudioHandle, T0: number, steps: number[]) {
  const { ctx } = h;
  const at = (s: number) => T0 + s;
  const music = ctx.createGain(); music.gain.value = 0.35; music.connect(h.master);
  const sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(h.master);
  tone(ctx, music, 'sawtooth', 65, at(0), 9.8, 0.05, { lp: 260, attack: 1, release: 1, vib: 0.2, vibDepth: 1.5 });
  tone(ctx, sfx, 'sawtooth', 180, at(1.2), 0.7, 0.07, { to: 320, lp: 900, attack: 0.1, release: 0.25, vib: 14, vibDepth: 18 });
  thud(ctx, sfx, at(1.9), 0.3);
  steps.forEach((s, i) => step(ctx, sfx, at(s), 0.3 + (i % 2) * 0.05));
  // fire pops at the shocking word
  noise(ctx, sfx, at(5.2), 0.5, 0.5, 'lowpass', 3000, { to: 300 });
  tone(ctx, sfx, 'sine', 700, at(5.3), 0.25, 0.1, { to: 1200 }); // gasp
  whoosh(ctx, sfx, at(6.1), 0.3, 0.25);
  thud(ctx, sfx, at(6.78), 0.6);
  noise(ctx, sfx, at(6.78), 0.25, 0.25, 'bandpass', 500);
  for (let s = 7.2; s < 8; s += 0.28) noise(ctx, sfx, at(s), 0.12, 0.05, 'bandpass', 1400, { q: 2 }); // panting
}
