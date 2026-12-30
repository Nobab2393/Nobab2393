import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { renderFrame as drawFrame } from "../lib/ep/render";
import { DURATION, FPS, LINES, buyerX } from "../lib/ep/story";
import { EV, SLAMS } from "../lib/ep/world";
import { WALK, STRUT } from "../lib/ep/motion";
import fs from "node:fs";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const alias of ["Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Kalpurush", "system-ui"])
  GlobalFonts.registerFromPath(FONT_FILE, alias);

export const W = 1080, H = 1920, DUR = DURATION, FPSV = FPS;
export const canvas = createCanvas(W, H);

export function renderFrame(T: number): Buffer {
  const c = canvas.getContext("2d");
  drawFrame(c as never, T);
  return Buffer.from(c.getImageData(0, 0, W, H).data.buffer);
}

if (process.argv[1] && process.argv[1].endsWith("film.bundle.mjs")) {
  const xs: number[] = [];
  for (let i = 0; i <= Math.round(DURATION / 0.005); i++) xs.push(buyerX(i * 0.005));
  const meta = {
    dur: DURATION, fps: FPS, w: W, h: H, ev: EV, slams: SLAMS,
    walk: WALK, strut: STRUT,
    lines: LINES.map((l) => ({ id: l.id, who: l.who, t0: l.t0, t1: l.t1, text: l.text,
      vol: l.vol, thought: !!l.thought })),
    buyerX: xs,
  };
  fs.writeFileSync(new URL("../assets/meta.json", import.meta.url).pathname, JSON.stringify(meta));
  console.log("meta", DURATION + "s", LINES.length, "lines, EV", JSON.stringify(EV));
}
