/* eslint-disable @typescript-eslint/no-explicit-any */
import { TAU, clamp, ease, hash, faceAt, blinkAt, lipAt, FKey, Face, expr } from "./core";
import { Look, Pose, P, drawHuman, lerpPose, Ctx } from "./rig";

// ---------------- sound hook (footsteps etc.) ----------------
export const hooks: { step: (who: string) => void; on: boolean } = { step: () => {}, on: false };
const stepCache = new Map<string, number>();

// ---------------- LOOKS (locked designs) ----------------
export const LOOKS: Record<string, Look> = {
  ifat: { skin: "#eaa97c", hair: "#1d1722", hairStyle: "quiff", shirt: "#ff5a36", sleeve: "short", outfit: "tee", trim: "#ffd23f", pants: "#2f5fa8", shoe: "#f4f4f4", glasses: "sun", chain: true, headR: 58 },
  matiur: { skin: "#d9a077", hair: "#cfcfcf", hairStyle: "bald", shirt: "#2a3f6b", sleeve: "long", outfit: "suit", pants: "#233559", shoe: "#222029", glasses: "thick", belly: 1.1, tie: "#d62f3f", headR: 62 },
  farmer: { skin: "#b9774f", hair: "#2b2b2b", hairStyle: "short", shirt: "#efe6c9", sleeve: "long", outfit: "shirt", pants: "#444", lungi: "#2f9a6e", shoe: "#6b4a2e", stache: "#2b2b2b", headR: 58, belly: 0.4 },
  oldman: { skin: "#c48a60", hair: "#ececec", hairStyle: "topi", shirt: "#fbfaf4", sleeve: "long", outfit: "panjabi", trim: "#9a9a90", pants: "#eeeeee", shoe: "#8a6a4a", glasses: "thick", beard: "#ececec", headR: 57, belly: 0.3 },
  clerk: { skin: "#d39a70", hair: "#23202b", hairStyle: "short", shirt: "#9fc3e8", sleeve: "long", outfit: "shirt", pants: "#6a6a74", shoe: "#2b2430", glasses: "thick", headR: 56 },
  investigator: { skin: "#e0a77f", hair: "#1f1b26", hairStyle: "short", shirt: "#3f4f60", sleeve: "long", outfit: "suit", pants: "#2e3948", shoe: "#1d1b22", tie: "#8a94a0", stache: "#1f1b26", headR: 58 },
  peon: { skin: "#b8794f", hair: "#2a2020", hairStyle: "cap", hairAlt: "#c9b27a", shirt: "#c9b27a", sleeve: "short", outfit: "shirt", pants: "#585860", shoe: "#3a2d25", headR: 54 },
  reporterF: { skin: "#e2a77d", hair: "#2a1d20", hairStyle: "scarf", hairAlt: "#d65a9b", shirt: "#4aa6c9", sleeve: "long", outfit: "kameez", pants: "#f3f3f3", shoe: "#6b3a3a", headR: 54, trim: "#ffd23f" },
  reporterM: { skin: "#c98f66", hair: "#1c1820", hairStyle: "short", shirt: "#6fbf73", sleeve: "short", outfit: "tee", trim: "#fff", pants: "#3a3f55", shoe: "#222", headR: 56 },
  kid: { skin: "#eaa97c", hair: "#1d1722", hairStyle: "short", shirt: "#ff5a36", sleeve: "short", outfit: "tee", trim: "#ffd23f", pants: "#2f5fa8", shoe: "#f4f4f4", headR: 66, h: 0.55 },
  matiurYoung: { skin: "#d9a077", hair: "#1d1722", hairStyle: "short", shirt: "#4a6fa5", sleeve: "long", outfit: "shirt", pants: "#2a3350", shoe: "#222029", glasses: "thick", headR: 60 },
};
const SKINS = ["#f0b58a", "#d39a70", "#b9774f", "#e0a77f", "#a86a45", "#c98f66"];
const SHIRTS = ["#e85d75", "#4aa6c9", "#8f6bd1", "#f2a33a", "#5fb36b", "#d9d44a", "#e8e0c8", "#c0504d"];
export function villager(seed: number): Look {
  const r = (n: number) => hash(seed * 13.7 + n);
  const style = Math.floor(r(1) * 6);
  const skin = SKINS[Math.floor(r(2) * SKINS.length)];
  const shirt = SHIRTS[Math.floor(r(3) * SHIRTS.length)];
  const base: Look = { skin, hair: "#241d22", hairStyle: "short", shirt, sleeve: r(4) > 0.5 ? "long" : "short", outfit: "tee", pants: ["#3b4a68", "#555", "#6b5a45"][Math.floor(r(5) * 3)], shoe: "#3a2d25", headR: 54 + Math.floor(r(6) * 6), trim: "#fff" };
  if (style === 0) return { ...base, outfit: "panjabi", hairStyle: "topi", hair: "#ddd", trim: "#777", shirt: ["#f6f3e8", "#bde3d4", "#c9d6f0"][Math.floor(r(7) * 3)], beard: r(8) > 0.5 ? "#e8e8e8" : undefined };
  if (style === 1) return { ...base, outfit: "shirt", lungi: ["#3a6fb0", "#b0503a", "#2f9a6e"][Math.floor(r(7) * 3)], stache: "#2b2b2b" };
  if (style === 2) return { ...base, hairStyle: "cap", hairAlt: SHIRTS[Math.floor(r(9) * SHIRTS.length)] };
  if (style === 3) return { ...base, outfit: "kameez", hairStyle: "scarf", hairAlt: SHIRTS[Math.floor(r(9) * SHIRTS.length)], pants: "#eee" };
  if (style === 4) return { ...base, hairStyle: "bald", hair: "#aaa", belly: 0.7, glasses: "thick" };
  return base;
}

// ---------------- pose keyframing ----------------
export type PKey = [number, Partial<Pose>];
/** smooth keyframe interpolation of poses — anticipation/action/settle are authored as keys */
export function keyPose(base: Partial<Pose>, keys: PKey[], t: number): Partial<Pose> {
  let cur: any = { ...P(base), ...keys[0][1] };
  if (t <= keys[0][0]) return cur;
  for (let i = 1; i < keys.length; i++) {
    const [t0] = keys[i - 1], [t1, pb] = keys[i];
    const a = { ...P(base), ...keys[i - 1][1] };
    const b = { ...P(base), ...pb };
    if (t < t1) return lerpPose(a, b, ease((t - t0) / (t1 - t0)));
    cur = b;
  }
  return cur;
}

// ---------------- locomotion ----------------
export type WalkStyle = "normal" | "sad" | "angry" | "strut" | "sneak" | "heavy";
const WS: Record<WalkStyle, { hz: number; A: number; arm: number; lean: number; nod: number; tilt: number; kb: number; bend: number }> = {
  normal: { hz: 0.95, A: 0.38, arm: 0.42, lean: 0.05, nod: 0, tilt: 0, kb: 0.9, bend: 0.3 },
  sad: { hz: 0.62, A: 0.26, arm: 0.1, lean: 0.13, nod: 0.9, tilt: 0.12, kb: 0.6, bend: 0.2 },
  angry: { hz: 1.25, A: 0.46, arm: 0.65, lean: 0.12, nod: 0.2, tilt: 0, kb: 1.0, bend: 0.8 },
  strut: { hz: 0.85, A: 0.4, arm: 0.34, lean: -0.05, nod: -0.2, tilt: -0.08, kb: 0.8, bend: 0.5 },
  sneak: { hz: 0.7, A: 0.32, arm: 0.2, lean: 0.14, nod: 0.3, tilt: 0, kb: 1.4, bend: 0.5 },
  heavy: { hz: 0.7, A: 0.3, arm: 0.1, lean: -0.1, nod: 0.5, tilt: 0.08, kb: 0.7, bend: 0.3 },
};
export function walkCycle(t: number, style: WalkStyle = "normal", id = "w", seed = 0): { pose: Partial<Pose>; speed: number; phase: number } {
  const c = WS[style];
  const ph = t * c.hz * TAU + seed;
  const sn = Math.sin(ph), cs = Math.cos(ph);
  const swR = Math.max(0, cs), swL = Math.max(0, -cs);
  const kbS = style === "sneak" ? 0.55 : 0.12;
  const pose: Partial<Pose> = {
    lR: [c.A * sn, kbS + c.kb * Math.pow(swR, 1.3)],
    lL: [-c.A * sn, kbS + c.kb * Math.pow(swL, 1.3)],
    aR: [-c.arm * sn, 0.25 + c.bend * Math.max(0, sn) + 0.15],
    aL: [c.arm * sn, 0.25 + c.bend * Math.max(0, -sn) + 0.15],
    lean: c.lean + Math.sin(ph * 2) * 0.012,
    headNod: c.nod, headTilt: c.tilt + Math.sin(ph) * 0.02,
    bounce: Math.sin(ph * 2 + 0.9),
    handL: "fist", handR: "fist",
  };
  if (hooks.on) {
    const k = Math.floor(ph / Math.PI);
    const prev = stepCache.get(id);
    if (prev !== undefined && k !== prev && Math.abs(k - prev) === 1) hooks.step(id);
    stepCache.set(id, k);
  }
  const speed = 4 * 180 * Math.sin(c.A) * c.hz * 0.93;
  return { pose, speed, phase: ph };
}
export function idlePose(t: number, seed = 0, mood: "calm" | "tense" | "bored" = "calm"): Partial<Pose> {
  const sh = Math.sin(t * 0.55 + seed * 3);
  const j = mood === "tense" ? 2.2 : 1;
  return {
    lean: Math.sin(t * 0.8 + seed) * 0.012 + sh * 0.01,
    aL: [0.08 + Math.sin(t * 1.7 + seed) * 0.03 * j, 0.26 + Math.sin(t * 1.3 + seed) * 0.04],
    aR: [-0.06 + Math.sin(t * 1.9 + seed * 2) * 0.03 * j, 0.3 + Math.sin(t * 1.1 + seed) * 0.05],
    lL: [0.05 + sh * 0.05, 0.08 + Math.max(0, -sh) * 0.14],
    lR: [-0.05 + sh * 0.05, 0.08 + Math.max(0, sh) * 0.14],
    headTilt: Math.sin(t * 0.6 + seed * 4) * 0.04, headNod: Math.sin(t * 0.4 + seed) * 0.15,
    bounce: Math.sin(t * 2.1) * 0.15,
    breath: Math.sin(t * 2.1 + seed) * 0.5,
  };
}
export const G = {
  point: (a: number): Partial<Pose> => ({ aR: [a, 0.12], handR: "point" }),
  stopPalm: { aR: [1.5, 0.35], handR: "open" } as Partial<Pose>,
  handsUp: { aL: [2.5, 0.3], aR: [2.5, 0.3], handL: "open", handR: "open" } as Partial<Pose>,
  hipsHands: { aL: [0.55, -1.6 + 3.2], aR: [0.55, 2.2], handL: "fist", handR: "fist" } as Partial<Pose>,
  holdChin: { aR: [0.9, 2.4], handR: "fist" } as Partial<Pose>,
  crossArms: { aL: [0.5, 2.5], aR: [0.55, 2.55], handL: "fist", handR: "fist" } as Partial<Pose>,
  shrug: { aL: [0.5, 0.9], aR: [0.5, 0.9], handL: "open", handR: "open" } as Partial<Pose>,
  facepalm: { aR: [1.0, 2.35], handR: "open" } as Partial<Pose>,
  phoneHold: { aR: [0.95, 1.85], handR: "fist" } as Partial<Pose>,
  selfie: { aR: [1.5, 0.15], handR: "fist" } as Partial<Pose>,
  handsHead: { aL: [2.6, 1.6], aR: [2.6, 1.6], handL: "open", handR: "open" } as Partial<Pose>,
};

// ---------------- actor wrapper ----------------
export interface ActorOpts {
  keys?: FKey[];
  face?: Face;
  t: number;
  seed?: number;
  lip?: [string, number, number] | null; // text, start, dur (global t)
  blinkExtra?: number[];
}
export function actor(ctx: Ctx, look: string | Look, pose: Partial<Pose>, o: ActorOpts) {
  const L = typeof look === "string" ? LOOKS[look] : look;
  const seed = o.seed ?? 0;
  const face = o.face ?? (o.keys ? faceAt(o.keys, o.t, seed) : expr("neutral"));
  const mouth = o.lip ? lipAt(o.lip[0], o.t - o.lip[1], o.lip[2]) : null;
  const blink = blinkAt(o.t, seed * 1.37 + 1, o.blinkExtra);
  const p = P({ ...pose, t: o.t, face, mouth, blink, seed: (seed % 7) * 0.13 });
  return drawHuman(ctx, L, p);
}

export function drawExtraFace(): void {}
export { clamp, lipAt };
