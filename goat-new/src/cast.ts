import { Ctx, V2, clamp, lerp, smooth, seg, damped } from "./util";
import { ExprKey, Speak } from "./character";
import { GoatFront } from "./goat";
import { W, H } from "./world";

const n2 = (x: number, y: number): V2 => {
  const l = Math.hypot(x, y);
  return [x / l, y / l];
};
export const LIGHT_HAAT = n2(-0.62, -0.78);
export const LIGHT_OFFICE = n2(-0.55, -0.83);
export const LIGHT_STUDIO = n2(0.3, -0.95);
export const LIGHT_DARK = n2(-0.35, 0.93);

export function camera(c: Ctx, z: number, fx: number, fy: number, px = 0, py = 0, shake = 0, g = 0) {
  if (z >= 1) {
    fx = clamp(fx, W / 2 / z, W - W / 2 / z);
    fy = clamp(fy, H / 2 / z, H - H / 2 / z);
  }
  const sx = shake ? Math.sin(g * 93) * shake : 0;
  const sy = shake ? Math.cos(g * 71) * shake : 0;
  c.translate(W / 2 + px + sx, H / 2 + py + sy);
  c.scale(z, z);
  c.translate(-fx, -fy);
}

/* ───── dialogue (the ONLY two lip-synced lines) ───── */
export const D_IFAT: Speak = { text: "পনেরো লাখের ছাগল, বারো লাখে পেয়ে গেছি!", t0: 16.6, t1: 19.9 };
export const D_MOTI: Speak = { text: "ও আমার ছেলে না!", t0: 53.0, t1: 54.7 };

/* ───── continuity: faces ───── */
export const IFAT_FACE: ExprKey[] = [
  [0, "proud", 0.9, 0.2],
  [10.3, "stunned", 0.6, 0.12],
  [10.9, "nervous", 0.5, 0.3],
  [11.6, "proud", 0.8, 0.5],
  [16.0, "proud", 1, 0.4],
  [19.95, "grin", 1, 0.2],
  [21.2, "proud", 1, 0.5],
  [30.5, "proud", 0.8, 0.5],
  [38.9, "nervous", 0.9, 0.45],
  [40.0, "melt", 1, 0.9],
  [42.3, "stunned", 0.8, 0.5],
  [56.0, "stunned", 0.8, 0.4],
  [65.0, "stunned", 1, 0.2],
  [66.2, "sad", 1, 0.8],
  [68.0, "cry", 0.9, 1.0],
  [91.0, "cry", 0.7, 0.4],
  [93.0, "shame", 0.9, 1.5],
  [96.5, "sad", 0.8, 1.2],
];
export const MOTI_FACE: ExprKey[] = [
  [0, "grim", 0.5],
  [42.5, "stunned", 0.6, 0.3],
  [43.6, "calc", 0.8, 0.4],
  [44.6, "grim", 1, 0.5],
  [48.0, "grim", 0.8, 0.4],
  [51.5, "grim", 1, 0.2],
  [52.4, "angry", 0.4, 0.3],
  [53.0, "angry", 0.65, 0.15],
  [54.9, "grim", 1, 0.4],
  [71.0, "sad", 0.6, 0.6],
  [73.5, "shame", 0.8, 0.8],
  [76.5, "sad", 0.9, 0.8],
  [81.0, "shame", 0.9, 0.8],
];
export function ifatSG(g: number): number {
  if (g < 15.0) return 0;
  if (g < 16.2) return smooth((g - 15.0) / 1.0) * 0.9;
  if (g < 20.6) return 0.9;
  if (g < 21.4) return 0.9 * (1 - smooth((g - 20.6) / 0.8));
  if (g < 38.9) return 0;
  if (g < 41.4) return smooth((g - 38.9) / 2.2);
  return -1;
}
export function goatAt(g: number): Partial<GoatFront> {
  const o: Partial<GoatFront> = { eye: 0.5, tag: true, tagText: "১৫,০০,০০০ টাকা" };
  // chewing grass at "ঘাস খায়" and generally idle
  if (g > 6.0 && g < 8.6) o.chew = 1;
  if (g > 21 && g < 26 && g % 4 > 2.5) o.chew = 0.6;
  if (g > 10.4 && g < 11.6) o.shake = damped(g - 10.4, 24, 3.2) * 0.6;
  if (g > 10.4 && g < 13) o.bell = damped(g - 10.4, 17, 1.6) * 0.7;
  if (g > 19.4) o.turn = smooth((g - 19.4) / 1.1) * (g < 40 ? 1 : 0);
  if (g > 19.9) o.smirk = 0.4;
  if (g >= 86) o.eye = 0.5;
  if (g >= 98.4) {
    o.tag = false;
    o.cuff = true;
    o.turn = 0;
    o.smirk = seg(g, 104, 108) * 0.9;
    o.eye = 0.5 - seg(g, 104, 108) * 0.1;
    o.sg = g > 112.1;
    o.tagSwing = Math.sin(g * 2.1) * 0.08 + damped(g - 112.1, 20, 2) * 0.3;
  }
  return o;
}
export const tint = (c: Ctx, col: string, a: number) => {
  c.save();
  c.globalAlpha = a;
  c.fillStyle = col;
  c.fillRect(0, 0, W, H);
  c.restore();
};
export { lerp, clamp };
