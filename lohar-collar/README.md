# লোহার কলার — ৪৫ সেকেন্ডের অ্যানিমে থ্রিলার (পার্ট ১)

[`lohar-collar.mp4`](lohar-collar.mp4) · [থাম্বনেইল](lohar-collar-thumb.png) — **১০৮০×১৯২০**, **২৪ fps**,
**৪৫.০ s**, H.264 + AAC, সম্পূর্ণ সাউন্ড ডিজাইন, শেষে লুপ-ফাঁদ (`RESET 42.6 s` → প্রথম ফ্রেম)।

> কোডটা ব্যবহারকারীর দেওয়া React/SVG অ্যাপ (`App.tsx`, `Stage.tsx`, `World.tsx`,
> `Character.tsx`, `Overlay.tsx`, `lib/timeline.ts`, `lib/audio.ts`)। এখানে সেই কোড **হুবহু** চালিয়ে
> ভিডিও বের করা হয়েছে — আলাদা করে আঁকা লুপ নয়।

## কীভাবে "এক্সট্র্যাক্ট" হলো

ব্রাউজার ছাড়াই (ফন্ট/লাইব্রেরি ছাড়া chromium চলছিল না) তিন ধাপে:

1. **SSR** — `src/frame.jsx` অ্যাপের নিজের `World`/`Overlay` কম্পোনেন্ট
   `react-dom/server` দিয়ে এক SVG-এ বসায়, `timeline.ts`-এর `camera()`/`shake()` ট্রান্সফর্মসহ।
   (`esbuild --jsx=automatic` → `src/frame.bundle.mjs`।)
2. **রাস্টার** — `sharp` (libvips/librsvg) দিয়ে ১০৮০×১৯২০ PNG/RGB; বাংলা লেখার জন্য
   `stickman-studio/fonts/NotoSansBengali-VF.ttf` fontconfig-এ ইনস্টল।
3. **CSS পোস্ট** — `index.css`/`Stage.tsx`-এর ভিজুয়াল ফ্যাক্স numpy-তে:
   grain (opacity .14, overlay, `.35s steps(5)` নড়াচড়া), scanlines (3px, ×0.88),
   vignette (radial 45%→75% কালো), `contrast(1.08) saturate(1.12)`, গ্যাস-দৃশ্যে `hue-rotate(-6deg)`,
   নীরবতার সেকেন্ডে `grayscale(1) contrast(1.4) brightness(1.05)`।

অডিও: `src/lib/audio.ts`-এর প্রতিটা লেয়ার ও কিউ (alarm, hiss, drone, stat, rumble, hum, riser,
২৫টা one-shot, হার্টবিট ৬৪→১৪২ bpm, রেকর্ডারের ফরম্যান্ট বাবল) numpy/scipy-তে পোর্ট —
`tools/make_audio.py`। ৩৬–৩৭ s-এ **সত্যিকারের শূন্য** (peak 0.0)।

## চেইন

```bash
cd lohar-collar
npm install                                   # react, react-dom, esbuild, sharp
npx esbuild src/frame.jsx --bundle --platform=node --format=esm --jsx=automatic \
  --outfile=src/frame.bundle.mjs --external:react --external:react-dom
python3 tools/make_audio.py                   # → build/lc-audio.wav (48 kHz stereo, বেড)
python3 tools/mix_vo.py                       # VO (assets/vo) + ডাকিং + লিমিটার → build/lc-final.wav
python3 tools/make_video.py --out build/lohar-collar-raw.mp4
python3 - <<'PY'                              # mux (-c:v copy)
...
PY
python3 tools/thumb.py build/thumb-src.png lohar-collar-thumb.png
```

## গল্পের ছক (timeline.ts থেকে)

| সময় | চ্যাপ্টার | কী হয় |
|---|---|---|
| 0–3 | HOOK | "পুরান ঢাকার মাটির ২০ ফুট নিচে... ৪৫ সেকেন্ড" — ক্ল্যাং, স্পিড-লাইন, লাল হুক-বক্স |
| 3–15 | BUILDUP | ঘড়ি ৪৫→১২; চাবি ভাঙে (খটাশ!!), বিষাক্ত গ্যাস (হিসসসস…), টর্চ |
| 15–30 | OPEN LOOP | দেয়ালের ধাঁধা, "কিন্তু আসল সত্যিটা এখনো বাকি...", রেকর্ডার চালু |
| 30–40 | SLOWLY REVEAL | ৩৬–৩৭ s পিনপতন নীরবতা + গ্রেস্কেল ফ্রিজ, ছোট্ট ঘড়িতে ০০:০৬, পাসওয়ার্ড HUD, ভাইয়ের আইডি |
| 40–45 | BEST ENDING | ধুম! সাদা ফ্ল্যাশ, "প্রথম ফ্রেমে আয়নার ছায়াটা খেয়াল করেছিলে?", কমেন্ট CTA, `PART 2 TOMORROW` → লুপ |

## যেটা হুবহু নয় (সৎভাবে)

* **Orbitron** ফন্ট নেই (Google Fonts) — কাউন্টডাউন ডিজিট mono ফলব্যাকে বসে; বাংলা সব ঠিক।
* **VO**: অ্যাপ `speechSynthesis`-এ বাংলা ভয়েস খোঁজে (ব্রাউজারে যেটা মেলে); এখানে সেটার বদলে
  **TTS (voice-91)** দিয়ে `SUBS[].speak`-এর ১০টা লাইন (`assets/vo/v01…v10.mp3`) বসানো হয়েছে।
  লাইনগুলো নিজের window-এ ফিট করাতে `atempo` (পিচ অপরিবর্তিত): ১.০০–১.৮০× — শেষের চারটা লাইন
  (৩৭.৩–৪৫ s) দ্রুত, কারণ ওখানে সাবটাইটেল-উইন্ডো মাত্র ৭.৭ সেকেন্ড।
* `hue-rotate`/grain-blend CSS-এর ম্যাথ aproxim করা; স্ক্রিনে চোখে পার্থক্য নেই।
