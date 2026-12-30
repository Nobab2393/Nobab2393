# apaa-year-end — “২০২৬-এর সেরা মাফ চাওয়া”

**[⬇ Download the film — `apaa-year-end.mp4` (29.9 MB)](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/apaa-year-end/apaa-year-end.mp4)**

1080×1920 · **60 fps** · 39.73 s · 2 384 frames · H.264 High yuv420p CRF 21 (5.8 Mb/s) · AAC-LC 48 kHz stereo 192 kb/s

> **VO fix:** the first cut shipped with **no voice at all** — see [“Why the voices were silent”](#why-the-voices-were-silent).
> The picture is the same render; the audio was re-mixed, re-mastered and remuxed (`-c:v copy`).

| | |
|---|---|
| cast | শুভ (sunglasses, chain) and তুহিন (beanie, round glasses) in a rainy year-end café |
| script | 15 cues, 39.6 s of authored script time, warped to the 13 real voice takes by the engine’s own `timeline.rebuild()` |
| story | a soft apology for the year → a sad speech → “write your pain on a paper, fold it four times” → the twist: `…নিজের` ▮BEEP▮ `ভেতর ঢোকায় নেন!` → `আমার তাতে` ▮BEEP▮ `যায় আসে না!` → punchline |
| punchline | **যাকে পাঠানো দরকার—তারে ট্যাগ মাইরা দৌড় দেন তো!** |

## The bleeped beats

| # | video time | word | on screen | audio |
|---|---|---|---|---|
| beep1 | 30.32 – 30.92 s | **পুটকি** | `পু***ি` (yellow, under the `BEEP!` burst) | 1 kHz censor tone, 0.6 s |
| beep2 | 34.37 – 34.97 s | **বাল** | `বা*` | 1 kHz censor tone, 0.6 s |

The engine ships these two cues as `display: "*****"` with an empty `text`, and `overlay.ts` skips the
subtitle line for any cue with `beep: true` — so the words never appeared anywhere. They are now set to
the real words and the subtitle line is drawn during beep cues (`cue.text` non-empty).

Under `beep2` an `আলটাও` balloon is being popped and the paper is still in hand, so the on-screen
`BEEP!` burst (W 0.73, H 0.30) and the yellow word at the subtitle baseline carry the joke.

## Script time → video time

The choreography is authored in script time; `rebuild(CUES, durs, DURATION)` stretches every slot to the
true voice length, so everything after the first long take slides. Beeps are **not** at 29.1 / 33.5 s in
the film — those are script seconds:

| cue | script | video | cue | script | video |
|---|---|---|---|---|---|
| a1 | 0.90 | 0.90 | c2 | 23.40 | 24.05 |
| a2 | 4.00 | 4.57 | c3 | 26.00 | 26.90 |
| b1 | 8.70 | 8.71 | c4 | 28.50 | 29.75 |
| b2 | 11.90 | 13.21 | **beep1** | 29.10 | **30.32** |
| b3 | 16.60 | 17.61 | c5 | 29.75 | 30.97 |
| c1 | 22.00 | 22.95 | d1 | 32.70 | 33.62 |
| **beep2** | 33.50 | **34.37** | d2 | 34.10 | 34.97 |
| d3 | 35.40 | 36.07 | | | |

## What was in the upload, and what was missing

20 files: a **three.js toon engine** (`src/ep/`), not the 2D canvas engine used for the earlier episodes.
Nothing that could produce a video came with it:

| missing | what I did |
|---|---|
| **no entry host** — the engine renders into a `<canvas>` inside a Next.js player | `src/film.ts` + `src/shim.ts`: fake `document` / `window` / `performance` / `rAF` over `@napi-rs/canvas`, one `renderFrameAt(t)` that drives the engine’s own `Director` |
| **no GL** — no browser, no `libGL`/`libEGL`/chromium in the sandbox | `@kmamal/gl@10.0.0-16` + `@kmamal/gl-linux-x64` (prebuilt SwiftShader/ANGLE WebGL 1); `three@0.162` because r163+ needs WebGL 2 |
| **no voice files** — `/api/tts` is a route, not audio | 13 takes generated (bn, 3 characters), the sheet’s `style`/`rate` honoured, then the engine’s own `trimSilence` + `wsola` + `STYLE` reused to fit them |
| **no audio renderer** — `AudioEngine` is Web Audio, no browser | `web-audio-engine` `OfflineAudioContext` runs the engine’s real graph (gain, biquad, buffer sources, convolver, waveshaper) in 1.2 s |
| **no music/SFX dump** — the engine synthesises them | nothing needed: `engine.play(0, director.sfx)` schedules all 79 events (rain, café hush, riser, paper, pop, two censor tones, end sting) |
| **no font** — `overlay.ts` measures Noto Sans Bengali | `stickman-studio/fonts/NotoSansBengali-VF.ttf` registered with `@napi-rs/canvas` |
| **no encoder** | `src/worker.mjs` (frame server over stdio) → `tools/make_video.py` → x264 |

## Audio

| | |
|---|---|
| voices | 13 takes → `trimSilence` → `wsola(x, STYLE.p/STYLE.r)` → `AudioBuffer` on `engine.proc` → engine's own `voice()` chain (highpass 90 Hz, waveshaper + lowshelf +7 dB + peaking +4 dB for gravel, reverb send 0.12 / 0.35) |
| bed / sfx | the engine's own synthesised music, rain, risers, paper, pops and two 1 kHz censor tones (79 events) |
| style makeup | soft/sad ×2.8, gravel/punch ×1.0 — the browser leans on `DynamicsCompressor` to even these out; offline it is a no-op, and the raw spread was −14 dB (a1 → c2). Applied when the take is uploaded, **not** on the engine's buses |
| beep gain | `P(29.1,"beep",3.0,0.6)` / `P(33.5,"beep",3.0,0.6)` — the engine's `beep` case is a 0.3×v sine, so v=1 put the tone ~15 dB under the local bed |
| master | `tools/master.py`: +5 dB makeup → 5 ms look-ahead peak limiter → **peak −1.20 dBFS, RMS −13.15 dBFS** (max gain reduction 5.0 dB) |

Measured on the delivered mp4: speech band (300–3000 Hz) sits **+22 dB** above the instrumental gaps
(a1 +41.7 dB, b2 +40.8 dB, d3 +43.9 dB vs +19.5 dB in the 7.5–8.5 s gap), and each censor tone is
**+18 dB** in its own 1 kHz band over the surrounding bed.

### Why the voices were silent

`AudioEngine.voice()` reads the *processed* take from `this.proc` and falls back to a babble synth when
it is empty. The offline mixer had filled `engine.proc` with the raw **`Float32Array`** wsola output
instead of `AudioBuffer`s, so `buf` was truthy, `createBufferSource().buffer = Float32Array` silently
played nothing, and the babble fallback never fired — 40 s of music and SFX with no speech.
Fixed in `src/audiomix.ts`: the wsola output is uploaded with `ctx.createBuffer` + `copyToChannel`
and that map is handed to `engine.proc` (and `engine.buffers`).

## Render

| | |
|---|---|
| frames | 2 384 @ 60 fps (`DUR` = 39.7356 s from `mix.json`) |
| speed | **0.70 – 0.79 fps** (≈1.3 s/frame), 1080×1920, PCF shadows, MSAA, `preserveDrawingBuffer` |
| wall time | ≈53 min on 2 vCPU |
| cost split | MSAA off → 872 ms, shadows off → 699 ms, both off → 464 ms |
| output | 29.9 MB, 5.8 Mb/s (video stream is the same one rendered before the audio fix) |

`AA=0 SHADOW=0` (or `SHADOW=basic`) env switches exist for drafts.

## Engine patches (nothing else in `src/ep/` was touched)

| file | change | why |
|---|---|---|
| `audio.ts` | `export` on `trimSilence`, `wsola`, `STYLE` | the headless mixer re-fits the TTS takes exactly like the browser does |
| `episode.ts` | `beep1` / `beep2`: real `text`, `display` `পু***ি` / `বা*`, `lip` and `keys` | the two censored words |
| `overlay.ts` | `if (cue && (!cue.beep || cue.text))` | draw the subtitle line on beep cues so the censored word is visible |
| `episode.ts` | beep SFX volume `1 → 3` | the tone was 15 dB under the bed |
| `film.ts` (new) | reads `build/mix.json`, calls `rebuild(...)` before frame 0 | picture and voice share one warped clock |

Cosmetic-only: three warns `Image in DataTexture is too big (256×340)` / `(512×220)` for the wall calendar
and the neon sign, because three’s WebGL1 path can’t resize in Node. Both textures still upload and draw.

## Pipeline

```
src/audiomix.ts → audiomix.mjs   13 takes → trim/wsola → rebuild() → build/mix.raw + build/mix.json
tools/master.py                  mono fold + tanh limiter + normalise → assets/mix.wav (peak −1.20 dBFS, RMS −14.1 dB)
src/film.ts → film.bundle.mjs    GL context, world, cast, director, overlay, RGBA out
src/worker.mjs                   stdin times → stdout [u32 len][RGBA 1080×1920]
tools/make_video.py              worker → x264 60 fps → mp4, muxes the mix
node src/one.mjs 3 30.6           stills to /tmp
```

```bash
npm install
npx esbuild src/audiomix.ts --bundle --format=esm --platform=node \
  --external:@napi-rs/canvas --external:web-audio-engine --outfile=src/audiomix.mjs
node src/audiomix.mjs && python3 tools/master.py
npx esbuild src/film.ts --bundle --format=esm --platform=node \
  --external:@napi-rs/canvas --external:@kmamal/gl --outfile=src/film.bundle.mjs
python3 tools/make_video.py --out build/raw.mp4 --audio assets/mix.wav
```

## Files

| | |
|---|---|
| `apaa-year-end.mp4` | the film (29.9 MB) |
| `thumb.png` | beep1 frame, 540×960 |
| [`contact-sheet.jpg`](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/apaa-year-end/contact-sheet.jpg) | 8 frames — 1, 8, 15, 21, 26, 30.6, 34.65, 37.6 s |
| `preview/01…05.jpg` | first-pass stills from the pre-mix build |
| `assets/vo/*.mp3` | the 13 takes (a1–a2 soft, b1–b3 sad, c1–c5/d1–d3 gravel, d3 punch) |
| `assets/mix.wav` | final 40.94 s mix (48 kHz stereo, peak −1.20 dBFS, RMS −13.15 dBFS) |

Upload → `src/ep/` map: `engine-3`→`engine.ts`, `episode-3`→`episode.ts`, `character-2`→`character.ts`,
`world-7`→`world.ts`, `motion-5`→`motion.ts`, `toon.ts`, `overlay.ts`, `face-8`→`face.ts`, `math-5`→`math.ts`,
`audio-11`→`audio.ts`, `timeline-5`→`timeline.ts`, `episodeStore.ts`, `schema-7`→`schema.ts`.
`route-14/15`, `page-10`, `layout-13`, `globals-3.css`, `index-3`, `Studio-7` are the Next.js player shell and
are not used by the headless render.
