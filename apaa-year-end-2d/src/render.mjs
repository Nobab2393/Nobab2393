import { renderFrameAt, frameRGBA, DUR, FPS, W, H } from "./film.bundle.mjs";
const total = Math.round(DUR * FPS);
const t0 = Date.now();
let buf = [];
for (let i = 0; i < total; i++) {
  renderFrameAt(i / FPS);
  buf.push(frameRGBA());
  if (buf.length >= 8 || i === total - 1) {
    const blob = Buffer.concat(buf);
    buf = [];
    if (!process.stdout.write(blob)) await new Promise((r) => process.stdout.once("drain", r));
  }
  if (i % 120 === 0) {
    const el = (Date.now() - t0) / 1000;
    process.stderr.write(`frame ${i}/${total}  ${(i / el).toFixed(2)} fps  eta ${((total - i) / (i / el) / 60).toFixed(1)} min\n`);
  }
}
process.stderr.write(`done ${total} frames in ${((Date.now() - t0) / 60000).toFixed(1)} min\n`);
