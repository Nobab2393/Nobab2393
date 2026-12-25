import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { FF } from './scripts/ffmpeg-path.mjs';
const { narration } = JSON.parse(fs.readFileSync('work/timeline.json', 'utf8'));
const LINES = narration.map((line) => ({ a: line.sourceWindow.start, b: line.sourceWindow.end, vol: line.sourceGain }));

const MASTER_WAV = 'work/audio/master-48k-stereo.wav';
const PREMIX_WAV = 'work/audio/premix-48k-stereo.wav';
const SILENT_VIDEO = 'work/duniyar-sobcheye-boro-kosto-silent.mp4';
const OUTPUT = 'duniyar-sobcheye-boro-kosto-30s-60fps-1080x1920.mp4';
function run(args, capture = false) {
  const r = spawnSync(FF, ['-hide_banner', ...args], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`ffmpeg ${args.join(' ')}\n${r.stderr}`);
  return capture ? `${r.stdout}\n${r.stderr}` : r.stderr;
}
const inputs = ['-i', 'work/audio/source-sound-design-31s.wav'];
LINES.forEach((_, i) => inputs.push('-i', `work/audio/line-${String(i + 1).padStart(2, '0')}-fitted.wav`));
const filters = ['[0:a]atrim=start=0.12:duration=30,asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo[sfx]'];
const mixLabels = ['[sfx]'];
LINES.forEach((line, i) => {
  const delay = Math.round((line.a + 0.04) * 1000);
  const label = `[v${i + 1}]`;
  filters.push(`[${i + 1}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay=${delay}:all=1${label}`);
  mixLabels.push(label);
});
filters.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:normalize=0:duration=longest,atrim=duration=30,asetpts=PTS-STARTPTS[mix]`);
run(['-y', '-loglevel', 'warning', ...inputs, '-filter_complex', filters.join(';'), '-map', '[mix]', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le', PREMIX_WAV]);

const measure = run(['-i', PREMIX_WAV, '-af', 'loudnorm=I=-16:TP=-2.5:LRA=11:print_format=json', '-f', 'null', '-'], true);
const jsonStart = measure.lastIndexOf('{');
const jsonEnd = measure.lastIndexOf('}');
if (jsonStart < 0 || jsonEnd < jsonStart) throw new Error(`loudnorm measurement missing:\n${measure}`);
const measured = JSON.parse(measure.slice(jsonStart, jsonEnd + 1));
const loudnorm = [
  'loudnorm=I=-16:TP=-2.5:LRA=11',
  `measured_I=${measured.input_i}`,
  `measured_TP=${measured.input_tp}`,
  `measured_LRA=${measured.input_lra}`,
  `measured_thresh=${measured.input_thresh}`,
  `offset=${measured.target_offset}`,
  'linear=true',
  'print_format=summary',
].join(':');
run(['-y', '-loglevel', 'warning', '-i', PREMIX_WAV, '-af', loudnorm, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s24le', MASTER_WAV]);
run([
  '-y', '-loglevel', 'warning',
  '-i', SILENT_VIDEO, '-i', MASTER_WAV,
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'copy', '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
  '-t', '30', '-movflags', '+faststart',
  '-metadata', 'title=দুনিয়ার সবচেয়ে বড় কষ্ট 💀',
  '-metadata', 'comment=30.000 s · 1800 frames · 60 fps · 1080×1920 · voice-73 · full source synthesized sound design',
  OUTPUT,
]);
const verify = run(['-i', OUTPUT, '-map', '0:v:0', '-f', 'null', '-', '-map', '0:a:0', '-f', 'null', '-'], true);
const report = { output: OUTPUT, bytes: fs.statSync(OUTPUT).size, measured, loudnorm, premix: PREMIX_WAV, master: MASTER_WAV, decode: verify.split('\n').filter((line) => /Stream|Duration|Input|Output/.test(line)).slice(0, 20) };
fs.writeFileSync('work/mux-result.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));