import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { FF } from "./scripts/ffmpeg-path.mjs";
import { DURATION, SOURCE_LINES, CLOSING_LINE } from "./src/engine/story";

const ROOT = process.cwd();
const SR = 48000;
const FPS = 60;
const SOURCE_DURATION = DURATION;
const FRAME_COUNT = 3360;
const OUTPUT_DURATION = 56.0;
const OUT = path.join(ROOT, "work/audio/voices");
fs.mkdirSync(OUT, { recursive: true });

function probeDuration(file: string) {
  const run = spawnSync(FF, ["-hide_banner", "-i", file], { encoding: "utf8" });
  const text = `${run.stdout || ""}${run.stderr || ""}`;
  const m = text.match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
  if (!m) throw new Error(`Cannot probe duration: ${file}`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}
function wavDuration(file: string) {
  const b = fs.readFileSync(file);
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
  throw new Error(`No WAV data: ${file}`);
}
function trimSilence(raw: string) {
  const duration = probeDuration(raw);
  const run = spawnSync(FF, ["-hide_banner", "-i", raw, "-af", "silencedetect=noise=-45dB:d=0.08", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
  const log = `${run.stdout || ""}${run.stderr || ""}`;
  const events: { kind: string; at: number }[] = [];
  for (const line of log.split("\n")) {
    let m = line.match(/silence_start:\s*([\d.]+)/);
    if (m) events.push({ kind: "start", at: Number(m[1]) });
    m = line.match(/silence_end:\s*([\d.]+)/);
    if (m) events.push({ kind: "end", at: Number(m[1]) });
  }
  let leadEnd = 0;
  if (events[0]?.kind === "start" && events[0].at <= 0.15 && events[1]?.kind === "end") leadEnd = events[1].at;
  let trailStart = duration;
  const last = events[events.length - 1];
  if (last?.kind === "start" && last.at >= duration - 0.2) trailStart = last.at;
  const sourceStart = Math.max(0, leadEnd - 0.02);
  const sourceEnd = Math.min(duration, trailStart + 0.04);
  return { rawDuration: duration, sourceStart, sourceEnd, activeDuration: sourceEnd - sourceStart };
}
function atempoChain(rate: number) {
  if (rate <= 1.000001) return [];
  const parts: number[] = [];
  let remaining = rate;
  while (remaining > 2) { parts.push(2); remaining /= 2; }
  parts.push(remaining);
  return parts.map((r) => `atempo=${r.toFixed(8)}`);
}

const clipDefs = [
  { id: "line-01", line: 0, file: "line-01.mp3", t0: 0.4, t1: 4.5, who: "dadu", spoken: "একবার এক লোক মোমো খেতে গেল।" },
  { id: "line-02", line: 1, file: "line-02.wav", t0: 5.1, t1: 11.75, who: "dadu", spoken: "তার মোমোতে একটা চুল বের হলো। তার সঙ্গে মোমোওয়ালার প্রচণ্ড ঝগড়া হলো, দুজনের মধ্যে হাতাহাতিও হলো।" },
  { id: "line-03", line: 2, file: "line-03.mp3", t0: 12.35, t1: 17.65, who: "rafik", spoken: "বাইনচোদ, আমার মোমোতে চুল এলো কীভাবে? মোমো বানাতে জানিস না?" },
  { id: "line-04", line: 3, file: "line-04.mp3", t0: 18.3, t1: 22.65, who: "dadu", spoken: "এত মারল যে তাকে একদম কুত্তা বানিয়ে দিল।" },
  { id: "line-05", line: 4, file: "line-05.wav", t0: 23.35, t1: 29.65, who: "karim", spoken: "দোকানদার বলল, ঠিক আছে বাইনচোদ, একটা চুল বের হইছে বলে আমার গাঁড় মেরে দিল। এবার আমি ওর গাঁড় মারব।" },
  { id: "line-06", line: 5, file: "line-06.mp3", t0: 30.15, t1: 35.65, who: "dadu", spoken: "সে তিন চার জন লোক নিয়ে ধাওয়া করল। লোকটা পালিয়ে একটা পতিতালয়ে ঢুকে গেল, এরাও ঢুকে গেল।" },
  { id: "line-07", line: 6, file: "line-07.mp3", t0: 36.55, t1: 42.65, who: "dadu", spoken: "সেখানে দেখে, একটা ঘরে লোকটা আর একটা মেয়ে, লোকটা তার ওপর ঝুঁকে চাটতাছে।" },
  { id: "line-08", line: 7, file: "line-08.mp3", t0: 43.45, t1: 48.75, who: "karim", spoken: "বাইনচোদ, আমার মোমোতে একটা চুল বের হইছে বলে তুই আমার এত গাঁড় মারলি, ওখানে দেখ কত চুল!" },
  { id: "line-09", line: 8, file: "line-09.mp3", t0: 49.05, t1: 53.6, who: "rafik", spoken: "দেখ ভাই, আমি নীতির পাকা মানুষ। এর ভেতর থেকে যদি মোমো বের হয়, তাহলে এর মা চুদে দেব।" },
  { id: "line-10-closing", line: 9, file: "line-10-closing.mp3", t0: 53.85, t1: 55.75, who: "rafik", spoken: "বাইনচোদ, আর লাস্টে চুদে দিব।" },
];

const segments: any[] = [];
for (const def of clipDefs) {
  const line = def.line < SOURCE_LINES.length ? SOURCE_LINES[def.line] : CLOSING_LINE;
  const raw = path.join(ROOT, "voice-natural", def.file);
  if (!fs.existsSync(raw)) throw new Error(`Missing speech recording: ${raw}`);
  const info = trimSilence(raw);
  const window = def.t1 - def.t0;
  const speechBudget = Math.max(0.05, window - 0.02);
  const rate = Math.max(1, info.activeDuration / speechBudget);
  const file = path.join(OUT, `${def.id}.wav`);
  const targetSamples = Math.max(1, Math.round(window * SR));
  const filters = [
    `atrim=start=${info.sourceStart.toFixed(6)}:end=${info.sourceEnd.toFixed(6)}`,
    "asetpts=PTS-STARTPTS",
    ...atempoChain(rate),
    "aresample=48000",
    "highpass=f=65",
    "lowpass=f=15000",
    "equalizer=f=250:t=q:w=1.0:g=-1.5",
    "equalizer=f=3200:t=q:w=1.0:g=2.5",
    "acompressor=threshold=0.125:ratio=2:attack=10:release=100:makeup=1.12",
    "afade=t=in:st=0:d=0.005",
    `afade=t=out:st=${Math.max(0, window - 0.012).toFixed(6)}:d=0.012`,
    `atrim=end_sample=${targetSamples}`,
    `apad=whole_len=${targetSamples}`,
  ];
  execFileSync(FF, ["-y", "-hide_banner", "-loglevel", "error", "-i", raw, "-af", filters.join(","), "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", file]);
  const actualDuration = wavDuration(file);
  if (Math.abs(actualDuration - window) > 1 / SR) throw new Error(`${def.id}: ${actualDuration} != ${window}`);
  segments.push({
    id: def.id,
    kind: def.line === 9 ? "closing" : SOURCE_LINES[def.line].id === "nar" ? "narration" : "dialogue",
    who: def.who,
    voiceId: def.who === "dadu" ? "voice-86" : def.who === "rafik" ? "voice-84" : "voice-85",
    spokenText: def.spoken,
text: line.sub.replace(/[{}«»]/g, ""),
    sourceLineIndex: def.line,
    t0: def.t0,
    t1: def.t1,
    file: path.relative(ROOT, file),
    raw: path.relative(ROOT, raw),
    ...info,
    window,
    rate,
    actualDuration,
    naturalRate: rate <= 1.000001,
  });
  console.log(`${def.id}: active=${info.activeDuration.toFixed(3)}s window=${window.toFixed(3)}s rate=${rate.toFixed(3)}x`);
}
segments.sort((a, b) => a.t0 - b.t0);
for (let i = 1; i < segments.length; i++) if (segments[i].t0 < segments[i - 1].t1 - 1e-6) throw new Error(`Speech overlap: ${segments[i - 1].id} / ${segments[i].id}`);

// Match drawSubs for the nine source cues (including the disclosed final
// retime), then add the user's closing cue at the end of the same 56-second film.
const subtitleCues: any[] = [];
for (let i = 0; i < SOURCE_LINES.length; i++) {
  const line = SOURCE_LINES[i];
  const t0 = Math.max(0, line.t0 - 0.1);
  const nextLine = i + 1 < SOURCE_LINES.length ? SOURCE_LINES[i + 1] : CLOSING_LINE;
  const nextStart = nextLine.t0 - 0.1;
  const t1 = Math.min(OUTPUT_DURATION, line.t1 + 0.35, nextStart);
  subtitleCues.push({ id: `line-${String(i + 1).padStart(2, "0")}`, kind: line.id === "nar" ? "narration" : "dialogue", who: line.id === "nar" ? "dadu" : line.id === "R" ? "rafik" : "karim", text: line.sub.replace(/[{}«»]/g, ""), t0, t1, sourceT0: line.t0, sourceT1: line.t1 });
}
subtitleCues.push({ id: "line-10-closing", kind: "closing", who: "rafik", text: CLOSING_LINE.sub, t0: CLOSING_LINE.t0 - 0.1, t1: OUTPUT_DURATION, sourceT0: null, sourceT1: null });
const timeline = {
  id: "momo-er-chul-56s-uncensored",
  title: "মোমোর চুল",
  sourceDuration: SOURCE_DURATION,
  sourceFrameCount: FRAME_COUNT,
  sourceLineCount: SOURCE_LINES.length,
  outputCues: SOURCE_LINES.length + 1,
  outputDuration: OUTPUT_DURATION,
  frameCount: FRAME_COUNT,
  fps: FPS,
  width: 2160,
  height: 3840,
  structure: "56.0-second / 3360-frame uncensored cut. The first seven source cues are unchanged. To fit the user-added closing line without a 5x time-crush, source cue 8 moves from 43.3–49.7 to 43.3–48.9, source cue 9 from 50.3–55.4 to 49.0–53.7, and the new closing cue runs 53.8–55.9.",
  voices: { dadu: "voice-86", rafik: "voice-84", karim: "voice-85" },
  uncensoredReplacements: { "গাঁড়": 3, "চাটতাছে": 1, "বাইনচোদ": 4, "চুদে": 2 },
  sourceBleeps: 0,
  speechPolicy: "Fresh natural Bangla takes for this separate cut. Source dialogue is fitted inside its authored windows except the explicitly retimed final two cues. The closing line is fitted into the last 1.9 seconds at a disclosed rate rather than being dropped or hidden in an extended runtime.",
  audioSegments: segments,
  subtitleCues,
};
fs.mkdirSync(path.join(ROOT, "work"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "work/timeline.json"), JSON.stringify(timeline, null, 2));
fs.writeFileSync(path.join(ROOT, "work/audio/speech-timing.json"), JSON.stringify(segments, null, 2));
const stamp = (sec: number) => {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, z = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(z).padStart(3, "0")}`;
};
fs.writeFileSync(path.join(ROOT, "momo-er-chul-56s-uncensored-bangla.srt"), subtitleCues.map((c, i) => `${i + 1}\n${stamp(c.t0)} --> ${stamp(c.t1)}\n${c.text}\n`).join("\n"));
console.log({ sourceDuration: SOURCE_DURATION, outputDuration: OUTPUT_DURATION, frameCount: FRAME_COUNT, sourceLines: SOURCE_LINES.length, outputCues: subtitleCues.length, speechClips: segments.length, maxRate: Math.max(...segments.map((s) => s.rate)), srtCues: subtitleCues.length });