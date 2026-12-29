# apaa-border v2 — “বর্ডার কামব্যাক বনাম ব্যান্ডেজ লীগ”

Second cut of the apaa-border episode, rebuilt from the **newer engine generation** in this
upload batch (`director` / `episode` / `scenelib` + per-scene modules) instead of the
`engine`/`timeline`/`world` set the first cut was made from.

**Download:** https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/apaa-border-v2/apaa-border-v2.mp4

| | |
|---|---|
| file | `apaa-border-v2.mp4` — 27.86 MB, 44.00 s |
| video | 1080×1920 (9:16), h264 High, 60 fps, 4860 kb/s, yuv420p |
| audio | AAC-LC 192 kb/s, 48 kHz stereo |
| levels | peak −1.20 dBFS, programme RMS −15.12 dBFS |
| frames | 2 640 rendered at ~7.9 fps |
| engine | `lib/ep/` = the 20 files from this batch, 21 modules, 5 920 lines |
| voices | host = `voice-92` (12 lines, L9 is the worker) |

## Cuts

| t | shot | what happens |
|---|---|---|
| 0.00–9.00 | studio | cold open, title chip, lower third, neon `LIVE`, swinging bulb; lightning at **6.45** |
| 9.00–14.10 | field | welcome banner, worker walks in “proud”, crowd arrives with bricks & bamboo; brick **12.27**, thump **12.50**, bonk **14.08** |
| 14.10–15.40 | studio | 1.3 s reaction beat off the bonk (wince → disappointed) |
| 15.40–20.00 | icu | “ট্রমা সেন্টার • ICU”, ECG 0.78 s period, plastered worker, nurse |
| 20.00–23.30 | studio | “সবচেয়ে ট্র্যাজিক ডার্ক কমেডি” mime |
| 23.30–34.30 | split | আপা buys ilish at নিউমার্কেট / worker selfies in ব্যান্ডেজ ওয়ার্ড; chai sips **27.2** |
| 34.30–44.00 | closeup | punch-in 1.18→1.95×, end card from **40.80**, rimshot **42.30** |

## Lines (12)

| # | t | spk | tempo | text |
|---|---|---|---|---|
| L1 | 0.80–3.40 | host | 1.05 | সবাই বলল আপা নাকি বর্ডারে চলে আসছে! |
| L2 | 3.60–8.60 | host | 1.40 | খবর পাওয়া মাত্রই ফেসবুকের অনলাইন বিপ্লবীদের গায়ে হঠাৎ বিদ্যুৎ চমকালো—এবার হবে কামব্যাক! |
| L3 | 9.00–11.40 | host | 1.29 | মাঠে নেমে ফুল দিয়ে স্বাগত জানাতে গিয়ে দেখে— |
| L4 | 11.50–14.00 | host | 1.65 | জনগণ ফুলের বদলে ইট আর বাঁশ হাতে আগেই দাঁড়িয়ে আছে! |
| L5 | 15.50–19.70 | host | 1.26 | ব্যস, কামব্যাকের স্বপ্ন এক নিমেষেই সোজা ট্রমা সেন্টারের আইসিইউ! |
| L6 | 20.10–22.40 | host | 1.05 | সবচেয়ে ট্র্যাজিক ডার্ক কমেডি কী জানেন? |
| L7 | 23.40–27.60 | host | 1.28 | আপা ওপারে নিউমার্কেটে ইলিশ মাছ কিনে শান্তিতে কড়কড়ে দুধ-চা খাচ্ছে, |
| L8 | 27.80–32.00 | host | 1.51 | আর এপারে কর্মীরা ভাঙা হাড়ে প্লাস্টার বাঁধতে বাঁধতে এখনো ফেসবুকে ক্যাপশন দিচ্ছে— |
| L9 | 32.20–34.10 | worker | 1.20 | নেত্রী কিন্তু প্রায় চলেই এসেছে! |
| L10 | 34.60–36.40 | host | 1.40 | রাজনীতিতে একটা জিনিসই অমর— |
| L11 | 36.50–38.80 | host | 1.52 | নেতা থাকে নিরাপদে, কর্মীর কপালে মলম; |
| L12 | 39.00–42.20 | host | 1.21 | তাও কিছু মানুষের অন্ধ গোলামির নেশা কোনোদিন কাটে না! |

Speech occupies 35.8 s of the 44 s; every take is tempo-fitted into its own line window
(clamp 1.05–1.80×), then loudness-matched to −16 dBFS RMS before being laid on the bed.

## Audio design

* **97 SFX events, 18 kinds**, straight from `buildSfx(rt)`: step ×38 (38 footsteps across field,
  ICU and split), key ×21 (typing), pop ×6, beep ×6 (ECG), thud ×5, revbeep ×4, ding/slurp ×3,
  slap ×2, and one each of sting, thunder, brake, tap, boing, slapfish, cash, notify, rimshot.
* **118 music notes** — `AudioEngine.music()` re-created in numpy: 104 bpm, 8-note saw bass,
  off-beat hats, triangle stab every 4 beats, kick every other 4; `hot()` lifts the level ×1.5
  over the studio opener, ×1.9 on the lightning, ×1.3 through the closeup.
* **Room tone** from `AudioEngine.bed()`: band-passed noise per shot (studio 5 kHz, ICU 4.5 kHz,
  field 900 Hz, split 500 Hz with a 0.6 Hz wobble) plus the 62 Hz fan hum, music bus ×0.8,
  master ×0.9, voice-over ducking −0.72 under speech.

## Pipeline

```
src/film.ts     esbuild → film.bundle.mjs   (runtime + fonts + text guard)
src/probe.ts    → duration, 12 lines, 7 shots, 11 cues, events
src/events.ts   → assets/events.json        (97 SFX from the engine)
tools/vo_track.py  12 TTS takes → build/vo.wav  (tempo-fit into the line windows)
tools/make_bed.py  events.json + music + room tone → build/bed.wav
tools/mix.py       vo.wav + bed.wav → build/mix.wav (ducking, −1.2 dBFS peak)
tools/make_video.py  frame server → raw RGBA → x264 → mp4 with the mix
```

`node src/one.mjs 6.6 24 41` dumps single frames to `/tmp/v2-*.png` for stills QA.

## What the engine gave, and what had to be added

The upload is a **render library**, not a film: it draws and mixes, but it has no renderer host,
no fonts, no voice and no encoder. Everything below the line `lib/ep/` is untouched engine code
except the three patches listed.

**Missing from the upload, supplied here**

1. **No entry point.** `director.renderFrame(ctx, rt, t, pw, ph)` is canvas-agnostic; `src/film.ts`
   wires it to `@napi-rs/canvas`, builds the runtime once and exposes raw RGBA frames.
2. **No font.** `FONT` asks for “Noto Sans Bengali / Hind Siliguri / Nirmala UI”; every alias is
   registered against `stickman-studio/fonts/NotoSansBengali-VF.ttf`.
3. **No emoji font** in the sandbox. `☕ 🩹 🔥 💀 👇 🙏 👍 ❤` are stripped from every text call —
   otherwise they render as tofu boxes (visible in the first test frames). `● ★ → • ☕` *do* have
   outlines on DejaVu, so DejaVu Bold is registered as the second family in the fallback list.
4. **No voice track.** `AudioEngine.speak()` uses `speechSynthesis`, which does not exist here, so
   the 12 lines were generated as TTS takes and tempo-fitted instead.
5. **No music/SFX dump.** `buildSfx()` is exported and was dumped directly; `music()` and `bed()`
   are private Web Audio methods, so they were re-created in `tools/make_bed.py` from the same
   constants (documented above), and `slug`/duration are read from `DEFAULT_EPISODE`.

**Changes made to engine code (3, all cosmetic)**

* `lib/ep/director.ts` — `drawScene()` now passes `shot` into the scene `env` (+1 line).
* `lib/ep/scenelib.ts` — `Env` gains the optional `shot?: string` field (+1 line).
* `lib/ep/scenes/studio.ts` — the “ডার্ক কমেডি ডেস্ক” lower third is hidden on the `closeup` shot:
  the 1.95× punch-in drops it past y=1920, so for ~6 s it was half-sliding off the bottom edge.
  Everything else in the studio is unchanged.

Plus two render-side fixes that live in `src/film.ts` rather than in the engine:

* word advances get **+5 px** when the measured string ends in a space — with a 13 px outline the
  real space (~16 px) was almost fully eaten and words read as one (“কিছুমানুষের”);
* the emoji strip described above.

**Not changed although arguably wrong:** the neon `● LIVE` sign is drawn with `strokeText`, so the
bullet is an outlined ring rather than a filled dot; and the 1.3 s beat at 14.10 s is room tone
only (−24.6 dBFS) — both read as intentional and are left as the engine wrote them.

## File map

| upload | here | upload | here |
|---|---|---|---|
| `math-4.ts` | `lib/ep/math.ts` | `scenelib.ts` | `lib/ep/scenelib.ts` |
| `draw-2.ts` | `lib/ep/draw.ts` | `studio-2.ts` | `lib/ep/scenes/studio.ts` |
| `lipsync-2.ts` | `lib/ep/lipsync.ts` | `field.ts` | `lib/ep/scenes/field.ts` |
| `face-7.ts` | `lib/ep/face.ts` | `icu.ts` | `lib/ep/scenes/icu.ts` |
| `designs.ts` | `lib/ep/designs.ts` | `split-2.ts` | `lib/ep/scenes/split.ts` |
| `props-2.ts` | `lib/ep/props.ts` | `director.ts` | `lib/ep/director.ts` |
| `rig-8.ts` | `lib/ep/rig.ts` | `audio-10.ts` | `lib/ep/audio.ts` |
| `locomotion.ts` | `lib/ep/locomotion.ts` | `episode-2.ts` | `lib/ep/episode.ts` |
| `acting.ts` | `lib/ep/acting.ts` | `story-5.ts` | `lib/ep/story.ts` |
| `gestures.ts` | `lib/ep/gestures.ts` | `movetest.ts`, `sheet-5.ts` | `lib/ep/movetest.ts`, `lib/ep/sheet.ts` (QA panels, not used in the film) |

`assets/vo/l1…l12.mp3` are the takes; `assets/vo/timing.json` is where each one landed.
