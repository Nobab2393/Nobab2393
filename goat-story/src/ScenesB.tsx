import React from "react";
import { Goat } from "./Goat";
import { Ifat, Motiur, Officer } from "./Characters";
import { Person } from "./Person";
import { Extra, Phone, Dust } from "./Props";
import { RoomBG } from "./ScenesA";
import { OUT, SHADE, W, H, bounceOut, clamp, easeBack, easeInOut, easeOut, rnd, seg, lerp } from "./util";

export function OpenHand({ skin = "#d3a078" }: { skin?: string }) {
  return (
    <g transform="translate(0,-18)">
      <rect x={-17} y={-18} width={9} height={26} rx={4.5} fill={skin} stroke={OUT} strokeWidth={2.5} />
      <rect x={-8} y={-24} width={9} height={30} rx={4.5} fill={skin} stroke={OUT} strokeWidth={2.5} />
      <rect x={1} y={-24} width={9} height={30} rx={4.5} fill={skin} stroke={OUT} strokeWidth={2.5} />
      <rect x={10} y={-18} width={8} height={24} rx={4} fill={skin} stroke={OUT} strokeWidth={2.5} />
      <ellipse cx={0} cy={6} rx={19} ry={15} fill={skin} stroke={OUT} strokeWidth={3} />
    </g>
  );
}

function Mic({ x, y, rot, push }: { x: number; y: number; rot: number; push: number }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`}>
      <g transform={`translate(0,${-push})`}>
        <rect x={-30} y={140} width={60} height={600} rx={26} fill="#3b3550" stroke={OUT} strokeWidth={6} />
        <rect x={-16} y={-10} width={32} height={160} rx={12} fill="#2a2a38" stroke={OUT} strokeWidth={5} />
        <rect x={-46} y={-78} width={92} height={96} rx={44} fill="#e8402e" stroke={OUT} strokeWidth={6} />
        <rect x={-30} y={-38} width={60} height={26} rx={6} fill="#fff" />
        <text y={-18} textAnchor="middle" fontSize={20} fontWeight={700} fill="#c4301f">LIVE</text>
        <path d="M-34,-64 Q-20,-86 -4,-76" stroke="rgba(255,255,255,0.6)" strokeWidth={6} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

/* ───────────────── 45–58 TV studio ───────────────── */
export function Studio({ t }: { t: number }) {
  const ft = Math.min(t, 55);
  const bt = ft < 50 ? ft : ft < 51 ? 50 : ft - 1;
  const quiet = t >= 50 && t < 51;
  const dlg = t >= 51 && t < 53.2;
  const talk = dlg ? 0.35 + 0.65 * Math.abs(Math.sin(((t - 51) * Math.PI * 7) / 2.2)) : 0;
  const stop = seg(t, 50.8, 51.4) * (1 - seg(t, 53.4, 54.2));
  const shakeHead = dlg ? Math.sin((t - 51) * 12) * 6 : 0;
  const frozen = t >= 55;
  const flash = !quiet && !frozen && ((bt * 2.3) % 1 < 0.04 || (bt * 3.7 + 0.3) % 1 < 0.03);
  return (
    <g filter={frozen ? "url(#frz)" : undefined}>
      <defs>
        <linearGradient id="stW" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d1638" />
          <stop offset="1" stopColor="#2a4aa0" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#stW)" />
      {Array.from({ length: 6 }).map((_, r) =>
        Array.from({ length: 6 }).map((__, c) => {
          const a = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(bt * 1.6 + r * 0.9 + c * 0.7));
          return <rect key={`${r}${c}`} x={20 + c * 176} y={60 + r * 120} width={160} height={104} rx={10} fill={`rgba(90,190,255,${a})`} stroke="rgba(150,220,255,0.4)" strokeWidth={3} />;
        }),
      )}
      <g transform="translate(140,330)">
        <rect width={800} height={430} rx={26} fill="#0b0f26" stroke={OUT} strokeWidth={10} />
        <rect x={16} y={16} width={768} height={398} rx={14} fill="#18265a" />
        <text x={400} y={140} textAnchor="middle" fontSize={96} fontWeight={700} fill="#ffd93b" stroke={OUT} strokeWidth={8} paintOrder="stroke">সত্য নিউজ</text>
        <text x={400} y={210} textAnchor="middle" fontSize={44} fontWeight={700} fill="#fff">বিশেষ প্রতিবেদন</text>
        {Array.from({ length: 22 }).map((_, i) => {
          const h = 20 + Math.abs(Math.sin(bt * 3 + i * 0.7)) * 90;
          return <rect key={i} x={40 + i * 33} y={380 - h} width={22} height={h} rx={5} fill="#5fd0ff" opacity={0.85} />;
        })}
      </g>
      {[200, 880].map((x, i) => (
        <g key={i}>
          <path d={`M${x},0 L${x - 220 + Math.sin(bt * 0.9 + i) * 70},1500 L${x + 220 + Math.sin(bt * 0.9 + i) * 70},1500 Z`} fill="#fff6c8" opacity={0.1} />
          <circle cx={x} cy={20} r={44} fill="#fff6c8" stroke={OUT} strokeWidth={5} />
        </g>
      ))}
      {/* cameras + operators */}
      {[0, 1].map((i) => {
        const x = i ? 930 : 150;
        return (
          <g key={i} transform={`translate(${x},1180)`}>
            <Extra e={{ x: i ? -100 : 100, y: 330, s: 0.7, act: frozen ? "frozen" : "stand", seed: 60 + i, top: "#444a5e", hair: "short", mood: "neutral" }} t={bt} />
            <rect x={-60} y={-60} width={120} height={150} rx={12} fill="#2b2f40" stroke={OUT} strokeWidth={6} />
            <rect x={-48} y={90} width={14} height={380} fill="#2b2f40" stroke={OUT} strokeWidth={4} />
            <rect x={34} y={90} width={14} height={380} fill="#2b2f40" stroke={OUT} strokeWidth={4} />
            <circle cx={0} cy={0} r={46} fill="#161826" stroke={OUT} strokeWidth={6} />
            <circle cx={0} cy={0} r={30} fill="#3a4a86" stroke={OUT} strokeWidth={4} />
            <circle cx={-10} cy={-10} r={8} fill="rgba(255,255,255,0.6)" />
            <circle cx={40} cy={-48} r={10} fill={Math.floor(bt * 2) % 2 ? "#ff2a2a" : "#5a1010"} stroke={OUT} strokeWidth={3} />
          </g>
        );
      })}
      {/* Motiur */}
      <Motiur
        x={540} y={1784} s={2.15} t={bt} upper seed={5}
        mood="stern" mood2="worried" mix={dlg ? 0.45 : 0.15 + seg(t, 53.4, 55) * 0.35}
        talk={talk}
        armR={[lerp(20, 42, stop), lerp(-30, -172, stop)]} holdR={stop > 0.4 ? <OpenHand /> : undefined}
        armL={[22, -40]}
        tilt={shakeHead} look={dlg ? 0 : 0.1} lean={dlg ? Math.sin((t - 51) * 6) * 1.5 : 0}
      />
      {/* desk */}
      <path d="M-20,1440 L1100,1440 L1100,1920 L-20,1920 Z" fill="#11142a" stroke={OUT} strokeWidth={8} />
      <rect x={-20} y={1440} width={1120} height={30} fill="#4a5ec0" stroke={OUT} strokeWidth={6} />
      <rect x={340} y={1640} width={400} height={120} rx={20} fill="#ffd93b" stroke={OUT} strokeWidth={6} />
      <text x={540} y={1722} textAnchor="middle" fontSize={64} fontWeight={700} fill="#1b1230">সত্য নিউজ</text>
      <rect x={496} y={1330} width={16} height={110} fill="#222" stroke={OUT} strokeWidth={3} />
      {/* reporters' microphones pushing in */}
      <Mic x={190} y={1530} rot={-24} push={Math.sin(bt * 2.4) * 16 + seg(t, 53, 54.8) * 70} />
      <Mic x={900} y={1560} rot={22} push={Math.sin(bt * 2.1 + 1) * 16 + seg(t, 53, 54.8) * 70} />
      <Dust t={bt} n={14} color="#bcd7ff" y0={200} y1={1400} wind={14} />
      {flash && <rect width={W} height={H} fill="#fff" opacity={0.55} />}
      {/* chyron */}
      <g transform={`translate(0,${lerp(300, 0, easeOut(seg(t, 51.4, 52.2)))})`} opacity={seg(t, 51.4, 52) }>
        <rect x={0} y={1780} width={W} height={100} fill="#d3202c" stroke={OUT} strokeWidth={6} />
        <rect x={0} y={1780} width={290} height={100} fill="#ffd93b" stroke={OUT} strokeWidth={6} />
        <text x={145} y={1848} textAnchor="middle" fontSize={44} fontWeight={700} fill="#1b1230">ব্রেকিং</text>
        <text x={320 - ((bt * 120) % 1300) + 1000} y={1846} fontSize={44} fontWeight={700} fill="#fff">ছাগল-কাণ্ডে মুখ খুললেন রাজস্ব কর্মকর্তা · “ও আমার ছেলে না!”</text>
      </g>
      {frozen && (
        <g>
          <rect width={W} height={H} fill="#fff" opacity={0.85 * (1 - seg(t, 55, 55.35))} />
          <g transform={`translate(540,520) scale(${easeBack(seg(t, 55.2, 55.7))}) rotate(-6)`}>
            <rect x={-420} y={-80} width={840} height={160} rx={18} fill="#d3202c" stroke={OUT} strokeWidth={8} />
            <text y={30} textAnchor="middle" fontSize={110} fontWeight={700} fill="#fff" stroke={OUT} strokeWidth={4} paintOrder="stroke">ফ্রিজ! 😱</text>
          </g>
        </g>
      )}
    </g>
  );
}

/* ───────────────── 62–66 album ───────────────── */
function Photo({ x, y, rot, kid, seed }: { x: number; y: number; rot: number; kid: number; seed: number }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`}>
      <rect x={-150} y={-190} width={300} height={380} fill="#fffaf0" stroke={OUT} strokeWidth={5} />
      <rect x={-130} y={-170} width={260} height={290} fill={["#a9d4ee", "#f0cf9a"][seed % 2]} />
      <rect x={-130} y={30} width={260} height={90} fill="#8fb36a" />
      <g transform="translate(0,100)">
        <Motiur t={0} s={0.5} x={-40} hair="grey" specs={null} stache mood="smile" armR={[18, 28]} />
        <Ifat t={0} s={0.26} x={52} specs={null} hair="short" mood="smile" top="#d7463a" outfit="shirt" pants="#3a3a66" armL={[20, 20]} armR={[25, 20]} />
      </g>
      <rect x={-130} y={-170} width={260} height={290} fill="rgba(150,100,40,0.28)" />
      <text y={165} textAnchor="middle" fontSize={26} fontWeight={700} fill="#5a3a1a">বাবা আর ছোট্ট ইফাত</text>
      <rect x={-50} y={-206} width={100} height={34} fill="rgba(240,220,150,0.85)" transform={`rotate(${kid})`} />
    </g>
  );
}

export function Album({ lt }: { lt: number }) {
  const t = lt + 62;
  const flip1 = easeInOut(seg(lt, 1.0, 1.9));
  const flip2 = easeInOut(seg(lt, 2.4, 3.3));
  return (
    <g>
      <rect width={W} height={H} fill="#5a3a22" />
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} y={i * 170} width={W} height={6} fill="rgba(0,0,0,0.18)" />)}
      <ellipse cx={540} cy={900} rx={560} ry={720} fill="#ffe7a8" opacity={0.18 + Math.sin(t * 3) * 0.02} />
      <g transform={`translate(540,960) rotate(${-2 + Math.sin(t) * 0.3})`}>
        <rect x={-480} y={-640} width={960} height={1280} rx={24} fill="#7a2a22" stroke={OUT} strokeWidth={8} />
        <rect x={-460} y={-620} width={460} height={1240} fill="#f3e6c8" stroke={OUT} strokeWidth={5} />
        <rect x={0} y={-620} width={460} height={1240} fill="#f8edd2" stroke={OUT} strokeWidth={5} />
        <Photo x={-230} y={-290} rot={-4} kid={-8} seed={0} />
        <Photo x={-230} y={290} rot={3} kid={6} seed={1} />
        <Photo x={230} y={-260} rot={4} kid={-6} seed={1} />
        <Photo x={230} y={300} rot={-3} kid={8} seed={0} />
        {/* page turns */}
        <g transform={`scale(${1 - flip1 * 2},1)`} opacity={flip1 < 0.5 ? 1 : 0}>
          <rect x={0} y={-620} width={460} height={1240} fill="#efe0be" stroke={OUT} strokeWidth={5} />
          <rect x={0} y={-620} width={460} height={1240} fill={SHADE} opacity={flip1 * 0.8} />
        </g>
        <g transform={`scale(${1 - flip2 * 2},1)`} opacity={flip2 < 0.5 && flip1 >= 1 ? 1 : 0}>
          <rect x={0} y={-620} width={460} height={1240} fill="#efe0be" stroke={OUT} strokeWidth={5} />
        </g>
        <g transform="translate(-230,-600)">
          <text textAnchor="middle" fontSize={34} fontWeight={700} fill="#7a4a22">পারিবারিক স্মৃতি</text>
        </g>
      </g>
      <Dust t={t} n={20} color="#fff0c0" y0={100} y1={1800} wind={10} />
      <rect width={W} height={H} fill="url(#vig)" />
    </g>
  );
}

/* ───────────────── 66–70 Ifat crying ───────────────── */
export function IfatCry({ lt }: { lt: number }) {
  const t = lt + 66;
  const mix = seg(lt, 0.3, 2.4);
  const flick = 0.12 + 0.08 * Math.sin(t * 17) + 0.05 * Math.sin(t * 31);
  return (
    <g>
      <rect width={W} height={H} fill="#1a1636" />
      <rect y={1300} width={W} height={620} fill="#2b2548" />
      {/* TV on the wall */}
      <g transform="translate(90,300)">
        <rect width={420} height={300} rx={18} fill="#0b0b14" stroke={OUT} strokeWidth={8} />
        <rect x={14} y={14} width={392} height={272} rx={8} fill="#2a3a6a" />
        <g transform="translate(210,230) scale(0.62)">
          <Motiur t={5} upper={true} x={0} y={0} mood="stern" talk={0} armL={[20, 20]} armR={[20, 20]} />
        </g>
        <rect x={14} y={236} width={392} height={50} fill="#d3202c" />
        <text x={210} y={272} textAnchor="middle" fontSize={26} fontWeight={700} fill="#fff">“ও আমার ছেলে না!”</text>
        <rect x={14} y={14} width={392} height={272} rx={8} fill="rgba(160,210,255,0.14)" opacity={0.5 + flick} />
      </g>
      {/* sofa */}
      <rect x={60} y={1050} width={960} height={500} rx={70} fill="#7a3b4a" stroke={OUT} strokeWidth={8} />
      <Ifat
        x={540} y={1900} s={2.5} t={t} upper seed={3} specs={null}
        mood="sad" mood2="cry" mix={mix}
        armR={[30, -158]} armL={[16, 22]}
        lean={Math.sin(lt * 9) * 0.8 * mix} tilt={-3 + Math.sin(lt * 2) * 2}
        look={lt < 1.2 ? -0.9 : 0} lookY={0.3}
        bob={Math.sin(lt * 11) * 1.3 * mix}
      />
      <rect x={-20} y={1500} width={1120} height={420} fill="#8c4658" stroke={OUT} strokeWidth={8} />
      <rect x={140} y={1420} width={260} height={160} rx={40} fill="#a65a6c" stroke={OUT} strokeWidth={6} transform="rotate(-8 270 1500)" />
      <ellipse cx={540} cy={1000} rx={500} ry={600} fill="#9ad0ff" opacity={flick * 0.6} />
      <rect width={W} height={H} fill="url(#vig)" />
    </g>
  );
}

/* ───────────────── 70–73 nameplate removal ───────────────── */
export function Nameplate({ lt }: { lt: number }) {
  const t = lt + 70;
  const unscrew = seg(lt, 0.3, 2.0);
  const fall = seg(lt, 2.0, 3.0);
  const plateY = 560 + (1450 - 560) * bounceOut(fall) * (fall > 0 ? 1 : 0);
  const rot = fall > 0 ? -18 * easeOut(fall) + Math.sin(fall * 30) * 3 * (1 - fall) : 0;
  const screws = [[-250, -70], [250, -70], [-250, 70], [250, 70]];
  const tool = (Math.sin(unscrew * 40) * 0.5 + 0.5);
  return (
    <g>
      <rect width={W} height={H} fill="#9a8a78" />
      <rect y={0} width={W} height={H} fill="#7b4f30" />
      <rect x={100} y={150} width={880} height={1100} fill="#8a5c3a" stroke={OUT} strokeWidth={8} />
      <rect x={100} y={1350} width={880} height={500} fill="#8a5c3a" stroke={OUT} strokeWidth={8} />
      {/* mark where the plate was */}
      <rect x={160} y={470} width={760} height={180} rx={14} fill="#6a4228" opacity={0.9} />
      <g transform={`translate(540,560)`} />
      {screws.map(([sx, sy], i) => {
        const out = unscrew * 14;
        return fall >= 0.01 ? null : null;
      })}
      <g transform={`translate(540,${plateY}) rotate(${rot})`}>
        <rect x={-380} y={-90} width={760} height={180} rx={14} fill="#e0b84a" stroke={OUT} strokeWidth={8} />
        <rect x={-366} y={-76} width={732} height={152} rx={8} fill="none" stroke="#fff4b8" strokeWidth={3} />
        <rect x={-380} y={-90} width={760} height={50} rx={14} fill="rgba(255,255,255,0.22)" />
        <text y={-6} textAnchor="middle" fontSize={64} fontWeight={700} fill="#2b1c08">মতিউর রহমান</text>
        <text y={52} textAnchor="middle" fontSize={38} fontWeight={700} fill="#2b1c08">ঊর্ধ্বতন কর্মকর্তা, রাজস্ব বিভাগ</text>
        {screws.map(([sx, sy], i) => (
          <g key={i} transform={`translate(${sx},${sy})`}>
            <circle r={14} fill="#c9c9d6" stroke={OUT} strokeWidth={4} />
            <path d="M-8,0 L8,0" stroke={OUT} strokeWidth={4} transform={`rotate(${unscrew * 900 + i * 40})`} />
          </g>
        ))}
      </g>
      {fall < 0.01 && (
        <g transform={`translate(${540 + 250},${630 + (unscrew < 0.5 ? 0 : 0)})`}>
          <g transform={`rotate(-8)`}>
            <path d="M0,0 L520,300" stroke="#444" strokeWidth={0} />
            <rect x={80 + tool * 6} y={-30} width={420} height={60} rx={26} fill="#2a5aa8" stroke={OUT} strokeWidth={6} />
            <rect x={-30 + tool * 6} y={-12} width={130} height={24} fill="#c9c9d6" stroke={OUT} strokeWidth={4} />
            <rect x={470} y={-48} width={200} height={96} rx={44} fill="#d9a077" stroke={OUT} strokeWidth={6} />
            <rect x={600} y={-60} width={400} height={120} rx={40} fill="#2a3558" stroke={OUT} strokeWidth={6} />
          </g>
        </g>
      )}
      <Dust t={t} n={12} color="#d8c8a8" y0={200} y1={1700} wind={30} />
      <rect width={W} height={H} fill="url(#vig)" />
    </g>
  );
}

/* ───────────────── 73–78 corridor walk ───────────────── */
function WallDoor({ side, p1, p2 }: { side: "L" | "R"; p1: number; p2: number }) {
  const X = (p: number) => (side === "L" ? 380 * p : 1080 - 380 * p);
  const top = (p: number) => 560 * p;
  const bot = (p: number) => 1920 - 1020 * p;
  const hh = (p: number, k: number) => lerp(top(p), bot(p), k);
  const pts = [
    [X(p1), hh(p1, 0.12)],
    [X(p2), hh(p2, 0.12)],
    [X(p2), hh(p2, 1)],
    [X(p1), hh(p1, 1)],
  ];
  const d = `M${pts.map((p) => p.join(",")).join(" L")} Z`;
  const pts2 = [
    [lerp(X(p1), X(p2), 0.15), hh(lerp(p1, p2, 0.15), 0.2)],
    [lerp(X(p1), X(p2), 0.85), hh(lerp(p1, p2, 0.85), 0.2)],
    [lerp(X(p1), X(p2), 0.85), hh(lerp(p1, p2, 0.85), 0.96)],
    [lerp(X(p1), X(p2), 0.15), hh(lerp(p1, p2, 0.15), 0.96)],
  ];
  return (
    <g>
      <path d={d} fill="#6b4727" stroke={OUT} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M${pts2.map((p) => p.join(",")).join(" L")} Z`} fill="#7d5532" stroke={OUT} strokeWidth={3} />
    </g>
  );
}

export function Corridor({ lt }: { lt: number }) {
  const t = lt + 73;
  const e = easeInOut(seg(lt, 0, 5));
  const walk = lt * 6.2;
  const cs = Math.abs(Math.sin(walk)) * 7;
  const flick = Math.sin(t * 30) > 0.9 ? 0.5 : 1;
  const ms = lerp(1.0, 2.4, e);
  const my = lerp(1190, 1880, e);
  return (
    <g transform={`translate(0,${cs})`}>
      <rect width={W} height={H} fill="#d9d4c8" />
      <path d="M0,0 L1080,0 L700,560 L380,560 Z" fill="#efeae0" stroke={OUT} strokeWidth={5} />
      <path d="M0,0 L380,560 L380,900 L0,1920 Z" fill="#c8c0b0" stroke={OUT} strokeWidth={5} />
      <path d="M1080,0 L700,560 L700,900 L1080,1920 Z" fill="#b9b0a0" stroke={OUT} strokeWidth={5} />
      <path d="M0,1920 L380,900 L700,900 L1080,1920 Z" fill="#8f8a9a" stroke={OUT} strokeWidth={5} />
      <rect x={380} y={560} width={320} height={340} fill="#f4efe2" stroke={OUT} strokeWidth={5} />
      <rect x={430} y={620} width={220} height={280} fill="#9ed6ff" stroke={OUT} strokeWidth={4} />
      {[0.2, 0.45, 0.62, 0.78].map((p, i) => {
        const y = 1920 - 1020 * p;
        const x0 = lerp(0, 380, p);
        const x1 = lerp(1080, 700, p);
        return <line key={i} x1={x0} y1={y} x2={x1} y2={y} stroke="rgba(0,0,0,0.18)" strokeWidth={3} />;
      })}
      <WallDoor side="L" p1={0.08} p2={0.3} />
      <WallDoor side="R" p1={0.08} p2={0.3} />
      <WallDoor side="L" p1={0.42} p2={0.56} />
      <WallDoor side="R" p1={0.42} p2={0.56} />
      <WallDoor side="L" p1={0.68} p2={0.78} />
      {[0.15, 0.4, 0.62, 0.8].map((p, i) => {
        const w = lerp(380, 100, p);
        const y = 560 * p + 24;
        return <rect key={i} x={540 - w / 2} y={y} width={w} height={lerp(26, 8, p)} fill="#fffbe0" stroke={OUT} strokeWidth={3} opacity={i === 1 ? flick : 1} />;
      })}
      {/* colleagues — look away */}
      <Extra e={{ x: 150, y: 1600, s: 0.85, act: "stand", seed: 71, top: "#7aa6e0", hair: "short", mood: "worried", flip: false }} t={t} />
      <Extra e={{ x: 930, y: 1560, s: 0.8, act: "stand", seed: 72, top: "#d98fb0", outfit: "dress", hair: "scarf", hairColor: "#2b3a6a", mood: "neutral", flip: true }} t={t} />
      <Extra e={{ x: 215, y: 1320, s: 0.58, act: "stand", seed: 73, top: "#c9b36a", hair: "bald", hairColor: "#999", mood: "neutral" }} t={t} />
      <Extra e={{ x: 865, y: 1330, s: 0.56, act: "stand", seed: 74, top: "#6aa88a", hair: "styled", mood: "worried" }} t={t} />
      <Motiur
        x={540} y={my} s={ms} t={t} seed={5}
        mood="sad" mood2="stern" mix={0.35}
        walk={walk} walkAmp={0.9} lean={3} tilt={7} look={0} lookY={1}
        armL={[7, 3]} armR={[7, 3]}
        front={
          <g transform={`translate(0,${Math.abs(Math.sin(walk)) * 3})`}>
            <path d="M-34,-250 q-6,-40 8,-50 q10,20 14,50" fill="#3f9a5a" stroke={OUT} strokeWidth={3} />
            <rect x={-64} y={-246} width={128} height={104} fill="#c79a64" stroke={OUT} strokeWidth={5} />
            <path d="M-64,-246 L64,-246 L56,-230 L-56,-230 Z" fill="#dcb27a" stroke={OUT} strokeWidth={3} />
            <rect x={-26} y={-212} width={52} height={22} rx={3} fill="#e9e2c8" stroke={OUT} strokeWidth={2.5} />
            <rect x={36} y={-246} width={28} height={104} fill={SHADE} />
          </g>
        }
      />
      <rect width={W} height={H} fill="url(#vig)" />
    </g>
  );
}

/* ───────────────── 78–87 investigation ───────────────── */
export function Investigation({ lt }: { lt: number }) {
  const t = lt + 78;
  const docs = [0.4, 1.4, 2.5, 3.6, 4.8, 6.0];
  const tick = Math.max(0, Math.sin(lt * 3.2));
  const stampK = (s: number) => {
    const k = (lt - s) / 0.5;
    return k < 0 ? 0 : k > 1 ? 1 : k;
  };
  return (
    <g>
      <rect width={W} height={H} fill="#7e8a7a" />
      <rect y={1380} width={W} height={540} fill="#59503f" />
      {/* window with blinds & light shafts */}
      <g transform="translate(90,150)">
        <rect width={360} height={500} fill="#cfe9ff" stroke={OUT} strokeWidth={8} />
        {Array.from({ length: 10 }).map((_, i) => <rect key={i} y={i * 50} width={360} height={26} fill="#a9a69a" stroke={OUT} strokeWidth={2} />)}
      </g>
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${130 + i * 80},650 L${300 + i * 150},1500 L${380 + i * 150},1500 L${220 + i * 80},650 Z`} fill="#fff6c8" opacity={0.07 + Math.sin(t * 0.8 + i) * 0.01} />)}
      <g transform="translate(560,170)">
        <rect width={420} height={380} fill="#b78e5e" stroke={OUT} strokeWidth={8} />
        {[[40, 40], [220, 50], [60, 200], [240, 210]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x},${y}) rotate(${(i - 1.5) * 4})`}>
            <rect width={140} height={110} fill="#fffdf0" stroke={OUT} strokeWidth={3} />
            <circle cx={70} cy={-4} r={7} fill="#d3202c" stroke={OUT} strokeWidth={2} />
            <path d="M20,30 H120 M20,52 H100 M20,74 H112" stroke="#888" strokeWidth={4} />
          </g>
        ))}
        <path d={`M110,40 L290,60 L130,200 L310,215`} stroke="#d3202c" strokeWidth={5} fill="none" strokeDasharray="1 0" />
        <text x={210} y={-18} textAnchor="middle" fontSize={34} fontWeight={700} fill="#fff6c8" stroke={OUT} strokeWidth={6} paintOrder="stroke">তদন্ত বোর্ড</text>
      </g>
      <g transform="translate(900,760)">
        <circle r={64} fill="#fff" stroke={OUT} strokeWidth={6} />
        <line x1={0} y1={0} x2={0} y2={-46} stroke={OUT} strokeWidth={5} transform={`rotate(${Math.floor(lt) * 6})`} />
        <line x1={0} y1={0} x2={30} y2={0} stroke={OUT} strokeWidth={5} transform="rotate(40)" />
      </g>
      <Officer
        x={540} y={1794} s={2.15} t={t} upper seed={8}
        mood="stern" mood2="suspicious" mix={0.4 + 0.2 * Math.sin(lt)}
        armR={[16 + tick * 6, 38 - tick * 30]} armL={[26, -60]}
        holdR={<g transform="rotate(20) translate(0,-4)"><rect x={-3} y={-30} width={7} height={46} rx={3} fill="#d3202c" stroke={OUT} strokeWidth={2.5} /></g>}
        holdL={<g transform="rotate(10) translate(8,-18)"><rect x={-26} y={-34} width={54} height={70} fill="#d9b25a" stroke={OUT} strokeWidth={3.5} /><rect x={-26} y={-34} width={54} height={14} fill="#e9c878" stroke={OUT} strokeWidth={3} /></g>}
        look={0} lookY={0.9} tilt={2}
        front={<g><rect x={-30} y={-258} width={34} height={46} rx={5} fill="#fff" stroke={OUT} strokeWidth={3} /><rect x={-24} y={-250} width={20} height={16} fill="#6a8fd0" /></g>}
      />
      {/* table */}
      <path d="M-20,1450 L1100,1450 L1100,1920 L-20,1920 Z" fill="#6b4727" stroke={OUT} strokeWidth={8} />
      <rect x={-20} y={1450} width={1120} height={34} fill="#8a5d33" stroke={OUT} strokeWidth={6} />
      {/* file mountain */}
      {[0, 1, 2, 3, 4].map((i) => {
        const k = easeOut(seg(lt, 0.2 + i * 1.0, 0.9 + i * 1.0));
        return <rect key={i} x={40 + (i % 2) * 20} y={1450 - (i + 1) * 46 * k + 6} width={230} height={46} fill={["#d9b25a", "#c0504d", "#7aa6e0", "#8fbf7a", "#e0cf8a"][i]} stroke={OUT} strokeWidth={4} opacity={k} />;
      })}
      {/* deeds sliding on table */}
      {docs.map((s, i) => {
        const k = easeOut(seg(lt, s, s + 0.55));
        if (k <= 0) return null;
        const fromX = i % 2 ? 1300 : -300;
        const tx = lerp(fromX, 240 + (i % 3) * 270, k);
        const ty = 1530 + Math.floor(i / 3) * 170 + (i % 2) * 20;
        const marked = seg(lt, s + 0.8, s + 1.3);
        return (
          <g key={i} transform={`translate(${tx},${ty}) rotate(${(i - 2.5) * 3})`}>
            <rect x={-110} y={-68} width={220} height={150} fill="#fffdf0" stroke={OUT} strokeWidth={4} />
            <text x={0} y={-30} textAnchor="middle" fontSize={26} fontWeight={700} fill="#5a3a1a">{["বাড়ির দলিল", "জমির দলিল", "সম্পদ বিবরণী", "ব্যাংক হিসাব", "ফ্ল্যাট চুক্তি", "প্লট দলিল"][i]}</text>
            <path d="M-80,0 H80 M-80,24 H60 M-80,48 H70" stroke="#999" strokeWidth={4} />
            <path d="M40,-10 l18,26 l40,-60" stroke="#d3202c" strokeWidth={9} fill="none" strokeLinecap="round" strokeDasharray="120" strokeDashoffset={120 * (1 - marked)} />
          </g>
        );
      })}
      {[2.8, 6.2].map((s, i) => {
        const k = stampK(s);
        if (k <= 0) return null;
        const sc = k < 0.5 ? lerp(2.6, 1, k * 2) : 1;
        const shake = k > 0.5 && k < 0.8 ? Math.sin(k * 90) * 4 : 0;
        return (
          <g key={i} transform={`translate(${i ? 720 : 330},${i ? 1330 : 1290}) rotate(${i ? 8 : -10}) scale(${sc}) translate(${shake},0)`} opacity={Math.min(1, k * 3)}>
            <rect x={-250} y={-70} width={500} height={140} rx={14} fill="rgba(255,255,255,0.15)" stroke="#d3202c" strokeWidth={12} />
            <text y={26} textAnchor="middle" fontSize={84} fontWeight={700} fill="#d3202c" stroke="#fff" strokeWidth={3} paintOrder="stroke">{i ? "তদন্তাধীন" : "অভিযোগ"}</text>
          </g>
        );
      })}
      <Dust t={t} n={10} color="#fff6c8" y0={300} y1={1400} wind={8} />
      <rect width={W} height={H} fill="url(#vig)" />
    </g>
  );
}

/* ───────────────── 87–91 headlines ───────────────── */
const HEADS = ["ছাগল-কাণ্ডে তোলপাড়", "সম্পদের হিসাব চাইল তদন্ত", "বেতনের সঙ্গে মেলে না?", "ভাইরাল ভিডিও, বিপাকে কর্মকর্তা"];
export function Headlines({ lt }: { lt: number }) {
  return (
    <g>
      <rect width={W} height={H} fill="#16204a" />
      {Array.from({ length: 16 }).map((_, i) => (
        <path key={i} d="M540,960 L-200,-100 L200,-300 Z" fill="rgba(255,255,255,0.05)" transform={`rotate(${i * 22.5 + lt * 10} 540 960)`} />
      ))}
      {HEADS.map((h, i) => {
        const k = seg(lt, i * 0.95, i * 0.95 + 0.6);
        if (k <= 0) return null;
        const e = easeOut(k);
        const sc = lerp(0.1, 1, e);
        const rot = lerp(720 * (i % 2 ? -1 : 1), (i - 1.5) * 6, e);
        const y = 560 + i * 290;
        return (
          <g key={i} transform={`translate(540,${y}) rotate(${rot}) scale(${sc})`}>
            <rect x={-440} y={-150} width={880} height={300} fill="#f6f1de" stroke={OUT} strokeWidth={8} />
            <rect x={-440} y={-150} width={880} height={56} fill="#1b1230" />
            <text x={0} y={-108} textAnchor="middle" fontSize={34} fontWeight={700} fill="#fff6c8">দৈনিক খবর ✦ বিশেষ সংখ্যা</text>
            <text x={-410} y={20} fontSize={i === 1 ? 58 : 64} fontWeight={700} fill="#1b1230">{h}</text>
            <path d="M-410,60 H200 M-410,92 H150 M-410,124 H180" stroke="#8a8676" strokeWidth={6} />
            <rect x={250} y={34} width={160} height={100} fill="#ffd05a" stroke={OUT} strokeWidth={4} />
            <text x={330} y={110} textAnchor="middle" fontSize={64}>🐐</text>
          </g>
        );
      })}
    </g>
  );
}

/* ───────────────── end card ───────────────── */
export function EndCard({ t }: { t: number }) {
  const k = seg(t, 118, 118.35) * (1 - seg(t, 119.7, 120));
  if (k <= 0) return null;
  const bounce = Math.sin(t * 9) * 6;
  return (
    <g opacity={k}>
      <rect width={W} height={H} fill="#10102a" opacity={0.45} />
      <g transform="translate(540,760)">
        <rect x={-460} y={-130} width={920} height={260} rx={40} fill="#ffd93b" stroke={OUT} strokeWidth={10} />
        <text y={-14} textAnchor="middle" fontSize={62} fontWeight={700} fill="#1b1230">এমন সত্য ঘটনা আরো</text>
        <text y={70} textAnchor="middle" fontSize={62} fontWeight={700} fill="#d3202c">শুনতে Follow করো!</text>
      </g>
      <g transform={`translate(540,${1020 + bounce})`}>
        <rect x={-260} y={-60} width={520} height={120} rx={60} fill="#e8223e" stroke={OUT} strokeWidth={8} />
        <text y={20} textAnchor="middle" fontSize={56} fontWeight={700} fill="#fff">＋ Follow</text>
      </g>
      <text x={540} y={1240} textAnchor="middle" fontSize={64} fontWeight={700} fill="#fff" stroke={OUT} strokeWidth={10} paintOrder="stroke">পরের গল্প মিস কোরো না!</text>
      <g transform="translate(540,1380)">
        <rect x={-190} y={-34} width={380} height={68} rx={34} fill="rgba(0,0,0,0.55)" stroke="#fff" strokeWidth={3} />
        <text y={14} textAnchor="middle" fontSize={34} fontWeight={700} fill="#fff">🤖 AI-generated · সত্য ঘটনা অবলম্বনে</text>
      </g>
    </g>
  );
}

