import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { MAIN } from './src/lib/anim/episode';

const SR = 48000;
const SPEED = 1.25;
const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
const run = (args: string[]) => {
  const r = spawnSync(ffmpeg, args, { maxBuffer: 128 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(r.stderr.toString());
  return r.stdout;
};
const decode = (file: string) => {
  const b = run(['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(SR), 'pipe:1']);
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4));
};
const peak = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

fs.mkdirSync('voice', { recursive: true });
const clips = [];
let cursor = 0.3;
for (let i = 0; i < MAIN.phrases.length; i++) {
  const ph = MAIN.phrases[i];
  const folder = ph.who === 'tanvir' ? 'tanvir' : 'raffi';
  const raw = `voice-raw/${folder}/${ph.id}.wav`;
  const out = `voice/${ph.id}.wav`;
  const filter = [
    'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02',
    'areverse',
    'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04',
    'areverse',
    `atempo=${SPEED}`,
    'aresample=48000',
    'highpass=f=60',
    'lowpass=f=16000',
    'loudnorm=I=-20:TP=-3:LRA=7',
    'aresample=48000',
  ].join(',');
  run(['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af', filter, '-ac', '1', '-ar', String(SR), '-c:a', 'pcm_s24le', out]);
  const samples = decode(out);
  const duration = samples.length / SR;
  // Preserve a short comedic beat before the final CTA; other lines butt cleanly.
  if (ph.id === 'p9') cursor += 0.5;
  const start = i === 0 ? 0.3 : cursor;
  const end = start + duration;
  cursor = end;
  clips.push({
    id: ph.id, who: ph.who, speaker: ph.who === 'tanvir' ? 'Tanvir' : 'Rafi',
    source: raw, file: out, voice: ph.who === 'tanvir' ? 'voice-72' : 'voice-71',
    speed: SPEED, sourceWindow: [ph.t0, ph.t1], start, end, duration,
    peak: peak(samples), text: ph.text,
  });
}
const fps = 24;
const desiredDuration = cursor + 0.5;
const frames = Math.ceil(desiredDuration * fps);
const duration = frames / fps;
const anchors = [{ s: 0, o: 0 }];
for (const c of clips) {
  const p = MAIN.phrases.find(x => x.id === c.id)!;
  anchors.push({ s: p.t0, o: c.start }, { s: p.t1, o: c.end });
}
anchors.push({ s: MAIN.duration, o: duration });
anchors.sort((a, b) => a.s - b.s || a.o - b.o);
const timeline = {
  title: MAIN.title, sourceDuration: MAIN.duration, duration, fps, frames, speed: SPEED,
  clips, anchors, marks: MAIN.marks,
};
fs.writeFileSync('work/timeline.json', JSON.stringify(timeline, null, 2));
console.log(JSON.stringify({ duration, frames, clips: clips.map(c => ({ id: c.id, start: +c.start.toFixed(3), end: +c.end.toFixed(3), duration: +c.duration.toFixed(3), peak: +c.peak.toFixed(3) })) }, null, 2));