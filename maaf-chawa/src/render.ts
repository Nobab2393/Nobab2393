// Frame compositor: film, character sheet, movement test. Logical canvas is 1080x1920 (9:16); scaled to any output size.
import { Ctx, KEY_LIGHT, PAL } from './draw';
import { C, TAU, clamp, eio, lerp, rgba, setGrade, sstep, backOut, V3, hash, eo } from './util';
import { drawBody, drawShadows, solve, standPose, gaitPose, GAITS, FIN, SEC0, secAt, TILT, Pose, ArmT } from './rig';
import { drawCat } from './cat';
import { drawBackdrop, drawDoorFront, drawDoorway, drawFloor, drawForeground, drawGlows, WIN } from './world';
import { mixFace, blinkAmount, makeBlinks, drawHead, NEUTRAL, Face } from './face';
import { BLINKS, CAT_BLINKS, DURATION, SUBS, TM, T_PAPER, T_SLAM, camAt, catAt, faceState, gradeAt, heroAt, mouthFor, secTrack, windAt, worldAt, CUES, audioEvents } from './story';

export const FONT = '"Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Vrinda", sans-serif';

// ---------- text helpers ----------
function wrapRuns(ctx: Ctx, text: string, maxW: number): { w: string; key: boolean }[][] {
  const words: { w: string; key: boolean }[] = [];
  let key = false;
  for (const part of text.split('*')) {
    for (const w of part.split(' ')) if (w) words.push({ w, key });
    key = !key;
  }
  const lines: { w: string; key: boolean }[][] = [[]];
  let cur = 0;
  const sp = ctx.measureText(' ').width;
  for (const wd of words) {
    const wl = ctx.measureText(wd.w).width;
    if (cur + wl > maxW && lines[lines.length - 1].length) { lines.push([]); cur = 0; }
    lines[lines.length - 1].push(wd); cur += wl + sp;
  }
  return lines;
}
export function drawSubtitle(ctx: Ctx, text: string, yBottom: number, scale = 1, size = 66) {
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const lines = wrapRuns(ctx, text, 940);
  const lh = size * 1.28;
  const sp = ctx.measureText(' ').width;
  ctx.translate(540, yBottom); ctx.scale(scale, scale);
  lines.forEach((ln, i) => {
    const y = -(lines.length - 1 - i) * lh;
    const total = ln.reduce((s, w) => s + ctx.measureText(w.w).width, 0) + sp * (ln.length - 1);
    let x = -total / 2;
    for (const wd of ln) {
      ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.26; ctx.strokeStyle = '#120a12';
      ctx.strokeText(wd.w, x, y);
      ctx.fillStyle = wd.key ? '#FFD83A' : '#ffffff';
      ctx.fillText(wd.w, x, y);
      x += ctx.measureText(wd.w).width + sp;
    }
  });
  ctx.restore();
}
function strokeText(ctx: Ctx, s: string, x: number, y: number, size: number, fill = '#fff', stroke = '#120a12', align: CanvasTextAlign = 'center') {
  ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.24; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y);
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}

// ---------- props ----------
const P3 = (v: V3): [number, number] => [v[0], v[1] + v[2] * TILT];
function mug(ctx: Ctx, cx: number, cy: number, tilt: number, t: number, wind: number, sip: boolean) {
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(tilt);
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect?.(-30, -34, 60, 66, 10);
  if (!ctx.roundRect) ctx.rect(-30, -34, 60, 66);
  ctx.fillStyle = C('#F3ECDD'); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = C('#CFC6B2'); ctx.fillRect(8, -40, 40, 90); // one cel shadow band (away from light)
  ctx.fillStyle = C('#D8564B'); ctx.fillRect(-34, -4, 70, 12);
  ctx.restore();
  ctx.lineWidth = 6.5; ctx.strokeStyle = C(PAL.ink); ctx.stroke();
  ctx.beginPath(); ctx.arc(32, -2, 16, -1.35, 1.35); ctx.lineWidth = 9; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = C('#F3ECDD'); ctx.stroke();
  ctx.fillStyle = C('#4a2c1c'); ctx.fillRect(-24, -30, 48, 8);
  ctx.restore();
  if (!sip) { // steam drifts downwind (+x)
    ctx.save(); ctx.strokeStyle = 'rgba(235,240,255,0.65)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.5 + i * 0.33) % 1;
      ctx.globalAlpha = (1 - ph) * 0.8; ctx.beginPath();
      for (let k = 0; k <= 10; k++) {
        const u = k / 10, yy = cy - 44 - u * 70 - ph * 26, xx = cx - 14 + i * 14 + Math.sin(u * 7 + t * 2.6 + i) * 7 + u * u * wind * 36;
        k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
function paperSheet(ctx: Ctx, cx: number, cy: number, t: number, rot: number, fold: number, lines: number) {
  const w = 74 * (fold >= 3 ? 0.5 : 1) * (fold >= 1 && fold < 3 ? 1 : 1) * (fold >= 4 ? 0.5 : 1);
  const h = 96 * (fold >= 1 ? 0.5 : 1) * (fold >= 2 ? 0.5 : 1) * (fold >= 3 ? 1 : 1);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = C('#FFFDF4'); ctx.strokeStyle = C(PAL.ink); ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fill();
  ctx.fillStyle = C('#E2DECC'); ctx.fillRect(w * 0.12, -h / 2, w * 0.38, h);
  if (fold === 0) { ctx.strokeStyle = C('#3b4a8f'); ctx.lineWidth = 3; for (let i = 0; i < Math.floor(lines); i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + 8, -h / 2 + 14 + i * 12); ctx.lineTo(-w / 2 + 8 + 40 + hash(i) * 14, -h / 2 + 14 + i * 12); ctx.stroke(); } }
  ctx.strokeStyle = C(PAL.ink); ctx.lineWidth = 5; ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.stroke();
  ctx.restore(); void t;
}
function glassesProp(ctx: Ctx, x: number, y: number) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#14131d'; ctx.strokeStyle = '#07070c'; ctx.lineWidth = 5;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 30, 0, 26, 20, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(6, -4); ctx.stroke(); ctx.restore();
}
let paperStart: { x: number; y: number } | null = null;
function paperFlight(t: number): { x: number; y: number; rot: number } | null {
  if (t < T_PAPER) return null;
  if (!paperStart) {
    const h = heroAt(T_PAPER);
    const sk = solve(h.pose);
    const p = P3(sk.wr[0]);
    paperStart = { x: h.x + p[0] * h.s, y: h.y + p[1] * h.s };
  }
  const u = t - T_PAPER, vx = 330, vy = -820, g = 2300, fy = 1610;
  const tl = (-vy + Math.sqrt(vy * vy + 2 * g * (fy - paperStart.y))) / g;
  let x = paperStart.x + vx * Math.min(u, tl), y = paperStart.y + vy * Math.min(u, tl) + 0.5 * g * Math.min(u, tl) ** 2;
  if (u > tl) { // bounce once, then slide to rest (friction)
    const b = u - tl, bv = -vy * 0.22 - 0 + (vy + g * tl) * -0.28;
    const bt = Math.min(b, 0.32);
    y = fy + (b < 0.32 ? bv * bt + 0.5 * g * bt * bt : 0);
    x += 60 * (1 - Math.exp(-b * 4));
  }
  return { x, y, rot: u * 9 * Math.exp(-u * 0.9) };
}

// ---------- hero ----------
function drawHero(ctx: Ctx, t: number, g: ReturnType<typeof gradeAt>, wind: number, neon: number) {
  const hero = heroAt(t);
  const fs = faceState(t);
  const sec = secAt(secTrack(), t);
  const mouth = mouthFor(t);
  const sk = solve(hero.pose);
  setGrade(g.ch);
  ctx.save();
  ctx.translate(hero.x, hero.y); ctx.scale(hero.s, hero.s);
  drawShadows(ctx, sk, hero.pose, KEY_LIGHT, hero.backlit > 0.5 ? 0.18 : 0.4, neon > 0.5 ? '#1a0630' : '#0a0c24');
  const tf = t < 21.4 ? 1 : 1;
  void tf;
  const mugFn = (c: Ctx, w: V3, d: V3) => {
    const p = P3(w), e = P3([w[0] + d[0], w[1] + d[1], w[2] + d[2]]);
    const dy = e[1] - p[1];
    const sip = dy < -20 && t > 30 && t < 32.3;
    const sd = hero.pose.yaw < 0 ? -1 : 1;
    mug(c, p[0] + sd * 44 + (e[0] - p[0]) * 20, p[1] + (e[1] - p[1]) * 20 - 6, sip ? -0.55 * sd * -1 : 0, t, wind, sip);
  };
  const w0 = (c: Ctx, w: V3, d: V3) => {
    const p = P3(w), e = P3([w[0] + d[0], w[1] + d[1], w[2] + d[2]]);
    const px = p[0] + (e[0] - p[0]) * 44, py = p[1] + (e[1] - p[1]) * 44;
    if (hero.glassesHand) glassesProp(c, px, py - 8);
    else if (hero.paper) {
      const fold = t < 26.5 ? 0 : t < 26.95 ? 1 : t < 27.4 ? 2 : t < 27.85 ? 3 : 4;
      paperSheet(c, px + 6, py - 14, t, -0.15, fold, clamp((t - 23.3) * 2.6, 0, 8));
    }
  };
  drawBody(ctx, hero.pose, sk, {
    head: { face: fs.face, mouth, blink: fs.blink, t, sway: 0, glint: fs.glint, talkAmt: mouth.open },
    sec, L: KEY_LIGHT, props: { hand0: w0, hand1: mugFn },
  });
  ctx.restore();
}

// ---------- dust kicked up by each sprint footfall (gravity-free puffs drifting downwind) ----------
let RUN_STEPS: { t: number; x: number; y: number }[] | null = null;
function drawDust(ctx: Ctx, t: number, wind: number) {
  if (t < TM.run0 || t > TM.run1 + 1.2) return;
  if (!RUN_STEPS) {
    RUN_STEPS = audioEvents().filter((e) => e.type === 'run').map((e) => {
      const h = heroAt(e.t), sk = solve(h.pose);
      const i = h.pose.feet[0].y < h.pose.feet[1].y ? 0 : 1;
      const a = sk.ankles[i];
      return { t: e.t, x: h.x + a[0] * h.s, y: h.y + (a[1] + a[2] * TILT + 22) * h.s };
    });
  }
  for (const p of RUN_STEPS) {
    const u = t - p.t;
    if (u < 0 || u > 0.6) continue;
    for (let k = 0; k < 4; k++) {
      const r = 12 + u * 80 + k * 5;
      ctx.fillStyle = `rgba(226,218,240,${(1 - u / 0.6) * 0.55})`;
      ctx.beginPath();
      ctx.arc(p.x - 26 * (k + 1) * u * 1.2 + wind * 22 * u, p.y - u * 70 - k * 7, r, 0, TAU);
      ctx.fill();
    }
  }
}

// ---------- the film ----------
export function renderFilm(ctx: Ctx, W: number, H: number, t: number) {
  t = clamp(t, 0, DURATION);
  ctx.save();
  ctx.scale(W / 1080, H / 1920);
  ctx.fillStyle = '#0b0f24'; ctx.fillRect(0, 0, 1080, 1920);
  const cam = camAt(t);
  const ws = worldAt(t, cam.x, cam.z);
  const hero = heroAt(t);
  const g = gradeAt(t, ws.flash, ws.neon, hero.backlit);
  ctx.save();
  ctx.translate(540 + cam.sx, 960 + cam.sy);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
  setGrade(g.bg);
  drawBackdrop(ctx, ws);
  drawDoorway(ctx, ws);
  drawFloor(ctx, ws);
  // cat on the sill
  setGrade(g.bg);
  drawCat(ctx, 860, WIN.y + WIN.h + 18, 0.95, catAt(t), t, blinkAmount(CAT_BLINKS, t), ws.wind);
  if (!hero.late) drawHero(ctx, t, g, ws.wind, ws.neon);
  setGrade(g.bg);
  drawDoorFront(ctx, ws);
  if (hero.late) {
    drawHero(ctx, t, g, ws.wind, ws.neon);
    const pf = paperFlight(t);
    if (pf) { setGrade(g.ch); paperSheet(ctx, pf.x, pf.y, t, pf.rot, 4, 0); }
  }
  drawDust(ctx, t, ws.wind);
  setGrade(g.bg);
  drawForeground(ctx, ws);
  drawGlows(ctx, ws);
  ctx.restore();

  // ---- screen-space overlays ----
  if (ws.flash > 0.02) { ctx.fillStyle = `rgba(225,235,255,${ws.flash * 0.35})`; ctx.fillRect(0, 0, 1080, 1920); }
  if (t > TM.drop && t < TM.drop + 0.18) { ctx.fillStyle = `rgba(255,120,230,${0.55 * (1 - (t - TM.drop) / 0.18)})`; ctx.fillRect(0, 0, 1080, 1920); }
  if (t > TM.snap && t < TM.snap + 0.1) { ctx.fillStyle = `rgba(255,255,255,${0.4 * (1 - (t - TM.snap) / 0.1)})`; ctx.fillRect(0, 0, 1080, 1920); }
  // speed lines during the sprint
  if (t > TM.run0 + 0.1 && t < TM.run1 + 0.4) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const y = 200 + hash(i * 3.3) * 1500, x = ((1 - ((t * 2.4 + hash(i)) % 1)) * 1500) - 200;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 160 + hash(i * 9) * 220, y); ctx.stroke();
    }
  }
  // record-scratch freeze tint
  if (t > TM.scratch && t < TM.snap) { ctx.fillStyle = 'rgba(10,10,30,0.18)'; ctx.fillRect(0, 0, 1080, 1920); }
  // title
  if (t > 0.2 && t < 4.4) {
    const a = sstep(0.2, 0.7, t) * (1 - sstep(3.7, 4.4, t));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - eo(clamp((t - 0.2) / 0.6, 0, 1))) * -40);
    strokeText(ctx, '২০২৬-এর সেরা মাফ চাওয়া!', 540, 250, 74, '#FFD83A');
    strokeText(ctx, 'শেষ পর্যন্ত দেখুন…', 540, 330, 44, '#ffffff');
    ctx.restore();
  }
  // subtitles (bottom, never over the face)
  const sub = SUBS.find((s) => t >= s.t0 - 0.02 && t <= s.t1 + 0.25);
  if (sub) {
    const pop = backOut(clamp((t - sub.t0) / 0.14, 0, 1));
    drawSubtitle(ctx, sub.text, 1790, lerp(0.88, 1, pop));
  }
  // censor beep badge
  const beep = CUES.find((c) => c.kind === 'beep' && t >= c.t0 && t <= c.t1);
  if (beep) {
    const k = 1 + 0.06 * Math.sin(t * 60);
    ctx.save(); ctx.translate(540, 360); ctx.scale(k, k);
    ctx.fillStyle = '#e5233b'; ctx.strokeStyle = '#120a12'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-170, -48, 340, 96, 22) : ctx.rect(-170, -48, 340, 96); ctx.fill(); ctx.stroke();
    strokeText(ctx, 'BEEP', 0, 24, 62, '#fff', '#5a0a14');
    ctx.restore();
  }
  // end card
  if (t > TM.card) {
    const u = clamp((t - TM.card) / 0.5, 0, 1), pop = backOut(u);
    ctx.save(); ctx.translate(540, 560); ctx.scale(pop, pop);
    ctx.fillStyle = 'rgba(10,8,24,0.62)'; ctx.strokeStyle = '#FFD83A'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-480, -190, 960, 380, 40) : ctx.rect(-480, -190, 960, 380); ctx.fill(); ctx.stroke();
    strokeText(ctx, 'Tag that', 0, -70, 84, '#ffffff');
    strokeText(ctx, 'fake emotional friend!', 0, 30, 82, '#FFD83A');
    strokeText(ctx, 'ট্যাগ করুন সেই ফেক ইমোশনাল বন্ধুকে!', 0, 120, 46, '#ffffff');
    ctx.restore();
    // bouncing arrow
    const by = Math.abs(Math.sin(t * 5)) * 26;
    ctx.save(); ctx.translate(540, 830 - by); ctx.fillStyle = '#FFD83A'; ctx.strokeStyle = '#120a12'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-40, -30); ctx.lineTo(40, -30); ctx.lineTo(40, 0); ctx.lineTo(70, 0); ctx.lineTo(0, 60); ctx.lineTo(-70, 0); ctx.lineTo(-40, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  void T_SLAM; void windAt; void eio; void rgba; void mixFace; void makeBlinks; void NEUTRAL; void BLINKS;
  ctx.restore();
}

// ---------- character sheet ----------
const SHEET_FACES: [string, Record<string, number>, Partial<Face>][] = [
  ['NEUTRAL', {}, {}],
  ['JOY', { joy: 1 }, {}],
  ['SAD · TEARS', { grief: 1 }, {}],
  ['ANGER', { anger: 1 }, {}],
  ['SHOCK', { shock: 1 }, {}],
  ['FEAR', { fear: 1 }, {}],
  ['DISGUST', { disgust: 1 }, {}],
  ['SAVAGE SMIRK', { savage: 1 }, { glasses: 1 }],
  ['THINKING', { think: 1 }, {}],
  ['LOVE / RELIEF', { love: 1 }, {}],
];
export function renderSheet(ctx: Ctx, W: number, H: number, t: number) {
  ctx.save();
  ctx.scale(W / 1700, H / 1000);
  ctx.fillStyle = '#f5ecd9'; ctx.fillRect(0, 0, 1700, 1000);
  ctx.fillStyle = '#e9dcc0'; for (let i = 0; i < 40; i++) ctx.fillRect(0, i * 26, 1700, 2);
  setGrade({ tint: [255, 255, 255], amt: 0, mul: 1 });
  strokeText(ctx, 'CHARACTER SHEET · রাফি (RAFI)', 40, 74, 54, '#1b1230', '#f5ecd9', 'left');
  ctx.font = `600 21px ${FONT}`; ctx.fillStyle = '#4a3d62'; ctx.textAlign = 'left';
  ctx.fillText('Locked design: messy black hair + ahoge · brown skin · mustard hoodie · indigo jeans · white/red sneakers · chain', 42, 112);
  const views: [string, number, number][] = [['FRONT', 0, 0], ['SIDE', 1.5708, 1.5708], ['BACK', Math.PI, Math.PI]];
  const f0 = mixFace({});
  views.forEach(([label, yaw], i) => {
    const p: Pose = standPose();
    p.yaw = yaw; p.hYaw = i === 1 ? 1.0 : i === 2 ? Math.PI : 0; p.feet.forEach((f) => (f.yaw = yaw));
    p.breath = Math.sin(t * 1.7) * 0.5; p.px = Math.sin(t * 0.9) * 4;
    p.arms[0] = { x: 44, y: 206, z: 4, pole: 0.2, fing: FIN.relax.slice() };
    const sk = solve(p);
    ctx.save(); ctx.translate(140 + i * 290, 880); ctx.scale(0.62, 0.62);
    ctx.fillStyle = 'rgba(40,30,70,0.12)'; ctx.beginPath(); ctx.ellipse(0, 20, 130, 24, 0, 0, TAU); ctx.fill();
    drawShadows(ctx, sk, p, KEY_LIGHT, 0.22, '#3a2a5a');
    drawBody(ctx, p, sk, { head: { face: f0, mouth: { open: 0, width: 1, round: 0, teeth: 0 }, blink: blinkAmount([1.3, 3.8, 6.2], t % 8), t, sway: 0, glint: 0, talkAmt: 0 }, sec: SEC0, L: KEY_LIGHT });
    ctx.restore();
    ctx.font = `800 26px ${FONT}`; ctx.fillStyle = '#1b1230'; ctx.textAlign = 'center'; ctx.fillText(label, 140 + i * 290, 930);
  });
  // face states
  strokeText(ctx, 'FACE STATES', 1075, 150, 34, '#1b1230', '#f5ecd9', 'center');
  SHEET_FACES.forEach(([label, mix, over], i) => {
    const col = i % 5, row = Math.floor(i / 5);
    const cy = 300 + row * 300;
    const x = 1000 + col * 150;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b1230'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 72, cy - 125, 138, 262, 18) : ctx.rect(x - 72, cy - 125, 138, 262); ctx.fill(); ctx.stroke();
    const f = mixFace(mix, over);
    ctx.save(); ctx.translate(x - 3, cy - 12); ctx.scale(0.5, 0.5);
    ctx.beginPath(); ctx.rect(-130, -200, 260, 350); ctx.clip();
    drawHead(ctx, { face: f, mouth: { open: 0, width: 1, round: 0, teeth: 0 }, blink: blinkAmount([1.7, 4.2], t % 6), psi: 0, pitch: 0, L: KEY_LIGHT, t, tuftX: Math.sin(t * 3) * 3, tuftY: 0, sway: 0, glint: 0, talkAmt: 0 });
    ctx.restore();
    ctx.font = `800 15px ${FONT}`; ctx.fillStyle = '#1b1230'; ctx.textAlign = 'center'; ctx.fillText(label, x - 3, cy + 122);
  });
  // palette
  const sw: [string, string][] = [['skin', PAL.skin], ['skin shade', PAL.skinSh], ['hair', PAL.hair], ['hoodie', PAL.hoodie], ['hoodie shade', PAL.hoodieSh], ['jeans', PAL.jeans], ['shoe', PAL.shoe], ['sole', PAL.sole]];
  sw.forEach(([n, c], i) => {
    ctx.fillStyle = c; ctx.strokeStyle = '#1b1230'; ctx.lineWidth = 3; ctx.fillRect(930 + i * 92, 870, 70, 44); ctx.strokeRect(930 + i * 92, 870, 70, 44);
    ctx.font = `600 13px ${FONT}`; ctx.fillStyle = '#1b1230'; ctx.textAlign = 'center'; ctx.fillText(n, 930 + i * 92 + 35, 934);
  });
  ctx.restore();
}

// ---------- movement test (treadmill with true parallax) ----------
export const MOVES = ['Idle', 'Sad walk', 'Walk', 'Strut', 'Angry walk', 'Run', 'Jump', 'Dance', 'Talk & gesture'] as const;
export function renderMove(ctx: Ctx, W: number, H: number, t: number, mode: number) {
  ctx.save();
  ctx.scale(W / 1080, H / 1920);
  setGrade({ tint: [255, 255, 255], amt: 0, mul: 1 });
  const GY = 1420;
  // sky bands
  ctx.fillStyle = '#9ad4ff'; ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = '#b7e1ff'; ctx.fillRect(0, 400, 1080, 400);
  ctx.fillStyle = '#d2eeff'; ctx.fillRect(0, 800, 1080, 400);
  ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(840, 300, 90, 0, TAU); ctx.fill();
  const keys: [string, number, number, number][] = [
    ['Idle', 0, 0, 0], ['sad', 0.78, 0, 0], ['walk', 1.0, 0, 0], ['strut', 1.0, 0, 0], ['angry', 1.25, 0, 0], ['run', 2.0, 0, 0],
  ];
  const names = ['', 'sad', 'walk', 'strut', 'angry', 'run'];
  let phase = 0, speedPx = 0, style = GAITS.walk;
  let pose = standPose();
  const base = standPose();
  if (mode >= 1 && mode <= 5) {
    style = GAITS[names[mode]];
    const cps = keys[mode][1] * 0.78; // cycles per second
    phase = t * cps;
    speedPx = (style.S / style.d) * cps * (mode === 5 ? 0.78 : 1);
    pose = gaitPose(base, phase, 1.45, style, 1, 1);
  }
  const scroll = t * speedPx;
  const par = (p: number, fn: (off: number) => void) => { ctx.save(); fn(-(scroll * p) % 1200); ctx.restore(); };
  // clouds (slowest)
  par(0.05, (o) => { ctx.fillStyle = '#fff'; for (let i = -1; i < 4; i++) { const x = o + i * 400 + 100; ctx.beginPath(); ctx.ellipse(x, 220 + (i % 2) * 90, 130, 36, 0, 0, TAU); ctx.ellipse(x + 70, 230 + (i % 2) * 90, 90, 30, 0, 0, TAU); ctx.fill(); } });
  // hills
  par(0.15, (o) => { ctx.fillStyle = '#8fd19e'; for (let i = -1; i < 4; i++) { ctx.beginPath(); ctx.ellipse(o + i * 600 + 200, GY - 60, 420, 300, 0, Math.PI, 0); ctx.fill(); } });
  // buildings
  par(0.4, (o) => { for (let i = -1; i < 6; i++) { const bh = 420 + hash(i + 3) * 300; ctx.fillStyle = ['#ff9f7a', '#ffd27a', '#8fc7ff', '#c9a6ff'][((i % 4) + 4) % 4]; ctx.fillRect(o + i * 240, GY - 40 - bh, 200, bh); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6; ctx.strokeRect(o + i * 240, GY - 40 - bh, 200, bh); ctx.fillStyle = '#fff6c9'; for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) ctx.fillRect(o + i * 240 + 26 + c * 86, GY - 40 - bh + 30 + r * 64, 48, 36); } });
  // fence posts (mid, same speed as the ground feel)
  par(0.8, (o) => { for (let i = -1; i < 8; i++) { ctx.fillStyle = '#b07a4a'; ctx.fillRect(o + i * 200, GY - 140, 26, 140); ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5; ctx.strokeRect(o + i * 200, GY - 140, 26, 140); } ctx.fillStyle = '#b07a4a'; ctx.fillRect(o - 200, GY - 110, 2400, 18); });
  // ground, scrolls at EXACTLY the foot speed => planted feet
  ctx.fillStyle = '#7bc47f'; ctx.fillRect(0, GY, 1080, 600);
  ctx.fillStyle = '#5faa66'; ctx.fillRect(0, GY, 1080, 26);
  ctx.strokeStyle = '#4c9556'; ctx.lineWidth = 6;
  const sc = 0.95;
  const gs = (scroll * 1) % 160;
  for (let i = -1; i < 9; i++) { const x = i * 160 - gs; ctx.beginPath(); ctx.moveTo(x, GY + 30); ctx.lineTo(x - 70, 1920); ctx.stroke(); }
  // dust at feet when running
  // ---- hero ----
  const cx = 540, cy = GY + 80; void cx;
  let air = 0;
  if (mode === 0) { pose = standPose(); pose.yaw = -0.3; pose.hYaw = 0; pose.breath = Math.sin(t * 2.2) * 0.6; pose.px = Math.sin(t * 0.9) * 8; pose.roll = Math.sin(t * 0.9) * 0.03; pose.shrug = Math.sin(t * 2.2) * 3; pose.nRoll = Math.sin(t * 0.7) * 0.03; }
  if (mode === 6) { // jump: anticipation -> launch -> tucked flight -> landing squash -> recover
    const u = (t % 2.0) / 2.0;
    pose = standPose(); pose.yaw = -0.4; pose.hYaw = 0;
    const crouch = u < 0.2 ? eio(u / 0.2) : u < 0.28 ? 1 - (u - 0.2) / 0.08 : 0;
    const fly = u >= 0.28 && u < 0.7 ? (u - 0.28) / 0.42 : -1;
    const land = u >= 0.7 ? Math.exp(-(u - 0.7) * 12) * Math.cos((u - 0.7) * 22) : 0;
    pose.crouch = crouch * 95 + Math.max(0, land) * 80;
    pose.lean = crouch * 0.35 - (fly >= 0 ? 0.05 : 0) + Math.max(0, land) * 0.3;
    pose.arms[0] = { x: 40, y: lerp(205, 160, crouch), z: -crouch * 90, pole: 0.2, fing: FIN.relax.slice() };
    pose.arms[1] = { ...pose.arms[0] };
    if (fly >= 0) {
      const h = 4 * fly * (1 - fly); air = h * 330;
      pose.feet.forEach((f, i) => { f.y = air * 0 + h * 150 + 20; f.z = 30 + h * 30 * (i ? 1 : -0.2); f.pitch = -0.5; });
      const up = Math.sin(fly * Math.PI);
      pose.arms[0] = { x: 90, y: lerp(205, -40, up), z: 30, pole: 0.3, fing: FIN.open.slice() };
      pose.arms[1] = { ...pose.arms[0] };
      pose.shrug = 10;
    }
  }
  if (mode === 7) { // dance on the beat (140 BPM)
    const b = (t / (60 / 140));
    const k = Math.sin(b * Math.PI), bp = Math.abs(k);
    pose = standPose(); pose.yaw = Math.sin(b * Math.PI * 0.5) * 0.35; pose.hYaw = Math.sin(b * Math.PI * 0.5) * -0.2;
    pose.crouch = 20 + 26 * (1 - bp) + 20 * Math.max(0, Math.sin(b * Math.PI * 2));
    pose.px = k * 26; pose.roll = k * 0.07; pose.shrug = k * 10; pose.nRoll = k * 0.1; pose.nPitch = 0.08 * bp;
    const step = Math.floor(b) % 2;
    pose.feet[step].y = 38 * Math.pow(Math.sin((b % 1) * Math.PI), 1); pose.feet[step].z = 18; pose.feet[step].pitch = -0.2;
    const sw = Math.sin(b * Math.PI);
    pose.arms[0] = { x: 90 + sw * 40, y: lerp(60, -90, (sw + 1) / 2), z: 60, pole: 0.5, fing: FIN.open.slice() };
    pose.arms[1] = { x: 90 - sw * 40, y: lerp(60, -90, (-sw + 1) / 2), z: 60, pole: 0.5, fing: FIN.fist.slice() };
  }
  if (mode === 8) { // talk & gesture, cycling through story gestures
    const seq: ArmT[][] = [
      [{ x: 120, y: 120, z: 120, pole: 0.5, fing: FIN.open.slice() }, { x: 120, y: 120, z: 120, pole: 0.5, fing: FIN.open.slice() }],
      [{ x: 36, y: -12, z: 214, pole: 0.1, fing: FIN.point.slice() }, { x: 44, y: 205, z: 6, pole: 0.2, fing: FIN.relax.slice() }],
      [{ x: -48, y: 98, z: 94, pole: 0.7, fing: FIN.flat.slice() }, { x: 44, y: 205, z: 6, pole: 0.2, fing: FIN.relax.slice() }],
      [{ x: 130, y: 140, z: 60, pole: 0.5, fing: FIN.open.slice() }, { x: 130, y: 140, z: 60, pole: 0.5, fing: FIN.open.slice() }],
    ];
    const per = 2.0, k = Math.floor(t / per) % seq.length, u = eio(clamp(((t % per) / per) * 3, 0, 1));
    const prev = seq[(k + seq.length - 1) % seq.length];
    pose = standPose(); pose.yaw = -0.25; pose.hYaw = 0; pose.breath = Math.sin(t * 2) * 0.5;
    pose.arms = [0, 1].map((i) => { const a = prev[i], b = seq[k][i]; return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u), pole: lerp(a.pole, b.pole, u), fing: a.fing.map((f, j) => lerp(f, b.fing[j], u)) }; }) as [ArmT, ArmT];
    pose.nPitch = 0.05 * Math.abs(Math.sin(t * 7));
  }
  const sk = solve(pose);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
  drawShadows(ctx, sk, pose, KEY_LIGHT, 0.34, '#1d4a2c');
  const f = mixFace(mode === 4 ? { anger: 0.8 } : mode === 1 ? { sad: 0.8 } : mode === 5 ? { determination: 1, resolve: 0.9 } : mode === 7 ? { joy: 1 } : mode === 8 ? { joy: 0.3 } : mode === 6 ? { joy: 0.6, shock: 0.2 } : mode === 3 ? { smirk: 1 } : {});
  const mo = mode === 8 ? { open: 0.5 + 0.5 * Math.sin(t * 13), width: 1, round: 0, teeth: 0.3 } : { open: mode === 5 ? 0.3 + 0.2 * Math.sin(t * 11) : 0, width: 1, round: 0, teeth: 0 };
  drawBody(ctx, pose, sk, { head: { face: f, mouth: mo, blink: blinkAmount([0.8, 3.1, 5.6, 8.2, 10.9], t % 12), t, sway: 0, glint: 0, talkAmt: 0 }, sec: SEC0, L: KEY_LIGHT });
  ctx.restore();
  strokeText(ctx, `MOVEMENT TEST · ${MOVES[mode].toUpperCase()}`, 540, 140, 54, '#ffffff', '#1b1230');
  ctx.font = `700 25px ${FONT}`; ctx.fillStyle = '#1b1230'; ctx.textAlign = 'center';
  ctx.fillText('ground + 4 parallax layers scroll at foot speed → feet plant, never skate', 540, 200);
  void NEUTRAL; void air;
  ctx.restore();
}
