import { spawnSync } from "node:child_process";
import fs from "node:fs";
import crypto from "node:crypto";
import { FF } from "./scripts/ffmpeg-path.mjs";
import { chromium } from "playwright-core";
import chromiumPkg from "@sparticuz/chromium";

const out = "chagol-kando-15-lakh-goat-affair-full-main-60fps-1080x1920.mp4";
const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const run = (args: string[], maxBuffer = 50 * 1024 * 1024) => spawnSync(FF, args, { encoding: "utf8", maxBuffer });
const summary: Record<string, any> = { file: out, expected: { frames: timeline.frameCount, fps: timeline.fps, duration: timeline.outputDuration, width: 1080, height: 1920 } };
if (!fs.existsSync(out)) throw new Error(`Missing final MP4: ${out}`);
summary.bytes = fs.statSync(out).size;
summary.sha256 = crypto.createHash("sha256").update(fs.readFileSync(out)).digest("hex");
const probe = run(["-hide_banner", "-i", out]);
const container = `${probe.stdout || ""}${probe.stderr || ""}`;
fs.writeFileSync("work/final-container.log", container);
summary.container = {
  h264: /Video: h264/.test(container),
  dimensions: container.match(/Video:[^\n]*?(\d{3,5})x(\d{3,5})/)?.slice(1).map(Number) ?? null,
  yuv420p: /yuv420p/.test(container),
  bt709: /bt709/.test(container),
  bt709Full: /yuv420p\(tv, bt709(?:\/bt709(?:\/bt709)?)?, progressive\)/.test(container),
  fps60: /60 fps/.test(container),
  aac: /Audio: aac/.test(container),
  stereo48k: /Audio:[^\n]*48000 Hz, stereo/.test(container),
  duration: Number(container.match(/Duration:\s*(\d+):(\d+):([\d.]+)/)?.slice(1).reduce((a, b, i) => a + Number(b) * [3600, 60, 1][i], 0) ?? 0),
};
const frameRun = run(["-hide_banner", "-y", "-i", out, "-map", "0:v:0", "-f", "framemd5", "work/video.framemd5"]);
const decodeLog = `${frameRun.stdout || ""}${frameRun.stderr || ""}`;
fs.writeFileSync("work/decode-errors.log", decodeLog);
const frameLines = fs.readFileSync("work/video.framemd5", "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
const hashes = frameLines.map((l) => l.trim().split(",").at(-1)!.trim());
let longestIdenticalFrameRun = 1, currentIdenticalRun = 1;
for (let i = 1; i < hashes.length; i++) {
  currentIdenticalRun = hashes[i] === hashes[i - 1] ? currentIdenticalRun + 1 : 1;
  longestIdenticalFrameRun = Math.max(longestIdenticalFrameRun, currentIdenticalRun);
}
summary.video = {
  decodedFrames: frameLines.length,
  uniqueFrames: new Set(hashes).size,
  longestIdenticalFrameRun,
  firstPts: frameLines[0]?.split(",").slice(0, 3),
  lastPts: frameLines.at(-1)?.split(",").slice(0, 3),
};
const detect = run(["-hide_banner", "-i", out, "-map", "0:v:0", "-vf", "blackdetect=d=0.08:pix_th=0.05,freezedetect=n=-50dB:d=0.5", "-an", "-f", "null", "-"]);
const detectLog = `${detect.stdout || ""}${detect.stderr || ""}`;
fs.writeFileSync("work/blackdetect.log", detectLog.split("\n").filter((l) => l.includes("black_")).join("\n"));
fs.writeFileSync("work/freezedetect.log", detectLog.split("\n").filter((l) => l.includes("freeze_")).join("\n"));
summary.video.blackIntervals = [...detectLog.matchAll(/black_start:([\d.]+)/g)].map((m) => Number(m[1]));
summary.video.nearStaticIntervals = [...detectLog.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_end: ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
summary.video.nearStaticNote = "Source holds with very low motion; exact duplicate-frame detection is the acceptance test.";
const audioDecode = run(["-hide_banner", "-y", "-i", out, "-map", "0:a:0", "-c:a", "pcm_s16le", "work/audio/final-decoded.wav"]);
if (audioDecode.status !== 0) throw new Error("Audio decode failed");
const wav = fs.readFileSync("work/audio/final-decoded.wav");
let dataBytes = 0, sr = 0, channels = 0;
for (let off = 12; off + 8 <= wav.length;) {
  const id = wav.toString("ascii", off, off + 4), size = wav.readUInt32LE(off + 4);
  if (id === "fmt ") { channels = wav.readUInt16LE(off + 10); sr = wav.readUInt32LE(off + 12); }
  if (id === "data") { dataBytes = size; break; }
  off += 8 + size + (size % 2);
}
summary.audio = { sampleRate: sr, channels, duration: dataBytes / (sr * channels * 2), decodeErrors: /error/i.test(`${audioDecode.stdout || ""}${audioDecode.stderr || ""}`) };
const ebu = run(["-hide_banner", "-i", out, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"]);
const ebuText = `${ebu.stdout || ""}${ebu.stderr || ""}`;
fs.writeFileSync("work/final-ebur128.log", ebuText);
const integrated = [...ebuText.matchAll(/I:\s*(-?[\d.]+) LUFS/g)].at(-1);
const truePeak = [...ebuText.matchAll(/Peak:\s*(-?[\d.]+) dBFS/g)].at(-1);
summary.audio.integratedLufs = integrated ? Number(integrated[1]) : null;
summary.audio.truePeakDbfs = truePeak ? Number(truePeak[1]) : null;
const silence = run(["-hide_banner", "-i", out, "-map", "0:a:0", "-af", "silencedetect=noise=-55dB:d=0.5", "-f", "null", "-"]);
fs.writeFileSync("work/silence.log", `${silence.stdout || ""}${silence.stderr || ""}`);
// Speech clip integrity after fitting.
summary.speech = timeline.audioSegments.map((s: any) => {
  const r = run(["-hide_banner", "-i", s.file, "-af", "volumedetect", "-f", "null", "-"]);
  const text = `${r.stdout || ""}${r.stderr || ""}`;
  return { id: s.id, rate: s.rate, window: s.window, meanVolume: Number(text.match(/mean_volume:\s*(-?[\d.]+)/)?.[1] ?? -999), maxVolume: Number(text.match(/max_volume:\s*(-?[\d.]+)/)?.[1] ?? -999) };
});
summary.speechOk = summary.speech.every((s: any) => s.meanVolume > -45 && s.maxVolume > -30);
// SRT structure.
const srt = fs.readFileSync("chagol-kando-full-main-60fps-bangla.srt", "utf8").trim();
const blocks = srt.split(/\n\n+/);
const parsed = blocks.map((b) => {
  const lines = b.split("\n");
  const m = lines[1].match(/(\d\d):(\d\d):(\d\d),(\d\d\d) --> (\d\d):(\d\d):(\d\d),(\d\d\d)/);
  if (!m) throw new Error(`Bad SRT cue: ${b}`);
  const n = m.slice(1).map(Number);
  return { t0: n[0] * 3600 + n[1] * 60 + n[2] + n[3] / 1000, t1: n[4] * 3600 + n[5] * 60 + n[6] + n[7] / 1000, text: lines.slice(2).join("\n") };
});
summary.subtitles = { cues: parsed.length, empty: parsed.filter((c) => !c.text.trim()).length, overlaps: parsed.slice(1).filter((c, i) => c.t0 < parsed[i].t1 - 0.0001).length, outOfRange: parsed.filter((c) => c.t0 < 0 || c.t1 > timeline.outputDuration + 0.001 || c.t1 <= c.t0).length, first: parsed[0], last: parsed.at(-1) };
// Caption pixels: compare the renderer with and without subtitles at every cue midpoint.
process.env.LD_LIBRARY_PATH = "/tmp/al2023/lib:" + (process.env.LD_LIBRARY_PATH || "");
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({ args: [...chromiumPkg.args, "--disable-gpu", "--hide-scrollbars"], executablePath: await chromiumPkg.executablePath(), headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const pageErrors: string[] = [];
page.on("pageerror", (e) => pageErrors.push(String(e)));
await page.goto(process.env.RENDER_URL || "http://127.0.0.1:5191/render.html", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
summary.subtitlePixels = [];
for (const cue of timeline.subtitleCues) {
  const t = Math.min(timeline.sourceDuration - 0.01, (cue.t0 + cue.t1) / 2);
  const p = await page.evaluate((time) => window.__probeSubtitle(time), t);
  summary.subtitlePixels.push({ id: cue.id, t, ...p });
}
await browser.close();
summary.subtitlePixelsOk = summary.subtitlePixels.every((p: any) => p.changed > 1000 && p.maxY >= 1400 && p.maxX > p.minX && p.maxY > p.minY);
summary.pageErrors = pageErrors;
// Sampled contact sheet for packaging.
run(["-hide_banner", "-y", "-i", out, "-vf", "fps=1/10,scale=270:480,tile=4x3", "-frames:v", "1", "-q:v", "3", "work/contact-sheet.jpg"]);
fs.mkdirSync("qc", { recursive: true });
fs.copyFileSync("work/contact-sheet.jpg", "qc/contact-sheet.jpg");
for (const [name, data] of Object.entries({ "qc-summary.json": summary, "subtitle-qc.json": { structure: summary.subtitles, pixels: summary.subtitlePixels }, "final-loudness.json": { integratedLufs: summary.audio.integratedLufs, truePeakDbfs: summary.audio.truePeakDbfs } })) {
  const content = JSON.stringify(data, null, 2);
  fs.writeFileSync(`work/${name}`, content);
  fs.writeFileSync(`qc/${name}`, content);
}
const checks = {
  container: summary.container.h264 && summary.container.dimensions?.[0] === 1080 && summary.container.dimensions?.[1] === 1920 && summary.container.yuv420p && summary.container.bt709 && summary.container.bt709Full && summary.container.fps60 && summary.container.aac && summary.container.stereo48k && Math.abs(summary.container.duration - timeline.outputDuration) < 0.05,
  exactFrames: summary.video.decodedFrames === timeline.frameCount && summary.video.uniqueFrames === timeline.frameCount,
  noDecodeErrors: !/error/i.test(decodeLog),
  noBlack: summary.video.blackIntervals.length === 0,
  noFreeze: summary.video.longestIdenticalFrameRun === 1,
  audio: Math.abs(summary.audio.duration - timeline.outputDuration) < 0.05 && summary.audio.sampleRate === 48000 && summary.audio.channels === 2 && !summary.audio.decodeErrors,
  loudness: Math.abs(summary.audio.integratedLufs - -16.02) < 0.25 && summary.audio.truePeakDbfs <= -1.5,
  speech: summary.speechOk,
  subtitles: summary.subtitles.cues === timeline.subtitleCues.length && summary.subtitles.empty === 0 && summary.subtitles.overlaps === 0 && summary.subtitles.outOfRange === 0,
  subtitlePixels: summary.subtitlePixelsOk,
  noPageErrors: pageErrors.length === 0,
};
summary.checks = checks;
summary.pass = Object.values(checks).every(Boolean);
fs.writeFileSync("work/qc-summary.json", JSON.stringify(summary, null, 2));
fs.writeFileSync("qc/qc-summary.json", JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ pass: summary.pass, checks, container: summary.container, video: summary.video, audio: summary.audio, subtitles: summary.subtitles, subtitlePixelsOk: summary.subtitlePixelsOk, bytes: summary.bytes, sha256: summary.sha256 }, null, 2));
if (!summary.pass) process.exitCode = 2;