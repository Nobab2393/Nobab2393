# «ডিমের দাম» — বাটপাড় মামার দোকান (০:৩৯.৫ · 1080×1920 · 60fps)

ব্যবহারকারীর আপলোড করা নতুন ইঞ্জিন — `story-2.ts` (৫৯২), `rig-4.ts` (১৩৪৯ — IK রিগ + ৮ ফেস),
`face-3.ts`, `motion-3.ts` (গেইট লাইব্রেরি: WALK/STRUT/SLOW/RUN), `world-5.ts` (১৪০৮ — ঢাকার কাঁচা
বাজার), `render-3.ts` (প্যারালাক্স কম্পোজিটার), `shadow.ts` (ফ্ল্যাট ক্যাশ-শ্যাডো বাফার),
`sheet-2.ts`, `util-2.ts`, `audio-6.ts` — **হুবহু চালিয়ে** হেডলেস রেন্ডার।

- ফিল্ম: [`egg-scam.mp4`](egg-scam.mp4) — **39.50 s**, 1080×1920, **60 fps**, 31.2 MB
- থাম্বনেইল: [`thumb.png`](thumb.png) · **কাস্ট শিট**: [`cast-sheet.png`](cast-sheet.png)
- সোর্স: [`lib/ep/`](lib/ep) · টুল: [`tools/`](tools) · TTS: [`assets/vo/`](assets/vo)

## গল্প

হুক: "মুরগির চরিত্রের উপর কি ডিমের দাম নির্ভর করে? উত্তরটা জানলে আজীবন হাসবেন!" → ক্রেতা রাফি
১ম দোকানে: **"১০ টাকায় ৫টা!"** ("লস প্রজেক্ট!") → থট-বাবলে "জ্যাকপট!" → পাশের দোকানে গিয়ে
"১০ টাকায় কয়টা ডিম দিবেন?" → **"৩টা।"** → **"ইমোশনাল ড্যামেজ!"** (ডাইভ-বম্ব স্টিং) →
কাশেম মামার ডিফেন্স: "আমার মুরগি ভদ্র ঘরের, দিনে একটাই পাড়ে! আর ওর মুরগি? খাঁটি রেন্ডি!" →
ফ্রিজ-ফ্রেম ও ক্যাশ-শ্যাডোতে শেষ।

## ⚠️ যা বদলাতে হয়েছে

| ইঞ্জিনে | এখানে |
|---|---|
| `FilmAudio.voiceMode = "tts" \| "synth"` — synth = ৩টা ফরম্যান্ট saw (buyer 178 Hz, sk1 120, sk2 94), TTS = `speechSynthesis` (ব্রাউজারে বাংলা ভয়েস সাধারণত থাকে না) | দুটোই বাদ; **৯টা লাইন আসল বাংলা TTS** দিয়ে (ক্রেতা = voice-93, ১ম দোকানদার = voice-92, ২য় = voice-94) |
| `DURATION = 39.5`, FPS 60 | অপরিবর্তিত — TTS প্রতিটা লাইন তার নিজের `t0–t1` উইন্ডোয় বসানো (১.২৫–১.৫২×) |
| `audio-6.ts` — SFX, ১২৪ BPM "bounce"/"thug" সিকোয়েন্সার, झিঁঝিঁ/ঘণ্টা/মুরগির ডাক, পায়ের শব্দ `buyerX()` থেকে, বাজার ambiance, music ducking | `tools/make_bed.py` — সব কিছুর numpy পোর্ট (৬৫টা মিউজিক স্টেপ, ৩৪টা ইভেন্ট + footstep + hash-sprinkle) |
| `shadow.ts` — `document.createElement("canvas")` | Node শিম: `@napi-rs/canvas.createCanvas` (ফ্ল্যাট শ্যাডো বাফার অপরিবর্তিত) |

### VO (৯ লাইন)

| লাইন | কার | উইন্ডো | টেম্পো |
|---|---|---|---|
| h1 "মুরগির চরিত্রের উপর কি ডিমের দাম নির্ভর করে?" | buyer | 0.45–3.35 | 1.25× |
| h2 "উত্তরটা জানলে আজীবন হাসবেন!" | buyer | 3.55–5.35 | 1.46× |
| b1 "মামা, ডিম কত করে?" | buyer | 7.00–8.40 | 1.26× |
| s1 "১০ টাকায় ৫টা! নিয়ে যান ভাই, লস প্রজেক্ট!" | sk1 | 8.70–11.20 | 1.49× |
| b2 "আরেহ! জ্যাকপট!…" (থট) | buyer | 11.50–14.50 | 1.44× |
| b3 "মামা, ১০ টাকায় কয়টা ডিম দিবেন?" | buyer | 17.55–19.60 | 1.25× |
| s2a "তিনটা।" | sk2 | 20.00–20.65 | 1.25× |
| b4 "আপনার মাথা কি খারাপ?… বাটপাড়?!" | buyer | 21.50–27.30 | 1.38× |
| s2b "শোনেন ভাই… খাঁটি রেন্ডি!…" | sk2 | 28.00–35.00 | 1.52× |

## পাইপলাইন

```bash
cd egg-scam
ln -sfn ../goat-scandal/node_modules node_modules
npx esbuild src/film.ts  --bundle --platform=node --format=esm --external:@napi-rs/canvas --outfile=src/film.bundle.mjs
npx esbuild src/sheet.ts --bundle --platform=node --format=esm --external:@napi-rs/canvas --outfile=src/sheet.bundle.mjs
node src/film.bundle.mjs        # assets/meta.json: DURATION, LINES, EV, buyerX samples
python3 tools/vo_track.py       # ৯ টেক → build/vo.wav (উইন্ডো ফিট, ১.২৫×+)
python3 tools/make_bed.py       # SFX + মিউজিক + ambiance → build/bed.wav (−24 dB RMS)
python3 tools/mix.py            # VO ducking → build/mix.wav
python3 tools/make_video.py --out build/raw.mp4    # ২৩৭০ ফ্রেম @60fps, ~৮ মিনিট
ffmpeg -i build/raw.mp4 -i build/mix.wav -map 0:v:0 -map 1:a:0 \
  -c:v copy -c:a aac -b:a 192k -af volume=-1.8dB -movflags +faststart egg-scam.mp4
node src/sheet.bundle.mjs       # cast-sheet.png (1600×2700, তিন চরিত্র)
```

## অডিও

- বাস গেইন ইঞ্জিনের মতোই: sfx 0.85 / music 0.2 / amb 0.05 / master 0.9; মিউজিক ভয়েসের নিচে
  duck হয় (0.45×), ২৭.৩–৩৫.১ s-এ মিউজিক বন্ধ + ambiance 0.012 (ইঞ্জিনের "awkward silence")।
- ফাইনাল: mean −17.6 dB, peak **−2.4 dB**, শূন্য ক্লিপ, 48 kHz stereo AAC 192k।
