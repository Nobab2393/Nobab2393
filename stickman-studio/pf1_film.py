"""pf1_film.py — "এই ধাঁধার উত্তর দিতে পারলে ১০ কোটি টাকা, না পারলে ফাঁসি! (Part 1)".

45s · 1080x1920 · 24fps · সিমলেস লুপ।
শট: hook → setup → puzzle → mistake → cliff → loop।

    python3 pf1_film.py qa|preview|render|thumb
"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import bk_film as K
import bntext as B
import cel
import pd_film as P
from dd_film import clamp, ff, vignette

W, H = P.W, P.H
FPS, SR = P.FPS, P.SR
DUR = 45.0
NFR = int(DUR * FPS)
BUILD = P.BUILD
ASSETS = os.path.join(os.path.dirname(P.ASSETS), "pf1")

INK, RED, GOLD, CYAN = P.INK, P.RED, P.GOLD, P.CYAN
ACID = (96, 240, 190)

cel.CHAR["farhan"] = dict(
    skin=(214, 164, 122), hair=(32, 26, 28), shirt=(238, 240, 244),
    pant=(54, 58, 70), shoe=(30, 30, 36), style="short", beard=(54, 42, 38),
)
FAR = cel.CHAR["farhan"]

# ---------------------------------------------------------------- VO
ORDER = ["q1", "q2", "q3", "q4", "q5", "q6"]
AUD = {}
for c in ORDER + ["sys"]:
    with wave.open(os.path.join(ASSETS, "w", c + ".wav")) as w:
        AUD[c] = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0


def _span(a, thr=0.03):
    win = int(0.02 * SR)
    e = np.abs(a[: len(a) // win * win]).reshape(-1, win).max(1)
    idx = np.where(e > thr)[0]
    return (idx[0] * 0.02, idx[-1] * 0.02) if len(idx) else (0.0, 0.0)


SPAN = {c: _span(AUD[c]) for c in ORDER + ["sys"]}
LEN = {c: SPAN[c][1] - SPAN[c][0] for c in ORDER + ["sys"]}
VO, _prev = {}, 0.0
for c in ORDER:
    st = 0.20 if not VO else _prev + 0.12
    VO[c] = round(st, 2)
    _prev = VO[c] + LEN[c]
VEND = {c: VO[c] + LEN[c] for c in ORDER}

# ---------------------------------------------------------------- শট
SHOTS = [(0.0, "hook"), (VO["q2"] - 0.10, "setup"), (VO["q3"] - 0.10, "puzzle"),
         (VO["q5"] - 0.10, "mistake"), (VO["q6"] - 0.10, "cliff"), (43.0, "loop")]
S0 = {k: v for v, k in SHOTS}
VIOL = S0["mistake"] + 0.56 * LEN["q5"]       # "নিয়ম লঙ্ঘন!"
DROP = VIOL + 0.52                            # টাইমার ১৫ → ৫
CRACK = S0["cliff"] + 1.05                    # মেঝের লক খোলে
TIGHT = CRACK + 0.85                          # দড়ি টানটান
SYS = VIOL + 0.30                             # রোবটিক কণ্ঠ


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-9:
            cur = s
    return cur[1]


def timer_s(rem):
    """অবশিষ্ট সেকেন্ড (১-এর নিচে গেলে ০)।"""
    return max(0, int(math.ceil(rem)))


def sentence_val(t):
    if t < S0["mistake"] + 0.35:
        return 15
    if t < DROP:
        return max(5, 15 - int((t - S0["mistake"]) * 3.2))
    base = 5
    if t < CRACK:
        return base
    return max(0, 5 - int((t - CRACK) * 1.15))


# ---------------------------------------------------------------- প্রপ
def gallows_room(t, spot=1.0, eye=0.0):
    """অন্ধকার ঘর + স্পটলাইট + কাঠের ফাঁসির মঞ্চ + ঝোলা শিকল।"""
    im = Image.new("RGBA", (W, H), (8, 8, 11, 255))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(0, W + 240, 210):
        d.rectangle([i - 26, 0, i + 178, 1690], fill=(13, 14, 19, 255))
        d.line([(i + 178, 0), (i + 178, 1690)], fill=(6, 6, 9, 255), width=5)
    # মঞ্চ (কাঠের প্ল্যাঙ্ক)
    d.rectangle([60, 1686, W - 60, 1790], fill=(52, 40, 32), outline=INK, width=7)
    for k in range(6):
        d.line([(72 + k * 166, 1692), (72 + k * 166, 1784)], fill=(38, 28, 22), width=4)
    d.line([(60, 1690), (W - 60, 1690)], fill=(96, 74, 56), width=5)
    d.rectangle([60, 1790, W - 60, 1830], fill=(30, 24, 20), outline=INK, width=6)
    # পাশের খুঁটি
    for x in (86, W - 86):
        d.rectangle([x - 26, 300, x + 26, 1690], fill=(34, 30, 30), outline=INK, width=6)
        for k in range(7):
            d.line([(x - 18, 420 + k * 170), (x + 18, 420 + k * 170)], fill=(22, 20, 20), width=4)
    im.alpha_composite(lay)
    # শিকল
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for x in (170, W - 170):
        for k in range(9):
            yy = 210 + k * 62 + 6 * math.sin(t * 1.3 + k)
            d.ellipse([x - 15, yy, x + 15, yy + 44], outline=(122, 126, 138), width=6)
    im.alpha_composite(lay)
    # স্পটলাইটের শঙ্কু
    cone = Image.new("RGBA", im.size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(cone)
    cd.polygon([(470, -40), (610, -40), (900, 1720), (180, 1720)], fill=(196, 210, 240, 44))
    cd.polygon([(508, -40), (572, -40), (780, 1720), (300, 1720)], fill=(224, 234, 255, 38))
    im = Image.alpha_composite(im, cone.filter(ImageFilter.GaussianBlur(30)))
    im = K._glow_add(im.convert("RGB"), 540, 1620, 700, (200, 216, 245), 0.34 * spot).convert("RGBA")
    im = K.dust(im, t, 0.55, (220, 228, 255))
    if eye > 0.02:
        im = K._glow_add(im.convert("RGB"), 918, 700, 300, (255, 40, 40), 0.5 * eye).convert("RGBA")
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.ellipse([888, 676, 948, 724], fill=(18, 10, 12), outline=(255, 64, 52), width=4)
        d.ellipse([904, 688, 932, 712], fill=(255, 70, 56))
        im.alpha_composite(lay)
    return im


def noose(im, t, x, neck_y, tight=0.0, sway=0.0):
    """সিলিং থেকে ঝোলা দড়ি + সেন্সরযুক্ত ফাঁস।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    top = 200
    x2 = x + sway * 8
    d.line([(x, top - 40), (x2, neck_y - 96)], fill=(168, 146, 108), width=13)
    d.line([(x + 4, top - 40), (x2 + 4, neck_y - 96)], fill=(206, 184, 140), width=4)
    d.ellipse([x - 26, top - 66, x + 26, top - 20], outline=(126, 122, 120), width=8)
    d.line([(x2, neck_y - 96), (x2 + 4, neck_y - 66)], fill=(168, 146, 108), width=12)
    # সেন্সর রিং
    ry = neck_y
    rr = 104 - 7 * tight
    d.ellipse([x - rr, ry - 46, x + rr, ry + 46], fill=(46, 48, 58), outline=INK, width=8)
    d.ellipse([x - rr + 14, ry - 34, x + rr - 14, ry + 34], fill=(20, 20, 26),
              outline=(110, 114, 128), width=4)
    for sg in (-1, 1):
        d.rounded_rectangle([x + sg * 84 - 18, ry - 30, x + sg * 84 + 18, ry + 30], radius=7,
                            fill=(70, 74, 86), outline=INK, width=4)
    led = (255, 70, 56) if tight < 0.5 else (255, 210, 60)
    r = 9 + 3 * math.sin(t * 9.0)
    d.ellipse([x - 30 - r, ry + 26 - r, x - 30 + r, ry + 26 + r], fill=led)
    d.ellipse([x + 30 - r, ry + 26 - r, x + 30 + r, ry + 26 + r], fill=led)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), x, ry + 40, 190, led, 0.30).convert("RGBA")
    if tight > 0.05:      # টান টান দড়ি
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for sg in (-1, 1):
            for k in range(3):
                yy = ry + 52 + k * 9
                d.line([(x + sg * (rr - 10), yy), (x + sg * (rr + 26 + 10 * tight), yy)],
                       fill=(255, 226, 150, int(150 * tight)), width=4)
        im.alpha_composite(lay)
    return im


def noose_front(im, t, x, neck_y, tight=0.0):
    """ঘাড়ের সামনের আর্ক + সেন্সর LED (অ্যাক্টরের পরে)।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    rr = 104 - 7 * tight
    d.arc([x - rr, neck_y - 46, x + rr, neck_y + 46], 20, 160, fill=(58, 60, 72), width=12)
    d.arc([x - rr, neck_y - 40, x + rr, neck_y + 40], 20, 160, fill=(96, 100, 114), width=4)
    led = (255, 70, 56) if tight < 0.5 else (255, 210, 60)
    r = 8 + 3 * math.sin(t * 9.0)
    for sg in (-1, 1):
        d.ellipse([x + sg * 30 - r, neck_y + 26 - r, x + sg * 30 + r, neck_y + 26 + r], fill=led)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), x, neck_y + 26, 150, led, 0.26).convert("RGBA")
    return im


def glass_panel(im, t, k, lines, typed_t, x0=118, y1=790):
    """ফারহানের সামনে স্বচ্ছ কাঁচের স্ক্রিন — রক্তলাল হরফে টাইপরাইটার।"""
    a = clamp(k)
    if a <= 0.01:
        return im
    top = y1 - 620
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([x0, top, W - x0, y1], radius=18, fill=(30, 40, 54, int(52 * a)),
                        outline=(190, 224, 240, int(150 * a)), width=4)
    d.line([(x0 + 26, top + 96), (W - x0 - 26, top + 96)], fill=(255, 70, 58, int(190 * a)), width=3)
    K.enl(lay, x0 + 30, top + 34, "GAME MASTER — CONDITIONS", 26, (255, 120, 106), 2,
          alpha=int(220 * a))
    im.alpha_composite(lay)
    # লেখা (টাইপ-অন)
    shown = 0
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    for i, ln in enumerate(lines):
        start = typed_t[i]
        if t < start:
            continue
        n = int(clamp((t - start) / (0.024 * max(6, len(ln)))) * len(ln) + 0.5)
        n = max(1, min(len(ln), n))
        B.draw(lay, (W // 2, top + 130 + i * 152), ln[:n], 44,
               (255, 78, 66) if i < 2 else (255, 216, 120), weight=800, anchor="ma")
        shown += 1
    im.alpha_composite(lay)
    if shown:
        im = K._glow_add(im.convert("RGB"), 540, top + 150, 520, (255, 60, 50), 0.14).convert("RGBA")
    return im


def trapdoor(im, t, open_k, acid_k, gap_y=1690):
    """মেঝের প্লেট — লক খুলে ফাঁক, নিচে ফুটন্ত অ্যাসিড।"""
    a = clamp(open_k)
    if a <= 0.001:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    gap = 22 + 210 * a
    # নিচের অ্যাসিড
    d.rectangle([540 - gap / 2 - 40, gap_y, 540 + gap / 2 + 40, gap_y + 210],
                fill=(30, 120, 96, 255))
    d.rectangle([540 - gap / 2 - 40, gap_y + 30, 540 + gap / 2 + 40, gap_y + 210],
                fill=(90, 236, 190, 240))
    for j in range(10):
        px = 540 - gap / 2 + (j * 37) % max(1, int(gap))
        py = gap_y + 40 + ((j * 53 + int(t * 130)) % 96)
        r = 4 + 4 * abs(math.sin(t * 4 + j))
        d.ellipse([px - r, py - r, px + r, py + r], fill=(220, 255, 240, 190))
    # দুই প্লেট সরে যায়
    for sg in (-1, 1):
        x0 = 60 if sg < 0 else 540 + gap / 2
        x1 = 540 - gap / 2 if sg < 0 else W - 60
        d.rectangle([x0, gap_y, x1, 1790], fill=(52, 40, 32), outline=INK, width=7)
        for k in range(4):
            xx = x0 + 30 + k * 150
            if xx < x1 - 20:
                d.line([(xx, gap_y + 6), (xx, 1784)], fill=(36, 26, 20), width=4)
        d.line([(x0, gap_y + 2), (x1, gap_y + 2)], fill=(110, 84, 62), width=5)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), 540, gap_y + 40, 620, (90, 255, 210), 0.50 * clamp(acid_k)).convert("RGBA")
    if a > 0.05:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for j in range(5):
            ph = t * 1.1 + j * 1.3
            sy = gap_y + 10 - (ph % 2.4) * 110
            sx = 540 + math.sin(ph * 2.0 + j) * (30 + gap / 3)
            r = 18 + 16 * ((ph % 2.4) / 2.4)
            d.ellipse([sx - r, sy - r * 0.7, sx + r, sy + r * 0.7],
                      fill=(190, 255, 230, int(60 * a * (1 - (ph % 2.4) / 2.4))))
        im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(8)))
    return im


def violation(im, t, k):
    """লাল ফ্ল্যাশ + VIOLATION টেক্সট।"""
    a = clamp(k)
    if a <= 0.01:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, 0, W, H], fill=(190, 20, 16, int(60 * a)))
    d.rectangle([0, 700, W, 1000], fill=(12, 4, 6, int(232 * a)))
    for yy in (700, 1000):
        d.line([(0, yy), (W, yy)], fill=(255, 70, 56, int(240 * a)), width=5)
    K.enl(lay, 540 - K.enw("VIOLATION", 86, 8) / 2, 730, "VIOLATION", 86, (255, 96, 80), 8,
          alpha=int(255 * a))
    K.enl(lay, 540 - K.enw("INVALID STATEMENT", 38, 5) / 2, 862, "INVALID STATEMENT", 38,
          (255, 236, 228), 5, alpha=int(240 * a))
    B.draw(lay, (W // 2, 928), "নিয়ম লঙ্ঘন!", 44, (255, 120, 100), weight=800, anchor="ma")
    im.alpha_composite(lay)
    return im


def step_card(im, t, appear, lines, y0=196, col=GOLD, size=46):
    a = clamp((t - appear) / 0.28)
    if a <= 0.001:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    h = 96 + (len(lines) - 1) * 74
    d.rounded_rectangle([54, y0 - 34, W - 54, y0 + h], radius=18,
                        fill=(8, 8, 12, int(250 * a)), outline=col + (int(230 * a),), width=5)
    for i, ln in enumerate(lines):
        B.draw(lay, (W // 2, y0 + i * 74), ln, size if i == 0 else size - 6,
               col if i == 0 else (238, 244, 250), weight=800, anchor="ma")
    im.alpha_composite(lay)
    return im


def chip(im, txt, x, y, col=(255, 90, 70), s=1.0, a=1.0, blink=0.0):
    if a <= 0.02:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    wid = int(len(txt) * 26 * s * 0.86 + 52 * s)
    hh = int(58 * s)
    aa = int(255 * a * (1 - 0.45 * blink))
    d.rounded_rectangle([x - wid / 2, y, x + wid / 2, y + hh], radius=int(12 * s),
                        fill=(8, 10, 14, int(222 * a)), outline=col + (aa,), width=4)
    im.alpha_composite(lay)
    K.enl(im, int(x - wid / 2 + 24 * s), int(y + 15 * s), txt, int(26 * s), col, 1, alpha=aa)
    return im


def hud_timer(im, val, t, cx=190, cy=1190, s=0.78, hot=1.0, label="SENTENCE"):
    return P.hud_timer(im, val, t, cx=cx, cy=cy, s=s, hot=hot, label=label)


# ---------------------------------------------------------------- শট ১: হুক
def shot_hook(t):
    im = gallows_room(t, 1.0, 0.0)
    tight = 0.25 + 0.12 * math.sin(t * 6.0)
    im = noose(im, t, 540, 1186, tight)
    im = K.actor(im, FAR, x=540, ground=1690, scale=1.06,
                 tint=(206, 220, 255), tint_k=0.20, hit_at=(540, 900), cool=(70, 84, 120),
                 eyes=1.0 * K.blink(t, 0.2, 0.9), brow=-0.95, mouth=0.40, mshape="AA",
                 tilt=0.10, turn=0.04, head_drop=-6,
                 breath=1.5 + 0.7 * math.sin(t * 9.0), sweat=1.0, sweat_ph=t * 3.2,
                 sway=2.2 * math.sin(t * 3.2),
                 arm_l=(46, 30), arm_r=(-46, 30), fist_l=0.85, fist_r=0.85, shadow=0.0)
    im = noose_front(im, t, 540, 1186, tight)
    im = hud_timer(im, 15, t, 190, 1180, 0.74, 1.0, "SENTENCE")
    im = chip(im, "PRIZE : 10 CRORE", 540, 300, (255, 206, 96), 0.95, 1.0, 0.35)
    im = chip(im, "WRONG ANSWER = EXECUTION", 540, 380, (255, 90, 70), 0.85, 1.0,
              0.5 + 0.4 * math.sin(t * 6.0))
    dx, dy = P.shake(t, 3.2, seed=1.1)
    return P.cam(im, 1.07 + 0.05 * clamp(t / 6.0), 540 + dx, 1080 + dy)


# ---------------------------------------------------------------- শট ২: সেটআপ
def shot_setup(t):
    tt = t - S0["setup"]
    im = gallows_room(t, 0.85, clamp((t - S0["setup"] - 0.6) / 0.8))
    im = noose(im, t, 540, 1186, 0.3)
    im = K.actor(im, FAR, x=540, ground=1690, scale=1.06,
                 tint=(255, 180, 170), tint_k=0.18, hit_at=(540, 900), cool=(80, 82, 116),
                 eyes=1.0 * K.blink(t, 0.4, 1.1), brow=-0.8, mouth=0.30, mshape="OO",
                 tilt=0.06, turn=0.16, head_drop=-4,
                 breath=1.3 + 0.5 * math.sin(t * 6.0), sweat=0.95, sweat_ph=t * 2.6,
                 sway=3.0 * math.sin(t * 2.4),
                 arm_l=(30, 24), arm_r=(-30, 24), fist_l=0.7, fist_r=0.7, shadow=0.0)
    im = noose_front(im, t, 540, 1186, 0.3)
    im = hud_timer(im, 15, t, 190, 1180, 0.72, 0.8, "SENTENCE")
    im = step_card(im, t, S0["setup"] + 0.5, ["ফাঁসির মঞ্চ — নিচে ফুটন্ত অ্যাসিড"], 196,
                   (255, 140, 110), 42)
    dx, dy = P.shake(t, 2.0 + 1.5 * math.sin(t * 3.0), seed=2.0)
    return P.cam(im, 1.05 + 0.05 * clamp(tt / 6.0), 540 + dx, 1040 + dy)


# ---------------------------------------------------------------- শট ৩: ধাঁধা
LINES = ["মিথ্যা বললে — বিষাক্ত গ্যাসে মৃত্যু",
         "সত্য বললে — ফাঁসির দড়িতে ঝুলবে",
         "বলো — কোন বাক্য তোমাকে বাঁচাবে?"]


def shot_puzzle(t):
    tt = t - S0["puzzle"]
    im = gallows_room(t, 0.70, 1.0)
    im = noose(im, t, 540, 1186, 0.45)
    im = K.actor(im, FAR, x=540, ground=1690, scale=1.02,
                 tint=(180, 210, 255), tint_k=0.22, hit_at=(540, 820), cool=(70, 88, 126),
                 eyes=1.0 * K.blink(t, 0.3, 0.9), brow=-0.85, mouth=0.26, mshape="OO",
                 tilt=0.08, turn=0.10 * math.sin(t * 1.4), head_drop=-8,
                 breath=1.4, sweat=1.0, sweat_ph=t * 3.0, sway=1.2 * math.sin(t * 2.0),
                 arm_l=(26, 22), arm_r=(-26, 22), fist_l=0.6, fist_r=0.6, shadow=0.0)
    im = noose_front(im, t, 540, 1186, 0.45)
    typed = [S0["puzzle"] + 1.1, S0["puzzle"] + 3.3 + 0.6, S0["puzzle"] + 7.2]
    im = glass_panel(im, t, clamp((tt - 0.55) / 0.6), LINES, typed, 118, 900)
    im = hud_timer(im, 15, t, 186, 1500, 0.66, 0.7, "TIME LEFT")
    im = P.red_grade(im, 0.10)
    dx, dy = P.shake(t, 1.6, seed=3.0)
    return P.cam(im, 1.03 + 0.06 * clamp(tt / 13.0), 540 + dx, 980 + dy)


# ---------------------------------------------------------------- শট ৪: ভুল
def shot_mistake(t):
    tt = t - S0["mistake"]
    viol = clamp((t - VIOL) / 0.12) * (1 - clamp((t - VIOL - 1.0) / 0.35))
    im = gallows_room(t, 0.9, 1.0)
    im = noose(im, t, 540, 1186, 0.55 + 0.25 * clamp((t - VIOL) / 0.4))
    im = K.actor(im, FAR, x=540, ground=1690, scale=1.06,
                 tint=(255, 170, 150) if t > VIOL else (190, 214, 255),
                 tint_k=0.24, hit_at=(540, 900), cool=(92, 82, 110),
                 eyes=1.0 * K.blink(t, 0.2, 0.8), brow=-0.95,
                 mouth=0.55 if VIOL - 1.0 < t < VIOL + 0.6 else 0.24,
                 mshape="AA" if VIOL - 1.0 < t < VIOL + 0.6 else "OO",
                 tilt=0.05 + 0.10 * viol, turn=-0.12, head_drop=-4,
                 breath=1.6 + 0.6 * math.sin(t * 8.0), sweat=1.0, sweat_ph=t * 3.4,
                 sway=2.0 * math.sin(t * 4.0),
                 arm_l=(40, 44), arm_r=(-40, 44), fist_l=0.8, fist_r=0.8, shadow=0.0)
    im = noose_front(im, t, 540, 1186, 0.55 + 0.25 * clamp((t - VIOL) / 0.4))
    if 1.2 < tt < 3.4:            # কপালে হাত
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        k = clamp((tt - 1.2) / 0.3) * (1 - clamp((tt - 3.0) / 0.4))
        d.ellipse([470, 940 - 40 * k, 566, 1030 - 40 * k], fill=(214, 164, 122),
                  outline=INK, width=6)
        im.alpha_composite(lay)
    im = hud_timer(im, sentence_val(t), t, 190, 1180, 0.80, 1.0,
                   "SENTENCE" if t < CRACK else "SENTENCE — CRITICAL")
    if t > VIOL:
        im = violation(im, t, viol)
    if VIOL < t < VIOL + 2.6:
        a = clamp((t - VIOL) / 0.2) * (1 - clamp((t - VIOL - 2.0) / 0.5))
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rounded_rectangle([120, 1330, W - 120, 1430], radius=14, fill=(10, 4, 6, int(220 * a)),
                            outline=(255, 80, 64, int(230 * a)), width=4)
        im.alpha_composite(lay)
        B.draw(im, (W // 2, 1352), "“আমি কোনো উত্তর দেব না!”", 40, (255, 240, 230),
               weight=800, anchor="ma")
    if t > DROP + 0.1:
        a = clamp((t - DROP - 0.1) / 0.3)
        im = chip(im, "TIME REDUCED : 15 → 05", 540, 300, (255, 96, 70), 0.95, a)
    dx, dy = P.shake(t, 2.0 + 9.0 * viol, seed=3.7)
    return P.cam(im, 1.04 + 0.06 * clamp(tt / 9.0), 540 + dx, 1040 + dy)


# ---------------------------------------------------------------- শট ৫: ক্লিফহ্যাংগার
def shot_cliff(t):
    tt = t - S0["cliff"]
    op = clamp((t - CRACK) / 0.9)
    tight = clamp((t - TIGHT) / 0.6)
    im = gallows_room(t, 0.55, 1.0)
    im = trapdoor(im, t, op, op)
    im = noose(im, t, 540, 1186 - 8 * tight, 0.9 + 0.3 * tight)
    im = K.actor(im, FAR, x=540, ground=1690, scale=1.06,
                 tint=(255, 150, 140), tint_k=0.26, hit_at=(540, 900), cool=(96, 70, 96),
                 eyes=1.0 * K.blink(t, 0.15, 0.7), brow=-1.0, mouth=0.62, mshape="AA",
                 tilt=0.14 + 0.05 * tight, turn=0.06, head_drop=-10,
                 breath=2.0 + 0.8 * math.sin(t * 11.0), sweat=1.0, sweat_ph=t * 4.0,
                 sway=3.4 * math.sin(t * 4.6),
                 arm_l=(56, 40), arm_r=(-56, 40), fist_l=0.95, fist_r=0.95, shadow=0.0)
    im = noose_front(im, t, 540, 1186 - 8 * tight, 0.9 + 0.3 * tight)
    im = hud_timer(im, sentence_val(t), t, 186, 1120, 0.80, 1.0, "SENTENCE — CRITICAL")
    if op > 0.05:
        im = chip(im, "FLOOR LOCK — RELEASED", 540, 300, (255, 96, 70), 0.95, clamp(op), 0.6)
    dx, dy = P.shake(t, 3.0 + 6.0 * tight, seed=4.4)
    return P.cam(im, 1.02 + 0.05 * clamp(tt / 7.0), 540 + dx, 1140 + dy)


def shot_loop(t):
    if t - 43.0 < 0.14:
        return Image.new("RGBA", (W, H), (255, 255, 255, 255))
    return shot_hook(0.0)


SHOT_FN = {"hook": shot_hook, "setup": shot_setup, "puzzle": shot_puzzle,
           "mistake": shot_mistake, "cliff": shot_cliff, "loop": shot_loop}

# ---------------------------------------------------------------- ক্যাপশন
CAPS = [
    (0.10, S0["setup"] - 0.15, "এক বাক্যে ১০ কোটি — ভুল হলে ফাঁসি", ["১০ কোটি"], []),
    (S0["setup"], S0["puzzle"], "ফারহান — দেশের সেরা লজিক মাস্টার", ["লজিক"], []),
    (S0["puzzle"], S0["mistake"], "মিথ্যা = গ্যাস · সত্য = ফাঁসি — বাঁচার বাক্য?", ["বাঁচার"], []),
    (S0["mistake"], S0["cliff"], "০০:১৫ → ০০:০৫ — নিয়ম লঙ্ঘন!", ["০০:০৫"], ["নিয়ম"]),
    (S0["cliff"], DUR - 2.1, "মেঝে খুলে গেল — উত্তর কি আপনি জানেন?", ["উত্তর"], []),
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
                    plain = wd.strip("—,.!?“”\":")
                    col = GOLD if any(plain and plain in k for k in yk) else (252, 250, 248)
                    if any(plain and plain in k for k in rk):
                        col = (255, 120, 96)
                    B.draw(lay, (xx, y), wd, size, col, weight=800, anchor="la")
                    xx += B.width(wd, size) + gap
            im.alpha_composite(lay)
    return im


def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.46).convert("RGBA")
    im = draw_caps(im, t).convert("RGB")
    return im


# ---------------------------------------------------------------- অডিও
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(41)
    mix = np.zeros(n, np.float32)
    mix += (0.070 * np.sin(2 * np.pi * 52 * t) + 0.040 * np.sin(2 * np.pi * 78 * t)).astype(np.float32)
    mix += (np.convolve(rng.standard_normal(n), np.ones(1600) / 1600, mode="same") * 0.075).astype(np.float32)

    def add(sig, at, gain=1.0):
        j = int(at * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            return
        m = min(len(sig), n - j)
        if m > 0:
            mix[j:j + m] += (sig[:m] * gain).astype(np.float32)

    # ড্রপ-বিট (বেস বুম)
    l0 = int(2.0 * SR)
    x0 = np.arange(l0) / SR
    add(np.sin(2 * np.pi * (70 - 26 * x0) * x0) * np.exp(-x0 * 3.2) * 0.55, 0.05)
    # শিকলের ঝনঝনানি
    for at in (0.22, 0.55, 0.9):
        l1 = int(0.5 * SR)
        x1 = np.arange(l1) / SR
        ch = np.convolve(rng.standard_normal(l1), np.ones(30) / 30, mode="same") * np.exp(-x1 * 9) * 0.35
        ch += np.sin(2 * np.pi * 2400 * x1) * np.exp(-x1 * 22) * 0.10
        add(ch, at)
    # মেকানিকাল লক
    l2 = int(0.4 * SR)
    x2 = np.arange(l2) / SR
    add(np.sin(2 * np.pi * 330 * x2) * np.exp(-x2 * 26) * 0.2, S0["setup"] + 0.55)
    # টাইপরাইটার (ধাঁধা)
    for i, at in enumerate([S0["puzzle"] + 1.1 + k * 0.055 for k in range(56)]):
        l3 = int(0.03 * SR)
        x3 = np.arange(l3) / SR
        add(np.convolve(rng.standard_normal(l3), np.ones(6) / 6, mode="same") * np.exp(-x3 * 240) * 0.22, at)
    for at in (S0["puzzle"] + 3.9, S0["puzzle"] + 7.2):
        l4 = int(0.5 * SR)
        x4 = np.arange(l4) / SR
        add(np.sin(2 * np.pi * 300 * x4) * np.exp(-x4 * 8) * 0.12, at)
    # সাইরেন
    l5 = int((S0["mistake"] - S0["puzzle"]) * SR)
    x5 = np.arange(l5) / SR
    sire = np.sin(2 * np.pi * (520 + 90 * np.sin(2 * np.pi * 0.7 * x5)) * x5) * 0.05
    add(sire.astype(np.float32), S0["puzzle"] + 0.6)
    # ভুলের বাজার
    l6 = int(1.3 * SR)
    x6 = np.arange(l6) / SR
    buzz = np.sign(np.sin(2 * np.pi * 155 * x6)) * 0.16
    buzz += np.sin(2 * np.pi * 78 * x6) * 0.14
    add(buzz * np.exp(-x6 * 1.6), VIOL)
    # টাইমার জাম্প
    l7 = int(0.5 * SR)
    x7 = np.arange(l7) / SR
    add(np.sin(2 * np.pi * 900 * x7) * np.exp(-x7 * 14) * 0.22, DROP)
    add(np.sin(2 * np.pi * 620 * x7) * np.exp(-x7 * 12) * 0.18, DROP + 0.12)
    # মেটাল ক্র্যাক + অ্যাসিড
    l8 = int(2.4 * SR)
    x8 = np.arange(l8) / SR
    crk = np.convolve(rng.standard_normal(l8), np.ones(40) / 40, mode="same") * 0.5
    crk += np.sin(2 * np.pi * 1100 * x8) * np.exp(-x8 * 8) * 0.2
    add(crk * np.exp(-x8 * 1.2), CRACK)
    l9 = int((DUR - CRACK) * SR)
    x9 = np.arange(l9) / SR
    hiss = np.convolve(rng.standard_normal(l9), np.ones(18) / 18, mode="same") * 0.14
    hiss += np.sin(2 * np.pi * 2600 * x9) * 0.015
    add(hiss * np.clip(x9 / 0.5, 0, 1), CRACK)
    # দম আটকানো শ্বাস
    for k in range(6):
        l10 = int(0.35 * SR)
        x10 = np.arange(l10) / SR
        br = np.convolve(rng.standard_normal(l10), np.ones(120) / 120, mode="same")
        add(br * np.exp(-x10 * 6) * 0.45, TIGHT + k * 0.62)
    # হার্টবিট
    bt = 0.6
    rate = 0.80
    while bt < DUR - 2.2:
        for off, g in ((0.0, 1.0), (0.17, 0.6)):
            l11 = int(0.17 * SR)
            x11 = np.arange(l11) / SR
            add(np.sin(2 * np.pi * 50 * x11) * np.exp(-x11 * 24) * 0.40 * g, bt + off)
        rate = max(0.38, rate - 0.007)
        bt += rate
    # রাইজার
    l12 = int(2.0 * SR)
    x12 = np.arange(l12) / SR
    frq = 105 * (1800 / 105) ** (x12 / 2.0)
    add(np.sin(2 * np.pi * np.cumsum(frq) / SR) * (x12 / 2.0) ** 2.3 * 0.20, DUR - 2.35)
    # সিস্টেম ভয়েস (ইংরেজি রোবট)
    a = AUD["sys"]
    j = int((SYS - SPAN["sys"][0]) * SR)
    sig = (a * 0.85).astype(np.float32)
    sig = np.tanh(sig * 2.2) * 0.9
    m = max(0, min(len(sig), n - j))
    if m:
        mix[j:j + m] += sig[:m] * 1.9
    # VO ডাকিং
    duck = np.ones(n, np.float32)
    spans = [(VO[c] - 0.14, VEND[c] + 0.18) for c in ORDER]
    spans.append((SYS - 0.10, SYS + LEN["sys"] + 0.14))
    for a0, a1 in spans:
        duck -= 0.55 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.40, 1.0)
    for c in ORDER:
        a = AUD[c]
        wet = np.convolve(a, np.ones(1400) / 1400, mode="same") * 0.4
        sig = (a + wet * 0.14).astype(np.float32)
        j = int((VO[c] - SPAN[c][0]) * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            continue
        m = max(0, min(len(sig), n - j))
        if m:
            mix[j:j + m] += sig[:m] * 2.45
    mix = np.tanh(mix * 1.1)
    mix[0:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))
    mix[-int(0.28 * SR):] *= np.linspace(1, 0, int(0.28 * SR))
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.88
    p = os.path.join(BUILD, "pf1-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ---------------------------------------------------------------- রেন্ডার
def _encode(out, secs=None, audio=None):
    raw = os.path.join(BUILD, "_pf1.mp4")
    pr = subprocess.Popen([ff(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                           "-pix_fmt", "yuv420p", raw], stdin=subprocess.PIPE)
    nfr = NFR if secs is None else int(secs * FPS)
    for i in range(nfr):
        pr.stdin.write(frame(i / FPS).tobytes())
        if i % 120 == 0:
            print("  %d/%d" % (i, nfr), flush=True)
    pr.stdin.close()
    pr.wait()
    subprocess.run([ff(), "-y", "-v", "error", "-i", raw, "-i", audio, "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                    "-shortest", "-movflags", "+faststart", out], check=True)
    os.remove(raw)
    print("done rc", pr.returncode, "%.2f MB" % (os.path.getsize(out) / 1e6))


def render():
    _encode(os.path.join(BUILD, "gallows-story.mp4"), None, build_audio())


def preview(sec=18.0):
    mix = build_audio()
    wv = os.path.join(BUILD, "_pf1_preview.wav")
    with wave.open(mix) as r:
        fr = r.readframes(int(sec * SR))
    with wave.open(wv, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(fr)
    _encode(os.path.join(BUILD, "gallows-preview.mp4"), sec, wv)
    os.remove(wv)


def qa():
    os.makedirs("/tmp/pf1q", exist_ok=True)
    for i in range(18):
        t = i * DUR / 18 + 0.2
        frame(min(t, DUR - 0.1)).save("/tmp/pf1q/f%02d.png" % i)
    print("qa ok")


def thumb():
    im = shot_cliff(TIGHT + 0.8).convert("RGBA")
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(8):
        d.rectangle([0, 1290 + i * 20, W, 1310 + i * 20], fill=(6, 5, 9, 20 + 30 * i))
    d.rectangle([0, 1450, W, H], fill=(7, 6, 10, 250))
    im = Image.alpha_composite(im, lay.filter(ImageFilter.GaussianBlur(6)))
    B.draw(im, (W // 2, 1470), "উত্তর দিতে পারলে ১০ কোটি!", 72, (255, 214, 96), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1580), "না পারলে ফাঁসি — ৫ সেকেন্ড", 58, (255, 250, 246), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1676), "উত্তর কমেন্টে — ২য় পর্বে সাবস্ক্রাইব", 40, (140, 230, 255),
           weight=700, anchor="ma")
    im.convert("RGB").save(os.path.join(BUILD, "gallows-thumb.png"))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    print("VO:", {k: (round(v, 2), round(VEND[k], 2)) for k, v in VO.items()}, "end", round(_prev, 2))
    {"qa": qa, "thumb": thumb, "preview": preview}.get(cmd, render)()
