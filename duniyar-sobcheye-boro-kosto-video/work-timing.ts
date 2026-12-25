import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { FF } from './scripts/ffmpeg-path.mjs';
import { CTA, DURATION, LINES, SFX_CAPTIONS } from './src/engine/story';

const FPS = 60;
const FRAME_COUNT = 1800;
const WIDTH = 1080;
const HEIGHT = 1920;
const AUDIO_DIR = 'work/audio';
fs.mkdirSync(AUDIO_DIR, { recursive: true });

function run(args: string[]) {
  const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg ${args.join(' ')}\n${r.stderr}`);
  return r;
}
function decodedSeconds(file: string): number {
  const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', '48000', 'pipe:1'], { maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`decode ${file}: ${r.stderr}`);
  return r.stdout.length / 4 / 48000;
}
function timestamp(sec: number, comma = true) {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const z = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${comma ? ',' : '.'}${String(z).padStart(3, '0')}`;
}
const clean = (s: string) => s.replace(/\*/g, '');
const fits: Record<string, unknown>[] = [];
const narrationInputs: string[] = [];

LINES.forEach((line, index) => {
  const n = index + 1;
  const stem = `line-${String(n).padStart(2, '0')}`;
  const raw = `voice-raw/${stem}.mp3`;
  const trimmed = `${AUDIO_DIR}/${stem}-trimmed.wav`;
  const fitted = `${AUDIO_DIR}/${stem}-fitted.wav`;
  const rawDuration = decodedSeconds(raw);
  run(['-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_duration=0:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_duration=0:start_threshold=-45dB:start_silence=0.06,areverse', '-ar', '48000', '-ac', '1', '-c:a', 'pcm_f32le', trimmed]);
  const trimmedDuration = decodedSeconds(trimmed);
  const windowDuration = line.b - line.a;
  // Keep 40 ms of breathing room at each edge. Only tempo changes; picture and captions stay fixed.
  const targetDuration = windowDuration - 0.08;
  const tempo = trimmedDuration > targetDuration ? trimmedDuration / targetDuration : 1;
  const filters = [
    tempo === 1 ? null : `atempo=${tempo.toFixed(9)}`,
    'aresample=48000',
    `apad=whole_dur=${targetDuration.toFixed(6)}`,
    `atrim=duration=${targetDuration.toFixed(6)}`,
    `volume=${line.vol}`,
  ].filter(Boolean).join(',');
  run(['-y', '-i', trimmed, '-af', filters, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', fitted]);
  const fittedDuration = decodedSeconds(fitted);
  const cueStart = line.a + 0.04;
  narrationInputs.push(fitted);
  fits.push({
    line: n,
    text: clean(line.text),
    voice: 'voice-73',
    raw,
    rawDuration: +rawDuration.toFixed(6),
    trimmedDuration: +trimmedDuration.toFixed(6),
    sourceWindow: { start: line.a, end: line.b, duration: +windowDuration.toFixed(6) },
    mixCue: { start: +cueStart.toFixed(6), end: +(cueStart + fittedDuration).toFixed(6), duration: +fittedDuration.toFixed(6) },
    tempo: +tempo.toFixed(6),
    sourceGain: line.vol,
    sourcePitch: line.pitch,
    fitted,
  });
});

const srt: { start: number; end: number; text: string }[] = [];
LINES.forEach((line) => srt.push({ start: Math.max(0, line.a - 0.1), end: Math.min(DURATION, line.b + 0.35), text: clean(line.text) }));
SFX_CAPTIONS.forEach((cue) => srt.push({ start: cue.a, end: cue.b, text: cue.text }));
srt.sort((a, b) => a.start - b.start || a.end - b.end);
const srtBody = srt.map((cue, i) => `${i + 1}\n${timestamp(cue.start)} --> ${timestamp(cue.end)}\n${cue.text}\n`).join('\n');
fs.writeFileSync('duniyar-sobcheye-boro-kosto-bangla.srt', srtBody, 'utf8');

const timeline = {
  title: 'দুনিয়ার সবচেয়ে বড় কষ্ট 💀',
  subtitles: true,
  graphics: false,
  sourceDuration: DURATION,
  outputDuration: DURATION,
  fps: FPS,
  frameCount: FRAME_COUNT,
  width: WIDTH,
  height: HEIGHT,
  aspect: '9:16',
  shots: [
    { name: 'THE HOOK', start: 0, end: 4 },
    { name: 'THE BUILD-UP', start: 4, end: 11 },
    { name: 'THE TWIST', start: 11, end: 18 },
    { name: 'THE PEAK', start: 18, end: 25 },
    { name: 'ENDING + CTA', start: 25, end: 30 },
  ],
  narration: fits,
  sfxCues: SFX_CAPTIONS,
  cta: CTA,
  policy: 'Subtitle-only revision: smaller Bangla narration/SFX captions and matching seven-cue SRT restored inside the video; top title and CTA graphics remain removed. Fixed 30.000 s picture/audio timing; voice-73 takes fitted only inside authored windows.',
};
fs.writeFileSync('work/timeline.json', JSON.stringify(timeline, null, 2));
fs.writeFileSync('work/voice-fit.json', JSON.stringify(fits, null, 2));
console.log(JSON.stringify({ fps: FPS, frameCount: FRAME_COUNT, duration: DURATION, subtitles: true, graphics: false, srtCues: srt.length, fits }, null, 2));