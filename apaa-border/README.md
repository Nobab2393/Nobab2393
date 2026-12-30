# আপা নাকি বর্ডারে — ৪৪.৫৮ সেকেন্ডের স্যাটায়ার (1080×1920 · 60fps)

[`apaa-border.mp4`](apaa-border.mp4) · [থাম্বনেইল](thumb.png) · [কন্টাক্ট শিট](contact-sheet.jpg)

আপলোড করা ১৩টা ইঞ্জিন ফাইল (`engine-2 · timeline-4 · world-6 · rig-7 · face-6 · chars ·
props · actions · border · split · studio · util-4 · testbed`) **হুবহু** হেডলেস রেন্ডার।
৪৪.৫৮ s, ১০৮০×১৯২০, ৬০ fps, **২৬৭৫ ফ্রেম**, ২৪.৩ MB, mean −১৭.৩ dB / peak −২.৯ dB।
গল্প: নিউজ স্টুডিওর বুলেটিন → "আপা বর্ডারে আসছে" → ফুল নিয়ে স্বাগত → ইট-বাঁশ → আইসিইউ →
মিম স্টিকার → স্প্লিট স্ক্রিন (এপারে হাসপাতাল ⟷ ওপারে নিউমার্কেট) → এন্ড কার্ড।
⚠️ কনটেন্ট রাজনৈতিক ব্যঙ্গ — স্ক্রিপ্ট ইঞ্জিনের নিজের, এক শব্দও বদলাইনি।

## কাট-পয়েন্ট (ইঞ্জিনের `TL`)

| সময় | দৃশ্য |
|---|---|
| ০ – ৯.৪৫ | নিউজ স্টুডিও — দুই অ্যাঙ্কর, "ভাইরাল ভাই" / "ব্রেকিং নিউজ" টিকার, বজ্রপাত ৭.০৭ s |
| ৯.৪৫ – ১৭.২ | বর্ডার — ফুল হাতে স্বাগত, ভিড়ের হাতে ইট-বাঁশ, `whack` ১৫.১৩ s |
| ১৭.২ – ১৯.৬৫ | আইসিইউ ওয়ার্ড — বেড, হার্ট-বিট মনিটর |
| ১৯.৬৫ – ২২.২ | মিম স্টিকার — "লেতা চা", "কর্মী: ব্যান্ডেজ" |
| ২২.২ – ৩২.৯ | স্প্লিট স্ক্রিন — ডানে নিউমার্কেট (ইলিশ, দুধ-চা), বাঁয়ে হাসপাতাল |
| ৩২.৯ – ৪০.৭৮ | ক্লোজ-আপ — "নেতা থাকে নিরাপদে, কর্মীর কপালে মলম" |
| ৪০.৭৮ – ৪৪.৫৮ | এন্ড কার্ড — "আপা চায় চুমুক দেয়, কর্মীরা ব্যাথানাশক ট্যাবলেট খায়!", সমাপ্ত |

## ১০টা লাইন (`LINE_LIST`)

| # | কে | সময় | কথা |
|---|---|---|---|
| L1 | host | ১.৫৫–৩.৭০ | সবাই বলল আপা নাকি বর্ডারে চলে আসছে! |
| L2 | host | ৪.০০–৮.৯৫ | …অনলাইন বিপ্লবীদের গায়ে হঠাৎ বিদ্যুৎ চমকালো—এবার হবে কামব্যাক! |
| L3 | host | ৯.৮০–১৫.০১ | মাঠে নেমে ফুল দিয়ে স্বাগত জানাতে গিয়ে দেখে— জনগণ ফুলের বদলে ইট আর বাঁশ হাতে… |
| L4 | host | ১৫.৭৬–১৯.১০ | ব্যস, কামব্যাকের স্বপ্ন… সোজা ট্রমা সেন্টারের আইসিইউ! |
| L5 | host | ২০.০৫–২২.০৬ | সবচেয়ে ট্র্যাজিক ডার্ক কমেডি কী জানেন? |
| L6 | host | ২২.৪৬–২৬.০১ | আপা ওপারে নিউমার্কেটে ইলিশ মাছ কিনে… দুধ-চা খাচ্ছে, |
| L7 | host | ২৬.৩১–৩০.৫৯ | আর এপারে কর্মীরা ভাঙা হাড়ে প্লাস্টার বাঁধতে বাঁধতে… ক্যাপশন দিচ্ছে, |
| L8 | worker | ৩০.৭৪–৩২.৩৬ | নেত্রী কিন্তু প্রায় চলেই এসেছে! |
| L9 | host | ৩৩.১৬–৩৬.৯৫ | রাজনীতিতে একটা জিনিসই অমর— নেতা থাকে নিরাপদে, কর্মীর কপালে মলম; |
| L10 | host | ৩৭.৩৫–৪০.১৮ | তাও কিছু মানুষের অন্ধ গোলামির নেশা কোনোদিন কাটে না! |

## অডিও ডিজাইন (`audio-9.ts`-এর পোর্ট)

* **SFX** — ইঞ্জিনের `buildSfx()` থেকে **৪৩টা ইভেন্ট, ২০ রকম kind**: news ding buzz pop(×১২)
  zap thunder stab step whoosh whack clatter thud siren beep scratch sip bell notif rim trombone —
  প্রতিটা হুবহু synth (tone-sweep + filtered noise)।
* **মিউজিক** — `genMusic()` থেকে **৩৩৩টা ইভেন্ট** (note + drum)। ইঞ্জিনে ব্যান্ডিং হয় দৃশ্য
  অনুযায়ী; এখানে সিকোয়েন্সটা অডিও-টাইমে বসানো, `musicBus ×0.8`, master ×0.9।
* **কণ্ঠ** — ইঞ্জিনের `tts` (browser speech) আর ৩২০টা `blip` (formant mumble) **বাদ**;
  বদলে **১০টা আসল বাংলা TTS** — host `voice-92`, worker `voice-94`। প্রতিটা take ঠিক নিজের
  উইন্ডো জুড়ে বসানো (tempo ১.০৭–১.৫৮×), তাই ঠোঁট ও সাবটাইটেলের সাথে মেলে; কথা ৩৩.৪ s।

## পাইপলাইন

```bash
cp /tmp/arena-coding-uploads/{engine-2,timeline-4,world-6,rig-7,face-6,chars,props,actions,border,split,studio,util-4,audio-9}.ts lib/ep/…
npx esbuild src/film.ts --bundle --platform=node --format=esm --external:@napi-rs/canvas --outfile=src/film.bundle.mjs
node src/film.bundle.mjs          # assets/meta.json (dur, cuts, 10 lines)
node src/events.ts.mjs            # assets/events.json (43 sfx + 333 music)  ← via src/events.ts
python3 tools/vo_track.py         # assets/vo/*.mp3 -> build/vo.wav
python3 tools/make_bed.py && python3 tools/mix.py
python3 tools/make_video.py --out apaa-border.mp4 --audio build/mix.wav   # 2675 frames, ~8.6 fps
```

## যা বদলাতে হয়েছে
1. **DOM শিম লাগেনি** — ১২টা ইঞ্জিন ফাইলে `document.`/`window.` নেই; শুধু `audio-9.ts` WebAudio।
2. **অডিও বাদ দিয়ে দুটো এক্সপোর্ট** — `genMusic()` ধরা যায় না, তাই `genMusicDump()` যোগ করে
   ইভেন্ট-লিস্ট JSON-এ নামানো (`src/events.ts`)।
3. **ফন্ট** — `GlobalFonts.registerFromPath(NotoSansBengali-VF.ttf)` দিয়ে alias রেজিস্টার।
4. **tempo নিয়ম বদলানো** — আগের এপিসোডের `clip(take/win, 1.25, 2.1)` এই ইঞ্জিনে উল্টো
   সমস্যা করে (উইন্ডো ছোট/বড় দুটোই হয়), তাই `clip(take/win, 1.05, 1.8)` — প্রতিটা লাইন
   ঠিক নিজের উইন্ডো জুড়ে বসে (tempo ১.০৭–১.৫৮)।
5. **শেলে হাত পড়েনি** — `studio.tsx` / `page-8.tsx` / `layout-11.tsx` / `globals-5.css` /
   `route-2.ts` / `index-3.ts` / `schema-3.ts` ব্রাউজার/Next.js-এর, রেন্ডারে লাগে না (README-র
   ফাইল-তালিকায় আছে)।

## ফাইল
`lib/ep/*.ts` (ইঞ্জিন, শুধু #2 প্যাচ) · `src/{film.ts,events.ts,worker.mjs,one.mjs,probe.ts}` ·
`tools/{vo_track.py,make_bed.py,mix.py,make_video.py}` · `assets/{meta.json,events.json,vo/*.mp3}` ·
`apaa-border.mp4` · `thumb.png` · `contact-sheet.jpg`
