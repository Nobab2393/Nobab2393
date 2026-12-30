// The big LED wall behind the comedian: animated "dream" cut-aways (donkey football, clinic, prescription, final, bet slip).
// Every scene is a pure function of time; donkeys have real run cycles, ball physics, impacts and reactions.
import { Ctx, TAU, clamp, lerp, smooth, easeOut, hash, ellipse, capsulePath, roundRect, shade, rgba, pulse } from "./util";
import { S, E, L } from "./voice";

export const LED_W = 760;
export const LED_H = 428;
const OL = "#1a1220";
const FONT = '800 30px "Noto Sans Bengali", sans-serif';

function wordT(id: string, i: number) {
  const w = L[id].words[Math.min(i, L[id].words.length - 1)];
  return S[id] + w.t;
}

// ---------- donkey ----------
interface Donkey {
  x: number; y: number; s: number; flip: number; phase: number; jersey: string; num: string;
  rot?: number; air?: number; mouth?: number; t: number; blinkSeed?: number; pose?: "run" | "idle" | "cheer" | "lie" | "kick"; kick?: number;
}
function drawDonkey(ctx: Ctx, d: Donkey) {
  const run = d.pose === "run" || !d.pose;
  const ph = d.phase;
  ctx.save();
  ctx.translate(d.x, d.y - (d.air || 0));
  ctx.scale(d.s * d.flip, d.s);
  if (d.rot) {
    ctx.translate(0, -40);
    ctx.rotate(d.rot);
    ctx.translate(0, 40);
  }
  const grey = "#8f98ad";
  const greySh = "#6e7790";
  const belly = "#d9d6df";
  const bob = run ? -Math.abs(Math.sin(ph)) * 7 : Math.sin(d.t * 2.4) * 1.5;
  ctx.translate(0, bob);
  // legs: [hipX, phaseOffset]
  const legs: [number, number, boolean][] = [[-44, Math.PI, false], [-34, 0, true], [40, 0, false], [50, Math.PI, true]];
  const leg = (hx: number, off: number, near: boolean, hind: boolean) => {
    const sw = run ? Math.sin(ph + off) : d.pose === "cheer" ? Math.sin(d.t * 8 + off) * 0.15 : 0.02;
    let a1 = sw * 0.75;
    let a2 = run ? Math.max(0, -Math.cos(ph + off)) * 1.1 : 0.1;
    if (d.pose === "kick" && hind && near) {
      a1 = lerp(-0.9, 1.6, clamp(d.kick ?? 0));
      a2 = lerp(1.2, 0.1, clamp(d.kick ?? 0));
    }
    const hy = -66;
    const kx = hx + Math.sin(a1) * 34;
    const ky = hy + Math.cos(a1) * 34;
    const fx = kx + Math.sin(a1 - a2) * 36;
    const fy = ky + Math.cos(a1 - a2) * 36;
    const col = near ? grey : greySh;
    ctx.beginPath();
    capsulePath(ctx, hx, hy, 11, kx, ky, 8);
    ctx.lineWidth = 7;
    ctx.strokeStyle = OL;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fill();
    capsulePath(ctx, kx, ky, 8, fx, fy, 6.5);
    ctx.stroke();
    ctx.fill();
    ctx.beginPath();
    roundRect(ctx, fx - 8, fy - 3, 16, 12, 4);
    ctx.fillStyle = "#2b2430";
    ctx.fill();
    ctx.stroke();
  };
  for (const [hx, off, near] of legs.filter((l) => !l[2])) leg(hx, off, false, hx < 0);
  // tail
  const tw = Math.sin(d.t * 5 + (d.blinkSeed || 0)) * 0.5 + (run ? Math.sin(ph) * 0.3 : 0);
  ctx.beginPath();
  ctx.moveTo(-78, -86);
  ctx.quadraticCurveTo(-100 - tw * 10, -66, -96 + tw * 26, -30);
  ctx.lineWidth = 8;
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "#4a4458";
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.ellipse(0, -88, 82, 42, 0, 0, TAU);
  ctx.fillStyle = greySh;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -88, 82, 42, 0, 0, TAU);
  ctx.clip();
  ctx.translate(-9, -6);
  ctx.beginPath();
  ctx.ellipse(0, -88, 82, 42, 0, 0, TAU);
  ctx.fillStyle = grey;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -88, 82, 42, 0, 0, TAU);
  ctx.clip();
  ctx.fillStyle = belly;
  ctx.fillRect(-90, -66, 180, 40);
  // jersey
  ctx.fillStyle = d.jersey;
  ctx.fillRect(-34, -140, 56, 100);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = '800 26px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(d.num, -6, -82);
  ctx.restore();
  for (const [hx, off, near] of legs.filter((l) => l[2])) leg(hx, off, true, hx < 0);
  // neck + head
  const headDip = d.pose === "lie" ? 8 : 0;
  ctx.beginPath();
  ctx.moveTo(40, -112);
  ctx.lineTo(74, -150 + headDip);
  ctx.lineTo(96, -140 + headDip);
  ctx.lineTo(66, -92);
  ctx.closePath();
  ctx.fillStyle = grey;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.stroke();
  // mane
  ctx.beginPath();
  ctx.moveTo(42, -116);
  ctx.lineTo(70, -156 + headDip);
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#3a3448";
  ctx.stroke();
  // head
  const hx0 = 98;
  const hy0 = -150 + headDip;
  ctx.beginPath();
  ctx.ellipse(hx0, hy0, 30, 25, -0.15, 0, TAU);
  ctx.fillStyle = grey;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OL;
  ctx.stroke();
  // muzzle
  const m = clamp(d.mouth || 0);
  ctx.beginPath();
  ctx.ellipse(hx0 + 26, hy0 + 8 + m * 3, 24, 17, -0.1, 0, TAU);
  ctx.fillStyle = "#e9e3d6";
  ctx.fill();
  ctx.stroke();
  if (m > 0.1) {
    ctx.beginPath();
    ctx.ellipse(hx0 + 30, hy0 + 20 + m * 10, 14, 5 + m * 9, 0, 0, TAU);
    ctx.fillStyle = "#4a1621";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fillRect(hx0 + 20, hy0 + 17 + m * 3, 16, 5);
  }
  ctx.beginPath();
  ctx.arc(hx0 + 44, hy0 + 2, 4, 0, TAU);
  ctx.fillStyle = "#2b2430";
  ctx.fill();
  // eye w/ blink
  const bp = ((d.t * 0.37 + (d.blinkSeed || 0) * 0.13) % 1);
  const bl = bp > 0.94 ? 0.1 : 1;
  ctx.beginPath();
  ctx.ellipse(hx0 + 6, hy0 - 6, 8, 9 * bl, 0, 0, TAU);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx0 + 8, hy0 - 6, 4 * Math.min(1, bl * 2), 0, TAU);
  ctx.fillStyle = "#17121c";
  ctx.fill();
  // ears flop with the run
  const ea = -0.5 + Math.sin(ph * 2 + 1) * (run ? 0.25 : 0.05) + Math.sin(d.t * 3) * 0.06;
  ctx.save();
  ctx.translate(hx0 - 14, hy0 - 18);
  ctx.rotate(ea);
  ctx.beginPath();
  ctx.ellipse(-4, -30, 10, 32, -0.1, 0, TAU);
  ctx.fillStyle = grey;
  ctx.fill();
  ctx.lineWidth = 5.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-3, -30, 4, 22, -0.1, 0, TAU);
  ctx.fillStyle = "#e8a0aa";
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function human(ctx: Ctx, x: number, y: number, s: number, shirt: string, o: { hair?: string; skin?: string; glasses?: boolean; mouth?: number; wide?: number; armUp?: number; shake?: number; t: number; flip?: number; hairUp?: number; sweat?: boolean; rot?: number; legs?: number; held?: "whistle" | "pad" | "none" }) {
  const sk = o.skin || "#d9a070";
  ctx.save();
  ctx.translate(x + (o.shake ? Math.sin(o.t * 70) * o.shake : 0), y);
  ctx.scale(s * (o.flip || 1), s);
  if (o.rot) ctx.rotate(o.rot);
  ctx.lineWidth = 6;
  ctx.strokeStyle = OL;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const lg = Math.sin(o.t * 12) * (o.legs || 0);
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * 12, -70);
    ctx.lineTo(sgn * 12 + sgn * lg * 14, 0);
    ctx.lineWidth = 20;
    ctx.strokeStyle = OL;
    ctx.stroke();
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#3a3d66";
    ctx.stroke();
  }
  ctx.lineWidth = 6;
  ctx.strokeStyle = OL;
  ctx.beginPath();
  roundRect(ctx, -30, -140, 60, 76, 18);
  ctx.fillStyle = shirt;
  ctx.fill();
  ctx.stroke();
  // arms
  const up = o.armUp || 0;
  for (const sgn of [-1, 1]) {
    const hx = sgn * (40 + up * 14);
    const hy = lerp(-62, -190, up) + (sgn > 0 ? Math.sin(o.t * 9) * 5 * up : 0);
    ctx.beginPath();
    ctx.moveTo(sgn * 26, -128);
    ctx.lineTo(hx, hy);
    ctx.lineWidth = 19;
    ctx.strokeStyle = OL;
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.strokeStyle = shirt;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, hy, 9, 0, TAU);
    ctx.fillStyle = sk;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OL;
    ctx.stroke();
  }
  // head
  const hy = -176;
  if (o.hairUp) {
    ctx.fillStyle = o.hair || "#24202c";
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 9 - 6, hy - 30);
      ctx.lineTo(i * 12, hy - 30 - 34 * o.hairUp - Math.abs(i) * -4);
      ctx.lineTo(i * 9 + 6, hy - 30);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = OL;
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.ellipse(0, hy, 36, 38, 0, 0, TAU);
  ctx.fillStyle = sk;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, hy - 16, 37, 24, 0, Math.PI, TAU);
  ctx.fillStyle = o.hair || "#24202c";
  ctx.fill();
  ctx.stroke();
  const ew = 1 + (o.wide || 0) * 0.55;
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sgn * 14, hy - 2, 8 * ew, 9 * ew, 0, 0, TAU);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OL;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sgn * 14, hy - 1, 3.2 * (1 - (o.wide || 0) * 0.3), 0, TAU);
    ctx.fillStyle = "#1a1220";
    ctx.fill();
  }
  if (o.glasses) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#2a2230";
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sgn * 14, hy - 2, 14 * ew, 0, TAU);
      ctx.stroke();
    }
  }
  const mo = o.mouth || 0;
  ctx.beginPath();
  ctx.ellipse(0, hy + 20, 9 + mo * 3, 3 + mo * 13, 0, 0, TAU);
  ctx.fillStyle = mo > 0.05 ? "#4a1621" : "#9a4a45";
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = OL;
  ctx.stroke();
  if (o.sweat) {
    ctx.fillStyle = "#bfe8ff";
    for (let i = 0; i < 3; i++) {
      const ph = (o.t * 1.6 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(44 + i * 6, hy - 20 + ph * 50, 5, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function frame(ctx: Ctx, bg: string) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LED_W, LED_H);
}
function bn(s: string) {
  return s.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
}
function label(ctx: Ctx, txt: string, x: number, y: number, size = 30, fill = "#fff", align: CanvasTextAlign = "center", stroke = OL, sw = 0.3) {
  ctx.font = `800 ${size}px "Noto Sans Bengali", sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = size * sw;
  ctx.strokeStyle = stroke;
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(txt, x, y);
}

// ---------- scenes ----------
function sceneIdle(ctx: Ctx, t: number) {
  frame(ctx, "#2b1d63");
  ctx.fillStyle = "#3b2790";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(160 + i * 220, 240, 150 - i * 12, 0, TAU);
    ctx.globalAlpha = 0.5;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const cols = ["#ff5fa2", "#ffd23f", "#4de1c1", "#6f8bff"];
  for (let i = 0; i < 24; i++) {
    const h = 30 + (Math.sin(t * 3.1 + i * 0.7) * 0.5 + 0.5) * 120 + hash(i) * 30;
    ctx.fillStyle = cols[i % 4];
    ctx.fillRect(30 + i * 30, LED_H - 30 - h, 20, h);
  }
  label(ctx, "হাসির রাত", LED_W / 2, 150, 78, "#ffd23f");
  label(ctx, "STAND-UP NIGHT", LED_W / 2, 206, 34, "#fff");
  if (Math.sin(t * 5) > -0.3) {
    ctx.fillStyle = "#e5483c";
    ctx.beginPath();
    ctx.arc(60, 48, 11, 0, TAU);
    ctx.fill();
    label(ctx, "LIVE", 82, 58, 28, "#fff", "left");
  }
}

function sceneSleep(ctx: Ctx, t: number, lt: number) {
  frame(ctx, "#14123a");
  for (let i = 0; i < 40; i++) {
    const tw = Math.sin(t * 2 + i * 1.7) * 0.5 + 0.5;
    ctx.fillStyle = `rgba(255,255,220,${0.3 + tw * 0.7})`;
    ctx.beginPath();
    ctx.arc(hash(i) * LED_W, hash(i + 9) * 250, 1.5 + tw * 2, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.arc(620, 90, 52, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#14123a";
  ctx.beginPath();
  ctx.arc(642, 78, 46, 0, TAU);
  ctx.fill();
  // bed with sleeping friend (breathing)
  const br = Math.sin(t * 1.8) * 3;
  ctx.fillStyle = "#5b3a2a";
  ctx.fillRect(110, 290, 540, 110);
  ctx.fillStyle = "#e8e2f4";
  roundRect(ctx, 130, 250, 150, 70, 22);
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = "#d9a070";
  ctx.beginPath();
  ctx.arc(210, 262, 46, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#24202c";
  ctx.beginPath();
  ctx.arc(210, 248, 46, Math.PI, TAU);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(194, 268, 9, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.arc(228, 268, 9, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = "#e5483c";
  roundRect(ctx, 200, 280 + br, 450, 90, 24);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.stroke();
  // Zzz
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.5 + i / 3) % 1);
    ctx.globalAlpha = 1 - ph;
    label(ctx, "Z", 250 + ph * 60 + i * 12, 220 - ph * 120, 26 + i * 8, "#cfe6ff");
    ctx.globalAlpha = 1;
  }
  // calendar flipping through a week
  const day = Math.min(7, 1 + Math.floor(lt * 2.4));
  ctx.fillStyle = "#fff";
  roundRect(ctx, 520, 160, 190, 100, 12);
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.fillStyle = "#e5483c";
  ctx.fillRect(522, 162, 186, 28);
  label(ctx, "দিন " + ["০", "১", "২", "৩", "৪", "৫", "৬", "৭"][day], 615, 238, 40, "#1a1220", "center", "#fff", 0.1);
}

function pitch(ctx: Ctx, t: number, lt: number) {
  frame(ctx, "#7fd0ff");
  // stadium crowd (donkey heads + arms bobbing)
  ctx.fillStyle = "#3a3d66";
  ctx.fillRect(0, 70, LED_W, 120);
  for (let i = 0; i < 22; i++) {
    const bob = Math.abs(Math.sin(t * 6 + i * 1.3)) * (6 + (lt > 0 ? 0 : 0));
    const cx = 16 + i * 35;
    ctx.fillStyle = i % 2 ? "#8f98ad" : "#a6aec2";
    ctx.beginPath();
    ctx.ellipse(cx, 118 - bob, 13, 15, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - 6, 98 - bob, 4, 13, -0.2, 0, TAU);
    ctx.ellipse(cx + 6, 98 - bob, 4, 13, 0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = ["#e5483c", "#3a6bd8", "#ffd23f"][i % 3];
    ctx.fillRect(cx - 12, 130 - bob * 0.5, 24, 40);
  }
  // pitch stripes
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? "#3fae4f" : "#47bc58";
    ctx.fillRect(0, 190 + i * 30, LED_W, 30);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(380, 190);
  ctx.lineTo(380, LED_H);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(380, 330, 64, 0, TAU);
  ctx.stroke();
  // goal
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 7;
  ctx.strokeRect(700, 230, 70, 120);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(700 + i * 9, 230);
    ctx.lineTo(700 + i * 9, 350);
    ctx.stroke();
  }
}

function sceneFootball(ctx: Ctx, t: number) {
  const lt = t - S.hook4;
  pitch(ctx, t, lt);
  const dive = wordT("esc1", 6);
  const kickT = S.esc2 + 0.28;
  const g = 300;
  // referee (yellow): watches, gets launched by the kick
  let rx = 560;
  let ry = 366;
  let rrot = 0;
  let rFly = false;
  const rt = t - kickT;
  if (rt > 0) {
    rFly = true;
    rx = 560 + 330 * rt;
    ry = 366 - (520 * rt - 0.5 * 1500 * rt * rt);
    rrot = rt * 9;
  }
  const phA = t * 11;
  // players: [x(t), y, jersey, num]
  const blue = "#3a6bd8";
  const red = "#e5483c";
  const baseRun = (x0: number, sp: number, a: number, tt: number) => x0 + Math.sin(tt * sp) * a;
  // diving donkey (blue 10)
  const dv = t - dive;
  const diveX = 300 + (dv > 0 ? Math.min(1, dv / 0.5) * 70 : Math.sin(t * 1.5) * 20);
  let dRot = 0;
  let dAir = 0;
  let dPose: Donkey["pose"] = "run";
  if (dv > 0) {
    const u = clamp(dv / 0.5);
    dAir = Math.sin(u * Math.PI) * 60;
    dRot = (dv < 0.5 ? easeOut(u) : 1) * 1.55 + (dv > 1.1 ? Math.sin((dv - 1.1) * 7) * 0.08 : 0);
    dPose = "lie";
    if (dv > 0.9) dRot = 1.55 + Math.floor((dv - 0.9) * 2) * 0; 
    if (dv > 1.2) dRot = 1.55 + Math.sin((dv - 1.2) * 14) * 0.12;
  }
  const ballX = dv > 0 ? 400 + Math.min(1, dv) * 120 + Math.max(0, dv - 1) * 40 : 380 + Math.sin(t * 2.2) * 150;
  const ballBounce = Math.abs(Math.sin(t * 5.2)) * 70;
  const donks: Donkey[] = [
    { x: baseRun(200, 1.1, 90, t), y: 380, s: 0.56, flip: Math.cos(t * 1.1) >= 0 ? 1 : -1, phase: phA + 1, jersey: red, num: "৭", t, pose: "run", blinkSeed: 2 },
    { x: baseRun(470, 0.9, 120, t + 1), y: 400, s: 0.6, flip: Math.cos((t + 1) * 0.9) >= 0 ? 1 : -1, phase: phA + 2, jersey: red, num: "৯", t, pose: "run", blinkSeed: 3 },
    { x: baseRun(600, 1.3, 60, t + 2), y: 345, s: 0.5, flip: -1, phase: phA + 4, jersey: blue, num: "৩", t, pose: "run", blinkSeed: 4 },
    { x: diveX, y: 392, s: 0.62, flip: 1, phase: phA, jersey: blue, num: "১০", t, pose: dPose, rot: dRot, air: dAir, mouth: dv > 0.4 ? 0.9 * (Math.sin(t * 20) * 0.5 + 0.5) : 0, blinkSeed: 5 },
  ];
  // kicker (red 1) next to referee
  const kk = clamp((t - (kickT - 0.45)) / 0.45);
  donks.push({ x: 470, y: 372, s: 0.7, flip: 1, phase: 0, jersey: "#e5483c", num: "১", t, pose: kk > 0 ? "kick" : "run", kick: kk > 0.9 ? 1 - (t - kickT) * 3 : kk, blinkSeed: 7, mouth: rt > 0 ? 1 : 0 });
  donks.sort((a, b) => a.y - b.y);
  for (const d of donks) drawDonkey(ctx, d);
  // referee
  human(ctx, rx, ry, 0.62, "#ffd23f", { t, hair: "#24202c", mouth: rFly ? 0.9 : 0.1, wide: rFly ? 1 : 0.2, armUp: rFly ? 1 : 0.1, rot: rrot, flip: -1, legs: rFly ? 0 : 0.2 });
  if (rt > -0.02 && rt < 0.3) {
    // impact star + speed lines
    ctx.fillStyle = "#fff6a8";
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 22 : 56;
      const a = (i / 16) * TAU;
      ctx.lineTo(540 + Math.cos(a) * r * (1 + rt * 3), 330 + Math.sin(a) * r * (1 + rt * 3));
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 5;
    ctx.stroke();
    label(ctx, "ঠাস!", 540, 338, 34, "#e5483c");
  }
  // ball (bounces with gravity, rolls)
  const bx = rt > 0 ? ballX + rt * 20 : ballX;
  const by = 400 - (rt > 0 ? 0 : ballBounce);
  ctx.beginPath();
  ctx.arc(bx, by, 17, 0, TAU);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.fillStyle = OL;
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + i * 2.1;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * 7, by + Math.sin(a) * 7, 4, 0, TAU);
    ctx.fill();
  }
  void g;
  if (dv > 0.4 && dv < 2.2) label(ctx, "ফাউল!", 330, 150, 40, "#ffd23f");
}

function sceneClinic(ctx: Ctx, t: number) {
  frame(ctx, "#bfe5da");
  ctx.fillStyle = "#a3d4c6";
  ctx.fillRect(0, 300, LED_W, 128);
  // diploma + window + sign (flickers)
  ctx.fillStyle = "#fff";
  roundRect(ctx, 60, 50, 150, 100, 8);
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 6;
  ctx.stroke();
  label(ctx, "মনোরোগ", 135, 112, 30, "#1a1220", "center", "#fff", 0.1);
  const fl = Math.sin(t * 17) > 0.7 ? 0.4 : 1;
  ctx.globalAlpha = fl;
  label(ctx, "বিশেষজ্ঞ", 600, 80, 42, "#e5483c");
  ctx.globalAlpha = 1;
  // couch with friend
  ctx.fillStyle = "#6c63c9";
  roundRect(ctx, 40, 270, 250, 100, 26);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.stroke();
  human(ctx, 150, 345, 0.62, "#f4b630", { t, hair: "#24202c", mouth: 0.0, wide: 0.1, hairUp: 0 });
  // doctor behind desk
  const sPulse = t - S.esc4;
  const panic = clamp(sPulse / 1.4);
  const dmg = t - S.esc5;
  human(ctx, 520, 372, 0.9, "#ffffff", { t, hair: "#8a8a99", glasses: true, mouth: panic * (0.4 + 0.5 * Math.abs(Math.sin(t * 10))), wide: panic, armUp: panic * (Math.sin(t * 14) * 0.2 + 0.7), shake: panic * 2.4, hairUp: clamp(dmg / 0.5), sweat: panic > 0.3 });
  ctx.fillStyle = "#8b5a3c";
  ctx.fillRect(360, 360, 360, 70);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 6;
  ctx.strokeRect(360, 360, 360, 70);
  // brain scan stamp slams in at "ড্যামেজ"
  if (dmg > 0) {
    const u = clamp(dmg / 0.14);
    const sc = lerp(3, 1, easeOut(u));
    ctx.save();
    ctx.translate(560, 190);
    ctx.rotate(-0.18);
    ctx.scale(sc, sc);
    ctx.globalAlpha = clamp(u * 1.5);
    ctx.fillStyle = "#fff";
    roundRect(ctx, -170, -80, 340, 160, 14);
    ctx.fill();
    ctx.strokeStyle = "#e5483c";
    ctx.lineWidth = 8;
    ctx.stroke();
    // brain with cracks
    ctx.fillStyle = "#f4a3b7";
    ctx.beginPath();
    ctx.ellipse(-80, 0, 62, 50, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-100, -40); ctx.lineTo(-80, -10); ctx.lineTo(-95, 10); ctx.lineTo(-70, 40);
    ctx.stroke();
    label(ctx, "ড্যামেজ", 70, 12, 50, "#e5483c");
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

function scenePrescription(ctx: Ctx, t: number) {
  frame(ctx, "#f3e6c8");
  ctx.fillStyle = "#c79a62";
  ctx.fillRect(0, 300, LED_W, 128);
  const lt = t - S.tw1;
  // pad
  ctx.save();
  ctx.translate(250, 220);
  ctx.rotate(-0.06);
  ctx.fillStyle = "#fff";
  roundRect(ctx, -160, -150, 320, 330, 10);
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = "#6f7be8";
  ctx.fillRect(-160, -150, 320, 40);
  label(ctx, "Rx", -110, -80, 56, "#2a3cc9", "left");
  ctx.strokeStyle = "#2a3cc9";
  ctx.lineWidth = 5;
  const prog = clamp(lt / 1.7);
  for (let i = 0; i < 4; i++) {
    const p = clamp(prog * 4 - i);
    if (p <= 0) continue;
    ctx.beginPath();
    ctx.moveTo(-120, -30 + i * 44);
    for (let k = 0; k <= 24 * p; k++) ctx.lineTo(-120 + k * 9, -30 + i * 44 + Math.sin(k * 1.9 + i) * 9);
    ctx.stroke();
  }
  ctx.restore();
  // pen
  const penX = 130 + prog * 220 + Math.sin(t * 30) * 4;
  ctx.save();
  ctx.translate(penX, 120 + Math.sin(t * 22) * 5);
  ctx.rotate(0.9);
  ctx.fillStyle = "#e5483c";
  roundRect(ctx, -8, -80, 16, 110, 6);
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();
  // pill bottle + pill that drops, bounces (gravity) and rolls
  const bt = t - (S.tw1 + 0.9);
  ctx.save();
  ctx.translate(560, 330);
  ctx.fillStyle = "#ffa733";
  roundRect(ctx, -50, -140, 100, 150, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.fillRect(-46, -100, 92, 66);
  label(ctx, "SLEEP", 0, -66, 24, "#1a1220", "center", "#fff", 0.1);
  label(ctx, "ঘুমের ওষুধ", 0, -40, 20, "#e5483c", "center", "#fff", 0.1);
  ctx.fillStyle = "#fff";
  roundRect(ctx, -40, -170, 80, 34, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (bt > 0) {
    const g = 2400;
    let y = -(0.5 * g * bt * bt) * -1; // falls downward
    let v = g * bt;
    // bounce simulation (closed-form with restitution 0.5)
    let tt = bt;
    let vy = 0;
    let yy = 0;
    const H0 = 150;
    let h = H0;
    let tfall = Math.sqrt((2 * h) / g);
    let rest = 0.5;
    let yoff = 0;
    while (tt > tfall && rest > 0.03) {
      tt -= tfall;
      vy = g * tfall * rest;
      h = (vy * vy) / (2 * g);
      tfall = vy / g;
      rest *= 0.8;
      if (h < 2) break;
      if (tt <= 2 * tfall) {
        const u = tt - tfall;
        yoff = h - 0.5 * g * u * u;
        break;
      } else tt -= 2 * tfall;
    }
    void y; void v; void yy;
    const first = bt < Math.sqrt((2 * H0) / g);
    const pillY = first ? H0 - 0.5 * g * bt * bt : yoff;
    const px = 560 + 40 + bt * 60;
    ctx.save();
    ctx.translate(Math.min(px, 690), 362 - Math.max(0, pillY));
    ctx.rotate(bt * 6);
    ctx.fillStyle = "#e5483c";
    roundRect(ctx, -20, -10, 20, 20, 10);
    ctx.fill();
    ctx.fillStyle = "#fff";
    roundRect(ctx, 0, -10, 20, 20, 10);
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 4;
    roundRect(ctx, -20, -10, 40, 20, 10);
    ctx.stroke();
    ctx.restore();
  }
  const warn = t - S.tw2;
  if (warn > 0) label(ctx, "আজ রাতেই!", 560, 60, 48 + Math.sin(t * 12) * 3, "#e5483c");
}

function sceneFinal(ctx: Ctx, t: number) {
  const lt = t - S.pl1;
  pitch(ctx, t, lt);
  // scoreboard
  ctx.fillStyle = "#14123a";
  roundRect(ctx, 130, 14, 500, 120, 18);
  ctx.fill();
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 6;
  ctx.stroke();
  label(ctx, "ফাইনাল", 380, 52, 38, "#ffd23f");
  label(ctx, "গাধা FC   ২ – ২   গাধা UTD", 380, 98, 30, "#fff");
  const mm = 89 + Math.floor((t * 0.5) % 1 * 0);
  if (Math.sin(t * 6) > -0.4) {
    ctx.fillStyle = "#e5483c";
    ctx.beginPath();
    ctx.arc(660, 30, 10, 0, TAU);
    ctx.fill();
    label(ctx, mm + "'", 700, 40, 28, "#fff");
  }
  // donkeys celebrating / bouncing in front
  const jump = Math.abs(Math.sin(t * 7));
  drawDonkey(ctx, { x: 240, y: 390, s: 0.78, flip: 1, phase: 0, jersey: "#e5483c", num: "১", t, pose: "cheer", air: jump * 26, mouth: 0.6, blinkSeed: 1 });
  drawDonkey(ctx, { x: 520, y: 400, s: 0.7, flip: -1, phase: 0, jersey: "#3a6bd8", num: "৫", t, pose: "cheer", air: Math.abs(Math.sin(t * 6 + 1)) * 20, blinkSeed: 2 });
  // confetti falls with gravity + flutter
  for (let i = 0; i < 40; i++) {
    const sp = 60 + hash(i) * 90;
    const y = ((t * sp + hash(i + 5) * 500) % 560) - 60;
    const x = hash(i + 2) * LED_W + Math.sin(t * 3 + i) * 16;
    ctx.fillStyle = ["#ff5fa2", "#ffd23f", "#4de1c1", "#6f8bff"][i % 4];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 4 + i);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
}

function sceneBet(ctx: Ctx, t: number) {
  const lt = t - S.pl7;
  frame(ctx, "#1d6b4a");
  ctx.fillStyle = "#145239";
  for (let i = 0; i < 8; i++) ctx.fillRect(0, i * 60, LED_W, 30);
  // betting slip
  ctx.save();
  ctx.translate(250, 220 + Math.sin(t * 2) * 4);
  ctx.rotate(-0.07);
  ctx.fillStyle = "#fffdf2";
  roundRect(ctx, -190, -170, 380, 340, 12);
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = "#e5483c";
  ctx.fillRect(-190, -170, 380, 52);
  label(ctx, "বাজির টিকিট", 0, -130, 36, "#fff");
  label(ctx, "ফাইনাল ম্যাচ", 0, -78, 30, "#1a1220", "center", "#fffdf2", 0.12);
  label(ctx, "গাধা নম্বর ১", 0, -30, 36, "#2a3cc9", "center", "#fffdf2", 0.12);
  label(ctx, "সব সেভিংস!", 0, 30, 40, "#e5483c", "center", "#fffdf2", 0.12);
  const amt = Math.floor(clamp(lt / 1.5) * 50000);
  label(ctx, "৳ " + bn(amt.toLocaleString("en-US")), 0, 100, 42, "#1a1220", "center", "#fffdf2", 0.12);
  ctx.restore();
  // stack of money lands with a thud
  const drop = clamp((lt - 0.3) / 0.35);
  for (let i = 0; i < 6; i++) {
    const yy = 370 - i * 16 - (1 - easeOut(drop)) * 260 * (1 - i * 0.05);
    ctx.fillStyle = "#79d68c";
    roundRect(ctx, 460, yy, 140, 38, 6);
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 5;
    ctx.stroke();
    label(ctx, "৳", 530, yy + 28, 26, "#145239", "center", "#79d68c", 0.1);
  }
  // #1 donkey with confident look
  drawDonkey(ctx, { x: 640, y: 330, s: 0.7, flip: -1, phase: 0, jersey: "#e5483c", num: "১", t, pose: "idle", mouth: 0, blinkSeed: 3 });
  // sunglasses slide down
  const sg = clamp((lt - 0.8) / 0.3);
  if (sg > 0) {
    ctx.save();
    ctx.translate(640 - 98 * 0.7 + 8, 330 - 156 * 0.7 - (1 - easeOut(sg)) * 40);
    ctx.fillStyle = "#16121c";
    roundRect(ctx, -22, -6, 50, 22, 8);
    ctx.fill();
    ctx.restore();
  }
  if (drop > 0.95 && lt < 0.8) {
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillRect(0, 0, LED_W, LED_H);
  }
}

export function ledSceneAt(t: number): string {
  if (t < S.hook3) return "idle";
  if (t < S.hook4 - 0.05) return "sleep";
  if (t < S.esc3 - 0.1) return "football";
  if (t < S.tw1 - 0.1) return "clinic";
  if (t < S.pl1 - 0.1) return "rx";
  if (t < S.pl7 - 0.1) return "final";
  return "bet";
}

export function drawLedContent(ctx: Ctx, t: number, bright: number) {
  const sc = ledSceneAt(t);
  ctx.save();
  roundRect(ctx, 0, 0, LED_W, LED_H, 10);
  ctx.clip();
  if (sc === "idle") sceneIdle(ctx, t);
  else if (sc === "sleep") sceneSleep(ctx, t, t - S.hook3);
  else if (sc === "football") sceneFootball(ctx, t);
  else if (sc === "clinic") sceneClinic(ctx, t);
  else if (sc === "rx") scenePrescription(ctx, t);
  else if (sc === "final") sceneFinal(ctx, t);
  else sceneBet(ctx, t);
  // scene change: quick glitch blinds
  const bounds = [S.hook3, S.hook4 - 0.05, S.esc3 - 0.1, S.tw1 - 0.1, S.pl1 - 0.1, S.pl7 - 0.1];
  for (const b of bounds) {
    const d = t - b;
    if (d > -0.02 && d < 0.3) {
      const u = d / 0.3;
      ctx.fillStyle = `rgba(255,255,255,${1 - u})`;
      for (let i = 0; i < 12; i++) {
        if (hash(i + Math.floor(t * 40)) > u) ctx.fillRect(0, i * (LED_H / 12), LED_W, LED_H / 12 - 4);
      }
    }
  }
  // scanlines + subtle flicker (cel-flat)
  ctx.fillStyle = "rgba(0,0,0,0.07)";
  for (let y = 0; y < LED_H; y += 4) ctx.fillRect(0, y, LED_W, 1.5);
  if (bright < 1) {
    ctx.fillStyle = `rgba(10,8,30,${1 - bright})`;
    ctx.fillRect(0, 0, LED_W, LED_H);
  }
  ctx.restore();
  void E; void shade; void rgba; void smooth; void pulse; void ellipse;
}
