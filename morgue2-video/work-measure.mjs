import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
process.env.LD_LIBRARY_PATH='/tmp/al2023/lib:'+(process.env.LD_LIBRARY_PATH||'');
chromiumPkg.setGraphicsMode=false;
const browser=await chromium.launch({args:[...chromiumPkg.args,'--disable-gpu'],executablePath:await chromiumPkg.executablePath(),headless:true});
const page=await browser.newPage();
await page.goto('http://127.0.0.1:5182/');
await page.waitForFunction(()=>window.__ready===true);
const result=await page.evaluate(()=>{
 const c=document.getElementById('c'),ctx=c.getContext('2d');
 const font="'Noto Sans Bengali', sans-serif";
 const measure=(s,size)=>{ctx.font=`900 ${size}px ${font}`;return ctx.measureText(s).width};
 const strings=[
 ['weight38','২৪০ কেজি — ৪ জন!',38],['weightOld','ওজন: ৩ জন',38],['floor','মাইনাস ১ — মর্গ',40],
 ['timer','00:45',92],['hook1','আয়নায় ৩ জন...',72],['hook2','কিন্তু পেছনে তাকালে ফাঁকা কেন?! 😱',64],
 ['open','কিন্তু আসল সত্যিটা এখনো বাকি...',70],['finalCTA','সব রহস্যের শেষ দেখতে Follow করে রাখো!',52],
 ['finalTitle','PART 3 (FINALE)',92],['tomorrow','TOMORROW',110],['bnTime','আগামীকাল রাত ৮টায়',72],
 ['noPulse','পালস: নেই',40],['ammu','আম্মু',64],['calling','কল আসছে...',36]
 ];
 const out=strings.map(([id,s,z])=>({id,s,size:z,width:measure(s,z)}));
 const story=window.__story;
 const wraps=[];
 for(const l of story.lines){
  ctx.font=`900 42px ${font}`; const words=l.text.split(/\s+/);let cur='';const lines=[];
  for(const w of words){const test=cur?cur+' '+w:w;if(ctx.measureText(test).width>1080*.86&&cur){lines.push(cur);cur=w}else cur=test}if(cur)lines.push(cur);
  wraps.push({id:l.id,lines:lines.map(s=>({s,width:ctx.measureText(s).width}))});
 }
 return {out,wraps};
});
console.log(JSON.stringify(result,null,2));
await browser.close();
