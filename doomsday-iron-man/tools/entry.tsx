import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import StageFrame from "../src/components/StageFrame";
import { ONDHOKARER_IRON_MAN } from "../src/lib/projects";
import { DURATION as TL_DURATION } from "../src/lib/timeline";

export const W = 1080, H = 1920;

export function frameSVG(t: number): string {
  const svg = renderToStaticMarkup(<StageFrame project={ONDHOKARER_IRON_MAN} t={t} />);
  return svg
    .replace(/class="[^"]*"/g, "")
    .replace(/<svg /, '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" ');
}

/** raw RGB24 বাফার (1080×1920×3) — PNG-এর চেয়ে দ্রুত */
export async function frameRGB(t: number): Promise<Buffer> {
  return sharp(Buffer.from(frameSVG(t)), { density: 96 })
    .resize(W, H, { fit: "fill" })
    .flatten({ background: "#05060a" })
    .raw()
    .toBuffer();
}

export async function framePNG(t: number): Promise<Buffer> {
  return sharp(Buffer.from(frameSVG(t)), { density: 96 })
    .resize(W, H, { fit: "fill" })
    .png({ compressionLevel: 3 })
    .toBuffer();
}

export const DURATION = TL_DURATION;
