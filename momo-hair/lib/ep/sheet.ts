// @ts-nocheck
/* eslint-disable */
import { clamp, lerp, sstep, TAU, W, H } from "./util";
import { LOOKS, extraLook, renderActor, drawActor } from "./rig";
import { idle, gait, G, jump, punch, dance, fallFlat, actorAt, fullPose, reachN, reachF } from "./anim";
import { exprAt, blinkAt, vec, visemeAt } from "./face";
import * as BG from "./bg";
import { FONT } from "./bg";

export const SHEET_CHARS = ["rafiq", "karim", "goon1", "goon2", "goon3", "narrator"];
const STATES = [["neutral", "স্বাভাবিক"], ["happy", "খুশি"], ["angry", "রাগ"], ["shock", "চমক"], ["sad", "দুঃখ"], ["fear", "ভয়"], ["smirk", "বাঁকা হাসি"], ["shame", "লজ্জা"], ["think", "ভাবনা"]];
const OL = "#1d1a24";

export function renderSheet(ctx, T, idx = 0) {
  const key = SHEET_CHARS[idx % SHEET_CHARS.length];
  const look = LOOKS[key];
  ctx.fillStyle = "#f6edd8"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(160,140,100,0.25)"; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = OL; ctx.font = `900 64px ${FONT}`; ctx.textAlign = "center";
  ctx.fillText("ক্যারেক্টার শিট", 540, 100);
  ctx.font = `800 46px ${FONT}`; ctx.fillStyle = "#c4382d"; ctx.fillText(look.name, 540, 168);
  // three turnaround views
  const views = [["front", "সামনে · FRONT"], ["side", "পাশ · SIDE"], ["back", "পিছন · BACK"]];
  const sc = 0.93;
  views.forEach(([v, label], i) => {
    const cx = 190 + i * 350, gy = 800;
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.strokeStyle = OL; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(cx - 165, 230, 330, 600, 24); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.translate(cx, gy); ctx.scale(sc, sc);
    const pose = fullPose({ ...idle(T, i), lean: 0.01, turn: v === "front" ? 0 : 1, aNu: v === "side" ? 0.1 : 0.14, aFu: v === "side" ? -0.1 : -0.14 });
    const E = exprAt([[0, "neutral"], [2 + i, "happy", 1, 0.5], [4 + i, "neutral", 1, 0.6]], T % 8);
    renderActor(ctx, { look, x: 0, ground: 0, facing: 1, pose, E, vis: null, blink: blinkAt(T, 5 + i), t: T, view: v, lx: -0.6, shadowCol: "#d2c3a2", sw: 0.05, sunH: 0.3 });
    ctx.restore();
    ctx.fillStyle = OL; ctx.font = `800 32px ${FONT}`; ctx.textAlign = "center"; ctx.fillText(label, cx, 870);
  });
  // palette swatches
  const sw = [look.skin, look.hair, look.shirt, look.pants, look.shoe];
  sw.forEach((c, i) => { ctx.fillStyle = c; ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(330 + i * 100, 925, 30, 0, TAU); ctx.fill(); ctx.stroke(); });
  ctx.fillStyle = OL; ctx.font = `800 28px ${FONT}`; ctx.textAlign = "right"; ctx.fillText("রঙ:", 270, 935);
  // face states 3x3
  ctx.textAlign = "center"; ctx.font = `900 40px ${FONT}`; ctx.fillText("ফেস স্টেট — মুখের অভিনয়", 540, 1010);
  STATES.forEach(([name, label], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x0 = 40 + col * 340, y0 = 1040 + row * 290, cw = 320, chh = 262;
    ctx.fillStyle = "#fffaf0"; ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x0, y0, cw, chh, 20); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, cw, chh - 40, 20); ctx.clip();
    ctx.translate(x0 + cw / 2, y0 + (chh - 40) / 2 + 6); ctx.scale(1.0, 1.0); ctx.translate(0, 452);
    // expression ramps in (so transitions are visible) and holds
    const ph = (T * 0.5 + i * 0.37) % 2;
    const k = sstep(ph / 0.6) * (1 - sstep((ph - 1.5) / 0.5));
    const E = { ...vec("neutral") };
    const target = vec(name, 1.0);
    for (const n in E) E[n] = lerp(vec("neutral")[n], target[n], Math.max(k, 0.0) * 0.0 + (ph < 1.7 ? sstep(ph / 0.45) : 1 - sstep((ph - 1.7) / 0.3)));
    drawActor(ctx, { look, x: 0, ground: 0, facing: 1, pose: fullPose({ ...idle(T, i), turn: 0.45 }), E, vis: null, blink: blinkAt(T, 20 + i), t: T, view: "3q", lx: -0.6, shadowCol: "#000", sw: 0.04 }, false);
    ctx.restore();
    ctx.fillStyle = OL; ctx.font = `800 30px ${FONT}`; ctx.textAlign = "center"; ctx.fillText(label + " · " + name, x0 + cw / 2, y0 + chh - 12);
  });
  ctx.fillStyle = "#6b5a3a"; ctx.font = `700 28px ${FONT}`; ctx.fillText("প্রতিটি দৃশ্যে একই মুখ · একই পোশাক · একই রঙ", 540, 1880);
}

// ------------------------------------------------------------------ movement test
const SEG = [
  ["WALK CYCLE", "হাঁটা — পা মাটিতে বসে, হাত উল্টো দিকে দোলে"],
  ["RUN CYCLE", "দৌড় — দুই পা শূন্যে, শরীর সামনে ঝুঁকে"],
  ["JUMP", "লাফ — নত হয়ে প্রস্তুতি → শূন্যে → ধপ করে নামা"],
  ["PUNCH COMBO", "ঘুষি — উইন্ড-আপ → ইমপ্যাক্ট → রিকভারি"],
  ["DANCE", "নাচ — বিটের সাথে পুরো শরীর"],
  ["FALL & RECOVER", "পড়া ও উঠে দাঁড়ানো"],
];
const WALKX = 0, RUNX = 750;
function testClips() {
  const C = (t0, t1, x, gen, o = {}) => ({ t0, t1, x, f: 1, gen, ...o });
  return [
    C(0, 3, [0, 750], (u, c) => gait("walk", c.dist), { ease: "lin" }),
    C(3, 6, [750, 2550], (u, c) => gait("run", c.dist, { S: 640 }), { ease: "lin" }),
    C(6, 9, 2550, (u, c) => jump(u % 1.5, 1.5)),
    C(9, 12, 2550, (u, c) => { const k = u % 1.2; const p = punch(k, 0.6, { dx: 150 }); return k < 0.6 ? p : { ...G.crouch(0.15), ...reachN(70, -45), ...reachF(60, -20), hN: 1, hF: 1, lean: 0.1, lNt: 0.4, lFt: -0.4, lNk: 0.2, lFk: 0.2 }; }),
    C(12, 15, 2550, (u, c) => dance(u)),
    C(15, 18, 2550, (u, c) => {
      if (u < 0.8) return fallFlat(u, 0.8);
      if (u < 1.6) return { ...fallFlat(0.8, 0.8), aNu: 1.8 + Math.sin(u * 8) * 0.05 };
      if (u < 2.4) return fallFlat(Math.max(0, 0.8 - (u - 1.6)), 0.8);
      return { lean: 0.1 * Math.sin((u - 2.4) * 5) };
    }),
  ];
}
let TC = null;
export function renderTest(ctx, Tin) {
  if (!TC) TC = testClips();
  const T = Tin % 18;
  const st = actorAt(TC, T, 3);
  const seg = Math.min(5, Math.floor(T / 3));
  const cam = { x: st.x + 100, y: 1180, z: 1.15 };
  BG.drawSky(ctx, Tin);
  BG.drawClouds(ctx, Tin, cam.x);
  ctx.save();
  ctx.translate(540, 1100); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  BG.drawStreetFar(ctx, Tin, cam.x, { crowsFlee: 1e9, shutters: (i, t) => (i % 2 ? 1 : 0) });
  const E = exprAt(seg === 1 ? [[0, "determined"]] : seg === 3 ? [[0, "angry"]] : seg === 4 ? [[0, "grin"]] : seg === 5 ? [[0, "pain"]] : [[0, "happy"]], T);
  const sw = clamp(-st.vx * 0.0011 + 0.08, -0.7, 0.7);
  renderActor(ctx, { look: LOOKS.rafiq, x: st.x, ground: BG.GY, facing: 1, pose: st.pose, E, vis: seg === 4 ? { o: 0.5 + 0.4 * Math.sin(Tin * 12), w: 1.1, r: 0 } : null, blink: blinkAt(Tin, 9), t: Tin, view: "3q", lx: -0.6, shadowCol: "#b8a478", sw });
  BG.drawStreetFore(ctx, Tin, cam.x, {});
  ctx.restore();
  ctx.fillStyle = "rgba(20,14,30,0.72)"; ctx.beginPath(); ctx.roundRect(60, 1620, 960, 200, 28); ctx.fill();
  ctx.fillStyle = "#ffe14a"; ctx.font = `900 64px ${FONT}`; ctx.textAlign = "center"; ctx.fillText(SEG[seg][0], 540, 1700);
  ctx.fillStyle = "#fff"; ctx.font = `800 38px ${FONT}`; ctx.fillText(SEG[seg][1], 540, 1765);
  // progress dots
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i === seg ? "#ffe14a" : "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.arc(390 + i * 60, 1800, 10, 0, TAU); ctx.fill(); }
}
