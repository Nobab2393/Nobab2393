import { Ctx, clamp, kf, sstep, seg, hash, frac, lerp } from "./util";
import { CS, makeCS, Env, drawChar } from "./rig";
import { HOST, APA, KARMI, EXTRAS } from "./designs";
import { gaitPose, idlePose, sitPose } from "./poses";
import { EmoKey } from "./face";
import { Actor, SS, act, armTo, mixPose, mod, cloud, bird, tree, wheel, FONT, W, popText } from "./stage";
import { cueAt } from "./script";

const PH = 400; // panel height
const GYP = 352, SC = 0.85;
export const S3_ENV: Omit<Env, "t"> = { sdx: 1, k: 0.8, shadowCol: "#b79a73", wind: 1 };
const SIP = [26.2, 29.0, 32.6, 35.4];
const sipW = (t: number) => { let w = 0; for (const s of SIP) w = Math.max(w, kf(t, [[s, 0], [s + 0.55, 1], [s + 1.25, 1], [s + 1.8, 0]])); return w; };

/* ---------------- TOP: Apa at New Market ---------------- */
const Dt = (t: number) => { const a = t - 22; if (a <= 0) return 0; if (a < 1.9) return 180 * a; const b = Math.min(a - 1.9, 0.4); return 342 + 180 * b - (180 * b * b) / 0.8; };
const AX = 330;
const AEMO: EmoKey[] = [[22, "smug", 1], [24.5, "bliss", 0.7, 0.4], [26.8, "bliss", 1, 0.4], [28.6, "bliss", 1.25, 0.3], [31.3, "smug", 1.1, 0.4], [34, "cunning", 0.7, 0.5], [36.5, "bliss", 1, 0.4]];
export function apaCS(t: number): CS {
  const x = AX - 378 + Dt(t);
  const walk = gaitPose("strut", Dt(t) / SC);
  const u = sstep(seg(t, 24.3, 25.2));
  const sit = sitPose(u);
  const idle = idlePose(t, 3);
  let pose = mixPose(walk, t < 24.3 ? idle : sit, sstep(seg(t, 24.0, 24.4)));
  if (t > 24.45) pose = sit;
  const { emo, blink } = act(AEMO, t, 41, "apa", [27.0, 29.2, 31.0, 33.0], [t < 24.3 ? 0.4 : 0, 0]);
  const sw = sipW(t);
  let armN = pose.armN!;
  const rest: [number, number] = [34, -34];
  const hasCup = t > 25.45;
  if (hasCup) {
    armN = armTo(armN, "N", rest, kf(t, [[25.3, 0], [25.7, 1]]));
    armN = armTo(armN, "N", [24, -66], sw);
  }
  const sipping = sw > 0.5;
  const emoUse = sipping ? { ...emo, happy: Math.max(emo.happy, 0.85) } : emo;
  return makeCS({
    ...pose, x, y: GYP, s: SC, face: 1, emo: emoUse, blink: sipping ? Math.max(blink, 0.0) : blink, armN, propN: hasCup ? "cup" : "none", propF: "bag",
    handN: "fist", time: t, headTilt: sipping ? -0.12 : 0, phase: pose.phase ?? 0, headTurn: t > 24.5 ? 0.25 : 0.55,
    lean: (pose.lean ?? 0) + (sipping ? -0.04 : 0),
  });
}
function vendorCS(t: number): CS {
  const idle = idlePose(t, 9);
  const pour = Math.sin(t * 2.4);
  const armN = armTo(idle.armN!, "N", [38, -46 + pour * 6], 1);
  const { emo, blink } = act([[22, "joy", 0.5], [27, "smug", 0.6, 0.5], [34, "joy", 0.6, 0.5]], t, 45);
  return makeCS({ ...idle, x: 470, y: GYP - 12, s: 0.8, face: -1, armN, handN: "open", emo, blink, time: t });
}
const PEDS = [
  { x0: 100, dir: 1, v: 38, e: 0 }, { x0: 700, dir: -1, v: 46, e: 3 }, { x0: 400, dir: 1, v: 30, e: 5 }, { x0: 800, dir: -1, v: 34, e: 1 },
];
function pedCS(i: number, t: number): CS {
  const p = PEDS[i];
  const d = p.v * (t - 22);
  const x = mod(p.x0 + p.dir * d, 1000) - 200;
  const gp = gaitPose(i === 2 ? "sad" : "walk", d / 0.55);
  const phone = i === 1;
  const armN = phone ? { x: 32, y: -64 } : gp.armN!;
  return makeCS({
    ...gp, armN, propN: phone ? "phone" : "none", handN: phone ? "fist" : "relax", x, y: 296 + i * 3, s: 0.55, face: p.dir as 1 | -1,
    emo: act([[22, i === 1 ? "bored" : "neutral"]], t, 60 + i).emo, blink: act([[22, "neutral"]], t, 60 + i).blink, time: t, shadow: true,
  });
}
export function topState(t: number): SS {
  const actors: Actor[] = [
    { key: "apa", d: APA, cs: apaCS(t), z: GYP },
    { key: "vendor", d: EXTRAS[1], cs: vendorCS(t), z: GYP - 12 },
  ];
  PEDS.forEach((p, i) => actors.push({ key: "p" + i, d: EXTRAS[p.e], cs: pedCS(i, t), z: 296 + i }));
  return { actors, env: { ...S3_ENV, t }, camX: 4 * (t - 22), zoom: 1, focus: [270, 200], shake: 0, data: {} };
}

function marketBG(ctx: Ctx, t: number, ss: SS) {
  const cx = ss.camX;
  // golden sky bands
  ["#ffd9a0", "#ffe3b8", "#fff0d2"].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 50, W, 52); });
  ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(60, 70, 30, 0, 7); ctx.fill();
  for (let i = 0; i < 3; i++) cloud(ctx, mod(i * 220 + t * 6 - cx * 0.05, 700) - 120, 40 + i * 24, 0.6, "#fff7e6", "#f7dcb2");
  // far buildings f=.3
  ctx.save(); ctx.translate(-mod(cx * 0.3, 600), 0);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) {
    const bx = k * 600 + i * 150, bh = 150 + hash(i + 3) * 60;
    ctx.fillStyle = ["#e7b88a", "#d9a7a0", "#c9c4a0", "#e3c6a0"][i]; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.fillRect(bx, 250 - bh + 100, 140, bh); ctx.strokeRect(bx, 250 - bh + 100, 140, bh);
    for (let w = 0; w < 6; w++) { ctx.fillStyle = (w + i + Math.floor(t / 3)) % 5 === 0 ? "#ffe27a" : "#6a8fb0"; ctx.fillRect(bx + 14 + (w % 3) * 40, 250 - bh + 118 + Math.floor(w / 3) * 44, 24, 28); }
  }
  ctx.restore();
  // shopfront row f=.6 with flapping awnings + neon
  ctx.save(); ctx.translate(-mod(cx * 0.6, 540), 0);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) {
    const sx = k * 540 + i * 180;
    ctx.fillStyle = ["#f2c14e", "#7ec8b8", "#e8847c"][i]; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.fillRect(sx, 170, 172, 140); ctx.strokeRect(sx, 170, 172, 140);
    ctx.fillStyle = "#3a3042"; ctx.fillRect(sx + 20, 212, 132, 98);
    for (let m = 0; m < 4; m++) { ctx.fillStyle = ["#ff7a8a", "#6fd0ff", "#ffd23f", "#9be07a"][(m + i) % 4]; ctx.fillRect(sx + 28 + m * 31, 224, 22, 40); }
    // striped awning that flaps in the wind
    for (let s = 0; s < 8; s++) {
      const w = Math.sin(t * 4 + s * 0.7 + i) * 2.4;
      ctx.fillStyle = s % 2 ? "#fff" : ["#d6334a", "#2d7dd2", "#2a9d6a"][i]; ctx.beginPath(); ctx.moveTo(sx + s * 22, 196); ctx.lineTo(sx + s * 22 + 22, 196); ctx.lineTo(sx + s * 22 + 24, 214 + w); ctx.lineTo(sx + s * 22 + 2, 214 + w); ctx.fill();
    }
    ctx.strokeStyle = "#1d1530"; ctx.strokeRect(sx, 196, 172, 18);
  }
  // neon sign flicker
  const on = Math.sin(t * 17) > -0.6 || t % 4 > 0.3;
  ctx.fillStyle = "#1d1530"; ctx.fillRect(130, 120, 190, 40);
  ctx.font = `800 26px ${FONT}`; ctx.textAlign = "center"; ctx.fillStyle = on ? "#ff6bd6" : "#6a3a62"; ctx.shadowColor = "#ff6bd6"; ctx.shadowBlur = on ? 14 : 0; ctx.fillText("নিউমার্কেট", 225, 150); ctx.shadowBlur = 0;
  ctx.restore();
  // footpath (action layer)
  ctx.save(); ctx.translate(-cx, 0);
  ctx.fillStyle = "#cdb89a"; ctx.fillRect(cx - 20, 300, W + 40, 120);
  ctx.fillStyle = "#b9a283"; ctx.fillRect(cx - 20, 300, W + 40, 8);
  ctx.strokeStyle = "#b09a7c"; ctx.lineWidth = 2; for (let x = Math.floor(cx / 60) * 60; x < cx + W + 60; x += 60) { ctx.beginPath(); ctx.moveTo(x, 308); ctx.lineTo(x - 30, 420); ctx.stroke(); }
  // fish stall on the left: crate with ice and ilish
  ctx.fillStyle = "#8a5a36"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.fillRect(60, 300, 120, 48); ctx.strokeRect(60, 300, 120, 48);
  ctx.fillStyle = "#e6f6ff"; ctx.fillRect(64, 290, 112, 14);
  for (let f = 0; f < 3; f++) { ctx.fillStyle = "#c9d6e3"; ctx.beginPath(); ctx.ellipse(86 + f * 34, 292, 16, 5, 0.1, 0, 7); ctx.fill(); ctx.stroke(); }
  // tea stall counter, kettle steam, samovar, table fan
  ctx.fillStyle = "#b5733f"; ctx.fillRect(390, 290, 170, 62); ctx.strokeRect(390, 290, 170, 62); ctx.fillStyle = "#e8c06a"; ctx.fillRect(386, 284, 178, 10); ctx.strokeRect(386, 284, 178, 10);
  ctx.fillStyle = "#c9ced9"; ctx.beginPath(); ctx.roundRect(500, 248, 40, 38, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#e0262e"; ctx.fillRect(516, 236, 8, 12);
  for (let s = 0; s < 4; s++) { const p = frac(t * 0.8 + s / 4); ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - p)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(520 + Math.sin(p * 7 + s) * 4, 232 - p * 40); ctx.quadraticCurveTo(528 + p * 20, 214 - p * 40, 524 + p * 26, 196 - p * 44); ctx.stroke(); }
  ctx.fillStyle = "#4a90d9"; ctx.beginPath(); ctx.roundRect(440, 262, 38, 24, 6); ctx.fill(); ctx.strokeStyle = "#1d1530"; ctx.stroke();
  // table fan oscillating
  const osc = Math.sin(t * 0.9) * 0.5; ctx.save(); ctx.translate(410, 268); ctx.rotate(osc * 0.3); ctx.fillStyle = "#e9edf5"; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.fill(); ctx.stroke();
  ctx.rotate(t * 20); ctx.fillStyle = "rgba(60,60,90,.5)"; for (let i = 0; i < 3; i++) { ctx.rotate(2.09); ctx.beginPath(); ctx.ellipse(8, 0, 9, 4, 0, 0, 7); ctx.fill(); } ctx.restore();
  // stool for Apa (supports her seated body)
  const a = ss.actors.find((q) => q.key === "apa")!.cs;
  if (t > 24.0) { const sx = a.x - 12 * SC; ctx.fillStyle = "#6b4a2d"; ctx.fillRect(sx - 24, GYP - 30, 48, 8); ctx.strokeRect(sx - 24, GYP - 30, 48, 8); ctx.fillRect(sx - 20, GYP - 22, 6, 24); ctx.fillRect(sx + 14, GYP - 22, 6, 24); ctx.fillStyle = "rgba(60,30,10,.35)"; ctx.beginPath(); ctx.ellipse(sx + 6, GYP + 3, 40, 5, 0, 0, 7); ctx.fill(); }
  // hanging bulbs swinging
  for (let b = 0; b < 3; b++) { ctx.save(); ctx.translate(380 + b * 70, 120); ctx.rotate(Math.sin(t * 1.7 + b * 1.3) * 0.12); ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 40); ctx.stroke(); ctx.fillStyle = "#ffe27a"; ctx.beginPath(); ctx.arc(0, 46, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "rgba(255,226,122,.25)"; ctx.beginPath(); ctx.arc(0, 46, 22, 0, 7); ctx.fill(); ctx.restore(); }
  // pigeons peck, then scatter when the rickshaw bell rings
  for (let p = 0; p < 3; p++) {
    const sc = t - (27.3 + p * 0.06), bx = 140 + p * 26;
    if (sc < 0) { const pk = Math.max(0, Math.sin(t * 5 + p * 2)); ctx.fillStyle = "#8d8aa0"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(bx, 336 + pk * 2, 8, 6, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(bx + 7, 330 + pk * 6, 3.5, 0, 7); ctx.fill(); ctx.stroke(); }
    else if (sc < 4) bird(ctx, bx - sc * 40, 332 - sc * 90, t + p, 1.2, "#4a4660");
  }
  // rickshaw crosses the far lane twice
  for (const [t0, dir] of [[22.3, 1], [31.0, -1]] as [number, number][]) {
    const a2 = t - t0; if (a2 < 0 || a2 > 7) continue;
    const x = dir > 0 ? -150 + a2 * 120 : 700 - a2 * 120;
    ctx.save(); ctx.translate(x, 300); ctx.scale(dir * 0.55, 0.55); ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4;
    wheel(ctx, -52, -22, 22, x / 12 * dir); wheel(ctx, 44, -22, 22, x / 12 * dir); wheel(ctx, 100, -22, 22, x / 12 * dir);
    ctx.fillStyle = "#2d7dd2"; ctx.beginPath(); ctx.roundRect(56, -70, 76, 34, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.moveTo(58, -70); ctx.quadraticCurveTo(95, -130, 134, -70); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(44, -22); ctx.lineTo(30, -66); ctx.lineTo(0, -52); ctx.lineTo(44, -22); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

/* ---------------- BOTTOM: Kamal at the trauma centre ---------------- */
const KEMO3: EmoKey[] = [[22, "pain", 0.8], [23.3, "sad", 1, 0.5], [24.5, "hopeful", 0.9, 0.5], [26.2, "determined", 0.8, 0.4], [28.2, "pain", 0.8, 0.1], [28.6, "braveSmile", 0.9, 0.4],
  [31.0, "pain", 1, 0.08], [31.4, "determined", 1, 0.3], [34.0, "braveSmile", 1.1, 0.5], [36.4, "braveSmile", 1.3, 0.5]];
const KX = 300;
export function kamalCS(t: number): CS {
  const u = sstep(seg(t, 22.1, 23.3));
  const pose = sitPose(u);
  const { emo, blink } = act(KEMO3, t, 77, "karmi", [28.3, 31.2, 34.2, 36.0], [0.5, 0.7]);
  const typing = t > 24.0;
  const jit = Math.sin(t * 13) * 1.4;
  let armN = pose.armN!;
  if (typing) armN = armTo(armN, "N", [32 + jit * 0.3, -70 + jit], sstep(seg(t, 24.0, 24.6)));
  return makeCS({
    ...pose, x: KX, y: GYP, s: SC, face: 1, emo, blink, armN, propN: typing ? "phone" : "none", handN: "fist", handF: "relax",
    cast: { head: true, armF: true, legF: true }, bruise: true, time: t, headTurn: 0.4, headNod: typing ? 4 : 0,
    slump: t < 24.5 ? 0.6 : 0.15, headTilt: t > 24.5 ? 0.06 : 0.1, shake: t > 31.0 && t < 31.5 ? 1.5 : 0,
    lean: (pose.lean ?? 0) + (t > 24.5 ? 0.06 : 0),
  });
}
const NURSE = { x0: -100, v: 55 };
export function botState(t: number): SS {
  const actors: Actor[] = [{ key: "kamal", d: KARMI, cs: kamalCS(t), z: GYP }];
  const d = NURSE.v * (t - 22);
  const nx = mod(NURSE.x0 + d, 800) - 150;
  actors.push({ key: "nurse", d: { ...EXTRAS[4], shirt: "#f4f6fa", shirtSh: "#c3ccdb", pants: "#7ec8b8", pantsSh: "#5aa292" }, cs: makeCS({ ...gaitPose("walk", d / 0.6), x: nx, y: 300, s: 0.6, face: 1, emo: act([[22, "neutral"]], t, 81).emo, blink: act([[22, "neutral"]], t, 81).blink, time: t }), z: 300 });
  const dd = 28 * (t - 22);
  const px = mod(900 - dd, 1000) - 200;
  actors.push({ key: "patient", d: EXTRAS[2], cs: makeCS({ ...gaitPose("limp", dd / 0.6), x: px, y: 308, s: 0.6, face: -1, cast: { armN: true, legN: true }, emo: act([[22, "pain", 0.6]], t, 83).emo, blink: act([[22, "pain"]], t, 83).blink, time: t }), z: 308 });
  return { actors, env: { ...S3_ENV, t }, camX: 3 * (t - 22), zoom: 1, focus: [270, 200], shake: 0, data: {} };
}

function hospitalBG(ctx: Ctx, t: number, ss: SS) {
  const cx = ss.camX;
  ["#bfe3fb", "#d3eefd", "#e8f7ff"].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 60, W, 62); });
  for (let i = 0; i < 3; i++) cloud(ctx, mod(i * 230 + t * 7 - cx * 0.05, 700) - 120, 30 + i * 26, 0.6, "#ffffff", "#dbeaf5");
  // hospital building f=.5
  ctx.save(); ctx.translate(-cx * 0.5 + 40, 0);
  ctx.fillStyle = "#f2f4f8"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.fillRect(20, 40, 400, 290); ctx.strokeRect(20, 40, 400, 290);
  ctx.fillStyle = "#d7dce8"; ctx.fillRect(20, 40, 400, 18);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
    const wx = 44 + c * 62, wy = 76 + r * 70;
    const lit = (c * 3 + r * 5 + Math.floor(t / 4)) % 4 !== 0;
    ctx.fillStyle = lit ? "#ffe9a0" : "#78a9cf"; ctx.fillRect(wx, wy, 42, 44); ctx.strokeRect(wx, wy, 42, 44);
    if (lit && (c + r) % 2 === 0) { ctx.fillStyle = "#3a3042"; ctx.beginPath(); ctx.arc(wx + 21 + Math.sin(t * 1.3 + c) * 5, wy + 30, 8, 0, 7); ctx.fill(); ctx.fillRect(wx + 13 + Math.sin(t * 1.3 + c) * 5, wy + 36, 16, 8); }
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx + 4, wy + 4); ctx.lineTo(wx + 14, wy + 4); ctx.stroke(); ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4;
    // curtain flutter
    if (c % 2) { ctx.fillStyle = "#ff9ec4"; ctx.beginPath(); ctx.moveTo(wx + 30, wy); ctx.lineTo(wx + 42, wy); ctx.quadraticCurveTo(wx + 44 + Math.sin(t * 2 + c) * 6, wy + 22, wx + 38 + Math.sin(t * 2 + c) * 8, wy + 44); ctx.lineTo(wx + 30, wy + 44); ctx.fill(); }
  }
  // sign + blinking cross
  ctx.fillStyle = "#e0262e"; ctx.fillRect(110, 8, 220, 36); ctx.strokeRect(110, 8, 220, 36); ctx.fillStyle = "#fff"; ctx.font = `800 22px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("ট্রমা সেন্টার", 220, 34);
  const bl = Math.floor(t * 2) % 2; ctx.fillStyle = bl ? "#ff3a3a" : "#8a1a1a"; ctx.fillRect(350, 10, 12, 34); ctx.fillRect(339, 21, 34, 12);
  // sliding automatic door (opens and closes)
  const door = sstep(Math.sin(t * 0.7) * 2 + 0.5);
  ctx.fillStyle = "#2b3a52"; ctx.fillRect(170, 250, 100, 80); ctx.fillStyle = "#9fd8f2"; ctx.fillRect(172 - door * 42, 252, 48, 78); ctx.fillRect(220 + door * 42, 252, 48, 78); ctx.strokeRect(172 - door * 42, 252, 48, 78); ctx.strokeRect(220 + door * 42, 252, 48, 78);
  ctx.restore();
  // ground + hedge + tree + fountain
  ctx.save(); ctx.translate(-cx, 0);
  ctx.fillStyle = "#cfd8c0"; ctx.fillRect(cx - 20, 306, W + 40, 120); ctx.fillStyle = "#bdc8ac"; ctx.fillRect(cx - 20, 306, W + 40, 8);
  ctx.fillStyle = "#4f9a46"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.fillRect(cx - 20, 286, W + 40, 24); for (let x = Math.floor(cx / 30) * 30; x < cx + W + 40; x += 30) { ctx.beginPath(); ctx.arc(x, 288 + Math.sin(t * 2 + x) * 0.8, 15, 3.14, 6.28); ctx.fill(); }
  tree(ctx, 70, 304, 0.8, t, 1, 7, "#6b4a2d", "#4f9a46", "#3d7d38"); tree(ctx, 560, 304, 0.9, t, 1, 9, "#6b4a2d", "#5aa84f", "#3f8338");
  // bench (supports Kamal)
  ctx.fillStyle = "#8a5a36"; ctx.fillRect(KX - 82, GYP - 34, 150, 9); ctx.strokeRect(KX - 82, GYP - 34, 150, 9); ctx.fillRect(KX - 76, GYP - 26, 8, 28); ctx.fillRect(KX + 52, GYP - 26, 8, 28); ctx.fillRect(KX - 82, GYP - 78, 8, 44); ctx.fillStyle = "#a8714a"; ctx.fillRect(KX - 82, GYP - 78, 150, 8); ctx.strokeRect(KX - 82, GYP - 78, 150, 8);
  ctx.fillStyle = "rgba(60,30,10,.3)"; ctx.beginPath(); ctx.ellipse(KX - 6, GYP + 4, 90, 6, 0, 0, 7); ctx.fill();
  // IV drip stand with falling drops
  const ix = KX + 120; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ix, GYP + 2); ctx.lineTo(ix, GYP - 150); ctx.moveTo(ix - 16, GYP + 2); ctx.lineTo(ix + 16, GYP + 2); ctx.moveTo(ix - 14, GYP - 150); ctx.lineTo(ix + 14, GYP - 150); ctx.stroke();
  ctx.fillStyle = "rgba(190,235,255,.9)"; ctx.beginPath(); ctx.roundRect(ix - 12, GYP - 142, 24, 36, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#6fd0ff"; ctx.fillRect(ix - 10, GYP - 120, 20, 12);
  const dp = frac(t * 1.2); ctx.fillStyle = "#6fd0ff"; ctx.beginPath(); ctx.ellipse(ix, GYP - 100 + dp * 34, 2.4, 3.6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#bfe3fb"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ix, GYP - 64); ctx.quadraticCurveTo(ix - 30, GYP - 40, KX + 40, GYP - 60); ctx.stroke();
  // fountain
  ctx.fillStyle = "#b9c6d8"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(470, 322, 44, 11, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(130,200,250,.9)"; ctx.lineWidth = 3;
  for (let j = -2; j <= 2; j++) { ctx.beginPath(); ctx.moveTo(470, 300); ctx.quadraticCurveTo(470 + j * 16, 250 + Math.abs(j) * 6 - Math.sin(t * 5 + j) * 3, 470 + j * 30, 320); ctx.stroke(); }
  for (let r = 0; r < 2; r++) { const p = frac(t * 0.8 + r / 2); ctx.strokeStyle = `rgba(255,255,255,${1 - p})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(470, 322, 10 + p * 34, 3 + p * 8, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
}

function kamalPost(ctx: Ctx, t: number) {
  if (t < 31.0) return;
  const k = sstep(seg(t, 31.0, 31.35));
  ctx.save(); ctx.translate(372, 20); ctx.scale(0.35 + 0.65 * k, 0.35 + 0.65 * k); ctx.globalAlpha = k;
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-190, 0, 330, 134, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#4a90d9"; ctx.beginPath(); ctx.arc(-160, 30, 16, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#1d1530"; ctx.font = `800 16px ${FONT}`; ctx.textAlign = "left"; ctx.fillText("কমল ভাই • এখন 🌐", -135, 26);
  const full = "নেত্রী কিন্তু প্রায় চলেই এসেছে! 🙏";
  const chars = Array.from(full); const n = Math.floor(clamp((t - 31.6) / 3.8) * chars.length);
  ctx.font = `700 20px ${FONT}`; ctx.fillText(chars.slice(0, n).join("") + (t < 35.6 && Math.floor(t * 3) % 2 ? "▍" : ""), -172, 66);
  if (t > 35.6) {
    const likes = Math.floor(2 + (t - 35.6) * 9);
    ctx.font = "700 17px sans-serif"; ctx.fillStyle = "#4a4660"; ctx.fillText(`👍 ${likes}   ❤️ ${Math.floor(likes / 4)}   💬 1`, -172, 108);
    const pop = frac(t * 1.3); ctx.globalAlpha = 1 - pop; ctx.font = "26px sans-serif"; ctx.fillText("👍", 100, 100 - pop * 50);
  }
  ctx.restore();
}

/* ---------------- PIP host miming ---------------- */
const PEMO: EmoKey[] = [[22, "sarcastic", 1], [22.2, "sarcastic", 1], [24.6, "excited", 0.7, 0.3], [25.4, "bliss", 1, 0.4], [28.4, "pain", 0.9, 0.3], [30.5, "bliss", 1, 0.3], [31.3, "pain", 1, 0.3], [34, "sarcastic", 1.1, 0.4], [36.6, "smug", 1.1, 0.4]];
export function pipHostCS(t: number): CS {
  const idle = idlePose(t, 5);
  const { emo, blink } = act(PEMO, t, 99, "pip", [25.4, 28.3, 31.2, 36.5], [0, 0]);
  let armN = idle.armN!, armF = idle.armF!;
  const sh = kf(t, [[22.2, 0], [22.6, 1], [24.8, 1], [25.3, 0]]);
  armN = armTo(armN, "N", [46, -62], sh); armF = armTo(armF, "F", [-46, -62], sh);
  const sip = sipW(t) * kf(t, [[25.3, 0], [25.7, 1]]);
  armN = armTo(armN, "N", [30, -44], kf(t, [[25.3, 0], [25.7, 1]]));
  armN = armTo(armN, "N", [20, -78], sip);
  const w = t * 6;
  armF = armTo(armF, "F", [34 * Math.cos(w), -94 + 26 * Math.sin(w)], kf(t, [[25.9, 0], [26.3, 1], [36.8, 1], [37.3, 0]]));
  return makeCS({
    ...idle, x: 440, y: 556, s: 0.82, face: 1, view: "free", headTurn: 0.1, emo, blink, armN, armF, shades: 1, handF: "fist", handN: "fist",
    propN: t > 25.4 && t < 36.9 ? "ghostcup" : "none", time: t, lean: sip * -0.04,
  });
}

/* ---------------- compose scene 3 ---------------- */
function panel(ctx: Ctx, y0: number, slide: number, draw: () => void) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, PH); ctx.clip(); ctx.translate(slide, y0); draw(); ctx.restore();
}
export interface Step { id: string; ph: number; vol: number }
export function drawScene3(ctx: Ctx, t: number, steps: Step[]) {
  const sT = topState(t), pT = topState(t - 0.07), sB = botState(t), pB = botState(t - 0.07);
  const slideT = -W * (1 - sstep(seg(t, 22.0, 22.3))), slideB = W * (1 - sstep(seg(t, 22.0, 22.3)));
  const drawActorsPanel = (ss: SS, pv: SS) => {
    ctx.save(); ctx.translate(-ss.camX, 0);
    for (const a of [...ss.actors].sort((p, q) => p.z - q.z)) { const p = pv.actors.find((q) => q.key === a.key); drawChar(ctx, a.d, a.cs, ss.env, p?.cs); steps.push({ id: "s3" + a.key, ph: a.cs.phase, vol: a.cs.s > 0.7 ? 1 : 0.35 }); }
    ctx.restore();
  };
  panel(ctx, 0, slideT, () => {
    marketBG(ctx, t, sT); drawActorsPanel(sT, pT);
    // warm golden grade (late afternoon, sun low from the left)
    ctx.fillStyle = "rgba(255,170,60,.08)"; ctx.fillRect(0, 0, W, PH);
    ctx.font = `800 22px ${FONT}`; ctx.textAlign = "left"; ctx.fillStyle = "#ffd23f"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 6; ctx.strokeText("ওপারে — নিউমার্কেট", 14, 36); ctx.fillText("ওপারে — নিউমার্কেট", 14, 36);
    const c = cueAt(t, "apa"); if (c) { const a = sT.actors[0].cs; ctx.save(); ctx.translate(-sT.camX, 0); import_bubble(ctx, c.text, a.x + 10, a.y - 215, a.x + 6, a.y - 172, clamp((t - c.t0) / 0.15)); ctx.restore(); }
  });
  panel(ctx, PH, slideB, () => {
    hospitalBG(ctx, t, sB); drawActorsPanel(sB, pB);
    ctx.fillStyle = "rgba(120,170,230,.06)"; ctx.fillRect(0, 0, W, PH);
    kamalPost(ctx, t);
    ctx.font = `800 22px ${FONT}`; ctx.textAlign = "left"; ctx.fillStyle = "#ffd23f"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 6; ctx.strokeText("এপারে — ট্রমা সেন্টার", 14, 36); ctx.fillText("এপারে — ট্রমা সেন্টার", 14, 36);
    const c = cueAt(t, "karmi"); if (c && t > 22) { const a = sB.actors[0].cs; ctx.save(); ctx.translate(-sB.camX, 0); import_bubble(ctx, c.text, a.x + 10, a.y - 215, a.x + 6, a.y - 172, clamp((t - c.t0) / 0.15)); ctx.restore(); }
  });
  // zig-zag divider
  ctx.fillStyle = "#ffd23f"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, PH - 6);
  for (let x = 0; x <= W; x += 30) ctx.lineTo(x, PH + (x / 30 % 2 ? 6 : -6)); ctx.lineTo(W, PH + 8); ctx.lineTo(0, PH + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  // PIP host (meme cut)
  const pk = sstep(seg(t, 22.1, 22.45)) * (1 - sstep(seg(t, 37.1, 37.45)));
  if (pk > 0.01) {
    const pc = pipHostCS(t), pp = pipHostCS(t - 0.07);
    ctx.save(); ctx.translate(440, PH); ctx.scale(pk, pk); ctx.translate(-440, -PH);
    ctx.beginPath(); ctx.arc(440, PH, 88, 0, 7); ctx.save(); ctx.clip();
    ctx.fillStyle = "#ffe27a"; ctx.fillRect(340, PH - 100, 200, 200);
    ctx.fillStyle = "#ffcf4a"; for (let i = 0; i < 14; i++) { ctx.save(); ctx.translate(440, PH); ctx.rotate(i * 0.449 + t * 0.2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(120, -14); ctx.lineTo(120, 14); ctx.fill(); ctx.restore(); }
    drawChar(ctx, HOST, pc, { ...S3_ENV, t, sdx: 1 }, pp);
    ctx.restore();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(440, PH, 88, 0, 7); ctx.stroke(); ctx.strokeStyle = "#e0262e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(440, PH, 92, 0, 7); ctx.stroke();
    ctx.restore();
    popText(ctx, "রাজু", 360, PH + 80, 20, "#fff", "#1d1530", 6);
  }
  void lerp; void frac; void hash; void APA;
}
import { bubble as import_bubble } from "./stage";
