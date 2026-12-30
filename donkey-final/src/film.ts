import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { renderFrame as drawFrame, WIDTH, HEIGHT } from "../lib/ep/render";
import { DURATION, FPS, S, E, ORDER, L, SPEECH_END } from "../lib/ep/voice";
import { TIMES } from "../lib/ep/choreo";
import { LAUGH, GASPS, APPLAUSE } from "../lib/ep/world";
import fs from "node:fs";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const alias of ["Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Kalpurush", "system-ui"])
  GlobalFonts.registerFromPath(FONT_FILE, alias);

export const W = WIDTH, H = HEIGHT, DUR = DURATION;
export const canvas = createCanvas(W, H);

export function renderFrame(T: number): Buffer {
  const c = canvas.getContext("2d");
  drawFrame(c as never, T, W, H);
  return Buffer.from(c.getImageData(0, 0, W, H).data.buffer);
}

if (process.argv[1] && process.argv[1].endsWith("film.bundle.mjs")) {
  const meta = {
    dur: DURATION, fps: FPS, w: W, h: H, speechEnd: SPEECH_END,
    order: ORDER, S, E,
    lines: ORDER.map(([id]) => ({ id, role: L[id].role, sub: L[id].sub, dur: L[id].dur,
      words: L[id].words.length })),
    laugh: LAUGH, gasps: GASPS, applause: APPLAUSE, times: TIMES,
  };
  fs.writeFileSync(new URL("../assets/meta.json", import.meta.url).pathname, JSON.stringify(meta, null, 1));
  console.log("meta: duration", DURATION.toFixed(2), "s", ORDER.length, "lines, speech ends", SPEECH_END.toFixed(2));
}
