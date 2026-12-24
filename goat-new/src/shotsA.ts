import { Ctx, V2, INK, clamp, lerp, smooth, seg, hash, frac, shade, cel, ell, rr, flat, damped, limb } from "./util";
import { walkPose, idlePose, Pose, Gesture } from "./character";
import { drawGoatFront, drawQuad } from "./goat";
import {
  Env, W, H, GEST, actor, extra, txt, haatBack, haatFront, dustMotes, steam, phoneProp, cupProp, ceilingFan, wallClock, bulb, grade, gust, skyBands, cloud, birds, tree, FONT,
} from "./world";
import { camera, D_IFAT, IFAT_FACE, MOTI_FACE, LIGHT_HAAT, LIGHT_OFFICE, goatAt, ifatSG, tint } from "./cast";
import { audio } from "./audio";

export const toBn = (n: number) => Math.round(n).toLocaleString("en-IN").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]);

export function phoneBack(c: Ctx, x: number, y: number, rot: number, sc: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sc, sc);
  flat(c, (cc) => rr(cc, -26, -48, 52, 96, 9), "#3a3550", 4);
  flat(c, (cc) => cc.arc(-12, -34, 7, 0, 7), "#17141f", 3);
  flat(c, (cc) => cc.arc(-12, -34, 2.6, 0, 7), "#5ad0ff", 0);
  c.restore();
}
export function bubble(c: Ctx, x: number, y: number, w: number, h: number, text: string, tx: number, ty: number, size = 40, think = false) {
  c.save();
  c.lineJoin = "round";
  c.beginPath();
  rr(c, x - w / 2, y - h / 2, w, h, 32);
  if (!think) {
    c.moveTo(x - 20, y + h / 2 - 2);
    c.lineTo(tx, ty);
    c.lineTo(x + 24, y + h / 2 - 2);
  }
  c.fillStyle = "#fff";
  c.fill();
  c.lineWidth = 6;
  c.strokeStyle = INK;
  c.stroke();
  if (think) {
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(lerp(x, tx, (i + 1) / 4), lerp(y + h / 2, ty, (i + 1) / 4), 14 - i * 3, 0, 7);
      c.fillStyle = "#fff";
      c.fill();
      c.stroke();
    }
  }
  c.beginPath();
  rr(c, x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, 30);
  c.fillStyle = "#fff";
  c.fill();
  const lines = text.split("\n");
  lines.forEach((l, i) => txt(c, l, x, y + size * 0.35 + (i - (lines.length - 1) / 2) * size * 1.15, size, "#241a2e", { sw: 0 }));
  c.restore();
}
function popIn(g: number, t0: number) {
  const k = g - t0;
  if (k < 0) return 0;
  return k < 0.3 ? 1 + 0.25 * Math.sin((k / 0.3) * Math.PI) * (1 - k / 0.3) + (k / 0.3 - 1) * 0.0 : 1;
}
const SEG = (g: number, a: number, b: number) => seg(g, a, b);

/* ═════════ S1 HOOK 0 – 8.4 ═════════ */
export function crowdRow(e: Env, ids: number, at = 0, lookAt = 540, y0 = 1335, spread = 1) {
  const cr: [number, number, number, any][] = [
    [70, y0 + 10, 3.4, "awe"], [230, y0 - 5, 3.2, "laugh"], [395, y0 + 15, 3.5, "photo"], [700, y0, 3.3, "calc"], [860, y0 + 15, 3.5, "whisper"], [1010, y0, 3.3, "awe"],
  ];
  cr.forEach(([x, y, s, m], i) => extra(e, ids + i, x * spread, y, s, m, { at: at + 0.5 + i * 0.2, lookAt }));
}
export function shotHook(e: Env) {
  const { c, g, t } = e;
  c.save();
  camera(c, 1 + 0.1 * smooth(t / 8.4), 540, 1000);
  const camX = t * 5;
  haatBack(e, camX, { goats: true });
  crowdRow(e, 10, 0.3, 540);
  extra(e, 40, -100, 1310, 3.3, "walk", { v: 70, dir: 1 });
  extra(e, 41, 1200, 1300, 3.2, "walk", { v: 60, dir: -1 });
  // vendor calling (mouth stays closed during VO; big arm calls)
  actor(e, { look: "vendor", x: 585, y: 1395, dir: -1, s: 4, face: [[0, "grin", 0.8]], gesture: GEST.wave });
  const gs = goatAt(g);
  drawGoatFront(c, { x: 430, y: 1570, s: 8.6, g, light: LIGHT_HAAT, castLen: 50, ...gs, blinkExtra: [2.6] });
  const r = actor(e, { look: "ifat", x: 885, y: 1600, dir: -1, s: 6, face: IFAT_FACE, gesture: GEST.selfie, sg: ifatSG(g) });
  phoneBack(c, r.hR[0] - 18, r.hR[1] - 20, -0.15, 1.5);
  haatFront(e, camX);
  dustMotes(e, 26, 1150, 1750);
  for (const ft of [2.2, 4.8]) {
    const k = t - ft;
    if (k > 0 && k < 0.25) tint(c, "#ffffff", 0.85 * (1 - k / 0.25));
  }
  c.restore();
}

/* ═════════ S2 FILMING 8.4 – 12 ═════════ */
export function shotFilm(e: Env) {
  const { c, g, t } = e;
  c.save();
  camera(c, 1.06, 560, 1050);
  const camX = 260 + t * 8;
  haatBack(e, camX, { goats: true, banner: false });
  crowdRow(e, 20, 0, 540, 1345, 1.0);
  const gest = (tt: number): Gesture => {
    const b = GEST.phoneUp(tt);
    if (tt > 9.5) {
      const k = smooth((tt - 9.5) / 0.55) * (1 - smooth((tt - 10.55) / 0.35));
      b.hL = [lerp(-10, 40, k), lerp(-58, -64, k)];
      b.gL = "flat";
      b.lean = 1 + k * 2.5;
    }
    return b;
  };
  const gs = goatAt(g);
  drawGoatFront(c, { x: 770, y: 1590, s: 8.4, g, light: LIGHT_HAAT, ...gs, turn: -0.35 + (g > 10.4 ? 0.2 : 0) });
  const r = actor(e, { look: "ifat", x: 300, y: 1620, dir: 1, s: 6.6, face: IFAT_FACE, gesture: gest, sg: ifatSG(g) });
  phoneBack(c, r.hR[0] + 14, r.hR[1] - 40, 0.15, 1.5);
  // comment bubbles streaming up from the phone
  const cm = ["ভাই কিংবদন্তি 🔥", "ছাগলটা সুন্দর", "❤️❤️", "দাম কত?! 😮", "ভাইরাল হবে!"];
  for (let i = 0; i < 5; i++) {
    const ph = frac((g - 8.4) * 0.5 + i * 0.21);
    const x = r.hR[0] + 120 + ((i * 97) % 220) - 40 + ph * 80;
    const y = r.hR[1] - 120 - ph * 620;
    c.globalAlpha = Math.sin(ph * Math.PI);
    c.save();
    c.translate(x, y);
    c.scale(0.8 + ph * 0.3, 0.8 + ph * 0.3);
    flat(c, (cc) => rr(cc, -150, -34, 300, 68, 34), "#fff", 5);
    txt(c, cm[i], 0, 14, 38, "#241a2e", { sw: 0 });
    c.restore();
  }
  c.globalAlpha = 1;
  haatFront(e, camX);
  dustMotes(e, 20, 1150, 1750);
  c.restore();
}

/* ═════════ S3 CROWD CALC GAG 12 – 16 ═════════ */
export function shotChacha(e: Env) {
  const { c, g, t } = e;
  c.save();
  camera(c, 1.04, 540, 1050);
  const camX = 500 + t * 6;
  haatBack(e, camX, { goats: true, banner: false });
  extra(e, 51, 120, 1370, 3.6, "photo", { at: 12.5, lookAt: 540 });
  extra(e, 52, 960, 1380, 3.6, "whisper", { at: 12.4, lookAt: 540 });
  extra(e, 53, 1060, 1390, 3.6, "whisper", { at: 12.6, lookAt: 540 });
  // handshake vendor + buyer
  const hs = (tt: number): Gesture => ({ hR: [27, -58 + Math.sin(tt * 9) * 2.6], gR: "grip" });
  const rv = actor(e, { look: "vendor", x: 215, y: 1560, dir: 1, s: 5.8, face: [[0, "grin", 0.9]], gesture: hs });
  actor(e, { look: "kaku", x: 395, y: 1560, dir: -1, s: 5.8, face: [[0, "joy", 0.5]], gesture: hs });
  void rv;
  // price sign on a pole
  c.fillStyle = "#8a5a33";
  c.fillRect(556, 1320, 16, 300);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.strokeRect(556, 1320, 16, 300);
  c.save();
  c.translate(564, 1330);
  c.rotate(Math.sin(g * 1.8) * 0.03);
  flat(c, (cc) => rr(cc, -150, 0, 300, 120, 14), "#e53935", 6);
  txt(c, "১৫,০০,০০০", 0, 62, 56, "#fff");
  txt(c, "টাকা", 0, 108, 40, "#ffe08a");
  c.restore();
  // chacha doing math
  const cface: any = [[0, "neutral"], [12.2, "calc", 0.9, 0.5], [13.5, "shock", 0.8, 0.15], [14.3, "sad", 0.95, 0.5]];
  const ug = (tt: number): Gesture => {
    const b = GEST.hold(tt);
    b.hR = [20, -52];
    return b;
  };
  const r = actor(e, { look: "chacha", x: 760, y: 1660, dir: -1, s: 7, face: cface, gesture: ug, lookX: g > 14.2 ? undefined : undefined });
  // wilted old umbrella droops physically
  const droop = smooth((g - 14.2) / 0.7);
  c.save();
  c.translate(r.hR[0], r.hR[1]);
  c.rotate(0.05 + droop * 0.55);
  limb(c, [0, 20], [0, 210], 9, "#5a3a26", null, [-1, -1], 2);
  cel(c, (cc) => {
    cc.moveTo(-6, 210);
    cc.quadraticCurveTo(-60, 300, -34 + droop * 20, 330);
    cc.lineTo(-10, 300);
    cc.lineTo(2, 340 + droop * 14);
    cc.lineTo(16, 296);
    cc.lineTo(44 - droop * 14, 336);
    cc.quadraticCurveTo(70, 296, 6, 210);
    cc.closePath();
  }, "#47546e", "#323c52", [-0.6, -0.8], 10, 4);
  c.restore();
  // calculator smoke from the head
  if (g > 12.4) {
    const hp = r.head;
    for (let i = 0; i < 6; i++) {
      const ph = frac((g - 12.4) * 0.8 + i / 6);
      c.globalAlpha = (1 - ph) * 0.85 * (g < 14.3 ? 1 : clamp(1 - (g - 14.3) * 1.5));
      c.fillStyle = i % 2 ? "#6a6575" : "#8f8a9a";
      c.strokeStyle = INK;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(hp[0] + Math.sin(ph * 8 + i) * 30 - 30 * ph, hp[1] - 150 - ph * 260, 24 + ph * 36, 0, 7);
      c.fill();
      c.stroke();
    }
    c.globalAlpha = 1;
    if (g < 14.2) {
      bubble(c, hp[0] + 30, hp[1] - 520, 330, 110, "১৫ লাখ ÷ আমার পেনশন = ??", hp[0], hp[1] - 220, 34, true);
    }
  }
  haatFront(e, camX);
  dustMotes(e, 16, 1150, 1750);
  c.restore();
}

/* ═════════ S4 DIALOGUE 16 – 21 ═════════ */
export function shotDialogue(e: Env) {
  const { c, g, t } = e;
  c.save();
  const z = 1 + 0.06 * smooth((t - 0.2) / 1.2);
  camera(c, z, 540, 1100);
  const camX = 700 + t * 4;
  haatBack(e, camX, { goats: false, banner: false });
  extra(e, 61, 130, 1350, 3.4, "calc", { at: 16, lookAt: 540 });
  extra(e, 62, 960, 1340, 3.4, "awe", { at: 16.5, lookAt: 540 });
  extra(e, 63, 880, 1350, 3.2, "photo", { at: 16.5, lookAt: 540 });
  const gs = goatAt(g);
  drawGoatFront(c, { x: 190, y: 1640, s: 6.6, g, light: LIGHT_HAAT, ...gs });
  const gest = (tt: number): Gesture => {
    if (tt < 15.9) return GEST.hips();
    if (tt < 16.6) return GEST.sunglassTouch();
    if (tt < 19.9) {
      const b = GEST.explain(tt);
      if (tt > 18.3 && tt < 19.4) {
        b.hR = [30, -88 + Math.sin(tt * 4) * 2];
        b.gR = "point";
      }
      return b;
    }
    return GEST.fingerGuns(tt);
  };
  const lean = (tt: number): number => (tt > 16 ? 1 : 0);
  void lean;
  const r = actor(e, { look: "ifat", x: 575, y: 1830, dir: -1, s: 8.4, face: IFAT_FACE, gesture: gest, speak: D_IFAT, sg: ifatSG(g) });
  // crown + "discount king"
  if (g > 20.0) {
    const k = smooth((g - 20.0) / 0.3);
    const [hx, hy] = r.head;
    c.save();
    c.translate(hx, hy - 215 - 40 * (1 - k));
    c.scale(k * 1.2, k * 1.2);
    c.rotate(Math.sin(g * 5) * 0.05);
    flat(c, (cc) => {
      cc.moveTo(-60, 40);
      cc.lineTo(-70, -30);
      cc.lineTo(-30, 0);
      cc.lineTo(0, -45);
      cc.lineTo(30, 0);
      cc.lineTo(70, -30);
      cc.lineTo(60, 40);
      cc.closePath();
    }, "#ffd23f", 6);
    c.restore();
    for (let i = 0; i < 5; i++) {
      const a = g * 2 + i * 1.26;
      const rr2 = 120 + (i % 2) * 40;
      c.fillStyle = "#fff6a8";
      c.beginPath();
      c.arc(hx + Math.cos(a) * rr2, hy - 140 + Math.sin(a) * rr2 * 0.5, 7 + 4 * Math.sin(g * 9 + i), 0, 7);
      c.fill();
    }
    txt(c, "ডিসকাউন্ট কিং 👑", 540, 1760 + 0, 62, "#ffe66a", { sw: 12 });
  }
  haatFront(e, camX);
  c.restore();
}

/* ═════════ S5 CROWD VERDICT + GOAT REACTION 21 – 26 ═════════ */
export function shotCrowd(e: Env) {
  const { c, g, t } = e;
  if (g >= 24.4) {
    // goat reaction close-up: the silent comedian
    c.save();
    camera(c, 1 + 0.04 * (t - 3.4), 540, 960);
    haatBack(e, 900, { goats: true, banner: false });
    const gs = goatAt(g);
    drawGoatFront(c, { x: 540, y: 1700, s: 12.2, g, light: LIGHT_HAAT, ...gs, eye: 0.45, tag: true, blinkExtra: [24.95], chew: g > 25.2 ? 0.8 : 0 });
    c.restore();
    return;
  }
  c.save();
  camera(c, 1, 540, 1000);
  haatBack(e, 300 + t * 6, { goats: true, banner: true });
  const modes: any[] = ["awe", "laugh", "calc", "suspect", "whisper", "gasp", "photo", "laugh", "bored"];
  const xs = [90, 250, 400, 560, 700, 840, 980, 330, 780];
  const ys = [1330, 1345, 1340, 1335, 1342, 1330, 1348, 1480, 1490];
  const ss = [3.4, 3.4, 3.5, 3.4, 3.5, 3.4, 3.5, 4.6, 4.6];
  modes.forEach((m, i) => extra(e, 70 + i, xs[i], ys[i], ss[i], m, { at: 21.4 + i * 0.12, lookAt: 560 }));
  const gs = goatAt(g);
  drawGoatFront(c, { x: 830, y: 1640, s: 7, g, light: LIGHT_HAAT, ...gs, turn: 1 });
  actor(e, { look: "ifat", x: 380, y: 1640, dir: 1, s: 6.6, face: IFAT_FACE, gesture: (tt) => (tt < 22.2 ? GEST.fingerGuns(tt) : GEST.hips()), sg: ifatSG(g) });
  haatFront(e, 300 + t * 6);
  dustMotes(e, 16, 1150, 1750);
  c.restore();
}

/* ═════════ S6 VIEW COUNTER 26 – 31 ═════════ */
export function shotPhone(e: Env) {
  const { c, g, t } = e;
  c.save();
  c.fillStyle = "#1c1b3a";
  c.fillRect(0, 0, W, H);
  // rotating rays
  c.save();
  c.translate(W / 2, H / 2);
  for (let i = 0; i < 14; i++) {
    c.rotate((Math.PI * 2) / 14);
    c.fillStyle = i % 2 ? "rgba(255,255,255,0.03)" : "rgba(255,210,63,0.05)";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-120, -1500);
    c.lineTo(120, -1500);
    c.fill();
  }
  c.restore();
  const views = t < 1.6 ? lerp(10000, 12000, t / 1.6) : t < 3.0 ? lerp(12000, 100000, smooth((t - 1.6) / 1.2)) : lerp(100000, 1000000 + (t - 3) * 40000, smooth((t - 3) / 1.6));
  const jump = (Math.abs(t - 1.6) < 0.2 || Math.abs(t - 3.0) < 0.25) ? 1 : 0;
  c.save();
  camera(c, 1 + jump * 0.02, 540, 960, 0, 0, jump * 5, g);
  // phone body
  flat(c, (cc) => rr(cc, 70, 90, 940, 1740, 90), "#0e0d18", 10);
  flat(c, (cc) => rr(cc, 100, 125, 880, 1670, 66), "#fbf9ff", 0);
  c.save();
  c.beginPath();
  rr(c, 100, 125, 880, 1670, 66);
  c.clip();
  // header
  c.fillStyle = "#ffffff";
  c.fillRect(100, 125, 880, 140);
  txt(c, "Reels", 150, 215, 56, "#1c1b3a", { align: "left", sw: 0 });
  // video thumb (mini scene)
  c.save();
  c.translate(130, 290);
  c.beginPath();
  c.rect(0, 0, 820, 760);
  c.clip();
  c.fillStyle = "#8fd3ff";
  c.fillRect(0, 0, 820, 400);
  c.fillStyle = "#d7b27a";
  c.fillRect(0, 400, 820, 360);
  cloud(c, 200 + Math.sin(g) * 20, 110, 0.9);
  drawGoatFront(c, { x: 270, y: 690, s: 5.2, g, light: LIGHT_HAAT, eye: 0.5, tag: true, castLen: 30, noShadowFix: undefined } as any);
  actor({ ...e, c }, { look: "ifat", x: 610, y: 700, dir: -1, s: 4.2, face: IFAT_FACE, gesture: GEST.selfie, sg: 0, noShadow: true, steps: false });
  c.restore();
  // stats row
  txt(c, "👁 " + toBn(views), 150, 1150, 78 + jump * 6, "#d12f2f", { align: "left", sw: 0 });
  txt(c, "↗ শেয়ার " + toBn(views * 0.31), 150, 1225, 46, "#1c1b3a", { align: "left", sw: 0 });
  txt(c, "💬 " + toBn(views * 0.12), 640, 1225, 46, "#1c1b3a", { align: "left", sw: 0 });
  // comments scrolling faster as views climb
  const lines = ["ভাই কিংবদন্তি 🔥", "১৫ লাখ?? সত্যি?", "ছাগলের ভাগ্য!", "বাবা কী করেন?", "হিসাব মিলছে না 🤔", "আমার বেতন ১৫ হাজার 😭", "ছাগল না, এটা সম্পদ!", "শেয়ার শেয়ার!", "বাবার পরিচয় কী?"];
  const speed = 140 + t * 90;
  for (let i = 0; i < 9; i++) {
    const y = 1300 + ((i * 100 - t * speed) % 900 + 900) % 900 - 100;
    if (y < 1270 || y > 1760) continue;
    c.fillStyle = "#efe9ff";
    c.beginPath();
    c.arc(160, y, 28, 0, 7);
    c.fill();
    txt(c, "🙂", 160, y + 10, 30, "#000", { sw: 0 });
    flat(c, (cc) => rr(cc, 205, y - 36, 700, 72, 30), "#f1ecff", 0);
    txt(c, lines[i], 235, y + 12, 38, "#241a2e", { align: "left", sw: 0 });
  }
  c.restore();
  // notification: goat fan page
  const nk = smooth((t - 2.6) / 0.35) * (1 - smooth((t - 4.4) / 0.4));
  if (nk > 0.01) {
    c.save();
    c.translate(540, 180 - (1 - nk) * 300 + Math.sin(g * 40) * 2 * (t < 2.9 ? 1 : 0));
    flat(c, (cc) => rr(cc, -420, -70, 840, 140, 40), "#fff7d6", 7);
    txt(c, "🐐 ছাগল ফ্যান ক্লাব", -380, -8, 44, "#241a2e", { align: "left", sw: 0 });
    txt(c, "নতুন পেজ · ১.২ লাখ ফলোয়ার", -380, 44, 34, "#6a5a2e", { align: "left", sw: 0 });
    c.restore();
  }
  // share storm
  for (let i = 0; i < 12; i++) {
    const ph = frac(t * (0.8 + t * 0.15) + i * 0.083);
    if (t < 1.2) break;
    c.globalAlpha = Math.sin(ph * Math.PI);
    txt(c, ["↗", "❤️", "😮", "🔥", "↗"][i % 5], 880 - ph * 100 + Math.sin(i * 3 + ph * 7) * 60, 1110 - ph * 760, 52 + (i % 3) * 14, "#fff", { sw: 8 });
  }
  c.globalAlpha = 1;
  c.restore();
  grade(c, "#f2e8ff", 0.2);
}

/* ═════════ S7 TEA STALL 31 – 35 ═════════ */
export function shotTea(e: Env) {
  const { c, g, t } = e;
  const L = LIGHT_HAAT;
  c.save();
  camera(c, 1 + 0.03 * smooth(t / 4), 540, 1000);
  // wall + tarp roof
  c.fillStyle = "#e9cf9a";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#d9bb80";
  c.fillRect(0, 1250, W, 700);
  for (let i = 0; i < 9; i++) {
    c.fillStyle = i % 2 ? "#e0533c" : "#fff3d8";
    c.fillRect(i * 130 - 20, 0, 130, 300);
  }
  c.fillStyle = "rgba(0,0,0,0.08)";
  c.fillRect(0, 280, W, 30);
  for (let i = 0; i < 9; i++) flat(c, (cc) => ell(cc, i * 130 + 45 + Math.sin(g * 2 + i) * 3, 310, 65, 32), i % 2 ? "#e0533c" : "#fff3d8", 4);
  // open street view on the right with a passing rickshaw (parallax)
  c.save();
  c.beginPath();
  c.rect(640, 420, 380, 520);
  c.clip();
  skyBands(c, 420, 760, ["#8fd3ff", "#a7ddff", "#c0e7ff"]);
  c.fillStyle = "#cfa772";
  c.fillRect(640, 740, 380, 200);
  tree(e, 760 - (g * 10) % 40, 760, 0.35);
  const rx = ((g * 140) % 700) - 150;
  // rickshaw: wheels rotate at ground speed
  c.save();
  c.translate(640 + rx, 860);
  flat(c, (cc) => rr(cc, -30, -64, 80, 40, 10), "#e8b52c", 4);
  flat(c, (cc) => rr(cc, -26, -94, 70, 36, 14), "#e0533c", 4);
  for (const wx of [-24, 40]) {
    c.save();
    c.translate(wx, -14);
    c.rotate((rx * 1.0) / 14);
    flat(c, (cc) => cc.arc(0, 0, 18, 0, 7), "#d5d0c8", 4);
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(k * 1.57) * 18, Math.sin(k * 1.57) * 18);
      c.lineWidth = 2;
      c.strokeStyle = INK;
      c.stroke();
    }
    c.restore();
  }
  c.restore();
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 8;
  c.strokeRect(640, 420, 380, 520);
  // shelf with jars wobbling
  for (let i = 0; i < 4; i++) {
    flat(c, (cc) => rr(cc, 70 + i * 140, 560 + Math.sin(g * 3 + i) * 0.6, 100, 130, 16), ["#f7d86f", "#e86b5a", "#9ed36b", "#6fb7e8"][i], 5);
    flat(c, (cc) => rr(cc, 80 + i * 140, 530, 80, 36, 8), "#f4f1ea", 4);
  }
  flat(c, (cc) => rr(cc, 40, 690, 540, 22, 6), "#8a5a33", 5);
  ceilingFan(e, 330, 180, 0.85, 1);
  bulb(e, 840, 0, 190, Math.sin(g * 1.2) * 0.05, 0);
  // stove with kettle
  flat(c, (cc) => rr(cc, 40, 1150, 260, 140, 14), "#555b66", 6);
  flat(c, (cc) => {
    cc.moveTo(70, 1150);
    cc.lineTo(80, 1050);
    cc.quadraticCurveTo(170, 1000, 260, 1050);
    cc.lineTo(270, 1150);
    cc.closePath();
  }, "#c9ccd4", 6);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i % 2 ? "#ff9d2e" : "#ffd23f";
    c.beginPath();
    c.moveTo(90 + i * 40, 1160);
    c.quadraticCurveTo(90 + i * 40 + Math.sin(g * 14 + i * 2) * 6, 1190 + Math.sin(g * 12 + i) * 6, 110 + i * 40, 1160);
    c.fill();
  }
  steam(e, 255, 1040, 1.6, 5);
  // Kaku
  const gest = (tt: number): Gesture => {
    if (tt < 33.2) {
      const beat = Math.floor((tt - 31) * 2);
      const ph = frac((tt - 31) * 2);
      return { hR: [20, -56 + (ph < 0.3 ? Math.sin((ph / 0.3) * Math.PI) * 8 : 0) - 4], gR: "grip", hL: [-12, -52], lean: 1 + (beat % 2) * 0.2 };
    }
    const k = smooth((tt - 33.5) / 1.2);
    return { hR: [lerp(20, 28, k), lerp(-56, -38, k)], gR: "grip", hL: [-12, -52] };
  };
  const face: any = [[0, "calc", 0.5, 0.2], [32.7, "stunned", 0.9, 0.2], [33.5, "shame", 0.5, 0.6]];
  const rk = actor(e, { look: "kaku", x: 470, y: 1590, dir: 1, s: 7.6, face, gesture: gest, lookX: g > 32.6 ? 1 : 0.2 });
  c.save();
  c.translate(rk.hR[0], rk.hR[1]);
  c.rotate(0.6);
  limb(c, [0, 0], [0, -48], 6, "#cfd3d8", null, L, 2);
  flat(c, (cc) => ell(cc, 0, -54, 16, 10), "#cfd3d8", 4);
  c.restore();
  // sugar cubes fall with gravity into the cup until he stops
  if (g < 33.3) {
    for (let i = 0; i < 6; i++) {
      const n = Math.floor((g - 31) * 2) - i;
      const k = frac((g - 31) * 2) + i;
      if (n < 0) continue;
      const fy = 1220 + k * k * 54;
      if (fy < 1290 && k < 2) {
        c.fillStyle = "#fff";
        c.strokeStyle = INK;
        c.lineWidth = 3;
        c.fillRect(640 - 120 - 10 + (i % 2) * 6, fy - 100, 18, 18);
        c.strokeRect(640 - 120 - 10 + (i % 2) * 6, fy - 100, 18, 18);
      }
    }
  }
  // counter
  flat(c, (cc) => rr(cc, -20, 1280, W + 40, 700), "#a8683a", 8);
  c.fillStyle = shade("#a8683a", 0.8);
  c.fillRect(-20, 1330, W + 40, 18);
  cupProp(c, 560, 1280, 1.6);
  steam(e, 560, 1220, 1.4, 4);
  cupProp(c, 360, 1280, 1.4, "#f2e8d8");
  steam(e, 360, 1230, 1.2, 3);
  flat(c, (cc) => rr(cc, 130, 1180, 100, 100, 18), "#f4f1ea", 5);
  txt(c, "চিনি", 180, 1245, 36, "#241a2e", { sw: 0 });
  // phone propped: shows 15 lakh
  c.save();
  c.translate(850, 1190);
  c.rotate(-0.12);
  flat(c, (cc) => rr(cc, -80, -130, 160, 260, 20), "#1d1a26", 6);
  flat(c, (cc) => rr(cc, -68, -116, 136, 230, 10), "#ffffff", 0);
  c.fillStyle = "#e53935";
  c.fillRect(-68, -116, 136, 54);
  txt(c, "১৫ লাখ", 0, -78, 36, "#fff", { sw: 0 });
  drawGoatFront(c, { x: 0, y: 90, s: 1.5, g, light: L, eye: 0.5, tag: false, noShadowFix: undefined } as any);
  c.restore();
  c.fillStyle = `rgba(160,220,255,${0.12 + 0.05 * Math.sin(g * 20)})`;
  c.beginPath();
  c.arc(850, 1150, 150, 0, 7);
  c.fill();
  // customers on bench
  actor(e, { look: "passenger", x: 160, y: 1700, dir: 1, s: 6.4, face: [[0, "awe", 0.6]], gesture: GEST.cup, seat: 21, lookX: 0.8 });
  // gag bubble
  if (g > 33.2) {
    const rp = rk.head;
    bubble(c, 540, 480, 600, 110, "…চিনি আর গুনতে ইচ্ছে নেই", rp[0], rp[1] - 140, 36);
  }
  grade(c, "#fff0d0", 0.1);
  c.restore();
}

/* ═════════ S8 BUS 35 – 39 ═════════ */
export function shotBus(e: Env) {
  const { c, g, t } = e;
  const L = LIGHT_HAAT;
  const brake = g > 37.0 ? damped(g - 37.0, 11, 2.4) : 0;
  const bump = Math.sin(g * 17) * 1.6 + Math.sin(g * 7.3) * 2.2;
  c.save();
  camera(c, 1, 540, 1000, 0, bump * 0.6);
  // windows w/ parallax outside
  c.fillStyle = "#4d8fd6";
  c.fillRect(0, 0, W, H);
  const sp = g > 37 ? 600 - 380 * smooth((g - 37) / 1.0) : 600;
  for (let wI = 0; wI < 2; wI++) {
    const wx = 60 + wI * 500;
    c.save();
    c.beginPath();
    c.rect(wx, 300, 460, 420);
    c.clip();
    skyBands(c, 300, 520, ["#8fd3ff", "#a7ddff", "#c0e7ff"]);
    c.fillStyle = "#9fb0c8";
    for (let i = 0; i < 6; i++) {
      const bx = (((i * 170 - g * sp * 0.15) % 1020) + 1020) % 1020 - 200;
      c.fillRect(bx, 420 - (i % 3) * 40, 120, 300);
    }
    c.fillStyle = "#6aa86e";
    for (let i = 0; i < 5; i++) {
      const bx = (((i * 230 - g * sp * 0.4) % 1150) + 1150) % 1150 - 200;
      c.beginPath();
      c.arc(bx, 600, 70, 0, 7);
      c.fill();
    }
    c.fillStyle = "#79614a";
    for (let i = 0; i < 3; i++) {
      const bx = (((i * 400 - g * sp * 1.1) % 1200) + 1200) % 1200 - 200;
      c.fillRect(bx, 330, 18, 400);
    }
    c.fillStyle = "#555";
    c.fillRect(wx, 690, 460, 40);
    c.restore();
    flat(c, (cc) => rr(cc, wx, 300, 460, 420, 14), "rgba(255,255,255,0.0)", 10);
    // glass shine
    c.fillStyle = "rgba(255,255,255,0.18)";
    c.beginPath();
    c.moveTo(wx + 40, 300);
    c.lineTo(wx + 110, 300);
    c.lineTo(wx + 20, 720);
    c.lineTo(wx - 10, 720);
    c.fill();
  }
  // floor and ceiling
  c.fillStyle = "#3b4a63";
  c.fillRect(0, 1500, W, 420);
  c.fillStyle = "#e8e2d2";
  c.fillRect(0, 0, W, 180);
  c.fillStyle = "#d9d2c0";
  c.fillRect(0, 1490, W, 14);
  for (let i = 0; i < 6; i++) bulb(e, 90 + i * 180, 170, 0, 0, 0);
  // handrail + straps swinging with braking
  c.fillStyle = "#c9ccd4";
  c.fillRect(0, 200, W, 22);
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.strokeRect(0, 200, W, 22);
  for (let i = 0; i < 6; i++) {
    const a = brake * 0.5 + Math.sin(g * 2 + i) * 0.04 - Math.sin(g * 17) * 0.01;
    const sx = 90 + i * 180;
    c.save();
    c.translate(sx, 222);
    c.rotate(a);
    flat(c, (cc) => rr(cc, -6, 0, 12, 160, 4), "#e8b52c", 4);
    flat(c, (cc) => ell(cc, 0, 190, 34, 32), "#e8b52c", 5);
    c.fillStyle = "#e8e2d2";
    c.beginPath();
    c.ellipse(0, 190, 18, 18, 0, 0, 7);
    c.fill();
    c.restore();
  }
  // seats behind
  flat(c, (cc) => rr(cc, 20, 1150, 360, 170, 24), "#e0533c", 6);
  flat(c, (cc) => rr(cc, 700, 1150, 360, 170, 24), "#e0533c", 6);
  actor(e, { look: "colleague", x: 180, y: 1500, dir: 1, s: 5.8, face: [[0, "phone", 0.7]], gesture: GEST.phoneUp, seat: 20, steps: false } as any);
  extra(e, 91, 880, 1500, 5.8, "phone", { at: 36, dir: -1 });
  void extra;
  // lean with braking: whole cast offset
  c.save();
  c.translate(brake * 28, 0);
  const rc = actor(e, { look: "conductor", x: 330, y: 1650, dir: 1, s: 6.8, face: [[0, "neutral"], [36.0, "stunned", 0.7, 0.3], [37.6, "bored", 0.9, 0.5]], gesture: (tt) => (tt < 37.3 ? { hR: [28, -56], gR: "flat", hL: [-10, -50], gL: "grip" } : GEST.shrug(tt)) });
  const rp = actor(e, { look: "passenger", x: 760, y: 1650, dir: -1, s: 6.6, face: [[0, "grin", 0.5], [36.4, "worry", 0.7, 0.4], [37.9, "nervous", 0.9, 0.4]], gesture: (tt) => (tt < 37.6 ? { hR: [28, -78], gR: "grip", hL: [-12, -50] } : GEST.shrug(tt)) });
  phoneProp(c, rp.hR[0] - 12, rp.hR[1] - 8, -0.2, 1.1, "#fff", (cc) => {
    cc.fillStyle = "#e53935";
    cc.fillRect(-22, -43, 44, 20);
    cc.fillStyle = "#fff";
    cc.font = "700 14px " + FONT;
    cc.textAlign = "center";
    cc.fillText("১৫ লাখ", 0, -28);
  });
  c.restore();
  void rc;
  // dialogue as a gag balloon (character mouths stay closed — VO is running)
  if (g > 36.1 && g < 38.8) {
    const k = clamp((g - 36.1) / 0.25);
    c.save();
    c.translate(760, 520);
    c.scale(k, k);
    bubble(c, 0, 0, 640, 170, "ভাই, ছাগলের তুলনায় আমি গরিব,\nছাড় দিন।", -80, 240, 38);
    c.restore();
  }
  // ticket bag
  flat(c, (cc) => rr(cc, 290, 1290, 70, 60, 10), "#6a4a2e", 5);
  grade(c, "#eaf2ff", 0.08);
  c.restore();
}

/* ═════════ S9 IFAT MELTS 39 – 42.5 ═════════ */
export function shotMelt(e: Env) {
  const { c, g, t } = e;
  c.save();
  const shk = t > 0.2 ? 2 + t : 0;
  camera(c, 1 + 0.06 * smooth(t / 3.5), 540, 1000, 0, 0, shk * (Math.sin(g * 33) > 0.6 ? 1 : 0.3), g);
  haatBack(e, 900, { goats: false, banner: false });
  tint(c, "#2a1a4a", 0.12 + 0.18 * smooth(t / 3));
  // giant red question mark
  c.save();
  c.translate(540, 520);
  c.scale(1 + 0.05 * Math.sin(g * 6), 1 + 0.05 * Math.sin(g * 6));
  c.globalAlpha = 0.9 * smooth((t - 0.2) / 0.5);
  txt(c, "?", 0, 220, 640, "#e2332f", { sw: 26 });
  c.restore();
  c.globalAlpha = 1;
  const ph = frac(g * 2.5);
  const vib = Math.sin(g * 70) * 3;
  const gest = (tt: number): Gesture => ({ hR: [14 + vib * 0.1, -70], gR: "grip", hL: [-10, -56], lean: 1.5 + Math.min(1, (tt - 39) / 2) * 1.5, headFwd: -0.5 });
  const r = actor(e, { look: "ifat", x: 560, y: 1830, dir: -1, s: 8.2, face: IFAT_FACE, gesture: gest, sg: ifatSG(g) });
  // buzzing phone w/ call count
  phoneProp(c, r.hR[0] + vib, r.hR[1] - 30, 0.1 + vib * 0.01, 1.8, "#101820", (cc) => {
    cc.fillStyle = ph > 0.5 ? "#e53935" : "#ff7a6b";
    cc.fillRect(-22, -43, 44, 86);
    cc.fillStyle = "#fff";
    cc.font = "700 11px " + FONT;
    cc.textAlign = "center";
    cc.fillText("মিসড কল", 0, -6);
    cc.font = "700 26px " + FONT;
    cc.fillText(toBn(27 + Math.floor((g - 39) * 9)), 0, 26);
  });
  // melt: skin-coloured cel drips from chin and cheeks, growing
  const mk = smooth((g - 39.8) / 1.6);
  if (mk > 0) {
    const [hx, hy] = r.head;
    const s = 8.2;
    for (let i = 0; i < 4; i++) {
      const dx = (i - 1.5) * 8 * s * 0.9;
      const len = mk * (30 + i * 12 + (i % 2) * 20) * s * 0.4;
      c.save();
      c.translate(hx + dx, hy + 16 * s);
      flat(c, (cc) => {
        cc.moveTo(-14, -6);
        cc.quadraticCurveTo(-10, len * 0.5, 0, len);
        cc.quadraticCurveTo(10, len * 0.5, 14, -6);
        cc.closePath();
      }, "#e0a370", 5);
      flat(c, (cc) => ell(cc, 0, len, 9, 12), "#e0a370", 5);
      c.restore();
    }
  }
  // sunglasses fall with gravity after slipping off
  if (g > 41.4) {
    const k = g - 41.4;
    const [hx, hy] = r.eye;
    const fy = hy + 9 * 8.2 * 0.4 + 0.5 * 2200 * k * k;
    const gy = 1780;
    const yy = Math.min(fy, gy - (fy > gy ? Math.abs(Math.sin((k - Math.sqrt((gy - hy) * 2 / 2200)) * 6)) * 60 * Math.exp(-(k - 0.6) * 3) : 0));
    c.save();
    c.translate(hx - 30 * k, yy);
    c.rotate(k * 3);
    for (const sx of [-1, 1]) flat(c, (cc) => rr(cc, sx * 36 - 32, -22, 64, 44, 16), "#17141f", 5);
    c.restore();
    if (k > 0.55 && k < 0.65) audio.sfx("clink", 0.3);
  }
  c.restore();
}

/* ═════════ S10 MOTIUR WATCHES 42.5 – 48 ═════════ */
export function officeRoom(e: Env, opts: { door?: number; fanSpeed?: number } = {}) {
  const { c, g } = e;
  c.fillStyle = "#ecdcb8";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#d3c196";
  c.fillRect(0, 1300, W, 650);
  c.fillStyle = shade("#ecdcb8", 0.85);
  c.fillRect(0, 1260, W, 40);
  // window left with curtains billowing and light shafts
  flat(c, (cc) => rr(cc, 60, 260, 360, 560, 8), "#bfe6ff", 10);
  c.save();
  c.beginPath();
  rr(c, 70, 270, 340, 540, 4);
  c.clip();
  cloud(c, 200 + ((g * 14) % 500) - 100, 400, 0.7);
  c.fillStyle = "#8fcf9a";
  c.fillRect(70, 640, 340, 180);
  tree(e, 330, 780, 0.22);
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(240, 270);
  c.lineTo(240, 810);
  c.moveTo(70, 540);
  c.lineTo(410, 540);
  c.stroke();
  const bil = Math.sin(g * 1.3) * 14 + 22 * gust(g);
  for (const sx of [0, 1]) {
    cel(c, (cc) => {
      const x0 = sx ? 410 : 70;
      const dir = sx ? -1 : 1;
      cc.moveTo(x0, 250);
      cc.lineTo(x0 + dir * 140, 250);
      cc.quadraticCurveTo(x0 + dir * (150 + bil), 520, x0 + dir * (110 + bil * 1.4), 840);
      cc.lineTo(x0, 840);
      cc.closePath();
    }, "#e86b8a", "#c24a68", [-0.5, -0.8], 16, 5);
  }
  // light bands from window on the floor/wall
  c.fillStyle = "rgba(255,244,190,0.22)";
  for (let i = 0; i < 2; i++) {
    c.beginPath();
    c.moveTo(80 + i * 180, 800);
    c.lineTo(180 + i * 180, 800);
    c.lineTo(760 + i * 220 + Math.sin(g * 0.3) * 10, 1720);
    c.lineTo(520 + i * 220 + Math.sin(g * 0.3) * 10, 1720);
    c.fill();
  }
  ceilingFan(e, 640, 150, 0.9, opts.fanSpeed ?? 1);
  wallClock(e, 540, 330, 70);
  // door on right with nameplate
  const da = opts.door ?? 0.2;
  c.save();
  c.translate(1010, 0);
  flat(c, (cc) => rr(cc, -40, 240, 80, 1060, 4), "#3a2a22", 0);
  c.fillStyle = "#fff3a8";
  c.globalAlpha = 0.5;
  c.fillRect(-40 + 6, 250, 40 * da, 1040);
  c.globalAlpha = 1;
  c.restore();
}

export function shotOffice(e: Env) {
  const { c, g, t } = e;
  c.save();
  camera(c, 1 + 0.08 * smooth(t / 5.5), 540, 1100);
  const doorClose = g < 43.8 ? 0.35 * (1 - smooth((g - 42.5) / 1.3)) : 0;
  officeRoom(e, { door: 0.35 - (0.35 - doorClose) , fanSpeed: g > 46.3 ? 0.35 : 1 });
  // door slab swinging closed w/ latch click bounce
  const ang = g < 43.9 ? 0.7 * (1 - smooth((g - 42.5) / 1.4)) : 0.03 * damped(g - 43.9, 30, 6);
  c.save();
  c.translate(1080, 0);
  flat(c, (cc) => {
    cc.moveTo(0, 250);
    cc.lineTo(-300 * Math.cos(ang), 250 + 60 * Math.sin(ang));
    cc.lineTo(-300 * Math.cos(ang), 1300 - 40 * Math.sin(ang));
    cc.lineTo(0, 1300);
    cc.closePath();
  }, "#7b4a2b", 7);
  const dw = 300 * Math.cos(ang);
  flat(c, (cc) => rr(cc, -dw + 40, 420, Math.max(10, dw - 80), 130, 8), "#f6d86a", 5);
  c.save();
  c.translate(-dw / 2, 485);
  c.scale(Math.max(0.2, Math.cos(ang)), 1);
  txt(c, "বড় কর্মকর্তা", 0, -4, 28, "#241a2e", { sw: 0 });
  txt(c, "(রাজস্ব বিভাগ)", 0, 30, 22, "#241a2e", { sw: 0 });
  c.restore();
  c.restore();
  // desk
  const L = LIGHT_OFFICE;
  const tremor = Math.sin(g * 52) * (0.4 + 1.6 * smooth((t - 1.5) / 3));
  const gest = (tt: number): Gesture => ({ hR: [18 + tremor * 0.15, -66 + tremor * 0.2], gR: "grip", hL: [-8, -55], lean: 1.8 });
  const r = actor(e, {
    look: "motiur", x: 540, y: 1690, dir: -1, s: 8.2, face: MOTI_FACE, gesture: gest, seat: 22, lookX: -0.3,
    lens: (cc, ex, ey) => {
      cc.fillStyle = "rgba(255,255,255,0.55)";
      cc.fillRect(ex - 6, ey - 3, 12, 6);
      cc.fillStyle = "#e53935";
      cc.font = "700 4px " + FONT;
      cc.textAlign = "center";
      cc.fillText(toBn(1000000 + (g - 42.5) * 80000).slice(0, 5), ex, ey + 1.4);
    },
  });
  cupProp(c, r.hR[0] + 8, r.hR[1] + 24, 1.5, "#f4f1ea");
  steam(e, r.hR[0] + 8, r.hR[1] - 20, 1.2, 3);
  flat(c, (cc) => rr(cc, -20, 1480, W + 40, 520), "#8a5a33", 8);
  flat(c, (cc) => rr(cc, 330, 1330, 420, 150), "#e8e8ef", 6);
  c.save();
  c.translate(540, 1410);
  txt(c, "▶ ১৫ লাখের ছাগল", 0, 0, 44, "#e53935", { sw: 0 });
  c.restore();
  // phone on desk shows the video; screen-light flickers across his face (cool tint)
  tint(c, `rgba(150,200,255,1)`, 0.04 + 0.02 * Math.sin(g * 21));
  // lamp
  flat(c, (cc) => rr(cc, 910, 1330, 22, 150), "#555b66", 5);
  flat(c, (cc) => {
    cc.moveTo(860, 1330);
    cc.lineTo(980, 1330);
    cc.lineTo(950, 1240);
    cc.lineTo(890, 1240);
    cc.closePath();
  }, "#2f9a6a", 5);
  if (g > 46.3) {
    // silence: giant tick of the clock
    const k = frac(g);
    if (k < 0.12) tint(c, "#000", 0.06);
  }
  grade(c, g > 46 ? "#cfd8f0" : "#fff3dd", 0.14);
  c.restore();
}
void walkPose;
void idlePose;
void hash;
void lerp;
void SEG;
void popIn;
void LIGHT_HAAT;
void IFAT_FACE;
void D_IFAT;
void birds;
void cloud;
void ceilingFan;
void bulb;
void MOTI_FACE;
void haatBack;
void walkPose;
export type { Pose, V2 };
