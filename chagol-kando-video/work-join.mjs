import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";

const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const inputs = [
  "work/chagol-60-a.mp4",
  "work/chagol-60-b.mp4",
];
for (const input of inputs) {
  if (!fs.existsSync(input)) throw new Error(`Missing render segment: ${input}`);
}
const list = "work/chagol-60-concat.txt";
fs.writeFileSync(list, inputs.map((input) => "file '" + input.split("/").pop() + "'").join("\n") + "\n");
execFileSync(FF, [
  "-y", "-hide_banner", "-loglevel", "warning",
  "-f", "concat", "-safe", "0", "-i", list,
  "-map", "0:v:0", "-an", "-c:v", "copy", "-movflags", "+faststart",
  "work/chagol-kando-60fps-silent.mp4",
], { stdio: "inherit" });
console.log({
  out: "work/chagol-kando-60fps-silent.mp4",
  expectedFrames: timeline.frameCount,
  expectedDuration: timeline.outputDuration,
});
