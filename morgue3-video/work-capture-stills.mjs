import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';
import path from 'node:path';
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, '--disable-gpu'], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errors=[];
page.on('pageerror', e=>errors.push(String(e)));
page.on('console', m=>{if(m.type()==='error') errors.push(m.text());});
await page.goto('http://127.0.0.1:5184/', { waitUntil: 'networkidle' });
await page.waitForFunction(()=>window.__ready===true);
const times = process.argv.slice(2).map(Number);
fs.mkdirSync('work/stills',{recursive:true});
for (const t of times) {
  await page.evaluate(async t=>{await window.__renderAt(t);},t);
  const url=await page.evaluate(()=>document.getElementById('c').toDataURL('image/png'));
  const file=`work/stills/t${t.toFixed(2).replace('.','_')}.png`;
  fs.writeFileSync(file,Buffer.from(url.split(',')[1],'base64'));
  console.log(file);
}
await browser.close();
console.log({errors});
