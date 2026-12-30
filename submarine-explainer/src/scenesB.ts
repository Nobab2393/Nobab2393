// Scenes 2, 3, 5 — the living X-ray cutaway (dive, surface, balance)
import { clamp, lerp, sm, easeOut, backOut, flat, rrect, OUT, cel } from './util';
import { NILA, TAREK, RAKIB, SUMON, DINA } from './character';
import { actor, evalActor, Frame } from './actor';
import { LINES } from './script';
import { cutaway, KEYS, shake, sPoint, Cut } from './scenesA';
import { W, label, burst, FONT, ring, drops } from './world';

export const depthAt = (t: number) => (t < 11.2 ? 0 : t < 19 ? 150 * sm((t - 11.2) / 7.8) : t < 24 ? 150 : t < 30.5 ? 150 * (1 - sm((t - 24) / 6.5)) : 0);
export const tankAt = (t: number) => (t < 11.6 ? 0 : t < 19 ? sm((t - 11.6) / 6.4) : t < 22.95 ? 1 : 1 - easeOut((t - 22.95) / 3.2));
const ventAt = (t: number) => (t > 11.2 && t < 18 ? clamp(Math.min((t - 11.2) / 0.3, (18 - t) / 0.6)) : 0);
const floodAt = (t: number) => (t > 11.6 && t < 17.8 ? clamp(Math.min((t - 11.6) / 0.4, (17.8 - t) / 0.5)) : 0);
const blastAt = (t: number) => (t > 22.95 && t < 26.2 ? clamp(Math.min((t - 22.95) / 0.1, (26.2 - t) / 0.6)) : 0);
const tiltDive = (t: number) => { const v = (depthAt(t + 0.05) - depthAt(t - 0.05)) / 0.1; return -clamp(v * 0.0028, -0.07, 0.07); };
const valveAt = (t: number) => clamp(t - 11.2, 0, 4.4) * 2.2;

export function hud(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, col = '#15203b') {
  ctx.font = `800 38px ${FONT}`; const w = ctx.measureText(text).width + 44;
  flat(ctx, () => rrect(ctx, x - w / 2, y - 34, w, 66, 20), '#ffe14a', OUT, 6); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y); ctx.textBaseline = 'alphabetic';
}
export const bnum = (n: number) => String(Math.round(n)).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);

// ------------------------------------------------------------ scene 2
const nila2 = actor(NILA, {
  id: 'nila', x0: 700, y: 0, scale: 1.1, face: 1, lines: LINES, vol: 0.5, extraBlinks: [10.6, 15.5],
  acts: [
    { t0: 7.5, t1: 10.2, name: 'pointAt', p: { wx: 900, wy: 130 } }, { t0: 11.0, t1: 14.4, name: 'explainB' }, { t0: 14.6, t1: 15.4, name: 'pointDown' },
    { t0: 15.5, t1: 16.8, name: 'balance', p: { k: 0.6 } }, { t0: 17.0, t1: 18.8, name: 'explain' },
  ],
  emo: [{ t: 6.9, e: 'excited', i: 6, tr: 0.01 }, { t: 8.0, e: 'cunning', i: 4 }, { t: 10.5, e: 'determined', i: 4 }, { t: 13.0, e: 'awe', i: 4 }, { t: 15.4, e: 'worry', i: 3 }, { t: 16.7, e: 'excited', i: 5 }],
  look: [{ t: 6.9, gx: -0.4, gy: 0, yaw: 0.15 }, { t: 7.6, gx: 0.6, gy: 0.7, yaw: 0.5 }, { t: 9.8, gx: -0.4, gy: 0, yaw: 0.15 }, { t: 11.0, gx: 0.8, gy: 0, yaw: 0.6 }, { t: 13.2, gx: -0.4, gy: 0, yaw: 0.2 }, { t: 15.0, gx: 0.2, gy: 0.9, yaw: 0.5 }, { t: 16.8, gx: -0.4, gy: 0, yaw: 0.2 }],
});
const tarek2 = actor(TAREK, {
  id: 'tarek', x0: 1070, y: 0, scale: 1.1, face: -1, vol: 0.6,
  acts: [{ t0: 7.8, t1: 10.5, name: 'hips' }, { t0: 9.0, t1: 9.7, name: 'nod' }, { t0: 11.1, t1: 15.7, name: 'wheel', p: { wx: 1120, wy: -250, r: 28, rate: 2.2, inT: 0.4, outT: 0.4 } }, { t0: 15.8, t1: 17.2, name: 'thumb' }, { t0: 17.4, t1: 19, name: 'proud' }],
  emo: [{ t: 6.9, e: 'proud', i: 4, tr: 0.01 }, { t: 10.6, e: 'determined', i: 6 }, { t: 12.0, e: 'determined', i: 8 }, { t: 15.6, e: 'relief', i: 5 }, { t: 17.2, e: 'proud', i: 6 }],
  look: [{ t: 6.9, gx: 0.6, gy: 0, yaw: 0.5, face: -1 }, { t: 10.8, gx: 0.8, gy: -0.2, yaw: 0.6, face: 1 }, { t: 15.8, gx: -0.3, gy: 0, yaw: 0.25 }],
});
const rakib2 = actor(RAKIB, {
  id: 'rakib', x0: 520, y: 0, scale: 1.1, face: 1, vol: 0.5,
  acts: [{ t0: 8.0, t1: 10.4, name: 'chin' }, { t0: 12.3, t1: 14.3, name: 'cheeks' }, { t0: 15.3, t1: 16.8, name: 'stumble', p: { dir: -1 } }, { t0: 17.0, t1: 18.6, name: 'brace', p: { wx: 610, wy: -230 } }],
  emo: [{ t: 6.9, e: 'joy', i: 4, tr: 0.01 }, { t: 7.6, e: 'bored', i: 3 }, { t: 8.5, e: 'confused', i: 5 }, { t: 11.6, e: 'worry', i: 5 }, { t: 12.4, e: 'awe', i: 8 }, { t: 15.2, e: 'fear', i: 6 }, { t: 17.0, e: 'excited', i: 6 }, { t: 18.5, e: 'joy', i: 6 }],
  look: [{ t: 6.9, gx: 0.7, gy: 0.2, yaw: 0.5 }, { t: 12.2, gx: 0.6, gy: 0.9, yaw: 0.55 }, { t: 14.5, gx: 0.3, gy: -0.4, yaw: 0.4 }, { t: 17.5, gx: 0.8, gy: -0.3, yaw: 0.5 }],
});
export function scene2(ctx: CanvasRenderingContext2D, t: number) {
  const cam = { ...KEYS([[7, 800, -150, 1.7], [8.4, 800, -150, 1.42]], t) }; const sk = shake(t, 15.5, 5, 0.6); cam.x += sk.x; cam.y += sk.y;
  const frames: Frame[] = [evalActor(rakib2, t), evalActor(nila2, t), evalActor(tarek2, t)];
  const c: Cut = { t, cam, tilt: tiltDive(t), depth: depthAt(t), tank: tankAt(t), trimF: 0.15, trimA: 0.15, trimFlow: 0, vent: ventAt(t), flood: floodAt(t), blast: 0, valveAng: valveAt(t), lever: null, alarm: t > 11 && t < 18.3 ? 1 : 0, hl: t > 7.6 && t < 10.6 ? 1 : 0, actors: frames };
  cutaway(ctx, c);
  const sp = (x: number, y: number) => sPoint(cam, x, y);
  let p = sp(900, 130); label(ctx, 'ব্যালাস্ট ট্যাংক', 540, 1450, 7.6, 10.4, t, { ax: p[0], ay: p[1] });
  p = sp(1120, -300); label(ctx, 'ভাল্ব', 840, 600, 10.4, 13.2, t, { ax: p[0], ay: p[1], col: '#ff9a9a' });
  p = sp(810, 262); label(ctx, 'বরফ-শীতল পানি!', 480, 1380, 12.9, 15.6, t, { ax: p[0], ay: p[1], col: '#9be3ff' });
  burst(ctx, 'হিসসসস!', 770, 330, 11.5, t, '#d9f4ff', 78, 1.2); burst(ctx, 'ঝপ ঝপ!', 330, 1340, 13.0, t, '#9be3ff', 80, 1.1, 0.1); burst(ctx, 'ডুব!', 540, 700, 16.4, t, '#ffe14a', 120, 1.1);
  hud(ctx, `গভীরতা: ${bnum(depthAt(t))} মি.`, 790, 150);
  label(ctx, 'X-RAY', 190, 150, 7.2, 8.6, t, { col: '#38ff9a', size: 40 });
  if (t < 7.45) { const k = (t - 7) / 0.45; ctx.fillStyle = 'rgba(80,255,170,.35)'; ctx.fillRect(0, 0, W, 1920 * k); ctx.fillStyle = '#9dffd0'; ctx.fillRect(0, 1920 * k - 5, W, 10); }
}

// ------------------------------------------------------------ scene 3
const UP: [number, number] = [1335, -325], DOWN: [number, number] = [1380, -215];
const leverEnd = (t: number): [number, number] => { const q = sm(clamp((t - 22.3) / 0.455)); return [lerp(UP[0], DOWN[0], q), lerp(UP[1], DOWN[1], q)]; };
const nila3 = actor(NILA, {
  id: 'nila', x0: 900, y: 0, scale: 1.1, face: 1, lines: LINES, vol: 0.5,
  acts: [{ t0: 19.3, t1: 21.2, name: 'handsOut' }, { t0: 21.4, t1: 22.4, name: 'pointAt', p: { wx: 1500, wy: -230 } }, { t0: 22.8, t1: 23.8, name: 'shock' }, { t0: 24.2, t1: 27.2, name: 'explain' }, { t0: 28.6, t1: 30.9, name: 'pointUp' }],
  emo: [{ t: 18.8, e: 'excited', i: 5, tr: 0.01 }, { t: 19.3, e: 'confused', i: 6 }, { t: 21.4, e: 'cunning', i: 4 }, { t: 22.8, e: 'shock', i: 6, tr: 0.12 }, { t: 23.7, e: 'excited', i: 5 }, { t: 26.4, e: 'joy', i: 6 }, { t: 28.5, e: 'smirk', i: 5 }, { t: 30.0, e: 'proud', i: 5 }],
  look: [{ t: 18.8, gx: -0.4, gy: 0, yaw: 0.2 }, { t: 21.4, gx: 0.8, gy: -0.1, yaw: 0.6 }, { t: 22.4, gx: 0.9, gy: -0.2, yaw: 0.7 }, { t: 24.0, gx: -0.4, gy: 0, yaw: 0.2 }, { t: 28.5, gx: 0.5, gy: -0.7, yaw: 0.4 }, { t: 29.6, gx: -0.4, gy: 0, yaw: 0.2 }],
});
const tarek3 = actor(TAREK, {
  id: 'tarek', x0: 1270, y: 0, scale: 1.1, face: 1, vol: 0.6,
  acts: [{ t0: 19.2, t1: 21.4, name: 'proud' }, { t0: 21.5, t1: 22.4, name: 'hold', p: { wx: UP[0], wy: UP[1] } }, { t0: 21.9, t1: 22.4, name: 'crouch', p: { d: 14 } }, { t0: 22.3, t1: 23.0, name: 'reach', p: { x0: UP[0], y0: UP[1], x1: DOWN[0], y1: DOWN[1], k: 0.65, str: 1.2 } }, { t0: 25.0, t1: 27, name: 'thumb' }, { t0: 27.8, t1: 30.9, name: 'proud' }],
  emo: [{ t: 18.8, e: 'proud', i: 6, tr: 0.01 }, { t: 21.6, e: 'determined', i: 7 }, { t: 22.4, e: 'pain', i: 6, tr: 0.1 }, { t: 23.2, e: 'cunning', i: 5 }, { t: 25.0, e: 'proud', i: 6 }, { t: 28.0, e: 'joy', i: 5 }],
  look: [{ t: 18.8, gx: 0.7, gy: 0, yaw: 0.6 }, { t: 21.5, gx: 0.8, gy: -0.3, yaw: 0.65 }, { t: 24.0, gx: -0.2, gy: 0, yaw: 0.3 }],
});
const rakib3 = actor(RAKIB, {
  id: 'rakib', x0: 770, y: 0, scale: 1.1, face: 1, vol: 0.5,
  acts: [{ t0: 22.7, t1: 25.6, name: 'ears' }, { t0: 27.3, t1: 28.7, name: 'cheer' }],
  emo: [{ t: 18.8, e: 'joy', i: 6, tr: 0.01 }, { t: 20.5, e: 'confused', i: 5 }, { t: 22.7, e: 'fear', i: 7, tr: 0.1 }, { t: 23.6, e: 'shock', i: 5 }, { t: 26.4, e: 'relief', i: 5 }, { t: 27.3, e: 'excited', i: 7 }],
  look: [{ t: 18.8, gx: 0.6, gy: 0, yaw: 0.5 }, { t: 22.7, gx: 0.9, gy: -0.2, yaw: 0.6 }, { t: 27.0, gx: 0.3, gy: -0.6, yaw: 0.4 }],
});
export function scene3(ctx: CanvasRenderingContext2D, t: number) {
  const cam = { ...KEYS([[19, 1060, -170, 1.22], [30.9, 1100, -170, 1.22]], t) }; const sk = shake(t, 22.9, 16, 0.9); cam.x += sk.x; cam.y += sk.y;
  const frames = [evalActor(rakib3, t), evalActor(nila3, t), evalActor(tarek3, t)];
  const d = depthAt(t);
  const tilt = (t > 24 ? clamp(-(depthAt(t + 0.05) - depthAt(t - 0.05)) / 0.1 * 0.0035, -0.07, 0.07) : tiltDive(t));
  cutaway(ctx, { t, cam, tilt, depth: d, tank: tankAt(t), trimF: 0.15, trimA: 0.15, trimFlow: 0, vent: 0, flood: 0, blast: blastAt(t), valveAng: valveAt(19), lever: t > 21.4 ? leverEnd(t) : UP, alarm: blastAt(t) > 0 ? 1 : 0, hl: 0, actors: frames });
  const sp = (x: number, y: number) => sPoint(cam, x, y);
  let p = sp(1500, -260); label(ctx, 'এয়ার ট্যাংক', 760, 640, 21.4, 24.6, t, { ax: p[0], ay: p[1], col: '#ff9a9a' });
  p = sp(1000, 120); label(ctx, 'পানি বের হচ্ছে!', 480, 1400, 23.8, 26.6, t, { ax: p[0], ay: p[1], col: '#9be3ff' });
  burst(ctx, 'ঠকাস!', 640, 880, 22.75, t, '#ffe14a', 90, 0.9); burst(ctx, 'ঝড়াৎ!!', 440, 1330, 23.05, t, '#ffffff', 96, 1.2, 0.12);
  hud(ctx, `গভীরতা: ${bnum(d)} মি.`, 790, 150);
  if (t > 19.0 && t < 21.6) { const k = backOut((t - 19.5) / 0.3); if (k > 0) { ctx.save(); ctx.translate(540, 520); ctx.scale(k, k); ctx.font = `900 260px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 22; ctx.strokeStyle = OUT; ctx.strokeText('?', 0, 0); ctx.fillStyle = '#ffe14a'; ctx.fillText('?', 0, 0); ctx.restore(); } }
  // plastic-bottle analogy panel
  if (t > 28.3 && t < 31) {
    const k = backOut((t - 28.3) / 0.35) * clamp((31 - t) / 0.2);
    ctx.save(); ctx.translate(800, 440); ctx.scale(k, k); ctx.translate(-220, -265);
    flat(ctx, () => rrect(ctx, 0, 0, 440, 530, 34), '#e7f7ff', OUT, 8); ctx.save(); ctx.beginPath(); rrect(ctx, 4, 4, 432, 522, 30); ctx.clip();
    ctx.fillStyle = '#34c1e8'; ctx.fillRect(0, 180, 440, 400); ctx.fillStyle = '#1f93cf'; ctx.fillRect(0, 340, 440, 300);
    ctx.beginPath(); for (let x = 0; x <= 440; x += 14) ctx.lineTo(x, 180 + Math.sin(x * 0.05 + t * 3) * 4); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke();
    const rel = 29.4, by = t < rel ? 395 : 395 - 270 * easeOut((t - rel) / 0.45) + (t > rel + 0.45 ? Math.sin((t - rel - 0.45) * 7) * 9 * Math.exp(-(t - rel - 0.45) * 1.6) : 0) + 14 * clamp((t - rel - 0.5) / 1);
    ctx.save(); ctx.translate(220, by); flat(ctx, () => rrect(ctx, -34, -20, 68, 150, 26), 'rgba(210,240,255,.85)', OUT, 5); flat(ctx, () => rrect(ctx, -14, -46, 28, 30, 6), '#e8403f', OUT, 4); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-24, 10, 8, 90); ctx.restore();
    if (t < rel + 0.2) { const hy = Math.min(by - 90, 395 - 90) - (t > rel ? (t - rel) * 900 : 0); cel(ctx, () => rrect(ctx, 190, hy - 160, 60, 190, 24), '#dba074', '#b97a52', 10, OUT, 5); }
    ctx.restore();
    ctx.fillStyle = OUT; ctx.font = `800 32px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('প্লাস্টিকের বোতল', 220, 505); ctx.restore();
    ring(ctx, 800 - 220 + 220, 440 - 265 + 180 * k, 29.4, t, 160, 0.8, '#fff', 0.2, 5); drops(ctx, t, 29.4, 800, 440 - 265 * k + 180, 12, 160, 420, 6, '#e8f8ff', 0.9);
  }
}

// ------------------------------------------------------------ scene 5
const SEAT = { rakib: 2130, dina: 2010, sumon: 2500, tarek: 2620, nila: 2310 };
const mk = (def: typeof NILA, id: string, x0: number, x1: number, a: number, b: number, style: string, seat: number | null, endFace: 1 | -1) => actor(def, {
  id, x0, y: 0, scale: 1.1, face: 1, vol: 0.5, lines: id === 'nila' ? LINES : [],
  moves: [{ t0: a, t1: b, x0, x1, style, face: 1 }],
  acts: seat !== null ? [{ t0: b - 0.3, t1: 55.2, name: 'sit', p: { sx: 0, h: 78, inT: 0.55 } }] : [],
  look: [{ t: 42.9, gx: 0.6, gy: 0, yaw: 0.5 }, ...(endFace === -1 ? [{ t: b - 0.25, gx: 0.6, gy: 0, yaw: 0.5, face: -1 as const }] : [])],
});
const nila5 = mk(NILA, 'nila', 1000, SEAT.nila, 47.6, 53.2, 'walk', null, 1);
const tarek5 = mk(TAREK, 'tarek', 1300, SEAT.tarek, 47.8, 52.4, 'hurry', 1, -1);
const rakib5 = mk(RAKIB, 'rakib', 1100, SEAT.rakib, 47.0, 49.5, 'run', 1, 1);
const dina5 = mk(DINA, 'dina', 950, SEAT.dina, 47.4, 50.7, 'hurry', 1, 1);
const sumon5 = mk(SUMON, 'sumon', 1200, SEAT.sumon, 47.6, 52.0, 'hurry', 1, -1);
nila5.acts.push({ t0: 43.4, t1: 46.2, name: 'handsOut' }, { t0: 46.4, t1: 47.5, name: 'explainB' }, { t0: 49.7, t1: 51.3, name: 'balance', p: { k: 0.6 } }, { t0: 53.3, t1: 54.9, name: 'explain' }, { t0: 51.5, t1: 52.9, name: 'point' });
nila5.emo.push({ t: 42.9, e: 'smirk', i: 5, tr: 0.01 }, { t: 44.4, e: 'relief', i: 4 }, { t: 47.0, e: 'cunning', i: 5 }, { t: 49.5, e: 'shock', i: 6 }, { t: 50.4, e: 'worry', i: 4 }, { t: 51.6, e: 'relief', i: 6 }, { t: 53.0, e: 'joy', i: 5 });
tarek5.acts.push({ t0: 50.3, t1: 51.5, name: 'stumble', p: { dir: 1 } }, { t0: 53.4, t1: 55, name: 'eat' });
tarek5.emo.push({ t: 42.9, e: 'proud', i: 5, tr: 0.01 }, { t: 46.8, e: 'smirk', i: 5 }, { t: 50.2, e: 'shock', i: 7 }, { t: 51.5, e: 'relief', i: 5 }, { t: 53.0, e: 'joy', i: 6 });
rakib5.acts.push({ t0: 43.5, t1: 46.4, name: 'hips' }, { t0: 46.5, t1: 47.2, name: 'cheer' }, { t0: 51.2, t1: 52.2, name: 'brace', p: { wx: 2250, wy: -120 } }, { t0: 52.5, t1: 55, name: 'eat' });
rakib5.emo.push({ t: 42.9, e: 'sad', i: 3, tr: 0.01 }, { t: 44.5, e: 'bored', i: 4 }, { t: 46.6, e: 'excited', i: 8 }, { t: 49.6, e: 'joy', i: 7 }, { t: 51.1, e: 'worry', i: 5 }, { t: 52.2, e: 'excited', i: 7 });
dina5.acts.push({ t0: 49.9, t1: 51.2, name: 'balance', p: { k: 0.6 } }, { t0: 52.6, t1: 55, name: 'eat' });
dina5.emo.push({ t: 42.9, e: 'bored', i: 3, tr: 0.01 }, { t: 47.0, e: 'excited', i: 5 }, { t: 49.8, e: 'fear', i: 6 }, { t: 51.5, e: 'relief', i: 5 }, { t: 53, e: 'joy', i: 5 });
sumon5.acts.push({ t0: 50.2, t1: 51.6, name: 'balance', p: { k: 0.6 } }, { t0: 53.2, t1: 55, name: 'eat' });
sumon5.emo.push({ t: 42.9, e: 'bored', i: 4, tr: 0.01 }, { t: 47.0, e: 'excited', i: 4 }, { t: 50.0, e: 'fear', i: 7 }, { t: 51.6, e: 'relief', i: 5 }, { t: 53.5, e: 'joy', i: 6 });
const crew5 = [dina5, rakib5, sumon5, tarek5, nila5];
let avgCache = { t: -1, v: 1100 };
function tilt5(t: number, frames: Frame[]) {
  const avg = frames.reduce((a, f) => a + f.x, 0) / frames.length; avgCache = { t, v: avg };
  return clamp(0.00013 * (avg - 1110), 0, 0.12) * (1 - sm((t - 51) / 3.2));
}
export function scene5(ctx: CanvasRenderingContext2D, t: number) {
  const frames = crew5.map((s) => evalActor(s, t));
  const tilt = tilt5(t, frames);
  const cx = lerp(1050, 2150, sm((t - 46.6) / 5.4));
  const cam = { x: cx, y: -170, z: 1.0 }; const sk = shake(t, 50.55, 6, 0.5); cam.x += sk.x; cam.y += sk.y;
  const trimA = lerp(0.9, 0.1, sm((t - 51.0) / 3.2)), trimF = 1 - trimA;
  const flow = t > 50.9 && t < 54.4 ? clamp(Math.min((t - 50.9) / 0.4, (54.4 - t) / 0.5)) : 0;
  cutaway(ctx, { t, cam, tilt, depth: 60, tank: 0.0, trimF: trimF * 0.85 + 0.05, trimA: trimA * 0.85 + 0.05, trimFlow: flow, vent: 0, flood: 0, blast: 0, valveAng: 0, lever: null, alarm: 0, hl: 0, actors: frames, props: { slide: 34 * sm((t - 49.7) / 1.2) } });
  const sp = (x: number, y: number) => sPoint(cam, x, y);
  // big on-screen question text
  if (t > 48.8 && t < 52.6) {
    const k = backOut((t - 48.8) / 0.3) * clamp((52.6 - t) / 0.25);
    ctx.save(); ctx.translate(540, 360); ctx.rotate(-0.05); ctx.scale(k, k);
    ctx.font = `900 62px ${FONT}`; const txt = 'সবাই খেতে গেলে হেলে যায়?!'; const w = ctx.measureText(txt).width + 70; if (w > 1000) ctx.scale(1000 / w, 1000 / w);
    flat(ctx, () => rrect(ctx, -w / 2, -70, w, 140, 34), '#ffe14a', OUT, 9); ctx.fillStyle = '#e0292d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 4); ctx.restore();
  }
  const p = sp(2650, 130); label(ctx, 'ট্রিম ট্যাংক', 760, 1450, 51.4, 54.6, t, { ax: p[0], ay: p[1], col: '#9be3ff' });
  burst(ctx, 'ক্যাঁচ…', 300, 760, 49.6, t, '#ffd0a0', 84, 1.0, -0.2); burst(ctx, 'ধুপ!', 540, 1000, 50.5, t, '#ffe14a', 90, 0.8);
  burst(ctx, 'ঘপ ঘপ!', 280, 1350, 51.5, t, '#cfeaff', 70, 1.0, 0.08);
  hud(ctx, tilt > 0.02 ? `কাত: ${bnum((tilt * 180) / Math.PI)}°` : 'ভারসাম্য ঠিক ✔', 790, 150);
  void avgCache;
}
