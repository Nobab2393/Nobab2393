"""রাত দুইটার ঘোষণা — পার্ট ৩/৩ · «শেষ ঘোষণা».

The last half hour of the shift, and the darkest of the three: the same room, the same red lamp,
one stop lower, longer shadows, heavier grain; then at 1:34 the sky turns blue under everything
and the red ON AIR light refuses to go out.

The people are 2D cel drawings (`cel_actors.py`); the only movement on a face is the eyes and the
mouth — the mouth driven by the level of the line, the eyes on their own clock.

    python3 film.py                      # whole film -> build/video.mp4
    python3 film.py --stills 4,20,52     # review frames into build/still-*.png
"""

import argparse
import bisect
import json
import math
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import cel_actors
import deva
import lines as L

HERE = os.path.dirname(os.path.abspath(__file__))
SC = os.path.join(HERE, "scene")
BUILD = os.path.join(HERE, "build")
W, H = 1080, 1920
FPS = 24
M = 1.40

BN = "০১২৩৪৫৬৭৮৯"


def bn(n):
    return "".join(BN[int(c)] if c.isdigit() else c for c in str(n))


_mono = {}


def mono(size):
    if size not in _mono:
        import glob
        cand = glob.glob("/usr/share/fonts/**/DejaVuSansMono.ttf", recursive=True) + \
               glob.glob(os.path.join(HERE, "fonts", "*Mono*.ttf"))
        _mono[size] = ImageFont.truetype(cand[0], size) if cand else ImageFont.load_default()
    return _mono[size]


_plates = {}


def background(name, flip=False, dark=1.0):
    key = (name, flip, round(dark, 3))
    if key not in _plates:
        im = Image.open(os.path.join(SC, "bg-%s.png" % name)).convert("RGB")
        want = 9 / 16
        if im.width / im.height > want:
            nw = int(im.height * want)
            im = im.crop(((im.width - nw) // 2, 0, (im.width - nw) // 2 + nw, im.height))
        else:
            nh = int(im.width / want)
            im = im.crop((0, (im.height - nh) // 2, im.width, (im.height - nh) // 2 + nh))
        im = im.resize((int(W * M), int(H * M)), Image.LANCZOS)
        if dark != 1.0:
            a = np.asarray(im).astype(np.float32) * dark
            im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")
        _plates[key] = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
    return _plates[key]


def camera(shot, u):
    c0, c1 = shot["cam"]
    k = u * u * (3 - 2 * u)
    return (c0[0] + (c1[0] - c0[0]) * k,
            c0[1] + (c1[1] - c0[1]) * k,
            c0[2] + (c1[2] - c0[2]) * k)


def view(shot, u):
    plate = background(shot["bg"], shot.get("flip", False), shot.get("dark", 1.0))
    pw, ph = plate.size
    cx, cy, z = camera(shot, min(u, 1.0))
    d = shot.get("drift", 1.0)
    if d:
        ph0 = shot.get("seed", 0.0) * 6.283
        cx += 0.0022 * d * math.sin(6.0 * u + ph0)
        cy += 0.0015 * d * math.cos(4.5 * u + ph0 * 1.7)
    z = max(1.0, z)
    cw, ch = pw / z, ph / z
    x0 = min(max(cx * pw - cw / 2, 0), pw - cw)
    y0 = min(max(cy * ph - ch / 2, 0), ph - ch)
    im = plate.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.LANCZOS)
    return im


# --------------------------------------------------------------------------- the light
# plate -> (direction toward the practical, its colour, how much of it lands on a face)
LIGHT = {
    "studio-wide": ((0.55, -0.35), (1.00, 0.94, 0.86), 0.42),
    "console": ((0.35, -0.55), (1.00, 0.92, 0.84), 0.38),
    "corridor": ((0.30, -0.50), (1.00, 0.90, 0.78), 0.48),
    "1995-archive": ((0.00, -0.65), (1.00, 0.89, 0.72), 0.50),
    "salma-room": ((0.50, -0.28), (1.00, 0.84, 0.66), 0.50),
    "archive": ((0.25, -0.50), (0.98, 0.95, 0.88), 0.40),
    "village-room": ((0.60, -0.30), (1.00, 0.86, 0.68), 0.46),
    "dawn-studio": ((0.55, 0.10), (0.74, 0.86, 1.00), 0.38),
    "studio-mic": ((0.60, -0.30), (1.00, 0.92, 0.84), 0.40),
    "tape": ((0.45, -0.40), (1.00, 0.92, 0.82), 0.40),
    "radio-dial": ((0.30, -0.45), (1.00, 0.90, 0.76), 0.42),
    "nana-bed": ((0.50, -0.30), (1.00, 0.88, 0.72), 0.44),
}


# plate -> the row where a standing figure's feet meet the floor (fractions of the plate).
# The camera decides where that lands in frame, so a medium shot simply crops the feet away
# instead of hanging the drawing in the air.
FLOOR = {
    "1995-archive": 0.90, "salma-room": 0.80, "corridor": 0.90, "studio-wide": 0.90,
    "dawn-studio": 0.86, "archive": 0.90, "village-room": 0.90, "console": 0.95,
    "studio-mic": 0.95, "tape": 0.95, "radio-dial": 0.95, "studio-corner": 0.92,
}


def feet_of(shot, u, hh):
    """Where the feet land in frame, given the plate's floor and this shot's camera."""
    floor = shot.get("floor", FLOOR.get(shot["bg"]))
    if floor is None:
        return None
    _, cy, z = camera(shot, min(u, 1.0))
    fy = (floor - cy) * max(1.0, z) + 0.5
    return min(1.06, max(0.50, fy)) * H


_rl = {}


def room_light(shot, plate, a):
    """Exposure and wrap colour for one figure: read off the plate it is about to stand on.

    Cached per (shot, figure): the plate drifts by a couple of pixels over a shot, and the
    average colour behind a figure does not.
    """
    key = (shot.get("id") or shot["bg"], a["who"], round(a["x"], 3), round(a["head"], 3),
           round(a["h"], 3))
    if key in _rl:
        return _rl[key]
    hh = a["h"] * H
    cx, cy = a["x"] * W, (a["head"] + a["h"] * 0.5) * H
    half_w = max(40, int(0.5 * hh * 0.36))
    box = (int(max(0, cx - half_w)), int(max(0, cy - hh * 0.5)),
           int(min(W, cx + half_w)), int(min(H, cy + hh * 0.5)))
    if box[2] <= box[0] or box[3] <= box[1]:
        return 1.0, (0.5, 0.5, 0.5)
    patch = np.asarray(plate.convert("RGB").crop(box)).astype(np.float32) / 255.0
    lum = float((patch[..., 0] * 0.299 + patch[..., 1] * 0.587 + patch[..., 2] * 0.114).mean())
    col = patch.reshape(-1, 3).mean(axis=0)
    expo = float(np.clip(0.74 + 1.55 * lum, 0.80, 1.16))
    out = (expo, tuple(float(min(1.0, v * 1.25 + 0.04)) for v in col))
    if len(_rl) > 128:
        _rl.clear()
    _rl[key] = out
    return out


def contact(im, x, feet, h, dark=0.55, wide=0.115):
    """The shadow where the shoes meet the floor — without it a figure hovers.

    Built on a small tile and composited back: blurring a full 1080x1920 layer once per figure
    per frame costs more than every other effect in the film put together.
    """
    rx = max(6.0, wide * h)
    ry = max(3.0, 0.022 * h)
    blur = max(3.0, 0.012 * h)
    m = int(blur * 3)
    x0 = int(max(0, x - rx - m))
    x1 = int(min(W, x + rx + m))
    y0 = int(max(0, feet - ry - m))
    y1 = int(min(H, feet + ry * 0.7 + m))
    if x1 <= x0 or y1 <= y0:
        return
    tile = Image.new("RGBA", (x1 - x0, y1 - y0), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    d.ellipse([x - rx - x0, feet - ry - y0, x + rx - x0, feet + ry * 0.7 - y0],
              fill=(4, 6, 8, int(255 * dark)))
    tile = tile.filter(ImageFilter.GaussianBlur(blur))
    im.alpha_composite(tile, (x0, y0))


# --------------------------------------------------------------------------- the cast
def A(who, x, head, h, seed=0.0, voice=None):
    """x, head and h are fractions of the frame — a drawing is placed, not posed.

    `voice` is the line this figure is mouthing when it is not their own — the tired voice that
    answers the announcement is Rahmat's, and the drawing on screen is the 1995 sheet.
    """
    return dict(who=who, x=x, head=head, h=h, seed=seed, voice=voice)


def blink_at(a, t):
    """One blink every three and a half seconds or so, four frames long."""
    seed = a.get("seed", 0.0)
    period = 3.3 + (seed * 7.0) % 0.9
    u = (t + seed * 5.0) % period
    if u < 0.17:
        return math.sin(u / 0.17 * math.pi) ** 0.65
    return 0.0


def mouth_at(beat, t):
    env = beat.get("env") or []
    if not env:
        return None
    i = int((t - beat["at"]) * FPS)
    if i < 0 or i >= len(env):
        return 0.0
    return env[i]


def foreground(im, plate, band, soft=110):
    """Put the plate's near edge back over the actor's legs — standing behind a desk, not on it."""
    if not band:
        return
    y0 = int(H * (1.0 - band))
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    d.rectangle([0, y0 + soft, W, H], fill=255)
    for i in range(soft):
        d.line([(0, y0 + i), (W, y0 + i)], fill=int(255 * (i / float(soft))))
    lay = plate.convert("RGBA")
    lay.putalpha(m)
    im.alpha_composite(lay)


def draw_actors(im, shot, beat, t, u, plate=None):
    """Place the cast, and give each of them only the movement this film allows."""
    light, key, wrap_amt = LIGHT.get(shot["bg"], ((0.0, -0.4), (1.0, 0.96, 0.9), 0.40))
    for a in shot.get("actors", []):
        hh = a["h"] * H
        head = a["head"] * H
        seed = a.get("seed", 0.0)
        speaking = (a.get("voice") or a["who"]) == beat.get("who")
        mouth = mouth_at(beat, t) if speaking else 0.0
        mouth_val = mouth or 0.0

        tilt = 0.0
        if shot.get("tilt"):
            t0, t1 = shot["tilt"]
            tilt = t0 + (t1 - t0) * min(1.0, max(0.0, u))
        tilt += 0.30 * math.sin(t * 0.55 + seed * 6.0)          # the weight, breathing
        bob = -hh * 0.0022 * mouth_val                          # the head dipping on a syllable
        bob += hh * 0.0011 * math.sin(t * 1.9 + seed * 4.0)
        sway = hh * 0.0013 * math.sin(t * 0.62 + seed * 5.0)
        if shot.get("tremor"):
            sway += hh * 0.0014 * math.sin(t * 12.0 + seed)

        # a figure standing behind a desk has its feet out of the frame anyway (the plate's near
        # edge is put back over the legs), so the floor rule only applies where feet can show
        feet_px = None if shot.get("fg") else feet_of(shot, u, hh)
        if feet_px is not None:
            head = feet_px - hh
        expo, wrap_col = room_light(shot, plate, a) if plate is not None else (1.0, (0.4, 0.4, 0.4))
        if shot.get("flat"):                      # a silhouette against the light: no shading
            expo, wrap_amt = 1.0, 0.0
        contact(im, a["x"] * W, head + hh, hh,
                dark=0.26 if shot.get("fg") else 0.52)
        cel_actors.paste(im, a["who"], a["x"] * W + shot.get("lean", 0.0) * W * u, head + hh, hh,
                         blink=blink_at(a, t) if hh > 800 else 0.0, mouth=mouth,
                         tilt=tilt, bob=bob, sway=sway,
                         light=light, key=key, expo=expo, wrap=wrap_col, wrap_amt=wrap_amt)


# --------------------------------------------------------------------------- the grade
def cine(im, t, strength=1.0, dawn=0.0):
    """Part 3's grade: lower key than parts 1 and 2, longer shadows, heavier grain.

    `dawn` 0→1 mixes the same frame toward the blue hour without touching the red: the lamp and
    the ON AIR light keep their own channel, everything else loses its warmth.
    """
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    lum = (a * np.array([0.299, 0.587, 0.114], dtype=np.float32)).sum(axis=2, keepdims=True)
    shadow = np.clip(1.0 - lum * 2.2, 0, 1)
    high = np.clip((lum - 0.42) * 2.0, 0, 1)
    a = a * (1.0 - 0.19) + 0.19 * np.array([0.048, 0.076, 0.094], dtype=np.float32)
    a[..., 2] += 0.058 * shadow[..., 0]
    a[..., 1] += 0.026 * shadow[..., 0]
    a[..., 0] += 0.030 * high[..., 0]
    a = (a - 0.5) * 1.13 + 0.5
    a *= 0.97
    if dawn > 0.0:
        red = np.clip((a[..., 0] - a[..., 1] * 0.85 - 0.02) * 3.2, 0, 1)[..., None]  # keep fires
        cool = np.clip(1.0 - red[..., 0] * 1.4, 0, 1)[..., None]
        wash = np.array([0.030, 0.075, 0.125], dtype=np.float32)
        a = a * (1.0 - 0.42 * dawn * cool) + 0.42 * dawn * cool * (wash * 2.1 + a * 0.30)
        a[..., 2] += 0.030 * dawn * cool[..., 0]
    rng = np.random.default_rng(int(t * 24) + 3)
    a += rng.normal(0, 0.028 * strength, (H, W, 1))
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    a *= (1.0 - 0.46 * np.clip(r - 0.38, 0, 2))[..., None]
    return Image.fromarray(np.clip(a * 255.0, 0, 255).astype(np.uint8), "RGB")


def reception(im, t, amt=1.0):
    """A tape that is not quite tracking: torn lines and snow, in bands."""
    a = np.asarray(im.convert("RGB")).astype(np.float32).copy()
    rng = np.random.default_rng(int(t * 1000) % 99991)
    for _ in range(int(7 * amt)):
        y = int(rng.integers(0, H - 40))
        hh = int(rng.integers(3, 26))
        dx = int(rng.integers(-40, 40) * amt)
        a[y:y + hh] = np.roll(a[y:y + hh], dx, axis=1)
    a += rng.normal(0, 0.05 * amt, (H, W, 1))
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


def drop_out(im, t, amt=1.0):
    """The last two seconds: the picture rolls, tears and gives up."""
    a = np.asarray(im.convert("RGB")).astype(np.float32).copy()
    rng = np.random.default_rng(int(t * 1000) % 99991)
    shift = int(rng.integers(-1, 2) * 40 * amt)
    a = np.roll(a, shift, axis=1)
    for _ in range(int(16 * amt)):
        y = int(rng.integers(0, H - 90))
        hh = int(rng.integers(6, 90))
        a[y:y + hh] = np.roll(a[y:y + hh], int(rng.integers(-160, 160) * amt), axis=1)
        a[y:y + hh] *= float(rng.uniform(0.4, 1.5))
    a += rng.normal(0, 0.09 * amt, (H, W, 1))
    a *= 1.0 - 0.35 * amt
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


def stamp_layer(onair, t_local, pulse=1.0):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    on = (int(t_local * 1.6) % 2 == 0)
    r = 15
    red = (228, 46, 42, 255) if on else (120, 30, 28, 255)
    d.ellipse([54, 58, 54 + 2 * r, 58 + 2 * r], fill=red)
    if pulse < 1.0:                       # the dot that will not go out, glowing wider
        glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        g = ImageDraw.Draw(glow)
        rr = int(r * (1.4 + 1.6 * (1.0 - pulse)))
        g.ellipse([54 + r - rr, 58 + r - rr, 54 + r + rr, 58 + r + rr],
                  fill=(228, 46, 42, int(70 * (1.0 - pulse))))
        lay.alpha_composite(glow.filter(ImageFilter.GaussianBlur(9)))
        d = ImageDraw.Draw(lay)
        d.ellipse([54, 58, 54 + 2 * r, 58 + 2 * r], fill=(240, 60, 54, 255))
    d.text((54 + 2 * r + 16, 48), "ON AIR", font=mono(38), fill=(238, 238, 232, 240))
    d.text((54, 108), "%s AM" % onair, font=mono(30), fill=(214, 208, 200, 220))
    d.text((54, H - 92), "103.3 FM", font=mono(26), fill=(186, 196, 194, 170))
    deva.draw_text(lay, (W - 54, H - 96), L.SHOW, 22, 500, (182, 192, 190), anchor="rm")
    return lay


def add_stamp(im, onair, t_local, pulse=1.0):
    out = im.convert("RGBA")
    out.alpha_composite(stamp_layer(onair, t_local, pulse))
    return out.convert("RGB")


def title_card(alpha):
    im = Image.new("RGB", (W, H), (4, 6, 8))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    deva.draw_text(lay, (W // 2, 820), " পার্ট ৩ · শেষ ঘোষণা", 30, 500, (150, 166, 168))
    deva.draw_text(lay, (W // 2, 900), L.TITLE, 62, 700, (226, 232, 230))
    deva.draw_text(lay, (W // 2, 986), L.SUBTITLE, 28, 400, (168, 96, 90))
    lay.putalpha(lay.split()[3].point(lambda v: int(v * alpha)))
    im = im.convert("RGBA")
    im.alpha_composite(lay)
    return im.convert("RGB")


def end_card():
    im = Image.new("RGBA", (W, H), (4, 6, 8, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([26, 26, W - 26, H - 26], outline=(72, 24, 24, 255), width=3)
    d.ellipse([64, 72, 94, 102], fill=(228, 46, 42, 255))
    d.text((106, 62), "ON AIR", font=mono(34), fill=(232, 66, 58))
    deva.draw_text(im, (64, 132), L.END_CARD2.replace("ON AIR ● ", ""), 26, 500, (150, 76, 70),
                   anchor="lm")
    d.text((190, 116), "FM 103.3", font=mono(24), fill=(150, 76, 70))
    d.line([(64, 176), (W - 64, 176)], fill=(58, 22, 22), width=2)

    deva.draw_text(im, (W // 2, 470), "রেডিও এখনো চালু", 34, 500, (150, 168, 170))
    deva.draw_text(im, (W // 2, 560), L.END_CARD, 58, 700, (240, 78, 66))

    # a listening mark instead of an emoji: a dot with three waves coming off it
    cx, cy = W // 2, 700
    d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=(232, 96, 84, 255))
    for i, rr in enumerate((34, 62, 90)):
        d.arc([cx - rr, cy - rr, cx + rr, cy + rr], -52, 52,
              fill=(232, 96, 84, 235 - i * 60), width=6)
        d.arc([cx - rr, cy - rr, cx + rr, cy + rr], 128, 232,
              fill=(232, 96, 84, 235 - i * 60), width=6)

    deva.draw_text(im, (W // 2, 880), L.TITLE, 52, 700, (226, 234, 232))
    deva.draw_text(im, (W // 2, 948), "ভূত এফএম · ৩ পার্টে সম্পূর্ণ", 26, 400, (140, 158, 158))
    d.line([(W // 2 - 90, 1010), (W // 2 + 90, 1010)], fill=(96, 30, 28), width=2)
    deva.draw_text(im, (W // 2, 1090), "যে নাম পড়া হয়নি,", 32, 500, (222, 92, 80))
    deva.draw_text(im, (W // 2, 1146), "সে আজও জেগে আছে।", 32, 500, (222, 92, 80))
    deva.draw_text(im, (W // 2, 1330), "হেডফোনে শুনুন · সাউন্ড অন করুন", 26, 500, (172, 184, 182))
    deva.draw_text(im, (W // 2, 1580), "পরের রাতের জন্য ফলো করুন", 26, 500, (200, 76, 66))
    return im


# --------------------------------------------------------------------------- the shots
SHOTS = {
    # 1 · the hook — the room, the lamp, and the line that stops the shift
    "s01": dict(bg="studio-wide", dark=0.96, cam=((0.50, 0.54, 1.02), (0.52, 0.50, 1.14)),
                fg=0.47, fg_soft=26, actors=[A("rj", 0.46, 0.29, 0.51, seed=0.11)]),
    "s02": dict(bg="console", dark=0.94, cam=((0.78, 0.13, 3.20), (0.79, 0.14, 3.40)),
                seed=0.31),
    "s03": dict(bg="studio-wide", dark=0.92, cam=((0.46, 0.44, 1.46), (0.46, 0.45, 1.60)),
                fg=0.42, fg_soft=26, actors=[A("rj", 0.47, 0.18, 0.66, seed=0.11)]),

    # 2 · Jalil: who Salma was
    "s04": dict(bg="corridor", dark=0.94, cam=((0.50, 0.50, 1.10), (0.52, 0.52, 1.24)),
                actors=[A("jalil", 0.50, 0.44, 0.50, seed=0.27)]),
    "s05": dict(bg="1995-archive", dark=1.0, cam=((0.50, 0.50, 1.03), (0.50, 0.48, 1.13)),
                actors=[A("rahmat95", 0.34, 0.42, 0.52, seed=0.41),
                        A("salma", 0.68, 0.43, 0.50, seed=0.63)]),

    # 3 · two separate lies
    "s06": dict(bg="corridor", dark=0.92, cam=((0.46, 0.44, 1.40), (0.46, 0.45, 1.52)),
                actors=[A("jalil", 0.46, 0.20, 0.62, seed=0.27)]),
    "s07": dict(bg="salma-room", dark=1.0, cam=((0.52, 0.50, 1.16), (0.50, 0.52, 1.30)),
                actors=[A("rahmat95", 0.36, 0.40, 0.46, seed=0.41)]),
    "s08": dict(bg="salma-room", dark=1.02, cam=((0.44, 0.50, 1.30), (0.46, 0.48, 1.44)),
                actors=[A("salma", 0.44, 0.32, 0.60, seed=0.63)]),

    # 4 · Mitu, and the night she stopped
    "s09": dict(bg="radio-dial", dark=0.94, cam=((0.50, 0.50, 1.06), (0.52, 0.48, 1.18)), rx=0.25),
    "s10": dict(bg="village-room", dark=0.96, cam=((0.50, 0.56, 1.10), (0.48, 0.54, 1.24)),
                rx=0.12),
    "s11": dict(bg="tape", dark=0.94, cam=((0.50, 0.52, 1.10), (0.52, 0.50, 1.26)), rx=0.2),

    # 5 · the set was built to talk to a dead boy
    "s12": dict(bg="1995-archive", dark=0.98, cam=((0.47, 0.50, 1.30), (0.47, 0.52, 1.42)),
                fg=0.19, fg_soft=34, actors=[A("rahmat95", 0.44, 0.36, 0.58, seed=0.41)]),
    "s13": dict(bg="studio-mic", dark=0.92, cam=((0.50, 0.50, 1.10), (0.52, 0.48, 1.24))),
    "s14": dict(bg="archive", dark=0.92, cam=((0.50, 0.52, 1.06), (0.50, 0.50, 1.18)),
                actors=[A("rj", 0.34, 0.40, 0.44, seed=0.11)]),
    "s15": dict(bg="radio-dial", dark=0.90, cam=((0.48, 0.48, 1.20), (0.50, 0.46, 1.34)), rx=0.4),

    # 6 · only one voice can stop it
    "s16": dict(bg="1995-archive", dark=0.96, cam=((0.48, 0.44, 1.36), (0.48, 0.45, 1.48)),
                fg=0.20, fg_soft=34, actors=[A("rahmat95", 0.48, 0.20, 0.72, seed=0.41)]),
    "s17": dict(bg="console", dark=0.90, cam=((0.55, 0.95, 2.00), (0.56, 0.97, 2.10)), rx=0.2,
                seed=0.44),
    "s18": dict(bg="studio-wide", dark=0.94, cam=((0.46, 0.42, 1.52), (0.46, 0.43, 1.64)),
                actors=[A("rj", 0.46, 0.16, 0.68, seed=0.11)]),

    # 7 · at the microphone
    "s19": dict(bg="studio-wide", dark=0.92, cam=((0.48, 0.40, 1.60), (0.48, 0.41, 1.72)),
                fg=0.45, fg_soft=26, actors=[A("rj", 0.48, 0.14, 0.74, seed=0.11)]),
    "s20": dict(bg="studio-corner", dark=0.90, cam=((0.50, 0.56, 1.10), (0.52, 0.54, 1.24)),
                seed=0.57),
    "s21": dict(bg="studio-mic", dark=0.90, cam=((0.50, 0.48, 1.34), (0.52, 0.47, 1.48))),

    # 8 · the heaviest name
    "s22": dict(bg="studio-wide", dark=0.92, cam=((0.48, 0.34, 1.78), (0.48, 0.35, 1.90)),
                fg=0.47, fg_soft=26, actors=[A("rj", 0.48, 0.06, 0.86, seed=0.11)]),
    "s23": dict(bg="radio-dial", dark=0.92, cam=((0.50, 0.50, 1.24), (0.50, 0.49, 1.36)), rx=0.5),
    "s24": dict(bg="1995-archive", dark=0.98, cam=((0.48, 0.44, 1.30), (0.48, 0.45, 1.42)),
                fg=0.18, fg_soft=34,
                actors=[A("rahmat95", 0.46, 0.20, 0.64, seed=0.41, voice="rahmat")]),

    # 9 · the answer — 1995, and the sky
    "s25": dict(bg="1995-archive", dark=0.98, cam=((0.46, 0.36, 1.66), (0.46, 0.37, 1.76)),
                fg=0.20, fg_soft=34,
                actors=[A("rahmat95", 0.46, 0.08, 0.84, seed=0.41, voice="rahmat")]),
    "s26": dict(bg="dawn-studio", dark=1.0, cam=((0.50, 0.52, 1.04), (0.52, 0.50, 1.16)), dawn=1.0),

    # 10 · the dial dies
    "s27": dict(bg="radio-dial", dark=0.88, cam=((0.50, 0.52, 1.30), (0.50, 0.54, 1.44)), rx=0.2,
                dawn=0.55),
    "s28": dict(bg="dawn-studio", dark=1.0, cam=((0.46, 0.48, 1.20), (0.46, 0.46, 1.32)),
                dawn=1.0, actors=[A("rj", 0.40, 0.32, 0.66, seed=0.11)]),

    # 11 · the new voice, and the light that stays on
    "s29": dict(bg="dawn-studio", dark=1.0, cam=((0.25, 0.27, 1.84), (0.25, 0.27, 1.96)), dawn=1.0),
    "s30": dict(bg="radio-dial", dark=0.86, cam=((0.52, 0.46, 1.70), (0.52, 0.47, 1.82)),
                rx=0.15, dawn=0.35),

    # 12 · the last line
    "s31": dict(bg="studio-wide", dark=0.90, cam=((0.50, 0.56, 1.06), (0.52, 0.50, 1.22))),
}


def beat_at(t, beats):
    cur = beats[0]
    for b in beats:
        if t >= b["at"] - 0.25:
            cur = b
    return cur


def clock_ramp(t, tl):
    """02:14 when he starts, 02:47 on the last line — and 05:11 once the sky is blue."""
    first, last = tl["beats"][0], tl["beats"][-1]
    if t >= tl.get("dawn_at", 1e9):
        return "05:11"
    f = min(1.0, max(0.0, (t - first["at"]) / max(1.0, last["at"] - first["at"])))
    mins = 134.0 + 33.0 * f          # 02:14 → 02:47, minutes after midnight
    return "%02d:%02d" % (int(mins // 60) % 24, int(mins % 60))


def frame_at(t, tl):
    beats, shots = tl["beats"], tl["shots"]
    card_at, black_at = tl["card_at"], tl["black_at"]
    last_t1 = shots[-1]["t1"]

    if t >= card_at:
        im = end_card().copy()
        a = min(1.0, (t - card_at) / 0.9)
        return Image.fromarray((np.asarray(im.convert("RGB")).astype(np.float32) * a)
                               .astype(np.uint8))
    if t >= black_at:
        return Image.new("RGB", (W, H), (2, 3, 4))

    b = beat_at(t, beats)
    onair = clock_ramp(t, tl)
    dawn_k = 0.0 if t < tl.get("dawn_at", 1e9) else min(1.0, (t - tl["dawn_at"]) / 3.0)

    if t < shots[0]["t0"]:
        im = title_card(min(1.0, max(0.0, (t - 0.18) / 0.8)))
        return add_stamp(cine(im, t), onair, t - b["at"])

    i = max(0, bisect.bisect_right([s["t0"] for s in shots], t) - 1)
    s = shots[i]
    shot = SHOTS[s["id"]]
    dur = max(0.2, s["t1"] - s["t0"])
    u = min(1.0, (t - s["t0"]) / dur)

    plate = view(shot, u)
    im = plate.convert("RGBA")
    draw_actors(im, shot, b, t, u, plate)
    foreground(im, plate, shot.get("fg", 0.0), shot.get("fg_soft", 110))
    im = im.convert("RGB")
    im = cine(im, t, dawn=max(dawn_k, shot.get("dawn", 0.0) * dawn_k))
    if shot.get("rx"):
        im = reception(im, t, shot["rx"] * (0.4 + 0.6 * min(1.0, t / 40.0)))

    # the end: the last held frame tears itself apart, then the card
    if t > last_t1 - 0.30:
        amt = min(1.0, (t - (last_t1 - 0.30)) / 1.6)
        im = drop_out(im, t, amt)
    pulse = min(1.0, max(0.0, (t - tl["dawn_at"]) / 2.5)) if dawn_k > 0 else 1.0
    return add_stamp(im, onair, t - b["at"], pulse=pulse)


def render(tl, out_path, crf=22, stills=None):
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    total = int(round(tl["total"] * FPS))
    if stills:
        os.makedirs(BUILD, exist_ok=True)
        for sec in stills:
            f = int(round(float(sec) * FPS))
            frame_at(f / FPS, tl).save(os.path.join(BUILD, "still-%05.1f.png" % float(sec)))
            print("still %.1f s" % float(sec))
        return
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
           "-an", "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
           "-pix_fmt", "yuv420p", "-movflags", "+faststart", out_path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(total):
        proc.stdin.write(frame_at(f / FPS, tl).tobytes())
        if f % 240 == 0:
            print("  %d / %d frames (%.1f s)" % (f, total, f / FPS), flush=True)
    proc.stdin.close()
    proc.wait()
    print("wrote %s  (%.2f s, %d frames)" % (out_path, total / FPS, total))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--stills", default="")
    ap.add_argument("--crf", type=int, default=22)
    ap.add_argument("--out", default=os.path.join(BUILD, "video.mp4"))
    a = ap.parse_args()
    tl = json.load(open(os.path.join(BUILD, "timeline.json")))
    stills = [x for x in a.stills.split(",") if x.strip()] if a.stills else None
    render(tl, a.out, a.crf, stills)
