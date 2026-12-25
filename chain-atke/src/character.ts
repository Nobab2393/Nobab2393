import { V2, clamp, ik2, lerp, mixC, shade, lite, mulberry, noise1, TAU } from "./util";
import { Vis, VIS } from "./lipsync";

/* ───────────────────────── FACE ───────────────────────── */
export interface Face {
  browL: number; browR: number; angL: number; angR: number;
  eyeL: number; eyeR: number; lookX: number; lookY: number; pupil: number;
  smile: number; smirk: number; open: number; wide: number; round: number; teeth: number;
  blush: number; sweat: number; tears: number; pale: number; cheek: number; vein: number;
  happy: number; tremble: number; dart: number; nose: number;
}
export const FACE_KEYS = [
  "browL","browR","angL","angR","eyeL","eyeR","lookX","lookY","pupil","smile","smirk","open","wide","round","teeth",
  "blush","sweat","tears","pale","cheek","vein","happy","tremble","dart","nose",
] as (keyof Face)[];

export const NEUTRAL: Face = {
  browL: 0, browR: 0, angL: 0, angR: 0, eyeL: 1, eyeR: 1, lookX: 0, lookY: 0, pupil: 1,
  smile: 0.05, smirk: 0, open: 0, wide: 0, round: 0, teeth: 0, blush: 0, sweat: 0, tears: 0,
  pale: 0, cheek: 0, vein: 0, happy: 0, tremble: 0, dart: 0, nose: 0,
};

export const EXPR: Record<string, Partial<Face>> = {
  neutral: {},
  deadpan: { eyeL: 0.72, eyeR: 0.72, browL: -0.25, browR: -0.25, smile: -0.05 },
  flat: { eyeL: 0.7, eyeR: 0.7, browL: -0.3, browR: -0.3, smile: -0.12, lookY: -0.1 },
  joy: { browL: 0.5, browR: 0.5, happy: 1, smile: 1, open: 0.35, wide: 1, teeth: 1, cheek: 1, blush: 0.3 },
  grin: { browL: 0.4, browR: 0.3, eyeL: 0.8, eyeR: 0.8, smile: 0.9, smirk: 0.3, open: 0.12, wide: 1, teeth: 0.9, cheek: 0.7 },
  polite: { browL: 0.25, browR: 0.2, eyeL: 0.9, eyeR: 0.9, smile: 0.55, cheek: 0.35, nose: 0 },
  relief: { eyeL: 0.5, eyeR: 0.5, browL: 0.35, browR: 0.35, angL: -0.4, angR: -0.4, smile: 0.8, blush: 0.4, cheek: 0.7, tears: 0.55, open: 0.18, wide: 0.6 },
  sad: { browL: 0.25, browR: 0.25, angL: -1, angR: -1, eyeL: 0.7, eyeR: 0.7, lookY: 0.6, smile: -0.8, tears: 0.55, tremble: 0.5 },
  worry: { browL: 0.45, browR: 0.3, angL: -0.8, angR: -0.7, eyeL: 0.95, eyeR: 0.9, smile: -0.45, lookY: 0.25, sweat: 0.5, tremble: 0.3 },
  anger: { browL: -0.6, browR: -0.6, angL: 1, angR: 1, eyeL: 0.72, eyeR: 0.72, smile: -0.7, teeth: 0.9, wide: 0.8, open: 0.1, vein: 1, blush: 0.55, nose: 1 },
  fear: { browL: 0.9, browR: 0.9, angL: -0.8, angR: -0.8, eyeL: 1.3, eyeR: 1.3, pupil: 0.5, open: 0.45, wide: 0.5, teeth: 0.4, smile: -0.6, pale: 0.8, sweat: 1, tremble: 1 },
  terror: { browL: 1, browR: 1, angL: -0.9, angR: -0.9, eyeL: 1.4, eyeR: 1.4, pupil: 0.4, open: 0.7, wide: 0.6, teeth: 0.6, smile: -0.7, pale: 1, sweat: 1, tremble: 1 },
  shock: { browL: 1, browR: 1, eyeL: 1.3, eyeR: 1.3, pupil: 0.55, open: 0.85, wide: 0.15, round: 0.4, smile: 0, pale: 0.4 },
  disgust: { browL: -0.1, browR: -0.3, angL: 0.5, angR: 0.7, eyeL: 0.6, eyeR: 0.6, smile: -0.7, nose: 1, teeth: 0.5, open: 0.12 },
  smug: { browL: 0.7, browR: -0.2, angL: 0.2, angR: 0.4, eyeL: 0.7, eyeR: 0.72, smile: 0.35, smirk: 0.9, cheek: 0.3, lookX: 0.5 },
  doubt: { browL: 0.8, browR: -0.35, angL: 0.1, angR: 0.5, eyeL: 0.75, eyeR: 0.65, smile: -0.1, smirk: -0.6, lookX: 0.6 },
  think: { browL: 0.5, browR: -0.1, eyeL: 0.8, eyeR: 0.8, lookX: 0.5, lookY: -0.6, smile: -0.1, smirk: -0.4 },
  strain: { eyeL: 0.28, eyeR: 0.3, browL: -0.3, browR: -0.3, angL: 0.8, angR: 0.8, smile: -0.5, teeth: 1, wide: 0.9, open: 0.15, sweat: 1, blush: 0.85, vein: 0.6, tremble: 0.7 },
  panic: { browL: 0.9, browR: 0.8, angL: -0.9, angR: -0.9, eyeL: 1.25, eyeR: 1.25, pupil: 0.55, smile: -0.5, open: 0.3, wide: 0.7, teeth: 0.5, sweat: 1, pale: 0.4, dart: 1, tremble: 0.8 },
  resolve: { browL: -0.3, browR: -0.3, angL: 0.8, angR: 0.8, eyeL: 0.85, eyeR: 0.85, smile: -0.2, teeth: 0.6, open: 0.05, wide: 0.7, sweat: 0.6, blush: 0.3 },
  scream: { eyeL: 0.12, eyeR: 0.12, browL: 0.2, browR: 0.2, angL: -0.9, angR: -0.9, open: 1, wide: 0.3, round: 0.2, tears: 1, sweat: 1, blush: 0.9, smile: -0.3, vein: 1, teeth: 0.3, tremble: 1 },
  squeak: { eyeL: 0.5, eyeR: 0.5, browL: 0.7, browR: 0.7, angL: -1, angR: -1, round: 0.8, open: 0.25, smile: -0.2, sweat: 1, blush: 0.9, pale: 0.2 },
  impressed: { browL: 0.9, browR: 0.5, eyeL: 1.1, eyeR: 1.05, smile: 0.3, smirk: 0.5, open: 0.1 },
  gasp: { browL: 1, browR: 0.9, eyeL: 1.3, eyeR: 1.25, pupil: 0.6, open: 0.7, round: 0.5, smile: 0 },
  bored: { eyeL: 0.55, eyeR: 0.55, browL: -0.1, browR: -0.1, smile: -0.2, lookX: -0.3 },
  urgent: { browL: 0.5, browR: 0.5, angL: -0.6, angR: -0.6, eyeL: 1.05, eyeR: 1.05, smile: -0.4, teeth: 0.5, wide: 0.6, open: 0.12, sweat: 0.6, blush: 0.5 },
  yawn: { eyeL: 0.2, eyeR: 0.2, open: 0.9, wide: 0.1, round: 0.4, tears: 0.3 },
};

/* ───────────────────────── CONFIG / STATE ───────────────────────── */
export interface CharCfg {
  name: string; skin: string; hair: string; hairStyle: "spiky" | "bald" | "cap" | "long" | "bun";
  capColor?: string; outfit: "suit" | "polo" | "kurta"; top: string; shirt: string; tie?: string; collar?: string;
  pants: string; shoes: string; glasses?: boolean; stache?: boolean; width: number; belly: number; headW: number;
  pitch: number; seed: number;
}

export interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; max: number;
  kind: string; size: number; col: string; g: number; rot?: number; vr?: number; floor?: number; drag?: number;
}

export interface CharState {
  cfg: CharCfg; face: Face; tgt: Face; rate: number;
  blinkT: number; nextBlink: number; blink: number;
  vis: Vis; vE: number; mouth: { open: number; wide: number; round: number; teeth: number };
  lag: V2; lagV: V2; prevHead: V2; hv: V2;
  sunglasses: number; zip: number; speaking: boolean; rnd: () => number;
  grounded: [boolean, boolean]; time: number; shoutK: number;
}

export function newChar(cfg: CharCfg): CharState {
  const rnd = mulberry(cfg.seed);
  return {
    cfg, face: { ...NEUTRAL }, tgt: { ...NEUTRAL }, rate: 10,
    blinkT: -1, nextBlink: 1 + rnd() * 2, blink: 0,
    vis: VIS.rest, vE: 1, mouth: { open: 0, wide: 0, round: 0, teeth: 0 },
    lag: { x: 0, y: 0 }, lagV: { x: 0, y: 0 }, prevHead: { x: 0, y: 0 }, hv: { x: 0, y: 0 },
    sunglasses: 0, zip: 0, speaking: false, rnd, grounded: [true, true], time: 0, shoutK: 1,
  };
}

export function setExpr(cs: CharState, name: string, k = 1, rate = 10) {
  const e = EXPR[name] || {};
  const t = { ...NEUTRAL } as Face;
  for (const key of FACE_KEYS) {
    const target = (e[key] ?? NEUTRAL[key]) as number;
    t[key] = lerp(NEUTRAL[key], target, k);
  }
  cs.tgt = t;
  cs.rate = rate;
}

/* ───────────────────────── POSE ───────────────────────── */
export interface Hand { x: number; y: number; abs?: boolean }
export interface Pose {
  x: number; y: number; s: number; facing: 1 | -1;
  hipX: number; hipY: number; lean: number;
  headTilt: number; headNod: number; headFwd: number; yaw: number; back: boolean;
  footL: V2; footR: V2; toeL: number; toeR: number;
  handL: Hand; handR: Hand; fingL: number; fingR: number;
  squash: number; noLegs: boolean; alpha: number; breath: number; visible: boolean;
}
export function mkPose(p: Partial<Pose> = {}): Pose {
  return {
    x: 540, y: 1300, s: 1.2, facing: 1, hipX: 0, hipY: 0, lean: 0, headTilt: 0, headNod: 0, headFwd: 0, yaw: 0.35, back: false,
    footL: { x: -36, y: 0 }, footR: { x: 36, y: 0 }, toeL: 0, toeR: 0,
    handL: { x: -4, y: 158 }, handR: { x: 6, y: 158 }, fingL: 0, fingR: 0,
    squash: 1, noLegs: false, alpha: 1, breath: 0, visible: true, ...p,
  };
}

/* ───────────────────────── RIG SOLVE ───────────────────────── */
const THIGH = 95, SHIN = 95, ANKLE = 24, PELV = 226, TORSO = 150, SHW = 56, UPA = 90, FORE = 88;

export interface Rig {
  pelvis: V2; torsoRot: number; hipL: V2; hipR: V2; kneeL: V2; kneeR: V2; ankleL: V2; ankleR: V2;
  shoulder: V2; shL: V2; shR: V2; elbL: V2; elbR: V2; hL: V2; hR: V2; neckTop: V2; head: V2; headRot: number;
}
export function solveRig(p: Pose, cfg: CharCfg): Rig {
  const w = cfg.width;
  const pelvis = { x: p.hipX, y: -PELV + p.hipY };
  const hipL = { x: pelvis.x - 15 * w, y: pelvis.y + 22 };
  const hipR = { x: pelvis.x + 15 * w, y: pelvis.y + 22 };
  const aL = { x: p.footL.x, y: p.footL.y - ANKLE };
  const aR = { x: p.footR.x, y: p.footR.y - ANKLE };
  const lL = ik2(hipL.x, hipL.y, aL.x, aL.y, THIGH, SHIN, -1);
  const lR = ik2(hipR.x, hipR.y, aR.x, aR.y, THIGH, SHIN, -1);
  const tr = p.lean;
  const up = { x: Math.sin(tr), y: -Math.cos(tr) };
  const right = { x: Math.cos(tr), y: Math.sin(tr) };
  const shoulder = { x: pelvis.x + up.x * TORSO, y: pelvis.y + up.y * TORSO };
  const sw = SHW * w;
  const shL = { x: shoulder.x - right.x * sw, y: shoulder.y - right.y * sw + 6 };
  const shR = { x: shoulder.x + right.x * sw, y: shoulder.y + right.y * sw + 6 };
  const tgt = (sh: V2, h: Hand) => (h.abs ? { x: h.x, y: h.y } : { x: sh.x + h.x, y: sh.y + h.y });
  const aL2 = ik2(shL.x, shL.y, tgt(shL, p.handL).x, tgt(shL, p.handL).y, UPA, FORE, 1);
  const aR2 = ik2(shR.x, shR.y, tgt(shR, p.handR).x, tgt(shR, p.handR).y, UPA, FORE, 1);
  const neckTop = { x: shoulder.x + Math.sin(tr * 0.5) * 24 + p.headFwd * 0.4, y: shoulder.y - Math.cos(tr * 0.5) * 24 };
  const headRot = tr * 0.45 + p.headTilt;
  const head = { x: neckTop.x + Math.sin(headRot) * 70 + p.headFwd * 0.6, y: neckTop.y - Math.cos(headRot) * 70 + p.headNod };
  return {
    pelvis, torsoRot: tr, hipL, hipR, kneeL: lL.j, kneeR: lR.j, ankleL: lL.end, ankleR: lR.end,
    shoulder, shL, shR, elbL: aL2.j, elbR: aR2.j, hL: aL2.end, hR: aR2.end, neckTop, head, headRot,
  };
}

/* ───────────────────────── DRAW HELPERS ───────────────────────── */
type Ctx = CanvasRenderingContext2D;
const INK = "#17141f";

function cel(ctx: Ctx, path: (c: Ctx) => void, base: string, lx: number, ly: number, amt: number, lw = 6, outline = true) {
  ctx.beginPath(); path(ctx);
  ctx.fillStyle = shade(base); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.translate(lx * amt, ly * amt);
  ctx.beginPath(); path(ctx);
  ctx.fillStyle = base; ctx.fill();
  ctx.restore();
  if (outline) {
    ctx.beginPath(); path(ctx);
    ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = "round"; ctx.stroke();
  }
}
function poly(ctx: Ctx, pts: V2[]) {
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
}
function limb(ctx: Ctx, pts: V2[], w: number, color: string, lx: number, ly: number) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  poly(ctx, pts); ctx.lineWidth = w + 9; ctx.strokeStyle = INK; ctx.stroke();
  poly(ctx, pts); ctx.lineWidth = w; ctx.strokeStyle = shade(color); ctx.stroke();
  ctx.save(); ctx.translate(lx * w * 0.2, ly * w * 0.2);
  poly(ctx, pts); ctx.lineWidth = w * 0.6; ctx.strokeStyle = color; ctx.stroke();
  ctx.restore();
}
function ell(c: Ctx, x: number, y: number, rx: number, ry: number) {
  c.moveTo(x + rx, y); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, TAU);
}

function drawHand(ctx: Ctx, h: V2, dir: number, n: number, skin: string, lx: number, ly: number) {
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(dir + Math.PI / 2); // dir: forearm direction angle
  // after rotate: local -y points along the forearm direction (fingers extend toward -y)
  const sp = [-0.36, -0.12, 0.12, 0.36];
  // fingers behind palm
  for (let i = 0; i < 4; i++) {
    if (i < Math.min(n, 4)) {
      const a = sp[i];
      const bx = Math.sin(a) * 14, by = -Math.cos(a) * 14;
      const tx = Math.sin(a) * 40, ty = -Math.cos(a) * 40;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.lineWidth = 17; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.lineWidth = 10; ctx.strokeStyle = skin; ctx.stroke();
    }
  }
  // thumb
  const th = n >= 5;
  ctx.lineCap = "round";
  const ta = th ? -1.15 : -0.9;
  const tl = th ? 34 : 16;
  ctx.beginPath(); ctx.moveTo(Math.sin(ta) * 12, -Math.cos(ta) * 8); ctx.lineTo(Math.sin(ta) * tl, -Math.cos(ta) * tl * (th ? 0.9 : 0.8));
  ctx.lineWidth = 17; ctx.strokeStyle = INK; ctx.stroke();
  ctx.lineWidth = 10; ctx.strokeStyle = skin; ctx.stroke();
  // palm
  cel(ctx, (c) => { ell(c, 0, 0, 21, 19); }, skin, lx, ly, 6, 5);
  // curled finger knuckles
  if (n < 4) {
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    for (let i = Math.max(n, 0); i < 4; i++) {
      const a = sp[i];
      ctx.beginPath(); ctx.arc(Math.sin(a) * 15, -Math.cos(a) * 14, 6, 0, TAU); ctx.stroke();
    }
  }
  ctx.restore();
}

function skinOf(cs: CharState) {
  const f = cs.face;
  let s = cs.cfg.skin;
  if (f.pale > 0.02) s = mixC(s, "#cfe0c4", f.pale * 0.55);
  if (f.blush > 0.02) s = mixC(s, "#e2554f", f.blush * 0.3);
  return s;
}

/* ───────────────────────── MAIN DRAW ───────────────────────── */
export interface Env { lightX: number; shadowLen: number; time: number }

export function drawChar(ctx: Ctx, cs: CharState, pose: Pose, env: Env) {
  if (!pose.visible) return;
  const cfg = cs.cfg;
  const rig = solveRig(pose, cfg);
  const dirSign = env.lightX >= pose.x ? 1 : -1;
  const lxW = dirSign * Math.max(0.35, Math.min(1, Math.abs(env.lightX - pose.x) / 450));
  const lx = lxW * pose.facing; // local light x (toward light)
  const ly = -0.55;
  const skin = skinOf(cs);
  const s = pose.s;

  // ground shadows (world space)
  const lift = Math.max(0, -Math.min(pose.footL.y, pose.footR.y));
  const sh = clamp(1 - lift / 260, 0.35, 1);
  ctx.save();
  ctx.globalAlpha = pose.alpha;
  ctx.fillStyle = "rgba(25,12,55,0.26)";
  ctx.beginPath();
  ell(ctx, pose.x - lxW * env.shadowLen * 70 * s, pose.y + 2, (80 + env.shadowLen * 60) * s * sh, 16 * s * sh);
  ctx.fill();
  if (!pose.noLegs) {
    for (const [f, side] of [[pose.footL, -1], [pose.footR, 1]] as [V2, number][]) {
      void side;
      const a = clamp(0.55 + f.y / 90, 0.12, 0.55);
      ctx.fillStyle = `rgba(20,8,45,${a})`;
      ctx.beginPath();
      ell(ctx, pose.x + (f.x + 8) * pose.facing * s, pose.y + 3, 34 * s * clamp(1 + f.y / 160, 0.5, 1), 9 * s);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = pose.alpha;
  ctx.translate(pose.x, pose.y);
  ctx.scale(s * pose.facing * (1 + (1 - pose.squash) * 0.6), s * pose.squash);

  const sleeve = cfg.outfit === "suit" ? cfg.top : cfg.top;
  const shortSleeve = cfg.outfit !== "suit";
  const w = cfg.width;

  // long back hair
  if (cfg.hairStyle === "long") {
    ctx.save(); ctx.translate(rig.head.x, rig.head.y); ctx.rotate(rig.headRot);
    cel(ctx, (c) => {
      c.moveTo(-92, -20); c.bezierCurveTo(-110, 90, -96, 150, -60, 175); c.lineTo(70 - cs.lag.x * 0.5, 175);
      c.bezierCurveTo(100, 140, 108, 60, 92, -20); c.bezierCurveTo(90, -100, -90, -100, -92, -20);
    }, cfg.hair, lx, ly, 12);
    ctx.restore();
  }

  // legs
  const legCol = cfg.pants;
  if (!pose.noLegs) {
    const farShade = (c: string) => mixC(c, "#1d1642", 0.1);
    // far leg (L)
    limb(ctx, [rig.hipL, rig.kneeL], 48 * w, farShade(legCol), lx, ly);
    limb(ctx, [rig.kneeL, rig.ankleL], 40 * w, farShade(legCol), lx, ly);
    drawShoe(ctx, pose.footL, pose.toeL, cfg.shoes, lx, ly, pose.yaw < 0.3 ? -1 : 1);
    limb(ctx, [rig.hipR, rig.kneeR], 48 * w, legCol, lx, ly);
    limb(ctx, [rig.kneeR, rig.ankleR], 40 * w, legCol, lx, ly);
    drawShoe(ctx, pose.footR, pose.toeR, cfg.shoes, lx, ly, 1);
  }

  // pelvis
  ctx.save(); ctx.translate(rig.pelvis.x, rig.pelvis.y); ctx.rotate(rig.torsoRot * 0.35);
  const pw = 54 * w;
  cel(ctx, (c) => { c.roundRect(-pw, -14, pw * 2, 62, 18); }, legCol, lx, ly, 10);
  // fly + zipper
  const zx = 6 + pose.yaw * 6;
  ctx.strokeStyle = shade(legCol, 0.6); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(zx, 8); ctx.lineTo(zx, 40); ctx.stroke();
  const zy = lerp(38, 8, cs.zip);
  ctx.fillStyle = "#d9dde4"; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(zx - 4, zy - 4, 8, 12, 3); ctx.fill(); ctx.stroke();
  // belt
  ctx.fillStyle = "#2b2230"; ctx.fillRect(-pw + 2, -14, pw * 2 - 4, 8);
  ctx.fillStyle = "#e9c46a"; ctx.fillRect(zx - 7, -14, 14, 8);
  ctx.restore();

  // far arm (L) behind torso
  drawArm(ctx, cs, rig, pose, "L", sleeve, shortSleeve, skin, lx, ly);

  // neck
  cel(ctx, (c) => { c.roundRect(rig.neckTop.x - 15, rig.neckTop.y - 4, 30, rig.shoulder.y - rig.neckTop.y + 16, 8); }, skin, lx, ly, 6, 5);

  // torso
  drawTorso(ctx, cs, rig, lx, ly, pose);

  // near arm (R)
  drawArm(ctx, cs, rig, pose, "R", sleeve, shortSleeve, skin, lx, ly);

  // head
  ctx.save();
  ctx.translate(rig.head.x, rig.head.y);
  ctx.rotate(rig.headRot);
  drawHead(ctx, cs, pose, lx, ly, skin, env.time);
  ctx.restore();

  ctx.restore();
}

function drawShoe(ctx: Ctx, f: V2, toe: number, col: string, lx: number, ly: number, dir: number) {
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(-toe); ctx.scale(dir, 1);
  cel(ctx, (c) => {
    c.moveTo(-22, -34); c.lineTo(10, -34); c.quadraticCurveTo(46, -30, 54, -8); c.quadraticCurveTo(54, 2, 44, 2);
    c.lineTo(-26, 2); c.quadraticCurveTo(-32, 2, -32, -8); c.closePath();
  }, col, lx * dir, ly, 9);
  ctx.strokeStyle = "#f2f2f2"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-26, -3); ctx.lineTo(44, -3); ctx.stroke();
  ctx.restore();
}

function drawTorso(ctx: Ctx, cs: CharState, rig: Rig, lx: number, ly: number, pose: Pose) {
  const cfg = cs.cfg;
  const w = cfg.width;
  ctx.save();
  ctx.translate(rig.pelvis.x, rig.pelvis.y);
  ctx.rotate(rig.torsoRot);
  const br = pose.breath;
  ctx.scale(1 + br * 0.5, 1 + br);
  const sw = 60 * w, hw = 50 * w, bel = cfg.belly;
  const hem = cfg.outfit === "kurta" ? 78 : 8;
  cel(ctx, (c) => {
    c.moveTo(-hw - 6, hem);
    c.bezierCurveTo(-hw - 4, -50, -sw - 4, -90, -sw, -138);
    c.quadraticCurveTo(-sw + 2, -154, -30, -156);
    c.lineTo(30, -156);
    c.quadraticCurveTo(sw - 2, -154, sw, -138);
    c.bezierCurveTo(sw + 4, -90, hw + 4 + bel, -50, hw + 6 + bel, hem);
    c.quadraticCurveTo(0, hem + 10, -hw - 6, hem);
  }, cfg.top, lx, ly, 14, 7);
  if (cfg.outfit === "suit") {
    ctx.beginPath(); ctx.moveTo(-26, -156); ctx.lineTo(26, -156); ctx.lineTo(0, -70); ctx.closePath();
    ctx.fillStyle = cfg.shirt; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
    if (cfg.tie) {
      const sx = cs.lag.x * 0.9;
      ctx.beginPath(); ctx.moveTo(-9, -150); ctx.lineTo(9, -150); ctx.lineTo(7, -140); ctx.lineTo(-7, -140); ctx.closePath();
      ctx.fillStyle = cfg.tie; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-7, -140); ctx.lineTo(7, -140); ctx.lineTo(16 + sx, -62); ctx.lineTo(0 + sx, -48); ctx.lineTo(-14 + sx * 1.2, -62); ctx.closePath();
      ctx.fillStyle = cfg.tie; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-3, -136); ctx.lineTo(1 + sx * 0.7, -70); ctx.strokeStyle = shade(cfg.tie, 0.4); ctx.lineWidth = 4; ctx.stroke();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(-26, -156); ctx.lineTo(-40, -112); ctx.lineTo(-10, -84); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(26, -156); ctx.lineTo(40, -112); ctx.lineTo(10, -84); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, -40, 4, 0, TAU); ctx.fill();
  } else {
    const col = cfg.collar || lite(cfg.top, 0.25);
    ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(-30, -157); ctx.lineTo(-2, -150); ctx.lineTo(-22, -126); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30, -157); ctx.lineTo(2, -150); ctx.lineTo(22, -126); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -108); ctx.stroke();
    ctx.fillStyle = INK; for (const yy of [-136, -118]) { ctx.beginPath(); ctx.arc(5, yy, 3, 0, TAU); ctx.fill(); }
    if (cfg.outfit === "polo") {
      ctx.strokeStyle = shade(cfg.top, 0.45); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(22, -104, 26, 28, 4); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawArm(ctx: Ctx, cs: CharState, rig: Rig, pose: Pose, side: "L" | "R", sleeve: string, shortSl: boolean, skin: string, lx: number, ly: number) {
  const sh = side === "L" ? rig.shL : rig.shR;
  const el = side === "L" ? rig.elbL : rig.elbR;
  const hd = side === "L" ? rig.hL : rig.hR;
  const n = side === "L" ? pose.fingL : pose.fingR;
  const w = cs.cfg.width;
  const far = side === "L";
  const sCol = far ? mixC(sleeve, "#1d1642", 0.1) : sleeve;
  const skinC = far ? mixC(skin, "#1d1642", 0.08) : skin;
  const aw = 36 * Math.min(w, 1.1), fw = 32 * Math.min(w, 1.1);
  // forearm
  limb(ctx, [el, hd], fw, shortSl ? skinC : sCol, lx, ly);
  limb(ctx, [sh, el], aw, shortSl ? skinC : sCol, lx, ly);
  if (shortSl) {
    const m = { x: lerp(sh.x, el.x, 0.6), y: lerp(sh.y, el.y, 0.6) };
    limb(ctx, [sh, m], aw + 5, sCol, lx, ly);
  } else {
    // cuff
    const c0 = { x: lerp(el.x, hd.x, 0.78), y: lerp(el.y, hd.y, 0.78) };
    ctx.lineCap = "butt"; poly(ctx, [c0, hd]); ctx.lineWidth = fw - 2; ctx.strokeStyle = cs.cfg.shirt; ctx.stroke();
  }
  // shoulder joint cap
  const dir = Math.atan2(hd.y - el.y, hd.x - el.x);
  drawHand(ctx, hd, dir, n, skinC, lx, ly);
}

/* ───────────────────────── HEAD & FACE ───────────────────────── */
function drawHead(ctx: Ctx, cs: CharState, pose: Pose, lx: number, ly: number, skin: string, time: number) {
  const cfg = cs.cfg;
  const f = cs.face;
  const yaw = pose.yaw;
  const sh = yaw * 34;
  ctx.save();
  ctx.scale(cfg.headW, 1);

  // back view
  if (pose.back) {
    cel(ctx, (c) => { c.roundRect(-14, 50, 28, 50, 6); }, skin, lx, ly, 6, 5);
    cel(ctx, (c) => { c.moveTo(-84, -6); c.bezierCurveTo(-84, -62, -48, -82, 0, -82); c.bezierCurveTo(48, -82, 84, -62, 84, -6); c.bezierCurveTo(84, 44, 50, 84, 0, 84); c.bezierCurveTo(-50, 84, -84, 44, -84, -6); }, cfg.hairStyle === "bald" ? skin : cfg.hair, lx, ly, 14, 6);
    for (const sx of [-1, 1]) cel(ctx, (c) => { ell(c, sx * 86, 8, 14, 18); }, skin, lx, ly, 4, 5);
    if (cfg.hairStyle === "spiky") hairSpiky(ctx, cs, 0, cfg.hair, lx, ly);
    if (cfg.hairStyle === "cap") capDraw(ctx, cs, 0, lx, ly);
    ctx.restore();
    return;
  }

  // ears (behind)
  cel(ctx, (c) => { ell(c, 84 * (1 - yaw * 0.95), 8, 15, 19); }, skin, lx, ly, 5, 5);
  if (yaw < 0.45) cel(ctx, (c) => { ell(c, -84, 8, 15, 19); }, skin, lx, ly, 5, 5);

  // head shape
  const headPath = (c: Ctx) => {
    c.moveTo(-84, -6); c.bezierCurveTo(-84, -62, -48, -82, 0, -82); c.bezierCurveTo(48, -82, 84, -62, 84, -6);
    c.bezierCurveTo(84, 44, 50, 84, 0, 84); c.bezierCurveTo(-50, 84, -84, 44, -84, -6);
  };
  cel(ctx, headPath, skin, lx * (1 + yaw * 0.3), ly, 16, 7);
  if (yaw >= 0.45) {
    const a = clamp((yaw - 0.4) * 4, 0, 1);
    ctx.globalAlpha = a;
    cel(ctx, (c) => { ell(c, -84 + 76 * yaw, 10, 14, 19); }, skin, lx, ly, 4, 5);
    ctx.globalAlpha = 1;
  }

  // face features
  const t = time;
  const tr = f.tremble;
  const jx = (k: number) => (tr > 0.05 ? Math.sin(t * 60 + k) * tr * 1.8 : 0);
  const dart = f.dart > 0.05 ? Math.sin(t * 7) * f.dart : 0;
  const blink = cs.blink;
  const lookX = f.lookX + dart * 1.2;
  const lookY = f.lookY + (f.dart > 0.05 ? Math.sin(t * 5.3) * 0.2 * f.dart : 0);

  const eyes = [
    { s: -1, x: -32 + sh, sc: 1, open: f.eyeL, ang: f.angL, br: f.browL },
    { s: 1, x: 32 * (1 - 0.5 * yaw) + sh, sc: 1 - 0.4 * yaw, open: f.eyeR, ang: f.angR, br: f.browR },
  ];
  const ey = -4;
  // nose bump in 3/4
  if (yaw > 0.5) cel(ctx, (c) => { ell(c, 80, 20, 12, 10); }, skin, lx, ly, 3, 5);

  for (const e of eyes) {
    const open = clamp(e.open * (1 - f.cheek * 0.26), 0, 1.45) * (1 - blink);
    drawEye(ctx, e.x + jx(e.s), ey, e.sc, e.s, open, e.ang, lookX, lookY, f.pupil, f.tears, f.happy, skin, yaw, lx, time);
  }
  // cheeks
  if (f.blush > 0.05) {
    ctx.fillStyle = `rgba(235,80,90,${0.5 * f.blush})`;
    ctx.beginPath(); ell(ctx, -50 + sh, 26, 20, 11); ell(ctx, 50 * (1 - 0.4 * yaw) + sh, 26, 20 * (1 - 0.3 * yaw), 11); ctx.fill();
  }
  // nose
  const nx = 4 + sh * 1.1;
  ctx.strokeStyle = shade(skin, 0.55); ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath();
  if (f.nose > 0.3) { // wrinkle
    ctx.moveTo(nx - 12, 14); ctx.quadraticCurveTo(nx, 6, nx + 12, 14);
    ctx.moveTo(nx - 8, 22); ctx.lineTo(nx - 2, 28); ctx.moveTo(nx + 8, 22); ctx.lineTo(nx + 2, 28);
  } else {
    ctx.moveTo(nx - 4, 14); ctx.quadraticCurveTo(nx + 7, 22, nx - 1, 27);
  }
  ctx.stroke();
  // sweat bead on forehead
  if (f.sweat > 0.4) {
    const dy = ((t * 30) % 20) * f.sweat * 0.3;
    ctx.fillStyle = "#bfeaff"; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-60 + sh * 0.4, -48 + dy); ctx.quadraticCurveTo(-48 + sh * 0.4, -30 + dy, -60 + sh * 0.4, -26 + dy); ctx.quadraticCurveTo(-72 + sh * 0.4, -30 + dy, -60 + sh * 0.4, -48 + dy); ctx.fill(); ctx.stroke();
  }
  // vein
  if (f.vein > 0.4) {
    const vx = 56 * (1 - yaw * 0.5) + sh * 0.6;
    ctx.strokeStyle = "#d8332f"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(vx - 10, -56); ctx.quadraticCurveTo(vx, -52, vx - 2, -44); ctx.moveTo(vx + 6, -60); ctx.quadraticCurveTo(vx - 2, -50, vx + 10, -46); ctx.stroke();
  }
  // tears stream
  if (f.tears > 0.45) {
    ctx.strokeStyle = `rgba(110,200,255,${f.tears})`; ctx.lineWidth = 7; ctx.lineCap = "round";
    for (const e of eyes) {
      const len = 20 + ((t * 40) % 30) * f.tears;
      ctx.beginPath(); ctx.moveTo(e.x + e.s * 8, ey + 24); ctx.lineTo(e.x + e.s * 10, ey + 24 + len); ctx.stroke();
    }
  }

  // mustache
  if (cfg.stache) {
    ctx.fillStyle = shade(cfg.hair, 0.15); ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sh - 44, 40); ctx.quadraticCurveTo(sh - 22, 22, sh + 2, 32); ctx.quadraticCurveTo(sh + 26, 22, sh + 48, 40);
    ctx.quadraticCurveTo(sh + 24, 44, sh + 2, 38); ctx.quadraticCurveTo(sh - 22, 44, sh - 44, 40); ctx.fill(); ctx.stroke();
  }

  drawMouth(ctx, cs, sh, skin, t);

  // hair
  if (cfg.hairStyle === "spiky") hairSpiky(ctx, cs, yaw, cfg.hair, lx, ly);
  else if (cfg.hairStyle === "cap") capDraw(ctx, cs, yaw, lx, ly);
  else if (cfg.hairStyle === "bald") {
    cel(ctx, (c) => { c.moveTo(-86, -30); c.quadraticCurveTo(-96, -4, -80, 20); c.quadraticCurveTo(-70, -4, -74, -34); c.closePath(); }, cfg.hair, lx, ly, 4, 4);
    if (yaw < 0.5) cel(ctx, (c) => { c.moveTo(86, -30); c.quadraticCurveTo(96, -4, 80, 20); c.quadraticCurveTo(70, -4, 74, -34); c.closePath(); }, cfg.hair, lx, ly, 4, 4);
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-lx * 24 - 26, -66); ctx.quadraticCurveTo(-lx * 24 - 6, -76, lx * 0 + 8 - lx * 10, -74); ctx.stroke();
  } else {
    // long / bun fringe
    cel(ctx, (c) => {
      c.moveTo(-90, 0); c.bezierCurveTo(-96, -96, 96, -100, 90, 0); c.bezierCurveTo(80, -30, 56, -58, 20 - cs.lag.x * 0.3, -66);
      c.bezierCurveTo(-20, -40, -60, -40, -90, 0);
    }, cfg.hair, lx, ly, 10, 6);
    if (cfg.hairStyle === "bun") cel(ctx, (c) => { ell(c, 0, -102, 32, 26); }, cfg.hair, lx, ly, 6, 5);
  }

  // brows
  const browDraw = (e: (typeof eyes)[number]) => {
    const raise = e.br;
    const x = e.x, s = e.s, sc = e.sc;
    const inX = x - s * 26 * sc, outX = x + s * 26 * sc;
    const baseY = -50 - raise * 22 + (tr > 0.05 ? Math.sin(t * 50 + s) * tr * 2 : 0);
    const yIn = baseY + e.ang * 14, yOut = baseY - e.ang * 9;
    ctx.strokeStyle = cfg.hairStyle === "bald" && !cfg.stache ? INK : cfg.hairStyle === "cap" ? "#3b2a22" : cfg.hairStyle === "bald" ? "#6b6b72" : INK;
    ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(inX, yIn); ctx.quadraticCurveTo((inX + outX) / 2, (yIn + yOut) / 2 - 9 - raise * 4, outX, yOut); ctx.stroke();
  };
  eyes.forEach(browDraw);

  // glasses
  if (cs.sunglasses > 0.02) {
    ctx.save(); ctx.translate(0, -(1 - cs.sunglasses) * 120);
    for (const e of eyes) {
      const w2 = 31 * e.sc;
      cel(ctx, (c) => { c.roundRect(e.x - w2, ey - 20, w2 * 2, 44, [8, 8, 20, 20]); }, "#121218", lx, ly, 3, 6);
      ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(e.x - w2 * 0.5, ey - 10); ctx.lineTo(e.x - w2 * 0.1, ey - 10); ctx.moveTo(e.x - w2 * 0.6, ey); ctx.lineTo(e.x - w2 * 0.4, ey); ctx.stroke();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(eyes[0].x + 30, ey - 8); ctx.lineTo(eyes[1].x - 30 * eyes[1].sc, ey - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(eyes[0].x - 31, ey - 8); ctx.lineTo(-84, -12); ctx.stroke();
    ctx.restore();
  }
  if (cfg.glasses) {
    ctx.strokeStyle = "#3b2a22"; ctx.lineWidth = 5;
    for (const e of eyes) { ctx.beginPath(); ctx.arc(e.x, ey, 31 * e.sc, 0, TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(eyes[0].x + 31, ey); ctx.lineTo(eyes[1].x - 31 * eyes[1].sc, ey); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    for (const e of eyes) { ctx.beginPath(); ctx.arc(e.x, ey, 29 * e.sc, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

function drawEye(ctx: Ctx, x: number, y: number, sc: number, s: number, open: number, ang: number, lookX: number, lookY: number, pupil: number, tears: number, happy: number, skin: string, yaw: number, lx: number, time: number) {
  const rx = 21 * sc, ry = 25;
  const op = clamp(open, 0, 1);
  const big = open > 1 ? open : 1;
  const RY = ry * big, RX = rx * (0.9 + 0.1 * big);
  const eyeAlpha = 1 - happy;
  ctx.save();
  ctx.globalAlpha = eyeAlpha;
  // white
  ctx.save();
  ctx.beginPath(); ell(ctx, x, y, RX, RY); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip();
  const px = x + clamp(lookX, -1.3, 1.3) * RX * 0.42 + yaw * 7;
  const py = y + clamp(lookY, -1.2, 1.2) * RY * 0.4;
  const pr = 12.5 * pupil * (sc * 0.4 + 0.6);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(px + lx * 4 - 1, py - 5, Math.max(2.5, 4.6 * Math.min(1, pupil + 0.2) * (1 + tears * 0.5)), 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(px - lx * 4, py + 5, 2, 0, TAU); ctx.fill();
  if (tears > 0.1) {
    ctx.fillStyle = `rgba(120,205,255,${0.35 + tears * 0.5})`;
    ctx.fillRect(x - RX, y + RY - tears * 18, RX * 2, tears * 18 + 2);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px + 7, py + 8, 3 + tears * 2, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // outline
  ctx.beginPath(); ell(ctx, x, y, RX, RY); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  // lid
  const cover = clamp(1 - op, 0, 1) * 2 * RY;
  const base = y - RY + cover;
  const tilt = ang * 15;
  const xi = x - s * (RX + 8), xo = x + s * (RX + 8);
  const yIn = base + tilt, yOut = base - tilt;
  const top = y - RY - 14;
  if (cover > 0.5 || Math.abs(tilt) > 0.5) {
    ctx.beginPath();
    ctx.moveTo(xi, Math.min(top, yIn)); ctx.lineTo(xo, Math.min(top, yOut)); ctx.lineTo(xo, yOut); ctx.lineTo(xi, yIn); ctx.closePath();
    ctx.fillStyle = skin; ctx.fill();
    ctx.save();
    ctx.beginPath(); ell(ctx, x, y, RX, RY); ctx.clip();
    ctx.beginPath();
    const mid = (yIn + yOut) / 2;
    ctx.moveTo(xi, yIn); ctx.quadraticCurveTo(x, mid + lerp(10, -6, op), xo, yOut);
    ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  if (happy > 0.02) {
    ctx.save(); ctx.globalAlpha = happy;
    ctx.beginPath(); ctx.moveTo(x - rx, y + 9); ctx.quadraticCurveTo(x, y - 28, x + rx, y + 9);
    ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }
  void time;
}

function drawMouth(ctx: Ctx, cs: CharState, sh: number, skin: string, t: number) {
  const f = cs.face;
  const m = cs.mouth;
  const open = clamp(Math.max(f.open, m.open), 0, 1.1);
  const wide = clamp(f.wide + m.wide * 0.7, 0, 1.3);
  const round = clamp(Math.max(f.round, m.round), 0, 1);
  const teeth = Math.max(f.teeth, m.teeth * 0.8);
  const smile = f.smile;
  const tr = f.tremble > 0.05 ? Math.sin(t * 55) * f.tremble * 2 : 0;
  const cx = sh * 1.05;
  const cy = 50;
  const hw = clamp(24 + 16 * wide - 14 * round, 12, 46) + (smile > 0.5 ? (smile - 0.5) * 10 : 0);
  const smirk = f.smirk;
  const cyL = cy - smile * 14 - smirk * -6 + open * 3 + tr;
  const cyR = cy - smile * 14 + smirk * 12 + open * 3 - tr;
  const effOpen = Math.max(open, teeth > 0.55 ? 0.17 : 0);
  const upMid = cy + 4 * smile - 2 - effOpen * 4 + tr * 0.5;
  const loMid = upMid + effOpen * 42 + (effOpen > 0.02 ? 2 : 0);
  const L = { x: cx - hw, y: cyL }, R = { x: cx + hw, y: cyR };
  const ctrl = (a: number, b: number, mid: number) => 2 * mid - (a + b) / 2;
  const cu = ctrl(L.y, R.y, upMid), cl = ctrl(L.y, R.y, loMid);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (effOpen < 0.03) {
    ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.quadraticCurveTo(cx, cu, R.x, R.y);
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    if (smile > 0.35) { // cheek creases
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(L.x - 6, L.y - 8); ctx.quadraticCurveTo(L.x - 10, L.y, L.x - 4, L.y + 8);
      ctx.moveTo(R.x + 6, R.y - 8); ctx.quadraticCurveTo(R.x + 10, R.y, R.x + 4, R.y + 8); ctx.stroke();
    }
    return;
  }
  const path = (c: Ctx) => {
    c.moveTo(L.x, L.y); c.quadraticCurveTo(cx, cu, R.x, R.y); c.quadraticCurveTo(cx, cl, L.x, L.y); c.closePath();
  };
  ctx.beginPath(); path(ctx); ctx.fillStyle = "#4a1020"; ctx.fill();
  ctx.save(); ctx.clip();
  // tongue
  ctx.fillStyle = "#e8607a"; ctx.beginPath(); ell(ctx, cx, loMid + 2, hw * 0.55, effOpen * 18 + 6); ctx.fill();
  // teeth
  if (teeth > 0.2) {
    ctx.fillStyle = "#fff";
    const th = teeth > 0.55 && effOpen < 0.3 ? 40 : 12 + 8 * teeth;
    ctx.fillRect(L.x - 4, Math.min(L.y, R.y, upMid) - 6, hw * 2 + 8, th);
    if (teeth > 0.55) {
      ctx.strokeStyle = "#c9c4d0"; ctx.lineWidth = 2;
      ctx.beginPath(); for (let i = -3; i <= 3; i++) { ctx.moveTo(cx + i * hw * 0.28, upMid - 4); ctx.lineTo(cx + i * hw * 0.28, upMid + th - 8); } ctx.stroke();
      if (effOpen < 0.3) { ctx.beginPath(); ctx.moveTo(L.x, (upMid + loMid) / 2); ctx.lineTo(R.x, (upMid + loMid) / 2); ctx.stroke(); }
    }
  }
  ctx.restore();
  ctx.beginPath(); path(ctx); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  void skin;
}

function hairSpiky(ctx: Ctx, cs: CharState, yaw: number, col: string, lx: number, ly: number) {
  const lag = cs.lag.x;
  const P: [number, number][] = [
    [-90, -4], [-92, -48], [-84, -84], [-76, -120], [-56, -88], [-40, -134], [-18, -92], [4, -144], [24, -94], [48, -136], [62, -90], [88, -114],
    [86, -66], [92, -30], [88, -2], [70, -28], [44, -44], [20, -58], [-10, -46], [-38, -56], [-66, -36], [-80, -14],
  ];
  cel(ctx, (c) => {
    P.forEach(([x, y], i) => {
      const k = y < -50 ? (-y - 40) / 90 : 0;
      const px = x + yaw * 8 + lag * k * 1.1;
      const py = y + Math.abs(lag) * k * 0.2;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    });
    c.closePath();
  }, col, lx, ly, 12, 6);
  // sheen
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-40 + lx * 6, -76); ctx.lineTo(-20 + lx * 6, -92); ctx.stroke();
}

function capDraw(ctx: Ctx, cs: CharState, yaw: number, lx: number, ly: number) {
  const col = cs.cfg.capColor || "#f08a24";
  // hair at sides
  cel(ctx, (c) => { c.moveTo(-88, -16); c.lineTo(-92, 22); c.lineTo(-74, 10); c.lineTo(-74, -20); c.closePath(); }, cs.cfg.hair, lx, ly, 4, 4);
  cel(ctx, (c) => {
    c.moveTo(-92, -14); c.bezierCurveTo(-96, -80, -50, -112, 0, -112); c.bezierCurveTo(50, -112, 96, -80, 92, -14);
    c.quadraticCurveTo(0, -30, -92, -14);
  }, col, lx, ly, 14, 7);
  ctx.strokeStyle = shade(col, 0.4); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -112); ctx.quadraticCurveTo(-6 + yaw * 30, -70, yaw * 30 - 6, -26); ctx.stroke();
  // bill
  const bx = yaw * 46;
  cel(ctx, (c) => { ell(c, bx, -20, 88 - yaw * 10 + yaw * 24, 15); }, shade(col, 0.25), lx, ly, 5, 6);
  void cs;
}

/* ───────────────────────── STEP (face, blink, secondary motion) ───────────────────────── */
export interface StepHooks {
  emit: (p: Particle) => void;
  step: (heavy: boolean, who: string, wx: number, wy: number) => void;
}

export function stepChar(cs: CharState, pose: Pose, dt: number, hooks: StepHooks) {
  cs.time += dt;
  const a = 1 - Math.exp(-cs.rate * dt);
  for (const k of FACE_KEYS) cs.face[k] += (cs.tgt[k] - cs.face[k]) * a;
  // subtle life: micro asymmetric brow drift
  const n = (noise1(cs.time * 0.8, cs.cfg.seed) - 0.5) * 0.14;
  cs.face.browL += n * dt * 2;
  cs.face.browR -= n * dt * 1.5;
  // blink
  if (cs.blinkT < 0 && cs.time >= cs.nextBlink) cs.blinkT = 0;
  if (cs.blinkT >= 0) {
    const frames = [0.6, 1, 1, 0.5];
    const idx = Math.floor(cs.blinkT / (1 / 24));
    cs.blink = idx < frames.length ? frames[idx] : 0;
    cs.blinkT += dt;
    if (idx >= frames.length) {
      cs.blinkT = -1; cs.blink = 0;
      cs.nextBlink = cs.time + 2 + cs.rnd() * 2;
    }
  }
  // mouth
  const v = cs.speaking ? cs.vis : VIS.rest;
  const e = cs.vE * cs.shoutK;
  const am = 1 - Math.exp(-dt * 48);
  cs.mouth.open += (v.open * e - cs.mouth.open) * am;
  cs.mouth.wide += (v.wide - cs.mouth.wide) * am;
  cs.mouth.round += (v.round - cs.mouth.round) * am;
  cs.mouth.teeth += ((v.teeth || 0) - cs.mouth.teeth) * am;
  // secondary motion (hair/tie) from head velocity
  const rig = solveRig(pose, cs.cfg);
  const hx = (pose.x + rig.head.x * pose.facing * pose.s), hy = pose.y + rig.head.y * pose.s;
  const vx = dt > 0 ? (hx - cs.prevHead.x) / dt : 0;
  const vy = dt > 0 ? (hy - cs.prevHead.y) / dt : 0;
  if (Math.abs(vx) < 4000 && Math.abs(vy) < 4000) {
    const tx = clamp(-vx * pose.facing * 0.028, -26, 26);
    const ty = clamp(-vy * 0.02, -14, 14);
    cs.lagV.x += ((tx - cs.lag.x) * 220 - cs.lagV.x * 11) * dt;
    cs.lag.x += cs.lagV.x * dt;
    cs.lagV.y += ((ty - cs.lag.y) * 220 - cs.lagV.y * 11) * dt;
    cs.lag.y += cs.lagV.y * dt;
  }
  cs.prevHead = { x: hx, y: hy };
  // footsteps
  const fl = [pose.footL, pose.footR];
  for (let i = 0; i < 2; i++) {
    const g = fl[i].y > -2;
    if (g && !cs.grounded[i] && !pose.noLegs && pose.visible) hooks.step(Math.abs(vx) > 500, cs.cfg.name, pose.x + fl[i].x * pose.facing * pose.s, pose.y);
    if (g || fl[i].y < -7) cs.grounded[i] = g;
  }
  // particles: sweat / tears
  const f = cs.face;
  if (pose.visible) {
    const toWorld = (lxp: number, lyp: number) => ({
      x: pose.x + (rig.head.x + lxp) * pose.facing * pose.s,
      y: pose.y + (rig.head.y + lyp) * pose.s,
    });
    if (f.sweat > 0.5 && cs.rnd() < dt * f.sweat * 4.5) {
      const side = cs.rnd() < 0.5 ? -1 : 1;
      const p = toWorld(side * 78, -50);
      hooks.emit({ x: p.x, y: p.y, vx: side * pose.facing * (60 + cs.rnd() * 160), vy: -180 - cs.rnd() * 140, life: 0, max: 1.4, kind: "sweat", size: 11 * pose.s, col: "#bfeaff", g: 1500, floor: pose.y });
    }
    if (f.tears > 0.6 && cs.rnd() < dt * f.tears * 3.5) {
      const p = toWorld((cs.rnd() < 0.5 ? -1 : 1) * 38, 62);
      hooks.emit({ x: p.x, y: p.y, vx: 0, vy: 40, life: 0, max: 1.2, kind: "tear", size: 9 * pose.s, col: "#8fd6ff", g: 1300, floor: pose.y });
    }
  }
}

/** head-only portrait for character sheets */
export function drawPortrait(ctx: CanvasRenderingContext2D, cs: CharState, x: number, y: number, scale: number, yaw: number, time: number, lightX = -1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  const pose = mkPose({ yaw });
  drawHead(ctx, cs, pose, lightX, -0.55, skinOf(cs), time);
  ctx.restore();
}
