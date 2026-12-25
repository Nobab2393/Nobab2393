import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";

const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const source = "work/audio/source-sfx-ambience-music.wav";
if (!fs.existsSync(source)) throw new Error("Missing source SFX/ambience/music render. Run: npm run audio:sfx");
const segments = [...timeline.audioSegments].sort((a, b) => a.t0 - b.t0);
const targetSamples = Math.round(timeline.outputDuration * 48000);
const args = ["-y", "-hide_banner", "-loglevel", "warning"];
for (const segment of segments) args.push("-i", segment.file);
args.push("-i", source);
const filters = [];
const labels = [];
segments.forEach((segment, i) => {
  filters.push(`[${i}:a]aresample=48000,aformat=sample_rates=48000:channel_layouts=mono,adelay=${Math.round(segment.t0 * 1000)}[v${i}]`);
  labels.push(`[v${i}]`);
});
filters.push(`${labels.join("")}amix=inputs=${segments.length}:duration=longest:normalize=0,atrim=end_sample=${targetSamples},apad=whole_len=${targetSamples},asplit=2[voice][sc]`);
filters.push(`[${segments.length}:a]aresample=48000,aformat=sample_rates=48000:channel_layouts=mono,atrim=end_sample=${targetSamples},apad=whole_len=${targetSamples},asetpts=PTS-STARTPTS[src]`);
filters.push(`[src][sc]sidechaincompress=threshold=0.018:ratio=3:attack=15:release=280:makeup=1[ducked]`);
filters.push(`[voice][ducked]amix=inputs=2:duration=longest:normalize=0,atrim=end_sample=${targetSamples},apad=whole_len=${targetSamples},pan=stereo|c0=c0|c1=c0,asetpts=PTS-STARTPTS[mix]`);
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
const measuredGain = Number((-15.0 - Number(pre.data.input_i)).toFixed(3));
const gain = process.env.MASTER_PRE_GAIN_DB !== undefined ? Number(process.env.MASTER_PRE_GAIN_DB) : measuredGain;
if (!Number.isFinite(gain)) throw new Error("Invalid master gain");
execFileSync(FF, [
  "-y", "-hide_banner", "-loglevel", "warning", "-i", "work/audio/mix-pre.wav",
  "-af", `volume=${gain}dB,alimiter=limit=0.79:level=false:attack=5:release=60`,
  "-ac", "2", "-ar", "48000", "-c:a", "pcm_s24le", "work/audio/audio-master.wav",
], { stdio: "inherit" });
const limited = loudness("work/audio/audio-master.wav");
const finalTrimDb = Number((-16.02 - Number(limited.data.input_i)).toFixed(3));
if (Math.abs(finalTrimDb) >= 0.01) {
  execFileSync(FF, ["-y", "-hide_banner", "-loglevel", "warning", "-i", "work/audio/audio-master.wav", "-af", `volume=${finalTrimDb}dB`, "-ac", "2", "-ar", "48000", "-c:a", "pcm_s24le", "work/audio/audio-master-trimmed.wav"], { stdio: "inherit" });
  fs.renameSync("work/audio/audio-master-trimmed.wav", "work/audio/audio-master.wav");
}
const master = loudness("work/audio/audio-master.wav");
fs.writeFileSync("work/audio/audio-master-loudnorm.log", master.text);
fs.writeFileSync("work/audio/audio-master-loudness.json", JSON.stringify({ ...master.data, preGainDb: gain, preTrimLoudness: limited.data, finalTrimDb }, null, 2));
console.log({ pre: pre.data, preGainDb: gain, finalTrimDb, master: master.data });