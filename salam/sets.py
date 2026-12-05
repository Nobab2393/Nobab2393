"""The five sets of সালাম, স্যার, built from flat card plus light.

Every set is a function of time so nothing is a still image: dust drifts, fog
breathes, a phone screen pulses. The sets carry most of the cinema, which is the
point of a stick-figure film — the figure stays simple, the world does not.
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import cine as Cn  # noqa: E402

W, H = Cn.W, Cn.H


# ---------------------------------------------------------------- 1. CAR
def car_interior(t, look=0.0, mirror_glow=0.0):
    """The back of a car seen from the driver's seat: windscreen ahead, the mirror
    above it, the seat behind. The mirror is what the film opens on."""
    img = Image.new("RGB", (W, H), Cn.BLACK)
    d = ImageDraw.Draw(img)

    # windscreen: a big soft aperture of night outside
    d.polygon([(60, 120), (W - 60, 90), (W - 20, 780), (20, 820)], fill=(12, 26, 32))
    # street beyond the glass
    for i in range(9):
        x = 90 + i * 118
        hgt = 90 + (i * 37) % 170
        d.rectangle([x, 780 - hgt, x + 74, 800], fill=(18, 36, 42))
    # rain on the glass
    rng = np.random.default_rng(9)
    for i in range(120):
        rx = rng.uniform(50, W - 50)
        ry = rng.uniform(130, 790)
        ln = rng.uniform(10, 46)
        a = int(rng.uniform(12, 34))
        d.line([(rx, ry), (rx + 2, ry + ln)], fill=(90, 140, 150), width=1)

    # interior pillars and roof
    d.polygon([(0, 0), (W, 0), (W, 110), (0, 140)], fill=(8, 14, 18))
    d.polygon([(0, 0), (56, 60), (40, H), (0, H)], fill=(7, 12, 16))
    d.polygon([(W, 0), (W - 56, 60), (W - 40, H), (W, H)], fill=(7, 12, 16))

    # dashboard
    d.rectangle([0, 900, W, H], fill=(9, 16, 20))
    d.line([(0, 900), (W, 900)], fill=(30, 52, 60), width=4)

    # rear-view mirror: a rounded slab, the frame is the shot
    mx, my, mw, mh = W * 0.5, 210, 430, 150
    d.rounded_rectangle([mx - mw / 2, my - mh / 2, mx + mw / 2, my + mh / 2],
                        radius=26, fill=(14, 24, 28), outline=(44, 70, 78), width=4)
    # the mirror glass catches a little light and the driver's eyes live here
    glass = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glass)
    gd.rounded_rectangle([mx - mw / 2 + 12, my - mh / 2 + 12, mx + mw / 2 - 12, my + mh / 2 - 12],
                         radius=18, fill=(20, 40, 46, 255))
    for i in range(40):                      # a faint reflection gradient
        yy = my - mh / 2 + 12 + i * 3
        a = int(60 * (1 - i / 40))
        gd.line([(mx - mw / 2 + 12, yy), (mx + mw / 2 - 12, yy)], fill=(60, 100, 110, a))
    img = Image.alpha_composite(img.convert("RGBA"), glass).convert("RGB")

    # mirror stem
    d = ImageDraw.Draw(img)
    d.rectangle([mx - 12, 0, mx + 12, my - mh / 2 + 4], fill=(10, 18, 22))

    # the passenger behind, only ever a dark shape with a phone-lit face
    if look > 0:
        px, py = W * 0.70, 150
        pass

    img = Cn.fog(img, t, amount=0.10, drift=0.2)
    return img


# ---------------------------------------------------------------- 2. NEWS / FLASHBACK
def newsroom(t, tv_on=1.0):
    """A shabby room in 2016, a CRT on a crate, a crowd outside a gate.
    Flashback grade: colder and flatter than the present day."""
    img = Image.new("RGB", (W, H), (10, 16, 20))
    d = ImageDraw.Draw(img)
    # wall with damp stains
    rng = np.random.default_rng(21)
    for i in range(26):
        x = rng.uniform(0, W)
        y = rng.uniform(0, H * 0.75)
        r = rng.uniform(40, 190)
        d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6],
                  fill=(int(12 + rng.uniform(0, 8)), int(20 + rng.uniform(0, 8)), int(24 + rng.uniform(0, 6))))
    d.rectangle([0, H * 0.78, W, H], fill=(8, 12, 15))

    # CRT on a crate, centre
    cx, cy = W * 0.5, H * 0.40
    d.rectangle([cx - 210, cy + 170, cx + 210, cy + 260], fill=(14, 20, 24))   # crate
    d.rounded_rectangle([cx - 230, cy - 170, cx + 230, cy + 180], radius=18,
                        fill=(8, 11, 14), outline=(34, 46, 52), width=5)
    d.rounded_rectangle([cx - 206, cy - 148, cx + 194, cy + 150], radius=12,
                        fill=(26, 44, 50) if tv_on else (12, 18, 20))
    # scanlines + a flicker
    if tv_on:
        for i in range(0, 300, 4):
            d.line([(cx - 206, cy - 148 + i), (cx + 194, cy - 148 + i)],
                   fill=(34, 58, 64), width=1)
        d.ellipse([cx + 206, cy + 120, cx + 220, cy + 134], fill=(200, 40, 36))

    # flashlight bursts from the crowd
    for i in range(3):
        bx = 120 + i * 340 + math.sin(t * 3 + i) * 30
        by = H * 0.62
        d.ellipse([bx - 26, by - 26, bx + 26, by + 26], fill=(30, 40, 44))

    img = Cn.fog(img, t, amount=0.14, drift=0.28)
    return img


def crowd_silhouettes(n=9, y=H * 0.66, seed=5):
    """Heads and shoulders packed along a line — a crowd reads from overlapping
    silhouettes at one value, not from drawn people."""
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rng = np.random.default_rng(seed)
    for i in range(n):
        x = (i + 0.5) * (W / n) + rng.uniform(-26, 26)
        r = rng.uniform(34, 46)
        top = y - rng.uniform(0, 40)
        d.ellipse([x - r, top - r, x + r, top + r], fill=(6, 10, 14, 255))
        d.rounded_rectangle([x - r * 1.8, top + r * 0.7, x + r * 1.8, H],
                            radius=30, fill=(6, 10, 14, 255))
    return layer


# ---------------------------------------------------------------- 3. BATHROOM
def bathroom(t, light_on=1.0, razor_shake=0.0):
    """A cracked bathroom mirror over a sink. One bulb, cold. The mirror is the
    whole shot — it is where a man looks at who he is becoming."""
    img = Image.new("RGB", (W, H), (8, 14, 18))
    d = ImageDraw.Draw(img)
    # tiled wall
    for ty in range(0, H, 96):
        for tx in range(0, W, 96):
            k = ((tx // 96) + (ty // 96)) % 2
            c = (16, 28, 34) if k else (13, 24, 30)
            d.rectangle([tx, ty, tx + 94, ty + 94], fill=c)

    # the bulb: one strong source, top left
    bx, by = W * 0.22, H * 0.10
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(300, 0, -12):
        a = int(52 * (1 - r / 300) ** 2 * light_on)
        gd.ellipse([bx - r, by - r, bx + r, by + r], fill=(180, 210, 215, a))
    img = Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")
    d = ImageDraw.Draw(img)
    d.ellipse([bx - 26, by - 26, bx + 26, by + 26], fill=(230, 240, 238) if light_on else (40, 50, 52))

    # mirror: a tall rounded slab, slightly off-centre
    mx, my = W * 0.50, H * 0.40
    mw, mh = W * 0.66, H * 0.52
    d.rounded_rectangle([mx - mw / 2, my - mh / 2, mx + mw / 2, my + mh / 2],
                        radius=30, fill=(15, 26, 32), outline=(50, 76, 84), width=5)
    # reflection tints a touch lighter than the room
    d.rounded_rectangle([mx - mw / 2 + 14, my - mh / 2 + 14, mx + mw / 2 - 14, my + mh / 2 - 14],
                        radius=20, fill=(20, 36, 42))
    # a crack across the corner
    d.line([(mx - mw * 0.30, my - mh * 0.44), (mx - mw * 0.05, my - mh * 0.10),
            (mx + mw * 0.10, my - mh * 0.30)], fill=(44, 66, 72), width=3)

    # sink
    d.rectangle([0, H * 0.78, W, H], fill=(10, 18, 22))
    d.ellipse([W * 0.30, H * 0.80, W * 0.70, H * 0.88], fill=(22, 38, 44))
    img = Cn.fog(img, t, amount=0.12, drift=0.22)
    return img


# ---------------------------------------------------------------- 4. OFFICE
def office(t, light=1.0):
    """Sikder's office: glass, city lights, one desk. Cold and expensive."""
    img = Image.new("RGB", (W, H), (7, 13, 17))
    d = ImageDraw.Draw(img)
    # floor-to-ceiling glass with a night skyline
    d.rectangle([0, 0, W, H * 0.74], fill=(10, 22, 30))
    rng = np.random.default_rng(33)
    for i in range(22):
        x = i * 52 + rng.integers(-10, 10)
        bh = int(rng.integers(120, 420))
        d.rectangle([x, int(H * 0.74) - bh, x + int(rng.integers(28, 46)), int(H * 0.74)],
                    fill=(14, 28, 36))
        for wy in range(int(H * 0.74 - bh + 20), int(H * 0.74 - 10), 34):
            if rng.random() < 0.35:
                d.rectangle([x + 8, wy, x + 18, wy + 10], fill=(120, 150, 140))
    # mullions
    for i in range(4):
        x = i * W / 3
        d.rectangle([x - 6, 0, x + 6, H * 0.74], fill=(9, 18, 24))
    # desk, foreground, big
    d.polygon([(-40, H * 0.86), (W + 40, H * 0.82), (W + 40, H), (-40, H)], fill=(11, 18, 22))
    d.line([(-40, H * 0.86), (W + 40, H * 0.82)], fill=(38, 60, 66), width=5)
    # a single desk lamp pool
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(260, 0, -14):
        a = int(40 * (1 - r / 260) ** 2 * light)
        gd.ellipse([W * 0.78 - r, H * 0.60 - r, W * 0.78 + r, H * 0.60 + r],
                   fill=(150, 190, 200, a))
    img = Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")
    img = Cn.fog(img, t, amount=0.09, drift=0.18)
    return img


# ---------------------------------------------------------------- 5. ROADSIDE / NIGHT
def roadside(t, headlights=1.0):
    """An empty road at 2 a.m. The car with one door open, the horizon, a single
    streetlamp. This is where the bag gets opened."""
    img = Image.new("RGB", (W, H), (6, 10, 14))
    d = ImageDraw.Draw(img)
    # sky
    for y in range(int(H * 0.62)):
        k = y / (H * 0.62)
        d.line([(0, y), (W, y)], fill=(int(8 + 22 * k), int(14 + 26 * k), int(22 + 30 * k)))
    # distant treeline / buildings
    rng = np.random.default_rng(44)
    x = -20
    while x < W + 20:
        wdt = int(rng.integers(40, 110))
        hgt = int(rng.integers(30, 120))
        d.rectangle([x, H * 0.62 - hgt, x + wdt, H * 0.62], fill=(10, 18, 24))
        x += wdt + int(rng.integers(4, 26))
    # road
    d.rectangle([0, H * 0.62, W, H], fill=(13, 19, 24))
    d.polygon([(W * 0.42, H * 0.62), (W * 0.58, H * 0.62), (W, H), (0, H)], fill=(17, 24, 30))
    for i in range(7):                     # centre dashes, in perspective
        k = i / 7
        y0 = H * 0.64 + (H * 0.36) * (k ** 1.7)
        w0 = 6 + 42 * k
        d.rectangle([W / 2 - w0 / 2, y0, W / 2 + w0 / 2, y0 + 10 + 40 * k],
                    fill=(70, 92, 96))
    # streetlamp, left, the key light
    lx, ly = W * 0.16, H * 0.30
    d.rectangle([lx - 7, ly, lx + 7, H * 0.63], fill=(9, 15, 19))
    d.line([(lx, ly), (lx + 120, ly - 30)], fill=(9, 15, 19), width=10)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(340, 0, -16):
        a = int(46 * (1 - r / 340) ** 2)
        gd.ellipse([lx + 120 - r, ly - 30 - r, lx + 120 + r, ly - 30 + r],
                   fill=(200, 214, 190, a))
    img = Image.alpha_composite(img.convert("RGBA"), glow).convert("RGB")
    img = Cn.fog(img, t, amount=0.20, drift=0.30)   # roadside fog is thicker
    return img


def car_exterior_dark(t):
    """The car itself, rear three-quarter, as a black silhouette with one lit
    window — the door about to open."""
    base = roadside(t)
    d = ImageDraw.Draw(base)
    # body
    bx, by = W * 0.50, H * 0.66
    d.rounded_rectangle([bx - 300, by - 60, bx + 300, by + 110], radius=46, fill=(9, 14, 18))
    d.rounded_rectangle([bx - 190, by - 170, bx + 150, by - 40], radius=52, fill=(9, 14, 18))
    # glass, faint
    d.rounded_rectangle([bx - 160, by - 152, bx + 40, by - 56], radius=30, fill=(16, 28, 34))
    # red tail light — one legal bright thing
    d.rounded_rectangle([bx - 300, by - 30, bx - 250, by + 14], radius=10, fill=(120, 22, 22))
    return base
