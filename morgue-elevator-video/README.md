# Morgue Elevator — 3rd Passenger (Part 1)

Extracted from the supplied **2D Cel-Shaded Animation Studio** source, specifically `seedData.ts` (`MORGUE_SCENES`) and `celRenderer.ts`.

## Deliverables

- `morgue-elevator-passenger-3-part-1-1080x1920.mp4` — H.264/AAC, 1080×1920, 24 fps
- `morgue-elevator-bangla.srt` — 12 timed Bangla subtitle cards
- `voice/` — ten fixed narration/character/whisper recordings used by the extractor
- `src/` — the supplied story/renderer plus a deterministic extraction harness

## Approved natural-speech timing

The source specifies 45 seconds, but its exact narration requires approximately 100 seconds at natural speed. The approved extraction therefore preserves every spoken word and extends the animation to **98.5 seconds / 2,364 frames**, rather than time-compressing the voices.

| Section | Start | End |
|---|---:|---:|
| Hook | 0.000s | 11.792s |
| Buildup | 11.792s | 40.708s |
| Open loop | 40.708s | 62.250s |
| Reveal | 62.250s | 85.542s |
| Voice ending / loop | 85.542s | 98.500s |

The exact 1-second mute is **72.708–73.708s**. The headphone/silent beat is **85.542–87.375s**. The visible countdown is retimed to the extended cut while all Bangla dialogue remains unchanged.

## Voices and sound

User-selected audition voices:

- Narrator: `voice-68`
- Dr. Sayan: `voice-69`
- Binaural whisper: `voice-70`

The mix contains no added music. It recreates the source-defined countdown beeps, cable screech, speaker groan, heartbeat, power cut, blood drip, drone riser, left-to-right whisper cue, and smash-loop sting. Dialogue stays centered; the whisper pans left to right.

## Rebuild

```bash
npm install
npm run dev
# In another shell:
FFMPEG_PATH=/path/to/ffmpeg npm run render:video
npm run render:audio
node work-master-audio.mjs
ffmpeg -i work/morgue-elevator-silent.mp4 -i work/audio/final.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k \
  -t 98.5 -movflags +faststart \
  morgue-elevator-passenger-3-part-1-1080x1920.mp4
node --import tsx work-export-timeline.ts
```

The renderer imports the supplied seed data directly and uses deterministic 24 fps frame stepping, so browser playback speed cannot change animation timing.
