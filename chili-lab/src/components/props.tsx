import { clamp, fract, hash, noise } from '../lib/anim';

const INK = '#1d1226';

/** Cel-shaded chili, centred on origin, tip toward +x. Light from left → shadow on right/bottom. */
export function Chili({ t, glow = 1, bitten = false, s = 1 }: { t: number; glow?: number; bitten?: boolean; s?: number }) {
  const pulse = 1 + Math.sin(t * 7) * 0.06;
  return (
    <g transform={`scale(${s})`}>
      {glow > 0.02 && (
        <g opacity={glow}>
          <circle r={118 * pulse} fill="#ff6a00" opacity={0.12} />
          <circle r={90 * pulse} fill="#ff7a12" opacity={0.18} />
          <circle r={64 * pulse} fill="#ffa21a" opacity={0.26} />
        </g>
      )}
      <clipPath id="chilibite"><rect x={-90} y={-40} width={bitten ? 62 : 200} height={90} /></clipPath>
      <g clipPath="url(#chilibite)">
        <path d="M -50 -10 C -54 -22 -66 -25 -74 -18 C -66 -15 -60 -11 -52 0 Z" fill="#2f9d3f" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M -48 -9 C -20 -17 24 -10 48 14 C 54 20 48 24 42 20 C 18 4 -18 8 -48 9 C -54 6 -54 -6 -48 -9 Z" fill="#e8202c" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <path d="M 8 -6 C 28 -4 40 4 49 15 C 52 20 48 23 43 20 C 18 4 -4 8 -20 9 C -4 6 4 0 8 -6 Z" fill="#a8101f" />
        <path d="M -36 -8 C -18 -12 4 -11 18 -6" stroke="#ffd1c4" strokeWidth={3.2} fill="none" strokeLinecap="round" />
        <path d="M -56 -6 C -60 -14 -66 -16 -70 -14" stroke="#1d6b2b" strokeWidth={3} fill="none" strokeLinecap="round" />
      </g>
      {bitten && <path d="M -28 -12 L -28 12" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeDasharray="5 4" />}
    </g>
  );
}

export function Plate({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={0} cy={0} rx={70} ry={11} fill="#e9eef7" stroke={INK} strokeWidth={4} />
      <ellipse cx={0} cy={-2} rx={52} ry={6} fill="#cdd6e6" />
      <path d="M 24 0 Q 60 -2 68 5 Q 40 12 -20 11 Q 20 6 24 0 Z" fill="#b6c1d6" />
    </g>
  );
}

export function Glass({ fill = 1, t = 0 }: { fill?: number; t?: number }) {
  const h = 46;
  return (
    <g>
      <path d={`M -14 ${-h / 2} L 14 ${-h / 2} L 11 ${h / 2} L -11 ${h / 2} Z`} fill="#cfefff" fillOpacity={0.55} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {fill > 0.02 && (
        <g>
          <path d={`M -12.5 ${h / 2 - h * fill} L 12.5 ${h / 2 - h * fill} L 11 ${h / 2 - 2} L -11 ${h / 2 - 2} Z`} fill="#7fd0ff" />
          <path d={`M -12.5 ${h / 2 - h * fill} Q 0 ${h / 2 - h * fill + Math.sin(t * 9) * 2} 12.5 ${h / 2 - h * fill}`} stroke="#bff0ff" strokeWidth={3} fill="none" />
        </g>
      )}
      <path d={`M -9 ${-h / 2 + 5} L -8 ${h / 2 - 8}`} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
    </g>
  );
}

export function Clipboard() {
  return (
    <g transform="rotate(-8)">
      <rect x={-18} y={-34} width={36} height={50} rx={4} fill="#c98b4e" stroke={INK} strokeWidth={4} />
      <rect x={-14} y={-28} width={28} height={40} fill="#fff" stroke={INK} strokeWidth={2} />
      <rect x={-8} y={-38} width={16} height={8} rx={2} fill="#9aa4b5" stroke={INK} strokeWidth={3} />
      <path d="M -9 -18 H 9 M -9 -10 H 9 M -9 -2 H 4" stroke="#3b6ee0" strokeWidth={2.2} />
    </g>
  );
}

/** Small wedding card held in hand (text not mirrored when flip=+1). */
export function MiniCard() {
  return (
    <g>
      <rect x={-34} y={-90} width={68} height={92} rx={5} fill="#fff4e6" stroke={INK} strokeWidth={4} />
      <rect x={-34} y={-90} width={68} height={92} rx={5} fill="none" stroke="#d4a53a" strokeWidth={2} transform="scale(.88) translate(2 -6)" />
      <path d="M 0 -52 C -22 -70 -34 -52 0 -26 C 34 -52 22 -70 0 -52 Z" fill="#e2384f" stroke={INK} strokeWidth={3} />
      <rect x={-22} y={-20} width={44} height={7} rx={3} fill="#5b4a3a" opacity={0.35} />
      <rect x={-22} y={-9} width={44} height={7} rx={3} fill="#5b4a3a" opacity={0.35} />
    </g>
  );
}

export function Thumb() { return <g />; }

/** Rising smoke/steam puffs. Wind is ONE direction for the whole scene (wx px/s). */
export function Smoke({ x, y, t, n = 9, wind = 14, rise = 60, size = 14, color = '#f1f1f4', op = 0.6, life = 2.4, spread = 10 }: {
  x: number; y: number; t: number; n?: number; wind?: number; rise?: number; size?: number; color?: string; op?: number; life?: number; spread?: number;
}) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const p = fract(t / life + i / n);
        const gust = 1 + 0.5 * noise(t * 0.6, i);
        const px = x + (hash(i) - 0.5) * spread + wind * gust * p * life + Math.sin(p * 6 + i) * 6 * p;
        const py = y - rise * p * life * 0.5 - p * 14;
        const r = size * (0.5 + p * 1.5);
        const a = Math.sin(p * Math.PI) * op;
        return <circle key={i} cx={px} cy={py} r={r} fill={color} opacity={a} />;
      })}
    </g>
  );
}

/** Ghost soul leaving the body. */
export function Soul({ x, y, t, scale = 1, op = 1, face = 'o' }: { x: number; y: number; t: number; scale?: number; op?: number; face?: 'o' | 'dead' }) {
  const w = Math.sin(t * 6) * 6;
  return (
    <g transform={`translate(${x + Math.sin(t * 3) * 10} ${y}) scale(${scale})`} opacity={op}>
      <path d={`M -34 44 C -40 -12 -24 -50 0 -50 C 24 -50 40 -12 34 44 Q ${22 + w} 30 12 46 Q 0 ${30 - w} -12 46 Q ${-22 - w} 30 -34 44 Z`} fill="#fdfdff" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
      <path d="M 14 -46 C 34 -40 40 -10 34 44 Q 26 34 20 40 C 28 0 26 -30 14 -46 Z" fill="#cfd9f0" />
      {face === 'o' ? (
        <g>
          <ellipse cx={-12} cy={-14} rx={5} ry={8} fill={INK} /><ellipse cx={12} cy={-14} rx={5} ry={8} fill={INK} />
          <ellipse cx={0} cy={10} rx={7} ry={11} fill={INK} />
        </g>
      ) : (
        <g stroke={INK} strokeWidth={4} strokeLinecap="round">
          <path d="M -17 -19 l 10 10 m 0 -10 l -10 10" /><path d="M 7 -19 l 10 10 m 0 -10 l -10 10" />
          <path d="M -8 12 Q 0 6 8 12" fill="none" />
        </g>
      )}
    </g>
  );
}

export function Flame({ x, y, t, s = 1 }: { x: number; y: number; t: number; s?: number }) {
  const f = 1 + Math.sin(t * 22) * 0.12;
  const g = 1 + Math.sin(t * 17 + 1) * 0.14;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M 0 0 C -30 -10 -26 -50 -4 -${70 * f} C -6 -40 10 -34 8 -${52 * g} C 34 -34 30 -8 0 0 Z`} fill="#ff7a12" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M 0 -2 C -14 -8 -12 -28 0 -${40 * g} C 2 -24 12 -22 10 -12 C 8 -6 4 -2 0 -2 Z`} fill="#ffd23a" />
    </g>
  );
}

/** Cartoon impact star / speed burst */
export function Burst({ x, y, r = 40, c = '#ffe14a', rot = 0 }: { x: number; y: number; r?: number; c?: string; rot?: number }) {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rot;
    const rr = i % 2 ? r * 0.55 : r;
    pts.push(`${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`);
  }
  return <polygon points={pts.join(' ')} fill={c} stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
}

export function Dust({ x, y, t0, t, dir = 1 }: { x: number; y: number; t0: number; t: number; dir?: number }) {
  const k = clamp((t - t0) / 0.7);
  if (k <= 0 || k >= 1) return null;
  return (
    <g opacity={1 - k}>
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={x + dir * (i - 1.5) * 26 * (0.4 + k)} cy={y - 8 - k * 16 - i * 2} r={10 + k * 14} fill="#e6dccb" stroke={INK} strokeWidth={2.5} />
      ))}
    </g>
  );
}

export function Skull({ x, y, s = 1, t = 0 }: { x: number; y: number; s?: number; t?: number }) {
  return (
    <g transform={`translate(${x} ${y + Math.sin(t * 5) * 3}) scale(${s})`}>
      <path d="M -34 6 C -40 -40 -16 -54 0 -54 C 16 -54 40 -40 34 6 C 32 16 24 18 22 28 L -22 28 C -24 18 -32 16 -34 6 Z" fill="#fafafa" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <ellipse cx={-15} cy={-8} rx={9} ry={11} fill={INK} /><ellipse cx={15} cy={-8} rx={9} ry={11} fill={INK} />
      <path d="M -4 10 L 0 4 L 4 10 Z" fill={INK} />
      <path d="M -12 28 V 18 M 0 28 V 18 M 12 28 V 18" stroke={INK} strokeWidth={4} />
    </g>
  );
}
