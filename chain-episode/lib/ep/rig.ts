// Jointed character rig: 3D skeleton (FK + two-bone IK) projected to flat cel-shaded 2D shapes.
import { V3, add, mul, rot3, rotX, ik2, vlerp, clamp, lerp, TAU } from './math';
import { cel, drawHead, FaceP, S2, setSil, OUTLINE } from './face';

type Ctx = CanvasRenderingContext2D;

export const PH = 214, ANK = 16, THIGH = 105, SHIN = 105, HIPW = 27, TORSO = 128, SHW = 50, NECK = 20, HR = 64, UARM = 82, FARM = 76, HANDL = 22;

export interface Pose {
  px: number; py: number; pz: number; pRoll: number; pTwist: number;
  lean: number; sRoll: number; sTwist: number;
  neck: number; hPitch: number; hYaw: number; hRoll: number;
  fLx: number; fLy: number; fLz: number; fLp: number;
  fRx: number; fRy: number; fRz: number; fRp: number;
  aLp: number; aLr: number; aLe: number; aLw: number; aLt: number; aLx: number; aLy: number; aLz: number;
  aRp: number; aRr: number; aRe: number; aRw: number; aRt: number; aRx: number; aRy: number; aRz: number;
  hLc: number; hLs: number; hLi: number; hLu: number;
  hRc: number; hRs: number; hRi: number; hRu: number;
  breath: number; squash: number;
}
export const BASE: Pose = {
  px: 0, py: 0, pz: 0, pRoll: 0, pTwist: 0, lean: 0, sRoll: 0, sTwist: 0,
  neck: 0, hPitch: 0, hYaw: 0, hRoll: 0,
  fLx: HIPW, fLy: ANK, fLz: 6, fLp: 0, fRx: -HIPW, fRy: ANK, fRz: 6, fRp: 0,
  aLp: 0.05, aLr: 0.14, aLe: 0.25, aLw: 0, aLt: 0, aLx: 0, aLy: 0, aLz: 0,
  aRp: 0.05, aRr: 0.14, aRe: 0.25, aRw: 0, aRt: 0, aRx: 0, aRy: 0, aRz: 0,
  hLc: 0.35, hLs: 0.1, hLi: 0, hLu: 0.3, hRc: 0.35, hRs: 0.1, hRi: 0, hRu: 0.3,
  breath: 0, squash: 0,
};
const PKEYS = Object.keys(BASE) as (keyof Pose)[];
export const P = (o: Partial<Pose> = {}): Pose => ({ ...BASE, ...o });
export function lerpPose(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const o = { ...a };
  for (const key of PKEYS) o[key] = a[key] + (b[key] - a[key]) * k;
  return o;
}

export interface CharSpec {
  name: string; skin: string; skinSh: string; hair: string; hairSh: string; hairStyle: string;
  shirt: string; shirtSh: string; pants: string; pantsSh: string; shoe: string;
  tie?: string; jacket?: boolean; tunic?: boolean; belt?: string; sleeve: number; collar?: string;
  build: number; h: number; belly?: number; glasses?: boolean; mustache?: boolean; capColor?: string; browC?: string; seed: number;
}
export interface Light {
  S: S2; ls: number; fy: number; gFloor: string; gShadow: string; gContact: string;
}
export interface CharDraw {
  spec: CharSpec; pose: Pose; face: FaceP; blink: number; x: number; y: number; s: number; yaw: number; T: number;
  prev?: { pose: Pose; x: number; y: number; s: number; yaw: number } | null;
  hold?: { L?: string; R?: string }; rolled?: number; hairLift?: number; shadow?: boolean; alpha?: number;
  clip?: { x: number; y: number; w: number; h: number } | null; tint?: string | null; airScale?: number;
}

interface Skel {
  pel: V3; waist: V3; chest: V3; neckB: V3; head: V3;
  sh: V3[]; el: V3[]; wr: V3[]; hd: V3[]; hdDir: V3[]; hip: V3[]; kn: V3[]; an: V3[]; toe: V3[]; heel: V3[];
  sP: number; sY: number; sR: number; headPitch: number; headYaw: number; headRoll: number; pYaw: number; pRoll: number;
}

function solve(p: Pose, spec: CharSpec): Skel {
  const pel: V3 = [p.px, PH + p.py, p.pz];
  const pYaw = p.pTwist, pRoll = p.pRoll;
  const sP = p.lean, sY = p.sTwist + p.pTwist, sR = p.sRoll + p.pRoll;
  const waist = add(pel, rot3([0, 14, 0], 0, pYaw, pRoll));
  const chest = add(waist, rot3([0, TORSO * (1 + p.breath * 0.012), 0], sP, sY, sR));
  const neckB = add(chest, rot3([0, 4, 0], sP, sY, sR));
  const head = add(neckB, rot3([0, NECK + HR * 0.78, 0], sP + p.neck, sY, sR));
  const sk: Skel = {
    pel, waist, chest, neckB, head, sh: [], el: [], wr: [], hd: [], hdDir: [], hip: [], kn: [], an: [], toe: [], heel: [],
    sP, sY, sR, headPitch: sP + p.neck + p.hPitch, headYaw: sY + p.hYaw, headRoll: sR + p.hRoll, pYaw, pRoll,
  };
  const shW = SHW * spec.build;
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    // legs
    const hip = add(pel, rot3([s * HIPW, -4, 0], 0, pYaw, pRoll));
    const tgt: V3 = i === 0 ? [p.fLx, p.fLy, p.fLz] : [p.fRx, p.fRy, p.fRz];
    const fpch = i === 0 ? p.fLp : p.fRp;
    const r = ik2(hip, tgt, THIGH, SHIN, [s * 0.12, 0.05, 1]);
    sk.hip.push(hip); sk.kn.push(r.mid); sk.an.push(r.end);
    const dirF: V3 = [0, Math.sin(fpch), Math.cos(fpch)];
    sk.heel.push(add(r.end, [0, -7, -9]));
    sk.toe.push(add(r.end, add(mul(dirF, 44), [0, -7, 0])));
    // arms
    const sh = add(chest, rot3([s * shW, -14, 0], sP, sY, sR));
    const pch = i === 0 ? p.aLp : p.aRp, rl = i === 0 ? p.aLr : p.aRr, eb = i === 0 ? p.aLe : p.aRe, wa = i === 0 ? p.aLw : p.aRw, tw = i === 0 ? p.aLt : p.aRt;
    const d1s = rotX([s * Math.sin(rl), -Math.cos(rl), 0], -pch);
    const d1 = rot3(d1s, sP, sY, sR);
    const elFK = add(sh, mul(d1, UARM));
    const d2s = rotX(d1s, -eb);
    const d2 = rot3(d2s, sP, sY, sR);
    const wrFK = add(elFK, mul(d2, FARM));
    const d3 = rot3(rotX(d2s, -wa), sP, sY, sR);
    let el = elFK, wr = wrFK, dir = d3;
    if (tw > 0.001) {
      const T: V3 = i === 0 ? [p.aLx, p.aLy, p.aLz] : [p.aRx, p.aRy, p.aRz];
      const wt = vlerp(wrFK, T, tw);
      const ik = ik2(sh, wt, UARM, FARM, [s * 0.45, -0.5, -0.7]);
      el = vlerp(elFK, ik.mid, Math.min(1, tw));
      wr = vlerp(wrFK, ik.end, Math.min(1, tw));
      const dd = add(wr, mul(el, -1));
      const l = Math.hypot(dd[0], dd[1], dd[2]) || 1;
      dir = vlerp(d3, [dd[0] / l, dd[1] / l, dd[2] / l], Math.min(1, tw));
    }
    sk.sh.push(sh); sk.el.push(el); sk.wr.push(wr); sk.hdDir.push(dir);
    sk.hd.push(add(wr, mul(dir, HANDL)));
  }
  return sk;
}

// ---------- shape helpers ----------
interface Pt { x: number; y: number; d: number }
function capPath(ctx: Ctx, a: Pt, b: Pt, ra: number, rb: number) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1e-3;
  const ang = Math.atan2(dy, dx);
  const k = Math.acos(clamp((ra - rb) / L, -1, 1));
  ctx.beginPath();
  ctx.arc(a.x, a.y, ra, ang + k, ang + TAU - k, false);
  ctx.arc(b.x, b.y, rb, ang - k, ang + k, false);
  ctx.closePath();
}

// ---------- the hand ----------
function drawHand(ctx: Ctx, w: Pt, t: Pt, curl: number, spread: number, idx: number, thumb: number, skin: string, skinSh: string, S: S2, lw: number, fwdX: number, scale: number) {
  const th = Math.atan2(t.y - w.y, t.x - w.x);
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(th);
  ctx.scale(scale, scale);
  const tdir = Math.sign(-Math.sin(th) * fwdX) || 1;
  // rotate light into the hand frame
  const c = Math.cos(-th), s = Math.sin(-th);
  const SL: S2 = [S[0] * c - S[1] * s, S[0] * s + S[1] * c];
  const fingerF = clamp(1 - curl * 1.55, 0, 1);
  const palmRx = 11 + curl * 3.5, palmRy = 10.5 + curl * 2;
  const L = lw / scale;
  // thumb behind palm when hand is open
  const drawThumb = () => {
    const ext = Math.max(thumb, (1 - curl) * 0.8);
    const ang = tdir * (0.5 + ext * 0.7);
    const a = { x: 5, y: tdir * 6, d: 0 }, b = { x: 5 + Math.cos(ang) * (10 + ext * 8), y: tdir * 6 + Math.sin(ang) * (10 + ext * 8) * (curl > 0.5 && thumb < 0.5 ? 0.2 : 1), d: 0 };
    cel(ctx, () => capPath(ctx, a, b, 4.8, 4.2), skin, skinSh, SL, 3, L);
  };
  if (curl <= 0.5) drawThumb();
  cel(ctx, () => { ctx.beginPath(); ctx.ellipse(10, 0, palmRx, palmRy, 0, 0, TAU); }, skin, skinSh, SL, 4, L);
  if (fingerF > 0.08 || idx > 0.1) {
    for (let i = 0; i < 4; i++) {
      const ff = i === 1 && idx > 0.1 ? Math.max(fingerF, idx) : fingerF;
      if (ff < 0.08) continue;
      const base = { x: 17 + (i === 1 || i === 2 ? 1.5 : 0), y: (i - 1.5) * 5.2, d: 0 };
      const ang = (i - 1.5) * spread * 0.2 + curl * 0.5 * tdir * 0.3;
      const len = [14, 17, 16, 12][i] * ff + 2;
      const end = { x: base.x + Math.cos(ang) * len, y: base.y + Math.sin(ang) * len, d: 0 };
      cel(ctx, () => capPath(ctx, base, end, 3.9, 3.4), skin, skinSh, SL, 2.2, L * 0.9);
    }
  }
  if (curl > 0.5) {
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = L * 0.7; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(15 + curl * 2, i * 5.5 - 2); ctx.lineTo(21, i * 5.5 - 2); ctx.stroke(); }
    drawThumb();
  }
  ctx.restore();
}

function mixHex(a: string, b: string, k: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, k)), g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, k)), bl = Math.round(lerp(pa & 255, pb & 255, k));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

function drawProp(ctx: Ctx, kind: string, hand: Pt, wrist: Pt, ground: number, lw: number, T: number) {
  const th = Math.atan2(hand.y - wrist.y, hand.x - wrist.x);
  ctx.save();
  if (kind === 'folder') {
    ctx.translate(hand.x, hand.y); ctx.rotate(th - Math.PI / 2 + 0.3); ctx.scale(0.8, 0.8);
    cel(ctx, () => { ctx.beginPath(); ctx.roundRect(-34, -8, 68, 92, 5); }, '#f0b43c', '#c98a1f', [0.5, 0.8], 8, lw);
    ctx.fillStyle = '#fff6dd'; ctx.fillRect(-20, 10, 40, 6); ctx.fillRect(-20, 22, 30, 5);
  } else if (kind === 'phone') {
    ctx.translate(hand.x, hand.y); ctx.rotate(th - Math.PI / 2);
    cel(ctx, () => { ctx.beginPath(); ctx.roundRect(-13, -26, 26, 46, 5); }, '#2a2733', null, [0.5, 0.8], 0, lw * 0.8);
    ctx.fillStyle = '#9fe0ff'; ctx.fillRect(-10, -22, 20, 36);
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(T * 6); ctx.fillRect(-8, -18, 16, 4);
  } else if (kind === 'cup') {
    ctx.translate(hand.x, hand.y);
    cel(ctx, () => { ctx.beginPath(); ctx.roundRect(-14, -20, 28, 30, [3, 3, 12, 12]); }, '#ffffff', '#d7dce6', [0.5, 0.8], 6, lw * 0.8);
    ctx.fillStyle = '#b5702d'; ctx.fillRect(-12, -17, 24, 5);
  } else if (kind === 'pen') {
    ctx.translate(hand.x, hand.y); ctx.rotate(th + 0.2);
    cel(ctx, () => { ctx.beginPath(); ctx.roundRect(-4, -32, 8, 60, 3); }, '#2d5fd0', null, [0.5, 0.8], 0, lw * 0.7);
  } else if (kind === 'box') {
    ctx.translate(hand.x, hand.y);
    cel(ctx, () => { ctx.beginPath(); ctx.roundRect(-10, -52, 96, 88, 4); }, '#c8914f', '#9c6a32', [0.5, 0.8], 10, lw);
    ctx.fillStyle = '#e8d3a8'; ctx.fillRect(28, -52, 18, 88);
  } else if (kind === 'mop') {
    const gy = ground;
    const tx = hand.x + 18, ty = hand.y - 160;
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 11 + lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hand.x - 30, gy - 24); ctx.stroke();
    ctx.strokeStyle = '#c99556'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hand.x - 30, gy - 24); ctx.stroke();
    cel(ctx, () => { ctx.beginPath(); ctx.roundRect(hand.x - 76, gy - 28, 92, 30, 12); }, '#e7e2d4', '#bcb7a6', [0.5, 0.8], 8, lw);
  }
  ctx.restore();
}

// ---------- the character ----------
export function drawCharacter(ctx: Ctx, c: CharDraw, light: Light) {
  const { spec, pose, face } = c;
  const S = light.S;
  const R = HR * (spec.build > 1.1 ? 1.04 : 1);
  const LW = 4.2;
  const sk = solve(pose, spec);
  const psk = c.prev ? solve(c.prev.pose, spec) : null;
  const cp = Math.cos(c.yaw), sp = Math.sin(c.yaw);
  const sq = pose.squash;
  const proj = (v: V3): Pt => {
    const d = v[2] * cp - v[0] * sp;
    return { x: v[0] * cp + v[2] * sp, y: -v[1] + 0.22 * d, d };
  };
  const projPrev = (v: V3, pc: NonNullable<CharDraw['prev']>): Pt => {
    const cpp = Math.cos(pc.yaw), spp = Math.sin(pc.yaw);
    const d = v[2] * cpp - v[0] * spp;
    return { x: (pc.x - c.x) / c.s + v[0] * cpp + v[2] * spp, y: (pc.y - c.y) / c.s - v[1] + 0.22 * d, d };
  };
  const drag = (v: V3, pv: V3 | undefined, k = 0.5) => {
    if (!psk || !c.prev || !pv) return { x: 0, y: 0 };
    const a = proj(v), b = projPrev(pv, c.prev);
    return { x: clamp((b.x - a.x) * k, -60, 60), y: clamp((b.y - a.y) * k, -40, 40) };
  };
  const headDrag = drag(sk.head, psk?.head);
  const chestDrag = drag(sk.chest, psk?.chest, 0.7);
  const pelDrag = drag(sk.pel, psk?.pel, 0.6);

  const sh = sk.sh.map(proj), el = sk.el.map(proj), wr = sk.wr.map(proj), hd = sk.hd.map(proj);
  const hip = sk.hip.map(proj), kn = sk.kn.map(proj), an = sk.an.map(proj), toe = sk.toe.map(proj), heel = sk.heel.map(proj);
  const pel = proj(sk.pel), waist = proj(sk.waist), chest = proj(sk.chest), neckB = proj(sk.neckB), head = proj(sk.head);
  const b = spec.build;

  const ext = (rx: number, rz: number, a: number) => Math.hypot(rx * Math.cos(a), rz * Math.sin(a));
  const bodyDraw = (sil: boolean) => {
    const items: { d: number; fn: () => void }[] = [];
    const pantsC = spec.pants, pantsS = spec.pantsSh;
    // legs
    for (let i = 0; i < 2; i++) {
      const dd = (hip[i].d + kn[i].d) / 2;
      items.push({ d: -200 + dd, fn: () => {
        cel(ctx, () => capPath(ctx, heel[i], toe[i], 11, 9.5), spec.shoe, '#0d0b10', S, 5, LW);
        cel(ctx, () => capPath(ctx, kn[i], an[i], 16.5 * b, 12.5), pantsC, pantsS, S, 6, LW);
        cel(ctx, () => capPath(ctx, hip[i], kn[i], 24 * b, 17 * b), pantsC, pantsS, S, 8, LW);
      } });
    }
    // arms
    const longSleeve = spec.sleeve >= 0.5;
    const rolled = c.rolled ?? 0;
    for (let i = 0; i < 2; i++) {
      const dd = (el[i].d + wr[i].d) / 2 + 0.01;
      const held = i === 0 ? c.hold?.L : c.hold?.R;
      items.push({ d: dd < 0 ? -20 + dd : 10 + dd, fn: () => {
        const cl = spec.jacket ? spec.shirt : spec.shirt;
        const foreSkin = !longSleeve || rolled > 0.5;
        const fwdX = Math.abs(sp) > 0.4 ? Math.sign(sp) : i === 0 ? -1 : 1;
        const curl = i === 0 ? pose.hLc : pose.hRc, spr = i === 0 ? pose.hLs : pose.hRs, idx = i === 0 ? pose.hLi : pose.hRi, thb = i === 0 ? pose.hLu : pose.hRu;
        // forearm
        cel(ctx, () => capPath(ctx, el[i], wr[i], 13.2 * b, 10.5), foreSkin ? spec.skin : cl, foreSkin ? spec.skinSh : spec.shirtSh, S, 5, LW);
        if (foreSkin && longSleeve) cel(ctx, () => capPath(ctx, el[i], { x: el[i].x + (wr[i].x - el[i].x) * 0.18, y: el[i].y + (wr[i].y - el[i].y) * 0.18, d: 0 }, 15 * b, 14 * b), cl, spec.shirtSh, S, 5, LW);
        drawHand(ctx, wr[i], hd[i], curl, spr, idx, thb, spec.skin, spec.skinSh, S, LW, fwdX, 1);
        if (held && !sil) drawProp(ctx, held, hd[i], wr[i], 0, LW, c.T);
        // upper arm
        cel(ctx, () => capPath(ctx, sh[i], el[i], 15.5 * b, 13.5 * b), spec.sleeve > 0.2 ? cl : spec.skin, spec.sleeve > 0.2 ? spec.shirtSh : spec.skinSh, S, 6, LW);
      } });
    }
    // torso (neck + shirt + pants block)
    const cShoulder = { x: (sh[0].x + sh[1].x) / 2, y: (sh[0].y + sh[1].y) / 2 };
    const ay = Math.abs(sp) > 0.0;
    void ay;
    const yC = c.yaw + sk.sY;
    const exS = ext(shW(b) + 4, 30 * Math.sqrt(b), yC) * (1 + pose.breath * 0.025);
    const exW = ext(42 * b + (spec.belly ?? 0) * 12, 28 + (spec.belly ?? 0) * 10, yC);
    const exH = ext(HIPW + 22 * b, 30 * Math.sqrt(b), c.yaw + sk.pYaw);
    const rightIsL = sh[0].x >= sh[1].x;
    const yR = rightIsL ? sh[0].y : sh[1].y, yL = rightIsL ? sh[1].y : sh[0].y;
    const hR = hip[0].x >= hip[1].x ? hip[0] : hip[1], hL = hip[0].x >= hip[1].x ? hip[1] : hip[0];
    const torsoItem = () => {
      // neck
      cel(ctx, () => capPath(ctx, neckB, { x: head.x, y: head.y + 10, d: 0 }, 17, 16), spec.skin, spec.skinSh, S, 6, LW);
      const tun = spec.tunic;
      const topTop = Math.min(yR, yL) - 12;
      const cxS = cShoulder.x + chestDrag.x * 0.15, cxW = waist.x, cxH = pel.x;
      const shirtPath = () => {
        ctx.beginPath();
        ctx.moveTo(cxS - exS, yL + 4);
        ctx.quadraticCurveTo(cxS - exS * 0.5, topTop - 2, cxS, topTop + 4);
        ctx.quadraticCurveTo(cxS + exS * 0.5, topTop - 2, cxS + exS, yR + 4);
        ctx.quadraticCurveTo(cxW + exW + 6, (yR + waist.y) / 2 - 6, cxW + exW, waist.y + 2);
        if (tun) {
          const by = pel.y + 112, dx = pelDrag.x * 0.7;
          ctx.quadraticCurveTo(cxH + exH + 14, pel.y + 30, cxH + exH + 18 + dx, by);
          ctx.quadraticCurveTo(cxH + dx * 1.2, by + 14, cxH - exH - 18 + dx, by);
          ctx.quadraticCurveTo(cxH - exH - 14, pel.y + 30, cxW - exW, waist.y + 2);
        } else {
          ctx.lineTo(cxW + exW - 1, waist.y + 8);
          ctx.lineTo(cxW - exW + 1, waist.y + 8);
          ctx.lineTo(cxW - exW, waist.y + 2);
        }
        ctx.quadraticCurveTo(cxW - exW - 6, (yL + waist.y) / 2 - 6, cxS - exS, yL + 4);
        ctx.closePath();
      };
      if (!tun) {
        // pants block (hip)
        cel(ctx, () => {
          ctx.beginPath();
          ctx.moveTo(cxW - exW, waist.y);
          ctx.lineTo(cxW + exW, waist.y);
          ctx.quadraticCurveTo(cxH + exH + 4, (waist.y + hR.y) / 2, cxH + exH, hR.y + 10);
          ctx.quadraticCurveTo(cxH, pel.y + 24, cxH - exH, hL.y + 10);
          ctx.quadraticCurveTo(cxH - exH - 4, (waist.y + hL.y) / 2, cxW - exW, waist.y);
          ctx.closePath();
        }, spec.pants, spec.pantsSh, S, 8, LW);
      }
      const jc = spec.jacket ? spec.shirt : spec.shirt;
      cel(ctx, shirtPath, jc, spec.shirtSh, S, 14 * b, LW);
      if (sil) return;
      const fc = Math.cos(yC), fs = Math.sin(yC);
      const frontVis = fc > -0.05;
      if (!tun && spec.belt) {
        ctx.fillStyle = spec.belt; ctx.fillRect(cxW - exW, waist.y + 2, exW * 2, 9);
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = LW * 0.7; ctx.strokeRect(cxW - exW, waist.y + 2, exW * 2, 9);
        if (fc > 0.3) { ctx.fillStyle = '#e4c14a'; ctx.fillRect(cxW + fs * 24 - 6, waist.y + 3, 12, 7); }
      }
      if (frontVis) {
        const wf = Math.max(Math.abs(fc), 0.35);
        const fx0 = cShoulder.x + fs * 24 * Math.sqrt(b), fx1 = cxW + fs * 27 * Math.sqrt(b);
        if (spec.jacket) {
          // white shirt V + lapels
          ctx.fillStyle = '#f4f1e8';
          ctx.beginPath(); ctx.moveTo(fx0 - 16 * wf, topTop + 6); ctx.lineTo(fx0 + 16 * wf, topTop + 6); ctx.lineTo(fx1 + 4 * wf, waist.y - 20); ctx.lineTo(fx1 - 4 * wf, waist.y - 20); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = OUTLINE; ctx.lineWidth = LW * 0.8; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(fx1, waist.y - 20); ctx.lineTo(fx1, waist.y + 6); ctx.stroke();
        } else if (spec.collar) {
          ctx.fillStyle = spec.collar;
          for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(fx0, topTop + 12); ctx.lineTo(fx0 + q * 20 * wf, topTop + 2); ctx.lineTo(fx0 + q * 12 * wf, topTop + 24); ctx.closePath(); ctx.fill(); ctx.lineWidth = LW * 0.7; ctx.stroke(); }
        }
        if (spec.tie) {
          const sway = chestDrag.x * 0.9, top = topTop + 18, bot = waist.y - (spec.jacket ? 24 : 6);
          ctx.beginPath();
          ctx.moveTo(fx0 - 7 * wf, top); ctx.lineTo(fx0 + 7 * wf, top); ctx.lineTo(fx0 + 5 * wf, top + 12);
          ctx.lineTo(fx1 + 13 * wf + sway, bot - 8); ctx.lineTo(fx1 + sway, bot + 8); ctx.lineTo(fx1 - 13 * wf + sway, bot - 8); ctx.lineTo(fx0 - 5 * wf, top + 12); ctx.closePath();
          ctx.fillStyle = spec.tie; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = LW * 0.8; ctx.stroke();
        }
        if (spec.belly && fc > 0.3) {
          ctx.strokeStyle = OUTLINE; ctx.lineWidth = LW * 0.6; ctx.globalAlpha = 0.5;
          ctx.beginPath(); ctx.arc(cxW + fs * 20, waist.y - 6, exW * 0.6, 0.3, Math.PI - 0.3); ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
    };
    items.push({ d: 0, fn: torsoItem });
    // head
    const hy = sk.headYaw + c.yaw;
    const longHair = spec.hairStyle === 'long';
    const headItem = () => {
      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.rotate(sk.headRoll * 0.9);
      if (longHair && Math.cos(hy) > 0 && !sil) {
        // back curtain behind the body-facing head
      }
      drawHead(ctx, {
        R, alpha: hy, pitch: sk.headPitch * 0.6, f: face, blink: c.blink, T: c.T, S, lw: LW,
        skin: spec.skin, skinSh: spec.skinSh, hair: spec.hair, hairSh: spec.hairSh, hairStyle: spec.hairStyle,
        hairLift: c.hairLift ?? 0, drag: headDrag, glasses: spec.glasses, mustache: spec.mustache, capColor: spec.capColor, browC: spec.browC,
      });
      ctx.restore();
    };
    items.push({ d: 1, fn: headItem });
    if (longHair) {
      const front = Math.cos(c.yaw + sk.sY) > 0;
      const curtain = () => {
        ctx.save(); ctx.translate(head.x, head.y); ctx.rotate(sk.headRoll * 0.9);
        const dx = headDrag.x * 1.2;
        cel(ctx, () => {
          ctx.beginPath(); ctx.moveTo(-R * 0.95, -R * 0.2); ctx.quadraticCurveTo(-R * 1.15 + dx, R * 1.4, -R * 0.7 + dx * 1.5, R * 2.15);
          ctx.quadraticCurveTo(dx * 1.8, R * 2.4, R * 0.7 + dx * 1.5, R * 2.15); ctx.quadraticCurveTo(R * 1.15 + dx, R * 1.4, R * 0.95, -R * 0.2); ctx.closePath();
        }, spec.hair, spec.hairSh, S, R * 0.18, LW);
        ctx.restore();
      };
      items.push({ d: front ? -150 : 0.5, fn: curtain });
    }
    items.sort((a, bb) => a.d - bb.d);
    for (const it of items) it.fn();
  };
  void ik2;

  // ---------- render ----------
  ctx.save();
  if (c.alpha !== undefined && c.alpha < 1) ctx.globalAlpha = c.alpha;
  ctx.translate(c.x, c.y);
  ctx.scale(c.s * spec.h, c.s * spec.h);
  if (c.clip) {
    ctx.beginPath();
    ctx.rect((c.clip.x - c.x) / (c.s * spec.h), (c.clip.y - c.y) / (c.s * spec.h), c.clip.w / (c.s * spec.h), c.clip.h / (c.s * spec.h));
    ctx.clip();
  }
  // ground shadows (cast + contact), never painted: derived from the pose
  if (c.shadow !== false) {
    const air = Math.max(0, Math.min(sk.an[0][1], sk.an[1][1]) - ANK - 2);
    const k = clamp(1 - air / 260, 0.15, 1);
    ctx.save();
    ctx.transform(1, 0, -light.ls, -light.fy, 0, 0);
    setSil(mixHex(light.gFloor, light.gShadow, k));
    ctx.translate(0, 0);
    bodyDrawSafe(bodyDraw);
    setSil(null);
    ctx.restore();
    for (let i = 0; i < 2; i++) {
      const h = sk.an[i][1] - ANK;
      const a = clamp(1 - h / 50, 0, 1);
      if (a > 0.02) {
        const p = proj([sk.an[i][0], 0, sk.an[i][2] + 12]);
        ctx.fillStyle = mixHex(light.gFloor, light.gContact, a);
        ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, 30 * (0.7 + 0.3 * a) * b, 9, 0, 0, TAU); ctx.fill();
      }
    }
  }
  ctx.save();
  if (sq) ctx.scale(1 + sq * 0.55, 1 - sq);
  bodyDraw(false);
  ctx.restore();
  ctx.restore();
}

function bodyDrawSafe(fn: (sil: boolean) => void) {
  fn(true);
}
const shW = (b: number) => SHW * b;

/** world position (screen units) of a body-local point; used by scenes to attach props/hits to hands */
export function worldPoint(pose: Pose, spec: CharSpec, c: { x: number; y: number; s: number; yaw: number }, v: V3) {
  void pose; void spec;
  const cp = Math.cos(c.yaw), sp = Math.sin(c.yaw);
  const d = v[2] * cp - v[0] * sp;
  const k = c.s * spec.h;
  return { x: c.x + k * (v[0] * cp + v[2] * sp), y: c.y + k * (-v[1] + 0.22 * d) };
}
export function handWorld(pose: Pose, spec: CharSpec, c: { x: number; y: number; s: number; yaw: number }, side: 0 | 1) {
  const sk = solve(pose, spec);
  const p = worldPoint(pose, spec, c, sk.hd[side]);
  return p;
}
