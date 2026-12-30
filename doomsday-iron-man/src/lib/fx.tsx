import { clamp } from "./anim";

// (সময়, শক্তি) — ক্যামেরা শেক আর ফ্ল্যাশের উৎস
const HITS: [number, number][] = [
  [0.15, 0.35], [0.6, 0.4], [0.9, 0.85], [5.0, 0.45], [8.0, 0.9],
  [13.45, 0.55], [16.4, 0.85], [21.6, 0.35], [26.05, 1.0], [26.5, 0.7],
  [31.2, 0.4], [36.2, 0.3], [43.0, 0.8], [46.9, 0.7], [55.4, 0.6],
  [57.0, 0.35], [60.0, 0.35], [66.0, 0.35], [74.0, 0.85], [86.4, 0.5], [88.2, 0.45],
];

/** হিটের মোট শক্তি 0..1 — স্কোয়াশ/জুম-পাঞ্চের জন্য */
export function hitEnergy(t: number) {
  let e = 0;
  for (const [ts, a] of HITS) {
    const d = t - ts;
    if (d >= 0 && d < 0.9) e += Math.exp(-d * 9) * a;
  }
  return clamp(e, 0, 1);
}

export function shakeAt(t: number) {
  // হাতে-ধরা ক্যামেরার মৃদু ড্রিফট (হিট-শেকের উপর)
  let x = Math.sin(t * 1.27) * 1.7 + Math.sin(t * 0.53 + 2.1) * 1.1;
  let y = Math.cos(t * 1.11 + 0.7) * 1.3 + Math.sin(t * 0.41 + 1.2) * 0.9;
  let r = Math.sin(t * 0.37) * 0.09;
  for (const [ts, a] of HITS) {
    const d = t - ts;
    if (d > 0 && d < 1.4) {
      const e = Math.exp(-d * 6.5) * a;
      x += Math.sin(d * 63) * e * 17;
      y += Math.cos(d * 47 + 1.3) * e * 13;
      r += Math.sin(d * 39) * e * 0.35;
    }
  }
  return { x, y, r };
}

export function flashAt(t: number) {
  let f = 0;
  for (const [ts, a] of HITS) {
    const d = t - ts;
    if (d >= 0 && d < 0.5) f += Math.exp(-d * 24) * a;
  }
  return clamp(f * 0.42, 0, 0.44);
}

/** ধুলো/বাতাসের কণা — ক্যামেরার সঙ্গে প্যারালাক্স */
export function Motes({ t, n = 26 }: { t: number; n?: number }) {
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const sp = 9 + ((i * 13) % 26);
        const y = 1980 - ((t * sp + i * 271) % 2100);
        const x = ((i * 197) % 1180) - 50 + Math.sin(t * 0.6 + i * 1.7) * 26;
        const r = 1.2 + ((i * 7) % 5) * 0.7;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            fill={i % 4 === 0 ? "#ffd9a8" : "#dfe9ff"}
            opacity={0.1 + ((i * 3) % 4) * 0.05}
          />
        );
      })}
      {[0, 1, 2, 3].map((i) => (
        <circle
          key={"b" + i}
          cx={160 + ((i * 293 + t * 12) % 800)}
          cy={300 + ((i * 421 + t * 22) % 1400)}
          r={26 + i * 9}
          fill="#cfe8ff"
          opacity={0.035}
        />
      ))}
    </g>
  );
}

export function SpeedLines({ t, cx, cy, amt }: { t: number; cx: number; cy: number; amt: number }) {
  if (amt <= 0.01) return null;
  return (
    <g opacity={clamp(amt) * 0.5}>
      {Array.from({ length: 34 }).map((_, i) => {
        const a = (i / 34) * Math.PI * 2 + i * 0.37;
        const r0 = 180 + ((i * 53) % 160);
        const r1 = r0 + 420 + ((i * 97) % 380);
        return (
          <line
            key={i}
            x1={cx + Math.cos(a) * r0}
            y1={cy + Math.sin(a) * r0}
            x2={cx + Math.cos(a) * r1}
            y2={cy + Math.sin(a) * r1}
            stroke="#eaf7ff"
            strokeWidth={1.5 + (i % 3)}
            opacity={0.35}
          />
        );
      })}
    </g>
  );
}
