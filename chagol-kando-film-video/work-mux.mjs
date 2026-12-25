import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";
const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const out = "chagol-kando-15-lakh-goat-affair-full-main-60fps-1080x1920.mp4";
execFileSync(FF, [
  "-y", "-hide_banner", "-loglevel", "warning",
  "-i", "work/chagol-kando-full-main-60fps-silent.mp4",
  "-i", "work/audio/audio-master.wav",
  "-map", "0:v:0", "-map", "1:a:0",
  "-c:v", "copy", "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2",
  "-t", timeline.outputDuration.toFixed(9),
  "-movflags", "+faststart",
  "-metadata", "title=The 15 Lakh Goat Affair | ১৫ লাখ টাকার ছাগল কাণ্ড",
  "-metadata", "comment=Full 21-shot MAIN film. Locked 125.034-second source timeline, native 60 fps, Bangla VO/dialogue, source SFX/ambience/music, burned Bangla captions.",
  out,
], { stdio: "inherit" });
const probe = spawnSync(FF, ["-hide_banner", "-i", out], { encoding: "utf8" });
const info = `${probe.stdout || ""}${probe.stderr || ""}`;
fs.writeFileSync("work/final-container.log", info);
const loud = spawnSync(FF, ["-hide_banner", "-i", out, "-map", "0:a:0", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
const text = `${loud.stdout || ""}${loud.stderr || ""}`;
fs.writeFileSync("work/final-loudness.log", text);
const match = text.match(/\{\s*"input_i"[\s\S]*?\}/);
const final = match ? JSON.parse(match[0]) : null;
fs.writeFileSync("work/final-loudness.json", JSON.stringify(final, null, 2));
console.log({ out, bytes: fs.statSync(out).size, expectedDuration: timeline.outputDuration, loudness: final });