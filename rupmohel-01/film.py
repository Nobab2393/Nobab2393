"""নীরব কল · পার্ট ১/৩ — the picture.

A 999 dispatch floor at 02:14: cyan screens, black air, one red lamp. The film is built from
painted plates, chroma-keyed cel sprites (`cast.py`) and a layer of screen furniture that is
drawn, not photographed — the live waveform, the trace, the dots and dashes, the captions.

Every shot answers to the narration: the cuts are placed in `plan.py` inside the pauses of the
voice, the captions are cut from the same sentences the voice is reading, and the knocks land on
the waveform where they are heard.

    python3 film.py                      # whole film -> build/video.mp4
    python3 film.py --stills 4,20,52     # review frames into build/still-*.png
"""

import argparse
import bisect
from collections import OrderedDict
import json
import math
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import cast
import deva
import lines as L

HERE = os.path.dirname(os.path.abspath(__file__))
SC = os.path.join(HERE, "scene")
BUILD = os.path.join(HERE, "build")
W, H = 1080, 1920
LIPSYNC = False          # mouths stay as the sprite drew them — the film is carried by the voice
FPS = 30
M = 1.42

BN = "০১২৩৪৫৬৭৮৯"


def bn(n):
    return "".join(BN[int(c)] if c.isdigit() else c for c in str(n))


_fonts = {}


def mono(size, bold=False):
    key = (size, bold)
    if key not in _fonts:
        import glob
        pats = ["DejaVuSansMono-Bold.ttf"] if bold else []
        pats += ["DejaVuSansMono.ttf", "DejaVuSans-Bold.ttf", "DejaVuSans.ttf"]
        path = None
        for p in pats:
            c = glob.glob("/usr/share/fonts/**/" + p, recursive=True)
            if c:
                path = c[0]
                break
        _fonts[key] = ImageFont.truetype(path, size) if path else ImageFont.load_default()
    return _fonts[key]


_plates = {}


def plate(name, dark=1.0, flip=False):
    key = (name, round(dark, 3), flip)
    if key not in _plates:
        im = Image.open(os.path.join(SC, "plate-%s.png" % name)).convert("RGB")
        want = W / H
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
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        _plates[key] = im
    return _plates[key]


def camera(shot, u):
    c0, c1 = shot["cam"]
    k = u * u * (3 - 2 * u)
    return tuple(c0[i] + (c1[i] - c0[i]) * k for i in range(3))


def view(shot, u):
    """Frame the plate: (cx, cy, zoom) are fractions of the plate, zoom is a straight magnify."""
    src = plate(shot["plate"], shot.get("dark", 1.0), shot.get("flip", False))
    pw, ph = src.size
    cx, cy, z = camera(shot, u)
    # the frame float: a couple of pixels of hand, never a locked-off shot
    seed = shot.get("seed", 0.0)
    cx += 0.0022 * math.sin(u * 5.1 + seed * 8.0)
    cy += 0.0015 * math.sin(u * 3.7 + seed * 5.3 + 1.1)
    z *= 1.0 + 0.010 * math.sin(u * 2.3 + seed * 3.0)
    cw, ch = pw / z, ph / z
    x0 = min(max(cx * pw - cw / 2, 0), pw - cw)
    y0 = min(max(cy * ph - ch / 2, 0), ph - ch)
    return src.resize((W, int(round(H * ch / cw))), Image.LANCZOS) \
        if False else _crop(src, (x0, y0, x0 + cw, y0 + ch))


def _crop(src, box):
    x0, y0, x1, y1 = box
    im = src.crop((int(x0), int(y0), int(x1), int(y1)))
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    return im


def cam_state(shot, u):
    """The crop the camera is actually on: (x0, y0, w, h) in plate pixels."""
    src = plate(shot["plate"], shot.get("dark", 1.0), shot.get("flip", False))
    pw, ph = src.size
    cx, cy, z = camera(shot, u)
    seed = shot.get("seed", 0.0)
    cx += 0.0022 * math.sin(u * 5.1 + seed * 8.0)
    cy += 0.0015 * math.sin(u * 3.7 + seed * 5.3 + 1.1)
    z *= 1.0 + 0.010 * math.sin(u * 2.3 + seed * 3.0)
    cw, ch = pw / z, ph / z
    x0 = min(max(cx * pw - cw / 2, 0), pw - cw)
    y0 = min(max(cy * ph - ch / 2, 0), ph - ch)
    return x0, y0, cw, ch


def p2s(shot, u, px, py):
    """A point given in plate fractions -> where the camera has put it on the screen."""
    src = plate(shot["plate"], shot.get("dark", 1.0), shot.get("flip", False))
    pw, ph = src.size
    x0, y0, cw, ch = cam_state(shot, u)
    return ((px * pw - x0) / cw * W, (py * ph - y0) / ch * H)


def pscale(shot, u):
    """Screen pixels per plate pixel, so type drawn on a prop zooms with the prop."""
    x0, y0, cw, ch = cam_state(shot, u)
    return W / cw


def to_rgba(im):
    out = im.convert("RGBA")
    return out


# --------------------------------------------------------------------------- words on screen
def wrap(text, max_chars=26, max_lines=2):
    words, lines, cur = text.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 > max_chars and cur:
            lines.append(cur)
            cur = w
        else:
            cur = (cur + " " + w).strip()
    if cur:
        lines.append(cur)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        lines[-1] = lines[-1][:max_chars - 1] + "…"
    return lines


_shaped = {}


def shaped(text, size, weight, color):
    key = (text, size, weight, color)
    if key not in _shaped:
        if len(_shaped) > 400:
            _shaped.clear()
        _shaped[key] = deva.text_image(text, size, weight, color, pad=10)
    return _shaped[key]


def caption(im, text, alpha=1.0, y=0.855, size=44):
    """Bangla subtitle band — shaped, not typed, so the matras sit where they belong."""
    if not text or alpha <= 0.01:
        return
    lines = wrap(text)
    band = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(band)
    total_h = 0
    sizes = []
    for ln in lines:
        img = shaped(ln, size, 700, (242, 246, 250))
        sizes.append(img)
        total_h += img.height + 6
    top = int(y * H) - total_h // 2
    for img, ln in zip(sizes, lines):
        wpad = max(0.0, (W - img.width) / 2)
        d.rectangle([wpad - 26, top - 6, W - wpad + 26, top + img.height + 6],
                    fill=(4, 8, 12, int(96 * alpha)))
        top += img.height + 6
    band = band.filter(ImageFilter.GaussianBlur(0.4))
    im.alpha_composite(band)
    top = int(y * H) - total_h // 2
    for img in sizes:
        im.alpha_composite(img, (int((W - img.width) / 2), top))
        top += img.height + 6


def ui_text(im, xy, text, size=30, color=(196, 226, 240), anchor="lm", bold=False,
            shadow=(0, 0, 0, 210)):
    d = ImageDraw.Draw(im)
    f = mono(size, bold)
    x, y = xy
    if shadow:
        d.text((x + 2, y + 2), text, font=f, fill=shadow, anchor=anchor)
    d.text((x, y), text, font=f, fill=color, anchor=anchor)


def hud(im, t, clock="", label="", live=True, sub=None):
    """The show's own stamp: the theatre's name, small and gold, up in the corner."""
    img = shaped("রূপমহল", 34, 600, (246, 228, 178)).convert("RGBA")
    img.putalpha(img.split()[3].point(lambda v: int(v * 0.82)))
    bx = (W - img.width) // 2
    im.alpha_composite(img, (bx, 48))
    d = ImageDraw.Draw(im)
    d.line([(bx, 102), (bx + img.width, 102)], fill=(222, 182, 104, 80), width=2)
    d.line([(70, H - 62), (W - 70, H - 62)], fill=(246, 228, 178, 40), width=2)


def card_text(im, title, sub=None, alpha=1.0, size=64, sub_size=34):
    if alpha <= 0.01:
        return
    col = (238, 244, 248)
    img = shaped(title, size, 700, col)
    x = (W - img.width) // 2
    y = int(H * 0.46) - img.height // 2
    layer = img.convert("RGBA")
    if alpha < 1.0:
        a = layer.split()[3].point(lambda v: int(v * alpha))
        layer.putalpha(a)
    im.alpha_composite(layer, (x, y))
    if sub:
        s = shaped(sub, sub_size, 500, (150, 190, 206))
        sx = (W - s.width) // 2
        sy = y + img.height + 18
        if alpha < 1.0:
            a = s.split()[3].point(lambda v: int(v * alpha))
            s.putalpha(a)
        im.alpha_composite(s, (sx, sy))


def english_card(im, text, alpha=1.0, size=40, y=0.5, color=(232, 240, 246)):
    if alpha <= 0.01:
        return
    d = ImageDraw.Draw(im)
    f = mono(size, True)
    d.text((W / 2, int(y * H)), text, font=f, fill=color + (int(255 * alpha),), anchor="mm")


# --------------------------------------------------------------------------- the screen itself
WAVE_RECT = (0.085, 0.415, 0.915, 0.505)      # the trace area on plate-screen-wave
SCREEN_RECT = (0.075, 0.16, 0.93, 0.78)


def _rect(im, r):
    x0, y0, x1, y1 = r
    return int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)


def waveform(im, t, spikes=(), live=0.0, rect=WAVE_RECT, color=(16, 40, 52)):
    """The line the whole film hangs on: flat, breathing, and spiking when the caller knocks."""
    x0, y0, x1, y1 = _rect(im, rect)
    cy = (y0 + y1) / 2
    amp = (y1 - y0) * 0.92
    d = ImageDraw.Draw(im)
    n = 260
    pts = []
    for i in range(n):
        fx = i / (n - 1)
        x = x0 + fx * (x1 - x0)
        base = math.sin(fx * 61.0 + t * 2.0) * 0.05 * amp
        hiss = math.sin(fx * 173.0 - t * 9.0) * 0.035 * amp
        base += hiss
        for st, sa, sw in spikes:                      # knock: a narrow click, decaying
            dt = t - st
            if -0.02 < dt < 0.55:
                env = math.exp(-max(dt, 0) * 7.5)
                base += sa * amp * env * math.sin(fx * 240.0 + 1.7) * math.exp(-abs(fx - 0.5) * 1.2)
        base += live * amp * 0.55 * math.sin(fx * 26.0 + t * 11.0)
        pts.append((x, cy - base))
    d.line(pts, fill=color + (240,), width=4, joint="curve")
    # a soft glow copy
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).line(pts, fill=(150, 230, 250, 70), width=15, joint="curve")
    glow = glow.filter(ImageFilter.GaussianBlur(9))
    im.alpha_composite(glow)


MORSE = {"H": "....", "A": ".-", "B": "-...", "I": ".."}


def morse_marks(im, t, t0, letters="HABIB", spec=None, u=0.5, gap=0.55):
    """Ink on paper: dots and dashes appearing one letter at a time, on the pad's ruled line."""
    if spec is None:
        return
    x0, y0 = p2s(spec, u, 0.235, 0.400)
    x1, y1 = p2s(spec, u, 0.700, 0.418)
    d = ImageDraw.Draw(im)
    step = (x1 - x0) / max(1, len(letters))
    thick = max(3, int(abs(x1 - x0) * 0.012))
    for li, ch in enumerate(letters):
        if t < t0 + li * gap * 2.2:
            break
        code = MORSE[ch]
        ux = step * 0.58 / max(1, len(code))
        sx = x0 + step * (li + 0.20)
        ly = y0 + (y1 - y0) * ((li * 0.5) % 1.0)
        for ci, sym in enumerate(code):
            if t < t0 + li * gap * 2.2 + ci * 0.05:
                continue
            tx = sx + ci * ux
            ty = ly + (tx - x0) * ((y1 - y0) / max(1e-6, (x1 - x0)))
            if sym == ".":
                r = max(2.5, ux * 0.34)
                d.ellipse([tx, ty - r, tx + 2 * r, ty + r], fill=(22, 26, 30, 245))
            else:
                d.line([tx, ty, tx + ux * 0.82, ty + ux * 0.82 * ((y1 - y0) / max(1e-6, (x1 - x0)))],
                       fill=(22, 26, 30, 245), width=thick)


def trace_pin(im, t, rect=SCREEN_RECT, xy=(0.5, 0.48), solved=0.0):
    """The trace drawing itself, then the pin dropping, then the ring pulsing."""
    x0, y0, x1, y1 = _rect(im, rect)
    d = ImageDraw.Draw(im)
    px = x0 + xy[0] * (x1 - x0)
    py = y0 + xy[1] * (y1 - y0)
    if solved > 0:
        n = 42
        pts = []
        for i in range(n):
            f = i / (n - 1)
            a = f * math.pi * 2.0
            r = (x1 - x0) * (0.06 + 0.20 * f)
            pts.append((px + math.cos(a) * r, py + math.sin(a) * r * 0.7))
        d.line(pts[: max(2, int(n * solved))], fill=(150, 240, 255, 200), width=2)
    ring = (t * 0.9) % 1.0
    r = (x1 - x0) * (0.035 + 0.10 * ring)
    d.ellipse([px - r, py - r, px + r, py + r], outline=(240, 60, 60, int(210 * (1 - ring))),
              width=3)
    d.ellipse([px - 11, py - 11, px + 11, py + 11], fill=(228, 52, 52, 255))
    d.ellipse([px - 4, py - 4, px + 4, py + 4], fill=(255, 214, 214, 255))


def screen_ui(im, rows, t, rect=(0.12, 0.225, 0.90, 0.34), color=(150, 230, 250), size=30):
    x0, y0, x1, y1 = _rect(im, rect)
    y = y0
    for i, row in enumerate(rows):
        if t < i * 0.35:
            break
        ui_text(im, (x0, y), row, size, color, "lm")
        y += size * 1.5


# --------------------------------------------------------------------------- people
def anim(sp, blink=0.0, mouth=0.0, anchors=None):
    if anchors is None:
        return sp
    return cast.face(sp, anchors, blink=blink, mouth=mouth)


_LIGHTS = {}
_SHOTLIGHT = {}


def plate_light(shot):
    """The room's light, measured off the plate itself: eight by eight cells of colour."""
    key = (shot["plate"], round(shot.get("dark", 1.0), 3), bool(shot.get("flip")))
    lt = _LIGHTS.get(key)
    if lt is None:
        src = plate(*key).convert("RGB").resize((8, 8), Image.LANCZOS)
        cells = list(src.getdata())
        lums = [0.299 * r + 0.587 * g + 0.114 * b for r, g, b in cells]
        lt = dict(cells=cells, lums=lums, mean=max(1.0, sum(lums) / 64.0),
                  top=max(range(64), key=lambda i: lums[i]))
        _LIGHTS[key] = lt
    return lt


def _cell(lt, fx, fy):
    return min(7, max(0, int(fy * 8))) * 8 + min(7, max(0, int(fx * 8)))


def light_for(shot, fx, fy, tone=1.0):
    """What the plate says a figure should look like standing right there.

    Exposure from how bright the room is at that spot, colour from what colour the room is there,
    the rim from the brightest cell of the whole plate (the lamp), the shadow's direction and
    hardness from which side of the figure the plate is lighter. None of it is a number chosen per
    shot — all of it is read off the background, which is the whole point of the exercise.
    """
    lt = plate_light(shot)
    i = _cell(lt, fx, fy)
    r, g, b = lt["cells"][i]
    lum = max(1.0, lt["lums"][i])
    expo = min(0.98, max(0.68, (lum / lt["mean"]) ** 0.34)) * tone
    tint = tuple(min(1.13, max(0.87, 1.0 + 0.45 * (c / lum - 1.0))) for c in (r, g, b))
    tr, tg, tb = lt["cells"][lt["top"]]
    tl = max(1.0, lt["lums"][lt["top"]])
    # the rim is the lamp's colour, but half of it is just white light: an edge that is too
    # saturated reads as a sticker, not as light wrapping round a shoulder
    rim = tuple(min(1.0, 0.5 * (c / tl) + 0.5) for c in (tr, tg, tb))
    rim_amt = min(0.26, 0.05 + 0.0010 * max(0.0, tl - lum))
    dl = lt["lums"][_cell(lt, max(0.0, fx - 0.13), fy)] - lt["lums"][_cell(lt, min(1.0, fx + 0.13), fy)]
    shadow_dir = (0.9 if dl < 0 else -0.9, 0.35)
    lift = min(0.12, max(0.0, (lt["mean"] - 30.0) / 1200.0))
    haze = tuple(min(1.0, c / 255.0) for c in lt["cells"][i])
    # a body standing in a pool of light throws a harder shadow than one standing in the dark
    shadow = min(0.78, max(0.34, 0.26 + lum / 220.0))
    return dict(expo=expo, tint=tint, rim=rim, rim_amt=rim_amt, shadow_dir=shadow_dir,
                lift=lift, haze=haze, shadow=shadow)


def shot_lights(sid, spec):
    """Every figure's light in a shot, read once at the middle of the camera move.

    Sampled per frame it would jump a cell as the camera drifts, and an exposure that pops is
    worse than one that is a little off.
    """
    if sid in _SHOTLIGHT:
        return _SHOTLIGHT[sid]
    x0, y0, cw, ch = cam_state(spec, 0.5)
    pw, ph = plate(spec["plate"], spec.get("dark", 1.0), spec.get("flip", False)).size
    out = []
    for p in spec.get("people", []):
        fy = ((p["feet"] - 0.34 * p["h"]) if p.get("feet")
              else (p.get("head", 0.2) + 0.10 * p["h"]))
        out.append(light_for(spec, (x0 + p["x"] * cw) / pw, (y0 + fy * ch) / ph,
                             p.get("tone", 1.0)))
    _SHOTLIGHT[sid] = out
    return out


def put(im, name, x, feet=None, head=None, h=0.6, expo=1.0, tint=(1, 1, 1), lift=0.0,
        rim=None, rim_amt=0.0, shadow=0.55, flip=False, blink=0.0, mouth=None, anchors=None,
        shadow_dir=(-1.0, 0.35), soft=0.0, haze=None, haze_amt=0.0):
    if not os.path.exists(os.path.join(HERE, "char", name + ".png")):
        return None                      # the sprite is still being painted
    sp = cast.sprite(name)
    feet_px = None if feet is None else feet * H
    if not isinstance(mouth, tuple):
        mouth = (0, float(mouth or 0.0))
    if anchors and blink > 0.02:
        # the lids are animated on the sprite, then cached with everything else: quantise the
        # curve so a blink is three caches, not thirty
        sp = _face_cached(name, sp, anchors, round(blink * 2) / 2.0)
    prep = cast.prepare(sp, int(h * H), expo=expo, tint=tint, lift=lift, rim=rim,
                        rim_amt=rim_amt, shadow=shadow, shadow_dir=shadow_dir,
                        soft=soft, haze=haze, haze_amt=haze_amt)
    if flip:
        prep = _flipped(prep)
    top = int(feet_px - prep["h"]) if feet_px is not None else int(head * H)
    left = int(x * W - prep["w"] / 2)
    cast.blit(im, prep, left, top, feet=feet_px)
    if LIPSYNC and anchors and mouth and mouth[0]:
        mx0, my0, mx1, my1 = anchors["mouth"]
        if flip:
            mx0, mx1 = 1.0 - mx1, 1.0 - mx0
        w, h = prep["w"], prep["h"]
        cast.mouth_on(im, (left + mx0 * w, top + my0 * h, left + mx1 * w, top + my1 * h),
                      int(mouth[0]), float(mouth[1]))
    return (left, top)


_facecache = OrderedDict()
FACE_CACHE = 14          # a head at 1080p is ~11 MB; more than this and the render runs out


def _face_cached(name, sp, anchors, blink):
    key = (name, blink)
    if key in _facecache:
        _facecache.move_to_end(key)
        return _facecache[key]
    out = cast.face(sp, anchors, blink=blink)
    _facecache[key] = out
    while len(_facecache) > FACE_CACHE:
        _facecache.popitem(last=False)
    return out


def _flipped(prep):
    key = ("flip", id(prep["sprite"]))
    if key not in _facecache:
        lay = prep["sprite"].transpose(Image.FLIP_LEFT_RIGHT)
        prep = dict(prep, sprite=lay)
        _facecache[key] = prep
    return _facecache[key]


def blink_at(t, seed=0.0, every=4.2):
    """A blink every few seconds, quick enough to be human: 3 frames down, 4 up."""
    phase = (t + seed * 3.1) % every
    if phase < 0.10:
        return 1.0
    if phase < 0.17:
        return 0.7
    if phase < 0.24:
        return 0.25
    return 0.0


def mouth_at(beat, t, soft=1.0):
    """The viseme (shape) and how far the shape is carried, at this frame of this take."""
    if not beat or not beat.get("vis"):
        return (0, 0.0)
    i = int((t - beat["at"]) * FPS * beat.get("speed", 1.0))
    vis = beat["vis"]
    if 0 <= i < len(vis):
        v, a = vis[i]
        return (int(v), float(a) * soft)
    return (0, 0.0)


# --------------------------------------------------------------------------- the shots
# cam = ((cx, cy, zoom) at the cut, (cx, cy, zoom) at the end) — every camera moves
# fg  = a band of the same plate put back over the bottom of the frame, so a figure can be cut
#       by the desk instead of ending in mid-air
HEAD_RIM = (0.24, 0.56, 0.68)

SHOTS = {
    # b01 · the lane, the theatre, and four kids with four invented jobs
    "s01": dict(plate="para", dark=1.0, cam=((0.50, 0.52, 1.02), (0.50, 0.49, 1.12)),
                seed=0.11, cap=True),
    "s02": dict(plate="stage", dark=0.96, cam=((0.50, 0.55, 1.04), (0.50, 0.52, 1.16)),
                seed=0.15, cap=True),
    "s03": dict(plate="stage", dark=0.94, cam=((0.50, 0.58, 1.55), (0.51, 0.56, 1.70)),
                seed=0.19, cap=True,
                people=[dict(sp="tia", x=0.20, feet=0.575, h=0.36, blink="head"),
                        dict(sp="rafi", x=0.42, feet=0.590, h=0.39, blink="head"),
                        dict(sp="sajib", x=0.62, feet=0.578, h=0.37, blink="head"),
                        dict(sp="tuku", x=0.80, feet=0.570, h=0.31, blink="head")]),
    "s04": dict(plate="stage", dark=0.92, cam=((0.42, 0.34, 2.30), (0.42, 0.33, 2.45)),
                seed=0.23, cap=True,
                people=[dict(sp="tia", x=0.50, head=0.10, h=0.95, blink="head")]),

    # b02 · the man who is five days from a show he has not finished writing
    "s05": dict(plate="backdrop", dark=0.98, cam=((0.46, 0.52, 1.06), (0.47, 0.50, 1.16)),
                seed=0.27, cap=True,
                people=[dict(sp="natyada", x=0.62, feet=0.870, h=0.60, blink="head")]),
    "s06": dict(plate="backdrop", dark=0.96, cam=((0.58, 0.32, 2.10), (0.58, 0.31, 2.26)),
                seed=0.31, cap=True,
                people=[dict(sp="natyada", x=0.52, head=0.08, h=0.92, blink="head")]),

    # b03 · "nobody drops out"
    "s07": dict(plate="stage", dark=0.94, cam=((0.50, 0.56, 1.42), (0.50, 0.54, 1.54)),
                seed=0.35, cap=True,
                people=[dict(sp="tia", x=0.30, feet=0.596, h=0.42, blink="head"),
                        dict(sp="rafi", x=0.54, feet=0.606, h=0.45, blink="head"),
                        dict(sp="tuku", x=0.74, feet=0.586, h=0.35, blink="head")]),

    # b04 · the empty hall, the cold cup, the wet shoe
    "s08": dict(plate="stage", dark=0.90, cam=((0.50, 0.50, 1.22), (0.51, 0.48, 1.34)),
                seed=0.39, cap=True),
    "s09": dict(plate="backdrop", dark=0.88, cam=((0.36, 0.78, 2.05), (0.38, 0.76, 2.20)),
                seed=0.43, cap=True),

    # b05 · the queen takes charge
    "s10": dict(plate="stage", dark=0.92, cam=((0.40, 0.36, 2.20), (0.41, 0.35, 2.34)),
                seed=0.47, cap=True,
                people=[dict(sp="tia", x=0.46, head=0.10, h=0.92, blink="head")]),

    # b06 · three investigations, one chocolate wrapper
    "s11": dict(plate="stage", dark=0.94, cam=((0.46, 0.40, 1.95), (0.47, 0.39, 2.10)),
                seed=0.51, cap=True,
                people=[dict(sp="rafi", x=0.50, feet=0.945, h=0.64, blink="head")]),
    "s12": dict(plate="stage", dark=0.94, cam=((0.54, 0.42, 1.95), (0.55, 0.41, 2.10)),
                seed=0.55, cap=True,
                people=[dict(sp="sajib", x=0.50, feet=0.905, h=0.60, blink="head")]),
    "s13": dict(plate="backdrop", dark=0.92, cam=((0.50, 0.55, 1.38), (0.51, 0.53, 1.50)),
                seed=0.59, cap=True,
                people=[dict(sp="tuku", x=0.50, feet=0.94, h=0.50, blink="head")]),

    # b07 · the other side of the canvas
    "s14": dict(plate="backdrop", dark=1.0, cam=((0.42, 0.40, 1.55), (0.43, 0.38, 1.68)),
                seed=0.63, cap=True),
    "s15": dict(plate="backdrop", dark=0.94, cam=((0.44, 0.62, 1.30), (0.45, 0.60, 1.44)),
                seed=0.67, cap=True,
                people=[dict(sp="tia", x=0.36, feet=0.852, h=0.44, blink="head"),
                        dict(sp="tuku", x=0.62, feet=0.866, h=0.38, blink="head")]),

    # b08 · the river, and a man building an island out of timber
    "s16": dict(plate="ghat", dark=1.0, cam=((0.50, 0.52, 1.04), (0.50, 0.50, 1.14)),
                seed=0.71, cap=True),
    "s17": dict(plate="ghat", dark=0.96, cam=((0.54, 0.58, 1.32), (0.55, 0.56, 1.44)),
                seed=0.75, cap=True,
                people=[dict(sp="natyada", x=0.56, feet=0.685, h=0.42, blink="head")]),

    # b09 · the roof went, the play did not
    "s18": dict(plate="ghat", dark=0.94, cam=((0.56, 0.54, 2.20), (0.56, 0.53, 2.36)),
                seed=0.79, cap=True,
                people=[dict(sp="natyada", x=0.50, head=0.10, h=0.88, blink="head")]),
    "s19": dict(plate="ghat", dark=0.94, cam=((0.42, 0.66, 1.60), (0.43, 0.64, 1.72)),
                seed=0.83, cap=True,
                people=[dict(sp="tia", x=0.20, feet=0.600, h=0.33, blink="head"),
                        dict(sp="rafi", x=0.39, feet=0.612, h=0.35, blink="head"),
                        dict(sp="sajib", x=0.58, feet=0.604, h=0.34, blink="head"),
                        dict(sp="tuku", x=0.77, feet=0.596, h=0.28, blink="head")]),

    # b10 · the island sails
    "s20": dict(plate="float", dark=1.0, cam=((0.50, 0.52, 1.04), (0.50, 0.50, 1.16)),
                seed=0.87, cap=True),
    "s21": dict(plate="float", dark=0.98, cam=((0.50, 0.60, 1.45), (0.50, 0.58, 1.58)),
                seed=0.91, cap=True,
                people=[dict(sp="tia", x=0.24, feet=0.588, h=0.31, blink="head"),
                        dict(sp="rafi", x=0.42, feet=0.598, h=0.33, blink="head"),
                        dict(sp="sajib", x=0.60, feet=0.590, h=0.32, blink="head"),
                        dict(sp="tuku", x=0.78, feet=0.584, h=0.27, blink="head")]),
    "s22": dict(plate="float", dark=1.0, cam=((0.50, 0.40, 1.30), (0.50, 0.38, 1.42)),
                seed=0.95, cap=True),
}

KNOCKS = {}


GLASS = (0.5200, 0.4640, 0.377, 0.372, 34.0)   # centre, w, h (plate fractions), tilt


def phone_ui(im, t, spec, u, full=False):
    """The incoming call, painted onto the glass of the phone already in the plate."""
    a = max(0.0, min(1.0, (u - 0.06) * 4.0))
    if a <= 0.01:
        return
    gx, gy, gw, gh, tilt = GLASS
    mx, my = p2s(spec, u, gx, gy)
    x0, _ = p2s(spec, u, gx - gw / 2, gy)
    x1, _ = p2s(spec, u, gx + gw / 2, gy)
    _, y0 = p2s(spec, u, gx, gy - gh / 2)
    _, y1 = p2s(spec, u, gx, gy + gh / 2)
    cw, ch = int(abs(x1 - x0)), int(abs(y1 - y0))
    if cw < 40 or ch < 40:
        return

    lay = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([0, 0, cw - 1, ch - 1], radius=int(cw * 0.045),
                        fill=(7, 13, 19, 238))
    pulse = 0.55 + 0.45 * (0.5 + 0.5 * math.sin(t * 4.2))
    r = max(4, int(cw * 0.030))
    dx, dy = int(cw * 0.50), int(ch * 0.20)
    d.ellipse([dx - r, dy - r, dx + r, dy + r], fill=(216, 54, 48, int(255 * pulse)))
    d.text((cw * 0.50, ch * 0.33), "999", font=mono(max(16, int(ch * 0.155)), True),
           fill=(236, 244, 250, 255), anchor="mm")
    d.text((cw * 0.50, ch * 0.465), "INCOMING CALL", font=mono(max(11, int(ch * 0.048)), True),
           fill=(152, 210, 232, 255), anchor="mm")
    d.text((cw * 0.50, ch * 0.545), "LINE 02 · SILENT", font=mono(max(9, int(ch * 0.034))),
           fill=(104, 146, 166, 255), anchor="mm")
    d.text((cw * 0.50, ch * 0.615), "02:52:10", font=mono(max(9, int(ch * 0.034))),
           fill=(104, 146, 166, 255), anchor="mm")
    d.line([int(cw * 0.16), int(ch * 0.675), int(cw * 0.84), int(ch * 0.675)],
           fill=(52, 92, 108, 120), width=2)
    if full:
        bw = shaped("আপনার লাইনে…", max(11, int(ch * 0.052)), 600, (232, 240, 246))
        lay.alpha_composite(bw, (int((cw - bw.width) / 2), int(ch * 0.80) - bw.height // 2))
    else:
        for i in range(3):
            rr = max(2, int(cw * 0.012))
            dx2 = int(cw * (0.44 + 0.06 * i))
            d.ellipse([dx2 - rr, int(ch * 0.80) - rr, dx2 + rr, int(ch * 0.80) + rr],
                      fill=(120, 158, 176, 200))
    lay = lay.rotate(tilt, resample=Image.BICUBIC, expand=True)
    lay.putalpha(lay.split()[3].point(lambda v: int(v * a)))
    im.alpha_composite(lay, (int(mx - lay.width / 2), int(my - lay.height / 2)))


def file_fields(im, alpha=1.0):
    """The three facts the caption is about, typed into the case file's own NAME row."""
    x0, y0, x1, y1 = int(0.115 * W), int(0.468 * H), int(0.640 * W), int(0.522 * H)
    box = Image.new("RGBA", (x1 - x0, y1 - y0), (232, 222, 190, int(226 * alpha)))
    im.alpha_composite(box, (x0, y0))
    d = ImageDraw.Draw(im)
    d.line([(x0, y1), (x1, y1)], fill=(96, 82, 58, 200), width=2)
    img = shaped("তিশা রহমান · বয়স ১৪ · নিখোঁজ", 36, 700, (58, 44, 30)).copy()
    img.putalpha(img.split()[3].point(lambda v: int(v * max(0.0, min(1.0, alpha)))))
    im.alpha_composite(img, (int((x0 + x1) / 2 - img.width / 2),
                             int((y0 + y1) / 2 - img.height / 2)))


def red_note(im, alpha=1.0, size=46):
    """Habib's hand, in red, on the appointment letter."""
    lines = ("ছেলেটাকে কাছে রাখো", "ও-ই একমাত্র চাবি")
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    col = (196, 46, 44, int(238 * alpha))
    for i, t in enumerate(lines):
        img = shaped(t, size, 500, (255, 255, 255))
        img = img.rotate(-2.2 + i * 0.6, resample=Image.BICUBIC, expand=True)
        a = img.split()[3].point(lambda v: int(v * alpha))
        tint = Image.new("RGBA", img.size, col)
        tint.putalpha(a)
        lay.alpha_composite(tint, (int(0.225 * W) + i * 10, int(0.455 * H) + i * int(size * 1.55)))
    im.alpha_composite(lay)


def ext_label(im, spec, u, alpha=1.0):
    """EXT-09, on the one row the router should not have.

    Placed through p2s, so it rides the camera with the row it is accusing instead of hanging
    in frame space.
    """
    a = max(0.0, min(1.0, alpha))
    if a <= 0.01:
        return
    x0, y = p2s(spec, u, 0.19, 0.490)
    x1, _ = p2s(spec, u, 0.85, 0.490)
    k = pscale(spec, u)
    h = max(14, int(0.026 * H * k))
    lay = Image.new("RGBA", (max(2, int(x1 - x0)), h), (150, 22, 22, int(226 * a)))
    im.alpha_composite(lay, (int(x0), int(y - h / 2)))
    tag = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ui_text(tag, ((x0 + x1) / 2, y - 1), "EXT-09 · NOT REGISTERED",
            size=max(18, int(27 * k)), color=(255, 232, 228), anchor="mm", bold=True)
    tag.putalpha(tag.split()[3].point(lambda v: int(v * a)))
    im.alpha_composite(tag)


def engrave(im, t_local, amt=1.0, spec=None, u=0.5):
    """The name inside the bracelet, sitting on the band and turning with the camera."""
    img = shaped("তিশা", 64, 700, (246, 250, 253)).convert("RGBA")
    a = img.split()[3].point(lambda v: int(v * min(1.0, amt)))
    img.putalpha(a)
    k = (pscale(spec, u) / 2.1) if spec else 1.0
    w = int(max(96, min(168, 140 * k)))
    img = img.resize((w, max(16, int(img.height * k))), Image.LANCZOS)
    img = img.rotate(-9.0, resample=Image.BICUBIC, expand=True)
    x, y = p2s(spec, u, 0.376, 0.552) if spec else (0.44 * W, 0.60 * H)
    px, py = int(x - img.width / 2), int(y - img.height / 2)
    shade = img.copy()
    shade.putalpha(img.split()[3].point(lambda v: int(v * 0.55)))
    im.alpha_composite(shade, (px + 2, py + 3))
    im.alpha_composite(img, (px, py))


# --------------------------------------------------------------------------- grade
_VIG = None


def vig():
    """The fall-off at the edges, worked out once instead of two million times a frame."""
    global _VIG
    if _VIG is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
        _VIG = (1.0 - 0.30 * np.clip(r - 0.46, 0, 2))[..., None]
    return _VIG


def cine(im, t, grain=1.0, lift=0.0):
    """Warm print: toasted blacks, a little contrast, and a breath of film grain."""
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    lum = (a * np.array([0.299, 0.587, 0.114], np.float32)).sum(2, keepdims=True)
    shadow = np.clip(1.0 - lum * 2.1, 0, 1)
    a = a * 0.95 + 0.05 * np.array([0.115, 0.082, 0.058], np.float32)
    a[..., 0] += 0.030 * shadow[..., 0]
    a[..., 2] -= 0.014 * shadow[..., 0]
    a = (a - 0.5) * 1.09 + 0.5
    if lift:
        a = a * (1 - lift) + lift * np.array([0.16, 0.12, 0.09], np.float32)
    rng = np.random.default_rng(int(t * 30) + 11)
    a += rng.standard_normal((H, W, 1), dtype=np.float32) * (0.013 * grain)
    a *= vig()
    return Image.fromarray(np.clip(a * 255.0, 0, 255).astype(np.uint8), "RGB")


# --------------------------------------------------------------------------- captions
_caps = {}
_TEXT = {b["id"]: b["text"] for b in L.BEATS}


def cap_plan(beat):
    """Split a beat's text into caption chunks with their share of the spoken time."""
    key = beat["id"]
    if key in _caps:
        return _caps[key]
    text = beat.get("text") or _TEXT.get(key, "")
    parts = [p.strip() for p in text.replace("…", "…|").split("|")]
    chunks, cur = [], ""
    for p in parts:
        for s in [x for x in p.split("।") if x.strip()]:
            s = s.strip() + "।"
            if len(cur) + len(s) > 58 and cur:
                chunks.append(cur)
                cur = s
            else:
                cur = (cur + " " + s).strip()
    if cur:
        chunks.append(cur)
    total = sum(len(c) for c in chunks) or 1
    out, acc = [], 0.0
    for c in chunks:
        span = len(c) / total
        out.append((acc, acc + span, c))
        acc += span
    _caps[key] = out
    return out


def caption_for(beat, t):
    if not beat:
        return ""
    u = (t - beat["at"]) / max(0.2, beat["dur"])
    for a, b, text in cap_plan(beat):
        if a <= u <= b:
            return text
    return cap_plan(beat)[-1][2] if cap_plan(beat) else ""


# --------------------------------------------------------------------------- the frame
def beat_at(t, beats):
    i = bisect.bisect_right([b["at"] for b in beats], t) - 1
    return beats[i] if i >= 0 else beats[0]


def frame_at(t, tl):
    shots = tl["shots"]
    i = min(len(shots) - 1, max(0, bisect.bisect_right([s["t0"] for s in shots], t) - 1))
    sh = shots[i]
    sid = sh["id"]
    spec = SHOTS[sid]
    u = min(1.0, max(0.0, (t - sh["t0"]) / max(0.4, sh["t1"] - sh["t0"])))
    beat = beat_at(t, tl["beats"])

    im = to_rgba(view(spec, u))
    fg = None
    if spec.get("fg"):
        band = spec["fg"]
        fg = im.crop((0, int(H * (1.0 - band)), W, H))

    if spec.get("trace"):
        trace_pin(im, t, solved=min(1.0, u * 1.5))

    if spec.get("screen"):
        screen_ui(im, spec["screen"], t, rect=(0.16, 0.44, 0.90, 0.52), size=26)

    if spec.get("wave"):
        mode = spec["wave"]
        spikes = [(t - sh["t0"] - k, 0.55, 0.10) for k in KNOCKS.get(sid, [])]
        live = 0.5 if mode == "hook" else (0.15 if mode == "morse" else 0.05)
        if mode == "morse":
            # the wall clock, recorded off the line: a tick every 0.45 s, and every tenth one
            # missing — the thing Rakib keeps hearing through the wall
            beat_t = t - sh["t0"]
            for k in range(0, 40):
                if k % 10 == 9:
                    continue
                spikes.append((beat_t - k * 0.45, 0.8, 0.06))
        waveform(im, t, spikes=spikes, live=live)
        screen_ui(im, ["LINE 02 · RECORDING · 02:47:12"], t)

    lights = shot_lights(sid, spec)
    for pi, p in enumerate(spec.get("people", [])):
        sp = p["sp"]
        heads = HEAD_ANCHORS.get(sp)
        lt = lights[pi]
        bl = 0.0
        mo = (0, 0.0)
        if p.get("blink") == "head" and heads:
            bl = blink_at(t, seed=p.get("x", 0.5), every=4.6)
        if p.get("mouth") and heads:
            soft = 0.62 if p["mouth"] == "whisper" else 1.0
            owner = "habib" if sp.startswith("habib") else "rakib"
            mo = mouth_at(beat, t, soft) if beat.get("who") == owner else (0, 0.0)
        put(im, sp, p["x"], feet=p.get("feet"), head=p.get("head"), h=p["h"],
            expo=p.get("expo", lt["expo"]), tint=p.get("tint", lt["tint"]),
            lift=p.get("lift", lt["lift"]), rim=p.get("rim", lt["rim"]),
            rim_amt=p.get("rim_amt", lt["rim_amt"]), shadow=p.get("shadow", lt["shadow"]),
            flip=p.get("flip", False), blink=bl, mouth=mo, anchors=heads,
            shadow_dir=p.get("shadow_dir", lt["shadow_dir"]),
            soft=p.get("soft", max(0.0, (0.66 - p["h"]) * 2.0)),
            haze=p.get("haze", lt["haze"]),
            haze_amt=p.get("haze_amt", max(0.0, min(0.16, (0.90 - p["h"]) * 0.22))))

    if fg is not None:
        mask = Image.new("L", fg.size, 255)
        ramp = int(fg.height * 0.45)
        dm = ImageDraw.Draw(mask)
        for i in range(ramp):
            dm.line([(0, i), (W, i)], fill=int(255 * (i / ramp) ** 1.4))
        im.paste(fg, (0, H - fg.height), mask)

    if spec.get("morse"):
        morse_marks(im, t, sh["t0"] + 0.35, letters="HABIB", spec=spec, u=u, gap=0.55)

    if spec.get("phone"):
        phone_ui(im, t, spec, u, full=spec.get("phone_full"))

    if spec.get("filefields"):
        file_fields(im, alpha=min(1.0, u * 4.0))
    if spec.get("rednote"):
        red_note(im, alpha=min(1.0, u * 2.6))
    if spec.get("ext"):
        ext_label(im, spec, u, alpha=min(1.0, max(0.0, (u - 0.35) * 4.0)))

    if spec.get("engrave"):
        engrave(im, t, amt=min(1.0, u * 2.2), spec=spec, u=u)

    hud(im, t, clock=time_at(t, tl), label=spec.get("hud", "INCOMING CALL"))

    if spec.get("cap"):
        caption(im, caption_for(beat, t), y=0.845)

    out = cine(im, t)

    # the last frames of the film: the card
    if t >= tl["card_at"]:
        out = Image.new("RGBA", (W, H), (5, 7, 9, 255))
        k = min(1.0, (t - tl["card_at"]) / 0.8)
        card_text(out, tl["end_card"]["title"], tl["end_card"]["sub"], alpha=k, size=58,
                  sub_size=30)
        out = out.convert("RGB")
    return out


TIME_BASE = 2 * 60 + 52        # part 3 starts at 02:52 — the same minute, again


def time_at(t, tl):
    secs = TIME_BASE * 60 + int(t)
    return "%02d:%02d" % (secs // 3600 % 24, secs // 60 % 60)


# --------------------------------------------------------------------------- render
def render(tl, out_path, crf=21, stills=None):
    import imageio_ffmpeg
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    total = tl["total"]
    frames = int(round(total * FPS))
    if stills:
        os.makedirs(BUILD, exist_ok=True)
        for s in stills:
            im = frame_at(float(s), tl)
            p = os.path.join(BUILD, "still-%05.1f.png" % float(s))
            im.save(p)
            print("  wrote", p)
        return
    cmd = [ff, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "%dx%d" % (W, H),
           "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "medium",
           "-crf", str(crf), "-pix_fmt", "yuv420p", out_path]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(frames):
        proc.stdin.write(frame_at(i / FPS, tl).tobytes())
        if i % 120 == 0:
            print("  %5d / %d frames (%.1f s)" % (i, frames, i / FPS), flush=True)
    proc.stdin.close()
    proc.wait()
    print("wrote %s  (%.2f s, %d frames)" % (out_path, total, frames))


HEAD_ANCHORS = {
    # every box below was measured off the sprite: the sclera pair, then the mouth line under it
    "tia": dict(eyes=[(0.383, 0.205, 0.486, 0.252), (0.585, 0.205, 0.688, 0.252)],
                mouth=(0.452, 0.268, 0.628, 0.306)),
    "rafi": dict(eyes=[(0.445, 0.115, 0.542, 0.160), (0.610, 0.105, 0.692, 0.150)],
                 mouth=(0.578, 0.170, 0.654, 0.192)),
    "sajib": dict(eyes=[(0.285, 0.152, 0.410, 0.188), (0.475, 0.149, 0.592, 0.185)],
                  mouth=(0.358, 0.213, 0.490, 0.233)),
    "tuku": dict(eyes=[(0.331, 0.180, 0.445, 0.219), (0.585, 0.180, 0.697, 0.219)],
                 mouth=(0.415, 0.245, 0.610, 0.286)),
    "natyada": dict(eyes=[(0.372, 0.103, 0.455, 0.132), (0.501, 0.099, 0.591, 0.128)],
                    mouth=(0.445, 0.152, 0.555, 0.170)),
}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--crf", type=int, default=21)
    ap.add_argument("--stills", default="")
    ap.add_argument("--out", default=os.path.join(BUILD, "video.mp4"))
    a = ap.parse_args()
    tl = json.load(open(os.path.join(BUILD, "timeline.json")))
    render(tl, a.out, crf=a.crf,
           stills=[float(x) for x in a.stills.split(",") if x.strip()] if a.stills else None)
