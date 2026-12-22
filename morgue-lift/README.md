# মর্গের লিফটে ৩ নম্বর যাত্রী — পার্ট ১ / ৩

[`morgue-lift.mp4`](morgue-lift.mp4) · [থাম্বনেইল](morgue-lift-thumb.png) — 1080×1920, **24 fps**,
দৈর্ঘ্য **VO-কে মানে** (কোনো লাইন কাটা বা দ্রুত করা হয়নি), VO **১.০× স্বাভাবিক গতিতে**, সব কণ্ঠ **১.০× পিচে**।

## কী আছে

* **স্ক্রিপ্ট/ডেটা হুবহু কোড থেকে** — `src/lib/seedData.ts` (`MORGUE_SCENES`, ৫ সিন / ১২ beat) + `src/lib/celRenderer.ts`
  (`renderFullCelFrame`)। Skia (`@napi-rs/canvas`) দিয়ে হেডলেস রেন্ডার, Next.js/DB ছাড়াই।
* **অডিও-চালিত লিপসিঙ্ক** — `src/lib/vo-env.json`-এ প্রতি ফ্রেমে (24 fps) VO-র আসল RMS এনভেলপ থেকে
  jaw/viseme; টেক্সট-প্রোগ্রেস অনুমান বাদ (`lipOverride`)। তাই ঠোঁট আসল কথা বলার সাথে মেলে।
* **VO দিয়ে টাইমলাইন** — `tools/make_timeline.py` প্রতিটি beat-এর ভয়েস ফাইলের দৈর্ঘ্য মেপে
  `src/lib/timeline.json` বানায়; beat/scene দৈর্ঘ্য VO-কে মানে (LEAD 0.45s + TAIL 0.60s),
  লোডশেডিং ও পিনপতনের জন্য আলাদা নীরবতা-উইন্ডো।
* **Full sound design** (`tools/make_audio.py`, stereo 48k):
  লিফট-কেবল স্ক্রিচ, রেড অ্যালার্ম বিপ, ওজন-সেন্সর বিপ (৬০→১২০→১৮০), গ্রোয়ান, দরজায় ধাক্কা,
  বাড়তে থাকা হার্টবিট (৬০→১১২ bpm → রিভিলে ১২৮), লোডশেডিংয়ের হঠাৎ কাট + সত্যিকারের নীরবতা,
  ফ্ল্যাশলাইট ক্লিক, আয়নার স্ক্র্যাপ, রক্তের ফোঁটা, রাইজার, চোখ খোলার সNAP + বুম, ছায়ার হাম,
  বাইনরাল ফিসফিসানি (L/R প্যান), শেষে ধাক্কা; VO চলাকালে সাইডচেইন ডাকিং।
* **সাবটাইটেল বার্ন** — কোডের নিজের সাবটাইটেল + হলুদ কীওয়ার্ড হাইলাইট; লম্বা beat-এর লেখা
  ক্লজ-অনুযায়ী ভাগ হয়ে VO-র সাথে এগোয় (`subtitleAtTime`)।
* **পোস্ট** — ভিনিয়েট, ঠান্ডা গ্রেড, ৩-সেকেন্ড টাইল গ্রেইন, ফেড ইন/আউট, 12 Mbps-এর নিচে।

## রেন্ডার চেইন

```bash
cd morgue-lift
python3 tools/make_timeline.py      # VO দৈর্ঘ্য → src/lib/timeline.json
python3 tools/make_audio.py         # VO + SFX → build/ml-audio.wav + src/lib/vo-env.json
node tools/build.mjs                # entry.ts → tools/_bundle.cjs
python3 tools/make_video.py --audio build/ml-audio.wav   # ফ্রেম → build/morgue-lift-final.mp4
cp build/morgue-lift-final.mp4 morgue-lift.mp4
python3 tools/thumb.py 76.2 morgue-lift-thumb.png         # থাম্বনেইল (nosub স্টিল)
```

VO বদলাতে: `assets/vo/`-এ ফাইল বদলে উপরের প্রথম দুটো ধাপ + রি-রেন্ডার।
লম্বা সিন-ফাইল একাধিক beat-এ ভাঙতে `python3 tools/split_vo.py` (নীরবতা খুঁজে কাটে, টেম্পো বদলায় না)।

## টাইমলাইন (বর্তমান)

| সিন | শুরু → শেষ | কী হয় |
|---|---|---|
| HOOK | 0:00 → 0:11 | লিফটে সায়ান, ৪৫-সেকেন্ডের কাউন্টডাউন, “৩ জন” |
| BUILDUP | 0:11 → 0:38 | দরজা লক, অ্যালার্ম, ওজন ৬০→১২০→১৮০, “কেউ আছেন?!” |
| OPEN_LOOP | 0:38 → 0:59 | লোডশেডিং → নীরবতা, আয়নায় লেখা, রক্তের ফোঁটা |
| REVEAL | 0:59 → 0:81 | ঝুলন্ত ব্যাজ, পিনপতন, হ্যাচে চোখ খোলা দেহ |
| VOICE_ENDING | 1:21 → 1:35 | ছায়া, ফিসফিসানি, PART 2 কার্ড |
