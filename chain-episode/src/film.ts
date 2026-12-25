import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { renderFrame as drawStory, DUR } from "../lib/ep/story";
import * as Wd from "../lib/ep/world";
import { buildAudio } from "../lib/ep/story";
import fs from "node:fs";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const alias of ["Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Vrinda", "system-ui"])
  GlobalFonts.registerFromPath(FONT_FILE, alias);

export const { W, H } = Wd;
export { DUR };
export const canvas = createCanvas(W, H);

export function renderFrame(T: number): Buffer {
  const c = canvas.getContext("2d");
  drawStory(c as never, T);
  return Buffer.from(c.getImageData(0, 0, W, H).data.buffer);
}

if (process.argv[1] && process.argv[1].endsWith("film.bundle.mjs")) {
  const ev = buildAudio();
  const kinds: Record<string, number> = {};
  for (const e of ev) kinds[e.k] = (kinds[e.k] ?? 0) + 1;
  fs.writeFileSync(new URL("../assets/events.json", import.meta.url).pathname, JSON.stringify(ev));
  console.log("events", ev.length, kinds);
}
