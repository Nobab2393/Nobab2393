import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { FF } from "./scripts/ffmpeg-path.mjs";
const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const amixHelp = execFileSync(FF, ["-hide_banner", "-h", "filter=amix"], { encoding: "utf8" });
const modernAmix = amixHelp.includes("normalize");
const mixFilter = modernAmix
  ? `amix=inputs=${timeline.audioSegments.length}:duration=longest:normalize=0`
  : `amix=inputs=${timeline.audioSegments.length}:duration=longest:dropout_transition=0,volume=${timeline.audioSegments.length}`;
const segments = [...timeline.audioSegments].sort((a, b) => a.t0 - b.t0);
const args = ["-y", "-hide_banner", "-loglevel", "warning"];
for (const segment of segments) args.push("-i", segment.file);
const filters = [];
const labels = [];
segments.forEach((segment, i) => {
  const delay = Math.round(segment.t0 * 1000);
  filters.push(`[${i}:a]aresample=48000,aformat=sample_rates=48000:channel_layouts=mono,adelay=${delay},volume=1.0[v${i}]`);
  labels.push(`[v${i}]`);
});
filters.push(`${labels.join("")}${mixFilter},apad=pad_len=192000,atrim=0:${timeline.outputDuration.toFixed(6)},asetpts=PTS-STARTPTS[mix]`);
args.push("-filter_complex", filters.join(";"), "-map", "[mix]", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s24le", "work/audio/mix-pre.wav");
execFileSync(FF, args, { stdio: "inherit" });

function loudness(file) {
  const run = spawnSync(FF, ["-hide_banner", "-i", file, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
  const text = `${run.stdout || ""}${run.stderr || ""}`;
  const match = text.match(/\{\s*"input_i"[\s\S]*?\}/);
  if (!match) throw new Error(`Could not measure loudness for ${file}`);
  return { text, data: JSON.parse(match[0]) };
}
const pre = loudness("work/audio/mix-pre.wav");
fs.writeFileSync("work/audio/mix-pre-loudnorm.log", pre.text);
fs.writeFileSync("work/audio/mix-pre-loudness.json", JSON.stringify(pre.data, null, 2));
// Calibrated pre-limiter gain; the 0.707 ceiling protects AAC true peak.
const measuredGain = Number((-14.7 - Number(pre.data.input_i)).toFixed(3));
const gain = process.env.MASTER_PRE_GAIN_DB !== undefined
  ? Number(process.env.MASTER_PRE_GAIN_DB)
  : measuredGain;
if (!Number.isFinite(gain)) throw new Error(`Invalid MASTER_PRE_GAIN_DB: ${process.env.MASTER_PRE_GAIN_DB}`);
execFileSync(FF, [
  "-y", "-hide_banner", "-loglevel", "warning", "-i", "work/audio/mix-pre.wav",
  "-af", `volume=${gain}dB,alimiter=limit=0.707:level=false:attack=5:release=60`,
  "-ac", "2", "-ar", "48000", "-c:a", "pcm_s24le", "work/audio/audio-master.wav",
], { stdio: "inherit" });
const limited = loudness("work/audio/audio-master.wav");
// A correlated stereo voice mix makes the limiter behave differently from two
// uncorrelated channels. Apply a measured final trim so the delivered master
// stays at the established -16.02 LUFS target without changing the voice timing.
const finalTrimDb = Number((-16.02 - Number(limited.data.input_i)).toFixed(3));
if (Math.abs(finalTrimDb) >= 0.01) {
  execFileSync(FF, [
    "-y", "-hide_banner", "-loglevel", "warning", "-i", "work/audio/audio-master.wav",
    "-af", `volume=${finalTrimDb}dB`,
    "-ac", "2", "-ar", "48000", "-c:a", "pcm_s24le", "work/audio/audio-master-trimmed.wav",
  ], { stdio: "inherit" });
  fs.renameSync("work/audio/audio-master-trimmed.wav", "work/audio/audio-master.wav");
}
const master = loudness("work/audio/audio-master.wav");
fs.writeFileSync("work/audio/audio-master-loudnorm.log", master.text);
fs.writeFileSync("work/audio/audio-master-loudness.json", JSON.stringify({
  ...master.data,
  preGainDb: gain,
  preTrimLoudness: limited.data,
  finalTrimDb,
}, null, 2));
console.log({ pre: pre.data, preGainDb: gain, finalTrimDb, master: master.data });
