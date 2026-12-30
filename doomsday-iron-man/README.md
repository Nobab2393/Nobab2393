# ডুমসডে: অন্ধকারের আয়রন ম্যান (EP 04) — ৯০ সেকেন্ড

টনি স্টার্ক মরেনি — ৯০ সেকেন্ডের মাল্টিভার্স টুইস্ট ফিল্ম। পুরোটা SVG +
Web Audio-তে রেন্ডার হয়, কোনো ভিডিও ফাইল নেই।

![preview](./preview.png)

## চালাও

```bash
npm install
npm run dev      # http://localhost:3000
# অথবা
npm run build && npm start
```

## কী আছে

| ফিচার | কীভাবে |
| --- | --- |
| ৯০ সেকেন্ড টাইমলাইন | `src/lib/projects.ts` — `ironManShots` / `ironManCues` / `ironManLines` |
| ক্যামেরা (smooth zoom + follow) | `StageFrame.tsx` → `camTransform()` |
| স্প্লিট-স্ক্রিন | `Panel.rect` + `clipPath` |
| চরিত্র | `Character.tsx` — cel-shaded, palette + ২-হাড়ের IK হাত |
| MASK OFF (২৬ s) | `Project.maskOffAt` → `pose.ts`-এ `maskAmt` |
| বাংলা VO | `audio.ts` — ব্রাউজার TTS, ক্যারেক্টার-ভিত্তিক pitch (ডুম ০.৫৫ … পিটার ১.৩৫) |
| SFX + মিউজিক | `audio.ts` — braam / boom / tick / heartbeat / siren … + mood bed |
| ক্যাপশন | `Stage.tsx` — `[[শব্দ]]` হলুদ highlight |
| HUD | ৬০ সেকেন্ডের detonation কাউন্টডাউন, hook banner, options overlay |
| লুপ | শেষে reactor-এ zoom → ফেড → আবার ০ s |

## ডিপ-লিংক ও শর্টকাট

- `?t=26` — ওই সেকেন্ডের ফ্রেমে পজ করে খুলবে (`/` রুটে)
- `/frame?t=26` — শুধু SVG ফ্রেম (`image/svg+xml` নয়, HTML-এ inline SVG) — থাম্বনেইল/QA-র জন্য
- `Space` = play/pause · `R` = রিস্টার্ট · `M` = মিউট

## কোড-ম্যাপ (আপনার spec-এর SECTION)

| SECTION | ফাইল |
| --- | --- |
| 1 — types / Kind / NAMES / নতুন prop | `src/lib/anim.ts` |
| 2 — প্রজেক্ট + শটলিস্ট + ক্যাপশন | `src/lib/projects.ts` |
| 3 — palette + arc reactor | `src/components/Character.tsx` (`PAL`, বুকে reactor) |
| 4 — নতুন prop | `src/components/Backgrounds.tsx` (`Prop` switch) |
| 5 — overlay লেখা | `src/components/Stage.tsx` (hook / options) |
| 6 — voice pitch | `src/lib/audio.ts` (`PITCH`) |

## ভয়েস নিয়ে নোট

Chrome ডেস্কটপে বাংলা TTS ভয়েস থাকলে (`bn-BD`) সেটাই ব্যবহার হয়, নাহলে
পিচ-ভিত্তিক ফর্ম্যান্ট **মারমার** বাজে (কথার ছন্দ + আলাদা ক্যারেক্টার-পিচ),
আর UI-তে জানিয়ে দেওয়া হয়। ক্যাপশন সবসময় চলে, তাই সাউন্ড অফ থাকলেও গল্প বোঝা যায়।

## নতুন এপিসোড যোগ করতে

`projects.ts`-এ আরেকটা `Project` বানিয়ে `page.tsx`-এ পাস করুন —
শট, cue, লাইন, sfx, mood, overlay একই স্কিমা।
