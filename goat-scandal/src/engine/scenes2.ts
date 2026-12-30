/* eslint-disable @typescript-eslint/no-explicit-any */
import { TAU, clamp, lerp, ease, seg, hash, setLight, faceAt, FKey, expr, dk, OUT, LIGHT } from "./core";
import { Ctx } from "./rig";
import { actor, keyPose, walkCycle, idlePose, G, villager } from "./anim";
import { Cam, beginCam, layer, haatBack, haatCrowdMid, haatFront, FONT, cup, steam, phone, fan, spinFan, clock, chair, fall, sparkText, dust, rect, poly, circ, celBox, sky, gust, GY, commentBubble, tree } from "./world";
import { goatA, sitPose, flashOverlay, swingAt } from "./scenes1";

const clampN = clamp;
function cloth(ctx: Ctx, x: number, y: number, w: number, h: number, col: string, t: number, seed: number, wind = 1) {
  const n = 8; const top: number[][] = [], bot: number[][] = [];
  for (let i = 0; i <= n; i++) { const fx = i / n; top.push([x + fx * w, y]); bot.push([x + fx * w + Math.sin(fx * 5 - t * 4 + seed) * 7 * wind * fx, y + h + Math.sin(fx * 6 - t * 5 + seed) * 6 * wind]); }
  ctx.beginPath(); top.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); for (let i = n; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
}
function buildings(ctx: Ctx, off: number, base: number, t: number, cols: string[], sc = 1) {
  for (let i = -2; i < 9; i++) {
    const x = ((((i * 300 + off) % 2700) + 2700) % 2700) - 700;
    const h = (320 + hash(i * 3.3) * 280) * sc, w = 280;
    rect(ctx, x, base - h, w, h, cols[Math.abs(i) % cols.length], 4);
    ctx.fillStyle = "rgba(20,16,40,0.18)"; ctx.fillRect(x + w * 0.72, base - h, w * 0.28, h);
    for (let r = 0; r < h / 90 - 1; r++) for (let c = 0; c < 3; c++) {
      const lit = hash(i * 10 + r * 3 + c) > 0.6;
      rect(ctx, x + 28 + c * 84, base - h + 30 + r * 90, 48, 56, lit ? "#ffe9a0" : "#5d7da0", 3);
    }
    if (i % 3 === 0) { ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 20, base - h * 0.6); ctx.lineTo(x + w + 20, base - h * 0.6); ctx.stroke(); for (let k = 0; k < 3; k++) cloth(ctx, x + 20 + k * 85, base - h * 0.6, 48, 54, ["#ff7a7a", "#7ad0ff", "#ffe27a"][k], t, i + k, gust(t)); }
  }
}
function wheel(ctx: Ctx, x: number, y: number, r: number, ang: number) {
  circ(ctx, x, y, r, "#26222c", 5); circ(ctx, x, y, r * 0.62, "#c9cdd4", 3);
  ctx.strokeStyle = "#555", ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const a = ang + i * TAU / 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); ctx.stroke(); }
  circ(ctx, x, y, r * 0.15, "#555", 3);
}
function desk(ctx: Ctx, x: number, y: number, w: number, col: string) {
  celBox(ctx, x, y + 24, w, 1380 - y - 24 + 10, dk(col, 0.88));
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; for (let i = 0; i < 2; i++) { rect(ctx, x + w - 190, y + 50 + i * 110, 160, 90, col, 3.5, 4); circ(ctx, x + w - 110, y + 95 + i * 110, 8, "#d9b84a", 3); }
  celBox(ctx, x - 20, y, w + 40, 30, col, 4);
}
function room(ctx: Ctx, cam: Cam, t: number, o: { wall: string; floor: string; sky?: string; fanAng?: number; fanBlur?: number; clockOn?: boolean; shaft?: boolean; curtain?: string; wx?: number; trim?: string }) {
  const wind = gust(t);
  layer(ctx, cam, 0.92, () => {
    ctx.fillStyle = o.wall; ctx.fillRect(-900, -600, 3200, 2000);
    ctx.fillStyle = o.trim ?? dk(o.wall, 0.85); ctx.fillRect(-900, 1130, 3200, 250); ctx.fillStyle = OUT; ctx.fillRect(-900, 1128, 3200, 4);
    const wx = o.wx ?? 120;
    rect(ctx, wx, 330, 330, 460, o.sky ?? "#9bd4f0", 8);
    for (let i = 0; i < 2; i++) { const cx = wx + ((t * 14 + i * 190) % 400) - 40; ctx.save(); ctx.beginPath(); ctx.rect(wx, 330, 330, 460); ctx.clip(); circ(ctx, cx, 480 + i * 90, 46, "#fff", 0); circ(ctx, cx + 40, 490 + i * 90, 36, "#fff", 0); ctx.restore(); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(wx + 165, 330); ctx.lineTo(wx + 165, 790); ctx.moveTo(wx, 560); ctx.lineTo(wx + 330, 560); ctx.stroke();
    if (o.curtain) { // curtains billow in the breeze
      for (const side of [0, 1]) { const bx = side ? wx + 330 : wx; const sw = Math.sin(t * 1.6 + side) * 14 * wind; poly(ctx, [[bx, 320], [bx + (side ? -90 : 90), 320], [bx + (side ? -100 : 100) + sw, 640], [bx + (side ? -60 : 60) + sw * 1.5, 800], [bx + sw * 0.6, 800]], o.curtain, true, 4); }
    }
    if (o.clockOn) clock(ctx, 760, 300, 62, t);
    if (o.fanAng !== undefined) fan(ctx, 540, 190, 190, o.fanAng, o.fanBlur ?? 0);
    // framed picture that sways slightly
    ctx.save(); ctx.translate(960, 330); ctx.rotate(Math.sin(t * 0.8) * 0.01); rect(ctx, -50, 0, 100, 120, "#f6e9c8", 5); rect(ctx, -34, 16, 68, 88, "#7fb2d8", 3); ctx.restore();
  });
  layer(ctx, cam, 1, () => {
    ctx.fillStyle = o.floor; ctx.fillRect(-900, 1380, 3200, 1100);
    ctx.fillStyle = dk(o.floor, 0.9); for (let i = 0; i < 8; i++) ctx.fillRect(-900, 1420 + i * 90, 3200, 4);
    if (o.shaft) { const wx = o.wx ?? 120; ctx.fillStyle = "rgba(255,240,170,0.2)"; ctx.beginPath(); ctx.moveTo(wx, 790); ctx.lineTo(wx + 330, 790); ctx.lineTo(wx + 760, 1700); ctx.lineTo(wx + 360, 1700); ctx.fill(); }
  });
}
function sittingActor(ctx: Ctx, look: any, x: number, ground: number, scale: number, facing: number, t: number, extra: any, o: any) {
  return actor(ctx, look, { ...idlePose(t, o.seed ?? 1), ...sitPose(ground, scale), ...extra, x, ground, scale, facing, yaw: extra.yaw ?? 0.4 }, { t, ...o });
}
function tvPic(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, kind: "frozenNews" | "goat" | "feed") {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = kind === "goat" ? "#9ed6e8" : "#1d3f86"; ctx.fillRect(x, y, w, h);
  if (kind === "goat") { goatA(ctx, { x: x + w * 0.35, ground: y + h - 6, scale: 0.34, t, keys: [[0, "laugh"]], chew: 0, tag: "none", bounce: Math.sin(t * 22) * 0.4, laugh: 1 }); }
  else if (kind === "frozenNews") { actor(ctx, "matiur", { x: x + w * 0.5, ground: y + h + 40, scale: 0.42, facing: 1, yaw: 0.2, ...idlePose(0, 1) }, { t: 0, face: expr("disgust"), seed: 2 }); ctx.fillStyle = "#e22"; ctx.fillRect(x, y + h - 22, w, 22); }
  ctx.fillStyle = `rgba(255,255,255,${0.06 + 0.05 * Math.sin(t * 40)})`; for (let i = 0; i < h; i += 6) ctx.fillRect(x, y + i, w, 2);
  ctx.restore(); ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.strokeRect(x, y, w, h);
}

// ============ TEA STALL (22–26 phone zoom, 55.5–59 TV freeze) ============
export function sceneTea(ctx: Ctx, t: number, mode: "phone" | "tv") {
  setLight(1, 0.9);
  const t0 = mode === "phone" ? 22 : 55.5;
  const lt_ = t - t0;
  const cam: Cam = { x: 560 + lt_ * 8, y: 960, z: 1.1 + ease(lt_ / 4) * 0.12, shake: mode === "tv" && lt_ < 0.5 ? 6 : 0 };
  beginCam(ctx, cam, t);
  const wind = gust(t);
  layer(ctx, cam, 0, () => sky(ctx, t, { a: "#8fcdea", b: "#bfe4ef", c: "#e8efe0", sun: [820, 240, "#fff0a0"], clouds: 4, birds: true }));
  layer(ctx, cam, 0.3, () => { buildings(ctx, 0, 1300, t, ["#e5a97a", "#c9d2a0", "#d7a0b2", "#9fc2d9"], 1); });
  // overhead wires with crows
  layer(ctx, cam, 0.7, () => { ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-300, 560); ctx.quadraticCurveTo(540, 610 + Math.sin(t * 2) * 3, 1500, 540); ctx.stroke(); for (let i = 0; i < 3; i++) { const bx = 260 + i * 200, by = 590 + Math.sin(i) * 5; ctx.fillStyle = "#26222c"; ctx.beginPath(); ctx.ellipse(bx, by - 16 + Math.sin(t * 3 + i) * 1.5, 16, 12, 0, 0, TAU); ctx.fill(); circ(ctx, bx + 14, by - 26, 7, "#26222c", 0); } });
  layer(ctx, cam, 0.85, () => { // road + rickshaw
    ctx.fillStyle = "#8d8a94"; ctx.fillRect(-900, 1290, 3200, 140);
    const rx = ((t * 150) % 2500) - 450;
    wheel(ctx, rx, 1360, 48, rx / 48); wheel(ctx, rx + 190, 1360, 48, (rx + 190) / 48);
    rect(ctx, rx - 10, 1230, 210, 24, "#e8443a", 4, 6); poly(ctx, [[rx + 40, 1230], [rx + 190, 1230], [rx + 160, 1140], [rx + 50, 1140]], "#ffcf3a");
    const ph = rx / 30;
    actor(ctx, villager(33), { ...idlePose(t, 2), hipY: 1250 - 20, lL: [1.1 + Math.sin(ph) * 0.4, 1.3 + Math.max(0, Math.sin(ph)) * 0.6], lR: [1.1 - Math.sin(ph) * 0.4, 1.3 + Math.max(0, -Math.sin(ph)) * 0.6], aL: [1.1, 0.2], aR: [1.1, 0.2], x: rx + 215, ground: 1360, scale: 0.8, facing: 1, yaw: 0.5 }, { t, keys: [[0, "neutral"]], seed: 33 });
  });
  layer(ctx, cam, 1, () => {
    ctx.fillStyle = "#c9b48a"; ctx.fillRect(-900, 1380, 3200, 900); ctx.fillStyle = "#b39c70"; ctx.fillRect(-900, 1380, 3200, 14);
    // the stall
    rect(ctx, 220, 780, 12, 600, "#8a5a2c", 4); rect(ctx, 880, 780, 12, 600, "#8a5a2c", 4);
    poly(ctx, [[180, 780], [930, 780], [960, 700], [150, 700]], "#9aa0a8");
    celBox(ctx, 232, 1130, 648, 250, "#b97a3a");
    rect(ctx, 232, 1110, 648, 28, "#d9a05a", 4);
    // shelf with TV + jars
    rect(ctx, 232, 940, 648, 14, "#8a5a2c", 3);
    for (let i = 0; i < 4; i++) rect(ctx, 260 + i * 62, 880, 48, 60, ["#e8c26a", "#f2d27a", "#e0a85a", "#f0c07a"][i], 3, 8);
    tvPic(ctx, 560, 790, 230, 140, t, mode === "tv" ? "frozenNews" : "feed");
    // bananas swing from a hook
    ctx.save(); ctx.translate(700, 720); ctx.rotate(Math.sin(t * 2.3) * 0.08 * (0.5 + wind)); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.stroke(); for (let i = 0; i < 5; i++) { ctx.fillStyle = "#ffd93a"; ctx.beginPath(); ctx.ellipse(-12 + i * 6, 70, 9, 36, 0.1 * (i - 2), 0, TAU); ctx.fill(); ctx.stroke(); } ctx.restore();
    // stove: kettle with dancing flame, steam, rattling lid
    rect(ctx, 300, 1060, 150, 56, "#3a3540", 4); for (let i = 0; i < 4; i++) { const fh = 22 + Math.sin(t * 14 + i * 2) * 8; poly(ctx, [[320 + i * 35, 1060], [334 + i * 35, 1060 - fh], [348 + i * 35, 1060]], "#ff8a2a", false); }
    rect(ctx, 320, 960, 110, 96, "#c9ced6", 4, 14); ctx.save(); ctx.translate(375, 956 - Math.abs(Math.sin(t * 20)) * 3); rect(ctx, -34, -10, 68, 14, "#aeb4bd", 3.5, 6); ctx.restore();
    steam(ctx, 430, 930, t, wind, 4);
    // chaiwala pouring tea from height
    const cw: any = actor(ctx, villager(19), { ...idlePose(t, 4), aR: [1.0, 1.5], aL: [0.4, 1.7], handR: "fist", x: 520, ground: 1130, scale: 1.1, facing: -1, yaw: 0.5, lean: 0.04 }, { t, keys: mode === "tv" ? [[0, "neutral"], [t0 + 0.6, "shock"]] : [[0, "bored"]], seed: 19 });
    void cw;
    // bench + customers
    rect(ctx, 250, 1290, 330, 24, "#a56a30", 4); rect(ctx, 270, 1310, 16, 70, "#8a5a2c", 3); rect(ctx, 540, 1310, 16, 70, "#8a5a2c", 3);
    // customer on the right
    const kk: FKey[] = mode === "tv" ? [[0, "think"], [t0 + 0.5, "shock"], [t0 + 1.2, "gasp"]] : [[0, "think"], [t0 + 2, "worry"]];
    actor(ctx, villager(27), { ...idlePose(t, 6), aR: [0.9, 1.9], handR: "fist", lean: 0.05, x: 900, ground: GY, scale: 1.45, facing: -1, yaw: 0.5, ...(mode === "tv" && lt_ > 0.6 ? { aL: [2.4, 0.5], handL: "open" } : {}) }, { t, keys: kk, seed: 27 });
    // THE old man (kaka)
    const zoom = Math.sin(lt_ * 5);
    const ox = 640;
    let op: any = { ...idlePose(t, 3), aR: [1.0, 1.75], handR: "fist", aL: [0.7, 1.9], handL: "fist", headNod: 0.9, lean: 0.07, x: ox, ground: GY, scale: 1.55, facing: -1, yaw: 0.45 };
    if (mode === "phone") op.aL = [0.95 + (lt_ > 1 ? zoom * 0.1 : 0), 2.1];
    if (mode === "tv") op = { ...op, ...keyPose({}, [[t0, { aR: [1.0, 1.75], lean: 0.07 }], [t0 + 0.6, { aR: [1.0, 1.75], lean: 0.07 }], [t0 + 0.8, { aR: [0.3, 0.4], aL: [0.3, 0.3], lean: -0.18, headTilt: -0.2 }]], t), x: ox, ground: GY, scale: 1.55, facing: -1, yaw: 0.45 };
    const okeys: FKey[] = mode === "phone" ? [[0, "neutral"], [t0 + 0.8, "think"], [t0 + 1.8, "shock", 0.8], [t0 + 3, "gasp"]] : [[0, "pleased"], [t0 + 0.6, "shock", 1, 0.12], [t0 + 1.4, "gasp"]];
    const oj: any = actor(ctx, "oldman", { ...op, gDrop: mode === "phone" ? ease(seg(lt_, 1, 2)) : 0 }, { t, keys: okeys, seed: 3, blinkExtra: mode === "tv" ? [t0 + 2] : [t0 + 1.9] });
    if (mode === "phone") { phone(ctx, oj.handR.x - 20, oj.handR.y - 36, -0.15 + zoom * 0.04, t, "feed", 1.6); }
    // paan falls from his mouth (gravity)
    if (mode === "tv" && lt_ > 0.8) { const f = fall(t, t0 + 0.8, oj.head.y + 28, GY + 6, 0.3); circ(ctx, oj.head.x - 18 - (t - t0 - 0.8) * 8, f.y, 9, "#c4202a", 3); }
    // tea glass in hand — spills when shock
    if (mode === "tv" && lt_ > 0.8) { const f = fall(t, t0 + 0.8, oj.handR.y, GY + 6, 0.3); cup(ctx, oj.handR.x + 5, f.y, (t - t0) * 2, 1.2); } else cup(ctx, oj.handR.x + 6, oj.handR.y - 10, 0, 1.2);
    // stray cat strolls by in the foreground layer
    const cx = ((t * 70) % 1700) - 300;
    ctx.save(); ctx.translate(cx, GY + 70); ctx.fillStyle = "#f09a4a"; ctx.strokeStyle = OUT; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(0, -30, 44, 22, 0, 0, TAU); ctx.fill(); ctx.stroke(); circ(ctx, 44, -44, 18, "#f09a4a", 3.5); poly(ctx, [[34, -58], [40, -80], [48, -58]], "#f09a4a", true, 3); poly(ctx, [[48, -58], [58, -78], [62, -54]], "#f09a4a", true, 3);
    ctx.beginPath(); ctx.moveTo(-44, -34); ctx.quadraticCurveTo(-90, -70 + Math.sin(t * 5) * 16, -80, -100); ctx.lineWidth = 8; ctx.stroke(); for (const lx of [-26, 24]) { const sw = Math.sin(t * 8 + lx) * 12; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(lx, -14); ctx.lineTo(lx + sw, 0); ctx.stroke(); } ctx.restore();
  });
  layer(ctx, cam, 1.4, () => { // foreground pole passes
    rect(ctx, 1280 - ((t * 20) % 40), 0, 40, 1500, "#5a5560", 5);
  });
  ctx.restore();
}

// ============ BUS (26–30 comments, 59–63 braking) ============
export function sceneBus(ctx: Ctx, t: number, mode: "cruise" | "brake") {
  setLight(1, 0.9);
  const t0 = mode === "cruise" ? 26 : 59;
  const V = 360, k = 1.3;
  let dist: number, vel: number;
  if (mode === "cruise") { dist = V * (t - t0); vel = V; }
  else if (t < 60) { dist = V * (t - t0); vel = V; } else { const tau = t - 60; dist = V * 1 + V * (1 - Math.exp(-k * tau)) / k; vel = V * Math.exp(-k * tau); }
  const sp = vel / V;
  const cam: Cam = { x: 540, y: 980, z: 1.0, shake: mode === "brake" && t > 60 && t < 60.5 ? 6 : Math.sin(t * 3) * 0.6 * sp };
  beginCam(ctx, cam, t);
  layer(ctx, cam, 0, () => sky(ctx, t, { a: "#8fcdea", b: "#bfe4ef", c: "#e8efe0", sun: [800, 250, "#fff0a0"], clouds: 4, birds: true }));
  layer(ctx, cam, 0.25, () => buildings(ctx, -dist * 0.25, 1300, t, ["#e5a97a", "#c9d2a0", "#d7a0b2", "#9fc2d9"]));
  layer(ctx, cam, 0.6, () => { for (let i = 0; i < 8; i++) { const x = ((((i * 420 - dist * 0.6) % 3400) + 3400) % 3400) - 700; ctx.fillStyle = "#6b6670"; ctx.fillRect(x, 700, 14, 700); ctx.fillRect(x - 60, 700, 134, 10); circ(ctx, x + 7, 1300, 0, "#000", 0); } });
  layer(ctx, cam, 1, () => {
    ctx.fillStyle = "#4a4852"; ctx.fillRect(-900, 1330, 3200, 900); ctx.fillStyle = "#6b6874"; ctx.fillRect(-900, 1330, 3200, 20);
    ctx.fillStyle = "#f1e7c2"; for (let i = -2; i < 12; i++) { const x = ((((i * 260 - dist) % 3100) + 3100) % 3100) - 700; ctx.fillRect(x, 1560, 150, 14); }
  });
  // --- the bus (fixed in screen; dips forward when braking) ---
  const dip = mode === "brake" && t > 60 ? -0.035 * Math.exp(-(t - 60) * 2) * Math.cos((t - 60) * 6) - 0.02 * Math.exp(-(t - 60) * 4) : 0;
  const bob = Math.sin(t * 17) * 2.2 * sp;
  ctx.save(); ctx.translate(540, 1370 + bob); ctx.rotate(dip);
  const bx = -520, by = -440, bw = 1040, bh = 440;
  // passengers inside
  const lurch = mode === "brake" && t > 60 ? 0.55 * Math.exp(-(t - 60) * 1.8) * Math.cos((t - 60) * 5.5 - 0.2) + 0.1 : 0.04 + Math.sin(t * 9) * 0.03 * sp;
  const floorY = -70;
  rect(ctx, bx, by, bw, bh, "#2fa87a", 6, 26);
  rect(ctx, bx, by + 300, bw, 40, "#ffd23f", 0);
  ctx.save(); ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 26); ctx.clip(); ctx.fillStyle = dk("#2fa87a"); ctx.fillRect(bx + bw * 0.78, by, bw, bh); ctx.restore();
  rect(ctx, bx + 30, by + 40, bw - 60, 250, "#cfe9f2", 5, 12);
  ctx.save(); ctx.beginPath(); ctx.rect(bx + 30, by + 40, bw - 60, 250); ctx.clip();
  // rail
  ctx.strokeStyle = "#555"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx + 40, by + 70); ctx.lineTo(bx + bw - 40, by + 70); ctx.stroke();
  const pass = [{ x: -330, l: villager(5), ph: 0 }, { x: -200, l: villager(12), ph: 1 }, { x: -60, l: villager(18), ph: 2 }, { x: 70, l: villager(21), ph: 3 }, { x: 190, l: villager(30), ph: 4 }];
  pass.forEach((p, i) => {
    const hang = i % 2 === 0;
    const clusterLean = mode === "cruise" ? (i < 4 ? 0.2 - i * 0.05 : 0) : 0;
    actor(ctx, p.l, { ...idlePose(t, i), aR: hang ? [2.9, 0.1] : [0.8, 1.6], handR: "fist", aL: hang ? [2.7, 0.2] : [0.2, 0.4], lean: lurch + clusterLean, headTilt: clusterLean * 0.8, x: p.x, ground: floorY + 10, scale: 0.78, facing: i < 3 ? 1 : -1, yaw: 0.45, lL: [0.05 + lurch * 0.4, 0.2], lR: [-0.1 - lurch * 0.4, 0.2] }, { t, keys: mode === "cruise" ? [[0, "think"], [t0 + 1.2, "shock", 0.8], [t0 + 2.6, "worry"]] : [[0, "bored"], [60, "shock", 1, 0.1], [61.2, "gasp"]], seed: 50 + i, blinkExtra: [60.1] });
  });
  if (mode === "cruise") phone(ctx, -165, floorY - 160, 0.1, t, "feed", 1.5);
  ctx.restore();
  // window pillars over passengers
  for (let i = 0; i < 4; i++) rect(ctx, bx + 230 + i * 250, by + 36, 22, 258, "#2fa87a", 4);
  // driver cabin
  rect(ctx, bx + bw - 190, by + 60, 150, 230, "#cfe9f2", 5, 12);
  actor(ctx, "peon", { ...idlePose(t, 3), hipY: floorY - 100, lL: [1.3, 1.3 + (mode === "brake" && t > 60 ? 0.5 : 0)], lR: [1.4, 1.3], aR: [1.0, 1.0], aL: [1.1, 1.1], lean: mode === "brake" && t > 60 ? lurch * 0.8 : 0.05, x: bx + bw - 100, ground: floorY + 10, scale: 0.7, facing: 1, yaw: 0.4 }, { t, keys: mode === "brake" ? [[0, "think"], [60, "fear"]] : [[0, "bored"]], seed: 61 });
  // route sign + headlights
  rect(ctx, bx + 150, by - 14, 300, 54, "#fff", 4, 8); ctx.fillStyle = OUT; ctx.font = `800 34px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("মহাখালী ➜ গুলিস্তান", bx + 300, by + 14);
  rect(ctx, bx + bw - 40, by + 330, 40, 50, "#fff3a0", 4, 8);
  // wheels rotate with ground speed (no sliding)
  wheel(ctx, bx + 220, 0, 70, dist / 70); wheel(ctx, bx + bw - 240, 0, 70, dist / 70);
  ctx.restore();
  if (mode === "brake" && t > 60 && t < 62.4) { // dust + skid
    const q = (t - 60) / 2.4; ctx.save(); ctx.translate(540, 1370); dust(ctx, -300, -4, q, 9, "rgba(190,190,190,0.8)"); dust(ctx, 300, -4, q, 9, "rgba(190,190,190,0.8)"); ctx.restore();
  }
  void clampN; void flashOverlay; void swingAt;
  ctx.restore();
}

// ============ CLERK (30–35) ============
export function sceneClerk(ctx: Ctx, t: number) {
  setLight(1, 0.7);
  const lt_ = t - 30;
  const cam: Cam = { x: 600, y: 960, z: 1.12 + ease(lt_ / 5) * 0.12, shake: 0 };
  beginCam(ctx, cam, t);
  const sf = spinFan(t, 0, 999);
  room(ctx, cam, t, { wall: "#cfe3d4", floor: "#a79c8a", fanAng: sf.ang, fanBlur: sf.blur, clockOn: true, curtain: "#c75b5b", shaft: true });
  layer(ctx, cam, 1, () => {
    // clerk seated behind a cluttered desk
    const wr = lt_ > 0.8 ? Math.sin(t * 10) * 0.07 : 0;
    const hairPull = lt_ > 3.4;
    const ex: any = hairPull ? { ...G.handsHead, lean: -0.1, headTilt: Math.sin(t * 16) * 0.04 } : { aR: [1.0 + wr, 1.75], handR: "fist", aL: [0.6, 1.7], handL: "open", lean: 0.12, headNod: 0.8 };
    const cj: any = sittingActor(ctx, "clerk", 660, GY, 1.5, -1, t, ex, { keys: [[0, "think"], [31.2, "worry"], [33.0, "shock", 0.9], [33.4, "pain", 0.9], [34.2, "cry", 0.5]], seed: 4 });
    desk(ctx, 330, 1170, 620, "#8a6a4a");
    // notebook with live-written text
    ctx.save(); ctx.translate(520, 1168); rect(ctx, -90, -14, 180, 14, "#f6efdc", 3); ctx.restore();
    const txt = "ছাগলের দাম = আমার ১৬ বছরের বেতন!";
    const n = Math.floor(clamp((lt_ - 0.9) / 2.2, 0, 1) * txt.length);
    ctx.save(); ctx.translate(400, 1090); ctx.rotate(-0.04); rect(ctx, -160, -100, 320, 120, "#fffbe8", 4);
    ctx.fillStyle = "#2a3f9a"; ctx.font = `700 32px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(txt.slice(0, n), 0, -62, 300);
    ctx.fillStyle = "#c33"; ctx.font = `800 32px ${FONT}`; ctx.fillText(lt_ > 3 ? "= ১৬ বছর!!" : "", 0, -18); ctx.restore();
    // calculator in front
    phone(ctx, 800, 1130, 0, t, "calc", 1.1, false);
    // question marks fall with gravity and bounce on the desk
    if (lt_ > 2.2) for (let i = 0; i < 9; i++) {
      const st = 30 + 2.2 + i * 0.3; if (t < st) continue;
      const qx = 400 + hash(i * 3) * 460;
      const f = fall(t, st, 560, 1160, 0.5, 2400);
      ctx.save(); ctx.translate(qx, f.y); ctx.rotate(Math.sin(t * 3 + i) * 0.4); sparkText(ctx, "?", 0, 0, 80, i % 2 ? "#ffe14a" : "#ff8a5a"); ctx.restore();
    }
    void cj;
  });
  ctx.restore();
}

// ============ HOME (sofa watching 35–38 / crying 67–72) ============
export function sceneHome(ctx: Ctx, t: number, mode: "watch" | "cry") {
  setLight(-1, 0.8);
  const t0 = mode === "watch" ? 35 : 67;
  const lt_ = t - t0;
  const cam: Cam = { x: 560, y: 960, z: 1.05 + ease(lt_ / 5) * (mode === "cry" ? 0.35 : 0.15), shake: 0 };
  beginCam(ctx, cam, t);
  room(ctx, cam, t, { wall: mode === "cry" ? "#566a8c" : "#e7c9a6", floor: mode === "cry" ? "#3c4660" : "#9a7a5a", sky: mode === "cry" ? "#27344f" : "#9bd4f0", curtain: mode === "cry" ? "#3e4d70" : "#d97a5a", wx: 700 });
  layer(ctx, cam, 1, () => {
    // TV with live picture on the left
    celBox(ctx, 80, 1130, 280, 250, "#4a3a2c");
    tvPic(ctx, 100, 860, 300, 190, t, mode === "cry" ? "goat" : "feed"); rect(ctx, 200, 1050, 100, 80, "#2a2a30", 4);
    if (mode === "watch") {
      // sofa
      celBox(ctx, 500, 1130, 560, 250, "#7b4f9e", 40); celBox(ctx, 480, 960, 130, 300, "#8a5cae", 30); celBox(ctx, 980, 1060, 90, 320, "#8a5cae", 30);
      const likes = Math.floor(lt_ * 4800 + 1200);
      const ij: any = actor(ctx, "ifat", { ...idlePose(t, 9), ...sitPose(GY - 10, 1.5, -0.12), aR: [0.95, 1.85], handR: "fist", aL: [0.7, 1.6], x: 780, ground: GY - 10, scale: 1.5, facing: -1, yaw: 0.45, shades: "up", headNod: 0.4 }, { t, keys: [[0, "worry"], [36, "fear", 0.8], [37, "dread"]], seed: 1 });
      phone(ctx, ij.handR.x - 28, ij.handR.y - 20, -0.1, t, "feed", 1.5);
      ctx.fillStyle = "#fff"; ctx.font = `800 40px ${FONT}`; ctx.textAlign = "center"; sparkText(ctx, `💬 ${likes.toLocaleString("en-US")}`, ij.handR.x - 28, ij.handR.y - 120, 46, "#ffe14a");
    } else {
      // Ifat hugging knees on the floor, silent, shoulders shaking
      const sh = Math.sin(t * 13) * 0.9;
      const hip = GY - 66 * 1.5;
      actor(ctx, "ifat", { ...idlePose(t, 9), hipY: hip, lL: [1.9, 2.5], lR: [1.8, 2.45], aL: [1.75, 1.5], aR: [1.7, 1.55], handL: "fist", handR: "fist", lean: 0.42, headTilt: 0.5 + Math.sin(t * 13) * 0.02, headNod: 1.2, breath: sh, x: 760, ground: GY, scale: 1.5, facing: -1, yaw: 0.5, shades: "up" }, { t, keys: [[67, "sad"], [68.2, "cry", 1, 0.8]], seed: 1, blinkExtra: [68, 69.5, 71] });
      // TV glow flickers on his face/room (cool, motivated by the TV)
      ctx.fillStyle = `rgba(120,200,255,${0.10 + 0.07 * Math.sin(t * 17) * Math.sin(t * 5)})`; ctx.fillRect(300, 700, 800, 800);
    }
  });
  ctx.restore();
}

// ============ MATIUR'S LUXURY OFFICE (38–46) ============
export function sceneOffice(ctx: Ctx, t: number) {
  const lt_ = t - 38;
  setLight(1, 0.7);
  const cool = ease(seg(t, 42.2, 44.5));
  const cam: Cam = { x: 560 + ease(seg(t, 41, 44)) * 40, y: 960, z: 1.12 + ease(seg(t, 41.5, 43.2)) * 0.25, shake: t > 42.3 && t < 42.6 ? 8 : 0 };
  beginCam(ctx, cam, t);
  const spin = spinFan(t, 0, 999);
  room(ctx, cam, t, { wall: "#d9c3a0", floor: "#6b3f2a", fanAng: spin.ang, fanBlur: spin.blur, clockOn: true, curtain: "#8a2f3f", shaft: true, sky: "#b9e0f0" });
  layer(ctx, cam, 0.95, () => { // heavy door with brass nameplate
    rect(ctx, 880, 560, 230, 820, "#6a3f22", 6); rect(ctx, 910, 600, 170, 300, "#7a4a2a", 4); rect(ctx, 910, 930, 170, 300, "#7a4a2a", 4); circ(ctx, 905, 1000, 12, "#e0b84a", 4);
    rect(ctx, 915, 480, 160, 50, "#e0b84a", 5, 6); ctx.fillStyle = OUT; ctx.font = `800 20px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("মতিউর রহমান", 995, 497); ctx.font = `700 16px ${FONT}`; ctx.fillText("সদস্য (রাজস্ব)", 995, 518);
  });
  layer(ctx, cam, 1, () => {
    chair(ctx, 760, 1380, "#3a2a22", 0, 1.5, 1);
    const cupT = 38.9, spitT = 42.3;
    // sequence: sip -> notice phone -> spit-take -> cup falls -> bulging eyes
    const sip = lt_ < 3.0;
    const mp: any = keyPose({ ...sitPose(GY, 1.5), x: 700, ground: GY, scale: 1.5, facing: -1, yaw: 0.35 }, [
      [38, { aR: [0.5, 1.2], handR: "fist", aL: [0.5, 0.7], handL: "open", lean: 0.0 }],
      [39.2, { aR: [0.5, 1.2], lean: 0.0 }],
      [40.0, { aR: [1.7, 2.1], handR: "fist", lean: 0.07, headTilt: -0.12 }],
      [41.2, { aR: [1.7, 2.1], lean: 0.07, headTilt: -0.12 }],
      [41.7, { aR: [1.5, 1.8], lean: 0.02, headTilt: 0.12 }],
      [42.25, { aR: [1.65, 2.0], lean: -0.1, headTilt: -0.2 }],
      [42.5, { aR: [2.2, 0.8], aL: [2.0, 0.7], handL: "open", lean: -0.22, headTilt: -0.25, headNod: -0.5 }],
      [44.5, { aR: [2.2, 0.8], aL: [2.2, 0.6], lean: -0.15, headTilt: -0.1 }],
      [46, { aR: [2.3, 0.6], aL: [2.3, 0.6], lean: -0.1 }],
    ], t);
    const mj: any = actor(ctx, "matiur", { ...idlePose(t, 2), ...mp, gDrop: ease(seg(t, 42.4, 43.1)), x: 700, ground: GY }, { t, keys: [[38, "smug", 0.7], [40.6, "think"], [41.6, "gasp", 0.6], [42.25, "disgust"], [42.55, "shock", 1.1, 0.1], [44.0, "dread"], [45.2, "fear"]], seed: 2, blinkExtra: [42.4, 44.6] });
    // coffee cup: in hand, then flies, then falls (gravity)
    if (t < 42.6) cup(ctx, mj.handR.x - 6, mj.handR.y - 6, -0.2 - (t > 40 ? 0.2 : 0), 1.5);
    else { const f = fall(t, 42.65, mj.handR.y - 6, GY + 6, 0.25); cup(ctx, mj.handR.x - 6 - (t - 42.65) * 20, f.y, (t - 42.65) * 5, 1.5); }
    // spit-take: ballistic coffee spray onto the files
    if (t > spitT && t < spitT + 1.6) for (let i = 0; i < 26; i++) {
      const tau = t - spitT, v0 = 500 + hash(i) * 700, an = -0.25 + hash(i + 9) * 0.5;
      const sx = mj.head.x - 34, sy = mj.head.y + 28;
      const x = sx - v0 * Math.cos(an) * tau, y = sy - v0 * Math.sin(an) * tau * 0.6 + 0.5 * 2200 * tau * tau;
      if (y > 1190) { ctx.fillStyle = "#6a3b1f"; ctx.beginPath(); ctx.ellipse(x, 1186, 9, 3, 0, 0, TAU); ctx.fill(); continue; }
      ctx.fillStyle = "#7a4624"; ctx.beginPath(); ctx.arc(x, y, 6 + hash(i) * 5, 0, TAU); ctx.fill();
    }
    void cupT; void sip;
    // desk with files + vibrating phone
    desk(ctx, 300, 1170, 520, "#5a3622");
    rect(ctx, 350, 1130, 160, 40, "#f3ede0", 3); rect(ctx, 360, 1100, 150, 32, "#e4dcc6", 3); rect(ctx, 355, 1070, 150, 32, "#f6f0e2", 3);
    if (t > 42.3) { ctx.fillStyle = "#6a3b1f"; ctx.fillRect(365, 1072, 100, 8); }
    const buzz = t > 40.3 && t < 42.3 ? Math.sin(t * 70) * 5 : 0;
    phone(ctx, 600 + buzz, 1150, 0.9, t, t > 40.3 ? "news" : "off", 1.2, t > 40.3);
    if (t > 40.3 && t < 42.3) { ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(600 + s * 50, 1130, 30 + (t * 60) % 20, -0.6 + (s > 0 ? 0 : 3.1), 0.6 + (s > 0 ? 0 : 3.1)); ctx.stroke(); } }
    if (t > 42.9) { sparkText(ctx, "!!", mj.head.x + 20, mj.head.y - 150 - Math.sin((t - 42.9) * 10) * 6, 100, "#ff3b3b", 0.1, 1); }
  });
  ctx.restore();
  // luxury warmth turns corporate-cold after the shock
  ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.5 * cool; ctx.fillStyle = "#8fb0ff"; ctx.fillRect(0, 0, 1080, 1920); ctx.restore();
  if (t > 44.5) { ctx.fillStyle = `rgba(255,40,60,${0.12 + 0.1 * Math.sin(t * 6) })`; ctx.fillRect(0, 0, 1080, 1920); }
}

// ============ TV STUDIO / PRESS BRIEFING (46–55) ============
export function sceneStudio(ctx: Ctx, t: number) {
  setLight(1, 0.6);
  const lt_ = t - 46;
  const pushIn = ease(seg(t, 52.3, 54.6));
  const cam: Cam = { x: 540, y: lerp(960, 900, pushIn), z: lerp(1.0, 1.5, pushIn) + ease(seg(t, 46, 51)) * 0.12, shake: t > 54.6 && t < 55.1 ? 9 : 0 };
  beginCam(ctx, cam, t);
  const flick = Math.sin(t * 31) > 0.93 ? 0.3 : 0;
  layer(ctx, cam, 0.92, () => {
    ctx.fillStyle = "#1c2f5c"; ctx.fillRect(-900, -600, 3200, 2000);
    ctx.fillStyle = "#2b4a8a"; for (let i = 0; i < 7; i++) ctx.fillRect(-100 + i * 200, 100, 150, 1300);
    ctx.fillStyle = `rgba(160,200,255,${0.25 + flick})`; for (let i = 0; i < 7; i++) ctx.fillRect(-100 + i * 200 + 10, 100, 12, 1300);
    rect(ctx, 260, 260, 560, 160, "#0f1c3d", 6, 12); ctx.fillStyle = "#ffdf4a"; ctx.font = `800 80px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("প্রেস ব্রিফিং", 540, 342);
    // studio lights flicker
    for (let i = 0; i < 4; i++) { const on = Math.sin(t * (3 + i) + i * 5) > -0.8; circ(ctx, 200 + i * 230, 90, 36, on ? "#fff7c8" : "#6a6a70", 5); if (on) { ctx.fillStyle = "rgba(255,247,200,0.12)"; ctx.beginPath(); ctx.moveTo(200 + i * 230 - 30, 120); ctx.lineTo(200 + i * 230 + 30, 120); ctx.lineTo(200 + i * 230 + 160, 1380); ctx.lineTo(200 + i * 230 - 160, 1380); ctx.fill(); } }
  });
  layer(ctx, cam, 1, () => {
    ctx.fillStyle = "#26325a"; ctx.fillRect(-900, 1380, 3200, 1100); ctx.fillStyle = "#33427a"; ctx.fillRect(-900, 1380, 3200, 12);
    // trembling tripods + cameras with blinking REC light, flash bulbs
    for (const cx of [80, 1010]) {
      const tr = Math.sin(t * 40 + cx) * 2.5;
      ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx, 1010); ctx.lineTo(cx - 70, 1380); ctx.moveTo(cx, 1010); ctx.lineTo(cx + 70, 1380); ctx.moveTo(cx, 1010); ctx.lineTo(cx, 1380); ctx.stroke();
      ctx.save(); ctx.translate(cx + tr, 960); rect(ctx, -70, -50, 140, 90, "#2a2a32", 5, 10); rect(ctx, -90, -30, 40, 50, "#111", 4, 6); circ(ctx, 50, -34, 8, Math.floor(t * 2) % 2 ? "#ff2a2a" : "#661111", 2); ctx.restore();
    }
    // reporters (backed row)
    for (let i = 0; i < 3; i++) actor(ctx, i === 0 ? "reporterF" : i === 1 ? "reporterM" : villager(60), { ...idlePose(t, i), aR: [1.35, 0.3], handR: "fist", x: 200 + i * 340, ground: GY - 20, scale: 1.05, facing: 1, yaw: 0.5, lean: 0.06 }, { t, keys: [[0, "think"], [51.0, "dread"], [52.6, "shock"], [54.6, "gasp"]], seed: 70 + i });
    // Matiur at the podium — sweating, shaking
    const pc = t > 52.55 && t < 54.7;
    const wave = t > 52.0 && t < 52.65;
    const base: any = { x: 540, ground: GY, scale: 1.6, facing: 1, yaw: 0.12, lean: 0.02 };
    let mp: any = { ...idlePose(t, 2, "tense"), ...base, aL: [0.9, 1.4], aR: [0.9, 1.4], handL: "fist", handR: "fist" };
    if (wave) mp = { ...mp, aL: [1.9 + Math.sin(t * 16) * 0.35, 0.5], aR: [1.9 - Math.sin(t * 16) * 0.35, 0.5], handL: "open", handR: "open", lean: -0.05 };
    if (pc) mp = { ...mp, aL: [1.7 + Math.sin(t * 9) * 0.3, 0.6], aR: [1.7 - Math.sin(t * 9) * 0.3, 0.6], handL: "open", handR: "open", headTilt: Math.sin(t * 7) * 0.1, lean: -0.06 };
    if (t >= 54.7) mp = { ...mp, aL: [1.9, 0.6], aR: [1.9, 0.6], handL: "open", handR: "open", lean: -0.08 };
    actor(ctx, "matiur", { ...mp, shades: "none" }, { t, keys: [[46, "worry"], [49, "dread"], [50.8, "dread", 1.2], [51.5, "disgust", 1, 0.5], [52.55, "angry", 0.75, 0.15], [54.6, "pain", 0.8], [55, "dread"]], seed: 2, lip: ["ও আমার ছেলে না!", 52.6, 1.47], blinkExtra: [51.2, 52.5] });
    celBox(ctx, 400, 1190, 280, 190, "#7a5232");
    rect(ctx, 400, 1170, 280, 30, "#8f6240", 4);
    // mic jungle on the podium, jittering
    for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36, jx = Math.sin(t * 25 + i) * 2; ctx.save(); ctx.translate(540 + (i - 2.5) * 22, 1165); ctx.rotate(a * 0.5 + jx * 0.01); rect(ctx, -4, -80, 8, 80, "#222", 3); circ(ctx, 0, -92, 15, ["#e53935", "#1e88e5", "#43a047", "#fb8c00", "#8e24aa", "#fdd835"][i], 4); ctx.restore(); }
  });
  // foreground: reporters' mics thrust at him (f=1.25) with hands
  layer(ctx, cam, 1.25, () => {
    for (let i = 0; i < 3; i++) { const jx = Math.sin(t * 22 + i * 3) * 3; ctx.save(); ctx.translate(120 + i * 290 + jx, 1330 + (i % 2) * 50); ctx.rotate(0.4 - i * 0.35); rect(ctx, -9, -150, 18, 150, "#2a2a30", 4); circ(ctx, 0, -168, 28, ["#e53935", "#1e88e5", "#fdd835"][i], 5); circ(ctx, 0, -6, 26, "#d39a70", 4); ctx.restore(); }
  });
  ctx.restore();
  // camera flashes
  const fl = [47.2, 48.6, 49.4, 50.2, 54.7, 54.95]; let fa = 0; for (const f of fl) if (t > f && t < f + 0.14) fa = 0.8 * (1 - (t - f) / 0.14);
  flashOverlay(ctx, fa);
  void lt_;
}

// ============ ALBUM (63–67) ============
export function sceneAlbum(ctx: Ctx, t: number) {
  setLight(1, 0.5);
  const lt_ = t - 63;
  ctx.fillStyle = "#5a3d2b"; ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = "#4a3022"; for (let i = 0; i < 12; i++) ctx.fillRect(0, i * 170, 1080, 6);
  ctx.save(); ctx.translate(540, 940);
  rect(ctx, -500, -440, 1000, 880, "#7a2f2f", 6, 22);
  rect(ctx, -470, -410, 470, 820, "#f2e6c8", 4, 10); rect(ctx, 0, -410, 470, 820, "#f2e6c8", 4, 10);
  const spread = Math.min(3, Math.floor(lt_ / 1.2));
  const flip = ((lt_ % 1.2) < 0.34 && lt_ >= 1.2) ? ease((lt_ % 1.2) / 0.34) : 1;
  const drawPhoto = (px: number, py: number, kind: number) => {
    ctx.save(); ctx.translate(px, py); ctx.rotate((kind % 2 ? 1 : -1) * 0.03);
    rect(ctx, -190, -140, 380, 330, "#fff", 5);
    ctx.save(); ctx.beginPath(); ctx.rect(-175, -125, 350, 280); ctx.clip(); ctx.translate(-175, -125);
    ctx.fillStyle = kind === 1 ? "#ffe0b8" : "#9fd9f2"; ctx.fillRect(0, 0, 350, 280);
    ctx.fillStyle = kind === 1 ? "#d9a070" : "#7fc77a"; ctx.fillRect(0, 205, 350, 80);
    const tt = t;
    if (kind === 0) { // park walk, holding hands
      const w = walkCycle(tt, "normal", "pk");
      const x0 = 110 + Math.sin(tt * 0.6) * 20;
      actor(ctx, "matiurYoung", { ...w.pose, x: x0, ground: 250, scale: 0.55, facing: 1, yaw: 0.5, aR: [1.0, 0.1], handR: "open" }, { t: tt, keys: [[0, "joy", 0.7]], seed: 2 });
      actor(ctx, "kid", { ...w.pose, x: x0 + 70, ground: 250, scale: 0.55, facing: 1, yaw: 0.5, aL: [-0.9, 0.1], handL: "open", lL: w.pose.lR, lR: w.pose.lL }, { t: tt, keys: [[0, "joy"]], seed: 4 });
      circ(ctx, 280, 70, 34, "#ffe14a", 3);
      tree(ctx, 310, 220, 60, tt, 3);
    } else if (kind === 1) { // birthday cake
      rect(ctx, 105, 170, 140, 60, "#fff3f3", 4, 8); rect(ctx, 105, 150, 140, 26, "#ff8fb1", 4, 8);
      for (let i = 0; i < 3; i++) { rect(ctx, 135 + i * 36, 120, 8, 34, "#4aa6ff", 2); poly(ctx, [[139 + i * 36, 90 + Math.sin(tt * 14 + i) * 3], [131 + i * 36, 120], [147 + i * 36, 120]], "#ffb02e", false); }
      actor(ctx, "kid", { ...idlePose(tt, 1), x: 285, ground: 250, scale: 0.55, facing: -1, yaw: 0.4 }, { t: tt, keys: [[0, "joy"]], seed: 4 });
      actor(ctx, "matiurYoung", { ...idlePose(tt, 2), aR: [1.2 + Math.sin(tt * 9) * 0.3, 1.2], aL: [1.2 - Math.sin(tt * 9) * 0.3, 1.2], x: 50, ground: 250, scale: 0.55, facing: 1, yaw: 0.4 }, { t: tt, keys: [[0, "joy"]], seed: 2 });
    } else { // piggy-back
      const bo = Math.sin(tt * 4) * 3;
      actor(ctx, "matiurYoung", { ...idlePose(tt, 2), lean: 0.25, x: 150, ground: 250, scale: 0.6, facing: 1, yaw: 0.5, aL: [0.2, 0.2] }, { t: tt, keys: [[0, "laugh", 0.6]], seed: 2 });
      actor(ctx, "kid", { ...idlePose(tt, 1), hipY: 150 + bo, lL: [0.6, 0.6], lR: [0.5, 0.7], aL: [2.5, 0.2], aR: [2.4, 0.3], x: 175, ground: 250, scale: 0.5, facing: 1, yaw: 0.5 }, { t: tt, keys: [[0, "joy"]], seed: 4 });
    }
    ctx.restore(); ctx.restore();
  };
  drawPhoto(-235, -230, spread % 3); drawPhoto(235, -230, (spread + 1) % 3); drawPhoto(-235, 150, (spread + 2) % 3); drawPhoto(235, 150, spread % 3);
  if (flip < 1) { // page turn
    ctx.save(); ctx.scale(Math.cos(flip * Math.PI), 1); rect(ctx, 0, -410, 470, 820, "#e8dbb8", 4, 10); ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = "rgba(255,230,180,0.08)"; ctx.fillRect(0, 0, 1080, 1920);
}

// ============ CORRIDOR (72–81) ============
export function sceneCorridor(ctx: Ctx, t: number) {
  setLight(1, 0.7);
  const doorX = 700;
  const w = walkCycle(Math.max(0, t - 76.2), "heavy", "mat-c");
  const mxRaw = doorX + 60 + (t > 76.2 ? w.speed * 1.55 * (t - 76.2) : 0);
  const camX = t < 76.0 ? 780 : lerp(780, mxRaw + 150, ease(seg(t, 76, 77.2)));
  const cam: Cam = { x: camX, y: 960, z: t < 76 ? 1.12 : 1.02, shake: 0 };
  beginCam(ctx, cam, t);
  const flick = Math.sin(t * 29) > 0.9 ? 0.5 : 1;
  layer(ctx, cam, 0.95, () => {
    ctx.fillStyle = "#c9d3de"; ctx.fillRect(-200, -400, 4600, 1900);
    ctx.fillStyle = "#aab6c4"; ctx.fillRect(-200, 1100, 4600, 280); ctx.fillStyle = OUT; ctx.fillRect(-200, 1098, 4600, 4);
    for (let i = 0; i < 9; i++) { const x = 100 + i * 420; const on = i === 3 ? flick : 1; rect(ctx, x, 180, 260, 26, `rgba(255,255,255,${0.95 * on})`, 4); ctx.fillStyle = `rgba(255,255,255,${0.07 * on})`; ctx.beginPath(); ctx.moveTo(x, 206); ctx.lineTo(x + 260, 206); ctx.lineTo(x + 360, 1380); ctx.lineTo(x - 100, 1380); ctx.fill(); }
    // colleagues' glass offices; they turn their backs as he passes
    for (let i = 0; i < 4; i++) {
      const x = 1150 + i * 420; rect(ctx, x - 110, 600, 300, 520, "rgba(170,210,235,0.55)", 5); rect(ctx, x - 90, 1010, 260, 20, "#8a6a4a", 4);
      const near = Math.abs(mxRaw - x) < 340 && t > 76.4;
      actor(ctx, villager(80 + i), { ...idlePose(t, i), ...sitPose(1250, 1.05), aR: [0.9, 1.6], handR: "fist", x, ground: 1250, scale: 1.05, facing: 1, yaw: near ? 0.3 : 0.5, back: near }, { t, keys: [[0, "think"], [76, "worry"]], seed: 90 + i });
    }
  });
  layer(ctx, cam, 1, () => {
    ctx.fillStyle = "#8d98a8"; ctx.fillRect(-200, 1380, 4600, 700); ctx.fillStyle = "rgba(255,255,255,0.18)"; for (let i = 0; i < 9; i++) ctx.fillRect(100 + i * 420 + 40, 1400, 130, 700);
    // heavy door with a brass nameplate — hinged, swings with momentum
    const open = ease(seg(t, 75.6, 76.5));
    rect(ctx, doorX - 20, 520, 20, 860, "#3a2a22", 4);
    ctx.fillStyle = "#14101c"; ctx.fillRect(doorX, 560, 200, 820);
    ctx.save(); ctx.translate(doorX, 0); const sc = Math.cos(open * 1.25) * (1 + (t > 76.5 ? Math.exp(-(t - 76.5) * 3) * Math.sin((t - 76.5) * 8) * 0.03 : 0)); ctx.scale(sc, 1); rect(ctx, 0, 560, 200, 820, "#6a3f22", 6); rect(ctx, 25, 610, 150, 300, "#7a4a2a", 4); rect(ctx, 25, 940, 150, 300, "#7a4a2a", 4); circ(ctx, 180, 1010, 11, "#e0b84a", 4); ctx.restore();
    // nameplate: unscrewed by the peon, dangles from one screw, drops, is thrown in the bin
    const dropT = 74.2, throwT = 75.2;
    if (t < dropT) { rect(ctx, doorX + 20, 640, 160, 54, "#e0b84a", 5, 6); ctx.fillStyle = OUT; ctx.font = `800 20px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("মতিউর রহমান", doorX + 100, 658); ctx.font = `700 15px ${FONT}`; ctx.fillText("সদস্য (রাজস্ব)", doorX + 100, 680); circ(ctx, doorX + 28, 650, 5, "#555", 2); circ(ctx, doorX + 172, 650, 5, "#555", 2); }
    else if (t < throwT) { const f = fall(t, dropT, 640, 1370, 0.35, 2600); ctx.save(); ctx.translate(doorX + 100, f.y + 27); ctx.rotate(Math.min(1.4, (t - dropT) * 6) * (f.hit ? 0.2 : 1)); rect(ctx, -80, -27, 160, 54, "#e0b84a", 5, 6); ctx.restore(); }
    else { const q = clamp((t - throwT) / 0.7, 0, 1); const px = lerp(doorX + 100, 1010, q), py = lerp(1360, 1360, q) - Math.sin(q * Math.PI) * 340; if (q < 1) { ctx.save(); ctx.translate(px, py); ctx.rotate(q * 10); rect(ctx, -60, -20, 120, 40, "#e0b84a", 5, 6); ctx.restore(); } }
    // dustbin
    ctx.save(); ctx.translate(1010, 1380); const hit = t > throwT + 0.7 ? Math.exp(-(t - throwT - 0.7) * 5) * Math.sin((t - throwT - 0.7) * 30) * 0.08 : 0; ctx.rotate(hit); poly(ctx, [[-60, -170], [60, -170], [46, 0], [-46, 0]], "#4a7a5a", true, 5); rect(ctx, -70, -190, 140, 26, "#3a6a4a", 5, 6); ctx.restore();
    if (t > throwT + 0.7 && t < throwT + 1.2) sparkText(ctx, "ঠং!", 1010, 1100, 70, "#ffe14a", 0.1, 1 - (t - throwT - 0.7) * 2);
    // peon with screwdriver
    const turning = t < dropT ? Math.sin(t * 9) * 0.12 : 0;
    const pp: any = t < dropT ? { aR: [1.7 + turning, 0.4], handR: "fist", lean: 0.06, aL: [1.3, 0.5], handL: "open" } : t < throwT ? { aR: [0.3, 0.3], aL: [0.4, 0.4], lean: -0.03 } : { aR: [1.9 - clamp((t - throwT) / 0.3, 0, 1) * 1.2, 0.2], handR: "open", lean: 0.05 };
    const pj: any = actor(ctx, "peon", { ...idlePose(t, 2), ...pp, x: doorX - 130, ground: GY, scale: 1.5, facing: 1, yaw: 0.5 }, { t, keys: [[0, "smug"], [74.2, "pleased"]], seed: 11 });
    if (t < dropT) { ctx.save(); ctx.translate(pj.handR.x + 14, pj.handR.y); ctx.rotate(turning); rect(ctx, 0, -5, 44, 10, "#e53935", 3, 3); rect(ctx, 44, -2, 34, 4, "#aaa", 2); ctx.restore(); }
    // Matiur: box in arms, heavy and bent, walks out
    if (t >= 76.2) {
      const mp: any = { ...w.pose, aL: [1.25, 1.35], aR: [1.3, 1.4], handL: "open", handR: "open", lean: -0.14, headNod: 1.2, headTilt: 0.18, x: mxRaw, ground: GY, scale: 1.55, facing: 1, yaw: 0.5, hipX: 0 };
      const mj: any = actor(ctx, "matiur", mp, { t, keys: [[76, "sad"], [77.5, "cry", 0.55, 1.5], [80, "sad"]], seed: 2, blinkExtra: [77.8] });
      const bxp = (mj.handL.x + mj.handR.x) / 2 + 22, byp = (mj.handL.y + mj.handR.y) / 2 + 6;
      rect(ctx, bxp - 70, byp - 45, 140, 100, "#c49a5a", 5, 4); rect(ctx, bxp - 70, byp - 45, 140, 14, "#a8803f", 3); ctx.fillStyle = "#e9e4d4"; for (let i = 0; i < 3; i++) ctx.fillRect(bxp - 50 + i * 30, byp - 70 - i * 6, 22, 34);
    }
  });
  layer(ctx, cam, 1.35, () => { for (let i = 0; i < 4; i++) { ctx.fillStyle = "rgba(60,70,90,0.9)"; ctx.fillRect(900 + i * 700, -200, 90, 2200); } });
  ctx.restore();
}

// ============ ACC OFFICE (81–92) ============
export function sceneACC(ctx: Ctx, t: number) {
  setLight(1, 0.7);
  const lt_ = t - 81;
  const cam: Cam = { x: 560 + ease(seg(t, 81, 86)) * 30, y: lerp(900, 980, ease(seg(t, 82, 87))), z: lerp(1.0, 1.28, ease(seg(t, 86, 91))), shake: 0 };
  beginCam(ctx, cam, t);
  const spin = spinFan(t, 0, 999);
  room(ctx, cam, t, { wall: "#b5bfcc", floor: "#6f7d8c", fanAng: spin.ang, fanBlur: spin.blur, clockOn: true, sky: "#8aa0c0", curtain: "#5a6a88", shaft: true, wx: 100 });
  layer(ctx, cam, 1, () => {
    // table fan oscillates and blows papers
    const osc = Math.sin(t * 0.9) * 0.5;
    ctx.save(); ctx.translate(250, 1140); rect(ctx, -10, -10, 20, 50, "#555", 3); ctx.rotate(osc * 0.3); circ(ctx, 0, -50, 52, "rgba(200,220,240,0.35)", 5); for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(0, -50); ctx.rotate(t * 20 + i * TAU / 3); ctx.fillStyle = "#6a7a8a"; ctx.beginPath(); ctx.ellipse(18, 0, 22, 8, 0, 0, TAU); ctx.fill(); ctx.restore(); } ctx.restore();
    const breeze = Math.max(0, Math.cos(osc * 0.9));
    // file towers sway when the fan hits them
    const towers = [[330, 9], [440, 6], [880, 8], [980, 5]];
    towers.forEach(([x, n], ti) => { for (let i = 0; i < n; i++) { const sway = Math.sin(t * 1.5 + ti) * i * 0.6 * (0.6 + breeze); rect(ctx, x + sway, 1170 - (i + 1) * 40, 110 - (i % 2) * 8, 40, ["#e4d8b8", "#d6c8a0", "#e9dfc3"][i % 3], 4); ctx.fillStyle = "#b33"; ctx.fillRect(x + sway + 8, 1170 - (i + 1) * 40 + 8, 10, 24); } });
    // house of cards: deeds and photos
    const cards = ["🏠", "🚗", "🏨", "🎬", "💰", "🏦"];
    cards.forEach((c, i) => { const cx = 560 + (i % 3) * 90 - 90, cy = 1170 - Math.floor(i / 3) * 110 - 70; const wob = Math.sin(t * 2 + i) * 0.015 * (1 + breeze); ctx.save(); ctx.translate(cx, cy); ctx.rotate((i % 2 ? 0.28 : -0.28) + wob); rect(ctx, -34, -52, 68, 104, "#fff", 4, 5); ctx.font = "44px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(c, 0, 0); ctx.restore(); });
    // fluttering paper in the breeze (light things react fast)
    const px = 200 + ((t * 120) % 420), py = 1050 - Math.sin(t * 5) * 24 - ((t * 120) % 420) * 0.05;
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(t * 9) * 0.6); rect(ctx, -26, -18, 52, 36, "#fffef4", 3); ctx.restore();
    // the investigator: red pen ticking, whistling
    const tick = Math.sin(t * 6);
    const ex: any = { aR: [1.15 + tick * 0.06, 1.3 + tick * 0.1], handR: "fist", aL: [0.7, 1.2], handL: "open", lean: 0.06, headTilt: Math.sin(t * 2) * 0.06 };
    const whistle = t > 85 && t < 90.5;
    const ij: any = sittingActor(ctx, "investigator", 700, GY, 1.5, -1, t, ex, { keys: [[81, "sly"], [84, "smug"], [88, "sly"], [90.2, "laugh", 0.7]], seed: 8, face: undefined as any });
    void ij;
    desk(ctx, 330, 1170, 640, "#4a5566");
    // paper with ticks
    ctx.save(); ctx.translate(640, 1166); ctx.rotate(-0.05); rect(ctx, -110, -12, 220, 12, "#fffef4", 3); ctx.restore();
    const nticks = Math.floor((t - 81.5) * 2.2);
    for (let i = 0; i < clamp(nticks, 0, 8); i++) { ctx.strokeStyle = "#e22"; ctx.lineWidth = 5; ctx.beginPath(); const tx = 560 + i * 20; ctx.moveTo(tx, 1148); ctx.lineTo(tx + 6, 1158); ctx.lineTo(tx + 18, 1138); ctx.stroke(); }
    if (whistle) for (let i = 0; i < 3; i++) { const q = ((t - 85) * 0.5 + i / 3) % 1; ctx.globalAlpha = Math.sin(q * Math.PI); ctx.font = `${50 + q * 20}px sans-serif`; ctx.fillStyle = "#ffe14a"; ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.textAlign = "center"; const nx = 540 - q * 120 + Math.sin(q * 9) * 20 + 30, ny = 840 - q * 170; ctx.strokeText(["♪", "♫", "♪"][i], nx, ny); ctx.fillText(["♪", "♫", "♪"][i], nx, ny); ctx.globalAlpha = 1; }
  });
  ctx.restore();
  void lt_; void commentBubble;
}

// ============ FARM (92–102) ============
export function sceneFarm(ctx: Ctx, t: number) {
  setLight(1, 0.6);
  const lt_ = t - 92;
  const zoomR = ease(seg(t, 94, 95.5)) * (1 - ease(seg(t, 98.2, 99.6)));
  const cam: Cam = { x: lerp(540, 330, zoomR) + ease(seg(t, 98.2, 99.8)) * 120, y: lerp(960, 1000, zoomR), z: lerp(1.05, 1.75, zoomR), shake: 0 };
  beginCam(ctx, cam, t);
  haatBack(ctx, cam, t, {});
  // wooden pen fence
  layer(ctx, cam, 1, () => { for (let i = 0; i < 12; i++) rect(ctx, -300 + i * 160, 1230, 16, 160, "#9a6a36", 4); rect(ctx, -300, 1270, 1900, 14, "#b07a40", 4); rect(ctx, -300, 1330, 1900, 14, "#b07a40", 4); });
  haatCrowdMid(ctx, cam, t);
  goatA(ctx, { x: 700, scale: 1.5, t, keys: [[92, "smug"], [96, "bored"], [98.5, "sly"], [100.5, "proud"]], chew: t, tag: "none", swing: 0, ear: Math.sin(t * 3) * 0.1 });
  const fm: any = actor(ctx, "farmer", { ...idlePose(t, 6), ...keyPose({}, [[92, { aR: [1.0, 1.2] }], [94, { aR: [1.9, 0.7], handR: "fist", lean: -0.05 }], [99, { aR: [1.9, 0.7] }], [100, { aR: [0.8, 0.6], aL: [0.8, 0.6], handL: "open", handR: "open", lean: 0 }]], t), x: 250, ground: GY, scale: 1.5, facing: 1, yaw: 0.45 }, { t, keys: [[92, "pleased"], [94.5, "smug"], [96.4, "sly"], [99.5, "smirk"]], seed: 7 });
  // the receipt: the twist
  if (t > 93.6 && t < 100) {
    const k = ease(seg(t, 93.6, 94.4));
    ctx.save(); ctx.translate(fm.handR.x + 30, fm.handR.y - 90); ctx.rotate(-0.08 + Math.sin(t * 2.5) * 0.02); ctx.scale(k, k);
    rect(ctx, -110, -130, 220, 260, "#fffbe4", 5, 4);
    ctx.fillStyle = "#2a3f9a"; ctx.font = `800 26px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("খামার রসিদ", 0, -96);
    ctx.fillStyle = OUT; ctx.font = `700 22px ${FONT}`; ctx.fillText("ছাগল: ১টি (বিশাল)", 0, -50);
    ctx.font = `800 26px ${FONT}`; ctx.fillText("Advance:", 0, -8); ctx.fillStyle = "#d62f3f"; ctx.fillText("1,00,000 Tk Only", 0, 30);
    if (t > 95.8) { const s = ease(seg(t, 95.8, 96.1)); ctx.save(); ctx.translate(0, 84); ctx.rotate(-0.2); ctx.scale(2 - s, 2 - s); ctx.globalAlpha = s; ctx.strokeStyle = "#d62f3f"; ctx.lineWidth = 6; ctx.strokeRect(-90, -28, 180, 56); ctx.fillStyle = "#d62f3f"; ctx.font = `800 30px ${FONT}`; ctx.fillText("বায়না মাত্র!", 0, 2); ctx.restore(); }
    ctx.restore();
  }
  haatFront(ctx, cam, t);
  ctx.restore();
  void lt_; void LIGHT; void cup; void steam; void expr;
}
