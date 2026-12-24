import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const timeline = JSON.parse(fs.readFileSync('work/timeline.json', 'utf8'));
const startFrame = Number(args.start ?? 0);
const frameCount = Number(args.frames ?? timeline.frames);
const fps = timeline.fps;
const out = String(args.out ?? 'work/beiman-bondhu-silent.mp4');
const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, '--disable-gpu'], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://127.0.0.1:5186/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__ready === true);
const ff = spawn(ffmpeg, ['-y','-hide_banner','-loglevel','warning','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-t',String(frameCount/fps),'-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',out], { stdio: ['pipe','inherit','inherit'] });
let ffDone = false;
const ffExit = new Promise((resolve, reject) => { ff.on('error', reject); ff.on('close', code => { ffDone = true; code === 0 ? resolve(code) : reject(new Error(`ffmpeg ${code}`)); }); });
const anchors = timeline.anchors;
let ai = 0;
function inverse(t) {
  while (ai < anchors.length - 2 && t > anchors[ai + 1].o) ai++;
  const a = anchors[ai], b = anchors[ai + 1];
  if (b.o === a.o) return a.s;
  return a.s + (b.s - a.s) * Math.max(0, Math.min(1, (t - a.o) / (b.o - a.o)));
}
const started = Date.now();
for (let i = 0; i < frameCount; i++) {
  const frame = startFrame + i;
  const time = frame / fps;
  const source = inverse(time);
  await page.evaluate(async t => { await window.__renderAt(t); }, source);
  const dataUrl = await page.evaluate(() => document.getElementById('c').toDataURL('image/png'));
  if (!ff.stdin.write(Buffer.from(dataUrl.split(',')[1], 'base64'))) await once(ff.stdin, 'drain');
  if ((i + 1) % 120 === 0 || i + 1 === frameCount) {
    const elapsed = (Date.now() - started) / 1000;
    console.log(`frame ${i + 1}/${frameCount} out=${time.toFixed(3)} source=${source.toFixed(3)} rate=${((i + 1) / elapsed).toFixed(2)}fps ETA=${Math.round((frameCount - i - 1) / ((i + 1) / elapsed))}s`);
  }
  if (ffDone) throw new Error('ffmpeg stopped early');
}
ff.stdin.end();
await ffExit;
await browser.close();
const result = { out, startFrame, frameCount, duration: frameCount / fps, sourceDuration: timeline.sourceDuration, elapsed: (Date.now() - started) / 1000, errors };
fs.writeFileSync('work/render-result.json', JSON.stringify(result, null, 2));
console.log(result);
if (errors.length) process.exitCode = 2;