# STYLE.md — the standing visual style

**Status: binding.** Every future image, video frame and background in this repo uses
this style unless the user explicitly asks for a different one in that message.

Reference frame: `images/sonar_horin_celshaded.png` (2848×1600).
Palette below is **measured from that frame**, not chosen by eye.

---

## 1 · The look in one line

2D **cel-shaded** animation still. Flat blocks of solid colour, hard-edged cast shadows,
crisp dark outlines of varying weight. Anime background-painting sensibility.
**Two shading tones per surface, never a gradient.**

## 2 · Non-negotiables

| Rule | Why |
|---|---|
| No gradients, no airbrush, no soft blending | kills the cel look instantly |
| No 3D render, no photorealism, no depth of field blur | it is a drawing, not a render |
| Every surface gets at most **2 tones** (base + one shadow tone) | that is what "cel" means |
| Outlines are dark and **weight varies** — thick on near forms, fine on far | gives depth without shading |
| Shadows are hard-edged shapes, offset consistently by light direction | one light source per scene |
| Limited palette — target **8–14 colours** per frame | measured: the reference needs ~14 |

## 3 · Measured palette (sRGB)

### Cool — the default world
| Role | Hex | RGB |
|---|---|---|
| Deepest shadow / outline | `#011929` | 1, 25, 41 |
| Shadow tone | `#012c39` | 1, 44, 57 |
| Foreground dark (trunk) | `#022536` | 2, 37, 54 |
| Mid green | `#055460` | 5, 84, 96 |
| Foliage dark | `#033e43` | 3, 62, 67 |
| Mid teal | `#076b74` | 7, 107, 116 |
| Body teal | `#40c2c6` | 64, 194, 198 |
| Understory | `#40adab` | 64, 173, 171 |
| Haze / distance | `#58d7da` | 88, 215, 218 |
| Lit trunk | `#66e2eb` | 102, 226, 235 |
| Bright rim | `#84f5fb` | 132, 245, 251 |
| Highlight | `#e3f8ec` | 227, 248, 236 |

### Warm — the narrative accent
| Role | Hex | RGB |
|---|---|---|
| Deer / gold | `#fec15b` | 254, 193, 91 |
| Warm light band | `#eed398` | 238, 211, 152 |
| Ochre | `#c46d40` | 196, 109, 64 |
| Terracotta | `#d57742` | 213, 119, 66 |
| Cobalt (denim) | `#174fc3` | 23, 79, 195 |

### The rule that gives it force
**Cool fills the frame; warm is rationed.** In the reference, warm is only the deer,
the light shafts and the boy's satchel — roughly 10 % of the frame. That scarcity is
what makes the subject read. Never spread the warm tones evenly.

## 4 · Composition habits from the reference

- **Three depth planes, clearly separated by value**, not by blur: near form very dark,
  mid plane mid-tone, distance the lightest.
- **A dark foreground element occludes part of the subject** (here, the near trunk
  cutting across the deer). Depth without blur.
- **Diagonals for light.** Light shafts run at a consistent angle; nothing is lit frontally.
- **Subject isolation by temperature**, not by size — the deer is large *and* warm.
- **Deliberate scale licence**: a symbolic subject may be drawn larger than perspective
  allows. In the reference the deer is bigger than it should be at that depth. Keep this
  when the subject is meant to feel not-quite-natural.

## 5 · How to write the prompt

Always open with the medium, then the subject, then the light, then the palette rule.
This exact wording produced the reference frame:

> 2D cel-shaded animation still, widescreen 16:9 cinematic composition. […] Strict
> cel-shaded rendering: flat blocks of solid colour with no gradients, hard-edged cast
> shadows with a single flat shadow tone, crisp dark outlines of varying weight, anime
> background-painting sensibility, two-tone shading only. No photorealism, no soft
> airbrush, no 3D rendering. Limited palette of maybe eight colours. Strong value
> separation between the warm subject and the cool environment.

Keep the negative list — `no photorealism, no soft airbrush, no 3D rendering` — it is
doing real work.

## 6 · Applying it to the existing pipeline

Our Python renderer (`rig.py`, `char.py`, `bt.py`, `bg.py`, `lesson/lbg.py`) is *already*
flat-fill line art, so it is close — but it currently lacks:

1. **A single hard shadow tone per surface.** Add one offset silhouette pass per figure
   instead of shading.
2. **Outline weight variation** with depth. Near figures get a heavier stroke.
3. **The palette discipline above.** `lbg.py`/`hbg.py` use their own warm palettes; a
   cel-shaded scene should be built from §3.
4. **Value separation by plane.** Push the foreground a full step darker.

Do these in a `cel.py` helper and have the film modules import it, rather than copying
palette constants into each film.
