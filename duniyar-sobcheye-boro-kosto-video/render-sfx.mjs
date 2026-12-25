import { chromium } from 'playwright-core';
import chromiumPkg from '@sparticuz/chromium';
import fs from 'node:fs';

process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib:' + (process.env.LD_LIBRARY_PATH || '');
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({
  args: [...chromiumPkg.args, '--disable-gpu', '--hide-scrollbars'],
  executablePath: await chromiumPkg.executablePath(),
  headless: true,
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
await page.goto(process.env.SFX_URL || 'http://127.0.0.1:5192/sfx.html', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
const result = await page.evaluate(async () => {
  const rendered = await window.__renderSourceAudio();
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < rendered.wav.length; i += chunk) binary += String.fromCharCode(...rendered.wav.subarray(i, i + chunk));
  return { base64: btoa(binary), sampleRate: rendered.sampleRate, channels: rendered.channels, frames: rendered.frames, scheduledLeadIn: rendered.scheduledLeadIn };
});
await browser.close();
fs.mkdirSync('work/audio', { recursive: true });
fs.writeFileSync('work/audio/source-sound-design-31s.wav', Buffer.from(result.base64, 'base64'));
const meta = { sampleRate: result.sampleRate, channels: result.channels, frames: result.frames, scheduledLeadIn: result.scheduledLeadIn, bytes: Buffer.from(result.base64, 'base64').length, errors };
fs.writeFileSync('work/audio/source-sound-design.json', JSON.stringify(meta, null, 2));
console.log(meta);
if (errors.length) process.exitCode = 2;