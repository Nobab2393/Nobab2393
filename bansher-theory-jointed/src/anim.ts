import { ANKLE, L, Pose, FootT, Prop, View, basePose, clamp, lerp, lerpPose, polar, reach, smooth } from "./rig";

export const ease = (u: number) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const mk = (o: Partial<Pose>): Pose => ({ ...basePose(), ...o });
const ft = (x: number, y = ANKLE, rot = 0): FootT => ({ x, y, rot });

// ───────── gesture key poses (hand targets are relative to the shoulder; x = forward)
export const KP: Record<string, Pose> = {
  rest: basePose(),
  shock: mk({ px: -6, py: 121, torso: -0.24, head: -0.16, armF: reach(34, -34, "open"), armB: reach(26, -50, "open"), footF: ft(4), footB: ft(-24) }),
  drop: mk({ py: 112, torso: 0.11, head: 0.2, armF: polar(0.04, 92), armB: polar(-0.1, 92), footF: ft(8), footB: ft(-16) }),
  think: mk({ torso: 0.04, head: 0.1, armF: reach(22, -6, "point"), armB: reach(24, 34, "fist") }),
  pointUp: mk({ torso: -0.06, head: -0.12, armF: reach(34, -96, "point"), armB: polar(-0.1, 92) }),
  hips: mk({ py: 119, torso: -0.05, head: -0.1, armF: reach(12, 70, "fist"), armB: reach(-4, 72, "fist"), footF: ft(18), footB: ft(-16) }),
  thumb: mk({ torso: -0.03, head: -0.05, armF: reach(48, -14, "thumb") }),
  wide: mk({ py: 120, torso: -0.14, head: -0.12, armF: reach(72, -42, "open"), armB: reach(62, -60, "open"), footF: ft(20), footB: ft(-18) }),
  sad: mk({ py: 111, torso: 0.17, head: 0.32, armF: reach(18, 22, "open"), armB: polar(0.0, 90), footF: ft(10), footB: ft(-12) }),
  wipe: mk({ py: 112, torso: 0.15, head: 0.28, armF: reach(24, -28, "fist"), armB: polar(0.0, 90) }),
  gasp: mk({ py: 120, torso: -0.14, head: -0.1, armF: reach(26, -20, "open"), armB: reach(20, 30, "fist"), footF: ft(6), footB: ft(-18) }),
  facepalm: mk({ py: 114, torso: 0.1, head: 0.24, armF: reach(18, -34, "open"), armB: polar(0.05, 92) }),
  reachOut: mk({ py: 116, torso: 0.14, head: 0.04, armF: reach(88, -14, "open"), armB: polar(-0.3, 90), footF: ft(26), footB: ft(-18) }),
  lookUp: mk({ torso: -0.05, head: -0.34, armF: polar(0.14, 92), armB: polar(-0.06, 92) }),
  phone: mk({ torso: -0.02, head: -0.2, armF: reach(36, -30, "fist"), armB: polar(0, 92) }),
  clasp: mk({ torso: 0.03, armF: reach(26, 32, "fist"), armB: reach(24, 36, "fist") }),
  cheer: mk({ py: 121, torso: -0.1, head: -0.1, armF: reach(30, -92, "fist"), armB: reach(18, -96, "fist"), footF: ft(18), footB: ft(-14) }),
  stiff: mk({ py: 119, torso: 0, head: 0, armF: polar(0.02, 93, "fist"), armB: polar(-0.02, 93, "fist"), footF: ft(8), footB: ft(-8) }),
  // front-view (host / direct-to-camera): armF = viewer-right, armB = viewer-left
  hOpen: mk({ armF: reach(36, 30, "open"), armB: reach(-36, 30, "open"), footF: ft(14), footB: ft(-14) }),
  hUp: mk({ armF: reach(16, -84, "point"), armB: reach(-6, 80, "relax"), footF: ft(14), footB: ft(-14) }),
  hChin: mk({ armF: reach(-20, -8, "point"), armB: reach(-8, 86, "relax"), head: 0.05, footF: ft(14), footB: ft(-14) }),
  hRest: mk({ armF: polar(0.08, 92), armB: polar(-0.08, 92), footF: ft(14), footB: ft(-14) }),
  hPointDown: mk({ py: 118, armF: reach(30, 66, "point"), armB: polar(-0.1, 92), head: 0.06, footF: ft(14), footB: ft(-14) }),
  hShrug: mk({ py: 117, head: 0.1, armF: reach(34, -8, "open"), armB: reach(-34, -8, "open"), footF: ft(14), footB: ft(-14) }),
  hHeart: mk({ py: 112, head: 0.2, armF: reach(-12, 14, "open"), armB: polar(-0.1, 90), footF: ft(14), footB: ft(-14) }),
};

// ───────── idle (breathing, weight shift)
export function idlePose(t: number): Pose {
  const p = basePose();
  const b = Math.sin((t * Math.PI * 2) / 3.4);
  p.py += b * 1.1;
  p.px = Math.sin((t * Math.PI * 2) / 6.1) * 2.5;
  p.torso = b * 0.01 + Math.sin((t * Math.PI * 2) / 6.1) * 0.012;
  p.head = Math.sin((t * Math.PI * 2) / 7.3) * 0.045;
  p.armF = polar(0.12 + Math.sin((t * Math.PI * 2) / 3.4 + 0.6) * 0.015, 92 + b * 0.8);
  p.armB = polar(-0.05 + Math.sin((t * Math.PI * 2) / 3.4 + 1.0) * 0.015, 92 + b * 0.8);
  return p;
}
function breathe(p: Pose, t: number, tremble = 0): Pose {
  const b = Math.sin((t * Math.PI * 2) / 3.2);
  const q: Pose = { ...p, armF: { ...p.armF }, armB: { ...p.armB }, footF: { ...p.footF }, footB: { ...p.footB } };
  q.py += b * 0.9;
  q.torso += b * 0.008;
  q.armF.y += b * 0.7; q.armB.y += b * 0.7;
  if (tremble > 0) {
    const s = Math.sin(t * 58), c = Math.cos(t * 49);
    q.px += s * tremble * 0.5; q.armF.x += c * tremble; q.armF.y += s * tremble * 0.8; q.armB.x += s * tremble; q.armB.y += c * tremble * 0.8; q.head += s * 0.01 * tremble;
  }
  return q;
}

// ───────── locomotion
export interface WalkStyle { S: number; beta: number; lift: number; py: number; bob: number; lean: number; swing: number; elbow: number; head: number; fist: boolean }
export const WALK: Record<string, WalkStyle> = {
  normal: { S: 70, beta: 0.6, lift: 16, py: 116, bob: 2.5, lean: 0.04, swing: 0.45, elbow: 0.25, head: 0, fist: false },
  sad: { S: 42, beta: 0.7, lift: 6, py: 109, bob: 1.2, lean: 0.18, swing: 0.14, elbow: 0.1, head: 0.28, fist: false },
  strut: { S: 80, beta: 0.58, lift: 18, py: 119, bob: 3.2, lean: -0.05, swing: 0.55, elbow: 0.32, head: -0.1, fist: true },
  tiptoe: { S: 46, beta: 0.62, lift: 14, py: 106, bob: 1.5, lean: 0.1, swing: 0.2, elbow: 0.4, head: 0.05, fist: false },
  fast: { S: 92, beta: 0.5, lift: 28, py: 110, bob: 4, lean: 0.13, swing: 0.8, elbow: 0.8, head: 0, fist: true },
  run: { S: 100, beta: 0.4, lift: 46, py: 102, bob: -9, lean: 0.3, swing: 1.0, elbow: 1.5, head: -0.12, fist: true },
  leave: { S: 56, beta: 0.64, lift: 10, py: 114, bob: 1.8, lean: 0.07, swing: 0.22, elbow: 0.2, head: 0.14, fist: false },
};
export const loopDist = (style: string) => WALK[style].S / WALK[style].beta;

function leg(ph: number, st: WalkStyle): { f: FootT; u: number } {
  const { S, beta, lift } = st;
  if (ph < beta) {
    const u = ph / beta;
    const rot = 0.3 * (1 - smooth(0, 0.3, u)) - 0.55 * smooth(0.72, 1, u);
    return { f: { x: S / 2 - S * u, y: ANKLE + 7 * smooth(0.75, 1, u), rot }, u: (S / 2 - S * u) / (S / 2) };
  }
  const u = (ph - beta) / (1 - beta);
  const e = ease(u);
  return { f: { x: -S / 2 + S * e, y: ANKLE + lift * Math.sin(Math.PI * Math.pow(u, 0.85)), rot: lerp(-0.55, 0.3, smooth(0, 1, u)) }, u: (-S / 2 + S * e) / (S / 2) };
}
const armFK = (th: number, e: number, fist: boolean) => {
  const a = th, b = th + e;
  return reach(L.upper * Math.sin(a) + L.fore * Math.sin(b), L.upper * Math.cos(a) + L.fore * Math.cos(b), fist ? "fist" : "relax");
};
export function locoPose(dist: number, st: WalkStyle): Pose {
  const D = st.S / st.beta;
  let ph = (dist / D) % 1; if (ph < 0) ph += 1;
  const A = leg(ph, st), B = leg((ph + 0.5) % 1, st);
  const p = basePose();
  p.py = st.py + st.bob * Math.cos(4 * Math.PI * (ph - st.beta / 2));
  p.footF = A.f; p.footB = B.f;
  p.footF = { ...A.f, x: A.f.x + 2 }; p.footB = { ...B.f, x: B.f.x - 2 };
  p.torso = st.lean + 0.015 * Math.sin(2 * Math.PI * ph);
  p.head = st.head - st.lean * 0.55 + 0.02 * Math.sin(4 * Math.PI * ph);
  p.armF = armFK(-A.u * st.swing, st.elbow, st.fist);
  p.armB = armFK(A.u * st.swing, st.elbow * 0.9, st.fist);
  return p;
}

// ───────── jump with anticipation, stretch, tuck, landing squash, recovery
export function jumpPose(u: number, H = 72, joy = true): Pose {
  const p = basePose();
  let J = 0, crouch = 0, tuck = 0, sq = 0, lean = 0, arm = 0;
  if (u < 0.25) { const k = ease(u / 0.25); crouch = -34 * k; sq = 0.07 * k; lean = 0.32 * k; arm = -k; }
  else if (u < 0.36) { const k = ease((u - 0.25) / 0.11); crouch = -34 * (1 - k); sq = lerp(0.07, -0.06, k); lean = lerp(0.32, -0.05, k); arm = lerp(-1, 1, k); }
  else if (u < 0.78) { const s = (u - 0.36) / 0.42; J = H * 4 * s * (1 - s); tuck = 34 * Math.sin(Math.PI * Math.min(1, s * 1.1)); sq = -0.05 * (1 - s); lean = -0.04; arm = 1; }
  else if (u < 0.9) { const k = (u - 0.78) / 0.12; crouch = -28 * Math.sin((k * Math.PI) / 2); sq = 0.09 * k; lean = 0.2 * k; arm = lerp(1, -0.2, k); }
  else { const k = ease((u - 0.9) / 0.1); crouch = -28 * (1 - k); sq = 0.09 * (1 - k); lean = 0.2 * (1 - k); arm = -0.2 * (1 - k); }
  p.py = 118 + crouch + J; p.torso = lean; p.head = -lean * 0.5; p.squash = sq;
  const air = J > 0.5;
  p.footF = { x: air ? 20 : 20, y: ANKLE + J + tuck, rot: air ? -0.3 : 0 };
  p.footB = { x: air ? -4 : -10, y: ANKLE + J + tuck * 0.8, rot: air ? 0.2 : 0 };
  if (arm >= 0) { p.armF = joy ? reach(lerp(14, 28, arm), lerp(80, -90, arm), "fist") : polar(0.4 * arm + 0.12, 92); p.armB = joy ? reach(lerp(6, 16, arm), lerp(84, -92, arm), "fist") : polar(0.3 * arm, 92); }
  else { p.armF = polar(0.12 + arm * 0.9, 92); p.armB = polar(-0.05 + arm * 0.9, 92); }
  return p;
}

// ───────── timeline segments
export interface Seg {
  t0: number; t1: number;
  a: "idle" | "walk" | "pose" | "seq" | "jump" | "greed" | "cheer" | "wave";
  k?: string; style?: string; keys?: [number, string][];
  x0?: number; x1?: number; facing?: 1 | -1; face?: string; look?: [number, number];
  view?: View; prop?: Prop; blend?: number; tremble?: number; sfx?: [number, string, number?][];
  H?: number; joy?: boolean; talk?: boolean;
  // resolved
  sx0?: number; sx1?: number; d0?: number; fc?: 1 | -1;
}

export function resolveTrack(segs: Seg[], x0: number, facing: 1 | -1 = 1): Seg[] {
  let x = x0, d = 0, fc = facing;
  for (const s of segs) {
    s.sx0 = s.x0 ?? x; s.sx1 = s.x1 ?? s.sx0; s.fc = s.facing ?? fc; s.d0 = d;
    d += (s.sx1 - s.sx0) * s.fc; x = s.sx1; fc = s.fc;
  }
  return segs;
}

export function segAt(segs: Seg[], t: number): { seg: Seg; i: number } {
  let i = 0;
  for (let j = 0; j < segs.length; j++) if (segs[j].t0 <= t) i = j;
  return { seg: segs[i], i };
}

export function segX(seg: Seg, t: number): number {
  const u = clamp((t - seg.t0) / Math.max(0.001, seg.t1 - seg.t0), 0, 1);
  return lerp(seg.sx0!, seg.sx1!, seg.a === "walk" ? u : ease(u));
}

function rawPose(seg: Seg, t: number): Pose {
  const lt = Math.max(0, t - seg.t0);
  const x = segX(seg, t);
  const dist = seg.d0! + (x - seg.sx0!) * seg.fc!;
  switch (seg.a) {
    case "walk": return locoPose(dist, WALK[seg.style ?? "normal"]);
    case "jump": return jumpPose(clamp(lt / (seg.t1 - seg.t0), 0, 1), seg.H ?? 72, seg.joy ?? true);
    case "cheer": { const p = jumpPose((lt * 1.5) % 1, 34, true); return p; }
    case "greed": {
      const p = breathe(mk({ torso: 0.1, head: 0.05, armF: reach(32, 26, "open"), armB: reach(28, 34, "open") }), t);
      const r = Math.sin(lt * 17) * 5;
      p.armF.x += r; p.armB.x -= r; p.px += Math.sin(lt * 9) * 0.0; p.py += Math.abs(Math.sin(lt * 6)) * 3;
      return p;
    }
    case "wave": {
      const p = breathe(KP.rest, t);
      p.armF = reach(40 + Math.sin(lt * 14) * 10, -70, "open");
      return p;
    }
    case "seq": {
      const ks = seg.keys!;
      if (lt <= ks[0][0]) return breathe(KP[ks[0][1]], t, seg.tremble);
      for (let i = 0; i < ks.length - 1; i++) {
        if (lt <= ks[i + 1][0]) { const u = ease((lt - ks[i][0]) / Math.max(0.001, ks[i + 1][0] - ks[i][0])); return breathe(lerpPose(KP[ks[i][1]], KP[ks[i + 1][1]], u), t, seg.tremble); }
      }
      return breathe(KP[ks[ks.length - 1][1]], t, seg.tremble);
    }
    case "pose": return breathe(KP[seg.k ?? "rest"], t, seg.tremble);
    default: { const p = idlePose(t); return p; }
  }
}

export function evalTrack(segs: Seg[], t: number): { pose: Pose; seg: Seg; x: number; dist: number } {
  const { seg, i } = segAt(segs, t);
  const cur = rawPose(seg, t);
  let pose = cur;
  const blend = seg.blend ?? 0.22;
  const lt = t - seg.t0;
  if (i > 0 && lt < blend) {
    const prev = segs[i - 1];
    pose = lerpPose(rawPose(prev, Math.min(t, prev.t1)), cur, ease(lt / blend));
  }
  const x = segX(seg, t);
  return { pose, seg, x, dist: seg.d0! + (x - seg.sx0!) * seg.fc! };
}
