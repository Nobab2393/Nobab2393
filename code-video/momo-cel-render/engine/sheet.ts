// Character sheet: front / 3-4 side / back views + face states + mouth shapes + palette (same locked design as the episode)
import { Ctx, V2, cel, flat, capsuleShape, circleShape, ellipseShape, polyShape, INK, shade, lerp } from './util';
import type { Design } from './designs';
import { drawHead, NEUTRAL, EMO, FaceState, mixViseme } from './face';
import { stand, solveBody, solveArms, drawCharacter, hand } from './character';
import { idlePose } from './actor';
import { VISEMES } from './lipsync';

const L: V2 = [-0.62, -0.78];
const mk = (emo: string, k = 1): FaceState => {
  const f = { ...NEUTRAL };
  const p = EMO[emo] || {};
  for (const key of Object.keys(p) as (keyof FaceState)[]) f[key] += ((p[key] as number) - NEUTRAL[key]) * k;
  return f;
};

function frontBody(c: Ctx, d: Design, back: boolean, x: number, y: number) {
  c.save(); c.translate(x, y);
  const legLen = d.thigh + d.shin, hipY = -legLen * 0.975, tw = d.torsoW * 1.45 + d.belly * 10, shY = hipY - d.torsoLen * 0.92;
  for (const s of [-1, 1]) {
    cel(c, capsuleShape([s * 26, hipY + 6], [s * 32, -24], d.legW * 1.2, d.legW * 0.85), d.pants, L, 18, 5, 0.3);
    cel(c, polyShape([[s * 32 - 26, -4], [s * 32 + 26, -4], [s * 32 + 32 * s, 16], [s * 32 - 26 * (s > 0 ? 1 : 1), 16]], true), d.shoe, L, 12, 5, 0.3);
  }
  // arms
  for (const s of [-1, 1]) {
    const sh: V2 = [s * (tw + 4), shY + 14], el: V2 = [s * (tw + 22), shY + 14 + d.upArm * 0.95], hd: V2 = [s * (tw + 30), shY + 14 + d.upArm * 0.95 + d.foreArm * 0.95];
    cel(c, capsuleShape(sh, el, d.armW * 1.05, d.armW * 0.92), d.sleeve === 'none' ? d.skin : d.shirt, L, 14, 5, 0.3);
    cel(c, capsuleShape(el, hd, d.armW * 0.9, d.armW * 0.72), d.sleeve === 'long' ? d.shirt : d.skin, L, 12, 5, 0.3);
    cel(c, circleShape(hd[0], hd[1] + 6, d.armW + 4), d.skin, L, 8, 4.5, 0.25);
  }
  const tp: V2[] = [[-tw * 0.95, shY], [0, shY - 8], [tw * 0.95, shY], [tw * 1.05, shY + d.torsoLen * 0.4 + d.belly * 6], [tw * 0.9 + d.belly * 14, hipY + 8], [0, hipY + 22], [-tw * 0.9 - d.belly * 14, hipY + 8], [-tw * 1.05, shY + d.torsoLen * 0.4 + d.belly * 6]];
  cel(c, polyShape(tp, true), d.vest || d.shirt, L, 30, 5, 0.3);
  if (!back) {
    if (d.apron) { cel(c, polyShape([[-tw * 0.7, shY + 14], [tw * 0.7, shY + 14], [tw * 0.95, hipY + 90], [-tw * 0.95, hipY + 90]], true), d.apron, L, 20, 4.5, 0.18, '#d9d2c2'); c.fillStyle = d.accent; c.fillRect(-tw * 0.9, shY + 90, tw * 1.8, 9); }
    if (d.vest) flat(c, polyShape([[-12, shY], [12, shY], [0, shY + 70]]), d.shirt, 3);
    else flat(c, polyShape([[-26, shY - 4], [0, shY + 34], [26, shY - 4], [14, shY - 12], [0, shY + 8], [-14, shY - 12]]), d.collar, 4);
  }
  if (d.scarf) { cel(c, capsuleShape([-tw * 0.7, shY - 2], [tw * 0.7, shY - 2], 16, 16), d.scarf, L, 10, 4.5, 0.3); if (!back) cel(c, polyShape([[-tw * 0.4, shY], [-tw * 0.1, shY + 90], [-tw * 0.7, shY + 96]], false), d.scarf, L, 10, 4, 0.3); }
  cel(c, capsuleShape([0, shY - 4], [0, shY - 22], d.neck + 12, d.neck + 10), d.skin, L, 10, 5, 0.3);
  const hy = shY - d.neck - d.headR * 0.85;
  c.translate(0, hy);
  if (!back) drawHead(c, d, mk('smile', 0.6), { light: L, lag: [0, 0], lag2: [0, 0], wind: 0, t: 0, front: true });
  else {
    const R = d.headR;
    cel(c, ellipseShape(0, 0, R, R * 0.98), d.skin, L, R * 0.3, 5, 0.26);
    cel(c, ellipseShape(-R, 0.08 * R, 0.16 * R, 0.22 * R), d.skin, L, 6, 4, 0.26); cel(c, ellipseShape(R, 0.08 * R, 0.16 * R, 0.22 * R), d.skin, L, 6, 4, 0.26);
    if (d.hairStyle === 'bald') { cel(c, polyShape([[-R, 0.2 * R], [-R * 0.9, -0.1 * R], [-R * 0.55, 0.45 * R], [R * 0.55, 0.45 * R], [R * 0.9, -0.1 * R], [R, 0.2 * R], [R * 0.6, 0.5 * R], [-R * 0.6, 0.5 * R]], true), d.hair, L, 8, 4.5, 0.3); }
    else if (d.hairStyle === 'chef') { cel(c, polyShape([[-R * 1.02, -0.35 * R], [-R * 0.95, -R * 1.0], [0, -R * 1.65], [R * 0.95, -R * 1.0], [R * 1.02, -0.35 * R], [R * 0.8, 0.0], [-R * 0.8, 0.0]], true), d.hat || '#fff', L, 20, 5, 0.18, '#cfd2dc'); }
    else {
      const top = d.hairStyle === 'messy' ? -1.35 : -1.1;
      cel(c, polyShape([[-R * 1.05, 0.3 * R], [-R * 1.1, -0.5 * R], [-R * 0.6, top * R], [-R * 0.2, (top - 0.15) * R], [R * 0.2, top * R], [R * 0.6, (top - 0.1) * R], [R * 1.1, -0.5 * R], [R * 1.05, 0.3 * R], [R * 0.5, 0.1 * R], [-R * 0.5, 0.1 * R]], d.hairStyle !== 'messy'), d.hairStyle === 'bandana' ? d.accent : d.hair, L, 20, 5, 0.3);
      if (d.hairStyle === 'bun') flat(c, circleShape(0, -R * 1.25, 0.3 * R), d.hair, 5);
      if (d.hairStyle === 'bandana') flat(c, polyShape([[R * 0.2, -0.2 * R], [R * 0.9, 0.05 * R], [R * 0.7, 0.35 * R]]), d.accent, 4);
    }
  }
  c.restore();
}

export function drawSheet(c: Ctx, d: Design, W = 1600, H = 900) {
  c.save();
  c.fillStyle = '#fff4dc'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#ffe3a8'; c.fillRect(0, H - 120, W, 120);
  c.strokeStyle = 'rgba(29,22,38,0.08)'; c.lineWidth = 2; for (let x = 0; x < W; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  const gy = 730;
  const S = 0.92;
  const drawV = (x: number, label: string, fn: (c: Ctx) => void) => {
    c.save(); c.translate(x, gy); c.scale(S, S); fn(c); c.restore();
    c.fillStyle = 'rgba(29,22,38,0.18)'; c.beginPath(); c.ellipse(x, gy + 4, 120, 13, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = INK; c.font = '800 26px sans-serif'; c.textAlign = 'center'; c.fillText(label, x, gy + 54);
  };
  drawV(210, 'FRONT', (cc) => frontBody(cc, d, false, 0, 0));
  drawV(500, '3/4 SIDE', (cc) => {
    const p = stand(); p.hip = 1.03; p.footF = [18, 0, 0]; p.footB = [-14, 0, 0]; p.handF = hand(14, 150, 'sh'); const J = solveBody(d, p, 0, 0, 1); solveArms(J);
    drawCharacter(cc, J, mk('smile', 0.6), { light: L, lagHead: [0, 0], lagHead2: [0, 0], lagHem: [0, 0], wind: 0, t: 0 });
  });
  drawV(790, 'BACK', (cc) => frontBody(cc, d, true, 0, 0));
  // title
  c.fillStyle = INK; c.textAlign = 'left'; c.font = '900 44px sans-serif'; c.fillText(d.name, 40, 64); c.font = '800 34px "Noto Sans Bengali", sans-serif'; c.fillStyle = '#c1281f'; c.fillText(d.bn, 40, 112);
  // face states
  const emos = ['neutral', 'happy', 'laugh', 'sad', 'cry', 'angry', 'rage', 'fear', 'shock', 'disgust', 'smirk', 'embarrassed'];
  c.fillStyle = INK; c.font = '800 22px sans-serif'; c.fillText('FACE STATES', 980, 38);
  emos.forEach((e, i) => {
    const cx = 1040 + (i % 4) * 150, cy = 140 + Math.floor(i / 4) * 150, sc = 0.66 * (64 / d.headR);
    c.save(); c.translate(cx, cy); c.scale(sc, sc);
    drawHead(c, d, { ...mk(e, 1), turn: 0.55 }, { light: L, lag: [0, 0], lag2: [0, 0], wind: 0, t: 1.3 + i * 0.1 });
    c.restore();
    c.fillStyle = INK; c.font = '700 16px sans-serif'; c.textAlign = 'center'; c.fillText(e, cx, cy + 74);
  });
  // mouth shapes
  c.textAlign = 'left'; c.font = '800 22px sans-serif'; c.fillText('LIP-SYNC MOUTH SHAPES', 980, 590);
  const vs: [string, keyof typeof VISEMES][] = [['M/B/P', 'closed'], ['আ AA', 'AA'], ['ই EE', 'EE'], ['এ E', 'E'], ['উ OO', 'OO'], ['ও O', 'O']];
  vs.forEach(([lab, k], i) => {
    const cx = 1020 + i * 98, cy = 670;
    c.save(); c.translate(cx, cy); const sc = 0.5 * (64 / d.headR); c.scale(sc, sc);
    drawHead(c, d, mixViseme(mk('smile', 0.3), VISEMES[k], 1), { light: L, lag: [0, 0], lag2: [0, 0], wind: 0, t: 1 });
    c.restore();
    c.fillStyle = INK; c.font = '700 14px sans-serif'; c.textAlign = 'center'; c.fillText(lab, cx, cy + 56);
  });
  // palette
  const pal = [['skin', d.skin], ['hair', d.hair], ['shirt', d.shirt], ['pants', d.pants], ['shoes', d.shoe], ['accent', d.accent]];
  pal.forEach(([n, col], i) => { flat(c, circleShape(1020 + i * 90, 800, 28), col, 4); c.fillStyle = INK; c.font = '700 14px sans-serif'; c.textAlign = 'center'; c.fillText(n, 1020 + i * 90, 852); });
  c.restore();
  void lerp; void shade; void idlePose;
}
