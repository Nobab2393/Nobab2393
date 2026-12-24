import type { CSSProperties } from 'react';
import {Emoji} from './Emoji';
import { Character, type ExprName, type PoseName } from './Character';

const LINE = '#1b1630';

// ---------- Beat system: each beat patches the character state from that local time on ----------
interface Resolved {
  expr: ExprName;
  pose: PoseName;
  walk: boolean;
  shake: boolean;
  chili: boolean;
  x: number; // stage position in %
}

const DEFAULT_STATE: Resolved = { expr: 'calm', pose: 'idle', walk: false, shake: false, chili: false, x: 10 };
type Beat = [number, Partial<Resolved>];

function resolve(beats: Beat[], l: number): Resolved {
  let s: Resolved = { ...DEFAULT_STATE };
  for (const [at, patch] of beats) {
    if (at > l) break;
    s = { ...s, ...patch };
  }
  return s;
}

function Rahim({ s, bottom = 26, width = 44 }: { s: Resolved; bottom?: number; width?: number }) {
  return (
    <div
      className="absolute aspect-[2/3]"
      style={{ left: `${s.x}%`, bottom: `${bottom}%`, width: `${width}%`, transition: 'left 1.1s ease-out' }}
    >
      <Character
        className="h-full w-full"
        expr={s.expr}
        pose={s.pose}
        walk={s.walk}
        shake={s.shake}
        chili={s.chili}
      />
    </div>
  );
}

// ---------- Shared living kitchen background ----------
function ChiliSVG({ glow = false }: { glow?: boolean }) {
  return (
    <svg viewBox="0 0 120 200" className="h-full w-full" style={{ overflow: 'visible' }}>
      {glow && (
        <g className="glow">
          <circle cx={60} cy={100} r={86} fill="#ff3b3b" opacity={0.12} />
          <circle cx={60} cy={100} r={66} fill="#ff3b3b" opacity={0.2} />
          <circle cx={60} cy={100} r={48} fill="#ff3b3b" opacity={0.3} />
        </g>
      )}
      <path
        d="M60,14 C82,14 92,36 88,60 C80,120 72,160 58,186 C54,194 46,194 44,186 C34,150 28,100 32,60 C34,34 44,14 60,14Z"
        fill={CHILI_RED}
        stroke={LINE}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <path d="M76,40 C86,60 84,110 66,180 C64,186 60,188 58,186 C72,160 80,120 82,60 Z" fill="#a4202c" />
      <path d="M48,40 C42,60 40,90 42,110 C43,96 46,70 52,50 Z" fill="#ffb3b8" />
      <path d="M54,14 Q58,4 68,6 L64,16 Q60,18 54,14Z" fill="#3a7d44" stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
    </svg>
  );
}
const CHILI_RED = '#e63946';

function Smoke({ left, bottom, n = 5 }: { left: number; bottom: number; n?: number }) {
  return (
    <div className="absolute" style={{ left: `${left}%`, bottom: `${bottom}%`, width: 0, height: 0 }}>
      {Array.from({ length: n }).map((_, i) => {
        const size = 22 + (i % 3) * 8;
        const dx = (i % 2 ? 1 : -1) * (10 + ((i * 7) % 14));
        return (
          <span
            key={i}
            className="puff absolute block rounded-full border-[3px] bg-white"
            style={
              {
                width: size,
                height: size,
                left: -size / 2,
                bottom: 0,
                borderColor: LINE,
                '--dx': `${dx}px`,
                animationDelay: `${i * 0.5}s`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

function KitchenBG({ cold = false }: { cold?: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: '#ffe2b0' }}>
      {/* far wall tiles drifting slowly (parallax, far layer) */}
      <div
        className="bgdrift absolute inset-x-0 top-0 bottom-[32%] opacity-70"
        style={{
          backgroundImage: 'repeating-linear-gradient(90deg,#f6c489 0 46px,#ffe2b0 46px 92px)',
          backgroundSize: '92px 100%',
        }}
      />
      {/* hard-edged cel shadow band on the wall, away from the window-light side */}
      <div
        className="absolute right-0 top-0 bottom-[32%] w-[60%]"
        style={{ background: '#f7b77a', clipPath: 'polygon(45% 0, 100% 0, 100% 100%, 75% 100%)' }}
      />
      {/* ceiling fan: blades spin continuously */}
      <svg className="absolute right-[6%] top-0" width="110" height="90" viewBox="0 0 110 90">
        <line x1={55} y1={0} x2={55} y2={30} stroke={LINE} strokeWidth={3} />
        <g className="spin-fast" style={{ transformOrigin: '55px 40px' }}>
          <ellipse cx={55} cy={40} rx={38} ry={6} fill="#8a5a3b" stroke={LINE} strokeWidth={2.5} />
          <ellipse cx={55} cy={40} rx={6} ry={36} fill="#8a5a3b" stroke={LINE} strokeWidth={2.5} />
        </g>
        <circle cx={55} cy={40} r={6} fill={LINE} />
      </svg>
      {/* hanging bulb: flickers, casts a flat light cone */}
      <svg className="absolute left-[38%] top-0" width="60" height="130" viewBox="0 0 60 130" style={{ overflow: 'visible' }}>
        <polygon points="30,86 2,130 58,130" fill="#fff8c9" opacity={0.35} />
        <line x1={30} y1={0} x2={30} y2={62} stroke={LINE} strokeWidth={2.5} />
        <circle className="bulb" cx={30} cy={74} r={13} fill="#fff3b0" stroke={LINE} strokeWidth={3} />
      </svg>
      {/* counter top + cabinet */}
      <div className="absolute inset-x-0 bottom-0 h-[32%]" style={{ background: '#c98b57' }}>
        <div className="absolute inset-x-0 top-0 h-[12px]" style={{ background: '#8a5630', borderBottom: `3px solid ${LINE}` }} />
        <div
          className="absolute inset-0 opacity-40"
          style={{ backgroundImage: 'repeating-linear-gradient(90deg,#b07444 0 60px,transparent 60px 120px)' }}
        />
      </div>
      {/* potted chili plant swaying in the breeze */}
      <svg className="sway absolute" style={{ left: '2%', bottom: '28%', width: '20%', transformOrigin: '40px 96px' }} viewBox="0 0 80 120">
        <path d="M22,96 L58,96 L54,118 L26,118 Z" fill="#b5562d" stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
        <path d="M40,96 Q34,60 46,26" fill="none" stroke="#3d8b4f" strokeWidth={4} strokeLinecap="round" />
        <ellipse cx={30} cy={60} rx={11} ry={6} fill="#4caf62" stroke={LINE} strokeWidth={2.5} transform="rotate(-25 30 60)" />
        <ellipse cx={52} cy={44} rx={11} ry={6} fill="#4caf62" stroke={LINE} strokeWidth={2.5} transform="rotate(25 52 44)" />
        <path d="M46,62 q6,8 2,18 q-3,2 -5,-2 q-3,-8 3,-16z" fill={CHILI_RED} stroke={LINE} strokeWidth={2} />
        <path d="M36,40 q5,7 1,15 q-3,2 -4,-2 q-2,-7 3,-13z" fill={CHILI_RED} stroke={LINE} strokeWidth={2} />
      </svg>
      {cold && <div className="absolute inset-0" style={{ background: '#2b4a8a', opacity: 0.35 }} />}
    </div>
  );
}

// ---------- Scene 1: THE HOOK (0–4s) ----------
export function Scene1({ l }: { l: number }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black px-8 text-center">
      <div style={{ opacity: l > 250 ? 1 : 0, transition: 'opacity .25s' }}>
        <div className="wobble mb-3 text-6xl"><Emoji kind="chili" /></div>
        <p
          className="flicker-warn text-[26px] font-black leading-snug text-red-500"
          style={{ textShadow: '0 0 12px rgba(255,40,40,.8)' }}
        >
          সতর্কতা: দুর্বল হৃদয়ের মানুষ দেখবেন না!
        </p>
      </div>
    </div>
  );
}

// ---------- Scene 2: THE BUILD-UP (4–12s) ----------
const S2: Beat[] = [
  [0, { expr: 'calm', pose: 'walk', walk: true, x: -40 }],
  [100, { x: 10 }],
  [1100, { walk: false, pose: 'idle', expr: 'greedy' }],
  [1900, { expr: 'worried' }],
  [2300, { expr: 'scared', pose: 'eat', chili: true, shake: true }],
  [2800, { expr: 'pain', shake: false, chili: false }],
  [3600, { expr: 'cry' }],
  [4200, { expr: 'furious' }],
  [4800, { expr: 'shock', pose: 'slump' }],
  [5400, { expr: 'pain', pose: 'pain' }],
  [6600, { expr: 'furious', pose: 'fist' }],
  [7600, { expr: 'cry', pose: 'hunch' }],
];

export function Scene2({ l }: { l: number }) {
  const s = resolve(S2, l);
  if (l < 1200) s.x = -40 + 50 * Math.max(0, Math.min(1, (l - 100) / 1100));
  const chiliOn = l < 2300;
  return (
    <div className="absolute inset-0">
      <KitchenBG />
      <div
        className="absolute rounded-[50%] border-[3px] bg-white"
        style={{ left: '55%', bottom: '27%', width: '32%', height: '6%', borderColor: LINE }}
      />
      <div
        className="absolute"
        style={{ left: '61%', bottom: '29%', width: '20%', aspectRatio: '3 / 5', opacity: chiliOn ? 1 : 0, transition: 'opacity .2s' }}
      >
        <ChiliSVG glow />
      </div>
      {chiliOn && <Smoke left={71} bottom={58} n={6} />}
      <Rahim s={s} />
    </div>
  );
}

// ---------- Scene 3: THE TWIST (12–20s) ----------
const S3: Beat[] = [
  [0, { expr: 'shock', pose: 'fear', shake: true, x: 24, walk: false }],
  [900, { expr: 'furious', pose: 'fist', shake: false }],
  [1800, { expr: 'pain', pose: 'pain' }],
  [2600, { expr: 'cry', pose: 'hunch' }],
  [4200, { expr: 'sad', pose: 'idle' }],
  [6000, { expr: 'sly', pose: 'idle' }],
];

export function Scene3({ l }: { l: number }) {
  const s = resolve(S3, l);
  // Freeze frame with only the heartbeat: 2.6s–4.2s of scene time
  const frozen = l >= 2600 && l < 4200;
  return (
    <div className="absolute inset-0">
      <div className={`absolute inset-0 ${frozen ? 'freeze' : ''}`}>
        <KitchenBG cold />
        <Rahim s={s} />
      </div>
      {/* heartbeat vignette keeps pulsing even during the freeze */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{ opacity: frozen ? 1 : 0 }}
      >
        <div
          className="heart-vig absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(230,57,70,.75) 100%)' }}
        />
      </div>
    </div>
  );
}

// ---------- Scene 4: THE VIRAL ENDING (20–30s) ----------
const S4: Beat[] = [
  [0, { expr: 'calm', pose: 'walk', walk: true, x: 105 }],
  [100, { x: 22 }],
  [1100, { walk: false, pose: 'hold', expr: 'shock' }],
  [2600, { expr: 'sad' }],
  [3300, { expr: 'fake' }],
  [5600, { expr: 'sad' }],
  [6200, { expr: 'cry', pose: 'hunch' }],
  [7800, { expr: 'pain', pose: 'pain' }],
  [9000, { expr: 'sad', pose: 'slump' }],
];

const LINE_SOFT = '#1b1630';

export function Scene4({ l }: { l: number }) {
  const s = resolve(S4, l);
  if (l < 1200) s.x = 105 - 83 * Math.max(0, Math.min(1, (l - 100) / 1100));
  const cardShown = l >= 1100;
  const fallen = l >= 6200;
  const broken = l >= 8200;
  const skull = l >= 9300;

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: '#ffe6cf' }}>
      {/* wall */}
      <div className="absolute inset-x-0 top-0 bottom-[34%]" style={{ background: '#ffe9d1' }} />
      {/* window with drifting clouds */}
      <div
        className="absolute overflow-hidden rounded-md border-[4px]"
        style={{ left: '7%', top: '9%', width: '30%', height: '26%', background: '#a6e1ff', borderColor: LINE_SOFT }}
      >
        <div className="cloud absolute rounded-full border-2 bg-white" style={{ left: '20%', top: '22%', width: '40%', height: '22%', borderColor: LINE_SOFT }} />
        <div
          className="cloud absolute rounded-full border-2 bg-white"
          style={{ left: '55%', top: '52%', width: '32%', height: '18%', borderColor: LINE_SOFT, animationDelay: '-4s' }}
        />
        <div className="absolute inset-y-0 left-1/2 w-[4px]" style={{ background: LINE_SOFT }} />
        <div className="absolute inset-x-0 top-1/2 h-[4px]" style={{ background: LINE_SOFT }} />
      </div>
      {/* swaying curtains */}
      <div
        className="curtain absolute border-[3px] bg-[#ff8fa3]"
        style={{ left: '3%', top: '6%', width: '12%', height: '36%', borderRadius: '0 0 40% 10%', borderColor: LINE_SOFT }}
      />
      <div
        className="curtain absolute border-[3px] bg-[#ff8fa3]"
        style={{ left: '35%', top: '6%', width: '12%', height: '36%', borderRadius: '0 0 10% 40%', borderColor: LINE_SOFT, animationDelay: '-1.5s' }}
      />
      {/* wall clock: second hand ticks */}
      <svg className="absolute" style={{ right: '8%', top: '8%', width: '16%', aspectRatio: '1' }} viewBox="0 0 60 60">
        <circle cx={30} cy={30} r={27} fill="#fff" stroke={LINE_SOFT} strokeWidth={3} />
        <line x1={30} y1={30} x2={30} y2={16} stroke={LINE_SOFT} strokeWidth={3} strokeLinecap="round" />
        <line x1={30} y1={30} x2={42} y2={34} stroke={LINE_SOFT} strokeWidth={3} strokeLinecap="round" />
        <g className="tick" style={{ transformOrigin: '30px 30px' }}>
          <line x1={30} y1={34} x2={30} y2={8} stroke="#e63946" strokeWidth={1.6} />
        </g>
        <circle cx={30} cy={30} r={2.5} fill={LINE_SOFT} />
      </svg>
      {/* floor */}
      <div
        className="absolute inset-x-0 bottom-0 h-[34%]"
        style={{ background: '#d9a577', borderTop: `4px solid ${LINE_SOFT}` }}
      >
        <div
          className="absolute inset-0 opacity-40"
          style={{ backgroundImage: 'repeating-linear-gradient(90deg,#c58e5c 0 40px,transparent 40px 80px)' }}
        />
      </div>

      <Rahim s={s} bottom={28} width={56} />

      {/* wedding card held in hands, then drops with gravity */}
      <div
        className="absolute z-10 flex flex-col items-center justify-center text-center"
        style={{
          left: '50%',
          width: '46%',
          aspectRatio: '3 / 2',
          bottom: fallen ? '4%' : '47%',
          background: '#fff7ea',
          border: `3px solid ${LINE_SOFT}`,
          borderRadius: 14,
          boxShadow: '5px 5px 0 #1b1630',
          opacity: cardShown ? 1 : 0,
          transform: `translateX(-50%) translateY(${cardShown ? 0 : 60}px) rotate(${fallen ? 18 : -4}deg)`,
          transition: fallen
            ? 'bottom .9s cubic-bezier(.55,0,1,.45), transform .9s cubic-bezier(.55,0,1,.45)'
            : 'all .5s ease-out',
        }}
      >
        <div className="text-[11px] font-bold tracking-wide text-rose-600">শুভ বিবাহ</div>
        <div className="mt-1 text-[10px] text-slate-500">আপনাকে সাদরে আমন্ত্রণ</div>
        <div className="my-1 text-[17px] font-black text-slate-900">
          <span style={{ filter: 'blur(5px)' }}>ফারিহা আক্তার</span>
        </div>
        <div className="text-[12px] text-rose-500">♥ ♥ ♥</div>
        <div className="mt-1 text-[10px] text-slate-600">অবশ্যই আসবেন!</div>
        {broken && <div className="pop absolute -right-[8%] -top-[14%] text-5xl"><Emoji kind="broken" /></div>}
      </div>

      {skull && <div className="pop absolute text-5xl" style={{ right: '10%', top: '44%' }}><Emoji kind="skull" /></div>}
    </div>
  );
}

export const SCENE_COMPONENTS = { Scene1, Scene2, Scene3, Scene4 };
