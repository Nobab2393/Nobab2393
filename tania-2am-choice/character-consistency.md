# Character identity lock — Tania / Meem

## Correction applied

The independently generated lead pose images are no longer used by the film, acting test, thumbnail or character sheet. Each lead now has **one canonical full-body base**:

- Tania: `art/tania-base.png`
- Meem: `art/meem-base.png`

`art_rig.assemble()` always builds that base. The old pose-morph path has been removed. Only these registered layers change:

1. eyes, eyelids, eyebrows and mouth;
2. two cutout arm layers rotating around fixed shoulder pivots;
3. small head tilt and planted breathing scale;
4. fixed per-location scene lighting and contact shadow.

Face geometry, body proportions, hair silhouette, outfit construction and costume colours are not regenerated or morphed.

## Evidence

- `character-sheet.png` — six expression states per lead, built from the same base.
- `identity-lock.png` — neutral-background, common-footline comparison of all six states.
- `tania-consistency.png` — eight decoded frames from the encoded main film.
- `meem-consistency.png` — six decoded frames from the encoded main film.
- `acting-test-contact.png` — twelve moments from the eight-second acting test.
- `identity-audit.json` — source hashes and mechanical identity measurements.

The canonical torso/outfit layer has one unique hash per character across all gestures. The lit central-torso comparison has **0.0 pixel MAE** between neutral and shocked/gesture states in the same location. Lighting is now sampled once per location rather than from the moving character box, so pose changes cannot change costume colour.

## Film timing and acting

- Scene cuts enter with the intended gesture already settled.
- Within-shot gesture transitions use a 0.48-second eased move.
- Natural full blinks recur every 2–4 seconds; the closed phase is 1–2 frames.
- Meem's mouth is driven by the actual Meem voice waveform and closes between sounds.
- Feet and ground contact remain planted. Travel is by clean cuts.
- The loop master's final decoded frame matches frame one within normal video-compression tolerance.

These are production and technical checks, **not a claim of subjective visual approval**.
