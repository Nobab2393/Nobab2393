import { M3, V3, clamp, lerp, mapply } from './math';
import type { Pose } from './pose';
import { DIM, Skeleton } from './rig';
import type { CharVis, Env } from './draw';
import { COL, capsuleB, ellipseB, paint, polyB, unionB } from './draw';

const R = DIM.headR;
const TAU = Math.PI * 2;

interface Proj { x: number; y: number; z: number }

export function drawHead(
  ctx: CanvasRenderingContext2D, env: Env, sk: Skeleton, vis: CharVis, hx: number, hy: number,
): { mouth: [number, number]; chin: [number, number]; eye: [number, number] } {
  const M: M3 = sk.Rh;
  const f: Pose = vis.face;
  const HK = 1.17;
  ctx.save();
  ctx.translate(hx, hy); ctx.scale(HK, HK); ctx.translate(-hx, -hy);
  const pr = (p: V3): Proj => {
    const q = mapply(M, p);
    return { x: hx + q[0] * R, y: hy - q[1] * R, z: q[2] };
  };
  const rollA = Math.atan2(M[1], M[4]);
  const facing = M[8];
  const front = facing > -0.08;

  // silhouette ellipse of an ellipsoid
  const ell = (c: V3, rad: V3): Build0 => {
    const q: number[][] = [[], []];
    for (let r = 0; r < 2; r++) for (let c2 = 0; c2 < 3; c2++) q[r][c2] = M[r * 3 + c2] * rad[c2];
    const A00 = q[0][0] ** 2 + q[0][1] ** 2 + q[0][2] ** 2;
    const A11 = q[1][0] ** 2 + q[1][1] ** 2 + q[1][2] ** 2;
    const A01 = q[0][0] * q[1][0] + q[0][1] * q[1][1] + q[0][2] * q[1][2];
    const tr = A00 + A11, det = A00 * A11 - A01 * A01;
    const disc = Math.sqrt(Math.max(0, (tr / 2) ** 2 - det));
    const l1 = Math.sqrt(Math.max(1e-4, tr / 2 + disc)), l2 = Math.sqrt(Math.max(1e-4, tr / 2 - disc));
    const th = 0.5 * Math.atan2(2 * A01, A00 - A11);
    const p = pr(c);
    return ellipseB(p.x, p.y, l1 * R, l2 * R, -th);
  };
  type Build0 = ReturnType<typeof ellipseB>;

  // surface point + camera-space normal on the face ellipsoid
  const FC: V3 = [0, -0.04, 0.1];
  const FR: V3 = [0.86, 0.97, 0.9];
  const surf = (lon: number, lat: number) => {
    const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180;
    const ux = Math.sin(a) * Math.cos(b), uy = Math.sin(b), uz = Math.cos(a) * Math.cos(b);
    const p = pr([FC[0] + FR[0] * ux, FC[1] + FR[1] * uy, FC[2] + FR[2] * uz]);
    const n = mapply(M, [ux / FR[0], uy / FR[1], uz / FR[2]]);
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    return { x: p.x, y: p.y, nx: n[0] / l, ny: n[1] / l, nz: n[2] / l };
  };
  const place = (s: { x: number; y: number; nx: number; ny: number; nz: number }, fn: () => void) => {
    ctx.save();
    ctx.translate(s.x, s.y);
    const d = Math.atan2(-s.ny, s.nx);
    const k = clamp(s.nz, 0.22, 1);
    ctx.rotate(d); ctx.scale(k, 1); ctx.rotate(-d);
    ctx.rotate(rollA);
    fn();
    ctx.restore();
  };

  const jawDrop = f.mOpen * 0.16;
  const faceB = unionB(
    ell(FC, FR),
    ell([0, -0.5 - jawDrop, 0.14], [0.6, 0.52 + jawDrop * 0.6, 0.64]),
    ell([0, -0.1 - jawDrop * 0.2, 0.2], [0.8, 0.9, 0.9]),
  );
  // nose (silhouette bump in profile)
  const nb = pr([0, -0.04, 0.9]), nt = pr([0, -0.2, 1.13]);
  const noseB = capsuleB(nb.x, nb.y, 0.115 * R, nt.x, nt.y, 0.1 * R);
  const faceAll = unionB(faceB, noseB);
  const hairMassB = ell([0, 0.1, -0.1], [1.05, 1.06, 1.0]);

  const ears = [1, -1].map((s) => {
    const p = pr([s * 0.94, -0.1, -0.02]);
    const n = mapply(M, [s, 0, 0]);
    return { s, p, nz: n[2] };
  });
  const drawEar = (e: { s: number; p: Proj; nz: number }) => {
    const wv = 11 + 17 * Math.abs(e.nz);
    paint(ctx, env, ellipseB(e.p.x, e.p.y, wv, 25, rollA), COL.skin, { sd: 5, ow: 4 });
    if (Math.abs(e.nz) > 0.45) {
      ctx.fillStyle = env.sh(COL.skin);
      ctx.beginPath(); ctx.ellipse(e.p.x + e.s * 2, e.p.y + 2, wv * 0.45, 13, rollA, 0, TAU); ctx.fill();
    }
  };

  // ------------------------------------------------ hair strands (follow-through lag on tips)
  const lagX = vis.hair[0], lagY = vis.hair[1];
  type Strand = { b: V3; t: V3; r0: number; r1: number; lag: number };
  const strands: Strand[] = [
    { b: [-0.66, 0.6, 0.35], t: [-0.9, 0.1, 0.6], r0: 0.15, r1: 0.05, lag: 0.5 },
    { b: [-0.45, 0.8, 0.5], t: [-0.55, 0.36, 0.92], r0: 0.17, r1: 0.05, lag: 0.7 },
    { b: [-0.12, 0.9, 0.42], t: [-0.2, 0.4, 0.98], r0: 0.18, r1: 0.05, lag: 0.8 },
    { b: [0.2, 0.92, 0.4], t: [0.22, 0.44, 0.98], r0: 0.18, r1: 0.05, lag: 0.85 },
    { b: [0.48, 0.82, 0.46], t: [0.55, 0.32, 0.92], r0: 0.17, r1: 0.05, lag: 0.7 },
    { b: [0.7, 0.58, 0.36], t: [0.92, 0.12, 0.6], r0: 0.15, r1: 0.05, lag: 0.5 },
  ];
  const tufts: Strand[] = [
    { b: [-0.32, 0.95, 0.12], t: [-0.46, 1.3, 0.2], r0: 0.2, r1: 0.04, lag: 1.0 },
    { b: [0.02, 1.0, 0.16], t: [0.08, 1.42, 0.3], r0: 0.22, r1: 0.04, lag: 1.25 },
    { b: [0.34, 0.95, 0.1], t: [0.5, 1.28, 0.2], r0: 0.2, r1: 0.04, lag: 1.0 },
    { b: [0.62, 0.8, -0.1], t: [0.88, 1.06, -0.05], r0: 0.17, r1: 0.04, lag: 0.8 },
    { b: [-0.62, 0.8, -0.1], t: [-0.88, 1.04, -0.05], r0: 0.17, r1: 0.04, lag: 0.8 },
  ];
  const drawStrand = (s: Strand) => {
    const b = pr(s.b), t = pr(s.t);
    const lx = lagX * s.lag, ly = lagY * s.lag;
    paint(ctx, env, capsuleB(b.x, b.y, s.r0 * R, t.x + lx, t.y + ly, s.r1 * R), COL.hair, { sd: 5, ow: 3.5 });
  };

  // ------------------------------------------------ draw order
  const eyeCenter: [number, number] = [hx, hy];
  const faceDraw = () => {
    paint(ctx, env, faceAll, COL.skin, { sd: 13 });
    const S = new Path2D(); faceAll(S, 0, 0, 0);
    ctx.save(); ctx.clip(S);
    if (f.red > 0.01) { ctx.fillStyle = `rgba(255,50,30,${0.42 * f.red})`; ctx.fill(S); }
    if (f.pale > 0.01) { ctx.fillStyle = `rgba(225,235,255,${0.34 * f.pale})`; ctx.fill(S); }
    ctx.restore();
    features();
  };

  const features = () => {
    // cheeks / blush
    if (f.blush > 0.01) {
      for (const s of [1, -1]) {
        const c = surf(s * 47, -22);
        if (c.nz > 0.1) place(c, () => {
          ctx.fillStyle = `rgba(232,70,86,${0.5 * f.blush})`;
          ctx.beginPath(); ctx.ellipse(0, 0, 25, 14, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = `rgba(150,30,50,${0.55 * f.blush})`; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
          for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 9 - 3, 5); ctx.lineTo(i * 9 + 3, -5); ctx.stroke(); }
        });
      }
    }
    // forehead worry lines
    if (f.worry > 0.05) {
      const c = surf(0, 40);
      if (c.nz > 0.1) place(c, () => {
        ctx.strokeStyle = env.sh(COL.skin); ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.globalAlpha = clamp(f.worry);
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-26 + i * 2, -6 + i * 9); ctx.quadraticCurveTo(0, -11 + i * 9, 26 - i * 2, -6 + i * 9); ctx.stroke(); }
      });
    }
    // eyes
    if (f.shades < 0.98 || f.shadesY > 2) {
      for (const s of [1, -1]) {
        const c = surf(s * 31, 2);
        if (c.nz > 0.1) {
          if (s === 1) eyeCenter[0] = c.x, eyeCenter[1] = c.y;
          place(c, () => drawEye(ctx, env, s, f, s === 1 ? f.eyeA : f.eyeB, s === 1 ? f.slantA : f.slantB, vis.time));
        }
      }
    }
    // eyebrows
    for (const s of [1, -1]) {
      const c = surf(s * 31, 26);
      if (c.nz > 0.1) place(c, () => drawBrow(ctx, s, f, s === 1 ? 'A' : 'B'));
    }
    // nose shading + nostrils
    {
      const c = surf(0, -15);
      if (c.nz > 0.12) place(c, () => {
        ctx.fillStyle = env.sh(COL.skin);
        ctx.beginPath(); ctx.ellipse(-env.L[0] * -4, 9, 14 + f.nostril * 3, 7, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = env.outline; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-9, 11 - f.nose * 4); ctx.quadraticCurveTo(0, 17 - f.nose * 5, 9, 11 - f.nose * 4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-3, -16); ctx.quadraticCurveTo(-7, -2, -8, 8); ctx.stroke();
        if (f.nose > 0.1) {
          ctx.lineWidth = 3; ctx.globalAlpha = clamp(f.nose);
          ctx.beginPath(); ctx.moveTo(-12, -9); ctx.quadraticCurveTo(0, -14, 12, -9); ctx.stroke();
        }
      });
    }
    // mouth
    const mc = surf(0, -47);
    mouthPos[0] = mc.x; mouthPos[1] = mc.y;
    if (mc.nz > 0.05) place(mc, () => drawMouth(ctx, env, f));
    // anger vein
    if (f.vein > 0.05) {
      const c = surf(64, 30);
      if (c.nz > 0.1) place(c, () => {
        ctx.strokeStyle = '#d9242f'; ctx.lineWidth = 4.2; ctx.lineCap = 'round'; ctx.globalAlpha = clamp(f.vein);
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + 0.4;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 11, Math.sin(a) * 11, 9, a + 2.2, a + 4.2); ctx.stroke();
        }
      });
    }
    // sweat
    if (f.sweat > 0.05) {
      const c = surf(-66, 26);
      if (c.nz > 0.1) place(c, () => {
        for (let i = 0; i < 2; i++) {
          const k = ((vis.time * (0.9 + i * 0.4) + i * 0.5) % 1);
          ctx.globalAlpha = clamp(f.sweat) * (1 - k * k);
          tearDrop(ctx, -4 + i * 15, -16 + k * 66 + i * 12, 0.9);
        }
      });
    }
    // tears (slide down cheek)
    for (const s of [1, -1]) {
      const tv = s === 1 ? f.tearA : f.tearB;
      if (tv > 0.01 || f.streak > 0.02) {
        const c = surf(s * 31, 2);
        if (c.nz > 0.1) place(c, () => {
          const yEnd = 108;
          const e = clamp(tv);
          if (f.streak > 0.02) {
            ctx.strokeStyle = `rgba(190,228,255,${0.6 * f.streak})`; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(s * 2, 24); ctx.quadraticCurveTo(s * 8, 60, s * 4, yEnd - 4); ctx.stroke();
          }
          if (tv > 0.01 && tv < 1.02) {
            const y = 24 + (yEnd - 24) * (e * e * (3 - 2 * e) * 0.6 + e * 0.4);
            const x = s * (2 + 6 * Math.sin(e * 3));
            ctx.strokeStyle = 'rgba(190,228,255,0.55)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(s * 2, 24); ctx.quadraticCurveTo(s * 8, (24 + y) / 2, x, y); ctx.stroke();
            tearDrop(ctx, x, y, 1.15 - 0.25 * e);
          }
        });
      }
    }
  };
  const mouthPos: [number, number] = [hx, hy];

  const chinP = pr([0, -1.04 - jawDrop * 0.4, 0.45]);
  const chin: [number, number] = [chinP.x, chinP.y];

  // ---- order
  if (front) {
    paint(ctx, env, hairMassB, COL.hair, { sd: 14 });
    for (const e of ears) if (e.p.z < 0.05) drawEar(e);
    faceDraw();
    if (f.shades > 0.01) drawShades(ctx, env, f, surf, pr, ears, M);
    for (const e of ears) if (e.p.z >= 0.05) drawEar(e);
    // strands: far-to-near
    const all = [...strands, ...tufts].map((s) => ({ s, z: pr(s.b)[('z') as 'z'] }));
    all.sort((a, b) => a.z - b.z);
    for (const a of all) if (a.z > -0.35) drawStrand(a.s);
  } else {
    faceDraw();
    for (const e of ears) drawEar(e);
    paint(ctx, env, hairMassB, COL.hair, { sd: 14 });
    for (const s of tufts) drawStrand(s);
    // back hair swirl detail
    const sw = pr([0.15, 0.2, -0.98]);
    ctx.strokeStyle = env.sh(COL.hair); ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(sw.x, sw.y, 26, 0.4, 4.3); ctx.stroke();
  }

  // falling tear drops (free fall in screen space after leaving the chin)
  for (const [i, dv] of [f.dropA, f.dropB].entries()) {
    if (dv > 0.5) {
      const s = i === 0 ? 1 : -1;
      ctx.save();
      ctx.globalAlpha = clamp(1 - dv / 420);
      ctx.translate(chin[0] + s * 9, chin[1] + dv);
      tearDrop(ctx, 0, 0, 1.2);
      ctx.restore();
    }
  }
  ctx.restore();
  const tf = (p: [number, number]): [number, number] => [hx + (p[0] - hx) * HK, hy + (p[1] - hy) * HK];
  return { mouth: tf(mouthPos), chin: tf(chin), eye: tf(eyeCenter) };
}

function tearDrop(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.bezierCurveTo(8, -2, 10, 4, 10, 7);
  ctx.arc(0, 7, 10, 0, Math.PI, false);
  ctx.bezierCurveTo(-10, 4, -8, -2, 0, -12);
  ctx.closePath();
  ctx.fillStyle = 'rgba(168,214,255,0.95)';
  ctx.fill();
  ctx.strokeStyle = '#2b4a78'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.ellipse(-3.5, 4, 2.6, 4, 0.3, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawEye(ctx: CanvasRenderingContext2D, env: Env, s: number, f: Pose, open: number, slant: number, time: number) {
  const EW = 22, EH = 27;
  const o = clamp(open, 0, 1.25);
  const sq = f.squint;
  const happy = f.happy;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o < 0.1 || happy > 0.75) {
    // closed lid line (blink / happy arch / squeezed shut)
    ctx.strokeStyle = env.outline; ctx.lineWidth = 6;
    ctx.beginPath();
    const arch = happy > 0.5 ? -15 * happy : 9;
    ctx.moveTo(-EW, 2 + slant * 0.3 * s * -1);
    ctx.quadraticCurveTo(0, 2 + arch, EW, 2 + slant * 0.3 * s);
    ctx.stroke();
    if (f.wet > 0.3) {
      ctx.strokeStyle = `rgba(190,228,255,${0.8 * f.wet})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-EW * 0.7, 10); ctx.quadraticCurveTo(0, 10 + arch, EW * 0.7, 10); ctx.stroke();
    }
    return;
  }
  const open1 = Math.min(o, 1);
  const lidTop = (x: number) => -EH + (1 - open1) * 2 * EH * 0.92 + slant * ((-s * x) / EW) + (1 - happy) * 0 - Math.max(0, o - 1) * 8;
  const lidBot = (x: number) => EH - sq * EH * 0.62 + happy * 0 - Math.abs(x) * 0 ;
  const ellTop = (x: number) => -EH * Math.sqrt(Math.max(0, 1 - (x / EW) ** 2));
  const ellBot = (x: number) => EH * Math.sqrt(Math.max(0, 1 - (x / EW) ** 2));
  const E = new Path2D(); E.ellipse(0, 0, EW, EH, 0, 0, TAU);
  ctx.save();
  ctx.clip(E);
  ctx.fillStyle = '#fbfaf6';
  ctx.fillRect(-EW - 2, -EH - 2, EW * 2 + 4, EH * 2 + 4);
  // iris / pupil
  const ix = clamp(f.lookX, -1, 1) * 8.5, iy = clamp(f.lookY, -1, 1) * 8;
  ctx.fillStyle = '#4a2a17';
  ctx.beginPath(); ctx.arc(ix, iy, 15, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath(); ctx.arc(ix, iy + 4, 11.5, 0.15, Math.PI - 0.15); ctx.fill();
  ctx.fillStyle = '#0a0608';
  ctx.beginPath(); ctx.arc(ix, iy, 7.2 * clamp(f.pupil, 0.35, 1.6), 0, TAU); ctx.fill();
  // catchlights follow the key light direction (upper left)
  const sh = clamp(f.shine, 0, 1.3);
  if (sh > 0.02) {
    ctx.fillStyle = `rgba(255,255,255,${clamp(sh)})`;
    ctx.beginPath(); ctx.arc(ix + env.L[0] * 6.2, iy + env.L[1] * 6.2, 4.8 * sh, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(ix - env.L[0] * 5, iy - env.L[1] * 5 + 2, 2.4 * sh, 0, TAU); ctx.fill();
    if (sh > 1.05) { ctx.beginPath(); ctx.arc(ix - 2, iy + 4, 3.2, 0, TAU); ctx.fill(); }
  }
  // wet shine: tear film pooling on the lower lid
  if (f.wet > 0.02) {
    ctx.fillStyle = `rgba(170,214,255,${0.62 * f.wet})`;
    ctx.beginPath(); ctx.ellipse(0, lidBot(0) - 2, EW, 8 + 6 * f.wet, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.9 * f.wet})`;
    ctx.beginPath(); ctx.ellipse(-8, lidBot(0) - 8, 6, 2.2, -0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(ix + 5, iy + 8, 2.2 + 2 * f.wet, 0, TAU); ctx.fill();
  }
  // lids (skin) – upper & lower
  const skin = env.c(COL.skin);
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-EW - 3, -EH - 6);
  for (let i = 0; i <= 12; i++) { const x = -EW - 3 + ((EW * 2 + 6) * i) / 12; ctx.lineTo(x, lidTop(x)); }
  ctx.lineTo(EW + 3, -EH - 6); ctx.closePath(); ctx.fill();
  if (sq > 0.02) {
    ctx.beginPath();
    ctx.moveTo(-EW - 3, EH + 6);
    for (let i = 0; i <= 12; i++) { const x = -EW - 3 + ((EW * 2 + 6) * i) / 12; ctx.lineTo(x, lidBot(x)); }
    ctx.lineTo(EW + 3, EH + 6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // lid lines
  ctx.strokeStyle = env.outline;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const x = -EW + (EW * 2 * i) / 14;
    const y = Math.max(lidTop(x), ellTop(x));
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // outer corner flick
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(s * EW, Math.max(lidTop(s * EW), ellTop(s * EW)) + 1); ctx.lineTo(s * (EW + 6), lidTop(s * EW) - 4 - (1 - open1) * 2); ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) {
    const x = -EW * 0.92 + (EW * 1.84 * i) / 14;
    const y = Math.min(lidBot(x), ellBot(x));
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  void time;
}

function drawBrow(ctx: CanvasRenderingContext2D, s: number, f: Pose, side: 'A' | 'B') {
  const y = side === 'A' ? f.browAy : f.browBy;
  const a = side === 'A' ? f.browAa : f.browBa;
  const inn = side === 'A' ? f.browAi : f.browBi;
  ctx.save();
  ctx.translate(0, -y);
  ctx.rotate(-s * a * (Math.PI / 180));
  const xi = -s * 27, xo = s * 27;
  const yi = -inn, yo = 0;
  ctx.fillStyle = COL.hair;
  ctx.beginPath();
  ctx.moveTo(xi, yi - 5);
  ctx.quadraticCurveTo(0, -13 + (yi + yo) / 2, xo, yo - 3);
  ctx.lineTo(xo, yo + 2);
  ctx.quadraticCurveTo(0, -1 + (yi + yo) / 2, xi, yi + 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMouth(ctx: CanvasRenderingContext2D, env: Env, f: Pose) {
  const open = clamp(f.mOpen, 0, 1.2);
  const wide = f.mWide;
  const hw = wide >= 0 ? 24 * (1 + 0.38 * wide) : 24 * (1 + 0.58 * wide);
  const yA = -f.smA * 12 + f.press * 1, yB = -f.smB * 12 + f.press * 1;
  const mean = (yA + yB) / 2;
  const avgSm = (f.smA + f.smB) / 2;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (open < 0.06) {
    const ym = mean + 10 * clamp(avgSm, -1, 1) * (1 - f.press * 0.85);
    ctx.strokeStyle = env.outline; ctx.lineWidth = 5.2 + f.press * 1.4;
    ctx.beginPath(); ctx.moveTo(-hw, yB); ctx.quadraticCurveTo(0, ym + (yA + yB) * 0.0, hw, yA); ctx.stroke();
    if (f.bite > 0.1) {
      ctx.fillStyle = '#fbfaf6'; ctx.strokeStyle = env.outline; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-11, ym - 6, 22, 11, 3); ctx.fill(); ctx.stroke();
    }
    // smile creases
    if (avgSm > 0.35) {
      ctx.lineWidth = 3.4; ctx.strokeStyle = env.sh(COL.skin);
      for (const s of [1, -1]) { ctx.beginPath(); ctx.arc(s * (hw + 8), (s === 1 ? yA : yB) - 2, 11, s === 1 ? -0.9 : Math.PI - 2.2, s === 1 ? 0.9 : Math.PI + 0.9, s !== 1); ctx.stroke(); }
    }
    return;
  }
  const openH = 34 * open;
  const yU = mean - 3 - 3 * (1 - open) + (avgSm < 0 ? 3 : 0);
  const yL = mean + openH * 1.8;
  const P = new Path2D();
  P.moveTo(-hw, yB);
  P.quadraticCurveTo(0, yU * 1.2, hw, yA);
  P.quadraticCurveTo(0, yL, -hw, yB);
  P.closePath();
  ctx.save();
  ctx.clip(P);
  ctx.fillStyle = env.c(COL.mouth);
  ctx.fillRect(-hw - 5, -60, hw * 2 + 10, 150);
  if (f.teeth > 0.02 || open > 0.25) {
    const th = 8 + 12 * clamp(f.teeth);
    ctx.fillStyle = '#fbfaf6';
    ctx.beginPath();
    ctx.moveTo(-hw, yB - 6); ctx.lineTo(hw, yA - 6); ctx.lineTo(hw, yA + th * 0.6); ctx.quadraticCurveTo(0, yU * 1.2 + th * 1.3, -hw, yB + th * 0.6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,20,30,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, yU * 1.2 - 2); ctx.lineTo(0, yU * 1.2 + th * 1.2); ctx.stroke();
  }
  ctx.fillStyle = env.c(COL.tongue);
  ctx.beginPath(); ctx.ellipse(0, mean + openH * 1.25, hw * 0.55, 8 + openH * 0.32 + f.tongue * 8, 0, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = env.outline; ctx.lineWidth = 5; ctx.stroke(P);
}

function drawShades(
  ctx: CanvasRenderingContext2D, env: Env, f: Pose,
  surf: (lon: number, lat: number) => { x: number; y: number; nx: number; ny: number; nz: number },
  pr: (p: V3) => Proj,
  ears: { s: number; p: Proj; nz: number }[], M: M3,
) {
  const mid = surf(0, 0);
  const rollA = Math.atan2(M[1], M[4]);
  const lift = f.shadesY;
  const a = clamp(f.shades);
  ctx.save();
  ctx.globalAlpha = a;
  // temple arms to the ears
  for (const e of ears) {
    const s = surf(e.s * 31, 0);
    if (s.nz > -0.4) {
      ctx.strokeStyle = env.outline; ctx.lineWidth = 7; ctx.lineCap = 'round';
      const lx = s.x + (e.s * 31) * 0, ly = s.y - lift;
      ctx.beginPath(); ctx.moveTo(lx + e.s * 6, ly - 2); ctx.lineTo(e.p.x, e.p.y - 8 - lift); ctx.stroke();
    }
  }
  for (const s of [1, -1]) {
    const c = surf(s * 31, -1);
    if (c.nz < 0.08) continue;
    ctx.save();
    ctx.translate(c.x, c.y - lift);
    const d = Math.atan2(-c.ny, c.nx);
    const k = clamp(c.nz, 0.22, 1);
    ctx.rotate(d); ctx.scale(k, 1); ctx.rotate(-d);
    ctx.rotate(rollA + (lift > 1 ? Math.sin(lift * 0.02) * 0.3 : 0));
    const lens = polyB([[-35, -22], [35, -24], [34, 6], [18, 24], [-18, 24], [-35, 8]], true);
    paint(ctx, env, lens, COL.lens, { sd: 4, ow: 5, shadowHex: '#1d1a30', rim: false });
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath(); ctx.moveTo(-24, -14); ctx.lineTo(-10, -14); ctx.lineTo(-22, 8); ctx.lineTo(-30, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(1, -14); ctx.lineTo(-11, 8); ctx.lineTo(-16, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // bridge
  const b1 = surf(-6, -1), b2 = surf(6, -1);
  if (b1.nz > 0.3) {
    ctx.strokeStyle = env.outline; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b1.x, b1.y - lift - 8); ctx.lineTo(b2.x, b2.y - lift - 8); ctx.stroke();
  }
  // "ting" flare when the glasses land
  if (f.flare > 0.02) {
    const c = surf(-31, -10);
    ctx.translate(c.x - 6, c.y - 8 - lift);
    ctx.fillStyle = `rgba(255,255,255,${clamp(f.flare)})`;
    const L = 46 * f.flare;
    ctx.beginPath();
    ctx.moveTo(0, -L); ctx.quadraticCurveTo(4, -4, L, 0); ctx.quadraticCurveTo(4, 4, 0, L);
    ctx.quadraticCurveTo(-4, 4, -L, 0); ctx.quadraticCurveTo(-4, -4, 0, -L); ctx.fill();
  }
  ctx.restore();
  void mid; void lerp;
}
