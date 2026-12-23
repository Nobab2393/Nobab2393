"""সিনেমাটিক ইঞ্জিন — আলো, গভীরতা, গ্রেড, টাইপোগ্রাফি।

আগের `stage.py` সমতল ছিল। এখানে:
  • **স্তর (layer)** — দূরের জিনিস কম নড়ে, কাছের বেশি; আলাদা ব্লার = ডেপথ-অব-ফিল্ড।
  • **আলো** — কী-লাইটের ফলঅফ, রিম-লাইট, কন্ট্রা-লাইট, লাইটে ধুলো/বৃষ্টি।
  • **পোস্ট** — হ্যালেশন (উজ্জ্বল জায়গার চারপাশে আভা), টিল-অরেঞ্জ গ্রেড, ফিল্ম গ্রেইন।
  • **পুতুল** — নিচ/পাশ থেকে আলো, ছায়া, রিম; মুখ থ্রিলারের, মিষ্টি নয়।
"""

import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "puppet"))
sys.path.insert(0, os.path.join(HERE, "..", "flat"))

import rig                      # noqa: E402
from btext import B             # noqa: E402

CARD = 1920 / 1080.0

# ------------------------------------------------------------------ প্যালেট
INK = (9, 10, 13)
NIGHT = (16, 19, 26)
SLATE = (38, 46, 60)
STEEL = (92, 106, 124)
LAMP = (240, 186, 112)
LAMP2 = (255, 224, 168)
RED = (204, 58, 50)
RED2 = (255, 92, 78)
CYAN = (128, 206, 216)
CREAM = (240, 232, 214)
WHITE = (250, 248, 242)

_CACHE = {}
_CACHE_MAX = 90


def _mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


class Ctx:
    """ফ্রেম + ক্যামেরা + স্তর।"""

    def __init__(self, im, zoom=1.0, fx=0.5, fy=0.5):
        self.zoom, self.fx, self.fy = zoom, fx, fy
        self.setup(im)

    def setup(self, im):
        self.im = im
        self.W, self.H = im.size
        self.d = ImageDraw.Draw(im)
        self.refresh()

    def refresh(self, zoom=None, fx=None, fy=None):
        if zoom is not None:
            self.zoom = zoom
        if fx is not None:
            self.fx = fx
        if fy is not None:
            self.fy = fy
        self.S = self.W * self.zoom
        self.off = (self.W / 2 - self.fx * self.S, self.H / 2 - self.fy * self.S)

    # ------------------------------------------------------------ সহায়ক
    def px(self, x, y):
        return (self.off[0] + x * self.S, self.off[1] + y * self.S)

    def sc(self, v):
        return v * self.S

    def rect(self, x0, y0, x1, y1, fill, a=255):
        self.d.rectangle([self.px(x0, y0), self.px(x1, y1)], fill=tuple(fill) + (a,))

    def ell(self, cx, cy, rx, ry, fill, a=255, lw=0.0, ink=INK):
        x0, y0 = self.px(cx - rx, cy - ry)
        x1, y1 = self.px(cx + rx, cy + ry)
        self.d.ellipse([x0, y0, x1, y1], fill=tuple(fill) + (a,),
                       outline=(tuple(ink) + (255,)) if lw else None,
                       width=int(self.sc(lw)) if lw else 0)

    def poly(self, pts, fill, a=255, lw=0.0, ink=INK):
        self.d.polygon([self.px(*q) for q in pts], fill=tuple(fill) + (a,),
                       outline=(tuple(ink) + (255,)) if lw else None,
                       width=int(self.sc(lw)) if lw else 0)

    def line(self, pts, col=INK, lw=0.004, a=255):
        self.d.line([self.px(*q) for q in pts], fill=tuple(col) + (a,),
                    width=max(1, int(self.sc(lw))), joint="curve")

    def grad_v(self, y0, y1, top, bot, a=255):
        h = max(2, int(self.sc(y1 - y0)))
        g = Image.new("L", (1, h))
        g.putdata([int(255 * i / (h - 1)) for i in range(h)])
        lay = Image.new("RGBA", (int(self.W), h), tuple(top) + (0,))
        botim = Image.new("RGBA", (int(self.W), h), tuple(bot) + (a,))
        topim = Image.new("RGBA", (int(self.W), h), tuple(top) + (a,))
        lay = Image.composite(botim, topim, g.resize((int(self.W), h)))
        self.im.alpha_composite(lay, (0, int(self.px(0, y0)[1])))

    # ------------------------------------------------------------ আলো
    def light(self, cx, cy, r, col=LAMP, a=120, hard=1.9):
        R = int(r * self.S)
        if R < 3:
            return
        n = 128
        g = Image.new("L", (n, n), 0)
        dd = ImageDraw.Draw(g)
        half = n / 2
        for i in range(int(half), 0, -1):
            f = i / half
            dd.ellipse([half - i, half - i, half + i, half + i],
                       fill=int(255 * (1 - f) ** hard))
        g = g.resize((2 * R, 2 * R), Image.BILINEAR)
        lay = Image.new("RGBA", (2 * R, 2 * R), tuple(col) + (0,))
        lay.putalpha(g.point(lambda v: v * a // 255))
        self.im.alpha_composite(lay, (int(cx * self.S + self.off[0] - R),
                                      int(cy * self.S + self.off[1] - R)))

    def cone(self, x0, y0, x1, y1, w0, w1, col=LAMP, a=40):
        """ওপরের বাতি থেকে নিচে নামা আলোর শঙ্কু।"""
        self.poly([(x0 - w0, y0), (x0 + w0, y0), (x1 + w1, y1), (x1 - w1, y1)], col, a=a)

    def motes(self, seed, n=40, col=(255, 236, 200), a=90, y0=0.05, y1=0.9):
        rnd = np.random.default_rng(seed)
        for _ in range(n):
            x, y = rnd.uniform(0, 1), rnd.uniform(y0, y1)
            r = rnd.uniform(0.0012, 0.0035)
            self.ell(x, y, r, r, col, a=int(a * rnd.uniform(0.4, 1.0)))

    # ------------------------------------------------------------ স্তর
    class _Layer:
        def __init__(self, parent, depth, blur, tint, alpha):
            self.p, self.depth, self.blur = parent, depth, blur
            self.tint, self.alpha = tint, alpha

        def __enter__(self):
            p = self.p
            z = 1 + (p.zoom - 1) * self.depth
            fx = 0.5 + (p.fx - 0.5) * self.depth
            fy = 0.5 + (p.fy - 0.5) * self.depth
            self.im = Image.new("RGBA", (p.W, p.H), (0, 0, 0, 0))
            self.c = Ctx(self.im, zoom=z, fx=fx, fy=fy)
            return self.c

        def __exit__(self, *a):
            im = self.im
            if self.blur:
                im = im.filter(ImageFilter.GaussianBlur(self.blur * self.p.zoom))
            if self.tint:
                col, amt = self.tint
                lay = Image.new("RGBA", im.size, tuple(col) + (255,))
                lay.putalpha(im.split()[-1].point(lambda v: int(v * amt)))
                im.alpha_composite(lay)
            if self.alpha < 1.0:
                im.putalpha(im.split()[-1].point(lambda v: int(v * self.alpha)))
            self.p.im.alpha_composite(im)
            return False

    def layer(self, depth=1.0, blur=0.0, tint=None, alpha=1.0):
        return Ctx._Layer(self, depth, blur, tint, alpha)

    # ------------------------------------------------------------ পুতুল
    def actor(self, name, x, y=0.95, h=0.6, pose=None, view="front", blink=0.0,
              look=(0.0, 0.0), mouth=0.0, smile=0.0, flip=False,
              rim=None, rim_dx=0.004, rim_dy=-0.004, rim_a=200,
              shade=None, shadow=True, shadow_a=120, silhouette=None):
        Hpx = int(max(90, h * self.S))
        mq = round(mouth * 5) / 5
        bq = round(blink * 4) / 4
        key = (name, Hpx, tuple(sorted((pose or {}).items())), view, mq, bq,
               round(look[0], 1), round(look[1], 1), round(smile, 1),
               silhouette, shade, rim)
        png = _CACHE.get(key)
        if png is None:
            png = rig.draw(name, Hpx, pose, blink=bq, look=look, mouth=mq, smile=smile,
                           ground=False, shadow=False, view=view)
            if silhouette:
                a = png.split()[-1]
                flat = Image.new("RGBA", png.size, tuple(silhouette) + (255,))
                flat.putalpha(a)
                png = flat
            elif shade:
                a = png.split()[-1]
                lay = Image.new("RGBA", png.size, tuple(shade) + (255,))
                lay.putalpha(a.point(lambda v: int(v * 0.55)))
                png.alpha_composite(lay)
            if len(_CACHE) > _CACHE_MAX:
                _CACHE.clear()
            _CACHE[key] = png
        if flip:
            png = png.transpose(Image.FLIP_LEFT_RIGHT)
        if rim:
            rimim = Image.new("RGBA", png.size, tuple(rim) + (0,))
            rimim.putalpha(png.split()[-1].point(lambda v: int(v * rim_a / 255)))
            X = x * self.S + self.off[0] - png.width / 2 + rim_dx * self.S
            Y = y * self.S + self.off[1] - png.height + 0.06 * h * self.S + rim_dy * self.S
            self.im.alpha_composite(rimim, (int(X), int(Y)))
        if shadow:
            self._shadow(x, y, h * 0.18, shadow_a)
        self.img(png, x, y + 0.06 * h, anchor="mb")

    def img(self, png, x, y, anchor="mb", alpha=1.0):
        ax, ay = anchor
        X = x * self.S + self.off[0] - (png.width / 2 if ax == "m" else
                                        png.width if ax == "r" else 0)
        Y = y * self.S + self.off[1] - (png.height if ay == "b" else
                                        png.height / 2 if ay == "m" else 0)
        if alpha < 1.0:
            png = png.copy()
            png.putalpha(png.split()[-1].point(lambda v: int(v * alpha)))
        self.im.alpha_composite(png, (int(X), int(Y)))

    def _shadow(self, x, y, r, a=120):
        R = int(r * self.S)
        if R < 3:
            return
        n = 64
        g = Image.new("L", (n, n), 0)
        dd = ImageDraw.Draw(g)
        dd.ellipse([n * 0.1, n * 0.36, n * 0.9, n * 0.64], fill=255)
        g = g.resize((2 * R, int(R * 0.9)), Image.BILINEAR).filter(
            ImageFilter.GaussianBlur(R * 0.12))
        lay = Image.new("RGBA", g.size, (0, 0, 0, 0))
        lay.putalpha(g.point(lambda v: v * a // 255))
        self.im.alpha_composite(lay, (int(x * self.S + self.off[0] - R),
                                     int(y * self.S + self.off[1] - g.height / 2)))

    # ------------------------------------------------------------ লেখা
    def text(self, x, y, s, size_px=44, col=WHITE, anchor="mm", a=255):
        B().draw(self.im, self.px(x, y), s, max(8, int(size_px * self.zoom)),
                 color=tuple(col) + (a,), anchor=anchor)


# ------------------------------------------------------------------ পোস্ট
def _np(im):
    return np.asarray(im.convert("RGB")).astype(np.float32) / 255.0


def halation(im, thresh=0.72, radius=18, amount=0.42):
    """উজ্জ্বল জায়গার চারপাশে নরম আভা — সিনেমার আলো গলে যায়।"""
    a = _np(im)
    lum = a.max(axis=2)
    mask = np.clip((lum - thresh) / max(1e-3, 1 - thresh), 0, 1) ** 1.6
    m = Image.fromarray((mask * 255).astype(np.uint8)).filter(
        ImageFilter.GaussianBlur(radius))
    glow = Image.merge("RGBA", [Image.fromarray(
        (np.clip(a[..., i] * 255, 0, 255)).astype(np.uint8)).filter(
            ImageFilter.GaussianBlur(radius)) for i in range(3)] +
        [m.point(lambda v: int(v * amount * 2.2))])
    im.alpha_composite(glow)
    return im


def grade(im, lift=(0.010, 0.020, 0.040), gain=(1.06, 1.00, 0.94),
          gamma=1.02, sat=0.92, contrast=1.10):
    """টিল-অরেঞ্জ গ্রেড: ছায়ায় নীল, আলোয় উষ্ণ।"""
    a = _np(im)
    a = np.power(np.clip(a, 0, 1), gamma)
    a = a * np.array(gain, np.float32) + np.array(lift, np.float32)
    m = a.mean(axis=2, keepdims=True)
    a = m + (a - m) * sat
    a = (a - 0.5) * contrast + 0.5
    a = np.clip(a, 0, 1)
    return Image.fromarray((a * 255).astype(np.uint8)).convert("RGBA")


def grain(im, seed=3, amount=10, tile=3):
    rnd = np.random.default_rng(seed)
    w, h = im.size
    n = rnd.normal(0, amount, (h // tile + 1, w // tile + 1)).astype(np.float32)
    n = np.repeat(np.repeat(n, tile, axis=0), tile, axis=1)[:h, :w]
    a = np.asarray(im.convert("RGB")).astype(np.float32) + n[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")


def vignette(im, strength=0.55, soft=1.6):
    w, h = im.size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = w * 0.5, h * 0.52
    r = np.sqrt(((xx - cx) / (w * 0.62)) ** 2 + ((yy - cy) / (h * 0.62)) ** 2)
    v = np.clip(1.0 - strength * np.clip(r, 0, 1.4) ** soft, 0, 1)
    a = np.asarray(im.convert("RGB")).astype(np.float32) * v[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")


def rain_layer(im, seed, n=260, alpha=42, col=(198, 216, 236), slope=0.16, lmax=0.075):
    rnd = np.random.default_rng(seed)
    w, h = im.size
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for _ in range(n):
        x, y = rnd.uniform(-0.08, 1.08) * w, rnd.uniform(-0.08, 1.0) * h
        L = rnd.uniform(0.03, lmax) * h
        d.line([(x, y), (x - L * slope, y + L)],
               fill=tuple(col) + (int(alpha * rnd.uniform(0.35, 1.0)),),
               width=max(1, int(w * 0.0014)))
    im.alpha_composite(lay)
    return im
