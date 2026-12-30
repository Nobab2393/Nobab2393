import { Ctx, clamp, smooth, seg, V2 } from "./util";
import { Env, W, H, txt, FONT } from "./world";
import { LIGHT_HAAT, LIGHT_OFFICE, LIGHT_STUDIO, LIGHT_DARK, D_IFAT, D_MOTI } from "./cast";
import { shotHook, shotFilm, shotChacha, shotDialogue, shotCrowd, shotPhone, shotTea, shotBus, shotMelt, shotOffice } from "./shotsA";
import { shotStudio, shotCollage, shotAlbum, shotIfatTV, shotPlate, shotCorridor, shotInvestigate, shotHeadlines, shotDark, shotEnding } from "./shotsB";
import { AmbientKind } from "./audio";

export const TOTAL = 122;
export const END_CARD = 119.8;

interface Shot { t0: number; t1: number; fn: (e: Env) => void; light: V2; amb: AmbientKind; cast: number; name: string }
export const SHOTS: Shot[] = [
  { t0: 0, t1: 8.4, fn: shotHook, light: LIGHT_HAAT, amb: "haat", cast: 50, name: "Hook – হাট" },
  { t0: 8.4, t1: 12, fn: shotFilm, light: LIGHT_HAAT, amb: "haat", cast: 50, name: "ভিডিও করছে" },
  { t0: 12, t1: 16, fn: shotChacha, light: LIGHT_HAAT, amb: "haat", cast: 50, name: "চাচার হিসাব" },
  { t0: 16, t1: 21, fn: shotDialogue, light: LIGHT_HAAT, amb: "haat", cast: 50, name: "ইফাতের ডায়লগ" },
  { t0: 21, t1: 26, fn: shotCrowd, light: LIGHT_HAAT, amb: "haat", cast: 50, name: "জনতা + ছাগলের রিঅ্যাকশন" },
  { t0: 26, t1: 31, fn: shotPhone, light: LIGHT_HAAT, amb: "phone", cast: 0, name: "ভিউ কাউন্টার" },
  { t0: 31, t1: 35, fn: shotTea, light: LIGHT_HAAT, amb: "tea", cast: 36, name: "চায়ের দোকান" },
  { t0: 35, t1: 39, fn: shotBus, light: LIGHT_HAAT, amb: "bus", cast: 20, name: "বাস" },
  { t0: 39, t1: 42.5, fn: shotMelt, light: LIGHT_HAAT, amb: "haat", cast: 50, name: "ইফাত গলে যায়" },
  { t0: 42.5, t1: 48, fn: shotOffice, light: LIGHT_OFFICE, amb: "office", cast: 30, name: "মতিউর সাহেব" },
  { t0: 48, t1: 56, fn: shotStudio, light: LIGHT_STUDIO, amb: "studio", cast: 20, name: "টিভি স্টুডিও" },
  { t0: 56, t1: 60.3, fn: shotCollage, light: LIGHT_HAAT, amb: "studio", cast: 20, name: "দেশ শকড" },
  { t0: 60.3, t1: 65, fn: shotAlbum, light: LIGHT_OFFICE, amb: "none", cast: 10, name: "অ্যালবাম" },
  { t0: 65, t1: 71, fn: shotIfatTV, light: LIGHT_OFFICE, amb: "studio", cast: 20, name: "ইফাত ভেঙে পড়ে" },
  { t0: 71, t1: 75, fn: shotPlate, light: LIGHT_OFFICE, amb: "office", cast: 30, name: "নেমপ্লেট" },
  { t0: 75, t1: 81, fn: shotCorridor, light: LIGHT_OFFICE, amb: "office", cast: 30, name: "করিডোর + লিফট" },
  { t0: 81, t1: 86, fn: shotInvestigate, light: LIGHT_OFFICE, amb: "office", cast: 30, name: "তদন্ত অফিস" },
  { t0: 86, t1: 91, fn: shotHeadlines, light: LIGHT_HAAT, amb: "haat", cast: 80, name: "হেডলাইন + একা ছাগল" },
  { t0: 91, t1: 98.5, fn: shotDark, light: LIGHT_DARK, amb: "dark", cast: 0, name: "অন্ধকার ঘর" },
  { t0: 98.5, t1: TOTAL + 1, fn: shotEnding, light: LIGHT_HAAT, amb: "haat", cast: 50, name: "লুপ ট্র্যাপ" },
];

/* ───────── voice-over ───────── */
export interface VOLine { t0: number; t1: number; text: string; who: "narr" | "ifat" | "moti" }
export const VO: VOLine[] = [
  { t0: 0.3, t1: 2.7, text: "এই ছাগলটার দাম *পনেরো লাখ* টাকা।", who: "narr" },
  { t0: 2.9, t1: 6.0, text: "এই ছাগলটাই একজন বাবাকে দিয়ে নিজের ছেলেকে *অস্বীকার* করিয়েছিল।", who: "narr" },
  { t0: 6.2, t1: 8.4, text: "ছাগলের এত ক্ষমতা, অথচ সে শুধু *ঘাস* খায়।", who: "narr" },
  { t0: 8.6, t1: 11.6, text: "*২০২৪* সাল। ইফাত ভিডিওটা ছাড়ল।", who: "narr" },
  { t0: 12.0, t1: 15.2, text: "ভাবল, মানুষ বলবে ‘বাহ, কী বড়লোক!’", who: "narr" },
  { t0: 16.6, t1: 19.9, text: "পনেরো লাখের ছাগল, *বারো লাখে* পেয়ে গেছি!", who: "ifat" },
  { t0: 21.2, t1: 25.6, text: "মানুষ আসলেই কিছু একটা বলল। শুধু ‘*বাহ*’ শব্দটা ছিল না।", who: "narr" },
  { t0: 26.2, t1: 29.5, text: "ভিডিও *ভাইরাল*। কিন্তু মানুষ ছাগলের দিকে তাকাল না।", who: "narr" },
  { t0: 29.8, t1: 36.5, text: "তারা তাকাল ছাগলের মালিকের *বাবার* দিকে। জানা গেল, বাবা রাজস্ব বিভাগের বড় কর্মকর্তা।", who: "narr" },
  { t0: 36.8, t1: 40.6, text: "সরকারি বেতনে পনেরো লাখের ছাগল? *হিসাবটা মিলছিল না।*", who: "narr" },
  { t0: 40.8, t1: 44.4, text: "ছাগলও মেলাতে পারত না, সে শুধু *অঙ্কে কাঁচা।*", who: "narr" },
  { t0: 48.2, t1: 51.0, text: "তখন টিভিতে এসে বাবা বললেন:", who: "narr" },
  { t0: 53.0, t1: 54.7, text: "ও আমার *ছেলে না!*", who: "moti" },
  { t0: 56.3, t1: 60.3, text: "ছেলেটা তখন নিজের বাবার মুখে নিজের *পরিচয়* শুনছিল।", who: "narr" },
  { t0: 60.6, t1: 64.4, text: "বাবার *দাবি*, ছেলেটি তাঁর দ্বিতীয় স্ত্রীর সন্তান।", who: "narr" },
  { t0: 64.8, t1: 70.8, text: "ভাবো একবার, বাবা-ছেলের সম্পর্ক টিকল না, কিন্তু *ছাগলের দর-দাম* ঠিকই টিকে গেল।", who: "narr" },
  { t0: 71.2, t1: 75.6, text: "এরপর যা হলো, সেটা আর কমেডি থাকল না। *পদ থেকে সরানো, তদন্ত, মামলা।*", who: "narr" },
  { t0: 75.9, t1: 79.4, text: "সম্পদের অভিযোগ উঠল, যা *তদন্তাধীন।*", who: "narr" },
  { t0: 81.3, t1: 83.6, text: "আর সবচেয়ে বড় ঠাট্টা কী জানো?", who: "narr" },
  { t0: 86.2, t1: 91.0, text: "ছাগলটা *কেনাই হয়নি।* দেওয়া হয়েছিল মাত্র *এক লাখ টাকা* বায়না।", who: "narr" },
  { t0: 91.2, t1: 96.6, text: "এক লাখ টাকার বায়নায় একটা ক্যারিয়ার, একটা পরিবার আর একটা পরিচয় *ধসে গেল।*", who: "narr" },
  { t0: 96.9, t1: 98.4, text: "ছাগলের ক্ষতি? *শূন্য।*", who: "narr" },
  { t0: 99.0, t1: 104.8, text: "পনেরো লাখের ছাগলের গল্পে বাবা হারালেন *চাকরি*, ছেলে হারাল *বাবাকে*, আর ছাগল হারাল *কিছুই না।*", who: "narr" },
  { t0: 105.0, t1: 107.2, text: "সে আজও হাটে দাঁড়িয়ে *হাসছে।*", who: "narr" },
  { t0: 107.4, t1: 111.0, text: "শিক্ষা একটাই: ভিডিও বানানোর আগে *হিসাবটা মিলিয়ে নিয়ো।*", who: "narr" },
  { t0: 111.2, t1: 115.8, text: "নইলে ক্যামেরার সামনে ছাগল যত শান্ত, ক্যামেরার পেছনে *বিপদ* তত বড়।", who: "narr" },
  { t0: 116.0, t1: 119.7, text: "তোমার মতে দোষ কার বেশি, ছেলের নাকি বাবার? *কমেন্টে বলো।*", who: "narr" },
];
export const SPEECH_META: Record<string, { rate: number; pitch: number }> = { narr: { rate: 1.12, pitch: 0.72 }, ifat: { rate: 1.1, pitch: 1.35 }, moti: { rate: 0.95, pitch: 0.6 } };

interface Overlay { t0: number; t1: number; text: string; kind: "hook" | "q" | "alert" | "calm" | "year" }
export const OVERLAYS: Overlay[] = [
  { t0: 0.3, t1: 5.0, text: "একটা ছাগলের দাম ১৫ লাখ?! 😱", kind: "hook" },
  { t0: 8.6, t1: 11.2, text: "২০২৪", kind: "year" },
  { t0: 43.0, t1: 47.6, text: "এত টাকা এলো কোথা থেকে? 🤔", kind: "q" },
  { t0: 86.4, t1: 90.8, text: "ছাগলটা শেষ পর্যন্ত কেনাই হয়নি! 😳", kind: "alert" },
  { t0: 108.0, t1: 119.6, text: "ছাগলটা আজও হাসছে... 🐐", kind: "calm" },
];

/* ───────── SFX timeline ───────── */
type Ev = [number, string, number?];
const evs: Ev[] = [
  [1.0, "bleat", 0.35], [2.2, "shutter", 0.5], [4.8, "shutter", 0.5], [7.0, "bleat", 0.3], [6.4, "chew", 0.3], [6.9, "chew", 0.3], [7.4, "chew", 0.3],
  [8.7, "notif", 0.4], [9.4, "notif", 0.4], [10.45, "bell", 0.6], [10.5, "thud", 0.3], [11.1, "notif", 0.4],
  [12.2, "ooh", 0.4], [13.4, "gasp", 0.4], [14.4, "sting", 0.2], [20.0, "ding", 0.6], [21.5, "ooh", 0.5], [22.3, "pop", 0.3], [24.95, "bleat", 0.35], [25.3, "chew", 0.3], [25.7, "chew", 0.3],
  [26.5, "cha", 0.4], [27.5, "notif", 0.4], [28.6, "ding", 0.5], [29.2, "notif", 0.4], [29.9, "notif", 0.4], [30.4, "notif", 0.4],
  [33.4, "clink", 0.4], [35.2, "bus", 0.5], [37.0, "thud", 0.4],
  [40.0, "melt", 0.5], [41.95, "clink", 0.5], [43.9, "door", 0.7], [47.0, "tick", 0.5], [48.0, "jingle", 0.5], [50.2, "fly", 0.5],
  [54.9, "jingle", 0.7], [54.95, "sting", 0.4], [56.0, "sting", 0.5], [56.05, "gasp", 0.5], [56.65, "pop", 0.5], [57.3, "pop", 0.5], [61.3, "flip", 0.5], [63.4, "ding", 0.4],
  [66.2, "sting", 0.3], [71.3, "screw", 0.5], [72.1, "screw", 0.5], [72.9, "screw", 0.5], [74.5, "thud", 0.6], [80.0, "lift", 0.4], [80.6, "door", 0.5],
  [85.3, "paper", 0.6], [89.0, "chew", 0.3], [89.3, "chew", 0.3], [90.4, "bell", 0.5], [95.5, "thud", 0.2], [97.6, "bleat", 0.12],
  [99.0, "bleat", 0.4], [112.1, "pop", 0.6], [112.2, "ding", 0.5], [117.5, "bleat", 0.35],
];
for (let i = 0; i < 13; i++) evs.push([26.2 + i * 0.12, "counter", 0.5]);
for (let i = 0; i < 8; i++) evs.push([31 + i * 0.5, "tick", 0.25]);
for (let i = 0; i < 12; i++) evs.push([39.0 + i * 0.2, "notif", 0.2]);
for (let i = 0; i < 4; i++) evs.push([46.4 + i * 0.5, i % 2 ? "tock" : "tick", 0.5]);
for (let i = 0; i < 9; i++) evs.push([48.6 + i * 0.0, "flash", 0.0]);
for (const f of [48.6, 49.05, 49.35, 50.2, 54.85, 55.1, 55.3, 55.62, 55.85]) evs.push([f, "flash", 0.5], [f + 0.02, "shutter", 0.3]);
for (let i = 0; i < 6; i++) evs.push([91.5 + i * 1.0, i % 2 ? "tock" : "tick", 0.3]);
for (let i = 0; i < 5; i++) evs.push([86.2 + i * 0.85, "whoosh", 0.35]);
for (let i = 0; i < 8; i++) evs.push([100 + i * 2.3, "cuff", 0.15]);
export const SFX: Ev[] = evs.filter((e) => (e[2] ?? 1) > 0).sort((a, b) => a[0] - b[0]);

export function ambientAt(g: number): AmbientKind {
  if (g >= 46.3 && g < 48) return "none";
  if (g >= 51.0 && g < 52.2) return "none";
  if (g >= 121) return "none";
  const s = SHOTS.find((x) => g >= x.t0 && g < x.t1) ?? SHOTS[0];
  return s.amb;
}
export function musicAt(g: number): { on: boolean; energy: number } {
  if (g >= 46.3 && g < 56) return { on: false, energy: 0 };
  if ((g >= 65 && g < 98.5) || g >= 119.8) return { on: false, energy: 0 };
  if (g >= 98.5) return { on: true, energy: 0.1 };
  if (g >= 26 && g < 46.3) return { on: true, energy: 0.7 };
  if (g >= 56 && g < 65) return { on: g < 60.3, energy: 0.2 };
  return { on: true, energy: g < 8.4 ? 0.9 : 0.5 };
}

/* ───────── subtitles ───────── */
function chunkLine(text: string): string[] {
  const parts = text.split(/(?<=[।,?:!])\s+/);
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    const raw = (cur + " " + p).replace(/\*/g, "");
    if (cur && raw.length > 34) {
      out.push(cur);
      cur = p;
    } else cur = cur ? cur + " " + p : p;
  }
  if (cur) out.push(cur);
  // balance emphasis markers across chunk boundaries
  let open = false;
  return out.map((s2) => {
    let r = s2;
    if (open) r = "*" + r;
    const n = (r.match(/\*/g) || []).length;
    open = n % 2 === 1;
    if (open) r += "*";
    return r;
  });
}
const chunkCache = new Map<number, { chunks: string[]; w: number[] }>();
function chunksOf(i: number) {
  let c = chunkCache.get(i);
  if (!c) {
    const chunks = chunkLine(VO[i].text);
    const w = chunks.map((s2) => s2.replace(/\*/g, "").length + 6);
    c = { chunks, w };
    chunkCache.set(i, c);
  }
  return c;
}
export function currentSub(g: number): { text: string; who: string } | null {
  for (let i = 0; i < VO.length; i++) {
    const v = VO[i];
    if (g >= v.t0 - 0.05 && g <= v.t1 + 0.35) {
      const { chunks, w } = chunksOf(i);
      const sum = w.reduce((a, b) => a + b, 0);
      let acc = 0;
      const u = clamp((g - v.t0) / (v.t1 - v.t0));
      for (let k = 0; k < chunks.length; k++) {
        acc += w[k] / sum;
        if (u <= acc) return { text: chunks[k], who: v.who };
      }
      return { text: chunks[chunks.length - 1], who: v.who };
    }
  }
  return null;
}

function drawRich(c: Ctx, text: string, cx: number, y: number, size: number, whoCol?: string) {
  c.font = `800 ${size}px ${FONT}`;
  c.textAlign = "left";
  const maxW = 940;
  const words = text.split(" ");
  // wrap while keeping '*' toggles
  const lines: string[] = [];
  let cur = "";
  let em = false;
  const emAtStart: boolean[] = [];
  let curStartEm = false;
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (c.measureText(test.replace(/\*/g, "")).width > maxW && cur) {
      lines.push(cur);
      emAtStart.push(curStartEm);
      curStartEm = em;
      cur = w;
    } else cur = test;
    em = ((cur.match(/\*/g) || []).length % 2 === 1) !== curStartEm;
  }
  if (cur) {
    lines.push(cur);
    emAtStart.push(curStartEm);
  }
  // recompute emphasis start properly
  let state = false;
  lines.forEach((ln, i) => {
    const startState = state;
    const plain = ln.replace(/\*/g, "");
    const width = c.measureText(plain).width;
    let x = cx - width / 2;
    const yy = y - (lines.length - 1 - i) * size * 1.22;
    // outline pass
    c.lineJoin = "round";
    c.lineWidth = size * 0.26;
    c.strokeStyle = "#14101c";
    c.strokeText(plain, x, yy);
    let st = startState;
    let buf = "";
    const flush = () => {
      if (!buf) return;
      c.fillStyle = st ? "#ffd93a" : whoCol ?? "#ffffff";
      c.fillText(buf, x, yy);
      x += c.measureText(buf).width;
      buf = "";
    };
    for (const ch of ln) {
      if (ch === "*") {
        flush();
        st = !st;
      } else buf += ch;
    }
    flush();
    state = st;
  });
}

/* ───────── overlays: subtitles, on-screen text, badge ───────── */
export function drawOverlays(c: Ctx, g: number) {
  // on-screen call-outs
  for (const o of OVERLAYS) {
    if (g < o.t0 || g > o.t1) continue;
    const k = g - o.t0;
    const pop = k < 0.35 ? 1 + 0.35 * Math.sin((k / 0.35) * Math.PI) * (1 - k / 0.35) : 1;
    const out = clamp((o.t1 - g) / 0.3);
    c.save();
    c.globalAlpha = out;
    if (o.kind === "year") {
      c.translate(980, 190);
      c.scale(pop, pop);
      c.fillStyle = "#ffd23f";
      c.strokeStyle = "#14101c";
      c.lineWidth = 8;
      c.beginPath();
      c.roundRect(-120, -52, 240, 104, 26);
      c.fill();
      c.stroke();
      txt(c, o.text, 0, 24, 70, "#14101c", { sw: 0 });
    } else {
      const y = o.kind === "calm" ? 220 : 230;
      c.translate(W / 2, y);
      c.scale(pop, pop);
      c.rotate(o.kind === "hook" ? Math.sin(g * 12) * 0.012 : 0);
      const fill = o.kind === "calm" ? "#ffffff" : "#ffe03a";
      const stroke = o.kind === "hook" || o.kind === "alert" ? "#b30d1b" : "#14101c";
      c.font = `900 ${o.kind === "hook" ? 84 : 76}px ${FONT}`;
      c.textAlign = "center";
      c.lineJoin = "round";
      c.lineWidth = 30;
      c.strokeStyle = "#14101c";
      const lines = wrapTwo(c, o.text, 960);
      lines.forEach((ln, i) => {
        const yy = i * 96;
        c.lineWidth = 34;
        c.strokeStyle = "#14101c";
        c.strokeText(ln, 0, yy);
        c.lineWidth = 18;
        c.strokeStyle = stroke;
        c.strokeText(ln, 0, yy);
        c.fillStyle = fill;
        c.fillText(ln, 0, yy);
      });
    }
    c.restore();
  }
  // subtitles (VO + dialogue)
  const sub = currentSub(g);
  if (sub) {
    const col = sub.who === "ifat" ? "#ffb05a" : sub.who === "moti" ? "#a9d8ff" : undefined;
    const prefix = sub.who === "ifat" ? "ইফাত: " : sub.who === "moti" ? "মতিউর: " : "";
    c.save();
    drawRich(c, prefix + sub.text, W / 2, 1585, 62, col);
    c.restore();
  }
  // AI + satire badge
  c.save();
  c.globalAlpha = 0.82;
  c.fillStyle = "rgba(20,16,28,0.7)";
  c.beginPath();
  c.roundRect(24, 24, 370, 52, 14);
  c.fill();
  txt(c, "AI-generated · নাট্যরূপায়িত স্যাটায়ার", 40, 59, 26, "#fff", { align: "left", sw: 0, weight: 600 });
  c.restore();
  // end card
  if (g >= END_CARD) {
    const k = smooth((g - END_CARD) / 0.4);
    c.save();
    c.globalAlpha = k;
    c.fillStyle = "rgba(20,12,40,0.55)";
    c.fillRect(0, 1300, W, 620);
    txt(c, "এমন সত্য ঘটনা আরো শুনতে", W / 2, 1470, 66, "#fff", { sw: 14 });
    txt(c, "Follow করো! 🔔", W / 2, 1560, 84, "#ffe03a", { sw: 16 });
    txt(c, "পরের গল্প মিস কোরো না!", W / 2, 1670, 54, "#fff", { sw: 12 });
    txt(c, "নাট্যরূপায়িত স্যাটায়ার। অভিযোগসমূহ তদন্তাধীন।", W / 2, 1860, 32, "#e8e0ff", { sw: 6, weight: 600 });
    c.restore();
  }
}
function wrapTwo(c: Ctx, text: string, maxW: number): string[] {
  if (c.measureText(text).width <= maxW) return [text];
  const words = text.split(" ");
  let best = [text];
  let bestDiff = 1e9;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const d = Math.abs(c.measureText(a).width - c.measureText(b).width);
    if (d < bestDiff) {
      bestDiff = d;
      best = [a, b];
    }
  }
  return best;
}

/* ───────── master render ───────── */
export function shotAt(g: number): Shot {
  return SHOTS.find((x) => g >= x.t0 && g < x.t1) ?? SHOTS[SHOTS.length - 1];
}
export function renderShot(c: Ctx, g: number, s: Shot) {
  const env: Env = { c, g, t: g - s.t0, light: s.light, wind: 1, castLen: s.cast };
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  s.fn(env);
  c.restore();
}
export function renderFull(c: Ctx, g: number) {
  c.fillStyle = "#111";
  c.fillRect(0, 0, W, H);
  const s = shotAt(g);
  renderShot(c, g, s);
  // seamless loop: cross-fade into the very first frame
  if (g > 121.2) {
    c.save();
    c.globalAlpha = clamp((g - 121.2) / 0.8);
    renderShot(c, 0.2, SHOTS[0]);
    c.restore();
  }
  // cuts: tiny white-flash-free "dip" on shot boundaries for readability
  drawOverlays(c, g);
  void seg;
  void D_IFAT;
  void D_MOTI;
}
