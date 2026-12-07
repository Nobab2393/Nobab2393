"""The five sets of সালাম, স্যার — painted.

Each set is built in depth planes and then air is put between the planes: haze
bands, a light beam, bokeh behind the subject, rain or dust in front. Nothing is
a flat fill. Geometry that the shots depend on is preserved exactly:

  * rear-view mirror glass centred at (W*0.5, 210) — the opening crop needs it
  * office floor line at H*0.74, desk lip at H*0.86
  * road horizon at H*0.62, car body at (W*0.5, H*0.66)
"""
import math

import numpy as np
from PIL import Image, ImageDraw

import cine as Cn
import paint as P

W, H = Cn.W, Cn.H

_CACHE = {}


def _crush(a, floor=0.10, gamma=1.30):
    """Deep-shadow pass. Haze had veiled every plate to the same mid grey; the
    brief wants black-black shadows with one strong light in each scene."""
    a = np.clip((a - floor) / (1.0 - floor), 0, 1) ** gamma
    return a


def _cached(key, fn):
    """Painting is deterministic, so a plate can be reused. Only the parts that
    do not move with time are cached; motion is layered on afterwards.

    Keep at most two plates resident. Each is 24 MB as uint8 and every call makes
    a float32 working copy, so the box (4 GB) was OOM-killing long renders.
    """
    if key not in _CACHE:
        if len(_CACHE) >= 2:
            _CACHE.pop(next(iter(_CACHE)))
        _CACHE[key] = fn()
    return _CACHE[key].copy()


# ============================================================ 1. CAR INTERIOR
def _car_plate():
    """Night through a wet windscreen, the cabin dark around it, mirror hanging
    in the middle. Painted in planes: sky, far city, glass rain, interior."""
    a = P.blank((0.020, 0.038, 0.048))

    # --- far sky, already hazy
    a = P.haze(a, 0, int(H * 0.46), (0.05, 0.10, 0.13), power=0.55, seed=31)

    # --- distance: a city block dissolving into mist
    def far(d):
        rng = np.random.default_rng(77)
        x = -30
        while x < W + 30:
            w = int(rng.integers(50, 130))
            h = int(rng.integers(120, 330))
            d.rectangle([x, int(H * 0.44) - h, x + w, int(H * 0.46)], fill=255)
            x += w + int(rng.integers(2, 18))

    a = P.paint(a, P.mask(far, blur=9, breakup=0.5, seed=12, cells=7),
                (0.055, 0.105, 0.125), alpha=1.0)
    # windows on the far block, sparse and dim
    rng = np.random.default_rng(78)
    win = [(rng.uniform(0, W), rng.uniform(H * 0.10, H * 0.44),
            rng.uniform(2.0, 4.5), rng.uniform(0.06, 0.22)) for _ in range(150)]
    # Distant windows must be *soft*: tiny hard discs alias into a starfield as
    # soon as the grade's steep shadow curve quantises them.
    a = P.light(a, P.mask(lambda d: [d.ellipse([x - r, y - r, x + r, y + r],
                                               fill=int(255 * min(1.0, am * 4.0)))
                                     for (x, y, r, am) in win], blur=6.5,
                          breakup=0.55, seed=78, cells=3), (0.55, 0.66, 0.60), 0.55)
    a = P.haze(a, int(H * 0.24), int(H * 0.44), (0.07, 0.14, 0.17), power=0.42, seed=32)

    # --- street level: sodium lamp smears on the wet road
    a = P.blob(a, (-60, H * 0.42, W * 0.55, H * 0.50), (0.10, 0.16, 0.15), seed=13,
               blur=40, alpha=0.55)
    a = P.glow(a, (W * 0.30, H * 0.45), 190, (0.42, 0.52, 0.46), power=0.20, squash=0.30, seed=14)
    a = P.glow(a, (W * 0.78, H * 0.46), 150, (0.30, 0.46, 0.52), power=0.16, squash=0.26, seed=15)

    # --- the glass itself: heavy rain, two depths
    a = P.rain(a, 0.0, n=190, seed=9, density=0.34, slant=2.2,
               region=(40, 60, W - 40, H * 0.47))
    a = P.rain(a, 0.0, n=70, seed=19, density=0.22, slant=1.0,
               region=(60, 40, W - 60, H * 0.47))
    # condensation: broad soft patches where the glass fogs
    for i, (x, y, r) in enumerate([(W * 0.18, H * 0.16, 260), (W * 0.72, H * 0.10, 300),
                                   (W * 0.50, H * 0.30, 200)]):
        a = P.glow(a, (x, y), r, (0.16, 0.24, 0.26), power=0.05, seed=40 + i, squash=0.55)

    # --- windscreen frame: the cabin closing in around the glass
    a = P.plane(a, [(-40, -40), (W + 40, -40), (W + 40, 96), (-40, 132)],
                (0.014, 0.026, 0.032), seed=21, blur=7, breakup=0.4)
    a = P.plane(a, [(-40, -40), (66, 52), (44, H + 40), (-40, H + 40)],
                (0.012, 0.022, 0.028), seed=22, blur=8, breakup=0.4)
    a = P.plane(a, [(W + 40, -40), (W - 66, 46), (W - 40, H + 40), (W + 40, H + 40)],
                (0.012, 0.022, 0.028), seed=23, blur=8, breakup=0.4)
    # A-pillar edges catch a thin rim, which is what makes the cabin feel solid
    a = P.light(a, P.mask(lambda d: d.line([(66, 52), (44, H)], fill=255, width=7),
                          blur=4, breakup=0.3, seed=24),
                (0.30, 0.46, 0.50), 0.34)
    a = P.light(a, P.mask(lambda d: d.line([(W - 66, 46), (W - 40, H)], fill=255, width=7),
                          blur=4, breakup=0.3, seed=25),
                (0.24, 0.38, 0.44), 0.26)

    # --- dashboard, foreground, out of focus
    a = P.plane(a, [(-40, H * 0.795), (W + 40, H * 0.775), (W + 40, H + 40), (-40, H + 40)],
                (0.016, 0.028, 0.034), seed=26, blur=16, breakup=0.45)
    a = P.surface(a, (0, H * 0.80, W, H), None, seed=27, amount=0.20, cells=6)
    # dashboard rim light
    a = P.light(a, P.mask(lambda d: d.line([(-40, H * 0.795), (W + 40, H * 0.775)],
                                           fill=255, width=6), blur=5, breakup=0.4, seed=28),
                (0.26, 0.42, 0.46), 0.30)
    # instrument bloom on the far left, just a smear
    a = P.glow(a, (W * 0.12, H * 0.86), 150, (0.20, 0.34, 0.30), power=0.13, squash=0.45, seed=29)

    # --- the mirror
    mx, my, mw, mh = W * 0.5, 210, 430, 150
    a = P.plane(a, [(mx - 14, -20), (mx + 14, -20), (mx + 14, my - mh / 2 + 10),
                    (mx - 14, my - mh / 2 + 10)], (0.010, 0.020, 0.026), seed=30, blur=3)
    a = P.plane(a, [(mx - mw / 2 - 8, my - mh / 2 - 8), (mx + mw / 2 + 8, my - mh / 2 - 8),
                    (mx + mw / 2 + 8, my + mh / 2 + 8), (mx - mw / 2 - 8, my + mh / 2 + 8)],
                (0.026, 0.046, 0.054), seed=31, blur=9, breakup=0.3)
    # glass: a soft gradient, lighter at the top where the road light falls
    m = P.mask(lambda d: d.rounded_rectangle(
        [mx - mw / 2 + 10, my - mh / 2 + 10, mx + mw / 2 - 10, my + mh / 2 - 10],
        radius=16, fill=255), blur=7, breakup=0.18, seed=32)
    a = P.paint(a, m, None, shade=P.grad((0.10, 0.17, 0.19), (0.05, 0.09, 0.11)))
    a = P.glow(a, (mx, my - mh * 0.30), 190, (0.16, 0.26, 0.28), power=0.16, squash=0.42, seed=33)
    # frame edge light
    a = P.light(a, P.mask(lambda d: d.rounded_rectangle(
        [mx - mw / 2 - 8, my - mh / 2 - 8, mx + mw / 2 + 8, my + mh / 2 + 8],
        radius=22, outline=255, width=5), blur=6, breakup=0.45, seed=34),
        (0.34, 0.52, 0.56), 0.30)

    # --- foreground bokeh, in front of everything but behind the eyes
    a = P.bokeh(a, 7, (H * 0.32, H * 0.70), 51, 30, 74, (0.16, 0.26, 0.30), power=0.045)
    a = P.canvas(a, seed=5, amount=0.07)
    return _crush(a, 0.004, 1.18)


def car_interior(t, look=0.0, mirror_glow=0.0):
    a = _cached("car", _car_plate)
    a = P.rain(a, t, n=110, seed=9, density=0.16, slant=2.2,
               region=(40, 60, W - 40, H * 0.47))
    a = P.dust(a, t, n=40, seed=41, power=0.09, region=(0, 0, W, H * 0.6))
    return P.to_img(a)


# ============================================================ 2. NEWS / FLASHBACK
def _news_plate():
    """A shabby room, 2016. Damp wall, a CRT on a crate, a smear of a window.
    Flashback plate: colder, flatter, more grain."""
    a = P.blank((0.035, 0.055, 0.062))

    # wall: base colour plus damp blooms, not a flat rectangle
    base = P.grad((0.055, 0.082, 0.090), (0.030, 0.048, 0.056))
    a = P.paint(a, np.ones((H, W), np.float32), None, shade=base)
    damp = P.fbm(H, W, seed=61, cx=4, cy=6, octaves=4)
    a = np.clip(a * (0.55 + 0.95 * damp[..., None]), 0, 1)
    for i, (x, y, r) in enumerate([(W * 0.16, H * 0.20, 240), (W * 0.78, H * 0.30, 300),
                                   (W * 0.44, H * 0.56, 200)]):
        a = P.glow(a, (x, y), r, (0.05, 0.07, 0.062), power=0.10, seed=62 + i, squash=0.8)
    # damp running down in streaks
    st = P.streaks(H, W, seed=64, cx=14, cy=44, octaves=3)
    a = np.clip(a * (0.86 + 0.30 * st[..., None]), 0, 1)
    a = P.surface(a, (0, 0, W, H * 0.78), None, seed=65, amount=0.26, cells=9)

    # floor
    a = P.plane(a, [(-40, H * 0.775), (W + 40, H * 0.765), (W + 40, H + 40), (-40, H + 40)],
                (0.020, 0.032, 0.038), seed=66, blur=7, breakup=0.4)
    a = P.light(a, P.mask(lambda d: d.line([(-40, H * 0.775), (W + 40, H * 0.765)],
                                           fill=255, width=5), blur=5, breakup=0.5, seed=67),
                (0.14, 0.22, 0.24), 0.22)

    # a barred window, right, with night behind it — depth cue
    wx, wy = W * 0.86, H * 0.30
    a = P.plane(a, [(wx - 120, wy - 150), (wx + 90, wy - 160), (wx + 90, wy + 130),
                    (wx - 120, wy + 140)], (0.016, 0.030, 0.038), seed=68, blur=8)
    a = P.glow(a, (wx - 14, wy - 10), 150, (0.10, 0.18, 0.21), power=0.16, seed=69, squash=0.9)
    for i in range(4):
        bx = wx - 106 + i * 52
        a = P.paint(a, P.mask(lambda d, bx=bx: d.line([(bx, wy - 152), (bx, wy + 132)],
                                                      fill=255, width=9), blur=3, breakup=0.2,
                              seed=70 + i), (0.014, 0.026, 0.032))

    # CRT on a crate, centre — the light source of the whole scene
    cx, cy = W * 0.5, H * 0.40
    a = P.plane(a, [(cx - 205, cy + 175), (cx + 205, cy + 168), (cx + 210, cy + 265),
                    (cx - 210, cy + 272)], (0.030, 0.044, 0.050), seed=71, blur=7, breakup=0.42)
    a = P.surface(a, (cx - 210, cy + 170, cx + 210, cy + 270), None, seed=72, amount=0.3)
    # CRT shell
    a = P.plane(a, [(cx - 236, cy - 176), (cx + 236, cy - 176), (cx + 250, cy + 182),
                    (cx - 250, cy + 182)], (0.024, 0.034, 0.040), seed=73, blur=8, breakup=0.3)
    # the screen: a cold bloom with a soft hot centre
    scr = P.mask(lambda d: d.rounded_rectangle(
        [cx - 206, cy - 148, cx + 194, cy + 150], radius=14, fill=255),
        blur=6, breakup=0.12, seed=74)
    a = P.paint(a, scr, None, shade=P.grad((0.10, 0.19, 0.21), (0.06, 0.12, 0.14)))
    a = P.glow(a, (cx - 6, cy), 230, (0.22, 0.36, 0.38), power=0.30, seed=75, squash=1.05)
    # scanlines on the glass only
    lines = Image.new("L", (W, H), 0)
    ld = ImageDraw.Draw(lines)
    for i in range(0, 300, 4):
        ld.line([(cx - 206, cy - 148 + i), (cx + 194, cy - 148 + i)], fill=90, width=1)
    a = P.paint(a, np.asarray(lines, np.float32) / 255.0 * scr, (0.30, 0.44, 0.46), alpha=0.5)
    # recording LED — a legal bright thing
    a = P.glow(a, (cx + 214, cy + 128), 60, (0.95, 0.20, 0.16), power=0.55, seed=76)
    a = P.light(a, P.mask(lambda d: d.ellipse([cx + 204, cy + 118, cx + 224, cy + 138],
                                              fill=255), blur=5.5, breakup=0.3, seed=77),
                (1.0, 0.34, 0.28), 0.90)

    # light spilling from the screen onto the wall behind
    a = P.glow(a, (cx, cy - 30), 620, (0.10, 0.17, 0.18), power=0.22, seed=78, squash=0.85)
    # and a beam up into the dust
    a = P.beam(a, (cx, cy - 40), (cx + 150, H * 0.06), 220, (0.10, 0.17, 0.18),
               power=0.18, seed=79)

    # cardboard boxes and clutter silhouettes, foreground left
    a = P.plane(a, [(-40, H * 0.70), (150, H * 0.66), (200, H + 40), (-40, H + 40)],
                (0.014, 0.024, 0.030), seed=80, blur=14, breakup=0.45)
    a = P.canvas(a, seed=6, amount=0.10)
    return _crush(a, 0.004, 1.16)


def newsroom(t, tv_on=1.0):
    a = _cached("news", _news_plate)
    # flashback grain: the past is dirtier
    st = P.streaks(H, W, seed=64, cx=14, cy=44, octaves=3)
    a = np.clip(a * (0.94 + 0.10 * np.sin(t * 3.1) * st[..., None]), 0, 1)
    if tv_on < 1.0:
        a = np.clip(a * (0.55 + 0.45 * tv_on), 0, 1)
    a = P.dust(a, t, n=70, seed=81, power=0.14, region=(0, 0, W, H * 0.8))
    a = P.haze(a, int(H * 0.30), int(H * 0.72), (0.055, 0.09, 0.10), power=0.30,
               seed=82, softness=0.55)
    return P.to_img(a)


def crowd_silhouettes(n=9, y=H * 0.66, seed=5):
    """Heads and shoulders along a line, brushed rather than stamped. Overlap is
    what makes a crowd, and the near row sits darker than the far one."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rng = np.random.default_rng(seed)
    for row, (dy, val) in enumerate([(26, 26), (0, 12)]):
        for i in range(n):
            x = (i + 0.5) * (W / n) + rng.uniform(-28, 28)
            r = rng.uniform(32, 48)
            top = y + dy - rng.uniform(0, 40)
            d.ellipse([x - r, top - r, x + r, top + r], fill=(val, val + 6, val + 10, 255))
            d.rounded_rectangle([x - r * 1.9, top + r * 0.6, x + r * 1.9, H],
                                radius=34, fill=(val, val + 6, val + 10, 255))
    layer = layer.filter(ImageFilter.GaussianBlur(2.2))
    return layer


# ============================================================ 3. BATHROOM
def _bath_plate():
    """Cracked mirror over a sink, one cold bulb. The mirror is the shot."""
    a = P.blank((0.022, 0.040, 0.048))

    # tiled wall, painted: irregular tiles with grout that is not a grid line
    tiles = Image.new("L", (W, H), 0)
    td = ImageDraw.Draw(tiles)
    rng = np.random.default_rng(91)
    for ty in range(-20, H, 92):
        for tx in range(-20, W, 92):
            jx, jy = rng.integers(-3, 4), rng.integers(-3, 4)
            td.rectangle([tx + jx + 4, ty + jy + 4, tx + 86 + jx, ty + 86 + jy],
                         fill=int(rng.integers(120, 255)))
    tm = np.asarray(tiles.filter(ImageFilter.GaussianBlur(5.5)), np.float32) / 255.0
    a = P.paint(a, np.ones((H, W), np.float32), None,
                shade=P.grad((0.040, 0.066, 0.076), (0.026, 0.046, 0.054)))
    a = np.clip(a * (0.82 + 0.42 * tm[..., None]), 0, 1)
    a = P.surface(a, (0, 0, W, H), None, seed=92, amount=0.20, cells=10)

    # grime collecting in the corners
    a = P.haze(a, int(H * 0.0), int(H * 0.22), (0.03, 0.05, 0.055), power=0.30, seed=93)
    a = P.haze(a, int(H * 0.80), int(H * 1.0), (0.02, 0.035, 0.04), power=0.34, seed=94)

    # the bulb, top left, and its shaft through the steam
    bx, by = W * 0.22, H * 0.10
    a = P.glow(a, (bx, by), 340, (0.55, 0.68, 0.70), power=0.34, seed=95)
    a = P.glow(a, (bx, by), 120, (0.80, 0.90, 0.90), power=0.45, seed=96)
    a = P.beam(a, (bx, by), (bx + 300, H * 0.92), 380, (0.22, 0.32, 0.34), power=0.16, seed=97)
    a = P.light(a, P.mask(lambda d: d.ellipse([bx - 26, by - 26, bx + 26, by + 26], fill=255),
                          blur=9, breakup=0.3, seed=98), (0.88, 0.94, 0.92), 0.85)

    # mirror: tall slab, slightly off-centre
    mx, my = W * 0.50, H * 0.40
    mw, mh = W * 0.66, H * 0.52
    a = P.plane(a, [(mx - mw / 2 - 10, my - mh / 2 - 10), (mx + mw / 2 + 10, my - mh / 2 - 10),
                    (mx + mw / 2 + 10, my + mh / 2 + 10), (mx - mw / 2 - 10, my + mh / 2 + 10)],
                (0.034, 0.056, 0.064), seed=99, blur=10, breakup=0.28)
    gm = P.mask(lambda d: d.rounded_rectangle(
        [mx - mw / 2 + 12, my - mh / 2 + 12, mx + mw / 2 - 12, my + mh / 2 - 12],
        radius=16, fill=255), blur=8, breakup=0.16, seed=100)
    a = P.paint(a, gm, None, shade=P.grad((0.115, 0.175, 0.190), (0.055, 0.095, 0.110)))
    # a soft highlight down the glass, as if the bulb were behind us
    a = P.glow(a, (mx - mw * 0.24, my - mh * 0.26), 260, (0.14, 0.21, 0.22),
               power=0.22, squash=0.75, seed=101)
    # silvering speckle — old mirrors are blotchy
    sp = P.fbm(H, W, seed=102, cx=22, cy=22, octaves=3)
    a = np.clip(a * (0.93 + 0.16 * sp[..., None] * gm[..., None]), 0, 1)
    # frame edge
    a = P.light(a, P.mask(lambda d: d.rounded_rectangle(
        [mx - mw / 2 - 10, my - mh / 2 - 10, mx + mw / 2 + 10, my + mh / 2 + 10],
        radius=22, outline=255, width=6), blur=7, breakup=0.5, seed=103),
        (0.30, 0.46, 0.50), 0.22)
    # the crack: a bright seam with a thin shadow beside it
    cr = [(mx - mw * 0.30, my - mh * 0.44), (mx - mw * 0.10, my - mh * 0.16),
          (mx - mw * 0.05, my - mh * 0.10), (mx + mw * 0.10, my - mh * 0.30)]
    # the crack is a *soft* seam: a wide dim halo with a faint core. A thin
    # hard line aliases into a dotted seam once the grade crushes it.
    a = P.light(a, P.mask(lambda d: d.line(cr, fill=90, width=6), blur=5.5,
                          breakup=0.55, seed=104), (0.22, 0.30, 0.32), 0.55)
    a = P.light(a, P.mask(lambda d: d.line(cr, fill=255, width=2), blur=2.6,
                          breakup=0.35, seed=105), (0.32, 0.42, 0.44), 0.30)

    # sink and taps, foreground, soft
    a = P.plane(a, [(-40, H * 0.79), (W + 40, H * 0.775), (W + 40, H + 40), (-40, H + 40)],
                (0.026, 0.044, 0.052), seed=105, blur=14, breakup=0.4)
    a = P.paint(a, P.mask(lambda d: d.ellipse([W * 0.28, H * 0.80, W * 0.72, H * 0.90],
                                              fill=255), blur=18, breakup=0.35, seed=106),
                (0.040, 0.066, 0.076))
    a = P.light(a, P.mask(lambda d: d.arc([W * 0.28, H * 0.79, W * 0.72, H * 0.92], 190, 350,
                                          fill=255, width=5), blur=4, seed=107),
                (0.30, 0.44, 0.46), 0.30)
    a = P.canvas(a, seed=7, amount=0.08)
    return _crush(a, 0.004, 1.18)


def bathroom(t, light_on=1.0, razor_shake=0.0):
    a = _cached("bath", _bath_plate)
    # steam drifting through the beam — this is what sells the wet room
    st = P.fbm(H, W, seed=110, cx=3, cy=3, octaves=4)
    yy = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    drift = np.roll(st, int(30 * math.sin(t * 0.4)), axis=1)
    steam = np.clip(drift * 0.5 + 0.35 * np.exp(-((yy - 0.45) ** 2) / 0.10) *
                    np.exp(-((np.arange(W)[None, :] - W * 0.35) ** 2) / (2 * (W * 0.30) ** 2)), 0, 1)
    a = P.light(a, steam * 0.55, (0.15, 0.21, 0.22), 0.16)
    a = P.dust(a, t, n=60, seed=111, power=0.16)
    if light_on < 1.0:
        a = np.clip(a * (0.42 + 0.58 * light_on), 0, 1)
    return P.to_img(a)


# ============================================================ 4. OFFICE
def _office_plate():
    """Glass wall, a city at night, one desk. Cold and expensive."""
    a = P.blank((0.018, 0.034, 0.042))

    # sky through the glass, and the city haze above the rooftops
    a = P.haze(a, 0, int(H * 0.50), (0.045, 0.085, 0.105), power=0.55, seed=121)
    a = P.glow(a, (W * 0.62, H * 0.30), 420, (0.09, 0.15, 0.17), power=0.20, seed=122, squash=0.7)

    # skyline in three depth bands — the far one paler and softer
    for band, (ybase, col, blur, hmin, hmax) in enumerate([
            (H * 0.735, (0.055, 0.10, 0.12), 11, 110, 330),
            (H * 0.74, (0.034, 0.066, 0.082), 6, 150, 420),
            (H * 0.745, (0.020, 0.042, 0.054), 3, 190, 500)]):
        rng = np.random.default_rng(130 + band)
        x = -40
        while x < W + 40:
            w = int(rng.integers(46, 120))
            h = int(rng.integers(hmin, hmax))
            a = P.paint(a, P.mask(lambda d, x=x, y=ybase - h, w=w, yb=ybase:
                                  d.rectangle([x, y, x + w, yb], fill=255),
                                  blur=blur, breakup=0.45, seed=140 + band * 7 + int(x) % 13,
                                  cells=6), col, alpha=1.0)
            x += w + int(rng.integers(6, 30))
    # windows: scattered warm and cold points, brighter on the near band
    rng = np.random.default_rng(150)
    wins = []
    for _ in range(190):
        wins.append((rng.uniform(0, W), rng.uniform(H * 0.34, H * 0.735),
                     rng.uniform(1.5, 3.2), rng.uniform(0.04, 0.15),
                     rng.random() < 0.30))
    for warm in (True, False):
        sel = [w for w in wins if w[4] is warm]
        col = (0.52, 0.48, 0.34) if warm else (0.40, 0.56, 0.58)
        a = P.light(a, P.mask(lambda d, sel=sel: [d.rectangle(
            [x - r, y - r, x + r, y + r], fill=int(255 * min(1.0, am * 3.0)))
            for (x, y, r, am, _) in sel], blur=5.0, breakup=0.50,
            seed=150 + int(warm), cells=3), col, 0.55)
    a = P.haze(a, int(H * 0.40), int(H * 0.74), (0.055, 0.095, 0.11), power=0.42, seed=123)

    # mullions: vertical structure in front of the city
    for i in range(4):
        x = i * W / 3
        a = P.plane(a, [(x - 7, -20), (x + 7, -20), (x + 7, H * 0.745), (x - 7, H * 0.745)],
                    (0.016, 0.030, 0.038), seed=160 + i, blur=4, breakup=0.25)
        a = P.light(a, P.mask(lambda d, x=x: d.line([(x + 8, 0), (x + 8, H * 0.745)],
                                                    fill=255, width=3), blur=2,
                              breakup=0.3, seed=170 + i), (0.22, 0.36, 0.40), 0.26)

    # desk, foreground, big and soft
    a = P.plane(a, [(-40, H * 0.862), (W + 40, H * 0.820), (W + 40, H + 40), (-40, H + 40)],
                (0.024, 0.040, 0.048), seed=180, blur=12, breakup=0.4)
    a = P.surface(a, (0, int(H * 0.83), W, H), None, seed=181, amount=0.24, cells=7)
    a = P.light(a, P.mask(lambda d: d.line([(-40, H * 0.862), (W + 40, H * 0.820)],
                                           fill=255, width=6), blur=4, breakup=0.35, seed=182),
                (0.34, 0.50, 0.52), 0.40)
    # reflections of the city in the polished desk
    a = P.glow(a, (W * 0.70, H * 0.92), 300, (0.10, 0.18, 0.20), power=0.14,
               squash=0.28, seed=183)

    # desk lamp: one warm-ish pool where Sikder stands
    a = P.glow(a, (W * 0.78, H * 0.60), 300, (0.44, 0.56, 0.56), power=0.26, seed=184, squash=0.8)
    a = P.beam(a, (W * 0.86, H * 0.34), (W * 0.72, H * 0.84), 280, (0.16, 0.22, 0.22),
               power=0.18, seed=185)
    a = P.canvas(a, seed=8, amount=0.07)
    return _crush(a, 0.004, 1.20)


def office(t, light=1.0):
    a = _cached("office", _office_plate)
    a = P.dust(a, t, n=80, seed=186, power=0.18, region=(0, 0, W, H * 0.85))
    a = P.haze(a, int(H * 0.45), int(H * 0.85), (0.05, 0.085, 0.10), power=0.22, seed=187)
    if light < 1.0:
        a = np.clip(a * (0.5 + 0.5 * light), 0, 1)
    return P.to_img(a)


# ============================================================ 5. ROAD / NIGHT
def _road_plate():
    """An empty road at 2 a.m., one streetlamp, fog thick enough to hide the
    horizon. The car arrives later as a painted silhouette."""
    a = P.blank((0.028, 0.048, 0.062))

    # sky: a slow ramp plus a light-polluted glow near the horizon
    a = P.paint(a, np.ones((H, W), np.float32), None,
                shade=P.grad((0.016, 0.030, 0.044), (0.075, 0.112, 0.130)))
    a = P.glow(a, (W * 0.55, H * 0.60), 620, (0.10, 0.14, 0.15), power=0.30, squash=0.42, seed=201)
    # cloud mass, painted, not flat
    cl = P.fbm(H, W, seed=202, cx=3, cy=5, octaves=5)
    skyk = np.clip(1.0 - np.linspace(0, 1, H, dtype=np.float32)[:, None] / 0.62, 0, 1)
    a = np.clip(a * (1.0 + ((cl - 0.5) * 0.55 * skyk)[..., None]), 0, 1)

    # distant treeline / low buildings, nearly eaten by the fog
    rng = np.random.default_rng(203)
    x = -30
    while x < W + 30:
        w = int(rng.integers(44, 120))
        h = int(rng.integers(24, 92))
        a = P.paint(a, P.mask(lambda d, x=x, h=h, w=w: d.rectangle(
            [x, H * 0.62 - h, x + w, H * 0.625], fill=255), blur=9, breakup=0.5,
            seed=210 + int(x) % 17, cells=5), (0.038, 0.070, 0.082), alpha=0.95)
        x += w + int(rng.integers(6, 30))
    a = P.haze(a, int(H * 0.40), int(H * 0.64), (0.10, 0.15, 0.16), power=0.62, seed=204)

    # road surface
    a = P.plane(a, [(-40, H * 0.618), (W + 40, H * 0.618), (W + 40, H + 40), (-40, H + 40)],
                (0.030, 0.044, 0.052), seed=205, blur=10, breakup=0.35)
    a = P.surface(a, (0, int(H * 0.62), W, H), None, seed=206, amount=0.22, cells=8)
    # tarmac catching the lamp — a soft wedge, not a gradient band
    a = P.paint(a, P.mask(lambda d: d.polygon([(W * 0.34, H * 0.62), (W * 0.60, H * 0.62),
                                               (W * 1.02, H), (W * 0.16, H)], fill=255),
                          blur=46, breakup=0.45, seed=207, cells=4),
                (0.070, 0.092, 0.098), alpha=0.85)
    # centre dashes in perspective, each one a painted stroke
    for i in range(7):
        k = i / 7
        y0 = H * 0.635 + (H * 0.365) * (k ** 1.75)
        w0 = 5 + 46 * k
        h0 = 8 + 46 * k
        a = P.paint(a, P.mask(lambda d, y0=y0, w0=w0, h0=h0: d.rectangle(
            [W / 2 - w0 / 2, y0, W / 2 + w0 / 2, y0 + h0], fill=255),
            blur=6 + 10 * k, breakup=0.5, seed=220 + i, cells=3),
            (0.34, 0.40, 0.40), alpha=0.55)
    # wet patches reflecting the lamp
    a = P.glow(a, (W * 0.30, H * 0.78), 260, (0.14, 0.17, 0.17), power=0.20,
               squash=0.20, seed=208)
    a = P.glow(a, (W * 0.62, H * 0.90), 340, (0.10, 0.13, 0.14), power=0.14,
               squash=0.16, seed=209)

    # streetlamp, left — the key light of the whole sequence
    lx, ly = W * 0.16, H * 0.30
    a = P.plane(a, [(lx - 8, ly), (lx + 8, ly), (lx + 11, H * 0.63), (lx - 11, H * 0.63)],
                (0.014, 0.024, 0.030), seed=230, blur=4, breakup=0.3)
    a = P.plane(a, [(lx, ly - 6), (lx + 128, ly - 40), (lx + 128, ly - 26), (lx, ly + 8)],
                (0.014, 0.024, 0.030), seed=231, blur=5, breakup=0.3)
    a = P.glow(a, (lx + 120, ly - 34), 360, (0.58, 0.60, 0.50), power=0.34, seed=232)
    a = P.glow(a, (lx + 120, ly - 34), 120, (0.82, 0.84, 0.72), power=0.42, seed=233)
    a = P.beam(a, (lx + 120, ly - 30), (lx + 210, H * 0.96), 420, (0.16, 0.18, 0.16),
               power=0.16, seed=234)
    a = P.light(a, P.mask(lambda d: d.ellipse([lx + 104, ly - 50, lx + 136, ly - 18], fill=255),
                          blur=10, breakup=0.3, seed=235), (0.90, 0.90, 0.78), 0.80)

    # fog: thicker than anywhere else in the film
    a = P.haze(a, int(H * 0.46), int(H * 0.80), (0.12, 0.16, 0.17), power=0.40, seed=236,
               softness=0.70)
    a = P.haze(a, int(H * 0.55), int(H * 1.0), (0.06, 0.09, 0.10), power=0.26, seed=237,
               softness=0.80)
    a = P.canvas(a, seed=9, amount=0.08)
    return _crush(a, 0.004, 1.15)


def roadside(t, headlights=1.0):
    a = _cached("road", _road_plate)
    # drifting ground fog, the thing that makes the road feel cold
    n = P.fbm(H, W, seed=240, cx=2, cy=4, octaves=4)
    band = np.exp(-((np.linspace(0, 1, H, dtype=np.float32)[:, None] - 0.72) ** 2) / 0.030)
    a = P.light(a, np.roll(n, int(60 * math.sin(t * 0.22)), axis=1) * band, (0.12, 0.16, 0.17), 0.16)
    a = P.dust(a, t, n=50, seed=241, power=0.10, region=(0, H * 0.35, W, H * 0.9))
    return P.to_img(a)


def car_exterior_dark(t):
    """The car as a painted silhouette with one lit window and a red tail lamp —
    the only legal bright thing in the shot."""
    a = _cached("road", _road_plate)
    bx, by = W * 0.50, H * 0.66
    # body: soft-edged, uneven, because it is 30 m away in fog
    a = P.paint(a, P.mask(lambda d: d.rounded_rectangle(
        [bx - 306, by - 62, bx + 306, by + 112], radius=50, fill=255),
        blur=11, breakup=0.40, seed=250, cells=6), (0.014, 0.024, 0.032), alpha=0.97)
    a = P.paint(a, P.mask(lambda d: d.rounded_rectangle(
        [bx - 196, by - 176, bx + 152, by - 38], radius=56, fill=255),
        blur=13, breakup=0.40, seed=251, cells=6), (0.013, 0.022, 0.030), alpha=0.97)
    # glass, faintly lit from inside — the door is about to open
    a = P.paint(a, P.mask(lambda d: d.rounded_rectangle(
        [bx - 164, by - 158, bx + 44, by - 54], radius=32, fill=255),
        blur=9, breakup=0.30, seed=252), (0.070, 0.098, 0.108), alpha=0.9)
    a = P.glow(a, (bx - 60, by - 106), 130, (0.16, 0.20, 0.20), power=0.16, seed=253)
    # tail lamp
    a = P.glow(a, (bx - 276, by - 8), 150, (0.85, 0.14, 0.12), power=0.40, seed=254)
    a = P.paint(a, P.mask(lambda d: d.rounded_rectangle(
        [bx - 302, by - 32, bx - 250, by + 16], radius=12, fill=255),
        blur=5, breakup=0.2, seed=255), (0.62, 0.10, 0.10), alpha=0.95)
    # fog in front of the car, so it sits *in* the night
    a = P.haze(a, int(H * 0.55), int(H * 0.78), (0.09, 0.13, 0.14), power=0.26, seed=256,
               softness=0.55)
    a = P.dust(a, t, n=40, seed=257, power=0.10, region=(0, H * 0.3, W, H * 0.85))
    return P.to_img(a)


from PIL import ImageFilter  # noqa: E402  (used by crowd_silhouettes)
