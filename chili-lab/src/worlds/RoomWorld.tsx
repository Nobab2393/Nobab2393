import type { ReactNode } from 'react';
import { clamp, easeBack, fract, hash, noise } from '../lib/anim';
import { layerT, type Cam } from './LabWorld';

const INK = '#1d1226';

export interface RoomProps {
  t: number; cam: Cam; buzz: number; boomT: number; cool: number; children?: ReactNode;
}

const gust = (t: number) => clamp(0.55 + noise(t * 0.7, 3) * 0.9, 0.05, 1.2); // one wind direction: window → room (+x)

function OutsideView({ t, cam }: { t: number; cam: Cam }) {
  const sh = (cam.x - 270) * 0.75;
  const rickX = ((t * 46) % 520) - 120;
  const walkX = 300 - ((t * 22 + 80) % 420);
  const sunY = 372 + t * 1.4;
  return (
    <g>
      <clipPath id="roomwin"><rect x={30} y={190} width={170} height={280} /></clipPath>
      <g clipPath="url(#roomwin)">
        <rect x={30} y={190} width={170} height={280} fill="#7a4fb0" />
        <rect x={30} y={250} width={170} height={60} fill="#d9619a" />
        <rect x={30} y={300} width={170} height={60} fill="#ff8a4d" />
        <rect x={30} y={350} width={170} height={60} fill="#ffb865" />
        <rect x={30} y={395} width={170} height={80} fill="#ffd98a" />
        <g transform={`translate(${sh * 0.1} 0)`}>
          <circle cx={80} cy={sunY} r={30} fill="#fff1b8" /><circle cx={80} cy={sunY} r={40} fill="#fff1b8" opacity={0.3} />
        </g>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${30 + ((i * 90 + t * (3 + i)) % 260) - 40 + sh * 0.2} ${240 + i * 34})`}>
            <ellipse rx={34} ry={8} fill="#ffe0c0" opacity={0.85} /><ellipse cx={14} cy={-5} rx={20} ry={7} fill="#ffe0c0" opacity={0.85} />
          </g>
        ))}
        {[0, 1, 2, 3].map((i) => {
          const bx = 220 - ((t * (26 + i * 5) + i * 70) % 300);
          const by = 270 + i * 16 + Math.sin(t * 2 + i) * 6;
          const fl = Math.sin(t * 15 + i * 2) * 5;
          return <path key={i} d={`M ${bx - 7} ${by - fl} Q ${bx - 3} ${by - 3} ${bx} ${by} Q ${bx + 3} ${by - 3} ${bx + 7} ${by - fl}`} stroke="#3a1f4a" strokeWidth={2} fill="none" />;
        })}
        <g transform={`translate(${sh * 0.4} 0)`}>
          {[...Array(8)].map((_, i) => {
            const h = 50 + hash(i + 31) * 90;
            return (
              <g key={i}>
                <rect x={-10 + i * 42} y={440 - h} width={38} height={h} fill="#5a3a73" />
                <rect x={-4 + i * 42} y={448 - h} width={8} height={9} fill={noise(t * 0.2 + i, i) > 0.1 ? '#ffe29a' : '#4a2f60'} />
              </g>
            );
          })}
        </g>
        <g transform={`translate(${sh} 0)`}>
          <rect x={-100} y={440} width={400} height={34} fill="#3b2a52" />
          <g transform={`translate(${60 + Math.sin(t * 1.1) * 0.5} 440) rotate(${Math.sin(t * 1.7) * 2.5 + 2})`}>
            <rect x={-3} y={-40} width={6} height={40} fill="#2b1b3a" />
            <g transform={`rotate(${Math.sin(t * 2.4) * 3} 0 -40)`}><circle cy={-52} r={22} fill="#27553d" /><circle cx={-14} cy={-42} r={14} fill="#2f6b4b" /></g>
          </g>
          {/* rickshaw: wheels rotate at ground speed */}
          <g transform={`translate(${rickX} 452)`}>
            <path d="M -22 -4 L -22 -22 Q 0 -32 22 -22 L 22 -4 Z" fill="#f2c33a" stroke={INK} strokeWidth={2.2} />
            <circle cx={-30} cy={-14} r={4} fill="#ffd9c0" /><rect x={-34} y={-10} width={8} height={10} fill="#2fa6a0" />
            {[-20, 20].map((x) => (
              <g key={x} transform={`translate(${x} 0)`}><circle r={7} fill="#1a1020" /><path d="M -5 0 H 5" stroke="#ddd" strokeWidth={1.6} transform={`rotate(${(rickX / 7) * 57.3})`} /></g>
            ))}
          </g>
          {/* pedestrian with a real walk cycle */}
          <g transform={`translate(${walkX} 452)`}>
            {[0, 1].map((k) => <line key={k} x1={0} y1={-12} x2={Math.sin(t * 7 + k * Math.PI) * 6} y2={0} stroke="#1a1020" strokeWidth={3} strokeLinecap="round" />)}
            <rect x={-4} y={-26} width={8} height={15} rx={3} fill="#e0526a" /><circle cy={-31} r={5} fill="#e8b08c" />
          </g>
        </g>
      </g>
      <path d={`M ${50 + ((t * 18) % 140)} 190 l 18 0 l -40 280 l -18 0 Z`} fill="#fff" opacity={0.1} clipPath="url(#roomwin)" />
      <rect x={30} y={190} width={170} height={280} fill="none" stroke="#fff3e2" strokeWidth={10} />
      <rect x={30} y={190} width={170} height={280} fill="none" stroke={INK} strokeWidth={3.5} />
      <path d="M 115 190 V 470" stroke="#fff3e2" strokeWidth={6} /><path d="M 115 190 V 470" stroke={INK} strokeWidth={1.5} />
    </g>
  );
}

function Cat({ t, boomT }: { t: number; boomT: number }) {
  const d = t - boomT;
  const startle = d > 0 ? Math.exp(-d * 1.1) : 0;
  const up = d > 0 && d < 0.5 ? Math.sin((d / 0.5) * Math.PI) * 22 : 0;
  const tail = Math.sin(t * 2.4) * 18 + (startle > 0.2 ? 30 : 0);
  const earTw = Math.sin(t * 9) > 0.93 ? -12 : 0;
  const blink = (fract(t / 3.3) < 0.04 || startle > 0.5) ? 0.15 : 1;
  const s = 1 + startle * 0.25;
  return (
    <g transform={`translate(120 ${470 - up}) scale(${s} ${s})`}>
      <path d={`M 30 -2 C 54 -2 60 -${20 + tail * 0.2} 54 -${34 + tail * 0.6}`} stroke={INK} strokeWidth={13} fill="none" strokeLinecap="round" />
      <path d={`M 30 -2 C 54 -2 60 -${20 + tail * 0.2} 54 -${34 + tail * 0.6}`} stroke="#2b2b3a" strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M -28 0 C -34 -34 -10 -48 12 -44 C 34 -40 40 -14 36 0 Z" fill="#2b2b3a" stroke={INK} strokeWidth={4} />
      <g transform={`translate(-14 -50) scale(${1 + startle * 0.1})`}>
        <circle r={19} fill="#2b2b3a" stroke={INK} strokeWidth={4} />
        <path d={`M -16 -10 L -14 ${-30 + earTw * 0.1} L -2 -17 Z`} fill="#2b2b3a" stroke={INK} strokeWidth={3} transform={startle > 0.3 ? 'rotate(-30 -14 -10)' : ''} />
        <path d={`M 16 -10 L 14 -30 L 2 -17 Z`} fill="#2b2b3a" stroke={INK} strokeWidth={3} transform={`rotate(${earTw} 14 -10)`} />
        <ellipse cx={-7} cy={-2} rx={4.5} ry={5.5 * blink + 0.6} fill="#ffe14a" /><ellipse cx={7} cy={-2} rx={4.5} ry={5.5 * blink + 0.6} fill="#ffe14a" />
        <ellipse cx={-7} cy={-2} rx={1.3} ry={4.5 * blink + 0.3} fill={INK} /><ellipse cx={7} cy={-2} rx={1.3} ry={4.5 * blink + 0.3} fill={INK} />
        <path d="M -2 6 L 2 6 L 0 9 Z" fill="#ff8aa0" />
      </g>
    </g>
  );
}

function Curtain({ t, x, dir }: { t: number; x: number; dir: number }) {
  const g = gust(t);
  const bill = (g * 26 + Math.sin(t * 3 + x) * 4) * dir;
  const w = 46;
  return (
    <g>
      <path d={`M ${x} 175 L ${x + w * dir} 175 C ${x + w * dir + bill * 0.2} 250 ${x + w * dir + bill} 330 ${x + w * dir + bill * 1.6} 480 L ${x + 4 * dir + bill * 0.4} 482 C ${x + bill * 0.2} 400 ${x - 4 * dir} 300 ${x} 175 Z`}
        fill="#f06a5a" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M ${x + w * 0.6 * dir} 178 C ${x + w * 0.6 * dir + bill * 0.2} 260 ${x + w * 0.6 * dir + bill * 0.8} 340 ${x + w * 0.7 * dir + bill * 1.3} 478`} stroke="#c94b3d" strokeWidth={9} fill="none" />
    </g>
  );
}

export function RoomWorld({ t, cam, buzz, boomT, cool, children }: RoomProps) {
  const d = t - boomT;
  const jolt = d > 0 ? Math.sin(d * 14) * 14 * Math.exp(-d * 1.6) : 0;
  const lampSwing = d > 0 ? Math.sin(d * 9) * 5 * Math.exp(-d * 1.2) : 0;
  const fl = noise(t * 5, 8) > 0.82 ? 0.55 : 1;
  const clockSec = Math.floor(t);
  const tick = 1 - easeBack(clamp(fract(t) * 4));
  const th = t * 8;
  const b = buzz > 0 ? Math.sin(t * 90) * 2.2 * buzz : 0;
  const plant = Math.sin(t * 2.2) * 3 * gust(t) + 2;

  return (
    <g>
      <g transform={layerT(cam, 1)}>
        <rect x={-500} y={-300} width={1600} height={1100} fill="#f3c9a2" />
        <rect x={-500} y={560} width={1600} height={130} fill="#e0a779" />
        <rect x={-500} y={556} width={1600} height={8} fill="#c98c5d" />
        <rect x={-500} y={690} width={1600} height={500} fill="#b97c50" />
        {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M ${-500 + i * 90} 690 L ${-800 + i * 150} 1100`} stroke="#a2683f" strokeWidth={3} />)}
        <rect x={-500} y={684} width={1600} height={8} fill="#8c5733" />
        <rect x={-500} y={-300} width={1600} height={304} fill="#fbe7d0" />

        <OutsideView t={t} cam={cam} />
        <rect x={20} y={470} width={190} height={14} fill="#fff3e2" stroke={INK} strokeWidth={4} />
        <Cat t={t} boomT={boomT} />
        <Curtain t={t} x={26} dir={1} />
        <Curtain t={t} x={204} dir={-1} />

        {/* sunset light from window: ONE source, camera-left → shadows fall right */}
        <path d="M 30 220 L 200 220 L 520 680 L 330 680 Z" fill="#ffd27a" opacity={0.1} />
        <path d="M 60 700 L 210 700 L 470 790 L 290 790 Z" fill="#ffd27a" opacity={0.26} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const p = fract(t * 0.05 + i / 7);
          return <circle key={i} cx={90 + p * 300 + Math.sin(t + i) * 8} cy={240 + p * 380 + Math.sin(t * 1.3 + i * 2) * 10} r={2.2} fill="#fff5d8" opacity={0.7 * Math.sin(p * Math.PI)} />;
        })}

        {/* wall clock */}
        <g transform="translate(440 190)">
          <circle r={34} fill="#fff8ec" stroke={INK} strokeWidth={5} />
          {[...Array(12)].map((_, i) => <line key={i} x1={0} y1={-29} x2={0} y2={-25} stroke={INK} strokeWidth={2.5} transform={`rotate(${i * 30})`} />)}
          <line x1={0} y1={0} x2={0} y2={-17} stroke={INK} strokeWidth={4} strokeLinecap="round" transform="rotate(150)" />
          <line x1={0} y1={0} x2={0} y2={-25} stroke={INK} strokeWidth={3} strokeLinecap="round" transform={`rotate(${20 + t * 0.1})`} />
          <line x1={0} y1={5} x2={0} y2={-28} stroke="#e0252f" strokeWidth={2} transform={`rotate(${clockSec * 6 - tick * 3})`} />
          <circle r={3.5} fill="#e0252f" />
        </g>
        {/* picture on a nail — swings crooked after the boom */}
        <g transform={`translate(320 250) rotate(${jolt * 0.6})`}>
          <path d="M 0 0 L -36 40 M 0 0 L 36 40" stroke="#8c6a4a" strokeWidth={2} />
          <rect x={-46} y={36} width={92} height={70} fill="#fff" stroke="#6b4a35" strokeWidth={7} />
          <rect x={-38} y={44} width={76} height={54} fill="#9fd6f2" /><circle cx={-12} cy={62} r={12} fill="#ffe14a" /><path d="M -38 98 L -6 72 L 12 88 L 26 76 L 38 98 Z" fill="#3fa56a" />
        </g>

        <path d="M 250 0 L 250 0" />
        {/* fan */}
        <g transform={`rotate(${Math.sin(t * 11) * 1} 330 0)`}>
          <rect x={327} y={0} width={6} height={44} fill="#777f90" stroke={INK} strokeWidth={2} />
          <rect x={308} y={40} width={44} height={20} rx={8} fill="#8e98ad" stroke={INK} strokeWidth={3} />
          {[0, 1, 2].map((i) => { const a = th + (i * Math.PI * 2) / 3; return { i, bx: Math.cos(a) * 105, dd: Math.sin(a) }; })
            .sort((p, q) => p.dd - q.dd).map(({ i, bx, dd }) => (
              <line key={i} x1={330} y1={58 + dd * 3} x2={330 + bx} y2={58 + dd * 3} stroke={dd > 0 ? '#e8d3b0' : '#bda78a'} strokeWidth={11} strokeLinecap="round" />
            ))}
          <ellipse cx={330} cy={58} rx={108} ry={5} fill="#fff" opacity={0.18} />
        </g>

        {/* sofa (side view, Rafi sits ON it) */}
        <g>
          <rect x={112} y={780} width={206} height={10} fill="#3a2020" opacity={0.28} />
          <rect x={120} y={566} width={38} height={200} rx={14} fill="#7a5ec9" stroke={INK} strokeWidth={5} />
          <rect x={120} y={566} width={14} height={200} rx={8} fill="#a58cf0" />
          <rect x={118} y={716} width={200} height={50} rx={14} fill="#8c70dd" stroke={INK} strokeWidth={5} />
          <rect x={118} y={716} width={200} height={14} rx={7} fill="#a58cf0" />
          <rect x={250} y={730} width={68} height={36} rx={10} fill="#6f55bd" />
          <rect x={130} y={766} width={14} height={22} fill="#4b3a2a" stroke={INK} strokeWidth={3} /><rect x={296} y={766} width={14} height={22} fill="#4b3a2a" stroke={INK} strokeWidth={3} />
        </g>

        {/* side table: phone (buzzes), lamp (flickers, swings), plant (sways) */}
        <g>
          <rect x={346} y={640} width={110} height={14} fill="#c9a06a" stroke={INK} strokeWidth={4} />
          <rect x={354} y={654} width={10} height={136} fill="#8a6a44" stroke={INK} strokeWidth={3} /><rect x={438} y={654} width={10} height={136} fill="#7a5a38" stroke={INK} strokeWidth={3} />
          <rect x={346} y={786} width={120} height={8} fill="#3a2020" opacity={0.28} />
          <g transform={`translate(${372 + b} ${638})`}>
            <rect x={-20} y={-8} width={40} height={8} rx={3} fill="#2c2f3d" stroke={INK} strokeWidth={3} />
            {buzz > 0.01 && <rect x={-17} y={-7} width={34} height={5} fill="#9be8ff" opacity={0.9} />}
            {buzz > 0.01 && <path d="M -26 -14 q -6 -10 0 -20 M 26 -14 q 6 -10 0 -20" stroke="#fff" strokeWidth={2.5} fill="none" opacity={0.8} />}
          </g>
          <g transform={`translate(425 640) rotate(${lampSwing} 0 0)`}>
            <rect x={-14} y={-6} width={28} height={8} rx={3} fill="#4b4057" stroke={INK} strokeWidth={3} />
            <rect x={-3} y={-60} width={6} height={56} fill="#4b4057" stroke={INK} strokeWidth={2} />
            <path d="M -22 -56 L 22 -56 L 14 -86 L -14 -86 Z" fill="#ffd67a" stroke={INK} strokeWidth={3.5} />
            <circle cx={0} cy={-52} r={9} fill="#fff6c0" opacity={fl} />
            <circle cx={0} cy={-52} r={24} fill="#ffd67a" opacity={0.2 * fl} />
          </g>
        </g>
        <g transform={`translate(500 700)`}>
          <path d="M -22 0 L 22 0 L 16 70 L -16 70 Z" fill="#c1604a" stroke={INK} strokeWidth={4} />
          {[-1, 0, 1].map((k) => (
            <g key={k} transform={`rotate(${plant * (1 + Math.abs(k) * 0.4) + k * 24} 0 0)`}>
              <path d="M 0 0 C -10 -30 -4 -60 0 -72 C 6 -60 10 -30 0 0 Z" fill="#2f9d57" stroke={INK} strokeWidth={3} />
            </g>
          ))}
        </g>

        {children}
      </g>

      {/* foreground: dust motes + plant leaf crossing in front (fastest parallax) */}
      <g transform={layerT(cam, 1.35)}>
        <g transform={`translate(640 790) rotate(${plant * 1.5} 0 150)`} opacity={0.92}>
          <path d="M 0 160 C -80 80 -60 -20 -30 -60 C -10 20 20 80 0 160 Z" fill="#1f6b43" stroke={INK} strokeWidth={4} />
          <path d="M 0 160 C 50 90 90 20 80 -40 C 40 10 10 80 0 160 Z" fill="#2a8456" stroke={INK} strokeWidth={4} />
        </g>
      </g>

      {/* mood: golden (warm) → cold & sad as the joke lands */}
      <rect x={0} y={0} width={540} height={960} fill="#ff9a40" opacity={0.1 * (1 - cool)} style={{ mixBlendMode: 'multiply' }} />
      {cool > 0.01 && <rect x={0} y={0} width={540} height={960} fill="#3b55a8" opacity={cool * 0.3} style={{ mixBlendMode: 'multiply' }} />}
    </g>
  );
}
