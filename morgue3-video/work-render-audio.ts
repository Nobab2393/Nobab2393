import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { MORGUE3, SILENCE_WINDOW } from './src/lib/morgue3/story';

const SR = 48000;
const DURATION = MORGUE3.duration;
const N = Math.round(DURATION * SR);
const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
const voiceL = new Float32Array(N);
const voiceR = new Float32Array(N);
const sfxL = new Float32Array(N);
const sfxR = new Float32Array(N);
const bedL = new Float32Array(N);
const bedR = new Float32Array(N);
let seed = 0x4d33b21;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

type Pan = number | ((t: number) => number);
const panAt = (pan: Pan, t: number) => typeof pan === 'function' ? pan(t) : pan;
function addTo(destL: Float32Array, destR: Float32Array, start: number, offset: number, sample: number, pan: number) {
  const i = start + offset;
  if (i < 0 || i >= N) return;
  const p = clamp(pan, -1, 1);
  destL[i] += sample * Math.cos((p + 1) * Math.PI / 4);
  destR[i] += sample * Math.sin((p + 1) * Math.PI / 4);
}
function tone(destL: Float32Array, destR: Float32Array, o: {
  type?: 'sine' | 'square' | 'triangle' | 'sawtooth'; start: number; duration: number;
  f0: number; f1?: number; gain: number; attack?: number; release?: number;
  pan?: Pan; vibRate?: number; vibDepth?: number;
}) {
  const begin = Math.max(0, Math.round(o.start * SR));
  const count = Math.round(o.duration * SR);
  const attack = o.attack ?? 0.008;
  const release = o.release ?? Math.min(0.12, o.duration * 0.4);
  let phase = 0;
  for (let j = 0; j < count; j++) {
    const t = j / SR;
    const ramp = clamp(t / Math.max(1e-5, o.duration));
    let freq = o.f0 * Math.pow((o.f1 ?? o.f0) / o.f0, ramp);
    if (o.vibRate && o.vibDepth) freq += Math.sin(2 * Math.PI * o.vibRate * t) * o.vibDepth;
    phase += 2 * Math.PI * freq / SR;
    const wave = o.type === 'square' ? (Math.sin(phase) >= 0 ? 1 : -1)
      : o.type === 'triangle' ? 2 / Math.PI * Math.asin(Math.sin(phase))
      : o.type === 'sawtooth' ? 2 * (phase / (2 * Math.PI) - Math.floor(phase / (2 * Math.PI) + 0.5))
      : Math.sin(phase);
    const env = clamp(t / Math.max(1e-5, attack)) * clamp((o.duration - t) / Math.max(1e-5, release));
    addTo(destL, destR, begin, j, wave * o.gain * env, panAt(o.pan ?? 0, t));
  }
}
function noise(destL: Float32Array, destR: Float32Array, o: {
  start: number; duration: number; gain: number; f0: number; f1?: number;
  type?: 'lowpass' | 'highpass' | 'bandpass'; q?: number; attack?: number; release?: number;
  pan?: Pan; amRate?: number; amDepth?: number;
}) {
  const begin = Math.max(0, Math.round(o.start * SR));
  const count = Math.round(o.duration * SR);
  const attack = o.attack ?? 0.005;
  const release = o.release ?? Math.min(0.15, o.duration * 0.5);
  let low = 0, band = 0;
  const q = o.q ?? 0.8;
  for (let j = 0; j < count; j++) {
    const t = j / SR;
    const p = clamp(t / o.duration);
    const cutoff = Math.min(SR * 0.45, o.f0 * Math.pow((o.f1 ?? o.f0) / o.f0, p));
    const f = 2 * Math.sin(Math.PI * cutoff / SR);
    const white = rnd() * 2 - 1;
    low += f * band;
    const high = white - low - q * band;
    band += f * high;
    const y = o.type === 'highpass' ? high : o.type === 'bandpass' ? band : low;
    let env = clamp(t / Math.max(1e-5, attack)) * clamp((o.duration - t) / Math.max(1e-5, release));
    if (o.amRate && o.amDepth) env *= 1 - o.amDepth + o.amDepth * (0.5 + 0.5 * Math.sin(2 * Math.PI * o.amRate * t));
    addTo(destL, destR, begin, j, y * o.gain * env, panAt(o.pan ?? 0, t));
  }
}
function heartbeat(start: number) {
  for (const [offset, amp] of [[0, 0.28], [0.13, 0.18]] as const) {
    tone(sfxL, sfxR, { type: 'sine', start: start + offset, duration: 0.16, f0: 72, f1: 36, gain: amp, release: 0.13 });
  }
}
function tick(start: number) {
  tone(sfxL, sfxR, { type: 'square', start, duration: 0.045, f0: 1700, gain: 0.075, release: 0.035 });
}
function thud(start: number) {
  tone(sfxL, sfxR, { type: 'sine', start, duration: 0.42, f0: 120, f1: 38, gain: 0.48, release: 0.36 });
  noise(sfxL, sfxR, { start, duration: 0.16, gain: 0.2, f0: 700, f1: 120, type: 'lowpass' });
}
function drop(start: number) {
  tone(sfxL, sfxR, { type: 'sine', start: start + 0.08, duration: 0.24, f0: 1350, f1: 390, gain: 0.22, release: 0.2 });
}
function flat(start: number) {
  tone(sfxL, sfxR, { type: 'sine', start, duration: 1.35, f0: 1000, gain: 0.065, attack: 0.015, release: 0.25 });
}
function nailScratch(start: number) {
  noise(sfxL, sfxR, { start, duration: 0.55, gain: 0.18, f0: 3600, f1: 720, type: 'bandpass', q: 2.4, amRate: 29, amDepth: 0.75, pan: t => -0.6 + t * 0.8 });
  tone(sfxL, sfxR, { type: 'sawtooth', start, duration: 0.38, f0: 1650, f1: 420, gain: 0.035, release: 0.3 });
}
function cableSnap(start: number) {
  noise(sfxL, sfxR, { start, duration: 0.34, gain: 0.32, f0: 4800, f1: 500, type: 'highpass' });
  tone(sfxL, sfxR, { type: 'sawtooth', start, duration: 0.62, f0: 210, f1: 48, gain: 0.23, release: 0.55 });
  tone(sfxL, sfxR, { type: 'square', start, duration: 0.18, f0: 880, f1: 180, gain: 0.06, release: 0.15 });
}
function liftCrash(start: number) {
  tone(sfxL, sfxR, { type: 'sine', start, duration: 1.3, f0: 96, f1: 27, gain: 0.72, release: 1.1 });
  noise(sfxL, sfxR, { start, duration: 1.05, gain: 0.5, f0: 1100, f1: 65, type: 'lowpass', release: 0.8 });
  noise(sfxL, sfxR, { start, duration: 0.34, gain: 0.24, f0: 3300, f1: 700, type: 'bandpass', q: 1.4 });
}
function radioStatic(start: number) {
  noise(sfxL, sfxR, { start, duration: 0.85, gain: 0.17, f0: 2400, f1: 1200, type: 'bandpass', q: 0.7, amRate: 17, amDepth: 0.55 });
  for (let k = 0; k < 7; k++) tick(start + 0.04 + k * 0.105);
}
function phoneRing(start: number) {
  for (const offset of [0, 0.9]) {
    tone(sfxL, sfxR, { type: 'sine', start: start + offset, duration: 0.62, f0: 440, gain: 0.075, release: 0.08 });
    tone(sfxL, sfxR, { type: 'sine', start: start + offset, duration: 0.62, f0: 480, gain: 0.075, release: 0.08 });
  }
}
function motherWail(start: number) {
  const pan = (t: number) => -0.45 + t * 0.45;
  tone(sfxL, sfxR, { type: 'sine', start, duration: 1.8, f0: 510, f1: 260, gain: 0.055, attack: 0.25, release: 0.7, pan, vibRate: 5.4, vibDepth: 10 });
  tone(sfxL, sfxR, { type: 'triangle', start, duration: 1.8, f0: 760, f1: 390, gain: 0.032, attack: 0.28, release: 0.7, pan, vibRate: 5.1, vibDepth: 13 });
  tone(sfxL, sfxR, { type: 'sine', start, duration: 1.8, f0: 1020, f1: 520, gain: 0.018, attack: 0.3, release: 0.7, pan, vibRate: 5.7, vibDepth: 16 });
}
function horrorSting(start: number) {
  for (const [i, f] of [523.25, 554.37, 622.25, 830.61].entries()) {
    tone(sfxL, sfxR, { type: 'sawtooth', start, duration: 0.9, f0: f, f1: f * 0.72, gain: 0.055 - i * 0.006, attack: 0.012, release: 0.65, pan: i % 2 ? 0.45 : -0.45 });
  }
  tone(sfxL, sfxR, { type: 'sine', start, duration: 0.8, f0: 72, f1: 31, gain: 0.35, release: 0.7 });
  noise(sfxL, sfxR, { start, duration: 0.45, gain: 0.18, f0: 4200, f1: 600, type: 'highpass' });
}
function drip(start: number) {
  tone(sfxL, sfxR, { type: 'sine', start: start + 0.12, duration: 0.34, f0: 1720, f1: 390, gain: 0.2, release: 0.28, pan: -0.25 });
  noise(sfxL, sfxR, { start: start + 0.1, duration: 0.08, gain: 0.06, f0: 3300, f1: 900, type: 'bandpass', q: 1.5, pan: -0.25 });
}
function metalDoor(start: number) {
  noise(sfxL, sfxR, { start, duration: 1.2, gain: 0.24, f0: 950, f1: 170, type: 'bandpass', q: 1.2, attack: 0.04, release: 0.8 });
  tone(sfxL, sfxR, { type: 'sawtooth', start, duration: 1.05, f0: 150, f1: 48, gain: 0.13, attack: 0.04, release: 0.7 });
  thud(start + 0.92);
}
function keySnap(start: number) {
  noise(sfxL, sfxR, { start, duration: 0.11, gain: 0.36, f0: 5400, f1: 1100, type: 'highpass' });
  tone(sfxL, sfxR, { type: 'square', start, duration: 0.12, f0: 1560, f1: 240, gain: 0.11, release: 0.1 });
  tone(sfxL, sfxR, { type: 'sine', start: start + 0.04, duration: 0.28, f0: 140, f1: 62, gain: 0.24, release: 0.22 });
}
function sheetWhoosh(start: number) {
  noise(sfxL, sfxR, { start, duration: 0.72, gain: 0.2, f0: 2800, f1: 520, type: 'bandpass', q: 0.8, attack: 0.06, release: 0.4, pan: t => -0.8 + clamp(t / 0.72) * 1.6 });
}
function tapeSpeed(start: number) {
  noise(sfxL, sfxR, { start, duration: 1.3, gain: 0.11, f0: 3600, f1: 1400, type: 'bandpass', q: 2.2, amRate: 24, amDepth: 0.55 });
  tone(sfxL, sfxR, { type: 'sine', start, duration: 1.15, f0: 820, f1: 440, gain: 0.045, release: 0.5, vibRate: 18, vibDepth: 28 });
}
function flashCuts(start: number) {
  for (let i = 0; i < 5; i++) {
    const at = start + i * 0.22;
    noise(sfxL, sfxR, { start: at, duration: 0.1, gain: 0.22, f0: 4200, f1: 700, type: 'highpass', pan: i % 2 ? 0.55 : -0.55 });
    tone(sfxL, sfxR, { type: 'square', start: at, duration: 0.055, f0: 1300 + i * 130, gain: 0.055, release: 0.04, pan: i % 2 ? 0.55 : -0.55 });
  }
}
function liftBell(start: number) {
  for (const [offset, f0, f1] of [[0, 1046.5, 1046.5], [0.34, 783.99, 783.99]] as const) {
    tone(sfxL, sfxR, { type: 'sine', start: start + offset, duration: 1.2, f0, f1, gain: 0.16, attack: 0.008, release: 1.05 });
    tone(sfxL, sfxR, { type: 'sine', start: start + offset, duration: 0.9, f0: f0 * 2, f1: f0 * 2, gain: 0.04, attack: 0.008, release: 0.75 });
  }
}
function devilLaugh(start: number) {
  // Non-verbal synthesized demonic chuckle; no extra dialogue is introduced.
  for (let i = 0; i < 5; i++) {
    const at = start + i * 0.17;
    tone(sfxL, sfxR, { type: 'sawtooth', start: at, duration: 0.16, f0: 145 - i * 8, f1: 82, gain: 0.09, attack: 0.015, release: 0.12, pan: -0.35 + i * 0.16 });
    tone(sfxL, sfxR, { type: 'sine', start: at, duration: 0.2, f0: 72, f1: 48, gain: 0.14, release: 0.16, pan: -0.35 + i * 0.16 });
    noise(sfxL, sfxR, { start: at, duration: 0.12, gain: 0.05, f0: 900, f1: 350, type: 'bandpass', q: 1.2, pan: -0.35 + i * 0.16 });
  }
}
// Reuse the selected whisper recording as an unintelligible reversed breath
// texture, with a slow left-to-right pan. No extra spoken words are introduced.
function decode(file: string, filter?: string): Float32Array {
  const args = ['-v', 'error', '-i', file];
  if (filter) args.push('-af', filter);
  args.push('-f', 'f32le', '-ac', '1', '-ar', String(SR), 'pipe:1');
  const r = spawnSync(ffmpeg, args, { maxBuffer: 128 * 1024 * 1024 });
  if (r.status) throw new Error(r.stderr.toString());
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.byteLength / 4));
}
const whisperTexture = decode(path.resolve('../morgue-elevator-video/voice/whisper.wav'), 'areverse,rubberband=tempo=1.8:formant=preserved:pitchq=quality,highpass=f=700,lowpass=f=5200');
function coldWhisper(start: number) {
  for (let j = 0; j < whisperTexture.length; j++) {
    const t = j / SR;
    const env = clamp(t / 0.12) * clamp((whisperTexture.length / SR - t) / 0.3);
    addTo(sfxL, sfxR, Math.round(start * SR), j, whisperTexture[j] * 0.22 * env, -1 + 2 * clamp(t / 1.35));
  }
  noise(sfxL, sfxR, { start, duration: 1.4, gain: 0.045, f0: 2800, f1: 1400, type: 'bandpass', q: 1.8, pan: t => -1 + 2 * clamp(t / 1.35) });
}

for (const ev of MORGUE3.sfx) {
  switch (ev.type) {
    case 'heart': heartbeat(ev.t); break;
    case 'drip': drip(ev.t); break;
    case 'metalDoor': metalDoor(ev.t); break;
    case 'keySnap': keySnap(ev.t); break;
    case 'sheetWhoosh': sheetWhoosh(ev.t); break;
    case 'tapeSpeed': tapeSpeed(ev.t); break;
    case 'flashCuts': flashCuts(ev.t); break;
    case 'liftBell': liftBell(ev.t); break;
    case 'devilLaugh': devilLaugh(ev.t); break;
    case 'tick': tick(ev.t); break;
    case 'thud': thud(ev.t); break;
    case 'drop': drop(ev.t); break;
    case 'flat': flat(ev.t); break;
    case 'nailScratch': nailScratch(ev.t); break;
    case 'cableSnap': cableSnap(ev.t); break;
    case 'liftCrash': liftCrash(ev.t); break;
    case 'radioStatic': radioStatic(ev.t); break;
    case 'phoneRing': phoneRing(ev.t); break;
    case 'motherWail': motherWail(ev.t); break;
    case 'horrorSting': horrorSting(ev.t); break;
    case 'coldWhisper': coldWhisper(ev.t); break;
    default: break;
  }
}

// Voice: natural-speed selected takes. No tempo, pitch, or per-line edits.
fs.mkdirSync('work/audio/voice', { recursive: true });
const manifest: Array<Record<string, unknown>> = [];
for (const line of MORGUE3.lines) {
  const input = path.resolve(`voice/${line.id}.wav`);
  const processed = path.resolve(`work/audio/voice/${line.id}.wav`);
  const filter = `aresample=${SR},highpass=f=55,lowpass=f=16000`;
  const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', input, '-af', filter, '-ac', '1', '-ar', String(SR), '-c:a', 'pcm_s24le', processed], { stdio: 'inherit' });
  if (r.status) throw new Error(`Voice processing failed for ${line.id}`);
  const data = decode(processed);
  const start = Math.round(line.start * SR);
  const target = Math.round(line.dur * SR);
  const gain = line.id === 'e1' ? 0.94 : 0.98;
  for (let j = 0; j < target; j++) {
    const sample = (j < data.length ? data[j] : 0) * gain;
    const fade = Math.min(1, j / 240, (target - 1 - j) / 240);
    const v = sample * Math.max(0, fade);
    voiceL[start + j] += v;
    voiceR[start + j] += v;
  }
  manifest.push({ id: line.id, start: line.start, duration: line.dur, naturalDuration: (naturalDuration(line.id)), tempo: 1.0, samples: data.length, targetSamples: target });
}
function naturalDuration(id: string): number {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', path.resolve(`voice/${id}.wav`), '-f', 'null', '-'], { encoding: 'utf8' });
  const m = r.stderr.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
  return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : 0;
}
const timing = { naturalSpeech: 33.38, naturalDuration: 43, tempo: 1.0, scale: 1.0, silence: SILENCE_WINDOW, duration: DURATION };
fs.writeFileSync('work/audio/voice-manifest.json', JSON.stringify({ timing, lines: manifest }, null, 2));
fs.writeFileSync('work/audio/timing.json', JSON.stringify(timing, null, 2));

// Continuous source-style drone, restrained dark pad and radio hiss. Values
// are evaluated in small blocks; the exact mute window is applied afterwards.
const block = 256;
for (let begin = 0; begin < N; begin += block) {
  const t = begin / SR;
  const layers = MORGUE3.props(t).layers;
  const end = Math.min(N, begin + block);
  for (let i = begin; i < end; i++) {
    const tt = i / SR;
    const drone = (Math.sin(2 * Math.PI * 55 * tt) + 0.55 * Math.sin(2 * Math.PI * 82.4 * tt) + 0.25 * Math.sin(2 * Math.PI * 110 * tt)) * 0.022 * layers.drone * (0.82 + 0.18 * Math.sin(2 * Math.PI * 0.09 * tt));
    const chordIndex = Math.floor(tt / 4) % 4;
    const chords = [[73.42, 87.31, 110], [58.27, 73.42, 87.31], [65.41, 82.41, 98], [61.74, 73.42, 92.5]];
    const chord = chords[chordIndex];
    const pad = (Math.sin(2 * Math.PI * chord[0] * tt) + 0.6 * Math.sin(2 * Math.PI * chord[1] * tt) + 0.4 * Math.sin(2 * Math.PI * chord[2] * tt)) * 0.016 * layers.music;
    const hiss = (rnd() * 2 - 1) * 0.014 * layers.hiss;
    bedL[i] += drone + pad + hiss;
    bedR[i] += (Math.sin(2 * Math.PI * 55.15 * tt) + 0.55 * Math.sin(2 * Math.PI * 82.2 * tt) + 0.25 * Math.sin(2 * Math.PI * 110.2 * tt)) * 0.022 * layers.drone * (0.82 + 0.18 * Math.sin(2 * Math.PI * 0.09 * tt)) + pad * 0.96 + hiss * 0.8;
  }
}

// Voice activity for smooth sidechain separation.
const activity = new Float32Array(N);
for (const line of MORGUE3.lines) {
  const a = Math.round(line.start * SR), b = Math.round((line.start + line.dur) * SR);
  for (let i = a; i < b && i < N; i++) activity[i] = 1;
}
let env = 0;
for (let i = 0; i < N; i++) {
  const target = activity[i];
  const coeff = target > env ? 1 - Math.exp(-1 / (SR * 0.015)) : 1 - Math.exp(-1 / (SR * 0.22));
  env += (target - env) * coeff;
  activity[i] = env;
}

const pcm = Buffer.alloc(N * 2 * 3);
let peak = 0;
for (let i = 0; i < N; i++) {
  const duckSfx = 1 - 0.32 * activity[i];
  const duckBed = 1 - 0.68 * activity[i];
  const l = voiceL[i] + sfxL[i] * 0.78 * duckSfx + bedL[i] * duckBed;
  const r = voiceR[i] + sfxR[i] * 0.78 * duckSfx + bedR[i] * duckBed;
  const cl = Math.max(-0.985, Math.min(0.985, l));
  const cr = Math.max(-0.985, Math.min(0.985, r));
  peak = Math.max(peak, Math.abs(cl), Math.abs(cr));
  for (const [ch, v] of [[0, cl], [1, cr]] as const) {
    let sample = Math.round(v * 8388607);
    if (sample < 0) sample += 16777216;
    const offset = (i * 2 + ch) * 3;
    pcm[offset] = sample & 255;
    pcm[offset + 1] = (sample >> 8) & 255;
    pcm[offset + 2] = (sample >> 16) & 255;
  }
}
// Hard digital-zero the scripted one-second reveal silence.
const silenceA = Math.round(SILENCE_WINDOW.start * SR);
const silenceB = Math.round(SILENCE_WINDOW.end * SR);
pcm.fill(0, silenceA * 6, silenceB * 6);
const header = Buffer.alloc(44);
header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVE', 8); header.write('fmt ', 12);
header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(2, 22); header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 2 * 3, 28); header.writeUInt16LE(6, 32); header.writeUInt16LE(24, 34); header.write('data', 36); header.writeUInt32LE(pcm.length, 40);
fs.mkdirSync('work/audio', { recursive: true });
fs.writeFileSync('work/audio/mix.wav', Buffer.concat([header, pcm]));
console.log({ title: MORGUE3.title, duration: DURATION, samples: N, peak, naturalSpeech: 33.38, naturalDuration: 43, tempo: 1, silence: SILENCE_WINDOW, silenceSamples: silenceB - silenceA, sfxEvents: MORGUE3.sfx.length, voiceClips: MORGUE3.lines.length });
