"""শেষ ওটিপি — ৪৫ সেকেন্ডের সাইকোলজিক্যাল চয়েস থ্রিলার (1080×1920, 24fps)।

scene: রিকশার ভেতর ফোন → মিরপুরের ছাদ → টুইস্ট → পুলিশ → এ/বি চয়েস → লুপ।
"""
import math
import os
import subprocess

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

import bntext as B
import sk

W, H, FPS = sk.W, sk.H, sk.FPS
TOTAL = 45.0
NF = int(round(TOTAL * FPS))

PAD = sk.PAD
INK = (6, 8, 13)

CAST = {
    "tanmoy": dict(name="তন্ময়", col=(88, 172, 255), hair="short", cap=False,
                   skin=(200, 208, 224),
                   dress=dict(shirt=(46, 104, 186), pant=(32, 38, 56), shoe=(16, 18, 24))),
    "nila":   dict(name="নিলা", col=(240, 110, 156), hair="long", cap=False,
                   skin=(206, 196, 190),
                   dress=dict(shirt=(184, 52, 96), pant=(58, 26, 44), shoe=(22, 16, 24),
                              kurti=1.0)),
    "shubho": dict(name="শুভ", col=(172, 128, 236), hair="short", cap=False,
                   skin=(196, 190, 204),
                   dress=dict(shirt=(104, 72, 172), pant=(38, 32, 50), shoe=(18, 16, 22))),
    "cop":    dict(name="পুলিশ", col=(154, 174, 204), hair="short", cap=True,
                   skin=(190, 186, 182),
                   dress=dict(shirt=(24, 34, 56), pant=(16, 20, 30), shoe=(10, 12, 16))),
}

LINE_START = {"l1": 0.35, "l2": 9.30, "l3": 15.30, "l4": 23.10, "l5": 30.40}
AUD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build", "otp")

_cache = {}


def cached(k, fn):
    v = _cache.get(k)
    if v is None:
        v = _cache[k] = fn()
    return v


# ------------------------------------------------------------------ আলো
def _glow(r, col):
    r = int(r)
    yy, xx = np.mgrid[-r:r, -r:r]
    d = np.sqrt(xx * xx + yy * yy) / max(1.0, r)
    f = np.clip(1 - d, 0, 1) ** 2.2
    a = (f * 255).astype(np.uint8)
    img = Image.new("RGB", (2 * r, 2 * r), tuple(int(c) for c in col))
    img.putalpha(Image.fromarray(a, "L"))
    return img


def rain_full(t, **kw):
    return sk.rain(t, **kw).crop((PAD, PAD, PAD + W, PAD + H))


def cam(im, z=1.04, dx=0.0, dy=0.0, pan=0.0):
    """জুম + শিফট (হ্যান্ডহেল্ড ক্যামেরা)।"""
    z = max(1.004, z)
    cw, ch = W / z, H / z
    cx = min(max(W / 2 + pan + dx, cw / 2), W - cw / 2)
    cy = min(max(H / 2 + dy, ch / 2), H - ch / 2)
    return im.resize((W, H), Image.BILINEAR,
                     box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2))


def handheld(t, amp=1.0):
    dx = amp * (4.2 * math.sin(t * 1.7 + 0.4) + 2.1 * math.sin(t * 4.3 + 1.1))
    dy = amp * (3.6 * math.sin(t * 2.2 + 2.0) + 1.8 * math.sin(t * 5.1 + 0.3))
    return dx, dy


def idle(p, t, seed=0.0, k=1.0):
    """শ্বাস + মাথা নাড়া + হাত দোলা।"""
    s1 = math.sin(t * 1.35 + seed)
    s2 = math.sin(t * 0.87 + seed * 2.1)
    s3 = math.sin(t * 2.1 + seed * 0.6)
    p["bob"] = p.get("bob", 0.0) + 2.6 * k * s1
    p["lean"] = p.get("lean", 0.0) + 1.5 * k * s2
    p["head"] = p.get("head", 0.0) + 1.7 * k * math.sin(t * 0.71 + seed)
    p["turn"] = p.get("turn", 0.0) + 0.05 * k * s3
    p["la_u"] = p.get("la_u", 5) + 3.2 * k * math.sin(t * 1.1 + seed + 1.0)
    p["la_f"] = p.get("la_f", 9) + 3.6 * k * math.sin(t * 1.45 + seed)
    p["ra_u"] = p.get("ra_u", -5) + 2.8 * k * math.sin(t * 0.95 + seed + 2.4)
    p["ra_f"] = p.get("ra_f", 9) + 3.1 * k * math.sin(t * 1.25 + seed + 1.7)
    return p


def put_fig(im, fig, shadow=True):
    lay, mask, feet, x, sw = fig
    if shadow:
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse([x - sw / 2, feet - 12, x + sw / 2, feet + 18],
                                   fill=(0, 0, 0, 150))
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    im.alpha_composite(lay)
    return im


def zoom_im(im, z=1.0, pan=0.0):
    if abs(z - 1.0) < 1e-4:
        return im
    cw, ch = W / z, H / z
    cx = min(max(W / 2 + pan, cw / 2), W - cw / 2)
    return im.resize((W, H), Image.LANCZOS,
                     box=(cx - cw / 2, H / 2 - ch / 2, cx + cw / 2, H / 2 + ch / 2))


def add_light(im, cx, cy, r, col=(120, 170, 255), a=0.5):
    sp = _glow(r, col)
    if a < 0.999:
        sp = sp.point(lambda v: int(v * a))
    x0, y0 = int(cx - r), int(cy - r)
    bx0, by0 = max(0, x0), max(0, y0)
    bx1, by1 = min(im.width, x0 + 2 * int(r)), min(im.height, y0 + 2 * int(r))
    if bx1 <= bx0 or by1 <= by0:
        return im
    part = sp.crop((bx0 - x0, by0 - y0, bx1 - x0, by1 - y0))
    reg = im.crop((bx0, by0, bx1, by1)).convert("RGBA")
    reg.alpha_composite(part)
    im.paste(reg.convert("RGB"), (bx0, by0))
    return im


# ------------------------------------------------------------------ প্লেট
def bg_rick():
    im = Image.new("RGB", (W, H), (7, 9, 14))
    d = ImageDraw.Draw(im)
    rnd = np.random.default_rng(5)
    # বাইরের রাস্তা — বোকেহ আলো
    for i in range(90):
        x = float(rnd.uniform(0, W))
        y = float(rnd.uniform(240, 1000))
        r = float(rnd.uniform(9, 44))
        c = (int(70 + rnd.uniform(0, 90)), int(64 + rnd.uniform(0, 70)),
             int(52 + rnd.uniform(0, 60)))
        d.ellipse([x - r, y - r, x + r, y + r], fill=c)
    # ট্রাফিক-সিগন্যালের লাল আভা
    d.ellipse([720, 300, 900, 470], fill=(150, 40, 40))
    im = im.filter(ImageFilter.GaussianBlur(26))
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    # হুড — উপরে ও পাশে
    od.polygon([(0, 0), (W, 0), (W, 250), (918, 470), (836, 726), (244, 726),
                (162, 470), (0, 250)], fill=(9, 11, 16, 255))
    od.rectangle([0, 0, 118, H], fill=(9, 11, 16, 255))
    od.rectangle([W - 118, 0, W, H], fill=(9, 11, 16, 255))
    # হুডের ভাঁজ
    for i in range(9):
        u = i / 8.0
        od.line([(118, 120 + i * 26), (330, 60 + i * 26)], fill=(16, 19, 26, 255), width=3)
        od.line([(W - 118, 120 + i * 26), (W - 330, 60 + i * 26)],
                fill=(16, 19, 26, 255), width=3)
    # সিট / চাদর নিচে
    od.polygon([(0, H), (0, 1560), (300, 1620), (780, 1620), (W, 1560), (W, H)],
               fill=(10, 12, 18, 255))
    im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
    # জানালার কাচে বৃষ্টির ফোঁটা
    rnd2 = np.random.default_rng(19)
    dr = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dd = ImageDraw.Draw(dr)
    for i in range(150):
        x = float(rnd2.uniform(140, W - 140))
        y = float(rnd2.uniform(120, 760))
        r = float(rnd2.uniform(1.6, 5.2))
        dd.ellipse([x - r, y - r * 1.35, x + r, y + r * 1.1],
                   fill=(198, 214, 240, int(rnd2.uniform(40, 110))))
    im = Image.alpha_composite(im.convert("RGBA"), dr)
    return im.convert("RGB")


def bg_stairs():
    im = Image.new("RGB", (W, H), (9, 11, 16))
    d = ImageDraw.Draw(im)
    # পেছনের দেয়াল
    for i in range(H):
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(10 + 6 * u), int(12 + 8 * u), int(18 + 12 * u)))
    # জানালা (বৃষ্টি)
    d.rectangle([616, 210, 1004, 830], fill=(20, 32, 52))
    d.rectangle([616, 210, 1004, 268], fill=(12, 18, 28))
    rnd = np.random.default_rng(31)
    for i in range(120):
        x = float(rnd.uniform(620, 1000))
        y = float(rnd.uniform(215, 825))
        ln = float(rnd.uniform(24, 70))
        d.line([(x, y), (x - 8, y + ln)], fill=(150, 180, 220, 90), width=1)
    # সিঁড়ি — ডান দিক থেকে উপরে
    for i in range(11):
        y = 1330 + i * 52
        d.polygon([(120, y), (980, y - 190), (980, y - 138), (120, y + 52)], fill=(22, 26, 34))
        d.polygon([(120, y - 12), (980, y - 202), (980, y - 190), (120, y)], fill=(62, 72, 88))
    # রেলিং
    d.line([(190, 1330), (1000, 1060)], fill=(70, 78, 92), width=9)
    for i in range(9):
        u = i / 8.0
        x = 200 + u * 780
        y = 1330 - u * 268
        d.line([(x, y), (x + 6, y + 300)], fill=(52, 58, 72), width=6)
    # বাল্ব
    add_light(im, 300, 560, 320, (255, 208, 140), 0.32)
    d.ellipse([288, 528, 316, 560], fill=(255, 228, 176))
    return im


def bg_roof():
    im = Image.new("RGB", (W, H), (8, 11, 20))
    d = ImageDraw.Draw(im)
    for i in range(H):
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(8 + 16 * u), int(11 + 20 * u), int(18 + 30 * u)))
    # তারা/মেঘ
    rnd = np.random.default_rng(44)
    for i in range(90):
        x, y = float(rnd.uniform(0, W)), float(rnd.uniform(0, 760))
        r = float(rnd.uniform(0.7, 2.1))
        d.ellipse([x - r, y - r, x + r, y + r], fill=(120, 140, 176))
    # চাঁদ
    d.ellipse([836, 186, 948, 298], fill=(206, 216, 236))
    d.ellipse([864, 176, 986, 292], fill=(14, 18, 30))
    im2 = im.filter(ImageFilter.GaussianBlur(1.2))
    im2 = add_light(im2, 890, 240, 300, (150, 172, 210), 0.22)
    d = ImageDraw.Draw(im2)
    # শহরের স্কাইলাইন
    rnd2 = np.random.default_rng(77)
    x = -40
    while x < W + 60:
        bw = int(rnd2.integers(60, 150))
        bh = int(rnd2.integers(180, 520))
        top = 1180 - bh
        d.rectangle([x, top, x + bw, 1200], fill=(13, 17, 28))
        for yy in range(top + 16, 1190, 34):
            for xx in range(x + 14, x + bw - 16, 30):
                if rnd2.random() < 0.26:
                    d.rectangle([xx, yy, xx + 10, yy + 13],
                                fill=(int(rnd2.integers(80, 150)), int(rnd2.integers(78, 132)), 74))
        x += bw + int(rnd2.integers(6, 24))
    im2 = Image.alpha_composite(im2.convert("RGBA"),
                                Image.new("RGBA", (W, H), (0, 0, 0, 0))).convert("RGB")
    # নির্মাণাধীন পিলার ও বাঁশের স্ক্যাফোল্ড
    d = ImageDraw.Draw(im2)
    for px in (108, 542, 972):
        d.rectangle([px - 20, 690, px + 20, 1300], fill=(18, 21, 29))
        d.rectangle([px - 27, 668, px + 27, 696], fill=(26, 30, 40))
        for yy in range(760, 1300, 130):
            d.rectangle([px - 20, yy, px + 20, yy + 6], fill=(13, 15, 21))
    d.line([(980, 700), (700, 1292)], fill=(46, 39, 30), width=9)
    d.line([(980, 704), (700, 1296)], fill=(68, 58, 44), width=3)
    # ছাদের মেঝে (ভেজা)
    d.rectangle([0, 1300, W, H], fill=(16, 20, 28))
    for i in range(300):
        u = i / 300
        d.line([(0, 1300 + i), (W, 1300 + i)],
               fill=(int(18 + 8 * u), int(22 + 10 * u), int(30 + 14 * u)))
    # রেলিং
    d.rectangle([0, 1224, W, 1246], fill=(38, 43, 55))
    d.rectangle([0, 1374, W, 1394], fill=(30, 35, 46))
    for x in range(24, W, 104):
        d.rectangle([x, 1224, x + 12, 1394], fill=(32, 37, 48))
    # সিঁড়িঘরের দরজা (বাঁ দিকে) + ভেতরের হলদে আলো
    d.rectangle([-10, 700, 150, 1300], fill=(20, 23, 31))
    d.rectangle([18, 760, 132, 1300], fill=(52, 44, 30))
    d.rectangle([18, 760, 132, 1300], outline=(88, 74, 48), width=5)
    add_light(im2, 74, 1060, 460, (255, 196, 118), 0.30)
    # ভেজা মেঝেতে চাঁদের প্রতিফলন
    add_light(im2, 700, 1700, 420, (110, 130, 170), 0.22)
    return im2


def bg_dark():
    im = Image.new("RGB", (W, H), (7, 9, 15))
    d = ImageDraw.Draw(im)
    for i in range(H):
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(7 + 5 * u), int(9 + 6 * u), int(15 + 9 * u)))
    return im


# ------------------------------------------------------------------ ফোন
def phone_ui(t, shadow=1.0, card_in=1.0):
    """বিকাশ স্ক্রিন — নিচে স্ত্রীর ভয়েস মেসেজ।"""
    pw, ph = 600, 1040
    im = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, pw - 1, ph - 1], 46, fill=(247, 249, 252, 255))
    d.rounded_rectangle([0, 0, pw - 1, ph - 1], 46, outline=(226, 232, 240, 255), width=3)
    d.rounded_rectangle([0, 0, pw - 1, 146], 46, fill=(226, 20, 110))
    d.rectangle([0, 100, pw - 1, 146], fill=(226, 20, 110))
    B.draw(im, (26, 26), "১১:৫৮", 30, (255, 236, 244), 600)
    B.draw(im, (28, 74), "বিকাশ", 58, (255, 255, 255), 700)
    B.draw(im, (pw - 28, 86), "ক্যাশ আউট", 25, (255, 226, 238), 500, anchor="ra")
    B.draw(im, (pw / 2, 248), "৳৫,০০,০০০", 108, (16, 20, 30), 700, anchor="mm")
    B.draw(im, (pw / 2, 330), "৫,০০,০০০ টাকা", 40, (108, 118, 136), 500, anchor="mm")
    d.rounded_rectangle([pw / 2 - 200, 380, pw / 2 + 200, 470], 44, fill=(16, 158, 112))
    d.line([(pw / 2 - 152, 424), (pw / 2 - 138, 440), (pw / 2 - 116, 408)],
           fill=(255, 255, 255), width=10)
    B.draw(im, (pw / 2 + 26, 404), "ক্যাশ-আউট সফল", 40, (255, 255, 255), 700)
    d.line([(40, 522), (pw - 40, 522)], fill=(228, 234, 242), width=2)
    B.draw(im, (44, 546), "প্রাপক · নিজের অ্যাকাউন্ট", 30, (118, 128, 146), 500)
    B.draw(im, (44, 592), "01XXXXXXXXX", 36, (28, 34, 48), 700)
    d.line([(40, 660), (pw - 40, 660)], fill=(228, 234, 242), width=2)
    # ভয়েস মেসেজ কার্ড
    cy_off = int((1 - card_in) * 150)
    card = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    cd = ImageDraw.Draw(card)
    cd.rounded_rectangle([34, 692 + cy_off, pw - 34, 962 + cy_off], 32, fill=(252, 232, 240))
    card.putalpha(card.getchannel("A").point(lambda v: int(v * card_in)))
    im.alpha_composite(card)
    d = ImageDraw.Draw(im)
    if card_in > 0.35:
        d.ellipse([58, 714 + cy_off, 142, 798 + cy_off], fill=(240, 100, 150))
        B.draw(im, (100, 756 + cy_off), "নি", 44, (255, 255, 255), 700, anchor="mm")
        B.draw(im, (162, 714 + cy_off), "নিলা", 40, (44, 30, 40), 700)
        B.draw(im, (162, 768 + cy_off), "ভয়েস মেসেজ · ০:০৭", 28, (150, 96, 118), 500)
        d.ellipse([58, 838 + cy_off, 122, 902 + cy_off], fill=(226, 20, 110))
        d.polygon([(84, 856 + cy_off), (84, 884 + cy_off), (106, 870 + cy_off)],
                  fill=(255, 255, 255))
        rnd = np.random.default_rng(9)
        for i in range(20):
            h = 8 + 26 * abs(math.sin(i * 0.8 + t * 2.4)) * (0.4 + rnd.random())
            d.rounded_rectangle([140 + i * 19, 870 - h / 2 + cy_off,
                                 152 + i * 19, 870 + h / 2 + cy_off], 4,
                                fill=(226, 20, 110, 165))
    if shadow > 0.02:
        lay = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
        B.draw(lay, (pw / 2, 992), "“আমাকে বাঁচাও!”", 36, (200, 24, 92), 700, anchor="mm")
        lay.putalpha(lay.getchannel("A").point(lambda v: int(v * shadow)))
        im.alpha_composite(lay)
    return im


def f_title(t):
    im = cached("rick", bg_rick).copy()
    im = Image.alpha_composite(im.convert("RGBA"), rain_full(t, n=170, alpha=64)).convert("RGB")
    ov = Image.new("RGBA", (W, H), (4, 6, 10, 150))
    im = Image.alpha_composite(im.convert("RGBA"), ov)
    d = ImageDraw.Draw(im)
    B.draw(im, (W / 2, 830), "শেষ ওটিপি", 132, (255, 255, 255), 700, anchor="mm")
    B.draw(im, (W / 2, 930), "একটা সিদ্ধান্ত — নয়তো সব শেষ", 44, (188, 200, 222), 600, anchor="mm")
    d.line([(W / 2 - 150, 1000), (W / 2 + 150, 1000)], fill=(226, 20, 110), width=5)
    return im.convert("RGB")


def f_phone(t, local):
    base = cached("rick", bg_rick)
    im = base.copy()
    u = sk.clamp(local / 7.7, 0, 1)
    fl = 0.72 + 0.28 * min(1.0, local / 0.5)
    add_light(im, 540, 990, 640, (120, 190, 255), 0.44 * fl)
    card_in = sk.ease(sk.clamp((local - 0.75) / 0.55, 0, 1))
    shadow = sk.ease(sk.clamp((local - 1.35) / 0.5, 0, 1))
    ui = phone_ui(local, shadow=shadow, card_in=card_in)
    ph = ui.rotate(-2.0 + 0.9 * math.sin(local * 1.3), resample=Image.BICUBIC, expand=True)
    im = im.convert("RGBA")
    im.alpha_composite(ph, (int(540 - ph.width / 2), int(980 - ph.height / 2)))
    d = ImageDraw.Draw(im)
    d.ellipse([240, 1640, 840, 1920], fill=(9, 11, 16, 255))
    tap = sk.clamp((local - 2.05) / 0.35, 0, 1) * sk.clamp((2.9 - local) / 0.4, 0, 1)
    tx = 620 - 74 * sk.ease(tap)
    ty = 1660 - 92 * sk.ease(tap)
    d.rounded_rectangle([tx - 26, ty, tx + 26, ty + 190], 26, fill=(16, 18, 26, 255))
    d.ellipse([tx - 34, ty - 40, tx + 34, ty + 18], fill=(18, 20, 28, 255))
    im = Image.alpha_composite(im, rain_full(t, n=90, alpha=40))
    im = Image.alpha_composite(im, rain_full(t * 0.6, n=26, col=(220, 235, 255),
                                             alpha=26, speed=260))
    return cam(im.convert("RGB"), 1.03 + 0.14 * u, pan=10 * u)


def f_arrive(t, local):
    """ছাদে ঢুকে আসছে তন্ময় — বাঁ দিকের দরজার আলো।"""
    im = cached("roof", bg_roof).copy().convert("RGBA")
    ph = 5.6 * local
    pt = sk.walk(ph, stride=1.15, lift=1.2, arm=1.0, lean=12)
    pt["x"] = 330 + 150 * sk.clamp(local / 3.0, 0, 1)
    pt["turn"] = 0.3
    put_fig(im, sk.fig_at(pt, CAST["tanmoy"], 1560, scale=1.5))
    pn = sk.STAND.copy()
    pn["x"] = 812
    pn["turn"] = -0.4
    pn["la_u"], pn["la_f"] = 12, 18
    pn["ra_u"], pn["ra_f"] = -14, 42
    put_fig(im, sk.fig_at(pn, CAST["nila"], 1556, scale=1.44))
    im = Image.alpha_composite(im, rain_full(t, n=70, alpha=30, speed=1000))
    return cam(im.convert("RGB"), 1.05 + 0.05 * sk.clamp(local / 3.0, 0, 1),
               pan=-18 * local)


def f_roof_wide(t, local, nila=True, tanmoy=False, shubho=0.0, zoom=1.0, pan=0.0):
    im = cached("roof", bg_roof).copy().convert("RGBA")
    figs = []
    if nila:
        pn = sk.STAND.copy()
        pn["x"] = 800
        pn["lean"] = 2.0
        pn["turn"] = -0.35
        pn["la_u"], pn["la_f"] = 10, 16
        pn["ra_u"], pn["ra_f"] = -12, 40
        idle(pn, t, seed=1.7, k=1.15)
        figs.append(sk.fig_at(pn, CAST["nila"], 1552, scale=1.42))
    if tanmoy:
        pt = sk.pose(lean=26, head=-16, la_u=64, la_f=-64, ra_u=-40, ra_f=-52,
                     ll_u=26, ll_f=-34, rl_u=-22, rl_f=-46, x=262, turn=0.3)
        pt["bob"] = -3 + 4.2 * math.sin(t * 6.2)
        figs.append(sk.fig_at(pt, CAST["tanmoy"], 1560, scale=1.5))
    if shubho > 0.01:
        ps = sk.pose(lean=-2, head=0, la_u=16, la_f=52, ra_u=-16, ra_f=48,
                     x=606, turn=-0.2)
        idle(ps, t, seed=3.4, k=1.0)
        lay, mask, feet = sk.figure(ps, CAST["shubho"], ground=1560, scale=1.44,
                                    alpha=shubho)
        lay.putalpha(lay.getchannel("A").point(lambda v: int(v * shubho)))
        figs.append((lay, mask, feet, ps["x"], 150 * 1.44))
    for f in figs:
        im = put_fig(im, f)
    im = Image.alpha_composite(im, rain_full(t, n=64, alpha=30, speed=900))
    return cam(im.convert("RGB"), zoom, pan=pan, dy=(H - H / zoom) * 0.34)


def f_stairs_run(t, local):
    return f_stairs(t, local)


def f_reveal(t, local):
    u = sk.clamp(local / 7.7, 0, 1)
    sh = sk.clamp((local - 2.6) / 1.6, 0, 1)
    if local > 4.6:
        im = f_roof_wide(t, local, nila=True, tanmoy=True, shubho=sh,
                         zoom=1.34, pan=-150)
    else:
        im = f_roof_wide(t, local, nila=True, tanmoy=True, shubho=sh,
                         zoom=1.06 + 0.10 * u, pan=10 * u)
    # স্যুটকেস + পাসপোর্ট (ক্লোজ-আপ ওভারলে)
    if local > 3.0:
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        a = int(240 * sk.clamp((local - 3.0) / 1.6, 0, 1))
        bx0, by0 = 104, 1160
        # স্যুটকেস
        d.rounded_rectangle([bx0, by0 + 46, bx0 + 340, by0 + 236], 18,
                            fill=(30, 33, 41, a), outline=(96, 102, 118, a), width=4)
        d.rounded_rectangle([bx0, by0 + 46, bx0 + 340, by0 + 86], 12,
                            fill=(40, 44, 54, a), outline=(104, 112, 128, a), width=3)
        d.arc([bx0 + 130, by0 + 8, bx0 + 210, by0 + 70], 180, 360,
              fill=(150, 158, 176, a), width=8)
        for cxx in (bx0 + 60, bx0 + 280):
            d.rounded_rectangle([cxx - 16, by0 + 96, cxx + 16, by0 + 126], 5,
                                fill=(140, 148, 164, a))
        d.line([(bx0 + 40, by0 + 150), (bx0 + 300, by0 + 150)],
               fill=(58, 63, 76, a), width=4)
        # দুটো পাসপোর্ট
        pas = Image.new("RGBA", (200, 150), (0, 0, 0, 0))
        pd = ImageDraw.Draw(pas)
        pd.rounded_rectangle([6, 40, 96, 148], 8, fill=(28, 58, 108, 255),
                             outline=(132, 166, 206, 255), width=3)
        pd.ellipse([40, 66, 64, 90], outline=(180, 204, 232, 255), width=3)
        pd.rounded_rectangle([26, 100, 76, 114], 3, fill=(150, 180, 214, 255))
        pd.rounded_rectangle([106, 30, 196, 138], 8, fill=(96, 30, 40, 255),
                             outline=(160, 116, 124, 255), width=3)
        pd.ellipse([140, 56, 164, 80], outline=(214, 176, 176, 255), width=3)
        pd.rounded_rectangle([126, 90, 176, 104], 3, fill=(196, 150, 152, 255))
        pas = pas.rotate(-9, resample=Image.BICUBIC, expand=True)
        pas.putalpha(pas.getchannel("A").point(lambda v: int(v * a / 255)))
        ov.alpha_composite(pas, (bx0 + 246, by0 + 60))
        if a > 60:
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            B.draw(lay, (bx0 + 170, by0 + 268), "স্যুটকেস + ২টি পাসপোর্ট", 32,
                   (206, 214, 230), 600, anchor="mm")
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a / 255)))
            ov = Image.alpha_composite(ov, lay)
        im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
    return im


def f_nila_talk(t, local):
    u = sk.clamp(local / 7.0, 0, 1)
    im = f_roof_wide(t, local, nila=True, tanmoy=True, shubho=1.0,
                     zoom=1.16 + 0.06 * u, pan=180 + 10 * u)
    # নীলা-র মুখে কথা
    env = _env("l4")
    idx = int(local * FPS)
    mouth = float(env[idx]) if 0 <= idx < len(env) else 0.0
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    # ঠান্ডা নীল আলো নিচ থেকে (পুলিশের আভা শুরু)
    add_light(im, 540, 1900, 520, (60, 110, 255), 0.18 + 0.10 * math.sin(t * 5))
    return im


def f_police(t, local):
    u = sk.clamp(local / 3.9, 0, 1)
    im = f_roof_wide(t, local, nila=True, tanmoy=True, shubho=1.0,
                     zoom=(1.46 + 0.04 * (local - 2.2)) if local > 2.2 else (1.22 + 0.10 * u),
                     pan=150 + 20 * u)
    # লাল-নীল পুলিশ লাইট
    red = 0.30 + 0.22 * max(0.0, math.sin(t * 6.0)) ** 2
    blue = 0.30 + 0.22 * max(0.0, -math.sin(t * 6.0)) ** 2
    add_light(im, 150, 1880, 560, (255, 40, 60), red)
    add_light(im, 950, 1880, 560, (60, 90, 255), blue)
    # সাইরেন ঝলক (ফ্রেম জুড়ে)
    if math.sin(t * 12) > 0.86:
        im = Image.blend(im, Image.new("RGB", (W, H), (40, 60, 160)), 0.10)
    # পকেটের টাকার খাম — বড় করে দেখানো
    ins = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dx, dy = 92, 292
    ImageDraw.Draw(ins).rounded_rectangle([dx, dy, dx + 300, dy + 210], 14,
                                          fill=(16, 18, 24, 230),
                                          outline=(226, 20, 110, 220), width=4)
    card = Image.new("RGBA", (268, 180), (0, 0, 0, 0))
    cd = ImageDraw.Draw(card)
    cd.rounded_rectangle([6, 26, 262, 174], 8, fill=(52, 118, 88, 255),
                         outline=(204, 232, 214, 255), width=3)
    B.draw(card, (134, 66), "৫,০০,০০০", 40, (238, 255, 246), 700, anchor="mm")
    B.draw(card, (134, 124), "বিকাশ · ক্যাশ", 26, (206, 240, 222), 500, anchor="mm")
    card = card.rotate(-7, resample=Image.BICUBIC, expand=True)
    ins.alpha_composite(card, (dx + 16, dy + 12))
    im = Image.alpha_composite(im.convert("RGBA"), ins).convert("RGB")
    return im


def f_choice(t, local):
    """এ / বি স্প্লিট স্ক্রিন — বাঁয়ে এ (ভাইকে ধরে টাকা), ডানে বি (আত্মসমর্পণ)।"""
    half = W // 2
    im = Image.new("RGBA", (W, H), (6, 8, 12, 255))
    d = ImageDraw.Draw(im)
    for i in range(H):
        uu = i / H
        d.line([(0, i), (half, i)],
               fill=(int(17 + 10 * uu), int(14 + 8 * uu), int(20 + 10 * uu), 255))
        d.line([(half, i), (W, i)],
               fill=(int(10 + 8 * uu), int(16 + 14 * uu), int(24 + 20 * uu), 255))
    # বাঁ প্যানেল: পাইপ + ছাদের কিনারা
    d.rectangle([-30, 240, 96, H], fill=(46, 50, 62, 255))
    d.rectangle([-30, 240, 20, H], fill=(66, 72, 88, 255))
    for i in range(9):
        d.rectangle([-30, 340 + i * 176, 96, 352 + i * 176], fill=(30, 34, 44, 255))
    d.rectangle([0, 1440, half, H], fill=(16, 15, 19, 255))
    for i in range(6):
        d.line([(40 + i * 100, 1444), (20 + i * 100, H)], fill=(9, 9, 12, 255), width=3)
    # ডান প্যানেল: ছাদ + রেলিং
    d.rectangle([half, 1240, W, 1272], fill=(46, 52, 68, 255))
    d.rectangle([half, 1440, W, H], fill=(15, 19, 27, 255))
    for x in range(half + 20, W, 92):
        d.rectangle([x, 1240, x + 14, 1448], fill=(40, 46, 60, 255))
    # ফিগার — এ
    ptA = sk.pose(lean=32, head=-18, la_u=98, la_f=32, ra_u=72, ra_f=18,
                  ll_u=42, ll_f=-56, rl_u=-34, rl_f=-28, x=140, turn=-0.3)
    ptA["bob"] = -5
    psA = sk.pose(lean=-18, head=12, la_u=-52, la_f=82, ra_u=-76, ra_f=66,
                  x=496, turn=0.35)
    for f in (sk.fig_at(psA, CAST["shubho"], 1520, scale=1.18),
              sk.fig_at(ptA, CAST["tanmoy"], 1520, scale=1.18)):
        put_fig(im, f)
    # টাকা উড়ছে
    bil0 = Image.new("RGBA", (74, 36), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bil0)
    bd.rounded_rectangle([0, 0, 73, 35], 5, fill=(58, 124, 92, 255),
                         outline=(206, 234, 214, 255), width=2)
    bd.ellipse([30, 12, 44, 24], outline=(196, 226, 206, 255), width=2)
    for i in range(6):
        cx = 210 + 34 * i + 12 * math.sin(i * 1.7 + t)
        cy = 980 - (local * 260 + i * 70) % 440
        ang = (i * 37 + local * 200) % 360
        bil = bil0.rotate(ang, resample=Image.BICUBIC, expand=True)
        im.alpha_composite(bil, (int(cx), int(cy)))
    # ফিগার — বি
    ptB = sk.pose(lean=3, head=0, la_u=152, la_f=26, ra_u=-152, ra_f=26,
                  ll_u=10, ll_f=-8, rl_u=-10, rl_f=-8, x=712, turn=0.15)
    pcB = sk.pose(lean=-8, head=2, la_u=-104, la_f=22, ra_u=48, ra_f=56, x=906)
    for f in (sk.fig_at(pcB, CAST["cop"], 1520, scale=1.18),
              sk.fig_at(ptB, CAST["tanmoy"], 1520, scale=1.18)):
        put_fig(im, f)
    out = im.convert("RGB")
    # পুলিশের আলো (ডান প্যানেলে)
    red = 0.16 + 0.20 * max(0.0, math.sin(t * 6.0)) ** 2
    blue = 0.16 + 0.20 * max(0.0, -math.sin(t * 6.0)) ** 2
    add_light(out, 860, 1300, 300, (210, 226, 255), 0.20)
    add_light(out, 620, 1880, 380, (255, 40, 60), red)
    add_light(out, 1010, 1880, 380, (60, 90, 255), blue)
    d = ImageDraw.Draw(out)
    d.rectangle([half - 4, 0, half + 4, H], fill=(226, 20, 110))
    for i, lab in enumerate(("এ", "বি")):
        cx = half // 2 + i * half
        d.ellipse([cx - 72, 132, cx + 72, 276], fill=(12, 14, 20),
                  outline=(226, 20, 110), width=6)
        B.draw(out, (cx, 204), lab, 100, (255, 255, 255), 700, anchor="mm")
        txt = "ভাইয়ের কাছ থেকে টাকা" if i == 0 else "পুলিশের কাছে আত্মসমর্পণ"
        B.draw(out, (cx, 316), txt, 38, (238, 242, 250), 700, anchor="mm")
        sub = "মা বাঁচবে · কিন্তু ফেরারি" if i == 0 else "সৎ থাকবে · মা বাঁচবে না"
        B.draw(out, (cx, 366), sub, 27, (170, 180, 198), 600, anchor="mm")
    if t > 38.62:
        n = 3 - int((t - 38.62) // 1.0)
        if n >= 1:
            frac = (t - 38.62) % 1.0
            sc = 1.0 + 0.22 * (1 - frac)
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            ld = ImageDraw.Draw(lay)
            rr = int(168 * sc)
            ld.ellipse([W / 2 - rr, 940 - rr, W / 2 + rr, 940 + rr], fill=(8, 10, 15, 205))
            ld.ellipse([W / 2 - rr, 940 - rr, W / 2 + rr, 940 + rr],
                       outline=(226, 20, 110, 235), width=7)
            B.draw(lay, (W / 2, 940), "৩২১"[3 - n], int(230 * sc), (255, 72, 96), 700, anchor="mm")
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * (0.92 - 0.6 * frac))))
            out = Image.alpha_composite(out.convert("RGBA"), lay).convert("RGB")
    return out


def f_loop(t, local):
    im = f_phone(t, 8.0).copy()
    d = ImageDraw.Draw(im)
    B.draw(im, (W / 2, 1740), "তুমি কোনটা বেছো? কমেন্টে লেখো — এ, নাকি বি?",
           38, (232, 238, 248), 700, anchor="mm")
    return im


def finish(im, t, flash=0.0, amp=1.0):
    dx, dy = handheld(t, amp)
    im = cam(im.convert("RGB"), 1.045, dx=dx, dy=dy)
    im = sk.grade(im, cold=1.0, lift=(2, -2, 9), contrast=1.07, sat=0.94)
    im = sk.grain(im, seed=int(t * FPS) % 97, amount=4.0)
    im = sk.vignette(im, 0.55)
    if flash > 0.01:
        im = Image.blend(im, Image.new("RGB", (W, H), (255, 255, 255)), flash)
    return im


SUBS = [
    (0.35, 8.80, "বিকাশে ৫ লাখ গায়েব · আর স্ত্রীর মেসেজ: “আমাকে বাঁচাও!”"),
    (8.80, 15.10, "স্ত্রীকে বাঁচাতে ছুটে গেল মিরপুরের নির্জন ছাদে · কিন্তু অপহরণকারী নেই!"),
    (15.10, 23.00, "নিলা একা · স্যুটকেস, ২টি পাসপোর্ট · অন্ধকার থেকে এল ছোট ভাই শুভ"),
    (23.00, 30.10, "“টাকা আমরা নিয়েছি · আমরা বলেছি তুমি চুরি করেছ”"),
    (30.10, 42.60, "সকাল ৮টায় মায়ের অপারেশন · আর নিচে পুলিশ · এ নাকি বি?"),
]


def caption(im, t):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for t0, t1, txt in SUBS:
        if t0 <= t < t1:
            lines = B.wrap(txt, 40, 940, 700)
            hgt = 52 * len(lines) + 40
            top = 1620 - hgt
            a = int(210 * sk.clamp(min((t - t0) / 0.22, (t1 - t) / 0.22), 0, 1))
            ImageDraw.Draw(lay).rounded_rectangle([56, top, W - 56, top + hgt], 18,
                                                  fill=(6, 8, 13, a))
            for i, ln in enumerate(lines):
                B.draw(lay, (W / 2, top + 20 + i * 52), ln, 40, (240, 244, 252), 700, anchor="ma")
            break
    out = Image.alpha_composite(im.convert("RGBA"), lay)
    return out.convert("RGB")


_envs = {}


def _env(key):
    if key not in _envs:
        p = os.path.join(AUD, key + ".mp3")
        _envs[key] = sk.envelope(p) if os.path.exists(p) else np.zeros(1, np.float32)
    return _envs[key]


def frame(t):
    if t < 1.10:
        return finish(f_title(t), t)
    if t < 8.85:
        return finish(f_phone(t, t - 1.10), t)
    if t < 11.90:
        return finish(f_arrive(t, t - 8.85), t)
    if t < 15.10:
        return finish(f_roof_wide(t, t - 11.90, nila=True, tanmoy=True,
                                  zoom=1.06 + 0.03 * (t - 11.9)), t)
    if t < 23.00:
        return finish(f_reveal(t, t - 15.10), t)
    if t < 30.10:
        return finish(f_nila_talk(t, t - 23.00), t)
    if t < 35.20:
        return finish(f_police(t, t - 30.10), t, amp=1.7)
    if t < 42.90:
        return finish(f_choice(t, t - 35.20), t, amp=2.0)
    # লুপ
    z = 1.0 + 0.10 * sk.clamp((t - 42.90) / 2.1, 0, 1)
    im = f_loop(t, t - 42.90)
    if z > 1.0:
        cw, chh = W / z, H / z
        im = im.resize((W, H), Image.LANCZOS,
                       box=(W / 2 - cw / 2, H / 2 - chh / 2, W / 2 + cw / 2, H / 2 + chh / 2))
    return finish(im, t, flash=0.5 * max(0.0, 1 - (t - 42.90) / 0.18))


def caption_all(im, t):
    return caption(im, t)


if __name__ == "__main__":
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else "build/otp-frames"
    os.makedirs(out, exist_ok=True)
    for s in (0.5, 3.0, 6.0, 9.5, 13.0, 16.5, 20.5, 25.0, 31.0, 36.0, 40.2, 43.4):
        f = caption(frame(s), s)
        f.save(os.path.join(out, "f%05.1f.png" % s))
    print("ok")
