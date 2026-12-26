// The comedy-club world: parallax layers, living props, audience, waiter, camera, lighting.
import { Actor, HERO, WAITER, type ActorEvent } from './actor';
import { C, INK, Spring, TAU, approach, circle, clamp, drawHand, ik2, lerp, limb, mix, rng, smooth, style, type Ctx, type V2 } from './core';
import { NEUTRAL, drawHead, faceOf, type Face, type HeadSpec } from './face';
import { FONT, SH, SW, drawScreenScene, type ScreenScene } from './screenfx';

export const W = 1080;
export const H = 1920;
export const FLOOR = 1360;
export const BACK_FLOOR = 1236;
export const LAMP_X = -160; // main light = stage spot, upper-left, off-frame

type CanvasLike = { width: number; height: number; getContext: (t: '2d') => unknown };
export const env: { makeCanvas: (w: number, h: number) => CanvasLike } = {
  makeCanvas: (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c as unknown as CanvasLike;
  },
};

// ------------------------------------------------------------- seated audience member
interface ExtraSpec { head: HeadSpec; shirt: string; seed: number; turn: number; x: number }
type ArmG = 'rest' | 'drink' | 'clap' | 'cover' | 'slap' | 'belly' | 'chin' | 'point';
const EG: Record<ArmG, V2> = {
  rest: [44, 96], drink: [-34, -78], clap: [-20, 18], cover: [-30, -92], slap: [54, 100], belly: [-22, 46], chin: [-40, -100], point: [140, -40],
};

class Extra {
  face: Face = { ...NEUTRAL };
  faceT: Face = { ...NEUTRAL };
  rate = 10;
  bob = new Spring(0, 200, 9);
  lean = new Spring(0, 90, 9);
  turn: Spring;
  tilt = new Spring(0, 100, 10);
  blinkT = -1;
  nextBlink: number;
  g: ArmG = 'rest';
  tx = [new Spring(44, 200, 18), new Spring(44, 200, 18)];
  ty = [new Spring(96, 200, 18), new Spring(96, 200, 18)];
  timer = 0;
  laughUntil = 0;
  nextBounce = 0;
  nextDrink: number;
  drinkUntil = 0;
  watchUp = 0;
  hasPhone = false;
  t = 0;
  mode = 'idle';
  constructor(public s: ExtraSpec, public y: number, public sc: number) {
    this.turn = new Spring(s.turn, 90, 12);
    this.nextBlink = 1 + (s.seed % 4);
    this.nextDrink = 4 + s.seed * 3;
  }
  react(kind: string, k = 1, dur = 1.5) {
    const now = this.t;
    this.mode = kind;
    this.timer = now + dur;
    switch (kind) {
      case 'laugh':
        this.faceT = faceOf(this.s.seed % 2 ? 'laugh' : 'joy', k);
        this.rate = 16;
        this.laughUntil = now + dur;
        this.g = this.s.seed % 3 === 0 ? 'slap' : this.s.seed % 3 === 1 ? 'belly' : 'cover';
        break;
      case 'chuckle':
        this.faceT = faceOf('grin', 0.8 * k);
        this.rate = 12;
        this.laughUntil = now + dur * 0.5;
        this.bob.kick(60);
        break;
      case 'gasp':
        this.faceT = faceOf('shock', k);
        this.rate = 28;
        this.g = 'cover';
        this.lean.kick(-1.4);
        break;
      case 'wince':
        this.faceT = faceOf('disgust', 0.8 * k);
        this.rate = 18;
        break;
      case 'bored':
        this.faceT = faceOf('bored');
        this.g = 'chin';
        this.rate = 6;
        break;
      case 'clap':
        this.faceT = faceOf('joy', 0.8);
        this.g = 'clap';
        this.rate = 12;
        break;
      case 'think':
        this.faceT = faceOf('thinking', 0.9);
        this.g = 'chin';
        break;
      case 'ooh':
        this.faceT = faceOf('suspicious', 0.8);
        this.rate = 14;
        break;
      case 'pointwatch':
        this.faceT = faceOf('excited', 0.6);
        this.g = 'point';
        break;
      default:
        this.faceT = faceOf('neutral');
        this.g = 'rest';
    }
  }
  update(dt: number, t: number) {
    this.t = t;
    if (this.timer && t > this.timer) {
      // decay to a lingering smile / neutral – emotions cool down gradually
      if (this.mode === 'laugh') { this.faceT = faceOf('grin', 0.6); this.rate = 3; this.mode = 'afterglow'; this.timer = t + 2.4; this.g = 'rest'; }
      else { this.faceT = faceOf('neutral'); this.rate = 3; this.g = 'rest'; this.mode = 'idle'; this.timer = 0; }
    }
    if (t < this.laughUntil && t > this.nextBounce) {
      this.nextBounce = t + 0.16 + ((this.s.seed * 37.7) % 0.07);
      this.bob.kick(-90);
      this.lean.kick(0.35 * (this.s.seed % 2 ? 1 : -1));
    }
    // drinking when idle
    if (this.mode === 'idle' && t > this.nextDrink) { this.g = 'drink'; this.drinkUntil = t + 1.6; this.nextDrink = t + 9 + (this.s.seed % 4) * 2; }
    if (this.g === 'drink' && t > this.drinkUntil && this.mode === 'idle') this.g = 'rest';
    this.bob.step(0, dt);
    this.lean.step(0, dt);
    this.tilt.step(-0.11 * this.watchUp, dt);
    this.turn.step(this.s.turn * (1 + 0.2 * this.watchUp), dt);
    const f = this.face;
    (Object.keys(f) as (keyof Face)[]).forEach((k) => (f[k] = approach(f[k], this.faceT[k], this.rate, dt)));
    this.nextBlink -= dt;
    if (this.nextBlink < 0 && this.blinkT < 0) { this.blinkT = 0; this.nextBlink = 2.2 + ((this.s.seed * 13.7 + t * 3.1) % 1.8); }
    if (this.blinkT >= 0) { this.blinkT += dt; if (this.blinkT > 0.13) this.blinkT = -1; }
    for (let i = 0; i < 2; i++) {
      let [gx, gy] = EG[this.g];
      if (this.g === 'clap') { gx += (i ? 1 : -1) * 0 + Math.sin(t * 16) * 22 * (i ? 1 : -1) * -1; }
      if (this.g === 'slap') gy += Math.abs(Math.sin(t * 10 + i)) * -26;
      if (this.g === 'drink' && i === 0) { gx = EG.rest[0]; gy = EG.rest[1]; }
      if (this.g === 'drink' && i === 1) { gx = 34; gy = -78 + 10; }
      if (this.g === 'cover' && i === 0) { gx = -EG.rest[0] * -1; gy = EG.rest[1]; }
      if (this.g === 'point' && i === 0) { gx = 44; gy = 96; }
      if (this.g === 'chin' && i === 1) { gx = 44; gy = 96; }
      if (this.g === 'belly' && i === 1) { gx = 44; gy = 96; }
      const sx = i ? -1 : 1; // arm i: 0 = left (screen), side = -1
      void sx;
      const side = i === 0 ? -1 : 1;
      this.tx[i].step(side * gx * (this.g === 'rest' || (this.g === 'drink' && i === 0) || (this.g === 'cover' && i === 0) ? 1 : 1), dt);
      this.ty[i].step(gy, dt);
    }
  }
  draw(ctx: Ctx, x: number, tt: number, lightAmt: number) {
    const s = this.sc;
    const sp = this.s;
    style.tintAmt = lightAmt;
    ctx.save();
    ctx.translate(x, this.y + this.bob.x * 0.2);
    ctx.scale(s, s);
    ctx.rotate(this.lean.x * 0.03);
    const R = 105;
    const bt = this.blinkT;
    const bl = bt < 0 ? 0 : bt < 0.035 ? bt / 0.035 : bt < 0.085 ? 1 : Math.max(0, 1 - (bt - 0.085) / 0.05);
    // torso
    ctx.beginPath();
    ctx.roundRect(-60, -162 + this.bob.x * 0.3, 120, 176, 30);
    ctx.fillStyle = C(sp.shirt);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = C(INK);
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.rect(14, -170, 60, 200);
    ctx.fillStyle = C(mix(sp.shirt, '#000000', 0.28));
    ctx.fill();
    ctx.restore();
    // arms
    const shy = -132 + this.bob.x * 0.3;
    const sh: V2[] = [[-52, shy], [52, shy]];
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const tg: V2 = [sh[i][0] + this.tx[i].x, sh[i][1] + this.ty[i].x];
      const { mid, end } = ik2(sh[i][0], sh[i][1], tg[0], tg[1], 78, 74, (m) => m[1] + side * (m[0] - sh[i][0]) * 0.5);
      limb(ctx, [sh[i], mid, end], 30, sp.shirt, mix(sp.shirt, '#000000', 0.28), 5);
      const ang = Math.atan2(end[1] - mid[1], end[0] - mid[0]);
      drawHand(ctx, end[0], end[1], ang, { n: this.g === 'clap' || this.g === 'cover' ? 4 : 0, thumb: false }, side, sp.head.skin, sp.head.skinSh, 1.15);
      if (this.g === 'drink' && i === 1) {
        ctx.fillStyle = C('#cfeffc');
        ctx.fillRect(end[0] - 14, end[1] - 34, 28, 40);
        ctx.strokeStyle = C(INK);
        ctx.lineWidth = 4;
        ctx.strokeRect(end[0] - 14, end[1] - 34, 28, 40);
      }
    }
    // neck + head
    limb(ctx, [[0, -150 + this.bob.x * 0.3], [0, -176 + this.bob.x * 0.3]], 44, sp.head.skinSh, sp.head.skinSh, 5);
    const f = { ...this.face };
    f.eyeL *= 1 - bl;
    f.eyeR *= 1 - bl;
    f.pupY = clamp(f.pupY - 0.55 * this.watchUp, -1, 1);
    drawHead(ctx, sp.head, f, { x: 0, y: -176 - R + this.bob.x * 0.5, r: R, rot: this.tilt.x + this.lean.x * 0.02, turn: this.turn.x, t: tt });
    ctx.restore();
    style.tintAmt = 0;
  }
}

class Back {
  bob = new Spring(0, 220, 10);
  turn = new Spring(0, 80, 10);
  lean = new Spring(0, 80, 9);
  laughUntil = 0;
  nextBounce = 0;
  phone = false;
  constructor(public x: number, public y: number, public r: number, public head: HeadSpec, public shirt: string, public seed: number) {}
  update(dt: number, t: number) {
    if (t < this.laughUntil && t > this.nextBounce) {
      this.nextBounce = t + 0.15 + ((this.seed * 17.3) % 0.08);
      this.bob.kick(-130);
      this.lean.kick(0.3 * (this.seed % 2 ? 1 : -1));
    }
    this.bob.step(0, dt);
    this.lean.step(0, dt);
    // occasional head turn to a neighbour
    const tt = t * 0.3 + this.seed * 7.1;
    this.turn.step(Math.sin(tt) > 0.93 ? 0.5 * (this.seed % 2 ? 1 : -1) : 0, dt);
  }
  draw(ctx: Ctx, x: number, t: number, level: number) {
    style.tintAmt = 0.46;
    ctx.save();
    ctx.translate(x, this.y + this.bob.x * 0.25);
    ctx.rotate(this.lean.x * 0.03);
    const r = this.r;
    ctx.beginPath();
    ctx.roundRect(-r * 1.5, 0, r * 3, 400, r * 0.8);
    ctx.fillStyle = C(this.shirt);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = C(INK);
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = C(mix(this.shirt, '#000', 0.3));
    ctx.fillRect(r * 0.4, -10, r * 2, 420);
    ctx.restore();
    // rim light on the side facing the stage spot (left)
    ctx.beginPath();
    ctx.moveTo(-r * 1.45, r * 0.8);
    ctx.quadraticCurveTo(-r * 1.45, 6, -r * 0.7, 3);
    ctx.strokeStyle = '#ffe9b8';
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.55 * level;
    ctx.stroke();
    ctx.globalAlpha = 1;
    drawHead(ctx, this.head, NEUTRAL, { x: 0, y: -r * 0.55, r, rot: this.turn.x * 0.15, turn: 0, back: true });
    if (this.phone) {
      ctx.fillStyle = '#bfe9ff';
      ctx.fillRect(r * 0.4, -r * 1.6, 34, 56);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.strokeRect(r * 0.4, -r * 1.6, 34, 56);
      ctx.fillStyle = 'rgba(160,220,255,0.16)';
      ctx.beginPath();
      ctx.arc(r * 0.4 + 17, -r * 1.2, 60 + Math.sin(t * 5) * 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    style.tintAmt = 0;
  }
}

interface Puff { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number }

export class Stage {
  t = 0;
  hero: Actor;
  waiter: Actor;
  extras: Extra[];
  backs: Back[];
  cam = { x: new Spring(0, 26, 9), zoom: new Spring(1, 34, 10), cy: new Spring(960, 34, 10), shake: 0, camLock: false, followX: true };
  spot = new Spring(540, 16, 8);
  spotLevel = 0;
  spotTarget = 1;
  fade = 1;
  fadeTarget = 0;
  fadeRate = 1.2;
  wind = 0.3;
  gust = 0;
  scene: ScreenScene = 'standby';
  prevScene: ScreenScene = 'standby';
  sceneT0 = 0;
  sceneSwitch = -10;
  puffs: Puff[] = [];
  motes: { x: number; y: number; z: number; s: number }[] = [];
  lamps = [new Spring(0, 14, 0.7), new Spring(0, 12, 0.6)];
  picture = new Spring(0, 30, 1.2);
  glass = new Spring(0, 160, 4);
  plant = new Spring(0, 40, 2.2);
  door = new Spring(0, 30, 7);
  doorTarget = 0;
  doorWasOpen = false;
  fanSpeed = 5.2;
  fanAngle = 0;
  neonFlick = 0;
  nextFlick = 4;
  lightFlash = 0;
  rain: { x: number; y: number; v: number; l: number }[] = [];
  drips: { x: number; y: number; v: number; w: number }[] = [];
  splashes: { x: number; life: number }[] = [];
  sfx?: (name: string, k: number) => void;
  waiterOn = false;
  curtain = new Spring(0, 30, 2);
  r = rng(7);
  shadowCv: CanvasLike | null = null;
  dim = 1;
  bright = 0;

  constructor() {
    this.hero = new Actor(HERO, -220, FLOOR, 3);
    this.hero.turnIdle = 0;
    this.waiter = new Actor(WAITER, 1010, BACK_FLOOR + 22, 9);
    this.waiter.prop = 'tray';
    this.waiter.micHolder = null;
    this.waiter.emote('neutral');
    const sp = (hair: string, hi: string, st: HeadSpec['style'], skin: string, sh: string, extra: Partial<HeadSpec> = {}): HeadSpec => ({ skin, skinSh: sh, hair, hairHi: hi, style: st, brow: '#1a1210', ...extra });
    this.extras = [
      new Extra({ head: sp('#2b1a12', '#5a3c2a', 'hijab', '#c98a5a', '#a8683f', { cap: '#7a3b8c' }), shirt: '#e0527a', seed: 1, turn: 0.55, x: 95 }, 1296, 0.62),
      new Extra({ head: sp('#8a8a92', '#cfcfd8', 'bald', '#b5764a', '#935a35', { mustache: true }), shirt: '#4a8a3a', seed: 2, turn: 0.5, x: 245 }, 1296, 0.62),
      new Extra({ head: sp('#1a1a22', '#44444f', 'cap', '#d3a074', '#b27c52', { cap: '#2f6fd0' }), shirt: '#d0a02f', seed: 3, turn: -0.5, x: 850 }, 1296, 0.62),
      new Extra({ head: sp('#1c140f', '#4a3626', 'long', '#a96d44', '#875029'), shirt: '#2fa0a0', seed: 4, turn: -0.55, x: 990 }, 1296, 0.62),
    ];
    const bk = (x: number, y: number, r: number, hair: string, hi: string, st: HeadSpec['style'], shirt: string, seed: number, cap?: string) =>
      new Back(x, y, r, { skin: '#b57a50', skinSh: '#8f5a37', hair, hairHi: hi, style: st, brow: '#111', cap }, shirt, seed);
    this.backs = [
      bk(60, 1650, 80, '#2a1c14', '#5a4030', 'long', '#3a4a7a', 1),
      bk(235, 1672, 76, '#b5764a', '#d09468', 'bald', '#7a3a4a', 2),
      bk(410, 1640, 82, '#1c1a30', '#44447a', 'quiff', '#2a6a5a', 3),
      bk(585, 1668, 78, '#7a3b8c', '#9a5bac', 'hijab', '#4a4a6a', 4, '#7a3b8c'),
      bk(760, 1646, 82, '#2f6fd0', '#4f8ff0', 'cap', '#8a6a2a', 5, '#2f6fd0'),
      bk(930, 1670, 78, '#1c140f', '#4a3626', 'bun', '#5a3a6a', 6),
      bk(1060, 1650, 82, '#9a9aa4', '#cfcfd8', 'bald', '#2f5f8a', 7),
    ];
    this.backs[4].phone = true;
    const rr = rng(11);
    for (let i = 0; i < 70; i++) this.motes.push({ x: rr() * W, y: rr() * 1400, z: 0.4 + rr() * 0.8, s: rr() * 10 });
    for (let i = 0; i < 26; i++) this.rain.push({ x: rr() * 170, y: rr() * 370, v: 260 + rr() * 140, l: 18 + rr() * 22 });
    for (let i = 0; i < 7; i++) this.drips.push({ x: 8 + rr() * 150, y: rr() * 360, v: 20 + rr() * 30, w: rr() * 6 });
    this.hero.ev = (e) => this.onEvent(e, 1);
    this.waiter.ev = (e) => this.onEvent(e, 0.4);
    this.hero.windPush = this.wind;
  }

  // ---------------------------------------------------------------- API
  showScene(s: ScreenScene, offset = 0) {
    if (s === this.scene) return;
    this.prevScene = this.scene;
    this.scene = s;
    this.sceneT0 = this.t - offset;
    this.sceneSwitch = this.t;
  }
  crowd(kind: string, k = 1, dur = 1.6) {
    this.extras.forEach((e, i) => {
      const jitter = (i * 0.07 + (e.s.seed % 3) * 0.05) * 1000;
      setTimeout(() => e.react(kind, k, dur + i * 0.15), 0 * jitter);
    });
  }
  crowdNow(kind: string, k = 1, dur = 1.6) {
    this.extras.forEach((e, i) => {
      const startDelay = i * 0.06 + (e.s.seed % 3) * 0.04;
      this.delayed.push({ t: this.t + startDelay, f: () => e.react(kind, k, dur + i * 0.2) });
    });
    if (kind === 'laugh' || kind === 'chuckle') {
      this.backs.forEach((b, i) => {
        this.delayed.push({ t: this.t + i * 0.05, f: () => (b.laughUntil = this.t + dur * (kind === 'laugh' ? 1 : 0.5)) });
      });
    }
  }
  delayed: { t: number; f: () => void }[] = [];
  watchScreen(on: boolean) {
    this.extras.forEach((e) => (e.watchUp = on ? 1 : 0));
  }
  stomp(k = 1) {
    this.lamps.forEach((l, i) => l.kick((i ? -1 : 1) * 0.5 * k));
    this.picture.kick(0.6 * k);
    this.glass.kick(30 * k);
    this.plant.kick(0.4 * k);
    this.cam.shake = Math.max(this.cam.shake, 5 * k);
  }
  openDoor(open: boolean) {
    this.doorTarget = open ? 1 : 0;
    this.sfx?.(open ? 'creak' : 'creak', 1);
  }
  flicker() {
    this.neonFlick = 0.5;
  }
  zoom(z: number, cy = 960, k = 34, d = 10) {
    this.cam.zoom.k = k; this.cam.zoom.d = d;
    this.cam.cy.k = k; this.cam.cy.d = d;
    this.cam.zoom.x = this.cam.zoom.x;
    (this.cam as unknown as { zt: number }).zt = z;
    (this.cam as unknown as { cyt: number }).cyt = cy;
  }
  shake(k: number) {
    this.cam.shake = Math.max(this.cam.shake, k);
  }
  startWaiter() {
    this.waiterOn = true;
    this.waiter.x = 1010;
    this.waiter.floorY = BACK_FLOOR + 22;
    this.waiter.turnIdle = -0.3;
    this.openDoor(true);
    this.delayed.push({ t: this.t + 1.0, f: () => this.waiter.walkTo(300, 'walk', 0.9) });
    this.delayed.push({ t: this.t + 1.6, f: () => this.openDoor(false) });
  }
  waiterLeave() {
    this.waiter.prop = null;
    this.waiter.gesture('R', 'rest');
    this.openDoor(true);
    this.waiter.walkTo(1030, 'walk', 0.95);
    this.delayed.push({ t: this.t + 3.2, f: () => { this.openDoor(false); this.waiterOn = false; } });
  }

  private onEvent(e: ActorEvent, k: number) {
    const sc = k < 1 ? 0.5 : 1;
    if (e.type === 'step') {
      this.sfx?.('step', e.k * k);
      if (e.k > 0.5)
        for (let i = 0; i < 2; i++)
          this.puffs.push({ x: e.x, y: e.y - 2, vx: -20 + this.wind * 60 + i * 20, vy: -20 - i * 12, life: 0, max: 0.6, r: (6 + e.k * 5) * sc });
    } else if (e.type === 'land') {
      this.sfx?.('thud', 1.2);
      this.cam.shake = Math.max(this.cam.shake, 8);
      this.stomp(0.8);
      for (let i = 0; i < 10; i++) this.puffs.push({ x: e.x + (i - 5) * 12, y: e.y - 2, vx: (i - 5) * 26, vy: -20 - (i % 3) * 8, life: 0, max: 0.8, r: 12 });
    } else if (e.type === 'jump') this.sfx?.('whoosh', 1);
    else if (e.type === 'stomp') { this.stomp(0.6); this.sfx?.('thud', 0.8); }
  }

  // ---------------------------------------------------------------- simulation
  update(dt: number) {
    this.t += dt;
    const t = this.t;
    const hero = this.hero;
    hero.windPush = this.wind + this.gust;
    hero.update(dt, t);
    if (this.waiterOn || this.waiter.vx !== 0) this.waiter.update(dt, t);
    this.extras.forEach((e) => e.update(dt, t));
    this.backs.forEach((b) => b.update(dt, t));
    // delayed callbacks
    for (let i = this.delayed.length - 1; i >= 0; i--) if (t >= this.delayed[i].t) { const d = this.delayed.splice(i, 1)[0]; d.f(); }
    // gusts (rise and fall, never constant)
    this.gust = Math.max(0, Math.sin(t * 0.37) * Math.sin(t * 0.91 + 1)) * 0.45;
    // camera follows the action, never frozen
    const zt = (this.cam as unknown as { zt?: number }).zt ?? 1;
    const cyt = (this.cam as unknown as { cyt?: number }).cyt ?? 960;
    this.cam.zoom.step(zt, dt);
    this.cam.cy.step(cyt, dt);
    const range = 150 + (this.cam.zoom.x - 1) * 420;
    const target = clamp((hero.x - W / 2) * 0.9, -range, range);
    this.cam.x.step(target, dt);
    this.cam.shake = approach(this.cam.shake, 0, 6, dt);
    // spot follows the comedian (follow-spot operator lags a little)
    this.spotLevel = approach(this.spotLevel, this.spotTarget, 2.2, dt);
    this.spot.step(hero.x + 20, dt);
    const d = Math.abs(hero.x - this.spot.x);
    hero.lightAmt = (d < 260 ? 0 : d < 420 ? 0.16 : 0.3) + (1 - this.spotLevel) * 0.3;
    const wd = Math.abs(this.waiter.x - 540);
    this.waiter.lightAmt = 0.28 + (wd > 380 ? 0.08 : 0);
    // fade
    this.fade = approach(this.fade, this.fadeTarget, this.fadeRate, dt);
    // props
    this.lamps.forEach((l, i) => { l.step(0, dt); l.v += Math.sin(t * 0.8 + i) * 0.002 + this.wind * 0.0016; });
    this.picture.step(0, dt);
    this.glass.step(0, dt);
    this.plant.step(Math.sin(t * 0.9) * 0.05 + this.wind * 0.2 + this.gust * 0.5, dt);
    this.curtain.step(this.wind + this.gust, dt);
    this.door.step(this.doorTarget, dt);
    if (this.door.x < 0) { this.door.x = 0; if (this.door.v < -0.5) { this.sfx?.('slam', 1); this.stomp(0.5); this.door.v *= -0.3; } }
    if (this.door.x > 1) { this.door.x = 1; this.door.v *= -0.2; }
    this.fanAngle += this.fanSpeed * dt;
    this.nextFlick -= dt;
    if (this.nextFlick < 0) { this.neonFlick = 0.4; this.nextFlick = 6 + this.r() * 6; }
    this.neonFlick = Math.max(0, this.neonFlick - dt);
    this.lightFlash = Math.max(0, this.lightFlash - dt * 3);
    // dust puffs rise & drift with the wind then fade
    for (const p of this.puffs) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx = approach(p.vx, this.wind * 40, 2, dt); p.vy = approach(p.vy, -6, 2.5, dt); }
    this.puffs = this.puffs.filter((p) => p.life < p.max);
    // motes
    for (const m of this.motes) {
      m.s += dt;
      m.y -= (6 + 5 * Math.sin(m.s)) * dt * m.z;
      m.x += (6 + this.wind * 30 + this.gust * 40) * dt * m.z + Math.sin(m.s * 0.7) * 4 * dt;
      if (m.y < -20) { m.y = 1500; m.x = this.r() * W; }
      if (m.x > W + 20) m.x = -20;
    }
    // window rain: slants with the wind, splashes on the sill, drips run down the glass
    for (const r of this.rain) {
      r.y += r.v * dt;
      r.x += r.v * dt * (0.18 + this.wind * 0.3);
      if (r.y > 372) { this.splashes.push({ x: r.x, life: 0 }); r.y = -20; r.x = this.r() * 150 - 20; }
    }
    this.splashes.forEach((s) => (s.life += dt));
    this.splashes = this.splashes.filter((s) => s.life < 0.25).slice(-24);
    for (const d2 of this.drips) { d2.y += d2.v * dt; if (d2.y > 372) { d2.y = -10; d2.x = 8 + this.r() * 150; d2.v = 20 + this.r() * 36; } }
  }

  // ---------------------------------------------------------------- drawing
  draw(ctx: Ctx) {
    const t = this.t;
    ctx.save();
    ctx.fillStyle = '#0d0b1a';
    ctx.fillRect(0, 0, W, H);
    const z = this.cam.zoom.x;
    const sh = this.cam.shake;
    const shx = Math.sin(t * 83) * sh;
    const shy = Math.cos(t * 71) * sh;
    ctx.translate(W / 2 + shx, this.cam.cy.x + shy);
    ctx.scale(z, z);
    ctx.translate(-W / 2, -this.cam.cy.x);
    const cx = this.cam.x.x;

    // ===== BACKGROUND (wall) layer – slow parallax =====
    ctx.save();
    ctx.translate(-cx * 0.45, 0);
    this.drawWall(ctx);
    ctx.restore();

    // ===== beam (main light) and motes =====
    this.drawBeam(ctx, cx);

    // ===== MIDGROUND (action) layer =====
    ctx.save();
    ctx.translate(-cx, 0);
    this.drawFloor(ctx);
    this.drawMid(ctx);
    ctx.restore();

    // ===== FOREGROUND layers =====
    ctx.save();
    ctx.translate(-cx * 1.2, 0);
    this.drawForeground(ctx);
    ctx.restore();
    ctx.save();
    ctx.translate(-cx * 1.7, 0);
    this.drawFgCables(ctx);
    ctx.restore();
    this.drawCurtains(ctx);
    ctx.restore();

    // ===== screen-space overlays =====
    // banded (cel) vignette
    ctx.save();
    ctx.lineWidth = 120;
    ctx.strokeStyle = 'rgba(5,4,20,0.16)';
    ctx.strokeRect(-40, -40, W + 80, H + 80);
    ctx.lineWidth = 50;
    ctx.strokeStyle = 'rgba(5,4,20,0.16)';
    ctx.strokeRect(-10, -10, W + 20, H + 20);
    ctx.restore();
    if (this.lightFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.lightFlash * 0.3})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.fade > 0.003) {
      ctx.fillStyle = `rgba(6,4,16,${clamp(this.fade, 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  private drawWall(ctx: Ctx) {
    const t = this.t;
    const L = -260;
    const Wd = W + 520;
    // wall (flat) + bricks
    ctx.fillStyle = '#3b2f58';
    ctx.fillRect(L, 0, Wd, BACK_FLOOR);
    ctx.strokeStyle = '#2f2548';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let y = 0, row = 0; y < BACK_FLOOR; y += 48, row++) {
      ctx.moveTo(L, y);
      ctx.lineTo(L + Wd, y);
      for (let x = L + (row % 2) * 60; x < L + Wd; x += 120) { ctx.moveTo(x, y); ctx.lineTo(x, y + 48); }
    }
    ctx.stroke();
    // main-light wash on the wall: two cel bands, centred on the spot, falling off with distance
    const sx = this.spot.x;
    for (const [rx, ry, col, a] of [[560, 760, '#6a56a0', 0.28], [360, 520, '#8a72c0', 0.3]] as [number, number, string, number][]) {
      ctx.beginPath();
      ctx.ellipse(sx * 0.7 + 150, 640, rx, ry, 0, 0, TAU);
      ctx.fillStyle = col;
      ctx.globalAlpha = a * this.spotLevel;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // wainscot
    ctx.fillStyle = '#2a1d30';
    ctx.fillRect(L, 1000, Wd, BACK_FLOOR - 1000);
    ctx.fillStyle = '#51375a';
    ctx.fillRect(L, 992, Wd, 16);
    ctx.strokeStyle = '#1d1424';
    ctx.lineWidth = 4;
    for (let x = L + 30; x < L + Wd; x += 150) ctx.strokeRect(x, 1030, 110, 170);

    this.drawWindow(ctx, 40, 190, 170, 370);
    this.drawNeon(ctx, 790, 190);
    this.drawScreen(ctx);
    this.drawProjector(ctx);
    // clock (ticks)
    ctx.save();
    ctx.translate(945, 560);
    circle(ctx, 0, 0, 48, '#f3efe6', true, 6);
    ctx.strokeStyle = INK;
    for (let i = 0; i < 12; i++) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(Math.sin(i * 0.5236) * 38, -Math.cos(i * 0.5236) * 38); ctx.lineTo(Math.sin(i * 0.5236) * 43, -Math.cos(i * 0.5236) * 43); ctx.stroke(); }
    const sec = Math.floor(t);
    const frac = t - sec;
    const tick = sec + smooth(frac * 8) * 1 - 0.0 + Math.exp(-frac * 14) * Math.sin(frac * 50) * 0.04;
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(t * 0.0087 + 1) * 22, -Math.cos(t * 0.0087 + 1) * 22); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(t * 0.105) * 33, -Math.cos(t * 0.105) * 33); ctx.stroke();
    ctx.strokeStyle = '#d8343a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(tick * 0.10472) * 38, -Math.cos(tick * 0.10472) * 38); ctx.stroke();
    ctx.restore();
    // framed picture swings after bumps
    ctx.save();
    ctx.translate(120, 640);
    ctx.rotate(this.picture.x);
    ctx.fillStyle = '#c9a050';
    ctx.fillRect(-52, 0, 104, 130);
    ctx.fillStyle = '#2a8fb0';
    ctx.fillRect(-42, 10, 84, 110);
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath(); ctx.arc(14, 42, 14, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2d5f3a';
    ctx.beginPath(); ctx.moveTo(-42, 120); ctx.lineTo(-10, 70); ctx.lineTo(24, 120); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeRect(-52, 0, 104, 130);
    ctx.restore();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(120, 640, 5, 0, TAU); ctx.fill();
    this.drawDoor(ctx);
    // pendant lamps
    this.drawLamp(ctx, 150, 0, 0);
    this.drawLamp(ctx, 940, 0, 1);
  }

  private drawWindow(ctx: Ctx, x: number, y: number, w: number, h: number) {
    const t = this.t;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    // night sky in cel bands
    const bands = ['#101842', '#17235a', '#1f3070', '#2b3d86'];
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, (i * h) / 4, w, h / 4 + 1); });
    for (let i = 0; i < 18; i++) {
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + (i % 4) * 0.5) + i * 2));
      ctx.fillStyle = '#fff';
      ctx.fillRect((i * 53) % w, (i * 37) % (h * 0.5), 3, 3);
    }
    ctx.globalAlpha = 1;
    circle(ctx, 120, 70, 30, '#fff3c4', true, 4);
    ctx.fillStyle = '#e6d79a';
    ctx.beginPath(); ctx.arc(128, 78, 22, -0.4, 2.2); ctx.fill();
    // drifting clouds (wind direction)
    for (let i = 0; i < 3; i++) {
      const cx = ((t * (5 + i * 3) * (0.6 + this.wind) + i * 90) % (w + 160)) - 80;
      ctx.fillStyle = i % 2 ? '#34478f' : '#3d5299';
      ctx.beginPath();
      ctx.ellipse(cx, 120 + i * 46, 52, 15, 0, 0, TAU);
      ctx.ellipse(cx + 26, 112 + i * 46, 32, 18, 0, 0, TAU);
      ctx.fill();
    }
    // plane crossing with blinking light
    const pk = (t % 38) / 38;
    const px = -30 + pk * (w + 60) * 3;
    if (px < w + 30) {
      ctx.fillStyle = '#cfd4e8'; ctx.fillRect(px - 10, 46, 22, 5);
      ctx.fillStyle = Math.sin(t * 8) > 0 ? '#ff4a4a' : '#552222'; ctx.fillRect(px + 10, 44, 5, 5);
    }
    // skyline with windows lighting one by one
    ctx.fillStyle = '#0a0e26';
    const bld: [number, number, number][] = [[0, 220, 44], [44, 180, 40], [84, 240, 50], [134, 200, 40]];
    bld.forEach(([bx, by, bw], bi) => {
      ctx.fillRect(bx, by, bw, h - by);
      for (let wy = by + 12; wy < h - 12; wy += 20)
        for (let wx = bx + 7; wx < bx + bw - 8; wx += 14) {
          const on = Math.sin(wx * 12.9 + wy * 7.7 + bi + Math.floor(t / 7) * 0.7) > -0.1;
          ctx.fillStyle = on ? '#ffd86a' : '#1a2048';
          ctx.fillRect(wx, wy, 7, 9);
        }
      ctx.fillStyle = '#0a0e26';
    });
    // rain on the glass: slanted with the wind
    ctx.strokeStyle = 'rgba(190,215,255,0.7)';
    ctx.lineWidth = 2;
    for (const r of this.rain) {
      ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.l * (0.18 + this.wind * 0.3), r.y + r.l); ctx.stroke();
    }
    // drips running down the pane
    ctx.fillStyle = 'rgba(200,225,255,0.85)';
    for (const d of this.drips) {
      ctx.beginPath(); ctx.ellipse(d.x + Math.sin(d.y * 0.1 + d.w) * 2, d.y, 3, 6, 0, 0, TAU); ctx.fill();
      ctx.fillRect(d.x + Math.sin(d.y * 0.1 + d.w) * 2 - 0.8, d.y - 26, 1.6, 26);
    }
    // sill splashes
    ctx.strokeStyle = 'rgba(210,230,255,0.9)'; ctx.lineWidth = 2;
    for (const s of this.splashes) {
      const k = s.life / 0.25;
      ctx.beginPath(); ctx.arc(s.x, 366, 3 + k * 8, Math.PI, TAU); ctx.stroke();
    }
    ctx.restore();
    // frame
    ctx.lineWidth = 12; ctx.strokeStyle = '#5a3c2a';
    ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h * 0.45); ctx.lineTo(x + w, y + h * 0.45); ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
    ctx.fillStyle = '#6b4a34'; ctx.fillRect(x - 14, y + h + 4, w + 28, 16);
    ctx.strokeRect(x - 14, y + h + 4, w + 28, 16);
  }

  private drawNeon(ctx: Ctx, x: number, y: number) {
    const t = this.t;
    const f = this.neonFlick > 0 ? (Math.sin(t * 60) > 0 ? 1 : 0.15) : 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#1b1530';
    ctx.beginPath(); ctx.roundRect(-10, -10, 220, 230, 16); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.globalAlpha = f;
    ctx.font = `900 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [s, yy, col] of [['COMEDY', 50, '#ff4fa8'], ['NIGHT', 120, '#38e8ff']] as [string, number, string][]) {
      ctx.lineWidth = 22; ctx.strokeStyle = col; ctx.globalAlpha = 0.16 * f; ctx.strokeText(s, 100, yy);
      ctx.lineWidth = 8; ctx.globalAlpha = 0.4 * f; ctx.strokeText(s, 100, yy);
      ctx.globalAlpha = f; ctx.lineWidth = 2; ctx.fillStyle = '#fff'; ctx.fillText(s, 100, yy);
    }
    ctx.globalAlpha = (Math.sin(t * 3) > 0 ? 1 : 0.35) * f;
    ctx.fillStyle = '#ffe14a';
    ctx.font = `900 34px ${FONT}`;
    ctx.fillText('● LIVE ●', 100, 184);
    ctx.globalAlpha = 1;
    ctx.restore();
    // neon spills coloured light onto the wall (flat cel pool)
    ctx.fillStyle = `rgba(255,79,168,${0.07 * f})`;
    ctx.beginPath(); ctx.ellipse(x + 100, y + 110, 210, 190, 0, 0, TAU); ctx.fill();
  }

  private drawScreen(ctx: Ctx) {
    const t = this.t;
    const sx = 230, sy = 150;
    // rod + ropes
    ctx.fillStyle = '#222'; ctx.fillRect(sx - 16, sy - 28, SW + 32, 16);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx + 20, sy - 28); ctx.lineTo(sx + 20, 0); ctx.moveTo(sx + SW - 20, sy - 28); ctx.lineTo(sx + SW - 20, 0); ctx.stroke();
    ctx.save();
    ctx.translate(sx, sy - 12);
    ctx.transform(1, 0, Math.sin(t * 0.8) * 0.004 + this.wind * 0.004, 1, 0, 0);
    ctx.translate(0, 12);
    ctx.fillStyle = '#ece8d8';
    ctx.fillRect(-10, -12, SW + 20, SH + 34);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, SW, SH); ctx.clip();
    const since = this.t - this.sceneSwitch;
    if (since < 0.3) {
      drawScreenScene(ctx, this.prevScene, t - this.sceneT0 + 40);
      ctx.globalAlpha = smooth(since / 0.3);
    }
    drawScreenScene(ctx, this.scene, t - this.sceneT0);
    ctx.globalAlpha = 1;
    if (since < 0.3 && since > 0.15) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 0, SW, SH); }
    // projector flicker + scanline
    ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.03 * Math.sin(t * 50)})`; ctx.fillRect(0, 0, SW, SH);
    ctx.restore();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeRect(-10, -12, SW + 20, SH + 34);
    ctx.restore();
    // light thrown by the screen onto the wall
    ctx.fillStyle = 'rgba(200,220,255,0.06)';
    ctx.beginPath(); ctx.ellipse(sx + SW / 2, sy + SH / 2, 500, 340, 0, 0, TAU); ctx.fill();
  }

  private drawProjector(ctx: Ctx) {
    const t = this.t;
    // lens beam to the screen with floating dust
    ctx.fillStyle = 'rgba(255,248,210,0.07)';
    ctx.beginPath(); ctx.moveTo(398, 78); ctx.lineTo(222, 140); ctx.lineTo(852, 140); ctx.lineTo(412, 78); ctx.fill();
    // hanging rod
    ctx.strokeStyle = '#222'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(405, 0); ctx.lineTo(405, 40); ctx.stroke();
    ctx.fillStyle = '#4a4a58'; ctx.beginPath(); ctx.roundRect(350, 38, 110, 46, 10); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(404, 78, 11 + Math.sin(t * 30) * 0.8, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = Math.sin(t * 5) > 0 ? '#5aff7a' : '#1d5a2a'; ctx.fillRect(430, 48, 8, 8);
    // fan whirr vibration
    ctx.fillStyle = '#2f2a40'; ctx.fillRect(360, 56, 40, 6);
  }

  private drawDoor(ctx: Ctx) {
    const x = 900, y = 790, w = 140, h = 446;
    // frame + dark interior
    ctx.fillStyle = '#1a1226'; ctx.fillRect(x, y, w, h);
    const o = clamp(this.door.x, 0, 1);
    // bright corridor light spills through the gap
    if (o > 0.02) {
      ctx.fillStyle = '#ffe3a0'; ctx.fillRect(x, y, w, h);
    }
    // door slab swings on its hinge (left edge): width foreshortens with angle
    const ang = o * 1.35;
    const sw = w * Math.cos(ang);
    ctx.fillStyle = '#7a4a2a';
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + sw, y + 24 * Math.sin(ang)); ctx.lineTo(x + sw, y + h - 24 * Math.sin(ang)); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#5a341c'; ctx.fillRect(x + 12, y + 30, Math.max(0, sw - 24), 150); ctx.fillRect(x + 12, y + 220, Math.max(0, sw - 24), 180);
    circle(ctx, x + sw - 16, y + h * 0.52, 8, '#ffd25a', true, 3);
    ctx.lineWidth = 8; ctx.strokeStyle = '#3a2418'; ctx.strokeRect(x - 6, y - 6, w + 12, h + 6);
    // EXIT sign (flickers)
    const fl = Math.sin(this.t * 31) > 0.96 ? 0.4 : 1;
    ctx.fillStyle = '#0f3a1c'; ctx.fillRect(x + 10, y - 62, 120, 46);
    ctx.fillStyle = `rgba(90,255,120,${fl})`; ctx.font = `900 34px Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('EXIT', x + 70, y - 38);
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeRect(x + 10, y - 62, 120, 46);
  }

  private drawLamp(ctx: Ctx, x: number, y: number, i: number) {
    const a = this.lamps[i].x;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 150); ctx.stroke();
    // light cone (cel) – swings with the lamp
    ctx.fillStyle = 'rgba(255,214,130,0.1)';
    ctx.beginPath(); ctx.moveTo(-36, 190); ctx.lineTo(36, 190); ctx.lineTo(150, 520); ctx.lineTo(-150, 520); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-40, 190); ctx.quadraticCurveTo(-46, 150, -10, 140); ctx.lineTo(10, 140); ctx.quadraticCurveTo(46, 150, 40, 190); ctx.closePath();
    ctx.fillStyle = '#d8553a'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#9a3a28'; ctx.beginPath(); ctx.moveTo(8, 142); ctx.lineTo(10, 140); ctx.quadraticCurveTo(46, 150, 40, 190); ctx.lineTo(18, 190); ctx.closePath(); ctx.fill();
    ctx.fillStyle = Math.sin(this.t * 50 + i * 3) > 0.97 ? '#fff0c0' : '#ffe08a'; ctx.beginPath(); ctx.ellipse(0, 194, 16, 8, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  private drawBeam(ctx: Ctx, cx: number) {
    if (this.spotLevel < 0.02) return;
    const px = this.spot.x - cx;
    ctx.save();
    ctx.fillStyle = 'rgba(255,244,214,' + 0.13 * this.spotLevel + ')';
    ctx.beginPath();
    ctx.moveTo(LAMP_X - 20, -60);
    ctx.lineTo(LAMP_X + 60, -90);
    ctx.lineTo(px + 360, FLOOR + 30);
    ctx.lineTo(px - 300, FLOOR + 30);
    ctx.closePath();
    ctx.fill();
    // brighter core band
    ctx.fillStyle = 'rgba(255,244,214,' + 0.08 * this.spotLevel + ')';
    ctx.beginPath();
    ctx.moveTo(LAMP_X, -60);
    ctx.lineTo(LAMP_X + 40, -80);
    ctx.lineTo(px + 190, FLOOR + 30);
    ctx.lineTo(px - 150, FLOOR + 30);
    ctx.closePath();
    ctx.fill();
    // dust motes floating in the beam
    ctx.fillStyle = '#fff6d8';
    for (const m of this.motes) {
      const mx = m.x;
      const my = m.y;
      // inside the diagonal beam?
      const u = my / (FLOOR + 90);
      const lx = LAMP_X + (px - LAMP_X) * u;
      if (Math.abs(mx - lx) < 40 + u * 300) {
        ctx.globalAlpha = (0.25 + 0.5 * Math.abs(Math.sin(m.s * 1.7))) * this.spotLevel;
        ctx.beginPath(); ctx.arc(mx, my, 2.2 * m.z, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  private drawFloor(ctx: Ctx) {
    const L = -420;
    const R = W + 420;
    ctx.fillStyle = '#6a4030';
    ctx.fillRect(L, BACK_FLOOR, R - L, 1480 - BACK_FLOOR);
    // planks converge to the vanishing point
    ctx.strokeStyle = '#563224';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = -1800; x <= 2900; x += 130) { ctx.moveTo(540 + (x - 540) * 0.35, BACK_FLOOR); ctx.lineTo(x, 1480); }
    for (let k = 1; k < 7; k++) { const y = BACK_FLOOR + Math.pow(k / 7, 1.5) * (1480 - BACK_FLOOR); ctx.moveTo(L, y); ctx.lineTo(R, y); }
    ctx.stroke();
    // spot pool on the floor (cel bands, follows the comedian)
    const sx = this.spot.x;
    ctx.fillStyle = '#80513a'; ctx.globalAlpha = this.spotLevel; ctx.beginPath(); ctx.ellipse(sx + 80, FLOOR + 8, 520, 92, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a56a46'; ctx.beginPath(); ctx.ellipse(sx + 80, FLOOR + 8, 340, 60, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c4845a'; ctx.beginPath(); ctx.ellipse(sx + 80, FLOOR + 8, 190, 34, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    // door light spilling across the back floor
    if (this.door.x > 0.03) {
      ctx.fillStyle = `rgba(255,227,160,${0.35 * this.door.x})`;
      ctx.beginPath(); ctx.moveTo(900, BACK_FLOOR); ctx.lineTo(1040, BACK_FLOOR); ctx.lineTo(1000, BACK_FLOOR + 190); ctx.lineTo(560, BACK_FLOOR + 190); ctx.closePath(); ctx.fill();
    }
    // stage lip + footlights
    ctx.fillStyle = '#9a6a44'; ctx.fillRect(L, 1480, R - L, 36);
    ctx.fillStyle = '#4a2c20'; ctx.fillRect(L, 1516, R - L, 14);
    for (let x = L + 20; x < R; x += 70) {
      const on = Math.sin(this.t * 3 + x * 0.05) > -0.7;
      ctx.fillStyle = on ? '#ffd98a' : '#7a5a3a'; ctx.beginPath(); ctx.arc(x, 1498, 7, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#1a1226'; ctx.fillRect(L, 1530, R - L, 500);
  }

  private shadowOf(ctx: Ctx, a: Actor, strength = 0.34) {
    if (!this.shadowCv) this.shadowCv = env.makeCanvas(760, 1000);
    const cv = this.shadowCv;
    const sctx = cv.getContext('2d') as Ctx;
    sctx.clearRect(0, 0, cv.width, cv.height);
    const ox = a.x, oy = a.floorY;
    a.x = 380;
    a.floorY = 900;
    style.sil = true;
    sctx.save();
    a.draw(sctx);
    sctx.restore();
    style.sil = false;
    a.x = ox;
    a.floorY = oy;
    const k = clamp((a.x - LAMP_X) / 1500, 0.22, 0.85);
    ctx.save();
    const sc = a.spec.scale;
    ctx.translate(a.x, a.floorY);
    ctx.transform(1, 0, -k, -0.13, 0, 0);
    // image coordinates: (px,py) → world offset (px-380, py-900)*scale
    ctx.scale(sc, sc);
    const h = a.h * 0 + Math.max(0, a.h);
    ctx.globalAlpha = strength * (1 / (1 + h / 300)) * Math.min(1, this.spotLevel + 0.4);
    ctx.drawImage(cv as unknown as CanvasImageSource, -380, -900);
    ctx.restore();
  }

  private contact(ctx: Ctx, a: Actor) {
    for (const c of a.contacts()) {
      const k = clamp(1 - c.lift / 70, 0.15, 1);
      ctx.fillStyle = `rgba(14,8,26,${0.55 * k})`;
      ctx.beginPath();
      ctx.ellipse(c.x + 6, c.y + 3, c.w * 0.62 * (0.6 + 0.4 * k), c.w * 0.15 * (0.6 + 0.4 * k), 0, 0, TAU);
      ctx.fill();
    }
  }

  private drawMid(ctx: Ctx) {
    const t = this.t;
    // waiter on the back aisle (behind the booths)
    if (this.waiterOn || this.waiter.vx !== 0) {
      this.contact(ctx, this.waiter);
      this.waiter.draw(ctx);
    }
    // booths
    const tables: [number, number][] = [[170, 0], [920, 1]];
    for (const e of this.extras) {
      e.draw(ctx, e.s.x, t, 0.2 + (e.s.x > 540 ? 0.06 : 0));
    }
    for (const [tx, side] of tables) {
      const topY = 1238;
      ctx.fillStyle = '#5a3a56'; ctx.fillRect(tx - 12, topY, 24, 70); // pedestal
      ctx.fillStyle = '#7a4a68'; ctx.beginPath(); ctx.ellipse(tx, topY, 160, 26, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = '#8c5a78'; ctx.beginPath(); ctx.ellipse(tx, topY - 6, 150, 20, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3a2430'; ctx.beginPath(); ctx.ellipse(tx, 1308, 46, 10, 0, 0, TAU); ctx.fill();
      // candle with dancing flame (flicker light on the table)
      ctx.fillStyle = '#f4efe0'; ctx.fillRect(tx - 7, topY - 40, 14, 38); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeRect(tx - 7, topY - 40, 14, 38);
      const fl = Math.sin(t * 17 + side * 3) * 3 + Math.sin(t * 29) * 1.5;
      ctx.fillStyle = 'rgba(255,200,100,0.16)'; ctx.beginPath(); ctx.ellipse(tx, topY - 52, 52 + fl, 38, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(tx - 7, topY - 42); ctx.quadraticCurveTo(tx + fl, topY - 64, tx + fl * 0.6, topY - 78 - Math.abs(fl)); ctx.quadraticCurveTo(tx + 9, topY - 62, tx + 7, topY - 42); ctx.closePath();
      ctx.fillStyle = '#ffb02e'; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#fff1a0'; ctx.beginPath(); ctx.ellipse(tx, topY - 52, 3.5, 8, 0, 0, TAU); ctx.fill();
      // smoke wisp goes WITH the wind
      ctx.strokeStyle = 'rgba(220,220,235,0.4)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tx + fl * 0.6, topY - 82);
      for (let k = 1; k <= 6; k++) ctx.lineTo(tx + fl * 0.6 + k * (5 + this.wind * 14) + Math.sin(t * 3 + k) * 4, topY - 82 - k * 12);
      ctx.stroke();
    }
    // stool + water glass (ripples when the stage shakes)
    this.drawStool(ctx, 850, FLOOR - 2);
    // mic stand (empty) stage-left
    ctx.strokeStyle = '#222'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(250, FLOOR - 4); ctx.lineTo(250, FLOOR - 400); ctx.lineTo(284, FLOOR - 432); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(250, FLOOR - 4, 52, 11, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b7bac6'; ctx.beginPath(); ctx.ellipse(250, FLOOR - 400, 10, 10, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(14,8,26,0.45)'; ctx.beginPath(); ctx.ellipse(262, FLOOR + 2, 60, 12, 0, 0, TAU); ctx.fill();
    // hero: cast shadow (follows the pose + light position), contact shadows, then body
    this.shadowOf(ctx, this.hero);
    this.contact(ctx, this.hero);
    this.hero.draw(ctx);
    // dust puffs from steps / landings (cel circles)
    for (const p of this.puffs) {
      const k = p.life / p.max;
      ctx.globalAlpha = (1 - k) * 0.55;
      ctx.fillStyle = '#e0cba5';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.7 + k), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawStool(ctx: Ctx, x: number, y: number) {
    ctx.fillStyle = 'rgba(14,8,26,0.45)'; ctx.beginPath(); ctx.ellipse(x + 20, y + 4, 80, 13, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.lineCap = 'round';
    for (const dx of [-42, 42]) { ctx.beginPath(); ctx.moveTo(x + dx * 0.5, y - 330); ctx.lineTo(x + dx, y); ctx.stroke(); }
    ctx.strokeStyle = '#4a4a58'; ctx.lineWidth = 8;
    for (const dx of [-42, 42]) { ctx.beginPath(); ctx.moveTo(x + dx * 0.5, y - 330); ctx.lineTo(x + dx, y); ctx.stroke(); }
    ctx.fillStyle = '#8a5a3a'; ctx.beginPath(); ctx.ellipse(x, y - 336, 70, 18, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // glass with sloshing water
    const gx = x + 8, gy = y - 342;
    const wob = this.glass.x;
    ctx.beginPath(); ctx.moveTo(gx - 22, gy); ctx.lineTo(gx + 22, gy); ctx.lineTo(gx + 17, gy - 70); ctx.lineTo(gx - 17, gy - 70); ctx.closePath();
    ctx.fillStyle = 'rgba(190,235,250,0.55)'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#6ec6e8';
    ctx.beginPath(); ctx.moveTo(gx - 30, gy + 4); ctx.lineTo(gx - 30, gy - 44 - wob * 0.2); ctx.lineTo(gx + 30, gy - 44 + wob * 0.2); ctx.lineTo(gx + 30, gy + 4); ctx.fill();
    ctx.restore();
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(gx - 22, gy); ctx.lineTo(gx + 22, gy); ctx.lineTo(gx + 17, gy - 70); ctx.lineTo(gx - 17, gy - 70); ctx.closePath(); ctx.stroke();
  }

  private drawForeground(ctx: Ctx) {
    const t = this.t;
    const lv = this.spotLevel;
    // audience (backs of heads) with rim light
    ctx.fillStyle = '#120d22';
    ctx.fillRect(-400, 1590, W + 800, 400);
    for (const b of this.backs) b.draw(ctx, b.x, t, lv);
    // table lamps' glow on a couple of heads is skipped – spot rim only
    // potted plant swaying in the wind (stage-left foreground)
    ctx.save();
    ctx.translate(-10, 1560);
    ctx.fillStyle = '#b3603a'; ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(50, 0); ctx.lineTo(38, 110); ctx.lineTo(-38, 110); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    for (let i = 0; i < 7; i++) {
      ctx.save();
      ctx.rotate(-1.2 + i * 0.4 + this.plant.x + Math.sin(t * 1.7 + i * 1.3) * 0.05 * (1 + this.gust * 3));
      ctx.beginPath(); ctx.ellipse(0, -90, 20, 90, 0, 0, TAU);
      ctx.fillStyle = i % 2 ? '#2a8a46' : '#34a456'; ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawFgCables(ctx: Ctx) {
    const t = this.t;
    // ceiling fan (hub off the top of frame), blades in perspective
    ctx.save();
    ctx.translate(780, 26);
    const wob = Math.sin(t * 2.3) * 0.02;
    ctx.rotate(wob);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, 0); ctx.stroke();
    const blades: { z: number; a: number }[] = [];
    for (let i = 0; i < 4; i++) blades.push({ a: this.fanAngle + (i * Math.PI) / 2, z: Math.sin(this.fanAngle + (i * Math.PI) / 2) });
    blades.sort((a, b) => a.z - b.z);
    for (const b of blades) {
      const bx = Math.cos(b.a) * 250;
      const by = Math.sin(b.a) * 28;
      ctx.save();
      ctx.translate(bx * 0.5, by * 0.5 + 8);
      ctx.rotate(Math.atan2(by, bx));
      ctx.globalAlpha = 0.22; ctx.fillStyle = '#6a4a30'; ctx.beginPath(); ctx.ellipse(-16, 0, 124, 20, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = '#7a5538'; ctx.beginPath(); ctx.ellipse(0, 0, 124, 16, 0, 0, TAU); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#2a2a34'; ctx.beginPath(); ctx.ellipse(0, 8, 34, 16, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    // hanging cables swinging with the draught
    ctx.strokeStyle = '#0d0b14'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const bx = 120 + i * 420;
      const sw = Math.sin(t * 0.9 + i * 2) * 14 + (this.wind + this.gust) * 24;
      ctx.beginPath(); ctx.moveTo(bx, -10); ctx.quadraticCurveTo(bx + sw * 0.4, 70, bx + sw, 140 + i * 20); ctx.stroke();
    }
    // big soft foreground dust drifting across (depth)
    for (let i = 0; i < 6; i++) {
      const x = ((t * (14 + i * 4) * (0.5 + this.wind) + i * 230) % (W + 300)) - 150;
      const y = 300 + i * 190 + Math.sin(t * 0.5 + i) * 30;
      ctx.fillStyle = 'rgba(255,245,215,0.06)';
      ctx.beginPath(); ctx.arc(x, y, 28 + (i % 3) * 14, 0, TAU); ctx.fill();
    }
  }

  private drawCurtains(ctx: Ctx) {
    const t = this.t;
    const bill = this.curtain.x;
    for (const side of [0, 1]) {
      const w = 64;
      const x0 = side ? W - w : 0;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + w, 0);
      const dir = side ? -1 : 1;
      for (let y = 0; y <= 1560; y += 40) {
        const k = y / 1560;
        const sway = (Math.sin(t * 1.4 + y * 0.01 + side) * 6 + bill * 26) * (0.3 + k) * (side ? -1 : 1);
        ctx.lineTo(x0 + (side ? 0 : w) + sway * dir * (side ? -1 : 1) + (side ? 0 : 0), y);
      }
      ctx.lineTo(x0, 1560);
      ctx.closePath();
      ctx.fillStyle = '#7a1830'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
      ctx.save(); ctx.clip();
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? '#5a1024' : '#9a2644';
        ctx.fillRect(x0 + i * 18 + Math.sin(t * 1.4 + i) * 3, 0, 9, 1560);
      }
      ctx.restore();
    }
    // valance on top
    ctx.fillStyle = '#5a1024'; ctx.fillRect(0, 0, W, 16);
  }
}

void lerp; void drawHand;
