// Timeline data for the 30-second short: scenes, voice-over cues, subtitles and sound events.

export const TOTAL = 30000;

export interface SceneMeta {
  id: number;
  start: number;
  end: number;
  title: string;
  desc: string;
}

export const SCENES: SceneMeta[] = [
  { id: 1, start: 0, end: 4000, title: 'দ্য হুক', desc: 'কালো পর্দা · সতর্কতা' },
  { id: 2, start: 4000, end: 12000, title: 'দ্য বিল্ড-আপ', desc: 'জ্বলন্ত মরিচ · ড্রাম বাড়ছে' },
  { id: 3, start: 12000, end: 20000, title: 'দ্য টুইস্ট', desc: 'স্লো-মোশন · ফ্রিজ · হার্টবিট' },
  { id: 4, start: 20000, end: 30000, title: 'দ্য ভাইরাল এন্ডিং', desc: 'বিয়ের কার্ড · ভাঙা হার্ট' },
];

export interface Cue {
  start: number;
  end: number;
  text: string;
  keys?: string[];
  rate?: number;
}

// Narrator voice-over cues. These are NEVER lip-synced by any character.
export const CUES: Cue[] = [
  { start: 300, end: 3900, text: 'বিজ্ঞানীরা একটা মরিচ বানিয়েছেন, যেটা খেলে মানুষ ৩ দিন কথা বলতে পারে না!', keys: ['মরিচ', '৩ দিন'] },
  { start: 4300, end: 6100, text: 'এই মরিচ লাভার চেয়েও গরম।', keys: ['লাভার'] },
  { start: 6200, end: 8100, text: 'খাওয়ার সাথে সাথে চোখ দিয়ে পানি, কান দিয়ে ধোঁয়া,', keys: ['চোখ দিয়ে পানি', 'কান দিয়ে ধোঁয়া'] },
  { start: 8200, end: 9300, text: 'আর আত্মা সোজা শরীর ছেড়ে বেরিয়ে যায়!', keys: ['আত্মা'] },
  { start: 9400, end: 11800, text: 'এমন একটা নয়, তুমি এক টন মরিচ একসাথে খেয়ে ফেললে!', keys: ['এক টন মরিচ'] },
  { start: 16400, end: 18200, text: 'কিন্তু একটা কথা বলো...', rate: 0.85 },
  { start: 18300, end: 19800, text: 'ওই এক টন মরিচের জ্বালা কি সত্যিই এত বেশি, নাকি...', keys: ['জ্বালা'], rate: 0.9 },
  { start: 20300, end: 23200, text: '...নাকি ওই জ্বালা, যেদিন তোমার এক্সের বিয়ের কার্ড হাতে এসেছিল', keys: ['এক্সের বিয়ের কার্ড'] },
  { start: 23300, end: 25500, text: 'আর তুমি ভদ্রতা করে বলেছিলে, "অবশ্যই আসব!"', keys: ['অবশ্যই আসব!'] },
  { start: 26200, end: 29700, text: 'মরিচের জ্বালা পানি খেলে কমে, কিন্তু এই জ্বালা... ভাই, এর কোনো ওষুধ নেই। 💀', keys: ['এর কোনো ওষুধ নেই'] },
];

export type SfxKind = 'drone' | 'kick' | 'heart' | 'note' | 'whoosh' | 'boing' | 'thud';

export interface SfxEvent {
  t: number;
  kind: SfxKind;
  freq?: number;
}

function buildSound(): SfxEvent[] {
  const ev: SfxEvent[] = [];
  // Hook: low suspense drone
  ev.push({ t: 0, kind: 'drone' });
  // Build-up: drum beat that speeds up
  let t = 4000;
  while (t < 12000) {
    ev.push({ t, kind: 'kick' });
    const bpm = 80 + 70 * ((t - 4000) / 8000);
    t += Math.round(60000 / bpm);
  }
  // Twist: only a heartbeat
  for (let h = 12000; h < 19800; h += 850) ev.push({ t: h, kind: 'heart' });
  // Ending: sad violin-like notes, then a meme boing, then a heart-crack thud
  ([[20000, 440], [20900, 392], [21800, 349], [22700, 330]] as [number, number][]).forEach(([time, f]) =>
    ev.push({ t: time, kind: 'note', freq: f }),
  );
  ev.push({ t: 21100, kind: 'whoosh' });
  ev.push({ t: 23300, kind: 'boing' });
  ev.push({ t: 28200, kind: 'thud' });
  return ev.sort((a, b) => a.t - b.t);
}

export const SOUND_EVENTS: SfxEvent[] = buildSound();
