import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';

process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({
  args: [...chromiumPkg.args, '--disable-gpu'],
  executablePath: await chromiumPkg.executablePath(),
  headless: true,
});
const page = await browser.newPage();
const errors: string[] = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto('http://127.0.0.1:5186/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__ready === true);
const started = Date.now();
const result = await page.evaluate(() => window.__renderAudio());
fs.mkdirSync('work', { recursive: true });
fs.writeFileSync('work/sfx.wav', Buffer.from(result.base64, 'base64'));
const info = { path: 'work/sfx.wav', sampleRate: result.sampleRate, duration: result.duration, elapsed: (Date.now() - started) / 1000, errors };
fs.writeFileSync('work/sfx-result.json', JSON.stringify(info, null, 2));
console.log(info);
await browser.close();
if (errors.length) process.exitCode = 2;