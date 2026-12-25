import { Pose, B } from "./hero";
import { frac, smooth, lerp, clamp, easeInOut, V2 } from "./util";

/**
 * GAIT ENGINE — foot positions are a pure function of DISTANCE travelled, so a
 * planted foot stays exactly where it landed (no sliding / skating) for any
 * root speed, including accelerating and stopping.
 */
export interface GaitCfg {
  stride: number; // distance per full cycle (two steps)
  duty: number; // fraction of cycle a foot is on the ground
  lift: number; // swing foot clearance
  hipH: number;
  bob: number;
  bobSign: 1 | -1; // +1 walk (high at mid-stance), -1 run (high in flight)
  lean: number;
  armSwing: number;
  elbow: number;
  lat: number; // lateral foot spacing (front view)
  hand: "relaxed" | "fist" | "open";
  headBob: number;
}

export const GAITS: Record<string, GaitCfg> = {
  walk: { stride: 250, duty: 0.62, lift: 40, hipH: 284, bob: 8, bobSign: 1, lean: 0.05, armSwing: 0.5, elbow: 0.28, lat: 22, hand: "relaxed", headBob: 3 },
  sad: { stride: 190, duty: 0.7, lift: 22, hipH: 276, bob: 5, bobSign: 1, lean: 0.14, armSwing: 0.16, elbow: 0.12, lat: 22, hand: "relaxed", headBob: 2 },
  rush: { stride: 270, duty: 0.55, lift: 52, hipH: 270, bob: 9, bobSign: 1, lean: 0.18, armSwing: 0.4, elbow: 0.5, lat: 20, hand: "relaxed", headBob: 4 },
  run: { stride: 420, duty: 0.36, lift: 78, hipH: 252, bob: 26, bobSign: -1, lean: 0.3, armSwing: 0.95, elbow: 1.45, lat: 18, hand: "fist", headBob: 5 },
  tiptoe: { stride: 170, duty: 0.7, lift: 34, hipH: 262, bob: 4, bobSign: 1, lean: -0.04, armSwing: 0.18, elbow: 0.5, lat: 14, hand: "open", headBob: 1 },
  strut: { stride: 260, duty: 0.6, lift: 36, hipH: 290, bob: 11, bobSign: 1, lean: -0.05, armSwing: 0.6, elbow: 0.45, lat: 26, hand: "relaxed", headBob: 3 },
};

interface Track {
  rx: number;
  lift: number;
  roll: number;
  stance: boolean;
}
function track(phi: number, g: GaitCfg): Track {
  phi = frac(phi);
  const front = (g.duty * g.stride) / 2;
  if (phi < g.duty) {
    const u = phi / g.duty;
    let a = 0;
    if (u < 0.14) a = 0.38 * (1 - u / 0.14);
    else if (u > 0.6) a = -0.8 * smooth((u - 0.6) / 0.4);
    return { rx: front - phi * g.stride, lift: 0, roll: a, stance: true };
  }
  const u = (phi - g.duty) / (1 - g.duty);
  const e = easeInOut(u);
  return {
    rx: -front + 2 * front * e,
    lift: g.lift * Math.sin(Math.PI * u),
    roll: lerp(-0.75, 0.38, smooth(u * 1.15)),
    stance: false,
  };
}

/** mutate pose p: walking/running along its facing direction. dist = distance travelled (>=0 forward). */
export function applyGait(p: Pose, dist: number, g: GaitCfg, moving = 1, settle = 0): void {
  const ph = dist / g.stride;
  const a = track(ph, g);
  const b = track(ph + 0.5, g);
  const front = (g.duty * g.stride) / 2;
  const lat = g.lat * (1 - p.turn * 0.9);
  const bobPh = Math.cos(4 * Math.PI * (frac(ph) - g.duty / 2));
  p.hy = g.hipH + g.bobSign * g.bob * bobPh * moving;
  const foot = (t: Track, isA: boolean) => {
    const roll = t.roll * (1 - settle);
    let up = B.foot * Math.cos(roll) - B.foot;
    if (t.stance) up += roll > 0 ? 20 * Math.sin(roll) : 56 * Math.sin(-roll);
    const x = p.x + p.dir * (t.rx + (isA ? -lat : lat));
    const lift = t.lift * (1 - settle);
    const y = p.gy - B.foot - lift - up;
    return { ik: [x, y] as V2, ang: roll, plant: t.stance ? 1 : Math.max(0, 1 - lift / 26) };
  };
  p.legA = foot(a, true);
  p.legB = foot(b, false);
  // opposite arm swing
  const sw = g.armSwing;
  p.armA = { s: sw * clamp(b.rx / front, -1.2, 1.2), e: g.elbow + 0.25 * Math.abs(b.rx / front) * (g.elbow > 1 ? 0 : 1), ab: 0.08, hand: g.hand };
  p.armB = { s: sw * clamp(a.rx / front, -1.2, 1.2), e: g.elbow + 0.25 * Math.abs(a.rx / front) * (g.elbow > 1 ? 0 : 1), ab: 0.08, hand: g.hand };
  p.lean = g.lean + (g.bobSign === -1 ? 0.02 * bobPh : 0);
  p.headTilt = -g.lean * 0.7;
  p.pitch = 0;
  p.squash = 1 + 0.012 * bobPh * g.bobSign * -1;
}

/** Feet planted at fixed world x positions (stand / sway / talk). */
export function standFeet(p: Pose, ax: number, bx: number, angA = 0.04, angB = 0.04) {
  p.legA = { ik: [ax, p.gy - B.foot], ang: angA, plant: 1 };
  p.legB = { ik: [bx, p.gy - B.foot], ang: angB, plant: 1 };
}

/** breathing + weight-shift idle applied on top of a standing pose */
export function idleSway(p: Pose, t: number, amt = 1) {
  const br = 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 3.1);
  p.breath = br;
  p.hy -= 2.2 * br * amt;
  p.x += Math.sin((t * Math.PI * 2) / 6.3) * 5 * amt;
  p.shrug = Math.max(p.shrug, 0.04 * br);
  p.lean += Math.sin((t * Math.PI * 2) / 6.3 + 1) * 0.012 * amt;
}
