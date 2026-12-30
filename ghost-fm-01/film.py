"""রাত দুইটার ঘোষণা — part 1/3. One studio, one caller, one radio that has no battery.

The plates are painted; the people are drawn by `rig.py` and held still except for the face. The
grade is cinema, not CCTV: teal shadows, one hard red source, film grain.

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
import rig

ART_MODE = False          # --art: the cast is the cel-shaded drawing, not the vector rig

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


# --------------------------------------------------------------------------- the looks
rig.LOOKS.update({
    "rj": dict(skin=(170, 122, 94), hair=(28, 26, 26), hair2=(56, 50, 48),
               top=(38, 86, 92), leg=(46, 48, 56), shoe=(30, 28, 28),
               scarf=None, lip=(122, 80, 78), body="man"),
    "mitu": dict(skin=(186, 134, 102), hair=(26, 22, 22), hair2=(52, 44, 42),
                 top=(48, 104, 78), leg=(38, 84, 66), shoe=(40, 34, 30),
                 scarf=(176, 66, 58), lip=(150, 86, 84), body="woman"),
    "nana": dict(skin=(168, 138, 116), hair=(196, 198, 194), hair2=(150, 152, 150),
                 top=(196, 198, 190), leg=(178, 180, 174), shoe=(60, 56, 52),
                 scarf=(206, 208, 200), lip=(140, 100, 98), body="woman"),
})

_plates = {}


def background(name, flip=False):
    key = (name, flip)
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
        _plates[key] = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
    return _plates[key]


def camera(shot, u):
    c0, c1 = shot["cam"]
    k = u * u * (3 - 2 * u)
    return (c0[0] + (c1[0] - c0[0]) * k,
            c0[1] + (c1[1] - c0[1]) * k,
            c0[2] + (c1[2] - c0[2]) * k)


def view(shot, u):
    plate = background(shot["bg"], shot.get("flip", False))
    pw, ph = plate.size
    cx, cy, z = camera(shot, min(u, 1.0))
    z = max(1.0, z)
    cw, ch = pw / z, ph / z
    x0 = min(max(cx * pw - cw / 2, 0), pw - cw)
    y0 = min(max(cy * ph - ch / 2, 0), ph - ch)
    im = plate.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.LANCZOS)
    return im, (x0, y0, W / cw, pw, ph)


STATIC = True
BODY_KEYS = ("lean", "crouch", "head", "headup", "la", "lb", "ra", "rb",
             "phone", "scarf", "sit", "ik0", "ik1", "hx0", "hy0", "hx1", "hy1")


def freeze(a):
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
    if "sx" not in a:
        return a
    cx, cy, z = cam0
    fh = a["sh"] / z
    return dict(a, fx=cx + (a["sx"] - 0.5) / z,
                fy=cy + (a["sface"] - 0.5) / z + 0.86 * fh, fh=fh)


def actor_screen(a, mapping):
    a = place(a, a.pop("_cam0"))
    x0, y0, k, pw, ph = mapping
    return dict(who=a["who"], view=a.get("view", "front"), flip=a.get("flip", False),
                seed=a.get("seed", 0.0), walk=a.get("walk"), noblink=a.get("noblink", False),
                x=(a["fx"] * pw - x0) * k,
                feet=(a["fy"] * ph - y0) * k,
                h=a["fh"] * ph * k,
                keys=a.get("keys", []))


def headphones(canvas, x, y, r):
    """A band over the crown and one cup at each ear — the only costume the rig can't draw."""
    lay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    col = (22, 24, 30, 255)
    band = (96, 102, 112, 255)
    cup = (36, 40, 48, 255)
    rim = (104, 110, 120, 255)
    # the band hugs the crown: the arc sits on the hair, not above it
    d.arc([x - r * 0.94, y - r * 1.02, x + r * 0.94, y + r * 0.70], 198, 342,
          fill=col, width=max(7, int(r * 0.34)))
    d.arc([x - r * 0.91, y - r * 0.99, x + r * 0.91, y + r * 0.67], 198, 342,
          fill=band, width=max(3, int(r * 0.14)))
    for sx in (-1, 1):
        cx = x + sx * r * 0.92
        d.ellipse([cx - r * 0.30, y + r * 0.04, cx + r * 0.30, y + r * 0.64], fill=col)
        d.ellipse([cx - r * 0.26, y + r * 0.07, cx + r * 0.26, y + r * 0.61], fill=cup)
        d.ellipse([cx - r * 0.17, y + r * 0.15, cx + r * 0.17, y + r * 0.53], fill=rim)
        d.ellipse([cx - r * 0.12, y + r * 0.20, cx + r * 0.12, y + r * 0.48], fill=cup)
    canvas.alpha_composite(lay)          # drawn onto the frame, in place


def foreground(im, plate, band, soft=90):
    """Put the plate's near edge (console, table) back over the actor's legs.

    The drawing is a standing figure. Standing *behind* a desk is the only reading that works in
    a plate where the desk is already painted, so the desk is composited a second time, on top.
    """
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


def draw_actors(im, shot, t_local):
    mapping = shot["_map"]
    for a in shot.get("actors", []):
        a = dict(a, _cam0=shot["cam"][0])
        want = a.pop("props", None)
        spec = actor_screen(freeze(a) if STATIC else a, mapping)
        spec["still"] = STATIC
        if ART_MODE and spec["who"] in cel_actors.ART:
            # the drawing is a standing figure: keep its head where the rig's head was, then
            # shrink it, so the frame cuts the body at the same place the old pose did
            hh = shot.get("art_k", 0.0) * H or spec["h"]
            head = shot.get("art_head", 0.0) * H
            feet = (head + hh) if shot.get("art_head") is not None else spec["feet"]
            cel_actors.paste(im, spec["who"], spec["x"], feet, hh)
            continue
        rig.draw(im, spec, t_local, ink_width=shot.get("ink", 1.0))
        if want == "headphones":
            # the rig's hair sits proud of the skull, so the set is drawn a size larger
            headphones(im, spec["x"], spec["feet"] - 0.866 * spec["h"], 0.090 * spec["h"])


# --------------------------------------------------------------------------- the grade
def cine(im, t, strength=1.0):
    """Teal in the shadows, a warm edge in the highlights, grain, vignette, no scanlines."""
    a = np.asarray(im.convert("RGB")).astype(np.float32) / 255.0
    lum = (a * np.array([0.299, 0.587, 0.114], dtype=np.float32)).sum(axis=2, keepdims=True)
    shadow = np.clip(1.0 - lum * 2.4, 0, 1)
    high = np.clip((lum - 0.45) * 2.0, 0, 1)
    a = a * (1.0 - 0.14) + 0.14 * np.array([0.06, 0.10, 0.12], dtype=np.float32)
    a[..., 2] += 0.050 * shadow[..., 0]
    a[..., 1] += 0.028 * shadow[..., 0]
    a[..., 0] += 0.035 * high[..., 0]
    a = (a - 0.5) * 1.06 + 0.5
    rng = np.random.default_rng(int(t * 24) + 3)
    a += rng.normal(0, 0.020 * strength, (H, W, 1))
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    a *= (1.0 - 0.42 * np.clip(r - 0.40, 0, 2))[..., None]
    return Image.fromarray(np.clip(a * 255.0, 0, 255).astype(np.uint8), "RGB")


def reception(im, t, amt=1.0):
    """A radio that is not quite tuned: torn lines and snow, in bands."""
    a = np.asarray(im.convert("RGB")).astype(np.float32).copy()
    rng = np.random.default_rng(int(t * 1000) % 99991)
    for _ in range(int(7 * amt)):
        y = int(rng.integers(0, H - 40))
        hh = int(rng.integers(3, 26))
        dx = int(rng.integers(-40, 40) * amt)
    # a rolling band, like a badly tuned carrier
        a[y:y + hh] = np.roll(a[y:y + hh], dx, axis=1)
    band = int((t * 90) % (H + 300)) - 150
    if 0 <= band < H:
        hh = min(120, H - band)
        a[band:band + hh] = a[band:band + hh] * 0.80 + 28
    a += rng.normal(0, 10 * amt, (H, W, 1))
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


def stamp_layer(onair, t_local):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    on = (int(t_local * 1.6) % 2 == 0)
    r = 15
    d.ellipse([54, 58, 54 + 2 * r, 58 + 2 * r],
              fill=(228, 46, 42, 255) if on else (120, 30, 28, 255))
    d.text((54 + 2 * r + 16, 48), "ON AIR", font=mono(38), fill=(238, 238, 232, 240))
    d.text((54, 108), "%s AM" % onair, font=mono(30), fill=(214, 208, 200, 220))
    d.text((54, H - 92), "103.3 FM", font=mono(26), fill=(186, 196, 194, 170))
    deva.draw_text(lay, (W - 54, H - 96), L.SHOW, 22, 500, (182, 192, 190), anchor="rm")
    return lay


def add_stamp(im, onair, t_local):
    out = im.convert("RGBA")
    out.alpha_composite(stamp_layer(onair, t_local))
    return out.convert("RGB")


def title_card(alpha):
    im = Image.new("RGB", (W, H), (5, 7, 9))
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    deva.draw_text(lay, (W // 2, 820), L.SHOW, 30, 500, (150, 166, 168))
    deva.draw_text(lay, (W // 2, 900), L.TITLE, 62, 700, (226, 232, 230))
    deva.draw_text(lay, (W // 2, 986), L.SUBTITLE, 28, 400, (168, 96, 90))
    lay.putalpha(lay.split()[3].point(lambda v: int(v * alpha)))
    im = im.convert("RGBA")
    im.alpha_composite(lay)
    return im.convert("RGB")


def end_card():
    im = Image.new("RGBA", (W, H), (5, 7, 9, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([26, 26, W - 26, H - 26], outline=(70, 24, 24, 255), width=3)
    d.ellipse([64, 72, 94, 102], fill=(228, 46, 42, 255))
    d.text((106, 62), "ON AIR", font=mono(34), fill=(232, 66, 58))
    d.text((64, 116), "02:00 AM  ·  FM 103.3", font=mono(26), fill=(150, 76, 70))
    deva.draw_text(im, (W // 2, 600), L.END_CARD, 54, 700, (240, 78, 66))
    deva.draw_text(im, (W // 2, 706), L.END_CARD2, 34, 500, (196, 206, 204))
    deva.draw_text(im, (W // 2, 830), L.TITLE, 52, 700, (226, 234, 232))
    deva.draw_text(im, (W // 2, 896), L.SUBTITLE + " · ৩ পার্টে", 26, 400, (140, 158, 158))
    deva.draw_text(im, (W // 2, 1180), "শুভ রাত্রি… আজ রাতের ঘোষণা।", 30, 500, (222, 92, 80))
    deva.draw_text(im, (W // 2, 1300), "যে রেডিওতে ব্যাটারি নেই,", 26, 400, (172, 184, 182))
    deva.draw_text(im, (W // 2, 1348), "সে রেডিও কার কণ্ঠে কথা বলে?", 26, 400, (172, 184, 182))
    deva.draw_text(im, (W // 2, 1580), "পরের পর্বের জন্য ফলো করুন", 24, 500, (200, 76, 66))
    return im


# --------------------------------------------------------------------------- the shots
ARMS = dict(ik1=0, la=8, ra=8)
STILL = dict(ik1=0, la=5, ra=5, headup=-4)


def A(who, sx, sface, sh, keys, **kw):
    d = dict(who=who, sx=sx, sface=sface, sh=sh, keys=keys)
    d.update(kw)
    return d


SHOTS = {
    # 1 · the hook
    "s01": dict(bg="studio-wide", cam=((0.50, 0.54, 1.02), (0.52, 0.50, 1.16))),
    "s02": dict(fg=0.46, fg_soft=200, art_k=0.62, art_head=0.36, bg="studio-wide", cam=((0.46, 0.46, 1.30), (0.46, 0.47, 1.40)),
                actors=[A("rj", 0.48, 0.28, 1.00, [
                    (0.0, dict(ARMS, head=2, eye=1.05, brow=0.5, mouth=0.2))],
                    seed=0.11, props="headphones")]),
    "s03": dict(bg="studio-mic", cam=((0.50, 0.50, 1.04), (0.48, 0.47, 1.22))),

    # 2 · the line opens
    "s04": dict(fg=0.46, fg_soft=200, art_k=0.74, art_head=0.26, bg="studio-wide", cam=((0.45, 0.42, 1.52), (0.44, 0.43, 1.62)),
                actors=[A("rj", 0.47, 0.30, 1.40, [
                    (0.0, dict(ARMS, head=-2, eye=1.05, brow=0.3, mouth=0.3))],
                    seed=0.11, props="headphones")]),
    "s05": dict(bg="console", cam=((0.50, 0.52, 1.02), (0.52, 0.50, 1.18))),

    # 3 · the radio with no battery
    "s06": dict(bg="village-room", cam=((0.50, 0.50, 1.02), (0.51, 0.52, 1.14)),
                actors=[A("mitu", 0.34, 0.42, 0.52, [
                    (0.0, dict(ARMS, ik1=1, hx1=48, hy1=-796, head=6, eye=1.05, brow=0.7,
                               mouth=0.15, phone=1))], seed=0.31)]),
    "s07": dict(bg="radio-dial", cam=((0.50, 0.50, 1.02), (0.53, 0.52, 1.20))),
    "s08": dict(bg="village-room", cam=((0.52, 0.52, 1.02), (0.50, 0.50, 1.14))),

    # 4 · the names
    "s09": dict(bg="radio-dial", cam=((0.46, 0.48, 1.22), (0.44, 0.47, 1.34))),
    "s10": dict(bg="clock", cam=((0.50, 0.46, 1.10), (0.52, 0.48, 1.24))),
    "s11": dict(bg="village-room", cam=((0.44, 0.48, 1.16), (0.46, 0.50, 1.26))),

    # 5 · nana's warning
    "s12": dict(bg="nana-bed", cam=((0.50, 0.54, 1.04), (0.50, 0.50, 1.18))),
    "s13": dict(bg="village-room", cam=((0.52, 0.46, 1.14), (0.52, 0.48, 1.24)),
                actors=[A("mitu", 0.44, 0.30, 0.98, [
                    (0.0, dict(ARMS, ik1=1, hx1=48, hy1=-796, head=-4, eye=1.0, brow=1.0,
                               mouth=0.2, phone=1))], seed=0.31)]),

    # 6 · the third night
    "s14": dict(bg="radio-dial", cam=((0.54, 0.52, 1.04), (0.52, 0.50, 1.26))),
    "s15": dict(bg="studio-wide", cam=((0.54, 0.60, 1.14), (0.56, 0.62, 1.30))),
    "s16": dict(bg="village-room", cam=((0.46, 0.52, 1.06), (0.46, 0.50, 1.18)),
                actors=[A("mitu", 0.46, 0.34, 1.20, [
                    (0.0, dict(ARMS, ik1=1, hx1=48, hy1=-796, head=4, eye=0.9, brow=1.15,
                               mouth=0.25, phone=1))], seed=0.31)]),

    # 7 · nana's last night
    "s17": dict(bg="nana-bed", cam=((0.46, 0.52, 1.12), (0.44, 0.50, 1.24))),
    "s18": dict(bg="village-room", cam=((0.50, 0.50, 1.24), (0.51, 0.52, 1.36)),
                actors=[A("mitu", 0.46, 0.32, 1.10, [
                    (0.0, dict(ARMS, ik1=1, hx1=48, hy1=-796, head=-8, eye=0.95, brow=0.9,
                               mouth=0.1, phone=1))], seed=0.31)]),
    "s19": dict(bg="clock", cam=((0.52, 0.52, 1.24), (0.53, 0.51, 1.40))),
    "s20": dict(bg="radio-dial", cam=((0.50, 0.50, 1.30), (0.48, 0.50, 1.44))),

    # 8 · the RJ asks
    "s21": dict(fg=0.46, fg_soft=200, art_k=0.84, art_head=0.20, bg="studio-wide", cam=((0.46, 0.40, 1.58), (0.45, 0.41, 1.70)),
                actors=[A("rj", 0.48, 0.30, 1.46, [
                    (0.0, dict(ARMS, head=-6, eye=1.1, brow=1.0, mouth=0.25))],
                    seed=0.11, props="headphones")]),
    # 9 · the confession
    "s23": dict(bg="village-room", cam=((0.54, 0.56, 1.30), (0.55, 0.54, 1.44)),
                actors=[A("mitu", 0.48, 0.34, 1.34, [
                    (0.0, dict(ARMS, ik1=1, hx1=48, hy1=-796, head=0, eye=0.9, brow=1.05,
                               mouth=0.18, phone=1))], seed=0.31)]),
    "s24": dict(fg=0.46, fg_soft=200, art_k=1.00, art_head=0.10, bg="studio-wide", cam=((0.44, 0.38, 1.74), (0.43, 0.39, 1.86)),
                actors=[A("rj", 0.50, 0.30, 1.58, [
                    (0.0, dict(ARMS, head=0, eye=1.15, brow=1.1, mouth=-0.2))],
                    seed=0.11, props="headphones")]),
    "s25": dict(bg="console", cam=((0.48, 0.50, 1.26), (0.46, 0.52, 1.42))),

    # 10 · the announcement
    "s26": dict(bg="studio-corner", cam=((0.50, 0.52, 1.04), (0.52, 0.50, 1.24))),
    "s27": dict(bg="radio-dial", cam=((0.50, 0.50, 1.14), (0.52, 0.48, 1.34)), rx=0.9),
}


def beat_at(t, beats):
    cur = beats[0]
    for b in beats:
        if t >= b["at"] - 0.25:
            cur = b
    return cur


def clock_ramp(t, beats, total):
    """01:58 at the cold open, 02:00 on the dot when the announcement lands."""
    first, last = beats[0], beats[-1]
    f = min(1.0, max(0.0, (t - first["at"]) / max(1.0, last["at"] - first["at"])))
    mins = 118.0 + 2.0 * f          # 01:58 → 02:00, minutes after midnight
    return "%02d:%02d" % (int(mins // 60) % 24, int(mins % 60))


def frame_at(t, tl):
    beats, shots = tl["beats"], tl["shots"]
    card_at, black_at = tl["card_at"], tl["black_at"]

    if t >= card_at:
        im = end_card().copy()
        a = min(1.0, (t - card_at) / 0.9)
        return Image.fromarray((np.asarray(im.convert("RGB")).astype(np.float32) * a)
                               .astype(np.uint8))
    if t >= black_at:
        return Image.new("RGB", (W, H), (3, 4, 5))

    b = beat_at(t, beats)
    onair = clock_ramp(t, beats, tl["total"])

    if t < shots[0]["t0"]:
        im = title_card(min(1.0, max(0.0, (t - 0.20) / 0.8)))
        im = cine(im, t)
        return add_stamp(im, onair, t - b["at"])

    i = max(0, bisect.bisect_right([s["t0"] for s in shots], t) - 1)
    s = shots[i]
    shot = SHOTS[s["id"]]
    dur = max(0.2, s["t1"] - s["t0"])
    u = min(1.0, (t - s["t0"]) / dur)

    im, mapping = view(shot, u)
    shot["_map"] = mapping
    plate = im
    im = im.convert("RGBA")
    draw_actors(im, shot, t - s["t0"])
    foreground(im, plate, shot.get("fg", 0.0), shot.get("fg_soft", 90))
    im = im.convert("RGB")
    im = cine(im, t)
    if shot.get("rx"):
        im = reception(im, t, shot["rx"])
    return add_stamp(im, onair, t - b["at"])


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
    ap.add_argument("--art", action="store_true", help="cel-shaded drawing cast instead of the rig")
    ap.add_argument("--out", default=os.path.join(BUILD, "video.mp4"))
    a = ap.parse_args()
    globals()["ART_MODE"] = a.art
    tl = json.load(open(os.path.join(BUILD, "timeline.json")))
    stills = [x for x in a.stills.split(",") if x.strip()] if a.stills else None
    render(tl, a.out, a.crf, stills)
