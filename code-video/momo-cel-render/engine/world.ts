// Living, functional backgrounds: every element moves on its own cycle, reacts to the story, or can be used.
import { pm, Ctx, V2, TAU, clamp, lerp, sstep, rnd, noise, mix, shade, lighten, cel, flat, INK, capsuleShape, circleShape, ellipseShape, polyShape, burst, ik2, easeOut, frac } from './util';
import { makeExtra } from './designs';
import { stand, hand, solveBody, solveArms, drawCharacter, drawShadow } from './character';
import { NEUTRAL } from './face';

export interface Cam { x: number; y: number; z: number }
export const LIGHT: V2 = [-0.62, -0.78]; // single sun: upper-left
export const GROUND = 1300;
export const windAt = (t: number) => 0.5 + 0.28 * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 1.9 + 1) + 0.1 * Math.sin(t * 4.3 + 2);

export function withLayer(c: Ctx, cam: Cam, f: number, fn: (vis: [number, number]) => void) {
  const zf = 1 + (cam.z - 1) * f;
  c.save();
  c.translate(540, 960);
  c.scale(zf, zf);
  c.translate(-cam.x * f, -(960 + (cam.y - 960) * f));
  const hw = 540 / zf + 200;
  fn([cam.x * f - hw, cam.x * f + hw]);
  c.restore();
}
const lw = 4.5;
const L = LIGHT;
const rect = (c: Ctx, x: number, y: number, w: number, h: number, col: string, line = lw, k = 0.3) => cel(c, polyShape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), col, L, Math.min(w, h, 60) * 0.18, line, k);
const rr = (c: Ctx, x: number, y: number, w: number, h: number, r: number, col: string, line = lw) => flat(c, (cc) => cc.roundRect(x, y, w, h, r), col, line);

// ---------------------------------------------------------------- sky
export function drawSky(c: Ctx, t: number, kind: 'day' | 'dusk' = 'day') {
  const bands = kind === 'day' ? ['#7cc4f0', '#8fd0f4', '#a8dcf6', '#c4e8f6', '#ffe9b8', '#ffd98e'] : ['#e86a8a', '#f2808a', '#f79a82', '#ffb37a', '#ffd08a'];
  const bh = 1250 / bands.length;
  bands.forEach((b, i) => { c.fillStyle = b; c.fillRect(0, i * bh - 1, 1080, bh + 2); });
  // sun (single light source, upper-left) with slowly turning cel rays
  const sx = 170, sy = 230;
  c.save(); c.translate(sx, sy); c.rotate(t * 0.05);
  c.fillStyle = 'rgba(255,244,190,0.55)';
  for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, -120); c.lineTo(34, -330); c.lineTo(-34, -330); c.closePath(); if (i % 2 === 0) c.fill(); }
  c.restore();
  flat(c, circleShape(sx, sy, 92), '#fff3b0', 0); flat(c, circleShape(sx, sy, 70), '#ffe36a', 0);
}
function cloud(c: Ctx, x: number, y: number, s: number) {
  const pts: [number, number, number][] = [[0, 0, 50], [60, -22, 62], [128, -4, 54], [180, 8, 40], [-48, 12, 38]];
  for (const [dx, dy, r] of pts) flat(c, circleShape(x + dx * s, y + dy * s, r * s), '#ffffff', 0);
  c.fillStyle = '#dbe9f7'; c.beginPath(); c.rect(x - 90 * s, y + 24 * s, 320 * s, 40 * s); c.fill();
  for (const [dx, dy, r] of pts) { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); c.fillStyle = '#ffffff'; c.fill(); }
  c.fillStyle = '#ffffff'; c.beginPath(); c.rect(x - 90 * s, y + 8 * s, 320 * s, 18 * s); c.fill();
}
export function drawClouds(c: Ctx, t: number, cam: Cam) {
  for (let i = 0; i < 6; i++) {
    const sp = 6 + rnd(i) * 8, sc = 0.7 + rnd(i + 5) * 0.9;
    const x = ((i * 520 + t * sp - cam.x * 0.03) % 2400 + 2400) % 2400 - 400;
    cloud(c, x, 150 + rnd(i + 9) * 380, sc);
  }
}
function bird(c: Ctx, x: number, y: number, fl: number, s: number, col = '#2a2535') {
  const w = Math.sin(fl) * 16 * s;
  c.beginPath(); c.moveTo(x - 24 * s, y - w * 0.4); c.quadraticCurveTo(x - 12 * s, y - w - 10 * s, x, y); c.quadraticCurveTo(x + 12 * s, y - w - 10 * s, x + 24 * s, y - w * 0.4);
  c.lineWidth = 4 * s; c.strokeStyle = col; c.lineCap = 'round'; c.stroke();
}
export function drawBirds(c: Ctx, t: number, cam: Cam) {
  for (let i = 0; i < 4; i++) {
    const per = 22 + i * 7, ph = (t + i * 5.3) % per, x = -300 + (ph / per) * 1700, y = 260 + i * 70 + Math.sin(t * 0.8 + i) * 20;
    for (let j = 0; j < 3; j++) bird(c, x - j * 46 - cam.x * 0.02, y + j * 16 + (j % 2) * 10, t * (9 + j) + i * 2, 0.8);
  }
}

// ---------------------------------------------------------------- far + mid buildings
function farSkyline(c: Ctx, t: number, vis: [number, number]) {
  const P = 260;
  const i0 = Math.floor(vis[0] / P) - 1, i1 = Math.ceil(vis[1] / P) + 1;
  for (let i = i0; i <= i1; i++) {
    const h = 260 + rnd(i * 3.1) * 420, w = 170 + rnd(i * 1.7) * 90, x = i * P + rnd(i) * 30;
    const col = ['#a9c3e6', '#b6c9e8', '#9db8de'][Math.abs(i) % 3];
    flat(c, polyShape([[x, 1130], [x, 1130 - h], [x + w, 1130 - h], [x + w, 1130]]), col, 0);
    c.fillStyle = shade(col, 0.12); c.fillRect(x + w * 0.62, 1130 - h, w * 0.38, h);
    c.fillStyle = '#d6e6f8';
    for (let r = 0; r < h / 60 - 1; r++) for (let q = 0; q < 3; q++) if (rnd(i * 9 + r * 3 + q) > 0.35) c.fillRect(x + 18 + q * 48, 1130 - h + 22 + r * 60, 26, 30);
    if (i % 4 === 0) { // chimney smoke rises, bends with the wind
      for (let k = 0; k < 5; k++) { const ph = pm(t * 0.25 + k / 5 + i * 0.3, 1); flat(c, circleShape(x + w * 0.5 + ph * 80 * windAt(t), 1130 - h - 20 - ph * 190, 12 + ph * 26), '#e9f0fa', 0); }
    }
  }
}
const SHOPCOL = ['#f6a04d', '#e86a6a', '#5cb8a6', '#f2cf55', '#8f7fe0', '#e888b0', '#7fb2e8'];
function fanSpin(c: Ctx, x: number, y: number, r: number, t: number, seed: number) {
  const a = t * (7 + seed % 3) + seed;
  c.save(); c.translate(x, y); c.rotate(a);
  for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); flat(c, ellipseShape(r * 0.55, 0, r * 0.5, r * 0.13), '#5a4a46', 2.5); }
  flat(c, circleShape(0, 0, r * 0.14), '#2a2430', 0); c.restore();
}
function midBuildings(c: Ctx, t: number, vis: [number, number], wind: number) {
  const P = 470;
  const i0 = Math.floor(vis[0] / P) - 1, i1 = Math.ceil(vis[1] / P) + 1;
  for (let i = i0; i <= i1; i++) {
    const s = i * 7.7;
    const x = i * P, w = P - 22, floors = 3 + Math.floor(rnd(s) * 3), h = floors * 150 + 60;
    const col = SHOPCOL[Math.abs(i * 3) % SHOPCOL.length];
    const top = 1130 - h;
    rect(c, x, top, w, h, col, 5, 0.28);
    c.fillStyle = shade(col, 0.15); c.fillRect(x, top, w, 22); // parapet band
    // windows
    for (let f = 0; f < floors; f++) {
      for (let q = 0; q < 3; q++) {
        const wx = x + 36 + q * ((w - 72) / 3) , wy = top + 56 + f * 150, ww = 74, wh = 96;
        const k = i * 31 + f * 5 + q;
        flat(c, polyShape([[wx, wy], [wx + ww, wy], [wx + ww, wy + wh], [wx, wy + wh]]), '#2b3a55', 4);
        const kind = Math.floor(rnd(k) * 4);
        if (kind === 0) fanSpin(c, wx + ww / 2, wy + 44, 36, t, k);
        if (kind === 1) { c.fillStyle = '#ffd36a'; c.fillRect(wx + 4, wy + 4, ww - 8, wh - 8); flat(c, circleShape(wx + 38 + Math.sin(t * 0.6 + k) * 12, wy + 56, 14), '#e8b898', 2.5); }
        // shutters swing open / closed on their own cycle (hinged on the outer edge)
        const per = 13 + rnd(k + 3) * 12, ph = (t + rnd(k + 7) * per) % per;
        const open = sstep(0, 1.5, ph) * (1 - sstep(per * 0.55, per * 0.55 + 1.5, ph));
        const sw = ww / 2 * (1 - open * 0.9);
        if (kind !== 3 || open < 0.9) { flat(c, polyShape([[wx, wy], [wx + sw, wy], [wx + sw, wy + wh], [wx, wy + wh]]), mix(col, '#fff', 0.2), 3); flat(c, polyShape([[wx + ww, wy], [wx + ww - sw, wy], [wx + ww - sw, wy + wh], [wx + ww, wy + wh]]), mix(col, '#fff', 0.2), 3); }
        // curtain billows in wind
        if (kind === 2) { const b = 6 + wind * 14 + Math.sin(t * 2 + k) * 4; flat(c, polyShape([[wx + 6, wy + 4], [wx + ww - 6 + b, wy + 4], [wx + ww - 6 + b * 1.4, wy + wh * 0.6], [wx + 8, wy + wh * 0.55]], true), '#ff9bb5', 2.5); }
        flat(c, polyShape([[wx - 6, wy + wh], [wx + ww + 6, wy + wh], [wx + ww + 6, wy + wh + 9], [wx - 6, wy + wh + 9]]), shade(col, 0.25), 3);
        if (rnd(k + 11) > 0.8 && f > 0) { // AC unit: fan spins, drip falls with gravity
          const ax = wx + 10, ay = wy + wh + 14; flat(c, polyShape([[ax, ay], [ax + 54, ay], [ax + 54, ay + 30], [ax, ay + 30]]), '#eef2f7', 3); fanSpin(c, ax + 20, ay + 15, 22, t * 1.6, k);
          const dp = (t * 0.9 + rnd(k)) % 1; flat(c, ellipseShape(ax + 46, ay + 36 + dp * dp * 110, 3.5, 5), '#8fd8ff', 1.5);
        }
      }
    }
    // laundry line swaying in wind
    if (rnd(s + 2) > 0.45) {
      const ly = top + 40, lx0 = x + 10, lx1 = x + w - 10;
      c.beginPath(); c.moveTo(lx0, ly); c.quadraticCurveTo((lx0 + lx1) / 2, ly + 26, lx1, ly); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
      for (let q = 0; q < 4; q++) { const px = lx0 + 40 + q * 90, sway = 0.12 + wind * 0.28 + Math.sin(t * 2.2 + q + i) * 0.1; c.save(); c.translate(px, ly + 14); c.rotate(sway); flat(c, polyShape([[0, 0], [40, 0], [44, 58], [-4, 58]], true), ['#ff6b8a', '#fff', '#6bc2ff', '#ffd23f'][q], 3); c.restore(); }
    }
    // signboard swings like a pendulum
    if (rnd(s + 5) > 0.5) { const sa = Math.sin(t * 1.7 + i) * 0.1 + wind * 0.08; c.save(); c.translate(x + w - 6, top + h * 0.45); c.rotate(sa); c.fillStyle = INK; c.fillRect(-40, 0, 40, 4); flat(c, polyShape([[-80, 6], [-8, 6], [-8, 60], [-80, 60]]), '#ffffff', 3.5); c.fillStyle = '#e04a4a'; c.fillRect(-70, 18, 54, 8); c.fillRect(-70, 34, 36, 8); c.restore(); }
    // ground floor shutter that rolls up/down
    const sp = (t * 0.07 + rnd(s + 8)) % 1; const roll = sstep(0.1, 0.18, sp) * (1 - sstep(0.6, 0.68, sp));
    flat(c, polyShape([[x + 30, 1020], [x + w - 30, 1020], [x + w - 30, 1130], [x + 30, 1130]]), '#3a2f3d', 4);
    c.save(); c.beginPath(); c.rect(x + 30, 1020, w - 60, 110); c.clip(); c.fillStyle = '#b5bcc8'; c.fillRect(x + 30, 1020, w - 60, 110 * (1 - roll)); c.strokeStyle = '#8f98a8'; c.lineWidth = 3; for (let q = 0; q < 8; q++) { c.beginPath(); c.moveTo(x + 30, 1020 + q * 14); c.lineTo(x + w - 30, 1020 + q * 14); c.stroke(); } c.restore();
    if (roll > 0.4) fanSpin(c, x + w / 2, 1060, 30, t, i);
  }
}
function tree(c: Ctx, x: number, base: number, h: number, t: number, wind: number, seed: number) {
  cel(c, capsuleShape([x, base], [x + wind * 6, base - h * 0.55], 20, 12), '#8a5a3a', L, 12, 4.5, 0.3);
  const cl: [number, number, number][] = [[0, -h * 0.7, 90], [-70, -h * 0.5, 66], [72, -h * 0.52, 70], [10, -h * 0.95, 70]];
  cl.forEach(([dx, dy, r], i) => {
    const sw = (wind * (12 + i * 5) + Math.sin(t * 1.4 + seed + i) * 6) * (-dy / h);
    cel(c, circleShape(x + dx + sw, base + dy, r), i % 2 ? '#4fb35a' : '#3fa04e', L, r * 0.45, 4.5, 0.3);
  });
  for (let k = 0; k < 3; k++) { // leaves fall slower than stones, drifting downwind
    const per = 6 + k * 1.7 + rnd(seed + k) * 2, ph = pm(t + k * 2.3 + seed, per) / per;
    c.save(); c.translate(x - 40 + k * 40 + ph * per * 28 * (0.4 + wind) + Math.sin(ph * 12 + k) * 24, base - h * 0.5 + ph * (h * 0.55)); c.rotate(ph * 9 + k);
    flat(c, ellipseShape(0, 0, 9, 4.5), '#6cc36a', 2); c.restore();
  }
}
function midTrees(c: Ctx, t: number, vis: [number, number], wind: number) {
  const P = 760;
  const i0 = Math.floor(vis[0] / P) - 1, i1 = Math.ceil(vis[1] / P) + 1;
  for (let i = i0; i <= i1; i++) tree(c, i * P + 360 + rnd(i) * 120, 1135, 260 + rnd(i + 3) * 120, t, wind, i);
}

// ---------------------------------------------------------------- road + vehicles
function wheel(c: Ctx, x: number, y: number, r: number, ang: number) {
  flat(c, circleShape(x, y, r), '#2a2630', 5);
  flat(c, circleShape(x, y, r * 0.62), '#c9ccd6', 3.5);
  c.save(); c.translate(x, y); c.rotate(ang); c.strokeStyle = '#6f7482'; c.lineWidth = 3;
  for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.6, 0); c.stroke(); }
  c.restore(); flat(c, circleShape(x, y, r * 0.12), '#2a2630', 0);
}
const RIDER = makeExtra(777);
function rickshaw(c: Ctx, x: number, y: number, dir: number, dist: number, t: number, col: string) {
  c.save(); c.translate(x, y); c.scale(dir * 0.82, 0.82);
  const ang = dist / 0.82 / 52;
  // contact shadow on the road
  c.fillStyle = 'rgba(30,20,50,0.3)'; c.beginPath(); c.ellipse(60, 4, 190, 12, 0, 0, TAU); c.fill();
  const bob = Math.sin(dist * 0.05) * 1.5;
  // rider (pedals driven by wheel distance)
  const pa = dist * 0.045;
  const p = stand(); p.hip = 0.99; p.lean = 0.3; p.head = -0.2;
  p.footF = [90 + 30 * Math.cos(pa), 100 + 30 * Math.sin(pa), 0.2]; p.footB = [90 + 30 * Math.cos(pa + Math.PI), 100 + 30 * Math.sin(pa + Math.PI), 0.2];
  p.handF = hand(130, 70, 'sh', 1); p.handB = hand(125, 78, 'sh', 1); p.rx = 52; p.breath = Math.sin(t * 4);
  const J = solveBody(RIDER, p, 0, -2 + bob, 1); solveArms(J);
  // frame + front wheel
  wheel(c, 230, -62, 62, ang);
  c.beginPath(); c.moveTo(30, -90); c.lineTo(110, -140); c.lineTo(230, -62); c.moveTo(110, -140); c.lineTo(90, -80); c.lineTo(30, -90); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = col; c.stroke();
  drawCharacter(c, J, { ...NEUTRAL, smile: 0.1, eyeOpen: 0.8 }, { light: L, lagHead: [0, 0], lagHead2: [0, 0], lagHem: [-10, 0], wind: 0.5, t });
  // passenger cab behind (rear wheels)
  cel(c, polyShape([[-250, -110], [-40, -110], [-30, -60], [-250, -60]]), col, L, 18, 5, 0.3);
  flat(c, polyShape([[-250, -110], [-230, -250], [-60, -250], [-30, -110]], true), mix(col, '#fff', 0.1), 5);
  for (let i = 0; i < 9; i++) flat(c, polyShape([[-250 + i * 24, -250], [-226 + i * 24, -250], [-238 + i * 24, -236 + Math.sin(t * 5 + i) * 2]]), i % 2 ? '#ffd23f' : '#e04a4a', 2);
  c.beginPath(); c.moveTo(-250, -60); c.lineTo(-30, -60); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  wheel(c, -170, -62, 62, ang); wheel(c, -80, -62, 62, ang);
  c.restore();
}
function bus(c: Ctx, x: number, y: number, dir: number, dist: number, brake: number) {
  c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(brake * 0.015);
  c.fillStyle = 'rgba(30,20,50,0.3)'; c.beginPath(); c.ellipse(0, 4, 330, 14, 0, 0, TAU); c.fill();
  cel(c, polyShape([[-320, -70], [-320, -300], [300, -300], [330, -190], [330, -70]], true), '#e8493c', L, 60, 5.5, 0.28);
  c.fillStyle = '#ffd23f'; c.fillRect(-318, -150, 646, 26);
  for (let i = 0; i < 6; i++) flat(c, polyShape([[-290 + i * 96, -278], [-206 + i * 96, -278], [-206 + i * 96, -190], [-290 + i * 96, -190]]), '#a9d9f0', 4);
  flat(c, polyShape([[250, -278], [310, -214], [310, -190], [250, -190]]), '#a9d9f0', 4);
  const ex = -320 - 14; for (let k = 0; k < 4; k++) { const ph = (dist * 0.004 + k / 4) % 1; flat(c, circleShape(ex - ph * 90, -90 - ph * 60, 10 + ph * 22), '#c9c6cf', 0); }
  wheel(c, -200, -62, 66, dist / 66); wheel(c, 190, -62, 66, dist / 66);
  c.restore();
}
export function drawRoad(c: Ctx, t: number, vis: [number, number]) {
  c.fillStyle = '#7c8196'; c.fillRect(vis[0], 1135, vis[1] - vis[0], 140);
  c.fillStyle = '#8c92a8'; c.fillRect(vis[0], 1135, vis[1] - vis[0], 12);
  c.fillStyle = '#f4efe0';
  for (let x = Math.floor(vis[0] / 160) * 160; x < vis[1]; x += 160) c.fillRect(x, 1204, 90, 8);
  // ambient traffic loops with different periods so nothing syncs
  const loop = (v: number, off: number, span: number) => { const P = span / Math.abs(v); const ph = ((t + off) % P + P) % P; return v > 0 ? -2600 + ph * v : -2600 + span + ph * v; };
  const rx1 = loop(150, 5, 8200), rx2 = loop(-210, 11, 8200);
  rickshaw(c, rx1, 1262, 1, rx1, t, '#2fa86b');
  rickshaw(c, rx2, 1250, -1, -rx2, t, '#e8782f');
  const bx = loop(-330, 19, 9600); const brake = sstep(0.7, 1, Math.sin(t * 0.5));
  bus(c, bx, 1248, -1, -bx, brake);
}

// ---------------------------------------------------------------- pavement furniture, stalls
function steam(c: Ctx, x: number, y: number, t: number, wind: number, n = 6, big = 1) {
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.5 + i / n) % 1;
    c.save(); c.globalAlpha = (1 - ph) * 0.85;
    flat(c, circleShape(x + Math.sin(ph * 7 + i * 2) * 10 + ph * ph * 140 * wind, y - ph * 230 * big, (14 + ph * 30) * big), '#ffffff', 0); c.restore();
  }
}
const bounce = (y0: number, g: number, vy0: number, ground: number, e: number, dt: number) => {
  let y = y0, vy = vy0, tt = dt;
  for (let i = 0; i < 6; i++) {
    const a = 0.5 * g, b = vy, cc = y - ground;
    const disc = b * b - 4 * a * cc; const tl = disc > 0 ? (-b + Math.sqrt(disc)) / (2 * a) : 0;
    if (tt <= tl || tl <= 0) return y + vy * tt + 0.5 * g * tt * tt;
    vy = (vy + g * tl) * -e; y = ground; tt -= tl; if (Math.abs(vy) < 40) return ground;
  }
  return ground;
};
export interface StreetEv { cartHits: number[]; plateT: number; birdsT: number; stoolFallT: number }
const wobble = (hits: number[], t: number) => { let a = 0; for (const h of hits) { const dt = t - h; if (dt > 0 && dt < 2) a += Math.exp(-dt * 3.2) * Math.sin(dt * 30) * 0.035; } return a; };

function momoStall(c: Ctx, x: number, t: number, wind: number, ev: StreetEv) {
  const wob = wobble(ev.cartHits, t);
  c.save(); c.translate(x + 150, GROUND + 10); c.rotate(wob);
  c.fillStyle = 'rgba(30,20,50,0.32)'; c.beginPath(); c.ellipse(60, 4, 250, 14, 0, 0, TAU); c.fill();
  // cart body
  cel(c, polyShape([[-120, -250], [340, -250], [340, -70], [-120, -70]]), '#d4452f', L, 40, 5.5, 0.28);
  flat(c, polyShape([[-132, -262], [352, -262], [352, -232], [-132, -232]]), '#8a4a2a', 5);
  for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(-100 + i * 100, -222, 60, 140); }
  wheel(c, -40, -52, 52, 0); wheel(c, 280, -52, 52, 0);
  // gas cylinder + flame dancing under the steamer
  cel(c, polyShape([[250, -150], [320, -150], [320, -80], [250, -80]], true), '#4a7fd6', L, 20, 4.5, 0.3);
  // steamers (lids rattle, steam rises downwind)
  for (let i = 0; i < 3; i++) {
    const sx = 20 + i * 5, sy = -262 - i * 70;
    const rat = Math.abs(Math.sin(t * 17 + i * 2)) * 3 * (i === 2 ? 1 : 0.3);
    cel(c, polyShape([[sx, sy], [sx + 190, sy], [sx + 190, sy - 66], [sx, sy - 66]]), '#e0b878', L, 26, 5, 0.3);
    c.strokeStyle = '#a07a44'; c.lineWidth = 3.5; for (let q = 1; q < 6; q++) { c.beginPath(); c.moveTo(sx + q * 32, sy); c.lineTo(sx + q * 32, sy - 66); c.stroke(); }
    if (i === 2) { cel(c, polyShape([[sx - 10, sy - 66 - rat], [sx + 200, sy - 66 - rat], [sx + 150, sy - 108 - rat], [sx + 40, sy - 108 - rat]], true), '#d3a45e', L, 22, 5, 0.3); flat(c, circleShape(sx + 95, sy - 114 - rat, 9), '#6a3f20', 4); }
  }
  steam(c, 115, -480, t, wind, 7, 1.15);
  const burstK = ev.cartHits.reduce((m, h) => (t > h && t < h + 0.7 ? Math.max(m, 1 - (t - h) / 0.7) : m), 0);
  if (burstK > 0) steam(c, 115, -480, t * 3, wind, 5, 1.6);
  // flame
  c.save(); c.translate(160, -72); for (let i = 0; i < 3; i++) { const h = 30 + Math.sin(t * 20 + i * 2) * 8; flat(c, polyShape([[-16 + i * 16, 0], [-8 + i * 16, -h], [i * 16, -h * 0.4 - 4], [8 + i * 16, 0]], true), i === 1 ? '#ffd23f' : '#ff8c2f', 2.5); } c.restore();
  // table fan oscillates and blows the tarp
  const fa = Math.sin(t * 1.2) * 0.45;
  c.save(); c.translate(300, -258); flat(c, polyShape([[-16, 0], [16, 0], [10, -14], [-10, -14]]), '#444', 3); c.rotate(fa - 0.1); c.beginPath(); c.moveTo(0, -14); c.lineTo(0, -48); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  c.translate(0, -56); c.save(); c.scale(0.5, 1); c.rotate(t * 30); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); flat(c, ellipseShape(0, 18, 7, 20), '#9ad0ff', 2); } c.restore(); flat(c, circleShape(0, 0, 8), '#333', 2); c.restore();
  // plates stack + chilli bottle
  for (let i = 0; i < 4; i++) flat(c, ellipseShape(-50, -256 - i * 7, 40, 8), i % 2 ? '#fff' : '#eee', 3);
  flat(c, polyShape([[-90, -262], [-76, -262], [-73, -300], [-93, -300]]), '#e8262d', 3.5);
  // tarp canopy with scalloped edge flapping downwind
  const tp = [['#ffd23f', '#e8493c']];
  void tp;
  const top = -560, fl = wind * 22;
  c.save(); c.beginPath(); c.moveTo(-170, top + 40); c.lineTo(-60, top - 60); c.lineTo(250, top - 60); c.lineTo(400, top + 40 + fl * 0.3); c.closePath();
  c.fillStyle = '#ffd23f'; c.fill(); c.clip();
  c.fillStyle = '#e8493c'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-170 + i * 66, top - 70); c.lineTo(-136 + i * 66, top - 70); c.lineTo(-96 + i * 66, top + 50); c.lineTo(-130 + i * 66, top + 50); c.closePath(); if (i % 2 === 0) c.fill(); }
  c.restore();
  c.beginPath(); c.moveTo(-170, top + 40); c.lineTo(-60, top - 60); c.lineTo(250, top - 60); c.lineTo(400, top + 40 + fl * 0.3); c.lineWidth = 5.5; c.strokeStyle = INK; c.stroke();
  for (let i = 0; i < 8; i++) { const x0 = -170 + i * 71, fx = Math.sin(t * 4 + i) * 6 + fl * (0.5 + i * 0.05); flat(c, polyShape([[x0, top + 40], [x0 + 71, top + 40], [x0 + 35 + fx, top + 74 + Math.abs(fx) * 0.4]]), i % 2 ? '#e8493c' : '#ffd23f', 3.5); }
  c.beginPath(); c.moveTo(-150, top + 60); c.lineTo(-150, -262); c.moveTo(380, top + 60); c.lineTo(380, -262); c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#a6a8b6'; c.stroke();
  // hanging bulb swings after every bump
  const sw = Math.sin(t * 2.4) * 0.05 + wobble(ev.cartHits, t) * 6 + wind * 0.05;
  c.save(); c.translate(120, top + 78); c.rotate(sw); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 80); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  flat(c, circleShape(0, 92, 17), '#fff3a8', 3.5); c.restore();
  // swinging sign
  const sa = Math.sin(t * 1.9) * 0.07 + wind * 0.05 + wobble(ev.cartHits, t) * 4;
  c.save(); c.translate(-60, top + 74); c.rotate(sa);
  flat(c, polyShape([[-86, 0], [86, 0], [86, 66], [-86, 66]], false), '#fff7dd', 4.5);
  c.fillStyle = '#c1281f'; c.font = '900 40px "Noto Sans Bengali", sans-serif'; c.textAlign = 'center'; c.fillText('গরম মোমো', 0, 48); c.restore();
  // plate sliding off the cart & bouncing (gravity, restitution, rolling to rest)
  if (ev.plateT > 0 && t > ev.plateT) {
    const dt = t - ev.plateT; const px = -40 - dt * 210, py = bounce(-262, 2400, -260, -10, 0.38, dt) ;
    c.save(); c.translate(px, py); c.rotate(-dt * 7 * Math.exp(-dt * 0.9)); flat(c, ellipseShape(0, 0, 40, 9), '#fff', 3.5); flat(c, circleShape(-8, -8, 13), '#f6e6c6', 3); flat(c, circleShape(14, -8, 12), '#f6e6c6', 3); c.restore();
  } else if (!ev.plateT || t < ev.plateT) { flat(c, ellipseShape(-40, -256, 42, 9), '#fff', 3.5); flat(c, circleShape(-48, -268, 13), '#f6e6c6', 3); }
  c.restore();
}
function teaStall(c: Ctx, x: number, t: number, wind: number) {
  c.save(); c.translate(x, GROUND + 10);
  c.fillStyle = 'rgba(30,20,50,0.3)'; c.beginPath(); c.ellipse(50, 2, 240, 12, 0, 0, TAU); c.fill();
  cel(c, polyShape([[-60, -200], [260, -200], [260, -20], [-60, -20]]), '#4aa38c', L, 30, 5.5, 0.3);
  flat(c, polyShape([[-80, -214], [280, -214], [280, -190], [-80, -190]]), '#8a4a2a', 5);
  cel(c, polyShape([[60, -250], [150, -250], [150, -214], [60, -214]], true), '#c9ccd6', L, 14, 4.5, 0.3); steam(c, 105, -256, t, wind, 4, 0.6);
  for (let i = 0; i < 4; i++) flat(c, polyShape([[-30 + i * 22, -240], [-12 + i * 22, -240], [-14 + i * 22, -214], [-28 + i * 22, -214]]), '#e8f4ff', 2.5);
  c.fillStyle = '#ffd23f'; c.fillRect(-60, -330, 320, 30); flat(c, polyShape([[-60, -330], [260, -330], [260, -296], [-60, -296]]), '#ffd23f', 4); c.fillStyle = '#c1281f'; c.font = '900 30px "Noto Sans Bengali", sans-serif'; c.textAlign = 'center'; c.fillText('চা • সিঙ্গারা', 100, -304);
  // bench
  cel(c, polyShape([[-250, -86], [-50, -86], [-50, -68], [-250, -68]]), '#9a6a40', L, 12, 4.5, 0.3);
  for (const bx of [-235, -65]) { c.fillStyle = INK; c.fillRect(bx - 4, -70, 12, 70); c.fillStyle = '#8a5a30'; c.fillRect(bx - 2, -70, 8, 70); }
  c.restore();
}
function lamp(c: Ctx, x: number, t: number, wind: number) {
  cel(c, capsuleShape([x, GROUND + 8], [x, 560], 12, 8), '#4a4f62', L, 10, 4.5, 0.3);
  const sw = Math.sin(t * 1.3 + x) * 0.02 + wind * 0.02;
  c.save(); c.translate(x, 560); c.rotate(sw); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(40, -30, 100, -4); c.lineWidth = 10; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#4a4f62'; c.stroke(); flat(c, polyShape([[80, 0], [132, 0], [120, 18], [92, 18]], true), '#c9ccd6', 3.5); c.restore();
}
function redDoor(c: Ctx, x: number, t: number, wind: number, door: { open: number }) {
  // lane building with a lantern-lit doorway + bead curtain
  cel(c, polyShape([[x - 330, 700], [x + 330, 700], [x + 330, GROUND + 8], [x - 330, GROUND + 8]]), '#8e3b73', L, 50, 5.5, 0.28);
  flat(c, polyShape([[x - 350, 680], [x + 350, 680], [x + 350, 720], [x - 350, 720]]), '#5c1f4a', 5);
  flat(c, polyShape([[x - 110, 900], [x + 110, 900], [x + 110, GROUND + 8], [x - 110, GROUND + 8]]), '#2a0f26', 5);
  c.fillStyle = 'rgba(255,140,170,0.5)'; c.fillRect(x - 100, 910, 200, GROUND - 900);
  for (let s = 0; s < 3; s++) flat(c, polyShape([[x - 130 - s * 14, GROUND - s * 10], [x + 130 + s * 14, GROUND - s * 10], [x + 130 + s * 14, GROUND + 8 - s * 10 + 10], [x - 130 - s * 14, GROUND + 8 - s * 10 + 10]]), '#a89fb8', 3);
  // pink lanterns sway, neon heart flickers
  for (let i = 0; i < 5; i++) { const lx = x - 260 + i * 130, sw = Math.sin(t * 1.8 + i * 1.3) * 0.12 + wind * 0.1; c.save(); c.translate(lx, 740); c.rotate(sw); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 40); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); flat(c, ellipseShape(0, 78, 30, 40), i % 2 ? '#ff4d79' : '#ff2f6d', 4); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-8, 68, 7, 16, 0, 0, TAU); c.fill(); c.restore(); }
  const fl = Math.sin(t * 23) > -0.8 ? 1 : 0.35;
  c.save(); c.globalAlpha = fl; c.translate(x, 800); const hs = 1 + Math.sin(t * 3) * 0.04; c.scale(hs, hs); c.beginPath(); c.moveTo(0, 30); c.bezierCurveTo(-60, -20, -30, -60, 0, -26); c.bezierCurveTo(30, -60, 60, -20, 0, 30); c.lineWidth = 14; c.strokeStyle = '#ff2f6d'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#ffd0e0'; c.stroke(); c.restore();
}

export function doorBeads(c: Ctx, t: number, x = -1900) {
  const wind = windAt(t); const door = { open: sstep(33.3, 34.4, t) * (1 - sstep(36, 37, t)) };
  for (let i = 0; i < 16; i++) { const bx = x - 94 + i * 12.5; const sw = Math.sin(t * 2.4 + i * 0.6) * 4 + wind * 8 + door.open * Math.sin(t * 13 + i) * 22 * Math.exp(-0.0); c.beginPath(); c.moveTo(bx, 906); c.quadraticCurveTo(bx + sw * 0.5, 1100, bx + sw, GROUND - 4); c.lineWidth = 3; c.strokeStyle = i % 2 ? '#ff5c8a' : '#ffd23f'; c.setLineDash([7, 5]); c.stroke(); c.setLineDash([]); }
}

// dog: trot cycle with IK legs, tail wag, ear flick
export function drawDog(c: Ctx, x: number, y: number, dir: number, t: number, phase: number, mood: 'trot' | 'bark' | 'sit') {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const ph = phase; const moving = mood === 'trot';
  c.fillStyle = 'rgba(30,20,50,0.3)'; c.beginPath(); c.ellipse(0, 2, 80, 9, 0, 0, TAU); c.fill();
  const body = '#c28a52';
  const sit = mood === 'sit';
  const bob = moving ? Math.abs(Math.sin(ph * Math.PI)) * 5 : 0;
  const hipY = sit ? -46 : -78 - bob, shY = sit ? -96 : -84 - bob;
  const leg = (hx: number, hy: number, off: number, col: string) => {
    const u = frac(ph + off); const st = u < 0.55; const s = st ? u / 0.55 : (u - 0.55) / 0.45;
    const fx = sit ? hx + 10 : hx + (st ? 28 - s * 56 : -28 + s * 56), fy = sit ? 0 : (st ? 0 : -Math.sin(s * Math.PI) * 26);
    const r = ik2([hx, hy], [fx, fy - 4], 40, 40, -1);
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 17; c.beginPath(); c.moveTo(hx, hy); c.lineTo(r.mid[0], r.mid[1]); c.lineTo(r.end[0], r.end[1]); c.stroke();
    c.strokeStyle = col; c.lineWidth = 10; c.stroke(); flat(c, ellipseShape(r.end[0] + 5, r.end[1] + 2, 12, 6), '#f3e2c4', 3);
  };
  leg(-44, hipY, 0.5, shade(body, 0.2)); leg(46, shY, 0.0, shade(body, 0.2));
  cel(c, ellipseShape(0, (hipY + shY) / 2 - 6, 70, 36, sit ? -0.5 : 0), body, L, 20, 5, 0.28);
  leg(-30, hipY, 0.0, body); leg(60, shY, 0.5, body);
  const tw = Math.sin(t * (mood === 'bark' ? 18 : 9)) * 0.6;
  c.save(); c.translate(-68, hipY - 14); c.rotate(-0.9 + tw); cel(c, capsuleShape([0, 0], [-42, 0], 9, 5), body, L, 8, 4, 0.28); c.restore();
  const hx = 86, hy = shY - 40 + (mood === 'bark' ? Math.sin(t * 18) * 4 : 0);
  cel(c, capsuleShape([52, shY - 14], [hx, hy], 24, 28), body, L, 12, 5, 0.28);
  cel(c, ellipseShape(hx + 8, hy, 34, 30), body, L, 14, 5, 0.28);
  cel(c, ellipseShape(hx + 40, hy + 10, 22, 16), '#f3e2c4', L, 8, 4.5, 0.2);
  flat(c, circleShape(hx + 58, hy + 4, 6), '#222', 2);
  const earF = Math.sin(t * 1.7) > 0.93 ? 0.5 : 0;
  c.save(); c.translate(hx - 12, hy - 18); c.rotate(0.3 + earF + Math.sin(ph * 6) * 0.1); cel(c, ellipseShape(-4, 14, 13, 24), '#8a5a30', L, 8, 4.5, 0.28); c.restore();
  const bl = Math.sin(t * 0.9 + x) > 0.97 || (t % 3.3) < 0.12;
  if (bl) { c.beginPath(); c.moveTo(hx + 14, hy - 4); c.lineTo(hx + 34, hy - 4); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); } else { flat(c, circleShape(hx + 24, hy - 5, 8), '#fff', 3); flat(c, circleShape(hx + 27, hy - 5, 4), '#111', 0); }
  if (mood === 'bark') { flat(c, polyShape([[hx + 50, hy + 8], [hx + 82, hy + 22], [hx + 52, hy + 26]]), '#5a1822', 3); const k = (t * 4) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(hx + 70, hy + 16, 30 + k * 40, -0.6, 0.6); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.globalAlpha = 1; }
  c.restore();
}
function perchedBirds(c: Ctx, x: number, t: number, scatterT: number) {
  const wy = 690;
  for (let i = 0; i < 5; i++) {
    const bx = x + i * 78 + rnd(i) * 20; const dt = t - (scatterT + i * 0.05);
    if (scatterT > 0 && dt > 0) { const fx = bx + dt * (160 + i * 40) * (1 + windAt(t) * 0.4), fy = wy - 10 - dt * (260 - i * 20) + dt * dt * 30; if (fy > -300) bird(c, fx, fy, t * 22 + i, 0.95); continue; }
    const hop = scatterT > 0 && scatterT - t < 0.5 ? Math.sin(t * 40 + i) * 4 : 0;
    c.save(); c.translate(bx, wy + hop); const peck = Math.max(0, Math.sin(t * 2.2 + i * 1.7)) > 0.8 ? 6 : 0;
    cel(c, ellipseShape(0, -16, 17, 13), i % 2 ? '#d9d4e0' : '#6a6a7a', L, 9, 3.5, 0.28); flat(c, circleShape(13, -26 + peck, 9), i % 2 ? '#d9d4e0' : '#6a6a7a', 3.5); flat(c, polyShape([[21, -26 + peck], [30, -23 + peck], [21, -21 + peck]]), '#ffb02e', 2); flat(c, circleShape(15, -28 + peck, 2.2), '#111', 0);
    c.beginPath(); c.moveTo(-14, -14); c.lineTo(-32, -8 + Math.sin(t * 3 + i) * 3); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.restore();
  }
}
function poles(c: Ctx, t: number, vis: [number, number], wind: number) {
  const P = 900;
  const i0 = Math.floor(vis[0] / P) - 1, i1 = Math.ceil(vis[1] / P) + 1;
  for (let i = i0; i <= i1; i++) {
    const x = i * P + 120;
    cel(c, capsuleShape([x, GROUND + 6], [x, 590], 13, 9), '#7a6a58', L, 10, 4.5, 0.3);
    flat(c, polyShape([[x - 70, 640], [x + 70, 640], [x + 70, 656], [x - 70, 656]]), '#6a5a48', 4);
    for (let w = 0; w < 3; w++) { // wires sag and sway
      const x2 = x + P, sag = 46 + w * 8 + Math.sin(t * 1.3 + w + i) * 5 + wind * 6;
      c.beginPath(); c.moveTo(x - 60 + w * 60, 644); c.quadraticCurveTo((x + x2) / 2 - 60 + w * 60 + wind * 10, 644 + sag * 2, x2 - 60 + w * 60, 644); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
    }
  }
}

export function drawStreetBack(c: Ctx, t: number, cam: Cam, ev: StreetEv, extra?: { door?: number; dog?: [number, number, number, 'trot' | 'bark' | 'sit', number] }) {
  const w = windAt(t);
  drawSky(c, t); drawClouds(c, t, cam); drawBirds(c, t, cam);
  withLayer(c, cam, 0.16, (v) => farSkyline(c, t, v));
  withLayer(c, cam, 0.42, (v) => { midTrees(c, t, v, w); });
  withLayer(c, cam, 0.5, (v) => { midBuildings(c, t, v, w); });
  withLayer(c, cam, 1, (v) => {
    drawRoad(c, t, v);
    // pavement
    c.fillStyle = '#d9d2c3'; c.fillRect(v[0], 1275, v[1] - v[0], 700);
    c.fillStyle = '#c6bdac'; c.fillRect(v[0], 1275, v[1] - v[0], 16);
    c.fillStyle = '#b3a995'; for (let x = Math.floor(v[0] / 150) * 150; x < v[1]; x += 150) c.fillRect(x, 1291, 5, 700);
    c.fillRect(v[0], 1400, v[1] - v[0], 4); c.fillRect(v[0], 1560, v[1] - v[0], 5);
    poles(c, t, v, w);
    for (let i = Math.floor(v[0] / 700) - 1; i < Math.ceil(v[1] / 700) + 1; i++) lamp(c, i * 700 + 40, t, w);
    perchedBirds(c, 1380, t, ev.birdsT);
    teaStall(c, 3000, t, w);
    momoStall(c, 1830, t, w, ev);
    redDoor(c, -1900, t, w, { open: sstep(33.3, 34.4, t) * (1 - sstep(36, 37, t)) });
    // customer table + stool (usable furniture)
    cel(c, polyShape([[1560, 1150], [1700, 1150], [1700, 1168], [1560, 1168]]), '#fff', L, 12, 4.5, 0.2, '#d5dbe8');
    c.fillStyle = INK; c.fillRect(1623, 1166, 14, 140); c.fillStyle = '#e8edf7'; c.fillRect(1626, 1166, 8, 140);
    flat(c, ellipseShape(1630, 1308, 50, 9), '#e8edf7', 3.5);
    const wv = Math.sin(t * 4) * 0.5; flat(c, polyShape([[1668, 1150], [1694, 1150], [1691, 1112], [1671, 1112]]), 'rgba(170,225,255,0.85)', 3.5); c.fillStyle = 'rgba(120,190,240,0.9)'; c.fillRect(1673, 1126 + wv, 17, 22);
    if (extra?.dog) { const [dx, dy, dd, mood, ph] = extra.dog; drawDog(c, dx, dy, dd, t, ph, mood); }
  });
}
export function drawStool(c: Ctx, x: number, y: number, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  cel(c, polyShape([[-48, -118], [48, -118], [40, -100], [-40, -100]], true), '#e0525a', L, 12, 4.5, 0.3);
  for (const lx of [-34, 30]) { c.beginPath(); c.moveTo(lx, -100); c.lineTo(lx * 1.3, 0); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#c8cbd6'; c.stroke(); }
  c.restore();
}
export function drawStreetFront(c: Ctx, t: number, cam: Cam) {
  const w = windAt(t);
  if (t < 4.5 || (t > 30.3 && t < 34)) withLayer(c, cam, 1.38, (v) => {
    const P = 2400;
    for (let i = Math.floor(v[0] / P) - 1; i < Math.ceil(v[1] / P) + 1; i++) {
      const x = i * P + 700;
      cel(c, polyShape([[x - 15, 380], [x + 15, 380], [x + 15, 1700], [x - 15, 1700]]), '#5e5a6c', L, 14, 5.5, 0.3);
      for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(x - 400, 420 + k * 22); c.quadraticCurveTo(x, 520 + k * 22 + Math.sin(t * 1.5 + k) * 6, x + 400, 420 + k * 22); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); }
    }
  });
  // leaves hang in the top corner, swaying with the wind (only visible at the very edge of frame)
  c.save(); c.translate(1080 - 40, -10); for (let i = 0; i < 6; i++) { const a = 1.9 + i * 0.16 + Math.sin(t * 1.2 + i) * 0.05 + w * 0.05; c.save(); c.rotate(a); cel(c, ellipseShape(150 + i * 14, 0, 90, 26), i % 2 ? '#3fa04e' : '#4fb35a', L, 10, 4.5, 0.3); c.restore(); } c.restore();
}

// ---------------------------------------------------------------- interior room
export function drawRoom(c: Ctx, t: number, cam: Cam, doorOpen: number, bedDip: number, shakeHits: number[]) {
  withLayer(c, cam, 0.9, () => {
    // wall + wainscot
    c.fillStyle = '#c24a7a'; c.fillRect(-300, 0, 1700, 1200);
    c.fillStyle = '#a83a68'; for (let x = -300; x < 1400; x += 90) c.fillRect(x, 0, 44, 1050);
    c.fillStyle = '#7a2a52'; c.fillRect(-300, 1050, 1700, 150); c.fillStyle = '#ffd7a0'; c.fillRect(-300, 1044, 1700, 12);
    c.fillStyle = '#4a1a38'; c.fillRect(-300, 0, 1700, 70);
    // framed pictures swing crooked after every door slam
    let pw = 0; for (const h of shakeHits) { const dt = t - h; if (dt > 0 && dt < 3) pw += Math.exp(-dt * 1.3) * Math.sin(dt * 9) * 0.22; }
    c.save(); c.translate(700, 330); c.rotate(pw); flat(c, polyShape([[-80, 0], [80, 0], [80, 120], [-80, 120]]), '#ffe3a8', 5); flat(c, polyShape([[-62, 16], [62, 16], [62, 104], [-62, 104]]), '#6ac0c9', 3); flat(c, circleShape(-20, 50, 18), '#ffd23f', 2.5); c.restore();
    // window with curtain billowing
    flat(c, polyShape([[60, 250], [260, 250], [260, 620], [60, 620]]), '#8fd3f4', 5.5);
    c.fillStyle = '#ffe9b8'; c.fillRect(70, 560, 180, 50);
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(160, 250); c.lineTo(160, 620); c.moveTo(60, 430); c.lineTo(260, 430); c.stroke();
    const b = 14 + Math.sin(t * 1.6) * 10;
    flat(c, polyShape([[40, 240], [150 + b, 240], [140 + b * 1.6, 560 + Math.sin(t * 2) * 8], [100 + b, 640], [40, 640]], true), '#f5a3c0', 4.5);
    flat(c, polyShape([[280, 240], [180 - b, 240], [190 - b * 1.4, 560 + Math.sin(t * 2 + 1) * 8], [230 - b, 640], [280, 640]], true), '#f5a3c0', 4.5);
  });
  withLayer(c, cam, 1, () => {
    // floor planks
    c.fillStyle = '#8a5a3a'; c.fillRect(-300, 1200, 1700, 800);
    c.fillStyle = '#7a4c30'; for (let y = 1200; y < 1950; y += 70) c.fillRect(-300, y, 1700, 6);
    c.fillStyle = '#9a6a46'; for (let x = -300; x < 1400; x += 220) for (let y = 1200; y < 1950; y += 140) c.fillRect(x + (y / 140 % 2) * 110, y + 6, 4, 64);
    // rug
    flat(c, ellipseShape(520, 1470, 380, 70), '#d94f8c', 5); flat(c, ellipseShape(520, 1470, 300, 48), '#f0a0c0', 3);
    // bed (mattress dips under weight and springs back)
    const dip = bedDip * 12;
    c.fillStyle = 'rgba(20,8,24,0.35)'; c.beginPath(); c.ellipse(310, 1300, 300, 26, 0, 0, TAU); c.fill();
    cel(c, polyShape([[40, 760], [90, 760], [90, 1280], [40, 1280]]), '#5a3320', L, 20, 5.5, 0.3);
    cel(c, polyShape([[60, 1040 + dip], [560, 1040 + dip], [560, 1190 + dip * 0.5], [60, 1190]]), '#fff0d8', L, 30, 5.5, 0.2, '#e3cfae');
    cel(c, polyShape([[60, 1190], [560, 1190], [560, 1290], [60, 1290]]), '#7a4a2a', L, 30, 5.5, 0.3);
    cel(c, polyShape([[120, 1000 + dip], [260, 1000 + dip], [255, 1050 + dip], [118, 1050 + dip]], true), '#ffffff', L, 12, 4.5, 0.2, '#d9deef');
    cel(c, polyShape([[250, 1030 + dip], [560, 1030 + dip], [560, 1090 + dip], [260, 1090 + dip]], true), '#e8493c', L, 20, 5, 0.3);
    // door frame at right with the door leaf swinging open on its hinge
    flat(c, polyShape([[880, 520], [1130, 520], [1130, 1330], [880, 1330]]), '#fff6d8', 5.5);
    c.fillStyle = 'rgba(255,248,214,0.95)'; c.fillRect(892, 534, 224, 790);
    if (doorOpen > 0.01) { // daylight spills into the room through the gap
      c.fillStyle = 'rgba(255,246,200,0.38)'; c.beginPath(); c.moveTo(892, 1324); c.lineTo(1116, 1324); c.lineTo(640, 1700); c.lineTo(120, 1700); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,246,200,0.28)'; c.beginPath(); c.moveTo(900, 1330); c.lineTo(1110, 1330); c.lineTo(880, 1560); c.lineTo(500, 1560); c.closePath(); c.fill();
    }
    const ang = doorOpen; c.save(); c.translate(1116, 0); c.scale(Math.cos(ang * 1.35), 1); c.translate(-1116, 0);
    cel(c, polyShape([[892, 534], [1116, 534], [1116, 1324], [892, 1324]]), '#a8613a', L, 30, 5.5, 0.3);
    c.fillStyle = '#8a4a2a'; c.fillRect(912, 560, 80, 300); c.fillRect(1016, 560, 80, 300); c.fillRect(912, 900, 80, 380); c.fillRect(1016, 900, 80, 380);
    flat(c, circleShape(906, 960, 11), '#ffd23f', 3.5); c.restore();
  });
}
export function drawRoomLamp(c: Ctx, t: number, cam: Cam, hits: number[]) {
  withLayer(c, cam, 1, () => {
    let sw = Math.sin(t * 1.5) * 0.02; for (const h of hits) { const dt = t - h; if (dt > 0 && dt < 3) sw += Math.exp(-dt * 1.2) * Math.sin(dt * 7) * 0.12; }
    // ceiling fan (blades wobble, never freeze)
    c.save(); c.translate(760, 60); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 70); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
    c.translate(0, 74); c.scale(1, 0.22); c.rotate(t * 9); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); flat(c, ellipseShape(130, 0, 120, 28), '#d9cbb0', 5); } c.restore();
    flat(c, circleShape(760, 134, 14), '#333', 3);
    c.save(); c.translate(500, 0); c.rotate(sw); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 250); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    flat(c, polyShape([[-60, 300], [60, 300], [34, 250], [-34, 250]], true), '#e8262d', 5); flat(c, ellipseShape(0, 306, 26, 12), '#fff2a0', 3);
    c.restore();
  });
}
export function lightPool(c: Ctx, t: number, x: number) {
  // cel-banded pool of light under the lamp (hard-edged bands, never an airbrush)
  const fl = 1 + Math.sin(t * 31) * 0.02;
  for (let i = 3; i >= 1; i--) { c.fillStyle = `rgba(255,214,150,${0.07 + (4 - i) * 0.03})`; c.beginPath(); c.ellipse(x, 1500, 180 * i * fl, 38 * i, 0, 0, TAU); c.fill(); }
}
void lighten; void easeOut; void clamp; void lerp; void noise; void burst; void drawShadow;
