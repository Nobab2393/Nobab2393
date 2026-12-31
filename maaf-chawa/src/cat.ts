// The cat: second cast member on the windowsill. Blinks, reacts, wears sunglasses, dances on the beat.
import { C, TAU, clamp } from './util';
import { Ctx, KEY_LIGHT, PAL, cel } from './draw';

export interface CatState {
  look: number;      // -1 looks at window, +1 looks at the hero
  eyes: number;      // 0 closed .. 1.3 wide
  pupil: number;     // 0.5 .. 1.3
  mouth: number;     // 0 closed .. 1 gasp
  ear: number;       // 0 relaxed, 1 perked, -1 flat
  glasses: number;   // 0 .. 1
  bob: number;       // beat bounce 0..1
  paw: number;       // -1..1 raised paw alternate
  sad: number;       // 0..1 droopy brows
  puff: number;      // fur puff (shock) 0..1
  tailK: number;     // tail energy
  headTilt: number;
}

const OR = '#EC8E3F', ORS = '#C4621E', BELLY = '#FBE0B4', ink = PAL.ink;

export function drawCat(ctx: Ctx, x: number, y: number, s: number, st: CatState, t: number, blink: number, wind: number) {
  const L = KEY_LIGHT;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const bob = st.bob * 8;
  const puff = 1 + st.puff * 0.1;
  // tail (behind)
  {
    const sw = Math.sin(t * (1.6 + st.tailK * 5)) * (14 + st.tailK * 26) + wind * 6;
    ctx.strokeStyle = C(ink); ctx.lineWidth = 34;
    ctx.beginPath(); ctx.moveTo(40, -20); ctx.bezierCurveTo(100, -10 + sw * 0.4, 120, -80 + sw, 96 + sw * 0.6, -140 + sw * 0.5); ctx.stroke();
    ctx.strokeStyle = C(OR); ctx.lineWidth = 22;
    ctx.beginPath(); ctx.moveTo(40, -20); ctx.bezierCurveTo(100, -10 + sw * 0.4, 120, -80 + sw, 96 + sw * 0.6, -140 + sw * 0.5); ctx.stroke();
    ctx.strokeStyle = C(ORS); ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(100, -60 + sw * 0.5); ctx.lineTo(118, -66 + sw * 0.5); ctx.moveTo(106, -100 + sw * 0.7); ctx.lineTo(122, -106 + sw * 0.7); ctx.stroke();
  }
  // body
  const squash = 1 - st.bob * 0.04;
  cel(ctx, (dx, dy) => { ctx.moveTo(dx + 56 * puff, dy - 66 + bob * 0.4); ctx.ellipse(dx, dy - 66 + bob * 0.4, 56 * puff, 66 * squash, 0, 0, TAU); }, C(OR), C(ORS), L, 20, 7);
  cel(ctx, (dx, dy) => { ctx.moveTo(dx + 28, dy - 52); ctx.ellipse(dx, dy - 52, 28, 42, 0, 0, TAU); }, C(BELLY), C('#E1BE8B'), L, 8, 0);
  // front paws
  for (const sd of [-1, 1]) {
    const up = (st.paw * sd > 0.3) ? (st.paw * sd) * 50 : 0;
    cel(ctx, (dx, dy) => { ctx.moveTo(sd * 24 + dx + 17, dy - 14 - up); ctx.ellipse(sd * 24 + dx, dy - 14 - up, 17, 20, 0, 0, TAU); }, C(BELLY), C('#E1BE8B'), L, 6, 6);
  }
  // head
  ctx.save();
  ctx.translate(0, -148 + bob * 0.6);
  ctx.rotate(st.headTilt + st.bob * 0.05 * Math.sin(t * 6));
  ctx.scale(puff, puff);
  const earUp = st.ear * 8;
  for (const sd of [-1, 1]) {
    const fl = Math.sin(t * 2.3 + sd) > 0.97 ? 5 : 0;
    cel(ctx, (dx, dy) => {
      ctx.moveTo(sd * 18 + dx, -30 + dy);
      ctx.lineTo(sd * 52 + dx + fl * sd, -78 - earUp + dy);
      ctx.lineTo(sd * 54 + dx, -18 + dy);
      ctx.closePath();
    }, C(OR), C(ORS), L, 8, 6.5);
    ctx.fillStyle = C('#F29AA0'); ctx.beginPath(); ctx.moveTo(sd * 28, -34); ctx.lineTo(sd * 46, -66 - earUp); ctx.lineTo(sd * 47, -26); ctx.closePath(); ctx.fill();
  }
  cel(ctx, (dx, dy) => { ctx.moveTo(dx + 56, dy); ctx.ellipse(dx, dy, 56, 48, 0, 0, TAU); }, C(OR), C(ORS), L, 16, 7);
  // forehead stripes
  ctx.strokeStyle = C(ORS); ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(0, -30); ctx.moveTo(-14, -45); ctx.lineTo(-11, -32); ctx.moveTo(14, -45); ctx.lineTo(11, -32); ctx.stroke();
  // eyes
  const lk = st.look * 7;
  for (const sd of [-1, 1]) {
    const ex = sd * 22;
    const open = clamp(st.eyes * (1 - blink), 0, 1.3);
    const h = 17 * open;
    ctx.save();
    ctx.translate(ex, -2);
    if (open > 0.12) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0, 15, Math.max(2, h), 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#5E9F4A'; ctx.beginPath(); ctx.ellipse(lk, 1, 9.5, Math.max(2, h * 0.92), 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(lk, 1, 3.4 * st.pupil, Math.max(2, h * 0.85), 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lk - 3, -3, 2.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = C(ink); ctx.lineWidth = 4.5; ctx.beginPath(); ctx.ellipse(0, 0, 15, Math.max(2, h), 0, 0, TAU); ctx.stroke();
    } else {
      ctx.strokeStyle = C(ink); ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(-14, 2); ctx.quadraticCurveTo(0, 8, 14, 2); ctx.stroke();
    }
    if (st.sad > 0.05) { // worried brows
      ctx.strokeStyle = C(ORS); ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-sd * 12, -22 - st.sad * 6); ctx.lineTo(sd * 14, -14 + st.sad * 3); ctx.stroke();
    }
    ctx.restore();
  }
  // nose + mouth
  ctx.fillStyle = C('#F27F8F'); ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(6, 14); ctx.lineTo(0, 21); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C(ink); ctx.lineWidth = 3.5; ctx.stroke();
  if (st.mouth > 0.15) {
    ctx.fillStyle = C(PAL.mouthIn); ctx.beginPath(); ctx.ellipse(0, 34, 9, 6 + st.mouth * 14, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(0, 21); ctx.lineTo(0, 26); ctx.moveTo(-12, 28); ctx.quadraticCurveTo(-6, 34, 0, 26); ctx.quadraticCurveTo(6, 34, 12, 28); ctx.stroke();
  }
  // whiskers
  ctx.lineWidth = 2.5;
  for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) {
    ctx.beginPath(); ctx.moveTo(sd * 30, 18 + i * 6); ctx.lineTo(sd * 70, 10 + i * 14 + Math.sin(t * 3 + i) * 1.5); ctx.stroke();
  }
  // tiny sunglasses
  if (st.glasses > 0.02) {
    const g = st.glasses;
    ctx.save(); ctx.translate(0, -(1 - g) * 90);
    ctx.fillStyle = '#14131d'; ctx.strokeStyle = '#07070c'; ctx.lineWidth = 5;
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sd * 4, -14); ctx.lineTo(sd * 40, -14); ctx.quadraticCurveTo(sd * 42, 12, sd * 24, 14); ctx.quadraticCurveTo(sd * 6, 14, sd * 4, -14); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(6, -10); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.moveTo(10, -10); ctx.lineTo(18, -10); ctx.lineTo(10, 6); ctx.lineTo(6, 6); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
}
