import fs from "node:fs";
import { renderFrame, canvas } from "./film.bundle.mjs";
for (const t of process.argv.slice(2).map(Number)) {
  renderFrame(t);
  fs.writeFileSync(`/tmp/bp-${t}.png`, await canvas.encode("png"));
  console.log("ok", t);
}
