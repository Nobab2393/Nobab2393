import { Head } from "./Character";
import { RESET, SFX_TEXT, SUBS, clamp, seg, sseg } from "../lib/timeline";

const bn = "'Noto Sans Bengali','Hind Siliguri','Kalpurush',sans-serif";

// deterministic pseudo-random
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const LINES = Array.from({ length: 64 }, (_, i) => ({
  a: (i / 64) * Math.PI * 2 + rnd(i) * 0.08,
  w: 0.01 + rnd(i + 9) * 0.028,
  r0: 150 + rnd(i + 3) * 120,
  jitter: rnd(i + 21),
}));

function SpeedLines({ k, t }: { k: number; t: number }) {
  if (k <= 0.01) return null;
  const q = Math.floor(t * 12);
  return (
    <g opacity={clamp(k)}>
      {LINES.map((l, i) => {
        const a = l.a + (rnd(i + q * 7) - 0.5) * 0.03;
        const r1 = 900;
        const r0 = l.r0 + rnd(i + q) * 40;
        const p = (r: number, da: number) => `${270 + Math.cos(a + da) * r},${480 + Math.sin(a + da) * r}`;
        return <polygon key={i} points={`${p(r0, 0)} ${p(r1, -l.w)} ${p(r1, l.w)}`} fill="#fff" opacity={0.5 + l.jitter * 0.3} />;
      })}
    </g>
  );
}

const outlined = (stroke: string, w: number): React.CSSProperties => ({
  paintOrder: "stroke",
  stroke,
  strokeWidth: w,
  strokeLinejoin: "round",
});

export function Overlay({ t, subs = true }: { t: number; subs?: boolean }) {
  /* ---- hook title (0 – 3 s) ---- */
  const hook = t < 3.1;
  const hookPop = 0.94 + 0.1 * Math.exp(-t * 9);
  const hookOp = t > 2.6 ? 1 - seg(t, 2.6, 3.0) : 1;

  /* ---- speed lines ---- */
  let lines = 0;
  if (t > 0.08 && t < 0.6) lines = Math.max(lines, 1 - seg(t, 0.08, 0.6));
  if (t > 11.58 && t < 12.5) lines = Math.max(lines, 1 - seg(t, 11.58, 12.5));
  if (t > 28.9 && t < 30) lines = Math.max(lines, 0.3 + 0.5 * sseg(t, 28.9, 30));
  if (t > 37 && t < 37.9) lines = Math.max(lines, 1 - seg(t, 37, 37.9));
  if (t > 38.15 && t < 38.7) lines = Math.max(lines, 0.8 * (1 - seg(t, 38.15, 38.7)));
  if (t > 41.8 && t < 42.55) lines = Math.max(lines, 0.9 * sseg(t, 41.8, 42.5));

  /* ---- flashes ---- */
  const impact = (t > 11.58 && t < 11.66) || (t > 0.08 && t < 0.13) || (t > 29.0 && t < 29.06);
  let flash = 0;
  if (t >= 42.4 && t < RESET) flash = seg(t, 42.4, RESET);
  else if (t >= RESET && t < 42.98) flash = 1 - sseg(t, RESET, 42.98);
  const alarm = t < 3.6 ? 0.1 * (0.5 + 0.5 * Math.sin(t * 9)) * (t < 3 ? 1 : 1 - seg(t, 3, 3.6)) : 0;
  const redWarn = t >= 30 && t < 36 ? 0.06 * (0.5 + 0.5 * Math.sin(t * 8)) : 0;

  /* ---- subtitles ---- */
  const sub = SUBS.find((s) => t >= s.a && t < s.b);
  const subOp = sub ? Math.min(seg(t, sub.a, sub.a + 0.12), 1 - seg(t, sub.b - 0.1, sub.b)) : 0;

  /* ---- "but the real truth is still left" ---- */
  const truth = "কিন্তু আসল সত্যিটা এখনো বাকি...";
  const truthOn = t >= 19.2 && t < 22.5;
  const truthN = Math.floor(truth.length * seg(t, 19.2, 20.8));

  /* ---- password HUD ---- */
  const pw1 = t >= 34.25 && t < 35.0;
  const photo = t >= 35.0 && t < 37.0;
  const photoK = sseg(t, 35.0, 35.25);
  const glitch = t >= 35 && t < 35.5 ? (rnd(Math.floor(t * 30)) - 0.5) * 10 : 0;

  /* ---- end card ---- */
  const end = t >= 43.0;
  const endK = sseg(t, 43.0, 43.45);

  return (
    <svg viewBox="0 0 540 960" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" style={{ pointerEvents: "none" }}>
      {/* bottom shade for readable subtitles */}
      <defs>
        <linearGradient id="botShade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.6" />
        </linearGradient>
        <clipPath id="photoClip">
          <rect x="-84" y="-100" width="168" height="168" />
        </clipPath>
      </defs>
      <rect x="0" y="720" width="540" height="240" fill="url(#botShade)" />

      {alarm > 0 && <rect width="540" height="960" fill="#ff1020" opacity={alarm} style={{ mixBlendMode: "screen" }} />}
      {redWarn > 0 && <rect width="540" height="960" fill="#ff1020" opacity={redWarn} style={{ mixBlendMode: "screen" }} />}

      <SpeedLines k={lines} t={t} />

      {/* location tag + hook */}
      {hook && (
        <g opacity={hookOp}>
          <g transform="translate(20 14)">
            <rect width="338" height="26" rx="13" fill="#000" opacity="0.65" />
            <circle cx="14" cy="13" r="4.5" fill="#ff2a3a" />
            <text x="26" y="19" fontSize="14" fontWeight="700" fill="#ffe27a" fontFamily={bn}>
              লালবাগ, পুরান ঢাকা • ভূগর্ভস্থ কুঠুরি
            </text>
          </g>
          <g transform={`translate(270 250) rotate(-2.5) scale(${hookPop})`}>
            <polygon points="-262,-62 250,-78 262,56 -250,74" fill="#b0101e" opacity="0.92" />
            <polygon points="-262,-62 250,-78 252,-66 -258,-50" fill="#ff4a58" opacity="0.8" />
            <text x="0" y="-8" textAnchor="middle" fontSize="44" fontWeight="900" fontFamily={bn} fill="#fff" style={outlined("#0a0508", 10)}>
              বেঁচে ফিরতে নিজের
            </text>
            <text x="0" y="46" textAnchor="middle" fontSize="42" fontWeight="900" fontFamily={bn} fill="#ffe21a" style={outlined("#0a0508", 11)}>
              গলার চামড়া কাটবে?
            </text>
          </g>
        </g>
      )}

      {/* onomatopoeia */}
      {SFX_TEXT.map((s, i) => {
        if (t < s.a || t >= s.b) return null;
        const k = t - s.a;
        const pop = 1 + 0.9 * Math.exp(-k * 14);
        const op = 1 - seg(t, s.b - 0.35, s.b);
        const jx = Math.sin(k * 70) * 2.2;
        return (
          <text
            key={i}
            transform={`translate(${s.x + jx} ${s.y}) rotate(${s.rot}) scale(${pop})`}
            textAnchor="middle"
            fontSize={s.size}
            fontWeight="900"
            fontFamily={bn}
            fill={s.color}
            opacity={op}
            style={outlined("#0a0508", 10)}
          >
            {s.text}
          </text>
        );
      })}

      {/* on-screen truth teaser */}
      {truthOn && (
        <g opacity={1 - seg(t, 22.1, 22.5)}>
          <rect x="20" y="640" width="500" height="64" rx="8" fill="#000" opacity="0.7" />
          <rect x="20" y="640" width="6" height="64" fill="#ff2a3a" />
          <text x="270" y="684" textAnchor="middle" fontSize="30" fontWeight="900" fontFamily={bn} fill="#fff" style={outlined("#000", 4)}>
            {truth.slice(0, truthN)}
            {Math.floor(t * 3) % 2 === 0 ? "▌" : ""}
          </text>
        </g>
      )}

      {/* collar keypad prompt */}
      {pw1 && (
        <g opacity={sseg(t, 34.25, 34.45)}>
          <rect x="60" y="150" width="420" height="104" rx="10" fill="#05070c" stroke="#58e6ff" strokeWidth="2.5" opacity="0.9" />
          <text x="270" y="186" textAnchor="middle" fontSize="22" fontWeight="700" fontFamily={bn} fill="#58e6ff">
            কলার কিপ্যাড — পাসওয়ার্ড দাও
          </text>
          <text x="270" y="232" textAnchor="middle" fontSize="38" fontWeight="900" fontFamily="Orbitron, monospace" fill="#ff4a58">
            {"_ _ / _ _ / _ _ _ _"}
          </text>
        </g>
      )}

      {/* twist 2: the password is the dead brother's birthday */}
      {photo && (
        <g transform={`translate(${glitch} 0)`} opacity={photoK}>
          <text x="270" y="128" textAnchor="middle" fontSize="33" fontWeight="900" fontFamily={bn} fill="#fff" style={outlined("#000", 8)}>
            পাসওয়ার্ড কোনো নম্বর নয়—
          </text>
          <text x="270" y="172" textAnchor="middle" fontSize="35" fontWeight="900" fontFamily={bn} fill="#ffe21a" style={outlined("#b0101e", 9)}>
            মৃত ভাইয়ের জন্মতারিখ!
          </text>
          <g transform={`translate(270 330) rotate(${-4 + (1 - photoK) * 14}) scale(${0.8 + 0.2 * photoK})`}>
            <rect x="-98" y="-124" width="196" height="258" fill="#e9e4d6" stroke="#0a0508" strokeWidth="3" />
            <rect x="-84" y="-110" width="168" height="168" fill="#6b5a46" />
            <g clipPath="url(#photoClip)" transform="translate(0 -12)">
              <rect x="-84" y="-100" width="168" height="170" fill="#8a7458" />
              <path d="M -70,60 Q -60,20 -20,16 L 20,16 Q 60,20 70,60 Z" fill="#7a8a96" stroke="#150c12" strokeWidth="3" />
              <g transform="translate(0 -22) scale(1.18)">
                <Head uid="bro" fear={0} gasp={0} blink={0} grin={false} demon={false} look={{ x: 0, y: 0 }} rim="#000" rimA={0} sweat={0} tears={false} time={0} young smile wounds={false} />
              </g>
              <rect x="-84" y="-100" width="168" height="170" fill="#c8a05a" opacity="0.18" />
            </g>
            <polygon points="-98,-124 -50,-124 -98,-76" fill="#0a0508" />
            <text x="0" y="96" textAnchor="middle" fontSize="26" fontWeight="900" fontFamily={bn} fill="#2a1a14">
              ১৪ • ০৮ • ২০০২
            </text>
            <text x="0" y="122" textAnchor="middle" fontSize="16" fontWeight="700" fontFamily={bn} fill="#6a1a20">
              † আমার ভাই
            </text>
          </g>
        </g>
      )}

      {/* subtitles */}
      {subs && sub && (
        <g opacity={subOp}>
          {sub.text.map((l, i) => (
            <text key={i} x="270" y={812 + i * 40} textAnchor="middle" fontSize="28" fontWeight="900" fontFamily={bn} fill="#fff" style={outlined("#000", 8)}>
              {l}
            </text>
          ))}
        </g>
      )}

      {/* end card */}
      {end && (
        <g transform={`translate(0 ${(1 - endK) * 90})`} opacity={endK}>
          <polygon points="0,880 540,872 540,960 0,960" fill="#0a0508" opacity="0.88" />
          <polygon points="0,880 540,872 540,880 0,888" fill="#ff2a3a" />
          <text x="270" y="916" textAnchor="middle" fontSize="23" fontWeight="900" fontFamily={bn} fill="#ffe21a" style={outlined("#000", 4)}>
            PART 2 TOMORROW — আগামীকাল রাত ৮টায়
          </text>
          <text x="270" y="946" textAnchor="middle" fontSize="19" fontWeight="700" fontFamily={bn} fill="#fff">
            Part 2 দেখতে <tspan fill="#ff4a58" fontWeight="900">follow</tspan> করে রাখো!
          </text>
        </g>
      )}

      {/* lightning + flash at the loop-jump */}
      {t >= 42.3 && t < 42.75 && (
        <g stroke="#fff" strokeWidth="5" fill="none" strokeLinejoin="round" opacity={0.9}>
          <polyline points="270,0 250,140 300,230 240,380 290,470 270,480" />
          <polyline points="270,480 320,600 260,720 310,840 280,960" />
          <polyline points="250,140 150,200 170,300" strokeWidth="3" />
        </g>
      )}
      {impact && <rect width="540" height="960" fill="#fff" style={{ mixBlendMode: "difference" }} />}
      {flash > 0.01 && <rect width="540" height="960" fill="#fff" opacity={flash} />}
    </svg>
  );
}
