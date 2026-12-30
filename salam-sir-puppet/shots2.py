"""হিরো শট — সিনেমাটিক পুনর্নির্মাণ (পাইলট)।

তিনটে শট: mirror (হুক) · jail (ফ্ল্যাশব্যাকের ধাক্কা) · reveal (ক্লিফহ্যাংগার)।
প্রতিটা শটে স্তর-প্যারালাক্স, একটাই মুখ্য আলো, রিম-লাইট, আর ডেপথ-অব-ফিল্ড।
"""

import math
import os
import random
import sys

from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "puppet"))
import rig
import stage2 as S
from stage2 import (CARD, CREAM, CYAN, INK, LAMP, LAMP2, NIGHT, RED, RED2, SLATE,
                    STEEL, WHITE)

P_STAND = rig.P["stand"]


def _blink(t, off=0.0, period=5.6):
    ph = (t + off) % period
    if ph < 0.085:
        return math.sin(math.pi * ph / 0.085)
    return 0.0


def _face(c, name, h, hy, cx=None, dx=0.0, **kw):
    """পুরো ফ্রেমের ভেতরে মাথার কেন্দ্র বসিয়ে পুতুল আঁকা।"""
    x = 0.5 + dx if cx is None else cx
    png = rig.draw(name, int(h * c.S), P_STAND, blink=kw.get("blink", 0.0),
                   look=kw.get("look", (0.0, 0.0)), mouth=kw.get("mouth", 0.0),
                   smile=kw.get("smile", 0.0), ground=False, shadow=False,
                   view=kw.get("view", "front"))
    if kw.get("flip"):
        png = png.transpose(Image.FLIP_LEFT_RIGHT)
    X = x * c.S + c.off[0] - png.width / 2
    Y = hy * c.S + c.off[1] - 0.115 * png.height
    c.im.alpha_composite(png, (int(X), int(Y)))
    return png


# ================================================================== ১ · মিরর (হুক)
def d_mirror(c, u, st):
    t = st["t"]
    c.rect(-0.2, -0.2, 1.2, CARD + 0.2, NIGHT)

    # ---------- দূর: কাচের বাইরে রাত
    with c.layer(depth=0.22, blur=7.0) as L:
        L.grad_v(-0.2, 0.9, (22, 32, 48), (12, 16, 24))
        rnd = random.Random(11)
        for _ in range(16):                       # রাস্তার বাতি — ভেসে থাকা বোকা
            x, y = rnd.uniform(-0.1, 1.1), rnd.uniform(0.05, 0.55)
            r = rnd.uniform(0.010, 0.030)
            L.light(x, y, r * 6, (255, 208, 150), a=rnd.randint(30, 60), hard=2.2)
            L.ell(x, y, r * 0.8, r * 0.8, (255, 214, 158), a=rnd.randint(90, 150))
        L.light(0.78, 0.62, 0.30, (214, 96, 74), a=54, hard=2.4)     # পেছনের টেইল-লাইট
        L.rect(-0.2, 0.80, 1.2, 1.4, (10, 12, 17))

    # ---------- মধ্য: গাড়ির ভেতর, মিরর-শেল
    with c.layer(depth=0.62, blur=1.6) as L:
        L.grad_v(-0.2, 0.34, (26, 31, 42), (14, 17, 24))              # ছাদ
        L.poly([(-0.2, 0.0), (0.10, 0.0), (0.02, 0.36), (-0.2, 0.36)], (18, 21, 28))
        L.poly([(1.2, 0.0), (0.90, 0.0), (0.98, 0.36), (1.2, 0.36)], (18, 21, 28))
        # মিরর-ফ্রেম: দুই টোন ধাতু
        mx0, my0, mx1, my1 = 0.115, 0.085, 0.885, 0.415
        L.rect(mx0 - 0.020, my0 - 0.020, mx1 + 0.020, my1 + 0.020, (26, 28, 34))
        L.rect(mx0 - 0.016, my0 - 0.016, mx1 + 0.016, my1 + 0.016, (58, 62, 72))
        L.rect(mx0 - 0.010, my0 - 0.010, mx1 + 0.010, my0 + 0.004, (96, 102, 114))
        L.rect(mx0 - 0.010, my1 - 0.006, mx1 + 0.010, my1 + 0.010, (30, 32, 38))

    # ---------- কাচ + মুখ
    with c.layer(depth=0.86, blur=0.4) as L:
        mx0, my0, mx1, my1 = 0.115, 0.085, 0.885, 0.415
        L.rect(mx0, my0, mx1, my1, (24, 29, 38))
        L.grad_v(my0, my1, (34, 42, 56), (16, 19, 26))
        # আয়নার ভেতরে আরিফ — লম্বা মুখ, চোখ ক্যামেরায়
        _face(L, "arif", 1.72, 0.255, cx=0.44, blink=_blink(t),
              look=(0.03 + 0.02 * math.sin(t * 0.7), 0.02), smile=0.06)
        # কাঁধের ওপারে সিকদার — অর্ধেক অন্ধকারে, শুধু হাসিটা
        _face(L, "sikdar", 0.92, 0.215, cx=0.74, blink=0.45, mouth=0.5, smile=1.0)
        L.rect(0.115, 0.085, 0.885, 0.415, (6, 8, 12), a=46)          # কাচের আঁধার
        L.poly([(0.13, 0.09), (0.36, 0.09), (0.16, 0.41), (0.115, 0.41)],
               (170, 196, 220), a=26)                                 # ঝিলিক
        L.rect(0.115, 0.085, 0.885, 0.096, (150, 170, 190), a=34)     # ওপরের প্রতিফলন

    # ---------- কাছের: ড্যাশ ও হাত
    with c.layer(depth=1.25, blur=2.2) as L:
        L.grad_v(0.86, CARD + 0.1, (14, 15, 20), (7, 8, 11))
        L.poly([(-0.2, 0.86), (1.2, 0.86), (1.2, 1.02), (-0.2, 1.06)], (18, 19, 25))
        L.light(0.30, 0.99, 0.16, (86, 150, 168), a=40, hard=2.0)     # ক্লাস্টার
        L.ell(0.30, 0.99, 0.035, 0.030, (60, 118, 132), a=150)
        L.ell(0.39, 0.99, 0.026, 0.024, (58, 96, 120), a=120)

    # ---------- আলো ও বৃষ্টি
    c.light(0.18, 0.10, 0.55, (150, 190, 220), a=42, hard=2.4)        # কাচের ঠান্ডা আলো
    c.light(0.86, 0.72, 0.34, (214, 96, 74), a=34, hard=2.2)          # টেইল-লাইট আভা
    S.rain_layer(c.im, int(t * 16) + 5, n=150, alpha=30)
    return c.im


# ================================================================== ২ · জেল
def d_jail(c, u, st):
    t = st["t"]
    c.rect(-0.2, -0.2, 1.2, CARD + 0.2, (8, 9, 12))

    # ---------- দূর: করিডোর
    with c.layer(depth=0.20, blur=9.0) as L:
        L.grad_v(-0.2, 1.0, (30, 30, 30), (12, 12, 13))
        L.poly([(-0.1, 0.62), (1.1, 0.62), (1.1, 1.4), (-0.1, 1.4)], (16, 16, 17))
        for i in range(5):                    # দূরের আলো-দাগ
            L.light(0.5 + (i - 2) * 0.16, 0.30, 0.10, LAMP, a=26, hard=2.0)
        L.light(0.5, 0.18, 0.55, LAMP, a=40, hard=2.6)

    # ---------- মধ্য: সেল, বাবা
    with c.layer(depth=0.55, blur=2.4) as L:
        L.grad_v(0.10, 1.2, (26, 26, 27), (11, 11, 12))
        L.poly([(-0.1, 0.66), (1.1, 0.66), (1.1, 1.3), (-0.1, 1.3)], (18, 18, 19))
        # মেঝের প্রতিফলন
        L.poly([(0.12, 0.66), (0.88, 0.66), (0.72, 1.25), (0.28, 1.25)],
               (34, 32, 30), a=120)
        # বাবা — ওপরের আলোয়, আধখানা মুখ ছায়ায়
        L.actor("baba", 0.52, 0.90, 0.60, dict(P_STAND, aL=3, aR=3, lean=-1),
                blink=_blink(t, 0.6), look=(0.0, 0.10), smile=0.0,
                rim=(240, 196, 140), rim_dx=0.006, rim_dy=-0.006, rim_a=170,
                shade=(12, 16, 26), shadow_a=150)
        # ওপরের বাতি
        L.rect(0.34, 0.055, 0.66, 0.075, (40, 34, 26))
        L.rect(0.365, 0.075, 0.635, 0.086, LAMP2)
        L.light(0.50, 0.075, 0.22, LAMP2, a=90, hard=2.6)

    # ---------- বাতির শঙ্কু ও ধুলো
    c.cone(0.50, 0.09, 0.50, 0.95, 0.10, 0.34, LAMP, a=26)
    c.motes(4, n=34, col=(255, 236, 200), a=70, y0=0.10, y1=0.75)

    # ---------- কাছের: গ্রিল
    with c.layer(depth=1.12, blur=2.6) as L:
        for i in range(7):
            x = 0.03 + i * 0.158
            L.rect(x - 0.014, 0.0, x + 0.014, CARD, (12, 12, 14))
            L.rect(x + 0.010, 0.0, x + 0.017, CARD, (74, 70, 64), a=120)   # গ্রিলে আলোর রেখা
        for y in (0.30, 0.86):
            L.rect(-0.1, y - 0.010, 1.1, y + 0.010, (14, 14, 16))
            L.rect(-0.1, y - 0.011, 1.1, y - 0.007, (78, 74, 68), a=90)

    # ---------- সবচেয়ে সামনে: আরিফের কাঁধ
    with c.layer(depth=1.55, blur=9.0) as L:
        L.actor("arif", 0.03, 1.28, 1.55, P_STAND, view="back",
                silhouette=(4, 4, 6), shadow=False)

    c.light(0.5, 0.16, 0.62, LAMP, a=34, hard=2.4)
    return c.im


# ================================================================== ৩ · রিভিল
def d_reveal(c, u, st):
    t = st["t"]
    c.rect(-0.2, -0.2, 1.2, CARD + 0.2, (4, 4, 6))

    # ---------- দূর: পেছনের জানালা
    with c.layer(depth=0.28, blur=11.0) as L:
        L.rect(0.52, 0.05, 1.05, 0.42, (26, 34, 44))
        L.grad_v(0.05, 0.42, (34, 46, 60), (16, 20, 28))
        rnd = random.Random(7)
        for _ in range(9):
            x, y = rnd.uniform(0.56, 1.0), rnd.uniform(0.08, 0.38)
            L.light(x, y, 0.10, (255, 200, 150), a=rnd.randint(26, 52), hard=2.2)

    # ---------- মধ্য: সিট, সিকদার
    with c.layer(depth=0.62, blur=1.4) as L:
        L.rect(-0.2, 0.66, 1.4, 1.6, (18, 16, 16))
        L.rect(-0.2, 0.62, 1.4, 0.68, (30, 26, 25))
        L.actor("sikdar", 0.54, 1.16, 0.98,
                dict(P_STAND, lean=9, neck=-2, aL=24, eL=36, aR=14, eR=26),
                blink=_blink(t, 2.4), look=(-0.05, 0.10), smile=0.9,
                mouth=st.get("sik_mouth", 0.0),
                rim=(90, 150, 176), rim_dx=-0.006, rim_dy=0.004, rim_a=150,
                shade=(8, 10, 14), shadow_a=170)
        # হাতে রেকর্ডার
        rx, ry = 0.30, 0.60
        L.rect(rx, ry, rx + 0.175, ry + 0.072, (20, 20, 24))
        for i in range(6):
            L.rect(rx + 0.012 + i * 0.026, ry + 0.010, rx + 0.023 + i * 0.026,
                   ry + 0.060, (9, 9, 11))
        L.ell(rx + 0.088, ry + 0.090, 0.050, 0.030, (128, 82, 58))    # হাত
        L.ell(rx + 0.088, ry + 0.086, 0.040, 0.022, (146, 96, 68))

    # ---------- LED + ফোনের ঠান্ডা আলো
    on = 0.4 + 0.6 * abs(math.sin(t * 2.2))
    c.light(0.465, 0.640, 0.16, RED2, a=int(110 * on), hard=2.6)
    c.ell(0.465, 0.640, 0.011, 0.011, RED2)
    c.light(0.54, 1.12, 0.55, CYAN, a=44, hard=2.2)                   # নিচ থেকে ফোন

    # ---------- সামনে: আরিফের কাঁধ (ফোকাসের বাইরে)
    with c.layer(depth=1.5, blur=10.0) as L:
        L.actor("arif", 0.06, 1.42, 1.60, P_STAND, view="back",
                silhouette=(3, 3, 4), shadow=False)

    c.light(0.50, 0.30, 0.50, (40, 60, 80), a=26, hard=2.4)
    return c.im
