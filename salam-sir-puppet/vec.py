"""vec — ছবি আঁকার প্রাথমিক ইট: মাস্ক, গ্রেডিয়েন্ট, নরম ছায়া, রিম।"""

import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


# ------------------------------------------------------------ মাস্ক
def mask(size):
    return Image.new("L", size, 0)


def poly(m, pts, v=255):
    ImageDraw.Draw(m).polygon([(float(x), float(y)) for x, y in pts], fill=v)
    return m


def ell(m, box, v=255):
    ImageDraw.Draw(m).ellipse([float(c) for c in box], fill=v)
    return m


def rect(m, box, v=255):
    ImageDraw.Draw(m).rectangle([float(c) for c in box], fill=v)
    return m


def line(m, pts, w=3, v=255, taper=None):
    d = ImageDraw.Draw(m)
    pts = [(float(x), float(y)) for x, y in pts]
    if taper is None:
        d.line(pts, fill=v, width=int(max(1, w)), joint="curve")
        return m
    dense = []
    for i in range(len(pts) - 1):
        for k in range(3):
            t = k / 3
            dense.append((pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t,
                          pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t))
    dense.append(pts[-1])
    n = max(1, len(dense) - 1)
    for i in range(len(dense) - 1):
        t = i / n
        ww = taper[0] + (taper[1] - taper[0]) * t
        d.line([dense[i], dense[i + 1]], fill=v, width=int(max(1, round(ww))))
        r = max(0.5, ww / 2)
        d.ellipse([dense[i][0] - r, dense[i][1] - r, dense[i][0] + r, dense[i][1] + r], fill=v)
    return m


def blur(m, r):
    return m.filter(ImageFilter.GaussianBlur(r)) if r > 0.3 else m


def curve(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                    u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
    return out


def arc(cx, cy, rx, ry, a0, a1, n=32):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


# ------------------------------------------------------------ রঙ
def lin(size, c0, c1, ang=90.0, power=1.0):
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    a = math.radians(ang)
    p = (xx / max(1, w - 1) - 0.5) * math.cos(a) + (yy / max(1, h - 1) - 0.5) * math.sin(a)
    p = np.clip(p + 0.5, 0, 1) ** power
    arr = np.zeros((h, w, 3), np.float32)
    for i in range(3):
        arr[..., i] = c0[i] + (c1[i] - c0[i]) * p
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def rad(size, c0, c1, center=(0.5, 0.5), r=0.6, power=1.0):
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx / max(1, w - 1)) - center[0])**2 + ((yy / max(1, h - 1)) - center[1])**2)
    p = np.clip(d / max(1e-6, r), 0, 1) ** power
    arr = np.zeros((h, w, 3), np.float32)
    for i in range(3):
        arr[..., i] = c0[i] + (c1[i] - c0[i]) * p
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c)


# ------------------------------------------------------------ পেইন্ট
def paint(dst, m, color, a=1.0):
    if a <= 0:
        return dst
    lay = Image.new("RGBA", dst.size, tuple(color) + (255,))
    lay.putalpha(m.point(lambda v: int(v * a)) if a < 1.0 else m)
    dst.alpha_composite(lay)
    return dst


def paint_grad(dst, m, grad_img, a=1.0):
    lay = grad_img.convert("RGBA")
    lay.putalpha(m.point(lambda v: int(v * a)) if a < 1.0 else m)
    dst.alpha_composite(lay)
    return dst


def add(*ms):
    out = np.zeros((ms[0].size[1], ms[0].size[0]), np.uint8)
    for m in ms:
        out = np.maximum(out, np.asarray(m))
    return Image.fromarray(out)


def sub(a, b):
    return Image.fromarray(np.clip(np.asarray(a, np.int16) - np.asarray(b, np.int16),
                                   0, 255).astype(np.uint8))


def clip(m, keep):
    return Image.composite(m, Image.new("L", m.size, 0), keep)


def rim(dst, m, color, w, a=1.0, side=1):
    """মাস্কের কিনারা-ব্যান্ড; side=1 ডান, -1 বাঁ।"""
    b = m.filter(ImageFilter.GaussianBlur(max(0.8, w)))
    inner = b.point(lambda v: 255 if v > 190 else 0)
    band = sub(m, inner)
    if side:
        g = lin(m.size, (0, 0, 0), (255, 255, 255), ang=(0 if side > 0 else 180)).convert("L")
        keep = g.point(lambda v: 255 if v > 128 else 0)
        band = Image.composite(band, Image.new("L", m.size, 0), keep)
    paint(dst, band, color, a)
    return dst
