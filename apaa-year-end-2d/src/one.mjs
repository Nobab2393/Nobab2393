import { renderFrameAt, writePNG, DUR } from "./film.bundle.mjs";
for (const t of process.argv.slice(2).map(Number)) {
  const t0 = Date.now();
  renderFrameAt(t);
  writePNG(`/tmp/two-${t}.png`);
  console.log("ok", t, (Date.now() - t0) + "ms");
}
console.log("dur", DUR);
