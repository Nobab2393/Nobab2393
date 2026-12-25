import { Actor, EMO, ease, seg, sm, lerp, clamp, gait, mixFace, mixPose, stand, drawCharacter, lv, setSat, setLight, bind, visemes, visemeAt, type Face, type Pose, type V, type Info } from './rig';
import { roomA, roomB, fgA, fgB, wallShadow, doorAngle } from './world';
import { LINES, SFX_CAPTIONS, CTA, distA, distB, xB } from './story';

type FK = { t: number; e: string; k?: number; o?: Partial<Face>; tr?: number };
const fk = (k: FK): Face => ({ ...mixFace(EMO.neutral, EMO[k.e], k.k ?? 1), ...k.o });
function faceAt(t: number, keys: FK[]): Face {
  if (t <= keys[0].t) return fk(keys[0]);
  for (let i = 0; i < keys.length - 1; i++) { const b = keys[i + 1]; if (t < b.t) return mixFace(fk(keys[i]), fk(b), sm(seg(t, b.t - (b.tr ?? 0.4), b.t))); }
  return fk(keys[keys.length - 1]);
}
function kfV(t: number, ks: [number, V][]): V {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) if (t < ks[i + 1][0]) return lv(ks[i][1], ks[i + 1][1], sm(seg(t, ks[i][0], ks[i + 1][0])));
  return ks[ks.length - 1][1];
}
const FACE_A: FK[] = [
  { t: 0, e: 'sad', k: 0.7, o: { px: -1, py: -0.1 } }, { t: 3.6, e: 'sad', k: 0.8, o: { px: -1, py: 0.3 } }, { t: 4.4, e: 'sad', k: 0.85, o: { px: -0.5, py: 0.2 }, tr: 0.6 },
  { t: 6.3, e: 'sad', k: 0.9, o: { px: 0, py: 0.1 }, tr: 0.7 }, { t: 7.2, e: 'grief', k: 0.55, o: { px: 0, py: 0.3 }, tr: 0.8 }, { t: 8.4, e: 'grief', k: 0.9, tr: 0.8 },
  { t: 9.3, e: 'sad', k: 0.8, o: { px: 0.8, py: 0.3, tears: 0.7, wet: 0.9 }, tr: 0.5 }, { t: 10.2, e: 'tired', k: 1, o: { px: 1, wet: 0.7 }, tr: 0.5 },
];
const FACE_B: FK[] = [
  { t: 11, e: 'hurry', k: 0.7, o: { py: 1 } }, { t: 13.3, e: 'hurry', k: 1, o: { py: 1, px: 0.2 } }, { t: 13.95, e: 'hurry', k: 1, o: { py: 1, mOpen: 0.1, mWide: 0.8 }, tr: 0.2 },
  { t: 14.08, e: 'shock', k: 1, tr: 0.06 }, { t: 15.0, e: 'horror', k: 1, tr: 0.9 }, { t: 16.2, e: 'horror', k: 1, o: { py: 1, px: 0 }, tr: 0.5 }, { t: 17.0, e: 'horror', k: 1, o: { py: 0, px: 0 }, tr: 0.5 },
  { t: 19.5, e: 'horror', k: 0.9, o: { mCurve: -0.7, px: 0.2 }, tr: 1.2 }, { t: 21.1, e: 'horror', k: 0.9, o: { px: 1, py: 0.4, mCurve: -0.7 }, tr: 0.2 }, { t: 21.9, e: 'fear', k: 1, o: { px: 0, py: 0 }, tr: 0.4 },
  { t: 24.4, e: 'pain', k: 0.55, o: { eyeL: 0.55, eyeR: 0.5, tears: 0.3 }, tr: 1.0 }, { t: 25.2, e: 'pain', k: 1, o: { wet: 1, tears: 1 }, tr: 0.3 }, { t: 26.4, e: 'grief', k: 1, o: { pale: 0.4, sweat: 0.6, py: 0.7 }, tr: 0.5 },
  { t: 27.6, e: 'grief', k: 0.9, o: { px: 0, py: 0.4, pale: 0.3, mWide: 1 }, tr: 0.5 }, { t: 29.0, e: 'sad', k: 1, o: { wet: 1, tears: 1, mCurve: -1, py: 0.1 }, tr: 0.8 },
];

function poseA(t: number): Pose {
  const P = stand(t);
  P.yaw = -0.85 * (1 - ease(t, 4.1, 6.4)) + 0.9 * ease(t, 9.7, 10.15);
  const w = 1 - 0.5 * Math.abs(P.yaw);
  P.fL = [-22 * w - 4, 0]; P.fR = [22 * w + 4, 0]; P.fd = P.yaw * 16;
  P.hL = kfV(t, [[0, [-55, -200]], [5.9, [-55, -200]], [6.4, [-32, -108]], [7.5, [-32, -108]], [8, [-42, -124]], [10, [-42, -124]]]);
  if (t > 6.5 && t < 7.4) P.hL = [P.hL[0] + Math.sin(t * 32) * 2.5, P.hL[1] + Math.cos(t * 28) * 2];
  P.hR = kfV(t, [[0, [-50, -165]], [4.5, [-50, -165]], [5.2, [2, -172]], [6.1, [2, -172]], [6.6, [-40, -135]], [7.6, [-40, -135]], [8.1, [10, -292]], [9, [10, -292]], [9.4, [70, -195]], [10, [70, -195]]]);
  P.fistL = 1 - ease(t, 5.9, 6.3); P.fistR = 1 - ease(t, 4.5, 5.0);
  P.tilt = 0.14 * ease(t, 8, 8.5) - 0.14 * ease(t, 9.3, 9.7) - 0.04 * ease(t, 4.2, 4.8);
  P.lean = -0.015 + 0.05 * ease(t, 7.8, 8.4) - 0.05 * ease(t, 9.3, 9.7);
  P.breath = Math.sin(t * 2.0) + 1.6 * Math.sin(seg(t, 6.2, 7.5) * Math.PI);
  P.hip = [P.hip[0], P.hip[1] + 3 * ease(t, 7.5, 8.5)];
  const k = ease(t, 9.85, 10.2);
  if (k > 0) { const g = gait(distA(t), { D: 120, ts: 0.62, lift: 14, bob: 3, swing: 12, lean: 0.05 }); const W: Pose = { ...stand(t), ...g, yaw: 0.9, fd: 18, tilt: 0.12, splay: 2 } as Pose; return mixPose(P, W, k); }
  return P;
}
function poseB(t: number): Pose {
  const base = stand(t);
  const g = gait(distB(t), { D: 150, ts: 0.6, lift: 16, bob: 4, swing: 0, lean: 0.1 });
  const W: Pose = { ...base, ...g, yaw: 0.5, fd: 8, splay: 3, zip: ease(t, 13.62, 14.04), fistL: 1, fistR: 1 } as Pose;
  const j1 = Math.sin(t * 26) * 2.2, j2 = Math.cos(t * 31) * 2;
  W.hL = [-10 + j1, -150 + j2];
  const S: Pose = { ...base, hip: [Math.sin(t * 40) * (t > 24.8 ? 1.6 : 0.9), -138 + Math.sin(t * 37) * (t > 24.8 ? 1.5 : 0.9) + 6 * ease(t, 24.8, 25.3)], lean: -0.025 + 0.05 * ease(t, 24.8, 25.4), tilt: 0.12 * ease(t, 27, 28.5), yaw: 0, fL: [-30, 0], fR: [30, 0], fd: 0, splay: 8,
    hL: [-62 + Math.sin(t * 33) * 1.5, -112 + Math.cos(t * 29) * 1.5], hR: [62 + Math.cos(t * 31) * 1.5, -112 + Math.sin(t * 27) * 1.5], fistL: 1, fistR: 1, zip: 1, breath: 0.25 * Math.sin(t * 9), zipGlow: ease(t, 15, 16) * (1 - ease(t, 25.4, 26)) } as Pose;
  const P = mixPose(W, S, ease(t, 13.45, 13.9));
  P.zipGlow = S.zipGlow; P.zip = t < 13.62 ? 0 : t < 14.04 ? ease(t, 13.62, 14.04) : 1;
  const u = t - 14.05; if (u > 0 && u < 0.6) P.sq = 0.055 * Math.exp(-9 * u) * Math.cos(26 * u);
  const tab: V = [P.hip[0] + 4, P.hip[1] - lerp(-22, 3, P.zip) + 5];
  const belt = W.hL;
  let hL: V = lv(belt, S.hL, ease(t, 14.05, 14.7)); let hR: V = lv([14 - j1, -148 + j2], tab, ease(t, 13.3, 13.6));
  if (t > 13.62 && t < 14.05) hR = [tab[0] + Math.sin(t * 60) * 1.5, tab[1] + 3];
  if (t > 14.05) hR = t < 15.5 ? [tab[0] + Math.sin(t * 45) * 1.2, tab[1] + 2] : lv(tab, S.hR, ease(t, 15.5, 16.3));
  if (t > 25.0) {
    hR = kfV(t, [[25, S.hR], [25.9, [26, -140]], [26.45, [12, -143]], [26.8, [34, -132]], [27.2, [26, -138]], [28.6, [26, -138]], [29.0, [8, -176]]]);
    hL = kfV(t, [[25, S.hL], [27.3, S.hL], [27.9, [-18, -140]], [28.3, [-34, -126]], [28.7, [-34, -126]], [29.2, [-40, -150]]]);
    hR = [hR[0] + Math.sin(t * 34) * 1.4, hR[1] + Math.cos(t * 30) * 1.4]; hL = [hL[0] + Math.cos(t * 33) * 1.4, hL[1] + Math.sin(t * 28) * 1.4];
  }
  P.hL = hL; P.hR = hR; P.fistR = 1; P.fistL = 1;
  return P;
}

interface Part { x: number; y: number; vx: number; vy: number; life: number; kind: 'sweat' | 'tear' }
const HB: number[] = []; { let h = 15.6, g = 1.05; while (h < 25.4) { HB.push(h); h += g; g = Math.max(0.62, g - 0.04); } }
const VIS = LINES.map(l => visemes(l.text));

export class Film {
  actor = new Actor(7, [4.2, 10.3, 14.45, 18.2, 24.0, 26.6]);
  parts: Part[] = []; last = 0; info: Info | null = null; sp = 0; mo = 0; mw = 1; sweatT = 0; tearT = 0; lastX = 0; lastY = 0;
  reset() { this.parts = []; this.last = 0; this.actor = new Actor(7, [4.2, 10.3, 14.45, 18.2, 24.0, 26.6]); this.info = null; }

  render(ctx: CanvasRenderingContext2D, t: number, W = 540, H = 960, overlays = true, subtitles = true, graphics = true) {
    const dt = clamp(t - this.last, 0.001, 0.05); this.last = t; bind(ctx);
    const A = t < 11.0;
    const satBase = A ? 0.16 : 0.16 + 0.84 * ease(t, 11.0, 11.6);
    setSat(satBase * (1 - 0.25 * ease(t, 14.1, 15) - 0.15 * ease(t, 25, 27)));
    setLight(-0.8, -0.4);
    // ---- camera
    let z: number, cx: number, cy: number, shake = 0;
    if (A) { z = 2.05 + 0.25 * sm(seg(t, 0, 4)) - 0.35 * ease(t, 4.1, 6.5) + 0.1 * ease(t, 6.5, 9.5); cx = 292 + t * 1.0 + 0.5 * distA(t); cy = 665; }
    else if (t < 13.8) { z = 1.15 + 0.05 * ease(t, 12, 13.8); cx = Math.max(270, xB(t) - 40); cy = 640; }
    else { const k = seg(t, 14.05, 25); z = t < 14.05 ? lerp(1.2, 1.35, ease(t, 13.8, 14.05)) : 1.55 + 0.45 * sm(k) + 0.6 * ease(t, 25, 30);
      cx = 352 + (t < 14.05 ? (xB(t) - 352) : 0); cy = t < 14.05 ? 700 : lerp(735, 690, sm(k)) - 50 * ease(t, 25, 30);
      const u = t - 14.05; if (u > 0) { z += 0.22 * Math.exp(-7 * u); shake = 9 * Math.exp(-6 * u) * Math.sin(u * 85); }
      if (t > 15.6 && t < 25.4) for (const h of HB) { const d = t - h; if (d > 0 && d < 0.3) z *= 1 + 0.006 * Math.exp(-d * 14); } }
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
    ctx.translate(W / 2 + shake, H / 2 + shake * 0.6); ctx.scale(z, z); ctx.translate(-cx, -cy);
    // ---- scene
    const cell: { x: number; y: number } = A ? { x: 330 + distA(t), y: 900 } : { x: xB(t), y: 900 };
    const P = A ? poseA(t) : poseB(t);
    const F0 = faceAt(t, A ? FACE_A : FACE_B);
    // lip sync (mouth follows the words), emotion carried in the face
    const li = LINES.findIndex(l => t >= l.a && t <= l.b); let tv = { o: 0, w: 1 }, speaking = 0, gain = 1, trem = 0;
    if (li >= 0) { const L = LINES[li]; tv = visemeAt(VIS[li], (t - L.a) / (L.b - L.a)); speaking = 1; gain = L.gain; trem = L.tremble; }
    else if (t > 25 && t < 26.05) { tv = { o: 0.34 + 0.16 * Math.sin(t * 13), w: 1.15 }; speaking = 1; }
    const kk = 1 - Math.exp(-dt * 26); this.mo += (tv.o * gain - this.mo) * kk; this.mw += (tv.w - this.mw) * kk; this.sp += (speaking - this.sp) * (1 - Math.exp(-dt * 12));
    const F: Face = { ...F0 };
    F.mOpen = lerp(F0.mOpen, this.mo + F0.mOpen * 0.3 + trem * Math.sin(t * 42) * 0.04, this.sp); F.mWide = lerp(F0.mWide, F0.mWide * this.mw, this.sp);
    F.browL += Math.sin(t * 1.7) * 0.04; F.px += Math.sin(t * 2.3) * 0.04; F.mSkew += 0.08; F.angR += 0.05;
    if (li >= 0) { F.browL += 0.1 * Math.sin(t * 6); F.mCurve = lerp(F.mCurve, F.mCurve, 1); }
    const blink = this.actor.blink(t);
    // background (living world)
    if (A) { roomA(ctx, t, cx); const inf = this.info; if (inf) wallShadow(ctx, cell.x + inf.head[0], cell.y + inf.head[1], cell.y + P.hip[1], -0.8); }
    else { const hop = t - 14.05; roomB(ctx, t, cx, hop); const inf = this.info; if (inf && t > 11.5) wallShadow(ctx, cell.x + inf.head[0], cell.y + inf.head[1], cell.y + P.hip[1], -0.8); }
    // character (clipped by the doorway while the door is opening)
    ctx.save();
    if (!A && t < 12.4) { const a = doorAngle(t) * Math.PI / 180; ctx.beginPath(); ctx.rect(40 + 110 * Math.cos(a), 0, 3000, 3000); ctx.clip(); }
    const show = A || t > 11.1;
    if (show) this.info = drawCharacter(ctx, this.actor, P, F, { x: cell.x, y: cell.y, s: 1, blink });
    ctx.restore();
    const inf = this.info;
    // housefly circles his head in the silence
    if (!A && inf && t > 15.8 && t < 25.4) { const hx = cell.x + inf.head[0], hy = cell.y + inf.head[1]; const fx = hx + Math.sin(t * 3.1) * 78 + Math.sin(t * 7.3) * 18, fy = hy - 10 + Math.cos(t * 2.3) * 52 + Math.sin(t * 5.1) * 14;
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(fx - 2, fy - 3, 3.5, 1.6, Math.sin(t * 90), 0, 7); ctx.ellipse(fx + 2, fy - 3, 3.5, 1.6, -Math.sin(t * 90), 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, 7); ctx.fill(); }
    // particles: sweat + tears obey gravity
    if (inf) {
      this.sweatT -= dt; this.tearT -= dt;
      if (F.sweat > 0.5 && this.sweatT < 0) { this.sweatT = 0.22 + Math.random() * 0.25; const s = Math.random() < 0.5 ? -1 : 1; this.parts.push({ x: cell.x + inf.head[0] + s * 36, y: cell.y + inf.head[1] - 22 + Math.random() * 30, vx: s * (20 + Math.random() * 30), vy: -40, life: 1.6, kind: 'sweat' }); }
      if (F.tears > 0.6 && this.tearT < 0) { this.tearT = 0.5 + Math.random() * 0.4; const e = Math.random() < 0.5 ? inf.eyeL : inf.eyeR; this.parts.push({ x: cell.x + e[0] * 1, y: cell.y + e[1] + 24, vx: (Math.random() - 0.5) * 8, vy: 10, life: 1.8, kind: 'tear' }); }
    }
    for (const p of this.parts) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.y > 900) p.life = 0; }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const p of this.parts) { ctx.fillStyle = p.kind === 'tear' ? '#a6dcff' : '#d6f0ff'; ctx.strokeStyle = '#2a4a6a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p.x, p.y - 7); ctx.quadraticCurveTo(p.x + 5, p.y, p.x, p.y + 4); ctx.quadraticCurveTo(p.x - 5, p.y, p.x, p.y - 7); ctx.fill(); ctx.stroke(); }
    // foreground parallax layer (moves faster than the action layer)
    ctx.save(); ctx.translate((cx - 270) * -0.3, 0); if (A) fgA(ctx, t); else fgB(ctx, t); ctx.restore();
    ctx.restore();
    // ---- grade / mood overlays (screen space)
    ctx.fillStyle = A ? 'rgba(60,80,125,0.13)' : 'rgba(255,196,120,0.07)'; ctx.fillRect(0, 0, W, H);
    const vig = A ? 0.3 : 0.12 + 0.38 * ease(t, 14.1, 20); const g = ctx.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, H * 0.62); g.addColorStop(0, 'rgba(8,8,30,0)'); g.addColorStop(1, `rgba(8,8,30,${vig})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (t >= 11 && t < 11.35) { ctx.fillStyle = `rgba(255,255,255,${1 - seg(t, 11, 11.35)})`; ctx.fillRect(0, 0, W, H); }
    if (t >= 14.05 && t < 14.2) { ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - seg(t, 14.05, 14.2))})`; ctx.fillRect(0, 0, W, H); }
    if (t < 11) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 34, W, 34); }
    if (overlays) this.overlays(ctx, t, W, H, subtitles, graphics);
  }

  overlays(ctx: CanvasRenderingContext2D, t: number, W: number, _H: number, subtitles = true, graphics = true) {
    const FONT = '"Hind Siliguri","Noto Sans Bengali","Nirmala UI",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    if (graphics && t < 3.2) { ctx.globalAlpha = Math.min(1, t / 0.5) * (1 - seg(t, 2.5, 3.2)); ctx.font = `700 25px ${FONT}`; ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText('দুনিয়ার সবচেয়ে বড় কষ্ট 💀', W / 2, 92); ctx.fillStyle = '#fff'; ctx.fillText('দুনিয়ার সবচেয়ে বড় কষ্ট 💀', W / 2, 92); ctx.globalAlpha = 1; }
    if (subtitles) for (const s of SFX_CAPTIONS) if (t >= s.a && t <= s.b) {
      const u = t - s.a; ctx.save(); ctx.translate(W / 2, 175); ctx.rotate(-0.07); const sc = 1 + 0.4 * Math.exp(-u * 9) * Math.cos(u * 26); ctx.scale(sc, sc); ctx.globalAlpha = 1 - seg(t, s.b - 0.3, s.b);
      ctx.font = `700 26px ${FONT}`; ctx.lineWidth = 6; ctx.strokeStyle = '#7a0f1c'; ctx.strokeText(s.text, 0, 0); ctx.fillStyle = '#ffd43b'; ctx.fillText(s.text, 0, 0); ctx.restore();
    }
    const L = subtitles ? LINES.find(l => t >= l.a - 0.1 && t <= l.b + 0.35) : undefined;
    if (L) {
      const al = Math.min(1, (t - (L.a - 0.1)) / 0.12, (L.b + 0.35 - t) / 0.15); ctx.globalAlpha = clamp(al); ctx.font = `700 20px ${FONT}`; ctx.textAlign = 'left';
      const toks: { w: string; hl: boolean; glue: boolean }[] = []; let prev = '';
      L.text.split('*').forEach((s, i) => { const re = /\S+/g; let m: RegExpExecArray | null; while ((m = re.exec(s))) toks.push({ w: m[0], hl: i % 2 === 1, glue: m.index === 0 && i > 0 && prev.length > 0 && !/\s$/.test(prev) }); prev = s; });
      const sp = ctx.measureText(' ').width, maxW = 460; const lines: { w: string; hl: boolean; x: number; glue: boolean }[][] = [[]]; let x = 0;
      for (const k of toks) { const ww = ctx.measureText(k.w).width; if (x + ww > maxW && !k.glue && lines[lines.length - 1].length) { lines.push([]); x = 0; } lines[lines.length - 1].push({ ...k, x: x + (k.glue ? -sp : 0) }); x += ww + (k.glue ? 0 : sp); }
      const base = 800 - (lines.length - 1) * 30;
      lines.forEach((ln, li) => { const last = ln[ln.length - 1]; const tw = last.x + ctx.measureText(last.w).width; const ox = (W - tw) / 2; ln.forEach(k => { const xx = ox + k.x + (k.glue ? sp : 0) - (k.glue ? sp : 0); ctx.lineWidth = 5; ctx.strokeStyle = '#120a1a'; ctx.strokeText(k.w, xx, base + li * 30); ctx.fillStyle = k.hl ? '#ffd43b' : '#ffffff'; ctx.fillText(k.w, xx, base + li * 30); }); });
      ctx.globalAlpha = 1; ctx.textAlign = 'center';
    }
    if (graphics && t > 25.3) {
      const u = ease(t, 25.3, 25.8), by = lerp(-160, 62, u); ctx.save(); ctx.translate(W / 2, by + 62); const pl = 1 + 0.012 * Math.sin(t * 6); ctx.scale(pl, pl);
      ctx.fillStyle = 'rgba(16,10,32,0.82)'; ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.roundRect(-230, -58, 460, 116, 20); ctx.fill(); ctx.stroke();
      ctx.font = `700 15px ${FONT}`; ctx.fillStyle = '#fff'; const words = CTA.split(' '); const out: string[] = []; let cur = '';
      for (const w of words) { if (ctx.measureText(cur + ' ' + w).width > 420) { out.push(cur.trim()); cur = w; } else cur += ' ' + w; } out.push(cur.trim());
      out.forEach((s, i) => ctx.fillText(s, 0, -22 + i * 24)); ctx.restore();
    }
  }
}
