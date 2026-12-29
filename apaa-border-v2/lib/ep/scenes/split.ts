import { cel, ell, poly, rrect, capsule, setLight, INK, Ctx, contactShadow, outlinedText } from "../draw";
import { clamp, frac, hash, lerp, shadeOf, smooth, wob, easeOut } from "../math";
import { Env, actor, drawBirds, drawClouds, drawFan, drawRain, drawSteam, drawWheel, drawCat, toLocal } from "../scenelib";
import { APA, WORKER, WARDBOY, VENDOR, CHAIWALA, PULLER, extra, Design } from "../designs";
import { basePose, Pose, arm, solve, toWorld } from "../rig";
import { walkerPose, WalkSeg, GAITS, stepTimes, plantFeet, idlePose } from "../locomotion";
import { reach, headPt } from "../gestures";
import { faceFromKeys, faceLife, ExprKey } from "../acting";
import { lipAt } from "../lipsync";
import { FONT } from "./studio";
import type { Runtime } from "../episode";

const MG = 905; // Apa's ground in the market half
const ad: Design = { ...APA, sc: 1.1 };
export const apaSegs: WalkSeg[] = [
  { id: "a1", t0: 23.3, t1: 24.5, x0: -20, x1: 215, gait: "proud" },
  { id: "a2", t0: 25.5, t1: 27.1, x0: 215, x1: 690, gait: "proud" },
];
const pedD = [extra(5, { sc: 0.92 }), extra(8, { sc: 0.85 }), extra(11, { sc: 0.9 })];
const pedSegs: WalkSeg[][] = [
  [{ t0: 22.5, t1: 40, x0: -500, x1: 1900, gait: "walk" }],
  [{ t0: 22.5, t1: 40, x0: 1700, x1: -700, gait: "walk" }],
  [{ t0: 22.5, t1: 40, x0: -150, x1: 1600, gait: "walk" }],
];
export function splitFootsteps(): number[] {
  const out: number[] = [];
  for (const s of apaSegs) out.push(...stepTimes(s, GAITS.proud));
  return out;
}

function drawRickshaw(ctx: Ctx, t: number, x: number, ground: number, dir: 1 | -1, v: number, s: number, seed: number) {
  const rot = (x / (30 * s)) * 1;
  ctx.save();
  ctx.translate(x, ground);
  ctx.scale(dir * s, s);
  contactShadow(ctx, -20, 2, 120, 0.25, 0.1);
  const bump = Math.sin(t * 14 + seed) * 1.2;
  ctx.translate(0, bump);
  // cart + hood
  cel(ctx, (c) => rrect(c, -130, -92, 110, 46, 8), "#e0b432", "#b4871a", 5, 10);
  cel(ctx, (c) => { c.moveTo(-135, -92); c.quadraticCurveTo(-120, -190, -45, -176); c.lineTo(-20, -92); c.closePath(); }, seed % 2 ? "#d8473b" : "#3a8fc4", seed % 2 ? "#a3312a" : "#276b97", 5, 12);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.arc(-70, -130, 10, 0, Math.PI * 2);
  ctx.fill();
  // frame
  ctx.strokeStyle = "#2b2b36";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-20, -46);
  ctx.lineTo(14, -44);
  ctx.lineTo(6, -80);
  ctx.moveTo(14, -44);
  ctx.lineTo(66, -30);
  ctx.lineTo(60, -86);
  ctx.moveTo(66, -30);
  ctx.lineTo(70, -26);
  ctx.stroke();
  drawWheel(ctx, -66, -30, 30, rot * dir * 1);
  drawWheel(ctx, 68, -26, 26, rot * dir * 1.15);
  ctx.restore();
  // puller: really pedals (feet follow a circle on the pedals), arms on the handlebar
  const pd: Design = { ...PULLER, sc: 0.6 * s };
  const poseAt = (tt: number): Pose => {
    const xx = x + dir * v * (tt - t);
    const p = basePose();
    p.view = "side";
    p.facing = dir;
    p.hx = xx + dir * 14 * s;
    p.hy = ground - 100 * s + Math.sin(tt * 14 + seed) * 1.2;
    p.lean = 0.28;
    p.turn = 0.4;
    p.headTilt = -0.2;
    const th = (xx / (30 * s)) * 1.2 * dir;
    const cx = xx + dir * 22 * s;
    const cy = ground - 36 * s;
    const R = 20 * s;
    plantFeet(pd, p, { x: cx + Math.cos(th) * R * dir, y: cy + Math.sin(th) * R }, { x: cx - Math.cos(th) * R * dir, y: cy - Math.sin(th) * R }, 0.1, 0.1);
    const bar = { x: xx + dir * 60 * s, y: ground - 86 * s };
    p.near = reach(pd, p, true, toLocal(pd, p, bar), 1, "fist");
    p.far = reach(pd, p, false, toLocal(pd, p, { x: bar.x, y: bar.y + 4 }), 1, "fist");
    return p;
  };
  const f = faceLife(faceFromKeys([{ t: 0, emo: seed % 2 ? "tired" : "determined", k: 4 }], t), t, 70 + seed, {});
  actor(ctx, pd, poseAt, f, t, { ground, seed, noContact: true });
}

function counterFish(ctx: Ctx, t: number, x: number, g: number) {
  cel(ctx, (c) => rrect(c, x, g - 120, 400, 120, 8), "#2e7fb5", "#1f5c85", 6, 14);
  cel(ctx, (c) => rrect(c, x - 10, g - 134, 420, 24, 6), "#d9b27a", "#a98650", 5, 8);
  // ice tray with hilsa that twitch
  cel(ctx, (c) => rrect(c, x + 20, g - 168, 250, 40, 10), "#dff3fb", "#a9d3e6", 5, 8);
  for (let i = 0; i < 4; i++) {
    const tw = Math.sin(t * 6 + i * 2) * (i % 2 ? 2 : 4);
    ctx.save();
    ctx.translate(x + 70 + i * 55, g - 150);
    ctx.rotate(-0.1 + tw * 0.01);
    ctx.scale(0.4, 0.4);
    cel(ctx, (c) => { c.moveTo(-70, 0); c.bezierCurveTo(-40, -34, 30, -34, 60, -4); c.lineTo(82, -26); c.lineTo(82, 26); c.lineTo(60, 4); c.bezierCurveTo(30, 34, -40, 34, -70, 0); c.closePath(); }, "#cfd9e6", "#8fa2bb", 6, 10);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-52, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // hanging scale swings
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 3;
  const sw = Math.sin(t * 1.7) * 0.08;
  ctx.save();
  ctx.translate(x + 330, g - 360);
  ctx.rotate(sw);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 90);
  ctx.stroke();
  cel(ctx, (c) => ell(c, 0, 110, 38, 20), "#c8c8cf", "#9a9aa6", 4, 6);
  ctx.restore();
  cel(ctx, (c) => rrect(c, x + 20, g - 98, 250, 56, 10), "#fff2b8", "#d8c36e", 4, 6);
  ctx.fillStyle = INK;
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText("ইলিশ ২৫০০/কেজি", x + 36, g - 60);
}
function counterTea(ctx: Ctx, t: number, x: number, g: number) {
  cel(ctx, (c) => rrect(c, x, g - 120, 300, 120, 8), "#b3472f", "#82301f", 6, 14);
  cel(ctx, (c) => rrect(c, x - 10, g - 134, 320, 24, 6), "#d9b27a", "#a98650", 5, 8);
  cel(ctx, (c) => rrect(c, x + 30, g - 190, 80, 56, 8), "#9aa0ad", "#6d7280", 5, 8);
  cel(ctx, (c) => poly(c, [[x + 110, g - 180], [x + 160, g - 180], [x + 150, g - 140], [x + 120, g - 140]]), "#ddd", "#aaa", 4, 6);
  ctx.fillStyle = "#ff9a2e";
  for (let i = 0; i < 3; i++) {
    const fh = 14 + Math.sin(t * 17 + i * 2) * 6;
    ctx.beginPath();
    ctx.ellipse(x + 50 + i * 20, g - 134, 7, fh, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSteam(ctx, x + 70, g - 196, t, 0.6, 5, 1.1);
  cel(ctx, (c) => rrect(c, x + 160, g - 98, 120, 54, 8), "#fff2b8", "#d8c36e", 4, 6);
  ctx.fillStyle = INK;
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText("দুধ-চা ১০৳", x + 168, g - 60);
}

function marketBG(env: Env, rt: Runtime) {
  const { ctx, t, W } = env;
  ctx.fillStyle = "#8fd2ff";
  ctx.fillRect(0, 0, W, 200);
  ctx.fillStyle = "#b9e4ff";
  ctx.fillRect(0, 120, W, 100);
  drawClouds(ctx, t, W, 40, 12, 3, "rgba(255,255,255,0.9)", 4, 0.6);
  drawBirds(ctx, t, W, 70, 4, 55, -1, 0.9);
  // far buildings with laundry flapping in the wind
  const cols = ["#e9b4a6", "#f2d38a", "#a7d3c5", "#c7b1e0", "#9fc3ea", "#f1b27d", "#c8d99a"];
  for (let i = 0; i < 7; i++) {
    const x = i * 160 - 20;
    const h = 220 + hash(i * 5) * 120;
    cel(ctx, (c) => rrect(c, x, 440 - h, 156, h, 2), cols[i], shadeOf(cols[i], 0.25), 4, 18);
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 2; k++) {
        cel(ctx, (c) => rrect(c, x + 22 + k * 64, 440 - h + 24 + r * 74, 42, 52, 3), "#4a6a86", "#33495f", 3, 6);
      }
    // laundry line
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 4, 440 - h + 80);
    ctx.lineTo(x + 152, 440 - h + 86);
    ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const sw = Math.sin(t * 3 + i + k) * 5 + 4;
      ctx.fillStyle = ["#fff", "#e0466a", "#3a8fc4"][(i + k) % 3];
      ctx.beginPath();
      ctx.moveTo(x + 24 + k * 44, 440 - h + 82);
      ctx.lineTo(x + 46 + k * 44, 440 - h + 82);
      ctx.lineTo(x + 46 + k * 44 + sw, 440 - h + 126);
      ctx.lineTo(x + 26 + k * 44 + sw, 440 - h + 122);
      ctx.fill();
    }
  }
  // market arch sign
  cel(ctx, (c) => rrect(c, 300, 170, 480, 80, 14), "#d12d3a", "#98202c", 6, 12);
  ctx.fillStyle = "#fff";
  ctx.font = `900 56px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("নিউমার্কেট", 540, 230);
  ctx.textAlign = "left";
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(320, 170);
  ctx.lineTo(300, 130);
  ctx.moveTo(760, 170);
  ctx.lineTo(780, 130);
  ctx.stroke();
  // shopfronts: striped awnings sway, shop fans spin, a shutter rolls up & down
  for (let i = 0; i < 6; i++) {
    const x = i * 184 - 10;
    cel(ctx, (c) => rrect(c, x, 440, 176, 190, 2), "#2b2438", "#1a1524", 4, 0);
    drawFan(ctx, x + 88, 470, t + i, 46, 10 + i, 0, "#cfc7b4", 8);
    const sh = i === 2 ? 110 * (0.5 + 0.5 * Math.sin(t * 0.5)) : 0;
    if (i === 2) {
      cel(ctx, (c) => rrect(c, x + 4, 442, 168, 40 + sh, 2), "#9aa0ad", "#6d7280", 3, 6);
    }
    const aw = Math.sin(t * 2 + i) * 4;
    cel(ctx, (c) => poly(c, [[x - 6, 440], [x + 182, 440], [x + 190 + aw, 500], [x - 14 + aw, 500]]), i % 2 ? "#e0466a" : "#2e86ab", i % 2 ? "#a53350" : "#1f6485", 5, 10);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let k = 0; k < 4; k++) ctx.fillRect(x + 10 + k * 44, 440, 22, 56);
    // goods hang & sway
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = "#444";
      ctx.lineWidth = 2;
      const sx = x + 30 + k * 56;
      const swg = Math.sin(t * 2.5 + i * 2 + k) * 5;
      ctx.beginPath();
      ctx.moveTo(sx, 500);
      ctx.lineTo(sx + swg, 540);
      ctx.stroke();
      cel(ctx, (c) => ell(c, sx + swg, 552, 12, 14), ["#f2b632", "#d8473b", "#6a994e"][(i + k) % 3], "#0003", 3, 0);
    }
  }
  // road with far traffic (wheels spin, riders pedal, bells)
  ctx.fillStyle = "#757889";
  ctx.fillRect(0, 630, W, 110);
  ctx.fillStyle = "#f3e6a0";
  for (let i = 0; i < 10; i++) ctx.fillRect(i * 130 + 10, 688, 60, 7);
  const v1 = 120;
  const x1 = ((t * v1 + 100) % (W + 500)) - 250;
  const v2 = 95;
  const x2 = W + 250 - ((t * v2 + 600) % (W + 500));
  drawRickshaw(ctx, t, x2, 700, -1, v2, 0.62, 1);
  drawRickshaw(ctx, t, x1, 718, 1, v1, 0.66, 2);
  // pavement
  ctx.fillStyle = "#dccaa9";
  ctx.fillRect(0, 740, W, 220);
  ctx.strokeStyle = "rgba(120,90,50,0.25)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 90, 740);
    ctx.lineTo(i * 90 - 60 + i * 0, 960);
    ctx.stroke();
  }
  void rt;
}

function marketAction(env: Env, rt: Runtime) {
  const { ctx, t } = env;
  const T = t;
  // vendor (behind fish counter) & chaiwala (behind tea counter): fully acted
  const vd: Design = { ...VENDOR, sc: 1.1 };
  const cd: Design = { ...CHAIWALA, sc: 1.1 };
  const vp = (tt: number): Pose => {
    const p = idlePose(vd, { x: 390, ground: 810, facing: -1, t: tt, seed: 4, view: "side", stance: 14 });
    const show = smooth((tt - 24.2) / 0.3) * (1 - smooth((tt - 25.55) / 0.3));
    if (show > 0) {
      p.near = { sh: lerp(0.3, 1.5, show), el: lerp(0.4, 0.5, show), hand: "fist", prop: { name: "hilsa", rot: -Math.PI / 2 + 0.4 * Math.sin(tt * 6) * 0.2 } };
    } else {
      const chop = Math.sin(tt * 7) * 0.2;
      p.near = arm(0.7 + chop, 1.1, "fist");
    }
    p.far = tt > 25.0 && tt < 25.9 ? { sh: 1.4, el: 0.3, hand: "open", prop: tt > 25.45 ? { name: "bag" } : undefined } : arm(0.5, 0.9, "open");
    p.turn = 0.5;
    return p;
  };
  const vf = faceLife(faceFromKeys([{ t: 0, emo: "grin", k: 5 }, { t: 24.2, emo: "excited", k: 7, tr: 0.2, look: [0.9, 0] }, { t: 25.6, emo: "joy", k: 6, tr: 0.3 }], t), t, 61, {});
  actor(ctx, vd, vp, vf, t, { ground: 810, seed: 4, cast: true });
  const cp = (tt: number): Pose => {
    const p = idlePose(cd, { x: 905, ground: 810, facing: -1, t: tt, seed: 6, view: "side", stance: 14 });
    const give = smooth((tt - 26.7) / 0.3);
    p.near = give > 0 && tt < 27.5 ? { sh: lerp(0.3, 1.45, give), el: 0.35, hand: "fist", prop: { name: "cup", rot: 0 } } : arm(0.4, 1.0, "fist");
    p.far = arm(0.6, 0.8, "open");
    p.turn = 0.5;
    return p;
  };
  const cf = faceLife(faceFromKeys([{ t: 0, emo: "determined", k: 3 }, { t: 26.8, emo: "grin", k: 6, tr: 0.2, look: [0.9, 0] }], t), t, 62, {});
  actor(ctx, cd, cp, cf, t, { ground: 810, seed: 6, cast: true });
  counterFish(ctx, t, 110, 812);
  counterTea(ctx, t, 760, 812);
  // cat keeps eyes on the fish
  drawCat(ctx, 560, 830, t, -1);
  // pedestrians with full walk cycles, bags, varied speeds
  pedD.forEach((d, i) => {
    const segs = pedSegs[i];
    const poseAt = (tt: number) => {
      const p = walkerPose(d, segs, tt, { ground: 868 + i * 8, seed: i * 9 });
      p.far = { ...p.far, hand: "fist" };
      return p;
    };
    const f = faceLife(faceFromKeys([{ t: 0, emo: ["deadpan", "worried", "grin"][i], k: 4 }], t), t, 80 + i, {});
    const pp = poseAt(t);
    const dd: Design = d;
    void dd;
    actor(ctx, d, poseAt, f, t, { ground: 868 + i * 8, seed: i, cast: true, wind: 3 });
    void pp;
  });
  // Apa: walks (planted feet), haggles, receives the hilsa bag, sips tea in bliss
  const apaPose = (tt: number): Pose => {
    const p = walkerPose(ad, apaSegs, tt, { ground: MG, seed: 12, idleView: "side", stance: 15 });
    const cash = smooth((tt - 24.7) / 0.25) * (1 - smooth((tt - 25.3) / 0.25));
    if (cash > 0.01) p.far = { sh: lerp(0.2, 1.4, cash), el: 0.25, hand: "open", prop: { name: "cash" } };
    if (tt > 25.35 && tt < 27.9) p.far = { sh: 0.22 + (tt < 25.5 ? 0.3 : 0), el: 0.5, hand: "fist", prop: { name: "bag" } };
    if (tt > 27.9) p.far = { sh: 0.2, el: 0.5, hand: "fist", prop: { name: "bag" } };
    if (tt >= 27.0) {
      const give = smooth((tt - 27.05) / 0.35);
      const sip = smooth(Math.sin(tt * 2.3 - 0.6) * 2.2 + 0.5);
      const tgt = headPt(ad, p, 24, 46);
      const mouthPose = reach(ad, p, true, tgt, 1, "fist", { name: "cup", rot: -0.6 * sip });
      const hold = { sh: 1.1, el: 0.6, hand: "fist" as const, prop: { name: "cup" as const, rot: 0 } };
      p.near = { sh: lerp(hold.sh, mouthPose.sh, sip) * give + hold.sh * (1 - give), el: lerp(hold.el, mouthPose.el, sip) * give + hold.el * (1 - give), hand: "fist", prop: { name: "cup", rot: -0.55 * sip } };
      p.headNod = -0.25 * sip;
      p.headTilt = 0.04 + 0.05 * sip;
    }
    if (tt < 24.5 && tt > 24.4) p.turn = 0.5;
    return p;
  };
  const apaKeys: ExprKey[] = [
    { t: 23.3, emo: "joy", k: 4, tr: 0.3 },
    { t: 24.9, emo: "excited", k: 7, tr: 0.25, look: [0.9, 0] },
    { t: 25.8, emo: "proud", k: 6, tr: 0.3 },
    { t: 27.3, emo: "bliss", k: 9, tr: 0.5 },
    { t: 30.0, emo: "smug", k: 6, tr: 0.5, look: [0.4, -0.1] },
    { t: 31.6, emo: "grin", k: 8, tr: 0.4 },
  ];
  const af = faceLife(faceFromKeys(apaKeys, t), t, 14, { blinkExtra: [24.9, 27.3], asym: 0.08 });
  actor(ctx, ad, apaPose, af, t, { ground: MG, seed: 12, cast: true, wind: 3 });
  // steam from the cup follows Apa's hand
  if (T > 27.1) {
    const p = apaPose(T);
    const J = solve(ad, p);
    const w = toWorld(ad, p, J.wrN);
    drawSteam(ctx, w.x + 20, w.y - 36, t, 0.5, 4, 0.7);
  }
  // hanging lantern in foreground swings
  const sw = Math.sin(t * 1.4) * 0.12;
  ctx.save();
  ctx.translate(520, -10);
  ctx.rotate(sw);
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 120);
  ctx.stroke();
  cel(ctx, (c) => ell(c, 0, 150, 30, 36), "#ff7a2e", "#c4521a", 5, 10);
  ctx.restore();
}

/* --------------------------- bench half --------------------------- */
const wsd: Design = { ...WORKER, sc: 1.3 };
const fd: Design = { ...WARDBOY, sc: 1.3 };
const BG = 812;
const SEATX = 330;
const CAPTION = "নেত্রী কিন্তু প্রায় চলেই এসেছে! 🙏🔥";

function seated(t: number): Pose {
  const p = basePose();
  p.view = "side";
  p.facing = 1;
  p.hx = SEATX;
  p.hy = BG - 113 * wsd.sc + Math.sin(t * 1.9) * 1.5;
  p.lean = 0.07;
  p.legN = { th: Math.PI / 2 - 0.05, k: Math.PI / 2 - 0.05, foot: 0 };
  p.legF = { th: Math.PI / 2 - 0.12, k: Math.PI / 2 - 0.12, foot: 0 };
  p.breath = Math.sin(t * 1.9);
  p.near = { sh: 0.5, el: 1.07, hand: "relaxed" };
  p.turn = 0.35;
  p.headNod = 0.25;
  p.headTilt = -0.05;
  const tmp = { ...p, far: p.far };
  const tgt = headPt(wsd, tmp, 70, 52);
  p.far = reach(wsd, p, false, tgt, 1, "fist", { name: "phone", rot: 0.15 });
  return p;
}

function benchHalf(env: Env, rt: Runtime) {
  const { ctx, t, W } = env;
  setLight(-0.3, -0.95);
  const fl = hash(Math.floor(t * 11)) > 0.93 ? 0.5 : 1;
  ctx.fillStyle = "#e6f1ec";
  ctx.fillRect(0, 0, W, 960);
  ctx.fillStyle = "#b8d9cc";
  ctx.fillRect(0, 420, W, 260);
  ctx.fillStyle = "#d3d9d6";
  ctx.fillRect(0, 700, W, 260);
  ctx.strokeStyle = "rgba(0,0,0,0.08)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 100, 700);
    ctx.lineTo(i * 100 - 60, 960);
    ctx.stroke();
  }
  cel(ctx, (c) => rrect(c, 200, 60, 680, 30, 10), "#fff", "#d1dad7", 4, 5);
  ctx.fillStyle = `rgba(255,255,240,${0.12 * fl})`;
  ctx.beginPath();
  ctx.moveTo(220, 90);
  ctx.lineTo(860, 90);
  ctx.lineTo(1000, 800);
  ctx.lineTo(80, 800);
  ctx.closePath();
  ctx.fill();
  drawFan(ctx, 880, 80, t, 120, 11, 1, "#e6e6e0");
  // window w/ rain
  ctx.save();
  ctx.beginPath();
  ctx.rect(70, 160, 250, 260);
  ctx.clip();
  ctx.fillStyle = "#3b4a7a";
  ctx.fillRect(70, 160, 250, 260);
  drawRain(ctx, t, 70, 160, 250, 260, 0.3, 36, null);
  ctx.restore();
  ctx.strokeStyle = "#f6f6f6";
  ctx.lineWidth = 10;
  ctx.strokeRect(70, 160, 250, 260);
  // clock + sign
  cel(ctx, (c) => ell(c, 540, 190, 40, 40), "#f5efe0", "#cfc6ac", 5, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  const sa = (Math.floor(t) * Math.PI) / 30;
  ctx.beginPath();
  ctx.moveTo(540, 190);
  ctx.lineTo(540 + Math.sin(sa) * 32, 190 - Math.cos(sa) * 32);
  ctx.moveTo(540, 190);
  ctx.lineTo(540 + 14, 190 - 14);
  ctx.stroke();
  cel(ctx, (c) => rrect(c, 640, 130, 330, 70, 12), "#1e8f80", "#136a5e", 5, 8);
  ctx.fillStyle = "#fff";
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("অর্থোপেডিক ওয়ার্ড", 805, 177);
  ctx.textAlign = "left";
  // background visitor + drip stand (living corridor)
  const vis = extra(14, { sc: 0.75 });
  const vseg: WalkSeg[] = [{ t0: 22.5, t1: 40, x0: 1300, x1: -300, gait: "walk" }];
  actor(ctx, vis, (tt) => walkerPose(vis, vseg, tt, { ground: 700, seed: 3 }), faceLife(faceFromKeys([{ t: 0, emo: "worried", k: 4 }], t), t, 91, {}), t, { ground: 700, seed: 3 });
  ctx.strokeStyle = "#9aa6a8";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(960, 812);
  ctx.lineTo(960, 440);
  ctx.stroke();
  cel(ctx, (c) => rrect(c, 930, 440, 60, 100, 16), "rgba(200,235,255,0.85)", "rgba(150,200,230,0.85)", 4, 6);
  const dph = frac(t * 0.9);
  ctx.fillStyle = "rgba(170,220,255,0.95)";
  ctx.beginPath();
  ctx.ellipse(960, 550 + dph * dph * 70, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // bench
  contactShadow(ctx, SEATX + 60, BG + 6, 260, 0.25, 0.08);
  const seatTop = BG - 92 * wsd.sc;
  cel(ctx, (c) => rrect(c, SEATX - 160, seatTop, 420, 26, 6), "#a87b4f", "#7c5834", 5, 8);
  for (const x of [SEATX - 140, SEATX + 230]) cel(ctx, (c) => rrect(c, x, seatTop + 26, 22, BG - seatTop - 26, 4), "#7c5834", "#5a3f25", 4, 5);
  cel(ctx, (c) => rrect(c, SEATX - 170, seatTop - 140, 22, 140, 6), "#a87b4f", "#7c5834", 5, 8);
  // worker (injuries persist from the ICU) – winces when the plaster is pulled tight
  const winces = [24.6, 26.4, 28.5, 30.2];
  const keys: ExprKey[] = [{ t: 23.3, emo: "determined", k: 5, tr: 0.3, look: [0.5, 0.6] }];
  for (const w of winces) {
    keys.push({ t: w, emo: "wince", k: 8, tr: 0.08, look: [0.5, 0.4] });
    keys.push({ t: w + 0.55, emo: "determined", k: 5, tr: 0.3, look: [0.5, 0.6] });
  }
  keys.push({ t: 32.1, emo: "proud", k: 6, tr: 0.3, look: [0.1, 0] });
  keys.push({ t: 34.0, emo: "tired", k: 6, tr: 0.5 });
  keys.sort((a, b) => a.t - b.t);
  const line = rt.lineAt(t);
  const spk = line && line.speaker === "worker";
  const wf = faceLife(faceFromKeys(keys, t), t, 33, {
    blinkExtra: winces,
    viseme: spk && line ? lipAt(line.lip, (t - line.start) / (line.end - line.start)) : null,
    speak: spk ? 1 : 0,
    asym: 0.1,
  });
  const mods = { headBandage: true, cast: true, bandAid: true, blackEye: true };
  actor(ctx, wsd, seated, wf, t, { ground: BG, seed: 9, mods, noContact: true });
  contactShadow(ctx, SEATX + 130, BG + 4, 60, 0.3, 0.25);
  // ward-boy friend wraps fresh plaster around the cast: hands slide along the forearm
  const sp = seated(t);
  const J = solve(wsd, sp);
  const el = toWorld(wsd, sp, J.elN);
  const wr = toWorld(wsd, sp, J.wrN);
  const fx = wr.x + 130;
  const fPose = (tt: number): Pose => {
    const p = idlePose(fd, { x: fx, ground: BG, facing: -1, t: tt, seed: 8, view: "side", stance: 16 });
    const sp2 = seated(tt);
    const J2 = solve(wsd, sp2);
    const e2 = toWorld(wsd, sp2, J2.elN);
    const w2 = toWorld(wsd, sp2, J2.wrN);
    const k = 0.55 + 0.35 * Math.sin(tt * 3.4);
    const tg = { x: lerp(e2.x, w2.x, k), y: lerp(e2.y, w2.y, k) - 18 };
    p.lean = 0.16;
    p.headNod = 0.3;
    p.near = reach(fd, p, true, toLocal(fd, p, tg), 1, "open");
    const tg2 = { x: lerp(e2.x, w2.x, 0.55 - 0.35 * Math.sin(tt * 3.4)), y: lerp(e2.y, w2.y, 0.5) + 6 };
    p.far = reach(fd, p, false, toLocal(fd, p, tg2), 1, "fist", { name: "roll", rot: tt * 7 });
    p.turn = 0.5;
    return p;
  };
  const ffk: ExprKey[] = [{ t: 0, emo: "determined", k: 5, look: [0.8, 0.6] }];
  for (const w of winces) {
    ffk.push({ t: w + 0.05, emo: "worried", k: 6, tr: 0.1, look: [0.8, 0.3] });
    ffk.push({ t: w + 0.7, emo: "determined", k: 5, tr: 0.3, look: [0.8, 0.6] });
  }
  ffk.sort((a, b) => a.t - b.t);
  actor(ctx, fd, fPose, faceLife(faceFromKeys(ffk, t), t, 44, {}), t, { ground: BG, seed: 8, cast: true });
  // gauze strip from the roll to the cast (physical link)
  {
    const p = fPose(t);
    const FJ = solve(fd, p);
    const rw = toWorld(fd, p, FJ.wrF);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 15;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(rw.x, rw.y);
    ctx.quadraticCurveTo((rw.x + wr.x) / 2, Math.max(rw.y, wr.y) + 30, lerp(el.x, wr.x, 0.55), lerp(el.y, wr.y, 0.55));
    ctx.stroke();
    ctx.strokeStyle = "#fbfaf4";
    ctx.lineWidth = 9;
    ctx.stroke();
  }
  // Facebook caption typed live on the phone → bubble → likes/hearts float up
  const hp = toWorld(wsd, sp, J.head);
  const typed = clamp((t - 27.6) / 3.6);
  const chars = Array.from(CAPTION);
  const shown = chars.slice(0, Math.floor(typed * chars.length)).join("");
  const bx = hp.x - 100;
  const by = hp.y - 270;
  const bw = 700;
  const popped = smooth((t - 27.4) / 0.25);
  if (popped > 0) {
    ctx.save();
    ctx.translate(bx + bw / 2, by + 60);
    ctx.scale(popped, popped);
    ctx.translate(-(bx + bw / 2), -(by + 60));
    cel(ctx, (c) => { rrect(c, bx, by, bw, 110, 28); c.moveTo(bx + 150, by + 108); c.lineTo(bx + 190, by + 160); c.lineTo(bx + 230, by + 108); }, "#ffffff", "#dce6ee", 6, 10);
    ctx.fillStyle = "#1b2a4a";
    ctx.font = `800 38px ${FONT}`;
    ctx.fillText(shown + (typed < 1 && Math.floor(t * 4) % 2 ? "|" : ""), bx + 26, by + 68);
    ctx.restore();
  }
  if (t > 31.6) {
    const likes = Math.floor((t - 31.6) * 22 + 3);
    ctx.fillStyle = "#1877f2";
    ctx.font = `900 46px ${FONT}`;
    outlinedText(ctx, "👍 " + likes, bx + 40, by - 20, "#ffffff", "#1877f2", 10);
    for (let i = 0; i < 6; i++) {
      const ph = frac((t - 31.6) * 0.8 + i / 6);
      ctx.globalAlpha = 1 - ph;
      ctx.font = "48px sans-serif";
      ctx.fillText(i % 2 ? "❤️" : "🔥", bx + 160 + i * 70 + Math.sin(ph * 8 + i) * 16, by + 150 - ph * 120);
    }
    ctx.globalAlpha = 1;
  }
}

export function drawSplit(env: Env, rt: Runtime) {
  const { ctx, t, W } = env;
  const half = { ...env, H: 960 } as Env;
  // TOP: নিউমার্কেট
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, 960);
  ctx.clip();
  setLight(-0.4, -0.9);
  marketBG(half, rt);
  marketAction(half, rt);
  ctx.fillStyle = "rgba(255,225,150,0.07)";
  ctx.fillRect(0, 0, W, 960);
  cel(ctx, (c) => rrect(c, 30, 24, 380, 62, 16), "#ffd23f", "#d9a91f", 6, 8);
  ctx.fillStyle = INK;
  ctx.font = `900 36px ${FONT}`;
  ctx.fillText("ওপারে • নিউমার্কেট ☕", 52, 66);
  ctx.restore();
  // BOTTOM: ব্যান্ডেজ ওয়ার্ড
  ctx.save();
  ctx.translate(0, 960);
  ctx.beginPath();
  ctx.rect(0, 0, W, 960);
  ctx.clip();
  benchHalf(half, rt);
  ctx.fillStyle = "rgba(40,70,120,0.14)";
  ctx.fillRect(0, 0, W, 960);
  cel(ctx, (c) => rrect(c, 30, 40, 430, 62, 16), "#ff8a8a", "#d95f5f", 6, 8);
  ctx.fillStyle = INK;
  ctx.font = `900 36px ${FONT}`;
  ctx.fillText("এপারে • ব্যান্ডেজ ওয়ার্ড 🩹", 52, 82);
  ctx.restore();
  // divider
  ctx.fillStyle = INK;
  ctx.fillRect(0, 954, W, 12);
  ctx.fillStyle = "#ffd23f";
  for (let i = 0; i < 30; i++) ctx.fillRect(i * 40 - ((t * 60) % 40), 958, 20, 4);
  void [capsule, drawCat, WORKER, easeOut, wob, lerp];
}
