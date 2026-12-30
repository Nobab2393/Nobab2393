import type { CSSProperties } from 'react';

// ---------- Character "Rahim": 2D cel-shaded, locked design ----------

export type ExprName =
  | 'calm'
  | 'greedy'
  | 'smirk'
  | 'worried'
  | 'scared'
  | 'shock'
  | 'pain'
  | 'cry'
  | 'sad'
  | 'fake'
  | 'furious'
  | 'sly';

export type PoseName = 'idle' | 'walk' | 'hunch' | 'eat' | 'hold' | 'fear' | 'pain' | 'fist' | 'slump';

type MouthName = 'closed' | 'smile' | 'grin' | 'smirk' | 'frown' | 'tremble' | 'o' | 'grit';

interface ExprDef {
  inner: number; // inner brow raise (+) / furrow (-) in degrees
  dy: number; // brow height shift (px, negative = up)
  rdy: number; // extra right-brow shift (one brow up)
  lid: number; // eyelid cover 0 (wide) .. 1 (shut)
  px: number; // pupil x offset
  py: number; // pupil y offset
  pr: number; // pupil radius
  mouth: MouthName;
  blush: number;
  tears: boolean;
  sweat: boolean;
  steam: boolean;
}

interface PoseDef {
  uL: number; // left upper arm angle
  fL: number; // left forearm angle (relative)
  uR: number;
  fR: number;
  body: number; // upper-body lean
  head: number; // head tilt
}

const SKIN = '#e8a673';
const SKIN_SH = '#b96d43';
const HAIR = '#2a1d3d';
const HAIR_SH = '#171026';
const SHIRT = '#2bb3a0';
const SHIRT_SH = '#17776b';
const PANTS = '#3f4f86';
const PANTS_SH = '#2a3664';
const SHOE = '#5a3324';
const LINE = '#1b1630';
const CHILI = '#e63946';
const WHITE = '#fffaf0';
const TEAR = '#8fd8ff';
const TR = 'transform .35s cubic-bezier(.3,1.25,.5,1)';

const BASE: ExprDef = {
  inner: 0, dy: 0, rdy: 0, lid: 0.12, px: 0, py: 0, pr: 4.2,
  mouth: 'closed', blush: 0, tears: false, sweat: false, steam: false,
};
const X = (p: Partial<ExprDef>): ExprDef => ({ ...BASE, ...p });

export const EXPR: Record<ExprName, ExprDef> = {
  calm: X({}),
  greedy: X({ inner: -4, dy: -1, lid: 0.35, px: 3, mouth: 'smirk' }),
  smirk: X({ dy: -1, rdy: -4, lid: 0.35, px: -1, mouth: 'smirk' }),
  worried: X({ inner: 14, dy: -3, lid: 0.08, py: 1, pr: 3.6, mouth: 'frown' }),
  scared: X({ inner: 18, dy: -7, lid: 0, pr: 2.2, mouth: 'tremble', sweat: true }),
  shock: X({ inner: 10, dy: -10, lid: 0, pr: 2.4, mouth: 'o' }),
  pain: X({ inner: -12, dy: 2, lid: 0.6, py: 1, pr: 3.4, mouth: 'grit', blush: 0.8, sweat: true, steam: true }),
  cry: X({ inner: 22, dy: -2, lid: 0.5, py: 2, pr: 3.8, mouth: 'tremble', blush: 0.4, tears: true }),
  sad: X({ inner: 18, dy: -1, lid: 0.45, py: 2, pr: 3.8, mouth: 'frown', tears: true }),
  fake: X({ lid: 0.55, mouth: 'grin' }),
  furious: X({ inner: -18, dy: 3, lid: 0.3, pr: 3.2, mouth: 'grit', blush: 1, steam: true }),
  sly: X({ dy: -1, rdy: -4, lid: 0.4, px: -3, mouth: 'smirk' }),
};

export const POSE: Record<PoseName, PoseDef> = {
  idle: { uL: 6, fL: 12, uR: -6, fR: -12, body: 0, head: 0 },
  walk: { uL: 8, fL: 14, uR: -8, fR: -14, body: 2, head: 0 },
  hunch: { uL: 14, fL: 30, uR: -14, fR: -30, body: 12, head: 16 },
  eat: { uL: -14, fL: 20, uR: 100, fR: 114, body: -2, head: -12 },
  hold: { uL: -25, fL: -55, uR: 25, fR: 55, body: 0, head: -4 },
  fear: { uL: 140, fL: 40, uR: -140, fR: -40, body: -6, head: -6 },
  pain: { uL: -30, fL: 24, uR: 30, fR: -24, body: 8, head: 10 },
  fist: { uL: 10, fL: 20, uR: -100, fR: -80, body: -3, head: -4 },
  slump: { uL: 20, fL: 35, uR: -20, fR: -35, body: 10, head: 20 },
};

const fade = (on: boolean): CSSProperties => ({ opacity: on ? 1 : 0, transition: 'opacity .3s' });

function Mouth({ m }: { m: MouthName }) {
  const o = (k: MouthName): CSSProperties => ({ opacity: m === k ? 1 : 0, transition: 'opacity .15s' });
  return (
    <g>
      <path d="M90,86 Q100,88 110,86" fill="none" stroke={LINE} strokeWidth={3.2} strokeLinecap="round" style={o('closed')} />
      <path d="M86,82 Q100,96 114,82" fill="none" stroke={LINE} strokeWidth={3.2} strokeLinecap="round" style={o('smile')} />
      <path d="M84,80 Q100,101 116,80 Z" fill={WHITE} stroke={LINE} strokeWidth={3} strokeLinejoin="round" style={o('grin')} />
      <path d="M90,87 Q100,89 110,80" fill="none" stroke={LINE} strokeWidth={3.2} strokeLinecap="round" style={o('smirk')} />
      <path d="M87,93 Q100,82 113,93" fill="none" stroke={LINE} strokeWidth={3.2} strokeLinecap="round" style={o('frown')} />
      <g className="tremble-mouth">
        <path
          d="M87,89 L91,85 L95,89 L100,85 L105,89 L109,85 L113,89"
          fill="none"
          stroke={LINE}
          strokeWidth={3}
          strokeLinejoin="round"
          style={o('tremble')}
        />
      </g>
      <ellipse cx={100} cy={89} rx={5.5} ry={7.5} fill="#5a1f2e" stroke={LINE} strokeWidth={3} style={o('o')} />
      <g style={o('grit')}>
        <rect x={86} y={84} width={28} height={10} rx={2.5} fill={WHITE} stroke={LINE} strokeWidth={3} />
        <line x1={96} y1={84} x2={96} y2={94} stroke={LINE} strokeWidth={2} />
        <line x1={104} y1={84} x2={104} y2={94} stroke={LINE} strokeWidth={2} />
      </g>
    </g>
  );
}

function Brow({ left, e }: { left: boolean; e: ExprDef }) {
  const cx = left ? 84 : 116;
  const d = left ? 'M74,50 Q84,45 94,50' : 'M106,50 Q116,45 126,50';
  const rot = left ? -e.inner : e.inner;
  const dy = e.dy + (left ? 0 : e.rdy);
  return (
    <path
      d={d}
      fill="none"
      stroke={LINE}
      strokeWidth={4.2}
      strokeLinecap="round"
      style={{ transform: `translateY(${dy}px) rotate(${rot}deg)`, transformOrigin: `${cx}px 50px`, transition: TR }}
    />
  );
}

function Eye({ cx, e }: { cx: number; e: ExprDef }) {
  return (
    <g>
      <ellipse cx={cx} cy={66} rx={8} ry={7.5} fill={WHITE} stroke={LINE} strokeWidth={2.8} />
      <circle
        cx={cx}
        cy={66}
        r={e.pr}
        fill={LINE}
        style={{ transform: `translate(${e.px}px, ${e.py}px)`, transition: TR }}
      />
      <circle cx={cx + 2} cy={63} r={1.1} fill={WHITE} style={{ transform: `translate(${e.px}px, ${e.py}px)`, transition: TR }} />
      {/* expression lid (emotional half-close) */}
      <rect
        x={cx - 9}
        y={57}
        width={18}
        height={17}
        fill={SKIN}
        style={{ transform: `scaleY(${e.lid})`, transformOrigin: `${cx}px 57px`, transition: 'transform .28s ease-out' }}
      />
      <rect
        x={cx - 8.5}
        y={55.8}
        width={17}
        height={2.4}
        rx={1}
        fill={LINE}
        style={{
          transform: `translateY(${e.lid * 17}px)`,
          opacity: e.lid > 0.03 ? 1 : 0,
          transition: 'transform .28s ease-out, opacity .2s',
        }}
      />
      {/* natural blink, every ~3.4s */}
      <rect
        className="blink-lid"
        x={cx - 9}
        y={57}
        width={18}
        height={17}
        fill={SKIN}
        style={{ transformOrigin: `${cx}px 57px` }}
      />
      <rect className="blink-line" x={cx - 8.5} y={65.5} width={17} height={2.2} rx={1} fill={LINE} />
    </g>
  );
}

function Head({ e }: { e: ExprDef }) {
  return (
    <g>
      {/* ears */}
      <circle cx={64} cy={66} r={7} fill={SKIN} stroke={LINE} strokeWidth={4} />
      <circle cx={136} cy={66} r={7} fill={SKIN} stroke={LINE} strokeWidth={4} />
      {/* steam from head (pain / fury) */}
      <g style={fade(e.steam)}>
        <circle className="steam" cx={70} cy={22} r={5} fill={WHITE} stroke={LINE} strokeWidth={2.5} />
        <circle className="steam" style={{ animationDelay: '.35s' }} cx={100} cy={10} r={5} fill={WHITE} stroke={LINE} strokeWidth={2.5} />
        <circle className="steam" style={{ animationDelay: '.7s' }} cx={130} cy={22} r={5} fill={WHITE} stroke={LINE} strokeWidth={2.5} />
      </g>
      {/* face base + one hard cel shadow shape */}
      <ellipse cx={100} cy={64} rx={36} ry={40} fill={SKIN} stroke={LINE} strokeWidth={4.5} />
      <path d="M106,30 Q132,42 131,68 Q130,92 100,100 Q120,90 122,68 Q122,42 106,30 Z" fill={SKIN_SH} />
      {/* blush */}
      <circle cx={74} cy={82} r={6.5} fill="#ff5d6c" style={{ opacity: e.blush * 0.75, transition: 'opacity .3s' }} />
      <circle cx={126} cy={82} r={6.5} fill="#ff5d6c" style={{ opacity: e.blush * 0.75, transition: 'opacity .3s' }} />
      {/* hair + cel shadow + highlight */}
      <path d="M63,60 Q58,22 100,22 Q142,22 137,60 Q132,44 118,40 Q104,46 92,38 Q76,44 63,60 Z" fill={HAIR} stroke={LINE} strokeWidth={4} strokeLinejoin="round" />
      <path d="M92,38 Q104,46 118,40 Q132,44 137,60 Q128,50 112,48 Q100,46 92,38 Z" fill={HAIR_SH} />
      <path d="M76,36 Q84,28 98,27" fill="none" stroke="#ffffff" strokeOpacity={0.45} strokeWidth={3.2} strokeLinecap="round" />
      {/* nose */}
      <path d="M100,70 q-3,6 1,8" fill="none" stroke={LINE} strokeWidth={2.5} strokeLinecap="round" />
      {/* brows + eyes */}
      <Brow left e={e} />
      <Brow left={false} e={e} />
      <Eye cx={84} e={e} />
      <Eye cx={116} e={e} />
      {/* mouth */}
      <Mouth m={e.mouth} />
      {/* tears fall with gravity */}
      <g style={fade(e.tears)}>
        <path className="tear" d="M78,73 Q73,81 78,85 Q83,81 78,73Z" fill={TEAR} stroke={LINE} strokeWidth={1.8} />
        <path className="tear b" d="M122,73 Q117,81 122,85 Q127,81 122,73Z" fill={TEAR} stroke={LINE} strokeWidth={1.8} />
      </g>
      {/* sweat */}
      <g style={fade(e.sweat)}>
        <path className="sweat" d="M136,34 Q131,42 136,46 Q141,42 136,34Z" fill="#9fe6ff" stroke={LINE} strokeWidth={2} />
      </g>
    </g>
  );
}

function Limb({ x, u, f, cls, chili = false }: { x: number; u: number; f: number; cls?: string; chili?: boolean }) {
  const hy = 118;
  const ey = 160;
  const wy = 198;
  return (
    <g className={cls} style={{ transformOrigin: `${x}px ${hy}px` }}>
      <g style={{ transform: `rotate(${u}deg)`, transformOrigin: `${x}px ${hy}px`, transition: TR }}>
        <line x1={x} y1={hy} x2={x} y2={ey} stroke={LINE} strokeWidth={21} strokeLinecap="round" />
        <line x1={x} y1={hy} x2={x} y2={ey} stroke={SHIRT} strokeWidth={14} strokeLinecap="round" />
        <g style={{ transform: `rotate(${f}deg)`, transformOrigin: `${x}px ${ey}px`, transition: TR }}>
          <line x1={x} y1={ey} x2={x} y2={wy} stroke={LINE} strokeWidth={15} strokeLinecap="round" />
          <line x1={x} y1={ey} x2={x} y2={wy} stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
          {chili && (
            <path
              d={`M${x - 4},${wy} Q${x + 4},${wy + 14} ${x},${wy + 26} Q${x - 4},${wy + 14} ${x - 4},${wy} Z`}
              fill={CHILI}
              stroke={LINE}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          )}
          <circle cx={x} cy={wy + 6} r={9} fill={SKIN} stroke={LINE} strokeWidth={3.5} />
        </g>
      </g>
    </g>
  );
}

function Leg({ x, cls }: { x: number; cls?: string }) {
  return (
    <g className={cls} style={{ transformOrigin: `${x}px 196px` }}>
      <rect x={x - 12} y={194} width={24} height={88} rx={9} fill={PANTS} stroke={LINE} strokeWidth={4} />
      <rect x={x + 3} y={200} width={8} height={76} rx={4} fill={PANTS_SH} />
      <path
        d={`M${x - 18},282 Q${x - 18},273 ${x - 6},273 L${x + 12},273 Q${x + 19},276 ${x + 19},283 Q${x + 18},290 ${x + 10},290 L${x - 12},290 Q${x - 18},290 ${x - 18},282 Z`}
        fill={SHOE}
        stroke={LINE}
        strokeWidth={4}
        strokeLinejoin="round"
      />
    </g>
  );
}

export interface CharacterProps {
  expr?: ExprName;
  pose?: PoseName;
  walk?: boolean;
  shake?: boolean;
  chili?: boolean;
  className?: string;
}

export function Character({ expr = 'calm', pose = 'idle', walk = false, shake = false, chili = false, className }: CharacterProps) {
  const e = EXPR[expr];
  const p = POSE[pose];
  return (
    <svg viewBox="0 0 200 300" className={className} style={{ overflow: 'visible' }}>
      <g className={shake ? 'shake' : undefined}>
        {/* legs stay planted; they swing only while walking */}
        <Leg x={88} cls={walk ? 'walk-a' : undefined} />
        <Leg x={112} cls={walk ? 'walk-b' : undefined} />
        {/* upper body leans around the hips */}
        <g style={{ transform: `rotate(${p.body}deg)`, transformOrigin: '100px 196px', transition: TR }}>
          <g className="breathe">
            {/* neck + chin shadow */}
            <rect x={92} y={94} width={16} height={18} fill={SKIN_SH} />
            {/* torso */}
            <path d="M74,110 Q100,102 126,110 L130,202 Q100,211 70,202 Z" fill={SHIRT} stroke={LINE} strokeWidth={4.5} strokeLinejoin="round" />
            <path d="M116,108 Q126,110 128,112 L130,202 Q120,206 113,204 Q120,160 116,108 Z" fill={SHIRT_SH} />
            <path d="M90,108 Q100,120 110,108" fill="none" stroke={LINE} strokeWidth={3} strokeLinecap="round" />
            {/* belt */}
            <rect x={72} y={194} width={56} height={8} fill="#5b3a29" stroke={LINE} strokeWidth={2.5} />
            {/* head */}
            <g style={{ transform: `rotate(${p.head}deg)`, transformOrigin: '100px 104px', transition: TR }}>
              <Head e={e} />
            </g>
            {/* arms in front of the body */}
            <Limb x={76} u={p.uL} f={p.fL} cls={walk ? 'arm-b' : undefined} />
            <Limb x={124} u={p.uR} f={p.fR} cls={walk ? 'arm-a' : undefined} chili={chili} />
          </g>
        </g>
      </g>
    </svg>
  );
}
