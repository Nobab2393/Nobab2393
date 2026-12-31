import { Ctx, V2, OL, TAU, cel, col, colA, capsule, ik2, rotV, clamp, lerp } from "./util";
import { Face, drawHead, SKIN, SKIN_SH } from "./face";

export type HandShape = "relax" | "open" | "fist" | "point" | "pointcam";
export interface Foot { x: number; y: number; ang: number }
export interface HandT { x: number; y: number; abs?: boolean; shape: HandShape; scale?: number; item?: "mug" | "paper" | "none" }
export interface Pose {
  x: number; y: number; air: number; yaw: number; hipH: number; hipX: number; lean: number;
  shrug: number; breath: number; headTilt: number; headPitch: number; headTurn: number;
  footA: Foot; footB: Foot; handA: HandT; handB: HandT;
  hair: V2; hood: V2; chain: V2; squash: number; back?: boolean; paperFold: number; mugTilt: number;
}

export const DIM = { UA: 128, FA: 122, TH: 165, SH: 165, TORSO: 215, ANKLE: 24 };
export const COL = {
  hoodie: "#F2B227", hoodieSh: "#C98712", rib: "#D99A18", jeans: "#2F4FA3", jeansSh: "#1E2F6B",
  shoe: "#F6F3EE", shoeSh: "#C9C5D6", sole: "#E63946", gold: "#FFD23F", goldSh: "#C99A10", hood: "#B97A0C",
};

export function neutralPose(): Pose {
  return {
    x: 0, y: 0, air: 0, yaw: 0, hipH: 342, hipX: 0, lean: 0, shrug: 0, breath: 0, headTilt: 0, headPitch: 0, headTurn: 0,
    footA: { x: -34, y: 0, ang: 0 }, footB: { x: 34, y: 0, ang: 0 },
    handA: { x: -14, y: 236, shape: "relax" }, handB: { x: 14, y: 236, shape: "relax" },
    hair: [0, 0], hood: [0, 0], chain: [0, 0], squash: 0, paperFold: 0, mugTilt: 0,
  };
}

export interface Skel {
  P: V2; S: V2; N: V2; H: V2; headRot: number; u: V2; perp: V2; sc: number;
  sh: [V2, V2]; hip: [V2, V2]; knee: [V2, V2]; ankle: [V2, V2]; elbow: [V2, V2]; wrist: [V2, V2];
}

export function solve(p: Pose): Skel {
  const gy = p.y - p.air;
  const P: V2 = [p.x + p.hipX, gy - p.hipH];
  const u: V2 = [Math.sin(p.lean), -Math.cos(p.lean)];
  const perp: V2 = [Math.cos(p.lean), Math.sin(p.lean)];
  const S: V2 = [P[0] + u[0] * DIM.TORSO, P[1] + u[1] * DIM.TORSO - p.shrug * 0.4 + p.breath];
  const N: V2 = [S[0] + u[0] * 18, S[1] + u[1] * 18];
  const headRot = p.lean * 0.55 + p.headTilt;
  const hd: V2 = [Math.sin(headRot), -Math.cos(headRot)];
  const H: V2 = [N[0] + hd[0] * 120 + p.headPitch * 12, N[1] + hd[1] * 120 + p.headPitch * 9];
  const sc = Math.max(0.36, Math.cos(p.yaw * 0.9 * Math.PI / 2));
  const W = 72 * sc, HW = Math.max(16, 40 * sc);
  const sh: [V2, V2] = [
    [S[0] - perp[0] * W, S[1] - perp[1] * W - p.shrug * 0.6],
    [S[0] + perp[0] * W, S[1] + perp[1] * W - p.shrug * 0.6],
  ];
  const hip: [V2, V2] = [[P[0] - HW, P[1]], [P[0] + HW, P[1]]];
  const ankleT = (f: Foot): V2 => [p.x + f.x, gy - DIM.ANKLE - f.y];
  const aT = ankleT(p.footA), bT = ankleT(p.footB);
  const lA = ik2(hip[0][0], hip[0][1], aT[0], aT[1], DIM.TH, DIM.SH, [1, 0.15]);
  const lB = ik2(hip[1][0], hip[1][1], bT[0], bT[1], DIM.TH, DIM.SH, [1, 0.15]);
  const tgt = (h: HandT, s: V2): V2 => (h.abs ? [h.x, h.y] : [s[0] + h.x, s[1] + h.y]);
  const rA = ik2(sh[0][0], sh[0][1], ...tgt(p.handA, sh[0]), DIM.UA, DIM.FA, [-0.55, 0.85]);
  const rB = ik2(sh[1][0], sh[1][1], ...tgt(p.handB, sh[1]), DIM.UA, DIM.FA, [0.55, 0.85]);
  return {
    P, S, N, H, headRot, u, perp, sc, sh, hip,
    knee: [lA.mid, lB.mid], ankle: [lA.end, lB.end], elbow: [rA.mid, rB.mid], wrist: [rA.end, rB.end],
  };
}

export interface Env { light: V2; t: number; lamp: V2; dim?: number }

function limb(c: Ctx, pts: V2[], rad: number[], fill: string, shade: string, L: V2) {
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) segs.push((cc: Ctx) => capsule(cc, pts[i][0], pts[i][1], rad[i], pts[i + 1][0], pts[i + 1][1], rad[i + 1]));
  c.lineJoin = "round";
  for (const s of segs) { c.beginPath(); s(c); c.lineWidth = 13; c.strokeStyle = col(OL); c.stroke(); }
  segs.forEach((s, i) => cel(c, s, { fill, shade, light: L, k: rad[i] * 0.7 }));
}

function drawShoe(c: Ctx, a: V2, ang: number, L: V2, flat: boolean) {
  c.save(); c.translate(a[0], a[1]); c.rotate(ang);
  const Ll = rotV(L, -ang);
  const path = (cc: Ctx) => {
    cc.moveTo(-24, -18); cc.lineTo(14, -22); cc.quadraticCurveTo(26, -4, 52, 0);
    cc.quadraticCurveTo(76, 4, 76, 20); cc.lineTo(76, 26); cc.lineTo(-26, 26); cc.quadraticCurveTo(-30, 4, -24, -18); cc.closePath();
  };
  cel(c, path, { fill: COL.shoe, shade: COL.shoeSh, light: Ll, k: 9, ol: OL, lw: 6.5 });
  // sole
  c.fillStyle = col(COL.sole);
  c.beginPath(); c.moveTo(-27, 17); c.lineTo(77, 17); c.lineTo(77, 27); c.quadraticCurveTo(76, 31, 70, 31); c.lineTo(-22, 31); c.quadraticCurveTo(-28, 30, -27, 24); c.closePath(); c.fill();
  c.strokeStyle = col(OL); c.lineWidth = 5; c.beginPath(); c.moveTo(-27, 17); c.lineTo(77, 17); c.stroke();
  c.beginPath(); c.moveTo(-27, 17); c.lineTo(-27, 26); c.quadraticCurveTo(-26, 31, -20, 31); c.lineTo(70, 31); c.quadraticCurveTo(77, 31, 77, 25); c.lineTo(77, 17); c.stroke();
  // laces
  c.strokeStyle = col(OL); c.lineWidth = 3.5; c.lineCap = "round";
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(18 + i * 11, -8 + i * 4); c.lineTo(26 + i * 11, -2 + i * 4); c.stroke(); }
  void flat;
  c.restore();
}

function drawHand(c: Ctx, w: V2, ang: number, h: HandT, thumb: number, L: V2) {
  const sc = h.scale ?? 1;
  c.save(); c.translate(w[0], w[1]); c.rotate(ang); c.scale(sc, sc);
  const Ll = rotV(L, -ang);
  const sk = { fill: SKIN, shade: SKIN_SH, light: Ll, ol: OL, lw: 5.5 };
  const fing = (x0: number, y0: number, x1: number, y1: number, r: number) => cel(c, (cc) => capsule(cc, x0, y0, r, x1, y1, r * 0.92), { ...sk, k: 4, lw: 5 });
  const th = thumb;
  switch (h.shape) {
    case "open": {
      const ys = [-14, -4.5, 5, 14];
      const ln = [24, 29, 27, 21];
      ys.forEach((y, i) => fing(34, y, 34 + ln[i], y * 1.55, 6.4));
      cel(c, (cc) => cc.ellipse(24, 0, 21, 19, 0, 0, TAU), { ...sk, k: 6 });
      fing(12, th * 13, 30, th * 36, 7.4);
      break;
    }
    case "fist":
    case "pointcam":
    case "point": {
      if (h.shape === "point") fing(34, -5, 80, -8, 7);
      cel(c, (cc) => cc.ellipse(24, 0, 23, 20, 0, 0, TAU), { ...sk, k: 6 });
      c.strokeStyle = col(OL); c.lineWidth = 3.6; c.lineCap = "round";
      if (h.shape !== "point") for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(30, i * 9 + 4); c.lineTo(44, i * 9 + 4); c.stroke(); }
      else for (let i = 0; i <= 1; i++) { c.beginPath(); c.moveTo(30, i * 9 + 8); c.lineTo(44, i * 9 + 8); c.stroke(); }
      if (h.shape === "pointcam") {
        cel(c, (cc) => cc.ellipse(34, -3, 13, 15, 0, 0, TAU), { ...sk, k: 5 });
        c.strokeStyle = col("#C57F52"); c.lineWidth = 3.5; c.beginPath(); c.arc(36, -5, 7, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      }
      fing(12, th * 7, 34, th * 9, 7.4);
      break;
    }
    default: { // relax
      cel(c, (cc) => cc.ellipse(24, 0, 23, 18, 0, 0, TAU), { ...sk, k: 6 });
      c.strokeStyle = col(OL); c.lineWidth = 3.4; c.lineCap = "round";
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(34, i * 8); c.lineTo(45, i * 8 + 2); c.stroke(); }
      fing(12, th * 12, 38, th * 19, 7.2);
    }
  }
  c.restore();
}

export function drawMug(c: Ctx, x: number, y: number, tilt: number, t: number, L: V2, steam: number) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  const body = (cc: Ctx) => { cc.moveTo(-30, -34); cc.lineTo(30, -34); cc.lineTo(26, 30); cc.quadraticCurveTo(0, 38, -26, 30); cc.closePath(); };
  c.strokeStyle = col(OL); c.lineWidth = 11; c.beginPath(); c.arc(36, -2, 20, -1.5, 1.5); c.stroke();
  c.strokeStyle = col("#F4EFE6"); c.lineWidth = 5; c.beginPath(); c.arc(36, -2, 20, -1.5, 1.5); c.stroke();
  cel(c, body, { fill: "#F4EFE6", shade: "#C8C2D8", light: rotV(L, -tilt), k: 14, ol: OL, lw: 6 });
  c.fillStyle = col("#E63946"); c.fillRect(-28, -6, 56, 12);
  c.fillStyle = col("#5B341F"); c.beginPath(); c.ellipse(0, -34, 30, 7, 0, 0, TAU); c.fill();
  c.strokeStyle = col(OL); c.lineWidth = 5; c.stroke();
  if (steam > 0.05) {
    c.strokeStyle = `rgba(235,240,255,${0.75 * steam})`; c.lineWidth = 6; c.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      const ph = (t * 0.7 + i * 0.33) % 1;
      const x0 = -14 + i * 14;
      c.moveTo(x0, -44);
      for (let k = 1; k <= 6; k++) c.lineTo(x0 + Math.sin(ph * 6 + k * 0.9 + i) * 8 * (k / 6) + 6 * ph, -44 - k * 10 - ph * 8);
      c.globalAlpha = 1 - ph * 0.7; c.stroke(); c.globalAlpha = 1;
    }
  }
  c.restore();
}

export function drawPaper(c: Ctx, x: number, y: number, fold: number, L: V2, ang = 0) {
  // fold 0..4: each fold halves one dimension alternately
  const f = clamp(fold, 0, 4);
  const w = 84 * Math.pow(0.5, Math.floor((f + 1) / 2) * 1) * (1 - 0.0);
  const wf = Math.pow(0.5, (f >= 1 ? 1 : f) + (f >= 3 ? Math.min(f - 2, 1) : 0));
  const hf = Math.pow(0.5, (f >= 2 ? Math.min(f - 1, 1) : 0) + (f >= 4 ? Math.min(f - 3, 1) : 0));
  void w;
  const pw = 86 * lerp(1, wf, 1), ph = 112 * hf;
  c.save(); c.translate(x, y); c.rotate(ang);
  cel(c, (cc) => cc.roundRect(-pw / 2, -ph / 2, pw, ph, 4), { fill: "#FFFDF4", shade: "#D9D3C0", light: rotV(L, -ang), k: 8, ol: OL, lw: 5.5 });
  if (f < 1.5) {
    c.strokeStyle = col("#5A5A7A"); c.lineWidth = 3;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-pw / 2 + 10, -ph / 2 + 18 + i * 16); c.lineTo(pw / 2 - 12 - (i % 2) * 14, -ph / 2 + 18 + i * 16); c.stroke(); }
  }
  c.restore();
}

export function drawCharacter(c: Ctx, p: Pose, F: Face, env: Env) {
  const k = solve(p);
  const L = env.light;
  const gy = p.y;
  const { sh, hip, knee, ankle, elbow, wrist } = k;
  c.save();
  c.translate(p.x, gy); c.scale(1 + p.squash * 0.4, 1 - p.squash); c.translate(-p.x, -gy);

  // ---- ground shadows: cast (from lamp) + contact ----
  const dxs = clamp((p.x - env.lamp[0]) * 0.16, -240, 240);
  const air = clamp(p.air / 300, 0, 1);
  c.fillStyle = "rgba(10,8,30,0.26)";
  c.beginPath(); c.ellipse(p.x + dxs * (1 + air), gy + 10, (150 + Math.abs(dxs) * 0.45) * (1 - air * 0.45), 24 * (1 - air * 0.4), 0, 0, TAU); c.fill();
  for (const [f, i] of [[p.footA, 0], [p.footB, 1]] as [Foot, number][]) {
    const lift = clamp(f.y / 60, 0, 1);
    c.fillStyle = `rgba(8,6,24,${(0.5 * (1 - lift) * (1 - air)).toFixed(3)})`;
    c.beginPath(); c.ellipse(ankle[i][0] + 20, gy + 8, 58 - lift * 22, 12 - lift * 5, 0, 0, TAU); c.fill();
  }

  const swing = p.yaw;
  const armBBehind = swing > 0.45;

  // ---- arms helper ----
  const arm = (i: 0 | 1) => {
    const h = i === 0 ? p.handA : p.handB;
    limb(c, [sh[i], elbow[i], wrist[i]], [25, 21, 19.5], COL.hoodie, COL.hoodieSh, L);
    // cuff rib
    const d: V2 = [wrist[i][0] - elbow[i][0], wrist[i][1] - elbow[i][1]];
    const dl = Math.hypot(d[0], d[1]) || 1;
    const nx = d[0] / dl, ny = d[1] / dl;
    cel(c, (cc) => capsule(cc, wrist[i][0] - nx * 14, wrist[i][1] - ny * 14, 21, wrist[i][0] + nx * 1, wrist[i][1] + ny * 1, 21), { fill: COL.rib, shade: COL.hoodieSh, light: L, k: 8, ol: OL, lw: 5.5 });
    const ang = Math.atan2(d[1], d[0]);
    const held = h.item;
    if (held === "mug") drawMug(c, wrist[i][0] + nx * 34, wrist[i][1] + ny * 34 - 6, p.mugTilt, env.t, L, 0.9);
    if (held === "paper") drawPaper(c, wrist[i][0] + nx * 36, wrist[i][1] + ny * 36 - 40, p.paperFold, L);
    drawHand(c, wrist[i], ang, h, i === 0 ? -1 : 1, L);
  };

  // ---- legs (far first) ----
  const leg = (i: 0 | 1) => {
    const foot = i === 0 ? p.footA : p.footB;
    limb(c, [hip[i], knee[i], ankle[i]], [34, 28, 22], COL.jeans, COL.jeansSh, L);
    // seam highlight stitch
    c.strokeStyle = col("#5C7BD6"); c.lineWidth = 3; c.setLineDash([9, 7]);
    c.beginPath(); c.moveTo(hip[i][0] + 8, hip[i][1] + 26); c.lineTo(knee[i][0] + 6, knee[i][1]); c.lineTo(ankle[i][0] + 5, ankle[i][1] - 20); c.stroke(); c.setLineDash([]);
    drawShoe(c, ankle[i], foot.ang, L, foot.y < 2);
  };
  leg(1); leg(0);

  if (armBBehind) arm(1);

  // ---- torso (hoodie) in a leaning local frame ----
  c.save();
  c.translate(k.P[0], k.P[1] + p.breath * 0.4); c.rotate(p.lean);
  const Lt = rotV(L, -p.lean);
  const sw = 72 * k.sc + 30, hw = Math.max(40, 40 * k.sc + 38);
  const T = DIM.TORSO;
  // hood behind the neck
  cel(c, (cc) => { cc.moveTo(-sw * 0.72, -T + 6); cc.quadraticCurveTo(-sw * 0.7 + p.hood[0] * 0.3, -T - 52 + p.hood[1] * 0.2, 0, -T - 42); cc.quadraticCurveTo(sw * 0.7 + p.hood[0] * 0.3, -T - 52 + p.hood[1] * 0.2, sw * 0.72, -T + 6); cc.closePath(); },
    { fill: COL.hood, shade: "#8C5A07", light: Lt, k: 12, ol: OL, lw: 6.5 });
  const body = (cc: Ctx) => {
    cc.moveTo(-sw, -T + 22);
    cc.quadraticCurveTo(-sw, -T - 2, -sw + 34, -T - 4);
    cc.quadraticCurveTo(0, -T - 18, sw - 34, -T - 4);
    cc.quadraticCurveTo(sw, -T - 2, sw, -T + 22);
    cc.quadraticCurveTo(sw + 2, -T * 0.45, hw + 4, 8);
    cc.quadraticCurveTo(0, 26, -hw - 4, 8);
    cc.quadraticCurveTo(-sw - 2, -T * 0.45, -sw, -T + 22);
    cc.closePath();
  };
  cel(c, body, { fill: COL.hoodie, shade: COL.hoodieSh, light: Lt, k: 40, ol: OL, lw: 7 });
  // hem rib
  cel(c, (cc) => { cc.moveTo(-hw - 4, 8); cc.quadraticCurveTo(0, 26, hw + 4, 8); cc.lineTo(hw + 2, -10); cc.quadraticCurveTo(0, 8, -hw - 2, -10); cc.closePath(); }, { fill: COL.rib, shade: COL.hoodieSh, light: Lt, k: 8, ol: OL, lw: 5.5 });
  // kangaroo pocket
  c.strokeStyle = col(OL); c.lineWidth = 5; c.lineJoin = "round"; c.fillStyle = col(COL.hoodieSh);
  c.beginPath(); c.moveTo(-hw * 0.75, -62); c.lineTo(hw * 0.75, -62); c.lineTo(hw * 0.9, -14); c.lineTo(-hw * 0.9, -14); c.closePath(); c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1; c.stroke();
  // hood collar opening (V of the neck)
  cel(c, (cc) => { cc.moveTo(-34, -T - 8); cc.quadraticCurveTo(0, -T + 52, 34, -T - 8); cc.quadraticCurveTo(0, -T - 22, -34, -T - 8); cc.closePath(); }, { fill: SKIN, shade: SKIN_SH, light: Lt, k: 10, ol: OL, lw: 5.5 });
  // drawstrings with secondary swing
  c.strokeStyle = col("#FFF7DC"); c.lineWidth = 4.5; c.lineCap = "round";
  for (const s of [-1, 1]) {
    const sx = s * 24, sy = -T + 24;
    c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + s * 4 + p.hood[0] * 0.2, sy + 40, sx + s * 3 + p.hood[0] * 0.5, sy + 84 + p.hood[1] * 0.2); c.stroke();
    c.fillStyle = col("#222"); c.beginPath(); c.roundRect(sx + s * 3 + p.hood[0] * 0.5 - 4, sy + 82 + p.hood[1] * 0.2, 8, 16, 3); c.fill();
  }
  // gold chain + pendant
  const cx0 = p.chain[0], cy0 = p.chain[1];
  c.strokeStyle = col(COL.gold); c.lineWidth = 5.5;
  c.beginPath(); c.moveTo(-30, -T + 2); c.quadraticCurveTo(-16 + cx0 * 0.3, -T + 70, cx0 * 0.6, -T + 78 + cy0 * 0.2); c.quadraticCurveTo(16 + cx0 * 0.3, -T + 70, 30, -T + 2); c.stroke();
  cel(c, (cc) => cc.arc(cx0 * 0.7, -T + 94 + cy0 * 0.2, 15, 0, TAU), { fill: COL.gold, shade: COL.goldSh, light: Lt, k: 6, ol: OL, lw: 4.5 });
  c.fillStyle = col("#FFF3B0"); c.beginPath(); c.arc(cx0 * 0.7 - 4, -T + 90 + cy0 * 0.2, 4.2, 0, TAU); c.fill();
  c.restore();

  // neck
  cel(c, (cc) => capsule(cc, k.N[0], k.N[1] + 4, 27, k.H[0], k.H[1] + 60, 25), { fill: SKIN, shade: SKIN_SH, light: L, k: 12, ol: OL, lw: 6 });
  // re-draw hood front lip over neck base so neck tucks into collar
  c.save(); c.translate(k.P[0], k.P[1] + p.breath * 0.4); c.rotate(p.lean);
  c.strokeStyle = col(OL); c.lineWidth = 6.5; c.lineCap = "round";
  c.fillStyle = col(COL.hoodie);
  c.beginPath(); c.moveTo(-40, -T - 6); c.quadraticCurveTo(0, -T + 36, 40, -T - 6); c.quadraticCurveTo(0, -T - 18, -40, -T - 6); c.closePath();
  c.restore();

  // ---- head ----
  drawHead(c, k.H[0], k.H[1], k.headRot, F, { t: env.t, turn: p.headTurn, pitch: p.headPitch, light: L, back: p.back, tuft: p.hair });

  // ---- near arm(s) in front ----
  arm(0);
  if (!armBBehind) arm(1);
  c.restore();
  void colA; void SKIN;
}
