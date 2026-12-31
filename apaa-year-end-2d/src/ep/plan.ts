import meta from '../voice-meta.json';

export type Tone = 'sad' | 'savage';
export interface Clip {
  key: keyof typeof meta;
  start: number;
  dur: number;
  tone: Tone;
  text: string; // spoken Bangla text (drives the lip-sync mouth shapes)
  sub: string; // subtitle, **key words** in yellow
}
const D = (k: keyof typeof meta) => meta[k].dur;

export const T = {
  V1: 0.6,
  V2A: 7.5,
  V2B: 15.6,
  LIGHTNING: 19.0,
  TWIST: 20.5,
  SHADES: 21.0,
  PHONK: 21.25,
  V3A: 21.7,
  BEEP1: 28.9,
  V3B: 29.5,
  V4A: 31.95,
  BEEP2: 32.8,
  V4B: 33.35,
  V4C: 34.65,
  RUN: 37.95,
  SLAM: 39.3,
  END: 42.0,
  BEEP_LEN: 0.5,
  BPM: 140,
};

export const CLIPS: Clip[] = [
  { key: 'v1', start: T.V1, dur: D('v1'), tone: 'sad', text: 'দেখতে দেখতে দুই হাজার ছাব্বিশ সালটাও শেষের পথে ... বছরটা হয়তো অনেকের জন্যই খুব কঠিন ছিল ...', sub: 'দেখতে দেখতে **২০২৬** সালটাও শেষের পথে...\nবছরটা হয়তো অনেকের জন্যই **খুব কঠিন** ছিল...' },
  { key: 'v2a', start: T.V2A, dur: D('v2a'), tone: 'sad', text: 'এই পুরো একটা বছরে ... আমার কোনো আচরণে কোনো কথায় যদি আমি আপনাকে বিন্দুমাত্র কষ্ট দিয়ে থাকি কারো মন ভেঙে থাকি ...', sub: 'এই পুরো একটা বছরে... আমার কোনো আচরণে, কোনো কথায়\nযদি আপনাকে **কষ্ট** দিয়ে থাকি, কারো **মন ভেঙে** থাকি...' },
  { key: 'v2b', start: T.V2B, dur: D('v2b'), tone: 'sad', text: 'তবে বছর শেষে মন থেকে আপনাদের একটা কথাই বলতে চাই ...', sub: 'তবে বছর শেষে, মন থেকে আপনাদের\n**একটা কথাই** বলতে চাই...' },
  { key: 'v3a', start: T.V3A, dur: D('v3a'), tone: 'savage', text: 'একটা কাগজ নেন সেখানে আপনার কষ্টের কথা সুন্দর করে লিখুন তারপর কাগজটা ভালো করে চার ভাঁজ করে নিজের', sub: '**একটা কাগজ** নেন। সেখানে আপনার কষ্টের কথা\nসুন্দর করে **লিখুন**... তারপর **চার ভাঁজ** করে নিজের' },
  { key: 'v3b', start: T.V3B, dur: D('v3b'), tone: 'savage', text: 'ভেতর ঢোকায় নেন', sub: '**ভেতর** ঢোকায় নেন!' },
  { key: 'v4a', start: T.V4A, dur: D('v4a'), tone: 'savage', text: 'আমার তাতে', sub: 'আমার তাতে' },
  { key: 'v4b', start: T.V4B, dur: D('v4b'), tone: 'savage', text: 'যায় আসে না', sub: 'যায় আসে না!' },
  { key: 'v4c', start: T.V4C, dur: D('v4c'), tone: 'savage', text: 'যাকে পাঠানো দরকার তারে ট্যাগ মাইরা দৌড় দেন তো', sub: 'যাকে পাঠানো দরকার—তারে\n**ট্যাগ** মাইরা **দৌড়** দেন তো!' },
  { key: 'bx1', start: 28.83, dur: D('bx1'), tone: 'savage', text: 'পুটকির', sub: '' },
  { key: 'bx2', start: 32.79, dur: D('bx2'), tone: 'savage', text: 'বালটাও', sub: '' },
];

export interface Beep { t: number; dur: number; sub: string }
export const BEEPS: Beep[] = [
  { t: T.BEEP1, dur: T.BEEP_LEN, sub: 'নিজের **পুটকির**' },
  { t: T.BEEP2, dur: T.BEEP_LEN, sub: 'আমার তাতে **বালটাও**' },
];

export const clipEnd = (c: Clip) => c.start + c.dur;
export const BEAT = 60 / T.BPM;
