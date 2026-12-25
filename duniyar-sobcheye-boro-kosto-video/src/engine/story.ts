import { ease, seg, sm } from './rig';

export const DURATION = 30;
export interface Line { a: number; b: number; text: string; gain: number; pitch: number; vol: number; tremble: number }
// *word* = key word (yellow subtitle)
export const LINES: Line[] = [
  { a: 0.5, b: 3.95, text: 'তোমরা ভাবো প্রেমে ছ্যাঁকা খাওয়াটাই দুনিয়ার *সবচেয়ে বড় কষ্ট*? নাহ ভাই...', gain: 0.8, pitch: 0.6, vol: 1, tremble: 0 },
  { a: 4.35, b: 10.9, text: 'প্রিয় মানুষটার *বিয়ে* হয়ে যাওয়া, *পকেট খালি* থাকা, আর *ক্যারিয়ার ধ্বংস* হওয়া—এসব কষ্ট একদিকে...', gain: 0.8, pitch: 0.6, vol: 1, tremble: 0 },
  { a: 18.4, b: 24.9, text: '...আর তাড়াহুড়োয় চেইনের মাঝে জাস্ট *এক মিলিমিটার চামড়া* আটকে যাওয়া আরেকদিকে! ওই মুহূর্তে *পুরো দুনিয়া স্তব্ধ* হয়ে যায়!', gain: 0.5, pitch: 0.5, vol: 0.6, tremble: 1 },
  { a: 26.05, b: 29.85, text: '*টানলে জান যায়*, *নামালে চামড়া যায়*! এই *নীরব কান্না* শুধু ছেলেরাই বুঝবে!', gain: 0.75, pitch: 0.7, vol: 1, tremble: 0.6 },
];
export const SFX_CAPTIONS = [{ a: 13.75, b: 15.3, text: 'Zzzzzzt—CLACK!' }, { a: 25.0, b: 26.0, text: '(উঁউঁউঁ...)' }];
export const CTA = 'সত্যি করে বলো, কার কার সাথে এই দুর্ঘটনা ঘটছে? কমেন্টে দেখা হোক ভুক্তভোগীদের! 💀👇';

// ---- distance-driven walks (so feet stay planted) ----
export const A_WALK = { t0: 10.15, t1: 11.05, D: 120 };
export const distA = (t: number) => 92 * Math.max(0, t - A_WALK.t0) * ease(t, A_WALK.t0, A_WALK.t0 + 0.5);
export const B_WALK = { t0: 11.55, t1: 13.8, x0: 118, x1: 352, D: 150 };
export const xB = (t: number) => { const u = seg(t, B_WALK.t0, B_WALK.t1); return B_WALK.x0 + (B_WALK.x1 - B_WALK.x0) * (0.5 * sm(u) + 0.5 * (1 - (1 - u) * (1 - u))); };
export const distB = (t: number) => xB(t) - B_WALK.x0;

export function footstepTimes(): number[] {
  const out: number[] = [];
  const scan = (t0: number, t1: number, d: (t: number) => number, D: number) => {
    let prev = Math.floor(d(t0) / (D / 2));
    for (let t = t0; t < t1; t += 0.005) { const k = Math.floor(d(t) / (D / 2)); if (k > prev) { out.push(t); prev = k; } }
  };
  scan(A_WALK.t0, A_WALK.t1, distA, A_WALK.D); scan(B_WALK.t0, B_WALK.t1, distB, B_WALK.D);
  return out;
}
