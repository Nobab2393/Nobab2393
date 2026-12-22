import { chromium } from 'playwright-core'; import chromiumPkg from '@sparticuz/chromium';
process.env.LD_LIBRARY_PATH='/tmp/al2023/lib:'+(process.env.LD_LIBRARY_PATH||''); chromiumPkg.setGraphicsMode=false;
const b=await chromium.launch({args:[...chromiumPkg.args,'--disable-gpu'],executablePath:await chromiumPkg.executablePath(),headless:true}); const p=await b.newPage();
p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())}); p.on('requestfailed',r=>console.log('FAIL',r.url(),r.failure()));
await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle'}); console.log(await p.evaluate(()=>({ready:window.__ready,fonts:document.fonts.status,scripts:[...document.scripts].map(s=>s.src),links:[...document.querySelectorAll('link')].map(l=>l.href)}))); await b.close();
