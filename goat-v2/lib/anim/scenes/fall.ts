import { clamp, keys, pendulum, rnd, sstep, prog, fract, eBack, lerp } from "../math";
import { OUT, P, track, gait, lerpPose, STAND_HY, type Ctx, type Light, type Pose } from "../person";
import { faceTrack, faceFrom } from "../face";
import { drawGoat, goatTrack } from "../goat";
import { MOTIUR, COLLEAGUE_F, COLLEAGUE_M, INVESTIGATOR, IFAT, extra } from "../cast";
import { W, H, bands, txt, rr, circ, fan, steam, phone, clockFace, lightPool, tree, banner, dust, layer, type Cam } from "../world";
import type { SceneDef } from "../engine";
import { person, vo, steps, moveX, walkPose, velOf } from "./common";
import { LM } from "./market";

const LT: Light = { dir: 1, len: 0.5 };
const T1 = 9.2, T2 = 6.2, T3 = 5.8, T4 = 7.8;
const S2 = T1, S3 = T1 + T2, S4 = T1 + T2 + T3;
const DUR = T1 + T2 + T3 + T4;

/* ─── F1a: nameplate unscrewed ─── */
function renderPlate(c: Ctx, u: number) {
  bands(c, 0, H, ["#cfd8d0", "#c4cec6", "#b9c4bc"]);
  c.fillStyle = "#a9b4ac"; c.fillRect(0, 1450, W, 500);
  c.fillStyle = "#2a1d14"; c.fillRect(250, 520, 580, 1000); c.strokeStyle = OUT; c.lineWidth = 9; c.strokeRect(250, 520, 580, 1000);
  c.fillStyle = "#8a5a35"; c.fillRect(262, 532, 556, 976);
  c.fillStyle = "#7a4c2a"; c.fillRect(300, 590, 200, 340); c.fillRect(580, 590, 200, 340);
  // plate: unscrew left, swings from right screw, then falls with gravity
  const swingStart = 1.3, fall = 3.0;
  const ang = u < swingStart ? 0 : u < fall ? 0.9 * Math.exp(-1.2 * (u - swingStart)) * Math.cos((u - swingStart) * 6) * 0 + pendulum(u, [[swingStart, -0.9]], 0.9, 0.9) : 0;
  let py = 0, pa = ang, px = 0;
  if (u >= fall) { const d = u - fall; py = Math.min(980, 0.5 * 2600 * d * d); pa = ang + d * 2.4; px = d * 40; }
  c.save(); c.translate(790 + px, 380 + py); c.rotate(pa); c.translate(-520, 0);
  rr(c, 0, -70, 520, 150, 12, "#d6b25a", OUT, 8);
  txt(c, "মতিউর সাহেব", 260, -20, 50, "#2a1d14", { weight: 900 }); txt(c, "সদস্য, রাজস্ব বিভাগ", 260, 36, 32, "#2a1d14", { weight: 800 });
  circ(c, 520 - 24, 5, 12, "#9aa3ad", 4); // right screw
  c.restore();
  if (u < swingStart + 0.1) {
    const k = prog(u, 0, swingStart); const sx = 290 + k * 14;
    circ(c, sx, 385, 12, "#9aa3ad", 4); c.save(); c.translate(sx, 385); c.rotate(u * 14); c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.stroke(); c.restore();
  } else { const d = u - swingStart - 0.1; const y = 385 + 0.5 * 2600 * d * d; if (y < 1480) { circ(c, 305, y, 12, "#9aa3ad", 4); } else circ(c, 305, 1480, 12, "#9aa3ad", 4); }
  // worker hand with screwdriver
  const hx = u < 1.3 ? 290 + prog(u, 0, 1.3) * 14 : lerp(304, 770, sstep((u - 1.4) / 0.5));
  const wig = Math.sin(u * 14) * 0.15;
  c.save(); c.translate(hx - 130, 470); c.rotate(-0.3); rr(c, -160, -26, 220, 60, 28, "#cfd8e3", OUT, 6); circ(c, 70, 4, 38, "#c99468", 6);
  c.translate(70, 0); c.rotate(wig); rr(c, 0, -10, 150, 20, 8, "#e63946", OUT, 5); c.restore();
  if (u > 2.6 && u < 3.8) { c.fillStyle = `rgba(160,150,130,${1 - (u - 2.6) / 1.2})`; c.beginPath(); c.arc(790 + 40, 1500, 30 + (u - 2.6) * 120, 0, 7); c.fill(); }
}

/* ─── F1b: corridor walk with the box ─── */
function renderCorridor(c: Ctx, u: number, camX: number) {
  const mx = (t: number) => moveX(t, 0, 5.8, 250, 1330, false);
  bands(c, 0, 1500, ["#d9e0d4", "#d0d8cc", "#c7d0c3"], -400, W + 3000);
  layer(c, camX, 1, () => {
    c.fillStyle = "#b9c4b6"; c.fillRect(-400, 1180, 4000, 40);
    for (let i = 0; i < 8; i++) {
      const x = 80 + i * 560;
      c.fillStyle = "#8a5a35"; c.fillRect(x, 520, 230, 690); c.strokeStyle = OUT; c.lineWidth = 7; c.strokeRect(x, 520, 230, 690);
      rr(c, x + 20, 440, 190, 54, 8, "#d6b25a", OUT, 5);
      c.fillStyle = "#9ed8ff"; c.fillRect(x + 50, 600, 130, 120); c.strokeRect(x + 50, 600, 130, 120);
    }
    for (let i = 0; i < 9; i++) { const fl = Math.sin(u * 30 + i * 7) > 0.96 && i === 4 ? 0.4 : 1; rr(c, i * 480 + 100, 90, 240, 26, 12, `rgba(255,255,230,${fl})`, OUT, 5); }
    // lift (right end)
    c.fillStyle = "#6f7f8c"; c.fillRect(1160, 480, 340, 740); c.strokeRect(1160, 480, 340, 740);
    txt(c, "লিফট", 1330, 440, 44, "#2a2a35", { weight: 900 }); circ(c, 1560, 760, 14, u > 4.3 ? "#2ecc71" : "#e74c3c", 5);
  });
  bands(c, 1500, H, ["#8a9690", "#808c86"], -400, W + 3000);
  // colleagues look away as he passes (head down, eyes aside)
  const cols: [number, typeof COLLEAGUE_F, number][] = [[620, COLLEAGUE_M, -1], [900, COLLEAGUE_F, -1], [1070, COLLEAGUE_M, 1]];
  c.save(); c.translate(-camX, 0);
  cols.forEach(([x, sp, f], i) => {
    const near = clamp(1 - Math.abs(mx(u) - x) / 420);
    const bye = i === 2 && u > 5.7;
    person(c, sp, {
      x, gy: 1380, facing: bye ? -1 : (f as 1 | -1), t: u, seed: 40 + i, scale: 1.0, light: LT,
      pose: () => (bye ? P({ aRs: 2.5 + Math.sin(u * 11) * 0.3, aRe: 0.6, yaw: 0.6 }) : P({ lean: -0.05 * near, neck: 0.3 * near, byaw: 0.8 - near * 0.2, aRs: 0.6 * near, aRe: 1.6 * near })),
      face: () => (bye ? faceFrom("joy", 0.9) : faceTrack(near * 3, [[0, "polite"], [1.2, "shame", 0.3, 0.6]])),
    });
  });
  // Motiur: slumped, heavy walk, box in both hands; cactus droops
  const x = mx(u);
  const lift = u > 4.6;
  const boxHand = (cc: Ctx, hx: number, hy: number) => {
    cc.save(); cc.translate(hx + 8, hy - 36); cc.rotate(Math.sin(u * 4.8) * 0.02);
    rr(cc, -90, -20, 180, 120, 8, "#c99a5b", OUT, 6); cc.fillStyle = "#b5854a"; cc.fillRect(-84, 6, 168, 10);
    rr(cc, -60, -50, 40, 36, 6, "#e8e8f0", OUT, 4); // mug
    rr(cc, 6, -58, 30, 44, 6, "#3f6e8c", OUT, 4); cc.strokeStyle = OUT; cc.lineWidth = 4; for (let i = 0; i < 3; i++) { cc.beginPath(); cc.moveTo(14 + i * 8, -58); cc.lineTo(12 + i * 9, -76); cc.stroke(); }
    // cactus
    const droop = sstep((u - 2.0) / 1.2);
    cc.save(); cc.translate(60, -14); rr(cc, -20, -4, 40, 28, 6, "#b5651d", OUT, 4);
    cc.fillStyle = "#4fae5a"; cc.strokeStyle = OUT; cc.lineWidth = 4; cc.beginPath(); cc.roundRect(-11, -54, 22, 54, 10); cc.fill(); cc.stroke();
    for (const sg of [-1, 1]) { cc.save(); cc.translate(sg * 10, -26); cc.rotate(sg * lerp(-0.2, 1.9, droop)); cc.beginPath(); cc.roundRect(-5, -30, 10, 30, 5); cc.fill(); cc.stroke(); cc.restore(); }
    cc.restore(); cc.restore();
  };
  person(c, MOTIUR, {
    x, gy: 1420, facing: 1, t: u, seed: 3, scale: 1.06, light: LT, vel: velOf(mx, u), idle: 0.3,
    pose: (t) => {
      const base = walkPose(mx, t, 250, { D: 240, lift: 18, bob: 4, lean: 0.14, head: 0.32, swing: 0.1, armsFree: true }, P({ lean: 0.14, neck: 0.3 }));
      const sag = lerpPose(base, { ...base, hLw: 1, hLx: 92, hLy: -190, hRw: 1, hRx: 78, hRy: -196, byaw: 0.85 }, 1);
      return sag;
    },
    face: (t) => faceTrack(t, [[0, "shame"], [2.0, "sad", 1.0, 0.7], [5.2, "dead", 0.8]]),
    handR: boxHand,
    blinks: [1.6, 3.9],
  });
  dust(c, x - 30, 1430, u, 4, 3, -0.3, 60, "190,190,180", 0.6);
  c.restore();
  // lift doors sliding shut in front of him
  const open = sstep((u - 3.9) / 0.6) * (1 - sstep((u - 6.8) / 1.2));
  c.save(); c.translate(-camX, 0);
  c.fillStyle = "#b7bfcb"; c.strokeStyle = OUT; c.lineWidth = 7;
  const dw = 85 * (1 - open) + 4;
  if (x > 1200 || u > 4) { c.fillRect(1180, 500, dw + (u > 3 ? 0 : 0), 700); c.strokeRect(1180, 500, dw, 700); c.fillRect(1480 - dw, 500, dw, 700); c.strokeRect(1480 - dw, 500, dw, 700); }
  c.restore();
  void lift;
}
function renderF1(c: Ctx, t: number, cam: Cam) {
  if (t < 2.6) renderPlate(c, t); else renderCorridor(c, t - 2.6, cam.x);
}
const f1cam = (t: number): Cam => {
  if (t < 2.6) return { x: 0, y: 0, z: 1, shake: t > 2.2 && t < 2.5 ? 6 : 0 };
  const u = t - 2.6;
  const x = moveX(u, 0, 5.8, 250, 1330, false);
  return { x: clamp(x - 420, 0, 900), y: 0, z: 1, shake: 0 };
};

/* ─── F2: investigation — files, ladder ─── */
function fileStack(c: Ctx, x: number, gy: number, n: number, t: number, seed: number) {
  c.save(); c.translate(x, gy);
  const sway = Math.sin(t * 1.4 + seed) * 0.004 * n;
  for (let i = 0; i < n; i++) {
    const w = 150 + rnd(seed + i) * 40, off = Math.sin(i * 1.7 + seed) * 10 + sway * i * 12;
    c.fillStyle = ["#e8d6a8", "#c9d9a8", "#a8c4d9", "#e8b8a8", "#f4f4ec"][(i + seed) % 5]; c.strokeStyle = OUT; c.lineWidth = 5;
    c.fillRect(-w / 2 + off, -(i + 1) * 34, w, 34); c.strokeRect(-w / 2 + off, -(i + 1) * 34, w, 34);
    c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(-w / 2 + off, -(i + 1) * 34 + 22, w, 12);
  }
  c.restore();
}
function renderF2(c: Ctx, u: number) {
  bands(c, 0, 1500, ["#e4e8de", "#dce1d4", "#d3d9ca"]);
  c.fillStyle = "#9ed8ff"; c.fillRect(70, 260, 280, 360); c.strokeStyle = OUT; c.lineWidth = 8; c.strokeRect(70, 260, 280, 360);
  c.fillStyle = "rgba(255,240,180,0.2)"; c.beginPath(); c.moveTo(70, 620); c.lineTo(350, 620); c.lineTo(640, 1500); c.lineTo(180, 1500); c.fill();
  fan(c, 600, 40, u, 1.0, 1.3);
  clockFace(c, 880, 300, 80, u + 8, true);
  bands(c, 1500, H, ["#8b6a4a", "#826243"]);
  // towering file piles that wobble when disturbed
  const dist = u > 5.2 ? Math.exp(-(u - 5.2) * 1.6) * Math.sin((u - 5.2) * 14) * 12 : 0;
  c.save(); c.translate(dist, 0);
  fileStack(c, 150, 1430, 26, u, 1); fileStack(c, 880, 1430, 22, u, 5); fileStack(c, 1010, 1430, 16, u, 3);
  c.restore();
  // ladder against the big pile
  const lx = 330;
  c.strokeStyle = OUT; c.lineWidth = 22; c.lineCap = "round"; c.beginPath(); c.moveTo(lx, 1450); c.lineTo(lx + 20, 520); c.moveTo(lx + 120, 1450); c.lineTo(lx + 120, 520); c.stroke();
  c.strokeStyle = "#caa86a"; c.lineWidth = 12; c.stroke();
  for (let i = 0; i < 9; i++) { const y = 1380 - i * 105; c.strokeStyle = OUT; c.lineWidth = 18; c.beginPath(); c.moveTo(lx, y); c.lineTo(lx + 120, y); c.stroke(); c.strokeStyle = "#caa86a"; c.lineWidth = 8; c.stroke(); }
  // desk
  rr(c, 620, 1180, 340, 40, 8, "#7a5230", OUT, 7); c.fillStyle = "#6a4528"; c.fillRect(640, 1220, 20, 230); c.fillRect(920, 1220, 20, 230);
  // investigator: sits and marks, then climbs
  const h = keys(u, [[2.6, 0], [4.7, 620]]);
  const climbing = u > 2.5 && u < 5.0;
  const walkK = u > 1.9 && u < 2.6;
  const ix = u < 2.0 ? 690 : lerp(690, lx - 40, sstep((u - 2.0) / 0.6));
  const ph = h / 105 * Math.PI;
  const gyI = (u < 2.0 ? 1440 : 1450) - h;
  person(c, INVESTIGATOR, {
    x: ix, gy: gyI, facing: u < 2.0 ? -1 : 1, t: u, seed: 9, scale: 1.0, light: LT, idle: climbing ? 0.1 : 1,
    pose: (t) => {
      if (t < 1.9) return P({ hy: -150, fLx: 110, fRx: 90, hRw: 1, hRx: 105 + Math.sin(t * 6) * 8, hRy: -190, aLs: 0.5, aLe: 1.0, lean: 0.18, neck: 0.25, byaw: 0.8 });
      if (t < 2.6) return gait(Math.max(0, (t - 1.9)) * 300, { D: 290 });
      if (t < 5.0) {
        const s = Math.sin(ph), cph = Math.sin(ph + Math.PI);
        return P({ lean: -0.08, neck: -0.45, yaw: 0.4, byaw: 0.9, hy: STAND_HY + 10, fLx: 42, fLy: -48 - 48 * s, fRx: 40, fRy: -48 - 48 * cph, fLr: 0.1, fRr: 0.1,
          hLw: 1, hLx: 80, hLy: -440 - 90 * s, hRw: 1, hRx: 82, hRy: -440 - 90 * cph });
      }
      return track(t, [[5.0, { lean: -0.08, neck: -0.45, hLw: 1, hLx: 80, hLy: -520, hRw: 1, hRx: 84, hRy: -560, fLx: 42, fRx: 40, fLy: -48, fRy: -48, byaw: 0.9 }], [5.3, { lean: -0.2, neck: -0.3, hLw: 1, hLx: 60, hLy: -540, hRw: 1, hRx: 30, hRy: -420, fLx: 42, fRx: 40, fLy: -48, fRy: -48, byaw: 0.9 }], [6.2, { lean: -0.2, neck: -0.3, hLw: 1, hLx: 60, hLy: -540, hRw: 1, hRx: 30, hRy: -420, fLx: 42, fRx: 40, fLy: -48, fRy: -48 }]]);
    },
    face: (t) => faceTrack(t, [[0, "deadpan"], [1.0, "think", 0.4], [3.0, "determined", 0.4], [5.1, "gasp", 0.12], [5.8, "worry", 0.3]]),
    vel: walkK ? 300 : 0,
  });
  // the pen's red marks accumulate on the papers
  if (u < 2.0) { c.strokeStyle = "#d62828"; c.lineWidth = 5; const n = Math.floor(u * 3); for (let i = 0; i < n; i++) { c.beginPath(); c.ellipse(700 + (i % 3) * 36, 1165, 14, 8, 0, 0, 7); c.stroke(); } }
  rr(c, 650, 1150, 160, 30, 3, "#ffffff", OUT, 4);
  // papers rain down after the wrong file is pulled (gravity + flutter)
  if (u > 5.2) for (let i = 0; i < 16; i++) {
    const d = u - 5.2 - i * 0.05; if (d < 0) continue;
    const y = 420 + d * d * 160 + d * 120, x = 300 + (i % 8) * 70 + Math.sin(d * 4 + i) * 60;
    if (y > 1440) { c.save(); c.translate(x, 1446); c.rotate(rnd(i) - 0.5); c.fillStyle = "#fff"; c.strokeStyle = OUT; c.lineWidth = 3; c.fillRect(-26, -4, 52, 8); c.strokeRect(-26, -4, 52, 8); c.restore(); continue; }
    c.save(); c.translate(x, y); c.rotate(Math.sin(d * 5 + i) * 0.9); c.fillStyle = "#fff"; c.strokeStyle = OUT; c.lineWidth = 3; c.fillRect(-26, -34, 52, 68 * Math.abs(Math.cos(d * 4 + i)) + 6); c.strokeRect(-26, -34, 52, 68 * Math.abs(Math.cos(d * 4 + i)) + 6); c.restore();
  }
}

/* ─── F3: headlines in the wind, the goat alone ─── */
const HEADS = ["ছাগল-কাণ্ডে তোলপাড়", "পদ থেকে প্রত্যাহার", "সম্পদের হিসাব তলব", "তদন্ত কমিটি গঠন", "বায়না মাত্র ১ লাখ!", "অভিযোগ তদন্তাধীন"];
function renderF3(c: Ctx, u: number) {
  bands(c, -300, 1000, ["#9fb3c8", "#aec0d2", "#bdcddb", "#cbd8e3"], -400, W + 800);
  clouds2(c, u);
  layer(c, u * 14, 0.2, () => { for (let i = -1; i < 6; i++) tree(c, i * 260, 1020, 0.8, u, 1.6, i, "#5a8c6a", "#437554"); });
  bands(c, 1180, 2000, ["#c8b58c", "#bfa97d", "#b69f72"], -400, W + 800);
  // shuttered stalls
  for (let i = 0; i < 3; i++) { rr(c, i * 420 - 40, 760, 340, 410, 8, "#9a7040", OUT, 7); c.fillStyle = "#6d6d78"; c.fillRect(i * 420 - 20, 800, 300, 330); c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = 4; for (let j = 0; j < 9; j++) { c.beginPath(); c.moveTo(i * 420 - 20, 800 + j * 37); c.lineTo(i * 420 + 280, 800 + j * 37); c.stroke(); } banner(c, i * 420 - 20, 700, 320, 70, u, "#8c2a22", "হাট বন্ধ", 1.6, 40, "#ffe9b0"); }
  // the goat alone — tries to chew the tag, gives up
  const dipK = keys(u, [[0, 0], [1.6, 0], [2.1, 1.0], [3.0, 1.0], [3.3, 0]]);
  drawGoat(c, { x: 560, ground: 1480, facing: -1, t: u, scale: 1.05, tag: "price", swing: pendulum(u, [[1.9, -0.25], [3.25, 0.5]], 1.5, 1.0) + Math.sin(u * 3) * 0.02 + 0.06, yaw: 0, dip: dipK * 0.9, tilt: dipK * 0.18,
    face: goatTrack(u, [[0, "deadpan"], [1.7, "chew", 0.3], [3.1, { lid: 0.7, slant: 0.2, smile: -0.5, lx: 0.5 }, 0.2], [4.2, "bored", 0.5]]), light: { dir: 1, len: 0.5 }, wind: 14 });
  dust(c, 800, 1490, u, 2, 7, 3, 400, "190,170,130", 1.2);
  // headlines fly through (wind direction consistent: left  right everywhere)
  for (let i = 0; i < 6; i++) {
    const t0 = i * 0.55, d = u - t0; if (d < 0) continue;
    const x = -300 + d * 560, y = 560 + ((i * 237) % 700) + Math.sin(d * 3 + i) * 80 - d * 20;
    if (x > W + 300) continue;
    c.save(); c.translate(x, y); c.rotate(Math.sin(d * 3.5 + i) * 0.5 + 0.2); c.scale(1, 0.7 + 0.3 * Math.abs(Math.cos(d * 3 + i)));
    rr(c, -190, -80, 380, 160, 6, "#f4f0e2", OUT, 5); c.fillStyle = "#d9d5c6"; for (let j = 0; j < 3; j++) c.fillRect(-170, 10 + j * 18, 340, 8);
    txt(c, HEADS[i], 0, -26, 38, OUT, { weight: 900 }); c.restore();
  }
}
function clouds2(c: Ctx, u: number) {
  for (let i = 0; i < 4; i++) { const x = ((i * 480 + u * 60) % 1700) - 300; c.fillStyle = "rgba(90,100,120,0.55)"; c.beginPath(); c.ellipse(x, 160 + i * 70, 250, 60, 0, 0, 7); c.fill(); }
}

/* ─── F4: dark room, Ifat alone ─── */
function renderF4(c: Ctx, u: number) {
  bands(c, 0, 1500, ["#141a36", "#12172f", "#101429"]); bands(c, 1500, H, ["#1a1c33", "#161830"]);
  // moonlight window (silver-blue), the only other source
  c.fillStyle = "#31436e"; c.fillRect(740, 300, 260, 420); c.strokeStyle = "#0b0e1e"; c.lineWidth = 10; c.strokeRect(740, 300, 260, 420); c.beginPath(); c.moveTo(870, 300); c.lineTo(870, 720); c.moveTo(740, 510); c.lineTo(1000, 510); c.stroke();
  circ(c, 920, 380, 34, "#dfe8ff", 0);
  c.fillStyle = "rgba(140,170,230,0.07)"; c.beginPath(); c.moveTo(740, 720); c.lineTo(1000, 720); c.lineTo(900, 1500); c.lineTo(300, 1500); c.fill();
  // bed
  rr(c, 60, 1180, 760, 200, 26, "#4a3b6e", OUT, 8); rr(c, 40, 1330, 800, 150, 20, "#3a2f58", OUT, 8);
  const lit = u < 5.1 ? 1 : Math.max(0, 1 - (u - 5.1) / 1.6); // screen light dying on the wall
  // phone light pool on the wall — stepped cel rings that shrink as the phone is flipped
  for (let i = 4; i >= 1; i--) { c.fillStyle = `rgba(120,190,255,${0.05 * lit * (5 - i)})`; c.beginPath(); c.ellipse(330, 1020, (110 + i * 120) * lit + 4, (90 + i * 100) * lit + 4, 0, 0, 7); c.fill(); }
  const flip = u > 5.0;
  const J = person(c, IFAT, {
    x: 360, gy: 1420, facing: 1, t: u, seed: 2, scale: 1.2, light: { dir: 1, len: 0.3 }, idle: 0.7,
    pose: (t) => track(t, [[0, { hy: -146, fLx: 125, fRx: 105, hRw: 1, hRx: 78, hRy: -228, hLw: 1, hLx: 88, hLy: -222, lean: 0.3, neck: 0.32, yaw: 0.85, byaw: 0.85 }],
      [4.8, { hy: -146, fLx: 125, fRx: 105, hRw: 1, hRx: 78, hRy: -228, hLw: 1, hLx: 88, hLy: -222, lean: 0.3, neck: 0.32, yaw: 0.85, byaw: 0.85 }],
      [5.4, { hy: -146, fLx: 125, fRx: 105, hRw: 1, hRx: 110, hRy: -170, hLw: 1, hLx: 110, hLy: -168, lean: 0.3, neck: 0.35, yaw: 0.85, byaw: 0.85 }],
      [7.2, { hy: -144, fLx: 125, fRx: 105, hRw: 1, hRx: 60, hRy: -400, hLw: 1, hLx: 72, hLy: -410, lean: 0.42, neck: 0.5, yaw: 0.85, byaw: 0.85 }]]),
    face: (t) => { const f = faceTrack(t, [[0, "numb"], [1.4, "shame", 0.8], [3.0, "sad", 1.0, 0.9], [5.4, "dead", 0.7], [6.8, "cry", 1.2, 0.8]]); if (t > 6.5) { f.mO = 0; f.mS = -0.9 + Math.sin(t * 36) * 0.12; } f.sun = 0; return f; },
    handR: (cc, x, y) => { if (!flip) phone(cc, x + 4, y - 30, 0.3, "#d9f0ff", true, 1.2, (c2) => { c2.fillStyle = "#8fd3f6"; c2.fillRect(-23, -66, 46, 40); drawGoat(c2, { x: 10, ground: -20, facing: -1, t: u, face: goatTrack(u, [[0, "contempt"]]), tag: "price", scale: 0.07, shadow: false }); txt(c2, "১০ লাখ+", 0, -2, 12, "#d8321f", { weight: 900 }); txt(c2, "▶", 0, 14, 12, OUT); }); else { cc.save(); cc.translate(x + 20, y + 10); cc.rotate(0.3); rr(cc, -28, -14, 56, 100, 8, "#1a1a24", OUT, 5); cc.restore(); } },
  });
  // cool phone glow across his face (flat cel overlay that follows the pool strength)
  if (lit > 0.05) { c.fillStyle = `rgba(150,210,255,${0.1 * lit})`; c.beginPath(); c.arc(J.head.x + 40, J.head.y + 20, 120, 0, 7); c.fill(); }
  c.fillStyle = "#0b0e1e"; void J;
}

const fallCam = (t: number): Cam => {
  if (t < T1) return f1cam(t);
  if (t < S3) { const u = t - S2; return { x: 0, y: 0, z: 1 + u * 0.004, shake: u > 5.2 && u < 5.5 ? 5 : 0 }; }
  if (t < S4) { const u = t - S3; return { x: 0, y: 0, z: 1 + u * 0.012, shake: 0 }; }
  const u = t - S4; return { x: 0, y: 0, z: keys(u, [[0, 1], [7.8, 1.14]]), shake: 0 };
};
export const fallScene: SceneDef = {
  id: "fall", name: "০১:১০ পতন — তদন্ত", dur: DUR, cam: fallCam,
  render: (c, t, cam) => {
    if (t < S2) renderF1(c, t, cam);
    else if (t < S3) renderF2(c, t - S2);
    else if (t < S4) renderF3(c, t - S3);
    else renderF4(c, t - S4);
  },
  amb: "office",
  music: (t) => (t < S4 ? 0.28 : 0),
  grade: ["#dfe8ff", 0.12],
  texts: [{ t0: S3 + 0.3, t1: S3 + 4.6, text: "ছাগলটা শেষ পর্যন্ত\nকেনাই হয়নি! ", style: "hook", y: 250, size: 76 }],
  vo: [
    vo(0.5, "এরপর যা হলো, সেটা আর *কমেডি* থাকল না।"), vo(4.0, "পদ থেকে সরানো, *তদন্ত,* *মামলা।*"), vo(6.3, "সম্পদের অভিযোগ উঠল, যা *তদন্তাধীন।*"),
    vo(S2 + 0.4, "আর সবচেয়ে বড় *ঠাট্টা* কী জানো?"), vo(S2 + 2.9, "ছাগলটা *কেনাই* *হয়নি।*"),
    vo(S3 + 0.2, "দেওয়া হয়েছিল মাত্র *এক* *লাখ* টাকা বায়না।"), vo(S3 + 3.0, "এক লাখ টাকার বায়নায় একটা *ক্যারিয়ার,* একটা *পরিবার* আর একটা *পরিচয়* ধসে গেল।"),
    vo(S4 + 4.5, "ছাগলের ক্ষতি? *শূন্য।*"),
 ],
  sfx: [
    { t: 0.1, type: "screw" }, { t: 1.5, type: "screw" }, { t: 1.4, type: "clink" }, { t: 2.95, type: "thud" },
    ...steps(3.0, 8.4, 0.52, "step", 0.7), { t: 6.3, type: "ding" }, { t: 6.5, type: "door" }, { t: 8.6, type: "door", vol: 0.6 },
    { t: S2 + 0.5, type: "page" }, { t: S2 + 1.8, type: "paper" }, { t: S2 + 4.3, type: "clink", vol: 0.5 }, { t: S2 + 5.25, type: "gasp", vol: 0.6 }, { t: S2 + 5.35, type: "paper" }, { t: S2 + 5.6, type: "thud", vol: 0.5 },
    ...[0, 0.55, 1.1, 1.65, 2.2, 2.75].map((d) => ({ t: S3 + d, type: "paper", vol: 0.5 })), { t: S3 + 1.9, type: "bell", vol: 0.5 }, { t: S3 + 3.3, type: "bell", vol: 0.7 }, { t: S3 + 3.5, type: "sad", vol: 0.25 },
    { t: S4 + 5.0, type: "thud", vol: 0.3 }, { t: S4 + 1.2, type: "cough", vol: 0.3 },
 ],
};
void LM; void steam; void lightPool; void COLLEAGUE_F; void eBack; void fract; void extra; void faceFrom; void lerpPose; void rnd;
export type { Pose };
