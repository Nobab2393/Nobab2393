# QC — দুনিয়ার সবচেয়ে বড় কষ্ট 💀

**Result: PASS**  
Deliverable: `duniyar-sobcheye-boro-kosto-30s-60fps-1080x1920.mp4`  
SHA-256: `0d1c83dd50f4f4ac053d35291a7d83007a6dfc2596fb02c359dd0d74b178b94b`

## Master identity

- **30.000 seconds · 1,800 frames · 60 fps · 1080×1920 · 9:16**
- H.264 High, yuv420p, BT.709; AAC-LC stereo 48 kHz, 192 kb/s target
- 1800/1,800 video frames decoded; 0 duplicate frame hashes
- Integrated loudness **-16.0 LUFS**; true peak **-2.1 dBFS**
- File size **19.50 MiB**
- Full source Web Audio sound design and separately generated **voice-73** narration
- **Subtitle-only revision:** smaller Bangla narration/SFX captions restored in the picture; top title/CTA graphics remain removed; matching six-cue Bangla SRT restored (4 narration + 2 SFX)

## Narration fitting (picture and audio timing unchanged)

| Line | Source window (s) | Raw (s) | Speech-trimmed (s) | Tempo | Mix cue (s) |
|---|---:|---:|---:|---:|---:|
| 1 | 0.50–3.95 | 6.160 | 5.439 | 1.614× | 0.54–3.91 |
| 2 | 4.35–10.90 | 7.520 | 7.045 | 1.089× | 4.39–10.86 |
| 3 | 18.40–24.90 | 9.320 | 8.732 | 1.360× | 18.44–24.86 |
| 4 | 26.05–29.85 | 7.040 | 6.387 | 1.717× | 26.09–29.81 |

The source WebM recorder explicitly omits browser TTS. Natural voice-73 takes were therefore generated separately, edge-trimmed, and fitted only with the minimum required tempo change. Every cue retains 40 ms clearance inside its authored window. No scene, picture, lip-sync, audio, or 30.000-second film timing was moved. Narration and SFX caption burn-in plus SRT output are restored. Top title and CTA graphics remain intentionally disabled.

## Automated checks

| Result | Check | Detail |
|---|---|---|
| PASS | 30.000-second container | Duration: 00:00:30.00, start: 0.000000, bitrate: 5451 kb/s |
| PASS | 1080×1920 H.264 9:16 | Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt709, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 5246 kb/s, 60 fps, 60 tbr, 15360 tbn (default) |
| PASS | native 60 fps | 60 fps / 60 tbr |
| PASS | AAC-LC stereo 48 kHz | Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 191 kb/s (default) |
| PASS | BT.709 tagging | Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt709, progressive), 1080x1920 [SAR 1:1 DAR 9:16], 5246 kb/s, 60 fps, 60 tbr, 15360 tbn (default) |
| PASS | 1,800 decodable video frames | 1800 frame hashes decoded |
| PASS | no exact repeated-frame stalls | 0 duplicate frame hashes |
| PASS | no full-frame black segments | none |
| PASS | no 250 ms freeze segments | none |
| PASS | integrated loudness near −16 LUFS | -16 LUFS |
| PASS | true peak below −1.5 dBTP | -2.1 dBFS |
| PASS | no unintended 400 ms audio dropouts | none |
| PASS | narration 1 fits authored window | 0.54–3.91 s inside 0.50–3.95 s; atempo 1.614× |
| PASS | narration 2 fits authored window | 4.39–10.86 s inside 4.35–10.90 s; atempo 1.089× |
| PASS | narration 3 fits authored window | 18.44–24.86 s inside 18.40–24.90 s; atempo 1.360× |
| PASS | narration 4 fits authored window | 26.09–29.81 s inside 26.05–29.85 s; atempo 1.717× |
| PASS | smaller Bangla subtitles restored | 6 Bangla cues (4 narration + 2 SFX); title/CTA graphics stay removed |
| PASS | deliverable under GitHub 100 MB limit | 19.50 MiB |

## Artifacts

- `duniyar-sobcheye-boro-kosto-bangla.srt` — four narration cues, two SFX cues, and CTA
- `voice-raw/line-01.mp3` … `line-04.mp3` — natural voice-73 takes
- `work/voice-fit.json` — machine-readable fit table
- `work/audio/source-sound-design-31s.wav` — offline render of the complete authored Web Audio graph
- `work/audio/master-48k-stereo.wav` — loudness-normalized final stereo master
- `qc/contact-sheet.jpg` — ten visual checkpoints
- `work/qc-result.json` — machine-readable QC details
- `work/mux-result.json` — loudness measurement and mux metadata

Final loudness normalization used two-pass linear loudnorm: measured input -16.79 LUFS, input true peak 1.37 dBTP, target offset 0.44 dB.
