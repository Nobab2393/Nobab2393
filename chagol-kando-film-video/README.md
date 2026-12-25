# ১৫ লাখ টাকার ছাগল কাণ্ড — full MAIN film extraction

Extracted from the uploaded `film.ts` / `script.ts` 21-shot MAIN engine, not the movement test, character sheets, or the earlier seven-scene reconstruction.

## Download

- **[Download the finished MP4 from GitHub](https://github.com/Nobab2393/Nobab2393/raw/refs/heads/arena/5b27a6a2-nobab2393/chagol-kando-film-video/chagol-kando-15-lakh-goat-affair-full-main-60fps-1080x1920.mp4)**
- [GitHub MP4 file page](https://github.com/Nobab2393/Nobab2393/blob/arena/5b27a6a2-nobab2393/chagol-kando-film-video/chagol-kando-15-lakh-goat-affair-full-main-60fps-1080x1920.mp4)
- [Download Bangla SRT](https://github.com/Nobab2393/Nobab2393/raw/refs/heads/arena/5b27a6a2-nobab2393/chagol-kando-film-video/chagol-kando-full-main-60fps-bangla.srt)
- [QC report](./QC.md) · [QC summary](./qc/qc-summary.json) · [Contact sheet](./qc/contact-sheet.jpg)

**QC: PASS** — 125.033333 seconds · 7,502 unique frames · native 60 fps · 1080×1920 · H.264 High/yuv420p/BT.709 · AAC-LC stereo 48 kHz · −15.9 LUFS · −2.8 dBFS true peak.

## Locked production choices

- 1080×1920, 9:16, native 60 fps, H.264/AAC MP4
- Bangla burned-in captions plus matching 34-cue SRT
- Narrator `voice-73`, Ifat `voice-74`, Matiur `voice-75`
- Source timeline: 125.033871 s; delivery grid: 7,502 frames / 125.033333 s
- Full source sound design: 107 SFX cues, ambience, music, narration and dialogue
- Speech fitted to the locked authored windows; rate report in `QC.md`
- Dialogue audio aligns to the source lip-sync windows; narration never drives mouths

## Source layout

- `src/engine/` — extracted deterministic 2D animation engine
- `original-source/` — relevant uploaded source files preserved for provenance
- `SOURCE-MANIFEST.sha256` — hashes of the preserved uploads
- `voice-raw/` — natural speech takes and exact prior dialogue takes
- `work-timing.ts` — silence trim, window fit, timeline, and SRT generation
- `work-sfx.ts` — deterministic offline SFX/ambience/music renderer
- `work-master-audio.mjs` — speech/source mix, ducking, loudness master
- `render-video.mjs` — native 60 fps deterministic Chromium/canvas renderer
- `work-verify.ts` — decode, frame, audio, subtitle, and caption-pixel QC
- `work/` — ignored intermediates and logs

## Rebuild

```bash
npm install
npm run timing
npm run audio:sfx
npm run audio:master
npm run build
npm run render
npm run mux
npm run qc
npm run report:qc
```

The render step expects the Vite preview at `http://127.0.0.1:5191/render.html` (`npm run preview`) or a `RENDER_URL` override.

No Beiman Bondhu, Morgue, or earlier Chagol Kando master is overwritten.