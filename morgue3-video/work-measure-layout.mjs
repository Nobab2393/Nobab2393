import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, '--disable-gpu'], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.goto('http://127.0.0.1:5184/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__ready === true);
const report = await page.evaluate(async () => {
  const story = window.__story;
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const FONT = "'Noto Sans Bengali', sans-serif";
  const wrap = (value, maxWidth, fontSize) => {
    ctx.font = `900 ${fontSize}px ${FONT}`;
    const words = value.split(/\s+/); const lines = []; let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) { lines.push(current); current = word; }
      else current = test;
    }
    if (current) lines.push(current);
    return lines.map(line => ({ text: line, width: ctx.measureText(line).width }));
  };
  const checks = [
    { id: 'hook', text: 'মর্গের ৩ নম্বর টেবিলে সায়ানের নাম কেন?!', maxWidth: 900, fontSize: 62 },
    { id: 'open-loop', text: 'লাশ তিনটা… কিন্তু খুনি কে?', maxWidth: 880, fontSize: 58 },
    { id: 'trilogy', text: 'TRILOGY COMPLETE — রহস্যের সমাধান!', maxWidth: 930, fontSize: 67 },
    { id: 'cta', text: 'পরের নতুন হরর সিরিজ মিস না করতে এখনই Follow করো!', maxWidth: 890, fontSize: 46 },
  ];
  const wraps = story.lines.map(l => ({ id: l.id, lines: wrap(l.text, 1080 * 0.86, 42) }));
  const fitLabel = c => {
    let size = 25;
    ctx.font = `900 ${size}px ${FONT}`;
    const measured = ctx.measureText(c.text).width;
    if (measured > c.maxWidth - 30) size = Math.max(18, size * (c.maxWidth - 30) / measured);
    ctx.font = `900 ${size}px ${FONT}`;
    return { ...c, fontSize: size, width: ctx.measureText(c.text).width };
  };
  const labels = [
    { id: 'table-1', text: 'টেবিল ১', maxWidth: 280 },
    { id: 'table-2', text: 'টেবিল ২', maxWidth: 280 },
    { id: 'table-3', text: 'টেবিল ৩', maxWidth: 280 },
    { id: 'table-3-empty', text: 'টেবিল ৩ — খালি', maxWidth: 280 },
  ].map(fitLabel);
  return {
    out: checks.map(c => ({ id: c.id, ...c, lines: wrap(c.text, c.maxWidth, c.fontSize) })),
    wraps,
    labels,
    cues: { lines: story.lines.map(l => ({ id: l.id, start: l.start, end: l.start + l.dur, text: l.text })) },
  };
});
fs.mkdirSync('work/qc', { recursive: true });
fs.writeFileSync('work/qc/text-measure.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
