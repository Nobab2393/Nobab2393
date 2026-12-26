// Projector-screen mini cartoons: the "dream" the comedian describes. Fully animated, cel-shaded.
import { C, INK, TAU, circle, clamp, ik2, limb, mix, smooth, type Ctx, type V2 } from './core';
import { drawHead, faceOf, type HeadSpec } from './face';

export const FONT = '"Noto Sans Bengali","Hind Siliguri","Nirmala UI","Vrinda","Shonar Bangla","Kalpurush",sans-serif';
export const SW = 620;
export const SH = 390;

function txt(ctx: Ctx, s: string, x: number, y: number, size: number, fill: string, stroke = INK, align: CanvasTextAlign = 'center', lw = 8) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.strokeText(s, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

function ink(ctx: Ctx, w = 4) {
  ctx.lineWidth = w;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

interface DonkeyO {
  ph: number; dir: number; col: string; jersey: string; num: string; rot?: number; mouth?: number; blink?: number; t: number; eye?: 'happy' | 'x' | 'normal'; tailK?: number;
}
export function donkey(ctx: Ctx, x: number, y: number, s: number, o: DonkeyO) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * o.dir, s);
  if (o.rot) {
    ctx.translate(0, -50);
    ctx.rotate(o.rot);
    ctx.translate(0, 50);
  }
  const shade = mix(o.col, '#000000', 0.22);
  const hips: [number, number, number][] = [[-36, -52, 0], [34, -52, Math.PI], [-30, -52, Math.PI], [40, -52, 0]];
  hips.forEach(([hx, hy, off], i) => {
    const a = Math.sin(o.ph + off) * 0.85;
    const bend = Math.max(0, Math.cos(o.ph + off)) * 0.95;
    const k: V2 = [hx + Math.sin(a) * 28, hy + Math.cos(a) * 28];
    const f: V2 = [k[0] + Math.sin(a - bend) * 28, k[1] + Math.cos(a - bend) * 28];
    limb(ctx, [[hx, hy], k, f], 12, i < 2 ? shade : o.col, shade, 3);
    ctx.beginPath();
    ctx.ellipse(f[0], f[1] + 2, 8, 5, 0, 0, TAU);
    ctx.fillStyle = '#2b2430';
    ctx.fill();
  });
  // tail
  const sw = Math.sin(o.t * 6) * 0.5 * (o.tailK ?? 1);
  ctx.beginPath();
  ctx.moveTo(-50, -74);
  ctx.quadraticCurveTo(-72, -70 + sw * 20, -66 + sw * 14, -34);
  ctx.strokeStyle = C(INK);
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = o.col;
  ctx.lineWidth = 5;
  ctx.stroke();
  // body + jersey
  ctx.beginPath();
  ctx.ellipse(0, -62, 54, 28, 0, 0, TAU);
  ctx.fillStyle = o.col;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = o.jersey;
  ctx.fillRect(-26, -100, 56, 70);
  ctx.fillStyle = mix(o.jersey, '#ffffff', 0.35);
  ctx.fillRect(-26, -100, 8, 70);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.ellipse(8, -44, 70, 20, 0, 0, TAU);
  ctx.globalAlpha = 0.5;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, -62, 54, 28, 0, 0, TAU);
  ink(ctx, 4);
  ctx.save();
  ctx.scale(o.dir < 0 ? -1 : 1, 1);
  ctx.font = '900 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.restore();
  // neck + head
  ctx.beginPath();
  ctx.moveTo(30, -80);
  ctx.quadraticCurveTo(52, -90, 64, -118);
  ctx.lineTo(86, -108);
  ctx.quadraticCurveTo(66, -72, 46, -48);
  ctx.closePath();
  ctx.fillStyle = o.col;
  ctx.fill();
  ink(ctx, 4);
  // mane
  ctx.beginPath();
  ctx.moveTo(40, -98);
  ctx.lineTo(56, -128);
  ctx.lineTo(66, -122);
  ctx.lineTo(68, -118);
  ctx.strokeStyle = C('#3a3040');
  ctx.lineWidth = 7;
  ctx.stroke();
  // ears (long!)
  for (const e of [0, 1]) {
    ctx.save();
    ctx.translate(72 + e * 8, -124);
    ctx.rotate(-0.35 + e * 0.4 + Math.sin(o.t * 5 + e) * 0.08);
    ctx.beginPath();
    ctx.ellipse(0, -20, 8, 24, 0, 0, TAU);
    ctx.fillStyle = e ? shade : o.col;
    ctx.fill();
    ink(ctx, 3.5);
    ctx.beginPath();
    ctx.ellipse(0, -18, 3.5, 14, 0, 0, TAU);
    ctx.fillStyle = '#f0a0b0';
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(86, -106);
  ctx.rotate(-0.25);
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 19, 0, 0, TAU);
  ctx.fillStyle = o.col;
  ctx.fill();
  ink(ctx, 4);
  ctx.beginPath();
  ctx.ellipse(18, 6, 15, 12, 0, 0, TAU);
  ctx.fillStyle = '#e9dcc4';
  ctx.fill();
  ink(ctx, 3.5);
  circle(ctx, 24, 2, 2.6, '#2b2430', false);
  // mouth
  const mo = o.mouth ?? 0;
  ctx.beginPath();
  ctx.moveTo(8, 12);
  ctx.quadraticCurveTo(18, 14 + mo * 10, 28, 11);
  ctx.strokeStyle = C(INK);
  ctx.lineWidth = 3;
  ctx.stroke();
  if (mo > 0.3) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(14, 12, 8, 4);
  }
  // eye
  const bl = o.blink ?? 0;
  if (o.eye === 'x') {
    ctx.strokeStyle = C(INK);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-4, -8); ctx.lineTo(6, 2); ctx.moveTo(6, -8); ctx.lineTo(-4, 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(2, -4, 6.5, 7.5 * (1 - bl), 0, 0, TAU);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ink(ctx, 2.8);
    if (bl < 0.7) circle(ctx, 4, -3.5, 3.2, '#2b2430', false);
  }
  ctx.restore();
  ctx.restore();
  // jersey number drawn upright in world space
  ctx.save();
  ctx.translate(x, y);
  if (o.rot) {
    ctx.translate(0, -50 * s);
    ctx.rotate(o.rot * o.dir);
    ctx.translate(0, 50 * s);
  }
  txt(ctx, o.num, 2 * s * o.dir, -62 * s, 22 * s, '#fff', INK, 'center', 4);
  ctx.restore();
}

function referee(ctx: Ctx, x: number, y: number, s: number, ph: number, o: { dir: number; rot?: number; card?: number; whistle?: boolean }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * o.dir, s);
  if (o.rot) {
    ctx.translate(0, -50);
    ctx.rotate(o.rot);
    ctx.translate(0, 50);
  }
  const a = Math.sin(ph) * 0.8;
  limb(ctx, [[-6, -46], [-6 + Math.sin(a) * 18, -24], [-6 + Math.sin(a - 0.4) * 36, -2]], 10, '#222', '#111', 3);
  limb(ctx, [[8, -46], [8 + Math.sin(-a) * 18, -24], [8 + Math.sin(-a - 0.4) * 36, -2]], 10, '#222', '#111', 3);
  ctx.beginPath();
  ctx.roundRect(-16, -96, 34, 54, 10);
  ctx.fillStyle = '#f6d935';
  ctx.fill();
  ink(ctx, 3.5);
  const arm = o.card ? -2.4 : Math.sin(ph + 1) * 0.6;
  limb(ctx, [[0, -88], [Math.sin(arm) * 18, -88 + Math.cos(arm) * 18], [Math.sin(arm) * 34, -88 + Math.cos(arm) * 34]], 9, '#f6d935', '#c9ae10', 3);
  if (o.card) {
    ctx.save();
    ctx.translate(Math.sin(arm) * 40, -88 + Math.cos(arm) * 40 - 8);
    ctx.fillStyle = '#ffe11c';
    ctx.fillRect(-8, -16, 16, 22);
    ink(ctx, 2.5);
    ctx.restore();
  }
  circle(ctx, 0, -112, 17, '#d9a066', true, 3.5);
  ctx.beginPath();
  ctx.arc(0, -116, 17, Math.PI, TAU);
  ctx.fillStyle = '#222';
  ctx.fill();
  ink(ctx, 3);
  circle(ctx, 6, -110, 3, '#fff', false);
  circle(ctx, 7, -110, 1.6, '#222', false);
  ctx.beginPath();
  ctx.arc(11, -102, o.whistle ? 5 : 3, 0, TAU);
  ctx.fillStyle = '#ddd';
  ctx.fill();
  ink(ctx, 2);
  ctx.restore();
}

function stars(ctx: Ctx, t: number, n: number, w: number, h: number) {
  for (let i = 0; i < n; i++) {
    const x = (i * 97.3) % w;
    const y = (i * 53.7) % h;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + (i % 5) * 0.4) + i));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, 2.5, 2.5);
  }
  ctx.globalAlpha = 1;
}

function bubble(ctx: Ctx, s: string, x: number, y: number, size: number, shake = 0, t = 0) {
  ctx.save();
  ctx.translate(x + Math.sin(t * 40) * shake, y + Math.cos(t * 37) * shake);
  ctx.font = `800 ${size}px ${FONT}`;
  const w = ctx.measureText(s).width + 28;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -size * 0.8, w, size * 1.6, 18);
  ctx.moveTo(-10, size * 0.8);
  ctx.lineTo(-22, size * 1.3);
  ctx.lineTo(8, size * 0.8);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ink(ctx, 4);
  txt(ctx, s, 0, 2, size, '#b3202a', '#fff', 'center', 0);
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
function football(ctx: Ctx, t: number) {
  const lt = t % 10;
  // night sky + stadium
  ctx.fillStyle = '#1a2a5e';
  ctx.fillRect(0, 0, SW, SH);
  ctx.fillStyle = '#233a7a';
  ctx.fillRect(0, 90, SW, 90);
  stars(ctx, t, 28, SW, 80);
  // floodlights
  for (const fx of [70, 550]) {
    ctx.fillStyle = '#3a3a52';
    ctx.fillRect(fx - 4, 40, 8, 160);
    ctx.fillStyle = `rgba(255,248,200,${0.85 + Math.sin(t * 20 + fx) * 0.05})`;
    ctx.fillRect(fx - 26, 26, 52, 22);
    ink(ctx, 3);
  }
  // stands with cheering donkeys (heads bob)
  ctx.fillStyle = '#44326a';
  ctx.fillRect(0, 150, SW, 80);
  for (let i = 0; i < 20; i++) {
    const hx = 15 + i * 31;
    const hy = 188 + (i % 2) * 18 + Math.sin(t * 5 + i * 1.7) * 4 * (lt > 5 && lt < 8 ? 2 : 1);
    ctx.beginPath();
    ctx.ellipse(hx, hy, 11, 8, 0, 0, TAU);
    ctx.fillStyle = i % 3 ? '#9a9aa6' : '#b0a090';
    ctx.fill();
    ink(ctx, 2);
    for (const e of [-6, 5]) {
      ctx.beginPath();
      ctx.ellipse(hx + e, hy - 13 + Math.sin(t * 4 + i) * 1.5, 3, 9, e * 0.04, 0, TAU);
      ctx.fill();
      ink(ctx, 2);
    }
  }
  // grass with stripes scrolling (parallax with the play)
  const sx = (t * 24) % 80;
  for (let i = -1; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#2f9a47' : '#37ad50';
    ctx.fillRect(i * 80 - sx, 230, 80, 160);
  }
  ctx.fillStyle = '#e8f5e0';
  ctx.fillRect(0, 228, SW, 4);
  // goalpost
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 6;
  ctx.strokeRect(540 - ((t * 24) % 1), 240, 60, 70);
  const gy = 340;
  // players
  const dv = lt > 4.8 && lt < 7.6; // diving beat
  const mk = (x: number, ph: number, dir: number, red: boolean, n: string, extra: Partial<DonkeyO> = {}) =>
    donkey(ctx, x, gy + (red ? 8 : -6), 0.8, { ph, dir, col: red ? '#a9a5b8' : '#b5a590', jersey: red ? '#d93a3a' : '#3a78d9', num: n, t, mouth: 0.2, blink: Math.sin(t * 2.3 + x) > 0.97 ? 1 : 0, ...extra });
  const p1 = 150 + 150 * (0.5 + 0.5 * Math.sin(t * 0.9));
  const d1 = Math.cos(t * 0.9) >= 0 ? 1 : -1;
  mk(100 + 80 * Math.sin(t * 0.7 + 1), t * 11, Math.cos(t * 0.7 + 1) > 0 ? 1 : -1, false, '4');
  mk(p1, t * 12, d1, true, '9');
  mk(470 - 120 * (0.5 + 0.5 * Math.sin(t * 0.8 + 0.5)), t * 12 + 1, -Math.sign(Math.cos(t * 0.8 + 0.5)) || 1, false, '5');
  mk(300 + 140 * Math.sin(t * 0.6 + 2), t * 10 + 2, Math.cos(t * 0.6 + 2) > 0 ? 1 : -1, true, '3');
  // ball with real bounce physics
  const u = (t * 1.5) % 1;
  const bh = 70 * 4 * u * (1 - u);
  circle(ctx, p1 + d1 * 62, gy - 14 - bh, 13, '#fff', true, 3.5);
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(p1 + d1 * 62 + Math.sin(t * 10) * 3, gy - 14 - bh, 5, 0, TAU);
  ctx.fill();
  // the Neymar dive
  if (!dv) {
    mk(380, t * 11, -1, false, '7');
  } else {
    const k = lt - 4.8;
    const dive = smooth(k / 0.45);
    const rot = -1.45 * dive;
    const roll = k > 0.7 && k < 1.9 ? Math.sin(k * 11) * 0.28 : 0;
    const stand = k > 1.9 ? smooth((k - 1.9) / 0.3) : 0;
    donkey(ctx, 330 - 40 * dive, gy - 6 + 24 * dive * (1 - stand), 0.85, {
      ph: 0, dir: -1, col: '#b5a590', jersey: '#3a78d9', num: '7', t, rot: (rot + roll) * (1 - stand),
      mouth: k > 0.45 && k < 1.9 ? 1 : 0.3, eye: k > 0.6 && k < 1.9 ? 'x' : 'normal',
    });
    if (k > 0.5 && k < 2.4) bubble(ctx, k < 1.2 ? 'আআআহ!' : 'ফাউল!!', 250, 120, 28, 2, t);
    // referee runs in, whistles, flashes card, then gets booted
    const rk = k - 0.4;
    if (rk > 0) {
      let rx = 560 - Math.min(rk / 0.9, 1) * 200;
      let ry = gy;
      let rr = 0;
      const kick = k - 2.2;
      if (kick > 0) {
        const vx = 330, vy = -440;
        rx = 360 + vx * kick;
        ry = gy + vy * kick + 0.5 * 900 * kick * kick;
        rr = kick * 9;
      }
      referee(ctx, rx, ry, 0.82, t * 12, { dir: -1, rot: rr, card: k > 1.2 && k < 2.2 ? 1 : 0, whistle: k < 1.2 });
      if (kick > 0 && kick < 0.35) {
        txt(ctx, '★ ✦ ★', 372, gy - 60, 26, '#ffe11c', INK, 'center', 6);
      }
    }
    if (k > 1.9 && k < 2.9) mk(300, t * 14, 1, false, '7', { mouth: 1 });
  }
}

const SPEC_DOC: HeadSpec = { skin: '#e0b48a', skinSh: '#bd8f63', hair: '#cfcfd8', hairHi: '#ffffff', style: 'bald', brow: '#9a9aa6', glasses: true, mustache: true };
const SPEC_FRIEND: HeadSpec = { skin: '#b07848', skinSh: '#8e5b33', hair: '#2a1d16', hairHi: '#5a4030', style: 'cap', cap: '#e8742c', brow: '#1d140f' };

function person(ctx: Ctx, x: number, y: number, spec: HeadSpec, face: string, shirt: string, t: number, o: { armL: V2; armR: V2; turn?: number; shake?: number; coat?: boolean; k?: number }) {
  const sh = o.shake || 0;
  const jx = Math.sin(t * 45) * sh;
  ctx.save();
  ctx.translate(x + jx, y);
  const br = Math.sin(t * 2.3) * 1.5;
  // torso
  ctx.beginPath();
  ctx.roundRect(-44, -150 + br, 88, 150, 22);
  ctx.fillStyle = shirt;
  ctx.fill();
  ink(ctx, 4);
  if (o.coat) {
    ctx.fillStyle = '#e9edf5';
    ctx.fillRect(-4, -146 + br, 8, 140);
    ctx.fillStyle = '#9ab6e0';
    ctx.beginPath();
    ctx.moveTo(-14, -148 + br);
    ctx.lineTo(0, -120 + br);
    ctx.lineTo(14, -148 + br);
    ctx.fill();
  }
  const sL: V2 = [-40, -128 + br];
  const sR: V2 = [40, -128 + br];
  for (const [sp, tg, s] of [[sL, o.armL, -1], [sR, o.armR, 1]] as [V2, V2, number][]) {
    const { mid, end } = ik2(sp[0], sp[1], sp[0] + tg[0], sp[1] + tg[1], 62, 58, (m) => m[1] + s * (m[0] - sp[0]) * 0.5);
    limb(ctx, [sp, mid, end], 22, o.coat ? '#e9edf5' : shirt, o.coat ? '#bcc4d6' : mix(shirt, '#000', 0.25), 3.5);
    circle(ctx, end[0], end[1], 13, spec.skin, true, 3.5);
  }
  drawHead(ctx, spec, faceOf(face, o.k ?? 1), { x: 0, y: -192 + br, r: 50, rot: Math.sin(t * 1.2) * 0.03, turn: o.turn ?? 0, t });
  ctx.restore();
}

function clinicBase(ctx: Ctx, t: number) {
  ctx.fillStyle = '#cfe8e3';
  ctx.fillRect(0, 0, SW, SH);
  ctx.fillStyle = '#b4d6d0';
  ctx.fillRect(0, 0, SW, 40);
  ctx.fillStyle = '#a9835a';
  ctx.fillRect(0, 300, SW, 90);
  ctx.fillStyle = '#8f6c46';
  for (let i = 0; i < 10; i++) ctx.fillRect(i * 66, 300, 3, 90);
  // diploma frame + wall clock (ticks) + window
  ctx.fillStyle = '#fff';
  ctx.fillRect(250, 50, 90, 60);
  ink(ctx, 4);
  circle(ctx, 130, 90, 28, '#fff', true, 4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(130, 90);
  ctx.lineTo(130 + Math.sin(Math.floor(t) * TAU / 60) * 22, 90 - Math.cos(Math.floor(t) * TAU / 60) * 22);
  ctx.stroke();
  ctx.fillStyle = '#9fd6ff';
  ctx.fillRect(470, 50, 100, 90);
  ink(ctx, 4);
  // plant sways
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(590, 300);
    ctx.rotate(-0.5 + i * 0.25 + Math.sin(t * 1.6 + i) * 0.06);
    ctx.beginPath();
    ctx.ellipse(0, -36, 9, 38, 0, 0, TAU);
    ctx.fillStyle = '#2f9a47';
    ctx.fill();
    ink(ctx, 3);
    ctx.restore();
  }
  ctx.fillStyle = '#b3603a';
  ctx.fillRect(570, 296, 40, 36);
  // desk
  ctx.fillStyle = '#7a4a2a';
  ctx.fillRect(330, 250, 220, 16);
  ctx.fillRect(344, 266, 14, 60);
  ctx.fillRect(522, 266, 14, 60);
  ink(ctx, 3);
  // couch
  ctx.fillStyle = '#c44f6a';
  ctx.beginPath();
  ctx.roundRect(30, 240, 210, 80, 18);
  ctx.fill();
  ink(ctx, 4);
}

function clinic(ctx: Ctx, t: number, mood: 'panic' | 'rx' | 'bet') {
  clinicBase(ctx, t);
  const w = Math.sin(t * 9) * 4;
  let docFace = 'panic';
  let docL: V2 = [-22, -112 + w];
  let docR: V2 = [22, -112 - w];
  let friendFace = 'sad';
  let bub = '';
  let frL: V2 = [8, 70];
  let frR: V2 = [60, 70];
  if (mood === 'rx') {
    docFace = 'cunning';
    docL = [-30, 60];
    docR = [-20 + Math.sin(t * 11) * 14, 78 + Math.sin(t * 7) * 3];
    friendFace = 'helpless';
  } else if (mood === 'bet') {
    docFace = t % 6 < 3 ? 'shock' : 'terror';
    docL = [-50, -90];
    docR = [-40, -60];
    friendFace = 'excited';
    frR = [90, 20 + Math.sin(t * 6) * 6];
    bub = 'কাল থেকে খাই?';
  } else {
    bub = t % 4 < 2 ? 'ড্যামেজ!!' : '';
  }
  person(ctx, 450, 330, SPEC_DOC, docFace, '#5a78c8', t, { armL: docL, armR: docR, turn: -0.5, shake: mood === 'panic' ? 1.6 : 0, coat: true });
  person(ctx, 140, 330, SPEC_FRIEND, friendFace, '#e8742c', t, { armL: frL, armR: frR, turn: 0.5, shake: friendFace === 'helpless' ? 0.6 : 0 });
  if (mood === 'rx') {
    // prescription paper + glowing pill
    ctx.save();
    ctx.translate(392, 238);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-34, -20, 68, 28);
    ink(ctx, 3);
    ctx.strokeStyle = '#6a7fc0';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-26, -12 + i * 8);
      ctx.lineTo(Math.min(26, -26 + ((t * 30 + i * 12) % 60)), -12 + i * 8);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.translate(300, 130 + Math.sin(t * 3) * 8);
    ctx.rotate(t * 1.4);
    ctx.beginPath();
    ctx.roundRect(-44, -18, 88, 36, 18);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#e03a4a';
    ctx.fillRect(-44, -18, 44, 36);
    ctx.restore();
    ink(ctx, 4);
    ctx.restore();
    for (let i = 0; i < 5; i++) {
      const a = t * 2 + i * 1.3;
      ctx.fillStyle = '#fff6a8';
      ctx.fillRect(300 + Math.cos(a) * 70, 130 + Math.sin(t * 3) * 8 + Math.sin(a) * 40, 6, 6);
    }
    txt(ctx, 'রাতেই খাবি!', 310, 40, 34, '#ffe11c');
  }
  if (bub) bubble(ctx, bub, mood === 'bet' ? 200 : 450, mood === 'bet' ? 70 : 60, 30, mood === 'panic' ? 3 : 0, t);
}

function bet(ctx: Ctx, t: number) {
  clinic(ctx, t, 'bet');
}

function finalMatch(ctx: Ctx, t: number) {
  ctx.fillStyle = '#12142e';
  ctx.fillRect(0, 0, SW, SH);
  stars(ctx, t, 36, SW, 140);
  // scoreboard
  ctx.fillStyle = '#0b0b16';
  ctx.beginPath();
  ctx.roundRect(60, 36, 500, 124, 16);
  ctx.fill();
  ink(ctx, 5);
  const flash = Math.sin(t * 8) > 0;
  txt(ctx, 'ফাইনাল ম্যাচ', 310, 66, 40, flash ? '#ffe11c' : '#ff7a2c');
  txt(ctx, 'গাধা FC   0 : 0   গাধা United', 310, 122, 30, '#ffffff', INK, 'center', 5);
  // betting slip with ALL savings on #1
  ctx.save();
  ctx.translate(150, 262 + Math.sin(t * 2.4) * 6);
  ctx.rotate(-0.1 + Math.sin(t * 2) * 0.03);
  ctx.fillStyle = '#fff6d0';
  ctx.fillRect(-100, -66, 200, 132);
  ink(ctx, 4);
  txt(ctx, 'সব সেভিংস', 0, -34, 26, '#b3202a', '#fff6d0', 'center', 0);
  txt(ctx, '১ নম্বর গাধা', 0, 2, 26, '#1a1a1a', '#fff6d0', 'center', 0);
  txt(ctx, '💰💰💰', 0, 40, 30, '#000', 'transparent', 'center', 0);
  ctx.restore();
  // #1 donkey warms up
  donkey(ctx, 420, 340, 1.25, { ph: t * 9, dir: -1, col: '#b5a8c8', jersey: '#ffcf2e', num: '1', t, mouth: Math.abs(Math.sin(t * 3)), blink: Math.sin(t * 2.1) > 0.96 ? 1 : 0 });
  // money bills flying with gravity-ish flutter
  for (let i = 0; i < 6; i++) {
    const k = (t * 0.5 + i / 6) % 1;
    ctx.save();
    ctx.translate(80 + i * 90 + Math.sin(k * 9 + i) * 20, 170 + k * 220);
    ctx.rotate(Math.sin(k * 11 + i) * 0.8);
    ctx.fillStyle = '#7bd36b';
    ctx.fillRect(-14, -8, 28, 16);
    ink(ctx, 2.5);
    ctx.restore();
  }
}

function afterlife(ctx: Ctx, t: number) {
  ctx.fillStyle = '#ffd9ef';
  ctx.fillRect(0, 0, SW, SH);
  ctx.fillStyle = '#ffeaa8';
  ctx.beginPath();
  ctx.arc(310, 420, 340, Math.PI, TAU);
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    ctx.save();
    ctx.translate(((i * 120 + t * 14) % 760) - 60, 70 + (i % 3) * 36);
    for (const [cx, cy, r] of [[0, 0, 26], [28, -8, 32], [58, 2, 24]]) {
      circle(ctx, cx, cy, r, '#fff', false);
    }
    ctx.restore();
  }
  // cloud sofa
  for (const [cx, cy, r] of [[190, 300, 52], [250, 286, 62], [330, 300, 52], [140, 310, 38]]) circle(ctx, cx, cy, r, '#fff', true, 4);
  // friend with halo + wings watching a TV of donkeys
  const bob = Math.sin(t * 2) * 6;
  ctx.save();
  ctx.translate(250, 258 + bob);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.rotate(s * (0.5 + Math.sin(t * 6) * 0.15));
    ctx.beginPath();
    ctx.ellipse(s * 66, -48, 22, 56, 0, 0, TAU);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ink(ctx, 4);
    ctx.restore();
  }
  ctx.restore();
  person(ctx, 250, 340 + bob, SPEC_FRIEND, 'excited', '#fffaf0', t, { armL: [-10, 70 + Math.sin(t * 8) * 6], armR: [10, 70], turn: 0.4 });
  ctx.beginPath();
  ctx.ellipse(250, 98 + bob, 40, 10, 0, 0, TAU);
  ctx.strokeStyle = '#ffe11c';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // TV
  ctx.fillStyle = '#2a2a3a';
  ctx.beginPath();
  ctx.roundRect(400, 120, 190, 130, 12);
  ctx.fill();
  ink(ctx, 4);
  ctx.save();
  ctx.beginPath();
  ctx.rect(410, 130, 170, 108);
  ctx.clip();
  ctx.fillStyle = '#37ad50';
  ctx.fillRect(410, 130, 170, 108);
  donkey(ctx, 450 + ((t * 40) % 120), 226, 0.5, { ph: t * 12, dir: 1, col: '#a9a5b8', jersey: '#d93a3a', num: '1', t });
  ctx.restore();
  txt(ctx, 'ফাইনাল লাইভ!', 495, 100, 24, '#fff');
  txt(ctx, '🍿', 330, 270, 34, '#000', 'transparent', 'center', 0);
}

function title(ctx: Ctx, t: number) {
  ctx.fillStyle = '#3a1f6e';
  ctx.fillRect(0, 0, SW, SH);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? '#4a2a86' : '#3a1f6e';
    ctx.beginPath();
    ctx.moveTo(310, 195);
    ctx.arc(310, 195, 500, i * 0.628 + t * 0.15, (i + 1) * 0.628 + t * 0.15);
    ctx.fill();
  }
  const bounce = Math.abs(Math.sin(t * 2.4)) * 8;
  txt(ctx, 'গাধাদের', 310, 120 - bounce, 70, '#ffe11c', INK, 'center', 12);
  txt(ctx, 'ফাইনাল ম্যাচ!', 310, 205 + bounce * 0.5, 66, '#ffffff', INK, 'center', 12);
  donkey(ctx, 150, 350, 0.9, { ph: t * 8, dir: 1, col: '#b5a8c8', jersey: '#d93a3a', num: '1', t, mouth: 0.5 });
  circle(ctx, 450 + Math.sin(t * 3) * 6, 325 - Math.abs(Math.sin(t * 3.4)) * 60, 22, '#fff', true, 4);
  txt(ctx, 'STAND-UP • DARK COMEDY', 310, 365, 20, '#ff9ad0', INK, 'center', 5);
}

function standby(ctx: Ctx, t: number) {
  const cols = ['#e8e8e8', '#e8e84a', '#4ae8e8', '#4ae84a', '#e84ae8', '#e84a4a', '#4a4ae8'];
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect((i * SW) / 7, 0, SW / 7 + 1, SH * 0.75);
  });
  ctx.fillStyle = '#111';
  ctx.fillRect(0, SH * 0.75, SW, SH * 0.25);
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * SW, Math.random() * SH, 60, 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, (t * 80) % SH, SW, 14);
}

export type ScreenScene = 'standby' | 'title' | 'football' | 'clinic' | 'rx' | 'bet' | 'final' | 'afterlife';

export function drawScreenScene(ctx: Ctx, scene: ScreenScene, t: number) {
  switch (scene) {
    case 'title': return title(ctx, t);
    case 'football': return football(ctx, t);
    case 'clinic': return clinic(ctx, t, 'panic');
    case 'rx': return clinic(ctx, t, 'rx');
    case 'bet': return bet(ctx, t);
    case 'final': return finalMatch(ctx, t);
    case 'afterlife': return afterlife(ctx, t);
    default: return standby(ctx, t);
  }
}
void clamp;
