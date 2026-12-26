import { clamp, lerp, sstep, wob } from "./util";
import { ANK, CharDef, Foot, HandT, Pose } from "./rig";

// ───────────── hands ─────────────
export const mkHand = (o: Partial<HandT> = {}): HandT => ({ x: -2, y: 188, curl: 0.35, point: 0, thumb: 0.15, spread: 0, rot: 0, eb: 1, ...o });
export const HAND = {
  rest: mkHand(),
  relaxed: mkHand({ x: 4, y: 176, curl: 0.45 }),
  fist: mkHand({ curl: 1, thumb: 0 }),
  open: mkHand({ x: 120, y: 48, curl: 0, spread: 1, thumb: 0.5 }),
  hipFist: mkHand({ x: 62, y: 96, curl: 1, thumb: 0, eb: 1 }),
};

// ───────────── gaits ─────────────
export interface Gait {
  S: number; // half stride
  duty: number; // fraction of cycle foot is planted
  lift: number;
  bob: number;
  lean: number;
  armAmp: number;
  armY: number;
  armLift: number;
  hSpread: number;
  headBob: number;
}
export const WALK: Gait = { S: 100, duty: 0.62, lift: 46, bob: 13, lean: 0.06, armAmp: 62, armY: 184, armLift: 0.2, hSpread: 0.4, headBob: 0.02 };
export const STRUT: Gait = { S: 96, duty: 0.64, lift: 40, bob: 17, lean: -0.05, armAmp: 70, armY: 176, armLift: 0.25, hSpread: 0.6, headBob: 0.03 };
export const SLOW: Gait = { S: 70, duty: 0.66, lift: 34, bob: 9, lean: 0.12, armAmp: 28, armY: 192, armLift: 0.1, hSpread: 0.2, headBob: 0.02 };
export const RUN: Gait = { S: 118, duty: 0.38, lift: 95, bob: 30, lean: 0.3, armAmp: 95, armY: 108, armLift: 0.65, hSpread: 0.9, headBob: 0.03 };

/** cycles of travel per pixel = duty / (2S) so planted feet never slide */
export const cycleLen = (g: Gait, leg: number) => (2 * g.S * leg) / g.duty;

function footCycle(u: number, g: Gait, leg: number): Foot {
  u = ((u % 1) + 1) % 1;
  const S = g.S * leg;
  if (u < g.duty) {
    const s = u / g.duty;
    const heel = clamp(1 - s * 6);
    const toe = clamp((s - 0.7) / 0.3);
    return { x: S - 2 * S * s, y: -ANK, a: -0.32 * heel * (g.duty > 0.5 ? 1 : 0.5) + toe * toe * 0.75 };
  }
  const s = (u - g.duty) / (1 - g.duty);
  const e = s < 0.5 ? 2 * s * s : 1 - 2 * (1 - s) * (1 - s);
  const lift = Math.sin(Math.PI * Math.pow(s, 0.8)) * g.lift * leg;
  return { x: -S + 2 * S * e, y: -ANK - lift, a: lerp(0.7, -0.3, sstep(s * 1.4)) };
}

export interface Loco {
  h: number;
  lean: number;
  fL: Foot;
  fR: Foot;
  hL: HandT;
  hR: HandT;
  headTilt: number;
  nrm: number;
}

export function gaitPose(phase: number, g: Gait, leg: number, t: number): Loco {
  const fL = footCycle(phase, g, leg);
  const fR = footCycle(phase + 0.5, g, leg);
  const hMax = ANK + 262 * leg;
  const pc = g.duty > 0.5 ? 0 : g.duty / 2;
  const h = hMax - g.bob * (0.5 + 0.5 * Math.cos(4 * Math.PI * (phase - pc))) * leg;
  const S = g.S * leg;
  const nrm = fL.x / S;
  const running = g.duty < 0.5;
  const hl = -nrm * g.armAmp;
  const hr = nrm * g.armAmp;
  const lift = (x: number) => (running ? 0 : 0) + Math.max(0, x) * g.armLift * 0.35;
  const hL: HandT = { x: hl + (running ? 70 : 0), y: g.armY - lift(hl) - (running ? Math.abs(hl) * 0.25 : 0), curl: running ? 1 : 0.4, point: 0, thumb: 0.1, spread: 0, rot: 0, eb: 1 };
  const hR: HandT = { ...hL, x: hr + (running ? 70 : 0), y: g.armY - lift(hr) - (running ? Math.abs(hr) * 0.25 : 0) };
  return {
    h,
    lean: g.lean + Math.cos(4 * Math.PI * (phase - pc)) * 0.012,
    fL,
    fR,
    hL,
    hR,
    headTilt: Math.sin(2 * Math.PI * phase) * g.headBob + wob(t, 3) * 0.01,
    nrm,
  };
}

export interface Idle extends Loco {
  dx: number;
}

/** alive idle: breathing, weight shift (feet stay planted), tiny sway */
export function idleLoco(t: number, leg: number, view: "side" | "front", seed = 0): Idle {
  const ws = Math.sin(t * 0.55 + seed * 6.3);
  const dx = ws * 5 * (view === "side" ? 1 : 0.4);
  const base = view === "side" ? [24, -20] : [-34, 34];
  const h = ANK + 268 * leg - Math.abs(ws) * 3 + Math.sin(t * 1.9 + seed) * 0.8;
  const fL: Foot = { x: base[0] - dx, y: -ANK, a: -0.04 };
  const fR: Foot = { x: base[1] - dx, y: -ANK, a: 0.02 };
  const sw = Math.sin(t * 1.3 + seed) * 4 + wob(t, seed) * 3;
  const fr = view === "front";
  const hL = mkHand({ x: (fr ? -22 : 6) + sw * 0.5, y: 184 + Math.sin(t * 1.9 + seed) * 1.5, curl: 0.45 });
  const hR = mkHand({ x: (fr ? 22 : 2) - sw * 0.5, y: 186, curl: 0.45 });
  return { h, lean: 0.01 + Math.sin(t * 0.8 + seed) * 0.012, fL, fR, hL, hR, headTilt: wob(t, seed + 1) * 0.025, nrm: 0, dx };
}

export function blendLoco(a: Loco, b: Loco, w: number): Loco {
  const f = (x: Foot, y: Foot): Foot => ({ x: lerp(x.x, y.x, w), y: lerp(x.y, y.y, w), a: lerp(x.a, y.a, w) });
  const hd = (x: HandT, y: HandT): HandT => ({
    x: lerp(x.x, y.x, w), y: lerp(x.y, y.y, w), curl: lerp(x.curl, y.curl, w), point: lerp(x.point, y.point, w),
    thumb: lerp(x.thumb, y.thumb, w), spread: lerp(x.spread, y.spread, w), rot: lerp(x.rot, y.rot, w), eb: y.eb,
  });
  return {
    h: lerp(a.h, b.h, w), lean: lerp(a.lean, b.lean, w), fL: f(a.fL, b.fL), fR: f(a.fR, b.fR),
    hL: hd(a.hL, b.hL), hR: hd(a.hR, b.hR), headTilt: lerp(a.headTilt, b.headTilt, w), nrm: lerp(a.nrm, b.nrm, w),
  };
}

export function blendHand(a: HandT, b: HandT, w: number): HandT {
  return {
    x: lerp(a.x, b.x, w), y: lerp(a.y, b.y, w), curl: lerp(a.curl, b.curl, w), point: lerp(a.point, b.point, w),
    thumb: lerp(a.thumb, b.thumb, w), spread: lerp(a.spread, b.spread, w), rot: lerp(a.rot, b.rot, w), eb: b.eb,
  };
}

export function basePose(x: number, y: number, facing: number, view: "side" | "front" | "back", l: Loco): Pose {
  return { x, y, lift: 0, facing, view, turn: 0, h: l.h, lean: l.lean, headTilt: l.headTilt, breathe: 0, fL: l.fL, fR: l.fR, hL: l.hL, hR: l.hR };
}

// ───────────── cast ─────────────
export const BUYER: CharDef = {
  id: "buyer", name: "ক্রেতা — রাফি", skin: "#e8a878", skinShade: "#c98050", hair: "#1c1822", hairShade: "#0a0810",
  shirt: "#ffc928", shirtShade: "#e39b12", pants: "#2f64b0", pantsShade: "#1f4682", shoe: "#d9453a", outline: "#2a1710",
  lip: "none", teethCol: "#fffaf0", build: 1.0, belly: 0, legScale: 1, torsoScale: 1, headScale: 1,
  hairStyle: "messy", mustache: 0, stubble: 0, glasses: false, sleeves: "short", pattern: "plain", acc: ["jhola"], brow: "#1c1822",
};
export const SK1: CharDef = {
  id: "sk1", name: "১ম দোকানদার — কাশেম মামা", skin: "#cc8c5c", skinShade: "#a86a3c", hair: "#2f2522", hairShade: "#15100e",
  shirt: "#f5f1e6", shirtShade: "#cdc6b2", pants: "#2e8b57", pantsShade: "#1f6a3f", shoe: "#6b4a2a", outline: "#2a1710",
  lip: "none", teethCol: "#fffaf0", build: 1.32, belly: 24, legScale: 0.92, torsoScale: 0.98, headScale: 1.05,
  hairStyle: "topi", mustache: 1, stubble: 0.5, glasses: false, sleeves: "none", pattern: "plain", acc: [], brow: "#2a1d19",
};
export const SK2: CharDef = {
  id: "sk2", name: "২য় দোকানদার — বাটপাড় মামা", skin: "#b8794a", skinShade: "#945c34", hair: "#9a9aa4", hairShade: "#6e6e78",
  shirt: "#2d4274", shirtShade: "#1e2d54", shirt2: "#ffffff", pants: "#5a3a2a", pantsShade: "#3e281c", shoe: "#3a2a22", outline: "#2a1710",
  lip: "#d6382a", teethCol: "#d44a3a", build: 0.95, belly: 0, legScale: 1.06, torsoScale: 1.05, headScale: 0.99,
  hairStyle: "bald", mustache: 1.3, stubble: 1, glasses: true, sleeves: "long", pattern: "stripes", acc: ["gamchha"], brow: "#6e6e78",
};
export const GIRL: CharDef = {
  id: "girl", name: "স্কুলছাত্রী", skin: "#e2a678", skinShade: "#c07f50", hair: "#1c1822", hairShade: "#0a0810",
  shirt: "#ffffff", shirtShade: "#d6dce8", shirt2: "#3b7dd8", pants: "#2a3b7a", pantsShade: "#1d2a5a", shoe: "#222222", outline: "#2a1710",
  lip: "none", teethCol: "#fffaf0", build: 0.8, belly: 0, legScale: 0.82, torsoScale: 0.84, headScale: 1.05,
  hairStyle: "bob", mustache: 0, stubble: 0, glasses: false, sleeves: "short", pattern: "plain", acc: ["backpack"], dress: true, brow: "#1c1822",
};
export const UNCLE: CharDef = {
  id: "uncle", name: "চাচা", skin: "#c98f62", skinShade: "#a56c40", hair: "#3a3a3a", hairShade: "#1a1a1a",
  shirt: "#3aa88f", shirtShade: "#27806d", shirt2: "#e04b3c", pants: "#4a4a5a", pantsShade: "#32323f", shoe: "#2a2a2a", outline: "#2a1710",
  lip: "none", teethCol: "#fffaf0", build: 1.1, belly: 14, legScale: 0.94, torsoScale: 1, headScale: 1,
  hairStyle: "cap", mustache: 0.8, stubble: 0.3, glasses: false, sleeves: "long", pattern: "plain", acc: ["paper"], brow: "#3a3a3a",
};
export const AUNTY: CharDef = {
  id: "aunty", name: "খালা", skin: "#d69a6c", skinShade: "#b4774a", hair: "#241c20", hairShade: "#0e0a0c",
  shirt: "#d6336c", shirtShade: "#a82452", shirt2: "#ffd54a", pants: "#d6336c", pantsShade: "#a82452", shoe: "#8a5a2a", outline: "#2a1710",
  lip: "#c43a52", teethCol: "#fffaf0", build: 0.98, belly: 4, legScale: 0.9, torsoScale: 0.95, headScale: 1.0,
  hairStyle: "bun", mustache: 0, stubble: 0, glasses: false, sleeves: "short", pattern: "plain", acc: ["bag"], dress: true, brow: "#241c20",
};
export const PULLER: CharDef = {
  id: "puller", name: "রিকশাওয়ালা", skin: "#b5774a", skinShade: "#925a34", hair: "#2a2220", hairShade: "#100c0a",
  shirt: "#e6e0d0", shirtShade: "#bdb59f", pants: "#c9b45a", pantsShade: "#a39037", shoe: "#4a3a2a", outline: "#2a1710",
  lip: "none", teethCol: "#fffaf0", build: 0.9, belly: 0, legScale: 1, torsoScale: 1, headScale: 1,
  hairStyle: "messy", mustache: 0.6, stubble: 0.5, glasses: false, sleeves: "short", pattern: "plain", acc: [], brow: "#2a2220",
};
export const RUNNER: CharDef = {
  id: "runner", name: "অফিসযাত্রী", skin: "#dca070", skinShade: "#b97c4c", hair: "#201a1c", hairShade: "#0c0809",
  shirt: "#f0f4fa", shirtShade: "#c5cee0", pants: "#33384a", pantsShade: "#222636", shoe: "#1c1c1c", outline: "#2a1710",
  lip: "none", teethCol: "#fffaf0", build: 0.95, belly: 0, legScale: 1, torsoScale: 1, headScale: 1,
  hairStyle: "messy", mustache: 0, stubble: 0, glasses: true, sleeves: "long", pattern: "plain", acc: ["bag"], brow: "#201a1c",
};
export const CAST: CharDef[] = [BUYER, SK1, SK2];
