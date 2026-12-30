import { Ctx, clamp, sstep, seg, frac } from "./util";
import { studioState, drawStudioBG, drawStudioFG } from "./studio";
import { borderState, drawBorderBG, drawBorderFX, drawBorderFG } from "./border";
import { drawScene3, Step } from "./scene3";
import { drawActors, SS, FONT, W, H, popText } from "./stage";
import { CUES, SCENE_T, DUR } from "./script";

export { DUR };
export type { Step };

function sceneOf(t: number) { return t < SCENE_T[1] ? 0 : t < SCENE_T[2] ? 1 : t < SCENE_T[3] ? 2 : 3; }

function collect(ss: SS, steps: Step[]) {
  for (const a of ss.actors) if (!a.cs.hidden) steps.push({ id: a.key, ph: a.cs.phase, vol: a.cs.s > 0.8 ? 1 : 0.4 });
}

function subtitle(ctx: Ctx, t: number, y: number) {
  const c = CUES.find((q) => q.sub && t >= q.t0 - 0.05 && t <= q.t1 + 0.35);
  if (!c) return;
  const words: { s: string; key: boolean }[] = [];
  let cur = { s: "", key: false }, inKey = false;
  for (const ch of c.text) {
    if (ch === "*") { inKey = !inKey; continue; }
    if (ch === " ") { if (cur.s) words.push(cur); cur = { s: "", key: inKey }; } else { cur.s += ch; if (inKey) cur.key = true; }
  }
  if (cur.s) words.push(cur);
  const size = 36;
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.lineJoin = "round";
  const sp = ctx.measureText(" ").width + 2;
  const lines: { w: { s: string; key: boolean; x: number }[]; width: number }[] = [];
  let line: { s: string; key: boolean; x: number }[] = [], x = 0;
  for (const w of words) {
    const wd = ctx.measureText(w.s).width;
    if (x + wd > 480 && line.length) { lines.push({ w: line, width: x - sp }); line = []; x = 0; }
    line.push({ ...w, x }); x += wd + sp;
  }
  if (line.length) lines.push({ w: line, width: x - sp });
  const pop = 0.92 + 0.08 * sstep((t - c.t0 + 0.05) / 0.14);
  ctx.translate(W / 2, y); ctx.scale(pop, pop);
  const lh = size * 1.22, y0 = -((lines.length - 1) * lh) / 2;
  lines.forEach((ln, i) => {
    for (const w of ln.w) {
      const px = -ln.width / 2 + w.x, py = y0 + i * lh;
      ctx.strokeStyle = "#140d22"; ctx.lineWidth = 9; ctx.strokeText(w.s, px, py);
      ctx.fillStyle = w.key ? "#ffd93a" : "#ffffff"; ctx.fillText(w.s, px, py);
    }
  });
  ctx.restore();
}

function ecg(ctx: Ctx, t: number) {
  if (t < 20.0 || t > 22.0) return;
  const k = sstep(seg(t, 20.0, 20.3));
  ctx.save(); ctx.translate(18, 24); ctx.scale(k, k);
  ctx.fillStyle = "rgba(10,20,30,.88)"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(0, 0, 230, 96, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ff4d5e"; ctx.font = `800 24px ${FONT}`; ctx.textAlign = "left"; ctx.fillText("ICU  ❤ " + (118 + Math.floor((t * 7) % 9)), 14, 32);
  ctx.strokeStyle = "#5dff8f"; ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0; i <= 200; i += 2) {
    const ph = frac((i / 200) * 2 - t * 1.25), v = ph < 0.08 ? Math.sin((ph / 0.08) * Math.PI) * -26 : ph < 0.11 ? 8 : 0;
    ctx.lineTo(14 + i, 68 + v);
  }
  ctx.stroke(); ctx.restore();
}

function endCard(ctx: Ctx, t: number) {
  if (t < 42.6) return;
  const k = sstep(seg(t, 42.6, 42.95)), bob = Math.sin(t * 6) * 3;
  ctx.save(); ctx.translate(W / 2, 168 + bob); ctx.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); ctx.globalAlpha = k;
  ctx.fillStyle = "rgba(20,12,36,.82)"; ctx.strokeStyle = "#ffd93a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-250, -72, 500, 144, 22); ctx.fill(); ctx.stroke();
  popText(ctx, "আপা চায়ে চুমুক দেয়,", 0, -30, 38, "#ffffff", "#140d22", 8);
  popText(ctx, "কর্মীরা ব্যথানাশক ট্যাবলেট খায়!", 0, 14, 33, "#ffd93a", "#140d22", 8);
  ctx.font = "34px sans-serif"; ctx.textAlign = "center"; ctx.fillText("💀 👇", 0, 54);
  ctx.restore();
}

function transition(ctx: Ctx, t: number) {
  for (let i = 1; i < 4; i++) {
    const tt = t - SCENE_T[i];
    if (tt < 0 || tt > 0.32) continue;
    const k = tt / 0.32;
    const cx = -260 + k * (W + 520);
    ctx.save();
    ctx.fillStyle = i === 2 ? "#ffd93a" : "#e0262e"; ctx.strokeStyle = "#140d22"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx - 120, -10); ctx.lineTo(cx + 60, -10); ctx.lineTo(cx + 20, H + 10); ctx.lineTo(cx - 160, H + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${(1 - k) * 0.55})`; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

/** Draw one full frame in logical 540x960 space. Returns nothing; footstep info is pushed into `steps`. */
export function renderFrame(ctx: Ctx, t: number, steps: Step[]) {
  t = clamp(t, 0, DUR);
  const sc = sceneOf(t);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (sc === 0 || sc === 3) {
    const ss = studioState(t), pv = studioState(t - 0.07);
    ctx.save();
    ctx.translate(ss.focus[0], ss.focus[1]); ctx.scale(ss.zoom, ss.zoom); ctx.translate(-ss.focus[0], -ss.focus[1]);
    drawStudioBG(ctx, t, ss);
    ctx.save(); ctx.translate(-ss.camX, 0); drawActors(ctx, ss, pv); ctx.restore();
    drawStudioFG(ctx, t, ss);
    ctx.restore();
    collect(ss, steps);
    // warm window-light grade; lightning flash
    ctx.fillStyle = "rgba(255,190,110,.06)"; ctx.fillRect(0, 0, W, H);
    if (t > 8.28 && t < 8.75) { const f = t < 8.4 ? 0.9 : t < 8.5 ? 0.2 : t < 8.58 ? 0.7 : 0.25 * (8.75 - t) / 0.17; ctx.fillStyle = `rgba(255,255,255,${f})`; ctx.fillRect(0, 0, W, H); }
  } else if (sc === 1) {
    const ss = borderState(t), pv = borderState(t - 0.07);
    ctx.save();
    ctx.translate(Math.sin(t * 97) * ss.shake, Math.cos(t * 83) * ss.shake);
    ctx.translate(ss.focus[0], ss.focus[1]); ctx.scale(ss.zoom, ss.zoom); ctx.translate(-ss.focus[0], -ss.focus[1]);
    drawBorderBG(ctx, t, ss);
    ctx.save(); ctx.translate(-ss.camX, 0); drawActors(ctx, ss, pv); drawBorderFX(ctx, t, ss); ctx.restore();
    drawBorderFG(ctx, t, ss);
    ctx.restore();
    collect(ss, steps);
    ctx.fillStyle = "rgba(255,230,160,.05)"; ctx.fillRect(0, 0, W, H);
    ecg(ctx, t);
  } else {
    ctx.fillStyle = "#14101f"; ctx.fillRect(0, 0, W, H);
    drawScene3(ctx, t, steps);
    ctx.fillStyle = "#14101f"; ctx.fillRect(0, 806, W, 154);
    ctx.fillStyle = "#e0262e"; ctx.fillRect(0, 806, W, 6); ctx.fillStyle = "#ffd93a"; ctx.fillRect(0, 812, W, 3);
  }
  ctx.restore();
  transition(ctx, t);
  endCard(ctx, t);
  subtitle(ctx, t, sc === 2 ? 884 : 892);
}
