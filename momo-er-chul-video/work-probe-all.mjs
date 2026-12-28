import { chromium } from "playwright-core";
import chromiumPkg from "@sparticuz/chromium";
import fs from "node:fs";
process.env.LD_LIBRARY_PATH = "/tmp/al2023/lib:" + (process.env.LD_LIBRARY_PATH || "");
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, "--disable-gpu", "--hide-scrollbars"], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 2160, height: 3840 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://127.0.0.1:5197/render.html", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
const meta = await page.evaluate(() => window.__renderMeta());
const probes = [];
for (const cue of meta.cues) {
  const t = (cue.t0 + cue.t1) / 2;
  const pixels = await page.evaluate((time) => window.__probeSubtitle(time), t);
  if (!(pixels.changed > 0)) throw new Error(`No visible subtitle pixels for cue ${cue.index + 1} at ${t}`);
  if (pixels.minX < 0 || pixels.maxX >= meta.width || pixels.minY < 0 || pixels.maxY >= meta.height) throw new Error(`Subtitle outside frame for cue ${cue.index + 1}`);
  probes.push({ cue: cue.index + 1, t, speaker: cue.speaker, ...pixels });
}
const tail = await page.evaluate(() => window.__probeSubtitle(56.1));
if (!(tail.changed > 0)) throw new Error("Final cue did not remain visible through its source subtitle tail");
await browser.close();
const report = { status: "PASS", meta, probes, finalCueTail: { t: 56.1, ...tail }, errors };
if (errors.length) throw new Error(errors.join("\n"));
fs.writeFileSync("qc/subtitle-probes.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ status: report.status, cues: probes.length, finalCueTail: report.finalCueTail, errors }, null, 2));
