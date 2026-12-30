import React from "react";
import { OUT, SHADE, clamp, lerp } from "./util";

export type Mood =
  | "neutral"
  | "proud"
  | "worried"
  | "shock"
  | "sad"
  | "cry"
  | "stern"
  | "laugh"
  | "suspicious"
  | "smile";

type MP = {
  bly: number; bla: number; bry: number; bra: number;
  eye: number; smile: number; open: number; lid: number;
  asym: number; sweat: number; tears: number; w: number;
};
const BASE: MP = { bly: -25, bla: 0, bry: -25, bra: 0, eye: 1, smile: 3, open: 0, lid: 0, asym: 0, sweat: 0, tears: 0, w: 1 };
const MOODS: Record<Mood, Partial<MP>> = {
  neutral: {},
  smile: { smile: 11, bly: -27, bry: -27, lid: 0.1 },
  proud: { smile: 14, bly: -29, bry: -29, bla: 4, bra: 4, lid: 0.3, asym: 0.8, eye: 0.95 },
  worried: { bly: -28, bry: -28, bla: -15, bra: -15, smile: -6, sweat: 1, eye: 1.08, w: 0.8 },
  shock: { bly: -36, bry: -36, bla: -4, bra: -4, eye: 1.3, smile: 0, open: 0.55, w: 0.6 },
  sad: { bly: -26, bry: -26, bla: -17, bra: -17, smile: -10, lid: 0.35, eye: 0.85, tears: 0.4, w: 0.85 },
  cry: { bly: -26, bry: -26, bla: -21, bra: -21, smile: -13, lid: 0.45, eye: 0.7, tears: 1, open: 0.35, w: 0.95 },
  stern: { bly: -21, bry: -21, bla: 14, bra: 14, smile: -3, lid: 0.35, eye: 0.85, w: 1.05 },
  laugh: { smile: 18, open: 1, eye: 0.12, bly: -30, bry: -30, w: 1.25 },
  suspicious: { bly: -31, bla: -6, bry: -20, bra: 15, eye: 0.7, smile: -1, lid: 0.3, asym: -0.5 },
};
const mp = (m: Mood, m2?: Mood, mix = 0): MP => {
  const a = { ...BASE, ...MOODS[m] };
  if (!m2 || mix <= 0) return a;
  const b = { ...BASE, ...MOODS[m2] };
  const o = { ...a };
  (Object.keys(a) as (keyof MP)[]).forEach((k) => (o[k] = lerp(a[k], b[k], clamp(mix))));
  return o;
};

export type Outfit = "shirt" | "suit" | "casual" | "panjabi" | "dress";
export interface PersonProps {
  x?: number; y?: number; s?: number; flip?: boolean;
  skin?: string; hair?: "short" | "styled" | "grey" | "topi" | "scarf" | "bald" | "long"; hairColor?: string;
  outfit?: Outfit; top?: string; accent?: string; pants?: string; shoes?: string;
  specs?: "sun" | "round" | "sunUp" | null; beard?: boolean; stache?: boolean;
  mood?: Mood; mood2?: Mood; mix?: number; talk?: number;
  t: number; seed?: number;
  armL?: [number, number]; armR?: [number, number];
  holdL?: React.ReactNode; holdR?: React.ReactNode; front?: React.ReactNode;
  walk?: number; walkAmp?: number; bob?: number; lean?: number; look?: number; lookY?: number; tilt?: number;
  upper?: boolean; opacity?: number;
}

function Seg({ len, w, fill, pass }: { len: number; w: number; fill: string; pass: "o" | "f" }) {
  if (pass === "o") return <rect x={-w / 2} y={-2} width={w} height={len + 4} rx={w / 2} fill={OUT} stroke={OUT} strokeWidth={7} strokeLinejoin="round" />;
  return (
    <>
      <rect x={-w / 2} y={-2} width={w} height={len + 4} rx={w / 2} fill={fill} />
      <rect x={w / 2 - 6} y={0} width={5} height={len} rx={2.5} fill={SHADE} />
    </>
  );
}

function Arm({ side, pose, sleeve, skin, long, hold, pass }: {
  side: "L" | "R"; pose: [number, number]; sleeve: string; skin: string; long: boolean; hold?: React.ReactNode; pass: "o" | "f";
}) {
  const s = side === "L" ? 1 : -1;
  const x = side === "L" ? -52 : 52;
  const [A, B] = pose;
  return (
    <g transform={`translate(${x},-282) rotate(${s * A})`}>
      <Seg len={62} w={25} fill={sleeve} pass={pass} />
      <g transform={`translate(0,60) rotate(${s * (B - A)})`}>
        <Seg len={58} w={22} fill={long ? sleeve : skin} pass={pass} />
        {pass === "o" ? (
          <circle cx={0} cy={64} r={13} fill={OUT} stroke={OUT} strokeWidth={6} />
        ) : (
          <>
            <circle cx={0} cy={64} r={12.5} fill={skin} />
            <path d="M3,56 A12,12 0 0 1 3,74" stroke={SHADE} strokeWidth={4} fill="none" />
            {hold && <g transform={`translate(0,64) rotate(${-s * B})`}>{hold}</g>}
          </>
        )}
      </g>
      {pass === "f" && <circle cx={0} cy={60} r={11.5} fill={sleeve} />}
    </g>
  );
}

function Leg({ x, lift, pants, shoes, long }: { x: number; lift: number; pants: string; shoes: string; long: boolean }) {
  return (
    <g transform={`translate(${x},${-170 - lift})`}>
      <rect x={-16} y={0} width={32} height={160} rx={13} fill={OUT} stroke={OUT} strokeWidth={7} />
      <ellipse cx={0} cy={166} rx={26} ry={13} fill={OUT} stroke={OUT} strokeWidth={6} />
      <rect x={-16} y={0} width={32} height={160} rx={13} fill={pants} />
      <rect x={9} y={0} width={6} height={158} rx={3} fill={SHADE} />
      <ellipse cx={0} cy={166} rx={25} ry={12} fill={shoes} />
      <ellipse cx={-6} cy={162} rx={10} ry={4} fill="rgba(255,255,255,0.28)" />
      {long && <rect x={-16} y={0} width={32} height={6} fill="rgba(0,0,0,0)" />}
    </g>
  );
}

function Hair({ kind, color, front }: { kind: NonNullable<PersonProps["hair"]>; color: string; front: boolean }) {
  const sh = <path d="M20,-392 Q44,-380 45,-350 L34,-352 Q32,-372 14,-382 Z" fill={SHADE} />;
  if (kind === "bald") {
    return front ? (
      <g>
        <path d="M-45,-352 Q-50,-340 -44,-330 L-40,-352 Z" fill={color} stroke={OUT} strokeWidth={3} />
        <path d="M45,-352 Q50,-340 44,-330 L40,-352 Z" fill={color} stroke={OUT} strokeWidth={3} />
      </g>
    ) : null;
  }
  if (kind === "scarf") {
    return front ? (
      <g>
        <path d="M-52,-330 Q-60,-410 0,-404 Q60,-410 52,-330 Q50,-300 40,-292 L-40,-292 Q-50,-300 -52,-330 Z M-30,-350 Q0,-380 30,-350 Q32,-322 22,-312 Q0,-302 -22,-312 Q-32,-322 -30,-350 Z" fill={color} stroke={OUT} strokeWidth={3.5} fillRule="evenodd" />
        <path d="M30,-398 Q58,-390 52,-330 Q50,-300 40,-292 L36,-300 Q46,-340 30,-398Z" fill={SHADE} />
      </g>
    ) : null;
  }
  if (!front) {
    if (kind === "long") return <path d="M-50,-350 Q-56,-290 -44,-270 L44,-270 Q56,-290 50,-350 Z" fill={color} stroke={OUT} strokeWidth={3.5} />;
    return null;
  }
  if (kind === "topi") {
    return (
      <g>
        <path d="M-40,-374 Q-44,-420 0,-422 Q44,-420 40,-374 Q0,-384 -40,-374 Z" fill="#f4f1e6" stroke={OUT} strokeWidth={3.5} />
        <path d="M-36,-386 Q0,-396 36,-386 M-30,-402 Q0,-410 30,-402" stroke="#c9c3ae" strokeWidth={3} fill="none" />
        <path d="M18,-418 Q42,-414 40,-376 L28,-380 Q30,-402 18,-418Z" fill={SHADE} />
      </g>
    );
  }
  if (kind === "styled") {
    return (
      <g>
        <path d="M-46,-350 Q-54,-404 -14,-414 Q10,-424 36,-408 Q56,-396 46,-350 Q40,-368 26,-372 Q4,-366 -14,-374 Q-34,-370 -46,-350 Z" fill={color} stroke={OUT} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M-20,-408 Q0,-416 22,-406" stroke="rgba(255,255,255,0.35)" strokeWidth={4} fill="none" strokeLinecap="round" />
        {sh}
      </g>
    );
  }
  if (kind === "grey") {
    return (
      <g>
        <path d="M-45,-350 Q-52,-396 -10,-398 Q30,-402 45,-366 L44,-350 Q36,-372 20,-378 Q-6,-372 -20,-380 Q-38,-372 -45,-350 Z" fill={color} stroke={OUT} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M-30,-390 Q-10,-398 8,-392" stroke="rgba(255,255,255,0.5)" strokeWidth={3.5} fill="none" strokeLinecap="round" />
        {sh}
      </g>
    );
  }
  if (kind === "long") {
    return <path d="M-46,-346 Q-54,-402 0,-402 Q54,-402 46,-346 Q30,-376 0,-376 Q-30,-376 -46,-346 Z" fill={color} stroke={OUT} strokeWidth={3.5} />;
  }
  return (
    <g>
      <path d="M-45,-350 Q-52,-398 0,-398 Q52,-398 45,-350 Q38,-372 0,-374 Q-38,-372 -45,-350 Z" fill={color} stroke={OUT} strokeWidth={3.5} strokeLinejoin="round" />
      {sh}
    </g>
  );
}

function Torso({ outfit, top, accent, skin, shirt }: { outfit: Outfit; top: string; accent: string; skin: string; shirt: string }) {
  const T = "M-52,-292 Q0,-308 52,-292 L49,-164 Q0,-154 -49,-164 Z";
  const strip = <path d="M30,-297 L51,-292 L48,-165 L26,-160 Z" fill={SHADE} />;
  if (outfit === "panjabi") {
    return (
      <g>
        <path d="M-52,-292 Q0,-308 52,-292 L60,-92 Q0,-80 -60,-92 Z" fill={top} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
        <path d="M32,-297 L51,-292 L60,-92 Q40,-88 32,-88 Z" fill={SHADE} />
        <path d="M0,-304 L0,-200" stroke={OUT} strokeWidth={3} />
        {[-282, -252, -222].map((y) => <circle key={y} cx={0} cy={y} r={3.5} fill={accent} stroke={OUT} strokeWidth={1.5} />)}
        <path d="M-14,-304 Q0,-290 14,-304" stroke={OUT} strokeWidth={3} fill="none" />
        <path d="M-56,-130 Q0,-120 58,-130" stroke="rgba(255,255,255,0.25)" strokeWidth={3} fill="none" />
      </g>
    );
  }
  if (outfit === "dress") {
    return (
      <g>
        <path d="M-52,-292 Q0,-308 52,-292 L66,-60 Q0,-46 -66,-60 Z" fill={top} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
        <path d="M-50,-290 L52,-120 L60,-64 L40,-60 L-40,-190 Z" fill={accent} opacity={0.9} />
        <path d="M32,-297 L51,-292 L66,-60 Q50,-56 40,-56 Z" fill={SHADE} />
        <path d="M-66,-60 Q0,-46 66,-60" stroke={accent} strokeWidth={8} fill="none" />
      </g>
    );
  }
  if (outfit === "suit") {
    return (
      <g>
        <path d={T} fill={top} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
        <path d="M-15,-300 L15,-300 L0,-205 Z" fill="#f6f6f8" stroke={OUT} strokeWidth={2.5} />
        <path d="M-5,-298 L5,-298 L9,-232 L0,-208 L-9,-232 Z" fill={accent} stroke={OUT} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M-16,-300 L-34,-296 L-8,-196 L-2,-206 Z" fill="rgba(255,255,255,0.12)" stroke={OUT} strokeWidth={2.5} />
        <path d="M16,-300 L34,-296 L8,-196 L2,-206 Z" fill="rgba(0,0,0,0.12)" stroke={OUT} strokeWidth={2.5} />
        <circle cx={10} cy={-186} r={3.5} fill="#e5c26a" stroke={OUT} strokeWidth={1.5} />
        <path d="M-40,-262 L-28,-262" stroke={accent} strokeWidth={4} />
        {strip}
      </g>
    );
  }
  if (outfit === "casual") {
    return (
      <g>
        <path d={T} fill={top} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
        <path d="M-17,-300 L17,-300 L14,-166 L-14,-166 Z" fill={shirt} stroke={OUT} strokeWidth={2.5} />
        <path d="M-17,-300 L-12,-166 M17,-300 L12,-166" stroke={accent} strokeWidth={3.5} />
        <path d="M-12,-298 Q0,-240 12,-298" stroke="#f2c230" strokeWidth={4.5} fill="none" />
        <circle cx={0} cy={-248} r={8} fill="#f2c230" stroke={OUT} strokeWidth={2} />
        <circle cx={-3} cy={-251} r={2.5} fill="#fff6c8" />
        <circle cx={-34} cy={-250} r={6} fill={accent} stroke={OUT} strokeWidth={1.5} />
        <path d="M-50,-170 Q0,-160 50,-170" stroke={accent} strokeWidth={6} fill="none" />
        {strip}
      </g>
    );
  }
  return (
    <g>
      <path d={T} fill={top} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      <path d="M-14,-302 L0,-280 L14,-302" fill={skin} stroke={OUT} strokeWidth={2.5} />
      {strip}
    </g>
  );
}

function Face({ p, talk, t, seed, specs, skin, look, lookY, stache, beard }: {
  p: MP; talk: number; t: number; seed: number; specs: PersonProps["specs"]; skin: string; look: number; lookY: number; stache: boolean; beard: boolean;
}) {
  const ph = (t * 0.31 + seed * 0.37) % 1; // blink every ~3.2 s
  const blink = ph < 0.035 ? Math.sin((ph / 0.035) * Math.PI) : 0;
  const eyeOpen = p.eye * (1 - blink);
  const ry = Math.max(0.8, 10.5 * eyeOpen * (1 - p.lid * 0.55));
  const pr = Math.min(4.8, Math.max(1.2, ry - 0.8));
  const ox = look * 3;
  const oy = lookY * 2.5;
  const open = Math.max(p.open, talk);
  const w = 15 * p.w;
  const wob = p.tears > 0.7 ? Math.sin(t * 22) * 1.6 : 0;
  const mouthStroke = "#4a1426";
  let mouth: React.ReactNode;
  if (open > 0.05) {
    const lower = open * 24 + Math.max(0, p.smile) * 0.4;
    mouth = (
      <g>
        <path d={`M${-w},${-1} Q0,${-3 + p.smile * 0.3} ${w},${-1} Q0,${lower + 4} ${-w},${-1} Z`} fill="#5b1327" stroke={OUT} strokeWidth={2.8} strokeLinejoin="round" />
        {open > 0.3 && <ellipse cx={0} cy={lower * 0.62} rx={w * 0.5} ry={Math.max(1.5, open * 4.5)} fill="#e0607a" />}
        {open > 0.45 && p.smile > 8 && <path d={`M${-w + 3},${0} Q0,${-2 + p.smile * 0.3} ${w - 3},${0} L${w - 4},${5} Q0,${3} ${-w + 4},${5} Z`} fill="#fff" />}
      </g>
    );
  } else {
    mouth = (
      <path
        d={`M${-w},${p.asym * 4 + wob} Q${p.asym * 4},${p.smile * 1.5 + wob} ${w},${-p.asym * 6}`}
        stroke={mouthStroke} strokeWidth={3.4} fill="none" strokeLinecap="round"
      />
    );
  }
  const eyeShape = (cx: number, side: number) => {
    if (p.eye < 0.2 && p.smile > 8) {
      return <path d={`M${cx - 9},2 Q${cx},-9 ${cx + 9},2`} stroke={OUT} strokeWidth={3.6} fill="none" strokeLinecap="round" />;
    }
    return (
      <g>
        <ellipse cx={cx} cy={-4} rx={9.5} ry={ry} fill="#fff" stroke={OUT} strokeWidth={2.4} />
        <circle cx={cx + ox} cy={-4 + oy} r={pr} fill="#2a1a14" />
        <circle cx={cx + ox - 1.5} cy={-4 + oy - 1.6} r={1.5} fill="#fff" />
        {p.lid > 0.05 && <path d={`M${cx - 10.5},${-4 - ry * 0.3} Q${cx},${-4 - ry - 3} ${cx + 10.5},${-4 - ry * 0.3}`} stroke={OUT} strokeWidth={4} fill="none" strokeLinecap="round" />}
        {side === 0 && null}
      </g>
    );
  };
  const brow = (cx: number, y: number, a: number, side: 1 | -1) => (
    <path d={`M${cx - 11},${y} Q${cx},${y - 3} ${cx + 11},${y}`} transform={`rotate(${side * a} ${cx} ${y})`} stroke="#2a1a14" strokeWidth={4.6} fill="none" strokeLinecap="round" />
  );
  const hasSun = specs === "sun";
  return (
    <g>
      {!hasSun && eyeShape(-17, 0)}
      {!hasSun && eyeShape(17, 1)}
      {brow(-17, p.bly + 7, p.bla, 1)}
      {brow(17, p.bry + 7, p.bra, -1)}
      <path d="M-1,2 Q7,14 -1,17" stroke="rgba(90,35,20,0.6)" strokeWidth={2.8} fill="none" strokeLinecap="round" />
      {stache && <path d="M-17,19 Q-8,12 0,17 Q8,12 17,19 Q8,23 0,20 Q-8,23 -17,19 Z" fill="#cfcfd6" stroke={OUT} strokeWidth={2} />}
      {beard && <path d="M-36,2 Q-34,44 0,50 Q34,44 36,2 Q28,26 0,28 Q-28,26 -36,2 Z" fill="#2a1a14" stroke={OUT} strokeWidth={2.5} />}
      <g transform="translate(0,31)">{mouth}</g>
      {p.tears > 0.05 && (
        <g>
          {[-1, 1].map((sd) => {
            const k = (t * 0.9 + seed * 0.2 + (sd > 0 ? 0.4 : 0)) % 1;
            return (
              <g key={sd}>
                <path d={`M${sd * 19},4 Q${sd * 24},${14 + k * 20} ${sd * 21},${30 + k * 18}`} stroke="#8fd3ff" strokeWidth={4.5 * p.tears} fill="none" strokeLinecap="round" opacity={0.85} />
                <ellipse cx={sd * 21} cy={34 + k * 22} rx={3.2} ry={5} fill="#aee2ff" stroke={OUT} strokeWidth={1.2} opacity={clamp(1.6 - k * 1.5)} />
              </g>
            );
          })}
        </g>
      )}
      {p.sweat > 0.05 && (
        <g>
          {[0, 1, 2].map((i) => {
            const k = (t * 0.7 + i * 0.33 + seed * 0.1) % 1;
            const bx = [-40, 42, 30][i];
            return <path key={i} d="M0,-9 Q7,2 0,8 Q-7,2 0,-9 Z" transform={`translate(${bx},${-26 + k * 38})`} fill="#a9defc" stroke={OUT} strokeWidth={1.8} opacity={clamp(1.5 - k * 1.3)} />;
          })}
        </g>
      )}
      {hasSun && (
        <g>
          <path d="M-33,-13 h29 v10 q0,14 -12,14 h-6 q-11,0 -11,-12 z" fill="#0e1424" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
          <path d="M4,-13 h29 v10 q0,14 -12,14 h-6 q-11,0 -11,-12 z" fill="#0e1424" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
          <path d="M-4,-8 Q0,-12 4,-8" stroke={OUT} strokeWidth={3} fill="none" />
          <path d="M-29,-9 l12,0 l-7,15 l-5,0 Z" fill="rgba(255,255,255,0.45)" />
          <path d="M8,-9 l12,0 l-7,15 l-5,0 Z" fill="rgba(255,255,255,0.45)" />
          <path d="M-33,-8 L-44,-10 M33,-8 L44,-10" stroke={OUT} strokeWidth={3} />
        </g>
      )}
      {specs === "round" && (
        <g fill="rgba(190,225,255,0.2)" stroke="#2b2b34" strokeWidth={3.2}>
          <circle cx={-17} cy={-4} r={15} />
          <circle cx={17} cy={-4} r={15} />
          <path d="M-2,-5 Q0,-8 2,-5" fill="none" />
          <path d="M-32,-5 L-44,-8 M32,-5 L44,-8" fill="none" />
          <path d="M-26,-12 L-18,-12" stroke="rgba(255,255,255,0.7)" strokeWidth={2.5} />
        </g>
      )}
      {skin === "" && null}
    </g>
  );
}

export function Person(props: PersonProps) {
  const {
    x = 0, y = 0, s = 1, flip = false,
    skin = "#e8b48c", hair = "short", hairColor = "#1d1620",
    outfit = "shirt", top = "#4a7bd0", accent = "#d94f4f", pants = "#2f3559", shoes = "#3a2a2a",
    specs = null, beard = false, stache = false,
    mood = "neutral", mood2, mix = 0, talk = 0,
    t, seed = 1,
    armL = [6, 4], armR = [6, 4],
    holdL, holdR, front,
    walk, walkAmp = 1, bob = 0, lean = 0, look = 0, lookY = 0, tilt = 0,
    upper = false, opacity = 1,
  } = props;
  const p = mp(mood, mood2, mix);
  const breath = Math.sin(t * 2.2 + seed * 1.7);
  let by = bob + breath * 1.8;
  let sway = lean;
  let liftL = 0;
  let liftR = 0;
  if (walk !== undefined) {
    const sn = Math.sin(walk);
    liftL = Math.max(0, sn) * 20 * walkAmp;
    liftR = Math.max(0, -sn) * 20 * walkAmp;
    by += -Math.abs(sn) * 9 * walkAmp;
    sway += sn * 2.4 * walkAmp;
  }
  const long = outfit === "suit" || outfit === "casual" || outfit === "panjabi" || outfit === "dress";
  const shirtColor = outfit === "casual" ? "#f4efe6" : top;
  const sleeve = top;
  const hs = Math.sin(t * 2.2 + seed) * 1.2;
  const sunUp = specs === "sunUp";
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={opacity}>
      {!upper && (
        <g>
          <Leg x={-23} lift={liftL} pants={outfit === "panjabi" || outfit === "dress" ? "#efe9dc" : pants} shoes={shoes} long={long} />
          <Leg x={23} lift={liftR} pants={outfit === "panjabi" || outfit === "dress" ? "#efe9dc" : pants} shoes={shoes} long={long} />
        </g>
      )}
      <g transform={`translate(0,${by}) rotate(${sway} 0 -170)`}>
        <Arm side="L" pose={armL} sleeve={sleeve} skin={skin} long={long} pass="o" />
        <Arm side="R" pose={armR} sleeve={sleeve} skin={skin} long={long} pass="o" />
        <Torso outfit={outfit} top={top} accent={accent} skin={skin} shirt={shirtColor} />
        <Arm side="L" pose={armL} sleeve={sleeve} skin={skin} long={long} hold={holdL} pass="f" />
        <Arm side="R" pose={armR} sleeve={sleeve} skin={skin} long={long} hold={holdR} pass="f" />
        {front}
        <g transform={`translate(0,${hs}) rotate(${tilt} 0 -305)`}>
          <Hair kind={hair} color={hairColor} front={false} />
          <rect x={-13} y={-312} width={26} height={26} rx={8} fill={skin} stroke={OUT} strokeWidth={3.5} />
          <rect x={4} y={-312} width={9} height={26} rx={4} fill={SHADE} />
          <ellipse cx={-44} cy={-342} rx={8} ry={12} fill={skin} stroke={OUT} strokeWidth={3} />
          <ellipse cx={44} cy={-342} rx={8} ry={12} fill={skin} stroke={OUT} strokeWidth={3} />
          <ellipse cx={0} cy={-345} rx={45} ry={51} fill={skin} stroke={OUT} strokeWidth={4} />
          <path d="M22,-390 Q50,-370 44,-330 Q36,-296 4,-296 Q34,-320 34,-352 Q34,-376 22,-390 Z" fill={SHADE} />
          <g transform={`translate(${look * 5},-345)`}>
            <Face p={p} talk={talk} t={t} seed={seed} specs={specs} skin={skin} look={look} lookY={lookY} stache={stache} beard={beard} />
          </g>
          <Hair kind={hair} color={hairColor} front />
          {sunUp && (
            <g transform="translate(0,-396)">
              <path d="M-30,0 h26 v8 q0,10 -9,10 h-8 q-9,0 -9,-9 z M4,0 h26 v8 q0,10 -9,10 h-8 q-9,0 -9,-9 z" fill="#0e1424" stroke={OUT} strokeWidth={2.8} />
              <path d="M-26,3 l10,0 l-5,10 l-4,0 Z" fill="rgba(255,255,255,0.4)" />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}
