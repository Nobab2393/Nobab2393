// Face acting: emotion mixing, blinks, Bangla lip-sync visemes, and the cel-shaded head renderer.
import { C, clamp, lerp, eio, hash, noise1, rngSeed, TAU, sstep } from './util';
import { Ctx, Light, PAL, cel } from './draw';

export interface Face {
  bLy: number; bRy: number; bLa: number; bRa: number; // brows raise / inner-corner angle (+ = sad, - = angry)
  eLo: number; eRo: number; lid: number; smileEye: number; lowerLid: number;
  gx: number; gy: number; pupil: number; shine: number; wet: number;
  mSmile: number; mOpen: number; mWide: number; mTeeth: number; mSmirk: number; mPress: number; mBite: number; mTrem: number;
  blush: number; pale: number; red: number; cheekLift: number; noseWr: number; flare: number;
  fLines: number; vein: number; sweat: number; tear: number; glasses: number;
}

export const NEUTRAL: Face = {
  bLy: 0, bRy: 0, bLa: 0, bRa: 0, eLo: 1, eRo: 1, lid: 0, smileEye: 0, lowerLid: 0,
  gx: 0, gy: 0, pupil: 1, shine: 0.85, wet: 0,
  mSmile: 0.08, mOpen: 0, mWide: 1, mTeeth: 0, mSmirk: 0, mPress: 0, mBite: 0, mTrem: 0,
  blush: 0, pale: 0, red: 0, cheekLift: 0, noseWr: 0, flare: 0,
  fLines: 0, vein: 0, sweat: 0, tear: 0, glasses: 0,
};

// emotion presets are DELTAS from neutral; they can be mixed (smile with wet eyes = joy*0.4 + sad*0.5)
export const EMO: Record<string, Partial<Face>> = {
  sad: { bLy: 0.1, bRy: 0.15, bLa: 0.95, bRa: 0.8, eLo: -0.28, eRo: -0.25, lid: -0.5, mSmile: -0.8, mTrem: 0.5, wet: 0.55, shine: -0.3, gy: 0.35, fLines: 0.2, mWide: -0.12 },
  grief: { bLy: 0.2, bRy: 0.15, bLa: 1.25, bRa: 1.1, eLo: -0.38, eRo: -0.34, lid: -0.7, mSmile: -1.0, mTrem: 1, wet: 0.95, shine: -0.2, gy: 0.5, fLines: 0.5, mOpen: 0.1, tear: 0.8, red: 0.18, blush: 0.25, mWide: -0.1 },
  tearsUp: { wet: 0.5, tear: 0.25 },
  joy: { bLy: 0.5, bRy: 0.45, eLo: 0.05, eRo: 0.05, smileEye: 0.75, lowerLid: 0.6, mSmile: 0.95, mOpen: 0.28, mTeeth: 1, blush: 0.3, cheekLift: 0.9, shine: 0.15, mWide: 0.2 },
  love: { bLy: 0.15, bLa: 0.35, bRa: 0.3, eLo: -0.2, eRo: -0.2, smileEye: 0.35, lowerLid: 0.3, mSmile: 0.55, blush: 0.55, cheekLift: 0.4, shine: 0.15 },
  smirk: { bLy: 0.42, bRy: -0.18, bLa: -0.15, bRa: -0.45, eLo: -0.38, eRo: -0.3, lowerLid: 0.35, mSmile: 0.3, mSmirk: 0.9, shine: -0.15, cheekLift: 0.4, lid: 0.12 },
  savage: { bLy: 0.3, bRy: -0.35, bLa: -0.35, bRa: -0.75, eLo: -0.42, eRo: -0.35, lid: 0.3, lowerLid: 0.35, mSmile: 0.2, mSmirk: 1, mTeeth: 0.4, noseWr: 0.2, shine: -0.3, cheekLift: 0.45 },
  anger: { bLy: -0.5, bRy: -0.5, bLa: -1.1, bRa: -1.1, eLo: -0.3, eRo: -0.3, lid: 0.8, lowerLid: 0.3, mSmile: -0.65, mTeeth: 0.9, noseWr: 0.4, flare: 0.9, red: 0.5, vein: 0.8, fLines: 0.5, mWide: 0.1 },
  shock: { bLy: 1, bRy: 1, bLa: 0.25, bRa: 0.25, eLo: 0.38, eRo: 0.38, pupil: -0.45, mOpen: 0.62, mWide: -0.25, mSmile: -0.1, pale: 0.35, shine: -0.15, fLines: 0.4 },
  fear: { bLy: 0.75, bRy: 0.75, bLa: 0.9, bRa: 0.9, eLo: 0.3, eRo: 0.3, pupil: -0.5, mSmile: -0.5, mWide: 0.12, mTeeth: 0.5, mTrem: 1, pale: 0.6, sweat: 1, mOpen: 0.1 },
  disgust: { bLy: -0.15, bRy: -0.1, bLa: -0.55, bRa: -0.5, eLo: -0.38, eRo: -0.38, lowerLid: 0.65, mSmile: -0.8, mTeeth: 0.35, noseWr: 1, mOpen: 0.08 },
  think: { bLy: 0.6, bRy: -0.25, bLa: 0.1, eLo: -0.1, eRo: -0.1, gx: 0.55, gy: -0.6, mWide: -0.35, mSmile: -0.12, mSmirk: -0.3 },
  resolve: { bLy: -0.28, bRy: -0.28, bLa: -0.55, bRa: -0.55, eLo: -0.15, eRo: -0.15, lid: 0.35, mPress: 1, mSmile: -0.1, fLines: 0.15 },
  shame: { bLa: 0.75, bRa: 0.7, eLo: -0.3, eRo: -0.3, lid: -0.35, gy: 0.75, gx: -0.4, mSmile: -0.32, blush: 0.55, mPress: 0.45, mWide: -0.2 },
  sleepy: { bLy: -0.3, bRy: -0.3, eLo: -0.55, eRo: -0.55, mSmile: -0.1, lid: 0.1 },
  hold: { mPress: 0.8, mSmile: -0.1 },
};

export function mixFace(mix: Record<string, number>, over: Partial<Face> = {}): Face {
  const f: any = { ...NEUTRAL };
  for (const k in mix) {
    const e: any = EMO[k];
    if (!e) continue;
    for (const p in e) f[p] += e[p] * mix[k];
  }
  for (const p in over) f[p] = (over as any)[p];
  f.eLo = clamp(f.eLo, 0, 1.45); f.eRo = clamp(f.eRo, 0, 1.45);
  f.pupil = clamp(f.pupil, 0.4, 1.3);
  f.shine = clamp(f.shine, 0, 1);
  f.wet = clamp(f.wet, 0, 1); f.tear = clamp(f.tear, 0, 1);
  f.mSmile = clamp(f.mSmile, -1.2, 1.2);
  return f as Face;
}

export interface FaceKey { t: number; tr: number; mix: Record<string, number>; over?: Partial<Face> }
export interface FaceTrackItem { t: number; tr: number; f: Face }
export function buildFaceTrack(keys: FaceKey[]): FaceTrackItem[] {
  return keys.map((k) => ({ t: k.t, tr: k.tr, f: mixFace(k.mix, k.over) })).sort((a, b) => a.t - b.t);
}
export function faceAt(track: FaceTrackItem[], t: number): Face {
  let k = 0;
  while (k < track.length && track[k].t <= t) k++;
  if (k === 0) return track[0].f;
  if (k >= track.length) return track[track.length - 1].f;
  const prev = track[k - 1].f, nxt = track[k];
  const start = nxt.t - nxt.tr;
  if (t <= start) return prev;
  const u = eio((t - start) / nxt.tr);
  const o: any = {};
  for (const p in prev) o[p] = lerp((prev as any)[p], (nxt.f as any)[p], u);
  return o as Face;
}

// ---------- blinking ----------
export function makeBlinks(seed: number, dur: number, extra: number[] = []): number[] {
  const r = rngSeed(seed);
  const out: number[] = [];
  let t = 0.9 + r() * 1.2;
  while (t < dur) {
    out.push(t);
    t += 2 + r() * 2; // every 2-4 s
  }
  return out.concat(extra).sort((a, b) => a - b);
}
export function blinkAmount(blinks: number[], t: number, slow = 1): number {
  let b = -1;
  for (let i = 0; i < blinks.length && blinks[i] <= t; i++) b = blinks[i];
  if (b < 0) return 0;
  const u = (t - b) / slow;
  if (u < 0.05) return u / 0.05;
  if (u < 0.1) return 1;
  if (u < 0.2) return 1 - (u - 0.1) / 0.1;
  return 0;
}

// ---------- lip-sync (Bangla text -> visemes) ----------
export interface Mouth { open: number; width: number; round: number; teeth: number }
const REST: Mouth = { open: 0, width: 1, round: 0, teeth: 0 };
const VIS: Record<string, Mouth> = {
  REST,
  M: { open: 0, width: 0.96, round: 0, teeth: 0 },
  CONS: { open: 0.17, width: 1.0, round: 0, teeth: 0.3 },
  AA: { open: 1.0, width: 1.05, round: 0, teeth: 0.3 },
  AO: { open: 0.52, width: 0.92, round: 0.35, teeth: 0 },
  E: { open: 0.55, width: 1.32, round: 0, teeth: 0.5 },
  EE: { open: 0.24, width: 1.55, round: 0, teeth: 1 },
  O: { open: 0.66, width: 0.72, round: 0.85, teeth: 0 },
  OO: { open: 0.3, width: 0.5, round: 1, teeth: 0 },
};
export interface Cue {
  t0: number; t1: number; text: string; speak?: string; kind: 'say' | 'beep';
  amp?: number; lip?: string; style?: 'soft' | 'gruff' | 'normal'; key?: string[];
}
interface VSeg { t0: number; t1: number; v: Mouth }

const isCons = (c: number) => (c >= 0x0995 && c <= 0x09b9) || c === 0x09dc || c === 0x09dd || c === 0x09df;
function visemeUnits(text: string): { v: string; w: number }[] {
  const out: { v: string; w: number }[] = [];
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const c = ch.codePointAt(0)!;
    const nx = chars[i + 1] ? chars[i + 1].codePointAt(0)! : 0;
    if (/[\s]/.test(ch)) { out.push({ v: 'REST', w: 0.28 }); continue; }
    if (/[,;:]/.test(ch)) { out.push({ v: 'REST', w: 0.8 }); continue; }
    if (ch === '।' || ch === '.' || ch === '!' || ch === '?') { out.push({ v: 'REST', w: 1.0 }); continue; }
    if (ch === '…') { out.push({ v: 'REST', w: 1.5 }); continue; }
    if (ch === '—' || ch === '-') { out.push({ v: 'REST', w: 1.0 }); continue; }
    if (c === 0x09be || c === 0x0986) { out.push({ v: 'AA', w: 1.3 }); continue; } // া আ
    if (c === 0x09bf || c === 0x09c0 || c === 0x0987 || c === 0x0988) { out.push({ v: 'EE', w: 1.1 }); continue; }
    if (c === 0x09c1 || c === 0x09c2 || c === 0x0989 || c === 0x098a) { out.push({ v: 'OO', w: 1.1 }); continue; }
    if (c === 0x09c7 || c === 0x09c8 || c === 0x098f || c === 0x0990) { out.push({ v: 'E', w: 1.15 }); continue; }
    if (c === 0x09cb || c === 0x09cc || c === 0x0993 || c === 0x0994) { out.push({ v: 'O', w: 1.2 }); continue; }
    if (c === 0x0985 || c === 0x098b || c === 0x09c3) { out.push({ v: 'AO', w: 1.0 }); continue; }
    if (c === 0x09cd || c === 0x0981) continue;
    if (c === 0x0982 || c === 0x0983) { out.push({ v: 'CONS', w: 0.5 }); continue; }
    if (c >= 0x09e6 && c <= 0x09ef) { out.push({ v: 'AA', w: 0.8 }); out.push({ v: 'CONS', w: 0.4 }); continue; }
    if (isCons(c)) {
      const lab = 'মপফবভ'.includes(ch);
      out.push({ v: lab ? 'M' : 'CONS', w: lab ? 0.6 : 0.5 });
      const nxIsVowelSign = (nx >= 0x09be && nx <= 0x09cc) && nx !== 0x09cd;
      const nxHasanta = nx === 0x09cd;
      const nxWordEnd = !nx || /[\s,.;:!?।…—-]/.test(chars[i + 1] || ' ');
      if (!nxIsVowelSign && !nxHasanta && !nxWordEnd && nx !== 0x0982 && nx !== 0x0983 && nx !== 0x0981) out.push({ v: 'AO', w: 0.6 });
      continue;
    }
    if (/[aeiouAEIOU]/.test(ch)) {
      const m: any = { a: 'AA', e: 'E', i: 'EE', o: 'O', u: 'OO' };
      out.push({ v: m[ch.toLowerCase()], w: 1.1 });
      continue;
    }
    if (/[A-Za-z]/.test(ch)) { out.push({ v: 'CONS', w: 0.5 }); continue; }
  }
  return out;
}

export function buildVisemes(cues: Cue[]): VSeg[] {
  const segs: VSeg[] = [];
  for (const q of cues) {
    const units = visemeUnits(q.lip ?? q.text);
    const total = units.reduce((s, u) => s + u.w, 0) || 1;
    const k = (q.t1 - q.t0) / total;
    let t = q.t0;
    const amp = q.amp ?? 1;
    for (const u of units) {
      const base = VIS[u.v] ?? REST;
      const v = { open: base.open * amp, width: base.width, round: base.round, teeth: base.teeth };
      segs.push({ t0: t, t1: t + u.w * k, v });
      t += u.w * k;
    }
  }
  return segs;
}

export function mouthAt(segs: VSeg[], t: number): Mouth {
  // binary search
  let lo = 0, hi = segs.length - 1, idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (segs[mid].t0 <= t) { idx = mid; lo = mid + 1; } else hi = mid - 1;
  }
  if (idx < 0) return REST;
  const s = segs[idx];
  if (t > s.t1 + 0.09) return REST;
  const prev = idx > 0 && segs[idx - 1].t1 >= s.t0 - 0.001 ? segs[idx - 1].v : REST;
  const tb = Math.min(0.075, (s.t1 - s.t0) * 0.7 + 0.015);
  let b = sstep(s.t0, s.t0 + tb, t);
  let cur = s.v;
  if (t > s.t1) { // release to rest (gap after a cue)
    const r = sstep(s.t1, s.t1 + 0.09, t);
    return {
      open: lerp(cur.open, 0, r), width: lerp(cur.width, 1, r), round: lerp(cur.round, 0, r), teeth: lerp(cur.teeth, 0, r),
    };
  }
  return {
    open: lerp(prev.open, cur.open, b), width: lerp(prev.width, cur.width, b),
    round: lerp(prev.round, cur.round, b), teeth: lerp(prev.teeth, cur.teeth, b),
  };
}
export function speakingAt(cues: Cue[], t: number) {
  return cues.some((c) => t >= c.t0 && t <= c.t1);
}

// ---------- HEAD RENDERER ----------
export interface HeadOpts {
  face: Face; mouth: Mouth; blink: number; psi: number; pitch: number;
  L: Light; t: number; tuftX: number; tuftY: number; sway: number; glint: number; talkAmt: number; seed?: number;
}
const A = 122, B = 130;
const EW = 29, EH = 33;
const sinP = (lon: number, psi: number) => Math.sin(lon + psi);
const cosP = (lon: number, psi: number) => Math.cos(lon + psi);

function headPath(ctx: Ctx, dx: number, dy: number, a = A, b = B) {
  ctx.moveTo(dx, dy - b);
  ctx.bezierCurveTo(dx + a * 0.56, dy - b, dx + a, dy - b * 0.55, dx + a, dy);
  ctx.bezierCurveTo(dx + a, dy + b * 0.55, dx + a * 0.6, dy + b, dx, dy + b);
  ctx.bezierCurveTo(dx - a * 0.6, dy + b, dx - a, dy + b * 0.55, dx - a, dy);
  ctx.bezierCurveTo(dx - a, dy - b * 0.55, dx - a * 0.56, dy - b, dx, dy - b);
  ctx.closePath();
}

export function drawHead(ctx: Ctx, o: HeadOpts) {
  const { face: f, psi, L, t } = o;
  const ink = C(PAL.ink);
  const skin = C(PAL.skin), skinSh = C(PAL.skinSh);
  const back = Math.cos(psi) < -0.2;
  const py = clamp(o.pitch, -0.5, 0.5) * 55;
  const hairC = C(PAL.hair), hairSh = C(PAL.hairSh);
  const hairHalf = (dx = 0, dy = 0) => {
    // hair cap: outer silhouette + fringe line (follows head yaw)
    const lons = [-1.22, -0.78, -0.3, 0.2, 0.7, 1.2];
    const fy = [-8, -44, -62, -50, -66, -30]; // asymmetric fringe locks (lower = longer lock)
    ctx.moveTo(-A * 1.06 + dx, 20 + dy);
    ctx.bezierCurveTo(-A * 1.2 + dx, -B * 0.7 + dy, -A * 0.7 + dx, -B * 1.16 + dy, dx, -B * 1.12 + dy);
    ctx.bezierCurveTo(A * 0.7 + dx, -B * 1.16 + dy, A * 1.2 + dx, -B * 0.7 + dy, A * 1.06 + dx, 20 + dy);
    // right sideburn then fringe back to the left
    const sbx = clamp(A * sinP(1.42, psi), -A, A);
    ctx.lineTo(A * 0.99 + dx, 40 + dy);
    ctx.lineTo(clamp(sbx, -A, A) * 0.96 + dx, 34 + dy);
    for (let i = lons.length - 1; i >= 0; i--) {
      const x = clamp(A * 1.0 * sinP(lons[i], psi), -A * 1.0, A * 1.0);
      const yTop = fy[i] + py * 0.4 + (i % 2 ? 24 : 0);
      ctx.lineTo(x + dx, yTop + 44 + dy);
      const nxt = i > 0 ? clamp(A * sinP((lons[i] + lons[i - 1]) / 2, psi), -A, A) : -A * 0.99;
      ctx.lineTo(nxt + dx, yTop + 6 + dy);
    }
    ctx.lineTo(-A * 0.99 + dx, 40 + dy);
    ctx.closePath();
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // ---- ears (behind head) ----
  for (const sd of [-1, 1]) {
    const lon = sd * (Math.PI / 2) - 0.0;
    const cs = cosP(lon, psi);
    if (cs > -0.05) {
      const ex = (A - 3) * sinP(lon, psi);
      cel(ctx, (dx, dy) => { ctx.moveTo(ex + dx + 18, 18 + dy + py * 0.3); ctx.ellipse(ex + dx, 18 + dy + py * 0.3, 18 * clamp(cs + 0.35, 0.3, 1), 28, 0, 0, TAU); }, skin, skinSh, L, 8, 6);
    }
  }

  // ---- head ----
  cel(ctx, (dx, dy) => headPath(ctx, dx, dy), skin, skinSh, L, 26, 7.5);

  if (back) {
    // back of head: hair covers everything
    cel(ctx, (dx, dy) => headPath(ctx, dx, dy - 4, A * 1.07, B * 1.08), hairC, hairSh, L, 28, 7.5);
    ctx.strokeStyle = hairSh; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-10, -B * 0.9); ctx.quadraticCurveTo(14, -30, 4, 40); ctx.stroke();
    return;
  }

  const clipHead = () => { ctx.beginPath(); headPath(ctx, 0, 0); ctx.clip(); };
  // face tints (pale / red)
  if (f.pale > 0.02 || f.red > 0.02) {
    ctx.save(); clipHead();
    if (f.pale > 0.02) { ctx.fillStyle = `rgba(190,222,214,${f.pale * 0.38})`; ctx.fillRect(-200, -200, 400, 400); }
    if (f.red > 0.02) { ctx.fillStyle = `rgba(230,70,50,${f.red * 0.34})`; ctx.fillRect(-200, -200, 400, 400); }
    ctx.restore();
  }

  // ---- blush ----
  if (f.blush > 0.03) {
    for (const sd of [-1, 1]) {
      const lon = sd * 0.86, cs = cosP(lon, psi);
      if (cs < 0.1) continue;
      ctx.fillStyle = C(PAL.blush, clamp(f.blush * 0.6, 0, 0.7));
      ctx.beginPath();
      ctx.ellipse(A * sinP(lon, psi), 56 + py * 0.6, 27 * cs, 14, 0, 0, TAU);
      ctx.fill();
    }
  }

  // ---- eyes ----
  const eyeY = 14 + py * 0.7;
  const eyeX: number[] = [];
  const cosE: number[] = [];
  for (const sd of [-1, 1]) {
    const lon = sd * 0.5;
    const cs = cosP(lon, psi);
    eyeX.push(A * sinP(lon, psi));
    cosE.push(cs);
    if (cs < 0.12) continue;
    const open = (sd < 0 ? f.eLo : f.eRo);
    drawEye(ctx, {
      x: A * sinP(lon, psi), y: eyeY, sx: clamp(cs, 0.3, 1), sd, open, blink: o.blink, f, t, L, seedv: sd,
    });
  }

  // ---- nose ----
  {
    const nx = (A + 14) * Math.sin(psi) * 0.95;
    const ny = 50 + py * 0.8;
    const k = clamp(Math.cos(psi), 0.4, 1);
    ctx.save();
    ctx.translate(nx, ny);
    ctx.scale(k, 1);
    cel(ctx, (dx, dy) => { ctx.moveTo(dx + 12, dy); ctx.ellipse(dx, dy, 12, 9 + f.flare * 2, 0, 0, TAU); }, skin, skinSh, L, 6, 0);
    ctx.strokeStyle = ink; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(0, -1 - f.noseWr * 2, 11 + f.flare * 2, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    if (f.noseWr > 0.25) {
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-14, -16); ctx.lineTo(-6, -11); ctx.moveTo(14, -16); ctx.lineTo(6, -11); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- mouth ----
  drawMouth(ctx, o, 86 + py * 0.9, Math.sin(psi) * A * 0.92, clamp(Math.cos(psi), 0.45, 1));

  // ---- hair (front) ----
  {
    cel(ctx, (dx, dy) => hairHalf(dx, dy), hairC, hairSh, L, 24, 7.5);
    // ahoge tuft (secondary motion)
    const tx = o.tuftX, ty = o.tuftY;
    const tuft = (dx: number, dy: number) => {
      const bx = 12 + A * 0.2 * Math.sin(psi) + dx, by = -B * 1.06 + dy;
      ctx.moveTo(bx - 14, by + 8);
      ctx.bezierCurveTo(bx - 12 + tx * 0.3, by - 30 + ty * 0.3, bx + 6 + tx * 0.8, by - 50 + ty * 0.8, bx + 36 + tx, by - 52 + ty);
      ctx.bezierCurveTo(bx + 26 + tx * 0.8, by - 26 + ty * 0.7, bx + 26 + tx * 0.3, by - 8, bx + 24, by + 8);
      ctx.closePath();
    };
    cel(ctx, tuft, hairC, hairSh, L, 8, 6.5);
    const tuft2 = (dx: number, dy: number) => {
      const bx = -62 + A * 0.25 * Math.sin(psi) + dx, by = -B * 0.98 + dy;
      ctx.moveTo(bx - 10, by + 10);
      ctx.bezierCurveTo(bx - 20 + tx * 0.2, by - 16, bx - 22 + tx * 0.5, by - 28 + ty * 0.4, bx - 40 + tx * 0.7, by - 30 + ty * 0.6);
      ctx.bezierCurveTo(bx - 10 + tx * 0.3, by - 14, bx + 6, by - 6, bx + 20, by + 8);
      ctx.closePath();
    };
    cel(ctx, tuft2, hairC, hairSh, L, 7, 6.5);
  }

  // ---- forehead lines / vein ----
  if (f.fLines > 0.08) {
    ctx.strokeStyle = C(PAL.skinSh, clamp(f.fLines * 1.3, 0, 1)); ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const y = -66 - i * 8 + py * 0.3 - (f.bLy + f.bRy) * 8;
      ctx.moveTo(-34 + i * 4, y); ctx.quadraticCurveTo(0, y - 5, 34 - i * 4, y); ctx.stroke();
    }
  }
  if (f.vein > 0.25) {
    const s = 1 + 0.18 * Math.sin(t * 22);
    ctx.save(); ctx.translate(A * 0.62 * Math.cos(psi * 0.3 + 0.2), -80); ctx.scale(s, s);
    ctx.strokeStyle = '#B6211E'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-14, -2); ctx.quadraticCurveTo(-4, -12, 0, 0); ctx.quadraticCurveTo(-6, 6, -16, 12);
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -6, 18, -16);
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, 8, 16, 14);
    ctx.stroke();
    ctx.restore();
  }

  // ---- brows (drawn over the hair so every expression reads) ----
  for (const sd of [-1, 1]) {
    const lon = sd * 0.55, cs = cosP(lon, psi);
    if (cs < 0.12) continue;
    const raise = sd < 0 ? f.bLy : f.bRy;
    const ang = sd < 0 ? f.bLa : f.bRa;
    drawBrow(ctx, A * sinP(lon, psi), -40 + py * 0.6 - raise * 24, sd, clamp(cs, 0.3, 1), ang, raise, hairC);
  }

  // ---- sunglasses ----
  if (f.glasses > 0.02) {
    const g = f.glasses;
    ctx.save();
    ctx.translate(0, (1 - g) * -70 + (1 - g) * (1 - g) * -30);
    ctx.globalAlpha = clamp(g * 3, 0, 1);
    const pts: number[] = [];
    for (let i = 0; i < 2; i++) {
      const sd = i === 0 ? -1 : 1;
      if (cosE[i] < 0.12) continue;
      const x = eyeX[i], cs = clamp(cosE[i], 0.3, 1);
      pts.push(x);
      ctx.save();
      ctx.translate(x, eyeY - 2);
      ctx.scale(cs, 1);
      const lens = (dx: number, dy: number) => {
        ctx.moveTo(-42 + dx, -26 + dy);
        ctx.lineTo(42 + dx, -26 + dy);
        ctx.quadraticCurveTo(46 + dx, 8 + dy, 30 + dx, 30 + dy);
        ctx.quadraticCurveTo(0 + dx, 38 + dy, -30 + dx, 22 + dy);
        ctx.quadraticCurveTo(-46 + dx, 4 + dy, -42 + dx, -26 + dy);
        ctx.closePath();
      };
      cel(ctx, lens, '#14131d', '#07070c', L, 12, 6.5, '#07070c');
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.moveTo(-26, -22); ctx.lineTo(-10, -22); ctx.lineTo(-30, 14); ctx.lineTo(-40, 10); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, -22); ctx.lineTo(4, -22); ctx.lineTo(-16, 14); ctx.lineTo(-22, 12); ctx.closePath(); ctx.fill();
      ctx.restore();
      // temple arm
      ctx.strokeStyle = '#14131d'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(x + sd * 42 * cs, eyeY - 22); ctx.lineTo(x + sd * 66 * cs, eyeY - 18); ctx.stroke();
    }
    if (pts.length === 2) {
      ctx.strokeStyle = '#14131d'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(pts[0] + 38 * clamp(cosE[0], 0.3, 1), eyeY - 22); ctx.quadraticCurveTo((pts[0] + pts[1]) / 2, eyeY - 30, pts[1] - 38 * clamp(cosE[1], 0.3, 1), eyeY - 22); ctx.stroke();
    }
    if (o.glint > 0.01) {
      const gx = (eyeX[1] ?? 50) + 18, gy = eyeY - 14;
      const r = 40 * Math.sin(clamp(o.glint, 0, 1) * Math.PI);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(gx, gy - r); ctx.quadraticCurveTo(gx, gy, gx + r, gy); ctx.quadraticCurveTo(gx, gy, gx, gy + r);
      ctx.quadraticCurveTo(gx, gy, gx - r, gy); ctx.quadraticCurveTo(gx, gy, gx, gy - r); ctx.fill();
    }
    ctx.restore();
  }

  // ---- tears & sweat (world-down physics) ----
  if (f.tear > 0.04 || f.wet > 0.7) {
    const rate = 0.55 + f.tear * 0.9;
    for (let si = 0; si < 2; si++) {
      const sd = si === 0 ? -1 : 1;
      if (cosE[si] < 0.2) continue;
      const ex = eyeX[si] + sd * 6;
      // wet track on cheek
      if (f.tear > 0.2) {
        ctx.strokeStyle = `rgba(190,225,255,${0.5 * f.tear})`; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(ex, eyeY + 28); ctx.quadraticCurveTo(ex + sd * 6, eyeY + 70, ex + sd * 3, eyeY + 108); ctx.stroke();
      }
      if (f.tear < 0.05) continue;
      const n = 3;
      for (let i = 0; i < n; i++) {
        const ph = (t * rate + i / n + hash(i * 7.3 + si * 3.1) * 0.5) % 1;
        const tau = ph * 1.5;
        // slow run down the cheek, then free fall off the chin
        const y0 = eyeY + 26;
        const run = Math.min(tau, 0.55);
        const ty = y0 + 140 * (run / 0.55) * 0.75 + (tau > 0.55 ? 0.5 * 2600 * (tau - 0.55) ** 2 + 330 * (tau - 0.55) : 0);
        const tx = ex + sd * (6 + 6 * Math.min(1, tau / 0.55));
        const al = tau < 0.08 ? tau / 0.08 : 1 - clamp((tau - 1.0) / 0.5, 0, 1);
        if (al <= 0) continue;
        drawDrop(ctx, tx, ty, 9 + f.tear * 3, al, '#bfe6ff');
      }
    }
  }
  if (f.sweat > 0.1) {
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1;
      const ph = (t * 0.9 + i * 0.47) % 1;
      drawDrop(ctx, sd * (A * 0.88) + sd * ph * 24, -64 + ph * 95 + ph * ph * 60, 10, f.sweat * (1 - ph * ph), '#d7f1ff');
    }
  }
}

function drawDrop(ctx: Ctx, x: number, y: number, r: number, alpha: number, col: string) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.9);
  ctx.bezierCurveTo(r * 1.1, -r * 0.4, r * 1.2, r * 0.9, 0, r * 1.05);
  ctx.bezierCurveTo(-r * 1.2, r * 0.9, -r * 1.1, -r * 0.4, 0, -r * 1.9);
  ctx.fillStyle = col; ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#2b5f86'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.1, r * 0.28, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawBrow(ctx: Ctx, x: number, y: number, sd: number, sx: number, ang: number, raise: number, col: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sd * sx, 1);
  const inY = -ang * 15 + (ang < 0 ? 0 : 0);
  const outY = ang * 6;
  const arch = 7 * (1 - clamp(Math.abs(ang), 0, 1));
  const p0 = [-30, inY], p2 = [32, outY], p1 = [0, (inY + outY) / 2 - arch * 2];
  const N = 8, top: number[] = [], bot: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const bx = (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0];
    const by = (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1];
    const tx = 2 * (1 - u) * (p1[0] - p0[0]) + 2 * u * (p2[0] - p1[0]);
    const ty = 2 * (1 - u) * (p1[1] - p0[1]) + 2 * u * (p2[1] - p1[1]);
    const l = Math.hypot(tx, ty) || 1;
    const nx = -ty / l, ny = tx / l;
    const th = (1 - u * 0.55) * 8.5 * (1 + 0.1 * raise);
    top.push(bx + nx * th, by + ny * th);
    bot.push(bx - nx * th, by - ny * th);
  }
  ctx.beginPath();
  ctx.moveTo(top[0], top[1]);
  for (let i = 2; i < top.length; i += 2) ctx.lineTo(top[i], top[i + 1]);
  for (let i = bot.length - 2; i >= 0; i -= 2) ctx.lineTo(bot[i], bot[i + 1]);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = C(PAL.ink); ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

interface EyeO { x: number; y: number; sx: number; sd: number; open: number; blink: number; f: Face; t: number; L: Light; seedv: number }
function drawEye(ctx: Ctx, e: EyeO) {
  const { f } = e;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.scale(e.sd * e.sx, 1); // local +x = outward
  const ink = C(PAL.ink);
  const openRaw = e.open * (1 - e.blink);
  const openEff = openRaw * (1 - 0.85 * f.smileEye);
  const closedLine = EH * 0.35;
  let top = lerp(closedLine, -EH, clamp(openEff, 0, 1));
  if (openEff > 1) top = -EH * (1 + (openEff - 1) * 0.9);
  let bottom = EH * 0.94 * (openEff > 1 ? 1 + (openEff - 1) * 0.6 : 1) - f.lowerLid * (EH * 0.94 - closedLine) * 0.6;
  bottom = Math.max(bottom, top + 1);
  const yi = f.lid * 11 + 2;   // inner corner (local -x)
  const yo = -f.lid * 7 - 1;   // outer corner
  const upper = () => {
    ctx.moveTo(-EW, yi);
    ctx.bezierCurveTo(-EW, yi + (top - yi) * 1.333, EW, yo + (top - yo) * 1.333, EW, yo);
  };
  const lower = () => {
    ctx.bezierCurveTo(EW, yo + (bottom - yo) * 1.333, -EW, yi + (bottom - yi) * 1.333, -EW, yi);
  };
  const visible = bottom - top > 3 && openEff > 0.06;
  if (visible) {
    ctx.save();
    ctx.beginPath(); upper(); lower(); ctx.closePath();
    ctx.clip();
    // sclera + lid shadow
    ctx.fillStyle = C(PAL.sclera); ctx.fillRect(-60, -60, 120, 120);
    // iris
    const nzx = noise1(e.t * 1.7 + e.seedv * 5) * 0.8, nzy = noise1(e.t * 1.3 + 9 + e.seedv) * 0.6; // micro saccades
    const gxL = (f.gx * e.sd < 0 ? f.gx * e.sd : f.gx * e.sd);
    const ix = clamp(gxL * 12 + nzx, -15, 15) + (e.sd < 0 ? 0 : 0);
    const iy = clamp(f.gy * 10 + nzy, -12, 12);
    const ir = 18.5 + (f.pupil < 0.8 ? 1 : 0);
    ctx.fillStyle = C(PAL.iris);
    ctx.beginPath(); ctx.arc(ix, iy, ir, 0, TAU); ctx.fill();
    // iris cel shadow (top, under lid)
    ctx.fillStyle = C(PAL.irisSh);
    ctx.beginPath(); ctx.arc(ix, iy, ir, Math.PI * 1.02, Math.PI * 1.98); ctx.arc(ix, iy + 9, ir * 0.98, Math.PI * 1.98, Math.PI * 1.02, true); ctx.fill();
    ctx.fillStyle = C(PAL.pupil);
    ctx.beginPath(); ctx.arc(ix, iy, 9.5 * f.pupil, 0, TAU); ctx.fill();
    // catchlights (light from upper-left)
    const sh = clamp(f.shine + f.wet * 0.2, 0, 1);
    ctx.fillStyle = `rgba(255,255,255,${0.15 + 0.85 * sh})`;
    const cr = 6.5 + f.wet * 2 + sh * 1.5;
    ctx.beginPath(); ctx.arc(ix - 8 * e.sd * 0 - 7, iy - 8, cr, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(ix + 8, iy + 9, 3 * (0.5 + sh * 0.7), 0, TAU); ctx.fill();
    // wet water-line
    if (f.wet > 0.05) {
      ctx.fillStyle = `rgba(190,230,255,${0.35 + f.wet * 0.5})`;
      ctx.beginPath();
      ctx.moveTo(-EW, yi + 4);
      ctx.bezierCurveTo(-EW, bottom - 6 - f.wet * 7, EW, bottom - 6 - f.wet * 7, EW, yo + 4);
      ctx.lineTo(EW, bottom + 6); ctx.lineTo(-EW, bottom + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${0.5 * f.wet})`;
      ctx.beginPath(); ctx.arc(8, bottom - 9, 3 + f.wet * 2, 0, TAU); ctx.fill();
    }
    // upper-lid cel shadow band
    ctx.fillStyle = 'rgba(64,50,100,0.28)';
    ctx.beginPath();
    ctx.moveTo(-EW, yi);
    ctx.bezierCurveTo(-EW, yi + (top - yi) * 1.333, EW, yo + (top - yo) * 1.333, EW, yo);
    ctx.lineTo(EW, yo + 12); 
    ctx.bezierCurveTo(EW, yo + (top - yo) * 1.333 + 13, -EW, yi + (top - yi) * 1.333 + 13, -EW, yi + 12);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // lid lines
  ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = visible ? 6.5 : 7.5;
  ctx.beginPath(); upper(); ctx.stroke();
  // lash flick at outer corner
  ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(EW - 2, yo); ctx.lineTo(EW + 9, yo - 5 - (visible ? 1 : -2)); ctx.stroke();
  if (visible) {
    ctx.lineWidth = 3.2; ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.moveTo(-EW + 4, yi); ctx.bezierCurveTo(-EW, yi + (bottom - yi) * 1.2, EW, yo + (bottom - yo) * 1.2, EW - 3, yo); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // happy-eye arch
  if (f.smileEye > 0.12) {
    ctx.globalAlpha = clamp(f.smileEye * 1.3, 0, 1);
    ctx.lineWidth = 7.5;
    ctx.beginPath(); ctx.moveTo(-EW, 6); ctx.quadraticCurveTo(0, -EH * 1.15, EW, 6); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // cheek-push crease
  if (f.lowerLid > 0.3 || f.smileEye > 0.3) {
    ctx.strokeStyle = C(PAL.skinSh); ctx.lineWidth = 4;
    ctx.globalAlpha = clamp(Math.max(f.lowerLid, f.smileEye) * 1.0, 0, 1);
    ctx.beginPath(); ctx.moveTo(-EW * 0.7, EH * 0.95 - f.lowerLid * 8); ctx.quadraticCurveTo(0, EH * 1.3 - f.lowerLid * 8, EW * 0.8, EH * 0.9 - f.lowerLid * 8); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawMouth(ctx: Ctx, o: HeadOpts, my: number, mx: number, sx: number) {
  const f = o.face, m = o.mouth;
  const t = o.t;
  const ink = C(PAL.ink);
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(sx, 1);
  const trem = f.mTrem * (Math.sin(t * 38) * 2.2 + Math.sin(t * 23 + 1) * 1.4);
  const lipSyncAmt = clamp(m.open, 0, 1.2);
  const open = clamp(Math.max(lipSyncAmt, f.mOpen) , 0, 1.3);
  const wide = clamp(f.mWide * m.width, 0.35, 1.9) * (1 - m.round * 0.15 * (m.open > 0.1 ? 1 : 0));
  let W = 36 * wide;
  const sm = f.mSmile + f.cheekLift * 0.1;
  const cyL = -sm * 13 - f.mSmirk * 15 * 0.0 + (f.mSmirk > 0 ? -f.mSmirk * 8 : 0) + (f.mPress ? 0 : 0);
  const cyR = -sm * 13 - Math.abs(f.mSmirk) * 15 * (f.mSmirk > 0 ? 1 : 0.3) - (f.mSmirk < 0 ? f.mSmirk * -8 : 0);
  // pressed lips: pull corners in & flatten
  W *= 1 - f.mPress * 0.18;
  const midY = clamp(sm, -1.2, 1.2) * 7 + (f.mSmirk > 0 ? 3 : 0) + trem * 0.4;
  const H = 46;
  const upH = open * H * 0.3 + (f.mTeeth > 0.5 && open < 0.2 ? 6 : 0);
  const loH = open * H * 0.7 + (f.mTeeth > 0.5 && open < 0.2 ? 6 : 0);
  const cl = (-W) + trem * 0.3, cr = W;
  const yl = cyL + trem * 0.5, yr = cyR - trem * 0.5;
  const cm = (yl + yr) / 2 + midY * 1.2;
  const rr = m.round;
  const kx = 0.55 - rr * 0.1;
  const opened = upH + loH > 4;
  const jaw = loH * 0.12; // jaw drops slightly

  if (!opened) {
    // closed / pressed / smile line
    ctx.strokeStyle = ink; ctx.lineWidth = 6.5 + f.mPress * 0.8;
    ctx.beginPath(); ctx.moveTo(cl, yl); ctx.quadraticCurveTo(0, cm * 1.2 + 2, cr, yr); ctx.stroke();
    if (sm > 0.3 && f.mSmile > 0.35) { // smile cheek creases
      ctx.lineWidth = 4; ctx.strokeStyle = C(PAL.skinSh);
      ctx.beginPath(); ctx.arc(cl - 6, yl - 4, 9, -0.9, 0.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(cr + 6, yr - 4, 9, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
    }
    if (f.mBite > 0.2) { ctx.fillStyle = C(PAL.teeth); ctx.beginPath(); ctx.rect(-10, 2, 22, 7); ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); }
  } else {
    const mouthPath = (dx: number, dy: number) => {
      ctx.moveTo(cl + dx, yl + dy);
      ctx.bezierCurveTo(cl * kx + dx * 0 + dx, cm - upH * 1.33 + dy, cr * kx + dx, cm - upH * 1.33 + dy, cr + dx, yr + dy);
      ctx.bezierCurveTo(cr * kx + dx, cm + loH * 1.33 + jaw + dy, cl * kx + dx, cm + loH * 1.33 + jaw + dy, cl + dx, yl + dy);
      ctx.closePath();
    };
    ctx.beginPath(); mouthPath(0, 0); ctx.fillStyle = C(PAL.mouthIn); ctx.fill();
    ctx.save(); ctx.beginPath(); mouthPath(0, 0); ctx.clip();
    const teethAmt = Math.max(m.teeth * 0.8, f.mTeeth);
    if (teethAmt > 0.05) {
      const th = Math.min(upH * 1.2 + 9, 9 + teethAmt * 16 + open * 8);
      ctx.fillStyle = C(PAL.teeth);
      ctx.fillRect(-W, cm - upH * 1.0 - 6, W * 2, th + 6 + (opened && open < 0.25 ? loH * 0.9 : 0));
      if (open < 0.25 && f.mTeeth > 0.5) { // clenched teeth: seam + separators
        ctx.strokeStyle = 'rgba(60,30,30,0.7)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-W, cm); ctx.lineTo(W, cm);
        for (let i = -3; i <= 3; i++) { ctx.moveTo(i * W / 3.6, cm - upH - 2); ctx.lineTo(i * W / 3.6, cm + loH + 2); }
        ctx.stroke();
      }
    }
    if (open > 0.4) { // tongue
      ctx.fillStyle = C(PAL.tongue);
      ctx.beginPath(); ctx.ellipse(0, cm + loH * 1.05, W * 0.5, loH * 0.55 + 2, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.beginPath(); mouthPath(0, 0);
    ctx.lineWidth = 6.5; ctx.strokeStyle = ink; ctx.lineJoin = 'round'; ctx.stroke();
  }
  ctx.restore();
}
