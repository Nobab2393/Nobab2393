import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";
const wav = "work/audio/final-mono.wav";
execFileSync(FF, ["-y", "-hide_banner", "-loglevel", "error", "-i", "momo-er-chul-57.6s-60fps-2160x3840.mp4", "-map", "0:a:0", "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", wav], { stdio: "inherit" });
const b = fs.readFileSync(wav);
let off = 12;
let dataOff = -1, dataSize = 0;
while (off + 8 <= b.length) {
  const id = b.toString("ascii", off, off + 4);
  const size = b.readUInt32LE(off + 4);
  if (id === "data") { dataOff = off + 8; dataSize = size; break; }
  off += 8 + size + (size % 2);
}
if (dataOff < 0) throw new Error("No WAV data");
const samples = new Float64Array(dataSize / 2);
for (let i = 0; i < samples.length; i++) samples[i] = b.readInt16LE(dataOff + i * 2) / 32768;
const SR = 48000;
function toneRms(t0, dur) {
  const start = Math.round(t0 * SR), n = Math.round(dur * SR);
  let re = 0, im = 0;
  for (let i = 0; i < n; i++) {
    const phase = 2 * Math.PI * 1000 * i / SR;
    re += samples[start + i] * Math.cos(phase);
    im -= samples[start + i] * Math.sin(phase);
  }
  return Math.sqrt(re * re + im * im) / n * Math.SQRT2;
}
const bleeps = [12.2, 25.142, 44.2, 55.34];
const checks = bleeps.map((t) => {
  const active = toneRms(t + 0.1, 0.16);
  const before = toneRms(Math.max(0, t - 0.4), 0.16);
  const after = toneRms(t + 0.62, 0.16);
  const baseline = Math.max(before, after, 0.000001);
  const ratio = active / baseline;
  return { t, active1kRms: active, before1kRms: before, after1kRms: after, ratio };
});
for (const c of checks) {
  if (!(c.active1kRms > 0.01 && c.ratio > 3)) throw new Error(`Bleep not clearly detected at ${c.t}: ${JSON.stringify(c)}`);
}
const report = { status: "PASS", frequencyHz: 1000, checks };
fs.writeFileSync("qc/bleep-check.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
