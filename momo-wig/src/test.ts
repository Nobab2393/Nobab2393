import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
import { renderTest, TEST_DURATION } from "../lib/ep/story";
import { W, H } from "../lib/ep/bgStreet";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const alias of ["Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Vrinda", "sans-serif"])
  GlobalFonts.registerFromPath(FONT_FILE, alias);

export const FPS = 60;
export const DUR = TEST_DURATION;
export const canvas = createCanvas(W, H);
export { W, H };
export function renderFrame(T: number): Buffer {
  const c = canvas.getContext("2d");
  renderTest(c as never, T);
  return Buffer.from(c.getImageData(0, 0, W, H).data.buffer);
}
if (process.argv[1] && process.argv[1].endsWith("test.bundle.mjs")) {
  fs.writeFileSync(new URL("../assets/test-meta.json", import.meta.url).pathname,
    JSON.stringify({ dur: TEST_DURATION, fps: FPS, w: W, h: H }));
  console.log("test reel meta", TEST_DURATION + "s");
}
