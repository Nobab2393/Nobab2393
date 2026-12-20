"use client";

import { SceneProps } from "@/lib/studio/engine";

export const BTN = {
  red: { x: 700, y: 1212 },
  blue: { x: 780, y: 1212 },
  black: { x: 860, y: 1212 },
  white: { x: 780, y: 1062 },
};

const OUT = "#10161a";
const FONT = "'Noto Sans Bengali', sans-serif";

function Wall() {
  const seams: number[] = [];
  for (let x = -180; x <= 1260; x += 180) seams.push(x);
  const rivets: { x: number; y: number }[] = [];
  seams.forEach((x) => {
    [140, 520, 900, 1090].forEach((y) => rivets.push({ x: x + 14, y }));
  });
  return (
    <g>
      <rect x={-300} y={-300} width={1680} height={1500} fill="#33444f" />
      {/* alternating panels (flat cel tones) */}
      {seams.map((x, i) =>
        i % 2 === 0 ? <rect key={x} x={x} y={-300} width={180} height={1450} fill="#2d3c46" /> : null,
      )}
      {/* hard shadow band on the left of every panel */}
      {seams.map((x) => (
        <rect key={`s${x}`} x={x} y={-300} width={16} height={1450} fill="#24313a" />
      ))}
      {seams.map((x) => (
        <line key={`l${x}`} x1={x} y1={-300} x2={x} y2={1150} stroke={OUT} strokeWidth={5} />
      ))}
      {/* horizontal beams */}
      {[240, 700].map((y) => (
        <g key={y}>
          <rect x={-300} y={y} width={1680} height={34} fill="#3d515e" stroke={OUT} strokeWidth={5} />
          <rect x={-300} y={y + 22} width={1680} height={12} fill="#2a3841" />
        </g>
      ))}
      {rivets.map((r, i) => (
        <circle key={i} cx={r.x} cy={r.y} r={5} fill="#4d6372" stroke={OUT} strokeWidth={2.5} />
      ))}
      {/* ceiling lamp strips */}
      {[160, 540, 920].map((x) => (
        <g key={x}>
          <rect x={x} y={60} width={220} height={26} rx={8} fill="#a8f2ff" stroke={OUT} strokeWidth={5} />
          <rect x={x} y={76} width={220} height={10} rx={5} fill="#6ccbdc" />
        </g>
      ))}
      {/* hazard stripe skirting */}
      <rect x={-300} y={1112} width={1680} height={42} fill="#f2c230" stroke={OUT} strokeWidth={5} />
      {Array.from({ length: 40 }).map((_, i) => (
        <polygon key={i} points={`${-300 + i * 52},1154 ${-300 + i * 52 + 26},1154 ${-300 + i * 52 + 52},1112 ${-300 + i * 52 + 26},1112`} fill="#17120f" />
      ))}
      <line x1={-300} y1={1112} x2={1380} y2={1112} stroke={OUT} strokeWidth={5} />
    </g>
  );
}

function Floor() {
  const lines: number[] = [];
  for (let x = -1200; x <= 2300; x += 180) lines.push(x);
  return (
    <g>
      <rect x={-300} y={1154} width={1680} height={1100} fill="#1f2a31" />
      {/* hard-edged reflection shapes */}
      <polygon points="120,1154 420,1154 160,1500 -160,1500" fill="#27353d" />
      <polygon points="700,1154 960,1154 1180,1560 760,1560" fill="#24323a" />
      {[1214, 1300, 1420, 1590, 1820].map((y) => (
        <line key={y} x1={-300} y1={y} x2={1380} y2={y} stroke={OUT} strokeWidth={4} opacity={0.8} />
      ))}
      {lines.map((x) => (
        <line key={x} x1={540 + (x - 540) * 0.35} y1={1154} x2={x} y2={2200} stroke={OUT} strokeWidth={4} opacity={0.8} />
      ))}
    </g>
  );
}

function VaultDoor({ slam }: { slam: number }) {
  const dy = -(1 - slam) * 760;
  return (
    <g>
      {/* doorway with bright corridor light behind */}
      <rect x={300} y={380} width={480} height={774} fill="#e9fbff" stroke={OUT} strokeWidth={8} />
      <polygon points="300,380 780,380 700,520 380,520" fill="#bfeaf2" />
      <g transform={`translate(0 ${dy})`}>
        <rect x={304} y={384} width={472} height={770} fill="#51636f" stroke={OUT} strokeWidth={8} />
        <rect x={304} y={384} width={40} height={770} fill="#3f505b" />
        {[470, 600, 730, 860, 990].map((y) => (
          <g key={y}>
            <rect x={330} y={y} width={420} height={26} fill="#3a4a55" stroke={OUT} strokeWidth={4} />
            <rect x={330} y={y + 14} width={420} height={12} fill="#2b3943" />
          </g>
        ))}
        <circle cx={540} cy={770} r={92} fill="#6d818e" stroke={OUT} strokeWidth={8} />
        <circle cx={540} cy={770} r={64} fill="#3e4f5a" stroke={OUT} strokeWidth={6} />
        {[0, 60, 120].map((a) => (
          <rect key={a} x={527} y={690} width={26} height={160} rx={10} fill="#8aa0ae" stroke={OUT} strokeWidth={5} transform={`rotate(${a} 540 770)`} />
        ))}
        <circle cx={540} cy={770} r={18} fill="#d9e4ea" stroke={OUT} strokeWidth={5} />
        <circle cx={700} cy={440} r={12} fill="#e8262d" stroke={OUT} strokeWidth={4} />
      </g>
    </g>
  );
}

function ExitDoor({ open }: { open: number }) {
  return (
    <g>
      <rect x={60} y={560} width={200} height={594} fill="#222f37" stroke={OUT} strokeWidth={7} />
      <rect x={76} y={576} width={168} height={578} fill="#44565f" stroke={OUT} strokeWidth={5} />
      <rect x={76} y={576} width={26} height={578} fill="#344650" />
      <rect x={110} y={620} width={110} height={44} fill="#c0392b" stroke={OUT} strokeWidth={4} opacity={open ? 0.4 : 1} />
      <text x={165} y={652} textAnchor="middle" fontSize={26} fontWeight={800} fill="#fff" style={{ fontFamily: FONT }}>EXIT</text>
      <circle cx={222} cy={880} r={10} fill="#e8262d" stroke={OUT} strokeWidth={3} />
    </g>
  );
}

function Monitor({ p, t }: { p: SceneProps; t: number }) {
  const flick = p.monitor === "error" ? (Math.sin(t * 19) > 0 ? 1 : 0.55) : 1;
  return (
    <g>
      {/* stalk */}
      <rect x={768} y={1036} width={24} height={64} fill="#2a363e" stroke={OUT} strokeWidth={5} />
      {/* frame */}
      <rect x={590} y={830} width={380} height={216} rx={16} fill="#1a2329" stroke={OUT} strokeWidth={7} />
      <rect x={604} y={844} width={352} height={188} rx={8} fill="#06161b" stroke={OUT} strokeWidth={4} />
      <rect x={604} y={844} width={352} height={188} rx={8} fill={p.monitor === "error" ? "#3a0c10" : "#0b3a44"} opacity={p.monitor === "off" ? 0 : 0.85 * flick} />
      {p.monitor === "note" && (
        <g style={{ fontFamily: FONT }} textAnchor="middle" fill="#b9fbff" fontWeight={800}>
          <text x={780} y={886} fontSize={24} fill="#ffe14d">চিরকূট</text>
          <text x={780} y={934} fontSize={23}>একটি ভুল বোতাম = ছাই</text>
          <text x={780} y={974} fontSize={23}>সঠিক বোতাম = মুক্তি</text>
        </g>
      )}
      {p.monitor === "riddle" && (
        <g style={{ fontFamily: FONT }} textAnchor="middle" fill="#b9fbff" fontWeight={800}>
          <text x={780} y={880} fontSize={22}>যার কোনো মুখ নেই</text>
          <text x={780} y={914} fontSize={22}>কিন্তু সে সত্য বলে,</text>
          <text x={780} y={948} fontSize={22}>যাকে ভাঙলে সে দ্বিগুণ হয়—</text>
          <text x={780} y={992} fontSize={30} fill="#ffe14d">সে কে?</text>
        </g>
      )}
      {p.monitor === "error" && (
        <g style={{ fontFamily: FONT }} textAnchor="middle" fontWeight={900} opacity={flick}>
          <text x={780} y={920} fontSize={50} fill="#ff4b52">ERROR</text>
          <text x={780} y={972} fontSize={24} fill="#ffb3b6">উত্তর = ???</text>
        </g>
      )}
      {/* glass glare (hard shape) */}
      <polygon points="610,850 700,850 640,1026 610,1026" fill="#ffffff" opacity={0.07} />
      {/* hidden white button hatch */}
      {p.whiteBtn > 0.01 && (
        <g transform={`translate(0 ${-(1 - p.whiteBtn) * 34})`} opacity={p.whiteBtn}>
          <rect x={724} y={1040} width={112} height={44} rx={8} fill="#1a2329" stroke={OUT} strokeWidth={5} />
          <circle cx={BTN.white.x} cy={BTN.white.y} r={19 + Math.sin(t * 8) * 1.5} fill="#fff" stroke={OUT} strokeWidth={5} />
          <circle cx={BTN.white.x} cy={BTN.white.y} r={32 + Math.sin(t * 8) * 3} fill="none" stroke="#fff" strokeWidth={3} opacity={0.5} />
        </g>
      )}
    </g>
  );
}

function ButtonIcon({ kind, x, y }: { kind: "red" | "blue" | "black"; x: number; y: number }) {
  if (kind === "red")
    return <path d={`M ${x} ${y - 16} Q ${x + 14} ${y - 2} ${x + 8} ${y + 10} Q ${x} ${y + 18} ${x - 8} ${y + 10} Q ${x - 14} ${y} ${x - 4} ${y - 6} Q ${x - 2} ${y - 12} ${x} ${y - 16} Z`} fill="#ffd34d" stroke={OUT} strokeWidth={2.5} />;
  if (kind === "blue")
    return <path d={`M ${x} ${y - 16} Q ${x + 14} ${y + 2} ${x + 9} ${y + 10} Q ${x} ${y + 18} ${x - 9} ${y + 10} Q ${x - 14} ${y + 2} ${x} ${y - 16} Z`} fill="#bfefff" stroke={OUT} strokeWidth={2.5} />;
  return (
    <g stroke={OUT} strokeWidth={2.5} strokeLinejoin="round">
      <polygon points={`${x - 14},${y - 12} ${x + 2},${y - 15} ${x - 2},${y + 2} ${x - 12},${y + 8}`} fill="#d4dde2" />
      <polygon points={`${x + 4},${y - 14} ${x + 15},${y - 6} ${x + 10},${y + 12} ${x},${y + 4}`} fill="#aab6bd" />
      <polygon points={`${x - 10},${y + 10} ${x - 2},${y + 6} ${x + 6},${y + 16} ${x - 8},${y + 15}`} fill="#8e9ba3" />
    </g>
  );
}

function Podium({ p, t }: { p: SceneProps; t: number }) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  const bt: { k: "red" | "blue" | "black"; c: string; sh: string; glow: string }[] = [
    { k: "red", c: "#e5283a", sh: "#a31223", glow: "#ff6070" },
    { k: "blue", c: "#2f7cf0", sh: "#1a4fa8", glow: "#6fb0ff" },
    { k: "black", c: "#2a2a33", sh: "#121218", glow: "#8a8aa0" },
  ];
  return (
    <g>
      {/* podium body */}
      <rect x={650} y={1262} width={260} height={170} fill="#3b4b56" stroke={OUT} strokeWidth={7} />
      <rect x={650} y={1262} width={34} height={170} fill="#2c3a43" />
      <rect x={866} y={1262} width={44} height={170} fill="#2c3a43" />
      <rect x={676} y={1330} width={208} height={44} rx={6} fill="#1d282f" stroke={OUT} strokeWidth={4} />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={700 + i * 40} cy={1352} r={6} fill={i === 3 ? "#ff3b3b" : "#3fe0c5"} opacity={0.6 + 0.4 * (i === 3 ? pulse : 1)} />
      ))}
      <rect x={636} y={1250} width={288} height={20} fill="#51636f" stroke={OUT} strokeWidth={6} />
      {/* buttons */}
      {bt.map((b) => {
        const pos = BTN[b.k];
        return (
          <g key={b.k}>
            <circle cx={pos.x} cy={pos.y} r={44} fill="#1c262d" stroke={OUT} strokeWidth={5} />
            <circle cx={pos.x} cy={pos.y} r={34 + pulse * 3.5} fill="none" stroke={b.glow} strokeWidth={4} opacity={0.35 + 0.45 * pulse} />
            <circle cx={pos.x} cy={pos.y} r={32} fill={b.c} stroke={OUT} strokeWidth={5} />
            <path d={`M ${pos.x + 6} ${pos.y - 30} A 32 32 0 0 1 ${pos.x + 6} ${pos.y + 30} L ${pos.x + 32} ${pos.y} Z`} fill={b.sh} opacity={0.0} />
            <path d={`M ${pos.x - 30} ${pos.y + 10} A 32 32 0 0 0 ${pos.x + 30} ${pos.y + 10} Q ${pos.x} ${pos.y + 26} ${pos.x - 30} ${pos.y + 10} Z`} fill={b.sh} />
            <ButtonIcon kind={b.k} x={pos.x} y={pos.y - 2} />
          </g>
        );
      })}
      {/* glass box (flat cel look) */}
      <rect x={622} y={1100} width={316} height={160} rx={14} fill="#9be7f5" opacity={0.14} stroke={OUT} strokeWidth={6} />
      <rect x={622} y={1100} width={316} height={160} rx={14} fill="none" stroke="#c9f6ff" strokeWidth={2.5} opacity={0.8} />
      <polygon points="640,1106 690,1106 650,1254 640,1254" fill="#fff" opacity={0.22} />
      <polygon points="705,1106 722,1106 682,1254 665,1254" fill="#fff" opacity={0.14} />
      <rect x={616} y={1094} width={328} height={14} rx={6} fill="#51636f" stroke={OUT} strokeWidth={5} />
    </g>
  );
}

export function FloorScratch({ k }: { k: number }) {
  if (k <= 0.01) return null;
  return (
    <g opacity={k} transform="rotate(-4 540 1580)" style={{ fontFamily: FONT }} textAnchor="middle" fontWeight={900}>
      {[0, 1].map((i) => (
        <g key={i}>
          <text x={540 + 3} y={1546 + i * 92 + 3} fontSize={82} fill="#12060a" opacity={0.7}>{i === 0 ? "ধাঁধার উত্তরটা" : "একটা মিথ্যা!"}</text>
          <text x={540} y={1546 + i * 92} fontSize={82} fill="#b3131c" stroke="#3c0509" strokeWidth={2.5} paintOrder="stroke">{i === 0 ? "ধাঁধার উত্তরটা" : "একটা মিথ্যা!"}</text>
        </g>
      ))}
      {/* scratch marks + blood drips */}
      {[300, 380, 470, 560, 640, 720, 790].map((x, i) => (
        <rect key={x} x={x} y={1640} width={7} height={(20 + ((i * 37) % 50)) * k} rx={3.5} fill="#b3131c" />
      ))}
      <path d="M 250 1500 L 300 1600 M 262 1500 L 310 1592 M 800 1500 L 770 1590" stroke="#6a0b11" strokeWidth={4} fill="none" strokeLinecap="round" />
    </g>
  );
}

export function Backdrop({ p, t }: { p: SceneProps; t: number }) {
  return (
    <g>
      <Wall />
      <Floor />
      {p.scene === "door" ? <VaultDoor slam={p.doorSlam} /> : <ExitDoor open={0} />}
      {p.scene === "room" && (
        <>
          <Podium p={p} t={t} />
          <Monitor p={p} t={t} />
        </>
      )}
    </g>
  );
}

/** poison gas – drawn in front of the character */
export function GasFront({ p, t }: { p: SceneProps; t: number }) {
  if (p.gas <= 0.01) return null;
  const clouds = Array.from({ length: 12 }).map((_, i) => {
    const bx = -120 + i * 130;
    const rise = p.gas * (260 + (i % 3) * 90);
    const drift = Math.sin(t * 0.6 + i * 1.7) * 26;
    const y = 1930 - rise + Math.cos(t * 0.5 + i) * 14;
    return { x: bx + drift, y, r: 120 + (i % 4) * 26 };
  });
  return (
    <g>
      <rect x={-300} y={-300} width={1680} height={2500} fill="#5fe07a" opacity={0.05 + p.gas * 0.11} />
      {clouds.map((c, i) => (
        <g key={i} opacity={0.16 + p.gas * 0.18}>
          <circle cx={c.x} cy={c.y} r={c.r} fill="#7bf08a" />
          <circle cx={c.x + c.r * 0.7} cy={c.y + 30} r={c.r * 0.75} fill="#6ae37b" />
          <circle cx={c.x - c.r * 0.6} cy={c.y + 40} r={c.r * 0.65} fill="#58cf6d" />
        </g>
      ))}
    </g>
  );
}
