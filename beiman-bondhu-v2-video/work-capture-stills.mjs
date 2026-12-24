import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';
const outDir = process.argv[2] || 'work/stills-v2';
fs.mkdirSync(outDir, { recursive: true });
const times = process.argv.slice(3).map(Number);
const list = times.length ? times : [0.2,0.7,1.4,3.2,5.6,7.0,9.5,11.5,13.6,14.9,16.6,18.0,19.5,20.4,22.5,24.6,26.0,28.3,30.8,32.0,33.2,34.4,34.7,35.2,35.8,36.4,37.7,38.2];
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, '--disable-gpu'], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://127.0.0.1:5187/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__ready === true);
for (const t of list) {
  await page.evaluate(async t => { await window.__renderAt(t); }, t);
  const url = await page.evaluate(() => document.getElementById('c').toDataURL('image/png'));
  const name = `t${t.toFixed(2).replace('.','_')}.png`;
  fs.writeFileSync(`${outDir}/${name}`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(name);
}
console.log('errors', errors);
await browser.close();