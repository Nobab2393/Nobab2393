// ───────── PERFORMER: living character state (springs, foot planting, blink, face, hair) ─────────
import { R, ENV } from './draw';
import { EXKEYS, Expr, Look, Mouth, VIS, expr } from './face';
import { DrawIn, FootS, GROUPS, Outfit, PoseT, REST, RigOut, drawBody, micHeadPos, solveRig } from './rig';
import { V3, clamp, easeInOut, lerp, lerpAng, mulberry32, noise, rgba, sat, Spring } from './util';

type Ctx = CanvasRenderingContext2D;

const KEY_GROUP: Record<string, string> = {};
for (const g of Object.keys(GROUPS)) for (const k of GROUPS[g]) KEY_GROUP[k] = g;

export interface Omega { body: number; head: number; armL: number; armR: number; prop: number }

export class Performer {
  look: Look;
  fit: Outfit;
  p: PoseT = { ...REST };
  v: PoseT = {};
  tgt: PoseT = { ...REST };
  om: Omega = { body: 8, head: 13, armL: 11, armR: 11, prop: 9 };
  zeta = 0.78;
  rootX = 540;
  vx = 0;
  goalX: number | null = null;
  maxSpeed = 210;
  feet: [FootS, FootS];
  swing: [{ fx: number; fz: number; u: number; T: number }, { fx: number; fz: number; u: number; T: number }] = [
    { fx: 0, fz: 0, u: 1, T: 0.3 },
    { fx: 0, fz: 0, u: 1, T: 0.3 },
  ];
  // face
  ex: Expr = expr('neutral');
  exT: Expr = expr('neutral');
  exRate = 7;
  mouth: Mouth = { ...VIS.X };
  mouthT: Mouth = { ...VIS.X };
  loud = 1;
  loudT = 1;
  blinkT = 0; // progress 0..1 of current blink, <0 idle
  blinkPhase = -1;
  nextBlink = 1.5;
  blinkSpeed = 1;
  winkL = 0;
  // props
  micHand = 0; // 0 = on stand, 1 = right hand (screen-left at front), 2 = left hand
  penHand = 0;
  // secondary motion
  qx = new Spring(0);
  qy = new Spring(0);
  hem = new Spring(0);
  prevHead: [number, number] | null = null;
  t = 0;
  rnd = mulberry32(77);
  last: RigOut | null = null;
  lastIn: DrawIn | null = null;
  reach: [V3 | null, V3 | null] = [null, null];
  reachW: [number, number] = [0, 0];
  breathAmt = 1;
  swayAmt = 1;
  headNoise = 1;
  speed = 0;
  gy = 1400;
  seed: number;
  bodyScale = 1;

  constructor(look: Look, fit: Outfit, x = 540, seed = 1) {
    this.look = look;
    this.fit = fit;
    this.rootX = x;
    this.seed = seed;
    for (const k of Object.keys(REST)) this.v[k] = 0;
    const mk = (side: number): FootS => ({ x: x + side * 44, z: 0, lift: 0, yaw: 0, pitch: 0, planted: true });
    this.feet = [mk(1), mk(-1)];
    this.nextBlink = 1 + this.rnd() * 2;
  }

  setTarget(partial: Partial<PoseT>) {
    for (const k in partial) this.tgt[k] = partial[k] as number;
  }
  setFace(e: Expr, rate = 7) {
    this.exT = e;
    this.exRate = rate;
  }
  blink(slow = 1) {
    if (this.blinkPhase < 0) {
      this.blinkPhase = 0;
      this.blinkSpeed = slow;
    }
  }
  setVis(name: string, amp = 1) {
    this.mouthT = VIS[name] || VIS.X;
    this.loudT = amp;
  }
  snap(partial: Partial<PoseT>) {
    for (const k in partial) {
      this.p[k] = partial[k] as number;
      this.tgt[k] = partial[k] as number;
      this.v[k] = 0;
    }
  }
  placeFeet() {
    const yaw = this.p.yaw;
    for (let i = 0; i < 2; i++) {
      const sd = i === 0 ? 1 : -1;
      this.feet[i] = { x: this.rootX + Math.cos(yaw) * sd * 44, z: -Math.sin(yaw) * sd * 44, lift: 0, yaw, pitch: 0, planted: true };
      this.swing[i].u = 1;
    }
  }

  update(dt: number) {
    this.t += dt;
    // ── spring each pose channel toward its target
    for (const k in this.tgt) {
      const g = KEY_GROUP[k];
      const w = (this.om as unknown as Record<string, number>)[g] || 10;
      const x = this.p[k], tv = this.tgt[k];
      if (k === 'yaw' || k === 'hYaw') {
        // shortest-way rotation
        const d = tv - x;
        const dd = Math.atan2(Math.sin(d), Math.cos(d));
        const a = w * w * dd - 2 * this.zeta * w * this.v[k];
        this.v[k] += a * dt;
        this.p[k] = x + this.v[k] * dt;
        continue;
      }
      const a = w * w * (tv - x) - 2 * this.zeta * w * this.v[k];
      this.v[k] += a * dt;
      this.p[k] = x + this.v[k] * dt;
    }

    // ── root travel (trapezoid velocity: ease in, ease out, arrive)
    if (this.goalX !== null) {
      const dx = this.goalX - this.rootX;
      const dir = Math.sign(dx);
      const want = dir * Math.min(this.maxSpeed, Math.sqrt(2 * 260 * Math.abs(dx)) + 6);
      const dv = clamp(want - this.vx, -300 * dt, 300 * dt);
      this.vx += dv;
      if (Math.abs(dx) < 1.5 && Math.abs(this.vx) < 14) {
        this.vx = 0;
        this.rootX = this.goalX;
        this.goalX = null;
      }
    } else this.vx *= Math.exp(-dt * 8);
    this.rootX += this.vx * dt;
    this.speed = Math.abs(this.vx);

    // ── procedural stepping: feet stay planted in the WORLD until they must move
    const yaw = this.p.yaw;
    const free = this.p.free > 0.5;
    if (this.wasFree && !free) this.placeFeet();
    this.wasFree = free;
    const sp = this.speed;
    const dirx = Math.sign(this.vx) || 0;
    const ideal = (i: number) => {
      const sd = i === 0 ? 1 : -1;
      const half = 46;
      const bx = this.rootX + Math.cos(yaw) * sd * half + Math.sin(yaw) * 0;
      const bz = -Math.sin(yaw) * sd * half;
      return [bx, bz];
    };
    if (!free) {
      const errs = [0, 0];
      for (let i = 0; i < 2; i++) {
        const id = ideal(i);
        errs[i] = Math.hypot(this.feet[i].x - id[0], this.feet[i].z - id[1]);
      }
      for (let i = 0; i < 2; i++) {
        const f = this.feet[i], s = this.swing[i];
        const id = ideal(i);
        if (f.planted) {
          const other = this.feet[1 - i];
          const thresh = sp > 25 ? 52 : 66;
          if (errs[i] > thresh && other.planted && errs[i] >= errs[1 - i] - 0.01) {
            f.planted = false;
            s.fx = f.x;
            s.fz = f.z;
            s.u = 0;
            s.T = clamp(0.36 - sp / 900, 0.2, 0.36);
          }
        }
        if (!f.planted) {
          s.u += dt / s.T;
          const lead = dirx * Math.min(sp * 0.2, 56);
          const tx = id[0] + lead, tz = id[1];
          const e = easeInOut(Math.min(1, s.u));
          f.x = lerp(s.fx, tx, e);
          f.z = lerp(s.fz, tz, e);
          const liftH = 20 + Math.min(sp, 260) * 0.07;
          f.lift = Math.sin(Math.PI * Math.min(1, s.u)) * liftH;
          f.yaw = lerpAng(f.yaw, yaw, Math.min(1, s.u * 1.5));
          const u = s.u;
          f.pitch = u < 0.3 ? -0.5 * (1 - u / 0.3) : u > 0.78 ? 0.22 * ((u - 0.78) / 0.22) : 0;
          if (s.u >= 1) {
            f.planted = true;
            f.lift = 0;
            f.pitch = 0;
            f.yaw = yaw;
            f.x = tx;
            f.z = tz;
            this.onStep?.(i, sp);
          }
        }
      }
    } else {
      for (let i = 0; i < 2; i++) {
        this.feet[i].lift = 0;
      }
    }

    // ── face: morph toward target (never swaps like stickers)
    const k = 1 - Math.exp(-dt * this.exRate);
    for (const key of EXKEYS) this.ex[key] += (this.exT[key] - this.ex[key]) * k;
    const mk = 1 - Math.exp(-dt / 0.035);
    for (const key of Object.keys(this.mouth) as (keyof Mouth)[]) this.mouth[key] += (this.mouthT[key] - this.mouth[key]) * mk;
    this.loud += (this.loudT - this.loud) * (1 - Math.exp(-dt * 12));

    // ── blink (every 2–4 s, also during walking / talking)
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blinkPhase < 0) {
      this.blink();
      this.nextBlink = 2 + this.rnd() * 2.2;
      if (this.rnd() < 0.18) this.nextBlink = 0.28; // double blink
    }
    if (this.blinkPhase >= 0) {
      this.blinkPhase += dt / (0.2 * this.blinkSpeed);
      if (this.blinkPhase >= 1) this.blinkPhase = -1;
    }
  }

  wasFree = false;
  onStep?: (foot: number, speed: number) => void;

  blinkAmt() {
    if (this.blinkPhase < 0) return 0;
    const u = this.blinkPhase;
    // fast close, 1–2 frames fully shut, slower open
    if (u < 0.28) return u / 0.28;
    if (u < 0.45) return 1;
    return 1 - (u - 0.45) / 0.55;
  }

  /** pose + idle layers → rig */
  solve(gy: number): RigOut {
    const t = this.t;
    const p0 = this.p;
    const p: PoseT = { ...p0 };
    const idle = this.swayAmt * (1 - Math.min(1, this.speed / 60));
    const breath = Math.sin(t * 1.75 + this.seed) * this.breathAmt;
    // weight shift foot to foot, soft sway
    p.hipX += Math.sin(t * 0.62 + this.seed) * 9 * idle * (1 - p.free);
    p.bend += Math.sin(t * 0.62 + this.seed + 0.5) * -0.018 * idle * (1 - p.free);
    p.lean += breath * 0.006;
    p.hYaw += noise(t * 0.5, this.seed) * 0.05 * this.headNoise;
    p.hRoll += noise(t * 0.4, this.seed + 3) * 0.025 * this.headNoise;
    p.hPitch += noise(t * 0.45, this.seed + 7) * 0.02 * this.headNoise;
    // walk: opposite arm swing + counter-rotation
    const swAmt = sat((this.speed - 10) / 90);
    if (swAmt > 0.01) {
      const fwd = (f: FootS) => (f.x - this.rootX) * Math.sin(p.yaw) + f.z * Math.cos(p.yaw);
      const s = clamp((fwd(this.feet[1]) - fwd(this.feet[0])) / 90, -1, 1) * swAmt;
      p.lz += s * 46 * p.lFree;
      p.ly += Math.abs(s) * 6 * p.lFree;
      p.rz -= s * 46 * p.rFree;
      p.ry += Math.abs(s) * 6 * p.rFree;
      p.twist += -s * 0.16;
      p.hipZ += 0;
    }
    // hand micro-tremor so nothing is ever frozen
    p.lx += Math.sin(t * 2.1 + 1) * 1.2;
    p.rx += Math.sin(t * 1.9 + 2) * 1.2;
    p.ly += Math.sin(t * 1.75) * 2 * p.lFree;
    p.ry += Math.sin(t * 1.75 + 0.4) * 2 * p.rFree;

    const rig = solveRig({
      p, rootX: this.rootX, gy, feet: this.feet, reach: this.reach, reachW: this.reachW,
      breath, hem: this.hem.x, t, micHand: this.micHand,
    });
    this.last = rig;
    this.gy = gy;
    // hair + jacket secondary motion — follow the body, a beat behind
    const dt = 1 / 60;
    if (this.prevHead) {
      const vxh = (rig.head.x - this.prevHead[0]) / dt, vyh = (rig.head.y - this.prevHead[1]) / dt;
      this.qx.step(clamp(-vxh * 0.03, -26, 26), 20, 0.3, dt);
      this.qy.step(clamp(-vyh * 0.03, -26, 26) + 4, 20, 0.3, dt);
    }
    this.prevHead = [rig.head.x, rig.head.y];
    this.hem.step(clamp(-this.vx * 0.045, -16, 16), 16, 0.35, dt);
    this.lastP = p;
    return rig;
  }
  lastP: PoseT = this.p;

  drawIn(rig: RigOut): DrawIn {
    const p = this.lastP;
    const di: DrawIn = {
      rig, look: this.look, fit: this.fit, ex: this.ex, mouth: this.mouth, blink: [Math.max(this.blinkAmt(), 0), Math.max(this.blinkAmt(), 0)],
      qx: this.qx.x, qy: this.qy.x, t: this.t, p, micHand: this.micHand, loud: this.loud, penHand: this.penHand,
      curl: [p.lCurl, p.rCurl], point: [p.lPoint, p.rPoint], spread: [p.lSpread, p.rSpread],
    };
    di.blink[0] = clamp(di.blink[0] + this.winkL, 0, 1);
    this.lastIn = di;
    return di;
  }

  micHeadWorld(): [number, number] | null {
    if (!this.lastIn || this.micHand === 0) return null;
    return micHeadPos(this.lastIn, this.micHand === 1 ? 1 : 0);
  }

  /** draw cast shadow (one flat union, one light), contact shadows, then the cel-shaded body */
  render(c: Ctx, gy: number, level: number) {
    const rig = this.solve(gy);
    const di = this.drawIn(rig);
    R.level = level;
    // cast shadow: key light is upper camera-left → long soft-edged-but-flat shadow falls right
    const band = ENV.band();
    const bc = band.getContext('2d') as Ctx;
    const BW = band.width, BH = band.height;
    bc.setTransform(1, 0, 0, 1, 0, 0);
    bc.clearRect(0, 0, BW, BH);
    const ox = 400, top = gy - 230;
    bc.setTransform(1, 0, 0, 1, ox, -top);
    bc.transform(1, 0, -0.66, 0.2, 0.66 * gy, 0.8 * gy);
    const saveFlat = R.flat;
    R.flat = '#0b0620';
    drawBody(bc, di);
    R.flat = saveFlat;
    bc.setTransform(1, 0, 0, 1, 0, 0);
    c.save();
    c.globalAlpha = 0.34 * (0.5 + 0.5 * level);
    c.drawImage(band, -ox, top);
    c.restore();
    // contact shadows — darker where it plants, lighter when it lifts
    const spots: [number, number, number, number][] = [];
    for (let i = 0; i < 2; i++) {
      const h = Math.max(0, gy - rig.an[i][1] - DIM_ANKLE);
      spots.push([rig.an[i][0] + 8, gy, 38, h]);
    }
    spots.push([rig.pel[0], gy, 54, Math.max(0, gy - rig.pel[1] - 40)], [rig.head.x, gy, 44, Math.max(0, gy - rig.head.y - 80)]);
    for (const i of [0, 1]) spots.push([rig.wr[i][0], gy, 22, Math.max(0, gy - rig.wr[i][1] - 20)]);
    for (const [sx, sy, rx, h] of spots) {
      if (h > 90) continue;
      const a = 0.5 * (1 - h / 90);
      c.beginPath();
      c.ellipse(sx, sy + 3, rx * (1 - h / 220), 10 * (1 - h / 260), 0, 0, Math.PI * 2);
      c.fillStyle = rgba('#0b0620', a);
      c.fill();
    }
    drawBody(c, di);
  }
}
const DIM_ANKLE = 24;
