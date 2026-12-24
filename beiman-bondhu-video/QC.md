# QC — বেইমান বন্ধুর নরক যন্ত্রণা!

**Result: PASS — all automated checks passed.**

## Master

| Property | Verified value |
|---|---|
| Container | MP4, fast-start |
| Duration | **44.000 s** |
| Dimensions | **1080×1920**, square pixels |
| Frame rate | **24 fps** |
| Frame count | **1,056 / 1,056 decoded** |
| Video | H.264 High, yuv420p, BT.709, 5,681 kb/s |
| Audio | AAC-LC, 48,000 Hz, stereo, 189 kb/s |
| Integrated loudness | **−16.0 LUFS** |
| Loudness range | **1.9 LU** |
| True peak | **−1.5 dBFS** |
| MP4 size | 32,320,006 bytes |

SHA-256:

- MP4: `76c55e3b97075405061b18e3da30674cb3d99e12457e50f61c0b0e85036ceb02`
- SRT: `d489cea75bbcb8cc3cfce4bffb12eac6ecc6a65adaaba41b7c250f452a68e885`

## Decode, motion, and picture checks

- Full audio/video decode completed with exit status 0 and no error text.
- All **1,056** video frames decoded; all **1,056** frame hashes are unique.
- `blackdetect=d=0.10:pix_th=0.05`: no black intervals.
- `freezedetect=n=0.001:d=0.50`: no frozen intervals.
- No browser page or console errors during render.
- All nine narration-aligned midpoint frames were extracted from the **encoded MP4** and checked for subtitle pixels.
- Every subtitle card has visible white/yellow pixels in the encoded frame.
- All 25 subtitle chunks fit horizontally: maximum measured width **938.15 px**, limit 1,040 px; canvas width 1,080 px.

## Dialogue and subtitle checks

- Nine narration clips, eight Rafi (`voice-71`) and one Tanvir (`voice-72`).
- Every clip is processed at **1.25×**, placed once, and does not overlap another clip.
- Source phrase windows, narration windows, burned-in subtitle timing, and SRT timing share the same time map.
- Nine SRT cards parse correctly and match the nine processed clips.
- Rafi's final line ends at 43.479 s. The only detected silence below −45 dB for at least 0.4 s is the intentional **0.527 s end-card tail** (43.473–44.000 s).

## Audio checks

- 140 original synthesized music/SFX cues rendered offline through the supplied Web Audio graph.
- SFX and animation use the same continuous retiming map.
- Voice, retimed SFX, and pre-master mix stems were generated separately for traceability.
- Final AAC-decoded measurement is **−16.0 LUFS integrated** and **−1.5 dBFS true peak**.
- No narration is missing and no browser-TTS recorder audio is used.

## Reproduction status

- TypeScript: `tsc --noEmit` passed.
- Vite production build passed: 12 modules, 1056-frame renderer bundle.
- `npm run qc`: all checks true.
- `npm run qc:subtitles`: all nine encoded-frame visibility checks true.