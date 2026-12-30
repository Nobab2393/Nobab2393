# «চেইন আটকে গেল» — ইন্টারভিউ (০:৪৯ · 1080×1920 · 60fps)

ব্যবহারকারীর আপলোড করা **নতুন ইঞ্জিন** (`story.ts` 666 লাইন + `rig` / `face` / `motion` / `world` /
`cast` / `audio` / `math`) **হুবহু চালিয়ে** হেডলেস রেন্ডার করা ভিডিও।

- ফিল্ম: [`chain-episode.mp4`](chain-episode.mp4) — 49.40 s, 1080×1920, **60 fps**, 23.6 MB
- থাম্বনেইল: [`thumb.png`](thumb.png)
- সোর্স ইঞ্জিন: [`lib/ep/`](lib/ep) · রেন্ডার টুল: [`tools/`](tools) · TTS takes: [`assets/vo/`](assets/vo)

## প্লট

ইন্টারভিউয়ের ৫ মিনিট আগে ওয়াশরুমে ঢুকে প্যান্ট পরে **চেইন টানতেই আটকে গেল** — টানা, ঝাঁকানো,
হাত ধোয়া বন্ধ, বন্ধু সাজিবের "ভাই আর কত টাইম?", এক টানে মুক্তি + চিৎকার, তারপর করিডোরে সারি,
শেষে ইন্টারভিউ বোর্ডে মি. করিমের প্রশ্ন: *"তোমার সবচেয়ে বড় চ্যালেঞ্জ কী?"* —
**"স্যার… আজ সকালে একটা ছিল।"** ফ্রিজ-কার্ড: *"কস্ট একদিকে, চেইন আর একদিকে।"*

## ইঞ্জিনে কী ছিল, কী বদলাতে হয়েছে

| ইঞ্জিনে (আপলোড) | রেন্ডারে (এখানে) |
|---|---|
| `FPS = 24`, `DUR = 49.4` | `FPS = 60` (শুধু কোয়ান্টাইজ লাইন), `DUR` অপরিবর্তিত |
| `audio.ts`-এ **সিন্থেসাইজড ফরম্যান্ট "কণ্ঠ"** (`vowel`/`cons` টোকেন, `VOICES.rafi/sajib/karim/vo`) — আসল কথা নয়, রোবোটিক বাবল | **১২টা লাইন আসল বাংলা TTS** দিয়ে (রাফি / সাজিব / মি. করিম / ন্যারেটর) — `vowel`/`cons` ইভেন্ট বাদ |
| ১২টা `LINES` (bn সাবটাইটেল) | একই ইভেন্টের ১০টা TTS টেক, কিছু টেক দুই লাইনে ভাগ (`split2`, সবচেয়ে শান্ত ৬০ ms উইন্ডোতে) |
| লাইন-উইন্ডো ১.১–৬.৩ s (বাবলের জন্য লেখা) | প্রতি লাইন নিজের লিপ-সিঙ্ক উইন্ডোয় বসানো — যেখানে জায়গা আছে **১.২৫×**, টাইট লাইনে বেশি |
| SFX/music/ambience = WebAudio | `tools/make_bed.py` — `events.json`-এর ২১৩টা নন-ভয়েস ইভেন্ট numpy পোর্ট, ৪টা অ্যাম্বিয়েন্স লেয়ার (fan/hum/crowd/street) গেইন-অটোমেশনে |

### VO টেম্পো (প্রতি লাইন)

| ক্লিপ | সময় | উইন্ডো | টেম্পো |
|---|---|---|---|
| hook (রাফি) | 1.25 | 6.25 | 1.60× |
| vo1 (ন্যারেটর) | 8.30 | 4.60 | 1.25× |
| vo2 (ন্যারেটর) | 14.00 | 4.20 | 1.51× |
| saj (সাজিব) | 19.45 | 1.10 | 1.59× |
| raf2 (রাফি) | 20.80 | 3.10 | 1.25× |
| vo3 (ন্যারেটর) | 24.20 | 1.90 | 2.10× |
| vo4 (ন্যারেটর) | 26.30 | 1.10 | 1.66× |
| vo5 (ন্যারেটর) | 29.50 | 0.90 | 1.25× |
| vo6 (ন্যারেটর) | 35.20 | 1.30 | 1.25× |
| kar (করিম) | 36.60 | 1.80 | 1.25× |
| raf3 (রাফি) | 40.40 | 1.60 | 1.30× |
| raf4 (রাফি) | 42.15 | 3.05 | 1.25× |

ইঞ্জিনের `scr` লাইন (চিৎকার, ২৭.৫৫) টেক্সটহীন — ওটা ইঞ্জিনের নিজের সিন্থ `scream` SFX-ই রাখা হয়েছে।

## পাইপলাইন

```bash
cd chain-episode
ln -sfn ../goat-scandal/node_modules node_modules       # একই @napi-rs/canvas + esbuild
npx esbuild src/film.ts --bundle --platform=node --format=esm \
  --external:@napi-rs/canvas --outfile=src/film.bundle.mjs
node src/film.bundle.mjs                                # buildAudio() → assets/events.json + assets/dur.json
python3 tools/vo_track.py                               # assets/vo/*.mp3 → build/vo.wav + timing.json
python3 tools/make_bed.py                               # events.json → build/bed.wav
python3 tools/mix.py                                    # VO ducking → build/mix.wav
python3 tools/make_video.py --out build/raw.mp4          # ২৯৬৪ ফ্রেম @60fps, ~৬.৫ মিনিট
ffmpeg -i build/raw.mp4 -i build/mix.wav -map 0:v:0 -map 1:a:0 \
  -c:v copy -c:a aac -b:a 192k -af volume=-1.5dB -movflags +faststart chain-episode.mp4
```

## অডিও

- VO: ১০টা টেক (৪ কণ্ঠ), প্রতি লাইনে −16 dB RMS normalize; এক টেক দুই লাইনে ভাগ করা
  `split2()` সবচেয়ে শান্ত ৬০ ms জায়গায় কাটে (ভয়েসের মাঝখানে নয়)।
- বেড: ২১৩টা ইভেন্ট (SFX ০.৯ / music ০.৪২ / voice ১.০ বাস গেইন, ইঞ্জিনের মতোই) → −24 dB RMS
  lift → `tanh` লিমিটার; VO-এর ২০ ms এনভেলপ দিয়ে বেড **−11 dB** পর্যন্ত ডাক হয়।
- ফাইনাল: mean −16.9 dB, peak **−2.0 dB**, শূন্য ক্লিপ, ৪৮ kHz stereo AAC 192k।
