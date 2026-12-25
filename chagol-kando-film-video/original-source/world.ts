// Living world pieces: sky, market set, crowd extras, animals, props. All pure functions of time.
import { Ctx, Env, MARKET_ENV, OUT, W, Cam, blob, box, celBox, clamp, fract, groundShadow, layer as baseLayer, lerp, limb, mix, motes, noise, poly, rnd, rrect, shade, lite, sstep, text } from "./core";
import { Face, makeFace } from "./face";
import { Held, HumanSpec, Pose, drawHuman, extraSpec, gait, idle, toLocal } from "./human";
import { drawGoat } from "./goat";
import { G_NEUTRAL } from "./face";

export const GROUND = 1560;
/** one wind per scene: blows toward +x. gusts rise and fall */
export const gust = (g: number) => clamp(0.5 + 0.32 * Math.sin(g * 0.9) + 0.18 * Math.sin(g * 2.3 + 1.3), 0, 1);

export function cloud(ctx: Ctx, x: number, y: number, s: number, col = "#ffffff") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, 7);
  ctx.arc(60, -22, 62, 0, 7);
  ctx.arc(128, 0, 48, 0, 7);
  ctx.rect(0, 0, 128, 48);
  ctx.fill();
  ctx.fillStyle = shade(col, 0.12);
  ctx.beginPath();
  ctx.rect(-40, 28, 220, 20);
  ctx.fill();
  ctx.restore();
}
export function birds(ctx: Ctx, g: number, y: number, seed: number, speed = 70, n = 5, col = "#2b2438") {
  ctx.strokeStyle = col;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const x = fract((g * speed + i * 80 + seed * 300) / 1500) * 1500 - 200;
    const yy = y + Math.sin(g * 0.8 + i * 1.7) * 18 + i * 22;
    const fl = Math.sin(g * 9 + i * 2) * 11;
    ctx.beginPath();
    ctx.moveTo(x - 20, yy - fl);
    ctx.quadraticCurveTo(x - 8, yy - 8, x, yy);
    ctx.quadraticCurveTo(x + 8, yy - 8, x + 20, yy - fl);
    ctx.stroke();
  }
}
export function skyBands(ctx: Ctx, g: number, bands: string[], sun?: [number, number, string]) {
  const h = 1100 / bands.length;
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(-300, -200 + i * h, W + 600, h + 2 + (i === bands.length - 1 ? 400 : 0) + 200 * (i === 0 ? 1 : 0));
  });
  if (sun) {
    blob(ctx, sun[0], sun[1], 90, 90, sun[2], null);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.arc(sun[0], sun[1], 130 + Math.sin(g * 1.2) * 4, 0, 7);
    ctx.fill();
  }
}
export function tree(ctx: Ctx, g: number, x: number, y: number, s: number, seed: number, ld: number, col = "#3f9b57") {
  const gs = gust(g);
  const sw = (Math.sin(g * 0.9 + seed) * 3 + gs * 7) * s;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  poly(ctx, [[-16, 0], [-10, -200], [10, -200], [16, 0]], "#7a5233", OUT, 5);
  for (let i = 0; i < 4; i++) {
    const bx = [-70, 60, -10, 20][i] + Math.sin(g * 1.4 + i * 1.3 + seed) * (3 + gs * 5) + sw / s;
    const by = [-250, -270, -340, -230][i] + Math.sin(g * 1.1 + i) * 2;
    const r = [70, 74, 78, 60][i];
    blob(ctx, bx, by, r, r * 0.85, col, OUT, 5);
    ctx.fillStyle = shade(col, 0.25);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(bx, by, r, r * 0.85, 0, 0, 7);
    ctx.clip();
    ctx.fillRect(bx + (ld > 0 ? r * 0.2 : -r), by - r, r * 0.8, r * 2);
    ctx.restore();
    blob(ctx, bx, by, r, r * 0.85, "rgba(0,0,0,0)", OUT, 5);
  }
  // falling leaves (drift with the wind, slower than stones)
  for (let i = 0; i < 3; i++) {
    const ph = fract(g * 0.18 + i * 0.33 + seed * 0.1);
    ctx.fillStyle = i % 2 ? "#e0a82e" : "#7bc46b";
    ctx.beginPath();
    ctx.ellipse(-60 + ph * 220 + Math.sin(ph * 14) * 18, -300 + ph * 330, 9, 5, ph * 9, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}
export function bunting(ctx: Ctx, g: number, x1: number, y1: number, x2: number, y2: number, seed: number, n = 9) {
  const gs = gust(g);
  ctx.strokeStyle = "#5a3a22";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2 + gs * 14, (y1 + y2) / 2 + 40, x2, y2);
  ctx.stroke();
  const cols = ["#e8453c", "#f6c342", "#3a9bd8", "#5aa469", "#c4476b"];
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const x = lerp(x1, x2, u) + gs * 14 * 2 * u * (1 - u) * 2;
    const y = lerp(y1, y2, u) + 40 * 2 * u * (1 - u);
    const fl = Math.sin(g * 4 + i * 0.9 + seed) * (6 + gs * 10) + gs * 8;
    poly(ctx, [[x - 14, y], [x + 14, y], [x + fl, y + 40]], cols[i % cols.length], OUT, 3);
  }
}
function stall(ctx: Ctx, g: number, x: number, y: number, w: number, c1: string, c2: string, seed: number, ld: number) {
  const gs = gust(g);
  limb(ctx, x + 6, y, x + 6, y - 300, 12, "#9b7442", ld, 3);
  limb(ctx, x + w - 6, y, x + w - 6, y - 300, 12, "#9b7442", ld, 3);
  // goods: crates + hay
  celBox(ctx, x + 12, y - 110, w - 24, 110, "#b98550", ld, 6, 5);
  for (let i = 0; i < 4; i++) {
    const bx = x + 28 + i * ((w - 90) / 3);
    blob(ctx, bx + 20, y - 130, 34, 26, ["#e0a82e", "#c9482f", "#6bb25a", "#e8d27a"][(i + seed) % 4], OUT, 4);
  }
  // awning with stripes + wind wave on the hem
  const n = 8;
  for (let i = 0; i < n; i++) {
    const x0 = x + (w * i) / n,
      x1 = x + (w * (i + 1)) / n;
    const wv0 = Math.sin(g * 2.2 + i * 0.7 + seed) * (3 + gs * 6);
    const wv1 = Math.sin(g * 2.2 + (i + 1) * 0.7 + seed) * (3 + gs * 6);
    poly(ctx, [[x0 + 4, y - 300], [x1 - 4, y - 300], [x1 + 8, y - 236 + wv1], [x0 - 8, y - 236 + wv0]], i % 2 ? c1 : c2, OUT, 4);
  }
  ctx.fillStyle = "rgba(60,30,90,0.18)";
  ctx.fillRect(x - 10, y - 236, w + 20, 6);
  // hanging bulb swinging
  const a = Math.sin(g * 1.7 + seed) * 0.12 + gs * 0.08;
  ctx.save();
  ctx.translate(x + w * 0.5, y - 236);
  ctx.rotate(a);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 44);
  ctx.stroke();
  blob(ctx, 0, 54, 10, 12, "#ffe58a", OUT, 3);
  ctx.restore();
}

export function cow(ctx: Ctx, g: number, x: number, y: number, s: number, flip: number, seed: number, env: Env) {
  const ld = env.ld * flip;
  const graze = sstep(Math.sin(g * 0.5 + seed * 3) * 3);
  groundShadow(ctx, x, y, 120 * s, 200 * s, env, 0, 0.28);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * s, s);
  const legs = [-80, -50, 60, 90];
  legs.forEach((lx, i) => {
    const sh = i % 2 ? 0 : Math.sin(g * 0.9 + seed) * 2;
    limb(ctx, lx, -120, lx + sh, -8, 26, i < 2 ? "#e8e2d6" : "#f3eee4", ld, 4);
    poly(ctx, [[lx + sh - 14, -12], [lx + sh + 14, -12], [lx + sh + 16, 2], [lx + sh - 16, 2]], "#3a2c3a", OUT, 3);
  });
  // tail swish
  ctx.save();
  ctx.translate(-118, -190);
  ctx.rotate(0.5 + Math.sin(g * 3 + seed) * 0.35);
  limb(ctx, 0, 0, -6, 70, 8, "#e8e2d6", ld, 3);
  blob(ctx, -6, 78, 10, 14, "#3a2c3a", OUT, 3);
  ctx.restore();
  const body = () => {
    ctx.beginPath();
    ctx.ellipse(0, -170, 125, 68, 0, 0, 7);
  };
  body();
  ctx.fillStyle = "#f3eee4";
  ctx.fill();
  ctx.save();
  body();
  ctx.clip();
  ctx.fillStyle = "#33283a";
  ctx.beginPath();
  ctx.ellipse(-50, -190, 40, 34, 0.3, 0, 7);
  ctx.ellipse(40, -150, 30, 36, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = shade("#f3eee4", 0.25);
  ctx.beginPath();
  ctx.ellipse(ld > 0 ? 90 : -90, -120, 150, 60, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  body();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  // head (lowers to graze)
  ctx.save();
  ctx.translate(122, -208 + graze * 60);
  ctx.rotate(graze * 0.5);
  const jaw = Math.sin(g * 6 + seed) * 3;
  poly(ctx, [[-10, -22], [-14, 0], [-4, 16], [44, 20 + jaw], [56, 6], [44, -22]], "#f3eee4", OUT, 5);
  blob(ctx, 46, 8 + jaw * 0.5, 20, 16, "#e7b8b0", OUT, 4);
  blob(ctx, 14, -6, 5, 6, OUT, null);
  blob(ctx, 20, -16, 9, 9, "#fff", OUT, 3);
  ctx.save();
  ctx.translate(-4, -22);
  ctx.rotate(-0.4 + Math.sin(g * 2.7 + seed) * 0.12);
  poly(ctx, [[0, 0], [-34, -10], [-30, 10]], "#33283a", OUT, 3);
  ctx.restore();
  poly(ctx, [[4, -24], [-2, -40], [12, -26]], "#f1e7c8", OUT, 3);
  ctx.restore();
  ctx.restore();
}

/** small background goat (tagless) — uses the real goat rig */
export function bgGoat(ctx: Ctx, g: number, x: number, y: number, s: number, flip: number, seed: number, env: Env) {
  const chew = noise(g * 0.3 + seed) > -0.2 ? 1 : 0;
  drawGoat(ctx, { x, y, s, flip, nod: 0.4 + Math.sin(g * 0.6 + seed) * 0.4, turn: 0.5 * flip, tail: Math.sin(g * 5 + seed) * 0.15 }, { ...G_NEUTRAL, chew, lid: 0.5, ear: Math.max(0, noise(g + seed * 4)) }, env, g + seed);
}

// ---------------------------------------------------------------- crowd
const crowdFaceCache = new Map<number, (t: number) => Face>();
const MOODS = ["polite:3", "joy:5", "shock:5", "think:5", "suspicion:5", "worry:4", "bored:4", "confused:5", "awe:4", "smirk:4", "disgust:3", "proud:3"];
export function crowdFace(seed: number, mood?: string) {
  const k = seed * 100 + (mood ? mood.length : 0);
  let f = crowdFaceCache.get(k);
  if (!f) {
    const kfs: [number, string, number?][] = [];
    let t = 0;
    for (let i = 0; i < 60; i++) {
      kfs.push([t, mood && i % 2 === 0 ? mood : MOODS[Math.floor(rnd(seed, i) * MOODS.length)], 0.35]);
      t += 2 + rnd(seed, i + 100) * 3;
    }
    f = makeFace(kfs, { seed });
    crowdFaceCache.set(k, f);
  }
  return f;
}
export interface ExtraOpt {
  seed: number;
  x: number;
  y: number;
  s?: number;
  mode?: "idle" | "walk" | "phone" | "gasp" | "laugh" | "calc" | "wave";
  dir?: number; // walk direction (+1 right, -1 left)
  speed?: number;
  range?: [number, number];
  lookAt?: number; // world x to look toward
  mood?: string;
  env?: Env;
  spec?: HumanSpec;
  held?: Held;
  turn?: number;
  face?: Face;
  tweak?: (p: Pose) => void;
}
export function extra(ctx: Ctx, g: number, o: ExtraOpt): Pose {
  const spec = o.spec ?? extraSpec(o.seed);
  const env = o.env ?? MARKET_ENV;
  const s = o.s ?? 0.6;
  let pose: Pose;
  let x = o.x;
  const mode = o.mode ?? "idle";
  const face = o.face ?? crowdFace(o.seed, o.mood)(g);
  if (mode === "walk") {
    const dir = o.dir ?? 1;
    const sp = o.speed ?? 80;
    const rg = o.range ?? [-200, W + 200];
    const span = rg[1] - rg[0];
    const dist = g * sp + o.seed * 130;
    x = dir > 0 ? rg[0] + (((o.x - rg[0] + dist) % span) + span) % span : rg[0] + (((o.x - rg[0] - dist) % span) + span) % span;
    pose = { x, y: o.y, s, flip: dir, ...gait(dist, "walk") } as Pose;
    pose.fA = pose.fA ?? undefined;
  } else {
    const dir = o.lookAt !== undefined ? (o.lookAt >= o.x ? 1 : -1) : rnd(o.seed, 2) > 0.5 ? 1 : -1;
    pose = { x, y: o.y, s, flip: dir, ...idle(g, o.seed), turn: o.turn ?? 0.35 } as Pose;
    pose.look = o.lookAt !== undefined ? 0.6 : 0;
    if (mode === "gasp") {
      const hp = toLocal(spec, pose, x + dir * 20 * s, o.y - 440 * s * spec.H);
      pose.A = { t: [hp[0] * 1, hp[1]], hand: "flat" };
      pose.B = { a: [0.5, 1.0], hand: "relax" };
    } else if (mode === "laugh") {
      pose.lean = -0.08 + Math.sin(g * 11 + o.seed) * 0.04;
      pose.hipDrop = 4 + Math.abs(Math.sin(g * 11 + o.seed)) * 5;
      pose.A = { a: [0.9, 1.5], hand: "relax" };
    } else if (mode === "phone") {
      pose.A = { a: [1.0, 1.9], hand: "grip" };
      pose.nod = 0.8;
      pose.tilt = 0.1;
      pose.lean = 0.06;
    } else if (mode === "calc") {
      pose.A = { a: [0.8, 1.9], hand: "grip" };
      pose.B = { a: [0.9, 1.7], hand: "point" };
    } else if (mode === "wave") {
      pose.A = { a: [2.6 + Math.sin(g * 9) * 0.25, 0.5 + Math.sin(g * 9) * 0.3], hand: "open" };
    }
  }
  if (o.tweak) o.tweak(pose);
  drawHuman(ctx, spec, pose, face, env, g, o.held);
  return pose;
}

// ---------------------------------------------------------------- the market set
export interface MarketOpt {
  g: number;
  cam: Cam;
  action: () => void;
  front?: () => void;
  crowd?: number; // extra scale of crowd density
  reactAt?: number; // world x people look toward
  mood?: string;
  tile?: boolean;
}
export function market(ctx: Ctx, o: MarketOpt) {
  const { g, cam } = o;
  const env = MARKET_ENV;
  const layer = (c: Ctx, cm: Cam, par: number, fn: () => void) => {
    if (!o.tile) return baseLayer(c, cm, par, fn);
    const b = Math.floor((cm.x * par) / W);
    for (let k = b - 1; k <= b + 1; k++) {
      c.save();
      c.translate(k * W, 0);
      baseLayer(c, cm, par, fn);
      c.restore();
    }
  };
  // SKY (slowest)
  layer(ctx, cam, 0.05, () => {
    skyBands(ctx, g, ["#6cc3f5", "#8ed3fa", "#b7e4fb", "#ffeec4"], [170, 250, "#fff3b0"]);
    for (let i = 0; i < 4; i++) cloud(ctx, ((g * (8 + i * 3) + i * 380) % 1700) - 300, 150 + i * 120 + (i % 2) * 30, 0.9 + i * 0.12);
    birds(ctx, g, 360, 1, 90, 5);
  });
  // FAR trees / buildings
  layer(ctx, cam, 0.25, () => {
    for (let i = 0; i < 5; i++) {
      const bx = -100 + i * 260;
      box(ctx, bx, 700 + (i % 2) * 40, 200, 300, ["#c9a58a", "#d8b48c", "#b99a85"][i % 3], 4, "#6b5a68", 4);
      ctx.fillStyle = "#6b5a68";
      for (let k = 0; k < 3; k++) ctx.fillRect(bx + 24 + k * 56, 740 + (i % 2) * 40, 30, 40);
    }
    tree(ctx, g, 120, 1040, 0.8, 1, env.ld, "#5fae78");
    tree(ctx, g, 520, 1050, 0.7, 2, env.ld, "#4f9f6a");
    tree(ctx, g, 940, 1040, 0.85, 3, env.ld, "#5fae78");
    ctx.fillStyle = "#d2b888";
    ctx.fillRect(-300, 1000, W + 600, 700);
    ctx.fillStyle = "#c4a678";
    ctx.fillRect(-300, 1000, W + 600, 26);
  });
  // BACK stalls + back crowd + animals
  layer(ctx, cam, 0.55, () => {
    ctx.fillStyle = "#dcc08c";
    ctx.fillRect(-300, 1180, W + 600, 700);
    stall(ctx, g, -40, 1300, 330, "#e8453c", "#fff3d6", 1, env.ld);
    stall(ctx, g, 760, 1300, 360, "#3a9bd8", "#fff3d6", 2, env.ld);
    bunting(ctx, g, -40, 880, 1140, 900, 1, 12);
    for (let i = 0; i < 3; i++) cow(ctx, g, 400 + i * 150, 1330 - (i % 2) * 18, 0.6, i % 2 ? -1 : 1, i + 1, env);
    bgGoat(ctx, g, 330, 1350, 0.42, 1, 4, env);
    bgGoat(ctx, g, 680, 1352, 0.4, -1, 5, env);
    const nCrowd = Math.round(5 * (o.crowd ?? 1));
    for (let i = 0; i < nCrowd; i++) {
      extra(ctx, g, { seed: 20 + i, x: 100 + i * 190, y: 1350 + (i % 3) * 12, s: 0.5, mode: i % 2 ? "walk" : "idle", dir: i % 4 === 1 ? -1 : 1, speed: 40 + i * 11, range: [-200, W + 200], lookAt: o.reactAt, mood: o.mood });
    }
  });
  // GROUND
  layer(ctx, cam, 0.9, () => {
    ctx.fillStyle = "#e6c283";
    ctx.fillRect(-400, 1440, W + 800, 900);
    ctx.fillStyle = "#d8b06e";
    ctx.fillRect(-400, 1440, W + 800, 30);
    ctx.strokeStyle = "#cfa664";
    ctx.lineWidth = 6;
    for (let i = 0; i < 9; i++) {
      const x = -300 + i * 220;
      ctx.beginPath();
      ctx.moveTo(x, 1560 + (i % 3) * 90);
      ctx.lineTo(x + 70, 1560 + (i % 3) * 90);
      ctx.stroke();
    }
  });
  // ACTION layer
  o.action();
  // dust drifting with the wind
  motes(ctx, g, -100, W + 100, 1100, 1700, 26, 5, 6 + gust(g) * 12, "rgba(255,236,190,0.5)", 7);
  // FOREGROUND — passes fastest
  layer(ctx, cam, 1.45, () => {
    limb(ctx, 60, 300, 60, 2100, 22, "#a07a46", env.ld, 4);
    bunting(ctx, g, 60, 330, 1300, 270, 3, 8);
    if (o.front) o.front();
  });
}

// ---------------------------------------------------------------- props
export function phone(ctx: Ctx, w = 56, h = 104, glow = "#cfe8ff", back = false, lines = true, g = 0) {
  ctx.save();
  ctx.translate(0, -h * 0.35);
  rrect(ctx, -w / 2, -h / 2, w, h, 10);
  ctx.fillStyle = back ? "#2a2a38" : "#16141f";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  if (back) {
    blob(ctx, -w * 0.2, -h * 0.34, 9, 9, "#0b0a12", "#6a6a80", 3);
    blob(ctx, -w * 0.2, -h * 0.34, 3, 3, "#7ab8ff", null);
  } else {
    rrect(ctx, -w / 2 + 5, -h / 2 + 8, w - 10, h - 16, 6);
    ctx.fillStyle = glow;
    ctx.fill();
    if (lines) {
      ctx.fillStyle = "rgba(40,50,90,0.35)";
      for (let i = 0; i < 4; i++) ctx.fillRect(-w / 2 + 11, -h / 2 + 18 + i * 17 + ((g * 20) % 17), w - 22, 6);
    }
  }
  ctx.restore();
}
export function ceilingFan(ctx: Ctx, g: number, x: number, y: number, s: number, speed = 9) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -200);
  ctx.lineTo(0, 0);
  ctx.stroke();
  const wob = Math.sin(g * 3) * 0.02;
  const a = g * speed;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate(wob);
    ctx.scale(1, 0.16);
    ctx.rotate(a + (i * Math.PI * 2) / 3);
    ctx.globalAlpha = 0.9;
    rrect(ctx, 14, -16, 170, 32, 14);
    ctx.fillStyle = "#e9e4d8";
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(0, 0, 190, 34, 0, 0, 7);
  ctx.fill();
  ctx.globalAlpha = 1;
  blob(ctx, 0, 0, 28, 14, "#7a6a8a", OUT, 5);
  ctx.restore();
}
export function wallClock(ctx: Ctx, g: number, x: number, y: number, r: number) {
  blob(ctx, x, y, r, r, "#fffaf0", OUT, 6);
  ctx.strokeStyle = OUT;
  ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(a) * r * 0.84, y - Math.cos(a) * r * 0.84);
    ctx.lineTo(x + Math.sin(a) * r * 0.94, y - Math.cos(a) * r * 0.94);
    ctx.stroke();
  }
  const sec = Math.floor(g) % 60 + Math.min(1, fract(g) * 8) * 0; // ticks
  const sa = (sec * Math.PI) / 30 + Math.sin(fract(g) * 20) * 0.01 * (1 - fract(g));
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(g * 0.01 + 1) * r * 0.45, y - Math.cos(g * 0.01 + 1) * r * 0.45);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#c92b36";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(sa) * r * 0.8, y - Math.cos(sa) * r * 0.8);
  ctx.stroke();
}
export function steam(ctx: Ctx, g: number, x: number, y: number, n = 3, wind = 1, s = 1) {
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 6 * s;
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const ph = fract(g * 0.7 + i / n);
    const yy = y - ph * 90 * s;
    ctx.globalAlpha = 1 - ph;
    ctx.beginPath();
    ctx.moveTo(x + (i - 1) * 12 * s + wind * ph * 30, yy);
    ctx.quadraticCurveTo(x + (i - 1) * 12 * s + 10 * s + wind * ph * 30, yy - 18 * s, x + (i - 1) * 12 * s + wind * ph * 30, yy - 36 * s);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
export function bubble(ctx: Ctx, x: number, y: number, s: string, w = 360, col = "#ffffff", tc = "#1c1428", size = 34, a = 1) {
  ctx.save();
  ctx.globalAlpha = a;
  box(ctx, x - w / 2, y - 40, w, 80, col, 28, OUT, 5);
  text(ctx, s, x, y, size, tc, { stroke: "", weight: 700 });
  ctx.restore();
}
export { box, mix, lite, W as WIDTH };
