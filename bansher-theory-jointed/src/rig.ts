// 2D cel-shaded jointed character rig: skeleton (IK legs/arms), drawing, blink, lip-sync mouth, secondary motion.
export type C = CanvasRenderingContext2D;
export type V = { x: number; y: number };
export type Hand = "fist" | "open" | "point" | "thumb" | "relax";
export type View = "side" | "front" | "back";
export type Shape = "closed" | "aa" | "oo" | "ee" | "sm";

export interface ArmT { x: number; y: number; hand: Hand }
export interface FootT { x: number; y: number; rot: number }
export interface Pose {
  px: number; py: number; torso: number; head: number;
  armF: ArmT; armB: ArmT; footF: FootT; footB: FootT; squash: number;
}

export interface Face {
  eye: number; brow: number; browY: number; asym: number; mouth: number; pupil: number;
  lookX: number; lookY: number; gape: number; sweat: number; tears: number; blush: number;
}

export interface Design {
  name: string; skin: string; skinSh: string; hair: string; hairHi: string;
  top: string; topSh: string; pants: string; pantsSh: string; shoes: string; sole: string;
  hairStyle: "messy" | "long" | "bun" | "bald" | "cap"; scale: number;
  scarf?: string; hood?: boolean; glasses?: boolean; tie?: string; longTop?: boolean; mustache?: boolean; capColor?: string;
}

export type Prop = "none" | "suitcase" | "phone" | "cash";

export interface Sec { scarf: V[]; scarfOld: V[]; sway: number; swayV: number; hem: number; hemV: number; prevH: V | null; init: boolean }

export interface Actor {
  id: string; design: Design; x: number; y: number; facing: 1 | -1; view: View;
  face: Face; faceT: Face; prop: Prop; alpha: number;
  blinkClock: number; blinkT: number;
  mw: number; mh: number; talkOpen: number; talkShape: Shape;
  sec: Sec; pose: Pose; sk: Skel; visible: boolean;
}

const OL = "#1a1420";
const OW = 3;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ───────── bone lengths
export const L = { thigh: 58, shin: 58, torso: 84, upper: 50, fore: 48, headUp: 38 };
export const ANKLE = 9;

// ───────── poses
export const polar = (theta: number, r: number, hand: Hand = "relax"): ArmT => ({ x: Math.sin(theta) * r, y: Math.cos(theta) * r, hand });
export const reach = (x: number, y: number, hand: Hand = "open"): ArmT => ({ x, y, hand });

export function basePose(): Pose {
  return {
    px: 0, py: 118, torso: 0, head: 0,
    armF: polar(0.12, 92), armB: polar(-0.05, 92),
    footF: { x: 14, y: ANKLE, rot: 0 }, footB: { x: -10, y: ANKLE, rot: 0 }, squash: 0,
  };
}
const lerpArm = (a: ArmT, b: ArmT, t: number): ArmT => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), hand: t < 0.5 ? a.hand : b.hand });
const lerpFoot = (a: FootT, b: FootT, t: number): FootT => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), rot: lerp(a.rot, b.rot, t) });
export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return {
    px: lerp(a.px, b.px, t), py: lerp(a.py, b.py, t), torso: lerp(a.torso, b.torso, t), head: lerp(a.head, b.head, t),
    armF: lerpArm(a.armF, b.armF, t), armB: lerpArm(a.armB, b.armB, t),
    footF: lerpFoot(a.footF, b.footF, t), footB: lerpFoot(a.footB, b.footB, t), squash: lerp(a.squash, b.squash, t),
  };
}

// ───────── faces
const F = (o: Partial<Face>): Face => ({ eye: 0.92, brow: 0, browY: 0, asym: 0, mouth: 0.15, pupil: 1, lookX: 0.3, lookY: 0, gape: 0, sweat: 0, tears: 0, blush: 0, ...o });
export const FACES: Record<string, Face> = {
  normal: F({}),
  happy: F({ eye: 0.78, browY: 0.4, mouth: 1, blush: 1 }),
  angry: F({ eye: 0.62, brow: 1, browY: -0.5, mouth: -0.8, pupil: 0.9 }),
  sad: F({ eye: 0.55, brow: -1, browY: 0, mouth: -0.9, lookY: 0.5, lookX: 0, tears: 0 }),
  cry: F({ eye: 0.5, brow: -1, browY: 0.1, mouth: -1, gape: 0.35, lookY: 0.5, tears: 1 }),
  shocked: F({ eye: 1.2, browY: 1, mouth: 0, pupil: 0.45, gape: 0.95, lookX: 0.1 }),
  thinking: F({ eye: 0.7, brow: 0.3, browY: 0.3, asym: 1, mouth: -0.1, lookX: 0.5, lookY: -0.7 }),
  scared: F({ eye: 1.15, brow: -0.8, browY: 0.8, mouth: -0.4, pupil: 0.5, gape: 0.35, sweat: 1 }),
  smug: F({ eye: 0.58, brow: 0.5, browY: 0.1, asym: 1, mouth: 0.8, lookX: 0.2 }),
  deadpan: F({ eye: 0.55, brow: 0.2, mouth: 0, lookX: 0 }),
  excited: F({ eye: 1.05, browY: 0.9, mouth: 1, gape: 0.4, blush: 1, pupil: 1.1 }),
  greedy: F({ eye: 1.0, brow: 0.35, browY: 0.5, mouth: 1, pupil: 1.2, gape: 0.1 }),
  tense: F({ eye: 0.8, brow: -0.5, browY: 0.2, mouth: -0.3, sweat: 1, lookX: 0.6 }),
};
export const faceKeys: (keyof Face)[] = ["eye", "brow", "browY", "asym", "mouth", "pupil", "lookX", "lookY", "gape", "sweat", "tears", "blush"];

// ───────── designs
export const DESIGNS: Record<string, Design> = {
  rafi: {
    name: "রাফি", skin: "#e8aa7a", skinSh: "#cb8656", hair: "#231c2e", hairHi: "#4d4468",
    top: "#ffb703", topSh: "#e08c00", pants: "#2b4c9b", pantsSh: "#1f3a78", shoes: "#f4f1ea", sole: "#e63946",
    hairStyle: "messy", scale: 1, scarf: "#e63946", hood: true,
  },
  mitu: {
    name: "মিতু", skin: "#f2bd96", skinSh: "#d99a70", hair: "#2d1b2e", hairHi: "#5f4261",
    top: "#ff6b9a", topSh: "#e0447a", pants: "#6b4bb5", pantsSh: "#4f3590", shoes: "#ffd166", sole: "#ffffff",
    hairStyle: "long", scale: 0.96, longTop: true,
  },
  kaka: {
    name: "কাকা", skin: "#c98a5e", skinSh: "#a86a41", hair: "#2a2020", hairHi: "#4a3a3a",
    top: "#3dbb8a", topSh: "#2a9a6e", pants: "#efe8d8", pantsSh: "#cfc6b0", shoes: "#6b4226", sole: "#3a2412",
    hairStyle: "bald", scale: 1.04, mustache: true,
  },
  tourist: {
    name: "টুরিস্ট", skin: "#f7d2ae", skinSh: "#dfa97f", hair: "#c4562c", hairHi: "#e07a46",
    top: "#35a7ff", topSh: "#1f86d6", pants: "#f2f2f2", pantsSh: "#cfcfcf", shoes: "#ff6b6b", sole: "#ffffff",
    hairStyle: "bun", scale: 0.94,
  },
  host: {
    name: "হোস্ট", skin: "#d9a581", skinSh: "#bb8359", hair: "#cfd2da", hairHi: "#f4f6fb",
    top: "#2d3142", topSh: "#1f2233", pants: "#1f2233", pantsSh: "#14172a", shoes: "#222222", sole: "#555555",
    hairStyle: "messy", scale: 1, glasses: true, tie: "#e63946",
  },
  kid: {
    name: "খোকা", skin: "#d9a066", skinSh: "#b97f46", hair: "#2a2020", hairHi: "#4a3a3a",
    top: "#7bd389", topSh: "#55b866", pants: "#3b3b6d", pantsSh: "#2b2b52", shoes: "#ff9f1c", sole: "#ffffff",
    hairStyle: "cap", scale: 0.7, capColor: "#ff5d5d",
  },
};

// ───────── actors
export interface Skel {
  P: V; S: V; H: V; ta: number; ha: number;
  hipF: V; hipB: V; sF: V; sB: V; eF: V; eB: V; hF: V; hB: V; kF: V; kB: V; aF: V; aB: V;
}

export function makeActor(id: string, design: Design, x: number, y: number, facing: 1 | -1 = 1): Actor {
  const pose = basePose();
  return {
    id, design, x, y, facing, view: "side", face: { ...FACES.normal }, faceT: { ...FACES.normal }, prop: "none", alpha: 1,
    blinkClock: 1 + Math.random() * 2, blinkT: -1, mw: 12, mh: 0, talkOpen: 0, talkShape: "closed",
    sec: { scarf: [], scarfOld: [], sway: 0, swayV: 0, hem: 0, hemV: 0, prevH: null, init: false },
    pose, sk: solve(pose, "side"), visible: true,
  };
}

function ik(a: V, t: V, l1: number, l2: number, sign: number): { mid: V; end: V } {
  let dx = t.x - a.x, dy = t.y - a.y;
  let d = Math.hypot(dx, dy);
  if (d < 1e-4) { dx = 0; dy = 1; d = 1e-4; }
  const ux = dx / d, uy = dy / d;
  const dd = clamp(d, Math.abs(l1 - l2) + 1, l1 + l2 - 0.05);
  const x1 = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x1 * x1));
  const px = -uy * sign, py = ux * sign;
  return { mid: { x: a.x + ux * x1 + px * h, y: a.y + uy * x1 + py * h }, end: { x: a.x + ux * dd, y: a.y + uy * dd } };
}

export function solve(p: Pose, view: View): Skel {
  const P = { x: p.px, y: -p.py };
  const ta = p.torso;
  const S = { x: P.x + Math.sin(ta) * L.torso, y: P.y - Math.cos(ta) * L.torso };
  const ha = ta + p.head;
  const H = { x: S.x + Math.sin(ta) * 4 + Math.sin(ha) * L.headUp, y: S.y - Math.cos(ta) * 4 - Math.cos(ha) * L.headUp };
  const side = view === "side";
  const hipF = { x: P.x + (side ? 3 : 11), y: P.y }, hipB = { x: P.x + (side ? -3 : -11), y: P.y };
  const sF = { x: S.x + (side ? 3 : 25), y: S.y + 6 }, sB = { x: S.x + (side ? -5 : -25), y: S.y + 5 };
  const aF = ik(sF, { x: sF.x + p.armF.x, y: sF.y + p.armF.y }, L.upper, L.fore, 1);
  const aB = ik(sB, { x: sB.x + p.armB.x, y: sB.y + p.armB.y }, L.upper, L.fore, 1);
  const lF = ik(hipF, { x: p.footF.x, y: -p.footF.y }, L.thigh, L.shin, -1);
  const lB = ik(hipB, { x: p.footB.x, y: -p.footB.y }, L.thigh, L.shin, -1);
  return { P, S, H, ta, ha, hipF, hipB, sF, sB, eF: aF.mid, eB: aB.mid, hF: aF.end, hB: aB.end, kF: lF.mid, kB: lB.mid, aF: lF.end, aB: lB.end };
}

// ───────── per-frame update (blink, face easing, mouth, secondary motion)
export function blinkCurve(t: number): number {
  if (t < 0) return 0;
  if (t < 0.042) return t / 0.042;
  if (t < 0.126) return 1;
  if (t < 0.21) return 1 - (t - 0.126) / 0.084;
  return 0;
}
export function forceBlink(a: Actor) { if (a.blinkT < 0) a.blinkT = 0; }

const MOUTH: Record<Shape, { w: number; h: number }> = {
  closed: { w: 12, h: 0 }, aa: { w: 17, h: 17 }, oo: { w: 9, h: 11 }, ee: { w: 23, h: 7 }, sm: { w: 13, h: 9 },
};

export function updateActor(a: Actor, pose: Pose, dt: number) {
  a.pose = pose;
  a.sk = solve(pose, a.view);
  const k = 0.28;
  for (const key of faceKeys) a.face[key] += (a.faceT[key] - a.face[key]) * k;
  // blink every 2–4 s, continues during any action
  if (a.blinkT >= 0) { a.blinkT += dt; if (a.blinkT >= 0.21) a.blinkT = -1; }
  else { a.blinkClock -= dt; if (a.blinkClock <= 0) { a.blinkT = 0; a.blinkClock = 2 + Math.random() * 2; } }
  // mouth: lip-sync open/shape or emotion
  const m = MOUTH[a.talkShape];
  const targetH = a.talkOpen > 0.04 ? m.h * a.talkOpen : 0;
  const targetW = a.talkOpen > 0.04 ? m.w : 12 + a.faceT.mouth * 3;
  a.mw += (targetW - a.mw) * 0.6; a.mh += (targetH - a.mh) * 0.65;
  // secondary motion
  const d = a.design;
  const sk = a.sk;
  const sc = d.scale;
  const wx = (lx: number) => a.x + a.facing * sc * lx;
  const wy = (ly: number) => a.y + sc * ly;
  const hw = { x: wx(sk.H.x), y: wy(sk.H.y) };
  const s = a.sec;
  if (!s.prevH) s.prevH = hw;
  const vx = ((hw.x - s.prevH.x) * a.facing) / Math.max(dt, 0.001) / sc;
  const vy = (hw.y - s.prevH.y) / Math.max(dt, 0.001) / sc;
  s.prevH = hw;
  const target = clamp(-vx * 0.0032 + vy * 0.0018, -0.9, 0.9);
  s.swayV += (target - s.sway) * 0.34; s.swayV *= 0.7; s.sway += s.swayV;
  const tgtHem = clamp(-vx * 0.002 - 0.05 * Math.abs(vy) * 0.01, -0.8, 0.8);
  s.hemV += (tgtHem - s.hem) * 0.3; s.hemV *= 0.72; s.hem += s.hemV;
  if (d.scarf) {
    const N = 7, seg = 12 * sc;
    const anc = { x: wx(sk.S.x - 12), y: wy(sk.S.y - 2) };
    if (!s.init) { s.scarf = []; s.scarfOld = []; for (let i = 0; i <= N; i++) { s.scarf.push({ x: anc.x, y: anc.y + i * 2 }); s.scarfOld.push({ x: anc.x, y: anc.y + i * 2 }); } s.init = true; }
    for (let sub = 0; sub < 3; sub++) {
      s.scarf[0] = { ...anc };
      for (let i = 1; i <= N; i++) {
        const p = s.scarf[i], o = s.scarfOld[i];
        const nx = p.x + (p.x - o.x) * 0.9 - a.facing * 0.12 * sc + Math.sin(i * 0.9 + a.x * 0.03 + sub) * 0.1;
        const ny = p.y + (p.y - o.y) * 0.9 + 0.34 * sc;
        s.scarfOld[i] = { x: p.x, y: p.y };
        s.scarf[i] = { x: nx, y: ny };
      }
      for (let it = 0; it < 4; it++) {
        s.scarf[0] = { ...anc };
        for (let i = 1; i <= N; i++) {
          const q = s.scarf[i - 1], p = s.scarf[i];
          const dx = p.x - q.x, dy = p.y - q.y, dl = Math.hypot(dx, dy) || 1;
          s.scarf[i] = { x: q.x + (dx / dl) * seg, y: q.y + (dy / dl) * seg };
        }
      }
    }
  }
}

// ───────── drawing helpers
function poly(ctx: C, pts: V[]) { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); }

function chain(ctx: C, pts: V[], w: number, fill: string, shade: string) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = OL; ctx.lineWidth = w + OW * 2; poly(ctx, pts); ctx.stroke();
  ctx.strokeStyle = fill; ctx.lineWidth = w; poly(ctx, pts); ctx.stroke();
  ctx.strokeStyle = shade; ctx.lineWidth = w * 0.38;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    let nx = -(b.y - a.y), ny = b.x - a.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    if (nx > 0.1 || (Math.abs(nx) <= 0.1 && ny < 0)) { nx = -nx; ny = -ny; }
    ctx.beginPath(); ctx.moveTo(a.x + nx * w * 0.3, a.y + ny * w * 0.3); ctx.lineTo(b.x + nx * w * 0.3, b.y + ny * w * 0.3); ctx.stroke();
  }
}

function fillOutline(ctx: C, fill: string, lw = OW) {
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = OL; ctx.lineJoin = "round"; ctx.stroke();
}

function drawHand(ctx: C, p: V, ang: number, kind: Hand, skin: string, skinSh: string) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  const blob = (x: number, y: number, rx: number, ry: number, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); fillOutline(ctx, skin, 2.6); };
  if (kind === "point") {
    // index finger extended
    ctx.strokeStyle = OL; ctx.lineWidth = 9.5; ctx.beginPath(); ctx.moveTo(6, -1); ctx.lineTo(24, -1); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(6, -1); ctx.lineTo(24, -1); ctx.stroke();
    blob(4, 1, 9, 8.5);
    blob(2, -8, 3.6, 5.5, -0.5);
  } else if (kind === "thumb") {
    blob(5, 1, 9.5, 9);
    ctx.strokeStyle = OL; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(3, -6); ctx.lineTo(3, -19); ctx.stroke();
    ctx.strokeStyle = skin; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(3, -6); ctx.lineTo(3, -19); ctx.stroke();
    ctx.strokeStyle = skinSh; ctx.lineWidth = 2; for (const yy of [-2, 2, 6]) { ctx.beginPath(); ctx.moveTo(10, yy); ctx.lineTo(13, yy); ctx.stroke(); }
  } else if (kind === "fist") {
    blob(5, 1, 9.5, 9);
    ctx.strokeStyle = OL; ctx.lineWidth = 1.8; for (const yy of [-3, 1, 5]) { ctx.beginPath(); ctx.moveTo(8, yy); ctx.lineTo(14, yy); ctx.stroke(); }
    blob(0, -7, 3.8, 4.5, -0.4);
  } else if (kind === "open") {
    blob(8, 1, 12, 8.5);
    blob(2, -8, 3.8, 6, -0.6);
    ctx.strokeStyle = OL; ctx.lineWidth = 1.8; for (const yy of [-2, 3]) { ctx.beginPath(); ctx.moveTo(14, yy); ctx.lineTo(19, yy); ctx.stroke(); }
  } else {
    blob(5, 1, 9, 8.5);
    blob(1, -6, 3.4, 4.8, -0.4);
  }
  ctx.restore();
}

function drawShoe(ctx: C, d: Design, f: V, rot: number, far: boolean) {
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(-rot);
  ctx.beginPath();
  ctx.moveTo(-9, -6); ctx.lineTo(-12, 7); ctx.quadraticCurveTo(-12, 10, -8, 10); ctx.lineTo(24, 10);
  ctx.quadraticCurveTo(31, 10, 29, 3); ctx.quadraticCurveTo(26, -3, 14, -4); ctx.lineTo(9, -10); ctx.lineTo(-6, -10); ctx.closePath();
  const fill = far ? d.pantsSh : d.shoes;
  ctx.fillStyle = fill; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = d.sole; ctx.fillRect(-16, 5.5, 52, 6);
  ctx.fillStyle = "rgba(20,10,40,.18)"; ctx.fillRect(-16, -14, 12, 30);
  ctx.restore();
  ctx.lineWidth = OW; ctx.strokeStyle = OL; ctx.lineJoin = "round"; ctx.stroke();
  ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, -3.5); ctx.lineTo(16, 2); ctx.stroke();
  ctx.restore();
}

function drawProp(ctx: C, a: Actor, sk: Skel) {
  if (a.prop === "none") return;
  const h = sk.hF; const ang = Math.atan2(sk.hF.y - sk.eF.y, sk.hF.x - sk.eF.x);
  ctx.save(); ctx.translate(h.x, h.y);
  if (a.prop === "suitcase") {
    ctx.rotate(a.sec.sway * 0.5);
    ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-6, 14); ctx.lineTo(8, 14); ctx.lineTo(8, 2); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-24, 14, 48, 40, 5); fillOutline(ctx, "#8a5bd6");
    ctx.fillStyle = "#6a3fb3"; ctx.fillRect(-24, 30, 48, 3);
    ctx.fillStyle = "#ffd166"; ctx.fillRect(-4, 33, 8, 6);
    ctx.fillStyle = "#6a3fb3"; ctx.fillRect(-24, 14, 9, 40);
    ctx.beginPath(); ctx.roundRect(-24, 14, 48, 40, 5); ctx.lineWidth = OW; ctx.strokeStyle = OL; ctx.stroke();
    drawHand(ctx, { x: 0, y: 0 }, Math.PI / 2, "fist", a.design.skin, a.design.skinSh);
  } else if (a.prop === "phone") {
    ctx.rotate(ang);
    ctx.beginPath(); ctx.roundRect(4, -16, 12, 22, 2.5); fillOutline(ctx, "#222", 2.5);
    ctx.fillStyle = "#7fe3ff"; ctx.fillRect(6, -14, 8, 17);
    ctx.fillStyle = "rgba(127,227,255,.35)"; ctx.beginPath(); ctx.arc(10, -4, 26, 0, Math.PI * 2); ctx.fill();
    drawHand(ctx, { x: 0, y: 0 }, 0, "fist", a.design.skin, a.design.skinSh);
  } else if (a.prop === "cash") {
    ctx.rotate(ang);
    ctx.beginPath(); ctx.roundRect(2, -9, 24, 16, 2); fillOutline(ctx, "#5fcf6b", 2.5);
    ctx.fillStyle = "#e9f7c6"; ctx.fillRect(12, -9, 5, 16);
    drawHand(ctx, { x: 0, y: 0 }, 0, "fist", a.design.skin, a.design.skinSh);
  }
  ctx.restore();
}

// ───────── hair
function hairCapSide(ctx: C, d: Design, sway: number) {
  const s = d.hairStyle;
  ctx.beginPath();
  if (s === "messy") {
    ctx.moveTo(-36, 8); ctx.bezierCurveTo(-44, -32, -14, -54, 16, -46); ctx.bezierCurveTo(30, -42, 38, -32, 34, -22);
    ctx.lineTo(26, -27); ctx.lineTo(23, -20); ctx.lineTo(14, -28); ctx.lineTo(9, -22); ctx.lineTo(-1, -30); ctx.lineTo(-8, -24); ctx.lineTo(-20, -26); ctx.lineTo(-25, -8); ctx.lineTo(-25, 10); ctx.closePath();
  } else if (s === "long") {
    ctx.moveTo(-38, 14); ctx.bezierCurveTo(-46, -34, -10, -56, 20, -48); ctx.bezierCurveTo(36, -44, 42, -26, 34, -14);
    ctx.quadraticCurveTo(26, -26, 12, -27); ctx.quadraticCurveTo(0, -22, -10, -24); ctx.lineTo(-20, -8);
    ctx.lineTo(-19, 34); ctx.quadraticCurveTo(-28, 40, -34, 30); ctx.closePath();
  } else if (s === "bun") {
    ctx.moveTo(-37, 10); ctx.bezierCurveTo(-46, -34, -10, -54, 20, -46); ctx.bezierCurveTo(36, -42, 40, -28, 34, -16);
    ctx.quadraticCurveTo(24, -28, 8, -28); ctx.quadraticCurveTo(-6, -22, -18, -24); ctx.lineTo(-26, -6); ctx.lineTo(-28, 12); ctx.closePath();
  } else if (s === "cap") {
    ctx.moveTo(-36, -4); ctx.bezierCurveTo(-42, -52, 28, -58, 36, -16); ctx.lineTo(-30, -14); ctx.closePath();
  } else { ctx.moveTo(-30, 2); ctx.lineTo(-32, 10); ctx.lineTo(-24, 8); ctx.lineTo(-22, -2); ctx.closePath(); }
  void sway;
}

function drawBackHair(ctx: C, d: Design, sway: number) {
  if (d.hairStyle === "long") {
    ctx.beginPath(); ctx.moveTo(-30, -24); ctx.bezierCurveTo(-60, 10, -54 + sway * 50, 70, -36 + sway * 80, 112);
    ctx.quadraticCurveTo(-24 + sway * 80, 122, -8 + sway * 80, 108); ctx.bezierCurveTo(-4, 70, 8, 30, 22, 8); ctx.closePath();
    fillOutline(ctx, d.hair);
    ctx.save(); ctx.clip(); ctx.fillStyle = d.hairHi; ctx.beginPath(); ctx.ellipse(-34 + sway * 40, 40, 6, 36, 0.15, 0, 7); ctx.fill(); ctx.restore();
  } else if (d.hairStyle === "bun") {
    ctx.beginPath(); ctx.arc(-20 + sway * 16, -52 + Math.abs(sway) * 4, 15, 0, Math.PI * 2); fillOutline(ctx, d.hair);
    ctx.fillStyle = d.hairHi; ctx.beginPath(); ctx.arc(-24 + sway * 16, -57, 4.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFrontHair(ctx: C, d: Design, sway: number, view: View) {
  if (view === "side") {
    if (d.hairStyle === "bald") return;
    // forehead shadow under the fringe (one hard shape)
    ctx.save(); ctx.translate(0, 6); hairCapSide(ctx, d, sway); ctx.fillStyle = d.skinSh; ctx.fill(); ctx.restore();
    hairCapSide(ctx, d, sway);
    ctx.fillStyle = d.hairStyle === "cap" ? d.capColor ?? "#e33" : d.hair; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = d.hairStyle === "cap" ? "rgba(0,0,0,.18)" : d.hairHi;
    ctx.beginPath(); ctx.ellipse(2, -42, 24, 6, -0.18, 0, 7); ctx.fill();
    ctx.restore();
    hairCapSide(ctx, d, sway); ctx.lineWidth = OW; ctx.strokeStyle = OL; ctx.lineJoin = "round"; ctx.stroke();
    if (d.hairStyle === "messy") {
      ctx.beginPath(); ctx.moveTo(-14, -46); ctx.quadraticCurveTo(-10 + sway * 22, -62, -2 + sway * 40, -74 + Math.abs(sway) * 6); ctx.quadraticCurveTo(6, -60, 8, -48); ctx.closePath(); fillOutline(ctx, d.hair);
    }
    if (d.hairStyle === "cap") {
      ctx.beginPath(); ctx.moveTo(24, -22); ctx.quadraticCurveTo(52, -26, 56, -12); ctx.lineTo(26, -12); ctx.closePath(); fillOutline(ctx, d.capColor ?? "#e33");
      ctx.beginPath(); ctx.arc(0, -52, 4, 0, 7); fillOutline(ctx, "#fff", 2);
    }
    return;
  }
  // front/back
  ctx.beginPath();
  if (view === "front") {
    if (d.hairStyle === "bald") return;
    ctx.moveTo(-37, 0); ctx.bezierCurveTo(-44, -54, 44, -54, 37, 0);
    if (d.hairStyle === "long") { ctx.lineTo(40, 40); ctx.lineTo(28, 40); ctx.lineTo(26, -8); }
    else ctx.lineTo(33, -14);
    ctx.lineTo(24, -27); ctx.lineTo(18, -20); ctx.lineTo(8, -29); ctx.lineTo(0, -20); ctx.lineTo(-8, -29); ctx.lineTo(-18, -20); ctx.lineTo(-24, -27);
    if (d.hairStyle === "long") { ctx.lineTo(-26, -8); ctx.lineTo(-28, 40); ctx.lineTo(-40, 40); ctx.lineTo(-37, 0); } else ctx.lineTo(-33, -14);
    ctx.closePath();
  } else {
    if (d.hairStyle === "bald") { ctx.moveTo(-37, 4); ctx.lineTo(-33, 18); ctx.lineTo(33, 18); ctx.lineTo(37, 4); ctx.lineTo(30, 4); ctx.lineTo(-30, 4); ctx.closePath(); }
    else {
      ctx.moveTo(-38, 20); ctx.bezierCurveTo(-46, -56, 46, -56, 38, 20);
      if (d.hairStyle === "long") { ctx.lineTo(36, 50); ctx.lineTo(-36, 50); } else { ctx.lineTo(24, 14); ctx.lineTo(-24, 14); }
      ctx.closePath();
    }
  }
  fillOutline(ctx, d.hairStyle === "cap" ? d.capColor ?? "#e33" : d.hair);
  if (d.hairStyle !== "bald" && view === "back") { ctx.save(); ctx.clip(); ctx.fillStyle = d.hairHi; ctx.beginPath(); ctx.ellipse(8, -30, 18, 6, -0.3, 0, 7); ctx.fill(); ctx.restore(); }
  if (view === "back" && d.hairStyle === "messy") { ctx.beginPath(); ctx.moveTo(-8, -48); ctx.quadraticCurveTo(-4, -64, 4, -72); ctx.quadraticCurveTo(10, -60, 12, -48); ctx.closePath(); fillOutline(ctx, d.hair); }
  if (view === "back" && d.hairStyle === "bun") { ctx.beginPath(); ctx.arc(0, -56, 15, 0, 7); fillOutline(ctx, d.hair); }
  if (view === "front" && d.hairStyle === "bun") { ctx.beginPath(); ctx.arc(0, -56, 15, 0, 7); ctx.globalCompositeOperation = "destination-over"; fillOutline(ctx, d.hair); ctx.globalCompositeOperation = "source-over"; }
  if (view === "front" && d.hairStyle === "messy") { ctx.beginPath(); ctx.moveTo(-8, -48); ctx.quadraticCurveTo(-4, -64, 4, -72); ctx.quadraticCurveTo(10, -60, 12, -48); ctx.closePath(); fillOutline(ctx, d.hair); }
  if (view === "front" && d.hairStyle === "cap") { ctx.beginPath(); ctx.moveTo(-30, -20); ctx.lineTo(30, -20); ctx.lineTo(34, -12); ctx.lineTo(-34, -12); ctx.closePath(); fillOutline(ctx, d.capColor ?? "#e33"); }
}

// ───────── face
function drawEye(ctx: C, a: Actor, cx: number, cy: number, rx: number, ry: number, inner: number, lookScale: number) {
  const f = a.face, d = a.design;
  const blink = blinkCurve(a.blinkT);
  const cover = clamp(Math.max(1 - f.eye, blink), 0, 1);
  const ryE = ry * Math.max(1, f.eye);
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ryE, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#fff"; ctx.fill();
  ctx.save(); ctx.clip();
  const pr = rx * 0.58 * f.pupil;
  const px = cx + f.lookX * rx * 0.42 * lookScale, py = cy + f.lookY * ryE * 0.4;
  ctx.fillStyle = "#1b1424"; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px - pr * 0.3, py - pr * 0.35, Math.max(1.2, pr * 0.3), 0, 7); ctx.fill();
  const slant = f.brow * 4.5;
  const top = cy - ryE - 3;
  const lidB = cy - ryE + 2 * ryE * cover;
  const xi = cx + inner * (rx + 3), xo = cx - inner * (rx + 3);
  if (cover > 0.02 || Math.abs(slant) > 0.5 && cover > 0.0) {
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.moveTo(xo, top); ctx.lineTo(xi, top); ctx.lineTo(xi, lidB + slant); ctx.lineTo(xo, lidB - slant); ctx.closePath(); ctx.fill();
    ctx.fillStyle = d.skinSh; // lid crease shade
    ctx.beginPath(); ctx.moveTo(xo, top); ctx.lineTo(xi, top); ctx.lineTo(xi, lidB + slant - 5); ctx.lineTo(xo, lidB - slant - 5); ctx.closePath(); ctx.globalAlpha = 0.0; ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ryE, 0, 0, Math.PI * 2); ctx.lineWidth = 2.6; ctx.strokeStyle = OL; ctx.stroke();
  if (cover > 0.04) {
    ctx.lineWidth = 3.2; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(xo + inner * 3, lidB - slant); ctx.lineTo(xi - inner * 3, lidB + slant); ctx.stroke();
  }
  ctx.restore();
}

function drawBrow(ctx: C, a: Actor, cx: number, cy: number, w: number, inner: number, ry: number, far: boolean) {
  const f = a.face;
  const raise = f.browY * 6 + (far ? f.asym * 6 : 0);
  const by = cy - ry - 8 - raise;
  const tilt = f.brow * (far && f.asym > 0.5 ? 0.3 : 1);
  ctx.strokeStyle = a.design.hairStyle === "bald" && !a.design.mustache ? "#3a2a20" : a.design.hair;
  if (a.design.hairStyle === "bald") ctx.strokeStyle = "#2a1c18";
  ctx.lineWidth = 4.6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(cx - inner * w / 2, by - tilt * 3.5); ctx.quadraticCurveTo(cx, by - 2.5, cx + inner * w / 2, by + tilt * 5.5); ctx.stroke();
}

function drawMouth(ctx: C, a: Actor, cx: number, cy: number, scale: number) {
  const f = a.face, d = a.design;
  const talking = a.mh > 1.2;
  const gapeH = f.gape * 13;
  const h = Math.max(a.mh, talking ? 0 : gapeH);
  const w = (talking ? a.mw : 10 + f.gape * 3 + Math.max(0, f.mouth) * 6) * scale;
  const smile = f.mouth;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (h < 1.6) {
    ctx.strokeStyle = OL; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - w / 2, cy - smile * 3); ctx.quadraticCurveTo(cx, cy + smile * 6 + 1, cx + w / 2, cy - smile * 3); ctx.stroke();
    if (smile > 0.85) { ctx.beginPath(); ctx.moveTo(cx + w / 2 + 1, cy - 4); ctx.lineTo(cx + w / 2 + 3, cy - 1); ctx.lineWidth = 2; ctx.stroke(); }
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, cy - smile * 2.5);
    ctx.quadraticCurveTo(cx, cy + smile * 3 - 1.5, cx + w / 2, cy - smile * 2.5);
    ctx.bezierCurveTo(cx + w * 0.46, cy + h * 1.25, cx - w * 0.46, cy + h * 1.25, cx - w / 2, cy - smile * 2.5);
    ctx.closePath(); ctx.fillStyle = "#4a1226"; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = "#ff7a8f"; ctx.beginPath(); ctx.ellipse(cx, cy + h * 1.2, w * 0.38, h * 0.55, 0, 0, 7); ctx.fill();
    if (h > 5) { ctx.fillStyle = "#fff"; ctx.fillRect(cx - w / 2, cy - 4, w, Math.min(4.5, h * 0.4) + 3); }
    ctx.restore();
    ctx.lineWidth = 2.8; ctx.strokeStyle = OL; ctx.stroke();
  }
  if (d.mustache) {
    ctx.beginPath(); ctx.moveTo(cx - 14, cy - 5); ctx.quadraticCurveTo(cx - 6, cy - 12, cx, cy - 6); ctx.quadraticCurveTo(cx + 8, cy - 12, cx + 16, cy - 4);
    ctx.quadraticCurveTo(cx + 8, cy - 5, cx, cy - 2); ctx.quadraticCurveTo(cx - 8, cy - 5, cx - 14, cy - 5); ctx.closePath(); fillOutline(ctx, d.hair, 2.5);
  }
}

function glasses(ctx: C, rings: [number, number, number][], bridgeTo: number) {
  ctx.strokeStyle = "#111"; ctx.lineWidth = 3.2;
  for (const [x, y, r] of rings) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.fillStyle = "rgba(180,220,255,.22)"; ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(rings[0][0] + rings[0][2], -2); ctx.lineTo(rings[1][0] - rings[1][2], -2); ctx.stroke();
  if (bridgeTo) { ctx.beginPath(); ctx.moveTo(rings[0][0] - rings[0][2], -2); ctx.lineTo(-30, -6); ctx.stroke(); }
}

export function drawHeadOnly(ctx: C, a: Actor, x: number, y: number, s: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-a.sk.H.x, -a.sk.H.y);
  ctx.save(); ctx.translate(a.sk.H.x, a.sk.H.y); ctx.rotate(a.sk.ha); drawBackHair(ctx, a.design, a.sec.sway); ctx.restore();
  drawHead(ctx, a, t);
  ctx.restore();
}

function drawHead(ctx: C, a: Actor, t: number) {
  const d = a.design, f = a.face, sk = a.sk;
  ctx.save();
  ctx.translate(sk.H.x, sk.H.y); ctx.rotate(sk.ha);
  const view = a.view;
  const sway = a.sec.sway;
  // head shape
  if (view === "side") {
    ctx.beginPath(); ctx.ellipse(-8, 6, 7, 9, 0, 0, 7); fillOutline(ctx, d.skin, 2.8);
    ctx.fillStyle = d.skinSh; ctx.beginPath(); ctx.ellipse(-8, 7, 3.2, 5, 0, 0, 7); ctx.fill();
  } else { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 34, 6, 7, 10, 0, 0, 7); fillOutline(ctx, d.skin, 2.8); } }
  ctx.beginPath();
  ctx.moveTo(0, -36); ctx.bezierCurveTo(24, -36, 36, -22, 35, -2); ctx.bezierCurveTo(34, 20, 22, 36, 0, 36);
  ctx.bezierCurveTo(-22, 36, -34, 20, -35, -2); ctx.bezierCurveTo(-36, -22, -24, -36, 0, -36); ctx.closePath();
  fillOutline(ctx, d.skin);
  ctx.save(); ctx.clip();
  ctx.fillStyle = d.skinSh;
  if (view === "side") { ctx.beginPath(); ctx.ellipse(-10, 36, 44, 14, 0.12, 0, 7); ctx.fill(); }
  else { ctx.beginPath(); ctx.ellipse(0, 42, 38, 12, 0, 0, 7); ctx.fill(); }
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(0, -36); ctx.bezierCurveTo(24, -36, 36, -22, 35, -2); ctx.bezierCurveTo(34, 20, 22, 36, 0, 36); ctx.bezierCurveTo(-22, 36, -34, 20, -35, -2); ctx.bezierCurveTo(-36, -22, -24, -36, 0, -36); ctx.closePath();
  ctx.lineWidth = OW; ctx.strokeStyle = OL; ctx.stroke();

  if (view === "back") { drawFrontHair(ctx, d, sway, "back"); ctx.restore(); return; }

  if (view === "side") {
    // nose
    ctx.beginPath(); ctx.moveTo(31, 1); ctx.quadraticCurveTo(45, 8, 31, 15); ctx.fillStyle = d.skin; ctx.fill(); ctx.lineWidth = 2.8; ctx.strokeStyle = OL; ctx.stroke();
  } else { ctx.beginPath(); ctx.moveTo(-2, 8); ctx.quadraticCurveTo(0, 13, 4, 10); ctx.lineWidth = 2.4; ctx.strokeStyle = OL; ctx.stroke(); }
  // blush
  if (f.blush > 0.05) { ctx.fillStyle = `rgba(255,80,110,${0.38 * f.blush})`; if (view === "side") { ctx.beginPath(); ctx.ellipse(10, 14, 8, 5, 0, 0, 7); ctx.fill(); } else { for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * 22, 14, 7, 4.5, 0, 0, 7); ctx.fill(); } } }
  if (view === "side") {
    drawEye(ctx, a, 4, 0, 8.4, 10, 1, 1);
    drawEye(ctx, a, 25, 0, 6.8, 9.2, -1, 1);
    drawFrontHair(ctx, d, sway, "side");
    drawBrow(ctx, a, 4, 0, 17, 1, 10, false);
    drawBrow(ctx, a, 25, 0, 14, -1, 9.2, true);
    drawMouth(ctx, a, 17, 21, 1);
    if (d.glasses) glasses(ctx, [[4, 0, 13.5], [25, 0, 11.5]], 15);
  } else {
    drawEye(ctx, a, -14, 0, 8.4, 10, 1, 1);
    drawEye(ctx, a, 14, 0, 8.4, 10, -1, 1);
    drawFrontHair(ctx, d, sway, "front");
    drawBrow(ctx, a, -14, 0, 17, 1, 10, false);
    drawBrow(ctx, a, 14, 0, 17, -1, 10, true);
    drawMouth(ctx, a, 0, 21, 1.1);
    if (d.glasses) glasses(ctx, [[-14, 0, 14], [14, 0, 14]], 0);
  }
  // sweat & tears
  if (f.sweat > 0.1) {
    const k = (t * 1.3) % 1; const y = -22 + k * 26;
    ctx.globalAlpha = f.sweat * (1 - k * 0.5); ctx.beginPath(); ctx.moveTo(view === "side" ? 32 : 30, y - 8); ctx.quadraticCurveTo(view === "side" ? 38 : 36, y + 2, view === "side" ? 32 : 30, y + 4); ctx.quadraticCurveTo(view === "side" ? 26 : 24, y + 2, view === "side" ? 32 : 30, y - 8); fillOutline(ctx, "#8fdcff", 2); ctx.globalAlpha = 1;
  }
  if (f.tears > 0.1) {
    for (const [ex, off] of [[6, 0], [26, 0.5]] as [number, number][]) {
      const k = (t * 1.1 + off) % 1; ctx.globalAlpha = f.tears * (1 - k);
      ctx.beginPath(); ctx.ellipse(view === "side" ? ex : (ex - 16) * 1.5 - 4, 10 + k * 26, 3, 4.5, 0, 0, 7); fillOutline(ctx, "#8fdcff", 1.8); ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

function drawTorso(ctx: C, a: Actor) {
  const d = a.design, sk = a.sk;
  const wide = a.view !== "side";
  const wc = wide ? 64 : 54, wh = wide ? 52 : 46, len = L.torso;
  ctx.save(); ctx.translate(sk.P.x, sk.P.y); ctx.rotate(sk.ta);
  const path = () => {
    ctx.beginPath(); ctx.moveTo(-wh / 2, 6); ctx.lineTo(-wc / 2, -len + 12);
    ctx.quadraticCurveTo(-wc / 2, -len - 4, 0, -len - 4); ctx.quadraticCurveTo(wc / 2, -len - 4, wc / 2, -len + 12);
    ctx.lineTo(wh / 2, 6); ctx.quadraticCurveTo(wh / 2, 17, 0, 17 + a.sec.hem * 0); ctx.quadraticCurveTo(-wh / 2, 17, -wh / 2, 6); ctx.closePath();
  };
  path(); ctx.fillStyle = d.top; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = d.topSh;
  if (a.view === "side") { ctx.beginPath(); ctx.moveTo(-40, -len - 10); ctx.lineTo(-8, -len - 10); ctx.quadraticCurveTo(-14, -len / 2, -4, 30); ctx.lineTo(-40, 30); ctx.fill(); }
  else if (a.view === "front") { ctx.beginPath(); ctx.moveTo(-40, -len - 10); ctx.lineTo(-14, -len - 10); ctx.quadraticCurveTo(-20, -len / 2, -10, 30); ctx.lineTo(-40, 30); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(40, -len - 10); ctx.lineTo(16, -len - 10); ctx.quadraticCurveTo(22, -len / 2, 12, 30); ctx.lineTo(40, 30); ctx.fill(); }
  // hem band
  ctx.fillStyle = d.topSh; ctx.fillRect(-40, 4, 80, 14);
  ctx.restore();
  path(); ctx.lineWidth = OW; ctx.strokeStyle = OL; ctx.lineJoin = "round"; ctx.stroke();
  ctx.strokeStyle = OL; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  if (a.view === "front") { ctx.beginPath(); ctx.moveTo(0, -len + 6); ctx.lineTo(0, 4); ctx.stroke(); if (d.hood) { ctx.beginPath(); ctx.moveTo(-14, -34); ctx.lineTo(-12, -10); ctx.lineTo(12, -10); ctx.lineTo(14, -34); ctx.stroke(); } }
  else if (a.view === "side" && d.hood) { ctx.beginPath(); ctx.moveTo(-6, -36); ctx.quadraticCurveTo(10, -30, 20, -34); ctx.moveTo(20, -34); ctx.lineTo(20, -14); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8, -14); ctx.quadraticCurveTo(6, -8, 20, -14); ctx.stroke(); }
  else if (a.view === "side") { ctx.beginPath(); ctx.moveTo(6, -len + 14); ctx.quadraticCurveTo(14, -len + 26, 8, -len + 40); ctx.stroke(); }
  if (a.view === "back" && d.hood) { ctx.beginPath(); ctx.ellipse(0, -len + 6, 20, 10, 0, 0, Math.PI); fillOutline(ctx, d.topSh, 2.6); }
  ctx.restore();
}

function drawLeg(ctx: C, a: Actor, hip: V, knee: V, ankle: V, rot: number, far: boolean) {
  const d = a.design;
  chain(ctx, [hip, knee, ankle], 21, far ? d.pantsSh : d.pants, far ? "rgba(0,0,0,.18)" : d.pantsSh);
  drawShoe(ctx, d, ankle, rot, far);
}

function drawArm(ctx: C, a: Actor, sh: V, el: V, ha: V, kind: Hand, far: boolean) {
  const d = a.design;
  chain(ctx, [sh, el, ha], 17, far ? d.topSh : d.top, far ? "rgba(0,0,0,.18)" : d.topSh);
  const ang = Math.atan2(ha.y - el.y, ha.x - el.x);
  drawHand(ctx, ha, ang, kind, far ? d.skinSh : d.skin, d.skinSh);
}

export function drawShadow(ctx: C, a: Actor) {
  const h = Math.max(0, a.pose.py - 118) + Math.max(0, Math.min(a.pose.footF.y, a.pose.footB.y) - ANKLE);
  const k = clamp(1 - h / 220, 0.3, 1);
  ctx.save(); ctx.globalAlpha = 0.28 * a.alpha; ctx.fillStyle = "#0b0716";
  ctx.beginPath(); ctx.ellipse(a.x + a.pose.px * a.facing * a.design.scale, a.y + 2, 54 * a.design.scale * k, 11 * a.design.scale * k, 0, 0, 7); ctx.fill(); ctx.restore();
}

export function drawActor(ctx: C, a: Actor, t: number) {
  if (!a.visible) return;
  const d = a.design, sk = a.sk, p = a.pose;
  ctx.save();
  ctx.globalAlpha = a.alpha;
  ctx.translate(a.x, a.y); ctx.scale(a.facing * d.scale, d.scale);
  ctx.scale(1 + p.squash * 0.6, 1 - p.squash);
  const side = a.view === "side";
  // back hair
  if (a.view !== "back") { ctx.save(); ctx.translate(sk.H.x, sk.H.y); ctx.rotate(sk.ha); drawBackHair(ctx, d, a.sec.sway); ctx.restore(); }
  if (side && d.hood) { ctx.beginPath(); ctx.ellipse(sk.S.x - 8, sk.S.y - 4, 17, 11, 0.3, 0, 7); fillOutline(ctx, d.topSh); }
  // far arm / far leg
  drawArm(ctx, a, sk.sB, sk.eB, sk.hB, p.armB.hand, true);
  drawLeg(ctx, a, sk.hipB, sk.kB, sk.aB, p.footB.rot, true);
  // scarf tail
  if (d.scarf && a.sec.init && side) {
    const pts = a.sec.scarf.map((q) => ({ x: ((q.x - a.x) / d.scale) * a.facing, y: (q.y - a.y) / d.scale }));
    chain(ctx, pts, 13, d.scarf, "rgba(120,10,30,.45)");
  }
  drawTorso(ctx, a);
  if (a.view === "back" && d.hairStyle === "long") { ctx.save(); ctx.translate(sk.H.x, sk.H.y); ctx.rotate(sk.ha); drawFrontHair(ctx, d, 0, "back"); ctx.restore(); }
  drawLeg(ctx, a, sk.hipF, sk.kF, sk.aF, p.footF.rot, false);
  if (d.longTop) {
    const sw = a.sec.hem * 14;
    ctx.save(); ctx.translate(sk.P.x, sk.P.y); ctx.rotate(sk.ta * 0.4);
    ctx.beginPath(); ctx.moveTo(-23, 4); ctx.lineTo(23, 4); ctx.lineTo(31 + sw, 46); ctx.quadraticCurveTo(0 + sw, 52, -31 + sw, 46); ctx.closePath();
    fillOutline(ctx, d.top); ctx.save(); ctx.clip(); ctx.fillStyle = d.topSh; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-6, 0); ctx.lineTo(-14 + sw, 60); ctx.lineTo(-40, 60); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(-23, 4); ctx.lineTo(23, 4); ctx.lineTo(31 + sw, 46); ctx.quadraticCurveTo(0 + sw, 52, -31 + sw, 46); ctx.closePath(); ctx.lineWidth = OW; ctx.strokeStyle = OL; ctx.stroke();
    ctx.restore();
  }
  if (d.scarf && side) {
    ctx.beginPath(); ctx.ellipse(sk.S.x + 1, sk.S.y - 2, 20, 9, sk.ta * 0.8, 0, 7); fillOutline(ctx, d.scarf);
    ctx.strokeStyle = "rgba(120,10,30,.45)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sk.S.x + 1, sk.S.y + 1, 15, 5, sk.ta * 0.8, 0.1, Math.PI - 0.1); ctx.stroke();
  } else if (d.scarf) { ctx.beginPath(); ctx.ellipse(sk.S.x, sk.S.y - 2, 26, 9, 0, 0, 7); fillOutline(ctx, d.scarf); }
  if (d.tie) { ctx.save(); ctx.translate(sk.S.x + (side ? 14 : 0), sk.S.y + 4); ctx.rotate(sk.ta); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-11, -7); ctx.lineTo(-11, 7); ctx.closePath(); ctx.moveTo(0, 0); ctx.lineTo(11, -7); ctx.lineTo(11, 7); ctx.closePath(); fillOutline(ctx, d.tie, 2.4); ctx.restore(); }
  drawHead(ctx, a, t);
  drawArm(ctx, a, sk.sF, sk.eF, sk.hF, p.armF.hand, false);
  if (a.prop !== "none" && p.armF) drawProp(ctx, a, sk);
  ctx.restore();
}
