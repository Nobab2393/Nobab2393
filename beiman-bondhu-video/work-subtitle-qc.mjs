import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const timeline = JSON.parse(fs.readFileSync('work/timeline.json','utf8'));
const browser = await chromium.launch({ args:[...chromiumPkg.args,'--disable-gpu'], executablePath:await chromiumPkg.executablePath(), headless:true });
const page = await browser.newPage();
await page.goto('http://127.0.0.1:5186/',{waitUntil:'networkidle'});
await page.waitForFunction(()=>window.__ready===true);
const layout = await page.evaluate(() => {
  const c=document.createElement('canvas').getContext('2d');c.font='900 60px "Noto Sans Bengali"';
  const chunks=t=>{const words=t.split(/\s+/);const out=[];let cur='';for(const w of words){if((cur+' '+w).trim().length>30&&cur){out.push(cur);cur=w;}else cur=(cur+' '+w).trim();}if(cur)out.push(cur);return out;};
  return window.__story.phrases.map(p=>({id:p.id,chunks:chunks(p.text).map(s=>({text:s,width:c.measureText(s).width}))}));
});
await browser.close();
const ff=path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
fs.mkdirSync('work/qc-frames',{recursive:true});
const cards=[];
for (const c of timeline.clips) {
  const t=(c.start+c.end)/2;
  const png=`work/qc-frames/${c.id}.png`;
  let r=spawnSync(ff,['-y','-v','error','-ss',String(t),'-i','beiman-bondhu-narak-jontona-1080x1920.mp4','-frames:v','1',png]);
  if(r.status)throw new Error(r.stderr.toString());
  r=spawnSync(ff,['-v','error','-ss',String(t),'-i','beiman-bondhu-narak-jontona-1080x1920.mp4','-frames:v','1','-vf','crop=1080:170:0:1670','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{maxBuffer:8*1024*1024});
  if(r.status)throw new Error(r.stderr.toString());
  const b=r.stdout;let white=0,yellow=0,bright=0;
  for(let i=0;i<b.length;i+=3){const R=b[i],G=b[i+1],B=b[i+2];if(R>220&&G>220&&B>220)white++;if(R>220&&G>170&&B<100)yellow++;if(R+G+B>600)bright++;}
  cards.push({id:c.id,t,start:c.start,end:c.end,white,yellow,bright,visible:white+yellow>500,layout:layout.find(x=>x.id===c.id)});
}
const result={cards,allVisible:cards.every(c=>c.visible),maxChunkWidth:Math.max(...layout.flatMap(x=>x.chunks.map(c=>c.width))),withinFrame:layout.every(x=>x.chunks.every(c=>c.width<=1040))};
fs.writeFileSync('work/subtitle-qc.json',JSON.stringify(result,null,2));
console.log(JSON.stringify({allVisible:result.allVisible,maxChunkWidth:result.maxChunkWidth,withinFrame:result.withinFrame,cards:cards.map(c=>({id:c.id,white:c.white,yellow:c.yellow,visible:c.visible}))},null,2));
