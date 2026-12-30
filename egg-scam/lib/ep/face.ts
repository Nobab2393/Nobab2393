import { clamp, lerp, sstep, hash, lerpObj } from "./util";

export interface Face {
  browH: number; // + up
  browTilt: number; // + angry (inner down), - sad (inner up)
  browAsym: number; // + raises left brow / lowers right
  browArch: number;
  eyeOpen: number;
  eyeAsym: number; // + left eye more open than right
  wide: number;
  squint: number; // lower lid raise
  happy: number; // arched smiling eye
  lidTilt: number; // + angry slant, - sad slant
  pupil: number;
  lookX: number;
  lookY: number;
  dollar: number;
  mOpen: number;
  mWidth: number;
  smile: number;
  asym: number;
  teeth: number;
  tongue: number;
  round: number;
  blush: number;
  pale: number;
  tears: number;
  sweat: number;
  vein: number;
  flare: number;
  wrinkle: number;
  furrow: number;
  headTilt: number;
  headNod: number;
  yaw: number;
  chew: number;
  steam: number;
}

export const NEUTRAL: Face = {
  browH: 0, browTilt: 0, browAsym: 0, browArch: 0.3,
  eyeOpen: 1, eyeAsym: 0, wide: 1, squint: 0, happy: 0, lidTilt: 0,
  pupil: 1, lookX: 0, lookY: 0, dollar: 0,
  mOpen: 0, mWidth: 1, smile: 0.1, asym: 0, teeth: 0, tongue: 0, round: 0,
  blush: 0, pale: 0, tears: 0, sweat: 0, vein: 0, flare: 0, wrinkle: 0, furrow: 0,
  headTilt: 0, headNod: 0, yaw: 0.55, chew: 0, steam: 0,
};

const P = (o: Partial<Face>): Face => ({ ...NEUTRAL, ...o });

export const EXPR: Record<string, Face> = {
  neutral: P({}),
  mystery: P({ browH: -0.25, browTilt: 0.55, browAsym: 0.5, eyeOpen: 0.72, squint: 0.15, lidTilt: 0.35, smile: -0.1, mWidth: 0.9, headTilt: -0.07, pupil: 0.85, yaw: 0.05 }),
  mysteryGrin: P({ browH: 0.05, browTilt: 0.35, browAsym: 0.7, eyeOpen: 0.78, squint: 0.35, lidTilt: 0.25, smile: 0.75, asym: 0.55, mWidth: 1.05, headTilt: 0.08, yaw: 0.05, teeth: 0.2 }),
  serious: P({ browH: -0.3, browTilt: 0.5, eyeOpen: 0.85, lidTilt: 0.35, smile: -0.2, mWidth: 0.85 }),
  smile: P({ browH: 0.25, browTilt: -0.1, squint: 0.35, smile: 0.7, mWidth: 1.05, blush: 0.15, headTilt: 0.04 }),
  grin: P({ browH: 0.45, browTilt: -0.15, squint: 0.5, happy: 0.45, smile: 1.0, mWidth: 1.2, teeth: 1, mOpen: 0.18, blush: 0.25, headTilt: 0.06 }),
  joy: P({ browH: 0.7, squint: 0.55, happy: 0.85, smile: 1.1, mWidth: 1.3, teeth: 1, mOpen: 0.55, tongue: 0.4, blush: 0.35, headTilt: 0.08 }),
  wink: P({ browH: 0.4, browAsym: 0.6, eyeAsym: 1, squint: 0.4, smile: 0.9, asym: 0.4, mWidth: 1.15, teeth: 1, mOpen: 0.15, headTilt: 0.12 }),
  smirk: P({ browH: 0.1, browAsym: 0.8, browTilt: 0.15, eyeOpen: 0.75, squint: 0.2, smile: 0.55, asym: 0.9, mWidth: 0.95, headTilt: 0.07 }),
  greed: P({ browH: 0.55, browTilt: 0.2, wide: 1.3, dollar: 1, pupil: 1, smile: 1.0, mWidth: 1.25, teeth: 1, mOpen: 0.3, blush: 0.15, headTilt: -0.05 }),
  cunning: P({ browH: -0.1, browTilt: 0.6, browAsym: 0.4, eyeOpen: 0.62, squint: 0.25, lidTilt: 0.5, smile: 0.8, asym: 0.5, mWidth: 1.1, teeth: 0.7, mOpen: 0.1, pupil: 0.8, headTilt: -0.04 }),
  deadpan: P({ browH: -0.1, browTilt: 0.1, eyeOpen: 0.62, lidTilt: 0.15, smile: -0.1, mWidth: 0.8, pupil: 0.9, headTilt: 0 }),
  chew: P({ browH: -0.12, browTilt: 0.15, browAsym: 0.2, eyeOpen: 0.55, lidTilt: 0.2, smile: -0.15, mWidth: 0.95, chew: 1, headTilt: 0.03 }),
  puzzled: P({ browH: 0.35, browAsym: 0.9, browTilt: -0.1, eyeOpen: 0.95, smile: -0.1, mWidth: 0.7, asym: -0.5, headTilt: 0.1 }),
  annoyed: P({ browH: -0.2, browTilt: 0.5, eyeOpen: 0.72, squint: 0.1, lidTilt: 0.45, smile: -0.4, mWidth: 0.9, asym: 0.2, flare: 0.3, blush: 0.2 }),
  angry: P({ browH: -0.35, browTilt: 1, eyeOpen: 0.82, lidTilt: 0.85, squint: 0.1, smile: -0.75, mWidth: 1.1, mOpen: 0.2, teeth: 1, flare: 0.8, blush: 0.55, furrow: 0.8, pupil: 0.8 }),
  furious: P({ browH: -0.45, browTilt: 1.2, eyeOpen: 0.9, wide: 1.1, lidTilt: 1, smile: -1, mWidth: 1.3, mOpen: 0.6, teeth: 1, flare: 1, blush: 0.9, furrow: 1, vein: 1, pupil: 0.55, steam: 1 }),
  shock: P({ browH: 1, browTilt: -0.1, wide: 1.35, eyeOpen: 1.1, pupil: 0.55, mOpen: 0.85, mWidth: 0.85, smile: -0.2, round: 0.5, pale: 0.5, headNod: -0.1, sweat: 0.3, headTilt: 0 }),
  takeJaw: P({ browH: 1.2, browTilt: -0.2, wide: 1.55, eyeOpen: 1.2, pupil: 0.32, mOpen: 1.7, mWidth: 0.95, smile: -0.3, round: 0.35, pale: 1, sweat: 1, headNod: -0.12, teeth: 0.1, tongue: 0.8 }),
  fear: P({ browH: 0.9, browTilt: -0.7, wide: 1.3, pupil: 0.5, mOpen: 0.4, mWidth: 0.8, smile: -0.5, pale: 0.6, sweat: 0.8 }),
  sad: P({ browH: -0.05, browTilt: -0.9, eyeOpen: 0.7, lidTilt: -0.6, smile: -0.8, mWidth: 0.8, tears: 0.8, headNod: 0.1 }),
  suspicious: P({ browH: 0.05, browAsym: 0.9, browTilt: 0.35, eyeOpen: 0.6, lidTilt: 0.3, smile: 0.1, asym: -0.4, mWidth: 0.85, lookX: 0.8, pupil: 0.9 }),
  gasp: P({ browH: 0.9, wide: 1.25, pupil: 0.65, mOpen: 0.75, mWidth: 0.7, round: 0.8, smile: 0, pale: 0.2 }),
  laugh: P({ browH: 0.55, squint: 0.7, happy: 1, smile: 1.2, mWidth: 1.35, mOpen: 0.9, teeth: 1, tongue: 0.6, blush: 0.3, tears: 0.2, headTilt: 0.1 }),
  smug: P({ browH: 0.05, browAsym: 0.5, eyeOpen: 0.55, lidTilt: 0.15, squint: 0.2, smile: 0.35, asym: 0.7, mWidth: 0.95, chew: 0.5, headTilt: 0.05 }),
  idle: P({ smile: 0.25, browH: 0.05, mWidth: 1, squint: 0.1 }),
  hum: P({ browH: 0.2, squint: 0.3, happy: 0.15, smile: 0.4, mWidth: 0.7, mOpen: 0.1, round: 0.6 }),
};

export function ex(name: string, k = 1, over: Partial<Face> = {}): Face {
  const f = lerpObj(NEUTRAL, EXPR[name] ?? NEUTRAL, k) as Face;
  return { ...f, ...over };
}

export interface FKey {
  t: number;
  d?: number;
  f: Face;
}
export function faceAt(keys: FKey[], t: number): Face {
  let cur = keys[0].f;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const d = k.d ?? 0.28;
    const s = (t - (k.t - d)) / d;
    if (s <= 0) break;
    cur = lerpObj(cur, k.f, sstep(s)) as Face;
    if (s < 1) break;
  }
  return cur;
}

/** natural blink every 2-4 s, plus extra blinks on emotional beats. returns 0 open .. 1 closed */
export function blinkAt(t: number, seed: number, extra: number[] = []) {
  let b = 0;
  const dur = 0.15;
  const tri = (st: number) => {
    const u = (t - st) / dur;
    if (u < 0 || u > 1) return 0;
    return u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6;
  };
  // pseudo-random schedule of blinks: intervals 2..4s
  let ts = hash(seed) * 1.5 + 0.4;
  let i = 0;
  while (ts < t + 0.01 && i < 40) {
    if (t - ts < dur + 0.02 && t - ts > -0.01) b = Math.max(b, tri(ts));
    ts += 2 + hash(seed * 3.3 + i * 1.7) * 2;
    i++;
  }
  for (const e of extra) b = Math.max(b, tri(e));
  return clamp(b * 1.15);
}

// ───────────────────────── LIP SYNC (Bangla-aware visemes) ─────────────────────────
export interface Vis {
  open: number;
  width: number;
  round: number;
  teeth: number;
  press: number;
}
const V = (open: number, width: number, round: number, teeth: number, press = 0): Vis => ({ open, width, round, teeth, press });
const VA = V(1, 1.05, 0, 0.25);
const VE = V(0.42, 1.32, 0, 0.8);
const VO = V(0.55, 0.62, 1, 0);
const VAE = V(0.8, 1.2, 0, 0.5);
const VC = V(0.2, 1.0, 0, 0.6);
const VM = V(0, 0.95, 0, 0, 1);
const VS = V(0.03, 0.95, 0, 0);
const VIMPL = V(0.45, 1.0, 0, 0.2);

interface Unit {
  v: Vis;
  w: number;
}

const LABIAL = "মবপভফ";
const VOW_IND: Record<string, Vis> = { অ: VIMPL, আ: VA, ই: VE, ঈ: VE, উ: VO, ঊ: VO, ঋ: VE, এ: VE, ঐ: VAE, ও: VO, ঔ: VO };
const VOW_SIGN: Record<string, Vis> = { "া": VA, "ি": VE, "ী": VE, "ু": VO, "ূ": VO, "ৃ": VE, "ে": VE, "ৈ": VAE, "ো": VO, "ৌ": VO };

const cache = new Map<string, { units: Unit[]; total: number }>();
function units(text: string) {
  const hit = cache.get(text);
  if (hit) return hit;
  const out: Unit[] = [];
  let pendingImplicit = false;
  const clean = text.replace(/\[\[|\]\]/g, "");
  for (const ch of Array.from(clean)) {
    if (VOW_IND[ch]) {
      pendingImplicit = false;
      out.push({ v: VOW_IND[ch], w: 1.3 });
    } else if (VOW_SIGN[ch]) {
      if (pendingImplicit) out.pop();
      pendingImplicit = false;
      out.push({ v: VOW_SIGN[ch], w: 1.3 });
    } else if (ch === "্") {
      if (pendingImplicit) out.pop();
      pendingImplicit = false;
    } else if (ch === "ং" || ch === "ঁ" || ch === "ঃ") {
      out.push({ v: V(0.1, 0.9, 0.2, 0), w: 0.5 });
    } else if (/[\u0995-\u09B9\u09DC-\u09DF]/.test(ch)) {
      const labial = LABIAL.includes(ch);
      out.push({ v: labial ? VM : VC, w: labial ? 0.55 : 0.5 });
      out.push({ v: VIMPL, w: 0.75 });
      pendingImplicit = true;
    } else if (/[\u09E6-\u09EF]/.test(ch)) {
      pendingImplicit = false;
      out.push({ v: VA, w: 1.6 });
    } else if (ch === " ") {
      pendingImplicit = false;
      out.push({ v: VS, w: 0.35 });
    } else if (",".includes(ch) || ch === "…") {
      out.push({ v: VS, w: 0.9 });
    } else if (".।?!".includes(ch)) {
      out.push({ v: VS, w: 1.2 });
    } else if (/[a-zA-Z$]/.test(ch)) {
      out.push({ v: VC, w: 0.5 });
    }
  }
  let total = 0;
  for (const u of out) total += u.w;
  const r = { units: out, total };
  cache.set(text, r);
  return r;
}

const REST = V(0, 1, 0, 0);
export function visemeAt(text: string, u01: number): Vis {
  const { units: us, total } = units(text);
  if (!us.length) return REST;
  let pos = clamp(u01) * total;
  let acc = 0;
  for (let i = 0; i < us.length; i++) {
    const w = us[i].w;
    if (pos < acc + w) {
      const local = (pos - acc) / w;
      const prev = i > 0 ? us[i - 1].v : REST;
      const s = sstep(local / 0.4);
      const cur = us[i].v;
      return {
        open: lerp(prev.open, cur.open, s),
        width: lerp(prev.width, cur.width, s),
        round: lerp(prev.round, cur.round, s),
        teeth: lerp(prev.teeth, cur.teeth, s),
        press: lerp(prev.press, cur.press, s),
      };
    }
    acc += w;
  }
  return REST;
}

/** merge the emotional face with the lip-sync viseme. vol: speaking energy (shout 1.4, deadpan .75) */
export function applyVisemes(f: Face, vis: Vis | null, vol: number, t: number, emote: number): Face {
  if (!vis) return f;
  const o = { ...f };
  const jaw = vis.open * vol;
  // emotion lives in the mouth corners + teeth; visemes drive the opening
  o.mOpen = Math.max(f.mOpen * 0.5, jaw * (0.9 + 0.1 * Math.sin(t * 31)));
  o.mWidth = f.mWidth * lerp(1, vis.width, 0.85);
  o.round = clamp(Math.max(f.round * 0.5, vis.round * 0.95));
  o.teeth = clamp(Math.max(f.teeth * 0.8, vis.teeth * (0.6 + 0.4 * emote)));
  o.tongue = Math.max(f.tongue, vis.open > 0.7 ? 0.5 : 0);
  if (vis.press > 0.5) {
    o.mOpen = 0;
    o.teeth = 0;
    o.smile = f.smile * 0.6;
  }
  // jaw moves with big sounds -> head nods a hair
  o.headNod = f.headNod + jaw * 0.012;
  return o;
}
