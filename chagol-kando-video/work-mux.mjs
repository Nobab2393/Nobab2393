import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { FF } from "./scripts/ffmpeg-path.mjs";
const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const out = "chagol-kando-15-lakh-goat-affair-60fps-1080x1920.mp4";
execFileSync(FF, [
  "-y", "-hide_banner", "-loglevel", "warning",
  "-i", "work/chagol-kando-60fps-silent.mp4",
  "-i", "work/audio/audio-master.wav",
  "-map", "0:v:0", "-map", "1:a:0",
  "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2",
  "-movflags", "+faststart", "-metadata", "title=The 15 Lakh Goat Affair | ১৫ লাখ টাকার ছাগল কাণ্ড",
  "-metadata", "comment=Full seven-scene MAIN film. Clearer natural-speed Bangla VO, native 60 fps deterministic canvas extraction, burned Bangla captions.",
  "-shortest", out,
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