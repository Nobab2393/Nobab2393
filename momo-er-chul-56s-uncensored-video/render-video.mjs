import { chromium } from "playwright-core";
import chromiumPkg from "@sparticuz/chromium";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";

const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, value] = arg.replace(/^--/, "").split("=");
  return [key, value ?? true];
}));
const fps = 60;
const totalFrames = 3360;
const startFrame = Number(args.start ?? 0);
const frameCount = Number(args.frames ?? totalFrames);
const out = String(args.out ?? "work/momo-er-chul-56s-4k-silent.mp4");
const quality = Number(args.quality ?? 0.96);
const workers = Number(args.workers ?? 2);
process.env.LD_LIBRARY_PATH = "/tmp/al2023/lib:" + (process.env.LD_LIBRARY_PATH || "");
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({
  args: [...chromiumPkg.args, "--disable-gpu", "--hide-scrollbars", "--js-flags=--max-old-space-size=2048"],
  executablePath: await chromiumPkg.executablePath(),
  headless: true,
});
const pages = await Promise.all(Array.from({ length: workers }, () => browser.newPage({ viewport: { width: 2160, height: 3840 }, deviceScaleFactor: 1 })));
const errors = [];
for (const page of pages) {
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
}
await Promise.all(pages.map(async (page) => {
  await page.goto(process.env.RENDER_URL || "http://127.0.0.1:5199/render.html", { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
}));
const meta = await pages[0].evaluate(() => window.__renderMeta());
if (meta.width !== 2160 || meta.height !== 3840 || meta.frameCount !== totalFrames || meta.outputDuration !== 56 || meta.sourceDuration !== 56 || meta.sourceFrames !== 3360 || meta.sourceLines !== 9 || meta.outputCues !== 10) throw new Error(`Renderer mismatch: ${JSON.stringify(meta)}`);
const ff = spawn(FF, [
  "-y", "-hide_banner", "-loglevel", "warning",
  "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", String(fps), "-i", "pipe:0",
  "-an", "-c:v", "libx264", "-preset", String(args.preset ?? "veryfast"), "-crf", String(args.crf ?? 23), "-pix_fmt", "yuv420p",
  "-vf", "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709",
  "-frames:v", String(frameCount), "-movflags", "+faststart",
  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
  out,
], { stdio: ["pipe", "inherit", "inherit"] });
let ffDone = false;
const ffExit = new Promise((resolve, reject) => {
  ff.on("error", reject);
  ff.on("close", (code) => { ffDone = true; code === 0 ? resolve(code) : reject(new Error(`ffmpeg exited ${code}`)); });
});
const started = Date.now();
for (let base = 0; base < frameCount; base += workers) {
  const jobs = [];
  for (let w = 0; w < workers && base + w < frameCount; w++) {
    const i = base + w;
    const frame = startFrame + i;
    const time = frame / fps;
    jobs.push(pages[w].evaluate(({ t, q }) => window.__renderAt(t, q), { t: time, q: quality }).then((data) => ({ i, data })));
  }
  const rendered = await Promise.all(jobs);
  rendered.sort((a, b) => a.i - b.i);
  for (const item of rendered) {
    if (!ff.stdin.write(Buffer.from(item.data.split(",")[1], "base64"))) await once(ff.stdin, "drain");
  }
  const done = Math.min(frameCount, base + workers);
  if (done % 120 < workers || done === frameCount) {
    const elapsed = (Date.now() - started) / 1000;
    const rate = done / elapsed;
    console.log(`frame ${done}/${frameCount} t=${((startFrame + done - 1) / fps).toFixed(3)} rate=${rate.toFixed(2)}fps ETA=${Math.round((frameCount - done) / rate)}s`);
  }
  if (ffDone) throw new Error("ffmpeg stopped early");
}
ff.stdin.end();
await ffExit;
await browser.close();
const result = { out, startFrame, frameCount, duration: frameCount / fps, width: 2160, height: 3840, elapsed: (Date.now() - started) / 1000, errors };
fs.writeFileSync(args.result ? String(args.result) : "work/render-result.json", JSON.stringify(result, null, 2));
console.log(result);
if (errors.length) process.exitCode = 2;