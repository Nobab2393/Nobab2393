/* eslint-disable @typescript-eslint/no-explicit-any */
// Core helpers: maths, colour, expression system, blink, lip-sync
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);

// ---- scene light state (ONE light per scene) ----
export const LIGHT = { dx: 1, len: 1, tint: "#ffffff" }; // dx: direction shadows fall (+1 = to the right)
export function setLight(dx: number, len: number) {
  LIGHT.dx = dx;
  LIGHT.len = len;
}

// ---- colour ----
const cc = new Map<string, string>();
export function dk(hex: string, f = 0.74): string {
  const key = hex + f;
  const c = cc.get(key);
  if (c) return c;
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  let r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  // cel shadow: darker + slightly cooler
  r = Math.round(r * f * 0.98);
  g = Math.round(g * f);
  b = Math.round(Math.min(255, b * f * 1.06 + 4));
  const out = `rgb(${r},${g},${b})`;
  cc.set(key, out);
  return out;
}
export function lt(hex: string, f = 0.25): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  return `rgb(${Math.round(r + (255 - r) * f)},${Math.round(g + (255 - g) * f)},${Math.round(b + (255 - b) * f)})`;
}
export const OUT = "#1b1420";

// ---- face / expression ----
export interface Face {
  brow: number; // -1 low .. 1 high
  tilt: number; // -1 angry (inner down) .. 1 sad (inner up)
  eye: number; // 0 closed .. 1 normal .. 1.5 wide
  smile: number; // -1 .. 1
  open: number; // mouth open
  wide: number; // -1 round .. 1 wide
  blush: number;
  sweat: number;
  tear: number;
  lx: number;
  ly: number;
  asym: number;
  teeth: number;
  nose: number;
  rage: number;
}
const N: Face = { brow: 0, tilt: 0, eye: 1, smile: 0.05, open: 0, wide: 0, blush: 0, sweat: 0, tear: 0, lx: 0, ly: 0, asym: 0.12, teeth: 0, nose: 0, rage: 0 };
const mk = (o: Partial<Face>): Face => ({ ...N, ...o });
export const EXPR: Record<string, Face> = {
  neutral: N,
  smug: mk({ brow: 0.15, tilt: -0.25, eye: 0.62, smile: 0.7, asym: 0.7, teeth: 0 }),
  proud: mk({ brow: 0.35, tilt: -0.1, eye: 0.95, smile: 1, open: 0.2, wide: 1, teeth: 1, asym: 0.4 }),
  shock: mk({ brow: 1, tilt: 0.25, eye: 1.5, smile: -0.1, open: 0.85, wide: -0.5 }),
  fear: mk({ brow: 0.85, tilt: 0.95, eye: 1.45, smile: -0.5, open: 0.3, wide: 0.8, sweat: 1 }),
  sad: mk({ brow: 0.05, tilt: 1, eye: 0.7, smile: -0.85, tear: 0.5, ly: 0.5 }),
  cry: mk({ brow: -0.1, tilt: 1, eye: 0.28, smile: -1, open: 0.55, wide: 0.8, tear: 1, blush: 0.5 }),
  angry: mk({ brow: -0.75, tilt: -1, eye: 0.72, smile: -0.7, open: 0.2, teeth: 1, nose: 0.7, rage: 0.8, blush: 0.5 }),
  disgust: mk({ brow: -0.2, tilt: -0.4, eye: 0.5, smile: -0.8, open: 0.18, nose: 1, asym: 0.6, wide: 0.3 }),
  joy: mk({ brow: 0.6, eye: 0.42, smile: 1, open: 0.5, wide: 0.9, blush: 0.4, teeth: 1 }),
  think: mk({ brow: 0.3, eye: 0.8, smile: -0.12, lx: 0.6, ly: -0.7, asym: 0.9 }),
  sly: mk({ brow: -0.05, tilt: -0.5, eye: 0.58, smile: 0.9, asym: 0.9, teeth: 0.5, lx: 0.5 }),
  bored: mk({ brow: -0.35, eye: 0.42, smile: -0.2 }),
  worry: mk({ brow: 0.25, tilt: 0.85, eye: 1.1, smile: -0.45, sweat: 0.6, lx: -0.4 }),
  laugh: mk({ brow: 0.5, eye: 0.2, smile: 1, open: 1, wide: 0.6, blush: 0.4, teeth: 1 }),
  deadpan: mk({ brow: -0.1, eye: 0.8, smile: -0.05 }),
  dread: mk({ brow: 0.55, tilt: 0.7, eye: 1.25, smile: -0.35, open: 0.12, sweat: 1, lx: 0.2 }),
  stern: mk({ brow: -0.45, tilt: -0.55, eye: 0.85, smile: -0.35, teeth: 0.4 }),
  pleased: mk({ brow: 0.25, eye: 0.7, smile: 0.8, asym: 0.3, blush: 0.2 }),
  pain: mk({ brow: -0.3, tilt: 0.7, eye: 0.15, smile: -0.7, open: 0.3, teeth: 1, sweat: 0.7 }),
  gasp: mk({ brow: 0.9, tilt: 0.1, eye: 1.4, smile: 0, open: 0.55, wide: -0.7 }),
  smirk: mk({ brow: 0.1, tilt: -0.3, eye: 0.8, smile: 0.55, asym: 1 }),
};
export function expr(name: string, k = 1): Face {
  const e = EXPR[name] || N;
  const out: any = {};
  for (const key of Object.keys(N) as (keyof Face)[]) out[key] = lerp(N[key], e[key], k);
  return out as Face;
}
export function mixFace(a: Face, b: Face, k: number): Face {
  const out: any = {};
  for (const key of Object.keys(N) as (keyof Face)[]) out[key] = lerp(a[key], b[key], k);
  return out as Face;
}
export type FKey = [number, string, number?, number?]; // time, expression, intensity, transition secs
/** expression morphs between keyframes (never sticker-swaps) */
export function faceAt(keys: FKey[], t: number, seed = 0): Face {
  let i = 0;
  for (let j = 0; j < keys.length; j++) if (t >= keys[j][0]) i = j;
  const cur = keys[i];
  const prev = keys[Math.max(0, i - 1)];
  const dur = cur[3] ?? 0.28;
  const k = i === 0 ? 1 : ease((t - cur[0]) / dur);
  const f = mixFace(expr(prev[1], prev[2] ?? 1), expr(cur[1], cur[2] ?? 1), k);
  // living micro-motion
  f.brow += Math.sin(t * 1.7 + seed) * 0.04;
  f.asym += Math.sin(t * 0.9 + seed * 2) * 0.05;
  f.smile += Math.sin(t * 1.3 + seed * 3) * 0.03;
  if (f.eye > 0.9) {
    f.lx += Math.sin(t * 0.8 + seed) * 0.12;
    f.ly += Math.sin(t * 1.1 + seed * 5) * 0.06;
  }
  return f;
}
/** natural blink every 2–4s; extra = forced blink times */
export function blinkAt(t: number, seed: number, extra: number[] = []): number {
  const P = 2.6 + hash(seed) * 1.2;
  const tt = t + hash(seed + 9) * P;
  const k = Math.floor(tt / P);
  const off = P * 0.35 + hash(seed + k * 3.1) * P * 0.5;
  let d = tt - k * P - off;
  let b = 0;
  if (d > 0 && d < 0.17) b = 1 - Math.abs(d - 0.085) / 0.085;
  if (hash(seed + k * 7.7) > 0.8) {
    d -= 0.28;
    if (d > 0 && d < 0.15) b = Math.max(b, 1 - Math.abs(d - 0.075) / 0.075);
  }
  for (const e of extra) {
    const dd = t - e;
    if (dd > 0 && dd < 0.2) b = Math.max(b, 1 - Math.abs(dd - 0.1) / 0.1);
  }
  return clamp(b * 1.15, 0, 1);
}

// ---- lip sync (Bangla letters → mouth shapes) ----
const V_AA = new Set(["া", "আ", "অ", "য়"]);
const V_EE = new Set(["ি", "ী", "ই", "ঈ", "এ", "ে", "ৈ", "ঐ"]);
const V_OO = new Set(["ু", "ূ", "উ", "ঊ", "ো", "ও", "ৌ", "ঔ"]);
const LAB = new Set(["ম", "ব", "প", "ভ", "ফ"]);
export interface Mouth {
  open: number;
  wide: number;
  closed: boolean;
}
export function mouthUnits(text: string): { open: number; wide: number }[] {
  const out: { open: number; wide: number }[] = [];
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const isCons = c >= "ক" && c <= "হ";
    if (V_AA.has(c)) out.push({ open: 0.95, wide: 0.15 });
    else if (V_EE.has(c)) out.push({ open: 0.42, wide: 1 });
    else if (V_OO.has(c)) out.push({ open: 0.55, wide: -1 });
    else if (LAB.has(c)) out.push({ open: 0, wide: 0 });
    else if (/[\s,.!?।]/.test(c)) out.push({ open: 0, wide: 0 });
    else if (isCons) {
      const nx = chars[i + 1];
      const inherent = !nx || /[\s,.!?।]/.test(nx) || isCons && nx >= "ক" && nx <= "হ";
      out.push(inherent ? { open: 0.7, wide: -0.2 } : { open: 0.22, wide: 0.2 });
    }
  }
  return out;
}
const unitCache = new Map<string, { open: number; wide: number }[]>();
export function lipAt(text: string, t: number, dur: number): Mouth | null {
  if (t < 0 || t > dur) return null;
  let u = unitCache.get(text);
  if (!u) {
    u = mouthUnits(text);
    unitCache.set(text, u);
  }
  const f = (t / dur) * u.length;
  const i = Math.floor(f);
  const fr = f - i;
  const a = u[Math.min(i, u.length - 1)];
  const b = u[Math.min(i + 1, u.length - 1)];
  const k = ease(fr);
  const open = lerp(a.open, b.open, k) * (0.88 + 0.12 * Math.sin(t * 17));
  const wide = lerp(a.wide, b.wide, k);
  return { open: clamp(open, 0, 1), wide, closed: open < 0.06 };
}
