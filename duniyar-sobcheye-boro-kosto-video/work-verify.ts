import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { FF } from './scripts/ffmpeg-path.mjs';

const FILE = 'duniyar-sobcheye-boro-kosto-30s-60fps-1080x1920.mp4';
const SRT = 'duniyar-sobcheye-boro-kosto-bangla.srt';
const timeline = JSON.parse(fs.readFileSync('work/timeline.json', 'utf8'));
const checks: { name: string; pass: boolean; detail: string }[] = [];
const check = (name: string, pass: boolean, detail: string) => checks.push({ name, pass, detail });
function run(args: string[]) {
  const r = spawnSync(FF, ['-hide_banner', ...args], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`ffmpeg ${args.join(' ')}\n${r.stderr}`);
  return `${r.stdout}\n${r.stderr}`;
}
const probe = run(['-i', FILE, '-f', 'null', '-']);
check('30.000-second container', /Duration: 00:00:30\.00,/.test(probe), (probe.match(/Duration: [^\n]+/) || ['missing'])[0].trim());
check('1080×1920 H.264 9:16', /Video: h264 .*1080x1920 \[SAR 1:1 DAR 9:16\]/.test(probe), (probe.match(/Video: [^\n]+/) || ['missing'])[0].trim());
check('native 60 fps', /60 fps, 60 tbr/.test(probe), '60 fps / 60 tbr');
check('AAC-LC stereo 48 kHz', /Audio: aac \(LC\).*48000 Hz, stereo/.test(probe), (probe.match(/Audio: [^\n]+/) || ['missing'])[0].trim());
check('BT.709 tagging', /yuv420p\(tv, bt709/.test(probe), (probe.match(/Video: [^\n]+/) || ['missing'])[0].trim());
const frameMd5 = run(['-i', FILE, '-map', '0:v:0', '-f', 'framemd5', '-']);
fs.writeFileSync('work/video.framemd5', frameMd5);
const frameLines = frameMd5.split('\n').filter((line) => /^\s*\d+,/.test(line));
check('1,800 decodable video frames', frameLines.length === 1800, `${frameLines.length} frame hashes decoded`);
const hashes = frameLines.map((line) => line.split(',').pop()?.trim());
const repeated = hashes.length - new Set(hashes).size;
check('no exact repeated-frame stalls', repeated === 0, `${repeated} duplicate frame hashes`);
const black = run(['-i', FILE, '-map', '0:v:0', '-vf', 'blackdetect=d=0.05:pix_th=0.05', '-an', '-f', 'null', '-']);
check('no full-frame black segments', !/black_start/.test(black), black.match(/black_start[^\n]*/g)?.join('; ') || 'none');
const freeze = run(['-i', FILE, '-map', '0:v:0', '-vf', 'freezedetect=n=-60dB:d=0.25', '-an', '-f', 'null', '-']);
check('no 250 ms freeze segments', !/freeze_start/.test(freeze), freeze.match(/freeze_start[^\n]*/g)?.join('; ') || 'none');
const loudness = run(['-i', FILE, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
const loudnessSummary = loudness.slice(loudness.lastIndexOf('Summary:'));
const integrated = Number((loudnessSummary.match(/I:\s*(-?[\d.]+) LUFS/) || [])[1]);
const truePeak = Number((loudnessSummary.match(/Peak:\s*(-?[\d.]+) dBFS/) || [])[1]);
check('integrated loudness near −16 LUFS', Math.abs(integrated + 16) <= 0.2, `${integrated} LUFS`);
check('true peak below −1.5 dBTP', truePeak <= -1.5, `${truePeak} dBFS`);
const silence = run(['-i', FILE, '-map', '0:a:0', '-af', 'silencedetect=n=-55dB:d=0.4', '-f', 'null', '-']);
check('no unintended 400 ms audio dropouts', !/silence_start/.test(silence), silence.match(/silence_(?:start|end)[^\n]*/g)?.join('; ') || 'none');
for (const line of timeline.narration) {
  const ok = line.mixCue.end <= line.sourceWindow.end - 0.04 + 0.002;
  check(`narration ${line.line} fits authored window`, ok, `${line.mixCue.start.toFixed(2)}–${line.mixCue.end.toFixed(2)} s inside ${line.sourceWindow.start.toFixed(2)}–${line.sourceWindow.end.toFixed(2)} s; atempo ${line.tempo.toFixed(3)}×`);
}
const srt = fs.readFileSync(SRT, 'utf8').trim();
const cueCount = (srt.match(/-->/g) || []).length;
check('smaller Bangla subtitles restored', timeline.subtitles === true && timeline.graphics === false && cueCount === 6 && !/[A-Za-z]/.test(srt), `${cueCount} Bangla cues (4 narration + 2 SFX); title/CTA graphics stay removed`);
check('deliverable under GitHub 100 MB limit', fs.statSync(FILE).size < 100 * 1024 * 1024, `${(fs.statSync(FILE).size / 1048576).toFixed(2)} MiB`);
fs.mkdirSync('qc/frames', { recursive: true });
const frames = [30, 120, 360, 630, 720, 843, 1080, 1320, 1530, 1790];
for (const n of frames) run(['-y', '-loglevel', 'error', '-i', FILE, '-vf', `select=eq(n\\,${n})`, '-frames:v', '1', `qc/frames/frame-${String(n).padStart(4, '0')}.jpg`]);
run(['-y', '-loglevel', 'error', '-i', FILE, '-vf', `select='${frames.map((n) => `eq(n,${n})`).join('+')}',scale=270:480,tile=5x2`, '-frames:v', '1', 'qc/contact-sheet.jpg']);
const summary = { file: FILE, bytes: fs.statSync(FILE).size, integratedLufs: integrated, truePeakDbfs: truePeak, decodedVideoFrames: frameLines.length, duplicateFrameHashes: repeated, loudness, checks };
fs.writeFileSync('work/qc-result.json', JSON.stringify(summary, null, 2));
fs.writeFileSync('qc/loudness.txt', loudness);
console.log(JSON.stringify({ pass: checks.every((c) => c.pass), checks }, null, 2));
if (checks.some((c) => !c.pass)) process.exitCode = 2;