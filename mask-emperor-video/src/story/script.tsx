import type { Cam, CastMember, Line, Overlay, Project, SfxEv, Shot } from '../engine/types';
import { clamp, lerp, ss } from '../engine/types';
import {
  BrokenShield, Citadel, Flashback, Ruins, RuneShield, SkyIncursion, SnapFlash,
  SplitPanel, SwitchHand, Throne, WarMaul,
} from '../components/Scenery';

const L = (id: string, who: Line['who'], t0: number, t1: number, text: string, style?: Line['style']): Line => ({ id, who, t0, t1, text, style });

/** zoom toward a focus point; the focus drifts to screen centre as the zoom completes */
const push = (t0: number, t1: number, zmax: number, fx: number, fy: number) => (t: number): Cam => {
  const k = ss((t - t0) / (t1 - t0));
  const z = lerp(1, zmax, k);
  const f = zmax === 1 ? 0 : (1 - 1 / z) / (1 - 1 / zmax);
  return { z, x: 540 + (fx - 540) * f, y: 960 + (fy - 960) * f };
};

/* ================= FULL STORY (90 s) ================= */
export const storyLines: Line[] = [
  L('l1', 'narrator', 0.2, 3.2, 'ওমেগা-ভার্সের সবচেয়ে বড় *দুঃস্বপ্ন* আজ সত্যি হতে যাচ্ছে…'),
  L('l2', 'narrator', 3.2, 6.4, 'কারণ সম্রাট ভ্যারক যখন যুদ্ধক্ষেত্রে দাঁড়িয়ে তার *মুখোশটা* খুলল, পুরো মাল্টিভার্স *থমকে গেল!*'),
  L('l3', 'narrator', 6.4, 11.2, 'নিউ-ভেগা থেকে আয়রনহিল—ভ্যানগার্ডদের ডিফেন্স লাইন চোখের পলকে *ধ্বংস।*'),
  L('l4', 'narrator', 11.2, 14.8, 'দলনেতার মহাঢাল *দু’টুকরো,* নোভা টেকনোলজি অকেজো।'),
  L('l5', 'narrator', 14.8, 18.4, 'জাদুকর ওরেনের সব টাইমলাইন ক্যালকুলেশন *ফেল* করেছে।'),
  L('l6', 'narrator', 18.4, 25.6, 'কারণ এই ভিলেন কোনো এলিয়েন বা দেবতা নয়—সে বিজ্ঞান আর *ডার্ক ম্যাজিককে* একসাথে মিশিয়ে তৈরি করেছে মাল্টিভার্সের সবচেয়ে বিধ্বংসী অস্ত্র।'),
  L('l7', 'kai', 26.0, 27.5, 'তুমি… *কে?*', 'tremble'),
  L('l8', 'narrator', 28.3, 33.0, 'ঠিক *২৮তম সেকেন্ডে* ভ্যারক তার মুখের মাস্কটা খুলে ফেলল… আর কাইয়ের পায়ের নিচ থেকে পৃথিবী *সরে গেল!*'),
  L('l9', 'narrator', 33.0, 37.0, 'সামনে দাঁড়িয়ে থাকা লোকটা আর কেউ নয়… *প্রফেসর আরিন ভস!*'),
  L('l10', 'narrator', 37.0, 41.5, 'কিন্তু এ আমাদের চেনা *মেন্টর* নয়!'),
  L('l11', 'narrator', 41.8, 44.4, 'এ হলো অন্য এক ইউনিভার্সের *আরিন ভস।*'),
  L('l12', 'narrator', 44.4, 47.2, 'যে ইউনিভার্সে ধ্বংসদেবতা গোরাথকে থামাতে গিয়ে আরিন *ব্যর্থ* হয়েছিল।'),
  L('l13', 'narrator', 47.2, 53.2, 'চোখের সামনে নিজের মেয়ে নিয়া আর কাইকে *ছাই* হতে দেখে পাগল হয়ে যাওয়া এই আরিন বিজ্ঞান ছেড়ে বেছে নেয় *ডার্ক ম্যাজিক।*'),
  L('l14', 'narrator', 53.2, 56.6, 'সে জয় করে ভ্যালডোরিয়ার সিংহাসন, হয়ে ওঠে *‘সম্রাট ভ্যারক’!*'),
  L('l15', 'narrator', 56.6, 58.8, 'ভ্যারক কাইয়ের দিকে তাকিয়ে বরফের মতো *ঠাণ্ডা* গলায় বলে—'),
  L('l16', 'tyrant', 58.8, 64.6, 'আমি একবার সবাইকে বাঁচাতে গিয়ে আমার *পরিবার* হারিয়েছি, কিড। এবার পুরো মাল্টিভার্স পুড়িয়ে হলেও… আমি আমার *মেয়েকে* ফিরিয়ে আনবো!', 'cold'),
  L('l17', 'narrator', 64.8, 67.4, 'ইনকার্শন শুরু হতে আর মাত্র *এক মিনিট* বাকি।'),
  L('l18', 'narrator', 67.4, 72.8, 'কাইয়ের হাতের ওই সুইচে একটা চাপ দিলেই এই ভ্যারিয়েন্ট আরিন সেকেন্ডে *ভস্ম* হয়ে যাবে এবং বেঁচে যাবে আর্থ-প্রাইম।'),
  L('l19', 'narrator', 72.8, 74.6, 'কিন্তু তখনই জাদুকর ওরেন *চিৎকার* করে ওঠে—'),
  L('l20', 'orren', 74.6, 83.0, 'কাই, ও ভ্যারক হলেও ওর সোল আমাদের আরিনের সাথে *কোয়ান্টাম লকড!* ওকে মারলে আমাদের ইউনিভার্সের সেই হিরো আরিন ভসের অস্তিত্ব ইতিহাস থেকে *চিরতরে মুছে* যাবে—কেউ কোনোদিন জানবে না যে এমন কেউ কখনো ছিল!', 'shout'),
  L('l21', 'narrator', 83.0, 86.0, 'আর না মারলে… আগামী ৬০ সেকেন্ডে আমাদের পৃথিবী *ছাই* হয়ে যাবে!'),
  L('l22', 'narrator', 86.0, 90.0, 'নিজের পিতৃতুল্য মেন্টরের স্মৃতি চিরতরে মুছে দেবে, নাকি নিজের পৃথিবীকে মরতে দেখবে? তুমি কাই হলে কোন সিদ্ধান্তটা নিতে? *১ নাকি ২?* কমেন্টে বলো… কারণ এই চরম মুহূর্তে—'),
];

const storyOverlays: Overlay[] = [
  { t0: 0, t1: 6, kind: 'title', text: 'ভ্যারকের মুখোশের নিচে এ কে?! 😱' },
  { t0: 6.2, t1: 9.6, kind: 'badge', text: 'আর্থ-প্রাইমের পতন' },
  { t0: 18.6, t1: 22.4, kind: 'badge', text: '⚠ ইনকার্শন শুরু' },
  { t0: 36.6, t1: 41.4, kind: 'reveal', text: 'আরিন ভস?!' },
  { t0: 42.0, t1: 45.4, kind: 'badge', text: 'ফ্ল্যাশব্যাক • আর্থ-মিরর' },
  { t0: 54.4, t1: 58.6, kind: 'name', text: 'সম্রাট ভ্যারক', sub: 'ভ্যালডোরিয়ার সিংহাসন' },
  { t0: 65.8, t1: 80.6, kind: 'countdown', text: '60' },
  { t0: 80.8, t1: 86.0, kind: 'options', text: '১ = ভ্যারককে মারো (আরিন ভসের আত্মত্যাগ ইতিহাস থেকে মুছে যাবে)', sub: '২ = সুযোগ দাও (আমাদের পৃথিবী আজই শেষ হবে)' },
];

const storySfx: SfxEv[] = [
  { t: 0.0, type: 'crunch' }, { t: 0.05, type: 'braam', dur: 3.2 }, { t: 0.2, type: 'drone', dur: 6 },
  { t: 6.2, type: 'siren', dur: 9 }, { t: 6.5, type: 'violin', dur: 16, gain: 1 }, { t: 8.4, type: 'boom', gain: 0.7 },
  { t: 12.2, type: 'boom', gain: 0.5 }, { t: 13.3, type: 'shatter' }, { t: 13.3, type: 'boom', gain: 0.8 },
  { t: 18.6, type: 'drone', dur: 7.5 }, { t: 21.8, type: 'riser', dur: 3.8 }, { t: 25.6, type: 'boom', gain: 0.9 },
  { t: 27.6, type: 'clank', gain: 0.6 },
  // 28.0 mask off — total vacuum silence, then a heavy heartbeat
  { t: 28.0, type: 'clank', gain: 1 },
  { t: 28.9, type: 'heart', dur: 13 },
  { t: 33.2, type: 'stinger', gain: 0.5 }, { t: 36.6, type: 'stinger', gain: 0.7 },
  { t: 42.0, type: 'whoosh', dur: 1.2 }, { t: 42.4, type: 'boom', gain: 0.6 }, { t: 42.0, type: 'choir', dur: 15 },
  { t: 43.2, type: 'wisp', dur: 4.5 }, { t: 50.3, type: 'page' }, { t: 53.6, type: 'braam', dur: 2.5, gain: 0.6 },
  { t: 59.0, type: 'pad', dur: 6.5 },
  { t: 65.8, type: 'tick', dur: 19.8 }, { t: 65.8, type: 'drone', dur: 12 }, { t: 72.8, type: 'stinger', gain: 0.8 },
  { t: 83.0, type: 'riser', dur: 6.8 }, { t: 83.2, type: 'heart', dur: 6.6 },
];

/* ---------- shots ---------- */
const kaiBase = { tears: 1, blood: true, bruise: true };

const storyShots: Shot[] = [
  // 0 — HOOK
  {
    t0: 0, t1: 6,
    bg: (_lt, t) => <Ruins t={t} tone="fire" />,
    cast: [{
      key: 'tyrant', x: 540, y: 1080, s: 1.55, extras: { mask: 'on', hood: true },
      cue: { emo: [[0, 'cold']], gest: [{ t: 1.0, name: 'toMask', dur: 4.8 }], look: [[0, 0, 0]] },
    }],
    fg: () => <WarMaul x={250} y={1640} rot={-20} s={1.05} />,
    look: 'warm',
  },
  // 1 — citadel in ruins
  {
    t0: 6, t1: 11.2,
    bg: (_lt, t) => <Citadel t={t} />,
    cast: [],
    fg: (_lt, t) => <BrokenShield x={520} y={1560 + Math.sin(t) * 0} />,
    look: 'cold',
  },
  // 2 — shield breaks
  {
    t0: 11.2, t1: 18.4,
    bg: (_lt, t) => (
      <g>
        <Citadel t={t} siren={false} />
        {t < 13.3 && <RuneShield cx={540} cy={800} t={t} crack={ss((t - 11.9) / 1.4)} shatter={0} />}
      </g>
    ),
    cast: [{
      key: 'orren', x: 540, y: 1060, s: 1.5,
      cue: {
        emo: [[11.2, 'angry'], [13.3, 'shocked'], [15.0, 'fear'], [15.7, 'thinking'], [17.6, 'sad']],
        gest: [
          { t: 11.4, name: 'stop', dur: 2.0 }, { t: 13.4, name: 'defend', dur: 1.8 },
          { t: 15.7, name: 'chin', dur: 1.9 }, { t: 17.7, name: 'shakeHead', dur: 0.7 },
        ],
        look: [[11.2, 0, 0], [15.4, 0.6, -0.6], [17.4, -0.5, 0.5]],
        blinks: [13.65, 15.5],
      },
    }],
    fg: (_lt, t) => (t >= 13.3 ? <RuneShield cx={540} cy={800} t={t} crack={1} shatter={clamp((t - 13.3) / 1.1)} /> : null),
    look: 'cold',
  },
  // 3 — incursion sky
  {
    t0: 18.4, t1: 26,
    bg: (_lt, t) => <SkyIncursion t={t} p={ss((t - 18.4) / 7.6)} mask={t > 21 ? ss((t - 21) / 3) * 0.75 : 0} red={t > 24 ? 1 : 0} />,
    cast: [{
      key: 'orren', x: 540, y: 1500, s: 1.25,
      cue: {
        emo: [[18.4, 'shocked'], [21.8, 'fear'], [24.0, 'grief']],
        gest: [{ t: 18.8, name: 'freeze', dur: 2.6 }, { t: 22.0, name: 'shakeHead', dur: 1.0 }, { t: 23.6, name: 'plead', dur: 2.0 }],
        look: [[18.4, 0.3, -1], [21, -0.3, -1], [23.5, 0, -0.4]],
        blinks: [21.9],
      },
    }],
    look: 'cold',
  },
  // 4 — Kai on the ground
  {
    t0: 26, t1: 27.6,
    bg: (_lt, t) => <Ruins t={t} tone="dim" />,
    cast: [{
      key: 'kai', x: 540, y: 1160, s: 1.5, tilt: -10, extras: kaiBase,
      cue: { emo: [[26, 'fear'], [26.8, 'sad']], gest: [{ t: 26.0, name: 'aim', dur: 1.6 }], look: [[26, 0, -0.7]], blinks: [27.1] },
    }],
    cam: push(26, 27.6, 1.1, 540, 880),
    look: 'cold',
  },
  // 5 — MASK OFF at 28.0
  {
    t0: 27.6, t1: 32,
    bg: (_lt, t) => <Ruins t={t} tone="dark" />,
    cast: [{
      key: 'tyrant', x: 540, y: 1080, s: 1.55,
      dyn: (t) => (t < 28 ? { mask: 'on' as const } : { mask: 'fly' as const, maskP: (t - 28) / 1.4 }),
      cue: {
        emo: [[27.6, 'cold'], [30.4, 'mad']],
        gest: [{ t: 27.6, name: 'maskOff', dur: 1.35 }],
        look: [[27.6, -0.3, 0.2], [29, 0, 0]],
        blinks: [29.6],
      },
    }],
    cam: push(28.3, 32, 1.14, 540, 790),
    look: 'cold',
  },
  // 6 — Kai reacts
  {
    t0: 32, t1: 36.4,
    bg: (_lt, t) => <Ruins t={t} tone="dim" />,
    cast: [{
      key: 'kai', x: 540, y: 1130, s: 1.5, tilt: -8, extras: kaiBase,
      cue: {
        emo: [[32, 'shocked'], [34.5, 'grief']],
        gest: [{ t: 32.1, name: 'freeze', dur: 3.0 }],
        look: [[32, 0.5, -0.6]],
        blinks: [33.6],
      },
    }],
    look: 'cold',
  },
  // 7 — the face
  {
    t0: 36.4, t1: 42,
    bg: (_lt, t) => <Ruins t={t} tone="dark" />,
    cast: [{
      key: 'tyrant', x: 540, y: 1040, s: 1.6,
      cue: {
        emo: [[36.4, 'cold'], [39.2, 'mad']],
        look: [[36.4, 0.4, 0], [39, 0, 0]],
        blinks: [38.8],
      },
    }],
    cam: push(36.4, 42, 1.1, 540, 780),
    look: 'cold',
  },
  // 8 — flashback dust
  {
    t0: 42, t1: 47.6,
    bg: (_lt, t) => <Flashback t={t} />,
    cast: [
      {
        key: 'nia', x: 330, y: 1260, s: 0.95,
        dyn: (t) => ({ dust: ss((t - 43.3) / 2.4) }),
        cue: {
          emo: [[42, 'happy'], [42.9, 'fear'], [44.2, 'sad']],
          gest: [{ t: 42.9, name: 'plead', dur: 1.5 }],
          look: [[42, 0.4, 0], [43, 0.6, -0.5]],
        },
      },
      {
        key: 'kaiTeen', x: 760, y: 1190, s: 1.15,
        dyn: (t) => ({ dust: ss((t - 43.8) / 2.4) }),
        cue: {
          emo: [[42, 'normal'], [43.0, 'shocked'], [44.5, 'sad']],
          gest: [{ t: 43.0, name: 'defend', dur: 1.8 }],
          look: [[42, -0.4, 0], [43, -0.6, -0.5]],
        },
      },
    ],
    fg: (_lt, t) => <SnapFlash p={(t - 42.9) / 0.9} />,
    look: 'dim',
  },
  // 9 — grabs the black ledger
  {
    t0: 47.6, t1: 53.4,
    bg: (_lt, t) => <Flashback t={t} dark={1} />,
    cast: [{
      key: 'arin', x: 540, y: 1060, s: 1.5,
      dyn: (t) => ({ holding: t > 50.4 ? ('book' as const) : ('none' as const), tears: t < 50 ? 1 : 0 }),
      cue: {
        emo: [[47.6, 'grief'], [50.0, 'mad'], [52.3, 'mad']],
        gest: [{ t: 47.8, name: 'face', dur: 2.0 }, { t: 50.2, name: 'grab', dur: 3.1 }],
        look: [[47.6, 0, 0.4], [50.4, 0, 0.7], [52.4, 0, 0]],
        blinks: [50.1],
      },
    }],
    fg: (_lt, t) => <rect x={0} y={0} width={1080} height={1920} fill="#ff2a2a" opacity={t > 50.4 ? 0.1 + 0.05 * Math.sin(t * 4) : 0} />,
    look: 'dim',
  },
  // 10 — throne
  {
    t0: 53.4, t1: 59,
    bg: (_lt, t) => <Throne t={t} />,
    cast: [{
      key: 'tyrant', x: 540, y: 1060, s: 1.5,
      cue: {
        emo: [[53.4, 'cold'], [56, 'mad']],
        gest: [{ t: 54.2, name: 'explain', dur: 2.6 }],
        look: [[53.4, 0, -0.2], [56.6, 0.7, 0.1]],
        turn: [[53.4, 0], [56.6, 0.6]],
        blinks: [56.3],
      },
    }],
    look: 'cold',
  },
  // 11 — two-shot, the big line (slow push-in)
  {
    t0: 59, t1: 65.6,
    bg: (_lt, t) => <Ruins t={t} tone="dim" />,
    cast: [
      {
        key: 'tyrant', x: 590, y: 900, s: 1.35,
        cue: {
          emo: [[59, 'cold'], [60.9, 'angry'], [62.2, 'angry'], [64.0, 'grief']],
          gest: [
            { t: 60.9, name: 'heart', dur: 1.4 }, { t: 62.1, name: 'jab', dur: 0.9 },
            { t: 62.9, name: 'fist', dur: 1.2 }, { t: 64.0, name: 'heart', dur: 1.5 },
          ],
          look: [[59, -0.5, 0.4], [62, -0.4, 0.5], [64.2, 0, 0]],
          turn: [[59, -0.4]],
          blinks: [64.3],
        },
      },
      {
        key: 'kai', x: 260, y: 1500, s: 0.85, tilt: -8, extras: kaiBase,
        cue: {
          emo: [[59, 'sad'], [62.5, 'grief']],
          gest: [{ t: 63.6, name: 'shakeHead', dur: 1.0 }],
          look: [[59, 0.7, -0.4]],
        },
      },
    ],
    cam: push(59, 65.6, 1.14, 590, 700),
    look: 'dim',
  },
  // 12 — the detonator
  {
    t0: 65.6, t1: 72.8,
    bg: (_lt, t) => <SkyIncursion t={t} p={0.85 + 0.15 * ss((t - 65.6) / 7)} red={1} />,
    cast: [{
      key: 'kai', x: 540, y: 1150, s: 1.5, extras: { ...kaiBase, holding: 'device' },
      cue: {
        emo: [[65.6, 'fear'], [68.5, 'grief'], [70.8, 'cold']],
        gest: [{ t: 65.9, name: 'device', dur: 6.8 }],
        look: [[65.6, 0, 0.8], [69.6, 0.5, -0.3], [71.2, 0, 0.8]],
        blinks: [70.9],
      },
    }],
    look: 'cold',
  },
  // 13 — Orren screams
  {
    t0: 72.8, t1: 80.6,
    bg: (_lt, t) => <SkyIncursion t={t} p={1} red={1} />,
    cast: [{
      key: 'orren', x: 540, y: 1040, s: 1.55,
      cue: {
        emo: [[72.8, 'fear'], [74.6, 'angry'], [78.2, 'angry'], [79.8, 'grief']],
        gest: [
          { t: 73.0, name: 'stop', dur: 1.5 }, { t: 74.9, name: 'warn', dur: 1.5 },
          { t: 76.6, name: 'explain', dur: 1.9 }, { t: 78.8, name: 'jab', dur: 1.5 },
        ],
        look: [[72.8, 0, 0]],
        blinks: [74.5],
      },
    }],
    look: 'cold',
  },
  // 14 — split-screen dilemma
  {
    t0: 80.6, t1: 86,
    subPos: 'low',
    bg: (_lt, t) => (
      <g>
        <rect x={-40} y={-40} width={1160} height={2000} fill="#0b0710" />
        <clipPath id="pTop"><rect x={0} y={0} width={1080} height={690} /></clipPath>
        <clipPath id="pBot"><rect x={0} y={690} width={1080} height={690} /></clipPath>
        <g clipPath="url(#pTop)"><SplitPanel kind="warm" t={t} /></g>
        <g clipPath="url(#pBot)"><SplitPanel kind="cold" t={t} /></g>
      </g>
    ),
    cast: [
      {
        key: 'mentor', x: 540, y: 560, s: 1.0,
        clip: { type: 'rect', x: 0, y: 0, w: 1080, h: 690 },
        cue: { emo: [[80.6, 'happy']], gest: [{ t: 82.4, name: 'nod', dur: 1.0 }], look: [[80.6, 0, 0]] },
      },
      {
        key: 'tyrant', x: 540, y: 1250, s: 1.0, extras: { red: true },
        clip: { type: 'rect', x: 0, y: 690, w: 1080, h: 690 },
        cue: { emo: [[80.6, 'angry']], look: [[80.6, 0, 0]] },
      },
      {
        key: 'orren', x: 290, y: 800, s: 0.62,
        clip: { type: 'circle', cx: 290, cy: 690, r: 172 }, ring: '#ffd36b',
        cue: {
          emo: [[80.6, 'angry'], [82.0, 'grief'], [83.2, 'fear']],
          gest: [{ t: 80.8, name: 'warn', dur: 1.3 }, { t: 82.2, name: 'heart', dur: 1.5 }],
          look: [[80.6, 0, 0]],
        },
      },
    ],
    fg: (_lt, t) => (
      <g>
        <rect x={0} y={680} width={1080} height={20} fill="#0b0710" />
        <clipPath id="pipK"><circle cx={790} cy={690} r={172} /></clipPath>
        <g clipPath="url(#pipK)"><g transform="translate(790,690) scale(0.82) translate(-790,-690)"><SwitchHand cx={790} cy={700} t={t} /></g></g>
        <circle cx={790} cy={690} r={172} fill="none" stroke="#ff4a4a" strokeWidth={12} />
        <circle cx={540} cy={690} r={54} fill="#c8102e" stroke="#fff" strokeWidth={8} />
        <text x={540} y={708} textAnchor="middle" fontSize={50} fontWeight={900} fill="#fff" fontFamily="Arial Black, sans-serif">VS</text>
      </g>
    ),
    look: 'normal',
  },
  // 15 — outro: advance + zoom into the black pupil
  {
    t0: 86, t1: 90,
    bg: (_lt, t) => <Ruins t={t} tone="dim" />,
    cast: [
      {
        key: 'tyrant', x: 560, y: 900, s: 1.25,
        cue: {
          emo: [[86, 'cold'], [88, 'mad']],
          look: [[86, -0.6, 0.5], [88.4, 0, 0]],
          ds: [[86, 1.0], [88.4, 1.12]],
          dx: [[86, 0], [88.4, 10]],
          noBlink: [[88.2, 90]],
        },
      },
      {
        key: 'kai', x: 240, y: 1560, s: 0.8, tilt: -8, extras: { ...kaiBase, holding: 'device' },
        cue: {
          emo: [[86, 'fear'], [88, 'grief']],
          gest: [{ t: 86, name: 'device', dur: 3.8 }],
          look: [[86, 0.6, -0.4]],
        },
      },
    ],
    cam: (t): Cam => {
      const e = ss((t - 88.7) / 1.3);
      const z = Math.exp(Math.log(24) * e);
      const f = (1 - 1 / z) / (1 - 1 / 24);
      return { z, x: 540 + (492 - 540) * f, y: 960 + (651 - 960) * f };
    },
    look: 'dim',
  },
];

export const story: Project = {
  id: 'story',
  name: 'পূর্ণ গল্প • ৯০ সেকেন্ড',
  duration: 90,
  lines: storyLines,
  shots: storyShots,
  overlays: storyOverlays,
  sfx: storySfx,
  muteWindows: [[28.0, 28.9]],
};

/* ================= 10 s ACTING TEST (one character) ================= */
const testLines: Line[] = [
  L('t1', 'narrator', 2.4, 5.6, 'সামনে দাঁড়িয়ে থাকা লোকটা আর কেউ নয়… *আরিন ভস!*'),
  L('t2', 'kai', 6.6, 9.4, 'মিস্টার ভস… এটা… *আপনি?*', 'tremble'),
];

const testCast: CastMember = {
  key: 'kai', x: 540, y: 1040, s: 1.55,
  dyn: (t) => ({ tears: t > 6.2 ? 1 : 0, blood: true, bruise: true }),
  cue: {
    emo: [[0, 'normal'], [4.35, 'shocked'], [6.2, 'grief'], [6.5, 'fear'], [9.5, 'sad']],
    gest: [{ t: 4.4, name: 'freeze', dur: 2.2 }],
    look: [[0, 0.3, 0], [2.2, 0.5, -0.1], [4.3, 0.4, -0.5], [6.4, 0, 0.1]],
    blinks: [4.8, 6.3],
  },
};

export const test: Project = {
  id: 'test',
  name: 'অ্যাক্টিং টেস্ট • ১০ সেকেন্ড',
  duration: 10,
  lines: testLines,
  shots: [{
    t0: 0, t1: 10,
    bg: (_lt, t) => <Ruins t={t} tone="dim" />,
    cast: [testCast],
    look: 'cold',
  }],
  overlays: [],
  sfx: [
    { t: 0, type: 'drone', dur: 10, gain: 0.7 }, { t: 4.35, type: 'stinger', gain: 0.8 },
    { t: 5.0, type: 'heart', dur: 5 },
  ],
};
