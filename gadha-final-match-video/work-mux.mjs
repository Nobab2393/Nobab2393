import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";

const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const video = "work/gadha-final-match-silent.mp4";
const audio = "work/audio/audio-master.wav";
const out = "gadha-final-match-50.6s-60fps-1080x1920.mp4";
if (!fs.existsSync(video) || !fs.existsSync(audio)) throw new Error("Missing silent video or mastered audio");
execFileSync(FF, [
  "-y", "-hide_banner", "-loglevel", "warning",
  "-i", video, "-i", audio,
  "-map", "0:v:0", "-map", "1:a:0",
  "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
  "-t", timeline.outputDuration.toFixed(9),
  "-movflags", "+faststart",
  "-metadata", "title=গাধাদের ফাইনাল ম্যাচ! ⚽🫏",
  "-metadata", "comment=Source-timed extraction; 3036 frames at 60 fps; burned Bangla subtitles.",
  out,
], { stdio: "inherit" });
console.log({ out, duration: timeline.outputDuration, bytes: fs.statSync(out).size });
