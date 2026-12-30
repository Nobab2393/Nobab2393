"""ফ্ল্যাট ভেক্টর পটভূমি — 'সালাম, স্যার' পার্ট ১-এর প্রতিটি দৃশ্য।

সব আঁকা হয় কার্ড-এককে (প্রস্থ = ১.০, উচ্চতা = ১.৯৬৮)। ক্যামেরা শুধু S আর off
বদলায়, তাই জুম-প্যানেও রেখা ঝাপসা হয় না।
"""

import math
import random

import style as ST
from PIL import ImageChops
from cast import figure, head_png
from btext import B

INK = ST.INK
LW = ST.LW

NIGHT = (149, 126, 105)
NIGHT2 = (153, 130, 108)
WARM = (153, 122, 106)
TILE = (240, 238, 230)
RED = (230, 77, 63)
GOLD = (255, 193, 58)
CREAM = (253, 250, 240)
STEEL = (233, 221, 210)
WOOD = (134, 100, 70)
WOOD2 = (157, 131, 109)
GREY = (158, 148, 138)


class Ctx:
    """ফ্রেম + ক্যামেরা।"""

    def __init__(self, im, zoom=1.0, fx=0.5, fy=0.984):
        self.zoom, self.fx, self.fy = zoom, fx, fy
        self.setup(im)

    def setup(self, im):
        self.im = im
        self.W, self.H = im.size
        self.d = ST.ImageDraw.Draw(im)
        self.refresh()

    def new(self, fill):
        """একই মাপে নতুন ফ্রেম (স্টেজ বদল)।"""
        im = ST.Image.new("RGBA", (self.W, self.H), tuple(fill) + (255,))
        self.setup(im)
        return im

    def refresh(self, zoom=None, fx=None, fy=None):
        if zoom is not None:
            self.zoom = zoom
        if fx is not None:
            self.fx = fx
        if fy is not None:
            self.fy = fy
        self.S = self.im.width * self.zoom
        self.off = (self.im.width / 2 - self.fx * self.S,
                    self.im.height / 2 - self.fy * self.S)

    def pen(self):
        return ST.Pen(self.d, 1.0, self.S, self.off)

    # কার্ড → পিক্সেল
    def px(self, x, y):
        return (self.off[0] + x * self.S, self.off[1] + y * self.S)

    def rect(self, x0, y0, x1, y1, fill, lw=0):
        p = self.pen()
        p.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], fill, lw=bool(lw))

    def put(self, png, x, y, anchor="mb"):
        """কার্ড-বিন্দুতে ছবি বসানো (anchor: mb = নিচের মাঝ)।"""
        if anchor[0] == "m":
            X = int(x * self.S + self.off[0] - png.width / 2)
        elif anchor[0] == "r":
            X = int(x * self.S + self.off[0] - png.width)
        else:
            X = int(x * self.S + self.off[0])
        if anchor[1] == "b":
            Y = int(y * self.S + self.off[1] - png.height)
        elif anchor[1] == "m":
            Y = int(y * self.S + self.off[1] - png.height / 2)
        else:
            Y = int(y * self.S + self.off[1])
        self.im.alpha_composite(png, (X, Y))

    def text(self, x, y, s, size_px, col=INK, anchor="mm"):
        """size_px = কার্ড-একক নয়, পিক্সেল (ক্যামেরা-জুমে বেড়ে যায়)।"""
        sz = max(8, int(size_px * self.zoom))
        B().draw(self.im, self.px(x, y), s, sz, color=col + (255,), anchor=anchor)


# ------------------------------------------------------------------ helpers
def vignette(im, strength=70):
    """কোণা একটু গাঢ় — ফ্ল্যাট ব্লক দিয়ে, গ্রেডিয়েন্ট ছাড়া।"""
    w, h = im.size
    lay = ST.Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ST.ImageDraw.Draw(lay)
    band = int(h * 0.16)
    for i in range(6):
        a = int(strength * (i + 1) / 6 * 0.20)
        d.rectangle([0, i * band // 6, w, i * band // 6 + 1], fill=(0, 0, 0, a))
    im.alpha_composite(lay)


def rain(im, seed, alpha=90, n=140, col=(248, 228, 210)):
    rnd = random.Random(seed)
    lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ST.ImageDraw.Draw(lay)
    w, h = im.size
    for _ in range(n):
        x = rnd.uniform(-0.1, 1.1) * w
        y = rnd.uniform(0, 1) * h
        ln = rnd.uniform(0.02, 0.055) * h
        d.line([(x, y), (x + ln * 0.22, y + ln)], fill=col + (rnd.randint(40, alpha),), width=2)
    im.alpha_composite(lay)


def sky_paint(p, x=0.80, y=0.30, r=0.13, sun=(247, 205, 106), sun2=(250, 226, 158),
        cloud=(252, 250, 244), cw=1.0, cy_=0.62):
    """ফ্ল্যাট আকাশ — হলুদ সূর্য আর সাদা মেঘ।"""
    p.ell(x, y, r * 1.26, r * 1.26, sun2, lw=False)
    p.ell(x, y, r, r, sun, lw=False)
    bx, by = x - 0.30 * cw, y + r * (cy_ + 0.30)
    for dx, dy, rx, ry in ((-0.052, 0.020, 0.062, 0.040), (0.0, 0.0, 0.086, 0.052),
                           (0.058, 0.018, 0.058, 0.038), (0.020, -0.026, 0.054, 0.046),
                           (-0.030, -0.014, 0.050, 0.042)):
        p.ell(bx + dx, by + dy, rx, ry, cloud, lw=False)


# -------------------------------------------------------------------- দৃশ্য
def sc_windshield(c, u, rain_seed=1, lights=1.0):
    """রাতের গাড়ির ভেতর — সামনের কাচ, বৃষ্টি, শহরের আলো।"""
    im = c.new((96, 88, 90))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    # কাচের ওপরে রাতের শহর
    p.poly([(0, 0.02), (1, 0.02), (1, 0.72), (0, 0.78)], (152, 129, 107), lw=False)
    # বাড়ির সারি
    rnd = random.Random(3)
    x = -0.04
    while x < 1.06:
        w = rnd.uniform(0.07, 0.13)
        top = rnd.uniform(0.30, 0.52)
        p.poly([(x, top), (x + w, top - 0.01), (x + w, 0.80), (x, 0.82)],
               (149, 126, 105) if rnd.random() < 0.5 else (151, 128, 107), lw=False)
        for i in range(3):
            for j in range(3):
                if rnd.random() < 0.55 * lights:
                    wx = x + 0.012 + i * (w - 0.024) / 3
                    wy = top + 0.03 + j * 0.06
                    p.poly([(wx, wy), (wx + 0.014, wy), (wx + 0.014, wy + 0.022),
                            (wx, wy + 0.022)], (251, 230, 165), lw=False)
        x += w
    # রাস্তার আলো
    for lx, ly, r in [(0.14, 0.60, 0.028), (0.52, 0.56, 0.024), (0.86, 0.62, 0.026)]:
        lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
        X, Y = c.px(lx, ly)
        for rr, a in [(r * 2.6, 26), (r, 120)]:
            ST.ImageDraw.Draw(lay).ellipse([X - rr * c.S, Y - rr * c.S, X + rr * c.S, Y + rr * c.S],
                                           fill=(246, 226, 160, int(a * lights)))
        im.alpha_composite(lay)
    # ড্যাশবোর্ড
    p.poly([(0.0, 1.36), (1.0, 1.24), (1.0, 1.968), (0.0, 1.968)], (150, 135, 120))
    p.poly([(0.0, 1.24), (1.0, 1.12), (1.0, 1.24), (0.0, 1.36)], (153, 140, 127), lw=False)
    # রিয়ার-ভিউ মিরর
    p.rrect(0.28, 0.03, 0.72, 0.19, 0.02, (149, 133, 117))
    p.rrect(0.30, 0.045, 0.70, 0.175, 0.015, (156, 132, 110), lw=False)
    p.line([(0.50, 0.19), (0.50, 0.26)], (149, 133, 117), w=c.S * 0.024)
    # স্টিয়ারিং হুইল
    p.ell(0.50, 1.78, 0.34, 0.34, (148, 133, 117))
    p.ell(0.50, 1.78, 0.245, 0.245, (150, 127, 106), lw=False)
    p.rrect(0.42, 1.70, 0.58, 1.86, 0.02, (148, 133, 117), lw=False)
    rain(im, rain_seed, alpha=95, n=120)
    return im


def im_size(c):
    return (c.im.width, c.im.height)


def sc_mirror(c, u, who="arif", mouth=0.0, blink=0.0, look=(0, 0), smile=0.30, nod=0.0,
              gest=(0.0, 0.0)):
    """বাথরুমের আয়না — কাচের ভেতরে ঠিক পুরো শরীর।"""
    im = c.new((247, 242, 231))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    for i in range(1, 9):
        p.line([(0, i * 0.24), (1, i * 0.24)], (239, 245, 232), w=LW * 1.2)
    for i in range(1, 4):
        p.line([(i * 0.25, 0), (i * 0.25, 1.50)], (239, 245, 232), w=LW * 1.2)
    # আয়নার ফ্রেম
    fx0, fy0, fx1, fy1 = 0.07, 0.14, 0.93, 1.30
    p.rrect(fx0 - 0.022, fy0 - 0.022, fx1 + 0.022, fy1 + 0.022, 0.012, (157, 136, 115))
    p.rrect(fx0, fy0, fx1, fy1, 0.008, (238, 236, 226), lw=False)
    # কাচের ভেতরের হালকা আভা
    p.poly([(fx0 + 0.06, fy0), (fx0 + 0.20, fy0), (fx0 + 0.02, fy1), (fx0, fy1)],
           (246, 243, 232), lw=False)
    # ---- আয়নায় আরিফ (মাস্ক করা)
    h = 0.92
    fig = figure(who, int(h * c.S), dict(armL=7 + gest[0], armR=7 + gest[1],
                                         elbowL=5 + abs(gest[0]) * 0.6,
                                         elbowR=5 + abs(gest[1]) * 0.6, legL=3, legR=3),
                 blink=blink, look=look, mouth=mouth, smile=smile, nod=nod)
    lay = ST.Image.new("RGBA", c.W * 3 // 3 and im.size, (0, 0, 0, 0))
    X = int((fx0 + 0.5 * (fx1 - fx0)) * c.S + c.off[0] - fig.width / 2)
    Y = int((fy1 - 0.03) * c.S + c.off[1] - fig.height)
    lay.alpha_composite(fig, (X, Y))
    m = ST.Image.new("L", im.size, 0)
    x0, y0 = c.px(fx0, fy0)
    x1, y1 = c.px(fx1, fy1)
    ST.ImageDraw.Draw(m).rectangle([x0, y0, x1, y1], fill=255)
    im.paste(lay, (0, 0), ImageChops.multiply(m, lay.split()[3]))
    # ফ্রেমের রেখা আবার ওপরে
    p.rrect(fx0 - 0.022, fy0 - 0.022, fx1 + 0.022, fy1 + 0.022, 0.012, None) if False else None
    for (ax, ay, bx, by) in [(fx0 - 0.022, fy0 - 0.022, fx1 + 0.022, fy0 - 0.022),
                             (fx0 - 0.022, fy1 + 0.022, fx1 + 0.022, fy1 + 0.022),
                             (fx0 - 0.022, fy0 - 0.022, fx0 - 0.022, fy1 + 0.022),
                             (fx1 + 0.022, fy0 - 0.022, fx1 + 0.022, fy1 + 0.022)]:
        p.line([(ax, ay), (bx, by)], (157, 136, 115), w=LW * c.S * 2.6)
    # বেসিন
    p.poly([(0.0, 1.32), (1.0, 1.32), (1.0, 1.46), (0.0, 1.46)], (250, 247, 235))
    p.rrect(0.30, 1.35, 0.70, 1.45, 0.045, (254, 252, 241), lw=False)
    p.rrect(0.795, 1.25, 0.835, 1.36, 0.012, (239, 230, 222))
    p.line([(0.815, 1.27), (0.815, 1.21), (0.745, 1.21)], (239, 230, 222), w=c.S * 0.018)
    p.poly([(0.0, 1.46), (1.0, 1.46), (1.0, 1.968), (0.0, 1.968)], (156, 138, 125))
    vignette(im, 70)
    return im


def sc_office(c, u, sikdar_mouth=0.0, arif_mouth=0.0, pat=0.0, blink_s=0.0,
              blink_a=0.0, look_a=(0, 0), look_s=(0, 0), smile_s=0.35, smile_a=0.25):
    """সিকদারের চেম্বার — ডেস্ক, ব্লাইন্ড, কাঁধে হাত।"""
    im = c.new((240, 230, 214))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    # জানালা + ব্লাইন্ড
    p.rrect(0.06, 0.08, 0.58, 0.86, 0.01, (151, 131, 113))
    for i in range(11):
        y = 0.115 + i * 0.068
        p.poly([(0.065, y), (0.575, y), (0.575, y + 0.036), (0.065, y + 0.036)],
               (230, 224, 201) if i % 2 == 0 else (237, 229, 205), lw=False)
    p.line([(0.32, 0.08), (0.32, 0.86)], (151, 140, 129), w=LW * 1.4)
    # দেয়ালে ফ্রেম
    p.rrect(0.66, 0.12, 0.92, 0.44, 0.008, (160, 137, 111))
    p.rrect(0.675, 0.135, 0.905, 0.425, 0.008, (245, 234, 210), lw=False)
    p.rrect(0.70, 0.52, 0.92, 0.80, 0.008, (160, 137, 111))
    p.rrect(0.715, 0.535, 0.905, 0.785, 0.008, (243, 234, 210), lw=False)
    # সিকদার (ডেস্কের পেছনে, ডেস্কে কাটা)
    fig_s = figure("sikdar", int(0.98 * c.S), dict(armL=8, armR=8, elbowL=6, elbowR=6,
                                                   legL=2, legR=2),
                   blink=blink_s, look=look_s, mouth=sikdar_mouth, smile=smile_s)
    c.put(fig_s, 0.33, 1.36)
    # ডেস্ক
    p.poly([(0.0, 1.18), (1.0, 1.12), (1.0, 1.40), (0.0, 1.46)], (159, 120, 81))
    p.poly([(0.0, 1.46), (1.0, 1.40), (1.0, 1.72), (0.0, 1.78)], (163, 138, 113), lw=False)
    p.poly([(0.0, 1.78), (1.0, 1.72), (1.0, 1.968), (0.0, 1.968)], (153, 127, 106), lw=False)
    # ডেস্কে ফাইল-কাগজ
    p.poly([(0.05, 1.27), (0.29, 1.24), (0.31, 1.36), (0.07, 1.39)], CREAM)
    p.poly([(0.075, 1.29), (0.265, 1.265), (0.275, 1.31), (0.085, 1.335)],
           (245, 239, 221), lw=False)
    p.rrect(0.38, 1.235, 0.46, 1.30, 0.004, (157, 144, 131))          # ফাইল-স্ট্যান্ড
    p.poly([(0.05, 1.235), (0.30, 1.205), (0.31, 1.30), (0.06, 1.33)], (251, 246, 231), lw=False)
    # আরিফ — ডেস্কের সামনে, পাশে
    fig_a = figure("arif", int(1.00 * c.S), dict(armL=10, armR=10, elbowL=8, elbowR=8,
                                                 legL=3, legR=3),
                   blink=blink_a, look=look_a, mouth=arif_mouth, smile=smile_a)
    c.put(fig_a, 0.66, 1.90)
    # কাঁধে হাত
    if pat > 0:
        d2 = c.d
        a0 = c.px(0.40, 0.76)
        a1 = c.px(0.50, 1.00)
        a2 = c.px(0.52 + 0.12 * pat, 1.14)
        r = 0.026 * c.S
        d2.line([a0, a1, a2], fill=INK, width=int(r * 2 + LW * c.S * 2), joint="curve")
        d2.line([a0, a1, a2], fill=(160, 111, 140), width=int(r * 2), joint="curve")
        d2.ellipse([a2[0] - r * 1.15, a2[1] - r * 1.15, a2[0] + r * 1.15, a2[1] + r * 1.15],
                   fill=(228, 178, 126), outline=INK, width=int(LW * c.S * 1.6))
    vignette(im, 80)
    return im


def sc_tv(c, u, static=0.5, mouth=0.0, blink=0.0):
    """পুরোনো টিভি — ব্রেকিং নিউজ।"""
    im = c.new((236, 228, 214))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    p.ell(0.52, 1.05, 0.66, 0.60, (154, 130, 120), lw=False)
    # ক্যাবিনেট
    p.poly([(0.10, 1.26), (0.90, 1.26), (0.90, 1.52), (0.10, 1.52)], (142, 105, 70))
    p.poly([(0.10, 1.52), (0.90, 1.52), (0.90, 1.968), (0.10, 1.968)], (159, 132, 110), lw=False)
    p.line([(0.50, 1.52), (0.50, 1.96)], (155, 128, 107), w=LW * 1.6)
    for x in (0.16, 0.84):
        p.rrect(x - 0.012, 1.55, x + 0.012, 1.90, 0.006, (178, 140, 95), lw=False)
    # টিভির বডি
    p.rrect(0.13, 0.30, 0.87, 1.26, 0.028, (153, 144, 139))
    p.rrect(0.16, 0.34, 0.72, 1.22, 0.02, (148, 137, 127), lw=False)
    # পর্দা
    p.rrect(0.173, 0.355, 0.707, 1.205, 0.02, (150, 128, 104), lw=False)
    # নিউজরিডার (কাঁধ তারপর মাথা, পর্দার ভেতরে)
    d2 = c.d
    sx0 = c.px(0.30, 1.15)[0]
    sx1 = c.px(0.60, 1.15)[0]
    d2.chord([sx0, c.px(0.30, 0.86)[1], sx1, c.px(0.30, 1.15)[1]], 180, 360,
             fill=(156, 137, 119))
    hh = int(0.21 * c.S)
    head = head_png("sikdar", hh, blink=blink, mouth=mouth, smile=0.1)
    hx, hy = c.px(0.44, 0.52)
    c.im.alpha_composite(head, (int(hx - head.width / 2), int(hy)))
    # স্ক্যানলাইন
    for i in range(22):
        y = 0.365 + i * 0.038
        p.poly([(0.175, y), (0.705, y), (0.705, y + 0.009), (0.175, y + 0.009)],
               (174, 152, 126), lw=False)
    # টিকার
    p.poly([(0.173, 1.10), (0.707, 1.10), (0.707, 1.205), (0.173, 1.205)], (197, 59, 48))
    c.text(0.44, 1.152, "ব্রেকিং নিউজ", 30, CREAM)
    # নব
    for i in range(3):
        p.ell(0.795, 0.46 + i * 0.16, 0.030, 0.030, (223, 215, 198))
    p.rrect(0.755, 1.02, 0.835, 1.12, 0.01, (161, 156, 146), lw=False)
    # সামনে কিশোর আরিফ (পিঠ, ডান পাশে, ফ্রেমে কাটা)
    fig = figure("young", int(1.55 * c.S), dict(armL=10, armR=10, elbowL=6, elbowR=6,
                                                legL=3, legR=3),
                 blink=blink, look=(-0.7, 0.1), mouth=0.0, smile=0.0)
    c.put(fig, 0.94, 2.10)
    vignette(im, 90)
    return im


def sc_jail(c, u, mouth=0.0, blink=0.0, look=(0, 0), smile=0.0):
    """জেলের করিডোর — গ্রিলের ওপাশে বাবা।"""
    im = c.new((222, 216, 208))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    # দেয়ালের প্লেন
    p.poly([(0, 0), (0.18, 0.16), (0.18, 1.74), (0, 1.968)], (153, 144, 135), lw=False)
    p.poly([(1, 0), (0.82, 0.16), (0.82, 1.74), (1, 1.968)], (152, 142, 132), lw=False)
    p.poly([(0, 0), (1, 0), (0.82, 0.16), (0.18, 0.16)], (150, 139, 128), lw=False)
    p.poly([(0, 1.968), (1, 1.968), (0.82, 1.74), (0.18, 1.74)], (153, 143, 134), lw=False)
    p.poly([(0.18, 0.16), (0.82, 0.16), (0.82, 1.74), (0.18, 1.74)], (158, 151, 145), lw=False)
    # সেলের ভেতর
    p.poly([(0.21, 0.20), (0.79, 0.20), (0.79, 1.70), (0.21, 1.70)], (153, 144, 136), lw=False)
    p.poly([(0.21, 0.20), (0.79, 0.20), (0.79, 0.62), (0.21, 0.66)], (149, 137, 125), lw=False)
    # বাবা ভেতরে, মেঝেতে আলোর গোলায়
    lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
    x, y = c.px(0.50, 1.66)
    ST.ImageDraw.Draw(lay).ellipse([x - 0.30 * c.S, y - 0.18 * c.S, x + 0.30 * c.S, y + 0.06 * c.S],
                                   fill=(236, 232, 208, 44))
    im.alpha_composite(lay)
    fig = figure("baba", int(1.12 * c.S), dict(armL=6, armR=6, elbowL=5, elbowR=5,
                                               legL=3, legR=3),
                 blink=blink, look=look, mouth=mouth, smile=smile)
    c.put(fig, 0.50, 1.66)
    # গ্রিল
    for i in range(7):
        x = 0.225 + i * 0.093
        p.poly([(x, 0.19), (x + 0.011, 0.19), (x + 0.011, 1.72), (x, 1.72)], (147, 135, 123))
    for yy in (0.52, 1.30):
        p.poly([(0.205, yy), (0.795, yy), (0.795, yy + 0.016), (0.205, yy + 0.016)], (146, 132, 119))
    p.poly([(0.21, 0.145), (0.79, 0.145), (0.79, 0.20), (0.21, 0.20)], (147, 134, 121))
    # আলোর শaft
    lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
    d2 = ST.ImageDraw.Draw(lay)
    d2.polygon([c.px(0.36, 0.0), c.px(0.60, 0.0), c.px(0.30, 1.66), c.px(0.74, 1.66)],
               fill=(244, 240, 214, 18))
    im.alpha_composite(lay)
    vignette(im, 110)
    return im


def sc_crowd(c, u, mouth=0.0, blink=0.0, look=(0, 0)):
    """রাতের বাজার — ভিড়ের মাঝে কিশোর আরিফ।"""
    im = c.new((150, 130, 110))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    # দোকানের সারি
    for i, (x, w, col) in enumerate([(-0.05, 0.36, (157, 133, 111)), (0.34, 0.34, (155, 131, 109)),
                                     (0.66, 0.42, (157, 133, 111))]):
        p.poly([(x, 0.30), (x + w, 0.26), (x + w, 1.30), (x, 1.34)], col, lw=False)
        p.poly([(x + 0.02, 0.24), (x + w - 0.02, 0.215), (x + w - 0.02, 0.30),
                (x + 0.02, 0.325)], (161, 146, 112), lw=False)

        p.poly([(x + 0.02, 1.02), (x + w - 0.02, 1.00), (x + w - 0.02, 1.08),
                (x + 0.02, 1.10)], (239, 209, 150), lw=False)
        for k in range(3):
            p.poly([(x + 0.05 + k * 0.10, 0.70), (x + 0.10 + k * 0.10, 0.695),
                    (x + 0.10 + k * 0.10, 0.95), (x + 0.05 + k * 0.10, 0.955)],
                   (158, 136, 114), lw=False)
    # ছাউনি
    p.poly([(0, 0.18), (1, 0.12), (1, 0.30), (0, 0.36)], (151, 129, 108), lw=False)
    # ভিড় — বড়, নিচে কাটা
    for i, (x, hh, col) in enumerate([(0.05, 1.34, (151, 129, 107)), (0.20, 1.52, (150, 128, 106)),
                                      (0.34, 1.40, (152, 129, 107)), (0.68, 1.46, (150, 128, 106)),
                                      (0.84, 1.36, (151, 129, 107)), (0.96, 1.58, (149, 127, 106))]):
        p.ell(x, 1.60 - hh, 0.075, 0.086, col, lw=False)
        p.poly([(x - 0.085, 1.60 - hh + 0.07), (x + 0.085, 1.60 - hh + 0.07),
                (x + 0.115, 1.968), (x - 0.115, 1.968)], col, lw=False)
    # সামনের ভিড় (ফ্রেমে কাটা)
    for x, hh in ((0.02, 1.72), (0.97, 1.80)):
        p.ell(x, 1.62 - hh, 0.085, 0.095, (148, 126, 105), lw=False)
        p.poly([(x - 0.095, 1.62 - hh + 0.08), (x + 0.095, 1.62 - hh + 0.08),
                (x + 0.13, 1.968), (x - 0.13, 1.968)], (148, 126, 105), lw=False)
    # কিশোর আরিফ
    fig = figure("young", int(1.50 * c.S), dict(armL=9, armR=9, elbowL=6, elbowR=6,
                                                legL=3, legR=3),
                 blink=blink, look=look, mouth=mouth, smile=0.12)
    c.put(fig, 0.47, 2.12)
    vignette(im, 80)
    return im


def sc_news_arrest(c, u, mouth=0.0, blink=0.0):
    """কাছে টিভি — হাতকড়া পরা বাবার ছবি (খবরের ফুটেজ)।"""
    im = c.new((168, 152, 138))
    p = ST.Pen(ST.ImageDraw.Draw(im), 1.0, c.S, c.off)
    p.poly([(0, 0), (1, 0), (1, 1.968), (0, 1.968)], (147, 134, 121))
    # টিভি স্ক্রিন পুরো ফ্রেম জুড়ে, ভেতরে ছবি
    p.poly([(0.06, 0.20), (0.94, 0.20), (0.94, 1.46), (0.06, 1.46)], (157, 151, 143))
    p.poly([(0.08, 0.22), (0.92, 0.22), (0.92, 1.44), (0.08, 1.44)], (157, 132, 111), lw=False)
    # ফ্ল্যাশ/ক্যামেরার ঝলক
    p.poly([(0.08, 0.22), (0.55, 0.22), (0.30, 1.44), (0.08, 1.44)], (160, 135, 113), lw=False)
    # বাবা মাঝখানে
    hb = 1.02
    fig = figure("baba", int(hb * c.S), dict(armL=18, armR=18, elbowL=26, elbowR=26,
                                             legL=3, legR=3),
                 blink=blink, look=(0, 0.1), mouth=mouth, smile=0.0)
    c.put(fig, 0.50, 1.42)
    # হাতকড়া (কব্জিতে, সামনে জোড়া)
    d2 = c.d
    r = 0.034 * c.S
    for hxp2, hyp2 in ((0.335, 1.245), (0.665, 1.245)):
        cxx, cyy = c.px(hxp2, hyp2)
        d2.ellipse([cxx - r * 0.95, cyy - r * 0.80, cxx + r * 0.95, cyy + r * 0.80],
                   outline=(246, 238, 230), width=int(0.013 * c.S))
        d2.arc([cxx - r * 0.95, cyy - r * 0.80, cxx + r * 0.95, cyy + r * 0.80],
               200, 340, fill=(223, 213, 203), width=int(0.006 * c.S))
    # স্ক্যানলাইন (হালকা)
    lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
    d3 = ST.ImageDraw.Draw(lay)
    for i in range(24):
        y0 = c.px(0.08, 0.24 + i * 0.05)[1]
        y1 = y0 + max(1, int(0.008 * c.S))
        d3.rectangle([c.px(0.08, 0)[0], y0, c.px(0.92, 0)[0], y1], fill=(200, 240, 236, 26))
    im.alpha_composite(lay)
    # নিচে টিকার
    p.poly([(0.06, 1.46), (0.94, 1.46), (0.94, 1.60), (0.06, 1.60)], (197, 59, 48))
    c.text(0.50, 1.53, "অভিযোগ: আত্মসাৎ", 30, CREAM)
    p.poly([(0.06, 1.60), (0.94, 1.60), (0.94, 1.968), (0.06, 1.968)], (146, 130, 114), lw=False)
    vignette(im, 120)
    return im


def sc_shave(c, u, mouth=0.0, blink=0.0, look=(0, 0), smile=0.2, nod=0.0, foam=1.0):
    """আয়নার কাছে মুখ — ফেনা, ক্ষুর।"""
    im = c.new((243, 236, 224))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    # আয়না
    p.poly([(0.0, 0.0), (1.0, 0.0), (1.0, 1.968), (0.0, 1.968)], (241, 237, 227), lw=False)
    p.poly([(0.0, 0.0), (0.30, 0.0), (0.10, 1.968), (0.0, 1.968)], (246, 242, 233), lw=False)
    # মুখ
    hh = int(0.56 * c.S)
    head = head_png("arif", hh, blink=blink, look=look, mouth=mouth, smile=smile, nod=nod)
    hx, hy = c.px(0.50, 0.40)
    c.im.alpha_composite(head, (int(hx - head.width / 2), int(hy)))
    # ফেনা (গাল ও চিবুক)
    d2 = c.d
    if foam > 0:
        for (fx, fy, r) in [(0.435, 0.975, 0.050), (0.565, 0.975, 0.048),
                            (0.50, 0.995, 0.052), (0.50, 0.945, 0.034)]:
            x, y = c.px(fx, fy)
            rr = r * foam
            d2.ellipse([x - rr * c.S, y - rr * c.S * 0.8, x + rr * c.S, y + rr * c.S * 0.8],
                       fill=(254, 254, 245))
    # হাত আগে, ক্ষুর তার ওপরে
    hx2, hy2 = c.px(0.775, 0.805)
    c.d.ellipse([hx2 - 0.055 * c.S, hy2 - 0.044 * c.S, hx2 + 0.055 * c.S, hy2 + 0.044 * c.S],
                fill=(237, 186, 135), outline=INK, width=int(LW * c.S * 2))
    x0, y0 = c.px(0.725, 0.855)
    x1, y1 = c.px(0.545, 1.015)
    d2.line([(x0, y0), (x1, y1)], fill=INK, width=int(0.040 * c.S))
    d2.line([(x0, y0), (x1, y1)], fill=(227, 213, 199), width=int(0.026 * c.S))
    x2, y2 = c.px(0.80, 0.785)
    d2.line([(x0, y0), (x2, y2)], fill=INK, width=int(0.026 * c.S))
    d2.line([(x0, y0), (x2, y2)], fill=(226, 200, 120), width=int(0.014 * c.S))
    vignette(im, 55)
    return im


def sc_idcard(c, u, name="কবির হোসেন", role="ড্রাইভার", num="০১৭ ৪৪ ২০ ৯১",
              photo_mouth=0.0, photo_blink=0.0):
    """হাতে ধরা আইডি কার্ড।"""
    im = c.new((245, 238, 226))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    p.poly([(0, 1.34), (1.0, 1.30), (1.0, 1.968), (0, 1.968)], (157, 132, 109), lw=False)
    ang = -3.0 + 1.8 * math.sin(u * 5.0)
    cx, cy, hw, hh = 0.50, 1.05, 0.345, 0.165
    def rot(px, py):
        a = math.radians(ang)
        return (cx + px * math.cos(a) * hw - py * math.sin(a) * hh,
                cy + px * math.sin(a) * hw + py * math.cos(a) * hh)
    p.poly([rot(-1, -1.05), rot(1, -1.05), rot(1, 1.12), rot(-1, 1.12)], (152, 129, 105), lw=False)
    p.poly([rot(-1, -1), rot(1, -1), rot(1, 1), rot(-1, 1)], (254, 252, 242))
    p.poly([rot(-1, -1), rot(1, -1), rot(1, -0.58), rot(-1, -0.58)], (138, 93, 54), lw=False)
    c.text(*rot(-0.92, -0.79), "পরিচয়পত্র", 24, CREAM, anchor="lm")
    # ছবি (কার্ডের বাঁ পাশে)
    hh2 = int(0.112 * c.S)
    head = head_png("arif", hh2, blink=photo_blink, mouth=photo_mouth, smile=0.45)
    hx, hy = rot(-0.64, 0.34)
    X = hx * c.S + c.off[0]
    Y = hy * c.S + c.off[1]
    c.im.alpha_composite(head, (int(X - head.width / 2), int(Y - head.height / 2)))
    c.text(*rot(-0.30, -0.22), name, 40, INK, anchor="lm")
    c.text(*rot(-0.30, 0.16), role, 26, (217, 208, 197), anchor="lm")
    c.text(*rot(-0.30, 0.50), num, 21, (229, 222, 209), anchor="lm")
    # কার্ডের কিনারায় সরু আভা
    p.line([rot(-1, 1), rot(1, 1)], (244, 236, 220), w=c.S * 0.006)
    vignette(im, 70)
    return im


def sc_dash_rec(c, u, led=0.0):
    """ড্যাশবোর্ডের নিচে লুকোনো রেকর্ডার — লাল আলো।"""
    im = c.new((100, 92, 94))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    # ড্যাশবোর্ড
    p.poly([(0, 0), (1, 0), (1, 0.30), (0, 0.38)], (152, 134, 117), lw=False)
    p.poly([(0, 0.38), (1, 0.30), (1, 0.40), (0, 0.48)], (157, 141, 125), lw=False)
    p.poly([(0, 0.90), (1.0, 0.84), (1.0, 1.968), (0, 1.968)], (156, 139, 122))
    p.poly([(0, 0.90), (1.0, 0.84), (1.0, 0.96), (0, 1.02)], (161, 146, 131), lw=False)
    # স্টিয়ারিং কলামের ছায়া
    p.poly([(0.06, 0.0), (0.24, 0.0), (0.34, 1.968), (0.10, 1.968)], (151, 132, 113), lw=False)
    # রেকর্ডার (বড়, কাছের)
    p.rrect(0.26, 1.14, 0.74, 1.56, 0.018, (154, 140, 125))
    p.rrect(0.285, 1.17, 0.715, 1.52, 0.012, (149, 133, 117), lw=False)
    # টেপের জানালা
    p.rrect(0.32, 1.21, 0.68, 1.42, 0.008, (157, 139, 123), lw=False)
    for i in range(2):
        p.ell(0.41 + i * 0.18, 1.315, 0.052, 0.052, (148, 132, 117), lw=False)
        p.ell(0.41 + i * 0.18, 1.315, 0.022, 0.022, (223, 206, 191), lw=False)
    # বোতাম
    for i in range(4):
        p.rrect(0.33 + i * 0.10, 1.46, 0.40 + i * 0.10, 1.50, 0.004, (160, 146, 132), lw=False)
    # লাল এলইডি + আভা
    x, y = c.px(0.66, 1.19)
    if led > 0.35:
        lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
        d2 = ST.ImageDraw.Draw(lay)
        for r, a in [(0.30, 22), (0.19, 40), (0.10, 80)]:
            d2.ellipse([x - r * c.S, y - r * c.S, x + r * c.S, y + r * c.S],
                       fill=(226, 62, 52, a))
        im.alpha_composite(lay)
    d2 = c.d
    rr = 0.016 * c.S
    d2.ellipse([x - rr, y - rr, x + rr, y + rr],
               fill=(255, 108, 81) if led > 0.35 else (157, 115, 109))
    # তার
    d2.line([c.px(0.30, 1.56), c.px(0.24, 1.78), c.px(0.12, 1.94)], fill=(147, 135, 123),
            width=int(0.012 * c.S))
    vignette(im, 130)
    return im


def sc_filedesk(c, u, torch=0.5, show_note=0.0):
    """রাতের টেবিল — ব্যাগ, ফাইল, টর্চের আলো।"""
    im = c.new((104, 96, 96))
    p = ST.Pen(ST.ImageDraw.Draw(im), 1.0, c.S, c.off)
    p.poly([(0, 0), (1, 0), (1, 1.968), (0, 1.968)], (147, 131, 115))
    # টেবিল
    p.poly([(0, 0.92), (1.0, 0.80), (1.0, 1.968), (0, 1.968)], (157, 133, 109))
    # টর্চের আলোর বৃত্ত (ফ্ল্যাট)
    x, y = c.px(0.46, 1.10)
    for r, a in [(0.62, 20), (0.52, 28), (0.42, 36)]:
        lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
        ST.ImageDraw.Draw(lay).ellipse([x - r * c.S, y - r * c.S * 0.72,
                                        x + r * c.S, y + r * c.S * 0.72],
                                       fill=(240, 232, 190, a))
        im.alpha_composite(lay)
    # ফাইল
    p.poly([(0.16, 1.02), (0.62, 0.94), (0.66, 1.28), (0.20, 1.36)], (251, 246, 231))
    for i in range(5):
        p.poly([(0.20, 1.06 + i * 0.045), (0.58, 1.00 + i * 0.045),
                (0.58, 1.02 + i * 0.045), (0.20, 1.08 + i * 0.045)], (229, 222, 207), lw=False)
    # সই
    p.line([(0.42, 1.24), (0.46, 1.18), (0.50, 1.26), (0.54, 1.19), (0.58, 1.24)],
           (178, 119, 63), w=c.S * 0.008)
    # স্ট্যাম্প
    p.rrect(0.22, 1.16, 0.34, 1.28, 0.004, (226, 92, 71), lw=False)
    # ব্যাগ
    p.poly([(0.66, 1.16), (0.90, 1.10), (0.94, 1.40), (0.70, 1.46)], (152, 142, 132))
    p.poly([(0.68, 1.14), (0.88, 1.09), (0.86, 1.06), (0.66, 1.11)], (155, 147, 139), lw=False)
    # চিরকুট (কাগজ)
    if show_note > 0:
        ny = 1.44 - 0.10 * show_note
        p.poly([(0.24, ny), (0.62, ny - 0.03), (0.64, ny + 0.20), (0.26, ny + 0.23)],
               (254, 249, 231))
        c.text(0.30, ny + 0.05, "কাজ শেষ।", 26, (150, 142, 134), anchor="lm")
        c.text(0.30, ny + 0.11, "টাকা পাঠিয়ে দিও।", 26, (150, 142, 134), anchor="lm")
        c.text(0.30, ny + 0.17, "— মামা", 24, (178, 67, 58), anchor="lm")
    vignette(im, 120)
    return im


def sc_note_close(c, u, zoom_f=1.0):
    """চিরকুটটার খুব কাছে।"""
    im = c.new((247, 242, 232))
    p = ST.Pen(ST.ImageDraw.Draw(im), 1.0, c.S, c.off)
    p.poly([(0, 0), (1, 0), (1, 1.968), (0, 1.968)], (147, 139, 129))
    p.poly([(0.04, 0.30), (0.96, 0.22), (1.0, 1.72), (0.08, 1.80)], (254, 250, 234))
    # রুলed লাইন
    for i in range(9):
        y = 0.46 + i * 0.135
        p.poly([(0.10, y), (0.92, y - 0.006), (0.92, y + 0.002), (0.10, y + 0.008)],
               (248, 243, 226), lw=False)
    c.text(0.14, 0.56, "কাজ শেষ।", 62, (150, 138, 126), anchor="lm")
    c.text(0.14, 0.80, "টাকা পাঠিয়ে দিও।", 62, (150, 138, 126), anchor="lm")
    c.text(0.52, 1.06, "— মামা", 56, (197, 69, 57), anchor="lm")
    # কাগজের কিনারার ছায়া
    p.line([(0.04, 0.30), (0.08, 1.80)], (241, 234, 213), w=c.S * 0.010)
    vignette(im, 120)
    return im


def sc_phone(c, u, glow=1.0):
    """ফোনের পর্দা — 'মামা ❤️' কল আসছে।"""
    im = c.new((98, 92, 96))
    p = ST.Pen(ST.ImageDraw.Draw(im), 1.0, c.S, c.off)
    p.poly([(0, 0), (1, 0), (1, 1.968), (0, 1.968)], (145, 123, 103))
    # ফোন
    p.rrect(0.10, 0.22, 0.90, 1.72, 0.06, (149, 133, 117))
    p.rrect(0.13, 0.28, 0.87, 1.66, 0.04, (149, 126, 105), lw=False)
    # নোটিফিকেশন কার্ড
    p.rrect(0.17, 0.40, 0.83, 0.66, 0.03, (157, 133, 111), lw=False)
    p.ell(0.26, 0.53, 0.045, 0.045, (152, 223, 164), lw=False)
    c.text(0.32, 0.49, "মামা", 30, CREAM, anchor="lm")
    hx4, hy4 = c.px(0.475, 0.487)
    rr4 = 0.016 * c.S
    d2h = c.d
    d2h.ellipse([hx4 - rr4 * 1.5, hy4 - rr4, hx4 - rr4 * 0.1, hy4 + rr4 * 0.2], fill=(241, 83, 134))
    d2h.ellipse([hx4 - rr4 * 0.9, hy4 - rr4, hx4 + rr4 * 0.5, hy4 + rr4 * 0.2], fill=(241, 83, 134))
    d2h.polygon([(hx4 - rr4 * 1.5, hy4 + rr4 * 0.1), (hx4 + rr4 * 0.5, hy4 + rr4 * 0.1),
                 (hx4 - rr4 * 0.5, hy4 + rr4 * 1.7)], fill=(241, 83, 134))
    c.text(0.32, 0.585, "কল করছে…", 22, (236, 218, 201), anchor="lm")
    # নাম্বার
    c.text(0.50, 0.86, "০১৭ • •• ••• ৪২", 34, (246, 234, 222), anchor="mm")
    # কল/কাটা বোতাম
    d2 = ST.ImageDraw.Draw(im)
    gx, gy = c.px(0.50, 1.26)
    r = 0.12 * c.S
    d2.ellipse([gx - r, gy - r * 0.32, gx + r, gy + r * 0.32], fill=(62, 176, 96))
    gx2, gy2 = c.px(0.50, 1.50)
    d2.ellipse([gx2 - r, gy2 - r * 0.32, gx2 + r, gy2 + r * 0.32], fill=(220, 76, 62))
    # স্ক্রিনের আলো ছড়ানো
    lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
    x0, y0 = c.px(0.13, 0.28)
    ST.ImageDraw.Draw(lay).rectangle([0, 0, im.width, im.height], fill=(150, 190, 255, 10))
    im.alpha_composite(lay)
    vignette(im, 110)
    return im


def sc_car_back(c, u, sikdar_mouth=0.0, blink=0.0, look=(0, 0), smile=0.4,
                arif_mouth=0.0, arif_blink=0.0, look_a=(0, -0.4), light=1.0):
    """রাতের গাড়ি — পেছনের সিটে সিকদার, সামনে আরিফের কাঁধ।"""
    im = c.new((112, 102, 104))
    p = ST.Pen(c.d, 1.0, c.S, c.off)
    # পেছনের জানালা
    p.poly([(0.03, 0.05), (0.97, 0.02), (0.97, 0.52), (0.03, 0.56)], (151, 128, 107), lw=False)
    for i in range(7):
        p.poly([(0.06 + i * 0.135, 0.10), (0.13 + i * 0.135, 0.095),
                (0.13 + i * 0.135, 0.115), (0.06 + i * 0.135, 0.12)],
               (236, 218, 201), lw=False)
    # সিটের পেছন
    p.poly([(0.0, 1.10), (1.0, 1.02), (1.0, 1.968), (0.0, 1.968)], (146, 132, 150), lw=False)
    # সিকদার (কোমর থেকে ওপরে, সিটে বসা)
    fig = figure("sikdar", int(1.78 * c.S), dict(armL=16, armR=16, elbowL=24, elbowR=24,
                                                 legL=2, legR=2),
                 blink=blink, look=look, mouth=sikdar_mouth, smile=smile)
    c.put(fig, 0.62, 2.45)
    # সামনে আরিফের কাঁধ ও মাথা (বাঁ দিকে, কাটা)
    fig2 = figure("arif", int(2.25 * c.S), dict(armL=22, armR=22, elbowL=30, elbowR=30,
                                                legL=2, legR=2),
                  blink=arif_blink, look=look_a, mouth=arif_mouth, smile=0.0)
    r_, g_, b_, a_ = fig2.split()
    k = 0.30
    fig2 = ST.Image.merge("RGBA", (r_.point(lambda v: int(v * k)),
                                   g_.point(lambda v: int(v * k)),
                                   b_.point(lambda v: int(v * k)), a_))
    c.put(fig2, 0.02, 3.30)
    # সামনের আলো (হেডল্যাম্প)
    if light > 0:
        lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
        d2 = ST.ImageDraw.Draw(lay)
        x, y = c.px(0.90, 0.26)
        for r, a in [(0.36, 14), (0.22, 24)]:
            d2.ellipse([x - r * c.S, y - r * c.S, x + r * c.S, y + r * c.S],
                       fill=(240, 226, 170, int(a * light)))
        im.alpha_composite(lay)
    vignette(im, 120)
    return im


def sc_mirror_reveal(c, u, mouth=0.0, blink=0.0, look=(0, 0), smile=0.55):
    """রিয়ার-ভিউ মিররে সিকদারের মুখ।"""
    im = c.new((120, 110, 110))
    p = ST.Pen(ST.ImageDraw.Draw(im), 1.0, c.S, c.off)
    p.poly([(0, 0), (1, 0), (1, 1.968), (0, 1.968)], (147, 125, 104))
    # আয়না
    p.rrect(0.16, 0.30, 0.84, 1.02, 0.03, (153, 138, 124))
    p.rrect(0.185, 0.325, 0.815, 0.995, 0.02, (157, 133, 111), lw=False)
    # মুখ আয়নার ভেতরে
    hh = int(0.50 * c.S)
    head = head_png("sikdar", hh, blink=blink, look=look, mouth=mouth, smile=smile)
    c.put(head, 0.50, 1.00, anchor="mb")
    # লাল এলইডির প্রতিফলন
    lay = ST.Image.new("RGBA", im.size, (0, 0, 0, 0))
    d2 = ST.ImageDraw.Draw(lay)
    x, y = c.px(0.72, 0.86)
    for r, a in [(0.10, 26), (0.055, 70)]:
        d2.ellipse([x - r * c.S, y - r * c.S, x + r * c.S, y + r * c.S], fill=(224, 62, 52, a))
    im.alpha_composite(lay)
    d2 = ST.ImageDraw.Draw(im)
    rr = 0.014 * c.S
    d2.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(255, 104, 80))
    # নিচে ড্যাশবোর্ড
    p.poly([(0, 1.16), (1.0, 1.06), (1.0, 1.968), (0, 1.968)], (149, 128, 108), lw=False)
    vignette(im, 130)
    return im


def sc_black(c, u, col=(142, 130, 118)):
    return c.new(col)


def sc_card(c, u, title=None, sub=None, note=None, col=(139, 122, 108), fade=1.0,
            sky=False):
    """কার্ড — শিরোনাম, সাব, নোট (হালকা ব্যগ্রাউন্ডে গাঢ় লেখা)।"""
    im = c.new(col)
    if sky:
        sp_ = ST.Pen(ST.ImageDraw.Draw(im), 1.0, c.S, c.off)
        sky_paint(sp_, 0.755, 0.44, 0.098, cw=1.0, cy_=0.95)
    light = (0.299 * col[0] + 0.587 * col[1] + 0.114 * col[2]) > 150
    ct = ST.INK if light else (253, 250, 240)
    cs = (110, 92, 78) if light else (241, 235, 224)
    cn = (176, 74, 56) if light else (255, 193, 58)
    if fade < 1:
        lay = ST.Image.new("RGBA", im.size, (0, 0, 0, int(255 * (1 - fade))))
        im.alpha_composite(lay)
    if title:
        c.text(0.50, 0.86, title, 132, ct)
    if sub:
        c.text(0.50, 1.14, sub, 52, cs)
    if note:
        c.text(0.50, 1.62, note, 40, cn)
    return im
