import { Ctx, clamp, kf, sstep, seg, hash, frac, lerp } from "./util";
import { CS, makeCS, Env } from "./rig";
import { HOST } from "./designs";
import { gaitPose, idlePose } from "./poses";
import { EmoKey } from "./face";
import { SS, act, armTo, kp, mixPose, ceilingFan, popText, W, H, FONT, mod } from "./stage";

export const STUDIO_ENV: Omit<Env, "t"> = { sdx: 1, k: 0.5, shadowCol: "#9c6a45", wind: 0.35 };
const HS = 1.5, HY = 826, X0 = -24;
const dist = (t: number) => (t < 1.8 ? 180 * t : t < 2.2 ? 324 + 180 * (t - 1.8) - (180 * (t - 1.8) ** 2) / 0.8 : 360);
export const studioCam = (t: number) => 30 * Math.min(t, 2.2);

const EMO: EmoKey[] = [
  [0, "smug"], [2.45, "smug", 1, 0.2], [2.7, "shock", 0.55, 0.12], [3.0, "excited", 0.85, 0.25], [5.0, "sarcastic", 1, 0.3],
  [7.5, "excited", 0.95, 0.3], [8.3, "shock", 1.1, 0.1], [8.95, "excited", 1.15, 0.3], [9.9, "sarcastic", 0.8, 0.35],
  [37.6, "smug", 1, 0.3], [38.9, "smirk", 1, 0.3], [40.3, "sarcastic", 1, 0.3], [41.3, "smug", 1.1, 0.3], [43.0, "smirk", 1.2, 0.5], [44.4, "smug", 1.2, 0.4],
];
const BLINKS = [3.0, 8.9, 10.0, 38.5, 41.0, 43.1, 44.4];

export function hostCS(t: number, who = "host"): CS {
  const x = X0 + dist(t);
  const walk = gaitPose("strut", dist(t) / HS);
  const idle = idlePose(t, 1);
  let pose = mixPose(walk, idle, sstep((t - 2.1) / 0.55));
  if (t > 2.65) pose = idle;
  const gx = kf(t, [[0, 0.6], [2.3, 0.4], [2.7, 0], [3.4, 0], [3.6, 0.9], [4.4, 0.9], [4.7, 0], [5, -0.2]]);
  const { emo, blink } = act(EMO, t, 11, who, BLINKS, [gx, t > 5 && t < 7.5 ? 0.5 : 0]);
  const hasPhone = t > 4.95 && t < 7.7;
  let armN = pose.armN!, armF = pose.armF!;
  // lower the shades
  const wG = kf(t, [[2.05, 0], [2.4, 1], [2.9, 1], [3.25, 0]]);
  armN = armTo(armN, "N", kp(t, [[2.1, 29, 11], [2.45, 20, -92], [2.85, 20, -90], [3.2, 29, 11]]), wG);
  // point at the TV
  armN = armTo(armN, "N", [82, -112], kf(t, [[3.35, 0], [3.65, 1], [4.3, 1], [4.6, 0]]));
  // phone + scrolling
  const jit = Math.sin(t * 11) * 1.6;
  armN = armTo(armN, "N", [30 + jit * 0.3, -74 + jit], kf(t, [[4.7, 0], [5.1, 1], [7.3, 1], [7.7, 0]]));
  armF = armTo(armF, "F", kp(t, [[5.3, -26, -20], [5.8, -52, -62], [6.4, -26, -20], [6.8, -56, -76], [7.4, -26, -20]]), kf(t, [[5.1, 0], [5.4, 1], [7.3, 1], [7.7, 0]]));
  // electric shock: arms out
  const wS = kf(t, [[8.2, 0], [8.3, 1], [8.95, 1], [9.2, 0]]);
  armN = armTo(armN, "N", [60, -62], wS); armF = armTo(armF, "F", [-62, -62], wS);
  armN = armTo(armN, "N", [30, -138], kf(t, [[9.2, 0], [9.5, 1], [9.95, 1], [10.15, 0]]));
  // S4 gestures
  const safe = kf(t, [[38.7, 0], [39.0, 1], [39.9, 1], [40.2, 0]]);
  const flat = Math.sin(t * 5) * 3;
  armN = armTo(armN, "N", [52, -52 + flat], safe); armF = armTo(armF, "F", [-52, -52 - flat], safe);
  const pat = kf(t, [[40.2, 0], [40.5, 1], [41.1, 1], [41.4, 0]]);
  armN = armTo(armN, "N", [17 + Math.sin(t * 14) * 2, -112], pat);
  const shrug = kf(t, [[42.9, 0], [43.3, 1], [45, 1]]);
  armN = armTo(armN, "N", [48, -56], shrug); armF = armTo(armF, "F", [-48, -56], shrug);
  const headTurn = kf(t, [[0, 0.6], [2.1, 0.6], [2.6, 0], [3.35, 0], [3.6, 0.9], [4.4, 0.9], [4.8, 0]]);
  const cs = makeCS({
    ...pose, x, y: HY, s: HS, face: 1, armN, armF, emo, blink,
    handN: hasPhone ? "fist" : t > 3.4 && t < 4.5 ? "point" : "relax", handF: t > 5.2 && t < 7.4 ? "open" : t > 8.2 && t < 9.1 ? "open" : t > 38.8 && t < 40 ? "open" : "relax",
    propN: hasPhone ? "phone" : "none",
    headTurn, headTilt: (pose.headTilt ?? 0) + (t > 41.4 && t < 43 ? Math.sin((t - 41.4) * 9) * 0.11 : 0) + (shrug > 0.5 ? 0.1 : 0),
    shades: kf(t, [[2.4, 0], [2.8, 1]]), time: t,
    shake: t > 8.3 && t < 8.9 ? 3 : 0, hairUp: kf(t, [[8.28, 0], [8.35, 1], [9.0, 1], [9.4, 0]]),
    lean: (pose.lean ?? 0) + kf(t, [[9.2, 0], [9.5, 0.08], [10.15, 0]]) - shrug * 0.04,
  });
  return cs;
}

export function studioState(t: number): SS {
  const camX = studioCam(t);
  const cs = hostCS(t);
  const zoom = t < 10.2 ? 1 + 0.07 * sstep(seg(t, 2.5, 10)) : 1 + 1.0 * sstep(seg(t, 37.6, 44.6));
  const hy = HY - 181 * HS * 0.98;
  return {
    actors: [{ key: "host", d: HOST, cs, z: HY }],
    env: { ...STUDIO_ENV, t },
    camX, zoom, focus: t < 10.2 ? [270, 560] : [cs.x - camX, hy + 30 * sstep(seg(t, 37.6, 44.6))],
    shake: 0, data: {},
  };
}

/* ------------------------- background ------------------------- */
export function drawStudioBG(ctx: Ctx, t: number, ss: SS) {
  const cx = ss.camX;
  const flash = t > 8.28 && t < 8.7 ? 1 : 0;
  // wall layer (f=0.8)
  ctx.save(); ctx.translate(-cx * 0.8 + 53, 0);
  const WX0 = -400;
  ctx.fillStyle = "#f2dcb8"; ctx.fillRect(WX0, 0, 1500, 790);
  ctx.fillStyle = "#ead0a6";
  for (let x = WX0; x < 1100; x += 60) ctx.fillRect(x, 0, 28, 640);
  ctx.fillStyle = "#c58f64"; ctx.fillRect(WX0, 640, 1500, 150);
  ctx.fillStyle = "#a8714a"; ctx.fillRect(WX0, 636, 1500, 8);
  // ambient occlusion where wall meets ceiling / floor
  ctx.fillStyle = "rgba(120,70,40,.18)"; ctx.fillRect(WX0, 0, 1500, 22); ctx.fillRect(WX0, 770, 1500, 22);
  // window
  const wx = 30, wy = 150, ww = 160, wh = 280;
  ctx.fillStyle = flash ? "#ffffff" : "#8fd3ff"; ctx.fillRect(wx, wy, ww, wh);
  ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
  ctx.fillStyle = flash ? "#f0f0ff" : "#c6ecff"; ctx.fillRect(wx, wy + 150, ww, 130);
  const cl = mod(t * 6, 260) - 80; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(wx + cl, wy + 60, 20, 0, 7); ctx.arc(wx + cl + 24, wy + 54, 26, 0, 7); ctx.arc(wx + cl + 48, wy + 62, 18, 0, 7); ctx.fill();
  // tree outside swaying
  ctx.fillStyle = "#4a8a3c"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(wx + 110 + i * 14 + Math.sin(t * 1.6 + i) * 4, wy + 210 - i * 10, 36, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#6a4a2c"; ctx.fillRect(wx + 118, wy + 220, 12, 70);
  // pigeon crossing
  const bx = mod(t * 40, 300) - 60; ctx.strokeStyle = "#35304a"; ctx.lineWidth = 3; const f = Math.sin(t * 16);
  ctx.beginPath(); ctx.moveTo(wx + bx - 9, wy + 100 - 5 * f); ctx.quadraticCurveTo(wx + bx - 4, wy + 94 - 7 * f, wx + bx, wy + 100); ctx.quadraticCurveTo(wx + bx + 4, wy + 94 - 7 * f, wx + bx + 9, wy + 100 - 5 * f); ctx.stroke();
  if (flash) { ctx.strokeStyle = "#ffe84a"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(wx + 90, wy); ctx.lineTo(wx + 70, wy + 80); ctx.lineTo(wx + 100, wy + 90); ctx.lineTo(wx + 60, wy + 190); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = "#6a4326"; ctx.lineWidth = 10; ctx.strokeRect(wx, wy, ww, wh);
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
  // curtains billow with the fan breeze
  for (const s of [-1, 1]) {
    const bx0 = s < 0 ? wx - 10 : wx + ww + 10, bill = (Math.sin(t * 1.7 + s) * 0.5 + 0.7) * 14;
    ctx.fillStyle = "#d7435d"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx0 - s * 2, wy - 14); ctx.lineTo(bx0 + s * 40, wy - 14);
    ctx.quadraticCurveTo(bx0 + s * (46 + bill), wy + 140, bx0 + s * (34 + bill * 1.4), wy + wh + 40);
    ctx.lineTo(bx0 - s * 4, wy + wh + 40); ctx.quadraticCurveTo(bx0 + s * 8, wy + 140, bx0 - s * 2, wy - 14); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#9c2a40"; ctx.lineWidth = 2.4; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(bx0 + s * i * 9, wy); ctx.quadraticCurveTo(bx0 + s * (i * 10 + bill * 0.5), wy + 150, bx0 + s * (i * 8 + bill), wy + wh + 30); ctx.stroke(); }
  }
  ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx - 30, wy - 16); ctx.lineTo(wx + ww + 30, wy - 16); ctx.stroke();
  // TV
  const tvx = 318, tvy = 140, tvw = 190, tvh = 130;
  ctx.fillStyle = "#1d1c28"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(tvx - 8, tvy - 8, tvw + 16, tvh + 16, 10); ctx.fill(); ctx.stroke();
  const fl = 0.85 + 0.15 * Math.sin(t * 31);
  ctx.save(); ctx.beginPath(); ctx.rect(tvx, tvy, tvw, tvh); ctx.clip();
  ctx.fillStyle = flash ? "#fff" : "#16356b"; ctx.fillRect(tvx, tvy, tvw, tvh);
  ctx.fillStyle = "#2c6fd0"; ctx.beginPath(); ctx.ellipse(tvx + 100, tvy + 56, 54, 32, 0.2, 0, 7); ctx.fill();
  ctx.fillStyle = "#e23b3b"; const pr = 6 + 4 * Math.abs(Math.sin(t * 4)); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(tvx + 120, tvy + 58, pr + 8, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(tvx + 120, tvy + 58, pr, 0, 7); ctx.fill();
  ctx.fillStyle = "#e0262e"; ctx.fillRect(tvx, tvy + 84, tvw, 22); ctx.fillStyle = "#fff"; ctx.font = `800 15px ${FONT}`; ctx.textAlign = "left"; ctx.fillText("ব্রেকিং নিউজ  BREAKING", tvx + 8, tvy + 100);
  ctx.fillStyle = "#ffd23f"; ctx.fillRect(tvx, tvy + 106, tvw, 24); ctx.fillStyle = "#1d1530"; ctx.font = `700 14px ${FONT}`;
  ctx.fillText("আপা কি বর্ডারে? ◆ সবাই বলছে আসছে ◆ কামব্যাক হবে? ◆", tvx - mod(t * 60, 330) + 190, tvy + 123);
  ctx.fillStyle = `rgba(255,255,255,${0.06 * fl})`; for (let y = 0; y < tvh; y += 4) ctx.fillRect(tvx, tvy + y, tvw, 1.5);
  ctx.restore();
  // TV glow (cool practical light)
  const g = ctx.createRadialGradient(tvx + 95, tvy + 65, 20, tvx + 95, tvy + 65, 210); g.addColorStop(0, `rgba(90,150,255,${0.18 * fl})`); g.addColorStop(1, "rgba(90,150,255,0)");
  ctx.fillStyle = g; ctx.fillRect(tvx - 130, tvy - 140, 450, 420);
  // wall clock
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(262, 96, 30, 0, 7); ctx.fill(); ctx.stroke();
  const sec = Math.floor(t) + sstep(frac(t) * 4) * 1; // ticking hand
  ctx.lineCap = "round"; ctx.lineWidth = 3;
  const ang = (a: number, l: number, w: number, c: string) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(262, 96); ctx.lineTo(262 + Math.sin(a) * l, 96 - Math.cos(a) * l); ctx.stroke(); };
  ang(t / 60 * 6.283 * 0.2 + 1, 15, 4, "#1d1530"); ang(t / 60 * 6.283 + 2, 22, 3, "#1d1530"); ang((sec / 60) * 6.283, 24, 1.8, "#e0262e");
  // wall calendar swinging in the fan wind
  ctx.save(); ctx.translate(228, 190); ctx.rotate(Math.sin(t * 2.1) * 0.05); ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.fillRect(-18, 0, 36, 44); ctx.strokeRect(-18, 0, 36, 44); ctx.fillStyle = "#e0262e"; ctx.fillRect(-18, 0, 36, 12); ctx.restore();
  // ceiling fan + tube light
  ctx.restore();
  ctx.save(); ctx.translate(-cx * 0.9 + 59, 0);
  const tube = 0.8 + 0.2 * Math.sin(t * 40) * (Math.sin(t * 3.1) > 0.8 ? 1 : 0.1);
  ctx.fillStyle = "#1d1530"; ctx.fillRect(110, 8, 200, 14); ctx.fillStyle = `rgba(255,252,220,${tube})`; ctx.fillRect(114, 12, 192, 6);
  ceilingFan(ctx, 400, 48, t, 9);
  ctx.restore();
  // floor (action layer f=1.0)
  ctx.save(); ctx.translate(-cx + 66, 0);
  ctx.fillStyle = "#b8794a"; ctx.fillRect(-400, 790, 1500, 200);
  ctx.strokeStyle = "#9a6038"; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const y = 800 + i * i * 4 + i * 12; ctx.beginPath(); ctx.moveTo(-400, y); ctx.lineTo(1100, y); ctx.stroke(); }
  ctx.fillStyle = "#7a4a2d"; for (let x = -400; x < 1100; x += 110) { ctx.fillRect(x + mod(0, 1), 790, 3, 170); }
  // rug
  ctx.fillStyle = "#3a8f86"; ctx.beginPath(); ctx.ellipse(270, 880, 230, 50, 0, 0, 7); ctx.fill(); ctx.strokeStyle = "#f3c845"; ctx.lineWidth = 4; ctx.stroke();
  // window light shaft falling to the right (main light = window, from left)
  ctx.fillStyle = flash ? "rgba(255,255,255,.35)" : "rgba(255,244,190,.14)";
  ctx.beginPath(); ctx.moveTo(30, 790); ctx.lineTo(190, 790); ctx.lineTo(520, 960); ctx.lineTo(250, 960); ctx.closePath(); ctx.fill();
  // sofa
  ctx.fillStyle = "#6c4aa8"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-30, 690, 210, 100, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#53378a"; ctx.beginPath(); ctx.roundRect(-14, 745, 180, 45, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(20,10,40,.28)"; ctx.beginPath(); ctx.ellipse(75, 796, 120, 8, 0, 0, 7); ctx.fill();
  // side table + laptop + phone
  ctx.fillStyle = "#8a5a36"; ctx.beginPath(); ctx.roundRect(398, 730, 130, 14, 4); ctx.fill(); ctx.stroke(); ctx.fillRect(410, 744, 10, 52); ctx.fillRect(504, 744, 10, 52);
  ctx.fillStyle = "rgba(20,10,40,.3)"; ctx.beginPath(); ctx.ellipse(466, 798, 70, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#2a2d3c"; ctx.beginPath(); ctx.roundRect(420, 664, 74, 56, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e9f4ff"; ctx.fillRect(425, 669, 64, 46);
  const nots = Math.floor(clamp((t - 5.2) * 2.2, 0, 8));
  for (let i = 0; i < Math.min(nots, 4); i++) { ctx.fillStyle = i % 2 ? "#ff7a8a" : "#4a90d9"; ctx.fillRect(429, 673 + i * 10, 40 + hash(i) * 14, 6); }
  ctx.fillStyle = "#c9ced9"; ctx.beginPath(); ctx.moveTo(414, 722); ctx.lineTo(500, 722); ctx.lineTo(508, 730); ctx.lineTo(406, 730); ctx.closePath(); ctx.fill(); ctx.stroke();
  const buzz = t > 5.0 && t < 5.9 ? Math.sin(t * 90) * 2 : 0;
  ctx.fillStyle = "#222"; ctx.beginPath(); ctx.roundRect(505 + buzz, 718, 14, 12, 2); ctx.fill(); ctx.stroke();
  if (buzz) { ctx.fillStyle = "#6fd0ff"; ctx.fillRect(507 + buzz, 720, 10, 8); }
  // floating notification icons (online revolutionaries)
  for (let i = 0; i < nots; i++) {
    const age = t - (5.2 + i / 2.2); const p = clamp(age / 2.2); if (p >= 1) continue;
    const ico = ["🔥", "👍", "😡", "💪", "🚩", "❤️", "🔥", "✊"][i % 8];
    ctx.save(); ctx.globalAlpha = 1 - p * p; ctx.font = "30px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(ico, 460 + Math.sin(i * 2 + p * 5) * 18, 650 - p * 150 - Math.sin(p * 3) * 10); ctx.restore();
  }
  ctx.restore();
}

export function drawStudioFG(ctx: Ctx, t: number, ss: SS) {
  const cx = ss.camX;
  // dust motes floating in the window light
  ctx.fillStyle = "rgba(255,248,210,.55)";
  for (let i = 0; i < 16; i++) {
    const x = mod(80 + hash(i) * 300 + t * (6 + hash(i + 4) * 8) - cx * 1.1, 560) - 10, y = mod(300 + hash(i + 2) * 480 + Math.sin(t + i) * 12 - t * 4, 700) + 140;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + hash(i + 8) * 1.4, 0, 7); ctx.fill();
  }
  // foreground plant (f=1.35) swaying in fan breeze
  ctx.save(); ctx.translate(-cx * 1.35 + 90, 0);
  ctx.fillStyle = "#c2552f"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-40, 830); ctx.lineTo(50, 830); ctx.lineTo(38, 960); ctx.lineTo(-28, 960); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = -1.2 + i * 0.4 + Math.sin(t * 1.9 + i) * 0.07;
    ctx.save(); ctx.translate(5, 832); ctx.rotate(a); ctx.fillStyle = i % 2 ? "#3d9a4c" : "#2f7f3d"; ctx.beginPath(); ctx.ellipse(0, -62, 15, 66, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  // hanging bulb cord (f=1.5) swinging
  ctx.save(); ctx.translate(-cx * 1.5 + 100 + 480, 0); ctx.rotate(Math.sin(t * 1.5) * 0.04);
  ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 120); ctx.stroke();
  ctx.fillStyle = "#ffe27a"; ctx.beginPath(); ctx.arc(0, 130, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
}
void lerp; void H; void W; void popText;
