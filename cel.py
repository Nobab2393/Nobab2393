"""cel.py — the cel-shaded look as code.

STYLE.md is the contract; this module is how the renderer keeps it. Every future
background and figure should be built through these helpers instead of hand-mixing
gradients, so the palette cannot drift between films.

The four things cel shading needs that ordinary flat-fill line art does not:

  1. at most two tones per surface (base + one shadow tone)
  2. a hard-edged shadow offset consistently from one light direction
  3. outline weight that varies with depth
  4. palette discipline — the colours in STYLE.md §3, nothing invented
"""

from __future__ import annotations

import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# --------------------------------------------------------------------------
# palette — measured from images/sonar_horin_celshaded.png
# --------------------------------------------------------------------------

COOL = {
    "void":       (1, 25, 41),      # deepest shadow, outline
    "shadow":     (1, 44, 57),      # the single shadow tone for cool surfaces
    "fg":         (2, 37, 54),      # near-trunk dark
    "deep":       (5, 84, 96),      # mid green
    "foliage":    (3, 62, 67),
    "mid":        (7, 107, 116),
    "body":       (64, 194, 198),
    "understory": (64, 173, 171),
    "haze":       (88, 215, 218),   # distance — never darker than this
    "trunk_lit":  (102, 226, 235),
    "rim":        (132, 245, 251),
    "highlight":  (227, 248, 236),
}

WARM = {
    "gold":       (254, 193, 91),   # the narrative subject
    "gold_shade": (196, 109, 64),
    "light":      (238, 211, 152),
    "ochre":      (196, 109, 64),
    "terracotta": (213, 119, 66),
    "cobalt":     (23, 79, 195),
}

#: the single shadow tone to use for each base colour in the cool family
SHADOW_OF = {
    COOL["body"]:       COOL["deep"],
    COOL["understory"]: COOL["mid"],
    COOL["haze"]:       COOL["understory"],
    COOL["trunk_lit"]:  COOL["mid"],
    COOL["rim"]:        COOL["body"],
    COOL["mid"]:        COOL["deep"],
    COOL["deep"]:       COOL["shadow"],
    COOL["foliage"]:    COOL["shadow"],
    COOL["fg"]:         COOL["void"],
    WARM["gold"]:       WARM["gold_shade"],
    WARM["light"]:      WARM["gold"],
    WARM["ochre"]:      WARM["gold_shade"],
}


def shadow_of(colour):
    """The one shadow tone for a base colour. Unlisted colours get a darkened copy,
    which is still a single flat tone — the rule is two tones, not two *palette* tones."""
    if colour in SHADOW_OF:
        return SHADOW_OF[colour]
    r, g, b = colour[:3]
    return (int(r * 0.62), int(g * 0.66), int(b * 0.72))


def darken(colour, f=0.62):
    return tuple(int(c * f) for c in colour[:3])


# --------------------------------------------------------------------------
# the shadow pass
# --------------------------------------------------------------------------

def cast_shadow(mask, ground=None, light=(1.0, -1.0), reach=0.55, colour=None):
    """Make the hard-edged shadow belonging to a silhouette mask.

    `mask` is an 'L' image: 255 where the figure is. `light` points **toward the
    light source** (y is down, so (1, -1) is upper-right). The shadow falls the
    opposite way and is sheared by `reach × the figure's height`, then flattened —
    the slab look of a cel shadow rather than a soft drop shadow.

    Returns an 'L' image the same size, 255 where the shadow lands.
    """
    w, h = mask.size
    arr = np.asarray(mask) > 127
    if not arr.any():
        return Image.new("L", (w, h), 0)

    ys, _ = np.nonzero(arr)
    height = ys.max() - ys.min() + 1
    # light points at the source, so the shadow goes the other way
    dx = -light[0] * reach * height
    dy = -light[1] * reach * height * 0.34

    # A 2D figure standing on the floor casts a shadow that is its own silhouette
    # squashed toward the ground and sheared sideways. Doing it row-by-row collapses
    # to a hairline (a 2D silhouette has one row per height); an affine transform
    # gives the filled quad cel animation actually draws, and it is O(1) per frame.
    squash = 0.30
    shear = -light[0] * reach * 0.85
    g = float(ground)
    # dest -> src, for Image.transform(AFFINE)
    a, b, c = 1.0, -shear / squash, shear * (1.30 / squash - 1.0) * g
    d, e, f = 0.0, -1.0 / squash, (1.30 / squash) * g
    return mask.transform((w, h), Image.AFFINE, (a, b, c, d, e, f),
                          resample=Image.NEAREST)


def shade(img, mask, ground=None, light=(1.0, -1.0), reach=0.55,
          colour=None, alpha=255):
    """Composite a cel shadow into `img` (RGBA) using `mask` as the caster."""
    sh = cast_shadow(mask, ground=ground, light=light, reach=reach)
    if alpha < 255:
        sh = sh.point(lambda v: v * alpha // 255)
    layer = Image.new("RGBA", img.size, (colour or COOL["shadow"]) + (0,))
    layer.putalpha(sh)
    return Image.alpha_composite(img, layer)


# --------------------------------------------------------------------------
# outline weight by depth
# --------------------------------------------------------------------------

def outline_width(depth, near=3.0, far=1.0):
    """Stroke width for a thing at `depth` (0 = near, 1 = far).

    Linear interpolation would put too much weight in the middle distance; the
    reference frame keeps far outlines hairline right up to about 0.6 then drops.
    """
    d = max(0.0, min(1.0, depth))
    eased = d ** 0.55
    return near + (far - near) * eased


def stroke(img, mask, depth, colour=None):
    """Outline a mask at a depth-appropriate weight."""
    w = outline_width(depth)
    r = max(1, int(round(w / 2)))
    grown = mask.filter(ImageFilter.MaxFilter(r * 2 + 1)) if r else mask
    band = np.clip(np.asarray(grown).astype(np.int16)
                   - np.asarray(mask).astype(np.int16), 0, 255).astype(np.uint8)
    layer = Image.new("RGBA", img.size, (colour or COOL["void"]) + (0,))
    layer.putalpha(Image.fromarray(band))
    return Image.alpha_composite(img, layer)


# --------------------------------------------------------------------------
# light shafts
# --------------------------------------------------------------------------

def light_shafts(size, angle=68.0, count=4, colour=None, alpha=150, spread=0.075):
    """The diagonal light bands from the reference frame.

    Cel-banded on purpose: each shaft is a solid polygon with a hard edge, no falloff.
    """
    w, h = size
    colour = colour or WARM["light"]
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rad = math.radians(angle)
    dx = math.sin(rad)
    for i in range(count):
        x0 = w * (i + 0.6) / (count + 0.6)
        width = w * spread * (0.55 + 0.16 * i)
        top = (x0, -h * 0.2)
        bottom = (x0 - dx * h * 1.4, h * 1.2)
        d.polygon([top,
                   (top[0] + width, top[1]),
                   (bottom[0] + width * 0.8, bottom[1]),
                   (bottom[0], bottom[1])],
                  fill=colour + (alpha,))
    return layer


# --------------------------------------------------------------------------
# palette audit — used by tests, so the rule cannot rot
# --------------------------------------------------------------------------

def palette_size(img, tolerance=24, min_share=0.0015):
    """How many colours a frame really *uses*, by area.

    A naive unique-pixel count measures speckle, not palette: anti-aliasing and film
    grain put ten thousand values in a five-colour drawing. What matters for the cel
    look is whether any large region sits off-palette, so small-cover colours are
    ignored and the rest are quantised coarsely.
    """
    a = np.asarray(img.convert("RGB")).reshape(-1, 3) // tolerance
    _, counts = np.unique(a, axis=0, return_counts=True)
    keep = counts >= max(1, min_share * counts.sum())
    return int(keep.sum())


def audit(img):
    """Return a short report: colour count and the share of the frame that is warm."""
    a = np.asarray(img.convert("RGB")).astype(np.int16)
    warm = ((a[..., 0] > a[..., 2] + 30) & (a[..., 0] > 120))
    return {
        "colours": palette_size(img),
        "warm_share": float(warm.mean()),
    }
