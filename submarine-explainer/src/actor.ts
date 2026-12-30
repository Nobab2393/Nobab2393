// Actor runtime: deterministic pure-function-of-time animation (scrubbable, record-able)
import {
  CharDef, Pose, Face, Arm, Foot, Rig, Dyn, basePose, solveRig, drawChar, emoFace, lerpFace, NEUTRAL, blinkTimes, blinkAt, HIP_H,
} from './character';
import { clamp, lerp, sm, fract, TAU } from './util';
import { Line, visemeAt, Viseme } from './lipsync';

export const hooks = { step: (_surface: string, _vol: number) => {}, on: true };

export interface Move { t0: number; t1: number; x0: number; x1: number; style?: string; face?: 1 | -1 }
export interface Act { t0: number; t1: number; name: string; p?: Record<string, number> }
export interface EmoKey { t: number; e: string; i: number; tr?: number }
export interface LookKey { t: number; gx: number; gy: number; yaw?: number; tr?: number; face?: 1 | -1 }
export interface ActorScript {
  def: CharDef; x0: number; y: number; scale: number; face: 1 | -1;
  moves: Move[]; acts: Act[]; emo: EmoKey[]; look: LookKey[]; lines: Line[]; extraBlinks?: number[];
  surface?: string; vol?: number; dyn: Dyn; id: string; yFn?: (t: number) => number;
  _f?: { t: number; face: number }[]; _faces?: Face[]; fc?: Face[]; breathRate?: number; idleStyle?: string;
}
export function actor(def: CharDef, o: Partial<ActorScript> & { id?: string }): ActorScript {
  return { def, x0: 0, y: 0, scale: 1, face: 1, moves: [], acts: [], emo: [], look: [], lines: [], dyn: new Dyn(), id: o.id || def.id, ...o };
}
export interface Frame {
  sc: ActorScript; x: number; y: number; S: number; face: 1 | -1; pose: Pose; F: Face; rig: Rig;
  gx: number; gy: number; blink: number; mouth: Viseme; speaking: boolean; speed: number; moveW: number; rolling?: boolean;
}

const STY: Record<string, { S: number; beta: number; lift: number; bob: number; lean: number; swing: number; elbow: number; crouch: number; head: number; slump: number }> = {
  walk: { S: 100, beta: 0.62, lift: 20, bob: 6, lean: 0.04, swing: 0.55, elbow: 0.3, crouch: 0, head: 0, slump: 0 },
  sad: { S: 62, beta: 0.72, lift: 10, bob: 3, lean: 0.15, swing: 0.16, elbow: 0.15, crouch: 3, head: 0.5, slump: 5 },
  angry: { S: 116, beta: 0.56, lift: 26, bob: 8, lean: 0.13, swing: 0.85, elbow: 0.9, crouch: 3, head: -0.1, slump: 0 },
  sneak: { S: 66, beta: 0.68, lift: 28, bob: 2, lean: 0.1, swing: 0.2, elbow: 0.7, crouch: 22, head: 0.1, slump: 0 },
  strut: { S: 104, beta: 0.6, lift: 22, bob: 8, lean: -0.04, swing: 0.7, elbow: 0.35, crouch: 0, head: -0.3, slump: 0 },
  hurry: { S: 108, beta: 0.52, lift: 26, bob: 8, lean: 0.1, swing: 0.8, elbow: 0.7, crouch: 2, head: 0, slump: 0 },
  run: { S: 124, beta: 0.34, lift: 54, bob: 14, lean: 0.3, swing: 1.0, elbow: 1.65, crouch: 12, head: 0, slump: 0 },
};
const trap = (u: number, r = 0.16) => {
  u = clamp(u); const v = 1 / (1 - r);
  if (u < r) return (0.5 * v * u * u) / r;
  if (u > 1 - r) { const w = 1 - u; return 1 - (0.5 * v * w * w) / r; }
  return 0.5 * v * r + v * (u - r);
};
const trapD = (u: number, r = 0.16) => { u = clamp(u); const v = 1 / (1 - r); return u < r ? (v * u) / r : u > 1 - r ? (v * (1 - u)) / r : v; };
const ez = (q: number) => sm(q);

function walkFoot(u: number, S: number, beta: number, lift: number): Foot {
  u = fract(u);
  if (u < beta) {
    const p = u / beta;
    const ang = p < 0.14 ? -0.3 * (1 - p / 0.14) : p > 0.72 ? ((p - 0.72) / 0.28) * 0.65 : 0;
    return { x: S / 2 - S * p, lift: p > 0.85 ? (p - 0.85) * 40 : 0, ang };
  }
  const q = (u - beta) / (1 - beta);
  const ang = q < 0.3 ? 0.65 * (1 - q / 0.3) : q > 0.7 ? -0.3 * ((q - 0.7) / 0.3) : 0;
  return { x: -S / 2 + S * ez(q), lift: lift * Math.sin(Math.PI * Math.pow(q, 0.75)) + 3 * (1 - q) * (q < 0.2 ? 1 : 0), ang };
}
const lerpArm = (a: Arm, b: Arm, w: number): Arm => ({
  s: lerp(a.s, b.s, w), e: lerp(a.e, b.e, w), hand: w > 0.3 ? b.hand : a.hand,
  ik: b.ik ? b.ik : a.ik, ikW: b.ik ? (a.ik ? lerp(a.ikW ?? 1, b.ikW ?? 1, w) : w * (b.ikW ?? 1)) : a.ikW,
});
const lerpFoot = (a: Foot, b: Foot, w: number): Foot => ({ x: lerp(a.x, b.x, w), lift: lerp(a.lift, b.lift, w), ang: lerp(a.ang, b.ang, w) });
function lerpPose(a: Pose, b: Pose, w: number): Pose {
  return {
    hx: lerp(a.hx, b.hx, w), hy: lerp(a.hy, b.hy, w), lean: lerp(a.lean, b.lean, w), bend: lerp(a.bend, b.bend, w), yaw: lerp(a.yaw, b.yaw, w),
    headRoll: lerp(a.headRoll, b.headRoll, w), headPitch: lerp(a.headPitch, b.headPitch, w), headYaw: lerp(a.headYaw, b.headYaw, w),
    armA: lerpArm(a.armA, b.armA, w), armB: lerpArm(a.armB, b.armB, w), armAFront: w > 0.5 ? b.armAFront : a.armAFront,
    footA: lerpFoot(a.footA, b.footA, w), footB: lerpFoot(a.footB, b.footB, w),
    breath: lerp(a.breath, b.breath, w), sq: lerp(a.sq, b.sq, w), air: lerp(a.air, b.air, w), shrug: lerp(a.shrug, b.shrug, w),
  };
}
const A = (s: number, e: number, hand = 'relax', ik?: [number, number] | null): Arm => ({ s, e, hand, ik: ik || null, ikW: 1 });

function faceEvents(sc: ActorScript) {
  if (sc._f) return sc._f;
  const ev: { t: number; face: number }[] = [];
  for (const m of sc.moves) ev.push({ t: m.t0, face: m.face ?? (Math.sign(m.x1 - m.x0) || sc.face) });
  for (const k of sc.look) if (k.face) ev.push({ t: k.t, face: k.face });
  ev.sort((a, b) => a.t - b.t);
  return (sc._f = ev);
}

export function evalActor(sc: ActorScript, t: number): Frame {
  const def = sc.def;
  // ---------------- position
  let x = sc.x0, dist = 0, cur: Move | null = null, u = 0;
  for (const m of sc.moves) {
    const back = m.face !== undefined && Math.sign(m.x1 - m.x0) !== m.face;
    const sg = back ? -1 : 1;
    if (t >= m.t1) { x = m.x1; dist += Math.abs(m.x1 - m.x0) * sg; }
    else if (t > m.t0) { u = (t - m.t0) / (m.t1 - m.t0); const q = trap(u); x = lerp(m.x0, m.x1, q); dist += Math.abs(m.x1 - m.x0) * q * sg; cur = m; break; }
    else break;
  }
  const speed = cur ? (Math.abs(cur.x1 - cur.x0) / (cur.t1 - cur.t0)) * trapD(u) : 0;
  const styleName = cur?.style || 'walk';
  const st = STY[styleName] || STY.walk;
  // facing + turn
  let face: 1 | -1 = sc.face, tc = -9;
  for (const ev of faceEvents(sc)) if (t >= ev.t) { if (ev.face !== face) tc = ev.t; face = ev.face as 1 | -1; }
  // ---------------- look keys
  let gx = 0.5, gy = 0, yaw = 0.45;
  {
    const ks = sc.look; let idx = -1;
    for (let i = 0; i < ks.length; i++) if (ks[i].t <= t) idx = i;
    if (idx >= 0) {
      const k = ks[idx], p = idx > 0 ? ks[idx - 1] : { gx: 0.5, gy: 0, yaw: 0.45 };
      const w = sm((t - k.t) / (k.tr ?? 0.25));
      gx = lerp(p.gx, k.gx, w); gy = lerp(p.gy, k.gy, w); yaw = lerp(p.yaw ?? 0.45, k.yaw ?? 0.45, w);
    }
    const id = sc.id.length * 1.7;
    gx += 0.05 * Math.sin(t * 2.1 + id) + 0.03 * Math.sin(t * 5.3 + id);
    gy += 0.04 * Math.sin(t * 1.7 + id * 2);
  }
  if (t - tc < 0.18 && t >= tc) yaw *= sm((t - tc) / 0.18);
  // ---------------- face
  let F: Face = NEUTRAL;
  {
    const ks = sc.emo;
    if (!sc.fc) sc.fc = ks.map((k) => emoFace(k.e, k.i, def));
    let idx = -1;
    for (let i = 0; i < ks.length; i++) if (ks[i].t <= t) idx = i;
    if (idx >= 0) {
      const prev = idx > 0 ? sc.fc[idx - 1] : emoFace('neutral', 0, def);
      F = lerpFace(prev, sc.fc[idx], sm((t - ks[idx].t) / (ks[idx].tr ?? 0.3)));
    } else F = emoFace('neutral', 0, def);
  }
  // ---------------- speech
  let mouth: Viseme = { open: 0, round: 0, wide: 0 }, speaking = false;
  for (const ln of sc.lines) if (t >= ln.t0 && t <= ln.t1) { mouth = visemeAt(ln.units, t); speaking = true; }

  // ---------------- idle pose
  const seed = sc.id.length * 3.1;
  const idle = basePose();
  idle.yaw = yaw;
  {
    const wsh = Math.sin(t * 0.55 + seed) * 0.8 + Math.sin(t * 0.23 + seed * 2) * 0.4;
    idle.hx = wsh * 5; idle.hy = 0.6 + Math.abs(wsh) * 1.6;
    idle.breath = Math.sin(t * 1.9 + seed);
    idle.lean = 0.012 * Math.sin(t * 0.7 + seed) + (speaking ? 0.01 : 0);
    idle.headRoll = 0.02 * Math.sin(t * 0.9 + seed);
    idle.armA = A(-0.07 + 0.02 * idle.breath, 0.12); idle.armB = A(0.1 + 0.025 * idle.breath, 0.2);
    idle.footA = { x: -17, lift: 0, ang: 0 }; idle.footB = { x: 17 + (wsh > 0.3 ? 2 : 0), lift: 0, ang: 0 };
    idle.shrug = idle.breath * 0.7;
  }
  // ---------------- locomotion pose
  const loco = basePose(); loco.yaw = yaw;
  const back = cur?.face !== undefined && Math.sign(cur.x1 - cur.x0) !== cur.face;
  const stride = st.S / st.beta;
  const phase = dist / stride + (sc.id.length * 0.13);
  const fa = walkFoot(phase, st.S, st.beta, st.lift), fb = walkFoot(phase + 0.5, st.S, st.beta, st.lift);
  loco.footA = fa; loco.footB = fb;
  const bobPh = Math.cos(4 * Math.PI * (phase - st.beta / 2));
  loco.hy = 5 + st.crouch + st.bob * (0.5 - 0.5 * bobPh) * (styleName === 'run' ? 0.6 : 1) + (styleName === 'run' ? 8 * (0.5 + 0.5 * bobPh) * -0.0 : 0);
  loco.lean = st.lean * (back ? -0.5 : 1);
  loco.bend = st.slump * 0.012;
  loco.headPitch = st.head * 0.6; loco.headRoll = 0.02 * Math.sin(phase * TAU);
  const swA = fb.x / st.S, swB = fa.x / st.S;
  const flexA = 0.12 + st.elbow * (0.45 + 0.55 * clamp(swA * 0.5 + 0.5)), flexB = 0.12 + st.elbow * (0.45 + 0.55 * clamp(swB * 0.5 + 0.5));
  loco.armA = A(swA * st.swing * 1.1 - 0.05, flexA, styleName === 'run' || styleName === 'angry' ? 'fist' : 'relax');
  loco.armB = A(swB * st.swing * 1.1 + 0.05, flexB, styleName === 'run' || styleName === 'angry' ? 'fist' : 'relax');
  loco.breath = Math.sin(phase * TAU * 2) * 0.5;
  if (styleName === 'strut') loco.shrug = 2;
  const wMove = sm(speed / 28);
  let pose = lerpPose(idle, loco, wMove);
  if (wMove > 0.2) pose.hx = lerp(pose.hx, 0, 0.5);
  const stepIdx = Math.floor((phase + 0.0) * 2);
  let yOff = 0;

  // anchors (before gestures)
  const S = sc.scale * def.height;
  const yBase = sc.yFn ? sc.yFn(t) : sc.y;
  let rig0 = solveRig(def, pose);
  const loc = (wx: number, wy: number): [number, number] => [((wx - x) * face) / S, (wy - yBase) / S];

  // speaking energy
  if (speaking) {
    pose.headPitch += 0.28 * mouth.open;
    pose.headRoll += 0.015 * Math.sin(t * 3.1);
    pose.armB = lerpArm(pose.armB, A(pose.armB.s + 0.12 * mouth.open, pose.armB.e + 0.15 * mouth.open, pose.armB.hand), wMove > 0.5 ? 0 : 0.6);
  }

  // ---------------- acts
  const acts = sc.acts.filter((a) => t >= a.t0 - 0.001 && t <= a.t1 + 0.35);
  for (const a of acts) {
    const dur = a.t1 - a.t0, lt = t - a.t0;
    const w = clamp(Math.min(lt / (a.p?.inT ?? 0.22), (dur - lt) / (a.p?.outT ?? 0.3) + 0), 0, 1);
    const ww = sm(w);
    if (t > a.t1) continue;
    rig0 = solveRig(def, pose);
    const C = rig0.C, SC = rig0.SC, Hh = rig0.H;
    const p = a.p || {};
    const arms = (aa: Arm | null, bb: Arm | null) => { if (aa) pose.armA = lerpArm(pose.armA, aa, ww); if (bb) pose.armB = lerpArm(pose.armB, bb, ww); };
    const lerpP = (k: 'lean' | 'headRoll' | 'headPitch' | 'bend' | 'hy' | 'hx' | 'shrug' | 'headYaw' | 'yaw', v: number) => { pose[k] = lerp(pose[k], v, ww); };
    const add = (k: 'lean' | 'headRoll' | 'headPitch' | 'bend' | 'hy' | 'hx' | 'shrug' | 'headYaw', v: number) => { pose[k] += v * ww; };
    const tr = Math.sin(lt * 38) * 0.02;
    switch (a.name) {
      case 'explain': { const q = Math.sin(lt * 5.2); arms(A(0.5 + 0.12 * Math.sin(lt * 5.2 + 1.3), 1.0, 'open'), A(1.0 + 0.32 * q, 1.05, 'open')); add('lean', 0.03); add('headPitch', 0.15 * q); break; }
      case 'explainB': { const q = Math.sin(lt * 5.2); arms(null, A(1.0 + 0.32 * q, 1.05, 'open')); add('headPitch', 0.12 * q); break; }
      case 'point': arms(null, A(1.55 + 0.08 * Math.sin(lt * 8), 0.05, 'point')); add('lean', 0.05); break;
      case 'pointUp': arms(null, A(2.7 + 0.06 * Math.sin(lt * 7), 0.1, 'point')); add('lean', -0.02); add('headPitch', -0.3); break;
      case 'pointDown': arms(null, A(0.75, 0.15, 'point')); add('lean', 0.08); break;
      case 'pointAt': { const [lx, ly] = loc(p.wx, p.wy); arms(null, A(1.2, 0.1, 'point', [lx, ly])); add('lean', 0.04); break; }
      case 'warn': arms(null, A(2.45, 0.75 + 0.15 * Math.sin(lt * 10), 'point')); add('headRoll', 0.05); break;
      case 'shock': { arms(A(1.8 + tr * 3, 0.8, 'open'), A(2.05 + tr * 3, 0.85, 'open')); lerpP('lean', -0.12); add('headPitch', -0.4); add('shrug', 6); break; }
      case 'gasp': { arms(A(0.3, 1, 'open', [C.x + 8, C.y + 34]), A(0.4, 1, 'open', [C.x + 24, C.y + 30])); pose.armAFront = true; add('lean', -0.06); add('shrug', 5); break; }
      case 'cheeks': { arms(A(0.3, 1, 'open', [C.x - 2, C.y + 22]), A(0.4, 1, 'open', [C.x + 26, C.y + 20])); pose.armAFront = true; add('headPitch', -0.2); break; }
      case 'ears': { arms(A(0.3, 1, 'flat', [C.x - 30, C.y + 8]), A(0.4, 1, 'flat', [C.x + 4, C.y + 6])); pose.armAFront = true; add('shrug', 8); add('headRoll', 0.08); break; }
      case 'think': { arms(A(0.4, 1.2, 'fist', [SC.x + 34, SC.y + 56]), A(0.4, 1, 'fist', [C.x + 22, C.y + 44])); pose.armAFront = true; add('headRoll', -0.07); break; }
      case 'chin': { arms(null, A(0.4, 1, 'fist', [C.x + 22, C.y + 44])); add('headRoll', -0.07); break; }
      case 'chest': arms(null, A(0.4, 1, 'open', [SC.x + 8, SC.y + 40])); add('headPitch', 0.25); break;
      case 'facepalm': arms(null, A(0.4, 1, 'open', [C.x + 14, C.y + 2])); add('headPitch', 0.5); add('lean', 0.06); break;
      case 'hips': arms(A(-0.6, 1.3, 'fist', [Hh.x - 36, Hh.y - 16]), A(0.6, 1.3, 'fist', [Hh.x + 36, Hh.y - 16])); add('headPitch', -0.15); break;
      case 'shrug': { arms(A(0.6, 1.35, 'open'), A(0.7, 1.35, 'open')); add('shrug', 9); add('headRoll', 0.1); break; }
      case 'handsOut': { const q = Math.sin(lt * 4); arms(A(0.8 + 0.05 * q, 0.9, 'open'), A(1.15 + 0.05 * q, 0.7, 'open')); add('headRoll', -0.08); break; }
      case 'thumb': arms(null, A(1.3, 1.25, 'thumb')); add('headRoll', 0.06); break;
      case 'cheer': { const q = Math.sin(lt * 12); arms(A(2.6 + 0.2 * q, 0.2, 'open'), A(2.8 - 0.2 * q, 0.2, 'open')); add('hy', -3 * Math.abs(q)); break; }
      case 'proud': { arms(A(-0.35, 1.2, 'fist', [Hh.x - 34, Hh.y - 22]), A(0.55, 1.1, 'fist', [Hh.x + 34, Hh.y - 22])); add('lean', -0.04); add('headPitch', -0.3); break; }
      case 'wheel': {
        const cx = p.wx, cy = p.wy, r = p.r ?? 26, an = (p.a0 ?? 0) + lt * (p.rate ?? 2.2);
        const [lx1, ly1] = loc(cx + Math.cos(an) * r, cy + Math.sin(an) * r), [lx2, ly2] = loc(cx + Math.cos(an + Math.PI) * r, cy + Math.sin(an + Math.PI) * r);
        arms(A(0.8, 0.6, 'grip', [lx2, ly2]), A(0.9, 0.6, 'grip', [lx1, ly1]));
        const eff = Math.sin(lt * (p.rate ?? 2.2)) * 0.03; add('lean', 0.14 + eff); add('hy', 8); add('headRoll', 0.04); break;
      }
      case 'reach': {
        const q = ez(clamp(lt / (dur * (p.k ?? 0.6)))), q2 = p.ease === 1 ? q : q * q * (3 - 2 * q);
        const [lx, ly] = loc(lerp(p.x0, p.x1, q2), lerp(p.y0, p.y1, q2));
        const a2 = A(0.8, 0.6, 'grip', [lx, ly]);
        arms(p.both ? a2 : null, a2); add('lean', 0.12 * (p.str ?? 1) * (0.4 + 0.6 * q2)); add('hy', 6 * (p.str ?? 1)); break;
      }
      case 'hold': { const [lx, ly] = loc(p.wx, p.wy); const a2 = A(0.8, 0.6, p.hand === 1 ? 'open' : 'grip', [lx, ly]); arms(p.both ? a2 : null, a2); break; }
      case 'eat': {
        const q = 0.5 + 0.5 * Math.sin(lt * 6.5), [lx, ly] = [C.x + 18, C.y + 36];
        const tx = lerp(SC.x + 26, lx, q), ty = lerp(SC.y + 60, ly, q);
        arms(null, A(0.5, 1, 'fist', [tx, ty])); add('headPitch', 0.1 + 0.2 * q); break;
      }
      case 'brace': { const [lx, ly] = loc(p.wx, p.wy); arms(null, A(1.4, 0.3, 'grip', [lx, ly])); add('hy', 8); break; }
      case 'nod': add('headPitch', 0.7 * Math.sin(lt * 10) * Math.max(0, 1 - lt / dur)); break;
      case 'shake': add('headYaw', 0.4 * Math.sin(lt * 12) * (1 - lt / dur * 0.5)); add('headRoll', 0.06 * Math.sin(lt * 12)); break;
      case 'tilt': add('headRoll', p.v ?? 0.12); break;
      case 'backStep': add('lean', -0.12); break;
      case 'crouch': add('hy', p.d ?? 20); add('lean', 0.1); break;
      case 'lean': add('lean', p.v ?? 0.1); break;
      case 'stumble': {
        const k = Math.exp(-lt * 2.2), sw = Math.sin(lt * 11);
        arms(A(1.7 + sw * 0.7, 0.4, 'open'), A(1.9 - sw * 0.7, 0.4, 'open')); add('lean', (p.dir ?? 1) * 0.28 * k * (0.6 + 0.4 * Math.cos(lt * 8))); add('hy', 10 * k);
        pose.footA.x -= 12 * k; pose.footB.x += 14 * k; break;
      }
      case 'balance': {
        const k = (p.k ?? 1) * (1 - 0.5 * lt / dur), sw = Math.sin(lt * 6);
        arms(A(-1.1, 0.2, 'open'), A(1.8 + 0.2 * sw, 0.2, 'open')); add('hy', 12 * k); add('lean', 0.1 * sw * k + (p.bias ?? 0));
        pose.footA.x -= 8; pose.footB.x += 10; add('headRoll', -0.05 * sw); break;
      }
      case 'sit': {
        const sx = p.sx ?? 0, sh = p.h ?? 78;
        const sitW = ww;
        pose.hx = lerp(pose.hx, -2, sitW); pose.hy = lerp(pose.hy, HIP_H - sh, sitW);
        pose.footA = { x: lerp(pose.footA.x, sx + 62, sitW), lift: lerp(pose.footA.lift, 0, sitW), ang: lerp(pose.footA.ang, 0, sitW) };
        pose.footB = { x: lerp(pose.footB.x, sx + 74, sitW), lift: lerp(pose.footB.lift, 0, sitW), ang: lerp(pose.footB.ang, 0, sitW) };
        pose.lean = lerp(pose.lean, 0.05, sitW); pose.armA = lerpArm(pose.armA, A(0.55, 1.0, 'relax'), sitW * 0.8);
        break;
      }
      case 'jump': {
        const H0 = p.h ?? 80, D = p.d ?? 0.5, ant = 0.28, land = 0.3;
        if (lt < ant) { const k = sm(lt / ant); pose.hy += 34 * k; pose.lean += 0.14 * k; pose.armA = A(-0.9 * k, 0.3, 'fist'); pose.armB = A(-0.8 * k, 0.3, 'fist'); pose.sq = 0.1 * k; }
        else if (lt < ant + D) { const q = (lt - ant) / D; const hgt = H0 * 4 * q * (1 - q); yOff = -hgt; pose.air = hgt; pose.hy = 4 + 6; pose.footA = { x: -6, lift: 34 * Math.min(1, hgt / 20), ang: 0.3 }; pose.footB = { x: 16, lift: 24 * Math.min(1, hgt / 20), ang: 0.2 }; pose.armA = A(2.5, 0.3, 'open'); pose.armB = A(2.7, 0.2, 'open'); pose.sq = -0.07 * (1 - q) ; pose.lean = -0.04; }
        else if (lt < ant + D + land) { const k = 1 - (lt - ant - D) / land; pose.hy += 30 * k * k; pose.sq = 0.12 * k; pose.lean += 0.1 * k; pose.armA = A(0.9 * k, 0.5, 'relax'); pose.armB = A(1.0 * k, 0.5, 'relax'); }
        break;
      }
      case 'dance': {
        const bt = t * (p.bpm ?? 120) / 60, s1 = Math.sin(Math.PI * bt), c2 = Math.cos(2 * Math.PI * bt);
        const dw = ww;
        pose.hy += (6 - 6 * c2) * dw; pose.hx += 10 * s1 * dw; pose.lean += 0.05 * s1 * dw;
        pose.footA = { ...pose.footA, lift: 10 * Math.max(0, s1) * dw }; pose.footB = { ...pose.footB, lift: 10 * Math.max(0, -s1) * dw };
        arms(A(1.9 + 0.8 * s1, 0.7, 'open'), A(1.9 - 0.8 * s1, 0.7, 'open')); add('headRoll', 0.1 * s1); break;
      }
      case 'lookDown': add('headPitch', 0.6); add('lean', 0.05); break;
      case 'yaw': lerpP('yaw', p.v ?? 0.1); break;
    }
  }
  const finalY = yBase + yOff * S;
  // ---------------- face contributions to the head
  pose.headRoll += F.roll * 0.6;
  pose.headPitch += 0; // F.pitch applied in drawHead
  // ---------------- blink
  const bt = blinkTimes(sc.id, sc.extraBlinks);
  const blink = blinkAt(bt, t);
  // ---------------- dynamics + footsteps
  const vf = speed * (cur ? Math.sign(cur.x1 - cur.x0) * face : 0);
  sc.dyn.step(t, vf, pose.headRoll, (pose.hy - 5) * -0.12);
  if (wMove > 0.45 && hooks.on) {
    const key = sc.id; const last = lastStep.get(key); const lt0 = lastT.get(key) ?? -9;
    if (last !== undefined && stepIdx !== last && t - lt0 > 0 && t - lt0 < 0.15) hooks.step(sc.surface || 'steel', (sc.vol ?? 0.5) * (styleName === 'sneak' ? 0.4 : styleName === 'run' ? 1.3 : 1));
    lastStep.set(key, stepIdx);
  } else lastStep.set(sc.id, stepIdx);
  lastT.set(sc.id, t);
  const rig = solveRig(def, pose);
  return { sc, x, y: finalY, S, face, pose, F, rig, gx, gy, blink, mouth, speaking, speed, moveW: wMove };
}
const lastStep = new Map<string, number>();
const lastT = new Map<string, number>();

export function toWorld(fr: Frame, lx: number, ly: number): [number, number] { return [fr.x + fr.face * fr.S * lx, fr.y + fr.S * ly]; }
export function handWorld(fr: Frame, i: 0 | 1): [number, number] { const a = fr.rig.arms[i]; return toWorld(fr, a.wx, a.wy); }
export function headWorld(fr: Frame): [number, number] { return toWorld(fr, fr.rig.C.x, fr.rig.C.y); }

export function drawActor(ctx: CanvasRenderingContext2D, fr: Frame, props?: { A?: (c: CanvasRenderingContext2D) => void; B?: (c: CanvasRenderingContext2D) => void }, time = 0, back = false) {
  ctx.save();
  ctx.translate(fr.x, fr.y);
  ctx.scale(fr.face * fr.S, fr.S);
  const amp = fr.F.vein > 0.4 || fr.F.mOpen > 0.5 ? 1.2 : 1;
  drawChar(ctx, fr.sc.def, fr.pose, fr.F, { time: time || 0, dyn: fr.sc.dyn, gx: fr.gx, gy: fr.gy, mouth: fr.mouth, blink: fr.blink, props, back, speakAmp: amp });
  ctx.restore();
}
