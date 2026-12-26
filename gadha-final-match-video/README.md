# গাধাদের ফাইনাল ম্যাচ! ⚽🫏

Source-timed video extraction of the uploaded Next.js / Canvas episode.

## Deliverables

- `gadha-final-match-50.6s-60fps-1080x1920.mp4` — H.264 video, AAC audio, burned-in Bangla subtitles.
- `gadha-final-match-bangla.srt` — matching 16-cue Bangla subtitle file.
- `QC.md` — acceptance measurements and checks.
- `original-source/` — the uploaded files preserved unchanged.
- `SOURCE-MANIFEST.sha256` — hashes for the preserved upload set.

## Source-locked timing

- Authored director duration: **50.585150 s**.
- Output frame grid: **3,036 frames at 60 fps = 50.600 s**.
- The output uses the complete frame needed to contain the authored duration. It is not a retimed or shortened master.
- Source structure: **22 cues = 16 spoken lines + 6 action beats**.
- Canvas: **1080×1920, 9:16**, with all source scenes, animation, title graphics, and camera work retained.

The director total is 50.585150 seconds, which falls 0.014850 seconds into frame 3,036. Cutting at frame 3,035 would discard the final authored interval, so the delivery keeps the complete 3,036-frame grid. At 60 fps this is exactly 50.600 seconds.

## Dialogue and subtitles

- Host: `voice-76`; doctor: `voice-77`; friend: `voice-78`.
- Every spoken take is fitted only inside its own authored source window; scene and lip-sync timing are not moved.
- Burned subtitles use 46 px Noto Sans Bengali with keyword highlighting and doctor/friend labels.
- SRT timings mirror the burned-caption lead-in/tail and priority behavior.

## Sound

The source WebAudio sound design is rendered offline: synthesized music, room/crowd ambience, rain, footsteps, laughs, reactions, and SFX. The 16 dialogue recordings are mixed over the sound design with sidechain ducking, then mastered to approximately −16 LUFS. No browser TTS is used in the exported audio.

## Rebuild

```bash
npm install
npm run build
npm run preview
npm run timing
npm run audio:source
npm run audio:master
npm run render
npm run mux
npm run qc
npm run report:qc
```
