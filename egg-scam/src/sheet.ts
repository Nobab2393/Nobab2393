import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { renderSheet, SHEET_W, SHEET_H } from "../lib/ep/sheet";
import { BUYER, SK1, SK2 } from "../lib/ep/motion";
import fs from "node:fs";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
GlobalFonts.registerFromPath(FONT_FILE, "Noto Sans Bengali");

const chars = [BUYER, SK1, SK2];
const canvas = createCanvas(SHEET_W, SHEET_H * chars.length);
const c = canvas.getContext("2d");
chars.forEach((d, i) => {
  c.save();
  c.translate(0, i * SHEET_H);
  renderSheet(c as never, d, 1.2);
  c.restore();
});
fs.writeFileSync("/tmp/cast-sheet.png", await canvas.encode("png"));
console.log("sheet", SHEET_W, SHEET_H * chars.length, chars.map((d) => d.id));
