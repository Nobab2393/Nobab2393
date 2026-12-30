import { clamp, keys, pendulum, rnd, sstep, prog, fract } from "../math";
import { OUT, P, track, jumpPose, gait, lerpPose, STAND_HY, type Ctx, type Light, type Pose } from "../person";
import { faceTrack, visemeTrack, type Face } from "../face";
import { drawGoat, goatTrack, drawAnimal } from "../goat";
import { IFAT, SELLER, CHACHA, extra } from "../cast";
import { W, bands, sun, clouds, birds, tree, banner, bunting, stall, dust, smoke, layer, crowd, rr, txt, circ, phone, type Cam } from "../world";
import type { SceneDef } from "../engine";
import { person, moveX, walkPose, velOf, vo, steps } from "./common";

export const LM: Light = { dir: 1, len: 0.75 };
const WIND = 1;

function vis(camX: number, f: number, pad = 380) { return [camX * f - pad, camX * f + W + pad] as const; }

export function marketBackdrop(c: Ctx, t: number, camX: number) {
  bands(c, -400, 980, ["#78c8f2", "#8fd3f6", "#a6ddf9", "#bde6fb", "#d3effd"], -600, W + 4000);
  sun(c, 210, 250, 78, "#ffe27a", t);
  clouds(c, t, camX, 180, 4, 9);
  birds(c, t, 2, 330, 3);
  layer(c, camX, 0.18, () => {
    const [a, b] = vis(camX, 0.18);
    for (let i = Math.floor(a / 250) - 1; i < b / 250 + 1; i++) tree(c, i * 250 + 40, 1010, 0.72 + rnd(i + 3) * 0.25, t, WIND, i, "#6cb86a", "#4b9650");
  });
  layer(c, camX, 0.5, () => {
    const [a, b] = vis(camX, 0.5);
    const cols = ["#ef5b4c", "#3f9be0", "#f2b630", "#4fb36a"];
    for (let i = Math.floor(a / 380) - 1; i < b / 380 + 1; i++) stall(c, i * 380, 1130, 300, cols[((i % 4) + 4) % 4], t, i);
    for (let i = Math.floor(a / 1000) - 1; i < b / 1000 + 1; i++) {
      banner(c, i * 1000 + 70, 560, 820, 130, t, "#d8321f", "ঈদ স্পেশাল ছাগল-গরুর হাট", WIND, 56, "#fff6c4");
      bunting(c, i * 1000, i * 1000 + 1000, 500, t, WIND);
    }
  });
  // ground
  bands(c, 1180, 2100, ["#d9b97e", "#d1b075", "#c9a86c", "#c1a064"], -600, W + 4000);
  layer(c, camX, 1, () => {
    const [a, b] = vis(camX, 1, 100);
    c.strokeStyle = "rgba(120,86,40,0.45)"; c.lineWidth = 5; c.lineCap = "round";
    for (let i = Math.floor(a / 120); i < b / 120; i++) {
      const x = i * 120 + rnd(i) * 80, y = 1260 + rnd(i * 2) * 560;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y - 12); c.moveTo(x + 8, y); c.lineTo(x + 20, y - 16); c.stroke();
    }
  });
  // background animals alive: graze, ear flick, tail swish, wander
  layer(c, camX, 0.78, () => {
    const [a, b] = vis(camX, 0.78);
    for (let i = Math.floor(a / 330) - 1; i < b / 330 + 1; i++) {
      const k = ((i % 4) + 4) % 4;
      drawAnimal(c, { kind: k % 2 ? "goat" : "cow", x: i * 330 + 120 + Math.sin(t * 0.2 + i) * 14, ground: 1225 + (k % 2) * 10, s: 0.58, t, seed: i * 3 + 1, facing: k < 2 ? 1 : -1, graze: k !== 3, light: LM });
    }
  });
  // far crowd: walking, chatting, reacting
  layer(c, camX, 0.85, () => {
    const [a, b] = vis(camX, 0.85, 200);
    for (let i = Math.floor(a / 260) - 1; i < b / 260 + 1; i++) {
      const sd = i + 40;
      const acts = ["idle", "phone", "whisper", "think", "arms"] as const;
      const walker = ((i % 3) + 3) % 3 === 0;
      const speed = 38 + rnd(i) * 20;
      const sc = 0.66;
      if (walker) {
        const x = i * 260 + 130 + t * speed * (i % 2 ? -1 : 1) * 0.6;
        crowd(c, { seed: sd, x, gy: 1262, t, facing: i % 2 ? -1 : 1, scale: sc, walkDist: (t * speed * 0.6) / sc, vel: speed * 0.6, light: LM, mood: "polite" });
      } else crowd(c, { seed: sd, x: i * 260 + 130, gy: 1255, t, scale: sc, act: acts[((i % 5) + 5) % 5], mood: ["gape", "polite", "suspicious", "laugh", "think"][((i * 7) % 5 + 5) % 5], facing: rnd(i) > 0.5 ? 1 : -1, light: LM });
    }
  });
}
export function marketFront(c: Ctx, t: number, camX: number, passT?: [number, number]) {
  layer(c, camX, 1.35, () => {
    const [a, b] = vis(camX, 1.35, 100);
    for (let i = Math.floor(a / 900) - 1; i < b / 900 + 1; i++) {
      const x = i * 900 + 300;
      c.fillStyle = "#8a6a45"; c.strokeStyle = OUT; c.lineWidth = 7;
      c.fillRect(x, 1760, 22, 220); c.strokeRect(x, 1760, 22, 220);
      c.beginPath(); c.moveTo(x + 22, 1790); c.quadraticCurveTo(x + 450, 1840 + Math.sin(t * 1.2 + i) * 4, x + 900, 1790); c.lineWidth = 8; c.strokeStyle = "#caa86a"; c.stroke();
    }
  });
  if (passT && t > passT[0] && t < passT[1]) {
    const k = prog(t, passT[0], passT[1]);
    const sp = extra(77);
    const x = -250 + k * 1600;
    crowd(c, { seed: 77, x, gy: 1960, t, scale: 1.55, walkDist: (x + 250) / 1.55, vel: 800, facing: 1, spec: { ...sp, shirt: "#6a4fa0", shirtShade: "#4b377a" }, light: LM, alpha: 0.95, mood: "polite" });
  }
}
function flash(c: Ctx, a: number) { if (a > 0.01) { c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(-600, -400, W + 1400, 2800); } }

export const comments = ["ভাই কিংবদন্তি ", "ছাগলটা সুন্দর", "দামটা দেখেছিস?! ", "", "বস! "];
function floatComments(c: Ctx, x: number, y: number, t: number, t0: number, t1: number) {
  if (t < t0 || t > t1) return;
  for (let i = 0; i < 5; i++) {
    const age = fract((t - t0) / 2.6 + i / 5);
    const a = Math.sin(age * Math.PI);
    const px = x - 110 + ((i * 97) % 220) * (i % 2 ? 1 : -0.4) + Math.sin(age * 5 + i) * 14;
    const py = y - 40 - age * 330;
    c.save(); c.globalAlpha = clamp(a * 1.6, 0, 1); c.font = "800 32px 'Noto Sans Bengali','Hind Siliguri','Nirmala UI',sans-serif";
    const w = c.measureText(comments[i]).width + 36;
    rr(c, px - w / 2, py - 28, w, 56, 28, "#ffffff", OUT, 5);
    c.fillStyle = OUT; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(comments[i], px, py + 2); c.restore();
  }
}

/* ═════════════ HOOK ═════════════ */
const HOOK_DUR = 9.4;
const gHook = (t: number) => goatTrack(t, [[0, "deadpan"], [0.85, "bleat", 0.1], [1.7, "contempt", 0.3], [2.0, { lid: 0.62, eye: 0.04, slant: -0.2, smirk: 0.4 }, 0.22], [2.45, "contempt", 0.3], [5.2, "chew", 0.6], [7.4, "contempt", 0.6]]);
export function renderHook(c: Ctx, t: number, cam: Cam) {
  marketBackdrop(c, t, cam.x);
  c.save(); c.translate(-cam.x, 0);
  // seller hawking (closed-mouth: VO is playing)
  crowd(c, { seed: 11, x: 1010, gy: 1300, t, facing: -1, scale: 0.86, spec: SELLER, act: "cheer", mood: "grin", light: LM });
  crowd(c, { seed: 21, x: 80, gy: 1340, t, facing: 1, scale: 0.92, act: "gasp", mood: "gape", light: LM });
  crowd(c, { seed: 22, x: 230, gy: 1300, t, facing: 1, scale: 0.84, act: "whisper", mood: "suspicious", light: LM });
  crowd(c, { seed: 23, x: 690, gy: 1290, t, facing: -1, scale: 0.78, act: "phone", mood: "gape", light: LM });
  crowd(c, { seed: 24, x: 800, gy: 1275, t, facing: -1, scale: 0.74, act: "think", mood: "calc", light: LM });
  const swing = pendulum(t, [[0.9, 0.14], [3.6, 0.05], [5.4, 0.06]], 1.35, 1.1) + Math.sin(t * 1.1) * 0.01;
  const gx = 640;
  drawGoat(c, { x: gx, ground: 1390, facing: -1, t, face: gHook(t), tag: "price", scale: 1.05, swing, yaw: 0, dip: Math.sin(t * 0.8) * 0.15 - (t > 5 ? 0.12 : 0), tilt: pendulum(t, [[0.9, 0.05]], 2, 2), light: LM, hoof: [0, 0, t > 6 && t < 6.5 ? 0.4 * Math.sin(((t - 6) / 0.5) * Math.PI) : 0, 0], tailFlick: t > 4.2 && t < 4.5 ? 1 : 0 });
  const ix = 930;
  person(c, IFAT, {
    x: ix, gy: 1400, facing: -1, t, seed: 2, light: LM,
    pose: (u) => track(u, [
      [0, { hRw: 1, hRx: 125, hRy: -340, lean: -0.04, neck: -0.04, yaw: 0.25, aLs: 0.35, aLe: 0.7, byaw: 0.7 }],
      [1.5, { hRw: 1, hRx: 130, hRy: -352 + 0, lean: -0.09, neck: -0.08, yaw: 0.2, aLs: 0.4, aLe: 0.8, byaw: 0.7 }],
      [3.2, { hRw: 1, hRx: 128, hRy: -350, lean: -0.1, neck: -0.05, yaw: 0.25, aLs: 1.45, aLe: 0.15, byaw: 0.7 }],
      [5.4, { hRw: 1, hRx: 118, hRy: -330, lean: -0.06, neck: 0.0, yaw: 0.45, aLs: 0.5, aLe: 1.0, byaw: 0.75 }],
      [9.4, { hRw: 1, hRx: 125, hRy: -345, lean: -0.1, neck: -0.07, yaw: 0.3, aLs: 0.3, aLe: 0.7, byaw: 0.7 }],
 ]),
    face: (u) => faceTrack(u, [[0, "proud"], [2.5, "smug", 0.6], [5, "grin", 0.8, 0.8], [8, "proud", 0.6]]),
    handR: (cc, x, y) => phone(cc, x + 4, y - 36, -0.12, "#cfe9ff", false, 0.95),
    blinks: [2.2, 5.0],
  });
  dust(c, 560, 1400, t, 5, 6, WIND, 160);
  dust(c, 940, 1410, t, 9, 3, WIND, 60);
  c.restore();
  marketFront(c, t, cam.x, [5.6, 7.8]);
  flash(c, Math.max(0, 0.55 - Math.abs(t - 1.62) * 3.2) + Math.max(0, 0.4 - Math.abs(t - 4.9) * 3));
}
export const hookScene: SceneDef = {
  id: "hook", name: "০০:০০ হুক — কোরবানির হাট", dur: HOOK_DUR, render: renderHook,
  cam: (t) => ({ x: t * 4, y: 0, z: 1 + t * 0.006, shake: 0 }), amb: "market", grade: ["#ffe8c0", 0.2],
  music: (t) => (t < 0.5 ? 0 : 0.55),
  texts: [{ t0: 0.15, t1: 3.9, text: "একটা ছাগলের দাম\n১৫ লাখ?! ", style: "hook", y: 270, size: 82 }],
  vo: [vo(0.3, "এই ছাগলটার দাম *পনেরো* *লাখ* টাকা।"), vo(2.9, "এই ছাগলটাই একজন বাবাকে দিয়ে নিজের ছেলেকে *অস্বীকার* করিয়েছিল।"), vo(6.4, "ছাগলের এত ক্ষমতা, অথচ সে শুধু *ঘাস* খায়।")],
  sfx: [{ t: 0.9, type: "bleat", vol: 0.9 }, { t: 1.0, type: "bell" }, { t: 1.62, type: "shutter" }, { t: 4.9, type: "shutter" }, { t: 4.4, type: "whoosh", vol: 0.3 }, { t: 5.9, type: "whoosh", vol: 0.4 }, ...steps(5.8, 7.6, 0.3, "sstep", 0.5)],
};

/* ═════════════ BUILD-UP ═════════════ */
const BUILD_DUR = 17.4;
const DLG1 = { t: 9.0, dur: 2.9, text: "পনেরো লাখের ছাগল, *বারো* *লাখে* পেয়ে গেছি!" };
const DLG1_TRACK = visemeTrack("পনেরো লাখের ছাগল, বারো লাখে পেয়ে গেছি!", DLG1.t + 0.05, DLG1.dur - 0.1);
const sellerX = (t: number) => moveX(t, 3.8, 7.0, -170, 770);

export function renderBuild(c: Ctx, t: number, cam: Cam) {
  marketBackdrop(c, t, cam.x);
  c.save(); c.translate(-cam.x, 0);
  // crowd reacts: gasp / laugh / calculating
  const late = t > 12.5;
  crowd(c, { seed: 31, x: 250, gy: 1310, t, facing: 1, scale: 0.9, act: t < 3 ? "whisper" : late ? "laugh" : "whisper", mood: late ? "laugh" : "suspicious", light: LM });
  crowd(c, { seed: 32, x: 345, gy: 1310, t, facing: -1, scale: 0.88, act: late ? "gasp" : "idle", mood: late ? "shock" : "gape", light: LM });
  crowd(c, { seed: 33, x: 480, gy: 1255, t, facing: 1, scale: 0.76, act: late ? "calc" : "think", mood: late ? "calc" : "think", light: LM });
  crowd(c, { seed: 34, x: 1075, gy: 1310, t, facing: -1, scale: 0.88, act: late ? "gasp" : "photo", mood: late ? "gape" : "grin", light: LM });
  crowd(c, { seed: 35, x: 1190, gy: 1300, t, facing: -1, scale: 0.86, act: "phone", mood: "surprise", light: LM });
  // chacha with calculator & the sad old umbrella
  const chaX = 110;
  const umb = t > 5.9;
  person(c, CHACHA, {
    x: chaX, gy: 1345, facing: 1, t, seed: 4, light: LM, scale: 0.97,
    pose: (u) => track(u, [
      [0, {}], [3.6, {}], [4.0, { hRw: 1, hRx: 100, hRy: -300, aLs: 0.5, aLe: 1.1, lean: 0.06, neck: 0.12 }],
      [5.6, { hRw: 1, hRx: 100, hRy: -300 + Math.sin(u * 25) * 6, aLs: 0.5, aLe: 1.1, lean: 0.06, neck: 0.12 }],
      [6.4, { aRs: 0.1, aRe: 0.4, aLs: 0.9, aLe: 0.5, lean: 0.12, neck: 0.3 }], [9, { aRs: 0.1, aRe: 0.4, aLs: 0.9, aLe: 0.5, lean: 0.12, neck: 0.3 }],
 ]),
    face: (u) => faceTrack(u, [[0, "polite"], [3.8, "calc", 0.4], [5.2, "shock", 0.12], [6.0, "sad", 0.6], [10, "shame", 0.7]]),
    handR: (cc, x, y) => { if (!umb) { rr(cc, x - 18, y - 44, 40, 56, 6, "#9aa3ad", OUT, 4); cc.fillStyle = "#cfeaa0"; cc.fillRect(x - 12, y - 38, 28, 14); } },
    handL: (cc, x, y) => { if (umb) { cc.save(); cc.translate(x, y); cc.rotate(0.2); cc.strokeStyle = OUT; cc.lineWidth = 12; cc.beginPath(); cc.moveTo(-6, 40); cc.lineTo(0, -90); cc.stroke(); cc.strokeStyle = "#3b3b48"; cc.lineWidth = 6; cc.stroke(); cc.fillStyle = "#3b3b48"; cc.beginPath(); cc.moveTo(0, -90); cc.lineTo(-22, -20); cc.lineTo(22, -26); cc.closePath(); cc.fill(); cc.stroke(); cc.beginPath(); cc.arc(-6, 44, 12, 0, Math.PI); cc.stroke(); cc.restore(); } },
  });
  smoke(c, chaX + 30, 1345 - 420, t, 5.2, 5);
  // the goat — silent comedian
  const swing = pendulum(t, [[3.0, 0.5], [12.6, 0.12]], 1.4, 1.1) + Math.sin(t * 1.1) * 0.01;
  const gYaw = keys(t, [[12.3, 0], [14.0, -0.95]]);
  drawGoat(c, {
    x: 690, ground: 1390, facing: -1, t, face: goatTrack(t, [[0, "contempt"], [2.9, { lid: 0.6, slant: -0.3, lx: 0.9, smirk: 0.3 }, 0.12], [4.6, "contempt", 0.4], [8.5, "chew", 0.5], [12.4, "bored", 0.8]]), tag: "price", scale: 1.05, swing,
    yaw: gYaw, dip: Math.sin(t * 0.8) * 0.1, tilt: pendulum(t, [[3.0, 0.32]], 3.2, 1.7), light: LM, hoof: [0, 0, 0, t > 3 && t < 3.5 ? Math.sin(((t - 3) / 0.5) * Math.PI) * 0.5 : 0],
  });
  const ix = 960;
  const pet = t > 1.5 && t < 3.0;
  const jt = clamp((t - 3.0) / 0.18);
  const J = person(c, IFAT, {
    x: ix, gy: 1400, facing: -1, t, seed: 2, light: LM, dlg: DLG1_TRACK, emo: 0.7,
    pose: (u) => track(u, [
      [0, { hRw: 1, hRx: 125, hRy: -345, lean: -0.05, neck: -0.04, yaw: 0.3, aLs: 0.3, aLe: 0.6, byaw: 0.7 }],
      [1.3, { hRw: 1, hRx: 125, hRy: -345, hLw: 0, aLs: 0.3, lean: 0.04, byaw: 0.7 }],
      [1.8, { hRw: 1, hRx: 125, hRy: -345, hLw: 1, hLx: 135 + 0, hLy: -372, lean: 0.14, neck: 0.04, byaw: 0.7 }],
      [2.9, { hRw: 1, hRx: 125, hRy: -345, hLw: 1, hLx: 150, hLy: -372, lean: 0.14, neck: 0.02, byaw: 0.7 }],
      [3.0, { hRw: 1, hRx: 125, hRy: -345, hLw: 1, hLx: 150, hLy: -372, lean: 0.14, byaw: 0.7 }],
      [3.2, { hRw: 1, hRx: 125, hRy: -345, hLw: 0, aLs: -0.7, aLe: 0.5, lean: -0.1, neck: -0.12, hx: 18, byaw: 0.7 }],
      [4.3, { hRw: 0, aRs: 0.2, aRe: 0.4, aLs: 0.1, aLe: 0.4, lean: -0.04, byaw: 0.75 }],
      [6.6, { hRw: 1, hRx: 92, hRy: -232, lean: 0.0, yaw: 0.6, aLs: 0.2, aLe: 0.4, byaw: 0.8 }],
      [7.6, { hRw: 1, hRx: 92, hRy: -232 + Math.sin(u * 9) * 8, lean: 0.0, yaw: 0.6, byaw: 0.8 }],
      [8.2, { hRw: 0, aRs: 0.1, aRe: 0.3, lean: 0.17, neck: -0.12, yaw: 0.05, hx: 16, byaw: 0.5 }],
      [11.9, { hRw: 0, aRs: 0.35, aRe: 0.9, aLs: 0.6, aLe: 1.0, lean: 0.15, neck: -0.1, yaw: 0.05, hx: 16, byaw: 0.5 }],
      [12.35, { hRw: 1, hRx: 150, hRy: -400, hLw: 1, hLx: 50, hLy: -470, lean: -0.08, neck: -0.1, yaw: 0.3, byaw: 0.6, hx: 0 }],
      [14.5, { hRw: 1, hRx: 150, hRy: -400, hLw: 0, aLs: 0.4, aLe: 0.8, lean: -0.1, neck: -0.12, yaw: 0.4, byaw: 0.7 }],
      [22, { hRw: 0, aRs: 0.0, aRe: 0.4, aLs: 0.5, aLe: 1.1, lean: -0.06, neck: -0.08, yaw: 0.5, byaw: 0.75 }],
 ]),
    face: (u) => {
      const f = faceTrack(u, [[0, "proud"], [2.6, "smug", 0.5], [3.0, "gape", 0.1], [3.8, "polite", 0.5], [4.5, "grin", 0.4, 0.7], [7.0, "smug", 0.5], [9.0, "proud", 0.3], [12.0, "grin", 0.3, 0.9], [16, "proud", 1.0]]);
      f.sunDrop = keys(u, [[7.8, 0], [8.5, 1], [12.0, 1], [12.3, 0]]);
      f.lx += keys(u, [[8.5, 0], [8.6, -0.5]]) * 0;
      return f;
    },
    handR: (cc, x, y) => { if (t < 4.3) phone(cc, x + 4, y - 36, -0.12, "#cfe9ff", false, 0.95); },
    blinks: [3.1, 8.9],
  });
  void jt; void pet;
  floatComments(c, J.handR.x, J.handR.y - 40, t, 0.4, 4.2);
  // seller walks across the front (full gait), handshakes
  const sx = sellerX;
  person(c, SELLER, {
    x: sx(t), gy: 1450, facing: 1, t, seed: 6, scale: 1.06, light: LM, vel: velOf(sx, t),
    pose: (u) => {
      const base = track(u, [[0, {}], [6.8, { hRw: 0 }], [7.0, { hRw: 1, hRx: 75, hRy: -262 }], [8.4, { hRw: 1, hRx: 75, hRy: -262 }], [8.9, { hRw: 0, aRs: 0.1 }], [22, { hRw: 0 }]]);
      if (u > 6.8 && u < 8.5) base.hRy += Math.sin((u - 7) * 11) * 12;
      return walkPose(sx, u, -170, {}, base);
    },
    face: (u) => faceTrack(u, [[0, "polite"], [6.8, "grin", 0.5, 0.8], [9, "joy", 0.8, 0.6]]),
  });
  dust(c, 560, 1400, t, 5, 4, WIND, 140);
  c.restore();
  marketFront(c, t, cam.x);
}
export const buildScene: SceneDef = {
  id: "build", name: "০০:০৩ বিল্ডআপ — গর্বের মুহূর্ত", dur: BUILD_DUR, render: renderBuild,
  cam: (t) => ({ x: keys(t, [[0, 0], [6.4, 50], [8.0, 230], [11.9, 230], [13.4, 30], [22, 70]]), y: keys(t, [[7.6, 0], [8.4, 20], [12, 20], [13.4, 0]]), z: keys(t, [[0, 1], [6.4, 1], [8.0, 1.3], [11.9, 1.3], [13.4, 1.0]]), shake: 0 }),
  amb: "market", grade: ["#ffe8c0", 0.18], music: (t) => (t > 8.6 && t < 12.2 ? 0.2 : 0.55),
  dlg: [{ t: DLG1.t, dur: DLG1.dur, who: "ifat", text: DLG1.text, pitch: 1.25 }],
  vo: [vo(3.6, "*২০২৪* সাল।"), vo(4.8, "ইফাত ভিডিওটা ছাড়ল।"), vo(6.2, "ভাবল, মানুষ বলবে *'বাহ,* *কী* *বড়লোক!'*"), vo(12.3, "মানুষ আসলেই কিছু একটা বলল।"), vo(14.4, "শুধু *'বাহ'* শব্দটা ছিল না।")],
  sfx: [{ t: 0.4, type: "ding" }, { t: 1.1, type: "ding" }, { t: 2.0, type: "notif", vol: 0.8 }, { t: 3.0, type: "bell" }, { t: 3.05, type: "bleat", vol: 0.8 }, { t: 3.15, type: "gasp", vol: 0.4 },
    ...steps(3.9, 7.0, 0.4, "sstep", 0.6), { t: 7.2, type: "pop", vol: 0.5 }, { t: 4.2, type: "tick" }, { t: 4.5, type: "tick" }, { t: 4.8, type: "tick" }, { t: 5.05, type: "tick" }, { t: 5.2, type: "boing", vol: 0.6 },
    { t: 12.1, type: "ting" }, { t: 12.9, type: "gasp", vol: 0.5 }, { t: 12.6, type: "cheer", vol: 0.5 }],
};

/* ═════════════ MOVEMENT + WORLD TEST (10 s) ═════════════ */
const TEST_DLG = { t: 7.5, dur: 2.7, text: "পনেরো লাখের ছাগল, *বারো* *লাখে* পেয়ে গেছি!" };
const TEST_TRACK = visemeTrack("পনেরো লাখের ছাগল, বারো লাখে পেয়ে গেছি!", TEST_DLG.t + 0.05, TEST_DLG.dur - 0.1);
const tx = (t: number) => {
  if (t < 1.6) return 250;
  if (t < 4.2) return moveX(t, 1.6, 4.2, 250, 760, false);
  if (t < 6.0) return moveX(t, 4.2, 6.0, 760, 1560, true);
  if (t < 6.9) return 1560 + sstep((t - 6.0) / 0.9) * 70;
  return 1630;
};
function testPose(t: number): Pose {
  if (t < 1.6) return track(t, [[0, { aRs: 0.1, lean: -0.04 }], [1.0, { aRs: 0.2, aRe: 0.9, aLs: 0.2, lean: -0.06 }], [1.6, {}]]);
  if (t < 4.2) return walkPose(tx, t, 250, {}, P());
  if (t < 6.0) return gait(Math.abs(tx(t) - 760) + 120, { run: true });
  if (t < 6.9) return jumpPose(prog(t, 6.05, 6.9), 160);
  return track(t, [[6.9, {}], [7.4, { aRs: 0.4, aRe: 1.0, lean: -0.08, neck: -0.07, yaw: 0.1, byaw: 0.55 }], [10.4, { aRs: 0.4, aRe: 1.2, aLs: 0.5, aLe: 1.3, lean: -0.1, neck: -0.08, yaw: 0.1, byaw: 0.55 }]]);
}
export function renderTest(c: Ctx, t: number, cam: Cam) {
  marketBackdrop(c, t, cam.x);
  c.save(); c.translate(-cam.x, 0);
  drawGoat(c, { x: 2250, ground: 1390, facing: -1, t, face: goatTrack(t, [[0, "deadpan"], [6.0, "shock", 0.2], [7.4, "contempt", 0.5], [9.6, "smug", 0.6]]), tag: "price", scale: 1.05, swing: pendulum(t, [[6.2, 0.3], [6.9, 0.25]], 1.4, 1.1), yaw: 0, light: LM });
  crowd(c, { seed: 51, x: 1990 + 0, gy: 1330, t, facing: 1, scale: 0.9, act: t > 6 ? "gasp" : "idle", mood: t > 6 ? "shock" : "polite", light: LM });
  crowd(c, { seed: 52, x: 2500, gy: 1320, t, facing: -1, scale: 0.9, act: t > 7.5 ? "laugh" : "idle", mood: t > 7.5 ? "laugh" : "gape", light: LM });
  const x = tx(t);
  const jumping = t > 6.0 && t < 6.9;
  person(c, IFAT, {
    x, gy: 1400, facing: 1, t, seed: 2, light: LM, vel: velOf(tx, t), dlg: TEST_TRACK, emo: 0.6, idle: t > 1.6 && t < 6 ? 0.1 : 1,
    pose: testPose,
    face: (u) => faceTrack(u, [[0, "proud"], [0.8, "think", 0.6], [1.4, "smug", 0.5], [2.0, "determined", 0.4], [4.2, "determined", 0.3, 1], [6.0, "grin", 0.2], [6.9, "proud", 0.5], [7.3, "smug", 0.4]]),
    blinks: [0.9, 6.9],
  });
  if (t > 4.2 && t < 6.4) dust(c, x - 40, 1405, t, 3, 7, -1, 90, "214,190,150", 1.2);
  if (t > 6.7 && t < 7.8) dust(c, x, 1405, t - 6.7, 8, 6, 0, 150, "214,190,150", 1.3);
  c.restore();
  marketFront(c, t, cam.x);
  void jumping;
}
export const testScene: SceneDef = {
  id: "test", name: "মুভমেন্ট + ওয়ার্ল্ড টেস্ট", dur: 10.6, render: renderTest,
  cam: (t) => ({ x: clamp(tx(t) - 340 + (t > 4.2 ? 0 : 0), 0, 1500) * 1 + (t > 6.9 ? 0 : 0), y: 0, z: keys(t, [[6.9, 1], [7.5, 1.12]]), shake: t > 6.5 && t < 6.75 ? 7 : 0 }),
  amb: "market", grade: ["#ffe8c0", 0.18], music: () => 0.5,
  dlg: [{ t: TEST_DLG.t, dur: TEST_DLG.dur, who: "ifat", text: TEST_DLG.text, pitch: 1.25 }],
  sfx: [...steps(1.9, 4.2, 0.36, "step", 0.8), ...steps(4.25, 6.0, 0.24, "run", 0.9), { t: 6.05, type: "whoosh" }, { t: 6.7, type: "thud" }, { t: 6.2, type: "bleat", vol: 0.7 }, { t: 6.3, type: "bell" }],
  texts: [{ t0: 0.2, t1: 1.9, text: "১. আইডল + ব্লিঙ্ক", style: "plain", y: 250, size: 56 }, { t0: 1.9, t1: 4.1, text: "২. ওয়াক সাইকেল", style: "plain", y: 250, size: 56 }, { t0: 4.3, t1: 5.9, text: "৩. রান", style: "plain", y: 250, size: 56 }, { t0: 6.0, t1: 7.4, text: "৪. জাম্প + ল্যান্ডিং", style: "plain", y: 250, size: 56 }, { t0: 7.5, t1: 10.4, text: "৫. লিপ-সিঙ্ক + এক্সপ্রেশন", style: "plain", y: 250, size: 56 }],
};
void txt; void circ; void STAND_HY;
export type { Face };
