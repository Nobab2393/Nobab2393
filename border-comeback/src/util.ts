// Small math + timing helpers shared by the whole animation engine.
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const sstep = (k: number) => {
  k = clamp(k);
  return k * k * (3 - 2 * k);
};
export const easeOut = (k: number) => 1 - Math.pow(1 - clamp(k), 3);
export const easeIn = (k: number) => Math.pow(clamp(k), 2.2);
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const frac = (v: number) => v - Math.floor(v);

/** keyframe interpolation: keys = [[time, value], ...] */
export function kf(t: number, keys: [number, number][], ease: (k: number) => number = sstep): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      return lerp(v0, v1, ease((t - t0) / (t1 - t0)));
    }
  }
  return keys[keys.length - 1][1];
}

/** Natural blink schedule (every 2-4 s) + extra emotional blinks. 0 = open, 1 = closed */
const blinkCache = new Map<number, number[]>();
function blinkTimes(seed: number) {
  let a = blinkCache.get(seed);
  if (!a) {
    a = [];
    let t = 0.4 + hash(seed) * 1.5;
    for (let i = 0; i < 40; i++) {
      a.push(t);
      t += 2 + 2 * hash(seed * 7.7 + i * 3.1);
    }
    blinkCache.set(seed, a);
  }
  return a;
}
export function blinkAmt(t: number, seed: number, extra: number[] = []) {
  const all = blinkTimes(seed);
  let best = 0;
  const test = (s: number) => {
    const dt = t - s;
    if (dt < 0 || dt > 0.16) return;
    // close 0.045s, hold 0.035s, open 0.08s
    let v: number;
    if (dt < 0.045) v = dt / 0.045;
    else if (dt < 0.08) v = 1;
    else v = 1 - (dt - 0.08) / 0.08;
    best = Math.max(best, v);
  };
  for (const s of all) {
    if (s > t) break;
    if (t - s < 0.2) test(s);
  }
  for (const s of extra) test(s);
  return best;
}

export type Ctx = CanvasRenderingContext2D;
