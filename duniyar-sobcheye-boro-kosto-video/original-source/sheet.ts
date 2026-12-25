import { Actor, EMO, gait, stand, mixFace, mixPose, drawCharacter, setSat, setLight, bind, ease, seg, lerp, sm, type Pose, type Face, type V } from './rig';

const FONT = '"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif';

// ---------- CHARACTER SHEET (front / side / back + face states) ----------
const sheetActor = new Actor(3);
export function drawSheet(ctx: CanvasRenderingContext2D, t: number, W = 1200, H = 760) {
  bind(ctx); setSat(1); setLight(-0.8, -0.4);
  ctx.fillStyle = '#f4efe6'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(0,0,0,0.06)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = '#1a1024'; ctx.font = `700 30px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('রাফি — CHARACTER SHEET', 30, 46);
  ctx.font = `500 15px ${FONT}`; ctx.fillStyle = '#5b5068'; ctx.fillText('Same face · hair · clothes · proportions in every scene. Cel-shaded: bold outline, flat fills, ONE hard shadow per surface.', 30, 70);
  const views: [string, number, number][] = [['FRONT', 230, 0], ['SIDE', 600, 0.95], ['BACK', 970, 0]];
  views.forEach(([name, x, yaw], i) => {
    const P: Pose = { ...stand(t + i), yaw, back: name === 'BACK' };
    if (name === 'SIDE') { P.fd = 18; P.splay = 0; P.fL = [-9, 0]; P.fR = [9, 0]; P.kL = -1; P.kR = -1; P.hL = [-14, -120]; P.hR = [14, -122]; }
    drawCharacter(ctx, sheetActor, P, mixFace(EMO.neutral, EMO.joy, 0.18 + 0.1 * Math.sin(t)), { x, y: 480, s: 1.0, blink: name === 'BACK' ? 0 : sheetActor.blink(t) });
    ctx.fillStyle = '#1a1024'; ctx.font = `700 18px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(name, x, 520);
  });
  const faces: [string, string][] = [['neutral', 'শান্ত'], ['joy', 'আনন্দ'], ['sad', 'দুঃখ'], ['anger', 'রাগ'], ['fear', 'ভয়'], ['shock', 'শক'], ['pain', 'যন্ত্রণা'], ['smirk', 'ধূর্ত হাসি']];
  faces.forEach(([k, label], i) => {
    const cx = 80 + i * 148, cy = 640;
    ctx.save(); ctx.beginPath(); ctx.rect(cx - 70, cy - 62, 140, 124); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(cx - 70, cy - 62, 140, 124);
    drawCharacter(ctx, sheetActor, { ...stand(t), hip: [0, -134] }, EMO[k], { x: cx, y: cy + 275 * 0.95 - 8, s: 0.95, blink: sheetActor.blink(t + i * 0.7) });
    ctx.restore(); ctx.strokeStyle = '#1a1024'; ctx.lineWidth = 2; ctx.strokeRect(cx - 70, cy - 62, 140, 124);
    ctx.fillStyle = '#1a1024'; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${k.toUpperCase()} · ${label}`, cx, cy + 82);
  });
  const sw = [['#2d2342', 'hair'], ['#f2b88c', 'skin'], ['#1fb5a8', 'shirt'], ['#3157a8', 'jeans'], ['#7a4a22', 'belt'], ['#f6f6f6', 'shoes']];
  sw.forEach(([col, n], i) => { ctx.fillStyle = col; ctx.strokeStyle = '#1a1024'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(1110, 120 + i * 40, 13, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1a1024'; ctx.font = `500 14px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(n, 1130, 125 + i * 40); });
}

// ---------- MOVEMENT TEST (loops through every locomotion type; floor scrolls at ground speed => no foot sliding) ----------
const mtActor = new Actor(11);
const MOVES = [
  { n: 'IDLE — breathing · weight shift · blink', d: 3.2 }, { n: 'WALK — heel-to-toe, opposite arm swing, hip sway', d: 4 }, { n: 'SAD WALK — slow, heavy, head down', d: 3.4 },
  { n: 'SNEAKY TIPTOE', d: 3.4 }, { n: 'RUN — both feet leave the ground, hair streams', d: 3.4 }, { n: 'JUMP — crouch · airborne arc · landing squash', d: 3.6 },
];
export const MOVE_TOTAL = MOVES.reduce((a, b) => a + b.d, 0);
export function drawMoveTest(ctx: CanvasRenderingContext2D, T: number, W = 540, H = 960) {
  bind(ctx); setSat(1); setLight(-0.8, -0.4);
  const tt = T % MOVE_TOTAL; let acc = 0, mi = 0; for (; mi < MOVES.length; mi++) { if (tt < acc + MOVES[mi].d) break; acc += MOVES[mi].d; } mi = Math.min(mi, MOVES.length - 1);
  const t = tt - acc, M = MOVES[mi];
  const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#bfe3ff'); sky.addColorStop(0.62, '#fff2d0'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  const S = 1.45, gy = 700; let v = 0, P: Pose = stand(T), F: Face = EMO.neutral, wind = 0;
  if (mi === 0) { P = stand(T); P.hip = [Math.sin(T * 0.8) * 5, P.hip[1]]; P.fL = [-22 - 3 * Math.sin(T * 0.8), 0]; P.hL = [-44, -122 + Math.sin(T * 1.8) * 2]; F = mixFace(EMO.neutral, EMO.joy, 0.25 + 0.15 * Math.sin(T)); }
  if (mi === 1) { v = 130; P = { ...stand(T), ...gait(v * t, { D: 140, ts: 0.6, lift: 15, bob: 4, swing: 15, lean: 0.03 }), yaw: 0.85, fd: 16, splay: 2 } as Pose; F = mixFace(EMO.neutral, EMO.joy, 0.4); }
  if (mi === 2) { v = 55; P = { ...stand(T), ...gait(v * t, { D: 100, ts: 0.65, lift: 7, bob: 2, swing: 6, lean: 0.05 }), yaw: 0.85, fd: 14, tilt: 0.16, splay: 2 } as Pose; F = mixFace(EMO.neutral, EMO.sad, 0.9); }
  if (mi === 3) { v = 55; const g = gait(v * t, { D: 90, ts: 0.6, lift: 24, bob: 1.5, swing: 5, lean: 0.07 }); P = { ...stand(T), ...g, yaw: 0.85, fd: 14, splay: 2 } as Pose; P.hip = [P.hip[0], P.hip[1] + 10]; P.hL = [-30, -128]; P.hR = [40, -128]; F = mixFace(EMO.neutral, EMO.smirk, 1); F.px = 1; }
  if (mi === 4) { v = 360; P = { ...stand(T), ...gait(v * t, { D: 270, ts: 0.36, lift: 42, bob: 10, swing: 40, lean: 0.2 }), yaw: 0.85, fd: 16, splay: 0, tilt: -0.05 } as Pose; F = mixFace(EMO.neutral, EMO.anger, 0.6); F.mOpen = 0.35; wind = 1; }
  let jumpY = 0;
  if (mi === 5) {
    const u = t % 1.8; const pre = seg(u, 0, 0.45), air = seg(u, 0.5, 1.2), land = seg(u, 1.2, 1.6);
    const crouch = Math.sin(pre * Math.PI * 0.5) * (1 - ease(u, 0.45, 0.55)) + Math.sin(land * Math.PI) * 0.8;
    jumpY = u > 0.5 && u < 1.2 ? 4 * air * (1 - air) * 150 : 0;
    P = { ...stand(T), hip: [0, -134 + 40 * crouch - jumpY], lean: 0.05 * crouch, yaw: 0.3, fd: 6 } as Pose; P.sq = u > 1.2 && u < 1.6 ? 0.07 * Math.sin(land * Math.PI) : 0; P.fL = [-22, -jumpY * 0.5 - (jumpY > 0 ? 40 : 0)]; P.fR = [22, -jumpY * 0.5 - (jumpY > 0 ? 20 : 0)]; P.kL = 1; P.kR = -1;
    P.hL = [-46 - 14 * (jumpY > 0 ? 1 : 0), -122 - (jumpY > 0 ? 100 : 0) + 30 * crouch]; P.hR = [46 + 14 * (jumpY > 0 ? 1 : 0), -122 - (jumpY > 0 ? 100 : 0) + 30 * crouch];
    F = mixFace(EMO.neutral, jumpY > 0 ? EMO.joy : EMO.neutral, 0.8);
  }
  // parallax: far hills, mid trees, floor — all scroll slower than the action layer
  const sc = v * T0(mi, t);
  ctx.fillStyle = '#9fd3a0'; ctx.beginPath(); ctx.moveTo(0, gy - 150); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, gy - 160 - 40 * Math.sin((x + sc * 0.1 * S) * 0.01)); ctx.lineTo(W, gy); ctx.lineTo(0, gy); ctx.fill();
  for (let i = 0; i < 6; i++) { const x = (((i * 130 - sc * 0.4 * S) % 780) + 780) % 780 - 120; ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 6, gy - 150, 12, 150); ctx.fillStyle = '#4fa660'; ctx.beginPath(); ctx.ellipse(x + Math.sin(T * 1.5 + i) * 3, gy - 170, 50, 46, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#3d8a4e'; ctx.beginPath(); ctx.ellipse(x + 14 + Math.sin(T * 1.5 + i) * 3, gy - 150, 28, 24, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#d9b27c'; ctx.fillRect(0, gy, W, H - gy); ctx.fillStyle = '#b98f5a'; ctx.fillRect(0, gy, W, 8);
  ctx.fillStyle = '#c29c68'; for (let i = 0; i < 14; i++) { const x = (((i * 90 - sc * S) % 1260) + 1260) % 1260 - 90; ctx.fillRect(x, gy + 40 + (i % 3) * 36, 50, 6); }
  const bxx = 270; const info = drawCharacter(ctx, mtActor, P, F, { x: bxx, y: gy, s: S, blink: mtActor.blink(T) });
  if (mi === 4) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const y = gy - 380 + i * 48 + (i % 2) * 20, x = (((-T * 900 + i * 173) % 700) + 700) % 700 - 100; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90, y); ctx.stroke(); } ctx.fillStyle = 'rgba(190,160,120,0.5)'; for (let i = 0; i < 4; i++) { const p = (T * 3 + i * 0.25) % 1; ctx.beginPath(); ctx.arc(bxx - 90 - p * 90, gy - 6 - p * 20, 8 + p * 12, 0, 7); ctx.fill(); } }
  void info; void wind; void lerp; void sm; void mixPose; void ({} as V);
  ctx.fillStyle = 'rgba(16,10,32,0.85)'; ctx.beginPath(); ctx.roundRect(24, 24, W - 48, 70, 16); ctx.fill();
  ctx.fillStyle = '#ffd43b'; ctx.font = `700 21px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${mi + 1}/${MOVES.length}`, W / 2, 52); ctx.fillStyle = '#fff'; ctx.font = `700 16px ${FONT}`; ctx.fillText(M.n, W / 2, 78);
}
const T0 = (_mi: number, t: number) => t;
