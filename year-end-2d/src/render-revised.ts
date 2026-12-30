import { H, W, drawLighting, drawWorldBack, drawWorldFront } from './world';
import { Frame, frameAt } from './director-revised';
import {
  ENV_DEFAULT, Face, HAND, NEUTRAL, PAL, Pose, basePose, drawCastShadow, drawCharacter, drawFaceChip, drawHandChip, faceOf, mixFace,
} from './rig';
import { Seg } from './script-revised';
import { clamp, easeOut, hash, lerp, smooth, frac } from './util';

export { W, H };
const FONT = '"Hind Siliguri","Noto Sans Bengali","Noto Sans","Nirmala UI","Vrinda","Bangla MN",system-ui,sans-serif';

let shadowCv: HTMLCanvasElement | null = null;
function getShadowCanvas(scale: number) {
  if (!shadowCv) shadowCv = document.createElement('canvas');
  const w = Math.ceil(1680 * scale); const h = Math.ceil(800 * scale);
  if (shadowCv.width !== w || shadowCv.height !== h) { shadowCv.width = w; shadowCv.height = h; }
  return shadowCv;
}

// ------------------------------------------------------------ subtitles
function drawSubtitle(ctx: CanvasRenderingContext2D, seg: Seg, t: number) {
  const size = 62;
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.textAlign = 'left';
  const space = ctx.measureText(' ').width;
  const toks = seg.words.filter((w) => !w.pause).map((w) => ({ w, width: ctx.measureText(w.show).width }));
  // include trailing punctuation shown on pauses
  const maxW = 940;
  const lines: typeof toks[] = [[]];
  let cur = 0;
  for (const tk of toks) {
    if (cur + tk.width > maxW && lines[lines.length - 1].length) { lines.push([]); cur = 0; }
    lines[lines.length - 1].push(tk); cur += tk.width + space;
  }
  const lh = size * 1.32;
  const bottom = 1800;
  const top = bottom - lh * lines.length;
  const fadeIn = clamp((t - (seg.t0 - 0.05)) / 0.12); const fadeOut = clamp(1 - (t - (seg.t1 + 0.2)) / 0.2);
  ctx.globalAlpha = Math.min(fadeIn, fadeOut);
  lines.forEach((ln, li) => {
    const lw = ln.reduce((a, b) => a + b.width + space, -space);
    let x = (W - lw) / 2; const y = top + lh * (li + 1) - 14;
    for (const tk of ln) {
      const spoken = t >= tk.w.t0 - 0.02;
      const col = tk.w.beep ? '#ff4d4d' : tk.w.key ? '#ffd400' : '#ffffff';
      ctx.lineWidth = 15; ctx.strokeStyle = '#12091c'; ctx.strokeText(tk.w.show, x, y);
      ctx.globalAlpha = Math.min(fadeIn, fadeOut) * (spoken ? 1 : 0.55);
      ctx.fillStyle = col; ctx.fillText(tk.w.show, x, y);
      ctx.globalAlpha = Math.min(fadeIn, fadeOut);
      x += tk.width + space;
    }
  });
  ctx.globalAlpha = 1;
}

function sticker(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, rot: number, fill: string, k: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  ctx.font = `900 ${size}px Impact, "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.26; ctx.strokeStyle = '#12091c'; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = fill; ctx.fillText(text, 0, 0);
  ctx.restore();
}

// ------------------------------------------------------------ main frame
export function renderFrame(ctx: CanvasRenderingContext2D, t: number, scale: number) {
  const fr: Frame = frameAt(t);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = '#10121f'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  const { cx, cy, z, sx, sy } = fr.cam;
  ctx.translate(540 + sx, 960 + sy); ctx.scale(z, z); ctx.translate(-cx, -cy);

  drawWorldBack(ctx, fr.world);
  drawLighting(ctx, fr.world);

  if (fr.visible) {
    // cast shadow: flattened animated silhouette of the puppet on the floor (one hard cel shape)
    const off = getShadowCanvas(scale);
    const sctx = off.getContext('2d')!;
    sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, off.width, off.height);
    sctx.setTransform(scale, 0, 0, scale, 300 * scale, -1000 * scale);
    drawCastShadow(sctx, fr.pose, fr.face, '#0a0620', fr.shadowK, 0.13);
    const sa = fr.world.power > 0.5 || fr.world.neon > 0.3 ? 0.34 : 0.14;
    ctx.save(); ctx.globalAlpha = sa; ctx.drawImage(off, -300, 1000, 1680, 800); ctx.restore();
    drawCharacter(ctx, fr.pose, fr.face, fr.env);
  }
  // dust kicked up by the run
  for (const d of fr.overlay.dust) {
    const k = d.age / 0.5;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = `rgba(235,225,240,${0.6 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(d.x + 30 + i * 22 * k * 1.6 + 14, d.y - 10 - i * 8 * k - 6 * k, 10 + i * 5 + 22 * k, 0, 7); ctx.fill();
    }
  }
  drawWorldFront(ctx, fr.world);
  // thrown paper (gravity arc toward the camera)
  const pp = fr.overlay.paper;
  if (pp) {
    ctx.save(); ctx.globalAlpha = pp.a; ctx.translate(pp.x, pp.y); ctx.rotate(pp.rot); ctx.scale(pp.s, pp.s);
    ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = '#17111f'; ctx.lineWidth = 6 / pp.s * 0.5 + 3; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.rect(-62, -82, 124, 164); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,20,60,0.4)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(62, 0); ctx.moveTo(0, -82); ctx.lineTo(0, 82); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // ---------- screen-space overlays
  const ov = fr.overlay;
  if (ov.burst > 0.02) { // impact burst on the shock cut
    ctx.save(); ctx.translate(540, 900);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + hash(i) * 0.1; const r0 = 320 + hash(i + 3) * 80; const r1 = r0 + 520 * ov.burst + 100;
      ctx.strokeStyle = i % 2 ? `rgba(255,230,90,${ov.burst})` : `rgba(255,255,255,${ov.burst})`; ctx.lineWidth = 6 + hash(i + 7) * 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
    }
    ctx.restore();
  }
  if (ov.speed > 0.02) { // speed lines
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * ov.speed})`; ctx.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const y = 300 + hash(i * 3) * 1300; const len = 260 + hash(i + 1) * 380; const x = ((frac(t * (3 + hash(i) * 3) + hash(i + 9)) * (W + 700)) - 350);
      ctx.lineWidth = 3 + hash(i + 5) * 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
    }
  }
  if (ov.flashWhite > 0.01) { ctx.fillStyle = `rgba(255,255,255,${clamp(ov.flashWhite) * 0.7})`; ctx.fillRect(0, 0, W, H); }
  // power cut darkness vignette bars (hard cel bands)
  // BEEP sticker + CTA
  if (ov.beep) sticker(ctx, 'BEEP!', 540 + Math.sin(t * 40) * 5, 560 + Math.cos(t * 33) * 4, 150, -0.08 + Math.sin(t * 25) * 0.03, '#ff4d4d', 1 + 0.06 * Math.sin(t * 30));
  if (ov.cta > 0.01) {
    const k = easeOut(ov.cta) + (ov.cta < 1 ? 0 : 0.03 * Math.sin((t - 27) * 6));
    ctx.save(); ctx.translate(540, 250); ctx.rotate(-0.03); ctx.scale(k, k);
    ctx.fillStyle = '#12091c'; ctx.beginPath(); ctx.roundRect(-470, -92, 940, 184, 40); ctx.fill();
    ctx.fillStyle = '#ffd400'; ctx.beginPath(); ctx.roundRect(-458, -80, 916, 160, 32); ctx.fill();
    ctx.fillStyle = '#12091c'; ctx.font = `900 74px Impact, "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('TAG THAT FAKE', 0, -28); ctx.fillStyle = '#e8483f'; ctx.fillText('EMOTIONAL FRIEND!', 0, 40);
    ctx.restore();
  }
  if (fr.seg) drawSubtitle(ctx, fr.seg, t);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ------------------------------------------------------------ character sheet
function label(ctx: CanvasRenderingContext2D, txt: string, x: number, y: number, size = 34, col = '#2a2140', align: CanvasTextAlign = 'center') {
  ctx.font = `800 ${size}px ${FONT}`; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(txt, x, y);
}
export function renderSheet(ctx: CanvasRenderingContext2D, t: number, scale: number) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = '#f3ecdf'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(80,60,120,0.07)'; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = '#2a2140'; ctx.fillRect(0, 0, W, 190);
  label(ctx, 'RAFI — CHARACTER SHEET', 540, 98, 76, '#ffd400');
  label(ctx, '2D cel-shaded · locked design · 13 joints · front / side / back + face states', 540, 154, 32, '#f3ecdf');

  const stage = (x: number, name: string, mk: (p: Pose) => void, yaw = 0) => {
    const p = basePose();
    p.x = x; p.floorY = 700; p.scale = 0.5; p.facing = 1;
    p.breath = Math.sin(t * 2); p.pelvisX = 0;
    mk(p); p.yaw = yaw;
    ctx.fillStyle = 'rgba(40,20,80,0.18)'; ctx.beginPath(); ctx.ellipse(x, 704, 110, 16, 0, 0, 7); ctx.fill();
    const f = faceOf('neutral'); f.openL = f.openR = 0.95 * (1 - (frac(t / 3.1) > 0.96 ? 1 : 0));
    drawCharacter(ctx, p, f, ENV_DEFAULT);
    label(ctx, name, x, 758, 38);
  };
  stage(190, 'FRONT', (p) => { p.view = 0; });
  stage(540, 'SIDE', (p) => { p.view = 1; p.handA = { x: 12, y: 212, shape: HAND.relax }; p.handB = { x: -8, y: 214, shape: HAND.relax }; p.footA = { x: -18, y: 0, r: 0 }; p.footB = { x: 22, y: 0, r: 0 }; }, 0.85);
  stage(890, 'BACK', (p) => { p.view = 0; p.back = true; });

  // face states
  label(ctx, 'FACE STATES — every emotion readable with the sound off', 540, 830, 40, '#2a2140');
  const faces: [string, Face, number][] = [
    ['NEUTRAL', faceOf('neutral'), 0], ['SAD', faceOf('sad', 0.9), 0], ['CRYING', faceOf('grief', 1), 0],
    ['HOLDING TEARS', faceOf('hold', 1), 0], ['LAUGH', faceOf('laugh', 1), 0], ['SHOCK', faceOf('shock', 1), 0],
    ['ANGRY', faceOf('anger', 1), 0], ['SMIRK', faceOf('smirk', 1), 0.25], ['PLOTTING', faceOf('plan', 1), 0],
    ['SAVAGE (SHADES)', { ...faceOf('savage', 1), glasses: 1 }, 0], ['TIRED', faceOf('tired', 1), 0], ['SIP', faceOf('sip', 1), 0],
  ];
  faces.forEach(([n, f, yaw], i) => {
    const col = i % 4; const row = Math.floor(i / 4);
    const x = 140 + col * 266; const y = 1010 + row * 262;
    ctx.save(); ctx.translate(x, y); ctx.scale(0.58, 0.58);
    const ff = { ...f }; ff.tear = f.tear ? 1 : 0;
    drawFaceChip(ctx, ff, yaw, t);
    ctx.restore();
    label(ctx, n, x, y + 108, 25);
  });
  // lip-sync shapes + hands + palette
  label(ctx, 'LIP-SYNC SHAPES', 300, 1860, 30, '#2a2140');
  const vs: [string, number, number, number][] = [['AA', 0.95, 1, 0], ['EE', 0.34, 1.28, 0], ['OO', 0.5, 0.6, 1], ['M/B/P', 0, 0.92, 0]];
  vs.forEach(([n, o, w, r], i) => {
    const x = 105 + i * 128; const f = { ...NEUTRAL, mOpen: o, mWide: w, mRound: r, smileL: 0, smileR: 0 };
    ctx.save(); ctx.translate(x, 1730); ctx.scale(0.3, 0.3); drawFaceChip(ctx, f, 0, t); ctx.restore(); label(ctx, n, x, 1790, 22);
  });
  label(ctx, 'PALETTE', 790, 1830, 30, '#2a2140');
  [PAL.skin, PAL.hair, PAL.hood, PAL.jeans, PAL.shoe, PAL.sole].forEach((c, i) => {
    ctx.fillStyle = c; ctx.strokeStyle = '#17111f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(640 + i * 62, 1850, 52, 52, 10); ctx.fill(); ctx.stroke();
  });
  ctx.save(); ctx.translate(0, 0);
  [HAND.open, HAND.fist, HAND.point].forEach((h, i) => { ctx.save(); ctx.translate(640 + i * 90, 1720); ctx.scale(0.75, 0.75); drawHandChip(ctx, h); ctx.restore(); });
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ------------------------------------------------------------ movement test (treadmill)
const MOVE_LEN = 24;
export const MOVE_DURATION = MOVE_LEN;
function foot(ph: number, A: number, duty: number, lift: number) {
  ph = frac(ph);
  if (ph < duty) { const u = ph / duty; return { x: A - 2 * A * u, y: 0, r: lerp(0.35, -0.45, u * 0.55 + u * u * 0.45) }; }
  const u = (ph - duty) / (1 - duty); const e = smooth(u);
  return { x: -A + 2 * A * e, y: lift * Math.sin(Math.PI * u), r: lerp(-0.45, 0.35, e) };
}
export function renderMove(ctx: CanvasRenderingContext2D, tt: number, scale: number) {
  const t = tt % MOVE_LEN;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = '#bcd4f2'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e9f1fb'; ctx.fillRect(0, 0, W, 1000);
  ctx.fillStyle = '#7bb08a'; ctx.fillRect(0, 1540, W, 400);
  const floorY = 1540;
  const p = basePose(); p.x = 540; p.floorY = floorY; p.scale = 1.05;
  let name = ''; let dist = 0; let speed = 0; let face = faceOf('neutral');
  const m = (a: number, b: number) => t >= a && t < b;
  const sTime = (a: number) => t - a;
  p.breath = Math.sin(t * 2); p.pelvisX = Math.sin(t * 0.8) * 6;
  let gait: null | { A: number; duty: number; lift: number; D: number } = null;
  if (m(0, 4)) {
    name = 'IDLE · BREATHING · BLINK · LIP-SYNC (AA / EE / OO / M-B-P)';
    p.view = 0; face = faceOf('gentle', 0.5);
    const seq = [[0.95, 1, 0], [0.34, 1.28, 0], [0.5, 0.6, 1], [0, 0.92, 0]]; const i = Math.floor(t * 2.5) % 4; const sh = seq[i];
    face = { ...face, mOpen: sh[0], mWide: sh[1], mRound: sh[2] };
    p.handA = { x: -8, y: 218, shape: HAND.relax }; p.handB = { x: 8, y: 218, shape: HAND.relax };
    const b = frac(t / 3.3) > 0.94 ? 1 : 0; face.openL *= 1 - b; face.openR *= 1 - b;
  } else if (m(4, 8)) {
    name = 'WALK CYCLE · feet plant, opposite arm swing, heel-toe roll';
    gait = { A: 60, duty: 0.62, lift: 28, D: 120 / 0.62 }; speed = 210; dist = speed * sTime(4); p.view = 1; p.lean = 0.06; p.yaw = 0.2; face = faceOf('gentle', 0.4);
  } else if (m(8, 12)) {
    name = 'RUN CYCLE · lean, knee lift, flight phase, arm pump';
    gait = { A: 80, duty: 0.36, lift: 78, D: 160 / 0.36 }; speed = 900; dist = speed * sTime(8); p.view = 1; p.lean = 0.36; face = faceOf('strain', 0.6); face.sweat = 1;
  } else if (m(12, 16)) {
    name = 'JUMP · anticipation → stretch → airborne tuck → landing squash';
    p.view = 1; face = faceOf('joy', 0.8);
    const u = (t - 12) % 2;
    let h = 0; let crouch = 0; let sq = 0;
    if (u < 0.45) { crouch = smooth(u / 0.45); }
    else if (u < 1.35) { const k = (u - 0.45) / 0.9; h = 300 * 4 * k * (1 - k); crouch = (1 - smooth(k * 5)) ; sq = -0.04 * (1 - k * 3 > 0 ? 1 : 0); }
    else if (u < 1.65) { const k = (u - 1.35) / 0.3; crouch = Math.sin(k * Math.PI) * 0.8; sq = 0.07 * Math.sin(k * Math.PI); }
    p.pelvisH = 298 - 90 * crouch + h; p.lean = 0.12 * crouch + (h > 0 ? -0.05 : 0); p.squash = sq;
    p.footA = { x: -20, y: h > 0 ? h * 0.9 + 22 : 0, r: h > 0 ? -0.5 : 0 }; p.footB = { x: 26, y: h > 0 ? h * 0.9 + 32 : 0, r: h > 0 ? -0.2 : 0 };
    const armUp = h > 0 ? 1 : crouch * -0.4;
    p.handA = { x: 20 + 30 * armUp, y: 190 - 280 * (h > 0 ? 1 : 0) - 30 * crouch, shape: HAND.open }; p.handB = { x: 40 + 20 * armUp, y: 190 - 260 * (h > 0 ? 1 : 0), shape: HAND.open };
  } else {
    name = 'EXPRESSION RANGE · morphing, never swapping';
    p.view = 0; const keys = ['joy', 'sad', 'anger', 'shock', 'smug', 'grief', 'laugh', 'tired'];
    const k = Math.floor((t - 16) / 1); const a = faceOf(keys[k % keys.length], 0.9); const b = faceOf(keys[(k + 1) % keys.length], 0.9);
    face = mixFace(a, b, smooth(((t - 16) % 1 - 0.55) / 0.45));
    name += ' — ' + keys[(((t - 16) % 1) > 0.55 ? k + 1 : k) % keys.length].toUpperCase();
    p.handA = { x: -8, y: 218, shape: HAND.relax }; p.handB = { x: 90, y: 120 + Math.sin(t * 6) * 8, shape: HAND.point };
    p.nod = Math.sin(t * 3) * 0.06;
    face.openL *= 1 - (frac(t / 2.4) > 0.95 ? 1 : 0); face.openR = face.openL;
  }
  // ground + treadmill ticks
  ctx.fillStyle = '#6aa27a'; ctx.fillRect(0, floorY, W, 14);
  for (let i = -2; i < 16; i++) { const x = ((i * 120 - (dist % 120)) + 1200) % 1320 - 120; ctx.fillStyle = 'rgba(30,60,40,0.4)'; ctx.fillRect(x, floorY + 40 + (i % 2) * 40, 60, 8); }
  if (gait) {
    const gph = dist / gait.D;
    const fa = foot(gph, gait.A, gait.duty, gait.lift); const fb = foot(gph + 0.5, gait.A, gait.duty, gait.lift);
    p.footA = fa; p.footB = fb;
    const run = gait.duty < 0.5;
    if (run) p.pelvisH = 284 + 16 * (0.5 + 0.5 * Math.cos(4 * Math.PI * (gph - 0.43)));
    else p.pelvisH = 289 + 9 * (0.5 + 0.5 * Math.cos(4 * Math.PI * (gph - 0.05)));
    const c = Math.cos(2 * Math.PI * gph); const amp = run ? 0 : 0.3;
    if (run) { p.handB = { x: 85 * c + 10, y: 135, shape: HAND.fist }; p.handA = { x: -85 * c + 10, y: 135, shape: HAND.fist }; }
    else { p.handB = { x: Math.sin(amp * c) * 205, y: Math.cos(amp * c) * 200, shape: HAND.relax }; p.handA = { x: -Math.sin(amp * c) * 205, y: Math.cos(amp * c) * 200, shape: HAND.relax }; }
    p.hairBounce = Math.sin(gph * Math.PI * 4 + 1) * (run ? 12 : 3); p.hair = run ? -0.35 : 0;
    p.strings = run ? -0.5 : 0;
  }
  void speed;
  // blink in every state
  const blink = frac(t / 2.7) > 0.95 ? 1 : 0; face.openL *= 1 - blink; face.openR *= 1 - blink;
  drawCastShadow(ctx, p, face, 'rgba(40,80,60,0.55)', 0.5, 0.13);
  drawCharacter(ctx, p, face, ENV_DEFAULT);
  // title
  ctx.fillStyle = '#2a2140'; ctx.fillRect(0, 0, W, 170);
  label(ctx, 'MOVEMENT TEST', 540, 80, 60, '#ffd400');
  label(ctx, name, 540, 135, 30, '#f3ecdf');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
