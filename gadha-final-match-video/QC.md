# QC — গাধাদের ফাইনাল ম্যাচ! ⚽🫏

**Result: PASS**

## Deliverables

- [Download MP4](https://github.com/Nobab2393/Nobab2393/raw/refs/heads/arena/5b27a6a2-nobab2393/gadha-final-match-video/gadha-final-match-50.6s-60fps-1080x1920.mp4) · [GitHub file page](https://github.com/Nobab2393/Nobab2393/blob/arena/5b27a6a2-nobab2393/gadha-final-match-video/gadha-final-match-50.6s-60fps-1080x1920.mp4)
- [Download Bangla SRT](https://github.com/Nobab2393/Nobab2393/raw/refs/heads/arena/5b27a6a2-nobab2393/gadha-final-match-video/gadha-final-match-bangla.srt)
- [Contact sheet](https://github.com/Nobab2393/Nobab2393/blob/arena/5b27a6a2-nobab2393/gadha-final-match-video/qc/contact-sheet.jpg) · [QC summary JSON](https://github.com/Nobab2393/Nobab2393/blob/arena/5b27a6a2-nobab2393/gadha-final-match-video/qc/qc-summary.json)

## Measurements

| Property | Result |
|---|---:|
| Video | 1080×1920, 9:16, 60 fps, H.264 High, yuv420p, BT.709 |
| Authored source duration | 50.585150 s |
| Delivered frame grid | 3,036 frames / 50.600 s |
| Decoded / unique frames | 3036 / 3036 |
| Longest exact repeated-frame run | 1 frame |
| Audio | AAC-LC, 48 kHz, stereo, 50.600 s |
| Loudness | -16.0 LUFS (EBU R128) |
| True peak | -3.0 dBFS |
| Source structure | 22 cues = 16 spoken + 6 action beats |
| Dialogue | 16 separate cartoon-directed Bangla takes |
| Subtitles | 16 burned-in Bangla cues + matching SRT |
| Size | 45,253,978 bytes |
| SHA-256 | 9dbed5f05ffa2bacb369916f4dd4940db6d932a6feab91ae6a077689ff2e9341 |

## Acceptance checks

- **PASS** — H.264 High / yuv420p / BT.709 / AAC-LC stereo 48 kHz
- **PASS** — Exactly 3,036 decoded frames; 3,036 unique frame hashes
- **PASS** — No audio or video decode errors
- **PASS** — No black intervals
- **PASS** — No exact repeated-frame stalls
- **PASS** — Audio duration 50.600 s; stereo 48 kHz; clean decode
- **PASS** — Integrated loudness −16 LUFS; true peak −3 dBFS
- **PASS** — All 16 fitted dialogue clips contain audible speech
- **PASS** — 16 well-formed SRT cues; no empty, overlapping, or out-of-range cues
- **PASS** — Burned Bangla caption pixels verified at every cue
- **PASS** — No browser renderer errors
- **PASS** — All 22 source cues preserved: 16 spoken + 6 action beats

## Timing and fitting

The authored director duration is 50.585150 s. A complete 60 fps grid containing that duration has 3,036 frames and runs 50.600 s. The final frame represents authored time 50.583333 s; no playback-rate conversion or shortening was applied.

Dialogue is accelerated only as needed to remain inside its original lip-sync cue window. Browser TTS is not part of the recording.

| Clip | Role | Window (s) | Natural active (s) | Fit rate |
|---|---|---:|---:|---:|
| cue-01 | host | 1.493 | 3.612 | 2.486× |
| cue-02 | host | 1.682 | 4.313 | 2.627× |
| cue-03 | host | 1.715 | 3.393 | 2.026× |
| cue-04 | host | 1.948 | 4.460 | 2.338× |
| cue-05 | host | 2.004 | 4.725 | 2.406× |
| cue-06 | host | 0.955 | 2.109 | 2.306× |
| cue-07 | host | 1.759 | 3.513 | 2.043× |
| cue-08 | host | 1.127 | 2.951 | 2.716× |
| cue-09 | doctor | 1.365 | 3.379 | 2.550× |
| cue-10 | host | 2.059 | 4.216 | 2.088× |
| cue-11 | doctor | 3.252 | 6.638 | 2.066× |
| cue-12 | host | 2.903 | 5.661 | 1.977× |
| cue-13 | host | 0.800 | 1.746 | 2.298× |
| cue-14 | friend | 1.643 | 3.524 | 2.199× |
| cue-15 | host | 2.214 | 4.343 | 1.997× |
| cue-16 | host | 3.147 | 5.632 | 1.813× |

## Notes

- Voice direction: host `voice-76`, doctor `voice-77`, friend `voice-78`.
- Source music, ambience, crowd and SFX are rendered offline from the uploaded WebAudio engine.
- Burned captions use 46 px Noto Sans Bengali with keyword highlighting and doctor/friend labels.
- Earlier Chagol Kando, Beiman Bondhu, Morgue, and Duniyar deliverables are unchanged.
