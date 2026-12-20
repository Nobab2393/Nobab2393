import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ffprobe from 'ffprobe-static';

const file = 'doomsday-mukhosher-pechoner-ishshor-1080x1920.mp4';
const ffmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const run = (bin, args, opts = {}) => spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
const probe = (args) => JSON.parse(run(ffprobe.path, ['-v', 'error', ...args, '-of', 'json', file]).stdout);
const report = { file, checks: {}, warnings: [] };
const check = (name, ok, detail) => { report.checks[name] = { pass: !!ok, detail }; if (!ok) report.warnings.push(`${name}: ${detail}`); };

const vp = probe(['-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_read_frames,pix_fmt', '-show_entries', 'format=duration,size']);
const ap = probe(['-select_streams', 'a:0', '-show_entries', 'stream=codec_name,sample_rate,channels,channel_layout', '-show_entries', 'format=duration']);
const vs = vp.streams[0];
const as = ap.streams[0];
const duration = Number(vp.format.duration);
check('container.duration', Math.abs(duration - 90) < 0.04, duration);
check('video.codec', vs.codec_name === 'h264', vs.codec_name);
check('video.dimensions', vs.width === 1080 && vs.height === 1920, `${vs.width}x${vs.height}`);
check('video.fps', vs.r_frame_rate === '24/1', vs.r_frame_rate);
check('video.frameCount', Number(vs.nb_read_frames) === 2160, vs.nb_read_frames);
check('video.pixelFormat', vs.pix_fmt === 'yuv420p', vs.pix_fmt);
check('audio.codec', as.codec_name === 'aac', as.codec_name);
check('audio.layout', Number(as.sample_rate) === 48000 && as.channels === 2, `${as.sample_rate} Hz, ${as.channels} channels`);
check('audio.duration', Math.abs(Number(ap.format.duration) - 90) < 0.08, ap.format.duration);

const decode = run(ffmpeg, ['-v', 'error', '-i', file, '-f', 'null', '-']);
check('decode.full', decode.status === 0 && !decode.stderr.trim(), decode.stderr.trim() || 'audio+video decode clean');

const motionRaw = run(ffmpeg, ['-v', 'error', '-i', file, '-map', '0:v:0', '-vf', 'scale=16:16', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], { encoding: 'buffer' }).stdout;
const frameBytes = 256;
const frames = Math.floor(motionRaw.length / frameBytes);
let motionSum = 0;
let motionMax = 0;
let staticAdjacent = 0;
let nonBlackFrames = 0;
let prevMean = -1;
for (let f = 0; f < frames; f++) {
  const slice = motionRaw.subarray(f * frameBytes, (f + 1) * frameBytes);
  let sum = 0;
  for (const v of slice) sum += v;
  const mean = sum / frameBytes;
  if (mean > 3) nonBlackFrames++;
  if (f > 0) {
    let diff = 0;
    const prev = motionRaw.subarray((f - 1) * frameBytes, f * frameBytes);
    for (let i = 0; i < frameBytes; i++) diff += Math.abs(slice[i] - prev[i]);
    const md = diff / frameBytes;
    motionSum += md;
    motionMax = Math.max(motionMax, md);
    if (md < 0.02) staticAdjacent++;
  }
  prevMean = mean;
}
check('motion.framesDecoded', frames === 2160, frames);
check('motion.nonStatic', motionMax > 2 && motionSum / Math.max(1, frames - 1) > 0.1, { mean: motionSum / Math.max(1, frames - 1), max: motionMax, staticAdjacent });
check('motion.nonBlackCoverage', nonBlackFrames > 2050, nonBlackFrames);

const lastFrame = run(ffmpeg, ['-v', 'error', '-sseof', '-0.04', '-i', file, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { encoding: 'buffer' }).stdout;
let lastMean = 0;
let lastMax = 0;
for (const v of lastFrame) { lastMean += v; lastMax = Math.max(lastMax, v); }
lastMean /= Math.max(1, lastFrame.length);
check('loop.lastFrameBlack', lastMean < 0.1 && lastMax === 0, { mean: lastMean, max: lastMax });

const ebur = run(ffmpeg, ['-hide_banner', '-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
const integrated = Number((ebur.match(/Integrated loudness:\s*I:\s*(-?[\d.]+) LUFS/) || [])[1]);
const truePeak = Number((ebur.match(/Peak:\s*(-?[\d.]+) dBFS/) || [])[1]);
check('audio.loudness', integrated > -18 && integrated < -14, `${integrated} LUFS`);
check('audio.truePeak', truePeak <= -1.4 && truePeak > -4, `${truePeak} dBFS`);

const audio = run(ffmpeg, ['-v', 'error', '-i', file, '-map', '0:a:0', '-f', 's16le', '-ac', '2', '-ar', '48000', '-'], { encoding: 'buffer' }).stdout;
let peak = 0;
for (let i = 0; i < audio.length; i += 2) peak = Math.max(peak, Math.abs(audio.readInt16LE(i)));
const rmsBetween = (a, b) => {
  const start = Math.floor(a * 48000) * 4;
  const end = Math.floor(b * 48000) * 4;
  let sum = 0;
  let n = 0;
  for (let i = start; i < Math.min(end, audio.length); i += 2) { const v = audio.readInt16LE(i); sum += v * v; n++; }
  return 20 * Math.log10(Math.sqrt(sum / Math.max(1, n)) / 32768);
};
const vacuum = rmsBetween(27.96, 28.44);
const heartbeat = rmsBetween(28.45, 29.1);
check('audio.sampleCount', audio.length === 90 * 48000 * 2 * 2, audio.length);
check('audio.peakBelowFullScale', peak > 1000 && peak < 32767, peak);
check('sfx.vacuumSilence', vacuum < -60, `${vacuum.toFixed(2)} dBFS RMS`);
check('sfx.heartbeatAfterVacuum', heartbeat > -30, `${heartbeat.toFixed(2)} dBFS RMS`);

const manifest = JSON.parse(fs.readFileSync('work/voice/manifest.json', 'utf8'));
let overlaps = [];
let overrun = [];
let previousEnd = 0;
let lastEnd = 0;
for (const row of manifest) {
  const info = JSON.parse(run(ffprobe.path, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', row.file]).stdout);
  const actual = Number(info.format.duration);
  const start = row.t0 + 0.035;
  const end = start + actual;
  if (start < previousEnd - 0.002) overlaps.push(`${row.id} starts ${start.toFixed(3)} before ${previousEnd.toFixed(3)}`);
  if (end > row.t1 + 0.06) overrun.push(`${row.id} ends ${end.toFixed(3)} after ${row.t1}`);
  previousEnd = end;
  lastEnd = end;
}
check('voice.windows', manifest.length === 12 && lastEnd < 90, { clips: manifest.length, lastActualEnd: lastEnd });
check('voice.noTimelineOverlap', overlaps.length === 0, overlaps);
check('voice.insideCueWindows', overrun.length === 0, overrun);

const srt = fs.readFileSync('doomsday-bangla.srt', 'utf8');
const cards = (srt.match(/^\d+$/gm) || []).length;
check('subtitles.cards', cards === 80, cards);
check('subtitles.noMarkup', !srt.includes('[[') && !srt.includes(']]'), 'no internal keyword markup');
check('subtitles.finalCue', srt.includes('00:01:29,460 --> 00:01:29,950'), srt.trim().split('\n').slice(-3).join(' | '));

const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
report.summary = {
  bytes: fs.statSync(file).size,
  sha256: hash,
  duration,
  video: `${vs.codec_name} ${vs.width}x${vs.height} ${vs.r_frame_rate} ${vs.nb_read_frames} frames`,
  audio: `${as.codec_name} ${as.sample_rate} Hz ${as.channel_layout}`,
  loudnessLUFS: integrated,
  truePeakDBFS: truePeak,
  samplePeak: peak,
  vacuumRMSdBFS: +vacuum.toFixed(2),
  heartbeatRMSdBFS: +heartbeat.toFixed(2),
  motionMean: +(motionSum / Math.max(1, frames - 1)).toFixed(3),
  motionMax: +motionMax.toFixed(3),
  nonBlackFrames,
  staticAdjacentFrames: staticAdjacent,
  lastFrameMean: +lastMean.toFixed(4),
  srtCards: cards,
};
report.pass = Object.values(report.checks).every((c) => c.pass);
fs.writeFileSync('qc-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary, null, 2));
console.log('PASS', report.pass, 'warnings', report.warnings);
if (!report.pass) process.exitCode = 2;