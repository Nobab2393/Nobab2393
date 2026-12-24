import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const SR = 48000;
const timeline = JSON.parse(fs.readFileSync('work/timeline.json', 'utf8'));
const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
function decode(file, channels) {
  const r = spawnSync(ffmpeg, ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', String(channels), '-ar', String(SR), 'pipe:1'], { maxBuffer: 256 * 1024 * 1024 });
  if (r.status) throw new Error(r.stderr.toString());
  return new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.byteLength / 4));
}
function writeWav(file, left, right, frames) {
  const data = Buffer.alloc(44 + frames * 8);
  data.write('RIFF', 0); data.writeUInt32LE(36 + frames * 8, 4); data.write('WAVE', 8);
  data.write('fmt ', 12); data.writeUInt32LE(16, 16); data.writeUInt16LE(3, 20);
  data.writeUInt16LE(2, 22); data.writeUInt32LE(SR, 24); data.writeUInt32LE(SR * 8, 28);
  data.writeUInt16LE(8, 32); data.writeUInt16LE(32, 34); data.write('data', 36); data.writeUInt32LE(frames * 8, 40);
  let o = 44;
  for (let i = 0; i < frames; i++) { data.writeFloatLE(left[i], o); data.writeFloatLE(right[i], o + 4); o += 8; }
  fs.writeFileSync(file, data);
}
const frames = Math.round(timeline.duration * SR);
const sfx = decode('work/sfx.wav', 2);
const sfxFrames = sfx.length / 2;
const left = new Float32Array(frames);
const right = new Float32Array(frames);
const voiceL = new Float32Array(frames);
const voiceR = new Float32Array(frames);
const anchors = timeline.anchors;
let ai = 0;
const inverse = t => {
  while (ai < anchors.length - 2 && t > anchors[ai + 1].o) ai++;
  const a = anchors[ai], b = anchors[ai + 1];
  if (b.o === a.o) return a.s;
  return a.s + (b.s - a.s) * Math.max(0, Math.min(1, (t - a.o) / (b.o - a.o)));
};
// The animation and all original cues are sampled through the same continuous
// time map. Voice clips are placed at the exact remapped dialogue windows.
for (let i = 0; i < frames; i++) {
  const src = inverse(i / SR) * SR;
  const j = Math.floor(src);
  const f = src - j;
  const j0 = Math.min(sfxFrames - 1, Math.max(0, j));
  const j1 = Math.min(sfxFrames - 1, j0 + 1);
  left[i] = (sfx[j0 * 2] * (1 - f) + sfx[j1 * 2] * f) * 0.55;
  right[i] = (sfx[j0 * 2 + 1] * (1 - f) + sfx[j1 * 2 + 1] * f) * 0.55;
}
for (const c of timeline.clips) {
  const v = decode(c.file, 1);
  const start = Math.round(c.start * SR);
  for (let j = 0; j < v.length && start + j < frames; j++) {
    const fade = Math.min(1, j / 240, (v.length - 1 - j) / 240);
    const sample = v[j] * Math.max(0, fade) * 0.98;
    voiceL[start + j] += sample;
    voiceR[start + j] += sample;
    left[start + j] += sample;
    right[start + j] += sample;
  }
}
fs.mkdirSync('work/audio', { recursive: true });
writeWav('work/audio/sfx-retimed.wav', left.map((x, i) => x - voiceL[i]), right.map((x, i) => x - voiceR[i]), frames);
writeWav('work/audio/voice-mix.wav', voiceL, voiceR, frames);
writeWav('work/audio/mix-pre.wav', left, right, frames);
console.log({ duration: timeline.duration, frames, sfxFrames });const mastered = spawnSync(ffmpeg, ['-y','-hide_banner','-loglevel','error','-i','work/audio/mix-pre.wav','-af','loudnorm=I=-16.2:TP=-1.5:LRA=11:linear=false,aresample=48000','-ac','2','-ar',String(SR),'-c:a','pcm_s24le','work/audio/audio-master.wav'], { stdio: 'inherit' });
if (mastered.status) throw new Error('Final loudness master failed');
