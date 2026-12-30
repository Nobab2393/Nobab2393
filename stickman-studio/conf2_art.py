"""পার্ট ২-এর নতুন ভিজ্যুয়াল: টেবিল-টপ ইন্সার্ট, ফোন-স্ক্রিন, ল্যাপটপ, ব্যাগ।

সব স্ক্রিন বাংলা টেক্সট সহ (sk.B()), ইমোজি নেই — ফন্টে গ্লিফ থাকে না; তাই
হৃদয়/আইকন সব আঁকা শেপ।
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import art  # noqa: E402
import sk  # noqa: E402

W, H = sk.W, sk.H

BLUE = (78, 158, 255)
AMBER = (242, 163, 60)
PINK = (232, 74, 128)
GREEN = (92, 206, 132)
RED = (198, 48, 42)
CREAM = (246, 240, 232)


def _txt(im, s, size, xy, col=(238, 242, 248), anchor="lt"):
    img = sk.B().image(s, size, tuple(col) + (255,))
    x, y = xy
    if anchor[0] == "m":
        x -= img.width // 2
    elif anchor[0] == "r":
        x -= img.width
    im.alpha_composite(img, (int(x), int(y)))
    return img


def _heart(d, cx, cy, r, col):
    pts = []
    for i in range(40):
        a = 2 * math.pi * i / 40
        x = 16 * math.sin(a) ** 3
        y = -(13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))
        pts.append((cx + x * r / 16, cy + y * r / 16))
    d.polygon(pts, fill=col)


# ---------------------------------------------------------------- ফোন-বডি
def phone_body(im, top=112, bot=1836):
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([64, top - 8, 1016, bot + 8], 62, fill=(12, 13, 17, 255))
    d.rounded_rectangle([72, top, 1008, bot], 56, fill=(26, 28, 34, 255),
                        outline=(78, 84, 96, 255), width=3)
    d.rounded_rectangle([88, top + 18, 992, bot - 18], 44, fill=(13, 15, 20, 255))
    # স্ট্যাটাস বার
    _txt(im, "৯:১৫", 24, (140, top + 38), (210, 216, 226))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([842, top + 44, 954, top + 58], 7, fill=(210, 216, 226, 255))
    d.rounded_rectangle([860, top + 40, 876, top + 60], 3, fill=(210, 216, 226, 255))
    return top + 90          # কনটেন্ট শুরু


def _bg(seed=3):
    im = Image.new("RGBA", (W, H), (8, 9, 12, 255))
    n = np.random.default_rng(seed).normal(0, 6, (H // 8, W // 8)).astype(np.float32)
    g = Image.fromarray(np.clip(128 + n, 0, 255).astype(np.uint8), "L").resize((W, H),
                                                                              Image.BICUBIC)
    im = Image.composite(im, im, g.point(lambda v: 40)) if False else im
    return im


# ---------------------------------------------------------------- স্ক্রিন
def screen(kind="gallery"):
    im = Image.new("RGBA", (W, H), (9, 10, 14, 255))
    # হাতের ছায়া
    d = ImageDraw.Draw(im)
    d.ellipse([-180, 1500, 620, 2160], fill=(28, 24, 20, 255))
    d.rounded_rectangle([320, 1560, 800, 2120], 150, fill=(28, 24, 20, 255))
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    y0 = phone_body(im)

    if kind == "gallery":
        _bar(im, y0, "গ্যালারি", "৬০০ ছবি")
        d = ImageDraw.Draw(im)
        rnd = np.random.default_rng(7)
        gy = y0 + 108
        for r in range(3):
            for c in range(3):
                x = 116 + c * 292
                yy = gy + r * 250
                d.rounded_rectangle([x, yy, x + 272, yy + 232], 16, fill=(20, 24, 30, 255))
                # সিঙ্গারা থাম্বনেইল
                d.ellipse([x + 66, yy + 68, x + 206, yy + 172], fill=(226, 222, 208, 255))
                for k in range(3):
                    bx = x + 92 + k * 34
                    d.polygon([(bx, yy + 152), (bx + 46, yy + 112), (bx + 56, yy + 132),
                               (bx + 12, yy + 168)], fill=(198, 148, 78, 255))
                if r == 0 and c == 0:
                    d.rounded_rectangle([x + 8, yy + 8, x + 264, yy + 224], 12,
                                        outline=AMBER + (255,), width=5)
        # ফোল্ডার কার্ড
        d.rounded_rectangle([104, 1150, 976, 1392], 22, fill=(18, 22, 30, 255),
                            outline=AMBER + (230,), width=4)
        _txt(im, "জীবনের সেরা ক্রাশ", 46, (150, 1186), CREAM)
        _txt(im, "ক্যান্টিনের মামা  ·  ১৪২ ছবি", 34, (150, 1256), (176, 186, 204))
        d = ImageDraw.Draw(im)
        d.polygon([(880, 1200), (880, 1250), (830, 1225)], fill=AMBER + (255,))
        # নিচের থাম্বনেইল সারি
        for c in range(3):
            x = 108 + c * 292
            d.rounded_rectangle([x, 1430, x + 264, 1560], 12, fill=(30, 34, 42, 255))
            d.ellipse([x + 62, 1456, x + 202, 1534], fill=(238, 232, 216, 255))
            d.polygon([(x + 96, 1516), (x + 138, 1470), (x + 168, 1512)], fill=(198, 148, 78, 255))

    elif kind == "fakeids":
        _bar(im, y0, "ফেক আইডি", "৭টা")
        names = [("শান্তা আপু", "লাভ গুরু · জুনিয়রদের পরামর্শ"),
                 ("মেঘলা রহমান", "ক্লাস ১০ · প্রেমের টিপস"),
                 ("রুপা আক্তার", "লুকানো প্রোফাইল"),
                 ("নীলিমা সেন", "কোনো পোস্ট নেই"),
                 ("তাসনিম ভাই", "ক্রিকেট ফ্যান পেজ"),
                 ("ঝুমুর আপু", "বিউটি পার্লার"),
                 ("অজানা কেউ", "প্রাইভেট অ্যাকাউন্ট")]
        d = ImageDraw.Draw(im)
        for i, (nm, sub) in enumerate(names):
            yy = y0 + 108 + i * 176
            hi = (i == 0)
            d.rounded_rectangle([108, yy, 972, yy + 152], 18,
                                fill=(24, 30, 42, 255) if hi else (18, 22, 28, 255),
                                outline=AMBER + (240,) if hi else (40, 46, 58, 255),
                                width=4 if hi else 2)
            d.ellipse([138, yy + 34, 224, yy + 120], fill=(58, 66, 82, 255))
            _txt(im, nm[0], 40, (180, yy + 48), (210, 218, 232))
            _txt(im, nm, 38, (240, yy + 40), CREAM)
            _txt(im, sub, 26, (240, yy + 92), (168, 178, 196))
            if hi:
                _txt(im, "অ্যাকাউন্ট", 22, (790, yy + 60), AMBER)

    elif kind in ("chat1", "chat2"):
        _bar(im, y0, "DU Confession", "অ্যাডমিন · অ্যাক্টিভ")
        _bubble(im, y0 + 110, "ভাই, প্লিজ বলেন পোস্টকারী কে।", side="r", col=BLUE)
        _bubble(im, y0 + 350, "আমরা বেনামি পরিচয় রক্ষা করি। ধন্যবাদ।", side="l")
        if kind == "chat2":
            _bubble(im, y0 + 560, "চুতমারানি, আমার জীবন নষ্ট হচ্ছে!", side="r", col=BLUE)
            _bubble(im, y0 + 720, "ভাই, গালি দিয়ে লাভ নেই। তবে একটা তথ্য দিচ্ছি।",
                    side="l")
            d = ImageDraw.Draw(im)
            d.rounded_rectangle([108, y0 + 940, 972, y0 + 1320], 20,
                                fill=(16, 20, 26, 255), outline=AMBER + (230,), width=3)
            _txt(im, "পোস্ট হয়েছে ক্যাম্পাসের ওয়াইফাই থেকে", 30, (146, y0 + 976),
                 (198, 208, 222))
            _txt(im, "রাউটার", 26, (146, y0 + 1046), (150, 160, 178))
            _txt(im, "TSC_Canteen_3", 62, (146, y0 + 1090), AMBER)
            _txt(im, "টেবিল ৩-এর রাউটার", 30, (146, y0 + 1200), (206, 196, 176))
            # রাউটার আইকন
            d.rounded_rectangle([772, y0 + 1056, 936, y0 + 1150], 16, fill=(40, 46, 40, 255))
            for k in range(3):
                d.arc([792 + k * 14, y0 + 1066 + k * 12, 916 - k * 14, y0 + 1150],
                      200, 340, fill=(126, 214, 160, 255), width=5)
        else:
            d = ImageDraw.Draw(im)
            for k in range(3):
                d.ellipse([130 + k * 34, y0 + 596, 158 + k * 34, y0 + 624],
                          fill=(96, 108, 128, 255))

    elif kind in ("call_sadiya", "call_arif"):
        who = "সাদিয়া" if kind == "call_sadiya" else "আরিফ"
        col = PINK if kind == "call_sadiya" else BLUE
        d = ImageDraw.Draw(im)
        for i in range(900):
            a = int(16 + 10 * math.sin(i / 900 * math.pi))
            d.line([(72, y0 + i * 1.9), (1008, y0 + i * 1.9)], fill=(10, 12, 18, 255))
        d.ellipse([330, y0 + 210, 750, y0 + 630], fill=tuple(int(c * 0.55) for c in col) + (255,))
        d.ellipse([348, y0 + 228, 732, y0 + 612], fill=col + (255,))
        _txt(im, "স"[0], 150, (540, y0 + 330), (20, 22, 28), anchor="mt")
        _txt(im, who, 86, (540, y0 + 690), CREAM, anchor="mt")
        _txt(im, "ইনকামিং কল…" if kind == "call_sadiya" else "কল করছে…", 36,
             (540, y0 + 822), ((196, 206, 220) if kind == "call_sadiya" else (240, 200, 120)),
             anchor="mt")
        _heart(d, 540, y0 + 936, 24, col + (255,))
        if kind == "call_sadiya":
            d.ellipse([180, y0 + 1120, 380, y0 + 1320], fill=(74, 190, 112, 255))
            d.ellipse([700, y0 + 1120, 900, y0 + 1320], fill=(198, 62, 56, 255))
            _txt(im, "ধরি", 28, (280, y0 + 1200), (12, 30, 18), anchor="mt")
            _txt(im, "কাটি", 28, (800, y0 + 1200), (250, 240, 236), anchor="mt")
        else:
            d.ellipse([400, y0 + 1150, 680, y0 + 1380], fill=(198, 62, 56, 255))
            _txt(im, "কাটি", 30, (540, y0 + 1250), (250, 240, 236), anchor="mt")

    return im


def _bar(im, y0, title, sub):
    d = ImageDraw.Draw(im)
    d.rectangle([88, y0 - 18, 992, y0 + 74], fill=(17, 21, 28, 255))
    _txt(im, title, 40, (124, y0 + 2), CREAM)
    _txt(im, sub, 24, (130, y0 + 46), (152, 164, 184))
    d.line([(88, y0 + 76), (992, y0 + 76)], fill=(38, 44, 56, 255), width=2)


def _bubble(im, y, text, side="l", col=None):
    d = ImageDraw.Draw(im)
    lines = []
    cur = ""
    for w_ in text.split():
        if len((cur + " " + w_).strip()) * 26 > 620:
            lines.append(cur)
            cur = w_
        else:
            cur = (cur + " " + w_).strip()
    if cur:
        lines.append(cur)
    hgt = 34 + len(lines) * 46
    if side == "r":
        x1, x0 = 950, 300
        fill = (32, 60, 96, 255) if col else (26, 32, 42, 255)
    else:
        x0, x1 = 130, 780
        fill = (26, 30, 38, 255)
    d.rounded_rectangle([x0, y, x1, y + hgt], 22, fill=fill)
    yy = y + 18
    for ln in lines:
        _txt(im, ln, 32, (x0 + 26, yy), (236, 240, 246))
        yy += 46


# ---------------------------------------------------------------- টেবিল-টপ
def table_top(t=0.0):
    im = Image.new("RGBA", (W, H), (74, 58, 40, 255))
    d = ImageDraw.Draw(im)
    for i in range(26):
        yy = i * 80
        k = 12 * math.sin(i * 1.7) + 6 * math.sin(i * 0.7)
        d.rectangle([0, yy, W, yy + 74],
                    fill=(int(86 + k), int(64 + k * 0.7), int(44 + k * 0.5), 255))
        d.line([(0, yy + 76), (W, yy + 76)], fill=(52, 38, 26, 255), width=3)
    # কাঠের দানা/স্ক্র্যাচ
    rnd = np.random.default_rng(11)
    for i in range(220):
        x0 = rnd.uniform(0, W)
        y0 = rnd.uniform(0, H)
        ln = rnd.uniform(30, 220)
        d.line([(x0, y0), (x0 + ln, y0 + rnd.uniform(-6, 6))],
               fill=(int(60 + rnd.uniform(-12, 18)), 46, 32, int(rnd.uniform(40, 110))),
               width=int(rnd.uniform(1, 3)))
    # টেবিলের প্রান্ত (গাঢ়)
    d.rectangle([0, 0, W, 40], fill=(48, 38, 26, 255))
    d.rectangle([0, H - 60, W, H], fill=(48, 38, 26, 255))

    # ৪টা ফোন উপুড় — চার কোণে, মাঝে প্লেট
    spots = [(246, 470, -0.13), (836, 470, 0.12), (246, 1440, 0.10), (836, 1440, -0.11)]
    for i, (cx, cy, ang) in enumerate(spots):
        lay = Image.new("RGBA", (366, 672), (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        dl.rounded_rectangle([10, 10, 356, 662], 38, fill=(22, 24, 30, 255),
                             outline=(70, 76, 88, 255), width=4)
        dl.rounded_rectangle([26, 26, 340, 646], 30, fill=(31, 34, 41, 255))
        # ক্যামেরা আইল্যান্ড
        dl.rounded_rectangle([76, 58, 290, 178], 26, fill=(41, 45, 53, 255))
        for k in range(2):
            dl.ellipse([101 + k * 90, 84, 165 + k * 90, 150], fill=(15, 17, 21, 255))
            dl.ellipse([111 + k * 90, 94, 155 + k * 90, 140], fill=(56, 68, 88, 255))
            dl.ellipse([119 + k * 90, 102, 131 + k * 90, 114], fill=(150, 180, 220, 255))
        lay = lay.rotate(math.degrees(ang), resample=Image.BICUBIC, expand=False)
        sh = Image.new("RGBA", lay.size, (0, 0, 0, 0))
        sh.paste((0, 0, 0, 130), (0, 0), lay.split()[-1])
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)), (cx - 183 + 16, cy - 336 + 22))
        im.alpha_composite(lay, (cx - 183, cy - 336))

    # সিঙ্গারার প্লেট (মাঝে, বড়)
    d.ellipse([286, 776, 794, 1120], fill=(24, 20, 16, 90))          # ছায়া
    d.ellipse([294, 762, 786, 1102], fill=(230, 226, 214, 255))
    d.ellipse([314, 780, 766, 1086], fill=(203, 199, 186, 255))
    d.ellipse([314, 780, 766, 1086], outline=(236, 232, 220, 255), width=3)
    for px, py, sc, c1, c2 in [(452, 950, 1.0, (206, 154, 82), (186, 136, 68)),
                               (560, 966, 1.0, (198, 146, 76), (176, 126, 60))]:
        d.polygon([(px - 78 * sc, py + 26), (px + 10 * sc, py - 62 * sc),
                   (px + 52 * sc, py - 20 * sc), (px - 34 * sc, py + 44 * sc)], fill=c1)
        d.polygon([(px - 60 * sc, py + 16), (px + 6 * sc, py - 48 * sc),
                   (px + 30 * sc, py - 24 * sc), (px - 32 * sc, py + 22 * sc)], fill=c2)
    # ঝুরি
    rnd2 = np.random.default_rng(23)
    for i in range(34):
        x, y = rnd2.uniform(300, 780), rnd2.uniform(770, 1120)
        rr = rnd2.uniform(2.5, 6)
        d.ellipse([x, y, x + rr, y + rr], fill=(214, 186, 132, 190))
    im = art.paint(im, 0.06, 5)
    im = sk.vignette(im.convert("RGB"), 0.42).convert("RGBA")
    return im


# ---------------------------------------------------------------- ল্যাপটপ
def laptop(state=1):
    im = Image.new("RGBA", (W, H), (12, 13, 16, 255))
    d = ImageDraw.Draw(im)
    # ঘরের হালকা আলো দেয়ালে
    for i in range(300):
        a = int(30 * (1 - i / 300))
        d.line([(0, H - 700 + i), (W, H - 700 + i)], fill=(40, 34, 26, a))
    # কিবোর্ড বেস
    d.polygon([(60, 1560), (1020, 1560), (1080, 1920), (0, 1920)], fill=(30, 32, 38, 255))
    for r in range(5):
        for c in range(14):
            x = 60 + c * 70 + r * 4
            y = 1600 + r * 58
            d.rounded_rectangle([x, y, x + 56, y + 38], 6, fill=(44, 46, 54, 255))
    d.polygon([(300, 1560), (780, 1560), (880, 1920), (200, 1920)], fill=(38, 40, 48, 255))
    # স্ক্রিন
    d.rounded_rectangle([96, 420, 984, 1560], 16, fill=(20, 22, 26, 255),
                        outline=(64, 70, 82, 255), width=5)
    d.rectangle([118, 442, 962, 1538], fill=(11, 14, 20, 255))
    # ভেতরের চ্যাট
    d.rectangle([118, 442, 962, 520], fill=(24, 32, 46, 255))
    _txt(im, "DU Confession · অ্যাডমিন", 30, (146, 462), CREAM)
    _bubble(im, 556, "ভাই, প্লিজ বলেন পোস্টকারী কে।", side="r", col=BLUE)
    _bubble(im, 800, "আমরা বেনামি পরিচয় রক্ষা করি। ধন্যবাদ।", side="l")
    if state >= 2:
        _bubble(im, 1080, "চুতমারানি, আমার জীবন নষ্ট হচ্ছে!", side="r", col=BLUE)
        _bubble(im, 1290, "ভাই, গালি দিয়ে লাভ নেই। তবে একটা তথ্য দিচ্ছি।", side="l")
    im = sk.vignette(im.convert("RGB"), 0.4).convert("RGBA")
    # স্ক্রিনের আভা
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).rectangle([118, 442, 962, 1538], fill=(120, 170, 255, 40))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(26)))
    return im


# ---------------------------------------------------------------- ব্যাগ (টেবিলের নিচে)
def bag(t=0.0):
    """টেবিলের নিচে রাখা ক্যানভাস টোট-ব্যাগ, ভেতরে বেজে চলা ফোন।"""
    im = Image.new("RGBA", (W, H), (7, 7, 9, 255))
    d = ImageDraw.Draw(im)

    # মেঝে: মেঝের পাথর/টাইল, তারের মতো হালকা লাইন
    for i in range(60):
        d.line([(0, 1180 + i * 13), (W, 1180 + i * 13)], fill=(17, 16, 15, 255), width=1)
    for i in range(9):
        d.line([(i * 140, 1180), (i * 140 - 120, H)], fill=(15, 14, 13, 255), width=2)

    # ব্যাগের ছায়া
    d.ellipse([120, 1420, 960, 1720], fill=(0, 0, 0, 140))

    # ---- ব্যাগের বডি (নরম ক্যানভাস, সামান্য বাঁকা)
    body = [(168, 660), (912, 660), (952, 1510), (880, 1600), (200, 1600), (128, 1510)]
    d.polygon(body, fill=(38, 33, 28, 255))
    d.polygon([(p[0] * 0.985 + 540 * 0.015, p[1]) for p in body], fill=(43, 38, 32, 255))
    # ক্যানভাসের বুনন
    rnd = np.random.default_rng(7)
    for i in range(1400):
        x, y = rnd.uniform(150, 940), rnd.uniform(670, 1590)
        d.point((x, y), fill=(int(58 + rnd.uniform(-10, 10)), int(51 + rnd.uniform(-8, 8)),
                              int(43 + rnd.uniform(-6, 6)), 255))
    # সেলাই (সিম)
    for yy in (700, 1560):
        for x in range(180, 900, 16):
            d.line([(x, yy), (x + 9, yy)], fill=(96, 84, 68, 255), width=3)
    # বাঁ পাশের পকেট
    d.polygon([(206, 980), (372, 968), (386, 1330), (214, 1342)], fill=(31, 27, 23, 255))
    d.line([(206, 980), (372, 968)], fill=(74, 64, 52, 255), width=4)
    d.line([(386, 1330), (214, 1342)], fill=(24, 21, 18, 255), width=3)
    # হাতলের ফিতা (কাঁধ/হাতের স্ট্র্যাপ)
    d.arc([300, 380, 700, 780], 200, 340, fill=(60, 52, 44, 255), width=26)
    d.arc([300, 380, 700, 780], 200, 340, fill=(38, 33, 28, 255), width=10)
    # ব্যাগের মুখ খোলা: ভেতরের গাঢ় ফাঁক
    d.rounded_rectangle([322, 604, 758, 830], 70, fill=(26, 23, 20, 255))
    d.ellipse([336, 598, 744, 800], fill=(9, 9, 10, 255))

    # ---- ভেতরে শোয়া ফোন
    fx0, fy0, fx1, fy1 = 400, 800, 680, 1076
    d.rounded_rectangle([fx0 - 10, fy0 - 10, fx1 + 10, fy1 + 10], 34, fill=(12, 13, 17, 255),
                        outline=(84, 96, 116, 255), width=4)
    d.rounded_rectangle([fx0, fy0, fx1, fy1], 26, fill=(10, 16, 28, 255))
    # স্ক্রিনের আলোয় কলিং UI
    d.ellipse([474, 822, 604, 952], fill=tuple(int(c * 0.6) for c in BLUE) + (255,))
    d.ellipse([486, 834, 592, 940], fill=BLUE + (255,))
    _txt(im, "আ", 70, (540, 856), (14, 18, 26), anchor="mt")
    _txt(im, "আরিফ", 40, (540, 962), CREAM, anchor="mt")
    _txt(im, "কল করছে…", 23, (540, 1008), (238, 200, 122), anchor="mt")
    _heart(d, 540, 1056, 13, (255, 255, 255, 235))
    # কাঁধে/ব্যাগের গায়ে পড়া আলো
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([340, 740, 760, 1160], fill=(110, 165, 240, 72))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(46)))
    # ব্যাগের কিনারা-রিম লাইট
    rim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rim)
    rd.line([(176, 700), (140, 1500)], fill=(110, 148, 205, 150), width=9)
    rd.line([(904, 700), (944, 1500)], fill=(110, 148, 205, 120), width=8)
    rd.line([(196, 1592), (884, 1592)], fill=(96, 128, 176, 70), width=7)
    rd.arc([300, 380, 700, 780], 200, 340, fill=(120, 158, 215, 120), width=7)
    im = Image.alpha_composite(im, rim.filter(ImageFilter.GaussianBlur(9)))
    im = art.glow(im, 540, 930, 340, (140, 190, 250), 0.20, 1.9)
    im = sk.vignette(im.convert("RGB"), 0.58).convert("RGBA")
    return im.filter(ImageFilter.GaussianBlur(0.35))


if __name__ == "__main__":
    out = os.path.join(HERE, "build", "conf2-screens.png")
    kinds = ["gallery", "fakeids", "chat1", "chat2", "call_sadiya", "call_arif"]
    sheet = Image.new("RGB", (300 * 4, 534 * 3), (6, 6, 8))
    for i, k in enumerate(kinds):
        im = screen(k).convert("RGB").resize((300, 534), Image.LANCZOS)
        sheet.paste(im, ((i % 4) * 300, (i // 4) * 534))
    for i, im in enumerate((table_top(), bag(), laptop(2))):
        sheet.paste(im.convert("RGB").resize((300, 534), Image.LANCZOS),
                    (i * 300, 534 * 2))
    sheet.save(out)
    print(out)
