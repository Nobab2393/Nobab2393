import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { FF } from "./scripts/ffmpeg-path.mjs";
import { DIALOGUE, TOTAL, VO } from "./src/engine/script";

const ROOT = process.cwd();
const SR = 48000;
const FPS = 60;
const FRAME_COUNT = Math.round(TOTAL * FPS);
const OUTPUT_DURATION = FRAME_COUNT / FPS;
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

type Clip = {
  id: string;
  kind: "narration" | "dialogue";
  who: "narrator" | "ifat" | "motiur";
  voiceId: string;
  text: string;
  raw: string;
  t0: number;
  t1: number;
  index: number;
};
const clips: Clip[] = [
  ...VO.map((v, i) => ({
    id: `vo-${String(i + 1).padStart(2, "0")}`,
    kind: "narration" as const,
    who: "narrator" as const,
    voiceId: "voice-73",
    text: v.text,
    raw: path.join(ROOT, `voice-raw/vo-${String(i + 1).padStart(2, "0")}.mp3`),
    t0: v.t0,
    t1: v.t1,
    index: i,
  })),
  ...DIALOGUE.map((d, i) => ({
    id: d.who === "ifat" ? "ifat-dialogue" : "matiur-dialogue",
    kind: "dialogue" as const,
    who: d.who,
    voiceId: d.who === "ifat" ? "voice-74" : "voice-75",
    text: d.text,
    raw: path.join(ROOT, `voice-raw/${d.who === "ifat" ? "ifat-dialogue" : "matiur-dialogue"}.wav`),
    t0: d.t0,
    t1: d.t1,
    index: i,
  })),
];

const segments: any[] = [];
for (const clip of clips) {
  if (!fs.existsSync(clip.raw)) throw new Error(`Missing speech recording: ${clip.raw}`);
  const info = trimSilence(clip.raw);
  const window = clip.t1 - clip.t0;
  const speechBudget = Math.max(0.1, window - 0.04);
  const rate = Math.max(1, info.activeDuration / speechBudget);
  const file = path.join(OUT, `${clip.id}.wav`);
  const targetSamples = Math.round(window * SR);
  const filters = [
    `atrim=start=${info.sourceStart.toFixed(6)}:end=${info.sourceEnd.toFixed(6)}`,
    "asetpts=PTS-STARTPTS",
    ...(rate > 1.000001 ? [`atempo=${rate.toFixed(8)}`] : []),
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
  execFileSync(FF, ["-y", "-hide_banner", "-loglevel", "error", "-i", clip.raw, "-af", filters.join(","), "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", file]);
  const actualDuration = wavDuration(file);
  if (Math.abs(actualDuration - window) > 1 / SR) throw new Error(`${clip.id}: ${actualDuration} != ${window}`);
  segments.push({
    ...clip,
    raw: path.relative(ROOT, clip.raw),
    file: path.relative(ROOT, file),
    ...info,
    window,
    rate,
    actualDuration,
    naturalRate: rate <= 1.000001,
  });
  console.log(`${clip.id}: active=${info.activeDuration.toFixed(3)}s window=${window.toFixed(3)}s rate=${rate.toFixed(3)}x`);
}
segments.sort((a, b) => a.t0 - b.t0);
for (let i = 1; i < segments.length; i++) {
  if (segments[i].t0 < segments[i - 1].t1 - 1e-6) throw new Error(`Speech overlap: ${segments[i - 1].id} / ${segments[i].id}`);
}
const clean = (s: string) => s.replace(/\*\*/g, "");
const subtitleCues: any[] = [];
VO.forEach((v, i) => {
  const next = VO[i + 1];
  const end = Math.max(v.t1 + 0.3, next && next.t0 - v.t1 < 0.7 ? next.t0 : 0);
  subtitleCues.push({ id: `vo-${i + 1}`, kind: "narration", text: clean(v.text), t0: Math.max(0, v.t0 - 0.05), t1: end });
});
DIALOGUE.forEach((d, i) => subtitleCues.push({ id: `${d.who}-dialogue`, kind: "dialogue", text: clean(d.text), t0: Math.max(0, d.t0 - 0.1), t1: d.t1 + 0.25 }));
subtitleCues.sort((a, b) => a.t0 - b.t0);
// renderOverlay gives the earlier narration cue priority in the 50 ms lead-in;
// mirror that priority so the SRT never displays two captions simultaneously.
for (let i = 1; i < subtitleCues.length; i++) {
  if (subtitleCues[i].t0 < subtitleCues[i - 1].t1) subtitleCues[i].t0 = subtitleCues[i - 1].t1;
}
const timeline = {
  id: "chagol-kando-15-lakh-goat-affair-full-main",
  title: "The 15 Lakh Goat Affair / ১৫ লাখ টাকার ছাগল কাণ্ড",
  sourceDuration: TOTAL,
  fps: FPS,
  frameCount: FRAME_COUNT,
  outputDuration: OUTPUT_DURATION,
  width: 1080,
  height: 1920,
  voices: { narrator: "voice-73", ifat: "voice-74", matiur: "voice-75" },
  speechPolicy: "Natural 1.0x where possible; minimum atempo increase only when required by the locked source window.",
  audioSegments: segments.map(({ raw, ...s }) => s),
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
fs.writeFileSync(path.join(ROOT, "chagol-kando-full-main-60fps-bangla.srt"), subtitleCues.map((c, i) => `${i + 1}\n${stamp(c.t0)} --> ${stamp(c.t1)}\n${c.text}\n`).join("\n"));
const changed = segments.filter((s) => !s.naturalRate);
console.log({ sourceDuration: TOTAL, frameCount: FRAME_COUNT, outputDuration: OUTPUT_DURATION, clips: segments.length, natural: segments.length - changed.length, fitted: changed.length, maxRate: Math.max(...segments.map((s) => s.rate)), srtCues: subtitleCues.length });