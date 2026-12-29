// Core math, types, face presets and keyframing for the 2D cel-shaded studio.
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (u: number) => {
  u = clamp(u, 0, 1);
  return u * u * (3 - 2 * u);
};
export const easeOut = (u: number) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
export const easeIn = (u: number) => Math.pow(clamp(u, 0, 1), 2.4);
export const backOut = (u: number) => {
  u = clamp(u, 0, 1) - 1;
  return 1 + u * u * (2.7 * u + 1.7);
};
export function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function vnoise(x: number) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u) * 2 - 1;
}

export type Ease = "s" | "l" | "o" | "i" | "b" | "h";
/** keyframed scalar: [time, value, ease-into-this-key] */
export type KS = [number, number, Ease?][];
export function ks(t: number, keys: KS): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1, e] = keys[i];
      const u = (t - t0) / Math.max(1e-6, t1 - t0);
      let k: number;
      switch (e) {
        case "l": k = u; break;
        case "o": k = easeOut(u); break;
        case "i": k = easeIn(u); break;
        case "b": k = backOut(u); break;
        case "h": k = u < 1 ? 0 : 1; break;
        default: k = smooth(u);
      }
      return v0 + (v1 - v0) * k;
    }
  }
  return keys[keys.length - 1][1];
}

// ---------- colours ----------
export function hex2rgb(h: string): [number, number, number] {
  const s = h.replace("#", "");
  const n = parseInt(s.length === 3 ? s.split("").map((c) => c + c).join("") : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mixc(a: string, b: string, u: number) {
  const A = hex2rgb(a), B = hex2rgb(b);
  const r = Math.round(lerp(A[0], B[0], u)), g = Math.round(lerp(A[1], B[1], u)), bl = Math.round(lerp(A[2], B[2], u));
  return `rgb(${r},${g},${bl})`;
}
export const INK = "#1c1226";

// ---------- face ----------
export interface Face {
  bL: number; bR: number; // brow raise -1..1
  tL: number; tR: number; // brow tilt: +angry (inner down) / -sad (inner up)
  eL: number; eR: number; // eye openness 0..1.3
  sq: number; // cheek squint
  lx: number; ly: number; // look direction
  pup: number; // pupil scale
  mo: number; mw: number; // mouth open, width (-1 round .. 1 wide)
  sL: number; sR: number; // mouth corners
  teeth: number; tongue: number;
  blush: number; red: number; pale: number;
  tear: number; cry: number; sweat: number;
  wrinkle: number; fore: number; vein: number; shine: number;
}
export const NEUTRAL: Face = {
  bL: 0, bR: 0, tL: 0, tR: 0, eL: 1, eR: 1, sq: 0, lx: 0, ly: 0, pup: 1, mo: 0, mw: 0, sL: 0.1, sR: 0.1,
  teeth: 0, tongue: 0, blush: 0, red: 0, pale: 0, tear: 0, cry: 0, sweat: 0, wrinkle: 0, fore: 0, vein: 0, shine: 0.6,
};
export const EX: Record<string, Partial<Face>> = {
  neutral: {},
  smile: { sL: 0.55, sR: 0.55, sq: 0.25, bL: 0.1, bR: 0.1, blush: 0.1 },
  joy: { bL: 0.5, bR: 0.45, tL: -0.1, tR: -0.1, eL: 0.8, eR: 0.8, sq: 0.7, mo: 0.35, mw: 0.8, sL: 0.9, sR: 0.9, teeth: 1, blush: 0.3, shine: 1 },
  laugh: { bL: 0.6, bR: 0.6, eL: 0.14, eR: 0.14, sq: 1, mo: 0.85, mw: 0.7, sL: 1, sR: 1, teeth: 1, tongue: 0.7, blush: 0.4, tear: 0.4 },
  smug: { bL: 0.55, bR: -0.15, tR: 0.45, eL: 0.62, eR: 0.5, sq: 0.15, sL: -0.1, sR: 0.95, lx: 0.1, shine: 0.8 },
  sneer: { bL: 0.65, bR: -0.3, tR: 0.5, eL: 0.55, eR: 0.45, sL: -0.2, sR: 1, wrinkle: 0.3, teeth: 0.3, mo: 0.08, mw: 0.5 },
  sad: { bL: 0.2, bR: 0.3, tL: -0.9, tR: -1, eL: 0.66, eR: 0.62, ly: 0.7, sL: -0.8, sR: -0.7, tear: 0.7, shine: 1, fore: 0.3 },
  cry: { bL: 0.25, bR: 0.35, tL: -1, tR: -1, eL: 0.4, eR: 0.38, ly: 0.5, mo: 0.55, mw: 0.3, sL: -1, sR: -1, tear: 1, cry: 1, shine: 1, blush: 0.3, fore: 0.5 },
  anger: { bL: -0.5, bR: -0.45, tL: 1, tR: 1, eL: 0.62, eR: 0.6, sq: 0.25, mo: 0.18, mw: 0.7, sL: -0.5, sR: -0.5, teeth: 1, red: 0.6, wrinkle: 0.7, vein: 1, pup: 0.8, fore: 0.6 },
  rage: { bL: -0.8, bR: -0.8, tL: 1.2, tR: 1.2, eL: 0.7, eR: 0.7, sq: 0.35, mo: 0.8, mw: 0.5, sL: -0.7, sR: -0.7, teeth: 1, tongue: 0.4, red: 1, wrinkle: 1, vein: 1, pup: 0.6, fore: 1 },
  fear: { bL: 0.9, bR: 0.85, tL: -0.8, tR: -0.8, eL: 1.25, eR: 1.25, pup: 0.5, mo: 0.4, mw: 0.15, sL: -0.3, sR: -0.4, pale: 0.8, sweat: 1, teeth: 0.2, fore: 0.8, shine: 1 },
  shock: { bL: 1, bR: 0.95, eL: 1.3, eR: 1.3, pup: 0.45, mo: 0.8, mw: -0.5, sL: 0, sR: 0, pale: 0.35, fore: 0.7 },
  think: { bL: 0.65, bR: -0.1, tR: 0.35, eL: 0.8, eR: 0.65, lx: 0.65, ly: -0.65, sL: -0.1, sR: 0.2, fore: 0.3 },
  disgust: { bL: -0.1, bR: -0.1, tL: 0.6, tR: 0.6, eL: 0.45, eR: 0.45, sq: 0.6, wrinkle: 1, mo: 0.2, mw: 0.5, sL: -0.8, sR: -0.8, teeth: 0.45 },
  pain: { bL: -0.1, bR: -0.1, tL: -0.6, tR: -0.7, eL: 0.16, eR: 0.16, sq: 0.8, mo: 0.35, mw: 0.9, sL: -0.7, sR: -0.7, teeth: 1, fore: 1, sweat: 0.6, tear: 0.6 },
  bored: { bL: -0.15, bR: -0.15, eL: 0.45, eR: 0.45, sL: -0.1, sR: -0.1, ly: -0.1 },
  bliss: { bL: 0.3, bR: 0.3, tL: -0.2, tR: -0.2, eL: 0.1, eR: 0.1, sq: 0.9, sL: 0.75, sR: 0.8, blush: 0.5, shine: 1 },
  worry: { bL: 0.5, bR: 0.55, tL: -0.8, tR: -0.8, eL: 0.9, eR: 0.9, sL: -0.5, sR: -0.4, fore: 0.9, sweat: 0.6, lx: 0.3 },
  hope: { bL: 0.65, bR: 0.6, tL: -0.5, tR: -0.5, eL: 1.12, eR: 1.12, sL: 0.5, sR: 0.5, shine: 1, mo: 0.12, mw: 0.3 },
  deadpan: { bL: -0.25, bR: -0.25, eL: 0.55, eR: 0.55, sL: 0, sR: 0 },
  forced: { bL: 0.35, bR: 0.3, tL: -0.7, tR: -0.7, eL: 1, eR: 1, sL: 0.9, sR: 0.9, mo: 0.15, mw: 1, teeth: 1, sweat: 0.4, fore: 0.5 },
  cunning: { bL: -0.2, bR: 0.3, tL: 0.6, tR: 0.2, eL: 0.6, eR: 0.7, sL: 0.7, sR: 1, mo: 0.1, mw: 0.9, teeth: 1, lx: 0.2 },
  dizzy: { bL: 0.2, bR: 0.2, tL: -0.4, tR: -0.4, eL: 0.7, eR: 0.7, pup: 0.5, sL: -0.2, sR: 0.2, mo: 0.2, mw: 0, ly: 0 },
  proud: { bL: 0.3, bR: 0.3, eL: 0.75, eR: 0.75, sq: 0.3, sL: 0.6, sR: 0.6, blush: 0.15 },
};
export function mkFace(name: string | Partial<Face>): Face {
  const e = typeof name === "string" ? EX[name] ?? {} : name;
  return { ...NEUTRAL, ...e };
}
export function lerpFace(a: Face, b: Face, u: number): Face {
  const o = { ...a } as Face;
  (Object.keys(a) as (keyof Face)[]).forEach((k) => {
    o[k] = lerp(a[k], b[k], u);
  });
  return o;
}
export type FaceKey = [number, string | Partial<Face>, number?]; // [arrive time, expression, ramp seconds]
/** expression track: face holds, then morphs (never swaps) to arrive at each key on time */
export function faceAt(t: number, keys: FaceKey[]): Face {
  let cur = mkFace(keys[0][1]);
  if (t <= keys[0][0]) return cur;
  for (let i = 1; i < keys.length; i++) {
    const nxt = mkFace(keys[i][1]);
    const ramp = Math.min(keys[i][2] ?? 0.3, keys[i][0] - keys[i - 1][0]);
    const t1 = keys[i][0];
    const t0 = t1 - ramp;
    if (t < t0) return cur;
    if (t < t1) return lerpFace(cur, nxt, smooth((t - t0) / Math.max(1e-6, ramp)));
    cur = nxt;
  }
  return cur;
}

// ---------- pose / character ----------
export interface FootT { x: number; lift: number; ang: number }
export interface ArmT { a: number; b: number; ik?: { x: number; y: number; bend?: number } }
export interface Mods {
  bandage?: boolean; cast?: 0 | 1 | 2; shades?: number; bruise?: boolean; sling?: boolean;
}
export interface Pose {
  x: number; y: number; face: 1 | -1; scale: number;
  air: number; hipLift: number; crouch: number; hipX: number; hipH?: number;
  lean: number; headRot: number; headTurn: number; shrug: number;
  feet: [FootT, FootT];
  arms: [ArmT, ArmT];
  armFront: [boolean, boolean];
  squash: number; roll: number; rollPivot: number;
  breath: number;
  expr: Face;
  held: [string | null, string | null];
  mods: Mods;
  alpha: number;
  speak: number; // lipsync amplitude 0..1 (set by episode)
  mouthO: number; mouthW: number; // lipsync viseme
}
export function blankPose(): Pose {
  return {
    x: 0, y: 0, face: 1, scale: 1, air: 0, hipLift: 0, crouch: 0, hipX: 0, lean: 0, headRot: 0, headTurn: 0, shrug: 0,
    feet: [{ x: 14, lift: 0, ang: 0 }, { x: -14, lift: 0, ang: 0 }],
    arms: [{ a: 0.08, b: 0.25 }, { a: -0.08, b: 0.2 }],
    armFront: [true, false],
    squash: 1, roll: 0, rollPivot: 1, breath: 0,
    expr: { ...NEUTRAL }, held: [null, null], mods: {}, alpha: 1, speak: 0, mouthO: 0, mouthW: 0,
  };
}
export function lerpPose(a: Pose, b: Pose, u: number): Pose {
  const L = (x: number, y: number) => lerp(x, y, u);
  const o: Pose = { ...b };
  o.x = L(a.x, b.x); o.y = L(a.y, b.y); o.scale = L(a.scale, b.scale);
  o.air = L(a.air, b.air); o.hipLift = L(a.hipLift, b.hipLift); o.crouch = L(a.crouch, b.crouch); o.hipX = L(a.hipX, b.hipX);
  if (a.hipH !== undefined && b.hipH !== undefined) o.hipH = L(a.hipH, b.hipH); else o.hipH = u < 0.5 ? a.hipH : b.hipH;
  o.lean = L(a.lean, b.lean); o.headRot = L(a.headRot, b.headRot); o.headTurn = L(a.headTurn, b.headTurn); o.shrug = L(a.shrug, b.shrug);
  o.feet = [0, 1].map((i) => ({ x: L(a.feet[i].x, b.feet[i].x), lift: L(a.feet[i].lift, b.feet[i].lift), ang: L(a.feet[i].ang, b.feet[i].ang) })) as [FootT, FootT];
  o.arms = [0, 1].map((i) => {
    const A = a.arms[i], B = b.arms[i];
    if (A.ik && B.ik) return { a: L(A.a, B.a), b: L(A.b, B.b), ik: { x: L(A.ik.x, B.ik.x), y: L(A.ik.y, B.ik.y), bend: B.ik.bend } };
    return { a: L(A.a, B.a), b: L(A.b, B.b), ik: u < 0.5 ? A.ik : B.ik };
  }) as [ArmT, ArmT];
  o.squash = L(a.squash, b.squash); o.roll = L(a.roll, b.roll); o.breath = L(a.breath, b.breath);
  o.alpha = L(a.alpha, b.alpha);
  o.armFront = u < 0.5 ? a.armFront : b.armFront;
  o.held = u < 0.5 ? a.held : b.held;
  o.mods = u < 0.5 ? a.mods : b.mods;
  o.expr = lerpFace(a.expr, b.expr, u);
  return o;
}

export type HairStyle = "quiff" | "messy" | "bun" | "short" | "bald" | "cap" | "turban";
export type Outfit = "hoodie" | "saree" | "panjabi" | "shirt" | "tee";
export interface CharDef {
  id: string; name: string; seed: number;
  skin: string; skinS: string; hair: string; hairS: string;
  top: string; topS: string; top2: string; // top2 = trim/scarf/pallu colour
  pants: string; pantsS: string; shoe: string;
  hairStyle: HairStyle; outfit: Outfit; sleeves: "long" | "short";
  lashes?: boolean; beard?: boolean; scarf?: string; flower?: boolean; moustache?: boolean;
  build: number; // torso width factor
  browAsym: number; // habit: one brow higher
  smirkSide: 1 | -1;
  talkAmp: number;
}

export interface Light { dx: number; dy: number } // direction TO the light (unit)
export const norm2 = (x: number, y: number) => {
  const l = Math.hypot(x, y) || 1;
  return { dx: x / l, dy: y / l };
};
