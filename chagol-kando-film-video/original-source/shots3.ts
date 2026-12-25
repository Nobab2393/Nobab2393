// Fall-out shots: nation shock, TV goat, album, Ifat breaks down, nameplate, corridor, investigation, headlines, dark room.
import { Ctx, W, H, Cam, OUT, blob, box, celBox, clamp, easeOut, fract, grade, kf, limb, lerp, noise, poly, ramp, rrect, shade, spring, sstep, text, motes, rnd, groundShadow } from "./core";
import { IFAT, MOTIUR, KAKU, PASSENGER, DADI, KID_IFAT, COLLEAGUE, OFFICER, LADY, CONDUCTOR, Held, Pose, drawHuman, idle, toLocal, gait } from "./human";
import { drawGoat } from "./goat";
import { ceilingFan, wallClock, steam, phone, extra, GROUND, gust, market, crowdFace } from "./world";
import { E, IN, D2, Shot, withCam, panel, ifatFace, motiurFace, goatFace, V4, V5, bn, mixPose } from "./common";
import { TL } from "./script";
import { makeFace, G_NEUTRAL } from "./face";
import { officeBack } from "./shots2";
import { shadesAt } from "./shots1";

const hairD = (g: number, k = 1): [number, number] => [(Math.sin(g * 2.1) * 2 + 3) * k, Math.sin(g * 3.1) * 2 * k];
const seat = (g: number, seed: number, drop = 78): Partial<Pose> => ({ ...idle(g, seed), hipDrop: drop, fA: { x: 40, lift: 0 }, fB: { x: 40, lift: 0 }, turn: 0 });

// ------------------------------------------------------------------ R3: the whole nation freezes
export const shotNation: Shot = (ctx, t, g) => {
  const tf = TL.r3[0] + 0.2,
    rel = TL.r3[0] + 1.9;
  const wt = g < tf ? g : g < rel ? tf + Math.sin(g * 2.5) * 0.015 : tf + (g - rel);
  ctx.fillStyle = "#101826";
  ctx.fillRect(0, 0, W, H);
  const PH = 590;
  // 1 — chai shop: cup frozen half-way to the mouth
  panel(ctx, 40, 40, 1000, PH, () => {
    ctx.fillStyle = "#f4d9a0";
    ctx.fillRect(0, 0, 1000, PH);
    ctx.fillStyle = "#b98550";
    ctx.fillRect(0, 430, 1000, 200);
    ceilingFan(ctx, wt, 760, 30, 0.6, 12);
    const kp: Pose = { x: 400, y: 640, s: 1.35, flip: 1, ...seat(wt, 17, 0), turn: 0.2, hipDrop: 0 } as Pose;
    kp.A = { t: toLocal(KAKU, kp, 330, 360 + 330 * 0 + 0), hand: "grip" };
    kp.A = { a: [1.7, 1.4], hand: "grip" };
    kp.B = { a: [0.7, 1.6], hand: "grip" };
    kp.nod = -0.3;
    const sk = drawHuman(ctx, KAKU, kp, makeFace([[0, "bored:3"], [TL.r3[0], "shock:9", 0.2], [rel + 0.6, "worry:6+shock:3", 0.5]], { seed: 17 })(g), E, wt, {
      A: (c) => {
        box(c, -20, -42, 40, 46, "#fff", 8, OUT, 4);
        steam(c, wt, 0, -50, 2, 1, 0.6);
      },
    });
    void sk;
    box(ctx, 640, 440, 190, 90, "#16141f", 14, OUT, 5);
    box(ctx, 650, 450, 170, 70, "#cfe8ff", 8, OUT, 3);
    text(ctx, "ও আমার ছেলে না!", 735, 487, 22, "#c0182a", { stroke: "", weight: 800 });
    if (g > rel + 0.2) ctx.globalAlpha = 1;
  });
  // 2 — bus: everyone leaning into phones, grips frozen mid-swing
  panel(ctx, 40, 40 + PH + 20, 1000, PH, () => {
    ctx.fillStyle = "#cfe6f0";
    ctx.fillRect(0, 0, 1000, PH);
    ctx.fillStyle = "#8ed3fa";
    ctx.fillRect(0, 40, 1000, 200);
    ctx.fillStyle = "#6b7a8a";
    ctx.fillRect(0, 470, 1000, 200);
    for (let i = 0; i < 4; i++) {
      const a = 0.25 + Math.sin(wt * 5 + i) * 0.05;
      ctx.save();
      ctx.translate(100 + i * 260, 20);
      ctx.rotate(a);
      limb(ctx, 0, 0, 0, 120, 6, "#555", 1, 3);
      ctx.restore();
    }
    [[160, PASSENGER, 52], [450, LADY, 54], [730, CONDUCTOR, 20]].forEach(([x, sp, sd], i) => {
      extra(ctx, wt, { seed: sd as number, spec: sp as typeof PASSENGER, x: x as number, y: 600, s: 1.05, mode: "phone", lookAt: (x as number) + 30, face: makeFace([[0, "bored:3"], [TL.r3[0], i === 1 ? "awe:9" : "shock:8", 0.2]], { seed: sd as number })(g) });
    });
    text(ctx, "👀 📱", 500, 70, 54, "#fff", { stroke: OUT });
  });
  // 3 — dadi: the paan slips from her fingers once time restarts
  panel(ctx, 40, 40 + (PH + 20) * 2, 1000, PH, () => {
    ctx.fillStyle = "#e6c6e8";
    ctx.fillRect(0, 0, 1000, PH);
    ctx.fillStyle = "#a07a58";
    ctx.fillRect(0, 470, 1000, 200);
    // TV flicker on the left
    box(ctx, 40, 150, 230, 190, "#2a2a38", 14, OUT, 6);
    box(ctx, 56, 166, 198, 150, "#8fc6ff", 6, OUT, 3);
    ctx.fillStyle = `rgba(255,255,255,${0.15 + 0.1 * Math.sin(g * 40)})`;
    ctx.fillRect(56, 166, 198, 150);
    text(ctx, "ব্রেকিং", 155, 240, 34, "#c0182a", { stroke: "", weight: 800 });
    const dp: Pose = { x: 560, y: 600, s: 1.3, flip: -1, ...seat(wt, 29, 70), turn: 0.3 } as Pose;
    const hold = g < rel;
    dp.A = hold ? { a: [2.0, 1.9], hand: "grip" } : { a: [0.9, 1.0], hand: "open" };
    dp.B = { a: [0.4, 0.9], hand: "relax" };
    dp.nod = -0.2;
    const sk = drawHuman(ctx, DADI, dp, makeFace([[0, "bored:3"], [TL.r3[0] + 0.05, "shock:10", 0.2]], { seed: 29 })(g), E, wt);
    // falling paan with gravity, bounce, spin
    if (g >= rel) {
      const d = g - rel;
      const y0 = sk.handA[1] - 90;
      let y = y0 + 0.5 * 2200 * d * d;
      const floor = 520;
      let vy = 2200 * d;
      let n = 0;
      let dd = d;
      if (y > floor) {
        const tHit = Math.sqrt((2 * (floor - y0)) / 2200);
        dd = d - tHit;
        vy = 2200 * tHit * 0.38;
        y = floor - Math.max(0, vy * dd - 0.5 * 2200 * dd * dd);
        n = 1;
      }
      ctx.save();
      ctx.translate(sk.handA[0] - 10, y);
      ctx.rotate(d * 8 * (n ? 0.3 : 1));
      poly(ctx, [[-16, 10], [0, -16], [16, 10]], "#4f9f4a", OUT, 4);
      ctx.restore();
    } else {
      poly(ctx, [[sk.handA[0] - 26, sk.handA[1] - 70], [sk.handA[0] - 10, sk.handA[1] - 96], [sk.handA[0] + 6, sk.handA[1] - 70]], "#4f9f4a", OUT, 4);
    }
  });
  // hold-frame "pause" vignette
  if (g < rel) {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(0, 0, W, H);
  }
};

// ------------------------------------------------------------------ R3b: the goat on the TV (shock)
export const shotTvGoat: Shot = (ctx, t, g) => {
  const z = 1 + 0.2 * sstep(t / 2.0);
  ctx.fillStyle = "#3a2f58";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#4a3f6a";
  for (let i = 0; i < 6; i++) ctx.fillRect(i * 200, 0, 90, H);
  ctx.save();
  ctx.translate(W / 2, 900);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -900);
  // old TV
  limb(ctx, 400, 330, 480, 160, 8, "#222", 1, 3);
  limb(ctx, 680, 330, 600, 150, 8, "#222", 1, 3);
  box(ctx, 80, 330, 920, 1060, "#6b4a2e", 70, OUT, 10);
  box(ctx, 130, 390, 820, 880, "#10151f", 60, OUT, 8);
  ctx.save();
  rrect(ctx, 150, 410, 780, 840, 50);
  ctx.clip();
  // live market feed: sky + ground + a goat that stops chewing and turns to camera
  ctx.fillStyle = "#8ed3fa";
  ctx.fillRect(150, 410, 780, 500);
  ctx.fillStyle = "#e6c283";
  ctx.fillRect(150, 900, 780, 400);
  tvTree(ctx, g, 260, 900);
  const r0 = TL.r3b[0];
  const shock = sstep((g - r0 - 0.4) / 0.5);
  const turn = 1 - sstep((g - r0 - 0.35) / 0.9);
  drawGoat(ctx, { x: 640, y: 1230, s: 1.25, flip: -1, tag: true, turn: turn * -0.7, nod: 0.5 * (1 - shock), swing: spring((tt) => Math.sin(tt * 3) * 0.1, g, 3, 0.2), noShadow: false }, goatFace(g), E, g);
  // scanlines + flicker + vignette
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  for (let y = 410; y < 1250; y += 8) ctx.fillRect(150, y + ((g * 40) % 8), 780, 3);
  ctx.fillStyle = `rgba(255,255,255,${0.04 + 0.04 * Math.sin(g * 33)})`;
  ctx.fillRect(150, 410, 780, 840);
  box(ctx, 190, 440, 150, 56, "#c0182a", 10, OUT, 4);
  text(ctx, "● LIVE", 265, 468, 30, "#fff", { stroke: "", weight: 800 });
  ctx.restore();
  rrect(ctx, 150, 410, 780, 840, 50);
  ctx.lineWidth = 12;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  blob(ctx, 880, 1330, 14, 14, "#e8453c", OUT, 3);
  ctx.restore();
  void t;
};
function tvTree(ctx: Ctx, g: number, x: number, y: number) {
  limb(ctx, x, y, x, y - 240, 20, "#7a5233", 1, 4);
  for (let i = 0; i < 3; i++) blob(ctx, x - 40 + i * 40 + Math.sin(g + i) * 4, y - 270 + (i % 2) * 20, 64, 54, "#4f9f6a", OUT, 5);
}

// ------------------------------------------------------------------ ALBUM
export const shotAlbum: Shot = (ctx, t, g) => {
  const A0 = TL.album[0];
  ctx.fillStyle = "#6b4a2e";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#7b5636";
  for (let i = 0; i < 9; i++) ctx.fillRect(0, i * 230, W, 6);
  const zoomK = sstep((t - 2.7) / 1.1);
  ctx.save();
  ctx.translate(W / 2, 900);
  ctx.scale(1 + zoomK * 1.35, 1 + zoomK * 1.35);
  ctx.translate(-W / 2 - zoomK * 120, -900 + zoomK * 80);
  // open album
  box(ctx, 40, 380, 1000, 1040, "#3b2a5a", 30, OUT, 10);
  box(ctx, 70, 410, 470, 980, "#f6ecd6", 14, OUT, 6);
  box(ctx, 540, 410, 470, 980, "#f6ecd6", 14, OUT, 6);
  ctx.fillStyle = "rgba(60,30,90,0.16)";
  ctx.fillRect(500, 410, 40, 980);
  // static left page photo (baby)
  photo(ctx, 110, 520, 390, 320, g, false);
  text(ctx, "স্মৃতি 💛", 300, 940, 44, "#7a5a3a", { stroke: "", weight: 800 });
  // right page flips: page 1 turns away, page 2 (family photo) revealed
  const flip1 = sstep((t - 0.3) / 0.7);
  const rightFamily = t > 1.0;
  if (rightFamily) {
    photo(ctx, 580, 520, 390, 330, g, true);
    text(ctx, "বাবা আর ছোট্ট ইফাত", 775, 930, 38, "#7a5a3a", { stroke: "", weight: 800 });
  } else {
    photo(ctx, 580, 520, 390, 330, g, false);
  }
  if (flip1 < 1) {
    // page in motion (hinge at the spine)
    ctx.save();
    ctx.translate(540, 0);
    ctx.scale(1 - flip1 * 2 * 0.98, 1);
    const sc = flip1 < 0.5 ? 1 : -1;
    void sc;
    box(ctx, 0, 410, 470, 980, flip1 < 0.5 ? "#f6ecd6" : "#efe2c6", 14, OUT, 6);
    if (flip1 < 0.5) photo(ctx, 40, 520, 390, 330, g, false);
    ctx.restore();
  }
  // adult hand pinching the page corner
  const hx = lerp(960, 100, flip1) + 0;
  const hy = 1330 - Math.sin(flip1 * Math.PI) * 90;
  if (t < 1.3) {
    blob(ctx, hx, hy, 46, 38, "#d49a68", OUT, 6);
    limb(ctx, hx + 20, hy + 20, hx + 160, hy + 160, 54, "#2f5f6b", 1, 6);
  }
  ctx.restore();
  if (t > 3.0) {
    text(ctx, "😅", 840, 520 + Math.sin(g * 6) * 10, 90, "#fff", { stroke: "" });
  }
  void A0;
};
function photo(ctx: Ctx, x: number, y: number, w: number, h: number, g: number, family: boolean) {
  box(ctx, x - 14, y - 14, w + 28, h + 28 + 40, "#ffffff", 8, OUT, 5);
  ctx.save();
  rrect(ctx, x, y, w, h, 4);
  ctx.clip();
  ctx.fillStyle = "#a9e1ff";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#8cc86a";
  ctx.fillRect(x, y + h * 0.62, w, h);
  if (family) {
    const hp = { ...MOTIUR, hairStyle: "short" as const, hair: "#2a2430", glasses: undefined };
    const fm = makeFace([[0, "joy:8"]], { seed: 8 })(g);
    drawHuman(ctx, hp, { x: x + 120, y: y + h - 6, s: 0.47, ...idle(g, 8), turn: 0.1, A: { a: [0.5, 0.2], hand: "relax" }, noShadow: true } as Pose, fm, E, g);
    const kid: Pose = { x: x + 270, y: y + h + 14, s: 0.5, ...idle(g, 41), turn: 0.1, noShadow: true } as Pose;
    kid.A = { a: [0.9, 1.5], hand: "grip" };
    drawHuman(ctx, KID_IFAT, kid, makeFace([[0, "joy:9"]], { seed: 41 })(g), E, g, {
      A: (c) => {
        // the toy goat (fate's little joke)
        drawGoat(c, { x: 0, y: 24, s: 0.2, flip: -1, tag: false, turn: 0, noShadow: true }, { ...G_NEUTRAL, lid: 0.3 }, E, g);
      },
    });
  } else {
    blob(ctx, x + w / 2, y + h * 0.65, 60, 56, "#f6c342", OUT, 5);
    blob(ctx, x + w / 2, y + h * 0.4, 44, 44, "#e2a46f", OUT, 5);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ CRY: Ifat breaks down in front of the TV
export const shotCry: Shot = (ctx, t, g) => {
  const C0 = TL.cry[0];
  const dur = TL.cry[1] - C0;
  const push = sstep(t / dur);
  const z = 1 + 0.55 * push;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2 - 40 * push, -H / 2 - (240 * push));
  // room: wall stripes, window with curtain, TV left, sofa
  ctx.fillStyle = "#6f5d8f";
  ctx.fillRect(0, 0, W, 1500);
  ctx.fillStyle = "#7a689c";
  for (let i = 0; i < 8; i++) ctx.fillRect(i * 150, 0, 70, 1500);
  ctx.fillStyle = "#7b5a43";
  ctx.fillRect(0, 1500, W, 500);
  ceilingFan(ctx, g, 600, 100, 1.0, 8);
  box(ctx, 740, 250, 280, 460, "#83a9d8", 12, OUT, 7);
  poly(ctx, [[740, 240], [830 + Math.sin(g * 1.3) * 14, 240], [850 + Math.sin(g * 1.3) * 30, 720], [740, 720]], "#e3a1b2", OUT, 5);
  // TV with the frozen "I'm not his father" face + red ticker
  celBox(ctx, 20, 940, 380, 560, "#4a3a2a", 1, 10, 6);
  box(ctx, 50, 600, 330, 340, "#1d2230", 24, OUT, 7);
  box(ctx, 66, 616, 298, 280, "#1b3a6b", 10, OUT, 4);
  drawHuman(ctx, MOTIUR, { x: 215, y: 890, s: 0.55, ...seat(g, 8, 78), turn: 0, noShadow: true } as Pose, { ...motiurFace(TL.sil[0] + 0.5), eyeL: 0.9, eyeR: 0.9 }, IN, g);
  ctx.fillStyle = "#c0182a";
  ctx.fillRect(66, 846, 298, 42);
  text(ctx, "ও আমার ছেলে না", 215, 868, 24, "#fff", { stroke: "", weight: 800 });
  // sofa
  celBox(ctx, 300, 1180, 780, 330, "#b4465a", 1, 60, 7);
  celBox(ctx, 420, 1080, 640, 190, "#c9566b", 1, 50, 7);
  // Ifat sits, turned toward the TV (screen-left)
  const p: Pose = { x: 700, y: 1590, s: 1.8, flip: -1, ...seat(g, 3, 70), turn: 0.3, shades: 2, hairD: hairD(g), clothD: [0, 0] } as Pose;
  const f = ifatFace(g);
  const quiver = clamp(f.tears) * Math.sin(g * 15) * 0.09;
  const face = { ...f, smile: f.smile + quiver, press: f.press + clamp(f.tears) * 0.3 };
  const covering = sstep((g - C0 - 6.3) / 0.8);
  const sob = Math.sin(g * 8) * 0.03 * clamp(f.tears);
  p.A = covering > 0.02 ? { t: toLocal(IFAT, p, 650, 1210 - covering * 0), hand: "flat" } : g > C0 + 1.3 && g < C0 + 4 ? { t: toLocal(IFAT, p, 640, 1215), hand: "flat" } : { a: [0.4, 1.2], hand: "fist" };
  p.B = covering > 0.02 ? { t: toLocal(IFAT, p, 700, 1215), hand: "flat" } : { a: [0.5, 0.9], hand: "fist" };
  p.nod = 0.2 + covering * 0.7;
  p.lean = 0.04 + covering * 0.1 + sob;
  p.hipDrop = 70 + Math.abs(sob) * 40;
  drawHuman(ctx, IFAT, p, face, IN, g);
  // TV light flicker on him (cool, flat cel wash)
  ctx.fillStyle = `rgba(140,180,255,${0.05 + 0.05 * Math.max(0, Math.sin(g * 9 + Math.sin(g * 3) * 3))})`;
  ctx.fillRect(-100, 400, W + 200, 1500);
  ctx.restore();
  grade(ctx, "#2a2a60", 0.12 + 0.12 * push);
};

// ------------------------------------------------------------------ F1: nameplate comes off
export const shotNameplate: Shot = (ctx, t, g) => {
  const z = 1 + 0.08 * sstep(t / 3.0);
  ctx.fillStyle = "#cfc4aa";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#b8ab8c";
  ctx.fillRect(0, 1480, W, 440);
  ctx.save();
  ctx.translate(W / 2, 900);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -900);
  box(ctx, 200, 200, 680, 1280, "#8a5a3a", 10, OUT, 9);
  box(ctx, 250, 260, 580, 1160, "#9a6a46", 8, OUT, 5);
  blob(ctx, 770, 860, 22, 22, "#f2c14a", OUT, 4);
  // nameplate: two screws out one after another, then it drops (gravity + bounce + thud)
  const s1 = TL.f1[0] + 0.6,
    s2 = TL.f1[0] + 1.4;
  const drop = clamp((g - s2) / 1.0);
  const fall = Math.max(0, g - s2 - 0.1);
  const floorY = 1440;
  let py = 480;
  let rot = 0;
  if (g > s2) {
    const y = 480 + 0.5 * 2600 * fall * fall;
    if (y < floorY - 40) {
      py = y;
      rot = Math.min(1.2, fall * 3) * 0.6;
    } else {
      const th = Math.sqrt((2 * (floorY - 40 - 480)) / 2600);
      const d = fall - th;
      py = floorY - 40 - Math.max(0, 400 * d - 0.5 * 2600 * d * d) * 0.35;
      rot = 0.72 + Math.max(0, 0.3 - d * 0.4);
    }
  } else if (g > s1) {
    rot = Math.sin((g - s1) * 4) * 0.03 + 0.08 * sstep((g - s1) / 0.3);
  }
  ctx.save();
  ctx.translate(540, py);
  ctx.rotate(rot * (g > s2 ? 0.55 : 1));
  box(ctx, -250, -60, 500, 120, "#f2d680", 10, OUT, 7);
  text(ctx, "বড় কর্মকর্তা", 0, -14, 52, "#3a2410", { stroke: "", weight: 800 });
  text(ctx, "রাজস্ব বিভাগ", 0, 32, 34, "#3a2410", { stroke: "", weight: 700 });
  if (g < s2) blob(ctx, 220, -40, 10, 10, "#9aa3b2", OUT, 3);
  if (g < s1) blob(ctx, -220, -40, 10, 10, "#9aa3b2", OUT, 3);
  ctx.restore();
  ctx.restore();
  // colleague with screwdriver: arm reaches in, wrist turns the screw
  const sp: Pose = { x: 130, y: 1850, s: 2.0, flip: 1, ...idle(g, 35), turn: 0.5 } as Pose;
  const tgt: [number, number] = g < s2 - 0.4 ? [g < s1 + 0.3 ? 280 : 790, 440] : [790, 560];
  const tgt2: [number, number] = [g < s1 + 0.3 ? 300 : 770, 470 + Math.sin(g * 30) * 2];
  void tgt;
  sp.A = { t: toLocal(COLLEAGUE, sp, g < s1 + 0.3 ? 330 : 760, 500), hand: "grip" };
  sp.B = { a: [0.2, 0.3], hand: "relax" };
  sp.nod = 0.1;
  sp.lean = 0.05;
  drawHuman(ctx, COLLEAGUE, sp, makeFace([[0, "shame:3+bored:2"], [s2, "worry:4+shame:3", 0.3]], { seed: 35 })(g), IN, g, {
    A: (c) => {
      c.rotate(-0.5);
      limb(c, 0, 0, 0, -70, 10, "#e0402a", 1, 3);
      limb(c, 0, -70, 0, -150, 5, "#aab", 1, 2);
      const sp2 = (g * 14) % 1;
      c.strokeStyle = "#fff";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-8, -158 + sp2 * 6);
      c.lineTo(8, -158 + sp2 * 6);
      c.stroke();
    },
  });
  void tgt2;
  // screw falls
  for (const [st, sx] of [[s1, 300], [s2, 760]] as [number, number][]) {
    const d = g - st;
    if (d > 0 && d < 1.2) {
      const y = 500 + 0.5 * 2600 * d * d;
      if (y < 1470) blob(ctx, sx, y, 9, 9, "#9aa3b2", OUT, 3);
    }
  }
  if (g > s2 + 0.1 + 0.55) {
    // dust puff on impact
    const k = (g - s2 - 0.65) / 0.7;
    if (k < 1) {
      ctx.fillStyle = `rgba(200,190,170,${0.7 * (1 - k)})`;
      blob(ctx, 440 - k * 80, 1440, 50 + k * 60, 30 + k * 20, ctx.fillStyle as string, null);
      blob(ctx, 660 + k * 80, 1440, 50 + k * 60, 30 + k * 20, ctx.fillStyle as string, null);
    }
  }
};

// ------------------------------------------------------------------ F1b: the walk of shame (tracked) + lift
export const shotCorridor: Shot = (ctx, t, g) => {
  const T = TL.f1b[1] - TL.f1b[0];
  const liftX = 1200;
  const vmax = 289;
  const walkT = T - 1.5;
  const tEnd = walkT + 0.5;
  const x = t < tEnd ? 380 + vmax * (t - 0.5 * (t > tEnd - 0.6 ? Math.pow(t - (tEnd - 0.6), 2) / 0.6 : 0)) : liftX + 190;
  const xm = x;
  const dist = Math.max(0, xm - 380);
  const camX = Math.min(xm - 380, liftX - 600);
  const cam: Cam = { x: camX + 0, y: 40, z: 1 + 0.12 * sstep((t - walkT) / 1.5) };
  const doorsOpen = sstep((t - (walkT - 1.3)) / 0.4) * (1 - sstep((t - (walkT + 0.6)) / 0.9));
  const waveT = clamp((t - (walkT - 0.2)) / 1.4);
  withCam(ctx, cam, g, () => {
    // back wall + ceiling lights + doors (parallax 0.6)
    ctx.fillStyle = "#ece6d6";
    ctx.fillRect(-400, -200, 3400, 1760);
    ctx.fillStyle = "#b9ae94";
    ctx.fillRect(-400, 1500, 3400, 600);
    ctx.fillStyle = "#a79c82";
    ctx.fillRect(-400, 1500, 3400, 20);
    for (let i = 0; i < 9; i++) {
      const bx = i * 430 - 200;
      ctx.fillStyle = "#fff6c8";
      rrect(ctx, bx + 60, 60, 220, 36, 10);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,246,200,0.14)";
      poly(ctx, [[bx + 60, 96], [bx + 280, 96], [bx + 360, 1500], [bx - 20, 1500]], "rgba(255,246,200,0.10)", null);
    }
    // glass cubicles with seated colleagues who look away
    for (let i = 0; i < 5; i++) {
      const bx = 20 + i * 520;
      box(ctx, bx, 560, 340, 800, "rgba(190,225,240,0.55)", 8, OUT, 6);
      celBox(ctx, bx + 10, 1180, 320, 180, "#9b7442", 1, 6, 5);
      box(ctx, bx + 190, 960, 120, 100, "#2a2a38", 8, OUT, 5);
      const cp: Pose = { x: bx + 110, y: 1330, s: 0.95, flip: 1, ...seat(g, 35 + i, 70), turn: 0.2, nod: 0.5, look: -0.6 } as Pose;
      const dist2 = Math.abs(xm - (bx + 110));
      cp.look = dist2 < 360 ? -0.9 : 0;
      cp.nod = dist2 < 360 ? 0.9 : 0.2;
      cp.A = { a: [1.0, 1.3], hand: "grip" };
      drawHuman(ctx, i % 2 ? COLLEAGUE : { ...COLLEAGUE, top: "#c78a5a", hairStyle: "crop" }, cp, makeFace([[0, "bored:3"], [0.5, "shame:4+worry:3", 0.5]], { seed: 70 + i })(g), IN, g);
    }
    // lift (right end): steel doors slide open/closed
    box(ctx, liftX - 40, 360, 460, 1150, "#8d98aa", 12, OUT, 8);
    box(ctx, liftX, 400, 380, 1110, "#2a2f3f", 6, OUT, 6);
    const gap = 175 * doorsOpen;
    // inside the lift a warm light
    ctx.fillStyle = "#f2e2b0";
    ctx.fillRect(liftX + 10, 410, 360, 1090);
    // Motiur
    const mx = xm;
    const walking = t < tEnd;
    const base = mixPose(idle(g, 8), walking ? gait(dist, "carry") : idle(g, 8), clamp((tEnd - t) / 0.5));
    const entered = t > tEnd;
    const mp: Pose = { x: mx, y: 1560, s: 1.35, flip: entered ? -1 : 1, ...base, turn: 0.55, hairD: [-Math.sin(g * 2) * 2, 2] } as Pose;
    mp.hipDrop = (mp.hipDrop ?? 0) + 14;
    mp.lean = -0.1;
    mp.nod = 0.8;
    mp.tilt = 0.08;
    mp.A = { t: toLocal(MOTIUR, mp, mp.x + mp.flip! * 140, 1262), hand: "grip" };
    mp.B = { t: toLocal(MOTIUR, mp, mp.x + mp.flip! * 90, 1250), hand: "grip" };
    drawHuman(ctx, MOTIUR, mp, motiurFace(g), IN, g);
    // cardboard box (weight shows: shoulders dip, spine leans back), with cactus that droops
    const bxc = mp.x + mp.flip! * 130;
    ctx.save();
    ctx.translate(bxc, 1270);
    celBox(ctx, -90, -40, 180, 120, "#c9985a", 1, 6, 6);
    ctx.fillStyle = "#e0b87a";
    ctx.fillRect(-90, -40, 180, 20);
    box(ctx, -66, -90, 36, 52, "#fff", 6, OUT, 4);
    box(ctx, -10, -80, 30, 42, "#5b78c8", 4, OUT, 4);
    const droop = sstep((t - 1.2) / 1.2);
    ctx.save();
    ctx.translate(50, -40);
    box(ctx, -20, -4, 40, 34, "#c0663c", 4, OUT, 4);
    limb(ctx, 0, -4, 0, -52, 22, "#4f9f6a", 1, 4);
    ctx.save();
    ctx.translate(0, -26);
    ctx.rotate(-0.9 * (1 - droop) + 1.0 * droop);
    limb(ctx, 0, 0, 24, -22, 14, "#4f9f6a", 1, 3);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -30);
    ctx.rotate(0.9 * (1 - droop) - 1.0 * droop);
    limb(ctx, 0, 0, -24, -22, 14, "#4f9f6a", 1, 3);
    ctx.restore();
    ctx.restore();
    ctx.restore();
    // lift doors
    const lw = 190;
    box(ctx, liftX + 4 - gap, 404, lw, 1102, "#b9c2d0", 4, OUT, 5);
    box(ctx, liftX + 4 + lw + 2 + gap, 404, lw - 2, 1102, "#b9c2d0", 4, OUT, 5);
    // the warmest goodbye: a colleague waves as the doors close
    const cw: Pose = { x: liftX - 190, y: 1585, s: 1.3, flip: 1, ...idle(g, 35), turn: 0.4 } as Pose;
    cw.A = { a: [2.7 + Math.sin(g * 11) * 0.3, 0.45 + Math.sin(g * 11) * 0.25], hand: "open" };
    cw.B = { a: [0.1, 0.2], hand: "relax" };
    drawHuman(ctx, { ...COLLEAGUE, id: "bye", top: "#e8b84a", hairStyle: "short" }, cw, makeFace([[0, "bored:2"], [walkT - 0.4, "joy:9", 0.3]], { seed: 77 })(g), IN, g);
    if (waveT > 0) text(ctx, "বাই!", liftX - 190, 1000, 64, "#ffe14a", { lw: 9, rot: -0.1 });
  });
};

// ------------------------------------------------------------------ F2: investigation office
export const shotInvest: Shot = (ctx, t, g) => {
  const F0 = TL.f2[0];
  officeBack(ctx, g, { wall: "#d9dfe6", floor: "#8d7a62" });
  // file mountains (top sheets flutter in the fan breeze)
  const mountain = (x0: number, w: number, hgt: number, seed: number) => {
    const rows = Math.floor(hgt / 46);
    for (let r = 0; r < rows; r++) {
      const wob = Math.sin(g * 2 + r * 0.6 + seed) * (r > rows - 4 ? 3 + gust(g) * 3 : 0.4);
      const ww = w - r * 4 + (rnd(seed, r) - 0.5) * 20;
      box(ctx, x0 + (w - ww) / 2 + wob, 1440 - (r + 1) * 46, ww, 44, ["#e8d9a8", "#c7dbe8", "#e8b9a8", "#d4e8b9"][(r + seed) % 4], 3, OUT, 4);
    }
  };
  mountain(40, 290, 1000, 1);
  mountain(740, 300, 1060, 2);
  // desk + officer writing, then climbing the ladder to the top of the stack
  celBox(ctx, 330, 1300, 420, 160, "#7a4f2c", 1, 8, 6);
  const wr = 0.8,
    walkEnd = 1.4;
  const lx = 900;
  let op: Pose;
  const base: Pose = { x: 540, y: 1590, s: 1.5, flip: 1, ...idle(g, 32), turn: 0.45 } as Pose;
  if (t < wr) {
    op = { ...base, ...seat(g, 32, 0), hipDrop: 0 } as Pose;
    op.hipDrop = 0;
    op.A = { t: toLocal(OFFICER, op, 600 + Math.sin(g * 12) * 14, 1285 + Math.cos(g * 15) * 6), hand: "grip" };
    op.B = { a: [0.6, 1.0], hand: "flat" };
    op.nod = 0.7;
    drawHuman(ctx, OFFICER, op, makeFace([[0, "determined:4+bored:3"]], { seed: 32 })(g), IN, g, { A: (c) => limb(c, 0, 0, 14, 36, 5, "#1c1428", 1, 2) });
  } else {
    const walkD = clamp((t - wr) / (walkEnd - wr));
    const px = lerp(540, lx - 120, easeOut(walkD));
    const dist = (px - 540) * 1;
    const climbing = t > walkEnd;
    const up = climbing ? clamp((t - walkEnd) / 1.2) : 0;
    const down = clamp((t - walkEnd - 1.5) / 0.9);
    const h = up * 560 * (1 - down * 0.0);
    const phase = (t - walkEnd) * 9;
    op = { ...base, ...gait(dist, "walk"), x: px, y: 1590 - h, turn: 0.85 } as Pose;
    if (climbing) {
      op.flip = 1;
      op.x = lx - 100;
      op.turn = 0.9;
      op.hipDrop = 40;
      op.fA = { x: 44, lift: Math.max(0, Math.sin(phase)) * 26 };
      op.fB = { x: 44, lift: Math.max(0, -Math.sin(phase)) * 26 };
      op.A = { a: [2.5 + Math.sin(phase) * 0.15, 0.3], hand: "grip" };
      op.B = { a: [2.5 - Math.sin(phase) * 0.15, 0.3], hand: "grip" };
      op.lean = 0.1;
      op.y = 1590 - h * (1 - down * 0.4);
    }
    drawHuman(ctx, OFFICER, op, makeFace([[0, "determined:4"], [walkEnd + 1.0, "determined:3+worry:3", 0.5]], { seed: 32 })(g), IN, g);
  }
  // ladder leaning on the mountain
  ctx.save();
  limb(ctx, lx - 20, 1440, lx + 90, 880, 14, "#a07a46", 1, 4);
  limb(ctx, lx + 100, 1440, lx + 210, 880, 14, "#a07a46", 1, 4);
  for (let i = 0; i < 10; i++) {
    const k = i / 9;
    limb(ctx, lerp(lx - 20, lx + 90, k * 0.9), 1440 - k * 520, lerp(lx + 100, lx + 210, k * 0.9), 1440 - k * 520, 8, "#c9a46a", 1, 3);
  }
  ctx.restore();
  // pen strokes appearing on a document
  box(ctx, 430, 1262, 180, 16, "#fff", 2, OUT, 3);
  ctx.strokeStyle = "#c0182a";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(445, 1270);
  ctx.lineTo(445 + clamp(t / wr) * 140, 1270);
  ctx.stroke();
  void F0;
};

// ------------------------------------------------------------------ F3: headlines in the wind + goat alone
const HEADS = ["১৫ লাখের ছাগল নিয়ে তোলপাড়", "পদ থেকে অপসারণ", "সম্পদের অভিযোগ: তদন্ত শুরু", "ছাগল নয়, বায়না এক লাখ"];
export const shotHeadlines: Shot = (ctx, t, g) => {
  const F3 = TL.f3[0];
  const cam: Cam = { x: 30, y: 40, z: 1.0 + 0.06 * sstep(t / 5) };
  const bite = sstep((g - (F3 + 3.1)) / 0.4) * (1 - sstep((g - (F3 + 4.1)) / 0.4));
  withCam(ctx, cam, g, () => {
    market(ctx, {
      g, cam, crowd: 0,
      action: () => {
        const swing = spring((tt) => kf(tt, [[F3 + 3.0, 0], [F3 + 3.5, 0.9], [F3 + 4.2, -0.4], [F3 + 5, 0]]), g, 3.4, 0.14, 1.2);
        drawGoat(ctx, { x: 560, y: GROUND, s: 1.7, flip: -1, tag: true, turn: 0, nod: bite * 1.5, swing: swing, tilt: bite * 0.1 }, goatFace(g), E, g);
      },
    });
  });
  grade(ctx, "#5f6f90", 0.28 * sstep(t / 1.0));
  // headline papers swirl in against the wind (scene wind blows toward -x here)
  for (let i = 0; i < 4; i++) {
    const t0 = F3 + 0.1 + i * 0.55;
    const k = (g - t0) / 2.3;
    if (k < 0 || k > 1) continue;
    const x = lerp(1300, -400, k) + Math.sin(k * 9 + i) * 60;
    const y = 520 + i * 250 + Math.sin(k * 7 + i * 2) * 130 + k * k * 260;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(k * 6 + i) * 0.5 + k * (i % 2 ? 3 : -3));
    ctx.scale(1, Math.abs(Math.cos(k * 8 + i)) * 0.35 + 0.65);
    box(ctx, -250, -120, 500, 240, "#f4ecd6", 6, OUT, 6);
    ctx.fillStyle = "#1c1428";
    ctx.fillRect(-230, -100, 460, 8);
    text(ctx, HEADS[i], 0, -10, 40, "#1c1428", { stroke: "", weight: 900 });
    ctx.fillStyle = "#b8ae96";
    for (let r = 0; r < 3; r++) ctx.fillRect(-230, 36 + r * 22, 460 - r * 80, 8);
    ctx.restore();
  }
  void V5;
};

// ------------------------------------------------------------------ F4: dark room — the phone goes face down
export const shotDark: Shot = (ctx, t, g) => {
  const F4 = TL.f4[0];
  const flipT = TL.f4[1] - 2.0;
  const lit = 1 - sstep((g - flipT) / 0.12);
  const fade = 1 - sstep((g - flipT) / 1.6) * 0.0;
  const z = 1 + 0.2 * sstep(t / (TL.f4[1] - F4));
  ctx.save();
  ctx.fillStyle = "#0e1230";
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2 + 100);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2 - 100);
  // room silhouettes
  ctx.fillStyle = "#171c42";
  ctx.fillRect(0, 0, W, 1350);
  ctx.fillStyle = "#101433";
  ctx.fillRect(0, 1350, W, 700);
  box(ctx, 740, 260, 260, 420, "#1d2a5a", 8, "#0a0c20", 6);
  ctx.fillStyle = "rgba(160,190,255,0.18)";
  poly(ctx, [[740, 680], [1000, 680], [1080, 1350], [900, 1350]], "rgba(160,190,255,0.10)", null);
  ceilingFan(ctx, g, 540, 60, 0.9, 1.5 + (g < TL.f4[0] + 0.1 ? 4 : 0));
  box(ctx, 380, 1090, 700, 300, "#26306a", 30, "#0a0c20", 6); // bed
  // Ifat sits on the floor leaning on the bed
  const p: Pose = { x: 560, y: 1640, s: 1.9, flip: -1, ...seat(g, 3, 70), turn: 0.35, shades: 2, hairD: hairD(g, 0.6), clothD: [0, 0] } as Pose;
  const flipped = g > flipT;
  const lift = sstep((g - flipT) / 0.4);
  p.A = flipped ? { t: toLocal(IFAT, p, lerp(470, 420, lift), lerp(1250, 1580, lift)), hand: "grip" } : { t: toLocal(IFAT, p, 480, 1240), hand: "grip" };
  p.B = { a: [0.4, 1.4], hand: "grip" };
  p.nod = 0.5;
  p.lean = 0.05;
  const f = ifatFace(g);
  drawHuman(ctx, IFAT, p, f, IN, g, {
    A: (c) => {
      c.rotate(flipped ? Math.PI : 0.1);
      phone(c, 70, 128, "#dfeaff", flipped, true, g);
    },
  });
  // cold phone-light: ONE hard-edged cel cone + falloff bands, killed the moment the phone is flipped
  if (lit > 0.01) {
    ctx.save();
    ctx.globalAlpha = lit * (0.55 + 0.06 * Math.sin(g * 20));
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ["rgba(90,120,210,0.45)", "rgba(110,150,240,0.35)", "rgba(150,190,255,0.28)"][i];
      ctx.beginPath();
      ctx.ellipse(500 - i * 6, 1230, 420 - i * 120, 360 - i * 100, 0, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  } else {
    const k = 1 - sstep((g - flipT - 0.1) / 1.2);
    ctx.fillStyle = `rgba(150,190,255,${0.6 * k})`;
    ctx.fillRect(370, 1572 + 8, 160 * k, 5);
  }
  // darkness: deep blue (never black); only the phone pool lifts it
  ctx.restore();
  grade(ctx, "#0a1030", 0.5 * (1 - lit * 0.55), "multiply");
  void fade;
};
export { motes, groundShadow, noise, hairD, KAKU, V4, bn, crowdFace, wallClock, rrect, shade, fract, ramp, LADY, DADI };
