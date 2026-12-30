"""pf2_film.py — "প্যারাডক্সের ফাঁদে কম্পিউটার ধ্বংস! কিন্তু এরপর যা ঘটল... (Part 2)".

45s · 1080x1920 · 24fps · সিমলেস লুপ।
শট: hook → paradox → crash → chamber → wires → loop।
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
ASSETS = os.path.join(os.path.dirname(P.ASSETS), "pf2")

INK, RED, GOLD, CYAN = P.INK, P.RED, P.GOLD, P.CYAN
ACID = (110, 246, 176)
THUMB = False

cel.CHAR["farhan"] = dict(
    skin=(214, 164, 122), hair=(32, 26, 28), shirt=(238, 240, 244),
    pant=(54, 58, 70), shoe=(30, 30, 36), style="short", beard=(54, 42, 38),
)
FAR = cel.CHAR["farhan"]

ORDER = ["q1", "q2", "q3", "q4", "q5", "q6"]
AUD = {}
for c in ORDER:
    with wave.open(os.path.join(ASSETS, "w", c + ".wav")) as w:
        AUD[c] = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0


def _span(a, thr=0.03):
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

SHOTS = [(0.0, "hook"), (VO["q2"] - 0.10, "paradox"), (VO["q3"] - 0.10, "crash"),
         (VO["q5"] - 0.10, "chamber"), (VO["q6"] - 0.10, "wires"), (43.0, "loop")]
S0 = {k: v for v, k in SHOTS}
SHOUT = S0["paradox"] + 1.30          # চিৎকার
FREEZE = S0["paradox"] + 0.70         # টাইম-ফ্রিজ
BOOM = S0["crash"] + 0.35             # ERROR শুরু
SPARK = S0["crash"] + 9.4             # শর্ট সার্কিট
FALL = S0["crash"] + 12.3             # ফাঁস খুলে পড়ে যাওয়া
WALL = S0["chamber"] + 0.95           # দেওয়াল ফেটে চেম্বার
DETON = S0["chamber"] + 2.6           # ডিটোনেটর সক্রিয়
CUT = S0["wires"] + 3.2               # তারের ক্লোজ-আপ শুরু


def shot_at(t):
    cur = SHOTS[0]
    for s in SHOTS:
        if t >= s[0] - 1e-9:
            cur = s
    return cur[1]


def sent(t):
    if t < S0["paradox"]:
        return max(0, 2 - int(t * 0.55))
    if t < FALL:
        return 1
    return 0


def det_val(t):
    if t < DETON:
        return 15
    return max(0, 15 - int((t - DETON) * 1.05))


# ---------------------------------------------------------------- প্রপ
def acid_pit(im, t, surf=1760, k=1.0, churn=1.0, x0=0, x1=W):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    pts = [(x0, H), (x0, surf + 12)]
    xw = max(30, x1 - x0)
    for x in range(x0, x1 + 30, 26):
        pts.append((x, surf + 16 * math.sin(x * 0.009 + t * 4.2 * churn)
                    + 8 * math.sin(x * 0.026 - t * 6.1 * churn)))
    pts.append((x1, H))
    d.polygon(pts, fill=(24, 96, 78, 235))
    d.polygon(pts[:2] + pts[2:-1] + [(x1, surf + 60), (x0, surf + 60)], fill=ACID + (222,))
    for j in range(20):
        px = x0 + (j * 121 + int(t * 80 * churn)) % xw
        py = surf + 26 + ((j * 67 + int(t * 150 * churn)) % max(30, H - surf - 40))
        r = 5 + 7 * abs(math.sin(t * 3.1 + j))
        d.ellipse([px - r, py - r, px + r, py + r], fill=(226, 255, 240, 170))
    d.line([(x0, surf + 2), (x1, surf + 2)], fill=(196, 255, 232, 240), width=6)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), 540, surf, 300, (70, 250, 190), 0.42 * k).convert("RGBA")
    return im


def pit_walls(im):
    """অন্ধকার গর্ত — নিচের দিকে গভীরতা + দুই পাশের দেয়াল।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(26):
        y = 940 + i * 26
        al = int(238 * (i / 25.0) ** 0.75)
        d.rectangle([0, y, W, y + 27], fill=(3, 4, 7, al))
    for sg in (0, 1):
        xa, xb = (0, 186) if sg == 0 else (W - 186, W)
        xc, xd = (128, 0) if sg == 0 else (W - 128, W)
        d.polygon([(xa, 880), (xb, 880), (xd, H), (xc, H)], fill=(7, 7, 10, 255))
        for k in range(6):
            y = 900 + k * 150
            d.line([(xb, y), (xb + (-46 if sg == 0 else 46), y + 110)], fill=(17, 16, 22, 240), width=7)
    im.alpha_composite(lay)
    return im


def pit_room(t, glow=1.0):
    im = Image.new("RGBA", (W, H), (7, 8, 10, 255))
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(0, W + 220, 200):
        d.rectangle([i - 24, 0, i + 170, 1440], fill=(14, 15, 20, 255))
        d.line([(i + 170, 0), (i + 170, 1440)], fill=(6, 6, 9, 255), width=5)
    d.line([(120, 240), (W - 120, 240)], fill=(30, 32, 40), width=10)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), 540, 232, 520, (200, 210, 240), 0.20 * glow).convert("RGBA")
    return im


def rope_rig(im, t, x, neck_y, tight=0.0, cut=0.0, s=1.0):
    """সিলিং থেকে দড়ি + কলার — cut>0 হলে দড়ি কেটে যায়।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    sway = 3.0 * math.sin(t * 2.2)
    if cut <= 0.001:
        d.line([(x + sway, 240), (x + sway * 0.4, neck_y - 60)], fill=(170, 148, 110), width=14)
        d.line([(x + sway + 5, 240), (x + sway * 0.4 + 5, neck_y - 60)], fill=(212, 190, 146), width=4)
        for k in range(4):
            yy = 280 + k * 240
            d.line([(x + sway - 10, yy), (x + sway + 10, yy)], fill=(126, 108, 80), width=5)
    else:
        kk = clamp(cut)
        d.line([(x + sway, 240), (x + sway, 240 + 90 + 40 * kk)], fill=(170, 148, 110), width=14)
        for j in range(3):
            d.line([(x - 10, 330 + j * 8), (x + 14, 360 + j * 12)], fill=(196, 176, 140), width=4)
    # কলার
    k = s
    rr = (92 - 7 * tight) * k
    d.ellipse([x - rr, neck_y - 44 * k, x + rr, neck_y + 44 * k], fill=(48, 50, 60),
              outline=INK, width=max(3, int(8 * k)))
    d.ellipse([x - rr + 14 * k, neck_y - 32 * k, x + rr - 14 * k, neck_y + 32 * k],
              fill=(20, 20, 26), outline=(112, 116, 130), width=max(2, int(4 * k)))
    for sg in (-1, 1):
        d.rounded_rectangle([x + sg * 84 * k - 18 * k, neck_y - 28 * k,
                             x + sg * 84 * k + 18 * k, neck_y + 28 * k],
                            radius=max(3, int(7 * k)), fill=(72, 76, 88), outline=INK,
                            width=max(2, int(4 * k)))
        led = (255, 70, 56) if t < FALL else (80, 240, 170)
        r = (8 + 3 * math.sin(t * 9.0)) * k
        d.ellipse([x + sg * 30 * k - r, neck_y + 26 * k - r,
                   x + sg * 30 * k + r, neck_y + 26 * k + r], fill=led)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), x, neck_y + 26 * s, 170 * s,
                     (255, 70, 56) if t < FALL else (80, 240, 170), 0.28).convert("RGBA")
    return im


def logic_panels(im, t, k, phase=0.0):
    """দুই প্যানেল: TRUE → ফাঁসি, FALSE → গ্যাস; তীর দুদিকে (লুপ)।"""
    a = clamp(k)
    if a <= 0.01:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    hot_l = 0.5 + 0.5 * math.sin(t * 3.4 + phase)
    hot_r = 1.0 - hot_l
    boxes = [(60, 640, 510, 1250, "TRUE", (255, 96, 80), hot_l, "ফাঁসি"),
             (570, 640, 1020, 1250, "FALSE", (120, 210, 255), hot_r, "বিষাক্ত গ্যাস")]
    for (x0, y0, x1, y1, lab, col, hot, bn) in boxes:
        d.rounded_rectangle([x0, y0, x1, y1], radius=20, fill=(9, 10, 14, int(238 * a)),
                            outline=col + (int((120 + 120 * hot) * a),), width=6)
        K.enl(lay, x0 + 26, y0 + 22, lab, 34, col, 4, alpha=int(240 * a))
        d.ellipse([x0 + 40, y0 + 96, x0 + 96, y0 + 152],
                  fill=(int(40 + 160 * hot), int(30 + 40 * hot), int(40 + 30 * hot), int(230 * a)))
        # আইকন: ফাঁস / গ্যাস
        if lab == "TRUE":
            d.line([(x1 - 110, y0 + 96), (x1 - 110, y0 + 210)], fill=(210, 190, 150), width=8)
            d.ellipse([x1 - 152, y0 + 206, x1 - 68, y0 + 290], outline=(210, 190, 150), width=9)
        else:
            for j in range(4):
                r = 26 + j * 16
                d.ellipse([x1 - 110 - r, y0 + 150 - r * 0.6, x1 - 110 + r, y0 + 150 + r * 0.6],
                          outline=(120, 210, 255, int((150 - j * 26) * a)), width=4)
        B.draw(lay, ((x0 + x1) // 2, y1 - 130), bn, 48, col, weight=800, anchor="ma")
    im.alpha_composite(lay)
    return im



def code_rain(im, t, k, x0=60, y0=262, x1=1020, y1=556):
    a = clamp(k)
    if a <= 0.01:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rounded_rectangle([x0 - 22, y0 - 20, x1 + 22, y1 + 22], radius=20, fill=(26, 24, 30, int(245 * a)),
                        outline=(64, 62, 72, int(240 * a)), width=6)
    d.rounded_rectangle([x0, y0, x1, y1], radius=14, fill=(40, 6, 8, int(238 * a)),
                        outline=(255, 70, 56, int(225 * a)), width=5)
    for c in range(14):
        for r in range(6):
            if (c * 7 + r * 3 + int(t * 9)) % 5 == 0:
                xx = x0 + 30 + c * 66
                yy = y0 + 44 + r * 40
                d.rectangle([xx, yy, xx + 22, yy + 14],
                            fill=(255, int(90 + 100 * ((c + r) % 3)), 80, int(200 * a)))
    im.alpha_composite(lay)
    K.enl(im, x0 + 78, y0 + 34, "ERROR : LOGIC CONFLICT", 30, (255, 120, 100), 2, alpha=int(240 * a))
    return im


def crack(im, t, k, x=540, y=400):
    a = clamp(k)
    if a <= 0.02:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.polygon([(x - 120, y - 90), (x - 40, y - 40), (x + 10, y - 120), (x + 90, y - 30),
               (x + 140, y - 70), (x + 110, y + 60), (x + 30, y + 30), (x - 10, y + 120),
               (x - 80, y + 40)], fill=(6, 5, 8, int(250 * a)))
    for (dx0, dy0, dx1, dy1) in ((-150, -100, -60, -30), (20, -140, 20, -30), (100, -90, 60, -10),
                                 (150, 40, 70, 30), (30, 130, 20, 60), (-120, 60, -60, 30)):
        d.line([(x + dx0, y + dy0), (x + dx1, y + dy1)], fill=(255, 236, 200, int(210 * a)), width=4)
        d.line([(x + dx0 + 12, y + dy0 + 8), (x + dx1 + 10, y + dy1 + 6)],
               fill=(140, 200, 255, int(150 * a)), width=2)
    im.alpha_composite(lay)
    return im


def sparks(im, t, k, x, y):
    a = clamp(k)
    if a <= 0.01:
        return im
    rng = np.random.default_rng(int(t * 24) % 997)
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for j in range(24):
        ang = rng.uniform(-2.6, -0.5)
        sp = rng.uniform(90, 340)
        px = x + math.cos(ang) * sp * a
        py = y + math.sin(ang) * sp * a + 420 * a * a
        r = rng.uniform(2.5, 5.5)
        d.ellipse([px - r, py - r, px + r, py + r], fill=(255, int(rng.uniform(190, 250)), 140, 235))
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), x, y, 300, (255, 190, 90), 0.5 * a).convert("RGBA")
    return im


def smoke(im, t, k, x, y):
    a = clamp(k)
    if a <= 0.01:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for j in range(7):
        ph = (t * 0.7 + j * 0.7) % 2.6
        px = x + math.sin(ph * 1.7 + j) * 80
        py = y - ph * 150
        r = 60 + ph * 70
        d.ellipse([px - r, py - r * 0.8, px + r, py + r * 0.8],
                  fill=(70, 66, 70, int(70 * a * (1 - ph / 2.6))))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(18)))
    return im


def chamber(im, t, k, tval=15):
    """দেওয়ালের ভেতর থেকে বেরোনো কাঁচের চেম্বার — ব্রিফকেস + ডিটোনেটর।"""
    a = clamp(k)
    if a <= 0.01:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    dx = int(130 * (1 - a))
    x0, y0, x1, y1 = 300 + dx, 548, W - 50 + dx, 1732
    # দেওয়ালের ফাটল
    d.polygon([(x0 - 110, y0 - 30), (x0 - 40, y0 - 110), (x0 - 60, y1 + 26), (x0 - 130, y1 + 10)],
              fill=(5, 5, 7, 255))
    for k2 in range(5):
        yy = y0 + 60 + k2 * 240
        d.line([(x0 - 96, yy), (x0 - 40, yy + 90)], fill=(28, 26, 34, 255), width=8)
    d.rounded_rectangle([x0, y0, x1, y1], radius=18, fill=(120, 190, 220, int(62 * a)),
                        outline=(200, 238, 250, int(215 * a)), width=6)
    d.rectangle([x0 + 18, y0 + 18, x1 - 18, y1 - 18], outline=(150, 210, 235, int(120 * a)), width=3)
    for i in range(3):
        d.line([(x0 + 60 + i * 130, y0 + 40), (x0 + 20 + i * 130, y0 + 260)],
               fill=(220, 245, 255, int(40 * a)), width=14)
    # ব্রিফকেস
    bx0, by0 = x0 + 54, y0 + 300
    d.rounded_rectangle([bx0, by0, bx0 + 330, by0 + 250], radius=14, fill=(58, 44, 34),
                        outline=INK, width=7)
    d.rectangle([bx0 + 20, by0 + 92, bx0 + 310, by0 + 104], fill=(120, 96, 60))
    d.rounded_rectangle([bx0 + 130, by0 - 26, bx0 + 200, by0 + 10], radius=8, fill=(90, 74, 50),
                        outline=INK, width=5)
    for j in range(3):
        d.rounded_rectangle([bx0 + 36 + j * 92, by0 + 134, bx0 + 100 + j * 92, by0 + 200],
                            radius=6, fill=(214, 178, 84), outline=(120, 94, 40), width=4)
    B.draw(lay, (bx0 + 165, by0 + 30), "১০ কোটি", 34, (255, 226, 150), weight=800, anchor="ma")
    for (ex, ey, es) in ((x0 + 58, 1382, 1.0), (x0 + 336, 1440, 0.95)):
        d.rounded_rectangle([ex, ey, ex + 210 * es, ey + 118 * es], radius=10,
                            fill=(48, 38, 30), outline=INK, width=6)
        d.rectangle([ex + 16, ey + 34, ex + 194 * es, ey + 44], fill=(150, 122, 74))
        for j in range(3):
            d.rounded_rectangle([ex + 22 + j * 60 * es, ey + 54, ex + 62 * es + j * 60 * es, ey + 98],
                                radius=5, fill=(226, 190, 96), outline=(120, 94, 40), width=3)
    # ডিটোনেটর
    dx0, dy0 = x0 + 430, y0 + 350
    d.rounded_rectangle([dx0, dy0, dx0 + 240, dy0 + 200], radius=12, fill=(30, 34, 40),
                        outline=INK, width=6)
    d.rounded_rectangle([dx0 + 18, dy0 + 18, dx0 + 222, dy0 + 104], radius=8, fill=(20, 6, 8),
                        outline=(255, 90, 70), width=4)
    K.enl(lay, dx0 + 46, dy0 + 40, "00:%02d" % max(0, tval), 34, (255, 90, 70), 2)
    d.ellipse([dx0 + 30, dy0 + 126, dx0 + 72, dy0 + 168], fill=(210, 40, 32))
    d.ellipse([dx0 + 168, dy0 + 126, dx0 + 210, dy0 + 168], fill=(60, 200, 150))
    for j in range(2):
        d.line([(dx0 + 52 + j * 136, dy0 + 168), (dx0 + 52 + j * 136, dy0 + 280)],
               fill=(190, 240, 250, 190), width=9)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), (x0 + x1) // 2, y0 + 380, 640, (120, 220, 245), 0.26 * a).convert("RGBA")
    im = K._glow_add(im.convert("RGB"), dx0 + 120, dy0 + 62, 300, (255, 70, 50), 0.34 * a).convert("RGBA")
    return im


def glass_wires(im, t, k, tval=9):
    """এক্সট্রিম ক্লোজ-আপ: দুটি স্বচ্ছ কাঁচের তার + কাঁপা হাতে গ্লাস-কাটার।"""
    a = clamp(k)
    if a <= 0.01:
        return im
    tt = t - S0["wires"]
    im2 = P.red_grade(im, 0.10)
    lay = Image.new("RGBA", im2.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i, x in enumerate((360, 720)):
        for w, col, al in ((76, (196, 240, 255), 15), (52, (210, 246, 255), 17),
                           (22, (240, 252, 255), 40)):
            d.rounded_rectangle([x - w // 2, 350, x + w // 2, H], radius=w // 2,
                                fill=col + (int(al * a),), outline=(206, 240, 255, int(150 * a)),
                                width=3)
        d.line([(x - 34, 356), (x - 34, H)], fill=(235, 252, 255, int(190 * a)), width=4)
        d.line([(x + 33, 356), (x + 33, H)], fill=(235, 252, 255, int(150 * a)), width=3)
        d.line([(x - 14, 356), (x - 14, H)], fill=(255, 255, 255, int(120 * a)), width=2)
        for j in range(8):
            yy = 470 + j * 170
            d.ellipse([x - 9, yy, x + 9, yy + 26], fill=(255, 255, 255, int(130 * a)))
    # কাটার — A ও B-এর মাঝে দোলাচল
    tipx = 392 + 250 * (0.5 + 0.5 * math.sin(tt * 1.35 - 0.7))
    jx = 5 * math.sin(t * 19.0) + 3 * math.sin(t * 7.3)
    jy = 4 * math.sin(t * 23.0)
    bx, by = tipx + jx, 1012 + jy
    d.polygon([(bx, by), (bx + 24, by - 12), (bx + 158, by - 26), (bx + 158, by + 26),
               (bx + 24, by + 12)], fill=(196, 208, 222), outline=INK, width=6)
    d.polygon([(bx + 30, by - 7), (bx + 150, by - 16), (bx + 150, by - 2), (bx + 30, by + 2)],
              fill=(242, 250, 255))
    d.polygon([(bx - 6, by - 13), (bx + 16, by - 17), (bx + 16, by + 17), (bx - 6, by + 13)],
              fill=(120, 240, 255), outline=INK, width=3)
    d.rounded_rectangle([bx + 158, by - 34, bx + 238, by + 34], radius=14,
                        fill=(54, 58, 70), outline=INK, width=6)
    for j in range(3):
        d.line([(bx + 170, by - 18 + j * 18), (bx + 226, by - 18 + j * 18)],
               fill=(84, 90, 106), width=5)
    im2.alpha_composite(lay)
    im2 = hand_grip(im2, int(bx + 224), int(by + 2), t, a)
    K.enl(im2, 176, 372, "WIRE A", 30, (200, 240, 255), 3, alpha=int(225 * a))
    K.enl(im2, 806, 372, "WIRE B", 30, (200, 240, 255), 3, alpha=int(225 * a))
    lay3 = Image.new("RGBA", im2.size, (0, 0, 0, 0))
    d3 = ImageDraw.Draw(lay3)
    for i in range(30):
        y0 = 1224 + i * 10
        al = int(190 * a * math.sin(math.pi * (i / 29.0)) ** 0.6)
        d3.rectangle([0, y0, W, y0 + 11], fill=(8, 6, 10, al))
    im2.alpha_composite(lay3)
    if not THUMB:
        B.draw(im2, (540, 1288), "দুটোই সমান স্বচ্ছ!", 44, (255, 214, 120), weight=800, anchor="ma")
        B.draw(im2, (540, 1378), "কোনটা কাটবে?", 60, (255, 250, 246), weight=800, anchor="ma")
    if tval <= 4:
        pl = int(46 * (0.5 + 0.5 * math.sin(t * 12.0)))
        pl = int(pl * clamp((4 - tval) / 4.0 + 0.3))
        lay2 = Image.new("RGBA", im2.size, (255, 40, 30, pl))
        im2 = Image.alpha_composite(im2.convert("RGBA"), lay2)
    return im2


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


# ---------------------------------------------------------------- শট ১: হুক
def shot_hook(t):
    im = pit_room(t, 1.0)
    im = pit_walls(im)
    im = acid_pit(im, t, 1742 + 14 * clamp(t / 5.4), 1.0, 1.0, 168, W - 168)
    im = rope_rig(im, t, 540, 1126, 0.35, s=0.78)
    im = K.actor(im, FAR, x=540, ground=1500, scale=0.78,
                 tint=(220, 240, 255), tint_k=0.20, hit_at=(540, 900), cool=(70, 90, 120),
                 eyes=1.0 * K.blink(t, 0.2, 0.8), brow=-1.0, mouth=0.55, mshape="AA",
                 tilt=0.06, turn=0.04, head_drop=-14,
                 breath=2.0 + 0.9 * math.sin(t * 10.0), sweat=1.0, sweat_ph=t * 3.6,
                 sway=3.6 * math.sin(t * 2.6),
                 arm_l=(58, 26), arm_r=(-58, 26), fist_l=0.9, fist_r=0.9, shadow=0.0)
    im = P.hud_timer(im, sent(t), t, cx=182, cy=1080, s=0.74, hot=1.0, label="SENTENCE")
    im = chip(im, "ACID — 2 METERS BELOW", 540, 604, (255, 96, 70), 0.86, 1.0,
              0.5 + 0.4 * math.sin(t * 6.0))
    dx, dy = P.shake(t, 4.5, seed=1.4)
    return P.cam(im, 1.03 + 0.06 * clamp(t / 5.4), 540 + dx, 1075 + dy)


# ---------------------------------------------------------------- শট ২: প্যারাডক্স
def eyebolt(im, x, y, a):
    """চোখে বিদ্যুতের চমক।"""
    if a <= 0.02:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for sg in (-1, 1):
        px, py = x + sg * 54, y
        d.line([(px - 26, py - 34), (px + 6, py - 6), (px - 10, py + 2), (px + 24, py + 34)],
               fill=(210, 245, 255, int(235 * a)), width=5)
        d.line([(px + 20, py - 26), (px - 4, py - 2), (px + 12, py + 6), (px - 22, py + 36)],
               fill=(255, 250, 210, int(200 * a)), width=3)
    im.alpha_composite(lay)
    im = K._glow_add(im.convert("RGB"), x, y, 210, (150, 230, 255), 0.40 * a).convert("RGBA")
    return im


def shot_paradox(t):
    tt = t - S0["paradox"]
    shout = clamp((t - SHOUT) / 0.16)
    im = pit_room(t, 0.7)
    im = pit_walls(im)
    im = acid_pit(im, t, 1742, 0.5, 0.15, 168, W - 168)
    im = rope_rig(im, t, 540, 1126, 0.75, 0.0, s=0.78)
    im = K.actor(im, FAR, x=540, ground=1500, scale=0.78,
                 tint=(255, 236, 200) if t > SHOUT else (200, 226, 255),
                 tint_k=0.26, hit_at=(540, 900), cool=(86, 96, 130),
                 eyes=1.0 * K.blink(t, 0.1, 0.7), brow=-1.0,
                 mouth=0.35 + 0.62 * shout, mshape="AA",
                 tilt=0.04, turn=0.02, head_drop=-18,
                 breath=2.2 + 0.6 * math.sin(t * 12.0), sweat=1.0, sweat_ph=t * 4.0,
                 sway=1.2 * math.sin(t * 1.6),
                 arm_l=(64, 34), arm_r=(-64, 34), fist_l=1.0, fist_r=1.0, shadow=0.0)
    if shout > 0.30:
        mo = clamp((shout - 0.30) / 0.45)
        laym = Image.new("RGBA", im.size, (0, 0, 0, 0))
        dm = ImageDraw.Draw(laym)
        ww, hh2 = 26 + 16 * mo, 40 + 18 * mo
        dm.ellipse([540 - ww, 1028, 540 + ww, 1028 + hh2], fill=(52, 22, 30),
                   outline=(24, 16, 18), width=6)
        dm.ellipse([540 - ww * 0.5, 1028 + hh2 * 0.5, 540 + ww * 0.5, 1028 + hh2 * 0.98],
                   fill=(206, 96, 104))
        im.alpha_composite(laym)
    ec = 0.55 + 0.45 * math.sin(t * 22.0)
    if FREEZE - 0.15 < t < SHOUT + 0.45:
        im = eyebolt(im, 540, 962, clamp((t - FREEZE + 0.15) / 0.2) * ec)
    if SHOUT - 0.05 < t:
        k = clamp((t - SHOUT) / 0.3) * (1 - clamp((t - SHOUT - 1.7) / 0.5))
        for i in range(3):
            rr = (120 + i * 130) * (0.6 + 0.4 * k)
            lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(lay)
            d.arc([540 - rr, 860 - rr * 0.7, 540 + rr, 860 + rr * 0.7], 315, 45,
                  fill=(255, 240, 200, int(180 * k)), width=7)
            d.arc([540 - rr, 860 - rr * 0.7, 540 + rr, 860 + rr * 0.7], 135, 225,
                  fill=(255, 240, 200, int(180 * k)), width=7)
            im.alpha_composite(lay)
    # জমে যাওয়া বাতাসের কণা + নিঃশ্বাসের রেখা
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    rng2 = np.random.default_rng(11)
    drift = clamp((t - SHOUT) / 1.5)
    for j in range(40):
        px = 180 + (rng2.random() * 760 + t * 6 * drift) % 760
        py = 560 + (rng2.random() * 1100 + t * 8 * drift) % 1100
        r = 1.6 + rng2.random() * 2.6
        d.ellipse([px - r, py - r, px + r, py + r], fill=(226, 246, 255, int(70 + 60 * rng2.random())))
    im.alpha_composite(lay)
    dx, dy = P.shake(t, 2.0 + 7.0 * shout, seed=2.6)
    push = clamp((t - (SHOUT - 0.45)) / 0.55)
    im = P.cam(im, 1.16 + 0.90 * push, 540 + dx, 1000 - 70 * push + dy)
    if FREEZE < t < SHOUT + 0.22:
        im = chip(im, "TIME — FREEZE", 540, 120, (150, 230, 255), 0.92,
                  clamp((t - FREEZE) / 0.3), 0.28)
    if t > SHOUT + 0.18:
        a2 = clamp((t - SHOUT - 0.18) / 0.28)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        d.rounded_rectangle([56, 62, W - 56, 268], radius=22, fill=(9, 6, 8, int(238 * a2)),
                            outline=(255, 210, 96, int(230 * a2)), width=5)
        im.alpha_composite(lay)
        B.draw(im, (W // 2, 82), "“তোমরা আমাকে বিষাক্ত", 46, (255, 240, 220), weight=800, anchor="ma")
        B.draw(im, (W // 2, 156), "গ্যাসে মেরে ফেলবে!”", 46, (255, 214, 110), weight=800, anchor="ma")
    return im


# ---------------------------------------------------------------- শট ৩: ক্র্যাশ
def loop_path(im, t, k):
    """প্যানেল দুটির চারপাশে TRUE→FALSE→TRUE লুপিং তীর।"""
    a = clamp(k)
    if a <= 0.02:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    x0, y0, x1, y1, r = 30, 598, W - 30, 1290, 48
    col = (255, 214, 110, int(245 * a))
    d.line([(x0 + r, y0), (x1 - r, y0)], fill=col, width=9)
    d.line([(x0 + r, y1), (x1 - r, y1)], fill=col, width=9)
    d.line([(x0, y0 + r), (x0, y1 - r)], fill=col, width=9)
    d.line([(x1, y0 + r), (x1, y1 - r)], fill=col, width=9)
    d.arc([x0, y0, x0 + 2 * r, y0 + 2 * r], 180, 270, fill=col, width=9)
    d.arc([x1 - 2 * r, y0, x1, y0 + 2 * r], 270, 360, fill=col, width=9)
    d.arc([x0, y1 - 2 * r, x0 + 2 * r, y1], 90, 180, fill=col, width=9)
    d.arc([x1 - 2 * r, y1 - 2 * r, x1, y1], 0, 90, fill=col, width=9)
    span = x1 - x0 - 2 * r
    ph = (t * 230.0) % (2 * span)
    for j in (0, 1):
        p = (ph + j * span) % (2 * span)
        if p < span:
            ax, ay, dirn = x0 + r + p, y0, -1
        else:
            ax, ay, dirn = x1 - r - (p - span), y1, 1
        for q in range(6):
            tail = ax - dirn * (q * 26 + 14)
            al = int(230 * a * (1 - q / 6.0))
            d.line([(tail, ay), (tail - dirn * 20, ay)], fill=(255, 214, 110, al), width=8)
        d.polygon([(ax + dirn * 34, ay), (ax - dirn * 10, ay - 22), (ax - dirn * 10, ay + 22)],
                  fill=(255, 232, 150, int(250 * a)))
    im.alpha_composite(lay)
    return im


def shot_crash(t):
    tt = t - S0["crash"]
    crashed = clamp((t - SPARK) / 0.4)
    fell = clamp((t - FALL) / 0.55)
    im = pit_room(t, 0.85)
    im = pit_walls(im)
    im = acid_pit(im, t, 1746, 0.8, 0.6, 168, W - 168)
    im = code_rain(im, t, clamp((t - BOOM) / 0.5))
    im = logic_panels(im, t, clamp((tt - 0.4) / 0.6))
    im = loop_path(im, t, clamp((tt - 0.9) / 0.6))
    if t < FALL:
        im = rope_rig(im, t, 540, 1470, 0.8, s=0.48)
    elif t < FALL + 0.18:
        im = rope_rig(im, t, 540, 1470 + 260 * fall_ease((t - FALL) / 0.18), 0.8,
                      cut=clamp((t - FALL) / 0.12), s=0.48)
    gy = 1660 + 760 * fall_ease(fell)
    im = K.actor(im, FAR, x=540 + 30 * fell, ground=gy, scale=0.44 - 0.05 * fell,
                 tint=(255, 200, 170), tint_k=0.20, hit_at=(540, 900), cool=(90, 90, 120),
                 eyes=(1.0 if t < FALL else 0.25) * K.blink(t, 0.2, 1.0), brow=-0.75,
                 mouth=0.55 if t < FALL else 0.30, mshape="AA" if t < FALL else "OO",
                 tilt=0.10 + 0.7 * fell, turn=0.04, head_drop=-10,
                 breath=1.8, sweat=1.0, sweat_ph=t * 3.2, sway=2.0 * math.sin(t * 3.0),
                 arm_l=(60, 40), arm_r=(-60, 40), fist_l=0.9, fist_r=0.9, shadow=0.0)
    if t > SPARK:
        im = sparks(im, t, clamp((t - SPARK) / 0.15) * (1 - clamp((t - SPARK - 1.2) / 0.8)), 540, 430)
        im = smoke(im, t, clamp((t - SPARK) / 0.5), 540, 440)
    if t > FALL + 0.1:
        a = clamp((t - FALL - 0.1) / 0.3)
        im = chip(im, "SYSTEM FAILURE — NOOSE RELEASED", 540, 152, (255, 96, 70), 0.86, a, 0.4)
    im = P.hud_timer(im, 0, t, cx=180, cy=1502, s=0.56, hot=0.3, label="SENTENCE — DEAD")
    dx, dy = P.shake(t, 2.0 + 10.0 * crashed * (1 - clamp((t - SPARK - 1.0) / 1.0)), seed=3.9)
    return P.cam(im, 1.05 + 0.04 * clamp(tt / 15.0), 540 + dx, 1040 + dy)


def fall_ease(x):
    return clamp(x) ** 1.7


def catwalk(im, y=1738):
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.rectangle([0, y, W, y + 54], fill=(38, 40, 48, 255))
    d.rectangle([0, y, W, y + 8], fill=(96, 100, 114, 255))
    for x in range(16, W, 74):
        d.ellipse([x, y + 18, x + 12, y + 30], fill=(72, 76, 88, 255))
    for x in range(0, W, 120):
        d.polygon([(x, y + 54), (x + 60, y + 54), (x + 40, y + 54), (x - 20, y + 54)],
                  fill=(0, 0, 0, 0))
    d.rectangle([0, y + 54, W, y + 62], fill=(9, 10, 13, 235))
    im.alpha_composite(lay)
    return im


# ---------------------------------------------------------------- শট ৪: চেম্বার
def shot_chamber(t):
    tt = t - S0["chamber"]
    im = pit_room(t, 0.6)
    im = pit_walls(im)
    im = acid_pit(im, t, 1806, 0.5, 0.5, 120, W - 120)
    im = catwalk(im, 1738)
    im = chamber(im, t, clamp((t - WALL) / 0.9), det_val(t))
    im = K.actor(im, FAR, x=150, ground=1740, scale=0.74,
                 tint=(255, 190, 170), tint_k=0.18, hit_at=(540, 900), cool=(90, 86, 112),
                 eyes=0.9 * K.blink(t, 0.3, 1.2), brow=-0.6, mouth=0.30, mshape="OO",
                 tilt=0.16, turn=0.22, head_drop=6, crouch=0.55,
                 breath=1.6 + 0.5 * math.sin(t * 6.0), sweat=0.9, sweat_ph=t * 2.4,
                 sway=1.4 * math.sin(t * 1.8),
                 arm_l=(40, 60), arm_r=(-40, 60), fist_l=0.5, fist_r=0.5, shadow=0.45,
                 shadow_w=280)
    if t > DETON:
        a = clamp((t - DETON) / 0.4)
        im = chip(im, "PULSE DETONATOR — ARMED", 540, 132, (255, 70, 56), 0.86, a,
                  0.5 + 0.5 * math.sin(t * 9.0))
    if t > DETON + 0.8:
        im = step_card(im, t, DETON + 0.8,
                       ["ভিলেন: “লজিকে জিতেছ ফারহান,", "এবার তোমার চোখের পরীক্ষা!”"],
                       1128, (255, 190, 120), 40)
    dx, dy = P.shake(t, 2.0 + 4.0 * clamp((t - WALL) / 1.2), seed=4.8)
    return P.cam(im, 1.03 + 0.05 * clamp(tt / 7.0), 520 + dx, 1010 + dy)


# ---------------------------------------------------------------- শট ৫: তার
def hand_grip(im, x, y, t, a=1.0):
    """কাঁচির হাতল চেপে ধরা কাঁপা মুঠো।"""
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    sk = (216, 166, 124)
    sk2 = (196, 146, 108)
    d.rounded_rectangle([x - 44, y - 56, x + 74, y + 58], radius=30,
                        fill=sk + (int(255 * a),), outline=INK, width=7)
    for j in range(4):
        yy = y - 44 + j * 30
        d.rounded_rectangle([x - 92, yy - 15, x + 8, yy + 15], radius=15,
                            fill=sk + (int(255 * a),), outline=INK, width=5)
        d.line([(x - 74, yy + 8), (x - 26, yy + 8)], fill=sk2 + (int(230 * a),), width=5)
    d.rounded_rectangle([x - 20, y + 18, x + 52, y + 60], radius=20,
                        fill=sk + (int(255 * a),), outline=INK, width=6)
    im.alpha_composite(lay)
    return im


def shot_wires(t):
    tt = t - S0["wires"]
    k = clamp((t - S0["wires"]) / 0.7)
    base = pit_room(t, 0.35)
    base = pit_walls(base)
    base = acid_pit(base, t, 1826, 0.35, 0.4, 168, W - 168)
    im = glass_wires(base, t, k, det_val(t))
    im = P.hud_timer(im, det_val(t), t, cx=168, cy=210, s=0.58, hot=1.0, label="DETONATOR")
    if t > CUT + 0.9:
        a = clamp((t - CUT - 0.9) / 0.5)
        im = chip(im, "NO CLUE INSIDE — PURE GLASS", 540, 250, (150, 230, 255), 0.82, a, 0.3)
    dx, dy = P.shake(t, 1.5 + 4.0 * clamp((t - CUT) / 3.0), seed=5.2)
    return P.cam(im, 1.02 + 0.06 * clamp((t - S0["wires"]) / 9.0), 540 + dx, 1010 + dy)


def shot_loop(t):
    p = (t - 43.0) / 2.0
    if p < 0.05:
        return Image.new("RGBA", (W, H), (250, 250, 252, 255))
    q = min(p, 0.93)
    u = 0.0 if q >= 0.928 else 1.9 * (1 - q)
    im = shot_hook(u)
    if p < 0.35:
        lay = Image.new("RGBA", im.size, (255, 255, 255, int(150 * (1 - p / 0.35))))
        im = Image.alpha_composite(im.convert("RGBA"), lay)
    return im


SHOT_FN = {"hook": shot_hook, "paradox": shot_paradox, "crash": shot_crash,
           "chamber": shot_chamber, "wires": shot_wires, "loop": shot_loop}


def step_card(im, t, appear, lines, y0=196, col=GOLD, size=36):
    a = clamp((t - appear) / 0.28)
    if a <= 0.001:
        return im
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    h = 84 + (len(lines) - 1) * 62
    d.rounded_rectangle([54, y0 - 30, W - 54, y0 + h], radius=18,
                        fill=(8, 8, 12, int(250 * a)), outline=col + (int(225 * a),), width=5)
    for i, ln in enumerate(lines):
        B.draw(lay, (W // 2, y0 + i * 62), ln, size, col, weight=800, anchor="ma")
    im.alpha_composite(lay)
    return im


CAPS = [
    (0.10, S0["paradox"] - 0.15, "২ সেকেন্ড — পা ঝুলছে অ্যাসিডের উপর", ["২ সেকেন্ড"], []),
    (S0["paradox"], S0["crash"], "শেষ নিঃশ্বাসে প্যারাডক্স!", ["প্যারাডক্স"], []),
    (S0["crash"], S0["chamber"], "সত্য = ফাঁসি · মিথ্যা = গ্যাস — লুপে আটকে গেল", ["লুপে"], []),
    (S0["chamber"], S0["wires"], "১০ কোটি + পালস-ডিটোনেটর — ১৫ সেকেন্ড", ["১৫ সেকেন্ড"], []),
    (S0["wires"], 40.20, "পিন কমেন্ট — স্বচ্ছ তারে চিনবে কীভাবে?", ["পিন কমেন্ট"], []),
    (40.30, DUR - 2.1, "সাবস্ক্রাইব করো — উত্তর পরের ভাগে!", ["সাবস্ক্রাইব"], []),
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
    return draw_caps(im, t).convert("RGB")


# ---------------------------------------------------------------- অডিও
def build_audio():
    n = int(DUR * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(53)
    mix = (0.062 * np.sin(2 * np.pi * 50 * t) + 0.036 * np.sin(2 * np.pi * 75 * t)
           + np.convolve(rng.standard_normal(n), np.ones(1500) / 1500, mode="same") * 0.075)

    def add(sig, at, gain=1.0):
        j = int(at * SR)
        if j < 0:
            sig, j = sig[-j:], 0
        if j >= n:
            return
        m = min(len(sig), n - j)
        if m > 0:
            mix[j:j + m] += (sig[:m] * gain).astype(np.float32)

    # দড়ির ঘর্ষণ + অ্যাসিডের গর্জন
    l0 = int((S0["paradox"] + 1.0) * SR)
    x0 = np.arange(l0) / SR
    creak = np.sin(2 * np.pi * (240 + 60 * np.sin(2 * np.pi * 0.8 * x0)) * x0) * 0.05
    creak *= 0.5 + 0.5 * np.sin(2 * np.pi * 2.2 * x0)
    add(np.convolve(creak, np.ones(400) / 400, mode="same"), 0.0)
    la = int(DUR * SR)
    xa = np.arange(la) / SR
    roar = np.convolve(rng.standard_normal(la), np.ones(300) / 300, mode="same") * 0.12
    roar += np.sin(2 * np.pi * 68 * xa) * 0.05
    add(roar * (0.8 + 0.2 * np.sin(2 * np.pi * 0.5 * xa)), 0.0)
    # ডেঞ্জার অ্যালার্ম
    bt = 0.3
    while bt < FALL:
        for fr, g in ((980, 0.12), (1240, 0.08)):
            l1 = int(0.16 * SR)
            x1 = np.arange(l1) / SR
            add(np.sin(2 * np.pi * fr * x1) * np.exp(-x1 * 9) * g, bt)
        bt += 0.55
    # টাইম-ফ্রিজ হুশ
    l2 = int(1.6 * SR)
    x2 = np.arange(l2) / SR
    fr2 = 1800 * (200 / 1800) ** (x2 / 1.6)
    add(np.sin(2 * np.pi * np.cumsum(fr2) / SR) * np.exp(-x2 * 1.4) * 0.22, FREEZE)
    # চিৎকারের ইমপ্যাক্ট
    l3 = int(0.9 * SR)
    x3 = np.arange(l3) / SR
    hit = np.convolve(rng.standard_normal(l3), np.ones(40) / 40, mode="same") * np.exp(-x3 * 6) * 0.5
    hit += np.sin(2 * np.pi * (90 - 30 * x3) * x3) * np.exp(-x3 * 4) * 0.35
    add(hit, SHOUT)
    # প্যারাডক্স টিক (দুই প্যানেল বদল)
    bt = S0["crash"] + 0.4
    while bt < SPARK:
        for off, fr, g in ((0.0, 720, 0.10), (0.30, 1080, 0.08)):
            l4 = int(0.08 * SR)
            x4 = np.arange(l4) / SR
            add(np.sin(2 * np.pi * fr * x4) * np.exp(-x4 * 26) * g, bt + off)
        bt += 0.62
    # ERROR বিপ
    for k in range(9):
        l5 = int(0.09 * SR)
        x5 = np.arange(l5) / SR
        add(np.sign(np.sin(2 * np.pi * 640 * x5)) * np.exp(-x5 * 22) * 0.10, BOOM + k * 0.42)
    # শর্ট সার্কিট
    l6 = int(1.8 * SR)
    x6 = np.arange(l6) / SR
    zzt = np.convolve(rng.standard_normal(l6), np.ones(8) / 8, mode="same") * 0.5
    zzt *= (0.4 + 0.6 * (np.sin(2 * np.pi * 30 * x6) > 0))
    add(zzt * np.exp(-x6 * 1.6), SPARK)
    add(np.sin(2 * np.pi * (110 - 60 * x6) * x6) * np.exp(-x6 * 2.2) * 0.5, SPARK + 0.12)
    # সিস্টেম ডাইং সুইপ
    l7 = int(1.4 * SR)
    x7 = np.arange(l7) / SR
    fr7 = 900 * (110 / 900) ** (x7 / 1.4)
    add(np.sin(2 * np.pi * np.cumsum(fr7) / SR) * np.exp(-x7 * 1.0) * 0.22, SPARK + 0.5)
    # পড়ে যাওয়া — থাড
    l8 = int(1.0 * SR)
    x8 = np.arange(l8) / SR
    add(np.sin(2 * np.pi * (70 - 34 * x8) * x8) * np.exp(-x8 * 5) * 0.6, FALL + 0.45)
    # দেওয়াল ফাটা + চেম্বার
    l9 = int(2.2 * SR)
    x9 = np.arange(l9) / SR
    crk = np.convolve(rng.standard_normal(l9), np.ones(50) / 50, mode="same") * 0.45
    crk += np.sin(2 * np.pi * 900 * x9) * np.exp(-x9 * 6) * 0.18
    add(crk * np.exp(-x9 * 1.1), WALL)
    # ডিটোনেটর বিপ + ভিলেনের হাসি
    bt = DETON
    while bt < DUR - 2.2:
        l10 = int(0.10 * SR)
        x10 = np.arange(l10) / SR
        add(np.sin(2 * np.pi * 1500 * x10) * np.exp(-x10 * 24) * 0.14, bt)
        bt += 0.68
    l11 = int(3.2 * SR)
    x11 = np.arange(l11) / SR
    laugh = np.zeros(l11, np.float32)
    for k in range(9):
        st = k * 0.25
        ll = int(0.2 * SR)
        xx = np.arange(ll) / SR
        f0 = 200 - k * 8 + 26 * np.sin(2 * np.pi * 5.0 * xx)
        laugh[int(st * SR):int(st * SR) + ll] += (np.sin(2 * np.pi * f0 * xx)
                                                 * np.exp(-xx * 10) * 0.26)[:ll]
    add(laugh, DETON - 0.2)
    # তারের টেনশন বিপ
    bt = CUT
    while bt < DUR - 2.0:
        l12 = int(0.07 * SR)
        x12 = np.arange(l12) / SR
        add(np.sin(2 * np.pi * 1800 * x12) * np.exp(-x12 * 40) * 0.11, bt)
        bt += 0.36
    # হার্টবিট
    bt = 0.5
    rate = 0.82
    while bt < DUR - 2.2:
        for off, g in ((0.0, 1.0), (0.17, 0.6)):
            l13 = int(0.16 * SR)
            x13 = np.arange(l13) / SR
            add(np.sin(2 * np.pi * 52 * x13) * np.exp(-x13 * 26) * 0.36 * g, bt + off)
        rate = max(0.40, rate - 0.006)
        bt += rate
    # রাইজার
    l14 = int(2.0 * SR)
    x14 = np.arange(l14) / SR
    frq = 105 * (1800 / 105) ** (x14 / 2.0)
    add(np.sin(2 * np.pi * np.cumsum(frq) / SR) * (x14 / 2.0) ** 2.3 * 0.20, DUR - 2.35)
    # VO ডাকিং
    duck = np.ones(n, np.float32)
    for c in ORDER:
        a0, a1 = VO[c] - 0.14, VEND[c] + 0.18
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
    p = os.path.join(BUILD, "pf2-mix.wav")
    with wave.open(p, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    return p


# ---------------------------------------------------------------- রেন্ডার
def _encode(out, secs=None, audio=None):
    raw = os.path.join(BUILD, "_pf2.mp4")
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
    _encode(os.path.join(BUILD, "paradox-story.mp4"), None, build_audio())


def preview(sec=18.0):
    mix = build_audio()
    wv = os.path.join(BUILD, "_pf2_preview.wav")
    with wave.open(mix) as r:
        fr = r.readframes(int(sec * SR))
    with wave.open(wv, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(fr)
    _encode(os.path.join(BUILD, "paradox-preview.mp4"), sec, wv)
    os.remove(wv)


def qa():
    os.makedirs("/tmp/pf2q", exist_ok=True)
    for i in range(18):
        t = i * DUR / 18 + 0.2
        frame(min(t, DUR - 0.1)).save("/tmp/pf2q/f%02d.png" % i)
    print("qa ok")


def thumb():
    global THUMB
    THUMB = True
    im = vignette(shot_wires(CUT + 2.2).convert("RGB"), 0.46).convert("RGBA")
    THUMB = False
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for i in range(8):
        d.rectangle([0, 1240 + i * 22, W, 1262 + i * 22], fill=(6, 5, 9, 24 + 26 * i))
    d.rectangle([0, 1420, W, H], fill=(7, 6, 10, 250))
    im = Image.alpha_composite(im, lay.filter(ImageFilter.GaussianBlur(6)))
    B.draw(im, (W // 2, 1440), "কম্পিউটার ধ্বংস!", 74, (255, 214, 96), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1550), "কোন কাঁচের তার কাটবে?", 60, (255, 250, 246), weight=800, anchor="ma")
    B.draw(im, (W // 2, 1650), "উত্তর কমেন্টে — শেষ পর্বে সাবস্ক্রাইব", 40, (140, 230, 255),
           weight=700, anchor="ma")
    im.convert("RGB").save(os.path.join(BUILD, "paradox-thumb.png"))
    print("thumb ok")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "render"
    print("VO:", {k: (round(v, 2), round(VEND[k], 2)) for k, v in VO.items()}, "end", round(_prev, 2))
    {"qa": qa, "thumb": thumb, "preview": preview}.get(cmd, render)()
