# apaa-year-end-2d — the 2D-canvas year-end film

Second cut of the year-end episode, built from the **2D canvas engine** upload (not the three.js one in
`../apaa-year-end/`). Everything here was rendered headless in Node: Skia (`@napi-rs/canvas`) draws the
frames out of the engine's own `Story` class, `web-audio-engine` runs the engine's own `renderMix()` offline.

**Download:** [`apaa-year-end-2d.mp4`](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/apaa-year-end-2d/apaa-year-end-2d.mp4)

| | |
|---|---|
| duration | **42.00 s** |
| frame | 1080 × 1920 (9:16), **60 fps**, 2520 frames |
| video | h264 High, yuv420p, 7.7 Mb/s |
| audio | AAC-LC 48 kHz stereo 192 kb/s, peak −1.0 dBFS, RMS −16.7 dB |
| size | 41.5 MB |

Also in this folder: `thumb.png`, `contact-sheet.jpg`, `audio-track.mp3` (full mix),
`vo-sample.mp3` (7.5–15.0 s), `beep-sample.mp3` (28.4–29.9 s), `assets/mix.wav` (master),
`assets/vo-fitted/*.wav` (the eight voice takes, fitted).

## How it is built

```
src/ep/          the engine, exactly as uploaded (only renamed to the un-suffixed imports it uses)
  plan.ts        T cue table, CLIPS (8 voice clips), BEEPS, BEAT = 60/140
  story.ts       class Story: core(), cameraAt(), render(ctx,t,S), subtitles(), audioPlan()
  draw.ts face.ts rig.ts pose.ts world.ts math.ts lipsync.ts audio.ts stage.ts
src/film.ts      headless host: 1080×1920 canvas -> story.render(ctx, t, 1) per frame
src/mix.ts       loads build/vo/*.f32, calls renderMix(voices, story.audioPlan())
src/bed.ts       same graph with voices muted (for stem mixing)
src/render.mjs   streams raw RGBA frames to ffmpeg
tools/fit_vo.py  trims each TTS take and atempo-fits it to its voice-meta duration
tools/master.py  stems -> voice/bed balance + duck + look-ahead limiter -> 48 kHz master
tools/make_video.sh  the whole render + mux in one pass
```

Because `renderMix()` fetches `/voice/<key>.wav` in the browser version, the node host feeds the decoded
takes in as `AudioBuffer`s instead (`loadVoices()` is bypassed, `renderMix()` is used unchanged).

## Timeline (video seconds)

| t | cue |
|---|---|
| 0.60 | **v1** — "দেখতে দেখতে ২০২৬ সালটাও শেষের পথে…" (6.37 s) |
| 7.50 | **v2a** — "এই পুরো একটা বছরে… কারো মন ভেঙে থাকি" (7.58 s) |
| 15.60 | **v2b** — "তবে বছর শেষে মন থেকে…" (3.90 s) |
| 19.00 | lightning / power cut, door blown ajar |
| 20.50 | twist — cry close-up, manga shock lines |
| 21.00 | shades drop, **21.25 phonk** (purple neon, beat hits) |
| 21.70 | **v3a** — "একটা কাগজ নেন… চার ভাঁজ করে নিজের" (7.12 s) |
| 28.90 | **BEEP 1** — censor bar + 1 kHz tone, sub `নিজের **পুটকির**` |
| 29.50 | **v3b** — "ভেতর ঢোকায় নেন!" (1.33 s) |
| 31.95 | **v4a** — "আমার তাতে" (0.83 s) |
| 32.80 | **BEEP 2** — censor bar + 1 kHz tone, sub `আমার তাতে **বালটাও**` |
| 33.35 | **v4b** — "যায় আসে না!" (0.94 s) |
| 34.65 | **v4c** — "যাকে পাঠানো দরকার—তার/ট্যাগ মাইরা দৌড় দেন তো!" (3.14 s) |
| 37.95 | run for the door |
| 39.30 | door slam |
| 39.7 | end card — *Tag that fake emotional friend!* |

## What was missing / what I changed

1. **No app, no renderer.** The upload is a Next.js studio (browser). I renamed the batch files to the
   un-suffixed modules the imports expect (`lipsync-3 → lipsync`, `rig-9 → rig`, `draw-3 → draw`,
   `world-8 → world`, `math-6 → math`, `audio-12 → audio`, `face-9 → face`, `story-6 → story`) and put
   `voice-meta.json` where `plan.ts` reads it (`src/../voice-meta.json`), then wrote a node host.
2. **Font.** The engine asks for `Hind Siliguri`; the box only has Noto Sans Bengali. I registered
   `NotoSansBengali-VF.ttf` under `Hind Siliguri`, `Noto Sans Bengali` and `Nirmala UI`, so every Bengali
   caption and the `BEEP!` bar render with the real font.
3. **Censor words are spoken now.** The upload had placeholders in both the captions
   (`নিজের ▮▮▮▮▮ (BEEP)`, `আমার তাতে ▮▮▮▮▮ (BEEP)` — `▮` is also tofu in Noto) *and* no voice for the two
   words: the beep windows were a bare 1 kHz tone. Added two voice-45 takes (`bx1` = পুটকির, `bx2` =
   বালটাও cut out of a carrier sentence) fitted into the free air before/inside the beep windows —
   bx1 0.67 s from 28.83 (atempo 1.60), bx2 0.54 s from 32.79 (atempo 1.52) — and dropped the censor
   tone from 0.30 to 0.12 so the word is intelligible under the bleep. Captions now read
   `নিজের **পুটকির**` / `আমার তাতে **বালটাও**`, the `BEEP!` bar still sits on the mouth, and the sentence
   continues in the next clip (`ভেতর ঢোকায় নেন!` / `যায় আসে না!`).
4. **The censor beeps were silent.** `audio.ts` wrote `setValueAtTime → linearRamp → setValueAtTime → linearRamp`;
   in `web-audio-engine` a second `setValueAtTime` kills that param's automation, so both 1 kHz tones
   rendered as silence (peak −22 dB, no tone at all). Replaced the middle `setValueAtTime(0.3, …)` with an
   equal-valued `linearRampToValueAtTime(0.3, …)` — same audible shape, and the beeps now hit 1 kHz at
   −12.7 / −13.5 dB. Verified by Goertzel at 1 kHz on the raw mix.
5. **Voices.** The batch had `voice-meta.json` (the eight durations the picture is cut to) but no audio.
   Generated all eight takes with voice 45, trimmed the TTS silence and `atempo`-fitted each one to its
   meta duration (ratios 0.84–1.21, pitch preserved), so the authored lip-sync and cuts land exactly.
6. **Neon sign** across the street read `চা ☕` → the emoji is not in the font (tofu box in every frame);
   changed to `চা`.
7. **Mix.** `renderMix()`'s compressor is a no-op and the raw graph peaked at +3 dBFS. Rendered twice
   (with voices / bed only), took the difference as the voice stem, set voice to −16 dB RMS, bed to −22 with
   −5.2 dB ducking under speech, then a 4 ms look-ahead limiter at −1 dBFS and 48 kHz soxr resample.
8. **Encoder.** First pass (`-preset medium -movflags +faststart`) was OOM-killed on this 4 GB / 2-core box
   mid-mux; the shipped file is `-preset veryfast -crf 18 -threads 2` + a second `-c copy` faststart remux.

## Checks

* 2520 frames, picture 42.00 s, audio 42.50 s trimmed to 42.00.
* speech band (300–3400 Hz) per clip 37.0–46.2 dB vs 24.8 dB in the gap before the phonk cut — the voice
  is clearly on top of the bed everywhere.
* beeps: dominant 1000 Hz at 28.95–29.35 and 32.85–33.25; censor bars visible on the mouth for the same
  0.5 s.
* caption frames re-read at 29.2 s and 33.1 s: `নিজের পুটকির` / `আমার তাতে বালটাও` render in full (no tofu).
