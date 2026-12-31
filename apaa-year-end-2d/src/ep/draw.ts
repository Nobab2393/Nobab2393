import { DEG, M3, RGB, V3, add, clamp, hex, lerp, mapply, rgbStr, scale } from './math';
import type { HandType, Pose } from './pose';
import { DIM, Skeleton } from './rig';
import { drawHead } from './face';

// ------------------------------------------------------------------ environment / palette
export interface Env {
  L: [number, number]; // unit screen vector pointing TOWARD the key light
  mul: RGB; add: RGB;
  rim: string | null; rimW: number;
  outline: string; ow: number;
  c(h: string): string;
  sh(h: string): string;
}
export function makeEnv(o: Partial<{ L: [number, number]; mul: RGB; add: RGB; rim: string | null; rimW: number; ow: number }> = {}): Env {
  const L = o.L ?? [-0.86, -0.5];
  const n = Math.hypot(L[0], L[1]);
  const mul = o.mul ?? [1, 1, 1];
  const addc = o.add ?? [0, 0, 0];
  return {
    L: [L[0] / n, L[1] / n], mul, add: addc,
    rim: o.rim ?? null, rimW: o.rimW ?? 5,
    outline: '#120d16', ow: o.ow ?? 5,
    c(h: string) {
      const b = hex(h);
      return rgbStr([b[0] * mul[0] + addc[0], b[1] * mul[1] + addc[1], b[2] * mul[2] + addc[2]]);
    },
    sh(h: string) {
      const b = hex(h);
      return rgbStr([b[0] * 0.66 * mul[0] + addc[0] * 0.6, b[1] * 0.62 * mul[1] + addc[1] * 0.6, b[2] * 0.78 * mul[2] + addc[2] * 0.7]);
    },
  };
}

export const COL = {
  skin: '#c98558', hair: '#1c1826', hoodie: '#f6ab2c', pants: '#34498f', shoe: '#f5f2ea', sole: '#d8392f',
  gold: '#ffd23f', lens: '#0c0b14', mouth: '#4a0f1a', tongue: '#e0607a', cream: '#f3eee2', white: '#ffffff',
};

// ------------------------------------------------------------------ shape builders
export type Build = (p: Path2D, ox: number, oy: number, g: number) => void;
const TAU = Math.PI * 2;

export function ellipseB(x: number, y: number, rx: number, ry: number, rot = 0): Build {
  return (p, ox, oy, g) => {
    p.moveTo(x + ox + (rx + g) * Math.cos(rot), y + oy + (rx + g) * Math.sin(rot));
    p.ellipse(x + ox, y + oy, rx + g, ry + g, rot, 0, TAU, true);
  };
}
export function capsuleB(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): Build {
  return (p, ox, oy, g) => {
    const ax = x1 + ox, ay = y1 + oy, bx = x2 + ox, by = y2 + oy;
    const R1 = r1 + g, R2 = r2 + g;
    p.moveTo(ax + R1, ay);
    p.arc(ax, ay, R1, 0, TAU, true);
    p.moveTo(bx + R2, by);
    p.arc(bx, by, R2, 0, TAU, true);
    const dx = bx - ax, dy = by - ay;
    const L = Math.hypot(dx, dy);
    if (L < 0.5) return;
    const th = Math.atan2(dy, dx);
    const a = Math.acos(clamp((R1 - R2) / L, -1, 1));
    const p1 = [ax + R1 * Math.cos(th + a), ay + R1 * Math.sin(th + a)];
    const p2 = [bx + R2 * Math.cos(th + a), by + R2 * Math.sin(th + a)];
    const p3 = [bx + R2 * Math.cos(th - a), by + R2 * Math.sin(th - a)];
    const p4 = [ax + R1 * Math.cos(th - a), ay + R1 * Math.sin(th - a)];
    polyPath(p, [p1, p2, p3, p4]);
  };
}
/** add a closed polygon with consistent winding (visual CCW) so unions never punch holes */
export function polyPath(p: Path2D, pts: number[][]) {
  let A = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    A += a[0] * b[1] - b[0] * a[1];
  }
  const q = A > 0 ? [...pts].reverse() : pts;
  p.moveTo(q[0][0], q[0][1]);
  for (let i = 1; i < q.length; i++) p.lineTo(q[i][0], q[i][1]);
  p.closePath();
}
export function smoothClosed(p: Path2D, pts: number[][]) {
  let A = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    A += a[0] * b[1] - b[0] * a[1];
  }
  const q = A > 0 ? [...pts].reverse() : pts;
  const n = q.length;
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(q[n - 1], q[0]);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(q[i], q[(i + 1) % n]);
    p.quadraticCurveTo(q[i][0], q[i][1], m[0], m[1]);
  }
  p.closePath();
}
export function polyB(pts: number[][], smoothed = false): Build {
  return (p, ox, oy, g) => {
    let cx = 0, cy = 0;
    for (const q of pts) { cx += q[0]; cy += q[1]; }
    cx /= pts.length; cy /= pts.length;
    const out = pts.map((q) => {
      const dx = q[0] - cx, dy = q[1] - cy;
      const l = Math.hypot(dx, dy) || 1;
      return [q[0] + ox + (dx / l) * g, q[1] + oy + (dy / l) * g];
    });
    if (smoothed) smoothClosed(p, out);
    else polyPath(p, out);
  };
}
export function unionB(...bs: Build[]): Build {
  return (p, ox, oy, g) => { for (const b of bs) b(p, ox, oy, g); };
}

export interface PaintOpts { sd?: number; ow?: number; noOutline?: boolean; flat?: boolean; rim?: boolean; shadowHex?: string }
/** One cel-shaded surface: outline + flat fill + ONE hard-edged shadow crescent (+ motivated rim light). */
export function paint(ctx: CanvasRenderingContext2D, env: Env, build: Build, base: string, o: PaintOpts = {}) {
  const ow = o.ow ?? env.ow;
  if (!o.noOutline) {
    const po = new Path2D();
    build(po, 0, 0, ow);
    ctx.fillStyle = env.outline;
    ctx.fill(po);
  }
  const S = new Path2D();
  build(S, 0, 0, 0);
  if (o.flat) {
    ctx.fillStyle = env.c(base);
    ctx.fill(S);
    return;
  }
  ctx.save();
  ctx.clip(S);
  if (env.rim && o.rim !== false) {
    ctx.fillStyle = env.rim;
    ctx.fill(S);
    ctx.translate(-env.L[0] * env.rimW, -env.L[1] * env.rimW);
  }
  ctx.fillStyle = o.shadowHex ? env.c(o.shadowHex) : env.sh(base);
  ctx.fill(S);
  const sd = o.sd ?? 8;
  const T = new Path2D();
  build(T, env.L[0] * sd, env.L[1] * sd, 0);
  ctx.fillStyle = env.c(base);
  ctx.fill(T);
  ctx.restore();
}

// ------------------------------------------------------------------ hands
export function drawHand(ctx: CanvasRenderingContext2D, env: Env, x: number, y: number, ang: number, flip: number, type: HandType, sc = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(sc, flip * sc);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const lx = env.L[0] * ca + env.L[1] * sa;
  const ly = (-env.L[0] * sa + env.L[1] * ca) * flip;
  const e2: Env = { ...env, L: [lx, ly], ow: env.ow * 0.8, rimW: env.rimW * 0.8 };
  const k = COL.skin;
  const fingers = (list: number[][], r: number) => {
    for (const f of list) paint(ctx, e2, capsuleB(f[0], f[1], r, f[2], f[3], r * 0.92), k, { sd: 3, ow: 3.5 });
  };
  switch (type) {
    case 'fist':
    case 'grip': {
      paint(ctx, e2, ellipseB(20, 0, 22, 19), k, { sd: 5 });
      ctx.strokeStyle = env.outline; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const yy of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(26, yy); ctx.lineTo(37, yy + 1); ctx.stroke(); }
      paint(ctx, e2, capsuleB(10, -12, 7.5, 28, -14, 6.5), k, { sd: 3, ow: 3.5 });
      break;
    }
    case 'point': {
      paint(ctx, e2, ellipseB(14, 2, 18, 16), k, { sd: 5 });
      fingers([[24, 10, 33, 12], [20, 16, 29, 18]], 6.5);
      paint(ctx, e2, capsuleB(10, -12, 7, 26, -12, 6), k, { sd: 3, ow: 3.5 });
      paint(ctx, e2, capsuleB(22, -4, 7.5, 68, -4, 5.6), k, { sd: 3, ow: 3.5 });
      break;
    }
    case 'open': {
      paint(ctx, e2, ellipseB(18, 0, 20, 18), k, { sd: 5 });
      fingers([[30, -12, 56, -20], [34, -4, 62, -6], [34, 5, 60, 8], [30, 13, 52, 22]], 6.4);
      paint(ctx, e2, capsuleB(10, -14, 7.5, 28, -34, 6.5), k, { sd: 3, ow: 3.5 });
      break;
    }
    case 'flat': {
      paint(ctx, e2, ellipseB(18, 0, 20, 18), k, { sd: 5 });
      fingers([[30, -12, 62, -12], [34, -4, 66, -4], [34, 4, 64, 4], [30, 12, 56, 12]], 6.2);
      paint(ctx, e2, capsuleB(10, -14, 7.5, 34, -18, 6.5), k, { sd: 3, ow: 3.5 });
      break;
    }
    default: {
      paint(ctx, e2, ellipseB(20, 0, 21, 16), k, { sd: 5 });
      fingers([[32, -7, 46, -2], [34, 0, 49, 7], [31, 7, 43, 14]], 6.4);
      paint(ctx, e2, capsuleB(10, -12, 7, 28, -16, 6.2), k, { sd: 3, ow: 3.5 });
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------------ character
export interface CharVis {
  rx: number; ry: number; // ground point under pelvis in screen space
  face: Pose;
  hands: [HandType, HandType];
  hair: [number, number]; // follow-through offsets (screen px)
  swing: [number, number];
  time: number;
  breath: number;
  tearT?: number;
}
export interface CharOut {
  hand: [[number, number], [number, number]];
  handAng: [number, number];
  head: [number, number];
  mouth: [number, number];
  chin: [number, number];
  eyeL: [number, number];
}

const P2 = (rx: number, ry: number, v: V3): [number, number] => [rx + v[0], ry - v[1]];

export function drawGroundShadow(ctx: CanvasRenderingContext2D, env: Env, sk: Skeleton, rx: number, ry: number, strength = 1) {
  const proj = (v: V3): [number, number] => [rx + v[0] - env.L[0] * v[1] * 0.62, ry + v[2] * 0.3 + v[1] * 0.1];
  const body = new Path2D();
  const cap = (a: V3, b: V3, r: number) => {
    const A = proj(a), B = proj(b);
    capsuleB(A[0], A[1], r * 0.55, B[0], B[1], r * 0.55)(body, 0, 0, 0);
  };
  const padd = (a: V3, dy: number): V3 => [a[0], Math.max(0, a[1] + dy), a[2]];
  for (let i = 0; i < 2; i++) {
    cap(sk.hipJ[i], sk.knee[i], 32); cap(sk.knee[i], sk.ankle[i], 26); cap(sk.ankle[i], padd(sk.ankle[i], 0), 30);
    cap(sk.shoulder[i], sk.elbow[i], 26); cap(sk.elbow[i], sk.wrist[i], 22);
  }
  cap(sk.hips, sk.spineTop, 88);
  cap(sk.headC, sk.headC, 90);
  ctx.save();
  ctx.fillStyle = `rgba(6,8,24,${0.3 * strength})`;
  ctx.fill(body);
  // contact shadows (follow every foot, fade as the foot lifts)
  for (let i = 0; i < 2; i++) {
    const a = sk.ankle[i];
    const h = Math.max(0, a[1] - DIM.ankleH);
    const k = clamp(1 - h / 110);
    const u = sk.footU[i];
    const cx = rx + a[0] + u[0] * 22, cy = ry + a[2] * 0.3 + 2;
    ctx.fillStyle = `rgba(4,4,16,${0.55 * k * strength})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 50 * (0.6 + 0.4 * k), 12 * (0.6 + 0.4 * k), 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCharacter(ctx: CanvasRenderingContext2D, env: Env, sk: Skeleton, vis: CharVis): CharOut {
  const { rx, ry } = vis;
  const Rs = sk.Rs as M3;
  const out: CharOut = { hand: [[0, 0], [0, 0]], handAng: [0, 0], head: [0, 0], mouth: [0, 0], chin: [0, 0], eyeL: [0, 0] };
  const items: { z: number; draw: () => void }[] = [];
  const fz = Rs[8];

  // ---- legs
  for (let i = 0; i < 2; i++) {
    const hj = P2(rx, ry, sk.hipJ[i]), kn = P2(rx, ry, sk.knee[i]), an = P2(rx, ry, sk.ankle[i]);
    const z = (sk.hipJ[i][2] + sk.knee[i][2] + sk.ankle[i][2]) / 3;
    items.push({
      z: z - 4,
      draw: () => {
        paint(ctx, env, unionB(capsuleB(hj[0], hj[1], 38, kn[0], kn[1], 31), capsuleB(kn[0], kn[1], 31, an[0], an[1], 23)), COL.pants, { sd: 13 });
        // knee crease follows the bend
        const bend = Math.hypot((hj[0] - kn[0]) * 0 + (kn[0] - an[0]) - (hj[0] - kn[0]), (kn[1] - an[1]) - (hj[1] - kn[1]));
        if (bend > 40) {
          ctx.strokeStyle = env.sh(COL.pants); ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(kn[0], kn[1], 24, 0.2, 1.1 + Math.min(bend / 200, 1)); ctx.stroke();
        }
        // sneaker
        const u = sk.footU[i], n = sk.footN[i], A = sk.ankle[i];
        const at = (du: number, dn: number): [number, number] => P2(rx, ry, add(A, add(scale(u, du), scale(n, dn))));
        const h1 = at(-14, -8), t1 = at(50, -9);
        const s1 = at(-12, -25), s2 = at(52, -25);
        paint(ctx, env, capsuleB(s1[0], s1[1], 8, s2[0], s2[1], 8), COL.sole, { sd: 3, ow: 4 });
        paint(ctx, env, capsuleB(h1[0], h1[1], 21, t1[0], t1[1], 18.5), COL.shoe, { sd: 8 });
        const l1 = at(8, 10), l2 = at(34, 6);
        ctx.strokeStyle = env.sh(COL.shoe); ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        for (let q = 0; q < 2; q++) {
          ctx.beginPath(); ctx.moveTo(l1[0] + q * (l2[0] - l1[0]) * 0.5, l1[1] + q * (l2[1] - l1[1]) * 0.5 - 4);
          ctx.lineTo(l1[0] + q * (l2[0] - l1[0]) * 0.5 + 9, l1[1] + q * (l2[1] - l1[1]) * 0.5 + 3); ctx.stroke();
        }
      },
    });
  }

  // ---- torso levels
  const lv: number[][] = [
    [1.03, 60, 48], [0.94, 106, 58], [0.74, 104, 64], [0.46, 93 + vis.breath * 3, 60], [0.14, 93, 60], [-0.1, 99, 62],
  ];
  const cen = (k: number): [number, number] => P2(rx, ry, add(sk.hips, mapply(Rs, [0, k * DIM.torso, 0])));
  const hw = lv.map((q) => Math.hypot(q[1] * Rs[0], q[2] * Rs[2]));
  const ctr = lv.map((q) => cen(q[0]));
  const rightPts = lv.map((_, i) => [ctr[i][0] + hw[i], ctr[i][1]]);
  const leftPts = lv.map((_, i) => [ctr[i][0] - hw[i], ctr[i][1]]);
  const botC: number[] = [ctr[5][0], ctr[5][1] + 12];
  const topC: number[] = [ctr[0][0], ctr[0][1] - 10];
  const torsoPts = [...rightPts, botC, ...[...leftPts].reverse(), topC];
  const torsoB = polyB(torsoPts, true);

  items.push({
    z: 0,
    draw: () => {
      paint(ctx, env, torsoB, COL.hoodie, { sd: 22 });
      // hem band + cuffs details clipped inside the torso
      const S = new Path2D(); torsoB(S, 0, 0, 0);
      ctx.save(); ctx.clip(S);
      const hemY0 = ctr[4][1] + 6, hemY1 = ctr[5][1] + 30;
      ctx.fillStyle = env.sh(COL.hoodie);
      ctx.fillRect(Math.min(...leftPts.map((q) => q[0])) - 5, hemY0 + 6, 400, hemY1 - hemY0);
      ctx.restore();
      const fa = clamp((fz - 0.12) / 0.4);
      const lp = (v: V3): [number, number] => P2(rx, ry, add(sk.hips, mapply(Rs, v)));
      if (fa > 0.01) {
        ctx.save();
        ctx.globalAlpha = fa;
        // kangaroo pocket
        const pk = [lp([-66, 74, 62]), lp([66, 74, 62]), lp([82, 22, 60]), lp([-82, 22, 60])];
        ctx.strokeStyle = env.sh(COL.hoodie); ctx.lineWidth = 5; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(pk[0][0], pk[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(pk[i][0], pk[i][1]); ctx.stroke();
        // zip line
        const z0 = lp([0, 212, 62]), z1 = lp([0, 80, 66]);
        ctx.beginPath(); ctx.moveTo(z0[0], z0[1]); ctx.lineTo(z1[0], z1[1]); ctx.stroke();
        // drawstrings (follow-through swing)
        for (const sx of [-1, 1]) {
          const a = lp([sx * 24, 212, 64]);
          const b = lp([sx * 26, 148, 72]);
          const bx = b[0] + vis.swing[0] * 0.6 * (sx > 0 ? 1 : 0.8), by = b[1] + Math.abs(vis.swing[1]) * 0.3;
          ctx.strokeStyle = env.outline; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + bx) / 2 + sx * 3, (a[1] + by) / 2, bx, by); ctx.stroke();
          ctx.strokeStyle = env.c(COL.cream); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + bx) / 2 + sx * 3, (a[1] + by) / 2, bx, by); ctx.stroke();
          ctx.fillStyle = env.outline; ctx.beginPath(); ctx.arc(bx, by + 4, 6.5, 0, TAU); ctx.fill();
          ctx.fillStyle = env.c(COL.gold); ctx.beginPath(); ctx.arc(bx, by + 4, 3.6, 0, TAU); ctx.fill();
        }
        // gold chain with pendant (swings with the body)
        const c0 = lp([-40, 222, 50]), c1 = lp([40, 222, 50]);
        const cm = lp([0, 146, 74]);
        const mx = cm[0] + vis.swing[0] * 0.9, my = cm[1] + Math.abs(vis.swing[1]) * 0.4;
        ctx.strokeStyle = env.outline; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.quadraticCurveTo(c0[0] * 0.8 + mx * 0.2, my - 4, mx, my); ctx.quadraticCurveTo(c1[0] * 0.8 + mx * 0.2, my - 4, c1[0], c1[1]); ctx.stroke();
        ctx.strokeStyle = env.c(COL.gold); ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.moveTo(c0[0], c0[1]); ctx.quadraticCurveTo(c0[0] * 0.8 + mx * 0.2, my - 4, mx, my); ctx.quadraticCurveTo(c1[0] * 0.8 + mx * 0.2, my - 4, c1[0], c1[1]); ctx.stroke();
        paint(ctx, env, polyB([[mx, my - 4], [mx + 15, my + 14], [mx, my + 32], [mx - 15, my + 14]]), COL.gold, { sd: 5, ow: 3.5 });
        ctx.restore();
      } else if (fz < -0.15) {
        const hp = lp([0, 198, -56]);
        ctx.save();
        ctx.globalAlpha = clamp((-fz - 0.15) / 0.4);
        paint(ctx, env, ellipseB(hp[0], hp[1], 66, 54), COL.hoodie, { sd: 12 });
        ctx.restore();
      }
    },
  });

  // ---- arms
  for (let i = 0; i < 2; i++) {
    const sh = P2(rx, ry, sk.shoulder[i]), el = P2(rx, ry, sk.elbow[i]), wr = P2(rx, ry, sk.wrist[i]);
    const hd = sk.handDir[i];
    const z = (sk.shoulder[i][2] + sk.elbow[i][2] + sk.wrist[i][2]) / 3;
    const ang = Math.atan2(-hd[1], hd[0]);
    out.hand[i] = [wr[0] + Math.cos(ang) * 26, wr[1] + Math.sin(ang) * 26];
    out.handAng[i] = ang;
    items.push({
      z: z + 2,
      draw: () => {
        paint(ctx, env, unionB(capsuleB(sh[0], sh[1], 33, el[0], el[1], 26), capsuleB(el[0], el[1], 26, wr[0], wr[1], 22)), COL.hoodie, { sd: 11 });
        const cx = wr[0] - Math.cos(ang) * 14, cy = wr[1] - Math.sin(ang) * 14;
        paint(ctx, env, capsuleB(cx, cy, 24, wr[0] + Math.cos(ang) * 2, wr[1] + Math.sin(ang) * 2, 22.5), COL.hoodie, { sd: 6, shadowHex: '#b9741c', ow: 4 });
        // thumb side: A arm → thumb toward the body centre
        const flip = (i === 0 ? 1 : -1) * (Rs[8] >= 0 ? 1 : -1);
        drawHand(ctx, env, wr[0] + Math.cos(ang) * 3, wr[1] + Math.sin(ang) * 3, ang, flip < 0 ? 1 : -1, vis.hands[i]);
      },
    });
  }

  // ---- head
  const headScr = P2(rx, ry, sk.headC);
  items.push({
    z: Math.max(sk.headC[2] + 45, 30),
    draw: () => {
      // hood back, neck, hood front rim
      const nb = P2(rx, ry, sk.neckBase), pv = P2(rx, ry, sk.pivot);
      const col = P2(rx, ry, add(sk.hips, mapply(Rs, [0, 232, -4])));
      const cw = Math.hypot(74 * Rs[0], 46 * Rs[2]);
      const front = fz > 0;
      if (front) {
        paint(ctx, env, ellipseB(col[0], col[1] - 8, cw, 30), COL.hoodie, { sd: 7, shadowHex: '#b9741c' });
        paint(ctx, env, capsuleB(nb[0], nb[1] + 4, 30, pv[0], pv[1], 27), COL.skin, { sd: 10 });
        ctx.save();
        ctx.beginPath(); ctx.ellipse(col[0], col[1] + 2, cw * 0.98, 24, 0, 0.12, Math.PI - 0.12);
        ctx.strokeStyle = env.outline; ctx.lineWidth = 24; ctx.lineCap = 'round'; ctx.stroke();
        ctx.strokeStyle = env.c(COL.hoodie); ctx.lineWidth = 15; ctx.stroke();
        ctx.restore();
      } else {
        paint(ctx, env, capsuleB(nb[0], nb[1] + 4, 30, pv[0], pv[1], 27), COL.skin, { sd: 10 });
        paint(ctx, env, ellipseB(col[0], col[1] - 4, cw * 1.05, 36), COL.hoodie, { sd: 8 });
      }
      const info = drawHead(ctx, env, sk, vis, headScr[0], headScr[1]);
      out.head = headScr; out.mouth = info.mouth; out.chin = info.chin; out.eyeL = info.eye;
    },
  });

  items.sort((a, b) => a.z - b.z);
  for (const it of items) it.draw();
  return out;
}
export { lerp, DEG };
