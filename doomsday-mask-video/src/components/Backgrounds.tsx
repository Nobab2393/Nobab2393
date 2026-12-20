import type { BgId, Prop } from '../lib/anim';
import { clamp } from '../lib/anim';

const OUT = '#100b14';
const stars = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 193 + 71) % 1080,
  y: 40 + ((i * 137) % 760),
  r: 1.2 + (i % 4) * 0.8,
}));

function Sky({ t, uid, fire = false }: { t: number; uid: string; fire?: boolean }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={fire ? '#241226' : '#080b20'} />
          <stop offset="0.58" stopColor={fire ? '#6f2030' : '#182449'} />
          <stop offset="1" stopColor="#130d18" />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill={`url(#${uid}-sky)`} />
      {stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.25 + 0.35 * Math.sin(t * 1.7 + i) ** 2} />)}
      <circle cx={865} cy={255} r={100} fill={fire ? '#d56642' : '#a7b8da'} opacity={0.5} />
    </g>
  );
}

function City({ t, fire = false, ash = false }: { t: number; fire?: boolean; ash?: boolean }) {
  return (
    <g>
      {Array.from({ length: 18 }, (_, i) => {
        const x = i * 66 - 20;
        const h = 170 + ((i * 173) % 420);
        return (
          <g key={i}>
            <rect x={x} y={1400 - h} width={72} height={h + 400} fill={ash ? '#292630' : '#121528'} stroke={OUT} strokeWidth={4} />
            {Array.from({ length: 5 }, (_, j) => <rect key={j} x={x + 12 + (j % 2) * 25} y={1430 - h + j * 54} width={11} height={20} fill={fire ? '#ffb13b' : '#8aa0bd'} opacity={0.35 + ((i + j) % 3) * 0.15} />)}
          </g>
        );
      })}
      <rect y={1400} width={1080} height={520} fill="#0b0a10" />
      {fire && [150, 460, 820].map((x, i) => (
        <g key={x} transform={`translate(${x} ${1340 - (i % 2) * 90})`}>
          <path d={`M 0 90 Q ${-65 - Math.sin(t * 3 + i) * 20} 10 -5 100`} stroke="#2b2026" strokeWidth={46} fill="none" opacity={0.5} />
          <path d="M 0 80 Q -48 20 0 -40 Q 55 20 0 80" fill="#ff6a22" opacity={0.85} />
          <path d="M 0 65 Q -24 24 2 -10 Q 28 28 0 65" fill="#ffe14a" />
        </g>
      ))}
    </g>
  );
}

function Ground({ children }: { children?: React.ReactNode }) {
  return (
    <g>
      <path d="M 0 1410 Q 260 1340 520 1410 T 1080 1380 L 1080 1920 L 0 1920 Z" fill="#111018" />
      <path d="M 0 1450 Q 300 1370 610 1450 T 1080 1420" fill="none" stroke="#37303a" strokeWidth={16} />
      {children}
    </g>
  );
}

function GreenSmoke({ t }: { t: number }) {
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <ellipse key={i} cx={150 + i * 270 + Math.sin(t * 0.7 + i) * 45} cy={1540 - i * 100} rx={260} ry={95} fill="#2eff8a" opacity={0.07 + i * 0.012} />
      ))}
    </g>
  );
}

function ShieldShape({ x, y, s = 1, broken = 0 }: { x: number; y: number; s?: number; broken?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {broken <= 0 ? (
        <g>
          <circle r={150} fill="#b82235" stroke="#e7edf5" strokeWidth={18} />
          <circle r={105} fill="#e7edf5" />
          <circle r={72} fill="#b82235" />
          <circle r={40} fill="#244c91" />
          <path d="M -26 0 L 26 0 M 0 -26 L 0 26" stroke="#e7edf5" strokeWidth={10} strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path d="M -8 -150 A 150 150 0 0 0 -8 150 L -35 90 L -18 40 L -45 -15 L -20 -80 Z" fill="#b82235" stroke="#e7edf5" strokeWidth={14} transform={`translate(${-broken * 45} 0) rotate(${-broken * 9})`} />
          <path d="M 8 -150 A 150 150 0 0 1 8 150 L 35 90 L 18 40 L 45 -15 L 20 -80 Z" fill="#244c91" stroke="#e7edf5" strokeWidth={14} transform={`translate(${broken * 45} 0) rotate(${broken * 9})`} />
        </g>
      )}
    </g>
  );
}

function Planet({ x, y, r, color, ring = false }: { x: number; y: number; r: number; color: string; ring?: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={color} stroke="#f2a28d" strokeWidth={8} opacity={0.94} />
      <path d={`M ${x - r * 0.75} ${y - r * 0.35} Q ${x} ${y - r * 0.7} ${x + r * 0.8} ${y - r * 0.25}`} stroke="#e8b09a" strokeWidth={20} fill="none" opacity={0.35} />
      {ring && <ellipse cx={x} cy={y} rx={r * 1.55} ry={r * 0.36} fill="none" stroke="#f5c5a8" strokeWidth={16} opacity={0.55} transform={`rotate(-18 ${x} ${y})`} />}
    </g>
  );
}

export function Background({ id, t, uid }: { id: BgId; t: number; uid: string }) {
  switch (id) {
    case 'ruins':
      return <g><Sky t={t} uid={uid} fire /><City t={t} fire ash /><Ground><GreenSmoke t={t} /></Ground><rect width={1080} height={1920} fill="#3b1022" opacity={0.12} /></g>;
    case 'compound':
      return <g><Sky t={t} uid={uid} /><rect y={800} width={1080} height={700} fill="#14182a" /><path d="M 100 1260 L 190 850 L 890 850 L 980 1260 Z" fill="#252d43" stroke="#53607c" strokeWidth={8} /><path d="M 270 850 L 320 570 L 760 570 L 810 850" fill="#181e31" stroke="#53607c" strokeWidth={9} /><rect x={455} y={920} width={170} height={340} fill="#080b13" /><Ground /></g>;
    case 'city':
      return <g><Sky t={t} uid={uid} fire /><City t={t} ash /><rect width={1080} height={1920} fill="#9a9a9a" opacity={0.12} />{Array.from({ length: 35 }, (_, i) => <circle key={i} cx={(i * 179) % 1080} cy={(i * 263 + t * 24) % 1920} r={3 + (i % 5)} fill="#c5c0b8" opacity={0.28} />)}</g>;
    case 'timeline':
      return <g><Sky t={t} uid={uid} /><circle cx={540} cy={800} r={420} fill="none" stroke="#55d9ff" strokeWidth={5} opacity={0.32} />{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={540} cy={800} rx={130 + i * 90} ry={410 - i * 42} fill="none" stroke={i % 2 ? '#b787ff' : '#55d9ff'} strokeWidth={5} opacity={0.36} transform={`rotate(${t * (i % 2 ? -4 : 5) + i * 35} 540 800)`} />)}{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={540 + Math.cos(t * 0.25 + i) * (170 + i * 20)} cy={800 + Math.sin(t * 0.25 + i) * (170 + i * 20)} r={9} fill="#9eefff" />)}<Ground /></g>;
    case 'incursion':
      return <g><Sky t={t} uid={uid} fire /><Planet x={250} y={420} r={340} color="#365a94" ring /><Planet x={930} y={230} r={400} color="#8c3a3a" /><path d="M 540 0 L 500 600 L 610 980 L 520 1450" stroke="#ff9a65" strokeWidth={13} opacity={0.55} /><Ground><GreenSmoke t={t} /></Ground></g>;
    case 'battle':
      return <g><Sky t={t} uid={uid} fire /><Planet x={930} y={300} r={260} color="#76313a" /><City t={t} fire ash /><Ground><GreenSmoke t={t} /></Ground><path d="M 0 1100 Q 540 900 1080 1100" stroke="#ef5c3f" strokeWidth={10} opacity={0.35} fill="none" /></g>;
    case 'flash':
      return <g><Sky t={t} uid={uid} /><rect width={1080} height={1920} fill="#f2c79b" opacity={0.16} /><circle cx={250} cy={500} r={230} fill="#ffe7ae" opacity={0.3} /><City t={t} ash /><Ground /><rect width={1080} height={1920} fill="#3b2d42" opacity={0.2} /></g>;
    case 'darkhold':
      return <g><rect width={1080} height={1920} fill="#090711" /><circle cx={540} cy={720} r={480} fill="#321546" opacity={0.5} />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${100 + i * 220} 0 L ${220 + i * 170} 1200`} stroke="#7f3fa0" strokeWidth={10} opacity={0.2} />)}<path d="M 0 1460 L 1080 1460 L 1080 1920 L 0 1920 Z" fill="#160e1d" /><path d="M 150 1420 L 930 1420 L 830 1530 L 250 1530 Z" fill="#2b1735" stroke="#8d56ac" strokeWidth={8} /></g>;
    case 'throne':
      return <g><rect width={1080} height={1920} fill="#080d12" /><path d="M 0 0 L 260 0 L 310 1400 L 0 1500 Z M 1080 0 L 820 0 L 770 1400 L 1080 1500 Z" fill="#16432d" /><path d="M 290 300 L 790 300 L 720 1460 L 360 1460 Z" fill="#1c252c" stroke="#63737a" strokeWidth={9} /><path d="M 340 220 L 740 220 L 680 720 L 400 720 Z" fill="#242f36" stroke="#8c9ba1" strokeWidth={7} /><circle cx={540} cy={430} r={95} fill="#65b47d" opacity={0.25} /><Ground /></g>;
    case 'rip':
      return <g><Sky t={t} uid={uid} fire /><path d="M 540 0 L 420 360 L 610 610 L 460 950 L 650 1230 L 540 1600" stroke="#ffcf73" strokeWidth={22} fill="none" opacity={0.65} /><path d="M 540 0 L 420 360 L 610 610 L 460 950 L 650 1230 L 540 1600" stroke="#fff6d0" strokeWidth={6} fill="none" /><rect width={1080} height={1920} fill="#8d102b" opacity={0.16} /><Ground><GreenSmoke t={t} /></Ground></g>;
    case 'warm':
      return <g><defs><linearGradient id={`${uid}-warm`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f6bb72" /><stop offset="1" stopColor="#7d3850" /></linearGradient></defs><rect width={1080} height={1920} fill={`url(#${uid}-warm)`} /><circle cx={260} cy={400} r={210} fill="#fff1ba" opacity={0.4} /><City t={t} ash /><rect width={1080} height={1920} fill="#ffca6a" opacity={0.1} /></g>;
    case 'crimson':
      return <g><defs><linearGradient id={`${uid}-crimson`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#480b20" /><stop offset="1" stopColor="#10050e" /></linearGradient></defs><rect width={1080} height={1920} fill={`url(#${uid}-crimson)`} /><path d="M 540 0 L 390 500 L 610 830 L 470 1300 L 620 1920" stroke="#ff3a52" strokeWidth={13} opacity={0.45} /><Ground /></g>;
    default:
      return <rect width={1080} height={1920} fill="#080810" />;
  }
}

export function PropView({ p, t }: { p: Prop; t: number }) {
  if (p.t0 !== undefined && t < p.t0) return null;
  if (p.t1 !== undefined && t > p.t1) return null;
  const s = p.s ?? 1;
  if (p.k === 'hammer') {
    return (
      <g transform={`translate(${p.x} ${p.y}) scale(${s}) rotate(-18)`}>
        <rect x={-18} y={-30} width={36} height={260} rx={13} fill="#735236" stroke={OUT} strokeWidth={7} />
        <path d="M -6 -20 L 9 100" stroke="#a1121f" strokeWidth={8} strokeLinecap="round" />
        <path d="M -105 -125 L 90 -125 L 120 -45 L -120 -45 Z" fill="#737e8c" stroke={OUT} strokeWidth={9} />
        <path d="M -82 -108 L 70 -108" stroke="#c8d4e1" strokeWidth={9} />
      </g>
    );
  }
  if (p.k === 'shield') {
    const age = t - (p.t0 ?? 0);
    return <g opacity={t > 9.4 ? 1 - (t - 9.4) / 0.5 : 1}><ShieldShape x={p.x} y={p.y} s={s} broken={age > 2.2 ? Math.min(1, (age - 2.2) / 0.5) : 0} /></g>;
  }
  if (p.k === 'shieldHalves') return <ShieldShape x={p.x} y={p.y} s={s} broken={1} />;
  if (p.k === 'dust') {
    const a = clamp((t - (p.t0 ?? 0)) / ((p.t1 ?? 1) - (p.t0 ?? 0)));
    return (
      <g opacity={1 - a * 0.75}>
        <circle cx={p.x} cy={p.y - 500} r={100} fill="#b99b82" opacity={0.35} />
        <path d={`M ${p.x - 90} ${p.y - 420} L ${p.x + 80} ${p.y - 420} L ${p.x + 110} ${p.y} L ${p.x - 110} ${p.y} Z`} fill="#6c5a52" />
        {Array.from({ length: 38 }, (_, i) => {
          const ang = i * 2.4;
          const rad = a * (100 + (i % 8) * 36);
          return <circle key={i} cx={p.x + Math.cos(ang) * rad} cy={p.y - 380 - (i % 9) * 45 - a * 160} r={5 + (i % 5)} fill="#d7c0a2" opacity={0.65 - a * 0.45} />;
        })}
      </g>
    );
  }
  return null;
}