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


---

# ভাগ ২ / ৩ — "আলিবাই"

`output/saptam_ticket_part2.mp4` · 124.00 s · 1080×1920 · 30 fps · 22.4 MB

## What changed structurally

Part 1 typed its timeline by hand and paid for it: the gates landed on speech three
times. Part 2 computes it. `film2.py` holds only **durations**; every start time and
every shot boundary is derived from them at import:

```python
GAPS = [...]          # the only numbers a human chooses
_starts, _t = [], COLD
for _i, _d in enumerate(VO_DUR):
    _starts.append(round(_t, 2))
    _t += _d + GAPS[_i]
B = {"contra": LINES[1]["t0"], "scan": LINES[2]["t0"], ...}
```

Run `python -c "import film2"` and the whole film's schedule prints. A retime cannot
desync the picture, because the picture *is* the retime.

## Measured

| check | result |
|---|---|
| duration | 124.00 s (2:04) |
| all 10 narration lines present | 10/10 |
| line level spread | 0.0778 – 0.1006 (1.29×) |
| peak | 0.362 (no clipping) |
| signature silences | 44.30–44.90, 58.10–58.60, 69.00–69.50 s |
| palette audit | 5–12 colours per background, 0 % warm |

## New rooms (all in `tkt_bg.py`)

`vestibule` (sealed cabin-4 door) · `night` (the aisle after hours) · `latch` (vent +
wire + bolt, macro) · `gate` (Bhairab turnstile) · `far` (the end of the aisle)

`far` is built as **five variants** (`far0`…`far4`) that differ only in how many wall
lamps are lit. The climax hard-cuts between them, so a lamp going out is a new
background, never a painted-over patch. That was the fix after three failed attempts
to erase a lamp in-frame — every one of them left a visible blob, because a patch
cannot reproduce the grain, vignette and perspective of the plate it sits on.

## Known limits (stated, not hidden)

- Still not Blender. `bpy` needs an X/OpenGL context; this box has none. The film is
  drawn with PIL per frame. Saying "Blender" would be a lie.
- Gesture is pose animation on a silhouette, not skeletal rigging. There is no
  in-betweening library here; every pose is a function of `t`.
- No lip sync anywhere, by design — the brief says eyes and bodies only.


---

# ভাগ ৩ / ৩ — "আয়না" (সম্পূর্ণ)

`output/saptam_ticket_part3.mp4` · 124.00 s · 1080×1920 · 30 fps · 21.2 MB

| check | result |
|---|---|
| duration | 124.00 s |
| narration lines | 10/10 |
| line level spread | 0.0878 – 0.1064 (1.21×) |
| peak | 0.395 (no clipping) |
| signature silences | 73.65–74.20, 88.10–88.70, 99.80–100.35 s |
| palette audit | 9–17 colours per background, warm ≤ 0.08 % |

## The three bugs this part cost

1. **Length.** Part 3's read was far slower than parts 1–2 (122 s of speech for 10
   lines vs 115 s for 10). Fixing it by cutting story was not acceptable, so the
   narration was re-timed to 1.08× — same words, same voice, tighter. Recorded
   into `vo3t/` and measured again rather than reusing the slow files.
2. **A caption that lied.** The mirror shot said "সে হাসছে।" while the reflection had
   no mouth. The film's own rule is eyes-and-bodies only, so a full mouth would break
   it — the compromise is `ch.smile()`: one curved line, only on that face, only in
   the last five seconds.
3. **Bengali type collides vertically.** A title row spaced by `size * 1.55` put
   "ভাগ ৩ / ৩" *inside* "সপ্তম টিকিট", because Bengali ascenders reach above the em
   box. Rows are now spaced in absolute pixels. This is a general trap for this
   project, not a one-off.

Also: `✕` renders as tofu in Noto Sans Bengali — never use a non-Bengali glyph in a
caption, use an em dash and draw any mark you actually need.

## The trilogy

| file | length | lines | gates |
|---|---|---|---|
| `output/saptam_ticket_part1.mp4` | 124.00 s | 14 | 3 |
| `output/saptam_ticket_part2.mp4` | 124.00 s | 10 | 3 |
| `output/saptam_ticket_part3.mp4` | 124.00 s | 10 | 3 |
| **total** | **372.00 s** | **34** | **9** |


---

# Cel shading: made real, not claimed

The trilogy was built from STYLE.md's palette, and `cel.py` was full of the right
helpers — `cast_shadow`, `shade`, `stroke`, `outline_width`. **No film called any of
them.** Only the unit tests did. So every frame was one flat tone with a rim light:
on-palette, but a cut-out, not a cel drawing. The palette audit could not catch it,
because a one-tone figure is *inside* the colour budget by definition.

Three things were added, and each is now guarded by a test in `tests/test_tkt_style.py`:

1. **A second body tone** (`tkt_char._terminator`). The shadow side is the silhouette
   minus a copy displaced toward the light — one hard shape, one step of value.
2. **A cast shadow** on the floor plane, short and hard (`reach=0.15`). The first
   attempt used `reach=0.30` and read as a blurred drop shadow, which STYLE.md
   explicitly forbids.
3. **An outline of varying weight** (`cel.stroke`), painted *before* the rim, so the
   light eats the line on its own side — the way a cel painter draws it.
4. **Background floor bands** (`tkt_bg._under_shadow`) so rooms receive light instead
   of reading as wallpaper.

## The bug the test caught

`_sink()` first lerped the body colour toward `COOL["void"]`. Measured: base
`(6,18,26)` sums to 50, the "shadow" `(3,22,34)` sums to **59** — the shadow was
*lighter* than the body, because `#011929` carries more green and blue. A cel shadow
is a value step, so it now scales the channels down. Without `test_shadow_tone_is_darker_than_body`
this would have shipped as invisible shading.

## The other lesson

`test_figure_has_two_tones` initially asserted both tones were visible across the whole
1080×1920 frame. That can never pass: a figure is a few percent of a 9:16 frame. The
test was wrong, not the code — it now measures the band against the figure's own
silhouette.

All three films were re-rendered after the style change; the old files were deleted
by the renderer, not kept alongside.


---

# Anime pass + the script's own text

The user asked for "still more anime", then confirmed three things: the cliffhanger
card goes in **part 1 only**, and all three on-screen texts the original script
specifies should be added.

## What "more anime" meant, concretely

| change | why it reads as anime |
|---|---|
| `cel.light_shafts` finally called (`tkt_bg._shafts`) | hard-edged diagonal light bands, no falloff — the single strongest background-painting signature |
| `tkt_char.ink()` | an even, hard outline at ~6 px instead of a 2 px depth-scaled stroke |
| bigger terminator (`height * 0.085`) | anime blocks shadow as a large share of the form |
| heavier cast shadow, still `reach=0.15` | short and hard, not a blur |

**Why not `cel.stroke`:** it uses `MaxFilter`, which rounds corners because it grows a
square kernel. Fine at 2 px, visibly beady at 6 px. `ink()` does one isotropic
dilation instead, so corners stay corners.

## Two bugs the render exposed

1. **`ink()` called `MaxFilter` twice** — a copy-paste. Identical pixels, double the
   cost: 495 ms/frame to 5 s/frame, which turned a 12-minute render into an hour.
   Caught by watching the frame counter, not by reading the code.
2. **The palette guard caught the anime pass.** Adding shafts to the mirror room
   pushed it to 15 colours; `test_palette_stays_within_budget` failed and the shafts
   came out of that one room. This is the test doing exactly its job.

## The text, and the honest limit

The script asks for three on-screen lines. All three exist now:
`রাত ২:১৭` (cold open), `ভৈরব স্টেশন, রাত ৩:০০` (coach shot), and the name reveal.

The cliffhanger card, though, **has 0.61 s, not the 1 s the script implies.** Doing the
arithmetic: Rabea's line ends at 123.39 and the film ends at 124.00. There is no
second to find anywhere else in the last act — L12, L13 and L14 already tile the
space from 110.80. So instead of faking it:

- the 0.42 s of trailing room tone was trimmed off `13a_narr` (3.52 → 3.12 s;
  **no speech removed**), and
- the card fades **over** Rabea's held frame rather than cutting to black.

A separate card shot would read as a glitch at 0.6 s. A caption over her face reads.
