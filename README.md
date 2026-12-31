# Nobab2393

## বছরের শেষ — «২ডি ক্যানভাস» কাট (৪২ সেকেন্ড, 1080×1920, 60fps)

[`apaa-year-end-2d/apaa-year-end-2d.mp4`](apaa-year-end-2d/apaa-year-end-2d.mp4) — সম্পূর্ণ ফিল্ম,
[থাম্বনেইল](apaa-year-end-2d/thumb.png) · [কন্টাক্ট শিট](apaa-year-end-2d/contact-sheet.jpg) ·
[ভয়েস স্যাম্পল](apaa-year-end-2d/vo-sample.mp3) · [বিপ স্যাম্পল](apaa-year-end-2d/beep-sample.mp3) ·
[অডিও ট্র্যাক](apaa-year-end-2d/audio-track.mp3) · [রেন্ডার পাইপলাইন](apaa-year-end-2d/README.md)।
আপলোড করা 2D canvas ইঞ্জিন (`story`/`plan`/`draw`/`rig`/`audio`) হেডলেস Node-এ চালানো — Skia দিয়ে ফ্রেম,
`web-audio-engine` দিয়ে ইঞ্জিনের নিজের `renderMix()`; আটটা ভয়েস টেক ভয়েস ৪৫-এ, `voice-meta` দৈর্ঘ্যে ফিট করা।

## স্টাইল (ডিফল্ট)

নতুন সব প্রজেক্টের চরিত্র **2D cel-shaded** লুকে — [`style-reference/STYLE.md`](style-reference/STYLE.md),
রেফারেন্স প্লেট [`style-reference/cel-shaded/reference.png`](style-reference/cel-shaded/reference.png)।
**চরিত্রের অ্যাঙ্কর শিট** (২০২৬-১১-২৩ থেকে নতুন মানদণ্ড) —
[`style-reference/cel-shaded/anika-anchor.png`](style-reference/cel-shaded/anika-anchor.png): ফুল-বডি, ক্রিম প্লেট,
দুই টোন, সমান ওজনের কালো কনট্যুর — সামনের সব নতুন চরিত্র এই ভাষায়।
ফ্ল্যাট বেস + একটাই শ্যাডো টোন + কালো কনট্যুর, উষ্ণ ক্রিম ব্যাকগ্রাউন্ড, ফুল-বডি।

আগের প্যাস্টেল কার্ড-লুক (`style-reference/pastel-cast.md`) শুধু «মরে বাঁচা» / «যমের অফিস»-এর
ধারাবাহিকতার জন্য; নয়ার সিরিজ আর POV ফিল্ম আগের মতোই আছে।

## প্রাণী / মাসকট কাস্ট কার্ড

**প্রাণী-কাস্ট, মাসকট আর ক্যারেক্টার-কার্ড শিটের স্টাইল** (২০২৬-১১-২৩, ব্যবহারকারীর রেফারেন্স) —
[`style-reference/animal-cards/STYLE.md`](style-reference/animal-cards/STYLE.md),
রেফারেন্স [`ref-animal-cards.png`](style-reference/animal-cards/ref-animal-cards.png),
কোড [`kit.py`](style-reference/animal-cards/kit.py)।
চারকোল পেজে পাঁচটা প্যাস্টেল কার্ড (২৪৮×৪৯৬, ব্যাসার্ধ ১৮), ফ্ল্যাট বডি + ক্রিম পেট,
একটাই ডোরাকাটা কলার/মাফলার, সাদা স্ক্লেরা + মোটা মণি + হাইলাইট চোখ, নিচে সাদা বোল্ড নাম
আর ধূসর এক-লাইন ট্যাগলাইন। ল্যাটিন আর বাংলা ক্যাপশন দুটোই চলে।
ভবিষ্যতের প্রতিটা প্রাণী/মাসকট শিট এই ভাষায় — `python3 style-reference/animal-cards/demo.py`.

## ডুমসডে · EP 04 — «অন্ধকারের আয়রন ম্যান» (১:৪৬, 1080×1920, 60fps)

[`doomsday-iron-man/iron-man-ep04.mp4`](doomsday-iron-man/iron-man-ep04.mp4) — সম্পূর্ণ ফিল্ম,
[থাম্বনেইল](doomsday-iron-man/iron-man-ep04-thumb.png) · [অ্যাপ সোর্স](doomsday-iron-man) ·
[ওয়ান-ক্লিক জিপ](doomsday-iron-man.zip)।

Next.js-অ্যাপ (`doomsday-iron-man`) একই SVG স্টেজ ইঞ্জিন দিয়ে ছবি আঁকে — হুক ওভারলে, হলুদ-হাইলাইট
বাংলা ক্যাপশন, ২৬s-এ মাস্ক-অফ রিভিল, টাইমলাইন-ওয়েব, স্প্লিট স্ক্রিন, শেষে রিঅ্যাক্টর জুম → সিমলেস লুপ।
ভিডিও রেন্ডার দুই ধাপে:

```bash
cd doomsday-iron-man
node tools/build.mjs                                     # TSX → CJS বান্ডল
python3 tools/make_video.py --fps 60 --out build/iron-man-ep04.mp4
python3 tools/make_audio.py                              # VO + SFX + মিউজিক মিক্স → build/iron-man-ep04-final.mp4
```

**সিনেমাটিক পাস (v2):** ক্যামেরার গভীরে প্যারালাক্স (ব্যাকগ্রাউন্ড d=0.34 / কণা 0.55 / প্রপ 0.78 / ক্যারেক্টার 1.0 / সামনের প্রপ 1.13),
হাতে-ধরা ক্যামেরার ড্রিফট, হিটে স্কোয়াশ + ক্রোম্যাটিক স্প্লিট, গেস্চারের easeOutBack snap, মাথার ৯০ms ফলো-থ্রু,
পোস্ট-এফএক্সে ব্লুম + ফিল্ম গ্রেইন, ক্যাপশনের স্লাইড-ইন, VO-তে মিউজিকের সাইডচেইন ডাকিং আর লুপের দুই মাথায় ফেড।

**কণ্ঠ (v4):** সব চরিত্র **১.০× পিচে** (কোনো ফরম্যান্ট শিফট নেই) — চরিত্র আলাদা বোঝানো হয় শুধু হালকা ইকিউ
(ডুম সামান্য বেস-হেভি, পিটার উজ্জ্বল) আর টেম্পো দিয়ে; লাইনগুলো ০.৯০–১.১১×, ধীর লাইন শুধু ধীর।

**ভয়েসওভার-টাইমড টাইমলাইন (v3):** VO-র স্বাভাবিক দৈর্ঘ্য (মোট ১০৩.৫ s কথ্য) ধরে
`tools/make_timeline.py` টাইমলাইন টেনে দেয় — `src/lib/timeline.json`-এ পিসওয়াইজ-লিনিয়ার anchor,
ফিল্ম ৯০ s → **১০৬.০৪ s** (৬৩৬৩ ফ্রেম)। VO এখন **০.৯০–১.১১×** টেম্পোতে (আগে ২.২× পর্যন্ত),
pitch হালকা (ডুম ০.৮২ / পিটার ১.১৫), প্রতি লাইন RMS-নরমালাইজড + হালকা রুম-রিফ্লেকশন।
বদলাতে হলে: `python3 tools/make_timeline.py && node tools/build.mjs` → রি-রেন্ডার।

## লোহার কলার — ৪৫ সেকেন্ডের অ্যানিমে থ্রিলার (পার্ট ১, 1080×1920, 24fps)

[`lohar-collar/lohar-collar.mp4`](lohar-collar/lohar-collar.mp4) · [থাম্বনেইল](lohar-collar/lohar-collar-thumb.png) ·
[কোড + README](lohar-collar).

ব্যবহারকারীর দেওয়া React/SVG অ্যাপ (Stage/World/Character/Overlay/timeline/audio) **হুবহু চালিয়ে**
ভিডিও বের করা — ব্রাউজার ছাড়া: `react-dom/server` SSR → `sharp` (librsvg) রাস্টার →
`index.css`-এর grain/scan/vignette/CSS-filter numpy-পোর্ট → x264. অডিও = `audio.ts`-এর
৭টা লেয়ার + ২৫টা কিউ + হার্টবিট + ফরম্যান্ট বাবল-এর numpy পোর্ট।
৪৫.০ s, ৩৪ MB, শূন্য-নীরবতা ৩৬–৩৭ s (peak 0.0), লুপ-ফাঁদ `RESET 42.6`।
বাংলা VO (১০ লাইন, `assets/vo`) + বেড ডাকিং — `tools/mix_vo.py`।

## পনেরো লাখের ছাগল কাণ্ড — ১২০ সেকেন্ডের স্যাটায়ার (1080×1920, 60fps)

[`goat-scandal/goat-scandal.mp4`](goat-scandal/goat-scandal.mp4) · [থাম্বনেইল](goat-scandal/goat-scandal-thumb.png) ·
[কোড + README](goat-scandal).
[⬇️ সরাসরি ডাউনলোড (MP4)](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/goat-scandal/goat-scandal.mp4)

ব্যবহারকারীর আপলোড করা TypeScript ক্যানভাস-ইঞ্জিন (core/rig/anim/world/scenes/render/timeline/audio)
**হুবহু চালিয়ে** ভিডিও — `@napi-rs/canvas` + esbuild বান্ডল, ফ্রেম-সার্ভারে ৭২০০ ফ্রেম @60fps → x264
(২২ মিনিটে রেন্ডার)। ১৮টা দৃশ্য, সব সাবটাইটেল, ৯টা বাংলা VO লাইন (**সবগুলোই হুবহু ১.২৫×**, লিপ-সিঙ্ক VO-র সাথে সরানো, ইফাত/মতিউরের আলাদা পিচ), `audio.ts`-এর ৮টা মিউজিক-মুড + ৫৫টা SFX কিউ-এর numpy পোর্ট, VO-তে
বেড ডাকিং। ১২০.০০ s, ৬১ MB, peak −0.9 dB।

## পনেরো লাখের ছাগল কাণ্ড — v2 (২:০৮, 1080×1920, 60fps)

[`goat-v2/goat-v2.mp4`](goat-v2/goat-v2.mp4) · [থাম্বনেইল](goat-v2/goat-v2-thumb.png) ·
[কোড + README](goat-v2) ·
[⬇️ সরাসরি ডাউনলোড (MP4)](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/goat-v2/goat-v2.mp4)

ব্যবহারকারীর নতুন `lib/anim` ইঞ্জিন (engine/world/person/face/goat/cast + scenes/market, viral,
reveal, fall, ending) **হুবহু** চালিয়ে হেডলেস রেন্ডার — `@napi-rs/canvas`, ৭৬৮০ ফ্রেম @60fps।
১০ দৃশ্য, ৩৩টা VO কিউ (৩ কণ্ঠ, সব ১.২৫×, আসল অডিও থেকে সাবটাইটেল), ২টা লিপ-সিঙ্ক ডায়ালগ,
১৩৮টা SFX + ৭টা অ্যাম্বিয়েন্স + মিউজিক সিকোয়েন্সার — `audio.ts`-এর numpy পোর্ট।

## চেইন আটকে গেল — ইন্টারভিউ (০:৪৯, 1080×1920, 60fps)

[`chain-episode/chain-episode.mp4`](chain-episode/chain-episode.mp4) · [থাম্বনেইল](chain-episode/thumb.png) ·
[কোড + README](chain-episode) ·
[⬇️ সরাসরি ডাউনলোড (MP4)](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/chain-episode/chain-episode.mp4)

ব্যবহারকারীর নতুন `story/rig/face/motion/world/cast/audio` ইঞ্জিন (৪৯.৪ s, ২৪ fps) **হুবহু** চালিয়ে
হেডলেস রেন্ডার — `@napi-rs/canvas`, ২৯৬৪ ফ্রেম **@60fps** (ইঞ্জিনের ২৪ fps কোয়ান্টাইজ শুধু ৬০ করা)।
৬টা দৃশ্য (ওয়াশরুম → করিডোর দৌড় → ইন্টারভিউ → ফ্রিজ কার্ড), ইঞ্জিনের **ফরম্যান্ট "কণ্ঠ" বাদ দিয়ে**
১২টা লাইন আসল বাংলা TTS দিয়ে ৪ কণ্ঠে (রাফি / সাজিব / মি. করিম / ন্যারেটর), প্রতি লাইন নিজের
লিপ-সিঙ্ক উইন্ডোয় (বেশিরভাগ ১.২৫×, টাইট লাইনে ১.৩–২.১×), ২১৩টা SFX + মিউজিক + ৪টা অ্যাম্বিয়েন্স
লেয়ারের numpy পোর্ট, VO ডাকিং। ৪৯.৪০ s, ২৩.৬ MB, peak −2.0 dB।

## দুনিয়ার সবচেয়ে বড় কষ্ট — চেইন-দুর্ঘটনা (০:৩০, 1080×1920, 60fps)

[`biggest-pain/biggest-pain.mp4`](biggest-pain/biggest-pain.mp4) · [থাম্বনেইল](biggest-pain/thumb.png) ·
[কোড + README](biggest-pain) ·
[⬇️ সরাসরি ডাউনলোড (MP4)](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/biggest-pain/biggest-pain.mp4)

ব্যবহারকারীর নতুন `episode / rig / room / lipsync / audio` ইঞ্জিন **হুবহু** চালিয়ে হেডলেস রেন্ডার —
`@napi-rs/canvas`, ১৮০০ ফ্রেম **@60fps** (`dt = 1/60`), IK রিগ + কীফ্রেম অ্যাক্টিং, লিপ-সিঙ্ক, বৃষ্টির
জানালা → রঙিন ঘর → **CLACK!** ফ্রিজ। ইঞ্জিনের কার্টুন `mumble()` কণ্ঠ বাদ দিয়ে **৪টা লাইন আসল বাংলা TTS**
(২ কণ্ঠ, ১.২৫–১.৬৬× নিজের লিপ-সিঙ্ক উইন্ডোয়), ১৮ রকম SFX + violin/bass/flute স্কোর + দুই-লেয়ার বৃষ্টির
numpy পোর্ট, VO ডাকিং। ৩০.০০ s, ১৭.২ MB, peak −1.8 dB।

## গাধাদের ফাইনাল ম্যাচ! — স্ট্যান্ড-আপ কমেডি ক্লাব (০:৫৮, 1080×1920, 60fps)

[`donkey-final/donkey-final.mp4`](donkey-final/donkey-final.mp4) · [থাম্বনেইল](donkey-final/thumb.png) ·
[চরিত্র শিট](donkey-final/cast-sheet.png) · [কোড + README](donkey-final) ·
[⬇️ সরাসরি ডাউনলোড (MP4)](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/donkey-final/donkey-final.mp4)

ব্যবহারকারীর নতুন কমেডি-ক্লাব ইঞ্জিন (`render / choreo / character / world / led / voice / sheet`) **হুবহু**
চালিয়ে হেডলেস রেন্ডার — `@napi-rs/canvas`, ৩৫১৫ ফ্রেম **@60fps**, গেইট-প্ল্যানার IK রিগ, ৭ ফেস
স্টেট, LED ওয়ালের স্কিট, ক্যাবারে দর্শক, হাসির পপআপ। আপলোডে `/episode/audio.m4a` ছিল না (শুধু
`voice-data.json` টাইমিং) — তাই **২১টা লাইন আসল বাংলা TTS** দিয়ে ৩ কণ্ঠে (me / friend / doc) নতুন
রেকর্ড, সব ১.২৫×, তারপর সেই অডিও থেকে word-timing + ১০০ Hz envelope মেপে `voice-data.json` নতুন করে
বানানো — ইঞ্জিনের পুরো শিডিউল নিজে থেকেই রি-টাইম হয়। ৫৮.৫৮ s, ৪৪.৪ MB, peak −2.3 dB।

## ডিমের দাম — বাটপাড় মামার দোকান (০:৩৯, 1080×1920, 60fps)

[`egg-scam/egg-scam.mp4`](egg-scam/egg-scam.mp4) · [থাম্বনেইল](egg-scam/thumb.png) ·
[কাস্ট শিট](egg-scam/cast-sheet.png) · [কোড + README](egg-scam) ·
[⬇️ সরাসরি ডাউনলোড (MP4)](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/egg-scam/egg-scam.mp4)

ব্যবহারকারীর নতুন বাজার-কমেডি ইঞ্জিন (`story / rig / face / motion / world / render / shadow / sheet /
audio`) **হুবহু** চালিয়ে হেডলেস রেন্ডার — `@napi-rs/canvas`, ২৩৭০ ফ্রেম **@60fps**, IK রিগ + ৮ ফেস,
প্যারালাক্স ক্যাশার-বাজার, ফ্ল্যাট শ্যাডো বাফার, ক্যামেরা কাট। ইঞ্জিনের ফরম্যান্ট "synth" কণ্ঠ ও
ব্রাউজার-`speechSynthesis` বাদ দিয়ে **৯টা লাইন আসল বাংলা TTS** (৩ চরিত্র, ১.২৫–১.৫২× নিজের
উইন্ডোয়), ৩৪টা SFX + ১২৪ BPM মিউজিক সিকোয়েন্সার + বাজার-অ্যাম্বিয়েন্স + পায়ের শব্দের numpy পোর্ট।
৩৯.৫০ s, ৩১.২ MB, peak −2.4 dB।

## মোমো ও চুল — দ্য উইগ-শপ ভার্সন (০:৫৬, 1080×1920, 60fps)

[`momo-wig/momo-wig.mp4`](momo-wig/momo-wig.mp4) · [থাম্বনেইল](momo-wig/thumb.png) ·
[কন্টাক্ট শিট](momo-wig/contact-sheet.jpg) · [কোড + README](momo-wig).

নতুন ইঞ্জিন (`story-4 / rig-6 / face-5 / motion-4 / math-3 / cast-3 / draw / bgStreet / bgShop`)
**হুবহু** হেডলেস রেন্ডার — ৩৩৬০ ফ্রেম @60fps, প্যারালাক্স রাস্তা → চুলের দোকানের white-flash কাট,
৬ চরিত্র + ভিড়, `audioEvents()`-এর ১৮৪টা SFX/footstep ইভেন্ট + ৫-মুড পিজিকাটো মিউজিক (১১২→১২২→
**১৭২**→১০০→৯২ BPM) numpy-তে পোর্ট, ১০টা লাইন আসল বাংলা TTS (৩ কণ্ঠ), লাইন-উইন্ডো ঠোঁট-সিঙ্কে
ক্ল্যাম্প। ৫৬.০০ s, ৫৭ MB, mean −১৮.২ dB / peak −৩.১ dB। (গল্পটা ফ্যামিলি-ফ্রেন্ডলি: "চুলসুদ্ধ খেয়ে নেব!")

## মোমোয় চুল — ৫৬ সেকেন্ডের এপিসোড (০:৫৬, 1080×1920, 60fps)

[`momo-hair/momo-hair-uncut.mp4`](momo-hair/momo-hair-uncut.mp4) (**আনকাট** — গালি পুরো, bleep নেই,
সাবটাইটেলে `****` নেই) · [`momo-hair/momo-hair.mp4`](momo-hair/momo-hair.mp4) (কাট) ·
[থাম্বনেইল](momo-hair/thumb.png) · [কন্টাক্ট শিট](momo-hair/contact-sheet.jpg) · [কোড + README](momo-hair).

`story-3 / rig-5 / face-4 / anim-2 / bg / util-3` ইঞ্জিন **হুবহু** হেডলেস রেন্ডার (৩৩৬০ ফ্রেম
@60fps), `audio-7.ts`-এর WebAudio SFX (১৪ kind) + `music(T)` সিকোয়েন্সার (chase ২৯.৫–৩৬,
fight ৯–২০, calm ≥৩৬) + `bleep` নিয়ম numpy-তে পোর্ট। ৯ লাইন আসল বাংলা TTS (৩ কণ্ঠ, ১.২৫×),
প্রতিটি লাইনের সাবটাইটেল/লিপ-উইন্ডো আসল take-এ ক্ল্যাম্প। ৩৪.৭ s কথা, ২০ SFX ইভেন্ট,
৫৬.০০ s, ৪৪.৫ MB, peak −২.৯ dB। ⚠️ gag-টাই কাঁচা (সেন্সরড গালি + bleep)।

## ডোরেমন বনাম বেন টেন — What-If Crossover Fight (০:৪৮, 1080×1920, 24fps)

[`dora-ben/dora-ben.mp4`](dora-ben/dora-ben.mp4) · [থাম্বনেইল](dora-ben/dora-ben-thumb.png) ·
[কোড + README](dora-ben).

কোডের `buildDoraBen()` (১১ লাইন, beat anchor, ক্যাম-কি, ৫ শেক, ১২ prop, ৯ নতুন SFX,
১s dead-silence) হুবহু পোর্ট করে নিজের cel-shaded রেন্ডারারে বানানো: সানসেট ছাদ, ডোরেমন,
বেন → ক্রিস্টামস্টোন, গোলাপি beam, Anywhere Door, ছোট্ট সবুজ ঘড়ি twist, loop card।
VO ১× (voice-90), লিপসিঙ্ক অডিও-এনভেলপ + স্পেকট্রাল ভিসিমে।
**v2** (১১ MB, ৪৮.০ s): ১৬ ক্যাম-কি রি-ফ্রেম, ডোরেমন/বেন/ক্রিস্টামস্টোন রিড্র, জ্বলন্ত গোলাপি
পোর্টাল, reveal-এর পর বেন আবার মানুষ (বন্ধুত্বের শেষ), dead-silence −৯১ dB, পিক −১.১ dB।
⚠️ fan-made (IP ঝুঁকি কোড-নোটেই)।

## মর্গের লিফটে ৩ নম্বর যাত্রী — পার্ট ১/৩ (১:৩৭, 1080×1920, 24fps)

[`morgue-lift/morgue-lift.mp4`](morgue-lift/morgue-lift.mp4) ·
[থাম্বনেইল](morgue-lift/morgue-lift-thumb.png) · [README](morgue-lift/README.md)।
`seedData` + `celRenderer` হেডলেস রেন্ডার, VO-টাইমড টাইমলাইন, ফুল সাউন্ড ডিজাইন,
ঠোঁট সম্পূর্ণ বন্ধ হয় এমন লিপসিঙ্ক (spectral viseme)।
