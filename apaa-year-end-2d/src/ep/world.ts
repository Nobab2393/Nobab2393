import { clamp, easeBack, hash, lerp, mixC, smooth, vnoise } from './math';
import { Env, capsuleB, ellipseB, makeEnv, paint, polyB, unionB } from './draw';

export const REF_X = 600;
export const FLOOR_Y = 1480;
export const GROUND_Y = 1560; // where characters stand
export const WIN = { x: 330, y: 300, w: 540, h: 850 };
export const DESK = { x: 1360, top: 1190, w: 540 };
export const DOOR = { x: 2080, w: 220, top: 480, hinge: 2300 };
export const CHAIR = { x: 1150 };

export interface CatState {
  x: number; y: number; pose: 'sit' | 'arch' | 'air' | 'run' | 'peek' | 'hidden'; dir: number; run: number; alert: number; vis: number;
}
export interface WorldState {
  t: number;
  S: number;
  cam: { cx: number; cy: number; zoom: number; roll: number; sx: number; sy: number };
  m: number; flash: number; beatPulse: number; neonPhase: number;
  doorAngle: number; frameSwing: number; lampSwing: number;
  fanAngle: number; fanSpeed: number; gust: number; react: number; power: number;
  cat: CatState; paperOnDesk: boolean; cupOnDesk: boolean; cupWobble: number;
  windX: number;
}

export function pal(m: number) {
  const P = (a: string, b: string) => mixC(a, b, m);
  return {
    wall: P('#4c5d8f', '#4b2d80'), wallB: P('#475789', '#442872'), wallDk: P('#33426e', '#2d1957'), ceil: P('#2b3558', '#25134a'),
    floor: P('#5e4c68', '#3c2459'), floorLine: P('#4a3b57', '#2c1a47'), base: P('#d8d2e8', '#a98ae0'),
    wood: P('#8c6b58', '#7a4d86'), woodDk: P('#6b4f44', '#573a6a'), curtain: P('#b4546a', '#d63fa4'), curtainDk: P('#8f3f56', '#a22a80'),
    chair: P('#2f7d8c', '#2aa8c4'), rug: P('#8d4a62', '#c2318f'), rugB: P('#e0c9a3', '#5be3ff'),
    sky1: P('#0e1433', '#1a0d3f'), sky2: P('#1a2150', '#40166b'), sky3: P('#2a3470', '#7a2a8a'),
    bldF: P('#161d40', '#25104d'), bldN: P('#1f284f', '#331465'), bldN2: P('#252f5c', '#3e1a78'),
    road: P('#1b2038', '#1c0f3a'), walk: P('#2d3558', '#3a1e63'), frame: P('#d6d2e6', '#c9b4f0'),
    win: P('#ffe9a8', '#ff9bd9'), lamp: P('#ffd98a', '#ffd98a'), hall: P('#ffcf8a', '#ffb3e0'),
  };
}
type Pal = ReturnType<typeof pal>;

export function layerCam(ctx: CanvasRenderingContext2D, ws: WorldState, pf: number, yf = 1) {
  const c = ws.cam;
  const cx = REF_X + (c.cx - REF_X) * pf;
  const cy = 960 + (c.cy - 960) * yf;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(ws.S * (540 + c.sx), ws.S * (960 + c.sy));
  ctx.rotate(c.roll);
  ctx.scale(ws.S * c.zoom, ws.S * c.zoom);
  ctx.translate(-cx, -cy);
}

const rect = (x: number, y: number, w: number, h: number) => polyB([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
const TAU = Math.PI * 2;

// ======================================================================= main back drawing
export function drawBack(ctx: CanvasRenderingContext2D, ws: WorldState) {
  const P = pal(ws.m);
  const env = makeEnv({ ow: 4, rimW: 4 });
  const t = ws.t;
  layerCam(ctx, ws, 1);
  // --- wall + ceiling
  ctx.fillStyle = P.wall; ctx.fillRect(-600, -400, 3800, 1900);
  ctx.fillStyle = P.wallB;
  for (let x = -600; x < 3200; x += 120) ctx.fillRect(x, -400, 60, 1900);
  ctx.fillStyle = P.ceil; ctx.fillRect(-600, -400, 3800, 400);
  ctx.fillStyle = P.wallDk; ctx.fillRect(-600, 0, 3800, 26);
  // wainscot
  ctx.fillStyle = P.wallDk; ctx.fillRect(-600, 1290, 3800, 190);
  ctx.fillStyle = P.base; ctx.fillRect(-600, 1440, 3800, 40);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-600, 1474, 3800, 6);

  drawOutside(ctx, ws, P);
  drawWindowFrame(ctx, ws, P, env);
  drawCurtains(ctx, ws, P, env);
  // --- wall items
  drawClock(ctx, ws, P, env);
  drawFrames(ctx, ws, P, env);
  drawShelf(ctx, ws, P, env);
  drawFan(ctx, ws, P, env);
  // --- door (background plane)
  drawDoor(ctx, ws, P, env);
  // --- floor
  drawFloor(ctx, ws, P);
  // --- chair + cat on chair
  drawChair(ctx, P, env);
  if (ws.cat.pose !== 'peek' && ws.cat.pose !== 'hidden') drawCat(ctx, ws, env);
  // --- desk
  drawDesk(ctx, ws, P, env);
}

function drawOutside(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal) {
  const t = ws.t, { x, y, w, h } = WIN;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const par = (ws.cam.cx - REF_X) * 0.1;
  ctx.fillStyle = P.sky1; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = P.sky2; ctx.fillRect(x, y + 230, w, h);
  ctx.fillStyle = P.sky3; ctx.fillRect(x, y + 400, w, h);
  // moon
  ctx.fillStyle = 'rgba(230,236,255,0.14)'; ctx.beginPath(); ctx.arc(x + 400 - par * 0.2, y + 120, 78, 0, TAU); ctx.fill();
  ctx.fillStyle = ws.m > 0.5 ? '#ffd1f0' : '#e9edff'; ctx.beginPath(); ctx.arc(x + 400 - par * 0.2, y + 120, 48, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(120,130,170,0.35)';
  for (const [cx, cy, r] of [[-12, -8, 9], [10, 12, 7], [14, -14, 5]]) { ctx.beginPath(); ctx.arc(x + 400 - par * 0.2 + cx, y + 120 + cy, r, 0, TAU); ctx.fill(); }
  // drifting clouds (wind from the right)
  for (let i = 0; i < 4; i++) {
    const cx = x + ((((i * 260 - t * (12 + i * 5)) % 900) + 900) % 900) - 160 - par * 0.3;
    const cy = y + 70 + i * 46;
    ctx.fillStyle = i % 2 ? 'rgba(40,50,95,0.85)' : 'rgba(54,66,120,0.8)';
    ctx.beginPath(); ctx.ellipse(cx, cy, 120, 26, 0, 0, TAU); ctx.ellipse(cx + 60, cy - 18, 70, 28, 0, 0, TAU); ctx.ellipse(cx - 56, cy - 10, 60, 22, 0, 0, TAU); ctx.fill();
  }
  // plane lights crossing far sky
  { const px = x + ((t * 22) % 800) - 100; ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ff5a5a' : '#fff'; ctx.fillRect(px, y + 200, 5, 4); }
  // far skyline
  for (let i = 0; i < 9; i++) {
    const bx = x - 40 + i * 74 - par * 0.5, bh = 190 + hash(i * 3.1) * 170;
    ctx.fillStyle = P.bldF; ctx.fillRect(bx, y + 560 - bh + 130, 66, bh + 200);
    for (let wy = 0; wy < 7; wy++) for (let wx = 0; wx < 3; wx++) {
      const on = hash(i * 17 + wy * 3 + wx + Math.floor(t * 0.12 + i)) > 0.58;
      if (on) { ctx.fillStyle = hash(i + wy) > 0.5 ? P.win : '#9fd2ff'; ctx.fillRect(bx + 8 + wx * 19, y + 560 - bh + 150 + wy * 26, 9, 12); }
    }
  }
  // neon sign across the street
  { const nx = x + 120 - par * 0.9, ny = y + 360;
    const flick = ws.m > 0.5 ? 0.55 + 0.45 * ws.beatPulse : (hash(Math.floor(t * 12)) > 0.15 ? 1 : 0.25);
    ctx.fillStyle = '#10142e'; ctx.fillRect(nx - 8, ny - 8, 120, 74);
    ctx.save(); ctx.shadowBlur = 0; ctx.globalAlpha = flick;
    ctx.fillStyle = ws.m > 0.5 ? '#41f0ff' : '#ff6aa8'; ctx.font = '700 54px "Hind Siliguri", sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('চা', nx + 26, ny + 28);
    ctx.fillStyle = (ws.m > 0.5 ? '#41f0ff' : '#ff6aa8').replace('#', '#') + '33'; ctx.fillRect(nx - 30, ny - 30, 170, 120);
    ctx.restore(); }
  // nearer buildings with shops
  for (let i = 0; i < 4; i++) {
    const bx = x - 30 + i * 150 - par * 1.4, bh = 250 + hash(i * 7.7) * 90;
    ctx.fillStyle = i % 2 ? P.bldN : P.bldN2; ctx.fillRect(bx, y + 700 - bh, 140, bh + 140);
    for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 2; wx++) {
      const on = hash(i * 9 + wy * 5 + wx + Math.floor(t * 0.2)) > 0.4;
      ctx.fillStyle = on ? P.win : 'rgba(10,14,36,0.7)'; ctx.fillRect(bx + 22 + wx * 56, y + 700 - bh + 28 + wy * 56, 34, 36);
    }
    // shop awning
    ctx.fillStyle = ['#d24c58', '#3fb09d', '#e0a53a', '#6f6fe0'][i]; ctx.beginPath(); ctx.moveTo(bx + 6, y + 690); ctx.lineTo(bx + 134, y + 690); ctx.lineTo(bx + 144, y + 722); ctx.lineTo(bx - 4, y + 722); ctx.fill();
    ctx.fillStyle = P.win; ctx.fillRect(bx + 20, y + 726, 100, 44);
  }
  // street lamp with flickering cone
  { const lx = x + 470 - par * 1.6; const fl = ws.power > 0.5 ? 1 : (hash(Math.floor(t * 20)) > 0.5 ? 1 : 0.3);
    ctx.fillStyle = '#0f1330'; ctx.fillRect(lx, y + 520, 8, 330); ctx.fillRect(lx - 30, y + 520, 38, 7);
    ctx.fillStyle = `rgba(255,222,150,${0.28 * fl})`; ctx.beginPath(); ctx.moveTo(lx - 28, y + 528); ctx.lineTo(lx - 120, y + 860); ctx.lineTo(lx + 60, y + 860); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,236,190,${fl})`; ctx.beginPath(); ctx.ellipse(lx - 28, y + 530, 14, 7, 0, 0, TAU); ctx.fill(); }
  // road + sidewalk
  ctx.fillStyle = P.walk; ctx.fillRect(x, y + 770, w, 40);
  ctx.fillStyle = P.road; ctx.fillRect(x, y + 810, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 8; i++) ctx.fillRect(x + ((i * 90 + t * 60) % 720) - 100, y + 835, 46, 5);
  // wet reflections of shop lights
  ctx.fillStyle = 'rgba(255,224,160,0.12)'; for (let i = 0; i < 4; i++) ctx.fillRect(x + 20 + i * 140 - par * 1.4, y + 812, 90, 38);
  // pedestrians with umbrellas
  for (let i = 0; i < 3; i++) {
    const dir = i % 2 ? -1 : 1;
    const sp = (28 + i * 10) * (1 - ws.react);
    const px = x + ((((i * 190 + dir * t * sp) % 760) + 760) % 760) - 110 - par;
    walker(ctx, px, y + 790, dir, t * (1 - ws.react * 0.9) * (2.4 + i * 0.3) + i, ws.react, ['#e5586b', '#58b59c', '#e8b13e'][i], ['#3b3f70', '#2c2a4a', '#4a3a66'][i]);
  }
  // rickshaw + rider
  { const rx = x + ((((t * 70 + 200) % 1000) + 1000) % 1000) - 250; rickshaw(ctx, rx, y + 828, t, P); }
  // cars
  for (let i = 0; i < 2; i++) {
    const dir = i ? -1 : 1, sp = 150 + i * 60;
    const period = 1500 + i * 400;
    const cx = x + (dir > 0 ? ((t * sp + i * 700) % period) - 250 : w + 250 - ((t * sp + i * 600) % period));
    car(ctx, cx, y + 880 + i * 20, dir, t * sp, ['#d83a4a', '#3a6fd8'][i], ws.m);
  }
  // rain (angled by the single scene wind) + splashes
  ctx.strokeStyle = 'rgba(190,215,255,0.5)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  const wind = ws.windX;
  ctx.beginPath();
  for (let i = 0; i < 120; i++) {
    const sp = 760 + hash(i) * 380;
    const yy = (((hash(i * 1.7) * h + t * sp) % (h + 80)) + h + 80) % (h + 80) - 40;
    const xx = x + ((((hash(i * 3.3) * (w + 200) + t * wind * 0.5 * (sp / 900)) % (w + 200)) + (w + 200)) % (w + 200)) - 100;
    ctx.moveTo(xx, y + yy); ctx.lineTo(xx + wind * 0.05, y + yy + 30);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,225,255,0.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const ph = ((t * 1.6 + hash(i) * 3) % 1);
    const sx = x + 20 + hash(i * 5.5) * (w - 40), sy = y + 830 + hash(i * 2.2) * 120;
    ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.ellipse(sx, sy, 4 + ph * 16, (4 + ph * 16) * 0.32, 0, 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // lightning flash
  if (ws.flash > 0.01) { ctx.fillStyle = `rgba(235,240,255,${0.85 * ws.flash})`; ctx.fillRect(x, y, w, h); }
  ctx.restore();
}

function walker(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, ph: number, react: number, coat: string, pants: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  const s = Math.sin(ph * 4);
  ctx.strokeStyle = pants; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(s * 10, -2); ctx.moveTo(0, -34); ctx.lineTo(-s * 10, -2); ctx.stroke();
  ctx.fillStyle = coat; ctx.beginPath(); ctx.roundRect(-9, -72, 18, 42, 6); ctx.fill();
  ctx.fillStyle = '#c98558'; ctx.beginPath(); ctx.arc(0, -82 - react * 2, 9, 0, TAU); ctx.fill();
  // umbrella tilts back when they look up at the noise
  ctx.save(); ctx.translate(0, -92); ctx.rotate(-react * 0.7);
  ctx.fillStyle = ['#2b2f66', '#7a2a4f', '#2a5a4f'][Math.floor(Math.abs(x) % 3)]; ctx.beginPath(); ctx.arc(0, 0, 32, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.stroke(); ctx.restore();
  ctx.restore();
}
function car(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, dist: number, col: string, m: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  // headlight sweep (stepped cones)
  for (let k = 0; k < 3; k++) { ctx.fillStyle = `rgba(255,240,190,${0.1 - k * 0.025})`; ctx.beginPath(); ctx.moveTo(68, -22); ctx.lineTo(220 - k * 40, -48 + k * 6); ctx.lineTo(220 - k * 40, 4 - k * 4); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-70, -52, 140, 36, 12); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-40, -78, 84, 34, 14); ctx.fill();
  ctx.fillStyle = m > 0.5 ? '#f3a8ff' : '#aac8ff'; ctx.fillRect(-32, -72, 32, 24); ctx.fillRect(4, -72, 32, 24);
  ctx.fillStyle = '#fff6c8'; ctx.fillRect(62, -44, 10, 10); ctx.fillStyle = '#ff3a3a'; ctx.fillRect(-72, -44, 6, 10);
  for (const wx of [-40, 40]) { ctx.save(); ctx.translate(wx, -14); ctx.fillStyle = '#0c0e1c'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill(); ctx.rotate(dist / 17); ctx.strokeStyle = '#a0a6c0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
function rickshaw(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, P: Pal) {
  void P;
  ctx.save(); ctx.translate(x, y);
  const spin = t * 70 / 22;
  ctx.fillStyle = '#ffcf33'; ctx.beginPath(); ctx.roundRect(-60, -66, 70, 34, 10); ctx.fill();
  ctx.fillStyle = '#e04a4a'; ctx.beginPath(); ctx.arc(-25, -66, 38, Math.PI, 0); ctx.fill(); // hood
  ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(10, -32); ctx.lineTo(44, -32); ctx.lineTo(60, -12); ctx.stroke();
  // rider (pedaling legs)
  ctx.fillStyle = '#6a8f4a'; ctx.beginPath(); ctx.roundRect(36, -68, 14, 32, 5); ctx.fill();
  ctx.fillStyle = '#b87a52'; ctx.beginPath(); ctx.arc(43, -76, 8, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#333'; ctx.lineWidth = 5; const pa = t * 6;
  ctx.beginPath(); ctx.moveTo(43, -38); ctx.lineTo(54 + Math.cos(pa) * 8, -14 + Math.sin(pa) * 8); ctx.moveTo(43, -38); ctx.lineTo(54 - Math.cos(pa) * 8, -14 - Math.sin(pa) * 8); ctx.stroke();
  for (const wx of [-36, 56]) { ctx.save(); ctx.translate(wx, -20); ctx.fillStyle = '#0c0e1c'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill(); ctx.rotate(spin); ctx.strokeStyle = '#c9ccd8'; ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k < 4; k++) { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(k * 0.785) * 17, Math.sin(k * 0.785) * 17); ctx.moveTo(0, 0); ctx.lineTo(-Math.cos(k * 0.785) * 17, -Math.sin(k * 0.785) * 17); } ctx.stroke(); ctx.restore(); }
  ctx.restore();
}

function drawWindowFrame(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal, env: Env) {
  const { x, y, w, h } = WIN, t = ws.t;
  // glass: reflection streaks + rain drops running down the pane
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath(); ctx.moveTo(x + 60, y); ctx.lineTo(x + 160, y); ctx.lineTo(x + 20, y + h); ctx.lineTo(x - 80, y + h); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 200, y); ctx.lineTo(x + 240, y); ctx.lineTo(x + 100, y + h); ctx.lineTo(x + 60, y + h); ctx.fill();
  for (let i = 0; i < 16; i++) {
    const sp = 22 + hash(i) * 50;
    const yy = ((hash(i * 4.4) * (h + 200) + t * sp) % (h + 200)) - 100;
    const xx = x + 24 + hash(i * 7.1) * (w - 48) + Math.sin(yy * 0.03 + i) * 3;
    ctx.strokeStyle = 'rgba(205,228,255,0.35)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(xx, y + yy - 38 - hash(i) * 40); ctx.lineTo(xx, y + yy); ctx.stroke();
    ctx.fillStyle = 'rgba(225,240,255,0.7)'; ctx.beginPath(); ctx.ellipse(xx, y + yy + 3, 4.5, 6.5, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  paint(ctx, env, unionB(rect(x - 26, y - 26, w + 52, 26), rect(x - 26, y + h, w + 52, 26), rect(x - 26, y, 26, h), rect(x + w, y, 26, h)), P.frame, { sd: 8, ow: 5 });
  ctx.fillStyle = P.frame; ctx.strokeStyle = env.outline; ctx.lineWidth = 4;
  ctx.fillRect(x + w / 2 - 8, y, 16, h); ctx.strokeRect(x + w / 2 - 8, y, 16, h);
  ctx.fillRect(x, y + 340, w, 14); ctx.strokeRect(x, y + 340, w, 14);
  paint(ctx, env, rect(x - 56, y + h + 20, w + 112, 30), P.frame, { sd: 8, ow: 5 }); // sill
  // plant on the sill (sways with the draft)
  const sw = Math.sin(t * 1.4) * 4 * (0.5 + ws.gust) + ws.gust * 6;
  paint(ctx, env, polyB([[x + 30, y + h + 20], [x + 90, y + h + 20], [x + 80, y + h - 36], [x + 40, y + h - 36]]), '#c9694a', { sd: 8, ow: 4 });
  for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.6; paint(ctx, env, capsuleB(x + 60, y + h - 36, 8, x + 60 + Math.sin(a) * 70 + sw * (0.5 + i * 0.2), y + h - 36 - Math.cos(a) * 70, 3), '#3fa56a', { sd: 4, ow: 3.5 }); }
}

function drawCurtains(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal, env: Env) {
  const t = ws.t;
  ctx.fillStyle = P.woodDk; ctx.fillRect(WIN.x - 90, 262, WIN.w + 180, 12);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? WIN.x - 70 : WIN.x + WIN.w + 70;
    const flow = Math.sin(t * 1.1 + side) * 10 * (0.45 + ws.gust * 1.2) + vnoise(t * 0.8 + side * 9) * 6 * ws.gust;
    const bill = ws.gust * 40 * -side;
    const wdt = 120;
    const top = 274, bot = 1260;
    const dir = side < 0 ? 1 : -1;
    const pts: number[][] = [[x0 - dir * wdt / 2 + dir * 0, top], [x0 + dir * wdt / 2, top]];
    pts.push([x0 + dir * wdt / 2 + flow * 0.4 + bill * 0.6, 760], [x0 + dir * (wdt / 2 + 10) + flow + bill, bot], [x0 - dir * wdt / 2 + flow * 1.2 + bill, bot - 16 + Math.sin(t * 2 + side) * 6], [x0 - dir * wdt / 2 + flow * 0.4 + bill * 0.6, 760]);
    paint(ctx, env, polyB(pts, true), P.curtain, { sd: 16, ow: 4.5 });
    ctx.strokeStyle = P.curtainDk; ctx.lineWidth = 5;
    for (let k = 1; k < 4; k++) { const f = k / 4; ctx.beginPath(); ctx.moveTo(x0 - wdt / 2 + dir * wdt * f, top + 10); ctx.quadraticCurveTo(x0 - wdt / 2 + dir * wdt * f + flow * 0.4, 760, x0 - wdt / 2 + dir * wdt * f + flow + bill, bot - 12); ctx.stroke(); }
  }
}

function drawClock(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal, env: Env) {
  const cx = 1030, cy = 430, t = ws.t;
  paint(ctx, env, ellipseB(cx, cy, 74, 74), P.wood, { sd: 8, ow: 5 });
  ctx.fillStyle = '#f2eee4'; ctx.beginPath(); ctx.arc(cx, cy, 60, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1b1830';
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; ctx.fillRect(cx + Math.sin(a) * 50 - 2, cy - Math.cos(a) * 50 - 2, 4, 4); }
  const hand = (a: number, l: number, wd: number, col: string) => { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); ctx.stroke(); };
  hand((t / 3600) * TAU + 1.0, 30, 6, '#1b1830'); hand((t / 60) * TAU + 2.2, 44, 4.5, '#1b1830');
  const fr = t - Math.floor(t);
  hand(((Math.floor(t) + easeBack(fr / 0.18)) / 60) * TAU, 52, 2.5, '#d8392f');
  ctx.fillStyle = '#d8392f'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, TAU); ctx.fill();
}

function drawFrames(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal, env: Env) {
  const defs = [{ x: 1180, y: 600, w: 110, h: 140, k: 1 }, { x: 1330, y: 680, w: 150, h: 110, k: 0.8 }, { x: 120, y: 640, w: 120, h: 170, k: 0.9 }];
  defs.forEach((d, i) => {
    ctx.save();
    ctx.translate(d.x + d.w / 2, d.y - 20); ctx.rotate(((ws.frameSwing * d.k * (i % 2 ? -1 : 1)) * Math.PI) / 180);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-d.w / 2 + 12, 20); ctx.lineTo(0, -4); ctx.lineTo(d.w / 2 - 12, 20); ctx.stroke();
    ctx.translate(-d.w / 2, 20);
    paint(ctx, env, rect(0, 0, d.w, d.h), P.wood, { sd: 6, ow: 4.5 });
    ctx.fillStyle = ['#e9d6a6', '#bcd5e8', '#e8b9c9'][i]; ctx.fillRect(10, 10, d.w - 20, d.h - 20);
    ctx.fillStyle = ['#7aa25c', '#5c7fa2', '#a2525c'][i]; ctx.beginPath(); ctx.moveTo(10, d.h - 10); ctx.lineTo(d.w * 0.4, d.h * 0.45); ctx.lineTo(d.w * 0.7, d.h - 10); ctx.fill();
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(d.w * 0.72, d.h * 0.3, 10, 0, TAU); ctx.fill();
    ctx.restore();
  });
}

function drawShelf(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal, env: Env) {
  paint(ctx, env, rect(30, 900, 250, 22), P.wood, { sd: 6, ow: 4.5 });
  const cols = ['#d24c58', '#e0a53a', '#4aa3c7', '#7a58c9', '#58b59c', '#c95a8e'];
  let bx = 46;
  for (let i = 0; i < 6; i++) { const bh = 90 + hash(i * 2) * 40; const lean = i === 5 ? 0.18 : 0; ctx.save(); ctx.translate(bx + 14, 900); ctx.rotate(lean); paint(ctx, env, rect(-14, -bh, 28, bh), cols[i], { sd: 6, ow: 3.5 }); ctx.restore(); bx += 32; }
  // hanging plant swaying
  const sw = Math.sin(ws.t * 1.2) * 6 + ws.gust * 8;
  ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(250, 40); ctx.lineTo(250 + sw * 0.2, 250); ctx.stroke();
  paint(ctx, env, polyB([[222 + sw * 0.2, 250], [278 + sw * 0.2, 250], [268 + sw * 0.2, 300], [232 + sw * 0.2, 300]]), '#c9694a', { sd: 6, ow: 3.5 });
  for (let i = 0; i < 5; i++) paint(ctx, env, capsuleB(250 + sw * 0.2, 250, 6, 250 + sw + (i - 2) * 28, 340 + Math.abs(i - 2) * -10 + Math.sin(ws.t * 2 + i) * 4, 3), '#3fa56a', { sd: 3, ow: 3 });
}

function drawFan(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal, env: Env) {
  const cx = 600, cy = 168, a = ws.fanAngle;
  const wob = Math.sin(ws.t * 3.1) * 1.4 * clamp(ws.fanSpeed / 9);
  ctx.save(); ctx.translate(cx + wob, 0);
  ctx.fillStyle = '#222'; ctx.fillRect(-5, 0, 10, cy - 20);
  ctx.translate(0, cy);
  const fast = clamp((ws.fanSpeed - 4) / 8);
  if (fast > 0.05) { ctx.fillStyle = `rgba(190,200,230,${0.16 * fast})`; ctx.beginPath(); ctx.ellipse(0, 6, 250, 20, 0, 0, TAU); ctx.fill(); }
  for (let i = 0; i < 4; i++) {
    const ang = a + (i * TAU) / 4;
    const dx = Math.cos(ang), depth = Math.sin(ang);
    const L = 250 * dx; // blade tip x
    ctx.save(); ctx.translate(0, 6 + depth * 6);
    ctx.fillStyle = depth > 0 ? P.wood : P.woodDk; ctx.strokeStyle = env.outline; ctx.lineWidth = 4;
    ctx.globalAlpha = 1 - fast * 0.55;
    ctx.beginPath(); ctx.roundRect(Math.min(0, L), -7 - Math.abs(depth) * 3, Math.abs(L), 14 + Math.abs(depth) * 6, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  paint(ctx, env, ellipseB(0, 0, 46, 26), '#3a3f58', { sd: 6, ow: 4.5 });
  // light kit
  ctx.fillStyle = ws.power > 0.5 ? '#fff2c0' : '#6a6a50'; ctx.beginPath(); ctx.ellipse(0, 26, 24, 9, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawDoor(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal, env: Env) {
  const { x, w, top, hinge } = DOOR;
  const h = FLOOR_Y - top;
  paint(ctx, env, unionB(rect(x - 22, top - 22, w + 44, 22), rect(x - 22, top, 22, h), rect(x + w, top, 22, h)), P.base, { sd: 8, ow: 5 });
  const ang = clamp(ws.doorAngle, 0, 80) * (Math.PI / 180);
  const open = ang > 0.01;
  // hallway behind the door
  ctx.fillStyle = open ? P.hall : P.wallDk; ctx.fillRect(x, top, w, h);
  if (open) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 20, top + 140, 80, h - 140); }
  const fe = hinge - (w - 0) * Math.cos(ang) - 0; // free edge
  const sc = 1 + 0.07 * Math.sin(ang);
  const leaf = polyB([[hinge - w, top - 0], [fe, top - h * 0.0 * sc + (1 - sc) * h * 0.0], [fe, FLOOR_Y], [hinge - w + w, FLOOR_Y]]);
  void leaf;
  const lx = Math.max(x, hinge - w * Math.cos(ang) - 0);
  const pts = [[hinge - 0, top], [lx, top - h * (sc - 1) * 0.5], [lx, FLOOR_Y + h * (sc - 1) * 0.5], [hinge - 0, FLOOR_Y]];
  const lf = polyB(pts.map((p) => [p[0] - (hinge - (x + w)), p[1]]));
  paint(ctx, env, lf, '#8b5a3c', { sd: 16, ow: 5 });
  // panels + handle on the leaf
  const lw = (x + w) - (lx - (hinge - (x + w)));
  ctx.strokeStyle = '#5a3a28'; ctx.lineWidth = 5;
  const ox = lx - (hinge - (x + w));
  ctx.strokeRect(ox + lw * 0.12, top + 50, lw * 0.76, 250); ctx.strokeRect(ox + lw * 0.12, top + 340, lw * 0.76, 360);
  ctx.fillStyle = '#e0c060'; ctx.beginPath(); ctx.arc(ox + lw * 0.14, top + h * 0.55, 9, 0, TAU); ctx.fill();
  // light spill on the floor when the door is ajar
  if (open) {
    ctx.fillStyle = `rgba(255,205,140,${0.28 * Math.min(1, ang * 5)})`;
    ctx.beginPath(); ctx.moveTo(x + 10, FLOOR_Y); ctx.lineTo(ox + 8, FLOOR_Y); ctx.lineTo(ox - 260, FLOOR_Y + 440); ctx.lineTo(x - 330, FLOOR_Y + 440); ctx.closePath(); ctx.fill();
  }
}

function drawFloor(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal) {
  ctx.fillStyle = P.floor; ctx.fillRect(-600, FLOOR_Y, 3800, 700);
  ctx.strokeStyle = P.floorLine; ctx.lineWidth = 4;
  const ys = [1480, 1520, 1570, 1632, 1706, 1796, 1906, 2040];
  for (let i = 0; i < ys.length; i++) {
    ctx.beginPath(); ctx.moveTo(-600, ys[i]); ctx.lineTo(3200, ys[i]); ctx.stroke();
    if (i < ys.length - 1) for (let x = -600; x < 3200; x += 260 + i * 30) { const off = (i % 2) * 130 + i * 20; ctx.beginPath(); ctx.moveTo(x + off, ys[i]); ctx.lineTo(x + off, ys[i + 1]); ctx.stroke(); }
  }
  // rugs
  const rug = (cx: number, cy: number, w: number, h: number) => {
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(cx + 6, cy + 10, w / 2, h / 2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = P.rug; ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = P.rugB; ctx.beginPath(); ctx.ellipse(cx, cy, w / 2 - 22, h / 2 - 9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = P.rug; ctx.beginPath(); ctx.ellipse(cx, cy, w / 2 - 54, h / 2 - 22, 0, 0, TAU); ctx.fill();
  };
  rug(600, 1590, 760, 150); rug(1500, 1585, 560, 120);
  // window light falling on the floor (cool bands from the left light source)
  const k = 0.16 * (1 - ws.m * 0.3);
  ctx.fillStyle = ws.m > 0.5 ? `rgba(255,120,220,${0.13 + 0.1 * ws.beatPulse})` : `rgba(170,200,255,${k})`;
  for (const [a, b] of [[360, 560], [610, 840]]) {
    ctx.beginPath(); ctx.moveTo(a, FLOOR_Y); ctx.lineTo(b, FLOOR_Y); ctx.lineTo(b + 520 + (ws.cam.cx - 600) * 0.0, 1900); ctx.lineTo(a + 520, 1900); ctx.closePath(); ctx.fill();
  }
}

function drawChair(ctx: CanvasRenderingContext2D, P: Pal, env: Env) {
  const x = CHAIR.x;
  paint(ctx, env, unionB(rect(x - 130, 1330, 260, 22), capsuleB(x - 100, 1352, 10, x - 112, 1478, 7), capsuleB(x + 100, 1352, 10, x + 112, 1478, 7)), P.woodDk, { sd: 6, ow: 4.5 });
  paint(ctx, env, polyB([[x - 125, 1130], [x + 125, 1130], [x + 140, 1330], [x - 140, 1330]], true), P.chair, { sd: 24, ow: 5 }); // back
  paint(ctx, env, polyB([[x - 150, 1290], [x + 150, 1290], [x + 160, 1352], [x - 160, 1352]], true), P.chair, { sd: 16, ow: 5 }); // seat
  ctx.strokeStyle = mixC(P.chair, '#000000', 0.3); ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 60, 1160); ctx.lineTo(x + i * 66, 1290); ctx.stroke(); }
}

function drawDesk(ctx: CanvasRenderingContext2D, ws: WorldState, P: Pal, env: Env) {
  const { x, top, w } = DESK; const t = ws.t;
  // modesty panel (dark under-desk space)
  ctx.fillStyle = '#0b0a18'; ctx.fillRect(x + 30, top + 32, w - 60, FLOOR_Y - top - 34);
  if (ws.cat.pose === 'peek') drawCat(ctx, ws, env);
  paint(ctx, env, rect(x + 6, top + 32, 30, FLOOR_Y - top - 32), P.wood, { sd: 6, ow: 4.5 });
  paint(ctx, env, rect(x + w - 190, top + 32, 190, FLOOR_Y - top - 32), P.wood, { sd: 6, ow: 4.5 });
  for (let i = 0; i < 3; i++) { paint(ctx, env, rect(x + w - 178, top + 48 + i * 82, 166, 70), P.woodDk, { sd: 5, ow: 3.5 }); ctx.fillStyle = '#e0c060'; ctx.fillRect(x + w - 108, top + 76 + i * 82, 26, 7); }
  paint(ctx, env, rect(x - 20, top, w + 40, 34), P.wood, { sd: 8, ow: 5 });
  // laptop + animated screen
  const lx = x + 330, ly = top;
  paint(ctx, env, polyB([[lx, ly - 4], [lx + 150, ly - 4], [lx + 156, ly], [lx - 6, ly]]), '#8a90a8', { sd: 3, ow: 4 });
  paint(ctx, env, polyB([[lx + 10, ly - 4], [lx + 140, ly - 4], [lx + 150, ly - 122], [lx + 4, ly - 122]]), '#262b40', { sd: 6, ow: 4.5 });
  ctx.save(); ctx.beginPath(); ctx.moveTo(lx + 18, ly - 12); ctx.lineTo(lx + 134, ly - 12); ctx.lineTo(lx + 142, ly - 112); ctx.lineTo(lx + 14, ly - 112); ctx.closePath(); ctx.clip();
  ctx.fillStyle = ws.m > 0.5 ? '#5a2a9a' : '#2a4a7a'; ctx.fillRect(lx, ly - 120, 160, 120);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(200,230,255,${0.35 + 0.3 * hash(i + Math.floor(t * 3 + i))})`; ctx.fillRect(lx + 22, ly - 104 + i * 15 - ((t * 20) % 15), 30 + hash(i * 3 + Math.floor(t)) * 70, 7); }
  ctx.restore();
  // lamp (swings after bumps) + warm light cone
  const lampX = x + w - 60;
  ctx.save(); ctx.translate(lampX, top); 
  paint(ctx, env, rect(-26, -10, 52, 12), '#2a2f46', { sd: 4, ow: 4 });
  ctx.rotate((ws.lampSwing * Math.PI) / 180);
  ctx.strokeStyle = env.outline; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-10, -150); ctx.lineTo(-70, -230); ctx.stroke();
  ctx.strokeStyle = '#8a90a8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(-10, -150); ctx.lineTo(-70, -230); ctx.stroke();
  ctx.translate(-70, -230); ctx.rotate(0.5);
  paint(ctx, env, polyB([[-26, 0], [26, 0], [44, 46], [-44, 46]]), '#e0a53a', { sd: 8, ow: 4.5 });
  const lf = ws.power > 0.5 ? 1 : 0.4 + 0.6 * hash(Math.floor(t * 18));
  ctx.fillStyle = `rgba(255,224,150,${0.95 * lf})`; ctx.beginPath(); ctx.ellipse(0, 48, 34, 8, 0, 0, TAU); ctx.fill();
  for (let k = 0; k < 3; k++) { ctx.fillStyle = `rgba(255,214,130,${(0.10 - k * 0.025) * lf})`; ctx.beginPath(); ctx.moveTo(-34 + k * 4, 50); ctx.lineTo(34 - k * 4, 50); ctx.lineTo(180 - k * 30, 330 + k * 20); ctx.lineTo(-170 + k * 30, 330 + k * 20); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // pen cup + stationery
  paint(ctx, env, polyB([[x + 540 - 160, top], [x + 540 - 124, top], [x + 540 - 128, top - 44], [x + 540 - 156, top - 44]]), '#4aa3c7', { sd: 5, ow: 3.5 });
  ctx.strokeStyle = '#d24c58'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 392, top - 40); ctx.lineTo(x + 386, top - 80); ctx.stroke();
  // paper stack (on the desk until picked)
  if (ws.paperOnDesk) { paint(ctx, env, polyB([[x + 40, top], [x + 150, top], [x + 150, top - 8], [x + 44, top - 10]]), '#f4f1ea', { sd: 4, ow: 3.5 }); }
  // mug with steam (rises, drifts downwind, fades)
  if (ws.cupOnDesk) cup(ctx, env, x + 220, top, 1, ws.cupWobble, t);
}

export function cup(ctx: CanvasRenderingContext2D, env: Env, x: number, y: number, s: number, wob: number, t: number, steam = true) {
  ctx.save(); ctx.translate(x, y); ctx.rotate((wob * Math.PI) / 180); ctx.scale(s, s);
  paint(ctx, env, polyB([[-26, 0], [26, 0], [30, -64], [-30, -64]], true), '#f2eee4', { sd: 9, ow: 4.5 });
  ctx.fillStyle = '#6a3d24'; ctx.fillRect(-26, -62, 54, 8);
  ctx.strokeStyle = env.outline; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(34, -34, 15, -1.2, 1.2); ctx.stroke();
  ctx.strokeStyle = '#f2eee4'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(34, -34, 15, -1.2, 1.2); ctx.stroke();
  if (steam) for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.55 + i / 3) % 1);
    ctx.strokeStyle = `rgba(235,240,255,${0.55 * (1 - ph)})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-12 + i * 12, -70);
    ctx.bezierCurveTo(-12 + i * 12 + Math.sin(ph * 6 + i) * 10 - ph * 8, -70 - ph * 40, -12 + i * 12 - Math.sin(ph * 5) * 10 - ph * 14, -70 - ph * 70, -12 + i * 12 + Math.sin(ph * 4) * 8 - ph * 22, -70 - ph * 100);
    ctx.stroke();
  }
  ctx.restore();
}

// ======================================================================= cat
export function drawCat(ctx: CanvasRenderingContext2D, ws: WorldState, wenv: Env) {
  const c = ws.cat, t = ws.t;
  const env = { ...wenv, ow: 4 } as Env;
  const body = '#8a90a6', stripe = '#5b6178', white = '#e8e6ee';
  ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.dir, 1);
  const blink = (t % 3.4) > 3.28 ? 0.1 : 1;
  const tailW = (k: number) => Math.sin(t * 2.4 - k * 1.1) * (10 + k * 5);
  if (c.pose === 'peek') {
    const a = clamp(c.vis);
    const bl = (t % 2.6) > 2.5 ? 0.1 : 1;
    ctx.fillStyle = `rgba(255,255,255,0)`; 
    for (const ex of [-16, 16]) {
      ctx.fillStyle = `rgba(190,255,120,${0.95 * a})`; ctx.beginPath(); ctx.ellipse(ex, -4, 9, 11 * bl, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(10,10,20,${a})`; ctx.beginPath(); ctx.ellipse(ex + c.alert * 2, -4, 2.6, 9 * bl, 0, 0, TAU); ctx.fill();
    }
    ctx.restore(); return;
  }
  const arch = c.pose === 'arch', air = c.pose === 'air', run = c.pose === 'run';
  // tail
  const tail: number[][] = [];
  for (let k = 0; k < 6; k++) tail.push([-44 - k * 9 + (run || air ? -k * 6 : 0), -22 - (arch ? k * 14 : run ? k * 5 : k * 7) + tailW(k) * (arch ? 0.3 : 1)]);
  ctx.strokeStyle = env.outline; ctx.lineWidth = arch ? 25 : 17; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(tail[0][0], tail[0][1]); for (let k = 1; k < 6; k++) ctx.lineTo(tail[k][0], tail[k][1]); ctx.stroke();
  ctx.strokeStyle = body; ctx.lineWidth = arch ? 18 : 11; ctx.beginPath(); ctx.moveTo(tail[0][0], tail[0][1]); for (let k = 1; k < 6; k++) ctx.lineTo(tail[k][0], tail[k][1]); ctx.stroke();
  ctx.strokeStyle = stripe; ctx.lineWidth = arch ? 18 : 11; ctx.setLineDash([6, 16]); ctx.beginPath(); ctx.moveTo(tail[0][0], tail[0][1]); for (let k = 1; k < 6; k++) ctx.lineTo(tail[k][0], tail[k][1]); ctx.stroke(); ctx.setLineDash([]);
  // legs
  const g = c.run * 9;
  const leg = (x0: number, y0: number, x1: number, y1: number) => paint(ctx, env, capsuleB(x0, y0, 9, x1, y1, 7), body, { sd: 4, ow: 3.5 });
  if (run) { leg(-26, -30, -26 + Math.sin(g) * 30, -4 - Math.max(0, Math.cos(g)) * 22); leg(-12, -28, -12 - Math.sin(g) * 26, -4 - Math.max(0, -Math.cos(g)) * 22); leg(26, -30, 28 + Math.sin(g + 2) * 34, -4 - Math.max(0, Math.cos(g + 2)) * 24); leg(36, -28, 38 - Math.sin(g + 2) * 30, -4 - Math.max(0, -Math.cos(g + 2)) * 24); }
  else if (air) { leg(-26, -40, -58, -34); leg(-14, -40, -46, -22); leg(30, -44, 66, -46); leg(40, -42, 72, -34); }
  else { leg(24, arch ? -52 : -46, arch ? 18 : 26, -4); leg(10, arch ? -52 : -44, 8, -4); }
  // torso
  const hy = arch ? -70 : -40;
  paint(ctx, env, run || air ? ellipseB(0, -42, 56, 26) : unionB(ellipseB(-8, hy, arch ? 46 : 44, arch ? 36 : 40), ellipseB(-26, hy + 10, 32, 30)), body, { sd: 10, ow: 4 });
  if (!(run || air)) { ctx.fillStyle = white; ctx.beginPath(); ctx.ellipse(22, hy + 4, 14, 26, 0.1, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = stripe; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-26 + i * 12, hy - 28); ctx.lineTo(-22 + i * 12, hy - 12); ctx.stroke(); }
  if (arch) { ctx.strokeStyle = env.outline; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = -2.9 + i * 0.4; ctx.beginPath(); ctx.moveTo(-6 + Math.cos(a) * 44, hy + Math.sin(a) * 38); ctx.lineTo(-6 + Math.cos(a) * 58, hy + Math.sin(a) * 52); ctx.stroke(); } }
  // head
  const hx = run || air ? 60 : 34 + Math.sin(t * 0.8) * 3 * (1 - c.alert), hyy = run || air ? -54 : (arch ? -96 : -88);
  const earT = Math.sin(t * 7) > 0.96 ? 5 : 0;
  const flat = c.alert > 0.5 || air;
  for (const [ex, tilt] of [[-14, -0.15], [14, 0.15]] as [number, number][]) {
    paint(ctx, env, polyB([[hx + ex - 12, hyy - 14], [hx + ex + 12, hyy - 14], [hx + ex + (flat ? tilt * 140 : tilt * 40 + earT), hyy - (flat ? 28 : 46)]]), body, { sd: 4, ow: 3.5 });
  }
  paint(ctx, env, ellipseB(hx, hyy, 29, 25), body, { sd: 8, ow: 4 });
  ctx.fillStyle = white; ctx.beginPath(); ctx.ellipse(hx + 6, hyy + 11, 14, 9, 0, 0, TAU); ctx.fill();
  const ew = 1 + c.alert * 0.5;
  for (const ex of [-10, 12]) {
    ctx.fillStyle = '#c8f06a'; ctx.beginPath(); ctx.ellipse(hx + ex, hyy - 3, 8 * ew, 9.5 * ew * blink, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#10101a'; ctx.beginPath(); ctx.ellipse(hx + ex + 1, hyy - 3, 2.8 - c.alert * 1.6, 8 * ew * blink, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = env.outline; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(hx + ex, hyy - 3, 8 * ew, 9.5 * ew * blink, 0, 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = '#e88aa0'; ctx.beginPath(); ctx.moveTo(hx + 1, hyy + 6); ctx.lineTo(hx + 9, hyy + 6); ctx.lineTo(hx + 5, hyy + 11); ctx.fill();
  ctx.strokeStyle = env.outline; ctx.lineWidth = 1.8;
  for (const s of [-1, 1]) for (const d of [-3, 4]) { ctx.beginPath(); ctx.moveTo(hx + 5 + s * 8, hyy + 9); ctx.lineTo(hx + 5 + s * 30, hyy + 9 + d + (air ? -5 : 0)); ctx.stroke(); }
  ctx.restore();
}

// ======================================================================= foreground layers
export function drawForeground(ctx: CanvasRenderingContext2D, ws: WorldState) {
  const t = ws.t;
  // closest layer: hanging cable + leaf (moves faster than the action layer)
  layerCam(ctx, ws, 1.38);
  const sw = Math.sin(t * 1.3) * 10 + ws.gust * 20;
  const env = makeEnv({ ow: 4.5 });
  ctx.strokeStyle = '#111'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(850, -400); ctx.quadraticCurveTo(850 + sw, 400, 870 + sw * 1.6, 900); ctx.stroke();
  const leaf = (bx: number, by: number, sx: number) => {
    for (let i = 0; i < 4; i++) {
      const a = -0.9 + i * 0.5 + Math.sin(t * 1.5 + i) * 0.05 + ws.gust * 0.1;
      paint(ctx, env, capsuleB(bx, by, 14, bx + Math.sin(a) * 260 * sx, by - Math.cos(a) * 260, 5), mixC('#2e7f55', '#1f4f7a', ws.m * 0.3), { sd: 8, ow: 4.5 });
    }
  };
  leaf(2060, 2150, 1); leaf(190, 2160, -1);
  // dust motes drifting in the light
  layerCam(ctx, ws, 1.12);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 28; i++) {
    const x = ((hash(i) * 2600 + t * (6 + hash(i + 3) * 8) * (ws.windX > 0 ? 1 : -1)) % 2600 + 2600) % 2600 - 300;
    const y = 300 + hash(i * 2.2) * 1200 + Math.sin(t * 0.7 + i) * 18;
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 0.9 + i));
    ctx.beginPath(); ctx.arc(x, y, 2 + hash(i) * 2.2, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
export { smooth, lerp };
