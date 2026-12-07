"""shots.py — the eight beats of শেষ শ্রোতা, as picture.

Boundaries are hard band-aids at the beat edges and the picture is a pure function of
`t`, so a dropped frame cannot cascade. Every number in here is a director's decision,
not a default: the lamp ignites on a frame, the crosses stamp on a frame, the camera
stops when Arif stops.
"""

from __future__ import annotations

import math
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import sfilm as F  # noqa: E402

W, H, FPS = F.W, F.H, F.FPS


# ---------------------------------------------------------------------------
# small helpers
# ---------------------------------------------------------------------------

def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def push(img, z, cx, cy):
    """Digital push-in: crop a window then cover-resize. This is what makes a painted
    plate behave like a camera rather than a slide."""
    vw, vh = img.width / z, img.height / z
    x = min(max(cx * img.width - vw / 2, 0), img.width - vw)
    y = min(max(cy * img.height - vh / 2, 0), img.height - vh)
    im = img.crop((int(x), int(y), int(x + vw), int(y + vh)))
    s = max(W / im.width, H / im.height)
    im = im.resize((max(W, int(im.width * s) + 1), max(H, int(im.height * s) + 1)), Image.LANCZOS)
    ox, oy = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((ox, oy, ox + W, oy + H))


def uv_to_screen(uv, z, cx, cy, plate_size=(768, 1376)):
    """Where a point in the plate lands on screen, given the same crop push() does.

    This is why the lamp glow can sit *on* the sign instead of near it: the sign is at a
    measured UV in the plate, and every shot that shows it computes its screen position
    from the camera it is using.
    """
    pw, ph = plate_size
    vw, vh = pw / z, ph / z
    x = min(max(cx * pw - vw / 2, 0), pw - vw)
    y = min(max(cy * ph - vh / 2, 0), ph - vh)
    sx = (uv[0] * pw - x) / vw
    sy = (uv[1] * ph - y) / vh
    # cover-resize then centre-crop
    sw, sh = vw, vh
    scale = max(W / sw, H / sh)
    return W / 2 + (sx - 0.5) * sw * scale, H / 2 + (sy - 0.5) * sh * scale


LAMP_UV = (0.462, 0.328)


def shake(img, amp, frame):
    if amp <= 0:
        return img
    dx = int(amp * math.sin(frame * 1.7))
    dy = int(amp * math.cos(frame * 2.3))
    return ImageChops.offset(img, dx, dy)


def lamp_burst(img, cx, cy, amount):
    """The lit ON AIR lamp: a hot core plus a real bloom, additive, red only."""
    if amount <= 0:
        return img
    a = np.asarray(img).astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    core = np.clip(1 - d / (W * 0.055), 0, 1) ** 1.4
    bloom = np.clip(1 - d / (W * 0.42), 0, 1) ** 2.6
    a[:, :, 0] += (core * 210 + bloom * 70) * amount
    a[:, :, 1] += (core * 60 + bloom * 10) * amount
    a[:, :, 2] += (core * 40 + bloom * 10) * amount
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def mono(img, keep=0.25, bright=1.0):
    img = ImageEnhance.Color(img).enhance(keep)
    return ImageEnhance.Brightness(img).enhance(bright)


def shadow_pool(canvas, cx, ground_y, w, h=26, alpha=150):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([cx - w / 2, ground_y - h / 2, cx + w / 2, ground_y + h / 2],
              fill=(0, 0, 0, alpha))
    lay = lay.filter(ImageFilter.GaussianBlur(16))
    canvas.alpha_composite(lay)
    return canvas


def stamp_fig(canvas, name, cx, ground_y, height, alpha=1.0, flip=False, t=0.0,
              breath=True, rim=None):
    fig = F.cut_chroma(name) if hasattr(F, "cut_chroma") else F.cut_figure(name)
    if breath:
        dy = -int(np.sign(math.sin(t * 4.2)) * 1.0)
    else:
        dy = 0
    F.place(canvas, fig, cx, ground_y + dy, height, flip=flip, alpha=alpha)
    return canvas


def name_plate(canvas, x, y, name, role, cross=0.0):
    """A freeze-frame card: name, role, and a red cross that stamps down."""
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    w = 560
    d.rectangle([x - w / 2, y, x + w / 2, y + 168], fill=(4, 8, 12, 190))
    d.rectangle([x - w / 2, y, x - w / 2 + 5, y + 168], fill=(168, 24, 32, 255))
    canvas.alpha_composite(lay)
    canvas = F.stamp(canvas, name, 52, y + 54, (240, 234, 226))
    canvas = F.stamp(canvas, role, 30, y + 116, (176, 172, 166))
    if cross > 0:
        a = int(255 * min(1.0, cross))
        lay2 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d2 = ImageDraw.Draw(lay2)
        L = int(120 * (0.7 + 0.3 * ease(cross)))
        cxx, cyy = x, y + 54
        d2.line([(cxx - L, cyy - L), (cxx + L, cyy + L)], fill=(196, 30, 38, a), width=9)
        d2.line([(cxx - L, cyy + L), (cxx + L, cyy - L)], fill=(196, 30, 38, a), width=9)
        canvas.alpha_composite(lay2)
    return canvas


# ---------------------------------------------------------------------------
# the beats
# ---------------------------------------------------------------------------

SHEET = {"arif": "arif", "tanvir": "tanvir", "sohel": "sohel", "nusrat": "nusrat"}


def b1_hook(t, fr, plate=None):
    """Three mics, three bound chairs, the lamp off. The empty chairs do the acting."""
    z = 1.06 + 0.06 * ease(t / 11.6)
    cx, cy = 0.50 - 0.03 * ease(t / 11.6), 0.46
    src = F.bg_plate("plate_studio.png") if plate is None else plate
    img = push(src, z, cx, cy)
    return ImageEnhance.Brightness(img).enhance(0.90)


def b2_night(t, fr):
    """The night the voice was stolen.

    The plate is the *hospital corridor* pushed in hard, not the studio: the flashback
    must not look like the room we opened in, or the film reads as one location shot
    twice. Cold, almost colourless, and held stiller than anything else in the cut.
    """
    u = ease(t / 13.9)
    img = push(F.bg_plate("plate_hospital.png"), 1.55 + 0.10 * u, 0.40 + 0.10 * u, 0.30)
    img = mono(img, keep=0.10, bright=1.18)     # lifted: a memory, not a silhouette
    # a hairline of red at the very edge — the colour has not come back into this memory
    a = np.asarray(img).astype(np.float32)
    a[:, :, 0] *= 0.92
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def b3_hospital(t, fr):
    """Mim: a hand, a monitor, and the line that is also the thesis."""
    u = ease(t / 10.8)
    img = push(F.bg_plate("plate_hospital.png"), 1.12 - 0.06 * u, 0.44 + 0.05 * u, 0.54)
    img = mono(img, keep=0.42, bright=0.94)
    # monitor pulse — the only living thing in the shot
    pulse = 1.0 + 0.05 * math.sin(t * 2 * math.pi * 1.15)
    return ImageEnhance.Brightness(img).enhance(pulse)


def b4_hold(t, fr):
    """The two seconds of nothing after 'she hears nothing'."""
    img = push(F.bg_plate("plate_hospital.png"), 1.06, 0.49, 0.56)
    img = mono(img, keep=0.62, bright=0.86)
    a = np.asarray(img).astype(np.float32)
    a[:, :, 0] *= 0.82            # drive it cold — a room with no warmth left in it
    a[:, :, 2] *= 1.18
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def b5_thieves(t, fr):
    """Three freeze-frames with a name plate and a red cross. The stamps are the beat."""
    names = [("tanvir", "তানভীর আহমেদ", "চ্যানেলের মালিক"),
             ("sohel", "সোহেল রানা", "সাউন্ড ইঞ্জিনিয়ার"),
             ("nusrat", "নুসরাত জাহান", "সেই ইন্টার্ন")]
    i = min(2, int(max(0, t) // 3.0))
    name, nm, role = names[i]
    local = max(0.0, t - i * 3.0)
    # a dark stage, built from the studio plate pushed hard and crushed
    img = push(F.bg_plate("plate_studio.png"), 1.45, 0.5, 0.45)
    img = ImageEnhance.Brightness(img).enhance(0.30)
    img = ImageEnhance.Color(img).enhance(0.55)
    canvas = img.convert("RGBA")
    fig = F.cut_chroma(name)
    hgt = 900
    s = hgt / fig.height
    im = fig.resize((int(fig.width * s), hgt), Image.LANCZOS)
    # slide-up entrance over 12 frames, then a 4-frame settle
    k = ease(min(1.0, local / 0.40))
    dy = int((1 - k) * 60)
    cx = int(W * 0.5)
    gy = int(H * 0.74) + dy
    shadow_pool(canvas, cx, int(H * 0.745), int(im.width * 0.55), 24, 120)
    canvas.alpha_composite(im, (cx - im.width // 2, gy - hgt))
    out = canvas.convert("RGB")
    out = F.vignette(out, 0.62)
    cross = max(0.0, min(1.0, (local - 1.35) / 0.20))
    return out, nm, role, cross


def b6_moves(t, fr):
    """The mop, the mic under the vase, the invitation. Same room, three discoveries."""
    u = ease(t / 15.0)
    img = push(F.bg_plate("plate_studio.png"), 1.30 - 0.10 * u, 0.60 - 0.16 * u, 0.66)
    img = mono(img, keep=0.55, bright=0.78)
    # a slow red scan line travelling down the frame = a search, not a shot
    a = np.asarray(img).astype(np.float32)
    yy = np.arange(H)[:, None]
    band = np.exp(-((yy - ((t * 210) % (H + 300) - 150)) ** 2) / (2 * 120.0 ** 2))
    a[:, :, 0] += band * 26
    a[:, :, 1] += band * 6
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def b7_1159(t, fr):
    """11:59. The finger an inch above the switch. Everything is locked except the lamp."""
    u = ease(t / 13.0)
    img = push(F.bg_plate("plate_studio.png"), 1.55 + 0.18 * u, 0.50, 0.30)
    img = ImageEnhance.Brightness(img).enhance(0.62)
    img = ImageEnhance.Contrast(img).enhance(1.18)
    # the ignition: onset at a specific frame, not a fade
    on_at = 11.55
    if t >= on_at:
        k = min(1.0, (t - on_at) / 0.10)
        bloom = 1.0 + 0.5 * math.exp(-(t - on_at) * 6.0)
        lx, ly = uv_to_screen(LAMP_UV, 1.55 + 0.18 * u, 0.50, 0.30)
        img = lamp_burst(img, lx, ly, k * bloom)
        img = ImageEnhance.Brightness(img).enhance(1.0 + 0.20 * math.exp(-(t - on_at) * 3.5))
    return img


def b8_applause(t, fr):
    """The clap, and a card. Ends on a threat, not a question."""
    u = ease(t / 6.0)
    img = push(F.bg_plate("plate_studio.png"), 1.35 + 0.25 * u, 0.50, 0.24)
    img = ImageEnhance.Brightness(img).enhance(0.44)
    img = ImageEnhance.Color(img).enhance(0.6)
    lx, ly = uv_to_screen(LAMP_UV, 1.35 + 0.25 * u, 0.50, 0.24)
    img = lamp_burst(img, lx, ly, 1.0)
    # a silhouette standing on the far side of the glass
    canvas = img.convert("RGBA")
    fig = F.cut_chroma("arif")
    hgt = 780
    s = hgt / fig.height
    im = fig.resize((int(fig.width * s), hgt), Image.LANCZOS)
    im = ImageEnhance.Brightness(im).enhance(0.10)
    a = im.split()[3].point(lambda v: int(v * 0.55))
    im.putalpha(a)
    canvas.alpha_composite(im, (int(W * 0.50 - im.width / 2), int(H * 0.36)))
    return canvas.convert("RGB")


def stage_frame(name, local, fr):
    """A single painted figure on a dark stage, sliding up into place.

    The stage is the studio plate pushed hard and crushed — using the film's own set as
    the backdrop of its own freeze-frames keeps the palette honest, and it stops the
    three portraits from looking like they were pasted in from three other films.
    """
    img = push(F.bg_plate("plate_studio.png"), 1.55, 0.5, 0.42)
    img = ImageEnhance.Brightness(img).enhance(0.26)
    img = ImageEnhance.Color(img).enhance(0.5)
    canvas = img.convert("RGBA")
    fig = F.cut_chroma(name)
    hgt = 900
    s = hgt / fig.height
    im = fig.resize((int(fig.width * s), hgt), Image.LANCZOS)
    k = ease(min(1.0, local / 0.38))
    dy = int((1 - k) * 70)
    cx, gy = int(W * 0.5), int(H * 0.755) + dy
    shadow_pool(canvas, cx, int(H * 0.760), int(im.width * 0.5), 22, 130)
    canvas.alpha_composite(im, (cx - im.width // 2, gy - hgt))
    out = canvas.convert("RGB")
    return F.vignette(out, 0.60)


def invitation(img, k):
    """The card that traps three people, sliding into frame.

    Set as a physical object with a hard shadow rather than as a caption: it is the one
    prop the whole plan turns on, and the audience has to believe it arrived in the post.
    The text is shaped onto the card's OWN canvas — F.stamp() renders at film scale, so
    passing it a card-local y silently draws outside the frame and leaves a blank card.
    """
    cw, ch = int(W * 0.62), int(H * 0.20)
    card = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    d = ImageDraw.Draw(card)
    d.rectangle([0, 0, cw - 1, ch - 1], fill=(226, 218, 202, 255),
                outline=(44, 36, 32, 255), width=3)
    d.rectangle([13, 13, cw - 14, ch - 14], outline=(150, 26, 32, 255), width=2)
    for txt, size, cy, col in (("গোল্ডেন ভয়েস অ্যাওয়ার্ড", 33, int(ch * 0.34), (28, 22, 20)),
                               ("রাত ১২টা · একা আসুন", 26, int(ch * 0.63), (124, 26, 30))):
        card = _tint_local(card, txt, size, cy, col, cw, ch)

    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x = int(W * 0.5 - cw / 2)
    y = int(H * 0.30 - (1 - ease(k)) * 220)
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle([x + 12, y + 18, x + cw + 12, y + ch + 18],
                                 fill=(0, 0, 0, 150))
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)))
    out.alpha_composite(card, (x, y))
    canvas = img.convert("RGBA")
    canvas.alpha_composite(out)
    return canvas.convert("RGB")


def _tint_local(card, txt, size, cy, colour, cw, ch):
    """Shape one line onto the card, centred from its measured width."""
    w = F.bn_text.shape(txt, size)[1]
    # bn_text paints light glyphs on a transparent ground -> the RGB IS the text layer
    glyphs = F.bn_text.draw(Image.new("RGB", (cw, ch), (0, 0, 0)), txt, size, cy,
                            colour=(255, 255, 255), x=(cw - w) // 2)
    m = glyphs.convert("L")
    tint = Image.new("RGBA", (cw, ch), colour + (255,))
    tint.putalpha(m)
    card.alpha_composite(tint)
    return card
