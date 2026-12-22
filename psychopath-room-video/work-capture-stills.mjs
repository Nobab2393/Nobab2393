import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, '--disable-gpu'], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:5180/', { waitUntil: 'networkidle' });
await new Promise(r=>setTimeout(r,3000)); console.log('state', await page.evaluate(() => ({ready:window.__ready, fonts:document.fonts.status, text:document.body.innerText})), errors); await page.waitForFunction(() => window.__ready === true, {timeout:30000});
for (const t of [0, 1.5, 8, 13, 23, 29, 32, 36, 43]) {
  await page.evaluate(async (time) => { await window.__renderAt(time); }, t);
  await page.screenshot({ path: `work/still-${String(t).replace('.','_')}.png`, clip: { x:0,y:0,width:1080,height:1920 } });
}
console.log({errors});
await browser.close();
