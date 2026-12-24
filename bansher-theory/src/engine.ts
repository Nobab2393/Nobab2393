// Animation engine: turns scene/actor descriptions into poses, draws frames, subtitles and effects.

import type { Design } from "./designs";
import { GAITS, basePose, drawActor } from "./rig";
import type { ArmSpec, ExprName, Gait, HandStyle, Prop, View } from "./rig";
import { activeLine, currentSubtitle, lipSync } from "./script";
import type { Line } from "./script";
import { FONT } from "./world";
import type { Bg, Cam } from "./world";
import { TAU, clamp, easeOut, kf, kfStep, rand, smooth } from "./util";

export const LW = 1080;
export const LH = 1920;
export const FPS = 24;

export interface ActorFrame {
  x: number;
  facing: 1 | -1;
  lift?: number;
  gait?: Gait;
  crouch?: number;
  kneel?: number;
  tuck?: number;
  lean?: number;
  headTilt?: number;
  armN?: ArmSpec;
  armF?: ArmSpec;
  expr?: ExprName;
  eyeX?: number;
  eyeY?: number;
  propN?: Prop | null;
  propF?: Prop | null;
  view?: View;
  scale?: number;
  sweat?: number;
  tear?: number;
  squash?: number;
  shake?: number;
  mouthOpen?: number;
  eyesShut?: boolean;
  hidden?: boolean;
}

export interface ActorDef {
  id: string;
  design: Design;
  frame: (s: number, t: number) => ActorFrame;
  extraBlinks?: number[];
}

export interface CamState extends Cam {
  shake?: number;
  rot?: number;
}

export interface SceneDef {
  name: string;
  t0: number;
  t1: number;
  bg: Bg;
  cam: (s: number, t: number) => CamState;
  actors: ActorDef[];
  worldFx?: (c: CanvasRenderingContext2D, s: number, t: number) => void;
  overlay?: (c: CanvasRenderingContext2D, s: number, t: number) => void;
  glitch?: (s: number, t: number) => number;
}

export interface SfxEvent {
  t: number;
  kind: string;
  vol?: number;
}

export interface Episode {
  title: string;
  duration: number;
  lines: Line[];
  scenes: SceneDef[];
  sfx: SfxEvent[];
  /** global overlay in screen space, drawn on top of everything except subtitles */
  globalOverlay?: (c: CanvasRenderingContext2D, t: number) => void;
}

export interface Prepared {
  ep: Episode;
  phase: Map<string, Float32Array>;
  steps: SfxEvent[];
}

const DT = 1 / 48;

function gaitFor(f: ActorFrame, speed: number): Gait {
  return f.gait ?? (speed > 420 ? "run" : "walk");
}

export function prepare(ep: Episode): Prepared {
  const phase = new Map<string, Float32Array>();
  const steps: SfxEvent[] = [];
  ep.scenes.forEach((sc, si) => {
    const n = Math.ceil((sc.t1 - sc.t0) / DT) + 2;
    sc.actors.forEach((a) => {
      const arr = new Float32Array(n);
      let prev = a.frame(0, sc.t0);
      let ph = 0;
      for (let i = 1; i < n; i++) {
        const s = i * DT;
        const f = a.frame(s, sc.t0 + s);
        const dx = (f.x - prev.x) * f.facing;
        const speed = Math.abs(f.x - prev.x) / DT;
        const g = GAITS[gaitFor(f, speed)];
        const before = ph;
        ph += dx / (g.S / g.duty);
        arr[i] = ph;
        if (speed > 60 && !f.hidden && Math.floor(before * 2) !== Math.floor(ph * 2)) {
          steps.push({ t: sc.t0 + s, kind: "step", vol: (f.scale ?? 1) * (speed > 420 ? 1.2 : 0.8) });
        }
        prev = f;
      }
      phase.set(`${si}:${a.id}`, arr);
    });
  });
  return { ep, phase, steps };
}

function phaseAt(arr: Float32Array, s: number) {
  const x = clamp(s / DT, 0, arr.length - 2);
  const i = Math.floor(x);
  return arr[i] + (arr[i + 1] - arr[i]) * (x - i);
}

// -------- blinking: every 2-4 s, 1-2 frames fully closed --------
const blinkCache = new Map<string, number[]>();
function blinkTimes(id: string, seed: number) {
  let v = blinkCache.get(id);
  if (!v) {
    v = [];
    let t = 0.5 + rand(seed) * 1.3;
    for (let i = 0; i < 40; i++) {
      v.push(t);
      t += 2 + rand(seed * 7 + i * 3.3) * 2;
    }
    blinkCache.set(id, v);
  }
  return v;
}
function blinkShape(d: number) {
  if (d < 0 || d > 0.17) return 0;
  if (d < 0.04) return d / 0.04;
  if (d < 0.09) return 1;
  return 1 - (d - 0.09) / 0.08;
}
function blinkAmount(a: ActorDef, t: number) {
  let b = 0;
  for (const st of blinkTimes(a.id, a.design.seed)) {
    if (st > t) break;
    b = Math.max(b, blinkShape(t - st));
  }
  if (a.extraBlinks) for (const st of a.extraBlinks) b = Math.max(b, blinkShape(t - st));
  return b;
}

function idleLook(seed: number, t: number) {
  const k = t / 2.3 + seed;
  const i = Math.floor(k);
  const f = smooth((k - i) * 4);
  const a = rand(i + seed * 3);
  const b = rand(i + 1 + seed * 3);
  return (a + (b - a) * f) - 0.5;
}

export function poseFor(prep: Prepared, si: number, a: ActorDef, t: number) {
  const sc = prep.ep.scenes[si];
  const s = t - sc.t0;
  const f = a.frame(s, t);
  if (f.hidden) return null;
  const fa = a.frame(s - 0.02, t - 0.02);
  const fb = a.frame(s + 0.02, t + 0.02);
  const speed = Math.abs(fb.x - fa.x) / 0.04;
  const lagF = a.frame(s - 0.12, t - 0.12);
  const p = basePose();
  const arr = prep.phase.get(`${si}:${a.id}`)!;
  p.view = f.view ?? "side";
  p.facing = f.facing;
  p.x = f.x + (f.shake ? Math.sin(t * 61 + a.design.seed) * f.shake : 0);
  p.y = -(f.lift ?? 0);
  p.scale = f.scale ?? 1;
  p.t = t;
  p.gait = gaitFor(f, speed);
  p.moveW = smooth(speed / 45);
  p.phase = phaseAt(arr, s);
  p.crouch = f.crouch ?? 0;
  p.kneel = f.kneel ?? 0;
  p.tuck = f.tuck ?? 0;
  p.lean = f.lean ?? 0;
  p.squash = f.squash ?? 0;
  p.armN = f.armN ?? null;
  p.armF = f.armF ?? null;
  p.propN = f.propN ?? null;
  p.propF = f.propF ?? null;
  p.sweat = f.sweat ?? 0;
  p.tear = f.tear ?? 0;
  p.lagX = (f.x - lagF.x) * f.facing;
  p.lagY = -((f.lift ?? 0) - (lagF.lift ?? 0));
  // expression with a short blend
  const eb = f.expr ?? "normal";
  const ea = (a.frame(s - 0.2, t - 0.2).expr ?? "normal") as ExprName;
  p.exprB = eb;
  p.exprA = ea;
  if (ea !== eb) {
    let n = 0;
    for (const tau of [0.05, 0.1, 0.15]) if ((a.frame(s - tau, t - tau).expr ?? "normal") === eb) n++;
    p.exprK = (n + 1) / 4.2;
  } else p.exprK = 0;
  // eyes
  const front = p.view !== "side";
  p.eyeX = f.eyeX ?? (front ? idleLook(a.design.seed, t) * 0.5 : 0.45 + idleLook(a.design.seed, t) * 0.5);
  p.eyeY = f.eyeY ?? idleLook(a.design.seed + 9, t) * 0.4;
  p.blink = f.eyesShut ? 1 : blinkAmount(a, t);
  // mouth: lip sync from the voice line
  const line = activeLine(prep.ep.lines, a.id, t);
  let head = f.headTilt ?? 0;
  if (line) {
    p.mouth = lipSync(line, t);
    head += Math.sin(t * 6.5) * 1.1 * (line.amp ?? 1);
  } else if (f.mouthOpen !== undefined) {
    p.mouth = { open: f.mouthOpen, wide: 1.1, round: 0 };
  }
  p.headTilt = head;
  return p;
}

// ----------------------------------------------------------------------------
export function sceneIndexAt(ep: Episode, t: number) {
  for (let i = 0; i < ep.scenes.length; i++) if (t >= ep.scenes[i].t0 && t < ep.scenes[i].t1) return i;
  return ep.scenes.length - 1;
}

export function renderFrame(prep: Prepared, c: CanvasRenderingContext2D, pxW: number, t: number) {
  const ep = prep.ep;
  const scale = pxW / LW;
  const si = sceneIndexAt(ep, Math.min(t, ep.duration - 0.001));
  const sc = ep.scenes[si];
  const s = t - sc.t0;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, pxW, LH * scale);
  c.save();
  c.scale(scale, scale);
  sc.bg.sky(c, LW, LH, s, t);

  const cam = sc.cam(s, t);
  const shake = cam.shake ?? 0;
  const k = Math.floor(t * 30);
  const sx = shake ? (rand(k) - 0.5) * 2 * shake : 0;
  const sy = shake ? (rand(k + 77) - 0.5) * 2 * shake : 0;
  c.save();
  c.translate(540 + sx, 960 + sy);
  if (cam.rot) c.rotate(cam.rot);
  c.scale(cam.zoom, cam.zoom);
  c.translate(-cam.x, -cam.y);
  sc.bg.world(c, cam, s, t);
  const poses = sc.actors.map((a) => ({ a, p: poseFor(prep, si, a, t) }));
  for (const { a, p } of poses) if (p) drawActor(c, a.design, p);
  sc.worldFx?.(c, s, t);
  sc.bg.fore(c, cam, s, t);
  c.restore();

  sc.overlay?.(c, s, t);
  ep.globalOverlay?.(c, t);

  // glitch (post effect, raw pixels)
  const gl = sc.glitch?.(s, t) ?? 0;
  if (gl > 0.01) glitchFx(c, pxW, LH * scale, gl, t);

  drawSubtitle(c, ep.lines, t);
  c.restore();
}

function glitchFx(c: CanvasRenderingContext2D, W: number, H: number, amt: number, t: number) {
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  const fr = Math.floor(t * 18);
  const n = Math.floor(3 + amt * 12);
  for (let i = 0; i < n; i++) {
    const y = rand(i * 1.3 + fr) * H;
    const h = (0.008 + rand(i + fr * 2.1) * 0.05) * H;
    const dx = (rand(i * 3.7 + fr * 0.7) - 0.5) * amt * 0.22 * W;
    c.drawImage(c.canvas, 0, y, W, h, dx, y, W, h);
  }
  c.globalCompositeOperation = "screen";
  c.globalAlpha = 0.22 * amt;
  c.drawImage(c.canvas, 0, 0, W, H, W * 0.012 * amt * 3, 0, W, H);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  c.fillStyle = `rgba(255,0,30,${0.1 * amt})`;
  for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
  c.restore();
}

function drawSubtitle(c: CanvasRenderingContext2D, lines: Line[], t: number) {
  const ch = currentSubtitle(lines, t);
  if (!ch) return;
  const age = t - ch.t0;
  const pop = 1 + 0.1 * (1 - easeOut(age / 0.12));
  const fs = 66;
  c.save();
  c.font = `900 ${fs}px ${FONT}`;
  c.textBaseline = "middle";
  c.textAlign = "left";
  const space = c.measureText(" ").width + 4;
  const maxW = 940;
  // wrap
  const rows: { w: string; hi: boolean; width: number }[][] = [[]];
  let rw = 0;
  for (const w of ch.words) {
    const width = c.measureText(w.w).width;
    if (rw + width > maxW && rows[rows.length - 1].length) {
      rows.push([]);
      rw = 0;
    }
    rows[rows.length - 1].push({ ...w, width });
    rw += width + space;
  }
  const lh = fs * 1.3;
  const cy = 1690 - ((rows.length - 1) * lh) / 2;
  c.translate(540, cy);
  c.scale(pop, pop);
  rows.forEach((row, ri) => {
    const total = row.reduce((a, w) => a + w.width, 0) + space * (row.length - 1);
    let x = -total / 2;
    const y = ri * lh - ((rows.length - 1) * lh) / 2;
    for (const w of row) {
      c.lineJoin = "round";
      c.lineWidth = 16;
      c.strokeStyle = "#120c1c";
      c.strokeText(w.w, x, y);
      c.fillStyle = w.hi ? "#ffe14d" : "#ffffff";
      c.fillText(w.w, x, y);
      x += w.width + space;
    }
  });
  c.restore();
}

// ----------------------------------------------------------------------------
// gesture helpers used by the episode scripts
export type GK = readonly [number, number, number, HandStyle?];

/** Hand-target gesture track. Returns null (auto swing/idle) outside the key range. Keys start & end at the rest position. */
export function G(s: number, keys: ReadonlyArray<GK>): ArmSpec {
  if (s < keys[0][0] || s > keys[keys.length - 1][0]) return null;
  const tx = kf(keys.map((k) => [k[0], k[1]] as const), s);
  const ty = kf(keys.map((k) => [k[0], k[2]] as const), s);
  const h = kfStep(keys.map((k) => [k[0], k[3] ?? "open"] as const), s);
  return { tx, ty, h };
}
export const REST: [number, number] = [15, 98];
export const rest = (t: number): GK => [t, REST[0], REST[1]];

export function expr(s: number, keys: ReadonlyArray<readonly [number, ExprName]>): ExprName {
  return kfStep(keys, s);
}

export { TAU };
