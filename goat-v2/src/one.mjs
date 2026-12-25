import fs from "node:fs";
import { renderFrame, canvas } from "./film.bundle.mjs";
const t = parseFloat(process.argv[2] ?? "1");
renderFrame(t);
fs.writeFileSync(`/tmp/v2-${t}.png`, await canvas.encode("png"));
console.log("frame", t, "ok");
