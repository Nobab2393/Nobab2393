import * as THREE from "three";
import { Character, newFoot, lerpHand, STAND_Y } from "./character";
import { World, WorldState, newWorldState } from "./world";
import { Rig, setMood } from "./toon";
import { clamp, lerp, smooth, ramp, noise, easeBack, hash } from "./math";
import {
  ExprKey, GSeg, Row, VisTrack, Walker, CurvePath, WALK, SADWALK, RUN, WalkOut, applyWalk, applySit, applyVisemes, baseHands, blinkAt, blinkTimes,
  breathing, buildVisemes, evalExpr, gestureTarget, idleAlive, layerGestures, resetPose, track, worldToChest,
} from "./motion";
import { newHand } from "./character";
import { toScript, toVideo } from "./timeline";

export interface Cue {
  id: string;
  start: number;
  end: number;
  text: string; // spoken (TTS)
  display: string; // subtitle
  lip: string; // lip-sync text
  keys: string[];
  style: "soft" | "sad" | "gravel" | "punch";
  rate: number;
  beep?: boolean;
}
export const DURATION = 40.75;
export const TWIST = 20.8;

export const CUES: Cue[] = [
  { id: "a1", start: 0.9, end: 3.7, text: "দেখতে দেখতে ২০২৬ সালটাও শেষের পথে", display: "দেখতে দেখতে ২০২৬ সালটাও শেষের পথে...", lip: "দেখতে দেখতে ২০২৬ সালটাও শেষের পথে ...", keys: ["২০২৬", "শেষের"], style: "soft", rate: 0.94 },
  { id: "a2", start: 4.0, end: 7.1, text: "বছরটা হয়তো অনেকের জন্যই খুব কঠিন ছিল", display: "বছরটা হয়তো অনেকের জন্যই খুব কঠিন ছিল...", lip: "বছরটা হয়তো অনেকের জন্যই খুব কঠিন ছিল ...", keys: ["কঠিন"], style: "soft", rate: 0.94 },
  { id: "b1", start: 8.7, end: 11.7, text: "এই পুরো একটা বছরে, আমার কোনো আচরণে, কোনো কথায়", display: "এই পুরো একটা বছরে... আমার কোনো আচরণে, কোনো কথায়", lip: "এই পুরো একটা বছরে ... আমার কোনো আচরণে, কোনো কথায়", keys: ["বছরে"], style: "sad", rate: 0.95 },
  { id: "b2", start: 11.9, end: 16.4, text: "যদি আমি আপনাকে বিন্দুমাত্র কষ্ট দিয়ে থাকি, কারো মন ভেঙে থাকি", display: "যদি আমি আপনাকে বিন্দুমাত্র কষ্ট দিয়ে থাকি, কারো মন ভেঙে থাকি—", lip: "যদি আমি আপনাকে বিন্দুমাত্র কষ্ট দিয়ে থাকি, কারো মন ভেঙে থাকি", keys: ["কষ্ট", "ভেঙে"], style: "sad", rate: 0.95 },
  { id: "b3", start: 16.6, end: 20.1, text: "তবে বছর শেষে মন থেকে আপনাদের একটা কথাই বলতে চাই", display: "তবে বছর শেষে মন থেকে আপনাদের একটা কথাই বলতে চাই...", lip: "তবে বছর শেষে মন থেকে আপনাদের একটা কথাই বলতে চাই ...", keys: ["একটা কথাই"], style: "sad", rate: 0.93 },
  { id: "c1", start: 22.0, end: 23.25, text: "একটা কাগজ নেন", display: "একটা কাগজ নেন।", lip: "একটা কাগজ নেন", keys: ["কাগজ"], style: "gravel", rate: 0.84 },
  { id: "c2", start: 23.4, end: 25.9, text: "সেখানে আপনার কষ্টের কথা সুন্দর করে লিখুন", display: "সেখানে আপনার কষ্টের কথা সুন্দর করে লিখুন...", lip: "সেখানে আপনার কষ্টের কথা সুন্দর করে লিখুন", keys: ["কষ্টের", "লিখুন"], style: "gravel", rate: 0.86 },
  { id: "c3", start: 26.0, end: 28.4, text: "তারপর কাগজটা ভালো করে চার ভাঁজ করে", display: "তারপর কাগজটা ভালো করে চার ভাঁজ করে—", lip: "তারপর কাগজটা ভালো করে চার ভাঁজ করে", keys: ["চার ভাঁজ"], style: "gravel", rate: 0.86 },
  { id: "c4", start: 28.5, end: 29.1, text: "নিজের", display: "নিজের", lip: "নিজের", keys: [], style: "gravel", rate: 0.86 },
  { id: "beep1", start: 29.1, end: 30.85, text: "পুটকিতে ভরে দে", display: "পু***িতে ভরে দে", lip: "পুটকিতে ভরে দে", keys: ["পু***িতে ভরে দে"], style: "punch", rate: 1, beep: true },
  { id: "c5", start: 30.9, end: 32.15, text: "ভেতর ঢোকায় নেন", display: "ভেতর ঢোকায় নেন!", lip: "ভেতর ঢোকায় নেন", keys: ["ঢোকায়"], style: "gravel", rate: 0.84 },
  { id: "d1", start: 33.85, end: 34.65, text: "আমার তাতে", display: "আমার তাতে", lip: "আমার তাতে", keys: [], style: "gravel", rate: 0.86 },
  { id: "beep2", start: 34.65, end: 35.25, text: "বাল", display: "বা*", lip: "বাল", keys: ["বা*"], style: "punch", rate: 1, beep: true },
  { id: "d2", start: 35.25, end: 36.3, text: "যায় আসে না", display: "যায় আসে না!", lip: "যায় আসে না", keys: ["যায় আসে না!"], style: "gravel", rate: 0.84 },
  { id: "d3", start: 36.55, end: 39.85, text: "যাকে পাঠানো দরকার, তারে ট্যাগ মাইরা দৌড় দেন তো", display: "যাকে পাঠানো দরকার—তারে ট্যাগ মাইরা দৌড় দেন তো!", lip: "যাকে পাঠানো দরকার তারে ট্যাগ মাইরা দৌড় দেন তো", keys: ["ট্যাগ", "দৌড়"], style: "punch", rate: 0.92 },
];

export interface SfxEvent {
  t: number;
  n: string;
  v?: number;
  d?: number;
}

export interface Overlay {
  cue: Cue | null;
  cueDur: number;
  beep: boolean;
  vignette: number;
  tint: [number, number, number, number];
  endCard: number;
  title: number;
  flash: number;
}

/** trapezoid speed profile distance */
export function trap(u: number, T: number, a: number, d: number, L: number) {
  const v = L / (T - 0.5 * (a + d));
  if (u <= 0) return 0;
  if (u >= T) return L;
  if (u < a) return (v * u * u) / (2 * a);
  if (u < T - d) return (v * a) / 2 + v * (u - a);
  const r = T - u;
  return L - (v * r * r) / (2 * d);
}

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

interface Shot {
  t0: number;
  t1: number;
  p0: number[];
  p1: number[];
  l0: number[];
  l1: number[];
  f0: number;
  f1: number;
  sway?: number;
}
const SHOTS: Shot[] = [
  { t0: 0, t1: 3.4, p0: [-0.9, 1.6, 5.2], p1: [-0.6, 1.5, 4.3], l0: [-0.9, 1.1, -1.5], l1: [-0.6, 1.2, -0.8], f0: 44, f1: 42 },
  { t0: 3.4, t1: 5.9, p0: [-0.5, 1.45, 3.7], p1: [0, 1.4, 3.1], l0: [-0.4, 1.15, -0.5], l1: [0, 1.3, 0], f0: 36, f1: 32 },
  { t0: 5.9, t1: 11.9, p0: [0.1, 1.42, 3.0], p1: [0.0, 1.45, 2.6], l0: [0, 1.36, 0], l1: [0, 1.38, 0], f0: 31, f1: 30 },
  { t0: 11.9, t1: 16.6, p0: [-0.25, 1.5, 2.35], p1: [-0.1, 1.52, 1.95], l0: [0, 1.5, 0], l1: [0, 1.52, 0], f0: 28, f1: 26 },
  { t0: 16.6, t1: 20.8, p0: [0.05, 1.6, 2.2], p1: [0.0, 1.62, 1.45], l0: [0, 1.57, 0], l1: [0, 1.6, 0], f0: 26, f1: 24 },
  { t0: 20.8, t1: 21.1, p0: [0, 1.62, 1.45], p1: [0, 1.62, 1.33], l0: [0, 1.6, 0], l1: [0, 1.6, 0], f0: 22, f1: 20, sway: 2 },
  { t0: 21.1, t1: 21.7, p0: [1.8, 1.3, 1.1], p1: [1.6, 1.25, 0.8], l0: [1.2, 0.95, -1.8], l1: [1.15, 0.9, -1.8], f0: 58, f1: 55 },
  { t0: 21.7, t1: 22.9, p0: [0.15, 1.58, 1.5], p1: [0.1, 1.58, 1.4], l0: [0, 1.58, 0], l1: [0, 1.58, 0], f0: 24, f1: 22 },
  { t0: 22.9, t1: 25.8, p0: [0.9, 0.85, 2.5], p1: [0.3, 0.9, 2.7], l0: [0, 1.35, 0], l1: [0, 1.35, 0], f0: 32, f1: 32 },
  { t0: 25.8, t1: 28.4, p0: [-0.6, 1.3, 2.3], p1: [-0.3, 1.3, 2.5], l0: [0, 1.15, 0.2], l1: [0, 1.15, 0.2], f0: 34, f1: 33 },
  { t0: 28.4, t1: 31.0, p0: [0, 1.55, 1.5], p1: [0, 1.56, 1.25], l0: [0, 1.56, 0], l1: [0, 1.56, 0], f0: 24, f1: 20 },
  { t0: 31.0, t1: 33.0, p0: [1.3, 1.45, 2.5], p1: [1.0, 1.5, 2.2], l0: [0.18, 1.35, 0.2], l1: [0.16, 1.45, 0.2], f0: 36, f1: 33 },
  { t0: 33.0, t1: 35.4, p0: [-0.1, 1.58, 1.7], p1: [0.1, 1.6, 1.5], l0: [0, 1.57, 0], l1: [0, 1.57, 0], f0: 24, f1: 23 },
  { t0: 35.4, t1: 37.1, p0: [0.2, 1.0, 2.2], p1: [0, 1.05, 2.0], l0: [0, 1.4, 0], l1: [0, 1.42, 0], f0: 32, f1: 31 },
  { t0: 37.1, t1: 39.4, p0: [-0.3, 1.5, 4.9], p1: [-0.9, 1.5, 4.6], l0: [-0.8, 1.1, -1.2], l1: [-0.9, 1.1, -1.5], f0: 46, f1: 45 },
  { t0: 39.4, t1: 40.5, p0: [0, 1.5, 2.6], p1: [0, 1.5, 2.3], l0: [0, 1.4, 0], l1: [0, 1.42, 0], f0: 30, f1: 28 },
];
const SHAKES: [number, number, number][] = [
  [TWIST, 0.14, 5],
  [21.95, 0.05, 8],
  [29.1, 0.05, 7],
  [33.5, 0.05, 7],
  [36.4, 0.04, 8],
  [38.2, 0.07, 6],
];

const HERO_BODY: Row[] = [
  [0, 0.12, 0.3, 0, 0, -0.02],
  [3.5, 0.12, 0.28, 0, 0.03, -0.02],
  [5.8, 0.1, 0.18, 0.05, 0.05, -0.015],
  [6.9, 0.08, 0.05, 0, 0, 0],
  [7.45, -0.03, -0.14, 0, 0, 0.05],
  [8.3, 0.14, 0.28, 0, 0.04, -0.03],
  [9.5, 0.1, 0.2, 0.04, 0.05, -0.01],
  [12, 0.12, 0.22, -0.04, 0.1, -0.02],
  [15, 0.16, 0.26, 0.03, 0.12, -0.03],
  [17.5, 0.12, 0.16, 0, 0.06, -0.02],
  [20.2, 0.14, 0.2, 0, 0.04, -0.02],
  [20.7, 0.14, 0.2, 0, 0.04, -0.02],
  [20.85, -0.06, -0.06, 0, 0, 0.05],
  [21.6, -0.06, -0.1, 0, -0.08, 0.03],
  [22.6, -0.1, -0.08, 0.1, -0.1, 0.03],
  [26, -0.08, -0.04, -0.05, 0.06, 0.02],
  [30, -0.08, -0.06, 0.05, -0.05, 0.02],
  [33, -0.1, -0.1, 0, 0.08, 0.03],
  [36, -0.08, -0.06, 0, -0.06, 0.02],
  [40, -0.06, -0.04, 0, 0, 0.02],
];
const GAZE: Row[] = [
  [0, 0.85, 0, 0.1, 1.4],
  [3.4, 0.85, 0, 0.1, 1.4],
  [4.6, 0, 0, 0, 0],
  [7.0, 0, 0, 0, 0],
  [7.3, 0.7, 0, 0.8, 0.9],
  [8.5, 0.7, 0, 0.8, 0.9],
  [8.9, 0, 0, 0, 0],
  [11.8, 0, 0, 0, 0],
  [12.2, 0.6, -0.3, 0.8, 0.9],
  [13.2, 0.6, -0.3, 0.8, 0.9],
  [13.6, 0, 0, 0, 0],
  [15.0, 0, 0, 0, 0],
  [15.2, 0.8, 0.4, 0.9, 0.8],
  [16.4, 0.8, 0.4, 0.9, 0.8],
  [16.8, 0, 0, 0, 0],
  [19.0, 0, 0, 0, 0],
  [19.3, 0.85, 0, 0.7, 0.8],
  [20.3, 0.85, 0, 0.7, 0.8],
  [20.5, 0, 0, 0, 0],
  [23.5, 0, 0, 0, 0],
  [23.8, 0.95, 0.1, 1.15, 0.5],
  [25.6, 0.95, 0.1, 1.15, 0.5],
  [25.9, 0, 0, 0, 0],
  [26.3, 0.8, 0, 1.2, 0.55],
  [28.0, 0.8, 0, 1.2, 0.55],
  [28.3, 0, 0, 0, 0],
  [31.1, 0, 0, 0, 0],
  [31.2, 0.9, 0.5, 0.7, 0.2],
  [31.6, 0.9, 0.5, 0.7, 0.2],
  [31.9, 0, 0, 0, 0],
];

const HERO_EXPR: ExprKey[] = [
  { t: 0, e: "neutral", k: 0 },
  { t: 1.0, e: "guilty", k: 0.6, b: 0.8 },
  { t: 3.6, e: "guilty", k: 1, b: 1.0 },
  { t: 7.0, e: "sigh", k: 1, b: 0.5 },
  { t: 8.5, e: "guilty", k: 0.95, b: 0.6 },
  { t: 11.0, e: "teary", k: 0.6, b: 1.2 },
  { t: 13.0, e: "teary", k: 0.9, b: 1.2 },
  { t: 17.0, e: "teary", k: 1, b: 1.0 },
  { t: 19.7, e: "guilty", k: 1, b: 0.7 },
  { t: 20.8, e: "deadpan", k: 1, b: 0.07 },
  { t: 21.2, e: "smirk", k: 0.45, b: 0.5 },
  { t: 21.75, e: "smirk", k: 1, b: 0.25 },
  { t: 22.0, e: "savage", k: 1, b: 0.25 },
  { t: 25.6, e: "smirk", k: 1, b: 0.3 },
  { t: 26.0, e: "savage", k: 0.95, b: 0.3 },
  { t: 28.4, e: "smirk", k: 1, b: 0.2 },
  { t: 29.7, e: "savage", k: 1, b: 0.2 },
  { t: 31.0, e: "smirk", k: 1, b: 0.3 },
  { t: 32.7, e: "savage", k: 1, b: 0.2 },
  { t: 35.3, e: "proud", k: 1, b: 0.3 },
  { t: 37.2, e: "savage", k: 1, b: 0.25 },
  { t: 38.9, e: "smirk", k: 1, b: 0.4 },
];
const FRIEND_EXPR: ExprKey[] = [
  { t: 0, e: "smile", k: 0.6 },
  { t: 1.1, e: "confused", k: 0.5, b: 0.4 },
  { t: 3.8, e: "worry", k: 0.6, b: 0.8 },
  { t: 7.5, e: "worry", k: 1, b: 0.8 },
  { t: 11.9, e: "teary", k: 0.55, b: 1.0 },
  { t: 15.0, e: "teary", k: 0.85, b: 1.0 },
  { t: 19.5, e: "worry", k: 1, b: 0.6 },
  { t: 20.82, e: "shock", k: 1, b: 0.06 },
  { t: 21.9, e: "confused", k: 0.9, b: 0.3 },
  { t: 23.4, e: "smirk", k: 0.7, b: 0.5 },
  { t: 25.2, e: "laugh", k: 0.6, b: 0.5 },
  { t: 28.3, e: "holdLaugh", k: 1, b: 0.3 },
  { t: 29.8, e: "laugh", k: 1, b: 0.2 },
  { t: 31.2, e: "holdLaugh", k: 1, b: 0.3 },
  { t: 32.7, e: "laugh", k: 1, b: 0.3 },
  { t: 35.5, e: "smile", k: 0.7, b: 0.4 },
  { t: 36.0, e: "confused", k: 1, b: 0.3 },
  { t: 36.9, e: "shock", k: 1, b: 0.12 },
];

const HERO_G: GSeg[] = [
  { t0: 7.3, t1: 20.7, g: "chest", side: 1, in: 0.9, out: 0.2 },
  { t0: 15.0, t1: 16.2, g: "wipe", side: -1, in: 0.45, out: 0.45 },
  { t0: 21.85, t1: 22.45, g: "glasses", side: -1, in: 0.2, out: 0.3 },
  { t0: 22.5, t1: 23.3, g: "finger1", side: -1, in: 0.25, out: 0.3 },
  { t0: 23.2, t1: 26.1, g: "paperHold", side: 1, in: 0.3, out: 0.25 },
  { t0: 23.6, t1: 25.6, g: "write", side: -1, in: 0.3, out: 0.3 },
  { t0: 26.2, t1: 28.4, g: "fold", side: 1, in: 0.3, out: 0.15 },
  { t0: 26.2, t1: 28.4, g: "fold", side: -1, in: 0.3, out: 0.15 },
  { t0: 28.4, t1: 30.0, g: "fold", side: 1, in: 0.15, out: 0.25 },
  { t0: 29.7, t1: 31.0, g: "thumbBack", side: -1, in: 0.2, out: 0.3 },
  { t0: 30.1, t1: 30.9, g: "pocket", side: 1, in: 0.2, out: 0.2 },
  { t0: 35.2, t1: 37.0, g: "point", side: -1, in: 0.25, out: 0.2 },
  { t0: 37.0, t1: 38.7, g: "shoo", side: -1, in: 0.2, out: 0.3 },
  { t0: 39.0, t1: 41, g: "point", side: -1, in: 0.3, out: 0.3 },
];
const FRIEND_G: GSeg[] = [
  { t0: 0, t1: 1.3, g: "phone", side: 1, in: 0.1, out: 0.4 },
  { t0: 0, t1: 1.3, g: "phone", side: -1, in: 0.1, out: 0.4 },
  { t0: 1.3, t1: 6.5, g: "popcorn", side: -1, in: 0.5, out: 0.4 },
  { t0: 7.2, t1: 10.6, g: "mouth", side: -1, in: 0.5, out: 0.5 },
  { t0: 12.2, t1: 13.4, g: "wipe", side: 1, in: 0.4, out: 0.4 },
  { t0: 15.4, t1: 16.8, g: "wipe", side: -1, in: 0.4, out: 0.4 },
  { t0: 20.75, t1: 22.0, g: "fling", side: 1, in: 0.06, out: 0.5 },
  { t0: 20.75, t1: 22.0, g: "fling", side: -1, in: 0.06, out: 0.5 },
  { t0: 25.5, t1: 31.5, g: "belly", side: 1, in: 0.6, out: 0.4 },
  { t0: 29.8, t1: 31.2, g: "clap", side: -1, in: 0.3, out: 0.3 },
  { t0: 33.0, t1: 34.8, g: "clap", side: -1, in: 0.3, out: 0.3 },
  { t0: 36.0, t1: 36.9, g: "palmUp", side: 1, in: 0.2, out: 0.1 },
  { t0: 36.0, t1: 36.9, g: "palmUp", side: -1, in: 0.2, out: 0.1 },
];

export class Director {
  st: WorldState = newWorldState();
  heroPath = new CurvePath([[-1.7, -3.4], [-1.7, -2.3], [-1.4, -1.7], [-0.8, -1.1], [-0.2, -0.6], [0, -0.25], [0, 0]]);
  heroWalk = new Walker(this.heroPath, { ...SADWALK, step: 0.55 });
  friendPath = new CurvePath([[0.45, -1.45], [-0.5, -1.5], [-1.35, -1.65], [-1.7, -2.2], [-1.7, -3.6]]);
  friendWalk = new Walker(this.friendPath, RUN);
  blinkH = blinkTimes(3, [4.0, 7.9, 11.9, 15.3, 20.95, 21.2, 22.0, 29.8, 35.4]);
  blinkF = blinkTimes(8, [1.2, 7.4, 20.9, 21.5, 36.1]);
  durs: Record<string, number> = {};
  tracks: Record<string, VisTrack> = {};
  level = 1;
  ts = 0;
  tv = 0;
  sfx: SfxEvent[] = [];
  overlay: Overlay = { cue: null, cueDur: 1, beep: false, vignette: 0.3, tint: [0, 0, 0, 0], endCard: 0, title: 1, flash: 0 };
  private tmp = new THREE.Vector3();
  private feetTmp = [newFoot(), newFoot()];
  private wo: WalkOut = { sway: 0, air: 0, offs: [0, 0], stance: [true, true] };
  private arr = [0, 0, 0, 0, 0, 0];
  private cupHand = newHand(1);
  private cupHeld = false;
  private sitFeet = [new THREE.Vector3(), new THREE.Vector3()];
  paperParent: THREE.Object3D | null = null;

  constructor(
    public hero: Character,
    public friend: Character,
    public world: World,
    public rig: Rig,
    public cam: THREE.PerspectiveCamera,
  ) {
    this.world.paper.visible = false;
    this.hero.chest.add(this.world.paper);
    this.buildSfx();
  }

  setDurations(d: Record<string, number>) {
    this.durs = d;
    this.tracks = {};
  }
  private track(c: Cue) {
    let tr = this.tracks[c.id];
    if (!tr) {
      const dur = this.durs[c.id] ?? c.end - c.start;
      tr = this.tracks[c.id] = buildVisemes(c.lip, c.start, Math.max(0.3, c.end - c.start - 0.02));
      void dur;
    }
    return tr;
  }

  private buildSfx() {
    const S = this.sfx;
    const P = (t: number, n: string, v = 1, d = 0) => S.push({ t, n, v, d });
    P(0.35, "creak", 0.7, 1.2);
    P(1.5, "thud", 0.3);
    P(6.0, "creak", 0.4, 1.0);
    P(7.25, "click", 0.7);
    P(9.6, "thunder", 0.5, 2.5);
    P(7.1, "breath", 0.7, 0.7);
    P(7.9, "breath", 0.8, 1.1);
    P(15.3, "sniff", 0.7);
    P(15.7, "sniff", 0.5);
    P(TWIST, "scratch", 1);
    P(TWIST, "thunder", 0.9, 3);
    P(TWIST + 0.05, "meow", 0.8);
    for (let i = 0; i < 16; i++) P(TWIST + 0.2 + i * 0.07 + hash(i) * 0.1, "pop", 0.3 + hash(i * 3) * 0.3);
    P(21.55, "whoosh", 0.8);
    P(21.95, "ding", 0.9);
    P(21.95, "shing", 0.6);
    P(22.9, "paper", 0.6);
    for (let i = 0; i < 14; i++) P(23.7 + i * 0.14, "scribble", 0.3);
    for (const t of [26.65, 27.15, 27.65, 28.15]) P(t, "crinkle", 0.7);
    P(29.1, "beep", 4.5, 0.78);
    P(34.65, "beep", 4.5, 0.28);
    P(31.7, "paper", 0.4);
    P(33.05, "slurp", 0.8, 0.5);
    P(33.65, "gulp", 0.7);
    P(36.15, "clink", 0.7);
    for (const t of [28.4, 35.4, 37.1]) P(t, "whoosh", 0.6);
    P(37.1, "chime", 0.8);
    P(37.15, "boom", 0.9);
    P(38.05, "boom", 0.8);
    P(38.95, "boom", 0.7);
    P(37.55, "pop2", 0.9);
    P(39.35, "bang", 0.9);
    P(37.45, "thunder", 0.35, 2);
    this.footsteps(this.heroWalk, 1.0, 4.8, 0.8, 1.2, "step", 0.55);
    this.footsteps(this.friendWalk, 37.45, 1.9, 0.5, 0.2, "stepRun", 0.7);
  }
  private footsteps(wk: Walker, t0: number, T: number, a: number, d: number, name: string, vol: number) {
    let prev = [true, true];
    for (let t = t0; t <= t0 + T + 0.3; t += 1 / 100) {
      const s = trap(t - t0, T, a, d, wk.path.L);
      wk.eval(s, this.feetTmp, this.wo);
      for (let p = 0; p < 2; p++) if (this.wo.stance[p] && !prev[p]) this.sfx.push({ t, n: name, v: vol });
      prev = [this.wo.stance[0], this.wo.stance[1]];
    }
    this.sfx.sort((x, y) => x.t - y.t);
  }

  /* ---------------------------------------------------------------- */
  update(tv: number, dt: number) {
    const t = toScript(tv);
    this.ts = t;
    this.tv = tv;
    const st = this.st;
    this.updateWorldState(t, dt);
    this.updateHero(t, dt);
    this.updateFriend(t, dt);
    this.world.update(t, dt, st);
    this.updateCamera(t);
    this.updateLights(t);
    this.updateOverlay(t);
  }

  private updateWorldState(t: number, dt: number) {
    const st = this.st;
    // door
    let door = 0;
    if (t < 5.9) door = 1.78 * smooth((t - 0.35) / 1.2);
    else if (t < 7.3) door = 1.78 * (1 - smooth((t - 5.9) / 1.4));
    else door = 0;
    if (t > 38.1) door = 1.95 * smooth((t - 38.1) / 0.35);
    if (t > 38.45 && t < 39.5) door += Math.sin((t - 38.45) * 18) * 0.05 * Math.exp(-(t - 38.45) * 3);
    st.door = door;
    st.fan = t < 21.9 ? 3 : lerp(3, 10, smooth((t - 21.9) / 1.2));
    st.rain = t < 21.9 ? 1 : lerp(1, 0.35, smooth((t - 21.9) / 3)) * (t > 35.5 ? 1 - smooth((t - 35.5) / 2) * 0.7 : 1);
    const fl = (t0: number, a: number) => (t >= t0 ? a * (Math.exp(-(t - t0) * 7) + 0.6 * Math.exp(-Math.abs(t - t0 - 0.18) * 22)) : 0);
    st.flash = Math.min(1.4, fl(9.6, 0.45) + fl(TWIST, 1) + fl(36.3, 0.35));
    const bt = 60 / 140;
    const tb0 = toVideo(21.95);
    st.beat = this.tv > tb0 ? Math.exp(-((this.tv - tb0) % bt) * 7) : 0;
    st.party = ramp(t, 21.8, 22.3);
    st.clock = 3330 + 7.52 * t;
    st.fw = [36.0, 36.9, 37.8];
    st.lamp = t > TWIST && t < 21.9 ? 0.15 + 0.6 * (hash(Math.floor(t * 30)) > 0.5 ? 1 : 0) : 1;
    st.twist = TWIST;
    st.gust = 0.2 + 0.5 * st.flash + (st.door > 0.1 ? 0.3 : 0);
    this.hero.face.group.getWorldPosition(st.hero);
    void dt;
  }

  private updateLights(t: number) {
    const st = this.st;
    let key = 0xc8d8ff,
      ki = 0.44,
      amb = 0xa4a8d2,
      ai = 0.66;
    if (t >= TWIST && t < 21.9) {
      key = 0x9aa8ff;
      ki = 0.2;
      amb = 0x535a9a;
      ai = 0.5;
    }
    if (t >= 21.9) {
      const k = ramp(t, 21.9, 22.4);
      const cyc = (Math.floor((t - 21.9) / 1.714) % 3) as number;
      const cols = [0xff9bd8, 0xffc27a, 0x9ad8ff];
      const cur = new THREE.Color(cols[cyc]);
      const mix = new THREE.Color(0xc8d8ff).lerp(cur, k);
      key = mix.getHex();
      ki = lerp(0.44, 0.52, k) + st.beat * 0.14;
      amb = new THREE.Color(0xa4a8d2).lerp(new THREE.Color(0xa86cd8), k).getHex();
      ai = lerp(0.66, 0.62, k);
    }
    if (t > 11 && t < TWIST) {
      ki *= 1 - 0.25 * smooth((t - 11) / 4);
    }
    setMood(this.rig, key, ki, amb, ai, st.flash);
  }

  private updateOverlay(t: number) {
    const o = this.overlay;
    let cue: Cue | null = null;
    for (const c of CUES) {
      const endT = c.end;
      if (t >= c.start - 0.02 && t <= endT + 0.3) {
        cue = c;
        o.cueDur = Math.max(0.4, endT - c.start);
      }
    }
    o.cue = cue;
    o.beep = !!(cue && cue.beep && t >= cue.start && t <= cue.end);
    o.vignette = t < TWIST ? 0.45 : t < 21.9 ? 0.7 : 0.25;
    o.tint = t < TWIST ? [60, 80, 160, 0.1] : t < 21.9 ? [0, 0, 20, 0.25] : [200, 60, 200, 0.05 + 0.06 * this.st.beat];
    o.endCard = ramp(t, 36.4, 36.9);
    o.title = (1 - ramp(t, 3.2, 3.8)) * ramp(t, 0.1, 0.5);
    o.flash = this.st.flash;
  }

  private updateCamera(t: number) {
    let sh = SHOTS[SHOTS.length - 1];
    for (const s of SHOTS) if (t >= s.t0 && t < s.t1) sh = s;
    const u = smooth((t - sh.t0) / (sh.t1 - sh.t0));
    const c = this.cam;
    const lp = (a: number[], b: number[], i: number) => lerp(a[i], b[i], u);
    let shx = 0,
      shy = 0;
    for (const [ts, amp, dec] of SHAKES) {
      if (t >= ts) {
        const e = amp * Math.exp(-(t - ts) * dec);
        shx += Math.sin((t - ts) * 63) * e;
        shy += Math.cos((t - ts) * 71) * e;
      }
    }
    const hh = 0.012 * (sh.sway ?? 1);
    const yo = 0.05;
    c.position.set(lp(sh.p0, sh.p1, 0) + noise(t * 0.7) * hh + shx * 0.5, lp(sh.p0, sh.p1, 1) + yo + noise(t * 0.6 + 3) * hh + shy * 0.5, lp(sh.p0, sh.p1, 2));
    c.lookAt(lp(sh.l0, sh.l1, 0) + noise(t * 0.4 + 9) * hh * 0.8, lp(sh.l0, sh.l1, 1) + yo + noise(t * 0.5 + 5) * hh * 0.8, lp(sh.l0, sh.l1, 2));
    c.rotation.z += shx * 0.05;
    const fov = lerp(sh.f0, sh.f1, u);
    if (Math.abs(c.fov - fov) > 1e-4) {
      c.fov = fov;
      c.updateProjectionMatrix();
    }
    c.updateMatrixWorld(true);
  }

  /* ---------------------------------------------------------------- */
  private activeCue(t: number) {
    for (const c of CUES) {
      if (t >= c.start - 0.06 && t <= c.end + 0.1) return c;
    }
    return null;
  }

  private face(ch: Character, ex: ExprKey[], blinks: number[], t: number, speak: boolean, seed: number) {
    const f = evalExpr(ex, t, ch.faceP);
    // micro-expressions + slight asymmetry
    f.browL[1] += noise(t * 0.8 + seed) * 0.09;
    f.browR[1] += noise(t * 0.7 + seed + 3) * 0.09 - 0.03;
    f.browR[2] -= 0.04;
    f.cornerL += noise(t * 0.5 + seed + 7) * 0.06;
    f.cornerR += noise(t * 0.5 + seed + 11) * 0.06 - 0.02;
    f.gazeX = noise(t * 2.2 + seed) * 0.03;
    f.gazeY = noise(t * 1.9 + seed + 4) * 0.025;
    if (speak) {
      const c = this.activeCue(t);
      if (c) {
        const lvl = applyVisemes(f, this.track(c), t, this.level);
        void lvl;
      }
    }
    f.blink = blinkAt(blinks, t);
    return f;
  }

  private updateHero(t: number, dt: number) {
    const h = this.hero;
    resetPose(h);
    const L = this.heroPath.L;
    const s = trap(t - 1.0, 4.8, 0.8, 1.2, L);
    const walking = t > 1.0 && t < 5.8;
    const mood = t < 20.8 ? 1 : 0;
    applyWalk(h, this.heroWalk, s, t, walking ? 1 : 0.6 * mood);
    if (!walking) baseHands(h, t);
    if (!walking) idleAlive(h, t, 1.3);
    // body acting
    const a = track(HERO_BODY, t, this.arr);
    h.spineRot.x += a[0] - (walking ? 0.12 : 0);
    h.headRot.x += a[1] - (walking ? 0.12 : 0);
    h.headRot.y += a[2];
    h.headRot.z += a[3];
    h.shrug[0] += a[4];
    h.shrug[1] += a[4];
    // beat bounce (party)
    const st = this.st;
    if (t > 21.9) {
      h.headRot.x += st.beat * 0.035;
      h.spineRot.x += st.beat * 0.02;
      h.headRot.z += Math.sin(t * Math.PI * 2 * (140 / 60 / 2)) * 0.05 * st.party;
      h.pelvisOff.x += Math.sin(t * Math.PI * 2 * (140 / 60 / 4)) * 0.03 * st.party;
    }
    // sigh / sob: chest heave
    const sigh = ramp(t, 7.1, 7.8) * (1 - ramp(t, 7.9, 8.9));
    h.chestRot.x += -sigh * 0.1;
    h.chestScale += sigh * 0.05;
    const sob = ramp(t, 11, 12) * (1 - ramp(t, 20.6, 20.8));
    h.chestRot.x += Math.sin(t * 4.2) * 0.012 * sob;
    h.shrug[0] += Math.max(0, Math.sin(t * 4.2)) * 0.012 * sob;
    // turn toward table for the sip
    const turn = ramp(t, 30.7, 31.2) * (1 - ramp(t, 35.0, 35.5));
    h.pelvisRot.y += 0.18 * turn;
    h.spineRot.y += 0.25 * turn;
    h.headRot.y -= 0.15 * turn;
    // gestures
    layerGestures(h, HERO_G, t);
    this.cupLogic(t);
    this.paperLogic(t);
    // accessories
    if (h.glasses) {
      const u = t - 21.7;
      h.glasses.visible = u > 0;
      if (u > 0) {
        const fall = 0.26;
        let y = 0;
        if (u < fall) y = 0.9 * (1 - (u / fall) ** 2);
        else y = 0.05 * Math.abs(Math.sin((u - fall) * 15)) * Math.exp(-(u - fall) * 7);
        h.glasses.position.y = y;
        h.glasses.rotation.z = u < fall ? 0.35 * (1 - u / fall) : Math.sin((u - fall) * 25) * 0.05 * Math.exp(-(u - fall) * 8);
      }
    }
    if (h.chainG) {
      const u = (t - 22.0) / 0.35;
      h.chainG.visible = u > 0;
      h.chainG.scale.setScalar(Math.max(0.001, easeBack(clamp(u))));
    }
    // face
    this.face(h, HERO_EXPR, this.blinkH, t, true, 1);
    const f = h.faceP;
    const tr = ramp(t, 16.8, 18) * (1 - ramp(t, 20.7, 20.82));
    f.mouthW *= 1 - 0.06 * tr * (0.5 + 0.5 * Math.sin(t * 38));
    f.cornerL -= 0.14 * tr * (0.5 + 0.5 * Math.sin(t * 31));
    f.cornerR -= 0.14 * tr * (0.5 + 0.5 * Math.sin(t * 33 + 1));
    f.browL[0] += 0.05 * tr * Math.sin(t * 20);
    f.cry = Math.max(f.cry, ramp(t, 12.5, 14) * (1 - ramp(t, 20.7, 20.8)) * 0.9);
    // cup in front of the mouth: closed pursed lips while sipping
    if (t > 32.0 && t < 32.5) {
      f.open = 0.1;
      f.pucker = 0.6;
      f.press = 0;
      f.eyeL = 0.7;
      f.eyeR = 0.7;
    }
    // gaze target
    const g = track(GAZE, t, this.arr);
    const camPos = this.cam.position;
    const tgt = this.tmp.copy(camPos);
    if (g[0] > 0.001) tgt.lerp(v3(g[1], g[2], g[3]), g[0]);
    const fw = ramp(t, 37.2, 37.6) * (1 - ramp(t, 38.5, 38.9));
    if (fw > 0.001) {
      const fp = this.friend.face.group.getWorldPosition(new THREE.Vector3());
      tgt.lerp(fp, fw);
    }
    h.gazeTarget = tgt.clone();
    h.lookW = 0.75;
    h.solve(dt, t);
  }

  private cupLogic(t: number) {
    const h = this.hero;
    const w = this.world;
    const T0 = 30.9,
      Tg = 31.35,
      Tl = 31.5,
      Ts = 32.0,
      Te = 32.4,
      Tr = 32.9,
      Tp0 = 34.7,
      Tp1 = 35.2;
    const cupC = this.tmp.copy(w.cupHome);
    const cupChest = worldToChest(h, cupC.clone(), new THREE.Vector3());
    const wrist = cupChest.clone().add(v3(0.055, 0.0, -0.06));
    const mouthP = v3(0.07, 0.5, 0.26);
    const holdP = v3(0.15, 0.3, 0.3);
    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    const qTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.85)).multiply(q0);
    const hd = this.cupHand;
    gestureTarget("fold", 0, 1, 1, hd); // seed fingers
    hd.f = [0.3, 0.65, 0.7, 0.7, 0.75];
    hd.pole.set(0.8, -0.6, -0.2);
    let wgt = 0;
    const out = hd.p;
    hd.q.copy(q0);
    if (t >= T0 && t < Tp1 + 0.5) {
      if (t < Tg) {
        wgt = ramp(t, T0, Tg);
        out.copy(wrist);
      } else if (t < Tl) {
        wgt = 1;
        out.copy(wrist);
      } else if (t < Ts) {
        const u = smooth((t - Tl) / (Ts - Tl));
        wgt = 1;
        out.lerpVectors(wrist, mouthP, u);
        hd.q.slerpQuaternions(q0, qTilt, u);
      } else if (t < Te) {
        wgt = 1;
        out.copy(mouthP);
        hd.q.copy(qTilt);
        out.z += Math.sin((t - Ts) * 12) * 0.004;
      } else if (t < Tr) {
        const u = smooth((t - Te) / (Tr - Te));
        wgt = 1;
        out.lerpVectors(mouthP, holdP, u);
        hd.q.slerpQuaternions(qTilt, q0, u);
      } else if (t < Tp0) {
        wgt = 1;
        out.copy(holdP);
        out.y += Math.sin(t * 1.4) * 0.006;
      } else if (t < Tp1) {
        const u = smooth((t - Tp0) / (Tp1 - Tp0));
        wgt = 1;
        out.lerpVectors(holdP, wrist, u);
      } else {
        wgt = 1 - ramp(t, Tp1, Tp1 + 0.45);
        out.copy(wrist);
      }
      lerpHand(h.hands[0], hd, wgt);
    }
    const held = t >= Tg && t < Tp1;
    if (held !== this.cupHeld) {
      this.cupHeld = held;
      if (held) {
        h.hand[0].add(w.cup);
        w.cup.position.set(-0.055, -0.06, 0);
        w.cup.rotation.set(Math.PI / 2, 0, 0);
      } else {
        w.g.add(w.cup);
        w.cup.position.copy(w.cupHome);
        w.cup.rotation.set(0, 0, 0);
      }
    }
    if (!held && !this.cupHeld) {
      w.cup.position.copy(w.cupHome);
    }
  }

  private paperLogic(t: number) {
    const p = this.world.paper;
    const vis = t >= 22.9 && t < 30.75;
    p.visible = vis;
    if (!vis) return;
    const a = ramp(t, 22.9, 23.3);
    let x = 0.13,
      y = 0.27,
      z = 0.44,
      rx = 0,
      sx = 1,
      sz = 1,
      sy = 1;
    const fold = ramp(t, 26.3, 26.7);
    if (fold > 0) {
      x = lerp(0.13, 0.0, fold);
      y = lerp(0.27, 0.3, fold);
      z = lerp(0.44, 0.42, fold);
      rx = lerp(0, -1.3, fold);
    }
    const f1 = easeBack(clamp((t - 26.65) / 0.25)),
      f2 = easeBack(clamp((t - 27.15) / 0.25)),
      f3 = easeBack(clamp((t - 27.65) / 0.25)),
      f4 = easeBack(clamp((t - 28.15) / 0.25));
    sz = 1 - 0.5 * f1 - 0.25 * f3;
    sx = 1 - 0.5 * f2 - 0.25 * f4;
    sy = 1 + 3 * (f1 + f2 + f3 + f4);
    if (t > 28.45) {
      const u = ramp(t, 28.45, 28.9);
      x = lerp(0, 0.1, u);
      y = lerp(0.3, 0.34, u);
      z = lerp(0.42, 0.4, u);
      rx = lerp(-1.3, -0.6, u);
    }
    if (t > 30.1) {
      const u = ramp(t, 30.1, 30.7);
      x = lerp(0.1, 0.12, u);
      y = lerp(0.34, 0.03, u);
      z = lerp(0.4, 0.16, u);
    }
    const hide = 1 - ramp(t, 30.55, 30.75);
    p.position.set(x, y, z);
    p.rotation.set(rx, 0, 0);
    p.scale.set(sx * a * hide, sy * a * hide, sz * a * hide);
  }

  private updateFriend(t: number, dt: number) {
    const f = this.friend;
    resetPose(f);
    const sitRoot = v3(0.45, 0, -1.78);
    const tStand = 36.95,
      tRun = 37.45;
    f.gazeTarget = null;
    if (t < tStand) {
      f.rootPos.copy(sitRoot);
      f.rootYaw = 0;
      applySit(f, t, 0.46, 0.42);
      f.pelvisOff.z = -0.07;
      f.spineRot.x = -0.1;
      baseHands(f, t);
      breathing(f, t, 1);
      // lean + startle
      const sk = Math.exp(-Math.max(0, t - 20.8) * 7) * (t >= 20.8 ? 1 : 0);
      f.pelvisUp += sk * 0.12;
      f.spineRot.x += -sk * 0.25;
      f.headRot.x += -sk * 0.2;
      const lau = ramp(t, 25.2, 26) * (1 - ramp(t, 35.4, 36)) * Math.max(0, Math.sin(t * 13) * 0.5 + 0.3);
      f.spineRot.x += lau * 0.08;
      f.chestRot.x += lau * 0.06;
      f.headRot.x -= lau * 0.1;
      layerGestures(f, FRIEND_G, t);
      this.face(f, FRIEND_EXPR, this.blinkF, t, false, 5);
      // look at phone, then at hero
      const toPhone = 1 - ramp(t, 1.0, 1.6);
      const hp = this.hero.face.group.getWorldPosition(new THREE.Vector3());
      const phone = v3(0.45, 0.8, -1.2);
      const tgt = hp.clone().lerp(phone, toPhone);
      const toCam = ramp(t, 36.0, 36.4) * (1 - ramp(t, 36.8, 37.0));
      tgt.lerp(this.cam.position, toCam);
      f.gazeTarget = tgt;
      f.lookW = 0.8;
      f.faceP.eyeL = Math.min(f.faceP.eyeL, 1.4);
      f.solve(dt, t);
      f.root.visible = true;
      this.sitFeet[0].copy(f.feet[0].p);
      this.sitFeet[1].copy(f.feet[1].p);
      return;
    }
    const L = this.friendPath.L;
    const u = smooth((t - tStand) / (tRun - tStand));
    if (t < tRun) {
      const p0 = this.friendPath.curve.getPointAt(0);
      const tg = this.friendPath.curve.getTangentAt(0.001);
      f.rootPos.set(lerp(sitRoot.x, p0.x, u), 0, lerp(sitRoot.z, p0.z, u));
      f.rootYaw = lerp(0, Math.atan2(tg.x, tg.z), u);
      this.friendWalk.eval(0, this.feetTmp, this.wo);
      for (let i = 0; i < 2; i++) {
        f.feet[i].p.lerpVectors(this.sitFeet[i], this.feetTmp[i].p, u);
        f.feet[i].p.y += Math.sin(u * Math.PI) * 0.1 * (i ? 1 : 0.6);
        f.feet[i].yaw = lerp(0, this.feetTmp[i].yaw, u);
        f.feet[i].pitch = 0;
      }
      f.pelvisY = null;
      f.pelvisUp = lerp(0, -0.06, u) + Math.sin(u * Math.PI) * 0.03;
      f.spineRot.x = lerp(-0.1, 0.2, u) + Math.sin(u * Math.PI) * 0.12;
      baseHands(f, t);
      f.hands[0].p.set(0.3, 0.1 + 0.4 * u, 0.2);
      f.hands[1].p.set(-0.3, 0.1 + 0.4 * u, 0.2);
    } else {
      const s = trap(t - tRun, 1.9, 0.5, 0.2, L);
      applyWalk(f, this.friendWalk, s, t, 0);
    }
    this.face(f, FRIEND_EXPR, this.blinkF, t, false, 5);
    f.faceP.eyeL = Math.max(f.faceP.eyeL, 1.1);
    f.faceP.eyeR = Math.max(f.faceP.eyeR, 1.1);
    f.faceP.open = Math.max(f.faceP.open, 0.7 + Math.sin(t * 22) * 0.12);
    f.gazeTarget = this.tmp.set(f.rootPos.x + Math.sin(f.rootYaw) * 3, 1.4, f.rootPos.z + Math.cos(f.rootYaw) * 3).clone();
    f.lookW = 0.9;
    f.solve(dt, t);
    f.root.visible = t < 39.8;
  }
}

export { STAND_Y };
