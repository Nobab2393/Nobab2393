import { chromium } from "playwright-core";
import chromiumPkg from "@sparticuz/chromium";
import { spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(process.argv.slice(2).map((arg) => {
  const [key, value] = arg.replace(/^--/, "").split("=");
  return [key, value ?? true];
}));
const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const fps = timeline.fps;
const startFrame = Number(args.start ?? 0);
const frameCount = Number(args.frames ?? timeline.frameCount);
const out = String(args.out ?? "work/chagol-kando-silent.mp4");
const format = String(args.format ?? process.env.RENDER_FORMAT ?? "png");
if (!["png", "jpeg"].includes(format)) throw new Error(`Unsupported render format: ${format}`);
const preset = String(args.preset ?? (format === "jpeg" ? "veryfast" : "medium"));
import { FF } from "./scripts/ffmpeg-path.mjs";
process.env.LD_LIBRARY_PATH = "/tmp/al2023/lib:" + (process.env.LD_LIBRARY_PATH || "");
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({
  args: [...chromiumPkg.args, "--disable-gpu", "--hide-scrollbars"],
  executablePath: await chromiumPkg.executablePath(),
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
await page.goto(process.env.RENDER_URL || "http://127.0.0.1:5189/render.html", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
await page.evaluate((scenes) => window.__applyScenes(scenes), timeline.scenes);
const ff = spawn(FF, [
  "-y", "-hide_banner", "-loglevel", "warning",
  "-f", "image2pipe", "-vcodec", format === "jpeg" ? "mjpeg" : "png", "-framerate", String(fps), "-i", "pipe:0",
  "-an", "-c:v", "libx264", "-preset", preset, "-crf", "17", "-pix_fmt", "yuv420p",
  ...(format === "jpeg" ? ["-vf", "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709"] : []),
  "-frames:v", String(frameCount), "-movflags", "+faststart",
  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
  out,
], { stdio: ["pipe", "inherit", "inherit"] });
let ffDone = false;
const ffExit = new Promise((resolve, reject) => {
  ff.on("error", reject);
  ff.on("close", (code) => {
    ffDone = true;
    code === 0 ? resolve(code) : reject(new Error(`ffmpeg exited ${code}`));
  });
});
const started = Date.now();
for (let i = 0; i < frameCount; i++) {
  const frame = startFrame + i;
  const time = frame / fps;
  const dataUrl = format === "jpeg"
    ? await page.evaluate((t) => window.__renderAtJpeg(t, 0.98), time)
    : await page.evaluate((t) => window.__renderAt(t), time);
  if (!ff.stdin.write(Buffer.from(dataUrl.split(",")[1], "base64"))) await once(ff.stdin, "drain");
  if ((i + 1) % 120 === 0 || i + 1 === frameCount) {
    const elapsed = (Date.now() - started) / 1000;
    const rate = (i + 1) / elapsed;
    console.log(`frame ${i + 1}/${frameCount} absolute=${frame} t=${time.toFixed(3)} rate=${rate.toFixed(2)}fps ETA=${Math.round((frameCount - i - 1) / rate)}s`);
  }
  if (ffDone) throw new Error("ffmpeg stopped early");
}
ff.stdin.end();
await ffExit;
await browser.close();
const result = {
  out,
  startFrame,
  frameCount,
  duration: frameCount / fps,
  sourceDuration: timeline.sourceDuration,
  outputDuration: timeline.outputDuration,
  format,
  preset,
  elapsed: (Date.now() - started) / 1000,
  errors,
};
fs.writeFileSync(args.result ? String(args.result) : "work/render-result.json", JSON.stringify(result, null, 2));
console.log(result);
if (errors.length) process.exitCode = 2;