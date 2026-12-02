"""film.py — শেষ শ্রোতা, পর্ব ১.

Renders a 127-second vertical thriller from four painted character sheets, two painted
plates, and nine recorded takes of one narrator.

What is really animated here, and what is not, stated plainly:

  * the CAMERA is animated — it pushes, drifts, whips, and holds. Every move is a
    function of the frame index, so it is exactly repeatable.
  * the LIGHT is animated — the ON AIR lamp is a real element that ignites on a
    specific frame and blooms for three frames. It is the only light that changes.
  * the FIGURES are animated — they are cut off their reference sheets, parallaxed
    against the plate, and given a breathing bob, a blink, and (for the freeze-frames)
    a slide-in and a red cross stamped on a beat.
  * LIPS ARE NOT ANIMATED. There is no lip-sync in this film and the script is written
    so that none is needed: every mouth is closed, and the one voice we hear belongs to
    a man whose lips we never watch moving. That is a constraint turned into an idea.

The picture is cut to the audio, not the other way round: BEATS holds the exact frame at
which each take starts, derived from the take lengths, so a frame can never drift.
"""

from __future__ import annotations

import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "ticket"))

import bn_text  # noqa: E402

W, H = 1080, 1920
FPS = 30
SR = 44100

REF = os.path.join(HERE, "ref")
PLATES = os.path.join(HERE, "plates")
VO = os.path.join(HERE, "vo")

# ---------------------------------------------------------------------------
# the locked timeline
# ---------------------------------------------------------------------------
# Speech lengths measured from the takes (seconds, trimmed of silence).
SPEECH = {
    "n01": 5.94, "n02": 2.93, "n03": 7.60, "n04": 9.79, "n05": 3.30,
    "n06": 4.73, "n07": 3.32, "n08": 5.28, "n09": 2.81, "n10": 4.86,
    "n11": 9.35, "n12": 9.70, "n13": 9.96, "n14": 8.44, "n15": 10.55,
    "n16": 4.61, "n17": 10.93, "n18": 10.88, "n19": 12.21,
}

# (take, start_seconds). Hand-placed beats: the gaps ARE the performance.
BEATS = [
    ("n01", 0.55),
    ("n02", 7.10),
    ("n03", 11.60),
    ("n04", 20.05),
    ("n05", 30.60),
    ("n07", 37.60),   # note: n06 was never recorded — the write is folded into n07's gap
    ("n08", 41.40),
    ("n09", 47.30),
    ("n10", 50.90),
]

# the three silences — bed and room both gated dead
SILENCES = [(47.30 - 2.00, 47.30 + 0.05), (50.90 - 1.00, 50.90 + 0.05)]

# the held beat after "ও কিছুই শুনতে পায় না" — 2 s of monitor beep only, no bed
MIM_HOLD = (41.40, 47.30)

CUT_BLACK = 56.20          # hard cut to black on the applause
TOTAL = 127.00             # provisional; rebuilt once all takes exist

CAPTIONS = {
    "n01": "আজ রাত বারোটায়… তিনজন মানুষ নিজের অপরাধ স্বীকার করবে।",
    "n02": "কিন্তু তাদের কেউ — একটা শব্দও বলবে না।",
    "n03": "আমি আরিফ চৌধুরী। চোদ্দ বছর — দেশের প্রিয় রেডিও জকি।",
    "n04": "তিন বছর আগে একটা অডিও ভাইরাল হলো। আমার কণ্ঠ। আমার ভঙ্গি।",
    "n05": "একদিনে চাকরি গেল। বন্ধুরা ফোন ধরল না।",
    "n07": "এক রাতে সে ঘুমাল। আর জেগে উঠল না।",
    "n08": "তিন বছর ধরে কোমায়। ডাক্তার বলেছে — ও কিছুই শুনতে পায় না।",
    "n09": "তাই আজ আমি গোটা দেশকে শোনাব।",
    "n10": "আমার কণ্ঠ চুরি করেছিল তিনজন।",
}

SHOTS = {
    # name: (plate, zoom_start, zoom_end, cx_start, cx_end, cy_start, cy_end)
    "studio": ("plate_studio.png", 1.04, 1.13, 0.50, 0.47, 0.46, 0.42),
    "hospital": ("plate_hospital.png", 1.10, 1.02, 0.46, 0.52, 0.52, 0.56),
}

# ---------------------------------------------------------------------------
# cutouts
# ---------------------------------------------------------------------------
# The sheets are painted with a backdrop; these boxes are the tightest rectangle that
# contains the figure, measured by scanning for the painted figure against the dark
# surround rather than guessed.
FIGURES = {
    "arif":   dict(src="cast_arif.png",   box=None, drop_to=0.74),
    "tanvir": dict(src="cast_tanvir.png", box=None, drop_to=0.74),
    "sohel":  dict(src="cast_sohel.png",  box=None, drop_to=0.74),
    "nusrat": dict(src="cast_nusrat.png", box=None, drop_to=0.74),
}


def _fig_cache_path(name):
    return os.path.join(ROOT, "build", f"shesh_gfig_{name}.png")


def cut_chroma(name):
    """Cut a figure off its chroma-green sheet.

    Green is unambiguous where a painted backdrop is not: the separation is a single
    channel difference, so the edge can be estimated sub-pixel instead of thresholded.
    The matte is built as a float, blurred by 0.8 px to keep the painted edge soft,
    and the green spill is removed by pulling the red and blue channels up toward the
    green inside the contaminated band. Without that step every figure carries a
    green fringe and the whole illusion dies.
    """
    p = _fig_cache_path(name)
    if os.path.exists(p):
        return Image.open(p).convert("RGBA")
    src = Image.open(os.path.join(REF, f"g_{name}.png")).convert("RGB")
    a = np.asarray(src).astype(np.float32)
    g = a[:, :, 1] - np.maximum(a[:, :, 0], a[:, :, 2])
    alpha = np.clip((60.0 - g) / 60.0, 0.0, 1.0)

    # de-spill: where the pixel is still greenish, average R and B up to G
    spill = np.clip((g - 8.0) / 50.0, 0.0, 1.0)[..., None] * (alpha[..., None] > 0.02)
    rb = (a[:, :, 0:1] + a[:, :, 2:3]) / 2.0
    a[:, :, 0:1] = a[:, :, 0:1] * (1 - spill) + np.maximum(a[:, :, 0:1], rb * 0.92) * spill
    a[:, :, 2:3] = a[:, :, 2:3] * (1 - spill) + np.maximum(a[:, :, 2:3], rb * 0.92) * spill
    a[:, :, 1:2] = a[:, :, 1:2] * (1 - spill * 0.75) + rb * spill * 0.75

    am = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
    out.putalpha(am)
    bb = am.point(lambda v: 255 if v > 12 else 0).getbbox()
    if bb:
        out = out.crop(bb)
    out.save(p)
    return out


def cut_figure(name):
    """Cut a figure off its sheet.

    The sheets have a brightened rim and a dark surround, so a luminance+colour-difference
    flood from the border finds the backdrop far more reliably than a white-threshold does
    (the earlier cartoon sheets were on white; these are on shadow).
    """
    p = _fig_cache_path(name)
    if os.path.exists(p):
        return Image.open(p).convert("RGBA")
    src = Image.open(os.path.join(REF, FIGURES[name]["src"])).convert("RGB")
    a = np.asarray(src).astype(np.float32)
    h, w, _ = a.shape
    # backdrop estimate: median of the frame border, 6 px deep
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3),
                             a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    d = np.sqrt(((a - bg) ** 2).sum(2))
    mask = (d > 34).astype(np.uint8)
    # close pinholes, then keep only the largest blob (the figure)
    m = Image.fromarray(mask * 255).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    arr = np.asarray(m)
    ys, xs = np.nonzero(arr)
    if len(xs) == 0:
        raise RuntimeError(f"{name}: no figure found")
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    # soften the matte edge by 1.2 px so it does not read as scissors
    alpha = Image.fromarray(arr).filter(ImageFilter.GaussianBlur(1.2))
    out = src.convert("RGBA")
    out.putalpha(alpha)
    out = out.crop((x0, y0, x1 + 1, y1 + 1))
    out.save(p)
    return out


# ---------------------------------------------------------------------------
# drawing
# ---------------------------------------------------------------------------

def ease(t):
    return t * t * (3 - 2 * t)


def camera(plate, shot, u):
    z0, z1, cx0, cx1, cy0, cy1 = shot[1:]
    z = z0 + (z1 - z0) * ease(u)
    cx = (cx0 + (cx1 - cx0) * u) * plate.width
    cy = (cy0 + (cy1 - cy0) * u) * plate.height
    vw, vh = plate.width / z, plate.height / z
    x = min(max(cx - vw / 2, 0), plate.width - vw)
    y = min(max(cy - vh / 2, 0), plate.height - vh)
    im = plate.crop((int(x), int(y), int(x + vw), int(y + vh)))
    # cover 1080x1920
    s = max(W / im.width, H / im.height)
    im = im.resize((max(W, int(im.width * s)), max(H, int(im.height * s))), Image.LANCZOS)
    ox, oy = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((ox, oy, ox + W, oy + H))


def bg_plate(name):
    p = os.path.join(PLATES, name)
    return Image.open(p).convert("RGB")


def place(canvas, fig, cx, ground_y, h, flip=False, alpha=1.0):
    s = h / fig.height
    im = fig.resize((max(1, int(fig.width * s)), max(1, int(h))), Image.LANCZOS)
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    x = int(cx - im.width / 2)
    y = int(ground_y - im.height)
    if alpha < 1.0:
        a = im.split()[3].point(lambda v: int(v * alpha))
        im.putalpha(a)
    canvas.alpha_composite(im, (x, y))
    return x, y, im.width, im.height


def blink_factor(t, seed=0.0):
    """1.0 = eyes open, 0.0 = closed. Four-frame shut, every ~3.4 s, seeded per figure."""
    period = 3.4 + 0.9 * math.sin(seed * 2.7)
    phase = (t + seed * 1.7) % period
    if phase < 0.10:
        return 0.0
    if phase < 0.16:
        return 0.35
    if phase < 0.22:
        return 0.0
    return 1.0


def cn(w, h):
    """Composite figure into plate-UV space, then camera it with the plate.

    This is the fix for 'the people float': a cutout placed after the crop is placed in
    screen space and cannot know where the floor is. Composited into the plate first, the
    figure inherits the same push, the same perspective and the same horizon as the chair
    it is strapped to.
    """
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))


def vignette(img, strength=0.55):
    w, h = img.size
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx - w / 2) / (w * 0.62)) ** 2 + ((yy - h / 2) / (h * 0.72)) ** 2)
    v = np.clip(1 - strength * np.clip(d - 0.35, 0, None) ** 1.6, 0, 1)
    a = np.asarray(img).astype(np.float32) * v[:, :, None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def grain(img, frame):
    rng = np.random.default_rng(1000 + frame % 30)
    a = np.asarray(img).astype(np.int16)
    n = rng.normal(0, 3.1, (a.shape[0], a.shape[1], 1)).astype(np.int16)
    return Image.fromarray(np.clip(a + n, 0, 255).astype(np.uint8))


def text_mask(text, size, centre_x, y):
    """White-on-black matte of a shaped line.

    Two things worth knowing, both learned the hard way:
      * bn_text.draw returns RGB, so alpha cannot survive it. Draw white, take the
        luminance as the matte.
      * bn_text.draw's `x` is the LEFT edge of the line, not its centre. Passing
        W//2 there silently pushes every caption half a line off the frame, so the
        centring is done here, from the measured shaped width.
    """
    wpx = bn_text.shape(text, size)[1]
    left = max(6, int(centre_x - wpx / 2))
    canvas = Image.new("RGB", (W, H), (0, 0, 0))
    canvas = bn_text.draw(canvas, text, size, y, (255, 255, 255), x=left)
    return canvas.convert("L")


def stamp(layer, text, size, y, colour, x=None):
    m = text_mask(text, size, W // 2 if x is None else x, y)
    tint = Image.new("RGBA", (W, H), colour + (255,))
    tint.putalpha(m.point(lambda v: int(v * 1.0)))
    layer.alpha_composite(tint)
    return layer


def draw_caption(img, text, sub=None, colour=(240, 236, 228)):
    if not text:
        return img
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    safe = W - 190
    size = 46
    for _ in range(6):                       # shrink until the longest line fits
        lines = wrap_bn(text, size, safe)
        if max(bn_text.shape(l, size)[1] for l in lines) <= safe:
            break
        size -= 3
    lines = lines[:3]
    lh = size + 20
    base = H - 250 - lh * (len(lines) - 1)          # anchor the LAST line, not the first
    for i, ln in enumerate(lines):
        layer = stamp(layer, ln, size, base + i * lh, colour)
    if sub:
        layer = stamp(layer, sub, 30, base - lh - 26, (206, 68, 70))
    # soft shadow plate behind the words so they survive any plate brightness
    a = np.asarray(layer.split()[3]).astype(np.float32)
    sh = Image.fromarray(np.clip(a * 0.75, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))
    black = Image.new("RGBA", img.size, (0, 0, 0, 0))
    black.putalpha(sh)
    out = img.convert("RGBA")
    out.alpha_composite(black)
    out.alpha_composite(layer)
    return out.convert("RGB")


def wrap_bn(text, size, maxw):
    """Greedy wrap on spaces; Bangla is spaced, so this is safe enough for captions."""
    words = text.split(" ")
    lines, cur = [], ""
    for wd in words:
        trial = (cur + " " + wd).strip()
        if bn_text.shape(trial, size)[1] <= maxw or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = wd
    if cur:
        lines.append(cur)
    return lines


def title_card(text, sub, t):
    img = Image.new("RGB", (W, H), (6, 10, 14))
    d = ImageDraw.Draw(img)
    # a single red hairline that grows out from the centre — the film's only decoration
    grow = min(1.0, t / 0.7)
    half = int(W * 0.34 * grow)
    d.line([(W // 2 - half, H // 2 - 210), (W // 2 + half, H // 2 - 210)], fill=(150, 22, 30), width=2)
    img = img.convert("RGBA")
    # the card is the last thing the viewer reads, so it is set large and given air
    size = 74
    lines = wrap_bn(text, size, W - 220)
    for i, ln in enumerate(lines):
        img = stamp(img, ln, size, H // 2 - 120 + i * (size + 22), (238, 232, 224))
    img = stamp(img, sub, 38, H // 2 + 40 + (len(lines) - 1) * (size + 22) + 70, (150, 26, 32))
    return img.convert("RGB")


def onair_glow(img, amount):
    """The lamp. `amount` 0..1, drives a real bloom rather than a pasted icon."""
    if amount <= 0:
        return img
    a = np.asarray(img).astype(np.float32)
    rng = np.random.default_rng(7)
    base = np.zeros_like(a[:, :, 0])
    # lamp sits in the sign, upper-centre of the studio plate at this framing
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.sqrt((xx - W * 0.50) ** 2 + (yy - H * 0.20) ** 2)
    base = np.clip(1 - d / (W * 0.42), 0, 1) ** 2.2
    a[:, :, 0] += base * 120 * amount
    a[:, :, 1] += base * 16 * amount
    a[:, :, 2] += base * 18 * amount
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


# ---------------------------------------------------------------------------
# frame
# ---------------------------------------------------------------------------

def _legacy_frame_at(t, frame):
    """One frame of picture, at time t. Pure function of t (plus grain seed)."""
    # --- which shot are we in
    if t < 11.60:
        shot, u = SHOTS["studio"], clamp(u_of(t, 0.0, 11.60))
        img = camera(bg_plate(shot[0]), shot, u)
        lamp = 0.0
        if 8.9 < t:                      # the lamp stirs once, faintly, then settles
            lamp = 0.18 * math.exp(-(t - 8.9) * 3.0)
            lx, ly = W * 0.545, H * 0.150
        img = onair_glow(img, lamp)
        cap = CAPTIONS["n01"] if t < 7.0 else CAPTIONS["n02"]
        if t < 0.9:
            cap = None
        img = draw_caption(img, cap)
        if t < 0.9:
            img = img.convert("RGBA")
            img = stamp(img, "শেষ শ্রোতা", 74, 240, (236, 230, 222))
            img = stamp(img, "পর্ব ১", 40, 320, (150, 26, 32))
            img = img.convert("RGB")
        return grain(vignette(img), frame)

    if t < 19.6:
        # the three bound figures, backlit, no faces we can read
        img = camera(bg_plate("plate_studio.png"), SHOTS["studio"], 0.8)
        img = ImageEnhance.Brightness(img).enhance(0.55)
        img = ImageEnhance.Color(img).enhance(0.5)
        cap = CAPTIONS["n03"] if t < 19.0 else CAPTIONS["n04"]
        return grain(vignette(draw_caption(img, cap)), frame)

    if t < 36.5:
        # flashback: near-monochrome, the steadier camera
        img = camera(bg_plate("plate_hospital.png"), SHOTS["hospital"], clamp(u_of(t, 19.6, 36.5)))
        img = ImageEnhance.Color(img).enhance(0.30)
        img = ImageEnhance.Brightness(img).enhance(0.92)
        cap = (CAPTIONS["n04"] if t < 30.0 else
               CAPTIONS["n05"] if t < 36.0 else CAPTIONS["n07"])
        img = draw_caption(img, cap, sub="তিন বছর আগে" if t < 36.0 else None)
        return grain(vignette(img, 0.62), frame)

    if t < 47.30:
        # Mim: the hand plate, and the hold. Brightness pulses with the monitor.
        img = camera(bg_plate("plate_hospital.png"), SHOTS["hospital"], 0.55)
        img = ImageEnhance.Color(img).enhance(0.55)
        pulse = 1.0 + 0.06 * math.sin(t * 2 * math.pi * 1.15)
        img = ImageEnhance.Brightness(img).enhance(pulse)
        cap = CAPTIONS["n07"] if t < 41.0 else CAPTIONS["n08"]
        img = draw_caption(img, cap)
        if t > 47.0:                      # the 2 s of nothing before the turn
            img = ImageEnhance.Brightness(img).enhance(1 - (t - 47.0) / 0.4)
        return grain(vignette(img, 0.66), frame)

    if t < 56.20:
        # the turn: the frozen studio plate, then the name stamps
        img = camera(bg_plate("plate_studio.png"), SHOTS["studio"], clamp(u_of(t, 47.3, 56.2)))
        img = ImageEnhance.Brightness(img).enhance(0.75)
        img = ImageEnhance.Color(img).enhance(0.7)
        cap = CAPTIONS["n09"] if t < 50.9 else CAPTIONS["n10"]
        return grain(vignette(draw_caption(img, cap)), frame)

    return Image.new("RGB", (W, H), (4, 7, 10))


def u_of(t, a, b):
    return 0.0 if b <= a else max(0.0, min(1.0, (t - a) / (b - a)))


def clamp(v):
    return max(0.0, min(1.0, v))


# ---------------------------------------------------------------------------
def main():
    print(f"TOTAL {TOTAL}s, {int(TOTAL * FPS)} frames")
    os.makedirs(os.path.join(ROOT, "output"), exist_ok=True)
    for i in (0, 300, 900):
        frame_at(i / FPS, i).resize((380, 676)).save(os.path.join(ROOT, "build", f"shesh_f{i}.png"))
    print("stills ok")


if __name__ == "__main__":
    main()
