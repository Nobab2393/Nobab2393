import { chromium } from "playwright-core";
import chromiumPkg from "@sparticuz/chromium";
import fs from "node:fs";

process.env.LD_LIBRARY_PATH = "/tmp/al2023/lib:" + (process.env.LD_LIBRARY_PATH || "");
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({
  args: [...chromiumPkg.args, "--disable-gpu", "--hide-scrollbars"],
  executablePath: await chromiumPkg.executablePath(),
  headless: true,
});
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(process.env.AUDIO_URL || "http://127.0.0.1:5195/audio.html", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__audioReady === true, null, { timeout: 120000 });
console.log("Rendering source WebAudio offline…");
const data = await page.evaluate(() => window.__renderAudio());
fs.mkdirSync("work/audio", { recursive: true });
fs.writeFileSync("work/audio/source-sfx-ambience-music.wav", Buffer.from(data, "base64"));
await browser.close();
console.log({ bytes: Buffer.from(data, "base64").length, errors });
if (errors.length) process.exitCode = 2;
