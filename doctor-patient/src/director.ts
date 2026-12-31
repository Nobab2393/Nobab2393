import { clamp, lerp, sstep, spring, noise1, hash, mulberry, PI } from './gfx';
import { CharDef, CharState, DOCTOR, PATIENT, Pose, Skel, solve, HandSt } from './rig';
import { Face, NEUTRAL, parseExpr, lerpFace, speakFace } from './face';
import { visemeAt, estSpeech } from './lipsync';
import { blendPose, idlePose, sitPose, gaitPose, gaitHands, Style, gesture, GName, makeOv, OvDef, applyOv, SitOpts } from './motion';

// ───────────────────────── layout (world units, 1080-wide frame at zoom 1) ─────────────────────────
export const LAY = {
  floorY: 1420, dX: 370, dY: 1500, pX: 770, pY: 1530,
  deskL: 330, deskR: 700, deskTop: 1236,
  doorX: 1100, doorW: 230, doorTop: 640, doorBottom: 1436,
  stoolX: 848, chairX: 292,
  handX: 610, handY: 1150,
};
export const scFor = (y: number) => 1 + (y - 1500) * 0.0009;

// ───────────────────────── script lines ─────────────────────────
export interface LineDef { id: string; who: 'D' | 'P'; text: string; min: number; kind?: 'say' | 'vo' | 'off'; vol?: number; key?: string[] }
export interface Line extends LineDef { t0: number; t1: number; s0: number; s1: number; kind: 'say' | 'vo' | 'off' }

export function schedule(defs: LineDef[], start = 0.3, gap = 0.1): Line[] {
  let t = start;
  return defs.map((d) => {
    const sp = estSpeech(d.text);
    const dur = Math.max(d.min, sp + 0.42);
    const l: Line = { ...d, kind: d.kind ?? 'say', t0: t, t1: t + dur, s0: t + 0.12, s1: t + dur - 0.22 };
    t += dur + gap;
    return l;
  });
}

// ───────────────────────── gaze ─────────────────────────
interface Gz { yaw: number; pitch: number; gx: number; gy: number }
const GZ: Record<string, Gz> = {
  other: { yaw: 0.64, pitch: 0, gx: 0.12, gy: 0 },
  cam: { yaw: 0.04, pitch: 0, gx: -0.1, gy: 0 },
  down: { yaw: 0.5, pitch: 1.1, gx: 0.1, gy: 0.75 },
  up: { yaw: 0.5, pitch: -1.0, gx: 0.1, gy: -0.8 },
  away: { yaw: 0.2, pitch: 0.2, gx: -0.4, gy: 0.1 },
  back: { yaw: -0.5, pitch: 0, gx: 0.1, gy: 0 },
  side: { yaw: 0.2, pitch: 0, gx: 0.7, gy: 0 },
  far: { yaw: 0.95, pitch: 0, gx: 0.3, gy: 0 },
  desk: { yaw: 0.55, pitch: 0.9, gx: 0.2, gy: 0.5 },
};

// ───────────────────────── tracks ─────────────────────────
interface BaseOut { x: number; y: number; dir: 1 | -1; sc: number; pose: Pose; hN?: HandSt; hF?: HandSt; yaw?: number; vx: number }
interface BaseAct { t0: number; t1: number; blend: number; fn: (t: number) => BaseOut }
interface FKey { t: number; f: Face; tr: number }
interface GKey { t: number; g: Gz; tr: number }

export class Track {
  acts: BaseAct[] = [];
  ovs: OvDef[] = [];
  fk: FKey[] = [];
  gk: GKey[] = [];
  blinks: number[] = [];
  cur = 0;
  dist = 0;
  sitCfg: SitOpts = {};
  habit: Partial<Face>;
  extra?: (t: number) => { sw: number; tie: number };
  hideAfter = 1e9;
  constructor(public def: CharDef, public x: number, public y: number, public dir: 1 | -1, public sc: number, public seed: number) {
    this.habit = def.id === 'D' ? { bRy: 0.07, mcr: 0.04 } : { moff: 0.08, bLy: -0.04 };
    const r = mulberry(seed * 977 + 13);
    let tt = 0.6 + r() * 1.5;
    while (tt < 130) {
      this.blinks.push(tt);
      if (r() < 0.14) this.blinks.push(tt + 0.3);
      tt += 2 + r() * 2;
    }
  }
  private push(t1: number, blend: number, fn: (t: number) => BaseOut) {
    this.acts.push({ t0: this.cur, t1, blend, fn });
    this.cur = t1;
  }
  stand(t1: number, blend = 0.2) {
    const { x, y, dir, sc, seed } = this;
    this.push(t1, blend, (t) => ({ x, y, dir, sc, pose: idlePose(t, seed), vx: 0 }));
  }
  sit(t1: number, blend = 0.2) {
    const { x, y, dir, sc, seed, sitCfg } = this;
    this.push(t1, blend, (t) => ({ x, y, dir, sc, pose: sitPose(t, seed, sitCfg), vx: 0 }));
  }
  sitDown(t1: number) {
    const { x, y, dir, sc, seed, sitCfg } = this;
    const t0 = this.cur;
    this.push(t1, 0.05, (t) => {
      const u = clamp((t - t0) / (t1 - t0), 0, 1);
      const p = blendPose(idlePose(t, seed), sitPose(t, seed, sitCfg), sstep(clamp((u - 0.1) / 0.85, 0, 1)));
      p.lean += 26 * Math.sin(PI * Math.pow(u, 0.8));
      p.hp += 8 * Math.sin(PI * u);
      return { x, y, dir, sc, pose: p, vx: 0 };
    });
  }
  standUp(t1: number) {
    const { x, y, dir, sc, seed, sitCfg } = this;
    const t0 = this.cur;
    this.push(t1, 0.05, (t) => {
      const u = clamp((t - t0) / (t1 - t0), 0, 1);
      const p = blendPose(sitPose(t, seed, sitCfg), idlePose(t, seed), sstep(clamp((u - 0.05) / 0.85, 0, 1)));
      p.lean += 30 * Math.sin(PI * Math.pow(u, 0.7));
      p.hp += 8 * Math.sin(PI * u);
      return { x, y, dir, sc, pose: p, vx: 0 };
    });
  }
  turn(t1: number, nd: 1 | -1) {
    const { x, y, sc, seed } = this;
    const od = this.dir, t0 = this.cur;
    this.dir = nd;
    this.push(t1, 0.05, (t) => {
      const u = clamp((t - t0) / (t1 - t0), 0, 1);
      const d = u < 0.5 ? od : nd;
      return { x, y, dir: d, sc, pose: idlePose(t, seed), yaw: 0.55 - 0.5 * Math.sin(PI * u), vx: 0 };
    });
  }
  walk(t1: number, x1: number, style: Style = 'normal', y1?: number, sc1?: number) {
    const x0 = this.x, y0 = this.y, sc0 = this.sc, d0 = this.dist, t0 = this.cur, seed = this.seed;
    const yy = y1 ?? y0;
    const ss = sc1 ?? (y1 !== undefined ? scFor(yy) : sc0);
    const len = Math.hypot(x1 - x0, yy - y0);
    const dir: 1 | -1 = Math.abs(x1 - x0) < 1 ? this.dir : x1 > x0 ? 1 : -1;
    this.dir = dir;
    const [hN, hF] = gaitHands(style);
    this.push(t1, 0.22, (t) => {
      const u = clamp((t - t0) / (t1 - t0), 0, 1);
      const f = 0.35 * u + 0.65 * sstep(u);
      const df = (0.35 + 0.65 * 6 * u * (1 - u)) / (t1 - t0);
      const x = lerp(x0, x1, f);
      return { x, y: lerp(y0, yy, f), dir, sc: lerp(sc0, ss, f), pose: gaitPose(d0 + f * len, t, style, seed), hN, hF, vx: (x1 - x0) * df };
    });
    this.x = x1; this.y = yy; this.sc = ss; this.dist = d0 + len;
  }
  run(t1: number, x1: number, y1?: number, sc1?: number) { this.walk(t1, x1, 'run', y1, sc1); }
  baseAt(t: number): BaseOut {
    const a = this.acts;
    let i = a.length - 1;
    if (t < a[a.length - 1].t1) { i = 0; while (i < a.length - 1 && t >= a[i].t1) i++; }
    const act = a[i];
    const out = act.fn(clamp(t, act.t0, Math.max(act.t0, act.t1 + 100)));
    if (i > 0 && act.blend > 0 && t < act.t0 + act.blend) {
      const prev = a[i - 1].fn(a[i - 1].t1);
      const k = sstep((t - act.t0) / act.blend);
      out.pose = blendPose(prev.pose, out.pose, k);
      if (k < 0.5) { out.hN = prev.hN; out.hF = prev.hF; }
    }
    return out;
  }
  ov(o: OvDef) { this.ovs.push(o); return this; }
  g(name: GName, t0: number, dur: number, side: 'N' | 'F' = 'N', extra?: { fin?: number; fout?: number }) { this.ovs.push(gesture(name, side, t0, dur, extra)); return this; }
  ex(t: number, spec: string, tr = 0.18) { this.fk.push({ t, f: parseExpr(spec), tr }); }
  gz(t: number, name: string, tr = 0.22) { this.gk.push({ t, g: GZ[name] ?? GZ.other, tr }); }
  blink(...ts: number[]) { this.blinks.push(...ts); }
  finalize() {
    this.fk.sort((a, b) => a.t - b.t);
    this.gk.sort((a, b) => a.t - b.t);
    this.ovs.sort((a, b) => a.t0 - b.t0);
    this.blinks.sort((a, b) => a - b);
  }
  private evalF(i: number, t: number, depth = 0): Face {
    if (i < 0) return NEUTRAL;
    const k = this.fk[i];
    const s = k.t - k.tr;
    if (t >= k.t) return k.f;
    const prev = i > 0 && (s >= this.fk[i - 1].t || depth > 2) ? this.fk[i - 1].f : this.evalF(i - 1, Math.min(t, s), depth + 1);
    return lerpFace(prev, k.f, sstep((t - s) / k.tr));
  }
  faceAt(t: number): Face {
    let i = -1;
    for (let j = 0; j < this.fk.length; j++) { if (this.fk[j].t - this.fk[j].tr <= t) i = j; else break; }
    return { ...this.evalF(i, t) };
  }
  gazeAt(t: number): Gz {
    let i = -1;
    for (let j = 0; j < this.gk.length; j++) { if (this.gk[j].t - this.gk[j].tr <= t) i = j; else break; }
    if (i < 0) return GZ.other;
    const k = this.gk[i];
    const prev = i > 0 ? this.gk[i - 1].g : GZ.other;
    const u = sstep((t - (k.t - k.tr)) / k.tr);
    return { yaw: lerp(prev.yaw, k.g.yaw, u), pitch: lerp(prev.pitch, k.g.pitch, u), gx: lerp(prev.gx, k.g.gx, u), gy: lerp(prev.gy, k.g.gy, u) };
  }
  blinkAt(t: number) {
    // eyelids fully close for 1–2 frames, then open — continues during walking / running / fighting
    for (let i = this.blinks.length - 1; i >= 0; i--) {
      const d = t - this.blinks[i];
      if (d < -0.01) continue;
      if (d > 0.15) return 1;
      const u = d / 0.15;
      return u < 0.38 ? 1 - u / 0.38 : (u - 0.38) / 0.62;
    }
    return 1;
  }
}

// ───────────────────────── scenario / frame ─────────────────────────
export interface Shot { x: number; y: number; z: number }
export interface CamSeg { t0: number; t1: number; a: Shot; b: Shot }
export interface SfxEv { t: number; name: string; vol?: number }
export interface Item { kind: 'paper' | 'book'; holder?: 'D' | 'P'; hand?: 'N' | 'F'; x?: number; y?: number; rot?: number }
export interface WorldState {
  door: number; chairX: number; chairRot: number; stoolX: number; stoolRot: number; deskShake: number; slam: number; loud: number; boom: number; endCard: number;
}
export interface Scenario {
  name: string; duration: number; lines: Line[]; tracks: Track[]; cam: CamSeg[]; shakes: { t: number; amp: number }[];
  world: (t: number) => WorldState; items: (t: number) => Item[]; sfx: SfxEv[]; present: ('D' | 'P')[];
}
export interface Frame {
  t: number; chars: { def: CharDef; st: CharState; sk: Skel }[]; cam: { x: number; y: number; z: number; shake: number; sx: number; sy: number };
  world: WorldState; items: Item[]; line: Line | null; speaking: 'D' | 'P' | null; scenario: Scenario;
}

export type Spans = Record<string, { s0: number; s1: number }>;

function evalTrack(tr: Track, t: number, lines: Line[], env: any, spans?: Spans) {
  const b = tr.baseAt(t);
  const pose = { ...b.pose };
  const hands = { N: (b.hN ?? 'relax') as HandSt, F: (b.hF ?? 'relax') as HandSt };
  const g = tr.gazeAt(t);
  pose.hyaw = g.yaw;
  pose.hp += g.pitch * 7;
  for (const ov of tr.ovs) applyOv(pose, ov, t, hands, env);
  let face = tr.faceAt(t);
  for (const k of Object.keys(tr.habit) as (keyof Face)[]) face[k] += tr.habit[k] as number;
  const sd = tr.seed;
  face.bLy += 0.05 * Math.sin(t * 0.9 + sd);
  face.bRy += 0.05 * Math.sin(t * 0.7 + sd * 2);
  face.gx += g.gx + 0.06 * noise1(t * 1.7, sd);
  face.gy += g.gy + 0.05 * noise1(t * 1.3, sd + 4);
  let speaking = false;
  for (const l of lines) {
    if (l.kind !== 'say' || l.who !== tr.def.id) continue;
    const sp = spans?.[l.id];
    const s0 = sp ? sp.s0 : l.s0, s1 = sp ? sp.s1 : l.s1;
    if (t >= s0 && t <= s1) {
      const vis = visemeAt(l.text, (t - s0) / Math.max(0.2, s1 - s0));
      face = speakFace(face, vis, (l.vol ?? 1) * (0.92 + 0.08 * Math.sin(t * 9)));
      speaking = true;
    }
  }
  const m = tr.blinkAt(t);
  face.lidL *= m;
  face.lidR *= m;
  // secondary motion: spring-driven follow-through from body velocity
  const vxl = (tt: number) => {
    const o = tr.baseAt(tt);
    return (o.vx * o.dir) / 650;
  };
  const sw = -spring(vxl, t, 11, 0.32);
  const ex = tr.extra?.(t) ?? { sw: 0, tie: 0 };
  const hairSw = clamp(sw * 0.8 + ex.sw, -1, 1);
  const flap = clamp(sw * 1.1 + ex.tie * 0.3, -1, 1);
  const tieSw = clamp(sw * 1.2 + 0.07 * Math.sin(t * 1.4 + sd) + ex.tie, -1.2, 1.2);
  const gamSw = clamp(sw * 1.1 + 0.08 * Math.sin(t * 1.1 + sd) + ex.tie, -1.2, 1.2);
  const vy = (tt: number) => {
    const o = tr.baseAt(tt).pose;
    return (o.hy + o.dy) / 20;
  };
  const hairLift = clamp(spring((tt) => (vy(tt) - vy(tt - 0.05)) * 20, t, 14, 0.3) * 0.05, -1, 1);
  const st: CharState = {
    x: b.x, y: b.y, dir: b.dir, s: b.sc, bodyYaw: b.yaw ?? 0.55, view: '3q', pose, handN: hands.N, handF: hands.F,
    face, t, hairSw, hairLift, flap, tieSw, gamSw,
  };
  const sk = solve(tr.def, st);
  return { st, sk, speaking };
}

export function evalFrame(sc: Scenario, t: number, spans?: Spans): Frame {
  const env: any = { sk: {} };
  const chars: Frame['chars'] = [];
  let speaking: 'D' | 'P' | null = null;
  // P first (D's IK may need P's skeleton, e.g. grabbing the collar)
  const order = [...sc.tracks].sort((a, b) => (a.def.id === 'P' ? -1 : 1) - (b.def.id === 'P' ? -1 : 1));
  for (const tr of order) {
    if (t > tr.hideAfter) continue;
    const r = evalTrack(tr, t, sc.lines, env, spans);
    env.sk[tr.def.id] = r.sk;
    env.st = env.st || {};
    env.st[tr.def.id] = r.st;
    chars.push({ def: tr.def, st: r.st, sk: r.sk });
    if (r.speaking) speaking = tr.def.id;
  }
  chars.sort((a, b) => (a.def.id === 'D' ? -1 : 1) - (b.def.id === 'D' ? -1 : 1));
  // camera
  let cx = sc.cam[0].a.x, cy = sc.cam[0].a.y, cz = sc.cam[0].a.z;
  for (const s of sc.cam) {
    if (t < s.t0) break;
    const u = sstep((t - s.t0) / Math.max(0.01, s.t1 - s.t0));
    cx = lerp(s.a.x, s.b.x, u); cy = lerp(s.a.y, s.b.y, u); cz = lerp(s.a.z, s.b.z, u);
  }
  let sh = 0;
  for (const s of sc.shakes) {
    const d = t - s.t;
    if (d >= 0 && d < 1.2) sh += s.amp * Math.exp(-d * 6.5);
  }
  const cam = { x: cx, y: cy, z: cz, shake: sh, sx: sh * 14 * Math.sin(t * 61), sy: sh * 12 * Math.sin(t * 53 + 1) };
  // subtitle line (stays up slightly after speech ends, never overlaps the next)
  let line: Line | null = null;
  for (const l of sc.lines) if (t >= l.t0 && t <= l.t1 + 0.05) line = l;
  return { t, chars, cam, world: sc.world(t), items: sc.items(t), line, speaking, scenario: sc };
}

// ───────────────────────── helpers for the scripts ─────────────────────────
type Beat = {
  ex?: [number, string, number?][];
  gz?: [number, string][];
  g?: [number, GName, 'N' | 'F', number][];
  bl?: number[];
};
function applyBeat(tr: Track, l: Line, b: Beat | undefined) {
  if (!b) return;
  const T = (f: number) => l.t0 + f * (l.t1 - l.t0);
  b.ex?.forEach(([f, s, tr_]) => tr.ex(T(f), s, tr_ ?? 0.18));
  b.gz?.forEach(([f, s]) => tr.gz(T(f), s));
  b.g?.forEach(([f, n, side, d]) => tr.g(n, T(f), d, side));
  b.bl?.forEach((f) => tr.blink(T(f)));
}

const decay = (events: number[], t: number, k: number) => {
  let s = 0;
  for (const e of events) { const d = t - e; if (d >= 0) s += Math.exp(-d * k); }
  return s;
};

// ═════════════════════════════ THE EPISODE ═════════════════════════════
export const EPISODE_LINES: LineDef[] = [
  { id: 'e0', who: 'D', text: 'জি, বলুন। কী সমস্যা আপনার?', min: 3, key: ['সমস্যা'] },
  { id: 'e1', who: 'P', text: 'Doctor সাহেব, আমার ভুলে যাওয়ার রোগ আছে।', min: 2, key: ['ভুলে যাওয়ার রোগ'] },
  { id: 'e2', who: 'D', text: 'কবে থেকে এই রোগ?', min: 2, key: ['কবে'] },
  { id: 'e3', who: 'P', text: 'কোন রোগ?', min: 1, key: ['কোন রোগ'] },
  { id: 'e4', who: 'D', text: 'একদম বকবাস করবেন না!', min: 2, vol: 1.2, key: ['বকবাস'] },
  { id: 'e5', who: 'P', text: 'কী হলো, ইমাম সাহেব?', min: 1, key: ['ইমাম সাহেব'] },
  { id: 'e6', who: 'D', text: 'আরে, আমি ইমাম না! আমি doctor!', min: 2, vol: 1.2, key: ['ইমাম না', 'doctor'] },
  { id: 'e7', who: 'P', text: 'তাহলে ইমাম সাহেব কোথায়?', min: 1, key: ['কোথায়'] },
  { id: 'e8', who: 'D', text: 'আরে তুমি কি একটু...', min: 1 },
  { id: 'e9', who: 'P', text: 'Doctor সাহেব, এর চিকিৎসা...', min: 1, key: ['চিকিৎসা'] },
  { id: 'e10', who: 'D', text: 'কিসের চিকিৎসা?', min: 1, key: ['কিসের'] },
  { id: 'e11', who: 'P', text: 'আমার ভুলে যাওয়ার রোগের।', min: 2, key: ['ভুলে যাওয়ার রোগের'] },
  { id: 'e12', who: 'D', text: 'আপনার তো মনে আছে!', min: 1, vol: 1.1, key: ['মনে আছে'] },
  { id: 'e13', who: 'P', text: 'কী মনে আছে, ইমাম সাহেব?', min: 2, key: ['মনে আছে'] },
  { id: 'e14', who: 'D', text: 'আরে, এটাকে কে আমার ওপর ছেড়ে দিয়েছে?', min: 2, vol: 1.15, key: ['ছেড়ে দিয়েছে'] },
  { id: 'e15', who: 'P', text: 'কী ছেড়ে দিয়েছে, doctor সাহেব?', min: 1, key: ['ছেড়ে'] },
  { id: 'e16', who: 'D', text: 'আচ্ছা, এটা বলুন — আপনার বিয়ে হয়েছে?', min: 2, key: ['বিয়ে'] },
  { id: 'e17', who: 'P', text: 'জি, doctor সাহেব, হয়েছে।', min: 2, key: ['হয়েছে'] },
  { id: 'e18', who: 'D', text: 'তাহলে নিজের বউয়ের সঙ্গে একটু সময় কাটান। ভালো লাগবে আপনার।', min: 3, key: ['বউয়ের সঙ্গে', 'ভালো লাগবে'] },
  { id: 'e19', who: 'P', text: 'ঠিক আছে। কিন্তু আপনার বউ রাগ করবে না তো?', min: 2, key: ['আপনার বউ'] },
  { id: 'e20', who: 'D', text: 'আরে! নিজের বউয়ের সঙ্গে সময় কাটান!', min: 2, vol: 1.3, key: ['নিজের বউয়ের'] },
  { id: 'e21', who: 'P', text: 'আমার বিয়ে কবে হলো, ইমাম সাহেব?', min: 2, key: ['বিয়ে কবে'] },
  { id: 'e22', who: 'D', text: 'এখানেই আছড়ে পেটাব তোকে, সব পাগলামি নেমে যাবে!', min: 2, vol: 1.4, key: ['আছড়ে পেটাব'] },
  { id: 'e23', who: 'P', text: 'রাগ করছেন কেন, ইমাম সাহেব? আপনি ওষুধ লিখে দিন, আমি চলে যাচ্ছি।', min: 3, key: ['ওষুধ'] },
  { id: 'e24', who: 'D', text: 'এই নিন। আবার এই নোংরা মুখ নিয়ে এখানে আসবেন না।', min: 2, vol: 1.15, key: ['নোংরা মুখ'] },
  { id: 'e25', who: 'P', text: 'আপনার কত হলো, doctor সাহেব?', min: 1, key: ['কত'] },
  { id: 'e26', who: 'D', text: 'পাঁচশো টাকা।', min: 1, key: ['পাঁচশো টাকা'] },
  { id: 'e27', who: 'P', text: 'পাঁচশো বাচ্চা হয়ে গেছে আপনার? কোন মোটর লাগানো, doctor সাহেব?', min: 2, vol: 1.1, key: ['পাঁচশো বাচ্চা', 'মোটর'] },
  { id: 'e28', who: 'D', text: 'আরে, আমার ফি পাঁচশো টাকা হয়েছে। ওটা দিন।', min: 1, key: ['ফি', 'ওটা দিন'] },
  { id: 'e29', who: 'P', text: 'আমরা আপনার ফি কেন দেব? আপনি কি আমাদের হারিয়ে যাওয়া বাপ নাকি?', min: 2, key: ['কেন দেব', 'বাপ'] },
  { id: 'e30', who: 'D', text: 'যে ওষুধ লিখেছি, তার ফি।', min: 0, key: ['ওষুধ'] },
  { id: 'e31', who: 'P', text: 'কিসের ওষুধ, ইমাম সাহেব?', min: 0, key: ['কিসের ওষুধ'] },
  { id: 'e32', who: 'D', text: 'তোর পাইলসের।', min: 0, key: ['পাইলসের'] },
  { id: 'e33', who: 'P', text: 'কিন্তু আমার তো ভুলে যাওয়ার রোগ!', min: 0, key: ['ভুলে যাওয়ার রোগ'] },
  { id: 'e34', who: 'D', text: 'হ্যাঁ, তো ওষুধই তো দিচ্ছি।', min: 0, key: ['ওষুধই'] },
  { id: 'e35', who: 'P', text: 'কিসের ওষুধ?', min: 0, key: ['কিসের ওষুধ'] },
  { id: 'e36', who: 'D', text: 'ভাগ এখান থেকে! ভাগ!', min: 1.6, vol: 1.5, key: ['ভাগ'] },
];

const SHOTS: Record<string, Shot> = {
  wide: { x: 640, y: 1010, z: 1.0 },
  door: { x: 1010, y: 1130, z: 1.12 },
  two: { x: 585, y: 1150, z: 1.22 },
  twoT: { x: 585, y: 1140, z: 1.36 },
  D: { x: 430, y: 1085, z: 1.75 },
  P: { x: 730, y: 1130, z: 1.75 },
  Dc: { x: 425, y: 1030, z: 2.45 },
  Pc: { x: 735, y: 1090, z: 2.45 },
  dd: { x: 1050, y: 1180, z: 1.3 },
};
const push = (s: Shot, k: number): Shot => ({ x: s.x, y: s.y - (k - 1) * 40, z: s.z * k });

export function buildEpisode(): Scenario {
  const S = schedule(EPISODE_LINES, 0.35);
  const T = (i: number, f: number) => S[i].t0 + f * (S[i].t1 - S[i].t0);
  const D = new Track(DOCTOR, LAY.dX, LAY.dY, 1, 1.0, 1);
  const P = new Track(PATIENT, 1215, 1452, -1, scFor(1452), 2);
  D.sitCfg = { desk: { nx: LAY.dX + 92, ny: LAY.deskTop - 8, fx: LAY.dX + 56, fy: LAY.deskTop - 6 } };
  P.sitCfg = { stool: true };
  const sfx: SfxEv[] = [];
  const shakes: { t: number; amp: number }[] = [];
  const hits: number[] = [];
  const louds: number[] = [];
  const slams: number[] = [];

  // ── timing anchors
  const L36 = S[36];
  const tStandD = T(22, 0.02);        // doctor springs up
  const tGrab = tStandD + 0.5;
  const tRelease = T(23, 0.3);
  const tSitD = T(23, 0.5);
  const tPaperTear = T(24, 0.34);
  const tGive = T(24, 0.55);
  const tStandP = T(25, 0.15);
  const tD36 = L36.s0;                // doctor roars, stands
  const tPrun = tD36 + 0.95;
  const tDrun = tD36 + 1.15;
  const tPexit = tPrun + 1.25;
  const tDstop = tDrun + 1.45;
  const tThrow = tDstop + 0.5;
  const tLand = tThrow + 0.62;
  const tDwalk = tLand + 0.35;
  const tDoorPush = tDwalk + 0.95;
  const tDoorClose = tDoorPush + 0.1;
  const tSlam = tDoorClose + 0.42;
  const END = tSlam + 3.3;

  // ── PATIENT locomotion
  const tWalk1 = S[0].t1 - 0.5;
  P.stand(0.25);
  P.walk(tWalk1 - 0.5, LAY.pX, 'normal', LAY.pY, scFor(LAY.pY));
  P.stand(tWalk1 - 0.5 + 0.01);
  P.sitDown(S[0].t1 + 0.2);
  P.sit(tStandP);
  P.standUp(tStandP + 0.55);
  P.stand(tD36 + 0.3);
  // fear jump off the stool, turn and bolt for the door
  P.turn(tD36 + 0.62, 1);
  P.stand(tPrun);
  P.run(tPrun + 1.2, 1218, 1452, scFor(1452));
  P.run(tPexit + 1.0, 1250, 1408, 0.16);
  P.hideAfter = tPexit + 1.0;
  P.stand(END + 5);
  // NOTE: walk above got an extra stand() to keep the cursor consistent
  // ── DOCTOR locomotion
  D.sit(tStandD);
  D.standUp(tStandD + 0.42);
  D.stand(tSitD - 0.0001);
  D.sitDown(tSitD + 0.55);
  D.sit(tD36);
  D.standUp(tD36 + 0.4);
  D.stand(tDrun);
  D.walk(tDrun + 0.3, 455, 'run', 1590, scFor(1590)); // steps out around the near end of the desk (never through it)
  D.run(tDstop, 1010, 1562, scFor(1562));
  D.stand(tDwalk);
  D.walk(tDoorPush, 1128, 'angry', 1482, scFor(1482));
  D.stand(tSlam + 0.4);
  D.turn(tSlam + 1.0, -1);
  D.turn(tSlam + 1.5, 1);
  D.stand(END + 5);

  // ── one overlay helper: shared shake while grabbed
  const shakeAmt = (t: number) => (t > tGrab + 0.15 && t < tRelease ? Math.sin((t - tGrab) * 24) * sstep((t - tGrab - 0.15) / 0.12) * (1 - sstep((t - tRelease + 0.1) / 0.1)) : 0);

  // ── per-line acting (expression + gaze + gestures; listeners always act)
  const B: Record<number, { D?: Beat; P?: Beat }> = {
    0: {
      D: { ex: [[0, 'deadpan:.5'], [0.12, 'polite:.5'], [0.5, 'happy:.35 polite:.45']], gz: [[0, 'desk'], [0.14, 'other']], g: [[0.42, 'open', 'N', 1.3]], bl: [0.1] },
      P: { ex: [[0, 'worried:.25 innocent:.3'], [0.6, 'innocent:.5 polite:.3']], gz: [[0, 'other'], [0.6, 'other']] },
    },
    1: {
      P: { ex: [[0, 'worried:.5'], [0.5, 'sad:.55 innocent:.4']], gz: [[0, 'other'], [0.55, 'down']], g: [[0.45, 'scratch', 'N', 1.1]] },
      D: { ex: [[0, 'polite:.4'], [0.6, 'confused:.3 worried:.3']], gz: [[0, 'other']], g: [[0.3, 'nod', 'N', 0.8]], bl: [0.7] },
    },
    2: {
      D: { ex: [[0, 'thinking:.4'], [0.45, 'confused:.35 normal:.4']], gz: [[0, 'other'], [0.2, 'up'], [0.6, 'other']], g: [[0.15, 'chin', 'N', 1.4]] },
      P: { ex: [[0, 'worried:.4 innocent:.4']], gz: [[0, 'other']] },
    },
    3: {
      P: { ex: [[0, 'confused:.7 innocent:.5']], g: [[0.1, 'tilt', 'N', 0.8]], gz: [[0, 'other'], [0.6, 'up']], bl: [0.55] },
      D: { ex: [[0, 'normal:.3'], [0.35, 'shocked:.3', 0.1], [0.65, 'deadpan:.8']], gz: [[0, 'other']], bl: [0.4, 0.7] },
    },
    4: {
      D: { ex: [[0, 'annoyed:.5'], [0.18, 'angry:.9', 0.14], [0.7, 'angry:.7']], g: [[0.2, 'wag', 'N', 1.4]], gz: [[0, 'other']] },
      P: { ex: [[0, 'shocked:.5', 0.1], [0.35, 'scared:.5']], g: [[0.2, 'flinch', 'N', 0.9]], gz: [[0, 'other']], bl: [0.3] },
    },
    5: {
      P: { ex: [[0, 'confused:.5 innocent:.5'], [0.5, 'polite:.4 innocent:.5']], g: [[0.1, 'tilt', 'N', 1.0]], gz: [[0, 'up'], [0.5, 'other']] },
      D: { ex: [[0, 'annoyed:.4'], [0.3, 'shocked:.7', 0.1], [0.7, 'deadpan:.8 annoyed:.3']], g: [[0.3, 'recoil', 'N', 0.7]], gz: [[0, 'other']], bl: [0.55] },
    },
    6: {
      D: { ex: [[0, 'angry:.8'], [0.5, 'annoyed:.6 proud:.4']], g: [[0.4, 'self', 'N', 1.3]], gz: [[0, 'other'], [0.45, 'down'], [0.7, 'other']] },
      P: { ex: [[0, 'innocent:.5 confused:.4'], [0.65, 'awe:.4 innocent:.4']], g: [[0.6, 'nod', 'N', 0.7]], gz: [[0, 'other']] },
    },
    7: {
      P: { ex: [[0, 'confused:.7'], [0.4, 'thinking:.6'], [0.8, 'innocent:.6']], gz: [[0, 'back'], [0.4, 'up'], [0.8, 'other']], g: [[0.05, 'lean', 'N', 1.0]] },
      D: { ex: [[0, 'deadpan:.5'], [0.4, 'annoyed:.5'], [0.8, 'angry:.5']], gz: [[0, 'other'], [0.4, 'back'], [0.75, 'other']] },
    },
    8: {
      D: { ex: [[0, 'angry:.7'], [0.65, 'pain:.5']], g: [[0.35, 'facepalm', 'N', 1.6]], gz: [[0, 'other'], [0.4, 'down']] },
      P: { ex: [[0, 'innocent:.6']], gz: [[0, 'other']] },
    },
    9: {
      P: { ex: [[0, 'innocent:.6 worried:.3'], [0.7, 'hurt:.4']], g: [[0.1, 'lean', 'N', 1.2]], gz: [[0, 'other']] },
      D: { ex: [[0, 'pain:.5 bored:.3'], [0.5, 'annoyed:.5 bored:.4']], g: [[0.3, 'sigh', 'N', 1.0]], gz: [[0, 'down'], [0.7, 'other']] },
    },
    10: {
      D: { ex: [[0, 'confused:.6 annoyed:.3']], g: [[0.2, 'open', 'N', 0.9]], gz: [[0, 'other']] },
      P: { ex: [[0, 'innocent:.5']], gz: [[0, 'other']] },
    },
    11: {
      P: { ex: [[0, 'sad:.45'], [0.45, 'hurt:.6 innocent:.3']], g: [[0.4, 'chest', 'N', 1.2]], gz: [[0, 'other'], [0.5, 'down']] },
      D: { ex: [[0, 'annoyed:.5'], [0.55, 'thinking:.5']], gz: [[0, 'other'], [0.6, 'up']], bl: [0.5] },
    },
    12: {
      D: { ex: [[0, 'thinking:.4'], [0.2, 'shocked:.5 proud:.3', 0.1], [0.5, 'smirk:.6 proud:.5']], g: [[0.45, 'point', 'N', 1.0]], gz: [[0, 'up'], [0.25, 'other']], bl: [0.2] },
      P: { ex: [[0, 'confused:.4'], [0.5, 'confused:.6 innocent:.4']], gz: [[0, 'other']] },
    },
    13: {
      P: { ex: [[0, 'innocent:.7 confused:.5']], g: [[0.2, 'tilt', 'N', 1.4]], gz: [[0, 'other']], bl: [0.35] },
      D: { ex: [[0, 'smirk:.5'], [0.35, 'deadpan:.8'], [0.75, 'pain:.5']], g: [[0.6, 'headHold', 'N', 1.1]], gz: [[0, 'other'], [0.6, 'down']], bl: [0.4, 0.8] },
    },
    14: {
      D: { ex: [[0, 'pain:.5 angry:.4'], [0.5, 'angry:.7 pain:.4']], g: [[0.2, 'handsUp', 'N', 1.6]], gz: [[0, 'up']] },
      P: { ex: [[0, 'confused:.5'], [0.4, 'confused:.6 innocent:.4']], gz: [[0, 'other'], [0.3, 'up']] },
    },
    15: {
      P: { ex: [[0, 'confused:.6 innocent:.4']], g: [[0.3, 'shrug', 'N', 1.0]], gz: [[0, 'other']] },
      D: { ex: [[0, 'angry:.6'], [0.5, 'furious:.4 pain:.4']], g: [[0.3, 'fist', 'N', 1.0]], gz: [[0, 'down'], [0.5, 'other']] },
    },
    16: {
      D: { ex: [[0, 'determined:.5'], [0.28, 'polite:.7 annoyed:.3', 0.28], [0.8, 'polite:.6 suspicious:.3']], g: [[0.05, 'sigh', 'N', 0.8], [0.5, 'open', 'N', 1.2]], gz: [[0, 'down'], [0.3, 'other']] },
      P: { ex: [[0, 'innocent:.5'], [0.6, 'confused:.3 innocent:.4']], gz: [[0, 'other']] },
    },
    17: {
      P: { ex: [[0, 'proud:.5'], [0.2, 'happy:.5 love:.4 proud:.3']], g: [[0.4, 'nod', 'N', 0.9]], gz: [[0, 'other'], [0.5, 'up']] },
      D: { ex: [[0, 'polite:.5'], [0.6, 'happy:.4 polite:.4']], g: [[0.3, 'nod', 'N', 0.9]], gz: [[0, 'other']] },
    },
    18: {
      D: { ex: [[0, 'polite:.6'], [0.5, 'happy:.75'], [0.9, 'smirk:.5 happy:.3']], g: [[0.2, 'open', 'N', 1.6]], gz: [[0, 'other']] },
      P: { ex: [[0, 'polite:.4'], [0.45, 'love:.55 happy:.4'], [0.85, 'proud:.5 blush:.0']], g: [[0.3, 'nod', 'N', 1.0]], gz: [[0, 'other'], [0.5, 'up']] },
    },
    19: {
      P: { ex: [[0, 'happy:.5'], [0.4, 'worried:.6 innocent:.3']], g: [[0.45, 'lean', 'N', 1.0]], gz: [[0, 'other']] },
      D: { ex: [[0, 'happy:.4'], [0.6, 'shocked:.95', 0.12], [0.88, 'furious:.4', 0.2]], g: [[0.6, 'recoil', 'N', 0.9]], gz: [[0, 'other']], bl: [0.7] },
    },
    20: {
      D: { ex: [[0, 'angry:.85', 0.14], [0.5, 'furious:.8']], gz: [[0, 'other']] },
      P: { ex: [[0, 'scared:.6', 0.1], [0.5, 'scared:.4 innocent:.4']], g: [[0.15, 'flinch', 'N', 1.0]], gz: [[0, 'other']], bl: [0.25] },
    },
    21: {
      P: { ex: [[0, 'scared:.3'], [0.3, 'thinking:.7 innocent:.3']], g: [[0.35, 'count', 'N', 1.4]], gz: [[0, 'other'], [0.35, 'up']] },
      D: { ex: [[0, 'furious:.7'], [0.6, 'furious:1']], g: [[0.1, 'fist', 'N', 1.8]], gz: [[0, 'other']], bl: [0.4] },
    },
    22: {
      D: { ex: [[0, 'furious:1', 0.1]], gz: [[0, 'other']] },
      P: { ex: [[0, 'terrified:.8', 0.1], [0.55, 'terrified:1']], gz: [[0, 'other']] },
    },
    23: {
      P: { ex: [[0, 'terrified:.7'], [0.34, 'polite:.5 innocent:.5 scared:.3', 0.3], [0.7, 'innocent:.6 polite:.4']], gz: [[0, 'other']] },
      D: { ex: [[0, 'furious:1'], [0.3, 'furious:.8'], [0.6, 'annoyed:.7 pain:.3'] ], gz: [[0, 'other'], [0.55, 'desk']] },
    },
    24: {
      D: { ex: [[0, 'annoyed:.6'], [0.45, 'annoyed:.7'], [0.6, 'disgust:.7']], g: [[0.5, 'dismiss', 'N', 1.4]], gz: [[0, 'desk'], [0.38, 'other']] },
      P: { ex: [[0, 'innocent:.5'], [0.5, 'polite:.5']], gz: [[0, 'down'], [0.4, 'other']] },
    },
    25: {
      P: { ex: [[0, 'polite:.6 innocent:.4']], gz: [[0, 'other']] },
      D: { ex: [[0, 'deadpan:.6'], [0.4, 'greedy:.5']], g: [[0.3, 'rub', 'N', 0.8]], gz: [[0, 'other']] },
    },
    26: {
      D: { ex: [[0, 'greedy:.9']], g: [[0.2, 'five', 'N', 1.0]], gz: [[0, 'other']] },
      P: { ex: [[0, 'polite:.5'], [0.55, 'confused:.5']], gz: [[0, 'other']] },
    },
    27: {
      P: { ex: [[0, 'shocked:.9', 0.12], [0.5, 'awe:.6 confused:.4']], g: [[0.12, 'cheeks', 'N', 1.8]], gz: [[0, 'other']], bl: [0.4] },
      D: { ex: [[0, 'shocked:.6'], [0.45, 'deadpan:.9']], g: [[0.6, 'facepalm', 'N', 1.4]], gz: [[0, 'other']], bl: [0.35, 0.7] },
    },
    28: {
      D: { ex: [[0, 'annoyed:.7'], [0.5, 'greedy:.4 annoyed:.4']], g: [[0.45, 'give', 'N', 1.1]], gz: [[0, 'other']] },
      P: { ex: [[0, 'confused:.5']], gz: [[0, 'other']] },
    },
    29: {
      P: { ex: [[0, 'suspicious:.6'], [0.5, 'contempt:.5 proud:.4']], g: [[0.5, 'hip', 'N', 1.8]], gz: [[0, 'other']] },
      D: { ex: [[0, 'confused:.5'], [0.5, 'shocked:.6', 0.12], [0.85, 'furious:.7']], g: [[0.7, 'facepalm', 'N', 1.0]], gz: [[0, 'other']], bl: [0.45] },
    },
    30: {
      D: { ex: [[0, 'annoyed:.8 determined:.5']], g: [[0.2, 'wag', 'N', 1.0]], gz: [[0, 'other']] },
      P: { ex: [[0, 'innocent:.6']], gz: [[0, 'other']] },
    },
    31: {
      P: { ex: [[0, 'confused:.6 innocent:.6']], g: [[0.2, 'tilt', 'N', 1.0]], gz: [[0, 'other']] },
      D: { ex: [[0, 'pain:.5'], [0.5, 'pain:.7 annoyed:.4']], gz: [[0, 'other']], bl: [0.4] },
    },
    32: {
      D: { ex: [[0, 'deadpan:.95']], gz: [[0, 'other']], bl: [0.85] },
      P: { ex: [[0, 'shocked:.4'], [0.6, 'confused:.5']], gz: [[0, 'other']] },
    },
    33: {
      P: { ex: [[0, 'hurt:.5 confused:.5']], g: [[0.2, 'chest', 'N', 1.1]], gz: [[0, 'other']] },
      D: { ex: [[0, 'disgust:.4 pain:.5']], gz: [[0, 'other']], bl: [0.5] },
    },
    34: {
      D: { ex: [[0, 'pain:.6 polite:.4'], [0.5, 'angry:.8']], gz: [[0, 'other']] },
      P: { ex: [[0, 'confused:.5']], gz: [[0, 'other']] },
    },
    35: {
      P: { ex: [[0, 'innocent:.8']], g: [[0.1, 'tilt', 'N', 0.8]], gz: [[0, 'other']] },
      D: { ex: [[0, 'furious:.9'], [0.7, 'furious:1']], gz: [[0, 'other']], bl: [0.6] },
    },
    36: {
      D: { ex: [[0, 'furious:1', 0.1]], gz: [[0, 'other']] },
      P: { ex: [[0, 'terrified:1', 0.1]], gz: [[0, 'other'], [0.55, 'back']] },
    },
  };
  S.forEach((l, i) => {
    applyBeat(D, l, B[i]?.D);
    applyBeat(P, l, B[i]?.P);
  });

  // ── special choreography
  // entrance: door pushed open, patient walks in; doctor is writing, looks up
  D.ov(makeOv(0, 0.45, [{ u: 0, p: { hp: 16, lean: 9 } }, { u: 1, p: { hp: 14, lean: 9 } }], { hand: { N: 'grip' }, fn: (t, p, w) => { p.ikNx += Math.sin(t * 15) * 9 * w; p.ikNy += Math.cos(t * 19) * 2 * w; } }));
  P.ex(0, 'normal:.4 innocent:.3'); P.gz(0, 'other');
  D.ex(0, 'deadpan:.5'); D.gz(0, 'desk');
  P.ov(makeOv(0.05, S[0].t1 + 0.3, [{ u: 0, p: {} }], { fn: (t, p, w) => { p.hp += 2; void w; } }));
  P.g('nod', tWalk1 + 0.3, 0.6, 'N');

  // line 4: doctor wags finger, P flinches ; slam on 20
  const slamT20 = T(20, 0.22);
  D.ov(makeOv(slamT20 - 0.3, 0.65, [
    { u: 0, p: { ikN: 1 } }, { u: 0.4, p: { ikN: 0, sN: 138, eN: 58, lean: -5 } }, { u: 0.55, p: { ikN: 1, lean: 11, hp: 8 } }, { u: 1, p: { ikN: 1, lean: 7 } },
  ], { hand: { N: 'fist' }, fin: 0.1, fout: 0.3 }));
  const slamHit = slamT20 - 0.3 + 0.55 * 0.65;
  hits.push(slamHit); slams.push(slamHit); shakes.push({ t: slamHit, amp: 0.5 }); louds.push(slamHit); sfx.push({ t: slamHit, name: 'slam', vol: 1 });
  // line 15: doctor's fist on desk (small)
  hits.push(T(15, 0.38)); sfx.push({ t: T(15, 0.38), name: 'thud', vol: 0.5 });

  // line 22: doctor erupts, grabs the collar across the desk, shakes P
  D.ov(makeOv(tStandD + 0.25, tRelease - tStandD - 0.1, [
    { u: 0, p: { lean: 0 } },
    { u: 0.28, p: { lean: 66, hx: 38, hp: -4, hy: -12, ikN: 1, sF: 70, eF: 70 } },
    { u: 1, p: { lean: 62, hx: 38, hp: -4, hy: -12, ikN: 1 } },
  ], {
    hand: { N: 'grip', F: 'fist' }, fin: 0.12, fout: 0.3,
    fn: (t, p, w, env) => {
      const sk: Skel | undefined = env?.sk?.P;
      const st = env?.st?.P;
      if (!sk || !st) return;
      const c = sk.toWorld([sk.sho[0] + 6, sk.sho[1] - 8]);
      p.ikNx = c[0] + 0; p.ikNy = c[1];
      p.ikN = lerp(p.ikN, 1, w);
      p.lean += shakeAmt(t) * 2.5; p.hp += shakeAmt(t) * 3; p.hx += shakeAmt(t) * 4;
    },
  }));
  D.extra = (t) => ({ sw: shakeAmt(t) * 0.5, tie: shakeAmt(t) * 0.7 });
  P.extra = (t) => ({ sw: shakeAmt(t) * 0.9, tie: shakeAmt(t) * 0.8 });
  P.ov(makeOv(tStandD - 0.1, tRelease - tStandD + 0.3, [
    { u: 0, p: {} }, { u: 0.25, p: { lean: -10, hp: -8, hx: -12 } }, { u: 0.45, p: { lean: 36, hx: 10, hp: 2 } }, { u: 0.8, p: { lean: 34, hx: 10 } }, { u: 1, p: { lean: 8, hx: 0 } },
  ], {
    hand: { N: 'open', F: 'open' }, fin: 0.1, fout: 0.3,
    fn: (t, p, w) => {
      const s = shakeAmt(t);
      p.ht += s * 16; p.hp += s * 6; p.hyaw += s * 0.25; p.lean += s * 3; p.hx += s * 6;
      p.sN = lerp(p.sN, 70 + s * 8, w); p.eN = lerp(p.eN, 85, w); p.sF = lerp(p.sF, 62 + s * 8, w); p.eF = lerp(p.eF, 88, w);
    },
  }));
  shakes.push({ t: tStandD + 0.3, amp: 0.45 }); sfx.push({ t: tStandD + 0.12, name: 'chair', vol: 1 });
  louds.push(tStandD, tStandD + 0.3);
  for (let k = 0; k < 4; k++) { shakes.push({ t: tGrab + 0.2 + k * 0.17, amp: 0.2 }); sfx.push({ t: tGrab + 0.2 + k * 0.17, name: 'thud', vol: 0.4 }); }
  sfx.push({ t: tRelease + 0.1, name: 'thud', vol: 0.8 }); shakes.push({ t: tRelease + 0.1, amp: 0.3 });
  louds.push(tRelease);
  P.ov(makeOv(tRelease, 0.6, [{ u: 0, p: { lean: 34, hy: 0 } }, { u: 0.2, p: { lean: -6, hy: -18, hp: -6 } }, { u: 1, p: { lean: 6 } }], { fin: 0.05, fout: 0.3 })); // drops back onto the stool
  // doctor: seated again, chair slides back under him
  D.g('sigh', tSitD + 0.5, 1.2);

  // line 24: prescription written, torn off, handed over
  D.ov(makeOv(T(24, 0), tPaperTear - T(24, 0), [{ u: 0, p: { hp: 16, lean: 10 } }, { u: 1, p: { hp: 16, lean: 10 } }], { hand: { N: 'grip' }, fn: (t, p, w) => { p.ikNx += Math.sin(t * 22) * 12 * w; p.ikNy += Math.cos(t * 17) * 2 * w; } }));
  D.ov(makeOv(tPaperTear, 1.0, [
    { u: 0, p: { ikN: 1, lean: 8 } },
    { u: 0.28, p: { ikN: 1, ikNx: LAY.handX, ikNy: LAY.handY, lean: 16, hp: 2 } },
    { u: 0.8, p: { ikN: 1, ikNx: LAY.handX, ikNy: LAY.handY, lean: 16 } },
    { u: 1, p: { ikN: 0, lean: 6 } },
  ], { hand: { N: 'flat' }, fin: 0.1, fout: 0.3 }));
  sfx.push({ t: tPaperTear, name: 'paper', vol: 0.8 });
  P.ov(makeOv(tGive - 0.2, 1.1, [
    { u: 0, p: { ikN: 0 } },
    { u: 0.25, p: { ikN: 1, ikNx: LAY.handX + 8, ikNy: LAY.handY + 4, lean: 14 } },
    { u: 0.7, p: { ikN: 1, ikNx: LAY.handX + 8, ikNy: LAY.handY + 4, lean: 14 } },
    { u: 1, p: { ikN: 0, lean: 6, sN: 30, eN: 100 } },
  ], { hand: { N: 'flat' }, fin: 0.1, fout: 0.35 }));
  // paper held up like a prize after taking it
  P.g('chin', tStandP + 0.6, 1.2, 'F');

  // line 29: P defiant, stands tall — plus hip
  // line 36 : doctor roars + points at the door; patient leaps off the stool
  D.ov(makeOv(tD36 + 0.3, 1.0, [{ u: 0, p: { lean: 0 } }, { u: 0.3, p: { lean: 12, sN: 92, eN: 6, hp: -2 } }, { u: 1, p: { lean: 12, sN: 92, eN: 6 } }], { hand: { N: 'point' }, fin: 0.1, fout: 0.2 }));
  const jumpT = tD36 + 0.12;
  P.ov(makeOv(jumpT, 0.8, [
    { u: 0, p: { hy: 0 } },
    { u: 0.15, p: { hy: -50, lean: 18, sN: -40, eN: 30, sF: -50, eF: 30, sq: 0.08 } },
    { u: 0.38, p: { dy: 120, hy: 0, lean: -6, sN: 150, eN: 30, sF: 140, eF: 30, fny: 40, ffy: 55, fnx: 40, ffx: 10, sq: -0.07 } },
    { u: 0.75, p: { dy: 0, hy: -40, lean: 20, sq: 0.1 } },
    { u: 1, p: { hy: 0, sq: 0 } },
  ], { hand: { N: 'open', F: 'open' }, fin: 0.04, fout: 0.2 }));
  sfx.push({ t: jumpT + 0.35, name: 'whoosh', vol: 0.7 }); louds.push(tD36);
  shakes.push({ t: tD36 + 0.05, amp: 0.55 }); shakes.push({ t: jumpT + 0.6, amp: 0.25 });
  // doctor runs: throws the book
  const tBook = tDstop + 0.2;
  D.ov(makeOv(tDstop - 0.15, 1.05, [
    { u: 0, p: {} },
    { u: 0.3, p: { sF: 150, eF: 100, lean: -8, hy: -8 } },
    { u: 0.55, p: { sF: 170, eF: 70, lean: -10, hy: -8 } },
    { u: 0.72, p: { sF: 70, eF: 10, lean: 14, hy: -4 } },
    { u: 1, p: { sF: 40, eF: 30, lean: 8 } },
  ], { hand: { F: 'grip' }, fin: 0.05, fout: 0.3 }));
  const tRel = tDstop - 0.15 + 0.72 * 1.05;
  sfx.push({ t: tRel, name: 'whoosh', vol: 0.8 });
  // door push-close
  D.ov(makeOv(tDoorPush - 0.1, 0.9, [{ u: 0, p: {} }, { u: 0.4, p: { lean: 12 } }, { u: 1, p: { lean: 12 } }], {
    hand: { N: 'flat' }, fin: 0.1, fout: 0.2,
    fn: (t, p, w) => {
      const a = doorAngle(t);
      const ex = LAY.doorX + LAY.doorW - LAY.doorW * Math.cos((a * PI) / 180) * 0.97;
      p.ikNx = ex - 14; p.ikNy = 1180; p.ikN = lerp(p.ikN, 1, w);
    },
  }));
  // final deadpan to camera
  D.ex(tSlam + 0.2, 'annoyed:.6', 0.1); D.ex(tSlam + 1.0, 'deadpan:.8', 0.4); D.gz(tSlam + 1.0, 'cam', 0.4); D.blink(tSlam + 1.9, tSlam + 2.7);
  D.ex(tD36 + 1.1, 'furious:.8', 0.2); D.ex(tDstop + 0.5, 'furious:.9 pain:.3', 0.2);
  D.gz(tDrun, 'far', 0.15);
  P.ex(tD36 + 0.5, 'terrified:1', 0.1); P.gz(tD36 + 0.5, 'back');
  P.ex(tPexit, 'terrified:.8 pain:.2', 0.2);
  D.g('sigh', tSlam + 0.3, 1.2);
  D.g('laugh', tSlam + 0.0, 0.0001); // no-op safety

  // ── world functions
  const doorAngle = (t: number) => {
    let a = 28;
    if (t < 1.1) a = lerp(28, 88, sstep(t / 0.8)) + (t > 0.8 ? -Math.sin((t - 0.8) * 22) * 4 * Math.exp(-(t - 0.8) * 7) : 0);
    else a = 88;
    if (t >= tDoorClose) {
      const u = clamp((t - tDoorClose) / 0.42, 0, 1);
      a = lerp(88, 0, u * u * (1.2 - 0.2 * u));
      if (t > tSlam) a = Math.max(0, 7 * Math.exp(-(t - tSlam) * 9) * Math.abs(Math.sin((t - tSlam) * 24)));
    }
    return a;
  };
  const chairRollA = (t: number) => {
    // rolls back (momentum + friction), then he hooks it under him as he sits
    const k = 4.2, v = 560;
    if (t < tStandD + 0.2) return LAY.chairX;
    if (t < tSitD - 0.2) return LAY.chairX - (v / k) * (1 - Math.exp(-k * (t - tStandD - 0.2)));
    if (t < tSitD + 0.25) {
      const x0 = LAY.chairX - (v / k) * (1 - Math.exp(-k * (tSitD - 0.2 - tStandD - 0.2)));
      return lerp(x0, LAY.chairX, sstep((t - tSitD + 0.2) / 0.45));
    }
    if (t < tD36 + 0.1) return LAY.chairX;
    return LAY.chairX - (v / k) * (1 - Math.exp(-k * (t - tD36 - 0.1)));
  };
  sfx.push({ t: tSitD + 0.05, name: 'chair', vol: 0.7 }, { t: tD36 + 0.12, name: 'chair', vol: 1 });
  louds.push(tD36 + 0.1);
  const tStoolTip = jumpT + 0.45;
  const world = (t: number): WorldState => {
    const wob = Math.sin((t - 2.6) * 18) * Math.exp(-(t - 2.6) * 5) * 0.06 * (t > 2.6 ? 1 : 0)
      + (t > tRelease + 0.1 && t < tRelease + 1.2 ? Math.sin((t - tRelease) * 20) * Math.exp(-(t - tRelease) * 6) * 0.07 : 0);
    let stoolRot = wob, stoolX = LAY.stoolX;
    if (t > tStoolTip) {
      const u = t - tStoolTip;
      const fall = Math.min(1, u / 0.42);
      const bounce = u > 0.42 ? Math.exp(-(u - 0.42) * 7) * Math.abs(Math.sin((u - 0.42) * 14)) * 0.18 : 0;
      stoolRot = -(fall * fall) * 1.45 + bounce;
      stoolX = LAY.stoolX + 28 * fall;
    }
    const chairRot = Math.max(0, Math.sin(clamp((t - tStandD - 0.2) / 0.6, 0, 1) * PI)) * -0.09 * (t < tSitD - 0.2 ? 1 : 0)
      + (t > tD36 + 0.1 ? Math.sin(clamp((t - tD36 - 0.1) / 0.7, 0, 1) * PI) * -0.1 : 0);
    let ds = 0;
    for (const h of hits) { const d = t - h; if (d >= 0) ds += Math.exp(-d * 4.5) * Math.sin(d * 34); }
    let sl = 0;
    for (const h of slams) { const d = t - h; if (d >= 0) sl += Math.exp(-d * 2.8) * Math.sin(d * 11); }
    const dsl = t - tSlam;
    if (dsl >= 0) sl += 2.2 * Math.exp(-dsl * 2.2) * Math.sin(dsl * 12);
    const boom = dsl >= 0 ? Math.exp(-dsl * 5) : 0;
    return {
      door: doorAngle(t), chairX: chairRollA(t), chairRot, stoolX, stoolRot, deskShake: ds, slam: sl,
      loud: clamp(decay(louds, t, 2.2), 0, 1.2) + boom, boom, endCard: clamp((t - (END - 1.2)) / 1.0, 0, 1),
    };
  };
  sfx.push({ t: 0.05, name: 'doorOpen', vol: 1 }, { t: tSlam, name: 'doorSlam', vol: 1.2 }, { t: tLand, name: 'thud', vol: 0.5 }, { t: tLand + 0.25, name: 'thud', vol: 0.25 });
  sfx.push({ t: tStoolTip + 0.4, name: 'thud', vol: 0.8 });
  shakes.push({ t: tSlam, amp: 1.0 }); louds.push(tSlam);
  sfx.push({ t: tDoorPush, name: 'doorSwish', vol: 0.8 });
  sfx.push({ t: 2.6, name: 'stool', vol: 0.6 });

  // book: on desk → held in D's far hand → thrown (gravity) → bounces on the corridor floor
  const items = (t: number): Item[] => {
    const out: Item[] = [];
    if (t >= tPaperTear && t < tGive + 0.25) out.push({ kind: 'paper', holder: 'D', hand: 'N' });
    else if (t >= tGive + 0.25) out.push({ kind: 'paper', holder: 'P', hand: 'N' });
    if (t < tDstop - 0.3) out.push({ kind: 'book', x: 640, y: LAY.deskTop - 20, rot: 0 });
    else if (t < tRel) out.push({ kind: 'book', holder: 'D', hand: 'F' });
    else {
      const tr = bookTraj(t - tRel);
      out.push({ kind: 'book', x: tr.x, y: tr.y, rot: tr.rot });
    }
    return out;
  };
  let relPos: [number, number] | null = null;
  const getRel = () => {
    if (relPos) return relPos;
    const env: any = { sk: {}, st: {} };
    const r = evalTrack(D, tRel, S, env);
    const w = r.sk.toWorld(r.sk.arm.F.w);
    relPos = [w[0], w[1]];
    return relPos;
  };
  const bookTraj = (dt: number) => {
    const [x0, y0] = getRel();
    const T0 = tLand - tRel, tx = 1205, ty = 1430, g = 2600;
    const vx = (tx - x0) / T0, vy = (ty - y0 - 0.5 * g * T0 * T0) / T0;
    if (dt < T0) return { x: x0 + vx * dt, y: y0 + vy * dt + 0.5 * g * dt * dt, rot: dt * 14 };
    let tt = dt - T0, v = 700, x = tx + 20 * (1 - Math.exp(-tt * 3)), amp = 0;
    let h = 0;
    for (let b = 0; b < 3; b++) {
      const dur = (2 * v) / g;
      if (tt < dur) { h = v * tt - 0.5 * g * tt * tt; break; }
      tt -= dur; v *= 0.35; h = 0;
    }
    void amp;
    return { x, y: ty - h, rot: 14 * T0 + Math.min(dt - T0, 0.4) * 5 };
  };

  // camera plan
  const cam: CamSeg[] = [];
  const runs: [number, number, string, number][] = [
    [1, 1, 'two', 1.07], [2, 2, 'D', 1.06], [3, 3, 'P', 1.06], [4, 4, 'D', 1.07], [5, 5, 'P', 1.06], [6, 6, 'D', 1.06], [7, 8, 'two', 1.06],
    [9, 9, 'P', 1.05], [10, 10, 'D', 1.05], [11, 11, 'P', 1.07], [12, 12, 'D', 1.07], [13, 13, 'P', 1.06], [14, 14, 'D', 1.09], [15, 15, 'two', 1.05],
    [16, 16, 'D', 1.06], [17, 17, 'P', 1.06], [18, 18, 'two', 1.07], [19, 19, 'P', 1.09], [20, 20, 'D', 1.09], [21, 21, 'two', 1.06], [22, 22, 'twoT', 1.0],
    [23, 24, 'two', 1.05], [25, 25, 'P', 1.06], [26, 26, 'Dc', 1.07], [27, 27, 'Pc', 1.07], [28, 28, 'D', 1.06], [29, 29, 'P', 1.07], [30, 30, 'two', 1.05],
    [31, 31, 'P', 1.06], [32, 32, 'Dc', 1.06], [33, 33, 'P', 1.06], [34, 34, 'D', 1.08], [35, 35, 'P', 1.06],
  ];
  cam.push({ t0: 0, t1: S[0].t1 + 0.1, a: SHOTS.door, b: SHOTS.two });
  for (const [a, b, name, k] of runs) cam.push({ t0: S[a].t0 - 0.02, t1: S[b].t1 + 0.1, a: SHOTS[name], b: push(SHOTS[name], k) });
  cam.push({ t0: S[36].t0 - 0.02, t1: tD36 + 0.95, a: SHOTS.Dc, b: push(SHOTS.Dc, 1.08) });
  cam.push({ t0: tD36 + 0.95, t1: tD36 + 2.3, a: { x: 800, y: 1110, z: 1.3 }, b: { x: 1000, y: 1120, z: 1.18 } });
  cam.push({ t0: tD36 + 2.3, t1: tLand + 0.4, a: { x: 1000, y: 1120, z: 1.18 }, b: SHOTS.dd });
  cam.push({ t0: tLand + 0.4, t1: END + 5, a: SHOTS.dd, b: { x: 1040, y: 1120, z: 1.55 } });

  const sc: Scenario = {
    name: 'ডাক্তার ও ভুলোমনা রোগী', duration: END, lines: S, tracks: [D, P], cam, shakes, world, items, sfx, present: ['D', 'P'],
  };
  sc.tracks.forEach((t) => t.finalize());
  return sc;
}

// ═════════════════════════════ MOVEMENT + WORLD TEST (step 2) ═════════════════════════════
export function buildTest(): Scenario {
  const defs: LineDef[] = [
    { id: 'o1', who: 'P', kind: 'off', text: 'চোর! চোর! ধরো ধরো!', min: 1.1 },
    { id: 'vo1', who: 'P', kind: 'vo', text: 'সে বুঝল, আজকের দিনটা মোটেই ভালো যাবে না।', min: 2.6 },
    { id: 'd1', who: 'P', kind: 'say', text: 'আমি... কী যেন ভুলে গেছি!', min: 1.9 },
  ];
  const S = schedule(defs, 0.4);
  S[0].t0 = 2.85; S[0].t1 = 3.95; S[0].s0 = 2.9; S[0].s1 = 3.8;
  S[1].t0 = 6.15; S[1].t1 = 8.85; S[1].s0 = 6.3; S[1].s1 = 8.6;
  S[2].t0 = 9.0; S[2].t1 = 11.1; S[2].s0 = 9.2; S[2].s1 = 10.75;
  const P = new Track(PATIENT, 1215, 1452, -1, scFor(1452), 2);
  const sfx: SfxEv[] = [{ t: 0.05, name: 'doorOpen' }, { t: 2.9, name: 'gasp', vol: 0.6 }];
  const louds = [2.9];
  const shakes: { t: number; amp: number }[] = [];
  P.stand(0.95);
  P.walk(2.8, 760, 'normal', LAY.pY, scFor(LAY.pY));
  P.stand(3.0);
  // after the shock he jumps, then runs 3 steps toward the door and skids to a stop
  P.stand(3.95);
  P.run(5.2, 1000, LAY.pY - 10);
  P.stand(9.0);
  P.stand(14);
  const jt = 4.0;
  P.ov(makeOv(jt, 0.85, [
    { u: 0, p: { hy: 0 } },
    { u: 0.16, p: { hy: -56, lean: 20, sN: -40, eN: 30, sF: -50, eF: 30, sq: 0.09 } },
    { u: 0.4, p: { dy: 130, hy: 0, lean: -6, sN: 150, eN: 30, sF: 140, eF: 30, fny: 45, ffy: 60, fnx: 44, ffx: 10, sq: -0.07 } },
    { u: 0.76, p: { dy: 0, hy: -48, lean: 18, sq: 0.11 } },
    { u: 1, p: { hy: 0, sq: 0 } },
  ], { hand: { N: 'open', F: 'open' }, fin: 0.05, fout: 0.2 }));
  sfx.push({ t: jt + 0.35, name: 'whoosh', vol: 0.7 }, { t: jt + 0.78, name: 'thud', vol: 0.7 });
  P.g('recoil', 2.95, 0.7, 'N'); P.g('handsUp', 3.0, 0.9, 'N');
  P.g('sigh', 5.45, 0.9, 'N');
  // face acting
  P.ex(0, 'normal:.5 innocent:.3'); P.gz(0, 'other');
  P.ex(2.3, 'innocent:.4 polite:.3');
  P.ex(2.9, 'scared:.55', 0.05); // micro-expression flash
  P.ex(3.02, 'shocked:1', 0.1);
  P.ex(3.7, 'terrified:.8 pain:.2', 0.25);
  P.ex(4.25, 'scared:.5 determined:.3', 0.2);
  P.ex(5.5, 'worried:.5', 0.3);
  P.ex(6.1, 'worried:.55 ashamed:.2', 0.25);
  P.ex(7.4, 'dread:.8 hurt:.3', 0.3); // lands on the VO word "ভালো যাবে না"
  P.ex(8.5, 'sad:.4 worried:.4', 0.3);
  P.ex(9.05, 'confused:.6 innocent:.5', 0.2);
  P.ex(10.9, 'confused:.5 innocent:.4', 0.3);
  P.gz(2.8, 'back'); P.gz(3.6, 'up'); P.gz(5.5, 'down'); P.gz(7.3, 'down'); P.gz(8.9, 'cam', 0.3); P.gz(10.9, 'away', 0.3);
  P.blink(2.97, 3.35, 7.45, 8.7, 9.7);
  P.g('lean', 6.3, 0.8, 'N'); P.g('cringe', 7.35, 1.2, 'N');
  P.g('open', 9.25, 1.3, 'N');
  P.g('shrug', 10.0, 0.9, 'N');
  P.ov(makeOv(6.0, 3.0, [{ u: 0, p: { hyaw: 0.4 } }], { fn: (t, p, w) => { p.hp += 6 * w * sstep((t - 7.3) / 0.4); } }));
  // body turns to face the viewer for the direct line
  const worldTest = (t: number): WorldState => {
    const a = t < 1.0 ? lerp(28, 88, sstep(t / 0.8)) : 88;
    return { door: a, chairX: LAY.chairX, chairRot: 0, stoolX: LAY.stoolX, stoolRot: 0, deskShake: 0, slam: 0, loud: clamp(decay(louds, t, 1.6), 0, 1), boom: 0, endCard: 0 };
  };
  P.finalize();
  const cam: CamSeg[] = [
    { t0: 0, t1: 2.9, a: SHOTS.door, b: { x: 850, y: 1160, z: 1.15 } },
    { t0: 2.9, t1: 3.05, a: { x: 800, y: 1150, z: 1.55 }, b: { x: 800, y: 1140, z: 1.8 } },
    { t0: 3.6, t1: 5.4, a: { x: 800, y: 1170, z: 1.25 }, b: { x: 960, y: 1150, z: 1.22 } },
    { t0: 6.0, t1: 11.2, a: { x: 1000, y: 1120, z: 1.7 }, b: { x: 1000, y: 1110, z: 2.0 } },
  ];
  const sc: Scenario = { name: 'Movement + World Test', duration: 11.5, lines: S, tracks: [P], cam, shakes, world: worldTest, items: () => [], sfx, present: ['P'] };
  void hash;
  return sc;
}
