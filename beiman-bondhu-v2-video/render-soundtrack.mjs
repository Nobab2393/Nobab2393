import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, '--disable-gpu'], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage();
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.goto('http://127.0.0.1:5187/audio.html',{waitUntil:'networkidle'});
await page.waitForFunction(()=>window.__audioReady===true);
const duration=Number(process.argv[2]||38.4166666667);
console.time('soundtrack');
const meta=await page.evaluate(async d=>{
  const r=await window.__renderSoundtrack(d);
  window.__soundtrack=r.base64;
  return {peak:r.peak,rms:r.rms,frames:r.frames,length:r.base64.length};
},duration);
console.timeEnd('soundtrack');
console.log(meta);
const out='work/audio/sfx-music.wav';
fs.mkdirSync('work/audio',{recursive:true});
const chunk=1000000;
const parts=[];
for(let i=0;i<meta.length;i+=chunk){
  parts.push(await page.evaluate(({i,chunk})=>window.__soundtrack.slice(i,i+chunk),{i,chunk}));
  process.stdout.write(`\r${Math.min(meta.length,i+chunk)}/${meta.length}`);
}
console.log();
fs.writeFileSync(out,Buffer.from(parts.join(''),'base64'));
console.log({out,bytes:fs.statSync(out).size,errors});
await browser.close();