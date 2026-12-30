# পনেরো লাখের ছাগল কাণ্ড — ১২০ সেকেন্ডের বাংলা স্যাটায়ার (1080×1920, 60 fps)

[`goat-scandal.mp4`](goat-scandal.mp4) · [থাম্বনেইল](goat-scandal-thumb.png)

**ডাউনলোড (GitHub):**
[ভিডিও MP4 — সরাসরি ডাউনলোড](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/goat-scandal/goat-scandal.mp4) ·
[ফাইল পেজ](https://github.com/Nobab2393/Nobab2393/blob/arena/a8050fad-nobab2393/goat-scandal/goat-scandal.mp4) ·
[থাম্বনেইল PNG](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/goat-scandal/goat-scandal-thumb.png)

ব্যবহারকারীর দেওয়া ক্যানভাস-ইঞ্জিন (`core / rig / anim / world / scenes1 / scenes2 / render /
timeline / audio`) **হুবহু চালিয়ে** ভিডিও বের করা — ব্রাউজার ছাড়া। ইঞ্জিনের নিজের ১৮টা দৃশ্য,
ক্যামেরা, সাবটাইটেল, কমেন্ট-বার, OST ব্যানার, ৯টা ভয়েসওভার ব্লক আর ৫৫টা SFX কিউ অক্ষত।

| | |
|---|---|
| দৈর্ঘ্য | ১২০.০০ s (৭২০০ ফ্রেম @ 60 fps) |
| রেজোলিউশন | 1080×1920 (`world.ts` W/H, স্কেল ছাড়া) |
| ভিডিও | H.264 High, yuv420p, CRF 20, faststart |
| অডিও | AAC 192 kb/s, 48 kHz stereo — peak −1.2 dB, RMS −16.5 dB |
| ফাইল | ৪৪ MB |

## যা যা ভেতরে আছে

* **১৮টা সিকোয়েন্স** — hook, buildup, tea-1, bus-1, clerk, home-1, office, studio, tea-2,
  bus-2, album, home-2, corridor, acc, farm, ending, endcard + হুক/এন্ডকার্ড ওভারলে।
* **সাবটাইটেল** — `timeline.ts`-এর `SUBS` (VO থেকে চাঙ্ক করা), কীওয়ার্ড `#ffe14a`।
* **৯টা VO লাইন, ৩টে কণ্ঠ** — বর্ণনাকারী / ইফাত / মতিউর (`assets/vo/v01–v09.mp3`), সবগুলো
  **হুবহু ১.২৫×** (`atempo`), কোনো pitch-শিফট নেই।
* **মিউজিক** — `audio.ts`-এর ৮টা মুড (suspense / funk / tense / dread / drama / sad / sneaky /
  comic) সময়রেখা অনুযায়ী, `MOODS` ব্লক ধরে ধরে।
* **SFX** — `CUES`-এর সব ৫৫টা কিউ (violin, bleat, cashreg, bus, thunder, goatLaugh, whistle,
  trombone, cuff …) নিখুঁত টাইমস্ট্যাম্পে।

## পাইপলাইন (৩ ধাপ)

```bash
cd goat-scandal
npm install                                   # @napi-rs/canvas + esbuild
npx esbuild src/engine/render.ts --bundle --platform=node --format=esm \
  --outfile=src/engine.bundle.mjs             # ইঞ্জিন → node বান্ডল
python3 tools/make_video.py                   # ২৮৮০ ফ্রেম → build/goat-raw.mp4 (~৬ মিনিট)
python3 tools/make_audio.py                   # মিউজিক + SFX  → build/goat-bed.wav
python3 tools/mix_vo.py                       # VO ফিট + ডাকিং → build/goat-mix.wav
ffmpeg -i build/goat-raw.mp4 -i build/goat-mix.wav -map 0:v:0 -map 1:a:0 \
  -c:v copy -c:a aac -b:a 192k -movflags +faststart goat-scandal.mp4
```

`src/worker.mjs` হলো ফ্রেম-সার্ভার: stdin-এ `t` লিখলে stdout-এ `[u32 len][RGBA 1080×1920]`।
`tools/make_video.py` ওটাকেই পাইপ করে সরাসরি x264-এ ঢুকিয়ে দেয় (~০.০৯ s/ফ্রেম)।

## VO টাইমিং

| ক্লিপ | শুরু | স্বাভাবিক দৈর্ঘ্য | উইন্ডো | atempo | কে |
|---|---|---|---|---|---|
| v01 | 0.40 | 8.72 | 6.98 | **1.25** | বর্ণনাকারী (voice-92) |
| v02 | 7.48 | 16.72 | 13.38 | **1.25** | বর্ণনাকারী |
| v03 | 20.96 | 3.36 | 2.69 | **1.25** | ইফাত (নিজের কণ্ঠ, voice-93) |
| v04 | 23.75 | 24.16 | 19.33 | **1.25** | বর্ণনাকারী |
| v05 | 46.30 | 7.48 | 5.98 | **1.25** | বর্ণনাকারী |
| v06 | 52.60 | 1.84 | 1.47 | **1.25** | মতিউর (নিজের কণ্ঠ, voice-94) |
| v07 | 55.40 | 16.04 | 12.83 | **1.25** | বর্ণনাকারী |
| v08 | 72.30 | 29.48 | 23.58 | **1.25** | বর্ণনাকারী |
| v09 | 100.45 | 24.24 | 19.39 | **1.25** | বর্ণনাকারী |

**তিনটে আলাদা কণ্ঠ, কোনো pitch-হ্যাক নেই** — বর্ণনাকারী, ইফাত (কিশোর) আর মতিউর (বয়স্ক)।
সব লাইন **হুবহু ১.২৫×** (`VO_BASE_RATE`), কোনো ব্যতিক্রম নেই। লাইনগুলো একটার পর একটা
বসানো (০.১ s ফাঁক), তাই দুটো কণ্ঠ কখনো একসাথে কথা বলে না, কোনো শব্দও কাটা পড়ে না।
ইফাতের লাইন ২০.৯৬ s-এ শুরু (২২ s-এর শট-কাটের ওপর দিয়ে গড়ায় — সিনেমায় স্বাভাবিক VO ওভার কাট),
তার টার্ন-টু-ক্যামেরা/চশমা-ওঠানো/ইশারার কী-ফ্রেম `scenes1.ts`-এ ১৬.০ → ১৯.৮ s-এ সরেছে।
টাইমলাইনের `t0/t1` বদলালেই সাবটাইটেল (`chunk()`) নিজে থেকে নতুন টাইমে বসে যায়।

বেড মিউজিক কথা বলার সময় ~−১০ dB ডাক হয় (৬০ ms অ্যাটাক / ৩০০ ms রিলিজ), লাইনের মাথায়-শেষে
১২ ms ফেড, তারপর সফট-লিমিট (−১ dB)।

## ইঞ্জিনে যা বদলানো হয়েছে

1. **ইমোজি বাদ** (`timeline.ts`, `render.ts`) — হেডলেস ফন্টে ইমোজি নেই, টোফু হয়ে যেত।
2. **OST ৪র্থ লাইন** → `বাপ কা বেটা নয় — ছাগল কা কেরামতি!` (আসল স্ট্রিং-এ বানান এলোমেলো ছিল)।

বাকি সব কোড হুবহু ব্যবহারকারীর আপলোড করা ফাইল — `src/engine/`।

## ফাইল

* `src/engine/` — আপলোড করা ইঞ্জিন (১০ ফাইল, `timeline-2.ts`→`timeline.ts`, `audio-2.ts`→`audio.ts`)
* `src/worker.mjs` — ফ্রেম সার্ভার · `oneframe.mjs` — একটা ফ্রেম → PNG
* `tools/make_video.py` — ফ্রেম লুপ + x264 · `tools/make_audio.py` — `audio.ts`-এর numpy পোর্ট
* `tools/mix_vo.py` — VO ফিট + ডাকিং + লিমিটার · `assets/vo/` — ৯টা বাংলা VO ক্লিপ
