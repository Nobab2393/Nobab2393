# apaa-year-end — “২০২৬-এর সেরা মাফ চাওয়া”

**Status: render path proven, film not delivered yet.** Preview stills are in `preview/`.

The 20 files in this batch are a **three.js toon engine** (WebGL), not the 2D canvas engine the
earlier episodes used, so the first job was proving the whole thing can render without a browser.

## What was blocking, and how it was solved

| problem | solution |
|---|---|
| no browser, no system GL (`libGL`/`libEGL` absent) | `@kmamal/gl` 10 — prebuilt ANGLE/SwiftShader WebGL from npm — **works**, `WebGL 1.0 ANGLE`, max texture 8192 |
| three ≥ r163 needs WebGL2 | pinned `three@0.162` (last release with the WebGL1 renderer) |
| engine draws into a browser `<canvas>` + `document.createElement` | `src/shim.ts` fakes `document`/`window`/`performance`/`rAF` with `@napi-rs/canvas` |
| `AudioEngine` is Web Audio | `web-audio-engine` (pure-JS `OfflineAudioContext`) drives the engine's own graph; `src/audiomix.ts` renders the mix offline in 1.2 s |
| voices come from `/api/tts` (server-side) | 13 cues generated as TTS takes, then the engine's own `trimSilence` + `wsola` + `STYLE` p/r are reused verbatim to compute per-cue durations and rebuild the timeline |

Measured: **6.15 fps** at 1080×1920 with shadows + toon shading, i.e. a ~43 s film at 60 fps
(≈2 600 frames) is roughly a 7-minute render. `readPixels` + flip + overlay ≈ 40 ms of that.

## Engine map

| upload | here | upload | here |
|---|---|---|---|
| `engine-3.ts` | `src/ep/engine.ts` | `face-8.ts` | `src/ep/face.ts` |
| `episode-3.ts` | `src/ep/episode.ts` | `math-5.ts` | `src/ep/math.ts` |
| `character-2.ts` | `src/ep/character.ts` | `audio-11.ts` | `src/ep/audio.ts` |
| `world-7.ts` | `src/ep/world.ts` | `timeline-5.ts` | `src/ep/timeline.ts` |
| `motion-5.ts` | `src/ep/motion.ts` | `overlay.ts` | `src/ep/overlay.ts` |
| `toon.ts` | `src/ep/toon.ts` | `episodeStore.ts`, `schema-7.ts` | `src/ep/episodeStore.ts`, `src/ep/schema.ts` |

Engine patches so far: `trimSilence`, `wsola` and `STYLE` exported from `audio.ts` (the headless
mixer reuses them instead of re-implementing the voice fit).

## The film

15 cues, `DURATION` 39.6 s script time, warped to the real voice lengths by `timeline.rebuild()`
— the current 10 takes push it to 43.15 s. Two censored beats (`beep1`, `beep2`) are subtitle-only
`*****` with a `BEEP!` burst on screen. End card: “Tag that fake emotional friend!”.

## Next

1. 4 more TTS takes (`c4` came back as a 3.7 s ramble for a one-word cue, `d1`–`d3` not generated
   yet — the 10-per-turn TTS cap), then re-run `audiomix` → `assets/mix.wav`.
2. Full 1080×1920 60 fps render → x264, mux the mix, QA stills, README, commit.

```
npx esbuild src/film.ts      --bundle --format=esm --platform=node --external:@napi-rs/canvas --external:@kmamal/gl --outfile=src/film.bundle.mjs
npx esbuild src/audiomix.ts  --bundle --format=esm --platform=node --external:@napi-rs/canvas --external:web-audio-engine --outfile=src/audiomix.mjs
node src/one.mjs 3 9 22 30 37      # stills
node src/audiomix.mjs              # offline mix
```
