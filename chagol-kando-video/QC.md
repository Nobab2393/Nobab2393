# QC — The 15 Lakh Goat Affair (60 fps)

**Overall: PASS**

Measured against the final muxed MP4, not only the intermediate silent render. Machine-readable results are in `qc/qc-summary.json` and `qc/subtitle-qc.json`.

## Master

- Container: H.264 High / yuv420p / AAC-LC stereo 48 kHz
- Duration: 172.967 seconds; 10,378 frames at 60 fps; 1080×1920
- File size: 85,428,278 bytes (81.47 MiB)
- Full decode: 10,378 frames, no decode errors
- Unique decoded frame hashes: 10,378
- Black intervals: 0
- Frozen intervals: 0
- Loudness: -16.05 LUFS integrated
- True peak: -1.94 dBTP
- Loudness range: 9.40 LU

## Voice clarity and timing

- Voice clips: 9 (7 narration, 2 dialogue)
- Speech rate: 1.0× throughout
- Overlap count: 0
- Minimum inter-clip gap: 0.333333 seconds
- Ifat dialogue: 40.291667–43.375000 seconds
- Matiur dialogue: 98.125000–99.875000 seconds
- Only those two dialogue windows enable character mouth animation.
- All clips: 24 dB adaptive FFT denoise, 70 Hz high-pass, 15 kHz low-pass, −2 dB at 250 Hz, +3 dB at 3.2 kHz, light 2:1 compression.
- First 0–34 seconds: additional −1 dB at 250 Hz, +2 dB at 3.2 kHz, and +2.3 dB VO lift for clearer, more forward narration.
- The scene-2 narration returns to the standard chain through a 0.500-second equal-power transition ending at 34.500 seconds.
- All voices, wording, and natural speech speed are unchanged.

The silence detector reports intentional pauses between narration and dialogue because this delivery has no music/SFX bed. The longest detected pause is 2.069 seconds; it is not missing audio.

## Subtitle and picture checks

- Burned-in cue count: 11
- SRT exact match: true
- Every cue produced changed caption pixels: true
- Every caption stayed within the 1080×1920 frame: true
- Every sampled final-video frame was nonblank: true
- Browser/page errors: 0

A contact sheet of the sampled final-video frames is at `qc/contact-sheet.jpg`.

| Cue | Time | Type | Text | Changed pixels | Bounds |
|---|---:|---|---|---:|---|
| scene-1-caption-1 | 00:00.000–00:14.917 | caption | দুদক যা পারল না... / তা করল একটা ছাগল! | 56,747 | 222,169–851,332 |
| scene-2-caption-2 | 00:14.917–00:40.292 | caption | একটু শো-অফ... / অনেক বড় ঝামেলা। | 42,845 | 276,160–797,335 |
| scene-2-dialogue-3 | 00:40.292–00:43.375 | dialogue | পনেরো লাখের ছাগল, / বারো লাখে পেয়ে গেছি! | 55,521 | 234,172–839,943 |
| scene-2-caption-4 | 00:43.375–00:44.375 | caption | একটু শো-অফ... / অনেক বড় ঝামেলা। | 42,730 | 276,160–797,335 |
| scene-3-caption-5 | 00:44.375–01:11.167 | caption | বাবার বেতন কত? / ছাগলের চেয়ে কম?! | 45,159 | 275,1631–798,1790 |
| scene-4-caption-6 | 01:11.167–01:38.125 | caption | লাইভ টিভিতে / সম্পর্ক আনফলো! | 40,495 | 303,1619–770,1783 |
| scene-4-dialogue-7 | 01:38.125–01:39.875 | dialogue | “ও আমার ছেলে না!” | 26,936 | 260,782–821,1694 |
| scene-4-caption-8 | 01:39.875–01:40.875 | caption | লাইভ টিভিতে / সম্পর্ক আনফলো! | 40,494 | 303,1619–770,1783 |
| scene-5-caption-9 | 01:40.875–02:13.667 | caption | টুইস্ট: ছাগল কিন্তু / কেনাই হয়নি! | 41,879 | 307,1620–771,1788 |
| scene-6-caption-10 | 02:13.667–02:44.917 | caption | বাপ কা বেটা? / ছাগল কা কেরামতি! | 40,944 | 281,160–792,330 |
| scene-7-caption-11 | 02:44.917–02:52.958 | caption | বাস্তব যখন সিনেমার / চেয়েও ড্রামাটিক! | 47,224 | 274,160–805,335 |

## Included logs

- `decode-errors.log` — empty; full decode succeeded
- `blackdetect.log` — no black intervals
- `freezedetect.log` — no frozen intervals at the configured threshold
- `silence.log` — detected pauses, retained for transparency
- `final-container.log` — final stream metadata
- `final-loudness.json` — final loudness measurement
- `subtitle-qc.json` — cue-level pixel, bounds, and final-frame checks
- `qc-summary.json` — complete machine-readable result

## Clean-source rebuild

A clean-room copy was installed with `npm ci --ignore-scripts` and built successfully. Its prepared 60 fps timeline reproduced the same 10,378 frames, 172.967-second duration, scene JSON, audio timing, and subtitle cues.

## Integrity

```text
93ac157a06418d2a6422bc53488d18243df2de78a100a5fc814f0e2e14cb9a82  chagol-kando-15-lakh-goat-affair-60fps-1080x1920.mp4
b6b9d24ab4fe9032b14a9a05e98045fd2c37f08cf765616b544bf81b13214cb0  chagol-kando-15-lakh-goat-affair-60fps-bangla.srt
```
