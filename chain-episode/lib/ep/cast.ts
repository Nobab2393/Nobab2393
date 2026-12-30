// Cast designs (locked), dialogue lines, subtitles and the face-acting tracks.
import { CharSpec } from './rig';
import { FKey, FaceP, faceTrack, tokenize, VTok, mouthAt, applyViseme } from './face';
import { trk } from './motion';

const OUT = '#1c1424';
export { OUT };

export const RAFI: CharSpec = {
  name: 'Rafi', skin: '#d79a63', skinSh: '#ad6f42', hair: '#1f1a2a', hairSh: '#0e0a16', hairStyle: 'quiff',
  shirt: '#8ec6ea', shirtSh: '#5f9bc4', pants: '#2c3a66', pantsSh: '#1b2549', shoe: '#2a2630', tie: '#a3263a', belt: '#5a3b24',
  sleeve: 1, collar: '#f2f8fc', build: 1, h: 1, seed: 11,
};
export const SAJIB: CharSpec = {
  name: 'Sajib', skin: '#b87a4b', skinSh: '#8f5a33', hair: '#17121c', hairSh: '#0a070e', hairStyle: 'cap', capColor: '#f6f1e4',
  shirt: '#45a574', shirtSh: '#2e7b53', pants: '#efe9dc', pantsSh: '#c7bfae', shoe: '#7a4b2a', tunic: true, sleeve: 1,
  build: 1.28, h: 1, belly: 1, mustache: true, seed: 23,
};
export const KARIM: CharSpec = {
  name: 'Mr. Karim', skin: '#e1ab7c', skinSh: '#b97f55', hair: '#a3a3b0', hairSh: '#74747f', hairStyle: 'balding', browC: '#8c8c98',
  shirt: '#c9a678', shirtSh: '#9d7d52', pants: '#c9a678', pantsSh: '#9d7d52', shoe: '#3a2a22', tie: '#2f6b5a', jacket: true, sleeve: 1,
  build: 1.18, h: 0.97, belly: 1.2, glasses: true, mustache: true, seed: 37,
};
const ex = (name: string, o: Partial<CharSpec>): CharSpec => ({ ...RAFI, name, tie: undefined, belt: '#3a2a22', collar: undefined, sleeve: 1, seed: 50 + name.length * 7, ...o });
export const EXTRAS: Record<string, CharSpec> = {
  nerv: ex('Nervous', { skin: '#c98d5c', skinSh: '#a06a3f', hair: '#2a1d14', hairSh: '#150e0a', hairStyle: 'short', shirt: '#f2c94c', shirtSh: '#c79e28', pants: '#3a3f55', pantsSh: '#262a3c', build: 0.95 }),
  girl: ex('Girl', { skin: '#e0a574', skinSh: '#b87d4f', hair: '#16101c', hairSh: '#0a060e', hairStyle: 'long', shirt: '#ec6f96', shirtSh: '#bc4a70', pants: '#4b4f78', pantsSh: '#32355a', build: 0.85, h: 0.96 }),
  lad: ex('Lad', { skin: '#c28558', skinSh: '#9a6339', hair: '#241a14', hairSh: '#120c09', hairStyle: 'short', shirt: '#ef8a3c', shirtSh: '#c06520', pants: '#5a5f6e', pantsSh: '#3e4250', build: 1.05 }),
  reader: ex('Reader', { skin: '#d49a68', skinSh: '#aa7144', hair: '#3a3038', hairSh: '#221a20', hairStyle: 'balding', shirt: '#7f6fd0', shirtSh: '#5a4aa8', pants: '#2f3646', pantsSh: '#1d2230', build: 1.1, glasses: true }),
  cleaner: ex('Cleaner', { skin: '#a8703f', skinSh: '#80502a', hair: '#e8e8ea', hairSh: '#b8b8c0', hairStyle: 'cap', capColor: '#f4f0e8', shirt: '#c9d0d6', shirtSh: '#9aa4ad', pants: '#4f6b8f', pantsSh: '#364b66', shoe: '#5a3d26', sleeve: 0, build: 0.95, mustache: true }),
};

// ------------------- dialogue -------------------
export interface Line { id: string; who: 'rafi' | 'sajib' | 'karim' | 'vo'; t0: number; t1: number; text: string; bn: string; amp: number; vo?: boolean; scream?: boolean; wob?: number; pitch?: number }
export const LINES: Line[] = [
  { id: 'hook', who: 'rafi', t0: 1.25, t1: 7.5, amp: 0.85, wob: 0.2, text: 'Jibone breakup-o dekhechi, bill-o dekhechi, exam result-o dekhechi... kintu ei ek second er kosto-r kache sob har mane.', bn: 'জীবনে ব্রেকআপও দেখেছি, বিলও দেখেছি, এক্সাম রেজাল্টও দেখেছি... কিন্তু এই এক সেকেন্ডের কষ্টের কাছে সব হার মানে।' },
  { id: 'vo1', who: 'vo', vo: true, t0: 8.3, t1: 12.9, amp: 0.9, text: 'Interview-er 5 minute age. Washroom-e dhuke, jhotpot pant pore chain tani...', bn: 'ইন্টারভিউয়ের পাঁচ মিনিট আগে। ওয়াশরুমে ঢুকে, ঝটপট প্যান্ট পরে চেইন টানি।' },
  { id: 'vo2', who: 'vo', vo: true, t0: 14.0, t1: 18.2, amp: 0.9, text: 'Chain atke gelo. Tanchi... atkey. Aro jore tanchi... aro beshi atkey.', bn: 'চেইন আটকে গেল। টানছি... আটকে। আরও জোরে টানছি... আরও বেশি আটকে।' },
  { id: 'saj', who: 'sajib', t0: 19.45, t1: 20.55, amp: 1.25, text: 'Bhai, ar koto time?', bn: 'ভাই, আর কত টাইম?' },
  { id: 'raf2', who: 'rafi', t0: 20.8, t1: 23.9, amp: 0.8, wob: 1, text: 'Ek minute... ekta... juddho cholche.', bn: 'এক মিনিট... একটা... যুদ্ধ চলছে।' },
  { id: 'vo3', who: 'vo', vo: true, t0: 24.2, t1: 26.1, amp: 0.6, text: 'Tarpor... ek moment of silence...', bn: 'তারপর... এক মুহূর্তের নীরবতা।' },
  { id: 'vo4', who: 'vo', vo: true, t0: 26.3, t1: 27.4, amp: 0.7, text: 'Ek tan... ar ekta chhoto cheerkar...', bn: 'এক টান... আর একটা ছোট্ট চিৎকার।' },
  { id: 'scr', who: 'rafi', scream: true, t0: 27.55, t1: 28.5, amp: 1.5, text: 'aaaaaah', bn: '' },
  { id: 'vo5', who: 'vo', vo: true, t0: 29.5, t1: 30.4, amp: 0.7, text: 'Mukti.', bn: 'মুক্তি।' },
  { id: 'vo6', who: 'vo', vo: true, t0: 35.2, t1: 36.5, amp: 0.8, text: 'Interviewer jiggesh korlo:', bn: 'ইন্টারভিউয়ার জিজ্ঞেস করলো:' },
  { id: 'kar', who: 'karim', t0: 36.6, t1: 38.4, amp: 1, text: 'Tomar biggest challenge ki?', bn: 'তোমার সবচেয়ে বড় চ্যালেঞ্জ কী?' },
  { id: 'raf3', who: 'rafi', t0: 40.4, t1: 42.0, amp: 0.7, text: 'Sir... aj sokal-e ekta chhilo.', bn: 'স্যার... আজ সকালে একটা ছিল।' },
  { id: 'raf4', who: 'rafi', t0: 42.15, t1: 45.2, amp: 0.8, text: 'Ami ekhono recover korchi.', bn: 'আমি এখনো রিকভার করছি।' },
];
export interface LineT extends Line { toks: VTok[] }
export const LINE_T: LineT[] = LINES.map((l) => ({ ...l, toks: tokenize(l.text, l.t0, l.t1) }));

/** lip-sync: mouth shape for this speaker at time T (null when silent => no mouth moving in silence) */
export function lipFace(who: string, T: number, f: FaceP): FaceP {
  for (const l of LINE_T) {
    if (l.who !== who || l.vo) continue;
    if (T >= l.t0 - 0.05 && T <= l.t1 + 0.15) {
      const m = mouthAt(l.toks, T);
      if (m) return applyViseme(f, m, l.amp);
    }
  }
  return f;
}
export const isSpeaking = (who: string, T: number) => LINE_T.some((l) => l.who === who && !l.vo && T >= l.t0 && T <= l.t1);

// ------------------- subtitles (key words in yellow, marked *like this*) -------------------
export interface Sub { t0: number; t1: number; text: string; vo?: boolean }
export const SUBS: Sub[] = [
  { t0: 1.3, t1: 3.5, text: 'Jibone *breakup*-o dekhechi, *bill*-o dekhechi,' },
  { t0: 3.5, t1: 5.3, text: '*exam result*-o dekhechi...' },
  { t0: 5.3, t1: 7.7, text: 'kintu ei ek *second* er *kosto*-r kache sob *har* mane.' },
  { t0: 8.3, t1: 10.7, text: 'Interview-er *5 minute* age.', vo: true },
  { t0: 10.7, t1: 13.0, text: 'Washroom-e dhuke, jhotpot pant pore *chain* tani...', vo: true },
  { t0: 14.0, t1: 15.4, text: '*Chain* atke gelo.', vo: true },
  { t0: 15.4, t1: 16.7, text: 'Tanchi... *atkey*.', vo: true },
  { t0: 16.7, t1: 18.2, text: 'Aro jore tanchi... aro *beshi* atkey.', vo: true },
  { t0: 19.45, t1: 20.6, text: 'Bhai, ar *koto time*?' },
  { t0: 20.8, t1: 22.4, text: 'Ek minute... ekta...' },
  { t0: 22.4, t1: 23.95, text: '*juddho* cholche.' },
  { t0: 24.2, t1: 26.15, text: 'Tarpor... ek *moment of silence*...', vo: true },
  { t0: 26.3, t1: 27.45, text: 'Ek tan... ar ekta chhoto *cheerkar*...', vo: true },
  { t0: 27.55, t1: 28.7, text: '*AAAAHHH!*' },
  { t0: 29.5, t1: 30.5, text: '*Mukti.*', vo: true },
  { t0: 35.2, t1: 36.5, text: 'Interviewer jiggesh korlo:', vo: true },
  { t0: 36.6, t1: 38.5, text: 'Tomar *biggest challenge* ki?' },
  { t0: 40.4, t1: 42.1, text: 'Sir... aj *sokal*-e ekta chhilo.' },
  { t0: 42.15, t1: 45.4, text: 'Ami ekhono *recover* korchi.' },
];

// ------------------- face acting tracks (continuous across cuts) -------------------
export const RAFI_FACE: FKey[] = [
  { t: 0, e: 'shock', k: 0.7, o: { eL: 1.12, eR: 1.1, sweat: 0.35 } },
  { t: 1.2, e: 'deadpan', k: 1, o: { sweat: 0.3, pup: 0.75 }, d: 0.5 },
  { t: 1.9, e: 'wince', k: 0.55, o: { wet: 0.25 }, d: 0.3 },
  { t: 3.0, e: 'tired', k: 1, o: { sweat: 0.3, mSL: -0.5 }, d: 0.3 },
  { t: 4.0, e: 'dread', k: 0.9, d: 0.3 },
  { t: 5.1, e: 'determined', k: 0.55, o: { sweat: 0.8 }, d: 0.2 },
  { t: 5.55, e: 'strain', k: 0.8, o: { sweat: 0.9 }, d: 0.2 },
  { t: 6.9, e: 'deadpan', k: 1, o: { sweat: 0.6, wet: 0.35, gy: 0.2 }, d: 0.35 },
  { t: 7.9, e: 'determined', k: 0.8, o: { sweat: 0.5, eL: 1, eR: 1 }, d: 0.15 },
  { t: 9.3, e: 'surprised', k: 0.7, d: 0.1 },
  { t: 9.85, e: 'determined', k: 0.95, o: { sweat: 0.6 }, d: 0.1 },
  { t: 10.9, e: 'panic', k: 0.75, d: 0.2 },
  { t: 12.45, e: 'soft', k: 0.45, o: { sweat: 0.4, eL: 0.7, eR: 0.7 }, d: 0.2 },
  { t: 12.8, e: 'determined', k: 0.6, d: 0.15 },
  { t: 13.35, e: 'shock', k: 0.75, d: 0.08 },
  { t: 13.7, e: 'dread', k: 1, d: 0.18 },
  { t: 14.15, e: 'confused', k: 0.8, o: { sweat: 0.6, mSL: -0.5 }, d: 0.2 },
  { t: 14.75, e: 'wince', k: 0.9, o: { sweat: 0.8, bite: 0.7 }, d: 0.15 },
  { t: 15.6, e: 'strain', k: 0.8, d: 0.25 },
  { t: 16.7, e: 'strain', k: 1, d: 0.2 },
  { t: 17.4, e: 'strain', k: 1, o: { flush: 1, wet: 0.8, sq: 0.7 }, d: 0.3 },
  { t: 19.5, e: 'panic', k: 1, o: { gx: 0.8, gy: -0.2 }, d: 0.15 },
  { t: 20.55, e: 'panic', k: 0.9, o: { gx: -0.7 }, d: 0.2 },
  { t: 21.15, e: 'forced', k: 1, d: 0.12 },
  { t: 22.15, e: 'dread', k: 0.85, o: { gx: 0.4, gy: 0.7 }, d: 0.15 },
  { t: 22.85, e: 'determined', k: 1, o: { sweat: 0.7, wet: 0.4 }, d: 0.18 },
  { t: 24.1, e: 'determined', k: 0.6, o: { sweat: 0.5 }, d: 0.5 },
  { t: 24.5, e: 'soft', k: 0.3, o: { eL: 0.02, eR: 0.02, sweat: 0.4, bLy: 0.2, bRy: 0.2 }, d: 0.4 },
  { t: 26.0, e: 'determined', k: 0.75, o: { sweat: 0.7 }, d: 0.4 },
  { t: 26.45, e: 'strain', k: 1, d: 0.3 },
  { t: 27.15, e: 'strain', k: 1, o: { wet: 1, tear: 0.4, flush: 1 }, d: 0.3 },
  { t: 27.5, e: 'scream', k: 1, d: 0.07 },
  { t: 28.4, e: 'scream', k: 0.85, d: 0.15 },
  { t: 29.15, e: 'relief', k: 0.8, o: { sweat: 0.4, tear: 0.2 }, d: 0.55 },
  { t: 29.55, e: 'bliss', k: 0.85, d: 0.3 },
  { t: 30.15, e: 'smug', k: 0.9, d: 0.3 },
  { t: 33, e: 'smug', k: 1, d: 1 },
  { t: 35.0, e: 'smug', k: 0.7, d: 0.2 },
  { t: 36.6, e: 'polite', k: 0.5, o: { mSL: 0.2, mSR: 0.1 }, d: 0.3 },
  { t: 38.5, e: 'deadpan', k: 1, d: 0.35 },
  { t: 40.3, e: 'deadpan', k: 0.9, d: 0.1 },
  { t: 41.2, e: 'deadpan', k: 1, o: { mSL: 0.1, mSR: 0.0, bLy: 0.15 }, d: 0.2 },
  { t: 42.25, e: 'smug', k: 0.6, o: { eL: 0.8, eR: 0.8 }, d: 0.2 },
  { t: 44.4, e: 'determined', k: 0.5, o: { press: 0.3, eL: 0.85 }, d: 0.2 },
  { t: 45.2, e: 'deadpan', k: 0.9, o: { mSL: 0.2, mSR: 0.1 }, d: 0.25 },
];
export const SHADES: [number, number][] = [[30.0, 0], [30.2, 0.5], [30.55, 1], [38.45, 1], [38.8, 0.5], [60, 0.5]];
export const rafiExtraBlinks: (number | [number, number])[] = [0.75, 4.3, [6.95, 0.45], 10.2, 13.55, 14.9, 19.9, 21.3, [24.3, 0.5], 25.95, 29.2, [30.0, 0.35], 41.0, [38.9, 0.45], [43.5, 0.4]];
export const rafiFace = (T: number): FaceP => {
  const f = faceTrack(RAFI_FACE, T);
  return { ...f, shades: Math.max(f.shades, trk(SHADES, T)) };
};

export const SAJIB_FACE: FKey[] = [
  { t: 0, e: 'annoyed', k: 0.7 },
  { t: 18.3, e: 'annoyed', k: 0.9, o: { gx: -0.4 } },
  { t: 18.5, e: 'glare', k: 0.8, d: 0.1 },
  { t: 19.4, e: 'desperate', k: 1, d: 0.12 },
  { t: 20.55, e: 'annoyed', k: 1, o: { gx: 0.3, gy: 0.2 }, d: 0.2 },
  { t: 27.4, e: 'annoyed', k: 0.6, d: 0.2 },
  { t: 27.55, e: 'shock', k: 1, o: { sweat: 0.5 }, d: 0.08 },
  { t: 28.9, e: 'panic', k: 0.6, d: 0.3 },
  { t: 30.6, e: 'desperate', k: 0.8, d: 0.2 },
  { t: 31.6, e: 'awe', k: 0.6, o: { gx: 0.6 }, d: 0.3 },
  { t: 33.2, e: 'desperate', k: 1, o: { sweat: 1 }, d: 0.3 },
];
export const KARIM_FACE: FKey[] = [
  { t: 0, e: 'neutral', k: 1 },
  { t: 35.0, e: 'bored', k: 0.7, o: { gx: 0.3 }, d: 0.2 },
  { t: 35.6, e: 'think', k: 0.6, o: { gx: 0.5 }, d: 0.3 },
  { t: 36.5, e: 'polite', k: 0.8, o: { bLy: 0.5, gx: 0.2 }, d: 0.2 },
  { t: 38.5, e: 'confused', k: 0.6, o: { gx: 0.3, gy: 0.1 }, d: 0.3 },
  { t: 39.6, e: 'bored', k: 0.5, o: { gx: 0.3 }, d: 0.4 },
  { t: 40.45, e: 'confused', k: 0.8, d: 0.12 },
  { t: 41.95, e: 'shock', k: 0.8, d: 0.08 },
  { t: 42.5, e: 'confused', k: 0.9, o: { bLy: 0.9 }, d: 0.15 },
  { t: 44.1, e: 'holdLaugh', k: 0.7, d: 0.3 },
  { t: 45.2, e: 'holdLaugh', k: 1, d: 0.2 },
  { t: 46.2, e: 'grin', k: 0.7, d: 0.25 },
];
export const kExtra: (number | [number, number])[] = [36.4, 38.7, [39.8, 0.4], 42.0, 44.6, 45.9];
export const sExtra: (number | [number, number])[] = [18.8, 20.2, 28.3, 31.9];
