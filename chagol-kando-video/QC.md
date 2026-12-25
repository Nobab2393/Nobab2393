# QC — The 15 Lakh Goat Affair (60 fps)

**Overall: PASS**

Measured against the final muxed MP4, not only the intermediate silent render. Machine-readable results are in `qc/qc-summary.json` and `qc/subtitle-qc.json`.

## Master

- Container: H.264 High / yuv420p / AAC-LC stereo 48 kHz
- Duration: 180.500 seconds; 10,830 frames at 60 fps; 1080×1920
- File size: 87,387,327 bytes (83.34 MiB)
- Full decode: 10,830 frames, no decode errors
- Unique decoded frame hashes: 10,830
- Black intervals: 0
- Frozen intervals: 0
- Loudness: -16.03 LUFS integrated
- True peak: -3.22 dBTP
- Loudness range: 4.70 LU

## Voice clarity and timing

- Voice clips: 9 (7 narration, 2 dialogue)
- Speech rate: 1.0× throughout
- Overlap count: 0
- Minimum inter-clip gap: 0.333333 seconds
- Ifat dialogue: 40.833333–43.958333 seconds
- Matiur dialogue: 101.625–103.833333 seconds
- Only those two dialogue windows enable character mouth animation.
- All clips: 70 Hz high-pass, 15 kHz low-pass, −2 dB at 250 Hz, +3 dB at 3.2 kHz, light 2:1 compression.
- First 0–34 seconds: RNNoise speech cleanup, 18 dB residual FFT denoise, 90 Hz high-pass, 14 kHz low-pass, pause gate, additional −1 dB at 250 Hz, +2 dB at 3.2 kHz, and +2.3 dB VO lift.
- Stereo routing: the voice mix is assembled in mono with all-channel delays before dual-mono output. The prior one-channel-delay fault is fixed; left/right correlation is 1.000000 and channel-difference RMS is -118.059 dB.
- Opening DNSMOS (0–34 seconds, pre → cleaned): OVRL 1.2292 → 3.2311, SIG 1.5891 → 3.4703, BAK 1.2113 → 4.0792.
- Opening cleanup integrity: 0 speech-dropout frames, 0 full-scale samples, 0 non-finite samples.
- The scene-2 narration returns to the standard chain through a 0.500-second equal-power transition ending at 34.500 seconds.
- All voices, wording, and natural speech speed are unchanged. No separate BGM/music stem exists in the source.

The silence detector reports intentional pauses between narration and dialogue because this delivery has no music/SFX bed. The longest detected pause is 2.032 seconds; it is not missing audio.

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
| scene-1-caption-1 | 00:00.000–00:14.500 | caption | দুদক যা পারল না... / তা করল একটা ছাগল! | 56,743 | 222,169–851,332 |
| scene-2-caption-2 | 00:14.500–00:40.833 | caption | একটু শো-অফ... / অনেক বড় ঝামেলা। | 42,842 | 276,160–797,335 |
| scene-2-dialogue-3 | 00:40.833–00:43.958 | dialogue | পনেরো লাখের ছাগল, / বারো লাখে পেয়ে গেছি! | 56,457 | 234,172–839,953 |
| scene-2-caption-4 | 00:43.958–00:44.958 | caption | একটু শো-অফ... / অনেক বড় ঝামেলা। | 42,731 | 276,160–797,335 |
| scene-3-caption-5 | 00:44.958–01:14.625 | caption | বাবার বেতন কত? / ছাগলের চেয়ে কম?! | 45,159 | 275,1631–798,1790 |
| scene-4-caption-6 | 01:14.625–01:41.625 | caption | লাইভ টিভিতে / সম্পর্ক আনফলো! | 40,495 | 303,1619–770,1783 |
| scene-4-dialogue-7 | 01:41.625–01:43.833 | dialogue | “ও আমার ছেলে না!” | 25,156 | 260,798–821,1694 |
| scene-4-caption-8 | 01:43.833–01:44.833 | caption | লাইভ টিভিতে / সম্পর্ক আনফলো! | 40,494 | 303,1619–770,1783 |
| scene-5-caption-9 | 01:44.833–02:21.208 | caption | টুইস্ট: ছাগল কিন্তু / কেনাই হয়নি! | 41,879 | 307,1620–771,1788 |
| scene-6-caption-10 | 02:21.208–02:51.708 | caption | বাপ কা বেটা? / ছাগল কা কেরামতি! | 40,944 | 281,160–792,330 |
| scene-7-caption-11 | 02:51.708–03:00.500 | caption | বাস্তব যখন সিনেমার / চেয়েও ড্রামাটিক! | 47,225 | 274,160–805,335 |

## Included logs

- `decode-errors.log` — empty; full decode succeeded
- `blackdetect.log` — no black intervals
- `freezedetect.log` — no frozen intervals at the configured threshold
- `silence.log` — detected pauses, retained for transparency
- `final-container.log` — final stream metadata
- `final-loudness.json` — final loudness measurement
- `subtitle-qc.json` — cue-level pixel, bounds, and final-frame checks
- `opening-noise-qc.json` — pre/post opening noise, stereo-routing, dropout, and clipping checks
- `opening-dnsmos.json` — pre/post DNSMOS speech-quality comparison
- `qc-summary.json` — complete machine-readable result

## Clean-source rebuild

A clean-room copy was installed with `npm ci --ignore-scripts` and built successfully. Its prepared 60 fps timeline reproduced the same 10,830 frames, 180.500-second duration, scene JSON, voice-segment timing, and subtitle cues. The clean FFmpeg fallback lacks `arnndn`, so that check exercised the compatible adaptive-FFT cleanup path.

## Integrity

```text
ef0bacfed3d74f623d037437eba0c78cf2cded58995475cc4f07c193c07f7ea8  chagol-kando-15-lakh-goat-affair-60fps-1080x1920.mp4
e179e2b4efe981245fa7ba07fef4c2e5fddb3bdc41fc1fbabce9870c4cb7b345  chagol-kando-15-lakh-goat-affair-60fps-bangla.srt
```
