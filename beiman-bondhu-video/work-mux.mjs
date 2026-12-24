import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
const r = spawnSync(ffmpeg, ['-y','-hide_banner','-loglevel','warning','-i','work/beiman-bondhu-silent.mp4','-i','work/audio/audio-master.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-t','44','-movflags','+faststart','-metadata','title=বেইমান বন্ধুর নরক যন্ত্রণা!','beiman-bondhu-narak-jontona-1080x1920.mp4'], { stdio: 'inherit' });
if (r.status) process.exit(r.status);
