// Actor = design + pose track + face track + lip-sync tracks. Everything is a pure function of time (deterministic, scrubbable).
import { Ease, Key, clamp, ease, fract, lerp, rnd, track, wob, q24, sm } from "./util";
import { Design, Look, Pose } from "./types";
import { Face, FACE0, emo, mixFace } from "./face";
import { GAIT, POSE0, drawCharacter, makeExtra } from "./character";
import { TalkTrack, visemeAt } from "./lipsync";
import { Ctx } from "./util";

export interface Actor {
  design: Design;
  seed: number;
  pose: (t: number) => Pose;
  face: (t: number) => Face;
  talk: TalkTrack[];
  extraBlinks: number[];
  vis?: (t: number) => number;
  noShadow?: boolean;
  transform?: (c: Ctx, t: number) => void;
}

// ───── pose keyframes ─────
export interface KF {
  t: number;
  e?: Ease;
  v: Partial<Pose>;
}
type NumKey = Exclude<keyof Pose, "gmode" | "nhk" | "fhk" | "nprop" | "fprop">;
const STR_KEYS = ["gmode", "nhk", "fhk", "nprop", "fprop"] as const;
const NUM_KEYS = (Object.keys(POSE0) as (keyof Pose)[]).filter((k) => typeof POSE0[k] === "number") as NumKey[];

export function poseTrack(base: Partial<Pose>, kfs: KF[], post?: (p: Pose, t: number) => void): (t: number) => Pose {
  const B: Pose = { ...POSE0, ...base };
  const fns: Partial<Record<NumKey, (t: number) => number>> = {};
  for (const f of NUM_KEYS) {
    const ks: Key[] = [];
    for (const kf of kfs) if (kf.v[f] !== undefined) ks.push([kf.t, kf.v[f] as number, kf.e]);
    if (!ks.length) continue;
    ks.sort((a, b) => a[0] - b[0]);
    // hold the base value until just before the field's first keyframe (never drift from t=0)
    if (ks[0][0] > 0) ks.unshift([Math.max(0, ks[0][0] - 0.15), B[f] as number]);
    fns[f] = track(ks);
  }
  const strs: Record<string, { t: number; v: string }[]> = {};
  for (const f of STR_KEYS) {
    const arr: { t: number; v: string }[] = [];
    for (const kf of kfs) if (kf.v[f] !== undefined) arr.push({ t: kf.t, v: kf.v[f] as string });
    arr.sort((a, b) => a.t - b.t);
    strs[f] = arr;
  }
  const hasGw = fns.gw !== undefined;
  const hasPh = fns.gphase !== undefined;
  const evalAt = (t: number): Pose => {
    const P: Pose = { ...B };
    for (const f of NUM_KEYS) {
      const fn = fns[f];
      if (fn) (P as unknown as Record<string, number>)[f] = fn(t);
    }
    for (const f of STR_KEYS) {
      const arr = strs[f];
      let cur = B[f] as string;
      for (const s of arr) if (s.t <= t + 1e-6) cur = s.v;
      (P as unknown as Record<string, string>)[f] = cur;
    }
    return P;
  };
  return (t: number) => {
    const P = evalAt(t);
    const xf = fns.x;
    if (xf && !hasGw) {
      const v = Math.abs(xf(t + 0.14) - xf(t - 0.14)) / 0.28;
      P.gw = sm(clamp(v / 45));
    }
    if (!hasPh) P.gphase = (P.x * P.face) / GAIT[P.gmode].D;
    if (post) post(P, t);
    return P;
  };
}

// ───── face keyframes ─────
export interface FK {
  t: number;
  f: Face;
  e?: Ease;
}
export const E = (name: string, i = 0.7, over?: Partial<Face>): Face => ({ ...emo(name, i), ...(over ?? {}) });
export function faceTrack(kfs: FK[]): (t: number) => Face {
  const ks = [...kfs].sort((a, b) => a.t - b.t);
  return (t: number) => {
    if (t <= ks[0].t) return ks[0].f;
    const last = ks[ks.length - 1];
    if (t >= last.t) return last.f;
    let i = 0;
    while (i < ks.length - 2 && t > ks[i + 1].t) i++;
    const a = ks[i];
    const b = ks[i + 1];
    const k = (t - a.t) / (b.t - a.t);
    return mixFace(a.f, b.f, ease(b.e ?? "io", k));
  };
}

// ───── blinking: every 2–4 s, real 3-frame blink; extra blinks on emotional beats ─────
const blinkCache = new Map<number, number[]>();
function blinkTimes(seed: number): number[] {
  let a = blinkCache.get(seed);
  if (!a) {
    a = [];
    let t = 0.4 + rnd(seed * 3.1) * 1.6;
    while (t < 160) {
      a.push(t);
      t += 2 + rnd(seed * 7.7 + t) * 2;
    }
    blinkCache.set(seed, a);
  }
  return a;
}
const BLINK = [0.55, 1, 0.5];
export function blinkAt(seed: number, t: number, extra: number[]): number {
  const chk = (arr: number[]) => {
    for (let i = 0; i < arr.length; i++) {
      const u = (t - arr[i]) * 24;
      if (u >= 0 && u < 3) return BLINK[Math.floor(u)];
      if (arr[i] > t) break;
    }
    return 0;
  };
  return Math.max(chk(blinkTimes(seed)), extra.length ? chk([...extra].sort((a, b) => a - b)) : 0);
}

// ───── follow-through: hair / clothes lag behind the body ─────
function dragOf(a: Actor, t: number, cur: Pose) {
  const W = [0.045, 0.09, 0.14, 0.2];
  let ax = 0;
  let ay = 0;
  let ws = 0;
  W.forEach((dt, i) => {
    const p = a.pose(Math.max(0, t - dt));
    const w = 1 / (i + 1.4);
    ax += (p.x - cur.x) * w;
    ay += (p.y - p.air - (cur.y - cur.air) - (p.hipDrop - cur.hipDrop)) * w;
    ws += w;
  });
  return { dx: ax / ws, dy: ay / ws };
}

export function drawActor(ctx: Ctx, a: Actor, t0: number, L: Look, wind = 0) {
  const t = q24(t0);
  const alpha = a.vis ? a.vis(t) : 1;
  if (alpha <= 0.01) return;
  const P = a.pose(t);
  const F: Face = { ...a.face(t) };
  const { v, speaking } = visemeAt(a.talk, t);
  const d = a.design;
  // personal expression habits: asymmetric brows / leading mouth corner
  F.bLy += d.asym * 0.14 * (0.35 + Math.abs(F.bLy));
  F.bRy -= d.asym * 0.1 * (0.35 + Math.abs(F.bRy));
  F.mSL += d.asym * 0.1;
  F.mSR -= d.asym * 0.08;
  F.lx += wob(t * 1.4, a.seed) * 0.08;
  F.ly += wob(t * 1.1, a.seed + 2) * 0.06;
  if (speaking) P.idle *= 0.6;
  const dr = dragOf(a, t, P);
  const blink = blinkAt(a.seed, t, a.extraBlinks);
  if (a.transform) {
    ctx.save();
    a.transform(ctx, t);
  }
  drawCharacter(ctx, d, P, F, {
    L, t, v, speaking, blink, dragX: dr.dx + wind * 14, dragY: dr.dy, seed: a.seed, alpha: alpha < 1 ? alpha : undefined, noShadow: a.noShadow,
  });
  if (a.transform) ctx.restore();
}

// ───── crowd walker with story-driven reactions ─────
export interface WalkerOpts {
  x0: number;
  speed: number; // signed world speed
  y?: number;
  react?: { t: number; hold: number; kind: "gasp" | "laugh" | "duck" | "stare"; look: number };
  wrap?: { cx: (t: number) => number; span: number };
  design?: Design;
  gmode?: "walk" | "strut" | "sad" | "angry";
}
export function makeWalker(seed: number, o: WalkerOpts): Actor {
  const design = o.design ?? makeExtra(seed);
  const face = Math.sign(o.speed) || 1;
  const spd = Math.abs(o.speed);
  const mult = (t: number) => {
    if (!o.react) return 1;
    const r = o.react;
    if (t < r.t) return 1;
    if (t < r.t + 0.35) return 1 - sm((t - r.t) / 0.35);
    if (t < r.t + r.hold) return 0;
    if (t < r.t + r.hold + 0.5) return sm((t - r.t - r.hold) / 0.5);
    return 1;
  };
  const dist = (t: number) => {
    let s = 0;
    const n = Math.ceil(t * 24);
    for (let i = 0; i < n; i++) s += mult((i + 0.5) / 24) / 24;
    return s;
  };
  const posX = (t: number) => {
    const raw = o.x0 + face * spd * dist(t);
    if (!o.wrap) return raw;
    const c = o.wrap.cx(t);
    const sp = o.wrap.span;
    let m = (raw - c + sp / 2) % sp;
    if (m < 0) m += sp;
    return c + m - sp / 2;
  };
  const faceF = faceTrack([{ t: 0, f: E("normal", 0.3, { mSL: 0.08, mSR: 0.08 }) }]);
  const pose = (t: number): Pose => {
    const P: Pose = { ...POSE0 };
    P.x = posX(t);
    P.y = o.y ?? 0;
    P.face = face;
    P.yaw = 0.8;
    P.gmode = o.gmode ?? "walk";
    P.gw = clamp(mult(t)) * (spd > 5 ? 1 : 0);
    P.gphase = (P.x * face) / GAIT[P.gmode].D + seed * 0.37;
    P.idle = 1;
    P.fnx = rnd(seed + 5) * 10;
    P.ffx = -rnd(seed + 7) * 10;
    return P;
  };
  const talk: TalkTrack[] = [];
  const act: Actor = { design, seed, pose, face: faceF, talk, extraBlinks: [] };
  if (o.react) {
    const r = o.react;
    const base = pose;
    act.pose = (t) => {
      const P = base(t);
      const u = t - r.t;
      if (u >= 0 && u < r.hold + 0.5) {
        const k = sm(clamp(u / 0.18)) * (1 - sm(clamp((u - r.hold) / 0.5)));
        P.hyaw = r.look * 0.7 * k * (P.face > 0 ? 1 : -1) * 0 + (r.look - P.face * 0.8) * 0.35 * k;
        P.nod = -0.3 * k;
        if (r.kind === "gasp") {
          P.nhw = k;
          P.nhx = 16;
          P.nhy = -50;
          P.nhk = "open";
          P.fhw = k * 0.8;
          P.fhx = 6;
          P.fhy = -46;
          P.fhk = "open";
          P.squash = 1 + 0.02 * k;
          P.lean = -0.1 * k;
        } else if (r.kind === "laugh") {
          P.lean = -0.12 * k;
          P.hipDrop = 4 * k + Math.sin(u * 30) * 2 * k;
        } else if (r.kind === "duck") {
          P.hipDrop = 30 * k;
          P.lean = 0.25 * k;
          P.nhw = k;
          P.nhx = 20;
          P.nhy = -70;
          P.fhw = k;
          P.fhx = 10;
          P.fhy = -70;
          P.nhk = "open";
          P.fhk = "open";
        }
      }
      return P;
    };
    const kind = r.kind;
    act.face = (t) => {
      const u = t - r.t;
      const f0 = faceF(t);
      if (u < 0 || u > r.hold + 0.5) return f0;
      const k = sm(clamp(u / 0.15)) * (1 - sm(clamp((u - r.hold) / 0.5)));
      const target = kind === "laugh" ? E("laughing", 0.8) : kind === "stare" ? E("confused", 0.6) : E("shocked", 0.85);
      return mixFace(f0, { ...target, lx: clamp((r.look - posX(t)) / 400, -1, 1) * 0.8 }, k);
    };
    act.extraBlinks = [r.t + r.hold * 0.8];
  }
  void lerp;
  void fract;
  return act;
}

/** Foot-plant times (for synced footstep SFX) — one hit on every plant, none while standing still. */
export function footsteps(a: Actor, t0: number, t1: number, minGw = 0.6): number[] {
  const out: number[] = [];
  let prev = Math.floor(a.pose(t0).gphase * 2);
  for (let t = t0; t < t1; t += 1 / 48) {
    const P = a.pose(t);
    const cur = Math.floor(P.gphase * 2);
    if (cur !== prev && P.gw > minGw) out.push(t);
    prev = cur;
  }
  return out;
}

export const zeroFaceHold = FACE0;
