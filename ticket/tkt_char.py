"""tkt_char.py — the cast, as rim-lit silhouettes in a cold train.

The brief is specific: **only the eyes blink and the body gestures.** No lip sync,
no mouth. Everyone is a near-black shape with a teal rim, and the only thing that
carries emotion is where the eye-glints point and whether they are open.

That is not a shortcut — it is the correct choice for a 9:16 mystery. The audience
cannot read a face, so they lean in and read the silence instead.
"""

from __future__ import annotations

import math

from PIL import Image, ImageChops, ImageDraw, ImageFilter

import cel

C = cel.COOL
Wm = cel.WARM

W, H = 1080, 1920


def _sink(rgb, factor=0.45):
    """The shadow tone: the base colour stepped *down* in value.

    Not a lerp toward `void` — measured, that lands on (3, 22, 34), whose channel
    sum is HIGHER than the base, so the "shadow" was lighter than the body. A cel
    shadow is a value step, so scale the channels down and let the hue ride along.
    """
    return tuple(int(round(c * factor)) for c in rgb)


def silhouette(kind, cx, base, scale, hands="sides", lean=0.0, phase=0.0,
               reach=0.0):
    """The figure's mask alone — for callers that need to ink or shade it themselves."""
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    if kind == "seated":
        _seated(d, cx, base, scale, lean=lean, arms=hands)
    elif kind == "walking":
        _walking(d, cx, base, scale, phase)
    else:
        _standing(d, cx, base, scale, hands=hands, reach=reach)
    return m


def ink(img, mask, weight=6, colour=None):
    """Anime ink line: a hard, even outline around the whole silhouette.

    `cel.stroke` uses MaxFilter, which rounds corners because it grows a square
    kernel — fine for a 2px line, visibly beady at anime weight. Dilating each axis
    separately keeps corners square and edges crisp.
    """
    # One MaxFilter, not two: the second call was a copy-paste that doubled the cost
    # of every frame for no visual change (the set of pixels is identical).
    grown = mask.filter(ImageFilter.MaxFilter(weight * 2 + 1))
    band = ImageChops.subtract(grown, mask)
    layer = Image.new("RGBA", mask.size, tuple(colour or cel.COOL["void"]) + (0,))
    layer.putalpha(band)
    return Image.alpha_composite(img, layer)


def _terminator(mask, light=(6, -5)):
    """The hard edge between a figure's lit and shadowed tone.

    Take the silhouette, subtract a copy of it displaced *towards the light*: what
    is left is the band that the light does not reach. That is exactly how a cel
    painter blocks a shadow — one hard shape, one step of value, no falloff.
    """
    from PIL import ImageChops
    dx, dy = light
    # displace proportionally to the figure, so small background figures get a
    # proportionally small shadow instead of a stripe wider than their body
    bbox = mask.getbbox()
    if bbox is None:
        return mask
    height = bbox[3] - bbox[1]
    k = max(1.5, height * 0.085)
    shifted = mask.transform(mask.size, Image.AFFINE,
                             (1, 0, -k, 0, 1, -k * 0.55), resample=Image.NEAREST)
    return ImageChops.subtract(mask, shifted)


def _rim(img, mask, colour, width=9, offset=(6, -5)):
    """A crescent of light on one edge only.

    The first version dilated the difference with a MaxFilter, which spread the light
    all the way round and read as a white outline. A rim is a *crescent*: take the
    silhouette, subtract a copy shifted toward the light, keep what is left.
    """
    from PIL import ImageChops
    shifted = mask.transform(mask.size, Image.AFFINE,
                             (1, 0, -offset[0], 0, 1, -offset[1]),
                             resample=Image.NEAREST)
    band = ImageChops.subtract(mask, shifted).filter(ImageFilter.GaussianBlur(1.1))
    layer = Image.new("RGBA", mask.size, colour + (0,))
    layer.putalpha(band)
    return Image.alpha_composite(img, layer)


def smile(draw, cx, cy, half_w=34, dip=7, colour=(176, 232, 228), width=5):
    """The one expression the film allows on a face: a line, curved up.

    Nothing else about the head changes. A mouth would break the rule that the
    cast has no faces beyond their eyes; a single hard line, and only when it is
    the point of the shot, does not.
    """
    pts = []
    for i in range(17):
        u = -1 + 2 * i / 16
        pts.append((cx + u * half_w, cy + dip * (u * u) - dip * 0.35))
    draw.line(pts, fill=colour + (255,), width=width, joint="curve")


def eyes(draw, cx, cy, gap=15, size=5.2, look=(0.0, 0.0), blink=0.0):
    """Two small glints — not a face you read, just proof of life.

    Deliberately small: at 9:16 on a phone these are a few dozen pixels, and a big
    cartoon eye breaks the thriller register immediately.
    """
    for sgn in (-1, 1):
        ex = cx + sgn * gap
        ey = cy
        if blink > 0.72:
            draw.line([ex - size * 1.2, ey, ex + size * 1.2, ey],
                      fill=(118, 182, 184), width=max(2, int(size * 0.55)))
            continue
        hgt = max(1.0, size * (1.0 - blink))
        px = ex + look[0] * size * 0.9
        py = ey + look[1] * hgt * 0.8
        draw.ellipse([px - size, py - hgt, px + size, py + hgt], fill=(3, 12, 16))
        draw.ellipse([px - size * 0.52, py - hgt * 0.62,
                      px + size * 0.52, py + hgt * 0.30], fill=(186, 230, 228))
        draw.ellipse([px - size * 0.22, py - hgt * 0.5,
                      px + size * 0.06, py - hgt * 0.15], fill=(246, 255, 252))


def _seated(d, cx, base, scale, lean=0.0, arms="lap"):
    """A slumped man on a bunk. Head dropped, shoulders in."""
    s = scale
    hip = base - 150 * s
    # torso, tilted by `lean`
    d.polygon([(cx - 62 * s, hip),
               (cx + 62 * s, hip),
               (cx + 58 * s + lean * 26, hip - 210 * s),
               (cx - 50 * s + lean * 26, hip - 210 * s)], fill=255)
    # thighs forward, shins down
    d.polygon([(cx - 62 * s, hip), (cx - 40 * s, hip + 34 * s),
               (cx + 150 * s, hip + 34 * s), (cx + 168 * s, hip - 6 * s)],
              fill=255)
    d.polygon([(cx + 132 * s, hip + 30 * s), (cx + 168 * s, hip + 30 * s),
               (cx + 176 * s, hip + 150 * s), (cx + 140 * s, hip + 150 * s)],
              fill=255)
    # head
    hx = cx + 4 * s + lean * 30
    hy = hip - 244 * s
    d.ellipse([hx - 46 * s, hy - 52 * s, hx + 46 * s, hy + 52 * s], fill=255)
    # arms
    if arms == "lap":
        d.polygon([(cx + 46 * s, hip - 190 * s), (cx + 74 * s, hip - 180 * s),
                   (cx + 96 * s, hip - 40 * s), (cx + 70 * s, hip - 30 * s)],
                  fill=255)
        d.polygon([(cx - 46 * s, hip - 190 * s), (cx - 70 * s, hip - 178 * s),
                   (cx - 40 * s, hip - 44 * s), (cx - 16 * s, hip - 50 * s)],
                  fill=255)
    return hx, hy - 2 * s, s


def _standing(d, cx, base, scale, hands="sides", flip=False, reach=0.0):
    """A standing passenger in the aisle. `hands` = sides | pockets | clasp | up.

    `reach` (0..1) swings the arms forward — used for the gesture of patting a
    pocket and for the final point down the carriage.
    """
    s = scale * (-1 if flip else 1)
    ax = abs(s)
    hip = base - 300 * ax
    d.polygon([(cx - 62 * ax, hip), (cx + 62 * ax, hip),
               (cx + 56 * ax, hip - 250 * ax), (cx - 52 * ax, hip - 250 * ax)],
              fill=255)
    # legs
    d.polygon([(cx - 58 * ax, hip), (cx - 4 * ax, hip),
               (cx, base), (cx - 44 * ax, base)], fill=255)
    d.polygon([(cx + 10 * ax, hip), (cx + 62 * ax, hip),
               (cx + 56 * ax, base), (cx + 12 * ax, base)], fill=255)
    d.rectangle([cx - 52 * ax, base - 15 * ax, cx + 4 * ax, base], fill=255)
    d.rectangle([cx + 6 * ax, base - 15 * ax, cx + 64 * ax, base], fill=255)
    # head + neck
    hx, hy = cx + 2 * s, hip - 300 * ax
    d.ellipse([hx - 46 * ax, hy - 52 * ax, hx + 46 * ax, hy + 52 * ax], fill=255)
    d.rectangle([hx - 16 * ax, hy + 44 * ax, hx + 16 * ax, hip - 240 * ax],
                fill=255)
    # arms
    if hands == "sides":
        for sgn in (-1, 1):
            d.polygon([(cx + sgn * 54 * ax, hip - 240 * ax),
                       (cx + sgn * 74 * ax, hip - 236 * ax),
                       (cx + sgn * 78 * ax, hip - 46 * ax),
                       (cx + sgn * 56 * ax, hip - 46 * ax)], fill=255)
    elif hands == "pockets":
        for sgn in (-1, 1):
            d.polygon([(cx + sgn * 54 * ax, hip - 240 * ax),
                       (cx + sgn * 72 * ax, hip - 232 * ax),
                       (cx + sgn * 44 * ax, hip - 120 * ax),
                       (cx + sgn * 30 * ax, hip - 128 * ax)], fill=255)
    elif hands == "up":
        for sgn in (-1, 1):
            d.polygon([(cx + sgn * 54 * ax, hip - 240 * ax),
                       (cx + sgn * 80 * ax, hip - 232 * ax),
                       (cx + sgn * (66 + 40 * reach) * ax, hip - 150 * ax + reach * 26 * ax),
                       (cx + sgn * 44 * ax, hip - 158 * ax)], fill=255)
    elif hands == "clasp":
        d.polygon([(cx - 62 * ax, hip - 236 * ax), (cx - 30 * ax, hip - 210 * ax),
                   (cx + 26 * ax, hip - 196 * ax), (cx + 20 * ax, hip - 172 * ax),
                   (cx - 34 * ax, hip - 186 * ax), (cx - 68 * ax, hip - 210 * ax)],
                  fill=255)
    return hx, hy, ax


def _walking(d, cx, base, scale, phase=0.0):
    """Walking silhouette with a simple two-beat swing."""
    s = scale
    hip = base - 300 * s
    swing = math.sin(phase) * 40 * s
    d.polygon([(cx - 58 * s, hip), (cx + 58 * s, hip),
               (cx + 52 * s, hip - 250 * s), (cx - 50 * s, hip - 250 * s)],
              fill=255)
    d.polygon([(cx - 50 * s, hip), (cx - 4 * s, hip),
               (cx - 6 * s + swing, base), (cx - 46 * s + swing, base)],
              fill=255)
    d.polygon([(cx + 6 * s, hip), (cx + 52 * s, hip),
               (cx + 48 * s - swing, base), (cx + 8 * s - swing, base)],
              fill=255)
    hx, hy = cx, hip - 300 * s
    d.ellipse([hx - 44 * s, hy - 50 * s, hx + 44 * s, hy + 50 * s], fill=255)
    return hx, hy, s


def echo_mask(cx, base, scale, offset=34.0, hands="sides"):
    """A second copy of the standing body, displaced — a shape that is *almost* you.

    Part 2 ends on a man at the end of the aisle who has the narrator's face. The
    effect only works if the audience recognises the outline, so the far figure is
    drawn with the same routine and then split in two: one solid, one displaced and
    dimmer. Two bodies, one silhouette.
    """
    mask = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(mask)
    _standing(d, cx + offset, base, scale, hands=hands)
    _standing(d, cx - offset * 0.55, base, scale, hands=hands)
    return mask


# --------------------------------------------------------------------------
# public: draw a character into a frame
# --------------------------------------------------------------------------

def figure(bg, kind="standing", cx=540, base=1500, scale=1.0, rim=(150, 224, 220),
           look=(0.0, 0.0), blink=0.0, phase=0.0, hands="sides", lean=0.0,
           rim_offset=(7, -6), reach=0.0, ghost=0.0, body=(6, 18, 26), grin=0.0,
           cel_shade=True):
    """Composite one silhouette + rim + eyes onto `bg` (RGB). Returns a new RGB image."""
    base_img = bg.convert("RGBA")
    mask = Image.new("L", base_img.size, 0)
    d = ImageDraw.Draw(mask)

    if kind == "seated":
        hx, hy, s = _seated(d, cx, base, scale, lean=lean, arms=hands)
    elif kind == "walking":
        hx, hy, s = _walking(d, cx, base, scale, phase)
    elif kind == "ghost":
        hx, hy, s = _standing(d, cx, base, scale, hands=hands)
    else:
        hx, hy, s = _standing(d, cx, base, scale, hands=hands, reach=reach)

    # ---- cel shading -----------------------------------------------------
    # STYLE.md §2: every surface gets at most two tones. The silhouette had one,
    # so it read as a cut-out, not a drawing. The second tone is not a gradient —
    # it is the base colour stepped once, behind a hard terminator shape that sits
    # on the shadow side of the same light that draws the rim.
    # Two tones, but the *figure* stays the darkest thing in frame: STYLE.md §4 asks
    # for value separation by plane, and a silhouette is the near plane. So the shadow
    # tone is pushed below the base (toward the void colour) and the lit tone is the
    # base itself. Lifting the body instead turned it green and killed the silhouette.
    lit = tuple(body)
    dark = _sink(lit) if cel_shade else lit

    body_layer = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
    body_layer.paste(lit + (255,), (0, 0), mask)

    if cel_shade:
        shade_mask = _terminator(mask, light=rim_offset)
        shadow_layer = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
        shadow_layer.paste(tuple(dark) + (255,), (0, 0), shade_mask)
        body_layer = Image.alpha_composite(body_layer, shadow_layer)

    # ---- the shadow the figure actually throws ------------------------------
    # STYLE.md §2: shadows are hard-edged shapes, offset consistently by one light.
    # Drawn under the figure, on the floor it stands on, in the scene's shadow tone.
    if cel_shade:
        bbox = mask.getbbox()
        if bbox is not None:
            ground = bbox[3]
            # short and tight: a long reach reads as a blurred drop shadow, which is
            # the one thing STYLE.md forbids. A cel shadow is a compact hard shape.
            sh = cel.cast_shadow(mask, ground=ground, light=(1.0, -0.55),
                                 reach=0.15)
            floor = Image.new("RGBA", base_img.size, (0, 0, 0, 0))
            floor.paste(cel.COOL["void"] + (255,), (0, 0), sh)
            base_img = Image.alpha_composite(base_img, floor)

    out = Image.alpha_composite(base_img, body_layer)

    # ---- outline: thin on the lit edge, gone on the rim side ----------------
    # A full ring would flatten the figure back into a sticker. `stroke` is applied
    # first and the rim light is painted after it, so the light eats the line on the
    # side the light comes from — which is how a cel painter draws it.
    if cel_shade:
        bbox = mask.getbbox()
        if bbox is not None:
            near = (bbox[3] - bbox[1]) / 900.0      # big figure -> heavier line
            weight = int(round(cel.outline_width(1.0 - near, near=7.0, far=2.0)))
            out = ink(out, mask, weight=weight)

    # rim light on the upper-left edge
    out = _rim(out, mask, rim, width=9, offset=rim_offset)

    # eyes
    eye_layer = Image.new("RGBA", out.size, (0, 0, 0, 0))
    ed = ImageDraw.Draw(eye_layer)
    eyes(ed, hx, hy, gap=15 * s, size=5.2 * s, look=look, blink=blink)
    if grin > 0.02:
        smile(ed, hx, hy + 30 * s, half_w=26 * s * grin, dip=7 * s * grin,
              colour=(176, 232, 228), width=max(2, int(4.5 * s)))
    out = Image.alpha_composite(out, eye_layer)
    return out.convert("RGB")


def overlay_glow(img, x, y, r, colour, strength=0.22):
    """A soft lamp / screen bloom. The one place soft light is allowed is where a
    practical light is actually in frame."""
    arr = img.convert("RGBA")
    layer = Image.new("RGBA", arr.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([x - r, y - r, x + r, y + r], fill=colour + (int(255 * strength),))
    layer = layer.filter(ImageFilter.GaussianBlur(r * 0.55))
    return Image.alpha_composite(arr, layer).convert("RGB")
