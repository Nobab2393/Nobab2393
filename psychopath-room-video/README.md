# The Psychopath's Room — Part 1

45-second vertical film extracted from the supplied Cel Studio React/TypeScript source.

- **Master:** `psychopaths-room-part-1-1080x1920.mp4`
- **Subtitles:** `psychopath-bangla.srt`
- **Format:** 45 seconds · 1080×1920 · 24 fps · 1,080 frames · H.264 / AAC stereo, 48 kHz
- **Scenes:** door trap → acid-pillar puzzle → wrong-answer deduction → spike cliffhanger
- **Acting:** source-defined gestures, eyelines, blinking, mouth visemes, body motion, camera shake/push and scene overlays
- **Audio:** newly rendered fixed Bangla narration from `spokenText`, mechanical voice treatment, source-defined SFX and procedural background bed

## Rebuild

```bash
npm install
npm run dev -- --host 0.0.0.0
# In another shell, with Playwright/Chromium available:
node render-video.mjs --frames=1080 --out=work/psychopath-room-silent.mp4
node work-mix-audio.mjs
ffmpeg -i work/psychopath-room-silent.mp4 -i work/audio/final.wav \
  -c:v copy -c:a aac -b:a 192k -movflags +faststart \
  psychopaths-room-part-1-1080x1920.mp4
```

The extraction harness imports the supplied seed data and cel-engine directly so the story, timing, visual composition, and beat-level acting state remain tied to the source.
