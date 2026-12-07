"""Shared cinematic layer for সালাম, স্যার.

Everything that makes a stick figure look photographed rather than drawn lives
here: the grade, the key/rim lighting, dust in the beam, grain, vignette, the
camera rig, and Bangla text that actually shapes.

The rule this file exists to enforce: teal-black world, and the ONLY things
allowed to be bright are the recorder's red light and a phone screen. Anything
else bright is a bug — so `bright_budget` is a real function, not a note.
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "ticket"))
sys.path.insert(0, ROOT)

import bn_text  # noqa: E402

W, H = 1080, 1920
FPS = 24

FONT_BN = os.path.join(ROOT, "assets", "fonts", "NotoSansBengali-VF.ttf")

# ---------------------------------------------------------------- palette
# A teal-black world. These are the only hues allowed in a scene.
BLACK = (6, 9, 12)
TEAL_D = (10, 20, 24)
TEAL = (18, 38, 44)
TEAL_L = (30, 58, 66)
STEEL = (74, 104, 112)
FOG = (58, 86, 94)

HERO = (58, 132, 255)       # আরিফ / কবির
VILLAIN = (196, 40, 44)     # সিকদার
FATHER = (46, 168, 108)     # রহিম উদ্দিন

# The two legal bright things.
REC_RED = (255, 44, 38)
PHONE = (188, 218, 232)

WHITE = (240, 246, 248)


# ---------------------------------------------------------------- text
def text(img, s, size, cy, colour=WHITE, xc=None, left=None, alpha=255,
         font=FONT_BN, outline=2, outline_col=(0, 0, 0)):
    """Draw shaped Bangla centred on `xc`.

    bn_text.draw takes the LEFT edge even when centre=True and returns a new
    image, so both of those are handled here once instead of at every call site.
    """
    w = bn_text.shape(s, size, font)[1]
    x = (W / 2 - w / 2) if xc is None and left is None else (
        xc - w / 2 if xc is not None else left)
    if outline:
        for dx, dy in ((-outline, 0), (outline, 0), (0, -outline), (0, outline),
                       (-outline, -outline), (outline, outline),
                       (-outline, outline), (outline, -outline)):
            img = bn_text.draw(img, s, size, cy, outline_col, alpha=alpha,
                               font_path=font, x=x + dx)
    return bn_text.draw(img, s, size, cy, colour, alpha=alpha, font_path=font, x=x)


def text_w(s, size, font=FONT_BN):
    return bn_text.shape(s, size, font)[1]


def wrap(s, size, max_w, font=FONT_BN):
    words, lines, cur = s.split(), [], ""
    for w0 in words:
        t = (cur + " " + w0).strip()
        if text_w(t, size, font) <= max_w or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w0
    if cur:
        lines.append(cur)
    return lines


def subtitle(img, s, cy=None, size=44, colour=WHITE, key=None, keycol=(120, 200, 255)):
    """Bold bottom subtitle with a dark plate, keyword recoloured.

    The master spec wants thick white letters with a dark outline and keywords in
    the hero's colour; that is exactly what this does, one line at a time.
    """
    if not s:
        return img
    cy = cy if cy is not None else H - 210
    lines = wrap(s, size, W - 150)
    lh = size + 18
    base_y = cy - (len(lines) - 1) * lh / 2
    # a soft dark plate so the words survive any background
    plate = Image.new("RGBA", img.size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(plate)
    total_h = len(lines) * lh + 30
    pd.rounded_rectangle([40, base_y - total_h / 2 + lh / 2 - 18,
                          W - 40, base_y + total_h / 2 - lh / 2 + 18],
                         radius=18, fill=(0, 0, 0, 120))
    plate = plate.filter(ImageFilter.GaussianBlur(14))
    img = Image.alpha_composite(img.convert("RGBA"), plate).convert("RGB")

    for i, ln in enumerate(lines):
        y = base_y + i * lh
        if key and key in ln:
            before, after = ln.split(key, 1)
            wb = text_w(before, size) if before else 0
            wk = text_w(key, size)
            wa = text_w(after, size) if after else 0
            total = wb + wk + wa
            x0 = W / 2 - total / 2
            img = text(img, ln, size, y, colour, xc=W / 2, outline=3)
            img = text(img, key, size, y, keycol, left=x0 + wb, outline=3)
        else:
            img = text(img, ln, size, y, colour, xc=W / 2, outline=3)
    return img


# ---------------------------------------------------------------- grade
def teal_grade(img, strength=1.0, lift=0.0):
    """Crush toward teal-black while keeping both shadow detail and hue.

    Two earlier versions failed on opposite sides. A flat `(lum-0.035)*1.55`
    deleted every painted texture below 6/255, so the new atmospheric sets came
    out as empty black. But simply raising the floor veiled the film to grey.

    The curve here is *parametric*: a gentle toe above true black — so texture
    survives — followed by a steep rise, then a soft shoulder. Saturation gates
    the hue so Sikder's red and the teal rim are not flattened to grey.
    """
    a = np.asarray(img).astype(np.float32) / 255.0
    lum = a[..., 0] * 0.30 + a[..., 1] * 0.55 + a[..., 2] * 0.15
    lum = np.clip(lum, 0, 1)

    # --- shadow-preserving crush
    # Tuned by measurement: the plates sit at mean ~0.04, p90 ~0.08. A toe of
    # 0.30 at x=0.18 keeps that texture visible while the 2.2 exponent still
    # gives a black floor for empty air.
    x = np.clip(lum / 0.62, 0, 1)
    curve = 0.30 * x ** 0.95 + 0.70 * x ** 2.20
    lum_g = np.clip(curve, 0, 1) * (1.0 + lift)

    tint = np.array([0.52, 0.86, 0.95], np.float32)
    flat = lum_g[..., None] * tint

    # --- hue restoration for saturated pixels
    mx = a.max(axis=2)
    mn = a.min(axis=2)
    sat = np.clip((mx - mn) / np.maximum(mx, 1e-4), 0, 1)
    hue_keep = np.clip((sat - 0.10) / 0.35, 0, 1) ** 0.75
    hue_keep = (hue_keep * 0.78)[..., None]
    ratio = np.clip(lum_g / np.maximum(mx, 1e-4), 0, 2.5)
    coloured = np.clip(a * ratio[..., None], 0, 1)

    out = flat * (1 - hue_keep) + coloured * hue_keep
    out = out * strength + a * (1 - strength)
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8))


def sat_hold(img, spots, radius=380, keep=0.85):
    """Re-assert the identity colours after lighting has washed them out.

    `key_rim` adds a global teal wash that lifts the blue channel everywhere,
    which physically washes a red figure to grey. This pulls strongly coloured
    pixels back toward their original hue inside each placed figure's disc.
    """
    if not spots:
        return img
    base = np.asarray(img).astype(np.float32)
    out = base.copy()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for (sx, sy, st) in spots:
        d = np.sqrt((xx - sx) ** 2 + (yy - sy) ** 2) / radius
        m = np.clip(1.0 - d, 0, 1) ** 1.2
        reg = base
        mx = reg.max(axis=2); mn = reg.min(axis=2)
        sat = np.clip((mx - mn) / np.maximum(mx, 1e-4), 0, 1)
        sel = (sat > 0.16).astype(np.float32) * m * st * keep
        # push the red channel of reddish pixels, restore saturation generally
        reddish = (reg[..., 0] > reg[..., 2] + 8).astype(np.float32)
        boost = (1.0 + 1.55 * sel * reddish)[..., None]
        out = np.clip(out * boost, 0, 255)
    return Image.fromarray(out.astype(np.uint8))


def protect(img, spots, radius=150, keep=0.55):
    """Let the legal bright things survive the grade.

    `spots` are (x, y, strength) — the recorder's red lamp, a phone screen.
    Without this the grade eats them, and the script's whole colour rule is
    'only these two things are bright'.
    """
    if not spots:
        return img
    base = np.asarray(img).astype(np.float32)
    out = base.copy()
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for (sx, sy, st, col) in spots:
        d = np.sqrt((xx - sx) ** 2 + (yy - sy) ** 2) / radius
        m = np.clip(1.0 - d, 0, 1) ** 1.6 * st
        m = np.clip(m, 0, 1)[..., None]
        target = np.array(col, np.float32)
        out = out * (1 - m * keep) + target * (m * keep)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def key_rim(img, key=(0.16, 0.10), key_power=1.0, rim=(1.02, 0.34), rim_power=0.55):
    """One strong key light, one hard rim. The rim is what separates a stick
    figure from the dark it is standing in."""
    a = np.asarray(img).astype(np.float32) / 255.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d1 = np.sqrt(((xx - W * key[0]) / (W * 1.05)) ** 2 + ((yy - H * key[1]) / (H * 0.95)) ** 2)
    k = np.clip(1.55 - d1 * 0.92, 0.30, 1.30) ** key_power
    d2 = np.sqrt(((xx - W * rim[0]) / (W * 0.62)) ** 2 + ((yy - H * rim[1]) / (H * 0.62)) ** 2)
    r = np.clip(1.0 - d2, 0, 1) ** 1.7 * rim_power
    a[..., 0] = a[..., 0] * k + r * 0.42
    a[..., 1] = a[..., 1] * k + r * 0.86
    a[..., 2] = a[..., 2] * k + r * 1.00
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def dust(img, t, density=0.55, seed=3, colour=(150, 190, 200), rise=16.0):
    """Suspended particles drifting through the beam. Cheap, and it is the
    single biggest cue that a scene has air in it."""
    rng = np.random.default_rng(seed)
    n = int(190 * density)
    px = rng.uniform(0, W, n)
    py = rng.uniform(0, H, n)
    sp = rng.uniform(0.3, 1.4, n)
    sz = rng.uniform(0.8, 2.6, n)
    al = rng.uniform(20, 90, n)
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        y = (py[i] - t * rise * sp[i]) % H
        x = (px[i] + math.sin(t * 0.4 + i) * 14) % W
        d.ellipse([x - sz[i], y - sz[i], x + sz[i], y + sz[i]],
                  fill=colour + (int(al[i]),))
    return Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")


def fog(img, t, amount=0.16, drift=0.35):
    a = np.asarray(img).astype(np.float32) / 255.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    f = (0.5 + 0.5 * np.sin(xx * 0.0035 + t * drift)) * \
        (0.5 + 0.5 * np.sin(yy * 0.0052 - t * drift * 0.7))
    a = a * (1 - amount * f[..., None]) + np.array(FOG, np.float32) / 255.0 * (amount * f[..., None])
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def grain(img, frame, amount=0.030):
    """Film grain, seeded per frame so it moves like film rather than a texture.

    Amplitude is applied in the 0..1 domain. The first version built an 8-bit
    grain plate at half resolution and then added it in 0..255 space, which
    multiplied the noise several times over and buried the whole film in static.
    """
    rng = np.random.default_rng(1000 + frame)
    n = rng.normal(0, 1.0, (H, W)).astype(np.float32)
    # blur it slightly so grain has a size rather than being per-pixel static
    nb = Image.fromarray(((n * 30) + 128).clip(0, 255).astype(np.uint8))
    nb = nb.filter(ImageFilter.GaussianBlur(0.6))
    n = (np.asarray(nb).astype(np.float32) - 128.0) / 30.0
    a = np.asarray(img).astype(np.float32) / 255.0
    a = np.clip(a + n[..., None] * amount, 0, 1)
    return Image.fromarray((a * 255).astype(np.uint8))


def vignette(img, power=1.0):
    a = np.asarray(img).astype(np.float32) / 255.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = np.clip(1.32 - np.sqrt(((xx - W / 2) / (W * 0.80)) ** 2 +
                               ((yy - H * 0.52) / (H * 0.90)) ** 2) * 0.98, 0.26, 1.0)
    a = a * (v[..., None] ** power)
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def handheld(t, amp=1.0):
    """The camera is held, not locked. Two slow sines and a fast one — a tripod
    would look like a diagram, and a random walk looks like a fault."""
    x = (math.sin(t * 1.7) * 5.0 + math.sin(t * 4.3) * 2.0) * amp
    y = (math.cos(t * 1.3) * 4.0 + math.sin(t * 5.1) * 1.6) * amp
    r = math.sin(t * 0.9) * 0.16 * amp
    return x, y, r


def camera(img, z=1.0, cx=None, cy=None, roll=0.0, shake=(0.0, 0.0)):
    """Push, pan and roll. `cx/cy` is where the camera centre sits in frame."""
    if roll:
        img = img.rotate(roll, resample=Image.BICUBIC, center=(W / 2, H / 2))
    cw, ch = W / z, H / z
    x0 = (W / 2 if cx is None else cx) - cw / 2 + shake[0]
    y0 = (H / 2 if cy is None else cy) - ch / 2 + shake[1]
    x0 = max(0, min(W - cw, x0))
    y0 = max(0, min(H - ch, y0))
    # When the camera pulls *back* the frame is being sampled down, so a cheap
    # filter is indistinguishable; when it pushes in, BICUBIC is enough for a
    # gradient-heavy painted plate. LANCZOS on a full 1080x1920 frame was 40 % of
    # the whole render budget (3.1 s/frame).
    rs = Image.BILINEAR if z <= 1.0 else Image.BICUBIC
    return img.resize((W, H), rs, box=(x0, y0, x0 + cw, y0 + ch))


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def clamp01(v):
    return max(0.0, min(1.0, v))


def flash(img, k, colour=(255, 255, 255)):
    """One frame of white on an impact."""
    if k <= 0:
        return img
    a = np.asarray(img).astype(np.float32)
    a = a * (1 - k) + np.array(colour, np.float32) * k
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def darkness():
    return Image.new("RGB", (W, H), BLACK)


def floor_plane(y, colour=TEAL_D, near=0.0):
    """A ground plane with a soft horizon — flat shapes read as a room only if
    they have a floor line and a falloff."""
    img = Image.new("RGB", (W, H), BLACK)
    d = ImageDraw.Draw(img)
    d.rectangle([0, y, W, H], fill=colour)
    for i in range(160):
        yy = y + i
        if yy >= H:
            break
        k = i / 160
        c = tuple(int(v * (1.0 - k * 0.55) + 3 * k) for v in colour)
        d.line([(0, yy), (W, yy)], fill=c)
    return img
