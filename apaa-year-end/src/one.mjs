import fs from "node:fs";
import { renderFrameAt, framePNG, DUR } from "./film.bundle.mjs";
for (const t of process.argv.slice(2).map(Number)) {
  renderFrameAt(t);
  fs.writeFileSync(`/tmp/ye-${t}.png`, await framePNG());
  console.log("ok", t);
}
console.log("dur", DUR);
