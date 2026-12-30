import { useId, type ReactNode } from 'react';
import { blinkAt, clamp, deg, fract, hash, rad } from '../lib/anim';
import type { Face } from '../lib/face';

// ───────────────────────── Rig constants ─────────────────────────
export const THIGH = 80;
export const SHIN = 76;
export const SOLE = 10;
export const UARM = 58;
export const FARM = 52;
export const SHOULDER_Y = -105; // relative to hip, in the upper-body frame
export const HEAD_Y = -172;
export const GROUND = 790;

export interface Look {
  name: string; seed: number;
  skin: string; skinSh: string; hair: string; hairSh: string;
  shirt: string; shirtSh: string; pants: string; pantsSh: string; shoes: string;
  hairStyle: 'quiff' | 'bun'; glasses?: boolean; coat?: boolean;
}

export const RAFI: Look = {
  name: 'রাফি', seed: 3, skin: '#f0b27a', skinSh: '#d08a55', hair: '#2a1d2e', hairSh: '#150d19',
  shirt: '#18a6a0', shirtSh: '#0f7c78', pants: '#34457d', pantsSh: '#222f58', shoes: '#fbfbfb', hairStyle: 'quiff',
};
export const MITU: Look = {
  name: 'ডঃ মিতু', seed: 9, skin: '#e8a678', skinSh: '#c6835a', hair: '#3a1f1a', hairSh: '#1f0f0d',
  shirt: '#f4f7fb', shirtSh: '#c3cfe2', pants: '#4a4f66', pantsSh: '#33374a', shoes: '#c94a5e', hairStyle: 'bun', glasses: true, coat: true,
};

export interface Body {
  x: number; y: number; flip: 1 | -1; scale: number;
  lift: number; lean: number; bob: number; squash: number; sway: number;
  tilt: number; turn: number; headDy: number;
  hipL: number; kneeL: number; toeL: number; hipR: number; kneeR: number; toeR: number;
  shL: number; elL: number; shR: number; elR: number;
  hair: number; cloth: number; breath: number; breathRate: number; shake: number;
}
export const B = (p: Partial<Body> = {}): Body => ({
  x: 0, y: GROUND, flip: 1, scale: 1, lift: 0, lean: 0, bob: 0, squash: 1, sway: 0, tilt: 0, turn: 0, headDy: 0,
  hipL: -3, kneeL: 3, toeL: 0, hipR: 3, kneeR: 3, toeR: 0, shL: 2, elL: 14, shR: -2, elR: 14,
  hair: 0, cloth: 0, breath: 1, breathRate: 0.4, shake: 0, ...p,
});

export interface Held { node: ReactNode; rot?: number }

// ───────────────────────── Rig math (shared with choreography) ─────────────────────────
export function legFK(hip: number, knee: number) {
  const a1 = rad(hip), a2 = rad(hip - knee);
  return { x: THIGH * Math.sin(a1) + SHIN * Math.sin(a2), y: THIGH * Math.cos(a1) + SHIN * Math.cos(a2) };
}
/** Hip height above ground: the lowest foot always touches the floor (auto ground solver). */
export function hipHeight(b: Body) {
  const l = legFK(b.hipL, b.kneeL), r = legFK(b.hipR, b.kneeR);
  return Math.max(l.y, r.y) + SOLE + b.bob;
}
/** Two-link IK in the upper-body frame (origin = hip). Returns shoulder + elbow angles. */
export function armIK(side: 'L' | 'R', ux: number, uy: number, view: 'q' | 'f' = 'q') {
  const sx = (side === 'L' ? -1 : 1) * (view === 'f' ? 30 : 18);
  const dx = ux - sx, dy = uy - SHOULDER_Y;
  let D = Math.hypot(dx, dy);
  D = clamp(D, 14, UARM + FARM - 0.5);
  const base = Math.atan2(dx, dy);
  const alpha = Math.acos(clamp((UARM * UARM + D * D - FARM * FARM) / (2 * UARM * D), -1, 1));
  const gamma = Math.acos(clamp((UARM * UARM + FARM * FARM - D * D) / (2 * UARM * FARM), -1, 1));
  return { sh: deg(base - alpha), el: deg(Math.PI - gamma) };
}
/** Convert a world point (px) to the upper-body frame of this body (flip/lean aware, y-down). */
export function worldToUpper(b: Body, wx: number, wy: number) {
  const hh = hipHeight(b) + b.lift;
  let x = (wx - b.x) / (b.scale * b.flip) - b.sway;
  let y = (wy - b.y) / b.scale + hh;
  const a = rad(-b.lean);
  const rx = x * Math.cos(a) - y * Math.sin(a);
  const ry = x * Math.sin(a) + y * Math.cos(a);
  x = rx; y = ry;
  return { x, y };
}
/** Upper-frame → world position (for placing FX such as the soul / steam). */
export function upperToWorld(b: Body, ux: number, uy: number) {
  const hh = hipHeight(b) + b.lift;
  const a = rad(b.lean);
  const x = ux * Math.cos(a) - uy * Math.sin(a) + b.sway;
  const y = ux * Math.sin(a) + uy * Math.cos(a) - hh;
  return { x: b.x + x * b.scale * b.flip, y: b.y + y * b.scale };
}

// ───────────────────────── Drawing helpers ─────────────────────────
const INK = '#1d1226';

function Limb({ len, w, c, sh, sign, ink = INK }: { len: number; w: number; c: string; sh: string; sign: number; ink?: string }) {
  return (
    <g>
      <line x1={0} y1={0} x2={0} y2={len} stroke={ink} strokeWidth={w + 7} strokeLinecap="round" />
      <line x1={0} y1={0} x2={0} y2={len} stroke={c} strokeWidth={w} strokeLinecap="round" />
      <line x1={sign * w * 0.3} y1={0} x2={sign * w * 0.3} y2={len} stroke={sh} strokeWidth={w * 0.4} strokeLinecap="round" />
    </g>
  );
}
const shadowSign = (angleSvgDeg: number, ls: number) => (Math.cos(rad(angleSvgDeg)) >= 0 ? 1 : -1) * ls;

function Leg({ hip, knee, toe, far, look, ls, ax, footDir }: { hip: number; knee: number; toe: number; far: boolean; look: Look; ls: number; ax: number; footDir: number }) {
  const c = far ? look.pantsSh : look.pants;
  const sh = far ? '#1b2447' : look.pantsSh;
  const a1 = -hip, a2 = -hip + knee;
  return (
    <g transform={`translate(${ax} 0) rotate(${-hip})`}>
      <Limb len={THIGH} w={34} c={c} sh={sh} sign={shadowSign(a1, ls)} />
      <g transform={`translate(0 ${THIGH}) rotate(${knee})`}>
        <Limb len={SHIN} w={30} c={c} sh={sh} sign={shadowSign(a2, ls)} />
        <g transform={`translate(0 ${SHIN}) rotate(${hip - knee + toe}) scale(${footDir} 1)`}>
          <path d="M -13 -8 L 11 -8 Q 20 0 38 3 Q 46 6 44 11 L -14 11 Q -18 2 -13 -8 Z" fill={look.shoes} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <path d="M -14 6 L 44 6 L 44 11 L -14 11 Z" fill={far ? '#7a2a36' : '#c4384a'} />
          <path d="M 14 -4 Q 22 0 30 3" stroke={INK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          <path d="M -12 -6 Q -17 2 -13 8 L -4 8 Q -8 0 -4 -7 Z" fill={far ? '#b9c3d6' : '#d6dded'} />
        </g>
      </g>
    </g>
  );
}

function Arm({ side, shoulder, elbow, far, look, ls, ax, held, lean }: { side: 'L' | 'R'; shoulder: number; elbow: number; far: boolean; look: Look; ls: number; ax: number; held?: Held; lean: number }) {
  const skin = far ? look.skinSh : look.skin;
  const skinSh = far ? '#b06f45' : look.skinSh;
  const sleeve = far ? look.shirtSh : look.shirt;
  const sleeveSh = far ? look.shirtSh : look.shirtSh;
  const a1 = -shoulder, a2 = -shoulder - elbow;
  const longSleeve = !!look.coat;
  return (
    <g transform={`translate(${ax} ${SHOULDER_Y}) rotate(${-shoulder})`} data-side={side}>
      <Limb len={UARM} w={22} c={skin} sh={skinSh} sign={shadowSign(a1, ls)} />
      <Limb len={UARM * 0.66} w={26} c={sleeve} sh={sleeveSh} sign={shadowSign(a1, ls)} />
      <g transform={`translate(0 ${UARM}) rotate(${-elbow})`}>
        <Limb len={FARM} w={19} c={skin} sh={skinSh} sign={shadowSign(a2, ls)} />
        {longSleeve && <Limb len={FARM * 0.78} w={23} c={sleeve} sh={sleeveSh} sign={shadowSign(a2, ls)} />}
        <g transform={`translate(0 ${FARM})`}>
          {held && (
            <g transform={`rotate(${shoulder + elbow - lean + (held.rot ?? 0)})`}>{held.node}</g>
          )}
          <circle cx={0} cy={4} r={12} fill={skin} stroke={INK} strokeWidth={4} />
          <ellipse cx={ls * 6} cy={9} rx={5} ry={7} fill={skin} stroke={INK} strokeWidth={3} transform="rotate(-20)" />
          <path d={`M ${ls * 3} 0 q ${ls * 6} 6 0 12`} stroke={skinSh} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

// ───────────────────────── Face ─────────────────────────
function Eye({ cx, open, happy, cheek, pupX, pupY, pupS, ang, inner, tears, look, id, side }: {
  cx: number; open: number; happy: number; cheek: number; pupX: number; pupY: number; pupS: number; ang: number;
  inner: number; tears: number; look: Look; id: string; side: string;
}) {
  const wideK = Math.max(0, open - 1);
  const ry = 17 * (0.92 + 0.28 * wideK);
  const rx = 14.5 * (0.96 + 0.12 * wideK);
  const eff = Math.min(open, 1) * (1 - happy * 0.95);
  const cy = -2;
  if (eff < 0.1) {
    const bend = 5 - 20 * happy;
    return (
      <g>
        <path d={`M ${cx - 15} ${cy} Q ${cx} ${cy + bend} ${cx + 15} ${cy}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
        {tears > 0.3 && <ellipse cx={cx} cy={cy + 4} rx={11} ry={2.5 * tears} fill="#8fdcff" opacity={0.9} />}
      </g>
    );
  }
  const yLid = cy - ry + 2 * ry * (1 - eff) - 1;
  const tilt = (x: number) => yLid + ang * 7 * ((x * inner) / rx);
  const x0 = cx - rx - 5, x1 = cx + rx + 5;
  const px = cx + pupX * 5, py = cy + pupY * 5.5;
  return (
    <g>
      <clipPath id={`${id}${side}`}><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /></clipPath>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#ffffff" />
      <g clipPath={`url(#${id}${side})`}>
        <circle cx={px} cy={py} r={10.5} fill="#4a2b17" />
        <circle cx={px} cy={py} r={5.6 * pupS} fill="#0d0710" />
        <circle cx={px - 3.2} cy={py - 3.6} r={2.9} fill="#fff" />
        {tears > 0.3 && <circle cx={px + 3} cy={py + 3.5} r={1.8 + tears} fill="#fff" opacity={0.9} />}
        {tears > 0.05 && <ellipse cx={cx} cy={cy + ry - 3} rx={rx} ry={1 + 5.5 * tears} fill="#8fdcff" opacity={0.85} />}
        <polygon points={`${x0},${tilt(x0)} ${x1},${tilt(x1)} ${x1},${cy - 40} ${x0},${cy - 40}`} fill={look.skin} />
        {cheek > 0.02 && <ellipse cx={cx} cy={cy + ry + 3 - cheek * 15} rx={rx + 6} ry={12} fill={look.skin} />}
      </g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth={2.6} opacity={0.9} />
      <line x1={x0 + 3} y1={tilt(x0 + 3)} x2={x1 - 3} y2={tilt(x1 - 3)} stroke={INK} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

function Mouth({ f, trem, id }: { f: Face; trem: number; id: string }) {
  const w = 17 * f.wide;
  const sm = f.smile + trem * 0.5;
  const yc = 35;
  const cy = yc - sm * 9;
  const yL = cy + (f.mAsym < 0 ? f.mAsym * 7 : 0);
  const yR = cy - (f.mAsym > 0 ? f.mAsym * 7 : 0);
  const ct = yc + sm * 7 - f.open * 6;
  const cb = yc + sm * 7 + f.open * 46;
  const d = `M ${-w} ${yL} Q 0 ${ct} ${w} ${yR} Q 0 ${cb} ${-w} ${yL} Z`;
  if (f.open < 0.07) {
    return <path d={`M ${-w} ${yL} Q 0 ${ct} ${w} ${yR}`} stroke={INK} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
  }
  const top = Math.min(yL, yR, ct) - 3;
  return (
    <g>
      <clipPath id={`${id}m`}><path d={d} /></clipPath>
      <path d={d} fill="#5c1428" />
      <g clipPath={`url(#${id}m)`}>
        {f.teeth > 0.05 && <rect x={-w} y={top} width={w * 2} height={4 + 11 * f.teeth} fill="#fff" />}
        {f.teeth > 0.8 && f.open > 0.5 && <rect x={-w} y={yc + f.open * 40 - 6} width={w * 2} height={9} fill="#fff" />}
        <ellipse cx={0} cy={yc + f.open * 36 - 2} rx={w * 0.62} ry={6 + 9 * f.tongue} fill="#ff6f86" />
      </g>
      <path d={d} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
}

function Brow({ side, raise, ang, trem, t }: { side: -1 | 1; raise: number; ang: number; trem: number; t: number }) {
  const yb = -31 - raise * 14 + Math.sin(t * 38 + side) * 1.6 * trem;
  const inX = 7 * side, outX = 40 * side, midX = 24 * side;
  const yIn = yb + ang * 9;
  const yOut = yb - ang * 6;
  const yMid = yb - 4 + (ang > 0 ? ang * 1 : 0) - (raise > 0.5 ? 3 : 0);
  return <path d={`M ${outX} ${yOut} Q ${midX} ${yMid} ${inX} ${yIn}`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />;
}

function Head({ look, f, turn, t, ls, id, view, hair, headFx }: { look: Look; f: Face; turn: number; t: number; ls: number; id: string; view: string; hair: number; headFx?: ReactNode }) {
  const back = view === 'back';
  const sx = turn * 16;
  const trem = f.tremble ? Math.sin(t * 42) * f.tremble : 0;
  const eyeX = 24;
  const lit = -ls * (10 - turn * ls * 4);
  return (
    <g>
      <clipPath id={`${id}h`}><ellipse cx={0} cy={0} rx={56} ry={54} /></clipPath>
      {/* ears */}
      <circle cx={-56} cy={6} r={11} fill={look.skinSh} stroke={INK} strokeWidth={4} />
      <circle cx={56} cy={6} r={11} fill={look.skin} stroke={INK} strokeWidth={4} />
      {/* head: base shade + ONE hard cel shadow crescent */}
      <ellipse cx={0} cy={0} rx={56} ry={54} fill={look.skinSh} />
      <g clipPath={`url(#${id}h)`}>
        <ellipse cx={lit} cy={-2} rx={55} ry={58} fill={look.skin} />
        {f.flush > 0.02 && <rect x={-60} y={-60} width={120} height={120} fill="#ff2e1f" opacity={f.flush * 0.6} />}
        {f.flush < -0.02 && <rect x={-60} y={-60} width={120} height={120} fill="#cfe9c8" opacity={-f.flush * 0.7} />}
      </g>
      <ellipse cx={0} cy={0} rx={56} ry={54} fill="none" stroke={INK} strokeWidth={5} />

      {!back && (
        <g transform={`translate(${sx} 0) scale(${1 - Math.abs(turn) * 0.1} 1)`}>
          {f.blush > 0.02 && (
            <g opacity={f.blush * 0.7}>
              <ellipse cx={-35} cy={20} rx={13} ry={8} fill="#ff6f80" />
              <ellipse cx={35} cy={20} rx={13} ry={8} fill="#ff6f80" />
            </g>
          )}
          <Eye cx={-eyeX} open={f.eyeL} happy={f.happy} cheek={f.cheek} pupX={f.pupX} pupY={f.pupY} pupS={f.pupS} ang={f.angL} inner={1} tears={f.tears} look={look} id={id} side="a" />
          <Eye cx={eyeX} open={f.eyeR} happy={f.happy} cheek={f.cheek} pupX={f.pupX} pupY={f.pupY} pupS={f.pupS} ang={f.angR} inner={-1} tears={f.tears} look={look} id={id} side="b" />
          {look.glasses && (
            <g stroke={INK} strokeWidth={3.5} fill="#bfe8ff" fillOpacity={0.22}>
              <circle cx={-eyeX} cy={-2} r={22} /><circle cx={eyeX} cy={-2} r={22} />
              <path d="M -3 -4 Q 0 -8 3 -4" fill="none" />
            </g>
          )}
          <Brow side={-1} raise={f.browL + trem * 0.05} ang={f.angL} trem={f.tremble} t={t} />
          <Brow side={1} raise={f.browR} ang={f.angR} trem={f.tremble} t={t} />
          {/* nose */}
          <path d="M 3 10 Q 10 19 2 21" stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          {f.nose > 0.05 && (
            <g opacity={clamp(f.nose)}>
              <path d="M -5 -16 l 4 5 M 5 -16 l -4 5" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
              <ellipse cx={-4} cy={21} rx={2 + f.nose * 2.5} ry={2} fill={INK} /><ellipse cx={9} cy={21} rx={2 + f.nose * 2.5} ry={2} fill={INK} />
            </g>
          )}
          <Mouth f={f} trem={trem} id={id} />
          {f.vein > 0.05 && (
            <g transform={`translate(40 -38) scale(${0.8 + f.vein * 0.3 + Math.sin(t * 18) * 0.08})`} stroke="#e3222c" strokeWidth={4.5} fill="none" strokeLinecap="round">
              <path d="M -9 -9 Q -2 -3 -9 -1" /><path d="M 9 -9 Q 2 -3 9 -1" /><path d="M -9 9 Q -2 3 -9 1" /><path d="M 9 9 Q 2 3 9 1" />
            </g>
          )}
          {/* tear streams (gravity: down the cheek) */}
          {f.tears > 0.55 && [-1, 1].map((s) => [0, 0.5].map((o) => {
            const p = fract(t * 0.85 + o + (s > 0 ? 0.23 : 0));
            return <path key={`${s}${o}`} transform={`translate(${s * (eyeX + 2 + p * 4)} ${14 + p * 62}) scale(${0.8 + f.tears * 0.5})`} opacity={1 - p * p * p}
              d="M 0 -8 Q 6 1 0 6 Q -6 1 0 -8" fill="#8fdcff" stroke="#3d9fd4" strokeWidth={1.8} />;
          }))}
          {/* tear fountains: ballistic particles */}
          {f.spray > 0.05 && [-1, 1].map((s) => Array.from({ length: 7 }, (_, i) => {
            const tau = fract(t * 1.5 + i / 7 + (s > 0 ? 0.1 : 0)) * 0.75;
            const vx = s * (55 + 70 * hash(i + 2)), vy = -(120 + 90 * hash(i + 9));
            return <ellipse key={`${s}-${i}`} cx={s * eyeX + vx * tau} cy={8 + vy * tau + 0.5 * 520 * tau * tau} rx={3.6 * f.spray} ry={5 * f.spray}
              fill="#8fdcff" stroke="#3d9fd4" strokeWidth={1.4} opacity={clamp(1.2 - tau * 1.1)} />;
          }))}
        </g>
      )}

      {/* hair */}
      <HairLayer look={look} ls={ls} swing={hair} back={back} />
      {/* sweat drops (cartoon) */}
      {f.sweat > 0.05 && [0, 1, 2].map((i) => {
        const p = fract(t * 1.2 + i * 0.33);
        const s = i === 1 ? -1 : 1;
        return <path key={i} transform={`translate(${s * (52 + i * 6 + p * 14)} ${-40 + i * 10 + p * 44}) scale(${0.7 + f.sweat * 0.5})`}
          opacity={(1 - p * p) * clamp(f.sweat)} d="M 0 -9 Q 7 1 0 7 Q -7 1 0 -9" fill="#9fe3ff" stroke="#3d9fd4" strokeWidth={2} />;
      })}
      {headFx}
    </g>
  );
}

function HairLayer({ look, ls, swing, back }: { look: Look; ls: number; swing: number; back: boolean }) {
  const cap = 'M -59 -2 C -64 -52 -30 -74 4 -72 C 40 -78 66 -48 59 -2 C 52 -22 40 -31 24 -33 C 8 -22 -20 -27 -36 -23 C -48 -18 -54 -10 -59 -2 Z';
  const capShadow = 'M 10 -72 C 40 -78 66 -48 59 -2 C 52 -22 40 -31 24 -33 C 32 -48 26 -62 10 -72 Z';
  if (back) {
    return (
      <g>
        <path d="M -60 4 C -66 -60 -30 -76 0 -76 C 34 -76 66 -60 60 4 C 58 34 34 46 0 46 C -34 46 -58 34 -60 4 Z" fill={look.hair} stroke={INK} strokeWidth={5} />
        <path d="M 12 -75 C 40 -74 66 -56 60 4 C 58 34 40 44 20 46 C 40 20 36 -40 12 -75 Z" transform={`scale(${ls} 1)`} fill={look.hairSh} />
      </g>
    );
  }
  return (
    <g>
      <path d={cap} fill={look.hair} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d={capShadow} fill={look.hairSh} transform={`scale(${ls} 1)`} />
      {look.hairStyle === 'quiff' ? (
        <g transform={`rotate(${swing} 0 -64)`}>
          <path d="M -14 -66 C -8 -96 34 -100 48 -70 C 36 -80 20 -74 12 -64 Z" fill={look.hair} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M 18 -88 C 34 -88 44 -78 48 -70 C 38 -74 28 -74 20 -70 Z" fill={look.hairSh} transform={`scale(${ls} 1)`} />
        </g>
      ) : (
        <g transform={`rotate(${swing} 6 -70)`}>
          <circle cx={4} cy={-86} r={22} fill={look.hair} stroke={INK} strokeWidth={5} />
          <path d="M 4 -108 A 22 22 0 0 1 24 -90 A 24 24 0 0 0 4 -108 Z" fill={look.hairSh} transform={`scale(${ls} 1)`} />
          <path d="M -56 -4 C -64 20 -58 40 -50 48 C -50 30 -48 10 -46 0 Z" fill={look.hair} stroke={INK} strokeWidth={4} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────── Character ─────────────────────────
export interface CharProps {
  look: Look; body: Body; face: Face; t: number;
  extraBlinks?: number[]; holdR?: Held; holdL?: Held;
  view?: 'front' | 'side' | 'back';
  light?: number; shadowLen?: number; bright?: number; headFx?: ReactNode; noShadow?: boolean;
  blinkOverride?: number;
}

export function Character({ look, body, face, t, extraBlinks, holdR, holdL, view = 'side', light = 1, shadowLen = 1, bright = 1, headFx, noShadow, blinkOverride }: CharProps) {
  const id = useId().replace(/:/g, '');
  const f = body.flip;
  const sc = body.scale;
  const ls = f * light; // light sign in local space (shadow falls to world +x if light=1)
  const blink = blinkOverride ?? blinkAt(t, look.seed, extraBlinks);
  const face2: Face = { ...face, eyeL: face.eyeL * (1 - blink), eyeR: face.eyeR * (1 - blink) };
  const front = view === 'front';
  const legX = front ? 15 : 7;
  const armX = front ? 30 : 18;
  const breathK = Math.sin(t * Math.PI * 2 * body.breathRate) * 0.012 * body.breath;
  const shakeX = body.shake ? Math.sin(t * 61) * body.shake : 0;
  const shakeY = body.shake ? Math.cos(t * 53) * body.shake * 0.6 : 0;

  const lFK = legFK(body.hipL, body.kneeL), rFK = legFK(body.hipR, body.kneeR);
  // height of each sole above the floor (hip height minus leg reach, plus airborne lift)
  const hip0 = hipHeight(body);
  const hL = Math.max(0, hip0 - lFK.y - SOLE + body.lift);
  const hR = Math.max(0, hip0 - rFK.y - SOLE + body.lift);
  const air = body.lift;

  const frontL = body.shL > 95;
  const holdLNode = holdL, holdRNode = holdR;
  const torso = 'M -40 -100 Q -43 -120 -20 -124 L 20 -124 Q 43 -120 40 -100 L 35 6 Q 0 14 -35 6 Z';

  return (
    <g transform={`translate(${body.x} ${body.y})`} style={bright !== 1 ? { filter: `brightness(${bright})` } : undefined}>
      {!noShadow && (
        <g>
          {/* cast shadow follows light + shrinks as the body rises */}
          <ellipse cx={light * 30 * shadowLen * sc} cy={0} rx={(62 + 26 * shadowLen) * sc * clamp(1 - air / 380, 0.4, 1)} ry={9 * sc} fill="#1a1030" opacity={0.2 * clamp(1 - air / 220, 0.35, 1)} />
          {/* contact shadows exactly under each foot */}
          {[[lFK, hL, -legX], [rFK, hR, legX]].map(([fk, h, ax], i) => {
            const fx = (ax as number) + (fk as { x: number }).x + 14 + body.sway;
            const al = 0.5 * clamp(1 - (h as number) / 26, 0, 1);
            return <ellipse key={i} cx={fx * f * sc + body.shake * 0} cy={1} rx={24 * sc} ry={5.5 * sc} fill="#120a22" opacity={al} />;
          })}
        </g>
      )}
      <g transform={`scale(${f * sc} ${sc})`}>
        <g transform={`translate(${shakeX} ${-body.lift + shakeY}) scale(${1 / body.squash} ${body.squash})`}>
          <g transform={`translate(${body.sway} ${-hipHeight(body)})`}>
            {/* legs */}
            <Leg hip={body.hipL} knee={body.kneeL} toe={body.toeL} far look={look} ls={ls} ax={-legX} footDir={front ? -0.8 : 1} />
            <Leg hip={body.hipR} knee={body.kneeR} toe={body.toeR} far={false} look={look} ls={ls} ax={legX} footDir={front ? 0.8 : 1} />
            {/* upper body */}
            <g transform={`rotate(${body.lean})`}>
              {!frontL && <Arm side="L" shoulder={body.shL} elbow={body.elL} far look={look} ls={ls} ax={-armX} held={holdLNode} lean={body.lean} />}
              <g transform={`scale(1 ${1 + breathK}) `}>
                <clipPath id={`${id}t`}><path d={torso} /></clipPath>
                <path d={torso} fill={look.shirt} />
                <g clipPath={`url(#${id}t)`}>
                  <rect x={ls > 0 ? 8 : -46} y={-128} width={38} height={150} fill={look.shirtSh} />
                  <path d="M -14 -58 Q 2 -46 16 -52" stroke={look.shirtSh} strokeWidth={4} fill="none" strokeLinecap="round" />
                  {!look.coat && <rect x={-45} y={-2} width={90} height={10} fill={look.pantsSh} />}
                </g>
                <path d={torso} fill="none" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
                {look.coat ? (
                  <g>
                    <path d={`M -36 -4 L 36 -4 L ${40 + body.cloth} 74 L 3 80 L -3 80 L ${-40 + body.cloth} 74 Z`} fill={look.shirt} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
                    <path d={`M 10 -4 L 36 -4 L ${40 + body.cloth} 74 L 6 79 Z`} fill={look.shirtSh} transform={ls > 0 ? '' : 'scale(-1 1)'} />
                    <path d="M 0 -4 L 0 80" stroke={INK} strokeWidth={3} />
                    <path d="M -18 -118 L 0 -96 L 18 -118" fill="#18a6a0" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
                  </g>
                ) : (
                  <path d="M -12 -124 Q 0 -104 12 -124" fill={look.skin} stroke={INK} strokeWidth={4} />
                )}
              </g>
              {/* neck + head */}
              <rect x={-11} y={-140} width={22} height={24} fill={look.skinSh} stroke={INK} strokeWidth={4} />
              <g transform={`translate(0 ${HEAD_Y + body.headDy - breathK * 40}) rotate(${body.tilt})`}>
                <Head look={look} f={face2} turn={view === 'front' ? 0 : body.turn} t={t} ls={ls} id={id} view={view} hair={body.hair} headFx={headFx} />
              </g>
              {frontL && <Arm side="L" shoulder={body.shL} elbow={body.elL} far look={look} ls={ls} ax={-armX} held={holdLNode} lean={body.lean} />}
              <Arm side="R" shoulder={body.shR} elbow={body.elR} far={false} look={look} ls={ls} ax={armX} held={holdRNode} lean={body.lean} />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}
