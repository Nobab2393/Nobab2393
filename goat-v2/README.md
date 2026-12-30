# পনেরো লাখের ছাগল কাণ্ড — v2 (128 s · 1080×1920 · 60 fps)

[`goat-v2.mp4`](goat-v2.mp4) · [থাম্বনেইল](goat-v2-thumb.png)

**ডাউনলোড (GitHub):**
[ভিডিও MP4 — সরাসরি ডাউনলোড](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/goat-v2/goat-v2.mp4) ·
[ফাইল পেজ](https://github.com/Nobab2393/Nobab2393/blob/arena/a8050fad-nobab2393/goat-v2/goat-v2.mp4) ·
[থাম্বনেইল PNG](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/goat-v2/goat-v2-thumb.png)

দ্বিতীয় রেন্ডার — ব্যবহারকারীর আপলোড করা নতুন ইঞ্জিন (`lib/anim/`: `engine.ts`, `world.ts`,
`person.ts`, `face.ts`, `goat.ts`, `cast.ts`, `scenes/{market,viral,reveal,fall,ending,common}.ts`,
`timeline.ts`) **হুবহু চালিয়ে**, ব্রাউজার ছাড়া।

## কী আছে

* **১০টা দৃশ্য** — hook (৯.৪ s), build (১৭.৪), viral (২২.৮), studioA (৩.২), studioB (৪.৪),
  shock (৫.৬), album (১১.৪), fall (২৯.০), ending (২১.৮), end card (৩.০) = **১২৮.০ s**
* **৩৩টা VO কিউ** — বাংলা TTS, প্রতিটা কিউ নিজের টাইমস্ট্যাম্পে, সব **হুবহু ১.২৫×**
* **২টা ডায়ালগ** (লিপ-সিঙ্ক) — ইফাত ১৮.৪ s, মতিউর ৫৪.৮ s, আলাদা কণ্ঠ
* **১৩৮টা SFX + ৭টা অ্যাম্বিয়েন্স + মিউজিক সিকোয়েন্সার** — `audio.ts`-এর numpy পোর্ট
* **সাবটাইটেল** — আসল VO অডিওর টাইমিং থেকে (ইঞ্জিনের word-count অনুমান নয়), কীওয়ার্ড হলুদ

## পাইপলাইন

```bash
cd goat-v2
npx esbuild src/film.ts --bundle --platform=node --format=esm \
  --external:@napi-rs/canvas --outfile=src/film.bundle.mjs   # ইঞ্জিন → node বান্ডল
python3 tools/vo_track.py      # TTS take → ৩৩টা কিউ, ১.২৫×, assets/vo/timing.json
python3 tools/make_bed.py      # মিউজিক + SFX + অ্যাম্বিয়েন্স → build/bed.wav
python3 tools/mix.py           # VO + বেড ডাকিং → build/mix.wav
python3 tools/make_video.py    # ৭৬৮০ ফ্রেম @60fps → build/raw.mp4 (~১৭ মিনিট)
ffmpeg -i build/raw.mp4 -i build/mix.wav -map 0:v:0 -map 1:a:0 \
  -c:v copy -c:a aac -b:a 192k -movflags +faststart goat-v2.mp4
```

`src/worker.mjs` ফ্রেম-সার্ভার: stdin-এ `t` → stdout-এ `[u32 len][RGBA 1080×1920]`, সোজা x264-এ।

## ভয়েস

| কণ্ঠ | কার জন্য |
|---|---|
| voice-92 | বর্ণনাকারী (৩১টা কিউ) |
| voice-93 | ইফাত (১৮.৪ s ডায়ালগ) |
| voice-94 | মতিউর (৫৪.৮ s ডায়ালগ) |

TTS এক ক্লিপে পুরো দৃশ্যের বর্ণনা দেয়, তারপর `tools/vo_track.py` অক্ষর/শব্দ-ভার অনুযায়ী
নীরবতার মধ্য দিয়ে কেটে প্রতিটা কিউ ঠিক তার নির্ধারিত সময়ে বসায় (১.২৫× গতি, প্রতি লাইনে
RMS −১৭ dB, ১২ ms ফেড)। কোনো কণ্ঠ ওভারল্যাপ করে না।

## ইঞ্জিনে যা বদলানো হয়েছে

1. **ইমোজি বাদ** (৩৪টা গ্লিফ, `scenes/*.ts`) — হেডলেস ফন্টে ইমোজি নেই, টোফু হতো।
2. **`RENDER_FPS = 60`** (`engine.ts`) — আসল কোড ২৪ fps-এ কোয়ান্টাইজ করত, এখন ৬০।
3. `src/film.ts` — হেডলেস এন্ট্রি: ফন্ট রেজিস্টার, `timing.json` দিয়ে সাবটাইটেল রি-টাইম, stub audio।

বাকি সব লজিক হুবহু ব্যবহারকারীর ফাইল।
