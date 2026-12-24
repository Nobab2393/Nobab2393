import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const SR = 48000;
const file = 'beiman-bondhu-narak-jontona-1080x1920.mp4';
const timeline = JSON.parse(fs.readFileSync('work/timeline.json', 'utf8'));
const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
const run = (args: string[]) => spawnSync(ffmpeg, args, { maxBuffer: 256 * 1024 * 1024 });
const decode = run(['-v','error','-i',file,'-f','null','-']);
const md5 = run(['-v','error','-i',file,'-map','0:v:0','-f','framemd5','-']);
if (md5.status) throw new Error(md5.stderr.toString());
const hashes = md5.stdout.toString().split('\n').filter(x => x && !x.startsWith('#')).map(x => x.split(',').at(-1));
const unique = new Set(hashes).size;
const filters = run(['-hide_banner','-i',file,'-map','0:v:0','-vf','blackdetect=d=0.10:pix_th=0.05,freezedetect=n=0.001:d=0.50','-an','-f','null','-']);
const filterLog = filters.stderr.toString();
const black = filterLog.split('\n').filter(x => x.includes('black_'));
const freeze = filterLog.split('\n').filter(x => x.includes('freeze_'));
const audio = run(['-hide_banner','-i',file,'-map','0:a:0','-af','ebur128=peak=true','-f','null','-']);
const audioLog = audio.stderr.toString();
const iMatch = audioLog.match(/I:\s+(-?[\d.]+) LUFS/g);
const pMatch = audioLog.match(/Peak:\s+(-?[\d.]+) dBFS/g);
const integrated = iMatch ? Number(iMatch.at(-1)!.match(/-?[\d.]+/)![0]) : NaN;
const truePeak = pMatch ? Number(pMatch.at(-1)!.match(/-?[\d.]+/)![0]) : NaN;
const silence = run(['-hide_banner','-i',file,'-map','0:a:0','-af','silencedetect=n=-45dB:d=0.4','-f','null','-']);
const silenceEvents = silence.stderr.toString().split('\n').filter(x => x.includes('silence_'));
const srt = fs.readFileSync('beiman-bondhu-narak-jontona-bangla.srt','utf8').trim();
const cards = srt.split(/\n\s*\n/);
const subtitlePixelQc = fs.existsSync('work/subtitle-qc.json') ? JSON.parse(fs.readFileSync('work/subtitle-qc.json','utf8')) : null;
const result = {
  file, bytes: fs.statSync(file).size, duration: timeline.duration, fps: timeline.fps,
  expectedFrames: timeline.frames, decodedFrames: hashes.length, uniqueFrames: unique,
  decodeStatus: decode.status, decodeErrors: decode.stderr.toString().trim(),
  blackEvents: black, frozenEvents: freeze, integratedLufs: integrated, truePeakDbfs: truePeak,
  silenceEvents, srtCards: cards.length, subtitlePixelsVisible: subtitlePixelQc?.allVisible ?? null,
  maxSubtitleWidth: subtitlePixelQc?.maxChunkWidth ?? null,
  checks: {
    decodeClean: decode.status === 0 && !decode.stderr.toString().trim(),
    frameCountExact: hashes.length === timeline.frames,
    allFramesUnique: unique === timeline.frames,
    noBlackOrFrozenIntervals: black.length === 0 && freeze.length === 0,
    loudnessTarget: Math.abs(integrated + 16) <= 0.2,
    truePeakCeiling: truePeak <= -1.4,
    srtMatchesVoiceClips: cards.length === timeline.clips.length,
    burnedSubtitlesVisible: subtitlePixelQc?.allVisible === true,
    subtitleWidthsFit: subtitlePixelQc?.withinFrame === true,
  },
};
result.checks.all = Object.values(result.checks).every(Boolean);
fs.writeFileSync('work/qc-summary.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
if (!result.checks.all) process.exitCode = 2;