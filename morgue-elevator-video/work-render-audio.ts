import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { AUDIO_CLIPS, FPS, PROJECT, SCENES, TOTAL_DURATION_SEC, silenceBeat, endingSilentBeat } from './src/lib/timeline';

const SR = 48000;
const N = Math.round(TOTAL_DURATION_SEC * SR);
const ffmpeg = process.env.FFMPEG_PATH || path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const voiceL = new Float32Array(N);
const voiceR = new Float32Array(N);
const sfxL = new Float32Array(N);
const sfxR = new Float32Array(N);
let seed = 0x51a7c3;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
type Point = { t: number; v: number; curve?: 'linear' | 'exp' };
const env = (time: number, points: Point[]) => {
  if (time < 0 || time > points[points.length - 1].t) return 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    if (time >= a.t && time <= b.t) {
      const p = (time - a.t) / Math.max(1e-9, b.t - a.t);
      if (b.curve === 'exp' && a.v > 0 && b.v > 0) return a.v * Math.pow(b.v / a.v, p);
      return a.v + (b.v - a.v) * p;
    }
  }
  return points[points.length - 1].v;
};
const osc = (type: string, phase: number) => {
  if (type === 'sine') return Math.sin(phase);
  if (type === 'square') return Math.sin(phase) >= 0 ? 1 : -1;
  if (type === 'triangle') return 2 / Math.PI * Math.asin(Math.sin(phase));
  return 2 * (phase / (2 * Math.PI) - Math.floor(phase / (2 * Math.PI) + 0.5));
};
function tone(destL: Float32Array, destR: Float32Array, opts: {
  type: string; start: number; duration: number; f0: number; f1?: number; freqRampEnd?: number; gain: Point[]; pan?: number;
}) {
  const begin = Math.max(0, Math.round(opts.start * SR));
  const end = Math.min(N, Math.round((opts.start + opts.duration) * SR));
  let phase = 0;
  const f1 = opts.f1 ?? opts.f0;
  const ramp = opts.freqRampEnd ?? opts.duration;
  const pan = opts.pan ?? 0;
  const gl = Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2 / Math.SQRT2;
  const gr = Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2 / Math.SQRT2;
  for (let i = begin; i < end; i++) {
    const t = (i - begin) / SR;
    const p = Math.min(1, t / Math.max(1e-6, ramp));
    const freq = opts.f0 * Math.pow(f1 / opts.f0, p);
    phase += 2 * Math.PI * freq / SR;
    const v = osc(opts.type, phase) * env(t, opts.gain);
    destL[i] += v * gl;
    destR[i] += v * gr;
  }
}
function beep(start: number) {
  tone(sfxL, sfxR, { type: 'square', start, duration: 0.071, f0: 880, gain: [{ t: 0, v: 0.14 }, { t: 0.07, v: 0.001, curve: 'exp' }] });
}
function cable(start: number) {
  tone(sfxL, sfxR, { type: 'sawtooth', start, duration: 0.62, f0: 620, f1: 160, freqRampEnd: 0.55, gain: [{ t: 0, v: 0.18 }, { t: 0.6, v: 0.001, curve: 'exp' }] });
}
function groan(start: number) {
  tone(sfxL, sfxR, { type: 'sawtooth', start, duration: 1.05, f0: 115, f1: 84, freqRampEnd: 0.9, gain: [{ t: 0, v: 0.001 }, { t: 0.15, v: 0.16 }, { t: 1.0, v: 0.001, curve: 'exp' }] });
}
function heartbeat(start: number) {
  for (const [offset, amp] of [[0, 0.28], [0.13, 0.18]] as const) {
    tone(sfxL, sfxR, { type: 'sine', start: start + offset, duration: 0.15, f0: 68, f1: 36, freqRampEnd: 0.12, gain: [{ t: 0, v: amp }, { t: 0.14, v: 0.001, curve: 'exp' }] });
  }
}
function powerCut(start: number) {
  tone(sfxL, sfxR, { type: 'triangle', start, duration: 0.78, f0: 190, f1: 38, freqRampEnd: 0.7, gain: [{ t: 0, v: 0.22 }, { t: 0.75, v: 0.001, curve: 'exp' }] });
}
function bloodDrip(start: number) {
  tone(sfxL, sfxR, { type: 'sine', start: start + 0.25, duration: 0.17, f0: 1350, f1: 420, freqRampEnd: 0.11, gain: [{ t: 0, v: 0.24 }, { t: 0.15, v: 0.001, curve: 'exp' }] });
}
function droneRiser(start: number) {
  tone(sfxL, sfxR, { type: 'sawtooth', start, duration: 2.55, f0: 55, f1: 110, freqRampEnd: 2.4, gain: [{ t: 0, v: 0.02 }, { t: 1.8, v: 0.12 }, { t: 2.5, v: 0.001, curve: 'exp' }] });
}
function smashSting(start: number) {
  tone(sfxL, sfxR, { type: 'sawtooth', start, duration: 0.88, f0: 220, f1: 42, freqRampEnd: 0.8, gain: [{ t: 0, v: 0.3 }, { t: 0.85, v: 0.001, curve: 'exp' }] });
}
function binauralNoise(start: number) {
  const dur = 1.4;
  const begin = Math.round(start * SR);
  const count = Math.round(dur * SR);
  const f0 = 1850, Q = 3.2;
  const w0 = 2 * Math.PI * f0 / SR;
  const alpha = Math.sin(w0) / (2 * Q);
  const b0 = alpha, b2 = -alpha, a0 = 1 + alpha, a1 = -2 * Math.cos(w0), a2 = 1 - alpha;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let j = 0; j < count; j++) {
    const i = begin + j;
    if (i < 0 || i >= N) continue;
    const t = j / SR;
    const x = rnd() * 2 - 1;
    const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    const gain = env(t, [{ t: 0, v: 0.01 }, { t: 0.25, v: 0.32 }, { t: 1.38, v: 0.001, curve: 'exp' }]);
    const pan = -1 + 2 * Math.min(1, t / 1.3);
    const gl = Math.cos((pan + 1) * Math.PI / 4);
    const gr = Math.sin((pan + 1) * Math.PI / 4);
    sfxL[i] += y * gain * gl;
    sfxR[i] += y * gain * gr;
  }
}
// Beat-triggered source cues.
for (const scene of SCENES) {
  for (const beat of scene.beats) {
    const t = beat.startTime;
    switch (beat.sfxCue) {
      case 'cable_screech_beep': cable(t); break;
      case 'alarm_groan': groan(t); break;
      case 'heartbeat_breath': break;
      case 'power_cut_hum': powerCut(t); break;
      case 'blood_drip_drone': bloodDrip(t); droneRiser(t); break;
      case 'binaural_whisper': binauralNoise(t); break;
      case 'smash_loop_sting': smashSting(t); break;
      default: break;
    }
    if ((beat.sfxCue === 'cable_screech_beep' || beat.sfxCue === 'alarm_groan') && t < 23) {
      for (let sec = Math.ceil(t); sec < beat.endTime; sec++) beep(sec);
    } else if (beat.sfxCue === 'heartbeat_breath') {
      for (let half = Math.ceil(t * 2); half / 2 < beat.endTime; half++) heartbeat(half / 2);
    }
  }
}
// Narration / character / whisper voices.
function decode(file: string): Float32Array {
  const r = spawnSync(ffmpeg, ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(SR), 'pipe:1'], { maxBuffer: 128 * 1024 * 1024 });
  if (r.status) throw new Error(r.stderr.toString());
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.byteLength / 4));
}
for (const clip of AUDIO_CLIPS) {
  const data = decode(clip.file);
  const start = Math.round(clip.start * SR);
  const gain = clip.speaker === 'Whisper' ? 0.82 : clip.speaker === 'Sayan' ? 0.94 : 0.96;
  for (let j = 0; j < data.length && start + j < N; j++) {
    const t = j / SR;
    const fade = Math.min(1, j / 480, (data.length - j) / 480);
    const sample = data[j] * gain * Math.max(0, fade);
    if (clip.speaker === 'Whisper') {
      const pan = -1 + 2 * Math.min(1, t / 1.3);
      voiceL[start + j] += sample * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2;
      voiceR[start + j] += sample * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
    } else {
      voiceL[start + j] += sample;
      voiceR[start + j] += sample;
    }
  }
}
// Exact digital silence for the two scripted fully-muted beats.
for (const beat of [silenceBeat, endingSilentBeat]) {
  const a = Math.round(beat.startTime * SR), b = Math.round(beat.endTime * SR);
  voiceL.fill(0, a, b); voiceR.fill(0, a, b); sfxL.fill(0, a, b); sfxR.fill(0, a, b);
}
// Source master gain is 0.75 for Web Audio SFX. Keep narration clear and centered.
const pcm = Buffer.alloc(N * 2 * 3);
let peak = 0;
for (let i = 0; i < N; i++) {
  const l = Math.max(-0.985, Math.min(0.985, voiceL[i] + sfxL[i] * 0.75));
  const r = Math.max(-0.985, Math.min(0.985, voiceR[i] + sfxR[i] * 0.75));
  peak = Math.max(peak, Math.abs(l), Math.abs(r));
  for (const [ch, v] of [[0, l], [1, r]] as const) {
    let sample = Math.round(v * 8388607);
    if (sample < 0) sample += 16777216;
    const offset = (i * 2 + ch) * 3;
    pcm[offset] = sample & 255;
    pcm[offset + 1] = (sample >> 8) & 255;
    pcm[offset + 2] = (sample >> 16) & 255;
  }
}
const header = Buffer.alloc(44);
header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVE', 8); header.write('fmt ', 12);
header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20); header.writeUInt16LE(2, 22); header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 2 * 3, 28); header.writeUInt16LE(6, 32); header.writeUInt16LE(24, 34); header.write('data', 36); header.writeUInt32LE(pcm.length, 40);
fs.mkdirSync('work/audio', { recursive: true });
fs.writeFileSync('work/audio/mix.wav', Buffer.concat([header, pcm]));
console.log({ duration: TOTAL_DURATION_SEC, frames: N, peak, clips: AUDIO_CLIPS.length, scenes: SCENES.length, fps: FPS, title: PROJECT.title });
console.log('Silent windows', [silenceBeat, endingSilentBeat].map(b => ({ id: b.id, start: b.startTime, end: b.endTime })));
