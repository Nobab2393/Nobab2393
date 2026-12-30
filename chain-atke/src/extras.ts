import { CharState, CharCfg, drawChar, drawPortrait, newChar, setExpr, stepChar, EXPR } from "./character";
import { CFG } from "./episode";
import { buildVisemes, visAt, VIS } from "./lipsync";
import * as K from "./poses";
import { TAU, lerp, clamp } from "./util";

type Ctx = CanvasRenderingContext2D;
const hooks = { emit: () => {}, step: () => {} };

/* ═══════════════ CHARACTER SHEET ═══════════════ */
export const SHEET_W = 2200;
export const SHEET_H = 1750;

export class Sheet {
  chars: Record<string, CharState> = {};
  faces: { name: string; cs: CharState }[] = [];
  t = 0;
  constructor() {
    for (const k of Object.keys(CFG)) this.chars[k] = newChar(CFG[k]);
    const names = ["neutral", "joy", "sad", "anger", "fear", "shock", "disgust", "smug", "relief", "strain", "doubt", "scream"];
    names.forEach((n, i) => {
      const cs = newChar({ ...CFG.rafi, seed: 100 + i });
      setExpr(cs, n, 1, 8);
      Object.assign(cs.face, cs.tgt);
      cs.nextBlink = 0.5 + i * 0.37;
      this.faces.push({ name: n, cs });
    });
    this.chars.rafi.sunglasses = 0;
  }
  step(dt: number) {
    this.t += dt;
    for (const k of Object.keys(this.chars)) stepChar(this.chars[k], K.idlePose(this.t, { x: 0 }), dt, hooks);
    for (const f of this.faces) stepChar(f.cs, K.idlePose(this.t, { x: 0 }), dt, hooks);
  }
  draw(ctx: Ctx) {
    const t = this.t;
    ctx.fillStyle = "#f3ecdc"; ctx.fillRect(0, 0, SHEET_W, SHEET_H);
    ctx.strokeStyle = "rgba(0,0,0,0.06)"; ctx.lineWidth = 2;
    for (let x = 0; x < SHEET_W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, SHEET_H); ctx.stroke(); }
    for (let y = 0; y < SHEET_H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(SHEET_W, y); ctx.stroke(); }
    ctx.fillStyle = "#17141f"; ctx.font = '900 64px "Arial Black", Impact, sans-serif'; ctx.textAlign = "left";
    ctx.fillText("CHAIN ATKE GELO — CHARACTER SHEET", 60, 90);
    ctx.font = "600 28px sans-serif"; ctx.fillStyle = "#555";
    ctx.fillText("2D cel-shaded · one hard shadow per surface · locked proportions · front / side / back + face states", 60, 135);

    const env = { lightX: -3000, shadowLen: 0.5, time: t };
    const fig = (key: string, x: number, y: number, view: "front" | "side" | "back", s = 0.82) => {
      const cs = this.chars[key];
      const yaw = view === "front" ? 0 : view === "side" ? 0.9 : 0;
      const p = K.idlePose(t, { x, y, s, yaw, facing: 1 }, 2, 0.8);
      if (view === "back") p.back = true;
      if (view === "front") { p.footL = { x: -44, y: 0 }; p.footR = { x: 44, y: 0 }; p.handL = { x: -18, y: 158 }; p.handR = { x: 18, y: 158 }; }
      if (view === "side") { p.footL = { x: -26, y: 0 }; p.footR = { x: 30, y: 0 }; }
      if (view === "back") { p.footL = { x: -44, y: 0 }; p.footR = { x: 44, y: 0 }; p.handL = { x: -18, y: 158 }; p.handR = { x: 18, y: 158 }; }
      drawChar(ctx, cs, p, env);
      ctx.fillStyle = "#17141f"; ctx.font = "700 24px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(view.toUpperCase(), x, y + 42);
    };
    const swatches = (cfg: CharCfg, x: number, y: number) => {
      const cols: [string, string][] = [["skin", cfg.skin], ["hair", cfg.hair], ["top", cfg.top], ["pants", cfg.pants], ["shoes", cfg.shoes]];
      cols.forEach(([n, c], i) => {
        ctx.fillStyle = c; ctx.strokeStyle = "#17141f"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + i * 62, y, 22, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#555"; ctx.font = "600 16px sans-serif"; ctx.textAlign = "center"; ctx.fillText(n, x + i * 62, y + 42);
      });
    };
    const label = (txt: string, sub: string, x: number, y: number) => {
      ctx.textAlign = "left"; ctx.fillStyle = "#17141f"; ctx.font = '900 40px "Arial Black", Impact, sans-serif'; ctx.fillText(txt, x, y);
      ctx.font = "600 22px sans-serif"; ctx.fillStyle = "#666"; ctx.fillText(sub, x, y + 30);
    };
    // row 1: Rafi + Knocker
    label("RAFI", "hero · job-seeker · over-reacts", 60, 200);
    fig("rafi", 200, 700, "front"); fig("rafi", 480, 700, "side"); fig("rafi", 760, 700, "back");
    swatches(CFG.rafi, 90, 790);
    label("KNOCKER", "impatient stranger · stocky · orange cap", 1150, 200);
    fig("knocker", 1280, 700, "front"); fig("knocker", 1560, 700, "side"); fig("knocker", 1840, 700, "back");
    swatches(CFG.knocker, 1180, 790);
    // row 2: interviewer + extras
    label("INTERVIEWER", "calm · bald · round glasses · hides feelings", 60, 920);
    fig("interviewer", 200, 1380, "front"); fig("interviewer", 480, 1380, "side"); fig("interviewer", 760, 1380, "back");
    swatches(CFG.interviewer, 90, 1470);
    label("EXTRAS", "office crowd — own faces, own walk timing", 1150, 920);
    (["e1", "e2", "e3", "e4"] as const).forEach((k, i) => fig(k, 1260 + i * 250, 1380, "side", 0.72));
    // row 3 faces
    ctx.textAlign = "left"; ctx.fillStyle = "#17141f"; ctx.font = '900 40px "Arial Black", Impact, sans-serif'; ctx.fillText("RAFI — FACE STATES (live blink)", 60, 1560);
    this.faces.forEach((f, i) => {
      const x = 130 + i * 175, y = 1680;
      ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.roundRect(x - 80, y - 100, 160, 190, 16); ctx.fill(); ctx.restore();
      drawPortrait(ctx, f.cs, x, y - 22, 0.78, 0.15, t, -1);
      ctx.fillStyle = "#17141f"; ctx.font = "700 20px sans-serif"; ctx.textAlign = "center"; ctx.fillText(f.name, x, y + 76);
    });
  }
}

/* ═══════════════ MOVEMENT TEST ═══════════════ */
export const TEST_W = 1600;
export const TEST_H = 1080;

interface Cell { title: string; sub: string; key: string; g: K.Gait | null; mode: "gait" | "jump" | "idle"; sun?: boolean }

export class MoveTest {
  t = 0;
  cs: CharState[] = [];
  cells: Cell[] = [
    { title: "WALK CYCLE", sub: "alternating legs · opposite arm swing · heel-to-toe · planted feet", key: "rafi", g: K.WALK, mode: "gait" },
    { title: "RUN CYCLE", sub: "lean · knee lift · arm pump · both feet airborne · dust + hair/tie lag", key: "rafi", g: K.RUN, mode: "gait" },
    { title: "SLOW-MO STRUT", sub: "proud posture · long stance · secondary motion trails", key: "rafi", g: K.SLOWMO, mode: "gait", sun: true },
    { title: "SNEAKY TIPTOE", sub: "low hips · short steps · tension in the arms", key: "knocker", g: K.SNEAK, mode: "gait" },
    { title: "RUN + JUMP + LAND", sub: "crouch anticipation → arc with tucked legs → landing squash → recover", key: "e2", g: K.RUN, mode: "jump" },
    { title: "IDLE + FACE ACTING + LIP SYNC", sub: "breathing · weight shift · blink every 2–4s · emotion ramps with mouth shapes", key: "interviewer", g: null, mode: "idle" },
  ];
  track = buildVisemes("Sir aj sokal-e ekta chhilo ami ekhono recover korchi", 3.6);
  exprs = ["polite", "doubt", "shock", "impressed", "grin", "worry"];
  exprI = -1;
  constructor() {
    this.cs = this.cells.map((c, i) => { const s = newChar(CFG[c.key]); s.nextBlink = 0.8 + i * 0.4; if (c.sun) s.sunglasses = 1; return s; });
  }
  poseFor(i: number, cx: number, gy: number): ReturnType<typeof K.idlePose> {
    const c = this.cells[i];
    const s = 0.5;
    const base = { x: cx, y: gy, s, yaw: 0.35 };
    if (c.mode === "idle") return K.idlePose(this.t, base, 3, 1);
    const g = c.g!;
    const ph = g.freq * this.t;
    if (c.mode === "gait") return K.gaitPose(g, ph, base, this.t);
    // jump loop: run 1.0s then jump 0.7s
    const cyc = this.t % 1.7;
    if (cyc < 1.0) return K.gaitPose(g, ph, base, this.t);
    const jp = K.jumpPose((cyc - 1.0) / 0.7, base, 190);
    return cyc < 1.1 ? K.blendPose(K.gaitPose(g, ph, base, this.t), jp, (cyc - 1.0) / 0.1) : cyc > 1.62 ? K.blendPose(jp, K.gaitPose(g, ph, base, this.t), (cyc - 1.62) / 0.08) : jp;
  }
  step(dt: number) {
    this.t += dt;
    const ei = Math.floor(this.t / 1.2) % this.exprs.length;
    if (ei !== this.exprI) { this.exprI = ei; setExpr(this.cs[5], this.exprs[ei], 1, 9); }
    this.cells.forEach((c, i) => {
      const cs = this.cs[i];
      const p = this.poseFor(i, 400, 300);
      if (c.mode === "idle") { cs.speaking = true; cs.vis = visAt(this.track, this.t % 4.4 > 3.6 ? -1 : this.t % 4.4); cs.vE = 1; }
      stepChar(cs, p, dt, hooks);
    });
  }
  draw(ctx: Ctx) {
    ctx.fillStyle = "#111320"; ctx.fillRect(0, 0, TEST_W, TEST_H);
    this.cells.forEach((c, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const ox = col * 800 + 10, oy = row * 360 + 10;
      ctx.save(); ctx.translate(ox, oy);
      ctx.beginPath(); ctx.roundRect(0, 0, 780, 340, 18); ctx.clip();
      const g = ctx.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, "#8fd4ff"); g.addColorStop(1, "#d7f0ff");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 780, 340);
      const gy = 300;
      const spd = c.g && c.mode !== "idle" ? K.gaitSpeed(c.g, 0.5) : 0;
      // far clouds
      ctx.fillStyle = "#fff";
      for (let k = 0; k < 4; k++) { const x = ((k * 260 - this.t * 12 - spd * this.t * 0.02) % 1040 + 1040) % 1040 - 130; ctx.beginPath(); ctx.ellipse(x, 60 + (k % 2) * 40, 70, 22, 0, 0, TAU); ctx.ellipse(x + 40, 70 + (k % 2) * 40, 50, 18, 0, 0, TAU); ctx.fill(); }
      // hills (slow parallax)
      const layer = (f: number, col: string, h: number, w: number) => {
        ctx.fillStyle = col;
        const off = (this.t * spd * f) % w;
        for (let x = -w; x < 900; x += w) { ctx.beginPath(); ctx.moveTo(x - off, gy); ctx.quadraticCurveTo(x - off + w / 2, gy - h, x - off + w, gy); ctx.fill(); }
      };
      layer(0.15, "#9fd6a0", 150, 420); layer(0.4, "#6fbf78", 100, 300);
      ctx.fillStyle = "#77b255"; ctx.fillRect(0, gy, 780, 40);
      ctx.fillStyle = "#5a8f3e"; ctx.fillRect(0, gy + 12, 780, 28);
      // ground ticks locked to foot speed => proof of planted feet
      ctx.fillStyle = "#3d6b2b";
      const tick = 90;
      const off = (this.t * spd) % tick;
      for (let x = -tick; x < 880; x += tick) ctx.fillRect(x - off, gy + 18, 10, 18);
      // trees/cones in mid layer at ground speed
      const toff = (this.t * spd) % 260;
      for (let x = -260; x < 900; x += 260) { const xx = x - toff + 130; ctx.fillStyle = "#f08a24"; ctx.beginPath(); ctx.moveTo(xx, gy + 4); ctx.lineTo(xx - 14, gy + 4); ctx.lineTo(xx - 4, gy - 40); ctx.lineTo(xx + 4, gy - 40); ctx.lineTo(xx + 14, gy + 4); ctx.closePath(); ctx.fill(); }
      const p = this.poseFor(i, 390, gy);
      drawChar(ctx, this.cs[i], p, { lightX: -3000, shadowLen: 0.5, time: this.t });
      ctx.restore();
      ctx.fillStyle = "#fff"; ctx.font = '900 26px "Arial Black", Impact, sans-serif'; ctx.textAlign = "left";
      ctx.fillText(c.title, ox + 18, oy + 38);
      ctx.font = "600 17px sans-serif"; ctx.fillStyle = "#17141f";
      ctx.fillText(c.sub, ox + 18, oy + 62);
      if (c.mode === "idle") { ctx.fillStyle = "#17141f"; ctx.font = "800 22px sans-serif"; ctx.textAlign = "right"; ctx.fillText(this.exprs[Math.max(0, this.exprI)].toUpperCase(), ox + 765, oy + 38); }
    });
  }
}
export { lerp, clamp, EXPR, VIS };
