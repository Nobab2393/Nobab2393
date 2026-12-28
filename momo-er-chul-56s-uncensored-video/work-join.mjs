import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";
const parts = [
  { file: "work/momo-part1-1680.mp4", frames: 1680 },
  { file: "work/momo-part2-1680.mp4", frames: 1680 },
];
function decodedFrames(file) {
  const r = spawnSync(FF, ["-hide_banner", "-i", file, "-map", "0:v:0", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`Cannot decode ${file}: ${r.stderr}`);
  const text = `${r.stdout}${r.stderr}`;
  const matches = [...text.matchAll(/frame=\s*(\d+)/g)];
  return matches.length ? Number(matches[matches.length - 1][1]) : 0;
}
for (const part of parts) {
  if (!fs.existsSync(part.file)) throw new Error(`Missing ${part.file}`);
  const actual = decodedFrames(part.file);
  if (actual !== part.frames) throw new Error(`${part.file}: ${actual} frames != ${part.frames}`);
}
fs.writeFileSync("work/concat.txt", parts.map((p) => `file '${p.file.split("/").pop()}'`).join("\n") + "\n");
execFileSync(FF, [
  "-y", "-hide_banner", "-loglevel", "warning",
  "-f", "concat", "-safe", "0", "-i", "work/concat.txt",
  "-c", "copy", "-movflags", "+faststart", "work/momo-er-chul-56s-4k-silent.mp4",
], { stdio: "inherit" });
const total = decodedFrames("work/momo-er-chul-56s-4k-silent.mp4");
if (total !== 3360) throw new Error(`Joined master has ${total} frames != 3360`);
fs.writeFileSync("work/render-result.json", JSON.stringify({ out: "work/momo-er-chul-56s-4k-silent.mp4", parts, frameCount: total, duration: total / 60, sourceFrames: 3360, sourceDuration: 56, width: 2160, height: 3840, errors: [] }, null, 2));
console.log({ joined: "work/momo-er-chul-56s-4k-silent.mp4", frames: total, duration: total / 60, bytes: fs.statSync("work/momo-er-chul-56s-4k-silent.mp4").size });