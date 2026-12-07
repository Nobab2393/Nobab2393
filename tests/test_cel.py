"""Guard rails for STYLE.md.

The cel look has four properties that are easy to lose accidentally and easy to
check mechanically. These tests exist so a future film cannot silently drift into
gradients, a drifting palette, or shadows falling the wrong way.

Run: .venv/bin/python -m pytest tests/test_cel.py -q
"""
import numpy as np
import pytest
from PIL import Image, ImageDraw

import cel


def figure(w=400, h=400):
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse([170, 60, 230, 120], fill=255)
    d.rectangle([180, 120, 220, 330], fill=255)
    return mask


# ---------------------------------------------------------------- palette

def test_palette_is_a_small_flat_set():
    """STYLE.md §3 is a fixed list, not a vibe."""
    total = len(cel.COOL) + len(cel.WARM)
    assert 12 <= total <= 20, f"palette drifted to {total} colours"


def test_every_cool_base_has_a_single_shadow_tone():
    """Two tones per surface is the definition of cel shading."""
    for name in ("body", "understory", "haze", "trunk_lit", "mid"):
        base = cel.COOL[name]
        sh = cel.shadow_of(base)
        assert sh != base, f"{name} has no shadow tone"
        assert sh in cel.COOL.values() or sh in cel.WARM.values(), \
            f"{name} shadow is off-palette: {sh}"


def test_shadow_tone_is_darker_than_base():
    for base in (cel.COOL["body"], cel.COOL["haze"], cel.WARM["gold"]):
        base_l = sum(base) / 3
        sh_l = sum(cel.shadow_of(base)) / 3
        assert sh_l < base_l, "a shadow tone must be darker than its base"


# ---------------------------------------------------------------- shadows

def test_shadow_falls_away_from_the_light():
    """Light is upper-right, so the shadow must land left and below."""
    m = figure()
    sh = np.asarray(cel.cast_shadow(m, ground=330, light=(1.0, -1.0), reach=1.0))
    ys, xs = np.nonzero(sh > 127)
    body_ys, body_xs = np.nonzero(np.asarray(m) > 127)
    assert xs.mean() < body_xs.mean(), "shadow fell toward the light"
    assert ys.mean() > body_ys.mean(), "shadow is not on the ground"


def test_shadow_is_a_filled_shape_not_a_hairline():
    """The row-projection version collapsed to ~1 px; an affine squash does not."""
    sh = np.asarray(cel.cast_shadow(figure(), ground=330, reach=1.0))
    rows = (sh > 127).sum(axis=1)
    rows = rows[rows > 0]
    assert len(rows) >= 8, f"shadow is only {len(rows)} rows tall — it collapsed"


def test_empty_mask_is_safe():
    sh = cel.cast_shadow(Image.new("L", (50, 50), 0))
    assert np.asarray(sh).max() == 0


# ---------------------------------------------------------------- outline

def test_outline_thins_with_depth():
    near, mid, far = (cel.outline_width(d) for d in (0.0, 0.5, 1.0))
    assert near > mid > far
    assert near <= 4.0 and far >= 0.8, "stroke weights outside usable range"


def test_stroke_only_marks_the_boundary():
    m = figure()
    out = cel.stroke(Image.new("RGBA", m.size, (0, 0, 0, 0)), m, 0.1)
    a = np.asarray(out)[..., 3]
    assert a.max() == 255, "no outline drawn"
    assert (a > 0).sum() < (np.asarray(m) > 0).sum() * 0.9, \
        "stroke filled the shape instead of outlining it"


# ---------------------------------------------------------------- composition

def test_warm_stays_rationed():
    """STYLE.md §3: warm is about a tenth of the frame. Cool must dominate."""
    W, H = 640, 360
    img = Image.new("RGB", (W, H), cel.COOL["haze"])
    d = ImageDraw.Draw(img)
    d.rectangle([300, 120, 360, 330], fill=cel.WARM["gold"])
    report = cel.audit(img)
    assert report["warm_share"] < 0.15, "warm accent has spread across the frame"


def test_frame_stays_within_the_colour_budget():
    W, H = 640, 360
    img = Image.new("RGBA", (W, H), cel.COOL["haze"] + (255,))
    d = ImageDraw.Draw(img)
    for i in range(5):
        d.rectangle([60 + i * 110, 0, 86 + i * 110, H], fill=cel.COOL["deep"] + (255,))
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).rectangle([280, 150, 330, 330], fill=255)
    img = cel.shade(img, m, ground=330, colour=cel.COOL["shadow"])
    img = cel.stroke(img, m, 0.1)
    body = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    body.paste(cel.WARM["gold"] + (255,), (0, 0), m)
    img = Image.alpha_composite(img, body)
    assert cel.palette_size(img.convert("RGB")) <= 24, "a gradient crept in"


# ---------------------------------------------------------------- light

def test_shafts_are_hard_edged_polygons():
    """Cel light bands have no falloff — the alpha histogram must be nearly binary."""
    sh = cel.light_shafts((400, 300), count=3, alpha=120)
    a = np.asarray(sh)[..., 3]
    on = (a > 60).sum()
    assert on > 0, "no shafts drawn"
    strong = (a > 110).sum()
    assert strong / on > 0.9, "shaft edges are feathered"
