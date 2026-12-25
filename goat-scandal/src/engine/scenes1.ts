/* eslint-disable @typescript-eslint/no-explicit-any */
import { TAU, clamp, lerp, ease, seg, hash, setLight, faceAt, blinkAt, FKey, expr, LIGHT } from "./core";
import { Ctx, drawGoat, lerpPose } from "./rig";
import { actor, keyPose, walkCycle, idlePose, G, LOOKS, villager } from "./anim";
import { Cam, beginCam, layer, haatBack, haatCrowdMid, haatFront, FONT, cup, steam, phone, floatEmoji, fall, sparkText, banner, dust, rect, poly, circ, gust, GY } from "./world";

export const S: any = { cupX: 200, cupY: 1150 };

export function goatA(ctx: Ctx, o: any) {
  const seed = o.seed ?? 1;
  const face = faceAt(o.keys ?? [[0, "smug"]], o.t, seed);
  if (o.lx !== undefined) face.lx = o.lx;
  const blink = blinkAt(o.t, seed + 5);
  return drawGoat(ctx, { x: o.x, ground: o.ground ?? GY, scale: o.scale ?? 1.5, facing: o.facing ?? 1, t: o.t, walk: o.walk ?? 0, moving: o.moving ?? 0, chew: o.chew ?? 1, ear: o.ear ?? 0, nod: o.nod ?? 0, tilt: o.tilt ?? 0, tag: o.tag ?? "price", swing: (o.swing ?? 0) + Math.sin(o.t * 1.9 + seed) * 0.03, bounce: o.bounce ?? 0, face, blink: o.wink ? 0 : blink, wink: o.wink ?? 0, laugh: o.laugh ?? 0, look: o.look ?? 0 }, FONT);
}
export const swingAt = (t: number, t0: number, A: number) => (t < t0 ? 0 : A * Math.exp(-(t - t0) * 1.1) * Math.sin((t - t0) * 7));
export function sitPose(ground: number, scale: number, lean = 0.05): any {
  return { hipY: ground - 110.4 * scale, lL: [1.5, 1.5], lR: [1.5, 1.5], lean, ground };
}
export function flashOverlay(ctx: Ctx, a: number, col = "255,255,255") {
  if (a <= 0) return; ctx.fillStyle = `rgba(${col},${clamp(a, 0, 1)})`; ctx.fillRect(0, 0, 1080, 1920);
}

// ============ SCENE 1 — HOOK (0–5) ============
export function sceneHook(ctx: Ctx, t: number) {
  setLight(1, 0.8);
  const k = ease(t / 5);
  const cam: Cam = { x: 540 + k * 30, y: 960, z: 1 + 0.2 * k, shake: t > 3.05 && t < 3.3 ? 5 : 0 };
  beginCam(ctx, cam, t);
  haatBack(ctx, cam, t, { carpet: true });
  haatCrowdMid(ctx, cam, t, { x: 560, from: 2.0, to: 5, keys: [[0, "neutral"], [2.0, "shock"], [3.2, "laugh"]] });
  // customer who drops his tea
  const cp: any = keyPose({ x: 170, ground: GY, scale: 1.4, facing: 1, yaw: 0.5, ...G.phoneHold, aR: [1.1, 1.7] }, [[0, { aR: [1.1, 1.7] }], [1.7, { aR: [1.1, 1.7] }], [2.0, { aL: [2.6, 0.4], aR: [2.6, 0.4], handL: "open", handR: "open", lean: -0.12, headTilt: -0.1 }]], t);
  const cj = actor(ctx, villager(3), { ...idlePose(t, 2), ...cp, x: 170, ground: GY, scale: 1.4 }, { t, keys: [[0, "pleased"], [1.9, "shock"], [2.8, "gasp"]], seed: 3 });
  if (t < 1.85) { S.cupX = cj.handR.x + 16; S.cupY = cj.handR.y - 6; cup(ctx, S.cupX, S.cupY, 0.1, 1.5); steam(ctx, S.cupX, S.cupY - 30, t, gust(t)); }
  else {
    const f = fall(t, 1.85, S.cupY, GY + 4, 0.35);
    cup(ctx, S.cupX + (t - 1.85) * 40 * Math.min(1, 0.6), f.y, (t - 1.85) * 5 * (f.hit ? 0.4 : 1), 1.5);
    if (f.hit) { // spilled tea puddle + rising steam
      ctx.fillStyle = "#b9742f"; ctx.beginPath(); ctx.ellipse(S.cupX + 60, GY + 12, 40 * Math.min(1, (t - 2) * 2), 9, 0, 0, TAU); ctx.fill();
      steam(ctx, S.cupX + 60, GY, t, gust(t), 4);
    }
  }
  // the G.O.A.T — stares straight into the camera, chewing
  const gj = goatA(ctx, { x: 470, scale: 1.5, t, keys: [[0, "smug"], [2.0, "sly"], [3.0, "proud"]], chew: t, swing: swingAt(t, 0.1, 0.35) + swingAt(t, 3.1, 0.3), nod: t > 3.0 ? Math.sin((t - 3) * 14) * Math.exp(-(t - 3) * 3) : 0, ear: Math.sin(t * 3) * 0.1, laugh: t > 3.1 && t < 3.9 ? 0.7 : 0 });
  void gj;
  // Ifat — sunglasses, victory index finger
  const ip: any = keyPose({ x: 900, ground: GY, scale: 1.5, facing: -1, yaw: 0.25 }, [[0, { aR: [-0.1, 0.3], lean: 0 }], [0.6, { aR: [-0.2, 0.9], lean: -0.03 }], [1.1, { aR: [2.75, 0.15], handR: "point", lean: -0.06, headTilt: -0.1 }], [5, { aR: [2.7, 0.2], handR: "point", lean: -0.05, headTilt: -0.1 }]], t);
  actor(ctx, "ifat", { ...idlePose(t, 5), ...ip, shades: "on", x: 900, ground: GY }, { t, keys: [[0, "smug"], [1.1, "proud"]], seed: 1 });
  haatFront(ctx, cam, t);
  ctx.restore();
  if (t > 3.05) sparkText(ctx, "ম্যা-আ-আ!", 520, 760, 120, "#ffe14a", -0.08 + Math.sin(t * 30) * 0.02, clamp((3.9 - t) * 3, 0, 1));
  flashOverlay(ctx, t > 3.0 ? 1 - (t - 3.0) * 6 : 0);
}

// ============ SCENE 2 — BUILDUP (5–22) ============
export function sceneBuildup(ctx: Ctx, t: number) {
  setLight(1, 0.8);
  const pan1 = ease(seg(t, 10.4, 12.0)), pan2 = ease(seg(t, 15.2, 16.6));
  const camX = lerp(lerp(620, 1260, pan1), 560, pan2);
  const push = ease(seg(t, 16, 20));
  const cam: Cam = { x: camX, y: lerp(960, 960, push), z: lerp(1.05, 1.5, push), shake: 0 };
  beginCam(ctx, cam, t);
  haatBack(ctx, cam, t);
  haatCrowdMid(ctx, cam, t);
  // ---- goat ----
  const gx = 740;
  const gkeys: FKey[] = [[5, "smug"], [7.6, "bored"], [8.2, "disgust", 0.7, 0.4], [10, "deadpan"], [16, "smug"], [19, "sly"]];
  goatA(ctx, { x: gx, scale: 1.45, t, keys: gkeys, chew: t, swing: swingAt(t, 8.1, 0.3) + swingAt(t, 5.2, 0.25), lx: t > 7 && t < 10.5 ? -0.9 : undefined, ear: t > 8 && t < 9 ? 0.5 : Math.sin(t * 3) * 0.08 });
  // ---- Ifat: struts in, selfie, pat, wink, talk ----
  const walkEnd = 6.3;
  const wc = walkCycle(Math.min(t, walkEnd) - 5, "strut", "ifat-b");
  const ix = t < walkEnd ? -150 + wc.speed * 1.5 * (t - 5) : -150 + wc.speed * 1.5 * (walkEnd - 5);
  const base: any = { x: Math.min(ix, 410), ground: GY, scale: 1.5, facing: 1, yaw: 0.45 };
  const idle = idlePose(t, 5);
  const selfieP = { ...G.selfie, lean: -0.03, headTilt: 0.12 };
  let pose: any;
  const lipDur = 2.69;
  // his one line now starts at 20.96 (own character voice, every VO line at 1.25x),
  // so the turn-to-camera / shades-up / gesture beats moved with it (16.0 -> 19.8)
  if (t < walkEnd) pose = { ...wc.pose, ...base, shades: "on" };
  else if (t < 19.8) {
    const pat = t > 7.4 && t < 8.8 ? { aL: [1.35 + Math.sin((t - 7.4) * 11) * 0.13, 0.25] as [number, number], handL: "open", lean: 0.05 } : {};
    pose = keyPose({ ...base, ...idle, shades: "on" }, [[walkEnd, { ...wc.pose, ...base }], [walkEnd + 0.4, { ...idle, ...selfieP, ...base }], [14, { ...idle, ...selfieP, ...base }], [15.4, { ...idle, ...base, aR: [0.2, 0.3], handR: "fist", lean: 0 }]], t);
    pose = { ...pose, ...pat, shades: "on" };
  } else {
    // turn to camera, flip shades up, wink, speak with a showman chest-out
    const sunUp = t > 19.95;
    const faceCam = ease(seg(t, 19.4, 20.2));
    pose = keyPose({ ...base, ...idle }, [[19.8, { ...idle, x: base.x, yaw: lerp(0.45, 0.12, faceCam) }], [19.95, { aR: [2.3, 1.2], handR: "open" }], [20.3, { aR: [0.2, 0.3], lean: -0.06, yaw: 0.12 }], [20.95, { aR: [1.0, 1.0], handR: "open", aL: [0.8, 1.0], handL: "open", lean: -0.07 }], [21.6, { aR: [1.25, 0.9], handR: "point", aL: [0.5, 0.5], lean: -0.1 }], [22.2, { aR: [0.9, 1.2], handR: "open", aL: [1.0, 0.9], handL: "open", lean: -0.08 }], [22.5, { aR: [0.3, 0.4], lean: -0.05 }]], t);
    pose = { ...pose, shades: sunUp ? "up" : "on", wink: t > 20.3 && t < 20.65 ? 1 : 0, yaw: lerp(0.45, 0.12, faceCam), x: base.x, ground: GY, scale: 1.5, facing: 1 };
  }
  const ikeys: FKey[] = [[5, "smug"], [8, "proud"], [11, "pleased"], [15.5, "smug"], [18.3, "proud"], [20.3, "proud"], [21.0, "joy", 0.7], [22.6, "proud"]];
  const ij: any = actor(ctx, "ifat", { ...pose }, { t, keys: ikeys, seed: 1, lip: ["পনেরো লাখের ছাগল, বারো লাখে পেয়ে গেছি!", 20.96, lipDur], blinkExtra: [19.9] });
  if (t >= 6.7 && t < 15) { phone(ctx, ij.handR.x + 24, ij.handR.y - 6, 0.05, t, "cam", 1.35); floatEmoji(ctx, ["❤️", "🔥", "😍", "💸"], ij.handR.x + 50, ij.handR.y - 90, t, 7); }
  // ---- crowd with calculators / farmer counting cash ----
  const people = [{ x: 960, l: villager(11), sc: 1.4 }, { x: 1180, l: villager(15), sc: 1.45 }, { x: 1400, l: villager(8), sc: 1.4 }];
  people.forEach((p, i) => {
    const hairPull = t > 13.6 + i * 0.35;
    const pp: any = hairPull ? { ...G.handsHead, lean: -0.05 } : { aR: [0.9 + Math.sin(t * 9 + i) * 0.03, 1.9], handR: "fist", aL: [0.6, 1.8], handL: "fist", headNod: 0.6, lean: 0.06 };
    const pj: any = actor(ctx, p.l, { ...idlePose(t, i + 3), ...pp, x: p.x, ground: GY + i * 6, scale: p.sc, facing: -1, yaw: 0.5 }, { t, keys: [[0, "think"], [12.5, "worry"], [13.6 + i * 0.35, "shock"], [15, "pain", 0.7]], seed: i + 10 });
    if (!hairPull) phone(ctx, pj.handR.x - 4, pj.handR.y - 20, -0.2, t, "calc", 1.5, false);
    else { ctx.font = "70px sans-serif"; ctx.textAlign = "center"; ctx.globalAlpha = clamp(1 - ((t - 13.6 - i * 0.35) % 1.5) * 0.5, 0, 1); ctx.fillText("❓", pj.head.x + (i - 1) * 20, pj.head.y - 110 - ((t * 60 + i * 40) % 40)); ctx.globalAlpha = 1; }
  });
  // farmer counting notes
  const fx = 1640;
  const fp: any = { ...idlePose(t, 9), aR: [1.0 + Math.sin(t * 8) * 0.06, 1.7], handR: "open", aL: [0.9, 1.7], handL: "fist", lean: 0.05, headNod: 0.7 };
  const fj: any = actor(ctx, "farmer", { ...fp, x: fx, ground: GY, scale: 1.5, facing: -1, yaw: 0.5 }, { t, keys: [[0, "pleased"], [12, "joy", 0.7]], seed: 7 });
  for (let i = 0; i < 4; i++) { const q = (t * 3 + i * 0.27) % 1; ctx.save(); ctx.translate(fj.handL.x - 20, fj.handL.y - 12 - i * 5); ctx.rotate(-0.2 + q * 0.5 * (i % 2 ? 1 : -1)); rect(ctx, -34, -16, 68, 32, i % 2 ? "#8fd28a" : "#b9e0a0", 3); circ(ctx, 0, 0, 7, "#5aa86a", 2); ctx.restore(); }
  haatFront(ctx, cam, t);
  ctx.restore();
}

// ============ ENDING (102–118 + end card) ============
export function sceneEnding(ctx: Ctx, t: number, frozen = false) {
  setLight(1, 0.8);
  const tt = frozen ? 109.2 : t;
  const zoom = ease(seg(t, 104.5, 109.2));
  const cam: Cam = { x: lerp(560, 790, zoom), y: lerp(960, 1050, zoom), z: lerp(1.0, 2.9, zoom), shake: 0 };
  const bt = t; // background keeps running even when the goat is frozen
  beginCam(ctx, cam, bt);
  haatBack(ctx, cam, bt, {});
  haatCrowdMid(ctx, cam, bt);
  const wink = !frozen && t > 108.0 && t < 108.5 ? 1 : frozen ? 0 : 0;
  const keys: FKey[] = [[102, "smug"], [105, "sly"], [108.0, "proud"], [109.2, "smirk", 1, 0.3]];
  goatA(ctx, { x: 560, scale: 1.5, t: tt, keys, tag: "cuffs", chew: frozen ? 0 : tt, swing: frozen ? 0.15 : swingAt(t, 102.2, 0.4) + swingAt(t, 109.0, 0.3), wink: frozen ? 0.0 : wink, nod: !frozen && t > 109 ? Math.sin((t - 109) * 14) * Math.exp(-(t - 109) * 3) : 0, laugh: !frozen && t > 109 && t < 109.6 ? 0.5 : 0, ear: Math.sin(tt * 3) * 0.1 });
  haatFront(ctx, cam, bt);
  ctx.restore();
  if (t > 109 && t < 110) sparkText(ctx, "ম্যা!", 700, 700, 150, "#ffe14a", 0.1, clamp((110 - t) * 3, 0, 1));
  void expr; void poly; void dust; void banner; void lerpPose; void LIGHT; void hash; void TAU; void LOOKS;
}
