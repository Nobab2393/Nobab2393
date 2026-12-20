import { clamp, lerp } from '../engine/types';

const OL = '#1a1220';
const W = 1080;
const H = 1920;
const R = (i: number, k = 1) => {
  const x = Math.sin(i * 127.1 * k + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function Bands({ colors, y0 = 0, y1 = 1300 }: { colors: string[]; y0?: number; y1?: number }) {
  const h = (y1 - y0) / colors.length;
  return (
    <g>
      {colors.map((c, i) => <rect key={i} x={-40} y={y0 + i * h} width={W + 80} height={h + 2} fill={c} />)}
    </g>
  );
}

function Flame({ x, y, s, t, i }: { x: number; y: number; s: number; t: number; i: number }) {
  const k = 1 + 0.16 * Math.sin(t * 8 + i * 2.1) + 0.08 * Math.sin(t * 13 + i);
  const sw = Math.sin(t * 5 + i) * 6;
  return (
    <g transform={`translate(${x},${y}) scale(${s},${s * k})`}>
      <path d={`M -44,0 C -60,-60 -20,-90 ${sw},-170 C 20,-100 70,-70 44,0 Z`} fill="#ff6a1f" stroke={OL} strokeWidth={5 / s} />
      <path d={`M -24,0 C -34,-40 -8,-60 ${sw * 0.6},-104 C 14,-62 40,-40 24,0 Z`} fill="#ffc83d" />
    </g>
  );
}

function Smoke({ t, color, shade, n = 9, base = 1500 }: { t: number; color: string; shade: string; n?: number; base?: number }) {
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const sp = 18 + R(i) * 22;
        const yy = base - ((t * sp + R(i, 2) * 1400) % 1500);
        const xx = R(i, 3) * W + Math.sin(t * 0.5 + i) * 40;
        const r = 120 + R(i, 4) * 120;
        const fade = clamp(1 - Math.abs(yy - 700) / 900);
        return (
          <g key={i} opacity={0.34 * fade + 0.1}>
            <circle cx={xx} cy={yy} r={r} fill={color} />
            <circle cx={xx - r * 0.25} cy={yy - r * 0.2} r={r * 0.65} fill={shade} opacity={0.5} />
          </g>
        );
      })}
    </g>
  );
}

function Skyline({ color, y, seed = 1, h = 520, jag = 1 }: { color: string; y: number; seed?: number; h?: number; jag?: number }) {
  let d = `M -40,${y + 600} L -40,${y}`;
  let x = -40;
  let i = 0;
  while (x < W + 60) {
    const bw = 70 + R(i + seed) * 120;
    const bh = h * (0.35 + R(i + seed, 2) * 0.65);
    d += ` L ${x},${y - bh} L ${x + bw * 0.4},${y - bh + R(i, 5) * 60 * jag} L ${x + bw * 0.55},${y - bh - 10 * jag} L ${x + bw},${y - bh * (0.7 + R(i, 6) * 0.3)}`;
    x += bw;
    i++;
  }
  d += ` L ${W + 60},${y + 600} Z`;
  return <path d={d} fill={color} stroke={OL} strokeWidth={5} />;
}

export function Ruins({ t, tone = 'fire' }: { t: number; tone?: 'fire' | 'dim' | 'dark' }) {
  const sky =
    tone === 'fire' ? ['#ff8a35', '#f0602a', '#c63a26', '#8a2430', '#4e1c3a']
      : tone === 'dim' ? ['#6a3a45', '#552f46', '#432640', '#321c38', '#26162e']
        : ['#2b1a34', '#251630', '#1d1228', '#170f22', '#120b1b'];
  const far = tone === 'fire' ? '#7a2438' : tone === 'dim' ? '#3b2038' : '#1d1226';
  const near = tone === 'fire' ? '#3a1630' : tone === 'dim' ? '#241329' : '#120a18';
  const smokeC = tone === 'dark' ? '#3fa05a' : '#6fe08a';
  return (
    <g>
      <Bands colors={sky} y0={0} y1={1250} />
      <circle cx={760} cy={420} r={150} fill={tone === 'fire' ? '#ffd36b' : '#b56a55'} stroke={OL} strokeWidth={5} opacity={tone === 'dark' ? 0.25 : 0.9} />
      <Skyline color={far} y={1030} seed={3} h={620} />
      {[140, 410, 690, 930].map((x, i) => <Flame key={i} x={x} y={1010 + (i % 2) * 14} s={0.9 + (i % 3) * 0.25} t={t} i={i} />)}
      <Smoke t={t} color={smokeC} shade="#2e8a4b" n={7} base={1250} />
      <Skyline color={near} y={1290} seed={9} h={470} jag={1.4} />
      {[60, 520, 880].map((x, i) => <Flame key={i} x={x} y={1280} s={1.1 + (i % 2) * 0.3} t={t + 1} i={i + 5} />)}
      <rect x={-40} y={1290} width={W + 80} height={700} fill="#24121f" stroke={OL} strokeWidth={5} />
      <path d={`M -40,1380 L 200,1330 L 360,1390 L 600,1320 L 820,1380 L 1120,1330 L 1120,1500 L -40,1500 Z`} fill="#331a2a" stroke={OL} strokeWidth={4} />
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={i} d={`M ${i * 150 + 20},1470 l 40,-60 l 50,60 Z`} fill="#3d2033" stroke={OL} strokeWidth={4} />
      ))}
      <Embers t={t} n={26} color="#ffb23d" />
    </g>
  );
}

export function Embers({ t, n = 24, color = '#ffb23d', fall = false }: { t: number; n?: number; color?: string; fall?: boolean }) {
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const sp = 40 + R(i, 7) * 80;
        const cyc = (t * sp + R(i, 8) * 2000) % 2000;
        const yy = fall ? cyc - 80 : 1900 - cyc;
        const xx = R(i, 9) * W + Math.sin(t * 0.9 + i) * 30;
        const sz = 5 + R(i, 10) * 8;
        return <rect key={i} x={xx} y={yy} width={sz} height={sz} fill={color} transform={`rotate(${(t * 90 + i * 40) % 360} ${xx} ${yy})`} opacity={0.9} />;
      })}
    </g>
  );
}

export function Citadel({ t, siren = true }: { t: number; siren?: boolean }) {
  const flash = siren ? Math.max(0, Math.sin(t * 6.5)) * 0.32 : 0;
  return (
    <g>
      <Bands colors={['#9a9ca8', '#8a8c99', '#7a7c8a', '#6a6c7a', '#5c5e6c']} y0={0} y1={1300} />
      <Skyline color="#575968" y={1000} seed={21} h={420} />
      <path d="M 120,1500 L 120,560 L 300,520 L 340,420 L 460,470 L 520,380 L 700,440 L 700,360 L 900,420 L 960,520 L 960,1500 Z" fill="#454757" stroke={OL} strokeWidth={6} />
      <path d="M 700,360 L 900,420 L 960,520 L 960,1500 L 820,1500 L 820,600 Z" fill="#363846" />
      {Array.from({ length: 5 }).map((_, r) =>
        Array.from({ length: 5 }).map((__, c) => (
          <rect key={`${r}${c}`} x={170 + c * 150} y={640 + r * 140} width={80} height={90} fill={R(r * 5 + c) > 0.55 ? '#ffb23d' : '#2a2c38'} stroke={OL} strokeWidth={4} opacity={R(r * 5 + c) > 0.55 ? 0.7 + 0.3 * Math.sin(t * 7 + r + c) : 1} />
        )),
      )}
      <circle cx={540} cy={500} r={66} fill="#d8d2c4" stroke={OL} strokeWidth={6} />
      <path d="M 540,440 L 520,500 L 556,520 L 530,562" stroke={OL} strokeWidth={6} fill="none" />
      <path d="M 120,1500 L 120,1380 L -40,1420 L -40,1500 Z" fill="#363846" />
      <rect x={-40} y={1420} width={W + 80} height={600} fill="#2e303c" stroke={OL} strokeWidth={5} />
      <Smoke t={t} color="#585a66" shade="#3e4050" n={8} base={1500} />
      <Embers t={t} n={40} color="#e9e6f2" fall />
      <rect x={0} y={0} width={W} height={H} fill="#ff2a2a" opacity={flash} />
    </g>
  );
}

function World({ cx, cy, r, ocean, land, t, dir }: { cx: number; cy: number; r: number; ocean: string; land: string; t: number; dir: number }) {
  const id = `w${Math.round(cx)}${dir}`;
  const off = ((t * 14 * dir) % 400) - 200;
  return (
    <g>
      <clipPath id={id}><circle cx={cx} cy={cy} r={r} /></clipPath>
      <circle cx={cx} cy={cy} r={r + 26} fill={ocean} opacity={0.25} />
      <circle cx={cx} cy={cy} r={r} fill={ocean} />
      <g clipPath={`url(#${id})`}>
        {[-1, 0, 1].map((k) => (
          <g key={k} transform={`translate(${off + k * 400},0)`}>
            <path d={`M ${cx - r * 0.7},${cy - r * 0.2} C ${cx - r * 0.5},${cy - r * 0.7} ${cx},${cy - r * 0.5} ${cx + r * 0.1},${cy - r * 0.1} C ${cx - r * 0.1},${cy + r * 0.2} ${cx - r * 0.5},${cy + r * 0.3} ${cx - r * 0.7},${cy - r * 0.2} Z`} fill={land} stroke={OL} strokeWidth={4} />
            <path d={`M ${cx + r * 0.2},${cy + r * 0.3} C ${cx + r * 0.5},${cy + r * 0.1} ${cx + r * 0.8},${cy + r * 0.4} ${cx + r * 0.5},${cy + r * 0.7} C ${cx + r * 0.3},${cy + r * 0.7} ${cx + r * 0.1},${cy + r * 0.5} ${cx + r * 0.2},${cy + r * 0.3} Z`} fill={land} stroke={OL} strokeWidth={4} />
          </g>
        ))}
        <circle cx={cx + r * 0.38} cy={cy + r * 0.1} r={r * 1.02} fill="#0a0820" opacity={0.0} />
        <path d={`M ${cx + r},${cy} A ${r} ${r} 0 0 1 ${cx},${cy + r} A ${r * 0.62} ${r} 0 0 0 ${cx + r},${cy} Z`} fill="#10163a" opacity={0.45} />
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={OL} strokeWidth={7} />
    </g>
  );
}

export function SkyIncursion({ t, p, mask = 0, red = 0 }: { t: number; p: number; mask?: number; red?: number }) {
  const a = lerp(250, 400, p);
  const b = lerp(830, 680, p);
  const r = lerp(230, 330, p);
  const gap = b - a - 2 * r;
  return (
    <g>
      <Bands colors={red > 0.5 ? ['#2a0f2e', '#35133a', '#43163f', '#50183e'] : ['#0e1034', '#141848', '#1b1f5a', '#262a6a']} y0={0} y1={1300} />
      {Array.from({ length: 50 }).map((_, i) => (
        <rect key={i} x={R(i) * W} y={R(i, 2) * 1000} width={4 + R(i, 3) * 4} height={4 + R(i, 3) * 4} fill="#fff" opacity={0.5 + 0.5 * Math.sin(t * 2 + i)} />
      ))}
      <World cx={a} cy={620} r={r} ocean="#2e86d6" land="#58b86a" t={t} dir={1} />
      <World cx={b} cy={620} r={r} ocean="#3aa0a8" land="#c9a45a" t={t} dir={-1} />
      {gap < 120 && (
        <g stroke="#ffd36b" strokeWidth={8} fill="none" strokeLinecap="round">
          {Array.from({ length: 6 }).map((_, i) => {
            const yy = 460 + i * 60;
            const j = Math.sin(t * 20 + i * 3) * 12;
            return <path key={i} d={`M ${a + r - 6},${yy} L ${540 - 20 + j},${yy + 20} L ${540 + 20 - j},${yy - 10} L ${b - r + 6},${yy + 10}`} />;
          })}
        </g>
      )}
      {mask > 0.01 && (
        <g opacity={mask} transform="translate(540,640) scale(2.3)">
          <path d="M -118,-20 C -118,-130 -70,-150 0,-150 C 70,-150 118,-130 118,-20 C 118,70 80,135 0,142 C -80,135 -118,70 -118,-20 Z" fill="#0d0a14" stroke="#c28a3c" strokeWidth={6} />
          <path d="M -14,-148 L 14,-148 L 9,30 L 0,52 L -9,30 Z" fill="#c28a3c" opacity={0.6} />
          <rect x={-92} y={-20} width={72} height={14} rx={7} fill="#ffb02e" />
          <rect x={20} y={-20} width={72} height={14} rx={7} fill="#ffb02e" />
        </g>
      )}
      <rect x={-40} y={1250} width={W + 80} height={700} fill="#161230" stroke={OL} strokeWidth={5} />
      <Skyline color="#1d1840" y={1280} seed={14} h={380} />
      <rect x={-40} y={1300} width={W + 80} height={700} fill="#0f0c22" />
      <Embers t={t} n={22} color="#ffd36b" />
    </g>
  );
}

export function Flashback({ t, dark = 0 }: { t: number; dark?: number }) {
  const sky = dark > 0.5 ? ['#7a5a7a', '#654866', '#503a56', '#3e2e48'] : ['#e8b79a', '#d49aa0', '#b883a8', '#8f6aa0'];
  return (
    <g>
      <Bands colors={sky} y0={0} y1={1200} />
      <circle cx={300} cy={520} r={190} fill={dark > 0.5 ? '#a8667a' : '#ffe0a8'} stroke={OL} strokeWidth={5} opacity={0.9} />
      <Skyline color={dark > 0.5 ? '#3b2a48' : '#7a5a8a'} y={1180} seed={31} h={460} />
      <rect x={-40} y={1220} width={W + 80} height={800} fill={dark > 0.5 ? '#2c2036' : '#8a6a78'} stroke={OL} strokeWidth={5} />
      <path d="M -40,1300 C 200,1250 420,1330 680,1270 C 860,1240 1000,1290 1120,1270 L 1120,1400 L -40,1400 Z" fill={dark > 0.5 ? '#38284a' : '#9b7a88'} stroke={OL} strokeWidth={4} />
      {Array.from({ length: 36 }).map((_, i) => {
        const yy = (t * (30 + R(i) * 40) + R(i, 2) * 2000) % 2000;
        const xx = (R(i, 3) * W + t * 40) % W;
        return <rect key={i} x={xx} y={yy - 40} width={6 + R(i, 4) * 6} height={6 + R(i, 4) * 6} fill="#f4e6ff" opacity={0.6} />;
      })}
    </g>
  );
}

export function Throne({ t }: { t: number }) {
  const bolt = Math.sin(t * 9) > 0.86 || Math.sin(t * 5.3) > 0.95;
  return (
    <g>
      <Bands colors={['#10272c', '#143238', '#193f44', '#1f4c4f']} y0={0} y1={1150} />
      {bolt && (
        <g>
          <rect x={0} y={0} width={W} height={H} fill="#ffe28a" opacity={0.18} />
          <path d="M 640,-20 L 580,200 L 650,230 L 560,470 L 620,490 L 540,720" stroke="#ffe28a" strokeWidth={14} fill="none" strokeLinejoin="round" />
        </g>
      )}
      <path d="M 80,1400 L 80,700 L 120,520 L 160,700 L 260,700 L 260,400 L 310,240 L 360,400 L 360,800 L 740,800 L 740,420 L 790,260 L 840,420 L 840,700 L 940,700 L 980,520 L 1010,700 L 1010,1400 Z" fill="#0f1c25" stroke={OL} strokeWidth={6} />
      {[310, 790].map((x) => <path key={x} d={`M ${x},240 L ${x},170 L ${x + 40},190 L ${x},210`} fill="#c28a3c" stroke={OL} strokeWidth={4} />)}
      {[[200, 800], [540, 880], [880, 800]].map(([x, y], i) => (
        <rect key={i} x={x - 26} y={y} width={52} height={110} rx={26} fill="#ffb02e" opacity={0.6 + 0.3 * Math.sin(t * 3 + i)} stroke={OL} strokeWidth={4} />
      ))}
      <path d="M 340,1100 L 340,640 L 540,520 L 740,640 L 740,1100 Z" fill="#1a2a36" stroke="#c28a3c" strokeWidth={6} />
      <path d="M 460,1100 L 460,700 L 540,650 L 620,700 L 620,1100 Z" fill="#141f2a" stroke={OL} strokeWidth={5} />
      <rect x={-40} y={1360} width={W + 80} height={700} fill="#0d171d" stroke={OL} strokeWidth={5} />
      <Smoke t={t} color="#2f8a6a" shade="#1c5a46" n={6} base={1500} />
      <Embers t={t} n={18} color="#ffe28a" />
    </g>
  );
}

export function SplitPanel({ kind, t }: { kind: 'warm' | 'cold'; t: number }) {
  const warm = kind === 'warm';
  return (
    <g>
      <rect x={-40} y={-40} width={W + 80} height={H} fill={warm ? '#f7c35a' : '#2a0f22'} />
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2 + t * (warm ? 0.05 : -0.04);
        const cx = 540;
        const cy = warm ? 520 : 1200;
        return (
          <polygon key={i} points={`${cx},${cy} ${cx + Math.cos(a) * 1500},${cy + Math.sin(a) * 1500} ${cx + Math.cos(a + 0.12) * 1500},${cy + Math.sin(a + 0.12) * 1500}`} fill={warm ? '#ffd985' : '#4a1230'} opacity={0.85} />
        );
      })}
      {!warm && Array.from({ length: 16 }).map((_, i) => (
        <rect key={i} x={R(i) * W} y={((t * (60 + R(i, 2) * 60) + R(i, 3) * 900) % 900) + 700} width={5} height={40 + R(i, 4) * 60} fill="#ff4a4a" opacity={0.6} />
      ))}
    </g>
  );
}

/* ---------------- props & FX ---------------- */
export function WarMaul({ x, y, rot = -14, s = 1 }: { x: number; y: number; rot?: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-20} y={-30} width={40} height={400} rx={14} fill="#6b4a2e" stroke={OL} strokeWidth={6} />
      <rect x={-6} y={-30} width={12} height={400} rx={6} fill="#4a321e" />
      <rect x={-140} y={-170} width={280} height={150} rx={22} fill="#9aa1ad" stroke={OL} strokeWidth={7} />
      <path d="M 40,-170 L 140,-170 L 140,-20 L 40,-20 Z" fill="#6f7683" />
      <path d="M -120,-100 L -60,-96 M -100,-60 L -70,-50" stroke={OL} strokeWidth={5} />
      <path d="M -90,-20 C -92,10 -80,30 -84,60 C -70,50 -64,20 -62,-20 Z M 30,-20 C 26,20 38,40 34,70 C 52,50 50,20 52,-20 Z" fill="#b01d28" stroke={OL} strokeWidth={3} />
      <ellipse cx={-10} cy={22} rx={60} ry={12} fill="#b01d28" opacity={0.0} />
    </g>
  );
}

export function BrokenShield({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <g transform="rotate(-18) translate(-18,0)">
        <path d="M -150,0 A 150 150 0 0 1 150,0 L 120,6 L 80,-10 L 30,10 L -20,-8 L -70,8 L -110,-4 Z" fill="#1f8a96" stroke={OL} strokeWidth={7} />
        <path d="M -105,0 A 105 105 0 0 1 105,0 L 70,-8 L 30,6 L -20,-6 L -60,6 Z" fill="#f1e4c4" stroke={OL} strokeWidth={5} />
        <path d="M -60,0 A 60 60 0 0 1 60,0 L 30,-4 L -10,4 L -40,-2 Z" fill="#c84a3a" stroke={OL} strokeWidth={4} />
      </g>
      <g transform="translate(130,50) rotate(24)">
        <path d="M -150,0 A 150 150 0 0 0 150,0 L 120,-6 L 80,10 L 30,-10 L -20,8 L -70,-8 L -110,4 Z" fill="#1f8a96" stroke={OL} strokeWidth={7} />
        <path d="M -105,0 A 105 105 0 0 0 105,0 L 70,8 L 30,-6 L -20,6 L -60,-6 Z" fill="#f1e4c4" stroke={OL} strokeWidth={5} />
      </g>
    </g>
  );
}

export function RuneShield({ cx, cy, t, crack, shatter }: { cx: number; cy: number; t: number; crack: number; shatter: number }) {
  if (shatter > 0) {
    return (
      <g>
        {Array.from({ length: 34 }).map((_, i) => {
          const a = R(i) * Math.PI * 2;
          const d = shatter * (320 + R(i, 2) * 620);
          const px = cx + Math.cos(a) * (60 + d * 1);
          const py = cy + Math.sin(a) * (60 + d) + shatter * shatter * 500;
          const sz = 30 + R(i, 3) * 60;
          return (
            <polygon
              key={i}
              points={`0,${-sz} ${sz * 0.7},${sz * 0.5} ${-sz * 0.6},${sz * 0.6}`}
              transform={`translate(${px},${py}) rotate(${shatter * 400 * (R(i, 4) - 0.5)})`}
              fill={i % 2 ? '#ffd36b' : '#3fc9c3'}
              stroke={OL}
              strokeWidth={4}
              opacity={clamp(1.3 - shatter)}
            />
          );
        })}
      </g>
    );
  }
  const pulse = 1 + Math.sin(t * 5) * 0.015;
  return (
    <g transform={`translate(${cx},${cy}) scale(${pulse})`}>
      <circle r={340} fill="#3fc9c3" opacity={0.18} />
      <circle r={320} fill="none" stroke="#ffd36b" strokeWidth={12} />
      <circle r={270} fill="none" stroke="#3fc9c3" strokeWidth={8} strokeDasharray="30 18" transform={`rotate(${t * 30})`} />
      <g transform={`rotate(${-t * 22})`}>
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={i} d="M 0,-250 L 14,-210 L -14,-210 Z" fill="#ffd36b" stroke={OL} strokeWidth={3} transform={`rotate(${i * 30})`} />
        ))}
      </g>
      <polygon points="0,-190 165,95 -165,95" fill="none" stroke="#ffd36b" strokeWidth={8} transform={`rotate(${t * 12})`} />
      <polygon points="0,190 165,-95 -165,-95" fill="none" stroke="#3fc9c3" strokeWidth={8} transform={`rotate(${t * 12})`} />
      {crack > 0 && (
        <g stroke={OL} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M 0,0 L ${-90 * crack},${-120 * crack} L ${-60 * crack},${-250 * crack}`} />
          <path d={`M 0,0 L ${130 * crack},${-40 * crack} L ${250 * crack},${-110 * crack}`} />
          <path d={`M 0,0 L ${60 * crack},${150 * crack} L ${150 * crack},${250 * crack}`} />
          <path d={`M 0,0 L ${-150 * crack},${70 * crack} L ${-260 * crack},${90 * crack}`} />
        </g>
      )}
    </g>
  );
}

/** Hand + thumb trembling over the red switch (picture-in-picture inset) */
export function SwitchHand({ cx, cy, t }: { cx: number; cy: number; t: number }) {
  const tx = Math.sin(t * 22) * 5;
  const ty = Math.sin(t * 17) * 5;
  const pulse = 0.5 + 0.5 * Math.abs(Math.sin(t * 5));
  return (
    <g transform={`translate(${cx},${cy})`}>
      <rect x={-210} y={-210} width={420} height={420} fill="#2a1a30" />
      <rect x={-110} y={-30} width={220} height={260} rx={28} fill="#2d3340" stroke={OL} strokeWidth={7} />
      <circle cx={0} cy={50} r={62} fill="#7a0f18" stroke={OL} strokeWidth={7} />
      <circle cx={0} cy={50} r={44} fill="#ff3b3b" opacity={0.4 + 0.6 * pulse} />
      <path d="M -110,-30 L 110,-30" stroke="#3fc9c3" strokeWidth={8} />
      <g transform={`translate(${tx},${ty})`}>
        <path d="M -40,-260 C -50,-160 -48,-70 -16,-8 C 6,30 40,10 38,-30 L 36,-260 Z" fill="#b8794f" stroke={OL} strokeWidth={7} strokeLinejoin="round" />
        <path d="M 36,-260 L 38,-30 C 40,10 6,30 -16,-8 C 14,-40 18,-140 20,-260 Z" fill="#935a38" />
        <path d="M -30,-70 C -12,-62 10,-62 28,-70" stroke={OL} strokeWidth={5} fill="none" />
      </g>
      <g transform={`translate(${-130 + tx * 0.4},${-170})`}>
        {[0, 1, 2].map((i) => <rect key={i} x={i * 62} y={0} width={54} height={150} rx={27} fill="#b8794f" stroke={OL} strokeWidth={6} />)}
      </g>
    </g>
  );
}

export function Vignette({ strength = 0.5, pulse = 0 }: { strength?: number; pulse?: number }) {
  const s = strength + pulse * 0.25;
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id="vg" cx="50%" cy="50%" r="75%">
          <stop offset="55%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity={clamp(s, 0, 0.95)} />
        </radialGradient>
      </defs>
      <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="url(#vg)" />
    </g>
  );
}

export function SnapFlash({ p }: { p: number }) {
  if (p <= 0 || p >= 1) return null;
  const k = Math.sin(p * Math.PI);
  return (
    <g pointerEvents="none">
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#e6d6ff" opacity={k * 0.8} />
      <circle cx={540} cy={820} r={p * 1500} fill="none" stroke="#9b5cff" strokeWidth={50 * (1 - p)} opacity={0.9} />
    </g>
  );
}
