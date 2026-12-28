import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
import { renderSheet, SHEET_W, SHEET_H } from "../lib/ep/sheet";
import { CAST, NAMES } from "../lib/ep/cast";

GlobalFonts.registerFromPath("/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf", "Noto Sans Bengali");

const cv = createCanvas(SHEET_W, SHEET_H);
const ctx = cv.getContext("2d");
for (const id of ["raju", "mamu", "g1", "g2", "g3", "barber"]) {
  const label = NAMES[id] ?? { bn: id, en: id, role: "" };
  renderSheet(ctx, id, 1.2, label);
  fs.writeFileSync(new URL(`../assets/sheet-${id}.png`, import.meta.url).pathname, await cv.encode("png"));
  console.log("sheet", id, label.en);
}
