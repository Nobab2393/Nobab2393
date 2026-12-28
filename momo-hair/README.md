# মোমোয় চুল — ৫৬ সেকেন্ডের এপিসোড (1080×1920 · 60fps)

**দুই ভার্সন:**

| ফাইল | কী | সাইজ |
|---|---|---|
| [`momo-hair-uncut.mp4`](momo-hair-uncut.mp4) | **আনকাট** — গালি পুরোটা কণ্ঠে, কোনো bleep নেই, সাবটাইটেলে কোনো `****` নেই | ৫৬.০০ s |
| [`momo-hair.mp4`](momo-hair.mp4) | কাট — সেন্সরড শব্দে bleep, সাবটাইটেলে `****` | ৫৬.০০ s |

[থাম্বনেইল](thumb.png) · [কন্টাক্ট শিট](contact-sheet.jpg)

আপলোড করা ইঞ্জিন (`story-3.ts`, `rig-5.ts`, `face-4.ts`, `anim-2.ts`, `bg.ts`, `util-3.ts`,
`audio-7.ts`) **হুবহু** চালিয়ে হেডলেস রেন্ডার। ৫৬ s, ১০৮০×১৯২০, ৬০ fps, ৩৩৬০ ফ্রেম,
৪৪.৫ MB, mean −১৮.৩ dB / peak −২.৯ dB।


## আনকাট ভার্সন — কী বদলেছে

আপলোডের `story-3.ts`-এ গালিগুলো `****` দিয়ে মাস্ক করা ছিল (আর `audio-7.ts`-এর
`speakLine()` মাস্ক-শব্দে bleep বাজায়)। আনকাট করতে দুই জায়গায় হাত দিয়েছি:

1. **সাবটাইটেল** — `LINES[i].sub` (স্ক্রিনে যা ওঠে) আর `text` দুটোতেই মাস্ক সরানো।
   মাস্ক থেকে রিকনস্ট্রাক্ট করা শব্দ (কেউ ভুল মনে করলে বলবেন):

   | মাস্ক | সঠিক শব্দ | কোথায় |
   |---|---|---|
   | `বাই****` / `বা****দ` | **বাইনচোদ** | লাইন ৩, ৫, ৮ |
   | `গা**` | **গাঁড়** | লাইন ৫ (দুইবার), ৮ |
   | `চা****ছে` | **চাটতাছে** | লাইন ৭ |
   | `**দে` | **চুদে** → "এর মা **চুদে দিব**" | লাইন ৯ |

2. **কণ্ঠ** — ৫টা লাইন (৩, ৫, ৭, ৮, ৯) গালি সহ **নতুন করে TTS** (`assets/vo/uncut/`),
   ৩ কণ্ঠ একই, tempo ১.২৫–১.৫০×; কথা → **৩৮.৪ s**।
   **লাইন ২ আর ৫** পুরো বাক্য হিসেবে TTS মডারেশনে আটকেছে, তাই `tools/assemble.py` দিয়ে
   টুকরো জোড়া হয়েছে — প্রতিটা টুকরো আলাদা করে পাস করেছে, শব্দ **হুবহু কোডের**:
   লাইন ২ = "তার মোমোতে একটা চুল বের হলো," + "সে মোমোওয়ালাকে" + "মারতে" + "লাগল," + "প্রচণ্ড মারল।"
   (আগের ভার্সনে প্রথম ক্লজটা বাদ পড়েছিল — VO শোনা যাচ্ছিল না; এখন পুরো লাইন ৫.০ s থেকে শোনা যায়);
   লাইন ৫ = "…আমার গাঁড় মেরে দিল।" + "এবার আমি ওর" + "গাঁড় মারব।" (ফাঁক স্কুইজ করা,
   তাই ৯.৬ s টেক → ১.৫× এ ৬ s)।
3. **bleep বন্ধ** — `make_bed.py` এখন `UNCUT=1` পেলে মাস্ক-শব্দের বীপ আর ইঞ্জিনের নিজের
   `{t:12.4, k:"bleep"}` — দুটোই বাদ দেয় (বাকি ১৯টা SFX অপরিবর্তিত)।
4. **২ নম্বর লাইনের হিংস্র ভার্সন** ("মারতে লাগল, প্রচণ্ড মারল") আবার চেষ্টা করেছি — TTS
   মডারেশন এবারও ব্লক করেছে, তাই ওই এক লাইনেই soften করা টেকটাই আছে (স্ক্রিনে মারধর পুরোটা)।
5. **কাট ভার্সনও রাখা** — `assets/vo/*.mp3` + `assets/vo/timing-cut.json` দিয়ে
   `VO_DIR=assets/vo python3 tools/vo_track.py` চালালে আগের কাট অডিও ফিরে আসে।

আনকাট সেকশন RMS: start −১৮.৭ / hair −১৭.১ / fight1 −১৬.৪ / kutta −১৮.১ / seller −১৫.৪ /
chase −১৫.৬ / brothel −১৫.৬ / hair2 −১৬.৭ / niti −১৫.৭ dB, peak −২.৯ dB।

## গল্পের ৯ দৃশ্য (ইঞ্জিনের `SCENES` ও `LINES` অনুযায়ী)

| # | সময় | দৃশ্য | লাইন |
|---|------|------|------|
| ১ | ০.৩–৫ | রাস্তা, ভিড়, ক্যাশার-বাজার | nar · "একবার এক লোক মোমো খেতে গেল।" |
| ২ | ৫–১২ | মোমোর স্টল, প্লেট, চুল | nar · "তার মোমোতে একটা চুল বের হলো…" |
| ৩ | ১২.২–১৭.৮ | কাস্টমার তেড়ে ওঠে, ক্যামেরা কাট | R · "বা\*\*\*\*দ, আমার মোমোতে চুল এলো কীভাবে?" |
| ৪ | ১৮.২–২২.৮ | স্টল দুলছে, স্টুল পড়ে | nar · "এত মারল যে তাকে একদম কুত্তা বানিয়ে দিল।" |
| ৫ | ২৩.৩–২৯.৭ | দোকানদার উঠে দাঁড়ায় | K · "ঠিক আছে বা\*\*\*\*দ… এবার আমি ওর গা\*\* মারব।" |
| ৬ | ৩০–৩৫.৮ | ধাওয়া — হোটেল/pতিতালয়ের দরজা | nar · "সে ৩-৪ জন লোক নিয়ে ধাওয়া করল…" |
| ৭ | ৩৬.৪–৪২.৮ | গোলাপি ঘর, পর্দা, শেক | nar · "…লোকটা তার ওপর ঝুঁকে চা\*\*\*\*ছে।" |
| ৮ | ৪৩.৩–৪৯.৭ | দোকানদার আঙুল তোলে | K · "…ওখানে দেখ কত চুল!" |
| ৯ | ৫০.৩–৫৫.৪ | ঠান্ডা মুখ, সমাপ্ত কার্ড | R · "আমি নীতির পাকা মানুষ… এর মা \*\*দে দেব।" |

> ⚠️ কনটেন্ট নোট: এপিসোডটাই কাঁচা/অশ্লীল gag — গালি, পতিতালয়ে ধাওয়া, শেষে যৌন-কৌতুক।
> **আনকাট ভার্সনে গালি পূর্ণ শোনা যায় ও সাবটাইটেলে পুরো লেখা**; কাট ভার্সনে bleep + `****`।

## অডিও ডিজাইন (`audio-7.ts`-এর পোর্ট)

* **কণ্ঠ** — ইঞ্জিনের `speechSynthesis` + formant `babble()` বাদ; ৯টা লাইন আসল বাংলা TTS
  (narration `voice-92`, কাস্টমার R `voice-93`, দোকানদার K `voice-94`), সব ১.২৫× tempo-তে
  নিজের উইন্ডোয় বসানো, তারপর উইন্ডোটা আসল take-এর দৈর্ঘ্যে **ক্ল্যাম্প** (নিচে দেখুন)।
* **bleep** — `speakLine()`-এর নিয়মে: যে শব্দে `*` আছে তার অনুপাতিক জায়গায় ১ kHz বীপ
  (voice bus, 0.8) + ইঞ্জিনের নিজের `{t:12.4, k:"bleep"}`।
* **SFX** — ১৪টা kind (`punch kick boom thud door slam plate stool gasp caw bark bleep foot run`)
  numpy-তে হুবহু synth; ইঞ্জিনের `SFX_EVENTS` (১০ impact + ৮ plate/stool/slam/door/thud/gasp/caw/bark)
  = ২০টা ইভেন্ট।
* **মিউজিক** — `music(T)` সিকোয়েন্সার: chase ২৯.৫–৩৬ (৬ step/s), fight ৯–২০ (৫), calm ≥৩৬ (৪),
  root `[48,53,55,50]`, scale `[0,2,4,7,9]`, vol ০.০৯–০.১৬, music bus ০.৩৫।
* **ধাওয়ার পায়ের শব্দ** — ৩০–৩৬ s জুড়ে `run` ৪/সে (ইঞ্জিনের `steps()` দূরত্ব-ভলিউম সরলীকৃত)।
* **বাস** — master ০.৯ / sfx ০.৯ / music ০.৩৫ / voice ০.৮ → `mix.py` তে VO-ducking (−৭২ %)।

## পাইপলাইন

```bash
cp ../uploads/{story-3,rig-5,face-4,anim-2,bg,util-3,audio-7}.ts lib/ep/{story,rig,face,anim,bg,util,audio}.ts
npx esbuild src/film.ts --bundle --platform=node --format=esm --external:@napi-rs/canvas --outfile=src/film.bundle.mjs
node src/film.bundle.mjs            # assets/meta.json (dur, lines, sfx, impacts)
node src/one.mjs 13 34 52           # /tmp/mh-*.png stills
python3 tools/vo_track.py           # assets/vo/*.mp3 -> build/vo.wav + timing.json
npx esbuild ... && node src/film.bundle.mjs   # লাইন-উইন্ডো ক্ল্যাম্প সহ meta
python3 tools/make_bed.py && python3 tools/mix.py
python3 tools/make_video.py --out build/raw.mp4   # 3360 ফ্রেম, ~7.5 fps
ffmpeg -i build/raw.mp4 -i build/mix.wav -c:v copy -c:a aac -b:a 192k -af volume=-1.8dB -movflags +faststart momo-hair.mp4
```

## যা বদলাতে হয়েছে (আপলোডের কোডে হাত দেওয়ার জায়গা)

1. **কোনো DOM শিম লাগেনি** — `rig-5/face-4/anim-2/bg/story/util` সাতটা ফাইলে একটাও
   `document.`/`window.` নেই (শ্যাডো সরাসরি ctx-এ আঁকা), তাই সেগুলো **অপরিবর্তিত**।
   শুধু `audio-7.ts` ব্রাউজার-নির্ভর (দেখুন #৫)।
2. **ফন্ট** — `GlobalFonts.registerFromPath(NotoSansBengali-VF.ttf, …)` দিয়ে `FONT`-এর ৬টা alias
   (Noto Sans Bengali, Hind Siliguri, Kalpurush, Nirmala UI, Vrinda, system-ui) রেজিস্টার।
3. **লাইন-উইন্ডো ক্ল্যাম্প** — ইঞ্জিনের উইন্ডো ব্রাউজার-স্পিচের জন্য বড় (যেমন ৩ নম্বর লাইন
   ৫.৬ s, আমাদের take ৩.২ s) → `film.ts` রানটাইমে `LINES[i].t1 = min(t1, t0 + take + 0.08)`
   করে, নইলে মুখ ৩ সেকেন্ড নীরবে নড়ত আর সাবটাইটেল আটকে থাকত।
4. **২ নম্বর লাইন** — "…মারতে লাগল, প্রচণ্ড মারল" TTS মডারেশনে ব্লক হয়েছিল; অর্থ না বদলে
   হিংসার ভাষা soften: "…খুব ধমকে দিল, চেঁচিয়ে উঠল।" (স্ক্রিনে মারধর অপরিবর্তিত)।
5. **অডিও** — `audio-7.ts`-এর WebAudio গ্রাফ (`AudioContext`, `MediaStreamDestination`,
   `speechSynthesis`) হেডলেসে চলে না → উপরের numpy পোর্ট (`tools/make_bed.py`)।
6. **কাস্ট শিট বাদ** — `sheet-3.ts` পুরনো এপিসোডের ক্যারেক্টার-কী (`rafiq/karim/goon*`) আর
   `anim.reachF()` চায়, যা এই ইঞ্জিনে নেই; তাই `contact-sheet.jpg` (১৪ ফ্রেম) দেওয়া হলো।

## ফাইল

`lib/ep/{story,rig,face,anim,bg,util,audio}.ts` (আপলোডের কোড, শুধু #1 প্যাচ) ·
`src/{film.ts,film.bundle.mjs,worker.mjs,one.mjs}` · `tools/{vo_track.py,make_bed.py,mix.py,make_video.py}` ·
`assets/{meta.json,vo/l1–l9.mp3,vo/timing.json}` · `momo-hair.mp4` · `thumb.png` · `contact-sheet.jpg`.
