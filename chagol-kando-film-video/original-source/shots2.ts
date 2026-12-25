// Indoor / montage shots: counter, chai shop, bus, melt, office, studio, nation shock, TV goat, album, cry.
import { Ctx, W, H, Cam, OUT, blob, box, celBox, clamp, easeOut, fract, grade, kf, limb, lerp, noise, poly, ramp, rrect, shade, spring, sstep, text, motes, rnd, mix, lite, groundShadow } from "./core";
import { IFAT, MOTIUR, KAKU, PASSENGER, CONDUCTOR, DADI, KID_IFAT, ANCHOR, COLLEAGUE, LADY, Held, Pose, drawHuman, idle, toLocal, gait, HumanSpec } from "./human";
import { drawGoat } from "./goat";
import { ceilingFan, wallClock, steam, phone, bubble, extra, GROUND, gust, tree } from "./world";
import { E, IN, D1, D2, Shot, withCam, panel, ifatFace, motiurFace, goatFace, bn, bnComma } from "./common";
import { TL } from "./script";
import { makeFace, G_NEUTRAL } from "./face";
import { shadesAt, phoneHeld } from "./shots1";

const hairD = (g: number, k = 1): [number, number] => [(Math.sin(g * 2.1) * 2 + 3) * k, Math.sin(g * 3.1) * 2 * k];
const seatPose = (g: number, seed: number, drop = 78): Partial<Pose> => ({ ...idle(g, seed), hipDrop: drop, fA: { x: 40, lift: 0 }, fB: { x: 40, lift: 0 }, turn: 0 });
const cam0: Cam = { x: 0, y: 0, z: 1 };

// ------------------------------------------------------------------ O1: view counter explosion
export const shotCounter: Shot = (ctx, t, g) => {
  const wob = Math.sin(g * 1.3) * 0.01;
  ctx.fillStyle = "#1b1840";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#24205a";
  ctx.fillRect(0, 700, W, 500);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(wob);
  ctx.translate(-W / 2, -H / 2);
  // counter
  const p = clamp(t / 3.4);
  const views = 10000 * Math.pow(100, p);
  box(ctx, 90, 220, 900, 440, "#2f2a78", 50, OUT, 8);
  text(ctx, "👁 ভিউ", W / 2, 300, 64, "#c9c6ff", { stroke: "" });
  const sc = 1 + Math.max(0, Math.sin(t * 9)) * 0.03 * (p < 1 ? 1 : 0);
  ctx.save();
  ctx.translate(W / 2, 470);
  ctx.scale(sc, sc);
  text(ctx, bnComma(views), 0, 0, views > 9999999 ? 150 : 170, "#ffe14a", { lw: 14 });
  ctx.restore();
  const label = views < 20000 ? "১০ হাজার" : views < 200000 ? "১ লাখ" : "১০ লাখ+";
  text(ctx, label, W / 2, 600, 54, "#ff7b7b", { stroke: "" });
  // share storm: icons shoot up
  for (let i = 0; i < 26; i++) {
    const ph = fract(t * (0.5 + (i % 5) * 0.12) + i * 0.137);
    const x = 70 + ((i * 97) % 940) + Math.sin(ph * 8 + i) * 24;
    const y = 1900 - ph * 1500;
    ctx.globalAlpha = Math.min(1, ph * 4) * (1 - ph * 0.6) * clamp(t / 0.5);
    text(ctx, i % 3 === 0 ? "↗" : i % 3 === 1 ? "📤" : "🔁", x, y, 56 + (i % 4) * 10, ["#ffd14a", "#5be3ff", "#ff7ab6"][i % 3], { stroke: OUT, lw: 6 });
  }
  ctx.globalAlpha = 1;
  // fan page appears
  const fp = easeOut((t - 2.0) / 0.55);
  if (fp > 0) {
    ctx.save();
    ctx.translate((1 - fp) * 1200, 0);
    box(ctx, 80, 760, 920, 300, "#ffffff", 40, OUT, 8);
    ctx.save();
    ctx.beginPath();
    ctx.arc(230, 910, 100, 0, 7);
    ctx.clip();
    ctx.fillStyle = "#ffd98a";
    ctx.fillRect(100, 780, 260, 260);
    drawGoat(ctx, { x: 230 - 176 * 0.85, y: 910 + 314 * 0.85, s: 0.85, flip: 1, noShadow: true, tag: false, turn: 0 }, goatFace(g), E, g);
    ctx.restore();
    blob(ctx, 230, 910, 100, 100, "rgba(0,0,0,0)", OUT, 8);
    text(ctx, "ছাগল ফ্যান ক্লাব 🐐", 640, 860, 54, "#1c1428", { stroke: "", align: "center" });
    text(ctx, `${bnComma(1000 + Math.floor((t - 2) * 48000))} ফলোয়ার`, 640, 930, 40, "#5a4a8a", { stroke: "", weight: 700 });
    box(ctx, 480, 970, 280, 70, "#2d6cdf", 35, OUT, 5);
    text(ctx, "ফলো করুন", 620, 1006, 38, "#fff", { stroke: "" });
    ctx.restore();
  }
  // comments scrolling up
  const cm = ["ছাগলের দাম বেশি না বাবার বেতন কম?", "ছাগল ইজ লাইফ 🐐", "পরের বছর ছাগল কিনব, EMI ছাড়া", "ছাগলটাই আসল হিরো 😂", "হিসাব চাই!", "ছাগল ভাই জিন্দাবাদ"];
  for (let i = 0; i < 7; i++) {
    const y = 1180 + i * 130 - ((t * 120) % 130) - (i > 5 ? 0 : 0);
    const txt = cm[(i + Math.floor((t * 120) / 130)) % cm.length];
    box(ctx, 80, y, 920, 100, "#ffffff", 30, OUT, 5);
    blob(ctx, 140, y + 50, 30, 30, ["#e8453c", "#35c46a", "#f6c342", "#3a9bd8"][(i + Math.floor((t * 120) / 130)) % 4], OUT, 4);
    text(ctx, txt, 560, y + 50, 36, "#1c1428", { stroke: "", weight: 700 });
  }
  ctx.restore();
};

// ------------------------------------------------------------------ O2: chai shop
const kakuFace = makeFace([[0, "bored:3"], [TL.o2[0] + 1.9, "shock:5+worry:3", 0.3], [TL.o2[0] + 2.4, "sad:5+shame:2", 0.5]], { seed: 17 });
export const shotChai: Shot = (ctx, t, g) => {
  const cam: Cam = { x: Math.sin(t * 0.3) * 8, y: 20, z: 1.02 + t * 0.012 };
  withCam(ctx, cam, g, () => {
    // street behind (sky, far houses, rickshaw)
    ctx.fillStyle = "#8ed3fa";
    ctx.fillRect(-100, -100, W + 200, 900);
    ctx.fillStyle = "#b7e4fb";
    ctx.fillRect(-100, 500, W + 200, 300);
    for (let i = 0; i < 5; i++) {
      box(ctx, -60 + i * 260 - (g * 6) % 260, 380 + (i % 2) * 60, 230, 420, ["#d8b48c", "#c9a58a", "#e0c4a0"][i % 3], 4, "#6b5a68", 4);
    }
    ctx.fillStyle = "#dcc08c";
    ctx.fillRect(-100, 800, W + 200, 1200);
    ctx.fillStyle = "#c9a96e";
    ctx.fillRect(-100, 800, W + 200, 22);
    // rickshaw crossing the street (wheels turn at ground speed, rider pedals)
    const rx = ((g * 150) % 1700) - 250;
    rickshaw(ctx, g, rx, 1130, 0.7);
    // tea stall roof + fan
    poly(ctx, [[-60, 430], [W + 60, 430], [W + 20, 560], [-20, 560]], "#7a8ea6", OUT, 6);
    ctx.fillStyle = "rgba(60,30,90,0.2)";
    ctx.fillRect(-20, 548, W + 40, 14);
    ceilingFan(ctx, g, 330, 600, 0.85, 12);
    const bulb = Math.sin(g * 1.6) * 0.1;
    ctx.save();
    ctx.translate(820, 560);
    ctx.rotate(bulb);
    limb(ctx, 0, 0, 0, 120, 4, "#222", 1, 2);
    blob(ctx, 0, 140, 22, 26, "#ffe58a", OUT, 4);
    ctx.restore();
    // counter
    celBox(ctx, -20, 1180, W + 40, 340, "#9b7442", 1, 10, 6);
    ctx.fillStyle = "#c79a5e";
    ctx.fillRect(-20, 1180, W + 40, 30);
    // kettle with steam jet + cups
    blob(ctx, 880, 1130, 70, 56, "#b9c0cc", OUT, 6);
    poly(ctx, [[940, 1110], [1010, 1070], [1020, 1086], [950, 1136]], "#b9c0cc", OUT, 5);
    steam(ctx, g, 1020, 1060, 3, 1, 1.2);
    for (let i = 0; i < 5; i++) {
      box(ctx, 90 + i * 72, 1110, 50, 68, "rgba(235,250,255,0.85)", 8, OUT, 4);
      ctx.fillStyle = "#b45f2e";
      ctx.fillRect(96 + i * 72, 1136, 38, 38);
    }
    // kaku counting sugar: spoon dips every 0.55s, then lowers slowly after the "১৫ লাখ" reveal
    const kp: Pose = { x: 520, y: 1480, s: 1.45, flip: 1, ...seatPose(g, 17, 0), turn: 0.1, hipDrop: 0 } as Pose;
    const stop = sstep((g - TL.o2[0] - 1.9) / 1.0);
    const dip = Math.max(0, Math.sin((g - TL.o2[0]) * 11.5)) * (1 - stop);
    const cup: [number, number] = [610, 1160];
    kp.A = { t: toLocal(KAKU, kp, cup[0], cup[1] - 70 - dip * 70 + stop * 60), hand: "grip" };
    kp.B = { a: [0.2, 0.3], hand: "relax" };
    kp.nod = 0.3 + stop * 0.5;
    drawHuman(ctx, KAKU, kp, kakuFace(g), E, g, {
      A: (c) => {
        limb(c, 0, 10, 0, 90, 6, "#c0c8d6", 1, 2);
        blob(c, 0, 96, 12, 8, "#d8dee9", OUT, 3);
      },
    });
    box(ctx, 585, 1120, 58, 70, "rgba(235,250,255,0.9)", 8, OUT, 4);
    // sugar count: cubes fall (gravity) with each dip
    for (let i = 0; i < 4; i++) {
      const tt = (g - TL.o2[0]) - (i * 0.55 + 0.3);
      if (tt > 0 && tt < 0.4 && stop < 0.2) blob(ctx, 612, 1100 + tt * tt * 800, 8, 8, "#ffffff", OUT, 3);
    }
    if (stop < 0.9) {
      const n = Math.min(4, Math.floor((g - TL.o2[0]) / 0.55));
      if (g > TL.o2[0]) text(ctx, `${bn(Math.max(1, n))}…`, 700, 1030, 46, "#ffe14a", { lw: 8, rot: -0.1 });
    }
    // customer shows the phone
    const cp: Pose = { x: 880, y: 1520, s: 1.4, flip: -1, ...idle(g, 23), turn: 0.4 } as Pose;
    cp.A = { t: toLocal(PASSENGER, cp, 735, 1170), hand: "grip" };
    drawHuman(ctx, PASSENGER, cp, makeFace([[0, "smirk:4"], [TL.o2[0] + 1.5, "awe:5+smirk:3"]], { seed: 23 })(g), E, g, {
      A: (c) => {
        c.translate(-6, -10);
        phone(c, 72, 130, "#ffffff", false, false, g);
        text(c, "১৫ লাখ", 0, -62, 22, "#e8453c", { lw: 4 });
        text(c, "🐐", 0, -108, 30, "#000", { stroke: "" });
      },
    });
    steam(ctx, g, 612, 1110, 2, 1, 0.8);
  });
};
export function rickshaw(ctx: Ctx, g: number, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  groundShadow(ctx, 0, 0, 160, 120, E, 0, 0.25);
  const rot = (x * 1.0) / 46;
  const wheel = (wx: number, r: number) => {
    ctx.save();
    ctx.translate(wx, -r);
    ctx.rotate(rot * (46 / r));
    blob(ctx, 0, 0, r, r, "rgba(0,0,0,0)", OUT, 9);
    ctx.strokeStyle = "#e0c070";
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos((i * Math.PI) / 6) * r, Math.sin((i * Math.PI) / 6) * r);
      ctx.stroke();
    }
    ctx.restore();
  };
  wheel(-90, 46);
  wheel(110, 46);
  poly(ctx, [[-130, -60], [-40, -60], [-20, -150], [-140, -150]], "#e8453c", OUT, 5);
  poly(ctx, [[-150, -150], [-10, -150], [-40, -230], [-130, -230]], "#f6c342", OUT, 5);
  limb(ctx, 20, -60, 20, -140, 10, "#444", 1, 3);
  limb(ctx, 20, -140, 110, -150, 10, "#444", 1, 3);
  const pw = g * 6;
  // rider with pedalling legs
  const rp: Pose = { x: 30, y: -50, s: 0.5, flip: 1, hipDrop: 78, lean: 0.12, turn: 0.9, A: { a: [1.3, 0.2], hand: "grip" }, B: { a: [1.3, 0.2], hand: "grip" },
    fA: { x: 36 + Math.cos(pw) * 26, lift: Math.max(0, -Math.sin(pw)) * 36 }, fB: { x: 36 - Math.cos(pw) * 26, lift: Math.max(0, Math.sin(pw)) * 36 }, noShadow: true } as Pose;
  drawHuman(ctx, { ...COLLEAGUE, top: "#4aa07a", hairStyle: "crop", id: "rick", seed: 61 }, rp, makeFace([[0, "bored:4"]], { seed: 61 })(g), E, g);
  ctx.restore();
}

// ------------------------------------------------------------------ O2b: bus
export const shotBus: Shot = (ctx, t, g) => {
  const rock = Math.sin(g * 5.3) * 3;
  const brake = sstep((t - 2.0) / 0.25) * (1 - sstep((t - 2.7) / 0.4));
  ctx.save();
  ctx.translate(0, rock);
  ctx.fillStyle = "#cfe6f0";
  ctx.fillRect(0, 0, W, H);
  // windows with scrolling city (parallax: near buildings faster)
  ctx.fillStyle = "#8ed3fa";
  ctx.fillRect(0, 160, W, 520);
  const sp = 160 * (1 - brake * 0.8);
  for (let k = 0; k < 2; k++) {
    const par = k === 0 ? 0.35 : 1;
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 330 - g * sp * par) % 1980 + 1980) % 1980 - 300;
      box(ctx, bx, k === 0 ? 330 : 430, 260, k === 0 ? 350 : 250, k === 0 ? ["#9fb7c9", "#b1a7c8"][i % 2] : ["#e0b48a", "#d99a7a", "#c7c07a"][i % 3], 4, "#6b5a68", 4);
    }
  }
  // window frames
  ctx.fillStyle = "#e8eef2";
  ctx.fillRect(0, 120, W, 44);
  ctx.fillRect(0, 676, W, 50);
  for (let i = 0; i < 3; i++) ctx.fillRect(i * 360 + 340, 150, 40, 540);
  // bus floor & seat backs
  ctx.fillStyle = "#6b7a8a";
  ctx.fillRect(0, 1440, W, 480);
  ctx.fillStyle = "#586674";
  ctx.fillRect(0, 1440, W, 26);
  for (let i = 0; i < 3; i++) celBox(ctx, -30 + i * 380, 840, 330, 330, ["#3a7bd5", "#e8453c", "#3aa88a"][i], 1, 40, 6);
  // handrail with swinging grips (lag behind the bus motion)
  limb(ctx, -20, 250 + 0, W + 20, 250, 14, "#c9ced8", 1, 4);
  for (let i = 0; i < 5; i++) {
    const a = Math.sin(g * 5.3 - 0.8 + i * 0.4) * 0.18 + brake * -0.5;
    ctx.save();
    ctx.translate(120 + i * 210, 250);
    ctx.rotate(a);
    limb(ctx, 0, 0, 0, 140, 6, "#555", 1, 3);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(0, 168, 28, 0, 7);
    ctx.stroke();
    ctx.strokeStyle = "#f6c342";
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.restore();
  }
  // background seated phone-watchers (bobbing with the bus)
  [[130, 51], [460, 52]].forEach(([x, sd], i) => {
    extra(ctx, g, { seed: sd, x, y: 1210 + rock, s: 0.85, mode: "phone", lookAt: x + 40, mood: i ? "awe:5" : "smirk:4" });
  });
  // conductor + passenger (the fare gag)
  const lean = brake * 0.35;
  const cp: Pose = { x: 340, y: 1700, s: 1.55, flip: 1, ...idle(g, 20), turn: 0.4, lean } as Pose;
  cp.A = { a: [1.35, 0.1], hand: "flat" };
  cp.B = { a: [0.3, 0.9], hand: "grip" };
  cp.nod = 0.1;
  const cf = makeFace([[0, "bored:4"], [TL.o2b[0] + 1.0, "confused:6", 0.3], [TL.o2b[0] + 1.8, "shock:4+awe:3", 0.3], [TL.o2b[0] + 2.4, "relief:3+polite:5", 0.5]], { seed: 20 })(g);
  drawHuman(ctx, CONDUCTOR, cp, cf, E, g);
  const pp: Pose = { x: 760, y: 1700, s: 1.55, flip: -1, ...idle(g, 23), turn: 0.4, lean } as Pose;
  pp.A = { t: toLocal(PASSENGER, pp, 560, 1190), hand: "grip" };
  pp.B = { a: [0.2, 0.3], hand: "relax" };
  const pf = makeFace([[0, "polite:5"], [TL.o2b[0] + 0.9, "sad:4+smirk:4", 0.4], [TL.o2b[0] + 2.2, "relief:5+smirk:3", 0.4]], { seed: 23 })(g);
  drawHuman(ctx, PASSENGER, pp, pf, E, g, {
    A: (c) => {
      phone(c, 70, 128, "#ffffff", false, false, g);
      text(c, "১৫ লাখ", 0, -56, 20, "#e8453c", { lw: 4 });
    },
  });
  // thought cloud (mouths stay shut: narrator speaks, gag is thought)
  const ta = sstep((t - 0.6) / 0.4) * (1 - sstep((t - 2.7) / 0.3));
  if (ta > 0.01) {
    ctx.save();
    ctx.globalAlpha = ta;
    blob(ctx, 790, 960, 40 * ta + 10, 30, "#fff", OUT, 4);
    blob(ctx, 760, 1020, 22, 16, "#fff", OUT, 4);
    box(ctx, 300, 700, 700, 190, "#ffffff", 80, OUT, 6);
    text(ctx, "ভাই, ছাগলের তুলনায়", 650, 760, 44, "#1c1428", { stroke: "", weight: 800 });
    text(ctx, "আমি গরিব, ছাড় দিন 🙏", 650, 835, 44, "#c4476b", { stroke: "", weight: 800 });
    ctx.restore();
  }
  ctx.restore();
};

// ------------------------------------------------------------------ O3: Ifat melts
export const shotMelt: Shot = (ctx, t, g) => {
  const shake = Math.sin(g * 40) * 2 * sstep((t - 1.0) / 0.5);
  ctx.fillStyle = "#6a5acd";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#5b4bb8";
  ctx.beginPath();
  for (let i = 0; i < 14; i++) {
    ctx.moveTo(W / 2, 900);
    const a = (i / 14) * Math.PI * 2 + g * 0.1;
    ctx.lineTo(W / 2 + Math.cos(a) * 1500, 900 + Math.sin(a) * 1500);
    ctx.lineTo(W / 2 + Math.cos(a + 0.12) * 1500, 900 + Math.sin(a + 0.12) * 1500);
  }
  ctx.fill();
  // the giant question mark behind him
  const q = easeOut((t - 0.2) / 0.6);
  text(ctx, "?", 830 + Math.sin(g * 2) * 10, 620 + Math.sin(g * 3) * 12, 760 * q, "#ffe14a", { lw: 22, rot: 0.15 + Math.sin(g * 2) * 0.03 });
  text(ctx, "?", 190, 900, 300 * q, "#ff7b7b", { lw: 14, rot: -0.3 });
  const z = 1 + 0.08 * sstep(t / 3.2);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-W / 2 + shake, -H / 2);
  const p: Pose = { x: 520, y: 1820, s: 2.2, flip: -1, ...idle(g, 3), turn: 0.1, shades: shadesAt(g), hairD: hairD(g, 1.5), clothD: [Math.sin(g * 2) * 4, 0] } as Pose;
  // phone buzzing in hand, chest sinks as the grin melts
  const melt = sstep((g - TL.o3[0] - 1.3) / 1.2);
  p.hipDrop = 4 + melt * 40;
  p.lean = melt * 0.1;
  p.A = { t: toLocal(IFAT, p, 770, 1170), hand: "grip" };
  p.B = { a: [0.5 + Math.sin(g * 30) * 0.03, 1.9], hand: "grip" };
  p.nod = melt * 0.6;
  const buzz = Math.sin(g * 50) * 3 * (Math.sin(g * 6) > 0 ? 1 : 0.2);
  drawHuman(ctx, IFAT, p, ifatFace(g), E, g, {
    A: (c) => {
      c.translate(buzz, 0);
      phone(c, 76, 140, "#ffffff", false, false, g);
      text(c, "📞", 0, -92, 34, "#000", { stroke: "" });
      text(c, bn(Math.min(99, Math.floor((g - TL.o3[0]) * 12 + 3))), 0, -40, 28, "#e8453c", { lw: 4 });
    },
  });
  ctx.restore();
  // incoming call chips stacking
  for (let i = 0; i < 4; i++) {
    const ph = clamp((t - 0.3 - i * 0.55) / 0.35);
    if (ph > 0) {
      ctx.globalAlpha = ph;
      box(ctx, 60 + (i % 2) * 40, 240 + i * 110 - (1 - easeOut(ph)) * 60, 440, 90, "#ffffff", 40, OUT, 5);
      text(ctx, ["📞 অজানা নম্বর", "📞 সাংবাদিক ভাই", "📞 মামা (মিসড ×১২)", "📞 অপরিচিত ×৩৭"][i], 280 + (i % 2) * 40, 285 + i * 110, 32, "#1c1428", { stroke: "", weight: 800 });
      ctx.globalAlpha = 1;
    }
  }
};

// ------------------------------------------------------------------ O4: Motiur's office
export function officeBack(ctx: Ctx, g: number, o: { wall: string; floor: string; fan?: boolean }) {
  ctx.fillStyle = o.wall;
  ctx.fillRect(0, 0, W, 1380);
  ctx.fillStyle = shade(o.wall, 0.1);
  ctx.fillRect(0, 1240, W, 140);
  ctx.fillStyle = o.floor;
  ctx.fillRect(0, 1380, W, 600);
  ctx.fillStyle = shade(o.floor, 0.2);
  ctx.fillRect(0, 1380, W, 22);
  // window (light from the left) with curtain billowing & light bands
  box(ctx, 40, 260, 330, 520, "#9fdcff", 14, OUT, 8);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(200, 260, 8, 520);
  ctx.fillRect(40, 520, 330, 8);
  ctx.fillStyle = "#e3a1b2";
  const sw = 18 + Math.sin(g * 1.5) * 12 + gust(g) * 16;
  poly(ctx, [[40, 252], [120 + sw * 0.2, 252], [150 + sw, 520], [100 + sw * 0.6, 790], [40, 790]], "#e3a1b2", OUT, 5);
  ctx.fillStyle = "rgba(255,246,200,0.22)";
  poly(ctx, [[370, 260], [560, 260], [1000, 1380], [380, 1380]], "rgba(255,246,200,0.20)", null);
  poly(ctx, [[370, 520], [440, 520], [1080, 1380], [840, 1380]], "rgba(255,246,200,0.14)", null);
  if (o.fan !== false) ceilingFan(ctx, g, 640, 150, 0.9, 10);
  wallClock(ctx, g, 880, 330, 70);
}
const jawMouth = (f: ReturnType<typeof motiurFace>, g: number) => ({ ...f, smile: f.smile + Math.sin(g * 9) * 0.07, press: f.press + 0.3 });
export const shotOffice: Shot = (ctx, t, g) => {
  const z = 1 + 0.12 * sstep(t / (TL.o4[1] - TL.o4[0]));
  ctx.save();
  ctx.translate(W / 2, 1000);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -1000);
  officeBack(ctx, g, { wall: "#e8dcc4", floor: "#a9835a" });
  // door with the big nameplate (right)
  box(ctx, 780, 420, 240, 900, "#8a5a3a", 8, OUT, 8);
  box(ctx, 800, 500, 200, 56, "#f2d680", 6, OUT, 4);
  text(ctx, "বড় কর্মকর্তা", 900, 520, 22, "#3a2410", { stroke: "", weight: 800 });
  text(ctx, "রাজস্ব বিভাগ", 900, 546, 16, "#3a2410", { stroke: "", weight: 700 });
  // plant
  limb(ctx, 100, 1380, 100, 1250, 16, "#a0663c", 1, 4);
  for (let i = 0; i < 4; i++) {
    const a = -0.9 + i * 0.6 + Math.sin(g * 1.4 + i) * 0.06 + gust(g) * 0.08;
    limb(ctx, 100, 1250, 100 + Math.sin(a) * 100, 1250 - Math.cos(a) * 100, 22, "#4f9f6a", 1, 4);
  }
  // Motiur seated behind desk
  const mp: Pose = { x: 470, y: 1560, s: 1.65, flip: 1, ...seatPose(g, 8, 78), turn: 0.15, hairD: hairD(g), clothD: [0, 0] } as Pose;
  const tremble = Math.sin(g * 34) * (2 + sstep((t - 2) / 2) * 3);
  mp.A = { t: toLocal(MOTIUR, mp, 600 + tremble, 1190), hand: "grip" };
  mp.B = { t: toLocal(MOTIUR, mp, 430, 1250), hand: "grip" };
  mp.nod = 0.35;
  mp.lensFx = (c) => {
    // the view counter reflected in his glasses
    c.fillStyle = "rgba(20,20,60,0.85)";
    c.fillRect(-30, -22, 60, 44);
    c.fillStyle = "#ffe14a";
    c.font = `800 18px sans-serif`;
    c.textAlign = "center";
    c.fillText(bn(Math.floor(1000 + t * 90000)), 0, 6);
  };
  const f = motiurFace(g);
  drawHuman(ctx, MOTIUR, mp, jawMouth(f, g), IN, g, {
    A: (c) => {
      c.translate(0, 0);
      phone(c, 70, 128, "#cfe8ff", false, true, g * 2);
    },
    B: (c) => {
      // tea cup trembling, ripples on the tea
      c.translate(tremble * 0.4, 6);
      box(c, -28, -40, 56, 52, "#fff", 8, OUT, 4);
      ctx.save();
      c.fillStyle = "#b45f2e";
      c.fillRect(-22, -34, 44, 8);
      ctx.restore();
      steam(c, g, 0, -46, 2, 1, 0.6);
    },
  });
  // desk
  celBox(ctx, 120, 1250, 800, 190, "#7a4f2c", 1, 10, 7);
  box(ctx, 120, 1236, 800, 28, "#a3703e", 8, OUT, 5);
  for (let i = 0; i < 3; i++) {
    // papers fluttering from the fan's breeze
    ctx.save();
    ctx.translate(180 + i * 60, 1226);
    ctx.rotate(-0.05 + Math.sin(g * 4 + i) * 0.05 * gust(g));
    box(ctx, 0, -10, 70, 12, "#fff", 2, OUT, 3);
    ctx.restore();
  }
  ctx.restore();
};

// ------------------------------------------------------------------ STUDIO (r1 + silence + hand + dialogue 2)
export const shotStudio: Shot = (ctx, t, g) => {
  const T0 = TL.r1[0];
  const p = clamp((g - T0) / (D2.t1 - T0));
  const z = 1 + 0.35 * p * p + 0.1 * sstep((g - D2.t0) / 0.2);
  const heavy = g > D2.t0 && g < D2.t1 + 0.35 ? 12 : 0;
  ctx.fillStyle = "#14243f";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2 + Math.sin(g * 90) * heavy, 1000 + Math.cos(g * 71) * heavy);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -1000);
  // LED wall with animated bars
  box(ctx, 60, 140, 960, 760, "#1b3a6b", 20, OUT, 8);
  for (let i = 0; i < 12; i++) {
    const h = 120 + 90 * Math.abs(Math.sin(g * 1.3 + i * 0.7));
    ctx.fillStyle = ["#2fc4ff", "#ff5b7a", "#ffd14a"][i % 3];
    ctx.globalAlpha = 0.45;
    ctx.fillRect(90 + i * 77, 860 - h, 56, h);
  }
  ctx.globalAlpha = 1;
  text(ctx, "ব্রেকিং নিউজ", W / 2, 260, 100, "#ffffff", { lw: 12 });
  text(ctx, "১৫ লাখের ছাগল", W / 2, 370, 70, "#ffe14a", { lw: 10 });
  // Motiur
  const mp: Pose = { x: 540, y: 1620, s: 1.9, flip: 1, ...seatPose(g, 8, 78), turn: 0, hairD: hairD(g), clothD: [0, 0] } as Pose;
  const raise = sstep((g - TL.r2[0]) / 0.45) * (1 - sstep((g - D2.t1 - 0.5) / 0.5));
  mp.A = raise > 0.01 ? { t: [kf(raise, [[0, 80], [1, 150]]), kf(raise, [[0, -120], [1, -400]])], hand: "flat" } : { a: [0.2, 0.5], hand: "grip" };
  mp.B = { a: [0.15, 0.7], hand: "grip" };
  mp.A = raise > 0.01 ? { t: toLocal(MOTIUR, mp, 540 + 215, 1620 - 120 - 620 * raise * 0.55), hand: "flat" } : { t: toLocal(MOTIUR, mp, 740, 1245), hand: "grip" };
  mp.B = { t: toLocal(MOTIUR, mp, 340, 1245), hand: "grip" };
  const talking = g > D2.t0 && g < D2.t1;
  mp.lean = talking ? 0.08 + Math.sin((g - D2.t0) * 18) * 0.02 : 0;
  mp.nod = talking ? 0.15 : 0;
  if (talking) mp.hairD = [Math.sin(g * 30) * 3, 2];
  const ft = motiurFace(g);
  drawHuman(ctx, MOTIUR, mp, ft, IN, g);
  // desk
  celBox(ctx, -40, 1290, W + 80, 700, "#3a4a6a", 1, 10, 7);
  box(ctx, -40, 1270, W + 80, 40, "#6d86b5", 8, OUT, 6);
  // jungle of mics: tips creep toward his nose
  const creep = sstep((g - T0) / (TL.sil[0] - T0));
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    const fromX = 540 + side * (560 + (i % 3) * 60);
    const fromY = 1100 + ((i * 53) % 400) - 60 + (i > 4 ? 300 : 0);
    const nose: [number, number] = [540 + side * 14, 1000 + (i % 3) * 16];
    const k = 0.62 + 0.3 * creep;
    const tx = lerp(fromX, nose[0], k) + Math.sin(g * 3 + i) * 5;
    const ty = lerp(fromY, nose[1], k) + Math.cos(g * 2.4 + i) * 4;
    limb(ctx, fromX, fromY, tx, ty, 18, "#2a2a38", 1, 4);
    blob(ctx, tx, ty, 30, 24, ["#e8453c", "#2d6cdf", "#35c46a", "#f6c342", "#c4476b"][i % 5], OUT, 5);
    blob(ctx, tx - side * 6, ty - 4, 10, 8, "#fff", null);
  }
  // fly (buzzes in the silence, then stops dead and drops)
  const fs = TL.sil[0] + 0.05, fe = TL.sil[0] + 1.0;
  if (g >= fs - 0.1 && g < fe + 1.0) {
    let fx = 700 + Math.sin(g * 7) * 90 + Math.sin(g * 17) * 30;
    let fy = 880 + Math.cos(g * 5) * 90 + Math.sin(g * 13) * 24;
    if (g > fe) {
      const d = g - fe;
      fx = 700 + Math.sin(fe * 7) * 90 + Math.sin(fe * 17) * 30;
      fy = 880 + Math.cos(fe * 5) * 90 + Math.sin(fe * 13) * 24 + Math.max(0, d - 0.35) * Math.max(0, d - 0.35) * 900;
    }
    blob(ctx, fx, fy, 8, 6, "#1c1428", null);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    const fl = g > fe ? 0 : Math.sin(g * 120) * 6;
    ctx.beginPath();
    ctx.ellipse(fx - 6, fy - 8, 9, 4 + fl * 0.5, -0.5, 0, 7);
    ctx.ellipse(fx + 6, fy - 8, 9, 4 - fl * 0.5, 0.5, 0, 7);
    ctx.fill();
  }
  ctx.restore();
  // camera flashes (single bright frame bursts)
  const fls = [T0 + 0.5, T0 + 1.1, T0 + 1.9, D2.t0 + 0.12, D2.t0 + 0.4, D2.t1 + 0.1];
  for (const c of fls) {
    const k = 1 - (g - c) / 0.12;
    if (k > 0 && k < 1) {
      ctx.fillStyle = `rgba(255,255,255,${0.7 * k})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  // lower-third ticker
  ctx.fillStyle = "#c0182a";
  ctx.fillRect(0, 1330, W, 70);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 1330, W, 70);
  ctx.clip();
  text(ctx, "ছাগল-কাণ্ড: সম্পদের অভিযোগ তদন্তাধীন • নাট্যরূপ  • ছাগল-কাণ্ড: সম্পদের অভিযোগ তদন্তাধীন • নাট্যরূপ", -((g * 140) % 1100) + 1100, 1366, 38, "#ffffff", { stroke: "", align: "left", weight: 800 });
  ctx.restore();
  void t;
};
