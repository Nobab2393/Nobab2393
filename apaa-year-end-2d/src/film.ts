// headless host for the 2D canvas engine: no browser, Skia via @napi-rs/canvas
import fs from "node:fs";
import { createCanvas, GlobalFonts, Path2D } from "@napi-rs/canvas";
import { Story } from "./ep/story";
import { T } from "./ep/plan";

const g = globalThis as unknown as Record<string, unknown>;
g.Path2D = Path2D;

const FONT = "../stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const fam of ["Hind Siliguri", "Noto Sans Bengali", "Nirmala UI", "sans-serif"])
  try { GlobalFonts.registerFromPath(FONT, fam); } catch { /* */ }

export const W = 1080;
export const H = 1920;
export const FPS = 60;
export const DUR = T.END;

const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");
const story = new Story();

export function renderFrameAt(t: number): void {
  story.render(ctx as unknown as CanvasRenderingContext2D, t, 1);
}

export function frameRGBA(): Buffer {
  const d = ctx.getImageData(0, 0, W, H).data;
  return Buffer.from(d.buffer, d.byteOffset, d.byteLength);
}

export function framePNG(): Buffer {
  return canvas.toBuffer("image/png");
}

export function writePNG(p: string): void {
  fs.writeFileSync(p, framePNG());
}
