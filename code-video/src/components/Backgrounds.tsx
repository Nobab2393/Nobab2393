"use client";
import type { BgId, PropDef } from "@/lib/anim";

const OUT = "#17101f";
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function Flames({ x0, y, w, n, h, t, c1 = "#ff7a1a", c2 = "#ffd23a", seed = 0 }: { x0: number; y: number; w: number; n: number; h: number; t: number; c1?: string; c2?: string; seed?: number }) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const x = x0 + (k + 0.5) * (w / n);
    const hh = h * (0.7 + 0.5 * rnd(k + seed)) + Math.sin(t * 7 + k * 1.9) * h * 0.14;
    const sw = Math.sin(t * 4 + k) * 8;
    const hw = w / n / 2 + 6;
    out.push(
      <g key={k}>
        <path d={`M ${x - hw} ${y} Q ${x - hw * 0.5} ${y - hh * 0.5} ${x + sw} ${y - hh} Q ${x + hw * 0.5} ${y - hh * 0.5} ${x + hw} ${y} Z`} fill={c1} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M ${x - hw * 0.5} ${y} Q ${x - hw * 0.2} ${y - hh * 0.35} ${x + sw * 0.6} ${y - hh * 0.62} Q ${x + hw * 0.3} ${y - hh * 0.3} ${x + hw * 0.5} ${y} Z`} fill={c2} />
      </g>,
    );
  }
  return <g>{out}</g>;
}

function Smoke({ t, c1, c2, n = 9, y0 = 1500 }: { t: number; c1: string; c2: string; n?: number; y0?: number }) {
  return (
    <g>
      {Array.from({ length: n }).map((_, k) => {
        const life = ((t * 0.06 + rnd(k) * 3) % 1);
        const x = 80 + rnd(k + 9) * 920 + Math.sin(t * 0.5 + k) * 30;
        const y = y0 - life * 900;
        const r = 90 + life * 140 + rnd(k + 3) * 50;
        return (
          <g key={k} opacity={Math.min(1, (1 - life) * 1.8)}>
            <circle cx={x} cy={y} r={r} fill={c1} stroke={OUT} strokeWidth={3} />
            <circle cx={x + r * 0.28} cy={y + r * 0.12} r={r * 0.7} fill={c2} />
          </g>
        );
      })}
    </g>
  );
}

function Particles({ t, n, color, speed = 60, size = 5, up = false, y0 = 0, y1 = 1920 }: { t: number; n: number; color: string; speed?: number; size?: number; up?: boolean; y0?: number; y1?: number }) {
  return (
    <g fill={color}>
      {Array.from({ length: n }).map((_, k) => {
        const span = y1 - y0;
        const off = rnd(k) * span;
        const y = up ? y1 - ((t * speed + off) % span) : y0 + ((t * speed + off) % span);
        const x = rnd(k + 50) * 1080 + Math.sin(t * 1.1 + k) * 24;
        return <rect key={k} x={x} y={y} width={size * (0.6 + rnd(k + 7))} height={size * (0.6 + rnd(k + 7))} transform={`rotate(${(t * 90 + k * 40) % 360} ${x} ${y})`} />;
      })}
    </g>
  );
}

function Skyline({ fill, shade, y, seed = 1, h = 520 }: { fill: string; shade: string; y: number; seed?: number; h?: number }) {
  const pts: React.ReactNode[] = [];
  let x = -20;
  let k = 0;
  while (x < 1100) {
    const w = 90 + rnd(seed + k) * 110;
    const hh = h * (0.4 + rnd(seed + k + 20) * 0.6);
    const broken = rnd(seed + k + 40) > 0.4;
    const d = broken
      ? `M ${x} ${y} L ${x} ${y - hh} L ${x + w * 0.4} ${y - hh - 30} L ${x + w * 0.55} ${y - hh + 40} L ${x + w} ${y - hh * 0.8} L ${x + w} ${y} Z`
      : `M ${x} ${y} L ${x} ${y - hh} L ${x + w} ${y - hh} L ${x + w} ${y} Z`;
    pts.push(
      <g key={k}>
        <path d={d} fill={fill} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M ${x + w * 0.6} ${y} L ${x + w * 0.6} ${y - hh * 0.9} L ${x + w} ${y - hh * 0.8} L ${x + w} ${y} Z`} fill={shade} />
        {Array.from({ length: 4 }).map((_, r) => (
          <rect key={r} x={x + 14} y={y - hh + 50 + r * 70} width={w * 0.3} height={24} fill={shade} opacity={rnd(seed + k * 7 + r) > 0.5 ? 1 : 0.3} />
        ))}
      </g>,
    );
    x += w + 8;
    k++;
  }
  return <g>{pts}</g>;
}

function Bands({ cols, h = 1500 }: { cols: string[]; h?: number }) {
  const step = h / cols.length;
  return <g>{cols.map((c, i) => <rect key={i} x={0} y={i * step} width={1080} height={step + 2} fill={c} />)}</g>;
}

function Earth({ cx, cy, r, rot, ocean = "#2a6fd6", land = "#3fae5a", dark = "#173a7a" }: { cx: number; cy: number; r: number; rot: number; ocean?: string; land?: string; dark?: string }) {
  const id = `earth${Math.round(cx)}${Math.round(r)}`;
  return (
    <g>
      <clipPath id={id}><circle cx={cx} cy={cy} r={r} /></clipPath>
      <circle cx={cx} cy={cy} r={r} fill={ocean} />
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${((rot * 30) % (r * 2.6)) - r * 1.3} 0)`}>
          <path d={`M ${cx - r * 0.7} ${cy - r * 0.3} Q ${cx - r * 0.3} ${cy - r * 0.8} ${cx + r * 0.1} ${cy - r * 0.3} Q ${cx - r * 0.1} ${cy + r * 0.2} ${cx - r * 0.5} ${cy + r * 0.1} Z`} fill={land} />
          <path d={`M ${cx + r * 0.3} ${cy + r * 0.2} Q ${cx + r * 0.7} ${cy} ${cx + r * 0.8} ${cy + r * 0.5} Q ${cx + r * 0.5} ${cy + r * 0.8} ${cx + r * 0.2} ${cy + r * 0.5} Z`} fill={land} />
        </g>
        <circle cx={cx + r * 0.45} cy={cy + r * 0.1} r={r * 1.05} fill="none" />
        <path d={`M ${cx + r * 0.3} ${cy - r} A ${r} ${r} 0 0 1 ${cx + r * 0.3} ${cy + r} A ${r * 1.2} ${r * 1.2} 0 0 0 ${cx + r * 0.3} ${cy - r} Z`} fill={dark} opacity={0.55} />
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={OUT} strokeWidth={5} />
    </g>
  );
}

export function Bg({ id, t, u, timerT0 = 65 }: { id: BgId; t: number; u: number; timerT0?: number }) {
  switch (id) {
    case "ruins":
      return (
        <g>
          <Bands cols={["#2a0c14", "#3d1018", "#5c1a16", "#7e2415", "#a63818", "#c2561c"]} h={1500} />
          <circle cx={800} cy={1150} r={210} fill="#f59a3a" stroke={OUT} strokeWidth={4} />
          <Skyline fill="#1b0b10" shade="#12070b" y={1500} seed={3} h={760} />
          <rect x={0} y={1500} width={1080} height={420} fill="#2b1a1d" />
          <path d="M 0 1500 L 1080 1500" stroke={OUT} strokeWidth={5} />
          <path d="M 0 1640 L 140 1580 L 260 1650 L 420 1590 L 600 1660 L 800 1600 L 1080 1670 L 1080 1920 L 0 1920 Z" fill="#3d2427" stroke={OUT} strokeWidth={3} />
          <Flames x0={0} y={1500} w={1080} n={9} h={230} t={t} seed={4} />
          <Smoke t={t} c1="#2f9a48" c2="#3fbf5a" />
          <Particles t={t} n={26} color="#ffb04a" speed={90} size={7} up y0={400} y1={1500} />
        </g>
      );
    case "compound":
      return (
        <g>
          <Bands cols={["#6e747e", "#848a94", "#9aa0a8", "#b0b5bc", "#c3c7cc"]} h={1500} />
          <path d="M 120 1500 L 120 560 L 300 400 L 380 520 L 560 380 L 700 620 L 960 500 L 960 1500 Z" fill="#4a4f5c" stroke={OUT} strokeWidth={5} strokeLinejoin="round" />
          <path d="M 640 1500 L 640 620 L 700 620 L 960 500 L 960 1500 Z" fill="#383c48" />
          {Array.from({ length: 5 }).map((_, r) => Array.from({ length: 5 }).map((__, c) => (
            <rect key={`${r}${c}`} x={160 + c * 150} y={600 + r * 140} width={90} height={80} fill={rnd(r * 5 + c) > 0.5 ? "#222633" : "#8fb4cf"} stroke={OUT} strokeWidth={3} />
          )))}
          <rect x={0} y={1500} width={1080} height={420} fill="#585d68" />
          <path d="M 0 1500 H 1080" stroke={OUT} strokeWidth={5} />
          <Flames x0={200} y={1500} w={700} n={5} h={160} t={t} seed={11} />
          <Particles t={t} n={60} color="#e6e8ec" speed={50} size={6} />
        </g>
      );
    case "city":
      return (
        <g>
          <Bands cols={["#4a3a52", "#6a4a58", "#8a5a56", "#b0705a", "#d08a5c"]} h={1500} />
          <Skyline fill="#2c2433" shade="#201a26" y={1500} seed={21} h={900} />
          <rect x={0} y={1500} width={1080} height={420} fill="#3a323f" />
          <path d="M 0 1500 H 1080" stroke={OUT} strokeWidth={5} />
          {[200, 520, 860].map((x, i) => (
            <g key={x}>
              <path d={`M ${x} 1500 l 20 -60 l 20 60 Z`} fill="#6a6272" stroke={OUT} strokeWidth={3} />
              {rnd(Math.floor(t * 9) + i) > 0.4 && <path d={`M ${x + 20} 1440 l -14 -30 l 18 6 l -6 -34 l 28 40 l -16 -4 Z`} fill="#7fe3ff" stroke={OUT} strokeWidth={2.5} />}
            </g>
          ))}
          <Flames x0={0} y={1500} w={1080} n={7} h={120} t={t} seed={31} />
          <Smoke t={t} c1="#3a3040" c2="#4c4054" n={6} />
        </g>
      );
    case "timeline": {
      const lines = [0, 1, 2, 3, 4, 5, 6];
      return (
        <g>
          <Bands cols={["#150a2e", "#1d0f3a", "#241346", "#2c1852"]} h={1920} />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={540} cy={820} r={160 + i * 110} fill="none" stroke={i % 2 ? "#6a3fd0" : "#f2b632"} strokeWidth={5} strokeDasharray="30 22" strokeDashoffset={t * (i % 2 ? 30 : -30)} />
          ))}
          {lines.map((k) => {
            const x = 90 + k * 150;
            const broke = u > 0.45 + rnd(k) * 0.4;
            return (
              <g key={k}>
                <path d={`M ${x} 1500 C ${x + 60} 1200 ${x - 80} 1000 ${540 + (k - 3) * 40} 820`} fill="none" stroke={broke ? "#ff3a52" : "#f2b632"} strokeWidth={7} strokeLinecap="round" strokeDasharray={broke ? "40 28" : "none"} />
                {broke && <path d={`M ${540 + (k - 3) * 40 - 18} 802 l 36 36 m 0 -36 l -36 36`} stroke="#ff3a52" strokeWidth={8} strokeLinecap="round" />}
              </g>
            );
          })}
          <Particles t={t} n={40} color="#f2b632" speed={25} size={5} up y0={200} y1={1800} />
        </g>
      );
    }
    case "incursion": {
      const p = Math.min(1, u);
      const gap = 560 - p * 200;
      return (
        <g>
          <Bands cols={["#070a22", "#0b1030", "#101a42", "#16225a"]} h={1920} />
          {Array.from({ length: 40 }).map((_, k) => <circle key={k} cx={rnd(k) * 1080} cy={rnd(k + 5) * 1920} r={2 + rnd(k + 9) * 3} fill="#fff" opacity={0.5 + 0.5 * Math.sin(t * 2 + k)} />)}
          <Earth cx={540} cy={960 - gap} r={330} rot={t} />
          <Earth cx={540} cy={960 + gap} r={330} rot={-t} ocean="#c24a3a" land="#e0b24a" dark="#5a1a16" />
          <path d={`M 120 960 L 300 ${940 + Math.sin(t * 9) * 10} L 420 ${985} L 540 ${930} L 680 ${990} L 800 ${945} L 960 ${960}`} fill="none" stroke="#ffb04a" strokeWidth={10} strokeLinejoin="round" />
          <circle cx={540} cy={960} r={40 + p * 120} fill="#ff7a1a" opacity={0.35 + p * 0.3} />
        </g>
      );
    }
    case "battle":
      return (
        <g>
          <Bands cols={["#0f1a2a", "#16243a", "#1f3550", "#2a4a6b", "#3a6088", "#4f7ca4"]} h={1500} />
          <circle cx={300} cy={1100} r={170} fill="#9ec7e8" stroke={OUT} strokeWidth={4} />
          <Skyline fill="#101a28" shade="#0b121c" y={1500} seed={42} h={800} />
          <rect x={0} y={1500} width={1080} height={420} fill="#2a3340" />
          <path d="M 0 1500 H 1080" stroke={OUT} strokeWidth={5} />
          <path d="M 0 1660 L 180 1600 L 380 1680 L 600 1610 L 820 1690 L 1080 1620 L 1080 1920 L 0 1920 Z" fill="#35404f" stroke={OUT} strokeWidth={3} />
          <Flames x0={0} y={1500} w={1080} n={8} h={160} t={t} c1="#3a8cd6" c2="#a8e4ff" seed={51} />
          <Smoke t={t} c1="#26354a" c2="#32445c" n={7} />
          <Particles t={t} n={30} color="#a8e4ff" speed={70} size={5} up y0={500} y1={1500} />
        </g>
      );
    case "flash":
      return (
        <g>
          <Bands cols={["#2d2940", "#3a3550", "#474164", "#544e78", "#625c8a"]} h={1500} />
          <circle cx={800} cy={1000} r={180} fill="#b7a9e0" stroke={OUT} strokeWidth={4} />
          <Skyline fill="#23203a" shade="#1a1830" y={1500} seed={61} h={760} />
          <rect x={0} y={1500} width={1080} height={420} fill="#2f2c3d" />
          <path d="M 0 1500 H 1080" stroke={OUT} strokeWidth={5} />
          <Particles t={t} n={90} color="#cfc8e6" speed={40} size={6} />
        </g>
      );
    case "darkhold":
      return (
        <g>
          <Bands cols={["#12000f", "#1c0518", "#240a20", "#2e1028"]} h={1920} />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={540} cy={900} r={180 + i * 120} fill="none" stroke={i % 2 ? "#a21e5f" : "#8a3dff"} strokeWidth={6} strokeDasharray={`${20 + i * 10} ${16 + i * 6}`} strokeDashoffset={t * (i % 2 ? 40 : -40)} />
          ))}
          {Array.from({ length: 12 }).map((_, k) => {
            const a = (k / 12) * Math.PI * 2 + t * 0.4;
            const x = 540 + Math.cos(a) * 420, y = 900 + Math.sin(a) * 420;
            return <path key={k} d={`M ${x} ${y - 18} L ${x + 14} ${y} L ${x} ${y + 18} L ${x - 14} ${y} Z`} fill="#e8c06a" stroke={OUT} strokeWidth={2.5} />;
          })}
          <rect x={0} y={1500} width={1080} height={420} fill="#1a0616" />
          <path d="M 0 1500 H 1080" stroke={OUT} strokeWidth={5} />
          <Particles t={t} n={40} color="#a21e5f" speed={50} size={6} up y0={300} y1={1500} />
        </g>
      );
    case "throne":
      return (
        <g>
          <Bands cols={["#0d1a14", "#122419", "#173020", "#1d3c28"]} h={1500} />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M ${60 + i * 340} 1500 L ${60 + i * 340} 700 Q ${230 + i * 340} 360 ${400 + i * 340} 700 L ${400 + i * 340} 1500 Z`} fill="#0a120e" stroke={OUT} strokeWidth={5} />
          ))}
          <path d="M 340 1500 L 340 900 Q 540 560 740 900 L 740 1500 Z" fill="#2c3a34" stroke={OUT} strokeWidth={5} />
          <path d="M 440 1500 L 440 700 L 540 560 L 640 700 L 640 1500 Z" fill="#3a4a42" stroke={OUT} strokeWidth={5} />
          <rect x={0} y={1500} width={1080} height={420} fill="#14201a" />
          <path d="M 0 1500 H 1080" stroke={OUT} strokeWidth={5} />
          <Flames x0={40} y={1100} w={120} n={2} h={110} t={t} c1="#4cd27a" c2="#d6ffe2" seed={71} />
          <Flames x0={920} y={1100} w={120} n={2} h={110} t={t} c1="#4cd27a" c2="#d6ffe2" seed={72} />
          <Particles t={t} n={26} color="#6af09a" speed={40} size={5} up y0={300} y1={1500} />
        </g>
      );
    case "rip": {
      const remain = 60 - (t - timerT0);
      return (
        <g>
          <Bands cols={["#2a0a14", "#46101a", "#6a1a18", "#8c2a14"]} h={1920} />
          <path d={`M 540 -20 L 470 300 L 600 520 L 450 800 L 620 1080 L 500 1380 L 560 1700`} fill="none" stroke="#ffb04a" strokeWidth={46} strokeLinejoin="round" opacity={0.35 + 0.2 * Math.sin(t * 6)} />
          <path d={`M 540 -20 L 470 300 L 600 520 L 450 800 L 620 1080 L 500 1380 L 560 1700`} fill="none" stroke="#fff1b8" strokeWidth={14} strokeLinejoin="round" />
          <Earth cx={880} cy={430} r={150} rot={t} ocean="#c24a3a" land="#e0b24a" dark="#5a1a16" />
          <Particles t={t} n={50} color="#ffb04a" speed={110} size={7} up y0={200} y1={1700} />
          <rect x={0} y={1500} width={1080} height={420} fill="#2a1414" />
          <path d="M 0 1500 H 1080" stroke={OUT} strokeWidth={5} />
          <g>
            <rect x={300} y={310} width={480} height={150} rx={24} fill="#12060c" stroke="#ff3a52" strokeWidth={7} />
            <text x={540} y={425} textAnchor="middle" fontSize={120} fontWeight={900} fill="#ff3a52" fontFamily="Hind Siliguri, sans-serif">{`${Math.floor(Math.max(0, remain) / 60)}:${String(Math.floor(Math.max(0, remain) % 60)).padStart(2, "0")}`}</text>
          </g>
        </g>
      );
    }
    case "warm":
      return (
        <g>
          <Bands cols={["#f7d98a", "#f5c26b", "#f0aa55", "#e8944a"]} h={1920} />
          <circle cx={540} cy={800} r={420} fill="#ffe7a8" stroke={OUT} strokeWidth={4} />
          <circle cx={540} cy={800} r={290} fill="#fff3cf" />
          <Particles t={t} n={30} color="#fff7dc" speed={20} size={7} up />
        </g>
      );
    case "crimson":
      return (
        <g>
          <Bands cols={["#1c0307", "#2a0509", "#3a0710", "#4c0a14"]} h={1920} />
          <circle cx={540} cy={800} r={420} fill="#7a0f1a" stroke={OUT} strokeWidth={4} />
          <circle cx={540} cy={800} r={270} fill="#a3141f" />
          <Particles t={t} n={40} color="#ff5a3a" speed={80} size={6} up />
        </g>
      );
    default:
      return (
        <g>
          <Bands cols={["#cdeaf5", "#bfe3f2", "#b1dcee"]} h={1500} />
          <rect x={0} y={1500} width={1080} height={420} fill="#8fc0d6" />
          <path d="M 0 1500 H 1080" stroke={OUT} strokeWidth={5} />
          <circle cx={820} cy={520} r={120} fill="#fff7d6" stroke={OUT} strokeWidth={4} />
          <rect x={90} y={700} width={280} height={420} rx={14} fill="#a6d2e6" stroke={OUT} strokeWidth={5} />
          <path d="M 230 700 V 1120 M 90 910 H 370" stroke={OUT} strokeWidth={5} />
        </g>
      );
  }
}

// ───────────────────────── props ─────────────────────────
function Dust({ t, p, x, y }: { t: number; p: number; x: number; y: number }) {
  const edge = -110 + p * 240;
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={`dustclip${Math.round(x)}`}><rect x={-300} y={-420} width={edge + 300} height={440} /></clipPath>
      <g clipPath={`url(#dustclip${Math.round(x)})`} opacity={1 - p * 0.25}>
        {/* little girl */}
        <path d="M -40 0 L -34 -130 L 34 -130 L 40 0 Z" fill="#e8607a" stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
        <rect x={-30} y={-195} width={60} height={70} rx={12} fill="#d99a73" stroke={OUT} strokeWidth={4} />
        <path d="M -34 -170 Q -34 -226 0 -226 Q 34 -226 34 -170 Q 20 -196 0 -196 Q -20 -196 -34 -170 Z" fill="#1c1620" stroke={OUT} strokeWidth={4} />
        <circle cx={-44} cy={-190} r={14} fill="#1c1620" stroke={OUT} strokeWidth={3.5} /><circle cx={44} cy={-190} r={14} fill="#1c1620" stroke={OUT} strokeWidth={3.5} />
        <circle cx={-11} cy={-160} r={4} fill={OUT} /><circle cx={11} cy={-160} r={4} fill={OUT} />
      </g>
      {Array.from({ length: 34 }).map((_, k) => {
        const px = edge + (t * 50 * (0.4 + rnd(k)) % 220) * p - 10;
        const py = -400 * rnd(k + 3) - (t * 20 * rnd(k + 5) % 80) * p;
        return <rect key={k} x={px} y={py} width={7} height={7} fill={k % 2 ? "#cfc8e6" : "#8e86b0"} opacity={p > 0.01 ? Math.max(0, 1 - ((px - edge) / 260)) : 0} />;
      })}
    </g>
  );
}

export function Prop({ def, t, u }: { def: PropDef; t: number; u: number }) {
  const s = def.s ?? 1;
  const a = def.t0 ?? 0, b = def.t1 ?? 1;
  const p = Math.max(0, Math.min(1, (t - a) / Math.max(0.001, b - a)));
  void u;
  if (def.k === "hammer") {
    return (
      <g transform={`translate(${def.x} ${def.y}) rotate(-12) scale(${s})`}>
        <rect x={-120} y={-14} width={190} height={28} rx={8} fill="#6b4a2b" stroke={OUT} strokeWidth={5} />
        <path d="M 30 -60 L 120 -52 L 126 56 L 36 62 Z" fill="#8d94a3" stroke={OUT} strokeWidth={5} strokeLinejoin="round" />
        <path d="M 84 -56 L 120 -52 L 126 56 L 90 58 Z" fill="#6a7180" />
        <path d="M 60 -40 L 76 -6 L 62 20" fill="none" stroke={OUT} strokeWidth={4} strokeLinecap="round" />
        <path d="M 40 30 Q 60 50 86 36 Q 110 56 100 20 Z" fill="#b0182e" />
      </g>
    );
  }
  if (def.k === "shield") {
    const sh = p > 0.5 ? (p - 0.5) * 2 : 0;
    const hex = (r: number) => Array.from({ length: 6 }).map((_, i) => `${Math.cos((i * Math.PI) / 3) * r},${Math.sin((i * Math.PI) / 3) * r}`).join(" ");
    return (
      <g transform={`translate(${def.x} ${def.y}) scale(${s})`}>
        {sh === 0 && (
          <g opacity={0.5 + 0.3 * Math.sin(t * 10)}>
            <polygon points={hex(260)} fill="#ff9f3a" stroke="#fff1b8" strokeWidth={8} opacity={0.45} />
            <polygon points={hex(190)} fill="none" stroke="#fff1b8" strokeWidth={6} />
            {p > 0.25 && <path d="M -20 -230 L 10 -120 L -30 -40 L 20 60 L -10 200" fill="none" stroke={OUT} strokeWidth={6} strokeLinecap="round" />}
          </g>
        )}
        {sh > 0 && Array.from({ length: 14 }).map((_, k) => {
          const a = rnd(k) * Math.PI * 2, d = sh * (200 + rnd(k + 2) * 300);
          return <polygon key={k} points="0,-26 22,12 -20,16" fill="#ffb04a" stroke="#fff1b8" strokeWidth={3} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d + sh * sh * 220}) rotate(${sh * 400 * (k % 2 ? 1 : -1)}) `} opacity={1 - sh * 0.7} />;
        })}
      </g>
    );
  }
  if (def.k === "shieldHalves") {
    return (
      <g transform={`translate(${def.x} ${def.y}) scale(${s})`}>
        <g transform="translate(-36 4) rotate(-14)">
          <path d="M 0 -150 A 150 150 0 0 0 0 150 Z" fill="#17a2a2" stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
          <path d="M 0 -100 A 100 100 0 0 0 0 100 Z" fill="#f2f0e6" />
          <path d="M 0 -60 A 60 60 0 0 0 0 60 Z" fill="#ff8a2b" />
        </g>
        <g transform="translate(36 -6) rotate(16)">
          <path d="M 0 -150 A 150 150 0 0 1 0 150 Z" fill="#17a2a2" stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
          <path d="M 0 -100 A 100 100 0 0 1 0 100 Z" fill="#f2f0e6" />
          <path d="M 0 -60 A 60 60 0 0 1 0 60 Z" fill="#ff8a2b" />
        </g>
      </g>
    );
  }
  if (def.k === "tornMask") return (
    <g transform={`translate(${def.x} ${def.y}) rotate(-12) scale(${s})`}>
      <ellipse cx={0} cy={36} rx={112} ry={20} fill="#000" opacity={.35}/>
      <path d="M -82 -18 Q -76 -86 0 -88 Q 76 -86 82 -18 L 68 48 Q 0 84 -68 48 Z" fill="#b32235" stroke={OUT} strokeWidth={7}/>
      <path d="M -82 -18 L -20 4 L -50 53 M 82 -18 L 28 -4 L 56 45 M 0 -82 L -12 -24 L 15 8 L -8 74" fill="none" stroke="#4d101c" strokeWidth={8} strokeLinecap="round"/>
      <path d="M -60 -38 L -18 -27 M 18 -27 L 60 -38" stroke="#d9e4ed" strokeWidth={11} strokeLinecap="round"/>
      <path d="M -96 -38 L -130 -64 L -116 -7 L -88 0 M 90 22 L 126 42 L 93 63" fill="#b32235" stroke={OUT} strokeWidth={6}/>
    </g>
  );
  if (def.k === "helmet") return (
    <g transform={`translate(${def.x} ${def.y}) rotate(9) scale(${s})`}>
      <path d="M -70 38 Q -82 -48 -42 -67 L 40 -67 Q 82 -40 70 38 L 42 59 L -42 59 Z" fill="#8e969f" stroke={OUT} strokeWidth={7}/>
      <path d="M -48 -32 L -13 -24 L -20 -7 L -50 -12 Z M 48 -32 L 13 -24 L 20 -7 L 50 -12 Z" fill="#11151c" stroke="#454b53" strokeWidth={4}/>
      <path d="M -12 13 L 0 32 L 12 13" fill="none" stroke="#28303a" strokeWidth={7}/>
      <path d="M 30 -58 Q 12 -22 30 13 Q 46 35 34 53" fill="none" stroke="#9d1025" strokeWidth={10} strokeLinecap="round"/>
      <path d="M -5 -60 L 8 -25 L 2 4" fill="none" stroke="#bd2236" strokeWidth={6} strokeLinecap="round"/>
    </g>
  );
  if (def.k === "dagger") return (
    <g transform={`translate(${def.x} ${def.y}) rotate(-32) scale(${s})`}>
      <circle cy={-35} r={80} fill="#8a5cff" opacity={.15}/>
      <path d="M 0 -160 L 25 -6 L 0 24 L -25 -6 Z" fill="#171322" stroke="#9c7aff" strokeWidth={7}/>
      <path d="M 0 -150 L 0 14" stroke="#d4c5ff" strokeWidth={4}/>
      <rect x={-44} y={18} width={88} height={14} rx={7} fill="#79828e" stroke={OUT} strokeWidth={4}/>
      <rect x={-12} y={31} width={24} height={60} rx={10} fill="#252b35" stroke={OUT} strokeWidth={4}/>
    </g>
  );
  if (def.k === "reactor") return (
    <g transform={`translate(${def.x} ${def.y}) scale(${s})`}>
      <circle r={118} fill="#a9e8ff" opacity={.17}/><circle r={78} fill="#202d3a" stroke="#8ba9bc" strokeWidth={8}/>
      <circle r={58} fill="#101722" stroke="#d3f4ff" strokeWidth={8}/><circle r={36} fill="#83d9ff" opacity={.85}/><circle r={19} fill="#fff"/>
      {[0,60,120,180,240,300].map(a=><path key={a} d="M 0 -70 L 0 -48" stroke="#bcefff" strokeWidth={7} transform={`rotate(${a})`}/>)}
    </g>
  );
  return <Dust t={t} p={p} x={def.x} y={def.y} />;
}
