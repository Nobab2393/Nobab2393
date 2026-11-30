# সপ্তম টিকিট — ভাগ ১/৩

120.00 s · 1080×1920 (9:16) · 30 fps · H.264 + AAC · 20.7 MB · বাংলা, সাবটাইটেল নেই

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
At each clue the bed is gated to **exactly zero** for 0.55 s, then ramps back over
35 ms. Verified in the delivered file: RMS 0.0000 at 100.6 s and 109.1 s.

## Sync method

`LINES` in `film.py` is the single source of truth — every cut is derived from those
t0 values, so picture and narration cannot drift. Measured per-line RMS in the final
mp4: 0.090–0.110, i.e. within 1.22× across all eight lines, peak 0.847.

## Cast

All six suspects are silhouettes with rim light and two eye-glints; identity is
carried by posture only — Mehra clasps, Siam has his hands in his pockets, Rabea
sits with her eyes down, Harun checks his watch, Faria stands loose, Jalil clasps.

## What is missing (blocks exactly)

Lines 9–13 are written in `SCRIPT.md` but **not yet voiced** — the per-turn speech
cap ran out. `film.py` renders the picture for those beats (clue 2 card, the
scanner, the name reveal, Rabea's line) with the train bed only. Next turn: generate
`09_narr` … `13_narr`, add them to `LINES`, re-render.
