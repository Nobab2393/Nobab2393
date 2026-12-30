import { clamp, lerp } from "../lib/timeline";

export const OUT = "#150c12";
const SKIN = "#f1c7a3";
const SKIN_SH = "#d79f7c";
const SHIRT = "#d9d3c2";
const SHIRT_SH = "#a9a291";
const STRIPE = "#c8502d";

type P2 = { x: number; y: number };

export interface Pose {
  lean: number;
  tilt: number;
  lift: number;
  fear: number;
  gasp: number;
  blink: number;
  grin: boolean;
  demon: boolean;
  look: P2;
  hl: P2 | null;
  hr: P2 | null;
  collar: number;
  keypad: boolean;
  led: boolean;
  nailHand: boolean;
  nailStub: boolean;
  sweat: number;
  tears: boolean;
  rim: string;
  rimA: number;
  time: number;
  pupilFig: boolean;
}

export const IDLE: Pose = {
  lean: 0, tilt: 0, lift: 0, fear: 0.6, gasp: 0.3, blink: 0, grin: false, demon: false,
  look: { x: 0, y: 0 }, hl: null, hr: null, collar: 0, keypad: false, led: false,
  nailHand: false, nailStub: false, sweat: 0.5, tears: false, rim: "#ff3344", rimA: 0.5, time: 0, pupilFig: false,
};

/** shared <defs> used by all characters (iris gradient, glows, silhouette filter) */
export function SharedDefs() {
  return (
    <defs>
      <linearGradient id="irisG" x1="0" y1="-1" x2="0" y2="1">
        <stop offset="0" stopColor="#1b0e24" />
        <stop offset="0.55" stopColor="#5a3326" />
        <stop offset="1" stopColor="#b8794a" />
      </linearGradient>
      <filter id="glowRed" x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="2.4" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id="silh" x="-30%" y="-30%" width="160%" height="160%">
        <feColorMatrix type="matrix" values="0.13 0 0 0 0  0 0.1 0 0 0  0 0 0.12 0 0  0 0 0 1 0" />
        <feDropShadow dx="0" dy="0" stdDeviation="5" floodColor="#ff1030" floodOpacity="0.95" />
      </filter>
    </defs>
  );
}

/* -------------------------------- EYE -------------------------------- */
function Eye({ uid, side, fear, blink, look, demon, fig }: {
  uid: string; side: -1 | 1; fear: number; blink: number; look: P2; demon: boolean; fig: boolean;
}) {
  const rx = 14;
  const ry = Math.max(0.8, (10.5 + 5 * fear) * (1 - blink));
  const ir = 9 - 2.4 * fear;
  const iry = Math.min(ry + 1.5, 12);
  const lx = look.x * 3;
  const ly = look.y * 3;
  const id = `eye-${uid}-${side}`;
  return (
    <g transform={`translate(${side * 21},-2)`}>
      <clipPath id={id}>
        <ellipse rx={rx} ry={ry} />
      </clipPath>
      <ellipse rx={rx} ry={ry} fill="#fff" />
      <g clipPath={`url(#${id})`}>
        {demon ? (
          <>
            <ellipse cx={lx} cy={ly} rx={ir + 2} ry={iry} fill="#ff1c2e" filter="url(#glowRed)" />
            <ellipse cx={lx} cy={ly} rx={1.8} ry={iry} fill="#1a0004" />
          </>
        ) : (
          <>
            <ellipse cx={lx} cy={ly} rx={ir} ry={iry} fill="url(#irisG)" />
            <ellipse cx={lx} cy={ly} rx={ir * 0.45} ry={iry * 0.5} fill="#07070c" />
            {fig && (
              <g>
                <rect x={lx - 1.6} y={ly - 2} width={3.2} height={7} fill="#ff2a3a" />
                <circle cx={lx} cy={ly - 3.2} r={1.7} fill="#ff2a3a" />
              </g>
            )}
            <circle cx={lx - 3} cy={ly - 4} r={2.8} fill="#fff" />
            <circle cx={lx + 3.2} cy={ly + 4} r={1.4} fill="#fff" opacity={0.85} />
          </>
        )}
        <rect x={-rx} y={-ry} width={rx * 2} height={Math.max(1, ry * 0.32)} fill="#000" opacity={0.2} />
      </g>
      <path d={`M ${-rx - 2},1 Q 0,${-ry * 1.45 - 2} ${rx + 2},1`} stroke={OUT} strokeWidth={3.8} fill="none" strokeLinecap="round" />
      <path d={`M ${side * (rx + 1)},-1 l ${side * 6},-4`} stroke={OUT} strokeWidth={2.6} strokeLinecap="round" />
      <path d={`M ${-rx + 2},${ry * 0.7 + 1} Q 0,${ry + 3} ${rx - 2},${ry * 0.7 + 1}`} stroke={OUT} strokeWidth={1.2} fill="none" opacity={0.45} />
    </g>
  );
}

/* -------------------------------- HEAD -------------------------------- */
export interface HeadProps {
  uid: string;
  fear: number;
  gasp: number;
  blink: number;
  grin: boolean;
  demon: boolean;
  look: P2;
  rim: string;
  rimA: number;
  sweat: number;
  tears: boolean;
  time: number;
  young?: boolean;
  smile?: boolean;
  wounds?: boolean;
  pupilFig?: boolean;
}

const FACE = "M -46,-10 C -46,-60 -26,-72 0,-72 C 26,-72 46,-60 46,-10 C 46,25 30,58 0,66 C -30,58 -46,25 -46,-10 Z";

export function Head(p: HeadProps) {
  const { uid, fear, gasp, blink, grin, demon, look, young, smile, wounds = true } = p;
  const hair = young ? "#2e1f18" : "#12121c";
  const f = fear;
  const browIn = lerp(-17, -35, f) - (demon ? -8 : 0);
  const browOut = lerp(-29, -23, f);
  const my = 42;
  const drop = ((p.time * 22) % 52);
  return (
    <g>
      {/* back hair */}
      <path d="M -54,-10 C -64,-72 -30,-98 4,-98 C 46,-98 66,-64 54,-8 C 50,30 30,12 0,12 C -30,12 -50,30 -54,-10Z" fill={hair} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
      {/* ears */}
      <ellipse cx={-47} cy={8} rx={7} ry={11} fill={SKIN} stroke={OUT} strokeWidth={2.8} />
      <ellipse cx={47} cy={8} rx={7} ry={11} fill={SKIN_SH} stroke={OUT} strokeWidth={2.8} />
      {/* face */}
      <clipPath id={`face-${uid}`}>
        <path d={FACE} />
      </clipPath>
      <path d={FACE} fill={SKIN} stroke={OUT} strokeWidth={3.4} strokeLinejoin="round" />
      <g clipPath={`url(#face-${uid})`}>
        <path d="M 14,-80 L 60,-80 L 60,80 L 24,80 Q 38,22 24,-34 Z" fill="#9a5a45" opacity={0.28} />
        <path d="M -50,-16 Q 0,-2 50,-16 L 50,-34 L -50,-34 Z" fill="#6a3a30" opacity={0.2} />
        <path d="M -30,62 Q 0,74 30,62 L 30,80 L -30,80 Z" fill="#7a4a3a" opacity={0.25} />
        {demon && (
          <>
            <ellipse cx={-21} cy={10} rx={17} ry={7} fill="#4a1a5a" opacity={0.55} />
            <ellipse cx={21} cy={10} rx={17} ry={7} fill="#4a1a5a" opacity={0.55} />
          </>
        )}
        {/* colored rim light */}
        <path d="M 44,-30 C 48,10 38,44 14,62" stroke={p.rim} strokeWidth={7} fill="none" opacity={p.rimA} />
        <path d="M -44,-20 C -48,10 -38,44 -16,60" stroke={p.rim} strokeWidth={4} fill="none" opacity={p.rimA * 0.35} />
        {/* blush of fear */}
        <ellipse cx={-27} cy={22} rx={11} ry={5} fill="#e0605a" opacity={0.25 * f} />
        <ellipse cx={27} cy={22} rx={11} ry={5} fill="#e0605a" opacity={0.25 * f} />
      </g>
      {/* nose */}
      <path d="M 1,14 L -3,26 L 4,27" stroke="#a06a4a" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* eyes */}
      <Eye uid={uid} side={-1} fear={f} blink={blink} look={look} demon={demon} fig={!!p.pupilFig} />
      <Eye uid={uid} side={1} fear={f} blink={blink} look={look} demon={demon} fig={!!p.pupilFig} />
      {/* mouth */}
      {grin ? (
        <g>
          <path d="M -34,22 Q -40,34 -32,44" stroke={OUT} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <path d="M 34,22 Q 40,34 32,44" stroke={OUT} strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <path d="M -31,28 Q 0,50 31,28 Q 29,64 0,70 Q -29,64 -31,28 Z" fill="#2a0610" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
          <path d="M -28,31 Q 0,48 28,31 L 26,42 Q 0,58 -26,42 Z" fill="#fff" />
          <path d="M -15,39 L -15,52 M -5,43 L -5,55 M 5,43 L 5,55 M 15,39 L 15,52" stroke="#3a0b14" strokeWidth={1.3} />
          <ellipse cx={0} cy={62} rx={11} ry={4.5} fill="#c4505f" opacity={0.85} />
        </g>
      ) : smile ? (
        <path d={`M -10,${my} Q 0,${my + 7} 10,${my}`} stroke={OUT} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      ) : (
        <g>
          <ellipse cx={0} cy={my + 2} rx={6 + 5 * gasp} ry={1.6 + 10 * gasp} fill="#3a0b14" stroke={OUT} strokeWidth={2.6} />
          {gasp > 0.3 && <rect x={-5 - 3 * gasp} y={my + 2 - (1.6 + 10 * gasp) + 1.2} width={10 + 6 * gasp} height={3.2} rx={1} fill="#fff" />}
          <ellipse cx={0} cy={my + 2 + (1.6 + 10 * gasp) * 0.45} rx={(6 + 5 * gasp) * 0.55} ry={(1.6 + 10 * gasp) * 0.38} fill="#c4505f" />
        </g>
      )}
      {/* wounds + blood */}
      {wounds && (
        <g>
          <path d="M 26,-34 l 10,8" stroke="#8e0e18" strokeWidth={2.6} strokeLinecap="round" />
          <path d="M 31,-30 q 3,10 0,22" stroke="#a50f1a" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <path d="M -36,30 q 6,8 14,10" stroke="#a50f1a" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.85} />
        </g>
      )}
      {/* tears */}
      {p.tears &&
        [-1, 1].map((s) => (
          <g key={s}>
            <path d={`M ${s * 24},14 q ${s * 1},${14} 0,${28}`} stroke="#bfe6ff" strokeWidth={3} fill="none" opacity={0.5} strokeLinecap="round" />
            <circle cx={s * 24} cy={14 + ((p.time * 26 + (s > 0 ? 14 : 0)) % 44)} r={3} fill="#cfeaff" opacity={0.85} />
          </g>
        ))}
      {/* fringe */}
      <path
        d="M -56,-6 C -66,-72 -24,-100 8,-98 C 48,-96 68,-62 56,-4 L 47,-30 L 40,-18 L 31,-38 L 20,-22 L 9,-40 L -3,-22 L -14,-40 L -26,-20 L -37,-34 L -46,-16 Z"
        fill={hair}
        stroke={OUT}
        strokeWidth={3.2}
        strokeLinejoin="round"
      />
      <path d="M -34,-80 Q -12,-92 14,-88" stroke="#4d62b0" strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={0.75} />
      <path d="M 24,-82 Q 40,-74 46,-58" stroke="#4d62b0" strokeWidth={3.2} fill="none" strokeLinecap="round" opacity={0.6} />
      <path d="M -44,-60 Q -50,-40 -48,-24" stroke="#4d62b0" strokeWidth={2.6} fill="none" strokeLinecap="round" opacity={0.5} />
      {/* brows (drawn over bangs, manga style) */}
      <g strokeLinecap="round" fill="none">
        <path d={`M -36,${browOut} L -8,${browIn}`} stroke={SKIN} strokeWidth={8} opacity={0.9} />
        <path d={`M 36,${browOut} L 8,${browIn}`} stroke={SKIN} strokeWidth={8} opacity={0.9} />
        <path d={`M -36,${browOut} L -8,${browIn}`} stroke={OUT} strokeWidth={4} />
        <path d={`M 36,${browOut} L 8,${browIn}`} stroke={OUT} strokeWidth={4} />
      </g>
      {/* sweat */}
      {p.sweat > 0.05 && (
        <g opacity={p.sweat}>
          <path d="M 0,-7 C 5,2 6,7 0,9 C -6,7 -5,2 0,-7Z" fill="#c8ecff" stroke="#6aa9cf" strokeWidth={1.2} transform={`translate(54,${-40 + drop})`} />
          <path d="M 0,-6 C 4,1 5,5 0,7 C -5,5 -4,1 0,-6Z" fill="#c8ecff" stroke="#6aa9cf" strokeWidth={1.2} transform={`translate(-52,${-30 + ((drop * 1.3) % 52)})`} />
        </g>
      )}
    </g>
  );
}

/* -------------------------------- ARM -------------------------------- */
function arm(sh: P2, tg: P2, side: -1 | 1) {
  const dx = tg.x - sh.x;
  const dy = tg.y - sh.y;
  let d = Math.hypot(dx, dy) || 1;
  const L = clamp((d / 2) * 1.08, 70, 118);
  const maxd = 2 * L - 1;
  let tx = tg.x;
  let ty = tg.y;
  if (d > maxd) {
    const k = maxd / d;
    tx = sh.x + dx * k;
    ty = sh.y + dy * k;
    d = maxd;
  }
  const mx = (sh.x + tx) / 2;
  const my = (sh.y + ty) / 2;
  const h = Math.sqrt(Math.max(0, L * L - (d / 2) ** 2));
  const nx = -(ty - sh.y) / d;
  const ny = (tx - sh.x) / d;
  const c1 = { x: mx + nx * h, y: my + ny * h };
  const c2 = { x: mx - nx * h, y: my - ny * h };
  const score = (c: P2) => c.y * 1.0 + side * c.x * 0.25;
  const e0 = score(c1) > score(c2) ? c1 : c2;
  const e = { x: e0.x + side * 10, y: e0.y };
  return { e, hand: { x: tx, y: ty } };
}

function Arm({ sh, tg, side, nail }: { sh: P2; tg: P2; side: -1 | 1; nail?: boolean }) {
  const { e, hand } = arm(sh, tg, side);
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={`M ${sh.x},${sh.y} L ${e.x},${e.y}`} stroke={OUT} strokeWidth={31} />
      <path d={`M ${e.x},${e.y} L ${hand.x},${hand.y}`} stroke={OUT} strokeWidth={25} />
      <path d={`M ${e.x},${e.y} L ${hand.x},${hand.y}`} stroke={SKIN} strokeWidth={18.5} />
      <path d={`M ${e.x},${e.y} L ${hand.x},${hand.y}`} stroke={SKIN_SH} strokeWidth={5} opacity={0.5} />
      <path d={`M ${sh.x},${sh.y} L ${e.x},${e.y}`} stroke={SHIRT} strokeWidth={25} />
      <path d={`M ${sh.x + side * 6},${sh.y} L ${e.x + side * 6},${e.y}`} stroke={SHIRT_SH} strokeWidth={8} opacity={0.6} />
      <circle cx={e.x} cy={e.y} r={13} fill={SHIRT} stroke={OUT} strokeWidth={2.5} />
      <path d={`M ${e.x - 10},${e.y - 2} l 6,10`} stroke="#8e0e18" strokeWidth={3} />
      <circle cx={hand.x} cy={hand.y} r={11.5} fill={SKIN} stroke={OUT} strokeWidth={2.6} />
      <path d={`M ${hand.x - 6},${hand.y - 6} l 0,5 M ${hand.x},${hand.y - 8} l 0,6 M ${hand.x + 6},${hand.y - 6} l 0,5`} stroke={OUT} strokeWidth={1.6} opacity={0.7} />
      {nail && (
        <g>
          <path d={`M ${hand.x - 3},${hand.y + 13} L ${hand.x + 7},${hand.y - 18}`} stroke={OUT} strokeWidth={6} />
          <path d={`M ${hand.x - 3},${hand.y + 13} L ${hand.x + 7},${hand.y - 18}`} stroke="#9a5330" strokeWidth={3.4} />
          <circle cx={hand.x - 3.6} cy={hand.y + 14} r={4.5} fill="#9a5330" stroke={OUT} strokeWidth={1.8} />
        </g>
      )}
    </g>
  );
}

/* -------------------------------- CHARACTER -------------------------------- */
export function Character({ uid, pose, standing }: { uid: string; pose: Pose; standing?: boolean }) {
  const P = pose;
  const a = (P.lean * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const rot = (pt: P2): P2 => {
    const dx = pt.x;
    const dy = pt.y - 200;
    return { x: dx * cos - dy * sin, y: 200 + dx * sin + dy * cos - P.lift };
  };
  const shL = rot({ x: -58, y: 114 });
  const shR = rot({ x: 58, y: 114 });
  const rx = lerp(25, 18.5, P.collar);
  const torso = "M -66,106 Q -30,92 -13,96 L 13,96 Q 30,92 66,106 L 70,150 L 62,264 L -62,264 L -70,150 Z";

  return (
    <g>
      {/* legs */}
      {standing ? (
        <g stroke={OUT} strokeWidth={3.4} strokeLinejoin="round" fill="#1d2440">
          <path d="M -58,240 L 2,240 L -2,470 L -52,470 Z" />
          <path d="M 2,240 L 58,240 L 54,470 L 4,470 Z" fill="#171d36" />
          <path d="M -58,470 L 0,470 L 4,490 L -66,490 Z" fill="#3a2b26" />
          <path d="M 4,470 L 56,470 L 66,490 L 2,490 Z" fill="#3a2b26" />
        </g>
      ) : (
        <g>
          <path d="M -58,236 L 60,246 L 190,288 Q 212,298 204,320 L 70,322 L -50,300 Z" fill="#1d2440" stroke={OUT} strokeWidth={3.4} strokeLinejoin="round" />
          <path d="M -10,250 L 60,262 L 190,306 L 204,320 L 70,322 Z" fill="#161c33" opacity={0.7} />
          <path d="M 192,284 Q 232,290 240,318 L 204,328 Q 196,306 192,284Z" fill="#3a2b26" stroke={OUT} strokeWidth={3.2} strokeLinejoin="round" />
          <path d="M 204,328 L 240,318" stroke="#d8d0c4" strokeWidth={4} />
        </g>
      )}

      <g transform={`rotate(${P.lean} 0 200) translate(0 ${-P.lift})`}>
        {/* torso */}
        <clipPath id={`torso-${uid}`}>
          <path d={torso} />
        </clipPath>
        <path d={torso} fill={SHIRT} stroke={OUT} strokeWidth={3.6} strokeLinejoin="round" />
        <g clipPath={`url(#torso-${uid})`}>
          <path d="M -72,146 L 72,146 L 72,170 L -72,170 Z" fill={STRIPE} />
          <path d="M -72,176 L 72,176 L 72,182 L -72,182 Z" fill={STRIPE} opacity={0.6} />
          <path d="M 18,90 L 80,90 L 80,270 L 30,270 Q 44,180 18,90Z" fill="#3a2a30" opacity={0.25} />
          <ellipse cx={-22} cy={122} rx={11} ry={17} fill="#8e0e18" opacity={0.8} />
          <ellipse cx={-8} cy={190} rx={26} ry={30} fill="#2b2b2b" opacity={0.12} />
          <path d="M -40,264 l 6,-14 l 8,14 l 10,-12 l 8,12 l 10,-14 l 10,14" fill="#2b2b2b" opacity={0.2} />
        </g>
        <path d="M -62,264 l 8,-10 l 10,10 l 12,-9 l 12,9 l 12,-10 l 12,10 l 12,-9 l 8,9" stroke={OUT} strokeWidth={2} fill="none" opacity={0.5} />
        {/* neck */}
        <path d="M -13,52 L -13,100 L 13,100 L 13,52 Z" fill={SKIN_SH} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <path d="M -22,96 L 0,120 L 22,96 L 13,92 L 0,106 L -13,92 Z" fill={SHIRT} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        {/* collar (back half) */}
        <path d={`M ${-rx},80 A ${rx},9 0 0 1 ${rx},80`} stroke={OUT} strokeWidth={15} fill="none" strokeLinecap="round" />
        <path d={`M ${-rx},80 A ${rx},9 0 0 1 ${rx},80`} stroke="#474b5c" strokeWidth={9} fill="none" strokeLinecap="round" />
        {/* head */}
        <g transform={`rotate(${P.tilt} 0 70)`}>
          <Head
            uid={uid}
            fear={P.fear}
            gasp={P.gasp}
            blink={P.blink}
            grin={P.grin}
            demon={P.demon}
            look={P.look}
            rim={P.rim}
            rimA={P.rimA}
            sweat={P.sweat}
            tears={P.tears}
            time={P.time}
            pupilFig={P.pupilFig}
          />
        </g>
        {/* collar (front half) */}
        <path d={`M ${-rx},80 A ${rx},11 0 0 0 ${rx},80`} stroke="#8d2a35" strokeWidth={20} fill="none" opacity={0.35 * P.collar + 0.1} />
        <path d={`M ${-rx},80 A ${rx},11 0 0 0 ${rx},80`} stroke={OUT} strokeWidth={16} fill="none" strokeLinecap="round" />
        <path d={`M ${-rx},80 A ${rx},11 0 0 0 ${rx},80`} stroke="#5c6074" strokeWidth={10} fill="none" strokeLinecap="round" />
        <path d={`M ${-rx + 3},79 A ${rx - 3},9 0 0 0 ${rx - 3},79`} stroke="#aab0c8" strokeWidth={2} fill="none" opacity={0.8} />
        {/* rivets + chain lug */}
        {[-0.8, -0.45, 0.45, 0.8].map((k, i) => (
          <circle key={i} cx={k * rx} cy={80 + 10.4 * Math.sqrt(1 - k * k)} r={1.9} fill="#9a9fb4" stroke={OUT} strokeWidth={0.8} />
        ))}
        <circle cx={-rx - 3} cy={80} r={4.5} fill="#7a7f92" stroke={OUT} strokeWidth={2} />
        {/* blood */}
        <path d={`M ${-rx + 6},88 q -2,16 2,30`} stroke="#8e0e18" strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <path d={`M ${rx - 8},90 q 3,10 0,20`} stroke="#8e0e18" strokeWidth={3} fill="none" strokeLinecap="round" />
        {/* lock plate / keypad */}
        {P.keypad ? (
          <g>
            <rect x={-18} y={80} width={36} height={44} rx={5} fill="#1c1f29" stroke={OUT} strokeWidth={2.6} />
            <rect x={-13} y={84} width={26} height={9} rx={2} fill="#2a0508" stroke="#ff3b4e" strokeWidth={0.8} />
            <text x={0} y={91.4} textAnchor="middle" fontSize={7.4} fill="#ff4a58" fontFamily="Orbitron, monospace" fontWeight={900}>
              {P.led ? "_ _ _ _" : "- - - -"}
            </text>
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2].map((c) => (
                <rect key={`${r}${c}`} x={-12 + c * 8.8} y={97 + r * 6.6} width={6.4} height={4.6} rx={1} fill={P.led ? "#58e6ff" : "#2d5a66"} />
              )),
            )}
          </g>
        ) : (
          <g>
            <rect x={-14} y={80} width={28} height={22} rx={4} fill="#2b2e3a" stroke={OUT} strokeWidth={2.6} />
            <circle cx={0} cy={89} r={3.2} fill="#050507" />
            <path d="M 0,89 l 0,7" stroke="#050507" strokeWidth={2.6} strokeLinecap="round" />
            <circle cx={9.5} cy={84.5} r={2.2} fill={P.led ? "#ff2a3a" : "#4a1218"} filter={P.led ? "url(#glowRed)" : undefined} />
            <path d="M -11,98 L 11,98" stroke="#6a6f84" strokeWidth={1.4} />
            {P.nailStub && <path d="M 0,88 l 3,-5 l 1,-4" stroke="#9a5330" strokeWidth={3} strokeLinecap="round" fill="none" />}
          </g>
        )}
      </g>

      {/* arms (drawn in rotated shoulder space) */}
      {P.hl && <Arm sh={shL} tg={P.hl} side={-1} nail={P.nailHand} />}
      {P.hr && <Arm sh={shR} tg={P.hr} side={1} />}
    </g>
  );
}
