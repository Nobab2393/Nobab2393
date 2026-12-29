// Jointed cut-out rig with IK legs/arms, cel shading, full face acting, outfits, props and animated shadows.
import { CharDef, Face, INK, Light, Pose, TAU, clamp, hash, lerp, smooth, vnoise } from "./core";

export const L1 = 112, L2 = 112, LEG = L1 + L2, TORSO = 168, HR_Y = 94, HR_X = 86, UA = 80, FA = 76, ANK = 14, HAND = 19;

type V = { x: number; y: number };
export interface Rig {
  hip: V; sh: V[]; neck: V; head: V & { ang: number };
  knees: V[]; ankles: (V & { ang: number })[]; elbows: V[]; hands: (V & { ang: number })[]; H: number;
}

function ik2(ax: number, ay: number, bx: number, by: number, l1: number, l2: number, sign: number) {
  let dx = bx - ax, dy = by - ay;
  let d = Math.hypot(dx, dy);
  const maxd = (l1 + l2) * 0.999;
  if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; }
  if (d < 1e-3) d = 1e-3;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d, uy = dy / d;
  return { kx: ax + ux * a + uy * h * sign, ky: ay + uy * a - ux * h * sign, ex: ax + dx, ey: ay + dy };
}

export function computeRig(p: Pose): Rig {
  const reach = LEG * 0.992;
  let H: number;
  if (p.hipH !== undefined) H = p.hipH;
  else {
    let cons = 1e9;
    for (const f of p.feet) {
      const dx = f.x - p.hipX;
      cons = Math.min(cons, f.lift + ANK + Math.sqrt(Math.max(0, reach * reach - dx * dx)));
    }
    H = Math.min(LEG * 0.965 + ANK - p.crouch, cons);
  }
  H += p.hipLift + p.air;
  const hip = { x: p.hipX, y: -H };
  const ankles = p.feet.map((f) => ({ x: f.x, y: -(f.lift + p.air + ANK), ang: f.ang }));
  const knees = ankles.map((a) => {
    const r = ik2(hip.x, hip.y, a.x, a.y, L1, L2, 1);
    return { x: r.kx, y: r.ky };
  });
  const dir = { x: Math.sin(p.lean), y: -Math.cos(p.lean) };
  const tl = TORSO * (1 + 0.012 * p.breath);
  const c = { x: hip.x + dir.x * tl, y: hip.y + dir.y * tl - p.shrug };
  const n = { x: Math.cos(p.lean), y: Math.sin(p.lean) };
  const sh = [{ x: c.x + n.x * 12, y: c.y + n.y * 12 }, { x: c.x - n.x * 12, y: c.y - n.y * 12 }];
  const neck = { x: c.x + dir.x * 8, y: c.y + dir.y * 8 };
  const ha = p.lean * 0.5 + p.headRot;
  const head = { x: neck.x + Math.sin(ha) * (HR_Y + 8), y: neck.y - Math.cos(ha) * (HR_Y + 8), ang: ha };
  const elbows: V[] = [], hands: (V & { ang: number })[] = [];
  p.arms.forEach((arm, i) => {
    const s = sh[i];
    let ex: number, ey: number, hx: number, hy: number;
    if (arm.ik) {
      const r = ik2(s.x, s.y, arm.ik.x, -arm.ik.y, UA, FA, arm.ik.bend ?? -1);
      ex = r.kx; ey = r.ky; hx = r.ex; hy = r.ey;
    } else {
      ex = s.x + Math.sin(arm.a) * UA; ey = s.y + Math.cos(arm.a) * UA;
      hx = ex + Math.sin(arm.a + arm.b) * FA; hy = ey + Math.cos(arm.a + arm.b) * FA;
    }
    elbows.push({ x: ex, y: ey });
    hands.push({ x: hx, y: hy, ang: Math.atan2(hx - ex, hy - ey) });
  });
  return { hip, sh, neck, head, knees, ankles, elbows, hands, H };
}

export function toWorld(p: Pose, v: V): V {
  return { x: p.x + v.x * p.face * p.scale, y: p.y + v.y * p.scale };
}
/** world point -> character-local coords (y up positive) for IK targets */
export function toLocal(p: Pose, wx: number, wy: number): V {
  return { x: (wx - p.x) / (p.face * p.scale), y: -(wy - p.y) / p.scale };
}

// ---------- cel helpers ----------
export function localLight(ctx: CanvasRenderingContext2D, light: Light): V {
  const m = ctx.getTransform();
  const det = m.a * m.d - m.b * m.c || 1;
  const x = (m.d * light.dx - m.c * light.dy) / det;
  const y = (-m.b * light.dx + m.a * light.dy) / det;
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}
export function celShape(ctx: CanvasRenderingContext2D, p: Path2D, base: string, shade: string, light: Light, off = 14, lw = 5, outline = INK) {
  const l = localLight(ctx, light);
  ctx.save();
  ctx.fillStyle = shade; ctx.fill(p);
  ctx.clip(p);
  ctx.translate(l.x * off, l.y * off);
  ctx.fillStyle = base; ctx.fill(p);
  ctx.restore();
  ctx.lineWidth = lw; ctx.strokeStyle = outline; ctx.lineJoin = "round"; ctx.stroke(p);
}
export function limb(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, w: number, base: string, shade: string, light: Light, lw = 5) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
  ctx.strokeStyle = INK; ctx.lineWidth = w + lw * 2; ctx.stroke();
  ctx.strokeStyle = base; ctx.lineWidth = w; ctx.stroke();
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
  let nx = -dy / d, ny = dx / d;
  const l = localLight(ctx, light);
  if (nx * l.x + ny * l.y > 0) { nx = -nx; ny = -ny; }
  const o = w * 0.28;
  ctx.beginPath(); ctx.moveTo(ax + nx * o, ay + ny * o); ctx.lineTo(bx + nx * o, by + ny * o);
  ctx.strokeStyle = shade; ctx.lineWidth = w * 0.44; ctx.stroke();
}
const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = c; ctx.fill();
};
function drop(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, c = "#9fdcff") {
  ctx.beginPath(); ctx.moveTo(x, y - 12 * s); ctx.bezierCurveTo(x + 9 * s, y - 2 * s, x + 8 * s, y + 8 * s, x, y + 8 * s);
  ctx.bezierCurveTo(x - 8 * s, y + 8 * s, x - 9 * s, y - 2 * s, x, y - 12 * s);
  ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
}

// ---------- blink ----------
export function blinkAmt(t: number, seed: number, extra: number[] = []) {
  let amt = 0;
  let T = 0.6 + hash(seed) * 1.6;
  let k = 0;
  while (T < t + 0.3 && k < 80) {
    const u = (t - T) / 0.17;
    if (u >= 0 && u <= 1) amt = Math.max(amt, u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7);
    T += 2.1 + hash(seed * 3.1 + k * 1.7) * 1.9; // blink every ~2-4 s
    k++;
  }
  for (const e of extra) {
    const u = (t - e) / 0.2;
    if (u >= 0 && u <= 1) amt = Math.max(amt, u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7);
  }
  return amt;
}

export interface DrawOpts {
  t: number; light: Light; vx?: number; vy?: number; wind?: number; blinks?: number[]; view?: "front" | "back";
}

/** final face = acted expression + character habits + blink + lip-sync */
export function finalFace(def: CharDef, p: Pose, o: DrawOpts): Face {
  const f = { ...p.expr };
  const t = o.t, s = def.seed;
  f.bL += def.browAsym * 0.16 + vnoise(t * 0.9 + s) * 0.05;
  f.bR += -def.browAsym * 0.1 + vnoise(t * 0.8 + s * 2) * 0.05;
  if (def.smirkSide > 0) f.sR += 0.08 + Math.max(0, f.sR) * 0.1; else f.sL += 0.08 + Math.max(0, f.sL) * 0.1;
  const b = blinkAmt(t, s, o.blinks);
  f.eL = f.eL * (1 - b) + 0.02 * b; f.eR = f.eR * (1 - b * 0.97) + 0.02 * b;
  f.lx += vnoise(t * 0.5 + s * 3) * 0.08; f.ly += vnoise(t * 0.45 + s * 5) * 0.06;
  if (p.speak > 0.02) {
    const amp = def.talkAmp * p.speak;
    f.mo = Math.max(f.mo * 0.45, p.mouthO * amp * (0.75 + f.mo * 0.5));
    f.mw = f.mw * 0.45 + p.mouthW * 0.85;
    if (f.teeth < 0.3 && p.mouthO > 0.5) f.teeth = 0.4;
  }
  if (f.cry > 0.4) { f.mo = Math.max(f.mo, 0.45 + 0.2 * Math.sin(t * 17)); }
  return f;
}

// ---------- face ----------
function drawFace(ctx: CanvasRenderingContext2D, def: CharDef, p: Pose, F: Face, o: DrawOpts, headPath: Path2D) {
  const t = o.t;
  const turn = clamp(p.headTurn, -1, 1);
  const fx = turn * 34, faceW = 1 - 0.4 * Math.abs(turn);
  const light = o.light;
  const l = localLight(ctx, light);
  // flush / pallor
  if (F.red > 0.02 || F.pale > 0.02) {
    ctx.save(); ctx.clip(headPath);
    if (F.red > 0.02) { ctx.fillStyle = `rgba(235,60,50,${0.5 * clamp(F.red, 0, 1)})`; ctx.fillRect(-100, -110, 200, 220); }
    if (F.pale > 0.02) { ctx.fillStyle = `rgba(170,205,200,${0.5 * clamp(F.pale, 0, 1)})`; ctx.fillRect(-100, -110, 200, 220); }
    ctx.restore();
  }
  const eyeY = 6;
  const eyes: { ex: number; rx: number; side: number }[] = [];
  for (const s of [-1, 1]) {
    const far = s * turn < 0;
    const rx = 21 * (far ? 1 - 0.55 * Math.abs(turn) : 1 - 0.08 * Math.abs(turn));
    eyes.push({ ex: fx + s * 31 * faceW * (far ? 0.9 : 1), rx, side: s });
  }
  // blush
  if (F.blush > 0.02) {
    for (const e of eyes) { ctx.beginPath(); ctx.ellipse(e.ex * 1.05, 42, 19 * (e.rx / 21), 11, 0, 0, TAU); ctx.fillStyle = `rgba(255,85,110,${0.5 * clamp(F.blush, 0, 1)})`; ctx.fill(); }
  }
  // forehead worry lines
  if (F.fore > 0.2) {
    ctx.strokeStyle = `rgba(28,18,38,${0.35 * clamp(F.fore, 0, 1)})`; ctx.lineWidth = 3.5; ctx.lineCap = "round";
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(fx - 26, -50 - i * 11); ctx.quadraticCurveTo(fx, -56 - i * 11 - F.fore * 4, fx + 26, -50 - i * 11); ctx.stroke(); }
  }
  // eyes
  eyes.forEach((e, idx) => {
    const open = idx === 0 ? F.eL : F.eR;
    const tilt = idx === 0 ? F.tL : F.tR;
    const raise = idx === 0 ? F.bL : F.bR;
    const ry = 26 * (open > 1 ? 1 + (open - 1) * 0.7 : 1);
    const rx = e.rx * (open > 1 ? 1 + (open - 1) * 0.25 : 1);
    const ex = e.ex, ey = eyeY;
    const op = clamp(open, 0, 1);
    const path = new Path2D(); path.ellipse(ex, ey, rx, ry, 0, 0, TAU);
    const lidY = ey - ry + 2 * ry * (1 - op);
    const yl = (dx: number) => lidY - tilt * 11 * ((dx * e.side) / rx);
    const bulge = F.sq * (1 - op) * 1.0 - 0.25 * (1 - op) * (1 - F.sq);
    const cy = (yl(-rx) + yl(rx)) / 2 - bulge * 18;
    ctx.save();
    ctx.fillStyle = "#fff"; ctx.fill(path); ctx.clip(path);
    const pr = 13.5, pscale = F.pup;
    const lookx = clamp(F.lx, -1.2, 1.2) * 7 + turn * 9, looky = clamp(F.ly, -1.2, 1.2) * 8;
    const px = ex + lookx * (rx / 21), py = ey + looky;
    dot(ctx, px, py, pr * (0.8 + 0.2 * pscale), "#3a2420");
    dot(ctx, px, py, 7.5 * pscale + 1.5, "#120a12");
    dot(ctx, px + l.x * 5.5 - 1, py + l.y * 5.5 - 1, 4.6, "#fff");
    dot(ctx, px - l.x * 4, py - l.y * 4 + 3, 2.2 * (0.5 + F.shine), "rgba(255,255,255,0.8)");
    if (F.tear > 0.2) { // wet shine builds before tears fall
      ctx.fillStyle = `rgba(150,220,255,${0.55 + 0.4 * F.tear})`;
      ctx.beginPath(); ctx.ellipse(ex, ey + ry - 1, rx + 2, 4 + F.tear * 9, 0, 0, TAU); ctx.fill();
    }
    // lids (skin)
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.moveTo(ex - rx - 8, ey - ry - 24); ctx.lineTo(ex + rx + 8, ey - ry - 24);
    ctx.lineTo(ex + rx + 8, yl(rx + 8)); ctx.quadraticCurveTo(ex, cy * 2 - (yl(-rx) + yl(rx)) / 2, ex - rx - 8, yl(-rx - 8)); ctx.closePath(); ctx.fill();
    // cheek lift (lower lid)
    const lowY = ey + ry - F.sq * ry * 0.7;
    if (F.sq > 0.02) {
      ctx.beginPath(); ctx.moveTo(ex - rx - 8, ey + ry + 20); ctx.lineTo(ex - rx - 8, lowY + 6);
      ctx.quadraticCurveTo(ex, lowY - 10 * F.sq, ex + rx + 8, lowY + 6); ctx.lineTo(ex + rx + 8, ey + ry + 20); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // eye outline: only the open part
    ctx.save();
    ctx.beginPath(); ctx.rect(ex - rx - 8, ey - ry - 24, rx * 2 + 16, ry * 2 + 60); ctx.clip();
    ctx.lineWidth = 3; ctx.strokeStyle = INK;
    if (op > 0.15) { ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0.05 * Math.PI, 0.95 * Math.PI); ctx.stroke(); }
    ctx.restore();
    // upper lid line
    ctx.beginPath(); ctx.moveTo(ex - rx - 2, yl(-rx - 2)); ctx.quadraticCurveTo(ex, cy * 2 - (yl(-rx) + yl(rx)) / 2, ex + rx + 2, yl(rx + 2));
    ctx.lineWidth = 6.5; ctx.strokeStyle = INK; ctx.lineCap = "round"; ctx.stroke();
    if (def.lashes) { // lash flick at the outer corner
      const ox = ex + e.side * (rx + 1), oy = yl(e.side * rx);
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + e.side * 11, oy - 8); ctx.lineWidth = 5; ctx.stroke();
    }
    // brow
    const by = ey - ry - 22 - raise * 20 - (op < 0.5 ? 0 : 0);
    const inn = -e.side * 27, out = e.side * 27;
    const yi = by + tilt * 12, yo = by - tilt * 6;
    ctx.beginPath(); ctx.moveTo(ex + inn, yi); ctx.quadraticCurveTo(ex, (yi + yo) / 2 - 9 - Math.max(0, raise) * 3, ex + out, yo);
    ctx.lineWidth = 11; ctx.strokeStyle = def.hairS; ctx.stroke();
    ctx.lineWidth = 7.5; ctx.strokeStyle = def.hair === "#f4f4f4" ? "#aaa" : mixBrow(def.hair); ctx.stroke();
  });
  // nose
  const nx = fx * 1.15;
  ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(nx - 5 + turn * 4, 28); ctx.quadraticCurveTo(nx + 8 + turn * 10, 38, nx - 5 + turn * 2, 40); ctx.stroke();
  if (F.wrinkle > 0.25) {
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(nx - 12, 14 + i * 7); ctx.lineTo(nx + 12, 14 + i * 7 - 2); ctx.stroke(); }
  }
  // mouth
  const my = 66;
  const hw = 25 * (1 + 0.45 * F.mw) * (1 - 0.25 * Math.abs(turn));
  const mx = fx * 1.1;
  const sL = F.sL, sR = F.sR;
  const cl = my - sL * 13, cr = my - sR * 13;
  const hgt = F.mo * 42;
  ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.lineJoin = "round";
  if (hgt < 3) {
    ctx.beginPath(); ctx.moveTo(mx - hw, cl); ctx.quadraticCurveTo(mx, my + (sL + sR) * 8 + 4, mx + hw, cr); ctx.stroke();
    if (F.sq > 0.3 && sL + sR > 0.8) { // smile creases
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx - hw - 4, cl - 4, 8, -0.8, 0.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(mx + hw + 4, cr - 4, 8, Math.PI - 0.8, Math.PI + 0.8); ctx.stroke();
    }
  } else {
    const mp = new Path2D();
    mp.moveTo(mx - hw, cl);
    mp.quadraticCurveTo(mx, my - 6 + (sL + sR) * 5 - hgt * 0.05, mx + hw, cr);
    mp.quadraticCurveTo(mx, my + hgt * 1.35 + 4, mx - hw, cl);
    ctx.save(); ctx.fillStyle = "#5b1527"; ctx.fill(mp); ctx.clip(mp);
    if (F.tongue > 0.05) { ctx.fillStyle = "#ee7a8f"; ctx.beginPath(); ctx.ellipse(mx, my + hgt * 1.0 + 6, hw * 0.6, 10 + hgt * 0.3 * F.tongue, 0, 0, TAU); ctx.fill(); }
    if (F.teeth > 0.05) { ctx.fillStyle = "#fffdf5"; ctx.fillRect(mx - hw - 4, Math.min(cl, cr) - 8, hw * 2 + 8, 8 + 12 * clamp(F.teeth, 0, 1) + hgt * 0.1); }
    ctx.restore();
    ctx.stroke(mp);
  }
  if (def.moustache) { ctx.fillStyle = def.hairS; ctx.beginPath(); ctx.ellipse(mx - 13, my - 18, 15, 6, -0.15, 0, TAU); ctx.ellipse(mx + 13, my - 18, 15, 6, 0.15, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); }
  // temple vein (cartoon rage)
  if (F.vein > 0.4) {
    const sc = 1 + 0.15 * Math.sin(t * 14);
    ctx.save(); ctx.translate(fx + 54, -52); ctx.scale(sc, sc); ctx.strokeStyle = "#e0242b"; ctx.lineWidth = 5; ctx.lineCap = "round";
    for (const a of [0.6, 2.2]) { ctx.beginPath(); ctx.arc(0, 0, 11, a, a + 1.9); ctx.stroke(); }
    ctx.restore();
  }
  // tears obey gravity
  if (F.tear > 0.55) {
    eyes.forEach((e, i) => {
      const ph = (t * (F.cry > 0.4 ? 1.3 : 0.45) + i * 0.37) % 1;
      const startY = eyeY + 24;
      const yy = startY + ph * ph * (F.cry > 0.4 ? 78 : 66);
      const a = clamp((F.tear - 0.5) * 3, 0, 1);
      ctx.globalAlpha = a * (ph > 0.9 ? 1 - (ph - 0.9) * 10 : 1);
      drop(ctx, e.ex + e.side * 6, yy, 0.8 + ph * 0.3);
      ctx.globalAlpha = 1;
    });
  }
  // cartoon sweat flies off the head
  if (F.sweat > 0.25) {
    for (let j = 0; j < 2; j++) {
      const ph = (t * 0.9 + j * 0.5) % 1;
      const sd = j === 0 ? 1 : -1;
      ctx.globalAlpha = clamp(F.sweat, 0, 1) * (1 - ph * 0.8);
      drop(ctx, sd * (HR_X + 14 + ph * 34), -50 + ph * ph * 110, 1.0);
      ctx.globalAlpha = 1;
    }
  }
}
function mixBrow(c: string) { return c; }

// ---------- hair / head ----------
function headPathF(): Path2D {
  const hp = new Path2D();
  hp.moveTo(0, -HR_Y); hp.bezierCurveTo(52, -HR_Y, HR_X, -52, HR_X, 0); hp.bezierCurveTo(HR_X, 48, 50, HR_Y, 0, HR_Y);
  hp.bezierCurveTo(-50, HR_Y, -HR_X, 48, -HR_X, 0); hp.bezierCurveTo(-HR_X, -52, -52, -HR_Y, 0, -HR_Y); hp.closePath();
  return hp;
}
const HEADP = headPathF;

function drawHead(ctx: CanvasRenderingContext2D, def: CharDef, p: Pose, rig: Rig, o: DrawOpts, lag: { x: number; y: number }) {
  const light = o.light;
  const back = o.view === "back";
  const turn = clamp(p.headTurn, -1, 1);
  const hp = HEADP();
  const hairBase = def.hair, hairS = def.hairS;
  const lx = lag.x, ly = lag.y;
  // back hair mass (bun / ponytail) first
  if (def.hairStyle === "bun") {
    const bx = -58 + lx * 0.8, by = -104 + ly * 0.5;
    const bun = new Path2D(); bun.arc(bx, by, 38, 0, TAU);
    celShape(ctx, bun, hairBase, hairS, light, 12, 5);
    if (def.flower) {
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; dot(ctx, bx + Math.cos(a) * 13, by + Math.sin(a) * 13, 9, "#fffdf2"); ctx.beginPath(); ctx.arc(bx + Math.cos(a) * 13, by + Math.sin(a) * 13, 9, 0, TAU); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); }
      dot(ctx, bx, by, 6, "#ffc928");
    }
  }
  // ears
  for (const s of [-1, 1]) {
    const e = new Path2D(); e.ellipse(s * (HR_X - 4) - turn * 10, 16, 14, 20, 0, 0, TAU);
    celShape(ctx, e, def.skin, def.skinS, light, 6, 4);
  }
  // neck
  const neck = new Path2D(); neck.rect(-18, 60, 36, 60);
  celShape(ctx, neck, def.skin, def.skinS, light, 8, 4);
  celShape(ctx, hp, def.skin, def.skinS, light, 20, 5.5);
  if (!back) {
    const F = finalFace(def, p, o);
    drawFace(ctx, def, p, F, o, hp);
    if (def.beard) {
      const b = new Path2D(); b.moveTo(-70, 20); b.bezierCurveTo(-76, 80, -40, 100, 0, 100); b.bezierCurveTo(40, 100, 76, 80, 70, 20);
      b.bezierCurveTo(50, 60, 30, 66, 0, 62); b.bezierCurveTo(-30, 66, -50, 60, -70, 20);
      celShape(ctx, b, hairBase, hairS, light, 10, 4);
    }
  }
  // front hair
  const hairCap = new Path2D();
  const fr = turn * 10;
  switch (def.hairStyle) {
    case "quiff": {
      hairCap.moveTo(-90, 10); hairCap.bezierCurveTo(-100, -70, -55, -116, 2, -114); hairCap.bezierCurveTo(56, -114, 100, -76, 90, 6);
      hairCap.bezierCurveTo(84, -10, 76, -30, 70, -40); hairCap.bezierCurveTo(40, -30 + fr * 0, 10, -62, -14, -52);
      hairCap.bezierCurveTo(-40, -60, -62, -36, -70, -22); hairCap.bezierCurveTo(-74, -6, -84, 0, -90, 10);
      const q = new Path2D(); q.moveTo(-10, -106); q.bezierCurveTo(10 + lx, -150 + ly, 56 + lx * 1.6, -160 + ly, 84 + lx * 2, -138 + ly * 1.5);
      q.bezierCurveTo(62 + lx, -126, 52, -112, 40, -102); q.closePath();
      celShape(ctx, q, hairBase, hairS, light, 10, 5);
      break;
    }
    case "messy": {
      for (let i = 0; i < 5; i++) {
        const bx = -62 + i * 31, by = -96 + Math.abs(i - 2) * 6;
        const sp = new Path2D(); sp.moveTo(bx - 20, by + 10); sp.lineTo(bx + lx * (0.8 + i * 0.1) + (i - 2) * 6, by - 44 + ly * 0.8 - (i % 2) * 10); sp.lineTo(bx + 20, by + 10); sp.closePath();
        celShape(ctx, sp, hairBase, hairS, light, 8, 4.5);
      }
      hairCap.moveTo(-90, 12); hairCap.bezierCurveTo(-100, -72, -55, -112, 0, -112); hairCap.bezierCurveTo(56, -112, 100, -72, 90, 12);
      hairCap.lineTo(78, -22); hairCap.lineTo(54, -50); hairCap.lineTo(30, -30); hairCap.lineTo(6, -56); hairCap.lineTo(-20, -34); hairCap.lineTo(-46, -52); hairCap.lineTo(-74, -22); hairCap.closePath();
      break;
    }
    case "bun": case "short": case "cap": {
      const lowEdge = def.hairStyle === "short" || def.hairStyle === "cap" ? -46 : -58;
      hairCap.moveTo(-90, 16); hairCap.bezierCurveTo(-100, -70, -55, -112, 0, -112); hairCap.bezierCurveTo(55, -112, 100, -70, 90, 16);
      hairCap.bezierCurveTo(84, -20, 60, lowEdge + 6, 0, lowEdge); hairCap.bezierCurveTo(-60, lowEdge + 6, -84, -20, -90, 16);
      break;
    }
    case "bald": {
      for (const s of [-1, 1]) { const tf = new Path2D(); tf.ellipse(s * 82, -6, 14, 28, 0, 0, TAU); celShape(ctx, tf, hairBase, hairS, light, 6, 4); }
      break;
    }
    case "turban": break;
  }
  if (def.hairStyle !== "bald" && def.hairStyle !== "turban") {
    if (back) { celShape(ctx, hp, hairBase, hairS, light, 22, 5.5); } else celShape(ctx, hairCap, hairBase, hairS, light, 14, 5);
  }
  if (def.hairStyle === "cap") { // white tupi skullcap
    const c = new Path2D(); c.moveTo(-80, -40); c.bezierCurveTo(-78, -126, 78, -126, 80, -40); c.bezierCurveTo(40, -52, -40, -52, -80, -40); c.closePath();
    celShape(ctx, c, "#f6f3ea", "#cfc8b4", light, 12, 5);
    ctx.strokeStyle = "#9bb7a5"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-60, -60); ctx.lineTo(60, -60); ctx.stroke();
  }
  if (def.hairStyle === "turban") {
    const c = new Path2D(); c.moveTo(-88, -20); c.bezierCurveTo(-96, -130, 96, -130, 88, -20); c.bezierCurveTo(50, -40, -50, -40, -88, -20); c.closePath();
    celShape(ctx, c, def.top2, mixShade(def.top2), light, 14, 5);
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-84 + i * 8, -44 - i * 18); ctx.quadraticCurveTo(0, -20 - i * 22, 84 - i * 8, -44 - i * 18); ctx.stroke(); }
    const tail = new Path2D(); tail.moveTo(70, -40); tail.quadraticCurveTo(110 + lx, -10, 100 + lx * 2, 40 + ly); tail.lineTo(80 + lx, 40 + ly); tail.quadraticCurveTo(84, -10, 56, -34); tail.closePath();
    celShape(ctx, tail, def.top2, mixShade(def.top2), light, 8, 4);
  }
  // accessories
  if (p.mods.bandage && !back) {
    const b = new Path2D(); b.moveTo(-88, -26); b.bezierCurveTo(-60, -66, 60, -66, 88, -26); b.lineTo(86, -2); b.bezierCurveTo(60, -40, -60, -40, -86, -2); b.closePath();
    celShape(ctx, b, "#fbfaf4", "#d9d5c6", light, 8, 4.5);
    ctx.strokeStyle = "rgba(28,18,38,0.35)"; ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 24 + 6, -50 + Math.abs(i) * 4); ctx.lineTo(i * 24 - 8, -22 + Math.abs(i) * 5); ctx.stroke(); }
    const pl = new Path2D(); pl.roundRect(18, -78, 52, 30, 6);
    celShape(ctx, pl, "#f1c59a", "#d9a574", light, 6, 4);
    ctx.strokeStyle = "#e0242b"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(44, -72); ctx.lineTo(44, -54); ctx.moveTo(35, -63); ctx.lineTo(53, -63); ctx.stroke();
    const tl = new Path2D(); tl.moveTo(-86, -10); tl.quadraticCurveTo(-110 + lx, 10, -104 + lx * 1.5, 40 + ly); tl.lineTo(-88 + lx, 36 + ly); tl.quadraticCurveTo(-90, 10, -80, -4); tl.closePath();
    celShape(ctx, tl, "#fbfaf4", "#d9d5c6", light, 6, 4);
  }
  if (p.mods.bruise && !back) {
    ctx.fillStyle = "rgba(110,60,160,0.55)"; ctx.beginPath(); ctx.ellipse(turn * 34 + 34, 22, 20, 15, 0, 0, TAU); ctx.fill();
  }
  if (p.mods.shades !== undefined && !back) drawShades(ctx, p.mods.shades, turn, light);
}
function mixShade(c: string) {
  return c.startsWith("#") ? shadeHex(c, 0.78) : c;
}
export function shadeHex(c: string, k: number) {
  const n = parseInt(c.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}
function drawShades(ctx: CanvasRenderingContext2D, k: number, turn: number, light: Light) {
  // k: 1 on eyes, 0.5 low on nose tip, 0 pushed up on the hair
  const y = lerp(-72, 6, smooth(k)) + (k < 0.5 ? 0 : 0) + (k > 0.55 ? 0 : (0.5 - k) * 0);
  const yy = k <= 0.5 ? lerp(-72, 52, k / 0.5) : lerp(52, 6, (k - 0.5) / 0.5);
  void y;
  const fx = turn * 34;
  const tilt = k <= 0.5 ? (0.5 - k) * 0.25 : 0;
  ctx.save(); ctx.translate(fx, yy); ctx.rotate(-tilt);
  for (const s of [-1, 1]) {
    const lp = new Path2D(); lp.roundRect(s * 34 - 28, -22, 56, 44, 14);
    celShape(ctx, lp, "#17141f", "#0c0a12", light, 8, 5);
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(s * 34 - 14, -10); ctx.lineTo(s * 34 - 4, -16); ctx.stroke();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-8, -6); ctx.quadraticCurveTo(0, -14, 8, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-62, -10); ctx.lineTo(-88, -14); ctx.moveTo(62, -10); ctx.lineTo(88, -14); ctx.stroke();
  ctx.restore();
}

// ---------- outfit ----------
function torsoPath(def: CharDef, ext: number, sw: number) {
  const b = def.build;
  const tp = new Path2D();
  if (ext > 0) {
    tp.moveTo(-66 * b + sw, ext); tp.bezierCurveTo(-56 * b, 0, -64 * b, -100, -58 * b, -TORSO + 16);
  } else {
    tp.moveTo(-50 * b, 4); tp.bezierCurveTo(-60 * b, -40, -66 * b, -100, -58 * b, -TORSO + 16);
  }
  tp.bezierCurveTo(-52 * b, -TORSO - 2, -26, -TORSO - 8, 0, -TORSO - 8);
  tp.bezierCurveTo(26, -TORSO - 8, 52 * b, -TORSO - 2, 58 * b, -TORSO + 16);
  if (ext > 0) {
    tp.bezierCurveTo(64 * b, -100, 56 * b, 0, 66 * b + sw, ext);
    tp.quadraticCurveTo(sw * 1.2, ext + 12, -66 * b + sw, ext);
  } else {
    tp.bezierCurveTo(66 * b, -100, 60 * b, -40, 50 * b, 4);
  }
  tp.closePath();
  return tp;
}

function drawTorso(ctx: CanvasRenderingContext2D, def: CharDef, p: Pose, rig: Rig, o: DrawOpts, lag: { x: number; y: number }, hemSw: number) {
  const light = o.light;
  const b = def.build;
  ctx.save();
  ctx.translate(rig.hip.x, rig.hip.y); ctx.rotate(p.lean);
  const sc = 1 + 0.012 * p.breath;
  ctx.scale(1 + 0.012 * p.breath, 1);
  void sc;
  const ext = def.outfit === "panjabi" ? 96 : def.outfit === "hoodie" ? 26 : def.outfit === "shirt" ? 36 : def.outfit === "tee" ? 20 : 0;
  // scarf tail behind
  if (def.scarf) {
    const t2 = new Path2D(); t2.moveTo(-6, -TORSO + 4); t2.quadraticCurveTo(-40 + lag.x * 1.6, -TORSO + 30, -64 + lag.x * 2.4, -TORSO + 64 + lag.y * 1.5 + Math.sin(o.t * 5) * 4);
    t2.lineTo(-44 + lag.x * 2.4, -TORSO + 72 + lag.y * 1.5); t2.quadraticCurveTo(-24 + lag.x, -TORSO + 34, 14, -TORSO + 14); t2.closePath();
    celShape(ctx, t2, def.scarf, shadeHex(def.scarf, 0.78), light, 8, 4);
  }
  const tp = torsoPath(def, ext, hemSw);
  celShape(ctx, tp, def.top, def.topS, light, 20, 5.5);
  ctx.save(); ctx.clip(tp);
  if (def.outfit === "hoodie") {
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    const pk = new Path2D(); pk.moveTo(-40, -50); pk.lineTo(40, -50); pk.lineTo(48, -6); pk.lineTo(-48, -6); pk.closePath();
    ctx.fillStyle = def.topS; ctx.globalAlpha = 0.55; ctx.fill(pk); ctx.globalAlpha = 1; ctx.stroke(pk);
    ctx.fillStyle = def.top2; ctx.fillRect(-60 * b, ext - 10, 120 * b, 14); // hem band
    ctx.beginPath(); ctx.moveTo(-10, -TORSO + 6); ctx.lineTo(-12, -TORSO + 56); ctx.moveTo(12, -TORSO + 6); ctx.lineTo(14, -TORSO + 52); ctx.lineWidth = 4; ctx.strokeStyle = "#f4f1e6"; ctx.stroke();
  } else if (def.outfit === "panjabi") {
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -TORSO + 6); ctx.lineTo(0, -TORSO + 74); ctx.stroke();
    ctx.fillStyle = def.top2; for (let i = 0; i < 3; i++) dot(ctx, 8, -TORSO + 26 + i * 18, 4, def.top2);
    ctx.fillStyle = def.top2; ctx.fillRect(-70, ext - 8, 150, 10);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-60 * b + hemSw, 14); ctx.lineTo(-60 * b + hemSw, ext - 10); ctx.stroke();
  } else if (def.outfit === "saree") {
    ctx.fillStyle = def.top2; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    const pal = new Path2D(); pal.moveTo(-60 * b, -TORSO + 18); pal.lineTo(-28 * b, -TORSO + 2); pal.lineTo(70 * b, -14); pal.lineTo(70 * b, 24); pal.lineTo(30 * b, 24); pal.closePath();
    ctx.fill(pal); ctx.stroke(pal);
    ctx.fillStyle = "#ffd75a"; for (let i = 0; i < 5; i++) dot(ctx, -34 * b + i * 22 * b, -TORSO + 22 + i * 28, 4.5, "#ffd75a");
  } else if (def.outfit === "shirt" || def.outfit === "tee") {
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-18, -TORSO + 2); ctx.lineTo(0, -TORSO + 22); ctx.lineTo(18, -TORSO + 2); ctx.stroke();
    if (def.outfit === "shirt") { ctx.beginPath(); ctx.moveTo(0, -TORSO + 22); ctx.lineTo(0, ext - 4); ctx.stroke(); }
  }
  ctx.restore();
  // hood ring for hoodie
  if (def.outfit === "hoodie") {
    const hr = new Path2D(); hr.ellipse(0, -TORSO + 2, 42, 20, 0, 0, TAU);
    celShape(ctx, hr, def.topS, shadeHex(def.top, 0.6), light, 8, 4.5);
  }
  // saree pallu tail swinging from the shoulder
  if (def.outfit === "saree") {
    const pt = new Path2D(); const sx = -40 * b, sy = -TORSO + 12;
    pt.moveTo(sx, sy); pt.bezierCurveTo(sx - 30 + lag.x, sy + 40, sx - 40 + lag.x * 1.6, sy + 120, sx - 28 + lag.x * 2, sy + 190 + lag.y);
    pt.lineTo(sx + 16 + lag.x * 2, sy + 190 + lag.y); pt.bezierCurveTo(sx + 20 + lag.x * 1.4, sy + 110, sx + 20, sy + 40, sx + 22, sy); pt.closePath();
    celShape(ctx, pt, def.top2, mixShade(def.top2), light, 12, 4.5);
    ctx.strokeStyle = "#ffd75a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx - 24 + lag.x * 2, sy + 176 + lag.y); ctx.lineTo(sx + 14 + lag.x * 2, sy + 176 + lag.y); ctx.stroke();
  }
  if (def.scarf) { // wrapped neck ring on top
    const r = new Path2D(); r.ellipse(0, -TORSO + 2, 34, 15, 0, 0, TAU);
    celShape(ctx, r, def.scarf, shadeHex(def.scarf, 0.78), light, 8, 4.5);
  }
  ctx.restore();
}

function drawShoe(ctx: CanvasRenderingContext2D, def: CharDef, a: V & { ang: number }, light: Light) {
  ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.ang);
  const s = new Path2D();
  s.moveTo(-17, -14); s.lineTo(13, -14); s.bezierCurveTo(22, -6, 46, -2, 52, 8); s.lineTo(52, ANK); s.lineTo(-20, ANK); s.closePath();
  celShape(ctx, s, def.shoe, shadeHex(def.shoe.startsWith("#") ? def.shoe : "#444444", 0.7), light, 8, 5);
  ctx.fillStyle = "#f4f1e6"; ctx.fillRect(-19, ANK - 6, 70, 6); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-19, ANK - 6, 70, 6);
  ctx.restore();
}

function drawHand(ctx: CanvasRenderingContext2D, def: CharDef, h: V & { ang: number }, light: Light) {
  const th = new Path2D(); th.arc(h.x + Math.sin(h.ang + 1.3) * 15, h.y + Math.cos(h.ang + 1.3) * 15, 8.5, 0, TAU);
  celShape(ctx, th, def.skin, def.skinS, light, 4, 3.5);
  const hp = new Path2D(); hp.arc(h.x, h.y, HAND, 0, TAU);
  celShape(ctx, hp, def.skin, def.skinS, light, 8, 4.5);
}

// ---------- props ----------
export function drawProp(ctx: CanvasRenderingContext2D, kind: string, h: V & { ang: number }, o: DrawOpts, p: Pose, light: Light, lag: { x: number; y: number }) {
  const t = o.t;
  ctx.save(); ctx.translate(h.x, h.y);
  switch (kind) {
    case "cup": case "ghostcup": {
      if (kind === "ghostcup") { ctx.globalAlpha = 0.45; ctx.setLineDash([8, 6]); }
      const c = new Path2D(); c.moveTo(-20, -36); c.lineTo(20, -36); c.lineTo(15, 18); c.lineTo(-15, 18); c.closePath();
      celShape(ctx, c, "#e9f4f7", "#bcd6dc", light, 10, 4);
      ctx.save(); ctx.clip(c); ctx.fillStyle = "#c0742c"; ctx.fillRect(-24, -22, 48, 50); ctx.fillStyle = "#e8a85a"; ctx.fillRect(-24, -22, 48, 5); ctx.restore();
      ctx.setLineDash([]);
      if (kind === "cup") for (let i = 0; i < 3; i++) { // steam rises and drifts downwind
        const ph = (t * 0.6 + i * 0.33) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - ph)})`; ctx.lineWidth = 5; ctx.lineCap = "round";
        ctx.beginPath(); const bx = -10 + i * 10;
        ctx.moveTo(bx, -42 - ph * 30); ctx.bezierCurveTo(bx + 10 + (o.wind ?? 0) * ph * 10, -52 - ph * 40, bx - 10, -60 - ph * 40, bx + 4 + (o.wind ?? 0) * ph * 20, -72 - ph * 50); ctx.stroke();
      }
      ctx.globalAlpha = 1; break;
    }
    case "flowers": {
      const sw = Math.sin(t * 4) * 0.04 + lag.x * 0.004;
      ctx.rotate(2.5 + sw);
      const paper = new Path2D(); paper.moveTo(-10, 0); paper.lineTo(-30, -78); paper.lineTo(30, -78); paper.lineTo(10, 0); paper.closePath();
      ctx.save(); ctx.translate(0, 0);
      ctx.strokeStyle = "#2f8f46"; ctx.lineWidth = 5;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 2, -30); ctx.lineTo(i * 15, -84); ctx.stroke(); }
      celShape(ctx, paper, "#f5f0dd", "#d8cfae", light, 10, 4);
      const cols = ["#ff5a3c", "#ffc928", "#ff4f8b", "#ffc928", "#ff5a3c"];
      for (let i = -2; i <= 2; i++) { const fx = i * 16, fy = -92 - (2 - Math.abs(i)) * 8; for (let k = 0; k < 6; k++) dot(ctx, fx + Math.cos(k) * 11, fy + Math.sin(k) * 11, 9, cols[i + 2]); dot(ctx, fx, fy, 7, "#fff1a6"); ctx.beginPath(); ctx.arc(fx, fy, 19, 0, TAU); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); }
      ctx.restore(); break;
    }
    case "fishbag": {
      const swing = clamp(-(o.vx ?? 0) * p.face * 0.0007, -0.6, 0.6) + Math.sin(t * 3.1) * 0.09 + lag.x * 0.003;
      ctx.rotate(swing);
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-8, 8); ctx.quadraticCurveTo(0, 30, 8, 8); ctx.stroke();
      const bag = new Path2D(); bag.moveTo(-26, 30); bag.lineTo(26, 30); bag.bezierCurveTo(46, 80, 40, 120, 0, 126); bag.bezierCurveTo(-40, 120, -46, 80, -26, 30);
      ctx.fillStyle = "rgba(235,248,255,0.7)"; ctx.fill(bag);
      ctx.save(); ctx.translate(0, 82); ctx.rotate(-0.25);
      const fish = new Path2D(); fish.moveTo(-34, 0); fish.bezierCurveTo(-18, -20, 20, -20, 34, 0); fish.bezierCurveTo(20, 20, -18, 20, -34, 0);
      celShape(ctx, fish, "#cfdbe8", "#97a9c0", light, 7, 3.5);
      const tail = new Path2D(); tail.moveTo(32, 0); tail.lineTo(50, -14); tail.lineTo(50, 14); tail.closePath(); celShape(ctx, tail, "#97a9c0", "#7f92aa", light, 4, 3);
      dot(ctx, -22, -3, 3.5, INK); ctx.restore();
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(bag);
      break;
    }
    case "phone": {
      ctx.rotate(-0.3 + h.ang * 0.2);
      const ph = new Path2D(); ph.roundRect(-18, -50, 36, 66, 7);
      celShape(ctx, ph, "#1b1b24", "#0f0f15", light, 6, 4);
      const flick = 0.85 + 0.15 * Math.sin(t * 9);
      ctx.fillStyle = `rgba(140,225,255,${flick})`; ctx.fillRect(-13, -44, 26, 52);
      ctx.fillStyle = "#2c6df0"; ctx.fillRect(-13, -44, 26, 9);
      ctx.fillStyle = "#fff"; for (let i = 0; i < 3; i++) ctx.fillRect(-10, -30 + i * 11, 20 - (i % 2) * 6, 5);
      break;
    }
    case "brick": {
      ctx.rotate(0.2);
      const br = new Path2D(); br.roundRect(-30, -18, 60, 34, 4);
      celShape(ctx, br, "#b4482c", "#8c3320", light, 9, 4.5);
      ctx.fillStyle = "#8c3320"; for (let i = 0; i < 4; i++) dot(ctx, -18 + i * 12, -4 + (i % 2) * 8, 2.5, "#7a2c1a");
      break;
    }
    case "bamboo": {
      ctx.rotate(-0.25 + lag.x * 0.003);
      ctx.lineCap = "round";
      ctx.strokeStyle = INK; ctx.lineWidth = 20; ctx.beginPath(); ctx.moveTo(0, 90); ctx.lineTo(0, -190); ctx.stroke();
      ctx.strokeStyle = "#c2a64e"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(0, 90); ctx.lineTo(0, -190); ctx.stroke();
      ctx.strokeStyle = "#8f7a33"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(4, 90); ctx.lineTo(4, -190); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; for (const y of [-130, -60, 20]) { ctx.beginPath(); ctx.moveTo(-8, y); ctx.lineTo(8, y); ctx.stroke(); }
      break;
    }
    case "pill": {
      ctx.rotate(0.6);
      const a = new Path2D(); a.roundRect(-20, -9, 20, 18, 9); const b = new Path2D(); b.roundRect(0, -9, 20, 18, 9);
      celShape(ctx, a, "#ff4f5e", "#c93546", light, 5, 3.5); celShape(ctx, b, "#fffdf0", "#d6d0b8", light, 5, 3.5);
      break;
    }
    default: break;
  }
  ctx.restore();
}

// ---------- full character ----------
export function drawCharacter(ctx: CanvasRenderingContext2D, def: CharDef, p: Pose, o: DrawOpts) {
  const rig = computeRig(p);
  const light = o.light;
  const vxl = (o.vx ?? 0) * p.face, vyl = o.vy ?? 0;
  const wind = (o.wind ?? 0) * p.face;
  const lag = { x: clamp(-vxl * 0.022 + wind * 5, -40, 40), y: clamp(-vyl * 0.016, -22, 22) };
  const hemSw = clamp(-vxl * 0.018 + wind * 3, -24, 24) + Math.sin(o.t * 2.3 + def.seed) * 2.5;
  ctx.save();
  ctx.globalAlpha *= p.alpha;
  ctx.translate(p.x, p.y);
  ctx.scale((p.face * p.scale) / Math.sqrt(p.squash), p.scale * p.squash);
  if (p.roll) { const pv = p.rollPivot === 1 ? rig.hip : { x: 0, y: 0 }; ctx.translate(pv.x, pv.y); ctx.rotate(p.roll); ctx.translate(-pv.x, -pv.y); }
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const sleeveC = def.top, sleeveS = def.topS;
  const longSl = def.sleeves === "long";
  const armDraw = (i: number) => {
    const s = rig.sh[i], e = rig.elbows[i], h = rig.hands[i];
    const far = i === 1;
    const sk = far ? shadeHex(def.skin, 0.92) : def.skin;
    limb(ctx, s.x, s.y, e.x, e.y, 34, far ? shadeHex(sleeveC, 0.92) : sleeveC, sleeveS, light, 5);
    const castOn = p.mods.cast === i + 1;
    if (castOn) {
      limb(ctx, e.x, e.y, h.x, h.y, 44, "#fbfaf4", "#d4d0c0", light, 5);
      ctx.strokeStyle = "rgba(28,18,38,0.4)"; ctx.lineWidth = 3;
      for (let k = 0.2; k < 0.9; k += 0.2) { const cx = lerp(e.x, h.x, k), cy = lerp(e.y, h.y, k); ctx.beginPath(); ctx.moveTo(cx - 14, cy - 3); ctx.lineTo(cx + 14, cy + 3); ctx.stroke(); }
    } else limb(ctx, e.x, e.y, h.x, h.y, 28, longSl ? sleeveC : sk, longSl ? sleeveS : def.skinS, light, 5);
    dot(ctx, e.x, e.y, 14.5, longSl || castOn ? (castOn ? "#fbfaf4" : sleeveC) : sk);
    if (longSl && !castOn) { ctx.beginPath(); ctx.arc(h.x, h.y, 22, 0, TAU); ctx.fillStyle = def.top2; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); }
    const held = p.held[i];
    if (held && held !== "bamboo") drawProp(ctx, held, h, o, p, light, lag);
    drawHand(ctx, def, h, light);
    if (held === "bamboo") drawProp(ctx, held, h, o, p, light, lag);
  };
  const order = [1, 0];
  // far arm (if behind body)
  for (const i of order) if (!p.armFront[i]) armDraw(i);
  // legs (far first)
  for (const i of [1, 0]) {
    const a = rig.ankles[i], k = rig.knees[i];
    const far = i === 1;
    const pc = far ? shadeHex(def.pants, 0.9) : def.pants;
    limb(ctx, rig.hip.x + (far ? -8 : 8), rig.hip.y, k.x, k.y, 42, pc, def.pantsS, light, 5);
    limb(ctx, k.x, k.y, a.x, a.y, 34, pc, def.pantsS, light, 5);
    dot(ctx, k.x, k.y, 20, pc);
    drawShoe(ctx, def, a, light);
  }
  // saree skirt over the legs
  if (def.outfit === "saree") {
    const b = def.build;
    const xs = rig.ankles.map((a) => a.x);
    const hl = Math.min(...xs) - 40 + hemSw * 0.5, hr = Math.max(...xs) + 46 + hemSw;
    const hemY = -ANK - 6 - Math.min(rig.ankles[0].y + ANK + 0, 0) * 0;
    const sk = new Path2D();
    sk.moveTo(rig.hip.x - 56 * b, rig.hip.y - 6);
    sk.bezierCurveTo(rig.hip.x - 66 * b, rig.hip.y + 60, hl + 8, hemY - 90, hl, hemY);
    for (let i = 1; i <= 6; i++) { const x = lerp(hl, hr, i / 6); sk.quadraticCurveTo(lerp(hl, hr, (i - 0.5) / 6), hemY + (i % 2 ? 12 : -2) + Math.sin(o.t * 4 + i) * 2, x, hemY); }
    sk.bezierCurveTo(hr - 8, hemY - 90, rig.hip.x + 66 * b, rig.hip.y + 60, rig.hip.x + 56 * b, rig.hip.y - 6); sk.closePath();
    celShape(ctx, sk, def.top2, mixShade(def.top2), light, 26, 5.5);
    ctx.save(); ctx.clip(sk); ctx.strokeStyle = "rgba(28,18,38,0.25)"; ctx.lineWidth = 4;
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(lerp(rig.hip.x - 40 * b, rig.hip.x + 40 * b, i / 5), rig.hip.y); ctx.lineTo(lerp(hl, hr, i / 5), hemY); ctx.stroke(); }
    ctx.fillStyle = "#ffd75a"; ctx.fillRect(hl - 10, hemY - 22, hr - hl + 20, 8); ctx.restore();
  }
  // far arm behind + torso
  drawTorso(ctx, def, p, rig, o, lag, hemSw);
  // head
  ctx.save();
  ctx.translate(rig.head.x, rig.head.y); ctx.rotate(rig.head.ang);
  drawHead(ctx, def, p, rig, o, lag);
  ctx.restore();
  for (const i of order) if (p.armFront[i]) armDraw(i);
  ctx.restore();
}

/** world-space animated cast shadow (flattened projection of the pose) + contact shadows */
export function drawShadows(ctx: CanvasRenderingContext2D, p: Pose, color: string, sx = 0.28, sy = 0.1) {
  const rig = computeRig(p);
  const sc = p.scale;
  const pv = p.rollPivot === 1 ? rig.hip : { x: 0, y: 0 };
  const W = (v0: V) => {
    let v = v0;
    if (p.roll) { const dx = v0.x - pv.x, dy = v0.y - pv.y, cs = Math.cos(p.roll), sn = Math.sin(p.roll); v = { x: pv.x + dx * cs - dy * sn, y: pv.y + dx * sn + dy * cs }; }
    const h = Math.max(0, -v.y * sc); // height above ground (local y negative up)
    const wx = p.x + v.x * p.face * sc;
    return { x: wx + h * sx, y: p.y + h * sy * 1 };
  };
  ctx.save();
  ctx.globalAlpha *= p.alpha;
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const seg = (a: V, b: V, w: number) => {
    const A = W(a), B = W(b);
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineWidth = w * sc * 0.55; ctx.stroke();
  };
  const sh = { x: (rig.sh[0].x + rig.sh[1].x) / 2, y: (rig.sh[0].y + rig.sh[1].y) / 2 };
  seg(rig.hip, sh, 70); seg(rig.sh[0], rig.elbows[0], 26); seg(rig.elbows[0], rig.hands[0], 22);
  seg(rig.sh[1], rig.elbows[1], 26); seg(rig.elbows[1], rig.hands[1], 22);
  for (let i = 0; i < 2; i++) { seg(rig.hip, rig.knees[i], 34); seg(rig.knees[i], rig.ankles[i], 28); seg(rig.ankles[i], { x: rig.ankles[i].x + 40, y: rig.ankles[i].y + ANK }, 22); }
  const hd = W(rig.head); ctx.beginPath(); ctx.ellipse(hd.x, hd.y, 60 * sc * 0.6, 54 * sc * 0.5, 0, 0, TAU); ctx.fill();
  ctx.restore();
}
export function drawContact(ctx: CanvasRenderingContext2D, p: Pose, color = "rgba(20,10,30,0.5)") {
  ctx.save(); ctx.globalAlpha *= p.alpha;
  p.feet.forEach((f) => {
    const lift = f.lift + p.air;
    const k = clamp(1 - lift / 90, 0, 1);
    ctx.fillStyle = color; ctx.globalAlpha *= 0.35 + 0.65 * k;
    ctx.beginPath(); ctx.ellipse(p.x + (f.x + 16) * p.face * p.scale, p.y + 3, (46 - lift * 0.15) * p.scale * 0.9, 11 * p.scale, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = p.alpha;
  });
  ctx.restore();
}
