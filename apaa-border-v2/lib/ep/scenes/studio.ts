import { cel, ell, rrect, poly, capsule, setLight, setSilhouette, flat, outlinedText, INK, Ctx } from "../draw";
import { clamp, frac, hash, lerp, shadeOf, smooth, springStep, wob, rgba } from "../math";
import { Env, actor, drawFan, drawRain, drawSteam, lightning } from "../scenelib";
import { HOST } from "../designs";
import { hostBase, applyCues } from "../gestures";
import { faceFromKeys, faceLife, speakWeight } from "../acting";
import { lipAt } from "../lipsync";
import { drawCharacter } from "../rig";
import type { Runtime } from "../episode";

export const FONT = '"Noto Sans Bengali", "Hind Siliguri", "Nirmala UI", "Noto Sans", sans-serif';

export const HOST_SC = 1.9;
export const HOST_X = 540;
export const HOST_HIP = 1195;

export function hostPoseAt(rt: Runtime) {
  return (t: number) => {
    const base = hostBase(HOST, { x: HOST_X, hipY: HOST_HIP, t, seed: 3, sc: HOST_SC });
    return applyCues({ ...HOST, sc: HOST_SC }, base, rt.cues, t, rt.beats);
  };
}

export function hostFace(rt: Runtime, t: number) {
  const base = faceFromKeys(rt.hostKeys, t);
  const l = rt.lineAt(t);
  const speaking = l && l.speaker === "host";
  const u = l ? (t - l.start) / (l.end - l.start) : 0;
  return faceLife(base, t, 3, {
    blinkExtra: rt.blinkExtra,
    viseme: speaking && l ? lipAt(l.lip, u) : null,
    speak: speaking && l ? speakWeight(t, l.start, l.end) : 0,
    amp: base.red > 0.3 ? 1.2 : 1,
    asym: 0.14,
  });
}

function bulbPos(t: number, T: number) {
  const imp = T >= 0 && t > T ? 0.22 * Math.exp(-(t - T) * 0.9) * Math.sin((t - T) * 5.5) : 0;
  const a = 0.045 * Math.sin(t * 1.25) + imp;
  return { x: 250 + Math.sin(a) * 200, y: Math.cos(a) * 200, a };
}

function bg(ctx: Ctx, env: Env, rt: Runtime, flash: number, T: number) {
  const { t, W } = env;
  // wall + ceiling
  ctx.fillStyle = "#2f2b60";
  ctx.fillRect(0, 0, W, 1300);
  ctx.fillStyle = "rgba(255,255,255,0.045)";
  for (let i = 0; i < 7; i++) ctx.fillRect(i * 190 + 40, 90, 70, 1200);
  ctx.fillStyle = "#1e1a42";
  ctx.fillRect(0, 0, W, 96);
  ctx.fillStyle = "#17143a";
  ctx.fillRect(0, 90, W, 10);
  ctx.fillStyle = "#26214f";
  ctx.fillRect(0, 1010, W, 300);

  // window
  const wx = 50, wy = 360, ww = 330, wh = 460;
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx, wy, ww, wh);
  ctx.clip();
  ctx.fillStyle = flash > 0.3 ? "#c9d4ff" : "#151a3e";
  ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = flash > 0.3 ? "#9aa6e8" : "#1d2552";
  ctx.fillRect(wx, wy + 250, ww, 220);
  // skyline with flickering windows
  for (let i = 0; i < 7; i++) {
    const bx = wx + i * 52 - 10;
    const bh = 120 + hash(i * 3) * 150;
    ctx.fillStyle = flash > 0.3 ? "#6d78b8" : "#0e1230";
    ctx.fillRect(bx, wy + wh - bh, 46, bh);
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 2; c++) {
        const on = hash(i * 17 + r * 5 + c) > 0.45 && !(hash(Math.floor(t * 0.7) + i + r) > 0.97);
        if (on) {
          ctx.fillStyle = "#ffd27a";
          ctx.fillRect(bx + 8 + c * 20, wy + wh - bh + 14 + r * 26, 12, 14);
        }
      }
  }
  // distant traffic lights moving along the street
  for (let k = 0; k < 3; k++) {
    const sp = 70 + k * 40;
    const x = ((t * sp * (k % 2 ? -1 : 1) + k * 130) % (ww + 120) + ww + 120) % (ww + 120) - 60;
    ctx.fillStyle = k % 2 ? "#ff5a5a" : "#fff4b0";
    ctx.beginPath();
    ctx.arc(wx + x, wy + wh - 30 - k * 8, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  drawRain(ctx, t, wx, wy, ww, wh, 0.3, 46, null, "rgba(190,215,255,0.55)");
  // lightning bolt
  if (flash > 0.25) {
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(wx + 230, wy);
    ctx.lineTo(wx + 195, wy + 120);
    ctx.lineTo(wx + 235, wy + 140);
    ctx.lineTo(wx + 175, wy + 290);
    ctx.stroke();
  }
  // drops sliding down glass
  ctx.strokeStyle = "rgba(220,235,255,0.5)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const ph = frac(t * (0.06 + hash(i) * 0.08) + hash(i * 7));
    const x = wx + 20 + hash(i * 11) * (ww - 40);
    const y = wy + ph * wh;
    ctx.beginPath();
    ctx.moveTo(x, y - 20 - hash(i) * 20);
    ctx.lineTo(x + 1, y);
    ctx.stroke();
    ctx.fillStyle = "rgba(220,235,255,0.7)";
    ctx.beginPath();
    ctx.arc(x + 1, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  cel(ctx, (c) => { rrect(c, wx - 12, wy - 12, ww + 24, wh + 24, 6); }, "rgba(0,0,0,0)", null, 12, 0, "#6b4630");
  ctx.strokeStyle = "#6b4630";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy);
  ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.moveTo(wx, wy + wh / 2 - 40);
  ctx.lineTo(wx + ww, wy + wh / 2 - 40);
  ctx.stroke();
  ctx.fillStyle = "#6b4630";
  ctx.fillRect(wx - 24, wy + wh + 10, ww + 48, 18);
  // curtains billow with the same wind as the rain (left -> right)
  const gust = 0.5 + 0.5 * Math.sin(t * 0.8) + 0.4 * Math.sin(t * 2.1);
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? wx - 20 : wx + ww + 20;
    const col = "#c2455b";
    cel(ctx, (c) => {
      c.moveTo(x0, wy - 30);
      c.lineTo(x0 + s * 60, wy - 30);
      for (let y = 0; y <= wh + 60; y += 20) {
        c.lineTo(x0 + s * (60 + 8 * Math.sin(t * 1.8 + y * 0.02 + s)) + gust * (y / wh) * 26, wy - 30 + y);
      }
      c.lineTo(x0 - s * 4, wy + wh + 40);
      c.closePath();
    }, col, shadeOf(col, 0.3), 4, 16);
  }
  // shelf + cat (reacts to thunder)
  ctx.fillStyle = "#5a3a28";
  ctx.fillRect(40, 300, 350, 16);
  ctx.fillStyle = "#3b251a";
  ctx.fillRect(40, 316, 350, 6);
  const startle = T >= 0 && t > T ? Math.exp(-(t - T) * 1.4) : 0;
  const catx = 300;
  const caty = 300;
  ctx.save();
  ctx.translate(catx, caty);
  const arch = 1 + 0.18 * startle;
  ctx.scale(1, arch);
  const tail = Math.sin(t * 2.4) * 0.5 + startle * 0.8;
  cel(ctx, (c) => {
    c.moveTo(24, -4);
    c.quadraticCurveTo(80, -10 + Math.sin(tail) * 30, 70 + tail * 26, -80 - startle * 10);
    c.lineTo(58 + tail * 24, -82);
    c.quadraticCurveTo(52, -34, 20, -22);
    c.closePath();
  }, "#e8963c", "#b96a22", 4.5, 8);
  cel(ctx, (c) => ell(c, 0, -34, 44, 34), "#e8963c", "#b96a22", 5, 12);
  const look = Math.sin(t * 0.6) * 0.5;
  cel(ctx, (c) => ell(c, -14 + look * 4, -84, 30, 27), "#e8963c", "#b96a22", 5, 10);
  for (const s of [-1, 1])
    cel(ctx, (c) => poly(c, [[-14 + s * 14, -100], [-14 + s * 28 + look * 4, -122 + startle * 8], [-14 + s * 4 + look * 4, -106]]), "#e8963c", "#b96a22", 4, 5);
  const blink = frac(t * 0.33) > 0.96 ? 0.2 : 1;
  for (const s of [-1, 1]) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(-14 + s * 11 + look * 4, -86, 7, (startle > 0.2 ? 10 : 7) * blink, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(-14 + s * 11 + look * 7, -86, 3 + (startle > 0.2 ? 0 : 1), 6 * blink, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // crooked picture frame: swings after thunder
  const sw = 0.03 * Math.sin(t * 1.1) + (T >= 0 && t > T ? 0.3 * Math.exp(-(t - T) * 1.1) * Math.sin((t - T) * 6) : 0);
  ctx.save();
  ctx.translate(440, 200);
  ctx.rotate(sw);
  ctx.strokeStyle = "#caa";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-38, 42);
  ctx.moveTo(0, 0);
  ctx.lineTo(38, 42);
  ctx.stroke();
  cel(ctx, (c) => rrect(c, -50, 40, 100, 80, 4), "#e6d3a3", "#b8a373", 6, 8);
  cel(ctx, (c) => rrect(c, -40, 50, 80, 60, 2), "#7aa8d8", "#4f7fb0", 3, 0);
  flat(ctx, (c) => poly(c, [[-40, 110], [-10, 76], [10, 96], [26, 84], [40, 110]]), "#4c8c4f");
  ctx.restore();
  // clock with ticking second hand
  const cx = 560, cy = 200;
  cel(ctx, (c) => ell(c, cx, cy, 54, 54), "#f5efe0", "#cfc6ac", 7, 10, "#3b251a");
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * 42, cy - Math.cos(a) * 42);
    ctx.lineTo(cx + Math.sin(a) * 49, cy - Math.cos(a) * 49);
    ctx.stroke();
  }
  const tick = Math.floor(t) + springStep(frac(t) / 0.25, 30, 14) * 1;
  const sa = (tick * Math.PI) / 30;
  const ma = ((t / 60 + 17) * Math.PI) / 30;
  const ha = ((t / 720 + 8.4) * Math.PI) / 6;
  ctx.lineCap = "round";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(ha) * 26, cy - Math.cos(ha) * 26);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(ma) * 38, cy - Math.cos(ma) * 38);
  ctx.stroke();
  ctx.strokeStyle = "#d12d3a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - Math.sin(sa) * 10, cy + Math.cos(sa) * 10);
  ctx.lineTo(cx + Math.sin(sa) * 44, cy - Math.cos(sa) * 44);
  ctx.stroke();

  // TV: breaking news with moving picture + ticker
  const tx = 650, ty = 250, tw = 380, th = 250;
  const tvFlick = 0.5 + 0.5 * Math.sin(t * 13);
  ctx.fillStyle = rgba("#6fb4ff", 0.07 + 0.04 * tvFlick);
  ctx.beginPath();
  ctx.ellipse(tx + tw / 2, ty + th / 2, tw * 0.75, th * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  cel(ctx, (c) => rrect(c, tx - 14, ty - 14, tw + 28, th + 28, 14), "#17151f", "#0c0b12", 5, 8);
  ctx.save();
  ctx.beginPath();
  ctx.rect(tx, ty, tw, th);
  ctx.clip();
  ctx.fillStyle = "#0e2a55";
  ctx.fillRect(tx, ty, tw, th);
  ctx.fillStyle = "#143a73";
  ctx.fillRect(tx, ty + 110, tw, 80);
  // road + bus driving toward a border gate
  ctx.fillStyle = "#2a2f45";
  ctx.fillRect(tx, ty + 150, tw, 40);
  ctx.fillStyle = "#ffe08a";
  for (let i = 0; i < 8; i++) ctx.fillRect(tx + ((i * 60 - t * 90) % (tw + 60) + tw + 60) % (tw + 60) - 30, ty + 168, 30, 4);
  const bx = tx + ((t * 55) % (tw + 140)) - 90;
  cel(ctx, (c) => rrect(c, bx, ty + 112, 90, 42, 6), "#e8b630", "#b8861d", 4, 8);
  ctx.fillStyle = "#cfe8ff";
  for (let i = 0; i < 4; i++) ctx.fillRect(bx + 8 + i * 20, ty + 120, 14, 14);
  ctx.fillStyle = INK;
  for (const w of [18, 70]) {
    ctx.beginPath();
    ctx.arc(bx + w, ty + 156, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // border barrier
  ctx.fillStyle = "#e8e8e8";
  ctx.fillRect(tx + tw - 70, ty + 118, 8, 40);
  ctx.fillStyle = "#d12d3a";
  ctx.fillRect(tx + tw - 70, ty + 128, 70, 8);
  // red banner
  const bf = frac(t * 1.6) < 0.5 ? 1 : 0.78;
  ctx.fillStyle = rgba("#e2192d", bf);
  ctx.fillRect(tx, ty + 8, tw, 44);
  ctx.fillStyle = "#fff";
  ctx.font = `800 30px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("ব্রেকিং নিউজ", tx + 14, ty + 31);
  ctx.fillStyle = "#e2192d";
  ctx.beginPath();
  ctx.arc(tx + tw - 40, ty + 74, 7 * (0.7 + 0.3 * tvFlick), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText("LIVE", tx + tw - 28, ty + 74);
  // ticker
  ctx.fillStyle = "#0a0a14";
  ctx.fillRect(tx, ty + th - 40, tw, 40);
  ctx.fillStyle = "#ffd23f";
  ctx.font = `700 22px ${FONT}`;
  const msg = "আপা নাকি বর্ডারে?!  ★  সূত্র: ফেসবুক  ★  কামব্যাক আসন্ন?  ★  ";
  const mw = ctx.measureText(msg).width;
  const off = (t * 110) % mw;
  ctx.fillText(msg + msg + msg, tx - off, ty + th - 20);
  // scanlines
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let y = 0; y < th; y += 6) ctx.fillRect(tx, ty + y, tw, 2);
  ctx.restore();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  // neon LIVE sign (flickers)
  const fl = hash(Math.floor(t * 9)) > 0.93 ? 0.35 : 1;
  ctx.save();
  ctx.globalAlpha = fl;
  ctx.shadowColor = "#ff2a6d";
  ctx.shadowBlur = 24;
  ctx.strokeStyle = "#ff4d8d";
  ctx.lineWidth = 7;
  ctx.lineJoin = "round";
  ctx.font = `900 68px ${FONT}`;
  ctx.strokeText("● LIVE", 700, 640);
  ctx.restore();
  // ceiling fan blows the same direction as the rain wind
  drawFan(ctx, 830, 92, t, 150, 13, 1, "#cfc7b4");
  // hanging bulb: pendulum, motivated source of the scene light
  const b = bulbPos(t, T);
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(250, 0);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  const flick = 0.93 + 0.07 * Math.sin(t * 41) * (hash(Math.floor(t * 8)) > 0.8 ? 3 : 1) - flash * 0.4;
  ctx.fillStyle = `rgba(255,214,120,${0.09 * flick})`;
  ctx.beginPath();
  ctx.moveTo(b.x - 10, b.y);
  ctx.lineTo(b.x + 10, b.y);
  ctx.lineTo(b.x + 520, 1250);
  ctx.lineTo(b.x - 380, 1250);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255,214,120,${0.16 * flick})`;
  ctx.beginPath();
  ctx.arc(b.x, b.y + 22, 60, 0, Math.PI * 2);
  ctx.fill();
  cel(ctx, (c) => poly(c, [[b.x - 30, b.y], [b.x + 30, b.y], [b.x + 44, b.y + 20], [b.x - 44, b.y + 20]]), "#2c2c34", "#18181e", 4, 6);
  cel(ctx, (c) => ell(c, b.x, b.y + 30, 16, 18), "#ffe08a", "#f2b84a", 3.5, 6);
}

function deskTop(ctx: Ctx, env: Env, T: number) {
  const { t, W } = env;
  // desk surface (hands rest ON this)
  cel(ctx, (c) => poly(c, [[0, 1185], [W, 1185], [W, 1262], [0, 1262]]), "#9a6a45", "#6f4a2f", 0, 14);
  ctx.fillStyle = "#b98558";
  ctx.fillRect(0, 1185, W, 8);
  ctx.fillStyle = INK;
  ctx.fillRect(0, 1260, W, 5);
  // laptop (back of lid) with glowing logo
  cel(ctx, (c) => poly(c, [[110, 1010], [430, 1010], [450, 1200], [90, 1200]]), "#8c8fa3", "#62657a", 6, 18);
  const g = 0.65 + 0.25 * Math.sin(t * 3);
  ctx.fillStyle = `rgba(120,200,255,${g})`;
  ctx.beginPath();
  ctx.arc(270, 1105, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = `900 34px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("f", 270, 1117);
  ctx.textAlign = "left";
  // mug with rising steam that bends with the fan wind
  cel(ctx, (c) => poly(c, [[852, 1110], [938, 1110], [926, 1210], [864, 1210]]), "#f3ece0", "#cfc4ac", 5, 12);
  cel(ctx, (c) => capsule(c, 940, 1135, 940, 1180, 20, 20), "rgba(0,0,0,0)", null, 6, 0);
  ctx.fillStyle = "#b9763a";
  ctx.fillRect(858, 1118, 74, 10);
  drawSteam(ctx, 895, 1100, t, 0.5, 6, 1.1);
  // plant: leaves sway in fan wind
  cel(ctx, (c) => poly(c, [[980, 1130], [1060, 1130], [1048, 1215], [992, 1215]]), "#c4573a", "#923c27", 5, 12);
  for (let i = 0; i < 5; i++) {
    const a = -1.2 + i * 0.6 + Math.sin(t * 2.2 + i) * 0.08;
    cel(ctx, (c) => {
      c.save();
      c.translate(1020, 1130);
      c.rotate(a);
      c.moveTo(0, 0);
      c.quadraticCurveTo(-22, -70, 0, -130);
      c.quadraticCurveTo(22, -70, 0, 0);
      c.restore();
    }, "#4fa356", "#2f7a3c", 0, 0);
  }
  // desk mic on stand (rattles at thunder)
  const sh = T >= 0 && t > T ? Math.exp(-(t - T) * 4) * Math.sin((t - T) * 60) * 3 : 0;
  ctx.strokeStyle = "#2a2a33";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(770, 1215);
  ctx.lineTo(770 + sh, 1030);
  ctx.stroke();
  cel(ctx, (c) => ell(c, 770, 1218, 40, 10), "#2a2a33", "#18181e", 4, 0);
  cel(ctx, (c) => capsule(c, 770 + sh, 1030, 770 + sh, 984, 20, 20), "#3a3a48", "#22222c", 5, 8);
}

function deskFront(ctx: Ctx, env: Env) {
  const { W, H } = env;
  cel(ctx, (c) => poly(c, [[0, 1262], [W, 1262], [W, H], [0, H]]), "#6a452e", "#49301f", 0, 20);
  ctx.fillStyle = "#4a2f1f";
  ctx.fillRect(0, 1262, W, 34);
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = 3;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 180, 1296);
    ctx.lineTo(i * 180, H);
    ctx.stroke();
  }
  // the punch-in closeup drops this lower third below frame; hide it instead of half-clipping it
  if (env.shot !== "closeup") {
    cel(ctx, (c) => rrect(c, 330, 1318, 420, 64, 12), "#f0d37a", "#c9a74a", 5, 8);
    ctx.fillStyle = INK;
    ctx.font = `800 36px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("ডার্ক কমেডি ডেস্ক", 540, 1362);
    ctx.textAlign = "left";
  }
}

export function drawStudio(env: Env, rt: Runtime) {
  const { ctx, t } = env;
  const T = rt.ev("lightning");
  const flash = lightning(t, T);
  const b = bulbPos(t, T);
  // the scene's ONE motivated light: the swinging bulb → every cel shadow and cast shadow follows it
  setLight(b.x - HOST_X, b.y + 40 - 760);
  bg(ctx, env, rt, flash, T);
  deskTop(ctx, env, T);
  const poseAt = hostPoseAt(rt);
  // host's animated cast shadow on the wall (moves with the bulb)
  const p = poseAt(t);
  const dx = 70 + (b.x - 250) * 0.5;
  ctx.save();
  setSilhouette("rgba(10,6,40,0.3)");
  ctx.translate(dx, -12);
  ctx.translate(HOST_X, HOST_HIP);
  ctx.scale(1.03, 1.0);
  ctx.translate(-HOST_X, -HOST_HIP);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 100, env.W, 1085);
  ctx.clip();
  drawCharacter(ctx, { ...HOST, sc: HOST_SC }, p, hostFace(rt, t), { t, lag: { x: 0, y: 0 } });
  ctx.restore();
  setSilhouette(null);
  ctx.restore();
  // the host
  const mods = { bandageWrap: wrapAmount(rt, t) };
  const hostD = { ...HOST, sc: HOST_SC };
  actor(ctx, hostD, poseAt, hostFace(rt, t), t, { ground: 9999, seed: 3, mods, noContact: true });
  deskFront(ctx, env);
  // grade: cool TV spill + thunder flash
  const tv = 0.035 + 0.02 * Math.sin(t * 13);
  ctx.fillStyle = `rgba(90,150,255,${tv})`;
  ctx.fillRect(0, 0, env.W, env.H);
  // vignette bands
  ctx.fillStyle = "rgba(10,5,40,0.16)";
  ctx.fillRect(0, 0, 40, env.H);
  ctx.fillRect(env.W - 40, 0, 40, env.H);
  if (flash > 0.02) {
    ctx.fillStyle = `rgba(235,240,255,${flash * 0.6})`;
    ctx.fillRect(0, 0, env.W, env.H);
  }
}

/** bandage wraps progressively around host's head during the mime */
export function wrapAmount(rt: Runtime, t: number) {
  const c = rt.cues.find((c) => c.g === "mime");
  if (!c) return 0;
  const u = (t - c.t - 0.5) / Math.max(0.5, c.dur - 0.7);
  return t < c.t ? 0 : clamp(u, 0, 1) * (t < c.t + c.dur + 0.7 ? 1 : 0);
}

void [lerp, smooth, wob, outlinedText];
