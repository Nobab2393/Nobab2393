"""Flat-vector cartoon engine — the house style in style_ref/STYLE_FLAT.md.

Built from proportions, not from hand-placed polygons, so every character in a
cast is the same drawing with different numbers. Everything is a closed filled
shape with an ink outline; the only line weight is the outline.

A character is defined entirely by a `Look` dataclass. Adding a new villager
costs eight lines of numbers, which is the point.

    .venv/bin/python flatcast.py          -> build/_flat_sheet.png
"""
import math
import os
import sys
from dataclasses import dataclass, replace

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
os.makedirs(BUILD, exist_ok=True)

# ------------------------------------------------------------------ palette
INK = (43, 32, 24)
INK_SOFT = (30, 22, 18)
PAGE = (25, 25, 25)
PAPER = (244, 241, 232)

GROUNDS = {
    "cream": (243, 227, 195),
    "green": (215, 235, 208),
    "pink": (246, 217, 227),
    "blue": (216, 238, 242),
    "lilac": (230, 224, 243),
}

GREEN = (46, 125, 91)
MINT = (143, 208, 174)
RED = (200, 55, 45)
MAROON = (122, 43, 36)
BLUE = (43, 76, 155)
MUSTARD = (232, 181, 60)
GOLD = (232, 165, 60)


class Canvas:
    """Supersampled RGBA layer. Draw at 3x, resolve once: this is how the
    reference gets ruler-straight edges that survive downscaling."""

    def __init__(self, w, h, ss=3):
        self.w, self.h, self.ss = w, h, ss
        self.img = Image.new("RGBA", (w * ss, h * ss), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def _s(self, pts):
        return [(x * self.ss, y * self.ss) for x, y in pts]

    def blob(self, pts, fill, stroke=None, width=7, smooth=True):
        """A filled closed shape with the primary outline."""
        p = self._s(pts)
        if smooth and len(p) > 4:
            self.d.polygon(p, fill=fill + (255,))
            self.d.line(p + [p[0]], fill=(stroke or INK) + (255,),
                        width=max(1, int(width * self.ss)), joint="curve")
        else:
            self.d.polygon(p, fill=fill + (255,))
            if stroke is not False:
                self.d.line(p + [p[0]], fill=(stroke or INK) + (255,),
                            width=max(1, int(width * self.ss)))

    def ellipse(self, cx, cy, rx, ry, fill, stroke=None, width=7):
        s = self.ss
        box = [(cx - rx) * s, (cy - ry) * s, (cx + rx) * s, (cy + ry) * s]
        self.d.ellipse(box, fill=fill + (255,))
        if stroke is not False:
            self.d.ellipse(box, outline=(stroke or INK) + (255,),
                           width=max(1, int(width * s)))

    def rrect(self, x0, y0, x1, y1, r, fill, stroke=None, width=7):
        s = self.ss
        box = [x0 * s, y0 * s, x1 * s, y1 * s]
        self.d.rounded_rectangle(box, radius=r * s, fill=fill + (255,))
        if stroke is not False:
            self.d.rounded_rectangle(box, radius=r * s, outline=(stroke or INK) + (255,),
                                     width=max(1, int(width * s)))

    def line(self, pts, colour=INK, width=3):
        self.d.line(self._s(pts), fill=colour + (255,), width=max(1, int(width * self.ss)),
                    joint="curve")
        r = width * self.ss / 2
        for x, y in self._s(pts):
            self.d.ellipse([x - r, y - r, x + r, y + r], fill=colour + (255,))

    def arc(self, cx, cy, r, a0, a1, colour=INK, width=3):
        s = self.ss
        self.d.arc([(cx - r) * s, (cy - r) * s, (cx + r) * s, (cy + r) * s],
                   a0, a1, fill=colour + (255,), width=max(1, int(width * s)))

    def resolve(self, w, h):
        return self.img.resize((w, h), Image.LANCZOS)


# ------------------------------------------------------------------ a character
@dataclass
class Look:
    """Everything that distinguishes one villager from another."""
    name: str
    role: str
    ground: str
    skin: tuple
    hair: tuple = INK_SOFT
    hair_style: str = "short"        # short | bun | puffs | bald | cap | headband | topknot
    top: tuple = PAPER               # main garment
    top2: tuple = None               # second field (sari half, checked panel)
    accent: tuple = RED              # gamchha / tie / trim
    pattern: str = "none"            # none | check | dots | stripe
    facial_hair: str = "none"        # none | beard | moustache
    glasses: bool = False
    bindi: bool = False
    earrings: bool = False
    cheeks: bool = False
    child: bool = False


def head_and_torso(look, W, H, parts=False):
    """Draw one character chest-up, frontal. Returns RGBA.

    Proportions are fractions of the frame so the cast stays internally
    consistent: head 1.75:1, shoulders 0.78 of frame width, jaw to chest 0.46.
    """
    cx = W * 0.5
    head_cy = H * 0.40
    head_h = H * 0.40
    head_w = head_h / 1.75
    lw = max(2, int(round(W * 0.0064)))          # primary line weight
    lw2 = max(1, int(round(W * 0.0028)))         # secondary

    neck_top = head_cy + head_h * 0.44
    neck_bot = neck_top + head_h * 0.20
    sh_y = neck_bot + head_h * 0.02
    sh_x = W * 0.345
    hem = H * 1.02

    body = Canvas(W, H)
    feats = Canvas(W, H)
    hair = Canvas(W, H)

    # ---- garment: a trapezoid torso with rounded shoulders
    torso = [
        (cx - sh_x, hem), (cx - sh_x * 1.02, sh_y + head_h * 0.10),
        (cx - sh_x * 0.62, sh_y - head_h * 0.02), (cx, sh_y + head_h * 0.06),
        (cx + sh_x * 0.62, sh_y - head_h * 0.02), (cx + sh_x * 1.02, sh_y + head_h * 0.10),
        (cx + sh_x, hem),
    ]
    body.blob(torso, look.top, width=lw)

    if look.top2:                                  # sari: half the torso in a second field
        half = [(cx, sh_y + head_h * 0.05), (cx + sh_x * 1.02, sh_y + head_h * 0.10),
                (cx + sh_x, hem), (cx, hem)]
        body.blob(half, look.top2, width=lw)
    if look.pattern == "check":
        step = W * 0.085
        for gx in np.arange(cx - sh_x * 1.4, cx + sh_x * 1.4, step):
            body.line([(gx, sh_y + head_h * 0.06), (gx, hem)], MINT, lw2)
        for gy in np.arange(sh_y + head_h * 0.10, hem, step):
            body.line([(cx - sh_x * 1.3, gy), (cx + sh_x * 1.3, gy)], MINT, lw2)
    if look.pattern == "dots":
        for i, (dx, dy) in enumerate([(-0.16, 0.30), (0.14, 0.22), (0.0, 0.52),
                                      (-0.18, 0.62), (0.18, 0.60)]):
            body.ellipse(cx + W * dx, sh_y + head_h * (0.10 + dy * 0.6),
                         W * 0.017, W * 0.017, RED, stroke=False)

    # a V of skin at the collar, so the garment reads as worn
    body.blob([(cx - head_w * 0.17, sh_y - head_h * 0.01),
               (cx, sh_y + head_h * 0.115),
               (cx + head_w * 0.17, sh_y - head_h * 0.01)], look.skin, width=lw)

    # ---- neck
    body.blob([(cx - head_w * 0.19, neck_top - head_h * 0.06),
               (cx + head_w * 0.19, neck_top - head_h * 0.06),
               (cx + head_w * 0.17, sh_y + head_h * 0.02),
               (cx - head_w * 0.17, sh_y + head_h * 0.02)], look.skin, width=lw)

    # ---- head: a soft pentagon, flat-topped
    hw, hh = head_w * 0.5, head_h * 0.5
    # a rounded 1.75:1 oval with a slightly squared jaw — described as a smooth
    # polar curve so no corner can read as a facet at any size
    hp = []
    for i in range(72):
        a = 2 * math.pi * i / 72 - math.pi / 2
        rx, ry = hw, hh
        k = 1.0
        if math.sin(a) > 0:                       # lower half: square the jaw a little
            k = 1.0 - 0.10 * (math.sin(a) ** 2)
        hp.append((cx + math.cos(a) * rx * (1.0 if math.cos(a) > 0 else 1.0),
                   head_cy + math.sin(a) * ry * k))
    body.blob(hp, look.skin, width=lw)

    # ears
    for s in (-1, 1):
        body.ellipse(cx + s * hw * 1.0, head_cy + hh * 0.10, hw * 0.13, hh * 0.17,
                     look.skin, width=lw)
    if look.earrings:
        for s in (-1, 1):
            body.ellipse(cx + s * hw * 1.02, head_cy + hh * 0.36, W * 0.011, W * 0.011,
                         GOLD, width=lw2)

    # ---- hair, drawn as its own layer so it can lag behind the head
    if look.hair_style in ("short", "cap", "headband", "topknot", "bun", "puffs"):
        cap = [
            (cx - hw * 0.97, head_cy - hh * 0.40), (cx - hw * 0.84, head_cy - hh * 0.90),
            (cx - hw * 0.34, head_cy - hh * 1.10), (cx + hw * 0.34, head_cy - hh * 1.10),
            (cx + hw * 0.84, head_cy - hh * 0.90), (cx + hw * 0.97, head_cy - hh * 0.40),
            (cx + hw * 0.70, head_cy - hh * 0.62), (cx + hw * 0.20, head_cy - hh * 0.50),
            (cx - hw * 0.24, head_cy - hh * 0.64), (cx - hw * 0.70, head_cy - hh * 0.56),
        ]
        hair.blob(cap, look.hair, width=lw)
    if look.hair_style == "bun":
        hair.ellipse(cx, head_cy - hh * 1.06, hw * 0.27, hw * 0.25, look.hair, width=lw)
    if look.hair_style == "topknot":
        hair.ellipse(cx, head_cy - hh * 1.02, hw * 0.28, hw * 0.24, look.hair, width=lw)
    if look.hair_style == "puffs":
        for s in (-1, 1):
            hair.ellipse(cx + s * hw * 1.06, head_cy - hh * 0.50, hw * 0.40, hw * 0.40,
                         look.hair, width=lw)
            hair.ellipse(cx + s * hw * 1.18, head_cy - hh * 0.60, hw * 0.12, hw * 0.12,
                         RED, width=lw2)
    if look.hair_style == "headband":
        hair.rrect(cx - hw * 1.02, head_cy - hh * 0.80, cx + hw * 1.02, head_cy - hh * 0.58,
                   hw * 0.1, PAPER, width=lw)
        for s in (-1, 0, 1):
            hair.line([(cx + s * hw * 0.34, head_cy - hh * 0.80),
                       (cx + s * hw * 0.34, head_cy - hh * 0.58)], RED, lw2)
    if look.hair_style == "bald":
        hair.ellipse(cx - hw * 1.00, head_cy - hh * 0.36, hw * 0.16, hw * 0.14, PAPER, width=lw)
        hair.ellipse(cx + hw * 1.00, head_cy - hh * 0.36, hw * 0.16, hw * 0.14, PAPER, width=lw)

    # ---- face: eyes, brows, nose, mouth
    eye_dx, eye_dy = hw * 0.40, hh * 0.04
    eye_r = max(W * 0.011, hw * 0.088)
    for s in (-1, 1):
        feats.ellipse(cx + s * eye_dx, head_cy + eye_dy, eye_r, eye_r * 1.15, INK_SOFT,
                      stroke=False)
    brow_y = head_cy + eye_dy - hh * 0.26
    for s in (-1, 1):
        feats.line([(cx + s * eye_dx - hw * 0.15, brow_y + hh * 0.030),
                    (cx + s * eye_dx + hw * 0.15, brow_y - hh * 0.030)], INK_SOFT, lw2 * 2.0)
    feats.line([(cx, head_cy + hh * 0.16), (cx - hw * 0.05, head_cy + hh * 0.34)], INK, lw2 * 1.6)

    mouth_y = head_cy + hh * 0.60
    if look.facial_hair == "none":
        feats.arc(cx, mouth_y - hw * 0.14, hw * 0.30, 20, 160, INK_SOFT, lw2 * 1.8)

    if look.facial_hair == "moustache":
        feats.blob([(cx - hw * 0.30, mouth_y - hh * 0.14), (cx - hw * 0.02, mouth_y - hh * 0.20),
                    (cx, mouth_y - hh * 0.06), (cx + hw * 0.02, mouth_y - hh * 0.20),
                    (cx + hw * 0.30, mouth_y - hh * 0.14), (cx, mouth_y + hh * 0.02)],
                   INK_SOFT, width=lw2)
    if look.facial_hair == "beard":
        feats.blob([(cx - hw * 0.92, head_cy + hh * 0.30), (cx - hw * 0.70, head_cy + hh * 1.02),
                    (cx, head_cy + hh * 1.16), (cx + hw * 0.70, head_cy + hh * 1.02),
                    (cx + hw * 0.92, head_cy + hh * 0.30), (cx + hw * 0.62, head_cy + hh * 0.56),
                    (cx, head_cy + hh * 0.44), (cx - hw * 0.62, head_cy + hh * 0.56)],
                   PAPER, width=lw)
        # the mouth sits in the beard
        feats.arc(cx, head_cy + hh * 0.62, hw * 0.26, 20, 160, INK_SOFT, lw2 * 1.8)
    if look.glasses:
        gr = hw * 0.235
        for s in (-1, 1):
            feats.ellipse(cx + s * eye_dx, head_cy + eye_dy, gr, gr, look.skin,
                          stroke=INK, width=lw2 * 1.7)
        feats.line([(cx - eye_dx + gr, head_cy + eye_dy),
                    (cx + eye_dx - gr, head_cy + eye_dy)], INK, lw2 * 2)
    if look.bindi:
        feats.ellipse(cx, head_cy - hh * 0.30, W * 0.010, W * 0.011, RED, stroke=False)
    if look.cheeks:
        for s in (-1, 1):
            feats.ellipse(cx + s * hw * 0.66, head_cy + hh * 0.34, hw * 0.19, hw * 0.13,
                          (238, 148, 152), stroke=False)

    # ---- compose: body, then hair, then features, then any accent garment
    out = Image.new("RGBA", (W * 3, H * 3), (0, 0, 0, 0))
    for layer in (body, hair, feats):
        out.alpha_composite(layer.img)

    if look.accent:                     # gamchha over the shoulder / tie
        acc = Canvas(W, H)
        if look.facial_hair == "beard":      # Dadu: a folded cloth across one shoulder
            # a wide band over the left shoulder, folded once at the chest
            acc.blob([(cx - sh_x * 1.06, sh_y + head_h * 0.01),
                      (cx - sh_x * 0.66, sh_y + head_h * 0.02),
                      (cx - sh_x * 0.02, hem),
                      (cx - sh_x * 0.40, hem),
                      (cx - sh_x * 0.86, sh_y + head_h * 0.06)], look.accent, width=lw)
            # the fold line that makes it cloth rather than a sash
            for i in (1, 2):
                t = i / 3.0
                acc.line([(cx - sh_x * (1.00 - 0.20 * t), sh_y + head_h * (0.03 + 0.04 * t)),
                          (cx - sh_x * (0.36 - 0.02 * t), hem)], MAROON, lw2 * 1.6)
        else:                                # a student's tie, or a narrow border
            acc.blob([(cx - W * 0.026, sh_y + head_h * 0.04),
                      (cx + W * 0.026, sh_y + head_h * 0.04),
                      (cx + W * 0.016, sh_y + head_h * 0.34),
                      (cx, sh_y + head_h * 0.40),
                      (cx - W * 0.016, sh_y + head_h * 0.34)], look.accent, width=lw)
        out.alpha_composite(acc.img)

    return out.resize((W, H), Image.LANCZOS)


def card(look, w=496, h=1010, ss=3):
    """The reference's presentation: a rounded card on the page ground."""
    ground = GROUNDS[look.ground]
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(c)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=int(w * 0.044), fill=ground + (255,))
    fig = head_and_torso(look, int(w * 0.98), int(h * 0.98))
    # crop to the chest like the sheet does
    c.alpha_composite(fig, (int(w * 0.01), int(h * 0.01)))
    return c


CAST = [
    Look("Dadu", "Wise grandfather", "cream", (185, 130, 89), hair_style="bald",
         top=PAPER, accent=RED, facial_hair="beard", glasses=True),
    Look("Rahim", "Village farmer", "green", (165, 106, 68), hair_style="headband",
         top=GREEN, pattern="check", facial_hair="moustache"),
    Look("Meena", "Caring mother", "pink", (198, 138, 94), hair_style="bun",
         top=GREEN, top2=RED, bindi=True, earrings=True),
    Look("Tuhin", "Curious student", "blue", (208, 154, 110), hair_style="short",
         top=(244, 244, 244), accent=BLUE, glasses=True),
    Look("Mithu", "Cheerful kid", "lilac", (198, 138, 94), hair_style="puffs",
         top=MUSTARD, pattern="dots", cheeks=True, child=True),
]


def sheet(looks, path, cols=None, card_w=300, card_h=610):
    cols = cols or len(looks)
    gap = 26
    W = cols * card_w + gap * (cols + 1)
    H = card_h + 150
    out = Image.new("RGB", (W, H), PAGE)
    d = ImageDraw.Draw(out)
    for i, lk in enumerate(looks):
        x = gap + i * (card_w + gap)
        c = card(lk, card_w, card_h).convert("RGB")
        out.paste(c, (x, 22))
        d.text((x + card_w // 2, card_h + 44), lk.name, fill=(255, 255, 255),
               anchor="ma")
        d.text((x + card_w // 2, card_h + 84), lk.role, fill=(150, 150, 150), anchor="ma")
    out.save(path)
    return path


if __name__ == "__main__":
    p = sheet(CAST, os.path.join(BUILD, "_flat_sheet.png"))
    print("sheet ->", p)
