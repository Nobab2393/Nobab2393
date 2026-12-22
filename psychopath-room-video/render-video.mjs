import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
const args = Object.fromEntries(process.argv.slice(2).map(a=>{const [k,v]=a.replace(/^--/,'').split('=');return[k,v??true]}));
const startFrame=Number(args.start??0), frameCount=Number(args.frames??1080), fps=24;
const out=String(args.out??'work/psychopath-room-silent.mp4');
const audio=args.audio?String(args.audio):null;
const ffmpeg=path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
process.env.LD_LIBRARY_PATH='/tmp/al2023/lib:'+(process.env.LD_LIBRARY_PATH||''); chromiumPkg.setGraphicsMode=false;
const browser=await chromium.launch({args:[...chromiumPkg.args,'--disable-gpu'],executablePath:await chromiumPkg.executablePath(),headless:true});
const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
const errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle'});
await page.waitForFunction(()=>window.__ready===true);
const ffArgs=['-y','-hide_banner','-loglevel','warning','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','pipe:0'];
if(audio) ffArgs.push('-i',audio);
ffArgs.push('-map','0:v:0'); if(audio) ffArgs.push('-map','1:a:0');
ffArgs.push('-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p');
if(audio) ffArgs.push('-c:a','aac','-b:a','192k','-ar','48000','-ac','2');
ffArgs.push('-t',String(frameCount/fps),'-movflags','+faststart','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',out);
const ff=spawn(ffmpeg,ffArgs,{stdio:['pipe','inherit','inherit']}); let ffDone=false;
const ffExit=new Promise((res,rej)=>{ff.on('error',rej);ff.on('close',code=>{ffDone=true;code===0?res(code):rej(new Error(`ffmpeg ${code}`))})});
const started=Date.now();
for(let i=0;i<frameCount;i++){
  const frame=startFrame+i, t=frame/fps;
  await page.evaluate((time)=>{window.__renderAt(time)},t);
  const {data}=await page.evaluate(()=>{const c=document.getElementById('c');return {data:c.toDataURL('image/png')}}).then(x=>({data:x.data.split(',')[1]}));
  if(!ff.stdin.write(Buffer.from(data,'base64'))) await once(ff.stdin,'drain');
  if((i+1)%120===0||i+1===frameCount){const elapsed=(Date.now()-started)/1000;console.log(`frame ${i+1}/${frameCount} t=${t.toFixed(3)} ${(i+1)/elapsed.toFixed(2)} fps ETA ${Math.round((frameCount-i-1)/((i+1)/elapsed))}s`)}
  if(ffDone) throw new Error('ffmpeg stopped early');
}
ff.stdin.end(); await ffExit; await browser.close();
const result={out,startFrame,frameCount,duration:frameCount/fps,elapsed:(Date.now()-started)/1000,errors}; fs.writeFileSync('work/render-result.json',JSON.stringify(result,null,2)); console.log(result); if(errors.length)process.exitCode=2;
