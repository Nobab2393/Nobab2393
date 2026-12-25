import { footstepTimes } from './story';

export interface AudioRig { ctx: AudioContext; stream: MediaStream; stop: () => void }
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export function startAudio(): AudioRig {
  const ctx = new AudioContext();
  const master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  const dest = ctx.createMediaStreamDestination(); master.connect(dest);
  const T0 = ctx.currentTime + 0.12;
  const nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = nbuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = (t: number, d: number, vol: number, type: BiquadFilterType, f0: number, f1: number, out: AudioNode = master) => {
    const s = ctx.createBufferSource(); s.buffer = nbuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, T0 + t); f.frequency.linearRampToValueAtTime(f1, T0 + t + d); f.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, T0 + t); g.gain.linearRampToValueAtTime(vol, T0 + t + Math.min(0.02, d / 3)); g.gain.linearRampToValueAtTime(0, T0 + t + d);
    s.connect(f).connect(g).connect(out); s.start(T0 + t, Math.random()); s.stop(T0 + t + d + 0.05); return g;
  };
  const tone = (type: OscillatorType, t: number, d: number, f0: number, f1: number, vol: number, out: AudioNode = master, lp = 4000, vib = 0, att = 0.05) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, T0 + t); o.frequency.linearRampToValueAtTime(f1, T0 + t + d);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; const g = ctx.createGain();
    g.gain.setValueAtTime(0, T0 + t); g.gain.linearRampToValueAtTime(vol, T0 + t + att); g.gain.setValueAtTime(vol, T0 + t + Math.max(att, d - 0.15)); g.gain.linearRampToValueAtTime(0, T0 + t + d);
    if (vib) { const l = ctx.createOscillator(); l.frequency.value = 5.4; const lg = ctx.createGain(); lg.gain.value = vib; l.connect(lg).connect(o.detune); l.start(T0 + t); l.stop(T0 + t + d + 0.1); }
    o.connect(f).connect(g).connect(out); o.start(T0 + t); o.stop(T0 + t + d + 0.1);
  };
  // music bus (violin) — cut dead at the CLACK, silence, then flute
  const vio = ctx.createGain(); vio.gain.setValueAtTime(0.5, T0); vio.gain.setValueAtTime(0.5, T0 + 14.0); vio.gain.linearRampToValueAtTime(0, T0 + 14.07); vio.connect(master);
  const notes: [number, number, number][] = [[0.2, 1.8, 69], [2.1, 1.4, 72], [3.5, 0.9, 71], [4.4, 2.3, 69], [6.9, 1.3, 64], [8.2, 1.2, 65], [9.5, 1.5, 64], [11.2, 1.5, 62], [12.8, 1.2, 64]];
  for (const [t, d, m] of notes) { for (const det of [-6, 6]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; const g = ctx.createGain(); g.gain.setValueAtTime(0, T0 + t); g.gain.linearRampToValueAtTime(0.11, T0 + t + 0.35); g.gain.linearRampToValueAtTime(0, T0 + t + d);
    const l = ctx.createOscillator(); l.frequency.value = 5.5; const lg = ctx.createGain(); lg.gain.value = 9; l.connect(lg).connect(o.detune); l.start(T0 + t); l.stop(T0 + t + d + 0.1);
    o.connect(f).connect(g).connect(vio); o.start(T0 + t); o.stop(T0 + t + d + 0.1); } }
  // sad flute for the punchline
  const flute = ctx.createGain(); flute.gain.value = 0.55; flute.connect(master);
  for (const [t, d, m] of [[25.5, 1.3, 76], [26.9, 1.1, 74], [28.1, 1.4, 72], [29.6, 1.0, 69]] as [number, number, number][]) { tone('sine', t, d, mtof(m), mtof(m) - 4, 0.2, flute, 3000, 14, 0.25); noise(t, d, 0.03, 'bandpass', mtof(m) * 2, mtof(m) * 2, flute); }
  // ambience: rain on glass, through the whole piece
  noise(0, 30, 0.07, 'bandpass', 3200, 3200); noise(0, 30, 0.05, 'lowpass', 600, 600);
  // crow
  for (const t of [2.85, 3.2, 3.5]) tone('sawtooth', t, 0.2, 520, 330, 0.12, master, 1200);
  // door creak + footsteps
  tone('sawtooth', 11.05, 0.95, 170, 340, 0.06, master, 700, 40, 0.2); noise(11.05, 0.9, 0.02, 'bandpass', 600, 1200);
  for (const t of footstepTimes()) { tone('sine', t, 0.12, 110, 55, 0.35); noise(t, 0.06, 0.12, 'lowpass', 900, 400); }
  // ZIP + CLACK
  const zg = noise(13.7, 0.36, 0.6, 'bandpass', 700, 4200); const am = ctx.createOscillator(); am.type = 'square'; am.frequency.value = 88; const ag = ctx.createGain(); ag.gain.value = 0.5; zg.gain.cancelScheduledValues(0); zg.gain.setValueAtTime(0, T0 + 13.7); zg.gain.linearRampToValueAtTime(0.5, T0 + 13.74); zg.gain.setValueAtTime(0.5, T0 + 14.03); zg.gain.linearRampToValueAtTime(0, T0 + 14.06); am.connect(ag).connect(zg.gain); am.start(T0 + 13.7); am.stop(T0 + 14.07);
  noise(14.04, 0.05, 0.9, 'highpass', 2500, 2500); tone('sine', 14.04, 0.14, 240, 70, 0.7);
  // pin-drop silence: only the clock tick, ear ring, then heartbeat
  for (let t = 14.5; t < 30; t += 1) noise(t, 0.03, 0.22, 'highpass', 2500, 2500);
  tone('sine', 14.1, 1.8, 3700, 3700, 0.018, master, 6000, 0, 0.6);
  let hb = 15.6, gap = 1.05; while (hb < 25.4) { tone('sine', hb, 0.14, 62, 40, 0.55); tone('sine', hb + 0.2, 0.12, 55, 38, 0.38); hb += gap; gap = Math.max(0.62, gap - 0.04); }
  // phone buzz in the rigid moment
  for (const k of [0, 0.3, 0.6]) { tone('square', 21.3 + k, 0.2, 150, 150, 0.1, master, 900); noise(21.3 + k, 0.2, 0.05, 'lowpass', 500, 500); }
  // groan
  tone('sawtooth', 25.0, 1.0, 105, 78, 0.22, master, 520, 60, 0.2);
  return { ctx, stream: dest.stream, stop: () => { try { ctx.close(); } catch { /* */ } } };
}

// ---------- Bangla TTS (browser voice, if available) ----------
export function speak(text: string, dur: number, pitch: number, vol: number) {
  if (!('speechSynthesis' in window)) return;
  const clean = text.replace(/\*/g, '');
  const u = new SpeechSynthesisUtterance(clean);
  const vs = speechSynthesis.getVoices();
  const v = vs.find(x => /^bn/i.test(x.lang)) || vs.find(x => /bengali|bangla/i.test(x.name));
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'bn-BD';
  u.rate = Math.min(1.6, Math.max(0.7, clean.length / (dur * 12.5)));
  u.pitch = pitch; u.volume = vol;
  speechSynthesis.speak(u);
}
