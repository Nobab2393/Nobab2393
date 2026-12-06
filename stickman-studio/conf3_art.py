"""পার্ট ৩-এর নতুন ভিজ্যুয়াল: রাতের ছাদ, দুটো বাজন্তা ফোন, ভয়েস-চেঞ্জার স্ক্রিন,
মামার বিল-পোস্ট। কোনো ইমোজি নেই — সব আঁকা শেপ, বাংলা লেখা sk.B() দিয়ে।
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
from conf2_art import _heart, _txt, phone_body  # noqa: E402

W, H = sk.W, sk.H
CREAM = (246, 240, 232)
BLUE = (78, 158, 255)
PINK = (232, 74, 128)
AMBER = (242, 163, 60)
RED = (198, 48, 42)


# ---------------------------------------------------------------- রাতের ছাদ
def roof_night():
    """2D সিনেমাটিক প্লেট: হলের ছাদ, রাত, ট্যাংক, রেলিং, দূরে ক্যাম্পাসের আলো।"""
    im = Image.new("RGBA", (W, H), (6, 9, 16, 255))
    d = ImageDraw.Draw(im)

    # আকাশ: নিচে কমলা-ধূসর আভা, উপরে গাঢ় নীল
    for i in range(1150):
        u = i / 1150
        r = int(9 + 52 * u ** 2.2)
        g = int(12 + 40 * u ** 2.0)
        b = int(26 + 34 * u ** 1.6)
        d.line([(0, i), (W, i)], fill=(r, g, b, 255))

    # তারা
    rnd = np.random.default_rng(31)
    for _ in range(220):
        x, y = rnd.uniform(0, W), rnd.uniform(0, 780)
        s = rnd.uniform(1.0, 2.6)
        a = int(rnd.uniform(60, 190) * (1 - y / 900))
        d.ellipse([x, y, x + s, y + s], fill=(230, 235, 255, max(20, a)))

    # চাঁদ + আভা
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).ellipse([690, 90, 1010, 410], fill=(255, 240, 205, 60))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(70)))
    d = ImageDraw.Draw(im)
    d.ellipse([786, 140, 930, 284], fill=(248, 242, 222, 255))
    d.ellipse([820, 150, 946, 272], fill=(9, 12, 20, 255))     # কাস্তে-চাঁদ

    # দূরের শহর: Buildings + জানালার আলো
    base_y = 1000
    x = -40
    blds = []
    while x < W + 60:
        bw = rnd.uniform(100, 240)
        bh = rnd.uniform(210, 430)
        blds.append((x, base_y - bh, x + bw, base_y))
        x += bw + rnd.uniform(6, 26)
    for (x0, y0, x1, y1) in blds:
        d.rectangle([x0, y0, x1, y1], fill=(12, 16, 26, 255))
    for (x0, y0, x1, y1) in blds:
        for wy in np.arange(y0 + 14, y1 - 14, 26):
            for wx in np.arange(x0 + 10, x1 - 12, 24):
                if rnd.random() < 0.42:
                    c = (250, 214, 150) if rnd.random() < 0.75 else (190, 220, 250)
                    d.rectangle([wx, wy, wx + 10, wy + 13], fill=c)
    # শহরের কুয়াশা
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).rectangle([0, 880, W, 1010], fill=(64, 54, 46, 120))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(40)))

    d = ImageDraw.Draw(im)
    # ছাদের মেঝে
    d.rectangle([0, 980, W, H], fill=(30, 28, 27, 255))
    for i in range(26):          # টাইল লাইন
        y = 990 + i * 38
        d.line([(0, y), (W, y)], fill=(24, 22, 21, 255), width=3)
    for i in range(9):
        x0 = i * 150
        d.line([(x0, 980), (x0 - 200, H)], fill=(24, 22, 21, 255), width=3)
    # মেঝেতে চাঁদের আলো
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).polygon([(600, 990), (1010, 990), (1080, 1400), (420, 1400)],
                               fill=(120, 130, 170, 40))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(50)))

    d = ImageDraw.Draw(im)
    # রেলিং
    for x0 in range(-20, W + 40, 54):
        d.rectangle([x0, 762, x0 + 11, 990], fill=(74, 76, 84, 255))
    d.rectangle([0, 754, W, 776], fill=(88, 90, 99, 255))
    d.rectangle([0, 846, W, 862], fill=(70, 72, 80, 255))
    # রেলিংয়ে চাঁদের আলো
    for x0 in range(-20, W + 40, 54):
        d.rectangle([x0, 762, x0 + 3, 990], fill=(168, 172, 185, 120))

    # পানির ট্যাংক (ডানে, সিলুয়েট)
    d.rectangle([760, 380, 1060, 700], fill=(16, 18, 22, 255))
    d.rectangle([760, 380, 1060, 398], fill=(30, 33, 40, 255))
    d.polygon([(742, 380), (1078, 380), (1010, 320), (810, 320)], fill=(20, 22, 27, 255))
    for lx in (800, 1000):
        d.rectangle([lx, 700, lx + 16, 760], fill=(22, 24, 29, 255))
    # ট্যাংকের গায়ে চাঁদের রিম
    d.line([(760, 380), (760, 700)], fill=(150, 160, 180, 90), width=6)

    # সামনে ঝুলে থাকা টার্নিং (বাঁ দিকে)
    d.rectangle([92, 0, 108, 300], fill=(14, 14, 16, 255))
    d.rectangle([180, 0, 196, 240], fill=(14, 14, 16, 255))
    d.rectangle([108, 290, 180, 300], fill=(14, 14, 16, 255))

    im = sk.vignette(im.convert("RGB"), 0.46).convert("RGBA")
    return im


# ---------------------------------------------------------------- দুটো ফোন
def two_phones():
    """হুক: টেবিলে পাশাপাশি দুটো ফোন বাজছে — বাঁয়ে «সাদিয়া», ডানে «আরিফ»।"""
    im = Image.new("RGBA", (W, H), (26, 22, 18, 255))
    d = ImageDraw.Draw(im)
    rnd = np.random.default_rng(5)
    for i in range(26):
        yy = i * 80
        k = 10 * math.sin(i * 1.6)
        d.rectangle([0, yy, W, yy + 74], fill=(int(46 + k), int(36 + k * 0.8), int(27 + k * 0.6), 255))
        d.line([(0, yy + 76), (W, yy + 76)], fill=(26, 20, 15, 255), width=3)

    for i, (cx, who, col, kind) in enumerate([(318, "সাদিয়া", PINK, "call_sadiya"),
                                              (762, "আরিফ", BLUE, "call_arif")]):
        lay = Image.new("RGBA", (470, 830), (0, 0, 0, 0))
        ld = ImageDraw.Draw(lay)
        ld.rounded_rectangle([8, 8, 462, 822], 44, fill=(16, 18, 24, 255),
                             outline=(88, 96, 112, 255), width=5)
        ld.rounded_rectangle([26, 26, 444, 804], 34, fill=(10, 13, 20, 255))
        # স্ক্রিনের আভা
        for yy in range(40, 790, 3):
            a = int(10 + 8 * math.sin(yy / 90))
            ld.line([(28, yy), (442, yy)], fill=(col[0] // 6, col[1] // 6, col[2] // 6, a))
        ld.ellipse([160, 150, 310, 300], fill=tuple(int(c * 0.55) for c in col) + (255,))
        ld.ellipse([170, 160, 300, 290], fill=col + (255,))
        _txt(lay, who[0], 84, (235, 176), (16, 18, 26), anchor="mt")
        _txt(lay, who, 52, (235, 336), CREAM, anchor="mt")
        _txt(lay, "ইনকামিং কল…" if i == 0 else "কল করছে…", 28, (235, 410),
             (200, 208, 224) if i == 0 else (240, 200, 120), anchor="mt")
        _heart(ld, 235, 470, 15, col + (255,))
        if i == 0:
            ld.ellipse([86, 590, 200, 704], fill=(74, 190, 112, 255))
            ld.ellipse([270, 590, 384, 704], fill=(198, 62, 56, 255))
        else:
            ld.ellipse([178, 600, 292, 714], fill=(198, 62, 56, 255))
        lay = lay.rotate(-4 + i * 8, resample=Image.BICUBIC, expand=False)
        sh = Image.new("RGBA", lay.size, (0, 0, 0, 0))
        sh.paste((0, 0, 0, 130), (0, 0), lay.split()[-1])
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)), (cx - 235 + 14, 480 + 24))
        im.alpha_composite(lay, (cx - 235, 480))

    # দুই ফোনের আলো টেবিলে
    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(gl)
    gd.ellipse([90, 420, 600, 1400], fill=(190, 90, 130, 46))
    gd.ellipse([500, 420, 1010, 1400], fill=(90, 140, 220, 46))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(80)))
    im = sk.vignette(im.convert("RGB"), 0.42).convert("RGBA")
    return im


# ---------------------------------------------------------------- ভয়েস চেঞ্জার
def voiceapp():
    im = Image.new("RGBA", (W, H), (9, 10, 14, 255))
    phone_body(im, top=150, bot=1800)
    d = ImageDraw.Draw(im)
    d.rectangle([88, 236, 992, 386], fill=(20, 26, 38, 255))
    _txt(im, "ভয়েস চেঞ্জার", 44, (126, 252), CREAM)
    _txt(im, "প্রিসেট · ৯টা", 24, (130, 312), (150, 162, 182))

    # ওয়েভফর্ম
    rnd = np.random.default_rng(17)
    d.rounded_rectangle([104, 410, 976, 700], 20, fill=(13, 17, 24, 255),
                        outline=(40, 48, 64, 255), width=3)
    for i in range(72):
        x = 130 + i * 11.7
        amp = (0.25 + 0.75 * abs(math.sin(i * 0.31)) * rnd.uniform(0.5, 1.0)) * 150
        d.rounded_rectangle([x, 545 - amp / 2, x + 6, 545 + amp / 2], 3,
                            fill=(96, 200, 255, 230) if i % 3 else (232, 74, 128, 230))
    _txt(im, "শুনুন", 26, (130, 722), (150, 162, 182))

    # প্রিসেট লিস্ট
    names = [("সাদিয়া", "মিষ্টি · ভাঙা গলা", True),
             ("শান্তা আপু", "জুনিয়র · গম্ভীর", False),
             ("মেঘলা", "খুকি কণ্ঠ", False),
             ("গায়ক ভাই", "বেস · ভারী", False)]
    for i, (nm, sub, hi) in enumerate(names):
        yy = 772 + i * 160
        d.rounded_rectangle([108, yy, 972, yy + 140], 18,
                            fill=(24, 32, 46, 255) if hi else (17, 21, 28, 255),
                            outline=PINK + (240,) if hi else (38, 44, 56, 255),
                            width=4 if hi else 2)
        d.ellipse([138, yy + 28, 222, yy + 112], fill=(52, 60, 76, 255))
        _txt(im, nm[0], 36, (180, yy + 42), (206, 214, 230))
        _txt(im, nm, 36, (240, yy + 34), CREAM)
        _txt(im, sub, 25, (240, yy + 84), (164, 174, 194))
        if hi:
            _txt(im, "চালু", 24, (872, yy + 52), PINK)

    # বড় বাটন
    d.rounded_rectangle([108, 1440, 972, 1560], 26, fill=(198, 48, 42, 255))
    _txt(im, "গলা বদলান", 44, (540, 1468), (255, 246, 240), anchor="mt")

    gl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(gl).rectangle([104, 410, 976, 700], fill=(80, 170, 255, 46))
    im = Image.alpha_composite(im, gl.filter(ImageFilter.GaussianBlur(26)))
    im = sk.vignette(im.convert("RGB"), 0.4).convert("RGBA")
    return im


# ---------------------------------------------------------------- মামার বিল-পোস্ট
def post_card():
    im = Image.new("RGBA", (W, H), (8, 9, 12, 255))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([70, 380, 1010, 1420], 26, fill=(22, 26, 34, 255),
                        outline=(52, 60, 74, 255), width=3)
    d.ellipse([104, 416, 196, 508], fill=(214, 160, 92, 255))
    _txt(im, "ক্যান্টিনের মামা", 40, (216, 424), CREAM)
    _txt(im, "৪ মিনিট আগে · পাবলিক", 24, (218, 476), (150, 162, 182))
    d.line([(104, 540), (976, 540)], fill=(48, 56, 70, 255), width=2)
    body = "ভাই, ৩ নম্বর টেবিলের ৪,২৫০ টাকা বাকি। প্রেম পরে, আগে বিল।"
    import confession_film as CF
    CF.text_block(im, body, 52, (120, 600), 830, (246, 240, 232))
    # বিলের হিসাব
    rows = [("৩ মাসের চা", "২,১০০"), ("সিঙ্গারা × ৩৮", "১,৫২০"),
            ("ডিম-পরোটা", "৪৩০"), ("বাকি", "২০০")]
    y = 900
    d.rounded_rectangle([120, y - 20, 960, y + 380], 18, fill=(14, 18, 24, 255),
                        outline=(58, 66, 80, 255), width=2)
    for nm, val in rows:
        _txt(im, nm, 32, (150, y), (200, 208, 224))
        img = sk.B().image(val, 32, (200, 208, 224, 255))
        im.alpha_composite(img, (900 - img.width, y))
        y += 78
    _txt(im, "মোট", 38, (150, y + 6), CREAM)
    tot = sk.B().image("৪,২৫০ টাকা", 46, (232, 74, 64, 255))
    im.alpha_composite(tot, (900 - tot.width, y))
    # রিঅ্যাকশন
    _txt(im, "১.৮K Reactions    ৯২ Comments", 30, (120, 1330), (176, 186, 204))
    im = sk.vignette(im.convert("RGB"), 0.4).convert("RGBA")
    return im


# ---------------------------------------------------------------- মিম-স্টাইল রেড সার্কেল
def meme_circle(im, cx, cy, r, label=None, u=1.0):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    a = int(255 * min(1.0, u * 1.6))
    for k in range(3):
        rr = r * (1.0 + 0.012 * k)
        d.ellipse([cx - rr, cy - rr * 0.78, cx + rr, cy + rr * 0.78],
                  outline=(232, 48, 40, a), width=12 - k * 2)
    if label:
        img = sk.B().image(label, 44, (255, 240, 236, a))
        pad = 18
        d.rounded_rectangle([int(cx - img.width / 2 - pad), int(cy - r * 0.9 - 84),
                             int(cx + img.width / 2 + pad), int(cy - r * 0.9 - 12)], 12,
                            fill=(198, 48, 42, int(240 * min(1.0, u * 1.6))))
        lay.alpha_composite(img, (int(cx - img.width / 2), int(cy - r * 0.9 - 70)))
    return Image.alpha_composite(im.convert("RGBA"), lay)


if __name__ == "__main__":
    out = os.path.join(HERE, "build", "conf3-screens.png")
    tiles = [two_phones(), voiceapp(), roof_night(), post_card()]
    sheet = Image.new("RGB", (300 * 4, 534), (6, 6, 8))
    for i, im in enumerate(tiles):
        sheet.paste(im.convert("RGB").resize((300, 534), Image.LANCZOS), (i * 300, 0))
    sheet.save(out)
    print(out)
