"""bk_film.py — "চয়েস স্টোরি: মরা বাবার বিকাশ" · ৪৫.০ s · 1080×1920

    python3 bk_film.py          # → build/bkash-story.mp4
    python3 bk_film.py qa
    python3 bk_film.py thumb    # → build/bkash-thumb.png (প্রথম ফ্রেম)
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

import bntext as B
import cel
from dd_film import BUILD, clamp, ff, vignette
from rz2_film import EN, cam, en

FPS, SR = 24, 48000
W, H = 1080, 1920
DUR = 45.0
NFR = int(DUR * FPS)
INK = (20, 18, 22)
PINK = (226, 19, 110)
GREEN = (34, 160, 96)
GOLD = (255, 206, 64)
DRED = (255, 78, 62)
WAV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "doomsday", "w")

cel.CHAR.update({
    "nisha": dict(skin=(224, 176, 142), hair=(38, 30, 34), shirt=(46, 96, 92),
                  pant=(58, 56, 66), shoe=(44, 40, 46), style="long", scarf=(198, 84, 96)),
    "ma": dict(skin=(208, 164, 132), hair=(74, 66, 62), shirt=(186, 120, 88),
               pant=(150, 100, 78), shoe=(70, 60, 56), style="bun", scarf=(206, 104, 96)),
})


def load(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def span(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    return (idx[0] / SR, idx[-1] / SR) if len(idx) else (0.0, 0.0)


VO = [("b1", 0.30), ("b2", 9.00), ("b3", 15.40), ("b4", 25.00), ("b5", 34.00)]
AUD = {c: load(os.path.join(WAV, c + ".wav")) for c, _ in VO}
VEND = {c: at + span(AUD[c])[1] for c, at in VO}

SHOTS = [(0.00, "sms"), (6.50, "ma"), (11.50, "unlock"), (17.00, "notif"),
         (24.50, "diary"), (31.00, "photo"), (37.50, "choice"), (42.50, "loop")]
LOOP = 42.50


ENV = {c: np.convolve(np.abs(AUD[c]), np.ones(480) / 480, mode="same") for c, _ in VO}
VMAP = dict(VO)


def env(t, c, gain=13.0):
    """নির্দিষ্ট VO-র ওই মুহূর্তের জোর (০..১) — ঠোঁট সিঙ্কের জন্য।"""
    i = int((t - VMAP[c]) * SR)
    if 0 <= i < len(ENV[c]):
        return float(min(1.0, ENV[c][i] * gain))
    return 0.0


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-6:
            cur = s
    return cur[1]


# ------------------------------------------------------------------ ঘর
_PL = {}


def plate(fn):
    if fn.__name__ not in _PL:
        _PL[fn.__name__] = fn().convert("RGB")
    return _PL[fn.__name__].copy().convert("RGBA")


FLOOR_Y = 1560


def _glow_add(im, cx, cy, r, col, a, squash=1.0):
    """নরম আলোর পুল যোগ করে (screen blend)।"""
    g = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(g).ellipse([cx - r, cy - r * squash, cx + r, cy + r * squash], fill=col)
    g = g.filter(ImageFilter.GaussianBlur(max(6, r * 0.42)))
    g = Image.eval(g, lambda v: int(v * a))
    return ImageChops.screen(im.convert("RGB"), g)


def bg_room():
    """মিরপুরের বাসা, রাত — জানালা, খাট, টেবিল, প্রদীপ, মেঝের পার্সপেক্টিভ।"""
    im = Image.new("RGB", (W, H), (13, 12, 16))
    d = ImageDraw.Draw(im)
    rng = np.random.default_rng(11)
    # ---- দেয়াল
    for y in range(0, FLOOR_Y, 6):
        k = y / FLOOR_Y
        d.rectangle([0, y, W, y + 6], fill=(int(17 + 7 * k), int(16 + 6 * k), int(21 + 8 * k)))
    for _ in range(120):                      # প্লাস্টারের হালকা দাগ
        x, y = rng.uniform(0, W), rng.uniform(90, FLOOR_Y - 80)
        w2, h2 = rng.uniform(24, 120), rng.uniform(5, 16)
        c = rng.uniform(-5, 7)
        d.rectangle([x, y, x + w2, y + h2], fill=(int(19 + c), int(18 + c), int(23 + c)))
    d.rectangle([0, FLOOR_Y - 30, W, FLOOR_Y], fill=(32, 28, 30), outline=INK, width=5)
    # ---- মেঝে (পার্সপেক্টিভ)
    d.rectangle([0, FLOOR_Y, W, H], fill=(27, 23, 26))
    for k in range(-8, 9):
        xb = 540 + k * 138
        d.line([(xb, H), (540 + (xb - 540) * 0.26, FLOOR_Y)], fill=(21, 18, 21), width=3)
    yy, stepy = FLOOR_Y + 18, 22.0
    while yy < H:
        d.line([(0, yy), (W, yy)], fill=(21, 18, 21), width=2)
        yy += stepy
        stepy *= 1.34
    # ---- জানালা (ডান-উপর)
    wx0, wy0, wx1, wy1 = 604, 268, 1012, 858
    d.rectangle([wx0 - 18, wy0 - 18, wx1 + 18, wy1 + 18], fill=(36, 31, 33), outline=INK, width=8)
    d.rectangle([wx0, wy0, wx1, wy1], fill=(24, 34, 52))
    for _ in range(30):                       # পাশের বাড়ির জানালা
        x, y = rng.uniform(wx0 + 8, wx1 - 34), rng.uniform(wy0 + 8, wy1 - 40)
        w2, h2 = rng.uniform(11, 26), rng.uniform(13, 28)
        c = rng.choice([(210, 172, 96), (236, 196, 118), (128, 120, 104)])
        d.rectangle([x, y, x + w2, y + h2], fill=tuple(int(v) for v in c))
    d.rectangle([wx0, wy0, wx1, wy1 + 6], outline=INK, width=8)
    d.line([(wx0 + 136, wy0), (wx0 + 136, wy1)], fill=INK, width=7)   # গ্রিল
    d.line([(wx0 + 272, wy0), (wx0 + 272, wy1)], fill=INK, width=7)
    d.line([(wx0, wy0 + 300), (wx1, wy0 + 300)], fill=INK, width=7)
    d.line([(wx0 + 20, wy0 + 8), (wx0 + 90, wy1 - 10)], fill=(60, 78, 104), width=3)  # কাচের ঝিলিক
    # ---- পর্দা
    d.polygon([(1030, 250), (1080, 262), (1080, 900), (1030, 880)], fill=(58, 34, 38), outline=INK)
    d.line([(1052, 262), (1052, 888)], fill=(44, 26, 30), width=6)
    # ---- খাট (বাঁয়ে)
    d.rounded_rectangle([8, 1176, 486, 1560], radius=16, fill=(62, 50, 46), outline=INK, width=9)
    d.rounded_rectangle([8, 1200, 486, 1330], radius=14, fill=(78, 62, 54), outline=INK, width=7)
    d.rounded_rectangle([34, 1222, 236, 1318], radius=18, fill=(126, 112, 96), outline=INK, width=6)
    d.line([(60, 1250), (206, 1240)], fill=(150, 136, 118), width=5)
    d.rounded_rectangle([8, 1330, 486, 1470], radius=10, fill=(96, 52, 58), outline=INK, width=7)
    for k in range(4):                        # কম্বলের ভাঁজ
        d.line([(24, 1352 + k * 30), (470, 1344 + k * 30)], fill=(112, 62, 68), width=6)
    # ---- টেবিল + প্রদীপ (ডানে)
    d.rectangle([604, 1268, 1016, 1308], fill=(74, 54, 42), outline=INK, width=8)
    d.rectangle([632, 1308, 664, 1560], fill=(58, 42, 34), outline=INK, width=6)
    d.rectangle([956, 1308, 988, 1560], fill=(58, 42, 34), outline=INK, width=6)
    d.rectangle([790, 1150, 836, 1270], fill=(122, 92, 58), outline=INK, width=6)  # ল্যাম্প বেস
    d.ellipse([780, 1268, 846, 1300], fill=(96, 70, 46), outline=INK, width=5)
    d.ellipse([792, 1106, 834, 1156], fill=(255, 224, 146), outline=INK, width=5)  # শিখা
    im = _glow_add(im, 813, 1150, 400, (255, 168, 88), 0.34)
    im = _glow_add(im, 813, 1300, 260, (255, 178, 100), 0.18)
    # ---- জানালার ঠান্ডা আলো মেঝেতে
    im = _glow_add(im, 840, 1700, 420, (104, 140, 208), 0.26, squash=0.38)
    im = _glow_add(im, 806, 640, 470, (104, 140, 208), 0.13)
    # ---- কর্নার ভিনিয়েট
    im = im.convert("RGB")
    vg = Image.new("L", (W, H), 0)
    ImageDraw.Draw(vg).ellipse([-120, -90, W + 120, H + 110], fill=255)
    im = Image.composite(im, Image.new("RGB", (W, H), (7, 6, 9)), vg.filter(ImageFilter.GaussianBlur(180)))
    return im


def enl(im, x, y, txt, size, color, sp=0.0, alpha=255):
    """বাঁ-প্রান্ত থেকে en() (en কেন্দ্র-অ্যাঙ্করড)।"""
    f = ImageFont.truetype(EN, size)
    wid = sum(f.getlength(c) for c in txt) + sp * (len(txt) - 1)
    return en(im, (x + wid / 2, y), txt, size, color, sp, alpha)


def enr(im, x, y, txt, size, color, sp=0.0, alpha=255):
    """ডান-প্রান্ত থেকে en()।"""
    f = ImageFont.truetype(EN, size)
    wid = sum(f.getlength(c) for c in txt) + sp * (len(txt) - 1)
    return en(im, (x - wid / 2, y), txt, size, color, sp, alpha)


def enw(txt, size, sp=0):
    """en() যা আঁকে ঠিক তারই প্রস্থ মাপে।"""
    tmp = Image.new("RGBA", (1600, int(size * 2.4) + 20), (0, 0, 0, 0))
    en(tmp, (4, 6), txt, size, (255, 255, 255), sp)
    bb = tmp.split()[3].getbbox()
    return (bb[2] - bb[0]) if bb else 0


def phone(im, x, y, s=1.0, screen=None, glow=0.9, angle=0.0, rim=0.0):
    """ফোনের বডি + স্ক্রিন (screen: RGBA)"""
    w, h = 620 * s, 1240 * s
    lay = Image.new("RGBA", (int(w + 80 * s), int(h + 80 * s)), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([40 * s, 40 * s, 40 * s + w, 40 * s + h], radius=int(56 * s),
                        fill=(16, 16, 20), outline=(60, 60, 70), width=max(4, int(8 * s)))
    sw, sh = w - 44 * s, h - 44 * s
    if screen is not None:
        scr = screen.resize((int(sw), int(sh)), Image.LANCZOS)
        mask = Image.new("L", scr.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, scr.size[0], scr.size[1]],
                                               radius=int(48 * s), fill=255)
        lay.paste(scr, (int(62 * s), int(62 * s)), mask)
        d = ImageDraw.Draw(lay)
    if rim > 0.02:
        d.rounded_rectangle([40 * s, 40 * s, 40 * s + w, 40 * s + h], radius=int(56 * s),
                            outline=(150, 192, 236, int(200 * rim)), width=max(3, int(6 * s)))
    # নচ
    d.rounded_rectangle([40 * s + w / 2 - 70 * s, 66 * s, 40 * s + w / 2 + 70 * s, 100 * s],
                        radius=int(18 * s), fill=(10, 10, 12))
    if angle:
        lay = lay.rotate(angle, expand=True, resample=Image.BICUBIC)
    if glow > 0.02:
        g = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(g).ellipse([x - 380 * s, y - 300 * s, x + 380 * s, y + 520 * s],
                                  fill=(180, 220, 255, int(60 * glow)))
        im.alpha_composite(g.filter(ImageFilter.GaussianBlur(90)))
    im.alpha_composite(lay, (int(x - lay.size[0] / 2), int(y - lay.size[1] / 2)))
    return im


def screen_sms(t, big=True):
    """বিকাশের ট্রানজেকশন সফল স্ক্রিন।"""
    sw, sh = 576, 1196
    scr = Image.new("RGBA", (sw, sh), (247, 246, 244, 255))
    d = ImageDraw.Draw(scr)
    # স্টেটাস বার
    d.rectangle([0, 0, sw, 64], fill=(255, 255, 255, 255))
    enl(scr, 44, 18, "9:47", 30, (40, 40, 46), 0)
    enr(scr, sw - 34, 18, "4G  ▮", 26, (40, 40, 46), 0)
    # হেডার
    d.rectangle([0, 64, sw, 226], fill=PINK + (255,))
    en(scr, (sw / 2, 96), "bKash", 54, (255, 255, 255), 2)
    B.draw(scr, (sw / 2, 162), "ট্রানজেকশন সফল", 32, (255, 240, 246), weight=700, anchor="ma")
    # টিক
    d.ellipse([sw / 2 - 74, 300, sw / 2 + 74, 448], fill=GREEN + (255,))
    d.line([(sw / 2 - 32, 376), (sw / 2 - 6, 404), (sw / 2 + 36, 348)],
           fill=(255, 255, 255), width=14)
    # অ্যামাউন্ট
    en(scr, (sw / 2, 500), "BDT 10,000", 62, (28, 26, 32), 0)
    B.draw(scr, (sw / 2, 574), "সফলভাবে পাঠানো হয়েছে", 34, (90, 86, 92), weight=700, anchor="ma")
    # বিস্তারিত
    rows = [("To", "Payel"), ("Reference", "Payel"), ("Date", "Yesterday, 9:47 PM"),
            ("From", "01XXX-XXXXXX")]
    y = 680
    for k, v in rows:
        d.line([(54, y - 18), (sw - 54, y - 18)], fill=(228, 224, 220), width=3)
        enl(scr, 54, y, k, 30, (120, 116, 122), 0)
        vs = 32
        while vs > 20 and 54 + enw(k, 30) + 26 + enw(v, vs) > sw - 54:
            vs -= 2
        enr(scr, sw - 54, y, v, vs, (34, 32, 38), 0)
        y += 108
    d.rounded_rectangle([54, y + 20, sw - 54, y + 130], radius=20, fill=(240, 238, 236),
                        outline=(220, 216, 212), width=3)
    B.draw(scr, (sw / 2, y + 58), "ফেরত পাঠানোর প্রয়োজন নেই", 28, (140, 136, 142),
           weight=700, anchor="ma")
    return scr


def screen_notif(t, show_banner=1.0):
    """লক-স্ক্রিনে নোটিফিকেশন।"""
    sw, sh = 576, 1196
    scr = Image.new("RGBA", (sw, sh), (10, 12, 18, 255))
    d = ImageDraw.Draw(scr)
    # ঘড়ি
    en(scr, (sw / 2, 92), "9:48", 104, (236, 234, 240), 0)
    B.draw(scr, (sw / 2, 250), "মঙ্গলবার, ১২ রমজান", 28, (170, 168, 180), weight=700, anchor="ma")
    if show_banner > 0.02:
        ap = min(1.0, show_banner)
        bl = Image.new("RGBA", scr.size, (0, 0, 0, 0))
        bd = ImageDraw.Draw(bl)
        bd.rounded_rectangle([24, 340, sw - 24, 560], radius=26, fill=(252, 250, 250, 255))
        bd.rounded_rectangle([24, 340, 34, 560], radius=5, fill=PINK + (255,))
        B.draw(bl, (58, 372), "bKash", 32, PINK, weight=800, anchor="la")
        B.draw(bl, (58, 418), "১০,০০০ টাকা পাঠানো হয়েছে", 32, (26, 24, 30), weight=800, anchor="la")
        B.draw(bl, (58, 470), "রেফারেন্স: পায়েল · এখনই", 28, (112, 108, 114), weight=700, anchor="la")
        if ap < 0.999:
            bl.putalpha(bl.getchannel("A").point(lambda v: int(v * ap)))
        scr.alpha_composite(bl)
    # ওয়াই-ফাই বন্ধ / সিম
    d.rectangle([0, 1010, sw, 1080], fill=(24, 26, 34, 255))
    B.draw(scr, (sw / 2, 1028), "ইন্টারনেট নেই · শুধু সিম", 28, (220, 160, 120), weight=700, anchor="ma")
    return scr


def diary_page(im, cx, cy, s=1.0, reveal=1.0):
    """খোলা ডায়েরি: হলদে পাতা, নীল কালির হাতের লেখা।"""
    sh = Image.new("RGBA", (int(900 * s), int(1150 * s)), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([10 * s, 10 * s, 890 * s, 1140 * s], radius=int(16 * s),
                                         fill=(0, 0, 0, 165))
    sh = sh.filter(ImageFilter.GaussianBlur(20 * s))
    im.alpha_composite(sh, (int(cx - sh.size[0] / 2 + 18 * s), int(cy - sh.size[1] / 2 + 24 * s)))
    lay = Image.new("RGBA", (int(900 * s), int(1150 * s)), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([10 * s, 10 * s, 890 * s, 1140 * s], radius=int(16 * s),
                        fill=(232, 220, 190), outline=(150, 132, 98), width=max(4, int(7 * s)))
    for i in range(19):                       # লাইন
        y = 90 * s + i * 52 * s
        d.line([(60 * s, y), (840 * s, y)], fill=(206, 192, 162), width=max(2, int(3 * s)))
    d.line([(450 * s, 20 * s), (450 * s, 1130 * s)], fill=(176, 158, 124), width=max(3, int(6 * s)))
    # বাঁ-পাতার পুরনো লেখা
    for i in range(7):
        d.line([(80 * s, (110 + i * 52) * s), (400 * s, (110 + i * 52) * s)],
               fill=(120, 118, 140, 150), width=max(3, int(5 * s)))
    # ডান পাতায় শেষ লেখা
    n = int(reveal * 5)
    lines = ["ভাইয়া, আমার", "মৃত্যু গোপন", "থাকুক। তবে", "পায়েলের টাকা", "থামিও না।"]
    for i in range(min(n, len(lines))):
        B.draw(lay, (490 * s, (108 + i * 92) * s), lines[i], int(46 * s), (44, 46, 92),
               weight=600, anchor="la")
    d.line([(500 * s, 900 * s), (700 * s, 900 * s)], fill=(44, 46, 92), width=max(3, int(5 * s)))
    # আলোর গ্রেড (ডান দিক উষ্ণ) + ভাঁজের ছায়া
    gr = Image.new("RGBA", lay.size, (0, 0, 0, 0))
    dg = ImageDraw.Draw(gr)
    for i in range(int(900 * s)):
        a = int(70 * (i / (900 * s)) ** 1.6)
        dg.line([(i, 0), (i, lay.size[1])], fill=(255, 214, 156, a))
    gr.putalpha(ImageChops.multiply(gr.getchannel("A"),
                                    Image.new("L", lay.size, 255)))
    lay.alpha_composite(gr)
    fm = Image.new("RGBA", lay.size, (0, 0, 0, 0))
    ImageDraw.Draw(fm).rectangle([430 * s, 20 * s, 470 * s, 1130 * s], fill=(60, 46, 30, 46))
    lay.alpha_composite(fm)
    im.alpha_composite(lay, (int(cx - lay.size[0] / 2), int(cy - lay.size[1] / 2)))
    return im


def photo_frame(im, cx, cy, s=1.0, blur=0.0):
    """বাবার ছবি: পায়েল কোলে নিয়ে বাবার ছেলে — সেপিয়া, ফ্রেমে।"""
    w, h = 620 * s, 720 * s
    lay = Image.new("RGBA", (int(w), int(h)), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, 0, w, h], fill=(104, 76, 48), outline=(54, 38, 24), width=max(6, int(12 * s)))
    d.rectangle([int(10 * s), int(10 * s), w - int(10 * s), h - int(10 * s)],
                outline=(140, 108, 68), width=max(3, int(5 * s)))
    inner = Image.new("RGB", (int(w - 56 * s), int(h - 56 * s)), (196, 172, 138))
    di = ImageDraw.Draw(inner)
    iw, ih = inner.size
    ink, skin, hair = (74, 52, 38), (220, 186, 148), (52, 38, 32)
    # দেয়াল ও মেঝে
    for i in range(int(ih * 0.70)):
        k = i / max(1.0, ih * 0.70)
        di.line([(0, i), (iw, i)], fill=(int(198 - 26 * k), int(176 - 26 * k), int(146 - 24 * k)))
    di.rectangle([0, ih * 0.70, iw, ih], fill=(150, 126, 98))
    di.line([(0, ih * 0.70), (iw, ih * 0.70)], fill=(118, 94, 70), width=4)
    # ---- পায়েল (বাঁয়ে, কোলে বাচ্চা)
    fx, fy, fr = iw * 0.40, ih * 0.350, iw * 0.118
    di.ellipse([fx - 1.20 * fr, fy - 1.32 * fr, fx + 1.20 * fr, fy + 2.55 * fr], fill=hair)
    di.ellipse([fx - 2.20 * fr, fy + 1.45 * fr, fx + 2.20 * fr, ih * 1.30], fill=(150, 84, 92))
    di.polygon([(fx - 1.55 * fr, fy + 2.30 * fr), (fx - 1.05 * fr, ih * 1.02),
                (fx + 1.05 * fr, ih * 1.02), (fx + 1.55 * fr, fy + 2.30 * fr)], fill=(176, 106, 110))
    di.line([(fx - 1.75 * fr, fy + 2.20 * fr), (fx - 0.55 * fr, fy + 2.55 * fr),
             (fx + 0.75 * fr, fy + 2.75 * fr)], fill=(176, 106, 110), width=int(0.42 * fr) + 4,
            joint="curve")
    di.ellipse([fx + 0.55 * fr, fy + 2.45 * fr, fx + 1.25 * fr, fy + 3.15 * fr],
               fill=skin, outline=ink, width=5)
    di.rectangle([fx - 0.42 * fr, fy + 0.72 * fr, fx + 0.42 * fr, fy + 1.55 * fr], fill=(196, 158, 122))
    di.ellipse([fx - fr, fy - 1.16 * fr, fx + fr, fy + 1.16 * fr], fill=skin, outline=ink, width=6)
    di.ellipse([fx - 1.06 * fr, fy - 0.98 * fr, fx - 0.92 * fr, fy + 0.10 * fr], fill=skin, outline=ink, width=4)
    di.ellipse([fx + 0.92 * fr, fy - 0.98 * fr, fx + 1.06 * fr, fy + 0.10 * fr], fill=skin, outline=ink, width=4)
    di.pieslice([fx - 1.10 * fr, fy - 1.30 * fr, fx + 1.10 * fr, fy + 0.42 * fr], 180, 360, fill=hair)
    di.line([(fx - 1.02 * fr, fy - 0.02 * fr), (fx - 0.55 * fr, fy - 0.22 * fr),
             (fx, fy - 0.10 * fr)], fill=hair, width=int(0.16 * fr) + 3, joint="curve")
    di.line([(fx + 1.02 * fr, fy - 0.02 * fr), (fx + 0.55 * fr, fy - 0.22 * fr),
             (fx, fy - 0.10 * fr)], fill=hair, width=int(0.16 * fr) + 3, joint="curve")
    for sx in (-1, 1):
        ex = fx + sx * 0.44 * fr
        di.ellipse([ex - 0.26 * fr, fy + 0.02 * fr, ex + 0.26 * fr, fy + 0.30 * fr], fill=(250, 246, 240))
        di.ellipse([ex - 0.13 * fr + sx * 0.02 * fr, fy + 0.09 * fr,
                    ex + 0.13 * fr + sx * 0.02 * fr, fy + 0.24 * fr], fill=(46, 34, 28))
        di.line([(ex - 0.28 * fr, fy - 0.02 * fr), (ex + 0.28 * fr, fy - 0.06 * fr)],
                fill=ink, width=5)
        di.line([(ex - 0.30 * fr, fy - 0.20 * fr), (ex + 0.30 * fr, fy - 0.26 * fr)],
                fill=hair, width=8)
    di.line([(fx + 0.02 * fr, fy + 0.34 * fr), (fx + 0.10 * fr, fy + 0.52 * fr),
             (fx - 0.06 * fr, fy + 0.56 * fr)], fill=(178, 132, 100), width=5)
    di.ellipse([fx - 0.30 * fr, fy + 0.70 * fr, fx + 0.30 * fr, fy + 0.86 * fr], fill=(178, 88, 84))
    di.arc([fx - 0.16 * fr, fy + 0.66 * fr, fx + 0.16 * fr, fy + 0.86 * fr], 20, 160,
           fill=(250, 240, 236), width=4)
    # ---- বাচ্চা (ডানে, কোলে)
    bx, by, br = iw * 0.695, ih * 0.545, iw * 0.098
    di.ellipse([bx - 2.05 * br, by + 0.55 * br, bx + 2.05 * br, ih * 0.99],
               fill=(122, 132, 96), outline=ink, width=6)
    di.ellipse([bx - br, by - 1.05 * br, bx + br, by + 1.05 * br], fill=(232, 198, 160),
               outline=ink, width=6)
    di.pieslice([bx - 1.02 * br, by - 1.14 * br, bx + 1.02 * br, by + 0.30 * br], 180, 360,
                fill=(58, 42, 34))
    di.ellipse([bx - 0.34 * br, by - 1.30 * br, bx + 0.34 * br, by - 0.80 * br], fill=(58, 42, 34))
    for sx in (-1, 1):
        ex = bx + sx * 0.38 * br
        di.ellipse([ex - 0.21 * br, by + 0.12 * br, ex + 0.21 * br, by + 0.50 * br], fill=(252, 248, 242))
        di.ellipse([ex - 0.11 * br, by + 0.22 * br, ex + 0.11 * br, by + 0.43 * br], fill=(44, 32, 26))
        di.ellipse([ex - 0.22 * br, by + 0.44 * br, ex + 0.22 * br, by + 0.66 * br], fill=(238, 178, 168))
    di.arc([bx - 0.20 * br, by + 0.52 * br, bx + 0.20 * br, by + 0.76 * br], 15, 165,
           fill=(150, 74, 66), width=4)
    di.ellipse([bx - 1.55 * br, by + 0.98 * br, bx - 1.05 * br, by + 1.55 * br], fill=(232, 198, 160),
               outline=ink, width=4)
    # ---- সেপিয়া টোন + ভিগনেট
    inner = Image.blend(inner, Image.new("RGB", inner.size, (198, 170, 132)), 0.16)
    vg = Image.new("L", inner.size, 0)
    dv = ImageDraw.Draw(vg)
    dv.ellipse([-iw * 0.14, -ih * 0.10, iw * 1.14, ih * 1.06], fill=255)
    vg = vg.filter(ImageFilter.GaussianBlur(70))
    dark = Image.new("RGB", inner.size, (86, 64, 44))
    inner = Image.composite(inner, dark, vg)
    if blur > 0.02:
        inner = inner.filter(ImageFilter.GaussianBlur(blur))
    lay.paste(inner, (int(28 * s), int(28 * s)))
    # গ্লাসের প্রতিচ্ছবি
    gl = Image.new("RGBA", (int(w), int(h)), (0, 0, 0, 0))
    ImageDraw.Draw(gl).polygon([(0, 0), (int(w * 0.42), 0), (0, int(h * 0.55))],
                               fill=(255, 250, 240, 26))
    lay.alpha_composite(gl)
    im.alpha_composite(lay, (int(cx - w / 2), int(cy - h / 2)))
    return im


def candle_glow(im, cx, cy, r=520, k=1.0):
    g = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 198, 120, int(70 * k)))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(110)))
    return im


def face_glow(im, cx, cy, r=520, col=(180, 210, 255), k=0.8):
    g = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(g).ellipse([cx - r, cy - r, cx + r, cy + r], fill=col + (int(80 * k),))
    im.alpha_composite(g.filter(ImageFilter.GaussianBlur(100)))
    return im


# ------------------------------------------------------------------ শট
# ------------------------------------------------------------------ আলো ও অ্যানিমেশন
_RNG = np.random.default_rng(23)
RDROPS = [(_RNG.uniform(0, 1), _RNG.uniform(0, 1), _RNG.uniform(300, 620), _RNG.uniform(24, 58))
          for _ in range(70)]
DUST = [(_RNG.uniform(0, 1), _RNG.uniform(0, 1), _RNG.uniform(4, 16), _RNG.uniform(2, 5.5),
         _RNG.uniform(0, 6.28)) for _ in range(46)]


def ease(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def flick(t, base=1.0, amp=0.10, sp=7.3):
    return base + amp * (0.62 * math.sin(t * sp) + 0.38 * math.sin(t * sp * 2.7 + 1.3))


def blink(t, phase=0.0, period=3.4, low=0.06):
    ph = (t + phase) % period
    if ph < 0.09:
        return low
    if ph < 0.16:
        return 0.5
    if ph < 0.23:
        return 0.9
    return 1.0


def contact_shadow(im, x, ground, wid, k=0.55, dx=0.0):
    h2 = wid * 0.20
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse([x + dx - wid / 2, ground - h2 / 2, x + dx + wid / 2,
                                ground + h2 / 2], fill=(0, 0, 0, int(255 * clamp(k))))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(max(4.0, wid * 0.14))))
    return im


def _shade(lay, cool=(150, 152, 180), amt=0.45, flip=False):
    """এক দিকের ঠান্ডা ছায়া — সিলুয়েটের ভেতরেই।"""
    g = Image.new("RGB", (256, 1))
    px = g.load()
    for i in range(256):
        t = i / 255.0
        if flip:
            t = 1.0 - t
        px[i, 0] = tuple(int(255 * (1.0 - (1.0 - c / 255.0) * amt * (1.0 - t))) for c in cool)
    g = g.resize(lay.size).filter(ImageFilter.GaussianBlur(10))
    out = ImageChops.multiply(lay.convert("RGB"), g)
    out.putalpha(lay.getchannel("A"))
    return out


def _hit(lay, at, col, k, r=470):
    """দিকনির্দেশক উষ্ণ আলো — চরিত্রের শরীরে, আলোর দিক থেকে।"""
    if k <= 0.01:
        return lay
    m = Image.new("L", lay.size, 0)
    ImageDraw.Draw(m).ellipse([at[0] - r, at[1] - r, at[0] + r, at[1] + r],
                              fill=int(255 * clamp(k)))
    m = m.filter(ImageFilter.GaussianBlur(r * 0.45))
    g = Image.new("RGBA", lay.size, col + (255,))
    g.putalpha(ImageChops.multiply(m, lay.getchannel("A")))
    return Image.alpha_composite(lay, g)


def _rim(lay, dx, dy, col, k, blur=4):
    a = lay.getchannel("A")
    sh = ImageChops.offset(a, int(dx), int(dy))
    edge = ImageChops.subtract(sh, a).filter(ImageFilter.GaussianBlur(blur))
    rl = Image.new("RGBA", lay.size, col + (0,))
    rl.putalpha(edge.point(lambda v: int(v * k)))
    return rl


def actor(im, ch, rim=None, tint=None, tint_k=0.0, hit_at=(813, 1150), cool=(150, 152, 180),
          shade=0.55, shadow=0.55, shadow_w=330, back_shadow=0.0, back_dir=(-112, 34), **kw):
    """চরিত্র + পড়ে থাকা ছায়া + দিকের আলো/ছায়া — ঘরের আলোর সাথে মিলিয়ে।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    cel.draw(lay, ch, **kw)
    sc = kw.get("scale", 1.0)
    if shadow > 0.01:
        x = kw.get("x", 540) + kw.get("sway", 0.0) * sc
        contact_shadow(im, x, kw.get("ground", 1600), shadow_w * sc, shadow)
    if back_shadow > 0.01:
        bs = Image.new("RGBA", im.size, (0, 0, 0, 0))
        bs.paste((0, 0, 0, int(255 * back_shadow)), (0, 0), lay.getchannel("A"))
        bs = ImageChops.offset(bs, int(back_dir[0]), int(back_dir[1])).filter(
            ImageFilter.GaussianBlur(34))
        im.alpha_composite(bs)
    if shade > 0.01:
        lut = [min(255, int(v * 1.08)) for v in range(256)]
        rgb = ImageChops.multiply(lay.convert("RGB"), Image.new("RGB", lay.size, (255, 255, 255)))
        rgb = rgb.point(lut * 3)
        rgb.putalpha(lay.getchannel("A"))
        lay = rgb
        flip = hit_at[0] < kw.get("x", 540)
        lay = _shade(lay, cool, shade, flip=flip)
    if tint and tint_k > 0.01:
        lay = _hit(lay, hit_at, tint, tint_k)
    if rim:
        col, k, dx, dy = rim
        if k > 0.01:
            im.alpha_composite(_rim(lay, dx, dy, col, k))
    im.alpha_composite(lay)
    return im


def rain(im, t, k=1.0):
    x0, y0, x1, y1 = 612, 276, 1004, 850
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for (u, v, sp, ln) in RDROPS:
        x = x0 + u * (x1 - x0)
        y = y0 + ((v * (y1 - y0) + t * sp) % (y1 - y0))
        d.line([(x, y), (x - 5, y + ln)], fill=(158, 188, 228, int(54 * k)), width=2)
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rectangle([x0, y0, x1, y1], fill=255)
    lay.putalpha(ImageChops.multiply(lay.getchannel("A"), m))
    im.alpha_composite(lay)
    return im


def dust(im, t, k=1.0, col=(255, 218, 176)):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for (u, v, sp, sz, ph) in DUST:
        y = (v * H - t * sp) % H
        x = u * W + math.sin(t * 0.55 + ph) * 12
        a = int((20 + 22 * math.sin(t * 1.1 + ph)) * k)
        if a > 4:
            d.ellipse([x - sz / 2, y - sz / 2, x + sz / 2, y + sz / 2],
                      fill=col + (min(255, a),))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(1.3)))
    return im


def lamp(im, t, x=813, y=1140, k=1.0):
    f = flick(t, 1.0, 0.09, 8.1)
    return _glow_add(im.convert("RGB"), x, y, int(380 * f), (255, 172, 92), 0.26 * k * f).convert("RGBA")


def room(t, dark=0.0, lamp_k=1.0, rain_k=1.0, dust_k=0.8):
    im = plate(bg_room)
    if dark > 0.01:
        im = Image.blend(im.convert("RGB"), Image.new("RGB", (W, H), (6, 6, 9)),
                         clamp(dark)).convert("RGBA")
    im = rain(im, t, rain_k)
    if lamp_k > 0.02:
        im = lamp(im, t, k=lamp_k)
    return dust(im, t, dust_k)


def shot_sms(t):
    tt = t
    im = room(t, dark=0.52, lamp_k=0.0, rain_k=0.45, dust_k=0.9)
    im = _glow_add(im.convert("RGB"), 540, 1080, 620, (150, 190, 240), 0.16).convert("RGBA")
    im = photo_frame(im, 300, 470, s=1.05, blur=7)
    im = phone(im, 540, 1122, s=1.0, screen=screen_sms(t), glow=0.95, rim=0.55)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    sub = "বাবা মারা গেছেন ৭ মাস আগে।"
    sw = B.width(sub, 44)
    ImageDraw.Draw(lay).rounded_rectangle([W / 2 - sw / 2 - 26, 128, W / 2 + sw / 2 + 26, 208],
                                          radius=16, fill=(10, 8, 11, 205))
    B.draw(lay, (W // 2, 144), sub, 44, (242, 234, 230), weight=800, anchor="ma")
    im.alpha_composite(lay)
    return cam(im, 1.045 + 0.05 * ease(tt / 6.5), 540, 1000)


def shot_ma(t):
    tt = t - 6.5
    im = room(t, dark=0.24, lamp_k=0.80, dust_k=1.1)
    f = flick(t, 1.0, 0.07, 6.4)
    # মা — কথা বলছেন, হাত নাড়ছেন
    g = (math.exp(-((t - 9.45) / 0.42) ** 2) + 0.9 * math.exp(-((t - 10.55) / 0.40) ** 2)
         + 0.6 * math.exp(-((t - 11.05) / 0.34) ** 2))
    env_m = env(t, "b2", 13.0) if t >= 9.0 else 0.0
    im = actor(im, cel.CHAR["ma"], x=300, ground=1742, scale=1.24, back_shadow=0.17,
               tint=(255, 198, 152), tint_k=0.15, 
               eyes=0.92 * blink(t, 0.4), brow=-0.30, mouth=0.06 + 0.42 * env_m,
               mshape="AA" if env_m > 0.35 else ("OO" if env_m > 0.10 else "closed"),
               tilt=0.10 + 0.03 * math.sin(t * 2.1),
               turn=-0.22 + 0.16 * ease((t - 9.9) / 0.8) - 0.05 * g,
               ankle_l=1.6 * math.sin(t * 0.7), ankle_r=-1.4 * math.sin(t * 0.7),
               head_drop=3 * math.sin(t * 2.6), sway=3.5 * math.sin(t * 0.75),
               breath=0.45 + 0.45 * math.sin(t * 1.9),
               arm_l=(9 + 9 * g, 14 + 7 * g), arm_r=(-11 - 40 * g, 20 + 26 * g),
               fist_l=0.30, fist_r=0.30, shadow=0.52, shadow_w=340)
    # নিশা — শুনছে, মাথা নাড়ছে
    env_n = env(t, "b2", 13.0) * 0.0
    im = actor(im, cel.CHAR["nisha"], x=812, ground=1766, scale=1.20, back_shadow=0.15,
               tint=(255, 198, 152), tint_k=0.15, 
               eyes=0.95 * blink(t, 1.9, 3.1), brow=0.22, mouth=0.0, mshape="closed",
               tilt=0.05 + 0.025 * math.sin(t * 2.4 + 1.0),
               turn=0.20 - 0.30 * ease((t - 10.2) / 0.7),
               ankle_l=-1.2 * math.sin(t * 0.62 + 2.1), ankle_r=1.1 * math.sin(t * 0.62 + 2.1),
               head_drop=5 * math.sin(t * 2.9 + 0.6), sway=2.6 * math.sin(t * 0.62 + 2.1),
               breath=0.5 + 0.5 * math.sin(t * 1.7 + 0.8),
               arm_l=(10 + 4 * math.sin(t * 1.6), 16), arm_r=(-9, 18), fist_l=0.35, fist_r=0.35,
               shadow=0.48, shadow_w=330)
    return cam(im, 1.07 + 0.05 * ease(tt / 5.0), 540, 1006)


def shot_unlock(t):
    tt = t - 11.5
    im = room(t, dark=0.60, lamp_k=0.0, rain_k=1.0, dust_k=0.7)
    im = _glow_add(im.convert("RGB"), 700, 1000, 700, (120, 168, 236), 0.20).convert("RGBA")
    scr = screen_notif(t, show_banner=0.0)
    im = phone(im, 806, 1006, s=0.70, screen=scr, glow=0.95, angle=-3.0, rim=1.0)
    im = actor(im, cel.CHAR["nisha"], x=268, ground=1838, scale=1.34, hit_at=(742, 1010), cool=(116, 136, 190), back_shadow=0.18,
               tint=(140, 176, 232), tint_k=0.055, 
               eyes=0.95 * blink(t, 0.9, 3.7), brow=0.10, mouth=0.0, mshape="closed",
               tilt=0.10, turn=0.16, head_drop=2 * math.sin(t * 2.2),
               sway=2.4 * math.sin(t * 0.7),
               breath=0.45 + 0.45 * math.sin(t * 1.8),
               arm_l=(12, 18), arm_r=(-13, 52), fist_l=0.3, fist_r=0.55, shadow=0.55, shadow_w=330)
    im = face_glow(im, 300, 950, 620, (150, 190, 240), 0.75)
    return cam(im, 1.02 + 0.06 * ease(tt / 5.5), 540, 1180)


def shot_notif(t):
    tt = t - 17.0
    im = room(t, dark=0.62, lamp_k=0.0, rain_k=0.8, dust_k=0.7)
    im = _glow_add(im.convert("RGB"), 700, 1100, 760, (120, 168, 236), 0.22).convert("RGBA")
    im = actor(im, cel.CHAR["nisha"], x=186, ground=1962, scale=1.52, hit_at=(760, 1180), cool=(116, 136, 190),
               tint=(140, 176, 232), tint_k=0.065, 
               eyes=1.0 * blink(t, 2.4, 2.9), brow=-0.45, mouth=0.22, mshape="OO",
               tilt=0.12, turn=0.18, head_drop=-3,
               sway=2.2 * math.sin(t * 0.8),
               breath=0.5 + 0.5 * math.sin(t * 2.0),
               arm_l=(11, 17), arm_r=(-16, 44), fist_l=0.3, fist_r=0.45, sweat=0.22, sweat_ph=t,
               shadow=0.55, shadow_w=340)
    im = phone(im, 744, 1170, s=0.92, screen=screen_notif(t, show_banner=clamp((tt - 0.6) / 0.3)),
               glow=1.0, angle=-2.0, rim=0.95)
    im = face_glow(im, 250, 1080, 520, (160, 200, 250), 0.7)
    return cam(im, 1.03 + 0.05 * ease(tt / 7.5), 540, 1150)


def shot_diary(t):
    tt = t - 24.5
    im = room(t, dark=0.50, lamp_k=0.0, rain_k=0.3, dust_k=0.9)
    im = _glow_add(im.convert("RGB"), 560, 980, 560, (255, 186, 110), 0.20).convert("RGBA")
    im = diary_page(im, 596, 950, s=0.64, reveal=clamp((tt - 0.8) / 3.2))
    im = actor(im, cel.CHAR["nisha"], x=196, ground=1876, scale=1.30, hit_at=(610, 950),
               tint=(255, 200, 154), tint_k=0.16, 
               eyes=0.9 * blink(t, 1.2, 3.3), brow=0.45, mouth=0.0, mshape="closed",
               tilt=0.26, turn=0.34, head_drop=6 + 2 * math.sin(t * 1.8),
               sway=2.0 * math.sin(t * 0.6),
               breath=0.45 + 0.45 * math.sin(t * 1.7),
               arm_l=(16, 22), arm_r=(12, 30), fist_l=0.3, fist_r=0.3, shadow=0.5, shadow_w=300)
    return cam(im, 1.03 + 0.07 * ease(tt / 6.5), 540, 1120)


def shot_photo(t):
    tt = t - 31.0
    im = room(t, dark=0.44, lamp_k=0.0, rain_k=0.25, dust_k=0.9)
    im = _glow_add(im.convert("RGB"), 596, 706, 540, (255, 196, 132), 0.26).convert("RGBA")
    im = photo_frame(im, 596, 706, s=0.86, blur=0.0)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    B.draw(lay, (600, 1040), "পায়েলের ছেলে · দুই বছরের", 40, (250, 240, 226),
           weight=800, anchor="ma")
    im.alpha_composite(lay)
    im = actor(im, cel.CHAR["nisha"], x=286, ground=2062, scale=1.30, hit_at=(596, 780),
               tint=(255, 200, 154), tint_k=0.16, 
               eyes=1.0 * blink(t, 0.5, 3.5), brow=-0.28, mouth=0.10, mshape="OO",
               tilt=0.10, turn=0.20, head_drop=-9,
               sway=2.0 * math.sin(t * 0.7),
               breath=0.5 + 0.5 * math.sin(t * 1.9),
               sweat=0.24, sweat_ph=t, arm_l=(12, 20), arm_r=(-12, 26), fist_l=0.3, fist_r=0.3,
               shadow=0.5, shadow_w=320)
    return cam(im, 1.04 + 0.09 * ease(tt / 6.5), 540, 1160)


def shot_choice(t):
    tt = t - 37.5
    im = Image.new("RGBA", (W, H), (8, 7, 10, 255))
    d = ImageDraw.Draw(im)
    # পেছনে হালকা আলোর নিঃশ্বাস
    im = _glow_add(im.convert("RGB"), 540, 900, 620, (32, 30, 44), 0.55).convert("RGBA")
    B.draw(im, (W // 2, 210), "তুমি হলে কী করতে?", 62, (246, 244, 248), weight=800, anchor="ma")
    cards = [("A", "মাকে সব দেখাবে", ["স্মৃতি ভাঙবে,", "বাচ্চার ভাত বন্ধ"], (176, 52, 48)),
             ("B", "চুপ থাকবে", ["মা সত্যি জানবে না,", "তোমার টাকা যাবে"], (54, 92, 150))]
    for i, (tag, head, sub, col) in enumerate(cards):
        y0 = 390 + i * 430
        ap = clamp((tt - (0.5 + i * 0.45)) / 0.45)
        if ap <= 0:
            continue
        x0, x1 = 80, W - 80
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        dl = ImageDraw.Draw(lay)
        off = int(26 * (1 - ease(ap)))
        dl.rounded_rectangle([x0, y0 + off, x1, y0 + 270 + off], radius=28, fill=(18, 17, 22, 246),
                             outline=col + (245,), width=6)
        dl.rounded_rectangle([x0 + 30, y0 + 30 + off, x0 + 130, y0 + 130 + off], radius=18,
                             fill=col + (255,))
        en(lay, (x0 + 80, y0 + 54 + off), tag, 56, (255, 250, 250), 0, 255)
        B.draw(lay, (x0 + 168, y0 + 44 + off), head, 54, (246, 244, 248), weight=800, anchor="la")
        for li, ln in enumerate(sub):
            B.draw(lay, (x0 + 170, y0 + 146 + li * 56 + off), ln, 36, (202, 196, 204),
                   weight=700, anchor="la")
        if ap < 0.999:
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * ap)))
        im.alpha_composite(lay)
    if tt > 1.9:
        a2 = clamp((tt - 1.9) / 0.4)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        B.draw(lay, (W // 2, 1330), "কমেন্টে লেখো — A নাকি B", 56, GOLD, weight=800, anchor="ma")
        if a2 < 0.999:
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a2)))
        im.alpha_composite(lay)
    return vignette(im.convert("RGB"), 0.38).convert("RGBA")


def shot_loop(t):
    tt = t - LOOP
    im = Image.new("RGBA", (W, H), (255, 255, 255, 255))
    if tt < 0.20:
        return im
    im = room(t, dark=0.58, lamp_k=0.0, rain_k=0.7, dust_k=0.8)
    im = _glow_add(im.convert("RGB"), 540, 1080, 700, (120, 168, 236), 0.20).convert("RGBA")
    scr = screen_notif(t, show_banner=clamp((tt - 0.18) / 0.35))
    im = phone(im, 540, 1080, s=1.02, screen=scr,
               glow=0.9 + 0.5 * (1 - clamp(tt / 0.6)), rim=0.85)
    if tt >= 1.20:
        return shot_sms(tt - 1.20)
    return cam(im, 1.045 + 0.012 * math.sin(t * 2.2), 540, 1000)


SHOT_FN = {"sms": shot_sms, "ma": shot_ma, "unlock": shot_unlock, "notif": shot_notif,
           "diary": shot_diary, "photo": shot_photo, "choice": shot_choice, "loop": shot_loop}


# ------------------------------------------------------------------ ক্যাপশন
CAPS = [
    (0.30, 4.40, "মৃত বাবার বিকাশ নম্বর থেকে প্রতি মাসে ১০ হাজার টাকা!", ["বিকাশ নম্বর", "১০ হাজার"], []),
    (4.40, 8.50, "রেফারেন্সে লেখা: পায়েল।", ["পায়েল"], []),
    (9.00, 11.60, "বাবা মারা গেছেন সাত মাস আগে।", [], ["সাত মাস"]),
    (11.60, 14.90, "মা বলেছিলেন সিমটা ফেলে দিতে। নিশা ফেলেনি।", ["সিমটা"], []),
    (15.40, 19.60, "লোডশেডিংয়ের রাতে ফোন আনলক করল…", ["লোডশেডিংয়ের"], []),
    (19.60, 24.30, "টাকা গেছে — আজ। মরা মানুষের নম্বর থেকে।", [], ["মরা মানুষের"]),
    (25.00, 28.40, "বাবার ডায়েরির শেষ পাতা…", ["ডায়েরির"], []),
    (28.40, 33.10, "“আমার মৃত্যু গোপন থাকুক, পায়েলের টাকা থামিও না।”", ["পায়েলের"], []),
    (34.00, 37.40, "টাকা পাঠাচ্ছেন চাচা — বাবার শেষ কথা মেনে।", ["চাচা"], []),
    (37.40, 42.40, "এখন তুমি কী করবে?", [], ["কী করবে"]),
]


def draw_caps(im, t):
    if t > LOOP - 0.2:
        return im
    for (a, b, txt, yk, rk) in CAPS:
        if a <= t <= b:
            al = 1.0
            if t < a + 0.08:
                al = (t - a) / 0.08
            if t > b - 0.10:
                al = max(0.0, (b - t) / 0.10)
            size = 54
            words = txt.split()
            lines, cur = [], []
            for wd in words:
                test = " ".join(cur + [wd])
                if B.width(test, size) > W - 110 and cur:
                    lines.append(cur)
                    cur = [wd]
                else:
                    cur.append(wd)
            if cur:
                lines.append(cur)
            gap = B.width(" ", size)
            lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            y0 = 1660 - (len(lines) - 1) * 74
            for li, ln in enumerate(lines):
                wid = sum(B.width(w, size) for w in ln) + gap * (len(ln) - 1)
                x = W / 2 - wid / 2
                y = y0 + li * 74
                d.rounded_rectangle([x - 20, y - 8, x + wid + 20, y + size + 18],
                                    radius=14, fill=(8, 6, 9, int(158 * al)))
                for wd in ln:
                    clean = wd.strip("।,!—“”…")
                    col = (250, 248, 246)
                    if any(k in clean for k in rk):
                        col = DRED
                    elif any(k in clean for k in yk):
                        col = GOLD
                    B.draw(lay, (x + 3, y + 3), wd, size, (0, 0, 0), weight=800, anchor="la")
                    B.draw(lay, (x, y), wd, size, col, weight=800, anchor="la")
                    x += B.width(wd, size) + gap
            if al < 0.999:
                lay.putalpha(lay.getchannel("A").point(lambda v: int(v * al)))
            im.alpha_composite(lay)
            break
    return im


def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.38).convert("RGBA")
    im = draw_caps(im, t).convert("RGB")
    a = 0.0
    if t > DUR - 0.50:
        a = max(a, (t - (DUR - 0.50)) / 0.50 * 0.0)   # লুপে ফেড নেই
    if a > 0.001:
        im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), clamp(a))
    return im


# ------------------------------------------------------------------ অডিও
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(41)
    mix = np.zeros(n, np.float32)
    # নিচু ড্রোন (উদাস)
    mix += (0.085 * np.sin(2 * np.pi * 98 * t) + 0.05 * np.sin(2 * np.pi * 147 * t)
            + 0.03 * np.sin(2 * np.pi * 196 * t)).astype(np.float32)
    # রুম টোন
    mix += (np.convolve(rng.standard_normal(n), np.ones(900) / 900, mode="same") * 0.16).astype(np.float32)
    # নোটিফিকেশন "টুং" ×২
    for at in (0.9, 19.9, 42.9):
        ln = int(0.9 * SR)
        x = np.arange(ln) / SR
        tn = (np.sin(2 * np.pi * 880 * x) * np.exp(-x * 4) * 0.30
              + np.sin(2 * np.pi * 1320 * x) * np.exp(-x * 6) * 0.18)
        j = int(at * SR)
        if j + ln < n:
            mix[j:j + ln] += tn.astype(np.float32)
    # লোডশেডিং: হঠাৎ নীরবতা (15.4 s) — ড্রোন নেমে যায়
    duck_env = np.clip((t - 15.3) / 0.4, 0, 1) * np.clip((19.4 - t) / 0.6, 0, 1)
    mix *= (1.0 - 0.55 * duck_env)
    # কাগজের শব্দ (ডায়েরি)
    for at in (25.6, 26.4, 27.3):
        ln = int(0.35 * SR)
        x = np.arange(ln) / SR
        pp = (np.convolve(rng.standard_normal(ln), np.ones(12) / 12, mode="same")
              * np.exp(-x * 10) * 0.28)
        j = int(at * SR)
        if j + ln < n:
            mix[j:j + ln] += pp.astype(np.float32)
    # হৃদস্পন্দন (ফটো ও চয়েসে)
    bt = 31.0
    while bt < 42.4:
        for off, g in ((0.0, 0.5), (0.22, 0.32)):
            ln = int(0.18 * SR)
            x = np.arange(ln) / SR
            hb = np.sin(2 * np.pi * 62 * x) * np.exp(-x * 26) * g
            j = int((bt + off) * SR)
            if j + ln < n:
                mix[j:j + ln] += hb.astype(np.float32)
        bt += 0.92
    # রাইজার (লুপের আগে)
    ln = int(2.4 * SR)
    x = np.arange(ln) / SR
    fr = 90 * (1500 / 90) ** (x / 2.4)
    rs = np.sin(2 * np.pi * np.cumsum(fr) / SR) * (x / 2.4) ** 2.4 * 0.20
    j = int((LOOP - 2.4) * SR)
    mix[j:j + ln] += rs.astype(np.float32)
    # সাব-হিট
    for at, amp, f in ((0.15, 0.5, 40), (42.5, 0.7, 36)):
        ln = int(2.2 * SR)
        x = np.arange(ln) / SR
        b = (np.sin(2 * np.pi * f * np.exp(-x * 1.4) * x) * np.exp(-x * 2.2) * 0.8
             + rng.standard_normal(ln) * np.exp(-x * 9) * 0.16) * amp
        j = int(at * SR)
        m = min(ln, n - j)
        mix[j:j + m] += b.astype(np.float32)[:m]
    # VO + ডাক
    duck = np.ones(n, np.float32)
    for c, at in VO:
        a0, a1 = at - 0.14, VEND[c] + 0.18
        duck -= 0.6 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.4, 1.0)
    for c, at in VO:
        a = AUD[c]
        wet = np.convolve(a, np.ones(1300) / 1300, mode="same") * 0.45
        sig = (a + wet * 0.18).astype(np.float32)
        j = int(at * SR)
        m = min(len(sig), n - j)
        mix[j:j + m] += sig[:m] * 2.55
    mix = np.tanh(mix * 1.12)
    mix[0:int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
    mix[-int(0.25 * SR):] *= np.linspace(1, 0.9, int(0.25 * SR))
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.88
    p = os.path.join(BUILD, "bk-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


def render():
    wav = build_audio()
    vid = os.path.join(BUILD, "_bk.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", vid], stdin=subprocess.PIPE)
    for f in range(NFR):
        pr.stdin.write(frame(f / FPS).convert("RGB").tobytes())
        if f % 240 == 0:
            print(f"  {f}/{NFR}", flush=True)
    pr.stdin.close()
    pr.wait()
    out = os.path.join(BUILD, "bkash-story.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    print("done rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


def qa():
    os.makedirs("/tmp/bkq", exist_ok=True)
    for t in (1.0, 4.0, 8.0, 10.5, 13.0, 16.5, 20.5, 23.0, 26.5, 29.5, 32.5, 35.0, 39.0, 41.0, 43.4, 44.6):
        frame(t).save(f"/tmp/bkq/f{t:05.1f}.png")
    print("qa ok")


def thumb():
    im = shot_sms(0.0).convert("RGBA")
    scr = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ds = ImageDraw.Draw(scr)
    for yy in range(1440, H):
        ds.line([(0, yy), (W, yy)], fill=(6, 5, 8, int(238 * min(1.0, (yy - 1440) / 260.0))))
    im.alpha_composite(scr)
    B.draw(im, (W // 2, 1560), "মৃত বাবার নম্বর থেকে", 78, (255, 255, 255), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1656), "প্রতি মাসে ১০,০০০ টাকা!", 80, GOLD, weight=800, anchor="ma")
    B.draw(im, (W // 2, 1790), "রেফারেন্স: পায়েল", 50, (234, 228, 226), weight=800, anchor="ma")
    im.convert("RGB").save(os.path.join(BUILD, "bkash-thumb.png"))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    if cmd == "qa":
        qa()
    elif cmd == "thumb":
        thumb()
    else:
        render()
