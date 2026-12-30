import { clamp, lerp, sstep, rnd } from "./math";
import { OUT, DEF_LIGHT, type Ctx, type Light } from "./person";

/* ───────── goat face states ───────── */
export const GFK = ["eye", "lid", "slant", "lx", "ly", "smirk", "smile", "mo", "chew", "ear", "brow", "sun"] as const;
export type GoatFace = Record<(typeof GFK)[number], number>;
export const GNEUTRAL: GoatFace = { eye: 1, lid: 0.5, slant: 0, lx: 0, ly: 0, smirk: 0, smile: 0, mo: 0, chew: 0, ear: 0, brow: 0, sun: 0 };
export const GEXPR: Record<string, Partial<GoatFace>> = {
  deadpan: { lid: 0.55 },
  contempt: { lid: 0.62, slant: -0.25, smirk: 0.5, brow: 0.3 },
  bored: { lid: 0.72, ly: 0.2 },
  chew: { lid: 0.5, chew: 1 },
  shock: { eye: 1.3, lid: 0, slant: 0.1, mo: 0.35, brow: 0.9, ear: 0.6 },
  smug: { lid: 0.45, smirk: 1, smile: 0.45, brow: 0.2 },
  grin: { lid: 0.3, smile: 1, smirk: 0.5, brow: 0.35 },
  bleat: { lid: 0.35, mo: 1, brow: 0.4 },
  sad: { lid: 0.3, slant: 0.8, smile: -0.4 },
  side: { lid: 0.5, lx: 0.9 },
  alert: { lid: 0.1, brow: 0.6, ear: 0.4 },
};
export function goatFace(name: string): GoatFace {
  return { ...GNEUTRAL, ...(GEXPR[name] ?? {}) };
}
export type GoatKey = [number, string | Partial<GoatFace>, number?];
export function goatTrack(t: number, ks: GoatKey[]): GoatFace {
  const mk = (k: GoatKey): GoatFace => (typeof k[1] === "string" ? goatFace(k[1]) : { ...GNEUTRAL, ...k[1] });
  let idx = -1;
  for (let i = 0; i < ks.length; i++) if (t >= ks[i][0]) idx = i;
  if (idx < 0) return mk(ks[0]);
  const cur = mk(ks[idx]);
  if (idx === 0) return cur;
  const prev = mk(ks[idx - 1]);
  const k = sstep((t - ks[idx][0]) / (ks[idx][2] ?? 0.4));
  const r = {} as GoatFace;
  for (const key of GFK) r[key] = lerp(prev[key], cur[key], k);
  return r;
}
/** slow, deliberate goat blink */
export function goatBlink(t: number, seed = 0): number {
  const period = 3.6;
  const n = Math.floor(t / period);
  const b = n * period + rnd(n * 2.7 + seed) * 2.2 + 0.4;
  const d = t - b;
  if (d < 0 || d > 0.42) return 0;
  const x = d / 0.42;
  return clamp(x < 0.35 ? x / 0.35 : 1 - (x - 0.35) / 0.65, 0, 1);
}

export interface GoatOpts {
  x: number; ground: number; facing: 1 | -1; t: number; scale?: number;
  face: GoatFace; yaw?: number; dip?: number; tilt?: number;
  swing?: number; tag?: "price" | "cuff" | "none"; light?: Light; alpha?: number; shadow?: boolean;
  hoof?: number[]; wind?: number; sparkle?: number; view?: "hero" | "side" | "rear"; seed?: number;
  tailFlick?: number;
}
export const FUR = "#f6ecd4", FUR_SH = "#d9c8a0", PATCH = "#9a6236", PATCH_SH = "#74461f", HORN = "#e9d9a9", HORN_SH = "#bfa86d";

function ik(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, bend: number) {
  let dx = tx - ax, dy = ty - ay;
  let d = Math.hypot(dx, dy) || 0.001;
  const m = l1 + l2 - 0.6;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return { jx: ax + (dx * a) / d + bend * (-dy / d) * h, jy: ay + (dy * a) / d + bend * (dx / d) * h, ex: ax + dx, ey: ay + dy };
}
function seg(c: Ctx, ax: number, ay: number, bx: number, by: number, w: number, fill: string, shade: string, sdx: number) {
  c.lineCap = "round";
  c.strokeStyle = OUT; c.lineWidth = w + 10; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
  c.strokeStyle = fill; c.lineWidth = w; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const nx = -(by - ay) / len, ny = (bx - ax) / len;
  const s = nx * sdx >= 0 ? 1 : -1;
  c.strokeStyle = shade; c.lineWidth = w * 0.44; c.lineCap = "butt";
  c.beginPath(); c.moveTo(ax + nx * s * w * 0.28, ay + ny * s * w * 0.28); c.lineTo(bx + nx * s * w * 0.28, by + ny * s * w * 0.28); c.stroke();
}
function cel(c: Ctx, path: () => void, base: string, shade: string, sdx: number, amt: number, dy = -8) {
  c.save(); path(); c.fillStyle = shade; c.fill(); c.clip();
  c.translate(-sdx * amt, dy); path(); c.fillStyle = base; c.fill(); c.restore();
  path(); c.lineWidth = 6; c.strokeStyle = OUT; c.lineJoin = "round"; c.stroke();
}
function horn(c: Ctx, bx: number, by: number, mx: number, my: number, tx: number, ty: number, w0: number, col: string, sh: string) {
  const N = 14;
  const L: [number, number][] = [], Rr: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = (1 - u) * (1 - u) * bx + 2 * (1 - u) * u * mx + u * u * tx;
    const y = (1 - u) * (1 - u) * by + 2 * (1 - u) * u * my + u * u * ty;
    const dx = 2 * (1 - u) * (mx - bx) + 2 * u * (tx - mx), dy = 2 * (1 - u) * (my - by) + 2 * u * (ty - my);
    const d = Math.hypot(dx, dy) || 1;
    const w = w0 * (1 - u * 0.92) * 0.5;
    L.push([x - (dy / d) * w, y + (dx / d) * w]);
    Rr.push([x + (dy / d) * w, y - (dx / d) * w]);
  }
  c.beginPath(); c.moveTo(L[0][0], L[0][1]);
  for (const p of L) c.lineTo(p[0], p[1]);
  for (let i = Rr.length - 1; i >= 0; i--) c.lineTo(Rr[i][0], Rr[i][1]);
  c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 5; c.strokeStyle = OUT; c.lineJoin = "round"; c.stroke();
  c.strokeStyle = sh; c.lineWidth = 3;
  for (let i = 2; i < N - 2; i += 3) { c.beginPath(); c.moveTo(L[i][0], L[i][1]); c.lineTo(Rr[i][0], Rr[i][1]); c.stroke(); }
}

export function drawGoat(c: Ctx, o: GoatOpts) {
  const sc = o.scale ?? 1;
  const f = o.facing;
  const t = o.t;
  const light = o.light ?? DEF_LIGHT;
  const sdx = light.dir * f;
  const F = o.face;
  const view = o.view ?? "hero";
  const yaw = o.yaw ?? 0.0;
  const breath = Math.sin(t * 1.9 + (o.seed ?? 0));
  const hoof = o.hoof ?? [0, 0, 0, 0];

  if (o.shadow !== false) {
    c.save(); c.fillStyle = "rgba(30,14,50,0.28)";
    c.beginPath(); c.ellipse(o.x + light.dir * light.len * 90 * sc, o.ground + 5, (230 + light.len * 90) * sc, 22 * sc, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(20,8,40,0.42)";
    for (const lx of [-125, -85, 85, 125]) { c.beginPath(); c.ellipse(o.x + f * lx * sc, o.ground + 3, 30 * sc, 8 * sc, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  c.save();
  if (o.alpha !== undefined) c.globalAlpha *= o.alpha;
  c.translate(o.x, o.ground); c.scale(f * sc, sc);

  if (view === "rear") { drawRear(c, F, t, sdx); c.restore(); return; }

  const by = -250 + breath * 2.2;
  // legs: [x, bend, far?]
  const legs: [number, number, boolean, number][] = [[-85, 1, true, 3], [85, -1, true, 1], [-128, 1, false, 2], [125, -1, false, 0]];
  const drawLeg = (lx: number, bend: number, far: boolean, idx: number) => {
    const hy = -190 + breath * 1.2;
    const fy = -hoof[idx] * 40;
    const r = ik(lx, hy, lx + hoof[idx] * 10, fy - 14, 98, 98, bend);
    const col = far ? FUR_SH : FUR;
    seg(c, lx, hy, r.jx, r.jy, 40, col, FUR_SH, sdx);
    seg(c, r.jx, r.jy, r.ex, r.ey, 30, col, FUR_SH, sdx);
    c.fillStyle = "#3a2a22"; c.strokeStyle = OUT; c.lineWidth = 5;
    c.beginPath(); c.moveTo(r.ex - 17, r.ey - 6); c.lineTo(r.ex + 17, r.ey - 6); c.lineTo(r.ex + 21, r.ey + 14); c.lineTo(r.ex - 21, r.ey + 14); c.closePath(); c.fill(); c.stroke();
  };
  for (const l of legs.filter((l) => l[2])) drawLeg(l[0], l[1], l[2], l[3]);

  // tail
  const tail = Math.sin(t * 2.3 + 1) * 0.1 + (o.tailFlick ?? 0) * Math.sin(t * 28) * 0.5;
  c.save(); c.translate(-172, by - 70); c.rotate(-0.5 + tail);
  c.fillStyle = FUR; c.strokeStyle = OUT; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-18, -44, 0, -62); c.quadraticCurveTo(18, -44, 8, 0); c.closePath(); c.fill(); c.stroke(); c.restore();

  // body
  const body = () => {
    c.beginPath();
    c.moveTo(-178, by);
    c.bezierCurveTo(-192, by - 85, -60, by - 106, 40, by - 98);
    c.bezierCurveTo(130, by - 98, 196, by - 72, 204, by - 20);
    c.bezierCurveTo(208, by + 55, 150, by + 92, 60, by + 90 + breath * 2);
    c.bezierCurveTo(-40, by + 98, -158, by + 82, -178, by);
    c.closePath();
  };
  cel(c, body, FUR, FUR_SH, sdx, 44, -10);
  c.save(); body(); c.clip();
  c.fillStyle = PATCH; c.strokeStyle = OUT; c.lineWidth = 4;
  c.beginPath(); c.ellipse(-110, by - 30, 70, 54, 0.3, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = PATCH_SH; c.beginPath(); c.ellipse(-110 + sdx * 20, by - 18, 50, 30, 0.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = PATCH; c.beginPath(); c.ellipse(35, by - 98, 46, 26, -0.1, 0, Math.PI * 2); c.fill();
  c.strokeStyle = FUR_SH; c.lineWidth = 4; c.lineCap = "round";
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-30 + i * 28, by + 80); c.lineTo(-24 + i * 28, by + 58); c.stroke(); }
  c.restore();
  for (const l of legs.filter((l) => !l[2])) drawLeg(l[0], l[1], l[2], l[3]);

  // head position
  const dip = o.dip ?? 0;
  const hx0 = 232 + yaw * 14, hy0 = by - 110 + dip * 42 + breath * 1.5;
  // neck
  const neckA = { x: 140, y: by - 40 };
  seg(c, neckA.x, neckA.y, hx0 - 6, hy0 + 20, 128, FUR, FUR_SH, sdx);
  // collar + bell + tag (behind head, in front of neck)
  const swing = o.swing ?? 0;
  const collarY = hy0 + 92;
  c.save(); c.translate(hx0 - 8, collarY);
  c.rotate(-0.12); c.strokeStyle = OUT; c.lineWidth = 17; c.lineCap = "round";
  c.beginPath(); c.moveTo(-62, 0); c.lineTo(62, 0); c.stroke();
  c.strokeStyle = "#d83a3a"; c.lineWidth = 9; c.beginPath(); c.moveTo(-62, 0); c.lineTo(62, 0); c.stroke();
  c.restore();
  const hang = (ox: number, fn: (len: number) => void, len: number, phase: number) => {
    c.save(); c.translate(hx0 - 8 + ox, collarY + 6); c.rotate(swing * (1 + phase * 0.3) + (o.wind ?? 0) * 0.02 - 0.02);
    fn(len); c.restore();
  };
  // tag (swings from the collar)
  if (o.tag === "price") {
    hang(-30, () => {
      c.scale(f, 1);
      c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 40); c.stroke();
      c.fillStyle = "#ff2d2d"; c.lineWidth = 6;
      c.beginPath(); c.moveTo(-100, 40); c.lineTo(100, 40); c.lineTo(100, 170); c.lineTo(-100, 170); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 52, 6, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = "#fff6c4"; c.font = "800 38px 'Noto Sans Bengali','Hind Siliguri','Nirmala UI',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("১৫,০০,০০০ টাকা", 0, 94);
      c.fillStyle = "#ffe0e0"; c.font = "700 19px 'Noto Sans Bengali','Hind Siliguri','Nirmala UI',sans-serif";
      c.fillText("EMI সুবিধা নেই", 0, 146);
      c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 2; c.beginPath(); c.moveTo(-84, 120); c.lineTo(84, 120); c.stroke();
    }, 170, 1);
  } else if (o.tag === "cuff") {
    hang(-10, () => {
      c.strokeStyle = OUT; c.lineWidth = 5;
      c.fillStyle = "#c9d2dc";
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 34); c.stroke();
      for (const [ox, oy] of [[-34, 90], [34, 90]]) {
        c.beginPath(); c.arc(ox, oy, 30, 0, Math.PI * 2); c.lineWidth = 12; c.strokeStyle = OUT; c.stroke();
        c.lineWidth = 6; c.strokeStyle = "#cfd8e3"; c.stroke();
      }
      c.lineWidth = 6; c.strokeStyle = OUT; c.beginPath(); c.moveTo(-6, 90); c.lineTo(6, 90); c.stroke();
      c.fillStyle = "#c9d2dc"; c.lineWidth = 5; c.strokeStyle = OUT;
      c.beginPath(); c.roundRect(-14, 28, 28, 18, 5); c.fill(); c.stroke();
    }, 120, 0.6);
  }
  // bell (always) on the other side
  hang(34, () => {
    c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 16); c.stroke();
    c.fillStyle = "#ffcf3a"; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-26, 66); c.quadraticCurveTo(-26, 16, 0, 16); c.quadraticCurveTo(26, 16, 26, 66); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#fff0a0"; c.beginPath(); c.ellipse(-9, 40, 5, 14, 0.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = OUT; c.beginPath(); c.arc(0, 68, 6, 0, Math.PI * 2); c.fill();
  }, 70, 0);

  drawGoatHead(c, hx0, hy0, F, yaw, o.tilt ?? 0, t, sdx, o);
  if ((o.sparkle ?? 0) > 0) {
    const s = o.sparkle ?? 0;
    c.fillStyle = "#fff";
    for (const [sx, sy, r] of [[hx0 - 70, hy0 - 40, 18], [hx0 + 90, hy0 - 70, 24], [hx0 + 30, hy0 - 130, 14]]) {
      c.save(); c.translate(sx, sy); c.rotate(s * 3); c.scale(s, s);
      c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(2, -2, r, 0); c.quadraticCurveTo(2, 2, 0, r); c.quadraticCurveTo(-2, 2, -r, 0); c.quadraticCurveTo(-2, -2, 0, -r); c.fill();
      c.restore();
    }
  }
  c.restore();
}

function drawRear(c: Ctx, F: GoatFace, t: number, sdx: number) {
  const breath = Math.sin(t * 1.9);
  c.lineJoin = "round";
  for (const lx of [-70, 70]) { seg(c, lx, -190, lx, -20, 44, FUR, FUR_SH, sdx); c.fillStyle = "#3a2a22"; c.lineWidth = 5; c.strokeStyle = OUT; c.beginPath(); c.roundRect(lx - 21, -22, 42, 24, 6); c.fill(); c.stroke(); }
  cel(c, () => { c.beginPath(); c.ellipse(0, -260 + breath * 2, 130, 120, 0, 0, Math.PI * 2); }, FUR, FUR_SH, sdx, 40);
  c.save(); c.beginPath(); c.ellipse(0, -260, 130, 120, 0, 0, Math.PI * 2); c.clip();
  c.fillStyle = PATCH; c.beginPath(); c.ellipse(-50, -290, 60, 50, 0.4, 0, Math.PI * 2); c.fill(); c.restore();
  c.save(); c.translate(0, -300); c.rotate(Math.sin(t * 2.3) * 0.2);
  c.fillStyle = FUR; c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-22, -50, 0, -74); c.quadraticCurveTo(22, -50, 10, 0); c.closePath(); c.fill(); c.stroke(); c.restore();
  void F;
}

function drawGoatHead(c: Ctx, hx: number, hy: number, F: GoatFace, yaw: number, tilt: number, t: number, sdx: number, o: GoatOpts) {
  const R = 112;
  c.save(); c.translate(hx, hy); c.rotate(tilt + Math.sin(t * 0.7) * 0.015);
  const ys = yaw * R * 0.5;
  const earFlick = Math.sin(t * 9) * 0.12 * (Math.sin(t * 0.8) > 0.92 ? 1 : 0) + F.ear * 0.5;
  // horns (behind ears)
  for (const sg of [-1, 1]) {
    const xr = sg * R * 0.42 + ys * 0.4;
    c.save(); c.translate(xr, -R * 0.78);
    c.scale(sg, 1);
    horn(c, 0, 0, R * 0.55, -R * 0.75, R * 0.5, -R * 1.5 + 0, R * 0.34, HORN, HORN_SH);
    c.restore();
  }
  // ears
  for (const sg of [-1, 1]) {
    c.save(); c.translate(sg * R * 0.8 + ys * 0.6, -R * 0.38); c.rotate(sg * (0.55 + earFlick * (sg > 0 ? 1 : 0.4)) + Math.sin(t * 1.4 + sg) * 0.02);
    c.fillStyle = FUR; c.strokeStyle = OUT; c.lineWidth = 5;
    c.beginPath(); c.moveTo(0, -R * 0.12); c.quadraticCurveTo(sg * R * 0.9, -R * 0.38, sg * R * 1.0, R * 0.05); c.quadraticCurveTo(sg * R * 0.7, R * 0.28, 0, R * 0.14); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#f2b7b0"; c.beginPath(); c.moveTo(sg * R * 0.15, -R * 0.02); c.quadraticCurveTo(sg * R * 0.6, -R * 0.2, sg * R * 0.78, R * 0.03); c.quadraticCurveTo(sg * R * 0.5, R * 0.14, sg * R * 0.15, R * 0.07); c.closePath(); c.fill();
    c.restore();
  }
  // head shape
  const hp = () => {
    c.beginPath();
    c.moveTo(ys * 0.4, -R * 0.98);
    c.bezierCurveTo(R * 0.85 + ys * 0.4, -R * 0.98, R * 0.95 + ys * 0.5, -R * 0.2, R * 0.62 + ys * 0.8, R * 0.5);
    c.bezierCurveTo(R * 0.5 + ys, R * 0.95, R * 0.25 + ys, R * 1.16, ys, R * 1.16);
    c.bezierCurveTo(-R * 0.25 + ys, R * 1.16, -R * 0.5 + ys, R * 0.95, -R * 0.62 + ys * 0.8, R * 0.5);
    c.bezierCurveTo(-R * 0.95 + ys * 0.5, -R * 0.2, -R * 0.85 + ys * 0.4, -R * 0.98, ys * 0.4, -R * 0.98);
    c.closePath();
  };
  cel(c, hp, FUR, FUR_SH, sdx, R * 0.22, -R * 0.03);
  // forehead patch
  c.save(); hp(); c.clip();
  c.fillStyle = PATCH; c.beginPath(); c.ellipse(-R * 0.35 + ys * 0.5, -R * 0.78, R * 0.34, R * 0.26, 0.4, 0, Math.PI * 2); c.fill();
  c.restore();
  // beard (sways)
  const sway = Math.sin(t * 2.1) * 6 + (F.chew > 0.5 ? Math.sin(t * 9) * 4 : 0);
  c.fillStyle = "#fbf4e2"; c.strokeStyle = OUT; c.lineWidth = 5;
  c.beginPath(); c.moveTo(ys - R * 0.2, R * 1.05); c.quadraticCurveTo(ys + sway - R * 0.1, R * 1.65, ys + sway, R * 1.75); c.quadraticCurveTo(ys + sway + R * 0.12, R * 1.5, ys + R * 0.2, R * 1.05); c.closePath(); c.fill(); c.stroke();
  // muzzle
  c.fillStyle = "#fffaf0";
  c.beginPath(); c.ellipse(ys, R * 0.62, R * 0.44, R * 0.42, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 4; c.stroke();
  c.fillStyle = "#e9a9a4"; c.beginPath(); c.ellipse(ys, R * 0.38, R * 0.26, R * 0.14, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 4; c.stroke();
  c.fillStyle = OUT;
  for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(ys + sg * R * 0.1, R * 0.38, R * 0.04, R * 0.06, sg * 0.4, 0, Math.PI * 2); c.fill(); }
  // mouth
  const chew = Math.sin(t * 10) * F.chew;
  const mw = R * 0.28, my = R * 0.84;
  const smileC = F.smile * R * 0.1;
  c.strokeStyle = OUT; c.lineWidth = 5; c.lineCap = "round";
  const mo = F.mo * R * 0.4;
  if (mo > 4) {
    c.beginPath(); c.moveTo(ys - mw, my); c.quadraticCurveTo(ys, my + R * 0.04, ys + mw, my); c.quadraticCurveTo(ys, my + mo * 2.2, ys - mw, my); c.closePath();
    c.fillStyle = "#4d1424"; c.fill(); c.stroke();
    c.fillStyle = "#ee6f7e"; c.save(); c.clip(); c.beginPath(); c.ellipse(ys, my + mo * 0.9, mw * 0.6, mo * 0.4, 0, 0, Math.PI * 2); c.fill(); c.restore();
  } else {
    c.beginPath();
    c.moveTo(ys - mw + chew * 3, my - smileC * 0.4 + F.smirk * -R * 0.01);
    c.quadraticCurveTo(ys + chew * 5, my + R * 0.05 + smileC, ys + mw + chew * 3, my - smileC - F.smirk * R * 0.09);
    c.stroke();
    if (F.smirk > 0.4) { c.lineWidth = 4; c.beginPath(); c.moveTo(ys + mw + 3, my - smileC - F.smirk * R * 0.09 - 6); c.lineTo(ys + mw + 9, my - smileC - F.smirk * R * 0.09 + 2); c.stroke(); }
  }
  // eyes — amber sclera, horizontal rectangular pupils
  const blink = goatBlink(t, o.seed ?? 0);
  const open = clamp(F.eye * (1 - blink * 1.1), 0, 1.4);
  for (const sg of [-1, 1]) {
    const ex = ys + sg * R * 0.47, ey = -R * 0.08;
    const ew = R * 0.23, eh = R * 0.17 * Math.max(0.05, open);
    c.save(); c.translate(ex, ey);
    const ep = () => { c.beginPath(); c.ellipse(0, 0, ew, eh, 0, 0, Math.PI * 2); };
    ep(); c.fillStyle = "#ffe48a"; c.fill();
    c.save(); ep(); c.clip();
    const px = F.lx * ew * 0.45 + yaw * ew * 0.4, py = F.ly * eh * 0.4;
    c.fillStyle = "#18101c"; c.beginPath(); c.roundRect(px - ew * 0.52, py - eh * 0.22, ew * 1.04, eh * 0.44, eh * 0.2); c.fill();
    c.fillStyle = "#fff"; c.beginPath(); c.arc(px - sdx * ew * 0.2 - ew * 0.15, py - eh * 0.12, 4, 0, Math.PI * 2); c.fill();
    // heavy lid (contempt)
    const lid = clamp(F.lid, 0, 1);
    const slope = F.slant * eh * 0.8 * -sg;
    c.fillStyle = FUR_SH;
    c.beginPath(); c.moveTo(-ew * 1.3, -eh * 1.5); c.lineTo(ew * 1.3, -eh * 1.5);
    c.lineTo(ew * 1.3, -eh + eh * 2 * lid + slope); c.lineTo(-ew * 1.3, -eh + eh * 2 * lid - slope); c.closePath(); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 6; c.beginPath(); c.moveTo(-ew * 1.3, -eh + eh * 2 * lid - slope); c.lineTo(ew * 1.3, -eh + eh * 2 * lid + slope); c.stroke();
    c.restore();
    ep(); c.lineWidth = 5; c.strokeStyle = OUT; c.stroke();
    c.restore();
    // brow ridge
    c.strokeStyle = FUR_SH; c.lineWidth = 12; c.lineCap = "round";
    c.beginPath(); c.moveTo(ex - ew * 1.1, ey - R * 0.3 - F.brow * R * 0.1 + sg * F.slant * 4); c.lineTo(ex + ew * 1.1, ey - R * 0.3 - F.brow * R * 0.1 - sg * F.slant * 4); c.stroke();
  }
  // sunglasses
  const sun = clamp(F.sun, 0, 1);
  if (sun > 0.01) {
    c.save(); c.translate(ys, -R * 0.08 - (1 - sun) * 60); c.scale(sun, sun); c.globalAlpha = Math.min(1, sun * 2);
    c.fillStyle = "#14111b"; c.strokeStyle = OUT; c.lineWidth = 6;
    for (const sg of [-1, 1]) { c.beginPath(); c.roundRect(sg * R * 0.47 - R * 0.3, -R * 0.2, R * 0.6, R * 0.44, [R * 0.06, R * 0.06, R * 0.2, R * 0.2]); c.fill(); c.stroke(); c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 5; c.beginPath(); c.moveTo(sg * R * 0.47 - R * 0.15, -R * 0.02); c.lineTo(sg * R * 0.47 + R * 0.0, -R * 0.15); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 6; }
    c.beginPath(); c.moveTo(-R * 0.17, -R * 0.08); c.lineTo(R * 0.17, -R * 0.08); c.stroke();
    c.restore();
  }
  c.restore();
}

/* ───────── background animals (side view, alive) ───────── */
export interface AnimalOpts { kind: "cow" | "goat" | "calf"; x: number; ground: number; s: number; t: number; seed: number; facing: 1 | -1; graze?: boolean; light?: Light; alpha?: number }
export function drawAnimal(c: Ctx, o: AnimalOpts) {
  const { t, seed } = o;
  const light = o.light ?? DEF_LIGHT;
  const sdx = light.dir * o.facing;
  const cow = o.kind !== "goat";
  const fur = cow ? (seed % 2 < 1 ? "#f3ece0" : "#c98d5a") : seed % 2 < 1 ? "#efe3cc" : "#6f5a4a";
  const sh = cow ? (seed % 2 < 1 ? "#d3c8b6" : "#a56c3e") : seed % 2 < 1 ? "#cdbd9d" : "#4e3d31";
  const sz = o.kind === "calf" ? 0.62 : cow ? 1 : 0.55;
  c.save(); if (o.alpha !== undefined) c.globalAlpha *= o.alpha;
  c.fillStyle = "rgba(30,14,50,0.25)"; c.beginPath(); c.ellipse(o.x + light.dir * 40 * o.s, o.ground + 4, 150 * o.s * sz, 14 * o.s * sz, 0, 0, Math.PI * 2); c.fill();
  c.translate(o.x, o.ground); c.scale(o.facing * o.s * sz, o.s * sz);
  const ph = t * (0.9 + rnd(seed) * 0.4) + seed;
  const br = Math.sin(t * 1.8 + seed) * 2;
  const bodyY = -190;
  for (const [lx, far] of [[-90, true], [90, true], [-110, false], [105, false]] as [number, boolean][]) {
    const sw = Math.sin(ph * 0.6 + lx) * 0.02;
    seg(c, lx, bodyY + 30, lx + sw * 100, -12, 34, far ? sh : fur, sh, sdx);
    c.fillStyle = "#33271f"; c.fillRect(lx + sw * 100 - 15, -16, 30, 16);
  }
  const body = () => { c.beginPath(); c.roundRect(-150, bodyY - 70 + br, 300, 140, 62); };
  cel(c, body, fur, sh, sdx, 32, -8);
  if (cow && seed % 2 < 1) { c.save(); body(); c.clip(); c.fillStyle = "#2b2430"; c.beginPath(); c.ellipse(-40, bodyY - 20, 50, 38, 0.3, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(80, bodyY + 20, 36, 28, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
  // tail swish
  c.save(); c.translate(-148, bodyY - 30); c.rotate(0.3 + Math.sin(t * 2.6 + seed) * 0.35);
  c.strokeStyle = OUT; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 90); c.stroke(); c.strokeStyle = sh; c.lineWidth = 4; c.stroke();
  c.fillStyle = "#33271f"; c.beginPath(); c.ellipse(0, 98, 12, 20, 0, 0, Math.PI * 2); c.fill(); c.restore();
  // head: grazing bob
  const gz = o.graze ? (Math.sin(ph * 1.1) * 0.5 + 0.5) : 0;
  c.save(); c.translate(150, bodyY - 40 + gz * 90); c.rotate(gz * 0.55 + Math.sin(ph * 0.5) * 0.05);
  seg(c, -20, 10, 70, 10, 72, fur, sh, sdx);
  c.fillStyle = fur; c.strokeStyle = OUT; c.lineWidth = 6;
  c.beginPath(); c.roundRect(40, -40, 100, 84, 34); c.fill(); c.stroke();
  c.fillStyle = "#f1b9ad"; c.beginPath(); c.ellipse(130, 22, 22, 18, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = OUT; c.beginPath(); c.arc(95, -8, 7, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(93, -10, 2.5, 0, Math.PI * 2); c.fill();
  // ear flick
  c.save(); c.translate(52, -34); c.rotate(-0.6 + Math.sin(t * 7 + seed) * 0.18 * (Math.sin(t * 0.9 + seed) > 0.8 ? 1 : 0.15));
  c.fillStyle = fur; c.beginPath(); c.ellipse(-26, 0, 34, 14, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore();
  c.fillStyle = "#e9d9a9"; c.beginPath(); c.moveTo(60, -38); c.quadraticCurveTo(52, -86, 82, -92); c.quadraticCurveTo(70, -64, 76, -38); c.closePath(); c.fill(); c.stroke();
  if (!cow) { c.fillStyle = "#fffaf0"; c.beginPath(); c.moveTo(128, 40); c.quadraticCurveTo(130 + Math.sin(t * 2 + seed) * 5, 80, 124, 90); c.quadraticCurveTo(116, 60, 118, 40); c.fill(); c.stroke(); }
  c.restore();
  c.restore();
}
