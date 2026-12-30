// stdin: one video time per line -> stdout: [u32be length][RGBA 1080x1920]
import { renderFrameAt, frameRGBA, W, H, DUR } from "./film.bundle.mjs";
const out = process.stdout;
let buf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (!line) continue;
    const t = parseFloat(line);
    let px;
    try { renderFrameAt(t); px = frameRGBA(); } catch (e) { console.error("FRAME ERROR", t, e); px = null; }
    if (!px) { out.write(Buffer.alloc(4)); continue; }
    const head = Buffer.alloc(4);
    head.writeUInt32BE(px.length, 0);
    out.write(head); out.write(px);
  }
});
process.stdin.on("end", () => process.exit(0));
console.error("worker ready", W, H, "total", DUR);
