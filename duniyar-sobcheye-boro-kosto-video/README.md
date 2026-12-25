# দুনিয়ার সবচেয়ে বড় কষ্ট 💀 — extracted full film

Complete extracted and mastered version of the uploaded 30-second vertical film **“দুনিয়ার সবচেয়ে বড় কষ্ট 💀”**.

## Deliverables

- **MP4:** `duniyar-sobcheye-boro-kosto-30s-60fps-1080x1920.mp4`
- **Bangla SRT:** `duniyar-sobcheye-boro-kosto-bangla.srt`
- **QC report:** `QC.md`
- **Visual contact sheet:** `qc/contact-sheet.jpg`

Master: **30.000 s · 1,800 frames · 60 fps · 1080×1920 · 9:16**, H.264 High/BT.709 with AAC-LC stereo 48 kHz. Four separately generated **voice-73** narration takes and the complete source-authored synthesized music/SFX are mixed under the unchanged 30-second picture timing. This revision restores the **smaller Bangla narration/SFX subtitles** inside the video and a matching six-cue Bangla SRT, while keeping the top title and CTA graphics removed.

## Source mapping

| Upload | Production path |
|---|---|
| `App-3.tsx` | `src/App.tsx` |
| `film-2.ts` | `src/engine/film.ts` |
| `audio-3.ts` | `src/engine/audio.ts` |
| `world-2.ts` | `src/engine/world.ts` |
| `rig.ts` | `src/engine/rig.ts` |
| `sheet.ts` | `src/engine/sheet.ts` |
| `story.ts` | `src/engine/story.ts` |
| `index-3.css` | `src/index.css` (font imports added for offline rendering) |
| `main.tsx` | `src/main.tsx` |
| `cn.ts` | `src/cn.ts` |

`original-source/` preserves the uploads byte-for-byte. Production adds an optional `overlays` flag on `Film.render` (mastering uses the default `true`) and supports independent subtitle and title/CTA graphics controls. The master calls `film.render(..., true, true, false)`: narration and SFX caption drawing is enabled, while top title and CTA graphics remain disabled. The SRT is regenerated.

## Timeline

| Beat | Source window |
|---|---:|
| THE HOOK | 0–4 s |
| THE BUILD-UP | 4–11 s |
| THE TWIST | 11–18 s |
| THE PEAK | 18–25 s |
| ENDING + CTA | 25–30 s |

There are four authored narration windows (0.50–3.95, 4.35–10.90, 18.40–24.90, 26.05–29.85), two authored SFX caption windows (13.75–15.30 and 25.00–26.00), and the final CTA. For this revision, six Bangla subtitle cues (four narration and two SFX) are restored in the picture and SRT; the top title and CTA graphics remain absent. The source export button records WebM and omits browser TTS; this master instead adds separately generated narration to the offline-rendered source audio graph.

## Reproduction

```bash
npm install
npm run timing       # trims/fits voice-73 takes; writes work/timeline.json and the Bangla SRT
npm run dev          # renderer on port 5192
npm run render:sfx   # offline render of source Web Audio graph
npm run render       # fixed 1,800-frame native-60-fps render
npm run mux          # narration + SFX mix, two-pass loudness normalization, MP4 mux
npm run qc           # decode, timing, caption, loudness, black/freeze checks
npm run report:qc    # regenerate QC.md
```

`scripts/ffmpeg-path.mjs` selects the repository FFmpeg binary; no system FFmpeg install is required. The renderer uses the local Hind Siliguri Bengali fonts through `@fontsource/hind-siliguri`, so browser text layout does not depend on a network font request.