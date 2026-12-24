import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { buildEpisode } from "./src/engine/episode";

const ROOT = process.cwd();
const bundledFfmpeg = path.resolve("../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2");
const FF = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : "ffmpeg");
const outDir = path.join(ROOT, "work/audio/voices");
fs.mkdirSync(outDir, { recursive: true });
const program = buildEpisode();
function probeDuration(file: string) {
  const r = spawnSync(FF, ["-hide_banner", "-i", file], { encoding: "utf8" });
  return `${r.stdout || ""}${r.stderr || ""}`;
}
function wavDurationExact(file: string) {
  const b = fs.readFileSync(file);
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") throw new Error(`not WAV: ${file}`);
  const sampleRate = b.readUInt32LE(24);
  const channels = b.readUInt16LE(22);
  const bits = b.readUInt16LE(34);
  let off = 12;
  while (off + 8 <= b.length) {
    const id = b.toString("ascii", off, off + 4);
    const size = b.readUInt32LE(off + 4);
    if (id === "data") return size / (sampleRate * channels * (bits / 8));
    off += 8 + size + (size % 2);
  }
  throw new Error(`no data chunk: ${file}`);
}
function seconds(line: string) {
  const m = line.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!m) throw new Error("duration parse failed");
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}
function silenceInfo(file: string, dur: number) {
  const r = spawnSync(FF, ["-hide_banner", "-i", file, "-af", "silencedetect=noise=-45dB:d=0.12", "-f", "null", "-"], { encoding: "utf8" });
  const text = `${r.stdout || ""}${r.stderr || ""}`;
  const starts: number[] = [], ends: number[] = [];
  for (const line of text.split("\n")) {
    let m = line.match(/silence_start:\s*([\d.]+)/); if (m) starts.push(Number(m[1]));
    m = line.match(/silence_end:\s*([\d.]+)/); if (m) ends.push(Number(m[1]));
  }
  const lead = starts[0] <= 0.15 && ends.length ? ends[0] : 0;
  const lastEnd = ends[ends.length - 1] ?? -1;
  const lastStart = starts[starts.length - 1] ?? dur;
  const trail = lastEnd >= dur - 0.03 ? lastStart : dur;
  return { lead, trail };
}
const segments = [];
const sorted = [...program.segments].sort((a,b) => a.t0 - b.t0);
for (let i = 0; i < sorted.length; i++) {
  const s = sorted[i];
  const raw = path.join(ROOT, "voice-raw", s.who, `${s.id}.wav`);
  if (!fs.existsSync(raw)) throw new Error(`missing ${raw}`);
  const dur = seconds(probeDuration(raw));
  const { lead, trail } = silenceInfo(raw, dur);
  const sourceStart = Math.max(0, lead - 0.02);
  const sourceEnd = Math.min(dur, trail + 0.04);
  const natural = sourceEnd - sourceStart;
  const authoredWindow = s.t1 - s.t0;
  const nextT0 = sorted[i + 1]?.t0;
  const maxEnd = nextT0 == null ? program.duration - 0.06 : nextT0 - 0.06;
  const required = natural / authoredWindow;
  let rate = 1;
  let t1 = s.t0 + natural;
  if (natural > authoredWindow) {
    if (required <= 1.6) {
      rate = required;
      t1 = s.t1;
    } else {
      rate = 1.6;
      t1 = s.t0 + natural / rate;
    }
  }
  if (t1 > maxEnd + 1e-6) {
    // Only use the remaining gap if the 1.6x safety ceiling was not enough.
    rate = natural / (maxEnd - s.t0);
    t1 = maxEnd;
  }
  if (rate > 1.601) throw new Error(`${s.id}: cannot fit without >1.6x speech (${rate.toFixed(3)})`);
  const processed = path.join(outDir, `${s.id}.wav`);
  const fadeOut = Math.max(0, natural / rate - 0.012);
  const filter = [
    `atrim=start=${sourceStart.toFixed(6)}:end=${sourceEnd.toFixed(6)}`,
    "asetpts=PTS-STARTPTS",
    `atempo=${rate.toFixed(8)}`,
    "aresample=48000",
    "highpass=f=60",
    "lowpass=f=15000",
    "afade=t=in:st=0:d=0.005",
    `afade=t=out:st=${fadeOut.toFixed(6)}:d=0.012`,
  ].join(",");
  execFileSync(FF, ["-y", "-hide_banner", "-loglevel", "error", "-i", raw, "-af", filter, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", processed]);
  const actual = wavDurationExact(processed);
  const actualT1 = s.t0 + actual;
  if (actualT1 > maxEnd + 0.03) throw new Error(`${s.id}: encoded clip overlaps the next safe boundary (${actualT1.toFixed(3)} > ${maxEnd.toFixed(3)})`);
  segments.push({
    id: s.id, who: s.who, text: s.text, pitch: s.pitch,
    sourceStart: Number(sourceStart.toFixed(6)), sourceEnd: Number(sourceEnd.toFixed(6)), rawDuration: Number(dur.toFixed(6)),
    naturalDuration: Number(natural.toFixed(6)), rate: Number(rate.toFixed(8)),
    t0: s.t0, t1: Number(actualT1.toFixed(6)), fittedT1: Number(t1.toFixed(6)), actualDuration: Number(actual.toFixed(6)),
    file: path.relative(ROOT, processed), voiceId: s.who === "faruk" ? "voice-72" : "voice-71",
    maxEnd,
  });
  console.log(`${s.id}: raw=${dur.toFixed(3)} active=${natural.toFixed(3)} rate=${rate.toFixed(3)}x window=${s.t0.toFixed(2)}-${t1.toFixed(3)} actual=${actual.toFixed(3)}`);
}
const frameCount = Math.round(program.duration * 24);
const timeline = {
  id: program.id, title: program.title, sourceDuration: program.duration, fps: 24, frameCount,
  outputDuration: frameCount / 24, width: 1080, height: 1920,
  segments, sfxCount: program.sfx.length, music: program.music,
};
fs.writeFileSync(path.join(ROOT, "work/timeline.json"), JSON.stringify(timeline, null, 2));
console.log(`timeline: ${frameCount} frames, ${frameCount / 24}s; ${program.sfx.length} SFX events`);
