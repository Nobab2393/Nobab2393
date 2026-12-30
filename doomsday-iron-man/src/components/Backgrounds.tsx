import type { BgId, PropKind } from "@/lib/anim";
import { clamp } from "@/lib/anim";

// ─────────── ব্যাকগ্রাউন্ড ───────────
export function Bg({ kind, t }: { kind: BgId; t: number }) {
  const flick = 0.86 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
  switch (kind) {
    case "ruins":
      return (
        <g>
          <rect width={1080} height={1920} fill="#0b0d13" />
          <Bricks t={t} />
          <path d="M 0 1480 Q 180 1420 360 1470 T 720 1450 T 1080 1490 L 1080 1920 L 0 1920 Z" fill="#12151d" />
          <Rubble t={t} />
          <ellipse cx={540} cy={1560} rx={640} ry={300} fill="#a1121f" opacity={0.10} />
          <Fog t={t} y={1400} o={0.18} />
        </g>
      );
    case "compound":
      return (
        <g>
          <rect width={1080} height={1920} fill="#0a1016" />
          <rect x={0} y={0} width={1080} height={980} fill="#0d1620" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={60 + i * 250} y={70} width={190} height={300} rx={8} fill="#10202c" stroke="#1b3142" strokeWidth={4} />
          ))}
          <rect x={0} y={980} width={1080} height={940} fill="#111820" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={i} x1={i * 200} y1={980} x2={i * 200} y2={1920} stroke="#182230" strokeWidth={5} />
          ))}
          <ellipse cx={540} cy={980} rx={520} ry={180} fill="#7fc4e8" opacity={0.05} />
          <Fog t={t} y={1500} o={0.1} />
        </g>
      );
    case "city":
      return (
        <g>
          <rect width={1080} height={1920} fill="#160a0c" />
          <rect width={1080} height={980} fill="#2a0d12" />
          <ellipse cx={540} cy={240} rx={620} ry={200} fill="#a1121f" opacity={0.2} />
          <ellipse cx={300} cy={520} rx={420} ry={130} fill="#c2452a" opacity={0.14} />
          <Skyline />
          <rect x={0} y={1380} width={1080} height={540} fill="#0d0809" />
          <Embers t={t} n={26} />
          <Fog t={t} y={1300} o={0.16} />
        </g>
      );
    case "timeline":
      return (
        <g>
          <rect width={1080} height={1920} fill="#04070f" />
          <ellipse cx={540} cy={900} rx={780} ry={700} fill="#102a4a" opacity={0.55} />
          <Stars t={t} />
          <ellipse cx={540} cy={900} rx={520} ry={420} fill="#7fe8ff" opacity={0.06} />
          <Fog t={t} y={1500} o={0.1} />
        </g>
      );
    case "incursion":
      return (
        <g>
          <rect width={1080} height={1920} fill="#1a0709" />
          {/* গ্রহ ১ — রক্তমাখা পৃথিবী */}
          <circle cx={250} cy={620} r={330} fill="#8c3a3a" />
          <path d="M -80 620 A 330 330 0 0 1 580 620 A 330 330 0 0 0 -80 620" fill="#6b2424" opacity={0.55} />
          <ellipse cx={180} cy={540} rx={210} ry={130} fill="#c98a6a" opacity={0.13} />
          <ellipse cx={330} cy={760} rx={140} ry={80} fill="#4a1414" opacity={0.35} />
          <path d="M 60 420 Q 200 500 150 700 Q 120 800 250 880" fill="none" stroke="#5a1a1a" strokeWidth={16} opacity={0.5} />
          <circle cx={250} cy={620} r={330} fill="none" stroke="#ff7a4a" strokeWidth={10} opacity={0.35 + 0.15 * Math.sin(t * 2)} />
          <circle cx={250} cy={620} r={382} fill="none" stroke="#ff7a4a" strokeWidth={3} opacity={0.22} />
          {/* গ্রহ ২ — নীল পৃথিবী */}
          <circle cx={880} cy={980} r={300} fill="#2b3f6b" />
          <path d="M 580 980 A 300 300 0 0 1 1180 980 A 300 300 0 0 0 580 980" fill="#1b2b4a" opacity={0.6} />
          <ellipse cx={800} cy={900} rx={180} ry={110} fill="#5f8fc9" opacity={0.16} />
          <path d="M 760 780 Q 860 900 820 1080" fill="none" stroke="#16233c" strokeWidth={14} opacity={0.5} />
          <circle cx={880} cy={980} r={300} fill="none" stroke="#7fb6ff" strokeWidth={8} opacity={0.28} />
          <circle cx={880} cy={980} r={350} fill="none" stroke="#7fb6ff" strokeWidth={3} opacity={0.18} />
          <ellipse cx={540} cy={760} rx={300} ry={150} fill="#ff7a4a" opacity={0.12 * (0.6 + 0.4 * Math.sin(t))} />
          <path d="M 0 1400 L 1080 1330 L 1080 1920 L 0 1920 Z" fill="#0e0709" />
          <Embers t={t} n={20} />
        </g>
      );
    case "battle":
      return (
        <g>
          <rect width={1080} height={1920} fill="#0b0a10" />
          <rect width={1080} height={900} fill="#1b1016" />
          <ellipse cx={200} cy={300} rx={420} ry={200} fill="#a1121f" opacity={0.18} />
          <ellipse cx={900} cy={420} rx={360} ry={170} fill="#c2601f" opacity={0.14} />
          <path d="M 0 1200 L 140 1080 L 220 1200 L 380 1010 L 520 1200 L 700 1060 L 860 1200 L 1000 1100 L 1080 1200 L 1080 1920 L 0 1920 Z" fill="#0d0c12" opacity={0.9} />
          <path d="M 0 1500 Q 260 1460 540 1500 T 1080 1470 L 1080 1920 L 0 1920 Z" fill="#141019" />
          <path d="M 120 1500 L 300 1600 M 780 1480 L 940 1620 M 500 1520 L 560 1680" stroke="#241a22" strokeWidth={10} strokeLinecap="round" />
          <Embers t={t} n={18} />
          <Fog t={t} y={1450} o={0.2} />
        </g>
      );
    case "flash":
      return (
        <g>
          <rect width={1080} height={1920} fill="#0a1420" />
          <ellipse cx={420} cy={760} rx={620} ry={760} fill="#2f6f9e" opacity={0.5} />
          <ellipse cx={540} cy={960} rx={340} ry={520} fill="#eafcff" opacity={0.16} />
          {Array.from({ length: 16 }).map((_, i) => {
            const a = (i / 16) * Math.PI * 2 + t * 0.16;
            return (
              <line key={i} x1={540 + Math.cos(a) * 120} y1={940 + Math.sin(a) * 120} x2={540 + Math.cos(a) * 760} y2={940 + Math.sin(a) * 760} stroke="#7fe8ff" strokeWidth={2 + (i % 3)} opacity={0.12} />
            );
          })}
          <Stars t={t} n={40} />
          <Fog t={t} y={1600} o={0.08} />
        </g>
      );
    case "rip":
      return (
        <g>
          <rect width={1080} height={1920} fill="#0a0507" />
          <rect width={1080} height={1100} fill="#1d0a0d" />
          <path d="M 0 0 L 1080 0 L 1080 900 Q 760 860 640 700 Q 520 520 300 560 Q 120 600 0 760 Z" fill="#a1121f" opacity={0.16} />
          <path d="M 0 1420 L 1080 1360 L 1080 1920 L 0 1920 Z" fill="#0e0709" />
          <path d="M 60 1410 L 240 1300 M 900 1400 L 760 1290" stroke="#2a1016" strokeWidth={14} strokeLinecap="round" />
          <Embers t={t} n={22} />
          <Fog t={t} y={1500} o={0.14} />
        </g>
      );
    case "warm":
      return (
        <g>
          <rect width={1080} height={1920} fill="#2a1a08" />
          <circle cx={540} cy={430} r={420} fill="#ffca6b" opacity={0.16} />
          <circle cx={540} cy={430} r={240} fill="#ffe6ad" opacity={0.14} />
          {Array.from({ length: 22 }).map((_, i) => {
            const x = (i * 173) % 1080;
            const y = 160 + ((i * 291) % 800);
            const r = 12 + ((i * 37) % 34);
            return <circle key={i} cx={x} cy={y + Math.sin(t * 0.8 + i) * 8} r={r} fill="#ffdca0" opacity={0.1 + (i % 4) * 0.03} />;
          })}
          <path d="M 0 1500 Q 540 1420 1080 1520 L 1080 1920 L 0 1920 Z" fill="#160e05" />
        </g>
      );
    case "crimson":
      return (
        <g>
          <rect width={1080} height={1920} fill="#120406" />
          <ellipse cx={540} cy={560} rx={760} ry={520} fill="#7a0f18" opacity={0.55} />
          <ellipse cx={540} cy={560} rx={420} ry={300} fill="#c22a1f" opacity={0.18} />
          <Skyline fill="#1a0407" />
          <path d="M 0 1460 Q 300 1400 620 1470 T 1080 1440 L 1080 1920 L 0 1920 Z" fill="#0a0304" />
          <Embers t={t} n={28} />
          <Fog t={t} y={1400} o={0.22} />
        </g>
      );
    case "darkhold":
      return (
        <g>
          <rect width={1080} height={1920} fill="#0a0610" />
          <ellipse cx={540} cy={800} rx={520} ry={520} fill="#2c1a4a" opacity={0.6} />
          <Stars t={t} n={30} />
        </g>
      );
    case "throne":
      return (
        <g>
          <rect width={1080} height={1920} fill="#0a0c10" />
          <rect x={280} y={560} width={520} height={900} rx={30} fill="#141a22" stroke="#26313d" strokeWidth={8} />
          <Fog t={t} y={1500} o={0.1} />
        </g>
      );
  }
}

function Bricks({ t }: { t: number }) {
  const rows = [];
  for (let r = 0; r < 14; r++) {
    for (let c = -1; c < 7; c++) {
      const w = 170, h = 96;
      const x = c * w + (r % 2 ? 85 : 0);
      const y = r * h;
      const shade = 16 + ((r * 7 + c * 13) % 5) * 3;
      rows.push(<rect key={`${r}-${c}`} x={x} y={y} width={w - 6} height={h - 6} rx={3} fill={`rgb(${shade + 4},${shade + 6},${shade + 12})`} />);
    }
  }
  return <g opacity={0.95}>{rows}</g>;
}

function Rubble({ t }: { t: number }) {
  return (
    <g>
      {Array.from({ length: 14 }).map((_, i) => {
        const x = 40 + ((i * 137) % 1000);
        const y = 1520 + ((i * 53) % 320);
        const r = 20 + ((i * 31) % 46);
        return <path key={i} d={`M ${x} ${y} l ${r} -${r * 0.5} l ${r * 0.8} ${r * 0.7} l -${r * 1.4} ${r * 0.3} Z`} fill="#191d27" stroke="#232a36" strokeWidth={3} opacity={0.9} />;
      })}
    </g>
  );
}

function Skyline({ fill = "#1a0a0d" }: { fill?: string }) {
  return (
    <g fill={fill}>
      {Array.from({ length: 9 }).map((_, i) => {
        const x = i * 128 - 20;
        const h = 260 + ((i * 97) % 380);
        return (
          <g key={i}>
            <rect x={x} y={1240 - h} width={104} height={h} />
            <rect x={x + 14} y={1224 - h} width={16} height={20} opacity={0.8} />
          </g>
        );
      })}
    </g>
  );
}

function Embers({ t, n = 20 }: { t: number; n?: number }) {
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const sp = 12 + ((i * 7) % 22);
        const y = 1900 - (((t * sp + i * 137) % 1700));
        const x = ((i * 211) % 1080) + Math.sin(t * 0.9 + i) * 22;
        const r = 2 + ((i * 3) % 4);
        return <circle key={i} cx={x} cy={y} r={r} fill={i % 3 ? "#ff9a3c" : "#ff5a3c"} opacity={clamp(y / 1400) * 0.75} />;
      })}
    </g>
  );
}

function Fog({ t, y, o = 0.15 }: { t: number; y: number; o?: number }) {
  return (
    <g opacity={o}>
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={540 + Math.sin(t * 0.3 + i) * 120} cy={y + i * 90} rx={700 - i * 120} ry={110} fill="#3a4152" />
      ))}
    </g>
  );
}

function Stars({ t, n = 70 }: { t: number; n?: number }) {
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const x = (i * 263) % 1080;
        const y = (i * 419) % 1920;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i));
        return <circle key={i} cx={x} cy={y} r={1 + (i % 3)} fill="#cfe8ff" opacity={tw * 0.7} />;
      })}
    </g>
  );
}

// ─────────── প্রপ ───────────
export function Prop({ k, t, rot = 0 }: { k: PropKind; t: number; rot?: number }) {
  switch (k) {
    case "brokenShield":
      return (
        <g transform={`rotate(${rot})`}>
          <ellipse cx={0} cy={118} rx={150} ry={24} fill="#1a1d26" opacity={0.8} />
          <circle r={110} fill="#8c1f2e" stroke="#4a0f18" strokeWidth={6} />
          <circle r={82} fill="#c8ccd2" />
          <circle r={54} fill="#8c1f2e" />
          <circle r={30} fill="#1e3a8c" />
          <path d="M -14 -110 L 10 -40 L -22 10 L 16 60 L -6 110" stroke="#14161c" strokeWidth={9} fill="none" strokeLinejoin="round" />
          <path d="M -70 -60 Q -40 -20 -58 40" stroke="#a1121f" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.85} />
        </g>
      );
    case "arcReactorProp":
      return (
        <g transform={`rotate(${rot})`}>
          <circle r={86} fill="#bfe9ff" opacity={0.22 + 0.06 * Math.sin(t * 3)} />
          <circle r={62} fill="#2a2f38" stroke="#7d868f" strokeWidth={6} />
          <circle r={38} fill="#eaf7ff" stroke="#7fc4e8" strokeWidth={5} />
          <circle r={16} fill="#ffffff" />
          <defs>
            <path id="reactorArc" d="M -52 0 A 52 52 0 0 1 52 0" fill="none" />
          </defs>
          <text fontSize={13} fill="#cfe8ff" letterSpacing={1.4} textAnchor="middle">
            <textPath href="#reactorArc" startOffset="50%">PROOF THAT TONY STARK HAS A HEART</textPath>
          </text>
        </g>
      );
    case "shield":
      return (
        <g opacity={0.9}>
          <circle r={120} fill="#7fe8ff" opacity={0.1} />
          <circle r={88} fill="none" stroke="#9ad8ff" strokeWidth={7} opacity={0.7} />
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i / 6) * Math.PI * 2 + t;
            return <line key={i} x1={0} y1={0} x2={Math.cos(a) * 88} y2={Math.sin(a) * 88} stroke="#9ad8ff" strokeWidth={4} opacity={0.5} />;
          })}
        </g>
      );
    case "shieldHalves":
      return (
        <g>
          <path d="M -110 0 A 110 110 0 0 1 110 0 L 0 40 Z" fill="#8c1f2e" opacity={0.75} />
          <path d="M -110 30 A 110 110 0 0 0 110 30 L 0 70 Z" fill="#c8ccd2" opacity={0.5} />
        </g>
      );
    case "dust":
      return (
        <g>
          {Array.from({ length: 26 }).map((_, i) => {
            const y = 140 - ((t * 30 + i * 17) % 220);
            const x = Math.sin(i * 2.3 + t) * 120;
            return <circle key={i} cx={x} cy={y} r={2 + (i % 4)} fill="#d8d2c4" opacity={0.5} />;
          })}
        </g>
      );
    case "hammer":
      return (
        <g transform={`rotate(${-18 + rot})`}>
          <rect x={-22} y={-10} width={44} height={260} rx={12} fill="#5b4130" stroke="#2a1d14" strokeWidth={6} />
          <rect x={-90} y={-96} width={180} height={104} rx={14} fill="#7d868f" stroke="#2a2f38" strokeWidth={8} />
          <rect x={-90} y={-96} width={180} height={26} rx={12} fill="#9aa3ad" />
        </g>
      );
    case "endOfTime":
      return (
        <g>
          <circle r={210} fill="#7fe8ff" opacity={0.1 + 0.04 * Math.sin(t * 2)} />
          <path
            d="M 0 -240 L 46 -90 L 150 -120 L 70 0 L 160 90 L 40 110 L 0 250 L -44 100 L -155 120 L -70 0 L -150 -95 L -40 -105 Z"
            fill="#0d2b3a" stroke="#7fe8ff" strokeWidth={6} strokeLinejoin="round"
          />
          <path
            d="M 0 -170 L 30 -60 L 95 -80 L 44 0 L 100 62 L 26 78 L 0 175 L -28 70 L -98 82 L -44 0 L -96 -66 L -26 -74 Z"
            fill="#eafcff" opacity={0.85}
          />
        </g>
      );
    case "timelineWeb":
      return (
        <g>
          <circle r={330} fill="#7fe8ff" opacity={0.06} />
          <g stroke="#8ad8ff" strokeWidth={3} opacity={0.75} fill="none">
            <path d="M -420 160 L -180 -40 L 40 60 L 300 -140 L 440 40" />
            <path d="M -440 -80 L -120 90 L 160 -60 L 430 150" />
            <path d="M -300 220 L -60 -160 L 220 140 L 420 -190" />
            <path d="M -180 -40 L -60 -160 M 40 60 L 160 -60 M 300 -140 L 220 140" />
            <path d="M -420 160 L -120 90 M -440 -80 L -300 220 M 40 60 L 220 140 M 160 -60 L 420 -190" />
            <path d="M 300 -140 L 430 150 M -180 -40 L 40 60" />
          </g>
          <g stroke="#8ad8ff" strokeWidth={1.5} opacity={0.35} fill="none">
            <circle r={300} strokeDasharray="4 10" />
            <circle r={210} strokeDasharray="4 12" />
          </g>
          <g fill="#eaf7ff">
            {[[-180, -40, 10], [40, 60, 12], [300, -140, 10], [-60, -160, 9], [220, 140, 10], [160, -60, 8]].map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} opacity={0.7 + 0.3 * Math.sin(t * 2 + i)} />
            ))}
          </g>
        </g>
      );
    case "powerEngine":
      return (
        <g>
          <circle r={96} fill="#bfe9ff" opacity={0.18 + 0.05 * Math.sin(t * 4)} />
          <circle r={66} fill="none" stroke="#7fc4e8" strokeWidth={6} strokeDasharray="26 14" transform={`rotate(${t * 22})`} />
          <circle r={44} fill="none" stroke="#c9b3ff" strokeWidth={5} strokeDasharray="16 12" transform={`rotate(${-t * 30})`} />
          <circle r={24} fill="#eaf7ff" />
          <path d="M -90 -30 L -60 -8 M 88 -44 L 62 -16 M 70 74 L 48 44" stroke="#bfe9ff" strokeWidth={5} strokeLinecap="round" opacity={0.5 + 0.5 * Math.abs(Math.sin(t * 5))} />
        </g>
      );
    case "detonator":
      return (
        <g transform={`rotate(${-14 + rot})`}>
          <rect x={-42} y={-70} width={84} height={150} rx={18} fill="#23262e" stroke="#7d868f" strokeWidth={5} />
          <circle cx={0} cy={-34} r={24} fill="#a1121f" stroke="#ff5a6e" strokeWidth={5} />
          <circle cx={0} cy={-34} r={10} fill="#ff8a96" />
          <rect x={-26} y={8} width={52} height={34} rx={6} fill="#0d2b3a" />
          <text x={0} y={32} fontSize={22} fill="#7fe8ff" textAnchor="middle" fontFamily="monospace">60</text>
          <path d="M -26 62 L 26 62" stroke="#3a3f4a" strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    case "reactor":
    default:
      return (
        <g>
          <circle r={90} fill="#bfe9ff" opacity={0.25 + 0.1 * Math.sin(t * 5)} />
          <circle r={52} fill="#eaf7ff" stroke="#7fc4e8" strokeWidth={7} />
          <circle r={22} fill="#ffffff" />
        </g>
      );
  }
}
