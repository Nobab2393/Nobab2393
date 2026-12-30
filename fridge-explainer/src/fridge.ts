// The machine: a side-view X-ray cutaway of a fridge, built one part at a time.
// Everything is a pure function of time.
import {
  Ctx, Pt, Path, INK, W, H, circle, clamp, easeOut, easeOutBack, flowChevron, fillStroke, glow, integral, kf, lerp,
  mixColor, prog, rgba, rnd, roundPoly, rr, serpentine, smooth, sparkle, squiggleArrow, star, text, pulse,
} from "./util";
import { T, INSTALL_LEN, cabinTemp, lineById, wt } from "./script";

// ------------------------------------------------------------------ geometry
export const FX = 120;
export const FY = 330;
export const FW = 550;
export const FH = 1110;
export const FLOOR = 1470;

const CAB = { x: 165, y: 382, w: 449, h: 788 };
const ROOM = { x: 165, y: 1212, w: 449, h: 188 };

const evapPath = new Path(roundPoly(serpentine(470, 600, 1090, -160, 5, true), 38));
const suctionPath = new Path(roundPoly([[470, 450], [440, 450], [440, 1240]], 20));
const compPath = new Path(roundPoly([[440, 1240], [440, 1300], [470, 1330], [505, 1330]], 24));
const dischargePath = new Path(roundPoly([[505, 1330], [785, 1330], [785, 490], [760, 490]], 30));
const condPath = new Path(roundPoly(serpentine(690, 760, 490, 80, 9, true), 18));
const liquidPath = new Path(roundPoly([[690, 1130], [655, 1130], [655, 1090], [600, 1090]], 14));
const shortPath = new Path(roundPoly([[505, 1330], [655, 1330], [655, 1090], [600, 1090]], 20));
const wirePath = new Path([[770, 1262], [505, 1262]]);
const capPath = new Path(roundPoly([[690, 1236], [640, 1236], [600, 1172], [560, 1148]], 16));

const mh = (a: string, b: string, t: number) => {
  const p = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const A = p(a);
  const B = p(b);
  t = clamp(t);
  const h = (i: number) => Math.round(lerp(A[i], B[i], t)).toString(16).padStart(2, "0");
  return `#${h(0)}${h(1)}${h(2)}`;
};

const LIQ_COLD = "#35c0ff";
const LIQ_WARM = "#ffa43c";
const GAS = "#ff58c8";
const GAS_HOT = "#ff3a2a";
const ARROW = "#ff2db4";
const HEAT = "#ff5a1f";

// ------------------------------------------------------------------ signals
const sim = (t: number) => (t < T.thumbEnd ? 110 + t : t);

function compSpd(st: number) {
  let s = smooth(prog(st, T.compClick, T.compClick + 0.5));
  const o0 = T.thermoWork + 1.0;
  const o1 = T.thermoWork + 3.0;
  const off = smooth(prog(st, o0, o0 + 0.25)) * (1 - smooth(prog(st, o1, o1 + 0.25)));
  s *= 1 - 0.93 * off;
  return s;
}
const satA = (st: number) => smooth(prog(st, T.evapSat - 1.5, T.evapSat + 1.5)) * (1 - smooth(prog(st, T.compClick, T.compClick + 1)));
function flowSpeed(st: number) {
  if (st < T.compClick + 0.9) return 40 * (1 - satA(st));
  const boost = 1 + 0.45 * smooth(prog(st, T.runaway, T.runaway + 1)) * (1 - smooth(prog(st, T.thermoClick - 0.5, T.thermoClick + 0.5)));
  return 175 * Math.max(compSpd(st), 0.07) * boost;
}
const flowPh = integral(flowSpeed, 150);
const compPh = integral((st) => compSpd(st) * 15, 150);
const fanPh = integral(() => 1, 150);

function signals(st: number) {
  const boil = kf(st, [
    [T.evapClick, 0], [T.evapClick + 1.2, 0.12], [16, 0.5], [22, 0.9], [T.evapSat, 1], [T.condClick + 0.8, 1],
    [T.condClick + 3.2, 0], [T.valveClick + 2.0, 0], [T.valveDrop + 3.5, 0.78], [T.runaway + 3, 0.9], [T.thermoWork, 0.78], [300, 0.78],
  ]);
  const hot = kf(st, [
    [T.evapSat - 0.5, 0], [T.evapSat + 2.5, 0.55], [T.compClick, 0.5], [T.compClick + 1.5, 0.45],
    [lineById("f2b").start + 2, 0.6], [lineById("f2c").start + 0.5, 1], [T.condClick, 1], [T.condClick + 3, 0], [300, 0],
  ]);
  const warm = kf(st, [[0, 0], [T.condClick + 1, 0], [T.condClick + 3.5, 1], [T.valveClick + 0.5, 1], [T.valveClick + 3.5, 0], [400, 0]]);
  const chill = kf(st, [
    [T.evapClick, 0], [T.evapClick + 2, 0.6], [T.evapSat, 0.6], [T.evapSat + 2, 0], [T.valveClick + 1, 0], [T.valveClick + 4, 1], [400, 1],
  ]);
  const cs = compSpd(st);
  const off = smooth(prog(st, T.thermoWork + 1.0, T.thermoWork + 1.25)) * (1 - smooth(prog(st, T.thermoWork + 3.0, T.thermoWork + 3.25)));
  const absorb = kf(st, [
    [T.evapClick + 0.4, 0], [T.evapClick + 2, 1], [T.evapSat - 0.5, 1], [T.evapSat + 2, 0], [T.valveDrop + 2.2, 0], [T.valveDrop + 5, 1], [400, 1],
  ]) * (1 - 0.65 * off);
  const leak = kf(st, [
    [T.evapSat - 0.2, 0], [T.evapSat + 1.8, 0.8], [T.compClick + 1.2, 0], [T.hotProblem - 0.5, 0.1], [T.hotProblem + 1.2, 1],
    [T.condClick - 0.2, 1], [T.condClick + 1.2, 0], [400, 0],
  ]);
  const blocked = kf(st, [[T.warmProblem - 1, 0], [T.warmProblem + 0.8, 1], [T.valveClick - 0.5, 1], [T.valveClick + 0.6, 0], [400, 0]]);
  const dump = kf(st, [[T.condClick + 0.8, 0], [T.condClick + 3, 1], [400, 1]]) * (0.35 + 0.65 * (1 - off));
  const rot = kf(st, [[0, 0], [T.rotStart, 0], [9, 1], [T.evapClick + 3, 1], [22.5, 0], [400, 0]]);
  const cook = kf(st, [[T.compClick + 2, 0], [T.hotProblem + 1.5, 1], [T.condClick + 1, 1], [T.condClick + 4, 0], [400, 0]]);
  const froz = kf(st, [[T.runaway - 1, 0], [T.runaway + 4.8, 1], [T.thermoClick + 1.2, 1], [T.thermoWork + 1.5, 0], [400, 0]]);
  const melt = prog(st, T.meltStart, T.meltEnd);
  const puddle = kf(st, [[T.meltStart, 0], [T.meltEnd, 1], [10.5, 1], [14, 0.6], [22, 0], [400, 0]]);
  return { boil, hot, warm, chill, cs, off, absorb, leak, blocked, dump, rot, cook, froz, melt, puddle };
}
type S = ReturnType<typeof signals>;

function shakeAmt(st: number) {
  const bump = (a: number, b: number, k: number) => pulse(st, a, b, 0.15) * k;
  return (
    bump(T.hotProblem + 2.2, T.hotProblem + 3.6, 5) +
    bump(T.evapSat + 0.4, T.evapSat + 1.4, 3) +
    bump(T.warmProblem + 0.4, T.warmProblem + 1.2, 3) +
    bump(T.runaway + 0.2, T.thermoClick, 3.2) * (1 - smooth(prog(st, T.thermoClick - 0.4, T.thermoClick)))
  );
}

// ------------------------------------------------------------------ parts: install helpers
const PARTS = {
  evap: { click: T.evapClick, dx: 150, order: 0 },
  comp: { click: T.compClick, dx: 185, order: 1 },
  cond: { click: T.condClick, dx: 80, order: 2 },
  valve: { click: T.valveClick, dx: 110, order: 3 },
  thermo: { click: T.thermoClick, dx: 90, order: 4 },
};
type PartKey = keyof typeof PARTS;

function part(t: number, st: number, k: PartKey) {
  const P = PARTS[k];
  const real = st >= P.click - INSTALL_LEN ? 1 : 0;
  const slideReal = 1 - easeOut(prog(st, P.click - INSTALL_LEN, P.click));
  const thumb = t < T.thumbEnd ? 1 - smooth(prog(t, 0.45 + P.order * 0.1, 0.8 + P.order * 0.1)) : 0;
  const present = Math.max(real * clamp((st - (P.click - INSTALL_LEN)) / 0.18), thumb);
  const dx = st >= T.thumbEnd && t < T.thumbEnd ? 0 : slideReal * P.dx;
  const done = st >= P.click ? 1 : 0;
  const since = st - P.click;
  return { present, dx: t < T.thumbEnd ? 0 : dx, done: t < T.thumbEnd ? 1 : done, since, click: P.click };
}

/** hands of the mechanic while installing / pulling cloth: world coordinates */
export function handTargets(t: number): { A?: Pt; B?: Pt } | null {
  const cfg: { k: PartKey; edge: number; y: number }[] = [
    { k: "evap", edge: 622, y: 1095 },
    { k: "comp", edge: 520, y: 1290 },
    { k: "cond", edge: 690, y: 1105 },
    { k: "valve", edge: 682, y: 1090 },
    { k: "thermo", edge: 784, y: 1236 },
  ];
  for (const c of cfg) {
    const P = PARTS[c.k];
    if (t >= P.click - INSTALL_LEN - 0.2 && t <= P.click + 0.3) {
      const s = (1 - easeOut(prog(t, P.click - INSTALL_LEN, P.click))) * P.dx;
      const push = prog(t, P.click - INSTALL_LEN - 0.2, P.click - INSTALL_LEN + 0.1);
      return { A: [c.edge + s + 10 + (1 - push) * 40, c.y], B: [c.edge + s + 36 + (1 - push) * 40, c.y + 48] };
    }
  }
  if (t >= T.clothDrop + 0.5 && t <= T.clothOff + 0.55) {
    const c = cloth(t);
    return { A: [812 + c.x, 1262] };
  }
  return null;
}

function cloth(t: number) {
  const drop = easeOut(prog(t, T.clothDrop, T.clothDrop + 0.5));
  const y = -900 * (1 - drop);
  const pull = prog(t, T.clothOff, T.clothOff + 1.0);
  const x = Math.pow(pull, 2.2) * 1250;
  return { x, y, rot: pull * 0.35, visible: t >= T.clothDrop && t < T.clothOff + 1.05 };
}

// ------------------------------------------------------------------ drawing helpers
function pipeLine(ctx: Ctx, path: Path, from: number, to: number, w: number, bodyCol: string, bodyAlpha: number) {
  if (to <= from) return;
  path.trace(ctx, from, to);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 9;
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha *= bodyAlpha;
  ctx.strokeStyle = bodyCol;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
}

function fluidLine(ctx: Ctx, path: Path, from: number, to: number, w: number, col: (u: number) => string, hot: (u: number) => number) {
  const step = 14;
  ctx.lineCap = "round";
  ctx.lineWidth = w;
  for (let d = from; d < to; d += step) {
    const a = path.at(d);
    const b = path.at(Math.min(d + step + 1, to));
    ctx.strokeStyle = col((d + step / 2) / path.len);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // heat glow (red-orange)
  for (let d = from; d <= to; d += 46) {
    const p = path.at(d);
    const h = hot(d / path.len);
    if (h > 0.03) glow(ctx, p.x, p.y, 36, GAS_HOT, 0.5 * h);
  }
  // glassy highlight
  ctx.save();
  ctx.translate(-3, -3);
  path.trace(ctx, from, to);
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

interface Sec {
  path: Path;
  off: number;
  col: (u: number) => string;
  hot: (u: number) => number;
  w: number;
  dx?: number;
  gas: (u: number) => number;
}

function placeOnLoop(secs: Sec[], s: number): { sec: Sec; d: number } | null {
  for (const sec of secs) {
    if (s >= sec.off && s <= sec.off + sec.path.len) return { sec, d: s - sec.off };
  }
  return null;
}

function drawFlow(ctx: Ctx, secs: Sec[], ph: number, wobble: number, alpha: number) {
  const total = secs.reduce((a, s) => a + s.path.len, 0);
  const n = Math.max(3, Math.round(total / 82));
  const sp = total / n;
  const base = ((ph + wobble) % sp + sp) % sp;
  // bubbles / droplets
  const pn = Math.round(total / 30);
  const psp = total / pn;
  const pb = ((ph * 1.15 + wobble) % psp + psp) % psp;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let j = 0; j < pn; j++) {
    const s = pb + j * psp;
    const loc = placeOnLoop(secs, s);
    if (!loc) continue;
    const p = loc.sec.path.at(loc.d);
    const u = loc.d / loc.sec.path.len;
    const g = loc.sec.gas(u);
    const off = (rnd(j * 3.1) - 0.5) * 9;
    const nx = -Math.sin(p.a) * off;
    const ny = Math.cos(p.a) * off;
    const r = 4 + g * (4 + rnd(j) * 4);
    circle(ctx, p.x + nx, p.y + ny, r, loc.sec.col(u), 2.5);
    circle(ctx, p.x + nx - r * 0.3, p.y + ny - r * 0.3, r * 0.28, "#fff", 0);
  }
  // arrows
  for (let j = 0; j < n; j++) {
    const s = base + j * sp;
    const loc = placeOnLoop(secs, s);
    if (!loc) continue;
    const p = loc.sec.path.at(loc.d);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    flowChevron(ctx, 15, ARROW);
    ctx.restore();
  }
  ctx.restore();
}

function clickFx(ctx: Ctx, x: number, y: number, since: number) {
  if (since < 0 || since > 0.6) return;
  const k = since / 0.6;
  ctx.save();
  ctx.globalAlpha = 1 - k;
  ctx.strokeStyle = "#fff6a0";
  ctx.lineWidth = 8 * (1 - k) + 2;
  ctx.beginPath();
  ctx.arc(x, y, 30 + k * 90, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (40 + k * 70), y + Math.sin(a) * (40 + k * 70));
    ctx.lineTo(x + Math.cos(a) * (62 + k * 100), y + Math.sin(a) * (62 + k * 100));
    ctx.strokeStyle = i % 2 ? "#ffd23f" : "#fff";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ food
function steam(ctx: Ctx, x: number, y: number, st: number, amt: number, seed: number) {
  if (amt < 0.05) return;
  for (let k = 0; k < 3; k++) {
    const u = ((st * 0.55 + k / 3 + seed * 0.3) % 1);
    const px = x + Math.sin(u * 7 + k + seed) * 12;
    const py = y - u * 80;
    ctx.fillStyle = `rgba(255,255,255,${0.75 * amt * (1 - u)})`;
    ctx.beginPath();
    ctx.arc(px, py, 9 + u * 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function stink(ctx: Ctx, x: number, y: number, st: number, amt: number) {
  if (amt < 0.05) return;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    const u = (st * 0.7 + k / 3) % 1;
    ctx.strokeStyle = `rgba(110,190,60,${amt * (1 - u)})`;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const yy = y - 14 - u * 40 - i * 7;
      const xx = x + (k - 1) * 22 + Math.sin(i * 0.9 + st * 6 + k) * 6;
      if (i === 0) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
  }
}

function fly(ctx: Ctx, cx: number, cy: number, st: number, i: number, amt: number) {
  if (amt < 0.05) return;
  const a = st * (2.2 + i * 0.4) + i * 2;
  const x = cx + Math.cos(a) * (46 + i * 8);
  const y = cy + Math.sin(a * 1.3) * (30 + i * 5);
  ctx.save();
  ctx.globalAlpha = amt;
  ctx.translate(x, y);
  const flap = Math.sin(st * 60 + i) * 6;
  ctx.fillStyle = "rgba(220,240,255,0.85)";
  ctx.beginPath();
  ctx.ellipse(-4, -7, 7, 4 + flap * 0.4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(6, -7, 7, 4 - flap * 0.4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 0, 0, 6, "#222", 2);
  ctx.restore();
}

function frost(ctx: Ctx, x: number, y: number, w: number, h: number, amt: number) {
  if (amt < 0.03) return;
  ctx.save();
  ctx.globalAlpha = 0.55 * amt;
  rr(ctx, x - 4, y - 4, w + 8, h + 8, 12);
  ctx.fillStyle = "#bfeaff";
  ctx.fill();
  ctx.globalAlpha = amt;
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 6; i++) {
    const px = x + (i / 5) * w;
    ctx.beginPath();
    ctx.moveTo(px - 6, y);
    ctx.lineTo(px, y - 10 - (i % 2) * 8);
    ctx.lineTo(px + 6, y);
    ctx.fill();
  }
  ctx.restore();
}

function drawFood(ctx: Ctx, st: number, t: number, S: S, tempC: number) {
  const rot = S.rot;
  const cook = S.cook;
  const fr = S.froz;
  const fresh = prog(st, T.clothOff, T.clothOff + 1.2);
  // --- shelves
  for (const y of [640, 840, 1040]) {
    rr(ctx, 175, y, 258, 14, 6);
    fillStroke(ctx, "rgba(170,205,240,0.85)", 5);
  }
  // --- ice cube (hook only)
  const iceIn = t < T.thumbEnd ? 0 : smooth(prog(t, 1.1, 1.5));
  const melt = S.melt;
  const iceS = (1 - melt) * iceIn;
  if (iceS > 0.01) {
    ctx.save();
    ctx.translate(270, 640);
    const wob = Math.sin(t * 9) * 0.01 * melt;
    ctx.scale(1 - melt * 0.15 + wob, iceS);
    rr(ctx, -66, -122, 132, 122, 20);
    fillStroke(ctx, "rgba(150,225,255,0.82)", 7);
    ctx.beginPath();
    ctx.moveTo(-44, -96);
    ctx.lineTo(-44, -52);
    ctx.moveTo(-28, -104);
    ctx.lineTo(-8, -104);
    ctx.lineWidth = 7;
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
    // cool vapour on a fresh ice cube
    if (melt < 0.1 && iceIn > 0.9) {
      for (let k = 0; k < 4; k++) {
        const u = (t * 0.4 + k / 4) % 1;
        ctx.fillStyle = `rgba(210,240,255,${0.5 * (1 - u)})`;
        ctx.beginPath();
        ctx.arc(225 + k * 28 + Math.sin(u * 6 + k) * 6, 520 - u * 50, 10 + u * 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // drips
  if (melt > 0.02 && melt < 0.98) {
    for (let k = 0; k < 3; k++) {
      const u = (t * 0.9 + k / 3) % 1;
      const x = 232 + k * 38;
      sweatDrop(ctx, x, 650 + u * 500, 0.55);
    }
  }
  // puddle on cabin floor
  if (S.puddle > 0.01) {
    ctx.fillStyle = "rgba(120,200,255,0.75)";
    ctx.beginPath();
    ctx.ellipse(300, 1160, 40 + S.puddle * 120, 6 + S.puddle * 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // --- milk carton
  ctx.save();
  ctx.translate(386, 640);
  const bulge = 1 + 0.14 * rot * (0.8 + 0.2 * Math.sin(t * 6));
  ctx.scale(bulge, 1 + 0.06 * rot);
  const milkCol = mh(mh("#ffffff", "#e8ffb8", rot), "#bfeaff", fr);
  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.lineTo(-32, -92);
  ctx.lineTo(0, -122);
  ctx.lineTo(32, -92);
  ctx.lineTo(32, 0);
  ctx.closePath();
  fillStroke(ctx, milkCol, 6);
  rr(ctx, -32, -70, 64, 34, 4);
  fillStroke(ctx, "#3aa0ff", 4);
  text(ctx, "MILK", 0, -53, { size: 22, fill: "#fff", weight: 800 });
  ctx.restore();
  stink(ctx, 386, 520, st, rot * 0.9);
  steam(ctx, 386, 520, st, cook, 1);
  frost(ctx, 354, 518, 64, 122, fr);

  // --- fish on a plate
  ctx.save();
  ctx.translate(270, 840);
  ctx.beginPath();
  ctx.ellipse(0, -8, 76, 14, 0, 0, Math.PI * 2);
  fillStroke(ctx, "#fdfdff", 5);
  const fishCol = mh(mh("#ff9a6a", "#9ccc5a", rot), "#d08a45", cook * 0.8);
  ctx.beginPath();
  ctx.ellipse(0, -36, 54, 26, 0, 0, Math.PI * 2);
  fillStroke(ctx, mh(fishCol, "#a8dfff", fr * 0.7), 6);
  ctx.beginPath();
  ctx.moveTo(-50, -36);
  ctx.lineTo(-86, -62);
  ctx.lineTo(-86, -10);
  ctx.closePath();
  fillStroke(ctx, mh(fishCol, "#a8dfff", fr * 0.7), 6);
  // eye
  if (rot > 0.5) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, -50);
    ctx.lineTo(38, -36);
    ctx.moveTo(38, -50);
    ctx.lineTo(24, -36);
    ctx.stroke();
  } else {
    circle(ctx, 31, -42, 9, "#fff", 4);
    circle(ctx, 33, -42, 4, INK, 0);
  }
  ctx.beginPath();
  ctx.moveTo(8, -56);
  ctx.quadraticCurveTo(0, -36, 8, -16);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(29,27,58,0.5)";
  ctx.stroke();
  ctx.restore();
  stink(ctx, 270, 800, st, rot);
  steam(ctx, 270, 800, st, cook, 2);
  frost(ctx, 190, 790, 160, 56, fr);
  for (let i = 0; i < 3; i++) fly(ctx, 270, 770, st, i, rot);

  // --- eggs
  rr(ctx, 345, 822, 82, 18, 6);
  fillStroke(ctx, "#b9c2d6", 5);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(362 + i * 24, 810 + Math.sin(st * 14 + i) * 0.8 * cook, 12, 17, 0, 0, Math.PI * 2);
    fillStroke(ctx, mh(mh("#fff4e0", "#c8e08a", rot), "#bfeaff", fr), 4);
  }
  steam(ctx, 386, 800, st, cook * 0.8, 3);
  frost(ctx, 346, 790, 82, 50, fr);

  // --- tomato with a face
  ctx.save();
  ctx.translate(255, 1002);
  const shiver = fr * Math.sin(st * 50) * 2.2;
  ctx.translate(shiver, 0);
  circle(ctx, 0, 0, 38, mh(mh(mh("#ff4b3a", "#b6c24a", rot), "#e02317", cook), "#9fd8ff", fr * 0.7), 6);
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * 18, -36 + Math.sin(a) * 8 - 3);
    ctx.lineTo(Math.cos(a + 0.6) * 7, -36 + Math.sin(a + 0.6) * 3);
  }
  ctx.closePath();
  fillStroke(ctx, "#35b04a", 4);
  if (rot > 0.5) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (const ex of [-13, 13]) {
      ctx.moveTo(ex - 5, -9);
      ctx.lineTo(ex + 5, 1);
      ctx.moveTo(ex + 5, -9);
      ctx.lineTo(ex - 5, 1);
    }
    ctx.stroke();
  } else {
    circle(ctx, -13, -4, 5.5, INK, 0);
    circle(ctx, 13, -4, 5.5, INK, 0);
  }
  ctx.beginPath();
  const frown = Math.max(cook, fr * 0.6);
  ctx.moveTo(-11, 15);
  ctx.quadraticCurveTo(0, 15 + (1 - 2 * frown) * 10, 11, 15);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (cook > 0.3) sweatDrop(ctx, 38, -20 + ((st * 1.2) % 1) * 30, 0.5);
  ctx.restore();
  steam(ctx, 255, 960, st, cook, 4);
  frost(ctx, 214, 962, 80, 78, fr);

  // --- water bottle
  ctx.save();
  ctx.translate(372, 1040);
  rr(ctx, -22, -86, 44, 86, 12);
  fillStroke(ctx, mh("#8fd3ff", "#d8f3ff", fr), 5);
  rr(ctx, -10, -108, 20, 24, 5);
  fillStroke(ctx, "#8fd3ff", 5);
  rr(ctx, -13, -120, 26, 14, 5);
  fillStroke(ctx, "#ff5a4a", 4);
  rr(ctx, -22, -54, 44, 26, 3);
  fillStroke(ctx, "#fff", 3);
  ctx.restore();
  frost(ctx, 350, 934, 46, 106, fr);

  // freshness sparkles in the reveal
  if (fresh > 0 && st < T.twist + 4) {
    for (let i = 0; i < 9; i++) {
      const px = 200 + rnd(i * 5.1) * 230;
      const py = 520 + rnd(i * 7.3) * 560;
      const k = (Math.sin(st * 3 + i * 1.7) + 1) / 2;
      sparkle(ctx, px, py, 7 + k * 14, "#ffffff", st);
    }
  }
}

function sweatDrop(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.bezierCurveTo(26, 0, 20, 24, 0, 24);
  ctx.bezierCurveTo(-20, 24, -26, 0, 0, -30);
  fillStroke(ctx, "#8fe3ff", 5);
  ctx.restore();
}

// ------------------------------------------------------------------ parts
function drawEvapPlate(ctx: Ctx, S: S) {
  rr(ctx, 452, 420, 160, 706, 18);
  fillStroke(ctx, mh("#dbefff", "#c5e9ff", S.chill), 6);
  ctx.beginPath();
  for (let y = 436; y < 1120; y += 22) {
    ctx.moveTo(458, y);
    ctx.lineTo(606, y);
  }
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(90,150,210,0.35)";
  ctx.stroke();
  if (S.chill > 0.05) glow(ctx, 532, 770, 330, "#40b8ff", 0.28 * S.chill);
}

function drawCompressor(ctx: Ctx, st: number, S: S, t: number) {
  const ph = compPh(st);
  const vib = S.cs * (st > T.runaway && st < T.thermoClick ? 3 : 1.4);
  ctx.save();
  ctx.translate(Math.sin(st * 83) * vib, Math.cos(st * 71) * vib);
  // heat glow
  glow(ctx, 420, 1312, 150, "#ff5a1f", 0.5 * S.cs * clamp(S.hot * 1.2 + 0.2));
  // drum
  rr(ctx, 335, 1236, 170, 156, 34);
  fillStroke(ctx, "rgba(47,191,143,0.55)", 8);
  // cylinder chamber
  rr(ctx, 350, 1262, 122, 46, 8);
  fillStroke(ctx, "rgba(20,30,70,0.30)", 5);
  const pistonX = 400 + 30 * Math.cos(ph);
  const comp = clamp((pistonX - 372) / 58); // 0..1 compressed
  // gas inside
  const n = 14;
  const gx0 = pistonX + 16;
  const gx1 = 466;
  for (let i = 0; i < n; i++) {
    const rx = gx0 + (gx1 - gx0) * rnd(i * 1.7 + Math.floor(ph / 3)) * 0.98 + Math.sin(st * 20 + i) * 3;
    const ry = 1270 + rnd(i * 2.3) * 30 + Math.cos(st * 17 + i) * 3;
    circle(ctx, clamp(rx, gx0, gx1), ry, 5.5, mh(GAS, GAS_HOT, comp * 0.9), 2);
  }
  // piston + rod + crank
  const crank: Pt = [400, 1352];
  const pin: Pt = [crank[0] + 24 * Math.cos(ph), crank[1] + 24 * Math.sin(ph)];
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(pin[0], pin[1]);
  ctx.lineTo(pistonX, 1286);
  ctx.stroke();
  ctx.strokeStyle = "#cfd6e4";
  ctx.lineWidth = 7;
  ctx.stroke();
  rr(ctx, pistonX - 12, 1266, 28, 38, 5);
  fillStroke(ctx, "#cfd6e4", 5);
  circle(ctx, crank[0], crank[1], 30, "#8e98b0", 6);
  circle(ctx, pin[0], pin[1], 7, "#ffd23f", 3);
  // motor with copper windings (spinning)
  circle(ctx, 463, 1352, 30, "#b8641e", 6);
  for (let i = 0; i < 6; i++) {
    const a = ph * 1.2 + (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(463 + Math.cos(a) * 8, 1352 + Math.sin(a) * 8);
    ctx.lineTo(463 + Math.cos(a) * 26, 1352 + Math.sin(a) * 26);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#ffcf7a";
    ctx.stroke();
  }
  circle(ctx, 463, 1352, 8, "#444a60", 3);
  ctx.beginPath();
  ctx.moveTo(430, 1352);
  ctx.lineTo(433, 1352);
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // valve flaps
  rr(ctx, 428, 1250, 24, 8, 3);
  fillStroke(ctx, "#ffd23f", 3);
  // electric sparks
  if (S.cs > 0.3) {
    for (let k = 0; k < 3; k++) {
      const a = st * 18 + k * 2.1;
      const sx = 463 + Math.cos(a) * 40;
      const sy = 1352 + Math.sin(a) * 36;
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy - 6);
      ctx.lineTo(sx + 1, sy - 1);
      ctx.lineTo(sx - 3, sy + 3);
      ctx.lineTo(sx + 8, sy + 8);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#ffe44d";
      ctx.stroke();
    }
  }
  ctx.restore();
  // vibration marks (outside the shaking group)
  if (S.cs > 0.5 && st > T.runaway && st < T.thermoClick) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const o = 16 + i * 14 + Math.sin(st * 30) * 3;
        ctx.beginPath();
        ctx.arc(420 + side * (92 + o), 1312, 20 + i * 8, side > 0 ? -0.7 : Math.PI - 0.7, side > 0 ? 0.7 : Math.PI + 0.7);
        ctx.stroke();
      }
    }
  }
}

function drawValve(ctx: Ctx, st: number, S: S) {
  const x = 642;
  const y = 1090;
  // brass body with a narrow neck
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 24);
  ctx.lineTo(x - 6, y - 6);
  ctx.lineTo(x + 6, y - 6);
  ctx.lineTo(x + 30, y - 24);
  ctx.lineTo(x + 30, y + 24);
  ctx.lineTo(x + 6, y + 6);
  ctx.lineTo(x - 6, y + 6);
  ctx.lineTo(x - 30, y + 24);
  ctx.closePath();
  fillStroke(ctx, "#e6b422", 7);
  // needle stem + hand-wheel
  rr(ctx, x - 5, y - 58, 10, 36, 3);
  fillStroke(ctx, "#9aa2b5", 4);
  const wob = Math.sin(st * 30) * 0.05 * smooth(prog(st, T.valveDrop, T.valveDrop + 0.5)) * (1 - smooth(prog(st, T.valveDrop + 3, T.valveDrop + 4)));
  ctx.save();
  ctx.translate(x, y - 64);
  ctx.rotate(wob);
  rr(ctx, -26, -9, 52, 18, 9);
  fillStroke(ctx, "#ff4d4d", 5);
  ctx.restore();
  // spray of cold mist leaving the valve towards the coil
  const act = S.chill;
  if (act > 0.02) {
    for (let i = 0; i < 12; i++) {
      const u = ((st * 1.6 + i / 12) % 1);
      const px = x - 34 - u * 70;
      const py = y + (rnd(i * 4.1) - 0.5) * 42 * u;
      ctx.fillStyle = `rgba(190,245,255,${0.85 * act * (1 - u)})`;
      ctx.beginPath();
      ctx.arc(px, py, 4 + u * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // pressure squeeze lines
  const drop = pulse(st, T.valveDrop, T.valveDrop + 5.5, 0.4);
  if (drop > 0.05) {
    ctx.strokeStyle = rgba("#ffffff", 0.9 * drop);
    ctx.lineWidth = 5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 46, y - 18);
      ctx.lineTo(x + s * 22, y - 3);
      ctx.moveTo(x + s * 46, y + 18);
      ctx.lineTo(x + s * 22, y + 3);
      ctx.stroke();
    }
  }
}

function drawThermostat(ctx: Ctx, st: number, S: S, p: ReturnType<typeof part>) {
  // sensor bulb + capillary (inside the cabin)
  const x = 690;
  const y = 1190;
  rr(ctx, x, y, 84, 104, 14);
  fillStroke(ctx, "#f6f4ec", 7);
  // dial
  circle(ctx, x + 42, y + 44, 28, "#fff", 5);
  const ang = -2.2 + 3.2 * clamp((cabinTemp(st) + 10) / 30);
  ctx.beginPath();
  ctx.moveTo(x + 42, y + 44);
  ctx.lineTo(x + 42 + Math.cos(ang) * 22, y + 44 + Math.sin(ang) * 22);
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#ff4d4d";
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = -2.5 + i * 0.55;
    ctx.beginPath();
    ctx.moveTo(x + 42 + Math.cos(a) * 24, y + 44 + Math.sin(a) * 24);
    ctx.lineTo(x + 42 + Math.cos(a) * 30, y + 44 + Math.sin(a) * 30);
    ctx.lineWidth = 3;
    ctx.strokeStyle = i < 3 ? "#3aa0ff" : "#ff7a45";
    ctx.stroke();
  }
  // LED + switch lever
  const on = S.off < 0.5 && p.done;
  circle(ctx, x + 18, y + 90, 6, on ? "#3ddc84" : "#ff4d4d", 3);
  ctx.save();
  ctx.translate(x + 62, y + 90);
  ctx.rotate(on ? -0.5 : 0.5);
  rr(ctx, -4, -16, 8, 18, 3);
  fillStroke(ctx, "#6b7390", 3);
  ctx.restore();
}

function drawBill(ctx: Ctx, st: number) {
  const a = prog(st, T.runaway + 0.4, T.runaway + 1.0) * (1 - prog(st, T.thermoClick - 0.4, T.thermoClick));
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(300, 1140 - Math.sin(st * 3) * 6);
  ctx.rotate(-0.12 + Math.sin(st * 4) * 0.04);
  rr(ctx, -64, -86, 128, 172, 10);
  fillStroke(ctx, "#fffdf2", 6);
  text(ctx, "বিল", 0, -56, { size: 34, fill: INK, weight: 800 });
  const v = Math.floor(100 + ((st - T.runaway) * 1900) % 9899);
  const bn = String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
  text(ctx, "৳" + bn, 0, -6, { size: 38, fill: "#e5322b", weight: 800 });
  ctx.fillStyle = "#e5322b";
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(26, 54);
  ctx.lineTo(10, 54);
  ctx.lineTo(10, 74);
  ctx.lineTo(-10, 74);
  ctx.lineTo(-10, 54);
  ctx.lineTo(-26, 54);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------ heat arrows between food and coil
function drawHeatArrows(ctx: Ctx, st: number, S: S) {
  const rows = [535, 695, 855, 1010];
  const drawRow = (dir: 1 | -1, amt: number, row: number, k: number, speed: number) => {
    const span = 245;
    const x = 195 + ((st * speed + k * 98 + row * 0.2) % span);
    const fade = dir === 1 ? Math.min(1, (x - 195) / 30) * Math.min(1, (440 - x) / 40) : Math.min(1, (440 - x) / 30) * Math.min(1, (x - 195) / 40);
    ctx.save();
    ctx.globalAlpha = clamp(amt * fade);
    ctx.translate(dir === 1 ? x : 440 - (x - 195), row);
    if (dir === -1) ctx.scale(-1, 1);
    squiggleArrow(ctx, 84, st * 10 + k, HEAT, 9);
    ctx.restore();
  };
  rows.forEach((row, ri) => {
    for (let k = 0; k < 3; k++) {
      if (S.absorb > 0.02) drawRow(1, S.absorb, row, k, 120);
      if (S.leak > 0.02) drawRow(-1, S.leak, row, k, 120);
    }
  });
  // blocked: arrows hit the warm coil and bounce off
  if (S.blocked > 0.02) {
    rows.forEach((row, ri) => {
      for (let k = 0; k < 2; k++) {
        const u = ((st * 0.8 + k * 0.5 + ri * 0.17) % 1);
        const x = 220 + u * 220;
        ctx.save();
        ctx.globalAlpha = S.blocked * (1 - smooth(prog(u, 0.7, 1)));
        ctx.translate(x, row);
        if (u > 0.82) ctx.scale(-1, 1);
        squiggleArrow(ctx, 70, st * 10 + k, HEAT, 8);
        ctx.restore();
        if (u > 0.78 && u < 0.98) {
          const k2 = (u - 0.78) / 0.2;
          ctx.save();
          ctx.globalAlpha = S.blocked * (1 - k2);
          text(ctx, "✕", 448, row - 22, { size: 46 + k2 * 20, fill: "#ff3b3b", stroke: INK, lw: 8 });
          ctx.restore();
        }
      }
    });
  }
}

// ------------------------------------------------------------------ the machine
export function drawMachine(ctx: Ctx, t: number) {
  const st = sim(t);
  const S = signals(st);
  const tempC = cabinTemp(st);
  const ev = part(t, st, "evap");
  const cp = part(t, st, "comp");
  const cd = part(t, st, "cond");
  const vl = part(t, st, "valve");
  const th = part(t, st, "thermo");

  ctx.save();
  const sh = shakeAmt(st);
  if (sh > 0.01) ctx.translate(Math.sin(st * 61) * sh, Math.cos(st * 47) * sh * 0.7);

  // floor shadow
  ctx.fillStyle = "rgba(30,20,60,0.22)";
  ctx.beginPath();
  ctx.ellipse(FX + FW / 2 + 30, FLOOR + 8, 380, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // feet
  for (const fx of [170, 560]) {
    rr(ctx, fx, 1434, 56, 38, 10);
    fillStroke(ctx, "#5b6478", 6);
  }

  // ---- shell back layer: insulation (with hatch), cabin, machine room
  ctx.save();
  ctx.beginPath();
  rr(ctx, FX, FY, FW, FH, 46);
  rr(ctx, CAB.x, CAB.y, CAB.w, CAB.h, 18);
  rr(ctx, ROOM.x, ROOM.y, ROOM.w, ROOM.h, 14);
  ctx.fillStyle = "rgba(255,238,165,0.55)";
  ctx.fill("evenodd");
  ctx.clip("evenodd");
  ctx.strokeStyle = "rgba(255,190,70,0.5)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = FX - FH; x < FX + FW; x += 30) {
    ctx.moveTo(x, FY + FH);
    ctx.lineTo(x + FH, FY);
  }
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  rr(ctx, FX, FY, FW, FH, 46);
  ctx.fillStyle = "rgba(190,225,255,0.18)";
  ctx.fill();

  // cabin interior (tinted by temperature)
  const warmth = clamp((tempC - 8) / 30);
  const frozen = S.froz;
  const g = ctx.createLinearGradient(0, CAB.y, 0, CAB.y + CAB.h);
  g.addColorStop(0, mh(mh("#e6f9ff", "#ffe9c6", warmth), "#c8e9ff", frozen));
  g.addColorStop(1, mh(mh("#c9eeff", "#ffd49a", warmth), "#a9dcff", frozen));
  rr(ctx, CAB.x, CAB.y, CAB.w, CAB.h, 18);
  fillStroke(ctx, g, 7);
  // machine room
  const g2 = ctx.createLinearGradient(0, ROOM.y, 0, ROOM.y + ROOM.h);
  g2.addColorStop(0, "#d4dbec");
  g2.addColorStop(1, "#b7c1d8");
  rr(ctx, ROOM.x, ROOM.y, ROOM.w, ROOM.h, 14);
  fillStroke(ctx, g2, 7);
  // empty slot hints (blueprint) until parts arrive
  if (t >= T.thumbEnd) {
    ctx.save();
    ctx.setLineDash([14, 10]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(60,80,130,0.35)";
    if (!ev.present || ev.present < 1) {
      rr(ctx, 452, 420, 160, 706, 18);
      ctx.stroke();
    }
    if (!cp.present || cp.present < 1) {
      rr(ctx, 335, 1236, 170, 156, 34);
      ctx.stroke();
    }
    ctx.restore();
  }
  // cabin light
  circle(ctx, 320, 400, 14, "#fff7a8", 5);
  glow(ctx, 320, 410, 150, "#fff3a0", 0.3);

  // door strip + handle
  rr(ctx, FX, FY + 50, 45, FH - 130, 14);
  fillStroke(ctx, "rgba(255,255,255,0.55)", 6);
  rr(ctx, 98, 560, 24, 240, 12);
  fillStroke(ctx, "#aab3c6", 6);

  // ---- food + cabin contents
  drawFood(ctx, st, t, S, tempC);

  // cold snow in the cabin
  const cold = clamp((14 - tempC) / 18) * S.chill;
  if (cold > 0.05) {
    for (let i = 0; i < 16; i++) {
      const u = ((st * 0.12 + rnd(i * 2.9)) % 1);
      const px = 190 + rnd(i * 3.7) * 240 + Math.sin(st * 2 + i) * 10;
      const py = 400 + u * 760;
      ctx.save();
      ctx.globalAlpha = cold * (1 - u * 0.4);
      sparkle(ctx, px, py, 7 + rnd(i) * 7, "#ffffff", st + i);
      ctx.restore();
    }
  }
  // reveal mist
  const mist = prog(st, T.clothOff, T.clothOff + 1.5) * (1 - prog(st, T.cta - 1, T.cta + 1));
  if (mist > 0.01) {
    for (let i = 0; i < 9; i++) {
      const u = ((st * 0.18 + i / 9) % 1);
      const px = 200 + ((rnd(i * 6.1) + u * 0.6) % 1) * 380;
      const py = 480 + (i % 5) * 150 + Math.sin(st + i) * 14;
      glow(ctx, px, py, 120, "#d8f4ff", 0.5 * mist);
    }
  }

  // ---- evaporator
  const evapSecs: Sec[] = [];
  const evapCol = (u: number) => {
    const gf = smooth(((u - (1 - S.boil * 1.25)) / 0.22));
    const liq = mh(LIQ_COLD, LIQ_WARM, S.warm);
    const gas = mh(GAS, GAS_HOT, S.hot);
    return mh(liq, gas, S.boil > 0.01 ? gf : 0);
  };
  const evapGas = (u: number) => (S.boil > 0.01 ? smooth((u - (1 - S.boil * 1.25)) / 0.22) : 0);
  if (ev.present > 0.01) {
    ctx.save();
    ctx.globalAlpha = ev.present;
    ctx.translate(ev.dx, 0);
    drawEvapPlate(ctx, S);
    pipeLine(ctx, evapPath, 0, evapPath.len, 28, "#eef7ff", 0.55);
    fluidLine(ctx, evapPath, 0, evapPath.len, 17, evapCol, (u) => S.hot * 0.9);
    // dead-end caps while nothing is connected
    if (st < T.compClick + 0.8 || t < T.thumbEnd) {
      for (const p of [{ x: 612, y: 1090 }, { x: 458, y: 450 }]) {
        rr(ctx, p.x - 8, p.y - 18, 16, 36, 5);
        fillStroke(ctx, "#59607a", 5);
      }
    }
    ctx.restore();
    if (ev.done && ev.since < 0.6) clickFx(ctx, 535, 770, ev.since);
  }

  // suction line (evaporator -> compressor)
  const sucP = prog(st, T.compClick, T.compClick + 0.9);
  const sucFull = t < T.thumbEnd ? 1 : sucP;
  if (sucFull > 0.01) {
    const l = suctionPath.len * sucFull;
    pipeLine(ctx, suctionPath, 0, l, 24, "#eef7ff", 0.55);
    fluidLine(ctx, suctionPath, 0, l, 14, () => mh(GAS, GAS_HOT, S.hot * 0.5), () => S.hot * 0.5);
  }

  // hot shortcut pipe inside the back wall (the wrong way to do it)
  const shortIn = prog(st, T.compClick + 0.3, T.compClick + 1.3);
  const shortOut = prog(st, T.condClick - 0.1, T.condClick + 1.2);
  const shortVis = t < T.thumbEnd ? 0 : shortIn * (1 - shortOut);
  if (shortVis > 0.01) {
    pipeLine(ctx, shortPath, 0, shortPath.len * shortVis, 22, "#ffe0d6", 0.6);
    fluidLine(ctx, shortPath, 0, shortPath.len * shortVis, 13, () => GAS_HOT, () => 1);
  }

  // compressor
  if (cp.present > 0.01) {
    ctx.save();
    ctx.globalAlpha = cp.present;
    ctx.translate(cp.dx, 0);
    drawCompressor(ctx, st, S, t);
    ctx.restore();
    if (cp.done && cp.since < 0.6) clickFx(ctx, 420, 1312, cp.since);
  }

  // thumbnail glow on the "hero" part
  if (t < T.thumbEnd) {
    const k = 1 - smooth(prog(t, 0.6, 1.3));
    const pul = 0.75 + 0.25 * Math.sin(t * 14);
    glow(ctx, 420, 1312, 260, "#fff3a0", 0.95 * k * pul);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 2;
      ctx.beginPath();
      ctx.moveTo(420 + Math.cos(a) * 120, 1312 + Math.sin(a) * 120);
      ctx.lineTo(420 + Math.cos(a) * (170 + (i % 2) * 40), 1312 + Math.sin(a) * (170 + (i % 2) * 40));
      ctx.strokeStyle = rgba("#ffe44d", k);
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.stroke();
    }
  }

  // ---- discharge / condenser / liquid line
  const dischP = t < T.thumbEnd ? 1 : prog(st, T.condClick, T.condClick + 1.0);
  const liqP = t < T.thumbEnd ? 1 : prog(st, T.condClick + 0.6, T.condClick + 1.6);
  const condCol = (u: number) => {
    const g = 1 - smooth((u - 0.5) / 0.3);
    return mh(mh(LIQ_COLD, LIQ_WARM, S.warm > 0.01 ? Math.max(S.warm, 0.85) : 0.85), mh(GAS, GAS_HOT, 0.9), g);
  };
  const discharge: Sec = { path: dischargePath, off: 0, col: () => mh(GAS, GAS_HOT, 0.85), hot: () => 0.9, w: 22, gas: () => 1 };
  const condSec: Sec = {
    path: condPath, off: 0, w: 22, col: condCol, hot: (u) => (1 - smooth((u - 0.4) / 0.4)) * 0.95 + 0.1,
    gas: (u) => 1 - smooth((u - 0.5) / 0.3),
  };
  const liqSec: Sec = {
    path: liquidPath, off: 0, w: 22, col: () => mh(LIQ_COLD, LIQ_WARM, Math.max(S.warm, 0.9)), hot: () => 0.25, gas: () => 0,
  };
  if (dischP > 0.01) {
    const l = dischargePath.len * dischP;
    pipeLine(ctx, dischargePath, 0, l, 24, "#f0e0e0", 0.6);
    fluidLine(ctx, dischargePath, 0, l, 14, discharge.col, discharge.hot);
  }
  if (cd.present > 0.01) {
    ctx.save();
    ctx.globalAlpha = cd.present;
    ctx.translate(cd.dx, 0);
    // mounting plate + fins
    rr(ctx, 674, 462, 106, 692, 14);
    fillStroke(ctx, "rgba(215,222,236,0.8)", 6);
    ctx.beginPath();
    for (let x = 688; x < 776; x += 14) {
      ctx.moveTo(x, 470);
      ctx.lineTo(x, 1146);
    }
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(110,120,150,0.4)";
    ctx.stroke();
    glow(ctx, 725, 810, 300, "#ff5a1f", 0.38 * S.dump);
    pipeLine(ctx, condPath, 0, condPath.len, 26, "#3d3d52", 0.95);
    fluidLine(ctx, condPath, 0, condPath.len, 13, condCol, condSec.hot);
    ctx.restore();
    if (cd.done && cd.since < 0.6) clickFx(ctx, 725, 810, cd.since);
  }
  if (liqP > 0.01) {
    const l = liquidPath.len * liqP;
    pipeLine(ctx, liquidPath, 0, l, 22, "#eef7ff", 0.55);
    fluidLine(ctx, liquidPath, 0, l, 13, liqSec.col, liqSec.hot);
  }

  // ---- valve (hidden hero) — drawn above its pipe
  if (vl.present > 0.01) {
    ctx.save();
    ctx.globalAlpha = vl.present;
    ctx.translate(vl.dx, 0);
    drawValve(ctx, st, S);
    ctx.restore();
    if (vl.done && vl.since < 0.6) clickFx(ctx, 642, 1090, vl.since);
  }

  // ---- thermostat + wire + capillary
  if (th.present > 0.01) {
    const wireP = t < T.thumbEnd ? 1 : prog(st, T.thermoClick, T.thermoClick + 0.9);
    if (wireP > 0.01) {
      // capillary to the sensor bulb in the cabin
      pipeLine(ctx, capPath, 0, capPath.len * wireP, 7, "#c9d2e4", 1);
      circle(ctx, 556, 1146, 11 * smooth(wireP), "#9ad6ff", 4);
      // power wire
      wirePath.trace(ctx, 0, wirePath.len * wireP);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.stroke();
      wirePath.trace(ctx, 0, wirePath.len * wireP);
      ctx.strokeStyle = "#ffd23f";
      ctx.lineWidth = 6;
      ctx.stroke();
      // electric sparks running along the wire when the compressor is powered
      const pw = 1 - S.off;
      if (pw > 0.4 && st > T.thermoClick + 0.9) {
        for (let k = 0; k < 5; k++) {
          const u = ((st * 1.1 + k / 5) % 1);
          const p = wirePath.at(u * wirePath.len);
          sparkle(ctx, p.x, p.y, 11, "#fff7a8", st * 6 + k);
        }
      }
    }
    ctx.save();
    ctx.globalAlpha = th.present;
    ctx.translate(th.dx, 0);
    drawThermostat(ctx, st, S, th);
    ctx.restore();
    if (th.done && th.since < 0.6) clickFx(ctx, 732, 1242, th.since);
  }

  // ---- flows (magenta arrows + bubbles) on top of the pipes
  const ph = flowPh(st);
  if (t >= T.thumbEnd || true) {
    const evSec: Sec = { path: evapPath, off: 0, col: evapCol, hot: () => S.hot, w: 17, gas: evapGas, dx: ev.dx };
    const sucSec: Sec = { path: suctionPath, off: evapPath.len, col: () => mh(GAS, GAS_HOT, S.hot * 0.5), hot: () => 0, w: 14, gas: () => 1 };
    const cpSec: Sec = { path: compPath, off: evapPath.len + suctionPath.len, col: () => mh(GAS, GAS_HOT, 0.6 + 0.4 * S.hot), hot: () => 0, w: 14, gas: () => 1 };
    const o3 = evapPath.len + suctionPath.len + compPath.len;
    let secs: Sec[];
    const modeC = st >= T.condClick + 1.7 || t < T.thumbEnd;
    if (st < T.compClick + 1.0) secs = [evSec];
    else if (!modeC) secs = [evSec, sucSec, cpSec, { path: shortPath, off: o3, col: () => GAS_HOT, hot: () => 1, w: 13, gas: () => 1 }];
    else {
      discharge.off = o3;
      condSec.off = o3 + dischargePath.len;
      liqSec.off = condSec.off + condPath.len;
      secs = [evSec, sucSec, cpSec, discharge, condSec, liqSec];
    }
    const visible = ev.present > 0.99 && (ev.done || t < T.thumbEnd);
    if (visible) {
      const wob = satA(st) * 18 * Math.sin(st * 6);
      ctx.save();
      ctx.translate(0, 0);
      drawFlowSafe(ctx, secs, ph, wob, 1, ev.dx);
      ctx.restore();
    }
  }

  // ---- heat arrows between food and coil
  if (ev.present > 0.99 && t >= T.thumbEnd) drawHeatArrows(ctx, st, S);
  else if (t < T.thumbEnd) drawHeatArrows(ctx, st, S);

  // electricity bill (problem 5)
  drawBill(ctx, st);

  // heat thrown out of the condenser into the room
  if (cd.present > 0.99 && S.dump > 0.02) {
    for (let k = 0; k < 4; k++) {
      for (let j = 0; j < 2; j++) {
        const y = 640 + k * 80;
        const u = ((st * 0.7 + k * 0.23 + j * 0.5) % 1);
        ctx.save();
        ctx.globalAlpha = S.dump * Math.sin(u * Math.PI);
        ctx.translate(808 + u * 96, y - u * 26);
        ctx.rotate(-0.25);
        squiggleArrow(ctx, 70, st * 10 + k, HEAT, 8);
        ctx.restore();
      }
    }
  }

  // ---- shell front: glass shine + outlines (semi-transparent X-ray look)
  ctx.save();
  ctx.beginPath();
  rr(ctx, FX, FY, FW, FH, 46);
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.moveTo(FX + 40, FY);
  ctx.lineTo(FX + 160, FY);
  ctx.lineTo(FX + 20, FY + FH);
  ctx.lineTo(FX - 100, FY + FH);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.09)";
  ctx.beginPath();
  ctx.moveTo(FX + 220, FY);
  ctx.lineTo(FX + 260, FY);
  ctx.lineTo(FX + 120, FY + FH);
  ctx.lineTo(FX + 80, FY + FH);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  rr(ctx, FX, FY, FW, FH, 46);
  ctx.lineWidth = 10;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  rr(ctx, FX + 8, FY + 8, FW - 16, FH - 16, 40);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.stroke();

  // twist: heat packets moving cabin -> condenser -> outside
  if (st > T.twist && st < 118.2) {
    const a = smooth(prog(st, T.twist, T.twist + 0.8)) * (1 - smooth(prog(st, 117.2, 118.2)));
    const secsAll: Path[] = [evapPath, suctionPath, compPath, dischargePath, condPath];
    const tot = secsAll.reduce((s, p) => s + p.len, 0);
    for (let k = 0; k < 6; k++) {
      let s = (((st - T.twist) * 150 + (k * tot) / 6) % tot);
      for (const p of secsAll) {
        if (s <= p.len) {
          const q = p.at(s);
          ctx.save();
          ctx.globalAlpha = a;
          glow(ctx, q.x, q.y, 40, "#ff5a1f", 0.9);
          circle(ctx, q.x, q.y, 13, "#ff8a3d", 5);
          ctx.restore();
          break;
        }
        s -= p.len;
      }
    }
  }
  ctx.restore();

  // ---- red cloth for the reveal
  const c = cloth(t);
  if (c.visible) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.translate(800, 300);
    ctx.rotate(c.rot);
    ctx.translate(-800, -300);
    const x0 = 100;
    const x1 = 820;
    const y0 = 290;
    const y1 = 1478;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + 40);
    ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 40, x1, y0 + 40);
    ctx.lineTo(x1, y1);
    for (let i = 0; i <= 12; i++) {
      const x = x1 - (i / 12) * (x1 - x0);
      ctx.lineTo(x, y1 + (i % 2 === 0 ? 0 : 30) + Math.sin(t * 6 + i) * 6);
    }
    ctx.lineTo(x0, y0 + 40);
    ctx.closePath();
    fillStroke(ctx, "#e53935", 9);
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(120,10,20,0.35)";
    ctx.lineWidth = 16;
    for (let i = 1; i < 7; i++) {
      ctx.beginPath();
      const bx = x0 + (i / 7) * (x1 - x0);
      ctx.moveTo(bx, y0);
      for (let y = y0; y < y1; y += 40) ctx.lineTo(bx + Math.sin(y * 0.02 + i + t * 3) * 14, y);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x0, y0, 150, y1 - y0);
    ctx.restore();
    text(ctx, "?", 460, 860, { size: 360, fill: "rgba(255,255,255,0.8)", stroke: INK, lw: 14 });
    ctx.restore();
  }
}

/** Flow drawing: applies the evaporator slide offset to its own section only. */
function drawFlowSafe(ctx: Ctx, secs: Sec[], ph: number, wobble: number, alpha: number, evDx: number) {
  if (evDx > 0.5) {
    ctx.save();
    ctx.translate(evDx, 0);
    drawFlow(ctx, secs.slice(0, 1), ph, wobble, alpha);
    ctx.restore();
    return;
  }
  drawFlow(ctx, secs, ph, wobble, alpha);
}

export { W, H, star, easeOutBack, lineById, wt, mixColor };
