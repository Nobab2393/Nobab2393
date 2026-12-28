import { DESIGNS, extraDesign, PoseP, GaitStyle, Design } from "./character";
import { FaceKey, Face } from "./face";
import { ActorSpec, Story, LineSpec, FxSpec, SfxSpec, CamKey, Seg, prepare } from "./stage";
import { SceneId } from "./world";

type P = Partial<PoseP>;
type K = [number, P, ("lin" | "smooth" | "back" | "snap")?];

export class Act {
  s: ActorSpec;
  cx: number;
  constructor(id: string, who: string, d: Design, scene: SceneId, x0: number, f0: 1 | -1, z = 0, seed = 1) {
    this.s = { id, who, design: d, scene, x0, facing0: f0, segs: [], face: [], clips: [], reach: [], hold: [], faceDir: [], show: [[0, 99]], z, extraBlink: [], seed };
    this.cx = x0;
  }
  /** smooth locomotion: accelerate -> cruise -> decelerate, so feet never skate */
  go(t0: number, t1: number, x1: number, mode: "walk" | "run" | "sneak" = "walk", style?: GaitStyle, face = true, noDecel = false) {
    const Ta = mode === "run" ? 0.3 : 0.25, Td = noDecel ? 0.001 : mode === "run" ? 0.4 : 0.35;
    const total = x1 - this.cx;
    const dir = Math.sign(total) || 1;
    const v = Math.abs(total) / (t1 - t0 - (Ta + Td) / 2);
    const d1 = (v * Ta) / 2, d2 = (v * Td) / 2;
    const x0 = this.cx;
    const xa = x0 + dir * d1, xb = x1 - dir * d2;
    this.s.segs.push({ t0, t1: t0 + Ta, x0, x1: xa, mode, ease: "in", style });
    this.s.segs.push({ t0: t0 + Ta, t1: t1 - Td, x0: xa, x1: xb, mode, ease: "lin", style });
    this.s.segs.push({ t0: t1 - Td, t1, x0: xb, x1, mode, ease: "out", style });
    if (face) this.s.faceDir.push({ t: t0, dir: dir as 1 | -1 });
    this.cx = x1;
    return this;
  }
  slide(t0: number, t1: number, x1: number, ease: Seg["ease"] = "out") {
    this.s.segs.push({ t0, t1, x0: this.cx, x1, mode: "slide", ease });
    this.cx = x1;
    return this;
  }
  turn(t: number, dir: 1 | -1) { this.s.faceDir.push({ t, dir }); return this; }
  emo(t: number, name: string, k = 6, d = 0.3, over?: Partial<Face>) { this.s.face.push({ t, emo: name, k, d, over } as FaceKey); return this; }
  clip(t0: number, keys: K[], bi?: number, bo?: number) {
    this.s.clips.push({ t0, keys: keys.map(([t, p, e]) => ({ t, p, e })), bi, bo });
    return this;
  }
  reach(t0: number, t1: number, arm: "A" | "B", to: ActorSpec["reach"][number]["to"], i?: number, o?: number) { this.s.reach.push({ t0, t1, arm, to, i, o }); return this; }
  hold(t0: number, t1: number, arm: "A" | "B", prop: string, hand?: PoseP["handA"]) { this.s.hold.push({ t0, t1, arm, prop, hand }); return this; }
  show(...r: [number, number][]) { this.s.show = r; return this; }
  blink(...t: number[]) { this.s.extraBlink.push(...t); return this; }
  fade(fn: (t: number) => number) { this.s.alpha = fn; return this; }
}

const STAND: P = { ph: 202, px: 0, lean: 0, chest: 0, fAx: 17, fBx: -15, fAy: 0, fBy: 0, fAa: 0, fBa: 0, rot: 0, air: 0, sqx: 1, sqy: 1 };
const SIT: P = { ph: 106, px: -72, fAx: 90, fBx: 72, lean: 0.1, chest: 0.04, rot: 0 };
const BEDSIT: P = { ph: 182, px: 0, fAx: 66, fBx: 52, lean: 0.05, chest: 0, rot: 0 };

/* ------------------------------------------------------------------ */
export function buildMomoStory(): Story {
  const lines: LineSpec[] = [];
  const fx: FxSpec[] = [];
  const sfx: SfxSpec[] = [];
  const shakes: Story["shakes"] = [];
  const cam: CamKey[] = [];

  /* ---------- cast ---------- */
  const dadu = new Act("dadu", "dadu", DESIGNS.dadu, "street", 0, 1, 0, 11); dadu.s.pip = true;
  const rafik = new Act("rafik", "rafik", DESIGNS.rafik, "street", 60, 1, 2, 3).show([0, 35.3]);
  const karim = new Act("karim", "karim", DESIGNS.karim, "street", 840, -1, 1, 5).show([0, 35.9]);
  const g1 = new Act("g1", "g1", DESIGNS.g1, "street", -300, 1, 1, 7).show([24.6, 35.9]);
  const g2 = new Act("g2", "g2", DESIGNS.g2, "street", -420, 1, 1, 8).show([24.6, 35.9]);
  const g3 = new Act("g3", "g3", DESIGNS.g3, "street", -200, 1, 1, 9).show([24.6, 35.9]);
  const g4 = new Act("g4", "g4", DESIGNS.g4, "street", -120, 1, 1, 10).show([24.6, 35.9]);
  const e1 = new Act("e1", "e1", extraDesign(0), "street", 1900, -1, 0, 21).show([0, 35.9]);
  const e2 = new Act("e2", "e2", extraDesign(1), "street", 1400, -1, 0, 22).show([0, 35.9]);
  const e3 = new Act("e3", "e3", extraDesign(2), "street", 2650, -1, 0, 23).show([0, 35.9]);
  const e4 = new Act("e4", "e4", extraDesign(4), "street", 3280, 1, 0, 24).show([0, 35.9]);
  const e5 = new Act("e5", "e5", extraDesign(3), "street", 1350, 1, 0, 25).show([0, 35.9]);
  // room
  const rR = new Act("rafik_r", "rafik", DESIGNS.rafik, "room", 585, -1, 2, 33).show([35.8, 99]);
  const wom = new Act("woman", "woman", DESIGNS.shefali, "room", 430, 1, 1, 34).show([35.8, 99]);
  const kR = new Act("karim_r", "karim", DESIGNS.karim, "room", 1380, -1, 1, 35).show([35.8, 99]);
  const g1R = new Act("g1_r", "g1", DESIGNS.g1, "room", 1420, -1, 1, 36).show([35.8, 99]);
  const g2R = new Act("g2_r", "g2", DESIGNS.g2, "room", 1420, -1, 1, 37).show([35.8, 99]);
  const g3R = new Act("g3_r", "g3", DESIGNS.g3, "room", 1380, -1, 1, 38).show([35.8, 99]);
  const g4R = new Act("g4_r", "g4", DESIGNS.g4, "room", 1400, -1, 1, 39).show([35.8, 99]);

  const hit = (t: number, vic: string, dx: number, y: number, size = 70, txt?: string) => {
    fx.push({ t, type: "impact", x: dx, y, a: size, actor: vic });
    sfx.push({ t, k: "punch", v: size / 70 });
    shakes.push({ t, amp: size > 80 ? 14 : 8, dur: 0.28 });
    if (txt) fx.push({ t: t + 0.02, type: "text", x: dx * 1, y: y - 70, text: txt, actor: vic, a: (Math.random() - 0.5) * 0.3 });
  };
  void hit;

  /* ================= NARRATOR (picture-in-picture storyteller) ================= */
  dadu.emo(0, "smile", 6).emo(0.35, "grin", 7).emo(3.4, "smile", 5).emo(5.1, "smile", 6).emo(6.9, "confused", 5, 0.2).emo(7.7, "shock", 6, 0.12).emo(8.6, "grin", 7).emo(10.6, "laugh", 6, 0.3)
    .emo(12.0, "smile", 5).emo(18.1, "cunning", 7, 0.3).emo(20.3, "laugh", 5, 0.4).emo(22.9, "smile", 5).emo(23.0, "smirk", 6)
    .emo(30.0, "nervous", 5, 0.2).emo(31.5, "grin", 7).emo(34.5, "shock", 6).emo(36.2, "cunning", 7).emo(38.2, "shy", 6).emo(40.5, "laugh", 6, 0.4).emo(42.8, "smile", 5)
    .emo(43.0, "smirk", 6).emo(49.2, "smile", 5).emo(56, "laugh", 6);
  dadu.clip(0.4, [[0, { aA: 1.0, eA: 1.0, aB: 0.9, eB: 1.0, handA: "open", handB: "open" }], [0.9, { aA: 1.35, eA: 0.7, aB: 0.6, eB: 1.3 }], [1.6, { aA: 0.8, eA: 1.3, aB: 1.3, eB: 0.8 }], [2.6, { aA: 1.2, eA: 0.8, aB: 1.2, eB: 0.8 }], [3.1, { aA: 0.1, eA: 0.3, aB: 0, eB: 0.3, handA: "rest", handB: "rest" }]]);
  dadu.clip(5.2, [[0, { aA: 0.9, eA: 1.1, handA: "open" }], [1.5, { aA: 1.0, eA: 1.0 }], [1.9, { aA: 2.6, eA: 0.35, handA: "point" }], [2.6, { aA: 2.6, eA: 0.35 }], [3.2, { aA: 1.2, eA: 1.0, handA: "open", aB: 1.2, eB: 1.0, handB: "open" }], [5.0, { aA: 1.3, eA: 0.8, handA: "open" }], [5.4, { aA: 1.9, eA: 0.4, handA: "fist", aB: 1.7, eB: 0.5, handB: "fist" }], [6.2, { aA: 0.3, eA: 0.6, aB: 0.2, eB: 0.6 }]]);
  for (let i = 0; i < 4; i++) { const t0 = 18.4 + i * 1.0; dadu.clip(t0, [[0, { aA: 0.5, eA: 1.3, aB: 0.3, eB: 1.2, handA: "open", handB: "open" }], [0.25, { aA: 1.7, eA: 0.5, aB: 1.0, eB: 0.9 }, "back"], [0.55, { aA: 0.6, eA: 1.2, aB: 1.4, eB: 0.6 }], [0.9, { aA: 0.4, eA: 1.2, aB: 0.4, eB: 1.2 }]], 0.08, 0.08); }
  dadu.clip(23.1, [[0, { aA: 1.3, eA: 0.6, handA: "flat" }], [0.9, { aA: 1.3, eA: 0.6 }], [1.2, { aA: 0.2, eA: 0.4, handA: "rest" }]]);
  dadu.clip(30.2, [[0, { aA: 1.4, eA: 1.2, aB: 1.3, eB: 1.2, handA: "fist", handB: "fist" }], [0.25, { aA: 1.0, eA: 1.6, aB: 1.7, eB: 0.9 }], [0.5, { aA: 1.6, eA: 0.9, aB: 1.0, eB: 1.6 }], [0.75, { aA: 1.0, eA: 1.6, aB: 1.7, eB: 0.9 }], [1.0, { aA: 1.6, eA: 0.9, aB: 1.0, eB: 1.6 }], [1.25, { aA: 1.0, eA: 1.6, aB: 1.7, eB: 0.9 }], [1.5, { aA: 1.6, eA: 0.9, aB: 1.0, eB: 1.6 }], [2.2, { aA: 1.0, eA: 1.4, aB: 1.0, eB: 1.4 }], [3.0, { aA: 1.8, eA: 0.8, aB: 1.4, eB: 1.0, handA: "point" }], [4.2, { aA: 1.2, eA: 1.0, aB: 1.2, eB: 1.0 }], [5.4, { aA: 0.2, eA: 0.4, aB: 0.1, eB: 0.3, handA: "rest", handB: "rest" }]]);
  dadu.clip(36.3, [[0, { lean: 0.02, aA: 0.9, eA: 1.1, handA: "open" }], [1.2, { lean: 0.12, head: 0.1 }], [2.0, { aA: 0.9, eA: 2.3, handA: "flat" }], [4.0, { aA: 0.9, eA: 2.3, lean: 0.15 }], [4.5, { aA: 1.6, eA: 0.5, handA: "point", lean: 0.05 }], [6.3, { aA: 0.2, eA: 0.4, handA: "rest" }]]);
  dadu.reach(38.3, 40.2, "A", { joint: "mouth", dx: 6, dy: 4 });
  dadu.clip(43.0, [[0, { aA: 1.2, eA: 0.7, handA: "flat" }], [1.0, { aA: 0.2, eA: 0.4, handA: "rest" }]]);
  dadu.clip(49.2, [[0, { aA: 1.3, eA: 0.7, handA: "flat" }], [0.9, { aA: 0.2, eA: 0.4, handA: "rest" }]]);

  /* ================= SCENE 1: arrival at the stall (0–5s) ================= */
  rafik.go(0, 2.7, 650, "walk", { arm: 0.8, bob: 1.1 });
  rafik.emo(0, "smile", 6).emo(1.2, "grin", 6).emo(2.7, "yum", 5).emo(4.4, "yum", 7);
  rafik.clip(2.8, [[0, { aA: 1.2, eA: 0.9, handA: "open" }], [0.4, { aA: 1.4, eA: 0.7 }], [0.8, { aA: 0.3, eA: 0.5, handA: "rest" }]]);
  rafik.reach(3.1, 3.55, "A", { x: 745, y: -222 }, 0.2, 0.12);
  rafik.hold(3.5, 5.15, "A", "plate", "grip");
  rafik.go(3.55, 4.95, 1047, "walk", { arm: 0.5 });
  // sit down on the stool: crouch, back-step onto seat, feet planted
  rafik.clip(4.95, [[0, { ...STAND }], [0.3, { ph: 166, px: -28, fAx: 45, fBx: 17, lean: 0.28 }], [0.62, { ...SIT }], [2.6, { ...SIT, lean: 0.14 }], [3.0, { ph: 150, px: -40, fAx: 57, fBx: 30, lean: 0.4 }], [3.4, { ...STAND }]], 0.05, 0.05);
  rafik.reach(5.0, 5.4, "A", { x: 1098, y: -195 }, 0.15, 0.1);
  rafik.reach(5.6, 6.05, "A", { x: 1092, y: -200 }, 0.2, 0.1);
  rafik.hold(6.0, 6.55, "A", "momo", "grip").hold(6.55, 7.1, "A", "momoBite", "grip").hold(7.1, 8.35, "A", "momoHair", "grip");
  rafik.reach(6.1, 6.95, "A", { joint: "mouth", dx: 14, dy: 6 }, 0.25, 0.1);
  rafik.reach(7.1, 8.4, "A", { joint: "head", dx: 110, dy: 30 }, 0.2, 0.3);
  rafik.emo(5.3, "yum", 7).emo(6.05, "chew", 6).emo(7.05, "confused", 5, 0.15).emo(7.3, "shock", 8, 0.1).emo(7.95, "anger", 5, 0.4).emo(8.4, "anger", 8, 0.3).blink(7.3, 7.9);
  rafik.clip(7.3, [[0, { lean: 0.1, head: 0 }], [0.12, { lean: -0.12, head: -0.15, chest: -0.1 }, "snap"], [0.7, { lean: -0.1, head: -0.12 }], [1.0, { lean: 0.2, head: 0.1 }]], 0.05, 0.2);

  /* shopkeeper act 1 */
  karim.emo(0, "smile", 5).emo(1.8, "grin", 7).emo(3.5, "smile", 6).emo(5.2, "smile", 5).emo(7.6, "confused", 5).emo(8.8, "shock", 6, 0.15);
  for (let i = 0; i < 3; i++) karim.clip(0.2 + i * 0.7, [[0, { aA: 0.9, eA: 1.0, aB: 0.2, eB: 0.5, lean: 0.06, handA: "grip" }], [0.35, { aA: 0.5, eA: 1.2, lean: 0.12 }], [0.7, { aA: 0.9, eA: 1.0, lean: 0.06 }]], 0.1, 0.1);
    karim.clip(1.8, [[0, { aA: 2.5, eA: 0.5, handA: "open" }], [0.25, { aA: 2.2, eA: 0.9 }], [0.5, { aA: 2.6, eA: 0.5 }], [0.8, { aA: 2.2, eA: 0.9 }], [1.1, { aA: 0.2, eA: 0.4 }]]);
    karim.reach(3.0, 3.35, "A", { x: 700, y: -262 }, 0.15, 0.08);
  karim.hold(3.3, 3.5, "A", "plate", "grip");
    karim.reach(3.35, 3.7, "A", { x: 742, y: -226 }, 0.12, 0.2);
  karim.hold(3.35, 3.5, "A", "plate", "grip");
  karim.clip(5.5, [[0, { aA: 2.3, eA: 0.5, handA: "thumb" }], [0.7, { aA: 2.3, eA: 0.5 }], [1.1, { aA: 0.2, eA: 0.4, handA: "rest" }]]);
  karim.turn(5.0, 1);
  karim.slide(8.0, 8.6, 800, "out");

  /* ================= SCENE 2: the beating (8–23s) ================= */
  rafik.turn(8.1, -1);
  rafik.go(8.3, 9.0, 905, "walk", { lean: 0.1, arm: 1.5, bob: 1.5, head: 0.05 });
  rafik.turn(9.0, -1);
  // grab the collar with the far arm
  rafik.reach(8.9, 12.3, "B", { actor: "karim", joint: "collar", dx: 0, dy: -2 }, 0.2, 0.2);
  rafik.reach(16.2, 17.55, "B", { actor: "karim", joint: "collar", dx: 0, dy: -2 }, 0.2, 0.2);
  karim.turn(8.8, 1);
  karim.clip(8.9, [[0, { aA: 2.2, eA: 1.0, aB: 2.0, eB: 1.1, handA: "open", handB: "open", head: -0.1 }], [0.6, { aA: 2.1, eA: 1.0, aB: 1.9, eB: 1.1 }]]);
  g1.turn(0.5, 1);

  const strike = (att: Act, vic: Act, t: number, vicId: string, o: { arm?: "A" | "B"; kind?: "punch" | "slap" | "kick"; y?: number; big?: boolean; txt?: string; step?: number }) => {
    const y = o.y ?? -400;
    if (o.kind === "kick") {
      att.clip(t, [[0, { fAx: 0, fAy: 0, lean: -0.1, aA: 0.9, eA: 0.9 }], [0.14, { fAx: 118, fAy: 120, lean: -0.18, aA: -0.3, eA: 0.5, aB: 1.1, eB: 0.8 }, "snap"], [0.3, { fAx: 118, fAy: 90 }], [0.6, { fAx: 17, fAy: 0, lean: 0.05 }]], 0.06, 0.2);
    } else {
      att.clip(t - 0.04, [[0, { lean: -0.12, chest: -0.12, aA: -0.8, eA: 1.3, handA: "fist", px: -8 }], [0.17, { lean: 0.3, chest: 0.12, aA: 1.55, eA: 0.1, handA: "fist", px: 30 }, "snap"], [0.34, { lean: 0.28, aA: 1.5, eA: 0.2, px: 26 }], [0.7, { lean: 0.06, aA: 0.6, eA: 1.0, px: 0 }]], 0.05, 0.25);
    }
    vic.clip(t + 0.1, [[0, { head: 0, lean: 0.05 }], [0.08, { head: -0.42, lean: -0.17, chest: -0.08, px: -20, aA: 1.5, eA: 1.0, aB: 1.2, eB: 1.2 }, "snap"], [0.4, { head: -0.25, lean: -0.1, px: -8 }], [0.85, { head: 0.12, lean: 0.12, px: 0 }]], 0.03, 0.3);
    hitFx(t + 0.17, vicId, o.big ? 95 : 70, y, o.txt);
    if (o.step) vic.slide(t + 0.15, t + 0.5, vic.cx - o.step, "out");
    vic.blink(t + 0.2);
  };
  const hitFx = (t: number, vic: string, size: number, y: number, txt?: string) => {
    fx.push({ t, type: "impact", x: 55, y, a: size, actor: vic });
    sfx.push({ t, k: "punch", v: size / 70 });
    shakes.push({ t, amp: size > 80 ? 15 : 8, dur: 0.3 });
    fx.push({ t, type: "sweatburst", x: 0, y, actor: vic });
    if (txt) fx.push({ t: t + 0.02, type: "text", x: 40, y: y - 90, text: txt, actor: vic, a: -0.2 });
  };
  const hitsA: [number, string, number, boolean?, string?][] = [[9.3, "punch", -420, false, "ঠাস!"], [9.75, "punch", -300, false, "ধুম!"], [10.2, "punch", -420, false], [10.65, "punch", -330, true, "দড়াম!"], [11.1, "punch", -420], [11.55, "punch", -300], [12.0, "punch", -410, true, "ধপাস!"]];
  hitsA.forEach(([t, , y, big, txt], i) => strike(rafik, karim, t, "karim", { y, big, txt, step: i % 2 ? 0 : 10 }));
  // customer follows with small steps (feet plant), shopkeeper staggers back
  rafik.go(9.9, 10.4, rafik.cx - 22, "walk", { arm: 0.3 });
  rafik.go(11.2, 11.7, rafik.cx - 22, "walk", { arm: 0.3 });
  rafik.turn(9.95, -1); rafik.turn(11.25, -1);
  // 12–18: shouting while beating
  rafik.emo(9.0, "anger", 8).emo(12.0, "shout", 9, 0.25).emo(17.8, "anger", 7, 0.4);
  const shout = (t: number, d: number) => rafik.clip(t, [[0, { lean: 0.15, aA: 1.5, eA: 0.2, handA: "point", head: 0.08 }], [d * 0.5, { lean: 0.22, aA: 1.6, eA: 0.15, head: 0.14 }], [d, { lean: 0.1, aA: 0.8, eA: 0.8, handA: "fist" }]], 0.1, 0.2);
  shout(12.3, 1.5); shout(14.9, 1.4); shout(16.5, 1.2);
  // victim gets a heavy hit and falls backwards (13.2) then rises (15.3)
  const karimFall = (t: number, lieUntil: number, backward: boolean) => {
    // karim faces +1 (toward attacker on his right); falling backward = rot negative (head toward -x in body frame)
    const s = backward ? -1 : 1;
    const feet = backward ? 186 : -186;
    karim.clip(t, [
      [0, { ...STAND }],
      [0.25, { rot: s * 0.5, ph: 190, lean: 0, aA: 2.4, eA: 0.6, aB: 2.2, eB: 0.6 }],
      [0.52, { rot: s * 1.1, ph: 100, air: 24, aA: 2.6, eA: 0.4, aB: 2.4, eB: 0.5, fAx: feet * 0.35, fBx: feet * 0.2, fAy: 60, fBy: 30 }],
      [0.78, { rot: s * 1.57, ph: 36, air: 0, aA: 1.0, eA: 0.4, aB: 0.6, eB: 0.4, fAx: feet, fBx: feet - 8, fAy: 0, fBy: 0, lean: 0, chest: 0, head: 0 }, "back"],
      [lieUntil - t, { rot: s * 1.57, ph: 36, aA: 1.0, eA: 0.4, aB: 0.6, eB: 0.4, fAx: feet, fBx: feet - 8, fAy: 0, fBy: 0 }],
    ], 0.04, 0.02);
    fx.push({ t: t + 0.74, type: "dust", x: 0, y: 0, a: s, actor: "karim" });
    sfx.push({ t: t + 0.78, k: "thud" });
    shakes.push({ t: t + 0.78, amp: 13, dur: 0.32 });
    fx.push({ t: t + 0.78, type: "text", x: 0, y: -160, text: "ধপাস!", actor: "karim", a: 0.1 });
  };
  const karimGetUp = (t: number, backward: boolean) => {
    const s = backward ? -1 : 1;
    const feet = backward ? 186 : -186;
    karim.clip(t, [
      [0, { rot: s * 1.57, ph: 36, fAx: feet, fBx: feet - 8, aA: 1.0, eA: 0.4, aB: 0.6, eB: 0.4 }],
      [0.45, { rot: s * 0.9, ph: 90, fAx: feet * 0.5, fBx: feet * 0.4, fAy: 20, aA: 1.4, eA: 0.8, lean: 0.2 }],
      [0.95, { rot: s * 0.2, ph: 168, fAx: 30, fBx: -10, fAy: 0, fBy: 0, lean: 0.4, aA: 0.5, eA: 1.0, aB: 0.3, eB: 1.0 }, "back"],
      [1.35, { ...STAND, lean: 0.32, head: 0.15, aA: 0.7, eA: 1.0, aB: 0.2, eB: 1.0 }],
    ], 0.04, 0.3);
  };
  // beat 12.3: knocked down (backwards), 15.3 gets up, hit again, 17.9 down on face, stays until 23.0
  karimFall(12.35, 15.3, true);
  karim.slide(12.35, 13.1, karim.cx - 56, "out");
  karimGetUp(15.3, true);
  karim.emo(9.0, "fear", 7).emo(9.3, "pain", 8, 0.1).emo(10.2, "fear", 8, 0.3).emo(12.3, "pain", 9, 0.1).emo(13.2, "dizzy", 8, 0.5).emo(15.3, "sad", 8, 0.5).emo(16.6, "fear", 9, 0.2).emo(17.8, "pain", 9, 0.1).emo(18.6, "dizzy", 9, 0.5);
  // second round 16.6–17.8 (standing hits)
  strike(rafik, karim, 16.9, "karim", { y: -420, big: true, txt: "ঠাস!" });
  strike(rafik, karim, 17.4, "karim", { y: -330, big: true, txt: "ধুম!" });
  rafik.go(16.3, 16.8, rafik.cx - 60, "walk", { arm: 0.4 });
  karim.slide(15.3, 16.4, karim.cx + 20, "io");
  karimFall(17.6, 23.0, true);
  karim.slide(17.6, 18.4, karim.cx - 70, "out");
  fx.push({ t: 18.6, type: "dizzy", x: 0, y: 0, actor: "karim", t1: 23.0 });
  // kicks and stomps while he is down (18–22)
  [[18.6, true], [19.3, false], [20.0, true], [20.8, false], [21.5, true]].forEach(([t, big]) => {
    strike(rafik, { clip: (tt: number, keys: unknown) => void [tt, keys], slide: () => undefined, blink: () => undefined, cx: 0 } as unknown as Act, t as number, "karim", { kind: "kick", y: -70, big: big as boolean, txt: t === 18.6 ? "দুম!" : undefined });
    karim.clip((t as number) + 0.12, [[0, { air: 0 }], [0.1, { air: 14 }], [0.3, { air: 0 }]], 0.02, 0.2);
  });
  rafik.turn(18.5, -1);
  rafik.emo(18.0, "anger", 9).emo(21.8, "smugpant", 7, 0.5);
  rafik.clip(21.9, [[0, { lean: 0.2, chest: 0.1, aA: 0.1, eA: 0.2, aB: 0.2, eB: 0.2 }], [0.5, { lean: 0.3 }], [1.0, { lean: 0.22 }], [1.4, { lean: 0.06, aA: 1.1, eA: 1.8, handA: "open", aB: 0.9, eB: 1.8, handB: "open" }]], 0.1, 0.3);
  // extras react to the fight
  e2.turn(9.2, 1); e2.emo(9.1, "shock", 7, 0.15).emo(11.0, "disgust", 5).emo(13, "sad", 5).emo(19.5, "shock", 6);
  e2.clip(9.3, [[0, { head: -0.1, lean: -0.12, aA: 1.6, eA: 1.8 }], [0.6, { lean: -0.1 }], [3.0, { aA: 0.5, eA: 1.2, lean: 0.0, head: 0.2 }], [3.4, { lean: 0 }]]);
  e2.reach(9.4, 12.0, "A", { joint: "mouth", dx: 6, dy: 4 });
  e1.turn(9.0, 1); e1.emo(9.0, "shock", 8, 0.15).emo(12, "fear", 6).emo(20, "disgust", 5);
  e1.hold(0, 99, "B", "bag", "grip");
  e1.go(0.5, 6.4, 1700, "walk", { arm: 0.3 });
  e1.turn(6.5, 1);
  e1.clip(9.2, [[0, { aA: 1.7, eA: 1.9 }], [0.5, { aA: 1.7, eA: 1.9, lean: -0.1 }], [8, { aA: 1.7, eA: 1.9 }]]);
  e1.reach(9.2, 14, "A", { joint: "mouth", dx: 4, dy: 8 });
  e5.turn(9.3, 1); e5.emo(0, "calm", 4).emo(9.2, "shock", 7, 0.2).emo(12, "confused", 5).emo(22, "sad", 4);
  e5.clip(9.3, [[0, { lean: -0.1, head: -0.1 }], [4, { lean: -0.05 }]]);
  e5.reach(9.6, 12.5, "A", { joint: "head", dx: 10, dy: -20 });
  // birds scare + gasp sfx
  sfx.push({ t: 9.2, k: "gasp" }, { t: 9.3, k: "flap" }, { t: 9.3, k: "flap2" });

  /* ================= SCENE 3: shopkeeper's revenge (23–30s) ================= */
  karimGetUp(23.0, true);
  karim.clip(24.3, [[0, { lean: 0.32, head: 0.15, aA: 1.0, eA: 1.3, handA: "fist", aB: 0.3, eB: 0.7 }], [1.2, { lean: 0.28, aA: 1.9, eA: 0.4, handA: "fist", head: -0.05 }], [2.2, { lean: 0.22, aA: 1.5, eA: 0.7, aB: 1.4, eB: 0.7, handA: "open", handB: "open" }], [3.6, { lean: 0.2, aA: 2.2, eA: 0.3, handA: "point" }], [4.8, { lean: 0.15 }], [5.2, { lean: 0.05, aA: 0.5, eA: 0.6 }]], 0.15, 0.25);
  karim.turn(24.0, 1);
  karim.emo(23.0, "sad", 7, 0.4).emo(24.1, "shame", 6, 0.3).emo(24.5, "anger", 6, 0.5).emo(26.5, "anger", 8, 0.4).emo(28.5, "cunning", 7, 0.5, { px: 0.9 }).emo(29.7, "determined", 7);
  karim.blink(23.9, 24.3);
  karim.slide(23.5, 24.2, karim.cx + 8, "io");
  // rafik: smug, sits back and eats another momo
  rafik.go(22.4, 24.0, 1047, "walk", { arm: 0.3 });
  rafik.clip(24.0, [[0, { ...STAND }], [0.3, { ph: 166, px: -28, fAx: 45, fBx: 17, lean: 0.25 }], [0.65, { ...SIT }], [5.3, { ...SIT }], [5.7, { ph: 150, px: -40, fAx: 57, fBx: 30, lean: 0.4 }], [6.1, { ...STAND }]], 0.05, 0.05);
  rafik.reach(24.7, 25.2, "A", { x: 1092, y: -200 }, 0.2, 0.1);
  rafik.reach(25.3, 26.1, "A", { joint: "mouth", dx: 14, dy: 6 }, 0.2, 0.1);
  rafik.hold(25.1, 26.5, "A", "momo", "grip");
  rafik.emo(22.3, "smugpant", 6).emo(24.6, "smirk", 6).emo(25.6, "chew", 5).emo(27.2, "yum", 6).emo(29.4, "confused", 5, 0.25).emo(29.8, "shock", 8, 0.1).emo(30.1, "fear", 9, 0.12);
  rafik.clip(29.8, [[0, { lean: 0.1, aA: 1.0, eA: 1.0, aB: 1.1, eB: 1.0 }], [0.2, { lean: -0.2, head: -0.2, aA: 2.3, eA: 0.9, aB: 2.1, eB: 1.0, handA: "open", handB: "open" }, "snap"], [0.5, { lean: 0.2, ph: 160, px: -32, fAx: 52, aA: 2.3, eA: 0.9 }]], 0.04, 0.2);
  // goons arrive from the left (25–29.5) and stand behind karim
  g1.go(25.0, 28.4, 520, "walk", { arm: 0.9, lean: 0.1, bob: 1.3 }); g2.go(25.1, 28.8, 440, "walk", { arm: 0.9, lean: 0.1, bob: 1.3 });
  g3.go(25.2, 28.2, 610, "walk", { arm: 0.9, lean: 0.1, bob: 1.3 }); g4.go(25.3, 28.0, 680, "walk", { arm: 0.9, lean: 0.1, bob: 1.3 });
  g1.emo(25, "anger", 6).emo(27.5, "determined", 7).emo(29.7, "anger", 8, 0.3);
  g2.emo(25, "anger", 5).emo(27.5, "cunning", 6).emo(29.7, "anger", 7);
  g3.emo(25, "anger", 6).emo(29.7, "shout", 7, 0.3); g4.emo(25, "determined", 6).emo(29.7, "anger", 8, 0.3);
  [g1, g2, g3, g4].forEach((g, i) => g.clip(28.6 + i * 0.15, [[0, { aA: 1.4, eA: 1.4, aB: 1.3, eB: 1.5, handA: "fist", handB: "fist" }], [0.4, { aA: 1.5, eA: 1.2 }], [1.2, { aA: 1.4, eA: 1.4 }]], 0.1, 0.2));
  karim.clip(28.9, [[0, { aA: 2.3, eA: 0.3, handA: "point", lean: 0.1 }], [0.9, { aA: 2.3, eA: 0.3, lean: 0.1 }]], 0.1, 0.2);
  // dog barks, extras stare
  sfx.push({ t: 30.9, k: "bark" }, { t: 31.4, k: "bark" });
  e3.go(26.0, 30.9, 2420, "walk", { arm: 0.4 });
  e3.emo(0, "calm", 4).emo(31.0, "shock", 8, 0.12).emo(32.0, "fear", 7);

  /* ================= SCENE 4: the chase (30–36s) ================= */
  const RUN: GaitStyle = { arm: 1, bob: 1 };
  rafik.go(30.4, 35.2, 3800, "run", RUN);
  rafik.turn(30.4, 1);
  // vault over the tomato basket at x=2300
  rafik.clip(32.2, [[0, { lean: 0.3, ph: 150 }], [0.2, { lean: 0.15, ph: 128, fAx: 20, fBx: -10, aA: 1.2, eA: 1.3, aB: -0.5, eB: 1.3 }], [0.42, { air: 140, lean: 0.25, ph: 190, fAx: 78, fAy: 30, fBx: -60, fBy: 40, aA: 2.5, eA: 0.2, aB: 2.2, eB: 0.2 }, "smooth"], [0.62, { air: 160, lean: 0.35, ph: 175, fAx: 80, fAy: 50, fBx: -80, fBy: 20, aA: 2.7, eA: 0.2, aB: 2.4, eB: 0.2 }], [0.85, { air: 0, ph: 125, lean: 0.4, fAx: 40, fBx: -30, aA: 1.2, eA: 1.3, aB: -0.5, eB: 1.3 }], [1.0, { lean: 0.32, ph: 158 }]], 0.04, 0.18);
  sfx.push({ t: 32.4, k: "whoosh" }, { t: 33.1, k: "thud" });
  fx.push({ t: 33.05, type: "dust", x: 2480, y: 0, a: 1 });
  rafik.emo(30.4, "fear", 8, 0.2).emo(31.5, "panting", 7, 0.4).emo(32.1, "nervous", 8, 0.2).emo(33.2, "smugpant", 8).emo(34.7, "fear", 7).blink(32.5, 33.2);
  // pursuers
  g3.go(30.5, 35.5, 3600, "run", RUN); g4.go(30.6, 35.6, 3550, "run", RUN);
  g1.go(30.45, 33.15, 2230, "run", RUN, true, true); g2.go(30.5, 33.45, 2140, "run", RUN, true, true);
  karim.go(30.7, 35.6, 3240, "run", { arm: 1.1, bob: 1.6, lean: 0.05 });
  karim.turn(30.7, 1);
  const trip = (a: Act, t: number, vx: number) => {
    a.clip(t, [
      [0, { lean: 0.3 }],
      [0.15, { lean: 0.55, rot: 0.5, ph: 150, aA: 2.0, eA: 0.2, aB: 2.2, eB: 0.2, fAx: -30, fBx: 70, fAy: 70, fBy: 10 }, "snap"],
      [0.5, { rot: 1.35, ph: 70, aA: 2.6, eA: 0.2, aB: 2.7, eB: 0.2, fAx: -150, fBx: -160, fAy: 30, fBy: 0, air: 30 }],
      [0.75, { rot: 1.57, ph: 36, air: 0, aA: 2.8, eA: 0.2, aB: 2.7, eB: 0.2, fAx: -186, fBx: -178, fAy: 0, fBy: 0, lean: 0, chest: 0, head: 0 }, "back"],
      [2.2, { rot: 1.57, ph: 36, aA: 2.8, eA: 0.2, aB: 2.7, eB: 0.2, fAx: -186, fBx: -178, fAy: 0, fBy: 0 }],
    ], 0.03, 0.03);
    a.slide(t + 0.1, t + 0.8, a.cx + vx, "out");
  };
  trip(g1, 33.15, 110);
  trip(g2, 33.45, 90);
  g1.emo(30.4, "shout", 8).emo(33.15, "shock", 9, 0.1).emo(33.8, "dizzy", 7, 0.3);
  g2.emo(30.5, "shout", 7).emo(33.4, "shock", 9, 0.1).emo(34.0, "dizzy", 7, 0.3);
  fx.push({ t: 33.28, type: "impact", x: 2300, y: -80, a: 70, scene: "street" }, { t: 33.28, type: "text", x: 2330, y: -190, text: "ঝনঝন!", a: -0.2, scene: "street" });
  fx.push({ t: 33.28, type: "fruit", x: 2320, y: -100, a: 300, b: -650, col: "#e53935" }, { t: 33.3, type: "fruit", x: 2330, y: -110, a: 160, b: -820, col: "#e53935" }, { t: 33.3, type: "fruit", x: 2310, y: -100, a: 420, b: -500, col: "#e53935" }, { t: 33.32, type: "fruit", x: 2300, y: -100, a: 80, b: -720, col: "#ff6b3d" });
  fx.push({ t: 33.47, type: "text", x: 2260, y: -200, text: "ধুপ!", a: 0.2, scene: "street" });
  sfx.push({ t: 33.28, k: "crash" }, { t: 33.47, k: "thud" });
  shakes.push({ t: 33.28, amp: 14, dur: 0.4 }, { t: 33.47, amp: 10, dur: 0.3 });
  fx.push({ t: 33.9, type: "dizzy", x: 0, y: 0, actor: "g1", t1: 35.8 }, { t: 34.0, type: "dizzy", x: 0, y: 0, actor: "g2", t1: 35.8 });
  const hopOver = (a: Act, t: number) => a.clip(t, [[0, { lean: 0.3, ph: 150 }], [0.18, { lean: 0.15, ph: 128, aA: 1.2, eA: 1.3 }], [0.4, { air: 140, lean: 0.25, ph: 190, fAx: 78, fAy: 30, fBx: -60, fBy: 40, aA: 2.5, eA: 0.2, aB: 2.2, eB: 0.2 }], [0.62, { air: 140, lean: 0.35, ph: 178, fAx: 80, fAy: 50, fBx: -80, fBy: 20 }], [0.85, { air: 0, ph: 125, lean: 0.4, fAx: 40, fBx: -30 }], [1.0, { lean: 0.32, ph: 158 }]], 0.04, 0.18);
  hopOver(g3, 33.12); hopOver(g4, 33.35);
  sfx.push({ t: 33.12, k: "whoosh" }, { t: 33.35, k: "whoosh" });
  g3.emo(30.5, "shout", 7).emo(33.3, "fear", 7).emo(34.4, "shout", 8); g4.emo(30.6, "shout", 7).emo(33.5, "fear", 7).emo(34.4, "anger", 8);
  karim.emo(30.7, "shout", 8).emo(32.5, "panting", 8, 0.5).emo(34.0, "panting", 9);
  // extras scatter from the runner
  e3.clip(31.2, [[0, { lean: -0.2, aA: 2.4, eA: 0.7, aB: 2.4, eB: 0.7, handA: "open", handB: "open" }], [0.8, { lean: -0.2 }], [1.2, { lean: 0 }]], 0.05, 0.2);
  e3.slide(31.1, 31.7, e3.cx + 50, "out");
  e4.emo(0, "calm", 3).emo(32.6, "shock", 8, 0.15); e4.turn(32.5, 1);
  e4.clip(32.5, [[0, { aA: 1.7, eA: 1.9, head: -0.1 }], [3.0, { aA: 1.7, eA: 1.9 }]]); e4.reach(32.6, 35.5, "A", { joint: "mouth", dx: 4, dy: 6 });
  sfx.push({ t: 34.7, k: "doorOpen" }, { t: 35.55, k: "doorSlam" }, { t: 35.88, k: "doorBang" });
  rafik.fade((t) => 1 - Math.max(0, Math.min(1, (t - 34.9) / 0.35)));
  void karim; void g4;

  /* ================= SCENE 5: the room (36–43s) ================= */
  rR.emo(35.8, "love", 5).emo(36.0, "smile", 4).emo(36.5, "shy", 6).emo(42.6, "nervous", 8, 0.2).emo(43.5, "nervous", 6, 0.4).emo(46, "calm", 7, 0.6).emo(50.2, "calm", 8, 0.4).emo(52.8, "smirk", 4).emo(54.4, "calm", 5).emo(55.9, "laugh", 6, 0.35);
  rR.s.faceDir.push({ t: 35.8, dir: -1 });
  const lean = { lean: 0.95, chest: 0.12, head: -0.7, ph: 196, px: 0, aA: 0.6, eA: 0.2, aB: 0.4, eB: 0.2, fAx: 24, fBx: -8, turn: 0.1 };
  rR.clip(35.8, [[0, { ...lean }], [6.7, { ...lean, lean: 0.98 }], [7.2, { ...lean, lean: 0.5, chest: 0.05, head: -0.3 }], [8.0, { lean: 0.15, chest: 0, head: 0.0, ph: 202, aA: 0.2, eA: 0.5 }], [14, { lean: 0.02, aA: 0.1, eA: 0.2 }]], 0.05, 0.05);
  rR.clip(43.0, [[0, { head: 0.0 }], [0.4, { head: -0.1, aA: 1.0, eA: 1.8, handA: "flat" }, "back"], [1.5, { aA: 1.0, eA: 1.8 }], [2.1, { aA: 0.15, eA: 0.3, handA: "rest" }]], 0.1, 0.2);
  // principled man: chest thump & finger, final: hand on head laugh
  rR.clip(51.0, [[0, { aA: 0.5, eA: 1.5, handA: "fist" }], [0.5, { aA: 0.8, eA: 2.2, handA: "fist", lean: -0.05, head: -0.1 }, "back"], [0.8, { aA: 0.9, eA: 2.1 }], [1.3, { aA: 0.3, eA: 0.6, handA: "rest", lean: 0.02 }], [2.3, { aA: 1.3, eA: 0.6, handA: "point", lean: -0.03 }], [3.0, { aA: 1.3, eA: 0.6 }], [3.6, { aA: 0.3, eA: 0.5, handA: "rest" }]], 0.08, 0.2);
  rR.reach(54.2, 57.8, "A", { joint: "headTop", dx: 4, dy: 8 }, 0.35, 0.3);
  rR.clip(55.8, [[0, { lean: -0.03 }], [0.3, { lean: -0.14, head: -0.15 }], [0.5, { lean: -0.08, head: -0.08 }], [0.7, { lean: -0.14, head: -0.15 }], [0.9, { lean: -0.08 }], [1.1, { lean: -0.14, head: -0.15 }]], 0.1, 0.3);

  wom.emo(35.8, "love", 4).emo(36.0, "smile", 5).emo(36.8, "shock", 7, 0.15).emo(37.6, "shy", 6, 0.4).emo(40.5, "laugh", 6, 0.4).emo(43.3, "grin", 6).emo(44.5, "laugh", 5, 0.5).emo(50, "smile", 6).emo(52.5, "laugh", 5);
  wom.clip(35.8, [[0, { ...BEDSIT, aA: 0.8, eA: 1.2, handA: "open" }], [8, { ...BEDSIT, aA: 0.8, eA: 1.2 }]], 0.04, 0.04);
  wom.hold(36.0, 99, "B", "fan", "grip");
  wom.clip(36.8, [[0, { lean: 0.05 }], [0.15, { lean: -0.12, head: -0.1 }, "snap"], [1.0, { lean: -0.05 }], [1.5, { lean: 0.05 }]], 0.04, 0.2);
  wom.reach(41.0, 44.0, "A", { joint: "mouth", dx: 6, dy: 6 });
  wom.reach(52.0, 57.8, "A", { joint: "mouth", dx: 6, dy: 6 });

  // mob bursts in
  const enter = (a: Act, t0: number, t1: number, x: number, mode: "walk" | "run" = "run") => { a.go(t0, t1, x, mode, mode === "run" ? { arm: 1, bob: 1 } : undefined); };
  enter(kR, 35.98, 36.85, 800); enter(g3R, 36.05, 36.95, 910); enter(g4R, 36.15, 37.05, 1010); enter(g2R, 36.55, 37.45, 1105, "walk"); enter(g1R, 36.9, 37.9, 1195, "walk");
  [kR, g3R, g4R, g2R, g1R].forEach((a) => a.turn(35.9, -1));
  // door shove & everyone skids/stops, then frozen shock → shy acting
  const stopSkid = (a: Act, t: number) => a.clip(t, [[0, { lean: -0.25, aA: 1.0, eA: 0.8, aB: 1.2, eB: 0.8 }], [0.35, { lean: 0.0, aA: 0.3, eA: 0.6 }]], 0.03, 0.25);
  stopSkid(kR, 36.7); stopSkid(g3R, 36.8); stopSkid(g4R, 36.9);
  kR.emo(35.98, "shout", 8).emo(36.85, "shock", 9, 0.1).emo(37.6, "shy", 7, 0.5).emo(39.0, "nervous", 6, 0.5).emo(40.4, "laugh", 5, 0.4).emo(43.0, "shy", 5, 0.5)
    .emo(44.0, "anger", 4, 0.3).emo(44.6, "shout", 7, 0.3).emo(47.0, "cunning", 7, 0.5).emo(48.8, "smirk", 8, 0.4).emo(50.4, "proud", 5, 0.5).emo(54.5, "shock", 3, 0.3).emo(55.7, "laugh", 5, 0.4);
  kR.clip(37.0, [[0, { head: 0, lean: -0.08 }], [0.3, { head: -0.15, lean: -0.2, aA: 2.0, eA: 1.0, handA: "open", aB: 1.8, eB: 1.1, handB: "open" }, "snap"], [1.2, { lean: -0.1 }], [2.6, { lean: 0.05, aA: 0.2, eA: 0.5 }]], 0.05, 0.3);
  kR.reach(38.4, 40.4, "A", { joint: "neck", dx: 14, dy: 0 }, 0.3, 0.3);
  kR.clip(44.1, [[0, { lean: 0.05, aB: 1.0, eB: 1.0 }], [0.5, { lean: 0.2, aA: 1.6, eA: 0.1, handA: "point" }, "back"], [1.3, { lean: 0.24, aA: 1.5, eA: 0.15 }], [1.8, { lean: 0.1, aA: 1.7, eA: 0.1 }], [2.3, { lean: 0.26, aA: 1.5, eA: 0.12 }], [3.2, { lean: 0.15, aA: 1.7 }], [3.7, { lean: 0.28, aA: 1.55, eA: 0.1 }], [4.9, { lean: 0.15, aA: 1.65 }], [5.6, { lean: 0, aA: 0.4, eA: 0.5, handA: "rest" }]], 0.1, 0.3);
  kR.clip(56, [[0, { lean: 0 }], [0.3, { lean: -0.08, head: -0.1 }], [0.5, { lean: -0.02 }], [0.7, { lean: -0.08, head: -0.1 }], [1.1, { lean: 0 }]], 0.1, 0.2);
  kR.go(44.1, 44.8, 740, "walk", { arm: 0.6, lean: 0.1 }, false); kR.turn(44.0, -1);
  g3R.emo(36.05, "shout", 7).emo(36.95, "shock", 9, 0.1).emo(37.7, "shy", 9, 0.4).emo(41.5, "grin", 8).emo(44.5, "laugh", 6).emo(51, "smirk", 6).emo(54.6, "laugh", 6, 0.4);
  g3R.reach(37.7, 41.0, "A", { joint: "head", dx: 24, dy: 6 }, 0.3, 0.3); g3R.reach(37.9, 41.0, "B", { joint: "head", dx: 18, dy: 8 }, 0.3, 0.3);
  g3R.clip(37.7, [[0, { lean: 0.02 }], [0.4, { lean: -0.15, head: 0.2 }], [3.0, { lean: -0.1, head: 0.15 }]], 0.1, 0.3);
  g4R.emo(36.15, "shout", 7).emo(37.05, "shock", 8, 0.1).emo(38.0, "grin", 8, 0.3).emo(39.5, "laugh", 7, 0.3).emo(44, "laugh", 8).emo(50, "grin", 7).emo(54.6, "laugh", 7);
  g4R.clip(38.0, [[0, { aA: 1.5, eA: 0.1, handA: "point", lean: 0.05 }], [0.4, { lean: 0.12, aA: 1.55 }], [1.0, { lean: 0.04, aA: 1.5 }], [1.5, { lean: 0.12 }], [2.4, { lean: -0.05, aA: 0.3, eA: 0.4 }]], 0.1, 0.3);
  for (let i = 0; i < 5; i++) g4R.clip(39.8 + i * 0.3, [[0, { lean: 0 }], [0.12, { lean: -0.1, head: -0.12 }], [0.3, { lean: 0 }]], 0.03, 0.05);
  g2R.emo(36.55, "shout", 6).emo(37.45, "shock", 9, 0.1).emo(38.2, "disgust", 5, 0.3).emo(39.5, "laugh", 7, 0.4).emo(44.4, "laugh", 8).emo(51, "grin", 7).emo(54.6, "laugh", 8);
  g2R.reach(37.5, 39.0, "A", { joint: "mouth", dx: 8, dy: 2 }, 0.2, 0.3); g2R.reach(39.6, 44.0, "A", { joint: "waist", dx: 40, dy: -10 }, 0.3, 0.3); g2R.reach(39.6, 44.0, "B", { joint: "waist", dx: 30, dy: -10 }, 0.3, 0.3);
  for (let i = 0; i < 6; i++) g2R.clip(40 + i * 0.4, [[0, { lean: 0 }], [0.15, { lean: -0.12, chest: 0.1 }], [0.4, { lean: 0 }]], 0.04, 0.06);
  g1R.emo(36.9, "fear", 6).emo(37.9, "shock", 8, 0.1).emo(38.8, "disgust", 7, 0.3).emo(41, "shy", 8, 0.4).emo(44.5, "grin", 6).emo(54.6, "laugh", 6);
  g1R.clip(38.5, [[0, { head: 0, turn: 0.3 }], [0.5, { head: 0.3, turn: -0.9, lean: -0.1 }], [4.0, { head: 0.3, turn: -0.9 }], [4.6, { head: 0, turn: 0.3 }]], 0.1, 0.3);
  [g3R, g4R, g2R, g1R].forEach((g) => g.turn(44.0, -1));
  void e1;

  /* ---------- fx: censor, attached effects ---------- */
  fx.push({ t: 37.0, type: "heart", x: 0, y: 0, actor: "woman", t1: 38.2 });
  fx.push({ t: 55.2, type: "steamHead", x: 0, y: 0, actor: "karim_r", t1: 57 });
  fx.push({ t: 36.95, type: "sweatburst", x: 0, y: -380, actor: "karim_r" });

  /* ---------- lines (voice + subtitles) ---------- */
  const L = (t0: number, t1: number, speaker: string, sub: string, say: string, loud = 1, narr = false, bleep?: number[]) => lines.push({ t0, t1, speaker, sub, say, loud, narr, bleep });
  L(0.4, 3.4, "dadu", "একবার এক লোক «মোমো» খেতে গেল।", "একবার এক লোক মোমো খেতে গেল।", 1, true);
  L(5.2, 11.7, "dadu", "তার মোমোতে একটা «চুল» বের হলো, সে মোমোওয়ালাকে মারতে লাগল, «প্রচণ্ড» মারল।", "তার মোমোতে একটা চুল বের হলো, সে মোমোওয়ালাকে মারতে লাগল, প্রচণ্ড মারল।", 1.1, true);
  L(12.2, 17.8, "rafik", "“«বা***দ», আমার মোমোতে চুল এলো কীভাবে? মোমো বানাতে জানিস না?”", "{b}, আমার মোমোতে চুল এলো কীভাবে? মোমো বানাতে জানিস না?", 1.5, false, [0.0]);
  L(18.2, 22.8, "dadu", "এত মারল যে তাকে একদম «কুত্তা» বানিয়ে দিল।", "এত মারল যে তাকে একদম কুত্তা বানিয়ে দিল।", 1.2, true);
  L(23.1, 24.2, "dadu", "দোকানদার বলল,", "দোকানদার বলল,", 1, true);
  L(24.4, 29.7, "karim", "“ঠিক আছে «বা***দ», একটা চুল বের হইছে বলে আমার «বারোটা» বাজিয়ে দিল। এবার আমি ওর «বারোটা» বাজাব।”", "ঠিক আছে {b}, একটা চুল বের হইছে বলে আমার বারোটা বাজিয়ে দিল। এবার আমি ওর বারোটা বাজাব।", 1.2, false, [0.14]);
  L(30.2, 35.8, "dadu", "সে ৩-৪ জন লোক নিয়ে «ধাওয়া» করল। লোকটা পালিয়ে একটা «পতিতালয়ে» ঢুকে গেল, এরাও ঢুকে গেল।", "সে তিন চার জন লোক নিয়ে ধাওয়া করল। লোকটা পালিয়ে একটা পতিতালয়ে ঢুকে গেল, এরাও ঢুকে গেল।", 1.3, true);
  L(36.4, 42.7, "dadu", "সেখানে দেখে, একটা ঘরে লোকটা আর একটা মেয়ে, লোকটা তার ওপর «ঝুঁকে» আছে।", "সেখানে দেখে, একটা ঘরে লোকটা আর একটা মেয়ে, লোকটা তার ওপর ঝুঁকে আছে।", 0.8, true);
  L(43.0, 44.0, "dadu", "দোকানদার বলল,", "দোকানদার বলল,", 1, true);
  L(44.2, 49.1, "karim", "“«বা***দ», আমার মোমোতে একটা চুল বের হইছে বলে তুই আমার এত «বারোটা» বাজালি, ওখানে দেখ কত «চুল»!”", "{b}, আমার মোমোতে একটা চুল বের হইছে বলে তুই আমার এত বারোটা বাজালি, ওখানে দেখ কত চুল!", 1.25, false, [0.0]);
  L(49.3, 50.1, "dadu", "লোকটা বলল,", "লোকটা বলল,", 1, true);
  L(50.3, 55.9, "rafik", "“দেখ ভাই, আমি «নীতির» পাকা মানুষ। এর ভেতর থেকে যদি মোমো বের হয়, তাহলে এর মা-কে «■■■■» দেব।”", "দেখ ভাই, আমি নীতির পাকা মানুষ। এর ভেতর থেকে যদি মোমো বের হয়, তাহলে এর মা-কে {b} দেব।", 0.75, false, [0.9]);

  /* ---------- camera ---------- */
  const track = (a: Act, off = 0) => (t: number) => { const i = Math.round(Math.max(0, t) * 60); return (a.s.xs?.[Math.min(i, (a.s.xs?.length ?? 1) - 1)] ?? 0) + off; };
  cam.push(
    { t: 0, x: 600, y: -430, z: 1.0 }, { t: 2.7, x: 720, z: 1.05 }, { t: 5.0, x: 930, y: -420, z: 1.12 }, { t: 6.8, x: 1020, y: -440, z: 1.55 }, { t: 7.9, x: 1000, y: -440, z: 1.45 },
    { t: 8.9, x: 900, y: -420, z: 1.25 }, { t: 11.8, x: 870, y: -430, z: 1.4 }, { t: 13.5, x: 800, y: -380, z: 1.15 }, { t: 16.5, x: 830, y: -420, z: 1.3 }, { t: 18.4, x: 800, y: -330, z: 1.2 }, { t: 21.8, x: 800, y: -340, z: 1.35 },
    { t: 23.3, x: 790, y: -400, z: 1.45 }, { t: 27.0, x: 790, y: -430, z: 1.6 }, { t: 29.5, x: 850, y: -420, z: 1.0 }, { t: 30.3, x: 960, y: -430, z: 1.0 },
    { t: 30.9, x: track(rafik, 230), y: -380, z: 0.8 }, { t: 34.0, x: track(rafik, 220), y: -400, z: 0.82 }, { t: 35.35, x: 3640, y: -400, z: 1.2 }, { t: 35.88, x: 3640, y: -400, z: 1.2 },
    { t: 35.92, x: 640, y: -420, z: 1.0 }, { t: 37.8, x: 730, y: -420, z: 0.93 }, { t: 40.5, x: 720, y: -430, z: 0.97 }, { t: 42.6, x: 560, y: -420, z: 1.45 }, { t: 43.8, x: 900, y: -430, z: 1.4 },
    { t: 46.8, x: 820, y: -430, z: 1.35 }, { t: 49.2, x: 640, y: -430, z: 1.3 }, { t: 51.0, x: 600, y: -440, z: 1.55 }, { t: 54.0, x: 600, y: -450, z: 1.8 }, { t: 57.5, x: 600, y: -450, z: 2.0 },
  );
  const scenes: Story["scenes"] = [{ t0: 0, t1: 35.9, id: "street" }, { t0: 35.9, t1: 99, id: "room" }];
  const actors = [dadu, rafik, karim, g1, g2, g3, g4, e1, e2, e3, e4, e5, rR, wom, kR, g1R, g2R, g3R, g4R].map((a) => a.s);
  const story: Story = { duration: 57.6, actors, lines, scenes, cam, shakes, fx, sfx, flashes: [{ t: 35.86, dur: 0.07 }], censor: { t0: 36.0, t1: 43.4, ids: ['rafik_r', 'woman'] }, speed: [30.6, 35.0] };
  shakes.push({ t: 35.95, amp: 18, dur: 0.5 });
  fx.push({ t: 35.98, type: "text", x: 1060, y: -640, text: "দড়াম!", a: 0.15, scene: "room" });
  sfx.push({ t: 36.0, k: "gasp" }, { t: 37.2, k: "gasp" }, { t: 40.0, k: "giggle" }, { t: 42.1, k: "giggle" }, { t: 54.6, k: "giggle" }, { t: 55.9, k: "giggle" });
  finalize(story);
  return story;
}


/* ================= MOVEMENT TEST ================= */
export function buildTestStory(): Story {
  const lines: LineSpec[] = [];
  const fx: FxSpec[] = [];
  const sfx: SfxSpec[] = [];
  const shakes: Story["shakes"] = [];
  const cam: CamKey[] = [];
  const hero = new Act("rafik", "rafik", DESIGNS.rafik, "studio", 100, 1, 2, 3);
  const dummy = new Act("dummy", "karim", DESIGNS.karim, "studio", 2160, -1, 1, 5);
  const chaser = new Act("chaser", "g3", DESIGNS.g3, "studio", -300, 1, 1, 9);
  const lab = (t0: number, t1: number, sub: string) => lines.push({ t0, t1, speaker: "none", sub, say: "" });
  hero.emo(0, "calm", 4).emo(1.2, "smile", 6).emo(2.5, "grin", 6);
  lab(0.2, 2.4, "«অলস» দাঁড়ানো — শ্বাস, ওজন বদল, পলক");
  hero.go(2.5, 6.4, 720, "walk"); lab(2.5, 6.4, "«হাঁটা» — পা মাটিতে বসে, হাত উল্টো দুলছে");
  hero.emo(6.4, "sad", 6, 0.6); hero.go(6.6, 9.4, 950, "walk", { lean: 0.14, arm: 0.2, head: 0.25, bob: 0.5 }); lab(6.6, 9.4, "«দুঃখী হাঁটা» — ধীর, মাথা নিচু");
  hero.emo(9.5, "anger", 8, 0.4); hero.go(9.6, 11.1, 1180, "walk", { lean: 0.12, arm: 1.5, bob: 1.6 }); lab(9.6, 11.2, "«রাগী হাঁটা» — ভারী পা ফেলা");
  hero.emo(11.2, "panting", 7, 0.4); hero.go(11.3, 14.3, 2000, "run"); lab(11.3, 14.4, "«দৌড়» — দুই পা মাটি ছাড়ে, ধুলো + ধাওয়া");
  chaser.go(11.6, 14.6, 1830, "run");
  chaser.emo(11.6, "shout", 7).emo(14.7, "panting", 8);
  hero.emo(14.5, "grin", 7, 0.3);
  hero.clip(14.6, [[0, { ph: 202 }], [0.25, { ph: 140, lean: 0.35, aA: -0.6, eA: 0.5, aB: -0.6, eB: 0.5, fAx: 30, fBx: -10 }], [0.5, { air: 150, ph: 205, lean: 0.05, aA: 2.8, eA: 0.2, aB: 2.7, eB: 0.2, fAx: 20, fAy: 70, fBx: -20, fBy: 50, sqy: 1.08, sqx: 0.94 }], [0.8, { air: 0, ph: 150, lean: 0.25, sqy: 0.88, sqx: 1.1, aA: 1.0, eA: 1.0, aB: 0.8, eB: 1.0, fAx: 30, fBx: -10, fAy: 0, fBy: 0 }, "back"], [1.15, { ph: 202, sqx: 1, sqy: 1, lean: 0.02, aA: 0.1, eA: 0.2, aB: -0.05, eB: 0.2 }]], 0.05, 0.1);
  fx.push({ t: 15.4, type: "dust", x: 2000, y: 0, a: 1, scene: "studio" }); sfx.push({ t: 14.9, k: "whoosh" }, { t: 15.4, k: "thud" });
  lab(14.6, 16.0, "«লাফ» — ঝুঁকে, শূন্যে, নামার squash");
  chaser.go(14.8, 15.6, 1900, "walk"); chaser.turn(15.7, 1);
  // fight
  hero.emo(16.0, "determined", 7, 0.3);
  const punch = (t: number, kick: boolean) => {
    if (kick) hero.clip(t, [[0, { lean: -0.1, aA: 0.9, eA: 0.9 }], [0.14, { fAx: 118, fAy: 120, lean: -0.18, aA: -0.3, eA: 0.5, aB: 1.1, eB: 0.8 }, "snap"], [0.3, { fAx: 118, fAy: 90 }], [0.6, { fAx: 17, fAy: 0, lean: 0.05 }]], 0.06, 0.2);
    else hero.clip(t - 0.04, [[0, { lean: -0.12, chest: -0.12, aA: -0.8, eA: 1.3, handA: "fist", px: -8 }], [0.17, { lean: 0.3, chest: 0.12, aA: 1.55, eA: 0.1, handA: "fist", px: 30 }, "snap"], [0.34, { lean: 0.28, aA: 1.5, eA: 0.2, px: 26 }], [0.7, { lean: 0.06, aA: 0.6, eA: 1.0, px: 0 }]], 0.05, 0.25);
    dummy.clip(t + 0.1, [[0, { head: 0, lean: 0.05 }], [0.08, { head: -0.42, lean: -0.17, chest: -0.08, px: -20, aA: 1.5, eA: 1.0, aB: 1.2, eB: 1.2 }, "snap"], [0.4, { head: -0.2, lean: -0.1 }], [0.85, { head: 0.1, lean: 0.1 }]], 0.03, 0.3);
    fx.push({ t: t + 0.17, type: "impact", x: 2060, y: kick ? -250 : -420, a: 75, scene: "studio" });
    sfx.push({ t: t + 0.17, k: "punch" }); shakes.push({ t: t + 0.17, amp: 8, dur: 0.25 });
  };
  hero.turn(16.0, 1); dummy.emo(0, "calm", 3).emo(16.2, "fear", 7).emo(17.0, "pain", 9).emo(19.5, "dizzy", 7).emo(21, "smile", 4);
  punch(16.4, false); punch(17.0, false); punch(17.6, true);
  lab(16.2, 18.4, "«মারামারি» — wind-up, impact, recoil");
  dummy.clip(18.3, [[0, { rot: 0, ph: 202 }], [0.25, { rot: -0.5, ph: 190, aA: 2.4, eA: 0.6, aB: 2.2, eB: 0.6 }], [0.52, { rot: -1.1, ph: 100, air: 24, aA: 2.6, eB: 0.5, fAx: 65, fBx: 37, fAy: 60, fBy: 30 }], [0.78, { rot: -1.57, ph: 36, air: 0, fAx: 186, fBx: 178, fAy: 0, fBy: 0 }, "back"], [2.0, { rot: -1.57, ph: 36, fAx: 186, fBx: 178 }], [2.5, { rot: -0.9, ph: 90, fAx: 90, fBx: 70, fAy: 20, lean: 0.2 }], [3.0, { rot: -0.1, ph: 168, fAx: 30, fBx: -10, fAy: 0, lean: 0.35 }], [3.4, { rot: 0, ph: 202, fAx: 17, fBx: -15, lean: 0 }]], 0.04, 0.3);
  fx.push({ t: 19.05, type: "dust", x: 2110, y: 0, a: -1, scene: "studio" }); sfx.push({ t: 19.08, k: "thud" }); shakes.push({ t: 19.08, amp: 12, dur: 0.3 });
  fx.push({ t: 19.2, type: "dizzy", x: 0, y: 0, actor: "dummy", t1: 21.3 });
  lab(18.4, 21.0, "«পড়া ও ওঠা» — ধপাস, মাথা ঘোরা, উঠে দাঁড়ানো");
  hero.emo(19.0, "smugpant", 6, 0.5).emo(20.8, "joy", 7, 0.5);
  // dance
  lab(21.2, 25.6, "«নাচ» — বিটে বিটে পুরো শরীর");
  for (let i = 0; i < 8; i++) {
    const t0 = 21.4 + i * 0.5;
    const L = i % 2 === 0;
    hero.clip(t0, [[0, { ph: 200, px: 0, lean: 0, head: 0 }], [0.25, { ph: 184, px: L ? 14 : -14, lean: 0.06, head: L ? 0.12 : -0.12, aA: L ? 2.9 : 0.3, eA: L ? 0.3 : 0.9, aB: L ? 0.2 : 2.9, eB: L ? 0.9 : 0.3, handA: "open", handB: "open", fAx: 17 - (L ? 14 : -14), fBx: -15 - (L ? 14 : -14), air: i % 4 === 3 ? 55 : 0 }, "back"], [0.5, { ph: 200, px: 0 }]], 0.03, 0.03);
  }
  [1, 5].forEach((b) => { const ts = 21.4 + b * 0.5; hero.clip(ts + 0.1, [[0, { sqx: 1 }], [0.12, { sqx: 0.08 }], [0.24, { sqx: 1 }]], 0.01, 0.01); hero.turn(ts + 0.22, -1); hero.turn(ts + 0.72, 1); });
  hero.emo(21.4, "joy", 8, 0.3).emo(23.5, "laugh", 6, 0.4);
  hero.go(25.7, 26.4, 2000, "walk", undefined, false);
  hero.clip(25.8, [[0, {}], [0.3, { lean: 0.5, ph: 190, aA: 0.2, eA: 0.3, aB: 0.0 }], [0.9, { lean: 0.5 }], [1.4, { lean: 0.02, aA: 2.6, eA: 0.7, handA: "open" }], [2.0, { aA: 2.6, eA: 0.4 }], [2.3, { aA: 2.2, eA: 0.9 }], [2.6, { aA: 2.6, eA: 0.4 }], [3.0, { aA: 0.2, eA: 0.3 }]], 0.1, 0.2);
  hero.emo(25.8, "smile", 6).emo(27.2, "grin", 8);
  lab(25.8, 29.0, "«বাউ ও হাত নাড়া» — অভিবাদন");
  const track = (a: Act, off = 0) => (t: number) => (a.s.xs?.[Math.min(Math.round(t * 60), (a.s.xs?.length ?? 1) - 1)] ?? 0) + off;
  cam.push({ t: 0, x: 300, y: -420, z: 1.1 }, { t: 2.5, x: track(hero, 180), z: 1.0 }, { t: 11.2, x: track(hero, 330), z: 0.85 }, { t: 14.3, x: track(hero, 100), z: 1.1 }, { t: 15.6, x: 2080, z: 1.15 }, { t: 21.2, x: 2050, y: -420, z: 1.2 }, { t: 25.6, x: 2020, z: 1.35 }, { t: 29.5, x: 2020, z: 1.4 });
  const story: Story = { duration: 29.5, actors: [hero.s, dummy.s, chaser.s], lines, scenes: [{ t0: 0, t1: 99, id: "studio" }], cam, shakes, fx, sfx, flashes: [], pipOff: true };
  finalize(story);
  return story;
}

/** after prepare(): auto footsteps -> sfx + running dust */
export function finalize(s: Story) {
  prepare(s);
  for (const a of s.actors) {
    for (const st of a.steps!) {
      s.sfx.push({ t: st.t, k: st.run ? "stepRun" : "step", v: a.design.scale });
      if (st.run) s.fx.push({ t: st.t, type: "dust", x: st.x, y: 0, a: a.fac![Math.round(st.t * 60)], scene: a.scene });
    }
  }
  s.sfx.sort((p, q) => p.t - q.t);
}
