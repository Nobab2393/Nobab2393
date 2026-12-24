import React from "react";
import { MarketScene } from "./Market";
import { ViralPhone, Montage, IfatWorry, OfficeDoor, DarkRoom } from "./ScenesA";
import { Studio, Album, IfatCry, Nameplate, Corridor, Investigation, Headlines, EndCard } from "./ScenesB";
import { BOUNDARIES, DIALOGUE, OVERLAYS, VO, camAt } from "./timeline";
import { OUT, W, H, easeBack, seg } from "./util";

function renderScene(t: number): React.ReactNode {
  if (t < 4) return <MarketScene t={t} v="hook" />;
  if (t < 20) return <MarketScene t={t} v="build" />;
  if (t < 26) return <ViralPhone lt={t - 20} />;
  if (t < 33) return <Montage lt={t - 26} />;
  if (t < 40) return <IfatWorry lt={t - 33} />;
  if (t < 45) return <OfficeDoor lt={t - 40} />;
  if (t < 58) return <Studio t={t} />;
  if (t < 62) return <Montage lt={(t - 58) * 1.9} shock />;
  if (t < 66) return <Album lt={t - 62} />;
  if (t < 70) return <IfatCry lt={t - 66} />;
  if (t < 73) return <Nameplate lt={t - 70} />;
  if (t < 78) return <Corridor lt={t - 73} />;
  if (t < 87) return <Investigation lt={t - 78} />;
  if (t < 91) return <Headlines lt={t - 87} />;
  if (t < 94) return <MarketScene t={t} v="lonely" />;
  if (t < 100) return <DarkRoom lt={t - 94} />;
  return <MarketScene t={t} v="ending" />;
}

function wrap(text: string, max = 24): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}

function Overlays({ t }: { t: number }) {
  return (
    <g>
      {OVERLAYS.map((o, i) => {
        if (t < o.a || t >= o.b) return null;
        const k = easeBack(seg(t, o.a, o.a + 0.4));
        const out = 1 - seg(t, o.b - 0.25, o.b);
        const wob = Math.sin(t * 4) * 1.4;
        return (
          <g key={i} opacity={out} transform={`translate(540,${o.kind === "end" ? 300 : 290}) rotate(${wob}) scale(${k})`}>
            {o.lines.map((ln, j) => {
              const y = j * 128;
              const fill = j === 0 ? "#ffd93b" : "#e5142b";
              const stroke = j === 0 ? "#b3081a" : "#ffd93b";
              return (
                <g key={j}>
                  <text y={y} textAnchor="middle" fontSize={112} fontWeight={700} fill={OUT} stroke={OUT} strokeWidth={34} strokeLinejoin="round">{ln}</text>
                  <text y={y} textAnchor="middle" fontSize={112} fontWeight={700} fill={fill} stroke={stroke} strokeWidth={13} strokeLinejoin="round" paintOrder="stroke">{ln}</text>
                  <text y={y} textAnchor="middle" fontSize={112} fontWeight={700} fill={fill}>{ln}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

function Subtitles({ t }: { t: number }) {
  const d = DIALOGUE.find((x) => t >= x.a && t < x.b);
  const v = VO.find((x) => t >= x.a && t < x.b);
  const text = d ? `“${d.text}”` : v?.text;
  if (!text) return null;
  const lines = wrap(text, d ? 20 : 26);
  const h = lines.length * 54 + 32;
  const y0 = 1560 - h;
  return (
    <g>
      <rect x={70} y={y0} width={940} height={h} rx={34} fill="rgba(14,8,30,0.72)" stroke={d ? "#ffd93b" : "rgba(255,255,255,0.35)"} strokeWidth={d ? 5 : 2} />
      {d && (
        <g transform={`translate(110,${y0 - 24})`}>
          <rect width={d.who.length * 30 + 50} height={52} rx={26} fill="#ffd93b" stroke={OUT} strokeWidth={4} />
          <text x={25} y={38} fontSize={32} fontWeight={700} fill={OUT}>🗣 {d.who}</text>
        </g>
      )}
      {lines.map((ln, i) => (
        <text key={i} x={540} y={y0 + 49 + i * 54} textAnchor="middle" fontSize={40} fontWeight={700} fill={d ? "#ffe86a" : "#ffffff"}>
          {ln}
        </text>
      ))}
    </g>
  );
}

export function Stage({ t, subs = true }: { t: number; subs?: boolean }) {
  const cam = camAt(t);
  let dip = 0;
  for (const b of BOUNDARIES) dip = Math.max(dip, 1 - Math.abs(t - b) / 0.12);
  return (
    <svg xmlSpace="preserve" xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ display: "block", fontFamily: "'Hind Siliguri','Noto Sans Bengali','Noto Emoji',sans-serif" }}>
      <defs>
        <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.55" stopColor="#10062a" stopOpacity={0} />
          <stop offset="1" stopColor="#10062a" stopOpacity={0.5} />
        </radialGradient>
        <filter id="frz">
          <feColorMatrix type="saturate" values="0.12" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="1.15" intercept="-0.05" />
            <feFuncG type="linear" slope="1.15" intercept="-0.05" />
            <feFuncB type="linear" slope="1.2" intercept="-0.02" />
          </feComponentTransfer>
        </filter>
        <clipPath id="frame">
          <rect width={W} height={H} />
        </clipPath>
      </defs>
      <g clipPath="url(#frame)">
        <g transform={`translate(540,960) scale(${cam.z}) translate(${-cam.cx},${-cam.cy})`}>{renderScene(t)}</g>
        <EndCard t={t} />
        <Overlays t={t} />
        {subs && <Subtitles t={t} />}
        {dip > 0 && <rect width={W} height={H} fill="#0b0618" opacity={dip * 0.9} />}
      </g>
    </svg>
  );
}
