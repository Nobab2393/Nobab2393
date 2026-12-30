"use client";
import { useId } from "react";
import type { CharSnap, HandType, Kind } from "@/lib/anim";

const OUT = "#17101f";
const U = 80;
const F = 80;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function ik(sx: number, sy: number, tx: number, ty: number, s: number) {
  let dx = tx - sx, dy = ty - sy;
  let d = Math.hypot(dx, dy);
  if (d < 1) { dx = 1; d = 1; }
  const max = (U + F) * 0.985;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const a = d / 2;
  const h = Math.sqrt(Math.max(0, U * U - a * a));
  const ux = dx / d, uy = dy / d;
  const p1 = { x: -uy, y: ux }, p2 = { x: uy, y: -ux };
  const hint = { x: s * 0.6, y: 1 };
  const pp = p1.x * hint.x + p1.y * hint.y >= p2.x * hint.x + p2.y * hint.y ? p1 : p2;
  return { e: { x: sx + ux * a + pp.x * h, y: sy + uy * a + pp.y * h }, w: { x: sx + dx, y: sy + dy } };
}

const PAL: Record<Kind, {
  skin: string; skinSh: string; hair: string; hairSh: string; iris: string;
  sleeve: string; sleeveSh: string; fore: string; glove: string; pants: string; shoes: string; torso: string; torsoSh: string;
}> = {
  kiran: { skin: "#d99a73", skinSh: "#b9784f", hair: "#1c1620", hairSh: "#0b0810", iris: "#3a2418", sleeve: "#17a2a2", sleeveSh: "#0f7d83", fore: "#17a2a2", glove: "#ff8a2b", pants: "#0f5c66", shoes: "#ff8a2b", torso: "#17a2a2", torsoSh: "#0f7d83" },
  vanta: { skin: "#b57a52", skinSh: "#936040", hair: "#16101a", hairSh: "#0a070d", iris: "#8a3dff", sleeve: "#35185a", sleeveSh: "#24103e", fore: "#b98a42", glove: "#8a6a3a", pants: "#241636", shoes: "#8a6a3a", torso: "#b98a42", torsoSh: "#8a6a3a" },
  arian: { skin: "#b57a52", skinSh: "#936040", hair: "#16101a", hairSh: "#0a070d", iris: "#4a2c18", sleeve: "#2a2733", sleeveSh: "#1b1922", fore: "#2a2733", glove: "#b57a52", pants: "#2c3f6b", shoes: "#e8e2d0", torso: "#2a2733", torsoSh: "#1b1922" },
  sorin: { skin: "#e2b08a", skinSh: "#c08c66", hair: "#d6d9e0", hairSh: "#a9aebc", iris: "#2c5a7a", sleeve: "#8c1f3a", sleeveSh: "#681529", fore: "#8c1f3a", glove: "#e2b08a", pants: "#8c1f3a", shoes: "#2b3a8c", torso: "#8c1f3a", torsoSh: "#681529" },
};

type Palette = (typeof PAL)[Kind];
const UP_PAL: Partial<Record<Kind, Palette>> = {
  kiran: { ...PAL.kiran, sleeve: "#b92535", sleeveSh: "#761724", fore: "#b92535", glove: "#b92535", pants: "#18366f", shoes: "#b92535", torso: "#b92535", torsoSh: "#761724" },
  vanta: { ...PAL.vanta, skin: "#b7bdc5", skinSh: "#858d98", iris: "#141820", sleeve: "#244b35", sleeveSh: "#173323", fore: "#9099a3", glove: "#7d8791", pants: "#252c34", shoes: "#7d8791", torso: "#9ba4ad", torsoSh: "#68727d" },
  arian: { ...PAL.arian, sleeve: "#202a35", fore: "#7c8d9c", glove: "#9aa9b6", torso: "#344250", torsoSh: "#202a35" },
  sorin: { ...PAL.sorin, sleeve: "#922038", sleeveSh: "#551222", fore: "#922038", glove: "#d5b69b", pants: "#17345c", shoes: "#d5b69b", torso: "#922038", torsoSh: "#551222" },
};
const palFor = (kind: Kind, theme?: "doomsday"): Palette => theme === "doomsday" ? (UP_PAL[kind] ?? PAL[kind]) : PAL[kind];

const TORSO = "M -58 -228 L -72 -408 Q -72 -434 -46 -436 L 46 -436 Q 72 -434 72 -408 L 58 -228 Z";

// ───────────────── mouth ─────────────────
function Mouth({ open, wide, round, smile, id }: { open: number; wide: number; round: number; smile: number; id: string }) {
  const w = Math.max(6, 22 + wide * 12 - round * 7);
  const cy = -smile * 6;
  const tm = smile * 1.5;
  const o = Math.max(0, open);
  if (o < 1.6) {
    return <path d={`M ${-w} ${cy} Q 0 ${smile * 9} ${w} ${cy}`} fill="none" stroke={OUT} strokeWidth={4.5} strokeLinecap="round" />;
  }
  const topC = 2 * tm - cy;
  const botC = 2 * (tm + o) - cy;
  const d = `M ${-w} ${cy} Q 0 ${topC} ${w} ${cy} Q 0 ${botC} ${-w} ${cy} Z`;
  return (
    <g>
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} fill="#5a1620" />
      <g clipPath={`url(#${id})`}>
        {round < 0.5 && o > 5 && <rect x={-w} y={tm - 2} width={2 * w} height={Math.min(o * 0.32, 6) + 2} fill="#fff" />}
        <ellipse cx={0} cy={tm + o * 0.95} rx={w * 0.55} ry={Math.max(2, o * 0.32)} fill="#e8607a" />
      </g>
      <path d={d} fill="none" stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
}

// ───────────────── eye ─────────────────
function Eye({ cx, i, snap, kind, uid, dark, red }: { cx: number; i: number; snap: CharSnap; kind: Kind; uid: string; dark: boolean; red: boolean }) {
  const p = snap.pose;
  const lid = clamp(p.lidBase + (1 - p.lidBase) * snap.blink, -0.25, 1);
  const rx = 13 * p.eyeWide, ry = 15 * p.eyeWide;
  const pal = PAL[kind];
  const px = p.lookX * 5, py = p.lookY * 4;
  const closed = lid > 0.9;
  const lidY = -ry + 2 * ry * lid;
  const inY = lidY + p.slant * 6, outY = lidY - p.slant * 6;
  const ix = i * (rx + 4), ox = -i * (rx + 4);
  const sclera = red ? "#2a0004" : dark ? "#0b0812" : "#ffffff";
  const iris = red ? "#ff2a3c" : dark ? "#6b2fd0" : pal.iris;
  const id = `${uid}e${i}`;
  if (closed) {
    const curve = p.smile > 0.6 ? -5 : 5;
    return (
      <g transform={`translate(${cx} -4)`}>
        <ellipse rx={rx + 3} ry={ry + 3} fill={pal.skin} />
        <path d={`M ${-rx - 1} 2 Q 0 ${2 + curve} ${rx + 1} 2`} fill="none" stroke={OUT} strokeWidth={4.5} strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g transform={`translate(${cx} -4)`}>
      <clipPath id={id}><ellipse rx={rx} ry={ry} /></clipPath>
      <ellipse rx={rx} ry={ry} fill={sclera} stroke={OUT} strokeWidth={3} />
      <g clipPath={`url(#${id})`}>
        <circle cx={px} cy={py} r={dark || red ? 8 : 9} fill={iris} />
        <circle cx={px} cy={py} r={dark ? 3.2 : 5} fill={dark ? "#d9c2ff" : "#0a0710"} />
        {!dark && <circle cx={px + 3} cy={py - 3.5} r={2.3} fill="#fff" />}
        <polygon points={`${ox},${-ry - 8} ${ix},${-ry - 8} ${ix},${inY} ${ox},${outY}`} fill={pal.skin} />
        {lid > 0.02 && <line x1={ox} y1={outY} x2={ix} y2={inY} stroke={OUT} strokeWidth={4} />}
      </g>
      <ellipse rx={rx} ry={ry} fill="none" stroke={OUT} strokeWidth={3} />
    </g>
  );
}

function Brow({ cx, i, snap, color }: { cx: number; i: number; snap: CharSnap; color: string }) {
  const p = snap.pose;
  const off = i > 0 ? p.browL : p.browR;
  const base = -36 + off;
  const inX = cx + i * 8, outX = cx - i * 21;
  const inY = base + p.tilt * 7, outY = base - p.tilt * 2.5 + (p.slant < -0.3 ? 2 : 0);
  const midY = Math.min(inY, outY) - 5;
  return <path d={`M ${inX} ${inY} Q ${(inX + outX) / 2} ${midY} ${outX} ${outY}`} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" />;
}

// ───────────────── head ─────────────────
const HEAD = "M 0 -76 C 46 -76 66 -44 66 -6 C 66 40 40 76 0 76 C -40 76 -66 40 -66 -6 C -66 -44 -46 -76 0 -76 Z";

function Head({ snap, kind, uid, red, variant, theme }: { snap: CharSnap; kind: Kind; uid: string; red: boolean; variant: "vanta" | "arian"; theme?: "doomsday" }) {
  const p = snap.pose;
  const pal = palFor(kind, theme);
  const masked = kind === "vanta" && snap.maskOn;
  const dark = kind === "vanta";
  const clip = `${uid}hc`;
  const shadowPath = "M -200 -200 H 200 V 200 H -200 Z M -52 -76 A 66 76 0 1 0 -52 76 A 66 76 0 1 0 -52 -76 Z";
  const lidSlit = clamp(p.lidBase + (1 - p.lidBase) * snap.blink, 0, 1);
  const showTear = p.tear > 0.25;
  const drop = ((snap.t * 38) % 46);
  const mouth = <g transform="translate(0 40)"><Mouth open={p.mOpen} wide={p.mWide} round={p.mRound} smile={p.smile} id={`${uid}m`} /></g>;
  const isArian = kind === "arian";
  const eyeDark = dark && !masked;
  return (
    <g>
      {/* back pieces */}
      {kind === "vanta" && (
        <g>
          <path d="M 0 -104 C 70 -104 100 -56 96 10 L 84 96 L 0 70 L -84 96 L -96 10 C -100 -56 -70 -104 0 -104 Z" fill={theme === "doomsday" ? "#244b35" : "#35185a"} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
          <path d="M 30 -100 C 82 -92 100 -50 96 10 L 84 96 L 40 82 Z" fill={theme === "doomsday" ? "#173323" : "#24103e"} />
        </g>
      )}
      {kind === "sorin" && (
        <path d="M -84 90 L -96 -40 L -50 -20 L 0 -108 L 50 -20 L 96 -40 L 84 90 Z" fill="#681529" stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      )}
      {kind === "sorin" && <circle cx={0} cy={-92} r={26} fill={pal.hair} stroke={OUT} strokeWidth={4} />}
      {/* ears */}
      {!masked && (
        <g fill={pal.skin} stroke={OUT} strokeWidth={4}>
          <ellipse cx={-66} cy={4} rx={9} ry={14} /><ellipse cx={66} cy={4} rx={9} ry={14} />
        </g>
      )}
      {/* head */}
      <path d={HEAD} fill={pal.skin} stroke={OUT} strokeWidth={4.5} />
      <clipPath id={clip}><path d={HEAD} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d={shadowPath} fillRule="evenodd" fill={pal.skinSh} />
      </g>

      {!masked && (
        <g>
          {/* nose */}
          <path d="M -3 10 Q 7 22 -1 25" fill="none" stroke={OUT} strokeWidth={3.5} strokeLinecap="round" />
          {kind === "kiran" && <path d="M 36 14 L 56 10" stroke={OUT} strokeWidth={0} />}
          <Brow cx={-27} i={1} snap={snap} color={pal.hair} />
          <Brow cx={27} i={-1} snap={snap} color={pal.hair} />
          <Eye cx={-27} i={1} snap={snap} kind={kind} uid={uid} dark={eyeDark} red={red} />
          <Eye cx={27} i={-1} snap={snap} kind={kind} uid={uid} dark={eyeDark} red={red} />
          {/* stubble / beard / marks per character */}
          {(kind === "vanta" || isArian) && (
            <g clipPath={`url(#${clip})`}>
              <path d="M -60 20 Q -50 76 0 78 Q 50 76 60 20 Q 40 54 0 52 Q -40 54 -60 20 Z" fill={pal.hairSh} opacity={0.9} />
            </g>
          )}
          {kind === "vanta" && <path d="M -48 -20 L -30 34" stroke="#e8c2a0" strokeWidth={5} strokeLinecap="round" />}
          {kind === "vanta" && <path d="M -52 4 L -26 4" stroke={OUT} strokeWidth={2.5} />}
          {kind === "kiran" && theme !== "doomsday" && (
            <g>
              <rect x={30} y={14} width={28} height={16} rx={3} fill="#f6e3c8" stroke={OUT} strokeWidth={3} transform="rotate(-12 44 22)" />
              <path d="M -50 -20 q 8 10 4 22" fill="none" stroke="#b0182e" strokeWidth={5} strokeLinecap="round" />
            </g>
          )}
          {kind === "sorin" && (
            <g fill="none" stroke="#d4a017" strokeWidth={3.5}>
              <circle cx={-27} cy={-4} r={20} /><circle cx={27} cy={-4} r={20} /><path d="M -7 -6 H 7" />
            </g>
          )}
          {kind === "sorin" && <path d="M -30 54 Q -12 42 0 48 Q 12 42 30 54" fill="none" stroke="#9a6446" strokeWidth={0} />}
          {(isArian || kind === "vanta") && p.smile < -0.2 && <path d="M -36 28 Q -30 40 -34 46" fill="none" stroke={pal.skinSh} strokeWidth={3} />}
          {mouth}
          {showTear && (
            <g>
              <path d={`M -31 10 Q -33 ${22 + 18 * p.tear} -33 ${32 + 18 * p.tear}`} stroke="#8fd8ff" strokeWidth={5} fill="none" strokeLinecap="round" />
              <path d={`M 31 10 Q 33 ${22 + 18 * p.tear} 33 ${32 + 18 * p.tear}`} stroke="#8fd8ff" strokeWidth={5} fill="none" strokeLinecap="round" />
              <ellipse cx={-33} cy={14 + drop} rx={4} ry={6} fill="#8fd8ff" stroke={OUT} strokeWidth={1.5} />
              <ellipse cx={33} cy={14 + ((drop + 20) % 46)} rx={4} ry={6} fill="#8fd8ff" stroke={OUT} strokeWidth={1.5} />
            </g>
          )}
        </g>
      )}

      {/* vanta mask */}
      {masked && (
        <g>
          <path d="M -60 -46 Q -62 -76 0 -80 Q 62 -76 60 -46 L 56 22 Q 50 64 0 78 Q -50 64 -56 22 Z" fill={theme === "doomsday" ? "#9ca5af" : "#b98a42"} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d="M 14 -80 Q 62 -76 60 -46 L 56 22 Q 50 64 0 78 L 6 20 Z" fill={theme === "doomsday" ? "#66717d" : "#8a6a3a"} />
          <path d="M -50 -30 Q 0 -48 50 -30" fill="none" stroke={OUT} strokeWidth={5} strokeLinecap="round" />
          <path d="M 0 -30 L -7 24 L 7 24 Z" fill="#a37a38" stroke={OUT} strokeWidth={3.5} strokeLinejoin="round" />
          <polygon points="0,-72 9,-58 0,-44 -9,-58" fill={theme === "doomsday" ? "#6bd38d" : "#8a3dff"} stroke={OUT} strokeWidth={3} />
          {[-1, 1].map((s) => {
            const h = 7 * (1 - lidSlit) + 0.8;
            const inner = p.slant * 3;
            return (
              <g key={s} transform={`translate(${s * 27} -6)`}>
                <polygon points={`${-17},${-h - s * inner} ${17},${-h + s * inner} ${17},${h + s * inner} ${-17},${h - s * inner}`} fill="#d3b2ff" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
              </g>
            );
          })}
          {[40, 50, 60].map((y) => <path key={y} d={`M -20 ${y} H 20`} stroke={OUT} strokeWidth={3.5} strokeLinecap="round" />)}
          {[[-48, -22], [48, -22], [-44, 36], [44, 36]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={3.2} fill="#e2c07a" stroke={OUT} strokeWidth={1.5} />)}
        </g>
      )}

      {/* hair front */}
      {kind === "kiran" && (
        <g>
          <path d="M -70 -6 Q -80 -84 -30 -90 Q 0 -104 40 -90 Q 84 -78 70 -6 Q 62 -44 44 -50 L 24 -34 L 8 -56 L -12 -32 L -30 -56 L -52 -36 Q -64 -42 -70 -6 Z" fill={pal.hair} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d="M 8 -98 Q 60 -86 70 -6 Q 62 -44 44 -50 L 24 -34 L 8 -56 Z" fill={pal.hairSh} />
          <path d="M -68 -54 Q 0 -70 68 -54" fill="none" stroke="#17101f" strokeWidth={9} />
          {theme !== "doomsday" && [-24, 24].map((x) => (
            <g key={x}>
              <circle cx={x} cy={-62} r={19} fill="#ffd23f" stroke={OUT} strokeWidth={4.5} />
              <path d={`M ${x - 9} -70 Q ${x - 2} -76 ${x + 6} -70`} fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}
      {kind === "vanta" && !masked && (
        <g>
          <path d="M -64 -14 Q -70 -80 0 -82 Q 70 -80 64 -14 Q 56 -52 36 -56 Q 20 -44 0 -58 Q -22 -44 -36 -56 Q -56 -50 -64 -14 Z" fill={pal.hair} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d="M -6 -80 Q 40 -78 52 -50 Q 34 -52 24 -60 Z" fill="#c9c4d6" />
        </g>
      )}
      {isArian && (
        <g>
          <path d="M -64 -10 Q -72 -84 0 -86 Q 72 -84 64 -10 Q 54 -52 20 -58 Q -20 -52 -54 -38 Q -62 -30 -64 -10 Z" fill={pal.hair} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d="M 4 -86 Q 66 -80 64 -10 Q 56 -48 24 -58 Z" fill={pal.hairSh} />
        </g>
      )}
      {kind === "sorin" && (
        <g>
          <path d="M -66 4 Q -78 -84 0 -88 Q 78 -84 66 4 Q 58 -42 30 -52 Q 0 -66 -30 -52 Q -58 -42 -66 4 Z" fill={pal.hair} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d="M 4 -88 Q 70 -80 66 4 Q 58 -42 30 -52 Z" fill={pal.hairSh} />
          <path d="M -8 -80 L -2 -52" stroke="#8a90a0" strokeWidth={4} strokeLinecap="round" />
        </g>
      )}
      {variant === "arian" && null}
    </g>
  );
}

// ───────────────── hands / arms ─────────────────
function Hand({ type, kind, ang, s }: { type: HandType; kind: Kind; ang: number; s: number }) {
  const col = PAL[kind].glove;
  const sw = 4;
  return (
    <g transform={`rotate(${ang}) scale(1 ${s})`}>
      {(type === "fist" || type === "relax") && <circle cx={9} cy={0} r={type === "fist" ? 17 : 15} fill={col} stroke={OUT} strokeWidth={sw} />}
      {type === "point" && (
        <g>
          <circle cx={6} cy={0} r={15} fill={col} stroke={OUT} strokeWidth={sw} />
          <rect x={14} y={-5.5} width={30} height={11} rx={5.5} fill={col} stroke={OUT} strokeWidth={sw} />
        </g>
      )}
      {type === "open" && (
        <g>
          <ellipse cx={20} cy={0} rx={22} ry={15} fill={col} stroke={OUT} strokeWidth={sw} />
          <ellipse cx={12} cy={-14} rx={11} ry={6} fill={col} stroke={OUT} strokeWidth={sw} transform="rotate(-25 12 -14)" />
          <path d="M 30 -5 H 40 M 31 2 H 41 M 28 8 H 37" stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

function Arm({ s, snap, kind, theme }: { s: number; snap: CharSnap; kind: Kind; theme?: "doomsday" }) {
  const p = snap.pose;
  const pal = palFor(kind, theme);
  const tx = s > 0 ? p.Rx : p.Lx, ty = s > 0 ? p.Ry : p.Ly;
  const sx = s * 66, sy = -414;
  const { e, w } = ik(sx, sy, s * tx, ty, s);
  const ang = (Math.atan2(w.y - e.y, w.x - e.x) * 180) / Math.PI;
  const wide = kind === "sorin" ? 40 : 32;
  const type = s > 0 ? snap.handR : snap.handL;
  return (
    <g>
      <path d={`M ${sx} ${sy} L ${e.x} ${e.y}`} stroke={OUT} strokeWidth={wide + 8} strokeLinecap="round" fill="none" />
      <path d={`M ${e.x} ${e.y} L ${w.x} ${w.y}`} stroke={OUT} strokeWidth={wide + 6} strokeLinecap="round" fill="none" />
      <path d={`M ${sx} ${sy} L ${e.x} ${e.y}`} stroke={pal.sleeve} strokeWidth={wide} strokeLinecap="round" fill="none" />
      <path d={`M ${e.x} ${e.y} L ${w.x} ${w.y}`} stroke={pal.fore} strokeWidth={wide - 2} strokeLinecap="round" fill="none" />
      <path d={`M ${sx + s * 6} ${sy + 4} L ${e.x + s * 6} ${e.y + 3}`} stroke={pal.sleeveSh} strokeWidth={8} strokeLinecap="round" fill="none" opacity={0} />
      {kind === "kiran" && <circle cx={(e.x + w.x) / 2 * 0.3 + w.x * 0.7} cy={(e.y + w.y) / 2 * 0.3 + w.y * 0.7} r={0} />}
      <g transform={`translate(${w.x} ${w.y})`}>
        <Hand type={type} kind={kind} ang={ang} s={s} />
      </g>
    </g>
  );
}

// ───────────────── body ─────────────────
function Body({ kind, snap, uid, kneel, theme }: { kind: Kind; snap: CharSnap; uid: string; kneel: boolean; theme?: "doomsday" }) {
  const pal = palFor(kind, theme);
  const tc = `${uid}tc`;
  const flutter = Math.sin(snap.t * 2.2) * 6;
  return (
    <g>
      {kind === "vanta" && (
        <path d={`M -80 -420 L -110 ${-30 + flutter} L 110 ${-30 - flutter} L 80 -420 Z`} fill={theme === "doomsday" ? "#244b35" : "#35185a"} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
      )}
      {kind === "vanta" && <path d={`M 20 -420 L 40 ${-30 - flutter} L 110 ${-30 - flutter} L 80 -420 Z`} fill={theme === "doomsday" ? "#173323" : "#24103e"} />}
      <clipPath id={tc}><path d={TORSO} /></clipPath>
      <path d={TORSO} fill={pal.torso} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
      <g clipPath={`url(#${tc})`}>
        <path d="M 12 -440 L 80 -440 L 80 -220 L 28 -220 Z" fill={pal.torsoSh} />
        {kind === "kiran" && theme !== "doomsday" && (
          <g>
            <path d="M -80 -440 L -40 -440 L -34 -228 L -80 -228 Z" fill="#ff8a2b" />
            <path d="M 80 -440 L 40 -440 L 34 -228 L 80 -228 Z" fill="#d96a12" />
            <path d="M -18 -380 L 0 -360 L 18 -380" fill="none" stroke="#ffd23f" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M -18 -350 L 0 -330 L 18 -350" fill="none" stroke="#ffd23f" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
        {kind === "vanta" && (theme === "doomsday" ? (
          <g>
            <path d="M -50 -420 L 0 -330 L 50 -420" fill="none" stroke="#566675" strokeWidth={8} />
            <circle cx={0} cy={-345} r={42} fill="#89ddff" opacity={.16}/><circle cx={0} cy={-345} r={27} fill="#273846" stroke="#c1efff" strokeWidth={6}/><circle cx={0} cy={-345} r={12} fill="#f4fdff"/>
          </g>
        ) : (
          <g>
            <path d="M -50 -420 L 0 -330 L 50 -420" fill="none" stroke="#6a2fa0" strokeWidth={8} />
            <path d="M -40 -300 H 40" stroke="#6a2fa0" strokeWidth={8} />
            <circle cx={0} cy={-345} r={14} fill="#8a3dff" stroke={OUT} strokeWidth={3.5} />
          </g>
        ))}
        {kind === "arian" && (
          <g>
            {theme === "doomsday" ? <><circle cx={0} cy={-372} r={40} fill="#8bdcff" opacity={.2}/><circle cx={0} cy={-372} r={23} fill="#eafaff" stroke="#78c9ef" strokeWidth={5}/><circle cx={0} cy={-372} r={9} fill="#fff"/></> : <><path d="M -10 -436 L 0 -300 L 10 -436 Z" fill="#403c4d" /><circle cx={0} cy={-372} r={22} fill="#ffe08a" stroke={OUT} strokeWidth={3.5} /><circle cx={0} cy={-372} r={11} fill="#fff6cf" /></>}
          </g>
        )}
        {kind === "sorin" && (
          <g>
            <path d="M -70 -440 L -20 -440 L 0 -330 L -34 -228 L -80 -228 Z" fill="#a82a4a" />
            <circle cx={0} cy={-372} r={17} fill="#f2b632" stroke={OUT} strokeWidth={3.5} />
            <path d="M -62 -270 H 62 V -240 H -62 Z" fill="#2b3a8c" stroke={OUT} strokeWidth={3.5} />
          </g>
        )}
      </g>
      {kind === "vanta" && (
        <g fill={theme === "doomsday" ? "#87939f" : "#b98a42"} stroke={OUT} strokeWidth={4.5}>
          <ellipse cx={-70} cy={-418} rx={34} ry={22} /><ellipse cx={70} cy={-418} rx={34} ry={22} />
          <ellipse cx={-72} cy={-422} rx={14} ry={8} fill="#e2c07a" strokeWidth={0} /><ellipse cx={72} cy={-422} rx={14} ry={8} fill="#e2c07a" strokeWidth={0} />
        </g>
      )}
      {kind === "kiran" && (
        <g>
          <path d={`M -44 -438 Q 0 -418 44 -438 L 40 -412 Q 0 -392 -40 -412 Z`} fill="#ff8a2b" stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          <path d={`M 28 -410 L 56 ${-340 + flutter} L 36 ${-336 + flutter} L 16 -404 Z`} fill="#d96a12" stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
        </g>
      )}
      {kind === "sorin" && (
        <path d="M -40 -440 Q 0 -420 40 -440 L 36 -420 Q 0 -400 -36 -420 Z" fill="#f2b632" stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
      )}
      {/* neck */}
      <path d="M -17 -472 L -17 -436 Q 0 -424 17 -436 L 17 -472 Z" fill={pal.skin} stroke={OUT} strokeWidth={4} strokeLinejoin="round" style={{ display: "none" }} />
      {kneel && null}
    </g>
  );
}

function Legs({ kind, snap, kneel, theme }: { kind: Kind; snap: CharSnap; kneel: boolean; theme?: "doomsday" }) {
  const pal = palFor(kind, theme);
  if (kind === "sorin") {
    return (
      <g>
        <path d="M -58 -240 L -92 -22 L 92 -22 L 58 -240 Z" fill={pal.pants} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
        <path d="M 10 -240 L 40 -22 L 92 -22 L 58 -240 Z" fill={pal.sleeveSh} />
        <path d="M -92 -34 L 92 -34" stroke="#f2b632" strokeWidth={8} />
        <ellipse cx={-34} cy={-10 - snap.liftL} rx={36} ry={14} fill={pal.shoes} stroke={OUT} strokeWidth={4} />
        <ellipse cx={34} cy={-10 - snap.liftR} rx={36} ry={14} fill={pal.shoes} stroke={OUT} strokeWidth={4} />
      </g>
    );
  }
  if (kneel) {
    return (
      <g>
        {[-1, 1].map((s) => (
          <g key={s}>
            <path d={`M ${s * 30} -90 L ${s * 86} -40`} stroke={OUT} strokeWidth={52} strokeLinecap="round" fill="none" />
            <path d={`M ${s * 30} -90 L ${s * 86} -40`} stroke={pal.pants} strokeWidth={44} strokeLinecap="round" fill="none" />
            <ellipse cx={s * 104} cy={-18} rx={32} ry={16} fill={pal.shoes} stroke={OUT} strokeWidth={4} />
          </g>
        ))}
      </g>
    );
  }
  return (
    <g>
      {[-1, 1].map((s) => {
        const lift = s < 0 ? snap.liftL : snap.liftR;
        return (
          <g key={s}>
            <rect x={s < 0 ? -50 : 8} y={-236} width={42} height={214 - lift} rx={8} fill={pal.pants} stroke={OUT} strokeWidth={4.5} />
            <rect x={s < 0 ? -20 : 26} y={-236} width={16} height={214 - lift} fill={kind === "kiran" && theme !== "doomsday" ? "#0b4650" : "#00000022"} />
            <path d={`M ${s * 34 - 40} ${-22 - lift} Q ${s * 34} ${-46 - lift} ${s * 34 + 40} ${-22 - lift} L ${s * 34 + 44} ${-4 - lift} L ${s * 34 - 44} ${-4 - lift} Z`} fill={pal.shoes} stroke={OUT} strokeWidth={4.5} strokeLinejoin="round" />
          </g>
        );
      })}
    </g>
  );
}

// ───────────────── props ─────────────────
function MaskProp() {
  return (
    <g transform="scale(0.8)">
      <path d="M -40 -40 Q -42 -56 0 -58 Q 42 -56 40 -40 L 37 16 Q 33 46 0 56 Q -33 46 -37 16 Z" fill="#b98a42" stroke={OUT} strokeWidth={4.5} />
      <polygon points="0,-52 7,-42 0,-32 -7,-42" fill="#8a3dff" stroke={OUT} strokeWidth={2.5} />
      <path d="M -26 -8 H -8 M 8 -8 H 26" stroke="#d3b2ff" strokeWidth={7} strokeLinecap="round" />
    </g>
  );
}

// ───────────────── main ─────────────────
export default function Character({
  snap, kneel = false, red = false, variant = "vanta", theme,
}: { snap: CharSnap; kneel?: boolean; red?: boolean; variant?: "vanta" | "arian"; theme?: "doomsday" }) {
  const raw = useId();
  const uid = raw.replace(/[^a-zA-Z0-9]/g, "");
  const p = snap.pose;
  const kind = snap.kind;
  const pal = palFor(kind, theme);
  const hipY = -230;
  const drop = kneel ? 150 : 0;
  const breathSc = 1 + 0.012 * snap.breath;
  const headY = -540 + p.headY + snap.breath * 2.2;
  return (
    <g>
      <Legs kind={kind} snap={snap} kneel={kneel} theme={theme} />
      <g transform={`translate(${snap.sway} ${drop}) rotate(${snap.rot} 0 ${hipY}) translate(0 ${hipY}) scale(${p.shrink}) translate(0 ${-hipY})`}>
        <g transform={`translate(0 ${hipY}) scale(1 ${breathSc}) translate(0 ${-hipY})`}>
          <Body kind={kind} snap={snap} uid={uid} kneel={kneel} theme={theme} />
        </g>
        {/* neck */}
        <path d="M -18 -480 L -18 -430 Q 0 -418 18 -430 L 18 -480 Z" fill={pal.skin} stroke={OUT} strokeWidth={4} strokeLinejoin="round" />
        <path d="M 4 -480 L 18 -480 L 18 -430 Q 10 -424 4 -423 Z" fill={pal.skinSh} />
        <g transform={`translate(${p.headX} ${headY}) rotate(${p.headTilt} 0 76)`}>
          <Head snap={snap} kind={kind} uid={uid} red={red} variant={variant} theme={theme} />
        </g>
        <g transform={`translate(0 ${snap.breath * 2})`}>
          <Arm s={-1} snap={snap} kind={kind} theme={theme} />
          <Arm s={1} snap={snap} kind={kind} theme={theme} />
        </g>
        {snap.prop === "device" && (
          <g transform={`translate(${(p.Rx + p.Lx) * 0.5 * 0.5 + 0} ${(p.Ry + p.Ly) / 2 - 4})`}>
            <rect x={-26} y={-18} width={52} height={36} rx={8} fill="#2b2f3a" stroke={OUT} strokeWidth={4} />
            <circle cx={0} cy={0} r={9} fill="#ff2a3c" stroke={OUT} strokeWidth={3} />
            <circle cx={-3} cy={-3} r={2.5} fill="#ffb3ba" />
          </g>
        )}
        {snap.prop === "book" && (
          <g transform={`translate(0 ${(p.Ry + p.Ly) / 2 - 6}) rotate(-6)`}>
            <rect x={-44} y={-32} width={88} height={64} rx={6} fill="#4a1633" stroke={OUT} strokeWidth={4.5} />
            <rect x={-38} y={-26} width={76} height={52} rx={3} fill="#6e2250" />
            <path d="M -14 0 L 0 -14 L 14 0 L 0 14 Z" fill="none" stroke="#e8c06a" strokeWidth={4} />
            <circle cx={0} cy={0} r={4} fill="#8a3dff" />
          </g>
        )}
        {snap.prop === "mask" && snap.maskHeld && (
          <g transform={`translate(${p.Rx + 26} ${p.Ry - 6}) rotate(-14)`}><MaskProp /></g>
        )}
      </g>
    </g>
  );
}

export function MiniFace({ snap, kind }: { snap: CharSnap; kind: Kind }) {
  return (
    <svg viewBox="-110 -640 220 220" className="w-full">
      <g transform="translate(0 0)"><Character snap={{ ...snap, kind }} /></g>
    </svg>
  );
}
