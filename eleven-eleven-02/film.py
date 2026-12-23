"""Render এগারোটা এগারো — part 2 of 3. One narrator, one dead brother, one hidden photograph.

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
from PIL import Image, ImageDraw, ImageFilter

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
                seed=a.get("seed", 0.0), walk=a.get("walk"),
                x=(a["fx"] * pw - x0) * k,
                feet=(a["fy"] * ph - y0) * k,
                h=a["fh"] * ph * k,
                keys=a.get("keys", []))


def draw_actors(im, shot, t_local):
    mapping = shot["_map"]
    for a in shot.get("actors", []):
        a = dict(a, _cam0=shot["cam"][0])
        spec = actor_screen(freeze(a) if STATIC else a, mapping)
        spec["still"] = STATIC
        rig.draw(im, spec, t_local, ink_width=shot.get("ink", 1.0))


# --------------------------------------------------------------------------- overlays
def scrim(im, y0, y1, strength=0.55, colour=(6, 8, 14)):
    lay = Image.new("RGBA", (W, y1 - y0), colour + (int(255 * strength),))
    im.alpha_composite(lay, (0, y0))


def card_frame(im, text, alpha):
    """A hook line, set on a dark rail — big, one line if it can be, always legible on a phone."""
    if alpha <= 0.01:
        return
    base = Image.new("RGBA", im.size, (0, 0, 0, 0))
    rail = Image.new("RGBA", (W, 210), (8, 10, 18, 215))
    base.alpha_composite(rail, (0, 96))
    deva.draw_text(base, (W // 2, 200), text, 62, 700, (244, 240, 232))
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


def end_card():
    im = Image.new("RGBA", (W, H), (7, 8, 13, 255))
    d = ImageDraw.Draw(im)
    for i in range(3):
        y = 402 + i * 300
        d.line([(150, y), (W - 150, y)], fill=(120, 40, 44), width=2)
    deva.draw_text(im, (W // 2, 470), "এগারোটা এগারো", 58, 700, (238, 234, 226))
    deva.draw_text(im, (W // 2, 546), "আসল রায়ান · পার্ট ২", 30, 400, (150, 162, 180))
    deva.draw_text(im, (W // 2, 802), L.END_CARD, 92, 700, (242, 238, 230))
    deva.draw_text(im, (W // 2, 962), L.END_SUB, 52, 600, (214, 120, 112))
    deva.draw_text(im, (W // 2, 1412), "১১:১১ · প্রতিটা রাত একই সময়", 32, 500, (128, 140, 158))
    deva.draw_text(im, (W // 2, 1502), "ফলো করে রাখুন", 34, 500, (150, 162, 180))
    return im


def title_card(alpha):
    """Two seconds of room before the first word — a cold open, no recap."""
    im = Image.new("RGB", (W, H), (6, 7, 12))
    im = rain_layer(im.convert("RGBA"), 0.0, 0.35)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    deva.draw_text(lay, (W // 2, 1730), "এগারোটা এগারো", 40, 700, (128, 140, 158))
    deva.draw_text(lay, (W // 2, 1790), "পার্ট ২", 26, 400, (104, 116, 134))
    lay.putalpha(lay.split()[3].point(lambda v: int(v * alpha)))
    im.alpha_composite(lay)
    return im


# --------------------------------------------------------------------------- the shots
def A(who, fx, fy, fh, keys, **kw):
    d = dict(who=who, fx=fx, fy=fy, fh=fh, keys=keys)
    d.update(kw)
    return d


EAR = dict(ik1=1, hx1=108, hy1=-838, phone=1)      # phone up at her ear, elbow out
CHEST = dict(ik1=1, hx1=120, hy1=-600, phone=1)    # phone held low, screen up
SPEAKER = dict(ik1=1, hx1=172, hy1=-520, phone=1)  # held out, speaker on
LOW = dict(ik1=1, hx1=64, hy1=-560)                # hands down in her lap
HANG = dict(ik1=0, la=4, ra=4)                     # seen from behind: arms simply hang


def A2(who, sx, sface, sh, keys, **kw):
    """A person, framed on screen: x, where the face sits, how tall they read (1.0 = frame)."""
    d = dict(who=who, sx=sx, sface=sface, sh=sh, keys=keys)
    d.update(kw)
    return d


def K(t, **kw):
    return (t, kw)


SHOTS = {
    # ---- 1 · the hook: the last line of part one, heard again
    "h01": dict(bg="study", cam=((0.50, 0.50, 1.05), (0.49, 0.49, 1.13)), dark=0.86,
                actors=[A2("anika", 0.28, 0.44, 0.80, [
                    (0.0, dict(EAR, head=-8, eye=1.05, brow=1.0, mouth=-0.5)),
                    (4.0, dict(EAR, head=-4, eye=1.1, brow=1.1, mouth=-0.6))]),
                        A2("sabbir", 0.68, 0.32, 0.94, [
                    (0.0, dict(la=6, ra=6, head=-4, eye=0.9, brow=-0.2, mouth=0.7)),
                    (4.0, dict(la=5, ra=5, head=-2, eye=0.85, brow=-0.2, mouth=0.8))])]),
    "h02": dict(bg="study", cam=((0.50, 0.50, 1.10), (0.52, 0.51, 1.19)), dark=0.88,
                actors=[A2("sabbir", 0.56, 0.34, 0.96, [
                    (0.0, dict(la=4, ra=4, head=-6, eye=0.95, brow=-0.3, mouth=0.9)),
                    (4.0, dict(la=3, ra=3, head=-8, eye=0.9, brow=-0.3, mouth=1.0))])]),

    # ---- 2 · the confession
    "w01": dict(bg="hands", cam=((0.50, 0.50, 1.02), (0.47, 0.48, 1.16)), dark=0.95),
    "w02": dict(bg="study", cam=((0.50, 0.50, 1.06), (0.50, 0.51, 1.14)), dark=0.84,
                actors=[A2("anika", 0.34, 0.42, 0.90, [
                    (0.0, dict(LOW, head=-2, eye=1.0, brow=0.9, mouth=-0.3)),
                    (4.0, dict(LOW, head=2, eye=0.95, brow=1.0, mouth=-0.5))]),
                        A2("sabbir", 0.70, 0.34, 0.82, [
                    (0.0, dict(la=6, ra=6, head=-6, eye=0.75, brow=0.6, mouth=-0.5)),
                    (4.0, dict(la=5, ra=5, head=-2, eye=0.6, brow=0.8, mouth=-0.7))])]),
    "w03": dict(bg="study", cam=((0.38, 0.54, 1.12), (0.37, 0.55, 1.20)), dark=0.88,
                actors=[A2("anika", 0.46, 0.37, 0.96, [
                    (0.0, dict(LOW, head=4, eye=1.15, brow=1.2, mouth=-0.7)),
                    (3.0, dict(LOW, head=-2, eye=1.2, brow=1.3, mouth=-0.9))])]),
    "w04": dict(bg="study", cam=((0.46, 0.52, 1.02), (0.44, 0.50, 1.09)), dark=0.76,
                actors=[A2("anika", 0.36, 0.44, 0.66, [
                    (0.0, dict(LOW, head=-4, eye=0.9, brow=1.0, mouth=-0.6))]),
                        A2("sabbir", 0.68, 0.38, 0.62, [
                    (0.0, dict(la=4, ra=4, head=-8, eye=0.5, brow=0.9, mouth=-0.8))])]),

    # ---- 3 · the diary, three years of one name
    "d01": dict(bg="diary", cam=((0.50, 0.50, 1.02), (0.47, 0.47, 1.18)), dark=0.96),
    "d02": dict(bg="study", cam=((0.38, 0.55, 1.12), (0.37, 0.56, 1.21)), dark=0.86,
                actors=[A2("anika", 0.46, 0.37, 0.94, [
                    (0.0, dict(ik1=1, hx1=34, hy1=-640, head=-6, eye=1.1, brow=-0.6, mouth=0.9)),
                    (3.0, dict(ik1=1, hx1=30, hy1=-632, head=-8, eye=1.15, brow=-0.5, mouth=1.0))])]),
    "d03": dict(bg="study", cam=((0.52, 0.53, 1.12), (0.51, 0.54, 1.20)), dark=0.90, flip=True,
                actors=[A2("sabbir", 0.50, 0.38, 0.92, [
                    (0.0, dict(la=4, ra=4, head=16, eye=0.45, brow=1.0, mouth=-0.8)),
                    (3.0, dict(la=3, ra=3, head=18, eye=0.4, brow=1.1, mouth=-0.9))])]),

    # ---- 4 · the recorder
    "v01": dict(bg="recorder", cam=((0.50, 0.52, 1.02), (0.47, 0.50, 1.18)), dark=0.95),
    "v02": dict(bg="recorder", cam=((0.44, 0.56, 1.20), (0.42, 0.58, 1.32)), dark=0.92),

    # ---- 5 · that is not his voice
    "k01": dict(bg="study", cam=((0.38, 0.54, 1.12), (0.37, 0.55, 1.21)), dark=0.92,
                actors=[A2("anika", 0.46, 0.37, 0.98, [
                    (0.0, dict(LOW, head=0, eye=1.25, brow=1.2, mouth=-0.9)),
                    (4.0, dict(LOW, head=-2, eye=1.3, brow=1.25, mouth=-1.0))])]),

    # ---- 6 · the things only one person knows
    "n01": dict(bg="study", cam=((0.52, 0.54, 1.10), (0.51, 0.55, 1.18)), dark=0.84,
                actors=[A2("sabbir", 0.50, 0.38, 0.92, [
                    (0.0, dict(la=6, ra=6, head=4, eye=0.85, brow=0.5, mouth=-0.4)),
                    (5.0, dict(la=5, ra=5, head=1, eye=0.8, brow=0.6, mouth=-0.6))])]),
    "n02": dict(bg="study", cam=((0.60, 0.54, 1.12), (0.61, 0.55, 1.21)), dark=0.90, flip=True,
                actors=[A2("anika", 0.46, 0.37, 0.94, [
                    (0.0, dict(LOW, head=-6, eye=0.95, brow=1.1, mouth=-0.5)),
                    (5.0, dict(LOW, head=2, eye=0.85, brow=1.2, mouth=-0.6))])]),
    "n03": dict(bg="blanket", cam=((0.50, 0.50, 1.02), (0.47, 0.48, 1.20)), dark=0.94, warm=1.0),

    # ---- 7 · her own phone, at 11:11
    "c01": dict(bg="table-phone", cam=((0.50, 0.50, 1.02), (0.48, 0.47, 1.16)), dark=0.94),
    "c02": dict(phone="call", dark=0.9),
    "c03": dict(bg="study", cam=((0.52, 0.53, 1.12), (0.51, 0.54, 1.21)), dark=0.86, flip=True,
                actors=[A2("sabbir", 0.50, 0.34, 0.86, [
                    (0.0, dict(la=10, ra=10, head=-2, eye=1.05, brow=0.2, mouth=-1.0)),
                    (3.0, dict(la=9, ra=9, head=-4, eye=1.1, brow=0.3, mouth=-1.0))])]),
    "c04": dict(bg="study", cam=((0.37, 0.54, 1.12), (0.36, 0.55, 1.21)), dark=0.88,
                actors=[A2("anika", 0.46, 0.37, 0.94, [
                    (0.0, dict(SPEAKER, head=-8, eye=1.15, brow=1.2, mouth=-0.6)),
                    (5.0, dict(SPEAKER, head=-12, eye=1.2, brow=1.3, mouth=-0.8))])]),

    # ---- 8 · behind the frame
    "f01": dict(bg="frame-wall", cam=((0.50, 0.48, 1.02), (0.49, 0.46, 1.20)), dark=0.94),
    "f02": dict(bg="frame-wall", cam=((0.46, 0.52, 1.20), (0.45, 0.54, 1.34)), dark=0.92),
    "f03": dict(bg="photo", cam=((0.50, 0.50, 1.04), (0.48, 0.48, 1.22)), dark=0.96),

    # ---- 9 · the date
    "t01": dict(bg="photo", cam=((0.52, 0.44, 1.14), (0.51, 0.42, 1.26)), dark=0.94),
    "t02": dict(bg="photo", cam=((0.56, 0.64, 1.18), (0.58, 0.67, 1.30)), dark=0.92),
    "t03": dict(bg="study", cam=((0.37, 0.54, 1.12), (0.36, 0.55, 1.21)), dark=0.90,
                actors=[A2("anika", 0.46, 0.37, 0.96, [
                    (0.0, dict(LOW, head=6, eye=1.2, brow=1.2, mouth=-0.8)),
                    (4.0, dict(LOW, head=10, eye=1.3, brow=1.3, mouth=-1.0))])]),

    # ---- 10 · and then the question
    "x01": dict(bg="study", cam=((0.38, 0.54, 1.12), (0.37, 0.55, 1.22)), dark=0.92,
                actors=[A2("anika", 0.46, 0.37, 0.96, [
                    (0.0, dict(EAR, head=-4, eye=1.2, brow=1.2, mouth=-0.9)),
                    (3.0, dict(EAR, head=0, eye=1.25, brow=1.3, mouth=-1.0))])]),
    "x02": dict(bg="study", cam=((0.44, 0.54, 1.02), (0.42, 0.52, 1.09)), dark=0.62,
                actors=[A2("anika", 0.42, 0.44, 0.62, [
                    (0.0, dict(EAR, head=-4, eye=1.0, brow=1.1, mouth=-0.9))])]),
}


# --------------------------------------------------------------------------- the frame
def frame_at(t, tl):
    beats = tl["beats"]
    shots = tl["shots"]
    card_at = tl["card_at"]
    black_at = tl["black_at"]

    if t >= card_at:
        im = end_card().copy()
        a = min(1.0, (t - card_at) / 0.9)
        return Image.fromarray(
            (np.asarray(im.convert("RGB")).astype(np.float32) * a).astype(np.uint8))

    if t >= black_at:
        return Image.new("RGB", (W, H), (4, 4, 6))

    if t < shots[0]["t0"]:
        a = min(1.0, max(0.0, (t - 0.15) / 0.9))
        b = max(0.0, min(1.0, (shots[0]["t0"] - t) / 0.5))
        im = title_card(min(a, b))
        return rain_layer(im, t, 0.5).convert("RGB")

    i = max(0, bisect.bisect_right([s["t0"] for s in shots], t) - 1)
    s = shots[i]
    shot = SHOTS[s["id"]]
    dur = max(0.2, s["t1"] - s["t0"])
    u = min(1.0, (t - s["t0"]) / dur)
    # the tail after the last shot holds the frame and falls to black
    fade = 1.0
    if t > s["t1"]:
        fade = max(0.0, 1.0 - (t - s["t1"]) / max(0.4, tl["black_at"] - s["t1"]))

    if shot.get("phone"):
        im = phone_screen(shot["phone"], t - s["t0"], dur)
        out = grain_and_vignette(im.convert("RGB"), dark=shot.get("dark", 1.0), vig=0.4)
        return out

    im, mapping = view(shot, u)
    shot["_map"] = mapping
    im = im.convert("RGBA")
    draw_actors(im, shot, t - s["t0"])

    # the hook line, only while the beat that carries it is speaking
    for b in beats:
        if b.get("card") and b["at"] + 0.55 <= t <= b["at"] + b["dur"] + 0.15:
            a_in = min(1.0, (t - b["at"] - 0.55) / 0.45)
            a_out = min(1.0, max(0.0, (b["at"] + b["dur"] + 0.15 - t) / 0.35))
            card_frame(im, b["card"], min(a_in, a_out))
            break

    if shot.get("rain"):
        im = rain_layer(im, t, shot["rain"])
    dark0, dark1 = (shot["dark"], shot["dark"]) if isinstance(shot["dark"], float) \
        else shot["dark"]
    dark = (dark0 + (dark1 - dark0) * u) * fade
    return grain_and_vignette(im.convert("RGB"), dark=dark, warm=shot.get("warm", 0.0))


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
