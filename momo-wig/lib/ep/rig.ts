import { clamp, lerp, rot } from "./math";

export const OUT = "#1d1526";
export const LIGHT = { x: -0.62, y: -0.78 }; // direction TOWARDS the single scene light (sun, upper-left)

export const D = { thigh: 68, shin: 68, torso: 100, uarm: 50, farm: 48, neck: 80, rx: 62, ry: 66 };

// ---------- data ----------
export const POSE_KEYS = [
  "hx", "hy", "lean", "headTilt", "headDx", "headDy",
  "anS", "anE", "afS", "afE",
  "fnx", "fny", "fna", "ffx", "ffy", "ffa",
  "turn", "squash", "fistN", "fistF", "lift", "breath",
  "ikN", "ikNx", "ikNy", "ikF", "ikFx", "ikFy", "spread", "bodyRot",
] as const;
export type PoseKey = (typeof POSE_KEYS)[number];
export type Pose = Record<PoseKey, number>;

export function basePose(): Pose {
  return {
    hx: 0, hy: -132, lean: 0, headTilt: 0, headDx: 0, headDy: 0,
    anS: 0.08, anE: 0.2, afS: -0.05, afE: 0.15,
    fnx: 14, fny: 0, fna: 0, ffx: -14, ffy: 0, ffa: 0,
    turn: 0.55, squash: 1, fistN: 0, fistF: 0, lift: 0, breath: 0,
    ikN: 0, ikNx: 0, ikNy: 0, ikF: 0, ikFx: 0, ikFy: 0, spread: 0, bodyRot: 0,
  };
}

export const FACE_KEYS = [
  "bnR", "bnT", "bfR", "bfT", "lidN", "lidF", "eyeScale", "squint", "gx", "gy", "pup", "shine",
  "smile", "smirk", "open", "wide", "teeth", "blush", "flush", "pale", "tear", "sweat",
  "wrinkle", "vein", "bruise", "plaster", "hairUp", "swirl", "tremble", "puff", "tongue",
] as const;
export type FaceKey = (typeof FACE_KEYS)[number];
export type Face = Record<FaceKey, number>;
export function baseFace(): Face {
  return {
    bnR: 0, bnT: 0, bfR: 0, bfT: 0, lidN: 0.92, lidF: 0.92, eyeScale: 1, squint: 0, gx: 0, gy: 0, pup: 1, shine: 0.5,
    smile: 0.1, smirk: 0, open: 0, wide: 0, teeth: 0, blush: 0, flush: 0, pale: 0, tear: 0, sweat: 0,
    wrinkle: 0, vein: 0, bruise: 0, plaster: 0, hairUp: 0, swirl: 0, tremble: 0, puff: 0, tongue: 0,
  };
}

export interface CharSpec {
  id: string;
  scale: number;
  skin: string; skinSh: string;
  hair: string; hairSh: string;
  shirt: string; shirtSh: string;
  pants: string; pantsSh: string;
  shoe: string;
  accent: string; accentSh: string;
  eyeCol: string;
  belly: number;
  torsoW: number;
  hairStyle: "messy" | "chef" | "bald" | "cap" | "curly" | "bun" | "topi" | "band";
  acc: string[];
  sleeves: "short" | "long";
  shorts?: boolean;
  browThick?: number;
}

export interface Joints {
  head: { x: number; y: number };
  chest: { x: number; y: number };
  hip: { x: number; y: number };
  handN: { x: number; y: number; a: number };
  handF: { x: number; y: number; a: number };
}

export interface DrawOpts {
  dir: number; // +1 facing right, -1 left
  time: number;
  lag: { x: number; y: number }; // secondary-motion lag (local units)
  speed: number;
  back?: boolean;
  alpha?: number;
  dark?: number; // 0..1 interior darkening / tint
  held?: (ctx: Ctx, side: "N" | "F", x: number, y: number, a: number) => void;
  noShadow?: boolean;
  shadowK?: number; // cast shadow length multiplier
  seed?: number;
  tint?: string;
}
export type Ctx = CanvasRenderingContext2D;

// ---------- colour helpers ----------
const cache = new Map<string, string>();
export function mixHex(a: string, b: string, t: number) {
  const k = a + b + t;
  const c = cache.get(k);
  if (c) return c;
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, t));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, t));
  const bl = Math.round(lerp(pa & 255, pb & 255, t));
  const out = "#" + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  cache.set(k, out);
  return out;
}

// ---------- path helpers (all subpaths clockwise so unions fill cleanly) ----------
type PathFn = (dx: number, dy: number) => void;

function capPath(ctx: Ctx, ax: number, ay: number, ra: number, bx: number, by: number, rb: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.max(0.001, Math.hypot(dx, dy));
  const th = Math.atan2(dy, dx);
  const al = Math.acos(clamp((ra - rb) / d, -1, 1));
  ctx.moveTo(ax + Math.cos(th + al) * ra, ay + Math.sin(th + al) * ra);
  ctx.arc(ax, ay, ra, th + al, th + Math.PI * 2 - al, false);
  ctx.arc(bx, by, rb, th - al, th + al, false);
  ctx.closePath();
}

function polyPath(ctx: Ctx, pts: number[][]) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const p = area < 0 ? pts.slice().reverse() : pts;
  ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
  ctx.closePath();
}

/** one hard-edged cel shadow: outline, shade fill, then lit fill shifted toward the light */
function cel(ctx: Ctx, path: PathFn, base: string, shade: string, lx: number, ly: number, depth: number, ol = 5, noShade = false) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  path(0, 0);
  ctx.lineWidth = ol * 2;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.fillStyle = noShade ? base : shade;
  ctx.fill();
  if (!noShade) {
    ctx.save();
    ctx.beginPath();
    path(0, 0);
    ctx.clip();
    ctx.beginPath();
    path(lx * depth, ly * depth);
    ctx.fillStyle = base;
    ctx.fill();
    ctx.restore();
  }
}

function ik2(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, pref: "fwd" | "down") {
  let dx = tx - ax;
  let dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const maxd = l1 + l2 - 0.5;
  if (d > maxd) {
    dx *= maxd / d;
    dy *= maxd / d;
    d = maxd;
  }
  d = Math.max(d, Math.abs(l1 - l2) + 1);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const base = Math.atan2(dy, dx);
  const c1 = [ax + Math.cos(base + a) * l1, ay + Math.sin(base + a) * l1];
  const c2 = [ax + Math.cos(base - a) * l1, ay + Math.sin(base - a) * l1];
  const k = pref === "fwd" ? (c1[0] > c2[0] ? c1 : c2) : c1[1] > c2[1] ? c1 : c2;
  return { kx: k[0], ky: k[1], ex: ax + dx, ey: ay + dy };
}

function angLerp(a: number, b: number, t: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// ---------- main draw ----------
export function drawCharacter(ctx: Ctx, spec: CharSpec, pose: Pose, face: Face, o: DrawOpts): Joints {
  const S = spec.scale;
  const dir = o.dir;
  const lx = LIGHT.x * dir;
  const ly = LIGHT.y;
  const turn = o.back ? 0 : pose.turn;
  const front = 1 - turn;
  const dark = o.dark ?? 0;
  const col = (c: string) => (dark > 0.01 ? mixHex(c, "#1d2a55", dark * 0.5) : c);

  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;

  // ----- cast shadow + contact shadows (world axis; follows pose/feet) -----
  const lift = Math.max(0, pose.lift);
  if (!o.noShadow) {
    const k = o.shadowK ?? 1;
    const sh = clamp(1 - lift * 0.0035, 0.45, 1);
    ctx.save();
    ctx.fillStyle = `rgba(48,28,72,${0.26 * sh})`;
    ctx.beginPath();
    ctx.ellipse(pose.hx * S * dir + 46 * S * k, 5, 74 * S * sh * (0.8 + 0.2 * k), 13 * S * sh, 0, 0, Math.PI * 2);
    ctx.fill();
    // contact shadows under each foot – darker when planted, lighter when lifted
    for (const f of [
      { x: pose.fnx, y: pose.fny },
      { x: pose.ffx, y: pose.ffy },
    ]) {
      const h = clamp(-f.y / 60 + lift / 120, 0, 1);
      ctx.fillStyle = `rgba(30,14,48,${0.42 * (1 - h * 0.8)})`;
      ctx.beginPath();
      ctx.ellipse(f.x * S * dir + 4 * S, 3, 24 * S * (1 - h * 0.4), 6 * S * (1 - h * 0.4), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.scale(S * dir / Math.sqrt(pose.squash), S * pose.squash);
  if (pose.bodyRot) {
    // whole-body rotation about the feet (falls, flips)
    ctx.translate(pose.hx, -60);
    ctx.rotate(pose.bodyRot);
    ctx.translate(-pose.hx, 60);
  }

  const bw = spec.torsoW;
  const rH = (bw / 2) * (1 + spec.belly * 0.18) * lerp(1, 0.86, turn);
  const rC = (bw / 2) * lerp(1.04, 0.9, turn);
  const H = { x: pose.hx, y: pose.hy };
  const ul = pose.lean;
  const up = { x: Math.sin(ul), y: -Math.cos(ul) };
  const rt = { x: Math.cos(ul), y: Math.sin(ul) };
  const breathe = Math.sin(o.time * 2.3 + (o.seed ?? 0)) * 1.6 + pose.breath;
  const C = { x: H.x + up.x * D.torso, y: H.y + up.y * D.torso - breathe };
  const rotH = pose.headTilt + ul * 0.6;
  const [hdx, hdy] = rot(pose.headDx, -D.neck + pose.headDy, rotH);
  const head = { x: C.x + hdx, y: C.y + hdy };

  const spread = pose.spread;
  const hipOff = front * rH * 0.55;
  const shOff = front * rC * 0.82;

  // legs
  const legCol = spec.shorts ? spec.skin : spec.pants;
  const legSh = spec.shorts ? spec.skinSh : spec.pantsSh;
  const ankles = [
    { x: pose.ffx - spread, y: pose.ffy - 13, a: pose.ffa, hx: H.x - hipOff, far: true },
    { x: pose.fnx + spread, y: pose.fny - 13, a: pose.fna, hx: H.x + hipOff, far: false },
  ];
  for (const lg of ankles) {
    const hipY = H.y + 6;
    const r = ik2(lg.hx, hipY, lg.x, lg.y, D.thigh, D.shin, "fwd");
    const c = lg.far ? mixHex(legCol, "#000000", 0.1) : legCol;
    const cs = lg.far ? mixHex(legSh, "#000000", 0.1) : legSh;
    cel(ctx, (dx, dy) => {
      capPath(ctx, lg.hx + dx, hipY + dy, 21, r.kx + dx, r.ky + dy, 17);
      capPath(ctx, r.kx + dx, r.ky + dy, 17, r.ex + dx, r.ey + dy, 14);
    }, col(c), col(cs), lx, ly, 8);
    // shoe
    const sx = turn * 10;
    const rxs = lerp(19, 30, turn);
    ctx.save();
    ctx.translate(r.ex, r.ey);
    ctx.rotate(lg.a * 1);
    cel(ctx, (dx, dy) => {
      ctx.ellipse(sx + dx, 4 + dy, rxs, 11, 0, 0, Math.PI * 2);
    }, col(lg.far ? mixHex(spec.shoe, "#000000", 0.15) : spec.shoe), col(mixHex(spec.shoe, "#000000", 0.35)), lx, ly, 5, 4.5);
    // sole line
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - rxs + 6, 10);
    ctx.lineTo(sx + rxs - 6, 10);
    ctx.stroke();
    ctx.restore();
    (lg as any).knee = r;
  }

  // lungi / skirt (drawn over legs, under torso)
  if (spec.acc.includes("lungi") || spec.acc.includes("skirt")) {
    const sway = (pose.fnx + pose.ffx) * 0.12 + o.lag.x * 0.4;
    const hem = H.y + 94;
    const wTop = rH + 4;
    const wBot = rH + (spec.acc.includes("skirt") ? 40 : 26);
    cel(ctx, (dx, dy) => {
      polyPath(ctx, [
        [H.x - wTop + dx, H.y - 8 + dy],
        [H.x + wTop + dx, H.y - 8 + dy],
        [H.x + wBot + sway + dx, hem + dy],
        [H.x + wBot * 0.3 + sway * 1.2 + dx, hem + 8 + Math.sin(o.time * 3) * 2 + dy],
        [H.x - wBot * 0.3 + sway * 1.2 + dx, hem + 4 + dy],
        [H.x - wBot + sway + dx, hem + dy],
      ]);
    }, col(spec.acc.includes("lungi") ? spec.accent : spec.pants), col(spec.acc.includes("lungi") ? spec.accentSh : spec.pantsSh), lx, ly, 12);
    if (spec.acc.includes("lungi")) {
      ctx.save();
      ctx.beginPath();
      polyPath(ctx, [
        [H.x - wTop, H.y - 8],
        [H.x + wTop, H.y - 8],
        [H.x + wBot + sway, hem],
        [H.x - wBot + sway, hem],
      ]);
      ctx.clip();
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 4;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(H.x + i * 18, H.y - 10);
        ctx.lineTo(H.x + i * 24 + sway, hem + 10);
        ctx.stroke();
      }
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        ctx.moveTo(H.x - 90, H.y + 12 + j * 22);
        ctx.lineTo(H.x + 90, H.y + 12 + j * 22 + sway * 0.2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ----- arms -----
  const armJoints = (near: boolean) => {
    const sOff = near ? shOff : -shOff;
    const sxp = C.x + rt.x * sOff + up.x * -10;
    const syp = C.y + rt.y * sOff + up.y * -10 + 6;
    let sh = near ? pose.anS : pose.afS;
    let el = near ? pose.anE : pose.afE;
    const w = near ? pose.ikN : pose.ikF;
    if (w > 0.001) {
      const tx = C.x + (near ? pose.ikNx : pose.ikFx);
      const ty = C.y + (near ? pose.ikNy : pose.ikFy);
      const r = ik2(sxp, syp, tx, ty, D.uarm, D.farm, "down");
      const shI = Math.atan2(r.kx - sxp, r.ky - syp);
      const abs2 = Math.atan2(r.ex - r.kx, r.ey - r.ky);
      const elI = abs2 - shI;
      sh = angLerp(sh, shI, w);
      el = angLerp(el, elI, w);
    }
    const ex = sxp + Math.sin(sh) * D.uarm;
    const ey = syp + Math.cos(sh) * D.uarm;
    const fa = sh + el;
    const wx = ex + Math.sin(fa) * D.farm;
    const wy = ey + Math.cos(fa) * D.farm;
    return { sxp, syp, ex, ey, wx, wy, fa, hx: wx + Math.sin(fa) * 12, hy: wy + Math.cos(fa) * 12 };
  };

  const drawArm = (near: boolean) => {
    const j = armJoints(near);
    const far = !near;
    const sleeveCol = spec.shirt;
    const sleeveSh = spec.shirtSh;
    const long = spec.sleeves === "long";
    const t = far ? 0.1 : 0;
    // upper arm
    cel(ctx, (dx, dy) => capPath(ctx, j.sxp + dx, j.syp + dy, 16, j.ex + dx, j.ey + dy, 13.5), col(mixHex(sleeveCol, "#000000", t)), col(mixHex(sleeveSh, "#000000", t)), lx, ly, 6);
    // forearm
    const fc = long ? sleeveCol : spec.skin;
    const fs = long ? sleeveSh : spec.skinSh;
    cel(ctx, (dx, dy) => capPath(ctx, j.ex + dx, j.ey + dy, 13, j.wx + dx, j.wy + dy, 10.5), col(mixHex(fc, "#000000", t)), col(mixHex(fs, "#000000", t)), lx, ly, 5);
    // cuff
    if (long) {
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(j.wx - 10, j.wy);
      ctx.lineTo(j.wx + 10, j.wy);
      ctx.stroke();
    }
    // hand: mitten + thumb (4 fingers, 1 thumb), fist when closed
    const fist = near ? pose.fistN : pose.fistF;
    const ang = -j.fa; // direction vector (sin,cos)
    ctx.save();
    ctx.translate(j.wx + Math.sin(j.fa) * 8, j.wy + Math.cos(j.fa) * 8);
    ctx.rotate(-j.fa);
    const hc = col(mixHex(spec.skin, "#000000", t));
    const hs = col(mixHex(spec.skinSh, "#000000", t));
    if (fist > 0.5) {
      cel(ctx, (dx, dy) => ctx.ellipse(dx, 6 + dy, 15, 15, 0, 0, Math.PI * 2), hc, hs, lx, ly, 5, 4.5);
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2.6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 5.5, 9);
        ctx.lineTo(i * 5.5, 19);
        ctx.stroke();
      }
      cel(ctx, (dx, dy) => ctx.ellipse(11 * dir * 0 + (near ? 10 : -10) + dx, 2 + dy, 6, 8, 0, 0, Math.PI * 2), hc, hs, lx, ly, 3, 3.5);
    } else {
      cel(ctx, (dx, dy) => ctx.ellipse(dx, 8 + dy, 12.5, 16.5, 0, 0, Math.PI * 2), hc, hs, lx, ly, 4.5, 4.5);
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2.4;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 4.8, 16);
        ctx.lineTo(i * 4.8, 22.5);
        ctx.stroke();
      }
      cel(ctx, (dx, dy) => ctx.ellipse((near ? 11 : -11) + dx, 0 + dy, 5.5, 9, near ? -0.5 : 0.5, 0, Math.PI * 2), hc, hs, lx, ly, 3, 3.5);
    }
    ctx.restore();
    void ang;
    return j;
  };

  // far arm first (behind torso)
  const jF = drawArm(false);
  if (o.held) o.held(ctx, "F", jF.hx, jF.hy, jF.fa);

  // ----- torso -----
  const midT = { x: (H.x + C.x) / 2, y: (H.y + C.y) / 2 };
  cel(ctx, (dx, dy) => {
    capPath(ctx, H.x + dx, H.y + dy, rH, C.x + dx, C.y + dy, rC);
    if (spec.belly > 0.05) {
      ctx.moveTo(midT.x + dx + 10 + spec.belly * 24 + rH * 0.2, midT.y + 14 + dy);
      ctx.arc(midT.x + dx + 10 + rH * 0.2, midT.y + 14 + dy, 30 + spec.belly * 18, 0, Math.PI * 2, false);
    }
  }, col(spec.shirt), col(spec.shirtSh), lx, ly, 14);

  // torso decoration, clipped to torso
  ctx.save();
  ctx.beginPath();
  capPath(ctx, H.x, H.y, rH, C.x, C.y, rC);
  ctx.clip();
  if (spec.acc.includes("stripe")) {
    ctx.strokeStyle = col(spec.accent);
    ctx.lineWidth = 11;
    for (let i = 0; i < 6; i++) {
      const k = 0.12 + i * 0.16;
      ctx.beginPath();
      ctx.moveTo(H.x - 80 + up.x * D.torso * k, H.y + up.y * D.torso * k + 4);
      ctx.lineTo(H.x + 80 + up.x * D.torso * k, H.y + up.y * D.torso * k - 4);
      ctx.stroke();
    }
  }
  if (spec.acc.includes("vest")) {
    ctx.fillStyle = col(spec.accent);
    ctx.beginPath();
    polyPath(ctx, [
      [C.x + rt.x * 6 - 60, C.y - 6],
      [C.x + rt.x * 6 + 60, C.y - 6],
      [H.x + 60, H.y + 12],
      [H.x - 60, H.y + 12],
    ]);
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(C.x + 6 * turn, C.y + 4);
    ctx.lineTo(H.x + 6 * turn, H.y + 6);
    ctx.stroke();
    ctx.fillStyle = col(spec.shirt);
    ctx.beginPath();
    polyPath(ctx, [
      [C.x + 4 - 6, C.y],
      [C.x + 4 + 12, C.y],
      [H.x + 4 + 10, H.y],
      [H.x + 4 - 6, H.y],
    ]);
    ctx.fill();
  }
  if (spec.acc.includes("apron")) {
    const lw = rC * 0.78;
    const pts = [
      [C.x - lw * 0.7 + 4 * turn, C.y - 12],
      [C.x + lw * 0.7 + 8 * turn, C.y - 12],
      [H.x + lw + 22, H.y + 40],
      [H.x - lw + 4, H.y + 40],
    ];
    ctx.fillStyle = col("#fbf6ea");
    ctx.beginPath();
    polyPath(ctx, pts);
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4;
    ctx.stroke();
    // cel shadow of the apron (hard)
    ctx.fillStyle = "rgba(180,150,140,0.55)";
    ctx.beginPath();
    polyPath(ctx, [
      [pts[1][0] - 22, pts[1][1]],
      [pts[1][0], pts[1][1]],
      [pts[2][0], pts[2][1]],
      [pts[2][0] - 30, pts[2][1]],
    ]);
    ctx.fill();
    // red stripe + stain
    ctx.fillStyle = col(spec.accent);
    ctx.fillRect(Math.min(pts[0][0], pts[3][0]) - 10, midT.y + 10, 200, 11);
    ctx.fillStyle = "rgba(210,90,50,0.8)";
    ctx.beginPath();
    ctx.ellipse(H.x + 14, H.y - 18, 9, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (spec.acc.includes("collar")) {
    ctx.fillStyle = col(spec.accent);
    ctx.beginPath();
    polyPath(ctx, [
      [C.x - 22 + turn * 12, C.y - 14],
      [C.x + 22 + turn * 12, C.y - 14],
      [C.x + turn * 12 + 2, C.y + 30],
    ]);
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  // belt
  ctx.fillStyle = col(mixHex(spec.pantsSh, "#000000", 0.2));
  ctx.beginPath();
  polyPath(ctx, [
    [H.x - rH - 6, H.y - 6],
    [H.x + rH + 6, H.y - 6],
    [H.x + rH + 6, H.y + 7],
    [H.x - rH - 6, H.y + 7],
  ]);
  ctx.fill();
  ctx.restore();

  // neck
  cel(ctx, (dx, dy) => capPath(ctx, C.x + dx, C.y - 6 + dy, 14, head.x + dx, head.y + 32 + dy, 14), col(spec.skin), col(spec.skinSh), lx, ly, 6, 4);

  // scarf (secondary motion)
  if (spec.acc.includes("scarf")) {
    const f = clamp(o.speed / 420, 0, 1.2);
    cel(ctx, (dx, dy) => {
      ctx.moveTo(C.x - 26 + dx, C.y - 6 + dy);
      ctx.arc(C.x + 0 + dx, C.y - 4 + dy, 28, Math.PI, Math.PI * 2, false);
      ctx.closePath();
    }, col(spec.accent), col(spec.accentSh), lx, ly, 6);
    let px = C.x - 20;
    let py = C.y + 2;
    const segs: number[][] = [[px, py]];
    for (let i = 1; i <= 7; i++) {
      const wave = Math.sin(o.time * (6 + f * 16) - i * 0.9) * (3 + f * 9) * (i / 7);
      px += -8 - f * 10 - o.lag.x * 0.12 * i;
      py += 5 * (1 - f * 0.8) + wave - o.lag.y * 0.05 * i + (1 - f) * 2;
      segs.push([px, py]);
    }
    cel(ctx, (dx, dy) => {
      for (let i = 0; i < segs.length - 1; i++) capPath(ctx, segs[i][0] + dx, segs[i][1] + dy, 10 - i * 0.8, segs[i + 1][0] + dx, segs[i + 1][1] + dy, 9.2 - i * 0.8);
    }, col(spec.accent), col(spec.accentSh), lx, ly, 4, 4);
  }

  // head
  const headCtx = () => {
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(rotH);
    drawHead(ctx, spec, face, turn, lx, ly, o, col, !!o.back);
    ctx.restore();
  };
  headCtx();

  // near arm (in front of torso)
  const jN = drawArm(true);
  if (o.held) o.held(ctx, "N", jN.hx, jN.hy, jN.fa);

  ctx.restore();
  void legCol;
  return {
    head: { x: head.x, y: head.y },
    chest: C,
    hip: H,
    handN: { x: jN.hx, y: jN.hy, a: jN.fa },
    handF: { x: jF.hx, y: jF.hy, a: jF.fa },
  };
}

// ---------- head & face ----------
function drawHead(ctx: Ctx, spec: CharSpec, f: Face, turn: number, lx: number, ly: number, o: DrawOpts, col: (c: string) => string, back: boolean) {
  const rx = D.rx;
  const ry = D.ry;
  const time = o.time;
  const seed = o.seed ?? 0;
  const fx = turn * 26;
  const hlx = o.lag.x;
  const hly = o.lag.y;
  const tr = f.tremble * Math.sin(time * 55 + seed) * 1.6;

  // back-of-head hair for big styles
  if (spec.hairStyle === "curly") {
    cel(ctx, (dx, dy) => {
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.95 + i * 0.137);
        ctx.moveTo(Math.cos(a) * 66 + dx + 24, Math.sin(a) * 70 - 6 + dy);
        ctx.arc(Math.cos(a) * 66 + dx + hlx * 0.3, Math.sin(a) * 70 - 6 + dy + hly * 0.3, 26, 0, Math.PI * 2, false);
      }
    }, col(spec.hair), col(spec.hairSh), lx, ly, 8);
  }
  if (spec.hairStyle === "bun") {
    cel(ctx, (dx, dy) => {
      ctx.moveTo(-34 + dx + 28, -ry - 22 + dy);
      ctx.arc(-34 + dx + hlx * 0.5, -ry - 22 + dy + hly * 0.5, 28, 0, Math.PI * 2, false);
    }, col(spec.hair), col(spec.hairSh), lx, ly, 8);
  }
  if (spec.hairStyle === "band" && !back) {
    // bandana tails (flutter)
    const fl = Math.sin(time * 9) * 5 + hlx * 0.6;
    cel(ctx, (dx, dy) => {
      polyPath(ctx, [
        [-rx + 8 + dx, -22 + dy],
        [-rx - 38 + fl + dx, -6 + hly * 0.5 + dy],
        [-rx - 22 + fl * 0.6 + dx, 14 + dy],
        [-rx + 8 + dx, -4 + dy],
      ]);
    }, col(spec.accent), col(spec.accentSh), lx, ly, 4, 4);
  }

  // ears
  const ear = (x: number, k: number) => {
    if (k <= 0.05) return;
    cel(ctx, (dx, dy) => ctx.ellipse(x + dx, 8 + dy, 12 * k, 17, 0, 0, Math.PI * 2), col(spec.skin), col(spec.skinSh), lx, ly, 4, 4.5);
  };
  ear(lerp(-(rx - 3), -16, turn), 1);
  ear(rx - 3, clamp(1 - turn * 1.5, 0, 1));

  // skull
  const skull = (dx: number, dy: number) => {
    ctx.ellipse(dx, dy, rx, ry, 0, 0, Math.PI * 2);
  };
  if (back) {
    cel(ctx, skull, col(spec.hairStyle === "bald" ? spec.skin : spec.hair), col(spec.hairStyle === "bald" ? spec.skinSh : spec.hairSh), lx, ly, 14);
    drawHairFront(ctx, spec, f, 0, lx, ly, o, col, true);
    return;
  }
  cel(ctx, skull, col(spec.skin), col(spec.skinSh), lx, ly, 15);

  // clipped face overlays: flush / pale / bruise / hair shadow
  ctx.save();
  ctx.beginPath();
  skull(0, 0);
  ctx.clip();
  if (f.flush > 0.02) {
    ctx.fillStyle = `rgba(225,50,40,${f.flush * 0.38})`;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
  }
  if (f.pale > 0.02) {
    ctx.fillStyle = `rgba(150,200,190,${f.pale * 0.4})`;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
  }
  // cel shadow cast by the hair onto the forehead
  ctx.fillStyle = col(spec.skinSh);
  ctx.beginPath();
  ctx.rect(-rx, -ry, rx * 2, 14 + 8);
  ctx.fill();
  ctx.restore();

  // beard (goon)
  if (spec.acc.includes("beard")) {
    cel(ctx, (dx, dy) => {
      ctx.moveTo(-rx + 6 + dx, 14 + dy);
      ctx.bezierCurveTo(-rx + 6 + dx, ry + 30 + dy, rx - 6 + dx, ry + 30 + dy, rx - 6 + dx, 14 + dy);
      ctx.bezierCurveTo(rx - 16 + dx, 26 + dy, rx - 34 + dx, 28 + dy, fx + 26 + dx, 30 + dy);
      ctx.lineTo(fx - 26 + dx, 30 + dy);
      ctx.bezierCurveTo(-rx + 34 + dx, 28 + dy, -rx + 16 + dx, 26 + dy, -rx + 6 + dx, 14 + dy);
      ctx.closePath();
    }, col(spec.hair), col(spec.hairSh), lx, ly, 8, 4.5);
  }

  // blush
  if (f.blush > 0.02) {
    ctx.fillStyle = `rgba(255,90,110,${f.blush * 0.55})`;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(fx + sx * (30 - turn * 4), 26, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // bruises
  if (f.bruise > 0.02) {
    ctx.fillStyle = `rgba(110,60,150,${f.bruise * 0.75})`;
    ctx.beginPath();
    ctx.ellipse(fx + 28, 10, 19, 15, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(190,90,60,${f.bruise * 0.7})`;
    ctx.beginPath();
    ctx.ellipse(fx - 30, 34, 11, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // nose
  const nx = fx + turn * 16 + (turn > 0.5 ? (turn - 0.5) * 24 : 0);
  cel(ctx, (dx, dy) => ctx.ellipse(nx + dx, 22 + dy, lerp(8, 10, turn), 8, 0, 0, Math.PI * 2), col(spec.skin), col(spec.skinSh), lx, ly, 3, 3.5);
  if (f.wrinkle > 0.05) {
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.6;
    ctx.globalAlpha *= clamp(f.wrinkle, 0, 1);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(nx - 9 + i * 1, 6 + i * 6 - 4);
      ctx.lineTo(nx + 9, 6 + i * 6 - 4);
      ctx.stroke();
    }
    ctx.globalAlpha /= clamp(f.wrinkle, 0.0001, 1);
  }

  // mouth
  const mx = fx + turn * 12 + tr;
  const my = 44 + f.puff * 0;
  drawMouth(ctx, f, mx, my, lx);
  if (spec.acc.includes("mustache")) {
    const m = my - 13 - f.open * 4;
    cel(ctx, (dx, dy) => {
      ctx.moveTo(mx + dx, m - 8 + dy);
      ctx.bezierCurveTo(mx + 30 + dx, m - 18 + dy, mx + 52 + dx, m + 2 + dy, mx + 50 + dx, m + 12 + dy);
      ctx.bezierCurveTo(mx + 30 + dx, m + 2 + dy, mx + 14 + dx, m + 8 + dy, mx + dx, m + 6 + dy);
      ctx.bezierCurveTo(mx - 14 + dx, m + 8 + dy, mx - 30 + dx, m + 2 + dy, mx - 50 + dx, m + 12 + dy);
      ctx.bezierCurveTo(mx - 52 + dx, m + 2 + dy, mx - 30 + dx, m - 18 + dy, mx + dx, m - 8 + dy);
      ctx.closePath();
    }, col(spec.hair), col(spec.hairSh), lx, ly, 4, 4);
  }
  if (f.puff > 0.02) {
    ctx.fillStyle = col(spec.skin);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 0;
    ctx.fillStyle = `rgba(255,150,120,${f.puff * 0.25})`;
    ctx.beginPath();
    ctx.ellipse(mx + 22, 34, 18 * f.puff + 4, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // eyes
  const ex = 24 - turn * 6;
  const es = f.eyeScale;
  const erx = 14.5 * es;
  const ery = 18.5 * es;
  const ey = 2;
  drawEye(ctx, spec, f, fx + ex, ey, 1, erx, ery, f.lidN, f.bnT, turn, lx, ly, time, seed, col);
  drawEye(ctx, spec, f, fx - ex + turn * 2, ey, -1, erx * lerp(1, 0.72, turn), ery, f.lidF, f.bfT, turn, lx, ly, time, seed, col);

  // brows
  const bt = (spec.browThick ?? 8) + 0;
  const brow = (cx: number, sgn: number, raise: number, tilt: number, sc: number) => {
    const by = ey - ery - 14 - raise * 20;
    const inX = cx - sgn * 15 * sc;
    const outX = cx + sgn * 17 * sc;
    const inY = by + tilt * 13 + 2;
    const outY = by - tilt * 5 + (raise > 0.3 ? -raise * 2 : 0);
    const mid = (inY + outY) / 2 - 5 - raise * 3;
    ctx.save();
    ctx.strokeStyle = OUT;
    ctx.lineCap = "round";
    ctx.lineWidth = bt + 5;
    ctx.beginPath();
    ctx.moveTo(inX, inY);
    ctx.quadraticCurveTo((inX + outX) / 2, mid, outX, outY);
    ctx.stroke();
    ctx.strokeStyle = col(spec.hair);
    ctx.lineWidth = bt;
    ctx.stroke();
    ctx.restore();
  };
  brow(fx + ex, 1, f.bnR, f.bnT, 1);
  brow(fx - ex + turn * 2, -1, f.bfR, f.bfT, lerp(1, 0.75, turn));

  // hair front + hats
  drawHairFront(ctx, spec, f, turn, lx, ly, o, col, false);

  // plaster
  if (f.plaster > 0.5) {
    ctx.save();
    ctx.translate(fx + 34, 30);
    ctx.rotate(-0.5);
    ctx.fillStyle = "#f3d3a8";
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-20, -8, 40, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d9a977";
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }

  // vein (cartoon rage)
  if (f.vein > 0.2) {
    const pl = 1 + Math.sin(time * 18) * 0.12;
    ctx.save();
    ctx.translate(fx + 40, -44);
    ctx.scale(pl * f.vein, pl * f.vein);
    ctx.strokeStyle = "#d8262f";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const [a, b, c, d] of [
      [-10, -4, 2, -4],
      [-10, 6, 2, 6],
      [-6, -10, -6, 12],
      [4, -10, 4, 12],
    ]) {
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(c, d);
      ctx.stroke();
    }
    ctx.restore();
  }
  // sweat drops
  if (f.sweat > 0.05) {
    for (let i = 0; i < 3; i++) {
      const ph = (time * 1.4 + i * 0.37 + seed) % 1;
      const sx = (i === 0 ? -1 : 1) * (rx * 0.72 + ph * 22) + (i === 2 ? 20 : 0);
      const sy = -ry * 0.4 + ph * 46 + i * 6;
      ctx.save();
      ctx.globalAlpha *= clamp(f.sweat, 0, 1) * (1 - ph * 0.5);
      ctx.fillStyle = "#9fe3ff";
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2.5;
      ctx.translate(sx, sy);
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.quadraticCurveTo(9, 2, 0, 8);
      ctx.quadraticCurveTo(-9, 2, 0, -11);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  void hly;
}

function drawMouth(ctx: Ctx, f: Face, mx: number, my: number, lx: number) {
  const w = clamp(20 + f.wide * 10, 9, 33);
  const cu = f.smile * 10;
  const yA = my - cu + f.smirk * 3;
  const yB = my - cu - f.smirk * 8;
  const ax = mx - w;
  const bx = mx + w;
  const oh = clamp(f.open, 0, 1.2) * 36;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (oh < 2.5) {
    const cy = my + f.smile * 10 + 2;
    ctx.strokeStyle = "#3b1620";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ax, yA);
    ctx.quadraticCurveTo(mx, cy + (yA + yB) / 2 - my, bx, yB);
    ctx.stroke();
    if (f.smile > 0.45) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ax - 2, yA - 4);
      ctx.lineTo(ax + 1, yA + 5);
      ctx.moveTo(bx + 2, yB - 4);
      ctx.lineTo(bx - 1, yB + 5);
      ctx.stroke();
    }
  } else {
    const top = my + f.smile * 2 - oh * 0.08;
    const bot = my + oh;
    const cU = 2 * top - (yA + yB) / 2;
    const cL = 2 * bot - (yA + yB) / 2;
    const mouth = () => {
      ctx.beginPath();
      ctx.moveTo(ax, yA);
      ctx.quadraticCurveTo(mx, cU, bx, yB);
      ctx.quadraticCurveTo(mx, cL, ax, yA);
      ctx.closePath();
    };
    mouth();
    ctx.fillStyle = "#5c1f2c";
    ctx.fill();
    ctx.save();
    mouth();
    ctx.clip();
    if (f.teeth > 0.08 || oh > 22) {
      ctx.fillStyle = "#fffdf6";
      ctx.globalAlpha *= clamp(Math.max(f.teeth, 0.5), 0, 1);
      ctx.fillRect(ax - 4, top - 6, w * 2 + 8, Math.min(oh * 0.5, 17) + 6);
      ctx.globalAlpha = 1;
    }
    if (oh > 12) {
      ctx.fillStyle = "#ee7a8c";
      ctx.beginPath();
      ctx.ellipse(mx + 2, bot - 3, w * 0.62, Math.max(5, oh * 0.38) + f.tongue * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    mouth();
    ctx.strokeStyle = "#3b1620";
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }
  void lx;
  ctx.restore();
}

function drawEye(
  ctx: Ctx, spec: CharSpec, f: Face, cx: number, cy: number, sgn: number, erx: number, ery: number,
  open: number, brT: number, turn: number, lx: number, ly: number, time: number, seed: number, col: (c: string) => string,
) {
  const skin = col(spec.skin);
  const wet = f.tear;
  // eyeball
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, erx, ery, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#fffdf7";
  ctx.fill();
  ctx.clip();
  // pupils
  if (f.swirl > 0.5) {
    ctx.strokeStyle = "#2a1a30";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const a = i * 0.32 + time * 8 * sgn;
      const r = 1 + i * 0.2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    const px = cx + f.gx * (erx * 0.42) + turn * 3;
    const py = cy + f.gy * (ery * 0.38);
    ctx.fillStyle = col(spec.eyeCol);
    ctx.beginPath();
    ctx.ellipse(px, py, 10.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1b1220";
    ctx.beginPath();
    ctx.ellipse(px, py, 6.6 * f.pup, 8.3 * f.pup, 0, 0, Math.PI * 2);
    ctx.fill();
    // catchlights follow the scene light direction
    const sh = f.shine;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + sh * 0.65})`;
    ctx.beginPath();
    ctx.arc(px + lx * 4.6, py + ly * 4.6, 3.4 * (0.6 + sh * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - lx * 3.5, py - ly * 3, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // tear water line
  if (wet > 0.05) {
    ctx.fillStyle = `rgba(120,200,255,${0.25 + wet * 0.5})`;
    ctx.fillRect(cx - erx, cy + ery * (0.55 - wet * 0.35), erx * 2, ery);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(cx - 5, cy + ery * 0.62, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // upper lid
  const cover = clamp(1 - open, 0, 1);
  const yb = cy - ery + 2 * ery * cover;
  const slant = brT;
  const innerLeft = sgn > 0;
  const yl = yb + (innerLeft ? slant * 9 : -slant * 3);
  const yr = yb + (innerLeft ? -slant * 3 : slant * 9);
  if (cover > 0.02 || Math.abs(slant) > 0.05) {
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(cx - erx - 6, cy - ery - 10);
    ctx.lineTo(cx + erx + 6, cy - ery - 10);
    ctx.lineTo(cx + erx + 6, yr);
    ctx.quadraticCurveTo(cx, (yl + yr) / 2 + (cover > 0.9 ? 8 : 0), cx - erx - 6, yl);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - erx - 2, yl);
    ctx.quadraticCurveTo(cx, (yl + yr) / 2 + (cover > 0.9 ? 8 : 0), cx + erx + 2, yr);
    ctx.stroke();
  }
  // lower lid / cheek lift (genuine smile reaches the eyes)
  const sq = f.squint;
  if (sq > 0.03) {
    const yb2 = cy + ery - 2 * ery * sq * 0.62;
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(cx - erx - 6, cy + ery + 10);
    ctx.lineTo(cx - erx - 6, yb2 + 4);
    ctx.quadraticCurveTo(cx, yb2 - 16 * sq, cx + erx + 6, yb2 + 4);
    ctx.lineTo(cx + erx + 6, cy + ery + 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - erx - 2, yb2 + 4);
    ctx.quadraticCurveTo(cx, yb2 - 16 * sq, cx + erx + 2, yb2 + 4);
    ctx.stroke();
  }
  ctx.restore();
  // outline
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, erx, ery, 0, 0, Math.PI * 2);
  ctx.stroke();
  // lids re-stroked on top so eye outline never cuts the lid
  if (wet > 0.35) {
    for (let i = 0; i < 2; i++) {
      const ph = (time * 0.9 + i * 0.5 + seed + (sgn > 0 ? 0 : 0.2)) % 1;
      if (ph < 0.15) continue;
      ctx.fillStyle = "#a8e0ff";
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      const ty = cy + ery + ph * 70;
      const tx = cx + (sgn > 0 ? 6 : -6) * ph;
      ctx.ellipse(tx, ty, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

function drawHairFront(ctx: Ctx, spec: CharSpec, f: Face, turn: number, lx: number, ly: number, o: DrawOpts, col: (c: string) => string, back: boolean) {
  const rx = D.rx;
  const ry = D.ry;
  const hl = o.lag;
  const up = f.hairUp;
  const t = o.time;
  const hair = col(spec.hair);
  const hairSh = col(spec.hairSh);
  const wob = Math.sin(t * 2.1 + (o.seed ?? 0)) * 1.5;
  const style = spec.hairStyle;
  const full = back;

  const cap = (dx: number, dy: number, lower: number) => {
    ctx.moveTo(-rx - 3 + dx, 8 + dy);
    ctx.bezierCurveTo(-rx - 16 + dx, -ry - 28 + dy, rx + 16 + dx, -ry - 28 + dy, rx + 3 + dx, 8 + dy);
    if (full) {
      ctx.bezierCurveTo(rx + 8 + dx, ry + 8 + dy, -rx - 8 + dx, ry + 8 + dy, -rx - 3 + dx, 8 + dy);
      ctx.closePath();
      return;
    }
    const fr = [
      [rx - 4, -2 + lower], [rx - 14, -26 + lower], [rx - 28, -6 + lower], [rx - 44, -34 + lower],
      [rx - 62, -12 + lower], [-rx + 22, -30 + lower], [-rx + 8, -4 + lower],
    ];
    for (const p of fr) ctx.lineTo(p[0] + dx, p[1] + dy);
    ctx.closePath();
  };

  if (style === "messy") {
    cel(ctx, (dx, dy) => {
      cap(dx, dy, 0);
      const n = 5;
      for (let i = 0; i < n; i++) {
        const bx = -44 + i * 22;
        const baseY = -ry + 14 - (Math.abs(bx) > 30 ? -8 : 0);
        const tipx = bx + 8 + hl.x * (0.5 + i * 0.08) + (i % 2 ? 6 : -4);
        const tipy = baseY - 30 - up * 26 - (i % 2) * 10 + hl.y * 0.6 + Math.sin(t * 3 + i) * 1.5 - 4;
        ctx.moveTo(bx - 15 + dx, baseY + dy);
        ctx.quadraticCurveTo(bx - 8 + dx, (baseY + tipy) / 2 + dy, tipx + dx, tipy + dy);
        ctx.quadraticCurveTo(bx + 8 + dx, (baseY + tipy) / 2 + dy, bx + 15 + dx, baseY + dy);
        ctx.closePath();
      }
    }, hair, hairSh, lx, ly, 9, 5);
    // glossy cel highlight
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-6, -ry + 8, 36, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();
  } else if (style === "chef") {
    // black side hair
    cel(ctx, (dx, dy) => {
      cap(dx, dy, 6);
    }, hair, hairSh, lx, ly, 6, 4.5);
    const sway = hl.x * 0.35 + wob;
    cel(ctx, (dx, dy) => {
      ctx.moveTo(-52 + dx, -ry + 20 + dy);
      ctx.bezierCurveTo(-96 + dx + sway * 0.4, -ry - 14 + dy, -76 + dx + sway, -ry - 104 + dy + hl.y * 0.3, -22 + dx + sway, -ry - 86 + dy + hl.y * 0.4);
      ctx.bezierCurveTo(-10 + dx + sway, -ry - 122 + dy, 42 + dx + sway, -ry - 116 + dy, 48 + dx + sway, -ry - 86 + dy);
      ctx.bezierCurveTo(98 + dx + sway * 0.8, -ry - 96 + dy, 96 + dx + sway * 0.4, -ry - 6 + dy, 56 + dx, -ry + 20 + dy);
      ctx.closePath();
    }, col("#fffaf0"), col("#cfc7bd"), lx, ly, 12, 5);
    cel(ctx, (dx, dy) => {
      polyPath(ctx, [[-60 + dx, -ry + 24 + dy], [60 + dx, -ry + 24 + dy], [62 + dx, -ry + 2 + dy], [-62 + dx, -ry + 2 + dy]]);
    }, col("#fffaf0"), col("#cfc7bd"), lx, ly, 6, 4.5);
  } else if (style === "bald") {
    if (!back) {
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(-6, -4, 52, Math.PI * 1.2, Math.PI * 1.42);
      ctx.stroke();
    }
  } else if (style === "cap") {
    cel(ctx, (dx, dy) => {
      ctx.moveTo(-rx - 2 + dx, -6 + dy);
      ctx.bezierCurveTo(-rx - 8 + dx, -ry - 34 + dy, rx + 8 + dx, -ry - 34 + dy, rx + 2 + dx, -6 + dy);
      ctx.closePath();
    }, col(spec.accent), col(spec.accentSh), lx, ly, 9);
    // bill pointing backward
    cel(ctx, (dx, dy) => {
      polyPath(ctx, [[-rx + 4 + dx, -22 + dy], [-rx - 52 + dx, -10 + hl.y * 0.3 + dy], [-rx - 50 + dx, 2 + dy], [-rx + 4 + dx, -6 + dy]]);
    }, col(spec.accent), col(spec.accentSh), lx, ly, 4, 4.5);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(8, -ry - 6, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === "curly") {
    cel(ctx, (dx, dy) => {
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (1.08 + i * 0.165);
        const cx = Math.cos(a) * 56 + dx + hl.x * 0.25;
        const cy = Math.sin(a) * 56 - 4 + dy - up * 10;
        ctx.moveTo(cx + 24, cy);
        ctx.arc(cx, cy, 24, 0, Math.PI * 2, false);
      }
      cap(dx, dy, -6);
    }, hair, hairSh, lx, ly, 8, 5);
  } else if (style === "bun") {
    cel(ctx, (dx, dy) => cap(dx, dy, 2), hair, hairSh, lx, ly, 9, 5);
  } else if (style === "topi") {
    cel(ctx, (dx, dy) => {
      ctx.moveTo(-rx + 4 + dx, -ry + 26 + dy);
      ctx.bezierCurveTo(-rx + 10 + dx, -ry - 24 + dy, rx - 10 + dx, -ry - 24 + dy, rx - 4 + dx, -ry + 26 + dy);
      ctx.closePath();
    }, col("#f6f2e6"), col("#cfc8b4"), lx, ly, 8);
    ctx.strokeStyle = "rgba(120,110,90,0.5)";
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 15, -ry + 24);
      ctx.lineTo(i * 12, -ry - 2);
      ctx.stroke();
    }
  } else if (style === "band") {
    cel(ctx, (dx, dy) => cap(dx, dy, -4), hair, hairSh, lx, ly, 9, 5);
    cel(ctx, (dx, dy) => {
      polyPath(ctx, [[-rx - 2 + dx, -22 + dy], [rx + 2 + dx, -22 + dy], [rx + 1 + dx, -4 + dy], [-rx - 1 + dx, -4 + dy]]);
    }, col(spec.accent), col(spec.accentSh), lx, ly, 4, 4.5);
  }
  if (spec.acc.includes("glasses") && !back) {
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(turn * 26 + sx * 24, 2, 21, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  void f;
}
