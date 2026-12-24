import { Ctx, V2, INK, clamp, lerp, smooth, seg, shade, flat, rr, limb } from "./util";
import { LOOKS, walkPose, idlePose, Pose, Gesture, ExprKey, drawHead, resolveFace, DEF_FACE, Look, Speak, EXPR, faceAt } from "./character";
import { drawGoatFront, drawQuad } from "./goat";
import { Env, W, H, GEST, actor, extra, txt, haatBack, haatFront, dustMotes, FONT } from "./world";
import { LIGHT_HAAT } from "./cast";
import { renderShot, drawOverlays } from "./timeline";

/* ═════════ MOVEMENT + WORLD TEST (10 s) ═════════ */
export const TEST_TOTAL = 10;
const TEST_SPEAK: Speak = { text: "ছাগলের দাম পনেরো লাখ!", t0: 6.5, t1: 8.0 };
const TEST_FACE: ExprKey[] = [
  [0, "proud", 0.8, 0.3], [4.2, "grin", 1, 0.3], [5.4, "proud", 1, 0.4], [6.1, "shock", 1, 0.2], [7.0, "fear", 0.9, 0.35], [7.8, "sad", 1, 0.4], [8.5, "cry", 0.9, 0.5],
];
const TEST_LABEL: [number, string][] = [[0, "WALK CYCLE · feet plant & lift, parallax ×3"], [4, "IDLE · breathing, weight shift, blink"], [6, "EXPRESSION · proud → shock → fear → sad → cry + LIP SYNC"], [8.2, "CARRY · weight, strain, goat walk-cycle"]];

export function renderTest(c: Ctx, g: number) {
  const e: Env = { c, g, t: g, light: LIGHT_HAAT, wind: 1, castLen: 50 };
  c.fillStyle = "#222";
  c.fillRect(0, 0, W, H);
  if (g < 4.2) {
    // tracking shot
    const v = 230;
    const wx = 250 + v * g;
    const camX = wx - 380;
    c.save();
    haatBack(e, camX, { goats: true, banner: true });
    extra(e, 15, 700 - camX * 0.6, 1330, 3.4, "bored", { at: 0 });
    extra(e, 16, 1000 - camX * 0.6, 1335, 3.4, "awe", { at: 1 });
    extra(e, 17, 1300 - camX * 0.7, 1330, 3.4, "laugh", { at: 2 });
    c.save();
    c.translate(-camX, 0);
    // goat walks alongside with a real walk cycle
    drawQuad(c, { x: 250 + 200 * g + 160, y: 1700, s: 5.2, g, dir: 1, kind: "goat", mode: "walk", v: 200, seed: 4, light: LIGHT_HAAT, castLen: 50, t0: 0 });
    const motion = (tt: number): Pose => walkPose(tt, { x: 250 + v * tt, y: 1700, dir: 1, s: 6.4, v, t0: 0 });
    actor(e, { look: "ifat", x: wx, y: 1700, dir: 1, s: 6.4, face: TEST_FACE, motion, sg: 0 });
    c.restore();
    haatFront(e, camX * 1.0);
    dustMotes(e, 18, 1150, 1750);
    c.restore();
  } else if (g < 6.0) {
    c.save();
    const z = 1 + 0.06 * smooth(seg(g, 4.2, 6));
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -1000);
    haatBack(e, 900, { goats: true });
    extra(e, 15, 220, 1330, 3.4, "bored", { at: 0 });
    extra(e, 16, 880, 1335, 3.4, "awe", { at: 4.5, lookAt: 540 });
    const gest = (tt: number): Gesture => (tt < 4.9 ? GEST.fingerGuns(tt) : tt < 5.5 ? GEST.sunglassTouch() : GEST.hips());
    actor(e, { look: "ifat", x: 540, y: 1780, dir: -1, s: 8, face: TEST_FACE, gesture: gest, sg: g < 5.2 ? 0 : 0.8 });
    haatFront(e, 900);
    c.restore();
  } else if (g < 8.2) {
    c.save();
    c.fillStyle = "#e9cf9a";
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#d9bb80";
    c.fillRect(0, 1400, W, 520);
    const z = 1 + 0.1 * smooth(seg(g, 6, 8.2));
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    c.translate(-W / 2, -1150);
    actor(e, { look: "ifat", x: 540, y: 1890, dir: -1, s: 12, face: TEST_FACE, gesture: g < 7 ? GEST.explain : g < 7.8 ? GEST.fear : GEST.cover, speak: TEST_SPEAK, sg: -1 });
    c.restore();
  } else {
    c.save();
    const v = 150;
    const wx = 200 + v * (g - 8.2) * 1.2;
    const camX = wx - 400;
    haatBack(e, camX, { goats: true, banner: false });
    c.save();
    c.translate(-camX, 0);
    drawQuad(c, { x: wx + 320, y: 1720, s: 5, g, dir: 1, kind: "cow", mode: "walk", v: 150, seed: 7, light: LIGHT_HAAT, castLen: 50, t0: 8.2 });
    const motion = (tt: number): Pose => walkPose(tt, { x: 200 + v * (tt - 8.2) * 1.2, y: 1700, dir: 1, s: 6.8, v: v * 1.2, t0: 8.2, stride: 9.5, lift: 3.5, slump: 1, carry: true, bounce: 1.3 });
    const r = actor(e, { look: "motiur", x: wx, y: 1700, dir: 1, s: 6.8, face: [[0, "grim", 0.8], [9, "sad", 0.9, 0.6]], motion, gesture: { ...GEST.carry(g), crouch: 1.4 } });
    const mid: V2 = [(r.hL[0] + r.hR[0]) / 2 + camX, (r.hL[1] + r.hR[1]) / 2];
    c.save();
    c.translate(mid[0] + 20, mid[1] - 40 + Math.sin(g * 9) * 2);
    flat(c, (cc) => rr(cc, -150, 0, 300, 200, 6), "#c99a5b", 7);
    c.restore();
    c.restore();
    haatFront(e, camX);
    c.restore();
  }
  // HUD label + subtitle for the test line
  let label = TEST_LABEL[0][1];
  for (const [t0, l] of TEST_LABEL) if (g >= t0) label = l;
  c.save();
  c.fillStyle = "rgba(20,16,28,0.78)";
  c.beginPath();
  c.roundRect(40, 120, W - 80, 90, 20);
  c.fill();
  txt(c, label, W / 2, 176, 29, "#7dffb0", { sw: 0, weight: 700 });
  if (g > TEST_SPEAK.t0 && g < TEST_SPEAK.t1 + 0.2) txt(c, "ছাগলের দাম *পনেরো লাখ!*".replace(/\*/g, ""), W / 2, 1585, 66, "#fff", { sw: 18 });
  c.restore();
  void [limb, INK, clamp, lerp, shade, drawGoatFront, LOOKS, idlePose, FONT, H, drawOverlays, renderShot, faceAt];
}

/* ═════════ CHARACTER SHEET (1920×1080) ═════════ */
export const SHEET_W = 1920;
export const SHEET_H = 1080;
export const SHEET_CHARS = [
  { id: "ifat", name: "ইফাত", role: "গর্বিত ইউটিউবার · ১০/১০ দম্ভ", notes: ["ঝোলা মেসি চুল, সানগ্লাস, সোনালি চেইন", "কমলা-লাল টি-শার্ট, নীল জিন্স, সাদা স্নিকার", "অভ্যাস: ডান ভ্রু একটু উঁচু, ঠোঁটের ডান কোণ আগে ওঠে"] },
  { id: "motiur", name: "মতিউর সাহেব", role: "বড় কর্মকর্তা · চাপা মুখ, নড়ে শুধু চোয়াল", notes: ["পাকা চুল (সাইড পার্ট), কালো ফ্রেমের চশমা, গোঁফ", "সাদা শার্ট, মেরুন টাই, ধূসর ট্রাউজার্স", "অভ্যাস: অনুভূতি লুকায়, বাঁ ভ্রু নিচু, ঠোঁট চেপে রাখে"] },
  { id: "goat", name: "ছাগল", role: "নীরব কমেডিয়ান · সবচেয়ে শান্ত", notes: ["ক্রিম-সাদা লোম, বাঁকা শিং, ছোট দাড়ি", "সোনালি ঘণ্টা + লাল ১৫,০০,০০০ ট্যাগ (শেষে হাতকড়া)", "আয়তাকার চোখের মণি, ভারী চোখের পাতায় অবজ্ঞা"] },
  { id: "chacha", name: "ক্যালকুলেটর চাচা", role: "হিসাব কষে ধোঁয়া ওঠে", notes: ["টাক মাথা, গোল চশমা, গোঁফ, হলদে পাঞ্জাবি", "পুরনো ছাতা (পাশে ঝুলে পড়ে)", "অভ্যাস: বেশি রিঅ্যাক্ট করে, ভ্রু লাফায়"] },
  { id: "vendor", name: "হাটের বিক্রেতা", role: "হাসিমুখ ব্যবসায়ী", notes: ["সাদা টুপি, সাদা দাড়ি, সবুজ পাঞ্জাবি", "প্রশস্ত হাসি, হাত দিয়ে ডাকে", "অভ্যাস: কোণা-বাঁকা ধূর্ত হাসি"] },
];
const FACE_STATES = ["neutral", "proud", "shock", "fear", "cry", "angry"];
const FACE_BN: Record<string, string> = { neutral: "নিরপেক্ষ", proud: "গর্ব", shock: "শক", fear: "ভয়", cry: "কান্না", angry: "রাগ" };
const GOAT_STATES: [string, Partial<Parameters<typeof drawGoatFront>[1]>][] = [
  ["নির্লিপ্ত", { eye: 0.5 }], ["শক", { eye: 1.1, shock: 1 }], ["মুচকি", { eye: 0.45, smirk: 1 }], ["চিবানো", { eye: 0.55, chew: 1 }], ["সানগ্লাস", { sg: true }], ["হাতকড়া", { cuff: true, tag: false, eye: 0.5, smirk: 0.8 }],
];

export function renderSheet(c: Ctx, g: number, idx: number) {
  const ch = SHEET_CHARS[idx];
  c.fillStyle = "#f4ecd8";
  c.fillRect(0, 0, SHEET_W, SHEET_H);
  c.strokeStyle = "rgba(0,0,0,0.05)";
  c.lineWidth = 1;
  for (let x = 0; x < SHEET_W; x += 40) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, SHEET_H);
    c.stroke();
  }
  for (let y = 0; y < SHEET_H; y += 40) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(SHEET_W, y);
    c.stroke();
  }
  txt(c, ch.name, 60, 100, 76, "#241a2e", { align: "left", sw: 0 });
  txt(c, ch.role, 60, 150, 34, "#7a3b2a", { align: "left", sw: 0, weight: 600 });
  const e: Env = { c, g, t: g, light: LIGHT_HAAT, wind: 1, castLen: 20 };
  const gy = 880;
  const panels = ["সামনে (Front)", "৩/৪ · পাশ (Side)", "পেছন (Back)"];
  panels.forEach((p, i) => {
    const x = 220 + i * 360;
    c.fillStyle = "rgba(255,255,255,0.55)";
    c.beginPath();
    c.roundRect(x - 170, 200, 340, 740, 24);
    c.fill();
    c.strokeStyle = "#cdbb90";
    c.lineWidth = 3;
    c.stroke();
    txt(c, p, x, 930 + 40, 30, "#241a2e", { sw: 0, weight: 600 });
    if (ch.id === "goat") {
      if (i === 0) drawGoatFront(c, { x, y: gy, s: 4.3, g, light: LIGHT_HAAT, eye: 0.5, tag: true, castLen: 20 });
      if (i === 1) drawQuad(c, { x, y: gy, s: 5.2, g, dir: 1, kind: "goat", mode: "stand", seed: 4, light: LIGHT_HAAT, castLen: 20 });
      if (i === 2) {
        c.save();
        c.translate(x, 0);
        c.scale(-1, 1);
        drawQuad(c, { x: 0, y: gy, s: 5.2, g, dir: 1, kind: "goat", mode: "graze", seed: 4, light: LIGHT_HAAT, castLen: 20, startle: 0.3 });
        c.restore();
      }
    } else {
      const sc = ch.id === "chacha" ? 6.0 : 6.3;
      actor(e, { look: ch.id, x, y: gy, dir: i === 1 ? -1 : 1, s: sc, face: [[0, i === 0 ? "proud" : "neutral", 0.6, 0.1]], view: i === 0 ? "front" : i === 1 ? "side" : "back", sg: i === 0 ? 0 : -1, steps: false });
    }
  });
  // face states
  txt(c, "মুখের অভিব্যক্তি (Face states)", 1490, 215, 36, "#241a2e", { sw: 0 });
  const states = ch.id === "goat" ? GOAT_STATES.map((s2) => s2[0]) : FACE_STATES.map((s2) => FACE_BN[s2]);
  for (let i = 0; i < 6; i++) {
    const cx = 1235 + (i % 3) * 250;
    const cy = 350 + Math.floor(i / 3) * 280;
    c.fillStyle = "rgba(255,255,255,0.65)";
    c.beginPath();
    c.roundRect(cx - 115, cy - 110, 230, 250, 20);
    c.fill();
    c.strokeStyle = "#cdbb90";
    c.lineWidth = 3;
    c.stroke();
    c.save();
    c.beginPath();
    c.roundRect(cx - 115, cy - 110, 230, 250, 20);
    c.clip();
    if (ch.id === "goat") {
      const st = GOAT_STATES[i][1];
      drawGoatFront(c, { x: cx, y: cy + 345, s: 4.2, g, light: LIGHT_HAAT, tag: false, castLen: 0, ...st, body: false });
    } else {
      const look: Look = LOOKS[ch.id];
      const face = resolveFace(FACE_STATES[i], 1);
      c.translate(cx, cy + 30);
      c.scale(4.4, 4.4);
      drawHead(c, look, face, { g, face, light: LIGHT_HAAT }, [-0.62, -0.78], [0, 0], "front", g);
    }
    c.restore();
    txt(c, states[i], cx, cy + 128, 26, "#241a2e", { sw: 0, weight: 600 });
  }
  // palette + notes
  const look = LOKS(ch.id);
  c.fillStyle = "rgba(255,255,255,0.6)";
  c.beginPath();
  c.roundRect(1105, 785, 770, 265, 20);
  c.fill();
  txt(c, "রঙ ও ডিজাইন লক", 1130, 828, 28, "#241a2e", { align: "left", sw: 0 });
  look.forEach((col, i) => {
    c.fillStyle = col;
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(1160 + i * 70, 880, 26, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = shade(col, 0.74);
    c.beginPath();
    c.arc(1160 + i * 70, 880, 26, -0.6, 2.5);
    c.lineTo(1160 + i * 70, 880);
    c.fill();
  });
  ch.notes.forEach((n, i) => txt(c, "• " + n, 1130, 950 + i * 36, 25, "#3a2a4a", { align: "left", sw: 0, weight: 500 }));
  void [EXPR, DEF_FACE, H, W, FONT];
}
function LOKS(id: string): string[] {
  if (id === "goat") return ["#f3eee2", "#d9c08a", "#ffc933", "#e53935", "#e6d7bd"];
  const l = LOKS_MAP[id];
  return [l.skin, l.hair, l.shirt, l.pants, l.shoes];
}
const LOKS_MAP = LOOKS;
