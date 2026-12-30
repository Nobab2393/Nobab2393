// ফ্রেম সার্ভার: stdin-এ t, stdout-এ [4-byte len][RGBA 1080x1920]
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const readline = require("readline");

const FONT = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
for (const name of ["Noto Sans Bengali", "Hind Siliguri", "Kalpurush", "Nirmala UI", "Vrinda"]) {
  try { GlobalFonts.registerFromPath(FONT, name); } catch (e) { /* ignore */ }
}

const mod = await import("./engine.bundle.mjs");
const W = 1080, H = 1920;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext("2d");
const scratch = createCanvas(W, H);

const rl = readline.createInterface({ input: process.stdin });
const q = [];
let busy = false;
rl.on("line", (l) => { q.push(parseFloat(l)); if (!busy) pump(); });
rl.on("close", () => { if (!busy) process.exit(0); });

async function pump() {
  busy = true;
  while (q.length) {
    const t = q.shift();
    try {
      mod.renderFrame(ctx, t, scratch);
      const img = ctx.getImageData(0, 0, W, H);
      const buf = Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength);
      const head = Buffer.alloc(4);
      head.writeUInt32BE(buf.length, 0);
      process.stdout.write(head);
      process.stdout.write(buf);
    } catch (e) {
      process.stderr.write("ERR " + t + " " + (e && e.stack || e) + "\n");
      const head = Buffer.alloc(4);
      head.writeUInt32BE(0, 0);
      process.stdout.write(head);
    }
  }
  busy = false;
  if (process.stdin.destroyed) process.exit(0);
}
