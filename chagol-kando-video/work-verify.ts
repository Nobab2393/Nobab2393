import { chromium } from "playwright-core";
import chromiumPkg from "@sparticuz/chromium";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FF = (await import("./scripts/ffmpeg-path.mjs")).FF;
const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const finalFile = "chagol-kando-15-lakh-goat-affair-60fps-1080x1920.mp4";
const run = (args: string[], log?: string) => {
  const r = spawnSync(FF, args, { encoding: "utf8", maxBuffer: 40 * 1024 * 1024 });
  const text = `${r.stdout || ""}${r.stderr || ""}`;
  if (log) fs.writeFileSync(log, text);
  return { status: r.status, text };
};

const decode = run(["-v", "error", "-i", finalFile, "-f", "null", "-"], "work/decode-errors.log");
const framemd5 = run(["-hide_banner", "-loglevel", "error", "-i", finalFile, "-map", "0:v:0", "-f", "framemd5", "-"], "work/video.framemd5");
const black = run(["-hide_banner", "-i", finalFile, "-map", "0:v:0", "-an", "-vf", "blackdetect=d=0.08:pix_th=0.02", "-f", "null", "-"], "work/blackdetect.log");
const freeze = run(["-hide_banner", "-i", finalFile, "-map", "0:v:0", "-an", "-vf", "freezedetect=n=0.003:d=0.5", "-f", "null", "-"], "work/freezedetect.log");
const silence = run(["-hide_banner", "-i", finalFile, "-map", "0:a:0", "-vn", "-af", "silencedetect=noise=-50dB:d=0.25", "-f", "null", "-"], "work/silence.log");

const stamp = (sec: number) => {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, z = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(z).padStart(3, "0")}`;
};
const srt = fs.readFileSync("chagol-kando-15-lakh-goat-affair-60fps-bangla.srt", "utf8").trim();
const expectedSrt = timeline.subtitleCues.map((cue: any, i: number) => `${i + 1}\n${stamp(cue.t0)} --> ${stamp(cue.t1)}\n${cue.text}\n`).join("\n").trim();
const frameLines = fs.readFileSync("work/video.framemd5", "utf8").split("\n").filter((line) => /^\d+,/.test(line));
const hashes = frameLines.map((line) => line.split(",").pop()!.trim());
const loudness = JSON.parse(fs.readFileSync("work/final-loudness.json", "utf8"));
const containerLog = fs.readFileSync("work/final-container.log", "utf8");
const videoStream = containerLog.split("\n").find((line) => line.includes("Video:")) || "";
const audioStream = containerLog.split("\n").find((line) => line.includes("Audio:")) || "";
const durationMatch = containerLog.match(/Duration: (\d+):(\d+):([\d.]+)/);
const containerDuration = durationMatch ? Number(durationMatch[1]) * 3600 + Number(durationMatch[2]) * 60 + Number(durationMatch[3]) : 0;
const containerSpecPass = /Video: h264/.test(videoStream) && /1080x1920/.test(videoStream) && /60 fps/.test(videoStream) && /Audio: aac/.test(audioStream) && /48000 Hz/.test(audioStream) && /stereo/.test(audioStream) && Math.abs(containerDuration - timeline.outputDuration) < 0.02;
const sortedAudio = [...timeline.audioSegments].sort((a: any, b: any) => a.t0 - b.t0);
const gaps = sortedAudio.slice(1).map((seg: any, i: number) => Number((seg.t0 - sortedAudio[i].t1).toFixed(6)));

process.env.LD_LIBRARY_PATH = "/tmp/al2023/lib:" + (process.env.LD_LIBRARY_PATH || "");
chromiumPkg.setGraphicsMode = false;
const browser = await chromium.launch({
  args: [...chromiumPkg.args, "--disable-gpu", "--hide-scrollbars"],
  executablePath: await chromiumPkg.executablePath(),
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const pageErrors: string[] = [];
page.on("pageerror", (error) => pageErrors.push(String(error)));
await page.goto(process.env.RENDER_URL || "http://127.0.0.1:5189/render.html", { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__ready === true);
await page.evaluate((scenes) => window.__applyScenes(scenes), timeline.scenes);

fs.mkdirSync("work/qc-frames", { recursive: true });
const subtitleChecks: any[] = [];
for (const cue of timeline.subtitleCues) {
  const mid = (cue.t0 + cue.t1) / 2;
  const probe = await page.evaluate((t) => window.__probeSubtitle(t), mid);
  const png = `work/qc-frames/${cue.id}.png`;
  const extract = run(["-y", "-hide_banner", "-loglevel", "error", "-ss", String(mid), "-i", finalFile, "-frames:v", "1", png]);
  const stat = spawnSync("convert", [png, "-format", "%[fx:mean*255] %[fx:standard_deviation*255]", "info:"], { encoding: "utf8" });
  const [mean, std] = String(stat.stdout || "").trim().split(/\s+/).map(Number);
  subtitleChecks.push({
    id: cue.id,
    sceneId: cue.sceneId,
    kind: cue.kind,
    text: cue.text,
    mid: Number(mid.toFixed(6)),
    ...probe,
    finalFrameMean: mean,
    finalFrameStdDev: std,
    extractExit: extract.status,
  });
  console.log(`${cue.id}: changed=${probe.changed} bounds=${probe.minX},${probe.minY}-${probe.maxX},${probe.maxY} mean=${mean?.toFixed(1)} std=${std?.toFixed(1)}`);
}
await browser.close();

const dialogueScenes = timeline.scenes.filter((scene: any) => scene.dialogue);
const summary = {
  source: {
    title: timeline.title,
    duration: timeline.sourceDuration,
    scenes: timeline.scenes.length,
    outputDuration: timeline.outputDuration,
    fps: timeline.fps,
    frameCount: timeline.frameCount,
    width: timeline.width,
    height: timeline.height,
  },
  final: {
    container: "H.264 High / yuv420p / AAC-LC stereo 48 kHz",
    containerSpecPass,
    bytes: fs.statSync(finalFile).size,
    decodedFrames: frameLines.length,
    uniqueFrames: new Set(hashes).size,
    framemd5Exit: framemd5.status,
    decodeExit: decode.status,
    decodeErrors: decode.text.trim() || null,
    blackIntervals: (black.text.match(/black_start/g) || []).length,
    freezeIntervals: (freeze.text.match(/freeze_start/g) || []).length,
    silenceIntervals: (silence.text.match(/silence_start/g) || []).length,
    loudness,
  },
  narration: {
    voices: timeline.voices,
    voiceClips: timeline.audioSegments.length,
    rates: timeline.audioSegments.map((segment: any) => segment.rate),
    maxRate: Math.max(...timeline.audioSegments.map((segment: any) => segment.rate)),
    gaps,
    minimumGapSeconds: Math.min(...gaps),
    overlapCount: gaps.filter((gap) => gap < 0).length,
    dialogueWindows: dialogueScenes.map((scene: any) => ({
      sceneId: scene.id,
      character: scene.dialogue.character,
      at: scene.dialogue.at,
      until: scene.dialogue.until,
      duration: scene.dialogue.until - scene.dialogue.at,
    })),
  },
  subtitles: {
    srtExactMatch: srt === expectedSrt,
    cueCount: timeline.subtitleCues.length,
    checks: subtitleChecks,
    allWithinFrame: subtitleChecks.every((x) => x.changed > 500 && x.minX >= 0 && x.maxX < 1080 && x.minY >= 0 && x.maxY < 1920),
    allChangedPixels: subtitleChecks.every((x) => x.changed > 500),
    allFinalFramesNonBlank: subtitleChecks.every((x) => x.extractExit === 0 && x.finalFrameMean > 20 && x.finalFrameStdDev > 10),
    pageErrors,
  },
};
const pass = containerSpecPass
  && summary.final.decodedFrames === timeline.frameCount
  && summary.final.uniqueFrames === timeline.frameCount
  && framemd5.status === 0
  && decode.status === 0
  && !summary.final.decodeErrors
  && summary.final.blackIntervals === 0
  && summary.final.freezeIntervals === 0
  && summary.subtitles.srtExactMatch
  && summary.subtitles.allWithinFrame
  && summary.subtitles.allChangedPixels
  && summary.subtitles.allFinalFramesNonBlank
  && summary.narration.overlapCount === 0
  && summary.narration.maxRate === 1
  && dialogueScenes.length === 2
  && Math.abs(Number(loudness.input_i) + 16) < 0.15
  && Number(loudness.input_tp) <= -1.5
  && pageErrors.length === 0;
(summary as any).pass = pass;
fs.writeFileSync("work/qc-summary.json", JSON.stringify(summary, null, 2));
fs.writeFileSync("work/subtitle-qc.json", JSON.stringify(subtitleChecks, null, 2));
console.log(JSON.stringify({
  pass,
  final: summary.final,
  narration: summary.narration,
  subtitles: {
    srtExactMatch: summary.subtitles.srtExactMatch,
    allWithinFrame: summary.subtitles.allWithinFrame,
    allChangedPixels: summary.subtitles.allChangedPixels,
    allFinalFramesNonBlank: summary.subtitles.allFinalFramesNonBlank,
  },
}, null, 2));
if (!pass) process.exitCode = 1;
