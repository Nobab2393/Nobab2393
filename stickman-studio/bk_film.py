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
from PIL import Image, ImageDraw, ImageFilter, ImageFont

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


def bg_room():
    """মিরপুরের বাসা, রাত — জানালা, সোফা, টেবিল, প্রদীপ।"""
    im = Image.new("RGB", (W, H), (16, 15, 20))
    d = ImageDraw.Draw(im)
    for i in range(48):
        k = i / 48
        d.rectangle([0, i * 40, W, i * 40 + 42], fill=(int(15 + 10 * k), int(14 + 9 * k), int(19 + 11 * k)))
    # জানালা
    d.rectangle([640, 360, 1010, 900], fill=(30, 44, 66), outline=INK, width=10)
    d.rectangle([660, 380, 990, 880], fill=(38, 56, 82))
    rng = np.random.default_rng(5)
    for _ in range(26):                      # পাশের বাড়ির জানালার আলো
        x, y = rng.uniform(670, 980), rng.uniform(390, 870)
        w2, h2 = rng.uniform(12, 26), rng.uniform(14, 30)
        d.rectangle([x, y, x + w2, y + h2], fill=(216, 178, 96))
    d.line([(825, 380), (825, 880)], fill=INK, width=8)
    d.line([(660, 630), (990, 630)], fill=INK, width=8)
    # সোফা
    d.rounded_rectangle([40, 1080, 560, 1500], radius=26, fill=(46, 40, 46), outline=INK, width=9)
    d.rounded_rectangle([80, 1120, 520, 1300], radius=20, fill=(56, 48, 54), outline=INK, width=7)
    # টেবিল + প্রদীপ
    d.rectangle([600, 1200, 1000, 1260], fill=(66, 50, 40), outline=INK, width=8)
    d.rectangle([900, 1040, 940, 1200], fill=(120, 92, 60), outline=INK, width=6)
    d.ellipse([886, 1000, 954, 1052], fill=(255, 226, 150), outline=INK, width=5)
    # মেঝে
    d.rectangle([0, 1500, W, H], fill=(28, 24, 28), outline=INK, width=8)
    glow = Image.new("RGB", (W, H), (0, 0, 0))
    ImageDraw.Draw(glow).ellipse([700, 760, 1180, 1400], fill=(120, 96, 60))
    im = Image.blend(im, glow.filter(ImageFilter.GaussianBlur(160)), 0.55)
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
def shot_sms(t):
    im = plate(bg_room).convert("RGBA")
    im = Image.blend(im.convert("RGB"), Image.new("RGB", im.size, (6, 6, 9)), 0.55).convert("RGBA")
    im = photo_frame(im, 300, 470, s=1.05, blur=7)
    im = phone(im, 540, 1080, s=1.02, screen=screen_sms(t), glow=0.9)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    sub = "বাবা মারা গেছেন ৭ মাস আগে।"
    sw = B.width(sub, 44)
    ImageDraw.Draw(lay).rounded_rectangle([W / 2 - sw / 2 - 26, 128, W / 2 + sw / 2 + 26, 208],
                                          radius=16, fill=(10, 8, 11, 205))
    B.draw(lay, (W // 2, 144), sub, 44, (242, 234, 230), weight=800, anchor="ma")
    im.alpha_composite(lay)
    return cam(im, 1.02 + 0.05 * (t / 6.5), 540, 1000)


def shot_ma(t):
    im = plate(bg_room)
    im = candle_glow(im, 920, 1030, 420, 1.0)
    # মা (বাঁয়ে, হাত নেড়ে বলছেন)
    im = cel.draw(im, cel.CHAR["ma"], x=285, ground=1840, scale=1.45, crouch=0.0,
                  tilt=0.14, turn=-0.24, eyes=0.75, brow=-0.35, mouth=0.35, mshape="AA",
                  arm_l=(22, 34), arm_r=(-38, 48), fist_r=0.6, breath=0.5)
    # নিশা (ডানে, মাথা নাড়ছে)
    im = cel.draw(im, cel.CHAR["nisha"], x=845, ground=1862, scale=1.40, crouch=0.0,
                  tilt=0.06, turn=0.22, eyes=0.85, brow=0.25, mouth=0.0,
                  head_drop=4 * math.sin(t * 3.4), arm_l=(30, 40), arm_r=(-26, 34),
                  sway=2 * math.sin(t * 1.2))
    return cam(im, 1.0, 540, 960)


def shot_unlock(t):
    tt = t - 11.5
    im = plate(bg_room)
    im = Image.blend(im.convert("RGB"), Image.new("RGB", im.size, (4, 4, 7)), 0.62).convert("RGBA")
    scr = screen_notif(t, show_banner=0.0)
    im = phone(im, 705, 985, s=0.94, screen=scr, glow=0.9, angle=-3.0, rim=1.0)
    im = face_glow(im, 280, 940, 580, (170, 205, 255), 0.9)
    im = cel.draw(im, cel.CHAR["nisha"], x=215, ground=1890, scale=1.46,
                  tilt=0.22, turn=0.05, eyes=0.9, brow=0.15, mouth=0.0,
                  arm_l=(34, 62), arm_r=(-30, 58), fist_l=0.7, fist_r=0.7,
                  breath=0.5 + 0.5 * math.sin(t * 2.0))
    return cam(im, 1.0, 540, 960)


def shot_notif(t):
    tt = t - 17.0
    im = plate(bg_room)
    im = Image.blend(im.convert("RGB"), Image.new("RGB", im.size, (5, 5, 8)), 0.60).convert("RGBA")
    im = face_glow(im, 540, 1000, 700, (170, 205, 255), 0.7)
    im = cel.draw(im, cel.CHAR["nisha"], x=290, ground=1980, scale=1.28,
                  tilt=0.18, turn=0.16, eyes=1.05 + 0.25 * clamp((tt - 1.2) / 0.6),
                  brow=-0.35, mouth=0.12, mshape="OO",
                  arm_l=(36, 58), arm_r=(-26, 50), fist_r=0.8, breath=0.6)
    im = phone(im, 760, 1000, s=0.80, screen=screen_notif(t, show_banner=clamp((tt - 0.4) / 0.3)),
               glow=0.5, angle=-7)
    return cam(im, 1.05 + 0.08 * clamp(tt / 7.5), 560, 1180)


def shot_diary(t):
    tt = t - 24.5
    im = plate(bg_room)
    im = Image.blend(im.convert("RGB"), Image.new("RGB", im.size, (8, 7, 8)), 0.45).convert("RGBA")
    im = candle_glow(im, 540, 900, 560, 1.0)
    im = diary_page(im, 540, 1080, s=0.95, reveal=clamp((tt - 0.8) / 3.2))
    im = cel.draw(im, cel.CHAR["nisha"], x=200, ground=1960, scale=1.10,
                  tilt=0.30, turn=0.34, eyes=0.8, brow=0.5, mouth=0.0,
                  arm_l=(50, 40), arm_r=(20, 60), fist_r=0.5, breath=0.4)
    return cam(im, 1.04 + 0.08 * clamp(tt / 6.5), 540, 1120)


def shot_photo(t):
    tt = t - 31.0
    im = plate(bg_room)
    im = Image.blend(im.convert("RGB"), Image.new("RGB", im.size, (10, 9, 12)), 0.35).convert("RGBA")
    im = candle_glow(im, 540, 760, 520, 0.9)
    im = photo_frame(im, 540, 720, s=0.95, blur=0.0)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    B.draw(lay, (W // 2, 1130), "পায়েলের ছেলে · দুই বছরের", 42, (250, 240, 226),
           weight=800, anchor="ma")
    im.alpha_composite(lay)
    im = cel.draw(im, cel.CHAR["nisha"], x=540, ground=2120, scale=1.30,
                  tilt=0.10, turn=0.04, eyes=1.0, brow=-0.25, mouth=0.1, mshape="OO",
                  sweat=0.25, sweat_ph=t, arm_l=(30, 52), arm_r=(-26, 48))
    return cam(im, 1.05 + 0.08 * clamp(tt / 6.5), 540, 1160)


def shot_choice(t):
    tt = t - 37.5
    im = Image.new("RGBA", (W, H), (8, 7, 10, 255))
    d = ImageDraw.Draw(im)
    a1 = clamp((tt - 0.3) / 0.5)
    B.draw(im, (W // 2, 210), "তুমি হলে কী করতে?", 62, (246, 244, 248), weight=800, anchor="ma")
    # দুটি কার্ড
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
        dl.rounded_rectangle([x0, y0, x1, y0 + 270], radius=28, fill=(18, 17, 22, 246),
                             outline=col + (245,), width=6)
        dl.rounded_rectangle([x0 + 30, y0 + 30, x0 + 130, y0 + 130], radius=18, fill=col + (255,))
        en(lay, (x0 + 80, y0 + 54), tag, 56, (255, 250, 250), 0, 255)
        B.draw(lay, (x0 + 168, y0 + 44), head, 54, (246, 244, 248), weight=800, anchor="la")
        for li, ln in enumerate(sub):
            B.draw(lay, (x0 + 170, y0 + 146 + li * 56), ln, 36, (202, 196, 204),
                   weight=700, anchor="la")
        if ap < 0.999:
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * ap)))
        im.alpha_composite(lay)
    if tt > 1.9:
        B.draw(im, (W // 2, 1330), "কমেন্টে লেখো — A নাকি B", 56, GOLD, weight=800, anchor="ma")
    return vignette(im.convert("RGB"), 0.8).convert("RGBA")


def shot_loop(t):
    tt = t - LOOP
    im = Image.new("RGBA", (W, H), (255, 255, 255, 255))
    # ঝলক
    if tt < 0.22:
        return im
    im = plate(bg_room).convert("RGBA")
    im = Image.blend(im.convert("RGB"), Image.new("RGB", im.size, (8, 8, 10)), 0.55).convert("RGBA")
    scr = screen_notif(t, show_banner=clamp((tt - 0.18) / 0.35))
    im = phone(im, 540, 1080, s=1.02, screen=scr, glow=0.9 + 0.4 * (1 - clamp(tt / 0.6)), rim=0.8)
    # প্রথম ফ্রেমে ফিরে কাট (হুবহু ফ্রেম ০ — নিখুঁত লুপ)
    if tt >= 1.20:
        return shot_sms(tt - 1.20)   # শুরুর ফ্রেমগুলোই আবার — লুপে সেলাই অদৃশ্য
    return cam(im, 1.04, 540, 1000)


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
    im = vignette(im.convert("RGB"), 0.72).convert("RGBA")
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
