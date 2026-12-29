import { Ctx, clamp, kf, sstep, seg, hash, frac, lerp } from "./util";
import { CS, makeCS, Env, Design } from "./rig";
import { KARMI, EXTRAS, MEDIC } from "./designs";
import { gaitPose, idlePose, sitPose } from "./poses";
import { EmoKey } from "./face";
import { SS, Actor, act, armTo, kp, mixPose, mod, cloud, bird, tree, wheel, dust, impact, speedLines, bubble, FONT, W } from "./stage";
import { cueAt } from "./script";

const GY = 860, S = 1.05;
export const BORDER_ENV: Omit<Env, "t"> = { sdx: -1, k: 0.5, shadowCol: "#59576c", wind: -1 };
const HIT = 18.4;

const D = (t: number) => { const a = t - 10.2; if (a <= 0) return 0; if (a < 2.15) return 330 * a; const b = Math.min(a - 2.15, 0.5); return 709.5 + 330 * b - 330 * b * b; };
const karmiX = (t: number) => (t < 12.85 ? -272 + D(t) : 520 - 40 * sstep(seg(t, 14.6, 15.7)));

const KEMO: EmoKey[] = [
  [10.2, "joy"], [12.4, "excited", 0.9, 0.3], [12.95, "relief", 0.9, 0.3], [13.4, "dazed", 0.9, 0.3], [13.9, "shock", 0.9, 0.15], [14.4, "fear", 0.9, 0.3],
  [15.6, "terror", 0.8, 0.5], [16.4, "terror", 1.1, 0.3], [18.25, "pain", 0.5, 0.1], [HIT, "pain", 1.2, 0.07], [18.7, "dazed", 1, 0.25], [19.9, "pain", 0.8, 0.4],
];
const KBL = [13.2, 13.8, 16.0, 18.3, 19.5, 21.0];

export function karmiCS(t: number): CS {
  const idle = idlePose(t, 2);
  let x = karmiX(t);
  const pose0 = mixPose(idle, gaitPose("run", x / S), 1 - sstep(seg(t, 12.35, 12.95)));
  let pose = mixPose(pose0, gaitPose("sad", x / S), sstep(seg(t, 14.55, 14.75)) * (1 - sstep(seg(t, 15.55, 15.85))));
  const gx = t > 13.2 ? 0.85 : 0.3;
  const { emo, blink } = act(KEMO, t, 21, "karmi", KBL, [gx, t > 18.7 ? 0.5 : 0]);
  let armN = pose.armN!, armF = pose.armF!;
  const offer = kf(t, [[12.75, 0], [13.15, 1], [14.2, 1], [14.9, 0]]);
  armN = armTo(armN, "N", [38, -64], offer);
  armN = armTo(armN, "N", [18, -6], kf(t, [[14.2, 0], [14.9, 1], [15.9, 1], [16.3, 0]]));
  const guard = kf(t, [[16.2, 0], [16.5, 1], [18.3, 1], [18.38, 0]]);
  armN = armTo(armN, "N", [40, -102], guard); armF = armTo(armF, "F", [22, -96], guard);
  let y = GY, air = 0, lift = 0, rot = 0, sq = 0, lean = pose.lean ?? 0, extra: Partial<CS> = {};
  if (t >= HIT) {
    const u = seg(t, HIT, 1.1 + HIT - 0.4 + 0.0);
    const fl = seg(t, HIT, 19.1);
    if (t < 19.1) {
      x = 480 + (420 - 480) * fl; air = 4 * 140 * fl * (1 - fl); rot = -1.55 * sstep(fl * 1.4);
      extra = { footA: [22, -34], footB: [-2, -44], armN: { a: 2.9, b: 0.3 }, armF: { a: 2.3, b: 0.5 }, hipH: 70, handN: "open", handF: "open", px: 0 };
    } else {
      x = 420 + 60 * sstep(seg(t, 21.35, 22.0));
      air = 16 * Math.sin(Math.PI * seg(t, 19.1, 19.32));
      rot = -1.55; lift = 24 + 38 * sstep(seg(t, 20.9, 21.35));
      extra = { footA: [14, 0], footB: [-6, 0], armN: { a: 2.6 + Math.sin(t * 1.3) * 0.05, b: 0.4 }, armF: { a: -2.5, b: 0.3 }, hipH: 84, handN: "relax", handF: "open", px: 0, sway: 0 };
      sq = 0;
    }
    void u;
    pose = { ...pose, ...extra };
    armN = pose.armN!; armF = pose.armF!; lean = 0;
  }
  const landSq = t >= 19.1 && t < 19.3 ? 0.8 : 0;
  return makeCS({
    ...pose, x, y, s: S, face: 1, emo, blink, armN, armF, air, lift, rot, sq: sq + landSq, lean, time: t,
    propN: t < HIT ? "bouquet" : "none", handN: t < HIT && t > 16.2 ? "fist" : (pose.handN ?? "relax"),
    breath: t > 12.9 && t < 14 ? 2.6 : 1, shake: t > 15.6 && t < 18.3 ? 1.1 : 0,
    cast: { head: t >= HIT + 0.05, armF: t > 19.6, legF: t > 19.6 },
    stars: t > 18.45 && t < 21.8 ? 1 : 0, bruise: t > 19.6,
    headTilt: t > 18.7 ? 0.2 : 0,
  });
}

/* ---------------- crowd with bricks and bamboo ---------------- */
const CX = [690, 752, 810, 866, 918, 968];
const CEMO: EmoKey[][] = [
  [[10.2, "angry", 0.7], [14.1, "angry", 1.1, 0.4], [17.2, "determined", 1.1, 0.3], [18.4, "rage", 1, 0.05], [18.9, "smug", 1, 0.3]],
  [[10.2, "bored"], [14.2, "angry", 0.9, 0.4], [18.4, "shock", 1, 0.1], [18.9, "laugh", 0.9, 0.3], [19.7, "shock", 0.6, 0.3]],
  [[10.2, "suspicious", 0.8], [14.3, "rage", 0.8, 0.4], [18.4, "shock", 1.2, 0.1], [19.0, "shock", 0.8, 0.3]],
  [[10.2, "bored"], [14.4, "determined", 1, 0.4], [18.4, "cunning", 1, 0.2], [19.6, "shock", 0.8, 0.3]],
  [[10.2, "angry", 0.6], [14.5, "angry", 1, 0.4], [18.4, "shock", 1.1, 0.08], [19.0, "fear", 0.8, 0.3]],
  [[10.2, "suspicious", 0.9], [14.6, "angry", 1, 0.4], [18.4, "laugh", 1, 0.15], [19.7, "shock", 0.7, 0.3]],
];
export function crowdCS(i: number, t: number): CS {
  let x = CX[i];
  const idle = idlePose(t * 1.1, i * 1.7);
  let pose: Partial<CS> = idle;
  let face: 1 | -1 = -1;
  const d = i * 0.14;
  let armN = idle.armN!, armF = idle.armF!;
  const raise = kf(t, [[14.1 + d, 0], [14.5 + d, 1], [17.0, 1], [17.5, 0.5], [18.1, 0.5]]);
  armN = armTo(armN, "N", [38, -112 + Math.sin(t * 6 + i) * 3], raise);
  armF = armTo(armF, "F", [-28, -118], raise * (i % 2 ? 1 : 0.0));
  let prop: CS["propN"] = i % 2 ? "brick" : "bamboo";
  let lean = 0, handN: CS["handN"] = "fist";
  if (i === 0) {
    const walk = seg(t, 16.95, 17.75);
    x = 690 - 90 * sstep(walk);
    const wk = gaitPose("walk", (690 - x) / S);
    pose = mixPose(idle, wk, sstep(seg(t, 16.9, 17.1)) * (1 - sstep(seg(t, 17.7, 17.9))));
    // wind-up then strike (anticipation -> action -> follow-through)
    const wind = kf(t, [[17.8, 0], [18.12, 1], [18.2, 1]]);
    const hit = kf(t, [[18.17, 0], [18.37, 1], [18.9, 1], [19.4, 0]]);
    armN = armTo(pose.armN!, "N", [38, -112], raise * (1 - wind));
    armN = armTo(armN, "N", [10, -150], wind * (1 - hit));
    armN = armTo(armN, "N", [58, -92], hit);
    armF = armTo(pose.armF!, "F", [-28, -118], 0);
    armF = armTo(armF, "F", [20, -130], wind * (1 - hit)); armF = armTo(armF, "F", [44, -80], hit);
    lean = -0.18 * wind * (1 - hit) + 0.3 * hit;
    pose = { ...pose, lean };
  } else {
    // everyone steps aside for the ambulance
    const side = sstep(seg(t, 19.7 + i * 0.05, 20.4 + i * 0.05));
    x = CX[i] + 34 * side;
    const wk = gaitPose("walk", -(x - CX[i]) / S);
    pose = mixPose(idle, wk, Math.sin(Math.PI * clamp(seg(t, 19.7 + i * 0.05, 20.4 + i * 0.05))) > 0.01 ? 0.9 : 0);
    if (i === 4 || i === 1) { const hand = kf(t, [[18.4, 0], [18.7, 1], [20, 1], [20.4, 0]]); armN = armTo(armN, "N", [22, -90], hand); if (hand > 0.5) prop = "none"; handN = "open"; }
  }
  const { emo, blink } = act(CEMO[i], t, 31 + i * 3.3, undefined, [18.4 + i * 0.03, 18.9], [-0.5, 0]);
  return makeCS({
    ...pose, x, y: GY + (i % 2) * 4 - 6, s: S * (i === 2 || i === 4 ? 0.97 : 1.02), face, emo, blink, armN, armF: i > 0 && raise > 0.1 && i % 2 ? armF : (i === 0 ? armF : idle.armF!), handN, handF: i % 2 ? "fist" : "relax", propN: prop,
    headTurn: 0.55, time: t + i * 2,
  });
}

/* ---------------- paramedics ---------------- */
export function medicCS(which: "A" | "B", t: number): CS {
  const idle = idlePose(t, which === "A" ? 4 : 5);
  const rear = 465;
  let x = rear + 14, face: 1 | -1 = -1, pose: Partial<CS> = idle, crouch = 0;
  let hidden = t < 20.05;
  const worker = 420 + 60 * sstep(seg(t, 21.35, 22.0));
  const holdW = kf(t, [[20.95, 0], [21.2, 1]]);
  if (which === "A") {
    const tx = 442;
    x = lerp(rear + 14, tx, sstep(seg(t, 20.1, 20.75)));
    x = t < 21.35 ? x : worker + 22;
    const dist = (rear + 14 - x) / S;
    const mv = t < 20.8 ? 1 : t > 21.35 ? 1 : 0;
    pose = mixPose(idle, gaitPose("walk", dist), mv);
    crouch = kf(t, [[20.7, 0], [20.95, 46], [21.3, 26]]);
  } else {
    const tx = 270;
    if (t < 20.9) { x = lerp(rear + 20, tx, sstep(seg(t, 20.1, 20.85))); face = -1; }
    else { x = t < 21.35 ? tx : worker - 150; face = 1; }
    const dist = t < 20.9 ? (rear + 20 - x) / S : (x - tx) / S;
    const mv = t < 20.88 ? 1 : t > 21.35 ? 1 : 0;
    pose = mixPose(idle, gaitPose(t < 20.9 ? "run" : "walk", dist), mv);
    crouch = kf(t, [[20.88, 0], [21.1, 46], [21.3, 26]]);
  }
  if (crouch > 0) pose = { ...pose, hipH: Math.min(pose.hipH ?? 92, 92 - crouch), footA: [which === "A" ? 12 : 14, 0], footB: [-8, 0], px: 0 };
  const hold = holdW * 1;
  const ty = kf(t, [[20.95, 24], [21.3, 12]]);
  const armN = armTo(pose.armN ?? idle.armN!, "N", [26, ty], hold), armF = armTo(pose.armF ?? idle.armF!, "F", [22, ty + 2], hold);
  const { emo, blink } = act([[20, "shock", 0.6], [20.5, "determined", 1, 0.3]], t, which === "A" ? 71 : 72);
  return makeCS({ ...pose, x, y: GY + 4, s: S, face, emo, blink, armN, armF, hidden, time: t, lean: (pose.lean ?? 0) + (crouch > 0 ? 0.22 : 0), handN: hold > 0.5 ? "fist" : "relax", handF: hold > 0.5 ? "fist" : "relax" });
}

/* ---------------- rickshaw (traffic) ---------------- */
const rickX = (t: number) => 1250 - 112 * (t - 10.2);
function rickDriver(t: number): CS {
  const x = rickX(t);
  const a = -x / 30; // wheel angle ~ pedaling
  const px: [number, number] = [Math.cos(a) * 13, Math.sin(a) * 9], qx: [number, number] = [-Math.cos(a) * 13, -Math.sin(a) * 9];
  const fa: [number, number] = [26 + px[0], -22 + px[1]], fb: [number, number] = [26 + qx[0], -22 + qx[1]];
  return makeCS({
    x: x + 6, y: GY - 36, s: 0.9, face: -1, footA: fa, footB: fb, hipH: 70, px: -4, lean: 0.12,
    armN: { x: 40, y: -86 }, armF: { x: 36, y: -82 }, handN: "fist", handF: "fist", time: t,
    emo: act([[0, "bored", 0.7]], t, 91).emo, blink: act([[0, "bored"]], t, 91).blink,
  });
}

export function borderCam(t: number): number {
  const wx = karmiX(Math.min(t, 12.85));
  if (t < 12.85) return wx - 150;
  const c = lerp(370, 340, sstep(seg(t, 13, 14.5)));
  return lerp(c, 205, sstep(seg(t, HIT, 19.5)));
}
export function borderState(t: number): SS {
  const actors: Actor[] = [];
  actors.push({ key: "karmi", d: KARMI, cs: karmiCS(t), z: GY + 5 });
  for (let i = 0; i < 6; i++) actors.push({ key: "c" + i, d: EXTRAS[i], cs: crowdCS(i, t), z: GY + (i % 2) * 4 });
  actors.push({ key: "mA", d: MEDIC, cs: medicCS("A", t), z: GY + 6 });
  actors.push({ key: "mB", d: MEDIC, cs: medicCS("B", t), z: GY + 6 });
  actors.push({ key: "rick", d: EXTRAS[3], cs: rickDriver(t), z: GY - 36 });
  // distant walkers on the field
  for (let i = 0; i < 2; i++) {
    const dir = i ? -1 : 1, x = (i ? 1500 : -300) + dir * 38 * (t - 10.2) + i * 40;
    const dd = (x * dir) / 0.5;
    actors.push({ key: "far" + i, d: EXTRAS[(i + 3) % 6], cs: makeCS({ ...gaitPose("walk", dd), x, y: 700 + i * 8, s: 0.5, face: dir as 1 | -1, emo: act([[0, "neutral"]], t, 55 + i).emo, blink: act([[0, "neutral"]], t, 55 + i).blink, time: t }), z: 700 });
  }
  const sh = t > HIT && t < 19.0 ? 7 * Math.exp(-(t - HIT) * 7) : t > 19.1 && t < 19.5 ? 3 * Math.exp(-(t - 19.1) * 12) : 0;
  const zoom = 1 + 0.12 * sstep(seg(t, 16.2, 18.2)) * (1 - sstep(seg(t, 18.4, 18.5))) + 0.05 * sstep(seg(t, 13.3, 14.2)) * (1 - sstep(seg(t, 18.4, 19.4)));
  return { actors, env: { ...BORDER_ENV, t }, camX: borderCam(t), zoom, focus: [270, 700], shake: sh, data: {} };
}

/* ---------------- background ---------------- */
export function drawBorderBG(ctx: Ctx, t: number, ss: SS) {
  const cx = ss.camX, wind = -1;
  // sky: cel bands
  const bands = ["#6ec1f0", "#8fd0f4", "#b0defa", "#d3effc", "#eaf8ff"];
  bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 130, W, 135); });
  // sun (right) with rotating rays
  ctx.save(); ctx.translate(430, 150); ctx.rotate(t * 0.05); ctx.fillStyle = "rgba(255,240,150,.35)";
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(52, -8); ctx.lineTo(118, 0); ctx.lineTo(52, 8); ctx.fill(); }
  ctx.fillStyle = "#fff3a0"; ctx.strokeStyle = "#f0b429"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  // clouds drift left (wind), parallax f=0.06
  for (let i = 0; i < 4; i++) { const x = mod(i * 210 - t * 9 - cx * 0.06, 760) - 130; cloud(ctx, x, 90 + (i % 3) * 70, 0.9 + (i % 2) * 0.3, "#ffffff", "#d9ecf8"); }
  // plane + contrail
  const px = 700 - mod(t * 22, 900); ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px + 70, 232); ctx.lineTo(px, 228); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, 228, 14, 4, 0, 0, 7); ctx.fill(); ctx.stroke();
  // birds crossing the sky
  for (let i = 0; i < 3; i++) bird(ctx, mod(500 - t * (30 + i * 9) + i * 130, 700) - 80, 190 + i * 26 + Math.sin(t + i) * 8, t + i, 1);
  // hills (f 0.12 / 0.25)
  const hill = (f: number, y: number, col: string, amp: number, per: number) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 700);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y + Math.sin((x + cx * f) / per) * amp + Math.sin((x + cx * f) / (per * 0.37)) * amp * 0.4);
    ctx.lineTo(W, 700); ctx.fill();
  };
  hill(0.12, 480, "#9ccfa0", 34, 95); hill(0.25, 520, "#7fba7a", 26, 70);
  // far trees & village (f 0.3)
  ctx.save(); ctx.translate(-mod(cx * 0.3, 520), 0);
  for (let k = 0; k < 3; k++) {
    const ox = k * 520;
    tree(ctx, ox + 70, 600, 0.6, t, wind, 1 + k, "#6b4a2d", "#4f9a46", "#3d7d38");
    tree(ctx, ox + 330, 604, 0.7, t, wind, 3 + k, "#6b4a2d", "#5aa84f", "#3f8338");
    ctx.fillStyle = "#e9c46a"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.fillRect(ox + 180, 548, 70, 52); ctx.strokeRect(ox + 180, 548, 70, 52);
    ctx.fillStyle = "#c0562f"; ctx.beginPath(); ctx.moveTo(ox + 172, 548); ctx.lineTo(ox + 215, 516); ctx.lineTo(ox + 258, 548); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6fc3ff"; ctx.fillRect(ox + 192, 562, 16, 16);
    // smoke from chimney drifts left with the wind
    for (let s = 0; s < 4; s++) { const p = frac(t * 0.3 + s / 4); ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - p)})`; ctx.beginPath(); ctx.arc(ox + 240 - p * 40, 520 - p * 60, 6 + p * 10, 0, 7); ctx.fill(); }
  }
  ctx.restore();
  // grass band
  ctx.fillStyle = "#86c65a"; ctx.fillRect(0, 600, W, 200); ctx.fillStyle = "#74b34b"; ctx.fillRect(0, 600, W, 14);
  // border structures (f 0.55)
  ctx.save(); ctx.translate(-cx * 0.55 + 140, 0);
  // barbed wire fence
  for (let x = -200; x < 1800; x += 84) {
    ctx.fillStyle = "#6a4a2d"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.fillRect(x, 628, 8, 90); ctx.strokeRect(x, 628, 8, 90);
  }
  ctx.strokeStyle = "#3a3a44"; ctx.lineWidth = 2; for (const y of [640, 666, 692]) { ctx.beginPath(); for (let x = -200; x < 1800; x += 12) ctx.lineTo(x, y + ((x / 12) % 2 ? 2 : -2)); ctx.stroke(); }
  // border gate with boom barrier
  const gx = 700;
  ctx.fillStyle = "#f4f1e6"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.fillRect(gx - 90, 540, 24, 180); ctx.strokeRect(gx - 90, 540, 24, 180); ctx.fillRect(gx + 66, 540, 24, 180); ctx.strokeRect(gx + 66, 540, 24, 180);
  ctx.fillStyle = "#2a9d6a"; ctx.fillRect(gx - 100, 500, 200, 48); ctx.strokeRect(gx - 100, 500, 200, 48);
  ctx.fillStyle = "#fff"; ctx.font = `800 24px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("সীমান্ত  BORDER", gx, 534);
  const lift = 0.1 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.5));
  ctx.save(); ctx.translate(gx - 64, 690); ctx.rotate(-lift); ctx.fillStyle = "#fff"; ctx.fillRect(0, -7, 130, 14); ctx.fillStyle = "#e0262e"; for (let i = 0; i < 5; i++) ctx.fillRect(i * 26, -7, 13, 14); ctx.strokeRect(0, -7, 130, 14); ctx.restore();
  // flag flapping with the wind (toward the left)
  const fx = 480; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(fx, 720); ctx.lineTo(fx, 520); ctx.stroke();
  ctx.fillStyle = "#1f9d55"; ctx.beginPath(); ctx.moveTo(fx, 526);
  for (let i = 0; i <= 8; i++) ctx.lineTo(fx - i * 8, 526 + Math.sin(t * 7 + i * 0.9) * (2 + i * 0.7));
  for (let i = 8; i >= 0; i--) ctx.lineTo(fx - i * 8, 566 + Math.sin(t * 7 + i * 0.9) * (2 + i * 0.7));
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#e0262e"; ctx.beginPath(); ctx.arc(fx - 30 + Math.sin(t * 7 + 3) * 2, 546, 11, 0, 7); ctx.fill();
  ctx.restore();
  // power line with birds (f 0.55 pole, wire sags and sways)
  ctx.save(); ctx.translate(-mod(cx * 0.55, 600), 0);
  for (let k = 0; k < 3; k++) {
    const ox = k * 600 + 60;
    ctx.fillStyle = "#5a4630"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.fillRect(ox, 380, 10, 340); ctx.strokeRect(ox, 380, 10, 340); ctx.fillRect(ox - 26, 400, 62, 8); ctx.strokeRect(ox - 26, 400, 62, 8);
    ctx.strokeStyle = "#2a2733"; ctx.lineWidth = 2.4;
    for (const dy of [0, 12]) { ctx.beginPath(); ctx.moveTo(ox + 4, 404 + dy); ctx.quadraticCurveTo(ox + 304, 440 + dy + Math.sin(t * 1.5 + k) * 3, ox + 604, 404 + dy); ctx.stroke(); }
    for (let b = 0; b < 4; b++) {
      const bx = ox + 120 + b * 100, by = 428 - Math.sin((b * 100 + 120) / 600 * Math.PI) * -1 + (b === 1 || b === 2 ? 10 : 12);
      const scare = t - (HIT + b * 0.04);
      if (scare < 0) { ctx.fillStyle = b % 2 ? "#2d2a3a" : "#7a4a2a"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(bx, by - 6 + Math.abs(Math.sin(t * 3 + b)) * -1, 7, 5, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(bx - 7, by - 10, 3.5, 0, 7); ctx.fill(); ctx.stroke(); }
      else if (scare < 4) bird(ctx, bx - scare * 110, by - scare * 130 - 6, t * 1.6 + b, 1.2);
    }
  }
  ctx.restore();
  // road (action layer f=1)
  ctx.save(); ctx.translate(-cx, 0);
  ctx.fillStyle = "#6c6a7a"; ctx.fillRect(cx - 50, 780, W + 100, 200);
  ctx.fillStyle = "#807e90"; ctx.fillRect(cx - 50, 780, W + 100, 12);
  ctx.fillStyle = "#f4e9b8"; for (let x = Math.floor((cx - 100) / 90) * 90; x < cx + W + 100; x += 90) ctx.fillRect(x, 938, 52, 8);
  ctx.fillStyle = "#5c5a6c"; for (let i = 0; i < 18; i++) ctx.fillRect(Math.floor(cx / 140) * 140 + i * 91 % 700 - 40, 800 + (i * 37) % 150, 22, 3);
  // grass tufts swaying left in the wind
  for (let x = Math.floor((cx - 60) / 64) * 64; x < cx + W + 60; x += 64) {
    ctx.strokeStyle = "#4f9a46"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let b = 0; b < 3; b++) { ctx.beginPath(); ctx.moveTo(x + b * 6, 782); ctx.quadraticCurveTo(x + b * 6 - 3, 768, x + b * 6 - 9 + Math.sin(t * 3 + x * 0.05 + b) * 3, 762 - b * 2); ctx.stroke(); }
  }
  // rickshaw on the far lane
  rickshaw(ctx, rickX(t), GY - 36, t);
  // ambulance (far lane)
  ambulance(ctx, t);
  ctx.restore();
}

function rickshaw(ctx: Ctx, x: number, gy: number, t: number) {
  const a = -x / 30;
  ctx.save(); ctx.translate(x, gy);
  ctx.fillStyle = "rgba(20,10,40,.28)"; ctx.beginPath(); ctx.ellipse(10, 2, 80, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.lineCap = "round";
  wheel(ctx, -52, -22, 22, a); wheel(ctx, 44, -22, 22, a); wheel(ctx, 100, -22, 22, a);
  // frame
  ctx.beginPath(); ctx.moveTo(44, -22); ctx.lineTo(30, -66); ctx.lineTo(0, -52); ctx.lineTo(44, -22); ctx.moveTo(30, -66); ctx.lineTo(44, -92); ctx.lineTo(58, -92); ctx.stroke();
  // pedal crank
  ctx.beginPath(); ctx.moveTo(26 + Math.cos(a) * 13, -22 + Math.sin(a) * 9); ctx.lineTo(26 - Math.cos(a) * 13, -22 - Math.sin(a) * 9); ctx.stroke();
  // passenger cart w/ hood
  ctx.fillStyle = "#e0452e"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(56, -70, 76, 34, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.moveTo(58, -70); ctx.quadraticCurveTo(95, -130, 134, -70); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#3a9ad9"; ctx.fillRect(62, -64, 64, 6);
  // bell ring flashes
  if (Math.sin(t * 3.7) > 0.93) { ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(60, -96, 12, -0.6, 0.6); ctx.stroke(); }
  ctx.restore();
}

function ambulance(ctx: Ctx, t: number) {
  if (t < 18.0 || t > 22.2) return;
  const s = Math.max(0, t - 18.9);
  const cx = t < 18.9 ? 437.5 + 350 * (t - 18.9) : 437.5 + 350 * Math.min(s, 0.9) - (350 * Math.min(s, 0.9) ** 2) / 1.8;
  const ly = GY - 38;
  const pitch = 0.025 * sstep(seg(t, 18.95, 19.15)) * (1 - sstep(seg(t, 19.6, 19.9)));
  const open = sstep(seg(t, 19.8, 20.15));
  ctx.save(); ctx.translate(cx, ly); ctx.rotate(pitch);
  ctx.fillStyle = "rgba(20,10,40,.3)"; ctx.beginPath(); ctx.ellipse(-8, 0, 150, 7, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4;
  // box body
  ctx.fillStyle = "#f6f7fb"; ctx.beginPath(); ctx.roundRect(-130, -124, 190, 100, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#d0d6e4"; ctx.fillRect(-126, -48, 182, 20);
  ctx.fillStyle = "#e0262e"; ctx.fillRect(-126, -78, 182, 14);
  // cab
  ctx.fillStyle = "#f6f7fb"; ctx.beginPath(); ctx.moveTo(60, -124); ctx.lineTo(104, -124); ctx.quadraticCurveTo(128, -100, 132, -64); ctx.lineTo(132, -24); ctx.lineTo(60, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#79c7f0"; ctx.beginPath(); ctx.moveTo(68, -116); ctx.lineTo(102, -116); ctx.quadraticCurveTo(120, -96, 124, -72); ctx.lineTo(68, -72); ctx.closePath(); ctx.fill(); ctx.stroke();
  // cross + text
  ctx.fillStyle = "#e0262e"; ctx.fillRect(-60, -112, 14, 36); ctx.fillRect(-71, -101, 36, 14);
  ctx.fillStyle = "#1d1530"; ctx.font = `800 14px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("ট্রমা সেন্টার", 2, -92); ctx.font = "800 11px sans-serif"; ctx.fillText("AMBULANCE • ICU", 2, -58 + 4);
  // light bar flashing
  const f = Math.floor(t * 6) % 2;
  ctx.fillStyle = f ? "#ff2a3a" : "#4a6bff"; ctx.fillRect(-20, -134, 40, 10); ctx.fillStyle = f ? "#4a6bff" : "#ff2a3a"; ctx.fillRect(20, -134, 36, 10);
  ctx.fillStyle = f ? "rgba(255,40,60,.22)" : "rgba(70,100,255,.22)"; ctx.beginPath(); ctx.arc(0, -130, 70, 0, 7); ctx.fill();
  // rear door (functional): dark interior with stretcher bed + door leaf swinging open
  if (open > 0) {
    ctx.fillStyle = "#2b2a3a"; ctx.fillRect(-130, -118, 30, 90);
    ctx.fillStyle = "#cfd6e4"; ctx.fillRect(-128, -58, 28, 8); ctx.fillStyle = "#6fe08a"; ctx.fillRect(-126, -104, 14, 10);
    ctx.fillStyle = "#f6f7fb"; ctx.beginPath(); ctx.moveTo(-130, -124); ctx.lineTo(-130 - 46 * Math.sin(open * 1.5), -124 - 6 * open); ctx.lineTo(-130 - 46 * Math.sin(open * 1.5), -34 + 6 * open); ctx.lineTo(-130, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  // wheels roll without sliding (angle = distance / radius)
  ctx.save(); ctx.translate(cx, ly); ctx.rotate(pitch); wheel(ctx, -78, -24, 25, cx / 25); wheel(ctx, 86, -24, 25, cx / 25); ctx.restore();
}

export function drawBorderFX(ctx: Ctx, t: number, ss: SS) {
  // running dust & skid
  if (t > 10.3 && t < 12.9) for (let j = 0; j < 4; j++) { const tp = Math.floor(t / 0.17) * 0.17 - j * 0.17; if (tp > 10.2 && tp < 12.85) dust(ctx, karmiX(tp) - 14, GY + 2, t - tp, tp * 10, 3, "rgba(225,210,180,", 0.5); }
  if (t > 12.4 && t < 13.4) dust(ctx, karmiX(12.6) + 20, GY + 4, t - 12.5, 5, 9, "rgba(225,210,180,", 0.9);
  // impact star + dust where the worker lands
  impact(ctx, 478, GY - 150, t - HIT, 1.3);
  dust(ctx, 420, GY + 2, t - 19.1, 17, 10, "rgba(225,210,180,", 1);
  if (t > 19.5 && t < 19.8) { const k = (t - 19.5) / 0.3; ctx.fillStyle = `rgba(255,255,255,${1 - k})`; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(420 - 70 + hash(i) * 110, GY - 90 + hash(i + 4) * 40 - k * 20, 14 + k * 26, 0, 7); ctx.fill(); } }
  // bouquet physics + falling petals
  if (t >= HIT) {
    let x = 505, y = GY - 140, vx = -150, vy = -340, a = 0, bounced = 0;
    const tau = t - HIT, dt = 1 / 120;
    for (let s = 0; s < tau; s += dt) { vy += 900 * dt; x += vx * dt; y += vy * dt; a += 9 * dt * (y < GY - 10 ? 1 : 0.05); if (y > GY - 6 && vy > 0) { y = GY - 6; vy = -vy * 0.38; vx *= 0.6; bounced++; if (bounced > 3) { vy = 0; vx = 0; } } }
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = "#ff9ec4"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(4, 8); ctx.lineTo(14, -18); ctx.lineTo(-14, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const [fx, fy, c] of [[-8, -24, "#ff4d4d"], [4, -28, "#ffd23f"], [10, -22, "#ff7ad9"]] as [number, number, string][]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(fx, fy, 7, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    for (let i = 0; i < 16; i++) {
      let px = 500, py = GY - 140 - hash(i) * 40, pvx = -220 * hash(i + 1) - 30, pvy = -300 * hash(i + 2) - 40;
      for (let s = 0; s < tau; s += dt) { if (py >= GY - 2) break; pvy += 260 * dt; pvx *= 0.992; px += (pvx + Math.sin(s * 9 + i) * 40) * dt; py += Math.min(pvy, 70) * dt; }
      ctx.fillStyle = ["#ff4d4d", "#ffd23f", "#ff7ad9", "#fff"][i % 4]; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(px, Math.min(py, GY - 2), 6, 3.5, i + t * (py < GY - 3 ? 4 : 0), 0, 7); ctx.fill(); ctx.stroke();
    }
  }
}

export function drawBorderFG(ctx: Ctx, t: number, ss: SS) {
  const cx = ss.camX;
  // foreground pole & wires (f=1.6) pass in front for depth
  const per = 1300;
  const px = mod(900 - cx * 1.6, per) - 200;
  ctx.fillStyle = "#4a3a28"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.fillRect(px, -10, 36, 980); ctx.strokeRect(px, -10, 36, 980); ctx.fillRect(px - 60, 90, 156, 16); ctx.strokeRect(px - 60, 90, 156, 16);
  ctx.strokeStyle = "#2a2733"; ctx.lineWidth = 3;
  for (const dx of [-50, 80]) { ctx.beginPath(); ctx.moveTo(px + dx, 98); ctx.quadraticCurveTo(px + dx + 400, 150 + Math.sin(t * 1.4) * 6, px + dx + 800, 98); ctx.stroke(); }
  // drifting leaves (wind blows left, they fall slower than stones)
  for (let i = 0; i < 6; i++) {
    const p = frac(t * (0.13 + hash(i) * 0.08) + hash(i + 3));
    const x = W + 40 - p * (W + 140) + Math.sin(t * 2 + i) * 14, y = 200 + hash(i + 1) * 400 + p * 260 + Math.sin(t * 3 + i * 2) * 10;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); ctx.fillStyle = i % 2 ? "#8fbf3a" : "#c9a23a"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(0, 0, 9, 4, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  // foreground grass blades
  ctx.strokeStyle = "#3f8a3a"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    const x = mod(i * 62 - cx * 1.7, W + 120) - 30;
    ctx.beginPath(); ctx.moveTo(x, 966); ctx.quadraticCurveTo(x - 4, 934, x - 16 + Math.sin(t * 3 + i) * 5, 920 - (i % 3) * 6); ctx.stroke();
  }
  if (t > 10.4 && t < 12.5) speedLines(ctx, t, -1, 0.35);
  // bubbles
  const c = cueAt(t, "karmi");
  if (c && t > 11) {
    const a = ss.actors.find((q) => q.key === "karmi")!.cs;
    bubble(ctx, c.text, a.x - ss.camX + 10, a.y - 260, a.x - ss.camX + 10, a.y - 215, clamp((t - c.t0) / 0.15));
  }
}
void sitPose; void kp; void lerp;
export type _D = Design;
