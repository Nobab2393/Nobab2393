import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
const input = 'work/audio/mix.wav';
const output = 'work/audio/final.wav';
const timing = JSON.parse(fs.readFileSync('work/audio/timing.json', 'utf8'));
const run = (args) => spawnSync(ffmpeg, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
// Transparent peak control, then one linear loudness pass. No narration tempo
// processing exists anywhere in this project.
const pre = run(['-y','-hide_banner','-loglevel','warning','-i',input,'-af','highpass=f=35,alimiter=limit=0.7:level=false:attack=5:release=70,aresample=48000','-ac','2','-ar','48000','-c:a','pcm_s24le','-t','45','work/audio/pre-master.wav']);
if (pre.status) { console.error(pre.stderr); process.exit(pre.status ?? 1); }
const first = run(['-hide_banner','-i','work/audio/pre-master.wav','-af','loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json','-f','null','-']);
const text = first.stderr;
const m = text.match(/\{\s*"input_i"[\s\S]*?\}/);
if (!m) { console.error(text.slice(-4000)); process.exit(1); }
const measured = JSON.parse(m[0]);
const af = `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true:print_format=summary`;
const second = run(['-y','-hide_banner','-loglevel','warning','-i','work/audio/pre-master.wav','-af',af,'-ac','2','-ar','48000','-c:a','pcm_s24le','-t','45',output]);
if (second.status) { console.error(second.stderr); process.exit(second.status ?? 1); }
// Restore the exact scripted one-second digital-zero reveal silence after the
// loudness and limiter stages, which can otherwise leave filter tails.
const a = Number(timing.silence.start).toFixed(6);
const b = Number(timing.silence.end).toFixed(6);
const clean = run(['-y','-hide_banner','-loglevel','warning','-i',output,'-af',`volume=enable='between(t,${a},${b})':volume=0`,'-ac','2','-ar','48000','-c:a','pcm_s24le','-t','45','work/audio/final-clean.wav']);
if (clean.status) { console.error(clean.stderr); process.exit(clean.status ?? 1); }
fs.renameSync('work/audio/final-clean.wav', output);
// FFmpeg's volume automation ramps at an enable boundary. Replace the whole
// scripted interval at sample level so the delivered PCM master has an exact
// digital-zero reveal mute rather than a short fade or filter tail.
const pcm = fs.readFileSync(output);
if (pcm.toString('ascii', 0, 4) !== 'RIFF' || pcm.toString('ascii', 8, 12) !== 'WAVE') throw new Error('Master is not RIFF/WAVE');
let chunk = 12, fmt = null, data = null;
while (chunk + 8 <= pcm.length) {
  const id = pcm.toString('ascii', chunk, chunk + 4);
  const size = pcm.readUInt32LE(chunk + 4), at = chunk + 8;
  if (id === 'fmt ') fmt = { channels: pcm.readUInt16LE(at + 2), sampleRate: pcm.readUInt32LE(at + 4), bits: pcm.readUInt16LE(at + 14) };
  if (id === 'data') data = { offset: at, size };
  chunk = at + size + (size & 1);
}
if (!fmt || !data || fmt.sampleRate !== 48000 || fmt.channels !== 2 || fmt.bits % 8) throw new Error('Unexpected final PCM format');
const bytesPerFrame = fmt.channels * fmt.bits / 8;
const muteA = Math.round(Number(timing.silence.start) * fmt.sampleRate);
const muteB = Math.round(Number(timing.silence.end) * fmt.sampleRate);
pcm.fill(0, data.offset + muteA * bytesPerFrame, data.offset + muteB * bytesPerFrame);
fs.writeFileSync(output, pcm);
// Mux-only codec guard: a 20ms pre-roll on the zeroed interval prevents AAC's
// transform window from leaking the preceding sound into the encoded mute.
// final.wav itself remains the exact one-second (48,000-frame) master.
const codecGuard = Buffer.from(pcm);
const guardA = Math.max(0, muteA - Math.round(0.02 * fmt.sampleRate));
codecGuard.fill(0, data.offset + guardA * bytesPerFrame, data.offset + muteB * bytesPerFrame);
fs.writeFileSync('work/audio/final-aac.wav', codecGuard);
const measure = run(['-hide_banner','-i',output,'-af','ebur128=peak=true','-f','null','-']);
const lines = measure.stderr.split('\n');
const summary = lines.slice(lines.findIndex(l => l.includes('Summary:'))).join('\n');
fs.writeFileSync('work/audio/loudness.json', JSON.stringify({ measured, filter: af, silence: timing.silence, summary }, null, 2));
console.log(summary);
