import { createRequire } from "module";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const fs = require("fs");

let mod;
async function main() {
  mod = await import("./frame.bundle.mjs");
  const [t] = process.argv.slice(2);
  const out = await renderFrame(parseFloat(t));
  fs.writeFileSync("/tmp/f0.png", out.png);
  fs.writeFileSync("/tmp/f0.svg", out.svg);
  console.log("frame ok", out.png.length, out.meta);
}
export async function renderFrame(t) {
  const raw = mod.frameSVG(t);
  const i = raw.indexOf("<<<GAS:");
  const svg = raw.slice(0, i);
  const meta = raw.slice(i + 7, -3);
  const png = await sharp(Buffer.from(svg), { density: 96 }).png({ compressionLevel: 3 }).toBuffer();
  return { png, meta, svg };
}
if (process.argv[1] && process.argv[1].endsWith("render.mjs")) main();
