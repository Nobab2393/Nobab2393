"""স্টেজ — ক্যামেরা, আলো, বৃষ্টি, আর পুতুল বসানো।

সব আঁকা হয় কার্ড-এককে: প্রস্থ = ১.০, উচ্চতা = H/W (১০৮০×১৯২০-এ ১.৭৭৮)।
ক্যামেরা শুধু zoom আর (fx, fy) বদলায় — ভেক্টর, তাই জুমেও রেখা টাটকা থাকে।
পুতুল আসে `puppet/rig.py` থেকে (কাটআউট, নরম জয়েন্ট, ব্লিংক, জেসচার)।
"""

import math
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "puppet"))
sys.path.insert(0, os.path.join(HERE, "..", "flat"))

import rig                      # noqa: E402
import style as ST              # noqa: E402
from btext import B             # noqa: E402

# ------------------------------------------------------------------ প্যালেট (রাতের থ্রিলার)
INK = (18, 20, 27)
NIGHT = (22, 26, 36)
NIGHT2 = (30, 35, 48)
SLATE = (52, 60, 76)
STEEL = (96, 108, 126)
LAMP = (232, 178, 106)
LAMP2 = (250, 214, 158)
RED = (208, 66, 58)
RED2 = (240, 96, 84)
CREAM = (240, 232, 214)
WHITE = (247, 244, 236)
GLASS = (110, 140, 168)
GLASS2 = (74, 100, 128)
TEAL = (74, 122, 122)
BLOOD = (150, 42, 40)

CARD = 1920 / 1080.0        # ১.৭৭৮ — কার্ডের উচ্চতা

_CACHE = {}
_CACHE_MAX = 420


def _mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


class Ctx:
    """ফ্রেম + ক্যামেরা। কার্ড-একক → পিক্সেল।"""

    def __init__(self, im, zoom=1.0, fx=0.5, fy=0.5):
        self.zoom, self.fx, self.fy = zoom, fx, fy
        self.setup(im)

    def setup(self, im):
        self.im = im
        self.W, self.H = im.size
        self.d = ImageDraw.Draw(im)
        self.refresh()

    def new(self, fill):
        im = Image.new("RGBA", (self.W, self.H), tuple(fill) + (255,))
        self.setup(im)
        return im

    def refresh(self, zoom=None, fx=None, fy=None):
        if zoom is not None:
            self.zoom = zoom
        if fx is not None:
            self.fx = fx
        if fy is not None:
            self.fy = fy
        self.S = self.W * self.zoom
        self.off = (self.W / 2 - self.fx * self.S, self.H / 2 - self.fy * self.S)

    # ------------------------------------------------------------ মৌলিক
    def px(self, x, y):
        return (self.off[0] + x * self.S, self.off[1] + y * self.S)

    def scale(self, v):
        return v * self.S

    def rect(self, x0, y0, x1, y1, fill, a=255):
        self.d.rectangle([self.px(x0, y0), self.px(x1, y1)], fill=tuple(fill) + (a,))

    def ell(self, cx, cy, rx, ry, fill, a=255, lw=0, ink=INK):
        x0, y0 = self.px(cx - rx, cy - ry)
        x1, y1 = self.px(cx + rx, cy + ry)
        self.d.ellipse([x0, y0, x1, y1], fill=tuple(fill) + (a,),
                       outline=(tuple(ink) + (255,)) if lw else None,
                       width=int(self.scale(lw)) if lw else 0)

    def poly(self, pts, fill, a=255, lw=0, ink=INK):
        pp = [self.px(*q) for q in pts]
        self.d.polygon(pp, fill=tuple(fill) + (a,),
                       outline=(tuple(ink) + (255,)) if lw else None,
                       width=int(self.scale(lw)) if lw else 0)

    def line(self, pts, col=INK, lw=0.004, a=255):
        self.d.line([self.px(*q) for q in pts], fill=tuple(col) + (a,),
                    width=max(1, int(self.scale(lw))), joint="curve")

    def grad_v(self, y0, y1, top, bot, steps=48, a=255):
        """উলম্ব গ্র্যাডিয়েন্ট (রাতের আকাশ/ঘর)।"""
        for i in range(steps):
            t0 = i / steps
            t1 = (i + 1) / steps
            self.rect(-0.6, y0 + (y1 - y0) * t0, 1.6, y0 + (y1 - y0) * t1 + 0.002,
                      _mix(top, bot, t0), a)

    def glow(self, cx, cy, r, col=LAMP, a=90, steps=10):
        """নরম আলোর বলয় — এক স্তরে, তাই সাদা হয়ে যায় না।"""
        R = int(r * self.S)
        if R < 3:
            return
        n = 96
        g = Image.new("L", (n, n), 0)
        dd = ImageDraw.Draw(g)
        half = n / 2
        for i in range(int(half), 0, -1):
            f = i / half
            dd.ellipse([half - i, half - i, half + i, half + i],
                       fill=int(255 * (1 - f) ** 1.9))
        g = g.resize((2 * R, 2 * R), Image.BILINEAR)
        lay = Image.new("RGBA", (2 * R, 2 * R), tuple(col) + (0,))
        lay.putalpha(g.point(lambda v: v * a // 255))
        self.im.alpha_composite(lay, (int(cx * self.S + self.off[0] - R),
                                      int(cy * self.S + self.off[1] - R)))

    def text(self, x, y, s, size_px=44, col=WHITE, anchor="mm", a=255):
        sz = max(8, int(size_px * self.zoom))
        B().draw(self.im, self.px(x, y), s, sz, color=tuple(col) + (a,), anchor=anchor)

    def img(self, png, x, y, anchor="mb", alpha=1.0):
        ax, ay = anchor[0], anchor[1]
        X = x * self.S + self.off[0] - (png.width / 2 if ax == "m" else
                                        png.width if ax == "r" else 0)
        Y = y * self.S + self.off[1] - (png.height if ay == "b" else
                                        png.height / 2 if ay == "m" else 0)
        if alpha < 1.0:
            png = png.copy()
            png.putalpha(png.split()[-1].point(lambda v: int(v * alpha)))
        self.im.alpha_composite(png, (int(X), int(Y)))

    # ------------------------------------------------------------ পুতুল
    def actor(self, name, x, y=0.94, h=0.60, pose=None, view="front", blink=0.0,
              look=(0.0, 0.0), mouth=0.0, smile=0.0, flip=False, shadow=True,
              alpha=1.0, tint=None, silhouette=None):
        """পুতুল বসানো। y = পায়ের তলা (কার্ড-একক), h = উচ্চতা (কার্ড-একক)।"""
        Hpx = int(max(80, h * self.S))
        mq = round(mouth * 5) / 5
        bq = round(blink * 4) / 4
        key = (name, Hpx, tuple(sorted((pose or {}).items())), view, mq, bq,
               round(look[0], 1), round(look[1], 1), round(smile, 1))
        png = _CACHE.get(key)
        if png is None:
            png = rig.draw(name, Hpx, pose, blink=bq, look=look, mouth=mq,
                           smile=smile, ground=False, shadow=False, view=view)
            if len(_CACHE) > _CACHE_MAX:
                _CACHE.clear()
            _CACHE[key] = png
        if flip:
            png = png.transpose(Image.FLIP_LEFT_RIGHT)
        if tint or silhouette:
            png = png.copy()
            a = png.split()[-1]
            if silhouette:
                flat = Image.new("RGBA", png.size, tuple(silhouette) + (255,))
                flat.putalpha(a)
                png = flat
            elif tint:
                lay = Image.new("RGBA", png.size, tuple(tint) + (255,))
                lay.putalpha(a.point(lambda v: int(v * 0.35)))
                png.alpha_composite(lay)
        if shadow:
            self._shadow(x, y, h * 0.20)
        # rig-এর ছবিতে নিচে ৬% প্যাডিং — পা ঠিক y-তে বসাতে সেটা পুষিয়ে দিই
        self.img(png, x, y + 0.06 * h, anchor="mb", alpha=alpha)

    def _shadow(self, x, y, r):
        lay = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
        dd = ImageDraw.Draw(lay)
        for i in range(6, 0, -1):
            f = i / 6
            x0, y0 = self.px(x - r * f, y - r * 0.16 * f)
            x1, y1 = self.px(x + r * f, y + r * 0.16 * f)
            dd.ellipse([x0, y0, x1, y1], fill=(0, 0, 0, int(46 * (1 - f) ** 1.2)))
        self.im.alpha_composite(lay)

    def shadow_rect(self, x0, y0, x1, y1, a=90):
        lay = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
        ImageDraw.Draw(lay).rectangle([self.px(x0, y0), self.px(x1, y1)],
                                      fill=(0, 0, 0, a))
        self.im.alpha_composite(lay)


# ------------------------------------------------------------------ পোস্ট
def vignette(im, strength=72):
    w, h = im.size
    lay = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(lay)
    steps = 26
    for i in range(steps):
        f = i / steps
        pad = int(-0.34 * w + f * 0.86 * w)
        d.ellipse([pad - w * 0.18, pad * 0.6 - h * 0.12,
                   w - pad + w * 0.18, h - pad * 0.6 + h * 0.12],
                  fill=int(strength * (1 - f) ** 1.7))
    lay = lay.filter(ImageFilter.GaussianBlur(w * 0.06))
    dark = Image.new("RGBA", (w, h), (0, 0, 0, 255))
    dark.putalpha(lay)
    im.alpha_composite(dark)
    return im


def rain(im, seed, n=180, alpha=60, col=(196, 214, 232), slope=0.18, lmax=0.06):
    import random
    rnd = random.Random(seed)
    w, h = im.size
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        x, y = rnd.uniform(-0.1, 1.1) * w, rnd.uniform(-0.1, 1.0) * h
        L = rnd.uniform(0.02, lmax) * h
        d.line([(x, y), (x - L * slope, y + L)], fill=tuple(col) + (alpha,),
               width=max(1, int(w * 0.0016)))
    im.alpha_composite(lay)
    return im


def grain(im, seed=3, amount=9):
    import random
    rnd = random.Random(seed)
    w, h = im.size
    sw, sh = w // 6, h // 6
    n = Image.new("L", (sw, sh))
    n.putdata([128 + rnd.randint(-amount, amount) for _ in range(sw * sh)])
    n = n.resize((w, h), Image.BILINEAR)
    over = Image.merge("RGBA", (n, n, n, Image.new("L", (w, h), 26)))
    im.alpha_composite(over)
    return im


def bloom(im, radius=26, amount=0.30):
    """উজ্জ্বল জায়গা থেকে নরম আলো ছড়ানো।"""
    w, h = im.size
    sm = im.filter(ImageFilter.GaussianBlur(radius))
    sm = Image.fromarray(
        (__import__("numpy").asarray(sm.convert("RGB")).astype("float32") * amount)
        .clip(0, 255).astype("uint8")).convert("RGBA")
    im.alpha_composite(sm)
    return im
