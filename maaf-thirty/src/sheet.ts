import { Ctx, TAU, setGrade, OL, col } from "./util";
import { neutralPose, drawCharacter, Pose, COL } from "./character";
import { Face, NEUTRAL, drawHead, SKIN, SKIN_SH, HAIR, HAIR_HI } from "./face";
import { rest } from "./moves";

export const SHEET_W = 1700, SHEET_H = 1100;
const LIGHT: [number, number] = [-0.62, -0.78];

const FACES: [string, Partial<Face>][] = [
  ["NEUTRAL", { open: 0.95, smileL: 0.12, smileR: 0.05 }],
  ["JOY", { open: 0.7, eyeSmile: 0.7, browL: 0.6, browR: 0.5, smileL: 1, smileR: 1, mo: 0.35, teeth: 1, mw: 1.2, blush: 0.4, cheek: 1 }],
  ["SAD", { open: 0.7, slantL: -0.8, slantR: -0.8, browL: 0.25, smileL: -0.55, smileR: -0.6, wet: 0.8, worry: 0.6, mw: 0.8, gy: 0.6 }],
  ["CRYING", { open: 0.55, slantL: -1, slantR: -1, smileL: -0.75, smileR: -0.8, wet: 1, tears: 1, trem: 1, mo: 0.35, mw: 0.8, nose: 0.3, blush: 0.3 }],
  ["ANGER", { open: 0.6, slantL: 1, slantR: 1, browL: -0.3, browR: -0.3, smileL: -0.4, smileR: -0.4, mo: 0.3, teeth: 1, mw: 1.15, redden: 0.9, vein: 1, nose: 0.6 }],
  ["SHOCK", { open: 1.3, pupil: 0.55, browL: 1, browR: 1, slantL: -0.3, slantR: -0.3, mo: 0.8, mw: 0.62, pale: 0.4 }],
  ["DISGUST", { open: 0.5, slantL: 0.5, slantR: 0.2, browL: -0.2, smileL: -0.5, smileR: -0.2, nose: 1, mo: 0.15, mw: 1.05, teeth: 0.6, gx: -0.5 }],
  ["SMIRK + SHADES", { open: 0.62, slantR: 0.55, browL: 0.55, browR: -0.15, smileL: 0.85, smileR: 0.15, cheek: 0.6, glasses: 1, mw: 1.05 }],
];

function label(c: Ctx, s: string, x: number, y: number, size = 26, color = "#FFD23F") {
  c.font = `800 ${size}px 'Noto Sans Bengali', Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
  c.fillStyle = color; c.fillText(s, x, y);
}

export function drawSheet(c: Ctx, t: number) {
  setGrade({ mul: [1, 1, 1], fog: [0, 0, 0], fogAmt: 0 });
  c.fillStyle = "#1B2250"; c.fillRect(0, 0, SHEET_W, SHEET_H);
  c.fillStyle = "#232C66"; for (let x = 0; x < SHEET_W; x += 70) c.fillRect(x, 0, 28, SHEET_H);
  c.fillStyle = "#12163A"; c.fillRect(0, 0, SHEET_W, 78);
  label(c, "CHARACTER SHEET  —  “RAFI”  ·  2D CEL-SHADED  ·  LOCKED DESIGN", SHEET_W / 2, 40, 34, "#fff");

  const blink = (t % 3.1) < 0.14 ? 1 : 0;
  const views: [string, number, (p: Pose, f: Face) => void][] = [
    ["FRONT", 360, () => { }],
    ["3/4 SIDE", 860, (p, f) => { p.yaw = 0.85; p.headTurn = 0.85; p.footA = { x: 50, y: 0, ang: -0.1 }; p.footB = { x: -40, y: 0, ang: 0.1 }; f.gx = 0.5; }],
    ["BACK", 1340, (p) => { p.back = true; }],
  ];
  for (const [name, x, mod] of views) {
    const p = neutralPose(); rest(p, t); p.x = 0; p.y = 0;
    const f: Face = { ...NEUTRAL, open: 0.95, smileL: 0.12, smileR: 0.05, blink };
    mod(p, f);
    c.save(); c.translate(x, 740); c.scale(0.69, 0.69);
    drawCharacter(c, p, f, { light: LIGHT, t, lamp: [-900, 700] });
    c.restore();
    label(c, name, x, 770, 30);
  }
  // palette
  const sw: [string, string][] = [["SKIN", SKIN], ["SKIN SHADE", SKIN_SH], ["HAIR", HAIR], ["HAIR LIGHT", HAIR_HI], ["HOODIE", COL.hoodie], ["HOODIE SHADE", COL.hoodieSh], ["JEANS", COL.jeans], ["SHOES", COL.shoe], ["SOLE", COL.sole], ["GOLD CHAIN", COL.gold]];
  sw.forEach(([n, h], i) => {
    const x = 90 + i * 160;
    c.fillStyle = h; c.strokeStyle = OL; c.lineWidth = 5; c.beginPath(); c.roundRect(x, 806, 56, 56, 10); c.fill(); c.stroke();
    c.font = "700 15px Arial"; c.textAlign = "left"; c.fillStyle = "#fff"; c.fillText(n, x + 64, 826); c.fillStyle = "#9AA4E0"; c.fillText(h, x + 64, 846);
  });
  // face states
  FACES.forEach(([name, f], i) => {
    const x = 120 + i * 205, y = 990;
    const face: Face = { ...NEUTRAL, ...f, blink: i === 0 ? blink : 0 };
    c.save(); c.beginPath(); c.roundRect(x - 98, y - 108, 196, 215, 18); c.fillStyle = "rgba(10,12,40,0.5)"; c.fill(); c.restore();
    c.save(); c.beginPath(); c.roundRect(x - 98, y - 108, 196, 215, 18); c.clip();
    c.translate(x, y + 6); c.scale(0.66, 0.66);
    drawHead(c, 0, 0, 0, face, { t, turn: 0, pitch: 0, light: LIGHT, tuft: [0, 0] });
    c.restore();
    label(c, name, x, y + 124, 19, "#fff");
  });
  void TAU; void col;
}
