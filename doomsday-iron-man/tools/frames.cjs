const b = require("./_bundle.cjs");
const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const fps = parseFloat(get("--fps", "60"));
const dur = parseFloat(get("--dur", "90"));
const from = parseFloat(get("--from", "0"));
const to = parseFloat(get("--to", String(dur)));
const startF = Math.round(from * fps);
const endF = Math.round(to * fps);

function w(buf) {
  return new Promise((res) => {
    if (process.stdout.write(buf)) res();
    else process.stdout.once("drain", res);
  });
}

(async () => {
  for (let f = startF; f < endF; f++) {
    const rgb = await b.frameRGB(f / fps);
    const head = Buffer.alloc(4);
    head.writeUInt32BE(rgb.length, 0);
    await w(head);
    await w(rgb);
  }
})().catch((e) => { console.error(e); process.exit(1); });
