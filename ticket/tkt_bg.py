"""tkt_bg.py — the interior of the Niladree Express, in cel-shaded teal.

Every scene is a *room*, not a backdrop: the 9:16 frame is narrow, so depth has to
come from layers in front of the camera rather than width. STYLE.md rules apply —
flat tones, one shadow tone, hard edges, cool fills with warm rationed to the lamp
and the scanner.
"""

from __future__ import annotations

import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import cel

W, H = 1080, 1920

C = cel.COOL
Wm = cel.WARM


def _canvas(top, bottom):
    """A two-band sky — the only place a vertical split is allowed, because it is a
    hard-edged split, not a gradient."""
    img = Image.new("RGB", (W, H), top)
    d = ImageDraw.Draw(img)
    d.rectangle([0, int(H * 0.55), W, H], fill=bottom)
    return img


def _grain(img, amount=4, seed=1):
    rng = np.random.default_rng(seed)
    a = np.asarray(img).astype(np.int16)
    n = rng.integers(-amount, amount + 1, a.shape[:2], dtype=np.int16)[..., None]
    return Image.fromarray(np.clip(a + n, 0, 255).astype(np.uint8))


def _vignette(img, s=0.72):
    y, x = np.ogrid[:H, :W]
    cx, cy = W / 2, H / 2
    r = np.sqrt(((x - cx) / (W * 0.62)) ** 2 + ((y - cy) / (H * 0.62)) ** 2)
    v = np.clip(1 - s * np.clip(r - 0.30, 0, None) ** 1.35, 0, 1)
    a = np.asarray(img).astype(np.float32) * v[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


# --------------------------------------------------------------------------
# the sleeper cabin
# --------------------------------------------------------------------------

def cabin(seed=1):
    """Coach K-3, cabin 4. Bunk on the right, narrow aisle on the left, one lamp."""
    img = _canvas((10, 30, 42), (5, 20, 30))
    d = ImageDraw.Draw(img)

    # far wall + window
    d.rectangle([0, 0, W, int(H * 0.30)], fill=C["void"])
    win = [W * 0.18, H * 0.08, W * 0.82, H * 0.26]
    d.rectangle(win, fill=C["deep"], outline=C["shadow"], width=6)
    d.rectangle([win[0] + 14, win[1] + 14, win[2] - 14, win[3] - 14], fill=(6, 46, 62))
    # passing light streaks, hard-edged
    for i in range(5):
        y = win[1] + 40 + i * 60
        d.line([win[0] + 20, y, win[2] - 20, y - 130], fill=C["mid"], width=9)

    # ceiling curve
    d.pieslice([-W * 0.3, -H * 0.34, W * 1.3, H * 0.16], 0, 180, fill=C["shadow"])

    # bunk: a slab with a hard shadow underneath
    bunk_y = int(H * 0.60)
    d.rectangle([W * 0.44, bunk_y, W, bunk_y + 70], fill=C["deep"])
    d.rectangle([W * 0.44, bunk_y + 70, W, bunk_y + 104], fill=C["void"])
    # mattress + sheet
    d.rectangle([W * 0.46, bunk_y - 46, W, bunk_y], fill=C["understory"])
    d.rectangle([W * 0.46, bunk_y - 46, W * 0.52, bunk_y], fill=C["mid"])

    # floor
    d.rectangle([0, int(H * 0.78), W, H], fill=(4, 16, 24))
    # carpet line
    d.rectangle([0, int(H * 0.80), W, int(H * 0.805)], fill=C["shadow"])

    # luggage rack, top left
    d.rectangle([0, int(H * 0.30), W * 0.42, int(H * 0.325)], fill=C["fg"])
    d.line([0, int(H * 0.325), W * 0.42, int(H * 0.325)], fill=C["mid"], width=4)

    img = _grain(img, 4, seed)
    return _vignette(img, 0.6)


def corridor(seed=2):
    """Narrow aisle, forced perspective — the claustrophobic shot."""
    img = _canvas((6, 24, 34), (3, 14, 22))
    d = ImageDraw.Draw(img)
    cx = W / 2
    # converging walls
    d.polygon([(0, 0), (cx - 150, H * 0.22), (cx - 150, H * 0.78), (0, H)], fill=C["shadow"])
    d.polygon([(W, 0), (cx + 150, H * 0.22), (cx + 150, H * 0.78), (W, H)], fill=C["fg"])
    # ceiling and floor planes
    d.polygon([(0, 0), (W, 0), (cx + 150, H * 0.22), (cx - 150, H * 0.22)], fill=C["void"])
    d.polygon([(0, H), (W, H), (cx + 150, H * 0.78), (cx - 150, H * 0.78)], fill=(2, 10, 16))
    # the far door, a rectangle of weak light
    d.rectangle([cx - 130, H * 0.24, cx + 130, H * 0.76], fill=C["deep"])
    d.rectangle([cx - 96, H * 0.28, cx + 96, H * 0.72], fill=(9, 62, 78))
    d.rectangle([cx - 60, H * 0.32, cx + 60, H * 0.68], fill=C["mid"])
    # compartment door frames marching toward us
    for i, f in enumerate((0.10, 0.26, 0.44, 0.66, 0.92)):
        hw = 150 + f * 420
        y0 = H * 0.22 - f * H * 0.06
        d.rectangle([cx - hw, y0, cx - hw + 16, H - (H * 0.22 - y0)],
                    fill=C["fg"] if i % 2 else C["shadow"])
        d.rectangle([cx + hw - 16, y0, cx + hw, H - (H * 0.22 - y0)], fill=C["shadow"])
    img = _grain(img, 5, seed)
    return _vignette(img, 0.7)


def platform(seed=3):
    """Bhairab station, 3 a.m. — the only wide shot, and it is still empty."""
    img = _canvas((4, 18, 28), (7, 30, 40))
    d = ImageDraw.Draw(img)
    # sky, no stars — just weight
    d.rectangle([0, 0, W, H * 0.34], fill=(3, 14, 22))
    # platform slab
    d.polygon([(0, H * 0.62), (W, H * 0.55), (W, H), (0, H)], fill=(9, 34, 44))
    d.line([(0, H * 0.62), (W, H * 0.55)], fill=C["mid"], width=10)
    # canopy
    d.polygon([(0, H * 0.06), (W, H * 0.02), (W, H * 0.16), (0, H * 0.22)], fill=C["void"])
    for i in range(5):
        x = W * (0.10 + i * 0.20)
        d.rectangle([x, H * 0.18, x + 14, H * 0.60], fill=C["shadow"])
    # two dead lamps, warm but almost out
    for x in (W * 0.28, W * 0.72):
        d.ellipse([x - 30, H * 0.18, x + 30, H * 0.22], fill=Wm["light"])
    # rails
    d.line([(0, H * 0.94), (W, H * 0.88)], fill=C["mid"], width=7)
    d.line([(0, H * 0.97), (W, H * 0.91)], fill=C["mid"], width=7)
    img = _grain(img, 4, seed)
    return _vignette(img, 0.62)


def scan_screen(seed=4):
    """The ticket scanner — one of the two warm things in the film."""
    img = Image.new("RGB", (W, H), (2, 8, 12))
    d = ImageDraw.Draw(img)
    # the device body
    d.rounded_rectangle([W * 0.14, H * 0.30, W * 0.86, H * 0.72], 26, fill=C["void"])
    d.rounded_rectangle([W * 0.18, H * 0.34, W * 0.82, H * 0.68], 14, fill=(10, 52, 60))
    # scan lines
    for y in range(int(H * 0.34), int(H * 0.68), 9):
        d.line([W * 0.18, y, W * 0.82, y], fill=(14, 74, 82), width=2)
    # the lit window
    d.rounded_rectangle([W * 0.22, H * 0.40, W * 0.78, H * 0.60], 8,
                        fill=(26, 92, 96), outline=Wm["gold"], width=5)
    # a ticket silhouette on the glass
    d.rectangle([W * 0.30, H * 0.44, W * 0.70, H * 0.55], fill=(38, 118, 118))
    d.ellipse([W * 0.66, H * 0.42, W * 0.74, H * 0.575], fill=(2, 8, 12))
    img = _grain(img, 3, seed)
    return _vignette(img, 0.7)


def black():
    return Image.new("RGB", (W, H), (0, 0, 0))


def rabea_berth(seed=5):
    """Second class, elderly berth: no window, no lamp, just the top bunk edge.

    The last shot used `cabin`, which is the lawyer's compartment — so the reveal
    played over an image the audience had already read as `the body`. A different
    room is what stops that confusion.
    """
    img = _canvas((7, 22, 32), (3, 12, 19))
    d = ImageDraw.Draw(img)
    # upper bunk slab pressing down from the top
    d.rectangle([0, 0, W, int(H * 0.34)], fill=C["void"])
    d.rectangle([0, int(H * 0.34), W, int(H * 0.37)], fill=C["shadow"])
    # curtain, hard-edged folds
    for i in range(7):
        x = i * W / 7
        d.rectangle([x, int(H * 0.37), x + W / 12, H * 0.86],
                    fill=C["deep"] if i % 2 else C["shadow"])
    # the berth she sits on
    d.rectangle([0, int(H * 0.78), W, int(H * 0.84)], fill=C["mid"])
    d.rectangle([0, int(H * 0.84), W, H], fill=(2, 10, 16))
    # a sliver of corridor light at the left edge — the only directional cue
    d.rectangle([0, int(H * 0.40), W * 0.045, H * 0.80], fill=C["understory"])
    img = _grain(img, 4, seed)
    return _vignette(img, 0.74)


BUILDERS = {
    "cabin": cabin,
    "corridor": corridor,
    "platform": platform,
    "scan": scan_screen,
    "black": black,
    "rabea": rabea_berth,
}

_CACHE = {}


def get(name):
    if name not in _CACHE:
        _CACHE[name] = BUILDERS[name]()
    return _CACHE[name]


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "..", "build")
    os.makedirs(out, exist_ok=True)
    for n in BUILDERS:
        if n == "black":
            continue
        im = get(n)
        im.save(os.path.join(out, f"tkt_{n}.png"))
        print(n, "->", cel.audit(im))
