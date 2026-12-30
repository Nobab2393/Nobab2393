// ───────── THE BIG SCREEN: the friend's donkey-football dream, animated (cel style) ─────────
import { R, cel, limb, fill, stroke, ell, rrect, capsuleSub } from './draw';
import { V3, clamp, ik2, mix, rgba, sat, smooth } from './util';

type Ctx = CanvasRenderingContext2D;
export const FONT = '"Hind Siliguri","Noto Sans Bengali","Nirmala UI","Bangla Sangam MN",sans-serif';

export type ScreenMode = 'logo' | 'match' | 'dive' | 'doctor' | 'final';

interface DonkeyO {
  ph: number; run: number; jersey: string; jersey2: string; rot?: number; flail?: number; num?: string; cry?: number; t: number; mouth?: number;
}

export function donkey(c: Ctx, x: number, y: number, s: number, dir: number, o: DonkeyO) {
  c.save();
  c.translate(x, y);
  c.scale(s * dir, s);
  if (o.rot) {
    c.translate(0, -58);
    c.rotate(o.rot);
    c.translate(0, 58);
  }
  const grey = '#9a97a3', greyS = '#716e7d', dark = '#4a4756', light = '#e3dccf', lightS = '#b8b0a2';
  const legs = [
    { hx: 26, ph: 0, far: false, front: true },
    { hx: -26, ph: Math.PI, far: false, front: false },
    { hx: 30, ph: Math.PI, far: true, front: true },
    { hx: -30, ph: 0, far: true, front: false },
  ];
  const drawLeg = (L: (typeof legs)[0], k: number) => {
    const phase = o.ph + L.ph;
    const hip: V3 = [L.hx, -52, 0];
    let foot: V3;
    if (o.flail) {
      const a = o.t * 9 + k * 1.7;
      foot = [L.hx + Math.cos(a) * 46 * o.flail, -52 - 40 - Math.sin(a) * 34 * o.flail, 0];
    } else {
      foot = [L.hx + Math.sin(phase) * 26 * o.run, -Math.max(0, -Math.cos(phase)) * 22 * o.run - 2, 0];
    }
    const r = ik2(hip, foot, 28, 28, [1, 0, 0]);
    const col = L.far ? greyS : grey, colS = L.far ? dark : greyS;
    limb(c, [[hip[0], hip[1]], [r.mid[0], r.mid[1]], [foot[0], foot[1]]], [9, 7, 5.6], col, colS, 4);
    cel(c, (cc) => ell(cc, foot[0] + 3, foot[1] + 1, 8, 5.5), '#3a3744', '#26232f', 2, R.lw * 0.8);
  };
  legs.filter((l) => l.far).forEach((l, i) => drawLeg(l, i));
  // tail
  const tw = Math.sin(o.t * 6 + 1) * 0.35;
  limb(c, [[-42, -70], [-58 + tw * 10, -52], [-62 + tw * 22, -30]], [4, 3.5, 3], dark, '#2b2935', 2);
  cel(c, (cc) => ell(cc, -62 + tw * 22, -24, 6, 9, tw), '#2e2b39', '#1f1d28', 2, R.lw * 0.8);
  // body + jersey
  const body = (cc: Ctx) => ell(cc, 0, -64, 46, 25);
  cel(c, body, grey, greyS, 8);
  if (!R.flat) {
    c.save();
    c.beginPath();
    body(c);
    c.clip();
    c.beginPath();
    c.rect(-22, -100, 20, 80);
    c.rect(14, -100, 20, 80);
    c.fillStyle = o.jersey;
    c.fill();
    c.beginPath();
    c.rect(-2, -100, 16, 80);
    c.rect(-44, -100, 22, 80);
    c.fillStyle = o.jersey2;
    c.fill();
    c.restore();
    stroke(c, body, R.lw);
    if (o.num) {
      c.fillStyle = '#ffffff';
      c.font = `700 22px ${FONT}`;
      c.textAlign = 'center';
      c.fillText(o.num, -8, -56);
    }
  }
  // belly highlight
  fill(c, (cc) => ell(cc, 8, -48, 26, 7), light);
  // neck + head
  limb(c, [[32, -72], [56, -102]], [15, 13], grey, greyS, 6);
  // mane
  stroke(c, (cc) => { cc.moveTo(30, -88); cc.quadraticCurveTo(44, -120, 62, -118); }, 7, dark);
  const hx = 74, hy = -108;
  cel(c, (cc) => ell(cc, hx, hy, 24, 15, 0.45), grey, greyS, 5);
  cel(c, (cc) => ell(cc, hx + 20, hy + 8, 15, 11, 0.45), light, lightS, 4);
  fill(c, (cc) => ell(cc, hx + 28, hy + 8, 3, 2.4), '#3a2a2a');
  // ears
  const ew = Math.sin(o.t * 4) * 0.08;
  for (const sd of [0, 1]) {
    cel(c, (cc) => ell(cc, hx - 12 + sd * 7, hy - 26, 6.5, 21, -0.25 + sd * 0.4 + ew), sd ? greyS : grey, dark, 3, R.lw * 0.8);
    fill(c, (cc) => ell(cc, hx - 12 + sd * 7, hy - 24, 3, 13, -0.25 + sd * 0.4 + ew), '#e8b0b4');
  }
  // eye
  if (!R.flat) {
    const bl = (o.t * 1.1 + o.ph) % 3 < 0.12 ? 0.2 : 1;
    fill(c, (cc) => ell(cc, hx + 6, hy - 3, 6.2, 6.2 * bl), '#ffffff');
    fill(c, (cc) => ell(cc, hx + 8, hy - 3, 3.2, 3.2 * bl), '#1a1220');
    stroke(c, (cc) => ell(cc, hx + 6, hy - 3, 6.2, 6.2 * bl), 2.2);
    if (o.cry) {
      const ph = (o.t * 1.4) % 1;
      fill(c, (cc) => ell(cc, hx + 9, hy + 3 + ph * 26, 3, 4.6), '#bfe6ff');
      stroke(c, (cc) => { cc.moveTo(hx + 12, hy + 16); cc.quadraticCurveTo(hx + 22, hy + 22, hx + 31, hy + 15); }, 3);
    }
  }
  legs.filter((l) => !l.far).forEach((l, i) => drawLeg(l, i + 2));
  c.restore();
}

function ref(c: Ctx, x: number, y: number, s: number, dir: number, ph: number, rot = 0, whistle = true) {
  c.save();
  c.translate(x, y);
  c.scale(s * dir, s);
  c.rotate(rot);
  const l1 = Math.sin(ph) * 16, l2 = -Math.sin(ph) * 16;
  limb(c, [[-6, -34], [-6 + l1 * 0.6, -16 - Math.max(0, -Math.cos(ph)) * 5], [-6 + l1, -2]], [7, 6, 5], '#222', '#111', 3);
  limb(c, [[8, -34], [8 + l2 * 0.6, -16], [8 + l2, -2]], [7, 6, 5], '#222', '#111', 3);
  cel(c, (cc) => rrect(cc, -16, -72, 32, 42, 9), '#2a2a33', '#16161c', 5);
  if (!R.flat) {
    stroke(c, (cc) => { for (let k = 0; k < 3; k++) { cc.moveTo(-14, -62 + k * 11); cc.lineTo(14, -62 + k * 11); } }, 3, '#f5f5f5');
  }
  limb(c, [[10, -66], [24, -60 - (whistle ? 8 : 0)], [30, -74]], [5, 4.5, 4.5], '#2a2a33', '#16161c', 3);
  cel(c, (cc) => ell(cc, 0, -88, 15, 16), '#e9b98a', '#c88e5e', 4);
  fill(c, (cc) => ell(cc, 6, -88, 2.2, 2.4), '#1a1220');
  fill(c, (cc) => rrect(cc, 6, -83, 12, 4, 2), '#e0383f');
  cel(c, (cc) => ell(cc, 0, -100, 15, 7), '#222', '#111', 3, R.lw * 0.8);
  c.restore();
}

function stars(c: Ctx, cx: number, cy: number, r: number, t: number, n = 5) {
  for (let i = 0; i < n; i++) {
    const a = t * 6 + (i / n) * Math.PI * 2;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.4;
    fill(c, (cc) => { for (let k = 0; k < 5; k++) { const aa = (k / 5) * Math.PI * 2 - Math.PI / 2; cc.lineTo(x + Math.cos(aa) * 9, y + Math.sin(aa) * 9); const ab = aa + Math.PI / 5; cc.lineTo(x + Math.cos(ab) * 4, y + Math.sin(ab) * 4); } cc.closePath(); }, '#ffd23f');
  }
}

function pitch(c: Ctx, w: number, h: number, t: number) {
  fill(c, (cc) => cc.rect(0, 0, w, h), '#2e8f4a');
  for (let i = 0; i < 8; i++) fill(c, (cc) => cc.rect(i * (w / 8), h * 0.28, w / 8, h), i % 2 ? '#37a054' : '#2e8f4a');
  // sky + stands
  fill(c, (cc) => cc.rect(0, 0, w, h * 0.28), '#1c2a5c');
  fill(c, (cc) => cc.rect(0, h * 0.14, w, h * 0.14), '#3a3f78');
  const cols = ['#ffd23f', '#ff6b6b', '#6bd0ff', '#ffffff'];
  for (let k = 0; k < 4; k++) {
    c.beginPath();
    for (let i = k; i < 46; i += 4) {
      const px = (i + 0.5) * (w / 46), py = h * 0.2 + (i % 3) * 14;
      const bounce = Math.abs(Math.sin(t * (3 + (i % 5) * 0.6) + i)) * 8;
      c.moveTo(px + 8, py - bounce);
      c.arc(px, py - bounce, 8, 0, Math.PI * 2);
    }
    c.fillStyle = cols[k];
    c.fill();
  }
  // lines
  c.strokeStyle = 'rgba(255,255,255,.85)';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(0, h * 0.36);
  c.lineTo(w, h * 0.36);
  c.moveTo(w * 0.5, h * 0.36);
  c.lineTo(w * 0.5, h);
  c.stroke();
  c.beginPath();
  c.ellipse(w * 0.5, h * 0.72, 70, 36, 0, 0, Math.PI * 2);
  c.stroke();
  // goal (right)
  c.strokeStyle = '#fff';
  c.lineWidth = 5;
  c.strokeRect(w - 62, h * 0.4, 56, h * 0.3);
  c.lineWidth = 1.5;
  c.strokeStyle = 'rgba(255,255,255,.6)';
  for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(w - 62 + i * 9, h * 0.4); c.lineTo(w - 62 + i * 9, h * 0.7); c.stroke(); }
  for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(w - 62, h * 0.4 + i * (h * 0.05)); c.lineTo(w - 6, h * 0.4 + i * (h * 0.05)); c.stroke(); }
}

function ball(c: Ctx, x: number, y: number, r: number, rot: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  cel(c, (cc) => ell(cc, 0, 0, r, r), '#ffffff', '#cfd3dd', 4, R.lw * 0.9);
  fill(c, (cc) => { for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; cc.lineTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45); } cc.closePath(); }, '#222');
  c.restore();
}

export function drawScreen(c: Ctx, w: number, h: number, mode: ScreenMode, t: number, lt: number) {
  c.save();
  c.beginPath();
  rrect(c, 0, 0, w, h, 14);
  c.clip();
  const g = h * 0.86; // ground line for donkeys
  const A1 = '#2f6bff', A2 = '#ffffff', B1 = '#ffd23f', B2 = '#d62839';
  if (mode === 'logo') {
    fill(c, (cc) => cc.rect(0, 0, w, h), '#16113a');
    for (let i = 0; i < 6; i++) fill(c, (cc) => ell(cc, w / 2, h / 2, 60 + i * 60 + Math.sin(t * 2 + i) * 8, 40 + i * 36), i % 2 ? '#1d1650' : '#251c66');
    c.fillStyle = '#ffd23f';
    c.font = `700 70px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('হাসির আড্ডা', w / 2, h / 2 + 10);
    c.fillStyle = '#ffffff';
    c.font = `700 26px ${FONT}`;
    c.fillText('LIVE  •  STAND-UP NIGHT', w / 2, h / 2 + 56);
  } else if (mode === 'match' || mode === 'dive') {
    pitch(c, w, h, t);
    const bx = w * 0.5 + Math.sin(t * 0.9) * w * 0.22;
    const by = g - 10 - Math.abs(Math.sin(t * 4.2)) * 26;
    const run = 1;
    if (mode === 'match') {
      const ds = [
        { x: w * 0.5 + Math.sin(t * 0.9 + 0.3) * w * 0.25 - 40, j: A1, j2: A2, n: '1' },
        { x: w * 0.5 + Math.sin(t * 0.9 - 0.5) * w * 0.3 + 10, j: B1, j2: B2, n: '7' },
        { x: w * 0.28 + Math.sin(t * 0.7 + 2) * w * 0.12, j: A1, j2: A2, n: '5' },
        { x: w * 0.72 + Math.sin(t * 0.8 + 4) * w * 0.12, j: B1, j2: B2, n: '9' },
      ];
      ds.forEach((d, i) => {
        const vx = Math.cos(t * (i < 2 ? 0.9 : 0.75) + i);
        donkey(c, d.x, g + (i % 2) * 10 - 6, 0.82, vx >= 0 ? 1 : -1, { ph: t * 9 + i * 1.3, run, jersey: d.j, jersey2: d.j2, num: d.n, t: t + i });
      });
      ball(c, bx, by, 13, t * 6);
      ref(c, w * 0.62 + Math.sin(t * 0.6) * w * 0.2, g + 20, 0.9, 1, t * 8);
    } else {
      // Neymar dive: run → tap → fly → roll & wail → ref arrives → kick the ref
      const u = lt % 7;
      let dx = w * 0.3, dy = g, rot = 0, flail = 0, ph = t * 10, runK = 1, cry = 0;
      if (u < 1.6) dx = w * 0.18 + (u / 1.6) * w * 0.26;
      else if (u < 2.1) {
        const k = (u - 1.6) / 0.5;
        dx = w * 0.44 + k * 70;
        dy = g - Math.sin(k * Math.PI) * 90;
        rot = -k * 3.2;
        flail = 0.6;
        runK = 0.3;
      } else if (u < 4.6) {
        const k = (u - 2.1) / 2.5;
        dx = w * 0.44 + 70 + Math.sin(k * 14) * 5;
        dy = g + 18;
        rot = -3.2 - Math.sin(k * 9) * 0.45 - k * 3.1;
        flail = 0.8;
        runK = 0;
        cry = 1;
      } else {
        dx = w * 0.44 + 70;
        dy = g + 18;
        rot = -6.3 + (u > 6 ? Math.min(1, (u - 6) / 0.6) * 0.0 : 0);
        runK = 0;
        flail = 0.15;
        cry = 1;
      }
      const defX = u < 1.5 ? w * 0.7 - (u / 1.5) * w * 0.22 : u < 2.1 ? w * 0.48 : w * 0.48 + sat((u - 2.1) / 1.2) * 20;
      donkey(c, defX, g + 6, 0.82, -1, { ph: t * 9, run: u < 1.5 ? 1 : 0.2, jersey: B1, jersey2: B2, num: '4', t, mouth: 0 });
      donkey(c, dx, dy, 0.9, 1, { ph, run: runK, jersey: A1, jersey2: A2, num: '1', t, rot, flail, cry });
      if (u > 2.6 && u < 4.6) {
        // whistle blasts + ref sprints in
        const rk = smooth((u - 2.6) / 1.6);
        ref(c, w * 0.95 - rk * w * 0.38, g + 22, 1, -1, t * 12);
        c.fillStyle = '#fff';
        c.font = `700 30px ${FONT}`;
        c.textAlign = 'center';
        c.fillText('PHEEEE!', w * 0.8 - rk * w * 0.3, g - 80 + Math.sin(t * 20) * 3);
      }
      if (u >= 4.6) {
        const k = sat((u - 4.9) / 1.4);
        if (u < 4.9) ref(c, w * 0.57, g + 22, 1, -1, 0);
        else {
          // ref gets booted into orbit — gravity arc
          const rx = w * 0.57 + k * w * 0.9, ry = g + 22 - (k * 340 - 300 * k * k) * 1.2;
          ref(c, rx, ry, 1, -1, 0, k * 12, false);
          stars(c, w * 0.52, g - 30, 30 * (1 - k * 0.5), t, 5);
        }
        if (u < 5.6) { c.fillStyle = '#ffd23f'; c.font = `700 44px ${FONT}`; c.textAlign = 'center'; c.fillText('THWACK!', w * 0.5, h * 0.3); }
      }
      ball(c, w * 0.62, g - 10, 13, 0);
    }
    // broadcast bug
    fill(c, (cc) => rrect(cc, 14, 12, 160, 36, 8), 'rgba(10,10,30,.85)');
    c.fillStyle = '#ff4d4d';
    c.beginPath();
    c.arc(34, 30, 7 + Math.sin(t * 6) * 1.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff';
    c.font = `700 22px ${FONT}`;
    c.textAlign = 'left';
    c.fillText('গাধা লিগ  LIVE', 50, 38);
  } else if (mode === 'doctor') {
    fill(c, (cc) => cc.rect(0, 0, w, h), '#0f1f4a');
    // night moon + stars
    for (let i = 0; i < 26; i++) {
      const sx = (i * 137) % w, sy = (i * 71) % (h * 0.7);
      c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
      fill(c, (cc) => ell(cc, sx, sy, 2.2, 2.2), '#fff');
    }
    c.globalAlpha = 1;
    cel(c, (cc) => ell(cc, w * 0.82, h * 0.26, 46, 46), '#ffe9a8', '#e4c46c', 8);
    // prescription paper
    c.save();
    c.translate(w * 0.34, h * 0.52);
    c.rotate(-0.08 + Math.sin(t * 1.3) * 0.02);
    cel(c, (cc) => rrect(cc, -150, -130, 300, 260, 10), '#fffdf4', '#e3dcc6', 8);
    c.fillStyle = '#1b3a8a';
    c.font = `700 74px ${FONT}`;
    c.textAlign = 'left';
    c.fillText('℞', -128, -58);
    const wr = sat(lt / 1.6);
    stroke(c, (cc) => {
      for (let i = 0; i < 4; i++) {
        const prog = clamp(wr * 4 - i, 0, 1);
        if (prog <= 0) continue;
        const y = -20 + i * 30;
        cc.moveTo(-120, y);
        for (let k = 1; k <= 14; k++) { const xx = -120 + (k / 14) * 230 * prog; cc.lineTo(xx, y + (k % 2 ? -8 : 6)); }
      }
    }, 4, '#2563eb');
    c.restore();
    // pill bouncing with Zzz
    const py = h * 0.62 - Math.abs(Math.sin(t * 3)) * 60;
    c.save();
    c.translate(w * 0.74, py);
    c.rotate(Math.sin(t * 2.2) * 0.5 + 0.4);
    cel(c, (cc) => { rrect(cc, -52, -22, 52, 44, 22); }, '#ffffff', '#cfd6ea', 6);
    cel(c, (cc) => { rrect(cc, 0, -22, 52, 44, 22); }, '#ff5d73', '#c93a50', 6);
    c.restore();
    for (let i = 0; i < 3; i++) {
      const k = ((t * 0.5 + i / 3) % 1);
      c.globalAlpha = 1 - k;
      c.fillStyle = '#cfe0ff';
      c.font = `700 ${34 + i * 10}px ${FONT}`;
      c.fillText('Z', w * 0.62 + k * 90 + i * 24, h * 0.42 - k * 120);
    }
    c.globalAlpha = 1;
    c.fillStyle = '#ffd23f';
    c.font = `700 38px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('হাই-ডোজ  স্লিপিং পিল', w * 0.5, h * 0.93);
  } else {
    // FINAL — stadium night, scoreboard, #1 donkey glowing, bet slip stamp
    pitch(c, w, h, t);
    c.fillStyle = 'rgba(8,6,30,.52)';
    c.fillRect(0, 0, w, h);
    // scoreboard
    fill(c, (cc) => rrect(cc, w * 0.18, 12, w * 0.64, 70, 12), '#0b0b1d');
    c.fillStyle = '#ffd23f';
    c.font = `700 34px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('ফাইনাল  •  গাধা FC  ০ – ০  গাধা UTD', w / 2, 56);
    const flash = Math.sin(t * 8) > 0;
    // sweeping searchlights
    for (let i = 0; i < 2; i++) {
      const a = Math.sin(t * 0.8 + i * 2) * 0.5;
      c.fillStyle = 'rgba(255,255,220,.13)';
      c.beginPath();
      c.moveTo(w * (0.25 + i * 0.5), h);
      c.lineTo(w * (0.25 + i * 0.5) + Math.sin(a) * 300 - 50, 0);
      c.lineTo(w * (0.25 + i * 0.5) + Math.sin(a) * 300 + 50, 0);
      c.closePath();
      c.fill();
    }
    donkey(c, w * 0.36, g, 1.05, 1, { ph: t * 6, run: 0.6, jersey: A1, jersey2: A2, num: '1', t });
    // glow ring on #1
    c.strokeStyle = rgba('#ffd23f', 0.5 + 0.4 * Math.sin(t * 6));
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(w * 0.36 + 10, g - 70, 90, 100, 0, 0, Math.PI * 2);
    c.stroke();
    donkey(c, w * 0.66, g + 4, 0.85, -1, { ph: t * 6 + 2, run: 0.6, jersey: B1, jersey2: B2, num: '8', t });
    // bet slip
    c.save();
    c.translate(w * 0.5, h * 0.4);
    const pop = clamp((lt - 0.4) * 3, 0, 1);
    c.scale(0.4 + 0.6 * pop, 0.4 + 0.6 * pop);
    c.rotate(-0.07);
    cel(c, (cc) => rrect(cc, -168, -52, 336, 104, 8), '#fffdf4', '#ddd6bf', 6);
    c.fillStyle = '#1b3a8a';
    c.font = `700 30px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('সব সেভিংস ➜ ১ নম্বর গাধা', 0, -8);
    c.fillStyle = '#d62839';
    c.font = `700 34px ${FONT}`;
    c.fillText(flash ? 'BET  ৳ ALL IN' : 'BET  ৳ ALL IN ', 0, 34);
    c.restore();
  }
  // scanline sheen + projector flicker
  c.globalAlpha = 0.06 + 0.03 * Math.sin(t * 50);
  fill(c, (cc) => cc.rect(0, 0, w, h), '#ffffff');
  c.globalAlpha = 0.07;
  c.beginPath();
  for (let y = 0; y < h; y += 6) c.rect(0, y, w, 2);
  c.fillStyle = '#000000';
  c.fill();
  c.globalAlpha = 1;
  c.restore();
  void mix;
  void capsuleSub;
}
