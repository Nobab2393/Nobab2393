import { Character, IDLE, OUT, SharedDefs, type Pose } from "./Character";
import { RESET, ambientTime, clamp, countdown, lerp, seg, sseg, stateTime } from "../lib/timeline";

export const HEAD = { x: 190, y: 540 };
const P = (x: number, y: number) => ({ x, y });
const mix = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => P(lerp(a.x, b.x, k), lerp(a.y, b.y, k));

/* ---------------------------------------------------------------- pose */
export function rafsanPose(t: number): Pose {
  const st = stateTime(t);
  const at = ambientTime(t);
  const ta = Math.floor(at * 12) / 12; // animate "on twos" for the anime feel

  const br = 0.5 + 0.5 * Math.sin(at * (5 + Math.min(st, 30) * 0.12));
  const coughs = [15.2, 17.4, 19.1, 20.6];
  let cough = 0;
  for (const c of coughs) if (st > c) cough = Math.max(cough, Math.exp(-(st - c) * 6));

  let fear = lerp(0.6, 1, sseg(st, 0, 13));
  if (st >= 30 && st < 37) fear = 0.88;
  if (st >= 37) fear = 1;
  if (st >= 29 && st < 30) fear = 1;

  const gasp = clamp(0.22 + 0.5 * br + (st > 13 ? 0.12 : 0) + (st >= 29 && st < 30 ? 0.4 : 0) + cough * 0.4);
  const ph = at % 3.3;
  const blink = ph < 0.14 && !(st >= 29 && st < 30) ? Math.sin((ph / 0.14) * Math.PI) : 0;

  let lean = 0;
  if (st >= 21.6 && st < 28.8) lean = 9 * sseg(st, 21.6, 22.6);
  else if (st >= 28.8 && st < 30) lean = lerp(9, -5, sseg(st, 28.8, 29.2));
  else if (st >= 30) lean = lerp(-5, 0, sseg(st, 30, 31));
  if (st < 13) lean += Math.sin(ta * 6) * 1.1;

  const tilt = Math.sin(at * 1.3) * 2 + (st >= 25 && st < 29 ? 4 : 0) - 9 * cough + Math.sin(ta * 17) * (st >= 29 && st < 30 ? 2.5 : 0.6);
  const lift = br * 2.5 + cough * 5;

  /* gaze */
  let look = P(0, -0.7);
  if (st >= 3 && st < 8) look = P(0.3, 0.8);
  else if (st >= 8 && st < 13) look = P(-0.5, 0.9);
  else if (st >= 13 && st < 15) look = P(-0.9, -0.5);
  else if (st >= 15 && st < 22) look = P(-0.8, -0.6);
  else if (st >= 22 && st < 29) look = P(0.9, 0.8);
  else if (st >= 29 && st < 30) look = P(0, 0);
  else if (st >= 30) look = P(1, -0.15);

  /* hands */
  const w1 = P(Math.sin(ta * 14) * 2.2, Math.cos(ta * 11) * 1.8);
  const w2 = P(Math.sin(ta * 13 + 2) * 2.2, Math.cos(ta * 12 + 1) * 1.8);
  const hlC = P(-27 + w1.x, 90 + w1.y);
  const hrC = P(27 + w2.x, 90 + w2.y);
  let hl = hlC;
  let hr = hrC;
  const nailFloor = P(-90, 262);
  const lock = P(-7, 106);

  if (st >= 3.6 && st < 8) {
    const tug = Math.sin(at * 7) * 0.5 + 0.5;
    hl = P(hlC.x - 9 * tug, hlC.y - 5 * tug);
    hr = P(hrC.x + 8 * tug, hrC.y - 4 * tug);
  } else if (st >= 8 && st < 8.8) hl = mix(hlC, nailFloor, sseg(st, 8, 8.8));
  else if (st >= 8.8 && st < 8.95) hl = nailFloor;
  else if (st >= 8.95 && st < 9.8) hl = mix(nailFloor, lock, sseg(st, 8.95, 9.8));
  else if (st >= 9.8 && st < 11.6) {
    const j = 1 + (st > 11 ? 1.6 : 0);
    hl = P(lock.x + Math.sin(ta * 22) * 2.4 * j, lock.y + Math.cos(ta * 17) * 2.2 * j);
  } else if (st >= 11.6 && st < 11.9) hl = mix(lock, P(-20, 128), sseg(st, 11.6, 11.78));
  else if (st >= 11.9 && st < 13) hl = mix(P(-20, 128), hlC, sseg(st, 11.9, 13));

  if (st >= 11.6 && st < 13) hr = mix(P(30, 120), hrC, sseg(st, 11.6, 13));

  if (st >= 13.6 && st < 21.8) hr = mix(hrC, P(12 + w2.x, 52 + w2.y), sseg(st, 13.6, 14.4));
  if (st >= 21.8 && st < 22.7) hr = mix(P(12, 52), P(150, 238), sseg(st, 21.8, 22.7));
  else if (st >= 22.7 && st < 24.6) hr = P(158 + Math.sin(at * 8) * 20, 238 + Math.sin(at * 16) * 2);
  else if (st >= 24.6 && st < 25.1) hr = mix(P(158, 238), P(177, 232), sseg(st, 24.6, 25.1));
  else if (st >= 25.1 && st < 25.28) hr = P(177, 236);
  else if (st >= 25.28 && st < 28.6) hr = P(177 + w2.x * 0.6, 232 + w2.y * 0.6);
  else if (st >= 28.6 && st < 30) hr = mix(P(177, 232), P(32 + w2.x, 48 + w2.y), sseg(st, 28.6, 29.1));
  else if (st >= 30 && st < 31) hr = mix(P(32, 48), hrC, sseg(st, 30, 31));
  else if (st >= 31 && st < 37) hr = st > 34.2 ? mix(hrC, P(14, 108), sseg(st, 34.2, 35)) : hrC;
  else if (st >= 37) hr = hrC;

  if (st >= 28.6 && st < 30) hl = mix(hlC, P(-32 + w1.x, 48 + w1.y), sseg(st, 28.6, 29.1));
  else if (st >= 30 && st < 31) hl = mix(P(-32, 48), hlC, sseg(st, 30, 31));

  const gas = st < 13 ? 0 : sseg(st, 13, 30);
  const red = st >= 37;

  return {
    ...IDLE,
    lean, tilt, lift, fear, gasp, blink,
    look,
    hl, hr,
    collar: sseg(st, 3.3, 3.45) * 0.55 + (st >= 30 ? 0.35 * sseg(st, 30, 30.2) : 0),
    keypad: st >= 30.5,
    led: st >= 30.5 ? Math.floor(at * 4) % 2 === 0 || st >= 40.05 && st < 40.9 : Math.floor(at * (st > 33 ? 3 : 1.5)) % 2 === 0,
    nailHand: st >= 8.8 && st < 11.6,
    nailStub: st >= 11.6,
    sweat: 0.45 + 0.5 * gas,
    tears: (st >= 29 && st < 30) || (st >= 38.15 && st < 40),
    rim: red ? "#ff1a30" : st >= 14 ? "#7dff5a" : "#ff3344",
    rimA: red ? 0.9 : 0.5,
    time: at,
    pupilFig: st >= 38.15 && st < 40,
  };
}

/* ---------------------------------------------------------------- torch */
const TORCH: [number, number, number][] = [
  [14.8, 430, 430], [15.8, 300, 330], [16.6, 80, 300], [18, 200, 350], [19.5, 60, 340],
  [21, 260, 310], [22, 300, 420], [22.7, 345, 785], [30, 345, 785],
];
function torchPos(st: number) {
  if (st < TORCH[0][0]) return null;
  for (let i = 0; i < TORCH.length - 1; i++) {
    const a = TORCH[i];
    const b = TORCH[i + 1];
    if (st <= b[0]) {
      const k = sseg(st, a[0], b[0]);
      return { x: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k) };
    }
  }
  return { x: 345, y: 785 };
}

const bn = "'Noto Sans Bengali','Hind Siliguri','Kalpurush',sans-serif";

/* ---------------------------------------------------------------- world */
export function World({ t }: { t: number }) {
  const st = stateTime(t);
  const at = ambientTime(t);
  const pose = rafsanPose(t);
  const gas = st < 13 ? 0 : sseg(st, 13, 30);
  const gasStart = sseg(st, 13, 14.6);
  const gateLift = sseg(st, 30, 33.6) * 450;
  const redLight = st >= 37 ? 1 : 0;
  const cd = countdown(t);
  const cdNum = parseInt(cd.slice(3), 10);
  const flick = Math.floor(at * 60) % 29 === 0 ? 0.55 : 1;
  const urgent = st >= 30 || cdNum <= 12;
  const digitCol = urgent && Math.floor(at * 4) % 2 === 0 ? "#ffd2d2" : "#ff2a2a";

  const torch = torchPos(st);
  const torchK = st < 14.8 ? 0 : st < 15.1 ? seg(st, 14.8, 15.1) : st < 29.6 ? 1 : 1 - seg(st, 29.6, 30.2);
  const torchR = st < 22 ? 150 : 175;

  // chain
  const a = (pose.lean * Math.PI) / 180;
  const lugL = { x: -28, y: 80 };
  const lug = {
    x: HEAD.x + lugL.x * Math.cos(a) - (lugL.y - 200) * Math.sin(a),
    y: HEAD.y + 200 + lugL.x * Math.sin(a) + (lugL.y - 200) * Math.cos(a) - pose.lift,
  };
  const ring = { x: 52, y: 468 };
  const sag = 46 + Math.sin(at * 3) * 5 - (st > 3.3 && st < 8 ? Math.abs(Math.sin(at * 7)) * 14 : 0);
  const chainD = `M ${ring.x},${ring.y} Q ${(ring.x + lug.x) / 2},${(ring.y + lug.y) / 2 + sag} ${lug.x},${lug.y}`;

  // reflection / silhouette poses
  const ended = t >= RESET;
  const reflect: Pose = ended
    ? { ...pose, grin: true, demon: true, fear: 0.1, blink: 0, gasp: 0, look: P(0, 0), tilt: 0, sweat: 0, tears: false, hl: null, hr: null, led: true }
    : pose;
  const remoteUp = st >= 40.05 ? 1 : 0;
  const figPose: Pose = {
    ...IDLE, fear: 0, tilt: 4, lean: 0, grin: false, demon: false, sweat: 0, collar: 0.3,
    hl: P(-60, 236), hr: remoteUp ? P(66, 128) : P(62, 160),
  };
  const FIG = { x: 415, y: 332, s: 0.68 };
  const handScene = (hx: number, hy: number) => ({ x: FIG.x + FIG.s * hx, y: FIG.y + FIG.s * hy });
  const remote = handScene(remoteUp ? 66 : 62, remoteUp ? 128 : 160);
  const press = st >= 40.2 && st < 40.8;

  // gas puffs
  const puffs = Array.from({ length: 22 }, (_, i) => {
    const phase = (at * 0.22 + i / 22) % 1;
    const dist = 160 + ((i * 53) % 150);
    return {
      x: 126 + phase * dist + Math.sin(i * 2.3 + at) * 10,
      y: 254 + phase * (40 + ((i * 37) % 160)) + Math.sin(i * 1.7 + at * 1.3) * 12,
      r: 12 + phase * (40 + (i % 5) * 8),
      o: 0.42 * (1 - phase) * gasStart,
    };
  });
  const dust = Array.from({ length: 26 }, (_, i) => ({
    x: ((i * 97 + at * (4 + (i % 4) * 2)) % 700) - 80,
    y: ((i * 211 + at * (3 + (i % 3) * 2) * (i % 2 ? 1 : -1) + 2000) % 900) - 20,
    r: 0.9 + (i % 3) * 0.7,
    o: 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(at * 2 + i)),
  }));

  // wall writing reveal
  const wRev = [sseg(st, 15.4, 16.6), sseg(st, 16.5, 17.7), sseg(st, 17.6, 18.6)];
  const writing = st >= 15;
  const drips = [[78, 312], [165, 312], [262, 357], [120, 402], [205, 402]];

  const dustClear = sseg(st, 22.6, 24.6);
  const playing = st >= 25.1 && st < 30;

  return (
    <g>
      <SharedDefs />
      <defs>
        <pattern id="bricks" width="80" height="80" patternUnits="userSpaceOnUse">
          <rect width="80" height="80" fill="#0b0c11" />
          <rect x="1" y="1" width="38" height="38" rx="2" fill="#1d212c" />
          <rect x="41" y="1" width="38" height="38" rx="2" fill="#191c26" />
          <rect x="-19" y="41" width="38" height="38" rx="2" fill="#1a1d27" />
          <rect x="21" y="41" width="38" height="38" rx="2" fill="#20242f" />
          <rect x="61" y="41" width="38" height="38" rx="2" fill="#191c26" />
          <path d="M 3,3 L 37,3 M 43,3 L 77,3 M 23,43 L 57,43 M 63,43 L 80,43" stroke="#3a4152" strokeWidth="1.2" opacity="0.7" />
        </pattern>
        <linearGradient id="wallShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.65" />
          <stop offset="0.45" stopColor="#000" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1a22" />
          <stop offset="1" stopColor="#09080d" />
        </linearGradient>
        <linearGradient id="fogG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6dff4e" stopOpacity="0" />
          <stop offset="1" stopColor="#6dff4e" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id="glassG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#14262f" />
          <stop offset="1" stopColor="#04080c" />
        </linearGradient>
        <radialGradient id="redGlow">
          <stop offset="0" stopColor="#ff2a3a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff2a3a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="redBack" cx="0.5" cy="0.55" r="0.7">
          <stop offset="0" stopColor="#ff2a3a" stopOpacity="1" />
          <stop offset="0.6" stopColor="#a00a1c" stopOpacity="1" />
          <stop offset="1" stopColor="#2a0208" stopOpacity="1" />
        </radialGradient>
        <radialGradient id="torchDark" gradientUnits="userSpaceOnUse" cx={torch?.x ?? 0} cy={torch?.y ?? 0} r={torchR * 1.9}>
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="0.5" stopColor="#000" stopOpacity="0.05" />
          <stop offset="1" stopColor="#00030a" stopOpacity="0.86" />
        </radialGradient>
        <radialGradient id="torchWarm" gradientUnits="userSpaceOnUse" cx={torch?.x ?? 0} cy={torch?.y ?? 0} r={torchR * 1.1}>
          <stop offset="0" stopColor="#fff1b8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff1b8" stopOpacity="0" />
        </radialGradient>
        <filter id="blur6" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="blur2" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
        <filter id="glowG" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id="alcoveClip">
          <rect x="330" y="250" width="170" height="440" />
        </clipPath>
        <clipPath id="glassClip">
          <rect x="340" y="260" width="150" height="420" />
        </clipPath>
        <clipPath id="peepClip">
          <circle cx="415" cy="400" r="40" />
        </clipPath>
        {[0, 1, 2].map((i) => (
          <clipPath key={i} id={`wr${i}`}>
            <rect x="24" y={266 + i * 45} width={lerp(0, 330, wRev[i])} height="56" />
          </clipPath>
        ))}
      </defs>

      {/* ============ WALL ============ */}
      <rect x="-500" y="-500" width="1540" height="1260" fill="url(#bricks)" />
      <rect x="-500" y="-500" width="1540" height="1260" fill="url(#wallShade)" />
      {/* damp stains, cracks, moss */}
      <g opacity="0.55">
        <path d="M 420,0 Q 410,120 430,260 Q 420,300 436,360" stroke="#07080c" strokeWidth="14" fill="none" opacity="0.5" />
        <path d="M 40,0 Q 60,100 36,210" stroke="#07080c" strokeWidth="10" fill="none" opacity="0.4" />
        <path d="M 500,520 l -18,-40 l 10,-30 l -14,-36" stroke="#05060a" strokeWidth="2.6" fill="none" />
        <path d="M 10,640 l 24,-20 l -6,-26 l 22,-14" stroke="#05060a" strokeWidth="2.4" fill="none" />
        <ellipse cx="500" cy="740" rx="70" ry="14" fill="#1f3a26" opacity="0.5" />
        <ellipse cx="20" cy="745" rx="60" ry="12" fill="#1f3a26" opacity="0.5" />
      </g>
      {/* display red glow */}
      <circle cx="270" cy="100" r="340" fill="url(#redGlow)" opacity={0.5 * flick} />

      {/* ============ COUNTDOWN DISPLAY ============ */}
      <g transform="translate(270 100)">
        <rect x="-132" y="-58" width="264" height="116" rx="12" fill="#0b0c10" stroke="#454a5a" strokeWidth="5" />
        <rect x="-132" y="-58" width="264" height="116" rx="12" fill="none" stroke={OUT} strokeWidth="2" />
        {[[-120, -46], [120, -46], [-120, 46], [120, 46]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="4" fill="#6a6f82" stroke={OUT} strokeWidth="1.4" />
        ))}
        <rect x="-116" y="-42" width="232" height="84" rx="6" fill="#1a0206" />
        <text x="0" y="22" textAnchor="middle" fontSize="62" fontFamily="Orbitron, 'Courier New', monospace" fontWeight="900" fill="#3a0a0e">88:88</text>
        <text x="0" y="22" textAnchor="middle" fontSize="62" fontFamily="Orbitron, 'Courier New', monospace" fontWeight="900" fill={digitCol} filter="url(#glowRed)" opacity={flick}>
          {cd}
        </text>
        <text x="0" y="50" textAnchor="middle" fontSize="9" letterSpacing="3" fill="#a02030" fontFamily="Orbitron, monospace">
          LOCK ENGAGED ● {st < 36 || st >= 37 ? "ARMED" : "HOLD"}
        </text>
      </g>

      {/* ============ PIPE ============ */}
      <g>
        <rect x="-500" y="238" width="590" height="26" fill="#3b404e" stroke={OUT} strokeWidth="3" />
        <rect x="-500" y="238" width="590" height="8" fill="#6d7488" opacity="0.7" />
        <rect x="84" y="230" width="18" height="42" rx="3" fill="#4a4f60" stroke={OUT} strokeWidth="3" />
        <path d="M 102,244 L 128,240 L 128,260 L 102,258 Z" fill="#2b2f3a" stroke={OUT} strokeWidth="3" />
        <circle cx="40" cy="251" r="12" fill="#7a2a2a" stroke={OUT} strokeWidth="3" />
        <path d="M 30,251 h 20 M 40,241 v 20" stroke={OUT} strokeWidth="3" />
        {[10, 50].map((x) => (
          <rect key={x} x={x + 50} y="236" width="6" height="30" fill="#2a2d38" />
        ))}
        {gasStart > 0 && <circle cx="132" cy="251" r={8 + Math.sin(at * 30) * 2} fill="#9dff7a" opacity={0.8 * gasStart} filter="url(#glowG)" />}
      </g>

      {/* ============ WALL WRITING (blood riddle) ============ */}
      {writing && (
        <g>
          {["যে তোকে এই ফাঁদে", "ফেলেছে, সে তোর", "রক্ত চেনে।"].map((line, i) => (
            <g key={i} clipPath={`url(#wr${i})`}>
              <text x="36" y={305 + i * 45} fontSize="38" fontWeight="900" fontFamily={bn} fill="#a30f19" stroke="#4a0509" strokeWidth="1.4" style={{ paintOrder: "stroke" }}>
                {line}
              </text>
              <text x="36" y={305 + i * 45} fontSize="38" fontWeight="900" fontFamily={bn} fill="none" stroke="#ff3a46" strokeWidth="0.6" opacity="0.5">
                {line}
              </text>
            </g>
          ))}
          {drips.map(([x, y], i) => {
            const len = 8 + 34 * seg(st, 16.6 + i * 0.5, 22) * (0.6 + (i % 3) * 0.25);
            return (
              <g key={i} opacity={wRev[Math.min(2, Math.floor(i / 2))] > 0.9 ? 1 : 0}>
                <line x1={x} y1={y} x2={x} y2={y + len} stroke="#8e0e18" strokeWidth="3.2" strokeLinecap="round" />
                <circle cx={x} cy={y + len + 2} r="3.4" fill="#8e0e18" />
              </g>
            );
          })}
        </g>
      )}

      {/* ============ MIRROR ALCOVE ============ */}
      <g>
        <rect x="318" y="238" width="194" height="464" rx="6" fill="#07080c" stroke="#3a3e4c" strokeWidth="6" />
        <rect x="318" y="238" width="194" height="464" rx="6" fill="none" stroke={OUT} strokeWidth="2" />
        {/* the two-way mirror */}
        <g clipPath="url(#alcoveClip)">
          <rect x="340" y="260" width="150" height="420" fill="url(#glassG)" />
          {redLight === 1 && (
            <g clipPath="url(#glassClip)">
              <rect x="340" y="260" width="150" height="420" fill="url(#redBack)" opacity={0.85 + Math.sin(at * 25) * 0.1} />
              {/* silhouette of the stranger */}
              <g transform={`translate(${FIG.x} ${FIG.y}) scale(${FIG.s})`} filter="url(#silh)">
                <Character uid="fig" pose={figPose} standing />
              </g>
              {/* glowing eyes */}
              {st >= 38 && (
                <g filter="url(#glowRed)" opacity={0.9}>
                  <ellipse cx={FIG.x - 21 * FIG.s} cy={FIG.y - 2 * FIG.s} rx="4" ry="2.4" fill="#ff2a3a" />
                  <ellipse cx={FIG.x + 21 * FIG.s} cy={FIG.y - 2 * FIG.s} rx="4" ry="2.4" fill="#ff2a3a" />
                </g>
              )}
              {/* master remote */}
              <g transform={`translate(${remote.x} ${remote.y}) rotate(${remoteUp ? -12 : 0}) scale(0.9)`}>
                <rect x="-8" y="-24" width="16" height="34" rx="3.5" fill="#15161c" stroke="#ff4a58" strokeWidth="1.6" />
                <circle cx="0" cy="-12" r={press ? 7 : 4.6} fill="#ff2a3a" filter="url(#glowRed)" />
                <rect x="-4" y="-2" width="8" height="3" fill="#ff8a94" opacity="0.8" />
                <rect x="-4" y="4" width="8" height="3" fill="#ff8a94" opacity="0.5" />
              </g>
            </g>
          )}
          {/* faint reflection of Rafsan before the light turns on */}
          {st >= 33.4 && redLight === 0 && (
            <g clipPath="url(#glassClip)" opacity={0.3 * sseg(st, 33.4, 34)}>
              <g transform="translate(405 480) scale(-0.72 0.72)">
                <Character uid="mirr" pose={pose} />
              </g>
            </g>
          )}
          {/* glass sheen */}
          <path d="M 350,260 L 410,260 L 350,380 Z M 440,260 L 470,260 L 350,520 L 350,470 Z" fill="#fff" opacity="0.045" />
          <rect x="340" y="260" width="150" height="420" fill="none" stroke="#9fb4c0" strokeWidth="1.5" opacity="0.4" />
        </g>
        {/* stone gate with the peephole */}
        <g clipPath="url(#alcoveClip)">
          <g transform={`translate(0 ${-gateLift})`}>
            <rect x="330" y="250" width="170" height="440" fill="url(#bricks)" />
            <rect x="330" y="250" width="170" height="440" fill="#000" opacity="0.28" />
            <rect x="334" y="254" width="162" height="432" fill="none" stroke="#4a4f60" strokeWidth="5" />
            <rect x="334" y="254" width="162" height="432" fill="none" stroke={OUT} strokeWidth="1.5" />
            {[[344, 266], [486, 266], [344, 674], [486, 674]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="4.5" fill="#6a6f82" stroke={OUT} strokeWidth="1.5" />
            ))}
            <path d="M 345,330 h 140 M 345,470 h 140 M 345,580 h 140" stroke="#07080c" strokeWidth="3" opacity="0.6" />
            {/* peephole mirror — hides the shadow the viewer must remember */}
            <circle cx="415" cy="400" r="48" fill="#0b0c11" stroke={OUT} strokeWidth="3" />
            <g clipPath="url(#peepClip)">
              <rect x="370" y="355" width="90" height="90" fill="#0c1a1c" />
              <circle cx="415" cy="400" r="40" fill={ended ? "#2a0208" : "#0f1f22"} opacity={ended ? 0.9 : 0.6} />
              <g transform="translate(415 398) scale(-0.52 0.52)">
                <Character uid="ref" pose={reflect} />
              </g>
              <path d="M 380,372 L 408,362 L 380,404 Z" fill="#fff" opacity="0.14" />
              <circle cx="415" cy="400" r="40" fill="#5ad6c0" opacity="0.1" />
            </g>
            <circle cx="415" cy="400" r="44" fill="none" stroke="#8a6a30" strokeWidth="6" />
            <circle cx="415" cy="400" r="47.5" fill="none" stroke={OUT} strokeWidth="2" />
            {ended && <circle cx="415" cy="400" r="50" fill="none" stroke="#ff2a3a" strokeWidth="3" opacity={0.4 + 0.4 * Math.sin(t * 9)} filter="url(#glowRed)" />}
            {/* falling grit while sliding */}
            {st >= 30 && st < 33.6 &&
              Array.from({ length: 10 }, (_, i) => (
                <rect key={i} x={340 + i * 15} y={690 + ((at * 160 + i * 53) % 60)} width="3" height="8" fill="#6a6f82" opacity="0.7" />
              ))}
          </g>
        </g>
      </g>

      {/* ============ FLOOR ============ */}
      <g>
        <rect x="-500" y="756" width="1540" height="700" fill="url(#floorG)" />
        <rect x="-500" y="742" width="1540" height="30" fill="#000" opacity="0.4" />
        <path d="M -500,756 L 1040,756" stroke="#2c2f3b" strokeWidth="3" />
        {[800, 858, 930].map((y, i) => (
          <path key={y} d={`M -500,${y} L 1040,${y}`} stroke="#07070b" strokeWidth={3 + i} opacity="0.8" />
        ))}
        {[-120, 40, 190, 350, 500].map((x) => (
          <path key={x} d={`M ${x},756 L ${x + (x - 270) * 0.8},960`} stroke="#07070b" strokeWidth="3" opacity="0.7" />
        ))}
        <ellipse cx="120" cy="880" rx="120" ry="15" fill="#10131c" opacity="0.9" />
        <ellipse cx="124" cy="880" rx="70" ry="5" fill="#ff2a3a" opacity="0.18" />
        {/* water drip */}
        {(() => {
          const ph = (at % 3.1) / 3.1;
          return (
            <g>
              <ellipse cx="300" cy={ph < 0.9 ? 160 + ph * 700 : -50} rx="2.4" ry="4" fill="#9fc4d8" opacity={ph < 0.9 ? 0.5 : 0} />
              {ph > 0.9 && <ellipse cx="300" cy="760" rx={(ph - 0.9) * 200} ry={(ph - 0.9) * 22} fill="none" stroke="#9fc4d8" strokeWidth="1.5" opacity={1 - (ph - 0.9) * 10} />}
            </g>
          );
        })()}
      </g>

      {/* ============ chain + ring ============ */}
      <g>
        <rect x="20" y="444" width="62" height="50" rx="5" fill="#2c303c" stroke={OUT} strokeWidth="3" />
        {[[28, 452], [74, 452], [28, 486], [74, 486]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3.4" fill="#767c90" stroke={OUT} strokeWidth="1.2" />
        ))}
        <circle cx={ring.x} cy={ring.y} r="14" fill="none" stroke={OUT} strokeWidth="11" />
        <circle cx={ring.x} cy={ring.y} r="14" fill="none" stroke="#7d8397" strokeWidth="6" />
        <path d={chainD} fill="none" stroke={OUT} strokeWidth="11" strokeLinecap="round" />
        <path d={chainD} fill="none" stroke="#8a90a4" strokeWidth="7" strokeDasharray="10 5" strokeLinecap="round" />
        <path d={chainD} fill="none" stroke="#d3d8e6" strokeWidth="1.8" strokeDasharray="10 14" strokeLinecap="round" opacity="0.7" />
      </g>

      {/* ============ floor items ============ */}
      {/* rusty nail */}
      {st < 8.8 && (
        <g transform="translate(100 802) rotate(-12)">
          <path d="M -16,0 L 16,0" stroke={OUT} strokeWidth="6" strokeLinecap="round" />
          <path d="M -16,0 L 16,0" stroke="#9a5330" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="-17" cy="0" r="4.6" fill="#9a5330" stroke={OUT} strokeWidth="1.8" />
          <ellipse cx="0" cy="8" rx="24" ry="3" fill="#000" opacity="0.5" />
        </g>
      )}
      {/* old voice recorder (buried in dust) */}
      <g transform="translate(345 780)">
        <ellipse cx="0" cy="30" rx="64" ry="8" fill="#000" opacity="0.55" />
        <rect x="-50" y="-28" width="100" height="56" rx="7" fill="#5a4636" stroke={OUT} strokeWidth="3.4" />
        <rect x="-50" y="-28" width="100" height="14" rx="7" fill="#7a604a" opacity="0.6" />
        <rect x="-42" y="-20" width="62" height="30" rx="3" fill="#161210" stroke={OUT} strokeWidth="2" />
        {[-22, 4].map((x, i) => (
          <g key={i} transform={`translate(${x} -5)`}>
            <circle r="10" fill="#2a2420" stroke="#8a7a68" strokeWidth="1.4" />
            <g transform={`rotate(${playing ? at * 300 * (i ? 1.2 : 1) : 0})`}>
              {[0, 1, 2].map((k) => (
                <path key={k} d="M 0,0 L 0,-8" stroke="#c9bba8" strokeWidth="2" transform={`rotate(${k * 120})`} />
              ))}
            </g>
          </g>
        ))}
        {[0, 1, 2, 3].map((i) => {
          const isPlay = i === 0;
          const pressed = isPlay && st >= 25.1;
          return <rect key={i} x={-42 + i * 16} y={pressed ? 16 : 14} width="13" height={pressed ? 8 : 10} rx="2" fill={isPlay ? "#2d9a4a" : "#3a3a42"} stroke={OUT} strokeWidth="1.6" />;
        })}
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M 26,${-18 + i * 6} h 16`} stroke={OUT} strokeWidth="2" />
        ))}
        <circle cx="38" cy="14" r="3.4" fill={playing ? "#ff2a3a" : "#3a0a10"} filter={playing ? "url(#glowRed)" : undefined} />
        <text x="26" y="22" fontSize="7" fontWeight="700" fill="#e6d8c6" fontFamily="Orbitron, monospace">REC</text>
        {/* dust heap: hides the recorder until brushed away */}
        <g opacity={1 - dustClear}>
          <path d="M -60,28 Q -50,-22 -4,-26 Q 44,-24 62,28 Z" fill="#7b7a7a" stroke="#3a393c" strokeWidth="2" />
          <path d="M -40,26 Q -30,-6 -2,-10 Q 24,-8 36,26" fill="#9a9898" opacity="0.7" />
          <path d="M 40,-4 l 8,-4 M 10,-18 l 6,-6" stroke="#b4b2b2" strokeWidth="2" opacity="0.7" />
        </g>
        {/* puffs of dust */}
        {st >= 22.6 && st < 25 &&
          Array.from({ length: 9 }, (_, i) => {
            const ph = ((at * 1.6 + i / 9) % 1);
            return <circle key={i} cx={-30 + i * 9 + Math.sin(at * 6 + i) * 8} cy={-10 - ph * 50} r={6 + ph * 14} fill="#a8a6a6" opacity={0.5 * (1 - ph)} filter="url(#blur2)" />;
          })}
        {/* sound waves of the haunted recording */}
        {playing &&
          [0, 1, 2].map((i) => {
            const ph = (at * 1.3 + i / 3) % 1;
            return <ellipse key={i} cx="0" cy="-4" rx={60 + ph * 140} ry={36 + ph * 90} fill="none" stroke="#c6c6ff" strokeWidth="2.4" opacity={0.5 * (1 - ph)} />;
          })}
      </g>

      {/* ============ RAFSAN ============ */}
      <ellipse cx="270" cy="842" rx="190" ry="20" fill="#000" opacity="0.5" />
      <g transform={`translate(${HEAD.x} ${HEAD.y})`}>
        <Character uid="main" pose={pose} />
      </g>

      {/* ============ GAS ============ */}
      <g>
        <g filter="url(#blur6)">
          {puffs.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#7dff5a" opacity={p.o} />
          ))}
        </g>
        <rect x="-500" y={960 - gas * 520} width="1540" height="900" fill="url(#fogG)" opacity={0.9} />
        <rect x="-500" y="-500" width="1540" height="1500" fill="#52ff3a" opacity={0.1 * gas} style={{ mixBlendMode: "screen" }} />
      </g>

      {/* ============ red light spill (stranger revealed) ============ */}
      {redLight === 1 && (
        <g style={{ mixBlendMode: "screen" }}>
          <circle cx="415" cy="480" r="520" fill="url(#redGlow)" opacity={0.7 + Math.sin(at * 18) * 0.15} />
        </g>
      )}

      {/* ============ torch ============ */}
      {torch && torchK > 0 && (
        <g opacity={torchK * (0.93 + 0.07 * Math.sin(at * 37))}>
          <rect x="-500" y="-500" width="1540" height="1500" fill="url(#torchDark)" />
          <rect x="-500" y="-500" width="1540" height="1500" fill="url(#torchWarm)" style={{ mixBlendMode: "screen" }} />
        </g>
      )}

      {/* ============ floating dust ============ */}
      <g>
        {dust.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#cfd6e8" opacity={d.o} />
        ))}
      </g>
    </g>
  );
}
