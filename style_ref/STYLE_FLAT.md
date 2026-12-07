# ফ্ল্যাট কার্টুন — house style (locked, 2026-11-23)

The look of `style_ref/cast_sheet.png`. This file is the contract: any future
film in this style must satisfy every number here. Deviating without saying so
in the commit message is a bug, not a choice.

## Palette

Sampled from the reference sheet, not guessed.

| role | hex | rgb | notes |
|---|---|---|---|
| ink | `#2B2018` | 43,32,24 | every outline, 100% opaque |
| ink_soft | `#1E1612` | 30,22,18 | deep features: pupils, hair mass edge |
| page | `#191919` | 25,25,25 | the dark ground the cards sit on |
| paper | `#F4F1E8` | 244,241,232 | Dadu's kurta, Tuhin's shirt |
| skin | `#B98259` | 185,130,89 | Dadu (darker, weathered) |
| skin2 | `#C68A5E` | 198,138,94 | Meena, Mithu |
| skin3 | `#D09A6E` | 208,154,110 | Tuhin |
| skin4 | `#A56A44` | 165,106,68 | Rahim (deepest) |
| green | `#2E7D5B` | 46,125,91 | Rahim's kurta, Meena's sari field |
| mint | `#8FD0AE` | 143,208,174 | Meena's sari, secondary field |
| red | `#C8372D` | 200,55,45 | gamchha, sari half, bindi |
| maroon | `#7A2B24` | 122,43,36 | the darker red fold in Dadu's gamchha |
| blue | `#2B4C9B` | 43,76,155 | Tuhin's tie |
| mustard | `#E8B53C` | 232,181,60 | Mithu's top, Tuhin's stripe |
| gold | `#E8A53C` | 232,165,60 | the lighter mustard used on Tuhin |
| lilac | `#E6E0F3` | 230,224,243 | card ground |
| pink | `#F6D9E3` | 246,217,227 | card ground |
| cyan | `#D8EEF2` | 216,238,242 | card ground |

Card grounds are used at full saturation, one per character, and never behind
another character's card.

## Line

Two weights only. Measured: a 9 px stroke at 1400 px sheet width.

- **primary** = 0.0064 x frame width. At 1080 wide that is **7 px**; at 1920 it
  is 12 px. Every silhouette, every limb, every feature outline.
- **secondary** = 0.0028 x frame width. At 1080 that is **3 px**. Interior
  detail only: fabric weave, glasses rims, hair separations, dashes on a
  gamchha. Never on a silhouette.
- Colour is always `ink`. No coloured outlines, anywhere.
- Caps: round. Joins: round. There is no tapering — this is a marker, not a nib.

## Shape

- **Everything is a closed shape with a fill.** Nothing is a bare line.
- Corner radius on panels: **22 / 1400** of sheet width, scaled to the frame.
- Heads are **1.75 : 1** (taller than wide) above the jaw, on everyone.
- Eyes: two filled ovals, **ink**, no white highlight, no lid line. Width
  ≈ 0.055 x head width, gap ≈ 0.42 x head width.
- Brows: short strokes **above** the eye, angled 8-14° outward-down for worry,
  level for calm. Never touching the eye.
- Mouth: a small filled shape in `ink` or a tint thereof. Smile arcs are the
  ONLY curved line in a face; no lips, no teeth, no tongue.
- Noses: a short vertical tick or none at all. Never a modelled nose.
- Cheeks: soft blush ovals at 55% opacity, only on the child.
- Ears: half-ovals clamped to the head edge, skin fill, ink outline.
- Bodies are **purely frontal**. No three-quarter turns, no perspective. Depth
  comes from overlap and from the card ground, never from a vanishing point.
- Hands: mitten shapes with a thumb break, never five fingers.
- Feet: rounded blocks, no toes, hidden behind clothing hems.

## Composition

- One character per card, centred, cropped at the chest.
- Card ground = that character's flat colour. Page ground = `#191919`.
- Name in white, title-case, sans; role beneath in 55% white. Not part of the
  film — the film uses no captions in this style unless asked.

## Motion (this style's rules, not the paper style's)

- Frontal only, so motion is **vertical squash, horizontal sway, and rotation
  at the neck and hips.** Never a walk that implies foreshortening.
- **Two-frame holds on gestures**, continuous on breath. The style is a
  children's cartoon: gestures snap and hold, they do not ease in and out.
- Blink every 2.2-3.4 s, irregular. Two frames shut.
- Mouth: 3 states only — closed, half, open. Selected from the voice envelope,
  never interpolated. Interpolating gives a chewing motion.
- Hair, sari hems and gamchha ends are separate pieces with a 2-frame lag
  behind the body: the only "secondary animation" the style permits.
- No motion blur, no camera shake, no grain. The style is clean. That is the
  point of it.

## What this style cannot do

Say this out loud before promising anything: frontal flat vector cannot turn a
character around, cannot carry a camera through a space, and cannot show a
profile convincingly. Stories for this style must be written so nobody turns.
