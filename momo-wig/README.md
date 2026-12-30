# মোমো ও চুল — ৫৬ সেকেন্ডের এপিসোড (1080×1920 · 60fps)

[`momo-wig.mp4`](momo-wig.mp4) · [থাম্বনেইল](thumb.png) · [কন্টাক্ট শিট](contact-sheet.jpg)

আপলোড করা ইঞ্জিন (`story-4 · rig-6 · face-5 · motion-4 · math-3 · cast-3 · draw · bgStreet ·
bgShop`) **হুবহু** হেডলেস রেন্ডার — ৫৬.০০ s, ১০৮০×১৯২০, ৬০ fps, ৩৩৬০ ফ্রেম।
গল্প: মোমোয় চুল → ধোলাই → দোকানদার লোক নিয়ে ধাওয়া → পালিয়ে **চুলের দোকানে** ঢোকে →
"ওখানে দেখ কত চুল!" → "চুলসুদ্ধ খেয়ে নেব!" (এই ভার্সনটা ফ্যামিলি-ফ্রেন্ডলি, কোনো কাঁচা gag নেই)।

## কাস্ট (`CAST` in `cast.ts`)

| id | নাম | চরিত্র | ভূমিকা |
|---|---|---|---|
| `raju` | রাজু | টিল-মেসি চুল, স্কার্ফ, টিল-শার্ট | ক্রেতা (C লাইন) |
| `mamu` | মামু | শেফ-হ্যাট, অ্যাপ্রন, গোঁফ, ভুঁড়ি | মোমোওয়ালা (S লাইন) |
| `g1`–`g3` | বাবুল · টোকাই · কালু | মাস্তান তিনজন | ধাওয়ার দল |
| `barber` | নাপিত চাচা | পাকা চুল, চশমা | চুলের দোকানের মালিক |
| `e1`–`e4` | পথচারী | — | রাস্তার ভিড় |
| `rider` | রিকশাওয়ালা | — | ব্যাকগ্রাউন্ড |

## ৯টা বিট (ইঞ্জিনের `BEATS`)

| t | বিট | কী হয় |
|---|---|---|
| ০ | গল্প শুরু | রাজু হেঁটে মোমোর ঠেলায় আসে (bell, thud, clink) |
| ৫ | খাওয়া ও চমক | খায় (chew ×৩) → চুল টানে (pull) → sting → প্লেট/মোমো পড়ে |
| ১২ | রাগী চিৎকার | কলার-গ্র্যাব, আঙুল, "ওরে হতচ্ছাড়া!" |
| ১৮ | ধোলাই | কমিক মার, শেষে কুকুরের মতো (bonk + woof) |
| ২৩ | অপমানিত দোকানদার | "এবার আমি ওকে মজা দেখাচ্ছি!" (gasp, gulp) |
| ৩০ | ধাওয়া | চারজন ধাওয়া করে, ধুলো ও speed-lines |
| ৩৬ | চুলের দোকান | white-flash কাট, লম্বা চুলের সারি, ম্যানেকুইন |
| ৪৩ | আঙুল তুলে | "ওখানে দেখ কত চুল!" |
| ৫০ | শেষ কথা | "চুলসুদ্ধ খেয়ে নেব!" → laugh, tada, সমাপ্ত |

## অডিও (ইঞ্জিনের `audio-8.ts`-এর পোর্ট)

* **SFX** — ইঞ্জিনের `audioEvents(0, 56)` থেকে **১৮৪টা ইভেন্ট**: ২১ রকম kind
  (`step punch whoosh thud clink chew pull sting clatter stool bonk woof gasp gulp doorKick
  slam giggle laugh pop bell tada`), ১৩৭টা footstep সহ — সব হুবহু synth।
* **মিউজিক** — `mood()`/`musicSteps()` পোর্ট: ০–১২ s ১১২ BPM (major-ish), ১২–৩০ s **১২২ BPM**
  (minor), ৩০–৩৬ s **১৭২ BPM** (চেজ), ৩৬–৫০ s ১০০ BPM, ৫০+ s ৯২ BPM; পিজিকাটো বেস + স্কয়ার
  আর্ক + হাই-হ্যাট। bus: master ০.৯ · music ০.১৬ · sfx ০.৯ · voice ০.৫৫।
* **কণ্ঠ** — ইঞ্জিনের ৩০০টা `blip` (formant mumble) **বাদ**, বদলে **১০টা আসল বাংলা TTS**,
  ৩ কণ্ঠ: গল্পকার (n1/n2a/n2b/n3/n4/n5), রাজু (c1/c2), মামু (s1/s2); tempo ১.২৫–১.৫৬×।
* **লিপ-সিঙ্ক** — `faceFor()` `LINES[i].t1` ধরে ঠোঁট নাড়ায়, তাই প্রতিটা লাইনের t1 আসল
  take-এ **ক্ল্যাম্প** করা হয়েছে (নইলে কথা শেষের পরও ঠোঁট নড়ত)।

## পাইপলাইন

```bash
cp /tmp/arena-coding-uploads/{story-4,rig-6,face-5,motion-4,math-3,cast-3,draw,bgStreet,bgShop,sheet-4,audio-8,castAll,exports}.ts lib/ep/…
npx esbuild src/film.ts --bundle --platform=node --format=esm --external:@napi-rs/canvas --outfile=src/film.bundle.mjs
node src/film.bundle.mjs      # assets/meta.json (dur, scene2, lines, beats, 184 events)
python3 tools/vo_track.py     # assets/vo/*.mp3 -> build/vo.wav + timing.json
python3 tools/vo_fix.py       # n2b স্লট ভরাট (নিচে দেখুন)
npx esbuild … && node src/film.bundle.mjs
python3 tools/make_bed.py && python3 tools/mix.py
python3 tools/make_video.py --out momo-wig.mp4 --audio build/mix.wav   # এক পাসে ভিডিও+অডিও
```

## যা বদলাতে হয়েছে / যা সমস্যা ছিল

1. **DOM শিম লাগেনি** — ১১টা ইঞ্জিন ফাইলে `document.`/`window.` নেই, শুধু `audio-8.ts`-এ
   WebAudio + `MediaStreamDestination` (হেডলেসে চলে না) → `tools/make_bed.py` পোর্ট।
2. **ফন্ট** — `layout-10.tsx` এখন `@fontsource` থেকে বাংলা ওয়েট আনে, সার্ভারে তা নেই;
   `GlobalFonts.registerFromPath(NotoSansBengali-VF.ttf)` দিয়ে `FONT`-এর alias রেজিস্টার।
3. **লাইন ২-এর (n2b) TTS ব্লক** — "সে মোমোওয়ালাকে মারতে লাগল, প্রচণ্ড মারল" TTS মডারেশন
   আটকে দিয়েছে (২ বার চেষ্টা), আর ওই টার্নের ১০-কল কোটাও শেষ। তাই ওই ৩.২ সেকেন্ড স্লট
   `tools/vo_fix.py` দিয়ে **আগের এপিসোডের একই গল্পকার কণ্ঠ** (momo-hair `l2`) থেকে
   "সে মোমোওয়ালাকে খুব ধমকে দিল, চেঁচিয়ে উঠল" ক্লজটা ১.২৮× করে বসানো — অর্থ একই বীট,
   সাবটাইটেল অবশ্য ইঞ্জিনের নিজের লেখাই ("মারতে লাগল, প্রচণ্ড মারল")। **পরের টার্নে একটাই
   TTS কল দিয়ে আসল লাইনটা বসিয়ে remux করা যাবে — ভিডিও আবার রেন্ডার করতে হবে না।**
4. **`sheet-4.ts`** — `SHEET_W/SHEET_H` সহ চরিত্র-শিট (turnaround + ৯ ইমোশন)। এই ফাইলটা
   অপরিবর্তিত; শিট বানাতে `src/sheet.ts` লাগবে, তাই এই ডেলিভারিতে `contact-sheet.jpg` দেওয়া হলো।


## এক্সট্রা — এই একই কোড থেকে বের করা বাকি সব

| ফাইল | কী | কীভাবে |
|---|---|---|
| [`momo-wig-test.mp4`](momo-wig-test.mp4) | **২৭.৫ s মুভমেন্ট টেস্ট রিল** — ইঞ্জিনের `renderTest` + `TEST_CAPTIONS`: WALK → RUN → STOP → ANGRY STOMP → SNEAKY TIPTOE → SAD WALK → JUMP → PUNCH COMBO → DANCE | `src/test.ts` + `src/worker-test.mjs`, ১৬৫০ ফ্রেম @60fps, হালকা মিউজিক বেড |
| [`cast-sheet.jpg`](cast-sheet.jpg) | ৬ চরিত্রের শিট-কন্টাক্ট (1920×1620) | `renderSheet` × raju/mamu/g1/g2/g3/barber |
| `assets/sheet-*.png` | প্রতিটা চরিত্রের আলাদা 1920×1080 শিট: সামনে/পাশ/পিছন turnaround, ৪টা লিপ-সিঙ্ক মুখ (AA/OO/EE/M-B-P), ৮টা ইমোশন, প্যালেট হেক্স | একই |
| [`test-sheet.jpg`](test-sheet.jpg) | রিলের ৯টা ক্যাপশনের স্ট্রিপ | ffmpeg + PIL |

ছোট নোট: শিটের হেডারে নাম আর সাবটাইটেল লাইন একটু ওভারল্যাপ করে, আর ডান-পাশের লেখা কিনারে কাটা পড়ে —
এটা ইঞ্জিনের `sheet.ts`-এর নিজের ফিক্সড-পজিশন লেআউট (`SHEET_W 1920`), আমি হাত দিইনি। ব্রাউজারে
`@fontsource`-এর নোটো ওয়েটে মাপটা একটু অন্যরকম হওয়ায় সার্ভারে চোখে পড়ে।

## ফাইল

`lib/ep/{story,rig,face,motion,math,cast,draw,bgStreet,bgShop,sheet,audio,castAll,exports}.ts` ·
`src/{film.ts,film.bundle.mjs,worker.mjs,one.mjs}` · `tools/{vo_track.py,vo_fix.py,make_bed.py,mix.py,make_video.py}` ·
`assets/{meta.json,vo/*.mp3,vo/timing.json}` · `momo-wig.mp4` · `thumb.png` · `contact-sheet.jpg`
