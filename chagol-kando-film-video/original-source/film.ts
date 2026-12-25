// Film registry, overlays (subtitles / on-screen text), movement test and character sheet.
import { Ctx, W, H, Cam, OUT, FONT, clamp, easeOutBack, fract, grade, kf, lerp, noise, rrect, sstep, text, wrapLines, blob, limb, box, spring, shade } from "./core";
import { TL, TOTAL, VO, DIALOGUE, OST } from "./script";
import { Shot, withCam, E, ifatFace, mixPose } from "./common";
import { shotHook, shotB1, shotB2, shotB3, shotB4, shotEnd, shadesAt } from "./shots1";
import { shotCounter, shotChai, shotBus, shotMelt, shotOffice, shotStudio } from "./shots2";
import { shotNation, shotTvGoat, shotAlbum, shotCry, shotNameplate, shotCorridor, shotInvest, shotHeadlines, shotDark } from "./shots3";
import { AmbKind } from "./audio";
import { IFAT, MOTIUR, VENDOR, CHACHA, KAKU, CONDUCTOR, PASSENGER, ANCHOR, DADI, OFFICER, COLLEAGUE, LADY, KID_IFAT, Pose, drawHuman, gait, idle, GaitKind, HumanSpec } from "./human";
import { drawGoat, goatGait } from "./goat";
import { makeFace, makeGoatFace, G_NEUTRAL, Speech } from "./face";
import { market, GROUND, gust } from "./world";

export interface ShotDef {
  id: string;
  t0: number;
  t1: number;
  fn: Shot;
  amb: AmbKind;
  music: number;
  label: string;
}
const S = (id: string, t0: number, t1: number, fn: Shot, amb: AmbKind, music: number, label: string): ShotDef => ({ id, t0, t1, fn, amb, music, label });
export const SHOTS: ShotDef[] = [
  S("hook", TL.hook[0], TL.hook[1], shotHook, "market", 0.07, "হুক"),
  S("b1", TL.b1[0], TL.b1[1], shotB1, "market", 0.07, "গর্বের মুহূর্ত"),
  S("b2", TL.b2[0], TL.b2[1], shotB2, "market", 0.06, "হাতমেলানো / চাচার হিসাব"),
  S("b3", TL.b3[0], TL.b3[1], shotB3, "market", 0.05, "ইফাতের ডায়লগ"),
  S("b4", TL.b4[0], TL.b4[1], shotB4, "none", 0.06, "আপলোড / প্রতিক্রিয়া"),
  S("o1", TL.o1[0], TL.o1[1], shotCounter, "none", 0.08, "ভিউ বিস্ফোরণ"),
  S("o2", TL.o2[0], TL.o2[1], shotChai, "chai", 0.05, "চায়ের দোকান"),
  S("o2b", TL.o2b[0], TL.o2b[1], shotBus, "bus", 0.05, "বাস"),
  S("o3", TL.o3[0], TL.o3[1], shotMelt, "none", 0.06, "ইফাতের হাসি গলে"),
  S("o4", TL.o4[0], TL.o4[1], shotOffice, "office", 0.0, "মতিউর সাহেবের অফিস"),
  S("studio", TL.r1[0], TL.r3[0], shotStudio, "studio", 0.0, "টিভি স্টুডিও"),
  S("r3", TL.r3[0], TL.r3[1], shotNation, "none", 0.0, "সারা দেশ শক"),
  S("r3b", TL.r3b[0], TL.r3b[1], shotTvGoat, "none", 0.0, "টিভিতে ছাগল"),
  S("album", TL.album[0], TL.album[1], shotAlbum, "none", 0.0, "পারিবারিক অ্যালবাম"),
  S("cry", TL.cry[0], TL.cry[1], shotCry, "dark", 0.0, "ইফাত ভেঙে পড়ে"),
  S("f1", TL.f1[0], TL.f1[1], shotNameplate, "office", 0.03, "নেমপ্লেট খোলা"),
  S("f1b", TL.f1b[0], TL.f1b[1], shotCorridor, "office", 0.03, "করিডোর / লিফট"),
  S("f2", TL.f2[0], TL.f2[1], shotInvest, "office", 0.03, "তদন্ত অফিস"),
  S("f3", TL.f3[0], TL.f3[1], shotHeadlines, "wind", 0.03, "হেডলাইন / ছাগল একা"),
  S("f4", TL.f4[0], TL.f4[1], shotDark, "dark", 0.0, "অন্ধকার ঘর"),
  S("end", TL.e1[0], TOTAL, shotEnd, "market", 0.06, "হাতকড়া / লুপ"),
];
export const shotAt = (g: number): ShotDef => {
  for (const s of SHOTS) if (g >= s.t0 && g < s.t1) return s;
  return g < 0 ? SHOTS[0] : SHOTS[SHOTS.length - 1];
};
/** ambience / music are chosen by time (silence at [00:50], no music in the dark room) */
export function ambAt(g: number): { amb: AmbKind; music: number } {
  const s = shotAt(g);
  if (g >= TL.sil[0] && g < TL.r2[1]) return { amb: "none", music: 0 };
  if (g > TOTAL - 1.0) return { amb: s.amb, music: 0 };
  return { amb: s.amb, music: s.music };
}

export function renderFilm(ctx: Ctx, g: number) {
  const s = shotAt(g);
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  s.fn(ctx, g - s.t0, g);
  ctx.restore();
  // seamless loop: cross-fade back into the very first frame
  const LF = 0.5;
  if (g > TOTAL - LF) {
    ctx.save();
    ctx.globalAlpha = sstep((g - (TOTAL - LF)) / LF);
    shotHook(ctx, 0, 0);
    ctx.restore();
  }
}

// ------------------------------------------------------------------ overlays
function tokens(s: string): { w: string; hi: boolean }[] {
  const out: { w: string; hi: boolean }[] = [];
  const parts = s.split("**");
  parts.forEach((p, i) => {
    p.split(" ").filter(Boolean).forEach((w) => out.push({ w, hi: i % 2 === 1 }));
  });
  return out;
}
function drawSub(ctx: Ctx, s: string, bottom: number, opts: { size?: number; label?: string } = {}) {
  const size = opts.size ?? 58;
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.lineJoin = "round";
  const toks = tokens(s);
  const space = ctx.measureText(" ").width;
  const maxW = 920;
  const lines: { w: string; hi: boolean; x: number }[][] = [];
  let cur: { w: string; hi: boolean; x: number }[] = [];
  let x = 0;
  for (const t of toks) {
    const tw = ctx.measureText(t.w).width;
    if (x + tw > maxW && cur.length) {
      lines.push(cur);
      cur = [];
      x = 0;
    }
    cur.push({ ...t, x });
    x += tw + space;
  }
  if (cur.length) lines.push(cur);
  const lh = size * 1.28;
  const top = bottom - lines.length * lh;
  lines.forEach((ln, i) => {
    const last = ln[ln.length - 1];
    const lw = last.x + ctx.measureText(last.w).width;
    const x0 = (W - lw) / 2;
    const y = top + i * lh + lh / 2;
    for (const t of ln) {
      ctx.lineWidth = size * 0.2;
      ctx.strokeStyle = "#140d22";
      ctx.strokeText(t.w, x0 + t.x, y);
      ctx.fillStyle = t.hi ? "#ffe14a" : "#ffffff";
      ctx.fillText(t.w, x0 + t.x, y);
    }
  });
  if (opts.label) {
    ctx.font = `800 30px ${FONT}`;
    ctx.textAlign = "center";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#140d22";
    ctx.strokeText(opts.label, W / 2, top - 26);
    ctx.fillStyle = "#7de3ff";
    ctx.fillText(opts.label, W / 2, top - 26);
  }
  ctx.restore();
}
export function renderOverlay(ctx: Ctx, g: number, o: { subs?: boolean } = {}) {
  // on-screen hook texts (pop in with overshoot)
  for (const t of OST) {
    if (g >= t.t0 && g <= t.t1) {
      const k = easeOutBack((g - t.t0) / 0.35);
      const out = 1 - sstep((g - (t.t1 - 0.25)) / 0.25);
      ctx.save();
      ctx.globalAlpha = out;
      t.lines.forEach((l, i) => {
        ctx.save();
        ctx.translate(W / 2, (t.y ?? 260) + i * ((t.size ?? 70) * 1.18));
        ctx.scale(k, k);
        ctx.rotate(i ? 0.02 : -0.02);
        text(ctx, l.s, 0, 0, t.size ?? 70, l.c ?? "#fff", { lw: (t.size ?? 70) * 0.2 });
        ctx.restore();
      });
      ctx.restore();
    }
  }
  if (o.subs !== false) {
    const d = DIALOGUE.find((x) => g >= x.t0 - 0.1 && g <= x.t1 + 0.25);
    if (d) {
      drawSub(ctx, d.text, 1690, { size: 62, label: d.who === "ifat" ? "ইফাত (নাট্যরূপায়িত)" : "মতিউর সাহেব (নাট্যরূপায়িত)" });
    } else {
      for (let i = 0; i < VO.length; i++) {
        const v = VO[i];
        const end = Math.max(v.t1 + 0.3, VO[i + 1] && VO[i + 1].t0 - v.t1 < 0.7 ? VO[i + 1].t0 : 0);
        if (g >= v.t0 - 0.05 && g <= end) {
          drawSub(ctx, v.text, 1690);
          break;
        }
      }
    }
  }
  // end card
  if (g >= TL.end[0]) {
    const k = sstep((g - TL.end[0]) / 0.5);
    ctx.save();
    ctx.globalAlpha = k;
    box(ctx, 50, 250, W - 100, 380, "rgba(20,13,34,0.78)", 50, OUT, 6);
    text(ctx, "এমন সত্য ঘটনা", W / 2, 350, 72, "#ffffff", { lw: 12 });
    text(ctx, "আরো শুনতে Follow করো!", W / 2, 440, 72, "#ffe14a", { lw: 12 });
    text(ctx, "পরের গল্প মিস কোরো না! 🔔", W / 2, 550, 52, "#ff7b9c", { lw: 9 });
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = k;
    ctx.font = `600 28px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.strokeStyle = "#140d22";
    ctx.lineWidth = 6;
    ctx.strokeText("নাট্যরূপায়িত স্যাটায়ার। অভিযোগসমূহ তদন্তাধীন।", W / 2, 1810);
    ctx.fillText("নাট্যরূপায়িত স্যাটায়ার। অভিযোগসমূহ তদন্তাধীন।", W / 2, 1810);
    ctx.restore();
  }
  // AI label
  ctx.save();
  ctx.font = `700 24px ${FONT}`;
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.strokeStyle = "rgba(20,13,34,0.8)";
  ctx.lineWidth = 5;
  ctx.strokeText("AI-generated • নাট্যরূপ", W - 28, 52);
  ctx.fillText("AI-generated • নাট্যরূপ", W - 28, 52);
  ctx.restore();
}

// ------------------------------------------------------------------ MOVEMENT TEST (≈13 s)
export const TEST_LEN = 13.2;
const SP_TEST: Speech[] = [{ t0: 10.9, t1: 12.6, text: "পনেরো লাখের ছাগল!", energy: 1.5 }];
const testFace = makeFace(
  [
    [0, "proud:7"], [0.9, "smirk:6+proud:4", 0.4], [1.6, "proud:9", 0.4], [4.0, "relief:4", 0.5], [4.9, "determined:6", 0.3],
    [5.8, "joy:7", 0.12], [6.5, "worry:5", 0.3], [7.4, "fear:8", 0.6], [9.6, "pain:5+fear:3", 0.4], [10.3, "annoyed:0+suspicion:3", 0.4],
    [10.8, "anger:4", 0.5], [11.8, "anger:8+vein:0", 0.7],
  ],
  { seed: 3, speech: SP_TEST, habit: { browR: 0.1 }, extraBlinks: [5.7, 6.45, 9.7] }
);
const testGoat = makeGoatFace([[0, "deadpan"], [6.4, "smug:6"], [8.5, "annoyed:6"], [10.5, "judge"]], 5);
const SPD: [number, number][] = [[0, 0], [1.6, 0], [2.1, 175], [4.0, 175], [4.7, 0], [5.4, 0], [6.2, 0], [6.5, 0], [7.2, 440], [9.1, 440], [9.9, 0], [14, 0]];
const XT: number[] = [];
{
  let x = 300;
  for (let i = 0; i <= 14 * 120; i++) {
    XT.push(x);
    const t = i / 120;
    let v = 0;
    for (let k = 1; k < SPD.length; k++) if (t <= SPD[k][0]) {
      v = lerp(SPD[k - 1][1], SPD[k][1], sstep((t - SPD[k - 1][0]) / (SPD[k][0] - SPD[k - 1][0])));
      break;
    }
    // hop forward during the jump
    if (t > 5.4 && t < 6.2) v = 150;
    x += v / 120;
  }
}
const xAt = (t: number) => {
  const f = clamp(t, 0, 13.9) * 120;
  const i = Math.floor(f);
  return lerp(XT[i], XT[i + 1], f - i);
};
const vAt = (t: number) => (xAt(t + 0.01) - xAt(t)) * 100;
export const renderTest: Shot = (ctx, t, _g) => {
  const g = t;
  const x = xAt(t);
  const cam: Cam = { x: xAt(Math.max(0, t - 0.3)) - 420, y: 90, z: 1 };
  // jump arc
  let h = 0, sq = 1, drop = 0;
  if (t > 5.0 && t < 5.4) {
    const k = sstep((t - 5.0) / 0.4);
    drop = 70 * k;
    sq = 1 - 0.06 * k;
  } else if (t >= 5.4 && t < 6.2) {
    const u = (t - 5.4) / 0.8;
    h = 4 * 210 * u * (1 - u);
    sq = 1 + 0.08 * Math.sin(Math.PI * u);
  } else if (t >= 6.2 && t < 6.7) {
    const k = (t - 6.2) / 0.5;
    sq = 1 - 0.2 * Math.exp(-k * 5) * Math.cos(k * 8) * (1 - k * 0.3);
    drop = 60 * Math.exp(-k * 4);
  }
  const kind: GaitKind = t >= 6.2 ? "run" : "strut";
  const gp = gait(x - 300, kind);
  const v = vAt(t);
  const idl = idle(t, 3);
  let pose: Partial<Pose> = mixPose(idl, gp, sstep(v / 60));
  const panting = t > 9.8 && t < 10.7;
  if (panting) {
    pose = { ...idl, lean: 0.5 + Math.sin(t * 12) * 0.03, hipDrop: 40, nod: 0.8, A: { a: [0.3, 0.2], hand: "grip" }, B: { a: [0.3, 0.2], hand: "grip" } };
  }
  if (t > 5.0 && t < 6.2) {
    const air = t >= 5.4;
    pose = { ...pose, hipDrop: air ? 0 : drop, A: air ? { a: [2.7, 0.3], hand: "open" } : { a: [-0.9, 0.5], hand: "fist" }, B: air ? { a: [2.7, 0.3], hand: "open" } : { a: [-0.9, 0.5], hand: "fist" },
      fA: air ? { x: 30, lift: 45 + h * 0.2 } : { x: 6, lift: 0 }, fB: air ? { x: -10, lift: 60 + h * 0.2 } : { x: -6, lift: 0 }, lean: air ? 0.15 : 0.3 };
  }
  if (t >= 6.2 && t < 6.7) pose = { ...pose, hipDrop: drop + 8 };
  const talking = t > 10.8 && t < 12.7;
  if (t > 10.7) {
    pose = { ...idl, lean: 0.05 + (talking ? Math.sin(t * 20) * 0.01 : 0), A: { a: [1.4 + Math.sin(t * 6) * 0.1, 0.15], hand: "point" }, B: { a: [0.6, -1.6], hand: "fist" }, nod: 0.1 };
  }
  const hair: [number, number] = [-Math.min(40, v * 0.06) + gust(t) * 4, -Math.min(14, v * 0.03) + Math.sin(t * 20) * (v > 200 ? 4 : 1)];
  const gx = x - lerp(520, 300, sstep((t - 6.5) / 3.2));
  const showGoat = t > 4.0;
  withCam(ctx, cam, g, () => {
    market(ctx, {
      g, cam, tile: true, crowd: 0.6, reactAt: x,
      action: () => {
        if (showGoat) {
          const gd = Math.max(0, gx - 200) * 1;
          const gv = t > 6.4 ? 1 : 0;
          const gp = { x: gx, y: GROUND + 24, s: 1.1, flip: 1, tag: true, turn: 0.2, swing: spring((tt) => Math.sin(tt * 9) * 0.25 * gv, t, 4, 0.2), ...(goatGait(gd * gv) as object) };
          drawGoat(ctx, gp, testGoat(t), E, t);
        }
        // dust bursts at planted run steps, kicked back by the wind-less run
        if (t > 6.5 && t < 9.9 && v > 150) {
          for (let i = 0; i < 6; i++) {
            const ph = fract(t * 3.2 + i / 6);
            ctx.fillStyle = `rgba(220,190,140,${0.55 * (1 - ph)})`;
            blob(ctx, x - 40 - ph * 150, GROUND + 4 - ph * 36, 10 + ph * 22, 8 + ph * 12, ctx.fillStyle as string, null);
          }
        }
        const p: Pose = { x, y: GROUND - h, s: 1.2, flip: 1, ...pose, sq, hairD: hair, clothD: [-v * 0.03, 0], lift: h, shades: 99 } as Pose;
        p.shades = t < 10.5 ? 0 : 99;
        drawHuman(ctx, IFAT, p, testFace(t), E, t);
      },
    });
  });
  // test captions
  const caps: [number, number, string][] = [
    [0, 1.6, "১) আইডল: শ্বাস, ওজন বদল, ব্লিঙ্ক"], [1.6, 4.7, "২) হাঁটা: পা মাটিতে গাঁথা, উল্টো হাত দোলে"], [5.0, 6.7, "৩) লাফ: প্রস্তুতি → ওঠা → ল্যান্ডিং স্কোয়াশ"],
    [6.7, 9.8, "৪) দৌড়: দুই পা শূন্যে, চুল/ধুলো, ছাগল তাড়া করছে"], [9.8, 10.7, "৫) হাঁপানো"], [10.7, 13.2, "৬) এক্সপ্রেশন ঢাল + লিপ-সিঙ্ক"],
  ];
  const c = caps.find((x) => t >= x[0] && t < x[1]);
  if (c) {
    box(ctx, 60, 120, W - 120, 84, "rgba(20,13,34,0.75)", 24, null, 0);
    text(ctx, c[2], W / 2, 162, 36, "#ffe14a", { stroke: "", weight: 800 });
  }
  if (t > 10.7 && t < 12.9) drawSub(ctx, "পনেরো লাখের ছাগল!", 1690, { size: 62 });
};

// ------------------------------------------------------------------ CHARACTER SHEET
interface SheetChar {
  name: string;
  sub: string;
  spec: HumanSpec;
  states: [string, string][];
  notes: string[];
}
const SHEET: SheetChar[] = [
  { name: "ইফাত", sub: "Ifat — গর্বিত, ভিডিও-পাগল তরুণ", spec: IFAT, states: [["নিউট্রাল (সানগ্লাস)", "proud:3"], ["গর্ব ১০/১০", "proud:10+joy:3"], ["স্মার্ক", "smirk:8"], ["আতঙ্ক", "fear:8"], ["শক", "shock:8"], ["গলে যাওয়া", "melt:10"], ["দুঃখ", "sad:8"], ["কান্না", "cry:9"]], notes: ["লাল জ্যাকেট, সাদা টি, নীল জিন্স, সাদা স্নিকার", "সোনালি চেইন (দোলে), কালো-সোনালি সানগ্লাস", "চুলের কুইফ — গতির সাথে পেছনে লেগে যায়", "অভ্যাস: ডান ভ্রু বেশি ওঠে, ডান ঠোঁট আগে হাসে"] },
  { name: "মতিউর সাহেব", sub: "Motiur — কড়া, গম্ভীর কর্মকর্তা", spec: MOTIUR, states: [["নিউট্রাল", "determined:3"], ["সন্দেহ", "suspicion:8"], ["রাগ", "anger:8"], ["অস্বস্তি", "shame:6"], ["শক", "shock:7"], ["ভাবনা", "think:7"], ["দুঃখ", "sad:7"], ["দুশ্চিন্তা", "worry:8"]], notes: ["নীলচে-সবুজ স্যুট, সাদা শার্ট, লাল টাই", "মোটা ফ্রেমের চশমা, পাকা গোঁফ", "অভ্যাস: অনুভূতি লুকায় — চোয়াল শক্ত, চোখ কাঁপে", "ভারী গড়ন: হাঁটায় ওজন বোঝা যায়"] },
];
const GOAT_STATES: [string, string][] = [["ভাবলেশহীন", "deadpan"], ["আত্মতৃপ্ত", "smug"], ["শক", "shock"], ["বিরক্ত", "annoyed"], ["ম্যা-এ-এ", "bleat"], ["বিচার", "judge"], ["চিবোচ্ছে", "chew"], ["চশমা-সহ", "smug"]];
const CAST: [string, HumanSpec][] = [["বিক্রেতা", VENDOR], ["চাচা", CHACHA], ["চা-কাকু", KAKU], ["কন্ডাক্টর", CONDUCTOR], ["যাত্রী", PASSENGER], ["উপস্থাপিকা", ANCHOR], ["দাদি", DADI], ["কর্মকর্তা", OFFICER], ["সহকর্মী", COLLEAGUE], ["ছোট্ট ইফাত", KID_IFAT]];
const faceCache = new Map<string, (t: number) => ReturnType<ReturnType<typeof makeFace>>>();
const getFace = (id: string, spec: string, seed: number) => {
  const k = id + spec;
  let f = faceCache.get(k);
  if (!f) {
    f = makeFace([[0, spec]], { seed, habit: id === "ifat" ? { browR: 0.1, smirk: 0.12 } : {} });
    faceCache.set(k, f);
  }
  return f;
};
export const SHEET_PAGES = ["ইফাত", "মতিউর", "ছাগল", "সাপোর্টিং কাস্ট"];
export function renderSheet(ctx: Ctx, t: number, page: number) {
  ctx.fillStyle = "#f7f0df";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(120,100,140,0.16)";
  ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  box(ctx, 0, 0, W, 190, "#2b1a4a", 0, null, 0);
  const title = page === 2 ? "ছাগল — নীরব কমেডিয়ান 🐐" : page === 3 ? "সাপোর্টিং কাস্ট" : SHEET[page].name;
  const sub = page === 2 ? "Goat — দাম ১৫ লাখ, মুখে অবজ্ঞা, চোখে স্থির দৃষ্টি" : page === 3 ? "ভিড়ের মুখেও আছে আসল অভিব্যক্তি" : SHEET[page].sub;
  text(ctx, "ক্যারেক্টার শিট — " + title, W / 2, 75, 58, "#ffe14a", { lw: 10 });
  text(ctx, sub, W / 2, 140, 34, "#ffffff", { stroke: "", weight: 700 });
  const env = E;
  if (page <= 1) {
    const ch = SHEET[page];
    const views: [string, number, Partial<Pose>][] = [
      ["সামনে (FRONT)", 190, { turn: 0 }],
      ["পাশে (SIDE)", 540, { turn: 1 }],
      ["পেছনে (BACK)", 890, { turn: 0, back: true }],
    ];
    ctx.strokeStyle = "#b9a9c9";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(40, 820);
    ctx.lineTo(W - 40, 820);
    ctx.stroke();
    for (const [label, x, extra] of views) {
      const p: Pose = { x, y: 820, s: 0.95, flip: 1, ...idle(t, ch.spec.seed), ...extra, shades: page === 0 ? 0 : 99, hairD: [Math.sin(t * 2) * 2, 1], clothD: [Math.sin(t * 2) * 3, 0] } as Pose;
      if (extra.turn === 1) {
        p.A = { a: [0.15, 0.25], hand: "relax" };
        p.B = { a: [0.15, 0.25], hand: "relax" };
      }
      drawHuman(ctx, ch.spec, p, getFace(ch.spec.id, "deadpan:2+proud:3", ch.spec.seed)(t), env, t);
      text(ctx, label, x, 870, 30, "#2b1a4a", { stroke: "", weight: 800 });
    }
    // face states 4x2
    text(ctx, "ফেস স্টেট (সব ট্রানজিশন-সহ, স্টিকার-সোয়াপ নয়)", W / 2, 930, 34, "#2b1a4a", { stroke: "", weight: 800 });
    ch.states.forEach(([label, spec], i) => {
      const cx = 135 + (i % 4) * 270,
        cy = 1070 + Math.floor(i / 4) * 300;
      ctx.save();
      rrect(ctx, cx - 125, cy - 120, 250, 250, 24);
      ctx.fillStyle = ["#ffe3a8", "#cfe8ff", "#ffd1dc", "#d9f2c9"][i % 4];
      ctx.fill();
      ctx.clip();
      const sc = 1.6;
      const p: Pose = { x: cx, y: cy + 387 * sc * ch.spec.H + 4, s: sc, flip: 1, ...idle(t, 3), turn: 0.1, shades: page === 0 && i === 0 ? 0 : 99, noShadow: true } as Pose;
      drawHuman(ctx, ch.spec, p, getFace(ch.spec.id, spec, ch.spec.seed)(t + i * 0.37), env, t);
      ctx.restore();
      rrect(ctx, cx - 125, cy - 120, 250, 250, 24);
      ctx.lineWidth = 5;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      text(ctx, label, cx, cy + 150, 26, "#2b1a4a", { stroke: "", weight: 800 });
    });
    ch.notes.forEach((n, i) => text(ctx, "• " + n, 60, 1650 + i * 56, 30, "#2b1a4a", { stroke: "", weight: 700, align: "left" }));
  } else if (page === 2) {
    const views: [string, number, number, number][] = [["সামনে-মুখ (FRONT STARE)", 300, 0, 1], ["পাশে (SIDE)", 760, 0.9, 1], ["ঘাড় ঘোরানো (TURN AWAY)", 760, -0.9, -1]];
    ctx.strokeStyle = "#b9a9c9";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(40, 820);
    ctx.lineTo(W - 40, 820);
    ctx.stroke();
    void views;
    drawGoat(ctx, { x: 560, y: 700, s: 0.8, flip: -1, tag: true, turn: 0, swing: Math.sin(t * 2) * 0.08, tail: 0.1 }, makeGoatFace([[0, "deadpan"]], 5)(t), env, t);
    drawGoat(ctx, { x: 300, y: 830, s: 0.7, flip: 1, tag: false, turn: 0.9, cuffs: false, swing: Math.sin(t * 2) * 0.08 }, makeGoatFace([[0, "judge"]], 5)(t), env, t);
    drawGoat(ctx, { x: 880, y: 830, s: 0.7, flip: 1, tag: false, turn: -0.9, nod: 0.3, swing: Math.sin(t * 2) * 0.08 }, makeGoatFace([[0, "smug"]], 5)(t), env, t);
    text(ctx, "সামনে-মুখ", 560, 745, 28, "#2b1a4a", { stroke: "", weight: 800 });
    text(ctx, "পাশে", 300, 870, 28, "#2b1a4a", { stroke: "", weight: 800 });
    text(ctx, "ঘাড় ঘোরানো", 880, 870, 28, "#2b1a4a", { stroke: "", weight: 800 });
    GOAT_STATES.forEach(([label, spec], i) => {
      const cx = 135 + (i % 4) * 270,
        cy = 1070 + Math.floor(i / 4) * 300;
      ctx.save();
      rrect(ctx, cx - 125, cy - 120, 250, 250, 24);
      ctx.fillStyle = ["#ffe3a8", "#cfe8ff", "#ffd1dc", "#d9f2c9"][i % 4];
      ctx.fill();
      ctx.clip();
      const sc = 1.15;
      drawGoat(ctx, { x: cx - 176 * sc, y: cy + 314 * sc + 10, s: sc, flip: 1, tag: false, turn: 0, shades: i === 7 ? 1 : 0, noShadow: true }, makeGoatFace([[0, spec]], 5)(t + i * 0.4), env, t);
      ctx.restore();
      rrect(ctx, cx - 125, cy - 120, 250, 250, 24);
      ctx.lineWidth = 5;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      text(ctx, label, cx, cy + 150, 26, "#2b1a4a", { stroke: "", weight: 800 });
    });
    ["ক্রিম সাদা গা, ক্যারামেল ছোপ, সোনালি ঘণ্টা (দোলে)", "গলায় লাল ট্যাগ — 'EMI সুবিধা নেই' (ছোট অক্ষরে)", "অর্ধেক-ঢাকা চোখ, ধীর ব্লিঙ্ক — সবচেয়ে নির্লিপ্ত চরিত্র", "ট্যাগ বদলে শেষে হাতকড়া; সানগ্লাস কোথা থেকে এল কেউ জানে না"].forEach((n, i) => text(ctx, "• " + n, 60, 1650 + i * 56, 30, "#2b1a4a", { stroke: "", weight: 700, align: "left" }));
  } else {
    CAST.forEach(([name, spec], i) => {
      const cx = 108 + (i % 5) * 216,
        base = i < 5 ? 780 : 1380;
      const p: Pose = { x: cx, y: base, s: 0.42, flip: 1, ...idle(t, spec.seed), turn: 0.1 } as Pose;
      if (i === 9) p.s = 0.5;
      drawHuman(ctx, spec, p, getFace(spec.id, ["polite:4", "think:5", "bored:4", "confused:5", "awe:6", "polite:5", "worry:5", "determined:5", "smirk:4", "joy:8"][i], spec.seed)(t), env, t);
      text(ctx, name, cx, base + 50, 28, "#2b1a4a", { stroke: "", weight: 800 });
    });
    ctx.strokeStyle = "#b9a9c9";
    ctx.lineWidth = 4;
    for (const y of [780, 1380]) {
      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(W - 30, y);
      ctx.stroke();
    }
    text(ctx, "ভিড়ের প্রতিটি মুখের নিজস্ব অভিব্যক্তি-ঘড়ি আছে — কেউ ফাঁকা ম্যানেকুইন নয়", W / 2, 1600, 30, "#2b1a4a", { stroke: "", weight: 800 });
  }
  void kf; void noise; void grade; void limb; void shade; void wrapLines; void ifatFace; void shadesAt; void lerp;
}
