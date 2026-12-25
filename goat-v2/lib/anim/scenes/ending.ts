import { keys, pendulum, pulse } from "../math";
import { type Ctx } from "../person";
import { drawGoat, goatTrack } from "../goat";
import { crowd, dust, type Cam } from "../world";
import type { SceneDef } from "../engine";
import { vo } from "./common";
import { LM, marketBackdrop, marketFront } from "./market";

const E_DUR = 21.8;
const C_DUR = 3.0;

/** the very first frame again — Ifat gone, the price tag replaced by a handcuff */
function renderLoopGoat(c: Ctx, t: number, cam: Cam) {
  marketBackdrop(c, t, cam.x);
  c.save(); c.translate(-cam.x, 0);
  crowd(c, { seed: 11, x: 1010, gy: 1300, t, facing: -1, scale: 0.86, act: "arms", mood: "think", light: LM, spec: undefined });
  crowd(c, { seed: 21, x: 80, gy: 1340, t, facing: 1, scale: 0.92, act: "idle", mood: "think", light: LM });
  crowd(c, { seed: 22, x: 230, gy: 1300, t, facing: 1, scale: 0.84, act: "whisper", mood: "suspicious", light: LM });
  crowd(c, { seed: 23, x: 790, gy: 1290, t, facing: -1, scale: 0.78, act: "phone", mood: "polite", light: LM });
  const swing = pendulum(t, [[0.3, 0.14], [9.0, 0.3], [12.7, 0.55], [19.5, 0.2]], 1.3, 0.85) + Math.sin(t * 1.2) * 0.012;
  const face = goatTrack(t, [[0, "deadpan"], [1.6, { lid: 0.62, eye: 0.04, slant: -0.2 }, 0.22], [2.05, "contempt", 0.3], [7.0, { lid: 0.5, smirk: 0.8, smile: 0.35, brow: 0.2 }, 1.2], [10.5, "smug", 0.8], [13.0, "grin", 0.9]]);
  face.sun = keys(t, [[12.5, 0], [12.85, 1]]);
  const sparkle = pulse(t, 12.5, 14.0, 0.3);
  drawGoat(c, { x: 640, ground: 1390, facing: -1, t, face, tag: "cuff", scale: 1.05, swing, yaw: 0, dip: Math.sin(t * 0.8) * 0.12, tilt: pendulum(t, [[12.7, 0.12]], 2, 2), light: LM, sparkle, hoof: [0, 0, 0, 0] });
  dust(c, 560, 1400, t, 5, 6, 1, 160);
  c.restore();
  marketFront(c, t, cam.x);
}
const endCam = (t: number): Cam => ({
  x: keys(t, [[0, 0], [6.4, 0], [10, -150]]), y: keys(t, [[6.4, 0], [10, 50]]), z: keys(t, [[0, 1], [6.4, 1.02], [10.5, 2.0], [21.8, 2.4]]), shake: 0,
});
export const endingScene: SceneDef = {
  id: "ending", name: "০১:৪০ বেস্ট এন্ডিং — লুপ ট্র্যাপ", dur: E_DUR, render: renderLoopGoat, cam: endCam, amb: "market", grade: ["#ffe8c0", 0.2],
  music: (t) => (t < 0.8 ? 0 : 0.5),
  texts: [{ t0: 12.8, t1: 19.8, text: "ছাগলটা আজও হাসছে... ", style: "hook", y: 270, size: 70 }],
  vo: [
    vo(0.3, "পনেরো লাখের ছাগলের গল্পে বাবা *হারালেন* চাকরি, ছেলে *হারাল* বাবাকে, আর ছাগল হারাল *কিছুই* না।"),
    vo(6.2, "সে আজও হাটে দাঁড়িয়ে *হাসছে।*"),
    vo(8.6, "শিক্ষা একটাই: ভিডিও বানানোর আগে *হিসাবটা* মিলিয়ে নিয়ো।"),
    vo(12.3, "নইলে ক্যামেরার সামনে ছাগল যত শান্ত, ক্যামেরার পেছনে *বিপদ* তত বড়।"),
    vo(16.7, "তোমার মতে *দোষ* কার বেশি, ছেলের নাকি বাবার?"),
    vo(19.9, "*কমেন্টে* বলো।"),
 ],
  sfx: [{ t: 0.2, type: "bleat", vol: 0.6 }, { t: 0.4, type: "cuff" }, { t: 9.0, type: "cuff", vol: 0.7 }, { t: 12.6, type: "ting" }, { t: 12.75, type: "cuff" }, { t: 12.8, type: "bell" }, { t: 15, type: "bleat", vol: 0.4 }, { t: 20.8, type: "bleat", vol: 0.7 }],
};

const endCamC = (t: number): Cam => ({ x: keys(t, [[0, -150], [1.7, -150], [2.9, 0]]), y: keys(t, [[0, 50], [1.7, 50], [2.9, 0]]), z: keys(t, [[0, 2.4], [1.7, 2.4], [2.9, 1.02]]), shake: 0 });
export const endCard: SceneDef = {
  id: "end", name: "এন্ড কার্ড", dur: C_DUR, render: (c, t, cam) => renderLoopGoat(c, 21.8 + t, cam), cam: endCamC, amb: "market", hideSubs: true, grade: ["#ffe8c0", 0.2],
  music: () => 0.5,
  texts: [
    { t0: 0.1, t1: C_DUR, text: "এমন সত্য ঘটনা আরো শুনতে\nFollow করো!", style: "end", y: 330, size: 62 },
    { t0: 0.5, t1: C_DUR, text: "পরের গল্প মিস কোরো না!", style: "end", y: 1480, size: 60 },
    { t0: 0.1, t1: C_DUR, text: "নাট্যরূপায়িত স্যাটায়ার। অভিযোগসমূহ তদন্তাধীন।", style: "foot", y: 1800, size: 34 },
 ],
  sfx: [{ t: 0.1, type: "pop" }, { t: 0.5, type: "pop" }],
};
