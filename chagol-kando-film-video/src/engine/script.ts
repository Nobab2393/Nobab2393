// Story script: narration sentences (auto-chained timings), dialogue, on-screen text, SFX cues, shot timeline.
export interface Sent {
  text: string;
  t0: number;
  t1: number;
}
export interface Dialogue {
  who: "ifat" | "motiur";
  text: string;
  t0: number;
  t1: number;
  energy: number;
}
const CPS = 15.5; // estimated narration speed (chars/sec) used for timeline layout
const clean = (s: string) => s.replace(/\*\*/g, "");
const durOf = (s: string) => Math.max(1.0, clean(s).length / CPS);
function chain(start: number, items: [string, number?][]): Sent[] {
  let t = start;
  return items.map(([text, gap]) => {
    const t0 = t;
    const t1 = t0 + durOf(text);
    t = t1 + (gap ?? 0.4);
    return { text, t0, t1 };
  });
}

const hook = chain(0.5, [
  ["এই ছাগলটার দাম **পনেরো লাখ** টাকা।", 0.5],
  ["এই ছাগলটাই একজন বাবাকে দিয়ে নিজের ছেলেকে **অস্বীকার** করিয়েছিল।", 0.5],
  ["ছাগলের এত ক্ষমতা, অথচ সে শুধু **ঘাস** খায়।"],
]);
const TL: Record<string, [number, number]> = {};
TL.hook = [0, 3.2];
TL.b1 = [3.2, hook[2].t1 + 0.5];
TL.b2 = [TL.b1[1], TL.b1[1] + 4.2];
TL.b3 = [TL.b2[1], TL.b2[1] + 6.4];
const d1: Dialogue = { who: "ifat", text: "পনেরো লাখের ছাগল, বারো লাখে পেয়ে গেছি!", t0: TL.b3[0] + 1.3, t1: TL.b3[0] + 1.3 + 3.3, energy: 1.1 };
const vo2 = chain(TL.b3[1] + 0.2, [
  ["২০২৪ সাল।", 0.3],
  ["ইফাত ভিডিওটা ছাড়ল।", 0.4],
  ["ভাবল, মানুষ বলবে **‘বাহ, কী বড়লোক!’**", 0.4],
  ["মানুষ আসলেই কিছু একটা বলল।", 0.4],
  ["শুধু **‘বাহ’** শব্দটা ছিল না।"],
]);
TL.b4 = [TL.b3[1], vo2[4].t1 + 1.6];
const vo3 = chain(TL.b4[1] + 0.3, [
  ["ভিডিও **ভাইরাল**।"],
  ["কিন্তু মানুষ ছাগলের দিকে তাকাল না।"],
  ["তারা তাকাল ছাগলের মালিকের **বাবার** দিকে।"],
  ["জানা গেল, বাবা **রাজস্ব বিভাগের** বড় কর্মকর্তা।"],
  ["সরকারি বেতনে **পনেরো লাখের** ছাগল?"],
  ["হিসাবটা মিলছিল না।"],
  ["ছাগলও মেলাতে পারত না, সে শুধু অঙ্কে **কাঁচা**।"],
]);
TL.o1 = [vo3[0].t0 - 0.3, vo3[0].t0 + 5.6];
TL.o2 = [TL.o1[1], TL.o1[1] + 3.0];
TL.o2b = [TL.o2[1], TL.o2[1] + 3.0];
TL.o3 = [TL.o2b[1], TL.o2b[1] + 3.2];
TL.o4 = [TL.o3[1], Math.max(TL.o3[1] + 4.4, vo3[6].t1 + 1.8)];
TL.r1 = [TL.o4[1], TL.o4[1] + 2.6];
TL.sil = [TL.r1[1], TL.r1[1] + 1.3];
TL.r2 = [TL.sil[1], TL.sil[1] + 0.8];
const d2: Dialogue = { who: "motiur", text: "ও আমার ছেলে না!", t0: TL.r2[1] - 0.1, t1: TL.r2[1] + 1.55, energy: 1.5 };
TL.r3 = [d2.t1 + 0.2, d2.t1 + 3.6];
TL.r3b = [TL.r3[1], TL.r3[1] + 2.0];
const vo4 = chain(TL.r3b[0] + 0.5, [
  ["তখন টিভিতে এসে বাবা বললেন: **‘ও আমার ছেলে না।’**", 0.5],
  ["ছেলেটা তখন নিজের বাবার মুখে নিজের **পরিচয়** শুনছিল।", 0.5],
  ["বাবার **দাবি**, ছেলেটি তাঁর দ্বিতীয় স্ত্রীর সন্তান।", 0.5],
  ["ভাবো একবার, বাবা-ছেলের সম্পর্ক টিকল না, কিন্তু **ছাগলের দর-দাম** ঠিকই টিকে গেল।"],
]);
TL.album = [TL.r3b[1], TL.r3b[1] + 4.0];
TL.cry = [TL.album[1], vo4[3].t1 + 1.0];
const vo5 = chain(TL.cry[1] + 0.3, [
  ["এরপর যা হলো, সেটা আর **কমেডি** থাকল না।", 0.4],
  ["পদ থেকে সরানো, তদন্ত, মামলা।", 0.4],
  ["সম্পদের অভিযোগ উঠল, যা **তদন্তাধীন**।", 0.4],
  ["আর সবচেয়ে বড় ঠাট্টা কী জানো?", 0.5],
  ["ছাগলটা **কেনাই হয়নি**।", 0.4],
  ["দেওয়া হয়েছিল মাত্র **এক লাখ** টাকা বায়না।", 0.4],
  ["এক লাখ টাকার বায়নায় একটা **ক্যারিয়ার**, একটা **পরিবার** আর একটা **পরিচয়** ধসে গেল।", 1.0],
  ["ছাগলের ক্ষতি? **শূন্য**।"],
]);
TL.f1 = [TL.cry[1], TL.cry[1] + 3.0];
TL.f1b = [TL.f1[1], TL.f1[1] + 4.8];
TL.f2 = [TL.f1b[1], TL.f1b[1] + 2.8];
TL.f3 = [TL.f2[1], TL.f2[1] + 5.6];
TL.f4 = [TL.f3[1], Math.max(TL.f3[1] + 4.6, vo5[7].t1 + 0.9)];
const vo6 = chain(TL.f4[1] + 0.4, [
  ["পনেরো লাখের ছাগলের গল্পে বাবা হারালেন **চাকরি**, ছেলে হারাল **বাবাকে**, আর ছাগল হারাল **কিছুই না**।", 0.5],
  ["সে আজও হাটে দাঁড়িয়ে **হাসছে**।", 0.5],
  ["শিক্ষা একটাই: ভিডিও বানানোর আগে **হিসাবটা** মিলিয়ে নিয়ো।", 0.4],
  ["নইলে ক্যামেরার সামনে ছাগল যত শান্ত, ক্যামেরার পেছনে বিপদ তত বড়।", 0.5],
  ["তোমার মতে দোষ কার বেশি, ছেলের নাকি বাবার? **কমেন্টে বলো।**"],
]);
TL.e1 = [vo6[0].t0 - 0.4, vo6[1].t0 - 0.2];
TL.e2 = [TL.e1[1], vo6[4].t1 + 0.7];
TL.end = [TL.e2[1], TL.e2[1] + 2.6];
export const TOTAL = TL.end[1];
export { TL };

export const VO: Sent[] = [...hook, ...vo2, ...vo3, ...vo4, ...vo5, ...vo6];
export const DIALOGUE: Dialogue[] = [d1, { ...d2 }];
export const VO_BLOCKS = { hook, vo2, vo3, vo4, vo5, vo6 };

export interface Ost {
  t0: number;
  t1: number;
  lines: { s: string; c?: string }[];
  y?: number;
  size?: number;
}
export const OST: Ost[] = [
  { t0: 0.35, t1: 3.2, lines: [{ s: "একটা ছাগলের দাম", c: "#ffe14a" }, { s: "১৫ লাখ?! 😱", c: "#ff3b3b" }], y: 330, size: 78 },
  { t0: TL.o4[0] + 0.3, t1: TL.o4[1] - 0.2, lines: [{ s: "এত টাকা এলো", c: "#ffe14a" }, { s: "কোথা থেকে? 🤔", c: "#ff3b3b" }], y: 250, size: 70 },
  { t0: TL.f3[0] + 0.1, t1: TL.f3[0] + 3.4, lines: [{ s: "ছাগলটা শেষ পর্যন্ত", c: "#ffe14a" }, { s: "কেনাই হয়নি! 😳", c: "#ff3b3b" }], y: 250, size: 68 },
  { t0: TL.e2[0] + 0.6, t1: TL.e2[1] + 0.2, lines: [{ s: "ছাগলটা আজও", c: "#ffe14a" }, { s: "হাসছে... 🐐", c: "#ffffff" }], y: 250, size: 74 },
];

export interface Cue {
  t: number;
  k: string;
  v?: number;
}
export const CUES: Cue[] = [];
const q = (t: number, k: string, v = 1) => CUES.push({ t, k, v });
const rep = (t0: number, t1: number, per: number, k: string, v = 1) => {
  for (let t = t0; t < t1; t += per) q(t, k, v);
};
q(0.45, "bleat", 0.8);
q(1.3, "shutter");
q(2.1, "shutter");
const b1 = TL.b1[0];
q(b1 + 0.7, "ping");
q(b1 + 1.5, "ping");
q(b1 + 2.3, "ping");
q(b1 + 3.1, "slap");
q(b1 + 3.15, "bell");
q(TL.b1[1] - 1.9, "pop");
const b2 = TL.b2[0];
q(b2 + 0.9, "slap");
q(b2 + 2.0, "pop");
q(b2 + 2.5, "ding");
q(b2 + 3.6, "wah", 0.6);
const b3 = TL.b3[0];
q(b3 + 0.35, "whoosh", 0.7);
q(b3 + 0.7, "shutter");
q(d1.t1 + 0.35, "ping");
q(d1.t1 + 0.4, "ding");
q(d1.t1 + 1.9, "bleat", 0.7);
rep(TL.b4[0] + 1.0, TL.b4[1] - 2.2, 0.5, "ping", 0.6);
q(TL.b4[1] - 1.2, "sting", 0.8);
rep(TL.o1[0], TL.o1[0] + 3.4, 0.32, "ping", 0.6);
q(TL.o1[0] + 3.6, "whoosh");
q(TL.o2[0] + 1.2, "clink");
q(TL.o2[0] + 2.2, "clink", 0.7);
q(TL.o2b[0] + 0.3, "bell");
q(TL.o2b[0] + 1.9, "pop");
rep(TL.o3[0] + 0.2, TL.o3[1] - 0.2, 0.55, "buzz", 0.7);
q(TL.o3[1] - 0.8, "wah", 0.6);
rep(TL.o4[0] + 1.2, TL.o4[1], 0.5, "tick");
q(TL.o4[0] + 1.45, "tock");
q(TL.r1[0], "jingle");
rep(TL.r1[0] + 0.3, TL.r1[1], 0.35, "shutter", 0.6);
q(TL.sil[0] + 0.05, "fly");
q(d2.t1 + 0.05, "thud");
q(TL.r3[0] + 0.1, "gasp");
q(TL.r3[0] + 1.9, "pop");
q(TL.r3b[0] + 1.0, "bleat", 0.4);
q(TL.album[0] + 0.3, "flip");
q(TL.album[0] + 1.5, "flip");
q(TL.album[0] + 2.7, "flip");
q(TL.f1[0] + 0.55, "screw");
q(TL.f1[0] + 1.3, "screw");
q(TL.f1[0] + 2.3, "thud");
rep(TL.f1b[0] + 0.3, TL.f1b[0] + 3.0, 0.5, "step", 0.8);
q(TL.f1b[0] + 3.2, "ding");
rep(TL.f2[0] + 0.3, TL.f2[1], 0.6, "paper", 0.7);
rep(TL.f3[0] + 0.2, TL.f3[0] + 2.2, 0.5, "whoosh", 0.7);
q(TL.f3[1] - 0.6, "bleat", 0.35);
q(TL.e1[0] + 0.3, "bleat", 0.7);
q(TL.e2[0] + 1.0, "clink", 0.6);
q(TL.e2[0] + 2.6, "clink", 0.6);
q(vo6[1].t0 + 0.7, "pop");
q(TL.e2[1] - 0.3, "bleat", 0.6);
CUES.sort((a, b) => a.t - b.t);

export const KEY_COLOR = "#ffe14a";
