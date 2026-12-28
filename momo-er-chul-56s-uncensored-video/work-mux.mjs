import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";
const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const video = "work/momo-er-chul-56s-4k-silent.mp4";
const audio = "work/audio/audio-master.wav";
const out = "momo-er-chul-56s-uncensored-60fps-2160x3840.mp4";
if (!fs.existsSync(video) || !fs.existsSync(audio)) throw new Error("Missing silent video or mastered audio");
execFileSync(FF, [
  "-y", "-hide_banner", "-loglevel", "warning",
  "-i", video, "-i", audio,
  "-map", "0:v:0", "-map", "1:a:0",
  "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
  "-t", timeline.outputDuration.toFixed(9),
  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
  "-movflags", "+faststart",
  "-metadata", "title=মোমোর চুল — ৫৬ সেকেন্ডের আনসেন্সরড কাট",
  "-metadata", "comment=Separate uncensored 56.0-second / 3360-frame cut; final two source cues retimed to include the user-added closing line; 60 fps; burned Bangla subtitles.",
  out,
], { stdio: "inherit" });
console.log({ out, duration: timeline.outputDuration, bytes: fs.statSync(out).size });