import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { drawCharacterSheet } from "../lib/ep/sheet";
import fs from "node:fs";

const FONT_FILE = "/home/user/Nobab2393/stickman-studio/fonts/NotoSansBengali-VF.ttf";
GlobalFonts.registerFromPath(FONT_FILE, "Noto Sans Bengali");

const W = 2000, H = 1240;
const canvas = createCanvas(W, H);
drawCharacterSheet(canvas.getContext("2d") as never, W, H);
fs.writeFileSync("/tmp/cast-sheet.png", await canvas.encode("png"));
console.log("sheet ok");
