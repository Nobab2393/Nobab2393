// Frame compositor: camera, parallax world, actors (two-pass IK), props, FX, grading, subtitles.
import { Ctx, V2, TAU, clamp, lerp, sstep, rnd, flat, circleShape, ellipseShape, polyShape, burst, impactStar, star, INK, easeOut, cel, mix } from './util';
import { evalActor, Frame, Env, posAt, phaseAt } from './actor';
import { Joints, solveArms, drawCharacter, drawShadow, toWorld, stand, solveBody, hand } from './character';
import { doorBeads, drawStreetBack, drawStreetFront, drawRoom, drawRoomLamp, lightPool, drawStool, withLayer, windAt, LIGHT, Cam } from './world';
import { ACTORS, ACTOR_MAP, camAt, shakeAt, SUBS, HITS, EVENTS, CUT_ROOM, STREET_GROUND, ROOM_GROUND, DURATION, doorOpenAt, roomHits, bedDipAt, censor } from './story';
import { WOMAN } from './designs';
import { K, faceAt, FaceKey, NEUTRAL, blinkAmount } from './face';

export interface RenderOpts { censor: boolean; subs: boolean }
const ORDER = ['goonA', 'goonB', 'goonC', 'shop', 'cust'];
const visible = (id: string, vis: [number, number][] | undefined, t: number, room: boolean) => {
  if (!vis) return !room;
  return vis.some(([a, b]) => t >= a && t <= b);
};

const FONT = '900 58px "Noto Sans Bengali", "Hind Siliguri", "Noto Sans", sans-serif';

// ---- helpers: props
function momo(c: Ctx, x: number, y: number, s: number, bites = 0) {
  c.save(); c.translate(x, y); c.scale(s, s);
  flat(c, ellipseShape(0, 0, 24 - bites * 3, 17 - bites * 2), '#fff6e4', 3.5);
  c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(i * 7, -15); c.quadraticCurveTo(i * 5, -4, 0, -2); } c.lineWidth = 2.2; c.strokeStyle = '#c9a77a'; c.stroke();
  flat(c, circleShape(0, -16, 4), '#fff6e4', 2.5);
  c.restore();
}
function platePlate(c: Ctx, x: number, y: number, n: number) {
  flat(c, ellipseShape(x, y, 56, 11), '#ffffff', 4); flat(c, ellipseShape(x, y - 2, 40, 6), '#e8edf7', 0);
  for (let i = 0; i < n; i++) momo(c, x - 26 + i * 26, y - 14, 0.85);
}
function hairStrand(c: Ctx, hx: number, hy: number, t: number, len = 14) {
  c.beginPath();
  for (let i = 0; i <= len; i++) { const px = hx + Math.sin(i * 0.55 + t * 4) * (2 + i * 0.7) + windAt(t) * i * 1.1, py = hy + i * 9; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
  c.lineWidth = 7; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.stroke(); c.lineWidth = 3.6; c.strokeStyle = '#17121a'; c.stroke();
}
function mosaic(c: Ctx, x: number, y: number, w: number, h: number, t: number, alpha: number) {
  const s = 22; c.save(); c.globalAlpha = alpha;
  const frameK = Math.floor(t * 9);
  for (let i = 0; i < w / s; i++) for (let j = 0; j < h / s; j++) {
    const r = rnd(i * 7.3 + j * 13.1 + frameK * 0.37);
    c.fillStyle = r < 0.3 ? '#ffd1c2' : r < 0.55 ? '#f3a6a0' : r < 0.8 ? '#ffe5d6' : '#e98fa6';
    c.fillRect(x + i * s, y + j * s, s, s);
  }
  c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(x, y, w, h);
  c.restore();
}
function heart(c: Ctx, x: number, y: number, s: number, col = '#ff4d79') {
  c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-22, -4, -12, -22, 0, -9); c.bezierCurveTo(12, -22, 22, -4, 0, 12); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore();
}

const WOMAN_FACE: FaceKey[] = [K(0, ['smug', 0.5, 'smile', 0.5], 1, 0.3), K(36.2, ['smug', 0.5, 'embarrassed', 0.3], 1, 0.4), K(41.6, 'shock', 1, 0.14), K(42.3, 'embarrassed', 0.9, 0.4), K(44, 'bored', 0.8, 0.5), K(49.5, 'confused', 0.7, 0.4), K(55.3, 'laugh', 0.9, 0.3), K(56.7, 'smile', 0.8, 0.5)];

// ---- dog script
function dogState(t: number): [number, number, number, 'trot' | 'bark' | 'sit', number] {
  const y = STREET_GROUND + 26;
  if (t < 2.4) { const x = lerp(950, 1290, t / 2.4); return [x, y, 1, 'trot', (x - 950) / 120]; }
  if (t < 9.3) return [1290, y, 1, 'sit', 0];
  if (t < 18.5) return [1290, y, 1, 'bark', 0];
  if (t < 30.5) return [1290, y, 1, 'sit', 0];
  if (t < 33.6) { const x = 1290 - 960 * (t - 30.5); return [x, y, -1, 'trot', (1290 - x) / 105]; }
  return [-1800, y, -1, 'sit', 0];
}

export function renderFrame(c: Ctx, t: number, o: RenderOpts) {
  const room = t >= CUT_ROOM;
  const gy = room ? ROOM_GROUND : STREET_GROUND;
  const env: Env = { wind: windAt, groundY: gy };
  const cam0 = camAt(t);
  const sk = shakeAt(t);
  const cam: Cam = { x: cam0.x + sk[0] / cam0.z, y: cam0.y + sk[1] / cam0.z, z: cam0.z };

  // ---- actors: pass 1 body, pass 2 arms (links to other actors' joints)
  const frames: Record<string, Frame> = {};
  for (const a of ACTORS) if (visible(a.id, a.vis, t, room)) frames[a.id] = evalActor(a, t, env, ACTOR_MAP);
  const all: Record<string, Joints> = {};
  for (const id in frames) all[id] = frames[id].J;
  for (const id in frames) solveArms(frames[id].J, all);

  // ---- backdrop
  if (!room) {
    drawStreetBack(c, t, cam, { cartHits: EVENTS.cartHits, plateT: EVENTS.plateT, birdsT: EVENTS.birdsT, stoolFallT: 0 }, { dog: dogState(t) });
  } else {
    c.fillStyle = '#4a1a38'; c.fillRect(0, 0, 1080, 1920);
    drawRoom(c, t, cam, doorOpenAt(t), bedDipAt(t), roomHits);
  }
  // ---- world-layer props under actors
  withLayer(c, cam, 1, () => {
    if (!room) {
      // stool under the customer (stays where the story left it; it tips when he springs up)
      const tip = t > 8.3 ? Math.min(1, (t - 8.3) / 0.35) * 1.35 : 0;
      if (t < 8.3 || t > 8.3) { const sx = 1480 + (t > 8.3 ? 22 * easeOut(Math.min(1, (t - 8.3) / 0.35)) : 0); drawStool(c, sx, STREET_GROUND + (tip > 0 ? 0 : 0), tip); }
      if (t >= 4.95) { const n = 3 - (t > 5.2 ? 1 : 0) - (t > 6.4 ? 1 : 0); platePlate(c, 1630, 1150, Math.max(0, n)); }
    } else {
      // woman lies on the bed (head on the pillow); blanket covers her
      const dip = bedDipAt(t) * 12;
      const wd = WOMAN; const wp = stand(); wp.rot = -1.52; wp.hip = 0.92; wp.footF = [20, 0, 0.3]; wp.footB = [-16, 0, 0.3]; wp.head = 0.1; wp.breath = Math.sin(t * 2.4);
      wp.handF = hand(10, 150, 'sh'); wp.handB = hand(-4, 150, 'sh');
      const wf = faceAt(WOMAN_FACE, t); wf.gx += 0.2; wf.turn = 0.3;
      (wf as typeof wf & { _blink?: number })._blink = blinkAmount(71, t, [41.8]);
      const WJ = solveBody(wd, wp, 580, 1040 + dip - 36, 1); solveArms(WJ);
      withLayerNoop(c, () => drawCharacter(c, WJ, wf, { light: [0, -1], lagHead: [0, 0], lagHead2: [0, 0], lagHem: [0, 0], wind: 0, t }));
      flat(c, polyShape([[250, 1018 + dip], [580, 1018 + dip + Math.sin(t * 2.4) * 2], [590, 1130], [240, 1140]], true), '#d9507f', 5);
      c.beginPath(); c.moveTo(300, 1030 + dip); c.quadraticCurveTo(360, 1110, 330, 1130); c.moveTo(420, 1024 + dip); c.quadraticCurveTo(470, 1100, 440, 1132); c.lineWidth = 4; c.strokeStyle = '#a93a62'; c.stroke();
    }
  });

  // ---- actors
  const ids = Object.keys(frames).sort((a, b) => {
    const la = (ACTOR_MAP[a].lane ?? 0) - (ACTOR_MAP[b].lane ?? 0);
    if (la) return la;
    return ORDER.indexOf(a) - ORDER.indexOf(b);
  });
  withLayer(c, cam, 1, () => {
    for (const id of ids) {
      const f = frames[id], J = f.J;
      let light: V2 = LIGHT; let sk2 = 0.72, sq = 0.1;
      if (room) { light = [clamp(-(J.ox - 500) / 1400, -0.5, 0.5), -0.9]; sk2 = clamp((J.ox - 500) / 800, -0.7, 0.7); sq = 0.06; }
      drawShadow(c, J, { sk: sk2, sq, alpha: 0.3, color: room ? '#1a0820' : '#2a1a4a' }, gy + (f.def.lane ?? 0));
      // running dust trail (sampled from where the runner was a moment ago)
      const ph = phaseAt(f.def, t);
      if (ph.v > 400) for (let i = 1; i < 8; i++) { const age = i * 0.055; const px = posAt(f.def, t - age); const k = age / 0.45; c.save(); c.globalAlpha = (1 - k) * 0.7; flat(c, circleShape(px - Math.sign(J.facing) * 20, gy + (f.def.lane ?? 0) - 8 - k * 26, 10 + k * 26), '#efe6d2', 0); c.restore(); }
      const propsFront = (cc: Ctx) => {
        if (id === 'cust') {
          if (t >= 4.95 && t < 6.85 && !(t > 5.0 && ((t - 4.95) % 1.2) / 1.2 < 0.22 && false)) { const bites = Math.floor((t - 4.95) / 1.2); momo(cc, J.handF[0] + 20, J.handF[1] - 8, 1.0 - bites * 0.12, bites); }
          if (t >= 6.8 && t < 8.7) hairStrand(cc, J.handF[0] + 16, J.handF[1] - 6, t);
        }
        if (id === 'shop' && t >= 4.4 && t < 4.97) platePlate(cc, J.handF[0] + 36, J.handF[1] + 2, 3);
      };
      drawCharacter(c, J, f.face, { light, lagHead: f.lagHead, lagHead2: f.lagHead2, lagHem: f.lagHem, wind: room ? 0.1 : windAt(t), t }, undefined, propsFront);
    }
    if (!room) doorBeads(c, t);
    // ---- FX anchored in the world
    if (!room && frames.shop) {
      const J = frames.shop.J; const hw = toWorld(J, J.C);
      for (const [ht, k] of HITS) {
        const aim: V2 = k === 'k' ? (() => { const g = toWorld(J, J.P); return [g[0] - 40, g[1] - 10] as V2; })() : [hw[0] - 52, hw[1] + 8];
        impactStar(c, aim[0] + 10, aim[1] - 34, ht, t, k === 'p' ? 62 : 92);
        if (k !== 'p') burst(c, toWorld(J, J.ankF)[0], gy, ht, t, { n: 12, speed: 240, life: 0.6, g: 700, col: '#efe6d2', r: 14, seed: ht, spread: Math.PI * 0.9 });
        if (t > ht && t < ht + 0.3) burst(c, aim[0], aim[1], ht, t, { n: 7, speed: 330, life: 0.3, g: 0, col: '#fff7a8', r: 9, seed: ht + 3, shape: 'line', spread: Math.PI * 2, dir: 0 });
      }
      if (t > 17.5 && t < 22.6) { const k = sstep(17.5, 18.2, t) * (1 - sstep(22.0, 22.6, t)); for (let i = 0; i < 4; i++) { const a = t * 5 + (i * TAU) / 4; c.save(); c.globalAlpha = k; star(c, hw[0] + Math.cos(a) * 66, hw[1] - 96 + Math.sin(a) * 18, 15, 6, 5, t * 3); c.fillStyle = '#ffe14d'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore(); } }
      burst(c, hw[0], hw[1] - 70, 8.4, t, { n: 6, speed: 150, life: 0.5, col: '#9be2ff', r: 8, seed: 4 });
    }
    // dust when the customer springs up, kicks the stool
    burst(c, 1480, gy, 8.3, t, { n: 10, speed: 220, life: 0.6, col: '#efe6d2', r: 13, seed: 9, spread: Math.PI * 0.9 });
    if (frames.cust && t >= 9.3 && t < 9.6) burst(c, 1700, 700, EVENTS.birdsT, t, { n: 0 });
    if (room && t >= 36.0 && t < 36.8) burst(c, 1000, 1330, 36.0, t, { n: 14, speed: 300, life: 0.8, col: '#f4e8c8', r: 15, seed: 2, spread: Math.PI * 1.3 });
  });

  // ---- censor mosaic gag (non-explicit): hides the heads while he leans over her
  if (room && t >= 36.1 && t < 42.3) {
    withLayer(c, cam, 1, () => {
      const a = sstep(36.1, 36.5, t) * (1 - sstep(41.6, 42.3, t));
      const jx = Math.sin(t * 3.4) * 4;
      mosaic(c, 20 + jx, 880 + bedDipAt(t) * 10, 270, 230, t, a);
      for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; c.save(); c.globalAlpha = Math.sin(k * Math.PI) * a; heart(c, 150 + Math.sin(k * 7 + i) * 60 + i * 16, 860 - k * 160, 0.9 + i * 0.1); c.restore(); }
    });
  }

  // ---- lamp / fan (room) + foreground (street)
  if (room) { drawRoomLamp(c, t, cam, roomHits); withLayer(c, cam, 1, () => lightPool(c, t, 500)); } else drawStreetFront(c, t, cam);

  // ---- chase speed lines (screen space)
  if (t > 30.5 && t < 33.8) {
    const k = sstep(30.5, 31.0, t) * (1 - sstep(33.2, 33.8, t));
    c.save(); c.globalAlpha = 0.35 * k; c.strokeStyle = '#fff'; c.lineCap = 'round';
    for (let i = 0; i < 22; i++) { const y = 480 + rnd(i) * 1000, len = 220 + rnd(i + 3) * 360, x = ((t * (2600 + rnd(i + 9) * 1800) + i * 311) % 1700) - 300; c.lineWidth = 3 + rnd(i + 7) * 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke(); }
    c.restore();
  }
  // ---- grade (one light, one palette per scene)
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = room ? '#ffcfe0' : '#fff1d6'; c.globalAlpha = room ? 0.42 : 0.34; c.fillRect(0, 0, 1080, 1920);
  c.restore();
  if (room) { // soft vignette = lamp falloff
    const g = c.createRadialGradient(540, 760, 260, 540, 900, 1250); g.addColorStop(0, 'rgba(40,0,30,0)'); g.addColorStop(1, 'rgba(40,0,30,0.45)'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1920);
  }
  if (t > 33.2 && t < 36.0) { // push-in through the doorway: darken toward the cut
    c.fillStyle = `rgba(20,0,20,${0.6 * sstep(35.5, 36.0, t)})`; c.fillRect(0, 0, 1080, 1920);
  }
  if (room && t >= 36.0 && t < 36.2) { c.fillStyle = `rgba(255,255,255,${0.7 * (1 - (t - 36) / 0.2)})`; c.fillRect(0, 0, 1080, 1920); }
  // ---- end card
  if (t > 56.4) {
    const k = sstep(56.4, 57.3, t);
    c.fillStyle = `rgba(22,10,30,${0.88 * k})`; c.fillRect(0, 0, 1080, 1920);
    c.save(); c.globalAlpha = k; c.fillStyle = '#ffd23f'; c.strokeStyle = INK; c.lineWidth = 14; c.lineJoin = 'round'; c.textAlign = 'center'; c.font = '900 150px "Noto Sans Bengali", sans-serif';
    c.strokeText('সমাপ্ত', 540, 900); c.fillText('সমাপ্ত', 540, 900);
    c.font = '800 46px "Noto Sans Bengali", sans-serif'; c.fillStyle = '#fff'; c.lineWidth = 9; c.strokeText('নীতির পাকা মানুষ 😄', 540, 1010); c.fillText('নীতির পাকা মানুষ 😄', 540, 1010); c.restore();
  }
  if (o.subs) drawSubs(c, t, o.censor);
}
function withLayerNoop(c: Ctx, fn: () => void) { fn(); }

// ---- subtitles: bold white, dark outline, bottom of screen, key words in yellow
function drawSubs(c: Ctx, t: number, cens: boolean) {
  const sub = SUBS.find((s) => t >= s.t0 && t <= s.t1);
  if (!sub) return;
  const a = Math.min(sstep(sub.t0, sub.t0 + 0.12, t), 1 - sstep(sub.t1 - 0.1, sub.t1, t));
  let text = cens ? censor(sub.text) : sub.text;
  // tokenise into words with a yellow flag
  const toks: { w: string; y: boolean; sp: boolean }[] = [];
  let yel = false, pend = false;
  for (const part of text.split(/(\*)/)) {
    if (part === '*') { yel = !yel; continue; }
    const re = /(\s*)(\S+)/g; let m: RegExpExecArray | null; let first = true;
    while ((m = re.exec(part))) { toks.push({ w: m[2], y: yel, sp: m[1].length > 0 || (first && pend) }); first = false; }
    pend = /\s$/.test(part);
  }
  c.save();
  c.font = FONT; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.globalAlpha = a;
  const maxW = 960, space = c.measureText(' ').width * 1.1;
  const lines: { w: string; y: boolean; x: number }[][] = [[]]; let cx = 0;
  for (const tk of toks) {
    const w = c.measureText(tk.w).width;
    const pre = lines[lines.length - 1].length && tk.sp ? space : 0;
    if (cx + pre + w > maxW && lines[lines.length - 1].length) { lines.push([]); cx = 0; lines[lines.length - 1].push({ ...tk, x: 0 }); cx = w; continue; }
    lines[lines.length - 1].push({ ...tk, x: cx + pre }); cx += pre + w;
  }
  const lh = 84, total = lines.length * lh;
  const y0 = 1745 - total / 2 + 60;
  lines.forEach((ln, i) => {
    const last = ln[ln.length - 1]; const width = last.x + c.measureText(last.w).width; const ox = 540 - width / 2;
    for (const tk of ln) {
      const x = ox + tk.x, y = y0 + i * lh + (1 - a) * 12;
      c.lineWidth = 16; c.strokeStyle = '#150b1c'; c.strokeText(tk.w, x, y);
      c.fillStyle = tk.y ? '#ffd83a' : '#ffffff'; c.fillText(tk.w, x, y);
    }
  });
  c.restore();
}
export { DURATION };
void mix; void cel; void ellipseShape;
