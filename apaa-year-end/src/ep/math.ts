import * as THREE from "three";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const smoother = (t: number) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
export const easeBack = (t: number) => {
  t = clamp(t);
  const c1 = 1.70158,
    c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
/** 0->1 ramp between a and b */
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a || 1e-6));
/** envelope: in at a..b, out at c..d */
export const env = (t: number, a: number, b: number, c: number, d: number) => ramp(t, a, b) * (1 - ramp(t, c, d));

export function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
/** smooth 1D value noise, ~[-1,1] */
export function noise(x: number, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i + seed * 17.3) * 2 - 1;
  const b = hash(i + 1 + seed * 17.3) * 2 - 1;
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u;
}

/** Damped spring (stateful, per-frame) */
export class Spring {
  x = 0;
  v = 0;
  constructor(
    public k = 90,
    public d = 9,
  ) {}
  step(target: number, dt: number) {
    const sub = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
      const a = this.k * (target - this.x) - this.d * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  reset(x = 0) {
    this.x = x;
    this.v = 0;
  }
}

/* -------- two-bone IK (hinge solved in the plane of the pole vector) -------- */
const tU = new THREE.Vector3(),
  tP = new THREE.Vector3(),
  tE = new THREE.Vector3(),
  tT = new THREE.Vector3(),
  tW = new THREE.Vector3(),
  tS = new THREE.Vector3(),
  tX = new THREE.Vector3(),
  tY = new THREE.Vector3(),
  tZ = new THREE.Vector3(),
  tM = new THREE.Matrix4();

/**
 * d: target relative to the upper-bone joint, in the parent's frame.
 * Bones hang along local -Y. Writes the upper-bone quaternion, returns hinge angle
 * (apply as lower.rotation.x = result).
 */
export function solveTwoBone(L1: number, L2: number, d: THREE.Vector3, pole: THREE.Vector3, qOut: THREE.Quaternion): number {
  const d0 = d.length() || 1e-5;
  const maxR = (L1 + L2) * 0.9995;
  const minR = Math.abs(L1 - L2) + 0.03;
  const dist = Math.min(maxR, Math.max(minR, d0));
  tU.copy(d).multiplyScalar(1 / d0);
  const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const A = Math.acos(cosA);
  tP.copy(pole).addScaledVector(tU, -pole.dot(tU));
  if (tP.lengthSq() < 1e-8) tP.set(0, 0, 1).addScaledVector(tU, -tU.z);
  tP.normalize();
  tE.copy(tU).multiplyScalar(L1 * Math.cos(A)).addScaledVector(tP, L1 * Math.sin(A));
  tT.copy(tE).normalize();
  tW.copy(tU).multiplyScalar(dist).sub(tE).normalize();
  const cosT = clamp(tT.dot(tW), -1, 1);
  const theta = Math.acos(cosT);
  tS.copy(tW).addScaledVector(tT, -cosT);
  if (tS.lengthSq() < 1e-10) tS.copy(tP);
  tS.normalize();
  tX.crossVectors(tT, tS).normalize();
  tY.copy(tT).negate();
  tZ.copy(tS).negate();
  tM.makeBasis(tX, tY, tZ);
  qOut.setFromRotationMatrix(tM);
  return theta;
}
