// Story timelines. Every line is timed from its syllable count, and every gesture / cut / SFX is anchored to the WORDS.
import {
  ArmKey,
  BODY0,
  Body,
  CKey,
  Face,
  FACE0,
  HEAD0,
  Head,
  Key,
  Line,
  Sfx,
  Shot,
  buildVisemes,
  compile,
  face,
} from "./core";

type V = { v: number };

export interface Timeline {
  id: "story" | "test";
  title: string;
  duration: number;
  lines: Line[];
  shots: Shot[];
  sfx: Sfx[];
  face: CKey<Face>[];
  head: CKey<Head>[];
  body: CKey<Body>[];
  armL: ArmKey[];
  armR: ArmKey[];
  blinks: number[];
  ropeFall: number | null;
  dark: CKey<V>[];
  glow: CKey<V>[];
  deadArm: CKey<V>[];
  fire: CKey<V>[];
  candlesOut: number | null;
  turnT: number | null;
  hearts: { pick: number; throwT: number; land: number } | null;
  timer: { start: number; end: number } | null;
  endText: number | null;
  glitches: number[];
  mute: [number, number][];
  ticks: [number, number] | null;
  breath: [number, number] | null;
  mirror: boolean;
  setpieces: boolean;
}

export const CAM = {
  WIDE: { x: 540, y: 960, z: 1 },
  TWO: { x: 540, y: 640, z: 1.5 },
  MIRROR: { x: 540, y: 400, z: 2 },
  MED: { x: 540, y: 860, z: 1.7 },
  FACE: { x: 540, y: 830, z: 2.6 },
  HEARTS: { x: 540, y: 1330, z: 1.3 },
  WALL: { x: 175, y: 880, z: 2.3 },
  NECK: { x: 540, y: 820, z: 2.2 },
};

const SPEED = 7.2; // syllables per second (fast VO pace for a 45 s short)
export function lineDur(text: string, slow = 1): number {
  const toks = buildVisemes(text);
  let s = 0;
  for (const k of toks) {
    if (k.v === "rest") s += k.wgt * 0.075;
    else if (k.v !== "M") s += 0.8 / SPEED;
  }
  return Math.max(0.8, s * slow);
}

const LAP_L = { x: 480, y: 1178 };
const LAP_R = { x: 604, y: 1178 };
const ak = (t: number, x: number, y: number, pose: ArmKey["pose"], e?: ArmKey["e"], n?: number): ArmKey => ({ t, x, y, pose, e, n });
const fk = (t: number, name: string, o: Partial<Face> = {}, e?: Key<Face>["e"]): Key<Face> => ({ t, v: face(name, o), e });
const hk = (t: number, v: Partial<Head>, e?: Key<Head>["e"]): Key<Head> => ({ t, v, e });
const bk = (t: number, v: Partial<Body>, e?: Key<Body>["e"]): Key<Body> => ({ t, v, e });
const vk = (t: number, v: number, e?: Key<V>["e"]): Key<V> => ({ t, v: { v }, e });

export function buildStory(): Timeline {
  const L: Record<string, { s: number; e: number }> = {};
  const lines: Line[] = [];
  let cur = 0;
  const add = (id: string, speaker: Line["speaker"], text: string, gap: number, o: { say?: string; mood?: Line["mood"]; slow?: number } = {}) => {
    const s = cur + gap;
    const e = s + lineDur(text, o.slow ?? 1);
    cur = e;
    L[id] = { s, e };
    lines.push({ start: s, end: e, speaker, text, say: o.say, mood: o.mood });
  };
  const A = (id: string, f: number) => L[id].s + (L[id].e - L[id].s) * f;

  // ── SCENE 1: horror hook ──
  add("1a", "ref", "যদি আয়নায় তোমার নিজের ছায়া তোমার দিকে তাকিয়ে *হাসে*,", 1.75, { mood: "creep", slow: 1.1 });
  add("1b", "ref", "তবে বুঝবে...", 0.2, { mood: "creep", slow: 1.2 });
  add("1c", "ref", "তোমার *বাঁচার সময় শেষ* হয়ে এসেছে!", 0.25, { mood: "creep" });
  // ── SCENE 2: puzzle ──
  add("2a1", "ref", "প্যারানরমাল ইনভেস্টিগেটর *শায়ান বন্দি*", 0.55, { mood: "whisper" });
  add("2a2", "ref", "এক তান্ত্রিকের *অভিশপ্ত ঘরে*।", 0.1, { mood: "whisper" });
  add("2b1", "ref", "*মুক্তির একটাই উপায়*—", 0.3, { mood: "whisper" });
  add("2b2", "ref", "এই *তিনটি হৃদয়ের* মধ্যে সঠিক হৃদয়টি", 0.1, { mood: "whisper" });
  add("2b3", "ref", "*আগুনে ফেলতে* হবে।", 0.1, { mood: "whisper" });
  add("2c1", "ref", "ধাঁধা বলছে—", 0.3, { mood: "whisper" });
  add("2c2", "ref", "'যে হৃদয়ে কোনো *রক্ত নেই*,", 0.1, { mood: "whisper" });
  add("2c3", "ref", "কিন্তু মিশে আছে *শত বছরের পাপ!*'", 0.1, { mood: "whisper" });
  add("2d", "ref", "সময় মাত্র *৩০ সেকেন্ড!*", 0.3, { mood: "scared" });
  // ── SCENE 3: deduction ──
  add("3a", "ref", "শায়ান ভাবল উত্তরটা সহজ—", 0.65, { mood: "normal" });
  add("3b", "shayan", "'ছাইয়ে *রক্ত থাকে না*, থাকে *পাপের ইতিহাস!*'", 0.1, { mood: "scared" });
  add("3c", "ref", "সে *ছাইয়ের হৃদয়টা* আগুনে ফেলল!", 0.25, { mood: "scared" });
  add("3d", "ref", "কিন্তু আগুন নিভে পুরো ঘর *ঘুটঘুটে অন্ধকার* হয়ে গেল!", 0.2, { mood: "scared" });
  const candlesOut = A("3d", 0.8);
  // ── SCENE 4: cliffhanger ──
  add("w", "ref", "*ভুল হৃদয়...*", 1.0, { mood: "creep", slow: 1.5, say: "ভুল হৃদয়" });
  add("4a", "ref", "অন্ধকার থেকে ঠান্ডা দুটি *হাত চেপে ধরল* শায়ানের গলা!", 0.55, { mood: "scared" });
  add("4b", "ref", "কানে ভেসে এলো—'*ভুল উত্তর!*'", 0.15, { mood: "scared" });
  add("4c", "ref", "*আসল হৃদয়* কোনটা ছিল?", 0.2, { mood: "scared" });
  add("4d", "ref", "শায়ানের আত্মা কি *আয়নায় বন্দি* হয়ে যাবে?", 0.12, { mood: "scared" });
  add("4e", "ref", "*পার্ট-২* দেখতে এখনই *ফলো করুন* এবং আপনার উত্তর কমেন্টে জানান!", 0.12, { mood: "normal", say: "পার্ট টু দেখতে এখনই ফলো করুন এবং আপনার উত্তর কমেন্টে জানান!" });
  const duration = L["4e"].e + 0.9;

  const tTurn = 1.0;
  const ropeFall = A("2b1", 0) - 0.2;
  const grab = A("4a", 0.5);
  const pick = A("3c", 0.3);
  const throwT = A("3c", 0.78);
  const land = throwT + 0.5;
  const s2 = L["2a1"].s - 0.35;
  const s3 = L["3a"].s - 0.35;
  const s4 = L["3d"].e + 0.05;

  // ── camera: clean cuts, one slow push-in on the biggest line ──
  const sh = (t: number, c: { x: number; y: number; z: number }, extra: Partial<Shot> = {}): Shot => ({ t, ...c, ...extra });
  const shots: Shot[] = [
    sh(0, CAM.WIDE),
    sh(0.92, CAM.MIRROR),
    sh(L["1b"].s - 0.1, CAM.TWO),
    sh(A("1c", 0.35), CAM.FACE),
    sh(s2, CAM.WIDE),
    sh(L["2a2"].s, CAM.FACE),
    sh(ropeFall + 0.15, CAM.MED),
    sh(L["2b2"].s, CAM.HEARTS),
    sh(L["2b3"].s, CAM.WIDE),
    sh(L["2c1"].s + 0.2, CAM.WALL),
    sh(L["2c3"].s, CAM.MED),
    sh(L["2d"].s - 0.05, CAM.FACE),
    sh(s3, CAM.HEARTS),
    sh(L["3b"].s, CAM.FACE),
    sh(L["3c"].s, CAM.HEARTS),
    sh(L["3d"].s, CAM.WIDE),
    sh(s4, CAM.WIDE),
    sh(L["w"].s - 0.05, CAM.MIRROR),
    sh(L["4a"].s, CAM.TWO),
    sh(grab - 0.15, CAM.NECK),
    sh(L["4b"].s, CAM.NECK, { z: 2.2, toZ: 2.6, until: L["4b"].e }),
    sh(L["4b"].e + 0.05, CAM.MIRROR),
    sh(L["4d"].s, CAM.FACE),
    sh(L["4e"].s, CAM.TWO),
  ];

  // ── Shayan face ──
  const faceKeys: Key<Face>[] = [
    fk(0, "normal", { eye: 0.82, smile: -0.1, ly: -0.35 }),
    fk(tTurn - 0.05, "normal", { eye: 0.82, smile: -0.1, ly: -0.35 }),
    fk(tTurn + 0.07, "shocked", { ly: -0.4, trem: 0.6 }, "out"),
    fk(tTurn + 0.9, "fear", { ly: -0.45 }),
    fk(A("1a", 0.6), "fear", { ly: -0.5, eye: 1.15 }),
    fk(A("1c", 0.4), "fear", { eye: 1.32, brow: 1, ly: -0.45 }),
    fk(L["1c"].e + 0.1, "worry", { ly: 0.6, lx: -0.4, trem: 0.7 }),
    fk(L["2a1"].s, "worry", { lx: -0.85, ly: 0.05, trem: 0.4 }),
    fk(A("2a1", 0.65), "worry", { lx: 0.85, ly: 0.05, trem: 0.4 }),
    fk(L["2a2"].s + 0.15, "worry", { lx: 0, ly: 0.8, trem: 0.3 }),
    fk(A("2a2", 0.35), "angry", { eye: 0.8, ly: 0.7, smile: -0.9, trem: 0.5 }),
    fk(ropeFall - 0.05, "angry", { eye: 0.78, ly: 0.7, smile: -0.9, trem: 0.7 }),
    fk(ropeFall + 0.12, "shocked", { eye: 1.12, mo: 0.3, mw: 0.9, ly: 0.5 }, "out"),
    fk(ropeFall + 0.75, "worry", { ly: 0.55, eye: 0.95, trem: 0.2 }),
    fk(L["2b2"].s, "worry", { ly: 0.8, lx: 0, eye: 1.05 }),
    fk(L["2b3"].s, "worry", { lx: 0.95, ly: 0.2, eye: 1.05 }),
    fk(L["2c1"].s, "thinking", { lx: -0.9, ly: -0.3, eye: 0.85, asym: 0.3 }),
    fk(L["2c2"].e, "thinking", { lx: -0.9, ly: -0.3 }),
    fk(L["2c3"].s + 0.1, "thinking"),
    fk(L["2d"].s - 0.05, "thinking"),
    fk(L["2d"].s + 0.1, "shocked", { trem: 0.5 }, "out"),
    fk(L["2d"].e + 0.5, "fear", { eye: 1.1, ly: 0.7 }),
    fk(L["3a"].s + 0.1, "worry", { lx: -0.9, ly: 0.7 }),
    fk(L["3a"].s + 0.55, "worry", { lx: 0, ly: 0.9 }),
    fk(L["3a"].s + 0.95, "worry", { lx: 0.9, ly: 0.7 }),
    fk(L["3a"].e - 0.05, "shocked", { mo: 0.35, mw: 0.9, eye: 1.2, ly: 0.7 }, "out"),
    fk(L["3b"].s + 0.1, "worry", { ly: 0.45, eye: 1.05, trem: 0.7 }),
    fk(A("3b", 0.55), "worry", { ly: 0, lx: 0.1, eye: 1.1, trem: 0.7, brow: 0.5 }),
    fk(L["3c"].s, "fear", { lx: 0.8, ly: 0.8, mo: 0.1, trem: 0.7 }),
    fk(pick + 0.25, "fear", { lx: 0.95, ly: 0.2, mo: 0.1, trem: 0.9 }),
    fk(land + 0.1, "worry", { lx: 0.9, ly: -0.3, brow: 0.7, eye: 1.15 }),
    fk(A("3d", 0.3), "worry", { lx: -0.85, ly: 0.0, eye: 1.1, trem: 0.5 }),
    fk(A("3d", 0.6), "worry", { lx: 0.85, ly: -0.1, eye: 1.15, trem: 0.7 }),
    fk(candlesOut + 0.04, "shocked", { eye: 1.3, trem: 0.8 }, "out"),
    fk(L["w"].s, "fear", { ly: -0.6, trem: 1 }),
    fk(grab - 0.12, "fear", { ly: -0.6, trem: 1 }),
    fk(grab + 0.05, "fear", { eye: 1.32, brow: 1, mo: 0.85, mw: 0.9, smile: -0.8, ly: -0.3, trem: 1 }, "out"),
    fk(L["4b"].e, "fear", { eye: 1.2, mo: 0.55, smile: -0.8, ly: -0.2, trem: 1 }),
    fk(L["4c"].s, "sad", { eye: 0.9, mo: 0.35, ly: 0.1, trem: 1, brow: 0.6 }),
    fk(L["4d"].s, "fear", { eye: 1.15, mo: 0.4, trem: 1 }),
    fk(L["4e"].s + 0.5, "sad", { eye: 0.85, mo: 0.25, trem: 1, ly: 0.2 }),
    fk(duration, "sad", { eye: 0.55, mo: 0.2, trem: 0.8, ly: 0.4 }),
  ];

  // ── head / body ──
  const headKeys: Key<Head>[] = [
    hk(0, { nod: -6, tilt: 0, yaw: 0, pull: 0 }),
    hk(tTurn + 0.05, { nod: -10, pull: 48 }, "out"),
    hk(tTurn + 0.9, { nod: -6, pull: 22 }),
    hk(A("1c", 0.4), { nod: -10, pull: 40, tilt: -0.04 }),
    hk(L["1c"].e + 0.2, { nod: 10, pull: 8, tilt: 0.03 }),
    hk(L["2a1"].s, { yaw: -0.6, nod: 2 }),
    hk(A("2a1", 0.65), { yaw: 0.6 }),
    hk(L["2a2"].s + 0.2, { yaw: 0, nod: 12, tilt: 0.05 }),
    hk(ropeFall, { nod: 10, pull: 0 }),
    hk(ropeFall + 0.15, { nod: -4, pull: 24 }, "out"),
    hk(ropeFall + 0.8, { nod: 8, pull: 0 }),
    hk(L["2b3"].s, { yaw: 0.6, nod: 2 }),
    hk(L["2c1"].s, { yaw: -0.85, tilt: -0.05, nod: -2 }),
    hk(L["2c3"].s, { yaw: 0, tilt: 0.1, nod: 0 }),
    hk(L["2d"].s - 0.05, { tilt: 0.1, pull: 0, nod: 0 }),
    hk(L["2d"].s + 0.12, { tilt: 0, pull: 50, nod: -8 }, "out"),
    hk(L["2d"].e + 0.6, { pull: 4, nod: 6 }),
    hk(L["3a"].s, { nod: 12, yaw: 0, tilt: 0 }),
    hk(L["3b"].s, { nod: 4 }),
    hk(A("3b", 0.62), { nod: -2, tilt: 0.05 }),
    hk(L["3c"].s, { nod: 15, tilt: 0 }),
    hk(land + 0.2, { nod: 0 }),
    hk(candlesOut, { nod: 0, pull: 0 }),
    hk(candlesOut + 0.1, { pull: 30, nod: -6 }, "out"),
    hk(L["w"].s, { pull: 14, nod: -8 }),
    hk(grab - 0.12, { pull: 14, nod: -8, tilt: 0 }),
    hk(grab + 0.06, { pull: 62, nod: -18, tilt: -0.12 }, "out"),
    hk(L["4b"].s, { pull: 56, nod: -14, tilt: -0.1 }),
    hk(L["4c"].s, { pull: 50, nod: -10, tilt: 0.1 }),
    hk(L["4e"].s, { pull: 46, nod: -4, tilt: 0.18 }),
    hk(duration, { pull: 40, nod: 6, tilt: 0.24 }),
  ];
  const bodyKeys: Key<Body>[] = [
    bk(0, { lean: 0, shrink: 0, shake: 0, sway: 0 }),
    bk(tTurn + 0.05, { shrink: 0.6, shake: 0.5 }, "out"),
    bk(L["1c"].e, { shrink: 0.3, shake: 0.3 }),
    bk(L["2a2"].s, { shrink: 0, shake: 0.1 }),
    bk(A("2a2", 0.35), { shake: 0.9 }),
    bk(ropeFall + 0.1, { shake: 0.2 }),
    bk(ropeFall + 0.8, { shake: 0 }),
    bk(L["2d"].s + 0.1, { shrink: 0.5, shake: 0.3 }, "out"),
    bk(L["2d"].e + 0.6, { shrink: 0, shake: 0.1 }),
    bk(L["3b"].s, { shake: 0.4 }),
    bk(L["3c"].s, { lean: 0 }),
    bk(pick, { lean: 58, shake: 0.5 }, "smooth"),
    bk(pick + 0.55, { lean: 8 }),
    bk(land + 0.3, { lean: 0, shake: 0.2 }),
    bk(candlesOut + 0.05, { shrink: 0.6, shake: 0.8 }, "out"),
    bk(grab + 0.05, { shrink: 0.9, shake: 1, lean: -10 }, "out"),
    bk(duration, { shrink: 0.9, shake: 0.9, lean: -10 }),
  ];

  // ── arms: gestures land ON the key words ──
  const armL: ArmKey[] = [
    ak(0, LAP_L.x, LAP_L.y, "tied"),
    ak(ropeFall + 0.05, LAP_L.x, LAP_L.y, "tied"),
    ak(ropeFall + 0.16, LAP_L.x, LAP_L.y, "rest"),
    // counting "তিনটি" on fingers
    ak(A("2b2", 0.02), LAP_L.x, LAP_L.y, "rest"),
    ak(A("2b2", 0.2), 470, 1012, "count", "out", 1),
    ak(A("2b2", 0.3), 470, 1012, "count", "smooth", 1),
    ak(A("2b2", 0.4), 470, 1012, "count", "smooth", 2),
    ak(A("2b2", 0.5), 470, 1012, "count", "smooth", 3),
    ak(A("2b2", 0.9), 470, 1012, "count", "smooth", 3),
    ak(L["2b2"].e + 0.2, LAP_L.x, LAP_L.y, "rest"),
    // shock: freeze mid-air then drop
    ak(L["2d"].s + 0.02, LAP_L.x, LAP_L.y, "rest"),
    ak(L["2d"].s + 0.18, 444, 985, "open", "out"),
    ak(L["2d"].e + 0.3, 444, 985, "open"),
    ak(L["2d"].e + 0.75, LAP_L.x, LAP_L.y, "rest", "in"),
    // explaining
    ak(A("3b", 0.08), LAP_L.x, LAP_L.y, "rest"),
    ak(A("3b", 0.22), 446, 1008, "open", "out"),
    ak(A("3b", 0.9), 446, 1008, "open"),
    ak(L["3b"].e + 0.3, LAP_L.x, LAP_L.y, "rest"),
    // fear: hands up defensively after the candles die
    ak(candlesOut + 0.08, LAP_L.x, LAP_L.y, "rest"),
    ak(candlesOut + 0.35, 432, 945, "palm", "out"),
    ak(grab - 0.2, 432, 945, "palm"),
    // grabbed by the throat: hands claw at the wrists
    ak(grab + 0.12, 478, 880, "fist", "out"),
    ak(grab + 0.45, 486, 898, "fist"),
    ak(grab + 0.8, 476, 876, "fist"),
    ak(grab + 1.3, 488, 900, "fist"),
    ak(grab + 1.8, 476, 878, "fist"),
    ak(L["4c"].s + 0.4, 486, 896, "fist"),
    ak(L["4d"].s + 0.3, 476, 880, "fist"),
    ak(L["4e"].s + 0.6, 486, 896, "fist"),
    ak(duration, 482, 888, "fist"),
  ];
  const armR: ArmKey[] = [
    ak(0, LAP_R.x, LAP_R.y, "tied"),
    ak(ropeFall + 0.05, LAP_R.x, LAP_R.y, "tied"),
    ak(ropeFall + 0.16, LAP_R.x, LAP_R.y, "rest"),
    // raised finger on "একটাই উপায়"
    ak(A("2b1", 0.2), LAP_R.x, LAP_R.y, "rest"),
    ak(A("2b1", 0.5), 664, 905, "point", "out"),
    ak(L["2b1"].e + 0.15, 664, 905, "point"),
    ak(L["2b2"].s + 0.25, LAP_R.x, LAP_R.y, "rest"),
    // point at the fire on "আগুনে"
    ak(A("2b3", 0.05), LAP_R.x, LAP_R.y, "rest"),
    ak(A("2b3", 0.3), 798, 1030, "point", "out"),
    ak(A("2b3", 0.9), 798, 1030, "point"),
    ak(L["2b3"].e + 0.25, LAP_R.x, LAP_R.y, "rest"),
    // thinking: finger on chin
    ak(L["2c2"].s + 0.2, LAP_R.x, LAP_R.y, "rest"),
    ak(A("2c2", 0.8), 588, 846, "point", "smooth"),
    ak(L["2d"].s - 0.12, 588, 846, "point"),
    // shock: freeze, then drop
    ak(L["2d"].s + 0.18, 640, 985, "open", "out"),
    ak(L["2d"].e + 0.3, 640, 985, "open"),
    ak(L["2d"].e + 0.75, LAP_R.x, LAP_R.y, "rest", "in"),
    // "পাপের ইতিহাস" – warning finger
    ak(A("3b", 0.3), LAP_R.x, LAP_R.y, "rest"),
    ak(A("3b", 0.6), 668, 905, "point", "out"),
    ak(A("3b", 0.98), 668, 905, "point"),
    ak(L["3b"].e + 0.3, LAP_R.x, LAP_R.y, "rest"),
    // reach for the ASH heart, carry, throw
    ak(L["3c"].s + 0.02, LAP_R.x, LAP_R.y, "rest"),
    ak(pick - 0.2, 724, 1418, "open", "out"),
    ak(pick, 736, 1468, "hold", "smooth"),
    ak(pick + 0.3, 850, 1330, "hold", "smooth"),
    ak(throwT - 0.12, 868, 1300, "hold"),
    ak(throwT, 925, 1268, "open", "out"),
    ak(throwT + 0.35, 880, 1280, "open"),
    ak(throwT + 0.9, LAP_R.x, LAP_R.y, "rest"),
    ak(candlesOut + 0.08, LAP_R.x, LAP_R.y, "rest"),
    ak(candlesOut + 0.35, 648, 945, "palm", "out"),
    ak(grab - 0.2, 648, 945, "palm"),
    ak(grab + 0.12, 602, 880, "fist", "out"),
    ak(grab + 0.45, 594, 900, "fist"),
    ak(grab + 0.8, 604, 878, "fist"),
    ak(grab + 1.3, 592, 898, "fist"),
    ak(grab + 1.8, 604, 880, "fist"),
    ak(L["4c"].s + 0.4, 594, 898, "fist"),
    ak(L["4d"].s + 0.3, 604, 882, "fist"),
    ak(L["4e"].s + 0.6, 594, 896, "fist"),
    ak(duration, 598, 888, "fist"),
  ];

  const blinks = [
    tTurn + 0.6,
    ropeFall + 0.55,
    L["2b2"].s + 0.05,
    L["2d"].e + 0.15,
    L["3a"].e + 0.2,
    L["3b"].s + 0.05,
    L["3c"].s + 0.1,
    candlesOut + 0.22,
    L["w"].s + 0.5,
    grab + 0.5,
    A("4b", 0.5),
    L["4c"].s + 0.5,
    L["4e"].s + 1.2,
  ];

  const sfx: Sfx[] = [
    { t: tTurn, kind: "crack" },
    { t: tTurn + 0.05, kind: "stab" },
    { t: tTurn + 0.9, kind: "gulp" },
    { t: ropeFall, kind: "rope", dur: 0.7 },
    { t: L["2d"].s, kind: "stab" },
    { t: L["2d"].e + 0.5, kind: "gulp" },
    { t: throwT + 0.45, kind: "burn", dur: 3 },
    { t: candlesOut, kind: "whoosh" },
    { t: L["w"].s, kind: "whisper", dur: L["w"].e - L["w"].s },
    { t: A("w", 0.35), kind: "screech", dur: 1.5 },
    { t: grab, kind: "thud" },
    { t: A("4b", 0.05), kind: "stab" },
  ];

  return {
    id: "story",
    title: "দ্য মিরর অব ডেথ — Part 1",
    duration,
    lines,
    shots,
    sfx,
    face: compile(faceKeys, FACE0),
    head: compile(headKeys, HEAD0),
    body: compile(bodyKeys, BODY0),
    armL,
    armR,
    blinks,
    ropeFall,
    dark: compile<V>(
      [
        vk(0, 0.5),
        vk(L["2d"].s, 0.45),
        vk(throwT + 0.2, 0.3, "out"),
        vk(throwT + 1.2, 0.42),
        vk(candlesOut - 0.01, 0.42),
        vk(candlesOut + 0.1, 0.93, "out"),
        vk(L["w"].s, 0.9),
        vk(duration, 0.88),
      ],
      { v: 0.5 },
    ),
    glow: compile<V>([vk(0, 0), vk(L["w"].s - 0.01, 0), vk(L["w"].s, 1)], { v: 0 }),
    deadArm: compile<V>([vk(0, 0), vk(L["w"].e - 0.1, 0), vk(grab, 1, "in")], { v: 0 }),
    fire: compile<V>(
      [
        vk(0, 0.7),
        vk(throwT + 0.35, 0.7),
        vk(throwT + 0.65, 1.9, "out"),
        vk(throwT + 2.0, 1.0),
        vk(candlesOut - 0.01, 0.9),
        vk(candlesOut + 0.1, 0, "out"),
      ],
      { v: 0.7 },
    ),
    candlesOut,
    turnT: tTurn,
    hearts: { pick, throwT, land },
    timer: { start: L["2d"].s - 0.1, end: candlesOut },
    endText: A("4c", 0),
    glitches: [tTurn, tTurn + 0.2, grab, A("w", 0.35), A("4b", 0.05), A("4c", 0.0)],
    mute: [[L["3d"].e - 0.05, L["w"].s + 0.02]],
    ticks: [L["2a1"].s - 0.2, candlesOut],
    breath: [L["2a1"].s - 0.2, candlesOut],
    mirror: true,
    setpieces: true,
  };
}

// 10 s acting test: ONE character — idle + blink, hears a shocking line, reacts, speaks one line with lip sync.
export function buildTest(): Timeline {
  const lines: Line[] = [];
  const t1s = 2.9;
  const t1e = t1s + lineDur("সময় মাত্র *৩০ সেকেন্ড!*");
  lines.push({ start: t1s, end: t1e, speaker: "ref", text: "সময় মাত্র *৩০ সেকেন্ড!*", mood: "scared" });
  const t2s = 6.0;
  const t2t = "'ছাইয়ে *রক্ত থাকে না*, থাকে *পাপের ইতিহাস!*'";
  const t2e = t2s + lineDur(t2t) + 0.35;
  lines.push({ start: t2s, end: t2e, speaker: "shayan", text: t2t, mood: "scared" });
  const A1 = (f: number) => t1s + (t1e - t1s) * f;
  const A2 = (f: number) => t2s + (t2e - t2s) * f;
  const duration = 10;
  const hit = A1(0.55);

  const faceKeys: Key<Face>[] = [
    fk(0, "normal", { eye: 0.95 }),
    fk(1.2, "normal", { lx: 0.45, ly: 0.05 }),
    fk(1.9, "normal", { lx: -0.4, ly: -0.05 }),
    fk(2.6, "normal", { lx: 0, ly: 0 }),
    fk(hit - 0.04, "normal", { lx: 0, ly: -0.1 }),
    fk(hit + 0.08, "shocked", { trem: 0.5 }, "out"),
    fk(t1e + 0.7, "fear", { eye: 1.1, ly: 0.5 }),
    fk(t1e + 1.4, "thinking"),
    fk(t2s - 0.1, "worry", { lx: 0, ly: 0.3, trem: 0.3 }),
    fk(A2(0.5), "worry", { lx: 0, ly: 0, brow: 0.5, trem: 0.3 }),
    fk(t2e + 0.1, "normal", { eye: 0.85, smile: -0.2 }),
    fk(duration, "normal", { eye: 0.85, smile: -0.25, ly: 0.2 }),
  ];
  const headKeys: Key<Head>[] = [
    hk(0, {}),
    hk(1.2, { yaw: 0.35 }),
    hk(1.9, { yaw: -0.3 }),
    hk(2.6, { yaw: 0 }),
    hk(hit + 0.1, { pull: 50, nod: -8 }, "out"),
    hk(t1e + 0.8, { pull: 4, nod: 6, tilt: 0.04 }),
    hk(t1e + 1.4, { tilt: 0.1, nod: 0, yaw: -0.3 }),
    hk(t2s, { tilt: 0, yaw: 0, nod: 3 }),
    hk(t2e, { nod: 0 }),
    hk(duration, { nod: 6 }),
  ];
  const bodyKeys: Key<Body>[] = [
    bk(0, {}),
    bk(hit + 0.1, { shrink: 0.5, shake: 0.4 }, "out"),
    bk(t1e + 0.9, { shrink: 0, shake: 0.1 }),
    bk(t2e, { shake: 0.2 }),
  ];
  const armL: ArmKey[] = [
    ak(0, LAP_L.x, LAP_L.y, "rest"),
    ak(hit - 0.02, LAP_L.x, LAP_L.y, "rest"),
    ak(hit + 0.16, 444, 985, "open", "out"),
    ak(t1e + 0.45, 444, 985, "open"),
    ak(t1e + 0.9, LAP_L.x, LAP_L.y, "rest", "in"),
    ak(A2(0.08), LAP_L.x, LAP_L.y, "rest"),
    ak(A2(0.22), 446, 1008, "open", "out"),
    ak(A2(0.9), 446, 1008, "open"),
    ak(t2e + 0.3, LAP_L.x, LAP_L.y, "rest"),
  ];
  const armR: ArmKey[] = [
    ak(0, LAP_R.x, LAP_R.y, "rest"),
    ak(hit - 0.02, LAP_R.x, LAP_R.y, "rest"),
    ak(hit + 0.16, 640, 985, "open", "out"),
    ak(t1e + 0.45, 640, 985, "open"),
    ak(t1e + 0.9, LAP_R.x, LAP_R.y, "rest", "in"),
    ak(t1e + 1.3, LAP_R.x, LAP_R.y, "rest"),
    ak(t1e + 1.8, 588, 846, "point", "smooth"),
    ak(t2s - 0.2, 588, 846, "point"),
    ak(t2s + 0.1, LAP_R.x, LAP_R.y, "rest"),
    ak(A2(0.55), LAP_R.x, LAP_R.y, "rest"),
    ak(A2(0.7), 668, 905, "point", "out"),
    ak(A2(0.98), 668, 905, "point"),
    ak(t2e + 0.35, LAP_R.x, LAP_R.y, "rest"),
  ];
  return {
    id: "test",
    title: "Acting test",
    duration,
    lines,
    shots: [{ t: 0, ...CAM.MED }],
    sfx: [
      { t: t1s - 0.05, kind: "stab" },
      { t: t1e + 0.55, kind: "gulp" },
    ],
    face: compile(faceKeys, FACE0),
    head: compile(headKeys, HEAD0),
    body: compile(bodyKeys, BODY0),
    armL,
    armR,
    blinks: [t1e + 0.25, t2s - 0.15],
    ropeFall: null,
    dark: compile<V>([vk(0, 0.4)], { v: 0.4 }),
    glow: compile<V>([vk(0, 0)], { v: 0 }),
    deadArm: compile<V>([vk(0, 0)], { v: 0 }),
    fire: compile<V>([vk(0, 0.7)], { v: 0.7 }),
    candlesOut: null,
    turnT: null,
    hearts: null,
    timer: null,
    endText: null,
    glitches: [],
    mute: [],
    ticks: null,
    breath: null,
    mirror: false,
    setpieces: false,
  };
}
