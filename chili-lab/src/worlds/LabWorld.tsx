import type { ReactNode } from 'react';
import { clamp, easeBack, fract, hash, noise, rad, seg } from '../lib/anim';
import { Chili, Plate, Smoke, Flame } from '../components/props';
import { Skull } from '../components/props';

const INK = '#1d1226';
export interface Cam { x: number; y: number; z: number; shakeX?: number; shakeY?: number }
export type ChiliState = 'plate' | 'held' | 'gone';

export interface LabProps {
  t: number; cam: Cam; door: number; shockT: number;
  chili: ChiliState; chiliGlow: number; fire?: number; redness?: number;
  children?: ReactNode;
}

export const layerT = (cam: Cam, f: number) =>
  `translate(${270 + (cam.shakeX ?? 0)} ${480 + (cam.shakeY ?? 0)}) scale(${cam.z}) translate(${-cam.x * f} ${-cam.y})`;

export const lightFlick = (t: number, shockT: number) => {
  const d = t - shockT;
  if (d > 0 && d < 1.6) return Math.sin(t * 70) > -0.1 || Math.sin(t * 23) > 0.6 ? 1 : 0.35;
  return noise(t * 3, 4) > 0.97 ? 0.8 : 1;
};

// ---------------- Window content (far parallax layers) ----------------
function Window({ t, cam }: { t: number; cam: Cam }) {
  const sh = (cam.x - 545) * 0.7; // net parallax ≈ 0.3 of camera
  const busX = ((t * 70) % 1500) - 600;
  const rickX = 700 - ((t * 38 + 300) % 1500);
  return (
    <g>
      <clipPath id="labwin"><rect x={430} y={190} width={230} height={240} /></clipPath>
      <g clipPath="url(#labwin)">
        <rect x={430} y={190} width={230} height={240} fill="#8fd0ff" />
        <rect x={430} y={190} width={230} height={90} fill="#74c0f5" />
        {/* clouds: slowest layer */}
        <g transform={`translate(${sh * 0.35} 0)`}>
          {[0, 1, 2, 3].map((i) => {
            const cx = 430 + ((i * 190 + t * (5 + i * 2)) % 700) - 200;
            return (
              <g key={i} transform={`translate(${cx} ${215 + i * 18})`} opacity={0.95}>
                <ellipse rx={38} ry={13} fill="#fff" /><ellipse cx={-20} cy={4} rx={22} ry={10} fill="#fff" /><ellipse cx={22} cy={5} rx={26} ry={11} fill="#fff" />
              </g>
            );
          })}
        </g>
        {/* birds */}
        <g transform={`translate(${sh * 0.4} 0)`}>
          {[0, 1, 2].map((i) => {
            const bx = 700 - ((t * (30 + i * 6) + i * 120) % 800);
            const by = 235 + i * 14 + Math.sin(t * 2 + i) * 6;
            const fl = Math.sin(t * 14 + i * 2) * 5;
            return <path key={i} d={`M ${bx - 7} ${by - fl} Q ${bx - 3} ${by - 3} ${bx} ${by} Q ${bx + 3} ${by - 3} ${bx + 7} ${by - fl}`} stroke="#27324a" strokeWidth={2} fill="none" />;
          })}
        </g>
        {/* far skyline */}
        <g transform={`translate(${sh * 0.55} 0)`}>
          {[...Array(9)].map((_, i) => {
            const h = 60 + hash(i + 2) * 90;
            return <rect key={i} x={250 + i * 62} y={430 - h} width={52} height={h} fill="#9bb4d6" stroke="#7f98bd" strokeWidth={2} />;
          })}
        </g>
        {/* near buildings + street */}
        <g transform={`translate(${sh * 0.8} 0)`}>
          {[...Array(7)].map((_, i) => {
            const h = 50 + hash(i + 12) * 60;
            return (
              <g key={i}>
                <rect x={300 + i * 88} y={410 - h} width={76} height={h} fill={i % 2 ? '#d9a38a' : '#c88e7a'} stroke={INK} strokeWidth={2} />
                {[0, 1].map((k) => <rect key={k} x={310 + i * 88 + k * 30} y={420 - h + 10} width={14} height={16} fill={noise(t * 0.3, i * 3 + k) > 0.3 ? '#ffe8a3' : '#6f8fb8'} />)}
              </g>
            );
          })}
          {/* tree swaying with the wind (blows toward +x like the room fan) */}
          <g transform={`translate(520 410) rotate(${Math.sin(t * 1.3) * 2 + 2})`}>
            <rect x={-4} y={-50} width={8} height={50} fill="#6a4a2f" />
            <g transform={`rotate(${Math.sin(t * 2.1 + 1) * 3} 0 -50)`}>
              <circle cx={0} cy={-68} r={28} fill="#2f9d57" stroke={INK} strokeWidth={2.5} />
              <circle cx={-18} cy={-54} r={18} fill="#3bb066" /><circle cx={20} cy={-56} r={17} fill="#278a4b" />
            </g>
          </g>
        </g>
        <rect x={430} y={410} width={230} height={22} fill="#59606e" />
        {/* traffic: bus & rickshaw, wheels rotate at ground speed */}
        <g transform={`translate(${sh * 1} 0)`}>
          <g transform={`translate(${busX} 400)`}>
            <rect x={-50} y={-30} width={100} height={30} rx={6} fill="#e0452f" stroke={INK} strokeWidth={2.5} />
            {[-34, -12, 10, 32].map((x) => <rect key={x} x={x - 6} y={-24} width={12} height={10} fill="#bfe8ff" />)}
            {[-30, 30].map((x) => (
              <g key={x} transform={`translate(${x} 0)`}><circle r={7} fill="#222" /><path d="M -5 0 H 5" stroke="#ddd" strokeWidth={2} transform={`rotate(${(busX / 7) * 57.3})`} /></g>
            ))}
          </g>
          <g transform={`translate(${rickX} 402)`}>
            <path d="M -20 -4 L -20 -22 Q 0 -30 20 -22 L 20 -4 Z" fill="#2fa6a0" stroke={INK} strokeWidth={2} />
            {[-18, 16].map((x) => (
              <g key={x} transform={`translate(${x} 0)`}><circle r={6} fill="#222" /><path d="M -4 0 H 4" stroke="#ddd" strokeWidth={1.6} transform={`rotate(${(rickX / 6) * 57.3})`} /></g>
            ))}
          </g>
        </g>
      </g>
      {/* glass glare sweeping */}
      <path d={`M ${460 + ((t * 20) % 260) - 30} 190 l 22 0 l -50 240 l -22 0 Z`} fill="#fff" opacity={0.12} clipPath="url(#labwin)" />
      <rect x={430} y={190} width={230} height={240} fill="none" stroke="#f3f7fb" strokeWidth={10} />
      <rect x={430} y={190} width={230} height={240} fill="none" stroke={INK} strokeWidth={3.5} />
      <path d="M 545 190 V 430 M 430 310 H 660" stroke="#f3f7fb" strokeWidth={6} /><path d="M 545 190 V 430 M 430 310 H 660" stroke={INK} strokeWidth={1.5} />
    </g>
  );
}

function CeilingFan({ t, x }: { t: number; x: number }) {
  const th = t * 9;
  const wob = Math.sin(t * 13) * 1.1;
  return (
    <g transform={`rotate(${wob} ${x} 0)`}>
      <rect x={x - 3} y={0} width={6} height={44} fill="#777f90" stroke={INK} strokeWidth={2} />
      <rect x={x - 22} y={40} width={44} height={20} rx={8} fill="#8e98ad" stroke={INK} strokeWidth={3} />
      {[0, 1, 2].map((i) => {
        const a = th + (i * Math.PI * 2) / 3;
        const bx = Math.cos(a) * 110;
        const d = Math.sin(a);
        return { i, bx, d };
      }).sort((p, q) => p.d - q.d).map(({ i, bx, d }) => (
        <line key={i} x1={x} y1={58 + d * 3} x2={x + bx} y2={58 + d * 3} stroke={d > 0 ? '#c9d2e3' : '#9aa5bc'} strokeWidth={11} strokeLinecap="round" />
      ))}
      <ellipse cx={x} cy={58} rx={112} ry={5} fill="#fff" opacity={0.18} />
    </g>
  );
}

function Bubbles({ x, y, t, n = 4, h = 40, w = 8, c = '#d6f7ff' }: { x: number; y: number; t: number; n?: number; h?: number; w?: number; c?: string }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const p = fract(t * (0.5 + hash(i) * 0.5) + i / n);
        return <circle key={i} cx={x + Math.sin(p * 9 + i * 2) * w} cy={y - p * h} r={2 + hash(i + 5) * 2.2} fill={c} opacity={Math.sin(p * Math.PI)} stroke={INK} strokeWidth={0.8} />;
      })}
    </g>
  );
}

function Flask({ x, y, t, color, kind, wob }: { x: number; y: number; t: number; color: string; kind: number; wob: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${wob} 0 0)`}>
      {kind === 0 && <path d="M -7 -62 H 7 V -40 L 26 0 H -26 L -7 -40 Z" fill="#dff6ff" fillOpacity={0.55} stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
      {kind === 1 && <path d="M -8 -64 H 8 V -44 C 34 -38 34 0 0 0 C -34 0 -34 -38 -8 -44 Z" fill="#dff6ff" fillOpacity={0.55} stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
      {kind === 2 && <path d="M -9 -70 H 9 V 0 H -9 Z" fill="#dff6ff" fillOpacity={0.55} stroke={INK} strokeWidth={3} />}
      {kind === 0 && <path d="M -17 -12 L 17 -12 L 24 -2 H -24 Z" fill={color} />}
      {kind === 1 && <path d="M -26 -16 C -20 -26 20 -26 26 -16 C 28 0 -28 0 -26 -16 Z" fill={color} />}
      {kind === 2 && <rect x={-7} y={-40} width={14} height={38} fill={color} />}
      <Bubbles x={0} y={-10} t={t + kind} n={3} h={26} w={5} />
    </g>
  );
}

function Mouse({ t, shockT }: { t: number; shockT: number }) {
  const d = t - shockT;
  const after = d > 0;
  const w0 = 5;
  const tau = 0.9;
  const ang = after ? w0 * (shockT + tau * (1 - Math.exp(-d / tau))) : w0 * t;
  const run = after ? Math.exp(-d / tau) : 1;
  return (
    <g transform="translate(0 0)">
      {/* wheel */}
      <g transform="translate(-18 -34)">
        <circle r={26} fill="none" stroke="#8b94a8" strokeWidth={3.5} />
        {[0, 1, 2, 3].map((i) => <path key={i} d="M 0 0 L 0 -26" stroke="#8b94a8" strokeWidth={2.5} transform={`rotate(${(ang * 57.3) + i * 90})`} />)}
      </g>
      {/* mouse runs on the bottom of the wheel, or stands up & stares after the shock */}
      <g transform={`translate(${after ? 18 : -14} ${-10 - (after ? 4 : 0)}) rotate(${after ? Math.min(1, d * 3) * -55 : 0})`}>
        <ellipse cx={0} cy={-8} rx={15} ry={9} fill="#f1e9de" stroke={INK} strokeWidth={2.5} />
        <circle cx={13} cy={-12} r={8} fill="#f1e9de" stroke={INK} strokeWidth={2.5} />
        <circle cx={10} cy={-20} r={5} fill="#f4a9b4" stroke={INK} strokeWidth={2} />
        <circle cx={17} cy={-13} r={1.6} fill={INK} />
        <circle cx={21} cy={-11} r={1.8} fill="#e86a7b" />
        <path d={`M -15 -8 Q -28 ${-2 + Math.sin(t * 5) * 6} -34 -${8 + Math.sin(t * 4) * 4}`} stroke="#e7a5ad" strokeWidth={2.5} fill="none" />
        <path d={`M -6 -1 L ${-6 + Math.sin(t * 18) * 6 * run} 5 M 6 -1 L ${6 - Math.sin(t * 18) * 6 * run} 5`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        {after && Math.sin(t * 20) > 0 && <path d="M 22 -12 l 8 -2 M 22 -9 l 8 2" stroke={INK} strokeWidth={1.4} />}
      </g>
    </g>
  );
}

function Monitor({ t, redness }: { t: number; redness: number }) {
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const ph = fract(u * 2 - t * (0.8 + redness * 1.6));
    const spike = ph < 0.08 ? -Math.sin((ph / 0.08) * Math.PI) * 26 : ph < 0.14 ? Math.sin(((ph - 0.08) / 0.06) * Math.PI) * 8 : 0;
    pts.push(`${870 + u * 120},${460 + spike}`);
  }
  return (
    <g>
      <rect x={858} y={398} width={144} height={110} rx={8} fill="#2a3144" stroke={INK} strokeWidth={4} />
      <rect x={866} y={406} width={128} height={94} fill="#0c2a22" />
      <polyline points={pts.join(' ')} fill="none" stroke="#4cff9a" strokeWidth={2.5} strokeLinejoin="round" />
      {[0, 1, 2, 3, 4].map((i) => {
        const h = 10 + (0.5 + 0.5 * Math.sin(t * 2 + i * 1.3)) * 20 + redness * 14;
        return <rect key={i} x={874 + i * 10} y={440 - h} width={7} height={h} fill={i > 2 ? '#ff4a3a' : '#ffd23a'} />;
      })}
      <text x={930} y={424} fontSize={11} fontWeight={800} fill={Math.sin(t * 9) > 0 ? '#ff6a5a' : '#ffd0c8'} fontFamily="monospace">3,000,000 SHU</text>
      <rect x={866} y={406} width={128} height={94} fill="#4cff9a" opacity={0.05 + 0.04 * Math.sin(t * 40)} />
      <rect x={918} y={508} width={24} height={10} fill="#3a4258" stroke={INK} strokeWidth={2} />
    </g>
  );
}

export function LabWorld({ t, cam, door, shockT, chili, chiliGlow, fire = 0, redness = 0, children }: LabProps) {
  const fl = lightFlick(t, shockT);
  const shockD = t - shockT;
  const wob = shockD > 0 ? Math.sin(shockD * 30) * 5 * Math.exp(-shockD * 2.2) : 0;
  const clockSec = Math.floor(t);
  const tick = 1 - easeBack(clamp(fract(t) * 4));
  const A = door * 82;
  const cosA = Math.cos(rad(A)), sinA = Math.sin(rad(A));
  const lx = 134 + 132 * cosA;
  const swing = Math.sin(t * 1.6) * 3 + noise(t, 2) * 2;

  return (
    <g>
      {/* ───────── Wall / floor / corridor (action plane, factor 1) ───────── */}
      <g transform={layerT(cam, 1)}>
        <rect x={-600} y={-300} width={2600} height={1100} fill="#cfe6e3" />
        <rect x={-600} y={-300} width={2600} height={360} fill="#e6f1f0" />
        <rect x={-600} y={560} width={2600} height={130} fill="#9fd0cb" />
        <rect x={-600} y={556} width={2600} height={8} fill="#7fb4af" />
        <rect x={-600} y={690} width={2600} height={500} fill="#8fa1bd" />
        {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M ${-600 + i * 120} 690 L ${-900 + i * 190} 1100`} stroke="#7c8eab" strokeWidth={3} />)}
        {[730, 790, 880, 990].map((y) => <path key={y} d={`M -600 ${y} H 2000`} stroke="#7c8eab" strokeWidth={3} />)}
        <rect x={-600} y={684} width={2600} height={8} fill="#6f7f9b" />

        {/* corridor behind the door */}
        <rect x={134} y={272} width={132} height={420} fill="#fff1c6" />
        <rect x={134} y={560} width={132} height={132} fill="#f3d99a" />
        <rect x={150} y={330} width={100} height={150} fill="#bfe6ff" stroke="#d8c68e" strokeWidth={5} opacity={0.9} />
        <rect x={134} y={272} width={132} height={26} fill="#fff9de" />
        {/* door frame */}
        <rect x={124} y={262} width={152} height={430} fill="none" stroke="#5a3d2b" strokeWidth={20} />
        <rect x={114} y={252} width={172} height={20} fill="#6b4a35" stroke={INK} strokeWidth={3} />

        <Window t={t} cam={cam} />

        {/* clock */}
        <g transform="translate(335 190)">
          <circle r={36} fill="#fff" stroke={INK} strokeWidth={5} />
          {[...Array(12)].map((_, i) => <line key={i} x1={0} y1={-30} x2={0} y2={-26} stroke={INK} strokeWidth={2.5} transform={`rotate(${i * 30})`} />)}
          <line x1={0} y1={0} x2={0} y2={-18} stroke={INK} strokeWidth={4} strokeLinecap="round" transform={`rotate(${60 + t * 0.5})`} />
          <line x1={0} y1={0} x2={0} y2={-26} stroke={INK} strokeWidth={3} strokeLinecap="round" transform={`rotate(${180 + t * 6 * 0.1})`} />
          <line x1={0} y1={6} x2={0} y2={-29} stroke="#e0252f" strokeWidth={2} strokeLinecap="round" transform={`rotate(${clockSec * 6 + tick * -3})`} />
          <circle r={3.5} fill="#e0252f" />
        </g>
        {/* hazard poster */}
        <g transform={`translate(330 330) rotate(${wob * 0.2})`}>
          <rect x={-34} y={-44} width={68} height={92} fill="#ffe14a" stroke={INK} strokeWidth={4} />
          <Skull x={0} y={-8} s={0.55} />
          <rect x={-28} y={28} width={56} height={12} fill={INK} />
          <text x={0} y={38} fontSize={9} fontWeight={900} textAnchor="middle" fill="#ffe14a" fontFamily="sans-serif">DANGER</text>
        </g>

        <Monitor t={t} redness={redness} />

        {/* flask shelf (wobbles after the shock) */}
        <rect x={690} y={450} width={160} height={12} fill="#8b6a4a" stroke={INK} strokeWidth={3} />
        <Flask x={720} y={450} t={t} color="#b85cff" kind={1} wob={wob} />
        <Flask x={770} y={450} t={t} color="#35d6c9" kind={0} wob={-wob} />
        <Flask x={820} y={450} t={t} color="#ff9a2e" kind={2} wob={wob * 0.7} />

        {/* mouse cage on upper shelf */}
        <rect x={880} y={340} width={170} height={10} fill="#8b6a4a" stroke={INK} strokeWidth={3} />
        <g transform="translate(965 340)">
          <rect x={-70} y={-100} width={140} height={100} fill="#bfe6ff" fillOpacity={0.25} stroke={INK} strokeWidth={4} />
          {[...Array(9)].map((_, i) => <line key={i} x1={-60 + i * 15} y1={-100} x2={-60 + i * 15} y2={0} stroke="#8b94a8" strokeWidth={1.8} />)}
          <rect x={-70} y={-12} width={140} height={12} fill="#e3c88f" stroke={INK} strokeWidth={3} />
          <g transform="translate(10 -12)"><Mouse t={t} shockT={shockT} /></g>
        </g>

        {/* ceiling + tube light + fan */}
        <rect x={-600} y={-300} width={2600} height={304} fill="#f4f8f8" />
        <rect x={-600} y={0} width={2600} height={8} fill="#c9d8d6" />
        <path d="M 640 80 L 880 80 L 960 330 L 560 330 Z" fill="#fffbe0" opacity={0.16 * fl} />
        <g transform={`rotate(${swing * 0.25} 760 0)`}>
          <line x1={680} y1={0} x2={680} y2={70} stroke={INK} strokeWidth={3} /><line x1={840} y1={0} x2={840} y2={70} stroke={INK} strokeWidth={3} />
          <rect x={640} y={68} width={240} height={14} rx={7} fill={fl > 0.5 ? '#fffdf0' : '#9aa3b0'} stroke={INK} strokeWidth={3.5} />
        </g>
        <CeilingFan t={t} x={470} />

        {/* door light spill onto the floor, grows as the door opens */}
        {door > 0.02 && <path d={`M 134 692 L 266 692 L ${266 + 380 * door} 900 L ${134 - 20} 900 Z`} fill="#fff3c0" opacity={0.3 * Math.min(1, door * 1.5)} />}

        {/* table */}
        <g>
          <rect x={690} y={620} width={190} height={16} fill="#e3d2b0" stroke={INK} strokeWidth={4} />
          <rect x={696} y={636} width={178} height={18} fill="#b89f78" stroke={INK} strokeWidth={3} />
          <rect x={700} y={654} width={14} height={136} fill="#7a8aa6" stroke={INK} strokeWidth={3} />
          <rect x={858} y={654} width={14} height={136} fill="#6a7a96" stroke={INK} strokeWidth={3} />
          <rect x={690} y={788} width={196} height={8} fill="#2b3555" opacity={0.3} />
          {/* beaker */}
          <g transform="translate(815 620)">
            <path d="M -16 -48 L 16 -48 L 14 0 L -14 0 Z" fill="#dff6ff" fillOpacity={0.55} stroke={INK} strokeWidth={3.5} />
            <path d="M -14.5 -22 L 14.5 -22 L 14 0 L -14 0 Z" fill="#59e07b" />
            <Bubbles x={0} y={-10} t={t} n={5} h={30} w={6} />
          </g>
          {/* rack */}
          <g transform="translate(858 620)">
            {['#ff5a8a', '#ffd23a', '#5ab0ff'].map((c, i) => <g key={c}><rect x={-14 + i * 10} y={-38} width={7} height={38} fill="#dff6ff" fillOpacity={0.6} stroke={INK} strokeWidth={2} /><rect x={-13 + i * 10} y={-22} width={5} height={22} fill={c} /></g>)}
          </g>
          <Plate x={775} y={620} />
          {chili === 'plate' && (
            <g transform="translate(775 604) rotate(-6)">
              <Chili t={t} glow={chiliGlow} />
            </g>
          )}
          {chili !== 'gone' && chiliGlow > 0.05 && (
            <Smoke x={775} y={590} t={t} n={10} wind={22} rise={90} size={11} color="#f4f4f6" op={0.55} life={2.2} />
          )}
          {fire > 0.02 && <Flame x={775} y={612} t={t} s={1.2 * fire} />}
        </g>

        {children}

        {/* door leaf — swings on its hinge, drawn in front of the doorway */}
        <g>
          <polygon points={`134,272 ${lx},${272 - 40 * sinA} ${lx},${692 + 22 * sinA} 134,692`} fill="#4a86c5" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <polygon points={`${134 + (lx - 134) * 0.55},${272 - 22 * sinA * 0.55} ${lx},${272 - 40 * sinA} ${lx},${692 + 22 * sinA} ${134 + (lx - 134) * 0.55},${692 + 12 * sinA}`} fill="#3a6da3" />
          <polygon points={`${134 + (lx - 134) * 0.2},${310 - 10 * sinA * 0.2} ${134 + (lx - 134) * 0.8},${310 - 30 * sinA * 0.8} ${134 + (lx - 134) * 0.8},${420 + 8 * sinA * 0.8} ${134 + (lx - 134) * 0.2},${420 + 2 * sinA * 0.2}`} fill="#cfeaff" stroke={INK} strokeWidth={3} />
          <circle cx={134 + (lx - 134) * 0.88} cy={520 + 6 * sinA} r={6 * Math.max(0.25, cosA)} fill="#e8c35b" stroke={INK} strokeWidth={2.5} />
        </g>
      </g>

      {/* ───────── Foreground (fastest parallax, crosses in front) ───────── */}
      <g transform={layerT(cam, 1.45)}>
        <g transform={`rotate(${swing * 0.9} 560 -60)`}>
          <path d="M 560 -60 Q 566 80 560 250" stroke="#1f2a44" strokeWidth={7} fill="none" />
          <g transform="translate(560 250)"><rect x={-26} y={0} width={52} height={34} rx={5} fill="#ffd23a" stroke={INK} strokeWidth={4} /><text y={22} fontSize={12} fontWeight={900} textAnchor="middle" fill={INK} fontFamily="sans-serif">CAUTION</text></g>
        </g>
        <g transform="translate(1100 0)">
          <path d="M -90 1000 L -90 900 Q -90 850 -50 850 L -40 850 L -40 800 L -20 800 L -20 850 L 30 850 L 30 790 L 54 790 L 54 850 Q 100 850 100 900 L 100 1000 Z" fill="#1c2540" opacity={0.78} />
        </g>
      </g>

      {/* mood overlays: spice heat (red) */}
      {redness > 0.01 && <rect x={0} y={0} width={540} height={960} fill="#ff2a00" opacity={redness * 0.22} style={{ mixBlendMode: 'multiply' }} />}
    </g>
  );
}

export const seg01 = seg;
