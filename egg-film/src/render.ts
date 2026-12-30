// Frame compositor: every frame is a pure function of time.
import { clamp, hash, lerp, mod, smooth, TAU, trk, applyEase } from "./util";
import { outlinedText, STYLE, ell, cel, type Ctx } from "./gfx";
import { drawActor, drawActorShadow, drawActorStatic, evalActor, makeTL, prepare, type ActorFrame, type ActorTL } from "./char";
import { drawHead, emoTarget, mixFace, type Face } from "./face";
import { BY_ID, type CharDef } from "./defs";
import { visemize, mouthAt } from "./visemes";
import type { Story } from "./story";
import {
  EV, GY, X1, X2, drawCage, drawCat, drawFar, drawForeground, drawGround, drawHen, drawMid, drawRickshaw, drawSky, drawStallBack, drawStallFront, drawTrees,
  enterLayer, splashes, type Cam,
} from "./world";

export const W = 1080;
export const H = 1920;

const toScreen = (cam: Cam, wx: number, wy: number): [number, number] => [540 + cam.sx + (wx - cam.x) * cam.z, 960 + cam.sy + (wy - cam.y) * cam.z];

function camAt(story: Story, t: number): Cam {
  let sx = 0;
  let sy = 0;
  for (const s of story.shakes) {
    const k = t - s.t;
    if (k >= 0 && k < s.dur) {
      const e = Math.pow(1 - k / s.dur, 2) * s.amp;
      const f = s.freq ?? 42;
      sx += Math.sin(k * f) * e;
      sy += Math.cos(k * f * 1.3) * e * 0.8;
    }
  }
  return { x: trk(story.cam.x, t), y: trk(story.cam.y, t, 1030), z: trk(story.cam.z, t, 1.25), sx, sy };
}

const visible = (tl: ActorTL, t: number) => !tl.vis || (t >= tl.vis[0] && t <= tl.vis[1]);

export interface RenderOpts {
  subs: boolean;
}

export function renderStory(ctx: Ctx, story: Story, t: number, opts: RenderOpts) {
  const cam = camAt(story, t);
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  STYLE.silCol = "#c29f66";
  drawSky(ctx, cam, t);
  drawFar(ctx, cam, t);
  drawMid(ctx, cam, t);
  drawTrees(ctx, cam, t);

  // ---------------- action layer
  ctx.save();
  enterLayer(ctx, cam, 1, 1);
  drawGround(ctx, cam, t);
  const ev = (tl: ActorTL) => evalActor(tl, t);
  const groups = {
    rear: story.rear.filter((a) => visible(a, t)).map(ev),
    s1: story.shop1.filter((a) => visible(a, t)).map(ev),
    s2: story.shop2.filter((a) => visible(a, t)).map(ev),
    front: story.front.filter((a) => visible(a, t)).map(ev),
    road: story.road.filter((r) => visible(r.tl, t)).map((r) => ({ fr: ev(r.tl), rick: r.rick })),
  };
  // cast + contact shadows from the one sun (flat, hard-edged)
  const all: ActorFrame[] = [...groups.rear, ...groups.s1, ...groups.s2, ...groups.front];
  for (const fr of all) drawActorShadow(ctx, fr);
  for (const r of groups.road) drawActorShadow(ctx, r.fr, 0.5, 0.14);
  for (const fr of groups.rear) drawActor(ctx, fr);
  const cx0 = cam.x - 700;
  const cx1 = cam.x + 700;
  const showS1 = X1 + 500 > cx0 && X1 - 400 < cx1;
  const showS2 = X2 + 500 > cx0 && X2 - 400 < cx1;
  if (showS1) {
    drawStallBack(ctx, X1, t, 1);
    for (const fr of groups.s1) drawActor(ctx, fr);
    drawStallFront(ctx, X1, t, 1);
    drawCage(ctx, X1, t, 1);
  }
  if (showS2) {
    drawStallBack(ctx, X2, t, 2);
    for (const fr of groups.s2) drawActor(ctx, fr);
    drawStallFront(ctx, X2, t, 2);
    drawCage(ctx, X2, t, 2);
    drawCat(ctx, X2, t);
  }
  // queue extra + customer(s) in front of the counters
  const frontSorted = [...groups.front].sort((a, b) => (a.tl.id === "student" ? -1 : 0) - (b.tl.id === "student" ? -1 : 0));
  for (const fr of frontSorted) {
    drawActor(ctx, fr);
    // run dust puffs
    if (fr.tl._steps) {
      for (const s of fr.tl._steps) {
        const k = t - s.t;
        if (!s.run || k < 0 || k > 0.55) continue;
        for (let q = 0; q < 4; q++) {
          const u = k / 0.55;
          ctx.globalAlpha = (1 - u) * 0.75;
          ctx.fillStyle = "#f4e4c0";
          ctx.beginPath();
          ctx.arc(s.x - (q + 1) * 14 * u * 2 - 10, GY - 8 - u * 26 - q * 4, 8 + u * 22 - q * 2, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
  }
  for (const r of groups.road) {
    drawRickshaw(ctx, r.rick, t);
    drawActor(ctx, r.fr);
  }
  splashes(ctx, t);
  // world-space FX
  for (const f of story.fx) {
    if (t < f.t0 || t > f.t1) continue;
    const k = (t - f.t0) / Math.max(0.001, f.t1 - f.t0);
    if (f.kind === "impact") drawImpact(ctx, f.x ?? 0, f.y ?? 0, t - f.t0, k);
    if (f.kind === "dust") drawDust(ctx, f.x ?? 0, f.y ?? 0, t - f.t0);
  }
  ctx.restore();

  drawForeground(ctx, cam, t);

  // ---------------- grade: warm golden-hour tint (colour script) + mood shift for the dark punchline
  ctx.fillStyle = "rgba(255,176,90,0.07)";
  ctx.fillRect(0, 0, W, H);
  const gl = ctx.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1250);
  gl.addColorStop(0, "rgba(0,0,0,0)");
  gl.addColorStop(1, "rgba(30,10,0,0.22)");
  ctx.fillStyle = gl;
  ctx.fillRect(0, 0, W, H);

  // ---------------- screen FX
  for (const f of story.fx) {
    if (t < f.t0 || t > f.t1) continue;
    const k = (t - f.t0) / Math.max(0.001, f.t1 - f.t0);
    switch (f.kind) {
      case "vignette": {
        const g = ctx.createRadialGradient(W / 2, H * 0.42, 260, W / 2, H * 0.42, 1100);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, `rgba(20,0,30,${0.55 * smooth(k * 6) * (1 - smooth((k - 0.9) * 10))})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        break;
      }
      case "flash":
        ctx.fillStyle = `rgba(255,255,255,${(1 - k) * 0.85})`;
        ctx.fillRect(0, 0, W, H);
        break;
      case "tint": {
        const a = smooth((t - f.t0) / 0.8) * 0.2;
        ctx.fillStyle = `rgba(40,60,110,${a})`;
        ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(W / 2, H * 0.42, 300, W / 2, H * 0.42, 1200);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, `rgba(0,0,20,${smooth((t - f.t0) / 1.2) * 0.4})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        break;
      }
      case "speed": {
        for (let i = 0; i < 16; i++) {
          const y = 300 + hash(i * 3.3) * 1300;
          const len = 220 + hash(i * 1.1) * 420;
          const x = mod(hash(i * 9.1) * 1500 - (t * 2600) * (0.6 + hash(i) * 0.6), 1500) - 200;
          ctx.fillStyle = `rgba(255,255,255,${0.35 * Math.sin(k * Math.PI)})`;
          ctx.fillRect(x, y, len, 5);
        }
        break;
      }
      case "chip": {
        const wx = f.x === 1 ? X1 + 235 : X2 + 235;
        const [sx, sy] = toScreen(cam, wx, GY - 940);
        const s = applyEase("back", clamp((t - f.t0) / 0.25)) * (1 - smooth((t - f.t1 + 0.2) / 0.2));
        ctx.save();
        ctx.translate(clamp(sx, 300, 780), clamp(sy, 120, 400));
        ctx.scale(s, s);
        ctx.rotate(-0.04);
        cel(ctx, () => ctx.roundRect(-250, -52, 500, 104, 52), "#ffe14a", "#e8b81f", 14, 8);
        outlinedText(ctx, f.text ?? "", 0, 24, 64, "#3a1a10", "#fff6c9", "center", 800, 0.1);
        ctx.restore();
        break;
      }
      case "thought": {
        const rk = groupsFirst(groups.front, "rakib");
        if (rk) drawThought(ctx, cam, rk, t, f.t0);
        break;
      }
      case "coins": {
        const rk = groupsFirst(groups.front, "rakib");
        if (rk) drawCoins(ctx, cam, rk, t - f.t0);
        break;
      }
      case "inset":
        drawInset(ctx, t, f.t0, f.t1);
        break;
      case "freeze": {
        const a = smooth((t - f.t0) / 0.15);
        ctx.strokeStyle = `rgba(255,255,255,${0.9 * a})`;
        ctx.lineWidth = 26;
        ctx.strokeRect(13, 13, W - 26, H - 26);
        const g = ctx.createRadialGradient(W / 2, H * 0.4, 300, W / 2, H * 0.4, 1200);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, `rgba(0,0,0,${0.45 * a})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        break;
      }
      case "sticker": {
        const s = applyEase("back", clamp((t - f.t0) / 0.3));
        ctx.save();
        ctx.translate(540, 300);
        ctx.rotate(-0.07);
        ctx.scale(s, s);
        outlinedText(ctx, f.text ?? "", 0, 0, 92, "#ffe14a", "#2a0d0d", "center", 800, 0.2);
        ctx.restore();
        break;
      }
    }
  }

  // ---------------- test-reel captions / film subtitles
  if (story.kind === "test") {
    for (const c of story.captions) {
      if (t >= c.t0 && t < c.t1) {
        const a = smooth((t - c.t0) / 0.25);
        ctx.save();
        ctx.globalAlpha = a;
        cel(ctx, () => ctx.roundRect(60, 90, 960, 210, 34), "#1b1330", "#120c22", 0, 6);
        let sz = 78;
        ctx.font = FONT(sz);
        while (sz > 36 && ctx.measureText(c.text).width > 880) {
          sz -= 4;
          ctx.font = FONT(sz);
        }
        outlinedText(ctx, c.text, 540, 190, sz, "#ffe14a", "#000000", "center", 800, 0.12);
        outlinedText(ctx, c.sub, 540, 254, 34, "#ffffff", "#000000", "center", 700, 0.14);
        ctx.restore();
      }
    }
  }
  if (opts.subs) drawSubs(ctx, story, t);
  ctx.restore();
}

function groupsFirst(fr: ActorFrame[], id: string) {
  return fr.find((f) => f.tl.id === id);
}

function drawImpact(ctx: Ctx, x: number, y: number, k: number, u: number) {
  const r = 70 + k * 340;
  const a = 1 - u;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = clamp(a * 1.4);
  ctx.beginPath();
  const n = 12;
  for (let i = 0; i < n * 2; i++) {
    const ang = (i / (n * 2)) * TAU + 0.1;
    const rr = (i % 2 ? 0.45 : 1) * r * (0.9 + 0.2 * hash(i));
    ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr * 0.8);
  }
  ctx.closePath();
  ctx.fillStyle = "#fff4a8";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#e8442c";
  ctx.stroke();
  ctx.fillStyle = "#ff6b3a";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.35, 0, TAU);
  ctx.fill();
  // speed lines
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 6;
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * r * 1.1, Math.sin(ang) * r * 0.9);
    ctx.lineTo(Math.cos(ang) * r * 1.5, Math.sin(ang) * r * 1.2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDust(ctx: Ctx, x: number, y: number, k: number) {
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI * (0.05 + 0.9 * hash(i * 2.1));
    const sp = 200 + 240 * hash(i * 5);
    const px = x + Math.cos(a) * sp * k;
    const py = y + 20 + Math.sin(a) * sp * k + 0.5 * 900 * k * k;
    ctx.globalAlpha = clamp(1 - k * 1.1) * 0.9;
    ctx.fillStyle = "#f4e2b8";
    ctx.beginPath();
    ctx.arc(px, py, 10 + 22 * k, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#24140f";
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawThought(ctx: Ctx, cam: Cam, fr: ActorFrame, t: number, t0: number) {
  const [hx, hy] = toScreen(cam, fr.J.head[0], fr.J.head[1]);
  const s = applyEase("back", clamp((t - t0) / 0.3)) * (1 - smooth((t - 12.1) / 0.3));
  const bx = clamp(hx + 30, 280, 800);
  const by = clamp(hy - 330 * Math.max(0.8, cam.z * 0.8), 290, 700);
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(s, s);
  const bob = Math.sin(t * 4) * 6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(-40 + (hx - bx) * (0.2 + i * 0.08) * 0 - (2 - i) * -14, 150 - i * 30 + 60 - 30, 10 + i * 8, 0, TAU);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#24140f";
    ctx.stroke();
  }
  ctx.translate(0, bob);
  cel(ctx, () => {
    ctx.moveTo(-190, 40);
    ctx.arc(-150, 0, 50, Math.PI * 0.9, Math.PI * 1.55);
    ctx.arc(-70, -48, 66, Math.PI * 1.1, Math.PI * 1.85);
    ctx.arc(40, -44, 62, Math.PI * 1.2, Math.PI * 1.9);
    ctx.arc(135, -6, 56, Math.PI * 1.35, Math.PI * 2.15);
    ctx.arc(130, 44, 40, Math.PI * 1.7, Math.PI * 2.6);
    ctx.lineTo(-150, 90);
    ctx.arc(-150, 50, 40, Math.PI * 0.5, Math.PI * 1.2);
    ctx.closePath();
  }, "#ffffff", "#d7e8f5", 14, 7);
  const coin = (x: number, y: number, r: number, ph: number) => {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 5 + ph) * 4);
    ctx.scale(Math.cos(t * 4 + ph) * 0.15 + 0.85, 1);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = "#ffd23f";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#8a5a00";
    ctx.stroke();
    ctx.fillStyle = "#7a4a00";
    ctx.font = `800 ${r * 1.3}px "Baloo Da 2","Noto Sans Bengali",sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("৳", 0, r * 0.12);
    ctx.restore();
  };
  coin(-120, -2, 38, 0);
  coin(-20, -16, 44, 1.3);
  coin(88, -4, 40, 2.1);
  coin(165, 8, 28, 3.3);
  ctx.restore();
}

function drawCoins(ctx: Ctx, cam: Cam, fr: ActorFrame, k: number) {
  const [hx, hy] = toScreen(cam, fr.J.head[0], fr.J.head[1]);
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI * (0.2 + 0.6 * hash(i * 1.7));
    const sp = 700 + 500 * hash(i * 4.1);
    const x = hx + Math.cos(a) * sp * k * 0.6 + (hash(i) - 0.5) * 60;
    const y = hy + Math.sin(a) * sp * k + 0.5 * 2600 * k * k;
    if (k > 0.95) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(Math.cos(k * 14 + i), 1);
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TAU);
    ctx.fillStyle = "#ffd23f";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#8a5a00";
    ctx.stroke();
    ctx.restore();
  }
}

function drawInset(ctx: Ctx, t: number, t0: number, t1: number) {
  const s = applyEase("back", clamp((t - t0) / 0.2)) * (1 - smooth((t - t1 + 0.12) / 0.12));
  ctx.save();
  ctx.translate(800, 470);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(0, 0, 210, 0, TAU);
  ctx.fillStyle = "#ffe9a8";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#ffd36b";
  for (let i = 0; i < 14; i += 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 260, (i / 14) * TAU + t * 0.5, ((i + 1) / 14) * TAU + t * 0.5);
    ctx.fill();
  }
  ctx.translate(-10, 120);
  drawHen(ctx, 0, 0, 2.5, t, 2, { shades: true, lip: true, dir: -1, startle: 0 });
  ctx.restore();
  ctx.lineWidth = 14;
  ctx.strokeStyle = "#fff";
  ctx.beginPath();
  ctx.arc(0, 0, 210, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#24140f";
  ctx.beginPath();
  ctx.arc(0, 0, 218, 0, TAU);
  ctx.stroke();
  outlinedText(ctx, "💅 কক্‌কক্‌~", 20, 270, 54, "#ff6fa5", "#2a0d1a", "center", 800, 0.2);
  ctx.restore();
}

// ---------------------------------------------------------------- subtitles
const FONT = (s: number, w = 800) => `${w} ${s}px "Baloo Da 2","Noto Sans Bengali","Noto Sans",sans-serif`;
function drawSubs(ctx: Ctx, story: Story, t: number) {
  const act = story.lines.filter((l) => t >= l.t0 - 0.05 && t <= l.t0 + l.dur + 0.45);
  if (!act.length) return;
  const l = act[act.length - 1];
  const kwWords = new Set<string>();
  (l.kw ?? []).forEach((k) => k.split(/\s+/).forEach((w) => kwWords.add(w.replace(/[!?।,.]/g, ""))));
  const size = 70;
  ctx.font = FONT(size);
  const words = l.text.split(/\s+/);
  const maxW = 930;
  const rows: string[][] = [[]];
  let cur = 0;
  for (const w of words) {
    const ww = ctx.measureText(w + " ").width;
    if (cur + ww > maxW && rows[rows.length - 1].length) {
      rows.push([]);
      cur = 0;
    }
    rows[rows.length - 1].push(w);
    cur += ww;
  }
  const a = smooth((t - (l.t0 - 0.05)) / 0.1) * (1 - smooth((t - (l.t0 + l.dur + 0.2)) / 0.25));
  const lh = size * 1.12;
  const baseY = 1760 - (rows.length - 1) * lh;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = "left";
  ctx.lineJoin = "round";
  const thought = l.style === "thought";
  rows.forEach((row, i) => {
    const total = row.reduce((s, w) => s + ctx.measureText(w + " ").width, 0) - ctx.measureText(" ").width;
    let x = 540 - total / 2;
    const y = baseY + i * lh;
    for (const w of row) {
      const clean = w.replace(/[!?।,.…()]/g, "");
      const key = kwWords.has(clean) || (l.kw ?? []).some((k) => k.includes(clean) && clean.length > 1);
      ctx.font = FONT(size);
      ctx.lineWidth = size * 0.2;
      ctx.strokeStyle = "#140a0a";
      ctx.strokeText(w, x, y);
      ctx.fillStyle = key ? "#ffe14a" : thought ? "#bff0ff" : "#ffffff";
      ctx.fillText(w, x, y);
      x += ctx.measureText(w + " ").width;
    }
  });
  ctx.restore();
}

// =====================================================================================
// CHARACTER SHEET
// =====================================================================================
export function renderSheet(ctx: Ctx, charId: string, t: number) {
  const def: CharDef = BY_ID[charId];
  ctx.save();
  STYLE.silCol = "#e3d3a8";
  const bands = ["#fff4d6", "#fdeccb"];
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = bands[i % 2];
    ctx.fillRect(0, i * 120, W, 120);
  }
  ctx.fillStyle = "#24140f";
  ctx.fillRect(0, 0, W, 250);
  outlinedText(ctx, "CHARACTER SHEET", 540, 70, 36, "#ffe14a", "#00000000", "center", 800, 0);
  outlinedText(ctx, `${def.bn}`, 540, 168, 112, "#ffffff", "#ff6a3c", "center", 800, 0.08);
  outlinedText(ctx, def.role, 540, 222, 36, "#ffd8b0", "#00000000", "center", 700, 0);
  // three views
  const views: [string, number, number, boolean][] = [["FRONT • সামনে", 0.02, 230, false], ["SIDE • পাশ", 0.95, 540, false], ["BACK • পেছন", 0, 850, true]];
  const sc = 0.74;
  const baseY = 1000;
  views.forEach(([label, turn, cx, back], i) => {
    const tl = makeTL(def, 5 + i, 0);
    tl.turn = [[0, turn]];
    tl.emo = [{ t: 0, e: "smile", k: 0.7 }];
    tl.noLag = true;
    prepare(tl, 2);
    const fr = evalActor(tl, t + i * 0.9);
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(sc, sc);
    ctx.translate(-0, -1400);
    ctx.fillStyle = "#e0c58e";
    ctx.beginPath();
    ctx.ellipse(0, 1403, 150, 20, 0, 0, TAU);
    ctx.fill();
    if (back) drawActorStatic(ctx, fr, true);
    else {
      drawActorShadow(ctx, fr, 0.0, 0.0);
      drawActor(ctx, fr);
    }
    ctx.restore();
    outlinedText(ctx, label, cx, baseY + 70, 36, "#24140f", "#ffffff", "center", 800, 0.18);
  });
  // face states (live: blink + lip-sync demo)
  const states: [string, string, ((F: Face) => void)?][] = [
    ["নিউট্রাল + লিপসিঙ্ক", "neutral"],
    ["আনন্দ", "joy"],
    ["রাগ", "angry"],
    ["শক", "shock"],
    ["দুঃখ", "worry", (F) => { F.tear = 0.9; F.baL = 1; F.baR = 1; F.smL = -0.7; F.smR = -0.7; F.mo = 0.05; }],
    ["ধূর্ত/সন্দেহ", "sly"],
  ];
  const toks = visemize("মামা ডিম কত করে", 1.8);
  states.forEach(([label, emo, fn], i) => {
    const cx = 220 + (i % 3) * 320;
    const cy = 1250 + Math.floor(i / 3) * 340;
    const F = emoTarget(emo, 1);
    if (fn) fn(F);
    const bl = ((t * 0.9 + i * 0.37) % 2.6) < 0.16 ? Math.sin((((t * 0.9 + i * 0.37) % 2.6) / 0.16) * Math.PI) : 0;
    const mouth = i === 0 ? mouthAt(toks, t % 2.4) : null;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.9, 0.9);
    ctx.fillStyle = "rgba(36,20,15,0.08)";
    ctx.beginPath();
    ell(ctx, 0, 12, 175, 190);
    ctx.fill();
    drawHead(ctx, def, { x: 0, y: 0, rot: Math.sin(t * 0.8 + i) * 0.03, turn: 0, pitch: 0, F, blink: bl, t: t + i, lag: [0, 0], back: false, mouth, amp: 0.9, chew: 0, seed: i });
    ctx.restore();
    outlinedText(ctx, label, cx, cy + 150, 32, "#24140f", "#ffffff", "center", 800, 0.18);
  });
  // palette
  const cols: [string, string][] = [["skin", def.c.skin], ["hair", def.c.hair], ["top", def.c.top], ["lower", def.c.lower], ["shoe", def.c.shoe], ["accent", def.c.top2]];
  cols.forEach(([n, c], i) => {
    const x = 100 + i * 150;
    cel(ctx, () => ctx.roundRect(x, 1812, 110, 54, 14), c, null, 0, 5);
    outlinedText(ctx, n, x + 55, 1900, 22, "#24140f", "#ffffff", "center", 800, 0.2);
  });
  ctx.restore();
  void lerp;
  void mixFace;
  void EV;
  void X1;
}
