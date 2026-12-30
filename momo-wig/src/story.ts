import { CharSpec, Face, Pose, basePose, drawCharacter, baseFace, OUT } from "./rig";
import { A, GAITS, PosePatch, idlePose, locomotion, mixPose } from "./motion";
import { EmoKey, blinkAmount, blinkTimes, faceAt, tokenize, visemeAt } from "./face";
import { Key, clamp, frac, hash, keyed, lerp, pulse, sstep } from "./math";
import { BEATS, CAST, DURATION, LINES, SCENE2, Line } from "./cast";
import { C2, FONT, ballistic, circle, momoDraw, plateDraw, hairStrand, speedLines, star, wind, shape } from "./draw";
import { Cam, H, W, HY, drawGround, drawSky, drawStreetBack, layer, rickshaw } from "./bgStreet";
import { doorOpenAt, drawCart, drawLightShaft, drawShopDoorAndFan, drawShopInterior, drawStool, drawStreetForeground, drawWigFacade, wigHead } from "./bgShop";

// ================= actor model =================
interface Seg {
  a: number;
  b: number;
  f?: number;
  fn: (t: number) => PosePatch;
}
interface ActorDef {
  id: string;
  spec: CharSpec;
  scene: "street" | "shop";
  who?: "C" | "S";
  x: (t: number) => number;
  dir: (t: number) => number;
  baseY?: number;
  sc?: number;
  vis?: [number, number];
  gait?: (t: number) => string;
  sit?: (t: number) => number;
  segs?: Seg[];
  emo: EmoKey[];
  held?: (t: number) => { N?: string; F?: string };
  headProp?: (t: number) => string | null;
  extraBlinks?: number[];
  depth: number;
  seed: number;
  fx?: (t: number, f: Face) => void;
  enter?: (t: number) => number;
  flips?: number[];
  tint?: number;
}
interface Actor extends ActorDef {
  table: Float32Array;
  blinks: number[];
}

const TABLE_HZ = 60;
function buildActor(d: ActorDef): Actor {
  const spec = { ...d.spec, scale: d.spec.scale * (d.sc ?? 1) };
  const n = Math.ceil(DURATION * TABLE_HZ) + 2;
  const table = new Float32Array(n);
  let ph = 0;
  for (let i = 1; i < n; i++) {
    const t = i / TABLE_HZ;
    const dx = Math.abs(d.x(t) - d.x(t - 1 / TABLE_HZ));
    const sp = dx * TABLE_HZ;
    const gn = d.gait ? d.gait(t) : sp > 330 ? "run" : "walk";
    ph += dx / spec.scale / GAITS[gn].stride;
    table[i] = ph;
  }
  return { ...d, spec, table, blinks: blinkTimes(d.seed + 1, d.extraBlinks ?? [], DURATION + 2) };
}
const phaseAt = (a: Actor, t: number) => {
  const f = clamp(t, 0, DURATION) * TABLE_HZ;
  const i = Math.floor(f);
  return lerp(a.table[i], a.table[i + 1], f - i);
};

function swapArms(p: PosePatch): PosePatch {
  const o: PosePatch = { ...p };
  const sw = (a: keyof Pose, b: keyof Pose) => {
    const va = p[a];
    const vb = p[b];
    if (va !== undefined) o[b] = va;
    else delete o[b];
    if (vb !== undefined) o[a] = vb;
    else delete o[a];
  };
  sw("anS", "afS");
  sw("anE", "afE");
  sw("fistN", "fistF");
  sw("ikN", "ikF");
  sw("ikNx", "ikFx");
  sw("ikNy", "ikFy");
  return o;
}

const K = (keys: Key[], t: number) => keyed(keys, t);
const w2 = (a: number, b: number, c: number, d: number, t: number) => sstep(a, b, t) * (1 - sstep(c, d, t)); // trapezoid

// ================= timeline data =================
const PUNCH_A = [9.55, 10.1, 10.65, 11.2, 11.8];
const PUNCH_C = [19.0, 19.6, 20.2, 20.8, 21.4];
const HITS = [...PUNCH_A, ...PUNCH_C];
const CART_HITS = [11.2, 11.8, 20.8, 21.4];
const Sx = (t: number) => {
  let x = 150;
  for (const h of HITS) x += 12 * sstep(0, 0.22, t - h);
  return x;
};
const C0: Key[] = [[0, -700, "l"], [1.6, -324, "o"], [2.85, -178]];
const Cx = (t: number): number => {
  if (t >= SCENE2) return K([[36.0, 700, "l"], [36.75, 100, "l"], [37.2, -60, "o"]], t);
  if (t < 8.0) return K(C0, t);
  if (t < 9.0) return K([[8.0, -178], [9.0, 25, "i"]], t);
  if (t < 22.2) return Sx(t - 0.08) - 125;
  return K([[22.2, 133], [23.0, 30], [28.0, 30], [29.4, -20], [29.9, -40, "i"], [30.8, -300, "l"], [35.4, -3400, "l"], [35.8, -3560]], t);
};
const FACADE_X = -3520;

// shopkeeper
const Sxt = (t: number): number => {
  if (t < SCENE2) {
    if (t < 6.6) return K([[0, 400], [1.1, 400], [3.3, 40], [5.5, 40], [6.6, 150]], t);
    if (t < 29.9) return Sx(t);
    const run = K([[29.95, Sx(29.95), "i"], [31.6, Sx(29.95) - 780, "l"], [45, Sx(29.95) - 780 - 780 * 14]], t);
    const follow = Cx(t - lerp(0.45, 0.25, sstep(30.5, 35.2, t)));
    return lerp(run, follow, sstep(30.2, 31.8, t));
  }
  return K([[36.5, 800, "o"], [37.65, 150], [43.4, 150]], t);
};
const goonX = (x0: number, d0: number, d1: number, arrive: Key[], inK: Key[]) => (t: number): number => {
  if (t < 29.95) return K(arrive, t);
  if (t < SCENE2) {
    const run = x0 + K([[29.95, 0, "i"], [31.6, -700, "l"], [45, -700 - 700 * 14]], t);
    const follow = Cx(t - lerp(d0, d1, sstep(30.5, 35.2, t)));
    return lerp(run, follow, sstep(30.4, 31.9, t));
  }
  return K(inK, t);
};

const sitC = (t: number) => w2(2.9, 3.6, 7.95, 8.15, t);

// ---------- actors ----------
const actors: Actor[] = [];
const add = (d: ActorDef) => actors.push(buildActor(d));

// --- Raju (customer)
add({
  id: "C", who: "C", spec: CAST.raju, scene: "street", vis: [0, SCENE2],
  x: Cx,
  dir: (t) => (t < 29.75 ? 1 : -1),
  flips: [29.75],
  gait: (t) => (t < 8.5 ? "walk" : t < 9.1 ? "stomp" : t < 29.5 ? "walk" : t < 29.9 ? "sneak" : "panic"),
  sit: sitC,
  depth: 10, seed: 1,
  extraBlinks: [7.4, 7.9, 22.3, 28.2, 54.6],
  enter: (t) => sstep(35.35, 35.72, t),
  emo: [
    { t: 0, e: "happy", k: 0.8 }, { t: 3.4, e: "relax", k: 1, d: 0.5 }, { t: 4.4, e: "grin", k: 0.9 }, { t: 5.3, e: "chew" },
    { t: 6.1, e: "happy", k: 0.7 }, { t: 6.4, e: "puzzled", k: 0.8 }, { t: 6.9, e: "disgust", k: 0.9, d: 0.2 },
    { t: 7.25, e: "shock", k: 1, d: 0.12 }, { t: 7.95, e: "anger", k: 0.7, d: 0.35 }, { t: 8.7, e: "rage", k: 0.8, d: 0.3 },
    { t: 11.9, e: "anger", k: 0.9 }, { t: 12.4, e: "rage", k: 1, d: 0.3 }, { t: 17.9, e: "anger", k: 1, d: 0.4 },
    { t: 18.3, e: "rage", k: 0.9 }, { t: 21.7, e: "anger", k: 0.6, d: 0.5 }, { t: 22.4, e: "deadpan", k: 0.9, d: 0.6, extra: { open: 0.28, sweat: 0.6 } },
    { t: 23.7, e: "smug", k: 0.7, d: 0.6 }, { t: 27.0, e: "puzzled", k: 0.7, d: 0.4 }, { t: 28.0, e: "gulp", k: 1, d: 0.3 },
    { t: 29.0, e: "fear", k: 1, d: 0.4 }, { t: 30.2, e: "fear", k: 1, extra: { open: 0.5, sweat: 1, tremble: 0.5 } },
    { t: 35.9, e: "fear", k: 1 }, { t: 37.2, e: "hide", k: 1, d: 0.5 }, { t: 42.6, e: "gulp", k: 0.8, d: 0.5 },
    { t: 43.8, e: "shame", k: 0.8, d: 0.5 }, { t: 46.6, e: "suspicious", k: 0.6, d: 0.6 }, { t: 48.4, e: "stare", k: 1, d: 0.3 },
    { t: 49.4, e: "deadpan", k: 1, d: 0.6 }, { t: 53.3, e: "smug", k: 0.5, d: 0.5 }, { t: 54.4, e: "laugh", k: 1, d: 0.25 },
  ],
  held: (t) => ({
    F: t >= 4.85 && t < 7.95 ? "plate:3" : undefined,
    N: t >= 4.95 && t < 6.5 ? `momo:${keyed([[5.0, 0], [5.5, 0], [5.6, 0.5], [6.0, 0.5], [6.1, 0.95]], t)}` : t >= 6.5 && t < 18.2 ? "hair" : undefined,
  }),
  headProp: (t) => (t >= 38.6 && t < 54.3 ? "wig" : null),
  fx: (t, f) => {
    if (t > 5.2 && t < 6.3) f.open = Math.max(f.open, 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(t * 15)));
    if (t > 12.5 && t < 17.7) f.gx = 0.55;
    if (t > 37.6 && t < 47) f.gx = 0.8;
    if (t > 50 && t < 54) f.gx = 0.6 + Math.sin(t * 0.9) * 0.2;
  },
  segs: [
    // receive plate + eat + pull the hair out of the momo
    {
      a: 4.3, b: 8.1, f: 0.2,
      fn: (t) => {
        const wN = K([[4.3, 0], [4.55, 1], [7.95, 1], [8.1, 0]], t);
        const tx = K([[4.3, 40], [5.0, 40], [5.4, 34], [5.95, 40], [6.1, 34], [6.4, 34], [7.0, 84], [8.0, 84]], t);
        const ty = K([[4.3, 7], [5.0, 7], [5.2, 56], [5.4, -34], [5.75, -34], [5.95, 56], [6.1, -34], [6.4, -36], [7.0, -62], [8.0, -62]], t);
        const tr = t > 7.0 ? Math.sin(t * 42) * 2.5 : 0;
        const wF = K([[4.3, 0], [4.55, 1], [7.9, 1], [8.1, 0]], t);
        const fx = lerp(40, 46, sstep(4.9, 5.3, t));
        const fy = lerp(7, 66, sstep(4.9, 5.3, t));
        return {
          ikN: wN, ikNx: tx + tr, ikNy: ty + tr, ikF: wF, ikFx: fx, ikFy: fy,
          lean: 0.05 + (t > 7.2 ? -0.18 * sstep(7.2, 7.4, t) : 0), headDx: t > 7.2 ? -8 : 0, headDy: t > 7.2 ? 5 : 0,
          headTilt: t > 6.3 && t < 7 ? 0.1 : 0,
        };
      },
    },
    // rush at the shopkeeper
    { a: 7.95, b: 9.1, f: 0.1, fn: () => ({ fistN: 1, fistF: 1, headDy: 8, lean: 0.3 }) },
    // collar grab (far hand) through the beating
    { a: 9.0, b: 22.0, f: 0.25, fn: (t) => ({ ikF: 1, ikFx: 60 + Math.sin(t * 30) * (t > 12.4 && t < 17.8 ? 3 : 0.8), ikFy: 0, fistF: 1, lean: 0.12 }) },
    // jab with the hair strand while shouting (beat 3)
    {
      a: 12.4, b: 17.9, f: 0.2,
      fn: (t) => {
        const th = [13.3, 14.4, 15.3, 16.2, 17.0];
        let p = 0;
        for (const h of th) p = Math.max(p, pulse(t, h, 0.06, 0.28));
        return { ikN: 1, ikNx: 62 + p * 52, ikNy: -64 + Math.sin(t * 3) * 6, fistN: 0.4, lean: 0.15 + p * 0.12, headDy: 6, hx: Math.sin(t * 45) * 2.2 + p * 10 };
      },
    },
    // pause + pant
    { a: 22.0, b: 23.8, f: 0.5, fn: (t) => ({ ...A.handsHips(1), breath: Math.sin(t * 11) * 3, lean: 0.12 + Math.sin(t * 11) * 0.03, headDy: 8 }) },
    { a: 23.8, b: 27.0, f: 0.5, fn: (t) => ({ ...A.handsHips(0.9), headTilt: -0.06 + Math.sin(t * 1.2) * 0.03, lean: -0.04 }) },
    { a: 27.0, b: 29.2, f: 0.4, fn: (t) => ({ ...A.handsUp(0.6, t), lean: -0.1, hx: Math.sin(t * 30) * 1.5 }) },
    { a: 29.2, b: 29.8, f: 0.2, fn: (t) => ({ ...A.handsUp(0.9, t), lean: -0.18 }) },
    // interior: crash and bend over the wig pile
    {
      a: 36.4, b: 56, f: 0.3,
      fn: (t) => {
        const bend = K([[36.4, 0], [37.5, 0.3], [37.9, 1], [47.6, 1], [48.8, 0], [49.8, 0]], t);
        const bendHold = bend * (1 - 0);
        const relieve = t > 54.3 ? 1 : 0;
        const p: PosePatch = {
          lean: lerp(0.1, 1.28, bendHold) + (t > 38 && t < 47 ? Math.sin(t * 36) * 0.012 : 0), hy: -132 + 24 * bendHold,
          ikN: bendHold, ikNx: 42, ikNy: -10, ikF: bendHold, ikFx: 30, ikFy: -14, headTilt: -0.3 * bendHold, headDy: 5 * bendHold,
          fnx: lerp(14, 30, bendHold), ffx: lerp(-14, -26, bendHold), breath: Math.sin(t * 6) * 2 * bendHold,
        };
        if (t > 49.4 && t < 54.2) {
          // calm "philosophical" gestures while delivering the line
          const g = [51.2, 52.6, 53.4];
          let gp = 0;
          for (const h of g) gp = Math.max(gp, pulse(t, h, 0.12, 0.5));
          Object.assign(p, { anS: 1.0 + gp * 0.9, anE: 0.9 - gp * 0.4, afS: 0.15, afE: 0.3, lean: 0.02, headTilt: 0.04 });
        }
        if (relieve) {
          Object.assign(p, A.scratchHead(t, 1), { headTilt: -0.12, ...A.laugh(t, 0.8) }, { ikN: 1, ikNx: 8 + Math.sin(t * 13) * 7, ikNy: -122 });
        }
        return p;
      },
    },
  ],
});

// --- Mamu (shopkeeper)
const mamuSegs: Seg[] = [
  { a: 0.1, b: 0.95, f: 0.2, fn: (t) => ({ ikF: 1, ikFx: 92, ikFy: -26 + Math.sin(t * 7) * 9, lean: 0.12, headDy: 2 }) },
  { a: 1.5, b: 2.7, f: 0.2, fn: (t) => ({ anS: 2.6 + Math.sin(t * 12) * 0.3, anE: 0.35, headTilt: 0.06 }) }, // greeting wave (near arm)
  { a: 0.9, b: 4.35, f: 0.2, fn: () => ({ afS: 0.5, afE: 1.3 }) },
  { a: 3.9, b: 5.0, f: 0.18, fn: () => ({ afS: 0.95, afE: 0.12, lean: 0.06 }) }, // hands over the plate
  { a: 6.6, b: 7.8, f: 0.3, fn: (t) => ({ anS: 0.6, anE: 1.4, ikN: 0.8, ikNx: 22, ikNy: -64, headTilt: 0.12 + Math.sin(t * 2) * 0.03 }) }, // chin-scratch, wondering
  { a: 7.6, b: 9.4, f: 0.2, fn: (t) => ({ ...A.shock(1), hx: Math.sin(t * 30) * 2 }) },
  {
    a: 9.4, b: 22.0, f: 0.25,
    fn: (t) => {
      let p = 0;
      for (const h of HITS) p = Math.max(p, pulse(t, h, 0.04, 0.34));
      const cover = A.handsUp(0.55, t);
      return {
        ...cover, ikN: 0, ikF: 0,
        anS: 1.9 + Math.sin(t * 9) * 0.2, afS: 1.7 + Math.sin(t * 8 + 1) * 0.2, anE: 1.5, afE: 1.4,
        lean: -0.1 - 0.4 * p, headTilt: -0.38 * p, headDx: -10 * p, hx: 14 * p + Math.sin(t * 34) * (t > 12.4 && t < 17.8 ? 3 : 0),
        fnx: 14 + 18 * p, ffx: -14 + 22 * p, hy: -132 + 8 * p,
      };
    },
  },
  { a: 21.4, b: 23.6, f: 0.35, fn: (t) => A.crawl(K([[21.4, 0], [22.0, 1], [23.0, 1], [23.6, 0]], t), t) },
  {
    a: 23.6, b: 29.8, f: 0.4,
    fn: (t) => {
      const jab = (h: number) => pulse(t, h, 0.07, 0.3);
      const j = Math.max(jab(24.6), jab(25.6));
      const point = sstep(26.9, 27.3, t) * (1 - sstep(28.4, 28.7, t));
      const rub = sstep(27.6, 28.0, t) * (1 - sstep(29.0, 29.3, t));
      const call = sstep(25.4, 25.7, t) * (1 - sstep(26.6, 26.9, t));
      return {
        anS: 0.6 + j * 1.2 + point * 0.9 + call * 1.7, anE: 1.0 - point * 0.9 + call * 0.4, fistN: j > 0.2 ? 1 : 0,
        afS: 0.35, afE: 1.2, ikF: rub, ikFx: 34 + Math.sin(t * 18) * 5, ikFy: 40, lean: 0.1 * j, hx: Math.sin(t * 26) * 1.5 * j, headTilt: 0.05 - 0.12 * point,
        breath: Math.sin(t * 7) * 1.5,
      };
    },
  },
  // interior: panting, then pointing, then laughing
  { a: 38.2, b: 39.4, f: 0.3, fn: (t) => ({ lean: 0.22 + Math.sin(t * 12) * 0.04, hy: -132 + 6, ikN: 1, ikNx: 30, ikNy: 98, ikF: 1, ikFx: 30, ikFy: 98, breath: Math.sin(t * 12) * 3 }) },
  { a: 39.4, b: 43.3, f: 0.4, fn: (t) => ({ anS: 0.9, anE: 1.2, ikN: sstep(41.6, 42.0, t), ikNx: 30, ikNy: 98, afS: 0.3, headTilt: 0.1 }) },
  {
    a: 43.3, b: 50.4, f: 0.3,
    fn: (t) => {
      const point = sstep(46.8, 47.2, t) * (1 - sstep(49.9, 50.3, t));
      const jab = Math.max(pulse(t, 43.9, 0.08, 0.3), pulse(t, 45.2, 0.08, 0.3), pulse(t, 46.1, 0.08, 0.3));
      const sweep = Math.sin(t * 2.4) * 0.35 * point;
      return {
        anS: lerp(0.6 + jab * 1.2, 2.3 + sweep, point), anE: lerp(0.9, 0.05, point), fistN: jab > 0.3 ? 1 : 0,
        afS: 0.4, afE: 1.0 + jab * 0.3, lean: 0.06 + 0.1 * jab - 0.08 * point, headTilt: -0.08 * point,
      };
    },
  },
  { a: 50.4, b: 56, f: 0.4, fn: (t) => (t > 54.4 ? { ...A.laugh(t, 1), ...A.facepalm(0.8 * sstep(54.4, 54.9, t)) } : { ...A.facepalm(0.0), anS: 0.3, afS: 0.4, headTilt: 0.12 }) },
];
add({
  id: "S", who: "S", spec: CAST.mamu, scene: "street", x: (t) => Sxt(t),
  dir: (t) => (t < 1.0 ? 1 : t < SCENE2 ? -1 : -1),
  flips: [1.0],
  gait: (t) => (t < 29.9 ? "walk" : t < 36 ? "run" : "run"),
  depth: 9, seed: 2, extraBlinks: [8.0, 12.6, 22.0],
  enter: (t) => sstep(35.45, 35.8, t),
  segs: mamuSegs,
  held: (t) => ({ N: t >= 0.9 && t < 4.9 ? "plate:3" : undefined }),
  headProp: (t) => (t >= 21.9 && t < 23.5 ? "dogears" : null),
  emo: [
    { t: 0, e: "happy", k: 0.8 }, { t: 1.0, e: "grin", k: 0.9 }, { t: 4.2, e: "happy", k: 0.9 }, { t: 6.0, e: "relax", k: 0.9 },
    { t: 7.2, e: "puzzled", k: 0.7 }, { t: 7.9, e: "shock", k: 1, d: 0.15 }, { t: 8.7, e: "gulp", k: 1, d: 0.25 }, { t: 9.5, e: "fear", k: 1, d: 0.1 },
    { t: 9.6, e: "pain", k: 1, d: 0.08 }, { t: 12.3, e: "fear", k: 0.9, d: 0.3 }, { t: 13.2, e: "beaten", k: 0.6, d: 0.5, extra: { tear: 0.3 } },
    { t: 17.2, e: "beaten", k: 0.9, d: 0.4 }, { t: 18.6, e: "pain", k: 1, d: 0.15 }, { t: 21.8, e: "dazed", k: 1, d: 0.3 },
    { t: 23.4, e: "beaten", k: 0.9, d: 0.5 }, { t: 23.9, e: "sulk", k: 0.7, d: 0.4 }, { t: 25.4, e: "sulk", k: 1, d: 0.4 }, { t: 27.0, e: "cunning", k: 1, d: 0.5 },
    { t: 29.5, e: "rage", k: 0.8, d: 0.4, extra: { bruise: 1, plaster: 1 } }, { t: 36.4, e: "anger", k: 0.6, d: 0.3, extra: { bruise: 1, plaster: 1, sweat: 0.8, open: 0.3 } },
    { t: 39.4, e: "stare", k: 1, d: 0.25, extra: { bruise: 1, plaster: 1 } }, { t: 40.2, e: "giggleShy", k: 0.7, d: 0.5, extra: { bruise: 1, plaster: 1 } },
    { t: 42.0, e: "smug", k: 0.8, d: 0.5, extra: { bruise: 1, plaster: 1 } }, { t: 43.4, e: "anger", k: 0.8, d: 0.3, extra: { bruise: 1, plaster: 1 } },
    { t: 46.6, e: "cunning", k: 1, d: 0.4, extra: { bruise: 1, plaster: 1 } }, { t: 50.0, e: "smug", k: 0.7, d: 0.5, extra: { bruise: 1, plaster: 1 } },
    { t: 52.0, e: "puzzled", k: 0.9, d: 0.5, extra: { bruise: 1, plaster: 1 } }, { t: 54.4, e: "laugh", k: 1, d: 0.2, extra: { bruise: 1, plaster: 1 } },
  ],
  fx: (t, f) => {
    if (t > 6.5 && t < 36) {
      f.bruise = Math.max(f.bruise, sstep(9.5, 12, t));
      f.plaster = t > 22 ? 1 : f.plaster;
    }
    if (t > 5 && t < 9.4) f.gx = -0.3;
  },
});

// --- goons (arrive 25.2 → 28.4, chase, then interior)
const mkGoon = (id: string, spec: CharSpec, x0: number, from: number, d0: number, d1: number, inT: number, inX: number, seed: number, emo: EmoKey[], segs: Seg[], dirFlip?: Key[]) => {
  const arrive: Key[] = [[from - 1, x0 + 800], [from, x0 + 800, "l"], [28.4, x0]];
  const inK: Key[] = [[inT, 800, "o"], [inT + 1.15, inX]];
  add({
    id, spec, scene: "street", x: goonX(x0, d0, d1, arrive, inK),
    dir: (t) => (t < 25 ? -1 : -1),
    gait: (t) => (t < 28.5 ? "stomp" : "run"), depth: 8 - seed * 0.1, seed, enter: (t) => sstep(35.5 + seed * 0.05, 35.9 + seed * 0.05, t),
    segs, emo,
    vis: [from - 1, DURATION],
    flips: [],
  });
  void dirFlip;
};
const goonEmo = (laughAt: number): EmoKey[] => [
  { t: 0, e: "anger", k: 0.6 }, { t: 28.5, e: "rage", k: 0.8 }, { t: 30.4, e: "rage", k: 1, extra: { open: 0.6 } }, { t: 36.4, e: "anger", k: 0.6 },
  { t: 39.2, e: "stare", k: 1, d: 0.2 }, { t: laughAt, e: "giggleShy", k: 1, d: 0.5 }, { t: 44.0, e: "laugh", k: 0.8, d: 0.4 }, { t: 49.0, e: "grin", k: 0.8, d: 0.5 }, { t: 54.4, e: "laugh", k: 1, d: 0.2 },
];
mkGoon("G2", CAST.g2, 400, 25.0, 0.7, 0.4, 36.7, 300, 3, goonEmo(40.0), [
  { a: 25.0, b: 28.4, f: 0.2, fn: () => ({ fistN: 1, fistF: 1, anE: 1.5, afE: 1.5, anS: 0.5, afS: 0.5 }) },
  { a: 39.0, b: 56, f: 0.3, fn: (t) => (t < 43 ? { ...A.handOverMouth(sstep(40, 40.5, t)), lean: 0.1, hx: Math.sin(t * 20) * 1.5, headTilt: 0.2 } : t < 54.2 ? { lean: 0.04, anS: 0.4, afS: 0.5 } : A.laugh(t, 1)) },
]);
mkGoon("G1", CAST.g1, 500, 25.4, 0.95, 0.6, 36.9, 430, 4, goonEmo(40.6), [
  { a: 25.4, b: 28.4, f: 0.2, fn: (t) => ({ fistN: 1, fistF: 1, ikN: 1, ikNx: 30, ikNy: 60, ikF: 1, ikFx: 36, ikFy: 56 + Math.sin(t * 8) * 4 }) }, // cracking knuckles
  { a: 39.4, b: 56, f: 0.3, fn: (t) => (t < 43 ? { ...A.facepalm(sstep(39.8, 40.3, t)), lean: 0.06 } : t < 54.2 ? { ...A.handsHips(0.7), lean: -0.02, headTilt: 0.05 } : A.laugh(t, 1)) },
]);
mkGoon("G3", CAST.g3, 600, 25.8, 1.2, 0.8, 37.1, 550, 5, goonEmo(41.1), [
  { a: 25.8, b: 28.4, f: 0.2, fn: () => ({ anS: 0.5, anE: 1.2, fistN: 1, fistF: 1, afS: 0.4, afE: 1.0 }) },
  { a: 39.6, b: 56, f: 0.3, fn: (t) => (t < 43 ? { lean: 0.12, headTilt: -0.2, anS: 0.9, anE: 1.4, ikN: sstep(40, 40.5, t) * 0.8, ikNx: 24, ikNy: -70, hx: Math.sin(t * 18) * 2 } : t < 54.2 ? { lean: -0.03, anS: 0.2, afS: 0.1, headTilt: 0.08 } : A.laugh(t, 1)) },
]);
// goon direction / interior facing handled via dir=-1 in both scenes

// --- barber (interior only)
add({
  id: "B", spec: CAST.barber, scene: "shop", x: () => -508, dir: () => 1, vis: [SCENE2, DURATION], sit: () => 1,
  depth: 5, seed: 6, extraBlinks: [36.3, 44.2],
  held: (t) => ({ N: t < 36.2 || (t > 38.3 && t < 43.2) || t > 49 ? "news" : undefined }),
  segs: [
    { a: 36.1, b: 38.0, f: 0.1, fn: (t) => ({ lean: -0.12, headDx: -6, anS: 0.5 + sstep(36.1, 36.3, t) * 0.8, anE: 0.5, hx: Math.sin(t * 40) * 2 }) },
    { a: 38.3, b: 43.2, f: 0.3, fn: () => ({ anS: 1.9, anE: 0.9, headDy: 3 }) },
    { a: 43.2, b: 49.0, f: 0.3, fn: (t) => ({ ...A.handOverMouth(0.8), lean: 0.05, headTilt: 0.1 + Math.sin(t * 20) * (t > 44 ? 0.02 : 0) }) },
    { a: 54.3, b: 56, f: 0.2, fn: (t) => ({ ...A.laugh(t, 1), ...A.handOverMouth(0) }) },
  ],
  emo: [
    { t: SCENE2, e: "deadpan", k: 0.8 }, { t: 36.1, e: "shock", k: 1, d: 0.1 }, { t: 37.4, e: "puzzled", k: 1, d: 0.4 }, { t: 38.3, e: "hide", k: 0.7, d: 0.3 },
    { t: 43.4, e: "giggleShy", k: 0.7, d: 0.5 }, { t: 49.5, e: "deadpan", k: 0.8, d: 0.5 }, { t: 54.4, e: "laugh", k: 1, d: 0.2 },
  ],
});

// --- street extras (they live in the scene, react to the story)
add({
  id: "E1", spec: CAST.e1, scene: "street", x: (t) => K([[0, -1150, "l"], [8.9, -420, "o"], [9.4, -420], [22.8, -420], [29.2, -150, "s"], [30.0, -150], [31.5, 400, "l"]], t),
  dir: () => 1, baseY: -50, sc: 0.92, depth: 2, seed: 7, vis: [0, SCENE2], gait: () => "walk",
  extraBlinks: [9.0, 13.0, 22.0],
  segs: [
    { a: 9.0, b: 14.5, f: 0.2, fn: (t) => ({ ...A.handOverMouth(1), lean: -0.1, hx: Math.sin(t * 28) * 1.5 }) },
    { a: 14.5, b: 17.8, f: 0.3, fn: (t) => ({ afS: 0.2, anS: 0.3, headTilt: Math.sin(t * 6) * 0.1, lean: -0.04 }) },
    { a: 22.0, b: 24.0, f: 0.3, fn: () => A.facepalm(0.9) },
  ],
  emo: [
    { t: 0, e: "relax", k: 1 }, { t: 8.9, e: "shock", k: 1 }, { t: 12.0, e: "fear", k: 0.7 }, { t: 14.5, e: "disgust", k: 0.5, d: 0.5 }, { t: 18.0, e: "shock", k: 0.6 }, { t: 22.3, e: "shame", k: 0.8 },
    { t: 26.0, e: "puzzled", k: 0.7 }, { t: 29.6, e: "fear", k: 1 },
  ],
});
add({
  id: "E2", spec: CAST.e2, scene: "street", x: (t) => K([[0, 1500, "l"], [9.0, 640, "o"], [9.6, 640], [29.0, 640], [30.2, 700]], t),
  dir: () => -1, baseY: -215, sc: 0.78, depth: 1, seed: 8, vis: [0, SCENE2], gait: () => "walk",
  extraBlinks: [9.3, 12.8],
  segs: [
    { a: 9.2, b: 13, f: 0.2, fn: () => ({ ...A.shock(0.8) }) },
    { a: 13, b: 17.7, f: 0.4, fn: (t) => ({ ...A.laugh(t, 0.6) }) },
    { a: 22, b: 25, f: 0.3, fn: (t) => ({ headTilt: Math.sin(t * 2) * 0.08, anS: 0.9, anE: 1.4 }) },
  ],
  emo: [
    { t: 0, e: "relax", k: 1 }, { t: 9.1, e: "shock", k: 1 }, { t: 13, e: "laugh", k: 0.8, d: 0.5 }, { t: 18.0, e: "giggleShy", k: 0.7 }, { t: 23, e: "puzzled", k: 1 }, { t: 29.2, e: "fear", k: 1 },
  ],
});
const bystander = (id: string, spec: CharSpec, px: number, tPass: number, dirN: number, seed: number) =>
  add({
    id, spec, scene: "street",
    x: (t) => px + (t > tPass - 0.5 ? -26 * sstep(tPass - 0.5, tPass + 0.2, t) : 0),
    dir: () => dirN, baseY: -40, sc: 0.95, depth: 3, seed, vis: [26, SCENE2], gait: () => "walk",
    segs: [
      { a: tPass - 0.9, b: tPass + 0.6, f: 0.15, fn: (t) => ({ ...A.handsUp(0.8, t), lean: -0.2, lift: Math.max(0, 40 * Math.sin(clamp((t - (tPass - 0.5)) / 0.7, 0, 1) * Math.PI)), fny: -20, ffy: -26 }) },
    ],
    emo: [{ t: 0, e: "relax", k: 1 }, { t: tPass - 0.9, e: "shock", k: 1, d: 0.15 }, { t: tPass + 0.7, e: "puzzled", k: 0.8 }],
  });
bystander("E3", CAST.e3, -1350, 31.9, 1, 9);
bystander("E4", CAST.e4, -2300, 33.0, -1, 10);

export const ACTORS = actors;
const byId = (id: string) => actors.find((a) => a.id === id)!;

// ================= pose / face evaluation =================
interface Eval {
  pose: Pose;
  x: number;
  speed: number;
  gaitRun: boolean;
}
function evalActor(a: Actor, t: number): Eval {
  const x = a.x(t);
  const sp = Math.abs(a.x(t + 0.02) - a.x(t - 0.02)) / 0.04;
  const sc = a.spec.scale;
  const gn = a.gait ? a.gait(t) : sp > 330 ? "run" : "walk";
  const g = GAITS[gn];
  const loco = locomotion(phaseAt(a, t), g, sp / sc);
  const idle = idlePose(t, a.seed);
  let pose = mixPose(idle, loco, sstep(8, 60, sp));
  pose.turn = idle.turn;
  if (a.sit) {
    const s = a.sit(t);
    if (s > 0.001) pose = mixPose(pose, A.sit(), s);
  }
  if (a.segs) {
    for (const s of a.segs) {
      if (t < s.a || t > s.b) continue;
      const f = s.f ?? 0.2;
      const w = sstep(s.a, s.a + f, t) * (1 - sstep(s.b - f, s.b, t));
      if (w > 0.001) pose = mixPose(pose, s.fn(t), w);
    }
  }
  if (a.flips) {
    let d = 9;
    for (const f of a.flips) d = Math.min(d, Math.abs(t - f));
    pose.turn *= sstep(0, 0.16, d) * 0.7 + 0.3;
  }
  return { pose, x, speed: sp, gaitRun: gn === "run" || gn === "panic" };
}

function faceFor(a: Actor, t: number): Face {
  const f = faceAt(a.emo, t);
  const sd = a.seed;
  f.bfR += Math.sin(t * 0.7 + sd) * 0.05; // asymmetry: brows never mirror
  f.bnR += Math.sin(t * 0.9 + sd * 2) * 0.03;
  f.smirk += Math.sin(t * 0.4 + sd) * 0.08;
  if (a.fx) a.fx(t, f);
  // lip sync
  if (a.who) {
    for (const ln of LINES) {
      if (ln.who !== a.who || t < ln.t0 - 0.05 || t > ln.t1 + 0.1) continue;
      const v = visemeAt(tokenize(ln.text, ln.t0, ln.t1), t);
      const shout = f.flush > 0.4 ? 1.25 : 1;
      f.open = Math.max(f.open * 0.5, v.open * shout);
      f.wide = f.wide * 0.4 + v.wide;
      if (f.flush > 0.4 || f.smile > 0.7) f.teeth = Math.max(f.teeth, v.open > 0.2 ? 0.8 : 0.5);
    }
  }
  const b = blinkAmount(a.blinks, t);
  f.lidN *= 1 - 0.97 * b;
  f.lidF *= 1 - 0.97 * b;
  f.shine = f.shine * (1 - 0.3 * b);
  return f;
}

// ================= props =================
const DROP_T = 7.97;
const dropMomos = [0, 1, 2].map((i) => ({ vx: 30 + i * 45, vy: -380 - i * 90, rot: i * 2.1 }));

function heldDraw(ctx: C2, which: string | undefined, x: number, y: number, ang: number, t: number) {
  if (!which) return;
  const [name, arg] = which.split(":");
  if (name === "plate") plateDraw(ctx, x + 6, y - 6, 0, Number(arg) || 3, t);
  else if (name === "momo") momoDraw(ctx, x + 6, y - 5, 15, 0.4, Number(arg) || 0);
  else if (name === "hair") hairStrand(ctx, x + 2, y + 8, t, 115, 1);
  else if (name === "news") {
    ctx.save();
    ctx.translate(x + 20, y - 40);
    ctx.rotate(-0.1);
    ctx.beginPath();
    ctx.roundRect(-8, -64, 130, 128, 4);
    shape(ctx, "#f4f1e8", 4);
    ctx.fillStyle = "#555";
    for (let i = 0; i < 8; i++) ctx.fillRect(2 + (i % 2) * 2, -48 + i * 13, 100 - (i % 3) * 14, 5);
    ctx.fillStyle = "#222";
    ctx.fillRect(2, -58, 104, 10);
    ctx.restore();
  }
  void ang;
}

function headPropDraw(ctx: C2, name: string, t: number, seed: number) {
  if (name === "dogears") {
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 52, -54);
      ctx.rotate(s * (0.5 + Math.sin(t * 6 + s) * 0.08));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 40, -6, s * 28, 54);
      ctx.quadraticCurveTo(-s * 4, 30, 0, 0);
      shape(ctx, "#8b5a3c", 4.5);
      ctx.restore();
    }
  } else if (name === "wig") {
    ctx.save();
    ctx.translate(-4, -66);
    ctx.rotate(Math.sin(t * 2 + seed) * 0.02);
    ctx.beginPath();
    ctx.moveTo(-70, 20);
    ctx.bezierCurveTo(-110, -70, -30, -112, 20, -96);
    ctx.bezierCurveTo(90, -100, 112, -20, 74, 22);
    ctx.quadraticCurveTo(40, -14, 0, -2);
    ctx.quadraticCurveTo(-40, -20, -70, 20);
    ctx.closePath();
    shape(ctx, "#ff6fb5", 5);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#d44a8e";
    ctx.fillRect(30, -120, 100, 160);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-24, -50, 40, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
  }
}

function drawActor(ctx: C2, a: Actor, t: number) {
  if (a.vis && (t < a.vis[0] || t > a.vis[1])) return;
  const e = evalActor(a, t);
  const prev = evalActor(a, t - 0.05);
  const dir = a.dir(t);
  const sc = a.spec.scale;
  const hxw = e.x + e.pose.hx * sc * dir;
  const hxp = prev.x + prev.pose.hx * sc * dir;
  const vxl = ((hxw - hxp) / 0.05) * dir / sc;
  const vyl = (e.pose.hy - prev.pose.hy) / 0.05;
  const lag = { x: clamp(-vxl * 0.05, -26, 26), y: clamp(-vyl * 0.035, -14, 14) };
  const face = faceFor(a, t);
  const enter = a.enter ? a.enter(t) : 0;
  const held = a.held ? a.held(t) : {};
  const gy = a.baseY ?? 0;
  ctx.save();
  ctx.translate(e.x, gy);
  if (enter > 0) {
    ctx.translate(0, -14 * enter);
    ctx.scale(1 - 0.18 * enter, 1 - 0.18 * enter);
  }
  const inShop = a.scene === "shop" || t >= SCENE2;
  const dark = inShop ? 0.06 + 0.14 * sstep(-200, 800, e.x) : enter * 0.6;
  const joints = drawCharacter(ctx, a.spec, e.pose, face, {
    dir, time: t, lag, speed: e.speed, seed: a.seed, alpha: 1 - enter * 0.9, dark,
    held: (c, side, x, y, ang) => heldDraw(c, side === "N" ? held.N : held.F, x, y, ang, t),
  });
  const hp = a.headProp ? a.headProp(t) : null;
  if (hp) {
    ctx.save();
    ctx.scale(sc * dir, sc);
    ctx.translate(joints.head.x, joints.head.y);
    ctx.rotate(e.pose.headTilt + e.pose.lean * 0.6);
    headPropDraw(ctx, hp, t, a.seed);
    ctx.restore();
  }
  ctx.restore();
  // dust puffs from running feet
  if (e.speed > 400 && t < SCENE2) {
    for (let i = 0; i < 7; i++) {
      const age = frac(t * 4.5 + i / 7 + a.seed * 0.1);
      const tp = t - age * 0.3;
      const px = a.x(tp) - dir * 20;
      ctx.fillStyle = `rgba(245,225,190,${0.55 * (1 - age)})`;
      ctx.beginPath();
      ctx.arc(px, gy - 6 - age * 26, 8 + age * 30, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ================= camera =================
const PTS: number[] = [...HITS, 8.05, 35.95];
function shakeAt(t: number) {
  let sx = 0;
  let sy = 0;
  for (const h of PTS) {
    const d = t - h;
    if (d < 0 || d > 0.6) continue;
    const amp = (HITS.includes(h) ? 14 : 22) * Math.exp(-d * 8);
    sx += Math.sin(d * 90) * amp;
    sy += Math.cos(d * 77) * amp * 0.7;
  }
  return { sx, sy };
}

export function cameraAt(t: number): Cam {
  const sh = shakeAt(t);
  let x: number;
  let y: number;
  let z: number;
  if (t < SCENE2) {
    const fight = (Cx(t) + Sxt(t)) / 2 + 10;
    x = K([[0, -260], [2.6, -60], [4.2, 70], [7.4, 40], [8.4, -60], [9.4, fight - 20]], t);
    if (t >= 9.4 && t < 22.5) x = fight;
    else if (t >= 22.5 && t < 29.8) x = K([[22.5, fight], [24, 150], [27.8, 120], [29.8, 60]], t);
    else if (t >= 29.8) x = lerp(60, Cx(t) - 150, sstep(29.8, 31.2, t));
    z = K([[0, 0.78], [3.0, 0.86], [4.4, 0.95], [7.0, 0.98], [7.45, 1.4, "o"], [8.5, 1.05], [9.3, 1.0], [12.0, 1.0], [15.6, 1.28], [17.9, 1.1], [21.0, 1.0], [22.3, 1.2], [24.2, 1.05], [27.6, 0.95], [29.5, 0.85], [31.0, 0.7], [35.6, 0.7]], t);
    y = K([[0, -330], [7.0, -340], [7.45, -400], [8.5, -340], [12.2, -350], [15.4, -390], [18, -350], [22.2, -280], [24, -340], [29.5, -330], [31, -300]], t);
  } else {
    x = K([[36, 120], [38, 110], [43, 80], [49, 40], [52.5, 70], [56, 80]], t);
    z = K([[36, 0.8], [37.6, 0.86], [40.5, 0.9], [43, 1.0], [46, 1.06], [49.5, 1.15], [53.5, 1.3], [54.6, 1.15], [56, 1.15]], t);
    y = K([[36, -340], [43, -350], [50, -400], [53.5, -420], [56, -380]], t);
  }
  // gentle handheld breathing drift (never constant shaky cam)
  return { x: x + Math.sin(t * 0.7) * 3, y: y + Math.cos(t * 0.6) * 2, zoom: z, shakeX: sh.sx, shakeY: sh.sy };
}

// ================= FX & scene render =================
const ONO = ["ধুম!", "ঠাস!", "দুম!", "ধপ!", "ঢিশুম!"];
function drawHitFx(ctx: C2, t: number) {
  HITS.forEach((h, i) => {
    const d = t - h;
    if (d < 0 || d > 0.7) return;
    const sx = Sxt(h) - 36;
    const sy = -395;
    const k = clamp(d / 0.3, 0, 1);
    if (d < 0.32) {
      star(ctx, sx, sy, 38 + k * 90, 20 + k * 36, 9, d * 4, "#fff176", 6);
      star(ctx, sx, sy, 20 + k * 40, 10 + k * 18, 8, -d * 3, "#ff5252", 4);
      ctx.strokeStyle = "#fffbe0";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      for (let j = 0; j < 10; j++) {
        const an = (j / 10) * Math.PI * 2 + i;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(an) * (60 + k * 90), sy + Math.sin(an) * (60 + k * 90));
        ctx.lineTo(sx + Math.cos(an) * (110 + k * 130), sy + Math.sin(an) * (110 + k * 130));
        ctx.stroke();
      }
    }
    // comic sound word
    ctx.save();
    ctx.translate(sx + 20, sy - 120 - d * 130);
    ctx.rotate(-0.15 + (i % 3) * 0.1);
    const s = 0.7 + Math.min(1, d * 8) * 0.5;
    ctx.scale(s, s);
    ctx.globalAlpha = 1 - sstep(0.4, 0.7, d);
    ctx.font = `800 82px ${FONT}`;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = 16;
    ctx.strokeStyle = OUT;
    ctx.strokeText(ONO[i % ONO.length], 0, 0);
    ctx.fillStyle = "#ffeb3b";
    ctx.fillText(ONO[i % ONO.length], 0, 0);
    ctx.restore();
    // ground dust burst
    if (d < 0.5) {
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = `rgba(240,220,190,${0.6 * (1 - d * 2)})`;
        ctx.beginPath();
        ctx.arc(Sxt(h) - 10 + (j - 2.5) * 22 * (0.5 + d * 3), -10 - d * 40, 10 + d * 24, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  // woof bubble when the shopkeeper becomes "a dog"
  if (t > 22.0 && t < 23.4) {
    const sx = Sxt(t) - 20;
    const k = sstep(22.0, 22.25, t) * (1 - sstep(23.1, 23.4, t));
    ctx.save();
    ctx.translate(sx - 100, -400 - Math.sin(t * 8) * 6);
    ctx.scale(k, k);
    ctx.beginPath();
    ctx.ellipse(0, 0, 100, 56, 0, 0, Math.PI * 2);
    shape(ctx, "#ffffff", 5);
    ctx.fillStyle = OUT;
    ctx.font = `800 52px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("ঘেউ!", 0, 18);
    ctx.restore();
    // dizzy stars
    for (let i = 0; i < 4; i++) {
      const an = t * 5 + (i * Math.PI) / 2;
      star(ctx, sx + 40 + Math.cos(an) * 60, -330 + Math.sin(an) * 18, 14, 6, 5, t * 4, "#ffe14d", 3);
    }
  }
  if (t > 12.4 && t < 12.8) {
    // sweat/shock marks around shopkeeper
  }
}

const TRAFFIC = [
  { x0: -2000, v: 120, dir: 1, col: 0, lane: -118 },
  { x0: 1800, v: 150, dir: -1, col: 1, lane: -160 },
  { x0: -3200, v: 170, dir: 1, col: 2, lane: -122 },
  { x0: 600, v: 130, dir: -1, col: 0, lane: -165 },
];
const RIDER_FACE = baseFace();
function drawTraffic(ctx: C2, t: number) {
  const P = 7000;
  for (const r of TRAFFIC) {
    const x = ((((r.x0 + r.dir * r.v * t + 4200) % P) + P) % P) - 4200;
    rickshaw(ctx, x, r.lane, r.dir, t, r.col, (c, pedal) => {
      const p = basePose();
      p.hx = 0; p.hy = -128; p.lean = 0.18; p.turn = 0.7;
      p.fnx = 40 + Math.cos(pedal) * 28; p.fny = -58 + Math.sin(pedal) * 22; p.fna = 0.2;
      p.ffx = 40 + Math.cos(pedal + Math.PI) * 28; p.ffy = -58 + Math.sin(pedal + Math.PI) * 22; p.ffa = 0.2;
      p.ikN = 1; p.ikNx = 70; p.ikNy = 38; p.ikF = 1; p.ikFx = 60; p.ikFy = 40;
      drawCharacter(c, CAST.rider, p, RIDER_FACE, { dir: -1, time: t, lag: { x: -6, y: 0 }, speed: 200, noShadow: true, seed: 11 });
    });
    // bell
    if (frac(t / 7 + r.col * 0.3) < 0.04) {
      ctx.fillStyle = "#fff";
      ctx.font = `800 44px ${FONT}`;
      ctx.fillText("টিং টিং!", x, r.lane - 330);
    }
  }
}

const SCARE_EVENTS = [8.05, 9.55, 12.5, 18.3, 21.4];
const scareFn = (t: number) => {
  let last = -1;
  for (const e of SCARE_EVENTS) if (e <= t) last = e;
  if (last < 0 || t - last > 5) return -1;
  return t - last + 0.001;
};

function renderStreet(ctx: C2, t: number) {
  const cam = cameraAt(t);
  drawSky(ctx, t, cam);
  drawStreetBack(ctx, t, cam, scareFn);
  drawGround(ctx, t, cam);
  layer(ctx, cam, 1, () => {
    drawWigFacade(ctx, FACADE_X, t);
    drawTraffic(ctx, t);
    let cs = 0;
    for (const h of CART_HITS) cs = Math.max(cs, pulse(t, h, 0.04, 0.4));
    drawCart(ctx, t, 330, cs, 0);
    // props that persist: stool + fallen plate and momos
    drawStool(ctx, -178, t, 8.05);
    if (t >= DROP_T) {
      const d = ballistic(t, DROP_T, -118, -170, 70, -160, 0.35, -8);
      ctx.save();
      ctx.translate(d.x, d.y);
      plateDraw(ctx, 0, 0, d.rest ? 0.05 : (t - DROP_T) * 6, 0, t);
      ctx.restore();
      dropMomos.forEach((m, i) => {
        const b = ballistic(t, DROP_T, -130 + i * 14, -176, m.vx, m.vy, 0.4, -14);
        const rotA = m.rot + (b.rest ? 0 : (t - DROP_T) * 8) + (b.rest ? 0 : 0);
        ctx.fillStyle = "rgba(40,20,60,0.22)";
        ctx.beginPath();
        ctx.ellipse(b.x + 8, -2, 18, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        momoDraw(ctx, b.x, b.y - 4, 15, rotA, 0);
      });
    }
    const list = actors.filter((a) => a.scene === "street").sort((p, q) => p.depth - q.depth);
    for (const a of list) drawActor(ctx, a, t);
    drawHitFx(ctx, t);
  });
  drawStreetForeground(ctx, t, cam);
  if (t > 30 && t < 35.9) speedLines(ctx, W, H, t, -1, 0.7 * sstep(30, 31, t));
  // warm afternoon grade (one sun: low, warm, upper-left)
  ctx.fillStyle = "rgba(255,176,70,0.07)";
  ctx.fillRect(0, 0, W, H);
}

function renderShop(ctx: C2, t: number) {
  const cam = cameraAt(t);
  const bump = t > 54.3 ? 0 : t > 36 ? t - 36 : 0;
  drawShopInterior(ctx, t, cam, 40 > t && t > 36 ? 0 : bump * 0.001);
  drawShopDoorAndFan(ctx, t, cam, 35.95, 36.05);
  layer(ctx, cam, 1, () => {
    // wig pile front lip is part of interior; characters on top
    const list = actors.filter((a) => a.scene === "shop" || a.id === "C" || ["S", "G1", "G2", "G3"].includes(a.id)).sort((p, q) => p.depth - q.depth);
    for (const a of list) {
      if (a.scene === "street" && t < SCENE2) continue;
      drawInterior(ctx, a, t);
    }
    // fallen wig after the final head-pat (gravity + bounce)
    if (t >= 54.3) {
      const b = ballistic(t, 54.3, -60, -360, -90, -420, 0.35, -6);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rest ? 0.2 : (t - 54.3) * 9);
      wigHead(ctx, 0, 0, 3, 0.7, t);
      ctx.restore();
    }
  });
  drawLightShaft(ctx, t, cam);
  ctx.fillStyle = "rgba(255,200,120,0.05)";
  ctx.fillRect(0, 0, W, H);
}
function drawInterior(ctx: C2, a: Actor, t: number) {
  const saveVis = a.vis;
  if (a.scene === "street") a.vis = [SCENE2 - 0.01, DURATION];
  const keepEnter = a.enter;
  if (a.scene === "street") a.enter = undefined;
  drawActor(ctx, a, t);
  a.vis = saveVis;
  a.enter = keepEnter;
}

// ================= public render =================
export interface RenderOpts {
  subs: boolean;
}
export function renderEpisode(ctx: C2, t: number, opts: RenderOpts) {
  ctx.save();
  if (t < SCENE2) renderStreet(ctx, t);
  else renderShop(ctx, t);
  // quick whip flash on the cut into the wig shop
  const cut = Math.abs(t - SCENE2);
  if (cut < 0.12) {
    ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - cut / 0.12)})`;
    ctx.fillRect(0, 0, W, H);
  }
  vignette(ctx);
  if (opts.subs) drawSubtitle(ctx, t);
  // open / close transitions
  if (t < 0.45) {
    ctx.fillStyle = `rgba(20,12,30,${1 - t / 0.45})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (t > 55.0) {
    const k = sstep(55.0, 55.9, t);
    ctx.fillStyle = "#150d1e";
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.arc(W / 2, H * 0.48, lerp(1400, 0, k), 0, Math.PI * 2, true);
    ctx.fill("evenodd");
    if (k > 0.2) {
      ctx.globalAlpha = sstep(0.2, 0.6, k);
      ctx.fillStyle = "#ffe14d";
      ctx.font = `800 120px ${FONT}`;
      ctx.textAlign = "center";
      ctx.lineWidth = 18;
      ctx.lineJoin = "round";
      ctx.strokeStyle = OUT;
      ctx.strokeText("সমাপ্ত", W / 2, H * 0.5);
      ctx.fillText("সমাপ্ত", W / 2, H * 0.5);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

let vig: CanvasGradient | null = null;
function vignette(ctx: C2) {
  const g = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.42, W / 2, H * 0.5, H * 0.78);
  g.addColorStop(0, "rgba(30,10,50,0)");
  g.addColorStop(1, "rgba(30,10,50,0.28)");
  vig = g;
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

// ================= subtitles =================
export function currentLine(t: number): Line | null {
  for (const l of LINES) if (t >= l.t0 - 0.15 && t <= l.t1 + 0.6) return l;
  return null;
}
const WHO_TAG: Record<string, [string, string]> = { N: ["গল্পকার", "#8e6cf0"], C: ["রাজু", "#2fb4b8"], S: ["মামু", "#e86a4a"] };
function drawSubtitle(ctx: C2, t: number) {
  const ln = currentLine(t);
  if (!ln) return;
  const a = sstep(ln.t0 - 0.15, ln.t0 + 0.05, t) * (1 - sstep(ln.t1 + 0.3, ln.t1 + 0.6, t));
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `800 58px ${FONT}`;
  ctx.textAlign = "left";
  ctx.lineJoin = "round";
  // tokenise into words with highlight
  const words: { w: string; hi: boolean }[] = [];
  let hi = false;
  let cur = "";
  const push = () => {
    if (cur) words.push({ w: cur, hi });
    cur = "";
  };
  for (const ch of ln.text) {
    if (ch === "{") { push(); hi = true; }
    else if (ch === "}") { push(); hi = false; }
    else if (ch === " ") { push(); }
    else cur += ch;
  }
  push();
  const maxW = 930;
  const sp = ctx.measureText(" ").width + 4;
  const lines: { w: string; hi: boolean; x: number }[][] = [[]];
  let lw = 0;
  for (const wd of words) {
    const m = ctx.measureText(wd.w).width;
    if (lw + m > maxW && lines[lines.length - 1].length) {
      lines.push([]);
      lw = 0;
    }
    lines[lines.length - 1].push({ ...wd, x: lw });
    lw += m + sp;
  }
  const lh = 80;
  const baseY = 1690 - (lines.length - 1) * 20;
  // speaker chip
  const tag = WHO_TAG[ln.who];
  ctx.font = `800 36px ${FONT}`;
  const tw = ctx.measureText(tag[0]).width + 44;
  ctx.fillStyle = tag[1];
  ctx.beginPath();
  ctx.roundRect(W / 2 - tw / 2, baseY - 112, tw, 52, 26);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText(tag[0], W / 2, baseY - 74);
  ctx.textAlign = "left";
  ctx.font = `800 58px ${FONT}`;
  lines.forEach((row, i) => {
    const last = row[row.length - 1];
    const rw = last ? last.x + ctx.measureText(last.w).width : 0;
    const ox = (W - rw) / 2;
    for (const wd of row) {
      ctx.lineWidth = 15;
      ctx.strokeStyle = "#120a1c";
      ctx.strokeText(wd.w, ox + wd.x, baseY + i * lh);
      ctx.fillStyle = wd.hi ? "#ffe14d" : "#ffffff";
      ctx.fillText(wd.w, ox + wd.x, baseY + i * lh);
    }
  });
  ctx.restore();
}

// ================= audio event feed =================
export interface AEvent {
  t: number;
  kind: string;
  v?: number;
  who?: string;
  shape?: string;
  dur?: number;
}
const SFX: AEvent[] = [
  { t: 1.9, kind: "bell" }, { t: 3.2, kind: "thud", v: 0.5 }, { t: 4.9, kind: "clink" },
  { t: 5.45, kind: "chew" }, { t: 5.75, kind: "chew" }, { t: 6.05, kind: "chew" }, { t: 6.8, kind: "pull" }, { t: 7.25, kind: "sting" },
  { t: 7.97, kind: "clatter" }, { t: 8.45, kind: "stool" }, { t: 8.75, kind: "whoosh" },
  ...HITS.map((h) => ({ t: h, kind: "punch", v: 0.9 })),
  ...HITS.map((h) => ({ t: h - 0.22, kind: "whoosh", v: 0.5 })),
  { t: 14.6, kind: "bell" }, { t: 22.1, kind: "bonk" }, { t: 22.3, kind: "woof" }, { t: 26.2, kind: "gasp" },
  { t: 28.3, kind: "gulp" }, { t: 29.9, kind: "whoosh", v: 1 }, { t: 35.2, kind: "doorKick" }, { t: 35.95, kind: "slam" },
  { t: 36.1, kind: "gasp" }, { t: 40.4, kind: "giggle" }, { t: 41.0, kind: "giggle" }, { t: 47.0, kind: "whoosh", v: 0.4 },
  { t: 54.35, kind: "pop" }, { t: 54.5, kind: "laugh" }, { t: 55.0, kind: "laugh" }, { t: 55.9, kind: "tada" },
];
const STEPPERS = ["C", "S", "G1", "G2", "G3"];
export function audioEvents(from: number, to: number): AEvent[] {
  const out: AEvent[] = [];
  for (const e of SFX) if (e.t >= from && e.t < to) out.push(e);
  // footsteps tied to real foot plants
  for (const id of STEPPERS) {
    const a = byId(id);
    for (let i = Math.floor(from * TABLE_HZ); i < Math.ceil(to * TABLE_HZ); i++) {
      const t = i / TABLE_HZ;
      if (t < from || t >= to || (a.vis && (t < a.vis[0] || t > a.vis[1]))) continue;
      if (Math.floor(a.table[i + 1] * 2) > Math.floor(a.table[i] * 2)) {
        const sp = Math.abs(a.x(t + 0.02) - a.x(t - 0.02)) / 0.04;
        if (sp > 40) out.push({ t, kind: "step", v: clamp(sp / 600, 0.25, 1) });
      }
    }
  }
  // lip-synced voices
  for (const ln of LINES) {
    if (ln.t1 < from || ln.t0 > to) continue;
    for (const tk of tokenize(ln.text, ln.t0, ln.t1)) {
      if (tk.t0 >= from && tk.t0 < to && (tk.shape === "AA" || tk.shape === "EE" || tk.shape === "OO" || tk.shape === "MID")) {
        out.push({ t: tk.t0, kind: "blip", who: ln.who, shape: tk.shape, dur: tk.t1 - tk.t0 });
      }
    }
  }
  return out;
}

export { BEATS, LINES, DURATION, SCENE2, byId, evalActor, faceFor, drawActor, HY };

// ================= movement test reel =================
export const TEST_DURATION = 27.5;
export const TEST_CAPTIONS: { a: number; b: number; text: string; sub: string }[] = [
  { a: 0, b: 3.5, text: "WALK", sub: "arm swing · heel-to-toe · planted feet" },
  { a: 3.5, b: 7, text: "RUN", sub: "lean · airborne strides · scarf streams · dust" },
  { a: 7, b: 9, text: "STOP", sub: "weight settles, breathing idle, blink" },
  { a: 9, b: 12, text: "ANGRY STOMP", sub: "short heavy steps · fists · glare" },
  { a: 12, b: 15, text: "SNEAKY TIPTOE", sub: "low hips · quiet steps · darting eyes" },
  { a: 15, b: 18, text: "SAD WALK", sub: "slow · head down · arms dead" },
  { a: 18, b: 21.2, text: "JUMP", sub: "crouch → stretch → tuck → landing squash" },
  { a: 21.2, b: 24, text: "PUNCH COMBO", sub: "wind-up → impact → recoil → recovery" },
  { a: 24, b: 27.5, text: "DANCE", sub: "full-body on the beat · secondary hair/scarf motion" },
];
const testActor = buildActor({
  id: "T", spec: CAST.raju, scene: "street", depth: 5, seed: 21,
  x: (t) => K([[0, -600, "l"], [3.5, 100, "l"], [7, 2300, "l"], [7.001, 2300, "o"], [8.6, 2420], [9, 2420, "l"], [12, 2870, "l"], [15, 3220, "l"], [18, 3670]], t),
  dir: () => 1,
  gait: (t) => (t < 3.5 ? "walk" : t < 7 ? "run" : t < 9 ? "walk" : t < 12 ? "stomp" : t < 15 ? "sneak" : t < 18 ? "sad" : "walk"),
  segs: [
    { a: 18.2, b: 21.2, f: 0.04, fn: (t) => A.jump(frac((t - 18.2) / 1.0)).p },
    { a: 21.4, b: 24, f: 0.05, fn: (t) => { const k = (t - 21.4) / 0.9; const u = frac(k); return Math.floor(k) % 2 ? swapArms(A.punch(u)) : A.punch(u); } },
    { a: 24.2, b: 27.5, f: 0.2, fn: (t) => A.dance(t, 2) },
  ],
  emo: [
    { t: 0, e: "happy", k: 0.8 }, { t: 3.5, e: "grin", k: 1 }, { t: 7, e: "relax" }, { t: 9, e: "anger", k: 0.9 }, { t: 12, e: "hide", k: 1 },
    { t: 15, e: "sad", k: 0.9 }, { t: 18, e: "laugh", k: 0.7 }, { t: 21.2, e: "rage", k: 0.8 }, { t: 24, e: "happy", k: 1 },
  ],
});
export function renderTest(ctx: C2, t: number) {
  const ex = testActor.x(t);
  const cam: Cam = { x: ex + 130, y: -330, zoom: t >= 3.5 && t < 7 ? 0.72 : 0.9 };
  drawSky(ctx, t, cam);
  drawStreetBack(ctx, t, cam, () => -1);
  drawGround(ctx, t, cam);
  layer(ctx, cam, 1, () => {
    drawTraffic(ctx, t);
    drawActor(ctx, testActor, t);
  });
  drawStreetForeground(ctx, t, cam);
  const cap = TEST_CAPTIONS.find((c) => t >= c.a && t < c.b);
  if (cap) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.font = `800 96px ${FONT}`;
    ctx.lineWidth = 18;
    ctx.strokeStyle = OUT;
    ctx.strokeText(cap.text, W / 2, 1640);
    ctx.fillStyle = "#ffe14d";
    ctx.fillText(cap.text, W / 2, 1640);
    ctx.font = `800 30px ${FONT}`;
    ctx.lineWidth = 8;
    ctx.strokeText(cap.sub, W / 2, 1710);
    ctx.fillStyle = "#fff";
    ctx.fillText(cap.sub, W / 2, 1710);
    ctx.restore();
  }
  vignette(ctx);
}
export { testActor };
