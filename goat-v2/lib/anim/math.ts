export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const sstep = (k: number) => {
  k = clamp(k);
  return k * k * (3 - 2 * k);
};
export const eOut = (k: number) => 1 - Math.pow(1 - clamp(k), 3);
export const eIn = (k: number) => {
  k = clamp(k);
  return k * k * k;
};
export const eBack = (k: number) => {
  k = clamp(k);
  const s = 1.70158;
  return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
};
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const rnd = (seed: number) => {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const fract = (v: number) => v - Math.floor(v);

/** smooth value noise, -1..1 */
export const noise1 = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = sstep(x - i);
  return lerp(rnd(i + seed * 31.7), rnd(i + 1 + seed * 31.7), f) * 2 - 1;
};

/** 0 -> 1 -> 0 pulse between a and b with fade f */
export const pulse = (t: number, a: number, b: number, f = 0.15) =>
  sstep((t - a) / f) * (1 - sstep((t - (b - f)) / f));

/** numeric keyframes [time,value][] */
export function keys(t: number, ks: [number, number][], ease: (k: number) => number = sstep): number {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const [t0, v0] = ks[i - 1];
      const [t1, v1] = ks[i];
      return lerp(v0, v1, ease((t - t0) / (t1 - t0)));
    }
  }
  return ks[ks.length - 1][1];
}

/** damped pendulum driven by kicks [time, amplitude] */
export function pendulum(t: number, kicks: [number, number][], freq = 2.2, damp = 2.2): number {
  let a = 0;
  for (const [t0, amp] of kicks) {
    if (t >= t0) {
      const d = t - t0;
      a += amp * Math.exp(-damp * d) * Math.sin(d * freq * Math.PI * 2);
    }
  }
  return a;
}

/** bangla digits */
export const bn = (n: number | string) =>
  String(n).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
