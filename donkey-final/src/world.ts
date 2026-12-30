// ───────── THE LIVING STAGE: every object moves, reacts or works ─────────
import { ENV, R, T, fill, stroke, ell, rrect, cel, limb } from './draw';
import { FONT, ScreenMode, drawScreen } from './screen';
import { Spring, clamp, mix, mulberry32, noise, rgba, sat, smooth } from './util';

type Ctx = CanvasRenderingContext2D;
export const GY = 1420; // stage ground line where the performer's feet stand
export const POOL = { x: 540, rx: 430 };

export interface Cam { x: number; y: number; zoom: number; shake: number }

/** parallax layer transform — each layer scrolls/zooms at its own speed */
export function layer(c: Ctx, cam: Cam, f: number, fz: number, sx = 0, sy = 0) {
  const z = 1 + (cam.zoom - 1) * fz;
  c.translate(540 + sx, 1100 + sy);
  c.scale(z, z);
  c.translate(-(540 + cam.x * f), -(1100 + cam.y * f));
}

export function micXY(w: { micClipPos(): [number, number] }): [number, number] { return w.micClipPos(); }

export function poolLevel(x: number, mul: number) {
  const d = Math.abs(x - POOL.x) / POOL.rx;
  return clamp((1 - smooth((d - 0.5) / 0.7) * 0.34) * mul, 0.25, 1);
}

interface Person { x: number; y: number; s: number; hair: string; shirt: string; skin: string; ph: number; kind: number }

export class World {
  t = 0;
  door = { a: 0, v: 0, target: 0 };
  poster = new Spring(0);
  bar = new Spring(0);
  stand = new Spring(0);
  glass = new Spring(0);
  gust = 0;
  fanOsc = 0;
  flicker = 0;
  flickerT = 5;
  lightMul = 1;
  laugh = 0;
  gasp = 0;
  applause = 0;
  screenMode: ScreenMode = 'logo';
  screenT = 0;
  micOnStand = true;
  standShake = 0;
  bird = { x: -999, y: 480, v: 0 };
  moths: { a: number; r: number; s: number }[] = [];
  dust: { x: number; y: number; s: number; v: number; p: number }[] = [];
  haze: { x: number; y: number; r: number; v: number }[] = [];
  crowd: Person[];
  rnd = mulberry32(2024);
  brick: CanvasPattern | null = null;
  onSlam?: () => void;
  curtainKick = 0;
  frontLights = 0;

  constructor() {
    for (let i = 0; i < 3; i++) this.moths.push({ a: i * 2.1, r: 40 + i * 22, s: 2.4 + i * 0.7 });
    const r = this.rnd;
    for (let i = 0; i < 46; i++) this.dust.push({ x: r() * 1100 - 20, y: 150 + r() * 1300, s: 1.5 + r() * 2.6, v: 4 + r() * 10, p: r() * 10 });
    for (let i = 0; i < 7; i++) this.haze.push({ x: r() * 1300 - 100, y: 700 + r() * 700, r: 160 + r() * 200, v: 6 + r() * 8 });
    this.crowd = [
      { x: 90, y: 1790, s: 1.0, hair: '#120d1c', shirt: '#4c3a8a', skin: '#a8714b', ph: 0.3, kind: 0 },
      { x: 300, y: 1820, s: 1.12, hair: '#2a1a14', shirt: '#7a2f46', skin: '#d39463', ph: 1.9, kind: 1 },
      { x: 500, y: 1800, s: 1.0, hair: '#0e0e16', shirt: '#2a6b64', skin: '#8f5a38', ph: 4.1, kind: 2 },
      { x: 700, y: 1830, s: 1.14, hair: '#3b2a1d', shirt: '#355a9a', skin: '#c58a5c', ph: 2.6, kind: 3 },
      { x: 900, y: 1795, s: 1.04, hair: '#17121f', shirt: '#9a6a2c', skin: '#b87b50', ph: 5.3, kind: 4 },
      { x: 1040, y: 1820, s: 1.08, hair: '#1f1420', shirt: '#6a2f7a', skin: '#a1693f', ph: 3.2, kind: 1 },
    ];
  }

  openDoor() { this.door.target = 1; }
  closeDoor() { this.door.target = 0; }
  slamImpulse(k = 1) {
    this.poster.v += 2.4 * k;
    this.bar.v += 0.9 * k;
    this.curtainKick += 1.2 * k;
    this.glass.v += 30 * k;
  }
  setScreen(m: ScreenMode) {
    if (m !== this.screenMode) { this.screenMode = m; this.screenT = 0; }
  }

  update(dt: number) {
    this.t += dt;
    this.screenT += dt;
    // door: heavy swing with momentum + door-closer; slams shake the room
    const d = this.door;
    const closing = d.target === 0;
    const k = closing ? 5 : 16, z = closing ? 0.55 : 0.28;
    const was = d.a;
    d.v += (k * (d.target - d.a) - 2 * z * Math.sqrt(k) * d.v) * dt;
    d.a += d.v * dt;
    if (d.a < 0) { d.a = 0; if (d.v < -0.35) { this.slamImpulse(clamp(-d.v, 0.3, 1.4)); this.onSlam?.(); } d.v = Math.abs(d.v) * 0.18; }
    if (d.a > 1.2) { d.a = 1.2; d.v *= -0.3; }
    void was;
    this.poster.step(0, 7, 0.07, dt);
    this.bar.step(0, 3.2, 0.08, dt);
    this.stand.step(0, 14, 0.08, dt);
    this.glass.step(0, 20, 0.1, dt);
    this.curtainKick *= Math.exp(-dt * 1.2);
    this.fanOsc = Math.sin(this.t * 0.55);
    this.gust = 0.5 + 0.5 * this.fanOsc;
    // neon flicker (bad voltage)
    this.flickerT -= dt;
    if (this.flickerT <= 0) { this.flicker = 0.35 + this.rnd() * 0.3; this.flickerT = 3 + this.rnd() * 6; }
    this.flicker = Math.max(0, this.flicker - dt * 2.2);
    this.laugh *= Math.exp(-dt * 0.55);
    this.gasp *= Math.exp(-dt * 2.2);
    this.applause *= Math.exp(-dt * 0.5);
    // dust drifts in the one breeze direction (right → left), falls & wraps
    for (const p of this.dust) {
      p.x -= (p.v + this.gust * 8) * dt;
      p.y += (Math.sin(this.t * 0.7 + p.p) * 6 + 3) * dt;
      if (p.x < -30) p.x = 1110;
      if (p.y > 1480) p.y = 150;
    }
    for (const h of this.haze) { h.x -= h.v * dt; if (h.x < -300) h.x = 1380; }
    // bird crossing the window sky now and then
    const b = this.bird;
    if (b.x < -900 && this.rnd() < dt * 0.06) { b.x = 1000; b.y = 400 + this.rnd() * 160; b.v = 60 + this.rnd() * 30; }
    if (b.x > -900) { b.x -= b.v * dt; if (b.x < 860) b.x = -999; }
  }

  // ───────── wall / far layers ─────────
  private brickPattern(c: Ctx) {
    if (this.brick) return this.brick;
    const tile = ENV.mk(192, 76);
    const g = tile.getContext('2d') as Ctx;
    const cols = ['#4a2040', '#512645', '#43203a'];
    g.fillStyle = '#2f1428';
    g.fillRect(0, 0, 192, 76);
    for (let r = 0; r < 2; r++)
      for (let i = -1; i < 3; i++) {
        const x = i * 96 + (r ? 48 : 0);
        g.fillStyle = cols[(i + r * 2 + 6) % 3];
        g.fillRect(x + 3, r * 38 + 3, 90, 32);
        g.fillStyle = 'rgba(255,255,255,0.05)';
        g.fillRect(x + 3, r * 38 + 3, 90, 5);
      }
    this.brick = c.createPattern(tile as unknown as CanvasImageSource, 'repeat');
    return this.brick;
  }

  drawWall(c: Ctx, screenT: number) {
    const t = this.t;
    R.flat = null;
    R.level = 1;
    // brick wall
    const pat = this.brickPattern(c);
    c.fillStyle = pat || '#47203a';
    c.fillRect(-300, -300, 1700, 2100);
    // spot wash on the wall (hard cel band) + deep corners
    c.fillStyle = 'rgba(255,190,120,0.10)';
    c.beginPath(); c.ellipse(540, 760, 560, 700, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,200,140,0.09)';
    c.beginPath(); c.ellipse(540, 800, 380, 520, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(8,4,28,0.34)';
    c.fillRect(-300, -300, 330, 2100);
    c.fillRect(1050, -300, 330, 2100);
    c.fillStyle = 'rgba(8,4,28,0.4)';
    c.fillRect(-300, -300, 1700, 230);
    // dado rail
    fill(c, (cc) => cc.rect(-300, 1180, 1700, 60), '#2b1424');
    fill(c, (cc) => cc.rect(-300, 1176, 1700, 8), '#7a4a35');

    // window with a living night sky (far layer inside the wall layer)
    this.drawWindow(c, 868, 380, 120, 300);
    // clock
    this.drawClock(c, 125, 560, 46);
    // poster swinging from its nail
    c.save();
    c.translate(930, 760);
    c.rotate(this.poster.x * 0.5);
    this.drawPoster(c);
    c.restore();
    // projector screen (the dream)
    const sw = 600, sh = 338, sx = 240, sy = 345;
    c.fillStyle = rgba(this.screenMode === 'doctor' ? '#4a6cff' : '#ffe9a8', 0.08 + 0.02 * Math.sin(t * 31));
    c.beginPath(); c.ellipse(sx + sw / 2, sy + sh / 2, sw * 0.78, sh * 0.95, 0, 0, Math.PI * 2); c.fill();
    cel(c, (cc) => rrect(cc, sx - 16, sy - 16, sw + 32, sh + 32, 22), '#1a1a24', '#0c0c12', 8);
    // screen content renders at 30 Hz into its own buffer (cheap), then blits at display rate
    if (!this.screenCv) { this.screenCv = ENV.mk(900, 507); this.screenLast = -1; this.screenModeSeen = ''; }
    if (screenT - this.screenLast >= 0.032 || screenT < this.screenLast || this.screenModeSeen !== this.screenMode) {
      const g = this.screenCv.getContext('2d') as Ctx;
      g.setTransform(1.5, 0, 0, 1.5, 0, 0);
      g.clearRect(0, 0, sw, sh);
      drawScreen(g, sw, sh, this.screenMode, screenT, this.screenT);
      this.screenLast = screenT;
      this.screenModeSeen = this.screenMode;
    }
    c.drawImage(this.screenCv as unknown as CanvasImageSource, sx, sy, sw, sh);
    stroke(c, (cc) => rrect(cc, sx, sy, sw, sh, 14), 4, '#8b93a8');
    // hanging cables for the screen swing slightly (hang from visible points)
    for (const hx of [sx + 40, sx + sw - 40]) stroke(c, (cc) => { cc.moveTo(hx, -300); cc.lineTo(hx + this.bar.x * 30, sy - 16); }, 4, '#15151c');
    // neon sign
    this.drawNeon(c, 540, 235);
    // truss + stage lights (swing from the bar)
    this.drawLightBar(c);
    // curtains
    this.drawCurtain(c, -1);
    this.drawCurtain(c, 1);
  }

  private drawWindow(c: Ctx, x: number, y: number, w: number, h: number) {
    const t = this.t;
    cel(c, (cc) => rrect(cc, x - 12, y - 12, w + 24, h + 24, 10), '#6b4a3a', '#3e2a24', 5);
    c.save();
    c.beginPath();
    rrect(c, x, y, w, h, 6);
    c.clip();
    fill(c, (cc) => cc.rect(x, y, w, h), '#0f1546');
    fill(c, (cc) => cc.rect(x, y + h * 0.55, w, h * 0.45), '#1b2160');
    for (let i = 0; i < 14; i++) {
      c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i * 1.7));
      fill(c, (cc) => ell(cc, x + ((i * 47) % w), y + ((i * 83) % (h * 0.7)), 1.8, 1.8), '#fff');
    }
    c.globalAlpha = 1;
    fill(c, (cc) => ell(cc, x + 40, y + 70, 24, 24), '#ffe9a8');
    fill(c, (cc) => ell(cc, x + 48, y + 64, 21, 21), '#0f1546');
    // clouds drift with the breeze (right → left)
    for (let i = 0; i < 3; i++) {
      const cx = x + w + 60 - ((t * (7 + i * 3) + i * 90) % (w + 200));
      const cy = y + 110 + i * 54;
      c.globalAlpha = 0.9;
      fill(c, (cc) => { ell(cc, cx, cy, 44, 14); ell(cc, cx + 20, cy - 10, 26, 14); ell(cc, cx - 22, cy - 6, 22, 11); }, '#3a4a98');
    }
    c.globalAlpha = 1;
    // bird (wings flap)
    const b = this.bird;
    if (b.x > -900) {
      const fl = Math.sin(t * 14) * 8;
      stroke(c, (cc) => { cc.moveTo(b.x - 14, b.y - fl); cc.quadraticCurveTo(b.x - 6, b.y - 6, b.x, b.y); cc.quadraticCurveTo(b.x + 6, b.y - 6, b.x + 14, b.y - fl); }, 3.5, '#d7d8ff');
    }
    c.restore();
    stroke(c, (cc) => { cc.moveTo(x + w / 2, y); cc.lineTo(x + w / 2, y + h); cc.moveTo(x, y + h * 0.45); cc.lineTo(x + w, y + h * 0.45); }, 7, '#5a3d30');
    c.fillStyle = 'rgba(255,255,255,0.14)';
    c.beginPath(); c.moveTo(x + 14, y); c.lineTo(x + 44, y); c.lineTo(x + 14, y + 90); c.closePath(); c.fill();
  }

  private drawClock(c: Ctx, x: number, y: number, r: number) {
    cel(c, (cc) => ell(cc, x, y, r, r), '#f7efd9', '#cdbf9c', 7, 6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      stroke(c, (cc) => { cc.moveTo(x + Math.sin(a) * (r - 6), y - Math.cos(a) * (r - 6)); cc.lineTo(x + Math.sin(a) * (r - 12), y - Math.cos(a) * (r - 12)); }, 3);
    }
    const t = this.t;
    const sec = Math.floor(t) + Math.min(1, (t % 1) * 7) * (1 + Math.sin((t % 1) * 28) * 0.06); // ticking, with a small overshoot
    const sa = (sec / 60) * Math.PI * 2, ma = ((t + 1500) / 3600) * Math.PI * 2, ha = ((t + 9000) / 43200) * Math.PI * 2;
    stroke(c, (cc) => { cc.moveTo(x, y); cc.lineTo(x + Math.sin(ha) * r * 0.45, y - Math.cos(ha) * r * 0.45); }, 6);
    stroke(c, (cc) => { cc.moveTo(x, y); cc.lineTo(x + Math.sin(ma) * r * 0.7, y - Math.cos(ma) * r * 0.7); }, 4);
    stroke(c, (cc) => { cc.moveTo(x, y); cc.lineTo(x + Math.sin(sa) * r * 0.8, y - Math.cos(sa) * r * 0.8); }, 2.4, '#d6423a');
    fill(c, (cc) => ell(cc, x, y, 4, 4), '#1a1220');
  }

  /** stage-left set door (stands on the stage floor): frame + warm corridor behind it */
  private doorBox() { return { x: 40, y: 720, w: 170, h: 700 }; }
  drawDoorBack(c: Ctx) {
    const { x, y, w, h } = this.doorBox();
    const open = clamp(this.door.a, 0, 1.2);
    c.beginPath(); c.ellipse(x + w / 2, y + h + 6, 110, 14, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(11,6,32,.5)'; c.fill();
    cel(c, (cc) => rrect(cc, x - 16, y - 16, w + 32, h + 16, 4), '#3a2630', '#24161e', 6, 6);
    fill(c, (cc) => cc.rect(x, y, w, h), open > 0.02 ? '#ffd88a' : '#1a1020');
    if (open > 0.02) {
      fill(c, (cc) => cc.rect(x + w * 0.1, y + 50, w * 0.8, h - 50), '#fff0c4');
      fill(c, (cc) => { cc.moveTo(x + w * 0.3, y + h); cc.lineTo(x + w * 0.7, y + h); cc.lineTo(x + w * 0.58, y + h - 170); cc.lineTo(x + w * 0.42, y + h - 170); cc.closePath(); }, '#e4b96a');
    }
    // EXIT sign
    cel(c, (cc) => rrect(cc, x + 24, y - 70, w - 48, 36, 6), '#1c6b3a', '#0f4524', 4, 4);
    c.fillStyle = '#c9ffd8';
    c.font = `700 26px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('STAGE', x + w / 2, y - 44);
  }
  /** the door leaf swings on its hinge toward the camera — drawn AFTER the performer so he can hide behind it */
  drawDoorLeaf(c: Ctx) {
    R.flat = null; R.level = 1;
    const { x, y, w, h } = this.doorBox();
    const open = clamp(this.door.a, 0, 1.2);
    const cw = Math.cos(open * 1.25);
    const sw = w * cw;
    const grow = 1 + Math.sin(open * 1.25) * 0.16;
    const free = x + sw;
    const leaf = (cc: Ctx) => {
      cc.moveTo(x, y);
      cc.lineTo(free, y - (grow - 1) * h * 0.4);
      cc.lineTo(free, y + h + (grow - 1) * h * 0.25);
      cc.lineTo(x, y + h);
      cc.closePath();
    };
    cel(c, leaf, '#8b4d34', '#5f3223', 10, 6);
    if (sw > 14) {
      c.save();
      c.beginPath();
      leaf(c);
      c.clip();
      stroke(c, (cc) => { for (let i = 0; i < 2; i++) { const px = x + sw * (0.16 + i * 0.44); cc.rect(px, y + 50, sw * 0.36, h * 0.34); cc.rect(px, y + h * 0.5, sw * 0.36, h * 0.42); } }, 3.5, '#4a2819');
      c.restore();
      fill(c, (cc) => ell(cc, free - 16 * cw, y + h * 0.52, 8, 8), '#e6c25a');
    }
    // hinges
    for (const hy of [y + 90, y + h - 90]) fill(c, (cc) => rrect(cc, x - 4, hy, 8, 34, 3), '#b9a050');
  }

  private drawPoster(c: Ctx) {
    fill(c, (cc) => ell(cc, 0, 0, 5, 5), '#999');
    stroke(c, (cc) => { cc.moveTo(-34, 22); cc.lineTo(0, 0); cc.lineTo(34, 22); }, 2.5, '#d9d0b8');
    c.translate(0, 18);
    cel(c, (cc) => rrect(cc, -62, 0, 124, 170, 5), '#f4e6c4', '#cdb98a', 6, 5);
    fill(c, (cc) => rrect(cc, -52, 10, 104, 90, 4), '#ff6b8a');
    // donkey with a mic
    fill(c, (cc) => ell(cc, -4, 62, 30, 24), '#9a97a3');
    fill(c, (cc) => { ell(cc, -22, 24, 7, 20, -0.3); ell(cc, -8, 22, 7, 20, 0.2); }, '#9a97a3');
    fill(c, (cc) => ell(cc, 14, 78, 12, 9), '#e3dccf');
    fill(c, (cc) => ell(cc, 30, 70, 6, 6), '#222');
    c.fillStyle = '#1a1220';
    c.font = `700 22px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('OPEN MIC', 0, 128);
    c.font = `700 17px ${FONT}`;
    c.fillText('আজ রাতে!', 0, 154);
  }

  private neonCache: HTMLCanvasElement | null = null;
  private screenCv: HTMLCanvasElement | null = null;
  private screenLast = -1;
  private screenModeSeen = '';
  private drawNeon(c: Ctx, x: number, y: number) {
    const fl = this.flicker > 0.01 ? (Math.sin(this.t * 90) > 0 ? 0.25 : 1) : 1;
    if (!this.neonCache) {
      const cv = ENV.mk(1240, 360);
      const g = cv.getContext('2d') as Ctx;
      g.scale(2, 2);
      g.translate(300, 90);
      g.lineJoin = 'round';
      g.beginPath(); rrect(g, -270, -58, 540, 116, 58);
      g.strokeStyle = 'rgba(0,229,255,0.22)'; g.lineWidth = 26; g.stroke();
      g.strokeStyle = '#37e8ff'; g.lineWidth = 8; g.stroke();
      g.strokeStyle = '#e9ffff'; g.lineWidth = 2.5; g.stroke();
      g.font = `700 78px ${FONT}`;
      g.textAlign = 'center';
      g.lineWidth = 20; g.strokeStyle = 'rgba(255,60,150,0.25)'; g.strokeText('হাসির আড্ডা', 0, 22);
      g.fillStyle = '#ff5fa8'; g.fillText('হাসির আড্ডা', 0, 22);
      g.lineWidth = 2; g.strokeStyle = '#ffe3f0'; g.strokeText('হাসির আড্ডা', 0, 22);
      this.neonCache = cv;
    }
    c.save();
    c.globalAlpha = fl;
    c.drawImage(this.neonCache as unknown as CanvasImageSource, x - 310, y - 90, 620, 180);
    c.restore();
    c.fillStyle = rgba('#ff5fa8', 0.07 * fl);
    c.beginPath(); c.ellipse(x, y, 380, 150, 0, 0, Math.PI * 2); c.fill();
    for (const hx of [x - 220, x + 220]) stroke(c, (cc) => { cc.moveTo(hx, -300); cc.lineTo(hx, y - 58); }, 3, '#15151c');
  }

  private drawLightBar(c: Ctx) {
    const t = this.t;
    fill(c, (cc) => cc.rect(-300, 30, 1700, 22), '#1a1a24');
    stroke(c, (cc) => { cc.moveTo(-300, 41); cc.lineTo(1400, 41); }, 3, '#4a4a60');
    const lamps = [{ x: 250, col: '#ffe2a0' }, { x: 470, col: '#ff5fa8' }, { x: 690, col: '#37e8ff' }, { x: 880, col: '#ffe2a0' }];
    for (const [i, L] of lamps.entries()) {
      c.save();
      c.translate(L.x, 52);
      c.rotate(this.bar.x * 0.35 + Math.sin(t * 0.9 + i) * 0.01);
      cel(c, (cc) => rrect(cc, -26, 0, 52, 62, 10), '#2a2a38', '#14141c', 7, 5);
      fill(c, (cc) => ell(cc, 0, 62, 24, 8), L.col);
      c.restore();
    }
  }

  private drawCurtain(c: Ctx, side: number) {
    const t = this.t;
    const x0 = side < 0 ? -300 : 986;
    const w = 400;
    const sway = (0.5 + this.gust * 0.9 + this.curtainKick) * 1;
    const n = 9;
    const top = -300, bot = 1250;
    // body
    const edge = (y: number, u: number) => {
      const k = (y - top) / (bot - top);
      return Math.sin(t * 1.3 + u * 1.7 + k * 2.3) * 7 * k * sway - this.gust * 8 * k - 4 * k * Math.sin(t * 0.5);
    };
    fill(c, (cc) => {
      cc.moveTo(x0, top);
      cc.lineTo(x0 + w, top);
      for (let y = top; y <= bot; y += 40) cc.lineTo(side < 0 ? x0 + w + 0 + edge(y, 0) : x0 + edge(y, 0), y);
      cc.lineTo(x0, bot);
      cc.closePath();
    }, '#8c1f3f');
    // folds (hard cel stripes that sway with the breeze, more at the hem)
    for (let i = 0; i < n; i++) {
      const fx = side < 0 ? x0 + w - 12 - i * 30 : x0 + 12 + i * 30;
      const lit = i % 2 === 0;
      c.beginPath();
      c.moveTo(fx, top);
      for (let y = top; y <= bot; y += 40) c.lineTo(fx + edge(y, i) * 1.0, y);
      for (let y = bot; y >= top; y -= 40) c.lineTo(fx + 15 + edge(y, i + 0.3) * 1.0, y);
      c.closePath();
      c.fillStyle = lit ? '#a62a50' : '#6f1731';
      c.fill();
    }
    // tie-back + hem shadow
    stroke(c, (cc) => { const ex = side < 0 ? x0 + w - 8 : x0 + 8; cc.moveTo(ex - 20, 760); cc.lineTo(ex + 20, 760); }, 12, '#e0b04a');
    // valance
    fill(c, (cc) => { cc.moveTo(-300, 40); cc.lineTo(1400, 40); cc.lineTo(1400, 150); for (let x = 1400; x >= -300; x -= 110) { cc.quadraticCurveTo(x - 55, 190 + Math.sin(t * 1.2 + x) * 3, x - 110, 150); } cc.closePath(); }, '#7d1b38');
    stroke(c, (cc) => { for (let x = 1400; x >= -300; x -= 110) { cc.moveTo(x, 150); cc.quadraticCurveTo(x - 55, 190 + Math.sin(t * 1.2 + x) * 3, x - 110, 150); } }, 5);
  }

  // ───────── action layer: floor + props that characters can use ─────────
  drawStage(c: Ctx) {
    const t = this.t;
    R.flat = null;
    R.level = 1;
    // floor boards in perspective
    const top = 1236, front = 1562;
    fill(c, (cc) => { cc.moveTo(-300, top); cc.lineTo(1380, top); cc.lineTo(1380, front); cc.lineTo(-300, front); cc.closePath(); }, '#6e4130');
    c.save();
    c.beginPath(); c.rect(-300, top, 1680, front - top); c.clip();
    // light pool: two hard cel bands
    c.fillStyle = '#9a5e3a';
    c.beginPath(); c.ellipse(POOL.x, 1430, POOL.rx * 1.12, 150, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c98648';
    c.beginPath(); c.ellipse(POOL.x, 1430, POOL.rx * 0.82, 112, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e2a55e';
    c.beginPath(); c.ellipse(POOL.x - 30, 1430, POOL.rx * 0.5, 74, 0, 0, Math.PI * 2); c.fill();
    // door light spill on the floor
    const op = clamp(this.door.a, 0, 1);
    if (op > 0.02) {
      c.fillStyle = rgba('#ffe7a4', 0.42 * op);
      c.beginPath(); c.moveTo(106, top); c.lineTo(230, top); c.lineTo(230 + 260 * op, top + 150); c.lineTo(60, top + 120); c.closePath(); c.fill();
    }
    // plank lines converge toward the back
    c.strokeStyle = 'rgba(30,12,20,0.55)';
    c.lineWidth = 3;
    for (let i = -14; i <= 14; i++) {
      c.beginPath();
      c.moveTo(540 + i * 62, top);
      c.lineTo(540 + i * 150, front);
      c.stroke();
    }
    for (const y of [1264, 1296, 1336, 1388, 1452, 1528]) { c.beginPath(); c.moveTo(-300, y); c.lineTo(1380, y); c.stroke(); }
    // tape mark for the comic
    stroke(c, (cc) => { cc.moveTo(512, 1448); cc.lineTo(568, 1448); cc.moveTo(540, 1436); cc.lineTo(540, 1460); }, 5, '#f2d34a');
    c.restore();
    // stage lip + chasing footlights
    fill(c, (cc) => cc.rect(-300, front, 1680, 90), '#2a1620');
    fill(c, (cc) => cc.rect(-300, front, 1680, 10), '#a56a3c');
    stroke(c, (cc) => { cc.moveTo(-300, front); cc.lineTo(1380, front); }, 5);
    for (let i = 0; i < 18; i++) {
      const on = ((Math.floor(t * 4) + i) % 3 === 0 ? 1 : 0.28) * (this.frontLights + 1) * 0.6 + (this.laugh > 0.5 ? 0.3 : 0);
      c.globalAlpha = clamp(on, 0.2, 1);
      fill(c, (cc) => ell(cc, 20 + i * 62, front + 44, 12, 12), '#ffd36b');
      c.globalAlpha = 1;
    }
    this.drawDoorBack(c);
    // props
    this.drawStand(c);
    this.drawStool(c, 205, 1395);
    this.drawFan(c, 990, 1370);
  }

  /** mic stand (the mic lives in the clip until the comic grabs it) */
  micClipPos(): [number, number] {
    return [470 + this.stand.x * 16, GY - 345];
  }
  drawStand(c: Ctx) {
    const sw = this.stand.x * 16;
    const bx = 470;
    cel(c, (cc) => ell(cc, bx, GY - 4, 40, 11), '#2a2a34', '#15151c', 4, 4);
    c.beginPath(); c.ellipse(bx, GY + 4, 52, 10, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(11,6,32,.5)'; c.fill();
    c.save();
    c.translate(bx, GY - 8);
    c.rotate(this.stand.x * 0.08);
    limb(c, [[0, 0], [0, -318]], [6.5, 5], '#9aa2b4', '#5f6678', 3);
    cel(c, (cc) => rrect(cc, -9, -337, 18, 26, 6), '#2a2a34', '#15151c', 3, 4);
    c.restore();
    void sw;
    if (this.micOnStand) {
      const [mx, my] = this.micClipPos();
      c.save();
      c.translate(mx, my + 6);
      c.rotate(this.stand.x * 0.1);
      limb(c, [[0, 24], [0, -60]], [10.5, 12], '#34343f', '#1d1d26', 4);
      cel(c, (cc) => ell(cc, 0, -84, 25, 25), '#cfd5df', '#8e97a8', 8);
      fill(c, (cc) => ell(cc, -8, -93, 5, 3.2, -0.6), '#ffffff');
      c.restore();
    }
  }

  private drawStool(c: Ctx, x: number, y: number) {
    c.beginPath(); c.ellipse(x, y + 8, 56, 12, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(11,6,32,.5)'; c.fill();
    for (const s of [-1, 0, 1]) limb(c, [[x + s * 26, y - 118], [x + s * 40, y + 6]], [5, 5], '#2a2a34', '#15151c', 3);
    cel(c, (cc) => ell(cc, x, y - 124, 44, 12), '#a2513a', '#6e3324', 5, 5);
    // water glass: ripples when the room shakes
    const gx = x + 8, gy = y - 134;
    cel(c, (cc) => { cc.moveTo(gx - 13, gy - 42); cc.lineTo(gx + 13, gy - 42); cc.lineTo(gx + 10, gy); cc.lineTo(gx - 10, gy); cc.closePath(); }, '#d6efff', '#9bc3dd', 4, 4);
    const rip = this.glass.x;
    fill(c, (cc) => { cc.moveTo(gx - 11, gy - 28 + rip * 0.1); cc.quadraticCurveTo(gx, gy - 33 - rip * 0.25, gx + 11, gy - 28 - rip * 0.1); cc.lineTo(gx + 9, gy - 2); cc.lineTo(gx - 9, gy - 2); cc.closePath(); }, '#69b8ee');
    // towel
    fill(c, (cc) => { cc.moveTo(x - 38, y - 124); cc.quadraticCurveTo(x - 50, y - 90, x - 34, y - 70); cc.lineTo(x - 18, y - 74); cc.quadraticCurveTo(x - 26, y - 100, x - 14, y - 122); cc.closePath(); }, '#e8e1ff');
    stroke(c, (cc) => { cc.moveTo(x - 38, y - 124); cc.quadraticCurveTo(x - 50, y - 90, x - 34, y - 70); cc.lineTo(x - 18, y - 74); cc.quadraticCurveTo(x - 26, y - 100, x - 14, y - 122); }, 4);
  }

  /** oscillating pedestal fan: blades spin, head sweeps, ribbon streams with the breeze (toward the left) */
  private drawFan(c: Ctx, x: number, y: number) {
    const t = this.t;
    c.beginPath(); c.ellipse(x, y + 10, 52, 12, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(11,6,32,.5)'; c.fill();
    cel(c, (cc) => ell(cc, x, y + 4, 40, 10), '#3b3b4a', '#20202c', 4, 4);
    limb(c, [[x, y], [x, y - 190]], [6, 5], '#9aa2b4', '#5f6678', 3);
    const hx = x - 12, hy = y - 214;
    const sweep = this.fanOsc;
    const wx = 52 * (0.55 + 0.45 * Math.cos(sweep * 0.9));
    cel(c, (cc) => ell(cc, hx + 30, hy, 18, 22), '#3b3b4a', '#20202c', 4, 4);
    c.save();
    c.translate(hx - sweep * 6, hy);
    c.scale(wx / 52, 1);
    c.beginPath(); c.ellipse(0, 0, 52, 52, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(120,150,190,0.16)'; c.fill();
    const ang = t * 28;
    for (let b = 0; b < 3; b++) {
      const a = ang + (b * Math.PI * 2) / 3;
      c.save();
      c.rotate(a);
      c.globalAlpha = 0.4;
      fill(c, (cc) => { cc.moveTo(0, 0); cc.quadraticCurveTo(14, -30, 4, -48); cc.quadraticCurveTo(-18, -30, 0, 0); cc.closePath(); }, '#cfd7e8');
      c.globalAlpha = 1;
      c.restore();
    }
    stroke(c, (cc) => { ell(cc, 0, 0, 52, 52); ell(cc, 0, 0, 30, 30); ell(cc, 0, 0, 10, 10); cc.moveTo(-52, 0); cc.lineTo(52, 0); cc.moveTo(0, -52); cc.lineTo(0, 52); }, 3, '#8a92a8');
    c.restore();
    fill(c, (cc) => ell(cc, hx - sweep * 6, hy, 9, 9), '#e0383f');
    // ribbon streamer (streams left, the direction the fan blows)
    stroke(c, (cc) => {
      cc.moveTo(hx - sweep * 6 - 26 * (wx / 52), hy - 40);
      for (let i = 1; i <= 8; i++) cc.lineTo(hx - sweep * 6 - 26 * (wx / 52) - i * 15, hy - 40 + Math.sin(t * 9 - i * 0.9) * 7 * (i / 4) + i * 1.5);
    }, 6, '#ff5fa8');
  }

  /** beams, haze, dust, moths — drawn over the performer, in the action layer */
  drawAir(c: Ctx) {
    const t = this.t;
    const flick = 0.9 + 0.1 * Math.sin(t * 41);
    // key spot: two flat translucent cones (one declared light, upper camera-left)
    c.fillStyle = `rgba(255,232,170,${0.075 * this.lightMul * flick})`;
    c.beginPath(); c.moveTo(210, -200); c.lineTo(330, -200); c.lineTo(960, 1455); c.lineTo(120, 1455); c.closePath(); c.fill();
    c.fillStyle = `rgba(255,236,190,${0.07 * this.lightMul})`;
    c.beginPath(); c.moveTo(240, -200); c.lineTo(310, -200); c.lineTo(760, 1450); c.lineTo(300, 1450); c.closePath(); c.fill();
    // coloured back-lights sweep slowly
    const sa = Math.sin(t * 0.5) * 90;
    c.fillStyle = 'rgba(255,95,168,0.05)';
    c.beginPath(); c.moveTo(470, 110); c.lineTo(500, 110); c.lineTo(700 + sa, 1300); c.lineTo(420 + sa, 1300); c.closePath(); c.fill();
    c.fillStyle = 'rgba(55,232,255,0.05)';
    c.beginPath(); c.moveTo(670, 110); c.lineTo(700, 110); c.lineTo(520 - sa, 1300); c.lineTo(250 - sa, 1300); c.closePath(); c.fill();
    // haze drifting left
    for (const h of this.haze) {
      c.fillStyle = 'rgba(190,170,230,0.045)';
      c.beginPath(); c.ellipse(h.x, h.y, h.r, h.r * 0.28, 0, 0, Math.PI * 2); c.fill();
    }
    // dust in the beam sparkles
    for (const p of this.dust) {
      const inBeam = p.x > 160 + (p.y / 1450) * 380 && p.x < 380 + (p.y / 1450) * 560;
      c.globalAlpha = (inBeam ? 0.8 : 0.22) * (0.5 + 0.5 * Math.sin(t * 3 + p.p));
      c.fillStyle = '#fff3c9';
      c.beginPath(); c.arc(p.x, p.y, p.s, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
    // moths orbit the key lamp
    for (const m of this.moths) {
      const a = t * m.s + m.a;
      const mx = 290 + Math.cos(a) * m.r + Math.sin(t * 1.3) * 12, my = 150 + Math.sin(a * 1.3) * m.r * 0.6;
      const w = Math.sin(t * 38 + m.a) * 5;
      fill(c, (cc) => { ell(cc, mx - 4, my - w, 5, 3, -0.4); ell(cc, mx + 4, my - w, 5, 3, 0.4); }, '#e9dcc0');
      fill(c, (cc) => ell(cc, mx, my + 1, 1.8, 4), '#3a2a2a');
    }
  }

  // ───────── foreground layer: the audience from behind, candles, ceiling fan ─────────
  drawForeground(c: Ctx) {
    const t = this.t;
    R.flat = null;
    R.level = 1;
    // table edge + candle
    fill(c, (cc) => cc.rect(-400, 1740, 1900, 600), '#150d22');
    for (const [i, p] of this.crowd.entries()) this.drawPerson(c, p, i);
    // candle in the corner, flame leans in the breeze (left) and flickers
    const cx = 960, cy = 1740;
    c.fillStyle = 'rgba(255,190,90,0.1)';
    c.beginPath(); c.ellipse(cx, cy - 20, 130 + Math.sin(t * 12) * 4, 100, 0, 0, Math.PI * 2); c.fill();
    cel(c, (cc) => rrect(cc, cx - 14, cy, 28, 70, 5), '#f4ead0', '#cbbd98', 4, 4);
    const fl = Math.sin(t * 13) * 3 + Math.sin(t * 7.3) * 2;
    fill(c, (cc) => { cc.moveTo(cx - 8, cy); cc.quadraticCurveTo(cx - 12 - this.gust * 8 + fl, cy - 24, cx - 8 - this.gust * 12 + fl, cy - 44); cc.quadraticCurveTo(cx + 12, cy - 22, cx + 8, cy); cc.closePath(); }, '#ffb12e');
    fill(c, (cc) => ell(cc, cx - 1 - this.gust * 3, cy - 10, 4, 9), '#fff2a8');
    // ceiling fan (top right, closest to camera) — wobbles, blades blur when fast
    this.drawCeilingFan(c, 900, -30);
    // hanging festoon bulbs (swing from visible points)
    for (let i = 0; i < 7; i++) {
      const x = -60 + i * 190, sag = 60 + Math.sin(i * 1.7) * 14;
      stroke(c, (cc) => { cc.moveTo(x, -60); cc.quadraticCurveTo(x + 95 + this.bar.x * 20, sag + 40, x + 190, -60); }, 3, '#0d0a14');
      const bx = x + 95 + this.bar.x * 20, by = sag + 48 + Math.sin(t * 1.1 + i) * 2;
      c.fillStyle = 'rgba(255,215,120,0.16)';
      c.beginPath(); c.arc(bx, by + 10, 32 + Math.sin(t * 5 + i) * 2, 0, Math.PI * 2); c.fill();
      fill(c, (cc) => ell(cc, bx, by + 8, 9, 12), (i + Math.floor(t * 2)) % 7 === 0 && this.flicker > 0.1 ? '#8a7a4a' : '#ffe08a');
    }
  }

  private drawCeilingFan(c: Ctx, x: number, y: number) {
    const t = this.t;
    c.save();
    c.translate(x, y);
    c.scale(1, 0.34);
    c.rotate(0.02 * Math.sin(t * 2));
    const spin = t * 7.5;
    for (let b = 0; b < 4; b++) {
      for (let g = 0; g < 3; g++) {
        c.save();
        c.rotate(spin - g * 0.22 + (b * Math.PI) / 2);
        c.globalAlpha = g === 0 ? 0.92 : 0.22;
        fill(c, (cc) => { cc.moveTo(0, -16); cc.quadraticCurveTo(70, -48, 250, -40); cc.lineTo(250, 40); cc.quadraticCurveTo(70, 44, 0, 16); cc.closePath(); }, '#1d1426');
        c.restore();
      }
    }
    c.globalAlpha = 1;
    fill(c, (cc) => ell(cc, 0, 0, 34, 34), '#2c2038');
    stroke(c, (cc) => ell(cc, 0, 0, 34, 34), 5);
    c.restore();
    stroke(c, (cc) => { cc.moveTo(x, y); cc.lineTo(x, -300); }, 8, '#0f0b16');
  }

  private drawPerson(c: Ctx, p: Person, i: number) {
    const t = this.t;
    const lau = clamp(this.laugh, 0, 1.4);
    const bounce = Math.sin(t * (11 + i) + p.ph) * lau * 9 + Math.sin(t * 0.9 + p.ph) * 2.2;
    const sway = noise(t * 0.35, p.ph) * 7;
    const gasp = this.gasp * (8 + (i % 3) * 5);
    const lift = bounce - gasp;
    const tilt = -lau * 0.14 * Math.sin(t * 5 + p.ph) + noise(t * 0.4, p.ph + 2) * 0.06;
    const s = p.s;
    const dark = '#0b0618';
    const shirt = mix(p.shirt, dark, 0.42), skin = mix(p.skin, dark, 0.52), hair = mix(p.hair, dark, 0.35);
    const x = p.x + sway * 0.4, y = p.y + lift * 0.6;
    // rim light from the stage (key light is upper-left): warm edge on the stage-facing top + left
    const rim = 'rgba(255,200,130,0.55)';
    // shoulders
    const sh = (cc: Ctx) => { cc.moveTo(x - 150 * s, y + 140); cc.quadraticCurveTo(x - 160 * s, y - 20 * s, x - 70 * s, y - 40 * s); cc.quadraticCurveTo(x, y - 62 * s, x + 70 * s, y - 40 * s); cc.quadraticCurveTo(x + 160 * s, y - 20 * s, x + 150 * s, y + 140); cc.closePath(); };
    fill(c, sh, shirt);
    stroke(c, (cc) => { cc.moveTo(x - 150 * s, y + 20); cc.quadraticCurveTo(x - 156 * s, y - 20 * s, x - 70 * s, y - 40 * s); cc.quadraticCurveTo(x, y - 62 * s, x + 40 * s, y - 52 * s); }, 4, rim);
    // arms up for applause / phone
    if (this.applause > 0.15 && i % 2 === 0) {
      const cl = Math.sin(t * 13 + p.ph) * 0.5 + 0.5;
      for (const sd of [-1, 1]) {
        limb(c, [[x + sd * 120 * s, y + 20], [x + sd * 110 * s, y - 90 * s], [x + sd * (14 + cl * 26) * s, y - 150 * s - 20]], [20 * s, 17 * s, 14 * s], shirt, mix(shirt, dark, 0.5), 5);
        fill(c, (cc) => ell(cc, x + sd * (10 + cl * 26) * s, y - 160 * s - 24, 17 * s, 17 * s), skin);
      }
    }
    if (i === 3) {
      // phone filming — screen glow flickers
      const px = x + 90 * s, py = y - 170 * s - 24;
      limb(c, [[x + 110 * s, y + 10], [x + 120 * s, y - 80 * s], [px, py + 30]], [18 * s, 15 * s, 13 * s], shirt, mix(shirt, dark, 0.5), 5);
      cel(c, (cc) => rrect(cc, px - 20, py - 40, 40, 70, 6), '#16161e', '#0b0b10', 4, 4);
      fill(c, (cc) => rrect(cc, px - 16, py - 36, 32, 60, 4), '#9fe0ff');
      c.fillStyle = `rgba(160,225,255,${0.14 + 0.05 * Math.sin(t * 7)})`;
      c.beginPath(); c.arc(px, py - 10, 80, 0, Math.PI * 2); c.fill();
    }
    // neck + head
    const hx = x + sway + Math.sin(tilt) * -30, hy = y - 118 * s - gasp * 0.4 + bounce * 0.4;
    c.save();
    c.translate(hx, hy);
    c.rotate(tilt);
    fill(c, (cc) => rrect(cc, -22 * s, 40 * s, 44 * s, 60 * s, 14), skin);
    // ears
    fill(c, (cc) => { ell(cc, -66 * s, 6 * s, 12 * s, 20 * s); ell(cc, 66 * s, 6 * s, 12 * s, 20 * s); }, skin);
    fill(c, (cc) => ell(cc, 0, 0, 66 * s, 74 * s), hair);
    // hair variety
    if (p.kind === 1) fill(c, (cc) => { ell(cc, -58 * s, 54 * s, 28 * s, 60 * s); ell(cc, 58 * s, 54 * s, 28 * s, 60 * s); }, hair);
    if (p.kind === 2) fill(c, (cc) => ell(cc, 0, -74 * s, 30 * s, 30 * s), hair); // bun
    if (p.kind === 3) fill(c, (cc) => { for (let k = 0; k < 7; k++) { const a = Math.PI * (1.05 + k * 0.15); ell(cc, Math.cos(a) * 62 * s, Math.sin(a) * 62 * s, 26 * s, 26 * s); } }, hair);
    if (p.kind === 4) { fill(c, (cc) => ell(cc, 0, -30 * s, 70 * s, 50 * s), '#2f7fd6'); fill(c, (cc) => ell(cc, -30 * s, -4 * s, 52 * s, 10 * s), '#2563b3'); }
    stroke(c, (cc) => { cc.moveTo(-62 * s, -36 * s); cc.quadraticCurveTo(-30 * s, -76 * s, 20 * s, -72 * s); }, 4, rim);
    c.restore();
  }
}
void T;
void sat;
