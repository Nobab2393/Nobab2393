/* 2D cel-shaded jointed character rig (procedural, IK limbs, expressive face) */

export type Pose = {
  x: number; crouch: number; hop: number; lean: number; turn: number; face: number;
  headTilt: number; headNod: number; headTurn: number;
  hlx: number; hly: number; hrx: number; hry: number;
  fistL: number; fistR: number; spreadL: number; spreadR: number;
  flx: number; fll: number; frx: number; frl: number;
  shake: number; breath: number;
  browL: number; browR: number; browTilt: number;
  eyeL: number; eyeR: number; pupX: number; pupY: number; pupS: number;
  shine: number; wet: number; squint: number;
  mOpen: number; mWide: number; mSmile: number; mSkew: number; mTeeth: number; tremble: number;
  blush: number; pale: number; sweat: number; tear: number; anger: number;
  zip: number; pinch: number; beltLoose: number; sway: number;
};

export const DEFAULT_POSE: Pose = {
  x: 540, crouch: 0, hop: 0, lean: 0, turn: 0, face: 0,
  headTilt: 0, headNod: 0, headTurn: 0,
  hlx: -96, hly: 26, hrx: 96, hry: 26,
  fistL: 0.2, fistR: 0.2, spreadL: 0.2, spreadR: 0.2,
  flx: -40, fll: 0, frx: 40, frl: 0,
  shake: 0, breath: 1,
  browL: 0, browR: 0, browTilt: 0,
  eyeL: 1, eyeR: 1, pupX: 0, pupY: 0, pupS: 1,
  shine: 1, wet: 0, squint: 0,
  mOpen: 0, mWide: 0, mSmile: 0.05, mSkew: 0, mTeeth: 0, tremble: 0,
  blush: 0, pale: 0, sweat: 0, tear: 0, anger: 0,
  zip: 0, pinch: 0, beltLoose: 0, sway: 0,
};

export const POSE_KEYS = Object.keys(DEFAULT_POSE) as (keyof Pose)[];

const OUT = '#1a1022';
const COL = {
  skin: '#e2a468', skinSh: '#c07d48',
  hair: '#1f1b2e', hairSh: '#0c0a16',
  shirt: '#1fa8a2', shirtSh: '#127a7c',
  pants: '#2e4f98', pantsSh: '#1d3669',
  belt: '#7a4521', beltSh: '#4e2a12',
  gold: '#f0c84a', goldSh: '#c39a2a',
  shoe: '#f4f1ea', shoeSh: '#c9c3b6', sole: '#d8403a',
};
export const CHAR_COLORS = COL;

const THIGH = 118, SHIN = 118, UPPER = 104, FORE = 98;
const LIGHT: [number, number] = [-7, -5]; // main light from upper-left -> shade falls right/down

function mixHex(a: string, b: string, k: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const r = pa.map((v, i) => Math.round(v + (pb[i] - v) * k));
  return `rgb(${r[0]},${r[1]},${r[2]})`;
}

export type C = CanvasRenderingContext2D;
export type PathFn = (c: C) => void;

/** cel fill: flat base + ONE hard-edged shadow shape (opposite the light), then outline */
export function cel(c: C, path: PathFn, base: string, shade: string | null, lw = 5, off: [number, number] = LIGHT) {
  c.beginPath(); path(c);
  c.fillStyle = shade ?? base; c.fill();
  if (shade) {
    c.save();
    c.beginPath(); path(c); c.clip();
    c.translate(off[0], off[1]);
    c.beginPath(); path(c); c.fillStyle = base; c.fill();
    c.restore();
  }
  if (lw > 0) {
    c.beginPath(); path(c);
    c.lineWidth = lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
  }
}

export function capsule(ax: number, ay: number, bx: number, by: number, r: number): PathFn {
  return (c) => {
    const a = Math.atan2(by - ay, bx - ax);
    c.arc(ax, ay, r, a + Math.PI / 2, a + Math.PI * 1.5);
    c.arc(bx, by, r, a - Math.PI / 2, a + Math.PI / 2);
    c.closePath();
  };
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, rot = 0): PathFn {
  return (c) => { c.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2); };
}

/** two-bone IK. Returns joint (elbow/knee). Target is clamped so limb length never stretches */
function ik(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, pref: [number, number]) {
  let dx = tx - ax, dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const maxD = (l1 + l2) * 0.998;
  if (d > maxD) { dx *= maxD / d; dy *= maxD / d; d = maxD; }
  if (d < 1) d = 1;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d, uy = dy / d;
  const mx = ax + ux * a, my = ay + uy * a;
  let nx = -uy, ny = ux;
  if (nx * pref[0] + ny * pref[1] < 0) { nx = -nx; ny = -ny; }
  return { jx: mx + nx * h, jy: my + ny * h, ex: ax + dx, ey: ay + dy };
}

export class Rig {
  hairX = 0; hairV = 0; hemX = 0; hemV = 0; beltA = 0; beltV = 0;
  pHX = 0; pHY = 0; pVX = 0; pVY = 0; init = false;

  private spring(dt: number, ax: number) {
    const sub = 3, h = dt / sub;
    for (let i = 0; i < sub; i++) {
      this.hairV += (-90 * this.hairX - 7 * this.hairV - ax * 0.05) * h;
      this.hairX += this.hairV * h;
      this.hemV += (-60 * this.hemX - 6 * this.hemV - ax * 0.03) * h;
      this.hemX += this.hemV * h;
      this.beltV += (-70 * this.beltA - 5 * this.beltV - ax * 0.02) * h;
      this.beltA += this.beltV * h;
    }
    this.hairX = Math.max(-1.2, Math.min(1.2, this.hairX));
    this.hemX = Math.max(-1, Math.min(1, this.hemX));
    this.beltA = Math.max(-1, Math.min(1, this.beltA));
  }

  draw(
    c: C, P: Pose,
    o: { sc: number; ground: number; t: number; dt?: number; view?: 'front' | 'side' | 'back'; hook?: () => void; shadow?: boolean },
  ) {
    const { sc, ground, t } = o;
    const view = o.view ?? 'front';
    const dt = Math.min(0.05, Math.max(0.001, o.dt ?? 1 / 60));
    const back = view === 'back';
    const turn = view === 'side' ? 0.92 : P.turn;
    const headTurn = view === 'side' ? 0.95 : P.headTurn;

    const br = (Math.sin(t * 1.9) * 0.5 + 0.5) * P.breath; // breathing 0..1
    const shk = P.shake;
    const jx = Math.sin(t * 41) * shk * 2.2, jy = Math.sin(t * 53 + 1) * shk * 1.2;
    const hipY = -(250 - P.crouch) - P.hop + jy;
    const hipX = jx + P.sway;

    const cl = Math.cos(P.lean), sl = Math.sin(P.lean);
    const tsx = 1 - 0.55 * Math.abs(turn);
    const T = (px: number, py: number): [number, number] => {
      const x = px * tsx * (1 + br * 0.012) + turn * 8;
      let y = py;
      if (py < -60) y -= br * 4.5 * Math.min(1, (-py - 60) / 100);
      return [hipX + x * cl - y * sl, hipY + x * sl + y * cl];
    };

    const skin = mixHex(COL.skin, '#e9e0c4', P.pale * 0.75);
    const skinSh = mixHex(COL.skinSh, '#c9bd98', P.pale * 0.75);

    c.save();
    c.translate(P.x, ground);
    c.scale(sc, sc);

    // ---- IK legs ----
    const fl = P.face || 0;
    const legs = ([-1, 1] as const).map((s) => {
      const hx = hipX + s * 36, hy = hipY + 4;
      const fx = s < 0 ? P.flx : P.frx, lift = s < 0 ? P.fll : P.frl;
      const k = ik(hx, hy, fx, -16 - lift - P.hop, THIGH, SHIN, [fl * 1 + s * 0.45, 0.0]);
      return { hx, hy, fx, lift, ...k };
    });

    // ---- ground shadows (cast right = away from light) + contact shadows ----
    if (o.shadow !== false) {
      const hf = Math.min(1, P.hop / 140);
      c.fillStyle = `rgba(25,18,45,${0.26 - hf * 0.12})`;
      c.beginPath();
      c.ellipse(70 * (1 - hf * 0.3) + P.lean * 120, 8, 150 * (1 - hf * 0.35), 20 * (1 - hf * 0.3), 0, 0, Math.PI * 2);
      c.fill();
      for (const L of legs) {
        const k = Math.max(0, 1 - L.lift / 40) * (1 - hf);
        c.fillStyle = `rgba(20,12,40,${0.55 * k})`;
        c.beginPath(); c.ellipse(L.ex + fl * 12, 5, 42 * (0.6 + 0.4 * k), 9 * (0.6 + 0.4 * k), 0, 0, Math.PI * 2); c.fill();
      }
    }

    // ---- secondary motion (driven by head velocity) ----
    const [hx0, hy0] = T(0, -185);
    const hwx = P.x + hx0 * sc, hwy = hy0 * sc;
    if (!this.init) { this.pHX = hwx; this.pHY = hwy; this.init = true; }
    const vx = (hwx - this.pHX) / dt, vy = (hwy - this.pHY) / dt;
    const axl = (vx - this.pVX) / dt;
    this.pHX = hwx; this.pHY = hwy; this.pVX = vx; this.pVY = vy;
    this.spring(dt, Math.max(-4000, Math.min(4000, axl)) * 0.02);

    // ---- legs (pants) + shoes ----
    for (const L of legs) {
      cel(c, capsule(L.hx, L.hy, L.jx, L.jy, 31), COL.pants, COL.pantsSh, 5);
      cel(c, capsule(L.jx, L.jy, L.ex, L.ey, 26), COL.pants, COL.pantsSh, 5);
      cel(c, ellipse(L.jx, L.jy, 22, 22), COL.pants, COL.pantsSh, 0);
      const cx = L.ex + fl * 14, cy = L.ey + 15;
      const shoe: PathFn = ellipse(cx, cy, 40 + Math.abs(fl) * 4, 19);
      cel(c, shoe, COL.shoe, COL.shoeSh, 5);
      c.save(); c.beginPath(); shoe(c); c.clip();
      c.fillStyle = COL.sole; c.fillRect(cx - 60, cy + 9, 120, 20);
      c.restore();
      c.beginPath(); shoe(c); c.lineWidth = 5; c.strokeStyle = OUT; c.stroke();
    }

    // ---- pelvis / pants ----
    const pelvis: PathFn = (cc) => {
      cc.moveTo(hipX - 66, hipY - 34);
      cc.lineTo(hipX + 66, hipY - 34);
      cc.lineTo(hipX + 64, hipY + 24);
      cc.quadraticCurveTo(hipX, hipY + 62, hipX - 64, hipY + 24);
      cc.closePath();
    };
    cel(c, pelvis, COL.pants, COL.pantsSh, 5);

    if (!back) {
      const tabY = hipY + 42 - 72 * P.zip; // zip 0 -> bottom (open), 1 -> top (closed)
      const seamTop = hipY - 30;
      if (P.zip < 0.985) {
        c.beginPath();
        c.moveTo(hipX, tabY); c.lineTo(hipX - 7, hipY + 46); c.lineTo(hipX + 7, hipY + 46); c.closePath();
        c.fillStyle = '#141a35'; c.fill();
        c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
      }
      c.beginPath(); c.moveTo(hipX, seamTop); c.lineTo(hipX, tabY);
      c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke();
      cel(c, (cc) => cc.roundRect(hipX - 6, tabY - 4, 12, 15, 3), COL.gold, COL.goldSh, 3);
      if (P.pinch > 0.01) {
        const pu = Math.sin(t * 14) * 0.5 + 0.5;
        c.fillStyle = `rgba(226,70,80,${Math.min(1, P.pinch)})`;
        c.beginPath(); c.ellipse(hipX + 8, tabY + 3, 7 + pu * 2, 5, 0.3, 0, Math.PI * 2); c.fill();
        c.strokeStyle = `rgba(26,16,34,${P.pinch})`; c.lineWidth = 4; c.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          const a = -0.5 - i * 0.55 + Math.sin(t * 20 + i) * 0.1, r1 = 20 + pu * 4, r2 = r1 + 14;
          c.beginPath(); c.moveTo(hipX + Math.cos(a) * r1 + 6, tabY + Math.sin(a) * r1); c.lineTo(hipX + Math.cos(a) * r2 + 6, tabY + Math.sin(a) * r2); c.stroke();
        }
      }
    }

    // ---- torso (tucked shirt) ----
    const torso: PathFn = (cc) => {
      const p = (x: number, y: number) => T(x, y);
      let q = p(-40, -184); cc.moveTo(q[0], q[1]);
      let a = p(-90, -184), b = p(-90, -140); cc.quadraticCurveTo(a[0], a[1], b[0], b[1]);
      q = p(-72, -52); cc.lineTo(q[0], q[1]);
      q = p(72, -52); cc.lineTo(q[0], q[1]);
      q = p(90, -140); cc.lineTo(q[0], q[1]);
      a = p(90, -184); b = p(40, -184); cc.quadraticCurveTo(a[0], a[1], b[0], b[1]);
      a = p(0, -176); b = p(-40, -184); cc.quadraticCurveTo(a[0], a[1], b[0], b[1]);
      cc.closePath();
    };
    {
      const [nx, ny] = T(0, -170);
      cel(c, capsule(nx, ny, nx, ny - 34, 23), skin, skinSh, 5);
    }
    cel(c, torso, COL.shirt, COL.shirtSh, 5);
    // belt
    {
      const bl = P.beltLoose;
      const belt = (x0: number, x1: number): PathFn => (cc) => {
        const a = T(x0, -52), b = T(x1, -52), d = T(x1, -28), e = T(x0, -28);
        cc.moveTo(a[0], a[1]); cc.lineTo(b[0], b[1]); cc.lineTo(d[0], d[1]); cc.lineTo(e[0], e[1]); cc.closePath();
      };
      if (bl < 0.5) {
        cel(c, belt(-72, 72), COL.belt, COL.beltSh, 4);
        if (!back) {
          cel(c, belt(-15, 15), COL.gold, COL.goldSh, 4);
          const m = T(0, -40); c.fillStyle = OUT; c.fillRect(m[0] - 5, m[1] - 6, 10, 12);
        }
      } else {
        cel(c, belt(-72, -14), COL.belt, COL.beltSh, 4);
        cel(c, belt(14, 72), COL.belt, COL.beltSh, 4);
        for (const s of [-1, 1]) {
          const [ax, ay] = T(s * 14, -30);
          c.save(); c.translate(ax, ay); c.rotate(this.beltA * 0.8 + s * 0.1 + Math.sin(t * 9 + s) * 0.07);
          cel(c, (cc) => cc.roundRect(-9, 0, 18, 78, 5), s < 0 ? COL.gold : COL.belt, s < 0 ? COL.goldSh : COL.beltSh, 4);
          c.restore();
        }
      }
    }
    if (!back) {
      const l = T(-26, -184), m = T(0, -148), r = T(26, -184);
      c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(m[0], m[1]); c.lineTo(r[0], r[1]); c.closePath();
      c.fillStyle = skinSh; c.fill(); c.lineWidth = 4; c.strokeStyle = OUT; c.stroke();
      c.strokeStyle = '#d7f3ef'; c.lineWidth = 6; c.lineCap = 'round';
      const s1 = T(-72, -112), s2 = T(72, -112);
      c.globalAlpha = 0.55; c.beginPath(); c.moveTo(s1[0], s1[1]); c.lineTo(s2[0], s2[1]); c.stroke(); c.globalAlpha = 1;
      const f1 = T(30 + this.hemX * 6, -110), f2 = T(58, -70), f3 = T(70, -54), f4 = T(40 + this.hemX * 8, -54);
      c.beginPath(); c.moveTo(f1[0], f1[1]); c.lineTo(f2[0], f2[1]); c.lineTo(f3[0], f3[1]); c.lineTo(f4[0], f4[1]); c.closePath();
      c.fillStyle = COL.shirtSh; c.fill();
    }

    // ---- arms (IK) ----
    const arms = ([-1, 1] as const).map((s) => {
      const [sx, sy] = T(s * 80, -160);
      const tx = hipX + (s < 0 ? P.hlx : P.hrx), ty = hipY + (s < 0 ? P.hly : P.hry);
      const k = ik(sx, sy, tx, ty, UPPER, FORE, [s * 0.8, 1]);
      return { s, sx, sy, ...k };
    });
    for (const A of arms) {
      cel(c, capsule(A.jx, A.jy, A.ex, A.ey, 21), skin, skinSh, 5);
      cel(c, capsule(A.sx, A.sy, A.jx, A.jy, 25), skin, skinSh, 5);
      const mx = A.sx + (A.jx - A.sx) * 0.62, my = A.sy + (A.jy - A.sy) * 0.62;
      cel(c, capsule(A.sx, A.sy, mx, my, 29), COL.shirt, COL.shirtSh, 5);
      cel(c, ellipse(A.sx, A.sy, 30, 30), COL.shirt, COL.shirtSh, 0);
    }

    // ---- head ----
    {
      const [nx, ny] = T(0, -178);
      c.save();
      c.translate(nx, ny + P.headNod);
      c.rotate(P.headTilt + P.lean * 0.4);
      c.translate(0, -96);
      this.drawHead(c, P, { t, skin, skinSh, view, headTurn, back });
      c.restore();
    }

    o.hook?.();

    // ---- hands (last: they grip bars, touch face, hover) ----
    for (const A of arms) {
      const ang = Math.atan2(A.ey - A.jy, A.ex - A.jx);
      drawHand(c, A.ex + Math.cos(ang) * 8, A.ey + Math.sin(ang) * 8, ang, A.s < 0 ? P.fistL : P.fistR, A.s < 0 ? P.spreadL : P.spreadR, A.s < 0, skin, skinSh);
    }
    c.restore();
  }

  drawHead(
    c: C, P: Pose,
    o: { t: number; skin: string; skinSh: string; view: string; headTurn: number; back: boolean },
  ) {
    const { t, skin, skinSh, back } = o;
    const ht = o.headTurn;
    const fxs = ht * 36;
    const sx = 1 - 0.26 * Math.abs(ht);
    const trem = P.tremble;

    const headPath: PathFn = (cc) => {
      cc.moveTo(-92, -10);
      cc.bezierCurveTo(-92, -70, -52, -98, 0, -98);
      cc.bezierCurveTo(52, -98, 92, -70, 92, -10);
      cc.bezierCurveTo(92, 52, 52, 98, 0, 98);
      cc.bezierCurveTo(-52, 98, -92, 52, -92, -10);
      cc.closePath();
    };
    for (const s of [-1, 1]) {
      if (Math.abs(ht) > 0.55 && Math.sign(ht) === -s) continue;
      cel(c, ellipse(s * 92 + ht * 8, 8, 17, 23), skin, skinSh, 5);
    }
    cel(c, headPath, skin, skinSh, 6);

    if (!back) {
      if (Math.abs(ht) > 0.6) {
        const s = Math.sign(ht);
        cel(c, (cc) => { cc.moveTo(s * 86, 6); cc.lineTo(s * 116, 34); cc.lineTo(s * 86, 40); cc.closePath(); }, skin, skinSh, 5);
      }
      if (P.blush > 0.02) {
        c.fillStyle = `rgba(240,90,100,${Math.min(0.75, P.blush * 0.75)})`;
        for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 56 * sx + fxs, 34, 22, 13, 0, 0, Math.PI * 2); c.fill(); }
      }
      if (P.squint > 0.2 || P.mSmile > 0.5) {
        c.fillStyle = 'rgba(160,90,50,0.35)';
        const k = Math.max(P.squint, P.mSmile - 0.4);
        c.beginPath(); c.ellipse(46 * sx + fxs, 22, 20, 7 * k + 2, -0.2, 0, Math.PI * 2); c.fill();
      }

      // ---- eyes ----
      const eyeScale = (sg: number) => 1 - 0.42 * Math.max(0, ht * sg) - 0.08 * Math.abs(ht);
      const drawEye = (sg: number, open: number) => {
        const cx = sg * 38 * sx + fxs, cy = -4;
        const es = eyeScale(sg);
        const inn = -sg;
        const rx = 26 * es * (open > 1 ? 1.08 : 1), ry = 30 * (open > 1 ? open : 1);
        const oc = Math.max(0, Math.min(1, open));
        const topCut = -ry + (1 - oc) * (ry * 2 + 4) - P.squint * 8;
        const slope = P.browTilt * 9;
        const yOuter = topCut + slope, yInner = topCut - slope;
        const botCut = ry + 6 - P.squint * 18;
        c.save();
        c.translate(cx, cy);
        const lidClip = () => {
          c.beginPath();
          c.moveTo(-inn * 60, yOuter); c.lineTo(inn * 60, yInner); c.lineTo(inn * 60, botCut); c.lineTo(-inn * 60, botCut); c.closePath();
        };
        if (oc > 0.04) {
          c.save();
          c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.clip();
          lidClip(); c.clip();
          c.fillStyle = '#fffdf6'; c.fillRect(-60, -60, 120, 120);
          const px = P.pupX * 11 * es + ht * 6, py = P.pupY * 11;
          c.fillStyle = '#2a1b14'; c.beginPath(); c.arc(px, py, 17 * Math.max(0.55, P.pupS * 0.9 + 0.1), 0, Math.PI * 2); c.fill();
          c.fillStyle = '#0a0608'; c.beginPath(); c.arc(px, py, 9.5 * P.pupS, 0, Math.PI * 2); c.fill();
          c.fillStyle = `rgba(255,255,255,${Math.min(1, P.shine)})`;
          c.beginPath(); c.arc(px - 6, py - 7, 5.2, 0, Math.PI * 2); c.fill();
          c.beginPath(); c.arc(px + 5, py + 6, 2.4, 0, Math.PI * 2); c.fill();
          if (P.wet > 0.05) {
            c.fillStyle = `rgba(150,215,255,${Math.min(0.85, P.wet)})`;
            c.beginPath(); c.ellipse(0, ry - 8 - P.squint * 18, rx * 0.95, 6 + P.wet * 6, 0, 0, Math.PI * 2); c.fill();
          }
          c.restore();
        }
        c.lineCap = 'round'; c.strokeStyle = OUT;
        if (oc > 0.04) {
          c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.clip();
          lidClip(); c.lineWidth = 5; c.stroke();
          c.restore();
        }
        c.lineWidth = 7;
        c.beginPath();
        const ly0 = Math.min(yOuter, ry - 6), ly1 = Math.min(yInner, ry - 6);
        c.moveTo(-inn * rx * 0.98, ly0 * 0.92); c.quadraticCurveTo(0, (ly0 + ly1) / 2 - 3 + (oc < 0.1 ? 6 : 0), inn * rx * 0.98, ly1 * 0.92); c.stroke();
        c.restore();
      };
      drawEye(-1, P.eyeL);
      drawEye(1, P.eyeR);

      // nose
      c.strokeStyle = '#8a4e28'; c.lineWidth = 5; c.lineCap = 'round';
      const nx = fxs * 1.3;
      c.beginPath(); c.moveTo(nx - 3, 14); c.quadraticCurveTo(nx - 9, 34, nx + 4, 36); c.stroke();

      // ---- mouth ----
      const mx = fxs * 1.2 + P.mSkew * 6;
      const W = Math.max(14, (30 + 12 * P.mWide + 14 * Math.max(P.mSmile, 0)) * sx) + Math.sin(t * 43) * trem * 1.6;
      const H = Math.max(0, P.mOpen) * 52;
      const cY = 58 - P.mSmile * 15;
      const cyL = cY + P.mSkew * 5 + Math.sin(t * 37) * trem * 2.4, cyR = cY - P.mSkew * 8 + Math.sin(t * 31 + 2) * trem * 2.4;
      const topM = 58 + P.mSmile * 8 - H * 0.08;
      const botM = topM + H * 1.05;
      const cAvg = (cyL + cyR) / 2;
      const xl = mx - W, xr = mx + W;
      const mouth: PathFn = (cc) => {
        cc.moveTo(xl, cyL);
        cc.quadraticCurveTo(mx, 2 * topM - cAvg, xr, cyR);
        if (H > 2.5) cc.quadraticCurveTo(mx, 2 * botM - cAvg, xl, cyL);
        else cc.quadraticCurveTo(mx, 2 * topM - cAvg + 0.1, xl, cyL);
        cc.closePath();
      };
      if (H > 2.5) {
        c.beginPath(); mouth(c); c.fillStyle = '#6b1c2a'; c.fill();
        c.save(); c.beginPath(); mouth(c); c.clip();
        if (P.mTeeth > 0.05) {
          c.fillStyle = '#fffdf4'; c.fillRect(xl - 5, topM - 6, W * 2 + 10, 8 + P.mTeeth * 14);
          c.fillStyle = 'rgba(26,16,34,0.5)'; c.fillRect(mx - 1, topM, 2, 20);
        }
        c.fillStyle = '#e8737f'; c.beginPath(); c.ellipse(mx, botM - 2, W * 0.55, Math.max(3, H * 0.28), 0, 0, Math.PI * 2); c.fill();
        c.restore();
        c.beginPath(); mouth(c); c.lineWidth = 5.5; c.strokeStyle = OUT; c.lineJoin = 'round'; c.stroke();
      } else if (P.mTeeth > 0.3) {
        const g: PathFn = (cc) => {
          cc.moveTo(xl, cyL); cc.quadraticCurveTo(mx, 2 * topM - cAvg, xr, cyR);
          cc.lineTo(xr - 3, cyR + 15); cc.quadraticCurveTo(mx, 2 * topM - cAvg + 28, xl + 3, cyL + 15); cc.closePath();
        };
        c.beginPath(); g(c); c.fillStyle = '#fffdf4'; c.fill();
        c.save(); c.beginPath(); g(c); c.clip(); c.strokeStyle = 'rgba(26,16,34,0.55)'; c.lineWidth = 2.5;
        for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(mx + i * 9, topM - 10); c.lineTo(mx + i * 9, topM + 40); c.stroke(); }
        c.beginPath(); c.moveTo(xl, cyL + 9); c.lineTo(xr, cyR + 9); c.stroke();
        c.restore();
        c.beginPath(); g(c); c.lineWidth = 5.5; c.strokeStyle = OUT; c.stroke();
      } else {
        c.beginPath(); mouth(c); c.lineWidth = 6.5; c.strokeStyle = OUT; c.lineCap = 'round'; c.stroke();
      }
    }

    // ---- hair (cel: base + one shadow shape), with bouncing tuft ----
    const hs = ht * 6;
    const hair: PathFn = (cc) => {
      cc.moveTo(-100 + hs, -4);
      cc.bezierCurveTo(-116 + hs, -84, -60 + hs, -124, 0 + hs, -124);
      cc.bezierCurveTo(60 + hs, -124, 116 + hs, -84, 100 + hs, -4);
      if (back) {
        cc.bezierCurveTo(100 + hs, 60, 60 + hs, 92, 0 + hs, 94);
        cc.bezierCurveTo(-60 + hs, 92, -100 + hs, 60, -100 + hs, -4);
      } else {
        const pts: [number, number][] = [[86, -50], [68, -74], [46, -62], [20, -94], [-6, -72], [-32, -96], [-58, -70], [-86, -72]];
        for (const [x, y] of pts) cc.lineTo(x + hs, y);
        cc.lineTo(-100 + hs, -4);
      }
      cc.closePath();
    };
    cel(c, hair, COL.hair, COL.hairSh, 6);
    c.fillStyle = 'rgba(120,130,200,0.35)';
    c.beginPath(); c.moveTo(-60 + hs, -100); c.quadraticCurveTo(-20 + hs, -116, 20 + hs, -108); c.lineTo(14 + hs, -100); c.quadraticCurveTo(-20 + hs, -106, -52 + hs, -92); c.closePath(); c.fill();
    c.save(); c.translate(-6 + hs, -118); c.rotate(this.hairX * 0.9 + Math.sin(t * 2.3) * 0.03);
    cel(c, (cc) => { cc.moveTo(-14, 6); cc.quadraticCurveTo(-8, -34, 22, -46); cc.quadraticCurveTo(8, -22, 16, 6); cc.closePath(); }, COL.hair, COL.hairSh, 5);
    c.restore();

    if (!back) {
      c.lineCap = 'round'; c.strokeStyle = '#17121f';
      const browFor = (sg: number, raise: number) => {
        const cx = sg * 38 * sx + fxs;
        const innerX = cx - sg * 22 * sx, outerX = cx + sg * 32 * sx;
        const jit = Math.sin(t * 36 + sg) * trem * 2.2;
        const rA = raise * 17;
        const innerY = -46 - rA - P.browTilt * 14 + jit;
        const outerY = -48 - rA + P.browTilt * 7 + jit;
        const mid = (innerY + outerY) / 2 - 7 + Math.max(0, -P.browTilt) * 7;
        c.lineWidth = 11 - Math.max(0, -P.browTilt) * 2;
        c.beginPath(); c.moveTo(innerX, innerY); c.quadraticCurveTo((innerX + outerX) / 2, mid, outerX, outerY); c.stroke();
      };
      browFor(-1, P.browL); browFor(1, P.browR);

      if (P.anger > 0.05) {
        c.strokeStyle = `rgba(230,40,50,${Math.min(1, P.anger)})`; c.lineWidth = 7;
        const ax = 70, ay = -100, k = 1 + Math.sin(t * 12) * 0.1 * P.anger;
        for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          c.beginPath(); c.arc(ax + dx * 12 * k, ay + dy * 12 * k, 12 * k, Math.atan2(-dy, -dx) - 0.9, Math.atan2(-dy, -dx) + 0.9); c.stroke();
        }
      }

      const drop = (x: number, y: number, s: number, col: string) => {
        c.fillStyle = col; c.strokeStyle = OUT; c.lineWidth = 3;
        c.beginPath(); c.moveTo(x, y - 12 * s); c.quadraticCurveTo(x + 9 * s, y + 2 * s, x, y + 9 * s); c.quadraticCurveTo(x - 9 * s, y + 2 * s, x, y - 12 * s); c.fill(); c.stroke();
      };
      if (P.sweat > 0.04) {
        const n = Math.min(4, Math.ceil(P.sweat * 4));
        for (let i = 0; i < n; i++) {
          const ph = (t * 0.55 + i * 0.29) % 1;
          const x = (i % 2 ? 1 : -1) * (78 - i * 4) + ((i % 2 ? 1 : -1) * ph * 6);
          const y = -80 + i * 14 + ph * ph * 120;
          c.globalAlpha = Math.min(1, P.sweat * 1.4) * (1 - ph * ph);
          drop(x, y, 0.8 + P.sweat * 0.5, '#9fd8ff');
          c.globalAlpha = 1;
        }
      }
      if (P.tear > 0.04) {
        for (const sg of [-1, 1]) {
          const cx = sg * 38 * sx + fxs + sg * 8;
          for (let i = 0; i < 2; i++) {
            const ph = (t * 0.42 + i * 0.5 + (sg > 0 ? 0.13 : 0)) % 1;
            const y = 24 + ph * ph * 110;
            const x = cx + sg * ph * 8;
            c.globalAlpha = Math.min(1, P.tear * 1.5) * (1 - ph * 0.3);
            c.fillStyle = '#bfe8ff'; c.strokeStyle = 'rgba(26,16,34,0.7)'; c.lineWidth = 2.5;
            c.beginPath(); c.ellipse(x, y, 6, 6 + ph * 8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
            c.globalAlpha = 1;
          }
        }
      }
    }
  }
}

function drawHand(c: C, x: number, y: number, ang: number, fist: number, spread: number, isLeft: boolean, skin: string, skinSh: string) {
  c.save();
  c.translate(x, y); c.rotate(ang);
  const th = isLeft ? -1 : 1;
  if (fist > 0.5) {
    cel(c, ellipse(14, 0, 24, 22), skin, skinSh, 5);
    c.strokeStyle = OUT; c.lineWidth = 3.5; c.lineCap = 'round';
    for (const yy of [-12, -4, 4, 12]) { c.beginPath(); c.moveTo(30, yy - 2); c.lineTo(36, yy); c.stroke(); }
    cel(c, capsule(10, th * 14, 32, th * 2, 8.5), skin, skinSh, 4);
  } else {
    const len = [26, 32, 30, 23];
    const offs = [-13, -4.5, 4.5, 13];
    const sp = [-0.5, -0.17, 0.17, 0.5];
    for (let i = 0; i < 4; i++) {
      const a = sp[i] * (0.25 + spread * 0.9);
      const l = len[i] * (1 - fist * 0.9);
      cel(c, capsule(26, offs[i], 26 + Math.cos(a) * l, offs[i] + Math.sin(a) * l, 7.2), skin, skinSh, 4);
    }
    cel(c, ellipse(14, 0, 22, 20), skin, skinSh, 5);
    const ta = th * (0.75 + spread * 0.4);
    cel(c, capsule(10, th * 14, 10 + Math.cos(ta) * 26, th * 14 + Math.sin(ta) * 26, 8), skin, skinSh, 4);
    c.beginPath(); c.ellipse(14, 0, 19, 17, 0, 0, Math.PI * 2); c.fillStyle = skin; c.fill();
  }
  c.restore();
}

/** Head-only draw for face-state tiles in the character sheet */
export function drawHeadTile(rig: Rig, c: C, P: Pose, cx: number, cy: number, sc: number, t: number) {
  c.save();
  c.translate(cx, cy); c.scale(sc, sc);
  const skin = mixHex(COL.skin, '#e9e0c4', P.pale * 0.75);
  const skinSh = mixHex(COL.skinSh, '#c9bd98', P.pale * 0.75);
  rig.drawHead(c, P, { t, skin, skinSh, view: 'front', headTurn: P.headTurn, back: false });
  c.restore();
}
