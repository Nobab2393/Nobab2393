// stdin: one time per line -> stdout: [u32be length][RGBA 1080x1920]  (movement test reel)
import { renderFrame, W, H, DUR } from "./test.bundle.mjs";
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
    let px;
    try { px = renderFrame(parseFloat(line)); } catch (e) { console.error("FRAME ERROR", line, e); px = null; }
    if (!px) { out.write(Buffer.from([0, 0, 0, 0])); continue; }
    const head = Buffer.alloc(4); head.writeUInt32BE(px.length, 0);
    out.write(head); out.write(px);
  }
});
process.stdin.on("end", () => process.exit(0));
console.error("test worker ready", W, H, "total", DUR);
