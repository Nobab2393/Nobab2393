import React from "react";
import { Goat } from "./Goat";
import { Ifat, Motiur } from "./Characters";
import { Person } from "./Person";
import { Phone, Extra, Cup, Cloud } from "./Props";
import { OUT, SHADE, W, H, bn, clamp, easeBack, easeInOut, easeOut, rnd, seg } from "./util";

function fmtIn(n: number) {
  const s = Math.floor(n).toString();
  if (s.length <= 3) return bn(s);
  const last = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return bn(rest + "," + last);
}

/* ───────────────── 20–26 : viral phone ───────────────── */
export function ViralPhone({ lt }: { lt: number }) {
  const t = lt;
  const views = 800 * Math.pow(1300, clamp(lt / 5.6));
  const pulse = 1 + Math.sin(t * 14) * 0.015 * (lt > 1 ? 1 : 0);
  const comments = ["কত টাকা?!", "এত টাকা কোথায় পায়?", "বাবা কী করেন?", "😳😳", "তদন্ত হোক", "ছাগল না, সোনা!", "শেয়ার করো সবাই"];
  return (
    <g>
      <defs>
        <linearGradient id="vpBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a1060" />
          <stop offset="1" stopColor="#c2306a" />
        </linearGradient>
        <clipPath id="vpClip">
          <rect x={210} y={250} width={660} height={1300} rx={46} />
        </clipPath>
      </defs>
      <rect width={W} height={H} fill="url(#vpBg)" />
      {Array.from({ length: 16 }).map((_, i) => {
        const k = ((t * 0.18 + rnd(i)) % 1);
        return (
          <text key={i} x={rnd(i + 2) * 1000 + 20} y={1950 - k * 2100} fontSize={60 + rnd(i) * 70} opacity={0.35} textAnchor="middle">
            {["❤️", "↗️", "💬", "👁️"][i % 4]}
          </text>
        );
      })}
      <g transform={`translate(540,900) rotate(${Math.sin(t * 1.2) * 1.5}) scale(${pulse}) translate(-540,-900)`}>
        <rect x={190} y={230} width={700} height={1340} rx={64} fill="#0d0a18" stroke={OUT} strokeWidth={8} />
        <rect x={190} y={230} width={700} height={1340} rx={64} fill="none" stroke="#6a5ad6" strokeWidth={3} opacity={0.6} />
        <g clipPath="url(#vpClip)">
          <rect x={210} y={250} width={660} height={1300} fill="#fff" />
          <rect x={210} y={250} width={660} height={90} fill="#1b1230" />
          <text x={250} y={312} fontSize={42} fontWeight={700} fill="#fff">▶ ভাইরাল রিলস</text>
          <text x={760} y={312} fontSize={34} fill="#ffd93b">🔴 লাইভ</text>
          {/* the video itself — tiny market */}
          <g transform="translate(210,340)">
            <rect width={660} height={560} fill="#8fd0f4" />
            <rect y={330} width={660} height={230} fill="#c8a06c" />
            <Goat x={430} y={520} s={0.9} t={t} shake={0.3} />
            <Ifat x={110} y={530} s={0.78} t={t} armL={[150, 170]} holdL={<Phone back />} armR={[12, 8]} mood="proud" />
            <rect y={0} width={660} height={560} fill="none" stroke={OUT} strokeWidth={0} />
          </g>
          <rect x={210} y={900} width={660} height={140} fill="#fff7e0" />
          <text x={240} y={960} fontSize={36} fontWeight={700} fill="#1b1230">১৫ লাখের ছাগল, ১২ লাখে! 🐐</text>
          <text x={240} y={1012} fontSize={52} fontWeight={700} fill="#d3202c">{fmtIn(views)} ভিউ</text>
          <g transform="translate(0,1060)">
            <rect x={230} y={0} width={190} height={74} rx={37} fill="#ff4a6b" stroke={OUT} strokeWidth={4} />
            <text x={325} y={50} fontSize={36} fontWeight={700} fill="#fff" textAnchor="middle">❤ {fmtIn(views * 0.18)}</text>
            <g transform={`scale(${1 + Math.max(0, Math.sin(t * 9)) * 0.12})`} style={{ transformOrigin: "590px 1100px" }}>
              <rect x={440} y={0} width={250} height={74} rx={37} fill="#2f7dff" stroke={OUT} strokeWidth={4} />
              <text x={565} y={50} fontSize={36} fontWeight={700} fill="#fff" textAnchor="middle">↗ শেয়ার {fmtIn(views * 0.07)}</text>
            </g>
          </g>
          {comments.map((c, i) => {
            const k = (t * 0.5 + i / comments.length) % 1;
            return (
              <g key={i} opacity={clamp(Math.min(k * 5, (1 - k) * 4))} transform={`translate(240,${1500 - k * 360})`}>
                <rect x={0} y={-34} width={c.length * 24 + 60} height={52} rx={26} fill="#eef0ff" stroke={OUT} strokeWidth={3} />
                <text x={26} y={2} fontSize={30} fontWeight={700} fill="#1b1230">{c}</text>
              </g>
            );
          })}
        </g>
      </g>
      {/* share-button storm */}
      {Array.from({ length: 22 }).map((_, i) => {
        const st = 0.6 + i * 0.22;
        const k = (t - st) / 1.6;
        if (k < 0 || k > 1) return null;
        const a = (rnd(i) - 0.5) * 2.6 - 1.57;
        const d = easeOut(k) * (420 + rnd(i + 3) * 350);
        return (
          <text key={i} x={760 + Math.cos(a) * d} y={1160 + Math.sin(a) * d} fontSize={70} opacity={1 - k} textAnchor="middle" transform={`rotate(${k * 200 * (rnd(i) - 0.5)} ${760 + Math.cos(a) * d} ${1160 + Math.sin(a) * d})`}>
            {["↗️", "📤", "🔁", "💬"][i % 4]}
          </text>
        );
      })}
      <g opacity={seg(t, 4.2, 5)}>
        <text x={540} y={1760} textAnchor="middle" fontSize={64} fontWeight={700} fill="#ffd93b" stroke={OUT} strokeWidth={10} paintOrder="stroke">ভিউ: লাফিয়ে লাফিয়ে! 📈</text>
      </g>
    </g>
  );
}

/* ───────────────── montage panels ───────────────── */
const PH = 640;

function Fan({ x, y, t, r = 120 }: { x: number; y: number; t: number; r?: number }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-5} y={-40} width={10} height={40} fill="#555" stroke={OUT} strokeWidth={3} />
      <g transform={`rotate(${t * 520 % 360})`} style={{ opacity: 0.95 }}>
        {[0, 120, 240].map((a) => (
          <ellipse key={a} cx={r * 0.55} cy={0} rx={r * 0.5} ry={13} fill="#d9d3c3" stroke={OUT} strokeWidth={3} transform={`rotate(${a})`} />
        ))}
      </g>
      <circle r={18} fill="#8d8670" stroke={OUT} strokeWidth={3.5} />
    </g>
  );
}

function TeaStall({ t, shock }: { t: number; shock: boolean }) {
  const ft = shock ? Math.min(t, 0.4) : t;
  return (
    <g>
      <rect width={W} height={PH} fill="#e9c38b" />
      <rect y={440} width={W} height={200} fill="#8c6a4a" />
      <rect y={0} width={W} height={36} fill="#c4402e" stroke={OUT} strokeWidth={4} />
      <text x={540} y={28} textAnchor="middle" fontSize={26} fontWeight={700} fill="#fff6c8">রহিমের চা-স্টল · গরম গরম চা</text>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${60 + i * 130},90)`}>
          <rect width={90} height={120} rx={14} fill="#fbf0d0" stroke={OUT} strokeWidth={4} />
          <rect x={6} y={40} width={78} height={60} rx={8} fill={["#d9902f", "#a85a2a", "#7ab35a"][i]} />
          <rect x={14} y={-14} width={62} height={18} rx={6} fill="#c8c0a0" stroke={OUT} strokeWidth={3} />
        </g>
      ))}
      <g transform={`translate(${t > -1 ? 520 + Math.sin(ft * 1.5) * 4 : 520},40) rotate(${Math.sin(ft * 2) * 3} 0 0)`}>
        <line x1={0} y1={0} x2={0} y2={60} stroke={OUT} strokeWidth={4} />
        <circle cy={86} r={26} fill={shock ? "#ffe9a0" : "#ffd75a"} stroke={OUT} strokeWidth={4} />
        <circle cy={86} r={44} fill="rgba(255,220,120,0.25)" />
      </g>
      {/* counter & kettle */}
      <rect x={640} y={330} width={380} height={170} rx={8} fill="#a8794c" stroke={OUT} strokeWidth={5} />
      <rect x={652} y={338} width={356} height={20} fill="rgba(255,255,255,0.2)" />
      <g transform="translate(760,320)">
        <path d="M-50,0 L50,0 L40,-90 Q0,-120 -40,-90 Z" fill="#9aa3b2" stroke={OUT} strokeWidth={5} />
        <path d="M50,-40 Q100,-70 90,-110" stroke={OUT} strokeWidth={10} fill="none" />
        <path d="M50,-40 Q100,-70 90,-110" stroke="#9aa3b2" strokeWidth={5} fill="none" />
        {[0, 1, 2].map((i) => {
          const k = shock ? 0.3 : (ft * 0.7 + i * 0.33) % 1;
          return <path key={i} d={`M${-20 + i * 20},-120 q10,-20 0,-40 q-10,-20 0,-40`} transform={`translate(0,${-k * 40})`} stroke="rgba(255,255,255,0.85)" strokeWidth={8} fill="none" strokeLinecap="round" opacity={1 - k} />;
        })}
      </g>
      {/* tea maker (upper body), pouring */}
      <Person x={900} y={600} s={0.85} t={ft} upper hair="topi" outfit="shirt" top="#e2dccb" beard mood={shock ? "shock" : "suspicious"} armR={[40, -100 + Math.sin(ft * 3) * 5]} armL={[20, -40]} seed={31} look={-0.6} />
      <rect x={640} y={460} width={380} height={40} fill="#8c6a4a" stroke={OUT} strokeWidth={5} />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${690 + i * 120},${430})`}>
          <Cup t={ft} frozen={shock} />
        </g>
      ))}
      {shock && <g transform="translate(700,330)"><Cup t={0} frozen /></g>}
      {/* customers on benches */}
      <rect x={30} y={470} width={540} height={34} rx={8} fill="#bb844d" stroke={OUT} strokeWidth={5} />
      <Extra e={{ x: 130, y: 618, s: 0.9, act: shock ? "shock" : "phone", seed: 32, top: "#6a9bd6", hair: "bald", hairColor: "#999", upper: true }} t={ft} />
      <Extra e={{ x: 290, y: 618, s: 0.9, act: shock ? "stare" : "shake", seed: 33, top: "#d77777", hair: "short", upper: true }} t={ft} />
      <Extra e={{ x: 450, y: 618, s: 0.9, act: shock ? "shock" : "phone", seed: 34, top: "#4a8f6a", hair: "styled", upper: true, mood: "worried" }} t={ft} />
      <rect x={20} y={500} width={560} height={140} fill="#7a5a3c" opacity={0.0} />
    </g>
  );
}

function BusPanel({ t, shock }: { t: number; shock: boolean }) {
  const jit = Math.sin(t * 30) * 1.6 + Math.sin(t * 17) * 1.2;
  const scroll = (t * 260) % 360;
  return (
    <g transform={`translate(0,${jit})`}>
      <rect width={W} height={PH} fill="#3c5f8f" />
      <rect y={0} width={W} height={300} fill="#8fd0f4" />
      {/* scenery scrolling outside window */}
      <g>
        {[-1, 0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${i * 360 - scroll},0)`}>
            <rect x={20} y={150} width={90} height={150} fill="#cf9a6a" stroke={OUT} strokeWidth={4} />
            <rect x={200} y={90} width={10} height={210} fill="#555" stroke={OUT} strokeWidth={3} />
            <path d="M260,240 Q300,130 340,240 Z" fill="#3f8a4a" stroke={OUT} strokeWidth={4} />
          </g>
        ))}
        <rect y={290} width={W} height={26} fill="#555a66" />
        <path d={`M0,303 H${W}`} stroke="#fff" strokeWidth={5} strokeDasharray="40 40" strokeDashoffset={-t * 300} />
      </g>
      <rect x={0} y={0} width={W} height={26} fill="#2a4a7a" stroke={OUT} strokeWidth={4} />
      <rect x={20} y={20} width={W - 40} height={290} rx={20} fill="none" stroke="#e8edf5" strokeWidth={16} />
      <rect y={316} width={W} height={PH - 316} fill="#c9422f" />
      <rect y={316} width={W} height={20} fill="#f2c230" stroke={OUT} strokeWidth={3} />
      {/* straps */}
      {[150, 400, 650, 900].map((x, i) => (
        <g key={i} transform={`translate(${x},30) rotate(${Math.sin(t * 5 + i) * 9})`}>
          <line x1={0} y1={0} x2={0} y2={90} stroke={OUT} strokeWidth={5} />
          <circle cy={110} r={22} fill="none" stroke="#f2c230" strokeWidth={9} />
        </g>
      ))}
      {[0, 1, 2].map((i) => (
        <Extra key={i} e={{ x: 190 + i * 340, y: 672, s: 0.92, act: shock ? "stare" : i === 1 ? "shake" : "phone", seed: 40 + i, top: ["#f2c230", "#7aa6e0", "#e7798f"][i], hair: ["short", "scarf", "topi"][i] as never, outfit: i === 1 ? "dress" : "shirt", hairColor: i === 1 ? "#6a3a8a" : "#1d1620", upper: true, mood: shock ? "shock" : "suspicious" }} t={t} />
      ))}
      <rect y={540} width={W} height={100} fill="#a8321f" stroke={OUT} strokeWidth={5} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={30 + i * 270} y={520} width={230} height={50} rx={10} fill="#7a1f12" stroke={OUT} strokeWidth={4} />
      ))}
    </g>
  );
}

function OfficePanel({ t, shock }: { t: number; shock: boolean }) {
  const ft = t;
  return (
    <g>
      <rect width={W} height={PH} fill="#d7dbe8" />
      <rect y={500} width={W} height={140} fill="#9aa1b8" />
      <rect x={40} y={60} width={200} height={170} fill="#9ed6ff" stroke={OUT} strokeWidth={6} />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={40} y={60 + i * 34} width={200} height={14} fill="rgba(255,255,255,0.55)" />)}
      <g transform="translate(860,110)">
        <circle r={62} fill="#fff" stroke={OUT} strokeWidth={6} />
        {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={0} y1={-52} x2={0} y2={-58} stroke={OUT} strokeWidth={3} transform={`rotate(${i * 30})`} />)}
        <line x1={0} y1={0} x2={0} y2={-38} stroke={OUT} strokeWidth={5} transform={`rotate(${(shock ? 0 : ft) * 6})`} />
        <line x1={0} y1={0} x2={30} y2={0} stroke={OUT} strokeWidth={5} transform="rotate(-50)" />
      </g>
      <Fan x={540} y={40} t={shock ? 0.6 : ft} r={170} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Extra e={{ x: 170 + i * 380, y: 688, s: 0.9, act: shock ? "shock" : i === 0 ? "whisper" : i === 1 ? "phone" : "shake", seed: 50 + i, top: ["#5a7ab8", "#c4b38a", "#9a6aa8"][i], outfit: i === 1 ? "dress" : "shirt", hair: i === 1 ? "scarf" : "short", hairColor: i === 1 ? "#2b3a6a" : "#1d1620", upper: true, mood: shock ? "shock" : undefined, skin: ["#d9a077", "#c88e68", "#e8b48c"][i] }} t={t} />
          <rect x={20 + i * 380} y={540} width={300} height={100} rx={8} fill="#a8794c" stroke={OUT} strokeWidth={5} />
          <rect x={80 + i * 380} y={470} width={140} height={90} rx={8} fill="#2a2f45" stroke={OUT} strokeWidth={5} transform={`translate(${i % 2 ? 40 : 60},0)`} />
        </g>
      ))}
    </g>
  );
}

export function Montage({ lt, shock = false }: { lt: number; shock?: boolean }) {
  const dur = [0, 1.6, 3.2];
  const panels = [TeaStall, BusPanel, OfficePanel];
  return (
    <g>
      <rect width={W} height={H} fill="#1b1230" />
      {panels.map((P, i) => {
        const k = easeOut(seg(lt, dur[i], dur[i] + 0.7));
        const dx = (i % 2 ? 1 : -1) * (1 - k) * W;
        const y = i * PH;
        return (
          <g key={i} transform={`translate(${dx},${y})`}>
            <clipPath id={`mt${i}`}>
              <rect width={W} height={PH} />
            </clipPath>
            <g clipPath={`url(#mt${i})`}>
              <P t={lt} shock={shock} />
              {/* every panel shows the same video on phones — glow marker */}
              {!shock && Array.from({ length: 3 }).map((_, j) => {
                const q = ((lt * 0.35 + j / 3 + i * 0.2) % 1);
                return <text key={j} x={120 + j * 380 + Math.sin(lt * 2 + j) * 20} y={300 - q * 220} fontSize={90} fontWeight={700} fill="#ffd93b" stroke={OUT} strokeWidth={8} paintOrder="stroke" opacity={Math.min(1, q * 4) * (1 - q)}>?</text>;
              })}
              {shock && <rect width={W} height={PH} fill="#10102a" opacity={0.18} />}
            </g>
            <rect width={W} height={PH} fill="none" stroke={OUT} strokeWidth={8} />
          </g>
        );
      })}
    </g>
  );
}

/* ───────────────── 33–40 : Ifat sweating ───────────────── */
export function RoomBG({ t, dark = 0 }: { t: number; dark?: number }) {
  return (
    <g>
      <rect width={W} height={H} fill="#b6a6e6" />
      <rect y={1380} width={W} height={540} fill="#7d6a58" />
      <rect y={1368} width={W} height={20} fill="#51437a" />
      <g transform="translate(110,300)">
        <rect width={300} height={460} fill="#7fc2f2" stroke={OUT} strokeWidth={8} />
        <rect width={300} height={460} fill="url(#vig)" opacity={0.3} />
        <Cloud x={0} y={140} s={0.6} t={t} sp={14} />
        <line x1={150} y1={0} x2={150} y2={460} stroke={OUT} strokeWidth={8} />
        <line x1={0} y1={230} x2={300} y2={230} stroke={OUT} strokeWidth={8} />
      </g>
      <g transform="translate(790,210)">
        <circle r={86} fill="#fff" stroke={OUT} strokeWidth={7} />
        {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={0} y1={-72} x2={0} y2={-80} stroke={OUT} strokeWidth={4} transform={`rotate(${i * 30})`} />)}
        <line x1={0} y1={0} x2={0} y2={-54} stroke={OUT} strokeWidth={6} transform={`rotate(${Math.floor(t) * 6})`} />
        <line x1={0} y1={0} x2={38} y2={0} stroke={OUT} strokeWidth={6} transform="rotate(-30)" />
        <circle r={7} fill={OUT} />
      </g>
      <Fan x={540} y={0} t={t} r={230} />
      <g transform="translate(760,640)">
        <rect width={230} height={300} fill="#fff7e0" stroke={OUT} strokeWidth={7} />
        <rect x={16} y={16} width={198} height={268} fill="#ffd05a" />
        <text x={115} y={170} textAnchor="middle" fontSize={120}>🐐</text>
      </g>
      <rect width={W} height={H} fill="#0a0820" opacity={dark} />
    </g>
  );
}

const CALLERS = ["বাবা 📞", "সাংবাদিক 🎤", "মামা 📞", "অজানা নম্বর ☎️", "চ্যানেল ২৪ 📺"];

export function IfatWorry({ lt }: { lt: number }) {
  const mix = seg(lt, 0.4, 3.4);
  const vib = Math.sin(lt * 60) * 2.2 * (lt > 1 ? 1 : 0);
  const sunDown = lt < 2.0;
  return (
    <g>
      <RoomBG t={lt + 33} />
      {/* giant question marks */}
      {[0, 1, 2, 3].map((i) => {
        const k = seg(lt, 2.2 + i * 0.5, 3 + i * 0.5);
        const pos = [[190, 1000], [880, 900], [200, 1500], [900, 1450]][i];
        return (
          <text key={i} x={pos[0]} y={pos[1]} textAnchor="middle" fontSize={260 + i * 30} fontWeight={700} fill="#ffd93b" stroke={OUT} strokeWidth={14} paintOrder="stroke" transform={`rotate(${Math.sin(lt * 2 + i) * 8} ${pos[0]} ${pos[1]}) scale(${easeBack(k)})`} style={{ transformOrigin: `${pos[0]}px ${pos[1]}px` }} opacity={k}>?</text>
        );
      })}
      <text x={540} y={800} textAnchor="middle" fontSize={560} fontWeight={700} fill="#d3202c" opacity={0.22 * seg(lt, 3.5, 4.5)} stroke={OUT} strokeWidth={10} paintOrder="stroke">?</text>
      <Ifat
        x={540} y={1760} s={2.4} t={lt + 33} seed={3}
        specs={sunDown ? "sun" : "sunUp"}
        mood="proud" mood2="worried" mix={mix}
        lean={Math.sin(lt * 3) * 1.2}
        armR={[22, -150]} holdR={<g transform={`translate(${vib},0)`}><Phone glow="#ff5a6a"><text x={0} y={4} textAnchor="middle" fontSize={11} fill="#fff" fontWeight={700}>📞</text></Phone></g>}
        armL={[24 + Math.sin(lt * 2) * 4, 10]}
        look={Math.sin(lt * 1.5) * 0.8} lookY={0.4} tilt={Math.sin(lt * 4) * 2 * mix}
      />
      {/* incoming call popups */}
      {CALLERS.map((c, i) => {
        const st = 0.8 + i * 1.25;
        const k = seg(lt, st, st + 0.35);
        if (k <= 0 || lt > st + 1.7) return null;
        return (
          <g key={i} transform={`translate(${W - 20 - 520 * easeOut(k)},${230 + (i % 3) * 130}) rotate(${Math.sin(lt * 40) * 0.8})`}>
            <rect width={500} height={108} rx={26} fill="#fff" stroke={OUT} strokeWidth={6} />
            <circle cx={60} cy={54} r={34} fill="#2fbf71" stroke={OUT} strokeWidth={4} />
            <text x={60} y={68} textAnchor="middle" fontSize={40}>📞</text>
            <text x={118} y={48} fontSize={38} fontWeight={700} fill="#1b1230">{c}</text>
            <text x={118} y={86} fontSize={28} fill="#d3202c" fontWeight={700}>ইনকামিং কল…</text>
          </g>
        );
      })}
      <rect width={W} height={H} fill="url(#vig)" />
    </g>
  );
}

/* ───────────────── 40–45 : Motiur watching ───────────────── */
export function OfficeDoor({ lt }: { lt: number }) {
  const open = easeInOut(seg(lt, 1.9, 2.9));
  const t = lt + 40;
  return (
    <g>
      {/* interior */}
      <g>
        <rect width={W} height={H} fill="#c9b79a" />
        <rect y={1000} width={W} height={920} fill="#7b5a3c" />
        <rect y={990} width={W} height={20} fill="#4a3424" />
        <g transform="translate(110,200)">
          <rect width={280} height={420} fill="#9ed6ff" stroke={OUT} strokeWidth={8} />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} y={i * 52} width={280} height={20} fill="rgba(255,255,255,0.5)" />)}
        </g>
        <g transform="translate(560,160)">
          <rect width={300} height={380} fill="#f6efd8" stroke={OUT} strokeWidth={7} />
          <rect x={30} y={40} width={240} height={150} fill="#e0d3ac" stroke={OUT} strokeWidth={3} />
          <text x={150} y={130} fontSize={34} fontWeight={700} textAnchor="middle" fill="#6b4a1e">সনদ ✦</text>
          <circle cx={150} cy={290} r={60} fill="#fff" stroke={OUT} strokeWidth={5} />
          <line x1={150} y1={290} x2={150} y2={248} stroke={OUT} strokeWidth={5} transform={`rotate(${Math.floor(t) * 6} 150 290)`} />
          <line x1={150} y1={290} x2={180} y2={290} stroke={OUT} strokeWidth={5} />
        </g>
        <Motiur
          x={540} y={1516} s={2.1} t={t} upper seed={5}
          mood="stern" mood2="shock" mix={0}
          armR={[26, -145]} armL={[25, -120]} lean={0}
          holdR={<Phone glow="#7be0ff" />}
          look={0} lookY={0.8} tilt={Math.sin(lt * 1.2) * 1}
          bob={Math.sin(lt * 7) * 0.6}
        />
        {/* desk */}
        <path d="M0,1180 L1080,1180 L1080,1920 L0,1920 Z" fill="#6b4727" stroke={OUT} strokeWidth={8} />
        <rect y={1180} width={W} height={36} fill="#8a5d33" stroke={OUT} strokeWidth={6} />
        <rect x={60} y={1030} width={190} height={150} fill="#e9e2c8" stroke={OUT} strokeWidth={5} />
        <rect x={60} y={970} width={190} height={60} fill="#cfc7a6" stroke={OUT} strokeWidth={5} />
        <rect x={780} y={1110} width={200} height={70} rx={8} fill="#2a2f45" stroke={OUT} strokeWidth={6} />
        <rect x={540 - 190} y={1700} width={380} height={140} rx={14} fill="#d8b24a" stroke={OUT} strokeWidth={7} />
        <text x={540} y={1760} textAnchor="middle" fontSize={44} fontWeight={700} fill="#3b2a10">মতিউর রহমান</text>
        <text x={540} y={1812} textAnchor="middle" fontSize={30} fontWeight={700} fill="#3b2a10">ঊর্ধ্বতন কর্মকর্তা, রাজস্ব বিভাগ</text>
        {/* jaw clench pulses via vignette throb */}
        <rect width={W} height={H} fill="#7a0d18" opacity={seg(lt, 3, 4.8) * (0.1 + Math.abs(Math.sin(lt * 5)) * 0.12)} />
      </g>
      {/* door */}
      <g opacity={1 - seg(lt, 2.9, 3.0)}>
        <rect width={W} height={H} fill="#cfd2e0" />
        <rect y={0} width={W} height={160} fill="#aab0c8" />
        <g transform={`translate(190,300)`}>
          <rect width={700} height={1400} fill="#5a3a24" stroke={OUT} strokeWidth={10} />
          <g transform={`translate(0,0) scale(${1 - open * 0.92},1)`}>
            <rect width={700} height={1400} fill="#7b4f30" stroke={OUT} strokeWidth={10} />
            <rect x={60} y={90} width={580} height={440} fill="#8a5c3a" stroke={OUT} strokeWidth={6} />
            <rect x={60} y={620} width={580} height={640} fill="#8a5c3a" stroke={OUT} strokeWidth={6} />
            <rect x={560} y={760} width={22} height={100} rx={10} fill="#e0b84a" stroke={OUT} strokeWidth={5} />
            <rect x={110} y={200} width={480} height={190} rx={14} fill="#e0b84a" stroke={OUT} strokeWidth={8} />
            <rect x={122} y={212} width={456} height={166} rx={8} fill="none" stroke="#fff4b8" strokeWidth={3} />
            <text x={350} y={282} textAnchor="middle" fontSize={50} fontWeight={700} fill="#2b1c08">মতিউর রহমান</text>
            <text x={350} y={346} textAnchor="middle" fontSize={34} fontWeight={700} fill="#2b1c08">ঊর্ধ্বতন কর্মকর্তা</text>
            <path d="M600,100 L640,60" stroke="#fff" strokeWidth={0} />
          </g>
        </g>
        <rect x={320} y={1740} width={440} height={60} fill="rgba(0,0,0,0.0)" />
      </g>
      <rect width={W} height={H} fill="url(#vig)" />
    </g>
  );
}

/* ───────────────── dark room (94–100) ───────────────── */
export function DarkRoom({ lt }: { lt: number }) {
  const t = lt + 94;
  const flip = seg(lt, 3.6, 4.6);
  const glow = (1 - easeInOut(flip)) * (0.55 + Math.sin(lt * 10) * 0.05);
  const rain = Array.from({ length: 24 }).map((_, i) => {
    const k = (lt * 1.3 + rnd(i)) % 1;
    return <line key={i} x1={130 + rnd(i + 1) * 280} y1={300 + k * 440} x2={124 + rnd(i + 1) * 280} y2={320 + k * 440} stroke="#8fb8ff" strokeWidth={3} opacity={0.5} />;
  });
  return (
    <g>
      <rect width={W} height={H} fill="#15112e" />
      <rect y={1380} width={W} height={540} fill="#1d1a2c" />
      <g transform="translate(110,300)">
        <rect width={300} height={460} fill="#2a3a6a" stroke={OUT} strokeWidth={8} />
        {rain}
        <line x1={150} y1={0} x2={150} y2={460} stroke={OUT} strokeWidth={8} />
        <line x1={0} y1={230} x2={300} y2={230} stroke={OUT} strokeWidth={8} />
      </g>
      <g transform="translate(790,260)">
        <circle r={70} fill="#2b2848" stroke={OUT} strokeWidth={6} />
        <line x1={0} y1={0} x2={0} y2={-46} stroke="#8c86c8" strokeWidth={5} transform={`rotate(${Math.floor(lt * 2) * 6})`} />
        <line x1={0} y1={0} x2={30} y2={0} stroke="#8c86c8" strokeWidth={5} transform="rotate(30)" />
      </g>
      <Ifat
        x={540} y={1900} s={2.5} t={t} upper seed={3} specs={null}
        mood="sad" mood2="cry" mix={seg(lt, 0.5, 3)}
        lean={2 + Math.sin(lt * 1.5)} tilt={4}
        armR={flip < 0.5 ? [24, -150] : [18 - flip * 10, 10 + flip * 10]}
        holdR={flip < 0.6 ? <Phone glow="#7be0ff" /> : <Phone back lit={false} />}
        armL={[14, 20]} look={flip < 0.5 ? 0 : 0.2} lookY={flip < 0.5 ? 0.6 : 1}
        bob={Math.sin(lt * 5) * 0.6}
      />
      {/* bed edge */}
      <path d="M-20,1500 L1100,1500 L1100,1920 L-20,1920 Z" fill="#3a3466" stroke={OUT} strokeWidth={8} />
      <rect x={-20} y={1500} width={1120} height={50} fill="#554c92" stroke={OUT} strokeWidth={6} />
      <ellipse cx={540} cy={1060} rx={420} ry={520} fill="#7be0ff" opacity={glow * 0.22} />
      <rect width={W} height={H} fill="#05030f" opacity={0.25 + easeInOut(flip) * 0.4} />
      <rect width={W} height={H} fill="url(#vig)" />
    </g>
  );
}
