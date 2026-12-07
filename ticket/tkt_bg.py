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


def _under_shadow(img, y0=0.62, y1=0.86, strength=0.55, seed_band=None):
    """The room's own cast shadow: one hard band under every piece of furniture.

    Flat backgrounds read as wallpaper because nothing in them receives light.
    A cel background has a shadow tone on the floor plane — a single hard-edged
    band, darker than the floor, no falloff. This is that band.
    """
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, int(H * y0), W, int(H * y1)], fill=C["void"] + (int(255 * strength),))
    return Image.alpha_composite(img.convert("RGBA"), lay).convert("RGB")


def _shafts(img, count=3, alpha=26, angle=74.0, seed=0):
    """Anime background-painting light: hard-edged diagonal bands, no falloff.

    STYLE.md §4 asks for diagonals and says nothing is lit frontally. `cel.light_shafts`
    has existed since the style commit and was never called; this is where it earns
    its keep. Cool light, not warm — warm stays rationed to the lamp and the screen.
    """
    lay = cel.light_shafts(img.size, angle=angle, count=count,
                           colour=C["haze"], alpha=alpha, spread=0.085)
    return Image.alpha_composite(img.convert("RGBA"), lay).convert("RGB")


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

    img = _shafts(img, count=3, alpha=24)
    img = _under_shadow(img, 0.695, 0.775, 0.5)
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
    img = _shafts(img, count=4, alpha=22)
    img = _under_shadow(img, 0.8, 0.9, 0.45)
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
    img = _shafts(img, count=2, alpha=30)
    img = _under_shadow(img, 0.87, 0.955, 0.38)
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
    img = _shafts(img, count=2, alpha=18)
    img = _under_shadow(img, 0.845, 0.93, 0.45)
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






# --------------------------------------------------------------------------
# part 2 — new rooms
# --------------------------------------------------------------------------

def vestibule(seed=6):
    """The sealed door of cabin 4, seen from the corridor at 4 a.m.

    Part 2 opens on the same doorway the audience last saw as a *closed latch*.
    Now it carries a seal, and a chalk mark on the frame — the room has become
    evidence, which is a different room.
    """
    img = _canvas((5, 20, 30), (3, 13, 20))
    d = ImageDraw.Draw(img)
    cx = W / 2
    # corridor walls, hard perspective, tighter than `corridor`
    d.polygon([(0, 0), (cx - 260, H * 0.14), (cx - 260, H * 0.86), (0, H)], fill=C["shadow"])
    d.polygon([(W, 0), (cx + 260, H * 0.14), (cx + 260, H * 0.86), (W, H)], fill=C["fg"])
    d.polygon([(0, 0), (W, 0), (cx + 260, H * 0.14), (cx - 260, H * 0.14)], fill=C["void"])
    d.polygon([(0, H), (W, H), (cx + 260, H * 0.86), (cx - 260, H * 0.86)], fill=(2, 9, 14))

    # the door
    dx0, dx1 = cx - 215, cx + 215
    dy0, dy1 = H * 0.19, H * 0.83
    d.rectangle([dx0, dy0, dx1, dy1], fill=C["deep"])
    d.rectangle([dx0 + 18, dy0 + 18, dx1 - 18, dy1 - 18], fill=(3, 26, 36))
    # door window, blank
    d.rectangle([cx - 110, H * 0.27, cx + 110, H * 0.45], fill=(6, 44, 58))
    for i in range(4):
        d.line([cx - 110, H * 0.27 + 34 + i * 40, cx + 110, H * 0.27 + 12 + i * 40],
               fill=C["mid"], width=5)

    # the seal: two crossed strips, pale, deliberately the brightest cold thing
    s = C["understory"]
    d.polygon([(dx0 - 26, H * 0.545), (dx1 + 26, H * 0.545),
               (dx1 + 26, H * 0.578), (dx0 - 26, H * 0.578)], fill=s)
    d.polygon([(dx0 - 26, H * 0.622), (dx1 + 26, H * 0.622),
               (dx1 + 26, H * 0.655), (dx0 - 26, H * 0.655)], fill=s)

    # chalk frame mark, floor
    d.line([(dx0 - 30, H * 0.84), (dx1 + 30, H * 0.835)], fill=C["haze"], width=6)
    img = _grain(img, 4, seed)
    return _vignette(img, 0.74)


def corridor_night(seed=7):
    """The same aisle one hour later, when nobody is supposed to be in it.

    Deliberately *not* `corridor`: that one has a lit doorway at the end. Here the
    far door is shut and the only light is a single strip under it, so a figure
    standing in it reads as a shape, not a passenger.
    """
    img = _canvas((6, 26, 37), (3, 15, 22))
    d = ImageDraw.Draw(img)
    cx = W / 2
    d.polygon([(0, 0), (cx - 170, H * 0.20), (cx - 170, H * 0.80), (0, H)], fill=(4, 30, 41))
    d.polygon([(W, 0), (cx + 170, H * 0.20), (cx + 170, H * 0.80), (W, H)], fill=(3, 21, 30))
    d.polygon([(0, 0), (W, 0), (cx + 170, H * 0.20), (cx - 170, H * 0.20)], fill=C["void"])
    d.polygon([(0, H), (W, H), (cx + 170, H * 0.80), (cx - 170, H * 0.80)], fill=(2, 11, 17))
    # far door, shut — read as a door because of its frame, not its fill
    d.rectangle([cx - 150, H * 0.22, cx + 150, H * 0.78], fill=(7, 40, 52))
    d.rectangle([cx - 150, H * 0.22, cx + 150, H * 0.78], outline=C["mid"], width=7)
    d.line([(cx, H * 0.22), (cx, H * 0.78)], fill=C["deep"], width=4)
    # strip of light bleeding under it — the only light in the room
    d.rectangle([cx - 140, H * 0.775, cx + 140, H * 0.798], fill=C["haze"])
    # the light spilling onto the floor, a hard-edged wedge
    d.polygon([(cx - 140, H * 0.795), (cx + 140, H * 0.795), (cx + 300, H), (cx - 300, H)],
              fill=(6, 34, 44))
    # side door frames
    for i, f in enumerate((0.14, 0.34, 0.58, 0.86)):
        hw = 170 + f * 380
        d.rectangle([cx - hw, H * 0.20, cx - hw + 14, H * 0.80], fill=C["fg"])
        d.rectangle([cx + hw - 14, H * 0.20, cx + hw, H * 0.80], fill=C["shadow"])
    img = _shafts(img, count=3, alpha=20)
    img = _under_shadow(img, 0.8, 0.895, 0.48)
    img = _grain(img, 5, seed)
    return _vignette(img, 0.80)


def latch(seed=8):
    """Macro: the inside of the latch and the vent grille above the door.

    The solution to part 1's locked room lives in these two objects, so they get
    their own frame. No characters, no depth tricks — just the two things.
    """
    img = Image.new("RGB", (W, H), (3, 12, 18))
    d = ImageDraw.Draw(img)
    # door plane
    d.rectangle([0, 0, W, H], fill=(5, 26, 36))
    # plank shadows, hard
    for i in range(7):
        y = H * (0.04 + i * 0.145)
        d.rectangle([0, y, W, y + 7], fill=(3, 18, 26))

    # vent grille, upper third: five slots
    gx0, gx1 = W * 0.14, W * 0.86
    gy0, gy1 = H * 0.13, H * 0.33
    d.rectangle([gx0 - 22, gy0 - 22, gx1 + 22, gy1 + 22], fill=C["void"])
    for i in range(5):
        y = gy0 + i * (gy1 - gy0) / 5
        d.rectangle([gx0, y, gx1, y + (gy1 - gy0) / 7], fill=(1, 8, 12))
        # the pale edge of each slot, where the light catches it
        d.line([gx0, y + (gy1 - gy0) / 7, gx1, y + (gy1 - gy0) / 7],
               fill=C["shadow"], width=3)

    # the bent wire — the whole trick, in one object
    wx0, wy0 = W * 0.30, H * 0.22
    d.line([(wx0, wy0), (wx0 + 150, wy0 - 90), (wx0 + 300, wy0 + 40)],
           fill=C["understory"], width=9, joint="curve")
    d.line([(wx0 + 300, wy0 + 40), (wx0 + 240, wy0 + 210)],
           fill=C["understory"], width=9)

    # the latch, lower half — a sliding bolt in its keeper
    ly = H * 0.60
    d.rectangle([W * 0.20, ly, W * 0.80, ly + 130], fill=C["deep"])
    d.rectangle([W * 0.24, ly + 26, W * 0.76, ly + 104], fill=C["void"])
    # bolt, pulled home
    d.rectangle([W * 0.26, ly + 44, W * 0.72, ly + 86], fill=C["haze"])
    d.rectangle([W * 0.26, ly + 44, W * 0.72, ly + 58], fill=C["highlight"])
    # keeper plate
    d.rectangle([W * 0.78, ly - 10, W * 0.92, ly + 140], fill=C["shadow"])
    d.ellipse([W * 0.82, ly + 40, W * 0.88, ly + 84], fill=(2, 9, 14))

    # a single scratch line under the latch, fresh
    d.line([(W * 0.30, ly + 190), (W * 0.66, ly + 168)], fill=C["understory"], width=5)
    img = _grain(img, 5, seed)
    return _vignette(img, 0.78)


def gate_shed(seed=9):
    """Bhairab ticket gate, 3:10 a.m. — where the seventh ticket was bought.

    The bookkeeping of the whole film happens here, so the frame is built out of
    vertical rules: gate posts, a timetable board, a hanging clock that is wrong.
    """
    img = _canvas((4, 17, 26), (6, 27, 36))
    d = ImageDraw.Draw(img)
    # back wall
    d.rectangle([0, H * 0.10, W, H * 0.72], fill=C["shadow"])
    # gate posts, foreground, framing hard
    d.rectangle([0, 0, W * 0.11, H], fill=C["void"])
    d.rectangle([W * 0.89, 0, W, H], fill=C["void"])
    # turnstile arms, mid ground: a post and three staggered bars (the drum)
    for i in range(3):
        x = W * (0.24 + i * 0.26)
        d.rectangle([x, H * 0.50, x + 26, H * 0.76], fill=C["deep"])
        d.rectangle([x - 8, H * 0.50, x + 34, H * 0.525], fill=C["mid"])
        for j, dy in enumerate((0.545, 0.605, 0.665)):
            ln = 96 - j * 12
            d.rectangle([x - ln, H * dy, x + 26 + ln * 0.35, H * dy + 13],
                        fill=C["mid"] if j == 0 else C["deep"])
    # timetable board, up high and legible as a shape
    d.rectangle([W * 0.16, H * 0.13, W * 0.84, H * 0.30], fill=(2, 12, 19))
    d.rectangle([W * 0.16, H * 0.13, W * 0.84, H * 0.30], outline=C["deep"], width=6)
    for i in range(6):
        y = H * 0.155 + i * H * 0.023
        d.rectangle([W * 0.20, y, W * 0.20 + W * (0.38 if i % 3 else 0.22), y + 9],
                    fill=C["deep"] if i % 2 else C["shadow"])
        d.rectangle([W * 0.68, y, W * 0.80, y + 9], fill=C["shadow"])
    # hanging clock, face turned away from us — deliberately unreadable
    d.ellipse([W * 0.60, H * 0.345, W * 0.80, H * 0.405], fill=C["void"])
    d.ellipse([W * 0.62, H * 0.350, W * 0.78, H * 0.400], fill=(3, 16, 24))
    ccx, ccy = W * 0.70, H * 0.375
    d.line([(ccx, ccy), (ccx + 34, ccy - 18)], fill=C["haze"], width=5)
    d.line([(ccx, ccy), (ccx - 8, ccy - 30)], fill=C["haze"], width=4)
    d.line([(W * 0.70, H * 0.345), (W * 0.70, H * 0.320)], fill=C["shadow"], width=5)
    # floor with a hard tide-line of light
    d.rectangle([0, H * 0.74, W, H], fill=(4, 19, 27))
    d.polygon([(W * 0.11, H * 0.745), (W * 0.89, H * 0.745),
               (W * 0.89, H * 0.83), (W * 0.11, H * 0.86)], fill=(8, 38, 47))
    img = _grain(img, 4, seed)
    return _vignette(img, 0.72)


#: the four wall lights of `corridor_end`, as (x, y). Exported so the shot can
#: switch them off one at a time instead of laying a black band over the frame.
SCONCES = [(345, 0.330), (735, 0.330), (390, 0.585), (690, 0.585)]


def corridor_end(seed=10, lit=4):
    """The far end of the aisle, where the shape is standing.

    Almost identical to `corridor_night` — and that is the point: the light has not
    changed, the room has not changed, a *man* has been added. The shot is built so
    a figure at cx=540, base≈1700 sits exactly inside the strip of light.
    """
    img = _canvas((5, 22, 32), (2, 11, 16))
    d = ImageDraw.Draw(img)
    cx = W / 2
    d.polygon([(0, 0), (cx - 210, H * 0.26), (cx - 210, H * 0.82), (0, H)], fill=(4, 28, 38))
    d.polygon([(W, 0), (cx + 210, H * 0.26), (cx + 210, H * 0.82), (W, H)], fill=(2, 17, 24))
    d.polygon([(0, 0), (W, 0), (cx + 210, H * 0.26), (cx - 210, H * 0.26)], fill=C["void"])
    d.polygon([(0, H), (W, H), (cx + 210, H * 0.82), (cx - 210, H * 0.82)], fill=(1, 5, 8))
    # sealed cabin doors receding, all shut, none lit
    for i, f in enumerate((0.10, 0.30, 0.55, 0.85)):
        hw = 210 + f * 300
        d.rectangle([cx - hw, H * 0.26, cx - hw + 12, H * 0.82], fill=C["fg"])
        d.rectangle([cx + hw - 12, H * 0.26, cx + hw, H * 0.82], fill=C["shadow"])
    # the shaft the figure stands in: three hard bands, not a gradient
    d.polygon([(cx - 150, H * 0.26), (cx + 150, H * 0.26),
               (cx + 250, H), (cx - 250, H)], fill=(7, 38, 50))
    d.polygon([(cx - 140, H * 0.26), (cx + 140, H * 0.26),
               (cx + 200, H * 0.62), (cx - 200, H * 0.62)], fill=(11, 54, 66))
    d.polygon([(cx - 132, H * 0.26), (cx + 132, H * 0.26),
               (cx + 150, H * 0.44), (cx - 150, H * 0.44)], fill=(15, 70, 82))
    # four wall lights — the only things in the frame that can go out. `lit` draws
    # only the first N; the climax uses one cached variant per count and hard-cuts
    # between them, so a lamp going out is a *new background*, never a patch.
    for sx, sy in SCONCES[:max(0, lit)]:
        d.rectangle([sx - 7, H * sy - 34, sx + 7, H * sy + 34], fill=C["haze"])
        d.rectangle([sx - 15, H * sy - 44, sx + 15, H * sy - 34], fill=C["understory"])
        d.polygon([(sx - 30, H * sy + 46), (sx + 30, H * sy + 46),
                   (sx + 18, H * sy + 150), (sx - 18, H * sy + 150)], fill=(10, 46, 57))
    # a hard lit floor patch under the figure
    d.polygon([(cx - 250, H * 0.86), (cx + 250, H * 0.86),
               (cx + 330, H), (cx - 330, H)], fill=(13, 62, 74))
    img = _shafts(img, count=3, alpha=26)
    img = _under_shadow(img, 0.84, 0.93, 0.42)
    img = _grain(img, 5, seed)
    return _vignette(img, 0.72)




# --------------------------------------------------------------------------
# part 3 — the last rooms
# --------------------------------------------------------------------------

def _glow(img, x, y, r, colour, strength=0.2):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([x - r, y - r, x + r, y + r], fill=colour + (int(255 * strength),))
    layer = layer.filter(ImageFilter.GaussianBlur(r * 0.55))
    return Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")


def cctv(seed=11):
    """The scanner's own recording, replayed on a small monitor.

    Part 3's worst image is a man walking away from a camera, so the frame here is
    built as a monitor inside the dark room: bezel, scanlines, a timestamp strip.
    The picture stays deliberately lower-contrast than anything else in the series —
    it is a copy of reality, and copies are worse.
    """
    img = Image.new("RGB", (W, H), (2, 9, 13))
    d = ImageDraw.Draw(img)
    # the room around the monitor
    d.rectangle([0, 0, W, H], fill=(3, 14, 20))
    # monitor body
    mx0, mx1 = W * 0.07, W * 0.93
    my0, my1 = H * 0.20, H * 0.72
    d.rounded_rectangle([mx0, my0, mx1, my1], 22, fill=C["void"])
    d.rounded_rectangle([mx0 + 16, my0 + 16, mx1 - 16, my1 - 16], 10, fill=(10, 44, 54))
    # the frame inside the glass: a corridor, flattened
    ix0, ix1 = mx0 + 44, mx1 - 44
    iy0, iy1 = my0 + 44, my1 - 96
    d.rectangle([ix0, iy0, ix1, iy1], fill=(16, 62, 72))
    d.polygon([(ix0, iy0), (W * 0.5, iy0 + (iy1 - iy0) * 0.22),
               (ix1, iy0), (ix1, iy1), (ix0, iy1)], fill=(11, 48, 58))
    # the aisle receding, hard lines
    cxm = (ix0 + ix1) / 2
    d.polygon([(ix0, iy0 + 40), (cxm - 90, iy0 + 90), (cxm - 90, iy1 - 40), (ix0, iy1)],
              fill=(20, 78, 88))
    d.polygon([(ix1, iy0 + 40), (cxm + 90, iy0 + 90), (cxm + 90, iy1 - 40), (ix1, iy1)],
              fill=(8, 38, 46))
    d.polygon([(cxm - 90, iy0 + 90), (cxm + 90, iy0 + 90),
               (cxm + 70, iy1 - 40), (cxm - 70, iy1 - 40)], fill=(26, 96, 104))
    # scanlines
    for y in range(int(iy0), int(iy1), 6):
        d.line([ix0, y, ix1, y], fill=(13, 56, 66), width=1)
    # timestamp strip
    d.rectangle([ix0, iy1 + 14, ix1, iy1 + 62], fill=(3, 18, 25))
    for i in range(4):
        d.rectangle([ix0 + 20 + i * 120, iy1 + 28, ix0 + 100 + i * 120, iy1 + 48],
                    fill=C["deep"] if i < 3 else C["mid"])
    # the monitor's own glow bleeding onto the dark room
    img = _glow(img, cxm, (my0 + my1) / 2, 520, (40, 130, 140), 0.10)
    img = _grain(img, 6, seed)
    return _vignette(img, 0.70)


def platform_edge(seed=12):
    """The last lamp on the platform, seen from a moving window.

    Everything in this frame is one-directional: the lamp, the rail, the rain. It is
    the only shot in the trilogy where the camera is *leaving*.
    """
    img = _canvas((3, 15, 23), (5, 24, 33))
    d = ImageDraw.Draw(img)
    # platform slab running away to the right
    d.polygon([(0, H * 0.58), (W, H * 0.46), (W, H), (0, H)], fill=(8, 33, 43))
    d.line([(0, H * 0.58), (W, H * 0.46)], fill=C["mid"], width=9)
    # canopy
    d.polygon([(0, H * 0.10), (W, H * 0.02), (W, H * 0.13), (0, H * 0.22)], fill=C["void"])
    for i in range(4):
        x = W * (0.14 + i * 0.24)
        d.rectangle([x, H * 0.14, x + 12, H * 0.56], fill=C["shadow"])
    # the last lamp, and it is the only warm pixel in part 3 — rationed to one
    lx, ly = W * 0.72, H * 0.20
    d.rectangle([lx - 5, ly - 54, lx + 5, ly], fill=C["haze"])
    d.ellipse([lx - 26, ly - 14, lx + 26, ly + 26], fill=(238, 211, 152))
    # rails leaving frame
    d.line([(0, H * 0.93), (W, H * 0.72)], fill=C["mid"], width=8)
    d.line([(0, H * 0.97), (W, H * 0.76)], fill=C["deep"], width=6)
    # rain, hard diagonals, no blur
    for i in range(46):
        x = (i * 83) % W
        y = (i * 197) % int(H * 0.7)
        d.line([x, y, x - 16, y + 58], fill=(30, 96, 104), width=3)
    img = _grain(img, 4, seed)
    return _vignette(img, 0.68)


def mirror_cabin(seed=13):
    """Cabin 4 in the first light — and the mirror nobody reported.

    The room from part 1, rebuilt at dawn: the window is no longer black, the lamp is
    off, and the wardrobe door on the right carries a full-height mirror. Because the
    audience already knows this room, every difference reads without a line of text.
    """
    img = _canvas(C["mid"], (7, 26, 35))
    d = ImageDraw.Draw(img)
    # window with first light — the only time the film allows a lighter sky
    win = [W * 0.14, H * 0.09, W * 0.62, H * 0.30]
    d.rectangle(win, fill=(28, 76, 88), outline=C["shadow"], width=7)
    d.rectangle([win[0] + 14, win[1] + 14, win[2] - 14, win[3] - 14], fill=C["deep"])
    for i in range(4):
        y = win[1] + 44 + i * 52
        d.line([win[0] + 20, y, win[2] - 20, y - 70], fill=C["mid"], width=8)
    # ceiling
    d.pieslice([-W * 0.3, -H * 0.34, W * 1.3, H * 0.16], 0, 180, fill=C["shadow"])
    # bunk, stripped — the mattress bare, no sheet
    bunk_y = int(H * 0.62)
    d.rectangle([0, bunk_y, W * 0.58, bunk_y + 66], fill=C["deep"])
    d.rectangle([0, bunk_y + 66, W * 0.58, bunk_y + 98], fill=C["void"])
    d.rectangle([0, bunk_y - 40, W * 0.58, bunk_y], fill=C["understory"])
    # the wardrobe with its mirror, right of frame, full height
    wx0, wx1 = W * 0.62, W * 0.98
    d.rectangle([wx0, H * 0.36, wx1, H * 0.90], fill=C["fg"])
    d.rectangle([wx0 + 12, H * 0.38, wx1 - 12, H * 0.88], fill=C["fg"])
    # the mirror itself: a cooler, flatter panel — it reflects, so it is lighter
    d.rectangle([wx0 + 26, H * 0.40, wx1 - 26, H * 0.86], fill=C["deep"])
    d.polygon([(wx0 + 26, H * 0.40), (wx1 - 26, H * 0.40),
               (wx1 - 26, H * 0.46), (wx0 + 26, H * 0.44)], fill=C["mid"])
    d.line([(wx0 + 26, H * 0.86), (wx1 - 26, H * 0.86)], fill=C["haze"], width=4)
    # floor
    d.rectangle([0, int(H * 0.90), W, H], fill=(5, 20, 28))
    img = _under_shadow(img, 0.905, 0.97, 0.4)
    img = _grain(img, 4, seed)
    return _vignette(img, 0.66)

BUILDERS.update({
    **{f"far{n}": (lambda n=n: corridor_end(lit=n)) for n in range(5)},
    "cctv": cctv,
    "edge": platform_edge,
    "mirror": mirror_cabin,
    "vestibule": vestibule,
    "night": corridor_night,
    "latch": latch,
    "gate": gate_shed,
    "far": corridor_end,
})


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