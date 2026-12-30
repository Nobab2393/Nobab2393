import { cel, ell, poly, rrect, capsule, setLight, INK, Ctx, contactShadow } from "../draw";
import { clamp, frac, hash, lerp, shadeOf, smooth, wob, springStep } from "../math";
import { Env, actor, drawFan, drawRain, drawSteam, lightning } from "../scenelib";
import { WORKER, NURSE } from "../designs";
import { basePose, Pose, arm } from "../rig";
import { walkerPose, WalkSeg, GAITS, stepTimes } from "../locomotion";
import { faceFromKeys, faceLife, ExprKey } from "../acting";
import { FONT } from "./studio";
import type { Runtime } from "../episode";

export const ECG_PERIOD = 0.78;
const wd = { ...WORKER, sc: 1.5 };
const nd = { ...NURSE, sc: 1.1 };
const nurseSegs: WalkSeg[] = [{ t0: 16.2, t1: 19.2, x0: -150, x1: 1200, gait: "walk" }];
export function icuFootsteps() {
  return stepTimes(nurseSegs[0], GAITS.walk);
}

function ecg(ph: number) {
  // P-QRS-T shaped trace, ph in [0,1)
  if (ph < 0.1) return -Math.sin((ph / 0.1) * Math.PI) * 0.12;
  if (ph < 0.2) return 0;
  if (ph < 0.23) return ((ph - 0.2) / 0.03) * 0.15;
  if (ph < 0.27) return 0.15 - ((ph - 0.23) / 0.04) * 1.15;
  if (ph < 0.31) return -1 + ((ph - 0.27) / 0.04) * 1.35;
  if (ph < 0.35) return 0.35 - ((ph - 0.31) / 0.04) * 0.35;
  if (ph < 0.55) return -Math.sin(((ph - 0.4) / 0.15) * Math.PI) * 0.22 * (ph > 0.4 ? 1 : 0);
  return 0;
}

function keys(rt: Runtime): ExprKey[] {
  return [
    { t: 15.3, emo: "dazed", k: 8, tr: 0.3, look: [0.2, -0.3] },
    { t: 16.9, emo: "pain", k: 7, tr: 0.25 },
    { t: 17.9, emo: "sad", k: 7, tr: 0.5, look: [0.3, 0.2] },
    { t: 19.0, emo: "tired", k: 7, tr: 0.5 },
  ];
}

function lyingPose(t: number): Pose {
  const sink = 1 - Math.exp(-(t - 15.4) * 3) * Math.cos((t - 15.4) * 9) * 0.0;
  const p = basePose();
  p.view = "side";
  p.facing = 1;
  p.rot = -Math.PI / 2;
  p.hx = 600;
  const b = Math.sin(t * 1.5);
  p.hy = 1150 + b * 3 * sink;
  p.headSpin = Math.PI / 2 - 0.1 + 0.03 * Math.sin(t * 0.9);
  p.headTilt = 0;
  p.turn = 0.15;
  p.breath = b;
  p.near = arm(0.08, 0.2, "fist");
  const up = smooth((t - 16.2) / 0.6);
  p.far = arm(lerp(0.1, 1.45, up) + 0.06 * Math.sin(t * 2.4) * up, lerp(0.3, 0.15, up), up > 0.5 ? "thumbs" : "relaxed");
  p.legN = { th: 0.0, k: 0.0, foot: 0 };
  p.legF = { th: 0.02, k: 0.0, foot: 0 };
  return p;
}

export function drawIcu(env: Env, rt: Runtime) {
  const { ctx, t, W, H } = env;
  setLight(-0.3, -0.95);
  const fl = hash(Math.floor(t * 12)) > 0.92 || (t > 16.8 && t < 17.0 && Math.sin(t * 90) > 0) ? 0.45 : 1;
  // walls, floor
  ctx.fillStyle = "#d7ece7";
  ctx.fillRect(0, 0, W, 1500);
  ctx.fillStyle = "#a9d3cb";
  ctx.fillRect(0, 900, W, 600);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fillRect(0, 900, W, 10);
  ctx.fillStyle = "#e9f4f1";
  ctx.fillRect(0, 0, W, 110);
  ctx.fillStyle = "#c2cfcb";
  ctx.fillRect(0, 1500, W, H - 1500);
  ctx.strokeStyle = "rgba(0,0,0,0.1)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 150, 1500);
    ctx.lineTo(i * 150 - 80 + 0, H);
    ctx.stroke();
  }
  // tube light + ICU sign (flickers, light cone has hard cel edge)
  cel(ctx, (c) => rrect(c, 230, 40, 620, 36, 12), "#fff", "#cfd8d6", 4, 6);
  ctx.fillStyle = `rgba(255,255,240,${0.12 * fl})`;
  ctx.beginPath();
  ctx.moveTo(250, 76);
  ctx.lineTo(830, 76);
  ctx.lineTo(1080, 1500);
  ctx.lineTo(0, 1500);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = fl < 1 ? 0.55 : 1;
  cel(ctx, (c) => rrect(c, 270, 150, 540, 100, 16), "#1e8f80", "#136a5e", 6, 10);
  ctx.fillStyle = "#fff";
  ctx.font = `800 42px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("ট্রমা সেন্টার • ICU", 540, 214);
  ctx.textAlign = "left";
  ctx.restore();
  // window w/ rain + curtain (wind left→right)
  const wx = 70, wy = 330, ww = 290, wh = 380;
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx, wy, ww, wh);
  ctx.clip();
  ctx.fillStyle = "#26325f";
  ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = "#e9e6c0";
  ctx.beginPath();
  ctx.arc(wx + 210, wy + 80, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a2349";
  ctx.beginPath();
  ctx.ellipse(wx + 200, wy + 90, 90, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  drawRain(ctx, t, wx, wy, ww, wh, 0.3, 50, null);
  ctx.restore();
  ctx.strokeStyle = "#f4f4f4";
  ctx.lineWidth = 12;
  ctx.strokeRect(wx, wy, ww, wh);
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy);
  ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.stroke();
  const gust = 0.5 + 0.5 * Math.sin(t * 0.9);
  cel(ctx, (c) => {
    c.moveTo(wx + ww - 20, wy - 10);
    c.lineTo(wx + ww + 70, wy - 10);
    for (let y = 0; y <= wh + 40; y += 20) c.lineTo(wx + ww + 70 - 4 + 8 * Math.sin(t * 1.7 + y * 0.03) + gust * (y / wh) * 22, wy - 10 + y);
    c.lineTo(wx + ww - 20, wy + wh + 30);
    c.closePath();
  }, "#8fb8d9", "#6894b8", 4, 14);
  drawFan(ctx, 780, 110, t, 150, 11, 1, "#e6e6e0");
  // wall monitor: ECG trace scrolls; beeps are scheduled on the same R-peaks
  const mx = 760, my = 520, mw = 270, mh = 220;
  cel(ctx, (c) => rrect(c, mx - 10, my - 10, mw + 20, mh + 20, 14), "#2a3340", "#171d26", 5, 8);
  ctx.fillStyle = "#06110b";
  ctx.fillRect(mx, my, mw, mh);
  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, mw, mh);
  ctx.clip();
  ctx.strokeStyle = "#3df08a";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.beginPath();
  const per = ECG_PERIOD;
  const sweep = 3.2;
  for (let i = 0; i <= 160; i++) {
    const tt = t - sweep + (i / 160) * sweep;
    const ph = frac(tt / per);
    const x = mx + (i / 160) * mw;
    const y = my + 130 - ecg(ph) * 70;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const pk = frac(t / per);
  ctx.fillStyle = "#3df08a";
  ctx.font = `800 36px ${FONT}`;
  ctx.fillText(String(76 + Math.round(wob(t, 2) * 6)), mx + 14, my + 44);
  ctx.fillStyle = pk < 0.3 ? "#ff4d5a" : "#7a2b32";
  ctx.beginPath();
  ctx.arc(mx + mw - 34, my + 34, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // nurse walks behind the bed (depth, full walk cycle, planted feet)
  {
    const segs = nurseSegs;
    const poseAt = (tt: number) => {
      const p = walkerPose(nd, segs, tt, { ground: 1400, seed: 5 });
      p.near = tt > 16 && tt < 19.4 ? { sh: 1.0, el: 1.3, hand: "fist", prop: { name: "clipboard" } } : p.near;
      return p;
    };
    const f = faceLife(faceFromKeys([{ t: 0, emo: "worried", k: 5 }, { t: 17.7, emo: "sad", k: 4, tr: 0.4, look: [-0.6, 0.2] }], t), t, 55, { blinkExtra: [] });
    actor(ctx, nd, poseAt, f, t, { ground: 1400, seed: 5 });
  }
  // IV stand with real falling drops
  ctx.strokeStyle = "#9aa6a8";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(130, 1480);
  ctx.lineTo(130, 780);
  ctx.moveTo(90, 800);
  ctx.lineTo(170, 800);
  ctx.stroke();
  cel(ctx, (c) => rrect(c, 90, 800, 80, 130, 20), "rgba(200,235,255,0.8)", "rgba(150,200,230,0.8)", 4, 8);
  ctx.fillStyle = "rgba(120,190,240,0.7)";
  ctx.fillRect(98, 850 + (t % 40) * 0.3, 64, 74 - (t % 40) * 0.3);
  const dph = frac(t * 0.9);
  ctx.fillStyle = "rgba(180,225,255,0.95)";
  ctx.beginPath();
  ctx.ellipse(130, 944 + dph * dph * 60, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(190,220,235,0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(130, 930);
  ctx.quadraticCurveTo(140, 1050, 330, 1090);
  ctx.stroke();
  // bed: frame → mattress sinks under weight → patient → blanket
  ctx.fillStyle = "#eef3f2";
  cel(ctx, (c) => rrect(c, 120, 1020, 40, 320, 10), "#f2f6f5", "#c9d3d1", 5, 8);
  cel(ctx, (c) => rrect(c, 880, 1180, 36, 170, 10), "#f2f6f5", "#c9d3d1", 5, 8);
  contactShadow(ctx, 520, 1440, 460, 0.28, 0.07);
  for (const x of [150, 890]) {
    ctx.fillStyle = "#4d5557";
    ctx.fillRect(x - 6, 1340, 12, 90);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(x, 1440, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  cel(ctx, (c) => rrect(c, 140, 1290, 760, 36, 8), "#c9d3d1", "#a2aeac", 5, 8);
  const sinkM = 14 * (1 - Math.exp(-(t - 15.4) * 4) * Math.cos((t - 15.4) * 10)) * 0.5 + 6;
  cel(ctx, (c) => {
    c.moveTo(150, 1230);
    c.quadraticCurveTo(520, 1218 + sinkM * 2, 890, 1230);
    c.lineTo(890, 1296);
    c.lineTo(150, 1296);
    c.closePath();
  }, "#e7eef2", "#c3d0d8", 6, 14);
  cel(ctx, (c) => ell(c, 245, 1172, 110, 38), "#ffffff", "#d4dde0", 5, 12);
  const poseAt = (tt: number) => {
    const p = lyingPose(tt);
    p.hy += sinkM * 0.5;
    return p;
  };
  const face = faceLife(faceFromKeys(keys(rt), t), t, 33, { blinkExtra: [16.9, 17.9], asym: 0.1 });
  actor(ctx, wd, poseAt, face, t, {
    ground: 9999, seed: 9, noContact: true,
    mods: { headBandage: true, cast: true, bandAid: true, blackEye: true, legCast: true },
  });
  // blanket over legs/belly
  cel(ctx, (c) => {
    c.moveTo(560, 1214);
    c.quadraticCurveTo(720, 1176 + sinkM, 890, 1210);
    c.lineTo(896, 1304);
    c.lineTo(552, 1304);
    c.closePath();
  }, "#7fc3d6", "#559fb5", 6, 14);
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(580, 1262);
  ctx.lineTo(890, 1262);
  ctx.stroke();
  // bedside table with the SAME bouquet (wilted) – continuity from the field
  cel(ctx, (c) => rrect(c, 900, 1300, 150, 210, 10), "#b98b5e", "#8d6842", 6, 12);
  cel(ctx, (c) => rrect(c, 892, 1284, 166, 24, 8), "#d6a878", "#a98053", 5, 6);
  cel(ctx, (c) => poly(c, [[950, 1180], [1000, 1180], [1010, 1284], [940, 1284]]), "#cfe8f2", "#9fc6d8", 5, 8);
  ctx.save();
  ctx.translate(975, 1180);
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45;
    ctx.strokeStyle = "#4f9d4a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(a) * 90, -Math.cos(a) * 80 + 40 + Math.abs(a) * 40);
    ctx.stroke();
    const col = ["#e8445a", "#ffd23f", "#ff8fb1", "#fff", "#e8445a"][i];
    cel(ctx, (c) => ell(c, Math.sin(a) * 96, -Math.cos(a) * 82 + 56 + Math.abs(a) * 40, 17, 15), col, shadeOf(col, 0.3), 4, 6);
  }
  ctx.restore();
  // a petal falls with gravity, flutters, lands, then restarts later
  {
    const cyc = 5.2;
    const q = frac((t + 1.1) / cyc) * cyc;
    const px = 990 + Math.sin(q * 3) * 24 - q * 6;
    const py = 1250 + Math.min(q * q * 34, 1500 - 1250 - 0);
    if (py < 1500) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(q * 3);
      ctx.fillStyle = "#e8445a";
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // dizzy dust motes in the tube light
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 14; i++) {
    const x = (hash(i) * W + Math.sin(t * 0.4 + i) * 20 + t * 4) % W;
    const y = ((hash(i * 3) * 1300 + t * 14) % 1300) + 100;
    ctx.fillRect(x, y, 4, 4);
  }
  // grade: cold blue-grey (tense), tube flicker dims
  ctx.fillStyle = `rgba(40,70,120,${0.12 + (1 - fl) * 0.2})`;
  ctx.fillRect(0, 0, W, H);
  void [capsule, drawSteam, lightning, springStep, clamp];
}
