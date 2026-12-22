import { chromium } from 'playwright-core'; import chromiumPkg from '@sparticuz/chromium';
process.env.LD_LIBRARY_PATH='/tmp/al2023/lib:'+(process.env.LD_LIBRARY_PATH||''); chromiumPkg.setGraphicsMode=false;
const b=await chromium.launch({args:[...chromiumPkg.args,'--disable-gpu'],executablePath:await chromiumPkg.executablePath(),headless:true});const p=await b.newPage();await p.goto('http://127.0.0.1:5180');await p.waitForTimeout(1000);console.log(await p.evaluate(()=>speechSynthesis.getVoices().map(v=>({name:v.name,lang:v.lang}))));await b.close();
