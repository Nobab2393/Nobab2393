// Face acting: expression params, presets, keyframe tracks, blinks, lip-sync visemes and the cel head renderer.
import { clamp, lerp, smooth, hash, frac, TAU, seg } from './math';

type Ctx = CanvasRenderingContext2D;
export type S2 = [number, number];

// ---------- silhouette (cast shadow) mode ----------
let SIL: string | null = null;
export const setSil = (c: string | null) => {
  SIL = c;
};
export const getSil = () => SIL;

export const OUTLINE = '#1c1424';

/** Flat fill + ONE hard-edged cel shadow shape + bold outline. */
export function cel(
  ctx: Ctx,
  pathFn: () => void,
  fill: string,
  shadow: string | null,
  S: S2,
  off: number,
  lw: number,
  outline = OUTLINE,
) {
  if (SIL) {
    pathFn();
    ctx.fillStyle = SIL;
    ctx.fill();
    return;
  }
  pathFn();
  ctx.fillStyle = shadow ?? fill;
  ctx.fill();
  if (shadow) {
    ctx.save();
    ctx.clip();
    ctx.translate(-S[0] * off, -S[1] * off);
    pathFn();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }
  if (lw > 0) {
    pathFn();
    ctx.lineWidth = lw;
    ctx.strokeStyle = outline;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

// ---------- face parameters ----------
export interface FaceP {
  bLy: number; bRy: number; bLa: number; bRa: number;
  eL: number; eR: number; sq: number; hap: number; pup: number; gx: number; gy: number; wet: number; tear: number;
  mW: number; mO: number; mSL: number; mSR: number; teeth: number; tongue: number; press: number; trem: number;
  rnd: number; bite: number; uLip: number;
  blush: number; pale: number; flush: number; sweat: number; nose: number; flare: number; fl: number; vein: number;
  cheek: number; shades: number; talk: number;
}
export const FACE0: FaceP = {
  bLy: 0, bRy: 0, bLa: 0, bRa: 0, eL: 1, eR: 1, sq: 0, hap: 0, pup: 1, gx: 0, gy: 0, wet: 0, tear: 0,
  mW: 1, mO: 0, mSL: 0.05, mSR: 0.05, teeth: 0, tongue: 0, press: 0, trem: 0, rnd: 0, bite: 0, uLip: 0,
  blush: 0, pale: 0, flush: 0, sweat: 0, nose: 0, flare: 0, fl: 0, vein: 0, cheek: 0, shades: 0, talk: 1,
};
const KEYS = Object.keys(FACE0) as (keyof FaceP)[];
export function mixFace(a: FaceP, b: FaceP, k: number): FaceP {
  const o = { ...a };
  for (const key of KEYS) o[key] = lerp(a[key], b[key], k);
  return o;
}

export const EXPR: Record<string, Partial<FaceP>> = {
  neutral: {},
  deadpan: { eL: 0.62, eR: 0.6, bLy: -0.15, bRy: -0.2, bLa: 0.15, bRa: 0.2, mSL: -0.05, mSR: -0.1, press: 0.5, pup: 0.9, talk: 0.6 },
  shock: { eL: 1.3, eR: 1.25, bLy: 1, bRy: 0.85, pup: 0.5, mO: 0.9, mW: 0.8, rnd: 0.4, pale: 0.5, sweat: 0.3, mSL: 0, mSR: 0 },
  dread: { eL: 1.2, eR: 1.12, bLy: 0.7, bRy: 0.5, bLa: -0.8, bRa: -0.65, pup: 0.55, mO: 0.15, mW: 0.9, mSL: -0.5, mSR: -0.35, trem: 0.6, pale: 0.6, sweat: 0.7, wet: 0.4, fl: 0.8, talk: 0.7 },
  sad: { eL: 0.78, eR: 0.72, bLy: 0.2, bRy: 0.1, bLa: -1, bRa: -0.85, mSL: -0.8, mSR: -0.65, trem: 0.4, wet: 0.7, gy: 0.4, gx: -0.2, fl: 0.3, talk: 0.7 },
  tired: { eL: 0.55, eR: 0.5, bLy: -0.2, bRy: -0.3, bLa: -0.3, bRa: -0.2, mSL: -0.35, mSR: -0.1, press: 0.3, gy: 0.3, talk: 0.7 },
  wince: { eL: 0.5, eR: 0.45, sq: 0.6, bLy: -0.1, bRy: -0.25, bLa: 0.4, bRa: 0.55, mO: 0.15, mW: 1.2, teeth: 0.8, mSL: -0.6, mSR: -0.45, nose: 0.5, fl: 0.6, talk: 0.6 },
  strain: { eL: 0.25, eR: 0.3, sq: 1, bLy: -0.5, bRy: -0.55, bLa: 0.9, bRa: 0.8, mO: 0.2, mW: 1.25, teeth: 1, mSL: -0.5, mSR: -0.45, flare: 1, fl: 1, flush: 0.8, sweat: 1, vein: 1, trem: 0.5, nose: 0.4, talk: 0.5 },
  panic: { eL: 1.25, eR: 1.2, bLy: 0.9, bRy: 0.8, bLa: -0.9, bRa: -0.8, pup: 0.45, mO: 0.35, mW: 0.9, mSL: -0.3, mSR: -0.2, sweat: 1, pale: 0.4, trem: 0.7, talk: 0.9 },
  forced: { eL: 0.95, eR: 0.88, bLy: 0.45, bRy: 0.55, bLa: -0.9, bRa: -0.7, mW: 1.25, mSL: 0.7, mSR: 0.5, teeth: 0.7, trem: 0.5, wet: 0.7, sweat: 0.8, cheek: 0.2, talk: 0.8 },
  determined: { eL: 0.8, eR: 0.8, bLy: -0.5, bRy: -0.5, bLa: 1, bRa: 1, pup: 0.9, press: 1, mW: 1.05, mSL: -0.1, mSR: -0.1, flare: 0.5, fl: 0.2, sweat: 0.5, talk: 0.7 },
  scream: { eL: 0.3, eR: 0.3, sq: 0.8, bLy: 0.3, bRy: 0.3, bLa: 0.9, bRa: 0.9, mO: 1.5, mW: 1.2, teeth: 0.5, tongue: 1, flush: 1, vein: 1, sweat: 1, wet: 1, tear: 1, flare: 1, fl: 1, talk: 1.4 },
  relief: { eL: 0.55, eR: 0.5, hap: 0.4, bLy: 0.35, bRy: 0.3, bLa: -0.5, bRa: -0.4, mW: 1.1, mSL: 0.55, mSR: 0.5, blush: 0.6, cheek: 0.6, wet: 0.7, talk: 0.8 },
  bliss: { hap: 1, eL: 0.2, eR: 0.2, bLy: 0.5, bRy: 0.45, bLa: -0.4, bRa: -0.3, mW: 1.3, mO: 0.3, mSL: 0.9, mSR: 0.85, teeth: 0.8, blush: 0.7, cheek: 1, wet: 0.5 },
  smug: { eL: 0.7, eR: 0.7, bLy: 0.15, bRy: -0.2, bLa: 0.3, bRa: 0.4, mW: 1, mSL: 0.7, mSR: 0.15, cheek: 0.3 },
  confused: { bLy: 0.7, bRy: -0.15, bLa: -0.2, bRa: 0.3, eL: 1, eR: 0.85, gx: 0.5, gy: 0.4, mSL: -0.2, mSR: 0.2, mW: 0.8, press: 0.3 },
  surprised: { eL: 1.15, eR: 1.15, bLy: 0.8, bRy: 0.8, mO: 0.4, mW: 0.75, rnd: 0.7, mSL: 0, mSR: 0 },
  holdLaugh: { eL: 0.55, eR: 0.5, sq: 0.7, bLy: 0.4, bRy: 0.35, bLa: -0.3, bRa: -0.2, mW: 1.3, press: 1, mSL: 0.3, mSR: 0.2, cheek: 1, blush: 0.4, wet: 0.5, trem: 0.8 },
  annoyed: { eL: 0.7, eR: 0.7, bLy: -0.35, bRy: -0.35, bLa: 0.7, bRa: 0.8, mSL: -0.4, mSR: -0.35, press: 0.6, gx: 0.3 },
  desperate: { eL: 1.05, eR: 1.0, bLy: 0.3, bRy: 0.2, bLa: -0.7, bRa: -0.6, mSL: -0.5, mSR: -0.4, mO: 0.1, trem: 0.4, sweat: 0.6, pale: 0.2, talk: 0.9 },
  bored: { eL: 0.5, eR: 0.5, bLy: -0.3, bRy: -0.3, mSL: -0.2, mSR: -0.15, press: 0.2, gy: 0.2 },
  awe: { eL: 1.25, eR: 1.25, bLy: 0.9, bRy: 0.9, mO: 0.7, mW: 0.9, pup: 1.15, blush: 0.2, mSL: 0, mSR: 0 },
  soft: { eL: 0.85, eR: 0.85, bLy: 0.2, bRy: 0.2, mSL: 0.5, mSR: 0.5, mW: 1.1, cheek: 0.4 },
  think: { bLy: 0.5, bRy: -0.1, eL: 0.8, eR: 0.8, gx: 0.5, gy: 0.6, press: 0.3, mSL: -0.2, mSR: 0.1 },
  polite: { eL: 0.9, eR: 0.9, bLy: 0.2, bRy: 0.15, mSL: 0.35, mSR: 0.3, mW: 1.05, cheek: 0.15 },
  grin: { eL: 0.75, eR: 0.75, bLy: 0.4, bRy: 0.35, mW: 1.4, mO: 0.25, mSL: 0.9, mSR: 0.8, teeth: 1, cheek: 0.9, hap: 0.3 },
  glare: { eL: 0.65, eR: 0.65, bLy: -0.5, bRy: -0.5, bLa: 1, bRa: 0.9, press: 0.8, mSL: -0.3, mSR: -0.3, flush: 0.3 },
  yawn: { eL: 0.2, eR: 0.2, sq: 0.5, bLy: 0.3, bRy: 0.3, mO: 1.2, mW: 0.9, rnd: 0.3, wet: 0.7, tongue: 0.5 },
};

export function F(name: string, k = 1, over?: Partial<FaceP>): FaceP {
  const base = { ...FACE0, ...(EXPR[name] ?? {}) };
  return { ...(k === 1 ? base : mixFace(FACE0, base, k)), ...(over ?? {}) };
}

export interface FKey { t: number; e: string; k?: number; d?: number; o?: Partial<FaceP> }
/** Expression track: each key is REACHED at t, travelling (never popping) over d seconds. */
export function faceTrack(keys: FKey[], t: number): FaceP {
  let i = 0;
  while (i + 1 < keys.length && t >= keys[i + 1].t) i++;
  const cur = F(keys[i].e, keys[i].k ?? 1, keys[i].o);
  const nx = keys[i + 1];
  if (!nx) return cur;
  const d = nx.d ?? 0.2;
  const u = (t - (nx.t - d)) / d;
  if (u <= 0) return cur;
  return mixFace(cur, F(nx.e, nx.k ?? 1, nx.o), smooth(u));
}

// ---------- blinking ----------
const blinkCache = new Map<number, number[]>();
function blinkTimes(seed: number) {
  let a = blinkCache.get(seed);
  if (!a) {
    a = [];
    let t = 0.5 + hash(seed) * 1.8;
    while (t < 90) {
      a.push(t);
      t += 2 + hash(seed * 7.7 + a.length) * 2; // every 2-4 s
    }
    blinkCache.set(seed, a);
  }
  return a;
}
/** returns 0 (open) .. 1 (fully closed). Real blink: ~1 frame close, 1-2 frames shut, 2 frames open. */
export function blinkAmt(t: number, seed: number, extra: (number | [number, number])[] = []) {
  let best = 0;
  const one = (bt: number, dur: number) => {
    const u = (t - bt) / dur;
    if (u < 0 || u > 1) return;
    const v = u < 0.22 ? u / 0.22 : u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
    if (v > best) best = v;
  };
  for (const b of blinkTimes(seed)) {
    if (b > t + 0.1) break;
    one(b, 0.21);
  }
  for (const e of extra) (typeof e === 'number' ? one(e, 0.21) : one(e[0], e[1]));
  return best;
}

// ---------- lip-sync visemes ----------
export type VisKey = 'rest' | 'AA' | 'EH' | 'EE' | 'OO' | 'MBP' | 'FV' | 'CC';
export interface Vis { o: number; w: number; r: number; t: number; p: number }
export const VIS: Record<VisKey, Vis> = {
  rest: { o: 0, w: 1, r: 0, t: 0, p: 0 },
  AA: { o: 1, w: 1.08, r: 0, t: 0.35, p: 0 },
  EH: { o: 0.55, w: 1.2, r: 0, t: 0.5, p: 0 },
  EE: { o: 0.26, w: 1.45, r: 0, t: 0.9, p: 0 },
  OO: { o: 0.6, w: 0.55, r: 1, t: 0, p: 0 },
  MBP: { o: 0, w: 0.95, r: 0, t: 0, p: 1 },
  FV: { o: 0.14, w: 1.05, r: 0, t: 0.9, p: 0 },
  CC: { o: 0.24, w: 1.0, r: 0, t: 0.4, p: 0 },
};
export interface VTok { v: VisKey; t0: number; t1: number; vowel: boolean }

export function tokenize(text: string, t0: number, t1: number): VTok[] {
  const s = text.toLowerCase().replace(/[^a-z0-9.,?!:…\s-]/g, '');
  const raw: { v: VisKey; w: number; vowel: boolean }[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if ('aeiouy'.includes(c)) {
      const prevV = raw.length && raw[raw.length - 1].vowel && s[i - 1] !== ' ';
      const v: VisKey = c === 'a' ? 'AA' : c === 'e' ? 'EH' : c === 'i' || c === 'y' ? 'EE' : 'OO';
      raw.push({ v, w: prevV ? 0.7 : 1, vowel: true });
      i++;
    } else if ('mbp'.includes(c)) {
      raw.push({ v: 'MBP', w: 0.5, vowel: false });
      i++;
      if (s[i] === 'h') i++;
    } else if ('fvw'.includes(c)) {
      raw.push({ v: c === 'w' ? 'OO' : 'FV', w: 0.42, vowel: false });
      i++;
    } else if (c === ',' || c === ':') {
      raw.push({ v: 'rest', w: 1.5, vowel: false });
      i++;
    } else if (c === '.' || c === '…' || c === '?' || c === '!') {
      let n = 0;
      while (i < s.length && '.…?!'.includes(s[i])) { i++; n++; }
      raw.push({ v: 'rest', w: Math.min(2.6, 1.4 + n * 0.5), vowel: false });
    } else if (c === ' ' || c === '-') {
      i++;
    } else if (/[0-9]/.test(c)) {
      raw.push({ v: 'AA', w: 1, vowel: true });
      i++;
    } else {
      // consonant cluster -> single small mouth shape
      let j = i;
      while (j < s.length && /[a-z]/.test(s[j]) && !'aeiouymbpfvw'.includes(s[j])) j++;
      raw.push({ v: 'CC', w: 0.4, vowel: false });
      i = Math.max(j, i + 1);
    }
  }
  const total = raw.reduce((a, b) => a + b.w, 0) || 1;
  const toks: VTok[] = [];
  let acc = t0;
  for (const r of raw) {
    const dur = ((t1 - t0) * r.w) / total;
    toks.push({ v: r.v, t0: acc, t1: acc + dur, vowel: r.vowel });
    acc += dur;
  }
  return toks;
}

export function mouthAt(toks: VTok[], t: number): Vis | null {
  if (!toks.length) return null;
  const first = toks[0], last = toks[toks.length - 1];
  if (t < first.t0 - 0.03 || t > last.t1 + 0.1) return null;
  let idx = 0;
  for (let i = 0; i < toks.length; i++) {
    if (t >= toks[i].t0) idx = i;
    else break;
  }
  const cur = toks[idx];
  const prev = toks[idx - 1];
  const a = VIS[prev ? prev.v : 'rest'];
  const b = VIS[cur.v];
  const u = (t - cur.t0) / Math.max(0.001, cur.t1 - cur.t0);
  let k = smooth(u / 0.4);
  let out: Vis = {
    o: lerp(a.o, b.o, k), w: lerp(a.w, b.w, k), r: lerp(a.r, b.r, k), t: lerp(a.t, b.t, k), p: lerp(a.p, b.p, k),
  };
  if (t > last.t1) {
    const c = 1 - (t - last.t1) / 0.1;
    out = { o: out.o * c, w: lerp(1, out.w, c), r: out.r * c, t: out.t * c, p: out.p * c };
  }
  if (t < first.t0) {
    const c = 1 - (first.t0 - t) / 0.03;
    out = { o: out.o * c, w: lerp(1, out.w, c), r: out.r * c, t: out.t * c, p: out.p * c };
  }
  return out;
}

/** Merge the viseme with the current emotion: the mouth never does neutral shapes under an emotional voice. */
export function applyViseme(f: FaceP, m: Vis | null, amp = 1): FaceP {
  if (!m) return f;
  const o = { ...f };
  const sc = amp * f.talk;
  o.mO = f.mO * 0.35 + m.o * sc;
  o.mW = f.mW * lerp(1, m.w, 0.85);
  o.rnd = Math.max(f.rnd * 0.5, m.r);
  o.teeth = Math.max(f.teeth * 0.8, m.t * (f.talk < 0.8 ? 1 : 0.7));
  o.bite = m.p > 0.5 ? 0 : f.bite;
  if (m.p > 0.5) {
    o.mO = 0;
    o.press = Math.max(f.press * 0.5, 0.7);
    o.teeth = 0;
  } else o.press = f.press * 0.25;
  if (m.t > 0.85 && m.o < 0.2 && m.w < 1.1) o.bite = 0.6; // F/V lip tuck
  o.tongue = Math.max(f.tongue, m.o > 0.8 ? 0.4 : 0);
  return o;
}

// ---------- head renderer ----------
export interface HeadP {
  R: number; alpha: number; pitch: number; f: FaceP; blink: number; T: number; S: S2; lw: number;
  skin: string; skinSh: string; hair: string; hairSh: string; hairStyle: string;
  hairLift?: number; drag?: { x: number; y: number }; glasses?: boolean; mustache?: boolean; capColor?: string;
  browC?: string; noFace?: boolean;
}

const hairLat = (lon: number, style: string) => {
  let a = Math.abs(lon);
  if (a > Math.PI) a = TAU - a;
  let front = style === 'balding' ? 1.15 : 0.62;
  if (style === 'cap') front = 0.4;
  if (a <= 1.0) return lerp(front, style === 'balding' ? 0.35 : 0.34, smooth(a / 1.0));
  const side = style === 'balding' ? 0.35 : 0.34;
  if (a <= 1.6) return lerp(side, -0.1, (a - 1.0) / 0.6);
  return lerp(-0.1, style === 'long' ? -1.0 : -0.85, (a - 1.6) / (Math.PI - 1.6));
};

export function drawHead(ctx: Ctx, h: HeadP) {
  const { R, alpha, pitch, f, S, lw } = h;
  const sa = Math.sin(alpha), ca = Math.cos(alpha);
  const fp = (lon: number, lat: number, rad = 1) => {
    const a = lon + alpha, l = lat - pitch;
    return { x: Math.sin(a) * Math.cos(l) * R * rad, y: -Math.sin(l) * R * rad, d: Math.cos(a) * Math.cos(l) };
  };
  const sil = getSil();
  const hairPath = (style: string, big = 1.1) => () => {
    const N = 30;
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= N; i++) {
      const lon = -Math.PI / 2 - alpha + (Math.PI * i) / N;
      const p = fp(lon, hairLat(lon, style), 1.0);
      pts.push(p);
    }
    const hx = -sa * 0.05 * R, hy = -0.04 * R - (h.hairLift ?? 0) * R * 0.1;
    const hr = R * big;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts) ctx.lineTo(p.x, p.y);
    const last = pts[N];
    let aR = Math.atan2(last.y - hy, last.x - hx);
    let aL = Math.atan2(pts[0].y - hy, pts[0].x - hx);
    if (aL > aR) aL -= TAU;
    ctx.lineTo(hx + Math.cos(aR) * hr, hy + Math.sin(aR) * hr);
    ctx.arc(hx, hy, hr, aR, aL, true);
    ctx.closePath();
  };

  // ears (behind the head when facing us)
  const ears = [1, -1].map((s) => ({ s, p: fp(s * 1.5, -0.12) }));
  const drawEar = (p: { x: number; y: number }) => {
    cel(ctx, () => { ctx.beginPath(); ctx.ellipse(p.x, p.y, R * 0.14, R * 0.2, 0, 0, TAU); }, h.skin, h.skinSh, S, R * 0.07, lw * 0.9);
  };
  for (const e of ears) if (e.p.d < 0.05) drawEar(e.p);

  // skull
  cel(ctx, () => { ctx.beginPath(); ctx.ellipse(0, 0, R * 0.97, R, 0, 0, TAU); }, h.skin, h.skinSh, S, R * 0.2, lw);
  for (const e of ears) if (e.p.d >= 0.05) drawEar(e.p);

  if (sil) {
    hairPath(h.hairStyle)();
    ctx.fillStyle = sil;
    ctx.fill();
    return;
  }

  const showFace = !h.noFace && ca > -0.2;
  if (showFace) {
    // skin tint overlays
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 0, R * 0.97, R, 0, 0, TAU); ctx.clip();
    if (f.flush > 0.02) { ctx.globalAlpha = f.flush * 0.5; ctx.fillStyle = '#e8383a'; ctx.fillRect(-R, -R, 2 * R, 2 * R); }
    if (f.pale > 0.02) { ctx.globalAlpha = f.pale * 0.38; ctx.fillStyle = '#b9d8c8'; ctx.fillRect(-R, -R, 2 * R, 2 * R); }
    ctx.restore();
    ctx.globalAlpha = 1;

    // blush / cheek
    for (const s of [1, -1]) {
      const c = fp(s * 0.78, -0.34);
      if (c.d > 0.1 && f.blush > 0.02) {
        ctx.save();
        ctx.globalAlpha = clamp(f.blush, 0, 1) * 0.6;
        ctx.fillStyle = '#f0607a';
        ctx.beginPath(); ctx.ellipse(c.x, c.y, R * 0.2 * Math.max(c.d, 0.3), R * 0.12, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }

    const stroke = (w = lw) => { ctx.lineWidth = w; ctx.strokeStyle = OUTLINE; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
    const T = h.T;

    // forehead lines
    if (f.fl > 0.1) {
      ctx.save(); ctx.globalAlpha = clamp(f.fl, 0, 1) * 0.65;
      for (let i = 0; i < 3; i++) {
        const a = fp(0.5, 0.52 + i * 0.07), b = fp(-0.5, 0.52 + i * 0.07);
        if (a.d > 0.2 && b.d > 0.2) {
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo((a.x + b.x) / 2, a.y - R * 0.05 * f.fl, b.x, b.y); stroke(lw * 0.5);
        }
      }
      ctx.restore();
    }

    // eyes + brows
    const blinkV = clamp(h.blink, 0, 1);
    for (const s of [1, -1]) {
      const e = fp(s * 0.42, -0.06);
      const bro = s === 1 ? f.bLy : f.bRy;
      const ang = s === 1 ? f.bLa : f.bRa;
      const open0 = s === 1 ? f.eL : f.eR;
      if (e.d > 0.05) {
        const fx = clamp(e.d, 0.2, 1);
        const ew = R * 0.2 * fx, eh = R * 0.25;
        const open = open0 * (1 - blinkV);
        const cx = e.x, cy = e.y;
        const closed = open < 0.1 || (f.hap > 0.6);
        if (closed) {
          ctx.beginPath();
          if (f.hap > 0.4) { ctx.moveTo(cx - ew, cy + eh * 0.2); ctx.quadraticCurveTo(cx, cy - eh * 0.85, cx + ew, cy + eh * 0.2); }
          else { ctx.moveTo(cx - ew, cy + eh * 0.1); ctx.quadraticCurveTo(cx, cy + eh * 0.5, cx + ew, cy + eh * 0.1); }
          stroke(lw * 1.5);
        } else {
          const ehe = eh * Math.max(1, open * 0.96 + 0.04);
          const ePath = () => { ctx.beginPath(); ctx.ellipse(cx, cy, ew, ehe, 0, 0, TAU); };
          ctx.save();
          ePath(); ctx.clip();
          ctx.fillStyle = '#fffef8'; ctx.fillRect(cx - ew - 2, cy - ehe - 2, ew * 2 + 4, ehe * 2 + 4);
          // pupil
          const pr = R * 0.115 * f.pup * (0.7 + 0.3 * fx);
          const px = cx + clamp(f.gx, -1, 1) * ew * 0.5, py = cy + clamp(f.gy, -1, 1) * ehe * 0.42;
          ctx.fillStyle = '#17121c';
          ctx.beginPath(); ctx.ellipse(px, py, pr * Math.max(fx, 0.5), pr * 1.12, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(px - S[0] * pr * 0.45, py - 0.55 * pr, pr * 0.3 * (f.wet > 0.5 ? 1.4 : 1), 0, TAU); ctx.fill();
          if (f.wet > 0.05) {
            ctx.globalAlpha = f.wet * 0.8; ctx.strokeStyle = '#a7dcff'; ctx.lineWidth = R * 0.05;
            ctx.beginPath(); ctx.ellipse(cx, cy, ew * 0.82, ehe * 0.85, 0, 0.25, Math.PI - 0.25); ctx.stroke();
            ctx.globalAlpha = 1;
          }
          // upper lid (half-closed / angry slant / sad droop)
          const top = cy - ehe;
          const lidY = open < 1 ? top + 2 * ehe * (1 - open) : top;
          const inner = lidY + Math.max(0, ang) * eh * 0.7;
          const outer = lidY + Math.max(0, -ang) * eh * 0.5;
          const xi = cx - s * ew * 1.1, xo = cx + s * ew * 1.1;
          ctx.fillStyle = h.skin;
          ctx.beginPath(); ctx.moveTo(xi, top - 4); ctx.lineTo(xo, top - 4); ctx.lineTo(xo, outer); ctx.lineTo(xi, inner); ctx.closePath(); ctx.fill();
          ctx.lineWidth = lw * 1.5; ctx.strokeStyle = OUTLINE;
          ctx.beginPath(); ctx.moveTo(xi, inner); ctx.lineTo(xo, outer); ctx.stroke();
          // lower lid squint
          if (f.sq > 0.02) {
            const yb = cy + ehe * (1 - 0.9 * f.sq);
            ctx.fillStyle = h.skin;
            ctx.beginPath(); ctx.moveTo(cx - ew * 1.2, yb + ehe * 0.15); ctx.quadraticCurveTo(cx, yb - ehe * 0.25, cx + ew * 1.2, yb + ehe * 0.15);
            ctx.lineTo(cx + ew * 1.2, cy + ehe + 3); ctx.lineTo(cx - ew * 1.2, cy + ehe + 3); ctx.closePath(); ctx.fill();
            ctx.lineWidth = lw * 0.8; ctx.beginPath(); ctx.moveTo(cx - ew * 1.2, yb + ehe * 0.15); ctx.quadraticCurveTo(cx, yb - ehe * 0.25, cx + ew * 1.2, yb + ehe * 0.15); ctx.stroke();
          }
          ctx.restore();
          ePath(); stroke(lw * 0.8);
        }
        // eyebrow
        const bx = fp(s * 0.4, 0.3).x, by = fp(s * 0.4, 0.3).y - bro * R * 0.12;
        const bl = R * 0.23 * fx;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-s * ang * 0.48 * (s === 1 ? 1 : 1) * (ca < 0 ? -1 : 1));
        ctx.beginPath(); ctx.moveTo(-bl, 0); ctx.quadraticCurveTo(0, -R * 0.07 * (1 - Math.abs(ang) * 0.5), bl, R * 0.01 * ang);
        ctx.strokeStyle = h.browC ?? h.hair; ctx.lineWidth = R * 0.095; ctx.lineCap = 'round'; ctx.stroke();
        ctx.restore();
        // tears
        if (f.tear > 0.05) {
          const L = f.tear * R * 0.75;
          ctx.save();
          ctx.globalAlpha = 0.9; ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = R * 0.07; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(cx + s * ew * 0.3, cy + eh); ctx.lineTo(cx + s * ew * 0.5, cy + eh + L); ctx.stroke();
          for (let k = 0; k < 2; k++) {
            const ph = frac(T * 1.3 + k * 0.5 + s * 0.2);
            ctx.fillStyle = '#b8e4ff';
            ctx.beginPath(); ctx.arc(cx + s * ew * 0.5, cy + eh + L + ph * R * 0.9 * ph, R * 0.05, 0, TAU); ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // nose
    {
      const top = fp(0, 0.0, 1.0), tip = fp(0, -0.2, 1.13), base = fp(0, -0.3, 1.0);
      if (tip.d > -0.35) {
        const sideAmt = Math.abs(sa);
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.quadraticCurveTo(tip.x * 1.02, (top.y + tip.y) / 2, tip.x, tip.y);
        ctx.lineTo(base.x, base.y);
        if (sideAmt > 0.3) { ctx.fillStyle = h.skin; ctx.globalAlpha = 1; ctx.fill(); }
        ctx.lineWidth = lw * 0.9; ctx.strokeStyle = OUTLINE; ctx.stroke();
        const cw = Math.max(ca, 0);
        if (cw > 0.2) {
          const w = R * (0.1 + f.flare * 0.05) * cw;
          ctx.beginPath(); ctx.moveTo(tip.x - w, tip.y - R * 0.01); ctx.quadraticCurveTo(tip.x, tip.y + R * (0.07 + f.flare * 0.03), tip.x + w, tip.y - R * 0.01);
          ctx.lineWidth = lw * 0.9; ctx.stroke();
          if (f.flare > 0.3) { ctx.fillStyle = '#5a2a2a'; for (const q of [-1, 1]) { ctx.beginPath(); ctx.ellipse(tip.x + q * w * 0.6, tip.y + R * 0.01, R * 0.025, R * 0.035, 0, 0, TAU); ctx.fill(); } }
        }
        if (f.nose > 0.25) {
          ctx.save(); ctx.globalAlpha = f.nose;
          for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(top.x - R * 0.08 * cw, top.y + i * R * 0.04 - R * 0.02); ctx.quadraticCurveTo(top.x, top.y + i * R * 0.04 - R * 0.06, top.x + R * 0.08 * cw, top.y + i * R * 0.04 - R * 0.02); stroke(lw * 0.6); }
          ctx.restore();
        }
      }
    }

    // mouth
    {
      const tr = f.trem * Math.sin(T * 47) * 0.014;
      const mLat = -0.58;
      const hw = 0.29 * f.mW * (1 - f.rnd * 0.5);
      const cl = fp(hw, mLat + f.mSL * 0.1 + tr), cr = fp(-hw, mLat + f.mSR * 0.1 - tr);
      const uc = fp(0, mLat + 0.015 + f.uLip * 0.03 + (f.press > 0.5 ? 0.01 : 0));
      const openV = Math.max(f.mO, f.teeth > 0.5 && f.mO < 0.12 ? 0.14 : 0) * (1 + f.rnd * 0.2);
      const lc = fp(0, mLat - openV * 0.26 - f.rnd * 0.05 + tr);
      const showM = uc.d > -0.3;
      if (showM) {
        const ctrlU = { x: 2 * uc.x - (cl.x + cr.x) / 2, y: 2 * uc.y - (cl.y + cr.y) / 2 };
        const ctrlL = { x: 2 * lc.x - (cl.x + cr.x) / 2, y: 2 * lc.y - (cl.y + cr.y) / 2 };
        const wCl = f.rnd > 0.5 ? 1.3 : 1;
        if (openV > 0.035) {
          const mPath = () => { ctx.beginPath(); ctx.moveTo(cl.x, cl.y); ctx.quadraticCurveTo(ctrlU.x, ctrlU.y, cr.x, cr.y); ctx.quadraticCurveTo(ctrlL.x * wCl, ctrlL.y, cl.x, cl.y); ctx.closePath(); };
          ctx.save();
          mPath(); ctx.fillStyle = '#4a1521'; ctx.fill(); ctx.clip();
          if (f.tongue > 0.05) { ctx.fillStyle = '#e8607a'; ctx.beginPath(); ctx.ellipse(lc.x, lc.y + R * 0.02, Math.abs(cr.x - cl.x) * 0.3, R * 0.1 * (0.6 + f.tongue * 0.6), 0, 0, TAU); ctx.fill(); }
          if (f.teeth > 0.05) {
            ctx.fillStyle = '#fffdf4';
            const th = Math.min(R * 0.12, (lc.y - uc.y) * (f.teeth > 0.5 && openV < 0.2 ? 0.5 : 0.55));
            ctx.fillRect(Math.min(cl.x, cr.x) - 2, Math.min(uc.y, cl.y, cr.y) - 2, Math.abs(cr.x - cl.x) + 4, th + (uc.y - Math.min(uc.y, cl.y, cr.y)) + 2);
            if (f.teeth > 0.5 && openV < 0.2) { ctx.fillStyle = '#fffdf4'; ctx.fillRect(Math.min(cl.x, cr.x), lc.y - th * 0.9, Math.abs(cr.x - cl.x), th); ctx.fillStyle = '#4a1521'; ctx.fillRect(Math.min(cl.x, cr.x), (uc.y + lc.y) / 2 - 1, Math.abs(cr.x - cl.x), 2.4); }
          }
          ctx.restore();
          mPath(); stroke(lw * 1.1);
          // profile wedge so the open mouth still reads from the side
          if (Math.abs(sa) > 0.75 && ca > -0.3 && f.mO > 0.15) {
            const sg = Math.sign(sa);
            ctx.beginPath(); ctx.moveTo(uc.x, uc.y); ctx.lineTo(uc.x - sg * f.mO * R * 0.22, (uc.y + lc.y) / 2); ctx.lineTo(lc.x, lc.y);
            ctx.fillStyle = '#4a1521'; ctx.fill(); stroke(lw * 0.9);
          }
        } else {
          ctx.beginPath(); ctx.moveTo(cl.x, cl.y); ctx.quadraticCurveTo(ctrlU.x, ctrlU.y, cr.x, cr.y);
          stroke(lw * (1.25 + f.press * 0.9));
        }
        if (f.bite > 0.2) { ctx.fillStyle = '#fffdf4'; const bx = (cl.x + cr.x) / 2, by = Math.max(uc.y, lc.y) + R * 0.008; ctx.fillRect(bx - R * 0.09, by - R * 0.035, R * 0.18, R * 0.05); ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw * 0.6; ctx.strokeRect(bx - R * 0.09, by - R * 0.035, R * 0.18, R * 0.05); }
        const smile = Math.max(f.mSL, f.mSR);
        if (smile > 0.45 && f.cheek > 0.2) {
          for (const c of [cl, cr]) { ctx.beginPath(); ctx.arc(c.x + (c === cl ? 1 : -1) * R * 0.04, c.y - R * 0.03, R * 0.04, 0, Math.PI * 1.4); ctx.lineWidth = lw * 0.6; ctx.stroke(); }
        }
      }
    }

    // cheek lift lines
    if (f.cheek > 0.3) {
      ctx.save(); ctx.globalAlpha = f.cheek * 0.7;
      for (const s of [1, -1]) { const c = fp(s * 0.5, -0.27); if (c.d > 0.2) { ctx.beginPath(); ctx.arc(c.x, c.y + R * 0.08, R * 0.1 * c.d, Math.PI * 1.15, Math.PI * 1.85); stroke(lw * 0.6); } }
      ctx.restore();
    }
    // moustache
    if (h.mustache) {
      const a = fp(0.36, -0.42), b = fp(0, -0.37), c = fp(-0.36, -0.42), b2 = fp(0, -0.47);
      if (b.d > -0.1) {
        ctx.beginPath(); ctx.moveTo(a.x, a.y + R * 0.02); ctx.quadraticCurveTo(a.x * 0.5, b.y - R * 0.05, b.x, b.y); ctx.quadraticCurveTo(c.x * 0.5, b.y - R * 0.05, c.x, c.y + R * 0.02);
        ctx.quadraticCurveTo(c.x * 0.4, b2.y + R * 0.05, b2.x, b2.y); ctx.quadraticCurveTo(a.x * 0.4, b2.y + R * 0.05, a.x, a.y + R * 0.02); ctx.closePath();
        ctx.fillStyle = h.hair; ctx.fill(); stroke(lw * 0.7);
      }
    }
    // sweat (flows, then flies off in panic)
    if (f.sweat > 0.05) {
      const n = f.sweat > 0.6 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const ph = frac(T * (0.55 + i * 0.13) + i * 0.37);
        const sx = (i % 2 ? -1 : 1) * R * (0.62 + 0.1 * i), sy = -R * 0.6 + ph * ph * R * 1.3;
        ctx.save(); ctx.globalAlpha = (1 - ph * 0.5) * clamp(f.sweat * 1.4, 0, 1);
        const dr = R * 0.085;
        ctx.beginPath(); ctx.moveTo(sx, sy - dr * 1.8); ctx.quadraticCurveTo(sx + dr * 1.2, sy, sx, sy + dr); ctx.quadraticCurveTo(sx - dr * 1.2, sy, sx, sy - dr * 1.8);
        ctx.fillStyle = '#a8e0ff'; ctx.fill(); stroke(lw * 0.5); ctx.restore();
      }
      if (f.sweat > 0.85) {
        for (let i = 0; i < 4; i++) {
          const ph = frac(T * 1.1 + i * 0.25), dir = i % 2 ? -1 : 1;
          const sx = dir * (R * 0.9 + ph * R * 0.9), sy = -R * 0.8 - ph * R * 0.5 + ph * ph * R * 1.8;
          ctx.save(); ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#a8e0ff';
          ctx.beginPath(); ctx.ellipse(sx, sy, R * 0.05, R * 0.075, dir * 0.5, 0, TAU); ctx.fill(); ctx.restore();
        }
      }
    }
    // temple vein
    if (f.vein > 0.1) {
      const v = fp(0.85, 0.5);
      if (v.d > 0.1) {
        const pul = 1 + 0.2 * Math.sin(T * 14), r = R * 0.09 * f.vein * pul;
        ctx.strokeStyle = '#d4232c'; ctx.lineWidth = lw * 0.9; ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; ctx.beginPath(); ctx.arc(v.x + (i < 2 ? -r * 0.3 : r * 0.3), v.y, r, a, a + 1.3); ctx.stroke(); }
      }
    }
  }

  // hair (volume, cel shadow) + tuft
  const style = h.hairStyle;
  if (style !== 'none') {
    cel(ctx, hairPath(style), h.hair, h.hairSh, S, R * 0.16, lw);
    if (style === 'balding') {
      ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(-S[0] * R * 0.3 - sa * 0.1 * R, -R * 0.72, R * 0.14, R * 0.06, -0.4, 0, TAU); ctx.fill(); ctx.restore();
    }
    if (style === 'quiff' || style === 'short') {
      const dirx = Math.abs(sa) > 0.3 ? Math.sign(sa) : 0.55;
      const lift = h.hairLift ?? 0;
      const dr = h.drag ?? { x: 0, y: 0 };
      const tipx = dirx * R * 0.62 + dr.x * 0.8, tipy = -R * (style === 'quiff' ? 1.42 : 1.2) - lift * R * 0.5 + dr.y * 0.8;
      cel(ctx, () => {
        ctx.beginPath(); ctx.moveTo(-R * 0.45 * (1 - Math.abs(sa) * 0.3) - sa * R * 0.1, -R * 0.82);
        ctx.quadraticCurveTo(-R * 0.1 + dr.x * 0.3, tipy * 0.98, tipx, tipy);
        ctx.quadraticCurveTo(R * 0.55 * dirx + dr.x * 0.4, -R * 1.0, R * 0.5 * (1 - Math.abs(sa) * 0.3) - sa * R * 0.1, -R * 0.82); ctx.closePath();
      }, h.hair, h.hairSh, S, R * 0.12, lw);
      if (lift > 0.3) {
        for (let i = -2; i <= 2; i++) { cel(ctx, () => { ctx.beginPath(); ctx.moveTo(i * R * 0.16 - R * 0.07, -R * 0.9); ctx.lineTo(i * R * 0.22, -R * (1.35 + lift * 0.45 + Math.abs(i) * -0.05)); ctx.lineTo(i * R * 0.16 + R * 0.07, -R * 0.9); ctx.closePath(); }, h.hair, null, S, 0, lw * 0.8); }
      }
    }
    if (style === 'bun') {
      const bx = -Math.sign(sa || 1) * Math.abs(sa) * R * 0.5 + (h.drag?.x ?? 0) * 0.5;
      cel(ctx, () => { ctx.beginPath(); ctx.arc(bx, -R * 1.05 + (h.drag?.y ?? 0) * 0.5, R * 0.32, 0, TAU); }, h.hair, h.hairSh, S, R * 0.1, lw);
    }
    if (style === 'cap' && h.capColor) {
      const capPath = () => { ctx.beginPath(); ctx.ellipse(-sa * R * 0.03, -R * 0.62, R * 0.9, R * 0.42, 0, Math.PI, TAU); ctx.closePath(); };
      cel(ctx, capPath, h.capColor, '#c9c3b3', S, R * 0.12, lw);
      ctx.save(); capPath(); ctx.clip(); ctx.strokeStyle = '#b8b2a2'; ctx.lineWidth = 2;
      for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * R * 0.2 - sa * R * 0.2, -R * 1.1); ctx.lineTo(i * R * 0.2 - sa * R * 0.2, -R * 0.4); ctx.stroke(); }
      ctx.restore();
    }
  }

  // eyeglasses
  if (h.glasses && ca > -0.2) {
    ctx.strokeStyle = '#2a2430'; ctx.lineWidth = lw * 1.3;
    const pts = [1, -1].map((s) => ({ s, p: fp(s * 0.42, -0.06) }));
    for (const { p } of pts) if (p.d > 0.05) { ctx.fillStyle = 'rgba(190,225,255,0.3)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, R * 0.27 * Math.max(p.d, 0.25), R * 0.27, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    if (pts[0].p.d > 0.2 && pts[1].p.d > 0.2) { ctx.beginPath(); ctx.moveTo(pts[0].p.x - R * 0.25 * pts[0].p.d, pts[0].p.y); ctx.lineTo(pts[1].p.x + R * 0.25 * pts[1].p.d, pts[1].p.y); ctx.stroke(); }
  }
  // sunglasses: slide down from hair -> nose -> eyes
  if (f.shades > 0.02) {
    const sh = f.shades;
    const dy = sh < 0.5 ? lerp(-R * 1.1, R * 0.52, sh * 2) : lerp(R * 0.52, 0, (sh - 0.5) * 2);
    ctx.save(); ctx.globalAlpha = clamp(sh * 5, 0, 1);
    const pts = [1, -1].map((s) => fp(s * 0.42, -0.06));
    for (const p of pts) {
      if (p.d > -0.05) {
        const w = R * 0.3 * Math.max(p.d, 0.28), hh = R * 0.22;
        cel(ctx, () => { ctx.beginPath(); ctx.roundRect(p.x - w, p.y + dy - hh * 0.8, w * 2, hh * 1.7, [w * 0.25, w * 0.25, w * 0.9, w * 0.9]); }, '#16121b', null, S, 0, lw * 1.4);
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = lw * 0.9;
        ctx.beginPath(); ctx.moveTo(p.x - w * 0.5, p.y + dy - hh * 0.4); ctx.lineTo(p.x - w * 0.1, p.y + dy - hh * 0.75); ctx.stroke();
      }
    }
    if (pts[0].d > 0.2 && pts[1].d > 0.2) { ctx.strokeStyle = '#16121b'; ctx.lineWidth = lw * 1.6; ctx.beginPath(); ctx.moveTo(pts[1].x + R * 0.28, pts[1].y + dy - R * 0.05); ctx.lineTo(pts[0].x - R * 0.28, pts[0].y + dy - R * 0.05); ctx.stroke(); }
    if (Math.abs(sa) > 0.6) { const ear = fp(Math.sign(sa) * -1.5, -0.1); ctx.strokeStyle = '#16121b'; ctx.lineWidth = lw * 1.3; ctx.beginPath(); ctx.moveTo(pts[sa > 0 ? 1 : 0].x, pts[sa > 0 ? 1 : 0].y + dy); ctx.lineTo(ear.x, ear.y + dy * 0.2); ctx.stroke(); }
    ctx.restore();
  }
}

export { seg };
