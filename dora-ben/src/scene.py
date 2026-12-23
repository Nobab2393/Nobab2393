#!/usr/bin/env python3
"""ডোরেমন বনাম বেন টেন — 2D cel-shaded rooftop fight renderer (1080×1920, 24fps).

সব prop/timing কোডের buildDoraBen() থেকে নেওয়া (anchors timeline.json-এ),
VO-র এনভেলপ থেকে ঠোঁট (vo-env.json)।
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(os.path.dirname(ROOT), "stickman-studio"))
import bntext  # noqa: E402

W, H = 1080, 1920
OUT = (18, 14, 24)
TL = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
A = TL["anchors"]
FPS = TL["fps"]
DUR = TL["duration"]
LINES = {l["id"]: l for l in TL["lines"]}
ENV = json.load(open(os.path.join(ROOT, "src", "vo-env.json")))

DORAEMON_BLUE = (30, 155, 224)
BEN_JACKET = (58, 132, 74)
SKIN = (240, 201, 166)
CRYSTAL = (255, 95, 199)
GREEN = (57, 255, 106)
CYAN = (58, 160, 255)
PINK = (255, 143, 199)
PURPLE = (93, 46, 143)


# ───────────────────────── math ─────────────────────────
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def lerp(a, b, u):
    return a + (b - a) * u


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 2


def darker(c, k=0.72):
    return tuple(int(v * k) for v in c[:3])


# ───────────────────────── camera ─────────────────────────
CAM_KEYS = []  # (t, cx, cy, z, cut)


def _init_cam():
    d = A
    keys = [
        (0, 520, 980, 1.20, False),
        (d["dialAt"], 648, 1000, 1.62, False),
        (d["transformAt"], 640, 940, 1.6, True),
        (d["chromaAt"], 620, 920, 1.45, False),
        (d["beamAt"], 540, 980, 1.25, False),
        (d["pocketAt"], 380, 1040, 1.8, True),
        (d["doorAt"], 460, 960, 1.4, False),
        (d["reflectAt"], 620, 960, 1.55, False),
        (d["miniAt"], 380, 1040, 2.0, True),
        (d["closeupAt"], 700, 830, 2.05, False),
        (d["silenceAt"], 700, 830, 2.25, False),
        (d["revealAt"], 560, 950, 1.7, True),
        (d["friendAt"], 540, 960, 1.3, False),
        (d["cardAt"], 540, 960, 1.0, True),
    ]
    CAM_KEYS.extend(keys)


_init_cam()


def cam_at(t):
    keys = CAM_KEYS
    if t <= keys[0][0]:
        k = keys[0]
        return k[1], k[2], k[3]
    for i in range(len(keys) - 1):
        t0, cx0, cy0, z0, _ = keys[i]
        t1, cx1, cy1, z1, cut = keys[i + 1]
        if t0 <= t < t1:
            u = (t - t0) / max(1e-6, t1 - t0)
            if cut and u < 0.035:      # hard cut: সঙ্গে সঙ্গে নতুন ফ্রেম
                return cx1, cy1, z1
            u = smooth(u) * 0.5 + u * 0.5
            return lerp(cx0, cx1, u), lerp(cy0, cy1, u), lerp(z0, z1, u)
    k = keys[-1]
    return k[1], k[2], k[3]


def shake_at(t):
    amp = 0.0
    for tt, dur, a in ((A["transformAt"], 0.7, 24), (A["beamAt"], 0.9, 18),
                       (A["doorAt"], 0.4, 12), (A["reflectAt"], 0.6, 22),
                       (A["revealAt"], 0.6, 16)):
        if tt <= t < tt + dur:
            u = (t - tt) / dur
            amp = max(amp, a * (1 - u) ** 1.5)
    if amp <= 0:
        return 0.0, 0.0
    return (math.sin(t * 91.3) * amp, math.cos(t * 77.7) * amp * 0.8)


class Cam:
    def __init__(self, t):
        self.cx, self.cy, self.z = cam_at(t)
        sx, sy = shake_at(t)
        self.ox = W / 2 + sx
        self.oy = H / 2 + sy

    def p(self, x, y):
        return ((x - self.cx) * self.z + self.ox, (y - self.cy) * self.z + self.oy)

    def s(self, v):
        return v * self.z

    # ---- primitives (world coords) ----
    def poly(self, d, pts, fill, outline=None, width=0.0):
        sp = [self.p(x, y) for x, y in pts]
        d.polygon(sp, fill=fill, outline=outline, width=int(width) if width else 0)

    def ell(self, d, cx, cy, rx, ry, fill, outline=None, width=0.0, start=0, end=360):
        x0, y0 = self.p(cx - rx, cy - ry)
        x1, y1 = self.p(cx + rx, cy + ry)
        d.ellipse([x0, y0, x1, y1], fill=fill, outline=outline,
                  width=int(width) if width else 0)
        if start or end != 360:
            pass

    def line(self, d, pts, color, width=8):
        sp = [self.p(x, y) for x, y in pts]
        d.line(sp, fill=color, width=max(1, int(self.s(width))), joint="curve")

    def rect(self, d, x0, y0, x1, y1, fill, outline=None, width=0.0, r=0):
        a = self.p(x0, y0)
        b = self.p(x1, y1)
        d.rectangle([a, b], fill=fill, outline=outline,
                    width=int(width) if width else 0)


def cel_poly(cam, d, pts, base, ow=8, shift=(8, 10), outline=OUT):
    sh = [(x + shift[0], y + shift[1]) for x, y in pts]
    cam.poly(d, sh, darker(base), outline, ow)
    cam.poly(d, pts, base, outline, ow)


def cel_ell(cam, d, cx, cy, rx, ry, base, ow=7, shift=(7, 9), outline=OUT):
    cam.ell(d, cx + shift[0], cy + shift[1], rx, ry, darker(base), outline, ow)
    cam.ell(d, cx, cy, rx, ry, base, outline, ow)


def capsule(cam, d, p0, p1, w, base, ow=7, outline=OUT, shadow=True):
    x0, y0 = p0
    x1, y1 = p1
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L * w / 2, dx / L * w / 2
    pts = [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]
    if shadow:
        cam.poly(d, pts, darker(base), outline, ow)
        for cx_, cy_ in (p0, p1):
            cam.ell(d, cx_, cy_, w / 2, w / 2, darker(base), outline, ow)
        pts = [(x + 6, y + 7) for x, y in pts]
    cam.poly(d, pts, base, outline, ow)
    for cx_, cy_ in (p0, p1):
        cam.ell(d, cx_ + (6 if shadow else 0), cy_ + (7 if shadow else 0), w / 2, w / 2, base, outline, ow)


# ───────────────────────── background ─────────────────────────
_SKY = None


def sky_img():
    global _SKY
    if _SKY is not None:
        return _SKY
    im = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(im)
    stops = [(0.0, (26, 15, 40)), (0.22, (58, 24, 56)), (0.40, (122, 44, 74)),
             (0.50, (168, 69, 84)), (0.58, (214, 110, 84)), (0.66, (150, 70, 76)),
             (0.78, (58, 34, 52)), (1.0, (26, 20, 36))]
    for y in range(H):
        u = y / H
        for i in range(len(stops) - 1):
            if stops[i][0] <= u <= stops[i + 1][0]:
                f = (u - stops[i][0]) / (stops[i + 1][0] - stops[i][0] + 1e-9)
                c = tuple(int(lerp(stops[i][1][k], stops[i + 1][1][k], f)) for k in range(3))
                d.line([(0, y), (W, y)], fill=c)
                break
    _SKY = im.filter(ImageFilter.GaussianBlur(1.2))
    return _SKY


def draw_world(cam, d, t):
    cam.ell(d, 560, 900, 900, 900, (255, 160, 110))     # মৃদু গ্লো
    # সূর্য
    cam.ell(d, 815, 560, 210, 210, (255, 190, 120))
    cam.ell(d, 815, 560, 150, 150, (255, 214, 140))
    # মেঘের স্ট্রিপ
    for i, (yy, ww, al) in enumerate(((520, 460, 60), (610, 620, 46), (700, 520, 34))):
        cam.ell(d, 780 - i * 120, yy, ww, 42, (255, 205, 165))
    # স্কাইলাইন
    rnd = np.random.default_rng(11)
    x = -180
    while x < 1260:
        bw = int(rnd.integers(90, 190))
        bh = int(rnd.integers(220, 620))
        top = 1180 - bh
        cam.rect(d, x, top, x + bw, 1300, (34, 24, 44))
        # উইন্ডো
        cols = max(1, bw // 46)
        rows = max(1, bh // 60)
        for cxi in range(cols):
            for ryi in range(rows):
                lit = ((cxi * 7 + ryi * 13 + int(x)) % 5) < 2
                if lit:
                    wx = x + 14 + cxi * 46
                    wy = top + 18 + ryi * 60
                    cam.rect(d, wx, wy, wx + 20, wy + 28, (255, 208, 122))
        x += bw + int(rnd.integers(8, 26))
    # দূরের কুয়াশা
    cam.rect(d, -400, 1060, 1500, 1310, (120, 62, 84))

    # ছাদ
    cam.rect(d, -400, 1288, 1500, 2200, (44, 34, 54))
    cam.rect(d, -400, 1288, 1500, 1330, (74, 58, 84))
    cam.rect(d, -400, 1330, 1500, 1362, (28, 22, 36))
    # ফাটল
    for i in range(7):
        sx = -120 + i * 190
        cam.line(d, [(sx, 1330), (sx + 40, 1420), (sx + 12, 1520), (sx + 70, 1620)],
                 (30, 24, 40), 7)
    # প্যারাপেট + রেলিং
    cam.rect(d, -400, 1216, 1500, 1292, (58, 44, 66))
    cam.rect(d, -400, 1216, 1500, 1234, (86, 66, 92))
    for px in range(-360, 1480, 120):
        cam.rect(d, px, 1120, px + 14, 1226, (52, 40, 60))
    cam.rect(d, -400, 1104, 1500, 1124, (70, 54, 78))
    # পানির ট্যাংক (ডানে-পিছনে)
    cam.rect(d, 940, 880, 1180, 1120, (52, 40, 62))
    cam.ell(d, 1060, 880, 120, 40, (72, 56, 84))
    cam.rect(d, 1006, 1120, 1022, 1290, (44, 32, 52))
    cam.rect(d, 1098, 1120, 1114, 1290, (44, 32, 52))
    # অ্যান্টেনা
    cam.line(d, [(150, 1290), (150, 900)], (40, 30, 50), 9)
    cam.line(d, [(96, 972), (204, 972)], (40, 30, 50), 7)
    cam.line(d, [(110, 1040), (190, 1040)], (40, 30, 50), 6)
    # AC ইউনিট (বাঁয়ে)
    cam.rect(d, -80, 1150, 170, 1290, (62, 50, 70))
    cam.ell(d, 45, 1220, 52, 52, (40, 32, 50))
    for i in range(3):
        cam.line(d, [(-60, 1170 + i * 20), (150, 1170 + i * 20)], (46, 36, 58), 5)


# ───────────────────────── characters ─────────────────────────
def viseme_at(t):
    i = int(max(0, min(len(ENV["jaw"]) - 1, round(t * ENV["fps"]))))
    return ENV["vis"][i], ENV["jaw"][i]


def blink_at(t, extra):
    for b in extra:
        if b - 0.06 <= t <= b + 0.06:
            return True
    ph = (t * 1.0) % 3.4
    return 0.0 <= ph < 0.11


def draw_ben(cam, d, t, x, y, s, emo, pose, mouth, jaw, blink, omni_glow):
    # পা
    cel_poly(cam, d, [(x - 72 * s, y + 118 * s), (x - 20 * s, y + 118 * s),
                      (x - 26 * s, y + 322 * s), (x - 78 * s, y + 322 * s)], (58, 42, 30), 9)
    cel_poly(cam, d, [(x + 18 * s, y + 118 * s), (x + 70 * s, y + 118 * s),
                      (x + 78 * s, y + 322 * s), (x + 26 * s, y + 322 * s)], (50, 36, 26), 9)
    # জুতা
    cel_poly(cam, d, [(x - 86 * s, y + 318 * s), (x - 18 * s, y + 318 * s),
                      (x - 14 * s, y + 362 * s), (x - 96 * s, y + 362 * s)], (26, 22, 30), 8)
    cel_poly(cam, d, [(x + 16 * s, y + 318 * s), (x + 84 * s, y + 318 * s),
                      (x + 98 * s, y + 362 * s), (x + 12 * s, y + 362 * s)], (26, 22, 30), 8)

    # টি-শার্ট torso
    cel_poly(cam, d, [(x - 78 * s, y - 96 * s), (x + 78 * s, y - 96 * s),
                      (x + 64 * s, y + 150 * s), (x - 64 * s, y + 150 * s)], (238, 238, 240), 10)
    # সবুজ জ্যাকেট (দুই পাশ)
    cel_poly(cam, d, [(x - 84 * s, y - 100 * s), (x - 30 * s, y - 104 * s),
                      (x - 34 * s, y + 150 * s), (x - 74 * s, y + 150 * s)], BEN_JACKET, 9)
    cel_poly(cam, d, [(x + 30 * s, y - 104 * s), (x + 86 * s, y - 100 * s),
                      (x + 76 * s, y + 150 * s), (x + 36 * s, y + 150 * s)], BEN_JACKET, 9)
    # বেল্ট
    cam.rect(d, x - 62 * s, y + 120 * s, x + 64 * s, y + 152 * s, (40, 34, 44), OUT, 7)

    # হাত (pose অনুযায়ী কাঁধ → কনুই → হাত)
    poses = {
        "clench": ((-96, -60), (-140, 40), (-120, 130), (108, -60), (150, 30), (128, 120)),
        "pointRed": ((-96, -66), (-150, 20), (-160, 120), (104, -70), (152, 10), (150, 96)),
        "freezeAir": ((-100, -96), (-160, -150), (-140, -220), (104, -96), (168, -150), (150, -214)),
        "gasp": ((-96, -50), (-150, 26), (-110, -6), (100, -50), (152, 26), (112, -6)),
        "chin": ((-96, -50), (-140, 30), (-96, 66), (96, -80), (120, -130), (60, -176)),
        "chest": ((-96, -40), (-130, 50), (-60, 62), (96, -40), (130, 50), (60, 62)),
    }
    p = poses.get(pose, poses["clench"])
    for side in (0, 1):
        sh = (x + p[side * 3][0] * s, y + p[side * 3][1] * s)
        el = (x + p[side * 3 + 1][0] * s, y + p[side * 3 + 1][1] * s)
        hd = (x + p[side * 3 + 2][0] * s, y + p[side * 3 + 2][1] * s)
        capsule(cam, d, sh, el, 46 * s, BEN_JACKET, 9, outline=None)
        capsule(cam, d, el, hd, 40 * s, BEN_JACKET, 9, outline=None)
        cel_ell(cam, d, hd[0], hd[1], 26 * s, 26 * s, SKIN, 7)

    # Omnitrix — বাঁ হাতের কবজিতে
    bx, by = x + p[2][0] * s, y + p[2][1] * s
    cam.rect(d, bx - 30 * s, by - 34 * s, bx + 30 * s, by + 34 * s, (24, 30, 26), OUT, 7)
    cam.ell(d, bx, by, 27 * s, 27 * s, (14, 40, 22) if omni_glow < 0.2 else GREEN, OUT, 7)
    cam.poly(d, [(bx, by - 17 * s), (bx + 15 * s, by), (bx, by + 17 * s), (bx - 15 * s, by)],
             (240, 255, 240) if omni_glow > 0.2 else (60, 120, 70), None)
    d._omni = (bx, by)

    # গলা + মাথা
    cam.rect(d, x - 26 * s, y - 122 * s, x + 26 * s, y - 86 * s, darker(SKIN, 0.88), OUT, 7)
    hy = y - 196 * s
    hr = 92 * s
    cel_ell(cam, d, x, hy, hr, hr * 1.02, SKIN, 10)
    # কান
    cel_ell(cam, d, x - hr * 0.98, hy + 6 * s, 18 * s, 24 * s, SKIN, 7)
    cel_ell(cam, d, x + hr * 0.98, hy + 6 * s, 18 * s, 24 * s, SKIN, 7)
    # চুল
    hair = [(x - hr * 1.02, hy - hr * 0.10), (x - hr * 0.94, hy - hr * 0.72),
            (x - hr * 0.40, hy - hr * 1.14), (x + hr * 0.22, hy - hr * 1.16),
            (x + hr * 0.80, hy - hr * 0.80), (x + hr * 1.02, hy - hr * 0.16),
            (x + hr * 0.72, hy - hr * 0.30), (x + hr * 0.30, hy - hr * 0.52),
            (x - hr * 0.20, hy - hr * 0.44), (x - hr * 0.70, hy - hr * 0.24)]
    cel_poly(cam, d, hair, (60, 38, 24), 9)
    for tx_, ty_, tw_, th_ in ((-0.55, -1.24, 0.22, 0.34), (-0.05, -1.34, 0.22, 0.32),
                               (0.5, -1.20, 0.2, 0.3)):
        cam.poly(d, [(x + tx_ * hr, hy + ty_ * hr),
                     (x + (tx_ + tw_ / 2) * hr, hy + (ty_ - th_) * hr),
                     (x + (tx_ + tw_) * hr, hy + ty_ * hr)], (60, 38, 24), OUT, 8)
    # ভুরু
    bt = (x - 46 * s, hy - 26 * s)
    brow_lift = {"shocked": -16, "angry": 10, "fear": -12, "thinking": -6, "happy": -8}.get(emo, 0)
    ang = {"angry": 1, "thinking": 0.4}.get(emo, 0)
    for sgn in (-1, 1):
        cam.line(d, [(bt[0] + sgn * 40 * s, bt[1] + (brow_lift + ang * 8) * s),
                     (bt[0] + sgn * 8 * s, bt[1] + (brow_lift - ang * 10) * s)],
                 (44, 28, 18), 9)
    # চোখ
    eh = 4 if blink else (30 if emo == "shocked" else 24)
    for sgn in (-1, 1):
        ex = x + sgn * 34 * s
        cam.ell(d, ex, hy - 2 * s, 26 * s, eh * s, (252, 252, 252), OUT, 6)
        if not blink:
            pr = 10 if emo in ("shocked", "fear") else 12
            cam.ell(d, ex + (6 if emo == "thinking" else 0) * s, hy - 2 * s, pr * s, pr * s, (26, 22, 32))
            cam.ell(d, ex + 3 * s, hy - 7 * s, 4 * s, 4 * s, (255, 255, 255))
    # নাক
    cam.line(d, [(x + 4 * s, hy + 24 * s), (x - 4 * s, hy + 34 * s)], darker(SKIN, 0.62), 6)
    # মুখ (ভিসিমে)
    my = hy + 52 * s
    mw = 34 * s
    if jaw < 0.10:
        cam.line(d, [(x - mw, my), (x - mw * 0.4, my + 6 * s),
                     (x + mw * 0.4, my + 6 * s), (x + mw, my)], OUT, 7)
    else:
        oh = (4 + 26 * jaw) * s
        ow = mw * (1.2 if mouth == "EE" else 1.0 if mouth == "AA" else 0.8)
        cam.ell(d, x, my + oh * 0.30, ow, oh * 0.72, (60, 20, 26), OUT, 7)
        if mouth in ("AA", "EE"):
            cam.rect(d, x - ow * 0.62, my - oh * 0.18, x + ow * 0.62, my - oh * 0.02,
                     (252, 252, 252), None, 0)


def draw_doraemon(cam, d, t, x, y, s, pocket_glow, mini, air, happy):
    # পা
    for sgn in (-1, 1):
        cel_ell(cam, d, x + sgn * 96 * s, y + 296 * s, 74 * s, 46 * s, (250, 250, 252), 9)
    # শরীর
    cel_ell(cam, d, x, y + 90 * s, 150 * s, 176 * s, DORAEMON_BLUE, 11)
    # পেট
    cel_ell(cam, d, x, y + 116 * s, 112 * s, 132 * s, (252, 252, 254), 9)
    # পকেট (অর্ধবৃত্ত)
    cam.ell(d, x, y + 96 * s, 84 * s, 60 * s, (238, 240, 246), OUT, 8)
    # হাত
    cel_ell(cam, d, x - 148 * s, y + 118 * s, 42 * s, 42 * s, DORAEMON_BLUE, 9)
    if air > 0:
        cel_ell(cam, d, x + 176 * s, y + 20 * s, 44 * s, 44 * s, DORAEMON_BLUE, 9)
        # বাতাসের কামান
        cam.rect(d, x + 190 * s, y - 40 * s, x + 320 * s, y + 40 * s, (206, 216, 227), OUT, 9, 24)
        for i in range(3):
            r = (36 + i * 28 + (t * 90) % 26) * s
            cam.ell(d, x + 360 * s + i * 62 * s, y - 6 * s - i * 16 * s, r, r,
                    None, (196, 233, 255), 9)
    else:
        cel_ell(cam, d, x + 148 * s, y + 126 * s, 42 * s, 42 * s, DORAEMON_BLUE, 9)
    # ঘাড় + মাথা
    cel_ell(cam, d, x, y - 96 * s, 96 * s, 60 * s, DORAEMON_BLUE, 9)
    cam.rect(d, x - 60 * s, y - 130 * s, x + 60 * s, y - 60 * s, DORAEMON_BLUE, OUT, 9)
    cel_ell(cam, d, x, y - 208 * s, 166 * s, 158 * s, DORAEMON_BLUE, 12)
    # মুখ (সাদা)
    cel_ell(cam, d, x, y - 156 * s, 128 * s, 114 * s, (253, 253, 255), 9)
    # চোখ
    for sgn in (-1, 1):
        cam.ell(d, x + sgn * 40 * s, y - 258 * s, 36 * s, 46 * s, (255, 255, 255), OUT, 9)
        cam.ell(d, x + sgn * 30 * s, y - 258 * s, 13 * s, 16 * s, (26, 22, 32))
        cam.ell(d, x + sgn * 30 * s + 4 * s, y - 264 * s, 4.5 * s, 4.5 * s, (255, 255, 255))
    # নাক
    cel_ell(cam, d, x, y - 214 * s, 22 * s, 22 * s, (226, 60, 60), 8)
    cam.ell(d, x - 6 * s, y - 220 * s, 6 * s, 6 * s, (255, 170, 170))
    # গোঁফ
    for sgn in (-1, 1):
        for i in range(3):
            cam.line(d, [(x + sgn * 24 * s, y - 200 * s + i * 12 * s),
                         (x + sgn * 108 * s, y - 214 * s + i * 20 * s)], OUT, 6)
    # মুখের হাসি
    if happy:
        cam.line(d, [(x - 54 * s, y - 160 * s), (x, y - 112 * s), (x + 54 * s, y - 160 * s)], OUT, 8)
    else:
        cam.line(d, [(x - 46 * s, y - 150 * s), (x, y - 136 * s), (x + 46 * s, y - 150 * s)], OUT, 8)
    # কলার + ঘণ্টা
    cam.rect(d, x - 118 * s, y - 116 * s, x + 118 * s, y - 84 * s, (226, 60, 60), OUT, 9, 18)
    cel_ell(cam, d, x, y - 74 * s, 34 * s, 34 * s, (255, 208, 64), 8)
    cam.ell(d, x, y - 70 * s, 12 * s, 12 * s, (200, 150, 40))
    # পকেটের আলো
    if pocket_glow > 0:
        cam.ell(d, x, y + 96 * s, 118 * s * pocket_glow, 92 * s * pocket_glow, (255, 246, 201))
    if mini > 0:
        mx, my = x + 96 * s, y + 150 * s
        cam.ell(d, mx, my, 62 * s * mini, 62 * s * mini, (39, 255, 106))
        cam.rect(d, mx - 20 * s, my - 74 * s, mx + 20 * s, my + 74 * s, (23, 37, 28), OUT, 6)
        cam.ell(d, mx, my, 44 * s, 44 * s, (12, 43, 22), (57, 255, 106), 9)
        cam.poly(d, [(mx, my - 28 * s), (mx + 20 * s, my), (mx, my + 28 * s), (mx - 20 * s, my)],
                 (57, 255, 106), None)


def draw_chromastone(cam, d, t, x, y, s, emo, jaw, mouth, blink):
    # পা
    for sgn in (-1, 1):
        cel_poly(cam, d, [(x + sgn * 74 * s - 42 * s, y + 300 * s),
                          (x + sgn * 74 * s + 42 * s, y + 300 * s),
                          (x + sgn * 82 * s + 50 * s, y + 368 * s),
                          (x + sgn * 82 * s - 48 * s, y + 368 * s)], (52, 28, 78), 9)
    # কাঁধ + শরীর
    cel_poly(cam, d, [(x - 150 * s, y - 60 * s), (x - 120 * s, y + 316 * s),
                      (x + 120 * s, y + 316 * s), (x + 150 * s, y - 60 * s)], (61, 32, 90), 11)
    cam.poly(d, [(x - 150 * s, y - 60 * s), (x - 96 * s, y - 116 * s),
                 (x + 96 * s, y - 116 * s), (x + 150 * s, y - 60 * s)], (74, 37, 117), OUT, 9)
    # বুকে গোলাপি ক্রিস্টাল
    cam.poly(d, [(x, y - 70 * s), (x + 62 * s, y + 50 * s), (x, y + 200 * s),
                 (x - 62 * s, y + 50 * s)], CRYSTAL, OUT, 8)
    cam.poly(d, [(x, y - 46 * s), (x + 28 * s, y + 50 * s), (x, y + 156 * s),
                 (x - 28 * s, y + 50 * s)], (255, 178, 226), None)
    # হাত
    for sgn in (-1, 1):
        capsule(cam, d, (x + sgn * 128 * s, y - 40 * s), (x + sgn * 186 * s, y + 150 * s),
                60 * s, (61, 32, 90), 9)
        cam.poly(d, [(x + sgn * 214 * s, y + 92 * s), (x + sgn * 186 * s, y + 150 * s),
                     (x + sgn * 158 * s, y + 92 * s)], CRYSTAL, OUT, 6)
    # কাঁধের ক্রিস্টাল
    cam.poly(d, [(x - 160 * s, y - 70 * s), (x - 116 * s, y - 196 * s), (x - 68 * s, y - 56 * s)],
             CRYSTAL, OUT, 7)
    cam.poly(d, [(x + 160 * s, y - 70 * s), (x + 116 * s, y - 196 * s), (x + 68 * s, y - 56 * s)],
             CRYSTAL, OUT, 7)
    # ঘাড় + মাথা
    cam.rect(d, x - 32 * s, y - 156 * s, x + 32 * s, y - 110 * s, (52, 28, 78), OUT, 8)
    hy = y - 250 * s
    cel_ell(cam, d, x, hy, 104 * s, 100 * s, (74, 37, 117), 10)
    # মাথার ক্রিস্টাল মুকুট
    cam.poly(d, [(x, hy - 190 * s), (x + 40 * s, hy - 112 * s), (x - 40 * s, hy - 112 * s)],
             CRYSTAL, OUT, 7)
    cam.poly(d, [(x - 86 * s, hy - 74 * s), (x - 118 * s, hy - 150 * s), (x - 52 * s, hy - 96 * s)],
             CRYSTAL, OUT, 6)
    cam.poly(d, [(x + 86 * s, hy - 74 * s), (x + 118 * s, hy - 150 * s), (x + 52 * s, hy - 96 * s)],
             CRYSTAL, OUT, 6)
    # সবুজ চোখ
    eh = 3 if blink else 18
    for sgn in (-1, 1):
        cam.ell(d, x + sgn * 40 * s, hy - 8 * s, 26 * s, eh * s, GREEN, None)
    # মুখ
    my = hy + 46 * s
    if jaw < 0.10:
        cam.line(d, [(x - 42 * s, my), (x + 42 * s, my)], OUT, 7)
    else:
        oh = (4 + 24 * jaw) * s
        cam.ell(d, x, my + oh * 0.3, 44 * s * (1.1 if mouth == "EE" else 1), oh * 0.7,
                (30, 8, 34), OUT, 6)


# ───────────────────────── FX ─────────────────────────
def glow(layer, cam, x, y, r, color, alpha=170):
    d = ImageDraw.Draw(layer)
    cx, cy = cam.p(x, y)
    rr = cam.s(r)
    d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=color + (alpha,))


def fx_transform(cam, layer, d, t, at, green=GREEN):
    u = clamp((t - at) / 0.9)
    if u <= 0 or u >= 1:
        return
    r = 120 + 520 * ease_out(u)
    glow(layer, cam, 700, 940, r * 1.2, green, int(120 * (1 - u) ** 1.5))
    dd = ImageDraw.Draw(layer)
    cx, cy = cam.p(700, 940)
    for i in range(12):
        a = (i / 12) * math.tau + t * 3
        x2 = cx + math.cos(a) * cam.s(r * 1.5)
        y2 = cy + math.sin(a) * cam.s(r * 1.5)
        dd.line([(cx, cy), (x2, y2)], fill=green + (int(170 * (1 - u)),),
                width=max(2, int(cam.s(18 * (1 - u)))))
    dd.ellipse([cx - cam.s(r * 0.55), cy - cam.s(r * 0.55),
                cx + cam.s(r * 0.55), cy + cam.s(r * 0.55)],
               fill=(214, 255, 216, int(210 * (1 - u))))


def fx_beam(cam, layer, d, t, a, b, w=46, color=PINK, core=(255, 214, 242)):
    glow(layer, cam, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, color, 0)
    pa, pb = cam.p(*a), cam.p(*b)
    dd = ImageDraw.Draw(layer)
    pulse = 0.65 + 0.35 * math.sin(t * 22)
    dd.line([pa, pb], fill=color + (150,), width=max(3, int(cam.s(w * 1.6 * pulse))))
    dd.line([pa, pb], fill=core + (235,), width=max(2, int(cam.s(w * 0.55))))
    for i in range(1, 6):
        f = i / 6
        px = lerp(pa[0], pb[0], f)
        py = lerp(pa[1], pb[1], f) + math.sin(t * 18 + i) * cam.s(14)
        r = cam.s(9 + 4 * math.sin(t * 14 + i))
        dd.ellipse([px - r, py - r, px + r, py + r], fill=(255, 170, 220, 230))


def fx_dust(cam, d, t, n=46):
    rnd = np.random.default_rng(5)
    for i in range(n):
        x0 = float(rnd.integers(-200, 1300))
        y0 = float(rnd.integers(900, 1500))
        sp = 0.3 + (i % 7) * 0.12
        x = x0 + math.sin(t * sp + i) * 40
        y = y0 - (t * 14 * sp) % 420
        r = 2.2 + (i % 4) * 1.4
        cam.ell(d, x, y, r * 3, r * 3, (255, 226, 190))


# ───────────────────────── text ─────────────────────────
_TEXT_CACHE = {}


def text_img(txt, size, color, weight=800):
    key = (txt, size, color, weight)
    if key in _TEXT_CACHE:
        return _TEXT_CACHE[key]
    im = bntext.render(txt, size, color, weight=weight)
    _TEXT_CACHE[key] = im
    return im


def fit_size(txt, size, maxw):
    w = bntext.width(txt, size)
    if w <= maxw:
        return size
    return max(22, int(size * maxw / w))


def draw_text(canvas, txt, size, color, cx, cy, weight=800, shadow=True, alpha=255):
    im = text_img(txt, size, color, weight)
    if alpha < 255:
        im = im.copy()
        a = im.split()[-1].point(lambda v: int(v * alpha / 255))
        im.putalpha(a)
    x = int(cx - im.width / 2)
    y = int(cy - im.height / 2)
    if shadow:
        sh = text_img(txt, size, (10, 8, 14), weight)
        if alpha < 255:
            sh = sh.copy()
            a = sh.split()[-1].point(lambda v: int(v * alpha / 255))
            sh.putalpha(a)
        for dx, dy in ((3, 5),):
            canvas.alpha_composite(sh, (x + dx, y + dy))
    canvas.alpha_composite(im, (x, y))


def draw_subtitle(canvas, l, t):
    """কোডের সাবটাইটেল টেক্সট + হলুদ key highlight, ক্লজ-ভিত্তিক চাঙ্ক।"""
    full = l["text"]
    dur = l["dur"]
    local = clamp((t - l["start"]) / max(0.1, dur))
    parts = [p for p in full.replace("—", "—").split("। ") if p]
    if len(parts) > 1 and dur > 3.4:
        weights = [len(p) + 8 for p in parts]
        tot = sum(weights)
        acc, cur = 0.0, parts[-1]
        for i, p in enumerate(parts):
            s0 = acc / tot
            acc += weights[i]
            if local <= acc / tot:
                cur = p
                break
        full = cur
    size = 60
    maxw = 930
    words = full.split()
    lines, line = [], ""
    for w in words:
        test = (line + " " + w).strip()
        if bntext.width(test, size) > maxw and line:
            lines.append(line)
            line = w
        else:
            line = test
    if line:
        lines.append(line)
    lines = lines[-2:]
    y0 = 1660 - (len(lines) - 1) * 76
    keys = l["keys"]
    for i, ln in enumerate(lines):
        draw_subtitle_line(canvas, ln, size, 540, y0 + i * 76, keys)


def draw_subtitle_line(canvas, ln, size, cx, cy, keys):
    toks, cur, i = [], "", 0
    hit = None
    while i < len(ln):
        matched = None
        for k in keys:
            if k and ln.startswith(k, i):
                matched = k
                break
        if matched:
            if cur:
                toks.append((cur, False))
                cur = ""
            toks.append((matched, True))
            i += len(matched)
        else:
            cur += ln[i]
            i += 1
    if cur:
        toks.append((cur, False))
    widths = [bntext.width(tx, size) for tx, _ in toks]
    total = sum(widths)
    x = cx - total / 2
    for (tx, hl), wd in zip(toks, widths):
        draw_text(canvas, tx, size, (250, 204, 21) if hl else (255, 255, 255),
                  x + wd / 2, cy, 800)
        x += wd


# ───────────────────────── main frame ─────────────────────────
def props_at(t):
    d = A
    silent = d["silenceAt"] <= t < d["revealAt"]
    transformed = t >= d["chromaAt"]
    loop = LINES["c3"]
    a2 = LINES["a2"]
    p = {}
    p["silent"] = silent
    p["endCard"] = smooth((t - d["cardAt"]) / 0.5)
    p["omnitrix"] = smooth((t - d["dialAt"]) / 0.4) if t < d["transformAt"] else clamp(1 - (t - d["transformAt"]) / 0.6)
    p["transform"] = smooth((t - d["transformAt"]) / 0.25) if d["transformAt"] <= t < d["chromaAt"] + 0.4 else 0
    p["chromastone"] = smooth((t - d["chromaAt"]) / 0.5) if transformed else 0
    p["hookText"] = clamp(1 - max(0.0, t - a2["end"]) / 0.5) if t >= d["hookTextAt"] else 0
    mini_at = d["miniAt"]
    p["pocketGlow"] = smooth((t - (mini_at if t >= mini_at else d["pocketAt"])) / 0.4) if (d["pocketAt"] <= t < d["doorAt"] + 1.2 or t >= mini_at) else 0
    p["airCannon"] = 1 if d["pocketAt"] <= t < d["doorAt"] else 0
    p["beam"] = 1 if (d["beamAt"] <= t < d["pocketAt"]) or (d["reflectAt"] <= t < d["reflectAt"] + 1.1) else 0
    p["reflectDoor"] = smooth((t - d["doorAt"]) / 0.5) if d["doorAt"] <= t < mini_at else 0
    p["openLoopText"] = smooth((t - d["loopTextAt"]) / 0.4) if d["loopTextAt"] <= t < mini_at else 0
    p["miniOmnitrix"] = smooth((t - mini_at) / 0.6)
    p["bothGlow"] = smooth((t - d["friendAt"]) / 0.8)
    p["loopCard"] = smooth((t - d["cardAt"]) / 0.5)
    p["glitch"] = 1 if (d["transformAt"] < t < d["transformAt"] + 0.5) or (d["revealAt"] < t < d["revealAt"] + 0.4) else 0
    return p


def emo_at(t):
    d = A
    keys = [(0, "angry"), (d["dialAt"], "shocked"), (LINES["a2"]["start"] + 0.6, "thinking"),
            (d["transformAt"], "shocked"), (d["chromaAt"], "angry"), (d["beamAt"], "angry"),
            (d["pocketAt"], "shocked"), (d["doorAt"], "fear"), (d["reflectAt"], "shocked"),
            (LINES["c3"]["start"], "thinking"), (d["miniAt"], "shocked"),
            (d["revealAt"], "shocked"), (d["friendAt"], "happy")]
    e = "angry"
    for tt, ee in keys:
        if t >= tt:
            e = ee
    return e


def pose_at(t):
    d = A
    keys = [(0, "clench"), (d["dialAt"], "pointRed"), (d["transformAt"], "freezeAir"),
            (d["chromaAt"], "clench"), (d["beamAt"], "clench"), (d["pocketAt"], "gasp"),
            (d["doorAt"], "freezeAir"), (d["reflectAt"], "gasp"), (d["miniAt"], "chin"),
            (d["revealAt"], "gasp"), (d["friendAt"], "chest")]
    p = "clench"
    for tt, pp in keys:
        if t >= tt:
            p = pp
    return p


def _mk_post():
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W / 2) / (W * 0.80)) ** 2 + ((yy - H * 0.46) / (H * 0.80)) ** 2)
    v = np.clip((r - 0.55) / 0.95, 0, 1) ** 1.5
    return (1 - 0.55 * v)[..., None].astype(np.float32)


_VIG = _mk_post()
_GRAIN = [np.random.default_rng(90 + k).normal(0, 4.2, (H, W, 1)).astype(np.int16) for k in range(4)]
BLINKS = []


def _init_blinks():
    d = A
    BLINKS.extend([d["dialAt"] + 0.6, d["chromaAt"] + 0.4, d["beamAt"] + 0.5, d["pocketAt"] + 0.5,
                   d["doorAt"] + 0.5, d["reflectAt"] + 0.4, d["miniAt"] + 0.5, d["revealAt"] + 0.4])


_init_blinks()


def render(t, subs=True):
    p = props_at(t)
    cam = Cam(t)
    base = sky_img().convert("RGBA").copy()
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # sky+city camera-aware: স্কাই স্ক্রিন-ফিক্সড, বাকিটা world
    draw_world(cam, d, t)

    vis, jaw = viseme_at(t)
    blink = blink_at(t, BLINKS)
    emo = emo_at(t)
    pose = pose_at(t)

    # ডোরেমন
    draw_doraemon(cam, d, t, 300, 1010, 0.74, p["pocketGlow"], p["miniOmnitrix"],
                  p["airCannon"], happy=p["bothGlow"] > 0.3)

    # বেন / ক্রিস্টামস্টোন
    chroma = p["chromastone"]
    if chroma < 0.5:
        draw_ben(cam, d, t, 700, 960, 0.74, emo, pose, vis, jaw, blink, p["omnitrix"])
        globals()["_OMNI"] = getattr(d, "_omni", (787, 1031))
    else:
        draw_chromastone(cam, d, t, 700, 960, 0.80, emo, jaw, vis, blink)

    # আয়নার দরজা (beam reflect) — পেছনে
    if p["reflectDoor"] > 0:
        al = int(255 * clamp(p["reflectDoor"]))
        dx, dy = 545, 900
        cam.rect(d, dx - 105, dy - 300, dx + 105, dy + 260, (255, 143, 199, al))
        cam.rect(d, dx - 78, dy - 272, dx + 78, dy + 232, (42, 26, 74, al))
        cam.ell(d, dx, dy - 20, 96, 96, (122, 74, 255, int(120 * p["reflectDoor"])))
        cam.ell(d, dx + 62, dy, 15, 15, (255, 210, 63, al))

    base.alpha_composite(layer)

    # ── glow/FX layer ──
    fx = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ox, oy = globals().get("_OMNI", (787, 1031))
    if p["omnitrix"] > 0.02:
        glow(fx, cam, ox, oy, 70 * p["omnitrix"] + 30, GREEN, int(150 * p["omnitrix"]))
    if p["pocketGlow"] > 0.02:
        glow(fx, cam, 300, 1081, 100 * p["pocketGlow"], (255, 250, 214), int(190 * p["pocketGlow"]))
    if p["miniOmnitrix"] > 0.02:
        glow(fx, cam, 371, 1121, 85 * p["miniOmnitrix"], GREEN, int(150 * p["miniOmnitrix"]))
    if p["bothGlow"] > 0.02:
        glow(fx, cam, 700, 950, 230 * p["bothGlow"], CYAN, int(90 * p["bothGlow"]))
        glow(fx, cam, 300, 960, 210 * p["bothGlow"], GREEN, int(85 * p["bothGlow"]))
    if p["transform"] > 0:
        fx_transform(cam, fx, d, t, A["transformAt"])
    if p["beam"]:
        if A["beamAt"] <= t < A["pocketAt"]:
            fx_beam(cam, fx, d, t, (700, 1004), (392, 1010))
        else:
            fx_beam(cam, fx, d, t, (545, 780), (700, 990))
    fx = fx.filter(ImageFilter.GaussianBlur(12))
    base.alpha_composite(fx)
    # বেস শার্প FX (beam core)
    if p["beam"]:
        core = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        dd = ImageDraw.Draw(core)
        if A["beamAt"] <= t < A["pocketAt"]:
            fx_beam(cam, core, dd, t, (700, 1004), (392, 1010), w=16)
        else:
            fx_beam(cam, core, dd, t, (545, 780), (700, 990), w=16)
        base.alpha_composite(core)

    # ── text overlays ──
    if subs and p["hookText"] > 0.02:
        txt = "ডোরেমন বনাম বেন টেন — জিতবে কে?!"
        draw_text(base, txt, fit_size(txt, 76, 950), (255, 255, 255),
                  540, 250, alpha=int(255 * p["hookText"]))
    if subs and p["openLoopText"] > 0.02:
        txt = "কিন্তু পকেটে আরও একটা জিনিস ছিল..."
        draw_text(base, txt, fit_size(txt, 66, 900), (255, 210, 63),
                  540, 1440, alpha=int(255 * p["openLoopText"]))
    # সাবটাইটেল
    for l in (TL["lines"] if subs else []):
        if l["start"] <= t < l["end"] + 0.25:
            draw_subtitle(base, l, t)
            break

    if p["loopCard"] > 0.02:
        ov = Image.new("RGBA", (W, H), (18, 14, 36, int(235 * p["loopCard"])))
        base.alpha_composite(ov)
        a = int(255 * p["loopCard"])
        draw_text(base, "ডোরেমন", 108, CYAN, 540, 700, alpha=a)
        draw_text(base, "নাকি", 74, (255, 255, 255), 540, 830, alpha=a)
        draw_text(base, "বেন টেন?", 108, GREEN, 540, 960, alpha=a)
        dd = ImageDraw.Draw(base)
        dd.rounded_rectangle([140, 1080, 940, 1220], radius=42, fill=(180, 20, 30, a))
        draw_text(base, "এক শব্দে Comment করো!", 56, (255, 255, 255), 540, 1150, alpha=a)

    # ── post ──
    arr = np.asarray(base.convert("RGB"), dtype=np.int16)
    arr = (arr * _VIG).astype(np.int16)
    # গ্রেড: ঠান্ডা ছায়া, উষ্ণ আলো
    arr[..., 0] = np.clip(arr[..., 0] * 1.02, 0, 255)
    arr[..., 2] = np.clip(arr[..., 2] * 1.05 + 2, 0, 255)
    if p["glitch"]:
        a2 = arr.copy()
        arr[..., 0] = np.roll(a2[..., 0], 7, axis=1)
        arr[..., 2] = np.roll(a2[..., 2], -7, axis=1)
    # গ্রেইন (৪টা টাইল)
    arr = arr + _GRAIN[int(t / 2.0) % 4]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


if __name__ == "__main__":
    import sys
    t = float(sys.argv[1]) if len(sys.argv) > 1 else 3.0
    render(t).save(sys.argv[2] if len(sys.argv) > 2 else "/tmp/db.png")
    print("ok", t)
