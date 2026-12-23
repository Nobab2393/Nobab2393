"""op_film.py — "অপারেশনের টাকা ও ভাবীর মেসেজ" · ৪৫.০ s · 1080×1920

    python3 op_film.py          # → build/operation-story.mp4
    python3 op_film.py qa       # /tmp/opq/f*.png
    python3 op_film.py thumb    # build/operation-thumb.png
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

import bntext as B
import bk_film as K
import cel
from dd_film import BUILD, clamp, ff, vignette
from rz2_film import EN, cam, en

FPS, SR = 24, 48000
W, H = 1080, 1920
DUR = 45.0
NFR = int(DUR * FPS)
INK = (18, 16, 20)
RED = (214, 54, 48)
GOLD = (255, 206, 64)
WAV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "operation", "w")

cel.CHAR.update({
    "riyad": dict(skin=(228, 182, 148), hair=(34, 28, 32), shirt=(52, 70, 108),
                  pant=(48, 46, 54), shoe=(34, 32, 38), style=None),
    "bhabi": dict(skin=(222, 174, 140), hair=(36, 28, 32), shirt=(150, 62, 84),
                  pant=(120, 48, 68), shoe=(52, 40, 44), style="long", scarf=(206, 96, 110)),
    "bhaiya": dict(skin=(198, 148, 110), hair=(28, 24, 26), shirt=(222, 132, 52),
                   pant=(92, 98, 110), shoe=(46, 42, 40), style=None, beard=(30, 26, 26)),
    "shoshur": dict(skin=(206, 164, 132), hair=(150, 146, 142), shirt=(182, 176, 164),
                    pant=(70, 68, 72), shoe=(44, 40, 40), style=None, beard=(140, 136, 132)),
    "fiancee": dict(skin=(238, 196, 164), hair=(42, 32, 36), shirt=(196, 118, 148),
                    pant=(150, 90, 110), shoe=(60, 44, 48), style="long"),
})


def load(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def span(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    return (idx[0] / SR, idx[-1] / SR) if len(idx) else (0.0, 0.0)


# ------------------------------------------------------------------ সময়রেখা
BASE = {"o1": 0.15, "o2": 5.52, "o3": 13.96, "o4": 22.82, "o5": 29.36, "o6": 36.50}
ORDER = ["o1", "o2", "o3", "o4", "o5", "o6"]
AUD = {c: load(os.path.join(WAV, c + ".wav")) for c in ORDER}
SPAN = {c: span(AUD[c]) for c in ORDER}
LEN = {c: SPAN[c][1] - SPAN[c][0] for c in ORDER}

VO, _prev = {}, 0.0
for c in ORDER:
    st = max(BASE[c], _prev + 0.10)
    VO[c] = st
    _prev = st + LEN[c]
VEND = {c: VO[c] + LEN[c] for c in ORDER}
TAIL = _prev + 1.15
DUR_REAL = max(DUR, TAIL)

SHOTS = [(0.0, "hook"), (VO["o2"] - 0.10, "dubai"), (7.80, "hospital"),
         (10.90, "bank"), (VO["o3"] - 0.10, "balcony"), (17.60, "peek"),
         (20.60, "trace"), (25.30, "dilemma"), (30.41, "fiancee"),
         (34.21, "choice"), (DUR - 2.00, "loop")]


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-6:
            cur = s
    return cur[1]


# ------------------------------------------------------------------ ব্যাকগ্রাউন্ড
def bg_dubai():
    """দুবাইয়ের কনস্ট্রাকশন সাইট, দুপুর।"""
    im = Image.new("RGB", (W, H), (236, 186, 128))
    d = ImageDraw.Draw(im)
    for y in range(0, 1180, 6):
        k = y / 1180
        d.rectangle([0, y, W, y + 6],
                    fill=(int(244 - 34 * k), int(196 - 44 * k), int(140 - 40 * k)))
    # সূর্য
    im = K._glow_add(im, 860, 210, 260, (255, 236, 186), 0.85)
    d.ellipse([812, 162, 908, 258], fill=(255, 246, 216))
    # দূরের ক্রেন ও বিল্ডিং
    for x, w2, h2 in ((40, 120, 380), (200, 90, 300), (700, 150, 470), (880, 110, 340)):
        d.rectangle([x, 1180 - h2, x + w2, 1180], fill=(196, 158, 122))
        for yy in range(1180 - h2, 1180, 46):
            d.line([(x, yy), (x + w2, yy)], fill=(180, 142, 108), width=3)
    d.line([(640, 180), (640, 1180)], fill=(150, 112, 80), width=14)
    d.line([(240, 180), (1010, 180)], fill=(150, 112, 80), width=12)
    d.line([(640, 180), (240, 180)], fill=(150, 112, 80), width=8)
    # স্ক্যাফোল্ডিং
    for x in (60, 300):
        for yy in range(700, 1560, 96):
            d.line([(x, yy), (x + 210, yy)], fill=(126, 96, 66), width=8)
        d.line([(x, 700), (x, 1560)], fill=(126, 96, 66), width=10)
        d.line([(x + 210, 700), (x + 210, 1560)], fill=(126, 96, 66), width=10)
    # মাটি + বালি
    d.rectangle([0, 1560, W, H], fill=(196, 160, 116))
    rng = np.random.default_rng(3)
    for _ in range(140):
        x, y = rng.uniform(0, W), rng.uniform(1570, H)
        d.ellipse([x, y, x + rng.uniform(8, 30), y + rng.uniform(4, 12)],
                  fill=(184, 148, 106))
    d.line([(0, 1560), (W, 1560)], fill=(168, 132, 96), width=6)
    im = K._glow_add(im, 540, 900, 620, (255, 214, 150), 0.22)
    return im


def bg_hospital():
    """ল্যাবএইড — হাসপাতালের করিডোর, ফ্লোরেসেন্ট আলো।"""
    im = Image.new("RGB", (W, H), (216, 222, 224))
    d = ImageDraw.Draw(im)
    for y in range(0, 1300, 6):
        k = y / 1300
        d.rectangle([0, y, W, y + 6], fill=(int(224 - 30 * k), int(230 - 28 * k), int(232 - 26 * k)))
    # দেয়ালের প্যানেল
    for x in range(0, W, 180):
        d.line([(x, 0), (x, 1300)], fill=(206, 214, 216), width=3)
    d.rectangle([0, 1300, W, H], fill=(176, 186, 190))
    d.line([(0, 1300), (W, 1300)], fill=(150, 160, 164), width=8)
    # দরজা + সাইন
    d.rectangle([640, 520, 980, 1300], fill=(198, 208, 210), outline=(140, 150, 154), width=7)
    d.rectangle([672, 552, 948, 1268], fill=(186, 200, 204), outline=(160, 172, 176), width=4)
    d.rectangle([250, 330, 610, 470], fill=(232, 236, 238), outline=(150, 160, 164), width=6)
    B.draw(im, (430, 352), "কার্ডিয়াক সার্জারি", 40, (40, 60, 84), weight=800, anchor="ma")
    B.draw(im, (430, 412), "ওপেন হার্ট", 32, (90, 106, 124), weight=700, anchor="ma")
    # ফ্লোরেসেন্ট টিউব
    for x in (170, 560, 900):
        d.rectangle([x, 96, x + 200, 128], fill=(252, 254, 250), outline=(206, 214, 216), width=4)
        im = K._glow_add(im, x + 100, 150, 300, (255, 255, 244), 0.30)
    return im


def bg_balcony():
    """লোডশেডিং — গ্রিল করা বারান্দা, রাতের শহর।"""
    im = Image.new("RGB", (W, H), (12, 14, 22))
    d = ImageDraw.Draw(im)
    for y in range(0, 1180, 6):
        k = y / 1180
        d.rectangle([0, y, W, y + 6], fill=(int(14 + 10 * k), int(16 + 10 * k), int(24 + 12 * k)))
    # শহরের আলো (ঝাপসা)
    rng = np.random.default_rng(9)
    city = Image.new("RGB", (W, H), (0, 0, 0))
    dc = ImageDraw.Draw(city)
    for bx in range(-40, W + 80, 108):                 # বাড়ির ছায়া
        hgt = rng.uniform(380, 760)
        dc.rectangle([bx, 1180 - hgt, bx + 100, 1180], fill=(16, 20, 30))
    for _ in range(300):                                # জানালার আলো
        x, y = rng.uniform(0, W), rng.uniform(620, 1160)
        dc.rectangle([x, y, x + rng.uniform(5, 12), y + rng.uniform(5, 10)],
                     fill=(214, 182, 116))
    im = ImageChops.screen(im, city.filter(ImageFilter.GaussianBlur(4)).point(
        lambda v: int(v * 0.62)))
    # গ্রিল
    for x in range(80, W, 96):
        d.rectangle([x, 560, x + 12, 1300], fill=(28, 30, 38))
    d.rectangle([60, 548, W - 60, 572], fill=(34, 36, 44))
    d.rectangle([60, 1284, W - 60, 1308], fill=(34, 36, 44))
    d.rectangle([0, 1300, W, H], fill=(20, 21, 27))
    d.line([(0, 1300), (W, 1300)], fill=(12, 12, 16), width=6)
    # লুকানো আলো (দরজার ফাঁক)
    im = K._glow_add(im, 120, 1200, 300, (255, 176, 96), 0.16)
    return im


def plate(fn):
    key = fn.__name__
    if key not in _PL:
        _PL[key] = fn().convert("RGB")
    return _PL[key].copy().convert("RGBA")


_PL = {}


# ------------------------------------------------------------------ স্ক্রিন
def s_bkash50(t, ref="কালকের রাতটা দারুণ ছিলো জানু", amt="BDT 50,000"):
    sw, sh = 576, 1196
    scr = Image.new("RGBA", (sw, sh), (247, 246, 244, 255))
    d = ImageDraw.Draw(scr)
    d.rectangle([0, 0, sw, 64], fill=(255, 255, 255, 255))
    K.enl(scr, 44, 18, "11:52", 30, (40, 40, 46), 0)
    K.enr(scr, sw - 34, 18, "4G  ▮", 26, (40, 40, 46), 0)
    d.rectangle([0, 64, sw, 226], fill=(226, 19, 110, 255))
    en(scr, (sw / 2, 92), "bKash", 54, (255, 255, 255), 2)
    B.draw(scr, (sw / 2, 160), "ট্রানজেকশন সফল", 32, (255, 240, 246), weight=700, anchor="ma")
    d.ellipse([sw / 2 - 74, 286, sw / 2 + 74, 434], fill=(34, 160, 96, 255))
    d.line([(sw / 2 - 32, 362), (sw / 2 - 6, 390), (sw / 2 + 36, 334)], fill=(255, 255, 255), width=14)
    en(scr, (sw / 2, 486), amt, 60, (28, 26, 32), 0)
    B.draw(scr, (sw / 2, 552), "সফলভাবে পাঠানো হয়েছে", 30, (90, 86, 92), weight=700, anchor="ma")
    rows = [("To", "01XXX-XXXXXX"), ("Reference", None), ("Date", "Today, 11:50 PM"),
            ("From", "01XXX-XXXXXX")]
    y = 632
    for k2, v2 in rows:
        d.line([(54, y - 14), (sw - 54, y - 14)], fill=(228, 224, 220), width=3)
        K.enl(scr, 54, y, k2, 28, (120, 116, 122), 0)
        if k2 == "Reference":
            q = "“" + ref + "”"
            words, lines, cur = q.split(), [], []
            for wd in words:
                if B.width(" ".join(cur + [wd]), 24) > sw - 150 and cur:
                    lines.append(" ".join(cur)); cur = [wd]
                else:
                    cur.append(wd)
            if cur:
                lines.append(" ".join(cur))
            for li, ln in enumerate(lines[:2]):
                B.draw(scr, (54, y + 36 + li * 32), ln, 24, (176, 30, 80),
                       weight=700, anchor="la")
        elif v2:
            K.enr(scr, sw - 54, y, v2, 28, (34, 32, 38), 0)
        y += 116
    return scr


def s_bank(t, bal="BDT 10,00,000"):
    sw, sh = 576, 1196
    scr = Image.new("RGBA", (sw, sh), (14, 20, 34, 255))
    d = ImageDraw.Draw(scr)
    d.rectangle([0, 0, sw, 64], fill=(10, 16, 28, 255))
    K.enl(scr, 44, 18, "10:04", 30, (200, 210, 226), 0)
    K.enr(scr, sw - 34, 18, "4G  ▮", 26, (200, 210, 226), 0)
    d.rectangle([0, 64, sw, 96], fill=(20, 30, 50, 255))
    B.draw(scr, (36, 74), "DUTCH-BANGLA BANK", 26, (140, 190, 240), weight=800, anchor="la")
    d.rounded_rectangle([24, 140, sw - 24, 400], radius=22, fill=(20, 34, 56, 255),
                        outline=(46, 78, 116), width=4)
    B.draw(scr, (48, 166), "অ্যাকাউন্ট", 28, (130, 168, 208), weight=700, anchor="la")
    B.draw(scr, (48, 206), "রোকসানা আক্তার", 40, (238, 244, 252), weight=800, anchor="la")
    B.draw(scr, (48, 268), "বর্তমান ব্যালান্স", 26, (130, 168, 208), weight=700, anchor="la")
    en(scr, (sw / 2, 306), bal, 52, (255, 232, 150), 0)
    B.draw(scr, (48, 366), "A/C: 102.114.XXXX", 26, (120, 154, 190), weight=700, anchor="la")
    # ট্রানজেকশন লিস্ট
    items = [("bKash · 50,000", "- 50,000", (255, 120, 120)),
             ("Hospital · Advance", "- 3,00,000", (255, 120, 120)),
             ("Remittance · Dubai", "+ 10,00,000", (140, 240, 170))]
    yy = 440
    for lab, amt2, col in items:
        d.line([(30, yy), (sw - 30, yy)], fill=(34, 58, 88), width=2)
        B.draw(scr, (40, yy + 24), lab, 27, (222, 232, 244), weight=700, anchor="la")
        K.enr(scr, sw - 40, yy + 22, amt2, 26, col, 0)
        yy += 104
    return scr


def s_trace(t, stage=1.0):
    sw, sh = 576, 1196
    scr = Image.new("RGBA", (sw, sh), (12, 14, 20, 255))
    d = ImageDraw.Draw(scr)
    d.rectangle([0, 0, sw, 64], fill=(8, 10, 16, 255))
    K.enl(scr, 44, 18, "11:58", 30, (198, 206, 222), 0)
    K.enr(scr, sw - 34, 18, "4G  ▮", 26, (198, 206, 222), 0)
    # সার্চ বার
    d.rounded_rectangle([28, 96, sw - 28, 176], radius=40, fill=(26, 30, 42),
                        outline=(56, 64, 84), width=3)
    en(scr, (sw / 2, 114), "01XXX-XXXXXX", 34, (230, 236, 246), 0)
    B.draw(scr, (40, 200), "ফলাফল", 26, (140, 150, 172), weight=700, anchor="la")
    # কার্ড
    a = clamp(stage)
    lay = Image.new("RGBA", scr.size, (0, 0, 0, 0))
    dl = ImageDraw.Draw(lay)
    dl.rounded_rectangle([28, 246, sw - 28, 620], radius=24, fill=(24, 28, 40, 255),
                         outline=(210, 62, 56) if a > 0.5 else (56, 64, 84), width=5)
    dl.ellipse([56, 276, 156, 376], fill=(48, 56, 74))
    B.draw(lay, (96, 300), "ক", 56, (180, 196, 220), weight=800, anchor="ma")
    B.draw(lay, (186, 286), "MD. ABDUL KARIM", 34, (238, 242, 250), weight=800, anchor="la")
    B.draw(lay, (186, 334), "৫২ বছর · মিরপুর ১১", 28, (150, 162, 184), weight=700, anchor="la")
    B.draw(lay, (186, 384), "১২ বার কল · গত ৬ মাস", 26, (120, 132, 156), weight=700, anchor="la")
    if a > 0.35:
        # লাল স্ট্যাম্প
        st = Image.new("RGBA", scr.size, (0, 0, 0, 0))
        ds = ImageDraw.Draw(st)
        ds.rounded_rectangle([236, 430, 556, 574], radius=14, outline=(224, 48, 44, 255), width=8)
        B.draw(st, (396, 452), "হবু শ্বশুর!", 54, (224, 48, 44), weight=800, anchor="ma")
        rot = st.rotate(-6, center=(396, 502), resample=Image.BICUBIC)
        if a < 0.999:
            rot.putalpha(rot.getchannel("A").point(lambda v: int(v * a)))
        lay.alpha_composite(rot)
    if stage < 0.999:
        lay.putalpha(lay.getchannel("A").point(lambda v: int(v * min(1.0, stage * 1.4))))
    scr.alpha_composite(lay)
    return scr


def s_call(t):
    """ইনকামিং কল — বড় ভাই, দুবাই।"""
    sw, sh = 576, 1196
    scr = Image.new("RGBA", (sw, sh), (10, 14, 22, 255))
    d = ImageDraw.Draw(scr)
    for y in range(0, sh, 4):
        k = y / sh
        d.rectangle([0, y, sw, y + 4], fill=(int(12 + 10 * k), int(18 + 12 * k), int(30 + 16 * k)))
    B.draw(scr, (sw / 2, 120), "ইনকামিং কল", 28, (150, 170, 198), weight=700, anchor="ma")
    d.ellipse([sw / 2 - 92, 190, sw / 2 + 92, 374], fill=(70, 96, 130), outline=(120, 160, 210), width=5)
    B.draw(scr, (sw / 2, 236), "ভাই", 64, (226, 236, 250), weight=800, anchor="ma")
    B.draw(scr, (sw / 2, 420), "বড় ভাই", 46, (238, 244, 252), weight=800, anchor="ma")
    B.draw(scr, (sw / 2, 486), "+971 5X XXX XXXX · Dubai", 28, (150, 170, 198), weight=700, anchor="ma")
    # সবুজ বোতাম (ঝলক)
    f = 1.0 if math.sin(t * 5.0) > -0.2 else 0.75
    d.ellipse([sw / 2 - 96, 780, sw / 2 + 96, 972], fill=(int(40 * f + 18), int(180 * f + 30),
                                                          int(90 * f + 24)))
    d.line([(sw / 2 - 34, 876), (sw / 2 - 10, 844), (sw / 2 + 34, 900)],
           fill=(255, 255, 255), width=16)
    B.draw(scr, (sw / 2, 1000), "স্লাইড করে রিসিভ করুন", 26, (150, 170, 198), weight=700, anchor="ma")
    return scr


# ------------------------------------------------------------------ প্রপ
def prescription(im, cx, cy, s=1.0, reveal=1.0):
    w2, h2 = 760 * s, 980 * s
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([cx - w2 / 2 + 18 * s, cy - h2 / 2 + 26 * s,
                                          cx + w2 / 2 + 18 * s, cy + h2 / 2 + 26 * s],
                                         radius=18, fill=(0, 0, 0, 130))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(24 * s)))
    lay = Image.new("RGBA", (int(w2), int(h2)), (250, 250, 246, 255))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([0, 0, w2 - 1, h2 - 1], radius=int(14 * s), outline=(196, 200, 196),
                        width=max(3, int(5 * s)))
    d.rectangle([0, 0, w2, 150 * s], fill=(232, 240, 244))
    B.draw(lay, (40 * s, 34 * s), "LabAid Specialized Hospital", int(38 * s), (26, 62, 96),
           weight=800, anchor="la")
    B.draw(lay, (40 * s, 84 * s), "ধানমন্ডি, ঢাকা · কার্ডিয়াক সার্জারি ইউনিট", int(26 * s),
           (70, 96, 120), weight=700, anchor="la")
    rows = [("রোগী", "রহিমা বেগম · ৬২"), ("ধরন", "Open Heart Surgery (CABG)"),
            ("তারিখ", "১২ রমজান"), ("ডাক্তার", "ডা. এ কে এম শফিক")]
    y = 200 * s
    for k2, v2 in rows:
        B.draw(lay, (44 * s, y), k2, int(26 * s), (110, 118, 126), weight=700, anchor="la")
        B.draw(lay, (210 * s, y - 4 * s), v2, int(30 * s), (30, 34, 40), weight=800, anchor="la")
        y += 84 * s
    d.line([(44 * s, y + 6 * s), (w2 - 44 * s, y + 6 * s)], fill=(206, 210, 206),
           width=max(2, int(3 * s)))
    B.draw(lay, (44 * s, y + 34 * s), "আনুমানিক খরচ", int(28 * s), (110, 118, 126),
           weight=700, anchor="la")
    K.enl(lay, 300 * s, y + 28 * s, "BDT 10,00,000", int(40 * s), (26, 30, 36), 0)
    B.draw(lay, (44 * s, y + 110 * s), "অ্যাডভান্স জমা", int(28 * s), (110, 118, 126),
           weight=700, anchor="la")
    K.enl(lay, 300 * s, y + 104 * s, "BDT 3,00,000", int(40 * s), (176, 40, 44), 0)
    if reveal < 0.999:
        hh = int(h2 * (1 - clamp(reveal)))
        lay.paste((0, 0, 0, 0), (0, int(h2) - hh, int(w2), int(h2)))
    im.alpha_composite(lay, (int(cx - w2 / 2), int(cy - h2 / 2)))
    return im


def wedding_card(im, cx, cy, s=1.0):
    w2, h2 = 520 * s, 700 * s
    lay = Image.new("RGBA", (int(w2), int(h2)), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([0, 0, w2 - 1, h2 - 1], radius=int(12 * s), fill=(252, 244, 226),
                        outline=(158, 122, 70), width=max(4, int(8 * s)))
    d.rounded_rectangle([18 * s, 18 * s, w2 - 18 * s, h2 - 18 * s], radius=int(8 * s),
                        outline=(206, 168, 108), width=max(2, int(4 * s)))
    B.draw(lay, (w2 / 2, 60 * s), "বিবাহ", int(46 * s), (150, 60, 52), weight=800, anchor="ma")
    B.draw(lay, (w2 / 2, 130 * s), "রিয়াদ", int(52 * s), (120, 40, 60), weight=800, anchor="ma")
    B.draw(lay, (w2 / 2, 200 * s), "×", int(40 * s), (170, 120, 80), weight=800, anchor="ma")
    B.draw(lay, (w2 / 2, 250 * s), "সুমাইয়া", int(52 * s), (120, 40, 60), weight=800, anchor="ma")
    B.draw(lay, (w2 / 2, 340 * s), "১৫ রমজান · বেলা ১২টা", int(30 * s), (110, 86, 60),
           weight=700, anchor="ma")
    B.draw(lay, (w2 / 2, 396 * s), "মিরপুর কমিউনিটি সেন্টার", int(26 * s), (130, 104, 74),
           weight=700, anchor="ma")
    d.line([(60 * s, 470 * s), (w2 - 60 * s, 470 * s)], fill=(206, 168, 108), width=3)
    B.draw(lay, (w2 / 2, 500 * s), "দুই পরিবারের সম্মতিতে", int(24 * s), (140, 110, 78),
           weight=700, anchor="ma")
    im.alpha_composite(lay, (int(cx - w2 / 2), int(cy - h2 / 2)))
    return im


# ------------------------------------------------------------------ শট
def darkroom(t, k=0.55):
    im = K.room(t, dark=k, lamp_k=0.0, rain_k=0.7, dust_k=0.8)
    return im


def shot_hook(t):
    tt = t
    im = darkroom(t, 0.62)
    im = K._glow_add(im.convert("RGB"), 430, 980, 720, (120, 168, 236), 0.22).convert("RGBA")
    # রিয়াদের মুখ (ডান দিকে, ফোনের আলোয়)
    im = K.actor(im, cel.CHAR["riyad"], x=812, ground=2020, scale=1.62,
                 tint=(150, 186, 240), tint_k=0.16, hit_at=(430, 980), cool=(112, 132, 186),
                 eyes=0.95 * K.blink(t, 0.6, 3.2), brow=-0.5, mouth=0.10, mshape="OO",
                 tilt=0.10, turn=-0.24, head_drop=4, sway=1.6 * math.sin(t * 0.9),
                 breath=0.45 + 0.45 * math.sin(t * 1.9),
                 sweat=0.45, sweat_ph=t, arm_l=(12, 20), arm_r=(-30, 54),
                 fist_l=0.3, fist_r=0.6, shadow=0.5, shadow_w=320)
    # ফোন — বিকাশ ৫০ হাজার
    jx = int(3 * math.sin(t * 42.0) * max(0.0, 1 - t / 0.7))
    im = K.phone(im, 386 + jx, 1032, s=0.86, screen=s_bkash50(t), glow=1.0, angle=4.0, rim=0.95)
    # লাল হেডলাইন
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    a = clamp(t / 0.5)
    d.rounded_rectangle([20, 96, W - 20, 366], radius=24, fill=(12, 8, 10, int(200 * a)))
    pulse = 1.0 + 0.05 * math.sin(t * 7.0)
    B.draw(lay, (W / 2, 126), "বিকাশে ৫০ হাজার...", int(68 * pulse), (255, 78, 62), weight=800, anchor="ma")
    B.draw(lay, (W / 2, 230), "“কালকের রাতটা ভুলব না!”", 58, (255, 246, 238),
           weight=800, anchor="ma")
    if a < 0.999:
        lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
    im.alpha_composite(lay)
    return cam(im, 1.04 + 0.06 * K.ease(tt / 6.0), 540, 1060)


def shot_dubai(t):
    tt = t - S0["dubai"]
    im = plate(bg_dubai)
    lay0 = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d0 = ImageDraw.Draw(lay0)
    # দূরের দুবাই স্কাইলাইন
    sk = [(0, 1560, 90, 300), (70, 1500, 70, 360), (130, 1600, 110, 260),
          (230, 1470, 60, 390), (280, 1560, 120, 300), (390, 1520, 80, 340),
          (455, 1440, 46, 420), (492, 1500, 96, 360), (580, 1560, 70, 300),
          (640, 1490, 120, 370), (750, 1580, 90, 280), (830, 1520, 110, 340),
          (930, 1560, 150, 300)]
    for x, y, w, h in sk:
        d0.rectangle([x, y, x + w, y + h], fill=(214, 186, 168, 255))
    # বুর্জ খলিফা
    d0.polygon([(430, 1440), (455, 1180), (470, 1290), (487, 1440)], fill=(206, 178, 162, 255))
    # ক্রেন
    d0.line([(1010, 1900), (1010, 980)], fill=(150, 116, 86, 255), width=14)
    d0.line([(820, 1000), (1080, 1020)], fill=(150, 116, 86, 255), width=10)
    d0.line([(1010, 980), (860, 1010)], fill=(150, 116, 86, 255), width=6)
    d0.line([(900, 1006), (900, 1300)], fill=(130, 100, 76, 255), width=4)
    d0.rectangle([880, 1300, 920, 1330], fill=(120, 92, 70, 255))
    # ভারা (স্ক্যাফোল্ড)
    for xx in (60, 250, 760, 980):
        d0.line([(xx, 880), (xx, 1900)], fill=(150, 118, 88, 210), width=9)
    for yy in (1020, 1240, 1460, 1680):
        d0.line([(40, yy), (1010, yy)], fill=(150, 118, 88, 150), width=6)
    im.alpha_composite(lay0)
    im = K._glow_add(im.convert("RGB"), 700, 1500, 900, (255, 232, 190), 0.20).convert("RGBA")
    # তাপ কাঁপা
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    im = K.dust(im, t, 0.6, (255, 236, 196))
    im = K.actor(im, cel.CHAR["bhaiya"], x=470, ground=1860, scale=1.46,
                 tint=(255, 246, 214), tint_k=0.22, hit_at=(860, 210), cool=(180, 170, 190),
                 eyes=0.9 * K.blink(t, 1.4, 3.6), brow=0.3, mouth=0.0, mshape="closed",
                 tilt=-0.04, turn=0.12, sway=2.4 * math.sin(t * 0.8),
                 breath=0.5 + 0.5 * math.sin(t * 2.1),
                 arm_l=(14, 26), arm_r=(-58, 62), fist_l=0.35, fist_r=0.5,
                 shadow=0.55, shadow_w=300, back_shadow=0.20)
    # হেলমেট
    g, sc = 1860, 1.46
    hy = g - 602 * sc
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    hr = 104 * sc
    d.ellipse([470 - 1.24 * hr, hy - 1.44 * hr, 470 + 1.24 * hr, hy - 0.50 * hr],
              fill=(246, 198, 44), outline=INK, width=7)
    d.rectangle([470 - 1.46 * hr, hy - 0.58 * hr, 470 + 1.46 * hr, hy - 0.34 * hr],
                fill=(214, 166, 32), outline=INK, width=6)
    d.line([(470, hy - 1.40 * hr), (470, hy - 0.54 * hr)], fill=(206, 158, 30), width=5)
    im.alpha_composite(lay)
    return cam(im, 1.06 + 0.07 * K.ease(tt / 3.4), 520, 1140)


def shot_hospital(t):
    tt = t - S0["hospital"]
    if tt > 2.00:
        return shot_hospital_bed(t)
    im = plate(bg_hospital)
    im = K.dust(im, t, 0.35, (255, 255, 255))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, 1490, W, H], fill=(96, 104, 108, 255))
    d.line([(0, 1490), (W, 1490)], fill=(70, 78, 82, 255), width=8)
    im.alpha_composite(lay)
    im = prescription(im, 540, 982, s=1.10, reveal=clamp((tt - 0.10) / 0.55))
    return cam(im, 1.03 + 0.05 * K.ease(tt / 1.8), 540, 1000)


def shot_hospital_bed(t):
    """মা — বিছানায় শুয়ে, অক্সিজেন, মনিটর (ক্লোজ)।"""
    tt = t - (S0["hospital"] + 2.00)
    im = plate(bg_hospital)
    im = im.filter(ImageFilter.GaussianBlur(5.0))
    im = K._glow_add(im.convert("RGB"), 540, 760, 660, (198, 226, 240), 0.30).convert("RGBA")
    # মাথার পেছনের বালিশ
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([190, 590, 790, 1120], radius=120, fill=(240, 246, 250),
                        outline=(186, 198, 210), width=6)
    im.alpha_composite(lay)
    im = K.actor(im, cel.CHAR["ma"], x=470, ground=1500, scale=1.62,
                 tint=(206, 228, 240), tint_k=0.22, hit_at=(540, 800), cool=(156, 168, 192),
                 eyes=0.38 * K.blink(t, 1.6, 4.4), brow=-0.18, mouth=0.04, mshape="OO",
                 tilt=0.17, turn=0.06, head_drop=10 + 1.6 * math.sin(t * 1.3),
                 breath=0.35 + 0.35 * math.sin(t * 1.5), sway=0.6 * math.sin(t * 0.6),
                 arm_l=(6, 12), arm_r=(-6, 12), fist_l=0.15, fist_r=0.15, shadow=0.0)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    # কম্বল (বুকের নিচ থেকে ফ্রেমের নিচ পর্যন্ত)
    d.rounded_rectangle([-40, 1360, W + 40, H + 40], radius=36, fill=(206, 222, 234),
                        outline=(158, 176, 190), width=7)
    d.rounded_rectangle([-20, 1364, W + 20, 1436], radius=30, fill=(232, 241, 247))
    for k3 in range(9):
        d.line([(70 + k3 * 128, 1440), (40 + k3 * 128, 1930)], fill=(190, 208, 222), width=5)
    # অক্সিজেন ক্যানুলা
    d.line([(470 - 30, 930), (470 - 92, 1000), (470 - 60, 1080)], fill=(206, 240, 236), width=7)
    d.line([(470 - 92, 1000), (470 - 150, 1012)], fill=(206, 240, 236), width=7)
    im.alpha_composite(lay)
    # মনিটর (ডান-উপরে)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([700, 470, 1040, 690], radius=18, fill=(10, 16, 22), outline=(92, 112, 126), width=6)
    for k3 in range(32):
        x = 716 + k3 * 9
        y = 588 - (62 if k3 % 8 in (1, 2) else 0)
        d.line([(x, 588), (x + 9, y)], fill=(120, 240, 180), width=5)
    B.draw(lay, (716, 492), "72 bpm", 28, (140, 240, 190), weight=700, anchor="la")
    B.draw(lay, (716, 636), "SpO2  94", 28, (150, 210, 250), weight=700, anchor="la")
    im.alpha_composite(lay)
    return cam(im, 1.06 + 0.07 * K.ease(tt / 1.4), 500, 980)


def shot_shoshur(t):
    """হবু শ্বশুর — নিজের ঘরে, ফোনে ভাবীর মেসেজ পড়ে হাসছে।"""
    tt = t - (VO["o4"] + 1.9)
    im = K.room(t, dark=0.55, lamp_k=0.0, rain_k=0.4, dust_k=0.8).convert("RGBA")
    im = K._glow_add(im.convert("RGB"), 520, 1000, 620, (120, 168, 236), 0.20).convert("RGBA")
    im = K.actor(im, cel.CHAR["shoshur"], x=470, ground=1930, scale=1.52,
                 tint=(150, 186, 240), tint_k=0.16, hit_at=(520, 1000), cool=(112, 132, 186),
                 eyes=0.55 * K.blink(t, 2.2, 3.4), brow=0.25, mouth=0.35, mshape="EE",
                 tilt=-0.13, turn=-0.16, head_drop=15,
                 breath=0.5 + 0.5 * math.sin(t * 2.0), sway=1.6 * math.sin(t * 1.1),
                 arm_l=(10, 18), arm_r=(-56, 74), fist_l=0.3, fist_r=0.7, shadow=0.45)
    # হাতের ফোন
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([608, 1180, 792, 1440], radius=22, fill=(14, 14, 18),
                        outline=(78, 82, 94), width=6)
    d.rounded_rectangle([622, 1198, 778, 1422], radius=14, fill=(244, 244, 246))
    d.rectangle([622, 1198, 778, 1268], fill=(226, 19, 110))
    B.draw(lay, (700, 1212), "bKash", 28, (255, 255, 255), weight=800, anchor="ma")
    B.draw(lay, (700, 1292), "৫০,০০০", 34, (30, 28, 34), weight=800, anchor="ma")
    B.draw(lay, (700, 1356), "পাঠানো হয়েছে", 20, (110, 106, 112), weight=700, anchor="ma")
    im.alpha_composite(lay)
    return cam(im, 1.05 + 0.05 * K.ease(tt / 1.0), 520, 1120)


def shot_fiancee(t):
    """হবু স্ত্রী — বিয়ের কার্ড হাতে, কিছুই জানে না।"""
    tt = t - (VO["o5"] + 1.05)
    im = K.room(t, dark=0.42, lamp_k=0.9, rain_k=0.4, dust_k=0.9).convert("RGBA")
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, 1520, W, H], fill=(64, 46, 36, 255))
    d.line([(0, 1520), (W, 1520)], fill=(34, 24, 20, 255), width=8)
    im.alpha_composite(lay)
    im = K.actor(im, cel.CHAR["fiancee"], x=486, ground=1770, scale=1.34,
                 tint=(255, 206, 160), tint_k=0.18, hit_at=(813, 1150), cool=(150, 150, 176),
                 eyes=0.9 * K.blink(t, 0.4, 3.2), brow=0.1, mouth=0.28, mshape="EE",
                 tilt=0.12, turn=-0.10, head_drop=8,
                 breath=0.5 + 0.5 * math.sin(t * 1.8), sway=2.0 * math.sin(t * 0.9),
                 arm_l=(30, 40), arm_r=(-26, 56), fist_l=0.5, fist_r=0.45, shadow=0.5)
    im = wedding_card(im, 700, 1470, s=0.54)
    return cam(im, 1.04 + 0.05 * K.ease(tt / 2.5), 540, 1240)


def shot_bank(t):
    tt = t - S0["bank"]
    im = darkroom(t, 0.50)
    im = K._glow_add(im.convert("RGB"), 690, 1000, 700, (110, 160, 230), 0.20).convert("RGBA")
    im = K.actor(im, cel.CHAR["bhabi"], x=352, ground=1960, scale=1.30,
                 tint=(140, 178, 238), tint_k=0.14, hit_at=(690, 1000), cool=(114, 134, 188),
                 eyes=0.92 * K.blink(t, 2.1, 3.5), brow=0.1, mouth=0.16, mshape="OO",
                 tilt=0.10, turn=0.22, sway=2.2 * math.sin(t * 0.7),
                 breath=0.5 + 0.5 * math.sin(t * 1.8),
                 arm_l=(14, 24), arm_r=(-22, 40), fist_l=0.32, fist_r=0.4,
                 shadow=0.5, shadow_w=320, back_shadow=0.16)
    im = K.phone(im, 792, 1010, s=0.70, screen=s_bank(t), glow=0.95, angle=-3.0, rim=0.9)
    return cam(im, 1.03 + 0.06 * K.ease(tt / 3.4), 540, 1120)


def shot_balcony(t):
    tt = t - S0["balcony"]
    im = plate(bg_balcony)
    im = K.dust(im, t, 0.7, (210, 224, 255))
    # ভাবী — ফোন কানে, ফিসফিস
    beim = Image.new("RGBA", im.size, (0, 0, 0, 0))
    K.actor(beim, cel.CHAR["bhabi"], x=330, ground=1780, scale=1.42,
            tint=(255, 196, 150), tint_k=0.10, hit_at=(120, 1200), cool=(110, 130, 180),
            eyes=0.7 * K.blink(t, 0.3, 3.9), brow=0.35, mouth=0.12, mshape="OO",
            tilt=-0.08, turn=-0.30, sway=1.8 * math.sin(t * 0.9),
            breath=0.5 + 0.5 * math.sin(t * 1.7),
            arm_l=(14, 22), arm_r=(-128, 96), fist_l=0.3, fist_r=0.85,
            shadow=0.5, shadow_w=300, back_shadow=0.15)
    im.alpha_composite(beim)
    # কানের পাশে স্ক্রিনের ঠান্ডা আলো
    im = K.face_glow(im, 250, 1010, 300, (140, 186, 246), 0.6)
    # রিয়াদ — দরজার ফাঁক থেকে উঁকি
    im = K.actor(im, cel.CHAR["riyad"], x=838, ground=1980, scale=1.30,
                 tint=(255, 196, 150), tint_k=0.08, hit_at=(120, 1200), cool=(110, 130, 180),
                 eyes=1.0 * K.blink(t, 1.7, 3.0), brow=-0.55, mouth=0.08, mshape="OO",
                 tilt=0.14, turn=0.34, head_drop=2, sway=1.2 * math.sin(t * 0.8),
                 breath=0.45 + 0.45 * math.sin(t * 1.9),
                 arm_l=(10, 18), arm_r=(-14, 26), fist_l=0.3, fist_r=0.45,
                 shadow=0.45, shadow_w=290)
    return cam(im, 1.03 + 0.06 * K.ease(tt / 5.5), 540, 1180)


def shot_peek(t):
    tt = t - S0["peek"]
    im = darkroom(t, 0.66)
    im = K._glow_add(im.convert("RGB"), 470, 960, 760, (110, 160, 230), 0.26).convert("RGBA")
    im = K.phone(im, 452, 928, s=0.84, screen=s_bkash50(t), glow=1.0, angle=-2.0, rim=1.0)
    im = K.actor(im, cel.CHAR["riyad"], x=852, ground=2080, scale=1.50,
                 tint=(150, 186, 240), tint_k=0.16, hit_at=(470, 960), cool=(112, 132, 186),
                 eyes=0.5 * K.blink(t, 2.6, 2.4), brow=0.55, mouth=0.20, mshape="OO",
                 tilt=0.16, turn=-0.30, head_drop=8,
                 sweat=0.5, sweat_ph=t, sway=1.4 * math.sin(t * 2.2),
                 breath=0.6 + 0.4 * math.sin(t * 2.6),
                 arm_l=(12, 20), arm_r=(-40, 64), fist_l=0.3, fist_r=0.6, shadow=0.45)
    return cam(im, 1.05 + 0.06 * K.ease(tt / 3.2), 520, 1000)


def shot_trace(t):
    tt = t - S0["trace"]
    if tt > 1.90:
        return shot_shoshur(t)
    im = darkroom(t, 0.66)
    im = K._glow_add(im.convert("RGB"), 700, 980, 760, (110, 160, 230), 0.24).convert("RGBA")
    im = K.actor(im, cel.CHAR["riyad"], x=210, ground=2040, scale=1.54,
                 tint=(150, 186, 240), tint_k=0.15, hit_at=(700, 980), cool=(112, 132, 186),
                 eyes=1.0 * K.blink(t, 0.9, 2.8), brow=-0.65, mouth=0.26, mshape="OO",
                 tilt=0.12, turn=0.22, head_drop=-2,
                 sweat=0.55, sweat_ph=t, sway=1.6 * math.sin(t * 1.4),
                 breath=0.55 + 0.45 * math.sin(t * 2.4),
                 arm_l=(12, 22), arm_r=(-26, 46), fist_l=0.35, fist_r=0.55, shadow=0.45)
    im = K.phone(im, 742, 990, s=0.86, screen=s_trace(t, clamp((tt - 0.55) / 0.9)),
                 glow=0.95, angle=2.0, rim=0.9)
    return cam(im, 1.02 + 0.07 * K.ease(tt / 6.5), 540, 1080)


def shot_dilemma(t):
    tt = t - S0["dilemma"]
    im = darkroom(t, 0.58)
    im = K._glow_add(im.convert("RGB"), 300, 900, 560, (255, 186, 120), 0.16).convert("RGBA")
    # টেবিল
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, 1420, W, H], fill=(58, 42, 34, 255))
    d.line([(0, 1420), (W, 1420)], fill=(30, 22, 18, 255), width=8)
    im.alpha_composite(lay)
    im = wedding_card(im, 286, 1290, s=0.80)
    # কল আসছে
    im = K.phone(im, 806, 1290, s=0.62, screen=s_call(t), glow=0.8, angle=-6.0, rim=0.85)
    # রিয়াদের কাঁপা হাত
    im = K.actor(im, cel.CHAR["riyad"], x=540, ground=1880, scale=1.10,
                 tint=(255, 200, 154), tint_k=0.10, hit_at=(300, 900), cool=(120, 132, 170),
                 eyes=0.85 * K.blink(t, 1.1, 2.6), brow=0.6, mouth=0.12, mshape="OO",
                 tilt=0.06 + 0.04 * math.sin(t * 9.0), turn=0.02,
                 head_drop=6 + 2 * math.sin(t * 3.0),
                 sway=1.8 * math.sin(t * 1.2),
                 breath=0.6 + 0.4 * math.sin(t * 2.8),
                 arm_l=(20, 40), arm_r=(-38, 70), fist_l=0.4, fist_r=0.8,
                 shadow=0.45, shadow_w=280)
    # ১/২ চিপ
    ca = clamp((tt - 3.0) / 0.5)
    if ca > 0:
        lay2 = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d2 = ImageDraw.Draw(lay2)
        for i2, (lab, col) in enumerate((("১", (176, 52, 48)), ("২", (54, 92, 150)))):
            x0 = 92 + i2 * 470
            d2.rounded_rectangle([x0, 300, x0 + 420, 392], radius=18, fill=(12, 10, 14, 220),
                                 outline=col + (255,), width=5)
            B.draw(lay2, (x0 + 210, 314), lab, 52, (250, 246, 244), weight=800, anchor="ma")
        if ca < 0.999:
            lay2.putalpha(lay2.getchannel("A").point(lambda v: int(v * ca)))
        im.alpha_composite(lay2)
    # ঘড়ির টিক
    a = clamp((tt - 0.6) / 0.5)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([W / 2 - 150, 236, W / 2 + 150, 340], radius=18, fill=(10, 8, 10, int(200 * a)))
    en(lay, (W / 2, 258), "11:58", 62, (255, 90, 72), 2)
    im.alpha_composite(lay)
    return cam(im, 1.02 + 0.07 * K.ease(tt / 8.0), 540, 1180)


def shot_choice(t):
    tt = t - S0["choice"]
    im = darkroom(t, 0.70)
    im = K.actor(im, cel.CHAR["riyad"], x=540, ground=1960, scale=1.55,
                 tint=(150, 180, 220), tint_k=0.10, hit_at=(540, 700), cool=(110, 126, 170),
                 eyes=0.5 * K.blink(t, 0.2, 4.0), brow=0.05, mouth=0.0, mshape="closed",
                 tilt=0.02, turn=0.0, head_drop=2, sway=1.0 * math.sin(t * 0.6),
                 breath=0.5 + 0.5 * math.sin(t * 1.6),
                 arm_l=(10, 16), arm_r=(-10, 16), fist_l=0.3, fist_r=0.3, shadow=0.5)
    im = im.convert("RGBA")
    a = clamp((tt - 0.2) / 0.6)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([0, 900, W, H], radius=0, fill=(8, 7, 10, int(214 * a)))
    cards = [("১", "ভাইকে সব বলে দেওয়া", "ভাই মরবে, বিয়ে ভাঙবে", (176, 52, 48), 0),
             ("২", "চুপ থেকে ব্যবস্থা", "টাকা নিয়ে পালাবে দুজন", (54, 92, 150), 1)]
    for tag, head, sub, col, i in cards:
        y0 = 760 + i * 352
        ap = clamp((tt - (0.5 + i * 0.4)) / 0.45)
        if ap <= 0:
            continue
        off = int(24 * (1 - K.ease(ap)))
        d.rounded_rectangle([70, y0 + off, W - 70, y0 + 292 + off], radius=26,
                            fill=(18, 17, 22, 244), outline=col + (245,), width=6)
        d.rounded_rectangle([100, y0 + 30 + off, 210, y0 + 140 + off], radius=18, fill=col + (255,))
        B.draw(lay, (155, y0 + 46 + off), tag, 62, (255, 250, 250), weight=800, anchor="ma")
        B.draw(lay, (240, y0 + 46 + off), head, 50, (246, 244, 248), weight=800, anchor="la")
        B.draw(lay, (240, y0 + 150 + off), sub, 34, (200, 194, 202), weight=700, anchor="la")
    B.draw(lay, (W / 2, 1818), "কমেন্টে লেখো — ১ নাকি ২", 52, GOLD, weight=800, anchor="ma")
    if a < 0.999:
        lay.putalpha(lay.getchannel("A").point(lambda v: int(v * min(1.0, a * 1.2))))
    im.alpha_composite(lay)
    return cam(im.convert("RGBA"), 1.03 + 0.05 * K.ease(tt / 3.0), 540, 1060)


def shot_loop(t):
    tt = t - (DUR - 2.00)
    im = Image.new("RGBA", (W, H), (255, 255, 255, 255))
    if tt < 0.16:
        return im
    if tt >= 0.40:
        return shot_hook(0.0)
    return cam(im, 1.05, 540, 1000)


S0 = {k: v for v, k in SHOTS}
SHOT_FN = {"hook": shot_hook, "dubai": shot_dubai, "hospital": shot_hospital,
           "hospital_bed": shot_hospital_bed, "bank": shot_bank, "balcony": shot_balcony,
           "peek": shot_peek, "trace": shot_trace, "shoshur": shot_shoshur,
           "dilemma": shot_dilemma, "fiancee": shot_fiancee, "choice": shot_choice,
           "loop": shot_loop}


# ------------------------------------------------------------------ ক্যাপশন
CAPS = [
    (S0["dubai"], S0["hospital"], "দুবাইয়ে বড় ভাই — অপারেশন ১০ লাখ টাকা",
     ["দুবাইয়ে", "১০ লাখ"], []),
    (S0["hospital"], S0["bank"], "ল্যাবএইড, ধানমন্ডি — ওপেন হার্ট সার্জারি", ["ল্যাবএইড"], []),
    (S0["bank"], S0["balcony"], "সব টাকা ছিল ভাবীর ব্যাংক একাউন্টে", ["ভাবীর"], []),
    (S0["balcony"], S0["peek"], "লোডশেডিংয়ের রাতে ভাবী বারান্দায় ফিসফিস…", ["ফিসফিস"], []),
    (S0["peek"], S0["trace"], "৫০ হাজার গেল অচেনা এক নাম্বারে", ["অচেনা"], []),
    (S0["trace"], S0["dilemma"], "ট্রেস করতেই নাম এল — রিয়াদের নিজের হবু শ্বশুর!",
     ["হবু শ্বশুর"], []),
    (S0["dilemma"], S0["fiancee"], "রাত ১২টা — ১ নাকি ২?", ["১ নাকি ২"], []),
    (S0["fiancee"], S0["choice"], "হবু স্ত্রী বিয়ের কার্ড হাতে — কিছুই জানে না", [], []),
    (S0["choice"], DUR - 2.1, "দুটোই ধ্বংস — তুমি কী করতে?", [], ["দুটোই ধ্বংস"]),
]


def draw_caps(im, t):
    if t > DUR - 2.1:
        return im
    for (a, b, txt, yk, rk) in CAPS:
        if a <= t <= b:
            al = 1.0
            if t < a + 0.10:
                al = (t - a) / 0.10
            if t > b - 0.12:
                al = max(0.0, (b - t) / 0.12)
            size = 46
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
            y0 = 1656 - (len(lines) - 1) * 72
            for li, ln in enumerate(lines):
                wid = sum(B.width(w, size) for w in ln) + gap * (len(ln) - 1)
                x = W / 2 - wid / 2
                y = y0 + li * 72
                d.rounded_rectangle([x - 20, y - 8, x + wid + 20, y + size + 18],
                                    radius=14, fill=(8, 6, 9, int(150 * al)))
                xx = x
                for wd in ln:
                    col = GOLD if any(wd.strip("—,.!?“”") and wd in k for k in yk) else (252, 250, 248)
                    B.draw(lay, (xx, y), wd, size, col, weight=800, anchor="la")
                    xx += B.width(wd, size) + gap
            im.alpha_composite(lay)
    return im


# ------------------------------------------------------------------ ফ্রেম
def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.38).convert("RGBA")
    im = draw_caps(im, t).convert("RGB")
    return im


# ------------------------------------------------------------------ অডিও
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(77)
    mix = np.zeros(n, np.float32)
    # নিচু টেনশন ড্রোন
    mix += (0.075 * np.sin(2 * np.pi * 82 * t) + 0.045 * np.sin(2 * np.pi * 123 * t)).astype(np.float32)
    mix += (np.convolve(rng.standard_normal(n), np.ones(900) / 900, mode="same") * 0.13).astype(np.float32)
    # মেসেজ টিউন (হুক)
    for at, g0, f0 in ((0.55, 0.34, 940), (0.95, 0.22, 1240), (VO["o4"] - 0.55, 0.30, 880)):
        ln = int(0.8 * SR)
        x = np.arange(ln) / SR
        tn = (np.sin(2 * np.pi * f0 * x) * np.exp(-x * 5) * g0
              + np.sin(2 * np.pi * f0 * 1.5 * x) * np.exp(-x * 7) * g0 * 0.5)
        j = int(at * SR)
        if j + ln < n:
            mix[j:j + ln] += tn.astype(np.float32)
    # হার্টবিট — হুক ও ডিলেমা
    for (b0, b1, gain) in ((0.2, 5.8, 0.55), (VO["o5"] - 0.3, DUR - 2.4, 0.45)):
        bt = b0
        while bt < b1:
            for off, g2 in ((0.0, 1.0), (0.20, 0.62)):
                ln = int(0.19 * SR)
                x = np.arange(ln) / SR
                hb = np.sin(2 * np.pi * 58 * x) * np.exp(-x * 24) * gain * g2
                j = int((bt + off) * SR)
                if j + ln < n:
                    mix[j:j + ln] += hb.astype(np.float32)
            bt += 0.86
    # বুম / রিভার্স শুশ (টুইস্ট)
    for at, amp in ((VO["o4"] - 0.25, 0.85), (VO["o5"] - 0.25, 0.55), (DUR - 2.7, 0.9)):
        ln = int(1.6 * SR)
        x = np.arange(ln) / SR
        bm = (np.sin(2 * np.pi * 44 * np.exp(-x * 1.5) * x) * np.exp(-x * 2.0)
              + rng.standard_normal(ln) * np.exp(-x * 12) * 0.12) * amp
        j = int(at * SR)
        m = min(ln, n - j)
        mix[j:j + m] += bm[:m].astype(np.float32)
    # দুবাই সাইট পরিবেশ
    a0, a1 = VO["o2"] - 0.2, VO["o3"]
    env = np.clip((t - a0) / 0.4, 0, 1) * np.clip((a1 - t) / 0.5, 0, 1)
    wind = np.convolve(rng.standard_normal(n), np.ones(2400) / 2400, mode="same")
    mix += (wind * env * 0.32).astype(np.float32)
    # ঘড়ির টিক
    bt = VO["o5"] + 0.4
    while bt < DUR - 2.6:
        ln = int(0.05 * SR)
        x = np.arange(ln) / SR
        tk = np.sin(2 * np.pi * 2400 * x) * np.exp(-x * 90) * 0.16
        j = int(bt * SR)
        if j + ln < n:
            mix[j:j + ln] += tk.astype(np.float32)
        bt += 0.5
    # রাইজার (লুপের আগে)
    ln = int(1.9 * SR)
    x = np.arange(ln) / SR
    fr = 110 * (1600 / 110) ** (x / 1.9)
    rs = np.sin(2 * np.pi * np.cumsum(fr) / SR) * (x / 1.9) ** 2.2 * 0.20
    j = int((DUR - 2.35) * SR)
    if j + ln < n:
        mix[j:j + ln] += rs.astype(np.float32)
    # VO + ডাক
    duck = np.ones(n, np.float32)
    for c in ORDER:
        a0, a1 = VO[c] - 0.14, VEND[c] + 0.18
        duck -= 0.55 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.42, 1.0)
    for c in ORDER:
        a = AUD[c]
        wet = np.convolve(a, np.ones(1200) / 1200, mode="same") * 0.4
        sig = (a + wet * 0.16).astype(np.float32)
        j = int((VO[c] - SPAN[c][0]) * SR)
        if j < 0:
            sig = sig[-j:]
            j = 0
        if j >= n:
            continue
        m = max(0, min(len(sig), n - j))
        if m:
            mix[j:j + m] += sig[:m] * 2.45
    mix = np.tanh(mix * 1.1)
    mix[0:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))
    mix[-int(0.30 * SR):] *= np.linspace(1, 0, int(0.30 * SR))
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.88
    p = os.path.join(BUILD, "op-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


def render():
    mix = build_audio()
    raw = os.path.join(BUILD, "_op.mp4")
    out = os.path.join(BUILD, "operation-story.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", raw], stdin=subprocess.PIPE)
    for i in range(NFR):
        pr.stdin.write(frame(i / FPS).tobytes())
        if i % 120 == 0:
            print("  %d/%d" % (i, NFR), flush=True)
    pr.stdin.close()
    pr.wait()
    subprocess.run([ff(), "-y", "-v", "error", "-i", raw, "-i", mix, "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                    "-shortest", "-movflags", "+faststart", out], check=True)
    os.remove(raw)
    print("done rc", pr.returncode, "%.2f MB" % (os.path.getsize(out) / 1e6))


def preview(sec=18.0):
    mix = build_audio()
    n = int(sec * SR)
    wv = os.path.join(BUILD, "_op_preview.wav")
    with wave.open(mix) as r:
        fr = r.readframes(n)
    with wave.open(wv, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(fr)
    raw = os.path.join(BUILD, "_op_pre.mp4")
    out = os.path.join(BUILD, "operation-preview.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", raw], stdin=subprocess.PIPE)
    nfr = int(sec * FPS)
    for i in range(nfr):
        pr.stdin.write(frame(i / FPS).tobytes())
        if i % 120 == 0:
            print("  %d/%d" % (i, nfr), flush=True)
    pr.stdin.close()
    pr.wait()
    subprocess.run([ff(), "-y", "-v", "error", "-i", raw, "-i", wv, "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                    "-shortest", "-movflags", "+faststart", out], check=True)
    os.remove(raw)
    os.remove(wv)
    print("preview done %.2f MB" % (os.path.getsize(out) / 1e6))


def qa():
    os.makedirs("/tmp/opq", exist_ok=True)
    for i in range(18):
        t = i * DUR / 18 + 0.2
        frame(min(t, DUR - 0.1)).save("/tmp/opq/f%02d.png" % i)
    print("qa ok")


def thumb():
    im = shot_hook(0.0).convert("RGBA")
    B.draw(im, (W // 2, 1660), "বিকাশে ৫০ হাজার...", 84, (255, 88, 70), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1766), "“কালকের রাতটা ভুলব না!”", 62, (255, 250, 246), weight=800,
           anchor="ma")
    im.convert("RGB").save(os.path.join(BUILD, "operation-thumb.png"))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    print("VO starts:", {k: round(v, 2) for k, v in VO.items()}, "end", round(_prev, 2))
    if cmd == "qa":
        qa()
    elif cmd == "thumb":
        thumb()
    elif cmd == "preview":
        preview()
    else:
        render()
