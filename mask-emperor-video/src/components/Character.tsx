import { useId } from 'react';
import type { CharKey, Hand } from '../engine/types';
import { clamp, lerp } from '../engine/types';
import type { CharVisual } from '../engine/acting';

const OL = '#1a1220';
const SW = 6;

interface Pal {
  skin: string; shade: string; hair: string; cloth: string; clothShade: string; trim: string; iris: string;
}
const PAL: Record<CharKey, Pal> = {
  tyrant: { skin: '#e4b08c', shade: '#c48862', hair: '#2a2430', cloth: '#3b2a6b', clothShade: '#261a4d', trim: '#c28a3c', iris: '#4a3a2a' },
  mentor: { skin: '#efc19d', shade: '#cf9573', hair: '#3b2c26', cloth: '#1f3a68', clothShade: '#142848', trim: '#ffb02e', iris: '#3a2a1e' },
  arin: { skin: '#e3b08c', shade: '#c28a68', hair: '#3b2c26', cloth: '#5a5a66', clothShade: '#40404a', trim: '#8a1b1b', iris: '#3a2a1e' },
  kai: { skin: '#b8794f', shade: '#935a38', hair: '#1b1512', cloth: '#f08a24', clothShade: '#c2650f', trim: '#1fa6a0', iris: '#3b2a1e' },
  kaiTeen: { skin: '#b8794f', shade: '#935a38', hair: '#1b1512', cloth: '#e5c13a', clothShade: '#b8962a', trim: '#ffffff', iris: '#3b2a1e' },
  orren: { skin: '#8c5c3e', shade: '#6c4129', hair: '#ececf2', cloth: '#1b7f86', clothShade: '#135a60', trim: '#e0b23a', iris: '#2b1d14' },
  nia: { skin: '#b8794f', shade: '#935a38', hair: '#1b1512', cloth: '#ee6fa6', clothShade: '#c24d82', trim: '#ffffff', iris: '#3b2a1e' },
};

const HEAD = 'M -118,-20 C -118,-130 -70,-150 0,-150 C 70,-150 118,-130 118,-20 C 118,70 80,135 0,142 C -80,135 -118,70 -118,-20 Z';
const SHADE = 'M 118,-30 C 118,70 80,135 0,142 C 60,112 92,60 90,-30 Z';
const TORSO = 'M -176,60 C -176,10 -130,-14 -52,-20 L 52,-20 C 130,-14 176,10 176,60 L 196,560 L -196,560 Z';
const TORSO_SH = 'M 176,60 L 196,560 L 92,560 C 122,300 132,140 122,-8 C 152,0 176,20 176,60 Z';

/* ---------------- IK arm ---------------- */
function ik(sx: number, sy: number, h: Hand, side: number, l1 = 190, l2 = 190) {
  let dx = h.x - sx;
  let dy = h.y - sy;
  let d = Math.hypot(dx, dy);
  const max = l1 + l2 - 2;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const hx = sx + dx;
  const hy = sy + dy;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * Math.max(d, 1));
  const hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / Math.max(d, 1);
  const uy = dy / Math.max(d, 1);
  const px = -uy;
  const py = ux;
  const c1 = { x: sx + ux * a + px * hh, y: sy + uy * a + py * hh };
  const c2 = { x: sx + ux * a - px * hh, y: sy + uy * a - py * hh };
  const sc = (e: { x: number; y: number }) => e.y + side * e.x * 0.8;
  const e = sc(c1) > sc(c2) ? c1 : c2;
  return { e, hx, hy, ang: (Math.atan2(hy - e.y, hx - e.x) * 180) / Math.PI };
}

function HandSvg({ x, y, ang, shape, fill, shade }: { x: number; y: number; ang: number; shape: Hand['shape']; fill: string; shade: string }) {
  const st = { stroke: OL, strokeWidth: 5, strokeLinejoin: 'round' as const };
  const finger = (yy: number, len = 34) => (
    <rect key={yy} x={14} y={yy} width={len} height={13} rx={6.5} fill={fill} {...st} />
  );
  return (
    <g transform={`translate(${x},${y}) rotate(${ang})`}>
      {shape === 'open' && (
        <>
          {[-22, -8, 6, 20].map((yy) => finger(yy, yy === -8 || yy === 6 ? 40 : 34))}
          <circle r={27} fill={fill} {...st} />
          <ellipse cx={4} cy={-26} rx={10} ry={16} fill={fill} {...st} transform="rotate(-30 4 -26)" />
          <path d="M -6,8 Q 6,22 20,10 L 20,24 Q 4,32 -14,22 Z" fill={shade} opacity={0.0} />
        </>
      )}
      {shape === 'flat' && (
        <>
          <rect x={14} y={-22} width={48} height={44} rx={14} fill={fill} {...st} />
          <circle r={27} fill={fill} {...st} />
          <path d="M 30,-22 L 30,22 M 46,-22 L 46,22" stroke={OL} strokeWidth={3} />
        </>
      )}
      {shape === 'point' && (
        <>
          <rect x={16} y={-8} width={52} height={15} rx={7.5} fill={fill} {...st} />
          <circle r={28} fill={fill} {...st} />
          <path d="M 12,-12 L 12,14 M 22,-14 L 22,16" stroke={OL} strokeWidth={3} opacity={0} />
          <ellipse cx={6} cy={-26} rx={9} ry={14} fill={fill} {...st} transform="rotate(-20 6 -26)" />
        </>
      )}
      {shape === 'fist' && (
        <>
          <circle r={29} fill={fill} {...st} />
          <path d="M 14,-18 L 14,18 M 4,-22 L 4,22" stroke={OL} strokeWidth={3.5} />
          <ellipse cx={-4} cy={-24} rx={11} ry={13} fill={fill} {...st} />
        </>
      )}
      {shape === 'relaxed' && (
        <>
          <ellipse cx={14} cy={3} rx={24} ry={20} fill={fill} {...st} />
          <circle r={24} fill={fill} {...st} />
          <path d="M 18,-8 L 30,-8 M 18,4 L 32,4 M 18,16 L 28,16" stroke={OL} strokeWidth={3} />
        </>
      )}
    </g>
  );
}

/* ---------------- Face pieces ---------------- */
function Eye({ s, v, p, turnX }: { s: 1 | -1; v: CharVisual; p: Pal; turnX: number }) {
  const id = useId().replace(/:/g, '');
  const e = v.emo;
  const rx = 31;
  const ry = 35 * (e.eye > 1 ? 1 + (e.eye - 1) * 0.7 : 1);
  const open = clamp(Math.min(e.eye, 1) * (1 - v.blink));
  const cover = 1 - open;
  const base = -ry + 2 * ry * cover;
  const inner = base + e.slant * ry * 0.9;
  const yL = s === -1 ? base : inner;
  const yR = s === -1 ? inner : base;
  const ex = s * 56 + turnX;
  const ey = -8;
  const ph = v.key === 'tyrant' && v.extras.dark;
  const px = v.look.x * 9;
  const py = v.look.y * 8;
  const pr = 14 * e.pupil;
  const wobble = Math.sin(v.t * 3.1 + s) * 0.6;
  return (
    <g transform={`translate(${ex},${ey})`}>
      <clipPath id={`eye${id}`}><ellipse rx={rx} ry={ry} /></clipPath>
      <ellipse rx={rx} ry={ry} fill={ph ? '#0b0710' : '#fff'} />
      <g clipPath={`url(#eye${id})`}>
        {ph ? (
          <>
            <ellipse cx={px * 0.6} cy={py * 0.6} rx={rx} ry={ry} fill="#07040b" />
            <path d={`M ${-rx + 6},${-ry * 0.5} Q 0,${-ry * 0.2} ${rx - 6},${-ry * 0.5}`} stroke="#3a1d5c" strokeWidth={5} fill="none" opacity={0.9} />
            {v.extras.red && <circle cx={px} cy={py} r={pr * 1.1} fill="#ff2f2f" />}
            <circle cx={px - 6} cy={py - 8} r={4.5} fill="#fff" opacity={0.85} />
          </>
        ) : (
          <>
            <circle cx={px + wobble} cy={py} r={pr + 9} fill={v.extras.red ? '#ff3b2e' : p.iris} />
            <circle cx={px + wobble} cy={py} r={pr} fill="#120a10" />
            <circle cx={px - 5 + wobble} cy={py - 6} r={4.6} fill="#fff" />
            {v.extras.tears > 0 && <path d={`M ${-rx},${ry - 10} Q 0,${ry - 18} ${rx},${ry - 10} L ${rx},${ry} L ${-rx},${ry} Z`} fill="#9fe3ff" opacity={0.55} />}
          </>
        )}
        <polygon points={`${-rx - 8},${-ry - 8} ${rx + 8},${-ry - 8} ${rx + 8},${yR} ${-rx - 8},${yL}`} fill={p.skin} />
        <path d={`M ${-rx - 8},${yL} L ${rx + 8},${yR}`} stroke={OL} strokeWidth={7} />
        {cover < 0.98 && cover > 0.02 && (
          <path d={`M ${-rx - 8},${yL + 6} L ${rx + 8},${yR + 6}`} stroke={p.shade} strokeWidth={4} opacity={0.0} />
        )}
      </g>
      <ellipse rx={rx} ry={ry} fill="none" stroke={OL} strokeWidth={5} />
      {cover > 0.9 && (
        <path d={`M ${-rx},${ry * 0.15} Q 0,${ry * 0.55} ${rx},${ry * 0.15}`} stroke={OL} strokeWidth={6} fill="none" strokeLinecap="round" />
      )}
    </g>
  );
}

function Brow({ s, v, color, turnX }: { s: 1 | -1; v: CharVisual; color: string; turnX: number }) {
  const e = v.emo;
  let y = -64 + e.brow * 16;
  let rot = s === -1 ? e.tilt : -e.tilt;
  if (s === 1) { y -= e.asym * 15; rot -= e.asym * 8; }
  return (
    <g transform={`translate(${s * 58 + turnX},${y}) rotate(${rot})`}>
      <rect x={-31} y={-8} width={62} height={16} rx={8} fill={color} stroke={OL} strokeWidth={4.5} />
    </g>
  );
}

function Mouth({ v, p, beard }: { v: CharVisual; p: Pal; beard: boolean }) {
  const id = useId().replace(/:/g, '');
  const { w, h, round, press, smile } = v.mouth;
  const hw = (w * (1 - 0.35 * round)) / 2;
  const cy = -smile * 9;
  const mid = smile * 9;
  const y0 = 84 + h * 0.12;
  if (h < 2) {
    return (
      <g transform={`translate(0,${y0})`}>
        <path
          d={`M ${-hw},${cy} Q 0,${cy + 2 * (mid - cy) + 2} ${hw},${cy}`}
          stroke={beard ? '#1a1220' : OL}
          strokeWidth={press > 0.5 ? 8 : 6}
          fill="none"
          strokeLinecap="round"
        />
        {smile > 0.5 && <path d={`M ${hw + 2},${cy - 6} q 8,4 6,12`} stroke={OL} strokeWidth={4} fill="none" strokeLinecap="round" />}
      </g>
    );
  }
  const up = 4 + h * 0.33 * round * 1.2;
  const d = `M ${-hw},${cy} C ${-hw * 0.9},${cy - up} ${hw * 0.9},${cy - up} ${hw},${cy} C ${hw * 0.95},${cy + h * 1.28} ${-hw * 0.95},${cy + h * 1.28} ${-hw},${cy} Z`;
  return (
    <g transform={`translate(0,${y0})`}>
      <clipPath id={`m${id}`}><path d={d} /></clipPath>
      <path d={d} fill="#3b1020" />
      <g clipPath={`url(#m${id})`}>
        {round < 0.6 && <rect x={-hw} y={cy - up - 2} width={hw * 2} height={Math.min(h * 0.4 + 6, 14)} fill="#fff" />}
        <ellipse cx={0} cy={cy + h * 0.95} rx={hw * 0.55} ry={Math.max(4, h * 0.3)} fill="#e0707f" />
      </g>
      <path d={d} fill="none" stroke={OL} strokeWidth={5.5} strokeLinejoin="round" />
      <path d={`M ${-hw},${cy} C ${-hw * 0.9},${cy - up} ${hw * 0.9},${cy - up} ${hw},${cy}`} fill="none" stroke={p.shade} strokeWidth={0} />
    </g>
  );
}

/* ---------------- Mask (tyrant) ---------------- */
function Mask({ v }: { v: CharVisual }) {
  const glow = 1 - v.blink;
  const gh = 15 * glow;
  const red = v.extras.red;
  return (
    <g>
      <path d={HEAD} fill="#2b2b36" stroke={OL} strokeWidth={SW + 1} />
      <path d={SHADE} fill="#1b1b24" />
      <path d="M -112,-40 C -112,-120 -66,-143 0,-143 C 66,-143 112,-120 112,-40" fill="none" stroke="#c28a3c" strokeWidth={7} />
      <path d="M -14,-148 L 14,-148 L 9,30 L 0,52 L -9,30 Z" fill="#c28a3c" stroke={OL} strokeWidth={5} />
      <path d="M -110,-34 L 110,-34 L 100,6 L -100,6 Z" fill="#0c0a12" stroke={OL} strokeWidth={5} />
      {gh > 0.5 && (
        <>
          <rect x={-92} y={-14 - gh / 2 + 4} width={72} height={gh} rx={gh / 2} fill={red ? '#ff4040' : '#ffb02e'} />
          <rect x={20} y={-14 - gh / 2 + 4} width={72} height={gh} rx={gh / 2} fill={red ? '#ff4040' : '#ffb02e'} />
          <rect x={-92} y={-14 - gh / 2 + 4} width={72} height={gh * 0.35} rx={3} fill="#fff6c8" opacity={0.8} />
          <rect x={20} y={-14 - gh / 2 + 4} width={72} height={gh * 0.35} rx={3} fill="#fff6c8" opacity={0.8} />
        </>
      )}
      <path d="M -96,48 L -60,58 M -98,66 L -60,74 M -92,84 L -58,90 M 96,48 L 60,58 M 98,66 L 60,74 M 92,84 L 58,90" stroke="#c28a3c" strokeWidth={5} strokeLinecap="round" />
      <rect x={-34} y={72} width={68} height={40} rx={8} fill="#1b1b24" stroke={OL} strokeWidth={5} />
      {[-22, -11, 0, 11, 22].map((x) => <path key={x} d={`M ${x},76 L ${x},108`} stroke="#c28a3c" strokeWidth={3.5} />)}
      {[[-100, -92], [100, -92], [-104, 20], [104, 20]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={5} fill="#c28a3c" stroke={OL} strokeWidth={2.5} />)}
    </g>
  );
}

/* ---------------- Hair / beards per character ---------------- */
function HairBack({ k, p }: { k: CharKey; p: Pal }) {
  if (k === 'orren') return (<g><circle cx={0} cy={-170} r={34} fill={p.hair} stroke={OL} strokeWidth={5} /><path d="M -112,-40 C -125,40 -110,110 -70,130 L -70,40 Z M 112,-40 C 125,40 110,110 70,130 L 70,40 Z" fill={p.hair} stroke={OL} strokeWidth={5} /></g>);
  if (k === 'nia') return (<g><circle cx={-92} cy={-128} r={46} fill={p.hair} stroke={OL} strokeWidth={5} /><circle cx={92} cy={-128} r={46} fill={p.hair} stroke={OL} strokeWidth={5} /></g>);
  if (k === 'kaiTeen') return <path d="M -150,40 C -170,-110 -90,-200 0,-200 C 90,-200 170,-110 150,40 Z" fill="#b8962a" stroke={OL} strokeWidth={5} />;
  return null;
}

function HairFront({ k, p, hood }: { k: CharKey; p: Pal; hood: boolean }) {
  const st = { fill: p.hair, stroke: OL, strokeWidth: 5.5, strokeLinejoin: 'round' as const };
  switch (k) {
    case 'tyrant':
      return hood ? (
        <g>
          <path d="M -108,-70 C -80,-118 -30,-124 0,-120 C 40,-124 84,-112 108,-70 C 80,-96 30,-100 0,-98 C -40,-100 -84,-96 -108,-70 Z" {...st} />
          <path d="M -112,-60 C -104,-90 -96,-98 -88,-102 L -86,-60 Z M 112,-60 C 104,-90 96,-98 88,-102 L 86,-60 Z" fill="#c9c9d4" stroke={OL} strokeWidth={4} />
        </g>
      ) : null;
    case 'mentor':
      return (
        <g>
          <path d="M -124,-30 C -140,-150 -50,-190 20,-182 C 96,-176 138,-130 124,-30 C 112,-84 70,-112 0,-114 C -70,-112 -110,-84 -124,-30 Z" {...st} />
          <path d="M -20,-170 C 20,-176 60,-150 70,-116 C 40,-124 0,-136 -20,-170 Z" fill="#c9ccd6" stroke={OL} strokeWidth={4} />
        </g>
      );
    case 'arin':
      return (
        <g>
          <path d="M -126,-24 C -150,-130 -90,-200 -30,-190 L -10,-214 L 10,-188 L 40,-216 L 56,-184 C 120,-180 150,-110 126,-24 C 116,-80 76,-110 0,-112 C -70,-110 -112,-80 -126,-24 Z" {...st} />
          <path d="M -90,60 C -60,110 60,110 90,60 L 80,120 C 40,150 -40,150 -80,120 Z" fill={p.shade} opacity={0.38} />
        </g>
      );
    case 'kai':
      return (
        <g>
          <path d="M -122,-34 C -150,-120 -90,-180 -30,-176 C -10,-200 40,-200 56,-176 C 118,-176 152,-110 122,-34 C 110,-84 70,-100 0,-100 C -70,-100 -108,-84 -122,-34 Z" {...st} />
          {[-84, -40, 4, 48, 92].map((x, i) => <circle key={x} cx={x} cy={-148 - (i % 2) * 10} r={24} {...st} />)}
          <path d="M -124,-76 C -60,-106 60,-106 124,-76 L 124,-60 C 60,-90 -60,-90 -124,-60 Z" fill="#2e2a33" stroke={OL} strokeWidth={4.5} />
          <ellipse cx={-48} cy={-106} rx={40} ry={26} fill="#ffd34d" stroke={OL} strokeWidth={5.5} />
          <ellipse cx={48} cy={-106} rx={40} ry={26} fill="#ffd34d" stroke={OL} strokeWidth={5.5} />
          <ellipse cx={-48} cy={-106} rx={26} ry={15} fill="#3fc9c3" stroke={OL} strokeWidth={4} />
          <ellipse cx={48} cy={-106} rx={26} ry={15} fill="#3fc9c3" stroke={OL} strokeWidth={4} />
        </g>
      );
    case 'kaiTeen':
      return (
        <g>
          <path d="M -120,-40 C -148,-120 -86,-172 -26,-170 C -10,-192 38,-192 52,-170 C 112,-168 148,-110 120,-40 C 108,-88 68,-104 0,-104 C -68,-104 -106,-88 -120,-40 Z" {...st} />
          {[-76, -30, 18, 66].map((x, i) => <circle key={x} cx={x} cy={-138 - (i % 2) * 8} r={22} {...st} />)}
        </g>
      );
    case 'orren':
      return (
        <g>
          <path d="M -120,-30 C -134,-140 -50,-176 10,-172 C 90,-168 134,-124 120,-30 C 108,-82 66,-108 0,-110 C -66,-108 -106,-82 -120,-30 Z" {...st} />
          <path d="M -108,26 C -112,100 -70,160 0,172 C 70,160 112,100 108,26 C 96,70 70,96 40,100 C 20,92 -20,92 -40,100 C -70,96 -96,70 -108,26 Z" fill="#d9dbe4" stroke={OL} strokeWidth={5} />
          <path d="M -50,62 Q -24,50 0,58 Q 24,50 50,62 Q 24,72 0,68 Q -24,72 -50,62 Z" fill="#d9dbe4" stroke={OL} strokeWidth={4.5} />
        </g>
      );
    case 'nia':
      return (
        <g>
          <path d="M -118,-30 C -120,-120 -70,-150 0,-150 C 70,-150 120,-120 118,-30 C 100,-84 56,-104 0,-106 C -56,-104 -100,-84 -118,-30 Z" {...st} />
          <path d="M -30,-148 C -10,-130 20,-130 36,-148" stroke={p.trim} strokeWidth={9} fill="none" />
        </g>
      );
    default:
      return null;
  }
}

/* ---------------- Body / outfit ---------------- */
function Back({ k, p, hood }: { k: CharKey; p: Pal; hood: boolean }) {
  if (k === 'tyrant')
    return (
      <g>
        <path d="M -210,60 C -250,-120 -170,-260 0,-262 C 170,-260 250,-120 210,60 L 230,600 L -230,600 Z" fill={p.cloth} stroke={OL} strokeWidth={SW} />
        <path d="M 210,60 L 230,600 L 120,600 C 170,300 170,100 150,-120 C 200,-60 230,0 210,60 Z" fill={p.clothShade} />
        {!hood && null}
      </g>
    );
  if (k === 'orren')
    return (
      <g>
        <path d="M -230,60 C -250,-40 -200,-110 -150,-120 L -110,-10 L 110,-10 L 150,-120 C 200,-110 250,-40 230,60 L 240,600 L -240,600 Z" fill={p.clothShade} stroke={OL} strokeWidth={SW} />
        <path d="M -150,-120 L -110,-10 L -190,-10 Z M 150,-120 L 110,-10 L 190,-10 Z" fill={p.trim} opacity={0.0} />
        <path d="M -150,-120 C -200,-110 -250,-40 -230,60 M 150,-120 C 200,-110 250,-40 230,60" stroke={p.trim} strokeWidth={9} fill="none" />
      </g>
    );
  return null;
}

function Torso({ k, p, v }: { k: CharKey; p: Pal; v: CharVisual }) {
  const body = (fill: string, shade: string) => (
    <>
      <path d={TORSO} fill={fill} stroke={OL} strokeWidth={SW} strokeLinejoin="round" />
      <path d={TORSO_SH} fill={shade} />
    </>
  );
  switch (k) {
    case 'tyrant':
      return (
        <g>
          {body('#3a3d4a', '#262833')}
          <path d="M -120,0 L 120,0 L 100,230 L -100,230 Z" fill="#5a5f72" stroke={OL} strokeWidth={5} />
          <path d="M 120,0 L 100,230 L 50,230 L 70,0 Z" fill="#454a5c" />
          <path d="M -100,120 L 100,120 M -90,176 L 90,176" stroke="#c28a3c" strokeWidth={6} />
          <path d="M -150,-10 C -110,50 110,50 150,-10 L 175,60 C 100,130 -100,130 -175,60 Z" fill={p.cloth} stroke={OL} strokeWidth={SW} />
          <path d="M 150,-10 L 175,60 C 120,110 60,120 20,124 C 90,90 130,40 150,-10 Z" fill={p.clothShade} />
          <circle cx={0} cy={72} r={22} fill="#c28a3c" stroke={OL} strokeWidth={5} />
          <circle cx={0} cy={72} r={10} fill="#ffb02e" />
          <circle cx={-150} cy={34} r={58} fill="#3a3d4a" stroke={OL} strokeWidth={SW} />
          <circle cx={150} cy={34} r={58} fill="#3a3d4a" stroke={OL} strokeWidth={SW} />
          <path d="M 150,-24 A 58 58 0 0 1 150,92 A 40 58 0 0 0 150,-24 Z" fill="#262833" />
          <circle cx={-150} cy={34} r={42} fill="none" stroke="#c28a3c" strokeWidth={5} />
          <circle cx={150} cy={34} r={42} fill="none" stroke="#c28a3c" strokeWidth={5} />
        </g>
      );
    case 'mentor': {
      const pulse = 0.35 + 0.15 * Math.sin(v.t * 2.4);
      return (
        <g>
          {body('#1f3a68', '#142848')}
          <path d="M -60,-14 L 0,150 L 60,-14 Z" fill="#d8dde8" stroke={OL} strokeWidth={5} />
          <path d="M -60,-14 L -10,90 L -100,40 Z M 60,-14 L 10,90 L 100,40 Z" fill="#294b85" stroke={OL} strokeWidth={5} />
          <circle cx={0} cy={170} r={50} fill="#ffb02e" opacity={pulse} />
          <circle cx={0} cy={170} r={30} fill="#ffd36b" stroke={OL} strokeWidth={5} />
          <circle cx={0} cy={170} r={14} fill="#fff6d2" />
        </g>
      );
    }
    case 'arin':
      return (
        <g>
          {body('#5a5a66', '#40404a')}
          <path d="M -60,-14 Q 0,40 60,-14 L 40,-6 Q 0,20 -40,-6 Z" fill="#40404a" stroke={OL} strokeWidth={4} />
          <path d="M -120,150 L -70,120 L -80,190 Z M 90,250 L 140,230 L 110,300 Z" fill="#2c2c34" />
          <path d="M -40,100 C -10,120 30,100 50,140 C 60,190 20,230 -20,200 C -50,170 -60,130 -40,100 Z" fill="#9b1a22" />
          <path d="M 70,40 L 130,70 M -90,280 L -40,260" stroke="#9b1a22" strokeWidth={8} strokeLinecap="round" />
        </g>
      );
    case 'kai':
      return (
        <g>
          {body('#f08a24', '#c2650f')}
          <path d="M -40,-14 L 0,200 L 40,-14 Z" fill="#2e2a33" stroke={OL} strokeWidth={5} />
          <path d="M 0,60 L 0,300" stroke={OL} strokeWidth={5} />
          <path d="M -130,-4 C -90,60 90,60 130,-4 L 150,50 C 90,110 -90,110 -150,50 Z" fill="#1fa6a0" stroke={OL} strokeWidth={SW} />
          <path d="M 130,-4 L 150,50 C 110,84 70,96 40,98 C 90,70 120,30 130,-4 Z" fill="#14807b" />
          <path d="M -30,70 C -40,130 -34,190 -50,250 L -14,250 C -10,180 -16,120 -8,70 Z" fill="#1fa6a0" stroke={OL} strokeWidth={5} />
          <path d="M 80,150 L 140,150 L 140,196 L 80,196 Z" fill="#c2650f" stroke={OL} strokeWidth={4} opacity={0.8} />
        </g>
      );
    case 'kaiTeen':
      return (
        <g>
          {body('#e5c13a', '#b8962a')}
          <path d="M -110,-4 C -80,60 80,60 110,-4 L 130,50 C 80,100 -80,100 -130,50 Z" fill="#c9a42e" stroke={OL} strokeWidth={SW} />
          <path d="M -24,50 L -24,140 M 24,50 L 24,140" stroke="#fff" strokeWidth={7} strokeLinecap="round" />
          <path d="M -100,250 L 100,250 L 90,330 L -90,330 Z" fill="#b8962a" stroke={OL} strokeWidth={5} />
        </g>
      );
    case 'orren':
      return (
        <g>
          {body('#1b7f86', '#135a60')}
          <path d="M -70,-16 L 0,200 L 70,-16 Z" fill="#e8d9b0" stroke={OL} strokeWidth={5} />
          <path d="M -70,-16 L 0,200 M 70,-16 L 0,200" stroke="#e0b23a" strokeWidth={10} />
          <path d="M -190,200 L 190,150 L 190,210 L -190,260 Z" fill="#ec7a1f" stroke={OL} strokeWidth={5} />
          <path d="M 190,150 L 190,210 L 60,235 L 80,170 Z" fill="#b95a10" />
          <circle cx={0} cy={206} r={18} fill="#e0b23a" stroke={OL} strokeWidth={4} />
        </g>
      );
    case 'nia':
      return (
        <g>
          {body('#ee6fa6', '#c24d82')}
          <path d="M -90,-6 Q 0,70 90,-6 L 110,40 Q 0,120 -110,40 Z" fill="#fff" stroke={OL} strokeWidth={5} />
          <circle cx={0} cy={110} r={14} fill="#ffd34d" stroke={OL} strokeWidth={4} />
          <path d="M -60,260 L 60,260 M -60,300 L 60,300" stroke="#fff" strokeWidth={6} strokeDasharray="14 14" />
        </g>
      );
  }
}

/* ---------------- Face extras ---------------- */
function FaceExtras({ v }: { v: CharVisual }) {
  const x = v.extras;
  const t = v.t;
  return (
    <g>
      {x.scar && (
        <g stroke="#8a2f3a" strokeWidth={6} strokeLinecap="round" fill="none">
          <path d="M -92,10 L -48,76" />
          <path d="M -86,28 l 12,-8 M -76,44 l 12,-8 M -66,60 l 12,-8" strokeWidth={4} stroke={OL} />
        </g>
      )}
      {x.bruise && <ellipse cx={-70} cy={22} rx={32} ry={22} fill="#7a4b9c" opacity={0.55} />}
      {x.blood && (
        <g>
          <path d="M 60,16 C 74,26 82,40 74,58" stroke="#b01d28" strokeWidth={9} strokeLinecap="round" fill="none" />
          <path d="M -20,112 C -16,124 -14,136 -18,146 C -26,138 -26,124 -20,112 Z" fill="#b01d28" />
        </g>
      )}
      {x.tears > 0 &&
        [-1, 1].map((s) => {
          const ph = ((t * 0.55 + (s === 1 ? 0.4 : 0)) % 1);
          return (
            <g key={s} opacity={x.tears}>
              <path d={`M ${s * 62},30 L ${s * 62},${30 + ph * 62}`} stroke="#9fe3ff" strokeWidth={9} strokeLinecap="round" />
              <path d={`M ${s * 62},${44 + ph * 62} q -9,13 0,19 q 9,-6 0,-19 Z`} fill="#9fe3ff" stroke={OL} strokeWidth={2.5} />
            </g>
          );
        })}
    </g>
  );
}

/* ---------------- Held items ---------------- */
function Held({ v, L, R }: { v: CharVisual; L: { hx: number; hy: number }; R: { hx: number; hy: number } }) {
  const x = v.extras.holding;
  if (x === 'device') {
    const pulse = 0.55 + 0.45 * Math.abs(Math.sin(v.t * 6));
    return (
      <g transform={`translate(${R.hx + 6},${R.hy - 56})`}>
        <rect x={-38} y={-18} width={76} height={92} rx={14} fill="#2d3340" stroke={OL} strokeWidth={5} />
        <rect x={-38} y={44} width={76} height={30} rx={12} fill="#1b1f29" />
        <circle cx={0} cy={6} r={22} fill="#7a0f18" stroke={OL} strokeWidth={5} />
        <circle cx={0} cy={6} r={14} fill="#ff3b3b" opacity={pulse} />
        <path d="M -26,-30 L -26,-18 M 26,-30 L 26,-18" stroke="#3fc9c3" strokeWidth={6} strokeLinecap="round" />
      </g>
    );
  }
  if (x === 'book') {
    const mx = (L.hx + R.hx) / 2;
    const my = (L.hy + R.hy) / 2 - 62;
    const g = 0.5 + 0.5 * Math.sin(v.t * 3.2);
    return (
      <g transform={`translate(${mx},${my}) rotate(-6)`}>
        <rect x={-70} y={-86} width={140} height={172} rx={10} fill="#2a1418" stroke={OL} strokeWidth={6} />
        <rect x={-58} y={-74} width={116} height={148} rx={6} fill="#3d1c22" stroke="#c28a3c" strokeWidth={4} />
        <circle cx={0} cy={0} r={28} fill="none" stroke="#ff4a4a" strokeWidth={5} opacity={0.5 + 0.5 * g} />
        <path d="M 0,-26 L 22,18 L -22,18 Z" fill="none" stroke="#ff4a4a" strokeWidth={4} opacity={0.5 + 0.5 * g} />
        <circle cx={0} cy={0} r={46} fill="#ff2a2a" opacity={0.12 + 0.16 * g} />
      </g>
    );
  }
  return null;
}

/* ---------------- Main component ---------------- */
export function CharacterFigure({
  v, x, y, s, flip, tilt = 0,
}: { v: CharVisual; x: number; y: number; s: number; flip?: boolean; tilt?: number }) {
  const uid = useId().replace(/:/g, '');
  const k = v.key;
  const p = PAL[k];
  const e = v.extras;
  const turnX = v.head.turn * 22;
  const hs = k === 'nia' ? 1.08 : 1;
  const ds = v.ds;

  const shY = 22 - v.breath * 3;
  const SL = ik(-150, shY, v.L, -1);
  const SR = ik(150, shY, v.R, 1);
  const metal = k === 'tyrant';
  const sleeve = metal ? '#3a3d4a' : k === 'orren' ? '#1b7f86' : k === 'mentor' ? '#1f3a68' : k === 'arin' ? '#5a5a66' : p.cloth;
  const handFill = metal ? '#5a5f72' : p.skin;

  const arm = (A: ReturnType<typeof ik>, sx: number) => (
    <g>
      <path d={`M ${sx},${shY} L ${A.e.x},${A.e.y} L ${A.hx},${A.hy}`} stroke={OL} strokeWidth={54} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={`M ${sx},${shY} L ${A.e.x},${A.e.y} L ${A.hx},${A.hy}`} stroke={sleeve} strokeWidth={42} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {k === 'kai' && sx > 0 && (
        <path d={`M ${A.e.x},${A.e.y} L ${A.hx},${A.hy}`} stroke="#1fa6a0" strokeWidth={42} strokeLinecap="butt" fill="none" opacity={0} />
      )}
    </g>
  );

  // Dust (wipe + particles)
  const dust = e.dust;
  const dustClip = (() => {
    if (dust <= 0) return null;
    const xc = lerp(420, -520, dust);
    const pts: string[] = [];
    for (let yy = -420; yy <= 640; yy += 55) {
      const jag = Math.sin(yy * 0.37) * 26 + Math.sin(yy * 0.91) * 14;
      pts.push(`${xc - yy * 0.35 + jag},${yy}`);
    }
    return `M -700,-420 L ${pts.join(' L ')} L -700,640 Z`;
  })();

  const mask = e.mask;
  const maskFly = (() => {
    if (mask !== 'fly') return null;
    const q = clamp(e.maskP);
    const a = clamp(q / 0.25);
    const g = clamp((q - 0.25) / 0.75);
    return { x: a * 130 + g * 380, y: -60 * a + g * g * 2600, r: 12 * a + g * 300 };
  })();

  const body = (
    <g>
      <g transform={`translate(0,${-v.breath * 2})`}>
        <Back k={k} p={p} hood={e.hood} />
        {/* neck */}
        <path d="M -44,-70 L 44,-70 L 56,26 L -56,26 Z" fill={p.skin} stroke={OL} strokeWidth={SW} />
        <path d="M 44,-70 L 56,26 L 10,26 Z" fill={p.shade} />
        <Torso k={k} p={p} v={v} />
        {/* head */}
        <g transform={`translate(${v.head.x},${-170 + v.head.y + v.head.pull * 10}) rotate(${v.head.rot},0,112) scale(${hs * (1 - 0.05 * v.head.pull)})`}>
          {e.hood && (
            <g>
              <path d="M -150,56 C -176,-110 -100,-214 0,-216 C 100,-214 176,-110 150,56 C 120,110 -120,110 -150,56 Z" fill={p.cloth} stroke={OL} strokeWidth={SW} />
              <path d="M 150,56 C 176,-110 100,-214 0,-216 C 120,-190 140,-90 120,40 Z" fill={p.clothShade} />
            </g>
          )}
          <HairBack k={k} p={p} />
          <ellipse cx={-118} cy={4} rx={18} ry={28} fill={p.skin} stroke={OL} strokeWidth={5} />
          <ellipse cx={118} cy={4} rx={18} ry={28} fill={p.skin} stroke={OL} strokeWidth={5} />
          {mask === 'on' ? (
            <Mask v={v} />
          ) : (
            <g>
              <path d={HEAD} fill={p.skin} stroke={OL} strokeWidth={SW + 1} />
              <path d={SHADE} fill={p.shade} />
              <path d="M -112,-50 C -60,-84 60,-84 112,-50 L 112,-30 C 60,-60 -60,-60 -112,-30 Z" fill={p.shade} opacity={0.0} />
              <g transform={`translate(${turnX * 0.5},0)`}>
                <Brow s={-1} v={v} color={p.hair} turnX={0} />
                <Brow s={1} v={v} color={p.hair} turnX={0} />
                <Eye s={-1} v={v} p={p} turnX={0} />
                <Eye s={1} v={v} p={p} turnX={0} />
                <path d={`M ${-8 + turnX * 0.4},18 Q ${-16 + turnX * 0.4},42 ${-2 + turnX * 0.4},46 Q ${10 + turnX * 0.4},46 ${14 + turnX * 0.4},40`} stroke={OL} strokeWidth={5} fill="none" strokeLinecap="round" />
                <path d={`M ${14 + turnX * 0.4},26 Q ${18 + turnX * 0.4},38 ${14 + turnX * 0.4},40`} stroke={p.shade} strokeWidth={9} fill="none" strokeLinecap="round" />
                {k === 'mentor' && <path d="M -44,70 Q -22,60 0,66 Q 22,60 44,70 Q 22,76 0,74 Q -22,76 -44,70 Z" fill={p.hair} stroke={OL} strokeWidth={3.5} />}
                {k === 'tyrant' && <path d="M -30,64 Q 0,58 30,64" stroke={p.hair} strokeWidth={0} fill="none" />}
                <g transform={`translate(${turnX * 0.3},0)`}>
                  <Mouth v={v} p={p} beard={k === 'orren'} />
                </g>
              </g>
              <FaceExtras v={v} />
              <HairFront k={k} p={p} hood={e.hood} />
            </g>
          )}
        </g>
        {/* arms drawn last so hands cross the face for gestures */}
        {arm(SL, -150)}
        {arm(SR, 150)}
        <HandSvg x={SL.hx} y={SL.hy} ang={SL.ang} shape={v.L.shape} fill={handFill} shade={p.shade} />
        <HandSvg x={SR.hx} y={SR.hy} ang={SR.ang} shape={v.R.shape} fill={handFill} shade={p.shade} />
        {k === 'kai' && (
          <g transform={`translate(${SR.hx},${SR.hy}) rotate(${SR.ang})`}>
            <rect x={-50} y={-22} width={34} height={44} rx={10} fill="#d7dee8" stroke={OL} strokeWidth={5} />
            <circle cx={-33} cy={0} r={8} fill="#3fc9c3" stroke={OL} strokeWidth={3} />
          </g>
        )}
        <Held v={v} L={SL} R={SR} />
      </g>
      {/* mask flying off, drawn in character space */}
      {maskFly && (
        <g transform={`translate(${v.head.x + maskFly.x},${-170 + v.head.y + maskFly.y}) rotate(${maskFly.r})`}>
          <Mask v={{ ...v, blink: 0 }} />
        </g>
      )}
    </g>
  );

  const rot = v.swayRot + tilt;
  const sc = s * ds * (1 - 0.03 * v.shrink);
  return (
    <g transform={`translate(${x + v.dx + v.swayX * s},${y}) scale(${flip ? -sc : sc},${sc}) rotate(${rot},0,520)`}>
      {dust > 0 ? (
        <>
          <clipPath id={`dc${uid}`}><path d={dustClip ?? ''} /></clipPath>
          <g clipPath={`url(#dc${uid})`}>{body}</g>
          <DustParticles p={dust} uid={uid} color={PAL[k].skin} cloth={PAL[k].cloth} />
        </>
      ) : body}
    </g>
  );
}

function DustParticles({ p, uid, color, cloth }: { p: number; uid: string; color: string; cloth: string }) {
  const xc = lerp(420, -520, p);
  const items = [];
  for (let i = 0; i < 46; i++) {
    const r1 = Math.abs(Math.sin(i * 12.9898 + uid.length)) ;
    const r2 = Math.abs(Math.sin(i * 78.233 + 1.7));
    const yy = -420 + ((i * 53) % 1060);
    const bx = xc - yy * 0.35;
    const life = clamp(p * 1.0 - 0.0);
    const drift = (p - 0.02) * 300 * (0.4 + r1);
    items.push(
      <rect
        key={i}
        x={bx + drift * 0.9 - 6}
        y={yy - drift * (0.5 + r2) - 6}
        width={8 + r1 * 14}
        height={8 + r2 * 12}
        fill={i % 3 === 0 ? color : i % 3 === 1 ? cloth : '#cfc2d8'}
        stroke={OL}
        strokeWidth={2}
        opacity={clamp(1 - drift / 420) * clamp(life * 8)}
        transform={`rotate(${drift * (r1 - 0.5) * 1.2} ${bx} ${yy})`}
      />,
    );
  }
  return <g>{items}</g>;
}
