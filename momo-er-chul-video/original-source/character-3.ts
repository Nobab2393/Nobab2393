import { clamp, lerp, smooth, ik2, noise1, mix, TAU } from "./math";
import { Ctx, PathFn, INK, blob, capsule, cel, ell, fillShape, line, rrect, shade, skinShade, lite } from "./draw";
import { Face } from "./face";

export type View = "front" | "side" | "back";
export type HairStyle = "short" | "bald" | "long" | "bun" | "spiky" | "cap" | "bandana" | "tupi" | "white";

export interface Design {
  id: string; name: string; bn: string;
  skin: string; hair: string; hairStyle: HairStyle;
  shirt: string; pants: string; shoe: string; sleeve: "short" | "long";
  scale: number; belly: number; width: number; headScale: number;
  mustache?: "thin" | "thick" | "bushy"; beard?: string; glasses?: "round" | "dark";
  apron?: string; skirt?: { len: number; color: string; trim?: string }; cap?: string; gamchha?: string; anchal?: string;
  female?: boolean; bindi?: boolean; earring?: boolean; collar?: string; shawl?: string; brow: number; stubble?: boolean;
  pitch: number; formant: number; // voice
}

export const DESIGNS: Record<string, Design> = {
  rafik: {
    id: "rafik", name: "Rafik", bn: "রফিক (খদ্দের)", skin: "#c98a5a", hair: "#1b1722", hairStyle: "short",
    shirt: "#35a7e6", pants: "#5d4a3a", shoe: "#f4f0e6", sleeve: "short", scale: 1, belly: 0.05, width: 1, headScale: 1,
    mustache: "thin", brow: 1.1, collar: "#e8f6ff", pitch: 118, formant: 1,
  },
  karim: {
    id: "karim", name: "Karim", bn: "করিম (মোমোওয়ালা)", skin: "#d3965f", hair: "#241a1a", hairStyle: "cap",
    shirt: "#d6452f", pants: "#555b6e", shoe: "#7a4b2b", sleeve: "short", scale: 0.96, belly: 0.75, width: 1.18, headScale: 1.04,
    mustache: "thick", apron: "#f6f2e8", cap: "#f6f2e8", gamchha: "#f2a900", skirt: { len: 120, color: "#f6f2e8" }, brow: 1.25, pitch: 105, formant: 0.95,
  },
  g1: {
    id: "g1", name: "Bablu", bn: "বাবলু (গুন্ডা ১)", skin: "#b97848", hair: "#161616", hairStyle: "spiky",
    shirt: "#e8c52a", pants: "#3d3d55", shoe: "#222", sleeve: "short", scale: 1.07, belly: 0, width: 0.9, headScale: 0.95,
    mustache: "bushy", glasses: "dark", brow: 1.2, pitch: 95, formant: 0.9,
  },
  g2: {
    id: "g2", name: "Moti", bn: "মোটি (গুন্ডা ২)", skin: "#c68a62", hair: "#2a2020", hairStyle: "bald",
    shirt: "#8a3fc1", pants: "#2f4a3a", shoe: "#3a2a1a", sleeve: "short", scale: 0.92, belly: 0.55, width: 1.22, headScale: 1.05,
    mustache: "bushy", brow: 1.3, pitch: 92, formant: 0.88,
  },
  g3: {
    id: "g3", name: "Jhontu", bn: "ঝন্টু (গুন্ডা ৩)", skin: "#dba577", hair: "#201414", hairStyle: "bandana",
    shirt: "#3aa86b", pants: "#7a6a4e", shoe: "#e24a3a", sleeve: "short", scale: 1, belly: 0.05, width: 1, headScale: 1,
    brow: 1.1, stubble: true, pitch: 125, formant: 1.05,
  },
  g4: {
    id: "g4", name: "Tipu", bn: "টিপু (গুন্ডা ৪)", skin: "#a96d43", hair: "#5a2a14", hairStyle: "spiky",
    shirt: "#ff7a45", pants: "#2a3a5a", shoe: "#2d2d2d", sleeve: "short", scale: 0.95, belly: 0.1, width: 1, headScale: 1, glasses: "round",
    brow: 1.0, pitch: 135, formant: 1.1,
  },
  shefali: {
    id: "shefali", name: "Shefali", bn: "শেফালি", skin: "#cf9367", hair: "#150f1a", hairStyle: "long",
    shirt: "#d4204a", pants: "#d4204a", shoe: "#f2c14e", sleeve: "short", scale: 0.95, belly: 0, width: 0.84, headScale: 1,
    female: true, bindi: true, earring: true, anchal: "#d4204a", brow: 0.8, pitch: 230, formant: 1.2,
  },
  dadu: {
    id: "dadu", name: "Golpo-Dadu", bn: "গল্পদাদু (কথক)", skin: "#d9a26e", hair: "#f4f4f4", hairStyle: "white",
    shirt: "#2f9e6b", pants: "#f4f0e6", shoe: "#6b4a2b", sleeve: "long", scale: 1, belly: 0.3, width: 1.05, headScale: 1.03,
    beard: "#f6f6f6", glasses: "round", skirt: { len: 125, color: "#2f9e6b", trim: "#f2c14e" }, shawl: "#f2c14e", cap: "#f4f4f4", brow: 1.2, pitch: 130, formant: 0.95,
  },
};

const EXTRA_SETS = [
  { skin: "#c28458", hair: "#2a2030", style: "bun" as HairStyle, shirt: "#2aa5a0", pants: "#2aa5a0", female: true, skirt: { len: 160, color: "#2aa5a0", trim: "#f2c14e" }, w: 0.9, s: 0.93 },
  { skin: "#b98050", hair: "#cfcfcf", style: "short" as HairStyle, shirt: "#f4f0e6", pants: "#8a7a62", female: false, w: 1.05, s: 0.97 },
  { skin: "#d3a070", hair: "#2a1a10", style: "spiky" as HairStyle, shirt: "#e0457b", pants: "#3a4466", female: false, w: 0.95, s: 1.03 },
  { skin: "#a8744a", hair: "#1a1218", style: "short" as HairStyle, shirt: "#e9a23b", pants: "#44352c", female: false, w: 1.1, s: 0.98 },
  { skin: "#cf9367", hair: "#150f1a", style: "long" as HairStyle, shirt: "#7a52c8", pants: "#7a52c8", female: true, skirt: { len: 160, color: "#7a52c8", trim: "#f2c14e" }, w: 0.86, s: 0.94 },
];
export function extraDesign(i: number): Design {
  const e = EXTRA_SETS[i % EXTRA_SETS.length];
  return {
    id: "x" + i, name: "extra" + i, bn: "পথচারী", skin: e.skin, hair: e.hair, hairStyle: e.style, shirt: e.shirt, pants: e.pants, shoe: "#2d2d2d",
    sleeve: "short", scale: e.s, belly: 0.1 + (i % 3) * 0.1, width: e.w, headScale: 1, female: e.female, skirt: e.skirt,
    brow: 1, pitch: e.female ? 220 : 110 + i * 6, formant: 1, mustache: i === 1 ? "thin" : undefined, anchal: e.female ? e.shirt : undefined,
  };
}

/* ======================= POSE ======================= */
export type HandShape = "rest" | "open" | "fist" | "point" | "flat" | "thumb" | "grip";
export interface PoseP {
  ph: number; px: number; lean: number; chest: number; head: number; turn: number;
  aA: number; eA: number; aB: number; eB: number; rot: number;
  fAx: number; fAy: number; fAa: number; fBx: number; fBy: number; fBa: number;
  sqx: number; sqy: number; air: number; breath: number;
  handA: HandShape; handB: HandShape; propA: string; propB: string;
}
export const NUM_KEYS = ["ph", "px", "lean", "chest", "head", "turn", "aA", "eA", "aB", "eB", "rot", "fAx", "fAy", "fAa", "fBx", "fBy", "fBa", "sqx", "sqy", "air"] as const;
export type NumKey = (typeof NUM_KEYS)[number];

export const ANKLE = 14;
export const HS = (d: Design) => d.headScale * 1.14;
export const LEN = { thigh: 98, shin: 92, low: 62, up: 88, neck: 76, uarm: 78, farm: 72 };

export const GAITS = {
  walk: { A: 52, duty: 0.62, lift: 34, h: 184, bob: 7, arm: 0.55, e0: 0.22, e1: 0.4, lean: 0.05 },
  run: { A: 78, duty: 0.38, lift: 74, h: 160, bob: 10, arm: 0.95, e0: 1.35, e1: 0.25, lean: 0.3 },
  sneak: { A: 34, duty: 0.72, lift: 26, h: 150, bob: 4, arm: 0.25, e0: 0.9, e1: 0.2, lean: 0.3 },
} as const;
export type GaitKind = keyof typeof GAITS;
export const distPerPhase = (k: GaitKind) => (2 * GAITS[k].A) / GAITS[k].duty;

export function basePose(): PoseP {
  return {
    ph: 202, px: 0, lean: 0, chest: 0, head: 0, turn: 0.3, aA: 0.06, eA: 0.2, aB: -0.05, eB: 0.2, rot: 0,
    fAx: 16, fAy: 0, fAa: 0, fBx: -14, fBy: 0, fBa: 0, sqx: 1, sqy: 1, air: 0, breath: 0,
    handA: "rest", handB: "rest", propA: "", propB: "",
  };
}

function foot(q: number, g: (typeof GAITS)[GaitKind]) {
  q = ((q % 1) + 1) % 1;
  if (q < g.duty) {
    const u = q / g.duty;
    let ang = 0, y = 0;
    if (u < 0.12) ang = -0.2 * (1 - u / 0.12);
    if (u > 0.76) { const k = (u - 0.76) / 0.24; ang = 0.6 * k; y = 13 * k; }
    return { x: g.A * (1 - 2 * u), y, a: ang };
  }
  const u = (q - g.duty) / (1 - g.duty);
  const e = u * u * (3 - 2 * u) * 0.6 + u * 0.4;
  const y = 13 * (1 - u) + g.lift * Math.sin(Math.PI * Math.pow(u, 0.85));
  const a = u < 0.5 ? lerp(0.6, 0.05, u * 2) : lerp(0.05, -0.2, (u - 0.5) * 2);
  return { x: -g.A + 2 * g.A * e, y, a };
}

export interface GaitStyle { lean?: number; arm?: number; bob?: number; head?: number; elbow?: number }
export function gaitPose(kind: GaitKind, phase: number, st: GaitStyle = {}): Partial<PoseP> {
  const g = GAITS[kind];
  const fa = foot(phase, g);
  const fb = foot(phase + 0.5, g);
  const bob = g.bob * (st.bob ?? 1);
  let h: number;
  if (kind === "run") h = g.h - bob * Math.cos(4 * Math.PI * (phase - g.duty / 2));
  else h = g.h - (bob * (1 - Math.cos(4 * Math.PI * (phase - g.duty / 2)))) / 2;
  const arm = g.arm * (st.arm ?? 1);
  const c = Math.cos(TAU * phase);
  const lean = g.lean + (st.lean ?? 0);
  const ea = g.e0 + (st.elbow ?? 0);
  return {
    ph: h + ANKLE, lean, chest: 0, head: -lean * 0.7 + (st.head ?? 0), px: 0,
    aA: -arm * c, aB: arm * c,
    eA: ea + g.e1 * (1 - c) * 0.5, eB: ea + g.e1 * (1 + c) * 0.5,
    fAx: fa.x, fAy: fa.y, fAa: fa.a, fBx: fb.x, fBy: fb.y, fBa: fb.a,
    handA: kind === "run" ? "fist" : "rest", handB: kind === "run" ? "fist" : "rest",
  };
}

export function idlePose(t: number, seed: number): Partial<PoseP> {
  const br = Math.sin(t * 2.2 + seed);
  const sh = Math.sin(t * 0.42 + seed * 2.3);
  const px = sh * 6;
  const look = noise1(t * 0.35 + seed * 4) * 0.5;
  return {
    ph: 202 - Math.abs(sh) * 3 + br * 0.6, px, lean: 0.012 + br * 0.006, chest: br * 0.012, head: noise1(t * 0.5 + seed) * 0.04, turn: 0.3 + look * 0.4,
    aA: 0.06 + br * 0.02 + sh * 0.03, eA: 0.22 + br * 0.02, aB: -0.05 - sh * 0.03, eB: 0.2,
    fAx: 17 - px, fAy: 0, fAa: 0, fBx: -15 - px, fBy: 0, fBa: 0, breath: br, handA: "rest", handB: "rest",
  };
}

export function blendPose(a: PoseP, b: Partial<PoseP>, w: number): PoseP {
  const o = { ...a } as PoseP;
  for (const k of NUM_KEYS) {
    const v = b[k];
    if (v !== undefined) o[k] = lerp(a[k], v, w);
  }
  if (b.handA !== undefined && w > 0.5) o.handA = b.handA;
  if (b.handB !== undefined && w > 0.5) o.handB = b.handB;
  if (b.propA !== undefined && w > 0.5) o.propA = b.propA;
  if (b.propB !== undefined && w > 0.5) o.propB = b.propB;
  if (b.breath !== undefined) o.breath = lerp(a.breath, b.breath, w);
  return o;
}

/* ======================= SKELETON ======================= */
type V2 = [number, number];
export interface Skel {
  pelvis: V2; waist: V2; neck: V2; headC: V2; headAng: number; l1: number; l2: number;
  hipA: V2; kneeA: V2; ankA: V2; hipB: V2; kneeB: V2; ankB: V2; fAng: [number, number];
  shA: V2; elA: V2; wrA: V2; haA: V2; thA: number; shB: V2; elB: V2; wrB: V2; haB: V2; thB: number;
  view: View;
}
export interface Reach { A?: V2; B?: V2 }

export function buildSkeleton(d: Design, p: PoseP, view: View, reach?: Reach): Skel {
  const front = view !== "side";
  const sp = front ? 24 : 3;
  const l1 = p.lean;
  const l2 = p.lean + p.chest;
  const breath = 1 + p.breath * 0.012;
  const pelvis: V2 = [0, 0];
  const waist: V2 = [Math.sin(l1) * LEN.low, -Math.cos(l1) * LEN.low];
  const neck: V2 = [waist[0] + Math.sin(l2) * LEN.up * breath, waist[1] - Math.cos(l2) * LEN.up * breath];
  const headAng = l2 + p.head;
  const hl = LEN.neck * HS(d) * 0.98;
  const headC: V2 = [neck[0] + Math.sin(headAng) * hl, neck[1] - Math.cos(headAng) * hl];
  // legs
  const hipA: V2 = [sp, 0];
  const hipB: V2 = [-sp, 0];
  const cr = Math.cos(p.rot), sr = Math.sin(p.rot);
  const toBody = (wx: number, wy: number): V2 => [wx * cr + wy * sr, -wx * sr + wy * cr];
  const tA = toBody(p.fAx + (front ? sp : 0), p.ph - (p.fAy + ANKLE));
  const tB = toBody(p.fBx - (front ? sp : 0), p.ph - (p.fBy + ANKLE));
  const iA = ik2(hipA[0], 0, tA[0], tA[1], LEN.thigh, LEN.shin, 1);
  const iB = ik2(hipB[0], 0, tB[0], tB[1], LEN.thigh, LEN.shin, 1);
  // arms
  const upN: V2 = [Math.sin(l2), -Math.cos(l2)];
  const rt: V2 = [Math.cos(l2), Math.sin(l2)];
  const base: V2 = [neck[0] - upN[0] * 17, neck[1] - upN[1] * 17];
  const ssp = front ? 40 : 5;
  const shA: V2 = [base[0] + rt[0] * ssp, base[1] + rt[1] * ssp];
  const shB: V2 = [base[0] - rt[0] * ssp, base[1] - rt[1] * ssp];
  const arm = (sh: V2, a: number, e: number, rc?: V2) => {
    if (rc) {
      const r = ik2(sh[0], sh[1], rc[0], rc[1], LEN.uarm, LEN.farm + 18, -1);
      return { el: [r.kx, r.ky] as V2, wr: [sh[0] + (r.fx - sh[0]) * (LEN.farm / (LEN.farm + 18)) + 0, 0] as V2, th: r.a1, th2: r.a2, hand: [r.fx, r.fy] as V2, ik: r };
    }
    const el: V2 = [sh[0] + Math.sin(a) * LEN.uarm, sh[1] + Math.cos(a) * LEN.uarm];
    const a2 = a + e;
    const wr: V2 = [el[0] + Math.sin(a2) * LEN.farm, el[1] + Math.cos(a2) * LEN.farm];
    const hand: V2 = [wr[0] + Math.sin(a2) * 17, wr[1] + Math.cos(a2) * 17];
    return { el, wr, th: a2, th2: a2, hand, ik: null };
  };
  const rA = arm(shA, p.aA, p.eA, reach?.A);
  const rB = arm(shB, p.aB, p.eB, reach?.B);
  const fixIk = (r: ReturnType<typeof arm>, sh: V2) => {
    if (!r.ik) return r;
    const k = r.ik;
    const wr: V2 = [k.kx + Math.sin(k.a2) * LEN.farm, k.ky + Math.cos(k.a2) * LEN.farm];
    return { el: r.el, wr, th: k.a2, th2: k.a2, hand: [wr[0] + Math.sin(k.a2) * 17, wr[1] + Math.cos(k.a2) * 17] as V2, ik: k, sh };
  };
  const fA = fixIk(rA, shA);
  const fB = fixIk(rB, shB);
  return {
    pelvis, waist, neck, headC, headAng, l1, l2, hipA, kneeA: [iA.kx, iA.ky], ankA: [iA.fx, iA.fy], hipB, kneeB: [iB.kx, iB.ky], ankB: [iB.fx, iB.fy],
    fAng: [p.fAa - p.rot, p.fBa - p.rot], shA, elA: fA.el, wrA: fA.wr, haA: fA.hand, thA: fA.th, shB, elB: fB.el, wrB: fB.wr, haB: fB.hand, thB: fB.th, view,
  };
}

export interface Placement { gx: number; gy: number; facing: 1 | -1; scale: number }
export function bodyToWorld(pl: Placement, p: PoseP, d: Design, pt: V2): V2 {
  const cr = Math.cos(p.rot), sr = Math.sin(p.rot);
  const xr = pt[0] * cr - pt[1] * sr;
  const yr = pt[0] * sr + pt[1] * cr;
  const s = pl.scale * d.scale;
  return [pl.gx + pl.facing * p.sqx * xr * s, pl.gy - p.air * s + p.sqy * (yr - p.ph) * s];
}
export function worldToBody(pl: Placement, p: PoseP, d: Design, w: V2): V2 {
  const s = pl.scale * d.scale;
  const xr = (w[0] - pl.gx) / (pl.facing * p.sqx * s);
  const yr = (w[1] - (pl.gy - p.air * s)) / (p.sqy * s) + p.ph;
  const cr = Math.cos(-p.rot), sr = Math.sin(-p.rot);
  return [xr * cr - yr * sr, xr * sr + yr * cr];
}

/* ======================= DRAWING ======================= */
export interface Sec { hx: number; hy: number; cx: number; cy: number }
export interface MouthIn { o: number; w: number; m: number; loud: number }
export interface DrawCtxInfo {
  light: { x: number; y: number }; wind: number; t: number; seed: number; tint?: string;
  mouth: MouthIn | null; sec: Sec; alpha?: number; speaking?: boolean; blink?: number; micro?: { brow: number };
}

const rotv = (v: { x: number; y: number }, a: number) => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });

export function drawCharacter(c: Ctx, d: Design, p: PoseP, sk: Skel, face: Face, pl: Placement, info: DrawCtxInfo) {
  const view = sk.view;
  c.save();
  if (info.alpha !== undefined) c.globalAlpha *= info.alpha;
  const s = pl.scale * d.scale;
  c.translate(pl.gx, pl.gy - p.air * s);
  c.scale(pl.facing * p.sqx * s, p.sqy * s);
  c.translate(0, -p.ph);
  c.rotate(p.rot);
  // local light vector
  let lv = { x: info.light.x, y: info.light.y };
  lv = rotv(lv, -p.rot);
  lv.x *= pl.facing;
  const m = Math.hypot(lv.x, lv.y) || 1;
  lv = { x: lv.x / m, y: lv.y / m };
  const O = { lv, lw: 5 / Math.max(0.7, s) };
  const W = d.width * (view === "side" ? 1 : 1.42);
  const skin = d.skin;
  const skinS = skinShade(skin);
  const farSkin = mix(skin, "#5a2a3a", 0.18);
  const shirt = d.shirt, shirtS = shade(shirt);
  const pants = d.pants, pantsS = shade(pants);
  const sleeveLong = d.sleeve === "long";

  /* ---- far arm ---- */
  drawArm(c, d, sk, p, "B", O, shirt, shirtS, skin, farSkin, sleeveLong, true, info);
  /* ---- legs ---- */
  const legW = d.female ? 21 : 24;
  const legCol = d.skirt ? pants : pants;
  const legs: [V2, V2, V2, number, boolean][] = [
    [sk.hipB, sk.kneeB, sk.ankB, sk.fAng[1], true],
    [sk.hipA, sk.kneeA, sk.ankA, sk.fAng[0], false],
  ];
  for (const [h, k, a, ang, far] of legs) {
    const col = far ? mix(legCol, "#2a1840", 0.14) : legCol;
    const colS = far ? mix(pantsS, "#2a1840", 0.1) : pantsS;
    cel(c, (q) => { capsule(q, h[0], h[1], k[0], k[1], legW * W * 0.92, legW * 0.82); }, col, colS, O);
    cel(c, (q) => { capsule(q, k[0], k[1], a[0], a[1], legW * 0.82, legW * 0.66); }, col, colS, O);
    if (d.female && !d.skirt) { /* saree trim on shin */
      const tx = lerp(k[0], a[0], 0.78), ty = lerp(k[1], a[1], 0.78);
      c.beginPath(); c.arc(tx, ty, legW * 0.72, 0, TAU); c.strokeStyle = "#f2c14e"; c.lineWidth = 5; c.stroke();
    }
    // shoe
    c.save();
    c.translate(a[0], a[1]);
    c.rotate(ang);
    const lvs = rotv(lv, -ang);
    const sh = far ? mix(d.shoe, "#2a1840", 0.2) : d.shoe;
    cel(c, (q) => { blob(q, [[-17, -8], [-17, 10], [-4, 17], [34, 17], [49, 9], [44, -2], [24, -8], [4, -15]], 0.45); }, sh, shade(d.shoe, 0.35), { ...O, lv: lvs, depth: 8 });
    c.beginPath(); c.moveTo(-16, 14); c.lineTo(44, 14); c.lineWidth = 4; c.strokeStyle = d.shoe === "#f4f0e6" ? "#9a95a0" : "rgba(255,255,255,.35)"; c.stroke();
    c.restore();
  }

  /* ---- back accessories: long hair, shawl tail ---- */
  const headLocal = (fn: () => void) => {
    c.save();
    c.translate(sk.headC[0], sk.headC[1]);
    c.rotate(sk.headAng);
    c.scale(HS(d), HS(d));
    fn();
    c.restore();
  };

  /* ---- skirt (kurta / apron / saree) ---- */
  if (d.skirt) {
    const sw = 40 * W;
    const sway = info.sec.cx * 0.9 * pl.facing * 0;
    const lenK = d.skirt.len;
    const kf = Math.max(sk.kneeA[0], sk.kneeB[0]);
    const kb = Math.min(sk.kneeA[0], sk.kneeB[0]);
    const flare = d.female ? 1.0 : 0.85;
    const bot = lenK;
    const pts: [number, number][] = [
      [-sw, -6], [sw + d.belly * 14, -6], [sw * flare + 4 + Math.max(0, kf) * 0.4 + info.sec.cx, bot * 0.55],
      [sw * flare + 8 + Math.max(0, kf) * 0.5 + info.sec.cx * 1.5, bot],
      [0 + info.sec.cx * 1.7, bot + 6], [-sw * flare - 6 + Math.min(0, kb) * 0.5 + info.sec.cx * 1.4, bot],
      [-sw * flare - 2 + Math.min(0, kb) * 0.4 + info.sec.cx, bot * 0.55],
    ];
    // clamp skirt so it rests naturally with the pelvis dropping (sit)
    cel(c, (q) => blob(q, pts, 0.4), d.skirt.color, shade(d.skirt.color), O);
    if (d.skirt.trim) {
      c.beginPath();
      c.moveTo(pts[5][0] - 2, pts[5][1] - 8); c.quadraticCurveTo(pts[4][0], pts[4][1] - 6, pts[3][0] + 2, pts[3][1] - 8);
      c.lineWidth = 8; c.strokeStyle = d.skirt.trim; c.stroke();
    }
    void sway;
  }

  /* ---- gamchha / shawl / anchal tails (back layer) ---- */
  if (d.shawl) {
    const bx = sk.neck[0] - 20, by = sk.neck[1] + 8;
    cel(c, (q) => blob(q, [[bx, by], [bx + 24, by + 16], [bx + 14 + info.sec.cx * 1.2, by + 110], [bx - 26 + info.sec.cx * 1.5, by + 130], [bx - 40 + info.sec.cx, by + 60]], 0.45), d.shawl, shade(d.shawl), O);
  }
  if (d.hairStyle === "long") {
    headLocal(() => {
      const sx = info.sec.hx, sy = info.sec.hy;
      cel(c, (q) => blob(q, [[-40, -40], [-66, -20], [-76 + sx * 0.4, 40], [-84 + sx, 120 + sy * 0.3], [-60 + sx * 1.2, 170 + sy * 0.5], [-30 + sx, 140], [-24, 70], [-20, 0]], 0.5), d.hair, shade(d.hair, 0.4), { ...O, lv: rotv(lv, -sk.headAng) });
    });
  }

  /* ---- torso ---- */
  const hw = 39 * W;
  const [P0, P1, P2] = [sk.pelvis, sk.waist, sk.neck];
  const u1: V2 = [Math.sin(sk.l1), -Math.cos(sk.l1)];
  const r1: V2 = [Math.cos(sk.l1), Math.sin(sk.l1)];
  const u2: V2 = [Math.sin(sk.l2), -Math.cos(sk.l2)];
  const r2: V2 = [Math.cos(sk.l2), Math.sin(sk.l2)];
  const at = (b: V2, r: V2, o: number, u?: V2, uo = 0): V2 => [b[0] + r[0] * o + (u ? u[0] * uo : 0), b[1] + r[1] * o + (u ? u[1] * uo : 0)];
  const mid: V2 = [lerp(P1[0], P2[0], 0.55), lerp(P1[1], P2[1], 0.55)];
  const bel = d.belly * 26 * (view === "side" ? 1 : 0.5);
  const back = view === "back";
  const torso: V2[] = [
    at(P0, r1, -hw * 1.0, u1, -2), at(P1, r1, -hw * 0.86), at(mid, r2, -hw * 1.0), at(P2, r2, -hw * 0.9, u2, -12), at(P2, r2, -13, u2, 2),
    at(P2, r2, 13, u2, 2), at(P2, r2, hw * 0.92, u2, -12), at(mid, r2, hw * 1.0 + bel * 0.45), at(P1, r1, hw * 0.9 + bel), at(P0, r1, hw * 1.02 + bel * 0.3, u1, -2), at(P0, r1, 0, u1, 14),
  ];
  cel(c, (q) => blob(q, torso, 0.5), shirt, shirtS, O);
  // collar / buttons
  if (d.collar && !back) {
    const cp: V2[] = [at(P2, r2, -14, u2, 2), at(P2, r2, 0, u2, -26), at(P2, r2, 14, u2, 2)];
    fillShape(c, (q) => { q.moveTo(cp[0][0], cp[0][1]); q.lineTo(cp[1][0], cp[1][1]); q.lineTo(cp[2][0], cp[2][1]); q.closePath(); }, d.collar, true, 3.5);
    for (let i = 1; i < 4; i++) { const bp = at(P2, r2, view === "side" ? 14 + bel * 0.05 : 0, u2, -26 - i * 24); c.beginPath(); c.arc(bp[0], bp[1], 3, 0, TAU); c.fillStyle = INK; c.fill(); }
  }
  // pants over hips
  if (!d.female || d.skirt === undefined) {
    if (!(d.skirt && d.id === "karim") && d.id !== "shefali") {
      const belt = [0.6];
      const bB = at([lerp(P0[0], P1[0], belt[0]), lerp(P0[1], P1[1], belt[0])], r1, -hw * 0.94);
      const bF = at([lerp(P0[0], P1[0], belt[0]), lerp(P0[1], P1[1], belt[0])], r1, hw * 0.96 + bel * 0.75);
      const pp: V2[] = [at(P0, r1, -hw * 1.0, u1, -2), bB, bF, at(P0, r1, hw * 1.02 + bel * 0.3, u1, -2), at(P0, r1, 0, u1, 16)];
      cel(c, (q) => blob(q, pp, 0.3), pants, pantsS, O);
      c.beginPath(); c.moveTo(bB[0], bB[1]); c.lineTo(bF[0], bF[1]); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    }
  }
  // karim: apron (front), saree blouse etc.
  if (d.apron) {
    const apr: V2[] = [at(P2, r2, -8, u2, -14), at(mid, r2, -hw * 0.35), at(P1, r1, -hw * 0.7), at(P0, r1, -hw * 0.9, u1, 6), at(P0, r1, hw * 1.1 + bel * 0.5, u1, 6), at(P1, r1, hw * 0.95 + bel * 1.02), at(mid, r2, hw * 1.04 + bel * 0.5), at(P2, r2, hw * 0.55, u2, -14)];
    cel(c, (q) => blob(q, apr, 0.35), d.apron, shade(d.apron, 0.22), O);
    const pk = at(P1, r1, hw * 0.3 + bel * 0.4, u1, 8);
    c.beginPath(); rrect(c, pk[0] - 15, pk[1] - 6, 30, 26, 5); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke();
    c.beginPath(); c.moveTo(at(P2, r2, -8, u2, -14)[0], at(P2, r2, -8, u2, -14)[1]); c.lineTo(at(P2, r2, -14, u2, 1)[0], at(P2, r2, -14, u2, 1)[1]); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  }
  if (d.skirt && d.id === "dadu") {
    c.beginPath(); const a = at(P2, r2, 0, u2, -16), b = at(P0, r1, 0, u1, 8); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineWidth = 3; c.strokeStyle = shade(d.shirt, 0.6); c.stroke();
  }
  if (d.id === "shefali") {
    // saree: crimson blouse + gold border sash diagonal
    c.beginPath(); const a = at(P2, r2, -hw * 0.7, u2, -14), b = at(P0, r1, hw * 0.9, u1, 6); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineWidth = 9; c.strokeStyle = "#f2c14e"; c.stroke();
    c.beginPath(); const e1 = at(P1, r1, 0, u1, 0); c.arc(e1[0] + 6, e1[1] - 6, 2.5, 0, TAU); c.fillStyle = INK; c.fill();
  }

  /* ---- neck ---- */
  const nb: V2 = at(P2, r2, 0, u2, -8);
  const hc = sk.headC;
  cel(c, (q) => capsule(q, nb[0], nb[1], lerp(nb[0], hc[0], 0.55), lerp(nb[1], hc[1], 0.55), 20, 18), back ? skin : skin, skinS, O);
  if (d.gamchha) {
    const gx = nb[0], gy = nb[1] - 4;
    cel(c, (q) => { q.moveTo(gx - 28, gy - 6); q.quadraticCurveTo(gx, gy + 26, gx + 30, gy - 6); q.lineTo(gx + 28, gy + 10); q.quadraticCurveTo(gx, gy + 44, gx - 28, gy + 10); q.closePath(); }, d.gamchha, shade(d.gamchha), O);
    const tx = gx + 22, ty = gy + 22;
    cel(c, (q) => blob(q, [[tx - 8, ty], [tx + 10, ty + 4], [tx + 14 + info.sec.cx * 1.4, ty + 70], [tx - 2 + info.sec.cx * 1.8, ty + 84], [tx - 12 + info.sec.cx * 1.2, ty + 40]], 0.4), d.gamchha, shade(d.gamchha), O);
  }

  /* ---- head ---- */
  headLocal(() => {
    const lvh = rotv(lv, -sk.headAng);
    drawHead(c, d, face, view, p.turn, { ...O, lv: lvh, lw: 5 / Math.max(0.7, s) }, info);
  });

  /* ---- saree anchal over near shoulder ---- */
  if (d.anchal && d.id === "shefali") {
    const ax = sk.shA[0] - 8, ay = sk.shA[1] - 6;
    cel(c, (q) => blob(q, [[ax - 6, ay - 4], [ax + 22, ay + 4], [ax + 30 + info.sec.cx * 0.9, ay + 90], [ax + 18 + info.sec.cx * 1.3, ay + 150], [ax - 14 + info.sec.cx, ay + 110], [ax - 20, ay + 40]], 0.45), "#d4204a", shade("#d4204a"), O);
    c.beginPath(); c.moveTo(ax - 16 + info.sec.cx * 1.3, ay + 118); c.quadraticCurveTo(ax + 4 + info.sec.cx * 1.4, ay + 154, ax + 22 + info.sec.cx * 1.3, ay + 142); c.lineWidth = 7; c.strokeStyle = "#f2c14e"; c.stroke();
  }

  /* ---- near arm ---- */
  drawArm(c, d, sk, p, "A", O, shirt, shirtS, skin, skin, sleeveLong, false, info);
  c.restore();
}

function drawArm(c: Ctx, d: Design, sk: Skel, p: PoseP, which: "A" | "B", O: { lv: { x: number; y: number }; lw: number }, shirt: string, shirtS: string, skin: string, armSkin: string, sleeveLong: boolean, far: boolean, info: DrawCtxInfo) {
  const sh = which === "A" ? sk.shA : sk.shB;
  const el = which === "A" ? sk.elA : sk.elB;
  const wr = which === "A" ? sk.wrA : sk.wrB;
  const ha = which === "A" ? sk.haA : sk.haB;
  const th = which === "A" ? sk.thA : sk.thB;
  const shp = far ? mix(shirt, "#2a1840", 0.2) : shirt;
  const shpS = far ? mix(shirtS, "#2a1840", 0.12) : shirtS;
  const skinS = skinShade(armSkin);
  const mx = lerp(sh[0], el[0], 0.62), my = lerp(sh[1], el[1], 0.62);
  // upper arm skin then sleeve on top
  cel(c, (q) => capsule(q, sh[0], sh[1], el[0], el[1], 19, 16), armSkin, skinS, O);
  cel(c, (q) => capsule(q, sh[0], sh[1], sleeveLong ? el[0] : mx, sleeveLong ? el[1] : my, 21, sleeveLong ? 17 : 19.5), shp, shpS, O);
  // forearm
  cel(c, (q) => capsule(q, el[0], el[1], wr[0], wr[1], 15, 12.5), armSkin, skinS, O);
  if (sleeveLong) {
    cel(c, (q) => capsule(q, el[0], el[1], lerp(el[0], wr[0], 0.7), lerp(el[1], wr[1], 0.7), 17, 15), shp, shpS, O);
  }
  if (d.female) { // bangles
    c.beginPath(); c.arc(wr[0], wr[1], 12.5, 0, TAU); c.lineWidth = 4; c.strokeStyle = "#f2c14e"; c.stroke();
  }
  const prop = which === "A" ? p.propA : p.propB;
  const shape = which === "A" ? p.handA : p.handB;
  if (prop && far) drawProp(c, prop, ha, th, info, O);
  drawHand(c, ha[0], ha[1], th, shape, armSkin, O);
  if (prop && !far) drawProp(c, prop, ha, th, info, O);
}

function drawHand(c: Ctx, x: number, y: number, th: number, shape: HandShape, skin: string, O: { lv: { x: number; y: number }; lw: number }) {
  c.save();
  c.translate(x, y);
  c.rotate(-th);
  const lv = rotv(O.lv, th);
  const oo = { ...O, lv, depth: 7, lw: 4 };
  const sS = skinShade(skin);
  const fing = (x0: number, y0: number, x1: number, y1: number, w = 5.6) => cel(c, (q) => capsule(q, x0, y0, x1, y1, w, w * 0.9), skin, sS, { ...oo, noShade: true });
  if (shape === "open" || shape === "flat") {
    const fan = shape === "open" ? 0.3 : 0.1;
    for (let i = 0; i < 4; i++) {
      const a = (i - 1.5) * fan;
      fing(Math.sin(a) * 6 + (i - 1.5) * 6, 8, Math.sin(a) * 30 + (i - 1.5) * 6.5, 10 + Math.cos(a) * 22 + (i === 1 || i === 2 ? 4 : 0));
    }
    fing(-12, 2, shape === "open" ? -29 : -22, 16, 6.4);
    cel(c, (q) => ell(q, 0, 6, 15, 14), skin, sS, oo);
  } else if (shape === "point") {
    fing(6, 12, 8, 46, 5.4);
    cel(c, (q) => rrect(q, -15, -8, 30, 28, 11), skin, sS, oo);
    fing(-12, 4, 6, 12, 6);
  } else if (shape === "fist" || shape === "grip") {
    cel(c, (q) => rrect(q, -16, -8, 32, 30, 11), skin, sS, oo);
    c.beginPath(); for (const fx of [-7, 0, 7]) { c.moveTo(fx, 12); c.lineTo(fx, 20); } c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    fing(-13, 4, 9, 9, 6);
  } else if (shape === "thumb") {
    cel(c, (q) => rrect(q, -15, -8, 30, 28, 11), skin, sS, oo);
    fing(-8, 0, -10, -26, 6.4);
  } else {
    cel(c, (q) => rrect(q, -13, -8, 26, 30, 10), skin, sS, oo);
    c.beginPath(); for (const fx of [-4, 2, 8]) { c.moveTo(fx, 14); c.lineTo(fx, 22); } c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
    fing(-12, 2, -9, 18, 5.4);
  }
  c.restore();
}

export function drawMomo(c: Ctx, x: number, y: number, bite: boolean, r = 15, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const pts: [number, number][] = bite
    ? [[-r, 4], [-r * 0.8, -r * 0.7], [-r * 0.1, -r * 1.05], [r * 0.2, -r * 0.55], [r * 0.5, -r * 0.1], [r * 0.5, r * 0.3], [r * 0.1, r * 0.5], [-r * 0.5, r * 0.6]]
    : [[-r, 4], [-r * 0.8, -r * 0.7], [-r * 0.1, -r * 1.05], [r * 0.7, -r * 0.7], [r * 1.0, 4], [r * 0.7, r * 0.5], [0, r * 0.65], [-r * 0.7, r * 0.5]];
  fillShape(c, (q) => blob(q, pts, 0.5), "#fbf6ea", true, 3.5);
  c.beginPath();
  for (let i = -1; i <= 1; i++) { c.moveTo(i * r * 0.3, -r * 0.95 + Math.abs(i) * 4); c.lineTo(i * r * 0.5, -r * 0.2); }
  c.lineWidth = 2; c.strokeStyle = "#a89a7e"; c.stroke();
  c.restore();
}

function drawProp(c: Ctx, prop: string, ha: V2, th: number, info: DrawCtxInfo, O: { lv: { x: number; y: number }; lw: number }) {
  const dx = Math.sin(th), dy = Math.cos(th);
  if (prop === "plate") {
    c.save(); c.translate(ha[0] + dx * 6, ha[1] + dy * 6 - 4);
    fillShape(c, (q) => ell(q, 0, 8, 58, 11), "#f1f5f9", true, 4);
    fillShape(c, (q) => ell(q, 0, 4, 44, 7), "#d9e2ec", false);
    [-26, -6, 14, 32].forEach((px, i) => drawMomo(c, px, -4 - (i % 2) * 3, false, 13));
    c.restore();
  } else if (prop === "momo" || prop === "momoBite" || prop === "momoHair") {
    const mx = ha[0] + dx * 18 + 8, my = ha[1] + dy * 18 - 14;
    drawMomo(c, mx, my, prop !== "momo", 16);
    if (prop === "momoHair") {
      // long hair strand hangs with gravity, swaying
      const pts: [number, number][] = [[mx + 6, my + 4]];
      for (let i = 1; i <= 12; i++) {
        const sw = Math.sin(info.t * 3.1 + i * 0.5) * (i * 0.9) + info.sec.cx * 0.3 * i * 0.2;
        pts.push([pts[i - 1][0] + sw * 0.18 + 0.4 * i * 0.2, pts[i - 1][1] + 11.5]);
      }
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      c.lineWidth = 3.2; c.strokeStyle = "#0e0a12"; c.lineCap = "round"; c.stroke();
    }
  } else if (prop === "phone") {
    c.save(); c.translate(ha[0] + dx * 10, ha[1] + dy * 10); c.rotate(-th + 0.1);
    fillShape(c, (q) => rrect(q, -11, -26, 22, 46, 5), "#2a2a3a", true, 3.5);
    fillShape(c, (q) => rrect(q, -8, -22, 16, 36, 3), "#7fd7ff", false);
    c.restore();
  } else if (prop === "fan") {
    c.save(); c.translate(ha[0], ha[1]); c.rotate(-th + Math.sin(info.t * 8) * 0.18 - 0.6);
    fillShape(c, (q) => { q.moveTo(0, 0); q.arc(0, -4, 46, -Math.PI * 0.95, -Math.PI * 0.05); q.closePath(); }, "#ff8fb1", true, 3.5);
    c.restore();
  } else if (prop === "bag") {
    c.save(); c.translate(ha[0], ha[1] + 8);
    c.rotate(Math.sin(info.t * 2 + info.seed) * 0.08 - info.sec.cx * 0.01);
    fillShape(c, (q) => rrect(q, -20, 6, 40, 48, 6), "#e9a23b", true, 3.5);
    c.beginPath(); c.moveTo(-10, 6); c.quadraticCurveTo(0, -14, 10, 6); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    c.restore();
  }
  void O;
}

/* ---------------- HEAD ---------------- */
function drawHead(c: Ctx, d: Design, f: Face, view: View, turn: number, O: { lv: { x: number; y: number }; lw: number }, info: DrawCtxInfo) {
  const front = view === "front";
  const back = view === "back";
  const t = info.t;
  const trem = f.tremble * 1.6;
  if (trem > 0.05) c.translate(noise1(t * 40) * trem, noise1(t * 37 + 5) * trem);
  const fc = front ? 0 : clamp(18 + (turn - 0.3) * 22, -8, 34);
  const jawOpen = info.mouth ? info.mouth.o * info.mouth.loud * 8 : f.mo * 8;
  const skinCol = mix(mix(d.skin, "#e9d9a8", f.pale * 0.45), "#e0545a", clamp(f.blush, 0, 1) * 0.22 + clamp(f.vein, 0, 1) * 0.1);
  const skinS = skinShade(skinCol);
  const jw = jawOpen;
  // hair back (bun / long handled outside)
  const hairC = d.hair;
  const hsx = info.sec.hx, hsy = info.sec.hy;
  if (d.hairStyle === "bun" && !front) {
    cel(c, (q) => ell(q, -52 + hsx * 0.4, -52 + hsy * 0.4, 24, 22), hairC, shade(hairC, 0.45), O);
  }
  if (d.hairStyle === "bandana") {
    cel(c, (q) => blob(q, [[-52, -26], [-92 + hsx, -10], [-100 + hsx * 1.4, 16 + hsy], [-70, 10]], 0.4), "#d92f2f", shade("#d92f2f"), O);
    cel(c, (q) => blob(q, [[-52, -22], [-86 + hsx * 1.2, 22 + hsy * 2], [-96 + hsx * 1.6, 50 + hsy * 2], [-64, 20]], 0.4), "#d92f2f", shade("#d92f2f"), O);
  }
  const headPts: [number, number][] = [[-60, -2], [-56, -42], [-24, -66], [26, -64], [55, -34], [60, 6], [54, 36], [26, 60 + jw], [-14, 64 + jw], [-46, 42 + jw * 0.6]];
  if (front) { headPts[5] = [58, 8]; headPts[4] = [56, -36]; headPts[0] = [-58, 8]; headPts[1] = [-56, -38]; headPts[3] = [24, -64]; headPts[2] = [-24, -64]; headPts[6] = [50, 38]; headPts[9] = [-50, 38]; headPts[7] = [24, 60 + jw]; headPts[8] = [-24, 60 + jw]; }
  const headPath: PathFn = (q) => blob(q, headPts, 0.5);
  // ear (far side hidden); near ear at back
  if (!front) cel(c, (q) => ell(q, -52, 8, 11, 15), skinCol, skinS, { ...O, noShade: true });
  else { cel(c, (q) => ell(q, -62, 6, 10, 15), skinCol, skinS, { ...O, noShade: true }); cel(c, (q) => ell(q, 62, 6, 10, 15), skinCol, skinS, { ...O, noShade: true }); }
  cel(c, headPath, skinCol, skinS, { ...O, depth: 15 });
  if (d.earring && !back) { c.beginPath(); c.arc(-52, 28, 4.5, 0, TAU); c.fillStyle = "#f2c14e"; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); }
  // beard (back to chin)
  if (d.beard && !back) {
    const bj = jw;
    cel(c, (q) => blob(q, [[-56, 10], [-50, 44 + bj], [-20, 84 + bj * 1.2 + info.sec.hy * 0.3], [14, 98 + bj * 1.3 + info.sec.hy * 0.5], [46, 74 + bj], [58, 30], [40, 36], [10, 30], [-20, 34]], 0.45), d.beard, shade(d.beard, 0.28), O);
  }
  if (back) {
    // back of head fully covered by hair
    if (d.hairStyle === "bald") { /* stays skin */ }
    else cel(c, (q) => blob(q, [[-62, -2], [-58, -46], [-24, -70], [26, -68], [58, -38], [62, 6], [54, 38], [20, 54], [-16, 56], [-48, 40]], 0.5), hairC, shade(hairC, 0.4), O);
    if (d.hairStyle === "long") cel(c, (q) => blob(q, [[-52, 20], [-50, 100], [-24, 190 + hsy], [16, 196 + hsy], [48, 100], [50, 20]], 0.45), hairC, shade(hairC, 0.4), O);
    if (d.hairStyle === "bandana") { c.fillStyle = "#d92f2f"; c.fillRect(-60, -34, 120, 22); }
    if (d.cap) cel(c, (q) => blob(q, [[-58, -20], [-50, -66], [0, -84], [52, -66], [58, -20], [0, -12]], 0.5), d.cap, shade(d.cap, 0.2), O);
    return;
  }
  /* face */
  const es = front ? 1 : 0.8;
  const ex1 = fc - 24 * es, ex2 = fc + 24 * es;
  const ey = -2 + (f.eoL > 1.1 ? -2 : 0);
  const sz1 = front ? 1 : 1, sz2 = front ? 1 : 0.86;
  const blinkL = 1, blinkR = 1;
  void blinkL; void blinkR;
  // cheeks / blush
  if (f.blush > 0.03) {
    c.save();
    c.globalAlpha *= clamp(f.blush, 0, 1) * 0.6;
    c.fillStyle = "#ff6f8a";
    c.beginPath(); ell(c, ex1 - 2, 26, 15, 8); c.fill();
    c.beginPath(); ell(c, ex2 + 6, 26, 13 * sz2, 8); c.fill();
    c.restore();
  }
  // nose
  const nx = fc + (front ? 0 : 32);
  if (front) {
    c.beginPath(); c.moveTo(nx - 7, 16); c.quadraticCurveTo(nx, 24, nx + 7, 16); c.lineWidth = O.lw * 0.8; c.strokeStyle = INK; c.lineCap = "round"; c.stroke();
  } else {
    cel(c, (q) => blob(q, [[nx - 8, -4], [nx + 4, 2], [nx + 12, 16], [nx + 4, 22], [nx - 8, 20]], 0.5), skinCol, skinS, { ...O, noShade: true, lw: O.lw * 0.9 });
    // cover the back stroke of nose with skin
    c.beginPath(); c.moveTo(nx - 9, -2); c.lineTo(nx - 9, 19); c.lineWidth = O.lw * 1.3; c.strokeStyle = skinCol; c.stroke();
  }
  if (f.nose > 0.1) {
    c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(nx - 20 + i * 5, -4 + i * 2); c.lineTo(nx - 8 + i * 4, 0 + i * 1); } c.lineWidth = 2.8; c.strokeStyle = INK; c.globalAlpha *= clamp(f.nose, 0, 1); c.stroke(); c.globalAlpha = 1 * (info.alpha ?? 1);
  }
  // eyes
  const blinkK = info.blink ?? 0;
  drawEye(c, ex1, ey, 17 * sz1, 20, f.eoL * (1 - blinkK), f.sqL, f.hap, f, 1, d, skinCol, O, info, front ? -1 : 1);
  drawEye(c, ex2, ey, 17 * sz2, 20 * (0.5 + 0.5 * sz2) + 1, f.eoR * (1 - blinkK), f.sqR, f.hap, f, -1, d, skinCol, O, info, front ? 1 : 0);
  // mouth
  const mx = front ? 0 : fc + 12;
  const my = 40 + jw * 0.4;
  drawMouth(c, mx, my, f, info, O, d, front);
  // stubble
  if (d.stubble) {
    c.fillStyle = "rgba(30,20,30,.28)";
    c.beginPath(); blob(c, [[-40, 40], [-10, 30], [30, 32], [54, 36], [26, 60 + jw], [-14, 64 + jw], [-44, 44]], 0.5); c.fill();
  }
  // glasses
  if (d.glasses) {
    c.lineWidth = O.lw * 0.95; c.strokeStyle = INK;
    for (const ex of [ex1, ex2]) {
      c.beginPath(); ell(c, ex, ey + 1, 21, d.glasses === "dark" ? 17 : 21);
      if (d.glasses === "dark") { c.fillStyle = "#14121c"; c.fill(); }
      c.stroke();
      if (d.glasses === "dark") { c.beginPath(); c.moveTo(ex - 10, ey - 7); c.lineTo(ex - 2, ey - 10); c.lineWidth = 3; c.strokeStyle = "#8a8aa0"; c.stroke(); c.lineWidth = O.lw * 0.95; c.strokeStyle = INK; }
    }
    c.beginPath(); c.moveTo(ex1 + 21, ey); c.lineTo(ex2 - 21, ey); c.stroke();
    c.beginPath(); c.moveTo(ex1 - 21, ey); c.lineTo(-58, ey - 4); c.stroke();
  }
  /* hair front */
  drawHairFront(c, d, front, hsx, hsy, O, info, fc);
  // bindi
  if (d.bindi) { c.beginPath(); c.arc(fc + 4, -30, 5, 0, TAU); c.fillStyle = "#d4204a"; c.fill(); }
  // brows (on top of hair)
  const mn = info.micro?.brow ?? 0;
  drawBrow(c, ex1, ey, f.bL + mn, f.baL, 1, d, O, front ? -1 : 1);
  drawBrow(c, ex2, ey, f.bR - mn, f.baR, -1, d, O, front ? 1 : 0);
  // hat / cap
  drawHeadgear(c, d, O, info);
  // vein
  if (f.vein > 0.2) {
    const k = f.vein * (1 + Math.sin(t * 14) * 0.1);
    c.save(); c.translate(fc - 30, -48); c.lineWidth = 4; c.strokeStyle = "#e0262d"; c.lineCap = "round";
    c.beginPath(); c.moveTo(-8 * k, -4 * k); c.quadraticCurveTo(0, 0, -4 * k, 8 * k); c.moveTo(-10 * k, 5 * k); c.quadraticCurveTo(0, 0, 8 * k, -6 * k); c.stroke(); c.restore();
  }
  // sweat
  if (f.sweat > 0.1) {
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.9 + i * 0.37 + info.seed) % 1;
      const sx = 56 + i * 12 - ph * 14, sy = -44 + i * 22 + ph * ph * 40;
      c.save(); c.globalAlpha *= clamp(f.sweat * 1.4, 0, 1) * (1 - ph * 0.7);
      fillShape(c, (q) => { q.moveTo(sx, sy - 11); q.quadraticCurveTo(sx + 9, sy + 2, sx, sy + 8); q.quadraticCurveTo(sx - 9, sy + 2, sx, sy - 11); }, "#bfe9ff", true, 2.6);
      c.restore();
    }
  }
}

function drawHairFront(c: Ctx, d: Design, front: boolean, hsx: number, hsy: number, O: { lv: { x: number; y: number }; lw: number }, info: DrawCtxInfo, fc: number) {
  const h = d.hair, hs = shade(h, 0.45);
  const j = (k: number): [number, number] => [hsx * k, hsy * k];
  const P = (x: number, y: number, k: number): [number, number] => [x + hsx * k, y + hsy * k];
  const st = d.hairStyle;
  if (st === "short" || st === "bun" || st === "long" || st === "white") {
    const side = front ? 0 : 1;
    const hairPts: [number, number][] = st === "white"
      ? [[-60, 14], [-62, -10], [-52, -20], [-44, 10], [-50, 24]]
      : [P(-62, 4, 0.2), P(-60, -44, 0.5), P(-24, -74, 1), P(26, -72, 1), P(54, -46, 0.7), P(48, -30, 0.5), P(14, -42 + side * 2, 0.4), P(-14, -38, 0.3), P(-44, -22, 0.2), P(-54, 8, 0.1)];
    if (st === "long") { hairPts[5] = P(40, -26, 0.5); hairPts[6] = P(20, -40, 0.4); hairPts[7] = P(2, -34, 0.3); }
    cel(c, (q) => blob(q, hairPts, 0.5), h, hs, O);
    void j;
  } else if (st === "spiky") {
    const base: [number, number][] = [P(-62, 2, 0.1), P(-62, -40, 0.4), P(-48, -74, 1.1), P(-30, -62, 0.8), P(-16, -92, 1.4), P(2, -66, 0.9), P(22, -94, 1.4), P(34, -62, 0.9), P(56, -80, 1.2), P(54, -34, 0.6), P(36, -30, 0.4), P(10, -42, 0.3), P(-22, -34, 0.2), P(-52, -20, 0.1)];
    cel(c, (q) => { q.moveTo(base[0][0], base[0][1]); for (let i = 1; i < base.length; i++) q.lineTo(base[i][0], base[i][1]); q.closePath(); }, h, hs, O);
  } else if (st === "bandana") {
    cel(c, (q) => blob(q, [P(-62, 0, 0.1), P(-60, -44, 0.5), P(-20, -72, 1), P(26, -70, 1), P(56, -42, 0.7), P(56, -34, 0.3), P(-56, -30, 0.1)], 0.5), h, hs, O);
    cel(c, (q) => blob(q, [[-61, -30], [-30, -42], [20, -44], [58, -34], [60, -16], [22, -26], [-30, -24], [-60, -12]], 0.4), "#d92f2f", shade("#d92f2f"), O);
  } else if (st === "bald") {
    // light sheen on the bald head (cel highlight) + side fringe
    c.beginPath(); c.moveTo(-36, -52); c.quadraticCurveTo(-14, -66, 8, -62); c.lineWidth = 6; c.strokeStyle = lite(d.skin, 0.55); c.lineCap = "round"; c.stroke();
  }
  if (st === "cap" || st === "tupi") { /* under-hair patch at back */
    cel(c, (q) => blob(q, [[-62, 2], [-60, -30], [-48, -34], [-44, -8], [-52, 14]], 0.4), h, hs, { ...O, noShade: true });
  }
  void info; void fc;
}

function drawHeadgear(c: Ctx, d: Design, O: { lv: { x: number; y: number }; lw: number }, info: DrawCtxInfo) {
  if (!d.cap) return;
  if (d.id === "karim") {
    // white topi with red band
    cel(c, (q) => blob(q, [[-60, -26], [-58, -66], [-20, -92 + info.sec.hy * 0.3], [30, -92 + info.sec.hy * 0.3], [60, -66], [60, -28], [0, -22]], 0.45), d.cap, shade(d.cap, 0.22), O);
    c.beginPath(); c.moveTo(-60, -36); c.quadraticCurveTo(0, -22, 60, -38); c.lineWidth = 12; c.strokeStyle = "#d6452f"; c.stroke();
    c.beginPath(); c.moveTo(-60, -42); c.quadraticCurveTo(0, -28, 60, -44); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
  } else {
    // narrator tupi (skull cap)
    cel(c, (q) => blob(q, [[-50, -30], [-40, -68], [0, -80], [42, -68], [50, -30], [0, -34]], 0.45), "#f6f6f6", shade("#f6f6f6", 0.2), O);
    c.beginPath(); c.moveTo(-36, -50); c.quadraticCurveTo(0, -60, 36, -50); c.lineWidth = 3; c.strokeStyle = "#2f9e6b"; c.stroke();
  }
}

function drawBrow(c: Ctx, ex: number, ey: number, h: number, a: number, innerDir: number, d: Design, O: { lv: { x: number; y: number }; lw: number }, mirror: number) {
  // innerDir: +1 -> inner end is toward +x (back eye); -1 inner toward -x
  const dir = mirror === 0 ? -1 : mirror === 1 ? -1 : 1;
  const id = innerDir === 1 ? 1 : -1;
  void dir;
  const by = ey - 33 - h * 17;
  const half = 15;
  const ix = ex + id * half, ox = ex - id * half;
  const iy = by - a * 10;
  const oy = by + a * 6;
  c.beginPath();
  c.moveTo(ox, oy);
  c.quadraticCurveTo(ex, Math.min(iy, oy) - 4 + Math.abs(a) * 0, ix, iy);
  c.lineWidth = 7.5 * d.brow;
  c.strokeStyle = d.id === "dadu" ? "#dcdcdc" : "#1c1426";
  c.lineCap = "round";
  c.stroke();
}

function drawEye(c: Ctx, ex: number, ey: number, ew: number, eh: number, open: number, sq: number, hap: number, f: Face, side: number, d: Design, skin: string, O: { lv: { x: number; y: number }; lw: number }, info: DrawCtxInfo, mir: number) {
  void side; void mir;
  const lw = O.lw;
  const o = clamp(open, 0, 1.45);
  if (hap > 0.55) {
    c.beginPath();
    c.moveTo(ex - ew, ey + 6);
    c.quadraticCurveTo(ex, ey - 22 * hap, ex + ew, ey + 6);
    c.lineWidth = lw * 1.9; c.strokeStyle = INK; c.lineCap = "round"; c.stroke();
    return;
  }
  const H = 2 * eh * Math.min(o, 1.35) * (1 - sq * 0.38);
  const cy = ey + sq * 4;
  if (H < 5) {
    c.beginPath();
    c.moveTo(ex - ew, cy - 1);
    c.quadraticCurveTo(ex, cy + 7, ex + ew, cy - 1);
    c.lineWidth = lw * 1.5; c.strokeStyle = INK; c.lineCap = "round"; c.stroke();
    return;
  }
  const ry = H / 2;
  c.save();
  c.beginPath(); ell(c, ex, cy, ew, ry); c.clip();
  c.fillStyle = "#ffffff"; c.fillRect(ex - ew - 2, cy - ry - 2, ew * 2 + 4, ry * 2 + 4);
  const pr = 10.5 * f.ps * (o > 1.1 ? 1 : 1);
  const gx = clamp(f.px, -1, 1) * ew * 0.42, gy = clamp(f.py, -1, 1) * ry * 0.45;
  const px = ex + gx, py = cy + gy;
  c.fillStyle = d.id === "shefali" ? "#2a1a14" : "#241a1e";
  c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
  c.fillStyle = "#4b3a3e"; c.beginPath(); c.arc(px, py + pr * 0.35, pr * 0.62, 0, Math.PI); c.fill();
  // catchlight follows the scene light
  const sh = clamp(f.shine, 0, 1.5);
  c.fillStyle = "#fff";
  const lx = O.lv.x * 4.2, ly = O.lv.y * 4.2;
  c.beginPath(); c.arc(px + lx, py + ly, 3.1 + sh * 1.8, 0, TAU); c.fill();
  if (sh > 0.9) { c.beginPath(); c.arc(px - lx * 0.8, py - ly * 0.8 + 2, 1.8, 0, TAU); c.fill(); }
  // wet tear line
  if (f.tear > 0.2) {
    c.fillStyle = "rgba(150,214,255,.8)";
    c.beginPath(); ell(c, ex, cy + ry - 2, ew, 4 + f.tear * 3); c.fill();
  }
  c.restore();
  // eyelids: upper lid cover drawn as skin when half-closed (sq / low open)
  if (o < 0.98) {
    c.save();
    c.beginPath(); ell(c, ex, cy, ew + 1, ry + 1); c.clip();
    const cover = (1 - o) * 2 * eh * 0.55 + sq * 6;
    c.fillStyle = skin;
    c.fillRect(ex - ew - 4, cy - ry - 4, ew * 2 + 8, cover + 4 - (ry * 0));
    c.restore();
    c.beginPath(); c.moveTo(ex - ew, cy - ry + cover); c.quadraticCurveTo(ex, cy - ry + cover - 3, ex + ew, cy - ry + cover); c.lineWidth = lw * 1.4; c.strokeStyle = INK; c.lineCap = "round"; c.stroke();
  } else {
    c.beginPath(); c.moveTo(ex - ew, cy - 2); c.quadraticCurveTo(ex, cy - ry * 2 + 1, ex + ew, cy - 2); c.lineWidth = lw * 1.35; c.strokeStyle = INK; c.lineCap = "round"; c.stroke();
  }
  // lower lid squint
  if (sq > 0.1) {
    c.beginPath(); c.moveTo(ex - ew * 0.9, cy + ry - sq * 3); c.quadraticCurveTo(ex, cy + ry + 3 - sq * 6, ex + ew * 0.9, cy + ry - sq * 3); c.lineWidth = lw * 0.8; c.strokeStyle = INK; c.stroke();
  }
  c.beginPath(); ell(c, ex, cy, ew, ry); c.lineWidth = lw * 0.8; c.strokeStyle = INK; c.stroke();
  // tear drop falling along the cheek
  if (f.tear > 0.55) {
    const ph = (info.t * 0.7 + (ex > 0 ? 0.5 : 0)) % 1;
    const dy = ph * ph * 62 + 4;
    c.save(); c.globalAlpha *= clamp((f.tear - 0.5) * 3, 0, 1) * (1 - ph * ph);
    fillShape(c, (q) => { q.moveTo(ex + 2, cy + ry + dy - 10); q.quadraticCurveTo(ex + 11, cy + ry + dy + 4, ex + 2, cy + ry + dy + 8); q.quadraticCurveTo(ex - 7, cy + ry + dy + 4, ex + 2, cy + ry + dy - 10); }, "#8fd6ff", true, 2.4);
    c.restore();
  }
}

function drawMouth(c: Ctx, mx: number, my: number, f: Face, info: DrawCtxInfo, O: { lv: { x: number; y: number }; lw: number }, d: Design, front: boolean) {
  const lip = info.mouth;
  let open = f.mo;
  let wide = f.mw;
  let teeth = f.teeth;
  let press = f.press;
  let smile = f.ms;
  if (lip) {
    const L = lip.loud;
    open = Math.max(f.mo * 0.35, lip.o * L * (0.85 + f.mo * 0.5));
    wide = f.mw + lip.w * 0.85;
    if (lip.m > 0.5) { open = 0; press = Math.max(press, lip.m); }
    teeth = Math.max(teeth, open > 0.3 ? 0.35 : 0);
    if (lip.w < -0.4) smile *= 0.4;
  }
  if (f.tremble > 0.1) open += Math.sin(info.t * 55) * 0.04 * f.tremble;
  open = clamp(open, 0, 1.15);
  const lipW = O.lw * 0.95;
  const hw = clamp(17 + wide * 9, 8, 30);
  const sL = smile + f.msL, sR = smile + f.msR;
  const cLx = mx - hw, cRx = mx + hw;
  const cLy = my - sL * 8 * (front ? 1 : 1), cRy = my - sR * 8;
  const midY = my + (sL + sR) * 0.5 * 7;
  // moustache position helper
  const stache = () => {
    if (!d.mustache) return;
    const col = d.mustache === "thin" ? d.hair : d.hair;
    const th = d.mustache === "thin" ? 5 : d.mustache === "thick" ? 11 : 14;
    const yy = my - 15 - open * 3 - (f.nose > 0.3 ? 3 : 0);
    const w = hw + (d.mustache === "thin" ? 6 : 14);
    c.beginPath();
    if (d.mustache === "thick") {
      c.moveTo(mx - w - 6, yy + 10 - (sL * 6)); c.quadraticCurveTo(mx - w * 0.5, yy + 6, mx, yy - 2); c.quadraticCurveTo(mx + w * 0.5, yy + 6, mx + w + 4, yy + 10 - sR * 6);
    } else {
      c.moveTo(mx - w, yy + 5 - sL * 4); c.quadraticCurveTo(mx - w * 0.4, yy + 2, mx, yy - 1); c.quadraticCurveTo(mx + w * 0.4, yy + 2, mx + w, yy + 5 - sR * 4);
    }
    c.lineWidth = th; c.strokeStyle = col; c.lineCap = "round"; c.stroke();
    if (d.mustache !== "thin") { c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); }
  };
  if (open < 0.05) {
    c.beginPath();
    c.moveTo(cLx, cLy);
    c.quadraticCurveTo(mx, midY + (press > 0.5 ? 0 : 2), cRx, cRy);
    c.lineWidth = lipW * (1 + press * 0.3); c.strokeStyle = INK; c.lineCap = "round"; c.stroke();
    if (teeth > 0.5) { // clenched teeth grin
      const th = 11 * teeth;
      c.save();
      c.beginPath(); c.moveTo(cLx, cLy - 1); c.quadraticCurveTo(mx, midY - 2, cRx, cRy - 1); c.quadraticCurveTo(mx, midY + th + 2, cLx, cLy - 1); c.closePath();
      c.fillStyle = "#fff"; c.fill(); c.lineWidth = lipW; c.stroke();
      c.beginPath(); c.moveTo(mx, midY - 1); c.lineTo(mx, midY + th - 1); c.lineWidth = 2; c.stroke();
      c.restore();
    }
    if (f.bite > 0.3) { c.fillStyle = "#fff"; c.fillRect(mx - 8, midY - 1, 16, 7); c.strokeRect(mx - 8, midY - 1, 16, 7); }
    stache();
    return;
  }
  const depth = open * 36 + 2;
  const up = (cLy + cRy) / 2 - 3;
  const lowY = my + depth + (sL + sR) * 2;
  c.save();
  const mouthPath: PathFn = (q) => {
    q.moveTo(cLx, cLy);
    q.quadraticCurveTo(mx, up - 2, cRx, cRy);
    q.quadraticCurveTo(mx + hw * 0.2, lowY + 8, mx, lowY + 6);
    q.quadraticCurveTo(mx - hw * 0.2, lowY + 8, cLx, cLy);
  };
  c.beginPath(); mouthPath(c); c.fillStyle = "#4a1220"; c.fill();
  c.clip();
  if (f.tongue > 0.05 || open > 0.35) {
    c.fillStyle = "#ff7a8e"; c.beginPath(); ell(c, mx + 2, lowY + 4 - f.tongue * 4, hw * 0.62, 10 + f.tongue * 8); c.fill();
  }
  const tTop = clamp(Math.max(teeth, open > 0.28 ? 0.3 : 0), 0, 1);
  if (tTop > 0.05) { c.fillStyle = "#fff"; c.fillRect(mx - hw - 2, up - 3, hw * 2 + 4, 6 + tTop * 11); c.fillStyle = INK; c.fillRect(mx - 1, up - 3, 2, 6 + tTop * 11); }
  if (teeth > 0.8 && open > 0.25) { c.fillStyle = "#fff"; c.fillRect(mx - hw * 0.8, lowY - 6, hw * 1.6, 10); }
  c.restore();
  c.beginPath(); mouthPath(c); c.lineWidth = lipW; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
  stache();
}
