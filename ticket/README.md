# সপ্তম টিকিট — ভাগ ১/৩

124.00 s · 1080×1920 (9:16) · 30 fps · H.264 + AAC · 20.6 MB · বাংলা, সাবটাইটেল নেই

`output/saptam_ticket_part1.mp4`

## Decisions

| | |
|---|---|
| Aspect | 9:16 — phone-first, one figure at a time |
| Voice | **one narrator only** (SI Kabir); Rabea's line is read by him, off-screen |
| Mood | cold teal, per `STYLE.md`; warm is only the lamp and the scanner |
| Hook | **cold open** — the body is on screen at 0:00, silence for 6 s |
| Length | 120 s exactly |
| Animation | **only eyes blink and bodies gesture** — no mouth, no lip sync |

## The signature

The train rhythm is synthesised, not sampled, so it can be cut sample-accurately.
At each clue the bed is gated dead, then ramps back over 35 ms.

**Gate placement is measured, not typed.** Hand-timed gates kept landing on speech:
the mp3 clips carry ~0.34 s of leading silence, and the script's sentence breaks are
not where the TTS put them. So `gate_on_silence()` now finds voice-inactive stretches
in the narration bus with a 0.01 s envelope, and snaps each requested gate to the
middle of the best pause within ±2.6 s. It prints every move.

Verified in the delivered file — three hard silences, all 0.5 s:

| gate | window | max RMS |
|---|---|---|
| 1 | 77.85 – 78.40 s | < 0.004 |
| 2 | 90.90 – 91.40 s | < 0.004 |
| 3 | 103.65 – 104.15 s | < 0.004 |

## Sync method

`LINES` in `film.py` is the single source of truth — every cut is derived from those
t0 values, so picture and narration cannot drift. Measured per-line RMS in the final
mp4: 0.090–0.110, i.e. within 1.22× across all eight lines, peak 0.847.

## Cast

All six suspects are silhouettes with rim light and two eye-glints; identity is
carried by posture only — Mehra clasps, Siam has his hands in his pockets, Rabea
sits with her eyes down, Harun checks his watch, Faria stands loose, Jalil clasps.

## Timeline (all 14 lines voiced)

| # | t | line |
|---|---|---|
| 1 | 6.0 | cold-open narration |
| 2 | 20.5 | Niladree Express, cabin 4 |
| 3 | 28.0 | the door, the pen |
| 4 | 47.0 | "আমি এসআই কবির" |
| 5–6 | 53.0 / 63.0 | the six suspects |
| 7–8 | 71.2 / 75.9 | "লাশ মিথ্যা বলে না" |
| 9 | 78.3 | clue one |
| 10 | 91.6 | clue two |
| 11 | 102.6 | clue three |
| 12 | 110.8 | the name |
| 13 | 116.1 | "ভৈরবে, ভোর তিনটায়" |
| 14 | 120.4 | Rabea: "আপনি তো পুরো রাত…" |

All cut boundaries are derived from `LINES`, never typed in twice.
