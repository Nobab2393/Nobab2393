import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
const r = spawnSync(ffmpeg, [
  '-y','-hide_banner','-loglevel','warning',
  '-i','work/morgue-table-3-part3-silent.mp4',
  '-i','work/audio/final-aac.wav',
  '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k',
  '-ar','48000','-ac','2','-t','45','-movflags','+faststart',
  '-metadata','title=টেবিল নম্বর ৩ — Part 3 (FINALE)',
  '-metadata','comment=B.O.R.E. vertical horror finale · natural-speed narration · exact one-second reveal silence',
  'morgue-table-3-part3-1080x1920.mp4',
], { stdio: 'inherit' });
process.exit(r.status ?? 0);
