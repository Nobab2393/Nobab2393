import React from "react";
import { Goat } from "./Goat";
import { Ifat } from "./Characters";
import { Phone, Extra, ExtraSpec, Cow, Cloud, Dust, Bunting } from "./Props";
import { OUT, SHADE, W, H, clamp, seg, rnd } from "./util";
import { Goat as G2 } from "./Goat";
import { Person } from "./Person";

export type MarketVariant = "hook" | "build" | "lonely" | "ending";

const COMMENTS = ["😍 কী দারুণ!", "কত দাম ভাই?", "🔥🔥🔥", "মাশাআল্লাহ", "১২ লাখ?! 😲", "💸💸💸", "শেয়ার করলাম", "😳 এত টাকা?"];

function Palm({ x, y, s, t, seed }: { x: number; y: number; s: number; t: number; seed: number }) {
  const sw = Math.sin(t * 1.3 + seed) * 2.5;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <g transform={`rotate(${sw} 0 0)`}>
        <path d="M-8,0 Q-14,-120 0,-250 L10,-250 Q4,-120 10,0 Z" fill="#7a5638" stroke={OUT} strokeWidth={4} />
        <g transform="translate(5,-250)">
          {[-70, -35, 0, 35, 70, 110, -110].map((a, i) => (
            <path key={i} d="M0,0 Q50,-30 110,10 Q50,-10 0,8 Z" fill={i % 2 ? "#3f8a4a" : "#2f7a42"} stroke={OUT} strokeWidth={3} transform={`rotate(${a + Math.sin(t * 2 + i) * 4})`} />
          ))}
        </g>
      </g>
    </g>
  );
}

function Tent({ x, y, w, c1, c2, t, seed }: { x: number; y: number; w: number; c1: string; c2: string; t: number; seed: number }) {
  const n = 6;
  const sw = Math.sin(t * 1.8 + seed) * 4;
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={6} y={0} width={8} height={190} fill="#8a6a46" stroke={OUT} strokeWidth={3} />
      <rect x={w - 14} y={0} width={8} height={190} fill="#8a6a46" stroke={OUT} strokeWidth={3} />
      <path d={`M0,0 L${w},0 L${w + 14},60 L-14,60 Z`} fill={c1} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      {Array.from({ length: n }).map((_, i) =>
        i % 2 === 0 ? <path key={i} d={`M${(w / n) * i},0 L${(w / n) * (i + 1)},0 L${(w / n) * (i + 1) + 2.3},60 L${(w / n) * i - 2.3},60 Z`} fill={c2} /> : null,
      )}
      {Array.from({ length: n + 1 }).map((_, i) => (
        <path key={i} d={`M${-14 + ((w + 28) / n) * i},60 q${(w + 28) / n / 2},${14 + sw} ${(w + 28) / n},0`} fill={i % 2 ? c1 : c2} stroke={OUT} strokeWidth={3} transform={`translate(0,0)`} />
      ))}
      <path d={`M0,0 L${w},0 L${w + 14},60 L${w - 30},60 Z`} fill={SHADE} />
    </g>
  );
}

function Hay({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <path d="M-60,0 Q-70,-50 -30,-60 Q0,-90 40,-60 Q76,-50 64,0 Z" fill="#e0b655" stroke={OUT} strokeWidth={4} />
      <path d="M-40,-10 L-30,-40 M0,-14 L6,-60 M30,-8 L40,-44" stroke="#b98d33" strokeWidth={3} />
    </g>
  );
}

const FAR: ExtraSpec[] = [
  { x: 40, y: 1060, s: 0.3, sp: 22, act: "walk", seed: 2, top: "#5a8fc9", outfit: "panjabi", hair: "topi" },
  { x: 380, y: 1050, s: 0.28, sp: -18, act: "walk", seed: 5, top: "#cf6a6a", outfit: "dress", hair: "scarf", hairColor: "#7c3f8a" },
  { x: 700, y: 1066, s: 0.3, sp: 26, act: "walk", seed: 7, top: "#eee", outfit: "panjabi", hair: "topi", beard: true },
  { x: 900, y: 1056, s: 0.27, sp: -24, act: "walk", seed: 9, top: "#8e6aa8", outfit: "shirt" },
  { x: 1000, y: 1064, s: 0.29, sp: 20, act: "walk", seed: 11, top: "#c9a23c", outfit: "shirt", hair: "styled" },
];

function Crowd({ t, v }: { t: number; v: MarketVariant }) {
  const hookMood = v === "hook";
  const a: ExtraSpec[] = [
    ...FAR,
    { x: 560, y: 1150, s: 0.42, act: hookMood ? "stare" : "whisper", seed: 3, top: "#d7c58b", outfit: "panjabi", hair: "topi", beard: true, flip: false },
    { x: 626, y: 1156, s: 0.4, act: hookMood ? "shock" : "whisper", seed: 4, top: "#6f9ac6", outfit: "shirt", flip: true },
    { x: 84, y: 1190, s: 0.46, act: "photo", seed: 6, top: "#d96b8a", outfit: "dress", hair: "scarf", hairColor: "#3a2a6a", skin: "#c88e68" },
    { x: 330, y: 1130, s: 0.38, act: hookMood ? "stare" : "point", seed: 8, top: "#3f9f78", outfit: "shirt", hair: "styled", hairColor: "#2a1a14" },
    { x: 680, y: 1236, s: 0.55, act: v === "build" ? "wave" : "stare", seed: 10, top: "#efe8d6", outfit: "panjabi", hair: "topi", beard: true, skin: "#bb8a62" },
    { x: 990, y: 1226, s: 0.5, act: v === "build" ? "laugh" : "shock", seed: 12, top: "#c9632d", outfit: "shirt", hair: "bald", hairColor: "#888" },
    { x: 1050, y: 1180, s: 0.42, act: "phone", seed: 13, top: "#3c3c68", outfit: "shirt" },
  ];
  return (
    <g>
      {a.map((e, i) => (
        <Extra key={i} e={e} t={t} />
      ))}
    </g>
  );
}

export function MarketScene({ t, v }: { t: number; v: MarketVariant }) {
  const dusk = v === "lonely" ? 0.55 : 0;
  const goatT = v === "ending" ? Math.min(t, 118) : t;
  // goat & Ifat animation per variant
  const patting = v === "build" && t > 4 && t < 15;
  const shake = v === "hook" ? 0.08 + 0.12 * Math.max(0, Math.sin(t * 0.9)) : v === "build" ? (patting ? 0.55 + 0.4 * Math.sin(t * 2.2) : 0.15) : v === "ending" ? 0.12 : 0.1;
  const smile = v === "ending" ? seg(t, 103, 108) : 0;
  const talk = v === "build" && t >= 15 && t < 18.2 ? 0.5 + 0.5 * Math.abs(Math.sin(t * 13)) : 0;
  const shutter = v !== "lonely" && v !== "ending" ? [1.2, 2.3, 5.6, 8.4, 12.2].some((s) => t > s && t < s + 0.18) : false;
  const proud = Math.sin(t * 2) * 0.5 + 0.5;
  const patB = 80 + Math.sin(t * 5) * 9;
  const selfieWob = Math.sin(t * 1.5) * 4;
  const tag = v === "ending" ? "cuffs" : "price";
  const ifatPresent = v === "hook" || v === "build";
  return (
    <g>
      <defs>
        <linearGradient id="mkSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5fb4ec" />
          <stop offset="0.55" stopColor="#ffd9a0" />
          <stop offset="1" stopColor="#ffbf7a" />
        </linearGradient>
        <linearGradient id="mkGround" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c8a06c" />
          <stop offset="1" stopColor="#9c7448" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#mkSky)" />
      <g transform="translate(850,250)">
        <g transform={`rotate(${t * 6})`}>
          {Array.from({ length: 12 }).map((_, i) => (
            <path key={i} d="M-14,-150 L14,-150 L0,-230 Z" fill="#fff3b0" opacity={0.45} transform={`rotate(${i * 30})`} />
          ))}
        </g>
        <circle r={96} fill="#ffe27a" stroke={OUT} strokeWidth={5} />
        <circle r={96} fill="none" />
        <path d="M30,-90 A96,96 0 0 1 60,40 A96,96 0 0 0 30,-90Z" fill="rgba(255,140,40,0.35)" />
      </g>
      <Cloud x={100} y={330} t={t} sp={9} />
      <Cloud x={600} y={180} s={0.7} t={t} sp={6} />
      <Cloud x={900} y={470} s={0.8} t={t} sp={11} />
      {/* far skyline */}
      <path d="M0,900 L0,810 L80,790 L80,740 L160,740 L160,800 L260,780 L260,720 L340,720 L340,790 L460,800 L460,760 L560,760 L560,810 L700,790 L700,730 L790,730 L790,800 L900,820 L900,770 L1010,770 L1010,810 L1080,800 L1080,900 Z" fill="#9a8fc0" stroke={OUT} strokeWidth={4} />
      <path d="M0,900 L0,850 L120,840 L120,880 L300,860 L300,900Z M600,900 L600,850 L820,840 L820,890 L1080,860 L1080,900 Z" fill="#7d73a8" />
      <Palm x={90} y={930} s={0.9} t={t} seed={1} />
      <Palm x={1000} y={920} s={1.05} t={t} seed={4} />
      <Palm x={560} y={900} s={0.6} t={t} seed={2} />
      {/* hat banner */}
      <g transform={`rotate(${Math.sin(t * 1.4) * 1.1} 540 560)`}>
        <rect x={150} y={560} width={9} height={250} fill="#8a6a46" stroke={OUT} strokeWidth={3} />
        <rect x={921} y={560} width={9} height={250} fill="#8a6a46" stroke={OUT} strokeWidth={3} />
        <path d={`M140,590 Q540,${620 + Math.sin(t * 2.2) * 10} 940,590 L940,700 Q540,${730 + Math.sin(t * 2.2 + 1) * 10} 140,700 Z`} fill="#22804e" stroke={OUT} strokeWidth={5} strokeLinejoin="round" />
        <text x={540} y={672} textAnchor="middle" fontSize={62} fontWeight={700} fill="#fff6c8" stroke={OUT} strokeWidth={1.5}>কোরবানির পশুর হাট</text>
      </g>
      <Bunting t={t} y0={470} y1={520} />
      <Tent x={20} y={790} w={260} c1="#e8423a" c2="#fff1d6" t={t} seed={1} />
      <Tent x={780} y={800} w={280} c1="#2c74c9" c2="#fff1d6" t={t} seed={3} />
      <rect y={980} width={W} height={H - 980} fill="url(#mkGround)" />
      <path d="M0,980 Q540,960 1080,980 L1080,992 Q540,972 0,992Z" fill="#ad8452" stroke={OUT} strokeWidth={3} />
      {Array.from({ length: 14 }).map((_, i) => (
        <ellipse key={i} cx={rnd(i) * 1080} cy={1060 + rnd(i + 2) * 800} rx={30 + rnd(i + 4) * 60} ry={6 + rnd(i) * 6} fill="rgba(70,40,20,0.15)" />
      ))}
      {/* back animals (alive) */}
      <Cow x={210} y={1075} s={0.34} t={t} seed={1} />
      <Cow x={870} y={1070} s={0.3} t={t} seed={3} color="#6e4a34" flip />
      <Cow x={520} y={1050} s={0.26} t={t} seed={5} color="#d9c9a8" />
      <Hay x={130} y={1230} s={0.6} />
      <Hay x={960} y={1300} s={0.5} />
      <G2 x={820} y={1120} s={0.3} t={t + 2} shake={0.2} tag="none" />
      {v !== "lonely" && <Crowd t={t} v={v} />}
      {v === "build" && t > 9.5 && t < 15 && (
        <g>
          <Person x={965} y={1262} s={0.55} t={t} seed={20} skin="#bb8a62" hair="topi" outfit="panjabi" top="#f2efe4" beard mood="smile" armL={[96, 92 + Math.sin(t * 9) * 6]} armR={[8, 6]} look={-0.5} />
          <Person x={800} y={1262} s={0.55} t={t} seed={21} hair="styled" outfit="shirt" top="#4c8f6c" mood="smile" armR={[96, 92 + Math.sin(t * 9) * 6]} armL={[8, 6]} look={0.5} />
        </g>
      )}
      {/* foreground hero goat + Ifat */}
      <Goat x={710} y={1742} s={1.75} t={goatT} shake={shake} smile={smile} tag={v === "lonely" ? "price" : tag} />
      {ifatPresent && (
        <Ifat
          x={200} y={1762} s={1.55} t={t} seed={3}
          mood="proud"
          mood2="laugh" mix={talk > 0 ? 0.15 : 0}
          talk={talk} lean={-2 + proud * 1.2} look={0}
          armL={[150 + selfieWob, 170 + selfieWob]}
          holdL={<Phone back s={1.15} />}
          armR={patting ? [95, patB] : [12, 8]}
          tilt={-3 + Math.sin(t * 1.3) * 2}
          bob={-Math.abs(Math.sin(t * 2)) * 2}
        />
      )}
      {shutter && <circle cx={58} cy={1130} r={70} fill="#fff" opacity={0.7} />}
      {/* live comments flying up from the phone */}
      {v === "build" && patting &&
        COMMENTS.map((c, i) => {
          const st = 4 + i * 1.25;
          const k = (t - st) / 3.2;
          if (k < 0 || k > 1) return null;
          return (
            <g key={i} transform={`translate(${130 + (i % 3) * 60 + Math.sin(k * 6 + i) * 14},${1080 - k * 520})`} opacity={clamp(Math.min(k * 5, (1 - k) * 3))}>
              <rect x={-4} y={-34} width={c.length * 22 + 24} height={50} rx={25} fill="#fff" stroke={OUT} strokeWidth={4} />
              <text x={14} y={0} fontSize={32} fontWeight={700} fill="#1b1230">{c}</text>
            </g>
          );
        })}
      {v === "lonely" && (
        <g>
          {Array.from({ length: 5 }).map((_, i) => {
            const x = (((rnd(i) * 1200 + t * 120) % 1300) + 1300) % 1300 - 100;
            const y = 1500 + Math.sin(t * 2 + i) * 60 + i * 60;
            return <rect key={i} x={x} y={y} width={50} height={36} fill="#f3efe0" stroke={OUT} strokeWidth={3} transform={`rotate(${t * 180 + i * 50} ${x + 25} ${y + 18})`} />;
          })}
        </g>
      )}
      <Dust t={t} />
      <rect width={W} height={H} fill="#34185e" opacity={dusk * 0.5} />
      <rect width={W} height={H} fill="#ff7a2a" opacity={dusk * 0.14} />
      {/* soft vignette */}
      <rect width={W} height={H} fill="url(#vig)" />
    </g>
  );
}
