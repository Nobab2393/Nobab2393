// Master timeline cues (seconds). Shared by story, scene and audio so everything stays in sync.
export const TOTAL = 30;
export const BPM = 130;
export const BEAT = 60 / BPM;
export const CUE = {
  walkEnd: 3.4,
  sigh: 5.7,
  hand: 6.2,
  thunder1: 9.6,
  tearFall: 12.4,
  thunder2: 13.8,
  wipe: 14.9,
  scratch: 16.0,
  flip: 16.2,
  snap: 16.95,
  drop: 17.0, // phonk beat drops
  paperOut: 17.9,
  fold1: 20.3, fold2: 20.8, fold3: 21.3, fold4: 21.8,
  toss: 22.75,
  beep1: 22.65,
  beep2: 25.55,
  stepOff: 23.4,
  grab: 24.45,
  sip: 25.0,
};
export interface Line {
  id: string; t0: number; t1: number; speech: string; sub: string; energy: number; kind?: "voice" | "beep";
}
// *word* = key word highlighted yellow in the subtitle
export const LINES: Line[] = [
  { id: "l1", t0: 0.5, t1: 5.4, speech: "দেখতে দেখতে দুই হাজার ছাব্বিশ সালটাও শেষের পথে... বছরটা হয়তো অনেকের জন্যই খুব কঠিন ছিল...", sub: "দেখতে দেখতে *২০২৬* সালটাও শেষের পথে... বছরটা হয়তো অনেকের জন্যই *খুব কঠিন* ছিল...", energy: 0.55 },
  { id: "l2a", t0: 6.2, t1: 10.7, speech: "এই পুরো একটা বছরে... আমার কোনো আচরণে, কোনো কথায়, যদি আমি আপনাকে বিন্দুমাত্র কষ্ট দিয়ে থাকি...", sub: "এই পুরো একটা বছরে... আমার কোনো আচরণে, কোনো কথায় যদি আমি আপনাকে *বিন্দুমাত্র কষ্ট* দিয়ে থাকি...", energy: 0.6 },
  { id: "l2b", t0: 11.0, t1: 15.6, speech: "কারো মন ভেঙে থাকি... তবে বছর শেষে, মন থেকে আপনাদের একটা কথাই বলতে চাই...", sub: "কারো *মন ভেঙে* থাকি— তবে বছর শেষে মন থেকে আপনাদের একটা কথাই বলতে চাই...", energy: 0.6 },
  { id: "l3a", t0: 17.3, t1: 19.9, speech: "একটা কাগজ নেন। সেখানে আপনার কষ্টের কথা সুন্দর করে লিখুন...", sub: "একটা *কাগজ* নেন। সেখানে আপনার কষ্টের কথা সুন্দর করে *লিখুন*...", energy: 1.0 },
  { id: "l3b", t0: 20.1, t1: 22.6, speech: "তারপর কাগজটা ভালো করে চার ভাঁজ করে, নিজের", sub: "তারপর কাগজটা ভালো করে *চার ভাঁজ* করে— নিজের", energy: 1.05 },
  { id: "b1", t0: 22.65, t1: 23.2, speech: "পুটকিতে", sub: "*পুটকিতে*", energy: 1.1 },
  { id: "l3c", t0: 23.25, t1: 24.5, speech: "ভরে দে!", sub: "*ভরে দে!*", energy: 1.25 },
  { id: "l4a", t0: 24.8, t1: 25.5, speech: "আমার তাতে", sub: "আমার তাতে", energy: 1.0 },
  { id: "b2", t0: 25.55, t1: 25.95, speech: "বালও", sub: "আমার তাতে *বালও*", energy: 1.1 },
  { id: "l4b", t0: 26.0, t1: 27.3, speech: "আসে যায় না!", sub: "*বালও* আসে যায় না!", energy: 1.2 },
  { id: "l4c", t0: 27.5, t1: 29.9, speech: "যাকে পাঠানো দরকার, তারে ট্যাগ মাইরা দৌড় দেন তো!", sub: "যাকে পাঠানো দরকার— তারে *ট্যাগ* মাইরা *দৌড়* দেন তো!", energy: 1.3 },
];
