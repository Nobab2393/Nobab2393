"""pz3_film.py — "ধাঁধার মাস্টারমাইন্ড আসলে কে? অবিশ্বাস্য সমাপ্তি! (Part 3 — The Final Twist)".

45s · 1080x1920 · 24fps · সিমলেস লুপ। শট: hook → deduce → action → twist → final → loop।

    python3 pz3_film.py qa|preview|render|thumb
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
ASSETS = os.path.join(os.path.dirname(P.ASSETS), "pd3")

INK, RED, GOLD, CYAN = P.INK, P.RED, P.GOLD, P.CYAN
RYAN = cel.CHAR["ryan"]
ACID = (56, 202, 246)

# ---------------------------------------------------------------- VO
ORDER = ["q1", "q2", "q3", "q4", "q5"]
AUD = {}
for c in ORDER:
    with wave.open(os.path.join(ASSETS, "w", c + ".wav")) as w:
        AUD[c] = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0


def _span(a, thr=0.045):
    win = int(0.02 * SR)
    e = np.abs(a[: len(a) // win * win]).reshape(-1, win).max(1)
    idx = np.where(e > thr)[0]
    return (idx[0] * 0.02, idx[-1] * 0.02) if len(idx) else (0.0, 0.0)


SPAN = {c: _span(AUD[c]) for c in ORDER}
LEN = {c: SPAN[c][1] - SPAN[c][0] for c in ORDER}
VO, _prev = {}, 0.0
for c in ORDER:
    st = 0.20 if not VO else _prev + 0.12
    VO[c] = round(st, 2)
    _prev = VO[c] + LEN[c]
VEND = {c: VO[c] + LEN[c] for c in ORDER}

# ---------------------------------------------------------------- শট
SHOTS = [(0.0, "hook"), (VO["q2"] - 0.10, "deduce"), (VO["q3"] - 0.10, "action"),
         (VO["q4"] - 0.10, "twist"), (VO["q5"] - 0.10, "final"), (43.0, "loop")]
S0 = {k: v for v, k in SHOTS}
SHOUT = S0["action"] + 1.52          # "শব্দ!" চিৎকার
SHATTER = SHOUT + 0.34               # কাচ ভাঙা
UNLOCK = SHOUT + 0.62                # কলার খোলা
DOOR = S0["twist"] + 0.80            # লোহার দরজা
ONAIR = S0["twist"] + 4.15           # মনিটর জ্বলে ওঠে
LAUGH = S0["twist"] + 4.55           # অশুভ হাসি
BIGTXT = S0["final"] + 3.30          # YOU ARE YOUR OWN ENEMY.


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-9:
            cur = s
    return cur[1]


def timer3(t):
    if t < S0["deduce"]:
        return max(0, 7 - int(t * 0.34))
    if t < S0["action"]:
        return 5
    if t < SHOUT + 0.5:
        return max(1, 2 - int((t - S0["action"]) * 0.62))
    return 0


def acid_level(t):
    """অ্যাসিডের পৃষ্ঠ (y): হুকে উঠছে, অ্যাকশনে আরও উপরে।"""
    if t < S0["deduce"]:
        return 1800 - 46 * clamp(t / max(0.1, S0["deduce"]))
    if t < S0["action"]:
        return 1754
    if t < SHOUT:
        return 1754 - 52 * clamp((t - S0["action"]) / max(0.1, SHOUT - S0["action"]))
    return 1702 - 24 * clamp((t - SHOUT) / 3.0)


# ---------------------------------------------------------------- প্রপ
def acid_pool(im, t, surf=1824, k=1.0, calm=1.0):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    pts = [(0, H), (0, surf + 10)]
    for x in range(0, W + 30, 30):
        pts.append((x, surf + 9 * math.sin(x * 0.011 + t * 3.6 * calm)
                    + 4 * math.sin(x * 0.031 - t * 5.1 * calm)))
    pts.append((W, H))
    d.polygon(pts, fill=ACID + (196,))
    d.line([(x, y) for x, y in pts[2:-1]], fill=(186, 244, 255, 235), width=7)
    for j in range(20):
        px = (j * 131 + int(t * 70 * calm)) % W
        py = surf + 24 + ((j * 61 + int(t * 110 * calm)) % max(30, H - surf - 30))
        r = 4 + 6 * abs(math.sin(t * 2.7 + j))
        d.ellipse([px - r, py - r, px + r, py + r], fill=(196, 246, 255, 150))
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), 540, surf, 980, (40, 170, 240), 0.34 * k).convert("RGBA")
    return im


def acid_stream(im, t, x, y0, y1, k=1.0):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.line([(x, y0), (x, y1)], fill=(120, 230, 255, int(190 * k)), width=14)
    d.line([(x - 5, y0), (x - 5, y1)], fill=(226, 252, 255, int(150 * k)), width=4)
    for j in range(9):
        py = y0 + ((j * 53 + int(t * 220)) % max(1, y1 - y0))
        d.ellipse([x - 9, py - 6, x + 9, py + 6], fill=(232, 252, 255, int(140 * k)))
    im.alpha_composite(lay)
    return im


def steam(im, t, x, y, k=1.0, n=7):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(n):
        ph = t * 0.9 + i * 1.7
        sy = y - (ph % 3.0) * 90
        sx = x + math.sin(ph * 2.1 + i) * 46 + (i - n / 2) * 26
        r = 26 + 22 * ((ph % 3.0) / 3.0)
        a = int(70 * k * (1 - (ph % 3.0) / 3.0))
        d.ellipse([sx - r, sy - r * 0.7, sx + r, sy + r * 0.7], fill=(210, 244, 255, a))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(9)))
    return im


def mic_rig(im, t, x, y, s=1.0, hot=1.0):
    """সিলিং থেকে ঝোলা প্রাচীন সাউন্ড রিসিভার (ডিশ মাইক)।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.line([(x, 0), (x, y - 148 * s)], fill=(28, 30, 38), width=max(4, int(7 * s)))
    for i in range(3):
        d.line([(x - 26 * s, y - 150 * s + i * 16 * s), (x + 26 * s, y - 150 * s + i * 16 * s)],
               fill=(72, 76, 88), width=4)
    d.ellipse([x - 142 * s, y - 142 * s, x + 142 * s, y + 142 * s],
              fill=(62, 66, 78), outline=INK, width=max(5, int(9 * s)))
    d.ellipse([x - 118 * s, y - 118 * s, x + 118 * s, y + 118 * s],
              fill=(22, 26, 34), outline=(126, 130, 144), width=max(3, int(5 * s)))
    for a in range(0, 360, 45):
        ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        d.line([(x + ca * 30 * s, y + sa * 30 * s), (x + ca * 112 * s, y + sa * 112 * s)],
               fill=(96, 100, 114), width=max(2, int(4 * s)))
    d.ellipse([x - 30 * s, y - 30 * s, x + 30 * s, y + 30 * s],
              fill=(164, 170, 184), outline=INK, width=max(3, int(5 * s)))
    r = 7 * s + 2 * math.sin(t * 8.0) * s
    led = (255, 70, 60) if hot > 0.4 else (120, 120, 130)
    d.ellipse([x - r, y - r, x + r, y + r], fill=led)
    im.alpha_composite(lay)
    if hot > 0.05:
        im = K._glow_add(im.convert("RGB"), x, y, 340 * s, (255, 80, 70), 0.22 * hot).convert("RGBA")
    return im


def sound_rings(im, t, x, y, k=1.0, col=(255, 236, 190), wide=1.0):
    """মুখ থেকে বেরোনো শব্দ-তরঙ্গ (দুই পাশে আর্ক)।"""
    if k <= 0.02:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(3):
        rr = (80 + i * 92) * (0.55 + 0.45 * k) * wide
        a = int(200 * k * (1 - i * 0.30))
        box = [x - rr, y - rr * 0.66, x + rr, y + rr * 0.66]
        d.arc(box, 312, 48, fill=col + (a,), width=6)
        d.arc(box, 132, 228, fill=col + (a,), width=6)
    im.alpha_composite(lay)
    return im


def acid_tube(im, t, x, ground, brk=0.0, s=1.0, h=780, w2=86):
    """অ্যাসিডের কাঁচের টিউব — brk>0 হলে চৌচির হয়ে শards।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    top = ground - h * s
    if brk <= 0.001:
        d.rounded_rectangle([x - w2 * s, top, x + w2 * s, ground], radius=int(24 * s),
                            fill=(190, 240, 255, 46), outline=(214, 248, 255), width=5)
        filled = top + 60 * s
        d.rounded_rectangle([x - w2 * s + 8, filled, x + w2 * s - 8, ground - 6], radius=int(16 * s),
                            fill=ACID + (205,))
        d.ellipse([x - w2 * s + 8, filled - 20, x + w2 * s - 8, filled + 20],
                  fill=(150, 236, 255, 220))
        for j in range(8):
            py = filled + 40 + ((j * 71 + int(t * 90)) % int(h * s - 80))
            r = 5 + 5 * abs(math.sin(t * 3 + j))
            d.ellipse([x - 10 - r, py - r, x - 10 + r, py + r], fill=(220, 250, 255, 170))
        d.line([(x + w2 * s - 20, top + 40), (x + w2 * s - 20, ground - 40)],
               fill=(255, 255, 255, 120), width=7)
        d.rounded_rectangle([x - w2 * s - 16, top - 26, x + w2 * s + 16, top + 6], radius=8,
                            fill=(96, 100, 112), outline=INK, width=4)
        im.alpha_composite(lay)
        return im
    # ভাঙা: শards + অ্যাসিডের ঝরনা
    kk = clamp(brk)
    d.rectangle([x - w2 * s, ground - 40, x + w2 * s, ground], fill=ACID + (150,))
    for j in range(22):
        ph = max(0.0, (t - SHATTER) * 1.7) + j * 0.04
        ang = -1.57 + (j / 22.0 - 0.5) * 2.4
        sp = 260 + (j % 7) * 58
        sx = x + math.cos(ang) * sp * ph * (1 - 0.25 * ph)
        sy = ground - 420 - 160 * ((j * 37) % 5) / 5.0 + math.sin(ang) * sp * ph + 700 * ph * ph
        r = (26 - (j % 6) * 2.4) * s
        if sy > ground + 40:
            continue
        d.polygon([(sx - r * 0.9, sy - r * 1.5), (sx + r * 1.3, sy - r * 0.5),
                   (sx + r * 0.2, sy + r * 1.4)],
                  fill=(214, 248, 255, 210), outline=(255, 255, 255, 170), width=3)
    for j in range(9):                       # অ্যাসিডের স্প্ল্যাশ
        ph = max(0.0, (t - SHATTER) * 2.0) + j * 0.05
        sx = x + (j - 4) * 34 * ph
        sy = ground - 40 - 260 * ph + 620 * ph * ph
        r = 10 + 8 * math.sin(j)
        if sy < ground + 20:
            d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(120, 230, 255, 170))
    d.rectangle([x - w2 * s, top, x + w2 * s, top + 26], fill=(210, 248, 255, 90))
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), x, top + 120, 420, (120, 230, 255), 0.30 * kk).convert("RGBA")
    return im


def fallen_collar(im, x, y, s=1.0, rot=0.0):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([x - 118 * s, y - 34 * s, x + 118 * s, y + 34 * s],
              outline=(84, 86, 98), width=max(4, int(9 * s)), fill=(40, 42, 50))
    for sg in (-1, 1):
        d.ellipse([x + sg * 108 * s - 11 * s, y - 28 * s, x + sg * 108 * s + 11 * s, y + 28 * s],
                  fill=(110, 112, 124), outline=INK, width=3)
    d.ellipse([x - 12 * s, y - 12 * s, x + 12 * s, y + 12 * s], fill=(40, 200, 130))
    im.alpha_composite(lay)
    return im


def chip(im, txt, x, y, col=(255, 90, 70), s=1.0, a=1.0, blink=0.0):
    """ছোট ইংরেজি HUD চিপ।"""
    if a <= 0.02:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    wid = int(len(txt) * 26 * s * 0.70 + 52 * s)
    hh = int(58 * s)
    aa = int(255 * a * (1 - 0.45 * blink))
    d.rounded_rectangle([x - wid / 2, y, x + wid / 2, y + hh], radius=int(12 * s),
                        fill=(8, 10, 14, int(220 * a)), outline=col + (aa,), width=4)
    im.alpha_composite(lay)
    K.enl(im, int(x - wid / 2 + 24 * s), int(y + 15 * s), txt, int(26 * s), col, 1, alpha=aa)
    return im


# ---------------------------------------------------------------- নতুন সেট: কন্ট্রোল রুম
def control_room(t, k=1.0):
    im = Image.new("RGBA", (W, H), (10, 12, 18, 255))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(0, W + 300, 240):
        d.rectangle([i - 30, 0, i + 200, 1420], fill=(18, 21, 29, 255))
        d.line([(i + 200, 0), (i + 200, 1420)], fill=(11, 13, 19, 255), width=5)
    d.rectangle([0, 1420, W, H], fill=(24, 27, 35, 255))
    d.line([(0, 1420), (W, 1420)], fill=(10, 12, 18, 255), width=7)
    # ডেস্ক
    d.rectangle([120, 1500, W - 120, 1560], fill=(46, 50, 60), outline=INK, width=6)
    for x in (190, W - 230):
        d.rectangle([x, 1560, x + 34, 1780], fill=(40, 44, 54), outline=INK, width=5)
    # ওয়াল কনসোল
    for x in (150, 690):
        d.rounded_rectangle([x, 330, x + 240, 470], radius=10, fill=(26, 30, 38),
                            outline=(70, 76, 88), width=4)
        for r in range(3):
            for c in range(6):
                on = ((r * 6 + c + int(t * 2)) % 5 == 0)
                d.ellipse([x + 24 + c * 34, 360 + r * 36, x + 40 + c * 34, 376 + r * 36],
                          fill=(80, 240, 160) if on else (40, 46, 54))
    # স্পিকার
    d.rounded_rectangle([820, 240, 980, 620], radius=14, fill=(30, 34, 42),
                        outline=(74, 80, 92), width=5)
    for i in range(4):
        d.ellipse([850, 270 + i * 84, 950, 340 + i * 84], outline=(58, 64, 76), width=5)
    for mx, my, mw, mh in ((210, 1210, 230, 130), (540, 1210, 230, 130), (870, 1210, 230, 130)):
        d.rounded_rectangle([mx - mw / 2 - 10, my - mh / 2 - 10, mx + mw / 2 + 10, my + mh / 2 + 10],
                            radius=10, fill=(34, 38, 48), outline=INK, width=6)
        d.rectangle([mx - mw / 2, my - mh / 2, mx + mw / 2, my + mh / 2], fill=(16, 30, 34))
        for j in range(3):
            d.rectangle([mx - mw / 2 + 14, my - mh / 2 + 16 + j * 34,
                         mx - mw / 2 + 14 + mw * (0.4 + 0.15 * j), my - mh / 2 + 28 + j * 34],
                        fill=(40, 120, 130, 150))
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), 540, 300, 880, (90, 130, 190), 0.22 * k).convert("RGBA")
    im = K._glow_add(im.convert("RGB"), 540, 1520, 700, (60, 140, 180), 0.14 * k).convert("RGBA")
    im = K.dust(im, t, 0.5, (180, 200, 240))
    return im


def screen_face(sd, w, h, t, k=1.0):
    """মনিটরে রায়ানের হাসিমুখ (সেল-শেডেড, স্ক্রিন-স্পেসে আঁকা)।"""
    skin, dark = (228, 186, 146), (176, 132, 100)
    hair = (46, 34, 32)
    cx, cy = w * 0.5, h * 0.46
    rx, ry = w * 0.20, h * 0.31
    # ঘাড়
    sd.rectangle([cx - rx * 0.42, cy + ry * 0.75, cx + rx * 0.42, cy + ry * 1.55], fill=dark,
                 outline=cel.OUT, width=5)
    # মাথা
    sd.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=skin, outline=cel.OUT, width=7)
    sd.ellipse([cx - rx * 0.55, cy + ry * 0.35, cx + rx * 1.0, cy + ry * 0.95], fill=dark)
    sd.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], outline=cel.OUT, width=7)
    # চুল
    sd.pieslice([cx - rx * 1.07, cy - ry * 1.18, cx + rx * 1.07, cy + ry * 0.62],
                182, 358, fill=hair, outline=cel.OUT, width=6)
    sd.polygon([(cx - rx * 1.02, cy - ry * 0.42), (cx - rx * 0.86, cy + ry * 0.30),
                (cx - rx * 0.70, cy - ry * 0.30)], fill=hair, outline=cel.OUT, width=4)
    sd.polygon([(cx + rx * 1.02, cy - ry * 0.42), (cx + rx * 0.86, cy + ry * 0.30),
                (cx + rx * 0.70, cy - ry * 0.30)], fill=hair, outline=cel.OUT, width=4)
    # ভুরু (দুষ্টু বাঁক)
    for sgn in (-1, 1):
        sd.polygon([(cx + sgn * rx * 0.14, cy - ry * 0.22), (cx + sgn * rx * 0.64, cy - ry * 0.40),
                    (cx + sgn * rx * 0.64, cy - ry * 0.26), (cx + sgn * rx * 0.14, cy - ry * 0.08)],
                   fill=hair)
    # চোখ
    for sgn in (-1, 1):
        ex, ey = cx + sgn * rx * 0.40, cy + ry * 0.02
        ew, eh = rx * 0.26, ry * 0.20
        sd.ellipse([ex - ew, ey - eh, ex + ew, ey + eh], fill=(252, 250, 248),
                   outline=cel.OUT, width=5)
        pr = ew * 0.55
        sd.ellipse([ex - pr + sgn * 3, ey - pr, ex + pr + sgn * 3, ey + pr], fill=(34, 28, 36))
        sd.ellipse([ex - pr * 0.3 + sgn * 3, ey - pr * 0.75, ex + pr * 0.15 + sgn * 3, ey - pr * 0.3],
                   fill=(255, 255, 255))
        # নিচের পাতার রেখা
        sd.arc([ex - ew, ey - eh, ex + ew, ey + eh * 1.5], 20, 160, fill=cel.OUT, width=3)
    # নাক
    sd.line([(cx, cy + ry * 0.05), (cx - rx * 0.06, cy + ry * 0.22)], fill=cel.OUT, width=4)
    # বড় হাসি + দাঁত
    mw, mh = rx * 0.62, ry * 0.30
    my = cy + ry * 0.50
    sd.pieslice([cx - mw, my - mh, cx + mw, my + mh], 0, 180, fill=(52, 22, 30),
                outline=cel.OUT, width=5)
    sd.rectangle([cx - mw * 0.86, my - mh * 0.02, cx + mw * 0.86, my + mh * 0.34],
                 fill=(250, 248, 244))
    for j in range(1, 4):
        sd.line([(cx - mw * 0.86 + j * mw * 0.57, my - mh * 0.02),
                 (cx - mw * 0.86 + j * mw * 0.57, my + mh * 0.34)], fill=(198, 192, 188), width=3)
    sd.line([(cx - mw, my), (cx + mw, my)], fill=cel.OUT, width=4)
    # দাড়ির ছায়া
    for j in range(14):
        px = cx - rx * 0.8 + (j * 53) % int(rx * 1.6)
        py = cy + ry * 0.62 + (j * 29) % int(ry * 0.3)
        sd.ellipse([px - 2, py - 2, px + 2, py + 2], fill=(150, 110, 90))


def monitor(im, t, x, y, w, h, on=0.0, face=0.0, glitch=0.0):
    """মনিটর — face>0 হলে রায়ানের হাসিমুখ।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([x - w / 2 - 20, y - h / 2 - 20, x + w / 2 + 20, y + h / 2 + 20],
                        radius=16, fill=(38, 42, 52), outline=INK, width=8)
    d.rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2],
                fill=(14, 26, 30) if on < 0.05 else (16, 44, 46))
    im.alpha_composite(lay)
    if on <= 0.05:
        return im
    # স্ক্রিন কনটেন্ট
    scr = Image.new("RGBA", (int(w), int(h)), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scr)
    sd.rectangle([0, 0, w, h], fill=(12, 34, 36, 255))
    for i in range(6):
        sd.rectangle([0, h * (0.10 + i * 0.05), w * (0.35 + 0.08 * i), h * (0.115 + i * 0.05)],
                     fill=(40, 120, 128, 90))
    # ব্যাকগ্রাউন্ডে হালকা স্ক্যানলাইন (মুখের আগে)
    for yy in range(0, int(h), 9):
        sd.rectangle([0, yy, w, yy + 1], fill=(0, 0, 0, 30))
    if face > 0.02:
        screen_face(sd, w, h, t, face)
    # গ্লিচ — শুধু নিচে দুটি পাতলা বার
    if glitch > 0.02:
        for i in range(2):
            yy = h * (0.80 + 0.07 * i) + ((t * 90) % 18)
            sd.rectangle([0, yy, w, yy + 2 + 3 * glitch], fill=(150, 255, 250, int(70 * glitch)))
    lay2 = Image.new("RGBA", im.size, (0, 0, 0, 0))
    lay2.paste(scr, (int(x - w / 2), int(y - h / 2)))
    im.alpha_composite(lay2)
    im = K._glow_add(im.convert("RGB"), x, y, max(w, h) * 0.9, (60, 200, 210), 0.30 * on).convert("RGBA")
    # স্ক্রিন রিফ্লেকশন
    lay3 = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d3 = ImageDraw.Draw(lay3)
    d3.polygon([(x - w / 2, y - h / 2), (x - w / 2 + w * 0.35, y - h / 2),
                (x - w / 2 + w * 0.05, y + h / 2), (x - w / 2, y + h / 2)],
               fill=(255, 255, 255, int(16 * on)))
    im.alpha_composite(lay3)
    return im


def iron_door(im, t, k):
    """ভারী লোহার দরজা — দুপাশে সরে যায়।"""
    if k <= 0.001:
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rectangle([0, 260, 250, 1420], fill=(44, 48, 58), outline=INK, width=8)
        for i in range(3):
            d.line([(20, 400 + i * 300), (230, 400 + i * 300)], fill=(66, 70, 82), width=6)
        im.alpha_composite(lay)
        return im
    dx = int(250 * K.ease(clamp(k)))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0 - dx, 260, 250 - dx, 1420], fill=(44, 48, 58), outline=INK, width=8)
    d.rectangle([60, 300, 190, 1380], fill=(52, 56, 66), outline=(78, 84, 96), width=4)
    glow = int(60 * clamp(k))
    d.rectangle([0, 260, 40, 1420], fill=(120, 210, 240, glow))
    im.alpha_composite(lay)
    return im


def big_screen_text(im, t, appear, a_k=1.0):
    a = clamp((t - appear) / 0.45)
    if a <= 0.001:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, 900, W, 1250], fill=(4, 5, 8, int(214 * a)))
    d.line([(0, 900), (W, 900)], fill=(200, 40, 36, int(220 * a)), width=5)
    d.line([(0, 1250), (W, 1250)], fill=(200, 40, 36, int(220 * a)), width=5)
    K.enl(lay, 540 - K.enw("YOU ARE YOUR", 62, 6) / 2, 930, "YOU ARE YOUR", 62,
          (255, 250, 246), 6, alpha=int(255 * a))
    K.enl(lay, 540 - K.enw("OWN ENEMY.", 62, 6) / 2, 1024, "OWN ENEMY.", 62,
          (255, 70, 58), 6, alpha=int(255 * a))
    B.draw(lay, (W // 2, 1140), "তুমিই তোমার নিজের শত্রু", 40, (150, 232, 255),
           weight=800, anchor="ma")
    im.alpha_composite(lay)
    return K._glow_add(im.convert("RGB"), 540, 1075, 620, (220, 60, 50), 0.20 * a).convert("RGBA")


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


# ---------------------------------------------------------------- শট ১: হুক
def shot_hook(t):
    surf = acid_level(t)
    im = P.bunker(t, 0.55)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([40, 0, W - 40, 96], fill=(40, 44, 54), outline=INK, width=8)
    for k in range(9):
        xx = 96 + k * 112
        d.polygon([(xx - 40, 96), (xx, 96), (xx + 40, 96)], fill=(40, 44, 54))
        d.polygon([(xx - 34, 96), (xx, 150), (xx + 34, 96)], fill=(96, 100, 114), outline=INK, width=4)
    im.alpha_composite(lay)
    im = acid_tube(im, t, 862, 1900, 0.0, 0.92, h=760)
    im = P.chair(im, 520, 1996, 0.80)
    im = K.actor(im, RYAN, x=520, ground=1900, scale=1.02,
                 tint=(150, 226, 255), tint_k=0.26, hit_at=(520, 900), cool=(80, 120, 150),
                 eyes=1.0 * K.blink(t, 0.12, 0.8), brow=-0.95, mouth=0.42, mshape="AA",
                 tilt=0.14, turn=0.10, head_drop=-12,
                 breath=1.4 + 0.6 * math.sin(t * 9.0), sweat=1.0, sweat_ph=t * 3.4,
                 sway=2.6 * math.sin(t * 3.6),
                 arm_l=(44, 30), arm_r=(-40, 32), fist_l=0.85, fist_r=0.85, shadow=0.0)
    im = P.collar(im, 520, 1900 - 485 * 1.02, 0.285, t, hot=1.0)
    im = acid_pool(im, t, surf, k=1.0)
    im = steam(im, t, 520, surf + 10, 1.0, 8)
    im = K._glow_add(im.convert("RGB"), 520, 1862, 300, (255, 120, 60), 0.30).convert("RGBA")
    im = acid_stream(im, t, 862, 1892, surf + 6, 1.0)
    im = P.hud_timer(im, timer3(t), t, cx=180, cy=1230, s=0.78, hot=1.0, label="COLLAR — LOCKED")
    im = chip(im, "ACID LEVEL : CRITICAL", 540, 300, (255, 96, 70), 0.95,
              a=1.0, blink=0.6 + 0.4 * math.sin(t * 7.0))
    B.draw(im, (W // 2, 400), "কাঁটা শেষ — এখন অ্যাসিড", 44, (255, 120, 96), weight=800, anchor="ma")
    dx, dy = P.shake(t, 4.0, seed=0.9)
    return P.cam(im, 1.06 + 0.05 * clamp(t / 8.0), 520 + dx, 1120 + dy)


# ---------------------------------------------------------------- শট ২: ডিডাকশন
def shot_deduce(t):
    tt = t - S0["deduce"]
    im = P.bunker(t, 0.30)
    im = acid_pool(im, t, acid_level(t), k=0.5, calm=0.22)
    im = mic_rig(im, t, 840, 470, 0.86, hot=0.9)
    im = P.chair(im, 520, 1996, 0.80)
    im = K.actor(im, RYAN, x=520, ground=1900, scale=1.00,
                 tint=(190, 226, 255), tint_k=0.22, hit_at=(520, 900), cool=(76, 106, 140),
                 eyes=1.0 * K.blink(t, 0.3, 1.1), brow=-0.55, mouth=0.16, mshape="OO",
                 tilt=0.10, turn=0.55 * math.sin(t * 3.1), head_drop=-8,
                 breath=1.2, sweat=1.0, sweat_ph=t * 2.6, sway=1.0 * math.sin(t * 1.9),
                 arm_l=(30, 26), arm_r=(-34, 40), fist_l=0.7, fist_r=0.5, shadow=0.0)
    im = P.collar(im, 520, 1900 - 485 * 1.00, 0.28, t, hot=0.7)
    im = P.hud_timer(im, timer3(t), t, cx=172, cy=1320, s=0.62, hot=0.35, label="TIME — FREEZE")
    # ধাঁধা (স্ক্রিনে)
    B.draw(im, (W // 2, 640), "ভর নেই — কিন্তু পাত্রে রাখলে", 42, (150, 200, 225), weight=800, anchor="ma")
    B.draw(im, (W // 2, 700), "পাত্র ফেটে যায়! আমি কে?", 44, (255, 214, 110), weight=800, anchor="ma")
    # ৩ ধাপ
    im = step_card(im, t, S0["deduce"] + 0.80, ["আলো? বাতাস? গ্যাস? — না!"], 196, (255, 130, 96), 44)
    im = step_card(im, t, S0["deduce"] + 3.60,
                   ["উত্তর: শব্দ (SOUND)", "ভর নেই, তীব্র কম্পাঙ্কে কাচ ভাঙে"], 170, CYAN, 44)
    im = step_card(im, t, S0["deduce"] + 7.30,
                   ["কী-প্যাড নেই — মুখে বলতেই হবে!"], 210, GOLD, 44)
    if t > S0["deduce"] + 3.8:
        k = clamp((t - S0["deduce"] - 3.8) / 0.4)
        im = sound_rings(im, t, 840, 470, k, (150, 240, 255))
    im = P.red_grade(im, 0.05)
    return P.cam(im, 1.04 + 0.04 * K.ease(tt / 10.0), 520, 1010)


# ---------------------------------------------------------------- শট ৩: অ্যাকশন
def shot_action(t):
    tt = t - S0["action"]
    shout = clamp((t - SHOUT) / 0.18)
    after = clamp((t - SHOUT) / 1.2)
    surf = acid_level(t)
    im = P.bunker(t, 0.85)
    brk = clamp((t - SHATTER) / 0.25)
    im = acid_tube(im, t, 862, 1900, brk, 0.92)
    im = P.chair(im, 520, 1996, 0.80)
    # চিৎকারে শরীর টান টান, পরে শিথিল
    lean_eyes = 1.0 if t < UNLOCK + 0.4 else 0.55
    im = K.actor(im, RYAN, x=520, ground=1900, scale=1.02,
                 tint=(255, 210, 170) if t > SHOUT else (160, 226, 255),
                 tint_k=0.24, hit_at=(520, 900), cool=(90, 110, 140),
                 eyes=lean_eyes * K.blink(t, 0.2, 1.4),
                 brow=-0.95 if t < UNLOCK + 0.4 else -0.15,
                 mouth=0.55 + 0.42 * shout if t < UNLOCK + 0.3 else 0.22,
                 mshape="AA" if t < UNLOCK + 0.3 else "OO",
                 tilt=0.06, turn=-0.10, head_drop=-16 if t < SHOUT else 2,
                 breath=1.3 + 0.7 * math.sin(t * 7.0), sweat=1.0, sweat_ph=t * 3.0,
                 sway=1.4 * math.sin(t * 2.2),
                 arm_l=(30, 20), arm_r=(-30, 20), fist_l=0.9, fist_r=0.9, shadow=0.0)
    # কলার: খোলার আগে গলায়, পরে মাটিতে
    if t < UNLOCK:
        im = P.collar(im, 520, 1900 - 485 * 1.02, 0.285, t, hot=1.0)
    _fk = clamp((t - UNLOCK) / 0.75)
    im = acid_pool(im, t, surf, k=1.1)
    if t >= UNLOCK:
        yy = (1900 - 485 * 1.02) + _fk * (485 * 1.02 - 90)
        im = fallen_collar(im, 520 + 120 * _fk, yy, 0.26 + 0.12 * _fk)
        if _fk > 0.9:
            im = K._glow_add(im.convert("RGB"), 640, yy, 240, (60, 230, 160), 0.34).convert("RGBA")
    im = steam(im, t, 520, surf + 10, 1.2, 9)
    if SHOUT - 0.05 < t < SHOUT + 1.4:
        k = clamp((t - SHOUT) / 0.3) * (1 - clamp((t - SHOUT - 1.0) / 0.4))
        im = sound_rings(im, t, 520, 1290, k, (255, 240, 200), 1.25)
    im = P.hud_timer(im, timer3(t), t, cx=180, cy=1180, s=0.78, hot=1.0,
                     label="COLLAR — OPEN" if t > UNLOCK else "COLLAR — LOCKED")
    if t > UNLOCK + 0.15:
        a2 = clamp((t - UNLOCK - 0.15) / 0.35)
        im = chip(im, "COLLAR RELEASED — FREE", 540, 300, (80, 240, 170), 1.0, a=a2)
    if SHATTER < t < SHATTER + 1.7:
        sc = 1.0 + 0.25 * (1 - clamp((t - SHATTER) / 0.25))
        B.draw(im, (W // 2, 420), "শব্দ!", int(96 * sc), (255, 250, 240), weight=800, anchor="ma")
    dx, dy = P.shake(t, 3.0 + 9.0 * shout * (1 - after * 0.7), seed=2.4)
    return P.cam(im, 1.02 + 0.05 * clamp(tt / 7.5), 520 + dx, 1060 + dy)


# ---------------------------------------------------------------- শট ৪: দ্য টুইস্ট
def shot_twist(t):
    tt = t - S0["twist"]
    op = clamp((t - DOOR) / 1.4)
    on = clamp((t - ONAIR) / 0.6)
    im = control_room(t, 0.8)
    im = monitor(im, t, 540, 780, 520, 380, on, on, glitch=0.5 * on)
    im = iron_door(im, t, op)
    im = K.actor(im, RYAN, x=812, ground=1880, scale=0.74,
                 tint=(170, 210, 240), tint_k=0.20, hit_at=(540, 780), cool=(84, 96, 128),
                 eyes=0.75 * K.blink(t, 0.5, 2.2), brow=-0.35, mouth=0.22, mshape="OO",
                 tilt=0.12, turn=-0.30, head_drop=4,
                 breath=1.0 + 0.4 * math.sin(t * 3.4), sweat=0.8, sweat_ph=t * 2.0,
                 sway=1.6 * math.sin(t * 1.5),
                 arm_l=(24, 30), arm_r=(-24, 30), fist_l=0.4, fist_r=0.4, shadow=0.0)
    if tt > 0.7 and t < ONAIR + 0.05:
        im = step_card(im, t, S0["twist"] + 0.7, ["ভিলেন নেই — রুম একদম ফাঁকা!"], 210, (150, 210, 235), 42)
    if t > ONAIR:
        im = step_card(im, t, ONAIR + 0.1, ["স্ক্রিনে… রায়ান নিজে!"], 210, (255, 96, 84), 44)
    if t > LAUGH:
        k = clamp((t - LAUGH) / 0.4)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        for i in range(3):
            rr = 60 + i * 70 + 20 * math.sin(t * 9 + i)
            d.arc([880 - rr, 330 - rr, 880 + rr, 330 + rr], 300, 60,
                  fill=(255, 120, 90, int(180 * k)), width=6)
        im.alpha_composite(lay)
    dx, dy = P.shake(t, 1.6 + 3.0 * on, seed=3.1)
    return P.cam(im, 1.03 + 0.06 * K.ease(tt / 7.8), 540 + dx, 980 + dy)


# ---------------------------------------------------------------- শট ৫: ফাইনাল + লুপ
def shot_final(t):
    tt = t - S0["final"]
    im = control_room(t, 0.55)
    im = monitor(im, t, 540, 780, 560, 410, 1.0, 1.0, glitch=0.35 + 0.25 * math.sin(t * 5))
    im = P.red_grade(im, 0.10)
    im = K.actor(im, RYAN, x=812, ground=1880, scale=0.72,
                 tint=(255, 150, 140), tint_k=0.22, hit_at=(540, 780), cool=(96, 74, 96),
                 eyes=1.0 * K.blink(t, 0.25, 1.6), brow=-0.9, mouth=0.34, mshape="OO",
                 tilt=0.16, turn=-0.34, head_drop=-6,
                 breath=1.2 + 0.5 * math.sin(t * 5.0), sweat=0.9, sweat_ph=t * 2.4,
                 sway=2.0 * math.sin(t * 2.4),
                 arm_l=(30, 36), arm_r=(-30, 36), fist_l=0.7, fist_r=0.7, shadow=0.0)
    im = big_screen_text(im, t, BIGTXT)
    if t > BIGTXT + 0.5:
        a = clamp((t - BIGTXT - 0.5) / 0.5)
        im = chip(im, "PART 3 — FINAL", W - 230, 250, (255, 70, 58), 0.95, a=a)
        im = chip(im, "PUZZLE 03 / 03", 226, 250, (120, 216, 236), 0.95, a=a)
    if t > BIGTXT + 1.6:
        a = clamp((t - BIGTXT - 1.6) / 0.5)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rounded_rectangle([120, 1290, W - 120, 1382], radius=16, fill=(8, 10, 14, int(220 * a)),
                            outline=(255, 200, 96, int(210 * a)), width=4)
        im.alpha_composite(lay)
        B.draw(im, (W // 2, 1312), "সিরিজের সমাপ্তি — কমেন্টে জানান", 40, (255, 214, 96),
               weight=800, anchor="ma")
    dx, dy = P.shake(t, 1.5 + 4.0 * clamp((t - BIGTXT) / 3.0), seed=4.3)
    return P.cam(im, 1.04 + 0.06 * clamp(tt / 8.0), 540 + dx, 900 + dy)


def shot_loop(t):
    tt = t - 43.0
    if tt < 0.14:
        return Image.new("RGBA", (W, H), (255, 255, 255, 255))
    return shot_hook(0.0)


SHOT_FN = {"hook": shot_hook, "deduce": shot_deduce, "action": shot_action,
           "twist": shot_twist, "final": shot_final, "loop": shot_loop}

# ---------------------------------------------------------------- ক্যাপশন
CAPS = [
    (0.10, S0["deduce"] - 0.15, "৭ সেকেন্ড — অ্যাসিড পা ছুঁয়ে গেছে", ["৭ সেকেন্ড"], []),
    (S0["deduce"], S0["action"], "শব্দের ভর নেই — কম্পাঙ্কেই কাচ ভাঙে", ["শব্দের"], []),
    (S0["action"], S0["twist"], "শব্দ! — টিউব চৌচির, কলার খুলে গেল", ["শব্দ!"], []),
    (S0["twist"], S0["final"], "কোনো ভিলেন নেই — স্ক্রিনে রায়ান নিজে", ["ভিলেন"], []),
    (S0["final"], DUR - 2.1, "আপনি কি এই টুইস্টটা ধরেছিলেন?", ["টুইস্টটা"], []),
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
                    plain = wd.strip("—,.!?“”\"")
                    col = GOLD if any(plain and plain in k for k in yk) else (252, 250, 248)
                    if any(plain and plain in k for k in rk):
                        col = (255, 120, 96)
                    B.draw(lay, (xx, y), wd, size, col, weight=800, anchor="la")
                    xx += B.width(wd, size) + gap
            im.alpha_composite(lay)
    return im


def frame(t):
    im = SHOT_FN[shot_at(t)](t)
    im = vignette(im.convert("RGB"), 0.42).convert("RGBA")
    im = draw_caps(im, t).convert("RGB")
    return im


# ---------------------------------------------------------------- অডিও
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(31)
    mix = np.zeros(n, np.float32)
    mix += (0.062 * np.sin(2 * np.pi * 46 * t) + 0.038 * np.sin(2 * np.pi * 69 * t)).astype(np.float32)
    mix += (np.convolve(rng.standard_normal(n), np.ones(1500) / 1500, mode="same") * 0.08).astype(np.float32)

    def add(sig, at, gain=1.0):
        j = int(at * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            return
        m = min(len(sig), n - j)
        if m > 0:
            mix[j:j + m] += (sig[:m] * gain).astype(np.float32)

    # অ্যাসিড হিস (পুরো ভিডিও)
    lh = int(DUR * SR)
    xh = np.arange(lh) / SR
    hiss = np.convolve(rng.standard_normal(lh), np.ones(20) / 20, mode="same") * 0.085
    hiss += np.sin(2 * np.pi * 2200 * xh) * 0.012
    env = 0.55 + 0.45 * np.clip(xh / 6.0, 0, 1)
    add(hiss * env, 0.0)
    # বুদবুদ
    for k in range(34):
        at = 0.4 + k * 1.22
        l2 = int(0.10 * SR)
        x2 = np.arange(l2) / SR
        fr = 260 + 300 * ((k * 5) % 6)
        add(np.sin(2 * np.pi * fr * x2) * np.exp(-x2 * 45) * 0.10, at)
    # কাউন্টডাউন বিপ
    bt = 0.4
    while bt < SHOUT:
        l3 = int(0.09 * SR)
        x3 = np.arange(l3) / SR
        add(np.sin(2 * np.pi * 1380 * x3) * np.exp(-x3 * 20) * 0.14, bt)
        bt += 0.42
    # হাই-ফ্রিকোয়েন্সি ভাইব্রেশন (ডিডাকশন)
    l4 = int((S0["action"] - S0["deduce"]) * SR)
    x4 = np.arange(l4) / SR
    vib = (np.sin(2 * np.pi * 3100 * x4) * 0.5 + np.sin(2 * np.pi * 4650 * x4) * 0.3)
    vib *= 0.045 * (0.5 + 0.5 * np.sin(2 * np.pi * 6.0 * x4))
    add(vib.astype(np.float32), S0["deduce"])
    # শ্বাস নেওয়া + চিৎকার (ভয়েস ছাড়া, শুধু এফেক্ট)
    l5 = int(0.5 * SR)
    x5 = np.arange(l5) / SR
    add(np.sin(2 * np.pi * (180 + 220 * x5) * x5) * np.exp(-x5 * 4) * 0.10, SHOUT - 0.45)
    l6 = int(0.7 * SR)
    x6 = np.arange(l6) / SR
    scream = np.convolve(rng.standard_normal(l6), np.ones(50) / 50, mode="same") * 0.35
    scream += np.sin(2 * np.pi * 720 * x6) * 0.18 * (1 + 0.3 * np.sin(2 * np.pi * 9 * x6))
    add(scream * np.exp(-x6 * 3.2), SHOUT)
    # কাচ ভাঙা
    l7 = int(1.6 * SR)
    x7 = np.arange(l7) / SR
    sh = np.convolve(rng.standard_normal(l7), np.ones(14) / 14, mode="same") * np.exp(-x7 * 7) * 0.9
    for k in range(26):
        st = rng.uniform(0, 0.55)
        l8 = int(0.09 * SR)
        x8 = np.arange(l8) / SR
        sh[int(st * SR):int(st * SR) + l8] += (np.sin(2 * np.pi * rng.uniform(2400, 6200) * x8)
                                              * np.exp(-x8 * 60) * 0.25)[:l8]
    add(sh, SHATTER)
    # আনলক ক্লিক
    for k, off in enumerate((0.0, 0.16)):
        l9 = int(0.06 * SR)
        x9 = np.arange(l9) / SR
        add(np.sin(2 * np.pi * (1400 if k == 0 else 900) * x9) * np.exp(-x9 * 90) * 0.30, UNLOCK + off)
    # স্বস্তির কর্ড
    l10 = int(3.0 * SR)
    x10 = np.arange(l10) / SR
    chord = (np.sin(2 * np.pi * 147 * x10) * 0.5 + np.sin(2 * np.pi * 220 * x10) * 0.3
             + np.sin(2 * np.pi * 294 * x10) * 0.2) * np.clip(x10 / 0.5, 0, 1) * np.exp(-x10 * 0.8) * 0.13
    add(chord, UNLOCK + 0.35)
    # দরজার গুড়গুড়
    l11 = int(2.2 * SR)
    x11 = np.arange(l11) / SR
    rum = np.convolve(rng.standard_normal(l11), np.ones(700) / 700, mode="same") * 0.34
    rum += np.sin(2 * np.pi * 28 * x11) * 0.10
    add(rum * np.clip(x11 / 0.4, 0, 1) * np.exp(-x11 * 1.1), DOOR)
    # পিনপতন নীরবতা → অশুভ হাসি
    l12 = int(3.4 * SR)
    x12 = np.arange(l12) / SR
    laugh = np.zeros(l12, np.float32)
    for k in range(9):
        st = k * 0.26
        ll = int(0.22 * SR)
        xx = np.arange(ll) / SR
        f0 = 210 - k * 9 + 24 * np.sin(2 * np.pi * 5.5 * xx)
        laugh[int(st * SR):int(st * SR) + ll] += (np.sin(2 * np.pi * f0 * xx)
                                                 * np.exp(-xx * 11) * 0.30)[:ll]
    laugh += np.convolve(rng.standard_normal(l12), np.ones(240) / 240, mode="same") * 0.05
    add(laugh, LAUGH)
    # রিভিল স্টিং
    l13 = int(1.6 * SR)
    x13 = np.arange(l13) / SR
    sting = (np.sin(2 * np.pi * 98 * x13) * 0.5 + np.sin(2 * np.pi * 147 * x13) * 0.35
             + np.sin(2 * np.pi * 233 * x13) * 0.2) * np.exp(-x13 * 1.8) * 0.20
    add(sting, BIGTXT)
    # হার্টবিট
    bt = 0.6
    rate = 0.78
    while bt < DUR - 2.2:
        for off, g in ((0.0, 1.0), (0.17, 0.6)):
            l14 = int(0.17 * SR)
            x14 = np.arange(l14) / SR
            add(np.sin(2 * np.pi * 52 * x14) * np.exp(-x14 * 26) * 0.38 * g, bt + off)
        rate = max(0.40, rate - 0.006)
        bt += rate
    # রাইজার
    l15 = int(2.0 * SR)
    x15 = np.arange(l15) / SR
    frq = 100 * (1800 / 100) ** (x15 / 2.0)
    add(np.sin(2 * np.pi * np.cumsum(frq) / SR) * (x15 / 2.0) ** 2.4 * 0.20, DUR - 2.35)
    # VO ডাকিং + পিনপতন
    duck = np.ones(n, np.float32)
    for c in ORDER:
        a0, a1 = VO[c] - 0.14, VEND[c] + 0.18
        duck -= 0.55 * (np.clip((t - a0) / 0.12, 0, 1) * np.clip((a1 - t) / 0.12, 0, 1))
    sil = np.clip((t - (ONAIR - 0.55)) / 0.10, 0, 1) * np.clip((LAUGH - t) / 0.10, 0, 1)
    duck *= (1 - 0.97 * sil)
    mix *= np.clip(duck, 0.03, 1.0)
    for c in ORDER:
        a = AUD[c]
        wet = np.convolve(a, np.ones(1400) / 1400, mode="same") * 0.4
        sig = (a + wet * 0.14).astype(np.float32)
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
    mix[-int(0.28 * SR):] *= np.linspace(1, 0, int(0.28 * SR))
    mix = mix / (float(np.abs(mix).max()) or 1.0) * 0.88
    p = os.path.join(BUILD, "pz3-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ---------------------------------------------------------------- রেন্ডার
def _encode(out, secs=None, audio=None):
    raw = os.path.join(BUILD, "_pz3.mp4")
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
    mix = build_audio()
    _encode(os.path.join(BUILD, "puzzle3-story.mp4"), None, mix)


def preview(sec=18.0):
    mix = build_audio()
    wv = os.path.join(BUILD, "_pz3_preview.wav")
    with wave.open(mix) as r:
        fr = r.readframes(int(sec * SR))
    with wave.open(wv, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(fr)
    _encode(os.path.join(BUILD, "puzzle3-preview.mp4"), sec, wv)
    os.remove(wv)


def qa():
    os.makedirs("/tmp/pz3q", exist_ok=True)
    for i in range(18):
        t = i * DUR / 18 + 0.2
        frame(min(t, DUR - 0.1)).save("/tmp/pz3q/f%02d.png" % i)
    print("qa ok")


def thumb():
    im = shot_final(BIGTXT + 1.15).convert("RGBA")
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(8):
        d.rectangle([0, 1290 + i * 20, W, 1310 + i * 20], fill=(6, 5, 9, 20 + 30 * i))
    d.rectangle([0, 1450, W, H], fill=(7, 6, 10, 250))
    im = Image.alpha_composite(im, lay.filter(ImageFilter.GaussianBlur(6)))
    B.draw(im, (W // 2, 1462), "মাস্টারমাইন্ড আসলে কে?", 74, (255, 214, 96), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1572), "ভিলেন ছিল রায়ান নিজেই!", 62, (255, 250, 246), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1668), "অবিশ্বাস্য সমাপ্তি — কমেন্টে জানান", 42, (140, 230, 255),
           weight=700, anchor="ma")

    im.convert("RGB").save(os.path.join(BUILD, "puzzle3-thumb.png"))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    print("VO:", {k: (round(v, 2), round(VEND[k], 2)) for k, v in VO.items()}, "end", round(_prev, 2))
    {"qa": qa, "thumb": thumb, "preview": preview}.get(cmd, render)()
