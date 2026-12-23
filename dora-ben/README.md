# ডোরেমন বনাম বেন টেন — What-If Crossover Fight (৪৮ সেকেন্ড)

[`dora-ben.mp4`](dora-ben.mp4) · [থাম্বনেইল](dora-ben-thumb.png) — 1080×1920, **২৪ fps**, **৪৮.০ s** (১১৫১ ফ্রেম),
narrator VO **১×** (পিচ শিফট নেই), 2D cel-shaded rooftop sunset, লিপসিঙ্ক VO-এনভেলপ-চালিত।

> ⚠️ **IP নোট:** ডোরেমন ও বেন ১০ — দুটোই অন্যের copyrighted চরিত্র। এটি fan-made "what-if";
> মonetization/claim-এর ঝুঁকি আছে (কোডে দেওয়া নোট অনুযায়ীই)।

## কোড থেকে যা হুবহু নেওয়া

* **১১টা লাইন** (`a1 … e2`) — একই `text`/`keys`/`gap`; `say` ফর্ম whisper/সংখ্যা-কথায়।
  লাইন-স্টার্ট/দৈর্ঘ্য আসে আসল VO থেকে (`layoutLines`-এর মতো: `start = prev_end + gap`)।
* **beat anchor** — `dialAt 0.15 · transformAt · chromaAt · beamAt · pocketAt · doorAt ·
  reflectAt · loopTextAt · miniAt · closeupAt · silenceAt · revealAt · friendAt · cardAt`,
  কোডের সূত্রেই (word-time শুধু proportional char-fraction দিয়ে)।
* **ক্যামেরা** — ১৪টা key (cx, cy, zoom) + `cut` ফ্ল্যাগ, ease + hard cut।
* **শেক** — transform/beam/door/reflect/reveal-এ ৫টা shake।
* **props** — omnitrix, transform, chromastone, hookText, pocketGlow, airCannon, beam,
  reflectDoor, openLoopText, miniOmnitrix, bothGlow, loopCard — কোডের সূত্রেই on/off।
* **SFX** — `omnitrixDial, transformBoom, crystalBeam, pocketPop, airBlast, doorWhoosh,
  beamReflect, cityRumble, friendChime` + tick/drop/flat, কোডের synth রেসিপি ধরে।
* **১ সেকেন্ড dead silence** — `silenceAt → revealAt` (৩১.৪–৩২.৪ s) এ সব লেয়ার শূন্য,
  মাপা −∞ dB (নিচে দেখো)।

## v2 (২০২৬-১১-২৩) — কী ঠিক হলো

* **ক্যামেরা** পুরো নতুন করে: ১৬ কী, দুজনেই ফ্রেমে থাকে (plain wide 1.26×), cut-এ সিঙ্গেল
  (Omnitrix 1.80×, পকেট 1.95×, ঘড়ি 2.60×), নীরবতার push-in 2.30×।
* **ডোরেমন** পুরো রিড্র — হাত শরীরের বাইরে (`limb()` এক-স্ট্রোক লিম্ব, জয়েন্ট-বল নেই),
  স্পষ্ট চোখ/গোঁফ/বেল/কলার, পকেট আধা-চাঁদ, হাতে ছোট্ট সবুজ ঘড়ি।
* **বেন** রিড্র — চুলের স্পাইক চুলের পিছনে, ভুরু দৃশ্যমান, কনট্যাক্ট শ্যাডো, বেল্ট-বাকল।
* **ক্রিস্টামস্টোন** রিড্র — কাঁধের স্পাইক, বুকে হীরক, কনুইয়ের ব্লেড, ক্রিস্টাল মুঠি, রাগী চোখ।
* **Anywhere Door** গোলাপি জ্বলন্ত পোর্টাল (কালো স্ল্যাব নয়), ছাদে ক্লাটার + টাইল + জলাশয়।
* **গল্পের ফিক্স**: ক্রিস্টামস্টোন শুধু `chromaAt → revealAt`; reveal-এর পর বেন আবার মানুষ,
  শেষটা বন্ধুত্বের — ক্যামেরা `miniAt`-এ ঘড়ির টাইট শটে কাটে।
* **রিফাইন**: স্ক্রিপ্ট অনুযায়ী `closeupAt`/`silenceAt` ডোরেমনের মুখে (সে-ই ঘড়ি বের করছে)।
* **অডিও**: dead-silence উইন্ডোতে মিক্সের পরেও hard-zero (−৯১ dB), ২৫ ms ফেডে ক্লিক নেই,
  মাস্টার −২.৬ dB → পিক −১.১ dB (ক্লিপিং নেই)।

## আমাদের রেন্ডারার

`src/scene.py` — PIL-ভিত্তিক cel-shaded ইঞ্জিন (কোডের cel-shaded SVG ইঞ্জিন আলাদা, এখানে নেই):
সানসেট স্কাই + সিটি স্কাইলাইন + ছাদ, ডোরেমন (নীল বডি, সাদা পেট, কলার-ঘণ্টা, পকেট),
বেন (সবুজ জ্যাকেট + Omnitrix), ক্রিস্টামস্টোন (বেগুনি পাথর শরীর, গোলাপি ক্রিস্টাল, সবুজ চোখ),
পিংক beam, Anywhere Door portal, বাতাসের কামান, ছোট্ট সবুজ ঘড়ি, both-glow, loop card।

**লিপসিঙ্ক:** VO-র প্রতি-ফ্রেম RMS এনভেলপ → jaw (ফাঁকে ঠোঁট সম্পূর্ণ বন্ধ) +
স্পেকট্রাল সেন্টয়েড/ব্যান্ড-এনার্জি → AA/EE/OO/SMALL — `src/vo-env.json` (২৪ fps)।

## রেন্ডার চেইন

```bash
cd dora-ben
python3 tools/make_timeline.py     # VO দৈর্ঘ্য → src/timeline.json + build/vo/*.wav
python3 tools/make_audio.py        # VO + SFX + মিউজিক → build/db-audio.wav + src/vo-env.json
python3 tools/make_video.py --audio build/db-audio.wav   # ফ্রেম → build/dora-ben-final.mp4
cp build/dora-ben-final.mp4 dora-ben.mp4
CRF=25 python3 tools/make_video.py --audio build/db-audio.wav
python3 tools/thumb.py 14.8 dora-ben-thumb.png
```

## টাইমলাইন

| সময় | কী হয় |
|---|---|
| 0:00–0:06 | হুক — ছাদে মুখোমুখি, হুক টেক্সট |
| 0:06–0:12 | Omnitrix ঘোরা → সবুজ বিস্ফোরণ → ক্রিস্টামস্টোন |
| 0:12–0:17 | বুকে গোলাপি রশ্মি, ছাদ কাঁপে |
| 0:17–0:26 | পকেট থেকে Anywhere Door, রশ্মি ফিরে আসে |
| 0:26–0:29 | “পকেটে আরও একটা জিনিস ছিল...” |
| 0:29–0:32 | ক্লোজআপ → **১ সেকেন্ড পিনপতন নীরবতা** |
| 0:32–0:37 | ছোট্ট সবুজ ঘড়ি reveal, লড়াই থামে |
| 0:37–0:48 | CTA + loop card (“এক শব্দে Comment করো!”) |
