"""Render সাত মিনিট পরে — part 1 of 3. One narrator, one guard room, one camera that is early.

The whole film is a CCTV feed: sickly green, grainy, scan-lined, time-stamped — and the timestamp
is seven minutes ahead of the man sitting in the chair. The rooms are painted plates; the people
are drawn by `rig.py` and held still except for a blink. The last shot is where the feed breaks.

The rooms are painted plates (cel-shaded, cold blue night); the people in them are drawn here,
frame by frame, by `rig.py`, so they can act: hold a phone to an ear, turn from a window, walk into
a park, stand still while someone comes up behind them. The camera moves on the plate, and every
cut lands in a measured pause (see `plan.py`).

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

import deva
import lines as L
import rig

HERE = os.path.dirname(os.path.abspath(__file__))
SC = os.path.join(HERE, "scene")
RAW = os.path.join(HERE, "raw")
BUILD = os.path.join(HERE, "build")
W, H = 1080, 1920
FPS = 24
M = 1.40                      # the plate is kept 40 % larger than frame so a push-in stays sharp

INK = (12, 12, 16)
NIGHT = (10, 14, 24)

_plates = {}


# --------------------------------------------------------------------------- the rooms
def background(name, flip=False):
    key = (name, flip)
    if key not in _plates:
        im = Image.open(os.path.join(SC, "bg-%s.png" % name)).convert("RGB")
        # crop to 9:16 around the centre, then up to master size
        want = 9 / 16
        if im.width / im.height > want:
            nw = int(im.height * want)
            im = im.crop(((im.width - nw) // 2, 0, (im.width - nw) // 2 + nw, im.height))
        else:
            nh = int(im.width / want)
            im = im.crop((0, (im.height - nh) // 2, im.width, (im.height - nh) // 2 + nh))
        im = im.resize((int(W * M), int(H * M)), Image.LANCZOS)
        _plates[key] = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
    return _plates[key]


def camera(shot, u):
    """(cx, cy, z) — fractions of the plate, and a zoom. Linear, eased at both ends."""
    c0, c1 = shot["cam"]
    k = u * u * (3 - 2 * u)
    return (c0[0] + (c1[0] - c0[0]) * k,
            c0[1] + (c1[1] - c0[1]) * k,
            c0[2] + (c1[2] - c0[2]) * k)


def view(shot, u):
    """The cropped frame, plus the mapping from plate fractions to screen pixels."""
    plate = background(shot["bg"], shot.get("flip", False))
    pw, ph = plate.size
    cx, cy, z = camera(shot, min(u, 1.0))
    z = max(1.0, z)
    cw, ch = pw / z, ph / z
    x0 = min(max(cx * pw - cw / 2, 0), pw - cw)
    y0 = min(max(cy * ph - ch / 2, 0), ph - ch)
    im = plate.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.LANCZOS)
    return im, (x0, y0, W / cw, pw, ph)


# --------------------------------------------------------------------------- the actors
# The plates read as drawn, so the people in them hold still: no walking, no gesturing, no
# breathing. Only the face moves — brows, lids, mouth. Set STATIC = False to get the old rig back.
STATIC = True
BODY_KEYS = ("lean", "crouch", "head", "headup", "la", "lb", "ra", "rb",
             "phone", "scarf", "sit", "ik0", "ik1", "hx0", "hy0", "hx1", "hy1")


def freeze(a):
    """Hold one pose for the whole shot and let only the expression change."""
    keys = a.get("keys") or []
    if not keys:
        return a
    held = {k: v for k, v in keys[0][1].items() if k in BODY_KEYS}
    out = []
    for t, kv in keys:
        face = {k: v for k, v in kv.items() if k not in BODY_KEYS}
        out.append((t, dict(held, **face)))
    a = dict(a, keys=out)
    a.pop("walk", None)
    return a


def place(a, cam0):
    """Frame a person by where they should *read* on screen, not by plate coordinates.

    `sx` / `sface` are screen fractions at the start of the shot, `sh` is how tall the figure is
    measured in screen heights (0.72 = full figure, 2.0 = head and shoulders). The head centre sits
    0.86 of the figure above the feet, so the feet fall wherever they have to.
    """
    if "sx" not in a:
        return a
    cx, cy, z = cam0
    fh = a["sh"] / z
    a = dict(a, fx=cx + (a["sx"] - 0.5) / z,
             fy=cy + (a["sface"] - 0.5) / z + 0.86 * fh, fh=fh)
    return a


def actor_screen(a, mapping):
    a = place(a, a.pop("_cam0"))
    x0, y0, k, pw, ph = mapping
    return dict(who=a["who"], view=a.get("view", "front"), flip=a.get("flip", False),
                seed=a.get("seed", 0.0), walk=a.get("walk"), noblink=a.get("noblink", False),
                x=(a["fx"] * pw - x0) * k,
                feet=(a["fy"] * ph - y0) * k,
                h=a["fh"] * ph * k,
                keys=a.get("keys", []))


def led(im, x, y, r, t):
    """The small red light in his left socket: a camera that is recording."""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    pulse = 0.78 + 0.22 * math.sin(2 * math.pi * 1.1 * t)
    for k, a in ((3.2, 26), (2.0, 44), (1.25, 78)):
        rr = r * k
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(226, 42, 34, int(a * pulse)))
    d.ellipse([x - r, y - r, x + r, y + r], fill=(236, 54, 44))
    d.ellipse([x - r * 0.45, y - r * 0.45, x + r * 0.3, y + r * 0.3], fill=(255, 176, 150))
    out = im.convert("RGBA")
    out.alpha_composite(lay)
    return out.convert("RGB")


def draw_actors(im, shot, t_local):
    mapping = shot["_map"]
    shot["_leds"] = []
    for a in shot.get("actors", []):
        want_led = bool(a.get("led"))
        a = dict(a, _cam0=shot["cam"][0])
        spec = actor_screen(freeze(a) if STATIC else a, mapping)
        spec["still"] = STATIC
        rig.draw(im, spec, t_local, ink_width=shot.get("ink", 1.0))
        if want_led:
            # where rig.py puts his left eye, measured off its own skeleton
            hh = spec["h"]
            # rig.py: eyes at (+-34, +24) around a head centred at -858 units — his LEFT eye is +34
            dx = 0.034 * hh * (-1.0 if spec["flip"] else 1.0)
            shot["_leds"].append((spec["x"] + dx, spec["feet"] - 0.834 * hh,
                                  max(5.0, 0.019 * hh)))


# --------------------------------------------------------------------------- overlays
def scrim(im, y0, y1, strength=0.55, colour=(6, 8, 14)):
    lay = Image.new("RGBA", (W, y1 - y0), colour + (int(255 * strength),))
    im.alpha_composite(lay, (0, y0))


def card_frame(im, text, alpha):
    """A hook line, set on a dark rail — big, one line if it can be, always legible on a phone."""
    if alpha <= 0.01:
        return
    base = Image.new("RGBA", im.size, (0, 0, 0, 0))
    rail = Image.new("RGBA", (W, 206), (8, 10, 18, 208))
    base.alpha_composite(rail, (0, 1478))
    base.alpha_composite(Image.new("RGBA", (W, 3), (96, 176, 140, 220)), (0, 1478))
    deva.draw_text(base, (W // 2, 1582), text, 62, 700, (244, 240, 232))
    if alpha < 0.999:
        base.putalpha(base.split()[3].point(lambda v: int(v * alpha)))
    im.alpha_composite(base)


def rain_layer(im, t, amount=1.0, seed=0.0):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    rng = np.random.default_rng(7)
    n = int(150 * amount)
    xs = rng.uniform(0, W, n)
    ys = rng.uniform(0, H, n)
    sp = rng.uniform(1500, 2600, n)
    ln = rng.uniform(28, 90, n)
    al = rng.integers(26, 78, n)
    for x, y, s_, l_, a_ in zip(xs, ys, sp, ln, al):
        yy = (y + s_ * (t + seed)) % (H + l_)
        d.line([(x, yy), (x - 6, yy + l_)], fill=(198, 220, 236, int(a_)), width=2)
    return Image.alpha_composite(im, lay)


def grain_and_vignette(im, dark=1.0, warm=0.0, vig=0.55, gr=2.4):
    a = np.asarray(im).astype(np.float32)
    if dark < 0.999:
        a[..., :3] *= dark
    lum = a[..., :3].mean(axis=2, keepdims=True) / 255.0
    # cold in the shadows, a little amber where the lamps are
    a[..., 2] += ((1.0 - lum) * 9.0)[..., 0]
    a[..., 0] += (lum * (3.0 + 5.0 * warm))[..., 0]
    a[..., :3] = a[..., :3] * 1.015 + 1.5
    if vig > 0.0:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        a[..., :3] *= (1.0 - vig * np.clip(r - 0.55, 0, 2) * 0.55)[..., None]
    if gr > 0:
        a[..., :3] += np.random.default_rng(int(a[0, 0, 0]) + 3).normal(0, gr, (H, W, 1))
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


# --------------------------------------------------------------------------- the phones
def _phone_base():
    g = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    a = (np.array([10, 13, 22], np.float32) * (1 - g) + np.array([20, 26, 40], np.float32) * g)
    return Image.fromarray(np.repeat(a, W, axis=1).astype(np.uint8), "RGB")


def phone_screen(kind, t_local, dur):
    """Full-bleed handset screens — the only crisp UI in the film, because the plot lives there."""
    im = _phone_base().convert("RGBA")
    d = ImageDraw.Draw(im)
    pulse = 0.5 + 0.5 * math.sin(2 * math.pi * 1.1 * t_local)

    if kind == "call":
        deva.draw_text(im, (W // 2, 150), "১১:১১", 40, 500, (176, 190, 206))
        deva.draw_text(im, (W // 2, 236), "একই রাত · এই মুহূর্তে", 30, 400, (126, 140, 158))
        d.ellipse((W // 2 - 90, 520, W // 2 + 90, 700), outline=(120, 150, 176), width=3)
        deva.draw_text(im, (W // 2, 610), "?", 92, 700, (168, 190, 210))
        deva.draw_text(im, (W // 2, 800), "অজানা নম্বর", 78, 700, (238, 236, 230))
        deva.draw_text(im, (W // 2, 890), "মোবাইল · ঢাকা", 34, 400, (140, 154, 172))
        deva.draw_text(im, (W // 2, 1030), "কল আসছে…", int(40 + 4 * pulse), 500,
                       (150, 200, 210))
        for i in range(3):
            r = 1.0 + 0.25 * math.sin(2 * math.pi * 0.9 * t_local - i * 0.9)
            d.ellipse((W // 2 - 150 - i * 46 * r, 1104 - 16 * r,
                       W // 2 - 118 + i * 46 * r, 1136 + 16 * r),
                      outline=(96, 170, 190), width=2)
        d.ellipse((W // 2 - 250, 1520, W // 2 - 110, 1660), fill=(178, 52, 56))
        d.ellipse((W // 2 + 110, 1520, W // 2 + 250, 1660), fill=(44, 148, 92))
        deva.draw_text(im, (W // 2 - 180, 1720), "কেটে দিন", 30, 500, (150, 160, 176))
        deva.draw_text(im, (W // 2 + 180, 1720), "ধরুন", 30, 500, (150, 160, 176))

    elif kind == "old":
        wall = Image.open(os.path.join(RAW, "anika-01.png")).convert("RGB")
        wall = wall.crop((int(wall.width * 0.30), int(wall.height * 0.06),
                          int(wall.width * 0.72), int(wall.height * 0.46)))
        wall = wall.resize((W, int(W * wall.height / wall.width)), Image.LANCZOS)
        wall = wall.filter(ImageFilter.GaussianBlur(4))
        wall = Image.fromarray((np.asarray(wall).astype(np.float32) * 0.72).astype(np.uint8))
        im.paste(wall.convert("RGBA"), (0, 0))
        scrim(im, 560, 1060, 0.62, (6, 8, 14))
        deva.draw_text(im, (W // 2, 130), "১১:১১", 38, 500, (196, 206, 220))
        deva.draw_text(im, (W // 2, 660), "আনিকা ♥", 96, 700, (240, 236, 230))
        deva.draw_text(im, (W // 2, 760), "পুরোনো ফোন · ৪৭ %", 32, 400, (150, 162, 180))
        deva.draw_text(im, (W // 2, 900), "কল আসছে…", 40, 500, (150, 200, 210))
        d.ellipse((W // 2 - 250, 1520, W // 2 - 110, 1660), fill=(178, 52, 56))
        d.ellipse((W // 2 + 110, 1520, W // 2 + 250, 1660), fill=(44, 148, 92))

    elif kind == "live":
        deva.draw_text(im, (W // 2, 150), "১১:১১", 40, 500, (176, 190, 206))
        deva.draw_text(im, (W // 2, 760), "অজানা নম্বর", 84, 700, (238, 236, 230))
        mm, ss = divmod(int(t_local) + 3, 60)
        deva.draw_text(im, (W // 2, 880), "%02d:%02d" % (mm, ss), 44, 500, (146, 196, 206))
        deva.draw_text(im, (W // 2, 1000), "সংযুক্ত", 34, 400, (140, 154, 172))
        rng = np.random.default_rng(int(t_local * 24))
        for i in range(26):
            hh = rng.integers(18, 150)
            d.rounded_rectangle((90 + i * 35, 1240 - hh // 2, 116 + i * 35, 1240 + hh // 2),
                                radius=12, fill=(96, 170, 190))
        d.ellipse((W // 2 - 70, 1560, W // 2 + 70, 1700), fill=(178, 52, 56))
    return im


def heart(d, cx, cy, r, col):
    """A small drawn heart — the end card's one piece of punctuation."""
    d.ellipse([cx - r, cy - r * 0.9, cx, cy + r * 0.1], fill=col)
    d.ellipse([cx, cy - r * 0.9, cx + r, cy + r * 0.1], fill=col)
    d.polygon([(cx - r * 0.99, cy - r * 0.15), (cx + r * 0.99, cy - r * 0.15), (cx, cy + r)], fill=col)


def end_card():
    """The last thing anyone sees: the question in red, and a camera still recording."""
    im = Image.new("RGBA", (W, H), (5, 7, 6, 255))
    d = ImageDraw.Draw(im)
    # a phone still holding the frame
    d.rectangle([26, 26, W - 26, H - 26], outline=(78, 26, 24, 255), width=3)
    for (bx, by, sx, sy) in ((40, 40, 1, 1), (W - 40, 40, -1, 1), (40, H - 40, 1, -1),
                             (W - 40, H - 40, -1, -1)):
        d.line([(bx, by), (bx + sx * 62, by)], fill=(206, 60, 50, 255), width=4)
        d.line([(bx, by), (bx, by + sy * 62)], fill=(206, 60, 50, 255), width=4)
    d.text((64, 74), "REC ●", font=mono(34), fill=(226, 74, 64))
    d.text((64, 118), "03:07:00  ·  FRONT CAM", font=mono(28), fill=(154, 72, 64))
    d.line([(150, 466), (W - 150, 466)], fill=(92, 40, 38), width=2)
    d.line([(150, 792), (W - 150, 792)], fill=(92, 40, 38), width=2)

    deva.draw_text(im, (W // 2, 586), L.END_CARD, 46, 700, (240, 74, 62))
    deva.draw_text(im, (W // 2, 658), L.END_CARD2, 46, 700, (240, 74, 62))
    deva.draw_text(im, (W // 2, 872), L.TITLE, 58, 700, (228, 238, 230))
    deva.draw_text(im, (W // 2, 946), L.SUBTITLE + " · শেষ", 28, 400, (138, 160, 148))

    d.text((W // 2 - 190, 1120), "REC", font=mono(66), fill=(214, 52, 44))
    d.ellipse([W // 2 + 24, 1132, W // 2 + 56, 1164], fill=(226, 58, 48))
    d.text((W // 2 + 74, 1120), "03:07", font=mono(66), fill=(214, 52, 44))

    deva.draw_text(im, (W // 2, 1318), "যে সাক্ষী সত্যি বলে মুক্তি পায়,", 32, 500, (186, 206, 192))
    deva.draw_text(im, (W // 2, 1374), "সে-ই হয় পরের ক্যামেরা।", 32, 500, (186, 206, 192))
    deva.draw_text(im, (W // 2, 1520), "ধন্যবাদ · পুরো তিন পার্ট একসাথে দেখুন", 28, 500, (150, 178, 160))
    deva.draw_text(im, (W // 2, 1620), "সিরিজ শেষ", 30, 600, (206, 74, 64))
    return im


def title_card(alpha):
    """No recap: the feed is already running when the film starts."""
    im = Image.new("RGB", (W, H), (6, 9, 8))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    deva.draw_text(lay, (W // 2, 1704), L.TITLE, 42, 700, (156, 188, 170))
    deva.draw_text(lay, (W // 2, 1768), L.PART + " · ফাইনাল", 28, 400, (122, 150, 136))
    lay.putalpha(lay.split()[3].point(lambda v: int(v * alpha)))
    im = im.convert("RGBA")
    im.alpha_composite(lay)
    return im.convert("RGB")


# --------------------------------------------------------------------------- the feed
_DEF = 0
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
MONO_R = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"


def mono(size):
    global _DEF
    try:
        return ImageFont.truetype(MONO, size)
    except OSError:
        return ImageFont.load_default()


def hhmmss(base, dt):
    """A timestamp that actually ticks forward inside a beat."""
    try:
        h, m, sec = [int(x) for x in base.split(":")]
    except (AttributeError, ValueError):
        h, m, sec = 3, 0, 0
    tot = (h * 3600 + m * 60 + sec + int(round(dt))) % 86400
    return "%02d:%02d:%02d" % (tot // 3600, (tot % 3600) // 60, tot % 60)


def stamp_layer(stamp, cam, t_local, beat_dur):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    f1, f2 = mono(34), mono(26)
    x, y = 44, 46
    # REC with a blinking dot
    if int(t_local * 2) % 2 == 0:
        d.ellipse((x, y + 6, x + 20, y + 26), fill=(226, 62, 62, 255))
    d.text((x + 32, y), "REC", font=f1, fill=(238, 244, 236, 235))
    d.text((x + 118, y), "● %s" % hhmmss(stamp, t_local), font=f1, fill=(232, 242, 228, 228))
    d.text((x, y + 46), cam or "CAM 01 · GUARD ROOM", font=f2, fill=(206, 224, 204, 210))
    # a second line, bottom left — the machine's own voice
    d.text((x, H - 86), "NILACHAL TOWER  ·  NVR-3", font=f2, fill=(190, 210, 190, 170))
    # corner brackets
    for (bx, by, sx, sy) in ((26, 26, 1, 1), (W - 26, 26, -1, 1), (26, H - 26, 1, -1),
                             (W - 26, H - 26, -1, -1)):
        d.line([(bx, by), (bx + sx * 54, by)], fill=(210, 226, 208, 150), width=3)
        d.line([(bx, by), (bx, by + sy * 54)], fill=(210, 226, 208, 150), width=3)
    return lay


def cctv(im, t, strength=1.0):
    """Green, crushed, scan-lined, noisy — the look of a cheap NVR at 3 a.m.

    `strength` dials the whole grade back, so a phone's red light can still be red.
    """
    base = im.convert("RGB")
    a = np.asarray(base).astype(np.float32)
    lum = a.mean(axis=2, keepdims=True)
    green = np.concatenate([lum * 0.66, lum * 1.06, lum * 0.78], axis=2)
    a = a * 0.30 + green * 0.70
    a = (a - 118.0) * 1.14 + 118.0
    a[..., :3] = a[..., :3] * 0.94 + 6.0
    # scanlines
    a[::3, :, :] *= 0.80
    a[1::6, :, :] *= 0.94
    # grain
    rng = np.random.default_rng(int(t * 24) + 7)
    a += rng.normal(0, 7.5 * strength, (H, W, 1))
    # vignette
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    a *= (1.0 - 0.34 * np.clip(r - 0.45, 0, 2))[..., None]
    out = np.clip(a, 0, 255)
    if strength < 1.0:
        out = np.asarray(base).astype(np.float32) * (1.0 - strength) + out * strength
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")


def add_stamp(im, stamp, cam, t_local):
    lay = stamp_layer(stamp, cam, t_local, 3.0)
    out = im.convert("RGBA")
    out.alpha_composite(lay)
    return out.convert("RGB")


_ghost = {}


def saree(h, t=0.0, seed=0.0):
    """The woman in white, drawn — not cut out of a plate.

    Narrow head, a long fall of black hair from the crown to the chest, and no face under it: the
    hair is the face. Thin arms hang inside the drape, and the pallu is the brightest thing in frame.
    """
    w = int(round(h * 0.36))
    im = Image.new("RGBA", (w, int(h)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    sc = h / 1000.0
    cx = w / 2.0
    sway = 2.2 * math.sin(2 * math.pi * 0.17 * (t + seed))

    WHITE = (203, 208, 201)
    PALE = (224, 228, 222)
    SHADE = (152, 160, 156)
    INK = (24, 26, 28)
    HAIR = (15, 15, 19)

    def P(dx, dy):
        return (cx + (dx + sway * (dy / 1000.0)) * sc, dy * sc)

    ol = max(2, int(2.8 * sc))

    # arms first, inside the drape
    for side in (-1, 1):
        d.line([P(side * 80, 244), P(side * 84, 700)], fill=SHADE,
               width=max(3, int(34 * sc)))
        d.ellipse([P(side * 84 - 17, 700)[0], 683 * sc, P(side * 84 + 17, 700)[0], 717 * sc],
                  fill=WHITE)

    # the saree: shoulders, waist, the fall of the pleats
    body = [P(-94, 216), P(-66, 486), P(-100, 996), P(100, 996), P(66, 486), P(94, 216)]
    d.polygon(body, fill=WHITE)
    d.line(body + [body[0]], fill=INK, width=ol, joint="curve")
    d.polygon([P(-100, 996), P(-66, 486), P(-40, 486), P(-66, 996)], fill=SHADE)
    for dx in (-30, 20, 58):
        d.line([P(dx, 520), P(dx * 1.18, 990)], fill=SHADE, width=max(2, int(2.4 * sc)))

    # the pallu, over the right shoulder, falling to the hem
    pallu = [P(92, 218), P(126, 292), P(58, 900), P(26, 892), P(40, 470)]
    d.polygon(pallu, fill=PALE)
    d.line(pallu + [pallu[0]], fill=INK, width=ol, joint="curve")

    # the throat, so the head sits on something
    d.polygon([P(-22, 172), P(22, 172), P(20, 224), P(-20, 224)], fill=SHADE)

    # the head: a dark mass, no face at all
    d.ellipse([cx - 54 * sc + sway * sc, 62 * sc, cx + 54 * sc + sway * sc, 192 * sc], fill=HAIR)
    # hair: crown, then a fall over the face and down the chest, with a ragged hem
    hp = [(-54, 118), (-58, 300), (-50, 372), (-58, 430), (-34, 400), (-22, 444), (-6, 402),
          (6, 402), (22, 444), (34, 400), (58, 430), (50, 372), (58, 300), (54, 118),
          (38, 74), (0, 58), (-38, 74)]
    pts = [(cx + (dx + sway * (dy / 1000.0)) * sc, dy * sc) for dx, dy in hp]
    d.polygon(pts, fill=HAIR)
    d.line(pts + [pts[0]], fill=(2, 2, 3), width=ol, joint="curve")
    for dx in (-36, -18, 0, 18, 36):
        d.line([(cx + (dx + sway) * sc, 104 * sc), (cx + (dx * 1.1 + sway) * sc, 392 * sc)],
               fill=(44, 44, 50), width=max(2, int(1.6 * sc)))

    return im


def ghost(im, xf, yf, hf, alpha=1.0, t=0.0, seed=0.0):
    """Put her in the room: a pale body, a bloom around the white cloth, nothing hard-edged."""
    h = int(hf * H)
    if h < 24:
        return im
    src = saree(h, t, seed)
    w = src.width
    x0 = int(xf * W - w / 2)
    y0 = int(yf * H)
    out = im.convert("RGBA")

    a = np.asarray(src).astype(np.float32)
    # cloth in a dark room is not white: pull it toward the room's cold green, darker at the hem
    tint = np.array([0.80, 0.92, 0.84], dtype=np.float32)
    grad = (0.80 + 0.20 * (1.0 - np.linspace(0, 1, a.shape[0], dtype=np.float32)))[:, None, None]
    a[..., :3] = np.clip(a[..., :3] * tint * grad, 0, 255)
    rgb = Image.fromarray(a[..., :3].astype(np.uint8))
    al = Image.fromarray(a[..., 3].astype(np.uint8))

    blur = max(2, int(h * 0.030))
    bloom = Image.merge("RGBA", (*rgb.filter(ImageFilter.GaussianBlur(blur)).split(),
                                 al.filter(ImageFilter.GaussianBlur(blur)).point(
                                     lambda v: int(v * 0.34 * alpha))))
    out.alpha_composite(bloom, (x0 - int(h * 0.02), y0 - int(h * 0.012)))

    out.alpha_composite(Image.merge("RGBA", (*rgb.split(), al.point(lambda v: int(v * alpha)))),
                        (x0, y0))
    return out.convert("RGB")




# `sh` is the figure's height in screen heights (0.55 = a full standing man, floor under his
# feet); `sface` is where the head centre sits at the top of the shot.
# `sh` is the figure's height in screen heights (0.55 = a full standing man, floor under his
# feet); `sface` is where the head centre sits at the top of the shot.
# `sh` is the figure's height in screen heights; `sface` is where the head centre sits.
ARMS = dict(ik1=0, la=8, ra=8)
STILL = dict(ik1=0, la=5, ra=5, headup=-4)


def A2(who, sx, sface, sh, keys, **kw):
    d = dict(who=who, sx=sx, sface=sface, sh=sh, keys=keys)
    d.update(kw)
    return d


SHOTS = {
    # 1 · the hook: he has stopped running
    "s01": dict(bg="monitors", cam=((0.50, 0.50, 1.02), (0.47, 0.48, 1.18)),
                cams="CAM 01 · GUARD ROOM"),
    "s02": dict(bg="guard-room", cam=((0.50, 0.52, 1.18), (0.51, 0.53, 1.28)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.50, 0.34, 1.12, [
                    (0.0, dict(ARMS, head=-2, eye=1.1, brow=0.6, mouth=-0.3))], seed=0.13)]),

    # 2 · Rahim is standing behind him
    "s03": dict(bg="guard-room", cam=((0.48, 0.54, 1.00), (0.49, 0.55, 1.10)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.33, 0.20, 0.94, [
                    (0.0, dict(ARMS, head=-4, eye=1.2, brow=0.9, mouth=-0.5))], seed=0.21),
                        A2("rahim", 0.68, 0.31, 0.60, [
                    (0.0, dict(STILL, head=6, eye=1.05, brow=-0.1, mouth=-0.1))], seed=0.41, led=True)]),
    "s04": dict(bg="guard-room", cam=((0.40, 0.46, 1.26), (0.41, 0.47, 1.36)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("rahim", 0.46, 0.36, 1.20, [
                    (0.0, dict(STILL, head=4, eye=1.05, brow=-0.1, mouth=-0.1))], seed=0.41, led=True)]),

    # 3 · what he says
    "s05": dict(bg="guard-room", cam=((0.42, 0.48, 1.34), (0.41, 0.49, 1.44)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("rahim", 0.48, 0.38, 1.24, [
                    (0.0, dict(STILL, head=2, eye=1.05, brow=0.1, mouth=0.15)),
                    (6.0, dict(STILL, head=0, eye=1.05, brow=0.15, mouth=0.3))], seed=0.41, led=True)]),
    "s06": dict(bg="guard-room", cam=((0.36, 0.42, 1.62), (0.35, 0.43, 1.72)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("rahim", 0.46, 0.40, 1.62, [
                    (0.0, dict(STILL, head=0, eye=1.05, brow=0.1, mouth=0.2))], seed=0.41, led=True)]),
    "s07": dict(bg="guard-room", cam=((0.56, 0.52, 1.24), (0.55, 0.53, 1.34)),
                cams="CAM 01 · GUARD ROOM",
                actors=[A2("naeem", 0.50, 0.36, 1.18, [
                    (0.0, dict(ARMS, head=8, eye=0.9, brow=1.0, mouth=-0.6))], seed=0.13)]),

    # 4 · thirteenth floor
    "s08": dict(bg="lift-panel", cam=((0.50, 0.64, 1.14), (0.50, 0.65, 1.28)),
                cams="CAM 09 · LIFT SHAFT"),
    "s09": dict(bg="lift-interior", cam=((0.50, 0.50, 1.00), (0.50, 0.51, 1.18)),
                cams="CAM 09 · LIFT SHAFT"),
    "s10": dict(bg="corridor13", cam=((0.50, 0.52, 1.02), (0.50, 0.53, 1.16)),
                cams="CAM 09 · LIFT SHAFT",
                actors=[A2("naeem", 0.28, 0.44, 0.42, [
                    (0.0, dict(ARMS, head=-2, eye=1.1, brow=0.7, mouth=-0.4))], seed=0.13)]),

    # 5 · the scratches
    "s11": dict(bg="cement-close", cam=((0.50, 0.50, 1.02), (0.47, 0.48, 1.20)),
                cams="CAM 09 · LIFT SHAFT"),
    "s12": dict(bg="cement-close", cam=((0.56, 0.46, 1.30), (0.55, 0.47, 1.44)),
                cams="CAM 09 · LIFT SHAFT"),

    # 6 · the truth
    "s13": dict(bg="corridor13", cam=((0.46, 0.48, 1.14), (0.47, 0.49, 1.26)),
                cams="CAM 09 · LIFT SHAFT"),
    "s14": dict(bg="cement-close", cam=((0.50, 0.52, 1.22), (0.49, 0.53, 1.36)), glitch=0.7,
                cams="CAM 09 · LIFT SHAFT"),

    # 7 · the testimony, on his own phone
    "s15": dict(bg="cement-close", cam=((0.50, 0.54, 1.10), (0.50, 0.55, 1.20)),
                cams="PHONE · REC"),
    "s16": dict(bg="corridor13", cam=((0.44, 0.50, 1.16), (0.43, 0.51, 1.28)),
                cams="PHONE · REC",
                actors=[A2("naeem", 0.46, 0.36, 1.14, [
                    (0.0, dict(ARMS, head=-4, eye=1.1, brow=0.9, mouth=0.35)),
                    (6.0, dict(ARMS, head=-2, eye=1.1, brow=0.8, mouth=0.5))], seed=0.13)]),

    # 8 · the sigh
    "s17": dict(bg="corridor13", cam=((0.54, 0.54, 1.22), (0.55, 0.55, 1.34)),
                cams="CAM 09 · LIFT SHAFT"),
    "s18": dict(bg="lift-interior", cam=((0.50, 0.50, 1.06), (0.50, 0.51, 1.24)),
                cams="CAM 09 · LIFT SHAFT"),

    # 9 · morning
    "s19": dict(bg="wall-break", cam=((0.50, 0.50, 1.02), (0.49, 0.51, 1.16)),
                cams="CAM 09 · LIFT SHAFT"),
    "s20": dict(bg="shaft", cam=((0.50, 0.50, 1.02), (0.50, 0.52, 1.18)),
                cams="CAM 10 · SHAFT"),
    "s21": dict(bg="morning-gate", cam=((0.50, 0.50, 1.00), (0.50, 0.51, 1.14)),
                cams="CAM 02 · MAIN GATE"),

    # 10 · the new job, and the phone switching itself on
    "s22": dict(bg="morning-gate", cam=((0.52, 0.54, 1.16), (0.53, 0.55, 1.28)),
                cams="PHONE · FRONT CAM"),
    "s23": dict(bg="front-lens", cam=((0.50, 0.50, 1.00), (0.50, 0.50, 1.16)),
                cams="PHONE · FRONT CAM", cctv=0.45),

    # 11 · the stranger, and the saree behind him
    "s24": dict(bg="stranger-room", cam=((0.50, 0.50, 1.00), (0.50, 0.51, 1.14)),
                cams="PHONE · FRONT CAM", cctv=0.55),
    "s25": dict(bg="stranger-room", cam=((0.74, 0.44, 1.28), (0.75, 0.45, 1.40)),
                cams="PHONE · FRONT CAM", cctv=0.55),

    # 12 · the last frame: the lens, and the red light
    "s26": dict(bg="front-lens", cam=((0.50, 0.50, 1.06), (0.50, 0.50, 1.24)),
                cams="PHONE · FRONT CAM", cctv=0.4),
    "s27": dict(bg="front-lens", cam=((0.50, 0.50, 1.30), (0.50, 0.50, 1.46)), glitch=0.9,
                cams="PHONE · FRONT CAM", cctv=0.35),
}



BN_DIGITS = "০১২৩৪৫৬৭৮৯"


def bn(n):
    return "".join(BN_DIGITS[int(c)] if c.isdigit() else c for c in str(n))


def clock_text(sec):
    sec = max(0, int(round(sec)))
    return bn("%02d:%02d" % (sec // 60, sec % 60))


def left_at(t, beats, total):
    """The red countdown: it lands on the script's numbers at the head of every beat."""
    cur, nxt = beats[0], None
    for i, b in enumerate(beats):
        if t >= b["at"] - 0.30:
            cur = b
            nxt = beats[i + 1] if i + 1 < len(beats) else None
    a = cur["at"]
    b = nxt["at"] if nxt else min(total, cur["at"] + cur["dur"] + 2.0)
    f = min(1.0, max(0.0, (t - a) / max(0.2, b - a)))
    v0 = cur.get("left") or 0
    v1 = nxt.get("left") if nxt else 0
    if v1 is None:
        v1 = 0
    return v0 + (v1 - v0) * f


def countdown_layer(im, sec, alpha=1.0):
    """আর মাত্র এইটুকু সময় — red, top right, ticking."""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    txt = clock_text(sec)
    f_big = mono(54)
    x1, y0, bw = W - 46, 146, 232
    d.rectangle([x1 - bw, y0 - 12, x1 + 8, y0 + 84], fill=(8, 6, 6, 170))
    d.line([(x1 - bw, y0 - 12), (x1 + 8, y0 - 12)], fill=(206, 54, 46), width=3)
    deva.draw_text(lay, (x1 - 6, y0 + 8), "বাকি আছে", 25, 600, (226, 100, 88), anchor="rm")
    deva.draw_text(lay, (x1 - 6, y0 + 50), txt, 52, 700, (238, 64, 54), anchor="rm")
    lay.putalpha(lay.split()[3].point(lambda v: int(v * alpha)))
    out = im.convert("RGBA")
    out.alpha_composite(lay)
    return out.convert("RGB")


def spoken_layer(im, text, alpha):
    """Her lips, translated: the words come up in red because her face never does."""
    if alpha <= 0.01:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, 1330, W, 1560], fill=(6, 4, 4, 190))
    d.line([(0, 1330), (W, 1330)], fill=(206, 54, 46), width=3)
    deva.draw_text(lay, (W // 2, 1446), text, 74, 700, (238, 66, 56))
    lay.putalpha(lay.split()[3].point(lambda v: int(v * alpha)))
    out = im.convert("RGBA")
    out.alpha_composite(lay)
    return out.convert("RGB")


def glitch(im, t, amt=1.0):
    """Tape damage: torn lines, a shifted colour plane, a band of snow."""
    a = np.asarray(im.convert("RGB")).astype(np.uint8).copy()
    rng = np.random.default_rng(int(t * 1000) % 99991)

    for _ in range(int(10 * amt)):
        y = int(rng.integers(0, H - 60))
        hh = int(rng.integers(6, 46))
        dx = int(rng.integers(-70, 70) * amt)
        a[y:y + hh] = np.roll(a[y:y + hh], dx, axis=1)

    shift = int(rng.integers(3, 12))
    a[..., 0] = np.roll(a[..., 0], shift, axis=1)
    a[..., 2] = np.roll(a[..., 2], -shift // 2, axis=1)

    for _ in range(int(3 * amt)):
        y = int(rng.integers(0, H - 90))
        hh = int(rng.integers(20, 90))
        band = rng.integers(0, 255, (hh, W, 1)).astype(np.uint8)
        a[y:y + hh] = (a[y:y + hh] * 0.35 + band * 0.28).astype(np.uint8)

    a = np.clip(a.astype(np.int16) + rng.integers(-14, 14, a.shape), 0, 255).astype(np.uint8)
    return Image.fromarray(a)


def beat_at(t, beats):
    cur = beats[0]
    for b in beats:
        if t >= b["at"] - 0.25:
            cur = b
    return cur


def frame_at(t, tl):
    beats = tl["beats"]
    shots = tl["shots"]
    card_at = tl["card_at"]
    black_at = tl["black_at"]

    if t >= card_at:
        im = end_card().copy()
        a = min(1.0, (t - card_at) / 0.9)
        out = np.asarray(im.convert("RGB")).astype(np.float32) * a
        return Image.fromarray(out.astype(np.uint8))

    if t >= black_at:
        return Image.new("RGB", (W, H), (3, 4, 4))

    b = beat_at(t, beats)

    if t < shots[0]["t0"]:
        a = min(1.0, max(0.0, (t - 0.20) / 0.8))
        im = title_card(a)
        im = cctv(im, t)
        return add_stamp(im, b["stamp"], b["cam"], t - b["at"])

    i = max(0, bisect.bisect_right([s["t0"] for s in shots], t) - 1)
    s = shots[i]
    shot = SHOTS[s["id"]]
    dur = max(0.2, s["t1"] - s["t0"])
    u = min(1.0, (t - s["t0"]) / dur)

    im, mapping = view(shot, u)
    shot["_map"] = mapping
    if shot.get("soft"):
        im = im.filter(ImageFilter.GaussianBlur(shot["soft"]))
    im = im.convert("RGB")

    # she is drawn first: whoever is in the room is in front of her, never the other way round
    gd = shot.get("gd")
    if gd:
        im = ghost(im, gd["x"], gd["y"], gd["h"], gd.get("a", 1.0), t, gd.get("seed", 0.0))

    im = im.convert("RGBA")
    draw_actors(im, shot, t - s["t0"])
    im = im.convert("RGB")

    # the hook / clock cards, only while their beat is speaking
    for bb in beats:
        if bb.get("card") and bb["at"] + 0.55 <= t <= bb["at"] + bb["dur"] + 0.15:
            a_in = min(1.0, (t - bb["at"] - 0.55) / 0.45)
            a_out = min(1.0, max(0.0, (bb["at"] + bb["dur"] + 0.15 - t) / 0.35))
            im = im.convert("RGBA")
            card_frame(im, bb["card"], min(a_in, a_out))
            im = im.convert("RGB")
            break

    im = cctv(im, t, shot.get("cctv", 1.0))
    for lx, ly, lr in shot.get("_leds", []):
        im = led(im, lx, ly, lr, t)
    if shot.get("glitch"):
        im = glitch(im, t, shot["glitch"])

    if shot.get("soft"):
        pass

    rl = shot.get("redline")
    if rl:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d2 = ImageDraw.Draw(lay)
        d2.rectangle([0, 1024, W, 1248], fill=(7, 6, 6, 232))
        d2.line([(0, 1024), (W, 1024)], fill=(206, 54, 46), width=3)
        d2.line([(0, 1248), (W, 1248)], fill=(206, 54, 46), width=3)
        deva.draw_text(lay, (W // 2, 1104), rl, 56, 700, (232, 62, 50))
        deva.draw_text(lay, (W // 2, 1196), "রহিম ভাইয়ের খাতা · শেষ পাতা", 26, 500, (170, 118, 112))
        im = im.convert("RGBA")
        im.alpha_composite(lay)
        im = im.convert("RGB")

    # the line she mouths, in red, while the beat that says it is running
    sp = L.SPOKEN
    sb = next(x for x in beats if x["id"] == sp["beat"])
    if sp.get("text") and sb["at"] + 0.42 * sb["dur"] <= t <= sb["at"] + sb["dur"] + 0.30:
        a_in = min(1.0, (t - sb["at"] - 0.42 * sb["dur"]) / 0.30)
        a_out = min(1.0, max(0.0, (sb["at"] + sb["dur"] + 0.30 - t) / 0.30))
        im = spoken_layer(im, sp["text"], min(a_in, a_out))

    im = add_stamp(im, b["stamp"], shot.get("cams", b["cam"]), t - b["at"])
    if t >= tl["phone_at"]:
        # past the morning the film is a phone, not a recorder: no countdown, only REC
        return im
    return countdown_layer(im, left_at(t, beats, tl["black_at"]))


def render(tl, out_path, crf=23, stills=None):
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
    ap.add_argument("--crf", type=int, default=23)
    ap.add_argument("--out", default=os.path.join(BUILD, "video.mp4"))
    a = ap.parse_args()
    tl = json.load(open(os.path.join(BUILD, "timeline.json")))
    stills = [x for x in a.stills.split(",") if x.strip()] if a.stills else None
    render(tl, a.out, a.crf, stills)
