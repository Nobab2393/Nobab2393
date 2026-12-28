// @ts-nocheck
/* eslint-disable */
import { clamp, lerp, TAU, mixColor } from "./util";
import { drawFace } from "./face";

export const D = { thigh: 116, shin: 116, torso: 160, up: 92, fore: 88 };
const OLC = "#1d1a24";

export const LOOKS: Record<string, any> = {
  rafiq: {
    name: "রফিক (Rafiq)", scale: 1, build: 1, belly: 0,
    skin: "#eab07c", skinSh: "#c98a5d", hair: "#1c1720", hairSh: "#0b080e",
    shirt: "#2bb3a3", shirtSh: "#1d8a7e", pants: "#3a4f86", pantsSh: "#2a3a66", shoe: "#e23b3b", shoeSh: "#a82626",
    style: "spike", outfit: "shirt", mustache: 1, browW: 10,
  },
  karim: {
    name: "করিম মোমোওয়ালা (Karim)", scale: 0.96, build: 1.22, belly: 1,
    skin: "#c58655", skinSh: "#9e6439", hair: "#17110f", hairSh: "#070505",
    shirt: "#f2a33a", shirtSh: "#c27a1c", pants: "#e9e1c8", pantsSh: "#bdb392", shoe: "#5b3b2a", shoeSh: "#3a2418",
    style: "topi", outfit: "apron", mustache: 1.35, stubble: 1, browW: 12, apron: "#fbfbf6", apronSh: "#cfd2d6",
  },
  goon1: {
    name: "গুন্ডা ১ — লাল ব্যান্ডানা", scale: 1.06, build: 0.9, belly: 0,
    skin: "#d79a6b", skinSh: "#b37649", hair: "#2b1d14", hairSh: "#150d08",
    shirt: "#f1efe9", shirtSh: "#c9c7c1", pants: "#4b4f5e", pantsSh: "#353845", shoe: "#222", shoeSh: "#111",
    style: "bandana", outfit: "vest", vest: "#23232b", vestSh: "#15151a", mustache: 0.8, band: "#e0242e",
  },
  goon2: {
    name: "গুন্ডা ২ — টাকলা", scale: 0.92, build: 1.38, belly: 0.5,
    skin: "#b87a52", skinSh: "#8f5a37", hair: "#222", hairSh: "#111",
    shirt: "#a8263a", shirtSh: "#7c1a29", pants: "#2e3b2e", pantsSh: "#1f291f", shoe: "#3b3b3b", shoeSh: "#222",
    style: "bald", outfit: "tank", shades: true, brow: "#222", sleeve: "skin",
  },
  goon3: {
    name: "গুন্ডা ৩ — লম্বা চুল", scale: 1.0, build: 1.05, belly: 0.1,
    skin: "#e0a574", skinSh: "#bb804f", hair: "#3b2416", hairSh: "#22130a",
    shirt: "#3ea65a", shirtSh: "#2b7a41", pants: "#6a5a45", pantsSh: "#4b3f30", shoe: "#d9d9d9", shoeSh: "#a5a5a5",
    style: "long", outfit: "shirt", beard: 1, mustache: 0.7,
  },
  narrator: {
    name: "কথক চাচা (Narrator)", scale: 1, build: 1, belly: 0.3,
    skin: "#dba273", skinSh: "#b87d4f", hair: "#e9e9ee", hairSh: "#b8b9c4", brow: "#cfcfd8",
    shirt: "#f3ead2", shirtSh: "#cbbf9e", pants: "#7d6a58", pantsSh: "#5a4a3c", shoe: "#4a3526", shoeSh: "#2c1e14",
    style: "short", outfit: "panjabi", glasses: true, beard: 1, mustache: 0.9, vest: "#7b4a2d", vestSh: "#56321d",
  },
};
const EXTRA_COLORS = [
  ["#d65a8a", "#9d3a63"], ["#5aa0e6", "#3a72b0"], ["#e9d44a", "#b9a52a"], ["#8e6bd8", "#6347a3"], ["#e07a3a", "#b05520"], ["#66c27a", "#439155"],
];
export function extraLook(i: number) {
  const c = EXTRA_COLORS[i % EXTRA_COLORS.length];
  const skins = [["#f0b98a", "#cf946a"], ["#c98b5c", "#a2683c"], ["#e0a574", "#bb804f"], ["#9c6a45", "#7b4c2b"]];
  const s = skins[(i * 3) % 4];
  const hairs = ["#1c1720", "#3a2a1c", "#222", "#5b3a22"];
  return {
    name: "extra", scale: 0.82 + ((i * 7) % 5) * 0.05, build: 0.9 + ((i * 3) % 4) * 0.1, belly: (i % 3 === 0) ? 0.5 : 0,
    skin: s[0], skinSh: s[1], hair: hairs[i % 4], hairSh: "#080808",
    shirt: c[0], shirtSh: c[1], pants: i % 2 ? "#4a4a63" : "#6b5a46", pantsSh: "#2f2f44", shoe: "#333", shoeSh: "#111",
    style: i % 3 === 0 ? "bald" : i % 3 === 1 ? "short" : "spike", outfit: i % 4 === 3 ? "panjabi" : "shirt", mustache: i % 2 ? 0.8 : 0,
  };
}

export const POSE0 = {
  lean: 0.03, head: 0, turn: 0.5,
  aNu: 0.08, aNb: 0.18, aFu: -0.05, aFb: 0.14,
  lNt: 0.02, lNk: 0.03, lFt: -0.02, lFk: 0.03,
  lift: 0, hipH: null, squash: 1, rot: 0, ox: 0, oy: 0, hN: 0, hF: 0, holdN: null, holdF: null,
};

function legPts(hx, hy, t, k) {
  const kx = hx + Math.sin(t) * D.thigh, ky = hy + Math.cos(t) * D.thigh;
  const sa = t - k;
  return { hx, hy, kx, ky, ax: kx + Math.sin(sa) * D.shin, ay: ky + Math.cos(sa) * D.shin, sa };
}

function limb(ctx, x1, y1, x2, y2, w, col, sh, lv, flat, shadowCol) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (flat) {
    ctx.strokeStyle = shadowCol; ctx.lineWidth = w + 6;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    return;
  }
  ctx.strokeStyle = OLC; ctx.lineWidth = w + 9;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = sh; ctx.lineWidth = w;
  ctx.stroke();
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  let nx = dy / len, ny = -dx / len;
  if (nx * lv[0] + ny * lv[1] < 0) { nx = -nx; ny = -ny; }
  const o = w * 0.18;
  ctx.strokeStyle = col; ctx.lineWidth = w * 0.64;
  ctx.beginPath(); ctx.moveTo(x1 + nx * o, y1 + ny * o); ctx.lineTo(x2 + nx * o, y2 + ny * o); ctx.stroke();
}

function shapeShade(ctx, path, col, sh, lv, off, flat, shadowCol) {
  if (flat) { path(); ctx.fillStyle = shadowCol; ctx.fill(); return; }
  path(); ctx.fillStyle = sh; ctx.fill();
  ctx.save(); path(); ctx.clip();
  ctx.translate(lv[0] * off, lv[1] * off * 0.6);
  path(); ctx.fillStyle = col; ctx.fill();
  ctx.restore();
  path(); ctx.strokeStyle = OLC; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.stroke();
}

function shoe(ctx, x, y, ang, look, lv, flat, shadowCol, facingScale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const p = () => {
    ctx.beginPath();
    ctx.moveTo(-17, -14);
    ctx.lineTo(10, -14);
    ctx.quadraticCurveTo(34, -10, 40, 8);
    ctx.quadraticCurveTo(40, 15, 32, 15);
    ctx.lineTo(-20, 15);
    ctx.quadraticCurveTo(-26, 15, -26, 6);
    ctx.closePath();
  };
  shapeShade(ctx, p, look.shoe, look.shoeSh, lv, 8, flat, shadowCol);
  if (!flat) {
    ctx.fillStyle = "#f4f4f4"; ctx.fillRect(-24, 9, 62, 6);
    ctx.strokeStyle = OLC; ctx.lineWidth = 3; ctx.strokeRect(-24, 9, 62, 6);
  }
  ctx.restore();
}

function hand(ctx, x, y, ang, code, look, flat, shadowCol, lv) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-ang);
  // now local +y points along the forearm direction (forward from elbow to wrist)
  const col = flat ? shadowCol : look.skin;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const fingers = (n, spread, len, w) => {
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * spread;
      const fx = Math.sin(a) * len, fy = 12 + Math.cos(a) * len;
      if (!flat) { ctx.strokeStyle = OLC; ctx.lineWidth = w + 6; ctx.beginPath(); ctx.moveTo(Math.sin(a) * 8, 10); ctx.lineTo(fx, fy); ctx.stroke(); }
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(Math.sin(a) * 8, 10); ctx.lineTo(fx, fy); ctx.stroke();
    }
  };
  const palm = (r) => {
    ctx.beginPath(); ctx.arc(0, 14, r, 0, TAU);
    ctx.fillStyle = col; ctx.fill();
    if (!flat) { ctx.strokeStyle = OLC; ctx.lineWidth = 5; ctx.stroke(); }
  };
  if (code === 2) { // open palm: 4 fingers + thumb
    fingers(4, 0.3, 26, 9);
    palm(19);
    if (!flat) { ctx.strokeStyle = OLC; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(14, 12); ctx.lineTo(28, 18); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.stroke(); }
  } else if (code === 3) { // point: index finger out
    if (!flat) { ctx.strokeStyle = OLC; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, 62); ctx.stroke(); }
    ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, 62); ctx.stroke();
    palm(19);
  } else if (code === 1) { // fist
    palm(22);
    if (!flat) { ctx.strokeStyle = look.skinSh; ctx.lineWidth = 3; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 8, 22); ctx.lineTo(i * 8, 32); ctx.stroke(); } }
  } else { // relaxed
    palm(18);
    if (!flat) { ctx.strokeStyle = OLC; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(2, 20, 7, 0.2, 2.6); ctx.stroke(); }
  }
  ctx.restore();
}

function holdProp(ctx, kind, x, y, ang, t) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === "hair") {
    // a single hair pinched in the fingers: hangs straight DOWN under gravity
    ctx.translate(Math.sin(ang) * 36, Math.cos(ang) * 36);
    ctx.strokeStyle = "#111"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
    const sw = Math.sin(t * 4) * 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-14 + sw, 40, 20 + sw, 70, 4 + sw * 1.4, 120); ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.rotate(-ang);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.strokeStyle = OLC; ctx.lineWidth = 5;
  if (kind === "momo") {
    ctx.translate(0, 34);
    ctx.fillStyle = "#fff8ea";
    ctx.beginPath(); ctx.moveTo(-26, 8); ctx.quadraticCurveTo(-30, -22, 0, -26); ctx.quadraticCurveTo(30, -22, 26, 8); ctx.quadraticCurveTo(0, 20, -26, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#d9c9a8"; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 5, -24); ctx.quadraticCurveTo(i * 9, -12, i * 8, -2); ctx.stroke(); }
  } else if (kind === "hairmomo") {
    ctx.translate(0, 34);
    ctx.fillStyle = "#fff8ea";
    ctx.beginPath(); ctx.moveTo(-26, 8); ctx.quadraticCurveTo(-30, -22, 0, -26); ctx.quadraticCurveTo(30, -22, 26, 8); ctx.quadraticCurveTo(0, 20, -26, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#111"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.bezierCurveTo(10, -50, 40, -10, 52, -60 + Math.sin(t * 6) * 4); ctx.stroke();
  } else if (kind === "bite") {
    ctx.translate(0, 34);
    ctx.fillStyle = "#fff8ea";
    ctx.beginPath(); ctx.moveTo(-26, 8); ctx.quadraticCurveTo(-30, -22, -4, -26); ctx.quadraticCurveTo(8, -14, 14, -18); ctx.quadraticCurveTo(30, -10, 26, 8); ctx.quadraticCurveTo(0, 20, -26, 8); ctx.fill(); ctx.stroke();
  } else if (kind === "hair") {
    ctx.strokeStyle = "#111"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 30); ctx.bezierCurveTo(-18, 70 + Math.sin(t * 5) * 3, 24, 90, 6, 128 + Math.sin(t * 4) * 6); ctx.stroke();
  } else if (kind === "stick") {
    ctx.strokeStyle = OLC; ctx.lineWidth = 17;
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, 120); ctx.stroke();
    ctx.strokeStyle = "#9a6a3a"; ctx.lineWidth = 9; ctx.stroke();
  } else if (kind === "ladle") {
    ctx.strokeStyle = OLC; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 100); ctx.stroke();
    ctx.strokeStyle = "#b9bdc6"; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = "#b9bdc6"; ctx.strokeStyle = OLC; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 112, 24, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (kind === "pin") {
    ctx.strokeStyle = OLC; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 100); ctx.stroke();
    ctx.strokeStyle = "#e8c98a"; ctx.lineWidth = 12; ctx.stroke();
  }
  ctx.restore();
}

function hairBack(ctx, look, sw, t) {
  if (look.style === "long") {
    ctx.fillStyle = look.hair; ctx.strokeStyle = OLC; ctx.lineWidth = 6;
    ctx.save(); ctx.translate(-50, -8); ctx.rotate(sw * 0.8);
    ctx.beginPath(); ctx.moveTo(10, -30); ctx.quadraticCurveTo(-70, 10, -46 + Math.sin(t * 3) * 3, 120); ctx.quadraticCurveTo(-10, 90, 20, 30); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  if (look.style === "bandana") {
    ctx.fillStyle = look.band; ctx.strokeStyle = OLC; ctx.lineWidth = 5;
    for (let i = 0; i < 2; i++) {
      ctx.save(); ctx.translate(-70, -36); ctx.rotate(0.5 + i * 0.5 + sw * 1.2 + Math.sin(t * 5 + i) * 0.08);
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-58, 0 + i * 12); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  }
}

function hairFront(ctx, look, sw, lvx, view, t, flat, sc) {
  if (flat) return;
  const fill = (path) => {
    path();
    ctx.fillStyle = look.hair; ctx.fill();
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = look.hairSh;
    ctx.beginPath(); ctx.rect(lvx > 0 ? -120 : 6, -140, 114, 200); ctx.fill();
    ctx.restore();
    path(); ctx.strokeStyle = OLC; ctx.lineWidth = 6; ctx.lineJoin = "round"; ctx.stroke();
  };
  const back = view === "back";
  const cap = () => {
    ctx.beginPath();
    ctx.arc(0, 0, 78, Math.PI * 1.0, Math.PI * 2.0, false);
    if (back) { ctx.arc(0, 0, 76, 0, Math.PI, false); }
    else { ctx.lineTo(74, -34); ctx.quadraticCurveTo(46, -66, 10, -58); ctx.quadraticCurveTo(-30, -70, -68, -36); }
    ctx.closePath();
  };
  const st = look.style;
  if (st === "spike" || st === "bandana" || st === "short" || st === "long") {
    if (st !== "short") {
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (1.12 + i * 0.15);
        const tipR = 108 + (i % 2) * 12 - (st === "long" ? 28 : 0);
        const sa = sw * 0.5;
        fill(() => {
          ctx.beginPath();
          ctx.moveTo(Math.cos(a - 0.17) * 72, Math.sin(a - 0.17) * 72);
          ctx.lineTo(Math.cos(a + sa) * tipR, Math.sin(a + sa) * tipR);
          ctx.lineTo(Math.cos(a + 0.17) * 72, Math.sin(a + 0.17) * 72);
          ctx.closePath();
        });
      }
    }
    fill(cap);
  }
  if (st === "short") {
    // tuft above ears
  }
  if (st === "bandana") {
    ctx.fillStyle = look.band; ctx.strokeStyle = OLC; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-72, -22); ctx.quadraticCurveTo(0, -58, 72, -22); ctx.lineTo(72, -44); ctx.quadraticCurveTo(0, -80, -72, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (st === "topi") {
    // side hair
    ctx.fillStyle = look.hair;
    ctx.beginPath(); ctx.ellipse(-66, -14, 10, 22, 0, 0, TAU); ctx.fill();
    const topi = () => {
      ctx.beginPath();
      ctx.moveTo(-72, -30);
      ctx.quadraticCurveTo(-78, -98, 0, -96 - 4);
      ctx.quadraticCurveTo(78, -98, 72, -30);
      ctx.quadraticCurveTo(0, -42, -72, -30);
      ctx.closePath();
    };
    ctx.save();
    topi();
    ctx.fillStyle = "#fbfbf6"; ctx.fill();
    ctx.clip();
    ctx.fillStyle = "#d9dbe0"; ctx.beginPath(); ctx.rect(lvx > 0 ? -120 : 10, -140, 110, 120); ctx.fill();
    ctx.strokeStyle = "#cfd2d9"; ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 20, -40); ctx.lineTo(i * 14, -98); ctx.stroke(); }
    ctx.restore();
    topi(); ctx.strokeStyle = OLC; ctx.lineWidth = 6; ctx.stroke();
  }
  if (st === "bald") {
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(0, 0, 58, Math.PI * (lvx > 0 ? 1.15 : 1.6), Math.PI * (lvx > 0 ? 1.38 : 1.85)); ctx.stroke();
  }
}

/** A: { look, x, ground, facing, pose, E, vis, blink, t, view, lx, shadowCol, sw, bruise, alpha } */
export function drawActor(ctx, A, flat = false) {
  const look = A.look, p = { ...POSE0, ...A.pose };
  const s = look.scale || 1, f = A.facing;
  const lx = A.lx ?? -0.6;
  const lv = [lx * f, -0.8]; // light vector in local space
  const shadowCol = A.shadowCol || "#4a3a50";
  const view = A.view || "3q";
  const bw = look.build || 1;
  // geometry
  const front = view === "front" || view === "back";
  const hxN = front ? -22 : -6, hxF = front ? 22 : 10;
  const tmpN = legPts(0, 0, p.lNt, p.lNk), tmpF = legPts(0, 0, p.lFt, p.lFk);
  const hipH = p.hipH != null ? p.hipH : Math.max(tmpN.ay, tmpF.ay) + 14;
  const hy = -(hipH + p.lift) + p.oy, hx = p.ox;
  const legN = legPts(hx + hxN, hy, p.lNt, p.lNk), legF = legPts(hx + hxF, hy, p.lFt, p.lFk);
  const T = D.torso;
  const sqx = Math.sqrt(1 / p.squash);
  ctx.save();
  ctx.translate(A.x, A.ground);
  ctx.scale(f * s * sqx, s * p.squash);
  ctx.translate(0, 0);
  // contact shadows (before body, drawn by caller in unscaled? we draw here)
  if (!flat) {
    for (const lg of [legF, legN]) {
      const h = Math.max(0, -(lg.ay) - 14);
      const k = 1 - clamp(h / 70, 0, 1);
      if (k <= 0.02) continue;
      ctx.fillStyle = shadowCol; ctx.globalAlpha = 0.85 * k;
      ctx.beginPath(); ctx.ellipse(lg.ax + 8, 3, 40 * (0.6 + 0.4 * k), 9 * (0.6 + 0.4 * k), 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  if (p.rot) { ctx.translate(hx, hy); ctx.rotate(p.rot); ctx.translate(-hx, -hy); }
  const sw = A.sw || 0;
  const lean = p.lean;
  // torso frame helpers
  const tp = (x, y) => [hx + x * Math.cos(lean) - y * Math.sin(lean), hy + x * Math.sin(lean) + y * Math.cos(lean)];
  const shW = 50 * bw, hpW = 40 * bw;
  const shNear = tp(front ? -(shW - 12) : -4, -T + 22), shFar = tp(front ? (shW - 12) : 18, -T + 22);
  const armGeom = (sh, u, b) => {
    const ex = sh[0] + Math.sin(u) * D.up, ey = sh[1] + Math.cos(u) * D.up;
    const fa = u + b;
    return { sx: sh[0], sy: sh[1], ex, ey, wx: ex + Math.sin(fa) * D.fore, wy: ey + Math.cos(fa) * D.fore, fa };
  };
  const armN = armGeom(shNear, p.aNu, p.aNb), armF = armGeom(shFar, p.aFu, p.aFb);
  const sleeve = look.sleeve === "skin" ? look.skin : look.shirt, sleeveSh = look.sleeve === "skin" ? look.skinSh : look.shirtSh;
  const longSleeve = look.outfit === "panjabi";
  const drawLeg = (lg, far) => {
    const shadeK = far ? 0.82 : 1;
    const pc = far ? look.pantsSh : look.pants, ps = far ? mixColor(look.pantsSh, "#000000", 0.2) : look.pantsSh;
    limb(ctx, lg.hx, lg.hy, lg.kx, lg.ky, 46 * bw, pc, ps, lv, flat, shadowCol);
    limb(ctx, lg.kx, lg.ky, lg.ax, lg.ay, 38 * Math.sqrt(bw), pc, ps, lv, flat, shadowCol);
    const ang = clamp(-lg.sa * 0.6, -0.5, 0.7);
    shoe(ctx, lg.ax + 2, lg.ay + 2, ang, look, lv, flat, shadowCol);
  };
  const drawArm = (g, far, code, hold) => {
    const skinC = far ? look.skinSh : look.skin;
    limb(ctx, g.sx, g.sy, g.ex, g.ey, 34 * Math.sqrt(bw), far ? sleeveSh : sleeve, far ? mixColor(sleeveSh, "#000000", 0.15) : sleeveSh, lv, flat, shadowCol);
    limb(ctx, g.ex, g.ey, g.wx, g.wy, 28, longSleeve ? (far ? sleeveSh : sleeve) : skinC, look.skinSh, lv, flat, shadowCol);
    hand(ctx, g.wx, g.wy, g.fa, code, look, flat, shadowCol, lv);
    if (hold && !flat) holdProp(ctx, hold, g.wx, g.wy, g.fa, A.t);
  };
  // back hair first
  const headC = tp(5, -T - 50);
  // order: far leg, far arm, near leg, torso, head, near arm
  drawLeg(legF, true);
  drawArm(armF, true, p.hF, p.holdF);
  drawLeg(legN, false);
  // pants hip block
  ctx.save();
  ctx.translate(hx, hy); ctx.rotate(lean * 0.5);
  const hipBlock = () => { ctx.beginPath(); ctx.roundRect(-hpW, -24, hpW * 2, 52, 16); };
  shapeShade(ctx, hipBlock, look.pants, look.pantsSh, lv, 12, flat, shadowCol);
  ctx.restore();
  // torso
  ctx.save();
  ctx.translate(hx, hy); ctx.rotate(lean);
  const bel = (look.belly || 0) + Math.sin(A.t * 1.6) * 0.01;
  const torsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(-hpW, 8);
    ctx.lineTo(-shW, -T + 34);
    ctx.quadraticCurveTo(-shW, -T + 2, -shW + 26, -T + 2);
    ctx.lineTo(shW - 26, -T + 2);
    ctx.quadraticCurveTo(shW, -T + 2, shW, -T + 34);
    ctx.lineTo(hpW, 8);
    ctx.quadraticCurveTo(0, 26, -hpW, 8);
    ctx.closePath();
    if (bel > 0.05) { ctx.moveTo(10, -T * 0.35); ctx.ellipse(hpW * 0.55 + 4, -T * 0.34, bel * 50 * Math.sqrt(bw) , bel * 56, 0, 0, TAU); }
  };
  shapeShade(ctx, torsoPath, look.shirt, look.shirtSh, lv, 16, flat, shadowCol);
  if (!flat) {
    ctx.save(); torsoPath(); ctx.clip();
    const outfit = look.outfit;
    if (outfit === "shirt") {
      ctx.fillStyle = "#fff"; ctx.strokeStyle = OLC; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-20, -T + 2); ctx.lineTo(0, -T + 36); ctx.lineTo(20, -T + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -T + 36); ctx.lineTo(0, 6); ctx.stroke();
      ctx.fillStyle = look.shirtSh; ctx.strokeStyle = OLC; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-34 * bw * 0.7, -T + 56, 24, 28, 4); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 3; i++) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, -T + 62 + i * 30, 3.5, 0, TAU); ctx.fill(); }
    } else if (outfit === "panjabi") {
      ctx.strokeStyle = OLC; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -T + 4); ctx.lineTo(0, -30); ctx.stroke();
      ctx.fillStyle = look.vest; ctx.beginPath(); ctx.moveTo(-shW, -T + 30); ctx.lineTo(-18, -T + 6); ctx.lineTo(-18, 20); ctx.lineTo(-hpW - 6, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(shW, -T + 30); ctx.lineTo(18, -T + 6); ctx.lineTo(18, 20); ctx.lineTo(hpW + 6, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (outfit === "vest") {
      ctx.fillStyle = look.vest; ctx.strokeStyle = OLC; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-shW - 4, -T + 30); ctx.lineTo(-16, -T); ctx.lineTo(-10, 20); ctx.lineTo(-hpW - 10, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(shW + 4, -T + 30); ctx.lineTo(16, -T); ctx.lineTo(10, 20); ctx.lineTo(hpW + 10, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (outfit === "apron") {
      const a = () => {
        ctx.beginPath(); ctx.moveTo(-34 * bw, -T + 40); ctx.lineTo(34 * bw + 16, -T + 40); ctx.lineTo(hpW * 0.55 + 12 + bel * 50, 40 + sw * 30); ctx.lineTo(-hpW - 12, 40 - sw * 30); ctx.closePath();
      };
      a(); ctx.fillStyle = look.apron; ctx.fill();
      ctx.save(); a(); ctx.clip(); ctx.fillStyle = look.apronSh; ctx.fillRect(lv[0] > 0 ? 8 : -120, -T, 130, 260); ctx.restore();
      ctx.strokeStyle = OLC; ctx.lineWidth = 4.5; a(); ctx.stroke();
      ctx.fillStyle = "#e84a3a"; ctx.beginPath(); ctx.arc(20, -50, 11, 0, TAU); ctx.fill(); ctx.stroke();
      
    }
    ctx.restore();
    ctx.strokeStyle = OLC; ctx.lineWidth = 6; torsoPath(); ctx.stroke();
  }
  ctx.restore();
  // head
  ctx.save();
  ctx.translate(headC[0], headC[1] + Math.sin(A.t * 1.6) * 0.8);
  ctx.rotate(p.head + lean * 0.3);
  const turn = view === "front" || view === "back" ? 0 : view === "side" ? 1 : p.turn;
  const headY = (A.E ? (A.E.op > 0.3 || (A.vis && A.vis.o > 0.7) ? 3 : 0) : 0);
  ctx.translate(0, headY);
  if (flat) {
    ctx.fillStyle = shadowCol; ctx.beginPath(); ctx.ellipse(0, 0, 72, 71, 0, 0, TAU); ctx.fill();
    ctx.fillRect(-14, 40, 28, 70);
  } else {
    hairBack(ctx, look, sw, A.t);
    const headP = () => { ctx.beginPath(); ctx.ellipse(0, 0, 72, 71, 0, 0, TAU); };
    // neck
    ctx.fillStyle = look.skinSh; ctx.strokeStyle = OLC; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(-20, 40, 40, 50, 8); ctx.fill(); ctx.stroke();
    // ears
    const earAt = (ex) => { ctx.fillStyle = look.skin; ctx.strokeStyle = OLC; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(ex, 8, 11, 17, 0, 0, TAU); ctx.fill(); ctx.stroke(); };
    const th = turn * 1.45;
    const eL = -72 * Math.cos(th), eR = 72 * Math.cos(th);
    if (view !== "side" && turn < 0.95) { earAt(eL); earAt(eR); } else { earAt(-8); }
    shapeShade(ctx, headP, look.skin, look.skinSh, lv, 18, false, shadowCol);
    if (A.E) {
      const E = A.E;
      if (E.red > 0.02 || E.pale > 0.02) {
        ctx.save(); headP(); ctx.clip();
        if (E.red > 0.02) { ctx.fillStyle = `rgba(240,40,40,${E.red * 0.38})`; ctx.fillRect(-80, -80, 160, 160); }
        if (E.pale > 0.02) { ctx.fillStyle = `rgba(220,235,255,${E.pale * 0.38})`; ctx.fillRect(-80, -80, 160, 160); }
        ctx.restore();
      }
    }
    if (look.beard) {
      ctx.save(); headP(); ctx.clip();
      ctx.fillStyle = look.hair; ctx.beginPath(); ctx.moveTo(-84, 16); ctx.quadraticCurveTo(0, 96, 84, 16); ctx.lineTo(84, 100); ctx.lineTo(-84, 100); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = OLC; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 70, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    if (view !== "back") {
      ctx.save(); ctx.translate(0, 6);
      drawFace(ctx, faceLook(look, A.E), A.E, A.vis, A.blink || 0, turn, A.t, view === "side" ? "side" : "3q", { bruise: A.bruise });
      ctx.restore();
    }
    ctx.strokeStyle = OLC; ctx.lineWidth = 6; headP(); ctx.stroke();
    hairFront(ctx, look, sw, lv[0], view, A.t, false);
    // stars (dazed)
    if (A.E && A.E.stars > 0.3) {
      for (let i = 0; i < 4; i++) {
        const a = A.t * 4 + i * 1.57;
        const x = Math.cos(a) * 70, y = -92 + Math.sin(a) * 14;
        star(ctx, x, y, 12, "#ffe14a");
      }
    }
  }
  ctx.restore();
  // near arm last
  drawArm(armN, false, p.hN, p.holdN);
  ctx.restore();
  return { legN, legF, armN, armF };
}

function faceLook(look, E) {
  let c = look.skin;
  if (E && E.red > 0.02) c = mixColor(c, "#f02828", clamp(E.red * 0.38, 0, 1));
  if (E && E.pale > 0.02) c = mixColor(c, "#dcebff", clamp(E.pale * 0.38, 0, 1));
  return c === look.skin ? look : { ...look, skin: c };
}
export function star(ctx, x, y, r, col) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = OLC; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

/** full actor render with cast shadow */
export function renderActor(ctx, A) {
  const sunH = A.sunH ?? 0.35;
  const lx = A.lx ?? -0.6;
  // cast shadow: flattened silhouette skewed away from the light, shrinks with lift
  ctx.save();
  const lift = (A.pose && A.pose.lift) || 0;
  const g = A.ground;
  ctx.translate(A.x, g);
  ctx.transform(1, 0, lx * 0.5, -sunH * 0.6, 0, 0);
  ctx.translate(-A.x, -g);
  ctx.globalAlpha = clamp(1 - lift / 160, 0.3, 1);
  drawActor(ctx, { ...A, ground: g + lift * 0 }, true);
  ctx.restore();
  return drawActor(ctx, A, false);
}
