# দ্য মিরর অব ডেথ — Part 1 (ভিডিও এক্সট্রাক্ট)

অ্যাপের `cel-renderer.ts` (Skia/@napi-rs/canvas) থেকে সোজা ফ্রেম রেন্ডার করে বানানো ভিডিও।

- **ভিডিও:** [`mirror-of-death.mp4`](mirror-of-death.mp4) — 1080×1920, 60fps, **47.63 s**, H.264 + AAC
- **থাম্বনেইল:** [`mirror-of-death-thumb.png`](mirror-of-death-thumb.png)

## কীভাবে
```bash
npm i                                  # @napi-rs/canvas + esbuild
python3 tools/make_timeline.py          # VO-র দৈর্ঘ্যে সিন-টাইমলাইন → src/lib/timeline.json
node tools/build.mjs                   # entry.ts → CJS বান্ডল
python3 tools/make_video.py --fps 60   # ফ্রেম + ভিনিয়েট/গ্রেইন → build/mirror-of-death.mp4
node -e "..."                          # (build/sfx.json — বিটের SFX কিউ)
python3 tools/make_audio.py            # VO + SFX + ড্রোন + ডাকিং → mux
```

## নোট
- **টাইমলাইন VO-টাইড:** ৪ সিনের VO (৪৯ s কথ্য) ধরে সিনগুলো ৭.২৪ / ১৫.৮৭ / ১২.০৯ / ১২.৪৩ s-এ টানা —
  VO টেম্পো **০.৯৬–১.০৬×** (প্রাকৃতিক, পিচ ১.০×)।
- `cel-renderer.ts`-এ দুটো ছোট ফিক্স: সিন-৩-এর হার্ডকোড সময় → সিনের অনুপাত (স্কেল হলেও ঠিক থাকে), আর
  লম্বা `screenText` এখন দুই লাইনে র্যাপ হয় (আগে দুই পাশে কাটা পড়ত)।
- **লিপ-সিংক এখন আসল VO-এর এনভেলপ থেকে:** `make_audio.py` VO ট্র্যাক থেকে প্রতি ফ্রেমে (60fps)
  RMS + সিলেবল-ফ্লোর বের করে `src/lib/vo-env.json` বানায়; রেন্ডারার `lipOverride` দিয়ে সেটাই ঠোঁট চালায়
  (আগে টেক্সট-প্রোগ্রেসের হিসাবে চলত, অডিওর সাথে মিলত না)। মাউথ-অ্যামপ্লিচিউডও বাড়ানো হয়েছে।
- বাংলা সাবটাইটেল Skia-তেই শেপ হয় (Noto Sans Bengali রেজিস্টার করা) — আলাদা ক্যাপশন লেয়ার লাগেনি।
- অডিও: বাংলা VO (voice-89, পিচ ১.০), প্রতি সিনে ড্রোন, বিটের SFX (Bone Crack, Clock Tick, Flesh Sizzle,
  Candle Snuff, Violin Screech), সিন-কাটে হুশ, শেষে ফিসফিসানি; VO চলাকালীন মিউজিক ডাক হয়।
