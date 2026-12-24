import React from "react";
import { Person, PersonProps, Mood } from "./Person";
import { OUT, SHADE, rnd } from "./util";

export function Phone({ back = false, glow = "#7be0ff", s = 1, lit = true, children }: { back?: boolean; glow?: string; s?: number; lit?: boolean; children?: React.ReactNode }) {
  return (
    <g transform={`translate(0,-26) scale(${s})`}>
      <rect x={-17} y={-34} width={34} height={64} rx={7} fill="#15131f" stroke={OUT} strokeWidth={3.5} />
      {back ? (
        <g>
          <rect x={-17} y={-34} width={34} height={64} rx={7} fill="#cfd3e6" stroke={OUT} strokeWidth={3.5} />
          <circle cx={-8} cy={-23} r={6} fill="#222" stroke={OUT} strokeWidth={2} />
          <circle cx={-8} cy={-23} r={2.4} fill="#6fd0ff" />
          <path d="M6,-34 L12,-28" stroke="#fff" strokeWidth={2} />
        </g>
      ) : (
        <g>
          <rect x={-14} y={-30} width={28} height={56} rx={4} fill={lit ? glow : "#222"} />
          {lit && <rect x={-14} y={-30} width={28} height={20} rx={4} fill="rgba(255,255,255,0.28)" />}
          {children}
        </g>
      )}
    </g>
  );
}

export type Act = "walk" | "phone" | "point" | "whisper" | "clap" | "laugh" | "shake" | "stand" | "photo" | "shock" | "stare" | "sip" | "wave" | "frozen";
export interface ExtraSpec {
  x: number; y: number; s: number; sp?: number; act?: Act; seed?: number;
  top?: string; hair?: PersonProps["hair"]; hairColor?: string; outfit?: PersonProps["outfit"]; skin?: string; pants?: string;
  mood?: Mood; beard?: boolean; stache?: boolean; specs?: PersonProps["specs"]; flip?: boolean; upper?: boolean; accent?: string;
}

export function Extra({ e, t }: { e: ExtraSpec; t: number }) {
  const seed = e.seed ?? 1;
  const act = e.act ?? "stand";
  const ts = act === "frozen" ? 0 : t;
  let armL: [number, number] = [6, 4];
  let armR: [number, number] = [6, 4];
  let holdR: React.ReactNode;
  let holdL: React.ReactNode;
  let mood: Mood = e.mood ?? "neutral";
  let walk: number | undefined;
  let look = Math.sin(ts * 0.7 + seed) * 0.6;
  let x = e.x;
  let tilt = 0;
  let bob = 0;
  const w = ts * 6 + seed;
  switch (act) {
    case "walk":
      walk = ts * 7 + seed;
      armL = [10 + Math.sin(walk) * 8, 8];
      armR = [10 - Math.sin(walk) * 8, 8];
      x = (((e.x + (e.sp ?? 40) * t) % (1080 + 300)) + (1080 + 300)) % (1080 + 300) - 150;
      look = 0;
      break;
    case "phone":
      armR = [38, -140 + Math.sin(w * 0.3) * 4];
      holdR = <Phone back={false} glow="#8fe6ff" />;
      mood = e.mood ?? "suspicious";
      tilt = Math.sin(ts * 1.4 + seed) * 4;
      look = 0;
      break;
    case "photo":
      armR = [70, -170];
      armL = [70, 170];
      holdR = <Phone back s={1.1} />;
      mood = e.mood ?? "smile";
      look = 0;
      break;
    case "point":
      armR = [95 + Math.sin(w) * 5, 92];
      mood = e.mood ?? "suspicious";
      look = 0.6;
      break;
    case "whisper":
      armR = [30, -150];
      tilt = Math.sin(w * 0.5) * 5;
      mood = e.mood ?? "suspicious";
      look = -0.8;
      break;
    case "clap":
      armL = [35, -110 + Math.sin(w * 2) * 14];
      armR = [35, -110 + Math.sin(w * 2) * 14];
      mood = e.mood ?? "smile";
      break;
    case "laugh":
      mood = "laugh";
      bob = -Math.abs(Math.sin(w * 1.3)) * 6;
      armL = [20, -60];
      armR = [20, -60];
      break;
    case "shake":
      tilt = Math.sin(w * 0.8) * 8;
      armL = [20, -90];
      armR = [14, 8];
      mood = e.mood ?? "worried";
      break;
    case "wave":
      armR = [140, 150 + Math.sin(w * 2) * 22];
      mood = e.mood ?? "smile";
      break;
    case "shock":
      armL = [40, -70];
      armR = [40, -70];
      mood = "shock";
      look = 0;
      break;
    case "stare":
      mood = e.mood ?? "shock";
      look = 0;
      break;
    case "sip":
      armR = [28, -150];
      holdR = <Cup t={ts} />;
      mood = e.mood ?? "neutral";
      break;
    default:
      break;
  }
  return (
    <Person
      x={x} y={e.y} s={e.s} flip={e.flip} t={ts} seed={seed}
      skin={e.skin ?? "#d9a077"} hair={e.hair ?? "short"} hairColor={e.hairColor ?? "#1d1620"}
      outfit={e.outfit ?? "shirt"} top={e.top ?? "#7d9e52"} accent={e.accent ?? "#c9503c"} pants={e.pants ?? "#3d3a55"}
      beard={e.beard} stache={e.stache} specs={e.specs ?? null} upper={e.upper}
      mood={mood} armL={armL} armR={armR} holdL={holdL} holdR={holdR}
      walk={walk} look={look} tilt={tilt} bob={bob}
    />
  );
}

export function Cup({ t, frozen = false }: { t: number; frozen?: boolean }) {
  return (
    <g transform="translate(0,-14)">
      <path d="M-11,-12 L11,-12 L8,12 L-8,12 Z" fill="#f4f1ea" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      <path d="M11,-6 Q20,-4 11,6" stroke={OUT} strokeWidth={3} fill="none" />
      <rect x={-9} y={-10} width={18} height={4} fill="#a5622e" />
      {[0, 1, 2].map((i) => {
        const k = frozen ? 0.4 : (t * 0.8 + i * 0.33) % 1;
        return <path key={i} d={`M${-5 + i * 5},${-14 - k * 26} q4,-6 0,-12`} stroke="rgba(255,255,255,0.8)" strokeWidth={3} fill="none" strokeLinecap="round" opacity={1 - k} />;
      })}
    </g>
  );
}

export function Cloud({ x, y, s = 1, t, sp = 8 }: { x: number; y: number; s?: number; t: number; sp?: number }) {
  const cx = ((x + t * sp) % 1500) - 200;
  return (
    <g transform={`translate(${cx},${y}) scale(${s})`}>
      <g fill="#fff" opacity={0.92}>
        <ellipse cx={0} cy={0} rx={90} ry={34} />
        <ellipse cx={-40} cy={-20} rx={50} ry={34} />
        <ellipse cx={30} cy={-30} rx={56} ry={40} />
      </g>
      <ellipse cx={20} cy={14} rx={80} ry={14} fill="rgba(120,140,210,0.3)" />
    </g>
  );
}

export function Dust({ t, n = 26, color = "#f3d9a4", y0 = 900, y1 = 1900, wind = 90 }: { t: number; n?: number; color?: string; y0?: number; y1?: number; wind?: number }) {
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const sp = wind * (0.5 + rnd(i) * 1.2);
        const x = (((rnd(i + 9) * 1300 + t * sp) % 1300) + 1300) % 1300 - 110;
        const y = y0 + rnd(i + 3) * (y1 - y0) + Math.sin(t * (0.6 + rnd(i)) + i) * 26;
        const r = 3 + rnd(i + 5) * 9;
        return <circle key={i} cx={x} cy={y} r={r} fill={color} opacity={0.18 + rnd(i + 7) * 0.3} />;
      })}
    </g>
  );
}

export function Cow({ x, y, s = 1, t, seed = 1, color = "#b9835a", flip = false }: { x: number; y: number; s?: number; t: number; seed?: number; color?: string; flip?: boolean }) {
  const nod = Math.sin(t * 1.6 + seed) * 5;
  const tail = Math.sin(t * 3 + seed) * 16;
  const ear = Math.sin(t * 7 + seed * 3) * (Math.sin(t * 0.7 + seed) > 0.85 ? 14 : 2);
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`}>
      <ellipse cx={20} cy={4} rx={130} ry={12} fill="rgba(30,15,60,0.25)" />
      {[-70, -40, 60, 88].map((lx, i) => (
        <rect key={i} x={lx - 9} y={-92} width={18} height={90} rx={7} fill={i % 2 ? "#9b6a45" : color} stroke={OUT} strokeWidth={4} />
      ))}
      <g transform={`translate(112,-108) rotate(${tail})`}>
        <path d="M0,0 Q20,30 10,64" stroke={OUT} strokeWidth={5} fill="none" />
        <ellipse cx={10} cy={68} rx={8} ry={14} fill="#3b2a26" stroke={OUT} strokeWidth={3} />
      </g>
      <ellipse cx={20} cy={-120} rx={118} ry={58} fill={color} stroke={OUT} strokeWidth={5} />
      <ellipse cx={60} cy={-130} rx={34} ry={24} fill="#f1e5d0" />
      <path d="M-90,-100 Q20,-62 130,-100 Q60,-76 -20,-74 Z" fill={SHADE} />
      <g transform={`translate(-104,-140) rotate(${nod})`}>
        <path d="M-6,-26 L40,-20 L40,34 L-8,34 Z" fill={color} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
        <ellipse cx={-32} cy={4} rx={36} ry={30} fill={color} stroke={OUT} strokeWidth={4.5} />
        <ellipse cx={-52} cy={14} rx={18} ry={16} fill="#e8b9a4" stroke={OUT} strokeWidth={3.5} />
        <circle cx={-34} cy={-6} r={5} fill="#20120e" />
        <g transform={`rotate(${ear} -8 -12)`}>
          <ellipse cx={-6} cy={-12} rx={20} ry={9} fill={color} stroke={OUT} strokeWidth={3.5} transform="rotate(-24 -6 -12)" />
        </g>
        <path d="M-22,-26 Q-26,-46 -14,-50 M-4,-28 Q-2,-48 10,-50" stroke="#e9d6a8" strokeWidth={7} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** wind-swung bunting along a sagging line */
export function Bunting({ t, y0, y1, n = 16 }: { t: number; y0: number; y1: number; n?: number }) {
  const cols = ["#e8423a", "#f2c230", "#2f9e6a", "#3d7fe0", "#e86fa8"];
  const pts = Array.from({ length: n + 1 }).map((_, i) => {
    const k = i / n;
    return { x: k * 1100 - 10, y: y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 60 };
  });
  return (
    <g>
      <path d={`M${pts.map((p) => `${p.x},${p.y}`).join(" L")}`} stroke={OUT} strokeWidth={3} fill="none" />
      {pts.slice(0, n).map((p, i) => (
        <g key={i} transform={`translate(${p.x + 30},${p.y}) rotate(${Math.sin(t * 3 + i * 0.7) * 9})`}>
          <path d="M-22,0 L22,0 L0,52 Z" fill={cols[i % 5]} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
          <path d="M6,0 L22,0 L0,52 Z" fill={SHADE} />
        </g>
      ))}
    </g>
  );
}
