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
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://127.0.0.1:5173/render.html?t=0', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
console.log('project', await page.evaluate(() => window.__project));
fs.mkdirSync('work/qc', { recursive: true });
for (const t of [0, 3, 7, 12, 15, 21, 27, 29, 33, 45, 53, 57, 60, 66, 73, 78, 82, 85, 88, 89.8]) {
  await page.evaluate(async (time) => { await window.__renderAt(time); }, t);
  await page.screenshot({ path: `work/qc/frame-${String(t).replace('.', '_')}.png`, fullPage: false });
  console.log('captured', t);
}
const sfx = await page.evaluate(() => window.__renderSfx());
fs.writeFileSync('work/sfx.wav', Buffer.from(sfx.base64, 'base64'));
console.log('sfx', sfx.bytes, sfx.duration);
await browser.close();
console.log('errors', errors);
if (errors.length) process.exitCode = 2;