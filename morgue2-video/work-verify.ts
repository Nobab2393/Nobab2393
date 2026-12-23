import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { MORGUE2, SILENCE_WINDOW, morgue2Timing, MORGUE2_DEFS } from './src/lib/morgue2/story';
const errors: string[] = [];
const frames = MORGUE2.duration * 24;
const timing = morgue2Timing(MORGUE2_DEFS);
if (MORGUE2.duration !== 45) errors.push(`Duration ${MORGUE2.duration}`);
if (frames !== 1080) errors.push(`Frame count ${frames}`);
if (MORGUE2.lines.length !== 16) errors.push(`Narration lines ${MORGUE2.lines.length}`);
if (Math.abs((SILENCE_WINDOW.end - SILENCE_WINDOW.start) - 1) > 1e-9) errors.push('Reveal silence is not exactly one second');
for (let i = 0; i < MORGUE2.lines.length; i++) {
  const a = MORGUE2.lines[i];
  if (a.dur <= 0) errors.push(`${a.id}: non-positive duration`);
  if (a.start + a.dur > 43 + 1e-9) errors.push(`${a.id}: narration enters finale card`);
  if (!fs.existsSync(`voice/${a.id}.wav`)) errors.push(`${a.id}: missing source voice`);
  if (!fs.existsSync(`work/audio/voice/${a.id}.wav`)) errors.push(`${a.id}: missing processed voice`);
  if (i && a.start < MORGUE2.lines[i - 1].start + MORGUE2.lines[i - 1].dur) errors.push(`${a.id}: narration overlap`);
}
const srt = fs.readFileSync('morgue-mirror-killer-part2-bangla.srt', 'utf8').trim().split(/\n\n+/);
if (srt.length !== MORGUE2.lines.length) errors.push(`SRT cards ${srt.length}`);
srt.forEach((card, i) => {
  const lines = card.split('\n');
  if (Number(lines[0]) !== i + 1) errors.push(`SRT index ${i + 1}`);
  if (lines.slice(2).join('\n') !== MORGUE2.lines[i].text) errors.push(`SRT text mismatch ${MORGUE2.lines[i].id}`);
});
const frameMd5Path = 'work/qc/video.framemd5';
if (!fs.existsSync(frameMd5Path)) errors.push('Missing decoded frame manifest');
else {
  const frameMd5 = fs.readFileSync(frameMd5Path, 'utf8').split('\n').filter(l => l && !l.startsWith('#'));
  const hashes = new Set(frameMd5.map(l => l.split(',').pop()!.trim()));
  if (frameMd5.length !== frames) errors.push(`Decoded frames ${frameMd5.length}`);
  if (hashes.size !== frames) errors.push(`Unique frame hashes ${hashes.size}`);
}
const audio = 'work/qc/audio.framemd5';
if (!fs.existsSync(audio)) errors.push('Missing decoded audio manifest');
const loudnessLog = fs.existsSync('work/qc/final-loudness.log') ? fs.readFileSync('work/qc/final-loudness.log','utf8') : '';
const summary = loudnessLog.slice(loudnessLog.lastIndexOf('Summary:'));
const integrated = Number(summary.match(/I:\s+(-?[0-9.]+) LUFS/)?.[1]);
const lra = Number(summary.match(/LRA:\s+([0-9.]+) LU/)?.[1]);
const truePeak = Number(summary.match(/Peak:\s+(-?[0-9.]+) dBFS/)?.[1]);
if (!Number.isFinite(integrated) || !Number.isFinite(lra) || !Number.isFinite(truePeak)) errors.push('Missing final loudness measurements');
const visualEvents = fs.existsSync('work/qc/visual-events.log') ? fs.readFileSync('work/qc/visual-events.log','utf8') : '';
const blackStarts = (visualEvents.match(/black_start/g) || []).length;
const freezeStarts = (visualEvents.match(/freeze_start/g) || []).length;
if (blackStarts) errors.push(`Black intervals ${blackStarts}`);
if (freezeStarts) errors.push(`Frozen intervals ${freezeStarts}`);
if (!fs.existsSync('work/render-result.json')) errors.push('Missing browser render report');
else {
  const render = JSON.parse(fs.readFileSync('work/render-result.json','utf8'));
  if (render.frameCount !== frames || render.duration !== 45) errors.push('Browser render geometry mismatch');
  if (render.errors?.length) errors.push(`Browser errors: ${render.errors.join('; ')}`);
}
if (!fs.existsSync('work/qc/text-measure.json')) errors.push('Missing text-measure report');
else {
  const measure = JSON.parse(fs.readFileSync('work/qc/text-measure.json','utf8'));
  for (const item of measure.out) if (item.width > 1080) errors.push(`Text overflow ${item.id}: ${item.width}`);
  for (const line of measure.wraps) for (const part of line.lines) if (part.width > 1080 * 0.86 + 1) errors.push(`Subtitle overflow ${line.id}: ${part.width}`);
}
const report = {
  ok: errors.length === 0,
  errors,
  title: MORGUE2.title,
  duration: MORGUE2.duration,
  frames,
  uniqueFrames: fs.existsSync(frameMd5Path) ? new Set(fs.readFileSync(frameMd5Path,'utf8').split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split(',').pop()!.trim())).size : 0,
  resolution: '1080x1920',
  fps: 24,
  naturalSpeechSeconds: +timing.naturalSpeech.toFixed(3),
  naturalTotalSeconds: +timing.naturalDuration.toFixed(3),
  uniformTempo: +timing.tempo.toFixed(4),
  timingScale: +timing.scale.toFixed(4),
  exactRevealSilence: { start: SILENCE_WINDOW.start, end: SILENCE_WINDOW.end, duration: SILENCE_WINDOW.end - SILENCE_WINDOW.start, sampleCount: Math.round((SILENCE_WINDOW.end - SILENCE_WINDOW.start) * 48000) },
  narrationClips: MORGUE2.lines.map(l => ({ id: l.id, start: +l.start.toFixed(4), duration: +l.dur.toFixed(4), end: +(l.start+l.dur).toFixed(4) })),
  sfxEvents: MORGUE2.sfx.length,
  sfxTypes: [...new Set(MORGUE2.sfx.map(e => e.type))],
  srtCards: srt.length,
  blackIntervals: blackStarts,
  frozenIntervals: freezeStarts,
  integratedLoudnessLUFS: integrated,
  loudnessRangeLU: lra,
  truePeakDBFS: truePeak,
};
fs.mkdirSync('work/qc', { recursive: true });
fs.writeFileSync('work/qc/verification.json', JSON.stringify(report, null, 2));
console.log(report);
if (errors.length) process.exitCode = 1;
