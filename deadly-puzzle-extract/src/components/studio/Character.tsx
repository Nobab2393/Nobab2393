"use client";

import { useId } from "react";
import { ArifFrame, EMOTIONS, Emotion, HandShape, VISEME_SHAPE, Viseme } from "@/lib/studio/engine";

// ── Arif's fixed palette (same in every scene & episode) ──────
export const PAL = {
  OUT: "#17120f",
  SKIN: "#d29a6c",
  SKIN_SH: "#b07448",
  HAIR: "#1d1c28",
  HAIR_SH: "#0b0b12",
  HAIR_HI: "#3a3956",
  JACKET: "#e0662b",
  JACKET_SH: "#a9441a",
  TEE: "#ece6d4",
  TEE_SH: "#bfb8a3",
  PANTS: "#2f3a5e",
  PANTS_SH: "#1e2644",
  SHOE: "#f1f1f1",
  SHOE_SH: "#bfc3cf",
};
const { OUT, SKIN, SKIN_SH, HAIR, HAIR_SH, HAIR_HI, JACKET, JACKET_SH, TEE, TEE_SH, PANTS, PANTS_SH, SHOE, SHOE_SH } = PAL;

const UPPER = 128;
const FORE = 122;
const SHOULDER_X = 80;
const SHOULDER_Y = -352;

function solveArm(sx: number, sy: number, tx: number, ty: number, side: 1 | -1) {
  const dx = tx - sx;
  const dy = ty - sy;
  const raw = Math.hypot(dx, dy) || 1;
  const d = Math.min(raw, UPPER + FORE - 6);
  const ux = dx / raw;
  const uy = dy / raw;
  const a = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
  const hx = sx + ux * d;
  const hy = sy + uy * d;
  const c1 = { x: sx + ux * a - uy * h, y: sy + uy * a + ux * h };
  const c2 = { x: sx + ux * a + uy * h, y: sy + uy * a - ux * h };
  const score = (c: { x: number; y: number }) => (c.x - sx) * side * 0.7 + (c.y - sy);
  const e = score(c1) > score(c2) ? c1 : c2;
  return { s: { x: sx, y: sy }, e, h: { x: hx, y: hy } };
}

function Hand({ shape }: { shape: HandShape }) {
  const sw = 4.5;
  switch (shape) {
    case "open":
      return (
        <g stroke={OUT} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
          {[-26, -9, 9, 26].map((a, i) => (
            <rect key={i} x={-4.5} y={-44} width={9} height={26} rx={4.5} fill={SKIN} transform={`rotate(${a} 0 -14)`} />
          ))}
          <ellipse cx={-17} cy={-14} rx={6} ry={12} fill={SKIN} transform="rotate(-38 -17 -14)" />
          <ellipse cx={0} cy={-10} rx={18} ry={19} fill={SKIN} />
          <path d="M 8 -2 Q 17 -10 11 -24" fill="none" stroke={SKIN_SH} strokeWidth={6} />
        </g>
      );
    case "point":
      return (
        <g stroke={OUT} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
          <rect x={-5} y={-48} width={10} height={36} rx={5} fill={SKIN} />
          <circle cx={0} cy={-8} r={17} fill={SKIN} />
          <path d="M -12 -2 L 12 -2 M -11 5 L 11 5" fill="none" strokeWidth={3} />
          <ellipse cx={-15} cy={-12} rx={5.5} ry={10} fill={SKIN} transform="rotate(-25 -15 -12)" />
        </g>
      );
    case "fist":
      return (
        <g stroke={OUT} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
          <circle cx={0} cy={-10} r={18} fill={SKIN} />
          <path d="M -14 -20 L 14 -20 M -15 -12 L 15 -12 M -13 -4 L 13 -4" fill="none" strokeWidth={3} />
          <path d="M 10 0 Q 20 -8 12 -22" fill="none" stroke={SKIN_SH} strokeWidth={5} />
        </g>
      );
    default:
      return (
        <g stroke={OUT} strokeWidth={sw} strokeLinejoin="round" strokeLinecap="round">
          <ellipse cx={0} cy={-9} rx={15} ry={18} fill={SKIN} />
          <path d="M -9 -20 Q 0 -14 9 -20 M -10 -10 Q 0 -4 10 -10" fill="none" strokeWidth={3} />
          <ellipse cx={-13} cy={-8} rx={5} ry={10} fill={SKIN} transform="rotate(-18 -13 -8)" />
        </g>
      );
  }
}

function Arm({ sx, sy, tx, ty, side, shape }: { sx: number; sy: number; tx: number; ty: number; side: 1 | -1; shape: HandShape }) {
  const { s, e, h } = solveArm(sx, sy, tx, ty, side);
  const poly = `M ${s.x} ${s.y} L ${e.x} ${e.y} L ${h.x} ${h.y}`;
  const ang = (Math.atan2(h.y - e.y, h.x - e.x) * 180) / Math.PI + 90;
  const ux = (h.x - e.x) / (Math.hypot(h.x - e.x, h.y - e.y) || 1);
  const uy = (h.y - e.y) / (Math.hypot(h.x - e.x, h.y - e.y) || 1);
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={poly} stroke={OUT} strokeWidth={46} />
      <path d={poly} stroke={JACKET} strokeWidth={36} />
      <path d={poly} stroke={JACKET_SH} strokeWidth={12} transform="translate(7 5)" />
      <circle cx={e.x} cy={e.y} r={4} fill="none" stroke={JACKET_SH} strokeWidth={3} opacity={0.6} />
      {/* cuff */}
      <path d={`M ${h.x - ux * 22} ${h.y - uy * 22} L ${h.x - ux * 12} ${h.y - uy * 12}`} stroke={OUT} strokeWidth={44} />
      <path d={`M ${h.x - ux * 21} ${h.y - uy * 21} L ${h.x - ux * 13} ${h.y - uy * 13}`} stroke={TEE} strokeWidth={34} />
      <g transform={`translate(${h.x} ${h.y}) rotate(${ang})`}>
        <Hand shape={shape} />
      </g>
    </g>
  );
}

function Leg({ hx, hy, fx, fy }: { hx: number; hy: number; fx: number; fy: number }) {
  const d = `M ${hx} ${hy} L ${fx} ${fy - 26}`;
  return (
    <g strokeLinecap="round" fill="none">
      <path d={d} stroke={OUT} strokeWidth={64} />
      <path d={d} stroke={PANTS} strokeWidth={54} />
      <path d={d} stroke={PANTS_SH} strokeWidth={15} transform="translate(11 0)" />
      <g transform={`translate(${fx} ${fy})`} strokeLinejoin="round">
        <path d="M -30 -34 Q -32 -10 -42 -5 Q -50 2 -40 6 L 42 6 Q 52 2 44 -6 Q 34 -14 28 -34 Z" fill={SHOE} stroke={OUT} strokeWidth={5} />
        <path d="M 8 -22 Q 20 -10 44 -4 L 44 3 L 14 3 Z" fill={SHOE_SH} />
        <path d="M -42 1 L 44 1" stroke={OUT} strokeWidth={8} />
        <path d="M -12 -24 L 12 -24 M -14 -16 L 14 -16" stroke={SHOE_SH} strokeWidth={3} />
      </g>
    </g>
  );
}

function Eye({ cx, f, uid, side }: { cx: number; f: ArifFrame; uid: string; side: 1 | -1 }) {
  const cy = -485;
  const ry = 24 * (1 + f.eye.wide * 0.22);
  const rx = 21 * (1 + f.eye.wide * 0.1);
  const close = side === -1 ? f.eye.closeL : f.eye.closeR;
  const edgeY = cy - ry + close * (ry * 2 + 6);
  const clip = `${uid}-eye${side}`;
  const slant = f.eye.slant * (cx < 0 ? 1 : -1);
  const ix = cx + f.eye.lookX * 8.5;
  const iy = cy + f.eye.lookY * 7;
  const sq = f.eye.squint * 15;
  const outlineOpacity = 1 - Math.max(0, (close - 0.78) / 0.22);
  return (
    <g>
      <clipPath id={clip}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <ellipse cx={cx} cy={cy} rx={rx + 2} ry={ry + 2} fill="#fbfaf4" />
        <path d={`M ${cx + 6} ${cy - ry} Q ${cx + rx} ${cy} ${cx + 6} ${cy + ry} L ${cx + rx + 3} ${cy + ry} L ${cx + rx + 3} ${cy - ry} Z`} fill="#e3dfd0" />
        <circle cx={ix} cy={iy} r={12.5} fill="#4a2c1a" stroke={OUT} strokeWidth={2.5} />
        <path d={`M ${ix - 12} ${iy + 2} Q ${ix} ${iy + 14} ${ix + 12} ${iy + 2} Q ${ix} ${iy + 8} ${ix - 12} ${iy + 2}`} fill="#2e1a0f" />
        <circle cx={ix} cy={iy} r={6 * f.eye.pupil} fill="#0a0705" />
        <circle cx={ix - 4} cy={iy - 5} r={3.4} fill="#fff" />
        {/* lid */}
        <g transform={`rotate(${slant} ${cx} ${cy})`}>
          <rect x={cx - 34} y={cy - ry - 34} width={68} height={edgeY - (cy - ry - 34)} fill={SKIN} />
          <rect x={cx - 34} y={edgeY - 7} width={68} height={7} fill={SKIN_SH} />
        </g>
        {/* lower lid (squint / smile) */}
        {sq > 0.5 && (
          <path d={`M ${cx - rx - 4} ${cy + ry + 4} L ${cx - rx - 4} ${cy + ry - sq + 4} Q ${cx} ${cy + ry - sq - 6} ${cx + rx + 4} ${cy + ry - sq + 4} L ${cx + rx + 4} ${cy + ry + 4} Z`} fill={SKIN} stroke={OUT} strokeWidth={3} />
        )}
      </g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={OUT} strokeWidth={4.5} opacity={outlineOpacity} />
      {/* lid line */}
      <g transform={`rotate(${slant} ${cx} ${cy})`}>
        <path
          d={`M ${cx - rx - 2} ${edgeY - 1} Q ${cx} ${edgeY + 2 + close * 7} ${cx + rx + 2} ${edgeY - 1}`}
          fill="none"
          stroke={OUT}
          strokeWidth={6}
          strokeLinecap="round"
          opacity={close > 0.04 ? 1 : 0.0}
        />
      </g>
      {close <= 0.04 && (
        <path d={`M ${cx - rx} ${cy - ry * 0.35} Q ${cx} ${cy - ry - 4} ${cx + rx} ${cy - ry * 0.35}`} fill="none" stroke={OUT} strokeWidth={6.5} strokeLinecap="round" transform={`rotate(${slant} ${cx} ${cy})`} />
      )}
    </g>
  );
}

function Brow({ cx, f }: { cx: number; f: ArifFrame }) {
  const left = cx < 0;
  const y = -521 + f.brow.y - (left ? f.brow.lExtra : f.brow.rExtra);
  const rot = f.brow.angle * (left ? 1 : -1);
  return (
    <g transform={`translate(${cx} ${y}) rotate(${rot})`}>
      <path d="M -22 4 Q 0 -6 22 4" fill="none" stroke={OUT} strokeWidth={12} strokeLinecap="round" />
      <path d="M -20 3 Q 0 -6 20 3" fill="none" stroke={HAIR} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}

function Mouth({ f, uid, t }: { f: ArifFrame; uid: string; t: number }) {
  const m = f.mouth;
  const jit = m.tremble * 1.8;
  const cyL = m.corner + Math.sin(t * 41) * jit;
  const cyR = m.corner + Math.cos(t * 37) * jit;
  const w = m.w;
  const h = m.h;
  const topY = m.mid - h * 0.3;
  const botY = m.mid + h * 0.95;
  const tc = (topY - (cyL + cyR) / 2) * 1.33 + (cyL + cyR) / 2;
  const bc = (botY - (cyL + cyR) / 2) * 1.33 + (cyL + cyR) / 2;
  const d = `M ${-w} ${cyL} C ${-w * 0.55} ${tc} ${w * 0.55} ${tc} ${w} ${cyR} C ${w * 0.6} ${bc} ${-w * 0.6} ${bc} ${-w} ${cyL} Z`;
  const open = h > 1.6;
  const clip = `${uid}-mouth`;
  return (
    <g transform={`translate(${m.shift} ${-428 + (h > 14 ? h * 0.06 : 0)})`}>
      {open && (
        <>
          <clipPath id={clip}>
            <path d={d} />
          </clipPath>
          <path d={d} fill="#4a1319" />
          <g clipPath={`url(#${clip})`}>
            {h > 5 && <rect x={-w * 0.8} y={topY - 3} width={w * 1.6} height={Math.min(8, h * 0.4) + 3} fill="#fff" />}
            {h > 11 && <ellipse cx={0} cy={botY - 2} rx={w * 0.55} ry={h * 0.32} fill="#d9606e" />}
          </g>
        </>
      )}
      <path d={d} fill="none" stroke={OUT} strokeWidth={4.8} strokeLinejoin="round" strokeLinecap="round" />
      {/* small cel shadow under lower lip */}
      {h < 3 && <path d={`M ${-w * 0.35} ${m.mid + 12} Q 0 ${m.mid + 17} ${w * 0.35} ${m.mid + 12}`} fill="none" stroke={SKIN_SH} strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
}

function Head({ f, uid, t }: { f: ArifFrame; uid: string; t: number }) {
  const turn = f.head.turn;
  const fx = turn * 11; // features slide when the head turns
  const hd = f.head;
  return (
    <g transform={`translate(${hd.dx} ${hd.dy}) translate(0 -392) rotate(${hd.rot}) scale(${hd.sc}) translate(0 392)`}>
      {/* neck */}
      <path d="M -20 -420 L -20 -376 Q 0 -362 20 -376 L 20 -420 Z" fill={SKIN} stroke={OUT} strokeWidth={5} strokeLinejoin="round" />
      <path d="M -20 -400 Q 0 -386 20 -400 L 20 -376 Q 0 -362 -20 -376 Z" fill={SKIN_SH} />
      {/* hair back */}
      <path d="M -98 -500 Q -108 -600 0 -606 Q 108 -600 98 -500 Q 98 -440 80 -430 L -80 -430 Q -98 -440 -98 -500 Z" fill={HAIR} stroke={OUT} strokeWidth={5} strokeLinejoin="round" />
      {/* ears */}
      <g stroke={OUT} strokeWidth={4.5}>
        <ellipse cx={-88 + fx * 0.4} cy={-476} rx={13} ry={20} fill={SKIN} />
        <ellipse cx={88 + fx * 0.4} cy={-476} rx={13} ry={20} fill={SKIN} />
      </g>
      <path d={`M ${-90 + fx * 0.4} -484 Q ${-84 + fx * 0.4} -476 ${-90 + fx * 0.4} -466`} fill="none" stroke={SKIN_SH} strokeWidth={4} />
      <path d={`M ${86 + fx * 0.4} -484 Q ${92 + fx * 0.4} -476 ${86 + fx * 0.4} -466`} fill="none" stroke={SKIN_SH} strokeWidth={4} />
      {/* face */}
      <path
        d="M -86 -505 Q -88 -420 -50 -392 Q 0 -370 50 -392 Q 88 -420 86 -505 Q 80 -582 0 -584 Q -80 -582 -86 -505 Z"
        fill={SKIN}
        stroke={OUT}
        strokeWidth={5.5}
        strokeLinejoin="round"
      />
      {/* ONE hard cel shadow on the face (light from upper-left) */}
      <path d="M 58 -540 Q 86 -500 82 -460 Q 78 -418 44 -394 Q 66 -440 60 -482 Q 58 -512 58 -540 Z" fill={SKIN_SH} />
      <g transform={`translate(${fx} 0)`}>
        {/* cheeks (happy blush) */}
        {f.blush > 0 && (
          <>
            <ellipse cx={-56} cy={-448} rx={14} ry={7} fill="#e8836b" opacity={0.75} />
            <ellipse cx={56} cy={-448} rx={14} ry={7} fill="#e8836b" opacity={0.75} />
          </>
        )}
        <Eye cx={-36} f={f} uid={uid} side={-1} />
        <Eye cx={36} f={f} uid={uid} side={1} />
        {/* nose */}
        <g transform={`translate(${turn * 4} 0)`}>
          <path d="M -3 -468 Q 8 -455 -2 -450" fill="none" stroke={OUT} strokeWidth={4} strokeLinecap="round" />
          <path d="M 6 -462 Q 12 -452 5 -447 L 2 -450 Z" fill={SKIN_SH} />
        </g>
        <Mouth f={f} uid={uid} t={t} />
      </g>
      {/* hair front (fringe) with hard cel shadow + highlight */}
      <g transform={`translate(${fx * 0.6} 0)`}>
        <path
          d="M -96 -508 Q -104 -604 0 -608 Q 104 -604 96 -508 Q 90 -540 72 -552 Q 66 -522 44 -544 Q 30 -516 8 -548 Q -6 -518 -26 -546 Q -44 -516 -62 -546 Q -80 -530 -96 -508 Z"
          fill={HAIR}
          stroke={OUT}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        <path d="M 30 -604 Q 92 -596 94 -524 Q 84 -544 72 -552 Q 66 -522 44 -544 Q 50 -576 30 -604 Z" fill={HAIR_SH} />
        <path d="M -70 -580 Q -46 -598 -14 -598 Q -42 -590 -58 -566 Z" fill={HAIR_HI} />
        <path d="M -8 -606 Q 6 -632 28 -622 Q 14 -618 12 -606 Z" fill={HAIR} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      </g>
      <g transform={`translate(${fx} 0)`}>
        <Brow cx={-36} f={f} />
        <Brow cx={36} f={f} />
      </g>
    </g>
  );
}

export function Arif({ f, t = 0 }: { f: ArifFrame; t?: number }) {
  const uid = useId().replace(/:/g, "");
  const hs = f.hipShift * 0.6;
  const b = f.breath;
  const sy = SHOULDER_Y - f.shoulderLift;
  const [lx, ly, lShape] = f.arms.l;
  const [rx, ry, rShape] = f.arms.r;
  const upper = `translate(${hs} 0) rotate(${f.hipShift * 0.18 + f.lean * 2.5} 0 -230) translate(0 ${f.shrink * 4})`;
  return (
    <g>
      {/* legs + pelvis */}
      <Leg hx={-30 + hs * 0.5} hy={-218} fx={f.feet.lx} fy={f.feet.ly} />
      <Leg hx={30 + hs * 0.5} hy={-218} fx={f.feet.rx} fy={f.feet.ry} />
      <g transform={`translate(${hs * 0.6} 0)`}>
        <path d="M -70 -250 L 70 -250 L 64 -196 Q 0 -180 -64 -196 Z" fill={PANTS} stroke={OUT} strokeWidth={5} strokeLinejoin="round" />
        <path d="M 22 -250 L 70 -250 L 64 -196 Q 44 -190 30 -190 Z" fill={PANTS_SH} />
      </g>
      <g transform={upper}>
        {/* torso (breathing) */}
        <g transform={`translate(0 -230) scale(${1 + b * 0.009} ${1 + b * 0.014}) translate(0 230)`}>
          <path
            d="M -86 -350 Q -88 -380 -54 -388 L 54 -388 Q 88 -380 86 -350 L 74 -226 Q 0 -208 -74 -226 Z"
            fill={JACKET}
            stroke={OUT}
            strokeWidth={5.5}
            strokeLinejoin="round"
          />
          {/* tee + collar */}
          <path d="M -28 -388 L 0 -310 L 28 -388 Z" fill={TEE} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
          <path d="M 4 -388 L 28 -388 L 0 -310 Z" fill={TEE_SH} />
          <path d="M -54 -388 L -28 -388 L 0 -310 L -2 -226" fill="none" stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d="M 54 -388 L 28 -388 L 0 -310 L 2 -226" fill="none" stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          {/* ONE hard cel shadow */}
          <path d="M 44 -386 Q 86 -378 84 -350 L 72 -228 Q 52 -224 40 -222 Q 62 -300 44 -386 Z" fill={JACKET_SH} />
          <path d="M -74 -232 Q 0 -214 74 -232 L 73 -224 Q 0 -206 -73 -224 Z" fill={JACKET_SH} stroke={OUT} strokeWidth={3} />
          <circle cx={-22} cy={-292} r={4} fill={OUT} />
        </g>
        <Head f={f} uid={uid} t={t} />
        <Arm sx={-SHOULDER_X} sy={sy} tx={-SHOULDER_X + lx} ty={sy + ly} side={-1} shape={lShape} />
        <Arm sx={SHOULDER_X} sy={sy} tx={SHOULDER_X + rx} ty={sy + ry} side={1} shape={rShape} />
      </g>
    </g>
  );
}

/** A still frame for the character sheet */
export function staticFrame(emo: Emotion, viseme?: Viseme): ArifFrame {
  const e = EMOTIONS[emo];
  const vs = viseme ? VISEME_SHAPE[viseme] : null;
  return {
    x: 0,
    scale: 1,
    rootRot: 0,
    hipShift: 0,
    breath: 0,
    shoulderLift: 0,
    lean: 0,
    shrink: 0,
    head: { dx: 0, dy: 0, rot: 0, sc: 1, turn: 0 },
    eye: { lookX: 0, lookY: 0, closeL: e.lid, closeR: e.lid, wide: e.wide, slant: e.slant, squint: e.squint, pupil: e.pupil },
    brow: { y: e.browY, angle: e.browAngle, lExtra: e.browAsym, rExtra: 0 },
    mouth: {
      w: vs ? vs.w : e.mw,
      h: vs ? vs.h : e.mh,
      corner: -e.smile * 9,
      mid: e.smile * 5,
      tremble: 0,
      shift: vs ? 0 : e.mshift,
      speaking: !!vs,
    },
    arms: { l: [-16, 228, "relax"], r: [16, 228, "relax"] },
    feet: { lx: -40, ly: 0, rx: 40, ry: 0 },
    blush: emo === "happy" ? 1 : 0,
    faceName: emo,
  };
}
