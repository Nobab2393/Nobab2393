import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";

const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const fps = timeline.fps;
const half = Math.floor(timeline.frameCount / 2);
const pressStart = Math.round(timeline.scenes[3].start * fps);
const pressEnd = Math.round(timeline.scenes[3].end * fps);
const pressFrames = pressEnd - pressStart;
const tailStartInPart2 = pressEnd - half;
const tailFrames = timeline.frameCount - pressEnd;
const inputs = [
  "work/chagol-kando-part1.mp4",
  "work/chagol-kando-press.mp4",
  "work/chagol-kando-part2.mp4",
];
for (const input of inputs) if (!fs.existsSync(input)) throw new Error(`Missing render segment: ${input}`);
if (half !== 2166 || pressStart !== 1791 || pressFrames !== 725 || tailFrames !== 1816) {
  throw new Error(`Unexpected timeline partition: half=${half}, press=${pressStart}+${pressFrames}, tail=${tailFrames}`);
}
const filter = [
  `[0:v]trim=start_frame=0:end_frame=${pressStart},setpts=PTS-STARTPTS[a]`,
  `[1:v]setpts=PTS-STARTPTS[b]`,
  `[2:v]trim=start_frame=${tailStartInPart2}:end_frame=${half},setpts=PTS-STARTPTS[c]`,
  `[a][b][c]concat=n=3:v=1:a=0,format=yuv420p[v]`,
].join(";");
execFileSync(FF, [
  "-y", "-hide_banner", "-loglevel", "warning",
  "-i", inputs[0], "-i", inputs[1], "-i", inputs[2],
  "-filter_complex", filter,
  "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
  "-frames:v", String(timeline.frameCount), "-movflags", "+faststart",
  "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
  "work/chagol-kando-silent.mp4",
], { stdio: "inherit" });
console.log({ half, pressStart, pressFrames, tailStartInPart2, tailFrames, total: pressStart + pressFrames + tailFrames });