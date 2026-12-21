# Nobab2393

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

**ভয়েসওভার-টাইমড টাইমলাইন (v3):** VO-র স্বাভাবিক দৈর্ঘ্য (মোট ১০৩.৫ s কথ্য) ধরে
`tools/make_timeline.py` টাইমলাইন টেনে দেয় — `src/lib/timeline.json`-এ পিসওয়াইজ-লিনিয়ার anchor,
ফিল্ম ৯০ s → **১০৬.০৪ s** (৬৩৬৩ ফ্রেম)। VO এখন **০.৯০–১.১১×** টেম্পোতে (আগে ২.২× পর্যন্ত),
pitch হালকা (ডুম ০.৮২ / পিটার ১.১৫), প্রতি লাইন RMS-নরমালাইজড + হালকা রুম-রিফ্লেকশন।
বদলাতে হলে: `python3 tools/make_timeline.py && node tools/build.mjs` → রি-রেন্ডার।
