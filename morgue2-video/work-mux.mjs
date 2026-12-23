import { spawnSync } from 'node:child_process';
import path from 'node:path';
const ffmpeg = process.env.FFMPEG_PATH || path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const r = spawnSync(ffmpeg, [
  '-y','-hide_banner','-loglevel','warning',
  '-i','work/morgue-mirror-killer-part2-silent.mp4',
  '-i','work/audio/final.wav',
  '-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k',
  '-ar','48000','-ac','2','-t','45','-movflags','+faststart',
  '-metadata',"title=আয়নার পেছনের খুনি — Part 2",
  '-metadata','comment=B.O.R.E. vertical horror film · selected voices · uniform 1.2838x timing compression',
  'mirror-killer-part2-1080x1920.mp4',
], { stdio: 'inherit' });
process.exit(r.status ?? 0);
