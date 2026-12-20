import type { Cue, Emotion, GestureName, Kind, Line, Look } from '../lib/anim';
import { clamp, lerp, ss } from '../lib/anim';

const OUT = '#100b14';
const SKIN: Record<Kind, { skin: string; shade: string; hair: string; iris: string }> = {
  doom: { skin: '#b57a52', shade: '#936040', hair: '#16101a', iris: '#09090b' },
  tony: { skin: '#b57a52', shade: '#936040', hair: '#16101a', iris: '#4a2c18' },
  peter: { skin: '#e8b08a', shade: '#c98d64', hair: '#4a2c18', iris: '#3a2418' },
  strange: { skin: '#e2b08a', shade: '#c08c66', hair: '#3a3f4a', iris: '#2c5a7a' },
};

interface E { eye: number; brow: number; tilt: number; smile: number; open: number }
const EMO: Record<Emotion, E> = {
  normal: { eye: 1, brow: 0, tilt: 0, smile: 0.1, open: 0 },
  cold: { eye: 0.72, brow: 0.25, tilt: 8, smile: -0.15, open: 0 },
  angry: { eye: 0.75, brow: 0.7, tilt: 18, smile: -0.5, open: 0.1 },
  sad: { eye: 0.68, brow: -0.25, tilt: -14, smile: -0.7, open: 0 },
  shocked: { eye: 1.3, brow: -0.9, tilt: 0, smile: 0, open: 0.65 },
  fear: { eye: 1.22, brow: -0.8, tilt: -12, smile: -0.35, open: 0.25 },
  thinking: { eye: 0.66, brow: -0.15, tilt: 2, smile: 0, open: 0 },
  cry: { eye: 0.62, brow: -0.3, tilt: -17, smile: -0.85, open: 0.12 },
  smirk: { eye: 0.82, brow: 0.15, tilt: 5, smile: 0.65, open: 0 },
  happy: { eye: 0.88, brow: -0.3, tilt: -3, smile: 0.9, open: 0.1 },
};

interface State {
  emo: E;
  look: Look;
  gesture?: { name: GestureName; p: number; env: number; side?: 'L' | 'R' };
  head: { rot: number; y: number };
  blink: number;
  mouth: { talking: number; press: boolean; grin: boolean };
  dx: number;
}

function emotionAt(cues: Cue[], kind: Kind, t: number): E {
  const own = cues.filter((c) => c.c === kind && c.emo && c.t0 <= t);
  if (!own.length) return EMO.normal;
  const last = own[own.length - 1];
  const prev = own.length > 1 ? own[own.length - 2] : undefined;
  const target = EMO[last.emo!];
  if (!prev) return target;
  const k = ss((t - last.t0) / 0.28);
  const a = EMO[prev.emo!];
  return {
    eye: lerp(a.eye, target.eye, k), brow: lerp(a.brow, target.brow, k),
    tilt: lerp(a.tilt, target.tilt, k), smile: lerp(a.smile, target.smile, k), open: lerp(a.open, target.open, k),
  };
}

function lookAt(cues: Cue[], kind: Kind, t: number): Look {
  let out: Look = 'cam';
  for (const c of cues) if (c.c === kind && c.look && c.t0 <= t) out = c.look;
  return out;
}

function dxAt(cues: Cue[], kind: Kind, t: number) {
  let dx = 0;
  for (const c of cues) if (c.c === kind && c.dx !== undefined && c.t0 <= t) dx = c.dx;
  return dx;
}

function gestureAt(cues: Cue[], kind: Kind, t: number): State['gesture'] {
  let hit: Cue | undefined;
  for (const c of cues) {
    if (c.c !== kind || !c.g || t < c.t0) continue;
    if (c.t1 === undefined || t <= c.t1) hit = c;
  }
  if (!hit) return undefined;
  const dur = Math.max(0.05, (hit.t1 ?? hit.t0 + 1) - hit.t0);
  const p = clamp((t - hit.t0) / dur);
  const env = p < 0.18 ? ss(p / 0.18) : p > 0.82 ? 1 - ss((p - 0.82) / 0.18) : 1;
  return { name: hit.g!, p, env, side: hit.side };
}

function headAt(cues: Cue[], kind: Kind, t: number) {
  let rot = 0;
  let y = 0;
  for (const c of cues) {
    if (c.c !== kind || !c.head || t < c.t0 || (c.t1 !== undefined && t > c.t1)) continue;
    const p = clamp((t - c.t0) / Math.max(0.05, (c.t1 ?? c.t0 + 0.8) - c.t0));
    const env = Math.sin(p * Math.PI);
    if (c.head === 'down') y += 28 * env;
    if (c.head === 'up') y -= 24 * env;
    if (c.head === 'back') { y -= 34 * env; rot -= 8 * env; }
    if (c.head === 'tilt') rot += 10 * env;
    if (c.head === 'nod') y += 18 * Math.sin(p * Math.PI * 2) * Math.sin(p * Math.PI);
    if (c.head === 'shake') rot += 13 * Math.sin(p * Math.PI * 6) * Math.sin(p * Math.PI);
  }
  return { rot, y };
}

function blinkAt(cues: Cue[], kind: Kind, t: number) {
  let b = 0;
  const seed = KINDOFFSET[kind];
  const period = 2.7 + (seed % 4) * 0.34;
  const q = (t + seed * 0.71) % period;
  if (q < 0.17) {
    const f = Math.floor(q * 24);
    b = f === 0 || f === 3 ? 0.55 : f === 1 || f === 2 ? 1 : b;
  }
  for (const c of cues) {
    if (c.c !== kind || !c.blink) continue;
    const d = t - c.t0;
    if (d >= 0 && d < 0.18) {
      const f = Math.floor(d * 24);
      b = Math.max(b, f === 0 || f === 3 ? 0.55 : 1);
    }
  }
  return b;
}
const KINDOFFSET: Record<Kind, number> = { doom: 1, tony: 3, peter: 5, strange: 7 };

function activeMouthCue(cues: Cue[], kind: Kind, t: number) {
  let press = false;
  let grin = false;
  for (const c of cues) {
    if (c.c !== kind || !c.mouth || t < c.t0 || (c.t1 !== undefined && t > c.t1)) continue;
    if (c.mouth === 'press') press = true;
    if (c.mouth === 'grin') grin = true;
  }
  return { press, grin };
}

export function talkingAt(lines: Line[], kind: Kind, t: number) {
  let line: Line | undefined;
  for (const l of lines) if (l.who === kind && t >= l.t0 && t <= l.t1) line = l;
  if (!line) return 0;
  const text = line.text.replace(/\[\[|\]\]/g, '');
  const pos = Math.floor((t - line.t0) * 14);
  const ch = text[pos % Math.max(1, text.length)] ?? 'া';
  const vowel = /[ািীুূেৈোৌঅআইঈউঊএঐওঔ]/.test(ch);
  const closed = /[মবপফ]/.test(ch);
  if (closed) return 0.03;
  return (vowel ? 0.8 : 0.42) * (0.7 + 0.3 * Math.sin(t * 23) ** 2);
}

export function getCharacterState(cues: Cue[], lines: Line[], kind: Kind, t: number): State {
  const mouthCue = activeMouthCue(cues, kind, t);
  return {
    emo: emotionAt(cues, kind, t), look: lookAt(cues, kind, t),
    gesture: gestureAt(cues, kind, t), head: headAt(cues, kind, t),
    blink: blinkAt(cues, kind, t), dx: dxAt(cues, kind, t),
    mouth: { talking: talkingAt(lines, kind, t), ...mouthCue },
  };
}

function arm(shoulder: [number, number], target: [number, number], bend: number) {
  const [sx, sy] = shoulder;
  let [tx, ty] = target;
  const dx = tx - sx;
  const dy = ty - sy;
  const d = clamp(Math.hypot(dx, dy), 30, 330);
  tx = sx + (dx / Math.max(1, Math.hypot(dx, dy))) * d;
  ty = sy + (dy / Math.max(1, Math.hypot(dx, dy))) * d;
  const l1 = 170;
  const l2 = 170;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = (tx - sx) / d;
  const uy = (ty - sy) / d;
  const ex = sx + ux * a + -uy * h * bend;
  const ey = sy + uy * a + ux * h * bend;
  return { elbow: [ex, ey] as [number, number], hand: [tx, ty] as [number, number] };
}

function gestureTargets(name: GestureName, side: 'L' | 'R' = 'R'): { L: [number, number]; R: [number, number] } {
  const rest = { L: [-190, -175] as [number, number], R: [190, -175] as [number, number] };
  switch (name) {
    case 'maskUp': return { ...rest, R: [65, -520] };
    case 'maskOff': return { ...rest, R: [285, -610] };
    case 'aim': return side === 'R' ? { L: [-100, -300], R: [345, -420] } : { L: [-345, -420], R: [100, -300] };
    case 'switch': return { L: [-70, -260], R: [95, -255] };
    case 'book': return { L: [-90, -315], R: [90, -315] };
    case 'raiseArms': return { L: [-285, -625], R: [285, -625] };
    case 'stop': return { ...rest, R: [260, -470] };
    case 'chin': return { ...rest, R: [58, -500] };
    case 'facepalm': return { ...rest, R: [10, -570] };
    case 'freeze': return { L: [-280, -465], R: [280, -465] };
    case 'gasp': return { ...rest, R: [30, -520] };
    case 'heart': return { ...rest, R: [-25, -355] };
    case 'point': return side === 'L' ? { ...rest, L: [-350, -410] } : { ...rest, R: [350, -410] };
    case 'fist': return { L: [-190, -260], R: [245, -430] };
    case 'raiseFinger': return { ...rest, R: [220, -590] };
    case 'openPalms': return { L: [-275, -410], R: [275, -410] };
    default: return rest;
  }
}

function Arm({ side, shoulder, target, color, shade, glove, point }: {
  side: 'L' | 'R'; shoulder: [number, number]; target: [number, number]; color: string; shade: string; glove: string; point?: boolean;
}) {
  const bend = side === 'L' ? -1 : 1;
  const { elbow, hand } = arm(shoulder, target, bend);
  const d = `M ${shoulder[0]} ${shoulder[1]} L ${elbow[0]} ${elbow[1]} L ${hand[0]} ${hand[1]}`;
  return (
    <g>
      <path d={d} fill="none" stroke={OUT} strokeWidth={48} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={36} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M ${shoulder[0]} ${shoulder[1]} L ${elbow[0]} ${elbow[1]}`} fill="none" stroke={shade} strokeWidth={12} strokeLinecap="round" opacity={0.75} />
      <circle cx={hand[0]} cy={hand[1]} r={25} fill={glove} stroke={OUT} strokeWidth={6} />
      {point && <path d={`M ${hand[0]} ${hand[1]} L ${hand[0] + (side === 'R' ? 62 : -62)} ${hand[1] - 18}`} stroke={glove} strokeWidth={15} strokeLinecap="round" />} 
    </g>
  );
}

export interface CharacterFigureProps {
  kind: Kind;
  x: number;
  y: number;
  s: number;
  t: number;
  state: State;
  redEyes?: boolean;
  maskOffAt: number;
}

export function CharacterFigure({ kind, x, y, s, t, state, redEyes, maskOffAt }: CharacterFigureProps) {
  const pal = SKIN[kind];
  const seed = KINDOFFSET[kind];
  const breath = Math.sin(t * 2.1 + seed) * 3;
  const sway = Math.sin(t * 0.8 + seed) * 0.6;
  const masked = kind === 'doom' && t < maskOffAt + 1.4;
  const maskP = kind === 'doom' ? clamp((t - maskOffAt) / 1.4) : 0;
  const lookX = state.look === 'L' ? -8 : state.look === 'R' ? 8 : 0;
  const lookY = state.look === 'down' ? 7 : state.look === 'cam' ? 0 : -2;
  const open = Math.max(0.02, (1 - state.blink) * state.emo.eye);
  const gesture = state.gesture;
  const rest = { L: [-190, -175] as [number, number], R: [190, -175] as [number, number] };
  const gt = gesture ? gestureTargets(gesture.name, gesture.side) : rest;
  const env = gesture?.env ?? 0;
  const L: [number, number] = [lerp(rest.L[0], gt.L[0], env), lerp(rest.L[1], gt.L[1], env)];
  const R: [number, number] = [lerp(rest.R[0], gt.R[0], env), lerp(rest.R[1], gt.R[1], env)];
  const sleeve = kind === 'peter' ? '#c22430' : kind === 'strange' ? '#8c1f3a' : kind === 'doom' ? '#1d4a2e' : '#2a2733';
  const sleeveSh = kind === 'peter' ? '#8f1622' : kind === 'strange' ? '#681529' : kind === 'doom' ? '#12331e' : '#1b1922';
  const glove = kind === 'doom' ? '#87919a' : pal.skin;
  const pants = kind === 'peter' ? '#1e3a8c' : kind === 'strange' ? '#8c1f3a' : kind === 'doom' ? '#24313a' : '#2c3f6b';
  const talking = state.mouth.talking;
  const mouthOpen = state.mouth.press ? 0 : state.mouth.grin ? 0.18 : Math.max(talking, state.emo.open);
  const headRot = state.head.rot + sway;
  return (
    <g transform={`translate(${x + state.dx} ${y}) scale(${s})`} data-character={kind}>
      <g transform={`translate(0 ${breath}) rotate(${sway})`}>
        {kind === 'doom' && <path d="M -155 -420 Q -235 -170 -205 25 L 205 25 Q 235 -170 155 -420 Z" fill="#12331e" stroke={OUT} strokeWidth={8} />}
        {kind === 'strange' && <path d="M -155 -420 Q -250 -150 -215 30 L 215 30 Q 250 -150 155 -420 Z" fill="#681529" stroke={OUT} strokeWidth={8} />}
        <path d="M -110 -205 L -128 -12" stroke={OUT} strokeWidth={68} strokeLinecap="round" />
        <path d="M 110 -205 L 128 -12" stroke={OUT} strokeWidth={68} strokeLinecap="round" />
        <path d="M -110 -205 L -128 -12" stroke={pants} strokeWidth={54} strokeLinecap="round" />
        <path d="M 110 -205 L 128 -12" stroke={pants} strokeWidth={54} strokeLinecap="round" />
        <path d="M -160 -5 L -82 -5" stroke={OUT} strokeWidth={40} strokeLinecap="round" />
        <path d="M 160 -5 L 82 -5" stroke={OUT} strokeWidth={40} strokeLinecap="round" />
        <path d="M -155 -10 L -88 -10" stroke={kind === 'peter' ? '#c22430' : '#252a33'} strokeWidth={27} strokeLinecap="round" />
        <path d="M 155 -10 L 88 -10" stroke={kind === 'peter' ? '#c22430' : '#252a33'} strokeWidth={27} strokeLinecap="round" />
        <path d="M -160 -440 Q 0 -490 160 -440 L 135 -185 Q 0 -140 -135 -185 Z" fill={sleeve} stroke={OUT} strokeWidth={9} />
        <path d="M -145 -405 Q 0 -455 145 -405 L 120 -215 Q 0 -180 -120 -215 Z" fill={sleeveSh} opacity={0.65} />
        {kind === 'doom' && <path d="M -105 -415 L 105 -415 L 82 -240 L -82 -240 Z" fill="#939da6" stroke={OUT} strokeWidth={7} />}
        {kind === 'peter' && <path d="M -120 -410 L -20 -390 M 120 -410 L 20 -390 M -15 -430 L -15 -200 M 15 -430 L 15 -200" stroke="#17244f" strokeWidth={7} opacity={0.65} />}
        {kind === 'tony' && <path d="M -35 -445 L 0 -350 L 35 -445 M 0 -350 L 0 -195" stroke="#d7d1c5" strokeWidth={9} fill="none" />}
        <Arm side="L" shoulder={[-145, -405]} target={L} color={sleeve} shade={sleeveSh} glove={glove} />
        <Arm side="R" shoulder={[145, -405]} target={R} color={sleeve} shade={sleeveSh} glove={glove} point={gesture?.name === 'point' || gesture?.name === 'raiseFinger'} />
        {gesture?.name === 'switch' && env > 0.5 && (
          <g transform="translate(15 -300)">
            <rect x={-65} y={-40} width={130} height={85} rx={14} fill="#242936" stroke="#9ef2ff" strokeWidth={5} />
            <circle cx={-25} cy={2} r={14} fill="#ff4757" />
            <circle cx={28} cy={2} r={14} fill="#ffe14a" />
          </g>
        )}
        {gesture?.name === 'book' && env > 0.4 && (
          <g transform="translate(0 -320) rotate(-5)">
            <path d="M -115 -75 L 0 -45 L 115 -75 L 100 70 L 0 45 L -100 70 Z" fill="#17101e" stroke="#9d63d8" strokeWidth={7} />
            <path d="M 0 -45 L 0 45" stroke="#9d63d8" strokeWidth={5} />
          </g>
        )}
        <path d="M -45 -475 L -40 -420 Q 0 -390 40 -420 L 45 -475" fill={pal.skin} stroke={OUT} strokeWidth={7} />
        <g transform={`translate(0 ${-560 + state.head.y}) rotate(${headRot})`}>
          {kind === 'doom' && <path d="M -125 -80 Q 0 -205 125 -80 L 105 65 Q 0 -20 -105 65 Z" fill="#1d4a2e" stroke={OUT} strokeWidth={8} />}
          <ellipse cx={-103} cy={25} rx={24} ry={35} fill={pal.skin} stroke={OUT} strokeWidth={6} />
          <ellipse cx={103} cy={25} rx={24} ry={35} fill={pal.skin} stroke={OUT} strokeWidth={6} />
          <ellipse cx={0} cy={0} rx={105} ry={126} fill={pal.skin} stroke={OUT} strokeWidth={8} />
          <path d="M -80 50 Q -60 105 0 116 Q 60 105 80 50 Q 55 92 0 96 Q -55 92 -80 50" fill={pal.shade} opacity={0.45} />
          {kind !== 'peter' && <path d="M -100 -65 Q -70 -150 5 -145 Q 90 -145 108 -58 Q 65 -115 20 -112 Q -40 -125 -100 -65" fill={pal.hair} stroke={OUT} strokeWidth={6} />}
          {kind === 'peter' && <path d="M -105 -62 Q -90 -150 0 -148 Q 100 -150 106 -55 Q 55 -125 -5 -105 Q -70 -120 -105 -62" fill={pal.hair} stroke={OUT} strokeWidth={6} />}
          {kind === 'strange' && <path d="M -88 55 Q -65 135 0 145 Q 65 135 88 55 Q 55 112 0 116 Q -55 112 -88 55" fill="#30343d" opacity={0.92} />}
          <path d="M -5 25 L -17 62 L 10 65" fill="none" stroke={pal.shade} strokeWidth={6} strokeLinecap="round" />
          {[-1, 1].map((sgn) => {
            const ex = sgn * 40;
            const eyeColor = kind === 'doom' ? '#08080a' : pal.iris;
            return (
              <g key={sgn}>
                <path d={`M ${ex - 28} ${-7 + state.emo.brow * 6} Q ${ex} ${-20 + state.emo.tilt * sgn * 0.25} ${ex + 28} ${-7 - state.emo.brow * 6}`} fill="none" stroke={pal.hair} strokeWidth={10} strokeLinecap="round" />
                <ellipse cx={ex} cy={16} rx={27} ry={Math.max(1.2, 16 * open)} fill="#f4eee4" stroke={OUT} strokeWidth={4} />
                {open > 0.16 && <circle cx={ex + lookX * sgn * 0.25} cy={16 + lookY} r={redEyes ? 9 : 7} fill={redEyes ? '#ff2738' : eyeColor} />}
              </g>
            );
          })}
          {kind === 'doom' && <path d="M -65 -28 L -42 62 L -54 91" fill="none" stroke="#e4bda0" strokeWidth={5} strokeLinecap="round" />}
          {kind === 'tony' && <path d="M -26 83 Q 0 102 26 83 Q 18 122 0 122 Q -18 122 -26 83" fill="#171119" />}
          {state.mouth.press ? (
            <path d="M -30 78 L 30 78" stroke={OUT} strokeWidth={7} strokeLinecap="round" />
          ) : mouthOpen > 0.08 ? (
            <ellipse cx={0} cy={80} rx={30 + mouthOpen * 6} ry={6 + mouthOpen * 25} fill="#37141b" stroke={OUT} strokeWidth={5} />
          ) : (
            <path d={`M -31 78 Q 0 ${78 + state.emo.smile * 25} 31 78`} fill="none" stroke={OUT} strokeWidth={6} strokeLinecap="round" />
          )}
          {state.emo.tilt < -8 && state.emo.open > 0.2 && <path d="M -65 -5 Q -80 45 -60 78" fill="none" stroke="#8ee8ff" strokeWidth={6} opacity={0.8} />}
          {masked && (
            <g transform={`translate(${maskP * 220} ${-maskP * 130}) rotate(${maskP * 35})`} opacity={1 - maskP}>
              <path d="M -102 -100 Q 0 -150 102 -100 L 94 80 Q 55 140 0 145 Q -55 140 -94 80 Z" fill="#98a2ab" stroke={OUT} strokeWidth={9} />
              <path d="M -84 -78 L 84 -78 L 75 -30 L -75 -30 Z" fill="#6f7982" />
              <path d="M -68 17 L -18 10 L -20 28 L -64 31 Z M 68 17 L 18 10 L 20 28 L 64 31 Z" fill="#07080b" />
              <path d="M -45 69 L 45 69 M -40 84 L 40 84 M -32 99 L 32 99 M -25 62 L -25 108 M 0 60 L 0 110 M 25 62 L 25 108" stroke="#313841" strokeWidth={6} />
              <path d="M 0 -135 L 0 135" stroke="#c6cdd3" strokeWidth={5} opacity={0.65} />
            </g>
          )}
        </g>
      </g>
    </g>
  );
}

