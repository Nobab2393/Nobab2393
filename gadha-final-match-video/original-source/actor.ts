// Jointed cel-shaded actor: IK legs with planted feet, IK arms, springs for follow-through.
import {
  C, INK, LIGHT, Spring, TAU, approach, circle, clamp, drawHand, ik2, lerp, limb, mix, roundRectPath, smooth, style,
  type Ctx, type HandShape, type V2,
} from './core';
import { NEUTRAL, drawHead, faceOf, type Face, type HeadSpec } from './face';

export interface ActorSpec {
  name: string;
  head: HeadSpec;
  headR: number;
  skin: string; skinSh: string;
  jacket: string; jacketSh: string; jacketHi: string;
  tee: string; teeSh: string;
  pants: string; pantsSh: string;
  shoes: string; shoesSh: string;
  gold: string;
  scale: number;
  tie?: string;
  apron?: boolean;
}

export const HERO: ActorSpec = {
  name: 'রনি', // stand-up comic
  head: { skin: '#c98a5a', skinSh: '#a8683f', hair: '#1c1a30', hairHi: '#44447a', style: 'quiff', brow: '#14121f' },
  headR: 115,
  skin: '#c98a5a', skinSh: '#a8683f',
  jacket: '#157a73', jacketSh: '#0e5853', jacketHi: '#2aa89d',
  tee: '#f2b632', teeSh: '#cf8f1c',
  pants: '#3a5a9a', pantsSh: '#2a4278',
  shoes: '#d8343a', shoesSh: '#a3222a',
  gold: '#ffd25a',
  scale: 1,
};

export const WAITER: ActorSpec = {
  name: 'ওয়েটার',
  head: { skin: '#b5764a', skinSh: '#935a35', hair: '#2a1d16', hairHi: '#5a4030', style: 'quiff', brow: '#1d140f', mustache: true },
  headR: 115,
  skin: '#b5764a', skinSh: '#935a35',
  jacket: '#25252f', jacketSh: '#16161d', jacketHi: '#44445a',
  tee: '#f3efe6', teeSh: '#c9c4b8',
  pants: '#2c2c36', pantsSh: '#1c1c24',
  shoes: '#4a2f22', shoesSh: '#2e1c14',
  gold: '#d0d0d8',
  scale: 0.5,
  tie: '#c0392b',
};

export type Gait = 'walk' | 'strut' | 'sad' | 'sneak' | 'run' | 'angry';
interface GaitDef { T: number; s: number; lift: number; lean: number; speed: number; arm: number; crouch: number; bend: number; head: number }
export const GAITS: Record<Gait, GaitDef> = {
  walk: { T: 0.95, s: 0.62, lift: 40, lean: 0.03, speed: 270, arm: 0.9, crouch: 0.0, bend: 0.0, head: 5 },
  strut: { T: 1.0, s: 0.62, lift: 46, lean: -0.035, speed: 300, arm: 1.2, crouch: 0.0, bend: 0.0, head: 7 },
  sad: { T: 1.35, s: 0.68, lift: 20, lean: 0.13, speed: 160, arm: 0.35, crouch: 0.05, bend: 0.0, head: 3 },
  sneak: { T: 1.25, s: 0.6, lift: 60, lean: 0.08, speed: 150, arm: 0.5, crouch: 0.38, bend: 0.5, head: 3 },
  run: { T: 0.5, s: 0.38, lift: 100, lean: 0.27, speed: 760, arm: 1.5, crouch: 0.2, bend: 1.0, head: 8 },
  angry: { T: 0.8, s: 0.64, lift: 36, lean: 0.1, speed: 330, arm: 1.1, crouch: 0.04, bend: 0.2, head: 9 },
};

interface GestDef { x: number; y: number; n: number; thumb: boolean }
const G = (x: number, y: number, n: number, thumb = false): GestDef => ({ x, y, n, thumb });
export const GEST: Record<string, GestDef> = {
  rest: G(26, 182, 0),
  hip: G(92, 108, 0, true),
  micMouth: G(-48, -82, 0),
  micChest: G(-34, 18, 0),
  micLow: G(-16, 74, 0),
  micOut: G(62, 38, 0),
  explain: G(112, 8, 4, true),
  explainHigh: G(122, -58, 4, true),
  point: G(165, -48, 1),
  pointDown: G(70, 150, 1),
  finger: G(58, -158, 1),
  stop: G(104, -84, 4),
  shrug: G(96, 58, 4, true),
  chin: G(-40, -88, 1),
  heart: G(-28, -4, 4),
  handsUp: G(108, -124, 4, true),
  fist: G(80, 24, 0, true),
  facepalm: G(-30, -136, 4),
  headHold: G(-52, -128, 4),
  rub: G(-34, 30, 4),
  count1: G(104, -26, 1),
  count2: G(104, -26, 2),
  count3: G(104, -26, 3),
  write: G(-26, 56, 1),
  pinch: G(70, -26, 1, true),
  clap: G(-26, -6, 4),
  wave: G(112, -112, 4, true),
  up: G(62, -176, 4, true),
  back: G(-8, 160, 0),
  tray: G(68, 92, 4, true),
  cover: G(-30, -96, 4),
  rubNeck: G(-34, -118, 4),
  open: G(70, 70, 4, true),
};

const L1 = 120, L2 = 120, ANK = 26, TL = 185, AL1 = 104, AL2 = 98;
const BASE_HIP = ANK + 0.986 * (L1 + L2);

export type ActorEvent = { type: 'step' | 'land' | 'jump' | 'stomp'; x: number; y: number; k: number };

interface ArmState {
  g: string;
  tx: Spring;
  ty: Spring;
  hand: HandShape;
  elbow: V2;
  wrist: V2;
  shoulder: V2;
}

export class Actor {
  x: number;
  floorY: number;
  vx = 0;
  targetX: number | null = null;
  gait: Gait = 'walk';
  gaitSpeedMul = 1;
  turn = 0;
  turnVel = 0;
  turnIdle = 0;
  dirSign = 1;
  back = false;
  phase = 0;
  t = 0;
  seed: number;
  lean = new Spring(0, 90, 11);
  fwd = new Spring(0, 60, 10);
  headTilt = new Spring(0, 120, 12);
  headNod = new Spring(0, 140, 14);
  crouch = new Spring(0, 220, 24);
  stretch = new Spring(0, 260, 16);
  shrugS = new Spring(0, 160, 16);
  look = { x: new Spring(0, 140, 18), y: new Spring(0, 140, 18) };
  lookT: V2 = [0, 0];
  tuft = new Spring(0, 160, 7);
  tuftY = new Spring(0, 200, 8);
  hem = new Spring(0, 120, 6);
  chain = new Spring(0, 70, 3.5);
  hipSway = new Spring(0, 80, 14);
  h = 0; // jump height (up)
  vh = 0;
  jumpState: 'none' | 'crouch' | 'air' | 'land' = 'none';
  jumpT = 0;
  dancing = false;
  bpm = 112;
  flailT = 0;
  hipH = BASE_HIP;
  leanTarget = 0;
  fwdTarget = 0;
  micHolder: 'L' | 'R' | null = 'R';
  prop: 'tray' | null = null;
  trayTilt = new Spring(0, 90, 6);
  arms: ArmState[];
  face: Face = { ...NEUTRAL };
  faceT: Face = { ...NEUTRAL };
  faceRate = 14;
  vis = { open: 0, wide: 1, amt: 0, tOpen: 0, tWide: 1, tAmt: 0 };
  blinkT = -1;
  nextBlink = 1.2;
  blinkQueue = 0;
  gazeJit: V2 = [0, 0];
  nextSacc = 0.6;
  lightAmt = 0;
  ev?: (e: ActorEvent) => void;
  stepL = { p: 0 };
  lastPrevPhase = [0, 0];
  feet = [
    { x: 0, lift: 0, ang: 0, ay: ANK },
    { x: 0, lift: 0, ang: 0, ay: ANK },
  ];
  hip: V2 = [0, -BASE_HIP];
  drops: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  dropT = 0;
  prevX: number;
  prevVx = 0;
  micPos: V2 = [0, 0];
  headC: V2 = [0, 0];
  stepQueue: { x: number; g: Gait }[] = [];
  extraLean = 0;

  constructor(public spec: ActorSpec, x: number, floorY: number, seed = 1) {
    this.x = x;
    this.prevX = x;
    this.floorY = floorY;
    this.seed = seed;
    const mk = (): ArmState => ({
      g: 'rest',
      tx: new Spring(26, 150, 15),
      ty: new Spring(182, 150, 15),
      hand: { n: 0, thumb: false },
      elbow: [0, 0],
      wrist: [0, 0],
      shoulder: [0, 0],
    });
    this.arms = [mk(), mk()];
    this.nextBlink = 1 + (seed % 5) * 0.4;
  }

  // ----------------- director API -----------------
  emote(name: string, k = 1, rate = 14) {
    this.faceT = faceOf(name, k);
    this.faceRate = rate;
  }
  emoteMix(a: string, b: string, m: number, rate = 14) {
    const A = faceOf(a);
    const B = faceOf(b);
    const o = { ...A } as Face;
    (Object.keys(o) as (keyof Face)[]).forEach((k) => (o[k] = lerp(A[k], B[k], m)));
    this.faceT = o;
    this.faceRate = rate;
  }
  gesture(side: 'L' | 'R' | 'B', name: string) {
    if (side !== 'R') this.arms[0].g = name;
    if (side !== 'L') this.arms[1].g = name;
  }
  beat(side: 'L' | 'R' | 'B' = 'R', k = 1) {
    const hit = (a: ArmState) => {
      a.ty.kick(-380 * k);
      a.tx.kick(120 * k);
    };
    if (side !== 'R') hit(this.arms[0]);
    if (side !== 'L') hit(this.arms[1]);
    this.headNod.kick(1.2 * k);
  }
  walkTo(x: number, gait: Gait = 'walk', mul = 1) {
    this.targetX = x;
    this.gait = gait;
    this.gaitSpeedMul = mul;
  }
  stop() {
    this.targetX = null;
  }
  setLook(x: number, y: number) {
    this.lookT = [x, y];
  }
  blink(n = 1) {
    this.blinkQueue += n - 1;
    if (this.blinkT < 0) this.blinkT = 0;
  }
  setViseme(open: number, wide: number, amt: number) {
    this.vis.tOpen = open;
    this.vis.tWide = wide;
    this.vis.tAmt = amt;
  }
  jump() {
    if (this.jumpState !== 'none') return;
    this.jumpState = 'crouch';
    this.jumpT = 0;
    this.gesture('B', 'back');
  }
  stumble() {
    this.flailT = 1.1;
    this.lean.kick(4.2 * this.dirSign);
    this.stretch.kick(-1.2);
    this.walkTo(this.x + this.dirSign * 70, 'angry', 0.75);
    this.ev?.({ type: 'stomp', x: this.x, y: this.floorY, k: 0.6 });
  }
  nod(k = 1) {
    this.headNod.kick(2.4 * k);
  }
  shake(k = 1) {
    this.headTilt.kick(4 * k);
  }
  set mic(v: 'L' | 'R' | null) {
    this.micHolder = v;
  }

  // ----------------- simulation -----------------
  update(dt: number, t: number) {
    this.t = t;
    const sc = this.spec.scale;
    // ---- locomotion
    const g = GAITS[this.gait];
    if (this.targetX !== null) {
      const dist = this.targetX - this.x;
      if (Math.abs(dist) < 2.5) {
        this.x = this.targetX;
        this.targetX = null;
      } else {
        const dir = Math.sign(dist);
        const want = dir * Math.max(45, g.speed * this.gaitSpeedMul * smooth(Math.abs(dist) / 110 + 0.0001) ** 0.7) * sc;
        this.vx = approach(this.vx, want, 7, dt);
        this.dirSign = dir;
      }
    } else {
      this.vx = approach(this.vx, 0, 9, dt);
      if (Math.abs(this.vx) < 1) this.vx = 0;
    }
    this.x += this.vx * dt;
    const vl = Math.abs(this.vx) / sc;
    const acc = (this.vx - this.prevVx) / Math.max(dt, 1e-4);
    this.prevVx = this.vx;

    const moving = vl > 10;
    const turnT = moving ? Math.sign(this.vx) * 0.82 : this.turnIdle;
    this.turnVel += ((turnT - this.turn) * 90 - this.turnVel * 15) * dt;
    this.turn += this.turnVel * dt;
    if (moving) this.dirSign = Math.sign(this.vx);
    const turnAmt = clamp(Math.abs(this.turn) / 0.8, 0, 1);

    // ---- stride (feet are planted during stance: stance foot moves back at exactly ground speed)
    const prevPhase = this.phase;
    if (moving) this.phase += dt / g.T;
    const S = Math.min(220, vl * g.s * g.T);
    const liftScale = clamp(vl / 70, 0, 1);
    const stanceHalf = 40 * (1 - 0.6 * Math.abs(this.turn)) + 6;
    const idleW = 1 - clamp(vl / 30, 0, 1);

    // dance / idle sway
    let sway = 0;
    let liftIdle = [0, 0];
    const beat = (t * this.bpm) / 60;
    if (this.dancing) {
      sway = Math.sin(Math.PI * beat) * 34;
      liftIdle = [26 * Math.max(0, sway / 34), 26 * Math.max(0, -sway / 34)];
    } else {
      sway = (Math.sin(t * 0.55 + this.seed) * 11 + Math.sin(t * 0.23 + this.seed * 2) * 5) * idleW;
      liftIdle = [4 * Math.max(0, sway / 14), 4 * Math.max(0, -sway / 14)];
    }
    const hipX = this.hipSway.step(sway, dt);

    // jump state machine
    const gravity = 2900;
    if (this.jumpState === 'crouch') {
      this.jumpT += dt;
      this.crouch.step(1, dt);
      if (this.jumpT > 0.22) {
        this.jumpState = 'air';
        this.vh = 1010;
        this.stretch.kick(2.2);
        this.gesture('B', 'up');
        this.ev?.({ type: 'jump', x: this.x, y: this.floorY, k: 1 });
      }
    } else if (this.jumpState === 'air') {
      this.h += this.vh * dt;
      this.vh -= gravity * dt;
      if (this.h <= 0) {
        this.h = 0;
        this.jumpState = 'land';
        this.jumpT = 0;
        this.crouch.x = 0.95;
        this.crouch.v = 0;
        this.stretch.kick(-3.4);
        this.gesture('B', 'rest');
        this.ev?.({ type: 'land', x: this.x, y: this.floorY, k: 1 });
      }
    } else if (this.jumpState === 'land') {
      this.jumpT += dt;
      if (this.jumpT > 0.35) this.jumpState = 'none';
    }
    const inAir = this.h > 0.5;

    const legLift: number[] = [0, 0];
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i];
      const side = i === 0 ? -1 : 1;
      const p = (((this.phase + i * 0.5) % 1) + 1) % 1;
      let dx = 0, lift = 0, ang = 0;
      if (p < g.s) {
        const u = p / g.s;
        dx = S / 2 - S * u;
        ang = u < 0.14 ? -0.3 * (1 - u / 0.14) : u > 0.72 ? ((u - 0.72) / 0.28) * 0.55 : 0;
      } else {
        const u = (p - g.s) / (1 - g.s);
        const e = smooth(u);
        dx = -S / 2 + S * e;
        lift = Math.sin(Math.PI * u) * g.lift * liftScale;
        ang = lerp(0.55, -0.3, e) * liftScale;
      }
      // footstep event on heel strike
      const prevP = (((prevPhase + i * 0.5) % 1) + 1) % 1;
      if (moving && p < prevP && vl > 40) {
        this.ev?.({ type: 'step', x: this.x + (side * stanceHalf + dx * this.dirSign) * sc, y: this.floorY, k: clamp(vl / 300, 0.3, 2.2) });
      }
      f.x = side * stanceHalf + dx * this.dirSign;
      legLift[i] = lift + liftIdle[i] * (moving ? 0 : 1);
      f.ang = ang;
      if (inAir) {
        legLift[i] = this.h * 0.96 + 46 + (i === 0 ? 0 : 10);
        f.ang = 0.35;
        f.x = side * stanceHalf * 0.8 + (i === 0 ? -8 : 10);
      } else if (this.jumpState === 'crouch') {
        legLift[i] = 0;
      }
      f.lift = legLift[i];
    }

    // ---- hip height respecting leg reach for planted feet (no floating, no sliding)
    const crouchBase = g.crouch * (moving ? 1 : 0);
    const crouchAmt = clamp(this.crouch.step(this.jumpState === 'crouch' ? 1 : (this.dancing ? 0.16 + 0.15 * Math.sin(TAU * beat) : crouchBase + (this.jumpState === 'land' ? 0 : 0)), dt), -0.2, 1.1);
    const stepBob = moving ? 6 * Math.cos(this.phase * TAU * 2) : 0;
    let hipTarget = BASE_HIP - crouchAmt * 105 + (g.bend > 0.9 && moving ? -45 : 0) + stepBob * 0.5 + (this.dancing ? 0 : Math.sin(t * 1.7) * 1.4);
    if (inAir) hipTarget = BASE_HIP + this.h - 24;
    this.hipH = approach(this.hipH, hipTarget, inAir ? 60 : 36, dt);
    let hipH = this.hipH;
    if (!inAir) {
      for (let i = 0; i < 2; i++) {
        const f = this.feet[i];
        if (f.lift < 2) {
          const hx = (i === 0 ? -1 : 1) * 26 * (1 - 0.7 * Math.abs(this.turn)) + hipX;
          const dx = f.x - hx;
          const reach = 0.996 * (L1 + L2);
          const heel = Math.max(0, Math.sin(f.ang)) * 40 + Math.max(0, -Math.sin(f.ang)) * 18;
          const lim = Math.sqrt(Math.max(1, reach * reach - dx * dx)) + ANK + heel;
          hipH = Math.min(hipH, lim);
        }
      }
    }
    this.hipH = hipH;
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i];
      f.ay = ANK + f.lift + Math.max(0, Math.sin(f.ang)) * 40 + Math.max(0, -Math.sin(f.ang)) * 18;
    }
    this.hip = [hipX, -hipH];

    // ---- torso / head springs
    const gaitLean = moving ? g.lean * this.dirSign * clamp(vl / g.speed, 0, 1.2) : 0;
    const sideTilt = moving ? -0.035 * Math.sin(this.phase * TAU) * (g.bend > 0.9 ? 0.5 : 1) : 0;
    const leanT =
      gaitLean + sideTilt + this.leanTarget + (this.dancing ? 0.05 * Math.sin(Math.PI * beat) : 0) +
      (this.jumpState === 'crouch' ? 0.18 * this.dirSign : 0) + Math.sin(t * 0.9 + this.seed) * 0.008 * idleW;
    this.lean.step(leanT, dt);
    this.fwd.step(this.fwdTarget, dt);
    this.shrugS.step(this.arms[0].g === 'shrug' ? 1 : 0, dt);
    this.stretch.step(0, dt);
    this.hem.step(clamp(-acc * 0.00045 + this.lean.v * -0.05, -0.6, 0.6), dt);
    this.chain.step(clamp(-acc * 0.0012 - this.lean.x * 0.9, -0.9, 0.9), dt);
    this.trayTilt.step(clamp(-acc * 0.0006, -0.3, 0.3), dt);
    this.headNod.step(this.dancing ? 0.12 * Math.sin(TAU * beat) : this.fwdTarget * 0.12, dt);
    this.headTilt.step(this.dancing ? 0.08 * Math.sin(Math.PI * beat) : Math.sin(t * 0.8 + this.seed) * 0.015 * idleW, dt);
    this.look.x.step(this.lookT[0] + this.gazeJit[0], dt);
    this.look.y.step(this.lookT[1] + this.gazeJit[1], dt);
    this.nextSacc -= dt;
    if (this.nextSacc < 0) {
      this.nextSacc = 0.4 + ((Math.sin(t * 91.7 + this.seed * 13) + 1) / 2) * 1.2;
      this.gazeJit = [Math.sin(t * 57.3 + this.seed) * 0.12, Math.cos(t * 43.1 + this.seed) * 0.1];
    }

    // pelvis + shoulders
    const swd = 78 * (1 - 0.5 * Math.abs(this.turn));
    const pelvis = this.hip;
    const lr = this.lean.x;
    const cr = Math.cos(lr);
    const sr = Math.sin(lr);
    const rot = (px: number, py: number): V2 => [pelvis[0] + px * cr - py * sr, pelvis[1] + px * sr + py * cr];
    const breath = Math.sin(t * 2.1 + this.seed) * 1.0;
    const shrugUp = this.shrugS.x * 22;
    const shoulderY = -TL + 18 - breath * 1.4 - shrugUp;
    const shL = rot(-swd * 0.92 + this.turn * 6, shoulderY);
    const shR = rot(swd * 0.92 + this.turn * 6, shoulderY);
    this.arms[0].shoulder = shL;
    this.arms[1].shoulder = shR;

    // head
    const nod = this.headNod.x;
    const R = this.spec.headR;
    const neckB = rot(this.turn * 4, -TL + 4 - breath * 1.2 - shrugUp * 0.5);
    const headRot = lr * 0.55 + this.headTilt.x;
    const hb = moving ? Math.abs(Math.sin(this.phase * TAU * 2)) * -g.head * 0.7 : 0;
    this.headC = [
      neckB[0] + Math.sin(headRot) * (R + 14) + nod * 4 + this.turn * 5,
      neckB[1] - Math.cos(headRot) * (R + 14) + nod * R * 0.1 + hb + Math.abs(this.face.chin) * 0,
    ];

    // ---- arms
    for (let i = 0; i < 2; i++) {
      const a = this.arms[i];
      const side = i === 0 ? -1 : 1;
      let gx = 0, gy = 0, k = 140, d = 15;
      let hand: HandShape = { n: 0, thumb: false };
      const gname = this.flailT > 0 ? 'flail' : this.dancing && a.g === 'rest' ? 'dance' : a.g === 'rest' && moving ? 'swing' : a.g;
      if (gname === 'swing') {
        const fwdv = Math.cos(TAU * (this.phase + i * 0.5 + 0.5));
        const A = 60 * g.arm;
        const bend = g.bend;
        gx = side * 26 * (1 - 0.5 * turnAmt) + this.dirSign * fwdv * A * turnAmt * (1 + bend * 0.4);
        gy = (182 - bend * 78) - Math.max(0, fwdv) * (20 + bend * 40) * (1 - 0.5 * turnAmt) - Math.abs(fwdv) * 6;
        k = 420; d = 34;
        hand = { n: 0, thumb: false };
        if (this.prop === 'tray' && i === 1) { gx = side * 62; gy = 96; }
        if (this.micHolder && ((this.micHolder === 'L' && i === 0) || (this.micHolder === 'R' && i === 1))) {
          gx = side * 30 - 10 * side + this.dirSign * fwdv * 16; gy = 78 - Math.max(0, fwdv) * 22;
        }
      } else if (gname === 'flail') {
        const ph = t * 16 + i * 2.1;
        gx = side * (80 + 60 * Math.sin(ph)); gy = -20 + 130 * Math.cos(ph * 0.9);
        hand = { n: 4, thumb: true }; k = 260; d = 18;
      } else if (gname === 'dance') {
        const ph = Math.PI * beat + i * Math.PI;
        gx = side * (96 + 24 * Math.sin(ph)); gy = -60 - 70 * Math.sin(ph + 0.6);
        if (Math.floor(beat / 4) % 2 === 1) { gx = side * 40 * Math.cos(ph); gy = -130 + 50 * Math.sin(ph * 2); }
        hand = { n: 1, thumb: false }; k = 260; d = 20;
      } else {
        const gd = GEST[gname] || GEST.rest;
        gx = side * gd.x; gy = gd.y; hand = { n: gd.n, thumb: gd.thumb };
        if (gname === 'rub') { gx += side * Math.sin(t * 9 + i) * 9; gy += Math.cos(t * 9) * 5; }
        if (gname === 'write') { gx += Math.sin(t * 12) * 14; gy += Math.sin(t * 7) * 5; }
        if (gname === 'clap') { gx += side * (-10 + Math.sin(t * 11) * 22); }
        if (gname === 'wave') { gx += side * Math.sin(t * 9) * 26; }
        if (gname === 'rubNeck') { gx += Math.sin(t * 8) * 7; gy += Math.cos(t * 8) * 6; }
        if (gname === 'shrug') { gy -= this.shrugS.x * 8; }
        // micro life while holding a gesture
        gx += Math.sin(t * 1.9 + i * 1.7 + this.seed) * 3.5;
        gy += Math.sin(t * 1.4 + i * 2.3 + this.seed) * 4;
        if (gname === 'rest') gy += breath * 2;
      }
      a.tx.k = k; a.tx.d = d; a.ty.k = k; a.ty.d = d;
      const px = a.tx.step(gx, dt);
      const py = a.ty.step(gy, dt);
      a.hand = hand;
      const sh = a.shoulder;
      const tgt: V2 = [sh[0] + px, sh[1] + py];
      const sideX = side;
      const out = ik2(sh[0], sh[1], tgt[0], tgt[1], AL1, AL2, (m) => m[1] + sideX * (m[0] - sh[0]) * 0.55);
      a.elbow = out.mid;
      a.wrist = out.end;
    }
    if (this.flailT > 0) this.flailT -= dt;

    // mic position (follows holding hand's forearm)
    if (this.micHolder) {
      const a = this.arms[this.micHolder === 'L' ? 0 : 1];
      const dx = a.wrist[0] - a.elbow[0];
      const dy = a.wrist[1] - a.elbow[1];
      let ax = dx, ay = dy;
      const len = Math.hypot(ax, ay) || 1;
      ax /= len; ay /= len;
      if (ay > -0.05) { ax = -ax; ay = -ay; }
      this.micPos = [a.wrist[0], a.wrist[1]];
      (this as unknown as { micAxis: V2 }).micAxis = [ax, ay];
    }

    // hair secondary motion
    const headVx = (this.headC[0] - (this as unknown as { pHx?: number }).pHx!) / Math.max(dt, 1e-4) || 0;
    const headVy = (this.headC[1] - (this as unknown as { pHy?: number }).pHy!) / Math.max(dt, 1e-4) || 0;
    (this as unknown as { pHx: number }).pHx = this.headC[0];
    (this as unknown as { pHy: number }).pHy = this.headC[1];
    this.tuft.step(clamp(-headVx * 0.0011 - this.lean.v * 0.04 + this.windPush * 0.35, -0.9, 0.9), dt);
    this.tuftY.step(clamp(-headVy * 0.02, -14, 14), dt);

    // ---- face
    this.updateFace(dt);
    // tears obey gravity
    this.dropT -= dt;
    if (this.face.tears > 0.5 && this.dropT < 0) {
      this.dropT = 0.28;
      for (const s of [-1, 1]) {
        this.drops.push({ x: this.headC[0] + s * R * 0.36, y: this.headC[1] + R * 0.25, vx: s * 8, vy: 20, life: 1.2 });
      }
    }
    for (const dr of this.drops) {
      dr.vy += 1800 * dt;
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;
      dr.life -= dt;
    }
    this.drops = this.drops.filter((d2) => d2.life > 0 && d2.y < 5);
    this.prevX = this.x;
  }

  windPush = 0.2;

  private updateFace(dt: number) {
    const f = this.face;
    const T = this.faceT;
    const slow = new Set(['blush', 'red', 'pale', 'wet', 'tears', 'sweat']);
    (Object.keys(f) as (keyof Face)[]).forEach((k) => {
      const rate = slow.has(k) ? this.faceRate * 0.35 : this.faceRate;
      f[k] = approach(f[k], T[k], rate, dt);
    });
    // visemes
    const v = this.vis;
    v.open = approach(v.open, v.tOpen, 34, dt);
    v.wide = approach(v.wide, v.tWide, 30, dt);
    v.amt = approach(v.amt, v.tAmt, 22, dt);
    // blink (2-4 s), continues while moving/fighting
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blinkT < 0) {
      this.blinkT = 0;
      this.nextBlink = 2 + ((Math.sin(this.t * 12.9898 + this.seed * 78.233) + 1) / 2) * 2;
      if (Math.sin(this.t * 7.3 + this.seed) > 0.8) this.blinkQueue = 1;
    }
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      if (this.blinkT > 0.135) {
        if (this.blinkQueue > 0) { this.blinkQueue--; this.blinkT = 0; } else this.blinkT = -1;
      }
    }
  }

  private blinkAmt() {
    const b = this.blinkT;
    if (b < 0) return 0;
    if (b < 0.035) return b / 0.035;
    if (b < 0.085) return 1;
    return Math.max(0, 1 - (b - 0.085) / 0.05);
  }

  effFace(): Face {
    const f = { ...this.face };
    const b = this.blinkAmt();
    f.eyeL = f.eyeL * (1 - b);
    f.eyeR = f.eyeR * (1 - b * 0.98);
    const v = this.vis;
    if (v.amt > 0.02) {
      const open = Math.max(f.mouthOpen * 0.45, v.open * (0.85 + 0.25 * Math.max(0, f.mouthOpen)));
      f.mouthOpen = lerp(f.mouthOpen, open, v.amt);
      f.mouthW = lerp(f.mouthW, v.wide * (0.55 + 0.45 * f.mouthW), v.amt);
    }
    // asymmetry + life: brows never frozen, one mouth corner leads
    f.browL += Math.sin(this.t * 1.3 + this.seed) * 0.04;
    f.browR += Math.sin(this.t * 1.1 + this.seed * 2) * 0.05 + 0.03;
    f.smileR += 0.04;
    f.pupX = clamp(f.pupX + this.look.x.x, -1, 1);
    f.pupY = clamp(f.pupY + this.look.y.x, -1, 1);
    return f;
  }

  // ----------------- rendering -----------------
  contacts() {
    const sc = this.spec.scale;
    return this.feet.map((f) => ({
      x: this.x + (f.x + 14 * this.dirSign * (Math.abs(this.turn) > 0.3 ? 1 : 0)) * sc,
      y: this.floorY,
      lift: f.lift * sc,
      w: 62 * sc,
    }));
  }

  draw(ctx: Ctx, view: 'front' | 'back' | 'side' = 'front') {
    const sc = this.spec.scale;
    const sp = this.spec;
    style.tintAmt = this.lightAmt;
    const stretch = clamp(this.stretch.x, -0.14, 0.14);
    const fwd = this.fwd.x;
    ctx.save();
    ctx.translate(this.x, this.floorY);
    ctx.scale(sc * (1 - stretch * 0.5) * (1 + 0.05 * fwd), sc * (1 + stretch) * (1 + 0.05 * fwd));
    const turn = view === 'side' ? 0.9 : this.turn;
    const back = view === 'back' || this.back;
    const farIdx = turn > 0 ? 0 : 1;
    const fa = this.face;
    void fa;

    // legs: far leg first
    const hipJ = (i: number): V2 => {
      const s = i === 0 ? -1 : 1;
      const hh = 26 * (1 - 0.7 * Math.abs(turn));
      const lr = this.lean.x;
      const lx = s * hh;
      return [this.hip[0] + lx * Math.cos(lr * 0.5), this.hip[1] + lx * Math.sin(lr * 0.5)];
    };
    const faceDir = turn !== 0 ? Math.sign(turn) : this.dirSign;
    const drawLeg = (i: number) => {
      const hp = hipJ(i);
      const sd = i === 0 ? -1 : 1;
      const kneePick = (m: V2) => (m[0] - hp[0]) * (sd * 0.6 * (1 - Math.abs(turn)) + faceDir * Math.abs(turn));
      const f = this.feet[i];
      const ankle: V2 = [f.x, -f.ay];
      const { mid, end } = ik2(hp[0], hp[1], ankle[0], ankle[1], L1, L2, kneePick);
      // shin then thigh (so the knee reads as a joint)
      limb(ctx, [mid, end], 44, sp.pants, sp.pantsSh, 5);
      limb(ctx, [hp, mid], 54, sp.pants, sp.pantsSh, 5);
      // knee patch crease
      if (!style.sil) {
        ctx.beginPath();
        ctx.arc(mid[0], mid[1], 8, 0, TAU);
        ctx.strokeStyle = C(sp.pantsSh);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      // cuff
      this.drawShoe(ctx, end[0], end[1], f.ang, turn, i === 0 ? -1 : 1, faceDir);
    };
    drawLeg(farIdx);

    // far arm behind torso when turned
    const drawArm = (i: number) => this.drawArm(ctx, i);
    if (Math.abs(turn) > 0.35 && !back) drawArm(farIdx);
    drawLeg(1 - farIdx);

    this.drawTorso(ctx, turn, back);

    // neck + head
    const lr = this.lean.x;
    const R = sp.headR;
    const shC: V2 = [(this.arms[0].shoulder[0] + this.arms[1].shoulder[0]) / 2, (this.arms[0].shoulder[1] + this.arms[1].shoulder[1]) / 2 - 6];
    limb(ctx, [shC, [this.headC[0] * 0.75 + shC[0] * 0.25, this.headC[1] + R * 0.7]], 40, sp.skinSh, sp.skinSh, 5);
    const ef = back ? this.face : this.effFace();
    const headRot = lr * 0.55 + this.headTilt.x;
    drawHead(ctx, sp.head, ef, {
      x: this.headC[0], y: this.headC[1], r: R, rot: headRot,
      turn: clamp(turn + this.look.x.x * 0.28, -1, 1), back,
      tuft: this.tuft.x, tuftY: this.tuftY.x, t: this.t,
    });

    if (!(Math.abs(turn) > 0.35 && !back)) drawArm(farIdx);
    drawArm(1 - farIdx);

    // tear drops (world gravity, local space)
    if (!style.sil) {
      for (const d of this.drops) {
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, 5, 8, 0, 0, TAU);
        ctx.fillStyle = '#8fd3ff';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = C(INK);
        ctx.stroke();
      }
    }
    ctx.restore();
    style.tintAmt = 0;
  }

  private drawShoe(ctx: Ctx, ax: number, ay: number, ang: number, turn: number, s: number, faceDir: number) {
    const sp = this.spec;
    ctx.save();
    ctx.translate(ax, ay);
    const front = 1 - Math.abs(turn);
    const sx = (0.62 + 0.38 * Math.abs(turn)) * faceDir;
    ctx.translate(s * 5 * front, 0);
    ctx.scale(sx, 1);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(-20, -14);
    ctx.lineTo(12, -14);
    ctx.quadraticCurveTo(26, 0, 42, 8);
    ctx.quadraticCurveTo(52, 12, 50, 26);
    ctx.lineTo(-22, 26);
    ctx.quadraticCurveTo(-26, 4, -20, -14);
    ctx.closePath();
    ctx.fillStyle = C(sp.shoes);
    ctx.fill();
    if (!style.sil) {
      ctx.save();
      ctx.clip();
      ctx.beginPath();
      ctx.rect(-40, 8, 110, 30);
      ctx.fillStyle = C(sp.shoesSh);
      ctx.fill();
      // white sole + toe cap
      ctx.fillStyle = C('#f4f1ea');
      ctx.fillRect(-40, 17, 110, 12);
      ctx.beginPath();
      ctx.ellipse(44, 14, 12, 9, 0, 0, TAU);
      ctx.fillStyle = C('#f4f1ea');
      ctx.fill();
      ctx.restore();
      // laces
      ctx.strokeStyle = C('#f4f1ea');
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(-2 + k * 9, -6 + k * 3);
        ctx.lineTo(6 + k * 9, -9 + k * 3);
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.moveTo(-20, -14);
    ctx.lineTo(12, -14);
    ctx.quadraticCurveTo(26, 0, 42, 8);
    ctx.quadraticCurveTo(52, 12, 50, 26);
    ctx.lineTo(-22, 26);
    ctx.quadraticCurveTo(-26, 4, -20, -14);
    ctx.closePath();
    if (!style.sil) {
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = C(INK);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawTorso(ctx: Ctx, turn: number, back: boolean) {
    const sp = this.spec;
    const swd = 78 * (1 - 0.5 * Math.abs(turn));
    const hw = 62 * (1 - 0.35 * Math.abs(turn));
    const lr = this.lean.x;
    const breath = 1 + Math.sin(this.t * 2.1 + this.seed) * 0.012;
    ctx.save();
    ctx.translate(this.hip[0], this.hip[1]);
    ctx.rotate(lr);
    // pelvis (jeans)
    roundRectPath(ctx, -hw * 0.95, -34, hw * 1.9, 78, 26);
    ctx.fillStyle = C(sp.pants);
    ctx.fill();
    if (!style.sil) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = C(INK);
      ctx.stroke();
    }
    ctx.scale(1, breath);
    const gapC = turn * swd * 0.55;
    const gapW = 28 * (1 - 0.4 * Math.abs(turn));
    const flap = this.hem.x * 26;
    const body = (dx = 0, dy = 0) => {
      ctx.moveTo(-swd + dx, -TL + 24 + dy);
      ctx.quadraticCurveTo(-swd * 1.04 + dx, -TL + 2 + dy, -swd * 0.55 + dx, -TL + dy);
      ctx.lineTo(swd * 0.55 + dx, -TL + dy);
      ctx.quadraticCurveTo(swd * 1.04 + dx, -TL + 2 + dy, swd + dx, -TL + 24 + dy);
      ctx.lineTo(hw * 1.08 + flap * 0.6 + dx, 10 + dy);
      ctx.quadraticCurveTo(flap * 0.3 + dx, 26 + dy + Math.abs(flap) * 0.15, -hw * 1.08 + flap * 0.6 + dx, 10 + dy);
      ctx.closePath();
    };
    if (back) {
      ctx.beginPath();
      body();
      ctx.fillStyle = C(sp.jacket);
      ctx.fill();
      if (!style.sil) {
        ctx.lineWidth = 5; ctx.strokeStyle = C(INK); ctx.stroke();
        // back seam + collar + logo stripe
        ctx.strokeStyle = C(sp.jacketSh); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, -TL + 6); ctx.lineTo(0, 12); ctx.stroke();
        ctx.fillStyle = C(sp.tee);
        ctx.beginPath(); ctx.ellipse(0, -TL * 0.55, 34, 22, 0, 0, TAU); ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = C(INK); ctx.stroke();
        ctx.save(); ctx.beginPath(); body(); ctx.clip();
        ctx.beginPath(); ctx.rect(-300, -300, 600, 600); body(-26, -14); ctx.fillStyle = C(sp.jacketSh); ctx.fill('evenodd');
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    // tee underneath
    ctx.beginPath();
    body();
    ctx.fillStyle = C(sp.tee);
    ctx.fill();
    // jacket halves
    const half = (s: number) => {
      ctx.beginPath();
      const ox = gapC + s * gapW;
      ctx.moveTo(s * swd, -TL + 24);
      ctx.quadraticCurveTo(s * swd * 1.04, -TL + 2, s * swd * 0.55, -TL);
      ctx.lineTo(ox, -TL);
      ctx.lineTo(ox + s * 6 * (1 - 0.0) + (s * 0), 20);
      ctx.quadraticCurveTo(s * hw * 0.5 + flap * 0.3, 26 + Math.abs(flap) * 0.15, s * hw * 1.08 + flap * 0.6, 10);
      ctx.closePath();
    };
    for (const s of [-1, 1]) {
      half(s);
      ctx.fillStyle = C(sp.jacket);
      ctx.fill();
      if (!style.sil) {
        ctx.save();
        half(s);
        ctx.clip();
        ctx.beginPath();
        ctx.rect(-300, -300, 600, 600);
        const dxl = LIGHT[0] * 22, dyl = LIGHT[1] * 16;
        ctx.save();
        ctx.translate(dxl, dyl);
        half(s);
        ctx.restore();
        ctx.fillStyle = C(sp.jacketSh);
        ctx.fill('evenodd');
        // lit highlight stripe on the lit shoulder
        if (s < 0) {
          ctx.beginPath();
          ctx.moveTo(-swd * 0.9, -TL + 34);
          ctx.quadraticCurveTo(-swd * 0.5, -TL + 14, -swd * 0.3, -TL + 8);
          ctx.strokeStyle = C(sp.jacketHi);
          ctx.lineWidth = 10;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    if (!style.sil) {
      // outline: whole body silhouette
      ctx.beginPath();
      body();
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = C(INK);
      ctx.stroke();
      // jacket front edges (zipper line)
      ctx.lineWidth = 4;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(gapC + s * gapW, -TL);
        ctx.lineTo(gapC + s * gapW + s * 6, 20);
        ctx.stroke();
      }
      // tee neckline V + shirt shade under jacket edge
      ctx.beginPath();
      ctx.moveTo(gapC - gapW, -TL);
      ctx.quadraticCurveTo(gapC, -TL + 42, gapC + gapW, -TL);
      ctx.fillStyle = C(sp.teeSh);
      ctx.fill();
      // hem rib band
      ctx.beginPath();
      ctx.moveTo(-hw * 1.08 + flap * 0.6, 3);
      ctx.quadraticCurveTo(flap * 0.3, 20 + Math.abs(flap) * 0.15, hw * 1.08 + flap * 0.6, 3);
      ctx.strokeStyle = C(sp.jacketSh);
      ctx.lineWidth = 11;
      ctx.stroke();
      // belly fold shadow (moves with the lean)
      ctx.beginPath();
      ctx.moveTo(hw * 0.55, -52);
      ctx.quadraticCurveTo(hw * 0.2 + lr * 40, -34, hw * 0.45, -6);
      ctx.strokeStyle = C(sp.jacketSh);
      ctx.lineWidth = 6;
      ctx.stroke();
      // chain pendant (pendulum)
      ctx.save();
      ctx.translate(gapC, -TL + 6);
      ctx.rotate(this.chain.x);
      ctx.beginPath();
      ctx.moveTo(-gapW * 0.9, 0);
      ctx.quadraticCurveTo(0, 62, gapW * 0.9, 0);
      ctx.strokeStyle = C(sp.gold);
      ctx.lineWidth = 3;
      ctx.stroke();
      circle(ctx, 0, 58, 10, sp.gold, true, 3);
      ctx.restore();
      if (sp.tie) {
        ctx.beginPath();
        ctx.moveTo(gapC - 10, -TL + 8); ctx.lineTo(gapC + 10, -TL + 8); ctx.lineTo(gapC + 14, -TL + 70); ctx.lineTo(gapC, -TL + 84); ctx.lineTo(gapC - 14, -TL + 70); ctx.closePath();
        ctx.fillStyle = C(sp.tie); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C(INK); ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawArm(ctx: Ctx, i: number) {
    const sp = this.spec;
    const a = this.arms[i];
    const side = i === 0 ? -1 : 1;
    const sh = a.shoulder, el = a.elbow, wr = a.wrist;
    const sleeve = sp.tie ? sp.tee : sp.jacket;
    const sleeveSh = sp.tie ? sp.teeSh : sp.jacketSh;
    const fx = wr[0] - el[0], fy = wr[1] - el[1];
    const fl = Math.hypot(fx, fy) || 1;
    const ang = Math.atan2(fy, fx);
    limb(ctx, [el, wr], 34, sleeve, sleeveSh, 5);
    limb(ctx, [sh, el], 40, sleeve, sleeveSh, 5);
    if (!style.sil) {
      // ribbed cuff at the wrist
      const cb: V2 = [wr[0] - (fx / fl) * 14, wr[1] - (fy / fl) * 14];
      limb(ctx, [cb, wr], 38, sp.tie ? sp.tee : sp.jacketSh, sp.jacketSh, 4);
      // elbow crease
      ctx.beginPath();
      ctx.arc(el[0], el[1], 6, 0, TAU);
      ctx.strokeStyle = C(sleeveSh);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const holding = this.micHolder === (i === 0 ? 'L' : 'R');
    if (holding) {
      const ax = (this as unknown as { micAxis: V2 }).micAxis || [0, -1];
      drawMic(ctx, wr[0], wr[1], ax[0], ax[1]);
    }
    drawHand(ctx, wr[0] + (fx / fl) * 8, wr[1] + (fy / fl) * 8, ang, holding ? { n: 0, thumb: false } : a.hand, side, sp.skin, sp.skinSh, 1);
    if (this.prop === 'tray' && i === 1) {
      ctx.save();
      ctx.translate(wr[0], wr[1] - 20);
      ctx.rotate(this.trayTilt.x);
      ctx.beginPath();
      ctx.ellipse(0, 0, 84, 12, 0, 0, TAU);
      ctx.fillStyle = C('#c9cbd6');
      ctx.fill();
      if (!style.sil) { ctx.lineWidth = 4; ctx.strokeStyle = C(INK); ctx.stroke(); }
      for (const gx of [-30, 26]) {
        const wob = Math.sin(this.t * 14 + gx) * this.trayTilt.v * 2;
        ctx.beginPath();
        ctx.moveTo(gx - 14, -4); ctx.lineTo(gx + 14, -4); ctx.lineTo(gx + 10 + wob, -52); ctx.lineTo(gx - 10 + wob, -52); ctx.closePath();
        ctx.fillStyle = C('#bfe9f5'); ctx.fill();
        if (!style.sil) {
          ctx.lineWidth = 4; ctx.strokeStyle = C(INK); ctx.stroke();
          ctx.fillStyle = C('#f2a93b'); ctx.fillRect(gx - 12 + wob * 0.6, -36, 24, 28);
        }
      }
      ctx.restore();
    }
  }
}

export function drawMic(ctx: Ctx, x: number, y: number, ax: number, ay: number) {
  const ang = Math.atan2(ay, ax);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  // body (pointing along +x)
  roundRectPath(ctx, -34, -11, 92, 22, 10);
  ctx.fillStyle = C('#26262e');
  ctx.fill();
  if (!style.sil) {
    ctx.lineWidth = 4; ctx.strokeStyle = C(INK); ctx.stroke();
    ctx.fillStyle = C('#4a4a58');
    ctx.fillRect(-30, 2, 84, 7); // cel shadow side
    ctx.fillStyle = C('#d6d8e0');
    ctx.fillRect(40, -11, 8, 22);
  }
  // mesh ball
  ctx.beginPath();
  ctx.arc(70, 0, 22, 0, TAU);
  ctx.fillStyle = C('#b7bac6');
  ctx.fill();
  if (!style.sil) {
    ctx.lineWidth = 4; ctx.strokeStyle = C(INK); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(70, 0, 20, 0, TAU); ctx.clip();
    ctx.strokeStyle = C('#8b8e9c'); ctx.lineWidth = 2;
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath(); ctx.moveTo(50, k * 7 - 20); ctx.lineTo(90, k * 7 + 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(50, k * 7 + 20); ctx.lineTo(90, k * 7 - 20); ctx.stroke();
    }
    ctx.fillStyle = C('#f2f3f8');
    ctx.beginPath(); ctx.arc(62, -8, 6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
