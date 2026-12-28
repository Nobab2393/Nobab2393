import { clamp, lerp, smooth, backOut, easeOut, noise1, TAU, hash } from "./math";
import {
  Design, PoseP, NUM_KEYS, basePose, idlePose, gaitPose, blendPose, buildSkeleton, drawCharacter, bodyToWorld, worldToBody,
  GAITS, GaitKind, GaitStyle, View, Skel, Reach,
} from "./character";
import { Face, FaceKey, faceAt, blinkTimes, blinkAmount, makeLip, lipAt, LipLine, microNoise } from "./face";
import { Ctx, INK } from "./draw";
import { drawWorld, SCENES, SceneId, camXform } from "./world";

export interface Seg { t0: number; t1: number; x0: number; x1: number; mode: "walk" | "run" | "sneak" | "slide"; ease?: "lin" | "io" | "in" | "out"; style?: GaitStyle }
export interface ClipKey { t: number; p: Partial<PoseP>; e?: "lin" | "smooth" | "back" | "snap" }
export interface Clip { t0: number; keys: ClipKey[]; bi?: number; bo?: number }
export interface ReachSpec { t0: number; t1: number; arm: "A" | "B"; to: { actor?: string; joint?: string; dx?: number; dy?: number; x?: number; y?: number }; i?: number; o?: number }
export interface HoldSpec { t0: number; t1: number; arm: "A" | "B"; prop: string; hand?: PoseP["handA"] }
export interface LineSpec { t0: number; t1: number; speaker: string; sub: string; say: string; loud?: number; narr?: boolean; bleep?: number[] }
export interface FxSpec { t: number; type: string; x: number; y: number; a?: number; b?: number; text?: string; actor?: string; t1?: number; scene?: SceneId; col?: string }
export interface SfxSpec { t: number; k: string; v?: number }
export interface CamKey { t: number; x: number | ((t: number) => number); y?: number | ((t: number) => number); z: number | ((t: number) => number) }
export interface ActorSpec {
  id: string; who: string; design: Design; scene: SceneId; x0: number; facing0: 1 | -1; view?: View;
  segs: Seg[]; face: FaceKey[]; clips: Clip[]; reach: ReachSpec[]; hold: HoldSpec[]; faceDir: { t: number; dir: 1 | -1 }[];
  show: [number, number][]; z: number; extraBlink: number[]; seed: number; yOff?: number; pip?: boolean;
  alpha?: (t: number) => number; gaitOff?: [number, number][];
  // computed
  xs?: Float32Array; fac?: Int8Array; kind?: Uint8Array; phase?: Float32Array; gw?: Float32Array; vx?: Float32Array;
  steps?: { t: number; run: boolean; x: number; leg: number }[]; blinks?: number[];
}
export interface Story {
  duration: number; actors: ActorSpec[]; lines: LineSpec[]; scenes: { t0: number; t1: number; id: SceneId }[];
  cam: CamKey[]; shakes: { t: number; amp: number; dur: number }[]; fx: FxSpec[]; sfx: SfxSpec[];
  lips?: LipLine[]; flashes?: { t: number; dur: number }[]; censor?: { t0: number; t1: number; ids: string[] }; speed?: [number, number]; pipOff?: boolean;
}

export const FPS = 60;
const EASE = {
  lin: (u: number) => u, io: (u: number) => smooth(u), in: (u: number) => u * u, out: (u: number) => 1 - (1 - u) * (1 - u),
};
const KIND: GaitKind[] = ["walk", "walk", "run", "sneak"];

export function prepare(s: Story) {
  const N = Math.ceil(s.duration * FPS) + 2;
  s.lips = s.lines.map((l) => makeLip(l.t0, l.t1, l.speaker, l.say, l.loud ?? 1));
  for (const a of s.actors) {
    a.xs = new Float32Array(N); a.fac = new Int8Array(N); a.kind = new Uint8Array(N); a.phase = new Float32Array(N); a.gw = new Float32Array(N); a.vx = new Float32Array(N);
    a.steps = [];
    a.blinks = blinkTimes(a.seed + 1, s.duration + 2, a.extraBlink);
    a.segs.sort((p, q) => p.t0 - q.t0);
    a.faceDir.sort((p, q) => p.t - q.t);
    a.face.sort((p, q) => p.t - q.t);
    let phase = 0, prevX = a.x0, lastPlant = 0;
    for (let i = 0; i < N; i++) {
      const t = i / FPS;
      let x = a.x0;
      let seg: Seg | null = null;
      for (const sg of a.segs) {
        if (t >= sg.t1) x = sg.x1;
        else if (t >= sg.t0) { seg = sg; const u = (t - sg.t0) / (sg.t1 - sg.t0); x = lerp(sg.x0, sg.x1, EASE[sg.ease ?? "io"](u)); break; }
        else break;
      }
      let f = a.facing0;
      for (const e of a.faceDir) if (e.t <= t) f = e.dir;
      a.xs[i] = x; a.fac[i] = f;
      const vx = i > 0 ? (x - prevX) * FPS : 0;
      a.vx[i] = vx;
      const dist = Math.abs(x - prevX);
      let kind = 1;
      if (seg) kind = seg.mode === "run" ? 2 : seg.mode === "sneak" ? 3 : seg.mode === "slide" ? 0 : 1;
      a.kind[i] = kind;
      const sp = Math.abs(vx);
      const moving = kind > 0;
      const g = moving ? GAITS[KIND[kind]] : GAITS.walk;
      if (moving) phase += (dist * g.duty) / (2 * g.A);
      a.phase[i] = phase;
      const gw = moving ? smooth(sp / (kind === 2 ? 160 : 55)) : 0;
      a.gw[i] = gw;
      const plant = Math.floor(phase * 2);
      if (plant !== lastPlant) { if (gw > 0.45 && i > 0) a.steps.push({ t, run: kind === 2, x, leg: plant & 1 }); lastPlant = plant; }
      prevX = x;
    }
  }
}

const idx = (t: number, N: number) => clamp(Math.round(t * FPS), 0, N - 1);

function interpKey(keys: ClipKey[], k: keyof PoseP, tau: number): number | undefined {
  let p1: ClipKey | undefined, p2: ClipKey | undefined;
  for (const key of keys) {
    if (key.p[k] === undefined) continue;
    if (key.t <= tau) p1 = key; else { p2 = key; break; }
  }
  if (!p1 && !p2) return undefined;
  if (!p1) return p2!.p[k] as number;
  if (!p2) return p1.p[k] as number;
  const u = clamp((tau - p1.t) / (p2.t - p1.t), 0, 1);
  const e = p2.e ?? "smooth";
  const w = e === "lin" ? u : e === "back" ? backOut(u) : e === "snap" ? easeOut(u) : smooth(u);
  return lerp(p1.p[k] as number, p2.p[k] as number, w);
}

const lookSeg = (a: ActorSpec, t: number) => {
  let r: Seg | undefined;
  for (const s of a.segs) { if (s.t0 <= t) r = s; else break; }
  return r;
};

export function poseAt(a: ActorSpec, t: number): PoseP {
  const i = idx(t, a.xs!.length);
  let p = blendPose(basePose(), idlePose(t, a.seed), 1);
  const gw = a.gw![i];
  if (gw > 0.001) {
    const kind = KIND[a.kind![i]] ?? "walk";
    const seg = lookSeg(a, t);
    p = blendPose(p, gaitPose(kind, a.phase![i], seg?.style), gw);
    // turn the head toward travel direction (forward)
    p.turn = lerp(p.turn, 0.55, gw);
  }
  for (const c of a.clips) {
    const tau = t - c.t0;
    const dur = c.keys[c.keys.length - 1].t;
    if (tau < 0 || tau > dur) continue;
    const bi = c.bi ?? 0.16, bo = c.bo ?? 0.22;
    const w = smooth(tau / bi) * smooth((dur - tau) / bo);
    const part: Partial<PoseP> = {};
    for (const k of NUM_KEYS) { const v = interpKey(c.keys, k, tau); if (v !== undefined) (part as Record<string, number>)[k] = v; }
    for (const sk of ["handA", "handB", "propA", "propB"] as const) {
      let val: string | undefined;
      for (const key of c.keys) { if (key.t <= tau && key.p[sk] !== undefined) val = key.p[sk] as string; }
      if (val !== undefined) (part as Record<string, string>)[sk] = val;
    }
    p = blendPose(p, part, Math.max(0.0001, w));
  }
  for (const h of a.hold) {
    if (t >= h.t0 && t < h.t1) {
      if (h.arm === "A") { p.propA = h.prop; if (h.hand) p.handA = h.hand; } else { p.propB = h.prop; if (h.hand) p.handB = h.hand; }
    }
  }
  return p;
}

/* ---------- secondary motion (spring dynamics) ---------- */
interface SecState { t: number; hx: number; hvx: number; hy: number; hvy: number; cx: number; cvx: number }
const sec = new Map<string, SecState>();
function springStep(x: number, v: number, target: number, w: number, z: number, dt: number): [number, number] {
  const a = w * w * (target - x) - 2 * z * w * v;
  v += a * dt;
  x += v * dt;
  return [x, v];
}
export function secAt(a: ActorSpec, t: number, wind: number) {
  let st = sec.get(a.id);
  if (!st || t < st.t - 0.001 || t - st.t > 0.25) st = { t: Math.max(0, t - 0.7), hx: 0, hvx: 0, hy: 0, hvy: 0, cx: 0, cvx: 0 };
  const dt = 1 / FPS;
  while (st.t < t - 1e-6) {
    st.t += dt;
    const i = idx(st.t, a.xs!.length);
    const vx = a.vx![i] * a.fac![i];
    const sp = Math.abs(a.vx![i]);
    const tx = clamp(-vx * 0.055, -46, 46) - wind * 0.02 * a.fac![i];
    const ty = -Math.sin(a.phase![i] * TAU * 2) * Math.min(1, sp / 120) * 9 + noise1(st.t * 3 + a.seed) * 1.2;
    [st.hx, st.hvx] = springStep(st.hx, st.hvx, tx, 16, 0.32, dt);
    [st.hy, st.hvy] = springStep(st.hy, st.hvy, ty, 18, 0.3, dt);
    [st.cx, st.cvx] = springStep(st.cx, st.cvx, clamp(-vx * 0.075, -60, 60) + noise1(st.t * 1.3 + a.seed) * 3, 11, 0.28, dt);
  }
  sec.set(a.id, st);
  return { hx: st.hx, hy: st.hy, cx: st.cx, cy: 0 };
}

/* ---------- camera ---------- */
export function camAt(s: Story, t: number) {
  const k = s.cam;
  const ev = (v: number | ((t: number) => number) | undefined, d: number) => (v === undefined ? d : typeof v === "function" ? v(t) : v);
  if (t <= k[0].t) return { x: ev(k[0].x, 0), y: ev(k[0].y, -420), z: ev(k[0].z, 1) };
  for (let i = 0; i < k.length - 1; i++) {
    if (t >= k[i].t && t < k[i + 1].t) {
      const u = smooth((t - k[i].t) / (k[i + 1].t - k[i].t));
      return {
        x: lerp(ev(k[i].x, 0), ev(k[i + 1].x, 0), u), y: lerp(ev(k[i].y, -420), ev(k[i + 1].y, -420), u), z: lerp(ev(k[i].z, 1), ev(k[i + 1].z, 1), u),
      };
    }
  }
  const l = k[k.length - 1];
  return { x: ev(l.x, 0), y: ev(l.y, -420), z: ev(l.z, 1) };
}

export const sceneAt = (s: Story, t: number): SceneId => {
  let id = s.scenes[0].id;
  for (const sc of s.scenes) if (t >= sc.t0) id = sc.id;
  return id;
};

/* ---------- main frame render ---------- */
const JOINTS = (sk: Skel, name: string): [number, number] => {
  switch (name) {
    case "head": return sk.headC;
    case "neck": return sk.neck;
    case "waist": return sk.waist;
    case "headTop": return [sk.headC[0], sk.headC[1] - 62];
    case "mouth": return [sk.headC[0] + 28, sk.headC[1] + 40];
    case "chest": return [lerp(sk.waist[0], sk.neck[0], 0.6), lerp(sk.waist[1], sk.neck[1], 0.6)];
    case "pelvis": return sk.pelvis;
    case "collar": return [sk.neck[0] + 14, sk.neck[1] + 12];
    default: return sk.headC;
  }
};

interface Live { a: ActorSpec; pose: PoseP; sk: Skel; gx: number; gy: number; facing: 1 | -1; scale: number; alpha: number; face: Face; blink: number; seed: number }

export interface RenderOpts { W: number; H: number; t: number; pipOnly?: boolean; showSubs?: boolean; sheetMode?: boolean }

function evalFace(a: ActorSpec, t: number): Face {
  const f = faceAt(a.face, t);
  const m = microNoise(t, a.seed);
  f.bL += m.brow; f.bR -= m.brow * 0.7; f.px += m.gx; f.py += m.gy;
  // chew animation on key flagged by emo "chew"
  let cur: FaceKey | undefined;
  for (const k of a.face) if (k.t <= t) cur = k;
  if (cur && (cur.emo === "chew" || cur.emo === "yum")) f.mo += (Math.sin(t * 11) * 0.5 + 0.5) * 0.2 * (cur.emo === "chew" ? 1 : 0.5);
  if (cur && cur.emo === "panting") f.mo += (Math.sin(t * 9) * 0.5 + 0.5) * 0.18;
  if (cur && cur.emo === "laugh") f.mo += Math.abs(Math.sin(t * 13)) * 0.3;
  if (cur && cur.emo === "dizzy") { f.px = Math.cos(t * 7) * 0.8; f.py = Math.sin(t * 7) * 0.6; }
  return f;
}

function liveActors(s: Story, t: number, scene: SceneId, wind: number, light: { x: number; y: number }): Live[] {
  const out: Live[] = [];
  for (const a of s.actors) {
    if (a.scene !== scene || a.pip) continue;
    if (!a.show.some(([p, q]) => t >= p && t < q)) continue;
    out.push(prepActor(s, a, t, wind, light));
  }
  // pass 2: reach (grips, hand to head, etc.)
  const byId = new Map(out.map((l) => [l.a.id, l]));
  for (const l of out) applyReach(l, byId, t);
  return out;
}

export function prepActor(s: Story, a: ActorSpec, t: number, wind: number, light: { x: number; y: number }): Live {
  void light; void wind;
  const i = idx(t, a.xs!.length);
  const pose = poseAt(a, t);
  const facing = a.fac![i] as 1 | -1;
  const view = a.view ?? "side";
  const sk = buildSkeleton(a.design, pose, view);
  const gx = a.xs![i] + facing * pose.px;
  const gy = a.yOff ?? 0;
  const alpha = a.alpha ? a.alpha(t) : 1;
  void s;
  return { a, pose, sk, gx, gy, facing, scale: 1, alpha, face: evalFace(a, t), blink: blinkAmount(a.blinks!, t), seed: a.seed };
}

export function applyReach(l: Live, byId: Map<string, Live>, t: number) {
  const a = l.a;
  const reach: Reach = {};
  for (const r of a.reach) {
    if (t < r.t0 || t > r.t1) continue;
    const wi = smooth((t - r.t0) / (r.i ?? 0.2)), wo = smooth((r.t1 - t) / (r.o ?? 0.22));
    const w = Math.min(wi, wo);
    let tw: [number, number];
    if (r.to.x !== undefined && r.to.y !== undefined) tw = [r.to.x, r.to.y];
    else {
      const tl = byId.get(r.to.actor ?? a.id);
      if (!tl) continue;
      const jp = JOINTS(tl.sk, r.to.joint ?? "head");
      const pl = { gx: tl.gx, gy: tl.gy, facing: tl.facing, scale: tl.scale };
      tw = bodyToWorld(pl, tl.pose, tl.a.design, jp);
      tw = [tw[0] + (r.to.dx ?? 0), tw[1] + (r.to.dy ?? 0)];
    }
    const pl = { gx: l.gx, gy: l.gy, facing: l.facing, scale: l.scale };
    const fk = r.arm === "A" ? l.sk.haA : l.sk.haB;
    const fkw = bodyToWorld(pl, l.pose, a.design, fk);
    const tgt: [number, number] = [lerp(fkw[0], tw[0], w), lerp(fkw[1], tw[1], w)];
    const tb = worldToBody(pl, l.pose, a.design, tgt);
    // hand sits 17 past the wrist; aim wrist-ish
    reach[r.arm] = tb;
  }
  if (reach.A || reach.B) {
    l.sk = buildSkeleton(a.design, l.pose, a.view ?? "side", reach);
  }
}

function drawShadows(c: Ctx, lives: Live[], light: { x: number; y: number }, shLen: number, shAlpha: number) {
  for (const l of lives) {
    const d = l.a.design;
    const s = d.scale;
    const pl = { gx: l.gx, gy: l.gy, facing: l.facing, scale: 1 };
    const px = l.gx;
    const air = l.pose.air;
    const lift = clamp(air / 220, 0, 1);
    const dir = light.x < 0 ? 1 : -1;
    const len = (160 + shLen * 330) * s * (1 - lift * 0.35);
    c.save();
    c.globalAlpha = (l.alpha ?? 1) * shAlpha * (1 - lift * 0.55);
    c.fillStyle = "#2a1840";
    // long cast shadow (hard-edged cel shape)
    const rotated = Math.abs(l.pose.rot) > 0.6;
    c.beginPath();
    if (rotated) c.ellipse(px + dir * 30, l.gy + 6, 140 * s, 22, 0, 0, TAU);
    else c.ellipse(px + dir * len * 0.5, l.gy + 4, len * 0.5 + 18, 15 + shLen * 6, 0, 0, TAU);
    c.fill();
    // contact shadows at feet: darker when planted
    for (const [pt, fy] of [[l.sk.ankA, l.pose.fAy], [l.sk.ankB, l.pose.fBy]] as [[number, number], number][]) {
      const w = bodyToWorld(pl, l.pose, d, pt);
      const plant = 1 - clamp((w[1] - l.gy + 14 * s) / (60 * s), 0, 1);
      void fy;
      c.globalAlpha = (l.alpha ?? 1) * (0.28 + 0.32 * plant) * (1 - lift * 0.8);
      c.beginPath(); c.ellipse(w[0] + 8 * l.facing, l.gy + 3, (34 - (1 - plant) * 10) * s, 9, 0, 0, TAU); c.fill();
    }
    c.restore();
  }
}

export function drawLive(c: Ctx, l: Live, t: number, light: { x: number; y: number }, wind: number, s: Story) {
  const a = l.a;
  const spk = s.lips!.find((q) => q.speaker === a.who && t >= q.t0 - 0.08 && t <= q.t1 + 0.2);
  const mouth = spk ? lipAt(spk, t) : null;
  const m = microNoise(t, a.seed);
  void m;
  const sec = secAt(a, t, wind);
  const f = l.facing;
  drawCharacter(c, a.design, l.pose, l.sk, l.face, { gx: l.gx, gy: l.gy, facing: f, scale: l.scale }, {
    light, wind, t, seed: l.seed, mouth, sec: { hx: sec.hx * f * 1 + 0, hy: sec.hy, cx: sec.cx * f, cy: 0 }, alpha: l.alpha, blink: l.blink, micro: { brow: 0 },
  });
}

/** draw actors attached fx: dizzy stars, etc. */
function drawAttachedFx(c: Ctx, s: Story, lives: Live[], t: number) {
  for (const fx of s.fx) {
    if (!fx.actor || fx.t1 === undefined || t < fx.t || t > fx.t1) continue;
    const l = lives.find((q) => q.a.id === fx.actor);
    if (!l) continue;
    const pl = { gx: l.gx, gy: l.gy, facing: l.facing, scale: 1 };
    const hp = bodyToWorld(pl, l.pose, l.a.design, l.sk.headC);
    const k = smooth((t - fx.t) / 0.2) * smooth((fx.t1 - t) / 0.3);
    if (fx.type === "dizzy") {
      for (let i = 0; i < 4; i++) {
        const an = t * 5 + (i * TAU) / 4;
        const x = hp[0] + Math.cos(an) * 62, y = hp[1] - 92 + Math.sin(an) * 14;
        star(c, x, y, 13 * k, an, "#ffd23f", 5);
      }
    } else if (fx.type === "steamHead") {
      for (let i = 0; i < 3; i++) {
        const ph = (t * 1.3 + i / 3) % 1;
        c.save(); c.globalAlpha = k * (1 - ph) * 0.8; c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = 3;
        c.beginPath(); c.arc(hp[0] + (i - 1) * 44, hp[1] - 85 - ph * 70, 14 + ph * 10, 0, TAU); c.fill(); c.stroke(); c.restore();
      }
    } else if (fx.type === "heart") {
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.8 + i / 3) % 1;
        c.save(); c.globalAlpha = k * (1 - ph); c.fillStyle = "#ff4d79"; c.font = "bold 44px sans-serif"; c.textAlign = "center"; c.fillText("♥", hp[0] + 30 + (i - 1) * 40, hp[1] - 80 - ph * 90); c.restore();
      }
    }
  }
}

function star(c: Ctx, x: number, y: number, r: number, rot: number, col: string, n = 8) {
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
  for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? r * 0.45 : r; const an = (i * Math.PI) / n; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
  c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore();
}

function bounceState(x0: number, y0: number, vx: number, vy: number, t: number, groundY: number) {
  let x = x0, y = y0, vyy = vy, vxx = vx;
  const dt = 1 / 120;
  for (let tt = 0; tt < t; tt += dt) {
    vyy += 1700 * dt; x += vxx * dt; y += vyy * dt;
    if (y > groundY - 14) { y = groundY - 14; vyy *= -0.45; vxx *= 0.86; if (Math.abs(vyy) < 40) vyy = 0; }
    if (vyy === 0 && y >= groundY - 14) vxx *= 0.985;
  }
  return { x, y };
}

function fxPos(s: Story, f: FxSpec): [number, number] {
  if (!f.actor) return [f.x, f.y];
  const a = s.actors.find((q) => q.id === f.actor);
  if (!a || !a.xs) return [f.x, f.y];
  const i = idx(f.t, a.xs.length);
  return [a.xs[i] + f.x * a.fac![i], f.y];
}

function drawFx(c: Ctx, s: Story, t: number, scene: SceneId) {
  for (const f0 of s.fx) {
    if (f0.scene && f0.scene !== scene) continue;
    const age = t - f0.t;
    if (age < 0) continue;
    if (f0.actor && f0.t1 !== undefined) continue;
    const a0 = f0.actor ? s.actors.find((q) => q.id === f0.actor) : undefined;
    if (a0 && a0.scene !== scene) continue;
    const [px0, py0] = fxPos(s, f0);
    const f = { ...f0, x: px0, y: py0 };
    if (f.type === "sweatburst" && age < 0.6) {
      const k = age / 0.6; c.save(); c.globalAlpha = 1 - k;
      for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + (i - 2) * 0.55; const r = 60 + k * 90; const x = f.x + Math.cos(an) * r, y = f.y - 60 + Math.sin(an) * r + k * k * 50;
        c.fillStyle = "#bfe9ff"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - 12); c.quadraticCurveTo(x + 9, y + 2, x, y + 9); c.quadraticCurveTo(x - 9, y + 2, x, y - 12); c.fill(); c.stroke(); }
      c.restore();
    }
    if (f.type === "impact" && age < 0.32) {
      const k = age / 0.32;
      c.save(); c.translate(f.x, f.y);
      star(c, 0, 0, (f.a ?? 70) * (0.5 + easeOut(k) * 0.9), k * 0.6, "#fff4a8", 10);
      c.globalAlpha = 1 - k; c.strokeStyle = "#fff"; c.lineWidth = 8;
      for (let i = 0; i < 8; i++) { const an = (i * TAU) / 8 + 0.2; c.beginPath(); c.moveTo(Math.cos(an) * 60 * (0.8 + k), Math.sin(an) * 60 * (0.8 + k)); c.lineTo(Math.cos(an) * 105 * (0.8 + k), Math.sin(an) * 105 * (0.8 + k)); c.stroke(); }
      c.restore();
    } else if (f.type === "dust" && age < 0.7) {
      const k = age / 0.7;
      c.save(); c.globalAlpha = (1 - k) * 0.85;
      for (let i = 0; i < 4; i++) {
        const dir = (f.a ?? 1) * -1;
        const px = f.x + dir * (i * 14 + k * 46) * (1 + i * 0.1), py = f.y - 6 - k * 24 - i * 4 * k;
        c.fillStyle = "#f3e2c0"; c.strokeStyle = "rgba(60,40,30,.55)"; c.lineWidth = 2.5;
        c.beginPath(); c.arc(px, py, (8 + i * 3) * (0.6 + k), 0, TAU); c.fill(); c.stroke();
      }
      c.restore();
    } else if (f.type === "text" && age < 0.9) {
      const k = age / 0.9;
      c.save(); c.translate(f.x, f.y - k * 40); c.rotate((f.a ?? -0.15)); const sc = backOut(Math.min(1, age / 0.18)) * (1 - Math.max(0, k - 0.75) * 3);
      c.scale(sc, sc); c.font = "900 64px 'Noto Sans Bengali','Hind Siliguri','Nirmala UI','Vrinda',sans-serif"; c.textAlign = "center"; c.lineJoin = "round";
      c.lineWidth = 12; c.strokeStyle = INK; c.strokeText(f.text ?? "", 0, 0); c.fillStyle = f.col ?? "#ffe14a"; c.fillText(f.text ?? "", 0, 0); c.restore();
    } else if (f.type === "fruit" && age < 4) {
      const st = bounceState(f.x, f.y, f.a ?? 200, f.b ?? -700, age, 0);
      c.save(); c.translate(st.x, st.y); c.rotate(age * 5 * (f.a ?? 1) / 100);
      c.fillStyle = f.col ?? "#e53935"; c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = "#3aa04a"; c.fillRect(-4, -18, 8, 6); c.restore();
    } else if (f.type === "splash" && age < 0.5) {
      const k = age / 0.5; c.save(); c.globalAlpha = 1 - k; c.strokeStyle = "#fff"; c.lineWidth = 5;
      c.beginPath(); c.ellipse(f.x, f.y, 20 + k * 50, 6 + k * 12, 0, 0, TAU); c.stroke(); c.restore();
    }
  }
}

export function shakeAt(s: Story, t: number) {
  let sx = 0, sy = 0;
  for (const k of s.shakes) {
    const a = t - k.t;
    if (a < 0 || a > k.dur) continue;
    const e = Math.pow(1 - a / k.dur, 2) * k.amp;
    sx += Math.sin(a * 90 + k.t * 13) * e;
    sy += Math.cos(a * 77 + k.t * 7) * e * 0.8;
  }
  return { sx, sy };
}

/* ---------------- overlays: PiP storyteller, censor, subtitles ---------------- */
const BN = "'Noto Sans Bengali','Hind Siliguri','Nirmala UI','Vrinda','Shonar Bangla','Kalpurush','Bangla MN',sans-serif";

function activeNarr(s: Story, t: number) {
  return s.lines.find((l) => l.narr && t >= l.t0 - 0.35 && t <= l.t1 + 0.45);
}

function drawPip(c: Ctx, s: Story, t: number, S: number) {
  const ln = activeNarr(s, t);
  if (!ln) return;
  const a = s.actors.find((q) => q.pip);
  if (!a) return;
  const k = Math.min(smooth((t - (ln.t0 - 0.35)) / 0.3), smooth((ln.t1 + 0.45 - t) / 0.3));
  const sc = backOut(Math.min(1, (t - (ln.t0 - 0.35)) / 0.35)) * (k > 0.01 ? 1 : 0);
  const cx = 200, cy = 250, R = 160 * sc;
  if (R < 2) return;
  c.setTransform(S, 0, 0, S, 0, 0);
  c.save();
  c.globalAlpha = Math.min(1, k * 1.5);
  c.beginPath(); c.arc(cx + 8, cy + 10, R, 0, TAU); c.fillStyle = "rgba(30,10,40,.35)"; c.fill();
  c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fillStyle = "#ffd9a0"; c.fill();
  c.save(); c.clip();
  // cel sunburst backdrop that slowly rotates (alive, never static)
  c.translate(cx, cy);
  for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); c.fillStyle = i % 2 ? "#ffc98a" : "#ffe3b8"; c.save(); c.rotate(t * 0.15); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 1.3, 0, TAU / 28); c.closePath(); c.fill(); c.restore(); }
  c.translate(-cx, -cy);
  const PS = 0.9 * sc;
  const l = prepActor(s, a, t, 0, { x: -0.6, y: -0.8 });
  const ph = l.pose.ph;
  l.gx = cx; l.gy = cy + 8 * sc + (ph + 237) * PS * a.design.scale;
  l.scale = PS;
  applyReach(l, new Map([[a.id, l]]), t);
  drawLive(c, l, t, { x: -0.6, y: -0.8 }, 0, s);
  c.restore();
  c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.lineWidth = 12; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.arc(cx, cy, R - 7, 0, TAU); c.lineWidth = 5; c.strokeStyle = "#fff"; c.stroke();
  // name chip
  c.translate(cx, cy + R + 24);
  c.rotate(-0.04);
  c.font = `900 34px ${BN}`; c.textAlign = "center";
  const w = c.measureText("গল্পদাদু").width + 40;
  c.beginPath(); c.roundRect(-w / 2, -28, w, 52, 14); c.fillStyle = "#2f9e6b"; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  c.fillStyle = "#fff"; c.fillText("গল্পদাদু", 0, 9);
  c.restore();
}

function drawCensor(c: Ctx, s: Story, lives: Live[], t: number) {
  const cz = s.censor;
  if (!cz || t < cz.t0 || t > cz.t1) return;
  const pts: [number, number][] = [];
  for (const id of cz.ids) {
    const l = lives.find((q) => q.a.id === id);
    if (!l) continue;
    pts.push(bodyToWorld({ gx: l.gx, gy: l.gy, facing: l.facing, scale: l.scale }, l.pose, l.a.design, l.sk.headC));
  }
  if (pts.length < 2) return;
  const cx = (pts[0][0] + pts[1][0]) / 2, cy = (pts[0][1] + pts[1][1]) / 2 + 10;
  const w = Math.abs(pts[0][0] - pts[1][0]) + 250, h = 250;
  const k = Math.min(smooth((t - cz.t0) / 0.15), smooth((cz.t1 - t) / 0.2));
  c.save();
  c.globalAlpha = k;
  c.beginPath(); c.roundRect(cx - w / 2, cy - h / 2, w, h, 26); c.clip();
  const cell = 26;
  const pal = ["#f7c9a8", "#e8a07a", "#ffb3c7", "#fff0e0", "#c9876a", "#ff8fb1", "#f4d6c0"];
  const fr = Math.floor(t * 9);
  for (let yy = 0; yy < h / cell + 1; yy++) for (let xx = 0; xx < w / cell + 1; xx++) {
    c.fillStyle = pal[Math.floor(hash(xx * 13.3 + yy * 7.1 + fr * 1.7) * pal.length)];
    c.fillRect(cx - w / 2 + xx * cell, cy - h / 2 + yy * cell, cell + 1, cell + 1);
  }
  c.restore();
  c.save(); c.globalAlpha = k;
  c.beginPath(); c.roundRect(cx - w / 2, cy - h / 2, w, h, 26); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
  // tape label
  c.translate(cx, cy); c.rotate(-0.12);
  c.fillStyle = "#e0262d"; c.fillRect(-w / 2 - 20, -34, w + 40, 68); c.lineWidth = 5; c.strokeStyle = INK; c.strokeRect(-w / 2 - 20, -34, w + 40, 68);
  c.fillStyle = "#fff"; c.font = `900 42px ${BN}`; c.textAlign = "center"; c.fillText("সেন্সরড ❌ সেন্সরড", 0, 15);
  c.restore();
}

function parseSub(sub: string): { w: string; y: boolean }[] {
  const out: { w: string; y: boolean }[] = [];
  let y = false;
  let cur = "";
  const push = () => { if (cur) { out.push({ w: cur, y }); cur = ""; } };
  for (const ch of Array.from(sub)) {
    if (ch === "«") { push(); y = true; continue; }
    if (ch === "»") { push(); y = false; continue; }
    if (ch === " ") { push(); continue; }
    cur += ch;
  }
  push();
  return out;
}

function drawSubs(c: Ctx, s: Story, t: number, S: number) {
  const ln = s.lines.find((l) => t >= l.t0 - 0.05 && t <= l.t1 + 0.35);
  if (!ln) return;
  c.setTransform(S, 0, 0, S, 0, 0);
  const k = Math.min(smooth((t - ln.t0 + 0.05) / 0.12), smooth((ln.t1 + 0.35 - t) / 0.2));
  const words = parseSub(ln.sub);
  c.font = `900 60px ${BN}`;
  c.textAlign = "left"; c.lineJoin = "round";
  const maxW = 950;
  const sp = c.measureText(" ").width + 4;
  const rows: { w: string; y: boolean; x: number }[][] = [[]];
  let cx = 0;
  for (const wd of words) {
    const ww = c.measureText(wd.w).width;
    if (cx + ww > maxW && rows[rows.length - 1].length) { rows.push([]); cx = 0; }
    rows[rows.length - 1].push({ ...wd, x: cx });
    cx += ww + sp;
  }
  const lh = 84;
  const baseY = 1760 - (rows.length - 1) * lh;
  c.save();
  c.globalAlpha = k;
  c.translate(0, (1 - k) * 18);
  rows.forEach((r, ri) => {
    const last = r[r.length - 1];
    const rw = last.x + c.measureText(last.w).width;
    const x0 = (1080 - rw) / 2;
    r.forEach((wd) => {
      c.lineWidth = 16; c.strokeStyle = "#16101e"; c.strokeText(wd.w, x0 + wd.x, baseY + ri * lh);
    });
    r.forEach((wd) => { c.fillStyle = wd.y ? "#ffe14a" : "#ffffff"; c.fillText(wd.w, x0 + wd.x, baseY + ri * lh); });
  });
  c.restore();
}

function drawSpeedLines(c: Ctx, t: number, S: number, k: number) {
  c.setTransform(S, 0, 0, S, 0, 0);
  c.save(); c.globalAlpha = 0.5 * k; c.strokeStyle = "#fff"; c.lineCap = "round";
  for (let i = 0; i < 22; i++) {
    const y = 160 + hash(i * 3.3) * 1500; const len = 160 + hash(i * 1.7) * 360;
    const x = ((hash(i * 9.1) * 1400 - t * (2400 + i * 90)) % 1400 + 1400) % 1400 - 160;
    c.lineWidth = 3 + hash(i) * 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke();
  }
  c.restore();
}

function drawEndCard(c: Ctx, t: number, S: number, dur: number) {
  const k = smooth((t - (dur - 1.0)) / 0.7);
  if (k <= 0) return;
  c.setTransform(S, 0, 0, S, 0, 0);
  c.fillStyle = `rgba(24,12,36,${0.82 * k})`; c.fillRect(0, 0, 1080, 1920);
  c.globalAlpha = k; c.textAlign = "center";
  c.font = `900 150px ${BN}`; c.lineJoin = "round"; c.lineWidth = 26; c.strokeStyle = INK; c.strokeText("সমাপ্ত", 540, 930); c.fillStyle = "#ffe14a"; c.fillText("সমাপ্ত", 540, 930);
  c.font = `700 44px ${BN}`; c.fillStyle = "#fff"; c.fillText("২ডি সেল-শেডেড অ্যানিমেশন", 540, 1030);
  c.globalAlpha = 1;
}

export function renderFrame(ctx: Ctx, s: Story, o: RenderOpts) {
  const { W, t } = o;
  const S = W / 1080;
  const scene = sceneAt(s, t);
  const def = SCENES[scene];
  const cam0 = camAt(s, t);
  const sh = shakeAt(s, t);
  const cam = { x: cam0.x + sh.sx, y: cam0.y + sh.sy, z: cam0.z };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.shadowBlur = 0;
  ctx.clearRect(0, 0, o.W, o.H);
  drawWorld(ctx, scene, "back", t, cam, S);
  const lives = liveActors(s, t, scene, def.wind, def.light);
  camXform(ctx, cam, S, 1);
  drawShadows(ctx, lives, def.light, def.shadowLen, def.shadowAlpha);
  lives.sort((p, q) => p.a.z - q.a.z || p.gy - q.gy);
  for (const l of lives) drawLive(ctx, l, t, def.light, def.wind, s);
  drawAttachedFx(ctx, s, lives, t);
  drawFx(ctx, s, t, scene);
  drawCensor(ctx, s, lives, t);
  drawWorld(ctx, scene, "front", t, cam, S);
  // colour grade (flat tint — lighting tints characters but never recolours them)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = def.grade.alpha;
  ctx.fillStyle = def.grade.color;
  ctx.fillRect(0, 0, o.W, o.H);
  ctx.restore();
  // lightning / flash frames
  for (const f of s.flashes ?? []) {
    if (t >= f.t && t < f.t + f.dur) { ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fillRect(0, 0, o.W, o.H); }
  }
  if (s.speed && t > s.speed[0] && t < s.speed[1]) drawSpeedLines(ctx, t, S, Math.min(smooth((t - s.speed[0]) / 0.4), smooth((s.speed[1] - t) / 0.4)));
  if (!s.pipOff) drawPip(ctx, s, t, S);
  if (o.showSubs !== false) drawSubs(ctx, s, t, S);
  drawEndCard(ctx, t, S, s.duration);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

