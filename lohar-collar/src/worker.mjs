// ফ্রেম সার্ভার: stdin-এ t, stdout-এ [4-byte len][RGB24 1080x1920]
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const mod = await import("./frame.bundle.mjs");
const W = 1080, H = 1920;
const readline = require("readline");
const rl = readline.createInterface({ input: process.stdin });
const q = [];
let busy = false;
rl.on("line", (line) => { q.push(parseFloat(line)); if (!busy) pump(); });
rl.on("close", () => { if (!busy) process.exit(0); });

async function pump() {
  busy = true;
  while (q.length) {
    const t = q.shift();
    let buf;
    try {
      const raw = mod.frameSVG(t);
      const i = raw.indexOf("<<<GAS:");
      const svg = raw.slice(0, i);
      const meta = raw.slice(i + 7, -3);
      buf = await sharp(Buffer.from(svg), { density: 96 })
        .resize(W, H, { fit: "fill" })
        .flatten({ background: "#000000" })
        .removeAlpha()
        .raw()
        .toBuffer();
      const head = Buffer.alloc(8);
      head.writeUInt32BE(buf.length, 0);
      head.writeUInt32BE(meta.startsWith("1") ? 1 : 0, 4); // gas flag
      process.stdout.write(head);
      process.stdout.write(buf);
    } catch (e) {
      process.stderr.write("ERR " + t + " " + e.message + "\n");
      const head = Buffer.alloc(8);
      head.writeUInt32BE(0, 0);
      process.stdout.write(head);
    }
  }
  busy = false;
  if (process.stdin.destroyed) process.exit(0);
}
