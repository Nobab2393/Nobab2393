export const DURATION = 45;
/** After this moment the whole world snaps back to the very first frame (loop trap). */
export const RESET = 42.6;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sseg = (t: number, a: number, b: number) => smooth(seg(t, a, b));

/** world state time: everything resets at RESET so last frame == first frame */
export const stateTime = (t: number) => (t >= RESET ? 0 : t);
/** ambient time: freezes during the 1 second of dead silence */
export const ambientTime = (t: number) => (t >= 36 && t < 37 ? 36 : t);

export const CHAPTERS = [
  { key: "H", name: "HOOK", bn: "হুক", a: 0, b: 3, color: "#ff3b4e" },
  { key: "B", name: "BUILDUP", bn: "উত্তেজনা", a: 3, b: 15, color: "#ff9a3b" },
  { key: "O", name: "OPEN LOOP", bn: "রহস্য", a: 15, b: 30, color: "#e8d84a" },
  { key: "R", name: "SLOWLY REVEAL", bn: "মোড়", a: 30, b: 40, color: "#5ad6ff" },
  { key: "E", name: "BEST ENDING", bn: "লুপ-ফাঁদ", a: 40, b: 45, color: "#b46bff" },
];

/* ------------------------------ camera ------------------------------ */
type K = [number, number, number, number]; // t, x, y, scale
const CAM: K[] = [
  [0, 270, 480, 1],
  [2.6, 270, 480, 1],
  [3.3, 232, 575, 1.5],
  [7.8, 225, 590, 1.65],
  [8.5, 150, 690, 1.6],
  [9.6, 190, 622, 2.1],
  [11.4, 190, 626, 2.35],
  [11.7, 190, 626, 3.1],
  [12.9, 195, 600, 1.9],
  [13.3, 120, 262, 1.8],
  [15.0, 140, 330, 1.5],
  [15.8, 190, 335, 1.6],
  [21.6, 190, 345, 1.6],
  [22.3, 300, 760, 1.9],
  [26.0, 296, 755, 2.2],
  [28.3, 262, 700, 1.6],
  [29.05, 195, 545, 3.1],
  [29.95, 195, 545, 3.5],
  [30.0, 285, 470, 1.15],
  [33.8, 300, 470, 1.25],
  [34.25, 195, 612, 2.9],
  [35.95, 195, 612, 3.4],
  [37.0, 410, 480, 1.7],
  [38.1, 410, 480, 1.8],
  [38.15, 192, 526, 4.8],
  [40.0, 192, 526, 5.3],
  [40.05, 410, 480, 1.7],
  [41.0, 410, 440, 1.9],
  [42.55, 410, 405, 10],
  [42.6, 270, 480, 1],
  [45, 270, 480, 1],
];

export function camera(t: number) {
  let i = 0;
  while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++;
  const a = CAM[i];
  const b = CAM[i + 1];
  const k = sseg(t, a[0], b[0]);
  let x = lerp(a[1], b[1], k);
  let y = lerp(a[2], b[2], k);
  let s = lerp(a[3], b[3], k);
  // slow living drift (zero at both ends of the film)
  if (t > 3 && t < 42.5) {
    x += Math.sin(t * 0.9) * 2.2;
    y += Math.cos(t * 0.7) * 1.8;
    s *= 1 + Math.sin(t * 0.5) * 0.006;
  }
  return { x, y, s };
}

/* ------------------------------ shake ------------------------------ */
const SHAKES: [number, number, number][] = [
  [0.08, 11, 5],
  [3.35, 6, 9],
  [11.6, 16, 6],
  [13.1, 4, 4],
  [25.05, 3, 8],
  [30.0, 5, 3],
  [33.8, 8, 5],
  [35.05, 7, 5],
  [37.0, 7, 6],
  [38.15, 8, 5],
  [42.6, 16, 6],
];
export function shake(t: number) {
  let a = 0;
  for (const [ti, amp, k] of SHAKES) if (t >= ti) a += amp * Math.exp(-(t - ti) * k);
  // continuous tremble while the voice plays
  if (t > 26.5 && t < 30) a += 1.6 + sseg(t, 27, 29.5) * 2.4;
  if (t > 30 && t < 33.8) a += 1.6;
  if (t > 37 && t < 42.55) a += 0.8 + sseg(t, 41, 42.5) * 5;
  const q = Math.floor(t * 30);
  return { x: Math.sin(q * 12.9898) * a, y: Math.cos(q * 78.233) * a };
}

/* ------------------------------ countdown ------------------------------ */
export function countdown(t: number) {
  const st = stateTime(t);
  let v: number;
  if (st < 30) v = 45 - 33 * (st / 30);
  else if (st < 36) v = 12 - (st - 30);
  else if (st < 37) v = 6;
  else v = Math.max(0.4, 6 - (st - 37));
  const s = Math.max(0, Math.ceil(v - 0.001));
  return `00:${String(Math.min(99, s)).padStart(2, "0")}`;
}

/* ------------------------------ subtitles / VO ------------------------------ */
export interface Sub {
  a: number;
  b: number;
  text: string[];
  speak?: string;
  chapter: string;
}
export const SUBS: Sub[] = [
  { a: 0.25, b: 3.1, chapter: "H", text: ["পুরান ঢাকার মাটির ২০ ফুট নিচে...", "রাফসানের হাতে সময় মাত্র ৪৫ সেকেন্ড!"], speak: "পুরান ঢাকার মাটির কুড়ি ফুট নিচে... রাফসানের হাতে সময় মাত্র পঁয়তাল্লিশ সেকেন্ড!" },
  { a: 4.2, b: 7.0, chapter: "B", text: ["বাতাস ফুরিয়ে আসছে।"], speak: "বাতাস ফুরিয়ে আসছে।" },
  { a: 8.6, b: 12.6, chapter: "B", text: ["তালা ভাঙার প্রথম চেষ্টাতেই", "চাবি ভেঙে ভেতরে আটকে গেল!"], speak: "তালা ভাঙার প্রথম চেষ্টাতেই চাবি ভেঙে ভেতরে আটকে গেল!" },
  { a: 13.2, b: 15.9, chapter: "B", text: ["আর ঠিক তখনই ঘরজুড়ে ছড়িয়ে পড়তে", "থাকে বিষাক্ত গ্যাস..."], speak: "আর ঠিক তখনই ঘরজুড়ে ছড়িয়ে পড়তে থাকে বিষাক্ত গ্যাস..." },
  { a: 16.2, b: 21.3, chapter: "O", text: ["দেওয়ালের ধাঁধা বলছে—", "শত্রু তার খুব চেনা।"], speak: "দেওয়ালের ধাঁধা বলছে, শত্রু তার খুব চেনা।" },
  { a: 25.3, b: 27.9, chapter: "O", text: ["কিন্তু রেকর্ডার অন হতেই রাফসানের", "রক্ত জমে বরফ হয়ে যায়..."], speak: "কিন্তু রেকর্ডার অন হতেই রাফসানের রক্ত জমে বরফ হয়ে যায়..." },
  { a: 27.9, b: 30.0, chapter: "O", text: ["কারণ রেকর্ডারের কণ্ঠটা", "হুবহু তার নিজের!"], speak: "কারণ রেকর্ডারের কণ্ঠটা হুবহু তার নিজের!" },
  { a: 37.3, b: 39.2, chapter: "R", text: ["আয়নার ওপাশে কেউ একজন", "দাঁড়িয়ে আছে..."], speak: "আয়নার ওপাশে কেউ একজন দাঁড়িয়ে আছে..." },
  { a: 39.2, b: 41.0, chapter: "R", text: ["যার হাতের রিমোটেই", "রাফসানের জীবন-মরণ!"], speak: "যার হাতের রিমোটেই রাফসানের জীবন মরণ!" },
  { a: 41.1, b: 43.0, chapter: "E", text: ["প্রথম ফ্রেমে আয়নার ছায়াটা", "ভালো করে খেয়াল করেছিলে?"], speak: "প্রথম ফ্রেমে আয়নার ছায়াটা ভালো করে খেয়াল করেছিলে?" },
  { a: 43.0, b: 45.0, chapter: "E", text: ["কমেন্টে লেখো— আয়নার ওপাশের", "মানুষটা আসলে কে?"], speak: "কমেন্টে লেখো, আয়নার ওপাশের মানুষটা আসলে কে?" },
];

export interface SfxText {
  a: number;
  b: number;
  text: string;
  x: number;
  y: number;
  rot: number;
  size: number;
  color: string;
}
export const SFX_TEXT: SfxText[] = [
  { a: 0.08, b: 1.3, text: "ক্ল্যাং!!", x: 360, y: 470, rot: -9, size: 74, color: "#ffd400" },
  { a: 3.3, b: 4.4, text: "ক্লিক!", x: 390, y: 380, rot: 7, size: 66, color: "#ff4a4a" },
  { a: 11.55, b: 12.7, text: "খটাশ!!", x: 350, y: 340, rot: -7, size: 92, color: "#ffd400" },
  { a: 13.2, b: 15.0, text: "হিসসসস…", x: 160, y: 420, rot: -4, size: 56, color: "#8bff5a" },
  { a: 26.4, b: 29.0, text: "খরর… খরর…", x: 300, y: 330, rot: 5, size: 50, color: "#d8d8ff" },
  { a: 30.0, b: 33.8, text: "ঘ্ড্ড্ড্ড্ড…", x: 270, y: 330, rot: -3, size: 54, color: "#cfc4a8" },
  { a: 33.85, b: 34.8, text: "ধুম!", x: 400, y: 330, rot: 6, size: 80, color: "#ff6b3b" },
];

/* ------------------------------ one-shot audio cues ------------------------------ */
export type CueName =
  | "clang" | "click" | "snap" | "scratch" | "drop" | "brush" | "play" | "thud"
  | "beep" | "sting" | "boom" | "zap" | "chuckle" | "torch" | "keyfail";
export const CUES: { t: number; n: CueName }[] = [
  { t: 0.08, n: "clang" },
  { t: 3.3, n: "click" },
  { t: 3.4, n: "click" },
  { t: 3.52, n: "click" },
  { t: 8.85, n: "scratch" },
  { t: 10.2, n: "scratch" },
  { t: 10.75, n: "scratch" },
  { t: 11.15, n: "scratch" },
  { t: 11.6, n: "snap" },
  { t: 13.1, n: "thud" },
  { t: 15.0, n: "torch" },
  { t: 22.4, n: "brush" },
  { t: 23.1, n: "brush" },
  { t: 23.8, n: "brush" },
  { t: 25.05, n: "play" },
  { t: 25.1, n: "drop" },
  { t: 33.85, n: "thud" },
  { t: 34.4, n: "beep" },
  { t: 34.62, n: "beep" },
  { t: 34.84, n: "beep" },
  { t: 35.05, n: "sting" },
  { t: 37.0, n: "boom" },
  { t: 40.05, n: "beep" },
  { t: 42.6, n: "zap" },
  { t: 43.15, n: "chuckle" },
];
