import { OUT, TAU, clamp, hash, lerp, sm, flat, rrect, setLight, circle, mix } from './util';
import { W, H, FONT, subtitle } from './world';
import { LINES, SFX, DURATION, SCENES, sceneAt, SfxEv } from './script';
import { Line, buildLine } from './lipsync';
import { scene1 } from './scenesA';
import { scene2, scene3, scene5 } from './scenesB';
import { scene4, scene6, scene7 } from './scenesC';
import { NILA, TAREK, RAKIB } from './character';
import { actor, evalActor, drawActor, Act } from './actor';
import { puff } from './world';

export interface Timeline {
  id: string; duration: number; draw: (ctx: CanvasRenderingContext2D, t: number) => void; lines: Line[]; sfx: SfxEv[];
  sceneOf: (t: number) => number; sceneNames: string[]; loop: boolean; sceneRanges: [number, number][];
}

const FNS = [scene1, scene2, scene3, scene4, scene5, scene6, scene7];
export const SCENE_NAMES = ['১ · হুক: বন্দর ও পেরেক', '২ · ডুব: ব্যালাস্ট ট্যাংক', '৩ · ভেসে ওঠা', '৪ · পানির চাপ', '৫ · ব্যালান্সের রহস্য', '৬ · পানির নিচে ওড়া', '৭ · সোনার ও ক্লাইম্যাক্স'];

function subtitleFor(t: number) {
  for (const ln of LINES) if (t >= ln.t0 - 0.05 && t <= ln.t1 + 0.3) for (const ch of ln.chunks) if (t >= ch.t0 && t < ch.t1) return ch;
  return null;
}
export function drawMain(ctx: CanvasRenderingContext2D, t: number) {
  const i = sceneAt(t);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  FNS[i](ctx, Math.min(t, DURATION - 0.001));
  const since = t - SCENES[i][0];
  if (i > 0 && since < 0.14) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - since / 0.14)})`; ctx.fillRect(0, 0, W, H); }
  if (t > DURATION - 0.5) { ctx.fillStyle = `rgba(0,0,0,${(t - (DURATION - 0.5)) / 0.5 * 0.0})`; ctx.fillRect(0, 0, W, H); }
  subtitle(ctx, subtitleFor(t), t, i === 6 && t > 71.4 ? 1760 : 1740);
  ctx.restore();
}
export const MAIN: Timeline = { id: 'main', duration: DURATION, draw: drawMain, lines: LINES, sfx: SFX, sceneOf: sceneAt, sceneNames: SCENE_NAMES, loop: false, sceneRanges: SCENES };

// =============================================================== MOVEMENT TEST (loops, 30 s)
const MT_LINE = buildLine('nila', 25.2, 29.4, 'এই হলো আমার নতুন বন্ধু, {{দেখো}} কেমন করে কথা বলে!');
const nilaM = actor(NILA, {
  id: 'nila', x0: 150, y: 1450, scale: 1.5, face: 1, lines: [MT_LINE], surface: 'wood', vol: 0.5,
  moves: [
    { t0: 3.0, t1: 6.6, x0: 150, x1: 900, style: 'walk' }, { t0: 7.0, t1: 10.4, x0: 900, x1: 300, style: 'sad' },
    { t0: 13.0, t1: 16.4, x0: 300, x1: 900, style: 'strut' }, { t0: 20.0, t1: 21.4, x0: 900, x1: 540, style: 'walk', face: -1 },
  ],
  acts: [
    { t0: 17.2, t1: 19.6, name: 'jump', p: { h: 110, d: 0.55 } }, { t0: 21.6, t1: 24.6, name: 'sit', p: { sx: 0, h: 78 } },
    { t0: 25.2, t1: 26.3, name: 'explain' }, { t0: 26.4, t1: 27.4, name: 'point' }, { t0: 27.5, t1: 28.4, name: 'warn' }, { t0: 28.5, t1: 29.6, name: 'shrug' },
  ],
  emo: [{ t: 0, e: 'neutral', i: 3, tr: 0.01 }, { t: 7.0, e: 'sad', i: 6 }, { t: 10.6, e: 'neutral', i: 3 }, { t: 13.0, e: 'proud', i: 6 }, { t: 17.0, e: 'excited', i: 7 }, { t: 20.0, e: 'smirk', i: 4 }, { t: 25.2, e: 'joy', i: 6 }, { t: 26.4, e: 'shock', i: 6 }, { t: 27.4, e: 'anger', i: 6 }, { t: 28.4, e: 'confused', i: 5 }, { t: 29.4, e: 'neutral', i: 3 }],
  look: [{ t: 0, gx: 0.5, gy: 0, yaw: 0.45 }, { t: 1.5, gx: -0.4, gy: 0.1, yaw: 0.2 }, { t: 2.6, gx: 0.6, gy: 0, yaw: 0.5 }, { t: 21.3, gx: 0.6, gy: 0, yaw: 0.5, face: 1 }, { t: 25.0, gx: -0.4, gy: 0, yaw: 0.2 }],
});
const rakibM = actor(RAKIB, {
  id: 'rakib', x0: 900, y: 1520, scale: 1.3, face: -1, surface: 'wood', vol: 0.4,
  moves: [{ t0: 3.2, t1: 7.4, x0: 900, x1: 250, style: 'sneak' }, { t0: 12.8, t1: 16.2, x0: 250, x1: 930, style: 'run' }, { t0: 21.0, t1: 22.4, x0: 930, x1: 800, style: 'walk' }],
  acts: [{ t0: 16.8, t1: 20.8, name: 'dance', p: { bpm: 126 } }, { t0: 25.4, t1: 26.5, name: 'gasp' }, { t0: 27.5, t1: 28.5, name: 'cheeks' }],
  emo: [{ t: 0, e: 'bored', i: 3, tr: 0.01 }, { t: 3.2, e: 'suspicious', i: 6 }, { t: 7.6, e: 'confused', i: 4 }, { t: 12.8, e: 'fear', i: 5 }, { t: 16.6, e: 'joy', i: 8 }, { t: 21.0, e: 'neutral', i: 3 }, { t: 25.4, e: 'awe', i: 6 }, { t: 27.4, e: 'fear', i: 6 }, { t: 29, e: 'bored', i: 3 }],
  look: [{ t: 0, gx: 0.5, gy: 0, yaw: 0.45 }, { t: 22.5, gx: 0.6, gy: 0, yaw: 0.5, face: 1 }],
});
const tarekM = actor(TAREK, {
  id: 'tarek', x0: 700, y: 1450, scale: 1.35, face: -1, surface: 'wood', vol: 0.6,
  moves: [{ t0: 10.5, t1: 13.5, x0: 700, x1: 200, style: 'angry' }],
  acts: [{ t0: 14.0, t1: 16.0, name: 'hips' }, { t0: 17.2, t1: 20, name: 'thumb' }, { t0: 25.4, t1: 27.0, name: 'think' }, { t0: 28.6, t1: 29.8, name: 'nod' }],
  emo: [{ t: 0, e: 'neutral', i: 3, tr: 0.01 }, { t: 10.2, e: 'anger', i: 7 }, { t: 13.8, e: 'proud', i: 5 }, { t: 17, e: 'joy', i: 6 }, { t: 24.5, e: 'confused', i: 4 }, { t: 28.6, e: 'joy', i: 5 }],
  look: [{ t: 0, gx: 0.5, gy: 0, yaw: 0.45 }, { t: 13.6, gx: 0.6, gy: 0, yaw: 0.5, face: 1 }],
});
const MT_LABELS: [number, number, string][] = [
  [0, 3, 'IDLE — breathing · blinking · weight shift · eye-darts'], [3, 7, 'WALK — heel-to-toe roll, opposite arm swing · TIPTOE (red)'], [7, 10.5, 'SAD SLOW WALK — head droop, small steps, tears'],
  [10.5, 13.5, 'ANGRY FAST WALK — stomp, fists, vein'], [13, 17, 'RUN cycle (both feet leave ground) · PROUD STRUT'], [17, 21, 'JUMP: crouch → air → squash landing · DANCE on the beat'],
  [21, 25, 'SIT DOWN · STAND UP — hips rest ON the chair'], [25, 30, 'FACE ACTING + LIP SYNC + STORY GESTURES — joy → shock → anger → doubt'],
];
export function drawMove(ctx: CanvasRenderingContext2D, t0: number) {
  const t = t0 % 30;
  setLight(-0.45, -0.88);
  const bands = ['#bfe7f7', '#d7f0fa', '#eaf8fd']; bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 480, W, 480); }); ctx.fillStyle = '#eaf8fd'; ctx.fillRect(0, 1440, W, 480);
  // parallax skyline (static camera → gentle drift)
  for (let i = 0; i < 12; i++) { const bx = i * 110 - 40 + Math.sin(t * 0.1 + i) * 4, bh = 140 + hash(i * 9) * 300; ctx.fillStyle = i % 2 ? '#a9d1ea' : '#b7daf0'; ctx.fillRect(bx, 1420 - bh, 100, bh + 60); }
  for (let i = 0; i < 4; i++) { const x = ((i * 380 + t * 14) % 1500) - 200; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, 220 + i * 90, 110, 36, 0, 0, TAU); ctx.ellipse(x + 70, 205 + i * 90, 70, 34, 0, 0, TAU); ctx.fill(); }
  // floor + foot-plant ruler
  ctx.fillStyle = '#8a9fc0'; ctx.fillRect(0, 1450, W, 470); ctx.fillStyle = '#7388ab'; ctx.fillRect(0, 1450, W, 12); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 1450); ctx.lineTo(W, 1450); ctx.stroke();
  for (let x = 0; x <= W; x += 60) { ctx.strokeStyle = x % 300 === 0 ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.4)'; ctx.lineWidth = x % 300 === 0 ? 5 : 2.5; ctx.beginPath(); ctx.moveTo(x, 1462); ctx.lineTo(x, 1462 + (x % 300 === 0 ? 70 : 36)); ctx.stroke(); }
  // chair
  const sitAmt = sm((t - 21.5) / 0.5) * (1 - sm((t - 24.4) / 0.5));
  ctx.save(); ctx.translate(540, 1450); ctx.scale(1.5, 1.5); flat(ctx, () => rrect(ctx, -35, -70, 70, 12, 6), '#e8403f', OUT, 4); flat(ctx, () => rrect(ctx, -8, -58, 16, 58, 4), '#6a7a92', OUT, 3.5); flat(ctx, () => rrect(ctx, -50, -6, 100, 8, 4), '#6a7a92', OUT, 3.5); flat(ctx, () => rrect(ctx, -45, -150, 12, 92, 5), '#e8403f', OUT, 4); ctx.restore();
  void sitAmt;
  const fT = evalActor(tarekM, t), fR = evalActor(rakibM, t), fN = evalActor(nilaM, t);
  // dust on run / jump landing
  drawActor(ctx, fT, undefined, t); drawActor(ctx, fR, undefined, t); drawActor(ctx, fN, undefined, t);
  if (fR.speed > 300) puff(ctx, t, fR.x - fR.face * 60, 1516, 5, 3, -fR.face * 70, -26, '#ffffff', 0.6, 0, 12);
  if (t > 18.55 && t < 19.2) puff(ctx, t, fN.x, 1448, 6, 5, 80, -30, '#ffffff', 0.5, 18.5, 12);
  // label
  const lab = MT_LABELS.filter(([a, b]) => t >= a && t < b).map((l) => l[2]);
  lab.forEach((s, k) => { ctx.font = `800 36px ${FONT}`; const w = Math.min(1000, ctx.measureText(s).width + 50); flat(ctx, () => rrect(ctx, 540 - w / 2, 150 + k * 90, w, 70, 22), '#15203b', '#ffe14a', 5); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 540, 186 + k * 90, 980); ctx.textBaseline = 'alphabetic'; });
  // subtitle for the speaking test
  for (const ch of MT_LINE.chunks) if (t >= MT_LINE.t0 && t < MT_LINE.t1 + 0.2) { subtitleFlat(ctx, ch.words.map((w) => w.w).join(' ')); break; }
  circle(ctx, 70, 70, 20, t % 2 < 1 ? '#e8403f' : '#8a1c1c', OUT, 4);
  ctx.fillStyle = OUT; ctx.font = `800 30px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('MOVEMENT TEST · ' + t.toFixed(1) + 's', 105, 80);
  void clamp; void lerp; void mix;
}
function subtitleFlat(ctx: CanvasRenderingContext2D, s: string) {
  ctx.font = `800 58px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = '#0b1226'; ctx.strokeText(s, 540, 1700, 980); ctx.fillStyle = '#fff'; ctx.fillText(s, 540, 1700, 980);
}
export const MOVE: Timeline = {
  id: 'move', duration: 30, draw: drawMove, lines: [MT_LINE], sfx: [], loop: true,
  sceneOf: (t) => MT_LABELS.findIndex(([a, b]) => t >= a && t < b), sceneNames: MT_LABELS.map((l) => l[2]), sceneRanges: MT_LABELS.map(([a, b]) => [a, b] as [number, number]),
};
export type { Act };
