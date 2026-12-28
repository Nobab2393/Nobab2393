import { chromium } from "playwright-core";
import chromiumPkg from "@sparticuz/chromium";
import fs from "node:fs";
process.env.LD_LIBRARY_PATH = "/tmp/al2023/lib:" + (process.env.LD_LIBRARY_PATH || "");
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, "--disable-gpu", "--hide-scrollbars"], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 2160, height: 3840 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(process.env.RENDER_URL || "http://127.0.0.1:5199/render.html", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
fs.mkdirSync("work/probes", { recursive: true });
const times = [0.5, 5.5, 12.6, 18.5, 24.2, 30.5, 36.8, 43.8, 49.3, 52.0, 53.9, 55.4, 55.8];
for (const t of times) {
  const data = await page.evaluate((time) => window.__probeAt(time), t);
  fs.writeFileSync(`work/probes/probe-${String(t).replace(".", "-")}.png`, Buffer.from(data.split(",")[1], "base64"));
}
const subtitleProbes = [];
for (const t of [0.6, 5.4, 12.5, 18.5, 24.0, 30.4, 36.8, 43.8, 49.3, 52.0, 54.0, 55.4, 55.8]) {
  const r = await page.evaluate((time) => window.__probeSubtitle(time), t);
  subtitleProbes.push({ t, ...r });
}
fs.mkdirSync("qc", { recursive: true });
fs.writeFileSync("qc/subtitle-probes.json", JSON.stringify(subtitleProbes, null, 2));
await browser.close();
console.log({ subtitleProbes, errors });
if (errors.length) process.exitCode = 2;