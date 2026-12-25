# QC — Full MAIN Chagol Kando film

**Result: PASS**

## Deliverable

- [Download MP4](https://github.com/Nobab2393/Nobab2393/raw/refs/heads/arena/5b27a6a2-nobab2393/chagol-kando-film-video/chagol-kando-15-lakh-goat-affair-full-main-60fps-1080x1920.mp4) · [GitHub file page](https://github.com/Nobab2393/Nobab2393/blob/arena/5b27a6a2-nobab2393/chagol-kando-film-video/chagol-kando-15-lakh-goat-affair-full-main-60fps-1080x1920.mp4)
- [Download Bangla SRT](https://github.com/Nobab2393/Nobab2393/raw/refs/heads/arena/5b27a6a2-nobab2393/chagol-kando-film-video/chagol-kando-full-main-60fps-bangla.srt)
- [QC summary JSON](https://github.com/Nobab2393/Nobab2393/blob/arena/5b27a6a2-nobab2393/chagol-kando-film-video/qc/qc-summary.json) · [Contact sheet](https://github.com/Nobab2393/Nobab2393/blob/arena/5b27a6a2-nobab2393/chagol-kando-film-video/qc/contact-sheet.jpg)

## Measurements

| Property | Result |
|---|---:|
| Video | 1080×1920, 9:16, 60 fps, H.264 High, yuv420p, BT.709 |
| Timeline | 125.033333 s |
| Frames | 7502 decoded / 7502 unique |
| Longest exact repeated-frame run | 1 frame |
| Audio | AAC-LC, 48 kHz, stereo, 125.033333 s |
| Loudness | -15.9 LUFS (EBU R128) |
| True peak | -2.8 dBFS |
| Speech | 32 narration + 2 dialogue clips |
| Sound design | 107 source cues + ambience + music |
| Subtitles | 34 burned-in Bangla cues + matching SRT |
| Size | 68,913,029 bytes |
| SHA-256 | `53ba9ddcbea9a8530515b42b32be4e84ef55e2cd78f6151653b2a74e9332b664` |

## Acceptance checks

- **PASS** — H.264 High / yuv420p / BT.709 / AAC-LC stereo 48 kHz
- **PASS** — Exactly 7,502 decoded frames; 7,502 unique frame hashes
- **PASS** — No audio or video decode errors
- **PASS** — No black intervals
- **PASS** — No exact repeated-frame intervals
- **PASS** — Audio duration 125.033333 s; stereo 48 kHz; clean decode
- **PASS** — Integrated loudness within target; true peak at or below −1.5 dBFS
- **PASS** — All 34 fitted speech clips contain audible speech
- **PASS** — 34 well-formed SRT cues; no empty, overlapping, or out-of-range cues
- **PASS** — Burned Bangla caption pixels verified at every cue
- **PASS** — No browser renderer errors

## Source-timing holds

The source intentionally includes 7 very-low-motion holds (longest 1.367 s). Every frame is unique and decodes cleanly; these are visual holds, not repeated-frame stalls.

## Speech fitting

The user selected a locked 125.034-second source timeline. Natural clips were trimmed and fitted to their authored caption/dialogue windows; atempo was applied only as needed. Lip-sync windows and scene timing were not moved.

| Clip | Window (s) | Natural active (s) | Rate |
|---|---:|---:|---:|
| vo-01 | 1.935 | 3.312 | 1.748× |
| vo-02 | 3.935 | 4.695 | 1.205× |
| vo-03 | 2.516 | 3.932 | 1.588× |
| ifat-dialogue | 3.300 | 3.421 | 1.049× |
| vo-04 | 1.000 | 1.966 | 2.048× |
| vo-05 | 1.226 | 1.741 | 1.468× |
| vo-06 | 2.194 | 3.985 | 1.850× |
| vo-07 | 1.677 | 2.729 | 1.667× |
| vo-08 | 1.613 | 2.491 | 1.584× |
| vo-09 | 1.000 | 1.459 | 1.520× |
| vo-10 | 2.194 | 2.803 | 1.302× |
| vo-11 | 2.387 | 3.886 | 1.656× |
| vo-12 | 2.839 | 3.384 | 1.209× |
| vo-13 | 1.935 | 3.162 | 1.668× |
| vo-14 | 1.161 | 1.610 | 1.436× |
| vo-15 | 2.710 | 4.029 | 1.509× |
| matiur-dialogue | 1.650 | 2.469 | 1.533× |
| vo-16 | 2.839 | 3.776 | 1.349× |
| vo-17 | 3.097 | 4.262 | 1.394× |
| vo-18 | 3.097 | 3.655 | 1.196× |
| vo-19 | 4.839 | 6.572 | 1.369× |
| vo-20 | 2.258 | 3.575 | 1.612× |
| vo-21 | 1.806 | 3.695 | 2.092× |
| vo-22 | 2.129 | 3.283 | 1.572× |
| vo-23 | 1.935 | 2.324 | 1.226× |
| vo-24 | 1.226 | 1.747 | 1.473× |
| vo-25 | 2.581 | 3.106 | 1.223× |
| vo-26 | 4.774 | 5.595 | 1.182× |
| vo-27 | 1.290 | 2.511 | 2.009× |
| vo-28 | 5.613 | 7.904 | 1.418× |
| vo-29 | 1.806 | 2.703 | 1.530× |
| vo-30 | 3.484 | 4.542 | 1.319× |
| vo-31 | 4.129 | 5.748 | 1.406× |
| vo-32 | 3.484 | 5.155 | 1.497× |

## Notes

- Narrator direction: `voice-73`; Ifat: `voice-74`; Matiur: `voice-75`.
- Both dialogue recordings are the exact prior natural takes; fitted durations match the source face-animation windows.
- The synthesized SFX/ambience/music are rendered offline from the uploaded `audio-2.ts` and `script.ts`; the mix is ducked under speech.
- Seven short near-static source holds are documented in `qc/qc-summary.json`; none contains an exact repeated frame.
- Earlier Chagol Kando, Beiman Bondhu, and Morgue deliverables are unchanged.
