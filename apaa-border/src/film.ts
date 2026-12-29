import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
import { renderVideo, DURATION } from "../lib/ep/engine";
import { W, H } from "../lib/ep/world";
import { LINE_LIST, TL } from "../lib/ep/timeline";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const a of ["Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Vrinda", "sans-serif", "system-ui"])
  GlobalFonts.registerFromPath(FONT_FILE, a);

export const FPS = 60;
export const DUR = DURATION;
export const canvas = createCanvas(W, H);
export { W, H };

export function renderFrame(T: number): Buffer {
  const c = canvas.getContext("2d");
  renderVideo(c as never, T);
  return Buffer.from(c.getImageData(0, 0, W, H).data.buffer);
}

if (process.argv[1] && process.argv[1].endsWith("film.bundle.mjs")) {
  const meta = {
    dur: DURATION, fps: FPS, w: W, h: H, cuts: TL,
    lines: LINE_LIST.map((l: any) => ({ id: l.id, spk: l.spk, t0: l.start, t1: l.end,
      text: l.plain ?? l.text ?? "", sub: l.text ?? "", lip: l.lip ?? null })),
  };
  fs.writeFileSync(new URL("../assets/meta.json", import.meta.url).pathname, JSON.stringify(meta, null, 1));
  console.log("meta", DURATION.toFixed(2) + "s", LINE_LIST.length, "lines");
}
