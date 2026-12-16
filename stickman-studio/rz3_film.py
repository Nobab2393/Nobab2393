"""rz3_film.py — "১০ কোটির আসল রহস্য! বেঁচে ফিরল কি আরিয়ান? (Part 3)" · ৪৫.০ s · 1080×1920"""
import math
import os
import subprocess
import sys
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import bntext as B
import cel
import rz
from dd_film import BUILD, clamp, ff, vignette
from rz import bg_cell, gas, plate, red_wash, timer_img, vault, W, H, INK, RED, GOLD, WAV
from rz2_film import cam, device, en

FPS, SR = 24, 48000
DUR = 45.0
NFR = int(DUR * FPS)
EN = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
DRED = (255, 78, 62)
BLUE = (104, 182, 255)
ARYAN = cel.CHAR["aryan"]

PULL = 23.60
SILA, SILB = 24.00, 25.00
DOOR = 25.00
REVEAL = 29.00
ENDC = 39.50


def load(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def span(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    return (idx[0] / SR, idx[-1] / SR) if len(idx) else (0.0, 0.0)


VO = [("v1", 0.40), ("v2", 7.20), ("v3", 14.00), ("v4", 21.60), ("v5", 25.70), ("v6", 32.20)]
AUD = {c: load(os.path.join(WAV, c + ".wav")) for c, _ in VO}
SPAN = {c: span(a) for c, a in AUD.items()}
VEND = {c: at + SPAN[c][1] for c, at in VO}

SHOTS = [(0.00, "stand"), (7.00, "macro"), (13.20, "eyes"), (20.00, "pull"),
         (DOOR, "door"), (REVEAL, "reveal"), (ENDC, "end")]


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-6:
            cur = s
    return cur[1]


def timer_text(t):
    if t >= PULL:
        return "0:00"
    if t >= 21.5:
        return "0:01"
    if t >= 4.6:
        return "0:02"
    if t >= 2.0:
        return "0:03"
    return "0:04"


def aryan(im, t, x, ground, scale, **kw):
    base = dict(sway=3.2 * math.sin(t * 1.1), breath=0.6 + 0.5 * math.sin(t * 3.4),
                sweat_ph=t * 1.6, blood=0.9, sweat=1.0, brow=-0.85)
    base.update(kw)
    return cel.draw(im, ARYAN, x=x, ground=ground, scale=scale, **base)


def timer_big(im, t, size=210, xy=(None, 300), col=(255, 74, 58), blink=True):
    tim = timer_img(timer_text(t), size, col, alpha=255 if (not blink or (t % 0.5) > 0.05) else 110)
    x = W // 2 - tim.size[0] // 2 if xy[0] is None else xy[0]
    im.alpha_composite(tim, (int(x), int(xy[1])))
    return im


# ------------------------------------------------------------------ প্রপ
def lever_macro(im, cx, cy, s=1.0, which="b", t=0.0, glow=1.0):
    """একটি লিভারের ক্লোজ-আপ: শুকনো রক্ত, আঙুলের ছাপ।"""
    d = ImageDraw.Draw(im)
    col = (216, 70, 58) if which == "r" else (74, 132, 214)
    # বেস প্লেট
    d.rounded_rectangle([cx - 300 * s, cy + 150 * s, cx + 300 * s, cy + 400 * s], radius=int(24 * s),
                        fill=(74, 78, 86), outline=INK, width=max(5, int(10 * s)))
    for i in range(6):
        d.line([(cx - 250 * s + i * 96 * s, cy + 190 * s), (cx - 240 * s + i * 96 * s, cy + 246 * s)],
               fill=(44, 42, 46), width=max(3, int(5 * s)))
    # হাতল
    ang = math.radians(-96)
    bx, by = cx, cy + 250 * s
    ex, ey = bx + math.cos(ang) * 420 * s, by + math.sin(ang) * 420 * s
    d.line([(bx, by), (ex, ey)], fill=(168, 172, 180), width=max(24, int(66 * s)))
    d.line([(bx, by), (ex, ey)], fill=(206, 210, 218), width=max(10, int(26 * s)))
    d.ellipse([bx - 52 * s, by - 52 * s, bx + 52 * s, by + 52 * s], fill=(120, 124, 132),
              outline=INK, width=max(4, int(8 * s)))
    kx, ky = ex + math.cos(ang) * 44 * s, ey + math.sin(ang) * 44 * s
    d.ellipse([kx - 112 * s, ky - 112 * s, kx + 112 * s, ky + 112 * s], fill=col,
              outline=INK, width=max(5, int(9 * s)))
    d.ellipse([kx - 40 * s, ky - 46 * s, kx + 6 * s, ky - 6 * s], fill=(255, 255, 255, 70))
    # শুকনো রক্তের দাগ
    rng = np.random.default_rng(8)
    for i in range(10):
        px = kx + rng.uniform(-110, 110) * s
        py = ky + rng.uniform(40, 230) * s
        rr = rng.uniform(12, 34) * s
        d.ellipse([px - rr, py - rr * 0.7, px + rr, py + rr * 0.7],
                  fill=(126, 20, 22, 190))
    d.line([(kx - 20 * s, ky + 60 * s), (kx - 34 * s, ky + 300 * s)],
           fill=(118, 18, 20), width=max(7, int(18 * s)))
    # আঙুলের ছাপ (খিলানের দাগ)
    for i in range(5):
        fy = ky + 120 * s + i * 34 * s
        d.arc([kx - 70 * s, fy - 26 * s, kx + 40 * s, fy + 26 * s], 200, 340,
              fill=(96, 86, 78, 190), width=max(2, int(5 * s)))
    if glow > 0.02:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).ellipse([kx - 260 * s, ky - 260 * s, kx + 260 * s, ky + 260 * s],
                                    fill=col + (int(70 * glow),))
        im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(70)))
    return im


def door_wall(im, open_):
    """ডান পাশের লোহার দেয়াল সরে যায় → ওপাশে আলো।"""
    if open_ <= 0.01:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    # আলোর ফাঁক
    gap = 40 + 420 * open_
    x1 = 980
    d.rectangle([x1 - gap, 120, x1, 1500], fill=(255, 238, 200, int(230 * min(1, open_ * 1.6))))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(10)))
    # সরে যাওয়া দেয়াল
    slab = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(slab)
    sx = 980 - 420 * open_
    sd.rectangle([sx, 80, sx + 520, 1560], fill=(58, 60, 66), outline=INK, width=10)
    for by in range(140, 1540, 150):
        sd.line([(sx + 20, by), (sx + 500, by)], fill=(44, 46, 50), width=6)
    im.alpha_composite(slab)
    return im


def bg_hall():
    im = Image.new("RGB", (W, H), (14, 12, 16))
    d = ImageDraw.Draw(im)
    for i in range(60):
        k = i / 60
        d.rectangle([0, i * 26, W, i * 26 + 28],
                    fill=(int(16 + 20 * k), int(14 + 14 * k), int(18 + 16 * k)))
    # কলাম
    for cx in (110, 970):
        d.rectangle([cx - 60, 300, cx + 60, 1500], fill=(30, 28, 34), outline=(16, 14, 18), width=8)
    # মেঝে
    d.rectangle([0, 1300, W, H], fill=(26, 26, 32), outline=INK, width=10)
    for i in range(7):
        d.line([(0, 1340 + i * 84), (W, 1340 + i * 84)], fill=(34, 34, 42), width=5)
    # স্পটলাইটের পুল
    for cx in (270, 540, 810):
        lay = Image.new("RGB", (W, H), (0, 0, 0))
        ImageDraw.Draw(lay).ellipse([cx - 260, 1120, cx + 260, 1560], fill=(120, 104, 70))
        im = Image.blend(im, lay.filter(ImageFilter.GaussianBlur(120)), 0.5)
    return im


def suit_figure(im, t, x, ground, s=1.0, phase=0.0, clap=0.0, tint=(40, 44, 54)):
    """স্যুট পরা মুখোশধারী: সাদা মুখোশ + হাততালি।"""
    ch = dict(cel.CHAR["aryan"])
    ch.update(shirt=tint, pant=(26, 28, 34), shoe=(20, 20, 24), skin=(58, 60, 70),
              hood=None, style="short", hair=(28, 28, 32), face_mode=None)
    hands = 0.5 + 0.5 * math.sin(clap * math.pi * 2)
    cel.draw(im, ch, x=x, ground=ground, scale=s,
             arm_l=(70 - 26 * hands, 30 + 20 * hands), arm_r=(-70 + 26 * hands, 30 + 20 * hands),
             fist_l=0.2, fist_r=0.2, sway=2 * math.sin(t + phase),
             breath=0.5 + 0.5 * math.sin(t * 1.6 + phase), eyes=0.0,
             brow=0.0, mouth=0.0, mshape="closed")
    # মুখোশ
    d = ImageDraw.Draw(im)
    hx, hy, hr = x, ground - 602 * s, 104 * s
    d.ellipse([hx - hr * 0.92, hy - hr * 0.98, hx + hr * 0.92, hy + hr * 0.98],
              fill=(226, 222, 214), outline=INK, width=max(4, int(7 * s)))
    for sgn in (-1, 1):
        d.ellipse([hx + sgn * hr * 0.36 - hr * 0.26, hy - hr * 0.30,
                   hx + sgn * hr * 0.36 + hr * 0.26, hy + hr * 0.16],
                  fill=(12, 10, 14))
    d.line([(hx - hr * 0.18, hy + hr * 0.46), (hx + hr * 0.18, hy + hr * 0.46)],
           fill=(60, 56, 56), width=max(3, int(5 * s)))
    return im


def money_table(im, cx, cy, s=1.0, glow=1.0):
    d = ImageDraw.Draw(im)
    d.rectangle([cx - 330 * s, cy, cx + 330 * s, cy + 40 * s], fill=(64, 50, 34), outline=INK,
                width=max(4, int(8 * s)))
    for lx in (-280, 280):
        d.rectangle([cx + lx * s - 16 * s, cy + 36 * s, cx + lx * s + 16 * s, cy + 210 * s],
                    fill=(52, 40, 28), outline=INK, width=max(3, int(6 * s)))
    rng = np.random.default_rng(21)
    for i in range(4):
        for j in range(3):
            bx = cx - 260 * s + i * 170 * s
            by = cy - 24 * s - j * 0 if j == 0 else cy - 24 * s
            hgt = (j + 1) * 26 * s
            d.rectangle([bx, cy - hgt, bx + 130 * s, cy - 4 * s], fill=(150, 168, 130),
                        outline=(40, 50, 36), width=max(3, int(5 * s)))
            d.rectangle([bx + 52 * s, cy - hgt, bx + 78 * s, cy - 4 * s], fill=(214, 184, 96),
                        outline=(120, 100, 50), width=max(2, int(4 * s)))
    if glow > 0.02:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).ellipse([cx - 420 * s, cy - 300 * s, cx + 420 * s, cy + 260 * s],
                                    fill=(255, 210, 120, int(80 * glow)))
        im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(80)))
    return im


# ------------------------------------------------------------------ শট
def shot_stand(t):
    im = plate(bg_cell)
    im = red_wash(im, 0.34 + 0.12 * math.sin(t * 9))
    im = gas(im, t, 0.30)
    im = device(im, 600, 1250, s=1.55, glow=0.5 + 0.4 * abs(math.sin(t * 3.4)),
                jitter=0.6 if (t % 1.0) > 0.9 else 0.0)
    # কাঁপা হাত দুই লিভারের মাঝে
    jx = 7 * math.sin(t * 23) + 4 * math.sin(t * 41)
    jy = 5 * math.sin(t * 19 + 1.2)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    cel.hand(ImageDraw.Draw(lay), (600 + jx, 1450 + jy), 90 + 6 * math.sin(t * 17), 1.5,
             ARYAN["skin"], ow=7, fist=0.25)
    im.alpha_composite(lay)
    im = aryan(im, t, 190, 1900, 1.15, crouch=0.30, tilt=0.24, turn=0.42,
               eyes=1.30, mouth=0.35 + 0.2 * abs(math.sin(t * 4.2)), mshape="OO",
               arm_l=(40, 54), arm_r=(-30, 40))
    im = timer_big(im, t, size=200, xy=(None, 250))
    return cam(im, 1.02 + 0.06 * (t / 7.0), 560, 1240)


def shot_macro(t):
    tt = t - 7.0
    im = plate(bg_cell)
    im = red_wash(im, 0.20)
    im = lever_macro(im, 540, 700, s=1.45, which="b", t=t, glow=0.8 + 0.2 * math.sin(t * 2))
    z = 1.04 + 0.06 * math.sin(tt * 0.7)
    return cam(im, z, 540 + 16 * math.sin(tt * 0.8), 980)


def shot_eyes(t):
    im = plate(bg_cell)
    im = red_wash(im, 0.24)
    im = gas(im, t, 0.25)
    dart = math.sin(t * 3.1) * 0.16
    im = aryan(im, t, 540, 2260, 1.78, crouch=0.10, tilt=-0.02, turn=dart,
               eyes=1.38, mouth=0.18 + 0.18 * abs(math.sin(t * 5.0)), mshape="OO",
               arm_l=(24, 40), arm_r=(-20, 38))
    # নীল আভা
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse([120, 500, 960, 1500], fill=BLUE + (46,))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(90)))
    im = cam(im, 1.02 + 0.05 * ((t - 13.2) / 6.8), 540, 1120)
    return im


def shot_pull(t):
    im = plate(bg_cell)
    tt = t - 20.0
    if t < PULL:
        im = red_wash(im, 0.42 + 0.18 * math.sin(t * 14))
        im = device(im, 600, 1250, s=1.55, red_pull=0.0, blue_pull=0.0, glow=0.9,
                    jitter=1.0 if t > 21.4 else 0.4)
        jx = 9 * math.sin(t * 27)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        cel.hand(ImageDraw.Draw(lay), (600 + jx, 1440), 96, 1.5, ARYAN["skin"], ow=7, fist=0.55)
        im.alpha_composite(lay)
        im = aryan(im, t, 220, 1900, 1.10, crouch=0.26, tilt=0.20, turn=0.34,
                   eyes=1.40, mouth=0.45, mshape="OO", arm_l=(44, 52), arm_r=(-26, 34))
        im = timer_big(im, t, size=230, xy=(None, 240))
        return cam(im, 1.06, 560, 1220)

    # টানার মুহূর্ত
    if t < SILA:
        k = clamp((t - PULL) / 0.16)
        im = red_wash(im, 0.9)
        im = device(im, 600, 1250, s=1.55, red_pull=k, blue_pull=0.0, glow=1.0)
        if k > 0.4:
            im = Image.blend(im.convert("RGBA"), Image.new("RGBA", im.size, (255, 252, 244, 255)),
                             min(0.95, (k - 0.4) / 0.6)).convert("RGBA")
        return cam(im, 1.08, 560, 1220)

    # নীরবতা: প্রায় ফাঁকা ফ্রেম
    a = 1 - clamp((t - SILA) / 0.3)
    im = plate(bg_cell)
    im = red_wash(im, 0.18 * a)
    im = device(im, 600, 1250, s=1.55, red_pull=1.0, blue_pull=0.0, glow=0.25 * a)
    im = aryan(im, t, 220, 1900, 1.10, crouch=0.20, tilt=0.10, eyes=1.2, mouth=0.25,
               mshape="OO", arm_l=(30, 46), arm_r=(-24, 40))
    im = cam(im, 1.10, 560, 1220)
    return im


def shot_door(t):
    im = plate(bg_cell)
    op = clamp((t - DOOR) / 3.6)
    # ধোঁয়া উধাও
    im = gas(im, t, max(0.0, 0.30 - 0.30 * op))
    im = red_wash(im, 0.36 * (1 - op))
    im = aryan(im, t, 330, 1800, 1.02, crouch=0.55 - 0.35 * op, tilt=0.22 - 0.14 * op,
               turn=-0.26, eyes=1.1 - 0.2 * op, mouth=0.30 - 0.2 * op, mshape="OO",
               arm_l=(30, 50), arm_r=(-26, 44))
    im = door_wall(im, op)
    return cam(im, 1.03 + 0.10 * op, 620, 1240)


def shot_reveal(t):
    tt = t - REVEAL
    hall = plate(bg_hall)
    im = hall.copy()
    # দরজার ফ্রেম সামনে
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 150, H], fill=(46, 48, 54), outline=INK, width=8)
    d.rectangle([W - 150, 0, W, H], fill=(46, 48, 54), outline=INK, width=8)
    # টাকার টেবিল
    im = money_table(im, 620, 1560, s=0.98, glow=0.8 + 0.2 * math.sin(t * 2))
    # মুখোশধারীরা
    for i, (x, s, ph) in enumerate(((250, 0.68, 0.0), (390, 0.60, 0.4), (700, 0.62, 0.8),
                                    (830, 0.70, 1.2))):
        start = i * 0.35
        cl = (tt - start) / 1.1
        if cl > 0:
            im = suit_figure(im, t, x, 1470 - 24 * (i % 2), s=s, phase=ph, clap=cl,
                             tint=(38 + i * 4, 42 + i * 3, 52 + i * 4))
    # আরিয়ান দরজার ফ্রেমে
    im = aryan(im, t, 360, 2080, 1.12, crouch=0.12, tilt=0.30, turn=0.18,
               eyes=1.30, mouth=0.55, mshape="OO", blood=0.7, arm_l=(34, 52), arm_r=(-30, 48))
    im = cam(im, 1.06 + 0.10 * clamp(tt / 10.5), 540, 1200)
    return im


def shot_end(t):
    tt = t - ENDC
    im = Image.new("RGBA", (W, H), (5, 5, 8, 255))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    a1 = clamp(tt / 0.5)
    en(lay, (W // 2, 620), "THE GAME", 118, (246, 244, 248), 6, int(255 * a1))
    en(lay, (W // 2, 760), "BEGINS NOW.", 96, GOLD, 6, int(255 * clamp((tt - 0.4) / 0.5)))
    if tt > 1.2:
        B.draw(lay, (W // 2, 940), "খেলা এখন শুরু", 62, (238, 236, 242), weight=800, anchor="ma")
    if tt > 2.2:
        B.draw(lay, (W // 2, 1130), "আপনি হলে লাল লিভার টানার সাহস পেতেন?", 52,
               (236, 232, 238), weight=800, anchor="ma")
    if tt > 3.4:
        B.draw(lay, (W // 2, 1240), "লাল না নীল? কমেন্টে জানান।", 48, DRED, weight=800, anchor="ma")
    if tt > 4.2:
        B.draw(lay, (W // 2, 1420), "সাবস্ক্রাইব করুন · পর্ব ৪ আসছে", 46, (226, 222, 228),
               weight=800, anchor="ma")
    im.alpha_composite(lay)
    return vignette(im.convert("RGB"), 0.82).convert("RGBA")


SHOT_FN = {"stand": shot_stand, "macro": shot_macro, "eyes": shot_eyes, "pull": shot_pull,
           "door": shot_door, "reveal": shot_reveal, "end": shot_end}


# ------------------------------------------------------------------ ক্যাপশন
CAPS = [
    (0.40, 3.20, "সময় বাকি মাত্র ৩ সেকেন্ড!", [], ["৩ সেকেন্ড"]),
    (3.20, 5.80, "লাল মানে বিস্ফোরণ, নীল মানে মুক্তি।", ["নীল"], ["বিস্ফোরণ"]),
    (7.20, 10.20, "নীল লিভারে শুকনো রক্ত…", ["নীল"], []),
    (10.20, 13.60, "আর আঙুলের ছাপ!", [], ["আঙুলের ছাপ"]),
    (14.00, 17.00, "আগের তিনজনও নীল-ই টেনেছিল!", ["নীল"], []),
    (17.00, 19.80, "মানুষ বিপদে শান্তির প্রতীক বেছে নেয় — এটাই ফাঁদ!", ["শান্তির"], ["ফাঁদ"]),
    (21.60, 23.40, "টাইমার শূন্যে!", [], ["শূন্যে"]),
    (23.40, 24.00, "আরিয়ান টানল লাল লিভার!", ["লাল"], []),
    (25.70, 28.60, "কোনো বিস্ফোরণ নেই!", [], ["বিস্ফোরণ"]),
    (28.60, 31.60, "ধোঁয়া উধাও — লোহার দরজা সরে গেল!", ["দরজা"], []),
    (32.20, 35.00, "টাকাটা পুরস্কার নয়, আরিয়ান।", [], []),
    (35.00, 38.00, "এটা তোমার এন্ট্রি এক্সাম।", ["এন্ট্রি"], []),
    (38.00, 39.40, "ওয়েলকাম টু দ্য গেম!", ["গেম"], []),
]


def draw_caps(im, t):
    if t > ENDC:
        return im
    for (a, b, txt, yk, rk) in CAPS:
        if a <= t <= b:
            al = 1.0
            if t < a + 0.08:
                al = (t - a) / 0.08
            if t > b - 0.10:
                al = max(0.0, (b - t) / 0.10)
            size = 56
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
            y0 = 1610 - (len(lines) - 1) * 76
            for li, ln in enumerate(lines):
                wid = sum(B.width(w, size) for w in ln) + gap * (len(ln) - 1)
                x = W / 2 - wid / 2
                y = y0 + li * 76
                d.rounded_rectangle([x - 20, y - 8, x + wid + 20, y + size + 18],
                                    radius=14, fill=(8, 6, 9, int(155 * al)))
                for wd in ln:
                    clean = wd.strip("।,!—…")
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
    if t < 0.4:
        a = 1 - t / 0.4
    if t > DUR - 0.8:
        a = max(a, (t - (DUR - 0.8)) / 0.8)
    if a > 0.001:
        im = Image.blend(im, Image.new("RGB", im.size, (0, 0, 0)), clamp(a))
    return im


# ------------------------------------------------------------------ অডিও
def boom(dur=2.2, amp=1.0, f=42):
    ln = int(dur * SR)
    x = np.arange(ln) / SR
    rng = np.random.default_rng(11)
    b = (np.sin(2 * np.pi * f * np.exp(-x * 1.4) * x) * np.exp(-x * 2.2) * 0.85
         + rng.standard_normal(ln) * np.exp(-x * 8) * 0.18)
    return (b * amp).astype(np.float32), ln


def cold(a):
    """ধনকুবেরের কণ্ঠ: ঠান্ডা, দূরের হল-ইকো, নিচু।"""
    t = np.arange(len(a)) / SR
    s = a * (0.85 + 0.15 * np.sin(2 * np.pi * 0.7 * t))
    s = np.convolve(s, np.ones(6) / 6, mode="same")           # একটু মোটা
    out = s.copy()
    for d, g in ((int(0.13 * SR), 0.32), (int(0.27 * SR), 0.18), (int(0.44 * SR), 0.10)):
        out[d:] += s[:-d] * g
    out = np.tanh(out * 1.5)
    return out.astype(np.float32)


def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(31)
    mix = np.zeros(n, np.float32)
    # ফ্ল্যাটলাইন বিপ
    bt = 0.2
    while bt < PULL:
        ln = int(0.07 * SR)
        x = np.arange(ln) / SR
        fast = 1.0 if bt < 20 else 0.42
        bp = np.sin(2 * np.pi * 1080 * x) * np.exp(-x * 30) * 0.34
        j = int(bt * SR)
        if j + ln < n:
            mix[j:j + ln] += bp.astype(np.float32)
        bt += fast
    # ভারী শ্বাস
    for at in (0.6, 2.1, 3.6, 5.0, 6.4, 15.0, 17.0, 19.0):
        ln = int(0.55 * SR)
        x = np.arange(ln) / SR
        br = (np.convolve(rng.standard_normal(ln), np.ones(70) / 70, mode="same")
              * np.exp(-((x - 0.2) ** 2) / 0.02) * 0.22)
        j = int(at * SR)
        if j + ln < n:
            mix[j:j + ln] += br.astype(np.float32)
    # ড্রোন + গ্যাস
    mix += (0.10 * np.sin(2 * np.pi * 44 * t) + 0.05 * np.sin(2 * np.pi * 66 * t)).astype(np.float32)
    mix += (np.convolve(rng.standard_normal(n), np.ones(60) / 60, mode="same") * 0.09).astype(np.float32)
    # স্লো-মো whoosh
    for at, dur in ((7.0, 1.4), (13.2, 1.2)):
        ln = int(dur * SR)
        x = np.arange(ln) / SR
        wh = (np.convolve(rng.standard_normal(ln), np.ones(200) / 200, mode="same")
              * np.sin(np.pi * x / dur) * 0.35)
        j = int(at * SR)
        if j + ln < n:
            mix[j:j + ln] += wh.astype(np.float32)
    # ক্লিক (লাল লিভার)
    ln = int(0.30 * SR)
    x = np.arange(ln) / SR
    cl = (np.sin(2 * np.pi * 900 * x) * np.exp(-x * 40) * 0.8
          + rng.standard_normal(ln) * np.exp(-x * 90) * 0.4)
    j = int(PULL * SR)
    mix[j:j + ln] += cl.astype(np.float32)
    # দরজার গড়াগড়ি
    ln = int(3.6 * SR)
    x = np.arange(ln) / SR
    rum = (np.convolve(rng.standard_normal(ln), np.ones(400) / 400, mode="same")
           * np.sin(np.pi * x / 3.6) * 0.5)
    j = int(DOOR * SR)
    mix[j:j + ln] += rum.astype(np.float32)
    # ধীর হাততালি (হল-ইকো)
    for i in range(6):
        at = 30.2 + i * 0.92
        ln = int(0.25 * SR)
        x = np.arange(ln) / SR
        cp = (np.convolve(rng.standard_normal(ln), np.ones(24) / 24, mode="same")
              * np.exp(-x * 22) * 0.5)
        j = int(at * SR)
        if j + ln < n:
            mix[j:j + ln] += cp.astype(np.float32)
            for d, g in ((int(0.16 * SR), 0.18), (int(0.33 * SR), 0.09)):
                if j + ln + d < n:
                    mix[j + d:j + d + ln] += cp.astype(np.float32) * g
    # ডার্ক ড্রপ (টুইস্ট)
    b, ln = boom(3.0, 0.95, 34)
    j = int(32.2 * SR)
    m = min(ln, n - j)
    mix[j:j + m] += b[:m]
    dark = (0.07 * np.sin(2 * np.pi * 55 * t) * np.clip((t - 32.2) / 1.5, 0, 1)
            * np.clip((ENDC + 0.4 - t) / 1.2, 0, 1)).astype(np.float32)
    mix += dark
    for at, amp, f in ((0.1, 0.6, 44), (39.5, 0.7, 38)):
        b, ln = boom(2.4, amp, f)
        j = int(at * SR)
        m = min(ln, n - j)
        mix[j:j + m] += b[:m]
    # VO
    duck = np.ones(n, np.float32)
    for c, at in VO:
        a0, a1 = at - 0.14, VEND[c] + 0.18
        duck -= 0.6 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    mix *= np.clip(duck, 0.4, 1.0)
    for c, at in VO:
        a = AUD[c]
        if c == "v6":
            a = cold(a)
            a = a / (float(np.abs(a).max()) or 1.0) * 0.9
        wet = np.convolve(a, np.ones(1200) / 1200, mode="same") * 0.45
        sig = (a + wet * 0.2).astype(np.float32)
        j = int(at * SR)
        m = min(len(sig), n - j)
        mix[j:j + m] += sig[:m] * (2.6 if c != "v6" else 2.5)
    # ১ সেকেন্ড পিনপতন নীরবতা
    a0, a1 = int(SILA * SR), int(SILB * SR)
    ramp = int(0.08 * SR)
    env = np.zeros(a1 - a0, np.float32)
    env[:ramp] = np.linspace(1.0, 0.0, ramp)
    env[-ramp:] = np.linspace(0.0, 0.30, ramp)
    mix[a0:a1] *= env
    mix[a0:a1] += (rng.standard_normal(a1 - a0) * 0.0018).astype(np.float32)   # ঘরের ক্ষীণ টোন
    mix = np.tanh(mix * 1.15)
    mix[0:int(0.3 * SR)] *= np.linspace(0, 1, int(0.3 * SR))
    tail = int(0.6 * SR)
    mix[-tail:] *= np.linspace(1, 0, tail)
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.93
    p = os.path.join(BUILD, "rz3-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


def remux():
    wav = build_audio()
    out = os.path.join(BUILD, "riddle-part3.mp4")
    tmp = os.path.join(BUILD, "_rz3rmx.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", out, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", tmp])
    os.replace(tmp, out)
    print("remux rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


def render():
    wav = build_audio()
    vid = os.path.join(BUILD, "_rz3.mp4")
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
    out = os.path.join(BUILD, "riddle-part3.mp4")
    r = subprocess.run([ff(), "-y", "-v", "error", "-i", vid, "-i", wav, "-map", "0:v", "-map", "1:a",
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "1",
                        "-shortest", "-movflags", "+faststart", out])
    os.remove(vid)
    print("done rc", r.returncode, round(os.path.getsize(out) / 1e6, 2), "MB")


def qa():
    os.makedirs("/tmp/rz3q", exist_ok=True)
    for t in (1.0, 4.0, 9.0, 12.0, 16.0, 21.0, 23.4, 23.8, 24.6, 26.0, 28.0, 31.0, 34.0, 37.5, 42.0):
        frame(t).save(f"/tmp/rz3q/f{t:05.1f}.png")
    print("qa ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    if cmd == "qa":
        qa()
    elif cmd == "remux":
        remux()
    else:
        render()
