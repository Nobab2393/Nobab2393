# apaa-year-end — “২০২৬-এর সেরা মাফ চাওয়া”

**[⬇ Download the film — `apaa-year-end-v4.mp4`](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/apaa-year-end/apaa-year-end-v4.mp4)**

1080×1920 · **60 fps** · 38.28 s · 2 297 frames · H.264 High yuv420p CRF 21 · AAC-LC 48 kHz stereo 192 kb/s

> **v4:** the whole film is now one speaker — **voice 45** for all 15 lines — and the script is the final cut:
> `নিজের` ▮পুটকির▮ `ভেতর ঢোকায় নেন!` … `আমার তাতে` ▮বালটাও▮ `যায় আসে না!`
> Fast checks: **[`beep-sample.mp3`](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/apaa-year-end/beep-sample.mp3)** (27.4–34.9 s, both bleeps),
> **[`vo-sample.mp3`](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/apaa-year-end/vo-sample.mp3)** (8 s of b1/b2 dialogue),
> **[`audio-track.mp3`](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/apaa-year-end/audio-track.mp3)** (full mix).

| | |
|---|---|
| cast | শুভ (sunglasses, chain) and তুহিন (beanie, round glasses) in a rainy year-end café |
| script | 15 cues, 39.6 s of authored script time, warped to the 15 real voice takes by the engine’s own `timeline.rebuild()` |
| voice | **one speaker for the whole film** — voice 45 on every line, incl. the two censored words |
| story | a soft apology for the year → a sad speech → “write your pain on a paper, fold it four times” → the twist: `…নিজের` ▮BEEP▮ `ভেতর ঢোকায় নেন!` → `আমার তাতে` ▮BEEP▮ `যায় আসে না!` → punchline |
| punchline | **যাকে পাঠানো দরকার—তারে ট্যাগ মাইরা দৌড় দেন তো!** |

## The bleeped beats

| # | video time | word | on screen | audio |
|---|---|---|---|---|
| beep1 | 28.63 – 29.25 s | **পুটকির** | `পু***ির` (yellow, under the `BEEP!` burst) | spoken, 1 kHz tone over the first 0.45 s — the tail slips out |
| beep2 | 33.00 – 33.57 s | **বালটাও** | `বা***ো` | spoken, 1 kHz tone over the first 0.45 s |

Full lines: **নিজের পুটকির ভেতর ঢোকায় নেন!** and **আমার তাতে বালটাও যায় আসে না!**

The engine ships these two cues as `display: "*****"` with an empty `text`, skips their voice
(`if (c.beep) continue` in `AudioEngine.play`) and skips their subtitle line. All three are now undone:
the words are set, a take is spoken under the tone, and the masked subtitle is drawn.

Under `beep2` an `আলটাও` balloon is being popped and the paper is still in hand, so the on-screen
`BEEP!` burst (W 0.73, H 0.30) and the yellow word at the subtitle baseline carry the joke.

## Script time → video time

The choreography is authored in script time; `rebuild(CUES, durs, DURATION)` stretches every slot to the
true voice length, so everything after the first long take slides. Beeps are **not** at 29.1 / 33.5 s in
the film — those are script seconds:

| cue | script | video | cue | script | video |
|---|---|---|---|---|---|
| a1 | 0.90 | 0.90 | c3 | 26.00 | 25.30 |
| a2 | 4.00 | 4.17 | c4 | 28.50 | 28.01 |
| b1 | 8.70 | 8.16 | **beep1** | 29.10 | **28.63** |
| b2 | 11.90 | 12.14 | c5 | 29.75 | 29.30 |
| b3 | 16.60 | 16.38 | d1 | 32.70 | 32.15 |
| c1 | 22.00 | 21.32 | **beep2** | 33.50 | **33.00** |
| c2 | 23.40 | 22.40 | d2 | 34.10 | 33.57 |
| — | — | — | d3 | 35.40 | 34.63 |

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
| voices | 15 takes, all voice 45 → `trimSilence` → `wsola(x, STYLE.p/STYLE.r)` → `AudioBuffer` on `engine.proc` → engine's own `voice()` chain (highpass 90 Hz, waveshaper + lowshelf +7 dB + peaking +4 dB for gravel, reverb send 0.12 / 0.35) |
| stems | `STEM=voice` and `STEM=music` render the same graph twice (float32, un-normalised) so the two can be balanced in numpy |
| bed / sfx | the engine's own synthesised music, rain, risers, paper, pops and two 1 kHz censor tones (79 events) |
| style makeup | soft/sad ×2.8, gravel/punch ×1.0 — the browser leans on `DynamicsCompressor` to even these out; offline it is a no-op, and the raw spread was −14 dB (a1 → c2). Applied when the take is uploaded, **not** on the engine's buses |
| beep gain | `P(29.1,"beep",6.0,0.6)` / `P(33.5,"beep",6.0,0.6)` — the engine's `beep` case is a 0.3×v sine; at v=1 the tone sat ~15 dB under the local bed |
| mix | `tools/mixer.py`: voice normalised to **−16 dBFS RMS**, bed placed **−14 dB** under it and ducked a further **−6 dB** while speaking (10 ms / 300 ms), summed |
| master | look-ahead peak limiter in the same pass → **peak −1.00 dBFS, RMS −17.0 dBFS** |

Measured on the stems before summing: the voice sits **+15…+20 dB** over the bed in every dialogue slot
(a1 +18.9, b2 +19.4, c2 +15.5, d3 +14.0), and ducking adds 6 dB more. Each censor tone is **+23 dB** in its
own 1 kHz band over the surrounding bed.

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
| speed | **0.70 – 0.80 fps** (≈1.3 s/frame), 1080×1920, PCF shadows, MSAA, `preserveDrawingBuffer` |
| wall time | ≈50 min on 2 vCPU |
| cost split | MSAA off → 872 ms, shadows off → 699 ms, both off → 464 ms |
| output | 29.8 MB, 5.8 Mb/s |

`AA=0 SHADOW=0` (or `SHADOW=basic`) env switches exist for drafts.

## Engine patches (nothing else in `src/ep/` was touched)

| file | change | why |
|---|---|---|
| `audio.ts` | `export` on `trimSilence`, `wsola`, `STYLE` | the headless mixer re-fits the TTS takes exactly like the browser does |
| `episode.ts` | `beep1` / `beep2`: real `text`, `display` `পু***ি` / `বা*`, `lip` and `keys` | the two censored words |
| `overlay.ts` | `if (cue && (!cue.beep || cue.text))`; subtitle size `H*0.043 → H*0.034` | show the censored word on beep cues; smaller subtitles |
| `episode.ts` | beep1 = পুটকির, beep2 = বালটাও, d2 = যায় আসে না | the two censored lines, as written |
| `audio.ts` | `if (c.beep && !this.proc.get(c.id)) continue` | a censored word that has a take still speaks |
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
STEM=voice node src/audiomix.mjs && STEM=music node src/audiomix.mjs && python3 tools/mixer.py
npx esbuild src/film.ts --bundle --format=esm --platform=node \
  --external:@napi-rs/canvas --external:@kmamal/gl --outfile=src/film.bundle.mjs
python3 tools/make_video.py --out build/raw.mp4 --audio assets/mix.wav
```

## Files

| | |
|---|---|
| `apaa-year-end-v4.mp4` | the film |
| `thumb.png` | beep1 frame, 540×960 |
| [`contact-sheet.jpg`](https://github.com/Nobab2393/Nobab2393/raw/arena/a8050fad-nobab2393/apaa-year-end/contact-sheet.jpg) | 8 frames — 1, 8, 15, 21, 26, 30.6, 34.65, 37.6 s |
| `preview/01…05.jpg` | first-pass stills from the pre-mix build |
| `audio-track.mp3` / `vo-sample.mp3` / `beep-sample.mp3` | the finished audio alone, for a fast voice check |
| `assets/vo/*.mp3` | the 13 takes (a1–a2 soft, b1–b3 sad, c1–c5/d1–d3 gravel, d3 punch) |
| `assets/mix.wav` | final 40.94 s mix (48 kHz stereo, peak −1.20 dBFS, RMS −13.15 dBFS) |

Upload → `src/ep/` map: `engine-3`→`engine.ts`, `episode-3`→`episode.ts`, `character-2`→`character.ts`,
`world-7`→`world.ts`, `motion-5`→`motion.ts`, `toon.ts`, `overlay.ts`, `face-8`→`face.ts`, `math-5`→`math.ts`,
`audio-11`→`audio.ts`, `timeline-5`→`timeline.ts`, `episodeStore.ts`, `schema-7`→`schema.ts`.
`route-14/15`, `page-10`, `layout-13`, `globals-3.css`, `index-3`, `Studio-7` are the Next.js player shell and
are not used by the headless render.
