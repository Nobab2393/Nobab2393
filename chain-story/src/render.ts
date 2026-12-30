import { Ctx, TAU, V2, clamp, lerp, ramp, smooth, easeOutBack, pulse, hash, sat, noise } from "./util";
import { drawHero, shadowSegments, solveRig, Pose, DrawEnv } from "./hero";
import { drawRoomBack, drawDoorSlab, drawFly, drawForeground, G, DOOR } from "./room";
import { frameAt, gradeAt, LIGHT_N, LINES, CUES, HEART_T, CTA_TEXT, FrameState } from "./story";
import { lipAt, subtitleAt } from "./lipsync";
import { Face } from "./face";

export const W = 1080;
export const H = 1920;
export const FONT = '"Noto Sans Bengali","Hind Siliguri","Kalpurush","Noto Sans","Segoe UI","Noto Emoji",sans-serif';

export interface LayerCanvas {
  width: number;
  height: number;
  getContext(id: "2d"): Ctx | null;
}

/** Mouth = acting + real syllables from the active line */
export function composeFace(f: Face, t: number): Face {
  const vis = lipAt(LINES, t);
  const o = { ...f };
  if (vis.speaking) {
    o.op = clamp(f.op * 0.35 + vis.open, 0, 1);
    o.wd = clamp(f.wd * 0.5 + vis.wide * 0.9, -1, 1);
    o.te = Math.max(f.te * 0.8, 0.55 * vis.open);
  }
  return o;
}

export function applyCamera(ctx: Ctx, cam: { cx: number; cy: number; z: number; sx: number; sy: number }) {
  ctx.translate(540 + cam.sx, 960 + cam.sy);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.cx, -cam.cy);
}

/* ---------------- floor shadows (one light, projected, animated by pose) --------------- */
export function drawCastShadow(ctx: Ctx, layer: LayerCanvas, pose: Pose, cam: FrameState["cam"], scale: number) {
  const sc = layer.getContext("2d");
  if (!sc) return;
  sc.setTransform(1, 0, 0, 1, 0, 0);
  sc.clearRect(0, 0, layer.width, layer.height);
  sc.setTransform(scale, 0, 0, scale, 0, 0);
  applyCamera(sc, cam);
  // flatten onto the floor plane
  sc.translate(0, G);
  sc.scale(1, 0.2);
  sc.translate(0, -G);
  const k = 0.5 * (-LIGHT_N[0] / -LIGHT_N[1]); // slope of the shadow along +x
  const proj = (p: V2): V2 => {
    const h = Math.max(0, G - p[1]);
    return [p[0] + h * k, G + 10 + h * 0.18];
  };
  sc.strokeStyle = "#20244a";
  sc.fillStyle = "#20244a";
  sc.lineCap = "round";
  for (const seg of shadowSegments(pose)) {
    const a = proj(seg.a);
    const b = proj(seg.b);
    sc.lineWidth = seg.w;
    sc.beginPath();
    sc.moveTo(a[0], a[1]);
    sc.lineTo(b[0], b[1]);
    sc.stroke();
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.24;
  ctx.drawImage(layer as unknown as CanvasImageSource, 0, 0);
  ctx.restore();
}

function contactShadows(ctx: Ctx, pose: Pose) {
  const r = solveRig(pose);
  for (const [lg, spec] of [[r.legA, pose.legA], [r.legB, pose.legB]] as const) {
    const plant = spec.plant ?? 1;
    const lift = Math.max(0, G - 26 - lg.a[1]);
    const a = plant * clamp(1 - lift / 90, 0.15, 1);
    ctx.beginPath();
    ctx.ellipse(lg.a[0] + pose.dir * 14, G + 5, 56 * (0.6 + 0.4 * a), 12 * (0.6 + 0.4 * a), 0, 0, TAU);
    ctx.fillStyle = `rgba(28,24,64,${0.42 * a})`;
    ctx.fill();
  }
}

function puff(ctx: Ctx, x: number, y: number, age: number, life: number, size: number) {
  if (age < 0 || age > life) return;
  const u = age / life;
  ctx.globalAlpha = 0.5 * (1 - u);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + (i - 1) * size * 0.6 * u * 1.4, y - u * size * (0.5 + i * 0.2), size * (0.35 + 0.65 * u) * (1 - i * 0.12), 0, TAU);
    ctx.fillStyle = "#f3ead6";
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function star(ctx: Ctx, x: number, y: number, R: number, rot: number, spikes = 9) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = rot + (i / (spikes * 2)) * TAU;
    const r = i % 2 ? R * 0.55 : R;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

/* ------------------------------------------------------------------------- */
export interface RenderOpts {
  width: number; // canvas pixel width
  layer: LayerCanvas;
  showUi?: boolean;
}

export function renderFilm(ctx: Ctx, t: number, o: RenderOpts) {
  // film is cut on ones at 24 fps (cel timing)
  const tt = Math.floor(t * 24 + 1e-6) / 24;
  const fs = frameAt(tt);
  const scale = o.width / W;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = "#14101c";
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  applyCamera(ctx, fs.cam);
  const vx0 = fs.cam.cx - 540 / fs.cam.z;
  const vx1 = fs.cam.cx + 540 / fs.cam.z;
  drawRoomBack(ctx, fs.room, vx0, vx1);

  // shadows
  drawCastShadow(ctx, o.layer, fs.pose, fs.cam, scale);
  contactShadows(ctx, fs.pose);
  // dust puffs from hurried footsteps
  for (const c of CUES) {
    if (c.type === "step" && tt >= c.t && tt < c.t + 0.5 && c.v !== 9) puff(ctx, (c.x ?? 0) + 10, G - 4, tt - c.t, 0.5, 34);
  }
  puff(ctx, DOOR.hinge + 40, DOOR.top + 10, tt - 11.36, 0.7, 60);
  puff(ctx, DOOR.hinge + 20, DOOR.top + 140, tt - 11.38, 0.6, 46);

  // hero
  const env: DrawEnv = { L: LIGHT_N, time: tt, hairLag: fs.hairLag, windX: fs.windX };
  drawHero(ctx, fs.pose, composeFace(fs.face, tt), env);

  drawDoorSlab(ctx, fs.room);
  drawFly(ctx, fs.room);

  // impact star on the zip (pain frame)
  {
    const age = tt - 15.3;
    if (age >= 0 && age < 0.6) {
      const z = solveRig(fs.pose);
      void z;
      const wx = fs.pose.x - fs.pose.dir * 4;
      const wy = G - fs.pose.hy - 4;
      const R = 78 * easeOutBack(Math.min(1, age / 0.12)) * (1 - smooth((age - 0.35) / 0.25));
      star(ctx, wx, wy, R, age * 0.8);
      ctx.fillStyle = "#ffe14d";
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#170f1f";
      ctx.lineJoin = "round";
      ctx.stroke();
      star(ctx, wx, wy, R * 0.55, age * 0.8 + 0.3, 9);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
  }
  drawForeground(ctx, fs.room, fs.cam, sat((1000 - fs.cam.cx) / 500) * (tt < 11 ? 1 : 0.5));
  ctx.restore();

  // ---------------- screen space ----------------
  const g = gradeAt(tt);
  if (g.gray > 0.005) {
    ctx.globalCompositeOperation = "saturation";
    ctx.fillStyle = `rgba(128,128,128,${g.gray})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
  }
  if (g.cool > 0.005) {
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = `rgba(150,178,225,${g.cool * 1.6})`;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
  }
  // vignette
  {
    let beat = 0;
    for (const h of HEART_T) if (tt >= h && tt < h + 0.4 && h > 16.5) beat = Math.max(beat, Math.sin(((tt - h) / 0.4) * Math.PI)) * 0.12;
    const gr = ctx.createRadialGradient(540, 960, 520, 540, 960, 1250);
    gr.addColorStop(0, "rgba(10,8,25,0)");
    gr.addColorStop(1, `rgba(${beat > 0 ? "70,6,20" : "10,8,25"},${g.vig + beat})`);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  }
  // whip-cut streaks + flash at the twist
  if (tt >= 10.9 && tt < 11.18) {
    const a = 1 - Math.abs(tt - 11.0) / 0.2;
    ctx.fillStyle = `rgba(255,255,255,${0.5 * Math.max(0, a)})`;
    for (let i = 0; i < 18; i++) {
      const y = hash(i * 3.1) * H;
      ctx.fillRect(0, y, W, 4 + hash(i) * 22);
    }
  }
  if (g.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${g.flash * 0.9})`;
    ctx.fillRect(0, 0, W, H);
  }
  // radial speed lines on the freeze impact
  if (tt >= 15.3 && tt < 15.75) {
    const a = 1 - (tt - 15.3) / 0.45;
    ctx.fillStyle = `rgba(255,255,255,${0.7 * a})`;
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * TAU + hash(i) * 0.1;
      const r0 = 430 + hash(i * 2) * 120;
      ctx.beginPath();
      ctx.moveTo(540 + Math.cos(ang - 0.02) * r0, 900 + Math.sin(ang - 0.02) * r0);
      ctx.lineTo(540 + Math.cos(ang + 0.02) * r0, 900 + Math.sin(ang + 0.02) * r0);
      ctx.lineTo(540 + Math.cos(ang) * 1500, 900 + Math.sin(ang) * 1500);
      ctx.closePath();
      ctx.fill();
    }
  }
  // comic SFX text: Zzzzzt—CLACK!
  if (tt >= 14.97 && tt < 15.95) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    if (tt < 15.32) {
      const u = (tt - 14.97) / 0.35;
      ctx.translate(540 + Math.sin(tt * 90) * 5, 470);
      ctx.rotate(-0.07);
      ctx.scale(0.6 + u * 0.7, 0.6 + u * 0.7);
      ctx.font = '900 130px "Arial Black","Noto Sans",Impact,sans-serif';
      const txt = "ZZZZZT—".slice(0, 3 + Math.floor(u * 5));
      ctx.lineWidth = 22;
      ctx.strokeStyle = "#170f1f";
      ctx.strokeText(txt, 0, 0);
      ctx.fillStyle = "#fff3a0";
      ctx.fillText(txt, 0, 0);
    } else {
      const u = (tt - 15.32) / 0.2;
      ctx.translate(540, 470);
      ctx.rotate(-0.07);
      const s = easeOutBack(Math.min(1, u)) * 1.35;
      ctx.scale(s, s);
      ctx.font = '900 170px "Arial Black","Noto Sans",Impact,sans-serif';
      ctx.lineWidth = 26;
      ctx.strokeStyle = "#170f1f";
      ctx.strokeText("CLACK!", 0, 0);
      ctx.fillStyle = "#ff4b4b";
      ctx.fillText("CLACK!", 0, 0);
    }
    ctx.restore();
  }

  // CTA
  if (tt >= 27.9) drawCTA(ctx, tt);
  // subtitles (bold white, dark outline, key words yellow)
  drawSubtitle(ctx, tt);
}

function drawCTA(ctx: Ctx, t: number) {
  const u = easeOutBack(ramp(t, 27.9, 28.3));
  ctx.save();
  ctx.translate(540, 285 + Math.sin(t * 3) * 4);
  ctx.scale(u, u);
  ctx.beginPath();
  const w = 980;
  const h = 250;
  const r = 36;
  ctx.moveTo(-w / 2 + r, -h / 2);
  ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r);
  ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r);
  ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r);
  ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r);
  ctx.closePath();
  ctx.fillStyle = "rgba(20,12,32,0.88)";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#ffe14d";
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 50px ${FONT}`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("সত্যি করে বলো, কার কার সাথে", 0, -72);
  ctx.fillText("এই দুর্ঘটনা ঘটছে?", 0, -14);
  ctx.fillStyle = "#ffe14d";
  ctx.font = `900 54px ${FONT}`;
  ctx.fillText("কমেন্টে দেখা হোক ভুক্তভোগীদের!", 0, 56);
  ctx.font = `64px ${FONT}`;
  ctx.fillText("💀", -60, 108 + Math.sin(t * 6) * 3);
  ctx.fillText("👇", 60, 108 + Math.abs(Math.sin(t * 6)) * 12);
  ctx.restore();
  void CTA_TEXT;
}

const strip = (s: string) => s.replace(/[,।?!…\.\-—"“”]/g, "");
function drawSubtitle(ctx: Ctx, t: number) {
  const sub = subtitleAt(LINES, t);
  if (!sub) return;
  const keys = sub.keys.map(strip);
  ctx.save();
  ctx.font = `900 68px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const words = sub.text.split(" ");
  const space = ctx.measureText(" ").width;
  const lines: { w: string; width: number; key: boolean }[][] = [[]];
  let cw = 0;
  for (const w of words) {
    const width = ctx.measureText(w).width;
    if (cw + width > 940 && lines[lines.length - 1].length) {
      lines.push([]);
      cw = 0;
    }
    lines[lines.length - 1].push({ w, width, key: keys.includes(strip(w)) });
    cw += width + space;
  }
  const lh = 88;
  const y0 = 1650 - ((lines.length - 1) * lh) / 2;
  const fadeIn = smooth(ramp(t, sub.line.chunks[0].t - 0.05, sub.line.chunks[0].t + 0.06));
  ctx.globalAlpha = fadeIn || 1;
  lines.forEach((ln, i) => {
    const total = ln.reduce((s, x) => s + x.width, 0) + space * (ln.length - 1);
    let x = 540 - total / 2;
    const y = y0 + i * lh;
    for (const wd of ln) {
      ctx.lineJoin = "round";
      ctx.lineWidth = 18;
      ctx.strokeStyle = "#120a1c";
      ctx.strokeText(wd.w, x, y);
      ctx.fillStyle = wd.key ? "#ffe14d" : "#ffffff";
      ctx.fillText(wd.w, x, y);
      x += wd.width + space;
    }
  });
  ctx.restore();
}

export { lerp, pulse, noise };
