import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const [k, v] = a.replace(/^--/, '').split('=');
  return [k, v ?? true];
}));
const startFrame = Number(args.start ?? 0);
const frameCount = Number(args.frames ?? 2160);
const fps = 24;
const out = String(args.out ?? 'doomsday-mukhosher-pechoner-ishshor-1080x1920.mp4');
const audio = String(args.audio ?? 'work/mix.wav');
const ffmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');

process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({
  args: [...chromiumPkg.args, '--disable-gpu'],
  executablePath: await chromiumPkg.executablePath(),
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://127.0.0.1:5173/render.html?t=0', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const project = await page.evaluate(() => window.__project);
if (project.duration !== 90) throw new Error(`Unexpected project duration ${project.duration}`);
const client = await page.context().newCDPSession(page);

fs.mkdirSync('work/logs', { recursive: true });
const ffArgs = [
  '-y', '-hide_banner', '-loglevel', 'warning',
  '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(fps), '-i', 'pipe:0',
  '-i', audio,
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
  '-t', String(frameCount / fps),
  '-movflags', '+faststart',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  '-metadata', 'title=DOOMSDAY - The God Behind the Mask',
  '-metadata', 'comment=Original 90-second Bangla cel-shaded animation. No actor likeness or Marvel logo/emblem.',
  out,
];
const ff = spawn(ffmpeg, ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
let ffDone = false;
const ffExit = new Promise((resolve, reject) => {
  ff.on('error', reject);
  ff.on('close', (code) => { ffDone = true; code === 0 ? resolve(code) : reject(new Error(`ffmpeg exited ${code}`)); });
});

const started = Date.now();
for (let i = 0; i < frameCount; i++) {
  const frame = startFrame + i;
  const t = frame / fps;
  await page.evaluate(async (time) => { await window.__renderAt(time); }, t);
  const { data } = await client.send('Page.captureScreenshot', {
    format: 'png', fromSurface: true, captureBeyondViewport: false, optimizeForSpeed: true,
    clip: { x: 0, y: 0, width: 1080, height: 1920, scale: 1 },
  });
  if (!ff.stdin.write(Buffer.from(data, 'base64'))) await once(ff.stdin, 'drain');
  if ((i + 1) % 120 === 0 || i + 1 === frameCount) {
    const elapsed = (Date.now() - started) / 1000;
    const rate = (i + 1) / elapsed;
    console.log(`frame ${i + 1}/${frameCount} source=${frame + 1} t=${t.toFixed(3)}s ${rate.toFixed(2)} fps ETA ${Math.round((frameCount - i - 1) / rate)}s`);
  }
  if (ffDone) throw new Error('ffmpeg stopped before all frames were written');
}
ff.stdin.end();
await ffExit;
await browser.close();
const result = { out, startFrame, frameCount, duration: frameCount / fps, elapsed: (Date.now() - started) / 1000, errors };
fs.writeFileSync('work/logs/render-result.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
if (errors.length) process.exitCode = 2;