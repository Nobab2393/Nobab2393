import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, '--disable-gpu'], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
await page.goto('http://127.0.0.1:5186/', { waitUntil:'networkidle' });
await page.waitForFunction(()=>window.__ready===true);
for (const t of [0,1.4,3,5.9,7,9.5,12.7,15,16.5,18,20.2,22.5,24.6,26,28.3,30.8,32,33.2,34.6,36.4,37.7]) {
  await page.evaluate(t=>window.__renderAt(t),t);
  const data = await page.evaluate(()=>document.getElementById('c').toDataURL('image/png'));
  fs.writeFileSync(`work/still-${String(t).replace('.','_')}.png`, Buffer.from(data.split(',')[1],'base64'));
}
console.log({errors});
await browser.close();
