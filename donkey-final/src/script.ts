// ───────── THE SCRIPT: gaadha-der final match (stand-up) — beat-by-beat acting ─────────
import { lipsync, LipTrack } from './lipsync';
import { PoseT } from './rig';

export interface Key { t: number; n: string; w?: number; r?: number; x?: number; v?: number; s?: string; k?: number }
export interface Line {
  id: string; who: 'me' | 'doc' | 'friend'; text: string; sub: string; syll: number;
  t0: number; dur: number; loud: number; lip: LipTrack;
}
export interface Script {
  dur: number; loop: boolean; lines: Line[];
  body: Key[]; armL: Key[]; armR: Key[]; head: Key[]; face: Key[]; prop: Key[]; move: Key[]; cam: Key[]; ev: Key[];
}

const B0 = { yaw: 0, hipH: 272, hipX: 0, hipZ: 0, lean: 0, bend: 0, twist: 0, roll: 0, free: 0 };
const bd = (o: Partial<PoseT>): Partial<PoseT> => ({ ...B0, ...o });

export const BODY: Record<string, Partial<PoseT>> = {
  stand: bd({}),
  door: bd({ yaw: 1.25, lean: 0.04 }),
  walkR: bd({ yaw: 1.2, lean: 0.07, hipH: 268 }),
  walkL: bd({ yaw: -1.2, lean: 0.07, hipH: 268 }),
  walk3R: bd({ yaw: 0.85, lean: 0.05, hipH: 268 }),
  walk3L: bd({ yaw: -0.85, lean: 0.05, hipH: 268 }),
  faceAud: bd({ yaw: 0.3, lean: 0.02 }),
  front: bd({ yaw: 0.04, lean: 0.07, hipH: 270 }),
  lean1: bd({ yaw: 0.32, lean: 0.2, hipH: 262, bend: 0.03 }),
  conspire: bd({ yaw: 0.55, lean: 0.17, bend: -0.06, hipH: 264 }),
  tall: bd({ yaw: 0.2, lean: -0.05, hipH: 276 }),
  doctor: bd({ yaw: -0.75, lean: -0.04, hipH: 276, bend: 0.03 }),
  scold: bd({ yaw: -0.8, lean: 0.14, hipH: 266 }),
  appalled: bd({ yaw: -0.55, lean: -0.15, hipH: 284, bend: 0.06 }),
  friend: bd({ yaw: 0.7, lean: 0.13, hipH: 262, bend: 0.08 }),
  friendHopA: bd({ yaw: 0.7, lean: 0.1, hipH: 284, bend: 0.06 }),
  friendHopB: bd({ yaw: 0.7, lean: 0.16, hipH: 258, bend: 0.1 }),
  shrug: bd({ yaw: 0.05, lean: -0.05, hipH: 262 }),
  // ── Neymar dive
  stumble: bd({ yaw: 1.05, lean: 0.5, hipH: 236, twist: 0.2 }),
  air: bd({ yaw: 1.2, lean: -0.1, hipH: 262, roll: 0.55, free: 1, flx: 36, fly: -170, flz: 150, frx: 36, fry: -200, frz: 120 }),
  lie: bd({ yaw: 1.2, lean: 0.12, hipH: 50, roll: 1.34, free: 1, flx: 36, fly: -120, flz: 10, frx: 36, fry: -126, frz: 14 }),
  lieKick: bd({ yaw: 1.2, lean: 0.12, hipH: 52, roll: 1.3, free: 1, flx: 36, fly: -120, flz: 10, frx: 36, fry: -215, frz: 118 }),
  lieWrithe: bd({ yaw: 1.2, lean: 0.2, hipH: 50, roll: 1.2, free: 1, flx: 36, fly: -130, flz: 30, frx: 36, fry: -140, frz: 40 }),
  getup1: bd({ yaw: 1.1, lean: 0.35, hipH: 150, roll: 0.55, free: 1, flx: 36, fly: -150, flz: 60, frx: 36, fry: -170, frz: 40 }),
  getup2: bd({ yaw: 0.9, lean: 0.22, hipH: 262, roll: 0.06, free: 0, }),
};

export interface ArmP { x: number; y: number; z: number; elb: number; curl: number; point: number; spread: number; free: number }
const A = (o: Partial<ArmP>): ArmP => ({ x: 14, y: -186, z: 4, elb: 0.15, curl: 0.4, point: 0, spread: 0.2, free: 0, ...o });
export const ARM: Record<string, ArmP> = {
  rest: A({ free: 1 }),
  push: A({ x: -20, y: -70, z: 112, elb: 0.3, curl: 0, spread: 0.3 }),
  reachMic: A({ x: -12, y: -40, z: 96, elb: 0.3, curl: 0.2 }),
  micMouth: A({ x: -14, y: 26, z: 66, elb: 0.6, curl: 1 }),
  micChest: A({ x: -34, y: -72, z: 72, elb: 0.6, curl: 1 }),
  micDown: A({ x: -2, y: -112, z: 34, elb: 0.3, curl: 1 }),
  micUp: A({ x: -14, y: 70, z: 50, elb: 0.6, curl: 1 }),
  palmOpen: A({ x: 38, y: -52, z: 78, elb: 0.5, curl: 0, spread: 0.9 }),
  palmUp: A({ x: 52, y: -88, z: 62, elb: 1.1, curl: 0, spread: 0.7 }),
  shrugHand: A({ x: 62, y: -104, z: 34, elb: 1.4, curl: 0.05, spread: 0.9 }),
  point: A({ x: 20, y: -22, z: 128, elb: 0.2, curl: 0.8, point: 1 }),
  pointUp: A({ x: 34, y: 74, z: 62, elb: 0.3, curl: 0.8, point: 1 }),
  thumbBack: A({ x: 58, y: 24, z: -30, elb: 0.5, curl: 0.9 }),
  cnt1: A({ x: 40, y: -26, z: 84, elb: 0.4, curl: 0.9, point: 1 }),
  cnt2: A({ x: 50, y: -8, z: 90, elb: 0.4, curl: 0.5, point: 1, spread: 0.5 }),
  cnt3: A({ x: 58, y: 8, z: 94, elb: 0.4, curl: 0.2, point: 0, spread: 0.7 }),
  chin: A({ x: -42, y: 56, z: 64, elb: 0.9, curl: 0.8, point: 1 }),
  cheek: A({ x: -34, y: 62, z: 52, elb: 1.0, curl: 0.1, spread: 0.4 }),
  write: A({ x: -22, y: -84, z: 92, elb: 0.5, curl: 0.85 }),
  pushAway: A({ x: 78, y: -64, z: 40, elb: 0.5, curl: 0, spread: 0.6 }),
  clasp: A({ x: -50, y: -45, z: 78, elb: 0.9, curl: 0.7, spread: 0.1 }),
  glassesPush: A({ x: -64, y: 78, z: 74, elb: 0.7, curl: 0.9, point: 1 }),
  chest: A({ x: -56, y: -12, z: 54, elb: 0.7, curl: 0.2 }),
  stop: A({ x: 24, y: 10, z: 100, elb: 0.3, curl: 0, spread: 0.3 }),
  flailA: A({ x: 78, y: 10, z: -44, elb: 0.9, curl: 0, spread: 1 }),
  flailB: A({ x: 72, y: -40, z: 70, elb: 0.9, curl: 0, spread: 1 }),
  clutch: A({ x: -10, y: -150, z: 74, elb: 0.4, curl: 1 }),
  wave: A({ x: 52, y: 86, z: 40, elb: 0.5, curl: 0, spread: 1 }),
};

export const HEAD: Record<string, Partial<PoseT>> = {
  fwd: { hYaw: 0, hPitch: 0, hRoll: 0 },
  aud: { hYaw: -0.22, hPitch: 0, hRoll: 0 },
  up: { hYaw: -0.2, hPitch: -0.28, hRoll: 0.06 },
  down: { hYaw: -0.1, hPitch: 0.4, hRoll: 0 },
  tilt: { hYaw: -0.2, hPitch: 0.04, hRoll: 0.22 },
  tiltL: { hYaw: -0.2, hPitch: 0.04, hRoll: -0.2 },
  lookScreen: { hYaw: 0.9, hPitch: -0.3, hRoll: 0.05 },
  smug: { hYaw: -0.25, hPitch: -0.1, hRoll: -0.12 },
  doc: { hYaw: 0.3, hPitch: -0.1, hRoll: -0.04 },
  friend: { hYaw: -0.3, hPitch: 0.2, hRoll: 0.22 },
  recoil: { hYaw: -0.15, hPitch: -0.2, hRoll: 0.1 },
  noL: { hYaw: -0.55, hPitch: 0.05, hRoll: 0.05 },
  noR: { hYaw: 0.15, hPitch: 0.05, hRoll: -0.05 },
  lieLook: { hYaw: -0.9, hPitch: 0.1, hRoll: 0 },
  cam: { hYaw: 0, hPitch: 0.05, hRoll: 0 },
};

export interface CamP { z: number; y: number; x: number; w: number; f: number }
export const CAM: Record<string, CamP> = {
  wide: { z: 1, y: 0, x: 0, w: 2.6, f: 0.35 },
  med: { z: 1.38, y: -40, x: 0, w: 3.2, f: 1 },
  medPush: { z: 1.6, y: -80, x: 0, w: 1.3, f: 1 },
  two: { z: 1.62, y: -90, x: 0, w: 3.4, f: 1 },
  tight: { z: 1.85, y: -150, x: 0, w: 3.6, f: 1 },
  close: { z: 2.25, y: -225, x: 0, w: 2.4, f: 1 },
  closeSlow: { z: 2.7, y: -240, x: 0, w: 0.8, f: 1 },
  dive: { z: 1.1, y: 30, x: 0, w: 3.4, f: 1 },
  track: { z: 1.28, y: -20, x: 0, w: 3.0, f: 1 },
  low: { z: 1.2, y: 90, x: 0, w: 2.8, f: 1 },
};

export const TXT = {
  title: 'গাধাদের ফাইনাল ম্যাচ!',
};

// ───────── dialogue (Bangla) ─────────
interface LD { id: string; who: 'me' | 'doc' | 'friend'; text: string; sub: string; syll: number; dur: number; loud?: number }
const SPEED = 0.92;
const LD_: LD[] = [
  { id: 'L1', who: 'me', text: 'আচ্ছা, রাতে স্বপ্নে আপনারা কী দেখেন?', sub: 'আচ্ছা, রাতে *স্বপ্নে* আপনারা|কী দেখেন?', syll: 13, dur: 2.0 },
  { id: 'L2', who: 'me', text: 'ক্রাশ? ভূত? নাকি ক্যারিয়ারের ভবিষ্যৎ?', sub: '*ক্রাশ?*  *ভূত?*|নাকি *ক্যারিয়ারের ভবিষ্যৎ?*', syll: 11, dur: 2.4 },
  { id: 'L3', who: 'me', text: 'আমার এক ফ্রেন্ড গত এক সপ্তাহ ধরে স্বপ্নে দেখতেছে—', sub: '…আমার এক ফ্রেন্ড গত এক সপ্তাহ ধরে|*স্বপ্নে* দেখতেছে—', syll: 16, dur: 2.5 },
  { id: 'L4', who: 'me', text: 'একদল গাধা মাঠে নেমে ফুল পেশাদার ফুটবল খেলতেছে!', sub: 'একদল *গাধা* মাঠে নেমে|ফুল পেশাদার *ফুটবল* খেলতেছে!', syll: 18, dur: 2.7, loud: 1.1 },
  { id: 'L5', who: 'me', text: 'অবস্থা এমন, গাধারা নাকি নেইমারের মতো ডাইভ দিচ্ছে,', sub: 'অবস্থা এমন—*গাধারা* নাকি|*নেইমারের* মতো *ডাইভ* দিচ্ছে,', syll: 20, dur: 3.0, loud: 1.1 },
  { id: 'L6', who: 'me', text: 'রেফারিরে লাথি মারছে!', sub: '*রেফারিরে* *লাথি* মারছে!', syll: 8, dur: 1.5, loud: 1.3 },
  { id: 'L7', who: 'me', text: 'ডিপ্রেশনে পইড়া ও গেছে সাইকিয়াট্রিস্টের কাছে।', sub: '*ডিপ্রেশনে* পইড়া ও গেছে|*সাইকিয়াট্রিস্টের* কাছে।', syll: 18, dur: 2.7 },
  { id: 'L8', who: 'me', text: 'ডাক্তার তো শুনেই আতঙ্কে শেষ!', sub: '*ডাক্তার* তো শুনেই *আতঙ্কে* শেষ!', syll: 9, dur: 1.6, loud: 1.15 },
  { id: 'L9', who: 'doc', text: 'কয়, তোর ব্রেন তো ভাই পুরা ড্যামেজ!', sub: 'কয়, ‘*তোর ব্রেন* তো ভাই|পুরা *ড্যামেজ!*’', syll: 9, dur: 1.8, loud: 1.3 },
  { id: 'L10', who: 'me', text: 'ডাক্তার সাথে সাথে হাই-ডোজের একটা স্লিপিং পিল লেইখা বলল,', sub: 'ডাক্তার সাথে সাথে *হাই-ডোজের*|একটা *স্লিপিং পিল* লেইখা বলল,', syll: 20, dur: 3.0 },
  { id: 'L11', who: 'doc', text: 'এই নে ওষুধ! আজ রাতেই খাবি!', sub: '‘এই নে *ওষুধ!*|আজ *রাতেই* খাবি!’', syll: 9, dur: 1.5, loud: 1.25 },
  { id: 'L12', who: 'doc', text: 'খাওয়া মাত্রই সব স্বপ্ন বন্ধ, তোর ব্রেন শান্ত হয়ে যাবে!', sub: 'খাওয়া মাত্রই *সব স্বপ্ন বন্ধ,*|তোর ব্রেন *শান্ত* হয়ে যাবে!’', syll: 14, dur: 2.2, loud: 1.15 },
  { id: 'L13', who: 'me', text: 'আমার ফ্রেন্ড প্রেসক্রিপশন সরায়া দিয়া কয়,', sub: 'আমার ফ্রেন্ড *প্রেসক্রিপশন*|সরায়া দিয়া কয়,', syll: 13, dur: 2.0 },
  { id: 'L14', who: 'friend', text: 'ডাক্তার সাব, ওষুধটা কাল থেকে খাই?', sub: '‘ডাক্তার সাব,|ওষুধটা *কাল থেকে* খাই?’', syll: 11, dur: 1.8, loud: 0.95 },
  { id: 'L15', who: 'doc', text: 'ডাক্তার কয়, কেন?', sub: 'ডাক্তার কয়, ‘*কেন?!*’', syll: 5, dur: 1.0, loud: 1.4 },
  { id: 'L16', who: 'friend', text: 'কয়, আরে ভাই, আজ তো ওদের ফাইনাল ম্যাচ!', sub: 'কয়, ‘আরে ভাই,|আজ তো ওদের *ফাইনাল ম্যাচ!*’', syll: 12, dur: 1.9, loud: 1.25 },
  { id: 'L17', who: 'me', text: 'তাছাড়া আমি পুরো সেভিংস এক নম্বর গাধাটার ওপর বাজি ধরছি...', sub: 'তাছাড়া আমি *পুরো সেভিংস*|এক নম্বর *গাধাটার* ওপর *বাজি* ধরছি…', syll: 21, dur: 3.0, loud: 0.8 },
  { id: 'L18', who: 'me', text: 'হারলে কালকে ঘুমের ওষুধের ডোজটা একটু বাড়ায়া দিয়েন,', sub: '*হারলে* কালকে ঘুমের ওষুধের|ডোজটা *একটু বাড়ায়া* দিয়েন,', syll: 19, dur: 2.7, loud: 0.8 },
  { id: 'L19', who: 'me', text: 'একবারে যাতে পরপারে যাই!', sub: 'একবারে যাতে *পরপারে* যাই!’', syll: 11, dur: 1.8, loud: 0.85 },
];

export function buildShow(): Script {
  const lines: Line[] = [];
  const L: Record<string, Line> = {};
  let t = 2.0;
  const gaps: Record<string, number> = { L2: 0.2, L5: 0.85, L7: 0.1, L10: 0.35, L13: 0.3, L17: 1.0 };
  const mark: Record<string, number> = {};
  for (const d of LD_) {
    t += gaps[d.id] || 0;
    const dur = d.dur * SPEED;
    const ln: Line = { id: d.id, who: d.who, text: d.text, sub: d.sub, syll: d.syll, t0: t, dur, loud: d.loud || 1, lip: lipsync(d.text, dur) };
    lines.push(ln);
    L[d.id] = ln;
    t += dur;
    mark[d.id] = t;
  }
  const W = (l: Line, i: number, off = 0) => l.t0 + (l.lip.words[Math.min(i, l.lip.words.length - 1)] ?? 0) + off;
  const E = (l: Line) => l.t0 + l.dur;

  const body: Key[] = [], armL: Key[] = [], armR: Key[] = [], head: Key[] = [], face: Key[] = [], prop: Key[] = [], move: Key[] = [], cam: Key[] = [], ev: Key[] = [];
  const b = (tt: number, n: string, w = 1) => body.push({ t: tt, n, w });
  const aL = (tt: number, n: string, w = 1) => armL.push({ t: tt, n, w });
  const aR = (tt: number, n: string, w = 1) => armR.push({ t: tt, n, w });
  const h = (tt: number, n: string, w = 1) => head.push({ t: tt, n, w });
  const f = (tt: number, n: string, r = 7) => face.push({ t: tt, n, r });
  const m = (tt: number, x: number, v = 200) => move.push({ t: tt, n: 'go', x, v });
  const c = (tt: number, n: string) => cam.push({ t: tt, n });
  const e = (tt: number, n: string, s = '', k = 0) => ev.push({ t: tt, n, s, k });
  const p = (tt: number, n: string, v: number) => prop.push({ t: tt, n, v });

  // ═════ INTRO — stage door, applause, walk to the stand, grab the mic ═════
  b(0, 'door'); aL(0, 'rest'); aR(0, 'rest'); h(0, 'cam'); f(0, 'deadpan'); c(0, 'wide');
  e(0.0, 'screen', 'logo'); e(0.0, 'title', 'on'); e(0.05, 'music', '', 0.9); e(0.15, 'sfx', 'applause'); e(0.2, 'applause', '', 1);
  aR(0.1, 'push', 1.4); e(0.28, 'door', 'open'); e(0.28, 'sfx', 'creak');
  aR(0.7, 'rest');
  b(0.45, 'walkR', 1.3); m(0.45, 392, 225);
  e(1.25, 'reach', 'on'); aR(1.15, 'reachMic', 1.6);
  e(1.72, 'mic', 'take'); aR(1.72, 'micMouth', 1.4); p(1.72, 'micMouth', 1);
  e(1.45, 'door', 'close');
  b(1.55, 'faceAud', 1.1); h(1.7, 'aud'); f(1.5, 'host', 6); e(1.95, 'title', 'off');
  e(1.74, 'reach', 'off'); e(1.74, 'sfx', 'grab'); e(1.74, 'standKick');
  c(1.0, 'track'); c(1.9, 'med'); e(1.8, 'music', '', 0.22); f(1.95, 'deadpan', 5);

  // ═════ THE HOOK ═════
  const l1 = L.L1, l2 = L.L2, l3 = L.L3, l4 = L.L4;
  b(l1.t0 - 0.05, 'lean1', 0.9); aL(W(l1, 3, -0.1), 'palmOpen', 1.3); aL(E(l1) - 0.1, 'rest'); h(W(l1, 2), 'up', 0.8); h(W(l1, 4), 'aud');
  f(l1.t0, 'deadpan', 4); f(W(l1, 4, -0.1), 'curious', 9); f(E(l1) - 0.1, 'deadpan', 5);
  b(l2.t0, 'faceAud'); aL(W(l2, 0, -0.1), 'cnt1', 2.2); aL(W(l2, 1, -0.1), 'cnt2', 2.2); aL(W(l2, 2, -0.1), 'cnt3', 2.2); aL(E(l2) - 0.15, 'rest');
  f(W(l2, 0, -0.1), 'dreamy', 8); f(W(l2, 1, -0.12), 'shock', 14); f(W(l2, 2, -0.1), 'sadflat', 6); f(E(l2) - 0.05, 'deadpan', 5);
  h(W(l2, 0), 'tilt'); h(W(l2, 1), 'recoil', 1.6); h(W(l2, 2), 'down'); h(E(l2) - 0.1, 'aud');
  c(l2.t0, 'medPush');
  b(l3.t0 - 0.1, 'conspire'); f(l3.t0, 'curious', 6); aL(W(l3, 4, -0.15), 'pointUp', 1.6); aL(W(l3, 6), 'rest'); f(W(l3, 7, -0.1), 'sly', 7);
  h(l3.t0, 'tiltL'); h(W(l3, 7), 'tilt'); c(l3.t0 + 0.1, 'tight');
  b(l4.t0 - 0.05, 'tall', 1.2); f(l4.t0, 'host', 7); f(W(l4, 1, -0.1), 'curious', 9); f(W(l4, 5, -0.1), 'deadshrug', 8);
  aL(W(l4, 1, -0.25), 'thumbBack', 1.7); h(W(l4, 0, 0.1), 'lookScreen', 1.2); h(W(l4, 4), 'aud'); aL(W(l4, 5), 'rest');
  e(W(l4, 1, -0.5), 'screen', 'match'); c(W(l4, 0), 'med');
  // pause: look at audience, small smile, audience giggles (cut to reaction)
  const p1 = E(l4);
  b(p1, 'faceAud'); f(p1 + 0.15, 'smug', 6); h(p1, 'smug');
  e(p1 + 0.05, 'laugh', '', 0.55); e(p1 + 0.05, 'sfx', 'chuckle'); e(p1 + 0.08, 'cut', 'giggle', 0.9);

  // ═════ THE ESCALATION — walk, swap the mic, NEYMAR DIVE, ref gets kicked ═════
  const l5 = L.L5, l6 = L.L6, l7 = L.L7;
  aR(l5.t0 - 0.2, 'micChest', 2.4); aL(l5.t0 - 0.2, 'micChest', 2.4); e(l5.t0 - 0.02, 'mic', 'swapL');
  aL(l5.t0 + 0.05, 'micMouth', 1.5); p(l5.t0 + 0.05, 'micMouth', 1); aR(l5.t0 + 0.25, 'palmOpen', 1.2);
  b(l5.t0, 'walk3R', 1); m(l5.t0 + 0.1, 650, 125); h(l5.t0, 'aud');
  f(l5.t0, 'grin', 7); e(l5.t0, 'screen', 'dive'); c(l5.t0, 'track');
  const dT = W(l5, 6, -0.15);
  aR(dT - 0.35, 'stop', 1.8);
  b(dT, 'stumble', 2.4); aR(dT, 'flailA', 2.6); f(dT, 'shock', 14); h(dT, 'recoil', 2); e(dT, 'sfx', 'whoosh');
  b(dT + 0.26, 'air', 2.2); aR(dT + 0.26, 'flailB', 2.4); c(dT - 0.1, 'dive');
  const hit = dT + 0.62;
  b(hit, 'lie', 1.9); aR(hit + 0.15, 'clutch', 1.8); h(hit, 'lieLook', 1.2); f(hit + 0.12, 'pain', 10);
  e(hit, 'sfx', 'thud'); e(hit, 'shake', '', 16); e(hit, 'dust'); e(hit, 'slam', '', 0.5); e(hit, 'gasp'); e(hit + 0.05, 'laugh', '', 0.5);
  b(l6.t0 + 0.1, 'lieWrithe', 1.4); b(W(l6, 1, -0.2), 'lieKick', 2.4); e(W(l6, 1, -0.1), 'sfx', 'whoosh'); b(W(l6, 2, 0.1), 'lie', 1.4);
  f(W(l6, 1, -0.2), 'wince', 12); aR(W(l6, 1, -0.2), 'stop', 2);
  e(hit + 0.3, 'cut', 'chuckle', 0.62);
  b(E(l6) - 0.42, 'getup1', 1.8); f(E(l6) - 0.3, 'deadpan', 8);
  b(E(l6) + 0.12, 'getup2', 1.6); aR(E(l6) + 0.1, 'rest'); h(E(l6) + 0.1, 'aud'); e(E(l6) + 0.45, 'sfx', 'pop');
  e(E(l6) + 0.5, 'dust');
  c(E(l6) - 0.2, 'track');
  // L7: walk to the "psychiatrist's office"
  b(l7.t0 + 0.4, 'walk3R'); m(l7.t0 + 0.3, 720, 175); f(l7.t0, 'sadflat', 6); f(W(l7, 3), 'think', 6); aR(W(l7, 5, -0.1), 'chin', 1.6); f(W(l7, 5), 'curious', 7);
  e(l7.t0 + 0.2, 'screen', 'match');
  // L8: doctor — horrified (puts on glasses, hand to cheek, leans back)
  const l8 = L.L8, l9 = L.L9;
  aR(l8.t0 - 0.2, 'glassesPush', 2.6); p(l8.t0 + 0.2, 'glasses', 1); b(l8.t0 - 0.1, 'appalled', 1.7); f(l8.t0 - 0.05, 'appalled', 12); h(l8.t0, 'recoil', 1.5);
  aR(l8.t0 + 0.5, 'cheek', 2); e(l8.t0 + 0.15, 'sfx', 'zing'); m(l8.t0 + 0.2, 752, 160); c(l8.t0, 'two');
  // L9: doctor scolds
  b(l9.t0 - 0.05, 'scold', 1.6); f(l9.t0 - 0.05, 'stern', 11); h(l9.t0, 'doc'); aR(W(l9, 1, -0.2), 'point', 2.4); aR(W(l9, 5, -0.1), 'stop', 3); aR(E(l9) - 0.1, 'rest');
  f(W(l9, 5), 'rage', 9); e(W(l9, 6), 'shake', '', 4);
  f(E(l9), 'smug', 6); h(E(l9) + 0.05, 'smug'); b(E(l9) + 0.05, 'faceAud', 1.2);
  e(E(l9) + 0.1, 'laugh', '', 0.5); e(E(l9) + 0.1, 'sfx', 'chuckle'); e(E(l9) + 0.12, 'cut', 'chuckle', 0.9); p(E(l9) + 0.5, 'glasses', 1);

  // ═════ THE TWIST — the prescription ═════
  const l10 = L.L10, l11 = L.L11, l12 = L.L12;
  b(l10.t0 - 0.05, 'doctor', 1.2); f(l10.t0, 'stern', 7); h(l10.t0, 'doc'); aR(l10.t0 - 0.05, 'write', 2.2); aL(l10.t0 - 0.2, 'micChest', 1.5); p(l10.t0 - 0.1, 'pen', 1); p(l10.t0, 'micMouth', 0.35);
  e(l10.t0 - 0.2, 'screen', 'doctor'); e(l10.t0, 'pen', '1'); c(l10.t0, 'med'); e(l10.t0 + 0.1, 'scribble', '1');
  f(W(l10, 5, -0.1), 'smug', 8); e(E(l10) - 0.2, 'scribble', '0');
  b(l11.t0 - 0.1, 'scold'); aR(l11.t0 - 0.1, 'pushAway', 2.6); f(l11.t0, 'stern', 12); e(l11.t0 + 0.05, 'pen', '0'); p(l11.t0 + 0.3, 'pen', 0); aL(l11.t0, 'micMouth', 2); p(l11.t0, 'micMouth', 1); e(l11.t0 + 0.1, 'sfx', 'zing');
  aR(W(l11, 4, -0.1), 'pointUp', 2.6);
  b(l12.t0 - 0.05, 'doctor'); f(l12.t0, 'host', 6); aR(l12.t0 - 0.05, 'rest'); aR(W(l12, 6, -0.2), 'palmUp', 1.6); f(W(l12, 6), 'smug', 6); h(l12.t0, 'smug');
  c(l12.t0, 'two');

  // ═════ THE PUNCHLINE — quick-change: friend ↔ doctor, then deadpan close-up ═════
  const l13 = L.L13, l14 = L.L14, l15 = L.L15, l16 = L.L16, l17 = L.L17, l18 = L.L18, l19 = L.L19;
  b(E(l12) + 0.1, 'walk3L'); m(E(l12) + 0.12, 430, 190); aR(l13.t0 - 0.05, 'glassesPush', 2.6); p(l13.t0 + 0.28, 'glasses', 0); f(l13.t0, 'deadpan', 6);
  aR(W(l13, 2, -0.1), 'pushAway', 2.2); aR(W(l13, 4), 'rest'); h(l13.t0, 'aud'); c(l13.t0, 'track');
  b(W(l13, 4, 0.1), 'friend', 1.4); f(W(l13, 4), 'hope', 5); h(W(l13, 4), 'friend', 1.3);
  // friend
  aR(l14.t0 - 0.15, 'clasp', 1.8); f(l14.t0, 'hope', 8); f(W(l14, 3), 'pleading', 6); c(l14.t0, 'tight');
  b(W(l14, 2), 'friendHopA', 1.6); b(W(l14, 4), 'friend', 1.6);
  // doctor snaps back
  aR(l15.t0 - 0.25, 'glassesPush', 3); p(l15.t0 - 0.02, 'glasses', 1);
  b(l15.t0 - 0.1, 'appalled', 2.4); f(l15.t0 - 0.12, 'shock', 16); h(l15.t0, 'recoil', 2); aR(l15.t0 + 0.2, 'stop', 3); c(l15.t0, 'two'); e(l15.t0 + 0.06, 'shake', '', 5);
  f(l15.t0 + 0.4, 'appalled', 10);
  // friend again — excited
  aR(l16.t0 - 0.12, 'glassesPush', 3); p(l16.t0 + 0.1, 'glasses', 0);
  b(l16.t0 - 0.05, 'friend', 2); f(l16.t0, 'excited', 14); h(l16.t0, 'friend', 1.6); c(l16.t0, 'tight');
  aR(l16.t0 + 0.2, 'palmUp', 2.4); b(W(l16, 3, -0.1), 'friendHopA', 2); b(W(l16, 5, -0.1), 'friendHopB', 2.2);
  e(l16.t0, 'screen', 'final');
  // pause — the double-punchline silence
  const p2 = E(l16);
  b(p2 + 0.1, 'front', 0.9); h(p2 + 0.2, 'cam', 0.8); aR(p2 + 0.1, 'rest'); aL(p2 + 0.1, 'micMouth', 0.9);
  f(p2 + 0.22, 'excited', 8); f(p2 + 0.55, 'deadpan', 3.2);
  e(p2 + 0.1, 'music', '', 0.0); e(p2 + 0.02, 'cut', 'wait', 0.7); e(p2 + 0.3, 'neon'); e(p2 + 0.5, 'sfx', 'cricket'); e(p2 + 0.1, 'laugh', '', 0.3);
  c(p2 + 0.1, 'close'); m(p2 + 0.2, 540, 110);
  // the dark line, delivered with a perfectly straight face
  f(l17.t0, 'deadpan', 4); h(l17.t0, 'cam'); c(l17.t0 + 0.2, 'closeSlow');
  f(W(l17, 6), 'sadflat', 3); f(W(l17, 9, 0.05), 'deadpan', 4);
  f(l18.t0, 'sadflat', 3); f(W(l18, 2), 'deadpan', 3); e(W(l18, 4), 'lights', '', 0.5); e(W(l18, 6), 'lights', '', 1);
  b(l18.t0, 'front'); h(W(l18, 5), 'down', 0.8); h(W(l18, 8), 'cam', 0.8);
  f(l19.t0, 'deadpan', 3); e(W(l19, 2, -0.05), 'neon'); h(W(l19, 2), 'tiltL', 0.7);
  e(E(l19) - 0.05, 'blink');
  // ═════ ENDING ═════
  const e0 = E(l19);
  e(e0 + 0.15, 'gasp'); e(e0 + 0.15, 'sfx', 'gasp');
  e(e0 + 0.62, 'cut', 'bigLaugh', 1.9); e(e0 + 0.62, 'laugh', '', 1.5); e(e0 + 0.62, 'sfx', 'laugh', 1.2); e(e0 + 0.62, 'applause', '', 1);
  b(e0 + 0.55, 'shrug', 1); aL(e0 + 0.55, 'micDown', 1.4); h(e0 + 0.75, 'tiltL'); aR(e0 + 0.95, 'shrugHand', 3); f(e0 + 0.9, 'deadshrug', 8);
  c(e0 + 0.5, 'wide'); e(e0 + 0.6, 'music', '', 0.25); p(e0 + 0.55, 'micMouth', 0);
  e(e0 + 1.95, 'sfx', 'rimshot'); e(e0 + 2.0, 'sfx', 'applause', 1.4); e(e0 + 2.0, 'applause', '', 1); e(e0 + 2.0, 'laugh', '', 1.2);
  aR(e0 + 2.6, 'rest', 1.2); f(e0 + 3.0, 'smug', 3); b(e0 + 2.6, 'front');
  e(e0 + 3.3, 'end');
  const dur = e0 + 4.6;
  return { dur, loop: false, lines, body, armL, armR, head, face, prop, move, cam, ev };
}

// ───────── MOVEMENT TEST (loops): idle · walk · gestures · fall & recover · expression morph · lip sync ─────────
export function buildTest(): Script {
  const lines: Line[] = [];
  const body: Key[] = [], armL: Key[] = [], armR: Key[] = [], head: Key[] = [], face: Key[] = [], prop: Key[] = [], move: Key[] = [], cam: Key[] = [], ev: Key[] = [];
  const b = (tt: number, n: string, w = 1) => body.push({ t: tt, n, w });
  const aL = (tt: number, n: string, w = 1) => armL.push({ t: tt, n, w });
  const aR = (tt: number, n: string, w = 1) => armR.push({ t: tt, n, w });
  const h = (tt: number, n: string, w = 1) => head.push({ t: tt, n, w });
  const f = (tt: number, n: string, r = 7) => face.push({ t: tt, n, r });
  const m = (tt: number, x: number, v = 200) => move.push({ t: tt, n: 'go', x, v });
  const c = (tt: number, n: string) => cam.push({ t: tt, n });
  const e = (tt: number, n: string, s = '', k = 0) => ev.push({ t: tt, n, s, k });
  const cap = (tt: number, s: string) => e(tt, 'cap', s);
  e(0, 'screen', 'match'); e(0, 'mic', 'handR'); prop.push({ t: 0, n: 'micMouth', v: 0 });
  b(0, 'faceAud'); aL(0, 'rest'); aR(0, 'micDown'); h(0, 'aud'); f(0, 'deadpan'); c(0, 'med'); m(0, 540);
  cap(0, '① IDLE — breathing · blinking · weight shift');
  f(1.6, 'host', 5);
  cap(2.6, '② WALK — planted feet · opposite arm swing · camera tracks (parallax)');
  b(2.6, 'walkR'); m(2.7, 800, 210); c(2.6, 'track'); f(2.7, 'deadpan');
  b(5.0, 'walkL'); m(5.0, 300, 210); h(5.0, 'cam');
  b(7.3, 'faceAud'); m(7.4, 540, 160); h(7.3, 'aud'); c(7.4, 'med');
  cap(8.2, '③ GESTURES — point · count · explain · shrug');
  aR(8.2, 'point', 2); f(8.2, 'curious', 8); aL(8.9, 'cnt1', 2); aL(9.3, 'cnt2', 2); aL(9.7, 'cnt3', 2); aR(9.9, 'palmUp', 2); f(9.9, 'deadshrug', 8);
  b(9.9, 'shrug'); aL(9.9, 'shrugHand', 2.5); aR(9.9, 'shrugHand', 2.5); aL(11.2, 'rest'); aR(11.2, 'micDown'); b(11.2, 'faceAud');
  cap(11.8, '④ FALL & RECOVER — anticipation · impact · follow-through');
  c(11.8, 'dive'); aR(11.8, 'micMouth', 1.6); prop.push({ t: 11.8, n: 'micMouth', v: 1 });
  const dT = 12.2;
  b(dT, 'stumble', 2.4); aL(dT, 'flailA', 2.6); f(dT, 'shock', 14); b(dT + 0.26, 'air', 2.2); aL(dT + 0.26, 'flailB', 2.4);
  b(dT + 0.62, 'lie', 1.9); aL(dT + 0.77, 'clutch', 1.8); f(dT + 0.74, 'pain', 10); h(dT + 0.62, 'lieLook', 1.2);
  e(dT + 0.62, 'sfx', 'thud'); e(dT + 0.62, 'shake', '', 14); e(dT + 0.62, 'dust');
  b(dT + 1.7, 'lieKick', 2.4); b(dT + 2.2, 'lie', 1.4);
  b(dT + 2.9, 'getup1', 1.8); f(dT + 2.9, 'deadpan', 8); b(dT + 3.35, 'getup2', 1.6); aL(dT + 3.3, 'rest'); h(dT + 3.35, 'aud'); e(dT + 3.8, 'dust');
  c(dT + 3.2, 'med');
  cap(16.9, '⑤ EXPRESSIONS — every face morphs, never pops');
  const seq = ['host', 'shock', 'grin', 'sly', 'pleading', 'rage', 'laugh', 'deadpan'];
  seq.forEach((n, i) => f(16.9 + i * 0.62, n, 9));
  c(16.9, 'tight'); b(16.9, 'faceAud'); aR(16.9, 'micMouth');
  cap(22.0, '⑥ LIP SYNC — mouth follows the Bangla words');
  const txt = 'আচ্ছা, রাতে স্বপ্নে আপনারা কী দেখেন?';
  lines.push({ id: 'T1', who: 'me', text: txt, sub: 'আচ্ছা, রাতে *স্বপ্নে* আপনারা|কী দেখেন?', syll: 13, t0: 22.4, dur: 2.4, loud: 1, lip: lipsync(txt, 2.4) });
  f(22.3, 'curious', 8); f(24.6, 'deadpan', 5); c(22.0, 'close');
  c(25.4, 'med'); e(25.4, 'cap', ''); b(25.4, 'faceAud'); h(25.4, 'aud');
  return { dur: 26.4, loop: true, lines, body, armL, armR, head, face, prop, move, cam, ev };
}
