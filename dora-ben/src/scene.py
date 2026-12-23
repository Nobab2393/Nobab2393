#!/usr/bin/env python3
"""ডোরেমন বনাম বেন টেন — 2D cel-shaded rooftop fight (1080×1920, 24fps) — v2.

কোডের buildDoraBen() টাইমিং/props/SFX (src/timeline.json), VO-এনভেলপ থেকে ঠোঁট।
v2: দুই চরিত্র একে-অন্যের দিকে মুখ করে, ফ্রেমিং ঠিক, নতুন মাউথ/বডি রিগ, portal+beam,
সাবটাইটেল প্লেট, নরম গ্রেইন।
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
OUT = (22, 16, 28)
TL = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
A = TL["anchors"]
FPS = TL["fps"]
DUR = TL["duration"]
LINES = {l["id"]: l for l in TL["lines"]}
ENV = json.load(open(os.path.join(ROOT, "src", "vo-env.json")))

BLUE = (34, 155, 224)
JACKET = (46, 128, 68)
JACKET_D = (32, 96, 52)
SKIN = (243, 205, 170)
SKIN_D = (214, 168, 136)
CRYSTAL = (255, 92, 196)
GREEN = (57, 255, 106)
CYAN = (72, 176, 255)
PINK = (255, 138, 196)


def c(x, k=0.72):
    return tuple(int(v * k) for v in x[:3])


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


# ═══════════════ ক্যামেরা ═══════════════
KEYS = []


def _keys():
    d = A
    KEYS.extend([
        (0.0,              480, 1000, 1.30, False),  # ওয়াইড — দুজনেই পুরো ফ্রেমে
        (d["dialAt"],      480, 1000, 1.30, False),  # ওয়াইড (গল্পের শুরু)
        (1.70,             480, 1000, 1.30, False),  # ওয়াইড ধরে রাখা
        (5.90,             700, 1000, 1.80, False),  # Omnitrix-এর দিকে push-in
        (d["transformAt"], 720,  990, 1.70, True),   # বিস্ফোরণ (cut)
        (d["chromaAt"],    735,  950, 1.55, False),  # ক্রিস্টামস্টোন
        (d["beamAt"],      505, 1005, 1.24, False),  # beam + দুজন (wide)
        (d["pocketAt"],    250,  960, 1.95, True),   # পকেট close (cut)
        (d["doorAt"],      500,  990, 1.24, False),  # যেকোনো জায়গার দরজা
        (d["reflectAt"],   660,  985, 1.55, False),  # beam ফেরা
        (d["loopTextAt"],  470,  995, 1.40, False),  # "আরও একটা জিনিস ছিল"
        (d["closeupAt"],   250,  894, 2.05, False),  # ক্রিস্টালের মুখ close-up
        (d["silenceAt"],   250,  890, 2.30, False),  # নীরবতা push-in
        (d["miniAt"],      413,  920, 2.60, True),   # ছোট্ট সবুজ ঘড়ি (cut)
        (d["revealAt"],    500,  995, 1.34, True),   # reveal (cut)
        (d["friendAt"],    480, 1000, 1.20, False),  # দুজনেই বন্ধু
        (d["cardAt"],      500, 1000, 1.08, True),   # loop card
    ])
_keys()


def cam_at(t):
    if t <= KEYS[0][0]:
        k = KEYS[0]
        return k[1], k[2], k[3]
    for i in range(len(KEYS) - 1):
        t0, x0, y0, z0, _ = KEYS[i]
        t1, x1, y1, z1, cut = KEYS[i + 1]
        if t0 <= t < t1:
            u = (t - t0) / max(1e-6, t1 - t0)
            if cut and u < 0.03:
                return x1, y1, z1
            u = smooth(u)
            return lerp(x0, x1, u), lerp(y0, y1, u), lerp(z0, z1, u)
    k = KEYS[-1]
    return k[1], k[2], k[3]


def shake_at(t):
    amp = 0.0
    for tt, dur, a in ((A["transformAt"], 0.6, 20), (A["beamAt"], 0.8, 15),
                       (A["doorAt"], 0.35, 9), (A["reflectAt"], 0.55, 18),
                       (A["revealAt"], 0.5, 13)):
        if tt <= t < tt + dur:
            amp = max(amp, a * (1 - (t - tt) / dur) ** 1.5)
    if amp <= 0:
        return 0.0, 0.0
    return math.sin(t * 93.1) * amp, math.cos(t * 79.3) * amp * 0.75


class Cam:
    def __init__(self, t):
        cx, cy, z = cam_at(t)
        self.z = z
        self.cx = cx + math.sin(t * 0.55) * 5      # হাতে ধরা ক্যামেরার মৃদু ড্রিফট
        self.cy = cy + math.cos(t * 0.42) * 4
        sx, sy = shake_at(t)
        self.ox = W / 2 + sx
        self.oy = H / 2 + sy

    def p(self, x, y):
        return ((x - self.cx) * self.z + self.ox, (y - self.cy) * self.z + self.oy)

    def s(self, v):
        return v * self.z

    def poly(self, d, pts, fill, outline=None, width=0.0):
        d.polygon([self.p(x, y) for x, y in pts], fill=fill, outline=outline,
                  width=int(width) if width else 0)

    def ell(self, d, cx, cy, rx, ry, fill, outline=None, width=0.0):
        a = self.p(cx - rx, cy - ry)
        b = self.p(cx + rx, cy + ry)
        box = [min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])]
        d.ellipse(box, fill=fill, outline=outline, width=int(width) if width else 0)

    def line(self, d, pts, color, width=8):
        d.line([self.p(x, y) for x, y in pts], fill=color,
               width=max(1, int(self.s(width))), joint="curve")

    def pieslice(self, d, box, a0, a1, fill, outline=None, width=0.0):
        a = self.p(box[0], box[1])
        b = self.p(box[2], box[3])
        d.pieslice([min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])],
                   a0, a1, fill=fill, outline=outline, width=int(width) if width else 0)

    def rect(self, d, x0, y0, x1, y1, fill, outline=None, width=0.0, r=0):
        a = self.p(x0, y0)
        b = self.p(x1, y1)
        box = [min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])]
        if r:
            d.rounded_rectangle(box, radius=self.s(r), fill=fill, outline=outline,
                                width=int(width) if width else 0)
        else:
            d.rectangle(box, fill=fill, outline=outline, width=int(width) if width else 0)


def cel_poly(cam, d, pts, base, ow=8, shift=(8, 10)):
    cam.poly(d, [(x + shift[0], y + shift[1]) for x, y in pts], c(base), OUT, ow)
    cam.poly(d, pts, base, OUT, ow)


def cel_ell(cam, d, cx, cy, rx, ry, base, ow=7, shift=(7, 9), shadow=None):
    if shadow:
        cam.ell(d, cx + shift[0], cy + shift[1], rx, ry, shadow)
    else:
        cam.ell(d, cx + shift[0], cy + shift[1], rx, ry, c(base), OUT, ow)
    cam.ell(d, cx, cy, rx, ry, base, OUT, ow)


def capsule(cam, d, p0, p1, w, base, ow=7, outline=OUT, shift=(5, 6)):
    x0, y0 = p0
    x1, y1 = p1
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L * w / 2, dx / L * w / 2
    pts = [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]
    if shift:
        cam.poly(d, [(x + shift[0], y + shift[1]) for x, y in pts], c(base), outline, ow)
        for cx_, cy_ in (p0, p1):
            cam.ell(d, cx_ + shift[0], cy_ + shift[1], w / 2, w / 2, c(base), outline, ow)
    cam.poly(d, pts, base, outline, ow)
    for cx_, cy_ in (p0, p1):
        cam.ell(d, cx_ + (shift[0] if shift else 0), cy_ + (shift[1] if shift else 0),
                w / 2, w / 2, base, outline, ow)


def limb(cam, d, pts, w, color, ow=8):
    """আউটলাইন+রঙ দুই পাসে মোটা হাত/পা — কোনো আলাদা জয়েন্ট-বল নেই।"""
    cam.line(d, pts, OUT, w + ow * 2)
    cam.ell(d, pts[-1][0], pts[-1][1], w / 2 + ow, w / 2 + ow, OUT)   # শুধু হাতের মাথায় রিং
    cam.line(d, pts, color, w)
    for q in (pts[0], pts[-1]):
        cam.ell(d, q[0], q[1], w / 2, w / 2, color)


# ═══════════════ ব্যাকগ্রাউন্ড ═══════════════
_SKY = None


def sky():
    global _SKY
    if _SKY:
        return _SKY
    im = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(im)
    stops = [(0.00, (24, 14, 38)), (0.20, (56, 24, 56)), (0.38, (118, 44, 74)),
             (0.48, (176, 74, 86)), (0.56, (224, 122, 88)), (0.64, (158, 74, 78)),
             (0.76, (56, 33, 52)), (1.00, (24, 18, 34))]
    for y in range(H):
        u = y / H
        for i in range(len(stops) - 1):
            if stops[i][0] <= u <= stops[i + 1][0]:
                f = (u - stops[i][0]) / (stops[i + 1][0] - stops[i][0] + 1e-9)
                d.line([(0, y), (W, y)],
                       fill=tuple(int(lerp(stops[i][1][k], stops[i + 1][1][k], f)) for k in range(3)))
                break
    _SKY = im.filter(ImageFilter.GaussianBlur(1.0))
    return _SKY


def draw_bg(cam, d, t):
    # সূর্য + গ্লো
    cam.ell(d, 800, 610, 250, 250, (255, 186, 132))
    cam.ell(d, 800, 610, 170, 170, (255, 206, 150))
    cam.ell(d, 800, 610, 128, 128, (255, 232, 186))
    for i, (yy, rx, ry) in enumerate(((560, 470, 34), (660, 620, 30), (742, 520, 24))):
        cam.ell(d, 760 - i * 150, yy, rx, ry, (255, 202, 166))

    # সিটি স্কাইলাইন
    rnd = np.random.default_rng(11)
    x = -200
    while x < 1300:
        bw = int(rnd.integers(110, 190))
        bh = int(rnd.integers(240, 600))
        top = 1300 - bh
        cam.rect(d, x, top, x + bw, 1300, (33, 23, 43))
        cols, rows = max(1, bw // 48), max(1, bh // 62)
        for ci in range(cols):
            for ri in range(rows):
                if (ci * 7 + ri * 11 + int(x)) % 5 < 2:
                    wx, wy = x + 16 + ci * 48, top + 20 + ri * 62
                    cam.rect(d, wx, wy, wx + 18, wy + 26, (255, 206, 122))
        x += bw + int(rnd.integers(10, 26))
    cam.rect(d, -400, 1080, 1500, 1310, (126, 64, 86))     # দূরের ধোঁয়াশা

    # ছাদ
    cam.rect(d, -400, 1290, 1500, 2200, (45, 35, 56))
    cam.rect(d, -400, 1290, 1500, 1332, (78, 60, 88))
    cam.rect(d, -400, 1332, 1500, 1364, (30, 23, 38))
    for i in range(8):
        sx = -160 + i * 210
        cam.line(d, [(sx, 1332), (sx + 46, 1420), (sx + 16, 1512), (sx + 78, 1608)],
                 (31, 24, 41), 6)
    # প্যারাপেট
    cam.rect(d, -400, 1212, 1500, 1294, (58, 44, 68))
    cam.rect(d, -400, 1212, 1500, 1232, (92, 70, 98))
    for px in range(-360, 1500, 128):
        cam.rect(d, px, 1118, px + 12, 1222, (52, 40, 62))
    cam.rect(d, -400, 1102, 1500, 1122, (72, 55, 80))
    # ছাদের গ্রিল/টাইল লাইন + জলাশয়ের প্রতিফলন
    for i in range(7):
        yy = 1330 + i * 34
        cam.line(d, [(-400, yy), (1500, yy)], (38, 29, 48), 3)
    for i in range(5):
        cam.line(d, [(-400 + i * 300, 1290), (-430 + i * 300, 1620)], (38, 29, 48), 3)
    cam.ell(d, 560, 1436, 190, 20, (86, 48, 74))
    cam.ell(d, 560, 1436, 120, 12, (118, 66, 92))
    # ছাদের ক্লাটার — বাঁয়ে AC ইউনিট
    cam.rect(d, -330, 1246, -110, 1400, (58, 44, 70))
    cam.rect(d, -330, 1246, -110, 1272, (86, 66, 98))
    for i in range(4):
        cam.line(d, [(-310 + i * 52, 1290), (-310 + i * 52, 1390)], (44, 33, 56), 6)
    # ডানে জল ট্যাংক
    cam.ell(d, 1080, 1250, 130, 28, (72, 54, 86))
    cam.rect(d, 950, 1250, 1210, 1420, (62, 46, 76))
    cam.ell(d, 1080, 1244, 130, 30, (86, 64, 98))
    # ট্যাংক + অ্যান্টেনা + AC
    cam.rect(d, 950, 890, 1180, 1120, (52, 40, 62))
    cam.ell(d, 1065, 890, 115, 34, (74, 58, 86))
    cam.rect(d, 1012, 1120, 1026, 1292, (46, 34, 54))
    cam.rect(d, 1102, 1120, 1116, 1292, (46, 34, 54))
    cam.line(d, [(150, 1290), (150, 918)], (42, 31, 52), 8)
    cam.line(d, [(100, 984), (200, 984)], (42, 31, 52), 6)
    cam.line(d, [(112, 1046), (188, 1046)], (42, 31, 52), 5)
    cam.rect(d, -90, 1150, 168, 1292, (64, 51, 72))
    cam.ell(d, 40, 1222, 50, 50, (40, 32, 50))
    for i in range(3):
        cam.line(d, [(-64, 1174 + i * 22), (146, 1174 + i * 22)], (47, 37, 60), 4)


# ═══════════════ চরিত্র ═══════════════
def vis_at(t):
    i = int(max(0, min(len(ENV["jaw"]) - 1, round(t * ENV["fps"]))))
    return ENV["vis"][i], ENV["jaw"][i]


def blink_at(t, extra):
    for b in extra:
        if b - 0.055 <= t <= b + 0.055:
            return True
    ph = t % 3.6
    return ph < 0.10


def mouth_shape(cam, d, x, y, w_, jaw, vis, color=(70, 20, 28)):
    """ঠোঁট: jaw=0 → ঠোঁট পুরো বন্ধ, নইলে ভিসিমে অনুযায়ী ফাঁক।"""
    if jaw < 0.11:
        cam.line(d, [(x - w_, y), (x - w_ * 0.35, y + 5), (x + w_ * 0.35, y + 5),
                     (x + w_, y)], OUT, 7)
        return
    oh = 5 + 28 * jaw
    ow = w_ * (1.15 if vis == "EE" else 0.95 if vis == "AA" else 0.78)
    cam.ell(d, x, y + oh * 0.28, ow, oh * 0.62, color, OUT, 7)
    if vis in ("AA", "EE"):
        cam.rect(d, x - ow * 0.58, y - oh * 0.16, x + ow * 0.58, y + oh * 0.02,
                 (250, 250, 252), None, 0)
    if vis == "AA" and jaw > 0.45:
        cam.ell(d, x, y + oh * 0.48, ow * 0.46, oh * 0.2, (176, 82, 92), None)


def draw_ben(cam, d, t, x, y, s, emo, pose, vis, jaw, blink, omni, look=-1):
    P = {
        "clench":    ((-84, -60), (-132, 30), (-120, 120), (84, -60), (136, 26), (126, 114)),
        "pointRed":  ((-84, -66), (-140, 14), (-152, 104), (88, -70), (142, 6), (146, 84)),
        "freezeAir": ((-88, -96), (-146, -150), (-132, -216), (88, -96), (152, -150), (142, -212)),
        "gasp":      ((-84, -52), (-140, 16), (-104, -12), (84, -52), (140, 16), (104, -12)),
        "chin":      ((-84, -52), (-134, 22), (-96, 56), (80, -84), (108, -132), (52, -170)),
        "chest":     ((-84, -44), (-122, 44), (-58, 56), (84, -44), (122, 44), (58, 56)),
    }
    p = P.get(pose, P["clench"])

    # পা
    for off in (-78, 26):
        cel_poly(cam, d, [(x + off * s, y + 120 * s), (x + (off + 50) * s, y + 120 * s),
                          (x + (off + 54) * s, y + 316 * s), (x + (off - 4) * s, y + 316 * s)],
                 (44, 52, 88), 9)
    for off in (-92, 14):
        cel_poly(cam, d, [(x + off * s, y + 314 * s), (x + (off + 60) * s, y + 314 * s),
                          (x + (off + 72) * s, y + 356 * s), (x + (off - 12) * s, y + 356 * s)],
                 (240, 242, 246), 8)
        cam.rect(d, x + (off - 6) * s, y + 342 * s, x + (off + 68) * s, y + 356 * s,
                 (78, 168, 96), None, 0, 6)

    # হাত (torso-র পিছনে)
    hands = []
    for side in (0, 1):
        sh = (x + p[side * 3][0] * s, y + p[side * 3][1] * s)
        el = (x + p[side * 3 + 1][0] * s, y + p[side * 3 + 1][1] * s)
        hd = (x + p[side * 3 + 2][0] * s, y + p[side * 3 + 2][1] * s)
        limb(cam, d, [sh, el, hd], 44 * s, JACKET, 7)
        hands.append(hd)

    # torso — সাদা টি + সবুজ জ্যাকেট
    cel_poly(cam, d, [(x - 70 * s, y - 98 * s), (x + 70 * s, y - 98 * s),
                      (x + 60 * s, y + 146 * s), (x - 60 * s, y + 146 * s)],
             (240, 240, 244), 10)
    cel_poly(cam, d, [(x - 86 * s, y - 104 * s), (x - 32 * s, y - 108 * s),
                      (x - 38 * s, y + 148 * s), (x - 76 * s, y + 148 * s)], JACKET, 9)
    cel_poly(cam, d, [(x + 32 * s, y - 108 * s), (x + 88 * s, y - 104 * s),
                      (x + 78 * s, y + 148 * s), (x + 38 * s, y + 148 * s)], JACKET, 9)
    cam.poly(d, [(x + 54 * s, y - 100 * s), (x + 88 * s, y - 104 * s),
                 (x + 78 * s, y + 148 * s), (x + 56 * s, y + 148 * s)], JACKET_D, None, 0)
    cam.poly(d, [(x - 32 * s, y - 106 * s), (x - 8 * s, y - 58 * s), (x - 34 * s, y - 44 * s)],
             JACKET_D, OUT, 6)
    cam.poly(d, [(x + 32 * s, y - 106 * s), (x + 8 * s, y - 58 * s), (x + 34 * s, y - 44 * s)],
             JACKET_D, OUT, 6)
    cam.rect(d, x - 62 * s, y + 116 * s, x + 62 * s, y + 148 * s, (40, 34, 48), OUT, 7, 4)
    cam.rect(d, x - 10 * s, y + 116 * s, x + 10 * s, y + 148 * s, (196, 168, 96), OUT, 5, 3)

    # হাতের তালু (সবকিছুর উপর)
    for i, hd in enumerate(hands):
        cel_ell(cam, d, hd[0], hd[1], 26 * s, 26 * s, SKIN, 7)
        for k in (-1, 0, 1):
            cam.line(d, [(hd[0] + k * 7.5 * s, hd[1] + 7 * s),
                         (hd[0] + k * 8.5 * s, hd[1] + 18 * s)], SKIN_D, 3)

    # Omnitrix (বাঁ হাতের কবজি)
    bx, by = hands[0][0], hands[0][1] - 4 * s
    cam.rect(d, bx - 30 * s, by - 32 * s, bx + 30 * s, by + 32 * s, (26, 32, 28), OUT, 7, 8)
    cam.ell(d, bx, by, 25 * s, 25 * s, (16, 46, 24) if omni < 0.2 else GREEN, OUT, 7)
    cam.poly(d, [(bx, by - 16 * s), (bx + 14 * s, by), (bx, by + 16 * s), (bx - 14 * s, by)],
             (70, 130, 78) if omni < 0.2 else (238, 255, 240), None)

    # গলা + মাথা
    cam.rect(d, x - 24 * s, y - 128 * s, x + 24 * s, y - 86 * s, SKIN_D, OUT, 7)
    hy = y - 202 * s
    hr = 94 * s
    cel_ell(cam, d, x, hy, hr, hr * 1.03, SKIN, 10, shift=(5, 6), shadow=(236, 189, 156))
    for sgn in (-1, 1):
        cel_ell(cam, d, x + sgn * hr * 0.93, hy + 12 * s, 13 * s, 19 * s, SKIN, 6,
                shadow=(236, 189, 156))
    # চুলের স্পাইক (চুলের পিছনে)
    for tx_, ty_, tw_, th_ in ((-0.60, -0.86, 0.26, 0.40), (-0.12, -0.94, 0.26, 0.44),
                               (0.34, -0.90, 0.24, 0.36), (0.66, -0.76, 0.22, 0.30)):
        cam.poly(d, [(x + tx_ * hr, hy + ty_ * hr),
                     (x + (tx_ + tw_ / 2) * hr, hy + (ty_ - th_) * hr),
                     (x + (tx_ + tw_) * hr, hy + ty_ * hr)], (62, 40, 26), OUT, 8)
    hair = [(x - hr * 1.03, hy - hr * 0.02), (x - hr * 0.99, hy - hr * 0.66),
            (x - hr * 0.46, hy - hr * 1.06), (x + hr * 0.18, hy - hr * 1.10),
            (x + hr * 0.80, hy - hr * 0.78), (x + hr * 1.03, hy - hr * 0.06),
            (x + hr * 0.84, hy - hr * 0.46), (x + hr * 0.32, hy - hr * 0.66),
            (x - hr * 0.20, hy - hr * 0.62), (x - hr * 0.76, hy - hr * 0.40)]
    cel_poly(cam, d, hair, (62, 40, 26), 9)

    # ভুরু — রাগে ভেতরে নেমে আসে
    lift = {"shocked": -20, "angry": 10, "fear": -14, "thinking": -4, "happy": -9}.get(emo, 0)
    ang = {"angry": 1.0, "thinking": 0.3, "fear": 0.2}.get(emo, 0.0)
    for sgn in (-1, 1):
        cam.line(d, [(x + sgn * 54 * s, hy - 18 * s + (lift - ang * 12) * s),
                     (x + sgn * 14 * s, hy - 25 * s + (lift + ang * 14) * s)], (46, 30, 20), 10)
    # চোখ
    eh = 3 if blink else (32 if emo == "shocked" else 25)
    for sgn in (-1, 1):
        ex = x + sgn * 36 * s
        cam.ell(d, ex, hy - 2 * s, 27 * s, eh * s, (252, 252, 252), OUT, 6)
        if not blink:
            pr = 10.5 if emo in ("shocked", "fear") else 12.5
            cam.ell(d, ex + look * 7 * s, hy - 2 * s, pr * s, pr * s, (28, 22, 34))
            cam.ell(d, ex + look * 7 * s + 3 * s, hy - 7 * s, 4 * s, 4 * s, (255, 255, 255))
    cam.line(d, [(x + 5 * s, hy + 24 * s), (x - 5 * s, hy + 35 * s)], SKIN_D, 5)
    mouth_shape(cam, d, x, hy + 54 * s, 36 * s, jaw, vis)
    return hands[0][0], hands[0][1] - 4 * s


def _bx(cam, x0, y0):
    a = cam.p(x0, y0)
    return a


def draw_doraemon(cam, d, t, x, y, s, pocket, mini, air, happy, look=1):
    # পা (নিচে, শরীরের পিছনে)
    for sgn in (-1, 1):
        cel_ell(cam, d, x + sgn * 96 * s, y + 296 * s, 76 * s, 46 * s, (250, 250, 252), 9)
    # শরীর
    cel_ell(cam, d, x, y + 88 * s, 150 * s, 176 * s, BLUE, 11)
    cam.ell(d, x, y + 88 * s, 150 * s, 176 * s, None, OUT, 11)
    # পেট
    cel_ell(cam, d, x, y + 116 * s, 112 * s, 130 * s, (252, 252, 254), 9)
    # পকেট
    cam.pieslice(d, (x - 62 * s, y + 66 * s, x + 62 * s, y + 172 * s), 0, 180,
                 (238, 241, 248), OUT, 8)
    if pocket > 0:
        cam.ell(d, x, y + 104 * s, 44 * s * pocket, 26 * s * pocket, (255, 250, 214))
        cam.ell(d, x, y + 98 * s, 22 * s * pocket, 14 * s * pocket, (255, 255, 240))
    # মাথা
    cel_ell(cam, d, x, y - 210 * s, 168 * s, 160 * s, BLUE, 12)
    cam.ell(d, x, y - 210 * s, 168 * s, 160 * s, None, OUT, 12)
    cel_ell(cam, d, x, y - 152 * s, 132 * s, 116 * s, (252, 252, 254), 9)
    # চোখ
    for sgn in (-1, 1):
        cam.ell(d, x + sgn * 42 * s, y - 264 * s, 40 * s, 50 * s, (255, 255, 255), OUT, 9)
    for sgn in (-1, 1):
        cam.ell(d, x + sgn * 40 * s + look * 9 * s, y - 262 * s, 13 * s, 16 * s, (26, 22, 32))
        cam.ell(d, x + sgn * 40 * s + look * 9 * s + 4 * s, y - 268 * s, 4.5 * s, 4.5 * s, (255, 255, 255))
    # নাক
    cel_ell(cam, d, x, y - 214 * s, 24 * s, 24 * s, (228, 58, 58), 8)
    cam.ell(d, x - 7 * s, y - 222 * s, 7 * s, 7 * s, (255, 176, 176))
    # গোঁফ
    for sgn in (-1, 1):
        for i in range(3):
            cam.line(d, [(x + sgn * 30 * s, y - 200 * s + i * 11 * s),
                         (x + sgn * 96 * s, y - 214 * s + i * 18 * s)], OUT, 5)
    # মুখ
    if happy:
        cam.line(d, [(x - 58 * s, y - 156 * s), (x - 28 * s, y - 118 * s),
                     (x + 28 * s, y - 118 * s), (x + 58 * s, y - 156 * s)], OUT, 8)
    else:
        cam.line(d, [(x - 52 * s, y - 156 * s), (x - 26 * s, y - 134 * s), (x, y - 130 * s),
                     (x + 26 * s, y - 134 * s), (x + 52 * s, y - 156 * s)], OUT, 9)
    # কলার + ঘণ্টা
    cam.rect(d, x - 122 * s, y - 112 * s, x + 122 * s, y - 78 * s, (228, 58, 58), OUT, 9, 18)
    cel_ell(cam, d, x, y - 60 * s, 32 * s, 32 * s, (255, 208, 62), 8)
    cam.ell(d, x, y - 56 * s, 11 * s, 11 * s, (196, 146, 36))
    cam.line(d, [(x - 10 * s, y - 62 * s), (x + 10 * s, y - 62 * s)], (140, 100, 24), 4)

    # ── হাত: শরীরের বাইরে, স্পষ্ট দেখা যায় ──
    # বাঁ হাত (স্ক্রিনে বাঁয়ে) — শরীরের সিলুয়েটের বাইরে
    lh = (x - 196 * s, y + 92 * s)
    limb(cam, d, [(x - 144 * s, y + 26 * s), (x - 194 * s, y + 70 * s), lh], 48 * s, BLUE, 7)
    # ডান হাত
    if mini > 0:
        rh = (x + 220 * s, y - 96 * s)
        limb(cam, d, [(x + 150 * s, y + 16 * s), (x + 216 * s, y + 10 * s), rh], 46 * s, BLUE, 7)
    elif air > 0:
        rh = (x + 226 * s, y + 4 * s)
        limb(cam, d, [(x + 150 * s, y + 16 * s), (x + 222 * s, y + 2 * s)], 46 * s, BLUE, 7)
    else:
        rh = (x + 198 * s, y + 96 * s)
        limb(cam, d, [(x + 144 * s, y + 26 * s), (x + 192 * s, y + 72 * s), rh], 48 * s, BLUE, 7)
    # বাতাসের কামান (হাতের সামনে)
    if air > 0:
        cam.rect(d, x + 232 * s, y - 40 * s, x + 356 * s, y + 44 * s, (208, 218, 230), OUT, 9, 26)
        cam.rect(d, x + 322 * s, y - 50 * s, x + 356 * s, y + 52 * s, (150, 164, 182), OUT, 8, 12)
        for i in range(3):
            r = (38 + i * 28 + (t * 110) % 26) * s
            cam.ell(d, x + 392 * s + i * 62 * s, y + 4 * s - i * 16 * s, r, r,
                    None, (198, 234, 255), 7)
    # তালু
    for hd in (lh, rh):
        cel_ell(cam, d, hd[0], hd[1], 27 * s, 27 * s, (252, 252, 254), 7)
    # ছোট্ট Omnitrix — ডোরেমনের হাতে
    if mini > 0:
        mx, my = rh
        k = mini
        cam.ell(d, mx, my - 66 * s, 54 * s * k, 54 * s * k, (57, 255, 106))
        # স্ট্র্যাপ
        cam.rect(d, mx - 22 * s, my - 132 * s, mx + 22 * s, my - 6 * s, (32, 40, 34), OUT, 6, 10)
        cam.rect(d, mx - 22 * s, my - 132 * s, mx + 22 * s, my - 104 * s, (58, 70, 60), OUT, 5, 6)
        # ডায়াল
        cam.ell(d, mx, my - 66 * s, 40 * s * k, 40 * s * k, (14, 30, 22), OUT, 7)
        cam.ell(d, mx, my - 66 * s, 32 * s * k, 32 * s * k, (34, 190, 96), (120, 255, 170), 6)
        cam.poly(d, [(mx, my - 92 * s), (mx + 16 * s, my - 66 * s),
                     (mx, my - 40 * s), (mx - 16 * s, my - 66 * s)], (200, 255, 214), None)
    return (rh[0], rh[1] - 66 * s) if mini > 0 else None


def draw_chromastone(cam, d, t, x, y, s, emo, jaw, vis, blink, look=-1):
    BODY, DARK = (78, 42, 112), (54, 28, 82)
    LITE = (104, 62, 148)
    # পা
    for sgn in (-1, 1):
        cel_poly(cam, d, [(x + (sgn * 66 - 38) * s, y + 214 * s),
                          (x + (sgn * 66 + 38) * s, y + 214 * s),
                          (x + (sgn * 74 + 52) * s, y + 340 * s),
                          (x + (sgn * 74 - 48) * s, y + 340 * s)], DARK, 9)
        cam.poly(d, [(x + (sgn * 74 + 52) * s, y + 340 * s), (x + (sgn * 74 - 48) * s, y + 340 * s),
                     (x + (sgn * 70 - 4) * s, y + 366 * s)], CRYSTAL, OUT, 6)
    # torso — ত্রিভুজাকার কাঁধ, চওড়া বুক, সরু কোমর
    torso = [(x - 96 * s, y - 176 * s), (x + 96 * s, y - 176 * s),
             (x + 128 * s, y - 96 * s), (x + 104 * s, y + 60 * s),
             (x + 88 * s, y + 224 * s), (x - 88 * s, y + 224 * s),
             (x - 104 * s, y + 60 * s), (x - 128 * s, y - 96 * s)]
    cel_poly(cam, d, torso, BODY, 11)
    # ডান দিকের ফ্যাসেট শেড
    cam.poly(d, [(x + 96 * s, y - 176 * s), (x + 128 * s, y - 96 * s), (x + 104 * s, y + 60 * s),
                 (x + 88 * s, y + 224 * s), (x + 34 * s, y + 224 * s), (x + 30 * s, y - 176 * s)],
             DARK, None)
    # ফ্যাসেট লাইন
    cam.line(d, [(x - 96 * s, y - 176 * s), (x - 30 * s, y + 224 * s)], LITE, 4)
    # বুকে ক্রিস্টাল (হীরক)
    cam.poly(d, [(x, y - 140 * s), (x + 58 * s, y - 6 * s), (x + 22 * s, y + 176 * s),
                 (x - 22 * s, y + 176 * s), (x - 58 * s, y - 6 * s)], CRYSTAL, OUT, 8)
    cam.poly(d, [(x, y - 110 * s), (x + 26 * s, y - 6 * s), (x + 10 * s, y + 140 * s),
                 (x - 10 * s, y + 140 * s), (x - 26 * s, y - 6 * s)], (255, 190, 232), None)
    # গলা
    cam.rect(d, x - 40 * s, y - 240 * s, x + 40 * s, y - 150 * s, DARK, OUT, 9)
    # হাত (torso-র পরে)
    for sgn in (-1, 1):
        sh = (x + sgn * 118 * s, y - 140 * s)
        el = (x + sgn * 196 * s, y - 34 * s)
        hd = (x + sgn * 202 * s, y + 116 * s)
        limb(cam, d, [sh, el, hd], 60 * s, BODY, 8)
        cam.poly(d, [(el[0] + sgn * 26 * s, el[1] - 34 * s),
                     (el[0] + sgn * 84 * s, el[1] + 26 * s),
                     (el[0] + sgn * 22 * s, el[1] + 30 * s)], CRYSTAL, OUT, 7)
        cel_ell(cam, d, hd[0], hd[1], 36 * s, 36 * s, DARK, 8)
        for k in (-1, 1):
            cam.poly(d, [(hd[0] + k * 20 * s, hd[1] - 40 * s),
                         (hd[0] + k * 30 * s, hd[1] - 62 * s),
                         (hd[0] + k * 8 * s, hd[1] - 34 * s)], CRYSTAL, OUT, 5)
    # কাঁধের স্পাইক
    for sgn in (-1, 1):
        cam.poly(d, [(x + sgn * 128 * s, y - 118 * s),
                     (x + sgn * 168 * s, y - 268 * s),
                     (x + sgn * 58 * s, y - 172 * s)], CRYSTAL, OUT, 7)
    # মাথা
    hy = y - 330 * s
    cam.poly(d, [(x, hy - 150 * s), (x + 54 * s, hy - 62 * s), (x - 54 * s, hy - 62 * s)],
             CRYSTAL, OUT, 7)                       # মাথার চূড়া
    cel_ell(cam, d, x, hy, 108 * s, 100 * s, BODY, 10)
    cam.poly(d, [(x + 10 * s, hy - 92 * s), (x + 96 * s, hy - 30 * s), (x + 40 * s, hy + 60 * s)],
             DARK, None)
    for sgn in (-1, 1):
        cam.poly(d, [(x + sgn * 84 * s, hy - 40 * s), (x + sgn * 140 * s, hy - 106 * s),
                     (x + sgn * 66 * s, hy - 96 * s)], CRYSTAL, OUT, 6)
    # চোখ — কোণা, সবুজ আভা
    eh = 3 if blink else 17
    for sgn in (-1, 1):
        ex = x + sgn * 38 * s + look * 5 * s
        cam.poly(d, [(ex - 26 * s, hy + 2 * s), (ex + 26 * s, hy - 20 * s),
                     (ex + 26 * s, hy + (eh + 6) * s), (ex - 26 * s, hy + (eh + 20) * s)],
                 (128, 255, 158) if not blink else (70, 160, 96), OUT, 5)
        if not blink:
            cam.poly(d, [(ex - 12 * s, hy + 2 * s), (ex + 10 * s, hy - 6 * s),
                         (ex + 10 * s, hy + 10 * s), (ex - 12 * s, hy + 12 * s)],
                     (57, 255, 106), None)
    # মুখ — jaw অনুযায়ী
    if jaw < 0.11:
        cam.line(d, [(x - 40 * s, hy + 46 * s), (x, hy + 54 * s), (x + 40 * s, hy + 46 * s)],
                 (26, 8, 34), 8)
    else:
        cam.ell(d, x, hy + 54 * s, 42 * s, max(6, jaw * 44) * s, (24, 6, 32), OUT, 6)
        cam.ell(d, x, hy + 54 * s + jaw * 18 * s, 30 * s, max(3, jaw * 16) * s, (198, 58, 120))


# ═══════════════ FX ═══════════════
def glow(layer, cam, x, y, r, color, alpha=160):
    d = ImageDraw.Draw(layer)
    cx, cy = cam.p(x, y)
    rr = max(1.0, cam.s(r))
    d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=tuple(color[:3]) + (int(alpha),))


def fx_transform(cam, layer, t):
    u = clamp((t - A["transformAt"]) / 0.75)
    if u <= 0 or u >= 1:
        return
    r = 130 + 460 * ease_out(u)
    glow(layer, cam, 700, 950, r * 1.25, GREEN, int(140 * (1 - u) ** 1.4))
    dd = ImageDraw.Draw(layer)
    cx, cy = cam.p(700, 950)
    for i in range(14):
        a = (i / 14) * math.tau + t * 2.4
        dd.line([(cx, cy), (cx + math.cos(a) * cam.s(r * 1.6),
                            cy + math.sin(a) * cam.s(r * 1.6))],
                fill=GREEN + (int(180 * (1 - u)),), width=max(2, int(cam.s(16 * (1 - u)))))
    rr = cam.s(r * 0.5)
    dd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr],
               fill=(230, 255, 232, int(200 * (1 - u))))


def beam(draw_obj, layer, cam, a, b, t, wid=40):
    pa, pb = cam.p(*a), cam.p(*b)
    dd = ImageDraw.Draw(layer)
    pulse = 0.7 + 0.3 * math.sin(t * 21)
    dd.line([pa, pb], fill=PINK + (130,), width=max(2, int(cam.s(wid * 1.8 * pulse))))
    dd.line([pa, pb], fill=(255, 216, 244, 240), width=max(2, int(cam.s(wid * 0.5))))
    for i in range(1, 7):
        f = i / 7
        px, py = lerp(pa[0], pb[0], f), lerp(pa[1], pb[1], f) + math.sin(t * 17 + i) * cam.s(12)
        r = cam.s(8 + 4 * math.sin(t * 13 + i))
        dd.ellipse([px - r, py - r, px + r, py + r], fill=(255, 178, 222, 220))


def draw_portal(cam, d, t, p, x=520, y=900, s=1.0):
    if p <= 0.01:
        return
    k = clamp(p)
    al = int(255 * k)
    w_, h_ = 104 * s, 268 * s
    # দরজার ছায়া
    cam.rect(d, x - w_, y - h_ + 26, x + w_, y + h_ + 26, (26, 18, 40, int(120 * k)), None, 0, 20)
    # গোলাপি ফ্রেম
    cam.rect(d, x - w_ - 16, y - h_ - 16, x + w_ + 16, y + h_ + 16,
             (255, 138, 196, al), OUT, 10, 26)
    cam.rect(d, x - w_, y - h_, x + w_, y + h_, (96, 44, 132, al), None, 0, 16)
    # ভেতরের আলো
    for i, (rr, col, aa) in enumerate(((0.94, (168, 92, 216), 210), (0.70, (214, 140, 236), 220),
                                       (0.46, (255, 196, 240), 230))):
        cam.ell(d, x, y - 10 * s, w_ * rr, h_ * rr, col + (int(aa * k),))
    cam.ell(d, x, y - 10 * s, w_ * 0.22, h_ * 0.22, (255, 250, 255, int(235 * k)))
    # হাতল
    cam.ell(d, x + w_ * 0.74, y + 10 * s, 10 * s, 10 * s, (255, 210, 62, al))
    # কিনারার আভা
    cam.rect(d, x - w_ - 16, y - h_ - 16, x + w_ + 16, y + h_ + 16, None, (255, 190, 226, al), 5, 26)


def ground_shadows(cam, base, t):
    """চরিত্রের পায়ের নিচে নরম ছায়া — ফ্লোটিং ভাব কাটাতে।"""
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(lay)
    for x, y, rx in ((250, 1250, 190), (745, 1232, 180)):
        for i, (k, a) in enumerate(((1.0, 26), (0.72, 28), (0.44, 30))):
            cx_, cy_ = cam.p(x, y + i * 2)
            w_, h_ = cam.s(rx * k), cam.s(28 * k)
            dd.ellipse([cx_ - w_, cy_ - h_, cx_ + w_, cy_ + h_], fill=(16, 10, 24, a))
    base.alpha_composite(lay)


def dust(cam, d, t, n=40):
    rnd = np.random.default_rng(5)
    for i in range(n):
        x0 = float(rnd.integers(-200, 1300))
        y0 = float(rnd.integers(880, 1520))
        sp = 0.28 + (i % 7) * 0.1
        x = x0 + math.sin(t * sp + i) * 34
        y = y0 - (t * 12 * sp + i * 37) % 520
        r = 1.0 + (i % 4) * 0.7
        cam.ell(d, x, y, r * 2.6, r * 2.6, (255, 226, 190))


# ═══════════════ টেক্সট ═══════════════
_CACHE = {}


def timg(s, size, color, weight=800):
    k = (s, size, color, weight)
    if k not in _CACHE:
        _CACHE[k] = bntext.render(s, size, color, weight=weight)
    return _CACHE[k]


def fit(s, size, maxw):
    w = bntext.width(s, size)
    return size if w <= maxw else max(20, int(size * maxw / w))


def text(canvas, s, size, color, cx, cy, weight=800, alpha=255, plate=False):
    im = timg(s, size, color, weight)
    x, y = int(cx - im.width / 2), int(cy - im.height / 2)
    if plate:
        dd = ImageDraw.Draw(canvas)
        pad = int(size * 0.28)
        dd.rounded_rectangle([x - pad, y - pad * 0.4, x + im.width + pad, y + im.height + pad * 0.2],
                             radius=int(size * 0.22), fill=(8, 6, 14, int(150 * alpha / 255)))
    sh = timg(s, size, (10, 8, 12), weight)
    sh = sh.copy()
    sh.putalpha(sh.split()[-1].point(lambda v: int(v * alpha / 255)))
    canvas.alpha_composite(sh, (x + 3, y + 5))
    if alpha < 255:
        im = im.copy()
        im.putalpha(im.split()[-1].point(lambda v: int(v * alpha / 255)))
    canvas.alpha_composite(im, (x, y))


def sub_line(canvas, ln, size, cx, cy, keys):
    toks, cur, i = [], "", 0
    while i < len(ln):
        m = next((k for k in keys if k and ln.startswith(k, i)), None)
        if m:
            if cur:
                toks.append((cur, False))
                cur = ""
            toks.append((m, True))
            i += len(m)
        else:
            cur += ln[i]
            i += 1
    if cur:
        toks.append((cur, False))
    ws = [bntext.width(t_, size) for t_, _ in toks]
    x = cx - sum(ws) / 2
    for (t_, hl), w_ in zip(toks, ws):
        text(canvas, t_, size, (250, 204, 21) if hl else (255, 255, 255), x + w_ / 2, cy)
        x += w_


def subtitles(canvas, l, t):
    dur = max(0.2, l["dur"])
    local = clamp((t - l["start"]) / dur)
    parts = [p for p in l["text"].split("। ") if p.strip()]
    full = l["text"]
    if len(parts) > 1 and dur > 3.2:
        wts = [len(p) + 8 for p in parts]
        tot, acc = sum(wts), 0.0
        for i, p in enumerate(parts):
            acc += wts[i]
            if local <= acc / tot or i == len(parts) - 1:
                full = p
                break
    size = 56
    words, lines, line = full.split(), [], ""
    for w_ in words:
        test = (line + " " + w_).strip()
        if bntext.width(test, size) > 930 and line:
            lines.append(line)
            line = w_
        else:
            line = test
    if line:
        lines.append(line)
    lines = lines[-2:]
    # প্লেট
    dd = ImageDraw.Draw(canvas)
    top = 1668 - (len(lines) - 1) * 70
    dd.rounded_rectangle([44, top - 46, W - 44, top + 44 + (len(lines) - 1) * 70],
                         radius=18, fill=(8, 6, 14, 132))
    for i, ln in enumerate(lines):
        sub_line(canvas, ln, size, 540, top + i * 70, l["keys"])


# ═══════════════ প্রপস/অ্যাক্টিং ═══════════════
def props(t):
    d = A
    mini_at = d["miniAt"]
    transformed = t >= d["chromaAt"]
    a2 = LINES["a2"]
    p = {}
    p["endCard"] = smooth((t - d["cardAt"]) / 0.5)
    p["omnitrix"] = (smooth((t - d["dialAt"]) / 0.4) if t < d["transformAt"]
                     else clamp(1 - (t - d["transformAt"]) / 0.6))
    p["transform"] = smooth((t - d["transformAt"]) / 0.25) if d["transformAt"] <= t < d["chromaAt"] + 0.4 else 0
    p["chromastone"] = (smooth((t - d["chromaAt"]) / 0.5)
                        if d["chromaAt"] <= t < d["revealAt"] else 0)
    p["wasChroma"] = 1 if t >= d["revealAt"] else 0
    p["hookText"] = clamp(1 - max(0.0, t - a2["end"]) / 0.5) if t >= d["hookTextAt"] else 0
    p["pocketGlow"] = (smooth((t - (mini_at if t >= mini_at else d["pocketAt"])) / 0.4)
                       if (d["pocketAt"] <= t < d["doorAt"] + 1.2 or t >= mini_at) else 0)
    p["airCannon"] = 1 if d["pocketAt"] <= t < d["doorAt"] else 0
    p["beam"] = 1 if (d["beamAt"] <= t < d["pocketAt"]) or (d["reflectAt"] <= t < d["reflectAt"] + 1.1) else 0
    p["reflectDoor"] = smooth((t - d["doorAt"]) / 0.5) if d["doorAt"] <= t < mini_at else 0
    p["openLoopText"] = smooth((t - d["loopTextAt"]) / 0.4) if d["loopTextAt"] <= t < mini_at else 0
    p["miniOmnitrix"] = smooth((t - mini_at) / 0.6)
    p["bothGlow"] = smooth((t - d["friendAt"]) / 0.8)
    p["loopCard"] = smooth((t - d["cardAt"]) / 0.5)
    p["flash"] = 1 - clamp((t - d["transformAt"]) / 0.22) if t >= d["transformAt"] else 0
    return p


def emo_at(t):
    d = A
    ks = [(0, "angry"), (d["dialAt"], "shocked"), (LINES["a2"]["start"] + 0.8, "thinking"),
          (d["transformAt"], "shocked"), (d["chromaAt"], "angry"), (d["beamAt"], "angry"),
          (d["pocketAt"], "shocked"), (d["doorAt"], "fear"), (d["reflectAt"], "shocked"),
          (LINES["c3"]["start"], "thinking"), (d["miniAt"], "shocked"),
          (d["revealAt"], "shocked"), (d["friendAt"], "happy")]
    e = "angry"
    for tt, ee in ks:
        if t >= tt:
            e = ee
    return e


def pose_at(t):
    d = A
    ks = [(0, "clench"), (d["dialAt"], "pointRed"), (d["transformAt"], "freezeAir"),
          (d["chromaAt"], "clench"), (d["beamAt"], "clench"), (d["pocketAt"], "gasp"),
          (d["doorAt"], "freezeAir"), (d["reflectAt"], "gasp"), (d["miniAt"], "chin"),
          (d["revealAt"], "gasp"), (d["friendAt"], "chest")]
    p = "clench"
    for tt, pp in ks:
        if t >= tt:
            p = pp
    return p


BLINKS = [A["dialAt"] + 0.6, A["chromaAt"] + 0.4, A["beamAt"] + 0.5, A["pocketAt"] + 0.5,
          A["doorAt"] + 0.5, A["reflectAt"] + 0.4, A["miniAt"] + 0.5, A["revealAt"] + 0.4]


def _mk_post():
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W / 2) / (W * 0.82)) ** 2 + ((yy - H * 0.46) / (H * 0.82)) ** 2)
    v = np.clip((r - 0.58) / 0.95, 0, 1) ** 1.5
    return (1 - 0.5 * v)[..., None].astype(np.float32)


_VIG = _mk_post()
_GRAIN = [np.random.default_rng(90 + k).normal(0, 3.4, (H, W, 1)).astype(np.int16) for k in range(4)]


# ═══════════════ render ═══════════════
def render(t, subs=True):
    p = props(t)
    cam = Cam(t)
    base = sky().convert("RGBA").copy()

    d = ImageDraw.Draw(base)
    draw_bg(cam, d, t)
    ground_shadows(cam, base, t)
    dust(cam, d, t)

    vis, jaw = vis_at(t)
    blink = blink_at(t, BLINKS)
    emo = emo_at(t)
    pose = pose_at(t)

    # ── ডোরেমন (বাঁয়ে, বেনের দিকে তাকিয়ে) ──
    mini_xy = draw_doraemon(cam, d, t, 250, 1010, 0.74, p["pocketGlow"], p["miniOmnitrix"],
                            p["airCannon"], p["bothGlow"] > 0.3, look=1)
    # ── portal (দুজনের মাঝে, পিছনে) ──
    draw_portal(cam, d, t, p["reflectDoor"], 505, 1000, 0.72)

    # ── বেন / ক্রিস্টামস্টোন (ডানে, বাঁয়ে তাকিয়ে) ──
    omni_xy = (832, 1030)
    if p["chromastone"] < 0.5:
        omni_xy = draw_ben(cam, d, t, 745, 960, 0.74, emo, pose, vis, jaw, blink,
                           p["omnitrix"], look=-1)
    else:
        draw_chromastone(cam, d, t, 735, 960, 0.72, emo, jaw, vis, blink, look=-1)

    # ── গ্লো FX ──
    fx = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if p["omnitrix"] > 0.02:
        glow(fx, cam, omni_xy[0], omni_xy[1], 38 + 20 * p["omnitrix"], GREEN,
             int(110 * p["omnitrix"]))
    if p["pocketGlow"] > 0.02:
        glow(fx, cam, 250, 1064, 56 * p["pocketGlow"], (255, 250, 216), int(120 * p["pocketGlow"]))
    if p["miniOmnitrix"] > 0.02 and mini_xy:
        glow(fx, cam, mini_xy[0], mini_xy[1], 72 * p["miniOmnitrix"], GREEN,
             int(150 * p["miniOmnitrix"]))
    if p["bothGlow"] > 0.02:
        glow(fx, cam, 745, 1040, 132 * p["bothGlow"], CYAN, int(58 * p["bothGlow"]))
        glow(fx, cam, 250, 1060, 126 * p["bothGlow"], GREEN, int(56 * p["bothGlow"]))
    fx_transform(cam, fx, t)
    fx = fx.filter(ImageFilter.GaussianBlur(11))
    base.alpha_composite(fx)

    # ── beam (গ্লো + কোর) ──
    if p["beam"]:
        bl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        if A["beamAt"] <= t < A["pocketAt"]:
            beam(None, bl, cam, (745, 1040), (352, 1052), t, 62)
            radius = 60 + 40 * math.sin(t * 20)
            glow(bl, cam, 352, 1052, radius, PINK, 130)
        else:
            beam(None, bl, cam, (505, 770), (745, 990), t, 48)
            glow(bl, cam, 745, 990, 54, PINK, 120)
        base.alpha_composite(bl.filter(ImageFilter.GaussianBlur(6)))
        core = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        if A["beamAt"] <= t < A["pocketAt"]:
            beam(None, core, cam, (745, 1040), (352, 1052), t, 18)
        else:
            beam(None, core, cam, (505, 770), (745, 990), t, 15)
        base.alpha_composite(core)

    # ── সাদা ফ্ল্যাশ (transform) ──
    if p["flash"] > 0.01:
        fl = Image.new("RGBA", (W, H), (240, 255, 240, int(210 * p["flash"])))
        base.alpha_composite(fl)

    # ── ওভারলে টেক্সট ──
    if subs and p["hookText"] > 0.02:
        a = int(255 * p["hookText"])
        text(base, "ডোরেমন বনাম বেন টেন", fit("ডোরেমন বনাম বেন টেন", 84, 940),
             (255, 255, 255), 540, 214, alpha=a)
        text(base, "জিতবে কে?!", fit("জিতবে কে?!", 60, 700), (250, 204, 21), 540, 300, alpha=a)
    if subs and p["openLoopText"] > 0.02:
        a = int(255 * p["openLoopText"])
        text(base, "কিন্তু পকেটে আরও একটা জিনিস ছিল...",
             fit("কিন্তু পকেটে আরও একটা জিনিস ছিল...", 60, 900), (250, 204, 21),
             540, 1420, alpha=a, plate=True)
    if subs:
        for l in TL["lines"]:
            if l.get("id") == "c3" and p["openLoopText"] > 0.5:
                break
            if l["start"] <= t < l["end"] + 0.22:
                subtitles(base, l, t)
                break

    # ── loop card ──
    if p["loopCard"] > 0.02:
        a = p["loopCard"]
        dd = ImageDraw.Draw(base)
        dd.rectangle([0, 0, W, H], fill=(14, 10, 30, int(238 * a)))
        text(base, "লড়াই থামল...", 54, (255, 255, 255), 540, 560, alpha=int(255 * a))
        text(base, "ডোরেমন", 104, CYAN, 540, 730, alpha=int(255 * a))
        text(base, "নাকি", 68, (255, 255, 255), 540, 852, alpha=int(255 * a))
        text(base, "বেন টেন?", 104, GREEN, 540, 975, alpha=int(255 * a))
        dd.rounded_rectangle([150, 1082, 930, 1218], radius=40, fill=(182, 22, 32, int(255 * a)))
        text(base, "এক শব্দে Comment করো!", 54, (255, 255, 255), 540, 1150, alpha=int(255 * a))

    # ── post ──
    arr = np.asarray(base.convert("RGB"), dtype=np.int16)
    arr = (arr * _VIG).astype(np.int16)
    arr[..., 0] = np.clip(arr[..., 0] * 1.02, 0, 255)
    arr[..., 2] = np.clip(arr[..., 2] * 1.04 + 2, 0, 255)
    arr = arr + _GRAIN[int(t / 2.0) % 4]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


if __name__ == "__main__":
    t = float(sys.argv[1]) if len(sys.argv) > 1 else 3.0
    render(t, subs=(len(sys.argv) <= 3)).save(sys.argv[2] if len(sys.argv) > 2 else "/tmp/db.png")
    print("ok", t)
