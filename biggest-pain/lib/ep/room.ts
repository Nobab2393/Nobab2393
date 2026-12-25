/* The living, functional background: every element moves, reacts or can be used. One wind direction (left -> right). */
import { cel, capsule, ellipse, type C } from './rig';

export type RoomState = {
  t: number;        // story time (for scripted events)
  bt: number;       // background time (slows during the freeze, never stops)
  doorAng: number;  // radians, 0 closed .. ~1.45 open
  flash: number;    // lightning 0..1
  bulbAng: number; picAng: number; cupShake: number; plantWob: number;
  catStartle: number; catLook: number; catStare: number;
  lizAlert: number; birdFly: number; // seconds since bird took off (<0: perched)
};

const fr = (x: number) => x - Math.floor(x);
const hash = (i: number) => fr(Math.sin(i * 127.1 + 31.7) * 43758.5453);
export const gust = (bt: number) => Math.max(0, 0.35 + 0.45 * Math.sin(bt * 0.7) + 0.25 * Math.sin(bt * 1.9 + 1.3));

const WALL = '#f2d8a2', WALL_SH = '#dbbb7e';
const WOOD = '#9a6338', WOOD_SH = '#6f4325';

function poly(c: C, pts: [number, number][]) {
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}

export function drawRoom(c: C, S: RoomState) {
  const { bt, t } = S;
  const g = gust(bt);
  const cloud = 0.5 + 0.5 * Math.sin(bt * 0.35);
  const FLOOR = 1500;

  // ---------- wall + ceiling + floor ----------
  c.fillStyle = WALL; c.fillRect(-600, -400, 2300, FLOOR + 400);
  // cel ambient-occlusion: right side of room (away from the window light) darker
  c.fillStyle = WALL_SH; c.beginPath(); poly(c, [[700, -400], [1700, -400], [1700, FLOOR], [700, FLOOR]]); c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1;
  c.fillStyle = '#e6dcc4'; c.fillRect(-600, -400, 2300, 510);
  c.fillStyle = '#cdbf9c'; c.fillRect(-600, 96, 2300, 14);
  c.strokeStyle = '#1a1022'; c.lineWidth = 4; c.beginPath(); c.moveTo(-600, 110); c.lineTo(1700, 110); c.stroke();
  // floor planks
  c.fillStyle = '#b97b4b'; c.fillRect(-600, FLOOR, 2300, 900);
  c.strokeStyle = '#9a6238'; c.lineWidth = 4;
  for (let i = 0; i < 9; i++) { const y = FLOOR + 40 + i * i * 9 + i * 22; c.beginPath(); c.moveTo(-600, y); c.lineTo(1700, y); c.stroke(); }
  for (let i = -6; i < 14; i++) { c.beginPath(); c.moveTo(i * 150 + 30, FLOOR); c.lineTo(540 + (i * 150 - 510) * 2.4, 2400); c.stroke(); }
  c.fillStyle = '#7b4a2b'; c.fillRect(-600, FLOOR - 26, 2300, 30);
  c.strokeStyle = '#1a1022'; c.lineWidth = 4; c.beginPath(); c.moveTo(-600, FLOOR - 26); c.lineTo(1700, FLOOR - 26); c.moveTo(-600, FLOOR + 4); c.lineTo(1700, FLOOR + 4); c.stroke();

  // ---------- window (back wall) with outside world: SKY / FAR / MID layers moving at their own speeds ----------
  const wx0 = 90, wy0 = 560, wx1 = 350, wy1 = 1100;
  c.save();
  c.beginPath(); c.rect(wx0 + 16, wy0 + 16, wx1 - wx0 - 32, wy1 - wy0 - 32); c.clip();
  const bands = ['#8fa6bd', '#a6b9cc', '#c3d0dc'];
  bands.forEach((col, i) => { c.fillStyle = col; c.fillRect(wx0, wy0 + i * 190, 300, 200); });
  // far clouds (slowest) then near clouds
  for (let i = 0; i < 5; i++) {
    const sp = 6 + (i % 3) * 5; const w = 330;
    const x = wx0 - 80 + fr((i * 97 + bt * sp) / w) * w * 1.5 - 20;
    const y = wy0 + 50 + i * 62;
    c.fillStyle = i % 2 ? '#dfe7ee' : '#cfd9e3';
    c.beginPath(); c.ellipse(x, y, 62, 22, 0, 0, Math.PI * 2); c.ellipse(x - 30, y + 6, 38, 18, 0, 0, Math.PI * 2); c.ellipse(x + 34, y + 8, 40, 17, 0, 0, Math.PI * 2); c.fill();
  }
  // far buildings
  c.fillStyle = '#7f90a6';
  [[wx0 + 10, 880, 50, 220], [wx0 + 64, 840, 44, 260], [wx0 + 140, 900, 60, 200], [wx0 + 210, 860, 52, 240]].forEach(([x, y, w, h]) => c.fillRect(x, y, w, h));
  c.fillStyle = '#f4d98a';
  for (let i = 0; i < 6; i++) if (hash(i + Math.floor(bt / 5)) > 0.5) c.fillRect(wx0 + 20 + (i % 3) * 22, 900 + Math.floor(i / 3) * 40, 10, 14);
  // tree (sways with the wind, branch by branch)
  const sway = Math.sin(bt * 1.3) * 5 + g * 16;
  c.fillStyle = '#4e3b2a'; c.beginPath(); poly(c, [[wx0 + 196, 1090], [wx0 + 214, 1090], [wx0 + 208 + sway * 0.3, 900], [wx0 + 200 + sway * 0.3, 900]]); c.fill();
  for (let i = 0; i < 6; i++) {
    const lx = wx0 + 206 + sway * (0.5 + i * 0.12) + Math.cos(i * 1.7) * 44 + Math.sin(bt * 2.2 + i) * 3;
    const ly = 870 + Math.sin(i * 2.1) * 36 + (i % 2) * 16;
    c.fillStyle = i % 2 ? '#456b4a' : '#3b5c40'; c.beginPath(); c.arc(lx, ly, 34, 0, Math.PI * 2); c.fill();
  }
  // leaf falling (flutters, slower than a stone)
  { const ph = fr(bt * 0.12); const lx = wx0 + 120 + ph * 60 + Math.sin(bt * 3) * 14, ly = 700 + ph * 360;
    c.fillStyle = '#6c9a54'; c.beginPath(); c.ellipse(lx, ly, 8, 4, Math.sin(bt * 3) * 1, 0, Math.PI * 2); c.fill(); }
  // birds crossing + perched bird that flies off when startled
  { const bx = wx0 - 40 + fr(bt * 0.045) * 420, by = wy0 + 120 + Math.sin(bt * 1.7) * 12; const fl = Math.sin(bt * 12) * 7;
    c.strokeStyle = '#2b3445'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx - 14, by - fl); c.lineTo(bx, by); c.lineTo(bx + 14, by - fl); c.stroke(); }
  {
    const ledgeY = wy1 - 18;
    let bx = wx0 + 70, by = ledgeY - 14, pw = 0;
    if (S.birdFly >= 0) { const s = S.birdFly; bx += s * 150; by -= s * 160 - s * s * 20; pw = Math.sin(S.t * 28) * 12; }
    c.fillStyle = '#586274'; c.strokeStyle = '#1a1022'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(bx, by, 17, 12, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(bx - 14, by - 8, 8, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#f2b63a'; c.beginPath(); poly(c, [[bx - 21, by - 9], [bx - 30, by - 6], [bx - 21, by - 4]]); c.fill();
    if (S.birdFly >= 0) { c.strokeStyle = '#3d4658'; c.lineWidth = 6; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 8, by - 24 - pw); c.stroke(); }
    else { c.fillStyle = '#1a1022'; c.beginPath(); c.arc(bx - 15, by - 9, 1.8, 0, Math.PI * 2); c.fill(); }
  }
  // rain at the wind angle (falls DOWN and slants right), with splash rings on the sill
  c.strokeStyle = 'rgba(235,245,255,0.8)'; c.lineWidth = 2.5;
  for (let i = 0; i < 46; i++) {
    const sp = 520 + hash(i) * 260;
    const y = wy0 + fr(hash(i + 9) + bt * sp / 560) * 560;
    const x = wx0 + hash(i + 3) * 300 + (y - wy0) * 0.28 - 60;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 7, y + 26); c.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const ph = fr(bt * 1.6 + hash(i) * 3); c.strokeStyle = `rgba(235,245,255,${0.8 * (1 - ph)})`; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(wx0 + 30 + hash(i + 20) * 230, wy1 - 20, 4 + ph * 16, 1.5 + ph * 4, 0, 0, Math.PI * 2); c.stroke();
  }
  if (S.flash > 0) { c.fillStyle = `rgba(255,255,255,${S.flash * 0.85})`; c.fillRect(wx0, wy0, 300, 560); }
  c.restore();
  // iron grille + frame + sill
  c.fillStyle = '#2d2c3a';
  for (let i = 0; i < 6; i++) c.fillRect(wx0 + 30 + i * 41, wy0 + 16, 9, wy1 - wy0 - 32);
  c.fillRect(wx0 + 16, 820, wx1 - wx0 - 32, 9);
  cel(c, (cc) => { cc.rect(wx0, wy0, 16, wy1 - wy0); cc.rect(wx1 - 16, wy0, 16, wy1 - wy0); cc.rect(wx0, wy0, wx1 - wx0, 16); cc.rect(wx0, wy1 - 16, wx1 - wx0, 16); }, WOOD, WOOD_SH, 4);
  cel(c, (cc) => cc.rect(wx0 - 24, wy1, wx1 - wx0 + 48, 26), '#b88553', '#8a5d36', 4);

  // curtains: billow right with the wind, pleats are a cel shadow strip
  const curtain = (xl: number, xr: number, col: string, sh: string, dir: number) => {
    const rows = 9; const L: [number, number][] = [], R: [number, number][] = [];
    for (let j = 0; j <= rows; j++) {
      const y = 548 + j * 70; const k = Math.pow(j / rows, 1.6);
      const off = k * (g * 44 + Math.sin(bt * 2.1 + j * 0.55) * 5 + Math.sin(bt * 0.9 + dir) * 3);
      L.push([xl + off, y]); R.push([xr + off * 1.08, y]);
    }
    cel(c, (cc) => { poly(cc, [...L, ...R.slice().reverse()]); }, col, sh, 4);
    c.fillStyle = 'rgba(70,20,30,0.28)';
    c.beginPath(); poly(c, [...L.map(([x, y], i) => [x + (R[i][0] - x) * 0.62, y] as [number, number]), ...R.slice().reverse()]); c.fill();
    c.strokeStyle = 'rgba(26,16,34,0.5)'; c.lineWidth = 3;
    for (const f of [0.33, 0.66]) { c.beginPath(); L.forEach(([x, y], i) => { const px = x + (R[i][0] - x) * f; if (i) c.lineTo(px, y); else c.moveTo(px, y); }); c.stroke(); }
  };
  curtain(66, 140, '#b94a52', '#8d3039', 0);
  curtain(300, 374, '#b94a52', '#8d3039', 1);
  c.strokeStyle = '#1a1022'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(48, 544); c.lineTo(392, 544); c.stroke();
  c.fillStyle = '#e8c04a'; for (const x of [48, 392]) { c.beginPath(); c.arc(x, 544, 11, 0, Math.PI * 2); c.fill(); c.stroke(); }

  // ---------- wall clock (ticks; hands move) ----------
  {
    const cx = 220, cy = 340, R = 74;
    cel(c, ellipse(cx, cy, R, R), '#fffaf0', '#e6dcc2', 6);
    c.strokeStyle = '#1a1022'; c.lineWidth = 4;
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R - 10), cy + Math.sin(a) * (R - 10)); c.lineTo(cx + Math.cos(a) * (R - 18), cy + Math.sin(a) * (R - 18)); c.stroke(); }
    const sec = Math.floor(bt) + Math.min(1, fr(bt) * 8) ;
    const hand = (a: number, l: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); c.stroke(); };
    hand((bt / 60 / 12) * Math.PI * 2 + 2.2, 36, 8, '#1a1022'); hand((bt / 60) * Math.PI * 2 + 4.1, 54, 6, '#1a1022'); hand(sec * Math.PI / 30, 60, 3, '#d8403a');
    c.fillStyle = '#1a1022'; c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2); c.fill();
  }

  // ---------- shelf with books + plant (wobbles after impacts) ----------
  {
    cel(c, (cc) => cc.rect(400, 600, 200, 18), WOOD, WOOD_SH, 4);
    const cols = ['#d8584e', '#3b7bd0', '#e6b33c', '#5aa56a', '#8a4fb0'];
    cols.forEach((col, i) => { const h = 70 + (i % 3) * 14; cel(c, (cc) => cc.rect(412 + i * 24, 600 - h, 22, h), col, null, 3); });
    c.save(); c.translate(556, 600); const w = S.plantWob + g * 0.03 + Math.sin(bt * 1.7) * 0.015;
    cel(c, (cc) => poly(cc, [[-22, 0], [22, 0], [16, -34], [-16, -34]]), '#c9693c', '#9b4a26', 4);
    for (let i = 0; i < 5; i++) { c.save(); c.translate(0, -34); c.rotate(-1.1 + i * 0.55 + w * (1 + i * 0.1)); cel(c, ellipse(0, -30, 11, 30), '#4f9a5a', '#2f6e3f', 3); c.restore(); }
    c.restore();
  }

  // ---------- picture frame (swings from its nail after the door bangs) ----------
  {
    c.save(); c.translate(630, 640); c.rotate(S.picAng + Math.sin(bt * 0.8) * 0.004);
    c.strokeStyle = '#1a1022'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(-48, 78); c.moveTo(0, 0); c.lineTo(48, 78); c.stroke();
    cel(c, (cc) => cc.rect(-62, 78, 124, 138), '#6f4325', '#4a2c15', 5);
    c.fillStyle = '#9fd3f0'; c.fillRect(-50, 90, 100, 114); c.fillStyle = '#f7d54a'; c.beginPath(); c.arc(22, 120, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5aa56a'; c.beginPath(); poly(c, [[-50, 204], [-50, 170], [-14, 140], [20, 175], [50, 150], [50, 204]]); c.fill();
    c.fillStyle = '#1a1022'; c.beginPath(); c.arc(0, 0, 6, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  // ---------- lizard on the wall (crawls, turns to stare at the hero) ----------
  {
    const crawl = Math.sin(bt * 0.25) * 40 + Math.sin(bt * 0.7) * 6;
    const lx = 880 + crawl * (1 - S.lizAlert), ly = 400 + Math.sin(bt * 0.13) * 10;
    const al = S.lizAlert; const ang = -0.12 - al * 0.28;
    c.save(); c.translate(lx, ly); c.rotate(ang);
    const wag = Math.sin(bt * 3.1) * 8 * (1 + al);
    c.strokeStyle = '#1a1022'; c.lineWidth = 11; c.lineCap = 'round';
    c.beginPath(); c.moveTo(30, 0); c.quadraticCurveTo(70, wag, 100, -wag * 1.8); c.stroke();
    c.strokeStyle = '#a7a36a'; c.lineWidth = 6; c.beginPath(); c.moveTo(30, 0); c.quadraticCurveTo(70, wag, 100, -wag * 1.8); c.stroke();
    for (const [x, y, s] of [[-14, 10, 1], [-14, -10, -1], [16, 10, 1], [16, -10, -1]] as const) {
      c.strokeStyle = '#1a1022'; c.lineWidth = 8; c.beginPath(); c.moveTo(x, y * 0.4); c.lineTo(x - 8, y + s * 10); c.stroke();
      c.strokeStyle = '#a7a36a'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y * 0.4); c.lineTo(x - 8, y + s * 10); c.stroke();
    }
    cel(c, ellipse(10, 0, 34, 13), '#b9b57a', '#8f8b52', 4);
    cel(c, ellipse(-30, -al * 6, 18, 12 + al * 2), '#b9b57a', '#8f8b52', 4);
    c.fillStyle = fr(bt * 0.31) > 0.96 ? '#b9b57a' : '#1a1022'; c.beginPath(); c.arc(-34, -al * 6 - 3, 3.6, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  // ---------- washroom doorway + interior (lit), then the hinged door on a spring ----------
  const dx0 = 722, dx1 = 988, dy0 = 640;
  cel(c, (cc) => cc.rect(dx0 - 22, dy0 - 22, dx1 - dx0 + 44, FLOOR - dy0 + 22), '#8a5a34', null, 5);
  c.fillStyle = '#d3eeea'; c.fillRect(dx0, dy0, dx1 - dx0, FLOOR - dy0);
  c.strokeStyle = '#a5cdc7'; c.lineWidth = 3;
  for (let x = dx0; x <= dx1; x += 44) { c.beginPath(); c.moveTo(x, dy0); c.lineTo(x, FLOOR); c.stroke(); }
  for (let y = dy0; y <= FLOOR; y += 44) { c.beginPath(); c.moveTo(dx0, y); c.lineTo(dx1, y); c.stroke(); }
  c.fillStyle = '#bccbd2'; c.fillRect(dx0, FLOOR - 70, dx1 - dx0, 70);
  c.fillStyle = '#9fb0b8'; c.fillRect(dx0 + 150, dy0, dx1 - dx0 - 150, FLOOR - dy0); c.globalAlpha = 0.35; c.fillRect(dx0 + 150, dy0, dx1 - dx0 - 150, FLOOR - dy0); c.globalAlpha = 1;
  // tap + dripping water (gravity) + bucket
  c.fillStyle = '#c9d2d8'; c.strokeStyle = '#1a1022'; c.lineWidth = 3; c.fillRect(dx0 + 60, 1010, 50, 12); c.strokeRect(dx0 + 60, 1010, 50, 12);
  { const ph = fr(bt * 0.7); const dy = 1030 + ph * ph * 380; c.fillStyle = '#7fc8f0'; if (ph < 0.95) { c.beginPath(); c.ellipse(dx0 + 72, dy, 5, 8, 0, 0, Math.PI * 2); c.fill(); }
    if (ph > 0.9) { c.strokeStyle = 'rgba(127,200,240,0.9)'; c.beginPath(); c.ellipse(dx0 + 72, 1462, (ph - 0.9) * 200, (ph - 0.9) * 40, 0, 0, Math.PI * 2); c.stroke(); } }
  cel(c, (cc) => poly(cc, [[dx0 + 150, 1330], [dx0 + 250, 1330], [dx0 + 236, 1470], [dx0 + 164, 1470]]), '#4a7fd0', '#2f5aa0', 4);
  cel(c, (cc) => cc.roundRect(dx0 + 20, 1410, 40, 56, 8), '#e85a4a', '#b53a30', 4);
  c.strokeStyle = '#1a1022'; c.lineWidth = 5; c.beginPath(); c.arc(dx0 + 60, 1430, 14, -1.2, 1.2); c.stroke();

  // light spill on the floor (grows as the door opens)
  const open = Math.min(1, S.doorAng / 0.9);
  if (open > 0.02) {
    c.fillStyle = `rgba(255,243,170,${0.42 * open})`;
    c.beginPath(); poly(c, [[dx0, FLOOR], [dx1, FLOOR], [dx1 - 200, 1920], [dx0 - 520, 1920]]); c.fill();
  }

  // door panel: hinge on the right edge, swings toward camera with momentum
  {
    const a = S.doorAng;
    const xf = dx1 - (dx1 - dx0) * Math.cos(Math.min(a, 1.5));
    const s = 1 + 0.26 * Math.sin(Math.min(a, 1.5));
    const midY = (dy0 + FLOOR) / 2, half = (FLOOR - dy0) / 2;
    const P = (u: number, v: number): [number, number] => { // u: 0 hinge .. 1 free, v: 0 top .. 1 bottom
      const x = dx1 + (xf - dx1) * u; const sc = 1 + (s - 1) * u;
      return [x, midY + (v * 2 - 1) * half * sc];
    };
    cel(c, (cc) => poly(cc, [P(0, 0), P(1, 0), P(1, 1), P(0, 1)]), '#b3703f', '#8a5230', 5);
    for (const [v0, v1] of [[0.07, 0.45], [0.55, 0.93]]) {
      cel(c, (cc) => poly(cc, [P(0.14, v0), P(0.86, v0), P(0.86, v1), P(0.14, v1)]), '#c4814d', '#9a5e36', 4, [-4, -3]);
    }
    const h = P(0.9, 0.52);
    cel(c, ellipse(h[0], h[1], 14 * Math.max(0.3, Math.cos(a)), 14), '#f0c84a', '#c39a2a', 4);
    // thin shadow of the open door on the floor
    c.fillStyle = 'rgba(30,20,40,0.22)'; c.beginPath(); poly(c, [P(0, 1), P(1, 1), [P(1, 1)[0] + 60, P(1, 1)[1] + 26], [dx1 + 60, FLOOR + 26]]); c.fill();
  }

  // ---------- floor window-light patch (cel bands; clouds make it breathe) ----------
  c.fillStyle = `rgba(255,248,214,${0.10 + 0.22 * cloud})`;
  c.beginPath(); poly(c, [[120, FLOOR + 6], [350, FLOOR + 6], [640, 1830], [330, 1830]]); c.fill();
  c.fillStyle = `rgba(120,80,60,${0.08 + 0.1 * cloud})`;
  c.beginPath(); poly(c, [[212, FLOOR + 6], [226, FLOOR + 6], [490, 1830], [470, 1830]]); c.fill();

  // ---------- table + tea cup (steam drifts with the wind; cup rattles when the room is hit) ----------
  {
    cel(c, (cc) => cc.rect(100, 1250, 250, 26), '#a8703f', '#7a4b26', 5);
    cel(c, (cc) => cc.rect(116, 1276, 22, 224), '#8a5a34', '#5e3b1d', 5);
    cel(c, (cc) => cc.rect(310, 1276, 22, 224), '#8a5a34', '#5e3b1d', 5);
    c.fillStyle = 'rgba(25,18,45,0.3)'; c.beginPath(); c.ellipse(260, FLOOR + 10, 120, 14, 0, 0, Math.PI * 2); c.fill();
    const sh = Math.sin(t * 55) * S.cupShake * 3;
    c.save(); c.translate(236 + sh, 1250);
    cel(c, (cc) => poly(cc, [[-34, 0], [34, 0], [28, -58], [-28, -58]]), '#fffaf0', '#d6cdb8', 4);
    c.strokeStyle = '#1a1022'; c.lineWidth = 6; c.beginPath(); c.arc(34, -30, 16, -1.3, 1.3); c.stroke();
    c.fillStyle = '#b5702f'; c.beginPath(); c.ellipse(0, -56 + Math.sin(t * 60) * S.cupShake * 2, 26, 6, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 5; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = fr(bt * 0.45 + i / 3);
      c.globalAlpha = 1 - ph; c.beginPath();
      const x0 = -10 + i * 10, y0 = -66 - ph * 90;
      c.moveTo(x0 + ph * g * 40, -64); c.bezierCurveTo(x0 + 10 + ph * g * 50, -66 - ph * 30, x0 - 10 + ph * g * 70, y0 + 10, x0 + ph * g * 90 + 6, y0); c.stroke();
      c.globalAlpha = 1;
    }
    c.restore();
  }

  // ---------- hanging bulb (practical light), swings on its wire, flickers on thunder ----------
  {
    const flick = S.flash > 0.05 ? 0.4 : (fr(bt * 3.7) > 0.97 ? 0.55 : 1);
    c.save(); c.translate(830, 110); c.rotate(S.bulbAng + Math.sin(bt * 0.9) * 0.01);
    c.strokeStyle = '#1a1022'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 250); c.stroke();
    cel(c, (cc) => cc.roundRect(-14, 246, 28, 26, 5), '#555', null, 4);
    c.fillStyle = `rgba(255,236,150,${0.16 * flick})`; c.beginPath(); c.arc(0, 305, 120, 0, Math.PI * 2); c.fill();
    c.fillStyle = `rgba(255,236,150,${0.22 * flick})`; c.beginPath(); c.arc(0, 305, 72, 0, Math.PI * 2); c.fill();
    c.fillStyle = flick > 0.9 ? '#fff4b0' : '#c9b878'; c.strokeStyle = '#1a1022'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(0, 300, 25, 31, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();
  }

  // ---------- ceiling fan: spins continuously, wobbles, slows when time slows (never freezes) ----------
  {
    const cx = 540 + Math.sin(bt * 3.1) * 2, cy = 124;
    c.strokeStyle = '#1a1022'; c.lineWidth = 7; c.beginPath(); c.moveTo(540, -100); c.lineTo(cx, cy - 18); c.stroke();
    const spin = bt * 10;
    const blur = Math.min(1, (S.bt - (S.bt - 0)) + 1);
    void blur;
    c.fillStyle = 'rgba(120,90,60,0.13)'; c.beginPath(); c.ellipse(cx, cy, 262, 56, 0, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 3; i++) {
      const a = spin + i * Math.PI * 2 / 3;
      c.save(); c.translate(cx, cy); c.scale(1, 0.2); c.rotate(a);
      c.fillStyle = '#1a1022'; c.beginPath(); c.roundRect(24, -27, 236, 54, 14); c.fill();
      c.fillStyle = Math.sin(a) > 0 ? '#c79a64' : '#8d6338'; c.beginPath(); c.roundRect(30, -21, 224, 42, 10); c.fill();
      c.restore();
    }
    cel(c, (cc) => cc.ellipse(cx, cy, 44, 24, 0, 0, Math.PI * 2), '#6e6a78', '#4a4654', 5);
    // light cast shadow of the blades flickers across the wall top
    c.fillStyle = 'rgba(60,40,60,0.07)'; c.beginPath(); c.ellipse(cx + 80, 190, 250 * Math.abs(Math.cos(spin * 0.5)), 20, 0, 0, Math.PI * 2); c.fill();
  }

  // ---------- cat (blinks, tail flicks, ears twitch, startles, stares) ----------
  drawCat(c, S, 330, 1580);

  // lightning: whole-scene flash
  if (S.flash > 0) { c.fillStyle = `rgba(235,240,255,${S.flash * 0.35})`; c.fillRect(-600, -400, 2400, 2800); }
}

function drawCat(c: C, S: RoomState, x: number, y: number) {
  const { bt } = S;
  const st = S.catStartle;
  const squash = 1 - st * 0.14;
  c.save(); c.translate(x, y - st * Math.sin(Math.min(1, st) * 3) * 10);
  c.fillStyle = 'rgba(25,18,45,0.3)'; c.beginPath(); c.ellipse(36, 8, 90, 16, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(20,12,40,0.5)'; c.beginPath(); c.ellipse(0, 4, 52, 10, 0, 0, Math.PI * 2); c.fill();
  c.scale(1, squash);
  // tail
  const flick = Math.sin(bt * 2.2) * 0.5 + Math.sin(bt * 5.1) * 0.25 * (st + 0.3);
  c.strokeStyle = '#1a1022'; c.lineWidth = 26; c.lineCap = 'round';
  c.beginPath(); c.moveTo(54, -20); c.bezierCurveTo(110, -10, 120 + flick * 14, -70 - st * 30, 96 + flick * 30, -110 - st * 30); c.stroke();
  c.strokeStyle = '#e89a3c'; c.lineWidth = 17; c.stroke();
  // body
  cel(c, (cc) => cc.ellipse(0, -52, 58, 70, 0, 0, Math.PI * 2), '#e89a3c', '#bf7424', 5);
  c.strokeStyle = '#bf7424'; c.lineWidth = 6; for (const dy of [-70, -50, -30]) { c.beginPath(); c.moveTo(18, dy); c.lineTo(46, dy + 4); c.stroke(); }
  // paws
  for (const s of [-1, 1]) cel(c, (cc) => cc.ellipse(s * 24, -6, 20, 12, 0, 0, Math.PI * 2), '#f6e4c4', '#d6bf98', 4);
  // head tracks the hero (catLook -1..1) and swivels to stare
  const lk = S.catLook * (1 + S.catStare * 0.3);
  c.save(); c.translate(lk * 14, -128);
  const twitch = fr(bt * 0.37) > 0.9 ? Math.sin(bt * 40) * 0.12 : 0;
  for (const s of [-1, 1]) cel(c, (cc) => poly(cc, [[s * 14, -20], [s * 44 + (s > 0 ? twitch * 30 : 0), -66 + st * 10], [s * 46, -6]]), '#e89a3c', '#bf7424', 5);
  cel(c, (cc) => cc.ellipse(0, 0, 52, 44, 0, 0, Math.PI * 2), '#e89a3c', '#bf7424', 5);
  const blink = fr(bt * 0.31 + 0.2) > 0.955 ? 0.1 : 1;
  const er = 11 + S.catStare * 5 + st * 3;
  for (const s of [-1, 1]) {
    c.fillStyle = '#fffbe8'; c.strokeStyle = '#1a1022'; c.lineWidth = 3.5;
    c.beginPath(); c.ellipse(s * 20 + lk * 4, -4, er, er * blink, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#111'; c.beginPath(); c.ellipse(s * 20 + lk * 9, -4, (4 + S.catStare * 3) * 1, er * 0.9 * blink, 0, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#f08a8a'; c.beginPath(); poly(c, [[-5, 10], [5, 10], [0, 16]]); c.fill();
  c.strokeStyle = '#1a1022'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 16); c.quadraticCurveTo(-8, 26, -16, 20); c.moveTo(0, 16); c.quadraticCurveTo(8, 26, 16, 20); c.stroke();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 20, 14); c.lineTo(s * 58, 8); c.moveTo(s * 20, 18); c.lineTo(s * 58, 22); c.stroke(); }
  c.restore();
  c.restore();
  void capsule;
}
