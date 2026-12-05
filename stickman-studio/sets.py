"""sets — দৃশ্যপট (সেট), প্রপ ও ক্যামেরা-ব্লক।

সব সেট লেয়ারে ভাগ করা: দূর · মাঝ · কাছ (প্যারালাক্স সহ), তার ওপর ফিগার।
রঙ-নীতি: টিল-কালো পৃথিবী; উজ্জ্বল শুধু রেকর্ডারের লাল বাতি আর ফোনের স্ক্রিন।
"""

import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sk  # noqa: E402

W, H, PAD = sk.W, sk.H, sk.PAD
CW, CH = W + PAD * 2, H + PAD * 2

RED = (255, 44, 38)
TEAL = (86, 186, 196)


def blank():
    return Image.new("RGBA", (CW, CH), (0, 0, 0, 0))


def gradient(im, top, bottom):
    d = ImageDraw.Draw(im)
    for i in range(CH):
        u = i / CH
        d.line([(0, i), (CW, i)], fill=(int(top[0] + (bottom[0] - top[0]) * u),
                                        int(top[1] + (bottom[1] - top[1]) * u),
                                        int(top[2] + (bottom[2] - top[2]) * u), 255))
    return im


def glow(im, box, col, alpha=40, blur=70):
    lay = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse(box, fill=tuple(col) + (alpha,))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(blur)))
    return im


def streak_light(im, t, y0, y1, col=(150, 220, 225), n=3, speed=180.0, span=1400):
    """রাস্তার আলো গাড়ির ভেতর দিয়ে চলে যায় (হালকা সুইপ)।"""
    lay = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for k in range(n):
        x = ((t * speed + k * span / n) % (CW + 900)) - 450
        d.polygon([(x, y0), (x + 210, y0), (x + 420, y1), (x + 120, y1)],
                  fill=tuple(col) + (14,))
    return Image.alpha_composite(im, lay.filter(ImageFilter.GaussianBlur(46)))


# ---------------------------------------------------------------- গাড়ি
def car_scene(t, city=True, rain=True, wiper=True):
    """গাড়ির ভেতর — দূর (শহর), মাঝ (সিট/মিরর), কাছ (কাচে বৃষ্টি), সামনে (ড্যাশবোর্ড)।"""
    far = blank()
    gradient(far, (16, 26, 40), (8, 12, 20))
    d = ImageDraw.Draw(far)
    horizon = PAD + 930
    d.rectangle([0, horizon, CW, CH], fill=(11, 16, 24))
    if city:
        rnd = np.random.default_rng(21)
        x = -20
        while x < CW:
            bw = int(rnd.integers(56, 140))
            bh = int(rnd.integers(150, 470))
            d.rectangle([x, horizon - bh, x + bw, horizon], fill=(15, 26, 40))
            for _ in range(int(bw * bh / 3400)):
                lx = x + int(rnd.integers(5, max(6, bw - 10)))
                ly = horizon - bh + int(rnd.integers(8, max(9, bh - 12)))
                d.rectangle([lx, ly, lx + 6, ly + 9], fill=(198, 186, 120))
            x += bw + int(rnd.integers(3, 18))
    # রাস্তার আলো
    far = streak_light(far, t, PAD - 150, PAD + 1500, (140, 215, 230), 3, 240.0)
    # ভেজা রাস্তার প্রতিফলন
    refl = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    ImageDraw.Draw(refl).rectangle([0, horizon, CW, horizon + 130], fill=(70, 120, 150, 34))
    far = Image.alpha_composite(far, refl.filter(ImageFilter.GaussianBlur(26)))

    mid = blank()
    md = ImageDraw.Draw(mid)
    # পেছনের সিট ও হেডরেস্ট
    md.rounded_rectangle([PAD + 30, PAD + 780, PAD + 430, PAD + 1240], 40, fill=(13, 17, 23, 255))
    md.rounded_rectangle([PAD + 640, PAD + 800, PAD + 1040, PAD + 1240], 40, fill=(13, 17, 23, 255))
    md.rectangle([PAD + 30, PAD + 1180, PAD + 430, PAD + 1260], fill=(10, 13, 18, 255))
    md.rectangle([PAD + 640, PAD + 1180, PAD + 1040, PAD + 1260], fill=(10, 13, 18, 255))
    # ছাদের আস্তরণ ও দরজার পিলার
    md.rectangle([0, 0, CW, PAD + 150], fill=(11, 14, 19, 255))
    md.polygon([(0, PAD + 120), (PAD + 60, PAD + 120), (PAD + 60, CH), (0, CH)],
               fill=(10, 13, 18, 255))
    # মিররের স্টেম
    md.rectangle([PAD + 520, PAD + 150, PAD + 546, PAD + 300], fill=(24, 30, 38, 255))
    mid = glow(mid, [PAD + 120, PAD + 1100, PAD + 700, PAD + 1500], (40, 120, 140), 22, 120)

    near = blank()
    if rain:
        rnd = np.random.default_rng(9)
        for i in range(140):
            x0 = rnd.uniform(0, CW)
            y0 = (rnd.uniform(0, CH) + t * rnd.uniform(700, 1500)) % (CH + 200) - 100
            ln = 30 + 70 * rnd.random()
            ImageDraw.Draw(near).line([(x0, y0), (x0 - 0.22 * ln, y0 + ln)],
                                      fill=(160, 195, 220, int(34 + 30 * rnd.random())), width=1)
        rnd2 = np.random.default_rng(15)
        for i in range(40):
            x0 = rnd2.uniform(0, CW)
            y0 = rnd2.uniform(0, CH)
            r0 = rnd2.uniform(2, 7)
            yy = (y0 + t * 12 * (i % 3)) % CH
            ImageDraw.Draw(near).ellipse([x0 - r0, yy - r0 * 1.3, x0 + r0, yy + r0 * 1.1],
                                         fill=(170, 205, 225, 18))

    fore = blank()
    fd = ImageDraw.Draw(fore)
    top = PAD + 1186
    fd.polygon([(-40, top + 26), (CW + 40, top - 10), (CW + 40, CH), (-40, CH)],
               fill=(10, 13, 18, 255))
    fd.line([(-40, top + 26), (CW + 40, top - 10)], fill=(58, 76, 90, 255), width=6)
    fd.line([(-40, top + 34), (CW + 40, top - 2)], fill=(28, 38, 48, 255), width=3)
    # সেলাই ও ভেন্ট
    for i in range(0, CW, 46):
        fd.line([(i, top + 74), (i + 22, top + 72)], fill=(34, 44, 56, 255), width=3)
    for i in range(3):
        fd.rounded_rectangle([PAD + 620 + i * 120, top + 96, PAD + 690 + i * 120, top + 132],
                             10, fill=(14, 18, 24, 255))
    # স্টিয়ারিং হুইল
    cx, cy, r = PAD + 770, PAD + 1430, 212
    fd.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(20, 26, 34, 255), width=30)
    fd.ellipse([cx - 64, cy - 64, cx + 64, cy + 64], fill=(15, 19, 26, 255))
    for a in (0.4, 2.5, 4.3):
        fd.line([(cx + 64 * math.cos(a), cy + 64 * math.sin(a)),
                 (cx + r * math.cos(a), cy + r * math.sin(a))],
                fill=(20, 26, 34, 255), width=22)
    # ইনস্ট্রুমেন্ট ক্লাস্টার (টিল আভা)
    fd.rounded_rectangle([PAD + 150, top + 60, PAD + 560, top + 250], 26, fill=(10, 15, 19, 255))
    for i in range(2):
        x = PAD + 210 + i * 170
        fd.ellipse([x - 76, top + 96, x + 76, top + 226], outline=(40, 128, 140, 190), width=4)
        fd.line([(x, top + 160), (x + 40, top + 120)], fill=(90, 210, 200, 210), width=5)
    fore = glow(fore, [PAD + 130, top + 40, PAD + 600, top + 300], (60, 170, 170), 26, 70)
    if wiper:
        ph = (t * 0.55) % 1.0
        if ph < 0.42:
            u = math.sin(math.pi * ph / 0.42)
            x = PAD + 300 + 900 * u
            fd.line([(x, PAD - 60), (x - 120, PAD + 1000)], fill=(16, 20, 26, 210), width=9)
    return [(far, 0.32), (mid, 1.0), (near, 1.12)], [(fore, 1.45)]


def mirror_frame(t, eyes=1.0, turn=0.0, brow=-0.2, back_seat=True, glow_amt=1.0):
    """রিয়ার-ভিউ মিরর — ভেতরে পেছনের সিট আর চালকের চোখ।"""
    lay = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    mx0, my0, mx1, my1 = PAD + 208, PAD + 168, PAD + 720, PAD + 452
    d.rounded_rectangle([mx0 - 12, my0 - 12, mx1 + 12, my1 + 12], 26, fill=(18, 22, 28, 255),
                        outline=(60, 74, 88, 255), width=4)
    d.rounded_rectangle([mx0, my0, mx1, my1], 18, fill=(15, 24, 30, 255))
    # ভেতরের প্রতিফলন: পেছনের সিট ও একজন
    if back_seat:
        d.ellipse([mx0 + 300, my0 + 60, mx0 + 400, my0 + 170], fill=(9, 14, 18, 255))
        d.rectangle([mx0 + 288, my0 + 150, mx0 + 412, my1 - 20], fill=(9, 14, 18, 255))
        d.line([(mx0 + 300, my0 + 96), (mx0 + 340, my0 + 40), (mx0 + 396, my0 + 92)],
               fill=(150, 40, 36, 150), width=4)
    cx, cy = (mx0 + mx1) / 2 - 40, my1 - 86
    ew = 52
    for sx in (-1, 1):
        ex = cx + sx * 66 + turn * 22
        ey = cy
        if eyes > 0.78:
            d.ellipse([ex - ew, ey - 30, ex + ew, ey + 30], fill=(240, 246, 248, 255))
            d.ellipse([ex - 16 + turn * 8, ey - 16, ex + 16 + turn * 8, ey + 16],
                      fill=(12, 16, 20, 255))
            d.ellipse([ex - 9 + turn * 8, ey - 11, ex + 1 + turn * 8, ey - 1],
                      fill=(250, 252, 255, 210))
        else:
            d.line([(ex - ew, ey + 2), (ex + ew, ey + 2)], fill=(236, 242, 246, 255), width=7)
        by = ey - 62
        d.line([(ex - ew * 0.85, by + brow * 12 * sx), (ex + ew * 0.85, by - brow * 12 * sx)],
               fill=(160, 186, 196, 190), width=8)
    # কাচের গ্লিন্ট
    d.line([(mx0 + 30, my1 - 20), (mx1 - 90, my0 + 18)], fill=(200, 235, 245, 26), width=22)
    lay = lay.filter(ImageFilter.GaussianBlur(0.5))
    return lay


def lens_dirt(im, seed=3):
    rnd = np.random.default_rng(seed)
    lay = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(26):
        x, y = rnd.uniform(0, CW), rnd.uniform(0, CH)
        r = rnd.uniform(6, 26)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(190, 210, 220, 8))
    return Image.alpha_composite(im, lay.filter(ImageFilter.GaussianBlur(3)))


def recorder(im, x, y, t, s=1.0, glow_amt=1.0):
    """হাতের রেকর্ডার + জ্বলন্ত লাল বাতি।"""
    lay = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    w, h = 96 * s, 150 * s
    d.rounded_rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], 12 * s,
                        fill=(14, 16, 20, 255), outline=(52, 62, 74, 255), width=int(3 * s))
    d.rectangle([x - w / 2 + 12 * s, y - h / 2 + 16 * s, x + w / 2 - 12 * s, y + 6 * s],
                fill=(22, 26, 32, 255))
    for i in range(3):
        d.rectangle([x - w / 2 + 18 * s + i * 20 * s, y + 24 * s,
                     x - w / 2 + 30 * s + i * 20 * s, y + 40 * s], fill=(38, 46, 56, 255))
    blink = 0.55 + 0.45 * math.sin(t * 7.5)
    r = 11 * s
    d.ellipse([x + w / 2 - 34 * s - r, y - h / 2 + 14 * s - r,
               x + w / 2 - 34 * s + r, y - h / 2 + 14 * s + r],
              fill=(255, 40, 34, int(230 * blink)))
    lay2 = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    ImageDraw.Draw(lay2).ellipse([x + w / 2 - 34 * s - 90 * s, y - h / 2 - 76 * s,
                                  x + w / 2 - 34 * s + 90 * s, y - h / 2 + 104 * s],
                                 fill=(255, 40, 30, int(52 * blink * glow_amt)))
    im.alpha_composite(lay2.filter(ImageFilter.GaussianBlur(52)))
    im.alpha_composite(lay)


def phone_screen(im, x, y, t, name="মামা ❤️", s=1.0, glow_amt=1.0):
    lay = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    w, h = 210 * s, 420 * s
    d.rounded_rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], 26 * s,
                        fill=(10, 12, 16, 255), outline=(44, 52, 64, 255), width=int(4 * s))
    d.rounded_rectangle([x - w / 2 + 8 * s, y - h / 2 + 8 * s, x + w / 2 - 8 * s, y + h / 2 - 8 * s],
                        20 * s, fill=(206, 232, 240, 255))
    d.rectangle([x - w / 2 + 8 * s, y - h / 2 + 8 * s, x + w / 2 - 8 * s, y - h / 2 + 96 * s],
                fill=(180, 214, 226, 255))
    nm = sk.B().image(name, int(44 * s), (16, 24, 30, 255))
    lay.alpha_composite(nm, (int(x - nm.width / 2), int(y - h / 2 + 130 * s)))
    pulse = 0.6 + 0.4 * math.sin(t * 6.0)
    d.ellipse([x - 46 * s, y + 10 * s, x + 46 * s, y + 102 * s],
              fill=(38, 176, 92, int(200 * pulse)))
    lay2 = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    ImageDraw.Draw(lay2).ellipse([x - 300 * s, y - 330 * s, x + 300 * s, y + 330 * s],
                                 fill=(150, 210, 230, int(54 * glow_amt)))
    im.alpha_composite(lay2.filter(ImageFilter.GaussianBlur(90)))
    im.alpha_composite(lay)


def note_plate(t, zoom=1.0):
    """হাতে লেখা নোট — ম্যাক্রো, ধীর জুম।"""
    im = Image.new("RGB", (W, H), (10, 9, 8))
    pw, ph = 900, 640
    paper = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    pd = ImageDraw.Draw(paper)
    pd.polygon([(8, 6), (pw - 10, 0), (pw - 2, ph - 8), (0, ph - 2)],
               fill=(196, 188, 168, 255))
    rnd = np.random.default_rng(5)
    fib = (rnd.normal(0, 1, (ph, pw)) * 8).astype(np.int16)
    base = np.asarray(paper.convert("RGB")).astype(np.int16)
    mask = np.asarray(paper.split()[-1], np.int16)[..., None] // 255
    base = np.clip(base + fib[..., None] * mask, 0, 255).astype(np.uint8)
    paper = Image.fromarray(np.dstack([base, np.asarray(paper.split()[-1])]), "RGBA")
    d2 = ImageDraw.Draw(paper)
    for text, size, x, y in (("কাজ শেষ।", 74, 96, 108),
                             ("টাকা পাঠিয়ে দিও।", 74, 96, 246),
                             ("— মামা", 58, 108, 392)):
        t2 = sk.B().image(text, size, (30, 36, 70, 255))
        paper.alpha_composite(t2, (x, y))
    ink = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    idr = ImageDraw.Draw(ink)
    pts = [(120 + i * 8.6, 500 - 26 * math.sin(i * 0.5) - 12 * math.sin(i * 1.1))
           for i in range(46)]
    idr.line([(float(a), float(b)) for a, b in pts], fill=(30, 36, 70, 210), width=5,
             joint="curve")
    paper.alpha_composite(ink.filter(ImageFilter.GaussianBlur(0.7)))

    k = 72
    grad = Image.new("L", (pw, ph), 0)
    gdr = ImageDraw.Draw(grad)
    for i in range(k):
        gdr.rectangle([i, i, pw - i, ph - i], outline=int(110 * (1 - i / k)))
    paper = Image.composite(Image.new("RGBA", paper.size, (18, 12, 8, 255)), paper,
                            grad.point(lambda v: v // 3))
    paper = paper.rotate(-3.5, resample=Image.BICUBIC, expand=True, fillcolor=(0, 0, 0, 0))

    bg = im.convert("RGBA")
    torch = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(torch).ellipse([120, 240, 1000, 1400], fill=(214, 176, 120, 40))
    bg = Image.alpha_composite(bg, torch.filter(ImageFilter.GaussianBlur(160)))
    drop = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(drop).polygon([(230, 620), (900, 580), (920, 1300), (210, 1340)],
                                 fill=(0, 0, 0, 170))
    bg.alpha_composite(drop.filter(ImageFilter.GaussianBlur(44)))
    z = zoom
    pp = paper.resize((int(paper.width * z), int(paper.height * z)), Image.LANCZOS)
    bg.alpha_composite(pp, ((W - pp.width) // 2, int(560 - 40 * (z - 1) * 10)))
    return bg.convert("RGB")


# ---------------------------------------------------------------- ফ্ল্যাশব্যাক
def tv_layers(t, news=True):
    far = blank()
    gradient(far, (9, 11, 14), (4, 5, 7))
    d = ImageDraw.Draw(far)
    # দেয়ালে টিভির আভা
    far = glow(far, [PAD + 120, PAD + 260, PAD + 980, PAD + 980], (70, 120, 150), 34, 130)
    # পুরনো টিভি
    tx0, ty0, tx1, ty1 = PAD + 270, PAD + 430, PAD + 810, PAD + 900
    d.rounded_rectangle([tx0 - 26, ty0 - 26, tx1 + 26, ty1 + 70], 20, fill=(16, 17, 20, 255))
    d.rectangle([tx0, ty0, tx1, ty1], fill=(20, 32, 42, 255))
    # পর্দায় ধসে পড়া ভবন
    d.rectangle([tx0, ty0, tx1, ty0 + 250], fill=(46, 62, 74, 255))
    d.polygon([(tx0 + 40, ty1 - 150), (tx0 + 210, ty1 - 176), (tx0 + 236, ty0 + 250),
               (tx0 + 66, ty0 + 262)], fill=(74, 84, 90, 255))
    for i in range(4):
        d.line([(tx0 + 78 + i * 38, ty0 + 268), (tx0 + 60 + i * 44, ty1 - 150)],
               fill=(44, 54, 60, 255), width=6)
    # ধুলো ও ভাঙা ঢালাই
    d.polygon([(tx0 + 250, ty1 - 150), (tx0 + 420, ty1 - 210), (tx0 + 470, ty1 - 60),
               (tx0 + 300, ty1 - 20)], fill=(58, 64, 68, 255))
    for i in range(6):
        d.line([(tx0 + 268 + i * 30, ty1 - 140), (tx0 + 330 + i * 26, ty1 - 50)],
               fill=(36, 42, 46, 255), width=5)
    if news:
        d.rectangle([tx0, ty0 + 330, tx1, ty1], fill=(12, 24, 38, 252))
        head = sk.B().image("ব্রেকিং নিউজ", 36, (240, 60, 48, 255))
        far.alpha_composite(head, (tx0 + 24, ty0 + 344))
        l1 = sk.B().image("ভবন ধসে দুর্নীতি", 34, (238, 244, 248, 255))
        l2 = sk.B().image("রহিম উদ্দিন গ্রেপ্তার", 34, (238, 244, 248, 255))
        far.alpha_composite(l1, (tx0 + 24, ty0 + 386))
        far.alpha_composite(l2, (tx0 + 24, ty0 + 426))
    # স্ক্যানলাইন
    for yy in range(ty0, ty1, 4):
        d.line([(tx0, yy), (tx1, yy)], fill=(0, 0, 0, 12), width=1)
    # টিভির আভা ঘরে
    far = glow(far, [PAD - 200, PAD + 120, PAD + 1300, PAD + 1500], (90, 150, 180), 30, 200)
    mid = blank()
    md = ImageDraw.Draw(mid)
    md.rectangle([0, PAD + 1180, CW, CH], fill=(6, 7, 10, 255))
    md.rectangle([PAD + 250, PAD + 900, PAD + 830, PAD + 1180], fill=(10, 12, 16, 255))
    return far, mid


def jail_layers(t, open_door=0.0):
    far = blank()
    gradient(far, (8, 10, 13), (3, 4, 6))
    d = ImageDraw.Draw(far)
    # করিডরের আলো
    far = glow(far, [PAD + 400, PAD + 200, PAD + 800, PAD + 1100], (70, 96, 120), 26, 150)
    # দরজা + শিক
    dx0, dx1 = PAD + 250, PAD + 830
    d.rectangle([dx0, PAD + 320, dx1, PAD + 1260], fill=(12, 14, 18, 255))
    for i in range(7):
        x = dx0 + 40 + i * 78
        d.rectangle([x, PAD + 320, x + 14, PAD + 1260], fill=(30, 34, 40, 255))
    d.rectangle([dx0, PAD + 320, dx0 + 18, PAD + 1260], fill=(26, 30, 36, 255))
    d.rectangle([dx0, PAD + 320, dx1, PAD + 340], fill=(26, 30, 36, 255))
    # আলো শিকের ফাঁক দিয়ে
    rays = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rays)
    for i in range(7):
        x = dx0 + 60 + i * 78
        rd.polygon([(x, PAD + 340), (x + 46, PAD + 340), (x + 300, PAD + 1400),
                    (x + 120, PAD + 1400)], fill=(150, 180, 205, 12))
    far = Image.alpha_composite(far, rays.filter(ImageFilter.GaussianBlur(28)))
    mid = blank()
    md = ImageDraw.Draw(mid)
    md.rectangle([0, PAD + 1320, CW, CH], fill=(7, 8, 11, 255))
    return far, mid


# ---------------------------------------------------------------- বাথরুম / মিরর
def bath_layers(t):
    far = blank()
    gradient(far, (11, 13, 16), (5, 6, 8))
    d = ImageDraw.Draw(far)
    # টাইল
    for x in range(0, CW, 120):
        d.line([(x, 0), (x, CH)], fill=(255, 255, 255, 6), width=2)
    for y in range(0, CH, 120):
        d.line([(0, y), (CW, y)], fill=(255, 255, 255, 6), width=2)
    # মিরর
    mx0, my0, mx1, my1 = PAD + 120, PAD + 210, PAD + 900, PAD + 1080
    d.rounded_rectangle([mx0 - 16, my0 - 16, mx1 + 16, my1 + 16], 26, fill=(14, 16, 20, 255))
    d.rounded_rectangle([mx0, my0, mx1, my1], 18, fill=(20, 28, 34, 255))
    # বাল্বের আভা
    far = glow(far, [PAD + 380, PAD + 60, PAD + 700, PAD + 420], (180, 176, 160), 34, 120)
    # সিঙ্ক
    d.rectangle([PAD + 120, PAD + 1330, PAD + 980, PAD + 1400], fill=(18, 20, 24, 255))
    d.rectangle([PAD + 120, PAD + 1400, PAD + 980, PAD + 1560], fill=(10, 12, 15, 255))
    mid = blank()
    # বাষ্প
    steam = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    sd = ImageDraw.Draw(steam)
    rnd = np.random.default_rng(12)
    for i in range(26):
        x = rnd.uniform(PAD + 120, PAD + 960)
        y = (rnd.uniform(0, CH) - t * rnd.uniform(16, 40)) % CH
        r = rnd.uniform(50, 140)
        sd.ellipse([x - r, y - r, x + r, y + r], fill=(180, 200, 210, 9))
    mid.alpha_composite(steam.filter(ImageFilter.GaussianBlur(40)))
    return far, mid


# ---------------------------------------------------------------- অফিস
def office_layers(t):
    far = blank()
    gradient(far, (10, 15, 21), (5, 7, 10))
    d = ImageDraw.Draw(far)
    wx0, wy0, wx1, wy1 = PAD + 60, PAD + 180, PAD + 1020, PAD + 1000
    d.rectangle([wx0, wy0, wx1, wy1], fill=(16, 30, 44))
    rnd = np.random.default_rng(31)
    x = wx0
    while x < wx1:
        bw = int(rnd.integers(40, 100))
        bh = int(rnd.integers(120, 520))
        d.rectangle([x, wy1 - bh, x + bw, wy1], fill=(10, 19, 30))
        for _ in range(int(bw * bh / 6000)):
            lx = x + int(rnd.integers(5, max(6, bw - 10)))
            ly = wy1 - bh + int(rnd.integers(8, max(9, bh - 12)))
            d.rectangle([lx, ly, lx + 6, ly + 8], fill=(150, 152, 96))
        x += bw + int(rnd.integers(4, 16))
    for i in range(1, 3):
        d.line([(wx0 + i * (wx1 - wx0) // 3, wy0), (wx0 + i * (wx1 - wx0) // 3, wy1)],
               fill=(8, 12, 18), width=12)
    far = glow(far, [PAD + 60, PAD + 180, PAD + 1020, PAD + 1000], (90, 140, 170), 22, 120)
    mid = blank()
    md = ImageDraw.Draw(mid)
    md.rectangle([0, PAD + 1200, CW, CH], fill=(8, 10, 14, 255))
    md.rectangle([PAD - 80, PAD + 1120, CW - PAD + 80, PAD + 1200], fill=(12, 15, 20, 255))
    return far, mid


# ---------------------------------------------------------------- কার্ড
def card(title, sub=None, col=(226, 232, 240), glow_col=(120, 190, 210), big=96):
    im = Image.new("RGB", (W, H), (5, 6, 9)).convert("RGBA")
    d = ImageDraw.Draw(im)
    for i in range(H):
        u = i / H
        d.line([(0, i), (W, i)], fill=(int(6 + 6 * (1 - u)), int(8 + 8 * (1 - u)),
                                        int(12 + 12 * (1 - u)), 255))
    im = glow(im, [W / 2 - 520, H / 2 - 320, W / 2 + 520, H / 2 + 320], glow_col, 34, 160)
    t1 = sk.B().image(title, big, tuple(col) + (255,))
    im.alpha_composite(t1, ((W - t1.width) // 2, int(H * 0.46) - t1.height // 2))
    if sub:
        t2 = sk.B().image(sub, 40, (150, 176, 190, 255))
        im.alpha_composite(t2, ((W - t2.width) // 2, int(H * 0.46) + t1.height // 2 + 34))
    return im
