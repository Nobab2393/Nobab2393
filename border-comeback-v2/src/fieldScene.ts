// S2: the border field — walking, shock, chase, brick hit, ICU. Parallax world, wind to the LEFT.
import { Pose, blankPose, faceAt, FaceKey, ks, lerp, lerpPose, norm2, hash, TAU, INK, clamp, smooth } from "./core";
import { computeRig, drawProp, toWorld } from "./rig";
import { WALK, RUN, applyGait, idleLayer, mkTrack, fallClip, landings } from "./motion";
import { Env, PoseFn, actorDraw, armFK, seg } from "./stage";
import { KORMI, mkExtra } from "./characters";
import { bird, bounceY, circ, cloud, dust, flag, grass, impactStar, poly, rect, rrect, star5, tree } from "./bg";
import { FONT } from "./studioScene";

type C = CanvasRenderingContext2D;
export const T0 = 8.8;
export const LIGHT = norm2(-0.6, -0.8);
export const WIND = -1;
const GY = 1560;

const K_WALK = mkTrack(0.2, 3.1, 0.42, 0.7);
const K_BACK = mkTrack(3.95, 4.8, 0.45, 0.7);
const K_RUN = mkTrack(5.2, 6.9, 0.24, 1.3, true);
const kRoot = (s: number) => (s < 3.9 ? ks(s, [[0.2, -100], [3.1, 560]]) : s < 5.15 ? ks(s, [[3.95, 560], [4.8, 490]]) : ks(s, [[5.2, 490], [6.1, 330, "i"], [6.9, -170, "l"]]));
const K_FACE: FaceKey[] = [[0, "joy"], [2.6, "joy"], [3.1, "smile", 0.3], [3.4, "shock", 0.1], [4.0, "shock"], [4.5, "fear", 0.35], [6.7, "fear"], [6.88, "shock", 0.08], [6.95, "pain", 0.05], [7.5, "dizzy", 0.4], [10.5, "dizzy"]];

export function kormiS2(s: number): Pose {
  let p = blankPose();
  p.y = GY; p.face = s < 5.1 ? 1 : -1;
  const tr = s < 3.9 ? K_WALK : s < 5.15 ? K_BACK : K_RUN;
  const st = s < 5.15 ? WALK : RUN;
  applyGait(p, s, tr, kRoot, st);
  const moving = s > 0.2 && s < 3.1 || (s > 3.95 && s < 4.8) || (s > 5.2 && s < 6.9);
  idleLayer(p, s, KORMI.seed, moving ? 0.15 : 0.8);
  p.expr = faceAt(s, K_FACE);
  const hold = s < 3.55;
  if (hold) p.held[0] = "flowers";
  let w = seg(s, 0.1, 3.6, 0.25);
  armFK(p, 0, 1.2, 1.05, w);
  w = seg(s, 0.6, 3.0, 0.3); armFK(p, 1, 2.7 + 0.3 * Math.sin(s * 9), 0.5, w);
  w = seg(s, 3.7, 5.1, 0.2); armFK(p, 0, 1.9, 0.9, w); armFK(p, 1, 1.7, 0.8, w);
  if (s > 3.95 && s < 4.9) p.lean = -0.12;
  if (s >= 3.3 && s < 4.2) { p.headTurn = 0.3; p.shrug += 12 * seg(s, 3.3, 4.2, 0.1); }
  if (s > 8.0) { p.mods = { bandage: true, cast: 2 }; }
  if (s >= 6.86) {
    const f = blankPose(); f.y = GY; f.face = -1;
    const tl = Math.min(s - 6.9, 2.0);
    fallClip(f, Math.max(0, tl));
    f.x = ks(s, [[6.9, -170], [7.5, -260, "o"]]);
    f.expr = p.expr;
    if (s > 8.0) f.mods = { bandage: true, cast: 2 };
    f.breath = Math.sin(s * 2.4) * 0.5 + 0.5;
    f.arms[1] = { a: f.arms[1].a, b: f.arms[1].b };
    p = lerpPose(p, f, ks(s, [[6.86, 0], [6.96, 1]]));
  }
  return p;
}

interface Crowd { def: ReturnType<typeof mkExtra>; x0: number; y: number; sc: number; d: number; stop: number; weapon: string }
export const CROWD: Crowd[] = [0, 1, 2, 3, 4].map((i) => ({
  def: mkExtra(31 + i, "shirt", (["cap", "turban", "bald", "short", "messy"] as const)[i]),
  x0: [1030, 1110, 1190, 1270, 1350][i], y: [1575, 1548, 1600, 1560, 1585][i], sc: [1.0, 0.95, 1.04, 0.97, 1.0][i],
  d: [0, 0.12, 0.25, 0.08, 0.3][i], stop: 130 + i * 80, weapon: i % 2 ? "bamboo" : "brick",
}));
const crowdTrack = (c: Crowd) => mkTrack(5.3 + c.d, 7.5, 0.25, 1.3, true);
const crowdRoot = (c: Crowd) => (s: number) => ks(s, [[5.3 + c.d, c.x0], [7.5, c.stop, "s"]]);

export function crowdPose(i: number, s: number): Pose {
  const c = CROWD[i];
  const p = blankPose();
  p.y = c.y; p.scale = c.sc; p.face = -1; p.x = c.x0;
  const tr = crowdTrack(c);
  applyGait(p, s, tr, crowdRoot(c), RUN);
  const running = s > 5.3 + c.d && s < 7.6;
  idleLayer(p, s, c.def.seed, running ? 0.1 : 0.9);
  const shout = s > 3.0 && s < 7.4;
  const keys: FaceKey[] = [[0, "deadpan"], [2.7, "deadpan"], [3.2, "anger", 0.3], [3.6, i % 2 ? "rage" : "anger", 0.3], [6.95, i % 2 ? "rage" : "anger"], [7.3, i % 2 ? "shock" : "worry", 0.2], [8.3, "worry", 0.4], [10.5, i % 2 ? "worry" : "disgust", 0.5]];
  p.expr = faceAt(s, keys);
  p.held[0] = i === 0 && s > 6.45 ? null : (c.weapon as string);
  const sh = shout ? 0.35 : 0.1;
  let a0 = 2.2 + sh * Math.sin(s * 9 + i * 1.7), b0 = 0.5;
  if (i === 0) a0 = ks(s, [[0, a0], [6.0, 2.4], [6.3, 3.0], [6.45, 1.3, "o"], [6.75, 0.5]]);
  if (s > 7.3) { a0 = lerp(a0, 0.35, smooth((s - 7.3) / 0.3)); b0 = 0.5; }
  armFK(p, 0, a0, b0, 1);
  if (!running) armFK(p, 1, 0.9 + sh * Math.sin(s * 9 + i + 1), 1.8, 1);
  if (shout) { p.speak = 1; p.mouthO = 0.55 + 0.45 * Math.sin(s * 11 + i * 2); p.mouthW = 0.2 + 0.4 * Math.sin(s * 6 + i); }
  p.headTurn = 0.15;
  return p;
}

// ---- brick (ballistic: arc solved to land on the runner's head at the hit time)
const B_T0 = 6.45, B_HIT = 6.9, GRAV = 2600;
function brickPos(s: number) {
  const p0 = crowdPose(0, B_T0);
  const hand = toWorld(p0, computeRig(p0).hands[0]);
  const target = { x: -170, y: GY - 470 };
  const tau = B_HIT - B_T0;
  const vx = (target.x - hand.x) / tau, vy = (target.y - hand.y - 0.5 * GRAV * tau * tau) / tau;
  if (s < B_T0) return null;
  if (s < B_HIT) { const u = s - B_T0; return { x: hand.x + vx * u, y: hand.y + vy * u + 0.5 * GRAV * u * u, r: u * 14 }; }
  const u = s - B_HIT; // rebounds off the head, then bounces and rests
  return { x: target.x + 130 * (1 - Math.exp(-u * 3)) + 60 * u * 0, y: bounceY(u, target.y, -520, GY + 30, GRAV, 0.35), r: 6 + u * 5 * Math.exp(-u * 1.5) };
}

export function fieldEnv(s: number): Env { return { t: s + T0, light: LIGHT, wind: WIND, shadowCol: "#a98450", sx: 0.3 }; }

export function camS2(s: number) {
  const cx = ks(s, [[0, 260], [3.2, 800, "s"], [5.0, 800], [5.8, 420, "s"], [6.9, 100], [7.8, -20, "s"], [11, -20]]);
  const z = ks(s, [[0, 1], [3.3, 1], [3.45, 1.1, "o"], [4.4, 1.0], [6.88, 1], [6.95, 1.14, "o"], [7.6, 1.0]]);
  const ph = s - B_HIT; const amp = ph > 0 && ph < 0.7 ? 22 * Math.exp(-ph * 6) : 0;
  return { cx, z, sx: Math.sin(s * 80) * amp, sy: Math.cos(s * 71) * amp * 0.7 };
}

function layer(c: C, cx: number, f: number, fn: (lo: number, hi: number) => void) {
  c.save(); const off = f * (cx - 540); c.translate(-off, 0); fn(off - 120, off + 1200); c.restore();
}

export function drawFieldWorld(c: C, s: number) {
  const t = s + T0;
  const cam = camS2(s);
  const env = fieldEnv(s);
  c.save();
  c.translate(540 + cam.sx, 1300 + cam.sy); c.scale(cam.z, cam.z); c.translate(-540, -1300);
  const cx = cam.cx;
  // SKY — bands + sun + clouds drifting downwind (never frozen)
  rect(c, -200, -200, 1500, 2400, "#7fd0ff"); rect(c, -200, 700, 1500, 400, "#a5e0ff"); rect(c, -200, 1000, 1500, 500, "#d0f1ff");
  layer(c, cx, 0.02, () => { circ(c, 190, 300, 150, "rgba(255,244,190,0.35)"); circ(c, 190, 300, 100, "#fff2a8", 6); circ(c, 190, 300, 100, "rgba(255,255,255,0)"); });
  layer(c, cx, 0.08, (lo) => { for (let i = 0; i < 6; i++) cloud(c, lo + ((i * 330 + hash(i) * 120 + t * -26 * (0.7 + hash(i + 3) * 0.5)) % 1500 + 1500) % 1500, 220 + (i % 3) * 170, 1.3 + (i % 2) * 0.4, "#fff", "#dcefff"); });
  // far flock crossing
  layer(c, cx, 0.1, () => { for (let i = 0; i < 5; i++) bird(c, 1200 - ((t * 90 + i * 55) % 1700), 500 + Math.sin(t + i) * 20 + i * 18, 0.7, t, i); });
  // HILLS + TREE LINE (slow parallax)
  layer(c, cx, 0.16, (lo, hi) => { c.beginPath(); c.moveTo(lo, 1500); for (let x = lo; x <= hi; x += 40) c.lineTo(x, 1090 - 110 * Math.sin(x * 0.0031) - 60 * Math.sin(x * 0.0087)); c.lineTo(hi, 1500); c.fillStyle = "#8ecf8a"; c.fill(); });
  layer(c, cx, 0.3, (lo, hi) => {
    c.beginPath(); c.moveTo(lo, 1500); for (let x = lo; x <= hi; x += 40) c.lineTo(x, 1230 - 70 * Math.sin(x * 0.0052 + 1) - 30 * Math.sin(x * 0.013)); c.lineTo(hi, 1500); c.fillStyle = "#5fb36a"; c.fill();
    for (let i = Math.floor(lo / 360) - 1; i < hi / 360 + 1; i++) tree(c, i * 360 + hash(i) * 120, 1330, 0.55 + hash(i + 2) * 0.25, t, WIND, i, "#2f8f4e", "#3fa65c");
  });
  // BORDER: fence, checkpost, flag (mid-far)
  layer(c, cx, 0.6, (lo, hi) => {
    rect(c, lo, 1470, hi - lo, 120, "#8fcf6a");
    for (let i = Math.floor(lo / 160) - 1; i < hi / 160 + 1; i++) { rect(c, i * 160 - 7, 1360, 14, 130, "#7b5a3c"); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(i * 160 - 7, 1360, 14, 130); }
    c.strokeStyle = "#555a66"; c.lineWidth = 4;
    for (const y of [1385, 1430]) { c.beginPath(); c.moveTo(lo, y); for (let x = lo; x <= hi; x += 20) c.lineTo(x, y + Math.sin(x * 0.07) * 4); c.stroke(); for (let x = Math.floor(lo / 40) * 40; x < hi; x += 40) { c.beginPath(); c.moveTo(x - 6, y - 6); c.lineTo(x + 6, y + 6); c.moveTo(x + 6, y - 6); c.lineTo(x - 6, y + 6); c.stroke(); } }
    // checkpost
    rrect(c, 640, 1250, 300, 230, 10, "#e7d9b3", 6); poly(c, [[620, 1250], [790, 1170], [960, 1250]], "#c2493a", 6);
    rrect(c, 770, 1370, 70, 110, 6, "#6b4a2f", 5); rrect(c, 668, 1300, 70, 60, 6, "#9ed7f0", 5);
    rrect(c, 676, 1196, 230, 52, 8, "#fff", 5); c.fillStyle = INK; c.font = `900 38px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("সীমান্ত চৌকি", 791, 1224);
    flag(c, 1010, 1480, t, WIND, "#ff7b2e", "#fff", 2);
    // perched birds scatter when the crowd roars (reaction)
    for (let i = 0; i < 5; i++) {
      const bx = 140 + i * 60, by = 1360;
      const dt = s - 3.2; if (dt < 0) { circ(c, bx, by - 14, 12, "#444", 3); circ(c, bx + 8, by - 24, 8, "#555", 3); continue; }
      bird(c, bx - dt * (260 + hash(i) * 140), by - 20 - dt * (280 + hash(i + 7) * 120) + dt * dt * 40, 0.9, t, i);
    }
  });
  // GROUND + ROAD (action plane)
  rect(c, -400, 1480, 2000, 600, "#86c765");
  c.fillStyle = "#d9b57e"; c.fillRect(-400, 1515, 2000, 200);
  c.fillStyle = "#c79e63"; c.fillRect(-400, 1515, 2000, 10); c.fillRect(-400, 1705, 2000, 10);
  layer(c, cx, 1, (lo, hi) => { for (let i = Math.floor(lo / 230) - 1; i < hi / 230 + 1; i++) { grass(c, i * 230 + hash(i) * 80, 1500 + (i % 3) * 3, 0.9, t, WIND, i, "#3d9c4c", "#4fb55e"); } c.fillStyle = "#c7a46e"; for (let i = Math.floor(lo / 150); i < hi / 150; i++) c.fillRect(i * 150, 1600 + hash(i) * 70, 50, 7); });
  // ---- ACTORS depth sorted (world space, camera-tracked)
  c.save(); c.translate(540 - cx, 0);
  const items: { y: number; fn: () => void }[] = [];
  items.push({ y: GY, fn: () => {
    const p = kormiS2(s);
    actorDraw(c, KORMI, kormiS2, s, env, { blinks: [1.5, 3.45, 5.3, 6.95] });
    // dizzy stars + cartoon impact
    if (s > 7.2) { const h = toWorld(p, computeRig(p).head); for (let k = 0; k < 3; k++) { const a = s * 5 + (k * TAU) / 3; star5(c, h.x + Math.cos(a) * 90, h.y - 70 + Math.sin(a) * 20, 18, "#ffe14a", a); } }
    if (s >= B_HIT && s < B_HIT + 0.35) { const h = toWorld(p, computeRig(p).head); impactStar(c, h.x + 40, h.y - 20, s - B_HIT, 100); }
  } });
  CROWD.forEach((cr, i) => items.push({ y: cr.y, fn: () => actorDraw(c, cr.def, (tt) => crowdPose(i, tt), s, env, { blinks: [2.5 + i * 0.4, 7.4] }) }));
  items.sort((a, b) => a.y - b.y).forEach((it) => it.fn());
  // dropped flowers: gravity + bounce, tumbling
  if (s > 3.55) {
    const p0 = kormiS2(3.55); const h = toWorld(p0, computeRig(p0).hands[0]);
    const u = s - 3.55; const y = bounceY(u, h.y, -120, GY + 6, 2400, 0.3);
    c.save(); c.translate(h.x + 24 * Math.min(u, 0.5), y); c.rotate(Math.min(u, 0.9) * 5 + (u > 0.9 ? 1.6 : 0) - 0.2);
    drawProp(c, "flowers", { x: 0, y: 0, ang: 0 }, { t, light: LIGHT }, blankPose(), LIGHT, { x: 0, y: 0 }); c.restore();
  }
  const b = brickPos(s);
  if (b) { c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.scale(1.1, 1.1); drawProp(c, "brick", { x: 0, y: 0, ang: 0 }, { t, light: LIGHT }, blankPose(), LIGHT, { x: 0, y: 0 }); c.restore(); }
  // dust at every footfall
  const dustFor = (tr: ReturnType<typeof mkTrack>, f: (tt: number) => number, y: number, sc: number) => landings(tr).forEach((lt, k) => { const a = s - lt; if (a >= 0 && a < 0.7 && tr.run) dust(c, f(lt) + (k % 2 ? -20 : 20), y, a, sc); });
  dustFor(K_RUN, kRoot, GY, 1);
  CROWD.forEach((cr) => dustFor(crowdTrack(cr), crowdRoot(cr), cr.y, cr.sc));
  if (s > 6.95 && s < 7.7) dust(c, -230, GY, s - 6.95, 1.6);
  CROWD.forEach((cr, i) => { const a = s - 7.3; if (a > 0 && a < 0.7 && i % 2 === 0) dust(c, cr.stop - 60, cr.y, a, 1.3); }); // skid stop
  // ICU board falls in with gravity, bounces, then stands (heart-monitor beeps)
  if (s > 8.0) {
    const y = bounceY(s - 8.0, -500, 0, GY + 40, 3000, 0.28);
    c.save(); c.translate(-30, y); c.rotate(-0.04);
    c.strokeStyle = INK; c.lineWidth = 22; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -330); c.stroke(); c.strokeStyle = "#b9964a"; c.lineWidth = 12; c.stroke();
    rrect(c, -170, -480, 340, 190, 14, "#fff", 7); rect(c, -170, -480, 340, 62, "#d8262f");
    c.fillStyle = "#fff"; c.font = `900 50px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ICU", 0, -448);
    c.fillStyle = INK; c.font = `800 28px ${FONT}`; c.fillText("ট্রমা সেন্টার", 0, -392);
    c.strokeStyle = "#1ea35a"; c.lineWidth = 6; c.lineJoin = "round"; c.beginPath();
    for (let x = -150; x <= 150; x += 4) { const ph = ((x + 150) / 300 * 3 - (s * 1.6) % 1 * 3 + 6) % 1; const yy = -335 + (ph > 0.42 && ph < 0.5 ? -50 * Math.sin((ph - 0.42) / 0.08 * Math.PI) : 0); x === -150 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke();
    c.restore();
  }
  c.restore();
  // FOREGROUND: fast bamboo stalks + grass (parallax 1.5)
  layer(c, cx, 1.55, (lo, hi) => {
    for (let i = Math.floor(lo / 900) - 1; i < hi / 900 + 1; i++) {
      const x = i * 900 + 300 + hash(i) * 200; c.strokeStyle = INK; c.lineWidth = 46; c.lineCap = "round"; c.beginPath(); c.moveTo(x, 2000); c.lineTo(x + Math.sin(t * 1.3 + i) * 10 + WIND * 14, -50); c.stroke();
      c.strokeStyle = "#8fb04a"; c.lineWidth = 30; c.stroke(); c.strokeStyle = "#6f8d34"; c.lineWidth = 9; c.beginPath(); c.moveTo(x + 8, 2000); c.lineTo(x + 8 + Math.sin(t * 1.3 + i) * 10 + WIND * 14, -50); c.stroke();
    }
    for (let i = Math.floor(lo / 200) - 1; i < hi / 200 + 1; i++) grass(c, i * 200 + hash(i + 40) * 90, 1930, 1.6, t, WIND, i + 9, "#2e8a43", "#3f9f54");
  });
  c.restore();
  // warm afternoon grade (one sun, upper-left)
  c.fillStyle = "rgba(255,190,90,0.10)"; c.fillRect(0, 0, 1080, 1920);
  // speed lines at peak run
  if (s > 5.6 && s < 6.9) { c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 6; for (let i = 0; i < 10; i++) { const y = 700 + hash(i + Math.floor(s * 20)) * 900, x = hash(i * 3 + Math.floor(s * 20)) * 1080; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 160, y); c.stroke(); } }
}
export const fieldSfx = (() => {
  const o: [number, string, number?][] = [];
  landings(K_WALK).forEach((l) => o.push([l + T0, "step", 0.7]));
  landings(K_BACK).forEach((l) => o.push([l + T0, "step", 0.7]));
  landings(K_RUN).forEach((l) => o.push([l + T0, "run"]));
  [0, 2].forEach((i) => landings(crowdTrack(CROWD[i])).forEach((l) => { if (l < 7.5) o.push([l + T0, "run", 0.5]); }));
  o.push([3.15 + T0, "roar"], [3.4 + T0, "gasp"], [3.6 + T0, "thud", 0.4], [B_T0 + T0, "whoosh"], [B_HIT + T0, "bonk"], [B_HIT + 0.2 + T0, "boing"], [7.4 + T0, "slap", 0.4], [8.4 + T0, "thud"], [8.9 + T0, "beep"], [9.5 + T0, "beep"], [10.1 + T0, "beep"], [7.9 + T0, "wah"]);
  return o;
})();
void clamp;
