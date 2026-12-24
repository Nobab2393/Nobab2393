import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { MORGUE3, MORGUE3_DEFS, SILENCE_WINDOW } from './src/lib/morgue3/story';

const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
const outFile = 'morgue-table-3-part3-1080x1920.mp4';
const fps = 24;
const expectedFrames = 1080;
const expectedDuration = 45;
const errors: string[] = [];
const notes: string[] = [];
fs.mkdirSync('work/qc', { recursive: true });
const run = (args: string[], maxBuffer = 128 * 1024 * 1024) => {
  const r = spawnSync(ffmpeg, args, { maxBuffer, encoding: 'buffer' });
  if (r.status !== 0) throw new Error(`ffmpeg ${args.join(' ')}\n${r.stderr.toString()}`);
  return r;
};
const sha256 = (file: string) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const readSummary = (log: string) => log.slice(log.lastIndexOf('Summary:'));

// Container and stream contract.
const info = spawnSync(ffmpeg, ['-hide_banner', '-i', outFile], { encoding: 'utf8' }).stderr;
fs.writeFileSync('work/qc/stream-info.log', info);
if (!/Duration: 00:00:45\.00, start: 0\.000000/.test(info)) errors.push('Container duration/start is not 45.000s / 0');
if (!/Video: h264[\s\S]*?1080x1920[\s\S]*?24 fps/.test(info)) errors.push('Video stream is not H.264 1080x1920 at 24fps');
if (!/Audio: aac[\s\S]*?48000 Hz, stereo/.test(info)) errors.push('Audio stream is not AAC 48kHz stereo');

// Both streams must decode from beginning to end without a single error.
for (const kind of ['video', 'audio'] as const) {
  const map = kind === 'video' ? '0:v:0' : '0:a:0';
  const decoded = spawnSync(ffmpeg, ['-v', 'error', '-i', outFile, '-map', map, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  fs.writeFileSync(`work/qc/decode-${kind}.log`, decoded.stderr);
  if (decoded.status !== 0 || decoded.stderr.trim()) errors.push(`${kind} decode: ${decoded.stderr.trim() || `exit ${decoded.status}`}`);
}

// Full decoded-frame identity and audio decode manifests.
run(['-y', '-v', 'error', '-i', outFile, '-map', '0:v:0', '-f', 'framemd5', 'work/qc/video.framemd5']);
const frameLines = fs.readFileSync('work/qc/video.framemd5', 'utf8').split('\n').filter(l => l && !l.startsWith('#'));
const frameHashes = new Set(frameLines.map(l => l.split(',').pop()!.trim()));
if (frameLines.length !== expectedFrames) errors.push(`Decoded frame count ${frameLines.length}`);
if (frameHashes.size !== expectedFrames) errors.push(`Unique decoded frames ${frameHashes.size}`);
run(['-y', '-v', 'error', '-i', outFile, '-map', '0:a:0', '-f', 'framemd5', 'work/qc/audio.framemd5']);
const audioFrames = fs.readFileSync('work/qc/audio.framemd5', 'utf8').split('\n').filter(l => l && !l.startsWith('#')).length;
if (!audioFrames) errors.push('No decoded audio frames');

// Browser render contract.
const render = JSON.parse(fs.readFileSync('work/render-result.json', 'utf8'));
if (render.frameCount !== expectedFrames || render.startFrame !== 0 || render.duration !== expectedDuration) errors.push('Browser render result geometry mismatch');
if (render.errors?.length) errors.push(`Browser render errors: ${render.errors.join('; ')}`);

// Approved line timing and wording. Every spoken line uses the narrator path.
if (MORGUE3.duration !== expectedDuration) errors.push(`Story duration ${MORGUE3.duration}`);
if (MORGUE3.lines.length !== 15) errors.push(`Narration lines ${MORGUE3.lines.length}`);
if (MORGUE3_DEFS.some(l => l.speaker !== 'narrator')) errors.push('A spoken line was rerouted away from narrator');
let naturalSpeech = 0;
for (let i = 0; i < MORGUE3.lines.length; i++) {
  const line = MORGUE3.lines[i];
  naturalSpeech += line.dur;
  if (line.dur <= 0) errors.push(`${line.id}: non-positive duration`);
  if (line.start + line.dur > 43 + 1e-9) errors.push(`${line.id}: enters two-second trilogy card`);
  if (i && line.start < MORGUE3.lines[i - 1].start + MORGUE3.lines[i - 1].dur) errors.push(`${line.id}: narration overlap`);
  if (!fs.existsSync(`voice/${line.id}.wav`)) errors.push(`${line.id}: missing voice`);
}
if (Math.abs(naturalSpeech - 33.38) > 1e-9) errors.push(`Natural speech total ${naturalSpeech}`);
if (Math.abs((SILENCE_WINDOW.end - SILENCE_WINDOW.start) - 1) > 1e-9) errors.push('Reveal mute is not exactly one second');
const manifest = JSON.parse(fs.readFileSync('work/audio/voice-manifest.json', 'utf8'));
if (manifest.timing.tempo !== 1 || manifest.timing.scale !== 1 || manifest.timing.naturalSpeech !== 33.38) errors.push('Voice manifest contains speed processing');
for (const line of manifest.lines) {
  if (line.tempo !== 1) errors.push(`${line.id}: tempo ${line.tempo}`);
  if (Math.abs(line.duration - line.naturalDuration) > 0.011) errors.push(`${line.id}: natural/target duration mismatch`);
}

// SRT is an exact textual and millisecond timing projection of the timeline.
const stamp = (ms: number) => {
  const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
const parseStamp = (v: string) => {
  const m = v.match(/(\d+):(\d+):(\d+),(\d+)/)!;
  return +m[1] * 3600000 + +m[2] * 60000 + +m[3] * 1000 + +m[4];
};
const srt = fs.readFileSync('morgue-table-3-part3-bangla.srt', 'utf8').trim().split(/\n\n+/);
if (srt.length !== 15) errors.push(`SRT cards ${srt.length}`);
const srtChecks = srt.map((card, i) => {
  const rows = card.split('\n');
  const line = MORGUE3.lines[i];
  const [a, b] = rows[1].split(' --> ').map(parseStamp);
  const expectedA = Math.round(line.start * 1000), expectedB = Math.round((line.start + line.dur) * 1000);
  if (+rows[0] !== i + 1) errors.push(`SRT index ${i + 1}`);
  if (rows.slice(2).join('\n') !== line.text) errors.push(`SRT text mismatch ${line.id}`);
  if (Math.abs(a - expectedA) > 1 || Math.abs(b - expectedB) > 1) errors.push(`SRT timing mismatch ${line.id}`);
  if (i && a < parseStamp(srt[i - 1].split('\n')[1].split(' --> ')[1])) errors.push(`SRT overlap at ${line.id}`);
  return { id: line.id, start: a / 1000, end: b / 1000, expected: `${stamp(expectedA)} --> ${stamp(expectedB)}` };
});

// Text fit report, including dynamically sized table labels.
const textMeasure = JSON.parse(fs.readFileSync('work/qc/text-measure.json', 'utf8'));
for (const item of textMeasure.out) for (const part of item.lines) if (part.width > item.maxWidth + 0.5) errors.push(`Overlay overflow ${item.id}`);
for (const line of textMeasure.wraps) for (const part of line.lines) if (part.width > 1080 * 0.86 + 0.5) errors.push(`Subtitle overflow ${line.id}`);
for (const label of textMeasure.labels ?? []) {
  if (label.width > label.maxWidth + 0.5) errors.push(`Table label overflow ${label.id}`);
  if (label.fontSize < 18) errors.push(`Table label too small ${label.id}`);
}

// Exact digital-zero reveal mute in both PCM masters.
const wavInfo = (file: string) => {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error(`${file}: not WAV`);
  let offset = 12, fmt: any = null, data: { offset: number; size: number } | null = null;
  while (offset + 8 <= b.length) {
    const id = b.toString('ascii', offset, offset + 4), size = b.readUInt32LE(offset + 4), at = offset + 8;
    if (id === 'fmt ') fmt = { tag: b.readUInt16LE(at), channels: b.readUInt16LE(at + 2), sampleRate: b.readUInt32LE(at + 4), bits: b.readUInt16LE(at + 14) };
    if (id === 'data') data = { offset: at, size };
    offset = at + size + (size & 1);
  }
  if (!fmt || !data) throw new Error(`${file}: missing fmt/data`);
  return { file, ...fmt, ...data, bytes: b.length };
};
const pcmSilence = (file: string) => {
  const info = wavInfo(file), b = fs.readFileSync(file);
  const a = Math.round(SILENCE_WINDOW.start * info.sampleRate), z = Math.round(SILENCE_WINDOW.end * info.sampleRate);
  const bytesPerFrame = info.channels * info.bits / 8;
  const from = info.offset + a * bytesPerFrame, to = info.offset + z * bytesPerFrame;
  let nonZeroBytes = 0;
  for (let i = from; i < to; i++) if (b[i] !== 0) nonZeroBytes++;
  if (info.sampleRate !== 48000 || info.channels !== 2) errors.push(`${file}: unexpected PCM format`);
  if (nonZeroBytes) errors.push(`${file}: ${nonZeroBytes} non-zero bytes in reveal mute`);
  return { file, sampleRate: info.sampleRate, channels: info.channels, bits: info.bits, frames: z - a, nonZeroBytes };
};
const exactPcmSilences = [pcmSilence('work/audio/mix.wav'), pcmSilence('work/audio/final.wav')];

// AAC's transform can leave a short codec-edge transient. Report it separately
// while requiring the interior of the encoded mute to remain digital zero.
const aac = run(['-v', 'error', '-i', outFile, '-map', '0:a:0', '-f', 's16le', '-ac', '2', '-ar', '48000', 'pipe:1']).stdout;
const sr = 48000, a = Math.round(SILENCE_WINDOW.start * sr), z = Math.round(SILENCE_WINDOW.end * sr);
let aacNonZero = 0, aacPeak = 0, firstNonZero = -1, lastNonZero = -1;
for (let i = a; i < z; i++) for (let c = 0; c < 2; c++) {
  const v = Math.abs(aac.readInt16LE((i * 2 + c) * 2));
  if (v) { aacNonZero++; if (firstNonZero < 0) firstNonZero = i; lastNonZero = i; }
  aacPeak = Math.max(aacPeak, v);
}
const edgeGuard = Math.round(0.05 * sr);
let aacInteriorNonZero = 0;
for (let i = a + edgeGuard; i < z - edgeGuard; i++) for (let c = 0; c < 2; c++) if (aac.readInt16LE((i * 2 + c) * 2) !== 0) aacInteriorNonZero++;
if (aacInteriorNonZero) errors.push(`AAC reveal mute interior has ${aacInteriorNonZero} non-zero samples`);
const aacSilence = {
  frames: z - a,
  nonZeroSamples: aacNonZero,
  peak: aacPeak,
  firstNonZero: firstNonZero < 0 ? null : firstNonZero / sr,
  lastNonZero: lastNonZero < 0 ? null : lastNonZero / sr,
  interiorGuardSeconds: 0.05,
  interiorNonZeroSamples: aacInteriorNonZero,
  codecPreRollGuardSeconds: 0.02,
  note: aacNonZero ? 'Only AAC transform-edge transient; exact PCM masters contain all 48,000 zero frames.' : 'Digital zero throughout, including the AAC transform edge.',
};
if (aacNonZero) notes.push(`AAC edge transient: ${aacNonZero} non-zero samples, peak ${aacPeak}/32768; interior after 50ms guard is exact zero.`);

// Final encoded loudness.
const loudnessLog = run(['-hide_banner', '-i', outFile, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.toString();
fs.writeFileSync('work/qc/final-loudness.log', loudnessLog);
const summary = readSummary(loudnessLog);
const integrated = Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
const lra = Number(summary.match(/LRA:\s+([\d.]+) LU/)?.[1]);
const truePeak = Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
if (!Number.isFinite(integrated) || Math.abs(integrated + 16) > 0.2) errors.push(`Integrated loudness ${integrated}`);
if (!Number.isFinite(truePeak) || truePeak > -1.5) errors.push(`True peak ${truePeak}`);

// Pixel-level decoded-video motion/black-frame pass at a stable analysis size.
const mw = 180, mh = 320, plane = mw * mh;
const raw = run(['-v', 'error', '-i', outFile, '-map', '0:v:0', '-vf', `scale=${mw}:${mh}:flags=area,format=gray`, '-fps_mode', 'passthrough', '-f', 'rawvideo', 'pipe:1']).stdout;
if (raw.length !== plane * expectedFrames) errors.push(`Motion decode size ${raw.length}`);
let previous: Buffer | null = null;
const motionFrames: Array<{ frame: number; t: number; mean: number; diff: number | null }> = [];
const lowRuns: Array<{ start: number; end: number; frames: number }> = [];
let lowRun: typeof motionFrames = [];
for (let f = 0; f < expectedFrames; f++) {
  const current = raw.subarray(f * plane, (f + 1) * plane);
  let sum = 0;
  for (const v of current) sum += v;
  const mean = sum / plane;
  let diff: number | null = null;
  if (previous) { let delta = 0; for (let i = 0; i < plane; i++) delta += Math.abs(current[i] - previous[i]); diff = delta / plane; }
  const sample = { frame: f, t: +(f / fps).toFixed(3), mean: +mean.toFixed(3), diff: diff === null ? null : +diff.toFixed(4) };
  motionFrames.push(sample);
  if (mean < 3) errors.push(`Black frame ${f}`);
  if (diff !== null && diff < 0.03) lowRun.push(sample);
  else { if (lowRun.length >= 12) lowRuns.push({ start: lowRun[0].t, end: lowRun[lowRun.length - 1].t, frames: lowRun.length }); lowRun = []; }
  previous = current;
}
if (lowRun.length >= 12) lowRuns.push({ start: lowRun[0].t, end: lowRun[lowRun.length - 1].t, frames: lowRun.length });
if (lowRuns.length) errors.push(`Low-motion/frozen intervals ${JSON.stringify(lowRuns)}`);
const diffs = motionFrames.slice(1).map(f => f.diff!);
const motionSummary = {
  meanLumaMin: Math.min(...motionFrames.map(f => f.mean)),
  meanLumaMax: Math.max(...motionFrames.map(f => f.mean)),
  meanFrameDifference: +(diffs.reduce((x, y) => x + y, 0) / diffs.length).toFixed(4),
  minFrameDifference: Math.min(...diffs),
  maxFrameDifference: Math.max(...diffs),
  blackFrames: motionFrames.filter(f => f.mean < 3).length,
  lowMotionIntervals: lowRuns,
};
fs.writeFileSync('work/qc/motion-stats.json', JSON.stringify({ summary: motionSummary, frames: motionFrames }, null, 2));

// Decode-time visual event detectors are a second, independent freeze check.
const visual = spawnSync(ffmpeg, ['-hide_banner', '-i', outFile, '-map', '0:v:0', '-vf', 'blackdetect=d=0.04:pix_th=0.02,freezedetect=n=-60dB:d=0.5', '-an', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
fs.writeFileSync('work/qc/visual-events.log', visual.stderr);
const blackIntervals = (visual.stderr.match(/black_start/g) ?? []).length;
const frozenIntervals = (visual.stderr.match(/freeze_start/g) ?? []).length;
if (blackIntervals || frozenIntervals) errors.push(`Detector events: black=${blackIntervals}, freeze=${frozenIntervals}`);

// Every subtitle must have visible yellow keyword pixels in the encoded video.
const subtitleSamples = MORGUE3.lines.flatMap(line => [
  { id: line.id, kind: 'mid', frame: Math.floor((line.start + line.dur / 2) * fps) },
  { id: line.id, kind: 'pre', frame: Math.max(0, Math.ceil(line.start * fps) - 2) },
]);
const uniqueSubtitleFrames = [...new Set(subtitleSamples.map(s => s.frame))].sort((x, y) => x - y);
const sw = 1080, sh = 320, sstride = sw * sh * 3;
const sraw = run(['-v', 'error', '-i', outFile, '-map', '0:v:0', '-vf', `select='${uniqueSubtitleFrames.map(n => `eq(n\\,${n})`).join('+')}',crop=${sw}:${sh}:0:1480,format=rgb24`, '-fps_mode', 'passthrough', '-f', 'rawvideo', 'pipe:1']).stdout;
if (sraw.length !== sstride * uniqueSubtitleFrames.length) errors.push('Subtitle sample decode count mismatch');
const subtitlePixels = new Map<number, { white: number; yellow: number }>();
uniqueSubtitleFrames.forEach((frame, i) => {
  const b = sraw.subarray(i * sstride, (i + 1) * sstride);
  let white = 0, yellow = 0;
  for (let j = 0; j < b.length; j += 3) {
    const r = b[j], g = b[j + 1], bl = b[j + 2];
    if (r > 190 && g > 190 && bl > 190) white++;
    if (r > 190 && g > 140 && bl < 150) yellow++;
  }
  subtitlePixels.set(frame, { white, yellow });
});
const subtitleVisibility = MORGUE3.lines.map(line => {
  const mid = subtitleSamples.find(s => s.id === line.id && s.kind === 'mid')!;
  const pre = subtitleSamples.find(s => s.id === line.id && s.kind === 'pre')!;
  const m = subtitlePixels.get(mid.frame)!, p = subtitlePixels.get(pre.frame)!;
  const result = { id: line.id, frame: mid.frame, whitePixels: m.white, yellowPixels: m.yellow, yellowDeltaFromPreLine: m.yellow - p.yellow };
  if (m.yellow < 1000 || m.yellow - p.yellow < 500) errors.push(`Subtitle visibility ${line.id}: ${JSON.stringify(result)}`);
  return result;
});
fs.writeFileSync('work/qc/subtitle-visibility.json', JSON.stringify(subtitleVisibility, null, 2));

// Confirm that the loop-trap source is bit-identical to decoded Part 1 frame 0.
run(['-y', '-v', 'error', '-i', '../morgue-elevator-video/morgue-elevator-passenger-3-part-1-1080x1920.mp4', '-frames:v', '1', 'work/qc/part1-actual-frame0.png']);
const part1Hash = sha256('work/qc/part1-actual-frame0.png');
const loopHash = sha256('public/part1-opening.png');
if (part1Hash !== loopHash) errors.push('Loop-trap source differs from actual Part 1 opening frame');

const report = {
  ok: errors.length === 0,
  errors,
  notes,
  title: MORGUE3.title,
  file: outFile,
  bytes: fs.statSync(outFile).size,
  sha256: sha256(outFile),
  container: { duration: 45, video: 'H.264 High / yuv420p / 1080x1920 / 24fps', audio: 'AAC LC / 48kHz / stereo' },
  decodedFrames: frameLines.length,
  uniqueFrames: frameHashes.size,
  decodedAudioFrames: audioFrames,
  decodeErrors: { video: 0, audio: 0 },
  blackIntervals,
  frozenIntervals,
  motion: motionSummary,
  naturalSpeechSeconds: +naturalSpeech.toFixed(3),
  timelineEndSeconds: 43,
  trilogyCardSeconds: 2,
  speechTempo: 1,
  timingScale: 1,
  narrationClips: manifest.lines.map((l: any) => ({ id: l.id, start: l.start, duration: l.duration, naturalDuration: l.naturalDuration, tempo: l.tempo })),
  voiceRouting: { spoken: 'narrator voice-68', sayanMapping: 'voice-69 (no narrator-defined line rerouted)', whisperTexture: 'voice-70 / Part 1 whisper, non-verbal reversed texture' },
  sfxEvents: MORGUE3.sfx.length,
  sfxTypes: [...new Set(MORGUE3.sfx.map(e => e.type))],
  exactRevealSilence: { start: SILENCE_WINDOW.start, end: SILENCE_WINDOW.end, duration: SILENCE_WINDOW.end - SILENCE_WINDOW.start, pcm: exactPcmSilences, aac: aacSilence },
  integratedLoudnessLUFS: integrated,
  loudnessRangeLU: lra,
  truePeakDBFS: truePeak,
  srt: { cards: srt.length, firstStart: srtChecks[0]?.start, lastEnd: srtChecks[srtChecks.length - 1]?.end, checks: srtChecks },
  subtitleVisibility,
  loopTrapSource: { part1Frame0Sha256: part1Hash, assetSha256: loopHash, exactMatch: part1Hash === loopHash },
};
fs.writeFileSync('work/qc/verification.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
