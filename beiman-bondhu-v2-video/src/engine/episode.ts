// "বেইমান বন্ধুর নরক যন্ত্রণা!" — the full roast episode. 5 scenes, one light per scene, living worlds, full-body acting.
import { Ctx, W, H, TAU, clamp, lerp, osc, parab, q24, rnd, rgba, sm, spring, track, wob, fillC, fillE, fillR } from "./util";
import { Cam, LOOK_DESERT, LOOK_REST, LOOK_STREET, LOOK_VOID, screenSpace, setCam, shakeAt, txt } from "./common";
import { Actor, E, FK, KF, drawActor, faceTrack, footsteps, makeWalker, poseTrack } from "./motion";
import { FARUK, ROCKY, WAITER, makeExtra } from "./character";
import { Design, Pose } from "./types";
import { Face, mixFace } from "./face";
import { Segment, chiliBubble, drawSubtitle, glitch, heartVignette, hookText, impactStar, speedLines, sticker } from "./overlay";
import { MusicSec, Program, SfxEv, activeSeg, at, mv, pulse, talkOf } from "./program";
import { StreetEnv, drawStreetBack, drawStreetFront } from "./street";
import { CACTUS_TOP, CACTUS_X, DesertEnv, BLENDER_X, ant, drawDesertBack, drawDesertFront } from "./desert";
import { DOOR_X, RestEnv, TABLE_Y, drawChair, drawRestBack, drawTable, drawVoid } from "./restaurant";
import { flame } from "./common";

const BN = "০১২৩৪৫৬৭৮৯";
const bn = (s: string) => s.replace(/\d/g, (d) => BN[+d]);
const indian = (n: number) => {
  const s = String(Math.floor(n));
  if (s.length <= 3) return s;
  const last = s.slice(-3);
  let rest = s.slice(0, -3);
  const parts: string[] = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return parts.join(",") + "," + last;
};

const FARUK_BARE: Design = { ...FARUK, top: "tee", topColor: FARUK.skin, topAccent: FARUK.skin, bottom: "shorts", bottomColor: "#e24a5a", shoe: FARUK.skin };

const mk = (design: Design, seed: number, pose: (t: number) => Pose, face: (t: number) => Face, talk: Actor["talk"], extraBlinks: number[] = [], more?: Partial<Actor>): Actor => ({
  design, seed, pose, face, talk, extraBlinks, ...more,
});

export function buildEpisode(): Program {
  const DUR = 38.4;
  const segs: Segment[] = [
    { id: "s1", who: "rocky", t0: 0.3, t1: 1.95, text: "একটু মন দিয়ে শোন *কুত্তার বাচ্চা!*", pitch: 1 },
    { id: "s2", who: "rocky", t0: 2.1, t1: 5.8, text: "ধর, তুই পৃথিবীর সমস্ত বিষাক্ত *নাগা মরিচ* আর কাঁচা লঙ্কা একাই কিনে নিলি!", pitch: 1 },
    { id: "s3", who: "rocky", t0: 6.05, t1: 8.95, text: "তারপর সেই কোটি কোটি নাগা মরিচ *ব্লেন্ড* করে পেস্ট বানিয়ে,", pitch: 1 },
    { id: "s4", who: "rocky", t0: 9.05, t1: 13.05, text: "সাহারা মরুভূমির সবচেয়ে বড় আর ধারালো *কাঁটাওয়ালা ক্যাকটাসে* ডলে ডলে মেখে দিলি!", pitch: 1 },
    { id: "s5", who: "rocky", t0: 13.25, t1: 15.95, text: "পুরো ক্যাকটাসটা এখন বিষাক্ত, ছুঁচালো আর *জ্বলন্ত আগুন!*", pitch: 1 },
    { id: "s6", who: "rocky", t0: 16.4, t1: 22.6, text: "এখন কোনো *জামাকাপড় ছাড়া...* ওই নাগা মরিচ মাখানো জ্বলন্ত ক্যাকটাসের ওপর যদি তোকে *উল্টো করে* বসিয়ে", pitch: 0.92 },
    { id: "s7", who: "rocky", t0: 22.75, t1: 25.05, text: "*লাখ খানেক লাল পিঁপড়া* ছেড়ে দেওয়া হয়...", pitch: 0.92 },
    { id: "s8", who: "rocky", t0: 25.45, t1: 30.95, text: "তোর শরীরে যে আগুনের মতো জ্বালা হবে না রে *শুয়োরের বাচ্চা...* তার থেকেও বেশি জ্বালা পোড়ে তখন— যখন তুই *হোটেলে খেয়ে* বলিস,", pitch: 1 },
    { id: "s9", who: "faruk", t0: 31.15, t1: 34.0, text: "“দোস্ত আজকে তুই *বিলটা দে,* বাসায় গিয়ে *বিকাশ* করতেছি!”", pitch: 1.55 },
    { id: "s10", who: "rocky", t0: 34.2, t1: 37.2, text: "*শালা ফকিরের বাচ্চা,* কমেন্টে আয়... আজকে তোর *বাঁশ কনফার্ম!*", pitch: 1.05 },
  ];
  const sg = (id: string) => segs.find((s) => s.id === id)!;
  const s2 = sg("s2");
  const s3 = sg("s3");
  const s4 = sg("s4");
  const s5 = sg("s5");
  const s6 = sg("s6");
  const s7 = sg("s7");
  const s8 = sg("s8");
  const s9 = sg("s9");
  const s10 = sg("s10");
  const T_B = 6.0;
  const T_C = 16.2;
  const T_D = 19.7;
  const T_E = 25.3;
  const allRocky = talkOf(segs, "rocky");
  const cuts = [T_B, T_C, T_D, T_E, 29.7, 31.15, 32.95, 34.15, 35.5];
  const sfx: SfxEv[] = [];
  const S = (t: number, n: string, v?: number) => sfx.push({ t, n, v });

  // ═════════════ SCENE A — street, the aggressive hook (0 – 6.0) ═════════════
  const JABS = [0.5, 0.95, 1.12, 1.45, 1.75];
  const RA = poseTrack({ x: 0, y: 0, face: 1, yaw: 0 }, [
    { t: 0, v: { lean: 0.2, hipDrop: 10, nhw: 1, nhx: 76, nhy: 24, nhk: "pointcam", nhs: 1.9, nhr: -0.1, fhw: 1, fhx: 34, fhy: 30, fhk: "fist", idle: 0.5 } },
    { t: 0.3, e: "out", v: { lean: 0.12 } },
    { t: 1.9, e: "io", v: { lean: 0.1, hipDrop: 10 } },
    { t: 2.2, e: "io", v: { lean: -0.02, hipDrop: 0, nhw: 1, nhx: 64, nhy: 10, nhk: "open", nhs: 1, nhr: 0, fhw: 1, fhx: 58, fhy: 8, fhk: "open", idle: 1 } },
    { t: 3.3, e: "io", v: { nhx: 26, nhy: 36, fhx: 24, fhy: 36 } },
    { t: 4.8, e: "io", v: { nhx: 60, nhy: -8, fhx: 54, fhy: -10, lean: -0.05 } },
    { t: 5.3, e: "out", v: { lean: 0.2, nhx: 76, nhy: 24, nhk: "pointcam", nhs: 1.9, fhx: 34, fhy: 30, fhk: "fist", hipDrop: 8 } },
    { t: 5.9, e: "io", v: { lean: 0.12 } },
  ], (P, t) => {
    if (t < 2.0) for (const j of JABS) {
      const k = pulse(t, j, 0.22);
      P.nhx += 16 * k;
      P.nhs += 0.35 * k;
      P.lean += 0.09 * k;
      P.squash -= 0.02 * k;
    }
    if (t > 3.3 && t < 4.8) {
      P.nhx += Math.sin(t * 17) * 5;
      P.fhx += Math.sin(t * 17 + 3) * 5;
      P.nhy += Math.cos(t * 17) * 3;
    }
    if (t > 5.3) {
      const k = pulse(t, 5.55, 0.22);
      P.nhx += 16 * k;
      P.nhs += 0.35 * k;
    }
  });
  const FA = faceTrack([
    { t: 0, f: E("angry", 0.8) },
    { t: 0.3, e: "snap", f: E("furious", 0.7) },
    { t: 1.0, e: "snap", f: E("furious", 1.0) },
    { t: 1.5, e: "io", f: E("angry", 0.75) },
    { t: 2.05, e: "io", f: E("contempt", 0.7) },
    { t: 2.5, e: "io", f: E("greedy", 0.6) },
    { t: 3.4, e: "io", f: E("greedy", 0.85) },
    { t: 4.7, e: "io", f: E("happy", 0.7, { mSide: 0.3 }) },
    { t: 5.25, e: "snap", f: E("angry", 0.75) },
    { t: 5.9, e: "io", f: E("furious", 0.85) },
  ]);
  const rockyA = mk(ROCKY, 11, RA, FA, allRocky, [1.12, 2.15, 4.8]);
  const camAx = (t: number) => 8 * t;
  const camAz = track([[0, 2.9], [0.15, 3.55, "out"], [1.85, 3.9, "lin"], [2.4, 2.1, "io"], [5.9, 2.25, "lin"]]);
  const camAy = track([[0, -245], [1.85, -245], [2.4, -300, "io"], [5.9, -310]]);
  const crowdA = [
    makeWalker(31, { x0: -520, speed: 120, y: -8, wrap: { cx: camAx, span: 2000 }, react: { t: 0.4, hold: 1.4, kind: "gasp", look: 0 } }),
    makeWalker(32, { x0: 420, speed: -100, y: -10, wrap: { cx: camAx, span: 2000 }, react: { t: 0.45, hold: 1.2, kind: "duck", look: 0 } }),
    makeWalker(33, { x0: 820, speed: -140, y: -6, wrap: { cx: camAx, span: 2000 }, react: { t: 0.5, hold: 2.4, kind: "laugh", look: 0 } }),
  ];
  S(0.02, "boom"); S(0.02, "whoosh"); S(0.38, "caw"); S(0.42, "dog"); S(0.45, "gasp", 0.6);
  JABS.forEach((j) => S(j, "hit", 0.8));
  S(3.0, "pop");
  for (let k = 0; k < 14; k++) S(3.1 + k * 0.11, "tick", 0.25);
  S(5.55, "hit", 0.8); S(5.95, "whoosh");

  const renderA = (c: Ctx, S_: number, t: number) => {
    const cam: Cam = { x: camAx(t), y: camAy(t), zoom: camAz(t) };
    const shk = pulse(t, 0, 0.45) * 30 + JABS.reduce((a, j) => a + pulse(t, j, 0.18) * 7, 0) + pulse(t, 5.55, 0.2) * 7;
    const sh = shakeAt(t, shk);
    cam.x += sh.x;
    cam.y += sh.y;
    const env: StreetEnv = { doorAngle: 0, wind: 1.1, alarmT: 0.35, camX: cam.x };
    drawStreetBack(c, S_, cam, t, env);
    setCam(c, S_, cam, 1);
    for (const a of crowdA) drawActor(c, a, t, LOOK_STREET, 1);
    drawActor(c, rockyA, t, LOOK_STREET, 0);
    drawStreetFront(c, S_, cam, t, env);
    speedLines(c, S_, t, W / 2, 900, Math.max(pulse(t, 0, 0.5) * 0.8, JABS.reduce((a, j) => a + pulse(t, j, 0.18) * 0.5, 0)));
    chiliBubble(c, S_, t, 3.0, 5.85);
    hookText(c, S_, t, 0, 2.2);
  };

  // ═════════════ SCENE B — Sahara: blender, brush, giant cactus, fire (6.0 – 16.2) ═════════════
  const bx = BLENDER_X - 140;
  const RB = poseTrack({ x: bx, y: 0, face: 1, yaw: 0.9 }, [
    { t: 6.0, v: { hyaw: 0, lean: 0.04 } },
    { t: 6.12, e: "io", v: { nhw: 1, nhx: 60, nhy: -108, nhk: "palm", lean: 0.12 } },
    { t: 6.3, e: "in", v: { nhx: 64, nhy: -104 } },
    { t: 6.44, e: "out", v: { nhw: 0, lean: -0.02 } },
    { t: 6.5, e: "out", v: { nhw: 1, nhx: 84, nhy: -24, nhk: "open", fhw: 1, fhx: 70, fhy: -34, fhk: "open", lean: -0.12 } },
    { t: 7.2, e: "io", v: { fhw: 0, nhx: 64, nhy: -60 } },
    { t: 8.3, e: "io", v: { nhx: 64, nhy: -60 } },
    { t: 8.45, e: "out", v: { nhx: 22, nhy: -46, nhk: "open", nhr: -0.3, lean: 0.05 } },
    { t: 8.95, e: "io", v: { nhw: 1, nhx: 46, nhy: 12, nhk: "grip", nprop: "brush", nhr: 0, lean: 0.0 } },
    { t: 9.0, v: { gmode: "run", fhw: 0 } },
    ...mv(9.05, 11.25, bx, 505, 0.35, 0.5),
    { t: 9.3, e: "io", v: { lean: 0.25, nhx: 46, nhy: 10 } },
    { t: 11.0, v: { lean: 0.05 } },
    { t: 12.05, e: "io", v: { lean: -0.32, nhw: 1, nhx: -10, nhy: -120 } },
    { t: 12.26, e: "snap", v: { lean: 0.28, nhx: 92, nhy: -92 } },
    { t: 12.7, e: "out", v: { nhx: 40, nhy: -30, lean: 0.12 } },
    { t: 13.0, e: "io", v: { nhx: 26, nhy: 40, fhw: 1, fhx: 24, fhy: 40, fhk: "open", nhk: "open", nprop: "none" } },
    { t: 13.3, v: { gmode: "strut" } },
    ...mv(13.35, 14.25, 505, 330, 0.2, 0.3),
    { t: 13.33, v: { face: 1 } },
    { t: 13.35, v: { face: -1, lean: -0.05, nhw: 0, fhw: 0 } },
    { t: 14.3, e: "io", v: { yaw: 0, hyaw: 0 } },
    { t: 14.69, v: { face: -1 } },
    { t: 14.71, v: { face: 1 } },
    { t: 14.75, e: "out", v: { nhw: 0, fhw: 1, fhx: 50, fhy: -78, fhk: "open" } },
    { t: 14.86, e: "snap", v: { fhk: "fist", fhx: 52, fhy: -70 } },
    { t: 15.1, e: "io", v: { fhw: 1, fhx: 8, fhy: 90, fhk: "fist", nhw: 1, nhx: 8, nhy: 90, nhk: "fist", lean: -0.07, squash: 1.015 } },
  ], (P, t) => {
    if (t > 7.3 && t < 8.4) {
      P.nhx += Math.cos(t * 12) * 24;
      P.nhy += Math.sin(t * 12) * 24;
      P.lean += Math.sin(t * 5) * 0.04;
    }
    if (t > 11.3 && t < 12.0) {
      P.gw = 0;
      P.nhw = 1;
      P.nhk = "grip";
      P.nprop = "brush";
      P.nhx = 64;
      P.nhy = -55 + 45 * Math.sin(t * 13);
      P.lean = 0.12 + Math.sin(t * 13) * 0.06;
    }
    if (t > 6.5 && t < 8.9) P.hipDrop += Math.sin(t * 20) * 1.2;
    if (t > 8.95 && t < 13.0) P.nprop = "brush";
  });
  const FB = faceTrack([
    { t: 6.0, f: E("greedy", 0.6) },
    { t: 6.3, e: "snap", f: E("determined", 0.9) },
    { t: 6.5, e: "io", f: E("laughing", 0.7) },
    { t: 7.5, e: "io", f: E("greedy", 0.9) },
    { t: 8.5, e: "io", f: E("love", 0.8) },
    { t: 9.1, e: "io", f: E("determined", 0.8) },
    { t: 11.3, e: "io", f: E("determined", 0.95, { lx: 0.6 }) },
    { t: 12.05, e: "io", f: E("furious", 0.7, { lx: 0.4 }) },
    { t: 12.3, e: "snap", f: E("angry", 1.0, { mOpen: 0.5, lx: 0.8 }) },
    { t: 12.9, e: "io", f: E("happy", 0.7) },
    { t: 13.4, e: "io", f: E("contempt", 0.6) },
    { t: 14.4, e: "io", f: E("greedy", 0.6, { lx: 0.3 }) },
    { t: 15.0, e: "io", f: E("greedy", 0.95) },
    { t: 15.7, e: "io", f: E("contempt", 0.9) },
  ]);
  const rockyB = mk(ROCKY, 11, RB, FB, allRocky, [8.4, 12.0, 14.9]);
  const pasteK = track([[0, 0], [11.1, 0.0], [12.0, 0.22], [12.5, 0.22], [12.8, 0.74, "out"], [13.7, 0.97, "out"], [16.2, 1]]);
  const fireB = track([[0, 0], [14.85, 0], [15.6, 1, "out"]]);
  const blenderK = track([[0, 0], [6.4, 0], [6.55, 1, "out"], [8.6, 1], [8.95, 0]]);
  const camBx = track([[6, BLENDER_X - 60], [8.8, BLENDER_X - 60], [11.0, 520, "io"], [12.0, 590], [13.4, 640, "io"], [15.4, 640], [16.2, 340, "io"]]);
  const camBy = track([[6, -290], [11, -300], [12.3, -330], [13.4, -330], [15.0, -620, "io"], [15.5, -600], [16.2, -300, "in"]]);
  const camBz = track([[6, 1.7], [8.9, 1.7], [9.2, 1.4, "io"], [11.0, 1.5], [12.0, 1.75, "io"], [12.9, 1.5], [13.4, 1.3, "io"], [15.0, 0.95, "io"], [15.5, 1.0], [16.2, 2.6, "in"]]);
  S(6.0, "whoosh"); S(6.32, "slam", 0.6); S(6.5, "blender"); S(7.2, "blender", 0.8); S(7.9, "blender", 0.8); S(8.6, "pop");
  S(9.0, "whoosh", 0.5);
  S(12.28, "whoosh"); S(12.62, "splat"); S(12.65, "thud");
  S(14.8, "snap"); S(14.86, "fire"); S(14.9, "boom");
  for (let t = 11.35; t < 12.0; t += 0.24) S(t, "slap", 0.5);
  S(T_C - 0.02, "record");

  const splat = { x0: 600, y0: -232, x1: 650, y1: -660, t0: 12.3, t1: 12.62 };
  const renderB = (c: Ctx, S_: number, t: number) => {
    const cam: Cam = { x: camBx(t), y: camBy(t), zoom: camBz(t) };
    const shk = pulse(t, 6.3, 0.2) * 7 + pulse(t, 12.62, 0.35) * 18 + (t > 14.85 && t < 15.6 ? 14 * (1 - (t - 14.85) / 0.75) : 0);
    const sh = shakeAt(t, shk);
    cam.x += sh.x;
    cam.y += sh.y;
    const env: DesertEnv = { paste: pasteK(t), fire: fireB(t), blender: blenderK(t), ants: 0, wind: 1, slam: 12.62, cactusX: CACTUS_X, blenderX: BLENDER_X, topY: CACTUS_TOP };
    drawDesertBack(c, S_, cam, t, env);
    setCam(c, S_, cam, 1);
    drawActor(c, rockyB, t, LOOK_DESERT, 1);
    // flung paste: gravity arc, then a splat
    if (t >= splat.t0 && t < splat.t1) {
      const u = (t - splat.t0) / (splat.t1 - splat.t0);
      const x = lerp(splat.x0, splat.x1, u);
      const y = lerp(splat.y0, splat.y1, u) - parab(u, 0, 1, 150);
      c.save();
      c.translate(x, y);
      c.rotate(u * 12);
      fillE(c, 0, 0, 34, 24, "#d92b1f");
      fillE(c, -8, -7, 12, 8, "#ff6a4a");
      for (let k = 1; k < 5; k++) fillC(c, -k * 18, Math.sin(k * 2 + t * 30) * 8, 7 - k, "#d92b1f");
      c.restore();
    }
    if (t >= splat.t1 && t < splat.t1 + 0.5) {
      const u = (t - splat.t1) / 0.5;
      c.save();
      c.translate(splat.x1, splat.y1);
      c.beginPath();
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * TAU;
        const r = (k % 2 ? 50 : 120) * (0.6 + u * 0.6);
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.fillStyle = rgba("#d92b1f", 1 - u);
      c.fill();
      c.restore();
    }
    drawDesertFront(c, S_, cam, t, env);
    screenSpace(c, S_);
    if (t > 14.85 && t < 15.4) {
      c.fillStyle = rgba("#ffd27a", 0.55 * (1 - (t - 14.85) / 0.55));
      c.fillRect(0, 0, W, H);
    }
    impactStar(c, S_, 540, 760, (t - 12.62) / 0.3);
    if (t > 8.6 && t < 9.9) sticker(c, S_, t, 8.6, 1.3, "১ কোটি মরিচ = পেস্ট!", 540, 420, 64, "#fff", -0.05, "#e0241b");
    if (t > 13.3) sticker(c, S_, t, 13.55, 1.9, "☠ বিষাক্ত ☠", 540, 400, 84, "#ffe53b", 0.04);
  };

  // ═════════════ SCENE C — the twist: heartbeat, music stops, slow-mo glitch close-up (16.2 – 19.7) ═════════════
  const FC = faceTrack([
    { t: 16.2, f: E("contempt", 0.55) },
    { t: 17.3, e: "io", f: E("bored", 0.35, { mSL: 0.5, mSR: 0.25, lx: 0.4, bLy: 0.4 }) },
    { t: 18.2, e: "io", f: E("greedy", 0.5, { lx: -0.5, mSL: 0.7 }) },
    { t: 19.0, e: "io", f: E("contempt", 0.9, { lid: 0.2 }) },
  ]);
  const RC = poseTrack({ x: 0, y: 0, face: 1, yaw: 0, idle: 1.4 }, [
    { t: 16.2, v: { headTilt: 0.0, lean: 0.02 } },
    { t: 18.0, e: "io", v: { headTilt: 0.07, hyaw: 0.12, nod: 0.15 } },
    { t: 19.5, e: "io", v: { headTilt: -0.05, hyaw: -0.08, nod: 0.3 } },
  ]);
  const rockyC = mk(ROCKY, 11, RC, FC, allRocky, [17.6, 19.0]);
  const beats: number[] = [];
  for (let k = 0; k < 5; k++) beats.push(16.5 + k * 0.85);
  const beatAt = (t: number) => beats.reduce((a, b) => a + Math.max(Math.exp(-(t - b) * 9) * (t >= b ? 1 : 0), Math.exp(-(t - b - 0.3) * 9) * (t >= b + 0.3 ? 0.7 : 0)), 0);
  beats.forEach((b) => { S(b, "heart"); S(b + 0.3, "heart", 0.7); });
  const camCz = track([[T_C, 5.2], [T_D, 6.6]]);
  const renderC = (c: Ctx, S_: number, t: number) => {
    const beat = clamp(beatAt(t), 0, 1);
    drawVoid(c, S_, (t - T_C) * 0.35, beat);
    const z = camCz(t) * (1 + beat * 0.018);
    const sh = shakeAt(t, beat * 4);
    const cam: Cam = { x: 0 + sh.x, y: -318 + sh.y, zoom: z };
    setCam(c, S_, cam, 1);
    drawActor(c, rockyC, t, LOOK_VOID, 0);
    heartVignette(c, S_, beat, 0.12);
    const gl = (t < T_C + 0.5 ? 1 - (t - T_C) / 0.5 : 0) * 1 + pulse(t, 18.45, 0.3) * 0.7 + pulse(t, 19.35, 0.3) * 0.9;
    glitch(c, S_, t, clamp(gl) * 0.8);
  };

  // ═════════════ SCENE D — the imagined victim on the burning cactus, ants (19.7 – 25.3) ═════════════
  const FDx = faceTrack([
    { t: T_D, f: E("scared", 0.9) },
    { t: 20.4, e: "io", f: E("pain", 0.95, { tears: 0.5, wet: 0.8 }) },
    { t: 21.6, e: "io", f: E("terrified", 1.0, { tears: 0.8, wet: 1 }) },
    { t: 22.8, e: "snap", f: E("pain", 1.15, { tears: 1, wet: 1, mOpen: 0.95 }) },
    { t: 24.0, e: "io", f: E("crying", 1.1, { mOpen: 0.9 }) },
  ]);
  const RD = poseTrack({ x: 0, y: 0, face: 1, yaw: 0.2, hipDrop: 0, idle: 0.2 }, [
    { t: T_D, v: { nhw: 0, fhw: 0 } },
  ], (P, t) => {
    const f = 14 + (t > 22.8 ? 8 : 0);
    const a = t * f;
    P.nA = 1.9 * Math.sin(a);
    P.nE = 0.6 + 0.5 * Math.sin(a * 1.3);
    P.fA = 1.9 * Math.sin(a + 2.2);
    P.fE = 0.6 + 0.5 * Math.sin(a * 1.1 + 1);
    P.fnx = 40 * Math.sin(a * 0.9);
    P.fny = -50 - 40 * Math.sin(a * 0.9 + 1);
    P.ffx = 40 * Math.sin(a * 0.9 + 3);
    P.ffy = -50 - 40 * Math.sin(a * 0.9 + 4);
    P.headTilt = 0.2 * Math.sin(a * 0.7);
    P.nod = 0.4 * Math.sin(a * 0.5);
    P.idle = 0;
  });
  const farukD = mk(FARUK_BARE, 21, RD, FDx, [], [20.3, 21.6, 22.9, 24.0], {
    noShadow: true,
    transform: (c, t) => {
      c.translate(CACTUS_X + Math.sin(t * 17) * 6, CACTUS_TOP - 140 + Math.cos(t * 23) * 4);
      c.rotate(Math.PI + Math.sin(t * 11) * 0.22);
    },
  });
  const FDr = faceTrack([
    { t: T_D, f: E("contempt", 0.6) },
    { t: 21.0, e: "io", f: E("greedy", 0.9) },
    { t: 22.7, e: "snap", f: E("laughing", 0.75) },
    { t: 23.6, e: "io", f: E("contempt", 0.95) },
    { t: 24.8, e: "io", f: E("greedy", 1.0) },
  ]);
  const RDr = poseTrack({ x: 0, y: 0, face: 1, yaw: 0.25, hyaw: -0.05, idle: 1 }, [
    { t: T_D, v: { headTilt: 0.04 } }, { t: 22.7, v: { headTilt: -0.06 } }, { t: 24.5, v: { headTilt: 0.07 } },
  ]);
  const rockyInset = mk(ROCKY, 11, RDr, FDr, allRocky, [21.0, 23.6]);
  const antsD = track([[0, 0], [22.7, 0], [24.3, 1]]);
  const camDz = track([[T_D, 1.35], [21.4, 2.0, "io"], [22.7, 2.05], [22.85, 2.45, "out"], [T_E, 2.55]]);
  const camDy = track([[T_D, -760], [21.4, -700, "io"], [T_E, -690]]);
  S(T_D - 0.02, "whoosh", 0.5); S(20.0, "scream", 0.8); S(21.4, "scream", 0.9); S(22.8, "sting"); S(22.85, "boom"); S(23.0, "scream", 1); S(24.1, "scream", 1);
  S(20.1, "fire"); S(22.9, "ants"); S(23.2, "ants", 0.8); S(24.0, "ants", 0.8);
  S(T_E - 0.03, "whoosh");
  const renderD = (c: Ctx, S_: number, t: number) => {
    const cam: Cam = { x: CACTUS_X - 20, y: camDy(t), zoom: camDz(t) };
    const sh = shakeAt(t, 3 + pulse(t, 22.85, 0.4) * 20);
    cam.x += sh.x;
    cam.y += sh.y;
    const env: DesertEnv = { paste: 1, fire: 1, blender: 0, ants: antsD(t), wind: 1, slam: -1, cactusX: CACTUS_X, blenderX: BLENDER_X, topY: CACTUS_TOP };
    drawDesertBack(c, S_, cam, t, env);
    setCam(c, S_, cam, 1);
    drawActor(c, farukD, t, LOOK_DESERT, 0);
    // the seat is on fire
    flame(c, CACTUS_X, CACTUS_TOP + 18, 1.1, t, 4);
    flame(c, CACTUS_X - 40, CACTUS_TOP + 12, 0.8, t, 9);
    flame(c, CACTUS_X + 40, CACTUS_TOP + 12, 0.8, t, 7);
    // ants swarm over the victim
    const n = Math.floor(46 * antsD(t));
    for (let k = 0; k < n; k++) {
      const part = k % 3;
      const px = CACTUS_X + (rnd(k * 3.3) - 0.5) * (part === 0 ? 120 : 90) + Math.sin(t * 5 + k) * 8;
      const py = part === 0 ? CACTUS_TOP + 40 + rnd(k) * 250 : part === 1 ? CACTUS_TOP - 10 - rnd(k) * 130 : CACTUS_TOP + 20 + Math.sin(t * 3 + k) * 20;
      ant(c, px, py + Math.sin(t * 4 + k) * 10, Math.sin(t * 6 + k) * 2.5 + (k % 2 ? 0.5 : 2.6), t, k, 1.6);
    }
    drawDesertFront(c, S_, cam, t, env);
    // sweat/steam at the flaming seat + ground shadow already physically absent (he is mid-air)
    screenSpace(c, S_);
    // Rocky's savage inset
    const ix = 250;
    const iy = 1290;
    const r = 215;
    c.save();
    c.beginPath();
    c.arc(ix, iy, r, 0, TAU);
    c.clip();
    fillR(c, ix - r, iy - r, r * 2, r * 2, "#3a0a1a");
    for (let k = 0; k < 12; k++) {
      c.beginPath();
      c.moveTo(ix, iy);
      c.arc(ix, iy, r * 1.5, (k / 12) * TAU + t * 0.1, (k / 12) * TAU + t * 0.1 + 0.2);
      c.closePath();
      c.fillStyle = rgba("#ff3b2a", 0.12);
      c.fill();
    }
    const z = 3.0;
    c.setTransform(S_ * z, 0, 0, S_ * z, S_ * (ix - 0), S_ * (iy + 322 * z));
    drawActor(c, rockyInset, t, LOOK_VOID, 0);
    c.restore();
    screenSpace(c, S_);
    c.beginPath();
    c.arc(ix, iy, r, 0, TAU);
    c.strokeStyle = "#120008";
    c.lineWidth = 22;
    c.stroke();
    c.strokeStyle = "#ffe53b";
    c.lineWidth = 9;
    c.stroke();
    if (t > 22.85) {
      const n2 = Math.floor(100000 * clamp((t - 22.85) / 1.3));
      sticker(c, S_, t, 22.85, 2.45, bn("🐜 " + indian(n2)), 640, 300, 96, "#fff", -0.03, "#c4160f");
    }
  };

  // ═════════════ SCENE E — the restaurant: the real world, the bill dodger, the chase, the CTA (25.3 – 38.4) ═════════════
  const seat = (x: number, face: number): Partial<Pose> => ({ x, y: 0, face, yaw: 0.85, hipDrop: 32, lean: 0.08, fnx: 75, ffx: 45, fny: 0, ffy: 0 });
  const tFire = at(s8, "আগুনের");
  const tShuo = at(s8, "শুয়োরের");
  const tThar = at(s8, "তার থেকেও");
  const tTokhon = at(s8, "তখন");
  const tYokhon = at(s8, "যখন");
  const RE1 = poseTrack({ ...seat(-230, 1), hyaw: -0.78 }, [
    { t: T_E, v: { lean: 0.2, nhw: 1, nhx: 44, nhy: 50, nhk: "fist", fhw: 1, fhx: 40, fhy: 52, fhk: "fist" } },
    { t: tFire - 0.12, e: "out", v: { nhx: 68, nhy: -34, nhk: "claw", lean: 0.04 } },
    { t: tFire + 0.45, e: "io", v: { nhx: 44, nhy: 50, nhk: "fist", lean: 0.16 } },
    { t: tShuo - 0.1, e: "out", v: { nhx: 76, nhy: 24, nhk: "pointcam", nhs: 1.8, lean: 0.24 } },
    { t: tShuo + 0.7, e: "io", v: { nhx: 18, nhy: 34, nhk: "fist", nhs: 1, lean: 0.06 } },
    { t: tThar + 0.2, e: "io", v: { nhx: 14, nhy: 30, fhx: 16, fhy: 34, fhk: "claw", fhw: 1, lean: -0.04 } },
    { t: tTokhon, e: "io", v: { nhx: 44, nhy: 50, nhk: "fist", fhx: 40, fhy: 52, fhk: "fist", lean: 0.14 } },
    { t: tYokhon + 0.1, e: "io", v: { nhx: 60, nhy: 6, nhk: "open", lean: 0.0 } },
  ], (P, t) => {
    for (const w of [at(s8, "মতো"), at(s8, "জ্বালা"), tShuo + 0.25, tThar + 0.5]) {
      const k = pulse(t, w, 0.2);
      P.lean += 0.06 * k;
      P.nhy -= 8 * k;
    }
    if (t > tThar + 0.2 && t < tTokhon) {
      P.hipDrop += Math.sin(t * 22) * 1.4;
      P.nhx += Math.sin(t * 24) * 2.5;
    }
  });
  const FE1 = faceTrack([
    { t: T_E, f: E("contempt", 0.6) },
    { t: tFire, e: "io", f: E("angry", 0.55) },
    { t: tShuo - 0.1, e: "snap", f: E("furious", 0.75) },
    { t: tThar, e: "io", f: E("pain", 0.5, { mSL: 0.6, mSR: 0.4, mOpen: 0.15 }) },
    { t: tTokhon, e: "io", f: E("suspicious", 0.6) },
    { t: tYokhon, e: "io", f: E("greedy", 0.7) },
  ]);
  const rockyE1 = mk(ROCKY, 11, RE1, FE1, talkOf(segs, "rocky", ["s8"]), [tShuo + 0.5, tTokhon + 0.1]);

  // after the cut: Rocky listens, boils silently, stands, slams the table, then speaks to camera
  const SLAM = 34.62;
  const RE = poseTrack({ ...seat(-230, 1), hyaw: 0.05 }, [
    { t: 29.7, v: { lean: 0.1, nhw: 1, nhx: 44, nhy: 52, nhk: "fist", fhw: 0 } },
    { t: 31.2, e: "io", v: { lean: 0.14, fhw: 1, fhx: 40, fhy: 54, fhk: "fist" } },
    { t: 33.1, e: "snap", v: { lean: 0.22, nhy: 56, fhy: 58 } },
    { t: 34.15, v: { hipDrop: 32, hyaw: 0.05 } },
    { t: 34.42, e: "out", v: { hipDrop: 0, lean: 0.3, nhw: 1, nhx: 28, nhy: -8, nhk: "fist", fhw: 1, fhx: 24, fhy: -4, fhk: "fist", fnx: 0, ffx: 0 } },
    { t: 34.58, e: "snap", v: { nhx: 12, nhy: 92, fhx: 8, fhy: 90, lean: 0.34 } },
    { t: 35.4, e: "io", v: { nhx: 12, nhy: 92, fhx: 8, fhy: 90 } },
    { t: 35.7, e: "out", v: { yaw: 0.15, hyaw: 0, lean: 0.1, nhx: 76, nhy: 26, nhk: "pointcam", nhs: 1.9, nhw: 1, fhx: 34, fhy: 30, fhk: "fist", fhw: 1 } },
    { t: 37.3, e: "io", v: { lean: 0.1 } },
    { t: 37.9, e: "io", v: { lean: 0.02, nhw: 1, nhx: 74, nhy: 28, nhk: "thumb", nhs: 1.1, fhw: 0 } },
  ], (P, t) => {
    if (t > 33.4 && t < 34.1) P.hipDrop += Math.sin(t * 40) * 1.2;
    if (t > SLAM && t < 35.4) P.lean += Math.sin(t * 26) * 0.012;
    if (t > 35.7 && t < 37.3) for (const j of [36.0, 36.35, 36.6, 36.95]) {
      const k = pulse(t, j, 0.2);
      P.nhx += 14 * k;
      P.nhs += 0.3 * k;
      P.lean += 0.06 * k;
    }
  });
  const FE = faceTrack([
    { t: 29.7, f: E("contempt", 0.55, { lx: 0.7 }) },
    { t: 30.9, e: "io", f: E("contempt", 0.7, { lx: 0.4, bLy: 0.6 }) },
    { t: 31.0, e: "io", f: E("suspicious", 0.6, { ly: 0.8, lx: 0.1 }) },
    { t: 32.4, e: "io", f: E("angry", 0.5, { lx: 0.7, mSL: 0.4, mSR: 0.4 }) },
    { t: 32.95, f: E("angry", 0.6, { lx: 0.7 }) },
    { t: 33.02, e: "snap", f: E("furious", 1.0, { vein: 1 }) }, // micro-expression: real rage
    { t: 33.24, e: "io", f: E("happy", 0.45, { mSL: 0.5, mSR: 0.4, quiver: 0.7, flush: 0.6, vein: 0.6 }) }, // the polite smile that does not reach the eyes
    { t: 33.9, e: "io", f: E("happy", 0.4, { quiver: 0.9, flush: 0.9, vein: 1, sq: 0.1, oL: 0.8, oR: 0.8 }) },
    { t: 34.2, e: "snap", f: E("furious", 1.0) },
    { t: 35.35, e: "io", f: E("furious", 0.85) },
    { t: 35.8, e: "io", f: E("greedy", 0.8, { vein: 0.5 }) },
    { t: 36.4, e: "io", f: E("furious", 0.75) },
    { t: 37.0, e: "io", f: E("happy", 0.8, { mSL: 0.9, mSR: 0.6 }) },
    { t: 37.7, e: "io", f: E("happy", 0.7, { oR: 0.05 }) }, // wink
  ]);
  const rockyE = mk(ROCKY, 11, RE, FE, talkOf(segs, "rocky", ["s10"]), [30.9, 33.0, 34.1, 36.0, 37.4]);

  // Faruk: well-fed, burps, lies with a fake smile, tiptoes away, sprints
  const FR = poseTrack({ ...seat(230, -1), hyaw: 0 }, [
    { t: 29.7, v: { lean: -0.08, nhw: 1, nhx: 34, nhy: 36, nhk: "open", fhw: 0 } },
    { t: 30.2, e: "io", v: { lean: -0.2, nod: -0.7 } },
    { t: 30.5, e: "out", v: { lean: -0.04, nod: 0 } },
    { t: 31.15, e: "io", v: { lean: 0.02, nhw: 1, nhx: 22, nhy: -66, nhk: "open", nhr: -0.5, hyaw: -0.3 } },
    { t: 32.0, e: "io", v: { nhx: 60, nhy: 52, nhk: "point", nhr: 0, lean: 0.14, hyaw: 0.1 } },
    { t: 32.45, e: "out", v: { nhx: 96, nhy: 56 } },
    { t: 33.05, e: "io", v: { nhx: 58, nhy: -12, nhk: "grip", nprop: "wallet", lean: -0.04, fhw: 1, fhx: 40, fhy: -20, fhk: "open" } },
    { t: 33.8, e: "io", v: { lean: -0.06 } },
    { t: 34.0, v: { hipDrop: 32, yaw: 0.85, face: -1 } },
    { t: 34.18, e: "out", v: { hipDrop: 0, nhw: 0, fhw: 0, nprop: "none", yaw: 0, lean: 0.1, fnx: 0, ffx: 0 } },
    { t: 34.205, v: { face: -1 } },
    { t: 34.215, v: { face: 1 } },
    { t: 34.3, e: "io", v: { yaw: 0.85, gmode: "sneak" } },
    ...mv(34.25, 34.9, 230, 305, 0.15, 0.1),
    { t: 34.62, v: { x: 305 } },
    ...mv(35.08, 36.2, 305, 1130, 0.25, 0.1),
    { t: 35.04, v: { gmode: "run", lean: 0.3 } },
  ], (P, t) => {
    if (t > 34.9 && t < 35.08) {
      // freeze mid tiptoe, one foot in the air, then look back
      P.gw = 0;
      P.fny = -34;
      P.ffy = 0;
      P.fnx = 14;
      P.lean = -0.1;
      P.nhw = 1;
      P.nhx = 40;
      P.nhy = -20;
      P.nhk = "open";
      P.fhw = 1;
      P.fhx = 36;
      P.fhy = -22;
      P.fhk = "open";
      P.hyaw = -1.5 * sm((t - 34.9) / 0.1);
    }
    if (t >= 35.04 && t < 35.15) P.hyaw = -1.5 * (1 - sm((t - 35.04) / 0.1));
    if (t > 35.1) {
      P.nhw = 0;
      P.fhw = 0;
    }
    if (t >= 34.2 && t < 34.9) {
      P.nhw = 0;
      P.fhw = 0;
    }
  });
  const FFa = faceTrack([
    { t: 29.7, f: E("happy", 0.75, { mTeeth: 0.5 }) },
    { t: 30.18, e: "io", f: E("laughing", 0.6, { mOpen: 0.9, happy: 0.9 }) },
    { t: 30.6, e: "io", f: E("happy", 0.6) },
    { t: 31.1, e: "io", f: E("suspicious", 0.85, { lx: -0.9 }) },
    { t: 31.8, e: "io", f: E("suspicious", 0.7, { lx: 0.9, mSL: 0.7, mSR: 0.5 }) },
    { t: 32.4, e: "io", f: E("happy", 0.55, { oL: 0.85, oR: 0.85, bLa: -0.5, bRa: -0.5, sweat: 0.8, lx: -0.8 }) },
    { t: 33.2, e: "io", f: E("greedy", 0.5, { sweat: 1, lx: 0.9 }) },
    { t: 33.8, e: "io", f: E("suspicious", 0.9, { sweat: 1 }) },
    { t: 34.4, e: "io", f: E("scared", 0.7, { mOpen: 0.1 }) },
    { t: 34.65, e: "snap", f: E("terrified", 1.15) },
    { t: 35.05, e: "snap", f: E("terrified", 1.0, { mOpen: 0.95 }) },
  ]);
  const farukE = mk(FARUK, 21, FR, FFa, talkOf(segs, "faruk"), [31.5, 33.0, 34.4, 34.9]);

  // waiter delivers the bill, then chases
  const WE = poseTrack({ x: 330, y: -14, face: -1, yaw: 0.85, size: 0.97 }, [
    { t: 29.7, v: { x: 330, face: -1, gmode: "walk", nhw: 1, nhx: 40, nhy: -10, nhk: "grip", nprop: "tray", fhw: 0 } },
    ...mv(29.8, 31.0, 330, 125, 0.3, 0.3),
    { t: 31.0, e: "io", v: { nhx: 60, nhy: 46, lean: 0.2 } },
    { t: 31.35, e: "io", v: { nhx: 40, nhy: -10, lean: 0 } },
    { t: 31.38, v: { face: -1 } },
    { t: 31.4, v: { face: 1 } },
    ...mv(31.45, 33.4, 125, 560, 0.3, 0.3),
    { t: 33.45, v: { face: 1 } },
    { t: 33.47, v: { face: -1 } },
    { t: 34.9, v: { nhw: 0, fhw: 0 } },
    { t: 34.98, v: { face: -1 } },
    { t: 35.0, v: { face: 1, gmode: "run", nprop: "none", lean: 0.35, nhw: 1, nhx: 58, nhy: -80, nhk: "fist" } },
    ...mv(35.15, 36.3, 560, 1120, 0.3, 0.2),
  ]);
  const WFace = faceTrack([{ t: 29.7, f: E("normal", 0.3) }, { t: 31.0, f: E("normal", 0.3, { mSL: 0.5, mSR: 0.5 }) }, { t: 34.65, e: "snap", f: E("shocked", 0.7) }, { t: 35.0, e: "io", f: E("furious", 0.8, { mOpen: 0.6 }) }]);
  const waiterE = mk(WAITER, 41, WE, WFace, [], [34.7], { vis: (t) => (t < 29.7 ? 0 : 1) });

  // customers at the far table — chew, then gasp & turn at the slam
  const customer = (x: number, face: number, seed: number): Actor => {
    const P = poseTrack({ ...seat(x, face) }, [{ t: 29.7, v: {} }], (p, t) => {
      p.nhw = 1;
      const k = 0.5 + 0.5 * Math.sin(t * 2.2 + seed);
      p.nhx = lerp(40, 20, k);
      p.nhy = lerp(58, -40, k);
      p.nhk = "grip";
      p.nprop = "spoon";
      if (t > SLAM) {
        const u = clamp((t - SLAM) / 0.15);
        p.nhw = 1 - u;
        p.hyaw = (face > 0 ? -1 : 1) * 1.1 * u * 0.4 + 0;
        p.nod = -0.4 * u;
        p.lean = -0.1 * u;
      }
    });
    const f = faceTrack([{ t: 29.7, f: E("normal", 0.3) }, { t: SLAM, f: E("normal", 0.3) }, { t: SLAM + 0.1, e: "snap", f: E("shocked", 0.85) }]);
    return mk(makeExtra(seed), seed, P, (t) => { const ff = f(t); if (t < SLAM) return { ...ff, mOpen: 0.15 + 0.15 * Math.sin(t * 9 + seed) * (Math.sin(t * 2.2 + seed) > 0 ? 1 : 0) }; return ff; }, [], [SLAM + 0.5]);
  };
  const custs = [customer(640, 1, 51), customer(830, -1, 52)];

  const billT = 31.0;
  const billX = track([[31.9, 40], [32.0, 40], [32.55, -120, "out"]]);
  const chairTilt = (t: number) => (t < 34.3 ? 0 : -Math.min(1.45, ((t - 34.3) / 0.35) ** 2 * 1.45) + osc(t - 34.65, 20, 6) * 0.06 * (t > 34.65 ? 1 : 0));
  const doorOpenT = 35.85;
  const camEx = track([
    [T_E, -150], [29.68, -150], [29.7, 0], [31.13, 0], [31.15, 220], [32.93, 220], [32.95, -200], [34.13, -200], [34.15, 400], [35.48, 400], [35.5, -225], [DUR, -225],
  ]);
  const camEy = track([[T_E, -270], [29.68, -270], [29.7, -330], [31.13, -330], [31.15, -270], [32.93, -270], [32.95, -270], [34.13, -270], [34.15, -330], [35.48, -330], [35.5, -280], [DUR, -280]]);
  const camEz = track([[T_E, 2.1], [29.68, 2.55, "lin"], [29.7, 1.1], [31.13, 1.15, "lin"], [31.15, 2.4], [32.93, 2.5, "lin"], [32.95, 2.6], [34.13, 2.9, "in"], [34.15, 1.0], [35.48, 1.02, "lin"], [35.5, 2.3], [37.2, 2.55, "lin"], [DUR, 2.9, "lin"]]);
  const musics: MusicSec[] = [
    { t0: 0, t1: 16.18, kind: "drama" },
    { t0: 16.9, t1: 25.2, kind: "drone" },
    { t0: 25.3, t1: 33.5, kind: "groove" },
    { t0: 33.5, t1: 35.4, kind: "sad" },
    { t0: 35.5, t1: DUR, kind: "groove" },
  ];
  S(T_E, "boom"); S(T_E, "whoosh", 0.6);
  S(29.95, "violin"); S(30.25, "burp"); S(31.0, "ding"); S(31.1, "clink");
  S(32.2, "slide"); S(33.35, "pop"); S(33.02, "sting"); S(33.5, "vein");
  S(34.3, "chair"); S(SLAM, "slam"); S(SLAM + 0.02, "rattle"); S(SLAM + 0.1, "gasp", 0.8); S(SLAM + 0.12, "gasp", 0.6);
  S(35.04, "whoosh", 0.8); S(doorOpenT, "doorSlam"); S(35.55, "troll"); S(36.0, "hit"); S(36.35, "hit"); S(36.6, "hit"); S(36.95, "hit", 1);
  S(37.25, "ding"); S(37.3, "pop");
  [...footsteps(rockyB, 9, 14.3), ...footsteps(farukE, 34.2, 36.4, 0.4), ...footsteps(waiterE, 29.8, 31.9, 0.4), ...footsteps(waiterE, 35.1, 36.4, 0.4)].forEach((t) => S(t, "step", 0.5));

  const renderE = (c: Ctx, S_: number, t: number) => {
    const cam: Cam = { x: camEx(t), y: camEy(t), zoom: camEz(t) };
    const shk = pulse(t, SLAM, 0.6) * 22 * (1 - (t - SLAM) / 0.9) + pulse(t, 33.5, 0.25) * 8 + pulse(t, doorOpenT, 0.4) * 10 + pulse(t, T_E, 0.3) * 10;
    const sh = shakeAt(t, Math.max(0, shk));
    cam.x += sh.x;
    cam.y += sh.y;
    const env: RestEnv = { slam: SLAM, doorAngle: t < doorOpenT ? 0 : Math.min(1.5, 1.4 * spring(t - doorOpenT, 12, 4)), fan: 1, billT, alarmT: SLAM, billX: billX(t) };
    drawRestBack(c, S_, cam, t, env);
    setCam(c, S_, cam, 1);
    // chairs, characters, then the table (in front of laps)
    drawChair(c, -235, 1, t, chairTilt(t));
    drawChair(c, 235, -1, t);
    drawChair(c, 640, 1, t);
    drawChair(c, 830, -1, t);
    for (const a of custs) drawActor(c, a, t, LOOK_REST, 0);
    drawTable(c, t, env);
    if (t < 29.7) drawActor(c, rockyE1, t, LOOK_REST, 0);
    else {
      drawActor(c, waiterE, t, LOOK_REST, 0);
      drawActor(c, farukE, t, LOOK_REST, 0);
      drawActor(c, rockyE, t, LOOK_REST, 0);
    }
    // burp cloud
    if (t > 30.22 && t < 31.0) txt(c, "ঢেঁউউউ!", 120 + (t - 30.22) * 60, -380 - (t - 30.22) * 80, 64, "#fff", { stroke: "#120008", sw: 12, rot: -0.1 });
    // table slam: speed lines + impact star
    screenSpace(c, S_);
    if (t > SLAM && t < SLAM + 0.3) impactStar(c, S_, 210, 1040, (t - SLAM) / 0.3, "#ffe53b");
    speedLines(c, S_, t, W / 2, 1000, pulse(t, SLAM, 0.3) * 0.8);
    sticker(c, S_, t, 29.95, 1.5, "EMOTIONAL DAMAGE", 540, 420, 78, "#fff", -0.07, "#d9382c");
    sticker(c, S_, t, 33.35, 1.6, "বিকাশ করতেছি 🤡", 540, 430, 72, "#fff", 0.05, "#e2136e");
    sticker(c, S_, t, 35.7, 1.6, "বাঁশ কনফার্ম ✅", 540, 400, 92, "#fff", -0.05, "#e0241b");
    if (t > 37.25) {
      const k = spring(t - 37.25, 12, 6);
      c.save();
      c.translate(W / 2, 330);
      c.scale(k, k);
      txt(c, "ট্যাগ কর তোর", 0, -66, 96, "#ffe53b", { stroke: "#120008", sw: 20 });
      txt(c, "ফাঁকিবাজ বন্ধুকে 👇", 0, 50, 100, "#ffffff", { stroke: "#120008", sw: 20 });
      c.restore();
      txt(c, "কমেন্টে আয়!", W / 2, 1420 + Math.sin(t * 8) * 6, 84, "#ff3a2a", { stroke: "#fff", sw: 22 });
    }
  };

  const render = (c: Ctx, S_: number, t0: number) => {
    const t = q24(t0);
    if (t < T_B) renderA(c, S_, t);
    else if (t < T_C) renderB(c, S_, t);
    else if (t < T_D) renderC(c, S_, t);
    else if (t < T_E) renderD(c, S_, t);
    else renderE(c, S_, t);
    // cut flash (3 frames) on each hard cut
    for (const cutT of cuts) {
      const u = (t - cutT) * 24;
      if (u >= 0 && u < 3) {
        screenSpace(c, S_);
        c.fillStyle = rgba("#ffffff", 0.55 * (1 - u / 3));
        c.fillRect(0, 0, W, H);
      }
    }
    // soft dark vignette to keep faces readable
    const seg = activeSeg(segs, t);
    if (seg && t >= seg.t0 - 0.02) drawSubtitle(c, S_, seg, t);
    void wob;
    void mixFace;
    void FACE_NOOP;
  };
  return { id: "episode", title: "বেইমান বন্ধুর নরক যন্ত্রণা! (৩৮ সেকেন্ড)", duration: DUR, segments: segs, sfx, music: musics, render };
}
const FACE_NOOP = 0;
export type { FK, KF };
