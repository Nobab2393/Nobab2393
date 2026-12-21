import TL from "./timeline.json";

export type WarpTable = { oldTotal: number; total: number; anchors: [number, number][] };

export const TIMELINE: WarpTable = TL as WarpTable;
export const DURATION = TIMELINE.total;

/** পুরনো (স্ক্রিপ্ট) সময় → নতুন (ভিডিও) সময়। VO-র দৈর্ঘ্য অনুযায়ী টানা টাইমলাইন। */
export function warp(t: number): number {
  const a = TIMELINE.anchors;
  if (t <= a[0][0]) return a[0][1];
  for (let i = 1; i < a.length; i++) {
    if (t <= a[i][0]) {
      const [o0, n0] = a[i - 1];
      const [o1, n1] = a[i];
      const k = (t - o0) / Math.max(o1 - o0, 1e-9);
      return n0 + (n1 - n0) * k;
    }
  }
  return a[a.length - 1][1];
}

/** নতুন (ভিডিও) সময় → পুরনো (স্ক্রিপ্ট) সময়। */
export function unwarp(n: number): number {
  const a = TIMELINE.anchors;
  if (n <= a[0][1]) return a[0][0];
  for (let i = 1; i < a.length; i++) {
    if (n <= a[i][1]) {
      const [o0, n0] = a[i - 1];
      const [o1, n1] = a[i];
      const k = (n - n0) / Math.max(n1 - n0, 1e-9);
      return o0 + (o1 - o0) * k;
    }
  }
  return a[a.length - 1][0];
}
