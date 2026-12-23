import type { Emotion, GestureName, Kind } from "@/lib/anim";
import { clamp, lerp } from "@/lib/anim";

type Pal = {
  skin: string; skinSh: string; hair: string; hairSh: string; iris: string;
  sleeve: string; sleeveSh: string; fore: string; glove: string;
  pants: string; shoes: string; torso: string; torsoSh: string;
  cloak?: string; cloakSh?: string; metal?: boolean;
};

export const PAL: Record<Kind, Pal> = {
  peter: {
    skin: "#e8b08a", skinSh: "#c98d64", hair: "#4a2c18", hairSh: "#2e1a0e", iris: "#3a2418",
    sleeve: "#c22430", sleeveSh: "#8f1622", fore: "#c22430", glove: "#c22430",
    pants: "#1e3a8c", shoes: "#c22430", torso: "#c22430", torsoSh: "#8f1622",
  },
  doom: {
    skin: "#b57a52", skinSh: "#936040", hair: "#16101a", hairSh: "#0a070d", iris: "#0a0a0a",
    sleeve: "#1d4a2e", sleeveSh: "#12331e", fore: "#9aa3ad", glove: "#7d868f",
    pants: "#24313a", shoes: "#7d868f", torso: "#9aa3ad", torsoSh: "#6e777f",
    cloak: "#1d4a2e", cloakSh: "#12331e", metal: true,
  },
  tony: {
    skin: "#b57a52", skinSh: "#936040", hair: "#16101a", hairSh: "#0a070d", iris: "#4a2c18",
    sleeve: "#2a2733", sleeveSh: "#1b1922", fore: "#2a2733", glove: "#b57a52",
    pants: "#2c3f6b", shoes: "#e8e2d0", torso: "#2a2733", torsoSh: "#1b1922",
  },
  strange: {
    skin: "#e2b08a", skinSh: "#c08c66", hair: "#3a3f4a", hairSh: "#23262e", iris: "#2c5a7a",
    sleeve: "#8c1f3a", sleeveSh: "#681529", fore: "#8c1f3a", glove: "#e2b08a",
    pants: "#8c1f3a", shoes: "#2b3a8c", torso: "#8c1f3a", torsoSh: "#681529",
    cloak: "#8c1f3a", cloakSh: "#681529",
  },
};

export type ActorState = {
  emo: Emotion;
  look: "L" | "R" | "up" | "down" | "cam";
  head: "up" | "down" | "back" | "tilt" | "shake" | "none";
  g: GestureName;
  gAmt: number;
  side: "L" | "R";
  maskOn: boolean;
  maskAmt: number; // 0 = খোলা, 1 = পুরো মুখোশ
  blink: number;
  talk: number;
  dx: number;
  tornMask?: boolean;
};

const INK = "#0d0e14";

// দুই-হাড়ের হাত: shoulder → elbow → hand (IK)
function twoBone(sx: number, sy: number, tx: number, ty: number, l1: number, l2: number, flip: number) {
  let dx = tx - sx, dy = ty - sy;
  let d = Math.hypot(dx, dy);
  const maxD = l1 + l2 - 1.5;
  if (d > maxD) { const k = maxD / d; dx *= k; dy *= k; d = maxD; }
  if (d < 1) d = 1;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d, uy = dy / d;
  const ex = sx + ux * a - uy * h * flip;
  const ey = sy + uy * a + ux * h * flip;
  return { ex, ey, hx: sx + dx, hy: sy + dy };
}

// গেস্চার → হাতের টার্গেট (shoulder-এর সাপেক্ষে)
const HAND: Record<GestureName, { L: [number, number]; R: [number, number] }> = {
  none: { L: [-34, 196], R: [34, 196] },
  raiseArms: { L: [-96, -158], R: [96, -158] },
  point: { L: [-214, -48], R: [214, -48] },
  stop: { L: [-104, -96], R: [104, -96] },
  plead: { L: [-38, -24], R: [38, -24] },
  heart: { L: [-38, 196], R: [-6, 4] },
  fist: { L: [-38, 196], R: [-4, -46] },
  openPalms: { L: [-150, -66], R: [150, -66] },
  switch: { L: [-40, 196], R: [26, 132] },
  maskUp: { L: [-38, 196], R: [46, -46] },
  maskOff: { L: [-38, 196], R: [46, -46] },
  freeze: { L: [-74, 168], R: [74, 168] },
  gasp: { L: [-96, -128], R: [96, -128] },
  aim: { L: [-120, -80], R: [230, -30] },
};

const LOOK_D = {
  L: [-5, 0.5], R: [5, 0.5], up: [0, -5], down: [0, 5], cam: [0, 0],
} as const;

export default function Character({
  kind, st, t, kneel = false, stPast,
}: { kind: Kind; st: ActorState; t: number; kneel?: boolean; stPast?: ActorState }) {
  const p = PAL[kind];
  const breathe = Math.sin(t * 2.1 + (kind === "peter" ? 1 : 0)) * 1.6;
  const crouch = kneel ? 1 : 0;

  // ── হেড পোজ (৯০ms ল্যাগ — ফলো-থ্রু/ওভারল্যাপ)
  const rotOf = (x: ActorState) =>
    x.head === "tilt" ? 7 : x.head === "down" ? 3 : x.head === "back" ? -5 : 0;
  const dyOf = (x: ActorState) =>
    x.head === "down" ? 10 : x.head === "up" ? -8 : x.head === "back" ? 6 : 0;
  const headRot = lerp(rotOf(stPast ?? st), rotOf(st), 0.62);
  const headDY = lerp(dyOf(stPast ?? st), dyOf(st), 0.62);
  const headDX = st.head === "shake" ? Math.sin(t * 9) * 7 : 0;

  // ── হাত
  const amt = clamp(st.gAmt);
  const base = HAND.none;
  const tgt = HAND[st.g];
  const handL: [number, number] = [
    lerp(base.L[0], st.side === "L" ? tgt.L[0] * 1.06 : tgt.L[0], amt),
    lerp(base.L[1], st.side === "L" ? tgt.L[1] * 1.06 : tgt.L[1], amt),
  ];
  const handR: [number, number] = [
    lerp(base.R[0], st.side === "R" ? tgt.R[0] * 1.06 : tgt.R[0], amt),
    lerp(base.R[1], st.side === "R" ? tgt.R[1] * 1.06 : tgt.R[1], amt),
  ];
  const shY = -388 + breathe + crouch * 96;
  const shX = 54;
  const armL = twoBone(-shX, shY, -shX + handL[0], shY + handL[1], 84, 78, -1);
  const armR = twoBone(shX, shY, shX + handR[0], shY + handR[1], 84, 78, 1);

  const hipY = -244 + breathe * 0.6 + crouch * 74;
  const eye = LOOK_D[st.look];
  const lid = st.blink; // 0 = খোলা, 1 = বন্ধ

  // মুখ
  const cry = st.emo === "cry";
  const happy = st.emo === "happy";
  const shock = st.emo === "shocked";
  const fear = st.emo === "fear";
  const cold = st.emo === "cold" || st.emo === "none";

  const mouthOpen = clamp(st.talk) * (0.55 + 0.45 * Math.abs(Math.sin(t * 13.5)));
  const mouthW = happy ? 26 : cold ? 18 : 15;
  const browTilt = cry || fear ? 10 : happy ? -4 : shock ? -9 : cold ? 5 : 3;

  return (
    <g>
      {/* ছায়া */}
      <ellipse cx={0} cy={2} rx={104} ry={18} fill="#05060a" opacity={0.55} />

      {/* পেছনের হাত */}
      <Arm p={p} a={armL} side={-1} back shY={shY} />

      {/* পা */}
      {kneel ? (
        <g>
          <path d={`M -34 ${hipY} L -74 ${-78} L -96 -30 L -70 0`} fill="none" stroke={INK} strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M -34 ${hipY} L -74 ${-78} L -96 -30 L -70 0`} fill="none" stroke={p.pants} strokeWidth={32} strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M 30 ${hipY} L 66 ${-74} L 44 -34 L 74 -6`} fill="none" stroke={INK} strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M 30 ${hipY} L 66 ${-74} L 44 -34 L 74 -6`} fill="none" stroke={p.pants} strokeWidth={32} strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx={-66} cy={-4} rx={34} ry={16} fill={p.shoes} stroke={INK} strokeWidth={4} />
          <ellipse cx={64} cy={-8} rx={32} ry={15} fill={p.shoes} stroke={INK} strokeWidth={4} />
        </g>
      ) : (
        <g>
          {[-1, 1].map((s) => (
            <g key={s}>
              <path d={`M ${s * 34} ${hipY} L ${s * 40} ${-128} L ${s * 44} -14`} fill="none" stroke={INK} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M ${s * 34} ${hipY} L ${s * 40} ${-128} L ${s * 44} -14`} fill="none" stroke={p.pants} strokeWidth={38} strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M ${s * 34} ${hipY} L ${s * 40} ${-128} L ${s * 44} -14`} fill="none" stroke="#000" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" opacity={0.18} transform={`translate(${s * 8} 0)`} />
              <ellipse cx={s * 48} cy={-8} rx={36} ry={17} fill={p.shoes} stroke={INK} strokeWidth={4} />
            </g>
          ))}
        </g>
      )}

      {/* পিঠের আলখাল্লা */}
      {p.cloak && (() => {
        const sw = Math.sin(t * 1.7) * 7;
        const sw2 = Math.sin(t * 1.7 + 1.2) * 9;
        return (
          <path
            d={`M -58 ${shY - 6} L 58 ${shY - 6} L ${84 + sw} ${hipY + 66} Q 0 ${hipY + 88} ${-84 + sw2} ${hipY + 66} Z`}
            fill={p.cloakSh}
            opacity={0.97}
          />
        );
      })()}

      {/* টরসো */}
      <path
        d={`M -56 ${shY - 4} Q 0 ${shY - 22} 56 ${shY - 4} L 44 ${hipY + 12} Q 0 ${hipY + 26} -44 ${hipY + 12} Z`}
        fill={p.torso}
        stroke={INK}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <path
        d={`M 12 ${shY - 12} L 56 ${shY - 4} L 44 ${hipY + 12} Q 26 ${hipY + 20} 12 ${hipY + 22} Z`}
        fill={p.torsoSh}
        opacity={0.75}
      />
      {p.cloak && (
        <path d={`M -56 ${shY - 8} L -18 ${shY - 16} L -14 ${hipY + 6} L -40 ${hipY + 16} Z`} fill={p.cloak} opacity={0.9} />
      )}
      {/* রিম লাইট */}
      <path
        d={`M -54 ${shY + 2} Q -46 ${(shY + hipY) / 2} -42 ${hipY + 10}`}
        fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={0.14}
      />

      {/* বুকে arc reactor (ডুম / টনি) */}
      {(kind === "doom" || kind === "tony") && (
        <g>
          <circle cx={0} cy={-300 + crouch * 96 + breathe} r={52} fill="#bfe9ff" opacity={0.16 + 0.08 * Math.sin(t * 3)} />
          <circle cx={0} cy={-300 + crouch * 96 + breathe} r={30} fill="#dff4ff" opacity={0.3 + 0.12 * Math.sin(t * 3)} />
          <circle cx={0} cy={-300 + crouch * 96 + breathe} r={19} fill="#eaf7ff" stroke="#7fc4e8" strokeWidth={4} />
          <circle cx={0} cy={-300 + crouch * 96 + breathe} r={7} fill="#ffffff" />
        </g>
      )}

      {/* গলা */}
      <rect x={-13} y={-424 + crouch * 96} width={26} height={30} rx={9} fill={p.skinSh} />

      {/* মাথা */}
      <g transform={`translate(${headDX} ${-470 + crouch * 96 + headDY + breathe * 0.5}) rotate(${headRot})`}>
        {/* হুড / আলখাল্লা */}

        {/* কান-মাথা */}
        <circle r={64} fill={p.skin} stroke={INK} strokeWidth={5} />
        <path d="M 10 -63 A 64 64 0 0 1 10 63 Z" fill={p.skinSh} opacity={0.28} />
        <path d="M -58 -26 A 64 64 0 0 1 -22 -58" fill="none" stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={0.22} />
        {st.maskAmt < 0.5 && (
          <path d="M -62 -14 Q -58 -74 0 -78 Q 58 -74 62 -14 Q 34 -46 0 -44 Q -34 -46 -62 -14 Z" fill={p.hair} />
        )}
        {/* চুলের হাইলাইট */}
        {st.maskAmt < 0.5 && (
          <path d="M -40 -58 Q -8 -74 26 -62" fill="none" stroke={kind === "strange" ? "#8c94a2" : "#3a3038"} strokeWidth={5} strokeLinecap="round" opacity={0.5} />
        )}

        {st.tornMask && (
          <g>
            <path d="M -66 -40 Q -40 -70 0 -58 L -4 -26 L 6 -4 L -8 30 L -34 46 L -58 18 Z" fill="#c22430" stroke={INK} strokeWidth={4} opacity={0.96} />
            <path d="M 0 -58 L -4 -26 L 6 -4 L -8 30" fill="none" stroke={INK} strokeWidth={4} />
            <path d="M -48 -30 Q -30 -32 -24 -14" stroke="#fbfdff" strokeWidth={5} fill="none" opacity={0.65} />
            <circle cx={-30} cy={-24} r={5} fill="#fbfdff" opacity={0.5} />
          </g>
        )}
        {st.maskAmt > 0.5 ? (
          // ── লোহার মুখোশ (পুরো মুখ ঢাকা)
          <g>
            {/* হুড */}
            <path d="M -80 26 Q -92 -70 -44 -96 Q 0 -116 44 -96 Q 92 -70 80 26 L 56 34 Q 52 -34 0 -44 Q -52 -34 -56 34 Z"
              fill="#12331e" stroke="#0a1e13" strokeWidth={5} strokeLinejoin="round" />
            <path d="M -80 26 Q -86 -46 -56 -80 Q -30 -70 -40 -20 L -56 34 Z" fill="#1d4a2e" opacity={0.7} />
            {/* মুখোশ */}
            <path d="M -68 -32 Q -64 30 -37 55 Q -18 76 0 76 Q 18 76 37 55 Q 64 30 68 -32 Q 36 -68 0 -68 Q -36 -68 -68 -32 Z"
              fill="#9aa3ad" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <path d="M 14 -64 Q 50 -58 68 -32 Q 64 30 37 55 Q 21 68 8 72 Q 24 22 14 -64 Z" fill="#7d868f" opacity={0.75} />
            <path d="M -34 -50 Q 0 -58 34 -50" fill="none" stroke="#69909f" strokeWidth={4} opacity={0.45} />
            {/* চোখের ফাঁক */}
            <path d="M -46 -14 L -14 -10 L -14 2 L -46 -2 Z" fill="#080c0a" stroke="#4a535c" strokeWidth={3} />
            <path d="M 46 -14 L 14 -10 L 14 2 L 46 -2 Z" fill="#080c0a" stroke="#4a535c" strokeWidth={3} />
            <ellipse cx={-30} cy={-6} rx={9} ry={4} fill="#8bffc4" opacity={0.85 + 0.15 * Math.sin(t * 4)} />
            <ellipse cx={30} cy={-6} rx={9} ry={4} fill="#8bffc4" opacity={0.85 + 0.15 * Math.sin(t * 4)} />
            {/* মুখ */}
            <path d="M -19 33 L 19 33" fill="none" stroke="#4a535c" strokeWidth={5} strokeLinecap="round" />
            <path d="M -30 44 Q 0 52 30 44" fill="none" stroke="#5c656e" strokeWidth={3} opacity={0.6} />
            <path d="M 0 -22 L 0 16" stroke="#7d868f" strokeWidth={4} opacity={0.6} />
            {[[-48, -30], [48, -30], [-52, 6], [52, 6], [-30, 46], [30, 46]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={3.6} fill="#5c656e" />
            ))}
          </g>
        ) : (
          // ── খোলা মুখ
          <g>
            {/* ভুরু */}
            <path d={`M -40 -30 L -12 ${-30 - browTilt * 0.6}`} stroke={p.hairSh} strokeWidth={8} strokeLinecap="round" />
            <path d={`M 40 -30 L 12 ${-30 - browTilt * 0.6}`} stroke={p.hairSh} strokeWidth={8} strokeLinecap="round" />
            {/* চোখ */}
            {[-24, 24].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy={-6} rx={16} ry={shock || fear ? 18 : 15} fill="#fbfdff" stroke={INK} strokeWidth={3.5} />
                <circle cx={x + eye[0] * (shock ? 0.7 : 1)} cy={-6 + eye[1] * (shock ? 0.7 : 1)} r={shock ? 5.5 : 8.2} fill={p.iris} />
                <circle cx={x + eye[0] * (shock ? 0.7 : 1)} cy={-6 + eye[1] * (shock ? 0.7 : 1)} r={4.2} fill="#0b0708" opacity={0.85} />
                <circle cx={x + eye[0] - 2.5} cy={-9 + eye[1]} r={2.4} fill="#ffffff" opacity={0.9} />
                {lid > 0.5 && <rect x={x - 17} y={-6 - 16 + lid * 0.1} width={34} height={16} fill={p.skin} />}
              </g>
            ))}
            {/* চোখের জল */}
            {cry && (
              <>
                <path d="M -30 14 Q -34 40 -28 62" stroke="#8fd3ff" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.95} />
                <path d="M 30 14 Q 34 40 28 62" stroke="#8fd3ff" strokeWidth={7} strokeLinecap="round" fill="none" opacity={0.95} />
                <circle cx={-28} cy={70} r={7} fill="#8fd3ff" />
              </>
            )}
            {/* মুখ */}
            {mouthOpen > 0.08 ? (
              <g>
                <ellipse cx={0} cy={32} rx={mouthW * 0.52} ry={8 + mouthOpen * 9} fill="#3a1418" stroke={INK} strokeWidth={3} />
                <ellipse cx={0} cy={36 + mouthOpen * 5} rx={mouthW * 0.3} ry={3 + mouthOpen * 3} fill="#c2606a" opacity={0.85} />
                <path d={`M ${-mouthW * 0.5} ${30} L ${mouthW * 0.5} ${30}`} stroke="#fbfdff" strokeWidth={3} opacity={0.55} />
              </g>
            ) : (
              <path
                d={happy ? "M -16 30 Q 0 46 16 30" : cry ? "M -14 34 Q 0 24 14 34" : "M -12 33 L 12 33"}
                fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round"
              />
            )}
            {/* চোখের ছায়া */}
            <ellipse cx={0} cy={52} rx={30} ry={9} fill={p.skinSh} opacity={0.45} />
          </g>
        )}
      </g>

      {/* সামনের হাত (মাথার ওপরে, যাতে মুখ ঢাকতে পারে) */}
      <Arm p={p} a={armR} side={1} shY={shY} />
    </g>
  );
}

function Arm({
  p, a, side, back = false, shY,
}: {
  p: Pal;
  a: { ex: number; ey: number; hx: number; hy: number };
  side: -1 | 1;
  back?: boolean;
  shY: number;
}) {
  const skinOut = p.fore === p.skin ? p.sleeve : p.fore;
  return (
    <g opacity={back ? 0.92 : 1}>
      <path d={`M ${side * 54} ${shY} L ${a.ex} ${a.ey}`} stroke={INK} strokeWidth={40} strokeLinecap="round" />
      <path d={`M ${side * 54} ${shY} L ${a.ex} ${a.ey}`} stroke={back ? p.sleeveSh : p.sleeve} strokeWidth={31} strokeLinecap="round" />
      <path d={`M ${a.ex} ${a.ey} L ${a.hx} ${a.hy}`} stroke={INK} strokeWidth={34} strokeLinecap="round" />
      <path d={`M ${a.ex} ${a.ey} L ${a.hx} ${a.hy}`} stroke={skinOut} strokeWidth={26} strokeLinecap="round" />
      <circle cx={a.hx} cy={a.hy} r={19} fill={p.glove} stroke={INK} strokeWidth={4} />
    </g>
  );
}
