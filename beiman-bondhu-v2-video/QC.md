# QC report — latest 38.4 s MAIN extraction

## Verdict

**PASS.** The muxed deliverable `beiman-bondhu-narak-jontona-v2-1080x1920.mp4` passed full decode, frame uniqueness, black/freeze, subtitle placement, dialogue-overlap, loudness and true-peak checks.

## Container and hashes

| Property | Measured result |
|---|---|
| Source timeline | 38.400 s, 5 scenes |
| Container duration | 38.416667 s |
| Picture | 1080×1920, 24 fps, H.264 High, yuv420p, progressive, BT.709 |
| Audio | AAC-LC, 48 kHz, stereo |
| Frame count | **922 decoded / 922 expected** |
| Unique frame hashes | **922 / 922** |
| MP4 size | 23,942,613 bytes |
| MP4 SHA-256 | `3ac5dc50d07f2b3920a822888af31a4684cb7e97ce8f42f3fa3f5f129a4fac79` |
| SRT SHA-256 | `d82626364a1d84e319a94333fbb78ed4ad09136613702a4219459bcea0bf0159` |

## Picture and decode

- `ffmpeg -v error -i final.mp4 -f null -` exited **0** with an empty error log.
- All **922** video frames decoded and all **922** frame MD5 hashes are unique; there are no consecutive duplicate frames.
- `blackdetect=d=0.08:pix_th=0.02`: **0 intervals**.
- `freezedetect=n=0.003:d=0.5`: **0 intervals**.
- Renderer page/console error collection: **empty**.
- Ten final-MP4 subtitle-midpoint frames were extracted and measured as non-blank.

## Audio

Final muxed AAC measurement (`loudnorm` analysis):

- Integrated loudness: **−16.06 LUFS**
- True peak: **−1.50 dBTP**
- Loudness range: **2.0 LU**
- Voice/music/SFX: **10 narration clips + 114 SFX events + 5 music sections**
- Dialogue overlap: **0**
- Minimum dialogue gap: **74.917 ms**
- Speech fit range: **1.067898× to 1.600000×**, pitch preserved

One 290 ms region below −50 dB was measured at **25.022–25.312 s**. It is the authored gap between the end of s7, the desert-to-restaurant cut at 25.3 s, and the start of s8 at 25.45 s. It is an intentional scene-transition breath, not a decode or mastering fault.

## Subtitles

- The sidecar contains **10 cues**, exact text/timing match to the fitted dialogue timeline.
- Every cue was rendered in the MP4 with a positive subtitle-difference pixel test.
- Measured line boxes and pixel bounds remain inside 1080×1920.
- The subtitle sidecar uses the same measured start/end values listed below.

| ID | Lines | Max measured line width | Non-background subtitle pixels | Final-frame mean / std. dev. |
|---|---:|---:|---:|---:|
| s1 | 1 | 787 px | 42,452 | 26,603 / 11,054 |
| s2 | 2 | 940 px | 100,324 | 27,157 / 14,613 |
| s3 | 2 | 851 px | 77,502 | 31,878 / 16,263 |
| s4 | 3 | 864 px | 113,518 | 31,508 / 16,064 |
| s5 | 2 | 931 px | 76,828 | 31,507 / 15,933 |
| s6 | 3 | 909 px | 118,919 | 15,234 / 16,819 |
| s7 | 2 | 876 px | 53,045 | 27,099 / 15,783 |
| s8 | 4 | 930 px | 159,521 | 23,292 / 11,814 |
| s9 | 2 | 891 px | 79,105 | 23,207 / 12,787 |
| s10 | 2 | 900 px | 79,478 | 23,179 / 10,879 |

The four-line s8 cue is the tallest; its measured subtitle bounds are x=76–1003, y=1547–1871, safely above the bottom edge. The 950 px layout width limit is respected by every line.

## Reproduction note

`npm run qc` regenerates the decode, frame-MD5, black/freeze and silence logs from the final MP4, re-opens the browser renderer, applies the fitted timeline, probes all ten subtitle cards, and writes `work/qc-summary.json` and `work/subtitle-qc.json`. The report above describes the passing run for the hashes listed here.
