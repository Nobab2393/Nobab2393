import React from "react";
import { OUT, SHADE, clamp } from "./util";

export interface GoatProps {
  x?: number; y?: number; s?: number;
  t: number;
  /** 0..1 head-shake energy (drives bell + ear physics) */
  shake?: number;
  /** 0 = regal blank, 1 = smug smile */
  smile?: number;
  tag?: "price" | "cuffs" | "none";
  chew?: boolean;
  opacity?: number;
}

const CREAM = "#f4e8d0";
const BROWN = "#a8663a";
const GOLD = "#e8b32a";

export function Goat({ x = 0, y = 0, s = 1, t, shake = 0, smile = 0, tag = "price", chew = true, opacity = 1 }: GoatProps) {
  const hx = -130;
  const hy = -345;
  const w = t * 9;
  const head = shake * 9 * Math.sin(w) + Math.sin(t * 1.3) * 1.2;
  // damped, lagging pendulums driven by head motion = bell / tag / ear physics
  const bell = shake * 34 * Math.sin(w - 1.1) + Math.sin(t * 2.1) * 4;
  const tagA = shake * 18 * Math.sin(w - 1.8) + Math.sin(t * 1.7 + 1) * 3.5;
  const earA = shake * 16 * Math.sin(w - 0.7) + Math.sin(t * 1.1) * 2.5;
  const breathe = 1 + Math.sin(t * 1.9) * 0.008;
  const jaw = chew ? Math.sin(t * 5) * 1.6 : 0;
  const tail = Math.sin(t * 4.2) * 14;
  const ph = (t * 0.27) % 1;
  const blink = ph < 0.04 ? Math.sin((ph / 0.04) * Math.PI) : 0;
  const eyeRy = 8 * (1 - blink) * (1 - 0.42 * (1 - smile));
  const happy = smile > 0.6;
  const leg = (lx: number, back = false) => (
    <g>
      <path d={`M${lx - 17},-150 L${lx + 17},-150 L${lx + 12},-16 L${lx - 12},-16 Z`} fill={back ? "#d9c9a8" : CREAM} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
      <path d={`M${lx + 4},-150 L${lx + 17},-150 L${lx + 12},-16 L${lx + 3},-16 Z`} fill={SHADE} />
      <path d={`M${lx - 14},-18 L${lx + 14},-18 L${lx + 16},0 L${lx - 16},0 Z`} fill="#3b2a26" stroke={OUT} strokeWidth={3.5} strokeLinejoin="round" />
    </g>
  );
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx={55} cy={2} rx={210} ry={18} fill="rgba(30,15,60,0.28)" />
      {leg(150, true)}
      {leg(-62, true)}
      {/* tail */}
      <g transform={`translate(228,-240) rotate(${tail})`}>
        <path d="M0,0 Q22,-8 28,16 Q18,10 0,14 Z" fill={BROWN} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      </g>
      {/* body */}
      <g transform={`translate(55,-195) scale(1,${breathe}) translate(-55,195)`}>
        <ellipse cx={60} cy={-200} rx={178} ry={88} fill={CREAM} stroke={OUT} strokeWidth={5} />
        <path d="M-90,-170 Q60,-112 230,-170 Q200,-118 60,-112 Q-60,-118 -90,-170Z" fill={SHADE} />
        <ellipse cx={110} cy={-236} rx={52} ry={34} fill={BROWN} opacity={0.92} />
        <ellipse cx={20} cy={-168} rx={30} ry={18} fill={BROWN} opacity={0.85} />
        <ellipse cx={176} cy={-190} rx={24} ry={22} fill={BROWN} opacity={0.85} />
        <path d="M-10,-262 Q30,-280 70,-270" stroke="rgba(255,255,255,0.6)" strokeWidth={6} fill="none" strokeLinecap="round" />
      </g>
      {leg(190)}
      {leg(-98)}
      {/* neck */}
      <path d="M-196,-250 C-196,-300 -176,-312 -178,-340 L-82,-340 C-82,-314 -66,-292 -52,-258 Z" fill={CREAM} stroke={OUT} strokeWidth={5} strokeLinejoin="round" />
      <path d="M-120,-330 L-82,-340 C-82,-314 -66,-292 -52,-258 L-100,-262 Z" fill={SHADE} />
      {/* head group */}
      <g transform={`rotate(${head} ${hx} -300)`}>
        {/* horns */}
        <path d={`M${hx - 24},${hy - 48} C${hx - 58},${hy - 92} ${hx - 52},${hy - 132} ${hx - 34},${hy - 142}`} stroke={OUT} strokeWidth={21} fill="none" strokeLinecap="round" />
        <path d={`M${hx + 24},${hy - 48} C${hx + 58},${hy - 92} ${hx + 52},${hy - 132} ${hx + 34},${hy - 142}`} stroke={OUT} strokeWidth={21} fill="none" strokeLinecap="round" />
        <path d={`M${hx - 24},${hy - 48} C${hx - 58},${hy - 92} ${hx - 52},${hy - 132} ${hx - 34},${hy - 142}`} stroke="#d9b777" strokeWidth={13} fill="none" strokeLinecap="round" />
        <path d={`M${hx + 24},${hy - 48} C${hx + 58},${hy - 92} ${hx + 52},${hy - 132} ${hx + 34},${hy - 142}`} stroke="#c49a52" strokeWidth={13} fill="none" strokeLinecap="round" />
        {/* ears — long, drooping, physics-lagged */}
        <g transform={`rotate(${-earA} ${hx - 38} ${hy - 30})`}>
          <path d={`M${hx - 38},${hy - 34} C${hx - 116},${hy - 52} ${hx - 140},${hy + 14} ${hx - 124},${hy + 84} C${hx - 100},${hy + 60} ${hx - 70},${hy + 28} ${hx - 38},${hy + 12} Z`} fill={CREAM} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d={`M${hx - 48},${hy - 22} C${hx - 98},${hy - 30} ${hx - 116},${hy + 14} ${hx - 108},${hy + 56} C${hx - 88},${hy + 36} ${hx - 66},${hy + 14} ${hx - 48},${hy + 4} Z`} fill="#f0b5a8" />
        </g>
        <g transform={`rotate(${earA} ${hx + 38} ${hy - 30})`}>
          <path d={`M${hx + 38},${hy - 34} C${hx + 116},${hy - 52} ${hx + 140},${hy + 14} ${hx + 124},${hy + 84} C${hx + 100},${hy + 60} ${hx + 70},${hy + 28} ${hx + 38},${hy + 12} Z`} fill={CREAM} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d={`M${hx + 48},${hy - 22} C${hx + 98},${hy - 30} ${hx + 116},${hy + 14} ${hx + 108},${hy + 56} C${hx + 88},${hy + 36} ${hx + 66},${hy + 14} ${hx + 48},${hy + 4} Z`} fill="#e49c90" />
          <path d={`M${hx + 70},${hy - 32} C${hx + 128},${hy - 30} ${hx + 138},${hy + 20} ${hx + 124},${hy + 84} C${hx + 134},${hy + 20} ${hx + 120},${hy - 20} ${hx + 70},${hy - 32}Z`} fill={SHADE} />
        </g>
        {/* skull */}
        <path d={`M${hx - 42},${hy - 30} C${hx - 42},${hy - 64} ${hx + 42},${hy - 64} ${hx + 42},${hy - 30} C${hx + 40},${hy + 10} ${hx + 24},${hy + 52 + jaw} ${hx},${hy + 58 + jaw} C${hx - 24},${hy + 52 + jaw} ${hx - 40},${hy + 10} ${hx - 42},${hy - 30} Z`} fill={CREAM} stroke={OUT} strokeWidth={5} strokeLinejoin="round" />
        <path d={`M${hx + 14},${hy - 58} C${hx + 44},${hy - 50} ${hx + 40},${hy + 10} ${hx + 24},${hy + 52} L${hx + 8},${hy + 56} C${hx + 30},${hy + 10} ${hx + 32},${hy - 40} ${hx + 14},${hy - 58} Z`} fill={SHADE} />
        <path d={`M${hx - 8},${hy - 56} Q${hx},${hy - 20} ${hx + 8},${hy - 56}`} fill={BROWN} opacity={0.85} />
        {/* muzzle */}
        <ellipse cx={hx} cy={hy + 38 + jaw * 0.5} rx={22} ry={16} fill="#efc9b4" stroke={OUT} strokeWidth={3.5} />
        <ellipse cx={hx - 8} cy={hy + 32 + jaw * 0.5} rx={3.2} ry={4.2} fill="#5a2f2a" />
        <ellipse cx={hx + 8} cy={hy + 32 + jaw * 0.5} rx={3.2} ry={4.2} fill="#5a2f2a" />
        <path d={`M${hx - 13},${hy + 44 + jaw} Q${hx},${hy + 44 + jaw + smile * 14 + 2} ${hx + 13},${hy + 44 + jaw}`} stroke={OUT} strokeWidth={3.2} fill="none" strokeLinecap="round" />
        {smile > 0.7 && <path d={`M${hx - 9},${hy + 46 + jaw} Q${hx},${hy + 55} ${hx + 9},${hy + 46 + jaw} L${hx + 7},${hy + 48 + jaw} Q${hx},${hy + 52} ${hx - 7},${hy + 48 + jaw} Z`} fill="#fff" />}
        {smile > 0.4 && (
          <g fill="#f08a8a" opacity={0.55}>
            <ellipse cx={hx - 30} cy={hy + 22} rx={8} ry={5} />
            <ellipse cx={hx + 30} cy={hy + 22} rx={8} ry={5} />
          </g>
        )}
        {/* eyes — amber, horizontal pupils, half-lidded regal */}
        {[-1, 1].map((sd) =>
          happy ? (
            <path key={sd} d={`M${hx + sd * 25 - 11},${hy - 8} Q${hx + sd * 25},${hy - 22} ${hx + sd * 25 + 11},${hy - 8}`} stroke={OUT} strokeWidth={4.5} fill="none" strokeLinecap="round" />
          ) : (
            <g key={sd}>
              <ellipse cx={hx + sd * 25} cy={hy - 10} rx={12} ry={Math.max(0.8, eyeRy)} fill="#f6c63e" stroke={OUT} strokeWidth={3} />
              <ellipse cx={hx + sd * 25} cy={hy - 10} rx={7} ry={Math.max(0.6, Math.min(3, eyeRy * 0.45))} fill="#201010" />
              <path d={`M${hx + sd * 25 - 13},${hy - 10 - eyeRy * 0.35} Q${hx + sd * 25},${hy - 10 - eyeRy - 3} ${hx + sd * 25 + 13},${hy - 10 - eyeRy * 0.35}`} stroke={OUT} strokeWidth={4} fill="none" strokeLinecap="round" />
            </g>
          ),
        )}
        {/* goatee */}
        <path d={`M${hx - 10},${hy + 56 + jaw} Q${hx},${hy + 100 + jaw * 2} ${hx + 10},${hy + 56 + jaw} Z`} fill="#c9a276" stroke={OUT} strokeWidth={3.5} strokeLinejoin="round" />
        {/* collar */}
        <path d={`M${hx - 44},${hy + 64} Q${hx},${hy + 86} ${hx + 44},${hy + 64}`} stroke={OUT} strokeWidth={16} fill="none" strokeLinecap="round" />
        <path d={`M${hx - 44},${hy + 64} Q${hx},${hy + 86} ${hx + 44},${hy + 64}`} stroke="#b3202d" strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={`M${hx - 30},${hy + 69} Q${hx},${hy + 80} ${hx + 30},${hy + 69}`} stroke={GOLD} strokeWidth={3} fill="none" strokeDasharray="5 6" />
        {/* golden bell */}
        <g transform={`rotate(${bell} ${hx} ${hy + 78})`}>
          <path d={`M${hx},${hy + 78} L${hx},${hy + 96}`} stroke={OUT} strokeWidth={4} />
          <path d={`M${hx - 24},${hy + 140} Q${hx - 28},${hy + 94} ${hx},${hy + 94} Q${hx + 28},${hy + 94} ${hx + 24},${hy + 140} Z`} fill={GOLD} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d={`M${hx + 8},${hy + 98} Q${hx + 24},${hy + 100} ${hx + 20},${hy + 138} L${hx + 24},${hy + 140} Q${hx + 28},${hy + 94} ${hx + 8},${hy + 96}Z`} fill="#b57d12" />
          <path d={`M${hx - 18},${hy + 104} Q${hx - 20},${hy + 120} ${hx - 17},${hy + 130}`} stroke="#fff7c8" strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d={`M${hx - 24},${hy + 140} L${hx + 24},${hy + 140}`} stroke={OUT} strokeWidth={5} />
          <circle cx={hx} cy={hy + 146 + Math.abs(Math.sin(w - 1.1)) * shake * 3} r={6} fill={GOLD} stroke={OUT} strokeWidth={3} />
        </g>
        {/* tag / handcuffs */}
        {tag === "price" && (
          <g transform={`rotate(${tagA} ${hx + 34} ${hy + 74})`}>
            <path d={`M${hx + 34},${hy + 74} Q${hx + 42},${hy + 110} ${hx + 54},${hy + 128}`} stroke={OUT} strokeWidth={4} fill="none" />
            <g transform={`translate(${hx + 18},${hy + 124})`}>
              <rect x={0} y={0} width={168} height={74} rx={9} fill="#d3202c" stroke={OUT} strokeWidth={5} />
              <rect x={100} y={4} width={64} height={66} rx={6} fill={SHADE} />
              <circle cx={14} cy={14} r={5} fill="#fff" stroke={OUT} strokeWidth={2} />
              <rect x={7} y={7} width={154} height={60} rx={5} fill="none" stroke="#ffd93b" strokeWidth={2.5} strokeDasharray="7 5" />
              <text x={84} y={36} textAnchor="middle" fontSize={29} fontWeight={700} fill="#fff6c8" stroke={OUT} strokeWidth={0.8}>১৫,০০,০০০</text>
              <text x={84} y={60} textAnchor="middle" fontSize={22} fontWeight={700} fill="#ffd93b">টাকা</text>
            </g>
          </g>
        )}
        {tag === "cuffs" && (
          <g transform={`rotate(${tagA} ${hx + 30} ${hy + 76})`}>
            <path d={`M${hx + 30},${hy + 76} L${hx + 36},${hy + 104}`} stroke={OUT} strokeWidth={4} />
            <g transform={`translate(${hx + 14},${hy + 104})`}>
              <circle cx={20} cy={26} r={25} fill="none" stroke={OUT} strokeWidth={14} />
              <circle cx={20} cy={26} r={25} fill="none" stroke="#c8d0da" strokeWidth={8} />
              <rect x={9} y={-6} width={22} height={16} rx={4} fill="#9aa4b2" stroke={OUT} strokeWidth={3.5} />
              <path d="M30,34 Q48,48 62,60" stroke={OUT} strokeWidth={10} fill="none" strokeLinecap="round" />
              <path d="M30,34 Q48,48 62,60" stroke="#aab4c2" strokeWidth={5} fill="none" strokeDasharray="7 5" strokeLinecap="round" />
              <g transform="translate(66,82) rotate(18)">
                <circle cx={0} cy={0} r={22} fill="none" stroke={OUT} strokeWidth={14} />
                <circle cx={0} cy={0} r={22} fill="none" stroke="#b4bcc8" strokeWidth={8} />
                <rect x={-10} y={-34} width={20} height={14} rx={4} fill="#8993a2" stroke={OUT} strokeWidth={3.5} />
              </g>
              <path d="M8,10 A25,25 0 0 1 24,2" stroke="#fff" strokeWidth={3} fill="none" opacity={0.8} />
            </g>
          </g>
        )}
      </g>
    </g>
  );
}

export function clampGoat(v: number) {
  return clamp(v);
}
