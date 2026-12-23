import type { FaceName, HandType } from "./character";

export type SceneId = "bamboo" | "tower" | "red" | "heart";
export type MusicMood = "mystery" | "rise" | "silence" | "sad" | "none";
export type HeadAction = "nod" | "shake" | "pull" | "tilt";

export interface Pose {
  x: number;
  y: number;
  hand: HandType;
  rot?: number;
}

export interface Gesture {
  r?: Pose;
  l?: Pose;
  d: number; // seconds held before settling back
  osc?: number; // rubbing amplitude
  shoulderUp?: number;
  tremble?: number;
}

// Local character coordinates (feet at 0,0). Positive x = screen right.
export const GESTURES = {
  none: { d: 0.1 },
  palmsExplain: { r: { x: 235, y: -500, hand: "open" }, l: { x: -235, y: -500, hand: "open" }, d: 1.7 },
  palmUp: { r: { x: 205, y: -490, hand: "open" }, d: 1.4 },
  fingerTemple: { r: { x: 128, y: -862, hand: "point" }, d: 1.3 },
  pointViewer: { r: { x: 222, y: -690, hand: "pointFront" }, d: 1.0 },
  handsWide: { r: { x: 305, y: -690, hand: "open" }, l: { x: -305, y: -690, hand: "open" }, d: 1.6 },
  rubHands: { r: { x: 30, y: -480, hand: "fist" }, l: { x: -30, y: -480, hand: "fist" }, d: 1.5, osc: 14 },
  countTwo: { r: { x: 205, y: -725, hand: "two" }, d: 1.2 },
  shrug: { r: { x: 245, y: -555, hand: "open" }, l: { x: -245, y: -555, hand: "open" }, d: 1.5, shoulderUp: 1 },
  joinHands: { r: { x: 26, y: -545, hand: "fist" }, l: { x: -26, y: -545, hand: "fist" }, d: 1.3 },
  pointUp: { r: { x: 185, y: -905, hand: "point" }, d: 1.5 },
  pointLeftUp: { l: { x: -290, y: -840, hand: "point", rot: -0.5 }, d: 1.3 },
  handUp: { r: { x: 150, y: -905, hand: "open" }, d: 1.1 },
  openBoth: { r: { x: 215, y: -785, hand: "open" }, l: { x: -215, y: -785, hand: "open" }, d: 1.4 },
  gaspCover: { r: { x: 30, y: -722, hand: "open" }, l: { x: -30, y: -722, hand: "open" }, d: 1.7 },
  handsHead: { r: { x: 168, y: -880, hand: "open" }, l: { x: -168, y: -880, hand: "open" }, d: 1.6 },
  handOnChest: { r: { x: 46, y: -560, hand: "open" }, d: 1.7 },
  palmDown: { r: { x: 215, y: -470, hand: "open", rot: 0.5 }, l: { x: -215, y: -470, hand: "open", rot: -0.5 }, d: 1.6 },
  chin: { r: { x: 44, y: -652, hand: "fist" }, d: 4.5 },
  fearHands: { r: { x: 212, y: -725, hand: "open" }, l: { x: -212, y: -725, hand: "open" }, d: 1.6, tremble: 1, shoulderUp: 0.6 },
  freeze: { r: { x: 232, y: -695, hand: "open" }, l: { x: -232, y: -695, hand: "open" }, d: 1.3, shoulderUp: 1 },
  thumbsUp: { r: { x: 195, y: -735, hand: "thumb" }, d: 1.6 },
  pointDown: { r: { x: 205, y: -520, hand: "point", rot: Math.PI - 0.3 }, d: 1.3 },
} satisfies Record<string, Gesture>;

export type GestureName = keyof typeof GESTURES;

export interface Cue {
  w?: number; // word index that triggers it
  t?: number; // or seconds from speech start
  g?: GestureName;
  f?: FaceName;
  look?: [number, number];
  head?: HeadAction;
  blink?: boolean;
  wink?: boolean;
  sfx?: "thud" | "sting" | "ping";
  lean?: number;
}

export interface Line {
  speaker: "roni" | "off" | "none";
  scene: SceneId;
  text: string;
  keys: string[];
  dur: number;
  gap: number;
  rate: number;
  pitch: number;
  energy: number;
  music: MusicMood;
  face: FaceName;
  cam?: [number, number];
  cues: Cue[];
  intro?: boolean;
  shake?: boolean;
  title?: boolean;
  endCard?: boolean;
  tail?: number;
  sfx?: "thud" | "sting" | "ping";
}

const L = (o: Partial<Line> & Pick<Line, "scene" | "text" | "dur">): Line => ({
  speaker: "roni",
  keys: [],
  gap: 0.3,
  rate: 1,
  pitch: 1,
  energy: 1,
  music: "none",
  face: "normal",
  cues: [],
  ...o,
});

// ═══════════════ Full episode ═══════════════
export const EPISODE: Line[] = [
  L({
    scene: "bamboo",
    text: "একটু কল্পনা করো তো, তুমি পৃথিবীর সমস্ত বাঁশ একাই কিনে নিয়েছ!",
    keys: ["কল্পনা", "সমস্ত", "বাঁশ"],
    dur: 3.0,
    gap: 0.25,
    rate: 1.05,
    pitch: 0.8,
    energy: 0.9,
    music: "mystery",
    face: "serious",
    intro: true,
    title: true,
    cues: [
      { w: 0, g: "palmUp", blink: true },
      { w: 1, g: "fingerTemple", look: [0.7, -0.8], f: "thinking" },
      { w: 4, g: "pointViewer", f: "serious", look: [0, 0] },
      { w: 6, g: "handsWide", f: "amazed" },
      { w: 9, g: "rubHands", f: "smirk" },
      { w: 10, blink: true },
    ],
  }),
  L({
    scene: "bamboo",
    text: "দু-একটা না, পুরো দুনিয়ার সব বাঁশ এখন শুধু তোমার!",
    keys: ["পুরো", "দুনিয়ার", "তোমার"],
    dur: 2.7,
    gap: 0.3,
    rate: 1.05,
    pitch: 0.8,
    energy: 1,
    music: "mystery",
    face: "smirk",
    cues: [
      { w: 0, g: "countTwo", f: "serious" },
      { w: 1, g: "none", head: "shake" },
      { w: 2, g: "handsWide", f: "amazed", look: [0, -0.3] },
      { w: 6, g: "rubHands", f: "happy", look: [0, 0] },
      { w: 8, g: "pointViewer", head: "nod" },
    ],
  }),
  L({
    scene: "tower",
    text: "তারপর সেই সব বাঁশ জোড়া দিয়ে তুমি এমন একটা টাওয়ার বানালে, যেটা আইফেল টাওয়ারের চেয়েও লম্বা আর দশ গুণ বেশি মোটা!",
    keys: ["টাওয়ার", "আইফেল", "লম্বা", "দশ", "মোটা"],
    dur: 6.0,
    gap: 0.45,
    rate: 1.1,
    pitch: 0.85,
    energy: 1.05,
    music: "rise",
    face: "serious",
    cues: [
      { w: 0, g: "palmsExplain", blink: true },
      { w: 4, g: "joinHands" },
      { w: 9, g: "pointUp", look: [0.3, -0.9], f: "amazed" },
      { w: 12, g: "pointLeftUp", look: [-0.9, -0.4] },
      { w: 15, g: "handUp", look: [0, -0.6], head: "nod" },
      { w: 17, g: "openBoth", look: [0, 0] },
      { w: 20, g: "handsWide", f: "amazed", blink: true },
    ],
  }),
  L({
    scene: "tower",
    text: "পুরো দুনিয়া অবাক হয়ে হাঁ করে তোমার এই কারসাজি দেখছে!",
    keys: ["দুনিয়া", "অবাক", "হাঁ"],
    dur: 3.0,
    gap: 0.25,
    rate: 1.1,
    pitch: 0.85,
    energy: 1.15,
    music: "rise",
    face: "amazed",
    cues: [
      { w: 0, g: "handsWide", f: "serious" },
      { w: 2, g: "openBoth", f: "amazed", head: "pull" },
      { w: 6, g: "pointViewer", f: "smirk" },
      { w: 9, g: "palmsExplain", f: "happy" },
    ],
  }),
  L({
    scene: "red",
    text: "এবার একটু ঠান্ডা মাথায় ভাবো...",
    keys: ["ঠান্ডা", "ভাবো"],
    dur: 2.1,
    gap: 0.9,
    rate: 0.85,
    pitch: 0.7,
    energy: 0.7,
    music: "silence",
    face: "serious",
    shake: true,
    sfx: "thud",
    cues: [
      { w: 0, g: "palmDown", blink: true },
      { w: 2, g: "palmDown", look: [0, 0.3] },
      { w: 4, g: "chin", f: "thinking" },
    ],
  }),
  L({
    scene: "red",
    text: "দুনিয়া কাঁপানো এই বিশাল দানবীয় বাঁশের টাওয়ারটা যদি এখন সোজা তোমার পেছন দিয়ে ঢুকিয়ে দেওয়া হয়...",
    keys: ["দানবীয়", "টাওয়ারটা", "পেছন"],
    dur: 5.4,
    gap: 0.5,
    rate: 0.85,
    pitch: 0.7,
    energy: 0.75,
    music: "silence",
    face: "thinking",
    cam: [1, 1.34],
    cues: [
      { w: 0, g: "chin" },
      { w: 3, g: "handsWide", f: "serious", look: [0, -0.4] },
      { w: 6, g: "palmsExplain" },
      { w: 7, f: "worry", g: "none", head: "tilt", look: [0, 0] },
      { w: 10, g: "pointViewer", f: "worry" },
      { w: 11, g: "fearHands", f: "scared", look: [0, 0.9] },
      { w: 13, g: "freeze", f: "shocked", head: "pull", blink: true, sfx: "sting" },
    ],
  }),
  L({
    scene: "heart",
    text: "তাহলে তুমি যে পরিমাণ অসহ্য ব্যথা পাবে না...",
    keys: ["অসহ্য", "ব্যথা"],
    dur: 2.5,
    gap: 0.85,
    rate: 1.1,
    pitch: 1.1,
    energy: 1,
    music: "sad",
    face: "smirk",
    cues: [
      { w: 0, f: "smirk", g: "palmsExplain", blink: true, look: [0, 0] },
      { w: 4, f: "wince", g: "none" },
      { w: 6, f: "smirk", g: "shrug", head: "shake" },
    ],
  }),
  L({
    scene: "heart",
    text: "বিশ্বাস করো ভাই, তার চেয়েও অনেক বেশি ব্যথা তোমার ওই প্রাক্তন তোমাকে দিয়ে গেছে!",
    keys: ["বিশ্বাস", "ব্যথা", "প্রাক্তন"],
    dur: 4.3,
    gap: 0.35,
    rate: 1.15,
    pitch: 1.1,
    energy: 1.15,
    music: "sad",
    face: "smirk",
    cues: [
      { w: 0, g: "handOnChest", f: "happy" },
      { w: 2, g: "pointViewer", f: "smirk", head: "nod" },
      { w: 5, g: "openBoth", f: "serious" },
      { w: 7, g: "handOnChest", f: "sad", head: "tilt" },
      { w: 10, g: "pointViewer", f: "smirk" },
      { w: 13, g: "shrug", f: "smirk", wink: true },
    ],
  }),
  L({
    scene: "heart",
    text: "বিশ্বাস না হলে কমেন্টে জানাও!",
    keys: ["কমেন্টে", "জানাও"],
    dur: 1.9,
    gap: 0.25,
    rate: 1.15,
    pitch: 1.15,
    energy: 1.2,
    music: "sad",
    face: "smirk",
    endCard: true,
    tail: 1.8,
    cues: [
      { w: 0, g: "shrug", f: "smirk" },
      { w: 3, g: "pointDown" },
      { w: 4, g: "thumbsUp", f: "happy", wink: true, sfx: "ping" },
    ],
  }),
];

// ═══════════════ 9-second acting test (one character) ═══════════════
export const TEST_CLIP: Line[] = [
  L({
    speaker: "none",
    scene: "bamboo",
    text: "",
    dur: 1.7,
    gap: 0,
    face: "normal",
    music: "none",
    cues: [{ t: 0.5, look: [0.5, 0.1] }, { t: 1.2, look: [0, 0], blink: true }],
  }),
  L({
    speaker: "off",
    scene: "bamboo",
    text: "আরে শুনেছ? তোমার সব বাঁশ চুরি হয়ে গেছে!",
    keys: ["বাঁশ", "চুরি"],
    dur: 2.7,
    gap: 0.2,
    rate: 1.1,
    pitch: 1.5,
    face: "normal",
    cues: [
      { w: 0, look: [-0.9, 0], head: "tilt" },
      { w: 3, head: "nod" },
      { w: 5, f: "serious" },
    ],
  }),
  L({
    speaker: "none",
    scene: "bamboo",
    text: "",
    dur: 1.4,
    gap: 0,
    face: "serious",
    cues: [
      { t: 0, f: "shocked", g: "gaspCover", head: "pull", blink: true, look: [0, 0], sfx: "sting" },
      { t: 0.9, blink: true },
    ],
  }),
  L({
    speaker: "roni",
    scene: "bamboo",
    text: "কী! আমার সব বাঁশ চুরি হয়ে গেছে?!",
    keys: ["আমার", "বাঁশ", "চুরি"],
    dur: 2.6,
    gap: 0.15,
    rate: 1.1,
    pitch: 1.0,
    energy: 1.2,
    face: "shocked",
    tail: 0.9,
    cues: [
      { w: 0, f: "shocked", g: "handsHead" },
      { w: 1, g: "handOnChest", f: "scared" },
      { w: 2, g: "handsWide", f: "worry" },
      { w: 4, g: "handsHead", f: "sad", head: "shake" },
    ],
  }),
];
