import { clamp, ik2, lerp, TAU, V2, Ctx, roundedPoly, mixHex } from "./util";
import { PAL, Face, celFill, drawHead, NEUTRAL } from "./face";

/* ------------------------------------------------------------------ */
/*  Skeleton constants (px, character unscaled)                        */
/* ------------------------------------------------------------------ */
export const B = {
  thigh: 150,
  shin: 145,
  foot: 26, // ankle height above sole
  torso: 205,
  upperArm: 112,
  foreArm: 104,
  neckToHead: 129,
};

export type HandMode = "relaxed" | "open" | "fist" | "point" | "grip" | "flat";

export interface ArmSpec {
  s?: number; // shoulder swing (0 = down, + = forward/up)
  e?: number; // elbow fold (+ = forearm folds forward/up)
  ab?: number; // abduction (outwards, front view)
  ik?: V2; // world hand target (overrides s/e)
  bend?: number; // elbow bend side override
  hand?: HandMode;
  over?: boolean; // draw above the head (hands on face / head)
  rot?: number; // extra hand rotation
}
export interface LegSpec {
  ik?: V2; // ankle world target
  ang?: number; // foot toe-up angle
  h?: number; // FK thigh
  k?: number; // FK knee bend
  plant?: number; // 0..1 contact weight (for contact shadow)
}

export interface Pose {
  x: number;
  hy: number; // hip height above ground
  gy: number; // ground y
  dir: 1 | -1;
  turn: number; // 0 front .. 1 side
  lean: number;
  squash: number;
  headTilt: number;
  yaw: number;
  pitch: number;
  armA: ArmSpec;
  armB: ArmSpec;
  legA: LegSpec;
  legB: LegSpec;
  breath: number; // 0..1
  shrug: number; // 0..1
  zip: number; // 0 open .. 1 closed
  beltOpen: number; // 0 fastened .. 1 hanging open
  pocketOut: number; // 0..1
  view: "front" | "side" | "back";
  tremor: number; // 0..1 whole-body shake amount
}

export function basePose(): Pose {
  return {
    x: 0, hy: 299, gy: 0, dir: 1, turn: 0.1, lean: 0, squash: 1, headTilt: 0, yaw: 0, pitch: 0,
    armA: { s: 0, e: 0.15, ab: 0.1, hand: "relaxed" },
    armB: { s: 0, e: 0.15, ab: 0.1, hand: "relaxed" },
    legA: { ik: [-40, 26], ang: 0, plant: 1 },
    legB: { ik: [40, 26], ang: 0, plant: 1 },
    breath: 0.5, shrug: 0, zip: 1, beltOpen: 0, pocketOut: 0, view: "front", tremor: 0,
  };
}

/* ------------------------------------------------------------------ */
/*  Rig solve                                                          */
/* ------------------------------------------------------------------ */
interface ArmJ { s: V2; e: V2; w: V2; ang: number }
interface LegJ { h: V2; k: V2; a: V2; ang: number }
export interface Rig {
  H: V2;
  pelvisAng: number;
  hipA: V2;
  hipB: V2;
  neck: V2;
  headC: V2;
  headAng: number; // in canvas rotation (already includes dir)
  psi: number; // normalised spine+head angle
  armA: ArmJ;
  armB: ArmJ;
  legA: LegJ;
  legB: LegJ;
  T: number;
  ww: number;
  cw: number;
  hs: number;
  shA: V2;
  shB: V2;
}

function torsoPt(p: Pose, hx: number, hy: number, ang: number, px: number, py: number): V2 {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return [hx + p.dir * (px * c - py * s), hy + (px * s + py * c)];
}

export function solveRig(p: Pose): Rig {
  const sq = p.squash;
  const trx = p.tremor ? Math.sin(p.tremor * 0 + 0) : 0; // placeholder (tremor applied by caller on pose)
  void trx;
  const hxw = p.x;
  const hyw = p.gy - p.hy;
  const T = B.torso * sq + p.breath * 3;
  const turn = clamp(p.turn, 0, 1);
  const ww = lerp(60, 36, turn);
  const cw = lerp(76, 46, turn);
  const hs = lerp(36, 6, turn);
  const pelvisAng = p.lean * 0.3;

  const shY = -(T - 26) - p.shrug * 14;
  const shX = lerp(72, 5, turn);
  const shA = torsoPt(p, hxw, hyw, p.lean, -shX, shY);
  const shB = torsoPt(p, hxw, hyw, p.lean, shX, shY);
  const neck = torsoPt(p, hxw, hyw, p.lean, 0, -T);
  const psi = p.lean + p.headTilt;
  const headC: V2 = [neck[0] + p.dir * Math.sin(psi) * B.neckToHead, neck[1] - Math.cos(psi) * B.neckToHead];

  const arm = (spec: ArmSpec, sh: V2, isA: boolean): ArmJ => {
    const L1 = B.upperArm;
    const L2 = B.foreArm;
    if (spec.ik) {
      const nx = (spec.ik[0] - sh[0]) * p.dir;
      const ny = spec.ik[1] - sh[1];
      let bend = spec.bend;
      if (bend === undefined) {
        bend = isA ? 1 : turn < 0.5 ? -1 : 1;
        if (turn < 0.5 && spec.ik[1] < sh[1] - 40) bend = -bend; // reaching up: elbow flares outwards
      }
      const r = ik2(0, 0, nx, ny, L1, L2, bend);
      const e: V2 = [sh[0] + p.dir * r.jx, sh[1] + r.jy];
      const w: V2 = [sh[0] + p.dir * r.ex, sh[1] + r.ey];
      return { s: sh, e, w, ang: Math.atan2(r.ex - r.jx, r.ey - r.jy) };
    }
    const ab = spec.ab ?? 0;
    const th1 = (spec.s ?? 0) + (isA ? -ab : ab);
    const th2 = th1 + (spec.e ?? 0);
    const e: V2 = [sh[0] + p.dir * Math.sin(th1) * L1, sh[1] + Math.cos(th1) * L1];
    const w: V2 = [e[0] + p.dir * Math.sin(th2) * L2, e[1] + Math.cos(th2) * L2];
    return { s: sh, e, w, ang: th2 };
  };
  const armA = arm(p.armA, shA, true);
  const armB = arm(p.armB, shB, false);

  const hipA = torsoPt(p, hxw, hyw, pelvisAng, -hs, 8);
  const hipB = torsoPt(p, hxw, hyw, pelvisAng, hs, 8);
  const leg = (spec: LegSpec, hp: V2): LegJ => {
    const L1 = B.thigh;
    const L2 = B.shin;
    if (spec.ik) {
      const nx = (spec.ik[0] - hp[0]) * p.dir;
      const ny = spec.ik[1] - hp[1];
      const r = ik2(0, 0, nx, ny, L1, L2, -1);
      // front view: the knee bends toward the camera, so foreshorten the sideways bend
      const f = lerp(0.3, 1, Math.min(1, turn * 1.5));
      const ul = Math.hypot(r.ex, r.ey) || 1;
      const ux = r.ex / ul;
      const uy = r.ey / ul;
      const pr = r.jx * ux + r.jy * uy;
      const px = r.jx - ux * pr;
      const py = r.jy - uy * pr;
      const kx = ux * pr + px * f;
      const ky = uy * pr + py * f;
      return {
        h: hp,
        k: [hp[0] + p.dir * kx, hp[1] + ky],
        a: [hp[0] + p.dir * r.ex, hp[1] + r.ey],
        ang: spec.ang ?? 0,
      };
    }
    const h = spec.h ?? 0;
    const k = spec.k ?? 0;
    const kn: V2 = [hp[0] + p.dir * Math.sin(h) * L1, hp[1] + Math.cos(h) * L1];
    const an: V2 = [kn[0] + p.dir * Math.sin(h - k) * L2, kn[1] + Math.cos(h - k) * L2];
    return { h: hp, k: kn, a: an, ang: spec.ang ?? 0 };
  };
  const legA = leg(p.legA, hipA);
  const legB = leg(p.legB, hipB);

  return { H: [hxw, hyw], pelvisAng, hipA, hipB, neck, headC, headAng: psi * p.dir, psi, armA, armB, legA, legB, T, ww, cw, hs, shA, shB };
}

export function headCenter(p: Pose): V2 {
  return solveRig(p).headC;
}

/** world position of a point given in torso-local coords (origin = hip, +x forward, y up negative) */
export function torsoWorld(p: Pose, px: number, py: number): V2 {
  return torsoPt(p, p.x, p.gy - p.hy, p.lean, px, py);
}
/** the zipper pull in world space (for hands + impact burst) */
export function flyWorld(p: Pose): V2 {
  const fx = clamp(p.turn, 0, 1) * 22;
  const pullY = lerp(36, -10, p.zip);
  return torsoWorld(p, fx, pullY);
}
export function beltWorld(p: Pose): V2 {
  const rr = solveRig(p);
  return torsoWorld(p, clamp(p.turn, 0, 1) * rr.ww * 0.85, -30);
}

/* ------------------------------------------------------------------ */
/*  Drawing                                                            */
/* ------------------------------------------------------------------ */
export interface DrawEnv {
  L: V2; // world light direction (towards light), unit
  time: number;
  hairLag: V2; // world-space lag vector for follow-through
  windX: number; // -1..1 wind push
  rim?: string | null;
  tint?: number;
}

function localLight(L: V2, dir: number, ang: number): V2 {
  const lx = L[0] * dir;
  const ly = L[1];
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return [lx * c + ly * s, -lx * s + ly * c];
}

function capsulePath(ax: number, ay: number, bx: number, by: number, w0: number, w1: number) {
  return (c: Ctx) => {
    const ang = Math.atan2(by - ay, bx - ax);
    c.arc(ax, ay, w0 / 2, ang + Math.PI / 2, ang + (3 * Math.PI) / 2);
    c.arc(bx, by, w1 / 2, ang - Math.PI / 2, ang + Math.PI / 2);
    c.closePath();
  };
}

function limb(ctx: Ctx, a: V2, b: V2, w0: number, w1: number, fill: string, sh: string, L: V2, lw = 7) {
  celFill(ctx, capsulePath(a[0], a[1], b[0], b[1], w0, w1), fill, sh, L, Math.min(w0, w1) * 0.42, PAL.outline, lw);
}

function drawShoe(ctx: Ctx, a: V2, dir: number, ang: number, L: V2, far: boolean) {
  ctx.save();
  ctx.translate(a[0], a[1]);
  ctx.scale(dir, 1);
  ctx.rotate(-ang);
  const Ll = localLight(L, dir, -ang);
  const upper = (c: Ctx) => {
    c.moveTo(-17, -16);
    c.lineTo(15, -16);
    c.lineTo(20, 2);
    c.bezierCurveTo(36, 6, 58, 8, 62, 22);
    c.lineTo(62, 28);
    c.lineTo(-24, 28);
    c.lineTo(-24, 4);
    c.closePath();
  };
  celFill(ctx, upper, far ? PAL.shoeSh : PAL.shoe, PAL.shoeSh, Ll, 16, PAL.outline, 6);
  // sole
  ctx.beginPath();
  ctx.moveTo(-25, 20);
  ctx.lineTo(63, 20);
  ctx.lineTo(63, 31);
  ctx.quadraticCurveTo(0, 35, -25, 31);
  ctx.closePath();
  ctx.fillStyle = PAL.sole;
  ctx.fill();
  ctx.lineWidth = 5.5;
  ctx.strokeStyle = PAL.outline;
  ctx.lineJoin = "round";
  ctx.stroke();
  // laces
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(22, 4);
  ctx.lineTo(30, -4);
  ctx.moveTo(32, 8);
  ctx.lineTo(40, 1);
  ctx.stroke();
  ctx.restore();
}

function drawHand(ctx: Ctx, w: V2, ang: number, dir: number, mode: HandMode, L: V2, rot = 0, t = 0) {
  ctx.save();
  ctx.translate(w[0], w[1]);
  ctx.scale(dir, 1);
  ctx.rotate(-ang + rot);
  const Ll = localLight(L, dir, -(-ang + rot));
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const skin = PAL.skin;
  const sh = PAL.skinSh;
  const palm = (c: Ctx) => {
    roundedPoly(c, [[-18, -6], [18, -6], [19, 34], [-19, 34]], 14);
  };
  const finger = (x: number, y0: number, len: number, wd: number, angle: number) => {
    ctx.save();
    ctx.translate(x, y0);
    ctx.rotate(angle);
    celFill(ctx, capsulePath(0, 0, 0, len, wd, wd * 0.9), skin, sh, Ll, 3, PAL.outline, 4.5);
    ctx.restore();
  };
  const thumb = (a: number, len: number) => {
    ctx.save();
    ctx.translate(15, 12);
    ctx.rotate(a);
    celFill(ctx, capsulePath(0, 0, 0, len, 13, 11), skin, sh, Ll, 3, PAL.outline, 4.5);
    ctx.restore();
  };
  if (mode === "open") {
    thumb(-0.85, 27);
    const xs = [-13.5, -4.5, 4.5, 13.5];
    const ls = [26, 32, 30, 24];
    xs.forEach((x, i) => finger(x, 28, ls[i], 10.5, (i - 1.5) * -0.14));
    celFill(ctx, palm, skin, sh, Ll, 9, PAL.outline, 5);
  } else if (mode === "point") {
    celFill(ctx, palm, skin, sh, Ll, 9, PAL.outline, 5);
    thumb(-0.5, 20);
    finger(-4, 28, 38, 11, 0);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(-14 + (i + 1) * 9 - 2 + (i > 0 ? 6 : 0), 40, 7, 0, TAU);
      ctx.fillStyle = skin;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = PAL.outline;
      ctx.stroke();
    }
  } else if (mode === "fist" || mode === "grip") {
    const big = mode === "grip" ? 1.1 : 1;
    ctx.scale(big, big);
    celFill(ctx, (c) => roundedPoly(c, [[-20, -6], [20, -6], [21, 40], [-21, 40]], 16), skin, sh, Ll, 9, PAL.outline, 5.5);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = PAL.outline;
    for (const y of [10, 20, 30]) {
      ctx.beginPath();
      ctx.moveTo(-18, y);
      ctx.lineTo(10, y);
      ctx.stroke();
    }
    celFill(ctx, capsulePath(18, 6, 6, 32, 13, 12), skin, sh, Ll, 3, PAL.outline, 4.5);
  } else if (mode === "flat") {
    celFill(ctx, (c) => roundedPoly(c, [[-18, -6], [18, -6], [18, 62], [-18, 62]], 15), skin, sh, Ll, 8, PAL.outline, 5.5);
    ctx.lineWidth = 3;
    ctx.strokeStyle = PAL.skinSh;
    for (const x of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(x, 44);
      ctx.lineTo(x, 60);
      ctx.stroke();
    }
    thumb(-0.35, 28);
  } else {
    // relaxed: slightly curled
    const xs = [-13, -4.5, 4.5, 13];
    const ls = [18, 22, 21, 16];
    xs.forEach((x, i) => finger(x, 28, ls[i], 10, (i - 1.5) * -0.05 + 0.1 * Math.sin(t * 1.3 + i)));
    celFill(ctx, palm, skin, sh, Ll, 9, PAL.outline, 5);
    thumb(-0.55, 22);
  }
  ctx.restore();
}

/** Draw the whole hero in world coordinates (camera transform already applied). */
export function drawHero(ctx: Ctx, p: Pose, face: Face, env: DrawEnv) {
  const r = solveRig(p);
  const L = env.L;
  const dir = p.dir;
  const turn = clamp(p.turn, 0, 1);
  const back = p.view === "back";
  const side = p.view === "side";
  const jeans = PAL.jeans;
  const jeansSh = PAL.jeansSh;

  // ---------- legs ----------
  const drawLeg = (lg: LegJ, far: boolean) => {
    const fill = far ? mixHex(jeans, "#1b2a60", 0.25) : jeans;
    const shd = far ? mixHex(jeansSh, "#101a40", 0.3) : jeansSh;
    limb(ctx, lg.k, lg.a, 54, 42, fill, shd, L, 7);
    limb(ctx, lg.h, lg.k, 66, 56, fill, shd, L, 7);
    // knee crease (cel detail)
    ctx.beginPath();
    ctx.arc(lg.k[0], lg.k[1], 9, 0, TAU);
    ctx.fillStyle = shd;
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;
    drawShoe(ctx, lg.a, dir, lg.ang, L, far);
  };
  drawLeg(r.legA, true);
  drawLeg(r.legB, false);

  // far arm behind body in profile-ish views
  const drawArm = (arm: ArmJ, spec: ArmSpec, far: boolean) => {
    const skin = PAL.skin;
    const sh = PAL.skinSh;
    const sleeve = far ? mixHex(PAL.shirt, "#7a2c0c", 0.18) : PAL.shirt;
    const sleeveSh = far ? mixHex(PAL.shirtSh, "#5a1c08", 0.25) : PAL.shirtSh;
    limb(ctx, arm.e, arm.w, 36, 30, skin, sh, L, 6.5);
    limb(ctx, arm.s, arm.e, 40, 36, skin, sh, L, 6.5);
    // short sleeve covers 58% of the upper arm
    const m: V2 = [lerp(arm.s[0], arm.e[0], 0.62), lerp(arm.s[1], arm.e[1], 0.62)];
    limb(ctx, arm.s, m, 56, 50, sleeve, sleeveSh, L, 7);
    drawHand(ctx, arm.w, arm.ang, dir, spec.hand ?? "relaxed", L, spec.rot ?? 0, env.time);
  };
  if (turn >= 0.65 && !p.armA.over) drawArm(r.armA, p.armA, true);

  // ---------- pelvis (jeans) ----------
  ctx.save();
  ctx.translate(r.H[0], r.H[1]);
  ctx.scale(dir, 1);
  ctx.rotate(r.pelvisAng);
  {
    const Ll = localLight(L, dir, r.pelvisAng);
    const hw = r.ww + 8;
    const pelvis = (c: Ctx) => {
      roundedPoly(c, [[-hw + 2, -42], [hw - 2, -42], [hw + 2, 26], [-hw - 2, 26]], 16);
    };
    // fill + shadow, outline only on the sides/top (legs continue the lower outline)
    ctx.beginPath();
    pelvis(ctx);
    ctx.fillStyle = jeans;
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    pelvis(ctx);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(-400, -400, 800, 800);
    ctx.save();
    ctx.translate(Ll[0] * 26, Ll[1] * 26);
    pelvis(ctx);
    ctx.restore();
    ctx.fillStyle = jeansSh;
    ctx.fill("evenodd");
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-hw - 2, 20);
    ctx.lineTo(-hw + 2, -26);
    ctx.quadraticCurveTo(-hw + 2, -42, -hw + 18, -42);
    ctx.lineTo(hw - 18, -42);
    ctx.quadraticCurveTo(hw - 2, -42, hw - 2, -26);
    ctx.lineTo(hw + 2, 20);
    ctx.lineWidth = 7;
    ctx.strokeStyle = PAL.outline;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();

  // ---------- shirt torso ----------
  ctx.save();
  ctx.translate(r.H[0], r.H[1]);
  ctx.scale(dir, 1);
  ctx.rotate(p.lean);
  const Lt = localLight(L, dir, p.lean);
  const T = r.T;
  const shirt = (c: Ctx) => {
    roundedPoly(
      c,
      [
        [-r.ww, -30],
        [-r.cw - 2, -T + 44],
        [-r.cw + 6, -T + 14],
        [-34, -T - 2],
        [34, -T - 2],
        [r.cw - 6, -T + 14],
        [r.cw + 2, -T + 44],
        [r.ww, -30],
      ],
      26,
    );
  };
  celFill(ctx, shirt, PAL.shirt, PAL.shirtSh, Lt, 34, PAL.outline, 7, () => {
    // ONE fold shadow: diagonal crease shape from the belly (moves with lean)
    ctx.save();
    ctx.beginPath();
    shirt(ctx);
    ctx.clip();
    ctx.beginPath();
    const side2 = Lt[0] > 0 ? -1 : 1;
    ctx.moveTo(side2 * r.ww * 0.2, -26);
    ctx.quadraticCurveTo(side2 * r.ww * 0.5, -T * 0.4, side2 * (r.cw * 0.2), -T * 0.55);
    ctx.lineTo(side2 * r.ww * 0.55, -T * 0.55 + 16);
    ctx.quadraticCurveTo(side2 * r.ww * 0.8, -T * 0.35, side2 * r.ww * 0.6, -26);
    ctx.closePath();
    ctx.fillStyle = PAL.shirtSh;
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.restore();
  });
  // ---------- belt ----------
  const bx = back ? 0 : turn * r.ww * 0.85;
  {
    const hw = r.ww + 4;
    ctx.beginPath();
    roundedPoly(ctx, [[-hw, -42], [hw, -42], [hw, -18], [-hw, -18]], 5);
    ctx.fillStyle = PAL.belt;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = PAL.outline;
    ctx.stroke();
    if (!back) {
      const open = p.beltOpen;
      if (open < 0.5) {
        ctx.beginPath();
        roundedPoly(ctx, [[bx - 20, -47], [bx + 20, -47], [bx + 20, -13], [bx - 20, -13]], 6);
        ctx.fillStyle = PAL.buckle;
        ctx.fill();
        ctx.lineWidth = 5.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx - 3, -40);
        ctx.lineTo(bx - 3, -20);
        ctx.lineWidth = 5;
        ctx.stroke();
        // belt tail tucked
        ctx.beginPath();
        roundedPoly(ctx, [[bx + 22, -38], [bx + 52, -38], [bx + 52, -24], [bx + 22, -24]], 4);
        ctx.fillStyle = PAL.belt;
        ctx.fill();
        ctx.lineWidth = 4.5;
        ctx.stroke();
      } else {
        // open belt: strap with buckle dangling, swinging
        const sw = Math.sin(env.time * 9) * 0.12 * (0.6 + open);
        ctx.save();
        ctx.translate(bx - 16, -22);
        ctx.rotate(sw);
        ctx.beginPath();
        roundedPoly(ctx, [[-10, 0], [10, 0], [10, 58], [-10, 58]], 4);
        ctx.fillStyle = PAL.belt;
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.beginPath();
        roundedPoly(ctx, [[-17, 52], [17, 52], [17, 84], [-17, 84]], 5);
        ctx.fillStyle = PAL.buckle;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.translate(bx + 16, -22);
        ctx.rotate(-sw * 0.7);
        ctx.beginPath();
        roundedPoly(ctx, [[-10, 0], [10, 0], [10, 40], [-10, 40]], 4);
        ctx.fillStyle = PAL.belt;
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  // ---------- fly + zipper ----------
  if (!back && turn < 0.9) {
    const fx = turn * 22;
    ctx.save();
    ctx.translate(0, 0);
    const top = -16;
    const bot = 40;
    const pullY = lerp(bot - 4, top + 6, p.zip);
    // open part: narrow dark gap (PG cartoon)
    if (p.zip < 0.98) {
      ctx.beginPath();
      ctx.moveTo(fx - 1, pullY);
      ctx.lineTo(fx - 7, bot);
      ctx.lineTo(fx + 7, bot);
      ctx.closePath();
      ctx.fillStyle = "#101a3e";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(fx, top);
    ctx.lineTo(fx, pullY);
    ctx.lineWidth = 4.5;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#16225a";
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(fx, top);
    ctx.lineTo(fx, bot);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(23,15,31,0.55)";
    ctx.stroke();
    // slider + pull tab
    ctx.beginPath();
    roundedPoly(ctx, [[fx - 8, pullY - 7], [fx + 8, pullY - 7], [fx + 8, pullY + 11], [fx - 8, pullY + 11]], 4);
    ctx.fillStyle = "#dfe6ee";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PAL.outline;
    ctx.stroke();
    ctx.beginPath();
    roundedPoly(ctx, [[fx - 5, pullY + 11], [fx + 5, pullY + 11], [fx + 5, pullY + 26], [fx - 5, pullY + 26]], 3);
    ctx.fillStyle = "#c3ccd8";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // pocket linings pulled out (white flaps)
  if (p.pocketOut > 0.02 && !back) {
    for (const s of [-1, 1]) {
      const px = s * (r.ww - 2);
      ctx.save();
      ctx.translate(px, -4);
      const sw = Math.sin(env.time * 3 + s) * 0.05 * p.pocketOut;
      ctx.rotate(s * 0.18 * p.pocketOut + sw);
      ctx.scale(p.pocketOut, p.pocketOut);
      ctx.beginPath();
      roundedPoly(ctx, [[-4, 0], [s * 38, 0], [s * 38, 66], [-4, 66]], 9);
      ctx.fillStyle = "#f1efe9";
      ctx.fill();
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = PAL.outline;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 6, 12);
      ctx.lineTo(s * 30, 12);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#b9b6ad";
      ctx.stroke();
      ctx.restore();
    }
  }
  // back view: shirt seam
  if (back) {
    ctx.beginPath();
    ctx.moveTo(0, -T + 10);
    ctx.lineTo(0, -40);
    ctx.lineWidth = 4;
    ctx.strokeStyle = PAL.shirtSh;
    ctx.stroke();
  }
  ctx.restore();

  // ---------- neck ----------
  ctx.save();
  ctx.translate(r.neck[0], r.neck[1]);
  ctx.scale(dir, 1);
  ctx.rotate(r.psi * 0.7 + p.lean * 0.3);
  {
    const Ln = localLight(L, dir, r.psi * 0.7 + p.lean * 0.3);
    celFill(ctx, (c) => roundedPoly(c, [[-22, 8], [22, 8], [20, -60], [-20, -60]], 8), PAL.skin, PAL.skinSh, Ln, 22, PAL.outline, 6.5);
    if (!back) {
      // crew-neck collar
      ctx.beginPath();
      ctx.ellipse(0, 6, 34, 16, 0, 0, Math.PI);
      ctx.lineWidth = 11;
      ctx.strokeStyle = PAL.outline;
      ctx.stroke();
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = PAL.shirtSh;
      ctx.stroke();
    }
  }
  ctx.restore();

  // ---------- near arm / far arm in front of body ----------
  if (turn < 0.65 && !p.armA.over) drawArm(r.armA, p.armA, true);
  if (!p.armB.over) drawArm(r.armB, p.armB, false);

  // ---------- head ----------
  ctx.save();
  ctx.translate(r.headC[0], r.headC[1]);
  ctx.scale(dir, 1);
  ctx.rotate(r.psi);
  {
    const Lh = localLight(L, dir, r.psi);
    // convert world lag to head-local
    const lx = env.hairLag[0] * dir;
    const ly = env.hairLag[1];
    const c = Math.cos(r.psi);
    const s = Math.sin(r.psi);
    const lag: V2 = [lx * c + ly * s + env.windX * 10, -lx * s + ly * c];
    drawHead(ctx, {
      face,
      yaw: p.yaw,
      pitch: p.pitch,
      view: p.view,
      L: Lh,
      hairLag: lag,
      time: env.time,
    });
  }
  ctx.restore();

  if (p.armA.over) drawArm(r.armA, p.armA, true);
  if (p.armB.over) drawArm(r.armB, p.armB, false);
  void side;
}

/** Segments (world coords) for projected floor shadows */
export function shadowSegments(p: Pose): { a: V2; b: V2; w: number }[] {
  const r = solveRig(p);
  const out: { a: V2; b: V2; w: number }[] = [];
  const hip: V2 = r.H;
  const chest: V2 = r.neck;
  out.push({ a: hip, b: chest, w: r.cw * 1.9 });
  out.push({ a: chest, b: r.headC, w: 190 });
  for (const lg of [r.legA, r.legB]) {
    out.push({ a: lg.h, b: lg.k, w: 60 });
    out.push({ a: lg.k, b: lg.a, w: 48 });
    out.push({ a: lg.a, b: [lg.a[0] + p.dir * 50, lg.a[1] + 20], w: 36 });
  }
  for (const ar of [r.armA, r.armB]) {
    out.push({ a: ar.s, b: ar.e, w: 42 });
    out.push({ a: ar.e, b: ar.w, w: 32 });
  }
  return out;
}

export { NEUTRAL };
