// Math, easing, keyframe tracks and deterministic noise.
// Every frame of the film is a pure function of time `t`, so scrubbing, replay and export are frame-exact.

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};
/** smooth value noise in [-1,1] */
export const noise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u) * 2 - 1;
};
export const mod = (a: number, n: number) => ((a % n) + n) % n;

export type Ease = "lin" | "smooth" | "in" | "out" | "inout" | "back" | "step" | "bounce" | "snap";

export function applyEase(e: Ease, t: number): number {
  t = clamp(t);
  switch (e) {
    case "lin":
      return t;
    case "in":
      return t * t * t;
    case "out":
      return 1 - Math.pow(1 - t, 3);
    case "inout":
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    case "back": {
      const c1 = 1.9;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
    case "snap":
      return 1 - Math.pow(1 - t, 6);
    case "bounce": {
      const n1 = 7.5625;
      const d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    }
    case "step":
      return t >= 1 ? 1 : 0;
    default:
      return smooth(t);
  }
}

/** [time, value, ease-into-this-key] */
export type Key = [number, number, Ease?];

export function trk(keys: Key[] | undefined, t: number, def = 0): number {
  if (!keys || keys.length === 0) return def;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t < k[0]) {
      const p = keys[i - 1];
      const u = (t - p[0]) / Math.max(1e-6, k[0] - p[0]);
      return lerp(p[1], k[1], applyEase(k[2] ?? "smooth", u));
    }
  }
  return keys[keys.length - 1][1];
}

/** window weight: 0 outside [a,b], fades in/out over `f` seconds */
export const win = (t: number, a: number, b: number, f = 0.18) =>
  smooth((t - a) / f) * smooth((b - t) / f);

export const rot = (x: number, y: number, a: number): [number, number] => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
};
